// AUTO-GENERIERT von Umgebung/assets/build-assets.mjs – nicht von Hand ändern.
// Klassisches Skript (kein ES-Modul): läuft unter http:// und file:///.
// Quelle: Models/js/pulsader/*.js (dort bleibt die Modul-Fassung bestehen).
(function (window) {
'use strict';
if (!window.THREE) { console.error('[Assets] THREE fehlt – three.min.js muss vorher geladen sein.'); return; }
window.PULSADER_ASSETS = {};
// ---- schiefergrund.js (createPulsaderFloor) ----
(function () {
'use strict';
const THREE = window.THREE;
const SIZE = 4;
const HEIGHT = 0.25;
const RESOLUTION = 192;
const TAU = Math.PI * 2;

const geometry = new THREE.BoxGeometry(SIZE, HEIGHT, SIZE);
const surfaces = new Map();

const sideMaterial = new THREE.MeshStandardMaterial({
  name: 'Pulsader_Schieferflanke',
  color: 0x29262b,
  roughness: 0.94,
});

const bottomMaterial = new THREE.MeshStandardMaterial({
  name: 'Pulsader_Schieferunterseite',
  color: 0x1c1a1f,
  roughness: 1,
});

function mix(a, b, t) {
  return a + (b - a) * t;
}

function smoothstep(min, max, value) {
  const t = Math.max(0, Math.min(1, (value - min) / (max - min)));
  return t * t * (3 - 2 * t);
}

function hash(x, z, seed) {
  let n = Math.imul(x + 1, 0x9e3779b1)
    ^ Math.imul(z + 1, 0x85ebca77)
    ^ seed;
  n = Math.imul(n ^ (n >>> 16), 0x7feb352d);
  n = Math.imul(n ^ (n >>> 15), 0x846ca68b);
  return ((n ^ (n >>> 16)) >>> 0) / 0xffffffff;
}

// Periodisches Werterauschen: u = 0 und u = 1 treffen aufeinander,
// ebenso v = 0 und v = 1.
function noise(u, v, cells, seed) {
  const x = u * cells;
  const z = v * cells;
  const ix = Math.floor(x);
  const iz = Math.floor(z);
  const tx = smoothstep(0, 1, x - ix);
  const tz = smoothstep(0, 1, z - iz);

  const x0 = ix % cells;
  const z0 = iz % cells;
  const x1 = (x0 + 1) % cells;
  const z1 = (z0 + 1) % cells;

  return mix(
    mix(hash(x0, z0, seed), hash(x1, z0, seed), tx),
    mix(hash(x0, z1, seed), hash(x1, z1, seed), tx),
    tz,
  );
}

function makeTexture(pixels, name, colorSpace) {
  const texture = new THREE.DataTexture(
    pixels, RESOLUTION, RESOLUTION, THREE.RGBAFormat,
  );
  texture.name = name;
  texture.colorSpace = colorSpace;
  texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
  texture.magFilter = THREE.LinearFilter;
  texture.minFilter = THREE.LinearMipmapLinearFilter;
  texture.generateMipmaps = true;
  texture.needsUpdate = true;
  return texture;
}

function makeSurface(variant) {
  const isB = variant === 'b';
  const rgba = new Uint8Array(RESOLUTION * RESOLUTION * 4);
  const glow = new Uint8Array(rgba.length);

  for (let z = 0; z < RESOLUTION; z++) {
    for (let x = 0; x < RESOLUTION; x++) {
      const u = x / (RESOLUTION - 1);
      const v = z / (RESOLUTION - 1);
      const i = 4 * (z * RESOLUTION + x);

      const broad = noise(u, v, 5, 17);
      const warp = noise(u, v, 9, 31);
      const chips = noise(u, v, 21, 59);
      const grain = noise(u, v, 72, 83);

      const phase = TAU * (2 * u + v + 0.46 * broad + 0.14 * warp);
      const layers = Math.sin(phase);
      const vein = 1 - smoothstep(0.018, 0.14, Math.abs(layers));
      const fractures = smoothstep(0.34, 0.71, chips);

      const edge = Math.min(u, v, 1 - u, 1 - v);
      const interior = smoothstep(0.025, 0.15, edge);
      const tint = interior * (isB ? 0.92 : 0.30) * vein * fractures;
      const fleck = interior * (isB ? 1 : 0.38)
        * vein * smoothstep(0.66, 0.86, chips);

      const slate = 45 + 19 * (broad - 0.5)
        + 8 * (grain - 0.5) + 4 * layers + 6 * vein;

      rgba[i]     = Math.round(mix(slate, 106, tint) + 15 * fleck);
      rgba[i + 1] = Math.round(mix(slate - 2, 42, tint) + 40 * fleck);
      rgba[i + 2] = Math.round(mix(slate + 3, 81, tint) - 8 * fleck);
      rgba[i + 3] = 255;

      const mask = Math.round(185 * fleck);
      glow[i] = glow[i + 1] = glow[i + 2] = mask;
      glow[i + 3] = 255;
    }
  }

  return new THREE.MeshStandardMaterial({
    name: `Pulsader_Schiefergrund_${variant}`,
    map: makeTexture(rgba, `Pulsader_Stein_${variant}`, THREE.SRGBColorSpace),
    roughness: 0.86,
    metalness: 0,
    emissive: 0xb8f24b,
    emissiveMap: makeTexture(
      glow, `Pulsader_Mineralmaske_${variant}`, THREE.NoColorSpace,
    ),
    emissiveIntensity: isB ? 0.34 : 0.20,
  });
}

function createPulsaderFloor(variant = 'a') {
  const key = variant === 'b' ? 'b' : 'a';
  if (!surfaces.has(key)) {
    surfaces.set(key, makeSurface(key));
  }

  const group = new THREE.Group();
  group.name = `Pulsader_01_Schiefergrund_${key}`;

  // BoxGeometry-Materialreihenfolge: +X, −X, +Y, −Y, +Z, −Z.
  const tile = new THREE.Mesh(geometry, [
    sideMaterial,
    sideMaterial,
    surfaces.get(key),
    bottomMaterial,
    sideMaterial,
    sideMaterial,
  ]);
  tile.name = 'Schieferplatte';
  tile.position.y = HEIGHT / 2;
  tile.receiveShadow = true;
  group.add(tile);

  return group;
}
window.PULSADER_ASSETS.schiefergrund = createPulsaderFloor;
})();

// ---- rueckenrampe.js (createPulsaderRidgeRamp) ----
(function () {
'use strict';
const THREE = window.THREE;
const smooth = THREE.MathUtils.smoothstep;
const mix = THREE.MathUtils.lerp;

function hash(x, y) {
  let n = Math.imul(x + 137, 0x1f123bb5) ^ Math.imul(y + 251, 0x5f356495);
  n = Math.imul(n ^ (n >>> 16), 0x45d9f3b);
  return ((n ^ (n >>> 16)) >>> 0) / 4294967296;
}

function noise(x, y) {
  const ix = Math.floor(x);
  const iy = Math.floor(y);
  const tx = smooth(x - ix, 0, 1);
  const ty = smooth(y - iy, 0, 1);

  return mix(
    mix(hash(ix, iy), hash(ix + 1, iy), tx),
    mix(hash(ix, iy + 1), hash(ix + 1, iy + 1), tx),
    ty
  );
}

function makeTexture(data, width, height, name, isColor) {
  const texture = new THREE.DataTexture(
    data, width, height, THREE.RGBAFormat, THREE.UnsignedByteType
  );
  texture.name = name;
  texture.colorSpace = isColor ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  texture.magFilter = THREE.LinearFilter;
  texture.minFilter = THREE.LinearMipmapLinearFilter;
  texture.generateMipmaps = true;
  texture.anisotropy = 4;
  texture.needsUpdate = true;
  return texture;
}

function makeSurfaceMaps(worn) {
  const width = 512;
  const height = 512;
  const color = new Uint8Array(width * height * 4);
  const relief = new Uint8Array(color.length);

  for (let y = 0; y < height; y++) {
    const v = (y + 0.5) / height;

    const veinA = 0.24 + 0.065 * Math.sin(v * 8)
      + 0.036 * (noise(v * 48, 7) - 0.5);
    const veinB = 0.77 + 0.055 * Math.sin(v * 11 + 1)
      + 0.032 * (noise(v * 54, 19) - 0.5);
    const trackA = 0.38 + 0.035 * Math.sin(v * 10);
    const trackB = 0.62 + 0.040 * Math.sin(v * 8 + 2);
    const limeRow = Math.abs(v - 0.14) < 0.016 || Math.abs(v - 0.86) < 0.016;

    for (let x = 0; x < width; x++) {
      const u = (x + 0.5) / width;
      const i = (y * width + x) * 4;
      const grain = hash(x, y) - 0.5;
      const stone = noise(u * 23 + 4, v * 57 + 2);

      // Querlamellen: dunkle Fuge und schmale, gebrochene Schieferkante.
      const band = v * 18 + 0.13 * (noise(u * 24, v * 29) - 0.5);
      const row = Math.floor(band);
      const f = band - row;
      const joint = 1 - smooth(Math.min(f, 1 - f), 0.012, 0.057);
      const lip = smooth(f, 0.025, 0.056) * (1 - smooth(f, 0.070, 0.144));
      const graphite = 24 + 9 * (hash(row, 41) - 0.5)
        + 12 * (stone - 0.5) + 8 * grain - 12 * joint + 10 * lip;

      const veinDistance = Math.min(Math.abs(u - veinA), Math.abs(u - veinB));
      const berry = (1 - smooth(veinDistance, 0.002, 0.010))
        * (0.42 + 0.46 * stone) * (1 - 0.56 * joint);

      let r = mix(graphite, 72, berry);
      let g = mix(graphite - 2, 32, berry);
      let b = mix(graphite + 4, 67, berry);

      if (worn) {
        // Zwei unregelmäßige Laufspuren mit feinen Kratzern in Rampenrichtung.
        const distance = Math.min(Math.abs(u - trackA), Math.abs(u - trackB));
        const lane = 1 - smooth(distance, 0.026, 0.101);
        const scuff = 0.7 * noise(u * 103, v * 20) + 0.3 * stone;
        const wear = lane * smooth(scuff, 0.34, 0.75) * (1 - 0.86 * joint);
        r = mix(r, 112 + 12 * grain, wear);
        g = mix(g, 105 + 12 * grain, wear);
        b = mix(b, 117 + 12 * grain, wear);
      }

      const edge = Math.min(u, 1 - u);
      if (limeRow && Math.abs(edge - 0.043) < 0.007) {
        const inlay = (0.82 + 0.18 * stone) * (1 - 0.48 * joint);
        r = mix(r, 170, inlay);
        g = mix(g, 218, inlay);
        b = mix(b, 51, inlay);
      }

      color[i] = r;
      color[i + 1] = g;
      color[i + 2] = b;
      color[i + 3] = 255;

      // Nur die Schieferstruktur prägt das Relief, nicht Abrieb oder Farbe.
      const h = 135 + 14 * (stone - 0.5) + 8 * grain - 69 * joint + 32 * lip;
      relief[i] = relief[i + 1] = relief[i + 2] = h;
      relief[i + 3] = 255;
    }
  }

  return {
    map: makeTexture(color, width, height, 'Pulsader_Ramp_Slate', true),
    bumpMap: makeTexture(relief, width, height, 'Pulsader_Ramp_Relief', false),
  };
}

function makeShellMap() {
  const size = 256;
  const data = new Uint8Array(size * size * 4);

  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const u = (x + 0.5) / size;
      const v = (y + 0.5) / size;
      const chip = noise(u * 18, v * 41);
      const seam = 0.5 + 0.5 * Math.sin(
        2 * Math.PI * (v * 12 + 0.29 * noise(u * 7, v * 20))
      );
      const layer = Math.pow(seam, 10);
      const base = 19 + 10 * (chip - 0.5) + 8 * (hash(x, y) - 0.5);
      const i = (y * size + x) * 4;

      data[i] = base + 14 * layer;
      data[i + 1] = base - 2 - 3 * layer;
      data[i + 2] = base + 4 + 9 * layer;
      data[i + 3] = 255;
    }
  }

  return makeTexture(data, size, size, 'Pulsader_Ramp_Graphite', true);
}

function makeWedgeGeometry() {
  const a = [-2, 0, -3];
  const b = [ 2, 0, -3];
  const c = [-2, 0,  3];
  const d = [ 2, 0,  3];
  const e = [-2, 2,  3];
  const f = [ 2, 2,  3];

  const positions = [];
  const uvs = [];
  const indices = [];

  // Getrennte Eckpunkte je Fläche ergeben harte Außenkanten und flache Normalen.
  function face(corners, coords) {
    const start = positions.length / 3;
    for (let i = 0; i < corners.length; i++) {
      positions.push(...corners[i]);
      uvs.push(...coords[i]);
    }
    for (let i = 1; i < corners.length - 1; i++) {
      indices.push(start, start + i, start + i + 1);
    }
  }

  face([a, e, f, b], [[0, 0], [0, 1], [1, 1], [1, 0]]); // Lauffläche
  const surfaceCount = indices.length;

  face([a, c, e],    [[0, 0], [1, 0], [1, 1]]);         // linke Wange
  face([b, f, d],    [[0, 0], [1, 1], [1, 0]]);         // rechte Wange
  face([c, d, f, e], [[0, 0], [1, 0], [1, 1], [0, 1]]); // Plateauanschluss
  face([a, b, d, c], [[0, 0], [1, 0], [1, 1], [0, 1]]); // Unterseite

  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geometry.setIndex(indices);
  geometry.addGroup(0, surfaceCount, 0);
  geometry.addGroup(surfaceCount, indices.length - surfaceCount, 1);
  geometry.computeVertexNormals();
  geometry.computeBoundingBox();
  geometry.computeBoundingSphere();
  return geometry;
}

function createPulsaderRidgeRamp(variant = 'a') {
  const worn = variant === 'b';
  const surface = new THREE.MeshStandardMaterial({
    name: worn ? 'Pulsader_Slate_Worn' : 'Pulsader_Slate_Dark',
    ...makeSurfaceMaps(worn),
    bumpScale: 0.035,
    roughness: worn ? 0.83 : 0.92,
  });
  const shell = new THREE.MeshStandardMaterial({
    name: 'Pulsader_Graphite_Shell',
    map: makeShellMap(),
    roughness: 0.96,
  });

  const ramp = new THREE.Mesh(makeWedgeGeometry(), [surface, shell]);
  ramp.name = 'Pulsader_RidgeRamp_Wedge';
  ramp.castShadow = true;
  ramp.receiveShadow = true;

  const group = new THREE.Group();
  group.name = `Pulsader_RidgeRamp_${worn ? 'b' : 'a'}`;
  group.add(ramp);
  return group;
}
window.PULSADER_ASSETS.rueckenrampe = createPulsaderRidgeRamp;
})();

// ---- rueckenblock.js (createPulsaderRidgeBlock) ----
(function () {
'use strict';
const THREE = window.THREE;
const HALF = 2;
const HEIGHT = 2;
const ROWS = [0, 0.15, 0.33, 0.53, 0.72, 0.91, 1];

const mix = (a, b, t) => a + (b - a) * t;
const clamp01 = x => Math.min(1, Math.max(0, x));
const ease = x => {
  const t = clamp01(x);
  return t * t * (3 - 2 * t);
};
const byte = x => Math.round(Math.min(255, Math.max(0, x)));

function hash(x, y, seed) {
  let h = Math.imul(x, 374761393) ^ Math.imul(y, 668265263) ^ seed;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967295;
}

function noise(x, y, seed) {
  const ix = Math.floor(x);
  const iy = Math.floor(y);
  const u = ease(x - ix);
  const v = ease(y - iy);

  return mix(
    mix(hash(ix, iy, seed), hash(ix + 1, iy, seed), u),
    mix(hash(ix, iy + 1, seed), hash(ix + 1, iy + 1, seed), u),
    v,
  );
}

// Dieselbe Höhenlinie steuert den Bruch im Mesh und die Ader in der Textur.
function fractureHeight(u) {
  return 0.53
    + (noise(u * 9, 0, 71) - 0.5) * 0.12
    + (noise(u * 21, 0, 73) - 0.5) * 0.025;
}

function limeVein(u, v) {
  const center = fractureHeight(u);
  const width = mix(0.004, 0.012, noise(u * 17, 0, 83));
  const main = (1 - ease((Math.abs(v - center) - width * 0.5) / width))
    * ease((u - 0.08) / 0.07)
    * ease((0.93 - u) / 0.08);

  const branchCenter = center + 0.45 * (u - 0.52);
  const branch = (1 - ease((Math.abs(v - branchCenter) - 0.002) / 0.005))
    * ease((u - 0.52) / 0.025)
    * ease((0.73 - u) / 0.075);

  return Math.max(main, branch * 0.8);
}

function dataTexture(bytes, width, height, name, colorSpace) {
  const texture = new THREE.DataTexture(
    bytes, width, height, THREE.RGBAFormat, THREE.UnsignedByteType,
  );
  texture.name = name;
  texture.colorSpace = colorSpace;
  texture.magFilter = THREE.LinearFilter;
  texture.minFilter = THREE.LinearMipmapLinearFilter;
  texture.generateMipmaps = true;
  texture.needsUpdate = true;
  return texture;
}

function slateMaterial(kind) {
  const top = kind === 'plateau';
  const broken = kind === 'bruchkante';
  const width = 256;
  const height = top ? 256 : 128;
  const color = new Uint8Array(width * height * 4);
  const glow = broken ? new Uint8Array(color.length) : null;

  for (let y = 0; y < height; y++) {
    const v = (y + 0.5) / height;

    for (let x = 0; x < width; x++) {
      const u = (x + 0.5) / width;
      const warp = noise(u * 7, v * 3, 19) - 0.5;
      const strata = v * (top ? 9 : 13) + warp * (top ? 0.7 : 0.42);
      const distance = Math.abs(strata - Math.round(strata));
      const groove = 1 - ease((distance - 0.014) / 0.078);
      const lip = 1 - ease((Math.abs(distance - 0.11) - 0.012) / 0.05);
      const berry = groove * ease((noise(u * 6, strata * 0.24, 29) - 0.26) / 0.48);
      const stone = (noise(u * 13, v * (top ? 11 : 22), 31) - 0.5) * 21
        + (hash(x, y, 37) - 0.5) * 7
        - groove * 19 + lip * 5;
      const base = top ? 58 : 45;
      const vein = broken ? limeVein(u, v) : 0;
      const i = (y * width + x) * 4;

      color[i]     = byte(mix(base + stone + berry * 31, 182, vein));
      color[i + 1] = byte(mix(base + stone + 1 - berry * 5, 241, vein));
      color[i + 2] = byte(mix(base + stone + 7 + berry * 24, 55, vein));
      color[i + 3] = 255;

      if (glow) {
        const level = byte(255 * vein);
        glow[i] = glow[i + 1] = glow[i + 2] = level;
        glow[i + 3] = 255;
      }
    }
  }

  const material = new THREE.MeshStandardMaterial({
    name: `PULSADER_Schiefer_${kind}`,
    map: dataTexture(color, width, height, `${kind}_Farbe`, THREE.SRGBColorSpace),
    roughness: top ? 0.91 : 0.95,
    metalness: 0,
  });

  if (glow) {
    material.emissive.setHex(0xb6f137);
    material.emissiveIntensity = 0.36;
    material.emissiveMap = dataTexture(
      glow, width, height, `${kind}_Adermaske`, THREE.NoColorSpace,
    );
  }

  return material;
}

function createPulsaderRidgeBlock(variant = 'a') {
  if (variant !== 'a' && variant !== 'b') {
    throw new RangeError("Rückenblock: Variante muss 'a' oder 'b' sein.");
  }

  const broken = variant === 'b';
  const columns = broken ? 24 : 16;
  const front = ROWS.map((level, row) =>
    Array.from({ length: columns + 1 }, (_, col) => {
      const u = col / columns;
      const edge = ease(6 * Math.min(u, 1 - u));
      const x = mix(-HALF, HALF, u);
      if (row === 0) return [x, 0, HALF];

      if (row === ROWS.length - 1) {
        const bevel = broken
          ? mix(0.065, 0.22, noise(u * 10, 0, 53))
          : mix(0.018, 0.065, noise(u * 7, 0, 53));
        return [x, HEIGHT, HALF - bevel * edge];
      }

      const levelOffset = (noise(u * 8, row * 1.3, 59) - 0.5)
        * (broken ? 0.045 : 0.023) * edge;
      const y = HEIGHT * (broken && row === 3
        ? fractureHeight(u)
        : level + levelOffset);

      const recess = broken
        ? (row === 3 ? 0.12 : 0.025) + 0.085 * noise(u * 12, row * 2, 61)
        : (row % 2 ? 0.03 : 0.008) + 0.024 * noise(u * 9, row, 61);
      return [x, y, HALF - recess * edge];
    }),
  );

  const geometry = new THREE.BufferGeometry();
  const positions = [];
  const uvs = [];

  function patch(materialIndex, build) {
    const start = positions.length / 3;
    build();
    geometry.addGroup(start, positions.length / 3 - start, materialIndex);
  }

  function quad(a, b, c, d, project, flip = false) {
    const triangles = flip ? [a, b, d, b, c, d] : [a, b, c, a, c, d];
    for (const point of triangles) {
      positions.push(...point);
      uvs.push(...project(point));
    }
  }

  const uvFront = ([x, y]) => [(x + HALF) / (2 * HALF), y / HEIGHT];
  const uvBack = ([x, y]) => [(HALF - x) / (2 * HALF), y / HEIGHT];
  const uvLeft = ([, y, z]) => [(z + HALF) / (2 * HALF), y / HEIGHT];
  const uvRight = ([, y, z]) => [(HALF - z) / (2 * HALF), y / HEIGHT];
  const uvFlat = ([x, , z]) => [(x + HALF) / (2 * HALF), (HALF - z) / (2 * HALF)];

  patch(broken ? 2 : 0, () => {
    for (let row = 0; row < front.length - 1; row++) {
      for (let col = 0; col < columns; col++) {
        quad(
          front[row][col], front[row][col + 1],
          front[row + 1][col + 1], front[row + 1][col],
          uvFront, broken && (row + col) % 2 === 0,
        );
      }
    }
  });

  patch(1, () => {
    const rim = front[front.length - 1];
    for (let col = 0; col < columns; col++) {
      const a = rim[col];
      const b = rim[col + 1];
      quad(a, b, [b[0], HEIGHT, -HALF], [a[0], HEIGHT, -HALF], uvFlat);
    }
  });

  patch(0, () => {
    quad([HALF, 0, -HALF], [-HALF, 0, -HALF],
      [-HALF, HEIGHT, -HALF], [HALF, HEIGHT, -HALF], uvBack);
    quad([-HALF, 0, -HALF], [-HALF, 0, HALF],
      [-HALF, HEIGHT, HALF], [-HALF, HEIGHT, -HALF], uvLeft);
    quad([HALF, 0, HALF], [HALF, 0, -HALF],
      [HALF, HEIGHT, -HALF], [HALF, HEIGHT, HALF], uvRight);
    quad([-HALF, 0, -HALF], [HALF, 0, -HALF],
      [HALF, 0, HALF], [-HALF, 0, HALF], uvFlat);
  });

  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geometry.computeVertexNormals();
  geometry.computeBoundingBox();
  geometry.computeBoundingSphere();

  const materials = [slateMaterial('schichtkante'), slateMaterial('plateau')];
  if (broken) materials.push(slateMaterial('bruchkante'));

  const mesh = new THREE.Mesh(geometry, materials);
  mesh.name = 'PULSADER_Schieferkoerper';
  mesh.castShadow = true;
  mesh.receiveShadow = true;

  const group = new THREE.Group();
  group.name = `PULSADER_Rueckenblock_${variant}`;
  group.add(mesh);
  return group;
}
window.PULSADER_ASSETS.rueckenblock = createPulsaderRidgeBlock;
})();

// ---- felswand.js (createPulsaderRockWall) ----
(function () {
'use strict';
const THREE = window.THREE;
const WIDTH = 4;
const HEIGHT = 5;
const DEPTH = 0.8;
const RESOLUTION = 512;
const TAU = Math.PI * 2;

const geometry = new THREE.BoxGeometry(WIDTH, HEIGHT, DEPTH);
const surfaces = new Map();

const endMaterial = new THREE.MeshStandardMaterial({
  name: 'Pulsader_Felswand_Stirnseite',
  color: 0x29262d,
  roughness: 0.96,
});

const topMaterial = new THREE.MeshStandardMaterial({
  name: 'Pulsader_Felswand_Oberseite',
  color: 0x363139,
  roughness: 0.94,
});

const bottomMaterial = new THREE.MeshStandardMaterial({
  name: 'Pulsader_Felswand_Unterseite',
  color: 0x1c1a1f,
  roughness: 1,
});

function mix(a, b, t) {
  return a + (b - a) * t;
}

function clamp01(value) {
  return Math.max(0, Math.min(1, value));
}

function smoothstep(min, max, value) {
  const t = clamp01((value - min) / (max - min));
  return t * t * (3 - 2 * t);
}

function hash(x, y, seed) {
  let n = Math.imul(x + 1, 0x9e3779b1)
    ^ Math.imul(y + 1, 0x85ebca77)
    ^ seed;
  n = Math.imul(n ^ (n >>> 16), 0x7feb352d);
  n = Math.imul(n ^ (n >>> 15), 0x846ca68b);
  return ((n ^ (n >>> 16)) >>> 0) / 0xffffffff;
}

// Periodisches Werterauschen; die X-Texturkanten schließen bündig an.
function noise(u, v, cellsX, cellsY, seed) {
  const x = u * cellsX;
  const y = v * cellsY;
  const ix = Math.floor(x);
  const iy = Math.floor(y);
  const tx = smoothstep(0, 1, x - ix);
  const ty = smoothstep(0, 1, y - iy);

  const x0 = ix % cellsX;
  const y0 = iy % cellsY;
  const x1 = (x0 + 1) % cellsX;
  const y1 = (y0 + 1) % cellsY;

  return mix(
    mix(hash(x0, y0, seed), hash(x1, y0, seed), tx),
    mix(hash(x0, y1, seed), hash(x1, y1, seed), tx),
    ty,
  );
}

function makeTexture(pixels, name, colorSpace) {
  const texture = new THREE.DataTexture(
    pixels, RESOLUTION, RESOLUTION, THREE.RGBAFormat,
  );
  texture.name = name;
  texture.colorSpace = colorSpace;
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  texture.magFilter = THREE.LinearFilter;
  texture.minFilter = THREE.LinearMipmapLinearFilter;
  texture.generateMipmaps = true;
  texture.needsUpdate = true;
  return texture;
}

function writeGray(pixels, i, value) {
  const byte = Math.round(255 * clamp01(value));
  pixels[i] = pixels[i + 1] = pixels[i + 2] = byte;
  pixels[i + 3] = 255;
}

function fissureCenter(base, v, seed) {
  return base
    + 0.10 * (noise(base, v, 4, 7, seed) - 0.5)
    + 0.036 * (noise(base, v, 6, 27, seed + 1) - 0.5);
}

function makeSurface(variant) {
  const isB = variant === 'b';
  const albedo = new Uint8Array(RESOLUTION * RESOLUTION * 4);
  const relief = new Uint8Array(albedo.length);
  const glow = isB ? new Uint8Array(albedo.length) : null;

  for (let y = 0; y < RESOLUTION; y++) {
    const v = (y + 0.5) / RESOLUTION;
    const mainX = isB ? fissureCenter(0.58, v, 101) : 0;
    const leftX = isB ? fissureCenter(0.24, v, 131) : 0;
    const rightX = isB ? fissureCenter(0.81, v, 151) : 0;

    for (let x = 0; x < RESOLUTION; x++) {
      const u = (x + 0.5) / RESOLUTION;
      const i = 4 * (y * RESOLUTION + x);
      const broad = noise(u, v, 5, 6, 17);
      const warp = noise(u, v, 9, 11, 31);
      const chips = noise(u, v, 29, 37, 59);
      const grain = noise(u, v, 129, 157, 83);

      let stone = 45 + 20 * (broad - 0.5)
        + 9 * (chips - 0.5) + 8 * (grain - 0.5);
      let height = 0.54 + 0.16 * (chips - 0.5) + 0.10 * (grain - 0.5);
      let berry = 0;
      let lime = 0;

      if (!isB) {
        // Leicht versetzte waagerechte Lagen mit dunklen Schichtfugen.
        const phase = 15 * v + 0.58 * (broad - 0.5) + 0.22 * (warp - 0.5);
        const distance = Math.abs(phase - Math.round(phase));
        const seam = 1 - smoothstep(0.025, 0.18, distance);
        const ledge = Math.sin(TAU * phase);

        stone += 5 * ledge - 11 * seam;
        height += 0.075 * ledge - 0.17 * seam;
        berry = 0.22 * seam * smoothstep(0.30, 0.73, chips);
      } else {
        // Durchgehender Hauptriss und zwei stellenweise auslaufende Nebenrisse.
        const dMain = Math.abs(u - mainX);
        const main = 1 - smoothstep(0.003, 0.014, dMain);
        const left = (1 - smoothstep(0.002, 0.010, Math.abs(u - leftX)))
          * smoothstep(0.26, 0.62, warp);
        const right = (1 - smoothstep(0.002, 0.011, Math.abs(u - rightX)))
          * smoothstep(0.32, 0.69, broad);
        const crack = Math.max(main, 0.83 * left, 0.88 * right);
        const halo = 1 - smoothstep(0.010, 0.038, dMain);

        stone -= 16 * crack;
        height -= 0.25 * crack;
        berry = 0.46 * Math.max(halo * (0.5 + 0.5 * chips), left, right);

        // Nur der schmale Mineralkern leuchtet; keine zusätzliche Lichtquelle.
        const core = 1 - smoothstep(0.0015, 0.008, dMain);
        lime = core * smoothstep(0.43, 0.71, chips)
          * smoothstep(0.02, 0.10, Math.min(v, 1 - v));
      }

      const mineral = 0.32 * lime;
      albedo[i]     = Math.round(mix(mix(stone,     90, berry), 127, mineral));
      albedo[i + 1] = Math.round(mix(mix(stone - 3, 37, berry), 158, mineral));
      albedo[i + 2] = Math.round(mix(mix(stone + 4, 71, berry),  53, mineral));
      albedo[i + 3] = 255;

      writeGray(relief, i, height);
      if (glow) writeGray(glow, i, 0.40 * lime);
    }
  }

  const material = new THREE.MeshStandardMaterial({
    name: `Pulsader_Felswand_Fels_${variant}`,
    map: makeTexture(albedo, `Pulsader_Felswand_Farbe_${variant}`, THREE.SRGBColorSpace),
    bumpMap: makeTexture(relief, `Pulsader_Felswand_Relief_${variant}`, THREE.NoColorSpace),
    bumpScale: isB ? 0.045 : 0.035,
    roughness: isB ? 0.89 : 0.93,
    metalness: 0,
  });

  if (glow) {
    material.emissive.setHex(0xb8f24b);
    material.emissiveMap = makeTexture(
      glow, 'Pulsader_Felswand_Mineralmaske_b', THREE.NoColorSpace,
    );
    material.emissiveIntensity = 0.14;
  }

  return material;
}

function createPulsaderRockWall(variant = 'a') {
  const key = variant === 'b' ? 'b' : 'a';

  if (!surfaces.has(key)) {
    surfaces.set(key, makeSurface(key));
  }

  const group = new THREE.Group();
  group.name = `Pulsader_04_Felswand_${key}`;

  const face = surfaces.get(key);
  // BoxGeometry-Reihenfolge: +X, −X, +Y, −Y, +Z, −Z.
  const wall = new THREE.Mesh(geometry, [
    endMaterial,
    endMaterial,
    topMaterial,
    bottomMaterial,
    face,
    face,
  ]);
  wall.name = 'Felswandsegment';
  wall.position.y = HEIGHT / 2;
  wall.castShadow = true;
  wall.receiveShadow = true;
  group.add(wall);

  return group;
}
window.PULSADER_ASSETS.felswand = createPulsaderRockWall;
})();

// ---- depottor.js (createPulsaderDepotGate) ----
(function () {
'use strict';
const THREE = window.THREE;
function createPulsaderDepotGate(variant = 'a') {
  if (variant !== 'a' && variant !== 'b') {
    throw new RangeError("Depottor: Variante muss 'a' oder 'b' sein.");
  }

  const group = new THREE.Group();
  group.name = `PULSADER_Depottor_${variant}`;

  const matte = (color, roughness = 0.9, metalness = 0.06) =>
    new THREE.MeshStandardMaterial({ color, roughness, metalness });

  const graphite = matte(0x25262d);
  const armor = matte(0x383941, 0.82, 0.12);
  const slate = matte(0x46434d);
  const shadow = matte(0x17171d);
  const berry = matte(0x49283f);

  const lime = new THREE.MeshStandardMaterial({
    color: 0xa5cb40,
    roughness: 0.78,
    emissive: 0x9ad12f,
    emissiveIntensity: 0.22,
  });

  const teamColor = variant === 'a' ? 0x9bdef7 : 0xf58db7;
  const team = new THREE.MeshStandardMaterial({
    color: teamColor,
    roughness: 0.65,
    emissive: teamColor,
    emissiveIntensity: 0.38,
  });

  function trace(path, points) {
    path.moveTo(...points[0]);
    for (let i = 1; i < points.length; i++) path.lineTo(...points[i]);
    path.closePath();
    return path;
  }

  const shape = points => trace(new THREE.Shape(), points);
  const mirrored = points => [
    shape(points),
    shape(points.map(([x, y]) => [-x, y]).reverse()),
  ];

  function relief(name, profiles, back, front, material, castsShadow = false) {
    const geometry = new THREE.ExtrudeGeometry(profiles, {
      depth: front - back,
      bevelEnabled: false,
    });
    geometry.translate(0, 0, back);

    const mesh = new THREE.Mesh(geometry, material);
    mesh.name = name;
    mesh.castShadow = castsShadow;
    mesh.receiveShadow = true;
    group.add(mesh);
    return mesh;
  }

  // Durchgehender U-Rahmen. Außenmaß: 4 × 3,2 × 0,8 m.
  // Ursprung: Bodenmitte. Lichte Öffnung: 3,2 × 2,66 m.
  relief('Graphit_U_Rahmen', shape([
    [-1.60, 0], [-1.60, 2.66], [1.60, 2.66], [1.60, 0],
    [1.95, 0], [2.00, 0.07], [2.00, 3.06], [1.86, 3.20],
    [-1.86, 3.20], [-2.00, 3.06], [-2.00, 0.07], [-1.95, 0],
  ]), -0.40, 0.30, graphite, true);

  // Sichtseite +Z: gefaste Schieferplatten auf Sturz und Pfosten.
  relief('Sturzblende', shape([
    [-1.92, 2.83], [-1.67, 2.69], [1.67, 2.69], [1.92, 2.83],
    [1.92, 3.02], [1.80, 3.145], [-1.80, 3.145], [-1.92, 3.02],
  ]), 0.298, 0.354, armor);

  relief('Pfostenplatten', mirrored([
    [1.635, 0.25], [1.73, 0.14], [1.91, 0.20], [1.95, 0.33],
    [1.95, 2.59], [1.86, 2.76], [1.635, 2.61],
  ]), 0.298, 0.354, armor);

  relief('Schieferfacetten', mirrored([
    [1.665, 0.34], [1.726, 0.44], [1.726, 2.48], [1.665, 2.57],
  ]), 0.352, 0.365, slate);

  relief('Brombeeradern_Pfosten', mirrored([
    [1.79, 0.40], [1.85, 0.49], [1.84, 1.31], [1.90, 1.53],
    [1.87, 2.46], [1.81, 2.56], [1.84, 1.56], [1.78, 1.34],
  ]), 0.352, 0.360, berry);

  relief('Sockelplatten', mirrored([
    [1.625, 0.045], [1.935, 0.045], [1.970, 0.10],
    [1.970, 0.25], [1.90, 0.30], [1.625, 0.23],
  ]), 0.298, 0.375, shadow);

  relief('Brombeeradern_Sturz', mirrored([
    [0.62, 3.017], [0.66, 2.958], [1.50, 2.958],
    [1.73, 3.069], [1.52, 3.069], [1.39, 3.017],
  ]), 0.352, 0.362, berry);

  relief('Limettensplitter', [
    ...mirrored([
      [1.27, 2.980], [1.45, 2.980], [1.493, 2.999], [1.309, 2.999],
    ]),
    ...mirrored([
      [1.545, 3.024], [1.572, 3.024], [1.644, 3.059], [1.618, 3.059],
    ]),
  ], 0.361, 0.368, lime);

  relief('Emblemfassung', shape([
    [-0.49, 2.86], [-0.405, 2.77], [0.405, 2.77], [0.49, 2.86],
    [0.49, 3.061], [0.423, 3.128], [-0.423, 3.128], [-0.49, 3.061],
  ]), 0.352, 0.379, berry);

  relief('Emblemgrund', shape([
    [-0.45, 2.879], [-0.387, 2.803], [0.387, 2.803], [0.45, 2.879],
    [0.45, 3.044], [0.402, 3.096], [-0.402, 3.096], [-0.45, 3.044],
  ]), 0.377, 0.387, shadow);

  if (variant === 'a') {
    const triangle = shape([[-0.21, 2.834], [0.21, 2.834], [0, 3.077]]);
    triangle.holes.push(trace(new THREE.Path(), [
      [-0.113, 2.878], [0, 3.009], [0.113, 2.878],
    ]));
    relief('Teamzeichen_Eisblaues_Dreieck', triangle, 0.386, 0.40, team);
  } else {
    relief('Teamzeichen_Rosa_Doppelstrich', mirrored([
      [0.040, 2.840], [0.097, 2.840], [0.117, 2.860],
      [0.117, 3.064], [0.060, 3.064], [0.040, 3.044],
    ]), 0.386, 0.40, team);
  }

  return group;
}
window.PULSADER_ASSETS.depottor = createPulsaderDepotGate;
})();

// ---- knieblock.js (createPulsaderLowCover) ----
(function () {
'use strict';
const THREE = window.THREE;
// pulsader-low-cover.js — Level 7 „Pulsader“, Baustein 6: Knieblock.
// 2,40 × 0,95 × 0,80 m (X × Y × Z). Ursprung unten mittig; Stirnseite +Z.

function createPulsaderLowCover(variant = 'a') {
  if (variant !== 'a' && variant !== 'b') {
    throw new RangeError('Pulsader-Knieblock: Erwartet wird Variante "a" oder "b".');
  }
  if (!THREE) {
    throw new Error('Pulsader-Knieblock: three.js fehlt.');
  }

  const polished = variant === 'b';
  const group = new THREE.Group();
  group.name = `Pulsader_Knieblock_${variant}`;
  group.userData.variant = variant;

  const material = (name, color, roughness, metalness = 0, extra = {}) =>
    new THREE.MeshStandardMaterial({ name, color, roughness, metalness, ...extra });

  const shell = [
    material('Graphit · Sockel', 0x1c1d23, 0.96),
    material('Graphit · Flanken', 0x292a32, 0.88),
    material('Schiefer · Bruchkanten', 0x393740, 0.82),
    material('Graphit · Krone', 0x2f3038, 0.90),
    polished
      ? material('Graphit · polierte Stirn', 0x34303b, 0.25, 0.20)
      : material('Graphit · matte Stirn', 0x2d2c35, 0.96),
  ];

  // Y, halbe Breite, halbe Tiefe, Eckabschrägung.
  const rings = [
    [0.000, 1.110, 0.350, 0.085],
    [0.075, 1.200, 0.400, 0.105],
    [0.155, 1.200, 0.400, 0.105],
    [0.215, 1.145, 0.376, 0.090],
    [0.730, 1.145, 0.376, 0.090],
    [0.820, 1.195, 0.394, 0.120],
    [0.870, 1.160, 0.376, 0.110],
    [0.950, 1.055, 0.300, 0.095],
  ].map(([y, x, z, c]) => [
    [-x + c, y, z], [x - c, y, z],
    [x, y, z - c], [x, y, -z + c],
    [x - c, y, -z], [-x + c, y, -z],
    [-x, y, -z + c], [-x, y, z - c],
  ]);

  // Ein geschlossener Körper; getrennte Dreiecke halten die Fasen kantig.
  const batches = shell.map(() => []);
  const triangle = (slot, a, b, c) => batches[slot].push(...a, ...b, ...c);
  const bandMaterials = [0, 0, 2, 1, 2, 3, 2];

  for (let i = 0; i < rings.length - 1; i++) {
    const lower = rings[i];
    const upper = rings[i + 1];

    for (let j = 0; j < lower.length; j++) {
      const k = (j + 1) % lower.length;
      const slot = i === 3 && j === 0 ? 4 : bandMaterials[i];
      triangle(slot, lower[j], lower[k], upper[k]);
      triangle(slot, lower[j], upper[k], upper[j]);
    }
  }

  const bottom = rings[0];
  const top = rings[rings.length - 1];
  for (let j = 1; j < top.length - 1; j++) {
    triangle(0, bottom[0], bottom[j + 1], bottom[j]);
    triangle(3, top[0], top[j], top[j + 1]);
  }

  const geometry = new THREE.BufferGeometry();
  const positions = [];
  for (let i = 0; i < batches.length; i++) {
    const batch = batches[i];
    geometry.addGroup(positions.length / 3, batch.length / 3, i);
    positions.push(...batch);
  }
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geometry.computeVertexNormals();

  const body = new THREE.Mesh(geometry, shell);
  body.name = 'Schieferkörper';
  body.castShadow = true;
  body.receiveShadow = true;
  group.add(body);

  const seam = material('Brombeer · Aderbett', 0x382638, 0.86);
  const berry = material(
    'Brombeer · Mineralader',
    polished ? 0x69415f : 0x523148,
    polished ? 0.36 : 0.81
  );
  const lime = material('Limette · Mineralspitzen', 0xa6ce4f, 0.62, 0, {
    emissive: 0x6a8e22,
    emissiveIntensity: polished ? 0.20 : 0.12,
  });

  // Die Ader sitzt auf der geraden Stirnfläche (Z = 0,376 m).
  // Variante B spiegelt den Verlauf und lässt mehr Glanz auf der Stirn stehen.
  const mirror = polished ? -1 : 1;
  function inlay(name, points, z, finish) {
    const shape = new THREE.Shape();
    points.forEach(([x, y], i) => {
      if (i === 0) shape.moveTo(x * mirror, y);
      else shape.lineTo(x * mirror, y);
    });
    shape.closePath();

    const mesh = new THREE.Mesh(new THREE.ShapeGeometry(shape), finish);
    mesh.name = name;
    mesh.position.z = z;
    mesh.receiveShadow = true;
    group.add(mesh);
  }

  inlay('Versatzfuge', [
    [-1.02, 0.405], [-0.65, 0.455], [-0.40, 0.430], [-0.15, 0.370],
    [0.18, 0.390], [0.42, 0.345], [1.01, 0.365], [0.44, 0.311],
    [0.16, 0.348], [-0.16, 0.326], [-0.41, 0.389], [-0.66, 0.407],
  ], 0.378, seam);

  inlay('Brombeerader', [
    [-1.00, 0.406], [-0.65, 0.441], [-0.40, 0.420], [-0.15, 0.358],
    [0.17, 0.376], [0.43, 0.332], [0.98, 0.363], [0.43, 0.320],
    [0.17, 0.358], [-0.15, 0.343], [-0.41, 0.402], [-0.66, 0.426],
  ], 0.380, berry);

  inlay('Limettensplitter links', [
    [-0.85, 0.422], [-0.65, 0.439], [-0.55, 0.431], [-0.67, 0.428],
  ], 0.382, lime);

  inlay('Limettensplitter rechts', [
    [0.46, 0.333], [0.62, 0.342], [0.77, 0.347], [0.61, 0.333],
  ], 0.382, lime);

  return group;
}
window.PULSADER_ASSETS.knieblock = createPulsaderLowCover;
})();

// ---- schieferschirm.js (createPulsaderTallCover) ----
(function () {
'use strict';
const THREE = window.THREE;
function createPulsaderTallCover(variant = 'a') {
  if (variant !== 'a' && variant !== 'b') {
    throw new RangeError("Schieferschirm: Variante muss 'a' oder 'b' sein.");
  }

  const group = new THREE.Group();
  group.name = `PULSADER_Schieferschirm_${variant}`;

  const matte = (color, roughness = 0.9, metalness = 0.06) =>
    new THREE.MeshStandardMaterial({ color, roughness, metalness });

  const graphite = matte(0x25262d);
  const armor = matte(0x383941, 0.82, 0.12);
  const slate = matte(0x46434d);
  const shadow = matte(0x17171d);
  const berry = matte(0x49283f);
  const lime = new THREE.MeshStandardMaterial({
    color: 0xa5cb40,
    roughness: 0.78,
    emissive: 0x9ad12f,
    emissiveIntensity: 0.22,
  });

  function relief(name, points, back, front, material, castsShadow = false) {
    const profile = new THREE.Shape();
    const contour = variant === 'a'
      ? points
      : points.map(([x, y]) => [-x, y]).reverse();

    profile.moveTo(...contour[0]);
    for (let i = 1; i < contour.length; i++) profile.lineTo(...contour[i]);
    profile.closePath();

    const geometry = new THREE.ExtrudeGeometry(profile, {
      depth: front - back,
      bevelEnabled: false,
    });
    geometry.translate(0, 0, back);

    const mesh = new THREE.Mesh(geometry, material);
    mesh.name = name;
    mesh.castShadow = castsShadow;
    mesh.receiveShadow = true;
    group.add(mesh);
  }

  // Außenmaß X/Y/Z: 1,80 × 2,45 × 0,80 m. Bodenmitte bei (0, 0, 0).
  relief('Graphitsockel', [
    [-0.83, 0], [0.83, 0], [0.90, 0.07], [0.90, 0.23],
    [0.79, 0.32], [-0.79, 0.32], [-0.90, 0.23], [-0.90, 0.07],
  ], -0.40, 0.40, graphite, true);

  // Geschlossener Kern: Die versetzte Fuge ist nur ein Frontrelief.
  relief('Deckungskern', [
    [-0.81, 0.22], [0.81, 0.22], [0.87, 0.46], [0.87, 1.94],
    [0.72, 2.22], [0.44, 2.45], [-0.58, 2.45], [-0.87, 2.13],
    [-0.87, 0.53],
  ], -0.30, 0.316, graphite, true);

  // Stirnseite +Z: zwei Schieferplatten über einer geknickten Brombeerader.
  relief('Frontbett', [
    [-0.75, 0.33], [0.75, 0.33], [0.83, 0.49], [0.83, 1.93],
    [0.69, 2.19], [0.419, 2.40], [-0.553, 2.40], [-0.83, 2.11],
    [-0.83, 0.55],
  ], 0.315, 0.350, shadow);

  relief('Brombeerader', [
    [-0.29, 0.37], [-0.15, 0.37], [-0.075, 1.04], [0.235, 1.47],
    [0.391, 2.36], [0.274, 2.36], [0.116, 1.56], [-0.197, 1.12],
  ], 0.349, 0.358, berry);

  relief('Schieferplatte_Links', [
    [-0.798, 0.58], [-0.54, 0.37], [-0.24, 0.37], [-0.16, 1.10],
    [0.15, 1.54], [0.31, 2.37], [-0.54, 2.37], [-0.798, 2.09],
  ], 0.349, 0.373, armor);

  relief('Schieferplatte_Rechts', [
    [-0.175, 0.37], [0.70, 0.37], [0.80, 0.56], [0.80, 1.91],
    [0.66, 2.16], [0.398, 2.37], [0.365, 2.37], [0.208, 1.50],
    [-0.100, 1.07],
  ], 0.349, 0.373, armor);

  relief('Kantenfacette_Links', [
    [-0.785, 0.63], [-0.722, 0.69], [-0.722, 2.037],
    [-0.497, 2.29], [-0.523, 2.355], [-0.785, 2.075],
  ], 0.372, 0.384, slate);

  relief('Kantenfacette_Rechts', [
    [0.642, 0.411], [0.782, 0.594], [0.782, 1.88],
    [0.726, 1.945], [0.726, 0.654], [0.590, 0.445],
  ], 0.372, 0.384, slate);

  relief('Brombeerfassung', [
    [0.334, 1.79], [0.596, 1.79], [0.658, 1.858],
    [0.541, 2.034], [0.383, 2.034],
  ], 0.372, 0.388, berry);

  if (variant === 'a') {
    relief('Limettenzeichen_Splitter', [
      [0.424, 1.837], [0.523, 1.837], [0.560, 1.875], [0.461, 1.994],
    ], 0.387, 0.397, lime);
  } else {
    relief('Limettenzeichen_Strich_1', [
      [0.409, 1.847], [0.436, 1.847], [0.468, 1.985], [0.441, 1.985],
    ], 0.387, 0.397, lime);
    relief('Limettenzeichen_Strich_2', [
      [0.478, 1.847], [0.505, 1.847], [0.537, 1.985], [0.510, 1.985],
    ], 0.387, 0.397, lime);
  }

  relief('Limettenkerbe', [
    [-0.664, 0.675], [-0.632, 0.707], [-0.632, 0.837], [-0.664, 0.805],
  ], 0.372, 0.381, lime);

  // Rückseite: flache Verstärkung mit farbiger Kennlinie.
  relief('Rueckenplatte', [
    [-0.69, 0.39], [0.68, 0.39], [0.76, 0.55], [0.76, 1.42],
    [0.50, 1.68], [-0.54, 1.68], [-0.76, 1.46], [-0.76, 0.56],
  ], -0.359, -0.299, armor);

  relief('Rueckenader', [
    [-0.63, 1.26], [-0.49, 1.40], [0.52, 1.40], [0.63, 1.29],
    [0.48, 1.29], [0.446, 1.324], [-0.446, 1.324], [-0.51, 1.26],
  ], -0.375, -0.358, berry);

  return group;
}
window.PULSADER_ASSETS.schieferschirm = createPulsaderTallCover;
})();

// ---- flankenrippe.js (createPulsaderFlankRib) ----
(function () {
'use strict';
const THREE = window.THREE;
function createPulsaderFlankRib(variant = 'a') {
  const rib = new THREE.Group();
  const mirrored = variant === 'b';
  const hand = mirrored ? -1 : 1;
  rib.name = `pulsader-flank-rib-${mirrored ? 'b' : 'a'}`;

  // X: 4 m, Y: 1,55 m, Z: 1,2 m. Standfläche bei Y = 0,
  // Ursprung unten mittig, Stirnseite in Richtung +Z.
  const materials = {
    graphite: new THREE.MeshStandardMaterial({
      color: 0x25262e, roughness: 0.72, metalness: 0.40,
    }),
    armor: new THREE.MeshStandardMaterial({
      color: 0x3c3e49, roughness: 0.60, metalness: 0.48,
    }),
    blackberry: new THREE.MeshStandardMaterial({
      color: 0x582543, roughness: 0.63, metalness: 0.32,
    }),
    recess: new THREE.MeshStandardMaterial({
      color: 0x16171e, roughness: 0.87, metalness: 0.15,
    }),
    fastener: new THREE.MeshStandardMaterial({
      color: 0x686976, roughness: 0.46, metalness: 0.62,
    }),
    lime: new THREE.MeshStandardMaterial({
      color: 0xc8f34c,
      emissive: 0x8bc623,
      emissiveIntensity: 0.28,
      roughness: 0.43,
      metalness: 0.16,
    }),
  };

  function addMesh(name, geometry, material, x = 0, y = 0, z = 0) {
    const mesh = new THREE.Mesh(geometry, material);
    mesh.name = name;
    mesh.position.set(x, y, z);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    rib.add(mesh);
    return mesh;
  }

  function plate(name, outline, zStart, zEnd, material) {
    const shape = new THREE.Shape();
    outline.forEach(([x, y], index) => {
      if (index === 0) shape.moveTo(x * hand, y);
      else shape.lineTo(x * hand, y);
    });
    shape.closePath();

    const geometry = new THREE.ExtrudeGeometry(shape, {
      depth: Math.abs(zEnd - zStart),
      bevelEnabled: false,
    });
    return addMesh(name, geometry, material, 0, 0, Math.min(zStart, zEnd));
  }

  function strip(name, x1, y1, x2, y2, width, zStart, zEnd, material) {
    const length = Math.hypot(x2 - x1, y2 - y1);
    const mesh = addMesh(
      name,
      new THREE.BoxGeometry(length, width, Math.abs(zEnd - zStart)),
      material,
      hand * (x1 + x2) / 2,
      (y1 + y2) / 2,
      (zStart + zEnd) / 2,
    );
    mesh.rotation.z = Math.atan2(y2 - y1, hand * (x2 - x1));
    return mesh;
  }

  const silhouette = [
    [-2.00, 0.00], [2.00, 0.00], [2.00, 0.27], [1.62, 0.48],
    [0.91, 1.24], [0.45, 1.55], [-0.23, 1.55], [-0.57, 1.24],
    [-1.24, 0.64], [-2.00, 0.29],
  ];
  plate('Tragkörper', silhouette, -0.46, 0.46, materials.graphite);

  const armorOutline = [
    [-1.84, 0.09], [1.82, 0.09], [1.82, 0.27], [1.49, 0.38],
    [0.79, 1.12], [0.38, 1.42], [-0.17, 1.42], [-0.48, 1.13],
    [-1.16, 0.52], [-1.84, 0.22],
  ];
  const spineOutline = [
    [-1.39, 0.30], [-0.95, 0.46], [-0.32, 1.03], [-0.07, 1.29],
    [0.32, 1.29], [0.60, 1.09], [0.75, 0.92], [0.42, 0.91],
    [0.19, 1.08], [0.02, 1.08], [-0.26, 0.82], [-0.87, 0.30],
  ];
  const ventOutline = [
    [0.20, 0.25], [1.41, 0.25], [1.15, 0.54], [0.50, 0.54],
  ];

  for (const face of [1, -1]) {
    const side = face === 1 ? 'Stirnseite' : 'Rückseite';
    const z = (depth) => face * depth;

    plate(`${side} / Panzerplatte`, armorOutline, z(0.459), z(0.52), materials.armor);
    plate(`${side} / Flankenstrebe`, spineOutline, z(0.519), z(0.555), materials.blackberry);

    const signalSegments = face === 1
      ? [
          [-1.06, 0.358, -0.88, 0.505],
          [-0.84, 0.538, -0.65, 0.694],
          [-0.61, 0.727, -0.39, 0.907],
        ]
      : [[-0.61, 0.727, -0.39, 0.907]];

    signalSegments.forEach(([x1, y1, x2, y2], index) => {
      strip(
        `${side} / Lichtsegment ${index + 1}`,
        x1, y1, x2, y2, 0.026, z(0.554), z(0.565), materials.lime,
      );
    });

    if (face === 1) {
      plate('Stirnseite / Lüfterfeld', ventOutline, z(0.519), z(0.533), materials.recess);
      const louvers = [
        [0.40, 0.31, 1.24],
        [0.47, 0.39, 1.17],
        [0.54, 0.47, 1.10],
      ];
      louvers.forEach(([x1, y, x2], index) => {
        strip(
          `Stirnseite / Lamelle ${index + 1}`,
          x1, y, x2, y, 0.027, z(0.532), z(0.55), materials.armor,
        );
      });
    }

    for (const end of [-1, 1]) {
      const shoe = [
        [1.43, 0.00], [2.00, 0.00], [2.00, 0.19],
        [1.87, 0.24], [1.55, 0.24], [1.43, 0.15],
      ].map(([x, y]) => [x * end, y]);
      plate(`${side} / Fußplatte ${end}`, shoe, z(0.459), z(0.58), materials.armor);

      for (const x of [1.60, 1.86]) {
        const bolt = addMesh(
          `${side} / Sechskant`,
          new THREE.CylinderGeometry(0.031, 0.031, 0.022, 6),
          materials.fastener,
          x * end * hand,
          0.117,
          z(0.589),
        );
        bolt.rotation.x = Math.PI / 2;
      }
    }
  }

  return rib;
}
window.PULSADER_ASSETS.flankenrippe = createPulsaderFlankRib;
})();

// ---- querungsstein.js (createPulsaderJunctionMarker) ----
(function () {
'use strict';
const THREE = window.THREE;
function createPulsaderJunctionMarker(variant = 'a') {
  const isFork = variant === 'b';
  const marker = new THREE.Group();
  marker.name = `Pulsader_Querungsstein_${isFork ? 'b' : 'a'}`;

  const graphite = new THREE.MeshStandardMaterial({
    color: 0x303139,
    roughness: 0.76,
    metalness: 0.16,
  });
  const dark = new THREE.MeshStandardMaterial({
    color: 0x1b1b22,
    roughness: 0.82,
    metalness: 0.12,
  });
  const blackberry = new THREE.MeshStandardMaterial({
    color: 0x652950,
    roughness: 0.60,
    metalness: 0.14,
  });
  const lime = new THREE.MeshStandardMaterial({
    color: 0xcefa52,
    emissive: 0x9ace24,
    emissiveIntensity: 0.35,
    roughness: 0.48,
  });

  // Meter, Y nach oben. Der Ursprung liegt mittig auf der Standfläche.
  // Je Ring: Höhe, halbe Breite/Tiefe, Eckfase, Material bis zum nächsten Ring.
  const profile = [
    [0.000, 0.274, 0.068, 1],
    [0.026, 0.300, 0.075, 1],
    [0.110, 0.300, 0.075, 0],
    [0.152, 0.244, 0.054, 2],
    [0.190, 0.244, 0.054, 2],
    [0.214, 0.247, 0.057, 0],
    [0.902, 0.247, 0.057, 0],
    [0.946, 0.270, 0.064, 2],
    [1.030, 0.270, 0.064, 2],
    [1.042, 0.262, 0.062, 3],
    [1.070, 0.262, 0.062, 2],
    [1.100, 0.276, 0.070, 0],
    [1.157, 0.276, 0.070, 0],
    [1.200, 0.230, 0.054, 0],
  ];

  const rings = profile.map(([y, h, c]) => [
    [-h + c, y, h], [h - c, y, h],
    [h, y, h - c], [h, y, -h + c],
    [h - c, y, -h], [-h + c, y, -h],
    [-h, y, -h + c], [-h, y, h - c],
  ]);

  const bodyGeometry = new THREE.BufferGeometry();
  const positions = [];
  const triangle = (a, b, c) => positions.push(...a, ...b, ...c);

  for (let i = 0; i < rings.length - 1; i++) {
    const start = positions.length / 3;
    const lower = rings[i];
    const upper = rings[i + 1];

    for (let j = 0; j < 8; j++) {
      const k = (j + 1) % 8;
      triangle(lower[j], lower[k], upper[k]);
      triangle(lower[j], upper[k], upper[j]);
    }

    bodyGeometry.addGroup(start, positions.length / 3 - start, profile[i][3]);
  }

  const capStart = positions.length / 3;
  const top = rings[rings.length - 1];
  for (let j = 0; j < 8; j++) {
    const k = (j + 1) % 8;
    triangle([0, 0, 0], rings[0][k], rings[0][j]);
    triangle([0, 1.2, 0], top[j], top[k]);
  }
  bodyGeometry.addGroup(capStart, positions.length / 3 - capStart, 0);
  bodyGeometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  bodyGeometry.computeVertexNormals();

  const body = new THREE.Mesh(bodyGeometry, [graphite, dark, blackberry, lime]);
  body.castShadow = true;
  body.receiveShadow = true;
  marker.add(body);

  const plaque = new THREE.Group();
  plaque.position.y = 0.656;

  function clippedRectangle(w, h, c) {
    const x = w / 2;
    const y = h / 2;
    return [
      [-x + c, -y], [x - c, -y], [x, -y + c], [x, y - c],
      [x - c, y], [-x + c, y], [-x, y - c], [-x, -y + c],
    ];
  }

  function addRelief(points, depth, material, z, x = 0, y = 0) {
    const shape = new THREE.Shape();
    shape.moveTo(...points[0]);
    for (let i = 1; i < points.length; i++) shape.lineTo(...points[i]);
    shape.closePath();

    const mesh = new THREE.Mesh(
      new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: false }),
      material,
    );
    mesh.position.set(x, y, z);
    plaque.add(mesh);
  }

  addRelief(clippedRectangle(0.352, 0.432, 0.029), 0.009, dark, 0.246);
  addRelief(clippedRectangle(0.322, 0.402, 0.021), 0.006, blackberry, 0.254);

  // a: gerader Pfeil. b: gegabelter Pfeil. Auf allen vier Seiten lesbar.
  const glyph = isFork
    ? [
        [-0.022, -0.104], [0.022, -0.104], [0.022, -0.033],
        [0.080, 0.025], [0.110, -0.005], [0.110, 0.109],
        [0.016, 0.109], [0.043, 0.082], [0, 0.039],
        [-0.043, 0.082], [-0.016, 0.109], [-0.110, 0.109],
        [-0.110, -0.005], [-0.080, 0.025], [-0.022, -0.033],
      ]
    : [
        [-0.025, -0.104], [0.025, -0.104], [0.025, 0.023],
        [0.089, 0.023], [0, 0.113], [-0.089, 0.023], [-0.025, 0.023],
      ];
  addRelief(glyph, 0.006, lime, 0.259, 0, 0.022);

  const stripe = clippedRectangle(isFork ? 0.048 : 0.116, 0.011, 0.003);
  for (const x of isFork ? [-0.034, 0.034] : [0]) {
    addRelief(stripe, 0.003, lime, 0.259, x, -0.147);
  }

  for (let side = 0; side < 4; side++) {
    const face = side === 0 ? plaque : plaque.clone(true);
    face.rotation.y = side * Math.PI / 2;
    marker.add(face);
  }

  return marker;
}
window.PULSADER_ASSETS.querungsstein = createPulsaderJunctionMarker;
})();

// ---- spawnblende.js (createPulsaderSpawnScreen) ----
(function () {
'use strict';
const THREE = window.THREE;
function createPulsaderSpawnScreen(variant = 'a') {
  const isEast = variant === 'b';
  const screen = new THREE.Group();
  screen.name = `Pulsader_Spawnblende_${isEast ? 'B_Ost' : 'A_West'}`;

  // Meter: X = Breite, Y = Höhe, Z = Tiefe.
  // Außenmaß: 3,2 × 2,5 × 1,6 m. Ursprung mittig auf Bodenniveau.
  const surface = (color, roughness, metalness) =>
    new THREE.MeshStandardMaterial({ color, roughness, metalness });

  const signal = (color, emissiveIntensity) =>
    new THREE.MeshStandardMaterial({
      color,
      emissive: color,
      emissiveIntensity,
      roughness: 0.42,
      metalness: 0.08,
    });

  const graphite = surface(0x282933, 0.70, 0.30);
  const edge = surface(0x484954, 0.52, 0.45);
  const shadow = surface(0x17161e, 0.86, 0.12);
  const blackberry = surface(0x522648, 0.62, 0.25);
  const darkBlackberry = surface(0x301a33, 0.72, 0.20);
  const lime = signal(0xbaff46, 0.40);
  const marker = signal(isEast ? 0xff76c3 : 0x9be9ff, 0.65);

  function addMesh(parent, name, geometry, material, x, y, z) {
    const mesh = new THREE.Mesh(geometry, material);
    mesh.name = name;
    mesh.position.set(x, y, z);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    parent.add(mesh);
    return mesh;
  }

  function box(parent, name, w, h, d, x, y, z, material) {
    return addMesh(parent, name, new THREE.BoxGeometry(w, h, d), material, x, y, z);
  }

  function plate(parent, name, points, depth, x, y, z, material) {
    const shape = new THREE.Shape();
    shape.moveTo(...points[0]);
    for (const point of points.slice(1)) shape.lineTo(...point);
    shape.closePath();

    const geometry = new THREE.ExtrudeGeometry(shape, {
      depth,
      steps: 1,
      bevelEnabled: false,
    });
    return addMesh(parent, name, geometry, material, x, y, z);
  }

  // Die geschlossene Kernwand überlappt mit Pfosten, Sockel und Kopfprofil.
  box(screen, 'Sichtdichter Kern', 2.88, 2.28, 0.30, 0, 1.27, 0, shadow);
  box(screen, 'Durchgehender Sockel', 2.88, 0.18, 0.46, 0, 0.09, 0, graphite);
  box(screen, 'Kopfprofil', 3.20, 0.16, 0.58, 0, 2.42, 0, graphite);

  for (const side of [-1, 1]) {
    const x = side * 1.48;
    box(screen, 'Rahmenpfosten', 0.24, 2.27, 0.54, x, 1.205, 0, graphite);
    box(screen, 'Standkufe', 0.24, 0.14, 1.60, x, 0.07, 0, graphite);
    box(screen, 'Kufenauflage', 0.18, 0.07, 1.40, x, 0.175, 0, edge);
  }

  for (const direction of [1, -1]) {
    const face = new THREE.Group();
    face.name = direction === 1 ? 'Vorderseite' : 'Rückseite';
    face.rotation.y = direction === 1 ? 0 : Math.PI;
    screen.add(face);

    plate(face, 'Brombeer-Paneel', [
      [-1.35, 0.43], [-1.15, 0.23], [1.06, 0.23], [1.35, 0.52],
      [1.35, 2.09], [1.15, 2.29], [-1.08, 2.29], [-1.35, 2.02],
    ], 0.07, 0, 0, 0.15, blackberry);

    plate(face, 'Diagonales Panzerfeld', [
      [-1.35, 0.43], [-1.15, 0.23], [1.06, 0.23], [1.35, 0.52],
      [1.35, 0.91], [-1.35, 0.57],
    ], 0.045, 0, 0, 0.22, darkBlackberry);

    for (const side of [-1, 1]) {
      const x = side * 1.48;
      box(face, 'Pfostenleiste', 0.095, 1.62, 0.035, x, 1.23, 0.2825, edge);
      box(face, 'Limettenmarke am Pfosten', 0.055, 0.18, 0.018, x, 1.91, 0.309, lime);
      box(face, 'Limettenmarke an der Kufe', 0.12, 0.028, 0.035, x, 0.09, 0.775, lime);
    }

    box(face, 'Limettenlinie am Kopfprofil', 0.64, 0.035, 0.018, 0, 2.42, 0.295, lime);

    plate(face, 'Kennzeichenträger', [
      [-0.52, -0.22], [-0.40, -0.34], [0.38, -0.34], [0.52, -0.20],
      [0.52, 0.22], [0.40, 0.34], [-0.38, 0.34], [-0.52, 0.20],
    ], 0.055, 0, 1.38, 0.22, shadow);

    if (isEast) {
      for (const x of [-0.12, 0.12]) {
        plate(face, 'Rosa Schrägstrich', [
          [-0.135, -0.19], [-0.025, -0.19], [0.135, 0.19], [0.025, 0.19],
        ], 0.024, x, 1.38, 0.275, marker);
      }
    } else {
      plate(face, 'Eisblaues Dreieck', [
        [-0.235, -0.16], [0.235, -0.16], [0, 0.25],
      ], 0.024, 0, 1.38, 0.275, marker);
    }
  }

  return screen;
}
window.PULSADER_ASSETS.spawnblende = createPulsaderSpawnScreen;
})();

// ---- flaggensockel.js (createPulsaderFlagPlinth) ----
(function () {
'use strict';
const THREE = window.THREE;
function createPulsaderFlagPlinth(variant = 'a') {
  const east = variant === 'b';
  const plinth = new THREE.Group();
  plinth.name = `PulsaderFlagPlinth-${east ? 'b' : 'a'}`;

  const graphite = new THREE.MeshStandardMaterial({
    color: 0x282b31, roughness: 0.72, metalness: 0.25,
  });
  const blackberry = new THREE.MeshStandardMaterial({
    color: 0x49243d, roughness: 0.62, metalness: 0.3,
  });
  const dark = new THREE.MeshStandardMaterial({
    color: 0x15171c, roughness: 0.82, metalness: 0.15,
  });
  const lime = new THREE.MeshStandardMaterial({
    color: 0xc4f543, emissive: 0xa2d625, emissiveIntensity: 0.3,
    roughness: 0.48,
  });
  const teamColor = east ? 0xff7db9 : 0x9ee8ff;
  const team = new THREE.MeshStandardMaterial({
    color: teamColor, emissive: teamColor, emissiveIntensity: 0.22,
    roughness: 0.5,
  });

  function addMesh(geometry, material, x, y, z, castShadow = false) {
    const mesh = new THREE.Mesh(geometry, material);
    mesh.position.set(x, y, z);
    mesh.castShadow = castShadow;
    mesh.receiveShadow = true;
    plinth.add(mesh);
    return mesh;
  }

  // Kontur im XZ-Grundriss; die Extrusion beginnt auf der angegebenen Höhe.
  function plate(points, height, material, y, x = 0, z = 0, castShadow = false) {
    const shape = new THREE.Shape();
    points.forEach(([px, pz], i) => {
      if (i === 0) shape.moveTo(px, -pz);
      else shape.lineTo(px, -pz);
    });
    shape.closePath();

    const geometry = new THREE.ExtrudeGeometry(shape, {
      depth: height,
      bevelEnabled: false,
      steps: 1,
    });
    geometry.rotateX(-Math.PI / 2);
    return addMesh(geometry, material, x, y, z, castShadow);
  }

  function clippedRect(width, depth, cut) {
    const x = width / 2;
    const z = depth / 2;
    return [
      [-x + cut, -z], [x - cut, -z], [x, -z + cut], [x, z - cut],
      [x - cut, z], [-x + cut, z], [-x, z - cut], [-x, -z + cut],
    ];
  }

  // Außenmaß: 1,60 × 0,18 × 1,60 m. Ursprung: unten mittig.
  plate(clippedRect(1.60, 1.60, 0.13), 0.038, dark, 0, 0, 0, true);
  plate(clippedRect(1.56, 1.56, 0.13), 0.074, blackberry, 0.038, 0, 0, true);
  plate(clippedRect(1.52, 1.52, 0.12), 0.056, graphite, 0.112, 0, 0, true);

  // Die ebene Flaggenauflage endet bei Y = 0,18 m.
  plate(clippedRect(0.46, 0.46, 0.065), 0.012, dark, 0.168, 0, 0, true);

  const accentGeometry = new THREE.BoxGeometry(0.022, 0.004, 0.17);
  const boltGeometry = new THREE.CylinderGeometry(0.018, 0.018, 0.005, 12);
  for (const x of [-1, 1]) {
    for (const z of [-1, 1]) {
      addMesh(accentGeometry, lime, x * 0.666, 0.170, z * 0.35);
      addMesh(boltGeometry, dark, x * 0.598, 0.1705, z * 0.598);
    }
  }

  // Die Teamkennung sitzt auf der Vorderseite der Deckplatte (+Z).
  plate(clippedRect(0.36, 0.25, 0.035), 0.004, dark, 0.168, 0, 0.51);

  if (east) {
    const slash = [
      [-0.044, 0.071], [-0.004, 0.071],
      [0.044, -0.071], [0.004, -0.071],
    ];
    for (const x of [-0.052, 0.052]) {
      plate(slash, 0.003, team, 0.172, x, 0.51);
    }
  } else {
    plate(
      [[0, -0.079], [-0.095, 0.066], [0.095, 0.066]],
      0.003, team, 0.172, 0, 0.51,
    );
  }

  return plinth;
}
window.PULSADER_ASSETS.flaggensockel = createPulsaderFlagPlinth;
})();

// ---- klangkern.js (createPulsaderSoundCore) ----
(function () {
'use strict';
const THREE = window.THREE;
function createPulsaderSoundCore(variant = 'a') {
  const split = variant === 'b';
  const root = new THREE.Group();
  root.name = `Pulsader_Klangkern_${split ? 'b' : 'a'}`;

  // X × Y × Z: 3,2 × 2,6 × 2,8 m. Ursprung mittig an der Unterseite.
  // Die Aufhängung sitzt bei Y = 2,6; die Kartenhöhe setzt der Aufrufer.
  const graphite = new THREE.MeshStandardMaterial({
    color: 0x252830, metalness: 0.64, roughness: 0.38,
  });
  const edge = new THREE.MeshStandardMaterial({
    color: 0x4d525c, metalness: 0.72, roughness: 0.32,
  });
  const blackberry = new THREE.MeshStandardMaterial({
    color: 0x482442, metalness: 0.45, roughness: 0.4,
  });
  const dark = new THREE.MeshStandardMaterial({
    color: 0x151119, metalness: 0.25, roughness: 0.62,
  });
  const pulse = [0, 1, 2].map(() => new THREE.MeshStandardMaterial({
    color: 0xa8d83d, emissive: 0xa8ff27, emissiveIntensity: 1,
    metalness: 0.15, roughness: 0.34,
  }));

  function mesh(geometry, material, parent = root) {
    const object = new THREE.Mesh(geometry, material);
    object.castShadow = true;
    object.receiveShadow = true;
    parent.add(object);
    return object;
  }

  function box(w, h, d, x, y, z, material) {
    const object = mesh(new THREE.BoxGeometry(w, h, d), material);
    object.position.set(x, y, z);
    return object;
  }

  const outline = [
    [-0.76, -1], [0.76, -1], [1, -0.72], [1, 0.72],
    [0.76, 1], [-0.76, 1], [-1, 0.72], [-1, -0.72],
  ];

  // Geschlossene, achteckige Gehäusesegmente; Profil: [Y, halbe Breite, halbe Tiefe].
  function shell(profile, material) {
    const vertices = [];
    const indices = [];
    const sides = outline.length;
    for (const [y, rx, rz] of profile) {
      for (const [x, z] of outline) vertices.push(x * rx, y, z * rz);
    }
    for (let row = 0; row < profile.length - 1; row++) {
      const base = row * sides;
      for (let i = 0; i < sides; i++) {
        const a = base + i;
        const b = base + (i + 1) % sides;
        indices.push(a, a + sides, b + sides, a, b + sides, b);
      }
    }
    const last = (profile.length - 1) * sides;
    for (let i = 1; i < sides - 1; i++) {
      indices.push(0, i, i + 1, last, last + i + 1, last + i);
    }
    const indexed = new THREE.BufferGeometry();
    indexed.setAttribute('position', new THREE.Float32BufferAttribute(vertices, 3));
    indexed.setIndex(indices);
    const geometry = indexed.toNonIndexed();
    indexed.dispose();
    geometry.computeVertexNormals();
    return mesh(geometry, material);
  }

  const up = new THREE.Vector3(0, 1, 0);
  function strut(from, to, radius, material) {
    const start = new THREE.Vector3(...from);
    const end = new THREE.Vector3(...to);
    const direction = end.clone().sub(start);
    const part = mesh(
      new THREE.CylinderGeometry(radius, radius, direction.length(), 6),
      material,
    );
    part.position.copy(start).lerp(end, 0.5);
    part.quaternion.setFromUnitVectors(up, direction.normalize());
  }

  function ring(y, tilt = 0) {
    const pivot = new THREE.Group();
    pivot.position.y = y;
    pivot.rotation.z = tilt;
    root.add(pivot);
    return pivot;
  }

  function arc(parent, radius, tube, start, span, material, lift = 0) {
    const segments = Math.max(8, Math.ceil(48 * span / (2 * Math.PI)));
    const part = mesh(
      new THREE.TorusGeometry(radius, tube, 8, segments, span),
      material,
      parent,
    );
    part.rotation.set(-Math.PI / 2, 0, 0);
    part.rotateZ(start);
    part.position.y = lift;
    if (pulse.includes(material)) part.castShadow = false;
  }

  // Breite Montagekrone, darunter das nach unten offene Schallgehäuse.
  shell([[2.15, 1.60, 1.40], [2.22, 1.48, 1.28], [2.46, 0.85, 0.71]], graphite);
  shell([[2.10, 1.55, 1.36], [2.15, 1.60, 1.40]], edge);
  shell([[1.89, 1.55, 1.36], [2.10, 1.55, 1.36]], graphite);
  shell([[1.67, 1.15, 0.98], [1.89, 1.55, 1.36]], blackberry);
  shell([[1.54, 0.72, 0.62], [1.67, 1.15, 0.98]], dark);
  shell([[2.46, 0.85, 0.71], [2.52, 0.76, 0.65]], blackberry);

  for (const side of [-1, 1]) {
    box(0.31, 0.08, 1.13, side * 0.48, 2.56, 0, edge);
    for (const z of [-0.42, 0.42]) {
      const bolt = mesh(new THREE.CylinderGeometry(0.045, 0.045, 0.022, 6), dark);
      bolt.position.set(side * 0.48, 2.579, z);
    }

    // Aus der Ferne als Pegelanzeige lesbar; je eine auf Vorder- und Rückseite.
    box(1.36, 0.15, 0.018, 0, 1.99, side * 1.365, dark);
    for (let i = -4; i <= 4; i++) {
      const distance = Math.abs(i);
      const active = split ? distance >= 2 : distance <= 2;
      box(0.055, 0.105 - distance * 0.013, 0.014,
        i * 0.14, 1.99, side * 1.378,
        active ? pulse[Math.min(distance, 2)] : blackberry);
    }
  }

  // Unterer Schallauslass und freiliegender, facettierter Klangkern.
  shell([[0, 0.20, 0.17], [0.10, 0.32, 0.27], [0.22, 0.40, 0.33]], graphite);
  shell([[0.22, 0.40, 0.33], [0.30, 0.34, 0.28]], blackberry);
  shell([[0.30, 0.21, 0.18], [0.38, 0.27, 0.23]], pulse[2]);
  const crystal = mesh(new THREE.OctahedronGeometry(0.46), pulse[0]);
  crystal.position.y = 0.88;
  crystal.scale.set(0.92, 1.46, 0.92);
  crystal.castShadow = false;

  if (split) {
    // B: seitliche Doppelstreben, zwei gegeneinander geneigte Resonanzhörner.
    for (const side of [-1, 1]) {
      for (const z of [-0.29, 0.29]) {
        const shoulder = [side * 1.07, 1.73, z];
        const elbow = [side * 1.28, 1.20, z * 1.42];
        const foot = [side * 0.33, 0.22, z * 0.78];
        strut(shoulder, elbow, 0.105, edge);
        strut(elbow, foot, 0.091, blackberry);
      }
      const horn = ring(1.03 + side * 0.14, side * 0.19);
      const start = side > 0 ? -1.43 : Math.PI - 1.43;
      arc(horn, 0.95, 0.088, start, 2.86, graphite);
      arc(horn, 0.98, 0.024, start + 0.13, 2.60, pulse[side > 0 ? 1 : 2], 0.075);
      arc(horn, 0.78, 0.035, start + 0.30, 2.26, blackberry, -0.07);
    }
  } else {
    // A: Vierpunktkäfig mit drei vollständigen, nach unten engeren Ringen.
    for (const x of [-1, 1]) {
      for (const z of [-1, 1]) {
        const shoulder = [x * 0.96, 1.73, z * 0.76];
        const elbow = [x * 1.07, 1.30, z * 0.81];
        const foot = [x * 0.30, 0.24, z * 0.23];
        strut(shoulder, elbow, 0.082, edge);
        strut(elbow, foot, 0.069, blackberry);
      }
    }
    for (const [i, y, radius] of [[0, 1.16, 1.21], [1, 0.89, 0.96], [2, 0.62, 0.71]]) {
      const band = ring(y);
      arc(band, radius, 0.048, 0, 2 * Math.PI, graphite);
      for (let segment = 0; segment < 4; segment++) {
        arc(band, radius + 0.017, 0.017,
          segment * Math.PI / 2 + 0.18, 1.21, pulse[i], 0.043);
      }
    }
  }

  // t in Sekunden; absolute Zeit hält den Puls unabhängig von der Bildrate.
  root.userData.update = (t) => {
    const time = Number.isFinite(t) ? t : 0;
    const phase = time * 2 * Math.PI / (split ? 2.7 : 2.2);
    for (let i = 0; i < pulse.length; i++) {
      const wave = 0.5 + 0.5 * Math.cos(phase - i * 0.83);
      pulse[i].emissiveIntensity = 0.38 + 1.85 * wave ** 2;
    }
    crystal.scale.y = 1.46 + 0.07 * Math.cos(phase);
    crystal.rotation.y = 0.22 * Math.sin(phase * 0.5);
  };
  root.userData.update(0);

  return root;
}
window.PULSADER_ASSETS.klangkern = createPulsaderSoundCore;
})();

// ---- flankenresonator.js (createPulsaderFlankResonator) ----
(function () {
'use strict';
const THREE = window.THREE;
function createPulsaderFlankResonator(variant = 'a') {
  const isB = variant === 'b';
  const root = new THREE.Group();
  root.name = `Pulsader-Flankenresonator-${isB ? 'b' : 'a'}`;

  // Meter, Y nach oben. Außenmaß: 2 × 3,5 × 1,2 m.
  // Der Ursprung liegt mittig auf der Standfläche.
  const assembly = new THREE.Group();
  assembly.scale.x = isB ? -1 : 1;
  root.add(assembly);

  const metal = (color, metalness, roughness) =>
    new THREE.MeshStandardMaterial({ color, metalness, roughness });

  const graphite = metal(0x25272e, 0.65, 0.37);
  const edge = metal(0x41434e, 0.72, 0.3);
  const recess = metal(0x14151a, 0.35, 0.64);
  const blackberry = metal(0x53203e, 0.48, 0.35);
  const lacquer = metal(0x743252, 0.42, 0.32);
  const lime = new THREE.MeshStandardMaterial({
    color: 0xb4ed49,
    emissive: 0x9bff28,
    emissiveIntensity: 0.55,
    roughness: 0.32,
  });

  function mesh(parent, geometry, material, x = 0, y = 0, z = 0) {
    const part = new THREE.Mesh(geometry, material);
    part.position.set(x, y, z);
    parent.add(part);
    return part;
  }

  function plate(parent, outline, z, depth, faceMaterial, sideMaterial = faceMaterial) {
    const shape = new THREE.Shape();
    shape.moveTo(...outline[0]);
    for (const point of outline.slice(1)) shape.lineTo(...point);
    shape.closePath();

    return mesh(
      parent,
      new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: false }),
      [faceMaterial, sideMaterial],
      0, 0, z,
    );
  }

  function box(parent, width, height, depth, x, y, z, material) {
    return mesh(parent, new THREE.BoxGeometry(width, height, depth), material, x, y, z);
  }

  box(assembly, 2, 0.12, 1.2, 0, 0.06, 0, recess);
  box(assembly, 1.96, 0.1, 1.16, 0, 0.17, 0, edge);
  box(assembly, 1.86, 0.085, 1.07, 0, 0.2625, 0, graphite);

  plate(assembly, [
    [-0.86, 0.18], [0.78, 0.18], [0.93, 0.45], [0.93, 2.94],
    [0.62, 3.29], [0.18, 3.5], [-0.58, 3.5], [-0.91, 3.18],
    [-0.94, 0.46],
  ], -0.445, 0.89, graphite, edge);

  const pulses = [];
  const slitCount = 7;
  const boltGeometry = new THREE.CylinderGeometry(0.037, 0.037, 0.018, 6);

  function buildFace(side) {
    const face = new THREE.Group();
    face.scale.z = side;
    assembly.add(face);

    plate(face, [
      [-0.75, 0.44], [0.54, 0.44], [0.78, 0.69], [0.78, 2.83],
      [0.46, 3.17], [0.06, 3.34], [-0.51, 3.34], [-0.75, 3.07],
    ], 0.442, 0.035, blackberry, recess);

    // Schräge Trennfuge zwischen Abdeckung und Resonanzschacht.
    plate(face, [
      [-0.68, 0.55], [-0.09, 0.55], [-0.09, 1.21], [-0.32, 1.57],
      [-0.32, 2.47], [-0.12, 2.82], [-0.12, 3.23], [-0.48, 3.23],
      [-0.68, 3.02],
    ], 0.475, 0.028, lacquer, blackberry);

    plate(face, [
      [0.025, 0.65], [0.51, 0.65], [0.70, 0.86], [0.70, 2.73],
      [0.40, 3.06], [0.08, 3.17], [0.08, 2.73], [-0.14, 2.40],
      [-0.14, 1.62], [0.025, 1.29],
    ], 0.475, 0.012, recess);

    for (let i = 0; i < slitCount; i += 1) {
      const y = 0.88 + i * 0.31;
      const inner = i === 0 || i === 6 ? 0.13 : i === 1 ? 0.04 : -0.055;
      const outer = i === 0 || i === 6 ? 0.56 : 0.68;

      plate(face, [
        [inner, y], [outer - 0.075, y], [outer, y + 0.07],
        [outer, y + 0.15], [inner + 0.045, y + 0.15], [inner, y + 0.10],
      ], 0.484, 0.089, side === 1 ? edge : graphite, graphite);

      const material = lime.clone();
      plate(face, [
        [inner + 0.055, y + 0.043], [outer - 0.115, y + 0.043],
        [outer - 0.077, y + 0.080], [inner + 0.055, y + 0.080],
      ], 0.572, 0.01, material);
      pulses.push({ material, index: i, delay: side === 1 ? 0 : 0.10 });
    }

    for (const [x, y] of [[-0.54, 0.71], [-0.55, 2.93], [0.47, 0.54], [0.49, 2.94]]) {
      const bolt = mesh(face, boltGeometry, edge, x, y, 0.507);
      bolt.rotation.x = Math.PI / 2;
    }
  }

  buildFace(1);
  buildFace(-1);

  // Absolute Zeit in Sekunden. Variante A pulsiert aufwärts, B abwärts.
  root.userData.update = (t) => {
    if (!Number.isFinite(t)) return;

    const cycle = t * 0.72;
    for (const { material, index, delay } of pulses) {
      const step = isB ? slitCount - 1 - index : index;
      const phase = cycle - step * 0.095 - delay;
      const crest = 0.5 + 0.5 * Math.cos(2 * Math.PI * phase);
      material.emissiveIntensity = 0.24 + 1.85 * crest ** 7;
    }
  };

  root.userData.update(0);
  return root;
}
window.PULSADER_ASSETS.flankenresonator = createPulsaderFlankResonator;
})();

// ---- kantenlicht.js (createPulsaderEdgeLight) ----
(function () {
'use strict';
const THREE = window.THREE;
function createPulsaderEdgeLight(variant = 'a') {
  const edgeLight = new THREE.Group();
  edgeLight.name = 'Pulsader_Kantenlicht_' + (variant === 'b' ? 'b' : 'a');

  // Maße: 2 × 0,08 × 0,12 m (X/Y/Z). Ursprung im Mittelpunkt.
  const length = 2;
  const height = 0.08;
  const depth = 0.12;
  const capWidth = 0.06;
  const innerLength = length - 2 * capWidth;
  const rearRailDepth = 0.022;

  const housing = new THREE.MeshStandardMaterial({
    color: 0x22282a,
    metalness: 0.65,
    roughness: 0.42,
  });

  function lightMaterial(color) {
    return new THREE.MeshStandardMaterial({
      color,
      emissive: color,
      emissiveIntensity: 1.8,
      roughness: 0.35,
    });
  }

  function addBar(name, width, barHeight, barDepth, x, y, z, material) {
    const mesh = new THREE.Mesh(
      new THREE.BoxGeometry(width, barHeight, barDepth),
      material,
    );
    mesh.name = name;
    mesh.position.set(x, y, z);
    edgeLight.add(mesh);
  }

  const baseHeight = 0.05;
  const upperHeight = height - baseHeight;
  const upperY = height / 2 - upperHeight / 2;
  const capX = length / 2 - capWidth / 2;

  addBar('Sockel', length, baseHeight, depth,
    0, -height / 2 + baseHeight / 2, 0, housing);
  addBar('Endkappe_links', capWidth, upperHeight, depth,
    -capX, upperY, 0, housing);
  addBar('Endkappe_rechts', capWidth, upperHeight, depth,
    capX, upperY, 0, housing);
  addBar('Rueckleiste', innerLength, upperHeight, rearRailDepth,
    0, upperY, -depth / 2 + rearRailDepth / 2, housing);

  // Die Linse ist oben (+Y) und an der Vorderkante (+Z) sichtbar.
  const lensHeight = 0.014;
  const lensDepth = depth - rearRailDepth;
  const lensY = height / 2 - lensHeight / 2;
  const lensZ = rearRailDepth / 2;
  const supportHeight = upperHeight - lensHeight;

  addBar('Linsensockel', innerLength, supportHeight, lensDepth,
    0, height / 2 - lensHeight - supportHeight / 2, lensZ, housing);

  const lime = lightMaterial(0xb7f52b);

  if (variant === 'b') {
    const dividerWidth = 0.012;
    const segmentLength = (innerLength - dividerWidth) / 2;
    const segmentX = (segmentLength + dividerWidth) / 2;
    const teal = lightMaterial(0x29d9ba);

    addBar('Linse_limettengruen', segmentLength, lensHeight, lensDepth,
      -segmentX, lensY, lensZ, lime);
    addBar('Trennsteg', dividerWidth, lensHeight, lensDepth,
      0, lensY, lensZ, housing);
    addBar('Linse_tuerkis', segmentLength, lensHeight, lensDepth,
      segmentX, lensY, lensZ, teal);
  } else {
    addBar('Linse_limettengruen', innerLength, lensHeight, lensDepth,
      0, lensY, lensZ, lime);
  }

  return edgeLight;
}
window.PULSADER_ASSETS.kantenlicht = createPulsaderEdgeLight;
})();

// ---- grubenlaterne.js (createMineLantern) ----
(function () {
'use strict';
const THREE = window.THREE;
function createMineLantern(variant = 'a') {
  const kind = variant === 'b' ? 'b' : 'a';
  const g = new THREE.Group();
  g.name = `Pulsader_Grubenlaterne_${kind}`;

  const graphite = new THREE.MeshStandardMaterial({ color: 0x2c2d35, roughness: 0.62, metalness: 0.45 });
  graphite.name = 'Grubenlaterne_Graphit';
  const dark = new THREE.MeshStandardMaterial({ color: 0x15151b, roughness: 0.8, metalness: 0.3 });
  dark.name = 'Grubenlaterne_Dunkel';
  const steel = new THREE.MeshStandardMaterial({ color: 0x4d525c, roughness: 0.4, metalness: 0.7 });
  steel.name = 'Grubenlaterne_Stahl';
  const glow = new THREE.MeshStandardMaterial({
    color: 0xd6ff5a, emissive: 0xc4ff3a, emissiveIntensity: 1.05, roughness: 0.3, metalness: 0.05,
  });
  glow.name = 'Grubenlaterne_Limettenglas';

  function add(name, geo, mat, x, y, z, parent) {
    const mesh = new THREE.Mesh(geo, mat);
    mesh.name = name;
    mesh.position.set(x, y, z);
    mesh.castShadow = mat !== glow;
    mesh.receiveShadow = mat !== glow;
    (parent || g).add(mesh);
    return mesh;
  }

  // Schieferfuß mit Ankerbolzen.
  add('Fuss', new THREE.BoxGeometry(0.42, 0.20, 0.42), graphite, 0, 0.10, 0);
  add('Fusskappe', new THREE.CylinderGeometry(0.16, 0.24, 0.12, 8), dark, 0, 0.26, 0);
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    add('Bolzen_' + sx + '_' + sz, new THREE.CylinderGeometry(0.028, 0.028, 0.05, 6), steel, sx * 0.15, 0.215, sz * 0.15);
  }

  if (kind === 'a') {
    add('Pfosten', new THREE.BoxGeometry(0.08, 2.08, 0.08), graphite, 0, 1.34, 0);
    add('Pfostenband', new THREE.BoxGeometry(0.11, 0.06, 0.11), steel, 0, 1.10, 0);
    add('Laternenboden', new THREE.BoxGeometry(0.34, 0.06, 0.34), dark, 0, 2.39, 0);
    add('Lampenkragen', new THREE.CylinderGeometry(0.07, 0.12, 0.08, 8), graphite, 0, 2.46, 0);
    const core = add('Lampenglas', new THREE.BoxGeometry(0.21, 0.32, 0.21), glow, 0, 2.66, 0);
    core.castShadow = false;
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
      add('Kaefigstrebe_' + sx + '_' + sz, new THREE.BoxGeometry(0.035, 0.36, 0.035), dark, sx * 0.125, 2.66, sz * 0.125);
    }
    add('Kaefigring', new THREE.BoxGeometry(0.30, 0.03, 0.30), steel, 0, 2.66, 0);
    add('Laternendach', new THREE.ConeGeometry(0.29, 0.20, 4), dark, 0, 2.93, 0).rotation.y = Math.PI / 4;
    add('Dachknopf', new THREE.SphereGeometry(0.045, 6, 5), steel, 0, 3.06, 0);
  } else {
    add('Pfosten', new THREE.CylinderGeometry(0.05, 0.07, 2.24, 8), graphite, 0, 1.42, 0);
    add('Pfostenband', new THREE.CylinderGeometry(0.08, 0.08, 0.07, 8), steel, 0, 1.30, 0);
    const armA = add('Ausleger_Bogen', new THREE.BoxGeometry(0.07, 0.62, 0.07), graphite, 0.16, 2.66, 0);
    armA.rotation.z = -0.78;
    const armB = add('Ausleger_Arm', new THREE.BoxGeometry(0.62, 0.06, 0.06), graphite, 0.44, 2.92, 0);
    armB.rotation.z = -0.05;
    add('Ausleger_Stuetze', new THREE.BoxGeometry(0.05, 0.52, 0.05), graphite, 0.26, 2.42, 0).rotation.z = 0.62;
    const hx = 0.70, top = 2.86;
    add('Kette', new THREE.CylinderGeometry(0.014, 0.014, 0.16, 6), steel, hx, top - 0.08, 0);
    add('Haenger_Laternenkappe', new THREE.ConeGeometry(0.20, 0.15, 8), dark, hx, top - 0.19, 0);
    const core = add('Lampenglas', new THREE.CylinderGeometry(0.105, 0.115, 0.30, 8), glow, hx, top - 0.42, 0);
    core.castShadow = false;
    add('Laternenring_oben', new THREE.TorusGeometry(0.135, 0.02, 5, 12), steel, hx, top - 0.28, 0).rotation.x = Math.PI / 2;
    add('Laternenring_unten', new THREE.TorusGeometry(0.135, 0.02, 5, 12), steel, hx, top - 0.56, 0).rotation.x = Math.PI / 2;
    for (let i = 0; i < 4; i++) {
      const a = i * Math.PI / 4;
      add('Kaefigstrebe_' + i, new THREE.BoxGeometry(0.025, 0.31, 0.025), dark, hx + Math.cos(a) * 0.125, top - 0.42, Math.sin(a) * 0.125);
    }
    add('Laternenboden', new THREE.ConeGeometry(0.14, 0.10, 8), dark, hx, top - 0.62, 0).rotation.x = Math.PI;
    add('Laternenzapfen', new THREE.SphereGeometry(0.04, 6, 5), steel, hx, top - 0.70, 0);
  }

  g.userData.pulse = [{ mat: glow, base: 1.05, amp: 0.16, speed: 1.7, phase: kind === 'a' ? 0 : 1.1 }];
  return g;
}
window.PULSADER_ASSETS.grubenlaterne = createMineLantern;
})();

// ---- erzkristall.js (createOreCrystal) ----
(function () {
'use strict';
const THREE = window.THREE;
function createOreCrystal(variant = 'a') {
  const kind = variant === 'b' ? 'b' : 'a';
  const g = new THREE.Group();
  g.name = `Pulsader_Erzkristall_${kind}`;

  const slate = new THREE.MeshStandardMaterial({ color: 0x2a2b33, roughness: 0.86, metalness: 0.12, flatShading: true });
  slate.name = 'Erzkristall_Schiefer';
  const dark = new THREE.MeshStandardMaterial({ color: 0x18181e, roughness: 0.9, metalness: 0.1, flatShading: true });
  dark.name = 'Erzkristall_Schieferdunkel';
  const body = new THREE.MeshStandardMaterial({
    color: 0x7fae2c, emissive: 0xa4ec24, emissiveIntensity: 0.5, roughness: 0.3, metalness: 0.12, flatShading: true,
  });
  body.name = 'Erzkristall_Koerper';
  const tip = new THREE.MeshStandardMaterial({
    color: 0xccf552, emissive: 0xd6ff4a, emissiveIntensity: 0.95, roughness: 0.24, metalness: 0.08, flatShading: true,
  });
  tip.name = 'Erzkristall_Spitze';

  function add(name, geo, mat, x, y, z, parent) {
    const mesh = new THREE.Mesh(geo, mat);
    mesh.name = name;
    mesh.position.set(x, y, z);
    mesh.castShadow = mat !== tip;
    mesh.receiveShadow = true;
    (parent || g).add(mesh);
    return mesh;
  }

  // Schieferbuckel als Wurzel.
  const mound = add('Schieferbuckel', new THREE.IcosahedronGeometry(0.46, 0), slate, 0, 0.08, 0);
  mound.scale.set(1.15, 0.46, 1.05);
  mound.rotation.y = 0.4;
  const mound2 = add('Schieferkante', new THREE.IcosahedronGeometry(0.28, 0), dark, 0.34, 0.06, 0.2);
  mound2.scale.set(1.1, 0.5, 0.9);
  mound2.rotation.y = 1.3;

  function shard(name, x, z, h, r, tiltX, tiltZ, yaw) {
    const pivot = new THREE.Group();
    pivot.name = name;
    pivot.position.set(x, 0.12, z);
    pivot.rotation.set(tiltX, yaw, tiltZ);
    g.add(pivot);
    add(name + '_Prisma', new THREE.CylinderGeometry(r * 0.82, r, h * 0.72, 6), body, 0, h * 0.36, 0, pivot);
    add(name + '_Spitze', new THREE.ConeGeometry(r * 0.82, h * 0.30, 6), tip, 0, h * 0.87, 0, pivot);
    return pivot;
  }

  if (kind === 'a') {
    shard('Kristall_Mitte', 0.0, -0.02, 1.42, 0.20, 0.06, 0.04, 0.3);
    shard('Kristall_Links', -0.26, 0.10, 0.92, 0.135, 0.10, -0.38, 0.9);
    shard('Kristall_Rechts', 0.24, 0.06, 0.74, 0.115, -0.22, 0.36, 0.1);
  } else {
    shard('Kristall_Mitte', 0.02, 0.0, 1.50, 0.19, -0.04, 0.05, 0.5);
    shard('Kristall_Links', -0.27, 0.10, 0.98, 0.13, 0.08, -0.42, 0.9);
    shard('Kristall_Rechts', 0.26, 0.08, 0.86, 0.125, -0.14, 0.42, 0.2);
    shard('Kristall_Vorn', 0.02, 0.26, 0.62, 0.105, -0.48, 0.08, 0.7);
    shard('Kristall_Hinten', -0.06, -0.26, 0.54, 0.10, 0.46, -0.12, 0.45);
  }

  g.userData.pulse = [
    { mat: body, base: 0.5, amp: 0.22, speed: 1.5, phase: kind === 'a' ? 0.3 : 1.4 },
    { mat: tip, base: 0.95, amp: 0.35, speed: 1.5, phase: kind === 'a' ? 0.9 : 2.0 },
  ];
  return g;
}
window.PULSADER_ASSETS.erzkristall = createOreCrystal;
})();

// ---- gesteinssaeule.js (createRockSpire) ----
(function () {
'use strict';
const THREE = window.THREE;
function createRockSpire(variant = 'a') {
  const kind = variant === 'b' ? 'b' : 'a';
  const g = new THREE.Group();
  g.name = `Pulsader_Gesteinssaeule_${kind}`;

  const graphite = new THREE.MeshStandardMaterial({ color: 0x34353e, roughness: 0.8, metalness: 0.14, flatShading: true });
  graphite.name = 'Bruchsporn_Graphit';
  const slate = new THREE.MeshStandardMaterial({ color: 0x24252c, roughness: 0.86, metalness: 0.12, flatShading: true });
  slate.name = 'Bruchsporn_Schiefer';
  const dark = new THREE.MeshStandardMaterial({ color: 0x15161c, roughness: 0.9, metalness: 0.1, flatShading: true });
  dark.name = 'Bruchsporn_Dunkel';
  const seam = new THREE.MeshStandardMaterial({
    color: 0x9bd233, emissive: 0xb6ff2c, emissiveIntensity: 0.85, roughness: 0.4, metalness: 0.05,
  });
  seam.name = 'Bruchsporn_Limettader';

  function add(name, geo, mat, x, y, z, parent) {
    const mesh = new THREE.Mesh(geo, mat);
    mesh.name = name;
    mesh.position.set(x, y, z);
    mesh.castShadow = mat !== seam;
    mesh.receiveShadow = mat !== seam;
    (parent || g).add(mesh);
    return mesh;
  }

  // Sporn aus sechs Platten: [yMitte, Höhe, Breite(x), Tiefe(z), Drehung, VersatzX, VersatzZ, Material]
  const stack = [
    [0.45, 0.90, 1.28, 1.12, 0.10, 0.02, 0.00, graphite],
    [1.18, 0.56, 1.08, 0.96, 0.38, -0.05, 0.04, slate],
    [1.76, 0.60, 0.94, 0.84, -0.22, 0.05, -0.03, graphite],
    [2.36, 0.60, 0.78, 0.70, 0.46, -0.04, 0.03, slate],
    [2.92, 0.54, 0.62, 0.58, -0.3, 0.06, -0.02, graphite],
    [3.42, 0.48, 0.46, 0.44, 0.3, -0.02, 0.02, slate],
  ];
  for (let i = 0; i < stack.length; i++) {
    const [y, h, w, d, ry, ox, oz, mat] = stack[i];
    const slab = add('Platte_' + i, new THREE.BoxGeometry(w, h, d), mat, ox, y, oz);
    slab.rotation.y = ry;
    // Ader in der Fuge zur nächsten Platte.
    if (i === 1 || i === 3) {
      const next = stack[i + 1];
      const gapY = (y + h / 2 + (next[0] - next[1] / 2)) / 2;
      const glow = add('Ader_' + i, new THREE.BoxGeometry(next[2] * 0.72, 0.06, next[3] * 0.72), seam, next[5] || 0, gapY, next[6] || 0);
      glow.rotation.y = next[4] * 0.5;
    }
  }
  add('Spornspitze', new THREE.ConeGeometry(0.26, 0.62, 5), dark, 0.02, 3.95, 0).rotation.y = 0.5;
  // Fußschutt.
  const footA = add('Fussbrocken_A', new THREE.DodecahedronGeometry(0.30, 0), slate, 0.62, 0.16, 0.34);
  footA.scale.set(1.2, 0.6, 1.0);
  footA.rotation.y = 0.4;
  const footB = add('Fussbrocken_B', new THREE.DodecahedronGeometry(0.24, 0), dark, -0.56, 0.12, -0.32);
  footB.scale.set(1.0, 0.6, 1.2);
  footB.rotation.y = 1.1;

  if (kind === 'b') {
    // Schräg angelehnter Nebenbruch.
    const side = new THREE.Group();
    side.name = 'Nebenbruch';
    side.position.set(0.62, 0.0, -0.12);
    side.rotation.z = -0.17;
    side.rotation.y = 0.25;
    g.add(side);
    const cool = [graphite, slate, dark, graphite];
    const dims = [[0.86, 0.86, 0.70, 0.10], [0.62, 0.50, 0.58, 0.36], [0.50, 0.46, 0.46, -0.3]];
    let y = 0.0;
    for (let i = 0; i < dims.length; i++) {
      const [h, w, d, ry] = dims[i];
      const s = add('Nebenplatte_' + i, new THREE.BoxGeometry(w, h, d), cool[i % cool.length], 0, y + h / 2, 0, side);
      s.rotation.y = ry;
      y += h - 0.02;
    }
    add('Nebenspitze', new THREE.ConeGeometry(0.18, 0.5, 5), slate, 0, y + 0.22, 0, side);
    add('Nebenader', new THREE.BoxGeometry(0.36, 0.05, 0.36), seam, 0, 0.88, 0, side);
  }

  g.userData.pulse = [{ mat: seam, base: 0.85, amp: 0.25, speed: 1.2, phase: kind === 'a' ? 0.4 : 1.8 }];
  return g;
}
window.PULSADER_ASSETS.gesteinssaeule = createRockSpire;
})();

// ---- seismograph.js (createSeismograph) ----
(function () {
'use strict';
const THREE = window.THREE;
function makeTraceTexture(seed, lime) {
  const W = 64, H = 32;
  const data = new Uint8Array(W * H * 4);
  let s = seed >>> 0;
  const rand = () => { s = (Math.imul(s, 1664525) + 1013904223) >>> 0; return s / 4294967296; };
  let amp = 2;
  for (let x = 0; x < W; x++) {
    if (x % 7 === 0) amp = 1.5 + rand() * 7;
    const spike = (x === 22 || x === 43) ? 10 : 0;
    const cy = H / 2 + (rand() - 0.5) * 2 * amp + (rand() > 0.5 ? spike : -spike * 0.6);
    for (let y = 0; y < H; y++) {
      const i = (y * W + x) * 4;
      let c = [238, 232, 220];
      const line = Math.abs(y - cy) < 1.1 || (y % 8 === 4 && x % 2 === 0);
      if (line) c = lime ? [150, 214, 52] : [40, 36, 48];
      if (y === 1 || y === H - 2) c = [180, 168, 190];
      data[i] = c[0]; data[i + 1] = c[1]; data[i + 2] = c[2]; data[i + 3] = 255;
    }
  }
  const tex = new THREE.DataTexture(data, W, H, THREE.RGBAFormat);
  tex.name = 'Seismograph_Spur_' + seed;
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.magFilter = THREE.LinearFilter;
  tex.minFilter = THREE.LinearMipmapLinearFilter;
  tex.generateMipmaps = true;
  tex.needsUpdate = true;
  return tex;
}

function makeDialTexture() {
  const N = 64;
  const data = new Uint8Array(N * N * 4);
  for (let y = 0; y < N; y++) {
    for (let x = 0; x < N; x++) {
      const dx = (x + 0.5) / N - 0.5, dy = (y + 0.5) / N - 0.5;
      const r = Math.hypot(dx, dy) * 2;
      let c = [24, 24, 30];
      if (r > 0.82) c = [205, 168, 96];
      else if (r > 0.34 && r < 0.46 && dy < 0.05) c = [180, 240, 70];
      else if (Math.abs(dx * 0.6 - dy * 0.8) < 0.06 && r < 0.78) c = [214, 255, 74];
      const i = (y * N + x) * 4;
      data[i] = c[0]; data[i + 1] = c[1]; data[i + 2] = c[2]; data[i + 3] = 255;
    }
  }
  const tex = new THREE.DataTexture(data, N, N, THREE.RGBAFormat);
  tex.name = 'Seismograph_Zifferblatt';
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

function createSeismograph(variant = 'a') {
  const kind = variant === 'b' ? 'b' : 'a';
  const g = new THREE.Group();
  g.name = `Pulsader_Seismograph_${kind}`;

  const graphite = new THREE.MeshStandardMaterial({ color: 0x2e2f37, roughness: 0.62, metalness: 0.45 });
  graphite.name = 'Seismograph_Graphit';
  const dark = new THREE.MeshStandardMaterial({ color: 0x17171d, roughness: 0.8, metalness: 0.3 });
  dark.name = 'Seismograph_Dunkel';
  const steel = new THREE.MeshStandardMaterial({ color: 0x5a606b, roughness: 0.4, metalness: 0.7 });
  steel.name = 'Seismograph_Stahl';
  const brass = new THREE.MeshStandardMaterial({ color: 0xc9a45a, roughness: 0.36, metalness: 0.66 });
  brass.name = 'Seismograph_Messing';
  const lime = new THREE.MeshStandardMaterial({
    color: 0xd0fb55, emissive: 0xc0ff33, emissiveIntensity: 0.95, roughness: 0.3,
  });
  lime.name = 'Seismograph_Schreiber';

  function add(name, geo, mat, x, y, z, parent) {
    const mesh = new THREE.Mesh(geo, mat);
    mesh.name = name;
    mesh.position.set(x, y, z);
    mesh.castShadow = mat !== lime;
    mesh.receiveShadow = mat !== lime;
    (parent || g).add(mesh);
    return mesh;
  }

  const up = new THREE.Vector3(0, 1, 0);
  function strut(name, from, to, r, mat, parent) {
    const a = new THREE.Vector3(...from), b = new THREE.Vector3(...to);
    const d = b.clone().sub(a);
    const part = add(name, new THREE.CylinderGeometry(r, r, d.length(), 6), mat, 0, 0, 0, parent);
    part.position.copy(a).lerp(b, 0.5);
    part.quaternion.setFromUnitVectors(up, d.normalize());
    return part;
  }

  // Dreibein.
  for (let i = 0; i < 3; i++) {
    const a = i * Math.PI * 2 / 3 + 0.5;
    const fx = Math.cos(a) * 0.36, fz = Math.sin(a) * 0.36;
    strut('Bein_' + i, [fx, 0.02, fz], [Math.cos(a) * 0.06, 0.92, Math.sin(a) * 0.06], 0.024, graphite);
    add('Beinfuss_' + i, new THREE.CylinderGeometry(0.05, 0.065, 0.04, 6), dark, fx, 0.02, fz);
  }
  add('Huelse', new THREE.CylinderGeometry(0.075, 0.09, 0.12, 8), brass, 0, 0.93, 0);
  add('Tisch', new THREE.CylinderGeometry(0.27, 0.24, 0.055, 12), graphite, 0, 0.99, 0);
  add('Tischrand', new THREE.TorusGeometry(0.26, 0.018, 5, 18), steel, 0, 1.015, 0).rotation.x = Math.PI / 2;

  function drum(name, x, y, z, seed, len) {
    const paper = new THREE.MeshStandardMaterial({ map: makeTraceTexture(seed, true), roughness: 0.6 });
    paper.name = 'Seismograph_Papier';
    const d = add(name, new THREE.CylinderGeometry(0.10, 0.10, len, 16), [paper, dark, dark], x, y, z);
    d.rotation.z = Math.PI / 2;
    for (const s of [-1, 1]) {
      add(name + '_Flansch_' + s, new THREE.CylinderGeometry(0.115, 0.115, 0.025, 14), brass, x + s * len * 0.5, y, z).rotation.z = Math.PI / 2;
    }
    return d;
  }

  if (kind === 'a') {
    for (const s of [-1, 1]) add('Walzenbock_' + s, new THREE.BoxGeometry(0.03, 0.2, 0.07), dark, s * 0.2, 1.11, 0);
    drum('Papierwalze', 0, 1.12, 0, 991, 0.30);
    add('Schreiberarm', new THREE.BoxGeometry(0.024, 0.26, 0.024), brass, 0.10, 1.13, 0.13).rotation.x = 0.42;
    add('Schreiberspitze', new THREE.SphereGeometry(0.032, 8, 6), lime, 0.10, 1.24, 0.075).castShadow = false;
  } else {
    for (const s of [-1, 1]) add('Walzenbock_' + s, new THREE.BoxGeometry(0.03, 0.26, 0.08), dark, s * 0.2, 1.14, 0);
    drum('Papierwalze_unten', 0, 1.09, 0.055, 377, 0.28);
    drum('Papierwalze_oben', 0, 1.21, -0.07, 613, 0.26);
    add('Schreiberarm', new THREE.BoxGeometry(0.024, 0.30, 0.024), brass, -0.09, 1.2, 0.12).rotation.x = 0.25;
    add('Schreiberspitze', new THREE.SphereGeometry(0.032, 8, 6), lime, -0.09, 1.33, 0.085).castShadow = false;
    add('Antennenstab', new THREE.CylinderGeometry(0.012, 0.018, 0.75, 6), steel, 0.24, 1.39, -0.2);
    add('Antennenkugel', new THREE.SphereGeometry(0.04, 8, 6), lime, 0.24, 1.78, -0.2).castShadow = false;
  }

  // Schräge Zifferblattscheibe vorn.
  const dialMat = new THREE.MeshStandardMaterial({ map: makeDialTexture(), roughness: 0.45 });
  dialMat.name = 'Seismograph_Zifferblatt';
  const dial = add('Zifferblatt', new THREE.CylinderGeometry(0.085, 0.085, 0.03, 16), [brass, dialMat, brass], 0.0, 1.0, 0.275);
  dial.rotation.x = Math.PI / 2 - 0.25;

  g.userData.pulse = [{ mat: lime, base: 0.95, amp: 0.3, speed: 2.4, phase: kind === 'a' ? 0.5 : 1.9 }];
  return g;
}
window.PULSADER_ASSETS.seismograph = createSeismograph;
})();

// ---- echohorn.js (createEchoHorn) ----
(function () {
'use strict';
const THREE = window.THREE;
function createEchoHorn(variant = 'a') {
  const kind = variant === 'b' ? 'b' : 'a';
  const g = new THREE.Group();
  g.name = `Pulsader_Echohorn_${kind}`;

  const graphite = new THREE.MeshStandardMaterial({ color: 0x2f3038, roughness: 0.74, metalness: 0.2, flatShading: true });
  graphite.name = 'Echohorn_Graphit';
  const slate = new THREE.MeshStandardMaterial({ color: 0x1c1c23, roughness: 0.85, metalness: 0.12, flatShading: true });
  slate.name = 'Echohorn_Schiefer';
  const blackberry = new THREE.MeshStandardMaterial({ color: 0x4a2940, roughness: 0.6, metalness: 0.25, flatShading: true });
  blackberry.name = 'Echohorn_Brombeer';
  const steel = new THREE.MeshStandardMaterial({ color: 0x555b66, roughness: 0.42, metalness: 0.68 });
  steel.name = 'Echohorn_Stahl';
  const rim = new THREE.MeshStandardMaterial({
    color: 0xcff752, emissive: 0xc2ff30, emissiveIntensity: 0.95, roughness: 0.34,
  });
  rim.name = 'Echohorn_Limettensaum';

  function add(name, geo, mat, x, y, z, parent) {
    const mesh = new THREE.Mesh(geo, mat);
    mesh.name = name;
    mesh.position.set(x, y, z);
    mesh.castShadow = mat !== rim;
    mesh.receiveShadow = true;
    (parent || g).add(mesh);
    return mesh;
  }

  // Ständer: Schieferplinthe, sechseckige Säule, Querjoch.
  add('Plinthe', new THREE.CylinderGeometry(0.36, 0.42, 0.16, 6), slate, 0, 0.08, 0);
  add('Saeule', new THREE.CylinderGeometry(0.13, 0.2, 0.92, 6), graphite, 0, 0.62, 0);
  add('Saeulenband', new THREE.CylinderGeometry(0.17, 0.19, 0.07, 6), steel, 0, 0.5, 0);
  add('Joch', new THREE.BoxGeometry(0.46, 0.08, 0.16), slate, 0, 1.12, 0);
  for (const s of [-1, 1]) add('Jochwange_' + s, new THREE.BoxGeometry(0.05, 0.24, 0.14), steel, s * 0.2, 1.22, 0);

  function horn(name, parent, scale, rotX, rotZ, rotY) {
    const grp = new THREE.Group();
    grp.name = name;
    grp.position.set(0, 1.22, 0);
    grp.rotation.set(rotX, rotY || 0, rotZ || 0);
    parent.add(grp);
    // Profil: Hals (unten) → glockige Mündung (oben, lokal +y).
    const pts = [
      [0.055, 0.0], [0.07, 0.18], [0.105, 0.4], [0.18, 0.62], [0.30, 0.82], [0.44, 0.96],
    ].map(([r, y]) => new THREE.Vector2(r * scale, y * scale));
    const hornMat = new THREE.MeshStandardMaterial({
      color: kind === 'b' ? 0x3a2a3c : 0x30313a, roughness: 0.62, metalness: 0.28, side: THREE.DoubleSide, flatShading: true,
    });
    hornMat.name = 'Echohorn_Trichter';
    add(name + '_Trichter', new THREE.LatheGeometry(pts, 14), hornMat, 0, 0, 0, grp);
    add(name + '_Saum', new THREE.TorusGeometry(0.44 * scale, 0.032 * scale, 6, 20), rim, 0, 0.96 * scale, 0, grp).rotation.x = Math.PI / 2;
    add(name + '_Mund', new THREE.CircleGeometry(0.44 * scale, 16), new THREE.MeshStandardMaterial({
      color: 0x121016, roughness: 0.9, side: THREE.DoubleSide,
    }), 0, 0.9 * scale, 0, grp).rotation.x = -Math.PI / 2;
    add(name + '_Kern', new THREE.SphereGeometry(0.07 * scale, 8, 6), rim, 0, 0.46 * scale, 0, grp).castShadow = false;
    add(name + '_Halsring', new THREE.CylinderGeometry(0.085 * scale, 0.085 * scale, 0.07 * scale, 10), steel, 0, 0.06 * scale, 0, grp);
    // Achse im Joch.
    add(name + '_Achse', new THREE.CylinderGeometry(0.035, 0.035, 0.52, 8), steel, 0, 0, 0, grp).rotation.z = Math.PI / 2;
    return grp;
  }

  if (kind === 'a') {
    horn('Horn', g, 1.0, 1.0, 0.0, 0.0);
  } else {
    // Zwei gespreizte kleinere Hörner.
    const left = new THREE.Group(); left.name = 'Horn_Paar'; g.add(left);
    horn('Horn_Links', left, 0.72, 0.95, 0.0, 0.0).position.set(-0.2, 1.22, 0);
    horn('Horn_Rechts', left, 0.72, 1.12, 0.0, 0.0).position.set(0.2, 1.22, 0);
    left.children[1].rotation.z = -0.42;
    left.children[1].rotation.x = 0.9;
    left.children[1].rotation.y = 0.3;
  }

  g.userData.pulse = [{ mat: rim, base: 0.95, amp: 0.28, speed: 1.4, phase: kind === 'a' ? 0.2 : 1.6 }];
  return g;
}
window.PULSADER_ASSETS.echohorn = createEchoHorn;
})();

// ---- pulsstele.js (createPulseStele) ----
(function () {
'use strict';
const THREE = window.THREE;
function createPulseStele(variant = 'a') {
  const kind = variant === 'b' ? 'b' : 'a';
  const g = new THREE.Group();
  g.name = `Pulsader_Pulsstele_${kind}`;

  const graphite = new THREE.MeshStandardMaterial({ color: 0x2f3038, roughness: 0.78, metalness: 0.16, flatShading: true });
  graphite.name = 'Pulsstele_Graphit';
  const dark = new THREE.MeshStandardMaterial({ color: 0x18181f, roughness: 0.86, metalness: 0.14, flatShading: true });
  dark.name = 'Pulsstele_Dunkel';
  const blackberry = new THREE.MeshStandardMaterial({ color: 0x49263e, roughness: 0.62, metalness: 0.2, flatShading: true });
  blackberry.name = 'Pulsstele_Brombeer';
  const glow = new THREE.MeshStandardMaterial({
    color: 0xcff752, emissive: 0xc2ff30, emissiveIntensity: 0.9, roughness: 0.36,
  });
  glow.name = 'Pulsstele_Limettenglimmen';

  function add(name, geo, mat, x, y, z, parent) {
    const mesh = new THREE.Mesh(geo, mat);
    mesh.name = name;
    mesh.position.set(x, y, z);
    mesh.castShadow = mat !== glow;
    mesh.receiveShadow = true;
    (parent || g).add(mesh);
    return mesh;
  }

  // Plinthe und Sockel.
  add('Plinthe', new THREE.BoxGeometry(0.98, 0.16, 0.98), dark, 0, 0.08, 0);
  add('Sockel', new THREE.BoxGeometry(0.84, 0.16, 0.84), blackberry, 0, 0.24, 0);
  add('Sockelkante', new THREE.BoxGeometry(0.90, 0.05, 0.90), graphite, 0, 0.335, 0);

  // Verjüngter Schaft (4-seitige Pyramidenstumpf-Geometrie, um 45° gedreht).
  const shaftBottom = 0.36, shaftTop = 2.78;
  const rBottom = 0.50, rTop = 0.415;
  const shaft = add('Schaft', new THREE.CylinderGeometry(rTop, rBottom, shaftTop - shaftBottom, 4), graphite, 0, (shaftBottom + shaftTop) / 2, 0);
  shaft.rotation.y = Math.PI / 4;
  add('Schaftfuge', new THREE.BoxGeometry(0.62, 0.05, 0.62), dark, 0, 1.62, 0);
  // Krone: Deckplatte + schräge Bruchspitze.
  add('Krone', new THREE.BoxGeometry(0.66, 0.12, 0.66), dark, 0, 2.84, 0);
  const peak = add('Bruchspitze', new THREE.ConeGeometry(0.30, 0.42, 4), graphite, 0, 3.08, 0);
  peak.rotation.y = Math.PI / 4;
  peak.rotation.z = 0.08;

  // Halbe Breite der Schaftfläche auf Höhe y.
  function faceZ(y) {
    const t = (y - shaftBottom) / (shaftTop - shaftBottom);
    return (rBottom + (rTop - rBottom) * t) / Math.SQRT2;
  }

  // Senkrechte Furchen auf allen vier Seiten.
  const grooves = kind === 'a'
    ? [[1.12, 0.96], [1.98, 0.40], [2.44, 0.34]]
    : [[0.98, 0.56], [1.52, 0.86], [2.22, 0.34]];
  for (let side = 0; side < 4; side++) {
    const grp = new THREE.Group();
    grp.name = 'Furchen_' + side;
    grp.rotation.y = side * Math.PI / 2;
    g.add(grp);
    for (let i = 0; i < grooves.length; i++) {
      const [cy, h] = grooves[i];
      add('Furche_' + side + '_' + i, new THREE.BoxGeometry(i === 0 ? 0.05 : 0.04, h, 0.03), glow, (i === 0 ? 0 : (i === 1 ? -0.085 : 0.085)), cy, faceZ(cy) + 0.004, grp);
    }
    // Leuchtmarke zwischen den Furchen.
    const markY = kind === 'a' ? 2.5 : 2.58;
    const mark = add('Leuchtmarke_' + side, new THREE.OctahedronGeometry(0.085), glow, 0, markY, faceZ(markY) + 0.01, grp);
    mark.scale.set(0.8, 1.1, 0.24);
  }

  g.userData.pulse = [{ mat: glow, base: 0.9, amp: 0.32, speed: 1.9, phase: kind === 'a' ? 0.2 : 1.5 }];
  return g;
}
window.PULSADER_ASSETS.pulsstele = createPulseStele;
})();

// ---- erzkarren.js (createOreCart) ----
(function () {
'use strict';
const THREE = window.THREE;
function createOreCart(variant = 'a') {
  const kind = variant === 'b' ? 'b' : 'a';
  const g = new THREE.Group();
  g.name = `Pulsader_Erzkarren_${kind}`;

  const graphite = new THREE.MeshStandardMaterial({ color: 0x303139, roughness: 0.72, metalness: 0.3, flatShading: true });
  graphite.name = 'Erzkarren_Graphit';
  const dark = new THREE.MeshStandardMaterial({ color: 0x17171d, roughness: 0.84, metalness: 0.2, flatShading: true });
  dark.name = 'Erzkarren_Dunkel';
  const steel = new THREE.MeshStandardMaterial({ color: 0x555b66, roughness: 0.4, metalness: 0.7 });
  steel.name = 'Erzkarren_Stahl';
  const blackberry = new THREE.MeshStandardMaterial({ color: 0x4c2941, roughness: 0.66, metalness: 0.2, flatShading: true });
  blackberry.name = 'Erzkarren_Brombeer';
  const ore = new THREE.MeshStandardMaterial({
    color: 0xa6da3a, emissive: 0xb2f72c, emissiveIntensity: 0.85, roughness: 0.32, metalness: 0.1, flatShading: true,
  });
  ore.name = 'Erzkarren_Erz';

  function add(name, geo, mat, x, y, z, parent) {
    const mesh = new THREE.Mesh(geo, mat);
    mesh.name = name;
    mesh.position.set(x, y, z);
    mesh.castShadow = mat !== ore;
    mesh.receiveShadow = true;
    (parent || g).add(mesh);
    return mesh;
  }

  function rock(name, x, y, z, r, mat, parent) {
    const m = add(name, new THREE.DodecahedronGeometry(r, 0), mat, x, y, z, parent);
    m.rotation.set(r * 7, r * 13, r * 5);
    m.scale.set(1, 0.78, 0.95);
    return m;
  }
  function shard(name, x, y, z, s, ry, rz, parent) {
    const m = add(name, new THREE.OctahedronGeometry(0.09), ore, x, y, z, parent);
    m.scale.set(s * 0.8, s * 2.1, s * 0.8);
    m.rotation.set(0.2, ry, rz);
    m.castShadow = false;
    return m;
  }

  if (kind === 'a') {
    // Kurzes Gleis: zwei Schienen, drei Schwellen.
    for (const s of [-1, 1]) add('Schiene_' + s, new THREE.BoxGeometry(1.9, 0.06, 0.07), steel, 0, 0.08, s * 0.3);
    for (const x of [-0.66, 0, 0.66]) add('Schwelle_' + x, new THREE.BoxGeometry(0.14, 0.05, 0.86), dark, x, 0.025, 0);

    // Wagen.
    const cart = new THREE.Group();
    cart.name = 'Wagen';
    g.add(cart);
    const tub = add('Mulde', new THREE.CylinderGeometry(0.74, 0.52, 0.56, 4), graphite, 0, 0.76, 0, cart);
    tub.rotation.y = Math.PI / 4;
    tub.scale.set(1.0, 1, 0.64);
    add('Muldenrand', new THREE.BoxGeometry(1.06, 0.06, 0.68), blackberry, 0, 1.04, 0, cart);
    add('Muldenband', new THREE.BoxGeometry(0.92, 0.05, 0.58), steel, 0, 0.70, 0, cart);
    for (const sx of [-1, 1]) {
      add('Achse_' + sx, new THREE.CylinderGeometry(0.032, 0.032, 0.70, 8), steel, sx * 0.42, 0.25, 0, cart).rotation.x = Math.PI / 2;
      for (const sz of [-1, 1]) {
        add('Rad_' + sx + '_' + sz, new THREE.CylinderGeometry(0.16, 0.16, 0.06, 12), steel, sx * 0.42, 0.24, sz * 0.3, cart).rotation.x = Math.PI / 2;
        add('Radkranz_' + sx + '_' + sz, new THREE.TorusGeometry(0.16, 0.028, 5, 12), dark, sx * 0.42, 0.24, sz * 0.335, cart);
        add('Radnabe_' + sx + '_' + sz, new THREE.CylinderGeometry(0.05, 0.05, 0.075, 8), blackberry, sx * 0.42, 0.24, sz * 0.3, cart).rotation.x = Math.PI / 2;
      }
    }
    for (const sx of [-1, 1]) add('Kufenstuetze_' + sx, new THREE.BoxGeometry(0.07, 0.3, 0.5), dark, sx * 0.36, 0.42, 0, cart);
    // Ladung.
    rock('Brocken_1', -0.24, 1.06, 0.04, 0.19, dark, cart);
    rock('Brocken_2', 0.10, 1.08, -0.10, 0.17, graphite, cart);
    rock('Brocken_3', 0.30, 1.03, 0.12, 0.13, blackberry, cart);
    rock('Brocken_4', -0.04, 1.10, 0.16, 0.12, dark, cart);
    shard('Erz_1', 0.02, 1.26, -0.02, 1.05, 0.4, 0.3, cart);
    shard('Erz_2', -0.22, 1.21, 0.13, 0.8, 1.3, -0.5, cart);
    shard('Erz_3', 0.24, 1.18, -0.14, 0.7, 2.1, 0.6, cart);
  } else {
    // Gekippter Wagen: gebrochenes Gleis, Mulde auf der Seite, Erdhaufen.
    add('Schiene_gebrochen', new THREE.BoxGeometry(1.1, 0.06, 0.07), steel, -0.45, 0.09, 0.34).rotation.z = 0.06;
    add('Schiene_kurz', new THREE.BoxGeometry(0.62, 0.06, 0.07), steel, 0.52, 0.06, 0.30);
    add('Schwelle_0', new THREE.BoxGeometry(0.14, 0.05, 0.86), dark, -0.6, 0.025, 0);
    add('Schwelle_1', new THREE.BoxGeometry(0.14, 0.05, 0.86), dark, 0.05, 0.025, 0.04).rotation.y = 0.12;

    const cart = new THREE.Group();
    cart.name = 'GekippterWagen';
    cart.position.set(-0.2, 0.30, -0.02);
    cart.rotation.set(0.1, 0.22, 1.28);
    g.add(cart);
    const tub = add('Mulde', new THREE.CylinderGeometry(0.74, 0.52, 0.56, 4), graphite, 0, 0.86, 0, cart);
    tub.rotation.y = Math.PI / 4;
    tub.scale.set(1.0, 1, 0.64);
    add('Muldenrand', new THREE.BoxGeometry(1.06, 0.06, 0.68), blackberry, 0, 1.14, 0, cart);
    add('Muldenband', new THREE.BoxGeometry(0.92, 0.05, 0.58), steel, 0, 0.80, 0, cart);
    for (const sz of [-1, 1]) {
      add('Rad_' + sz, new THREE.CylinderGeometry(0.16, 0.16, 0.06, 12), steel, 0.42, 0.2, sz * 0.3, cart).rotation.x = Math.PI / 2;
    }
    add('Achse', new THREE.CylinderGeometry(0.032, 0.032, 0.70, 8), steel, 0.42, 0.2, 0, cart).rotation.x = Math.PI / 2;

    // Ausgelaufenes Erz.
    add('Erzhaufen', new THREE.ConeGeometry(0.46, 0.34, 8), blackberry, 0.52, 0.16, 0.06);
    rock('Brocken_1', 0.48, 0.30, 0.02, 0.17, dark);
    rock('Brocken_2', 0.70, 0.22, 0.18, 0.13, graphite);
    rock('Brocken_3', 0.28, 0.20, 0.22, 0.12, dark);
    rock('Brocken_4', 0.62, 0.16, -0.2, 0.11, blackberry);
    shard('Erz_1', 0.50, 0.46, 0.04, 1.15, 0.3, 0.25);
    shard('Erz_2', 0.72, 0.34, 0.16, 0.85, 1.2, -0.5);
    shard('Erz_3', 0.30, 0.32, 0.20, 0.8, 2.0, 0.55);
    // Lose Radscheibe lehnt am Gleis.
    const disc = add('LosesRad', new THREE.CylinderGeometry(0.16, 0.16, 0.06, 12), steel, -0.72, 0.17, 0.36);
    disc.rotation.set(0.15, 0.4, Math.PI / 2 - 0.22);
  }

  g.userData.pulse = [{ mat: ore, base: 0.85, amp: 0.24, speed: 1.6, phase: kind === 'a' ? 0.4 : 1.7 }];
  return g;
}
window.PULSADER_ASSETS.erzkarren = createOreCart;
})();

// ---- resonanztrommel.js (createResonanceDrum) ----
(function () {
'use strict';
const THREE = window.THREE;
function makeMembraneTexture(seed) {
  const N = 128;
  const data = new Uint8Array(N * N * 4);
  let s = seed >>> 0;
  const rand = () => { s = (Math.imul(s, 1664525) + 1013904223) >>> 0; return s / 4294967296; };
  for (let y = 0; y < N; y++) {
    for (let x = 0; x < N; x++) {
      const dx = (x + 0.5) / N - 0.5, dy = (y + 0.5) / N - 0.5;
      const r = Math.hypot(dx, dy) * 2;
      const th = Math.atan2(dy, dx);
      let c = [36, 30, 48];
      if (r < 0.13) c = [200, 246, 74];
      else if (r > 0.12 && r < 0.17) c = [110, 80, 140];
      else if (Math.abs(r - 0.44) < 0.035) c = [170, 130, 210];
      else if (Math.abs(r - 0.74) < 0.04) c = [150, 214, 52];
      else {
        // Speichen und Zickzack-Wellen.
        const spoke = Math.abs(Math.sin(th * 6));
        if (spoke < 0.10 && r > 0.18 && r < 0.95) c = [120, 96, 160];
        if (Math.abs(r - (0.56 + 0.05 * Math.sin(th * 8))) < 0.022) c = [186, 160, 220];
      }
      const n = (rand() - 0.5) * 14;
      const i = (y * N + x) * 4;
      data[i] = Math.max(0, Math.min(255, Math.round(c[0] + n)));
      data[i + 1] = Math.max(0, Math.min(255, Math.round(c[1] + n)));
      data[i + 2] = Math.max(0, Math.min(255, Math.round(c[2] + n)));
      data[i + 3] = 255;
    }
  }
  const tex = new THREE.DataTexture(data, N, N, THREE.RGBAFormat);
  tex.name = 'Resonanztrommel_Fell_' + seed;
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.magFilter = THREE.LinearFilter;
  tex.minFilter = THREE.LinearMipmapLinearFilter;
  tex.generateMipmaps = true;
  tex.needsUpdate = true;
  return tex;
}

function createResonanceDrum(variant = 'a') {
  const kind = variant === 'b' ? 'b' : 'a';
  const g = new THREE.Group();
  g.name = `Pulsader_Resonanztrommel_${kind}`;

  const graphite = new THREE.MeshStandardMaterial({ color: 0x32333c, roughness: 0.7, metalness: 0.25 });
  graphite.name = 'Resonanztrommel_Graphit';
  const slate = new THREE.MeshStandardMaterial({ color: 0x1b1b22, roughness: 0.86, metalness: 0.15, flatShading: true });
  slate.name = 'Resonanztrommel_Schiefer';
  const blackberry = new THREE.MeshStandardMaterial({ color: 0x4a2940, roughness: 0.62, metalness: 0.22 });
  blackberry.name = 'Resonanztrommel_Brombeer';
  const steel = new THREE.MeshStandardMaterial({ color: 0x565c67, roughness: 0.4, metalness: 0.7 });
  steel.name = 'Resonanztrommel_Stahl';
  const lime = new THREE.MeshStandardMaterial({
    color: 0xcdf550, emissive: 0xc0ff2e, emissiveIntensity: 0.8, roughness: 0.36,
  });
  lime.name = 'Resonanztrommel_Limette';

  function add(name, geo, mat, x, y, z, parent) {
    const mesh = new THREE.Mesh(geo, mat);
    mesh.name = name;
    mesh.position.set(x, y, z);
    mesh.castShadow = mat !== lime;
    mesh.receiveShadow = true;
    (parent || g).add(mesh);
    return mesh;
  }

  // Schieferwiege: Grundbalken + zwei Wangen.
  add('Wiegenbalken', new THREE.BoxGeometry(kind === 'a' ? 1.24 : 1.38, 0.09, 0.92), slate, 0, 0.045, 0);
  const cradleX = kind === 'a' ? 0.40 : 0.52;
  for (const s of [-1, 1]) {
    const w = add('Wange_' + s, new THREE.BoxGeometry(0.16, 0.34, 0.86), graphite, s * cradleX, 0.24, 0);
    w.rotation.z = -s * 0.22;
    add('Wangenkappe_' + s, new THREE.BoxGeometry(0.18, 0.05, 0.9), steel, s * cradleX, 0.415, 0).rotation.z = -s * 0.22;
  }

  function drum(name, x, z, r, h, seed, baseY) {
    add(name + '_Kessel', new THREE.CylinderGeometry(r, r * 0.9, h, 16), graphite, x, baseY + h / 2, z);
    add(name + '_Fuss', new THREE.CylinderGeometry(r * 0.9, r * 0.82, 0.09, 16), slate, x, baseY + 0.045, z);
    add(name + '_Band_unten', new THREE.TorusGeometry(r + 0.008, 0.032, 6, 22), blackberry, x, baseY + h * 0.3, z).rotation.x = Math.PI / 2;
    add(name + '_Band_oben', new THREE.TorusGeometry(r + 0.008, 0.036, 6, 22), blackberry, x, baseY + h * 0.84, z).rotation.x = Math.PI / 2;
    add(name + '_Ring', new THREE.TorusGeometry(r, 0.04, 6, 22), steel, x, baseY + h + 0.01, z).rotation.x = Math.PI / 2;
    const skin = new THREE.MeshStandardMaterial({ map: makeMembraneTexture(seed), roughness: 0.55, metalness: 0.1 });
    skin.name = 'Resonanztrommel_Fell';
    const fell = add(name + '_Fell', new THREE.CircleGeometry(r * 0.93, 20), skin, x, baseY + h + 0.035, z);
    fell.rotation.x = -Math.PI / 2;
    fell.castShadow = false;
    // Limettenkern als kleine Kuppel.
    const boss = add(name + '_Kern', new THREE.SphereGeometry(r * 0.14, 10, 6, 0, Math.PI * 2, 0, Math.PI / 2), lime, x, baseY + h + 0.035, z);
    boss.castShadow = false;
    // Messingspannhaken rundum.
    for (let i = 0; i < 8; i++) {
      const a = i * Math.PI / 4 + 0.2;
      add(name + '_Haken_' + i, new THREE.BoxGeometry(0.03, 0.07, 0.03), steel, x + Math.cos(a) * (r + 0.03), baseY + h - 0.03, z + Math.sin(a) * (r + 0.03));
    }
    return fell;
  }

  if (kind === 'a') {
    drum('Trommel', 0, 0, 0.46, 0.62, 501, 0.09);
  } else {
    drum('Trommel_gross', -0.18, 0.05, 0.33, 0.52, 733, 0.09);
    drum('Trommel_klein', 0.42, -0.05, 0.26, 0.44, 887, 0.09);
  }

  g.userData.pulse = [{ mat: lime, base: 0.8, amp: 0.3, speed: 1.3, phase: kind === 'a' ? 0.3 : 1.9 }];
  return g;
}
window.PULSADER_ASSETS.resonanztrommel = createResonanceDrum;
})();

// ---- messpflock.js (createSurveyStake) ----
(function () {
'use strict';
const THREE = window.THREE;
function createSurveyStake(variant = 'a') {
  const kind = variant === 'b' ? 'b' : 'a';
  const g = new THREE.Group();
  g.name = `Pulsader_Messpflock_${kind}`;

  const graphite = new THREE.MeshStandardMaterial({ color: 0x2e2f37, roughness: 0.66, metalness: 0.4 });
  graphite.name = 'Messpflock_Graphit';
  const dark = new THREE.MeshStandardMaterial({ color: 0x17171d, roughness: 0.84, metalness: 0.2, flatShading: true });
  dark.name = 'Messpflock_Schiefer';
  const lime = new THREE.MeshStandardMaterial({
    color: 0xd0f854, emissive: 0xc4ff32, emissiveIntensity: 0.95, roughness: 0.32,
  });
  lime.name = 'Messpflock_Limette';
  const blackberry = new THREE.MeshStandardMaterial({ color: 0x4a2940, roughness: 0.64, metalness: 0.2 });
  blackberry.name = 'Messpflock_Brombeer';

  function add(name, geo, mat, x, y, z, parent) {
    const mesh = new THREE.Mesh(geo, mat);
    mesh.name = name;
    mesh.position.set(x, y, z);
    mesh.castShadow = mat !== lime;
    mesh.receiveShadow = true;
    (parent || g).add(mesh);
    return mesh;
  }

  function stake(name, x, z, h, tiltX, tiltZ, yaw) {
    const pivot = new THREE.Group();
    pivot.name = name;
    pivot.position.set(x, 0, z);
    pivot.rotation.set(tiltX, yaw, tiltZ);
    g.add(pivot);
    add(name + '_Stab', new THREE.CylinderGeometry(0.02, 0.028, h, 6), graphite, 0, h / 2, 0, pivot);
    add(name + '_Kappe', new THREE.CylinderGeometry(0.046, 0.042, 0.11, 8), lime, 0, h + 0.03, 0, pivot).castShadow = false;
    add(name + '_Kappenhals', new THREE.CylinderGeometry(0.036, 0.036, 0.045, 8), blackberry, 0, h - 0.045, 0, pivot);
    // Wimpel: dunkle Platte mit Limettenstreifen.
    const flag = new THREE.Group();
    flag.name = name + '_Wimpel';
    flag.position.set(0.0, h - 0.16, 0);
    pivot.add(flag);
    add(name + '_Wimpelplatte', new THREE.BoxGeometry(0.17, 0.11, 0.016), dark, 0.085, 0, 0, flag);
    add(name + '_Wimpelstreifen', new THREE.BoxGeometry(0.15, 0.028, 0.02), lime, 0.08, 0.0, 0, flag).castShadow = false;
    return pivot;
  }

  if (kind === 'a') {
    stake('Pflock_1', 0.0, 0.0, 0.92, 0.03, -0.04, 0.2);
    stake('Pflock_2', -0.34, 0.18, 0.70, -0.05, -0.12, 0.9);
    stake('Pflock_3', 0.30, 0.24, 0.60, 0.08, 0.14, -0.4);
  } else {
    stake('Pflock_1', -0.66, 0.02, 0.82, 0.02, 0.05, 0.1);
    stake('Pflock_2', -0.22, -0.06, 0.64, -0.03, 0.1, 0.5);
    stake('Pflock_3', 0.22, 0.05, 0.94, 0.04, -0.06, -0.2);
    stake('Pflock_4', 0.66, -0.02, 0.72, -0.02, -0.1, 0.7);
  }
  // Kleine Schiefersteine am Fuß.
  const s1 = add('Stein_1', new THREE.DodecahedronGeometry(0.09, 0), slateMat(), kind === 'a' ? 0.12 : -0.44, 0.035, kind === 'a' ? 0.12 : -0.12);
  s1.scale.set(1.2, 0.55, 1.0);
  function slateMat() { const m = new THREE.MeshStandardMaterial({ color: 0x23242b, roughness: 0.88, metalness: 0.1, flatShading: true }); m.name = 'Messpflock_Fussstein'; return m; }
  const s2 = add('Stein_2', new THREE.DodecahedronGeometry(0.07, 0), s1.material, kind === 'a' ? -0.14 : 0.40, 0.028, kind === 'a' ? -0.02 : 0.16);
  s2.scale.set(1.1, 0.5, 1.1);

  g.userData.pulse = [{ mat: lime, base: 0.95, amp: 0.3, speed: 2.2, phase: kind === 'a' ? 0.1 : 1.2 }];
  return g;
}
window.PULSADER_ASSETS.messpflock = createSurveyStake;
})();

// ---- felszapfen.js (createRockSpikes) ----
(function () {
'use strict';
const THREE = window.THREE;
function createRockSpikes(variant = 'a') {
  const kind = variant === 'b' ? 'b' : 'a';
  const g = new THREE.Group();
  g.name = `Pulsader_Felszapfen_${kind}`;

  const graphite = new THREE.MeshStandardMaterial({ color: 0x33343d, roughness: 0.82, metalness: 0.14, flatShading: true });
  graphite.name = 'Felszapfen_Graphit';
  const slate = new THREE.MeshStandardMaterial({ color: 0x22232a, roughness: 0.88, metalness: 0.12, flatShading: true });
  slate.name = 'Felszapfen_Schiefer';
  const dark = new THREE.MeshStandardMaterial({ color: 0x14151a, roughness: 0.9, metalness: 0.1, flatShading: true });
  dark.name = 'Felszapfen_Dunkel';
  const seam = new THREE.MeshStandardMaterial({
    color: 0x9bd233, emissive: 0xb6ff2c, emissiveIntensity: 0.8, roughness: 0.42,
  });
  seam.name = 'Felszapfen_Limettader';

  function add(name, geo, mat, x, y, z, parent) {
    const mesh = new THREE.Mesh(geo, mat);
    mesh.name = name;
    mesh.position.set(x, y, z);
    mesh.castShadow = mat !== seam;
    mesh.receiveShadow = true;
    (parent || g).add(mesh);
    return mesh;
  }

  // Fußschutt als Sockel.
  const base = add('Schuttkegel', new THREE.IcosahedronGeometry(0.62, 0), slate, 0, 0.08, 0);
  base.scale.set(1.15, 0.42, 1.0);
  base.rotation.y = 0.6;

  function spike(name, x, z, r, h, ry, tiltX, tiltZ, mat) {
    const m = add(name, new THREE.ConeGeometry(r, h, 5), mat, x, h * 0.46, z);
    m.rotation.set(tiltX, ry, tiltZ);
    return m;
  }

  if (kind === 'a') {
    spike('Zapfen_1', 0.0, 0.0, 0.40, 2.35, 0.3, 0.04, -0.03, graphite);
    spike('Zapfen_2', 0.44, 0.16, 0.28, 1.5, 1.1, -0.08, 0.1, slate);
    spike('Zapfen_3', -0.4, -0.18, 0.25, 1.15, 2.0, 0.1, -0.12, dark);
    spike('Zapfen_4', 0.04, -0.42, 0.19, 0.8, 0.8, 0.14, 0.05, slate);
  } else {
    spike('Zapfen_1', -0.1, 0.02, 0.42, 2.5, 0.5, 0.03, 0.03, graphite);
    spike('Zapfen_2', 0.42, -0.06, 0.30, 1.7, 1.3, 0.05, 0.09, slate);
    spike('Zapfen_3', -0.52, 0.14, 0.27, 1.4, 2.2, -0.07, -0.1, dark);
    spike('Zapfen_4', 0.2, 0.40, 0.22, 1.0, 0.9, -0.12, 0.04, slate);
    spike('Zapfen_5', -0.3, -0.40, 0.2, 0.9, 0.2, 0.12, -0.06, dark);
    spike('Zapfen_6', 0.7, 0.32, 0.17, 0.7, 1.8, -0.1, 0.14, graphite);
  }
  // Glimmende Ader als Ring um den Hauptzapfen.
  const band = add('Ader', new THREE.CylinderGeometry(0.155, 0.175, 0.07, 5), seam, kind === 'a' ? -0.012 : -0.09, 1.0, kind === 'a' ? -0.012 : -0.015);
  band.rotation.y = 0.3;

  g.userData.pulse = [{ mat: seam, base: 0.8, amp: 0.26, speed: 1.1, phase: kind === 'a' ? 0.6 : 1.5 }];
  return g;
}
window.PULSADER_ASSETS.felszapfen = createRockSpikes;
})();

// ---- leuchtmoos.js (createGlowMoss) ----
(function () {
'use strict';
const THREE = window.THREE;
function rng(seed) {
  let s = seed >>> 0;
  return () => {
    s = (Math.imul(s, 1664525) + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

function createGlowMoss(variant = 'a') {
  const kind = variant === 'b' ? 'b' : 'a';
  const g = new THREE.Group();
  g.name = `Pulsader_Leuchtmoos_${kind}`;

  const lime = new THREE.MeshStandardMaterial({
    color: 0x6d9a2a, emissive: 0x99e028, emissiveIntensity: 0.5, roughness: 0.95, side: THREE.DoubleSide,
  });
  lime.name = 'Leuchtmoos_Limette';
  const teal = new THREE.MeshStandardMaterial({
    color: 0x25564d, emissive: 0x2ba98a, emissiveIntensity: 0.32, roughness: 0.92, side: THREE.DoubleSide,
  });
  teal.name = 'Leuchtmoos_Tuerkis';

  const geo = new THREE.CircleGeometry(0.17, 7);
  geo.rotateX(-Math.PI / 2);

  const counts = [16, 12];
  const mats = [lime, teal];
  const rand = rng(kind === 'a' ? 5519 : 8803);
  const spread = kind === 'a' ? 0.42 : 0.62;
  const clusters = [[0.55, -0.5], [-0.7, 0.3], [0.05, 0.85]];

  const dummy = new THREE.Object3D();
  for (let m = 0; m < 2; m++) {
    const inst = new THREE.InstancedMesh(geo, mats[m], counts[m]);
    inst.name = m === 0 ? 'Leuchtmoos_Flecken' : 'Moos_Flecken';
    inst.castShadow = false;
    inst.receiveShadow = true;
    for (let i = 0; i < counts[m]; i++) {
      const c = clusters[(i + (m ? 1 : 0)) % clusters.length];
      const a = rand() * Math.PI * 2;
      const r = Math.sqrt(rand()) * spread * 1.5;
      const sc = 0.45 + rand() * (kind === 'a' ? 1.05 : 1.35);
      dummy.position.set(c[0] + Math.cos(a) * r, 0.013 + rand() * 0.006, c[1] + Math.sin(a) * r);
      dummy.rotation.set(0, rand() * Math.PI * 2, 0);
      dummy.scale.set(sc * (0.8 + rand() * 0.5), 1, sc * (0.8 + rand() * 0.5));
      dummy.updateMatrix();
      inst.setMatrixAt(i, dummy.matrix);
    }
    inst.instanceMatrix.needsUpdate = true;
    inst.computeBoundingSphere();
    g.add(inst);
  }

  g.userData.pulse = [
    { mat: lime, base: 0.5, amp: 0.16, speed: 1.1, phase: 0.4 },
    { mat: teal, base: 0.32, amp: 0.1, speed: 0.9, phase: 1.8 },
  ];
  return g;
}
window.PULSADER_ASSETS.leuchtmoos = createGlowMoss;
})();

// ---- geroellhaufen.js (createRubbleField) ----
(function () {
'use strict';
const THREE = window.THREE;
function rng(seed) {
  let s = seed >>> 0;
  return () => {
    s = (Math.imul(s, 1664525) + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

function createRubbleField(variant = 'a') {
  const kind = variant === 'b' ? 'b' : 'a';
  const g = new THREE.Group();
  g.name = `Pulsader_Geroellhaufen_${kind}`;

  const stone = new THREE.MeshStandardMaterial({ color: 0x383943, roughness: 0.88, metalness: 0.12, flatShading: true });
  stone.name = 'Geroell_Schiefer';
  const dark = new THREE.MeshStandardMaterial({ color: 0x1f2027, roughness: 0.92, metalness: 0.1, flatShading: true });
  dark.name = 'Geroell_Schieferdunkel';

  const geo = new THREE.IcosahedronGeometry(0.12, 0);
  const counts = [16, 12];
  const mats = [stone, dark];
  const rand = rng(kind === 'a' ? 3089 : 6617);
  const spread = kind === 'a' ? 0.4 : 0.6;
  const scaleUp = kind === 'a' ? 1.0 : 1.3;
  const clusters = [[0.6, -0.55], [-0.75, 0.35], [0.05, 0.95]];

  const dummy = new THREE.Object3D();
  for (let m = 0; m < 2; m++) {
    const inst = new THREE.InstancedMesh(geo, mats[m], counts[m]);
    inst.name = m === 0 ? 'Schieferbrocken' : 'Schieferdunkel';
    inst.castShadow = false;
    inst.receiveShadow = true;
    for (let i = 0; i < counts[m]; i++) {
      const c = clusters[(i + (m ? 2 : 0)) % clusters.length];
      const a = rand() * Math.PI * 2;
      const r = Math.sqrt(rand()) * spread * 1.6;
      const sc = (0.4 + rand() * 1.05) * scaleUp;
      dummy.position.set(c[0] + Math.cos(a) * r, 0.03 + sc * 0.045, c[1] + Math.sin(a) * r);
      dummy.rotation.set(rand() * 2.2, rand() * Math.PI * 2, rand() * 2.2);
      dummy.scale.set(sc, sc * (0.5 + rand() * 0.3), sc * (0.75 + rand() * 0.4));
      dummy.updateMatrix();
      inst.setMatrixAt(i, dummy.matrix);
    }
    inst.instanceMatrix.needsUpdate = true;
    inst.computeBoundingSphere();
    g.add(inst);
  }

  return g;
}
window.PULSADER_ASSETS.geroellhaufen = createRubbleField;
})();

// ---- leitader.js (createGuideVein) ----
(function () {
'use strict';
const THREE = window.THREE;
function createGuideVein(variant = 'a') {
  const kind = variant === 'b' ? 'b' : 'a';
  const g = new THREE.Group();
  g.name = `Pulsader_Leitader_${kind}`;

  const channel = new THREE.MeshStandardMaterial({ color: 0x121218, roughness: 0.9, metalness: 0.1 });
  channel.name = 'Leitader_Kanal';
  const glow = new THREE.MeshStandardMaterial({
    color: 0xa8dc36, emissive: 0xc0ff2e, emissiveIntensity: 0.8, roughness: 0.4, metalness: 0.05,
  });
  glow.name = 'Leitader_Limette';
  const node = new THREE.MeshStandardMaterial({
    color: 0xd6ff5a, emissive: 0xd2ff40, emissiveIntensity: 1.1, roughness: 0.32,
  });
  node.name = 'Leitader_Knoten';

  function add(name, geo, mat, x, y, z, parent) {
    const mesh = new THREE.Mesh(geo, mat);
    mesh.name = name;
    mesh.position.set(x, y, z);
    mesh.castShadow = false;
    mesh.receiveShadow = true;
    (parent || g).add(mesh);
    return mesh;
  }

  // Schieferkanal (Bodenplatte).
  add('Kanal', new THREE.BoxGeometry(3.7, 0.012, 0.26), channel, 0, 0.006, 0);
  // Randstege aus dunklem Metall.
  for (const s of [-1, 1]) add('Kanalrand_' + s, new THREE.BoxGeometry(3.72, 0.022, 0.03), channel, 0, 0.011, s * 0.145);

  function segment(name, x, len, w, z, ry, mat, parent) {
    const m = add(name, new THREE.BoxGeometry(len, 0.026, w || 0.075), mat || glow, x, 0.022, z || 0, parent);
    if (ry) m.rotation.y = ry;
    return m;
  }
  function diamond(name, x, z, s, ry, parent) {
    const m = add(name, new THREE.OctahedronGeometry(0.085), node, x, 0.026, z, parent);
    m.scale.set(s * 1.5, 0.22, s * 0.85);
    if (ry) m.rotation.y = ry;
    return m;
  }

  if (kind === 'a') {
    // Gerade Leiter: drei Segmente mit Fugen, ein Knoten.
    segment('Segment_1', -1.42, 0.78, 0.075);
    segment('Segment_2', -0.42, 1.02, 0.075);
    diamond('Knoten_1', 0.28, 0, 0.8);
    segment('Segment_3', 0.98, 0.82, 0.075);
    segment('Segment_4', 1.62, 0.30, 0.05);
  } else {
    // Gegabelt: Hauptlinie nach +x, Seitenast nach +x/+z.
    segment('Segment_1', -1.46, 0.62, 0.075);
    segment('Segment_2', -0.66, 0.82, 0.075);
    diamond('Knoten_1', 0.0, 0.0, 0.95);
    segment('Segment_3', 0.66, 0.62, 0.075);
    segment('Segment_4', 1.46, 0.44, 0.06);
    // Seitenast (Richtung +x,+z unter 40°).
    const ang = -0.7;
    const branch = new THREE.Group();
    branch.name = 'Seitenast';
    branch.position.set(0.02, 0, 0.0);
    branch.rotation.y = ang;
    g.add(branch);
    add('Ast_Kanal', new THREE.BoxGeometry(1.5, 0.012, 0.22), channel, 0.78, 0.006, 0, branch);
    segment('Ast_Segment_1', 0.46, 0.66, 0.07, 0, 0, glow, branch);
    segment('Ast_Segment_2', 1.16, 0.48, 0.06, 0, 0, glow, branch);
    diamond('Ast_Knoten', 1.48, 0, 0.62, 0, branch);
  }

  g.userData.pulse = [
    { mat: glow, base: 0.8, amp: 0.28, speed: 2.0, phase: 0 },
    { mat: node, base: 1.1, amp: 0.4, speed: 2.0, phase: 1.0 },
  ];
  return g;
}
window.PULSADER_ASSETS.leitader = createGuideVein;
})();

// ---- fernkamm.js (createFarRidge) ----
(function () {
'use strict';
const THREE = window.THREE;
function createFarRidge(variant = 'a') {
  const kind = variant === 'b' ? 'b' : 'a';
  const g = new THREE.Group();
  g.name = `Pulsader_Fernkamm_${kind}`;

  const rock = new THREE.MeshStandardMaterial({ color: 0x1b2036, roughness: 0.95, metalness: 0.05, flatShading: true });
  rock.name = 'Fernkamm_Indigo';
  const rockFar = new THREE.MeshStandardMaterial({ color: 0x252b48, roughness: 0.95, metalness: 0.05, flatShading: true });
  rockFar.name = 'Fernkamm_Indigohell';
  const seam = new THREE.MeshStandardMaterial({
    color: 0x8fc22e, emissive: 0xa8e82a, emissiveIntensity: 0.55, roughness: 0.5,
  });
  seam.name = 'Fernkamm_Limettader';

  function add(name, geo, mat, x, y, z, parent) {
    const mesh = new THREE.Mesh(geo, mat);
    mesh.name = name;
    mesh.position.set(x, y, z);
    mesh.castShadow = false;
    mesh.receiveShadow = false;
    (parent || g).add(mesh);
    return mesh;
  }

  // [x, Höhe, Radius, Drehung, Tiefe(z-Skalierung), Material, Breite(x-Skalierung)]
  const peaks = kind === 'a'
    ? [
        [-26, 26, 15, 0.4, 0.75, 1.0, rock],
        [-8, 42, 18, 1.1, 0.8, 0.9, rockFar],
        [9, 34, 15, 0.2, 0.7, 1.05, rock],
        [24, 24, 14, 0.9, 0.8, 0.95, rockFar],
        [40, 18, 12, 0.5, 0.7, 1.0, rock],
        [-40, 17, 12, 1.4, 0.75, 1.0, rockFar],
      ]
    : [
        [-44, 15, 15, 0.3, 0.7, 1.05, rock],
        [-26, 22, 16, 1.0, 0.68, 1.0, rockFar],
        [-8, 20, 15, 0.5, 0.7, 1.1, rock],
        [10, 26, 17, 0.2, 0.72, 0.95, rockFar],
        [28, 19, 15, 1.2, 0.68, 1.05, rock],
        [46, 16, 14, 0.7, 0.7, 1.0, rockFar],
        [62, 13, 13, 0.4, 0.7, 1.0, rock],
      ];
  for (let i = 0; i < peaks.length; i++) {
    const [x, h, r, ry, depth, width, mat] = peaks[i];
    const m = add('Gipfel_' + i, new THREE.ConeGeometry(r, h, 5), mat, x, h * 0.42, -Math.abs(x) * 0.08);
    m.rotation.y = ry;
    m.scale.set(width, 1, depth);
  }
  // Glimmende Ader in der Stirnflanke des Hauptgipfels.
  const main = kind === 'a' ? peaks[1] : peaks[3];
  const fissure = add('Ader_gross', new THREE.BoxGeometry(0.7, main[1] * 0.42, 0.5), seam, main[0] + 1.2, main[1] * 0.34, main[2] * 0.30);
  fissure.rotation.z = 0.18;
  const fissure2 = add('Ader_klein', new THREE.BoxGeometry(0.45, main[1] * 0.22, 0.4), seam, main[0] - 3.4, main[1] * 0.24, main[2] * 0.42);
  fissure2.rotation.z = -0.22;

  g.userData.pulse = [{ mat: seam, base: 0.55, amp: 0.22, speed: 0.8, phase: 0.7 }];
  return g;
}
window.PULSADER_ASSETS.fernkamm = createFarRidge;
})();

window.PULSADER_READY = true;
try { window.dispatchEvent(new Event('pulsader-assets-ready')); } catch (_) {}
})(window);
