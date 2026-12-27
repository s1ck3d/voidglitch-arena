import * as THREE from 'three';

// fahrkartenknipser.js
// A = West, B = Ost, C = Nord, D = Süd. Der Ursprung liegt mittig am Boden.
// Die Levelsteuerung wertet Bedienzeit, Stempelpaare und Phasenwechsel aus.

const STATIONEN = {
  a: { richtung: 'west', schild: 'WESTEN', pfeil: Math.PI / 2, startAktiv: true },
  b: { richtung: 'ost', schild: 'OSTEN', pfeil: -Math.PI / 2, startAktiv: true },
  c: { richtung: 'nord', schild: 'NORDEN', pfeil: 0, startAktiv: false },
  d: { richtung: 'sued', schild: 'SÜDEN', pfeil: Math.PI, startAktiv: false },
};

const VARIANTEN = new Map([
  ['a', 'a'], ['west', 'a'], ['westen', 'a'],
  ['b', 'b'], ['ost', 'b'], ['osten', 'b'],
  ['c', 'c'], ['nord', 'c'], ['norden', 'c'],
  ['d', 'd'], ['süd', 'd'], ['sued', 'd'], ['süden', 'd'], ['sueden', 'd'],
]);

const GLYPHEN = {
  D: ['11110', '10001', '10001', '10001', '10001', '10001', '11110'],
  E: ['11111', '10000', '10000', '11110', '10000', '10000', '11111'],
  N: ['10001', '11001', '11001', '10101', '10011', '10011', '10001'],
  O: ['01110', '10001', '10001', '10001', '10001', '10001', '01110'],
  R: ['11110', '10001', '10001', '11110', '10100', '10010', '10001'],
  S: ['01111', '10000', '10000', '01110', '00001', '00001', '11110'],
  T: ['11111', '00100', '00100', '00100', '00100', '00100', '00100'],
  Ü: ['01010', '00000', '10001', '10001', '10001', '10001', '10001', '10001', '01110'],
  W: ['10001', '10001', '10001', '10101', '10101', '11011', '10001'],
};

function schriftGeometrie(text, raster) {
  const positionen = [];
  const links = -(text.length * 6 - 1) * raster / 2;

  for (let zeichen = 0; zeichen < text.length; zeichen += 1) {
    const glyph = GLYPHEN[text[zeichen]];
    const oben = (glyph.length - 7) * raster + 3.5 * raster;

    for (let zeile = 0; zeile < glyph.length; zeile += 1) {
      for (let spalte = 0; spalte < 5; spalte += 1) {
        if (glyph[zeile][spalte] !== '1') continue;
        const x0 = links + (zeichen * 6 + spalte) * raster;
        const x1 = x0 + raster;
        const y1 = oben - zeile * raster;
        const y0 = y1 - raster;
        positionen.push(
          x0, y0, 0, x1, y0, 0, x1, y1, 0,
          x0, y0, 0, x1, y1, 0, x0, y1, 0,
        );
      }
    }
  }

  const geometrie = new THREE.BufferGeometry();
  geometrie.setAttribute('position', new THREE.Float32BufferAttribute(positionen, 3));
  return geometrie;
}

function polygon(punkte) {
  const form = new THREE.Shape();
  form.moveTo(...punkte[0]);
  for (const punkt of punkte.slice(1)) form.lineTo(...punkt);
  form.closePath();
  return new THREE.ShapeGeometry(form);
}

function quader(eltern, material, breite, hoehe, tiefe, x, y, z, schatten = false) {
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(breite, hoehe, tiefe), material);
  mesh.position.set(x, y, z);
  mesh.castShadow = schatten;
  mesh.receiveShadow = schatten;
  eltern.add(mesh);
  return mesh;
}

function flaeche(eltern, geometrie, material, x, y, z) {
  const mesh = new THREE.Mesh(geometrie, material);
  mesh.position.set(x, y, z);
  eltern.add(mesh);
  return mesh;
}

function baueHebel(eltern, metall, griffMaterial) {
  const fuss = new THREE.Vector3(0.338, 0.745, 0.346);
  const spitze = new THREE.Vector3(0.428, 0.874, 0.367);
  const achse = spitze.clone().sub(fuss);
  const hebel = new THREE.Mesh(
    new THREE.CylinderGeometry(0.012, 0.016, achse.length(), 10),
    metall,
  );
  hebel.position.copy(fuss).lerp(spitze, 0.5);
  hebel.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), achse.normalize());
  eltern.add(hebel);
  flaeche(eltern, new THREE.SphereGeometry(0.026, 12, 8), griffMaterial, ...spitze.toArray());
}

export function createFahrkartenknipser(variant = 'a') {
  const schluessel = VARIANTEN.get(String(variant).trim().toLowerCase());
  if (!schluessel) throw new RangeError(`Unbekannte Fahrkartenknipser-Variante: ${variant}`);
  const station = STATIONEN[schluessel];

  const gruppe = new THREE.Group();
  gruppe.name = `Fahrkartenknipser ${station.schild}`;
  Object.assign(gruppe.userData, {
    variant: schluessel,
    direction: station.richtung,
    interactionRadius: 1.5,
    interactionDuration: 1,
    interactionAnchor: [0, 0, 0],
    dimensions: { width: 1.2, depth: 0.8, height: 1.4 },
  });

  const metall = new THREE.MeshStandardMaterial({
    color: 0xa87a46, metalness: 0.62, roughness: 0.36,
  });
  const gehaeuse = new THREE.MeshStandardMaterial({
    color: 0x28474c, metalness: 0.22, roughness: 0.55,
  });
  const blende = new THREE.MeshStandardMaterial({ color: 0x173036, roughness: 0.62 });
  const dunkel = new THREE.MeshStandardMaterial({ color: 0x111b1e, roughness: 0.68 });
  const schrift = new THREE.MeshBasicMaterial({ color: 0xffefd2 });
  const pfeilgrund = new THREE.MeshBasicMaterial({ color: 0x324a4d });
  const aktivLampe = new THREE.MeshStandardMaterial({ roughness: 0.32 });
  const symbolMaterialien = {
    pflaume: new THREE.MeshBasicMaterial(),
    aprikose: new THREE.MeshBasicMaterial(),
  };
  const teamfarben = { pflaume: 0x713ec4, aprikose: 0xffb34d };
  const stempel = { pflaume: false, aprikose: false };
  let aktiv = false;

  quader(gruppe, dunkel, 1.2, 0.12, 0.8, 0, 0.06, 0, true);
  quader(gruppe, metall, 1.1, 0.05, 0.72, 0, 0.145, 0, true);
  quader(gruppe, gehaeuse, 0.98, 0.75, 0.62, 0, 0.545, 0, true);
  quader(gruppe, metall, 1.12, 0.10, 0.76, 0, 0.97, 0, true);
  quader(gruppe, gehaeuse, 0.92, 0.32, 0.46, 0, 1.18, 0, true);
  quader(gruppe, metall, 1.04, 0.06, 0.58, 0, 1.37, 0, true);

  const richtungstext = schriftGeometrie(station.schild, 0.016);
  const pfeil = polygon([
    [-0.018, -0.053], [0.018, -0.053], [0.018, 0.002],
    [0.054, 0.002], [0, 0.057], [-0.054, 0.002], [-0.018, 0.002],
  ]);
  const raute = polygon([[0, -0.058], [0.058, 0], [0, 0.058], [-0.058, 0]]);
  const kreis = new THREE.CircleGeometry(0.052, 32);
  const symbolfassung = new THREE.CircleGeometry(0.078, 32);
  const pfeilfassung = new THREE.CircleGeometry(0.088, 32);

  // Beide Anlaufseiten zeigen denselben Richtungshinweis und denselben Zustand.
  for (const winkel of [0, Math.PI]) {
    const seite = new THREE.Group();
    seite.rotation.y = winkel;
    gruppe.add(seite);

    quader(seite, dunkel, 0.86, 0.26, 0.018, 0, 1.18, 0.233);
    flaeche(seite, richtungstext, schrift, -0.103, 1.205, 0.244);
    flaeche(seite, pfeilfassung, pfeilgrund, 0.319, 1.205, 0.244);
    flaeche(seite, pfeil, schrift, 0.319, 1.205, 0.245).rotation.z = station.pfeil;
    quader(seite, metall, 0.59, 0.032, 0.015, -0.103, 1.088, 0.246);
    quader(seite, aktivLampe, 0.55, 0.018, 0.012, -0.103, 1.088, 0.254);

    quader(seite, blende, 0.86, 0.58, 0.016, 0, 0.554, 0.314);
    quader(seite, metall, 0.53, 0.116, 0.026, -0.045, 0.77, 0.333);
    quader(seite, dunkel, 0.43, 0.033, 0.008, -0.045, 0.779, 0.348);
    quader(seite, gehaeuse, 0.45, 0.02, 0.036, -0.045, 0.742, 0.35);

    flaeche(seite, symbolfassung, dunkel, -0.18, 0.53, 0.324);
    flaeche(seite, symbolfassung, dunkel, 0.18, 0.53, 0.324);
    flaeche(seite, raute, symbolMaterialien.pflaume, -0.18, 0.53, 0.326);
    flaeche(seite, kreis, symbolMaterialien.aprikose, 0.18, 0.53, 0.326);

    baueHebel(seite, metall, dunkel);
  }

  gruppe.setActive = (wert) => {
    aktiv = Boolean(wert);
    aktivLampe.color.setHex(aktiv ? 0xfff4cf : 0x465453);
    aktivLampe.emissive.setHex(aktiv ? 0xffdc8e : 0x000000);
    aktivLampe.emissiveIntensity = aktiv ? 1.3 : 0;
  };

  // Ein Stempel verändert ausschließlich den Zustand des angegebenen Teams.
  gruppe.setStamped = (team, wert = true) => {
    if (!Object.hasOwn(stempel, team)) throw new RangeError(`Unbekanntes Team: ${team}`);
    stempel[team] = Boolean(wert);
    symbolMaterialien[team].color.setHex(stempel[team] ? teamfarben[team] : 0x566265);
  };

  gruppe.resetStamps = () => {
    gruppe.setStamped('pflaume', false);
    gruppe.setStamped('aprikose', false);
  };

  gruppe.getState = () => ({ active: aktiv, stamped: { ...stempel } });

  gruppe.setActive(station.startAktiv);
  gruppe.resetStamps();
  return gruppe;
}
