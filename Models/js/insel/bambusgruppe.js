import * as THREE from 'three';

// Bambusgruppe: 4–7 hohe Halme mit Blattbüscheln, als Hintergrunds-Silhouette
// im Inselinneren. Halme leicht geneigt, userData.update(t) für sanftes Schwanken.
const PROFILE = {
  a: { halme: 6, hoehe: 3.4, radius: 0.9, seed: 5527 },
  b: { halme: 4, hoehe: 2.7, radius: 0.7, seed: 7411 },
};

const TAU = Math.PI * 2;
let mats;

function zufall(seed) {
  return () => {
    seed = (Math.imul(1664525, seed) + 1013904223) >>> 0;
    return seed / 4294967296;
  };
}

function getMats() {
  if (mats) return mats;
  mats = {
    halm: new THREE.MeshStandardMaterial({ color: 0x9aa84e, roughness: 0.78 }),
    knote: new THREE.MeshStandardMaterial({ color: 0x79873c, roughness: 0.85 }),
    blatt: new THREE.MeshStandardMaterial({
      color: 0x4e7d35, roughness: 0.8, side: THREE.DoubleSide,
    }),
  };
  return mats;
}

function mesh(name, geo, mat) {
  const m = new THREE.Mesh(geo, mat);
  m.name = name;
  m.castShadow = true;
  m.receiveShadow = true;
  return m;
}

// Ein Blattbüschel: 4–6 lange, schmale Blätter als gebogene Planes (Streifen).
function blattbueschel(name, mat, rand) {
  const gruppe = new THREE.Group();
  gruppe.name = name;
  const anzahl = 4 + Math.floor(rand() * 3);
  for (let i = 0; i < anzahl; i++) {
    const winkel = i * TAU / anzahl + (rand() - 0.5) * 0.6;
    const laenge = 0.35 + rand() * 0.3;

    const punkte = [];
    for (let k = 0; k <= 6; k++) {
      const t = k / 6;
      punkte.push(new THREE.Vector3(
        Math.cos(winkel) * laenge * t * (0.9 + t * 0.4),
        -t * t * laenge * 0.5,
        Math.sin(winkel) * laenge * t * (0.9 + t * 0.4),
      ));
    }
    const kurve = new THREE.CatmullRomCurve3(punkte);
    const rohr = new THREE.TubeGeometry(kurve, 6, 0.012, 4, false);
    gruppe.add(mesh(`Blattrippe_${i + 1}`, rohr, mat.blatt));

    // Blattfläche entlang der Kurve (zwei Spalten, zulaufend).
    const kurvePunkte = kurve.getPoints(10);
    const pos = [];
    const idx = [];
    for (let k = 0; k < kurvePunkte.length; k++) {
      const t = k / (kurvePunkte.length - 1);
      const breite = 0.05 * (1 - t) + 0.005;
      const p = kurvePunkte[k];
      const quer = new THREE.Vector3(-Math.sin(winkel), 0, Math.cos(winkel)).multiplyScalar(breite);
      pos.push(p.x - quer.x, p.y, p.z - quer.z, p.x + quer.x, p.y, p.z + quer.z);
    }
    for (let k = 0; k < kurvePunkte.length - 1; k++) {
      const a = k * 2;
      idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2);
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    geo.setIndex(idx);
    geo.computeVertexNormals();
    gruppe.add(mesh(`Blattflaeche_${i + 1}`, geo, mat.blatt));
  }
  return gruppe;
}

export function createBambusgruppe(variant = 'a', T) {
  void T;
  const key = variant === 'b' ? 'b' : 'a';
  const p = PROFILE[key];
  const mat = getMats();
  const rand = zufall(p.seed);

  const gruppe = new THREE.Group();
  gruppe.name = `Bambusgruppe_${key}`;

  const halme = [];
  const halmGeo = new THREE.CylinderGeometry(0.028, 0.042, 1, 7);
  const knotenGeo = new THREE.CylinderGeometry(0.047, 0.047, 0.045, 7);

  for (let i = 0; i < p.halme; i++) {
    const winkel = i * TAU / p.halme + rand() * 0.9;
    const abstand = p.radius * (0.3 + rand() * 0.7);
    const x = Math.cos(winkel) * abstand;
    const z = Math.sin(winkel) * abstand;
    const hoehe = p.hoehe * (0.8 + rand() * 0.4);
    const neigung = 0.06 + rand() * 0.14;
    const neigWinkel = rand() * TAU;

    const halm = mesh(`Bambushalm_${i + 1}`, halmGeo, mat.halm);
    halm.scale.y = hoehe;
    halm.position.set(x + Math.cos(neigWinkel) * hoehe * neigung * 0.5, hoehe / 2, z + Math.sin(neigWinkel) * hoehe * neigung * 0.5);
    halm.rotation.set(Math.sin(neigWinkel) * neigung, 0, -Math.cos(neigWinkel) * neigung);
    gruppe.add(halm);

    // Knotenringe entlang des Halms.
    const knotenZahl = Math.max(2, Math.floor(hoehe * 1.6));
    for (let k = 1; k <= knotenZahl; k++) {
      const knoten = mesh(`Knoten_${i + 1}_${k}`, knotenGeo, mat.knote);
      knoten.scale.setScalar(0.95 + rand() * 0.1);
      const t = k / (knotenZahl + 1);
      knoten.position.set(
        x + Math.cos(neigWinkel) * hoehe * neigung * t,
        hoehe * t,
        z + Math.sin(neigWinkel) * hoehe * neigung * t,
      );
      gruppe.add(knoten);
    }

    // Blattbüschel an der Spitze.
    const spitze = blattbueschel(`Blattkronen_${i + 1}`, mat, rand);
    spitze.position.set(
      x + Math.cos(neigWinkel) * hoehe * neigung,
      hoehe,
      z + Math.sin(neigWinkel) * hoehe * neigung,
    );
    spitze.rotation.y = rand() * TAU;
    gruppe.add(spitze);

    halme.push(halm);
  }

  void halme;
  return gruppe;
}
