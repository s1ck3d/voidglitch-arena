import * as THREE from 'three';

const BREITE = 168;
const TIEFE = 136;
const DICKE = 0.4;
const ROUTEN_HALBBREITE = 5;
const RING_MITTELRADIUS = 9.5;

// Ein Quadrant genügt: Die Zuläufe und Außenwege werden an x und z gespiegelt.
// Die Punkte sind auf die verdoppelte Karte skaliert (Karte 168 × 136 m).
const MITTELZULAUF = [
  [9.5, 0],
  [36, 0],
  [48, 7],
  [58, 15],
  [70, 10],
];

const AUSSENWEG = [
  [0, 50],
  [14, 44],
  [28, 36],
  [46, 36],
  [58, 32],
  [68, 22],
  [70, 10],
];

const PALETTEN = {
  a: {
    platz: 0xada18c,
    mitte: 0x768e88,
    mittelrand: 0xc5d3bb,
    aussen: 0xa87558,
    aussenrand: 0xe0ba8c,
    sockel: 0x6e6456,
  },
  b: {
    platz: 0xa8a39a,
    mitte: 0x697f86,
    mittelrand: 0xb9d1ce,
    aussen: 0x9e6a50,
    aussenrand: 0xd8af87,
    sockel: 0x64615b,
  },
};

function abstandZumLinienzug(x, z, punkte) {
  let minimum = Infinity;

  for (let i = 1; i < punkte.length; i++) {
    const [ax, az] = punkte[i - 1];
    const [bx, bz] = punkte[i];
    const dx = bx - ax;
    const dz = bz - az;
    const t = THREE.MathUtils.clamp(
      ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz),
      0,
      1,
    );

    minimum = Math.min(minimum, Math.hypot(x - ax - t * dx, z - az - t * dz));
  }

  return minimum;
}

function steinton(x, z) {
  const spalte = Math.floor(Math.abs(x));
  const zeile = Math.floor(Math.abs(z));
  let hash = Math.imul(spalte + 1, 0x45d9f3b) ^ Math.imul(zeile + 1, 0x27d4eb2d);
  hash ^= hash >>> 16;
  return 0.93 + (hash & 255) * (0.14 / 255);
}

function createFugentextur() {
  const groesse = 64;
  const daten = new Uint8Array(groesse * groesse * 4);

  for (let z = 0; z < groesse; z++) {
    for (let x = 0; x < groesse; x++) {
      const rand = Math.min(x, z, groesse - 1 - x, groesse - 1 - z);
      const ton = rand === 0 ? 112 : rand === 1 ? 208 : 255;
      const i = (z * groesse + x) * 4;
      daten[i] = ton;
      daten[i + 1] = ton;
      daten[i + 2] = ton;
      daten[i + 3] = 255;
    }
  }

  const textur = new THREE.DataTexture(daten, groesse, groesse, THREE.RGBAFormat);
  textur.name = 'Festplatzboden – Pflasterfugen';
  textur.wrapS = THREE.RepeatWrapping;
  textur.wrapT = THREE.RepeatWrapping;
  textur.repeat.set(BREITE, TIEFE);
  textur.magFilter = THREE.LinearFilter;
  textur.minFilter = THREE.LinearMipmapLinearFilter;
  textur.generateMipmaps = true;
  textur.needsUpdate = true;
  return textur;
}

export function createFestplatzboden(variant = 'a') {
  const palette = variant === 'b' ? PALETTEN.b : PALETTEN.a;
  const raster = new THREE.BoxGeometry(BREITE, DICKE, TIEFE, BREITE, 1, TIEFE);
  const geometrie = raster.toNonIndexed();
  raster.dispose();

  const positionen = geometrie.getAttribute('position');
  const farben = new Float32Array(positionen.count * 3).fill(1);

  // Der Ursprung bleibt in der Platzmitte auf der geschlossenen Oberseite.
  for (let i = 0; i < positionen.count; i++) {
    positionen.setY(i, positionen.getY(i) > 0 ? 0 : -DICKE);
  }
  positionen.needsUpdate = true;

  const oberseite = geometrie.groups.find(({ materialIndex }) => materialIndex === 2);
  const farbe = new THREE.Color();

  // Je sechs aufeinanderfolgende Vertices bilden einen bündigen Pflasterstein.
  for (let i = oberseite.start; i < oberseite.start + oberseite.count; i += 6) {
    let x = 0;
    let z = 0;
    for (let ecke = 0; ecke < 6; ecke++) {
      x += positionen.getX(i + ecke);
      z += positionen.getZ(i + ecke);
    }
    x = Math.abs(x / 6);
    z = Math.abs(z / 6);

    // Der kurze Mittelweg teilt sich um den Kern in zwei Halbkreise.
    const mitte = Math.min(
      Math.abs(Math.hypot(x, z) - RING_MITTELRADIUS),
      abstandZumLinienzug(x, z, MITTELZULAUF),
    );
    const aussen = abstandZumLinienzug(x, z, AUSSENWEG);

    let ton = palette.platz;
    if (mitte <= ROUTEN_HALBBREITE && mitte <= aussen) {
      ton = mitte >= 1.6 ? palette.mittelrand : palette.mitte;
    } else if (aussen <= ROUTEN_HALBBREITE) {
      ton = aussen >= 1.6 ? palette.aussenrand : palette.aussen;
    }

    farbe.setHex(ton).multiplyScalar(steinton(x, z));
    for (let ecke = 0; ecke < 6; ecke++) {
      const index = (i + ecke) * 3;
      farben[index] = farbe.r;
      farben[index + 1] = farbe.g;
      farben[index + 2] = farbe.b;
    }
  }

  geometrie.setAttribute('color', new THREE.BufferAttribute(farben, 3));
  geometrie.computeBoundingBox();
  geometrie.computeBoundingSphere();

  const sockel = new THREE.MeshStandardMaterial({
    color: palette.sockel,
    roughness: 1,
  });

  const pflaster = new THREE.MeshStandardMaterial({
    vertexColors: true,
    map: createFugentextur(),
    roughness: 0.94,
    // Bündige Ringsegmente bleiben sichtbar, ohne die Bodenhöhe zu ändern.
    polygonOffset: true,
    polygonOffsetFactor: 1,
    polygonOffsetUnits: 1,
  });

  const boden = new THREE.Mesh(geometrie, [sockel, sockel, pflaster, sockel, sockel, sockel]);
  boden.name = 'Festplatzboden';
  boden.receiveShadow = true;
  return boden;
}
