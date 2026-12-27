import * as THREE from 'three';

// Treibgut: Seetang-Wrack und Muscheln als Ufer-Detail. Variante a = Tang-,  b = Muschelfächer. Kollisionsfrei, flach.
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
    tang: new THREE.MeshStandardMaterial({
      color: 0x3f4a2c, roughness: 0.7, side: THREE.DoubleSide,
    }),
    muschelA: new THREE.MeshStandardMaterial({ color: 0xd9c5b0, roughness: 0.4, side: THREE.DoubleSide }),
    muschelB: new THREE.MeshStandardMaterial({ color: 0xc98d7a, roughness: 0.45, side: THREE.DoubleSide }),
    holz: new THREE.MeshStandardMaterial({ color: 0x8b7a62, roughness: 0.9 }),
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

// Ein Seetangwedel: flache, geschwungene, breit zulaufende Blattform.
function tangwedel(name, laenge, mat, rand) {
  const kurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0, 0),
    new THREE.Vector3((rand() - 0.5) * 0.2, laenge * 0.4, (rand() - 0.5) * 0.2),
    new THREE.Vector3((rand() - 0.5) * 0.5, laenge * 0.75, (rand() - 0.5) * 0.4),
    new THREE.Vector3((rand() - 0.5) * 0.9, laenge * 0.9, (rand() - 0.5) * 0.7),
  ]);
  const geo = new THREE.TubeGeometry(kurve, 8, 0.035, 5, false);
  const wedel = mesh(name, geo, mat);

  // Blattflächen als abgeflachte, gebogene Streifen entlang der Tube.
  const punkte = kurve.getPoints(10);
  const blattPos = [];
  const blattIdx = [];
  for (let i = 0; i < punkte.length; i++) {
    const t = i / (punkte.length - 1);
    const breite = 0.10 * (1 - t) + 0.015;
    const p = punkte[i];
    blattPos.push(p.x - breite, p.y, p.z, p.x + breite, p.y - 0.01, p.z);
  }
  for (let i = 0; i < punkte.length - 1; i++) {
    const a = i * 2;
    blattIdx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2);
  }
  const blattGeo = new THREE.BufferGeometry();
  blattGeo.setAttribute('position', new THREE.Float32BufferAttribute(blattPos, 3));
  blattGeo.setIndex(blattIdx);
  blattGeo.computeVertexNormals();
  const blatt = mesh(`${name}_Flaeche`, blattGeo, mat);
  wedel.add(blatt);
  return wedel;
}

export function createTreibgut(variant = 'a') {
  const key = variant === 'b' ? 'b' : 'a';
  const gruppe = new THREE.Group();
  gruppe.name = `Treibgut_${key}`;
  const mat = getMats();
  const rand = zufall(key === 'a' ? 2711 : 3313);

  if (key === 'a') {
    // --- Seetanghaufen: 3–5 Wedel um einen nassen Knoten -------------------
    const knoten = mesh('Treibgutknoten', new THREE.SphereGeometry(0.14, 8, 6), mat.tang);
    knoten.scale.y = 0.55;
    gruppe.add(knoten);
    const anzahl = 4;
    for (let i = 0; i < anzahl; i++) {
      const wedel = tangwedel(`Seetangwedel_${i + 1}`, 0.55 + rand() * 0.5, mat.tang, rand);
      const winkel = i * TAU / anzahl + rand() * 0.7;
      wedel.position.set(Math.cos(winkel) * 0.08, 0.03, Math.sin(winkel) * 0.08);
      wedel.rotation.y = winkel;
      wedel.rotation.z = 0.5 + rand() * 0.4; // liegt, wächst vom liegenden Knoten
      gruppe.add(wedel);
    }
  } else {
    // --- Muschelfächer: 5–8 Schalen verteilt, halb im Sand -----------------
    const anzahl = 6;
    const schalen = [mat.muschelA, mat.muschelB];
    const geo = new THREE.SphereGeometry(1, 10, 6, 0, Math.PI * 2, 0, Math.PI / 2);
    for (let i = 0; i < anzahl; i++) {
      const schale = mesh(`Muschelschale_${i + 1}`, geo, schalen[i % 2]);
      const winkel = i * TAU / anzahl + (rand() - 0.5) * 0.5;
      const abstand = 0.1 + rand() * 0.4;
      const groesse = 0.05 + rand() * 0.05;
      schale.position.set(Math.cos(winkel) * abstand, 0.005, Math.sin(winkel) * abstand);
      schale.scale.set(groesse * 1.5, groesse * 0.55, groesse * 1.9);
      schale.rotation.set(0, winkel, (rand() - 0.5) * 0.4);
      gruppe.add(schale);
    }
  }

  return gruppe;
}
