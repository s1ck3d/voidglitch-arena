import * as THREE from 'three';

// Palmenspross: junge Palme mit 3–5 Bodenwedeln, als Streu am Strand und im
// lichten Dschungel. Variante a = größere Sprossgruppe, b = einzelner Spross.
const PROFILE = {
  a: { sipplinge: 3, wedel: 4, laenge: 0.55, seed: 9137 },
  b: { sipplinge: 1, wedel: 3, laenge: 0.42, seed: 9547 },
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
    stamm: new THREE.MeshStandardMaterial({ color: 0x7d6a4c, roughness: 0.9 }),
    wedel: new THREE.MeshStandardMaterial({
      color: 0x4a8c3f, roughness: 0.82, side: THREE.DoubleSide, vertexColors: true,
    }),
    rippe: new THREE.MeshStandardMaterial({ color: 0x8b9a55, roughness: 0.86 }),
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

// Ein Spross: kurzer Stammkegel + gefächerte Bodenwedel mit Rippe und Fläche.
function sippling(name, p, mat, rand) {
  const gruppe = new THREE.Group();
  gruppe.name = name;

  const staemmchen = mesh('Staemmchen', new THREE.CylinderGeometry(0.035, 0.055, 0.16, 7), mat.stamm);
  staemmchen.position.y = 0.08;
  gruppe.add(staemmchen);

  const kopf = new THREE.Group();
  kopf.position.y = 0.16;
  gruppe.add(kopf);

  for (let i = 0; i < p.wedel; i++) {
    const winkel = i * TAU / p.wedel + (rand() - 0.5) * 0.5;
    const laenge = p.laenge * (0.82 + rand() * 0.36);
    const auf = 0.35 + rand() * 0.3; // Anstellwinkel gegen die Horizontale

    // Rippe: Tube entlang der Bogenkurve.
    const punkte = [];
    for (let k = 0; k <= 6; k++) {
      const t = k / 6;
      punkte.push(new THREE.Vector3(
        Math.cos(winkel) * laenge * t,
        Math.sin(auf) * laenge * t - t * t * laenge * 0.42,
        Math.sin(winkel) * laenge * t,
      ));
    }
    const kurve = new THREE.CatmullRomCurve3(punkte);
    const rippe = mesh(`Wedelrippe_${i + 1}`, new THREE.TubeGeometry(kurve, 8, 0.011, 4, false), mat.rippe);
    kopf.add(rippe);

    // Wedelfläche: zwei Spalten entlang der Rippe mit Faltung.
    const kurvePunkte = kurve.getPoints(9);
    const pos = [];
    const farb = [];
    const idx = [];
    for (let k = 0; k < kurvePunkte.length; k++) {
      const t = k / (kurvePunkte.length - 1);
      const breite = 0.085 * Math.sin(Math.PI * Math.min(1, t * 1.15)) + 0.006;
      const p2 = kurvePunkte[k];
      const quer = new THREE.Vector3(-Math.sin(winkel), 0, Math.cos(winkel));
      for (let c = 0; c < 3; c++) {
        const spalte = (c - 1) * breite;
        pos.push(p2.x + quer.x * spalte, p2.y - Math.abs(c - 1) * breite * 0.35, p2.z + quer.z * spalte);
        const licht = 0.88 + t * 0.24 - Math.abs(c - 1) * 0.1;
        farb.push(licht, licht, licht);
      }
    }
    for (let k = 0; k < kurvePunkte.length - 1; k++) {
      const a = k * 3;
      for (let c = 0; c < 2; c++) {
        const n = a + c;
        idx.push(n, n + 3, n + 1, n + 1, n + 3, n + 4);
      }
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    geo.setAttribute('color', new THREE.Float32BufferAttribute(farb, 3));
    geo.setIndex(idx);
    geo.computeVertexNormals();
    kopf.add(mesh(`Wedelflaeche_${i + 1}`, geo, mat.wedel));
  }

  return gruppe;
}

export function createPalmenspross(variant = 'a') {
  const key = variant === 'b' ? 'b' : 'a';
  const p = PROFILE[key];
  const mat = getMats();
  const rand = zufall(p.seed);

  const gruppe = new THREE.Group();
  gruppe.name = `Palmenspross_${key}`;

  for (let i = 0; i < p.sipplinge; i++) {
    const winkel = i * TAU / p.sipplinge + rand();
    const abstand = p.sipplinge > 1 ? 0.14 + rand() * 0.12 : 0;
    const spross = sippling(`Sippling_${i + 1}`, p, mat, rand);
    spross.position.set(Math.cos(winkel) * abstand, 0, Math.sin(winkel) * abstand);
    spross.rotation.y = rand() * TAU;
    gruppe.add(spross);
  }

  return gruppe;
}
