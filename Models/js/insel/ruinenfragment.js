import * as THREE from 'three';

// Ruinenfragment: gebrochene Säulentrommeln, Quadersteine und Kapitellreste
// als Streu rund um die Dschungelruine. Variante a = Säulenstumpf (aufrecht),
// b = umgestürzte Trommel, c = Trümmerhaufen.
const PROFILE = {
  a: { trommeln: 2, hoehen: [0.42, 0.3], radius: 0.24, umgeworfen: false, seed: 8117 },
  b: { trommeln: 1, hoehen: [0.5], radius: 0.26, umgeworfen: true, seed: 8461 },
  c: { trommeln: 0, hoehen: [], radius: 0, umgeworfen: false, truemmer: true, seed: 8809 },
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
    stein: new THREE.MeshStandardMaterial({ color: 0x9d9483, roughness: 0.93, vertexColors: true }),
    moos: new THREE.MeshStandardMaterial({ color: 0x5d6e3f, roughness: 0.95 }),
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

// Eine Säulentrommel: gebrochener Zylinder mit unregelmäßiger Bruchkante oben.
function trommel(name, radius, hoehe, mat, rand) {
  const ecken = 12;
  const positionen = [];
  const farben = [];
  const ringe = [];
  const stufen = 3;

  for (let k = 0; k <= stufen; k++) {
    const t = k / stufen;
    const punkte = [];
    for (let e = 0; e < ecken; e++) {
      const winkel = e * TAU / ecken;
      const wobble = t === 1 ? 0.86 + rand() * 0.28 : 0.97 + rand() * 0.06;
      // Bruchkante oben: unregelmäßige Höhe.
      const y = t * hoehe * (t === 1 ? 0.82 + rand() * 0.34 : 1);
      punkte.push(new THREE.Vector3(
        Math.cos(winkel) * radius * wobble,
        y,
        Math.sin(winkel) * radius * wobble,
      ));
    }
    ringe.push(punkte);
  }

  for (let k = 0; k < stufen; k++) {
    for (let e = 0; e < ecken; e++) {
      const e1 = (e + 1) % ecken;
      const a = ringe[k][e];
      const b = ringe[k][e1];
      const c = ringe[k + 1][e1];
      const d = ringe[k + 1][e];
      for (const p of [a, d, b, b, d, c]) {
        positionen.push(p.x, p.y, p.z);
        // Kanneluren-Rest als vertikale Helligkeitsbänder.
        const rinne = 0.9 + 0.12 * Math.abs(Math.sin(e * TAU / ecken * 6));
        const licht = rinne * THREE.MathUtils.lerp(0.84, 1.05, p.y / hoehe);
        farben.push(licht, licht, licht);
      }
    }
  }
  // Deckfläche oben.
  const mitte = new THREE.Vector3(0, hoehe, 0);
  for (let e = 0; e < ecken; e++) {
    const e1 = (e + 1) % ecken;
    for (const p of [mitte, ringe[stufen][e], ringe[stufen][e1]]) {
      positionen.push(p.x, p.y, p.z);
      farben.push(1.06, 1.06, 1.04);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positionen, 3));
  geo.setAttribute('color', new THREE.Float32BufferAttribute(farben, 3));
  geo.computeVertexNormals();
  return mesh(name, geo, mat);
}

export function createRuinenfragment(variant = 'a') {
  const key = ['b', 'c'].includes(variant) ? variant : 'a';
  const p = PROFILE[key];
  const mat = getMats();
  const rand = zufall(p.seed);

  const gruppe = new THREE.Group();
  gruppe.name = `Ruinenfragment_${key}`;

  if (key === 'c') {
    // --- Trümmerhaufen: 5–8 kleine Blöcke, gemischt mit Mooskissen ----------
    const anzahl = 5 + Math.floor(rand() * 4);
    const blockGeo = new THREE.BoxGeometry(1, 1, 1);
    for (let i = 0; i < anzahl; i++) {
      const winkel = rand() * TAU;
      const abstand = 0.05 + rand() * 0.3;
      const groesse = 0.1 + rand() * 0.14;
      const block = mesh(`Truemmerstein_${i + 1}`, blockGeo, mat.stein);
      block.position.set(Math.cos(winkel) * abstand, groesse * 0.28, Math.sin(winkel) * abstand);
      block.scale.set(groesse * (0.9 + rand() * 0.5), groesse * (0.4 + rand() * 0.4), groesse * (0.9 + rand() * 0.5));
      block.rotation.set((rand() - 0.5) * 0.5, rand() * TAU, (rand() - 0.5) * 0.5);
      gruppe.add(block);
    }
    const kissen = 2 + Math.floor(rand() * 2);
    for (let i = 0; i < kissen; i++) {
      const winkel = rand() * TAU;
      const abstand = 0.12 + rand() * 0.26;
      const moos = mesh(`Mooskissen_${i + 1}`, new THREE.SphereGeometry(1, 8, 5), mat.moos);
      moos.position.set(Math.cos(winkel) * abstand, 0.03, Math.sin(winkel) * abstand);
      moos.scale.set(0.13 + rand() * 0.08, 0.05, 0.13 + rand() * 0.08);
      gruppe.add(moos);
    }
    return gruppe;
  }

  if (p.umgeworfen) {
    // --- Umgestürzte Trommel: liegend, mit abgebrochenem Halbstück ----------
    const liegend = trommel('Gebrochene_Trommel_liegend', p.radius, p.hoehen[0], mat.stein, rand);
    liegend.rotation.z = Math.PI / 2;
    liegend.rotation.y = 0.3 + rand() * 0.4;
    liegend.position.set(0, p.radius * 0.92, 0);
    gruppe.add(liegend);
    // Abgebrochenes Stück daneben.
    const stueck = trommel('Abgebrochenes_Stueck', p.radius * 0.72, 0.2, mat.stein, rand);
    stueck.position.set(0.42, 0.1, 0.2);
    stueck.rotation.y = rand() * TAU;
    gruppe.add(stueck);
    // Mooskissen im Schatten der Trommel.
    const moos = mesh('Mooskissen', new THREE.SphereGeometry(1, 8, 5), mat.moos);
    moos.position.set(-0.3, 0.04, 0.12);
    moos.scale.set(0.16, 0.06, 0.14);
    gruppe.add(moos);
    return gruppe;
  }

  // --- Aufrechter Säulenstumpf: gestapelte Trommeln + Bruchkante ------------
  let y = 0;
  for (let i = 0; i < p.trommeln; i++) {
    const hoehe = p.hoehen[i];
    const tromm = trommel(`Trommel_${i + 1}`, p.radius * (i === 0 ? 1 : 0.96), hoehe, mat.stein, rand);
    tromm.position.y = y;
    tromm.rotation.y = rand() * TAU;
    gruppe.add(tromm);
    y += hoehe * 0.98;
  }
  // Moos im Sockelbereich.
  const moosRing = 3;
  for (let i = 0; i < moosRing; i++) {
    const winkel = i * TAU / moosRing + rand();
    const moos = mesh(`Sockelmoos_${i + 1}`, new THREE.SphereGeometry(1, 7, 4), mat.moos);
    moos.position.set(Math.cos(winkel) * p.radius * 0.9, 0.035, Math.sin(winkel) * p.radius * 0.9);
    moos.scale.set(0.1 + rand() * 0.05, 0.045, 0.1 + rand() * 0.05);
    gruppe.add(moos);
  }
  return gruppe;
}
