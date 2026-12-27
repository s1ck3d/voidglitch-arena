import * as THREE from 'three';

// Netzständer: zwei Holzpflöcke mit Querstange, darüber hängt ein trockenes
// Fischernetz (Maschenraster aus Linien). Lagunen-Detail, kollisionsfrei.
const PROFILE = {
  a: { hoehe: 1.55, breite: 1.7, maschen: 7, seed: 10111 },
  b: { hoehe: 1.3, breite: 1.35, maschen: 6, seed: 10477 },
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
    holz: new THREE.MeshStandardMaterial({ color: 0x7c6a50, roughness: 0.92 }),
    netz: new THREE.LineBasicMaterial({ color: 0xcfc4a4, transparent: true, opacity: 0.85 }),
    beschlag: new THREE.MeshStandardMaterial({ color: 0x4a4038, roughness: 0.6, metalness: 0.4 }),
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

export function createNetzstaender(variant = 'a') {
  const key = variant === 'b' ? 'b' : 'a';
  const p = PROFILE[key];
  const mat = getMats();
  const rand = zufall(p.seed);

  const gruppe = new THREE.Group();
  gruppe.name = `Netzstaender_${key}`;

  // --- Zwei Pflöcke mit Querstange -------------------------------------------
  const pfahlGeo = new THREE.CylinderGeometry(0.05, 0.065, 1, 7);
  for (const seite of [-1, 1]) {
    const pfahl = mesh(`Pfahl_${seite > 0 ? 'Ost' : 'West'}`, pfahlGeo, mat.holz);
    pfahl.scale.y = p.hoehe;
    pfahl.position.set(seite * p.breite / 2, p.hoehe / 2, 0);
    pfahl.rotation.z = seite * 0.02;
    gruppe.add(pfahl);
  }
  const stange = mesh('Querstange', new THREE.CylinderGeometry(0.035, 0.035, p.breite + 0.12, 7), mat.holz);
  stange.rotation.z = Math.PI / 2;
  stange.position.y = p.hoehe - 0.08;
  gruppe.add(stange);

  // Beschläge: kleine Ringe, die die Stange an den Pfählen halten.
  const ringGeo = new THREE.TorusGeometry(0.045, 0.012, 5, 10);
  for (const seite of [-1, 1]) {
    const ring = mesh(`Beschlag_${seite > 0 ? 'Ost' : 'West'}`, ringGeo, mat.beschlag);
    ring.position.set(seite * p.breite / 2, p.hoehe - 0.08, 0);
    ring.rotation.y = Math.PI / 2;
    gruppe.add(ring);
  }

  // --- Netz: herabhängendes Maschenraster mit Schwung ------------------------
  // Vom Stangen-Anfang bis -Ende, mit leichtem Durchhängen und Windwölbung.
  const reihen = p.maschen + 1;
  const spalten = 12;
  const netzHoehe = p.hoehe * 0.72;
  const punkte = [];
  for (let r = 0; r < reihen; r++) {
    const t = r / (reihen - 1);
    for (let s = 0; s < spalten; s++) {
      const u = s / (spalten - 1);
      const durchhang = Math.sin(u * Math.PI) * netzHoehe * 0.16 * (0.5 + t);
      const welle = Math.sin(u * 14 + t * 5) * 0.03 * t;
      punkte.push(new THREE.Vector3(
        -p.breite / 2 + p.breite * u,
        p.hoehe - 0.08 - netzHoehe * t + durchhang + welle,
        Math.sin(u * Math.PI) * 0.12 * t + welle,
      ));
    }
  }
  const netzGeo = new THREE.BufferGeometry().setFromPoints(punkte);
  const linien = [];
  for (let r = 0; r < reihen; r++) {
    for (let s = 0; s < spalten - 1; s++) linien.push(r * spalten + s, r * spalten + s + 1);
  }
  for (let r = 0; r < reihen - 1; r++) {
    for (let s = 0; s < spalten; s++) {
      // Diagonale Maschen statt voller Raster: versetzt über Kreuz.
      if ((s + r) % 2 === 0) {
        if (s < spalten - 1) linien.push(r * spalten + s, (r + 1) * spalten + s + 1);
      } else {
        if (s > 0) linien.push(r * spalten + s, (r + 1) * spalten + s - 1);
      }
    }
  }
  netzGeo.setIndex(linien);
  const netz = new THREE.LineSegments(netzGeo, mat.netz);
  netz.name = 'Fischernetz';
  gruppe.add(netz);

  // Gewichtsschnüre an den unteren Ecken.
  for (const seite of [-1, 1]) {
    const gewicht = mesh(`Netzbeschwerung_${seite > 0 ? 'Ost' : 'West'}`, new THREE.SphereGeometry(0.05, 7, 5), mat.beschlag);
    gewicht.position.set(seite * p.breite / 2 * 0.92, p.hoehe - 0.08 - netzHoehe + 0.04, 0.06);
    gruppe.add(gewicht);
  }
  void rand;
  return gruppe;
}
