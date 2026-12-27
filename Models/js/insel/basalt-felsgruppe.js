import * as THREE from 'three';

// Je Stein: x, z, Halbachse X, Halbachse Z, Höhe, Drehung, Eckenzahl.
// Bei Variante a verläuft die lange Seite entlang der lokalen X-Achse.
const STEINE = {
  a: [
    [-1.43,  0.06, 0.57, 0.44, 0.32,  0.40, 6],
    [-0.69, -0.20, 0.76, 0.59, 0.57, -0.13, 7],
    [ 0.24, -0.22, 0.86, 0.64, 0.62,  0.32, 6],
    [ 1.27,  0.07, 0.66, 0.48, 0.40, -0.38, 6],
    [ 0.70,  0.55, 0.55, 0.37, 0.25,  0.10, 5],
    [-0.52,  0.55, 0.49, 0.35, 0.22,  0.56, 6],
  ],
  b: [
    [-0.50, -0.24, 0.91, 0.85, 3.05,  0.15, 6],
    [ 0.68, -0.29, 0.84, 0.76, 2.40, -0.21, 6],
    [-1.49,  0.04, 0.76, 0.71, 1.89,  0.28, 5],
    [ 0.07,  0.59, 0.86, 0.72, 1.64, -0.43, 6],
    [ 1.53,  0.19, 0.79, 0.64, 1.29,  0.33, 7],
    [-1.93,  0.63, 0.68, 0.50, 0.82, -0.20, 6],
    [ 0.98,  0.92, 0.59, 0.49, 0.76,  0.42, 5],
  ],
};

let basaltMaterial;

function zufallsgenerator(seed) {
  return () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  };
}

function gitterwert(x, y, raster) {
  x = ((x % raster) + raster) % raster;
  y = ((y % raster) + raster) % raster;
  let n = Math.imul(x + 19, 374761393) ^ Math.imul(y + 73, 668265263);
  n = Math.imul(n ^ (n >>> 13), 1274126177);
  return ((n ^ (n >>> 16)) >>> 0) / 4294967295;
}

function rauschen(u, v, raster) {
  const x = u * raster;
  const y = v * raster;
  const ix = Math.floor(x);
  const iy = Math.floor(y);
  const fx = x - ix;
  const fy = y - iy;
  const sx = fx * fx * (3 - 2 * fx);
  const sy = fy * fy * (3 - 2 * fy);
  const linksOben = gitterwert(ix, iy, raster);
  const rechtsOben = gitterwert(ix + 1, iy, raster);
  const linksUnten = gitterwert(ix, iy + 1, raster);
  const rechtsUnten = gitterwert(ix + 1, iy + 1, raster);
  const oben = THREE.MathUtils.lerp(linksOben, rechtsOben, sx);
  const unten = THREE.MathUtils.lerp(linksUnten, rechtsUnten, sx);
  return THREE.MathUtils.lerp(oben, unten, sy);
}

function texturAusPixeln(pixel, groesse, farbraum) {
  const textur = new THREE.DataTexture(
    pixel, groesse, groesse, THREE.RGBAFormat, THREE.UnsignedByteType
  );
  textur.colorSpace = farbraum;
  textur.wrapS = textur.wrapT = THREE.RepeatWrapping;
  textur.magFilter = THREE.LinearFilter;
  textur.minFilter = THREE.LinearMipmapLinearFilter;
  textur.generateMipmaps = true;
  textur.needsUpdate = true;
  return textur;
}

function getBasaltMaterial() {
  if (basaltMaterial) return basaltMaterial;

  const groesse = 128;
  const farbe = new Uint8Array(groesse * groesse * 4);
  const relief = new Uint8Array(farbe.length);
  const { lerp, smoothstep } = THREE.MathUtils;

  for (let y = 0; y < groesse; y++) {
    for (let x = 0; x < groesse; x++) {
      const u = (x + 0.5) / groesse;
      const v = (y + 0.5) / groesse;
      const wolken = rauschen(u, v, 5);
      const splitter = rauschen(u + 0.37, v + 0.19, 19);
      const korn = rauschen(u, v, 63);

      const steinton = 40 + 23 * wolken + 13 * splitter + 14 * (korn - 0.5);
      const flechtenfeld = 0.53 * wolken + 0.32 * splitter + 0.15 * korn;
      const flechte = 0.88 * smoothstep(flechtenfeld, 0.60, 0.76);
      const oliv = smoothstep(rauschen(u + 0.23, v - 0.41, 7), 0.33, 0.72);
      const sprenkel = 16 * (korn - 0.5);

      const p = 4 * (y * groesse + x);
      farbe[p]     = lerp(steinton,     lerp(120,  98, oliv) + sprenkel, flechte);
      farbe[p + 1] = lerp(steinton + 2, lerp(123, 113, oliv) + sprenkel, flechte);
      farbe[p + 2] = lerp(steinton + 3, lerp(119,  85, oliv) + sprenkel, flechte);
      farbe[p + 3] = 255;

      const hoehe = 96 + 61 * splitter + 44 * korn + 22 * flechte;
      relief[p] = relief[p + 1] = relief[p + 2] = hoehe;
      relief[p + 3] = 255;
    }
  }

  basaltMaterial = new THREE.MeshStandardMaterial({
    name: 'Basalt mit graugrünen Flechten',
    map: texturAusPixeln(farbe, groesse, THREE.SRGBColorSpace),
    bumpMap: texturAusPixeln(relief, groesse, THREE.NoColorSpace),
    bumpScale: 0.028,
    roughness: 0.91,
    metalness: 0,
    vertexColors: true,
  });

  return basaltMaterial;
}

function createSteinGeometrie(rx, rz, hoehe, ecken, kap, rand) {
  const winkelVersatz = rand() * Math.PI * 2;
  const neigung = kap ? 0.42 : 0.20;
  const driftX = (rand() - 0.5) * rx * neigung;
  const driftZ = (rand() - 0.5) * rz * neigung;
  const u0 = rand();
  const v0 = rand();
  const uvProMeter = 0.92;
  const steinhelligkeit = 0.87 + rand() * 0.22;

  // Höhe und Radius der vier Ringe: Sockel, Flanke, Schulter, Bruchfläche.
  const profil = kap
    ? [[0, 1.00], [0.13, 1.04], [0.83, 0.88], [1, 0.73]]
    : [[0, 0.90], [0.21, 1.04], [0.73, 0.92], [1, 0.62]];

  const umriss = Array.from({ length: ecken }, (_, i) => {
    const winkel = winkelVersatz + (2 * Math.PI / ecken) * (i + (rand() - 0.5) * 0.28);
    const radius = 0.87 + rand() * 0.26;
    return [Math.cos(winkel) * rx * radius, Math.sin(winkel) * rz * radius];
  });

  const ringe = profil.map(([t, radius], ring) => umriss.map(([x, z]) => {
    const versatz = ring === 0 ? 1 : 0.94 + rand() * 0.12;
    const y = ring === 0 ? 0 : hoehe * (t + (rand() - 0.5) * 0.07);
    return new THREE.Vector3(
      x * radius * versatz + driftX * t,
      y,
      z * radius * versatz + driftZ * t
    );
  }));

  const positionen = [];
  const uvs = [];
  const farben = [];

  function ecke(p, u, v) {
    positionen.push(p.x, p.y, p.z);
    uvs.push(u0 + u * uvProMeter, v0 + v * uvProMeter);

    // Am Fuß wirkt der Stein dunkler, ohne eine harte Wasserlinie einzubacken.
    const trocken = THREE.MathUtils.smoothstep(p.y, 0, kap ? 0.40 : 0.21);
    const licht = steinhelligkeit * THREE.MathUtils.lerp(0.52, 1, trocken);
    farben.push(licht, licht, licht);
  }

  let u = 0;
  for (let i = 0; i < ecken; i++) {
    const j = (i + 1) % ecken;
    const uNaechste = u + ringe[1][i].distanceTo(ringe[1][j]);
    for (let k = 0; k < ringe.length - 1; k++) {
      const a = ringe[k][i];
      const b = ringe[k][j];
      const c = ringe[k + 1][j];
      const d = ringe[k + 1][i];
      ecke(a, u, a.y);
      ecke(d, u, d.y);
      ecke(b, uNaechste, b.y);
      ecke(b, uNaechste, b.y);
      ecke(d, u, d.y);
      ecke(c, uNaechste, c.y);
    }
    u = uNaechste;
  }

  const fussMitte = new THREE.Vector3(0, 0, 0);
  const kopfMitte = new THREE.Vector3(driftX, hoehe * 0.99, driftZ);
  const kopf = ringe[ringe.length - 1];
  const deckEcke = (p) => ecke(p, p.x, p.z);

  for (let i = 0; i < ecken; i++) {
    const j = (i + 1) % ecken;
    deckEcke(fussMitte);
    deckEcke(ringe[0][i]);
    deckEcke(ringe[0][j]);
    deckEcke(kopfMitte);
    deckEcke(kopf[j]);
    deckEcke(kopf[i]);
  }

  // Nicht indiziert: getrennte Flächennormalen für scharfe Bruchkanten.
  const geometrie = new THREE.BufferGeometry();
  geometrie.setAttribute('position', new THREE.Float32BufferAttribute(positionen, 3));
  geometrie.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geometrie.setAttribute('color', new THREE.Float32BufferAttribute(farben, 3));
  geometrie.computeVertexNormals();
  return geometrie;
}

export function createBasaltFelsgruppe(variant = 'a') {
  const typ = variant === 'b' ? 'b' : 'a';
  const kap = typ === 'b';
  const gruppe = new THREE.Group();
  gruppe.name = `BasaltFelsgruppe_${typ}`;

  const rand = zufallsgenerator(kap ? 8731 : 4177);
  const material = getBasaltMaterial();

  STEINE[typ].forEach(([x, z, rx, rz, hoehe, drehung, ecken], i) => {
    const stein = new THREE.Mesh(
      createSteinGeometrie(rx, rz, hoehe, ecken, kap, rand),
      material
    );
    stein.name = `${gruppe.name}_Stein_${i + 1}`;
    stein.position.set(x, 0, z);
    stein.rotation.y = drehung;
    stein.castShadow = true;
    stein.receiveShadow = true;
    gruppe.add(stein);
  });

  // Tatsächliche Außenkante nach der Drehung zentrieren; y bleibt unverändert.
  const mitte = new THREE.Box3()
    .setFromObject(gruppe, true)
    .getCenter(new THREE.Vector3());

  for (const stein of gruppe.children) {
    stein.position.x -= mitte.x;
    stein.position.z -= mitte.z;
  }

  return gruppe;
}
