import * as THREE from 'three';

// Küstenfelsen: kleine Ufersteine in 2–5er-Clustern, rundlich gewaschen
// (Sandstein/Korallenkalk, warm hell), als Streu am Strand. Kollisionsfrei.
const CLUSTER = {
  a: [
    // x, z, Halbachsen, Höhe, Drehung
    [0, 0, 0.30, 0.24, 0.17, 0.2],
    [0.42, 0.14, 0.20, 0.17, 0.12, -0.5],
    [-0.34, -0.10, 0.16, 0.14, 0.10, 1.1],
    [0.12, -0.30, 0.12, 0.10, 0.08, 0.7],
  ],
  b: [
    [0, 0, 0.22, 0.19, 0.14, 0.9],
    [0.30, -0.16, 0.15, 0.12, 0.09, -0.3],
  ],
  c: [
    [0, 0, 0.26, 0.21, 0.15, 0.4],
    [-0.30, 0.12, 0.18, 0.15, 0.11, -0.8],
    [0.22, 0.24, 0.13, 0.11, 0.08, 1.4],
    [-0.06, -0.26, 0.11, 0.09, 0.07, 0.2],
    [0.38, 0.06, 0.10, 0.08, 0.06, -1.2],
  ],
};

let material;

function getMaterial() {
  if (material) return material;
  // Korallenkalk: heller warmer Ton mit Poren (prozedurale DataTexture).
  const groesse = 64;
  const daten = new Uint8Array(groesse * groesse * 4);
  let s = 4211;
  const rand = () => {
    s = (Math.imul(1664525, s) + 1013904223) >>> 0;
    return s / 4294967296;
  };
  for (let y = 0; y < groesse; y++) {
    for (let x = 0; x < groesse; x++) {
      const i = (y * groesse + x) * 4;
      const poren = rand() < 0.08 ? -28 : 0;
      const korn = (rand() - 0.5) * 16;
      const wellen = 9 * Math.sin(x * 0.5 + Math.sin(y * 0.22) * 2.2);
      const ton = korn + wellen * 0.6 + poren;
      daten[i] = THREE.MathUtils.clamp(186 + ton, 0, 255);
      daten[i + 1] = THREE.MathUtils.clamp(171 + ton, 0, 255);
      daten[i + 2] = THREE.MathUtils.clamp(146 + ton, 0, 255);
      daten[i + 3] = 255;
    }
  }
  const map = new THREE.DataTexture(daten, groesse, groesse, THREE.RGBAFormat);
  map.colorSpace = THREE.SRGBColorSpace;
  map.wrapS = map.wrapT = THREE.RepeatWrapping;
  map.magFilter = THREE.LinearFilter;
  map.minFilter = THREE.LinearMipmapLinearFilter;
  map.generateMipmaps = true;
  map.needsUpdate = true;
  material = new THREE.MeshStandardMaterial({ map, roughness: 0.96, vertexColors: true });
  return material;
}

export function createKuestenfelsen(variant = 'a') {
  const key = ['b', 'c'].includes(variant) ? variant : 'a';
  const gruppe = new THREE.Group();
  gruppe.name = `Kuestenfelsen_${key}`;
  const mat = getMaterial();

  let s = (key === 'a' ? 811 : key === 'b' ? 1213 : 1699);
  const rand = () => {
    s = (Math.imul(1664525, s) + 1013904223) >>> 0;
    return s / 4294967296;
  };

  CLUSTER[key].forEach(([x, z, rx, rz, hoehe, dreh], i) => {
    const ecken = 6 + Math.floor(rand() * 2);
    const ringe = [];
    const stufen = 4;
    for (let k = 0; k <= stufen; k++) {
      const t = k / stufen;
      const schrumpf = k === stufen ? 0.45 : 1 - t * 0.25;
      const ringPunkte = [];
      for (let e = 0; e < ecken; e++) {
        const winkel = (e / ecken) * Math.PI * 2 + dreh + (rand() - 0.5) * 0.3;
        const wobble = 0.85 + rand() * 0.3;
        ringPunkte.push(new THREE.Vector3(
          Math.cos(winkel) * rx * wobble * schrumpf,
          hoehe * t * (k === stufen ? 1 : 0.92 + rand() * 0.16),
          Math.sin(winkel) * rz * wobble * schrumpf,
        ));
      }
      ringe.push(ringPunkte);
    }

    const positionen = [];
    const farben = [];
    const helligkeit = 0.82 + rand() * 0.3;
    for (let k = 0; k < stufen; k++) {
      for (let e = 0; e < ecken; e++) {
        const e1 = (e + 1) % ecken;
        const a = ringe[k][e];
        const b = ringe[k][e1];
        const c = ringe[k + 1][e1];
        const d = ringe[k + 1][e];
        for (const p of [a, d, b, b, d, c]) {
          positionen.push(p.x, p.y, p.z);
          // Fuß dunkler (Nasssaum), Kopf heller (Sonnenbleiche).
          const licht = helligkeit * THREE.MathUtils.lerp(0.7, 1.06, p.y / hoehe);
          farben.push(licht, licht, licht);
        }
      }
    }
    // Deckfläche (leicht gewölbt über den obersten Ring).
    const oben = ringe[stufen];
    const mitte = new THREE.Vector3(0, hoehe, 0);
    for (let e = 0; e < ecken; e++) {
      const e1 = (e + 1) % ecken;
      const a = oben[e];
      const b = oben[e1];
      for (const p of [mitte, a, b]) {
        positionen.push(p.x, p.y, p.z);
        farben.push(helligkeit * 1.1, helligkeit * 1.1, helligkeit * 1.08);
      }
    }

    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(positionen, 3));
    geo.setAttribute('color', new THREE.Float32BufferAttribute(farben, 3));
    geo.computeVertexNormals();

    const stein = new THREE.Mesh(geo, mat);
    stein.name = `Kuestenfelsen_${key}_Stein_${i + 1}`;
    stein.position.set(x, 0, z);
    stein.castShadow = true;
    stein.receiveShadow = true;
    gruppe.add(stein);
  });

  return gruppe;
}
