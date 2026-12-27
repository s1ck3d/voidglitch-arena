// lichtspiel-exposure-display.js
import * as THREE from 'three';

const GLYPHEN = {
  A: '25755', B: '65656', C: '34443', D: '65556', E: '74647',
  F: '74644', G: '34553', H: '55755', I: '72227', J: '11152',
  K: '55655', L: '44447', M: '57755', N: '57775', O: '25552',
  P: '65644', Q: '25573', R: '65655', S: '34216', T: '72222',
  U: '55557', V: '55552', W: '55775', X: '55255', Y: '55222',
  Z: '71247',
  0: '75557', 1: '26227', 2: '71247', 3: '71317', 4: '55711',
  5: '74617', 6: '74657', 7: '71122', 8: '75757', 9: '75717',
  '-': '00700', ' ': '00000', '?': '61202',
};

// Statische Teile desselben Materials zu EINEM Mesh verschmelzen (Position,
// Normale, UV, Index). Die Teile sind Rechtecke (auf 1×1-Ebene skaliert) oder
// Quader; ihre Matrizen werden direkt eingerechnet, damit das Ergebnis in
// Gruppenkoordinaten liegt.
function verschmelze(teile) {
  let verts = 0, inds = 0;
  for (const t of teile) {
    const g = t.geo;
    verts += g.attributes.position.count;
    inds += g.index ? g.index.count : g.attributes.position.count;
  }
  const P = new Float32Array(verts * 3);
  const N = new Float32Array(verts * 3);
  const U = new Float32Array(verts * 2);
  const I = verts > 65535 ? new Uint32Array(inds) : new Uint16Array(inds);
  const n3 = new THREE.Matrix3();
  const v = new THREE.Vector3();
  let vo = 0, io = 0;
  for (const t of teile) {
    const g = t.geo, m = t.matrix;
    const pos = g.attributes.position, nor = g.attributes.normal, uv = g.attributes.uv;
    n3.getNormalMatrix(m);
    for (let i = 0; i < pos.count; i++) {
      v.fromBufferAttribute(pos, i).applyMatrix4(m);
      P[(vo + i) * 3] = v.x; P[(vo + i) * 3 + 1] = v.y; P[(vo + i) * 3 + 2] = v.z;
      if (nor) v.fromBufferAttribute(nor, i).applyMatrix3(n3).normalize();
      else v.set(0, 0, 1);
      N[(vo + i) * 3] = v.x; N[(vo + i) * 3 + 1] = v.y; N[(vo + i) * 3 + 2] = v.z;
      U[(vo + i) * 2] = uv ? uv.getX(i) : 0;
      U[(vo + i) * 2 + 1] = uv ? uv.getY(i) : 0;
    }
    if (g.index) {
      for (let i = 0; i < g.index.count; i++) I[io + i] = g.index.getX(i) + vo;
      io += g.index.count;
    } else {
      for (let i = 0; i < pos.count; i++) I[io + i] = vo + i;
      io += pos.count;
    }
    vo += pos.count;
  }
  const out = new THREE.BufferGeometry();
  out.setAttribute('position', new THREE.BufferAttribute(P, 3));
  out.setAttribute('normal', new THREE.BufferAttribute(N, 3));
  out.setAttribute('uv', new THREE.BufferAttribute(U, 2));
  out.setIndex(new THREE.BufferAttribute(I, 1));
  out.computeBoundingBox();
  out.computeBoundingSphere();
  return out;
}

function verschiebung(x, y, z) {
  return new THREE.Matrix4().makeTranslation(x, y, z);
}

function rechteckMatrix(b, h, x, y, z) {
  return new THREE.Matrix4().makeScale(b, h, 1).setPosition(x, y, z);
}

export function createLichtspielExposureDisplay(variant = 'a') {
  const gruppe = new THREE.Group();
  gruppe.name = 'Lichtspiel – Belichtungsanzeige';
  gruppe.userData.collidable = false;

  // 1,8 × 0,65 × 0,18 m, Ursprung mittig. Die Vorderseite (+Z) zur
  // Bedienmarke drehen und die Gruppe hoch über dem Lichtpult platzieren.
  const rahmen = new THREE.MeshStandardMaterial({
    color: variant === 'b' ? 0x353538 : 0xe9dfc7,
    roughness: 0.82,
  });
  const display = new THREE.MeshBasicMaterial({ color: 0x18181b });
  const weiss = new THREE.MeshBasicMaterial({ color: 0xfffaf0 });
  const inaktiv = new THREE.MeshBasicMaterial({ color: 0x3c3c42 });
  const kobalt = new THREE.MeshBasicMaterial({ color: 0x4b7bff });
  const mint = new THREE.MeshBasicMaterial({ color: 0x76e4ba });
  const flaeche = new THREE.PlaneGeometry(1, 1);

  // --- Rahmen: 5 Quader (Rückwand + 2 Leisten × 2 Seiten) → 1 Mesh ----------
  const rahmenTeile = [];
  function quader(b, h, t, x, y, z) {
    rahmenTeile.push({ geo: new THREE.BoxGeometry(b, h, t), matrix: verschiebung(x, y, z) });
  }
  quader(1.8, 0.65, 0.164, 0, 0, -0.008);
  for (const seite of [-1, 1]) {
    quader(1.8, 0.06, 0.016, 0, seite * 0.295, 0.082);
    quader(0.06, 0.53, 0.016, seite * 0.87, 0, 0.082);
  }
  const rahmenMesh = new THREE.Mesh(verschmelze(rahmenTeile), rahmen);
  rahmenMesh.name = 'Rahmen';
  gruppe.add(rahmenMesh);

  // Displayfläche und Trennstrich: je 1 Rechteck, eigene Materialien.
  const displayMesh = new THREE.Mesh(flaeche, display);
  displayMesh.name = 'Display';
  displayMesh.scale.set(1.68, 0.53, 1);
  displayMesh.position.set(0, 0, 0.075);
  gruppe.add(displayMesh);

  const strichMesh = new THREE.Mesh(flaeche, inaktiv);
  strichMesh.name = 'Trennstrich';
  strichMesh.scale.set(0.012, 0.39, 1);
  strichMesh.position.set(-0.205, 0, 0.079);
  gruppe.add(strichMesh);

  // --- Kennung: Pixel in einem InstancedMesh (dynamisch je Text) -----------
  const kennungMesh = new THREE.InstancedMesh(flaeche, weiss, 6 * 15);
  kennungMesh.name = 'Kennung';
  kennungMesh.count = 0;
  kennungMesh.frustumCulled = false;
  gruppe.add(kennungMesh);
  const matrix = new THREE.Matrix4();
  let letzteKennung;

  function zeigeKennung(kennung) {
    const text = String(kennung ?? '--').toUpperCase().trim().slice(0, 6) || '--';
    if (text === letzteKennung) return;
    letzteKennung = text;

    const spalten = text.length * 4 - 1;
    const raster = Math.min(0.036, 0.55 / spalten);
    let anzahl = 0;
    for (let zeichen = 0; zeichen < text.length; zeichen++) {
      const glyph = GLYPHEN[text[zeichen]] ?? GLYPHEN['?'];
      for (let zeile = 0; zeile < 5; zeile++) {
        for (let spalte = 0; spalte < 3; spalte++) {
          if (!(Number(glyph[zeile]) & (4 >> spalte))) continue;
          const x = -0.52 + (zeichen * 4 + spalte - (spalten - 1) / 2) * raster;
          matrix.makeScale(raster * 0.86, raster * 0.86, 1);
          matrix.setPosition(x, (2 - zeile) * raster, 0.081);
          kennungMesh.setMatrixAt(anzahl++, matrix);
        }
      }
    }
    kennungMesh.count = anzahl;
    kennungMesh.instanceMatrix.needsUpdate = true;
  }

  // --- Filmrahmen: 16 weiße Rechtecke (2 Seiten × [Stege + Perforationen]) --
  const filmrahmen = new THREE.Group();
  filmrahmen.name = 'Filmrahmen';
  gruppe.add(filmrahmen);
  const filmTeile = [];
  for (const seite of [-1, 1]) {
    filmTeile.push({ geo: flaeche, matrix: rechteckMatrix(0.86, 0.026, 0.315, seite * 0.169, 0.081) });
    filmTeile.push({ geo: flaeche, matrix: rechteckMatrix(0.024, 0.312, 0.315 + seite * 0.418, 0, 0.081) });
    for (let i = 0; i < 6; i++) {
      filmTeile.push({ geo: flaeche, matrix: rechteckMatrix(0.045, 0.024, 0.04 + i * 0.11, seite * 0.112, 0.081) });
    }
  }
  const filmMesh = new THREE.Mesh(verschmelze(filmTeile), weiss);
  filmMesh.name = 'FilmrahmenBild';
  filmrahmen.add(filmMesh);

  // --- Teamzeilen: Symbol + 6 inaktive Segmente (verschmolzen) + 6 Füll-
  //     segmente als InstancedMesh (Breite = Anteil × Segmentbreite) ---------
  const segmentbreite = 0.102;
  const segmentHoehe = 0.084;

  function teamzeile(y, material, istRaute, name, fuellungName) {
    const zeile = new THREE.Group();
    zeile.name = name;
    zeile.position.y = y;
    gruppe.add(zeile);

    const symbol = istRaute
      ? new THREE.Mesh(new THREE.PlaneGeometry(0.104, 0.104), material)
      : new THREE.Mesh(new THREE.CircleGeometry(0.074, 32), material);
    symbol.name = 'Symbol';
    if (istRaute) symbol.rotation.z = Math.PI / 4;
    symbol.position.set(-0.095, 0, 0.082);
    zeile.add(symbol);

    const basisTeile = [];
    const segmente = [];
    for (let i = 0; i < 6; i++) {
      const x = 0.071 + i * 0.119;
      basisTeile.push({ geo: flaeche, matrix: rechteckMatrix(segmentbreite, segmentHoehe, x, 0, 0.079) });
      segmente.push({ links: x - segmentbreite / 2 });
    }
    const basis = new THREE.Mesh(verschmelze(basisTeile), inaktiv);
    basis.name = 'Basis';
    zeile.add(basis);

    const fuellung = new THREE.InstancedMesh(flaeche, material, 6);
    fuellung.name = fuellungName || 'Fuellung';
    fuellung.count = 0;
    fuellung.frustumCulled = false;
    fuellung.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    zeile.add(fuellung);
    const fm = new THREE.Matrix4();

    return (sekunden) => {
      zeile.visible = sekunden > 0;
      let anzahl = 0;
      for (let i = 0; i < 6; i++) {
        const anteil = THREE.MathUtils.clamp(sekunden - i, 0, 1);
        if (!(anteil > 0)) continue;
        const breite = anteil * segmentbreite;
        fm.makeScale(breite, segmentHoehe, 1);
        fm.setPosition(segmente[i].links + breite / 2, 0, 0.082);
        fuellung.setMatrixAt(anzahl++, fm);
      }
      fuellung.count = anzahl;
      fuellung.instanceMatrix.needsUpdate = true;
    };
  }

  const zeigeBlau = teamzeile(0.12, kobalt, false, 'Zeile_Kobalt', 'Fuellung_Kobalt');
  const zeigeMint = teamzeile(-0.12, mint, true, 'Zeile_Mint', 'Fuellung_Mint');
  const restzeit = (wert) => Number.isFinite(wert)
    ? THREE.MathUtils.clamp(wert, 0, 6)
    : 0;

  // Zustandsbild aus der Moduslogik: Kennung bis 6 Zeichen, Teamwerte in
  // Restsekunden. Fehlende Teamwerte gelten als 0; die Kennung bleibt erhalten.
  gruppe.userData.setWert = ({ kennung = letzteKennung, blau = 0, mint = 0 } = {}) => {
    zeigeKennung(kennung);
    const blauRest = restzeit(blau);
    const mintRest = restzeit(mint);
    zeigeBlau(blauRest);
    zeigeMint(mintRest);
    filmrahmen.visible = blauRest === 0 && mintRest === 0;
  };

  gruppe.userData.setWert();
  return gruppe;
}
