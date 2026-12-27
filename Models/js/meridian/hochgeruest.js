import * as THREE from 'three';

// Meridian-Hochgerüst (zweite Etage, Level 15): 16 × 10 m Deckplatte mit
// Oberkante y = 12 m, acht Stützen (0,45 × 0,45 m) auf 16 × 10 m Grundriss,
// Fachwerkstreben, umlaufendem Geländer (1,1 m, Öffnungen für Aufzug an der
// Südseite mittig und für die Leiter seitlich), Aufzugsschacht (2,6 × 2,6 m,
// Mitte lokal z = 6,3) und Vermessungsmast auf der Nordkante.
// Variante a: Leiterlücke Süd bei lokal x = +4,6; Variante b: gespiegelt
// (lokal x = −4,6). Alle übrigen Teile sind zur lokalen X = 0-Ebene symmetrisch.
// Der lokale Ursprung liegt auf Bodenniveau in der Gerüstmitte.

const DECK_BREITE = 16;
const DECK_TIEFE = 10;
const DECK_DICKE = 0.35;
const DECK_TOP = 12;
const DECK_UNTEN = DECK_TOP - DECK_DICKE;   // 11,65
const STUETZE = 0.45;
const STUETZE_HALB = STUETZE / 2;
const GELAENDER_HOEHE = 1.1;
const GELAENDER_DICKE = 0.1;
const SCHACHT_HX = 1.3;
const SCHACHT_LZ = 6.3;
const SCHACHT_GUIDE_X = 1.34;
const LEITER_LX = 4.6;
const LEITER_SPALT = 0.65;

// Stützen in lokalen Koordinaten (Grundriss 16 × 10): Nordreihe z = −4,5,
// Südreihe z = +4,5 mit 6-m-Durchfahrt (x −3…+3) für den Aufzug.
const STUETZEN = [
  [-7.5, -4.5], [-2.5, -4.5], [2.5, -4.5], [7.5, -4.5],
  [-7.5, 4.5], [-3.0, 4.5], [3.0, 4.5], [7.5, 4.5],
];
const NORD_XS = [-7.5, -2.5, 2.5, 7.5];
const SUED_XS = [-7.5, -3.0, 3.0, 7.5];
const EBENEN_Y = [0.25, 3.0, 6.0, 9.0, 11.45];
const RAIL_Z = DECK_TIEFE / 2 - GELAENDER_DICKE / 2;   // 4,95
const RAIL_X = DECK_BREITE / 2 - GELAENDER_DICKE / 2;  // 7,95

// Wiederholbare Stahlkörnung (64 × 64, Grau 0,78…1,0): feines Korn plus
// waagerechte Walzstreifen; DataTexture nach dem Muster Klanggarten_Sandsteinkorn.
function createStahlTextur() {
  const size = 64;
  const pixels = new Uint8Array(size * size * 4);
  let state = 0x51ed270b;

  function random() {
    state ^= state << 13;
    state ^= state >>> 17;
    state ^= state << 5;
    return (state >>> 0) / 4294967296;
  }

  for (let iz = 0; iz < size; iz++) {
    for (let ix = 0; ix < size; ix++) {
      const grain = random();
      const walz = 0.5 + 0.5 * Math.sin(iz * 0.95 + Math.sin(ix * 0.19) * 0.7);
      const fleck = random() < 0.04 ? -24 : 0;
      const v = Math.max(0, Math.min(255, Math.round(206 + 20 * grain + 14 * walz + fleck)));
      const i = (iz * size + ix) * 4;
      pixels[i] = v;
      pixels[i + 1] = v;
      pixels[i + 2] = v;
      pixels[i + 3] = 255;
    }
  }

  const texture = new THREE.DataTexture(pixels, size, size, THREE.RGBAFormat);
  texture.name = 'Meridian_Hochgeruest_Stahlkorn';
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  texture.repeat.set(2, 2);
  texture.magFilter = THREE.LinearFilter;
  texture.minFilter = THREE.LinearMipmapLinearFilter;
  texture.generateMipmaps = true;
  texture.needsUpdate = true;
  return texture;
}

// Deckplanken (256 × 256) über die ganze Deckfläche 16 × 10 m: 20 Planken
// à 0,5 m quer zur X-Achse, versetzte Stoßfugen, feine Maserung und Fugen.
function createPlankenTextur() {
  const size = 256;
  const pixels = new Uint8Array(size * size * 4);
  const planken = 20;
  const plankHoehe = size / planken;
  const stoesse = [];
  const toene = [];
  let state = 0x2f6e2b1;

  function random() {
    state ^= state << 13;
    state ^= state >>> 17;
    state ^= state << 5;
    return (state >>> 0) / 4294967296;
  }

  for (let p = 0; p < planken; p++) {
    stoesse.push(Math.round((0.18 + 0.64 * random()) * size));
    toene.push(0.86 + 0.16 * random());
  }

  for (let iz = 0; iz < size; iz++) {
    const p = Math.min(planken - 1, Math.floor(iz / plankHoehe));
    const fy = (iz - p * plankHoehe + 0.5) % plankHoehe;
    const fuge = fy < 1.1 || fy > plankHoehe - 1.1;
    const ton = toene[p];
    for (let ix = 0; ix < size; ix++) {
      const maser = 0.5 + 0.5 * Math.sin(ix * 0.16 + p * 1.7 + Math.sin(iz * 0.33 + p) * 0.9);
      const fein = (random() - 0.5) * 18;
      let v = 0.86 + 0.1 * maser + fein * 0.004;
      if (fuge) v = 0.45;
      if (Math.abs(ix - stoesse[p]) <= 1) v *= 0.52;
      v *= ton;
      const r = Math.max(0, Math.min(255, Math.round(196 * v)));
      const g = Math.max(0, Math.min(255, Math.round(168 * v)));
      const b = Math.max(0, Math.min(255, Math.round(126 * v)));
      const i = (iz * size + ix) * 4;
      pixels[i] = r;
      pixels[i + 1] = g;
      pixels[i + 2] = b;
      pixels[i + 3] = 255;
    }
  }

  const texture = new THREE.DataTexture(pixels, size, size, THREE.RGBAFormat);
  texture.name = 'Meridian_Hochgeruest_Planken';
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.wrapS = THREE.ClampToEdgeWrapping;
  texture.wrapT = THREE.ClampToEdgeWrapping;
  texture.magFilter = THREE.LinearFilter;
  texture.minFilter = THREE.LinearMipmapLinearFilter;
  texture.generateMipmaps = true;
  texture.needsUpdate = true;
  return texture;
}

// Warn-Streifen-Textur (32 × 32, gelb/schwarz diagonal) für die Fußanker der
// Stützen (Dez 2026: QA-Befund „Gerüstfüße optisch ankern").
function createStreifenTextur() {
  const size = 32;
  const pixels = new Uint8Array(size * size * 4);
  for (let iz = 0; iz < size; iz++) {
    for (let ix = 0; ix < size; ix++) {
      const stripe = Math.floor((ix + iz) / 8) % 2 === 0;
      const i = (iz * size + ix) * 4;
      if (stripe) { pixels[i] = 214; pixels[i + 1] = 164; pixels[i + 2] = 32; }
      else { pixels[i] = 38; pixels[i + 1] = 40; pixels[i + 2] = 42; }
      pixels[i + 3] = 255;
    }
  }
  const texture = new THREE.DataTexture(pixels, size, size, THREE.RGBAFormat);
  texture.name = 'Meridian_Hochgeruest_Streifen';
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  texture.repeat.set(2, 2);
  texture.magFilter = THREE.NearestFilter;
  texture.minFilter = THREE.NearestFilter;
  texture.generateMipmaps = false;
  texture.needsUpdate = true;
  return texture;
}

function addBox(parent, material, w, h, d, x, y, z, name) {
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), material);
  mesh.position.set(x, y, z);
  mesh.name = name || 'Hochgeruest_Teil';
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  parent.add(mesh);
  return mesh;
}

// Strebe/Stab zwischen zwei lokalen Punkten (Box entlang der Verbindungsachse).
function addBeam(parent, material, a, b, thick, name) {
  const pa = new THREE.Vector3(a[0], a[1], a[2]);
  const pb = new THREE.Vector3(b[0], b[1], b[2]);
  const dir = pb.clone().sub(pa);
  const len = dir.length();
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(thick, len, thick), material);
  mesh.position.copy(pa).add(pb).multiplyScalar(0.5);
  mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.normalize());
  mesh.name = name || 'Hochgeruest_Strebe';
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  parent.add(mesh);
  return mesh;
}

// Geländerabschnitt achsparallel von (x1,z1) nach (x2,z2) auf Deckhöhe.
function addRailing(parent, material, x1, z1, x2, z2, name) {
  const alongX = Math.abs(x2 - x1) >= Math.abs(z2 - z1);
  const len = Math.abs(alongX ? x2 - x1 : z2 - z1);
  if (len < 0.2) return;
  const cx = (x1 + x2) / 2;
  const cz = (z1 + z2) / 2;
  const base = DECK_TOP;
  const railThick = GELAENDER_DICKE;
  if (alongX) {
    addBox(parent, material, len, 0.08, railThick, cx, base + GELAENDER_HOEHE - 0.04, cz, name + '_Handlauf');
    addBox(parent, material, len, 0.06, railThick * 0.8, cx, base + 0.56, cz, name + '_Mittelholm');
    addBox(parent, material, len, 0.1, railThick * 0.7, cx, base + 0.06, cz, name + '_Fussleiste');
  } else {
    addBox(parent, material, railThick, 0.08, len, cx, base + GELAENDER_HOEHE - 0.04, cz, name + '_Handlauf');
    addBox(parent, material, railThick * 0.8, 0.06, len, cx, base + 0.56, cz, name + '_Mittelholm');
    addBox(parent, material, railThick * 0.7, 0.1, len, cx, base + 0.06, cz, name + '_Fussleiste');
  }
  const n = Math.max(2, Math.ceil(len / 1.9) + 1);
  for (let i = 0; i < n; i++) {
    const t = n === 1 ? 0.5 : i / (n - 1);
    const px = x1 + (x2 - x1) * t;
    const pz = z1 + (z2 - z1) * t;
    addBox(parent, material, 0.08, GELAENDER_HOEHE, 0.08, px, base + GELAENDER_HOEHE / 2, pz, name + '_Pfosten');
  }
}

// Südliche Geländerabschnitte: Lücke für den Aufzug (x −1,35…+1,35) und für
// die Leiter (lokal x = mx · 4,6, Breite 1,3).
function suedSegmente(mx) {
  const lx = mx * LEITER_LX;
  const luecken = [[-SCHACHT_HX - 0.05, SCHACHT_HX + 0.05], [lx - LEITER_SPALT, lx + LEITER_SPALT]];
  luecken.sort(function (a, b) { return a[0] - b[0]; });
  const segs = [];
  let cursor = -DECK_BREITE / 2;
  for (let i = 0; i < luecken.length; i++) {
    if (luecken[i][0] - cursor > 0.2) segs.push([cursor, luecken[i][0]]);
    cursor = Math.max(cursor, luecken[i][1]);
  }
  if (DECK_BREITE / 2 - cursor > 0.2) segs.push([cursor, DECK_BREITE / 2]);
  return segs;
}

export function createMeridianHochgeruest(variant = 'a') {
  const mx = variant === 'b' ? -1 : 1;
  const group = new THREE.Group();
  group.name = 'Meridian-Hochgeruest';
  group.userData.variant = variant;
  group.userData.deckTop = DECK_TOP;
  group.userData.deckBreite = DECK_BREITE;
  group.userData.deckTiefe = DECK_TIEFE;
  group.userData.gelaenderHoehe = GELAENDER_HOEHE;
  group.userData.leiterLocalX = mx * LEITER_LX;
  group.userData.schacht = { hx: SCHACHT_HX, lz: SCHACHT_LZ };

  const stahlMap = createStahlTextur();
  const stahl = new THREE.MeshStandardMaterial({
    name: 'Hochgeruest_Stahl',
    color: 0xa7b1b7,
    map: stahlMap,
    roughness: 0.6,
    metalness: 0.32,
  });
  const dunkelstahl = new THREE.MeshStandardMaterial({
    name: 'Hochgeruest_Dunkelstahl',
    color: 0x5f6a71,
    map: stahlMap,
    roughness: 0.7,
    metalness: 0.36,
  });
  const planken = new THREE.MeshStandardMaterial({
    name: 'Hochgeruest_Planken',
    color: 0xffffff,
    map: createPlankenTextur(),
    roughness: 0.9,
    metalness: 0,
  });
  const markierung = new THREE.MeshStandardMaterial({
    name: 'Hochgeruest_Markierung',
    color: 0xf1f3f1,
    roughness: 0.62,
    metalness: 0.08,
  });
  const lampe = new THREE.MeshStandardMaterial({
    name: 'Hochgeruest_Lampe',
    color: 0xd9f0ff,
    emissive: 0x7fc8ff,
    emissiveIntensity: 0.9,
    roughness: 0.4,
  });
  // Fußanker-Materialien (Dez 2026): Betonsohle + Warn-Streifenpolster.
  const beton = new THREE.MeshStandardMaterial({
    name: 'Hochgeruest_Beton',
    color: 0x75746c,
    roughness: 1.0,
    metalness: 0.0,
  });
  const streifen = new THREE.MeshStandardMaterial({
    name: 'Hochgeruest_Streifen',
    map: createStreifenTextur(),
    roughness: 0.8,
    metalness: 0.05,
  });

  // --- Deckplatte 16 × 10 × 0,35, Oberkante y = 12 ---------------------------
  const deckGeo = new THREE.BoxGeometry(DECK_BREITE, DECK_DICKE, DECK_TIEFE);
  deckGeo.translate(0, DECK_TOP - DECK_DICKE / 2, 0);
  const deck = new THREE.Mesh(deckGeo, [stahl, stahl, planken, dunkelstahl, stahl, stahl]);
  deck.name = 'Hochgeruest_Deckplatte';
  deck.castShadow = true;
  deck.receiveShadow = true;
  group.add(deck);

  // Weiße Deckkante (Vermessungsfeld): umlaufender Streifen an der Süd- und
  // Nordkante, unterbricht die Aufzug-/Leiterlücken nicht (rein visuell).
  addBox(group, markierung, DECK_BREITE - 0.2, 0.05, 0.12, 0, DECK_TOP - 0.19, DECK_TIEFE / 2 + 0.02, 'Hochgeruest_Deckkante_Sued');
  addBox(group, markierung, DECK_BREITE - 0.2, 0.05, 0.12, 0, DECK_TOP - 0.19, -DECK_TIEFE / 2 - 0.02, 'Hochgeruest_Deckkante_Nord');

  // --- Stützen (8) mit Fußplatten und Fußankern ------------------------------
  // Jeder Fuß steht auf einer Betonsohle mit Warn-Streifenpolster, damit die
  // Stützen optisch verankert sind (QA-Befund Dezember 2026).
  for (let i = 0; i < STUETZEN.length; i++) {
    const [sx, sz] = STUETZEN[i];
    addBox(group, stahl, STUETZE, DECK_UNTEN, STUETZE, sx, DECK_UNTEN / 2, sz, 'Hochgeruest_Stuetze');
    addBox(group, dunkelstahl, 0.74, 0.1, 0.74, sx, 0.05, sz, 'Hochgeruest_Fussplatte');
    const sohle = addBox(group, beton, 1.24, 0.12, 1.24, sx, 0.06, sz, 'Hochgeruest_Fussanker_Beton');
    const polster = addBox(group, streifen, 1.02, 0.07, 1.02, sx, 0.155, sz, 'Hochgeruest_Fussanker_Streifen');
    // Bodennahe Sohlen werfen kaum sichtbare Schatten – Shadow-Pass sparen.
    sohle.castShadow = false;
    polster.castShadow = false;
  }

  // --- Horizontale Riegel auf vier Ebenen ------------------------------------
  const riegelEbenen = [3.0, 6.0, 9.0, 11.44];
  for (let i = 0; i < riegelEbenen.length; i++) {
    const y = riegelEbenen[i];
    addBox(group, dunkelstahl, 15.0 + STUETZE, 0.2, 0.18, 0, y, -4.5, 'Hochgeruest_Riegel_Nord');
    addBox(group, dunkelstahl, 15.0 + STUETZE, 0.2, 0.18, 0, y, 4.5, 'Hochgeruest_Riegel_Sued');
    addBox(group, dunkelstahl, 0.18, 0.2, 9.0 + STUETZE, -7.5, y, 0, 'Hochgeruest_Riegel_West');
    addBox(group, dunkelstahl, 0.18, 0.2, 9.0 + STUETZE, 7.5, y, 0, 'Hochgeruest_Riegel_Ost');
  }

  // --- Fachwerkstreben (Diagonalen) in den Außenfeldern ----------------------
  const baeueche = [
    { achse: 'x', fest: -4.5, xs: NORD_XS },
    { achse: 'x', fest: 4.5, xs: SUED_XS },
    { achse: 'z', fest: -7.5, xs: [-4.5, 4.5] },
    { achse: 'z', fest: 7.5, xs: [-4.5, 4.5] },
  ];
  for (let bi = 0; bi < baeueche.length; bi++) {
    const feld = baeueche[bi];
    for (let k = 0; k < feld.xs.length - 1; k++) {
      const a0 = feld.xs[k], a1 = feld.xs[k + 1];
      for (let e = 0; e < EBENEN_Y.length - 1; e++) {
        const y0 = EBENEN_Y[e], y1 = EBENEN_Y[e + 1];
        const auf = (bi + k + e) % 2 === 0;
        const start = auf ? a0 : a1;
        const ende = auf ? a1 : a0;
        let p, q;
        if (feld.achse === 'x') {
          p = [start, y0, feld.fest];
          q = [ende, y1, feld.fest];
        } else {
          p = [feld.fest, y0, start];
          q = [feld.fest, y1, ende];
        }
        addBeam(group, stahl, p, q, 0.1, 'Hochgeruest_Strebe');
      }
    }
  }

  // --- Geländer (1,1 m) mit Aufzug- und Leiterlücke --------------------------
  addRailing(group, stahl, -DECK_BREITE / 2, -RAIL_Z, DECK_BREITE / 2, -RAIL_Z, 'Hochgeruest_Gelaender_Nord');
  addRailing(group, stahl, -RAIL_X, -DECK_TIEFE / 2, -RAIL_X, DECK_TIEFE / 2, 'Hochgeruest_Gelaender_West');
  addRailing(group, stahl, RAIL_X, -DECK_TIEFE / 2, RAIL_X, DECK_TIEFE / 2, 'Hochgeruest_Gelaender_Ost');
  const segs = suedSegmente(mx);
  for (let i = 0; i < segs.length; i++) {
    addRailing(group, stahl, segs[i][0], RAIL_Z, segs[i][1], RAIL_Z, 'Hochgeruest_Gelaender_Sued_' + (i + 1));
  }

  // --- Aufzugsschacht an der Südseite (2,6 × 2,6, Mitte lokal z = 6,3) -------
  for (const s of [-1, 1]) {
    addBox(group, dunkelstahl, 0.1, 13.2, 0.14, s * SCHACHT_GUIDE_X, 6.6, SCHACHT_LZ, 'Aufzugsschacht_Schiene');
    addBox(group, dunkelstahl, 0.34, 0.16, 0.6, s * SCHACHT_GUIDE_X, 0.08, SCHACHT_LZ, 'Aufzugsschacht_Fuss');
  }
  addBox(group, dunkelstahl, 2.9, 0.16, 0.16, 0, 13.08, SCHACHT_LZ, 'Aufzugsschacht_Traverse');
  addBox(group, stahl, 1.15, 0.5, 0.55, 0, 13.4, SCHACHT_LZ, 'Aufzugsschacht_Antrieb');
  addBox(group, lampe, 0.5, 0.14, 0.04, 0, 13.4, SCHACHT_LZ + 0.3, 'Aufzugsschacht_Lampe');
  for (const s of [-1, 1]) {
    const rad = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.26, 0.1, 16), dunkelstahl);
    rad.rotation.x = Math.PI / 2;
    rad.position.set(s * 0.36, 13.12, SCHACHT_LZ + 0.12);
    rad.name = 'Aufzugsschacht_Rolle';
    rad.castShadow = true;
    group.add(rad);
  }

  // --- Vermessungsmast auf der Nordkante (höchste Landmarke 15,4 m) ----------
  const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.085, 3.2, 8), markierung);
  mast.position.set(0, DECK_TOP + 1.6, -4.5);
  mast.name = 'Hochgeruest_Vermessungsmast';
  mast.castShadow = true;
  mast.receiveShadow = true;
  group.add(mast);
  addBox(group, stahl, 1.5, 0.07, 0.07, 0, DECK_TOP + 2.55, -4.5, 'Hochgeruest_Mast_Querbalken');
  const kugel = new THREE.Mesh(new THREE.SphereGeometry(0.17, 14, 10), lampe);
  kugel.position.set(0, DECK_TOP + 3.24, -4.5);
  kugel.name = 'Hochgeruest_Mast_Kugel';
  group.add(kugel);

  // --- Aufstiegsmarkierung an der Leiter (weiße Tafel an der Südseite) -------
  addBox(group, markierung, 0.9, 0.32, 0.05, mx * LEITER_LX, DECK_TOP - 0.6, DECK_TIEFE / 2 + 0.06, 'Hochgeruest_Leiter_Tafel');

  return group;
}
