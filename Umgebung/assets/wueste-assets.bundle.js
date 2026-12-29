// AUTO-GENERIERT von Umgebung/assets/build-assets.mjs – nicht von Hand ändern.
// Klassisches Skript (kein ES-Modul): läuft unter http:// und file:///.
// Quelle: Models/js/wueste/*.js (dort bleibt die Modul-Fassung bestehen).
(function (window) {
'use strict';
if (!window.THREE) { console.error('[Assets] THREE fehlt – three.min.js muss vorher geladen sein.'); return; }
window.WUESTE_ASSETS = {};
// ---- ground-tile.js (createDesertGroundTile) ----
(function () {
'use strict';
const THREE = window.THREE;
// Fügt indizierte Teil-Geometrien zu einer BufferGeometry zusammen (nur
// position/normal/uv – die Bodenkachel braucht nichts anderes).
function mergeParts(parts) {
  let vertexCount = 0;
  let indexCount = 0;
  for (const g of parts) {
    vertexCount += g.attributes.position.count;
    indexCount += g.index.count;
  }
  const positions = new Float32Array(vertexCount * 3);
  const normals = new Float32Array(vertexCount * 3);
  const uvs = new Float32Array(vertexCount * 2);
  const indices = new Uint16Array(indexCount);
  let vo = 0;
  let io = 0;
  for (const g of parts) {
    const p = g.attributes.position;
    const n = g.attributes.normal;
    const u = g.attributes.uv;
    positions.set(p.array, vo * 3);
    normals.set(n.array, vo * 3);
    if (u) uvs.set(u.array, vo * 2);
    const idx = g.index;
    for (let i = 0; i < idx.count; i++) indices[io + i] = idx.getX(i) + vo;
    vo += p.count;
    io += idx.count;
    g.dispose();
  }
  const out = new THREE.BufferGeometry();
  out.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  out.setAttribute('normal', new THREE.BufferAttribute(normals, 3));
  out.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
  out.setIndex(new THREE.BufferAttribute(indices, 1));
  return out;
}

/**
 * Erstellt eine modulare Wüstenboden-Kachel.
 *
 * X/Z: jeweils -2 bis +2 m
 * Y:   -0,1875 bis 0 m
 *
 * Aufbau: Oberseite mit 24 × 24 Feldern (trägt die Windrippel als Vertexfarben,
 * identisch zur früheren Box), Seiten als einstufiger Rand (Kante der Karte),
 * Unterseite als ein Quad. Die frühere BoxGeometry(4, 0.1875, 4, 24, 3, 24)
 * erzeugte 2880 Dreiecke je Kachel, davon 1728 für unsichtbare Unterseite und
 * zu fein geteilte Seitenwände; sichtbar sind nur 1346.
 *
 * @returns {import('three').Mesh}
 */
function createDesertGroundTile() {
  const size = 4;
  const halfSize = size / 2;
  const depth = 0.1875;
  const segments = 24;
  const tau = 2 * Math.PI;

  const geometry = mergeParts([
    // Oberseite (+Y) auf y = 0
    new THREE.PlaneGeometry(size, size, segments, segments).rotateX(-Math.PI / 2),
    // Unterseite (-Y) auf y = -depth
    new THREE.PlaneGeometry(size, size, 1, 1).rotateX(Math.PI / 2).translate(0, -depth, 0),
    // Seitenrand (+Z, -Z, +X, -X)
    new THREE.PlaneGeometry(size, depth, segments, 1).translate(0, -depth / 2, halfSize),
    new THREE.PlaneGeometry(size, depth, segments, 1).rotateY(Math.PI).translate(0, -depth / 2, -halfSize),
    new THREE.PlaneGeometry(size, depth, segments, 1).rotateY(Math.PI / 2).translate(halfSize, -depth / 2, 0),
    new THREE.PlaneGeometry(size, depth, segments, 1).rotateY(-Math.PI / 2).translate(-halfSize, -depth / 2, 0),
  ]);

  const positions = geometry.getAttribute('position');
  const normals = geometry.getAttribute('normal');
  const colors = new Float32Array(positions.count * 3);

  const sand = new THREE.Color(0xc6a171);
  const crest = new THREE.Color(0xd9b886);
  const grit = new THREE.Color(0x927354);
  const sediment = new THREE.Color(0x79604c);
  const compactedSand = new THREE.Color(0xb08c62);
  const shade = new THREE.Color();

  for (let i = 0; i < positions.count; i++) {
    const normalY = normals.getY(i);

    if (normalY > 0.5) {
      // Beide gegenüberliegenden Ränder erhalten dieselben Phasen.
      let u = (positions.getX(i) + halfSize) / size;
      let v = (positions.getZ(i) + halfSize) / size;
      u -= Math.floor(u);
      v -= Math.floor(v);

      // Windrippel als weiche Farbbänder, nicht als Höhenversatz.
      const ripplePhase = tau * (u + 4 * v)
        + 0.9 * Math.sin(tau * (2 * u - v));
      const ripple = 0.5 + 0.5 * Math.sin(ripplePhase);

      // Unregelmäßige dunkle Einschlüsse im verdichteten Sand.
      const grainField = 0.5
        + 0.25 * Math.sin(tau * (7 * u + 3 * v))
        + 0.25 * Math.sin(tau * (4 * u - 5 * v));
      const grain = THREE.MathUtils.smoothstep(grainField, 0.53, 0.94);

      shade.copy(sand)
        .lerp(crest, 0.46 * THREE.MathUtils.smoothstep(ripple, 0.45, 1))
        .lerp(grit, 0.28 * grain);
    } else if (normalY < -0.5) {
      shade.copy(sediment);
    } else {
      const height = (positions.getY(i) + depth) / depth;
      const layer = THREE.MathUtils.smoothstep(height, 0.28, 0.92);
      shade.copy(sediment).lerp(compactedSand, layer);
    }

    colors[3 * i] = shade.r;
    colors[3 * i + 1] = shade.g;
    colors[3 * i + 2] = shade.b;
  }

  geometry.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  geometry.computeBoundingBox();
  geometry.computeBoundingSphere();

  const material = new THREE.MeshStandardMaterial({
    vertexColors: true,
    roughness: 0.96,
    metalness: 0,
  });

  const tile = new THREE.Mesh(geometry, material);
  tile.name = 'DesertWasteland_GroundTile_4x4';
  tile.receiveShadow = true;

  return tile;
}
window.WUESTE_ASSETS.groundTile = createDesertGroundTile;
})();

// ---- sand-drift.js (createSandDrift) ----
(function () {
'use strict';
const THREE = window.THREE;
function createSandDrift(variant = 'a') {
  const key = String(variant);
  const group = new THREE.Group();
  group.name = `SandDrift_${key}`;

  // Der Variantenname bestimmt Form und Körnung reproduzierbar.
  let state = 2166136261;
  for (let i = 0; i < key.length; i++) {
    state = Math.imul(state ^ key.charCodeAt(i), 16777619);
  }
  state = (state >>> 0) || 1;

  function random() {
    state ^= state << 13;
    state ^= state >>> 17;
    state ^= state << 5;
    return (state >>> 0) / 4294967296;
  }

  const bend = 0.28 + 0.12 * random();
  const lean = (random() - 0.5) * 0.32;
  const crestShift = 0.27 + 0.12 * random();
  const rippleOffset = 2 * Math.PI * random();
  const sand = new THREE.Color('#C6A171');
  const crest = new THREE.Color('#D9B886');

  // 16 Ringe × 48 Segmente = 1584 Dreiecke (vorher 48 × 112 = 10640): Die
  // Sandwehe ist eine weiche Mulde; 48 Segmente am Umfang (Sehnenfehler < 5 mm)
  // und 16 Ringe tragen Form, Windrippen-Farbton und BumpMap sichtbar gleich.
  const rings = 16;
  const segments = 48;
  const samples = [];
  let minX = Infinity;
  let maxX = -Infinity;
  let minZ = Infinity;
  let maxZ = -Infinity;
  let maxY = 0;

  function sample(u, v, isRim = false) {
    // Aus der Kreisscheibe wird ein gebogener, seitlich auslaufender Umriss.
    const x = u * (1 - 0.12 * v) + 0.07 * v * v;
    const z = v + bend * (u * u - 0.3) + lean * u;
    const halfWidth = Math.sqrt(Math.max(0, 1 - u * u));
    const t = halfWidth > 1e-8 ? v / halfWidth : 0;

    // Der Kamm liegt in Richtung +Z: langer Luvhang, kurzer Leehang.
    const ridge = crestShift - 0.12 * u * u + 0.42 * lean * u;
    const climb = t < ridge
      ? (t + 1) / (ridge + 1)
      : (1 - t) / (1 - ridge);
    const profile = Math.sin(Math.PI * 0.5 * THREE.MathUtils.clamp(climb, 0, 1));
    // Weicherer Hang (Exponenten gesenkt): der Rand läuft flacher aus statt als
    // flach abgeschnittener Pfannkuchen mit hartem Silhouettenkanten (Dez 2026).
    const taper = halfWidth ** 2.5;

    const phase = 2 * Math.PI * (
      5.8 * v + 0.65 * u * u + 0.13 * Math.sin(4 * u) + lean * u
    ) + rippleOffset;
    const ripple = Math.sin(phase) + 0.22 * Math.sin(2 * phase + 0.7);
    const windward = 1 - THREE.MathUtils.smoothstep(t, ridge - 0.08, ridge + 0.13);
    // Randring sinkt leicht unter Bodenniveau (−0,045): die Wehe verschwindet
    // dann sanft in derebene statt mit harter Schnittkante abzuschließen.
    const y = isRim ? -0.045 : taper * profile ** 1.4 * (1 + 0.019 * windward * ripple);

    const crestBlend = isRim
      ? 0
      : Math.exp(-((t - ridge) ** 2) / (0.21 ** 2)) * taper ** 0.45;
    const rippleShade = 1 - 0.025 * windward * profile * (1 - Math.sin(phase));
    samples.push({ x, y, z, crestBlend, rippleShade });

    minX = Math.min(minX, x);
    maxX = Math.max(maxX, x);
    minZ = Math.min(minZ, z);
    maxZ = Math.max(maxZ, z);
    maxY = Math.max(maxY, y);
  }

  sample(0, 0);
  for (let ring = 1; ring <= rings; ring++) {
    // Der Randring wird outward gescaled (1,16): breiter,Sockel, der in den
    // Boden übergeht — der Übergang bleibt weich, die Silhouette unstätischer.
    const r = ring === rings ? 1.16 : ring / rings;
    for (let j = 0; j < segments; j++) {
      const angle = 2 * Math.PI * j / segments;
      sample(r * Math.cos(angle), r * Math.sin(angle), ring === rings);
    }
  }

  const positions = [];
  const colors = [];
  const uvs = [];
  const indices = [];
  const tint = new THREE.Color();

  // X/Z auf die Sollmaße zentrieren, Y vom Boden bis zum höchsten Punkt.
  for (const s of samples) {
    const u = (s.x - minX) / (maxX - minX);
    const v = (s.z - minZ) / (maxZ - minZ);
    positions.push(4 * (u - 0.5), 0.6 * s.y / maxY, 3 * (v - 0.5));
    uvs.push(u, v);
    tint.copy(sand).lerp(crest, s.crestBlend).multiplyScalar(s.rippleShade);
    colors.push(tint.r, tint.g, tint.b);
  }

  // Die Dreiecke sind so gewunden, dass die Oberfläche nach oben zeigt.
  for (let j = 0; j < segments; j++) {
    const next = (j + 1) % segments;
    indices.push(0, 1 + next, 1 + j);
  }
  for (let ring = 1; ring < rings; ring++) {
    const inner = 1 + (ring - 1) * segments;
    const outer = inner + segments;
    for (let j = 0; j < segments; j++) {
      const next = (j + 1) % segments;
      indices.push(
        inner + j, outer + next, outer + j,
        inner + j, inner + next, outer + next,
      );
    }
  }

  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geometry.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  geometry.computeBoundingBox();
  geometry.computeBoundingSphere();

  // Feines Relief aus einer prozeduralen, kachelbaren Graustufentextur.
  const size = 64;
  const pixels = new Uint8Array(size * size * 4);
  for (let i = 0; i < pixels.length; i += 4) {
    const grain = Math.round(104 + 48 * random());
    pixels[i] = pixels[i + 1] = pixels[i + 2] = grain;
    pixels[i + 3] = 255;
  }

  const bumpMap = new THREE.DataTexture(pixels, size, size, THREE.RGBAFormat);
  bumpMap.wrapS = bumpMap.wrapT = THREE.RepeatWrapping;
  bumpMap.repeat.set(8, 6);
  bumpMap.magFilter = THREE.LinearFilter;
  bumpMap.minFilter = THREE.LinearMipmapLinearFilter;
  bumpMap.generateMipmaps = true;
  bumpMap.needsUpdate = true;

  const material = new THREE.MeshStandardMaterial({
    vertexColors: true,
    roughness: 0.96,
    metalness: 0,
    bumpMap,
    bumpScale: 0.004,
  });

  const mesh = new THREE.Mesh(geometry, material);
  mesh.name = 'SandDrift_Surface';
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  group.add(mesh);

  return group;
}
window.WUESTE_ASSETS.sandDrift = createSandDrift;
})();

// ---- rock-slab.js (createRockSlab) ----
(function () {
'use strict';
const THREE = window.THREE;
const { lerp, smoothstep } = THREE.MathUtils;

function seedFromString(text) {
  let seed = 2166136261;
  for (let i = 0; i < text.length; i++) {
    seed = Math.imul(seed ^ text.charCodeAt(i), 16777619);
  }
  return seed >>> 0;
}

function hashNoise(x, z, seed) {
  let h = Math.imul(x, 0x1f123bb5) ^ Math.imul(z, 0x5f356495) ^ seed;
  h = Math.imul(h ^ (h >>> 16), 0x45d9f3b);
  h = Math.imul(h ^ (h >>> 16), 0x45d9f3b);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}

function noise(x, z, seed) {
  const ix = Math.floor(x);
  const iz = Math.floor(z);
  const fx = x - ix;
  const fz = z - iz;
  const u = fx * fx * (3 - 2 * fx);
  const v = fz * fz * (3 - 2 * fz);

  return lerp(
    lerp(hashNoise(ix, iz, seed), hashNoise(ix + 1, iz, seed), u),
    lerp(hashNoise(ix, iz + 1, seed), hashNoise(ix + 1, iz + 1, seed), u),
    v,
  );
}

function makeSurfaceTextures(seed) {
  const size = 256;
  const tone = new Uint8Array(size * size * 4);
  const surface = new Uint8Array(tone.length);
  const byte = (value) => Math.round(255 * THREE.MathUtils.clamp(value, 0, 1));

  for (let z = 0; z < size; z++) {
    for (let x = 0; x < size; x++) {
      const u = (x + 0.5) / size;
      const v = (z + 0.5) / size;
      const mottling = noise(16 * u, 11 * v, seed ^ 0x174a);
      const scratches = noise(18 * u, 95 * (v + 0.22 * u), seed ^ 0x2b8d);
      const grain = hashNoise(x, z, seed ^ 0x3d91);
      const pits = smoothstep(noise(90 * u, 62 * v, seed ^ 0x496f), 0.72, 0.95);

      const i = (z * size + x) * 4;
      const shade = byte(0.76 + 0.19 * mottling + 0.07 * grain - 0.12 * pits);
      tone[i] = tone[i + 1] = tone[i + 2] = shade;
      tone[i + 3] = 255;

      // Three.js liest die Bump-Map aus Rot und die Roughness-Map aus Grün.
      surface[i] = byte(0.51 + 0.18 * scratches + 0.07 * grain - 0.20 * pits);
      surface[i + 1] = byte(0.79 + 0.12 * mottling + 0.07 * pits);
      surface[i + 3] = 255;
    }
  }

  function texture(data, name) {
    // Lineare Daten: Die eigentlichen Palettenfarben kommen aus den Vertex-Farben.
    const tex = new THREE.DataTexture(data, size, size, THREE.RGBAFormat);
    tex.name = name;
    tex.magFilter = THREE.LinearFilter;
    tex.minFilter = THREE.LinearMipmapLinearFilter;
    tex.generateMipmaps = true;
    tex.needsUpdate = true;
    return tex;
  }

  return {
    map: texture(tone, 'RockSlab_Tone'),
    detail: texture(surface, 'RockSlab_BumpR_RoughnessG'),
  };
}

/**
 * Abgeschliffene Felsplatte, um X/Z zentriert, Unterseite bei y = 0.
 * @param {string} variant
 * @returns {THREE.Group}
 */
function createRockSlab(variant = 'a') {
  const key = String(variant);
  const seed = seedFromString(key);
  const phase = 2 * Math.PI * hashNoise(0, 0, seed);
  // 48 statt 96 Umfangssegmente: Die Konturwellen (3/5/9 Zähler) bleiben mit
  // über 5 Stützpunkten je Welle erhalten, die Fläche bleibt glatt schattiert.
  const segments = 48;

  // Radiusfaktor, Höhe in Metern, Stärke der Höhenvariation.
  // Von der leicht gewölbten Oberseite über die Rundkante bis zur flachen Sohle.
  const profile = [
    [0.20, 0.394, 0.003],
    [0.43, 0.389, 0.006],
    [0.65, 0.379, 0.007],
    [0.82, 0.361, 0.009],
    [0.93, 0.326, 0.012],
    [0.98, 0.273, 0.014],
    [1.00, 0.219, 0.013],
    [0.998, 0.179, 0.011],
    [0.989, 0.140, 0.009],
    [0.975, 0.102, 0.007],
    [0.954, 0.065, 0.005],
    [0.924, 0.027, 0.003],
    [0.888, 0.000, 0.000],
    [0.790, 0.000, 0.000],
  ];

  const positions = [0, 0.4, 0];
  const indices = [];
  const rounded = (v) => Math.sign(v) * Math.pow(Math.abs(v), 0.70);

  for (const [radius, height, variation] of profile) {
    for (let i = 0; i < segments; i++) {
      const a = (2 * Math.PI * i) / segments;
      const edge = 1 + 0.045 * Math.sin(3 * a + phase)
        + 0.026 * Math.cos(5 * a - phase)
        + 0.014 * Math.sin(9 * a + 2 * phase);
      const wave = 0.65 * Math.sin(2 * a + phase)
        + 0.35 * Math.cos(5 * a - phase);

      positions.push(
        radius * edge * rounded(Math.cos(a)),
        height + variation * wave,
        radius * edge * rounded(Math.sin(a)),
      );
    }
  }

  const bottom = positions.length / 3;
  positions.push(0, 0, 0);

  for (let i = 0; i < segments; i++) {
    const next = (i + 1) % segments;
    indices.push(0, 1 + next, 1 + i);

    for (let ring = 0; ring < profile.length - 1; ring++) {
      const a = 1 + ring * segments + i;
      const b = 1 + ring * segments + next;
      indices.push(a, b, a + segments, b, b + segments, a + segments);
    }

    const last = 1 + (profile.length - 1) * segments;
    indices.push(last + i, last + next, bottom);
  }

  // Auch bei asymmetrischer Kontur bleibt die Außenbox 3 × 0,4 × 2 m.
  let minX = Infinity, maxX = -Infinity;
  let minZ = Infinity, maxZ = -Infinity;
  for (let i = 0; i < positions.length; i += 3) {
    minX = Math.min(minX, positions[i]);
    maxX = Math.max(maxX, positions[i]);
    minZ = Math.min(minZ, positions[i + 2]);
    maxZ = Math.max(maxZ, positions[i + 2]);
  }

  const uvs = [];
  for (let i = 0; i < positions.length; i += 3) {
    const u = (positions[i] - minX) / (maxX - minX);
    const v = (positions[i + 2] - minZ) / (maxZ - minZ);
    positions[i] = 3 * u - 1.5;
    positions[i + 2] = 2 * v - 1;
    uvs.push(u, v);
  }

  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  geometry.computeBoundingBox();
  geometry.computeBoundingSphere();

  const sand = new THREE.Color(0xc6a171);
  const sediment = new THREE.Color(0x79604c);
  const slate = new THREE.Color(0x4b5352);
  const shade = new THREE.Color();
  const normals = geometry.getAttribute('normal');
  const colors = new Float32Array(positions.length);

  for (let i = 0; i < normals.count; i++) {
    const x = positions[3 * i];
    const y = positions[3 * i + 1];
    const z = positions[3 * i + 2];
    const top = smoothstep(normals.getY(i), 0.12, 0.87);

    const drift = noise(1.8 * x + 4, 2.1 * z + 4, seed ^ 0x5213);
    const dust = smoothstep(drift, 0.38, 0.79);
    const layer = 0.5 + 0.5 * Math.sin(61 * y + 2.0 * drift + phase);
    const band = smoothstep(layer, 0.31, 0.90);

    shade.copy(slate)
      .lerp(sediment, lerp(0.24 + 0.66 * band, 0.22 + 0.37 * dust, top))
      .lerp(sand, dust * lerp(0.12, 0.62, top));

    colors[3 * i] = shade.r;
    colors[3 * i + 1] = shade.g;
    colors[3 * i + 2] = shade.b;
  }
  geometry.setAttribute('color', new THREE.BufferAttribute(colors, 3));

  const { map, detail } = makeSurfaceTextures(seed);
  const material = new THREE.MeshStandardMaterial({
    vertexColors: true,
    map,
    bumpMap: detail,
    bumpScale: 0.018,
    roughnessMap: detail,
    roughness: 1,
    metalness: 0,
  });

  const mesh = new THREE.Mesh(geometry, material);
  mesh.name = 'RockSlab_Surface';
  mesh.castShadow = true;
  mesh.receiveShadow = true;

  const group = new THREE.Group();
  group.name = `DesertWasteland_RockSlab_${key}`;
  group.add(mesh);
  return group;
}
window.WUESTE_ASSETS.rockSlab = createRockSlab;
})();

// ---- concrete-block.js (createConcreteBlock) ----
(function () {
'use strict';
const THREE = window.THREE;
const WIDTH = 2;
const HEIGHT = 0.9;
const DEPTH = 0.8;
const BEVEL = 0.028;

const CONCRETE = [151, 144, 131];
const SAND = [190, 163, 117];
const RUST = [139, 78, 47];
const YELLOW = [225, 181, 43];
const DARK = [91, 85, 75];

// Reihenfolge der Materialgruppen von THREE.BoxGeometry.
const FACE_SIZES = [
  [DEPTH, HEIGHT], [DEPTH, HEIGHT], // +X, -X
  [WIDTH, DEPTH], [WIDTH, DEPTH],   // +Y, -Y
  [WIDTH, HEIGHT], [WIDTH, HEIGHT], // +Z, -Z
];

function clamp01(value) {
  return Math.max(0, Math.min(1, value));
}

function smoothstep(min, max, value) {
  const t = clamp01((value - min) / (max - min));
  return t * t * (3 - 2 * t);
}

function hash2(x, y, seed) {
  let h = seed ^ Math.imul(x, 374761393) ^ Math.imul(y, 668265263);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}

function noise2(x, y, seed) {
  const ix = Math.floor(x);
  const iy = Math.floor(y);
  const fx = x - ix;
  const fy = y - iy;
  const u = fx * fx * (3 - 2 * fx);
  const v = fy * fy * (3 - 2 * fy);

  const a = hash2(ix, iy, seed);
  const b = hash2(ix + 1, iy, seed);
  const c = hash2(ix, iy + 1, seed);
  const d = hash2(ix + 1, iy + 1, seed);
  return THREE.MathUtils.lerp(
    THREE.MathUtils.lerp(a, b, u),
    THREE.MathUtils.lerp(c, d, u),
    v,
  );
}

function mixColor(color, tint, amount) {
  for (let i = 0; i < 3; i++) {
    color[i] += (tint[i] - color[i]) * amount;
  }
}

function makeTexture(data, width, height, format, colorSpace) {
  const texture = new THREE.DataTexture(data, width, height, format);
  texture.colorSpace = colorSpace;
  texture.generateMipmaps = true;
  texture.minFilter = THREE.LinearMipmapLinearFilter;
  texture.magFilter = THREE.LinearFilter;
  texture.needsUpdate = true;
  return texture;
}

function makeFaceMaterial(face, seed, paintedFace, name) {
  const [width, height] = FACE_SIZES[face];
  const cols = Math.ceil(width * 112);
  const rows = Math.ceil(height * 112);
  const pixels = new Uint8Array(cols * rows * 4);
  const relief = new Uint8Array(cols * rows);
  const wall = face !== 2 && face !== 3;
  const faceSeed = seed ^ Math.imul(face + 1, 2654435761);

  const rustX = width * (0.18 + 0.64 * hash2(1, 0, faceSeed));
  const rustTop = 0.58 + 0.26 * hash2(2, 0, faceSeed);
  const paintX = face === 4 ? width * 0.33 : width * 0.67;

  for (let row = 0; row < rows; row++) {
    const y = (row + 0.5) / rows * height;

    for (let col = 0; col < cols; col++) {
      const x = (col + 0.5) / cols * width;
      const index = row * cols + col;
      const cloud = noise2(x * 4, y * 4, faceSeed);
      const aggregate = noise2(x * 34, y * 34, faceSeed + 1);
      const grain = hash2(col, row, faceSeed + 2);
      const pits = smoothstep(0.68, 0.92, aggregate)
        * smoothstep(0.46, 0.9, grain);

      const shade = (cloud - 0.5) * 26
        + (aggregate - 0.5) * 17
        + (grain - 0.5) * 13
        - pits * 29;
      const color = CONCRETE.map((channel) => channel + shade);

      const sand = wall
        ? 1 - smoothstep(0.01, 0.25, y + (cloud - 0.5) * 0.14)
        : face === 2 ? cloud * 0.22 : 0.56;
      mixColor(color, SAND, sand * 0.67);

      if (wall) {
        const streakNoise = noise2(x * 39, y * 9, faceSeed + 3);
        const streakX = rustX + (cloud - 0.5) * 0.023;
        const streakWidth = 0.012 + 0.027 * smoothstep(0.17, rustTop, y);
        const streak = (1 - smoothstep(
          streakWidth * 0.3, streakWidth, Math.abs(x - streakX),
        )) * smoothstep(0.17, rustTop - 0.06, y)
           * (1 - smoothstep(rustTop, rustTop + 0.045, y));
        mixColor(color, RUST, streak * (0.32 + 0.52 * streakNoise));
      }

      if (face === paintedFace) {
        const distress = noise2(x * 55, y * 55, faceSeed + 4);
        const edgeWear = (distress - 0.5) * 0.035;
        const panel = (1 - smoothstep(0.31, 0.33, Math.abs(x - paintX) + edgeWear))
          * smoothstep(0.27, 0.29, y + edgeWear)
          * (1 - smoothstep(0.57, 0.59, y + edgeWear));
        const stripe = Math.floor((x + y * 0.85) / 0.115) % 2;
        const adhesion = smoothstep(0.15, 0.44, distress + (grain - 0.5) * 0.18);
        mixColor(color, stripe === 0 ? YELLOW : DARK, panel * adhesion * 0.88);
      }

      for (let channel = 0; channel < 3; channel++) {
        pixels[index * 4 + channel] = Math.round(
          Math.max(0, Math.min(255, color[channel])),
        );
      }
      pixels[index * 4 + 3] = 255;
      relief[index] = Math.round(255 * clamp01(
        0.52 + (aggregate - 0.5) * 0.31 + (grain - 0.5) * 0.12 - pits * 0.27,
      ));
    }
  }

  return new THREE.MeshStandardMaterial({
    name: `${name}.Face${face}`,
    map: makeTexture(pixels, cols, rows, THREE.RGBAFormat, THREE.SRGBColorSpace),
    bumpMap: makeTexture(relief, cols, rows, THREE.RedFormat, THREE.NoColorSpace),
    bumpScale: 0.022,
    roughness: 0.96,
    metalness: 0,
  });
}

// Legt die äußeren Gitterreihen an die Fase statt mitten auf die Fläche.
function bevelGrid(value, halfSize) {
  const step = Math.round(2 * value / halfSize);
  if (Math.abs(step) === 2) return Math.sign(step) * halfSize;
  return step * (halfSize - BEVEL);
}

function makeBlockGeometry() {
  const geometry = new THREE.BoxGeometry(WIDTH, HEIGHT, DEPTH, 4, 4, 4);
  const position = geometry.getAttribute('position');
  const normal = geometry.getAttribute('normal');
  const uv = geometry.getAttribute('uv');
  const hx = WIDTH / 2;
  const hy = HEIGHT / 2;
  const hz = DEPTH / 2;

  for (let i = 0; i < position.count; i++) {
    const uHalf = normal.getX(i) !== 0 ? hz : hx;
    const vHalf = normal.getY(i) !== 0 ? hz : hy;
    uv.setXY(
      i,
      0.5 + bevelGrid((uv.getX(i) * 2 - 1) * uHalf, uHalf) / (2 * uHalf),
      0.5 + bevelGrid((uv.getY(i) * 2 - 1) * vHalf, vHalf) / (2 * vHalf),
    );

    const x = bevelGrid(position.getX(i), hx);
    const y = bevelGrid(position.getY(i), hy);
    const z = bevelGrid(position.getZ(i), hz);

    // Projiziert die äußeren Gitterpunkte auf den abgerundeten Rand.
    const bx = THREE.MathUtils.clamp(x, -hx + BEVEL, hx - BEVEL);
    const by = THREE.MathUtils.clamp(y, -hy + BEVEL, hy - BEVEL);
    const bz = THREE.MathUtils.clamp(z, -hz + BEVEL, hz - BEVEL);
    const dx = x - bx;
    const dy = y - by;
    const dz = z - bz;
    const length = Math.hypot(dx, dy, dz);
    const nx = dx / length;
    const ny = dy / length;
    const nz = dz / length;

    position.setXYZ(i, bx + nx * BEVEL, by + ny * BEVEL + hy, bz + nz * BEVEL);
    normal.setXYZ(i, nx, ny, nz);
  }

  position.needsUpdate = true;
  normal.needsUpdate = true;
  uv.needsUpdate = true;
  geometry.computeBoundingBox();
  geometry.computeBoundingSphere();
  return geometry;
}

function createConcreteBlock(variant = 'a') {
  const label = String(variant);
  let seed = 2166136261;
  for (let i = 0; i < label.length; i++) {
    seed = Math.imul(seed ^ label.charCodeAt(i), 16777619);
  }

  const group = new THREE.Group();
  group.name = `ConcreteBlock_${label}`;

  const paintedFace = label === 'a' ? 4 : label === 'b' ? 5 : 4 + (seed & 1);
  const materials = FACE_SIZES.map((_, face) =>
    makeFaceMaterial(face, seed, paintedFace, group.name),
  );

  const mesh = new THREE.Mesh(makeBlockGeometry(), materials);
  mesh.name = 'ConcreteBody';
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  group.add(mesh);

  return group;
}
window.WUESTE_ASSETS.concreteBlock = createConcreteBlock;
})();

// ---- concrete-wall.js (createConcreteWall) ----
(function () {
'use strict';
const THREE = window.THREE;
function createConcreteWall(variant = 'a') {
  const id = String(variant);
  const wall = new THREE.Group();
  wall.name = `Desert Wasteland / Betonwand mit Stahlrippen / ${id}`;

  const ribXs = [-1.35, -0.45, 0.45, 1.35];

  // Varianten bleiben reproduzierbar, ohne Math.random() zu verändern.
  let seed = 2166136261;
  for (let i = 0; i < id.length; i++) {
    seed = Math.imul(seed ^ id.charCodeAt(i), 16777619);
  }
  let state = seed >>> 0 || 1;
  const random = () => {
    state ^= state << 13;
    state ^= state >>> 17;
    state ^= state << 5;
    return (state >>> 0) / 4294967296;
  };

  function makeTexture(width, height, paint) {
    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    paint(canvas.getContext('2d'), width, height);

    const texture = new THREE.CanvasTexture(canvas);
    texture.colorSpace = THREE.SRGBColorSpace;
    return texture;
  }

  function stipple(ctx, w, h, color, count, maxWidth, maxHeight) {
    ctx.fillStyle = color;
    for (let i = 0; i < count; i++) {
      ctx.fillRect(
        random() * w,
        random() * h,
        1 + random() * (maxWidth - 1),
        1 + random() * (maxHeight - 1),
      );
    }
  }

  const concreteMap = makeTexture(512, 336, (ctx, w, h) => {
    const base = ctx.createLinearGradient(0, 0, 0, h);
    base.addColorStop(0, '#9f9b8d');
    base.addColorStop(0.62, '#b4aa94');
    base.addColorStop(1, '#c5a678');
    ctx.fillStyle = base;
    ctx.fillRect(0, 0, w, h);

    for (let i = 0; i < 150; i++) {
      const x = random() * w;
      const y = random() * h;
      const r = 7 + random() * 32;
      const patch = ctx.createRadialGradient(x, y, 0, x, y, r);
      patch.addColorStop(0, i % 2 ? '#4c473229' : '#f2dbad36');
      patch.addColorStop(1, '#a4926d00');
      ctx.fillStyle = patch;
      ctx.fillRect(x - r, y - r, r * 2, r * 2);
    }

    stipple(ctx, w, h, '#49453930', 4700, 3, 2);
    stipple(ctx, w, h, '#f6e5c448', 3900, 2, 2);

    // Rostfahnen unter den oberen Befestigungspunkten.
    for (const ribX of ribXs) {
      for (const offset of [-0.089, 0.089]) {
        const x = ((ribX + offset + 2) / 4) * w;
        const y = (1 - 2.33 / 2.6) * h;
        const length = 22 + random() * 66;
        const rust = ctx.createLinearGradient(0, y, 0, y + length);
        rust.addColorStop(0, '#783b24a0');
        rust.addColorStop(0.28, '#96553658');
        rust.addColorStop(1, '#96553600');
        ctx.fillStyle = rust;
        ctx.beginPath();
        ctx.moveTo(x - 3, y);
        ctx.lineTo(x + 3, y);
        ctx.lineTo(x + 1 + random() * 3, y + length);
        ctx.lineTo(x - 1, y + length * 0.75);
        ctx.closePath();
        ctx.fill();
      }
    }

    // Feine, unregelmäßige Risse ohne Löcher in der Wandgeometrie.
    ctx.strokeStyle = '#504b408c';
    ctx.lineWidth = 0.85;
    for (let i = 0; i < 5; i++) {
      let x = 20 + random() * (w - 55);
      let y = 36 + random() * (h - 103);
      ctx.beginPath();
      ctx.moveTo(x, y);
      for (let j = 0; j < 6; j++) {
        x += (random() - 0.48) * 16;
        y += 3 + random() * 8;
        ctx.lineTo(x, y);
      }
      ctx.stroke();
    }
  });

  const steelMap = makeTexture(128, 256, (ctx, w, h) => {
    const base = ctx.createLinearGradient(0, 0, w, 0);
    base.addColorStop(0, '#343d43');
    base.addColorStop(0.46, '#515c62');
    base.addColorStop(1, '#323a40');
    ctx.fillStyle = base;
    ctx.fillRect(0, 0, w, h);

    stipple(ctx, w, h, '#1b202955', 1550, 3, 7);
    stipple(ctx, w, h, '#adb6b148', 540, 2, 6);
    stipple(ctx, w, h, '#7c432cab', 300, 5, 10);
    stipple(ctx, w, h, '#b4794966', 190, 3, 6);
  });

  const signalMap = makeTexture(64, 160, (ctx, w, h) => {
    ctx.fillStyle = '#dab535';
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = '#3c3d36';
    ctx.lineWidth = 15;

    for (let y = -w; y < h + w; y += 41) {
      ctx.beginPath();
      ctx.moveTo(0, y + w);
      ctx.lineTo(w, y);
      ctx.stroke();
    }

    stipple(ctx, w, h, '#75533270', 280, 5, 3);
    stipple(ctx, w, h, '#efe0ae77', 140, 3, 2);
  });

  const concrete = new THREE.MeshStandardMaterial({
    map: concreteMap,
    roughness: 0.94,
  });
  const steel = new THREE.MeshStandardMaterial({
    map: steelMap,
    metalness: 0.55,
    roughness: 0.72,
  });
  const signal = new THREE.MeshStandardMaterial({
    map: signalMap,
    roughness: 0.83,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -1,
  });

  function polygon(points) {
    const shape = new THREE.Shape();
    shape.moveTo(...points[0]);
    for (let i = 1; i < points.length; i++) shape.lineTo(...points[i]);
    shape.closePath();
    return shape;
  }

  function addMesh(parent, name, geometry, material, x = 0, y = 0, z = 0) {
    const mesh = new THREE.Mesh(geometry, material);
    mesh.name = name;
    mesh.position.set(x, y, z);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    parent.add(mesh);
    return mesh;
  }

  // Die Fase ist im Sollmaß enthalten; die Betonplatte ist 0,40 m tief.
  const b = 0.035;
  const slabGeometry = new THREE.ExtrudeGeometry(
    polygon([[-2 + b, b], [2 - b, b], [2 - b, 2.6 - b], [-2 + b, 2.6 - b]]),
    {
      depth: 0.4 - 2 * b,
      bevelEnabled: true,
      bevelThickness: b,
      bevelSize: b,
      bevelSegments: 1,
      steps: 1,
    },
  );
  slabGeometry.translate(0, 0, -0.2 + b);

  const slabPos = slabGeometry.getAttribute('position');
  const slabNorm = slabGeometry.getAttribute('normal');
  const slabUV = slabGeometry.getAttribute('uv');
  for (let i = 0; i < slabPos.count; i++) {
    const x = slabPos.getX(i);
    const y = slabPos.getY(i);
    const z = slabPos.getZ(i);
    const nx = Math.abs(slabNorm.getX(i));
    const ny = Math.abs(slabNorm.getY(i));
    const nz = Math.abs(slabNorm.getZ(i));

    if (ny > nx && ny > nz) {
      slabUV.setXY(i, (x + 2) / 4, 0.65 + (z + 0.2) / 2.6);
    } else if (nx > nz) {
      slabUV.setXY(i, 0.12 + (z + 0.2) / 4, y / 2.6);
    } else {
      slabUV.setXY(i, (x + 2) / 4, y / 2.6);
    }
  }
  addMesh(wall, 'Betonplatte', slabGeometry, concrete);

  // Durchgehendes Hutprofil: breite Flansche, schräge Stege, flacher Rücken.
  // Die Profilrücken bei z = ±0,25 m bestimmen die Gesamttiefe.
  const ribGeometry = new THREE.ExtrudeGeometry(
    polygon([
      [-0.112, 0.185], [-0.112, 0.216], [-0.066, 0.216],
      [-0.048, 0.250], [0.048, 0.250], [0.066, 0.216],
      [0.112, 0.216], [0.112, 0.185], [0.055, 0.185],
      [0.034, 0.222], [-0.034, 0.222], [-0.055, 0.185],
    ]),
    { depth: 2.32, bevelEnabled: false, steps: 1 },
  );
  ribGeometry.rotateX(Math.PI / 2);
  ribGeometry.translate(0, 2.46, 0);

  const ribPos = ribGeometry.getAttribute('position');
  const ribUV = ribGeometry.getAttribute('uv');
  for (let i = 0; i < ribPos.count; i++) {
    ribUV.setXY(i, (ribPos.getX(i) + 0.112) / 0.224, (ribPos.getY(i) - 0.14) / 2.32);
  }

  const boltGeometry = new THREE.CylinderGeometry(0.013, 0.013, 0.012, 6);
  boltGeometry.rotateX(Math.PI / 2);

  const signalGeometry = new THREE.PlaneGeometry(0.084, 0.24);
  const marked = id === 'a' ? [1, 2] : id === 'b' ? [0, 3] : [seed & 3];
  const signalY = id === 'a' ? 1.66 : 0.77 + ((seed >>> 8) & 7) * 0.11;

  for (const rear of [false, true]) {
    const side = new THREE.Group();
    side.name = rear ? 'Stahlrippen hinten' : 'Stahlrippen vorn';
    if (rear) side.rotation.y = Math.PI;
    wall.add(side);

    for (const [i, x] of ribXs.entries()) {
      const rib = addMesh(side, `Stahlrippe ${i + 1}`, ribGeometry, steel, x);

      for (const y of [0.27, 2.33]) {
        for (const dx of [-0.089, 0.089]) {
          addMesh(rib, 'Sechskantkopf', boltGeometry, steel, dx, y, 0.221);
        }
      }

      if (marked.includes(i)) {
        const stripe = addMesh(rib, 'Signalgelbe Warnmarkierung', signalGeometry, signal, 0, signalY, 0.25);
        stripe.castShadow = false;
        stripe.renderOrder = 1;
      }
    }
  }

  return wall;
}
window.WUESTE_ASSETS.concreteWall = createConcreteWall;
})();

// ---- pipe-segment.js (createPipeSegment) ----
(function () {
'use strict';
const THREE = window.THREE;
function createPipeSegment(variant = 'a') {
  const group = new THREE.Group();
  group.name = `PipeSegment_${variant}`;

  function hash(text) {
    let value = 2166136261;
    for (let i = 0; i < text.length; i++) {
      value = Math.imul(value ^ text.charCodeAt(i), 16777619);
    }
    return value >>> 0;
  }

  function seededRandom(seed) {
    let state = seed >>> 0;
    return () => {
      state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
      return state / 4294967296;
    };
  }

  const clamp = (value, min = 0, max = 1) =>
    Math.min(max, Math.max(min, value));
  const mix = (a, b, t) => a + (b - a) * t;
  const smooth = (t) => t * t * (3 - 2 * t);

  // Periodisches Werterauschen: Die Textur lässt sich nahtlos kacheln.
  function noiseField(size, random) {
    const grid = Float32Array.from({ length: size * size }, random);

    return (u, v) => {
      const x = u * size;
      const y = v * size;
      const x0 = Math.floor(x);
      const y0 = Math.floor(y);
      const tx = smooth(x - x0);
      const ty = smooth(y - y0);
      const x1 = (x0 + 1) % size;
      const y1 = (y0 + 1) % size;

      return mix(
        mix(grid[y0 * size + x0], grid[y0 * size + x1], tx),
        mix(grid[y1 * size + x0], grid[y1 * size + x1], tx),
        ty,
      );
    };
  }

  const palette = {
    concrete: [125, 119, 108],
    sand: [172, 147, 108],
    rust: [126, 67, 42],
    slateSteel: [73, 83, 89],
  };

  function makeMaterial(kind, roughness, metalness, bumpScale) {
    const size = 256;
    const random = seededRandom(hash(`${variant}:${kind}`));
    const broad = noiseField(5, random);
    const detail = noiseField(19, random);
    const fine = noiseField(61, random);
    const colorPixels = new Uint8Array(size * size * 4);
    const heightPixels = new Uint8Array(size * size * 4);

    for (let y = 0; y < size; y++) {
      for (let x = 0; x < size; x++) {
        const u = x / size;
        const v = y / size;
        const a = broad(u, v);
        const b = detail(u, v);
        const c = fine(u, v);
        const grain = random();
        const stain = 0.62 * a + 0.28 * b + 0.10 * c;
        const shade = (b - 0.5) * 24 + (c - 0.5) * 16 + (grain - 0.5) * 14;

        let base;
        let deposit;
        let amount;
        let relief;

        if (kind === 'concrete') {
          base = palette.concrete;
          deposit = palette.sand;
          amount = smooth(clamp((stain - 0.30) / 0.46)) * 0.78;
          const pit = grain < 0.045 && c < 0.45 ? 0.22 : 0;
          relief = 0.47 + 0.19 * b + 0.25 * c - pit;
        } else if (kind === 'steel') {
          base = palette.slateSteel;
          deposit = palette.rust;
          amount = smooth(clamp((stain - 0.49) / 0.20));
          relief = 0.48 + 0.09 * c + amount * (0.11 + 0.23 * grain);
        } else {
          base = palette.rust;
          deposit = palette.sand;
          amount = smooth(clamp((stain - 0.48) / 0.34)) * 0.37;
          relief = 0.34 + 0.26 * b + 0.24 * c + 0.12 * grain;
        }

        const i = (y * size + x) * 4;
        const height = Math.round(clamp(relief) * 255);

        for (let channel = 0; channel < 3; channel++) {
          colorPixels[i + channel] = Math.round(
            clamp(mix(base[channel], deposit[channel], amount) + shade, 0, 255),
          );
          heightPixels[i + channel] = height;
        }

        colorPixels[i + 3] = 255;
        heightPixels[i + 3] = 255;
      }
    }

    function makeTexture(pixels, colorSpace) {
      const texture = new THREE.DataTexture(
        pixels, size, size, THREE.RGBAFormat,
      );
      texture.colorSpace = colorSpace;
      texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
      texture.magFilter = THREE.LinearFilter;
      texture.minFilter = THREE.LinearMipmapLinearFilter;
      texture.generateMipmaps = true;
      texture.needsUpdate = true;
      return texture;
    }

    return new THREE.MeshStandardMaterial({
      map: makeTexture(colorPixels, THREE.SRGBColorSpace),
      bumpMap: makeTexture(heightPixels, THREE.NoColorSpace),
      bumpScale,
      roughness,
      metalness,
    });
  }

  const concrete = makeMaterial('concrete', 0.96, 0.0, 0.020);
  const steel = makeMaterial('steel', 0.72, 0.52, 0.012);
  const rust = makeMaterial('rust', 0.91, 0.24, 0.011);
  const bore = rust.clone();
  bore.side = THREE.BackSide;
  bore.color.setHex(0x79716a);

  const axisY = 0.765;
  const barrelRadius = 0.346;
  const boreRadius = 0.288;
  const flangeRadius = 0.435;
  const rimRadius = 0.334;
  // 32 Segmente am Umfang (statt 64) halbieren die Dreiecke; bei 0,35 m Radius
  // bleibt die glatt schattierte Silhouette praktisch identisch (< 2 mm Abweichung).
  const segments = 32;

  function add(parent, name, geometry, material, x, y, z) {
    const mesh = new THREE.Mesh(geometry, material);
    mesh.name = name;
    mesh.position.set(x, y, z);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    parent.add(mesh);
    return mesh;
  }

  function box(parent, name, material, x, y, z, width, height, depth) {
    return add(
      parent, name, new THREE.BoxGeometry(width, height, depth),
      material, x, y, z,
    );
  }

  function axialCylinder(radius, length, sides, open, repeatU = 1, repeatV = 1) {
    const geometry = new THREE.CylinderGeometry(
      radius, radius, length, sides, 1, open,
    );
    geometry.rotateZ(-Math.PI / 2);

    const uv = geometry.getAttribute('uv');
    for (let i = 0; i < uv.count; i++) {
      uv.setXY(i, uv.getX(i) * repeatU, uv.getY(i) * repeatV);
    }
    return geometry;
  }

  function annulus(name, material, x, normalX, inner, outer) {
    const geometry = new THREE.RingGeometry(inner, outer, segments);
    geometry.rotateY(normalX * Math.PI / 2);
    add(group, name, geometry, material, x, axisY, 0);
  }

  // Durchgehender Innenmantel, ohne Deckel.
  add(group, 'Rohrmantel',
    axialCylinder(barrelRadius, 3.70, segments, true, 2, 4),
    steel, 0, axisY, 0);
  add(group, 'Innenwand',
    axialCylinder(boreRadius, 4, segments, true, 2, 4),
    bore, 0, axisY, 0);

  const washerGeometry = axialCylinder(0.022, 0.008, 16, false);
  const boltGeometry = axialCylinder(0.017, 0.017, 6, false);

  for (const direction of [-1, 1]) {
    const end = direction < 0 ? 'Links' : 'Rechts';

    add(group, `Flansch_${end}`,
      axialCylinder(flangeRadius, 0.12, segments, true, 3),
      rust, direction * 1.91, axisY, 0);
    annulus(`Flansch_Rueckseite_${end}`, rust, direction * 1.85,
      -direction, barrelRadius, flangeRadius);
    annulus(`Flansch_Stirnseite_${end}`, steel, direction * 1.97,
      direction, rimRadius, flangeRadius);

    add(group, `Rohrlippe_${end}`,
      axialCylinder(rimRadius, 0.03, segments, true, 2),
      rust, direction * 1.985, axisY, 0);
    annulus(`Schnittkante_${end}`, steel, direction * 2,
      direction, boreRadius, rimRadius);

    for (let i = 0; i < 8; i++) {
      const angle = (i + 0.5) * Math.PI / 4;
      const y = axisY + Math.cos(angle) * 0.384;
      const z = Math.sin(angle) * 0.384;

      add(group, `Scheibe_${end}_${i + 1}`, washerGeometry, rust,
        direction * 1.974, y, z);
      const bolt = add(group, `Schraube_${end}_${i + 1}`, boltGeometry, steel,
        direction * 1.986, y, z);
      bolt.rotation.x = angle;
    }
  }

  for (const direction of [-1, 1]) {
    const support = new THREE.Group();
    support.name = direction < 0 ? 'Sockel_Links' : 'Sockel_Rechts';
    support.position.x = direction * 1.14;
    group.add(support);

    box(support, 'Betonfuss', concrete, 0, 0.0625, 0, 0.67, 0.125, 1);
    box(support, 'Betonblock', concrete, 0, 0.25, 0, 0.49, 0.25, 0.72);
    box(support, 'Auflageplatte', steel, 0, 0.389, 0, 0.43, 0.028, 0.65);

    const collarRadius = 0.377;
    add(support, 'Rohrschelle',
      axialCylinder(collarRadius, 0.17, segments, true, 2),
      steel, 0, axisY, 0);

    for (const side of [-1, 1]) {
      const edge = new THREE.RingGeometry(barrelRadius, collarRadius, segments);
      edge.rotateY(side * Math.PI / 2);
      add(support, 'Schellenkante', edge, rust, side * 0.085, axisY, 0);

      const nut = add(support, 'Ankermutter', boltGeometry, rust,
        0, 0.4115, side * 0.266);
      nut.rotation.z = Math.PI / 2;
    }
  }

  return group;
}
window.WUESTE_ASSETS.pipeSegment = createPipeSegment;
})();

// ---- pipe-bend.js (createPipeBend) ----
(function () {
'use strict';
const THREE = window.THREE;
function createPipeBend(variant = 'a') {
  const group = new THREE.Group();
  group.name = `PipeBend_${variant}`;

  const clamp = (value, min = 0, max = 1) =>
    Math.min(max, Math.max(min, value));
  const mix = (a, b, t) => a + (b - a) * t;
  const smooth = (t) => t * t * (3 - 2 * t);

  function hash(text) {
    let value = 2166136261;
    for (let i = 0; i < text.length; i++) {
      value = Math.imul(value ^ text.charCodeAt(i), 16777619);
    }
    return value >>> 0;
  }

  function seededRandom(seed) {
    let state = seed >>> 0;
    return () => {
      state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
      return state / 4294967296;
    };
  }

  // Periodisches Werterauschen für kachelbare Texturen.
  function noiseField(size, random) {
    const grid = Float32Array.from({ length: size * size }, random);

    return (u, v) => {
      const x = u * size;
      const y = v * size;
      const x0 = Math.floor(x);
      const y0 = Math.floor(y);
      const x1 = (x0 + 1) % size;
      const y1 = (y0 + 1) % size;
      const tx = smooth(x - x0);
      const ty = smooth(y - y0);

      return mix(
        mix(grid[y0 * size + x0], grid[y0 * size + x1], tx),
        mix(grid[y1 * size + x0], grid[y1 * size + x1], tx),
        ty,
      );
    };
  }

  const palette = {
    concrete: [125, 119, 108],
    sand: [172, 147, 108],
    rust: [126, 67, 42],
    slateSteel: [73, 83, 89],
  };

  function makeMaterial(kind, roughness, metalness, bumpScale) {
    const size = 256;
    const random = seededRandom(hash(`${variant}:${kind}`));
    const broad = noiseField(5, random);
    const detail = noiseField(19, random);
    const fine = noiseField(61, random);
    const colors = new Uint8Array(size * size * 4);
    const heights = new Uint8Array(size * size * 4);

    for (let y = 0; y < size; y++) {
      for (let x = 0; x < size; x++) {
        const u = x / size;
        const v = y / size;
        const a = broad(u, v);
        const b = detail(u, v);
        const c = fine(u, v);
        const grain = random();
        const stain = 0.62 * a + 0.28 * b + 0.10 * c;
        const shade = (b - 0.5) * 24 + (c - 0.5) * 16 + (grain - 0.5) * 14;

        let base;
        let deposit;
        let amount;
        let relief;

        if (kind === 'concrete') {
          base = palette.concrete;
          deposit = palette.sand;
          amount = smooth(clamp((stain - 0.30) / 0.46)) * 0.78;
          const pit = grain < 0.045 && c < 0.45 ? 0.22 : 0;
          relief = 0.47 + 0.19 * b + 0.25 * c - pit;
        } else if (kind === 'steel') {
          base = palette.slateSteel;
          deposit = palette.rust;
          amount = smooth(clamp((stain - 0.49) / 0.20));
          relief = 0.48 + 0.09 * c + amount * (0.11 + 0.23 * grain);
        } else {
          base = palette.rust;
          deposit = palette.sand;
          amount = smooth(clamp((stain - 0.48) / 0.34)) * 0.37;
          relief = 0.34 + 0.26 * b + 0.24 * c + 0.12 * grain;
        }

        const i = (y * size + x) * 4;
        const height = Math.round(clamp(relief) * 255);

        for (let channel = 0; channel < 3; channel++) {
          colors[i + channel] = Math.round(
            clamp(mix(base[channel], deposit[channel], amount) + shade, 0, 255),
          );
          heights[i + channel] = height;
        }

        colors[i + 3] = 255;
        heights[i + 3] = 255;
      }
    }

    function makeTexture(pixels, colorSpace) {
      const texture = new THREE.DataTexture(pixels, size, size, THREE.RGBAFormat);
      texture.colorSpace = colorSpace;
      texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
      texture.magFilter = THREE.LinearFilter;
      texture.minFilter = THREE.LinearMipmapLinearFilter;
      texture.generateMipmaps = true;
      texture.needsUpdate = true;
      return texture;
    }

    return new THREE.MeshStandardMaterial({
      map: makeTexture(colors, THREE.SRGBColorSpace),
      bumpMap: makeTexture(heights, THREE.NoColorSpace),
      bumpScale,
      roughness,
      metalness,
    });
  }

  const concrete = makeMaterial('concrete', 0.96, 0.0, 0.020);
  const steel = makeMaterial('steel', 0.72, 0.52, 0.012);
  const rust = makeMaterial('rust', 0.91, 0.24, 0.011);
  const bore = rust.clone();
  bore.side = THREE.BackSide;
  bore.color.setHex(0x79716a);

  const axisY = 0.765;
  const barrelRadius = 0.346;
  const boreRadius = 0.288;
  const rimRadius = 0.334;
  const flangeRadius = 0.435;
  // 32 Segmente am Umfang / 16 im Bogen reichen für einen glatt schattierten
  // Rohrbogen (Radius 0,35 m, Sehnenfehler < 2 mm) und halbieren die Dreiecke.
  const radialSegments = 32;
  const bendSegments = 16;

  const startX = -1;
  const startZ = -1 + flangeRadius;
  const endX = 1 - flangeRadius;
  const endZ = 1;
  const bendRadius = 0.90;
  const centerX = endX - bendRadius;
  const centerZ = startZ + bendRadius;
  const bendStart = centerX - startX;
  const arcLength = bendRadius * Math.PI / 2;
  const bendEnd = bendStart + arcLength;
  const length = bendEnd + (endZ - centerZ);

  // s ist die Strecke entlang der Rohrachse; tx/tz bilden ihre Tangente.
  function frameAt(s) {
    if (s <= bendStart) {
      return { x: startX + s, z: startZ, tx: 1, tz: 0 };
    }
    if (s >= bendEnd) {
      return { x: endX, z: endZ - (length - s), tx: 0, tz: 1 };
    }

    const angle = (s - bendStart) / bendRadius;
    const sin = Math.sin(angle);
    const cos = Math.cos(angle);
    return {
      x: centerX + bendRadius * sin,
      z: centerZ - bendRadius * cos,
      tx: cos,
      tz: sin,
    };
  }

  function add(name, geometry, material) {
    const mesh = new THREE.Mesh(geometry, material);
    mesh.name = name;
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    group.add(mesh);
    return mesh;
  }

  // Offener Mantel mit durchgehenden UVs und Normalen an den Bogenübergängen.
  function shell(name, material, radius, from, to, repeatU = 2, repeatV = to - from) {
    const stations = [from];
    for (let i = 0; i <= bendSegments; i++) {
      const s = bendStart + arcLength * (i / bendSegments);
      if (s > from && s < to) stations.push(s);
    }
    stations.push(to);

    const positions = [];
    const normals = [];
    const uvs = [];
    const indices = [];
    const stride = radialSegments + 1;

    for (let row = 0; row < stations.length; row++) {
      const s = stations[row];
      const { x, z, tx, tz } = frameAt(s);

      for (let j = 0; j <= radialSegments; j++) {
        const u = j / radialSegments;
        const angle = (j % radialSegments) * 2 * Math.PI / radialSegments;
        const sin = Math.sin(angle);
        const nx = -tz * sin;
        const ny = Math.cos(angle);
        const nz = tx * sin;

        positions.push(x + radius * nx, axisY + radius * ny, z + radius * nz);
        normals.push(nx, ny, nz);
        uvs.push(u * repeatU, ((s - from) / (to - from)) * repeatV);

        if (row < stations.length - 1 && j < radialSegments) {
          const a = row * stride + j;
          const b = a + 1;
          const c = a + stride;
          const d = c + 1;
          indices.push(a, b, c, b, d, c);
        }
      }
    }

    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    geometry.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3));
    geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
    geometry.setIndex(indices);
    return add(name, geometry, material);
  }

  function ring(name, material, s, direction, inner, outer) {
    const { x, z, tx, tz } = frameAt(s);
    const geometry = new THREE.RingGeometry(inner, outer, radialSegments);
    const mesh = add(name, geometry, material);
    mesh.position.set(x, axisY, z);
    mesh.rotation.y = Math.atan2(direction * tx, direction * tz);
    return mesh;
  }

  const flangeDepth = 0.15;
  const lipDepth = 0.03;
  shell('Rohrmantel', steel, barrelRadius, flangeDepth, length - flangeDepth);
  shell('Innenwand', bore, boreRadius, 0, length);

  const washerGeometry = new THREE.CylinderGeometry(0.022, 0.022, 0.008, 16);
  const boltGeometry = new THREE.CylinderGeometry(0.017, 0.017, 0.017, 6);
  const up = new THREE.Vector3(0, 1, 0);

  for (const isStart of [true, false]) {
    const end = isStart ? 'Eingang' : 'Ausgang';
    const outward = isStart ? -1 : 1;
    const at = (depth) => isStart ? depth : length - depth;

    function endShell(name, radius, near, far, repeatU) {
      const a = at(near);
      const b = at(far);
      shell(`${name}_${end}`, rust, radius, Math.min(a, b), Math.max(a, b), repeatU, 1);
    }

    endShell('Flansch', flangeRadius, lipDepth, flangeDepth, 3);
    ring(`Flansch_Rueckseite_${end}`, rust, at(flangeDepth),
      -outward, barrelRadius, flangeRadius);
    ring(`Flansch_Stirnseite_${end}`, steel, at(lipDepth),
      outward, rimRadius, flangeRadius);
    endShell('Rohrlippe', rimRadius, 0, lipDepth, 2);
    ring(`Schnittkante_${end}`, steel, at(0), outward, boreRadius, rimRadius);

    function endHardware(name, geometry, material, depth, angle) {
      const { x, z, tx, tz } = frameAt(at(depth));
      const lateral = 0.384 * Math.sin(angle);
      const mesh = add(name, geometry, material);
      mesh.position.set(x - tz * lateral, axisY + 0.384 * Math.cos(angle), z + tx * lateral);
      mesh.quaternion.setFromUnitVectors(
        up, new THREE.Vector3(outward * tx, 0, outward * tz),
      );
      mesh.rotateY(angle);
    }

    for (let i = 0; i < 8; i++) {
      const angle = (i + 0.5) * Math.PI / 4;
      endHardware(`Scheibe_${end}_${i + 1}`, washerGeometry, rust, 0.026, angle);
      endHardware(`Schraube_${end}_${i + 1}`, boltGeometry, steel, 0.014, angle);
    }

    const supportS = at(0.395);
    const { x, z, tx, tz } = frameAt(supportS);

    function supportBox(name, material, bottom, width, height, depth) {
      const mesh = add(`${name}_${end}`, new THREE.BoxGeometry(width, height, depth), material);
      mesh.position.set(x, bottom + height / 2, z);
      mesh.rotation.y = -Math.atan2(tz, tx);
    }

    supportBox('Betonfuss', concrete, 0, 0.46, 0.125, 0.84);
    supportBox('Betonblock', concrete, 0.125, 0.40, 0.25, 0.72);
    supportBox('Auflageplatte', steel, 0.375, 0.36, 0.028, 0.65);

    const collarRadius = 0.377;
    const halfCollar = 0.085;
    shell(`Rohrschelle_${end}`, steel, collarRadius,
      supportS - halfCollar, supportS + halfCollar, 2, 1);

    for (const side of [-1, 1]) {
      ring(`Schellenkante_${end}_${side}`, rust, supportS + side * halfCollar,
        side, barrelRadius, collarRadius);

      const lateral = side * 0.266;
      const nut = add(`Ankermutter_${end}_${side}`, boltGeometry, rust);
      nut.position.set(x - tz * lateral, 0.4115, z + tx * lateral);
    }
  }

  return group;
}
window.WUESTE_ASSETS.pipeBend = createPipeBend;
})();

// ---- pump-unit.js (createPumpUnit) ----
(function () {
'use strict';
const THREE = window.THREE;
function createPumpUnit(variant = 'a') {
  const id = String(variant);
  const unit = new THREE.Group();
  unit.name = `PumpUnit_${id}`;

  const palette = {
    concrete: 0x8f8572,
    sand: 0xb6a17c,
    rust: 0x8c4c30,
    steel: 0x46545a,
    yellow: 0xe2b83b,
    dark: 0x292e30,
  };

  let seed = 2166136261;
  for (let i = 0; i < id.length; i++) {
    seed = Math.imul(seed ^ id.charCodeAt(i), 16777619) >>> 0;
  }

  const size = 128;
  const clampByte = n => Math.max(0, Math.min(255, Math.round(n)));
  const mix = (a, b, t) => a + (b - a) * t;
  const smooth = t => t * t * (3 - 2 * t);

  function hash(x, y, salt) {
    let h = seed ^ Math.imul(x + 1, 374761393)
      ^ Math.imul(y + 1, 668265263) ^ salt;
    h = Math.imul(h ^ (h >>> 13), 1274126177);
    return ((h ^ (h >>> 16)) >>> 0) / 4294967295;
  }

  function noise(x, y, cells, salt) {
    const tx = x * cells / size;
    const ty = y * cells / size;
    const ix = Math.floor(tx);
    const iy = Math.floor(ty);
    const nx = (ix + 1) % cells;
    const ny = (iy + 1) % cells;
    const u = smooth(tx - ix);
    const v = smooth(ty - iy);
    return mix(
      mix(hash(ix, iy, salt), hash(nx, iy, salt), u),
      mix(hash(ix, ny, salt), hash(nx, ny, salt), u),
      v,
    );
  }

  function finish(base, wear, roughness, metalness, salt, stripes = false) {
    const pixels = new Uint8Array(size * size * 4);
    for (let y = 0; y < size; y++) {
      for (let x = 0; x < size; x++) {
        const broad = noise(x, y, 4, salt);
        const fine = noise(x, y, 16, salt ^ 0x2cb1);
        const grain = hash(x, y, salt ^ 0x61ae);
        const stain = Math.max(0, (broad * 0.7 + fine * 0.3 - 0.55) * 1.6);
        const chip = grain > 0.985 && fine > 0.45 ? 0.50 : 0;
        const tone = (fine - 0.5) * 17 + (grain - 0.5) * 12;
        const ink = stripes && ((x + y) % 64 < 30) ? palette.dark : base;
        const p = (y * size + x) * 4;

        for (let c = 0; c < 3; c++) {
          const shift = (2 - c) * 8;
          pixels[p + c] = clampByte(
            mix((ink >>> shift) & 255, (wear >>> shift) & 255, stain + chip)
              + tone,
          );
        }
        pixels[p + 3] = 255;
      }
    }

    const map = new THREE.DataTexture(
      pixels, size, size, THREE.RGBAFormat, THREE.UnsignedByteType,
    );
    map.colorSpace = THREE.SRGBColorSpace;
    map.wrapS = map.wrapT = THREE.RepeatWrapping;
    map.magFilter = THREE.LinearFilter;
    map.minFilter = THREE.LinearMipmapLinearFilter;
    map.generateMipmaps = true;
    map.needsUpdate = true;

    return new THREE.MeshStandardMaterial({ map, roughness, metalness });
  }

  const concrete = finish(palette.concrete, palette.sand, 0.98, 0, 11);
  const steel = finish(palette.steel, palette.rust, 0.73, 0.52, 23);
  const rust = finish(palette.rust, palette.sand, 0.87, 0.31, 37);
  const yellow = finish(palette.yellow, palette.rust, 0.69, 0.22, 43);
  const dark = finish(palette.dark, palette.steel, 0.91, 0.08, 59);
  const warning = finish(palette.yellow, palette.sand, 0.76, 0.1, 71, true);

  const v3 = p => new THREE.Vector3(...p);
  const up = new THREE.Vector3(0, 1, 0);

  function group(name) {
    const g = new THREE.Group();
    g.name = name;
    unit.add(g);
    return g;
  }

  function mesh(parent, geometry, material, x = 0, y = 0, z = 0) {
    const obj = new THREE.Mesh(geometry, material);
    obj.position.set(x, y, z);
    obj.castShadow = true;
    obj.receiveShadow = true;
    parent.add(obj);
    return obj;
  }

  function box(parent, mat, x, y, z, w, h, d) {
    return mesh(parent, new THREE.BoxGeometry(w, h, d), mat, x, y, z);
  }

  function axial(parent, geometry, mat, from, to) {
    const start = v3(from);
    const end = v3(to);
    const mid = start.clone().lerp(end, 0.5);
    const obj = mesh(parent, geometry, mat, mid.x, mid.y, mid.z);
    obj.quaternion.setFromUnitVectors(up, end.sub(start).normalize());
    return obj;
  }

  function rod(parent, mat, from, to, radius, segments = 24) {
    const length = v3(from).distanceTo(v3(to));
    return axial(
      parent,
      new THREE.CylinderGeometry(radius, radius, length, segments),
      mat, from, to,
    );
  }

  function ring(parent, mat, from, to, inner, outer) {
    const half = v3(from).distanceTo(v3(to)) / 2;
    const profile = [
      [inner, -half], [outer, -half], [outer, half],
      [inner, half], [inner, -half],
    ].map(([r, y]) => new THREE.Vector2(r, y));
    return axial(parent, new THREE.LatheGeometry(profile, 32), mat, from, to);
  }

  const base = group('Betonfundament und Stahlrahmen');
  box(base, concrete, 0, 0.11, 0, 3, 0.22, 1.8);
  box(base, concrete, 0, 0.24, 0, 2.88, 0.04, 1.68);
  for (const z of [-0.53, 0.53]) {
    box(base, steel, 0, 0.31, z, 2.72, 0.10, 0.12);
    for (const x of [-1.21, 1.21]) {
      rod(base, steel, [x, 0.357, z], [x, 0.369, z], 0.047);
      rod(base, rust, [x, 0.369, z], [x, 0.401, z], 0.034, 6);
    }
  }
  for (const x of [-0.97, -0.60, 0.33, 0.67]) {
    box(base, steel, x, 0.31, 0, 0.13, 0.10, 1.00);
  }

  const yAxis = 0.84;
  const zAxis = 0.05;

  const motor = group('Elektromotor');
  const motorAxis = (x0, x1, r, mat) =>
    rod(motor, mat, [x0, yAxis, zAxis], [x1, yAxis, zAxis], r, 32);

  motorAxis(-1.22, -0.46, 0.275, steel);
  motorAxis(-1.31, -1.17, 0.255, dark);
  motorAxis(-1.20, -1.15, 0.297, steel);
  motorAxis(-0.50, -0.42, 0.292, steel);
  motorAxis(-0.42, -0.34, 0.108, rust);

  for (let i = 0; i < 14; i++) {
    const a = i * Math.PI * 2 / 14;
    const fin = box(
      motor, steel, -0.825,
      yAxis + 0.282 * Math.cos(a), zAxis + 0.282 * Math.sin(a),
      0.59, 0.052, 0.035,
    );
    fin.rotation.x = a;
  }
  for (const x of [-0.97, -0.60]) {
    box(motor, steel, x, 0.449, zAxis, 0.13, 0.178, 0.45);
    box(motor, steel, x, 0.383, zAxis, 0.21, 0.046, 0.53);
  }
  box(motor, steel, -0.83, 1.16, zAxis, 0.29, 0.15, 0.24);
  box(motor, dark, -0.83, 1.24, zAxis, 0.31, 0.032, 0.26);

  const conduit = new THREE.CatmullRomCurve3([
    [-0.84, 1.16, 0.16], [-0.84, 1.15, 0.31],
    [-0.90, 0.96, 0.39], [-0.97, 0.57, 0.44],
    [-1.08, 0.39, 0.53],
  ].map(v3));
  mesh(motor, new THREE.TubeGeometry(conduit, 24, 0.019, 8, false), dark);

  const coupling = group('Kupplung mit Schutzhaube');
  rod(coupling, dark, [-0.39, yAxis, zAxis], [0.16, yAxis, zAxis], 0.074);
  rod(coupling, steel, [-0.29, yAxis, zAxis], [0.01, yAxis, zAxis], 0.133);
  box(coupling, yellow, -0.14, 1.049, zAxis, 0.49, 0.04, 0.43);
  for (const z of [zAxis - 0.20, zAxis + 0.20]) {
    box(coupling, yellow, -0.14, 0.887, z, 0.49, 0.324, 0.030);
    box(coupling, steel, -0.14, 0.550, z, 0.047, 0.37, 0.055);
  }
  mesh(
    coupling, new THREE.PlaneGeometry(0.30, 0.105),
    warning, -0.14, 0.902, zAxis + 0.216,
  );

  const pump = group('Kreiselpumpe und Saugflansch');
  const pumpAxis = (x0, x1, r, mat, y = yAxis, z = zAxis) =>
    rod(pump, mat, [x0, y, z], [x1, y, z], r, 32);

  box(pump, steel, 0.49, 0.425, zAxis, 0.48, 0.13, 0.53);
  box(pump, rust, 0.49, 0.510, zAxis, 0.31, 0.13, 0.25);
  pumpAxis(0.08, 0.24, 0.155, steel);
  pumpAxis(0.20, 0.65, 0.347, steel, yAxis + 0.018, zAxis - 0.027);
  pumpAxis(0.62, 0.72, 0.318, rust);
  pumpAxis(0.70, 0.79, 0.207, steel);

  for (let i = 0; i < 8; i++) {
    const a = i * Math.PI / 4;
    const y = yAxis + Math.cos(a) * 0.272;
    const z = zAxis + Math.sin(a) * 0.272;
    pumpAxis(0.714, 0.723, 0.030, steel, y, z);
    rod(pump, steel, [0.722, y, z], [0.751, y, z], 0.023, 6);
  }

  const suction = x => [x, yAxis, zAxis];
  pumpAxis(0.77, 0.79, 0.126, dark);
  ring(pump, steel, suction(0.78), suction(1.34), 0.113, 0.151);
  ring(pump, rust, suction(1.27), suction(1.40), 0.113, 0.222);
  for (let i = 0; i < 6; i++) {
    const a = i * Math.PI / 3;
    const y = yAxis + Math.cos(a) * 0.184;
    const z = zAxis + Math.sin(a) * 0.184;
    rod(pump, steel, [1.396, y, z], [1.425, y, z], 0.020, 6);
  }

  const discharge = group('Druckleitung und Handventil');
  const pipeX = 0.45;
  const pipeY = 1.57;
  const valveZ = -0.43;
  rod(discharge, steel, [pipeX, 1.08, zAxis], [pipeX, 1.40, zAxis], 0.108);
  rod(discharge, rust, [pipeX, 1.22, zAxis], [pipeX, 1.28, zAxis], 0.157);

  const elbow = new THREE.CubicBezierCurve3(
    v3([pipeX, 1.39, zAxis]),
    v3([pipeX, 1.4894, zAxis]),
    v3([pipeX, pipeY, -0.0306]),
    v3([pipeX, pipeY, -0.13]),
  );
  mesh(discharge, new THREE.TubeGeometry(elbow, 20, 0.108, 24, false), steel);

  const outlet = z => [pipeX, pipeY, z];
  ring(discharge, steel, outlet(-0.125), outlet(-0.77), 0.076, 0.108);
  ring(discharge, rust, outlet(-0.70), outlet(-0.80), 0.076, 0.151);
  rod(discharge, rust, outlet(-0.33), outlet(-0.53), 0.138);
  for (const z of [-0.33, -0.53]) {
    rod(discharge, steel, outlet(z - 0.022), outlet(z + 0.022), 0.151);
  }

  const stem = y => [pipeX, y, valveZ];
  rod(discharge, steel, stem(1.65), stem(1.78), 0.084, 12);
  rod(discharge, rust, stem(1.77), stem(1.975), 0.027, 12);

  const wheelY = 1.975;
  const wheel = mesh(
    discharge,
    new THREE.TorusGeometry(0.151, 0.025, 8, 32),
    yellow, pipeX, wheelY, valveZ,
  );
  wheel.rotation.x = Math.PI / 2;
  for (let i = 0; i < 3; i++) {
    const a = i * Math.PI * 2 / 3;
    rod(discharge, yellow, stem(wheelY), [
      pipeX + Math.cos(a) * 0.145, wheelY, valveZ + Math.sin(a) * 0.145,
    ], 0.014, 8);
  }
  rod(discharge, yellow, stem(1.951), stem(1.999), 0.047, 12);

  return unit;
}
window.WUESTE_ASSETS.pumpUnit = createPumpUnit;
})();

// ---- sediment-tank.js (createSedimentTank) ----
(function () {
'use strict';
const THREE = window.THREE;
const TAU = Math.PI * 2;
const mix = (a, b, t) => a + (b - a) * t;
const smooth = (t) => t * t * (3 - 2 * t);

function hash(x, y, seed) {
  let h = Math.imul(x, 374761393) ^ Math.imul(y, 668265263) ^ seed;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}

// Periodisches Rauschen: Wiederholungen haben keine sichtbare Texturwrap-Naht.
function noise(u, v, cols, rows, seed) {
  const x = u * cols;
  const y = v * rows;
  const ix = Math.floor(x);
  const iy = Math.floor(y);
  const sx = smooth(x - ix);
  const sy = smooth(y - iy);
  const jx = (ix + 1) % cols;
  const jy = (iy + 1) % rows;

  return mix(
    mix(hash(ix, iy, seed), hash(jx, iy, seed), sx),
    mix(hash(ix, jy, seed), hash(jx, jy, seed), sx),
    sy
  );
}

function makeSurface(base, wear, seed, options) {
  const { metalness, roughness, weathering, bumpScale, streaked = false } = options;
  const size = 256;
  const colors = new Uint8Array(size * size * 4);
  const heights = new Uint8Array(colors.length);

  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const u = (x + 0.5) / size;
      const v = (y + 0.5) / size;
      const grain = hash(x, y, seed + 1);
      const mottling = noise(u, v, 7, 11, seed + 2);
      const grit = noise(u, v, 43, 53, seed + 3);
      const runs = streaked ? noise(u, v, 4, 37, seed + 4) : grit;
      const patch = 0.55 * mottling + 0.28 * runs + 0.17 * grit;
      const blend = smooth(THREE.MathUtils.clamp((patch - 0.48) * 3.8, 0, 1));
      const tint = blend * weathering;
      const brightness = 0.86 + 0.15 * grit + 0.11 * grain;
      const i = (y * size + x) * 4;

      for (let channel = 0; channel < 3; channel++) {
        const shift = 16 - channel * 8;
        const a = (base >>> shift) & 255;
        const b = (wear >>> shift) & 255;
        colors[i + channel] = Math.round(Math.min(255, mix(a, b, tint) * brightness));
      }

      const height = Math.round(255 * (0.28 * grain + 0.48 * grit + 0.24 * blend));
      heights[i] = heights[i + 1] = heights[i + 2] = height;
      colors[i + 3] = heights[i + 3] = 255;
    }
  }

  function texture(data, colorSpace) {
    const tex = new THREE.DataTexture(data, size, size, THREE.RGBAFormat);
    tex.colorSpace = colorSpace;
    tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
    tex.magFilter = THREE.LinearFilter;
    tex.minFilter = THREE.LinearMipmapLinearFilter;
    tex.generateMipmaps = true;
    tex.needsUpdate = true;
    return tex;
  }

  return new THREE.MeshStandardMaterial({
    map: texture(colors, THREE.SRGBColorSpace),
    bumpMap: texture(heights, THREE.NoColorSpace),
    bumpScale,
    metalness,
    roughness,
  });
}

function createSedimentTank(variant = 'a') {
  const dusty = variant === 'b';
  const group = new THREE.Group();
  group.name = dusty ? 'SedimentTank_b' : 'SedimentTank_a';

  const shell = makeSurface(dusty ? 0x77766a : 0x59646a, 0x985a36, 1349, {
    metalness: 0.48, roughness: 0.79, weathering: dusty ? 0.88 : 0.60,
    bumpScale: 0.009, streaked: true,
  });
  const concrete = makeSurface(dusty ? 0xb19a78 : 0x9f9686, 0xcbb08a, 4831, {
    metalness: 0, roughness: 0.97, weathering: 0.86, bumpScale: 0.016,
  });
  const rust = makeSurface(0x523a32, 0xa4673e, 6027, {
    metalness: 0.28, roughness: 0.88, weathering: 0.82, bumpScale: 0.010,
  });
  const steel = new THREE.MeshStandardMaterial({
    color: 0x363e44, metalness: 0.55, roughness: 0.78,
  });
  const yellow = makeSurface(0xd8aa2d, 0x927349, 7841, {
    metalness: 0.18, roughness: 0.75, weathering: 0.58, bumpScale: 0.004,
  });

  function mesh(name, geometry, material, x, y, z) {
    const part = new THREE.Mesh(geometry, material);
    part.name = name;
    part.position.set(x, y, z);
    part.castShadow = true;
    part.receiveShadow = true;
    group.add(part);
    return part;
  }

  function box(name, w, h, d, material, x, y, z) {
    return mesh(name, new THREE.BoxGeometry(w, h, d), material, x, y, z);
  }

  function cylinder(name, radius, length, material, x, y, z, axis = 'y', sides = 32) {
    const part = mesh(name, new THREE.CylinderGeometry(radius, radius, length, sides),
      material, x, y, z);
    if (axis === 'x') part.rotation.z = -Math.PI / 2;
    if (axis === 'z') part.rotation.x = Math.PI / 2;
    return part;
  }

  function ring(name, radius, tube, material, x, y, z, axis = 'x') {
    // 8 × 40 Segmente statt 10 × 64: dünne Schweiß-/Bandringe am 1,05-m-Mantel
    // (Sehnenfehler ~3 mm) – spart rund 40 % der Tank-Dreiecke.
    const part = mesh(name, new THREE.TorusGeometry(radius, tube, 8, 40),
      material, x, y, z);
    if (axis === 'x') part.rotation.y = Math.PI / 2;
    return part;
  }

  const axisY = 1.28;
  const radius = 1.05;
  const halfStraight = 2.30;
  const headDepth = 0.70;
  const profile = [];

  // Zylindrischer Mantel mit tangential anschließenden, gewölbten Böden.
  for (let i = 0; i <= 12; i++) {
    const angle = (i / 12) * Math.PI / 2;
    profile.push(new THREE.Vector2(
      radius * Math.sin(angle),
      -halfStraight - headDepth * Math.cos(angle)
    ));
  }
  for (let i = 0; i <= 12; i++) {
    const angle = (1 - i / 12) * Math.PI / 2;
    profile.push(new THREE.Vector2(
      radius * Math.sin(angle),
      halfStraight + headDepth * Math.cos(angle)
    ));
  }

  const body = new THREE.LatheGeometry(profile, 40);
  const positions = body.getAttribute('position');
  const uv = body.getAttribute('uv');
  for (let i = 0; i < uv.count; i++) {
    // Verhindert, dass die dicht gesetzten Profilpunkte an den Böden
    // den größten Teil der Textur belegen.
    uv.setY(i, (positions.getY(i) + 3) / 6);
  }
  uv.needsUpdate = true;
  mesh('VesselShell', body, shell, 0, axisY, 0).rotation.z = -Math.PI / 2;

  for (const side of [-1, 1]) {
    const label = side < 0 ? 'Left' : 'Right';
    const x = side * 1.55;

    ring(`HeadWeld_${label}`, radius + 0.004, 0.014, rust,
      side * halfStraight, axisY, 0);
    cylinder(`TankBand_${label}`, radius + 0.022, 0.13, steel,
      x, axisY, 0, 'x', 40);
    for (const edge of [-1, 1]) {
      ring(`BandEdge_${label}_${edge}`, radius + 0.013, 0.014, rust,
        x + edge * 0.065, axisY, 0);
    }

    box(`ConcreteFoot_${label}`, 1.02, 0.125, 2.50, concrete, x, 0.0625, 0);
    box(`SaddleBase_${label}`, 0.76, 0.05, 1.96, rust, x, 0.15, 0);

    // Die Oberkante der Stahlwange folgt der Rundung des Tanks.
    const shape = new THREE.Shape();
    shape.moveTo(-0.82, 0.17);
    shape.lineTo(0.82, 0.17);
    for (let i = 0; i <= 24; i++) {
      const z = mix(0.82, -0.82, i / 24);
      const y = axisY - Math.sqrt((radius - 0.025) ** 2 - z * z);
      shape.lineTo(z, y);
    }
    shape.closePath();

    const saddle = new THREE.ExtrudeGeometry(shape, { depth: 0.36, bevelEnabled: false });
    saddle.translate(0, 0, -0.18);
    mesh(`SteelSaddle_${label}`, saddle, steel, x, 0, 0).rotation.y = Math.PI / 2;

    for (const dx of [-0.28, 0.28]) {
      for (const z of [-0.87, 0.87]) {
        cylinder(`Anchor_${label}_${dx}_${z}`, 0.042, 0.046, rust,
          x + dx, 0.189, z, 'y', 6);
      }
    }
  }

  const hatchX = -0.58;
  cylinder('HatchNeck', 0.23, 0.16, rust, hatchX, 2.35, 0);
  cylinder('HatchFlange', 0.33, 0.055, steel, hatchX, 2.415, 0);
  cylinder('HatchLid', 0.255, 0.0625, yellow, hatchX, 2.46875, 0);
  for (let i = 0; i < 8; i++) {
    const angle = i * TAU / 8;
    cylinder(`HatchBolt_${i}`, 0.025, 0.025, rust,
      hatchX + 0.285 * Math.cos(angle), 2.448, 0.285 * Math.sin(angle), 'y', 6);
  }

  cylinder('VentStem', 0.047, 0.18, rust, 0.78, 2.36, -0.20);
  cylinder('VentCap', 0.075, 0.032, steel, 0.78, 2.45, -0.20);

  const drainX = 2.05;
  const drainY = 0.76;
  cylinder('DrainFlange', 0.15, 0.10, rust, drainX, drainY, 0.89, 'z');
  cylinder('DrainBody', 0.082, 0.22, steel, drainX, drainY, 0.99, 'z');
  cylinder('DrainStem', 0.029, 0.10, rust, drainX, drainY, 1.13, 'z');
  ring('DrainHandwheel', 0.115, 0.016, yellow, drainX, drainY, 1.18, 'z');
  for (let i = 0; i < 3; i++) {
    const spoke = box(`DrainSpoke_${i}`, 0.224, 0.017, 0.018, yellow,
      drainX, drainY, 1.18);
    spoke.rotation.z = i * Math.PI / 3;
  }

  box('WarningPlateFrame', 0.56, 0.24, 0.044, steel, 0.32, 1.37, 1.05);
  box('WarningPlate', 0.49, 0.17, 0.012, yellow, 0.32, 1.37, 1.076);
  for (let i = -1; i <= 1; i++) {
    const stripe = box(`WarningStripe_${i}`, 0.047, 0.162, 0.004, steel,
      0.32 + i * 0.118, 1.37, 1.084);
    stripe.rotation.z = -0.53;
  }

  return group;
}
window.WUESTE_ASSETS.sedimentTank = createSedimentTank;
})();

// ---- maintenance-ramp.js (createMaintenanceRamp) ----
(function () {
'use strict';
const THREE = window.THREE;
const PALETTE = {
  concrete: [139, 130, 114],
  sand: [183, 155, 111],
  rust: [126, 66, 39],
  steel: [67, 77, 84],
  yellow: [224, 178, 43],
};

function hashString(text) {
  let hash = 2166136261;
  for (let i = 0; i < text.length; i++) {
    hash = Math.imul(hash ^ text.charCodeAt(i), 16777619);
  }
  return hash >>> 0;
}

function makeNoise(seed) {
  function cell(x, y) {
    let h = seed ^ Math.imul(x, 374761393) ^ Math.imul(y, 668265263);
    h = Math.imul(h ^ (h >>> 13), 1274126177);
    return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
  }

  function smooth(x, y) {
    const ix = Math.floor(x);
    const iy = Math.floor(y);
    const fx = x - ix;
    const fy = y - iy;
    const sx = fx * fx * (3 - 2 * fx);
    const sy = fy * fy * (3 - 2 * fy);
    const a = THREE.MathUtils.lerp(cell(ix, iy), cell(ix + 1, iy), sx);
    const b = THREE.MathUtils.lerp(cell(ix, iy + 1), cell(ix + 1, iy + 1), sx);
    return THREE.MathUtils.lerp(a, b, sy);
  }

  return { cell, smooth };
}

function mixColor(a, b, t) {
  return [
    THREE.MathUtils.lerp(a[0], b[0], t),
    THREE.MathUtils.lerp(a[1], b[1], t),
    THREE.MathUtils.lerp(a[2], b[2], t),
  ];
}

function makeMaterial(name, width, height, sample) {
  const colors = new Uint8ClampedArray(width * height * 4);
  const surface = new Uint8ClampedArray(colors.length);

  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const { color, grain, roughness, metalness } = sample(
        (x + 0.5) / width,
        (y + 0.5) / height,
        x,
        y,
      );
      const i = (y * width + x) * 4;
      colors[i] = color[0] + grain;
      colors[i + 1] = color[1] + grain;
      colors[i + 2] = color[2] + grain;
      colors[i + 3] = 255;

      // MeshStandardMaterial liest Rauheit aus Grün und Metallanteil aus Blau.
      surface[i] = 255;
      surface[i + 1] = 255 * roughness;
      surface[i + 2] = 255 * metalness;
      surface[i + 3] = 255;
    }
  }

  function texture(data, suffix, colorSpace) {
    const map = new THREE.DataTexture(
      new Uint8Array(data.buffer),
      width,
      height,
      THREE.RGBAFormat,
    );
    map.name = `${name}_${suffix}`;
    map.colorSpace = colorSpace;
    map.magFilter = THREE.LinearFilter;
    map.minFilter = THREE.LinearMipmapLinearFilter;
    map.generateMipmaps = true;
    map.anisotropy = 4;
    map.needsUpdate = true;
    return map;
  }

  const map = texture(colors, 'Albedo', THREE.SRGBColorSpace);
  const materialMap = texture(surface, 'RoughnessMetalness', THREE.NoColorSpace);

  return new THREE.MeshStandardMaterial({
    name,
    map,
    roughness: 1,
    roughnessMap: materialMap,
    metalness: 1,
    metalnessMap: materialMap,
  });
}

function makeMesh(name, faces, material) {
  const positions = [];
  const uvs = [];
  const indices = [];

  for (const face of faces) {
    const offset = positions.length / 3;
    for (const [x, y, z, u, v] of face) {
      positions.push(x, y, z);
      uvs.push(u, v);
    }
    indices.push(offset, offset + 1, offset + 2);
    if (face.length === 4) indices.push(offset, offset + 2, offset + 3);
  }

  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  geometry.computeBoundingBox();
  geometry.computeBoundingSphere();

  const mesh = new THREE.Mesh(geometry, material);
  mesh.name = name;
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  return mesh;
}

/**
 * 4 m breit, 1 m hoch, 8 m lang. Die Rampe steigt in Richtung −Z:
 * Einstieg bei (0, 0, 4), oberer Anschluss bei (0, 1, −4).
 * Varianten ändern nur die Oberflächenabnutzung, nicht die Geometrie.
 */
function createMaintenanceRamp(variant = 'a') {
  const key = String(variant);
  const group = new THREE.Group();
  group.name = `DesertWasteland_MaintenanceRamp_${key}`;
  const { cell, smooth } = makeNoise(hashString(key));

  const deckMaterial = makeMaterial('MaintenanceRamp_Deck', 256, 512, (u, v, x, y) => {
    const across = u * 4;
    const along = v * 8;
    const edge = Math.min(across, 4 - across);
    const patch = smooth(across * 1.7 + 3, along * 1.4);
    const grit = cell(x, y + 1000);
    const grain = (grit - 0.5) * 19;
    const dust = THREE.MathUtils.clamp(
      patch * 0.48 + 0.22 * (1 - Math.min(edge, 1)),
      0,
      0.8,
    );

    let color = mixColor(PALETTE.concrete, PALETTE.sand, dust);
    let roughness = 0.9;
    let metalness = 0;

    if (edge < 0.18) {
      const corrosion = THREE.MathUtils.clamp(
        (smooth(across * 32, along * 6 + 27) - 0.42) * 1.8,
        0,
        0.85,
      );
      color = mixColor(PALETTE.steel, PALETTE.rust, corrosion);
      roughness = 0.53 + 0.35 * corrosion;
      metalness = 0.72 * (1 - corrosion);

      const joint = Math.abs(along - Math.round(along / 2) * 2);
      if (joint < 0.018 && along > 0.1 && along < 7.9) {
        color = mixColor(color, [29, 31, 31], 0.68);
      }

      const boltY = (along % 0.5) - 0.25;
      const boltRadius = Math.hypot(edge - 0.09, boltY);
      if (boltRadius < 0.047) {
        color = mixColor(color, PALETTE.rust, 0.65);
        if (boltRadius < 0.027) {
          color = mixColor(PALETTE.steel, [141, 142, 132], 0.5);
          roughness = 0.48;
          metalness = 0.65;
        }
      }
    } else if (edge > 0.23 && edge < 0.33 && along > 0.12 && along < 7.88) {
      const dash = (along - 0.12) % 1.0;
      const wear = smooth(across * 55 + 17, along * 48);
      if (dash < 0.64 && wear * 0.7 + grit * 0.3 > 0.26) {
        color = mixColor(PALETTE.yellow, PALETTE.sand, dust * 0.48);
        roughness = 0.77;
      }
    }

    return { color, grain, roughness, metalness };
  });

  const shellMaterial = makeMaterial('MaintenanceRamp_Concrete', 512, 128, (u, v, x, y) => {
    const patch = smooth(u * 11 + 60, v * 4);
    const streak = smooth(u * 61 + 81, v * 2.1 + 9);
    const footDust = (1 - v) ** 2;
    const dust = THREE.MathUtils.clamp(patch * 0.36 + footDust * 0.43, 0, 0.8);
    const rust = Math.max(0, streak - 0.65) * (0.34 + v * 0.9);
    let color = mixColor(PALETTE.concrete, PALETTE.sand, dust);
    color = mixColor(color, PALETTE.rust, rust);

    return {
      color,
      grain: (cell(x + 900, y + 2000) - 0.5) * 21,
      roughness: 0.91,
      metalness: 0,
    };
  });

  // Oberseite: ein durchgehendes Rechteck ohne vorstehende Kanten.
  const deck = makeMesh('MaintenanceRamp_WalkableDeck', [
    [
      [-2, 0,  4, 0, 0],
      [ 2, 0,  4, 1, 0],
      [ 2, 1, -4, 1, 1],
      [-2, 1, -4, 0, 1],
    ],
  ], deckMaterial);
  deck.userData.walkable = true;

  // Geschlossener Keilkörper. Am Einstieg fallen Ober- und Unterkante zusammen.
  const shell = makeMesh('MaintenanceRamp_ConcreteShell', [
    // Unterseite: y = 0.
    [
      [-2, 0,  4, 0, 0],
      [-2, 0, -4, 1, 0],
      [ 2, 0, -4, 1, 1],
      [ 2, 0,  4, 0, 1],
    ],
    // Linke Seite.
    [
      [-2, 0,  4, 0, 0],
      [-2, 1, -4, 1, 1],
      [-2, 0, -4, 1, 0],
    ],
    // Rechte Seite.
    [
      [ 2, 0,  4, 1, 0],
      [ 2, 0, -4, 0, 0],
      [ 2, 1, -4, 0, 1],
    ],
    // Stirnseite am oberen Anschluss.
    [
      [-2, 0, -4, 0, 0],
      [-2, 1, -4, 0, 1],
      [ 2, 1, -4, 1, 1],
      [ 2, 0, -4, 1, 0],
    ],
  ], shellMaterial);

  group.add(deck, shell);
  return group;
}
window.WUESTE_ASSETS.maintenanceRamp = createMaintenanceRamp;
})();

// ---- catwalk-module.js (createCatwalkModule) ----
(function () {
'use strict';
const THREE = window.THREE;
/**
 * Stählernes Laufstegmodul ohne Geländer, Maße in Metern.
 * X/Z: −2 bis +2 · Unterseite: y = 0 · Lauffläche: y = 1
 */
function createCatwalkModule(variant = 'a') {
  const label = String(variant);
  const group = new THREE.Group();
  group.name = `CatwalkModule_${label}`;

  let seed = 2166136261;
  for (let i = 0; i < label.length; i++) {
    seed = Math.imul(seed ^ label.charCodeAt(i), 16777619);
  }

  function hash(x, y, salt) {
    let h = seed ^ salt ^ Math.imul(x, 374761393) ^ Math.imul(y, 668265263);
    h = Math.imul(h ^ (h >>> 13), 1274126177);
    return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
  }

  const lerp = (a, b, t) => a + (b - a) * t;
  const smooth = (t) => t * t * (3 - 2 * t);
  const clamp = (t) => Math.max(0, Math.min(1, t));

  function noise(u, v, cells, salt) {
    const x = u * cells;
    const y = v * cells;
    const ix = Math.floor(x);
    const iy = Math.floor(y);
    const nx = (ix + 1) % cells;
    const ny = (iy + 1) % cells;
    const tx = smooth(x - ix);
    const ty = smooth(y - iy);

    return lerp(
      lerp(hash(ix, iy, salt), hash(nx, iy, salt), tx),
      lerp(hash(ix, ny, salt), hash(nx, ny, salt), tx),
      ty,
    );
  }

  const palette = {
    concrete: [139, 135, 123],
    sand: [181, 150, 103],
    rust: [142, 70, 39],
    slate: [65, 77, 85],
    dark: [36, 40, 43],
    yellow: [235, 179, 35],
  };

  const size = 128;
  const steelPixels = new Uint8Array(size * size * 4);
  const paintPixels = new Uint8Array(size * size * 4);
  const roughPixels = new Uint8Array(size * size * 4);

  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const u = (x + 0.5) / size;
      const v = (y + 0.5) / size;
      const i = (y * size + x) * 4;
      const grain = hash(x, y, 71);
      const oxide = 0.68 * noise(u, v, 8, 11) + 0.32 * noise(u, v, 32, 23);
      const rust = smooth(clamp((oxide - 0.56) / 0.24));
      const dust = 0.42 * smooth(clamp((noise(u, v, 8, 37) - 0.28) / 0.56));
      const chips = smooth(clamp((noise(u, v, 32, 53) + 0.30 * grain - 0.80) / 0.22));
      const stripe = ((4 * u + 2 * v) % 1) < 0.55 ? palette.yellow : palette.dark;

      for (let c = 0; c < 3; c++) {
        const powder = lerp(palette.concrete[c], palette.sand[c], 0.60);
        const bare = lerp(palette.slate[c], palette.rust[c], rust);
        const steel = lerp(bare, powder, dust) + (grain - 0.5) * 14;
        const paint = lerp(stripe[c], powder, dust * 0.55) + (grain - 0.5) * 12;
        steelPixels[i + c] = Math.round(clamp(steel / 255) * 255);
        paintPixels[i + c] = Math.round(clamp(lerp(paint, steel, chips) / 255) * 255);
        roughPixels[i + c] = Math.round(255 * clamp(0.56 + rust * 0.29 + dust * 0.22));
      }

      steelPixels[i + 3] = paintPixels[i + 3] = roughPixels[i + 3] = 255;
    }
  }

  function makeTexture(name, pixels, colorSpace) {
    const texture = new THREE.DataTexture(pixels, size, size, THREE.RGBAFormat);
    texture.name = `${group.name}_${name}`;
    texture.colorSpace = colorSpace;
    texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
    texture.magFilter = THREE.LinearFilter;
    texture.minFilter = THREE.LinearMipmapLinearFilter;
    texture.generateMipmaps = true;
    texture.needsUpdate = true;
    return texture;
  }

  const roughnessMap = makeTexture('Roughness', roughPixels, THREE.NoColorSpace);
  const steel = new THREE.MeshStandardMaterial({
    name: 'Verwitterter Schieferstahl',
    map: makeTexture('Steel', steelPixels, THREE.SRGBColorSpace),
    roughnessMap,
    roughness: 1,
    metalness: 0.55,
  });
  const warning = new THREE.MeshStandardMaterial({
    name: 'Abgeriebene Warnmarkierung',
    map: makeTexture('WarningPaint', paintPixels, THREE.SRGBColorSpace),
    roughnessMap,
    roughness: 1,
    metalness: 0.18,
  });

  // BoxGeometry: +X, −X, +Y, −Y, +Z, −Z. Nur die Oberseite ist lackiert.
  const markedTop = [steel, steel, warning, steel, steel, steel];
  const geometries = new Map();

  function boxGeometry(w, h, d) {
    const key = `${w}/${h}/${d}`;
    if (!geometries.has(key)) {
      geometries.set(key, new THREE.BoxGeometry(w, h, d));
    }
    return geometries.get(key);
  }

  function box(name, w, h, d, x, y, z, material = steel) {
    const mesh = new THREE.Mesh(boxGeometry(w, h, d), material);
    mesh.name = name;
    mesh.position.set(x, y, z);
    mesh.castShadow = mesh.receiveShadow = true;
    group.add(mesh);
    return mesh;
  }

  const flange = 0.1875;
  const edge = 2 - flange / 2;
  const inner = 4 - 2 * flange;
  const panel = (inner - flange) / 2;
  const center = (panel + flange) / 2;
  const capHeight = 0.125;
  const capY = 1 - capHeight / 2;
  const web = 0.0625;

  function beam(name, axis, run, x, z, bottom, segmentedTop = false) {
    const part = (suffix, length, height, width, y, offset = 0, material = steel) => {
      return axis === 'x'
        ? box(`${name}_${suffix}`, length, height, width, x + offset, y, z, material)
        : box(`${name}_${suffix}`, width, height, length, x, y, z + offset, material);
    };

    part('Untergurt', run, capHeight, flange, bottom + capHeight / 2);
    const webBottom = bottom + capHeight;
    const webTop = 1 - capHeight;
    part('Steg', run, webTop - webBottom, web, (webTop + webBottom) / 2);

    if (segmentedTop) {
      // Drei bündige Segmente statt aufgesetzter Markierungsbleche.
      part('Obergurt_Mitte', run - 1, capHeight, flange, capY);
      part('Markierung_L', 0.5, capHeight, flange, capY, -run / 2 + 0.25, markedTop);
      part('Markierung_R', 0.5, capHeight, flange, capY, run / 2 - 0.25, markedTop);
    } else {
      part('Obergurt', run, capHeight, flange, capY);
    }
  }

  beam('Stirntraeger_N', 'x', 4, 0, -edge, 0, true);
  beam('Stirntraeger_S', 'x', 4, 0, edge, 0, true);
  beam('Laengstraeger_W', 'z', inner, -edge, 0, 0);
  beam('Laengstraeger_O', 'z', inner, edge, 0, 0);
  beam('Mitteltraeger', 'z', inner, 0, 0, 0.375);
  beam('Quertraeger_W', 'x', panel, -center, 0, 0.375);
  beam('Quertraeger_O', 'x', panel, center, 0, 0.375);

  // Vier offene Rostfelder: Tragstäbe oben bündig, Querstäbe leicht versenkt.
  const barsPerPanel = 21;
  const tiesPerPanel = 7;
  const bars = new THREE.InstancedMesh(
    boxGeometry(0.032, capHeight, panel), steel, 4 * barsPerPanel,
  );
  const ties = new THREE.InstancedMesh(
    boxGeometry(panel, 0.03125, 0.026), steel, 4 * tiesPerPanel,
  );
  bars.name = 'Gitterrost_Tragstaebe';
  ties.name = 'Gitterrost_Querstaebe';

  const matrix = new THREE.Matrix4();
  let barIndex = 0;
  let tieIndex = 0;

  for (const x of [-center, center]) {
    for (const z of [-center, center]) {
      for (let i = 0; i < barsPerPanel; i++) {
        const offset = ((i + 0.5) / barsPerPanel - 0.5) * panel;
        matrix.makeTranslation(x + offset, capY, z);
        bars.setMatrixAt(barIndex++, matrix);
      }

      for (let i = 0; i < tiesPerPanel; i++) {
        const offset = ((i + 0.5) / tiesPerPanel - 0.5) * panel;
        matrix.makeTranslation(x, 0.96875, z + offset);
        ties.setMatrixAt(tieIndex++, matrix);
      }
    }
  }

  for (const mesh of [bars, ties]) {
    mesh.instanceMatrix.needsUpdate = true;
    mesh.computeBoundingBox();
    mesh.computeBoundingSphere();
    mesh.castShadow = mesh.receiveShadow = true;
    group.add(mesh);
  }

  // Diagonalstreben unterhalb des Rosts, an den Stegen der Träger.
  const up = new THREE.Vector3(0, 1, 0);
  function brace(name, from, to) {
    const delta = new THREE.Vector3().subVectors(to, from);
    const length = delta.length();
    const mid = new THREE.Vector3().addVectors(from, to).multiplyScalar(0.5);
    const mesh = box(name, 0.065, length, 0.065, mid.x, mid.y, mid.z);
    mesh.quaternion.setFromUnitVectors(up, delta.divideScalar(length));
  }

  for (const side of [-1, 1]) {
    for (const end of [-1, 1]) {
      brace(
        `Diagonalstrebe_${side}_${end}`,
        new THREE.Vector3(side * (edge - web / 2), 0.29, end * 1.70),
        new THREE.Vector3(side * web / 2, 0.68, end * 0.11),
      );
    }
  }

  return group;
}
window.WUESTE_ASSETS.catwalkModule = createCatwalkModule;
})();

// ---- catwalk-railing.js (createCatwalkRailing) ----
(function () {
'use strict';
const THREE = window.THREE;
const LENGTH = 4;
const HEIGHT = 1;
const DEPTH = 0.15;

const FOOT_HEIGHT = 0.018;
const HANDRAIL_HEIGHT = 0.062;
const POST_X = [-1.9, -0.64, 0.64, 1.9];

const PALETTE = {
  steel: 0x4b5352,
  rust: 0x9c5136,
  sand: 0xc6a171,
  yellow: 0xc4a34f,
};

const boxCache = new Map();
let materials;
let boltGeometry;

function hash(x, y, seed) {
  let h = Math.imul(x + 1, 0x45d9f3b)
    ^ Math.imul(y + 1, 0x119de1f3)
    ^ seed;
  h = Math.imul(h ^ (h >>> 16), 0x45d9f3b);
  return ((h ^ (h >>> 16)) >>> 0) / 0xffffffff;
}

// Periodisches Wertrauschen: Die Textur lässt sich ohne sichtbare Naht kacheln.
function noise(u, v, cells, seed) {
  const x = u * cells;
  const y = v * cells;
  const x0 = Math.floor(x);
  const y0 = Math.floor(y);
  const x1 = (x0 + 1) % cells;
  const y1 = (y0 + 1) % cells;
  const dx = x - x0;
  const dy = y - y0;
  const sx = dx * dx * (3 - 2 * dx);
  const sy = dy * dy * (3 - 2 * dy);
  const { lerp } = THREE.MathUtils;

  return lerp(
    lerp(hash(x0, y0, seed), hash(x1, y0, seed), sx),
    lerp(hash(x0, y1, seed), hash(x1, y1, seed), sx),
    sy,
  );
}

function makeTexture(data, size, colorSpace) {
  const texture = new THREE.DataTexture(data, size, size, THREE.RGBAFormat);
  texture.colorSpace = colorSpace;
  texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
  texture.magFilter = THREE.LinearFilter;
  texture.minFilter = THREE.LinearMipmapLinearFilter;
  texture.generateMipmaps = true;
  texture.needsUpdate = true;
  return texture;
}

function makeWeatheredMaterial(name, painted) {
  const size = 128;
  const color = new Uint8Array(size * size * 4);
  const roughness = new Uint8Array(color.length);
  const { clamp, lerp } = THREE.MathUtils;

  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const u = (x + 0.5) / size;
      const v = (y + 0.5) / size;
      const patches = noise(u, v, 7, 41);
      const flecks = noise(u, v, 34, 97);
      const grain = hash(x, y, 173);

      const chips = painted ? clamp((patches * 0.45 + flecks * 0.55 - 0.62) * 4, 0, 1) : 0;
      const rust = clamp((patches * 0.75 + flecks * 0.25 - 0.60) * 2.8, 0, 0.82)
        * (painted ? 0.18 + chips * 0.82 : 1);
      const dust = clamp((noise(u, v, 5, 211) - 0.38) * 0.56, 0, 0.32);
      const tone = 0.89 + flecks * 0.16 + grain * 0.09;
      const i = (y * size + x) * 4;
      const matte = Math.round(clamp(0.72 + dust * 0.35 + rust * 0.2, 0, 1) * 255);

      for (let c = 0; c < 3; c++) {
        const shift = (2 - c) * 8;
        const steel = (PALETTE.steel >> shift) & 255;
        const yellow = (PALETTE.yellow >> shift) & 255;
        const oxide = (PALETTE.rust >> shift) & 255;
        const sand = (PALETTE.sand >> shift) & 255;
        const base = painted ? lerp(yellow, steel, chips) : steel;
        color[i + c] = Math.round(clamp(lerp(lerp(base, oxide, rust), sand, dust) * tone, 0, 255));
        roughness[i + c] = matte;
      }

      color[i + 3] = roughness[i + 3] = 255;
    }
  }

  return new THREE.MeshStandardMaterial({
    name,
    map: makeTexture(color, size, THREE.SRGBColorSpace),
    roughnessMap: makeTexture(roughness, size, THREE.NoColorSpace),
    roughness: 1,
    metalness: painted ? 0.12 : 0.38,
  });
}

function getBox(width, height, depth) {
  const key = `${width}:${height}:${depth}`;
  if (boxCache.has(key)) return boxCache.get(key);

  const geometry = new THREE.BoxGeometry(width, height, depth);
  const uv = geometry.getAttribute('uv');
  // BoxGeometry: +X, -X, +Y, -Y, +Z, -Z. Eine Kachel deckt 0,30 m ab.
  const faceSizes = [
    [depth, height], [depth, height],
    [width, depth], [width, depth],
    [width, height], [width, height],
  ];

  for (let face = 0; face < faceSizes.length; face++) {
    const [uSize, vSize] = faceSizes[face];
    for (let i = face * 4; i < face * 4 + 4; i++) {
      uv.setXY(i, uv.getX(i) * uSize / 0.30, uv.getY(i) * vSize / 0.30);
    }
  }
  uv.needsUpdate = true;
  boxCache.set(key, geometry);
  return geometry;
}

function createCatwalkRailing(variant = 'a') {
  const isB = variant === 'b';
  materials ??= {
    steel: makeWeatheredMaterial('Schieferstahl · Rost und Sand', false),
    yellow: makeWeatheredMaterial('Verblichenes Signalgelb', true),
    bolts: new THREE.MeshStandardMaterial({
      name: 'Schieferstahl · Schraubenköpfe',
      color: PALETTE.steel,
      metalness: 0.48,
      roughness: 0.79,
    }),
  };
  boltGeometry ??= new THREE.CylinderGeometry(0.009, 0.009, 0.010, 6);

  const group = new THREE.Group();
  group.name = `DesertWasteland_CatwalkRailing_${isB ? 'B' : 'A'}`;

  function attach(mesh, name) {
    mesh.name = name;
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    group.add(mesh);
  }

  function addBox(name, material, x, y, width, height, depth) {
    const mesh = new THREE.Mesh(getBox(width, height, depth), material);
    mesh.position.set(x, y, 0);
    attach(mesh, name);
  }

  function addBatch(name, geometry, material, positions) {
    const mesh = new THREE.InstancedMesh(geometry, material, positions.length);
    const matrix = new THREE.Matrix4();
    positions.forEach(([x, y, z], i) => {
      mesh.setMatrixAt(i, matrix.makeTranslation(x, y, z));
    });
    mesh.instanceMatrix.needsUpdate = true;
    mesh.computeBoundingSphere();
    attach(mesh, name);
  }

  const postHeight = HEIGHT - HANDRAIL_HEIGHT - FOOT_HEIGHT;
  addBatch('Fußplatten', getBox(0.18, FOOT_HEIGHT, DEPTH), materials.steel,
    POST_X.map((x) => [x, FOOT_HEIGHT / 2, 0]));
  addBatch('Pfosten', getBox(0.06, postHeight, 0.06), materials.steel,
    POST_X.map((x) => [x, FOOT_HEIGHT + postHeight / 2, 0]));

  const boltPositions = [];
  for (const x of POST_X) {
    for (const dx of [-0.059, 0.059]) {
      for (const z of [-0.049, 0.049]) {
        boltPositions.push([x + dx, FOOT_HEIGHT + 0.005, z]);
      }
    }
  }
  addBatch('Ankerschrauben', boltGeometry, materials.bolts, boltPositions);

  addBox('Knieholm', materials.steel, 0, 0.54, 3.96, 0.044, 0.046);
  addBox('Fußleiste', materials.steel, 0, 0.115, 3.96, 0.13, 0.032);

  // A markiert beide Enden, B die Mitte. Die Segmente stoßen bündig aneinander.
  const left = -LENGTH / 2;
  const right = LENGTH / 2;
  const segments = isB
    ? [[left, -0.24, false], [-0.24, 0.24, true], [0.24, right, false]]
    : [[left, -1.68, true], [-1.68, 1.68, false], [1.68, right, true]];

  segments.forEach(([x0, x1, marked], i) => {
    addBox(
      `Handlauf_${i + 1}`,
      marked ? materials.yellow : materials.steel,
      (x0 + x1) / 2,
      HEIGHT - HANDRAIL_HEIGHT / 2,
      x1 - x0,
      HANDRAIL_HEIGHT,
      0.068,
    );
  });

  return group;
}
window.WUESTE_ASSETS.catwalkRailing = createCatwalkRailing;
})();

// ---- pump-tower.js (createPumpTower) ----
(function () {
'use strict';
const THREE = window.THREE;
function createPumpTower(variant = 'a') {
  const isB = String(variant).toLowerCase() === 'b';
  const tower = new THREE.Group();
  tower.name = `PumpTower_${isB ? 'b' : 'a'}`;

  // Meter: x = Breite, y = Höhe, z = Tiefe. Vorderseite ist +Z.
  // Das Fundament belegt 6 × 6 m; der Deckel des Signallichts endet bei y = 11.
  const boxGeometry = new THREE.BoxGeometry(1, 1, 1);
  const cylinderGeometry = new THREE.CylinderGeometry(1, 1, 1, 24);
  const sphereGeometry = new THREE.SphereGeometry(1, 24, 16);
  const up = new THREE.Vector3(0, 1, 0);
  let parent = tower;
  let seed = isB ? 0x143c0f2b : 0x24b602cd;

  function random() {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  }

  // Periodisches Wertrauschen: Die Texturen kacheln ohne sichtbare Naht.
  function noiseField(size) {
    const grid = Float32Array.from({ length: size * size }, random);
    const lerp = (a, b, t) => a + (b - a) * t;
    const smooth = (t) => t * t * (3 - 2 * t);
    const at = (x, y) => grid[(y % size) * size + (x % size)];
    return (u, v) => {
      const x = u * size;
      const y = v * size;
      const i = Math.floor(x);
      const j = Math.floor(y);
      const a = smooth(x - i);
      const b = smooth(y - j);
      return lerp(
        lerp(at(i, j), at(i + 1, j), a),
        lerp(at(i, j + 1), at(i + 1, j + 1), a),
        b,
      );
    };
  }

  function weathered(color, roughness, metalness, wear, bumpScale) {
    const size = 128;
    const broad = noiseField(5);
    const fine = noiseField(23);
    const data = new Uint8Array(size * size * 4);

    for (let y = 0; y < size; y++) {
      for (let x = 0; x < size; x++) {
        const u = x / size;
        const v = y / size;
        const clouds = broad(u, v);
        const pits = fine(u, v);
        const grain = random();
        const value = 1 - wear * (
          0.48 * clouds + 0.26 * pits + 0.16 * grain +
          (grain > 0.97 ? 0.10 : 0)
        );
        const i = (y * size + x) * 4;
        data[i] = data[i + 1] = data[i + 2] = Math.round(value * 255);
        data[i + 3] = 255;
      }
    }

    const texture = new THREE.DataTexture(data, size, size);
    texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
    texture.generateMipmaps = true;
    texture.minFilter = THREE.LinearMipmapLinearFilter;
    texture.magFilter = THREE.LinearFilter;
    texture.needsUpdate = true;

    return new THREE.MeshStandardMaterial({
      color, roughness, metalness, map: texture, bumpMap: texture, bumpScale,
    });
  }

  const concrete = weathered(0xa59d8b, 0.96, 0, 0.42, 0.026);
  const sand = weathered(0xb7a27a, 1, 0, 0.29, 0.013);
  const slate = weathered(isB ? 0x505c5f : 0x434e55, 0.82, 0.38, 0.38, 0.015);
  const rust = weathered(isB ? 0x955335 : 0xa15937, 0.92, 0.19, 0.53, 0.024);
  const yellow = weathered(0xd6a332, 0.78, 0.17, 0.48, 0.013);
  const dark = weathered(0x24282a, 0.89, 0.25, 0.29, 0.009);
  const bare = weathered(0x777873, 0.66, 0.54, 0.31, 0.009);
  const dial = new THREE.MeshStandardMaterial({ color: 0xd7c8a3, roughness: 0.75 });
  const glow = new THREE.MeshStandardMaterial({
    color: 0xf7a347,
    emissive: 0xff601b,
    emissiveIntensity: 1.8,
    roughness: 0.36,
  });

  function section(name) {
    parent = new THREE.Group();
    parent.name = name;
    tower.add(parent);
  }

  function mesh(geometry, material, x = 0, y = 0, z = 0) {
    const object = new THREE.Mesh(geometry, material);
    object.position.set(x, y, z);
    object.castShadow = true;
    object.receiveShadow = true;
    parent.add(object);
    return object;
  }

  function box(x, y, z, w, h, d, material) {
    const object = mesh(boxGeometry, material, x, y, z);
    object.scale.set(w, h, d);
    return object;
  }

  function cylinder(x, y, z, radius, height, material, axis = 'y') {
    const object = mesh(cylinderGeometry, material, x, y, z);
    object.scale.set(radius, height, radius);
    if (axis === 'x') object.rotation.z = -Math.PI / 2;
    if (axis === 'z') object.rotation.x = Math.PI / 2;
    return object;
  }

  function ellipsoid(x, y, z, rx, ry, rz, material) {
    const object = mesh(sphereGeometry, material, x, y, z);
    object.scale.set(rx, ry, rz);
    return object;
  }

  function bar(a, b, width, depth, material) {
    const start = new THREE.Vector3(...a);
    const end = new THREE.Vector3(...b);
    const direction = end.clone().sub(start);
    const center = start.lerp(end, 0.5);
    const object = box(
      center.x, center.y, center.z, width, direction.length(), depth, material,
    );
    object.quaternion.setFromUnitVectors(up, direction.normalize());
    return object;
  }

  function pipe(points, radius, bend, material) {
    const corners = points.map((point) => new THREE.Vector3(...point));
    const path = new THREE.CurvePath();
    let from = corners[0];

    for (let i = 1; i < corners.length - 1; i++) {
      const corner = corners[i];
      const before = corners[i - 1].clone().sub(corner);
      const after = corners[i + 1].clone().sub(corner);
      const trim = Math.min(bend, before.length() * 0.45, after.length() * 0.45);
      const entry = corner.clone().add(before.setLength(trim));
      const exit = corner.clone().add(after.setLength(trim));
      path.add(new THREE.LineCurve3(from, entry));
      path.add(new THREE.QuadraticBezierCurve3(entry, corner, exit));
      from = exit;
    }

    path.add(new THREE.LineCurve3(from, corners[corners.length - 1]));
    return mesh(new THREE.TubeGeometry(path, 64, radius, 12, false), material);
  }

  section('Fundament');
  box(0, 0.13, 0, 6, 0.26, 6, concrete);
  box(0, 0.30, 0, 5.78, 0.08, 5.78, sand);
  box(0, 0.40, 0, 4.86, 0.20, 4.55, concrete);

  for (const x of [-1.91, 1.91]) {
    for (const z of [-1.72, 1.72]) {
      box(x, 0.66, z, 0.74, 0.32, 0.74, concrete);
      box(x, 0.86, z, 0.57, 0.08, 0.57, rust);
      for (const dx of [-0.20, 0.20]) {
        for (const dz of [-0.20, 0.20]) {
          cylinder(x + dx, 0.93, z + dz, 0.047, 0.06, bare);
        }
      }
    }
  }

  section('Tragwerk und Wartungsdecks');
  for (const x of [-1.91, 1.91]) {
    for (const z of [-1.72, 1.72]) {
      box(x, 4.48, z, 0.29, 7.16, 0.29, slate);
      for (const y of [1.05, 3.16, 5.50, 7.76]) {
        box(x, y, z, 0.37, 0.16, 0.37, rust);
      }
    }

    for (const [low, high] of [[1.08, 3.13], [3.53, 5.48], [5.54, 7.73]]) {
      bar([x, low, -1.72], [x, high, 1.72], 0.14, 0.16, slate);
    }
  }

  bar([-1.91, 3.55, -1.72], [1.91, 7.74, -1.72], 0.17, 0.14, rust);
  bar([1.91, 3.55, -1.72], [-1.91, 7.74, -1.72], 0.17, 0.14, slate);

  for (const y of [3.33, 7.98]) {
    box(0, y, 0, 4.38, 0.18, 4.28, slate);
    box(0, y - 0.06, 2.10, 4.44, 0.25, 0.12, rust);
    for (const x of [-2.08, 2.08]) {
      box(x, y - 0.06, 0, 0.17, 0.25, 4.22, rust);
    }
    for (let i = 0; i < 13; i++) {
      box(-1.98 + i * 0.33, y + 0.095, 1.78, 0.035, 0.024, 0.54, bare);
    }

    // Die vordere Lücke rechts bleibt als Einstieg von der Leiter frei.
    const rail = (ax, az, bx, bz) => {
      for (const h of [0.46, 0.95]) {
        bar([ax, y + h, az], [bx, y + h, bz], 0.074, 0.074, yellow);
      }
    };
    rail(-2.06, -1.96, 2.06, -1.96);
    rail(-2.06, -1.96, -2.06, 2.02);
    rail(2.06, -1.96, 2.06, 2.02);
    rail(-2.06, 2.02, 1.06, 2.02);
    for (const [x, z] of [
      [-2.06, -1.96], [0, -1.96], [2.06, -1.96], [-2.06, 0], [2.06, 0],
      [-2.06, 2.02], [-0.52, 2.02], [1.06, 2.02], [2.06, 2.02],
    ]) {
      box(x, y + 0.53, z, 0.095, 0.96, 0.095, slate);
    }
  }

  section('Leiter');
  for (const x of [1.20, 1.85]) {
    box(x, 4.73, 2.34, 0.08, 8.42, 0.085, yellow);
    for (const y of [0.80, 2.17, 3.33, 5.48, 7.98]) {
      box(x, y, 2.20, 0.17, 0.10, 0.31, slate);
    }
  }
  for (let i = 0; i < 26; i++) {
    box(1.525, 0.67 + i * 0.31, 2.34, 0.64, 0.048, 0.066, bare);
  }

  section('Pumpe und Schwungrad');
  box(0.12, 0.60, 0.31, 2.46, 0.20, 1.96, slate);
  for (const x of [-0.53, 0.75]) {
    box(x, 0.94, 0.29, 0.36, 0.49, 1.41, rust);
  }
  cylinder(0.12, 1.62, 0.25, 0.68, 1.50, slate, 'z');
  cylinder(0.12, 1.62, 0.96, 0.75, 0.16, rust, 'z');
  cylinder(0.12, 1.62, 1.19, 0.18, 0.46, bare, 'z');

  const wx = 0.12;
  const wy = 1.62;
  const wz = 1.43;
  mesh(new THREE.TorusGeometry(0.72, 0.09, 10, 40), yellow, wx, wy, wz);
  for (let i = 0; i < 6; i++) {
    const angle = i * Math.PI / 3;
    bar(
      [wx, wy, wz],
      [wx + Math.cos(angle) * 0.72, wy + Math.sin(angle) * 0.72, wz],
      0.10, 0.11, rust,
    );
  }
  cylinder(wx, wy, wz, 0.23, 0.21, slate, 'z');
  cylinder(wx, wy, wz + 0.12, 0.10, 0.07, bare, 'z');

  section('Druckbehälter und Steigleitungen');
  const tankZ = -0.49;
  cylinder(0, 5.66, tankZ, 1.03, 3.73, slate);
  ellipsoid(0, 3.81, tankZ, 1.03, 0.39, 1.03, slate);
  ellipsoid(0, 7.51, tankZ, 1.03, 0.35, 1.03, slate);
  cylinder(0, 3.50, tankZ, 0.72, 0.25, rust);
  for (const y of [3.86, 5.26, 6.44, 7.45]) {
    cylinder(0, y, tankZ, 1.071, 0.095, rust);
  }

  pipe([
    [-0.45, 1.18, 0.40], [-2.47, 1.18, 0.40],
    [-2.47, 7.04, 0.40], [-2.47, 7.04, tankZ], [-0.94, 7.04, tankZ],
  ], 0.205, 0.36, rust);
  for (const y of [1.95, 3.25, 4.77, 6.18]) {
    cylinder(-2.47, y, 0.40, 0.29, 0.13, slate);
  }
  cylinder(-1.02, 7.04, tankZ, 0.30, 0.16, bare, 'x');

  pipe([
    [0.76, 5.88, -1.11], [1.48, 5.88, -1.11],
    [1.48, 0.89, -1.11], [0.68, 0.89, -1.11],
  ], 0.125, 0.28, bare);
  for (const y of [1.54, 3.50, 5.23]) {
    cylinder(1.48, y, -1.11, 0.18, 0.085, rust);
  }

  cylinder(0.12, 5.63, 0.62, 0.25, 0.24, dark, 'z');
  cylinder(0.12, 5.63, 0.752, 0.199, 0.027, dial, 'z');
  for (let i = 0; i < 7; i++) {
    const angle = Math.PI * (0.12 + i * 0.76 / 6);
    const x = 0.12 + Math.cos(angle) * 0.16;
    const y = 5.63 + Math.sin(angle) * 0.16;
    const mark = box(x, y, 0.77, 0.014, 0.029, 0.007, dark);
    mark.rotation.z = angle - Math.PI / 2;
  }
  bar([0.12, 5.63, 0.777], [0.21, 5.74, 0.777], 0.022, 0.012, rust);
  cylinder(0.12, 5.63, 0.781, 0.033, 0.014, dark, 'z');

  section('Hubwerk und Signallicht');
  box(-1.37, 9.12, -0.51, 0.33, 2.10, 0.38, slate);
  box(0.13, 10.19, -0.51, 3.62, 0.28, 0.43, slate);
  bar([1.65, 8.08, -0.51], [0.62, 10.13, -0.51], 0.21, 0.25, rust);
  bar([-1.37, 8.15, 0.97], [-1.37, 10.08, -0.51], 0.17, 0.19, slate);
  box(0.80, 9.94, -0.51, 0.63, 0.20, 0.55, yellow);
  cylinder(0.80, 9.73, -0.51, 0.19, 0.40, dark, 'z');
  cylinder(0.80, 9.73, -0.29, 0.22, 0.055, rust, 'z');
  bar([0.80, 9.71, -0.42], [0.80, 8.48, -0.42], 0.037, 0.037, dark);
  box(0.80, 8.41, -0.42, 0.27, 0.19, 0.23, yellow);

  cylinder(-1.37, 10.40, -0.51, 0.25, 0.16, dark);
  cylinder(-1.37, 10.63, -0.51, 0.17, 0.36, glow);
  for (let i = 0; i < 4; i++) {
    const angle = i * Math.PI / 2 + Math.PI / 4;
    cylinder(
      -1.37 + Math.cos(angle) * 0.198, 10.64,
      -0.51 + Math.sin(angle) * 0.198, 0.022, 0.47, slate,
    );
  }
  cylinder(-1.37, 10.94, -0.51, 0.235, 0.12, rust);

  section('Kennschild P-13');
  const width = 128;
  const height = 64;
  const pixels = new Uint8Array(width * height * 4);
  const glyphs = {
    P: ['1110', '1001', '1001', '1110', '1000', '1000', '1000'],
    '-': ['0000', '0000', '0000', '1111', '0000', '0000', '0000'],
    1: ['0100', '1100', '0100', '0100', '0100', '0100', '1110'],
    3: ['1110', '0001', '0001', '0110', '0001', '0001', '1110'],
  };

  function paint(x, y, r, g, b) {
    const i = ((height - 1 - y) * width + x) * 4;
    const dust = random() < 0.045 ? 0.72 : 1;
    pixels[i] = Math.round(r * dust);
    pixels[i + 1] = Math.round(g * dust);
    pixels[i + 2] = Math.round(b * dust);
    pixels[i + 3] = 255;
  }

  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const border = x < 3 || x >= width - 3 || y < 3 || y >= height - 3;
      const stripe = y >= 52 && (x + y) % 20 < 10;
      if (border) paint(x, y, 135, 132, 113);
      else if (stripe) paint(x, y, 204, 153, 51);
      else paint(x, y, 40, 47, 49);
    }
  }

  [...'P-13'].forEach((char, index) => {
    glyphs[char].forEach((row, gy) => {
      [...row].forEach((bit, gx) => {
        if (bit !== '1') return;
        for (let dy = 0; dy < 5; dy++) {
          for (let dx = 0; dx < 5; dx++) {
            paint(16 + index * 25 + gx * 5 + dx, 11 + gy * 5 + dy, 224, 211, 172);
          }
        }
      });
    });
  });

  const signTexture = new THREE.DataTexture(pixels, width, height);
  signTexture.colorSpace = THREE.SRGBColorSpace;
  signTexture.generateMipmaps = true;
  signTexture.minFilter = THREE.LinearMipmapLinearFilter;
  signTexture.magFilter = THREE.NearestFilter;
  signTexture.needsUpdate = true;
  const signMaterial = new THREE.MeshStandardMaterial({
    map: signTexture, roughness: 0.88, metalness: 0.12,
  });

  box(-0.52, 8.67, 2.086, 1.86, 0.95, 0.085, rust);
  const sign = mesh(new THREE.PlaneGeometry(1.80, 0.90), signMaterial, -0.52, 8.67, 2.131);
  sign.castShadow = false;
  for (const x of [-1.354, 0.314]) {
    for (const y of [8.27, 9.07]) {
      cylinder(x, y, 2.147, 0.024, 0.026, bare, 'z');
    }
  }

  return tower;
}
window.WUESTE_ASSETS.pumpTower = createPumpTower;
})();

// ---- scrap-pile.js (createScrapPile) ----
(function () {
'use strict';
const THREE = window.THREE;
function createScrapPile(variant = 'a') {
  const key = String(variant);
  const group = new THREE.Group();
  group.name = `ScrapPile_${key}`;

  const pile = new THREE.Group();
  pile.name = 'Gitter, Bleche und Schutt';
  group.add(pile);

  let seed = 2166136261;
  for (let i = 0; i < key.length; i++) {
    seed = Math.imul(seed ^ key.charCodeAt(i), 16777619);
  }

  function hash(n) {
    n = Math.imul(n ^ (n >>> 16), 0x7feb352d);
    n = Math.imul(n ^ (n >>> 15), 0x846ca68b);
    return ((n ^ (n >>> 16)) >>> 0) / 4294967296;
  }

  let index = 0;
  const random = () => hash(seed + ++index);
  const range = (min, max) => min + (max - min) * random();
  const mix = (a, b, t) => a + (b - a) * t;
  const smooth = (t) => t * t * (3 - 2 * t);

  function noise(u, v, cols, rows, salt) {
    const x = u * cols;
    const y = v * rows;
    const ix = Math.floor(x);
    const iy = Math.floor(y);
    const tx = smooth(x - ix);
    const ty = smooth(y - iy);
    const value = (a, b) =>
      hash(seed ^ salt ^ Math.imul(a % cols, 73856093) ^
        Math.imul(b % rows, 19349663));

    return mix(
      mix(value(ix, iy), value(ix + 1, iy), tx),
      mix(value(ix, iy + 1), value(ix + 1, iy + 1), tx),
      ty
    );
  }

  function material(name, colors, roughness, metalness, salt, striped = false) {
    const [base, stain, highlight] = colors.map((hex) => new THREE.Color(hex));
    const color = new THREE.Color();
    const size = 128;
    const pixels = new Uint8Array(size * size * 4);

    for (let y = 0; y < size; y++) {
      for (let x = 0; x < size; x++) {
        const u = x / size;
        const v = y / size;
        const pits = noise(u, v, 29, 31, salt + 1);
        const patches = noise(u, v, 5, 7, salt);
        const grain = hash(seed ^ salt ^ (y * size + x));
        const scratch = noise(u, v, 52, 8, salt + 2);
        const wear = THREE.MathUtils.clamp(patches * 0.8 + pits * 0.45 - 0.22, 0, 1);

        color.copy(base).lerp(stain, wear);
        if (striped && ((u + v) * 3) % 1 < 0.32) {
          color.lerp(stain, 0.65 + pits * 0.25);
        }
        color.lerp(highlight, Math.max(0, grain - 0.7) * 0.6);
        if (metalness > 0 && scratch > 0.84 && grain > 0.35) {
          color.lerp(highlight, 0.28);
        }
        color.convertLinearToSRGB();

        const i = (y * size + x) * 4;
        pixels[i] = Math.round(color.r * 255);
        pixels[i + 1] = Math.round(color.g * 255);
        pixels[i + 2] = Math.round(color.b * 255);
        pixels[i + 3] = 255;
      }
    }

    const map = new THREE.DataTexture(pixels, size, size);
    map.name = `${name}_${key}`;
    map.colorSpace = THREE.SRGBColorSpace;
    map.wrapS = map.wrapT = THREE.RepeatWrapping;
    map.magFilter = THREE.LinearFilter;
    map.minFilter = THREE.LinearMipmapLinearFilter;
    map.generateMipmaps = true;
    map.needsUpdate = true;

    return new THREE.MeshStandardMaterial({ name, map, roughness, metalness });
  }

  const concrete = material('Beton', [0xa7a190, 0x666259, 0xd0c6b2], 0.95, 0, 11);
  const sand = material('Sand', [0xbfa77b, 0x887452, 0xe0c69b], 1, 0, 23);
  const rust = material('Rost', [0x954e30, 0x4c2c23, 0xc7804e], 0.88, 0.22, 37);
  const steel = material('Schieferstahl', [0x55636c, 0x634333, 0x93a0a4], 0.73, 0.55, 53);
  const yellow = material('Signalgelb', [0xd8a626, 0x564838, 0xf1ca59], 0.79, 0.28, 71, true);

  function mesh(parent, name, geometry, mat) {
    const object = new THREE.Mesh(geometry, mat);
    object.name = name;
    object.castShadow = true;
    object.receiveShadow = true;
    parent.add(object);
    return object;
  }

  // Offene Stäbe (ohne Deckel): Die 5–21 mm dünnen Enden sind nicht sichtbar,
  // die Deckel machten die Hälfte der Stab-Dreiecke aus.
  const rodGeometry = new THREE.CylinderGeometry(1, 1, 1, 6, 1, true);
  const up = new THREE.Vector3(0, 1, 0);

  function rod(parent, a, b, radius, mat) {
    const start = new THREE.Vector3(...a);
    const end = new THREE.Vector3(...b);
    const direction = new THREE.Vector3().subVectors(end, start);
    const length = direction.length();

    const object = mesh(parent, 'Stab', rodGeometry, mat);
    object.position.copy(start).lerp(end, 0.5);
    object.scale.set(radius, length, radius);
    object.quaternion.setFromUnitVectors(up, direction.divideScalar(length));
  }

  function grate(name, width, height, position, rotation, bend, broken) {
    const frame = new THREE.Group();
    frame.name = name;
    frame.position.set(...position);
    frame.rotation.set(...rotation);
    pile.add(frame);

    // Der Knick sitzt bei 62 % der Breite. Rahmen und Drähte folgen ihm.
    const fold = 0.62;
    const point = (u, v) => [
      (u - 0.5) * width,
      (v - 0.5) * height,
      Math.max(0, u - fold) * bend
    ];

    function crossbar(v, from, to, radius, mat) {
      if (from < fold && to > fold) {
        rod(frame, point(from, v), point(fold, v), radius, mat);
        rod(frame, point(fold, v), point(to, v), radius, mat);
      } else {
        rod(frame, point(from, v), point(to, v), radius, mat);
      }
    }

    crossbar(0, 0, 1, 0.021, steel);
    crossbar(1, 0, broken ? 0.77 : 1, 0.021, rust);
    rod(frame, point(0, 0), point(0, 1), 0.021, rust);
    rod(frame, point(1, 0), point(1, broken ? 0.58 : 1), 0.021, steel);

    const columns = Math.round(width / 0.12);
    const rows = Math.round(height / 0.11);
    for (let i = 1; i < columns; i++) {
      const u = i / columns;
      const top = broken && u > 0.68 ? range(0.58, 0.9) : 1;
      rod(frame, point(u, 0), point(u, top), range(0.005, 0.008),
        random() < 0.38 ? rust : steel);
    }
    for (let i = 1; i < rows; i++) {
      const v = i / rows;
      const end = broken && v > 0.62 ? range(0.68, 0.92) : 1;
      crossbar(v, 0, end, 0.006, random() < 0.48 ? rust : steel);
    }
  }

  function sheet(name, width, height, position, rotation, mat, corrugation) {
    const cols = 36;
    const rows = 8;
    const stride = cols + 1;
    const layer = stride * (rows + 1);
    const vertices = [];
    const uvs = [];
    const faces = [];
    const ends = Array.from({ length: rows + 1 }, () => [
      range(-0.04, 0.05), range(-0.06, 0.04)
    ]);
    const lower = Array.from({ length: cols + 1 }, () => range(-0.025, 0.03));
    const upper = Array.from({ length: cols + 1 }, () => range(-0.04, 0.025));
    const waves = Math.max(2, Math.round(width / 0.15));

    for (let side = 0; side < 2; side++) {
      for (let j = 0; j <= rows; j++) {
        const v = j / rows;
        for (let i = 0; i <= cols; i++) {
          const u = i / cols;
          const x = (u - 0.5 + mix(ends[j][0], ends[j][1], u)) * width;
          const y = (v - 0.5 + mix(lower[i], upper[i], v)) * height;
          const z = Math.sin(u * waves * 2 * Math.PI) * corrugation
            + 0.022 * Math.sin(Math.PI * v) * (2 * u - 1)
            + 0.045 * Math.max(0, u + v - 1.55)
            + (side === 0 ? 0.003 : -0.003);
          vertices.push(x, y, z);
          uvs.push(u, v);
        }
      }
    }

    for (let j = 0; j < rows; j++) {
      for (let i = 0; i < cols; i++) {
        const a = j * stride + i;
        const b = a + 1;
        const c = a + stride;
        const d = c + 1;
        faces.push(a, b, c, b, d, c);
        faces.push(a + layer, c + layer, b + layer, b + layer, c + layer, d + layer);
      }
    }

    // Der im Uhrzeigersinn von hinten sichtbare Rand schließt die Blechdicke.
    const edge = (a, b) => faces.push(a, a + layer, b, b, a + layer, b + layer);
    for (let i = 0; i < cols; i++) {
      edge(i, i + 1);
      edge(rows * stride + i + 1, rows * stride + i);
    }
    for (let j = 0; j < rows; j++) {
      edge((j + 1) * stride, j * stride);
      edge(j * stride + cols, (j + 1) * stride + cols);
    }

    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.Float32BufferAttribute(vertices, 3));
    geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
    geometry.setIndex(faces);
    geometry.computeVertexNormals();

    const object = mesh(pile, name, geometry, mat);
    object.position.set(...position);
    object.rotation.set(...rotation);
  }

  const rubbleGeometry = new THREE.DodecahedronGeometry(1);
  for (let i = 0; i < 14; i++) {
    const isConcrete = i < 5;
    const size = isConcrete ? range(0.13, 0.23) : range(0.065, 0.17);
    const chunk = mesh(pile, isConcrete ? 'Betonbruch' : 'Sandiger Schutt',
      rubbleGeometry, isConcrete ? concrete : sand);
    chunk.scale.set(size * range(1, 1.6), size * range(0.28, 0.55), size);
    chunk.position.set(range(-0.9, 0.9), chunk.scale.y * 0.8, range(-0.58, 0.64));
    chunk.rotation.set(range(-0.2, 0.2), range(-Math.PI, Math.PI), range(-0.2, 0.2));
  }

  grate('Gitterrost unten', 1.67, 0.82, [-0.22, 0.19, 0.24],
    [-1.31, 0.08, -0.15], -0.13, false);
  sheet('Rostiges Wellblech', 1.34, 0.76, [0.44, 0.28, 0.1],
    [-1.36, -0.22, 0.31], rust, 0.018);
  sheet('Schieferstahl-Blech', 1.16, 0.64, [-0.48, 0.39, -0.21],
    [-0.97, 0.13, -0.22], steel, 0.013);
  grate('Gebrochenes Gitter oben', 1.41, 0.72, [0.12, 0.51, -0.24],
    [-0.93, -0.15, 0.26], -0.32, true);
  sheet('Abgerissenes Warnblech', 0.66, 0.32, [0.52, 0.52, 0.22],
    [-1.09, 0.15, -0.32], yellow, 0.004);

  rod(pile, [-0.99, 0.07, 0.65], [-0.46, 0.24, 0.46], 0.018, rust);
  rod(pile, [-0.46, 0.24, 0.46], [-0.2, 0.29, 0.3], 0.018, rust);
  rod(pile, [0.79, 0.12, -0.52], [0.29, 0.36, -0.26], 0.025, steel);

  // Die tatsächliche Geometrie einpassen, einschließlich verdrehter Blechränder.
  const bounds = new THREE.Box3().setFromObject(pile, true);
  const size = bounds.getSize(new THREE.Vector3());
  const center = bounds.getCenter(new THREE.Vector3());
  pile.scale.set(2.5 / size.x, 0.8 / size.y, 1.8 / size.z);
  pile.position.set(
    -center.x * pile.scale.x,
    -bounds.min.y * pile.scale.y,
    -center.z * pile.scale.z
  );

  group.updateMatrixWorld(true);
  return group;
}
window.WUESTE_ASSETS.scrapPile = createScrapPile;
})();

// ---- ladder.js (createLadder) ----
(function () {
'use strict';
const THREE = window.THREE;
// Begehbare Wartungsleiter für die Wüste (Desert Wasteland), Grundlage: Entwurf
// createLadder von FH Genie Web, angepasst an den Nord-Laufsteg (Lauffläche y = 1,0)
// und die Wüsten-Palette (Schieferstahl, blanker Stahl, verblichenes Signalgelb).
//
// Einheit: Meter. Koordinaten und Kletterdaten sind lokal zur zurückgegebenen Group.
// Fuß bei y = 0, Einstieg auf der +Z-Seite, Bühne/Deck auf der −Z-Seite (Kante bei
// z = −setback). Die Montageplatten liegen mit ihrer Rückseite an dieser Kante.
// Bündel-Tauglichkeit (Umgebung/assets/build-assets.mjs): genau EINE Export-Zeile,
// keine weiteren import/export-Zeilen, kein Import anderer Modelle.

const PALETTE_WUESTE = {
  rail: 0x4b5352,    // steel aus catwalk-railing.js (Schieferstahl)
  tread: 0x777873,   // bare aus pump-tower.js (blanker, sandgestrahlter Stahl)
  bracket: 0x24282a, // dark aus pump-tower.js
  bolt: 0xa59d8b,    // concrete aus pump-tower.js (verwitterte Schraubenköpfe)
  accent: 0xc4a34f,  // yellow aus catwalk-railing.js (verblichenes Signalgelb)
};

// Benannte Voreinstellungen für die übrigen erhöhten Flächen der Karten, damit die
// Leiter ohne Umbau auch an einem anderen Kandidaten (z. B. Abgaskamin-Bühne,
// Glutwerk-Laufsteg, Sprungpodest, Lander, Radarturm) sitzen kann.
// Höhen aus den jeweiligen Modulen bzw. Level-Buildern abgelesen.
const PRESETS = {
  a: { name: 'Ladder_A', deckY: 1.0, palette: PALETTE_WUESTE },
  wueste: { name: 'Ladder_Wueste', deckY: 1.0, palette: PALETTE_WUESTE },
  // Glutwerk-Laufsteg (Models/js/industrie/catwalk.js, DECK_Y 1.5), Palette ivory/petrol/steel/coral.
  glutwerk: { name: 'Ladder_Glutwerk', deckY: 1.5, palette: { rail: 0x798892, tread: 0xa9b2b4, bracket: 0x07141a, bolt: 0xf3efe2, accent: 0xff6a3d } },
  // Pumpenturm P-13 (Models/js/wueste/pump-tower.js, oberes Wartungsdeck 8.07).
  pumpturm: { name: 'Ladder_PumpTurm', deckY: 8.07, palette: PALETTE_WUESTE },
  // Radarturm der Mondbasis (Umgebung/assets/radar-tower.js, Plattform 7.49).
  radarturm: { name: 'Ladder_Radarturm', deckY: 7.49, palette: { rail: 0x8a9199, tread: 0x737d83, bracket: 0x3a4046, bolt: 0xc9ced2, accent: 0xc58e2f } },
  // Landefähre (Umgebung/assets/lander.js, Trägerplattform 3.1).
  lander: { name: 'Ladder_Lander', deckY: 3.1, palette: { rail: 0x798892, tread: 0x8b9698, bracket: 0x22343a, bolt: 0xd8d3c4, accent: 0xc58e2f } },
  // Abgaskamin (Models/js/industrie/smokestack.js, Wartungsbühne 8.0) – dort ist der
  // Ring allerdings nur 1.82 m tief (Schaft r ≈ 1.11), für den Spieler zu schmal.
  kamin: { name: 'Ladder_Kamin', deckY: 8.0, palette: { rail: 0x798892, tread: 0x8b9698, bracket: 0x07141a, bolt: 0xf3efe2, accent: 0xff6a3d } },
  // Sprungpodest (Models/js/industrie/jump-pad.js, Standfläche 0.4).
  sprungpodest: { name: 'Ladder_Sprungpodest', deckY: 0.4, palette: { rail: 0x1f6a72, tread: 0x798892, bracket: 0x07141a, bolt: 0xf3efe2, accent: 0x5ff5e1 } },
};

const DEFAULTS = {
  deckY: 1.0,
  clearWidth: 0.48,
  maxPitch: 0.30,
  setback: 0.18, // Abstand von der Holmachse zur senkrechten Bühnenkante
  palette: PALETTE_WUESTE,
};

function makeSurfaceTexture(grip) {
  const size = 64;
  const pixels = new Uint8Array(size * size * 4);
  let seed = grip ? 0x91bd762c : 0xb4631d7f;
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      // Reproduzierbare Körnung ohne Canvas und externe Bilder.
      seed ^= seed << 13; seed ^= seed >>> 17; seed ^= seed << 5;
      const grain = (seed >>> 0) / 4294967296 - 0.5;
      const u = (x + 0.5) / size; const v = (y + 0.5) / size;
      const tau = 2 * Math.PI;
      const relief = grip
        ? Math.pow((0.5 + 0.5 * Math.cos(tau * (8 * u + 3 * v))) * (0.5 + 0.5 * Math.cos(tau * (8 * u - 3 * v))), 2)
        : 0.5 + 0.5 * Math.sin(tau * (18 * u + 0.15 * Math.sin(tau * v)));
      const shade = Math.round(150 + 78 * relief + (grip ? 12 : 26) * grain);
      const i = 4 * (y * size + x);
      pixels[i] = pixels[i + 1] = pixels[i + 2] = shade; pixels[i + 3] = 255;
    }
  }
  const texture = new THREE.DataTexture(pixels, size, size, THREE.RGBAFormat);
  texture.name = grip ? 'Ladder_Grip' : 'Ladder_BrushedMetal';
  texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
  texture.magFilter = THREE.LinearFilter;
  texture.minFilter = THREE.LinearMipmapLinearFilter;
  texture.generateMipmaps = true; texture.needsUpdate = true;
  return texture;
}

/**
 * Ohne Argument oder mit 'a' bzw. 'wueste': Wüsten-Standardleiter (Deck y = 1,0).
 * Andere Namen aus PRESETS (z. B. 'glutwerk', 'pumpturm', 'sprungpodest') wählen
 * Höhe, Name und Palette des jeweiligen Kandidaten.
 * Mit Objekt: Abmessungen und/oder Palette überschreiben, z. B.
 * createLadder({ deckY: 3.1, palette: { rail: 0x454b50 } }).
 */
function createLadder(variant = 'a') {
  let base, options;
  if (variant == null) variant = 'a';
  if (typeof variant === 'string') {
    if (!Object.prototype.hasOwnProperty.call(PRESETS, variant)) {
      throw new TypeError("createLadder: Unbekannte Variante '" + variant + "'.");
    }
    base = PRESETS[variant];
    options = base;
  } else if (typeof variant === 'object' && !Array.isArray(variant)) {
    base = PRESETS.a;
    options = variant;
  } else {
    throw new TypeError("createLadder: Erwartet 'a', einen Preset-Namen oder ein Konfigurationsobjekt.");
  }
  const { deckY, clearWidth, maxPitch, setback } = { ...DEFAULTS, ...base, ...options };
  const palette = { ...DEFAULTS.palette, ...(base.palette || {}), ...(options.palette || {}) };
  const name = options.name || base.name || 'Ladder_A';
  if (![deckY, clearWidth, maxPitch, setback].every(Number.isFinite) ||
      deckY < 0.4 || clearWidth < 0.25 || maxPitch < 0.12 || setback < 0.10) {
    throw new RangeError('createLadder: Ungültige Höhe, Breite, Trittweite oder Ausladung.');
  }
  // Fußboden und Bühnendeck sind die beiden Enden desselben Trittrasters.
  const intervals = Math.max(2, Math.ceil(deckY / maxPitch));
  if (intervals > 128) throw new RangeError('createLadder: Mehr als 128 Trittintervalle.');
  const pitch = deckY / intervals;
  const group = new THREE.Group();
  group.name = name;
  const brushed = makeSurfaceTexture(false);
  const grip = makeSurfaceTexture(true);
  const rail = new THREE.MeshStandardMaterial({ color: palette.rail, metalness: 0.55, roughness: 0.83, roughnessMap: brushed, bumpMap: brushed, bumpScale: 0.002 });
  const tread = new THREE.MeshStandardMaterial({ color: palette.tread, metalness: 0.67, roughness: 0.87, roughnessMap: grip, bumpMap: grip, bumpScale: 0.012 });
  const bracket = new THREE.MeshStandardMaterial({ color: palette.bracket, metalness: 0.54, roughness: 0.90, roughnessMap: brushed });
  const bolt = new THREE.MeshStandardMaterial({ color: palette.bolt, metalness: 0.76, roughness: 0.48 });
  const accent = new THREE.MeshStandardMaterial({ color: palette.accent, metalness: 0.22, roughness: 0.76, roughnessMap: brushed });
  const boxGeometry = new THREE.BoxGeometry(1, 1, 1);
  const boltGeometry = new THREE.CylinderGeometry(1, 1, 1, 6);
  function add(name, geometry, material, x, y, z) {
    const mesh = new THREE.Mesh(geometry, material);
    mesh.name = name; mesh.position.set(x, y, z);
    mesh.castShadow = true; mesh.receiveShadow = true;
    group.add(mesh); return mesh;
  }
  function box(name, material, w, h, d, x, y, z) {
    const mesh = add(name, boxGeometry, material, x, y, z);
    mesh.scale.set(w, h, d); return mesh;
  }
  function fastener(name, x, y, z, axis, radius = 0.010, height = 0.009) {
    const mesh = add(name, boltGeometry, bolt, x, y, z);
    mesh.scale.set(radius, height, radius);
    if (axis === 'z') mesh.rotation.x = Math.PI / 2;
  }
  const railW = 0.062, railD = 0.064;
  const railX = (clearWidth + railW) / 2;
  const footH = 0.018;
  const handholdTop = deckY + 0.52;
  const capH = 0.022;
  const railTop = handholdTop - capH;
  const faceZ = -setback;
  const plateT = 0.014;
  const mountY = deckY - 0.090;
  const armRearZ = faceZ + plateT;
  const armFrontZ = -railD / 2 + 0.010;
  for (const side of [-1, 1]) {
    const x = side * railX;
    const suffix = side < 0 ? 'L' : 'R';
    box(`Rail_${suffix}`, rail, railW, railTop - footH, railD, x, (railTop + footH) / 2, 0);
    box(`RailCap_${suffix}`, accent, railW + 0.004, capH, railD + 0.004, x, railTop + capH / 2, 0);
    // Die Unterseite beider Fußplatten liegt exakt bei y = 0.
    box(`FootPlate_${suffix}`, bracket, 0.136, footH, 0.186, x, footH / 2, 0);
    for (const sign of [-1, 1]) fastener(`FootBolt_${suffix}_${sign}`, x, footH + 0.0045, sign * 0.068, 'y');
    // Die Rückseite der Montageplatte liegt direkt an der Bühnenkante.
    box(`DeckPlate_${suffix}`, bracket, 0.104, 0.120, plateT, x, mountY, faceZ + plateT / 2);
    box(`DeckArm_${suffix}`, bracket, 0.044, 0.041, armFrontZ - armRearZ, x, mountY, (armFrontZ + armRearZ) / 2);
    for (const sign of [-1, 1]) fastener(`DeckBolt_${suffix}_${sign}`, x, mountY + sign * 0.038, faceZ + plateT + 0.0045, 'z');
  }
  const treadH = 0.035, treadD = 0.108, treadZ = 0.012;
  const rungTops = [];
  for (let i = 1; i < intervals; i++) {
    const topY = i * pitch;
    box(`Rung_${String(i).padStart(2, '0')}`, tread, clearWidth + 0.024, treadH, treadD, 0, topY - treadH / 2, treadZ);
    rungTops.push(topY);
  }
  group.userData.climb = {
    type: 'ladder',
    // Werte für die Fußposition der Spielfigur, nicht für deren Körpermitte.
    entry: { x: 0, y: 0, z: 0.32 },
    exit: { x: 0, y: deckY, z: faceZ - 0.25 },
    approachNormal: { x: 0, y: 0, z: 1 },
    trigger: { min: { x: -clearWidth / 2, y: 0, z: 0.04 }, max: { x: clearWidth / 2, y: deckY, z: 0.42 } },
    rungTops, pitch, deckY, deckEdgeZ: faceZ,
  };
  return group;
}
window.WUESTE_ASSETS.ladder = createLadder;
})();

// ---- dead-tree.js (createDeadTree) ----
(function () {
'use strict';
const THREE = window.THREE;
// Toter Akazien-Busch – Set-Dressing für Desert Wasteland.
// Variante a: knorriger Stamm mit wenigen Ästen; b: aufrecht, viel Astwerk;
// c: stummelig, fast baumlos. Höhe ~2,6…4,2 m, Grundfläche ~2 × 2 m.
function createDeadTree(variant = 'a') {
  const key = String(variant);
  const group = new THREE.Group();
  group.name = 'DeadTree_' + key;

  let seed = 19770413;
  for (let i = 0; i < key.length; i++) seed = Math.imul(seed ^ key.charCodeAt(i), 16777619);
  function hash(n) {
    n = Math.imul(n ^ (n >>> 16), 0x7feb352d);
    n = Math.imul(n ^ (n >>> 15), 0x846ca68b);
    return ((n ^ (n >>> 16)) >>> 0) / 4294967296;
  }
  let idx = 0;
  const rnd = () => hash(seed + ++idx);
  const range = (a, b) => a + (b - a) * rnd();

  function mat(name, color, stain, roughness, metalness) {
    const size = 128;
    const base = new THREE.Color(color);
    const st = new THREE.Color(stain);
    const px = new Uint8Array(size * size * 4);
    for (let y = 0; y < size; y++) {
      for (let x = 0; x < size; x++) {
        const u = x / size, v = y / size;
        const grain = hash(seed ^ 31 ^ (Math.floor(v * 42) * size + Math.floor(u * 6)));
        const blotch = hash(seed ^ 77 ^ (Math.floor(v * 9) * size + Math.floor(u * 9)));
        const wear = Math.min(1, Math.max(0, grain * 0.55 + blotch * 0.5 - 0.35));
        const c = base.clone().lerp(st, wear);
        if (grain > 0.86) c.lerp(new THREE.Color(0xd8cbb2), (grain - 0.86) * 2);
        c.convertLinearToSRGB();
        const i = (y * size + x) * 4;
        px[i] = Math.round(c.r * 255); px[i + 1] = Math.round(c.g * 255);
        px[i + 2] = Math.round(c.b * 255); px[i + 3] = 255;
      }
    }
    const tex = new THREE.DataTexture(px, size, size);
    tex.name = name + '_' + key;
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
    tex.magFilter = THREE.LinearFilter;
    tex.minFilter = THREE.LinearMipmapLinearFilter;
    tex.generateMipmaps = true;
    tex.needsUpdate = true;
    return new THREE.MeshStandardMaterial({ name, map: tex, roughness, metalness });
  }

  const bark = mat('Holz_Rostbraun', 0x6e5844, 0x3d3227, 0.95, 0);
  const wood = mat('Ast_Graugelb', 0x9c8a6e, 0x5c4f3d, 0.9, 0);
  const rootMat = mat('Wurzel_Hell', 0x8a7458, 0x4a3d2e, 0.95, 0);

  function mesh(parent, name, geo, m) {
    const o = new THREE.Mesh(geo, m);
    o.name = name;
    o.castShadow = true;
    o.receiveShadow = true;
    parent.add(o);
    return o;
  }

  const up = new THREE.Vector3(0, 1, 0);
  const segGeo = new THREE.CylinderGeometry(1, 1, 1, 6, 1, true);
  function limb(a, b, r0, r1, m) {
    const start = new THREE.Vector3(...a);
    const end = new THREE.Vector3(...b);
    const dir = new THREE.Vector3().subVectors(end, start);
    const len = dir.length();
    const o = mesh(group, 'Ast', segGeo, m);
    o.position.copy(start).lerp(end, 0.5);
    o.scale.set((r0 + r1) / 2, len, (r0 + r1) / 2);
    o.quaternion.setFromUnitVectors(up, dir.divideScalar(len));
    return o;
  }

  const height = key === 'c' ? range(2.2, 2.8) : key === 'b' ? range(3.6, 4.2) : range(3.0, 3.6);
  const lean = key === 'a' ? range(0.1, 0.22) * (rnd() < 0.5 ? 1 : -1) : range(-0.05, 0.05);

  // Stamm aus drei geknickten Segmenten.
  let p = [0, 0, 0];
  const segs = 3;
  for (let i = 0; i < segs; i++) {
    const t0 = i / segs, t1 = (i + 1) / segs;
    const nx = lean * height * t1 + range(-0.08, 0.08);
    const nz = range(-0.1, 0.1) * (1 - t1);
    limb(p, [nx, height * t1, nz], 0.16 * (1 - t0 * 0.55), 0.16 * (1 - t1 * 0.55), bark);
    p = [nx, height * t1, nz];
  }
  // Wurzelfuß.
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2 + range(-0.4, 0.4);
    limb([Math.cos(a) * 0.5, 0.02, Math.sin(a) * 0.5], [0, range(0.5, 0.9), 0], 0.09, 0.13, rootMat);
  }
  // Äste: Anzahl je Variante,Enden mit feinen Zweigen.
  const branches = key === 'b' ? 7 : key === 'c' ? 2 : 4;
  for (let i = 0; i < branches; i++) {
    const t = range(0.45, 0.95);
    const a = range(0, Math.PI * 2);
    const len = range(0.7, 1.5) * (1.15 - t * 0.5);
    const sx = lean * height * t;
    const ex = sx + Math.cos(a) * len;
    const ez = Math.sin(a) * len;
    const ey = height * t + range(0.25, 0.8);
    limb([sx, height * t, 0], [ex, ey, ez], 0.055, 0.02, wood);
    if (rnd() < 0.7) {
      limb([ex, ey, ez], [ex + Math.cos(a + range(-0.8, 0.8)) * range(0.3, 0.7), ey + range(0.2, 0.55), ez + Math.sin(a) * range(0.2, 0.6)], 0.022, 0.008, wood);
    }
  }

  group.updateMatrixWorld(true);
  return group;
}
window.WUESTE_ASSETS.deadTree = createDeadTree;
})();

// ---- cactus.js (createCactus) ----
(function () {
'use strict';
const THREE = window.THREE;
// Wüstenbewohner – Set-Dressing für Desert Wasteland.
// Variante a: Saguaro (Stamm + zwei Arme), Höhe ~2,4 m;
// b: Fasskaktus-Cluster (gerippte Kugeln), Höhe ~0,7 m;
// c: Opuntien-Fladen (ovalen Pairies), Höhe ~1,1 m.
function createCactus(variant = 'a') {
  const key = String(variant);
  const group = new THREE.Group();
  group.name = 'Cactus_' + key;

  let seed = 5150327;
  for (let i = 0; i < key.length; i++) seed = Math.imul(seed ^ key.charCodeAt(i), 16777619);
  function hash(n) {
    n = Math.imul(n ^ (n >>> 16), 0x7feb352d);
    n = Math.imul(n ^ (n >>> 15), 0x846ca68b);
    return ((n ^ (n >>> 16)) >>> 0) / 4294967296;
  }
  let idx = 0;
  const rnd = () => hash(seed + ++idx);
  const range = (a, b) => a + (b - a) * rnd();

  const size = 128;
  const px = new Uint8Array(size * size * 4);
  const base = new THREE.Color(0x5e7d46);
  const dark = new THREE.Color(0x39512c);
  const hi = new THREE.Color(0x9ab86e);
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const u = x / size, v = y / size;
      // Vertikale Rippen als heller/dunkler Streifen + Flecken.
      const rib = 0.5 + 0.5 * Math.sin(u * Math.PI * 2 * 9);
      const blotch = hash(seed ^ 17 ^ (Math.floor(v * 11) * size + Math.floor(u * 11)));
      const c = base.clone().lerp(dark, (1 - rib) * 0.55 + blotch * 0.2);
      if (blotch > 0.85) c.lerp(hi, 0.4);
      c.convertLinearToSRGB();
      const i = (y * size + x) * 4;
      px[i] = Math.round(c.r * 255); px[i + 1] = Math.round(c.g * 255);
      px[i + 2] = Math.round(c.b * 255); px[i + 3] = 255;
    }
  }
  const tex = new THREE.DataTexture(px, size, size);
  tex.name = 'KaktusGrün_' + key;
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.magFilter = THREE.LinearFilter;
  tex.minFilter = THREE.LinearMipmapLinearFilter;
  tex.generateMipmaps = true;
  tex.needsUpdate = true;
  const green = new THREE.MeshStandardMaterial({ name: 'Kaktus', map: tex, roughness: 0.85, metalness: 0 });
  const spine = new THREE.MeshStandardMaterial({ name: 'Stacheln', color: 0xd9cfa8, roughness: 0.9 });

  function mesh(name, geo, m) {
    const o = new THREE.Mesh(geo, m);
    o.name = name;
    o.castShadow = true;
    o.receiveShadow = true;
    group.add(o);
    return o;
  }

  if (key === 'a') {
    // Saguaro: gerippter Stamm (Kapsel) + zwei nach oben gekrümmte Arme.
    const trunk = mesh('Stamm', new THREE.CapsuleGeometry(0.22, 1.7, 4, 10), green);
    trunk.position.y = 1.15;
    trunk.scale.z = 0.85;
    for (const side of [-1, 1]) {
      if (side > 0 && rnd() < 0.4) continue; // max. ein Arm
      const arm = new THREE.Group();
      arm.name = 'Arm';
      arm.position.set(side * 0.2, range(0.9, 1.3), 0);
      group.add(arm);
      const out = mesh('Arm_Auslass', new THREE.CapsuleGeometry(0.13, 0.4, 4, 8), green);
      out.rotation.z = side * Math.PI / 2;
      out.position.set(side * 0.22, 0, 0);
      arm.add(out);
      const up = mesh('Arm_Aufgang', new THREE.CapsuleGeometry(0.12, 0.6, 4, 8), green);
      up.position.set(side * 0.42, 0.42, 0);
      arm.add(up);
    }
    // Blüte auf dem Kopf (korallroter Akzent, 10%-Farbe).
    const bloom = mesh('Blüte', new THREE.SphereGeometry(0.07, 8, 6),
      new THREE.MeshStandardMaterial({ name: 'Blüte', color: 0xc4574a, roughness: 0.8 }));
    bloom.position.y = 2.32;
  } else if (key === 'b') {
    // Fasskaktus-Cluster: drei gerippte Kugeln unterschiedlicher Größe.
    const geo = new THREE.SphereGeometry(1, 14, 10);
    const pos = geo.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i), z = pos.getZ(i);
      const a = Math.atan2(z, x);
      const rib = 1 + 0.09 * Math.sin(a * 11);
      pos.setX(i, x * rib); pos.setZ(i, z * rib);
      pos.setY(i, pos.getY(i) * 0.82);
    }
    geo.computeVertexNormals();
    const spots = [[0, 0, 0.42], [0.55, 0.18, 0.26], [-0.48, -0.3, 0.2]];
    for (const [sx, sz, r] of spots) {
      const b = mesh('Fasskaktus', geo, green);
      b.scale.setScalar(r);
      b.position.set(sx, r * 0.8, sz);
      b.rotation.y = range(0, Math.PI);
    }
  } else {
    // Opuntien: drei ovale Fladen übereinandergewachsen.
    const padGeo = new THREE.SphereGeometry(1, 12, 10);
    const pads = [
      [0, 0.42, 0, 0.42, 0.55, 0.1],
      [0.3, 0.95, 0.06, 0.3, 0.42, 0.08],
      [-0.26, 0.85, -0.08, 0.26, 0.36, 0.08],
    ];
    for (const [px2, py, pz, sx, sy, sz] of pads) {
      const p = mesh('Flade', padGeo, green);
      p.scale.set(sx, sy, sz);
      p.position.set(px2, py, pz);
      p.rotation.y = range(-0.5, 0.5);
    }
  }

  group.updateMatrixWorld(true);
  return group;
}
window.WUESTE_ASSETS.cactus = createCactus;
})();

// ---- telegraph-pole.js (createTelegraphPole) ----
(function () {
'use strict';
const THREE = window.THREE;
// Telefon-/Telegrafenmast – Set-Dressing für Desert Wasteland.
// Höhe ~7 m. Variante a: einfach mit Querverband + Isolatoren + durchhangendem
// Kabel; b: mit Transformator-Dose und schräger Abspannung.
function createTelegraphPole(variant = 'a') {
  const key = String(variant);
  const group = new THREE.Group();
  group.name = 'TelegraphPole_' + key;

  let seed = 808871;
  for (let i = 0; i < key.length; i++) seed = Math.imul(seed ^ key.charCodeAt(i), 16777619);
  function hash(n) {
    n = Math.imul(n ^ (n >>> 16), 0x7feb352d);
    n = Math.imul(n ^ (n >>> 15), 0x846ca68b);
    return ((n ^ (n >>> 16)) >>> 0) / 4294967296;
  }
  let idx = 0;
  const rnd = () => hash(seed + ++idx);
  const range = (a, b) => a + (b - a) * rnd();

  const size = 128;
  function matTex(name, color, stain, roughness, metalness) {
    const px = new Uint8Array(size * size * 4);
    const base = new THREE.Color(color);
    const st = new THREE.Color(stain);
    for (let y = 0; y < size; y++) {
      for (let x = 0; x < size; x++) {
        const u = x / size, v = y / size;
        const grain = hash(seed ^ 41 ^ (Math.floor(v * 30) * size + Math.floor(u * 5)));
        const blotch = hash(seed ^ 83 ^ (Math.floor(v * 8) * size + Math.floor(u * 8)));
        const wear = Math.min(1, Math.max(0, grain * 0.6 + blotch * 0.45 - 0.4));
        const c = base.clone().lerp(st, wear);
        c.convertLinearToSRGB();
        const i = (y * size + x) * 4;
        px[i] = Math.round(c.r * 255); px[i + 1] = Math.round(c.g * 255);
        px[i + 2] = Math.round(c.b * 255); px[i + 3] = 255;
      }
    }
    const tex = new THREE.DataTexture(px, size, size);
    tex.name = name + '_' + key;
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
    tex.magFilter = THREE.LinearFilter;
    tex.minFilter = THREE.LinearMipmapLinearFilter;
    tex.generateMipmaps = true;
    tex.needsUpdate = true;
    return new THREE.MeshStandardMaterial({ name, map: tex, roughness, metalness });
  }

  const wood = matTex('Mast_Holz', 0x7a6248, 0x453626, 0.95, 0);
  const steel = matTex('Mast_Stahl', 0x5b666d, 0x6e4a33, 0.7, 0.5);
  const ceramic = matTex('Isolator_Keramik', 0x8fa3a0, 0x5d6b68, 0.4, 0.05);
  const cable = new THREE.MeshStandardMaterial({ name: 'Kabel', color: 0x2c2a26, roughness: 0.8, metalness: 0.2 });
  const rust = matTex('Beschlag_Rost', 0x8a4f30, 0x4a2c1e, 0.85, 0.25);

  function mesh(name, geo, m) {
    const o = new THREE.Mesh(geo, m);
    o.name = name;
    o.castShadow = true;
    o.receiveShadow = true;
    group.add(o);
    return o;
  }
  const up = new THREE.Vector3(0, 1, 0);
  const rodGeo = new THREE.CylinderGeometry(1, 1, 1, 6);
  function rod(a, b, r, m) {
    const s = new THREE.Vector3(...a), e = new THREE.Vector3(...b);
    const d = new THREE.Vector3().subVectors(e, s);
    const len = d.length();
    const o = mesh('Strebe', rodGeo, m);
    o.position.copy(s).lerp(e, 0.5);
    o.scale.set(r, len, r);
    o.quaternion.setFromUnitVectors(up, d.divideScalar(len));
    return o;
  }

  // Mast (leicht konisch, drei Abschnitte).
  const H = 7.0;
  const trunk = mesh('Mast', new THREE.CylinderGeometry(0.11, 0.17, H, 8), wood);
  trunk.position.y = H / 2;
  // Erdungsdrähte entlang des Fußes.
  for (let i = 0; i < 3; i++) {
    const a = (i / 3) * Math.PI * 2 + 0.4;
    rod([Math.cos(a) * 0.55, 0.03, Math.sin(a) * 0.55], [0, 0.7, 0], 0.012, rust);
  }
  // Querverband bei 6,1 m mit drei Isolatoren.
  const cross = mesh('Querverband', new THREE.BoxGeometry(1.5, 0.09, 0.09), wood);
  cross.position.y = 6.1;
  for (const cx of [-0.6, 0, 0.6]) {
    const ins = mesh('Isolator', new THREE.CylinderGeometry(0.05, 0.07, 0.14, 8), ceramic);
    ins.position.set(cx, 6.22, 0);
    const cap = mesh('Isolatorkappe', new THREE.CylinderGeometry(0.06, 0.05, 0.03, 8), rust);
    cap.position.set(cx, 6.3, 0);
  }
  // Streben vom Mast zum Querverband.
  for (const side of [-1, 1]) {
    rod([side * 0.12, 5.4, 0], [side * 0.62, 6.06, 0], 0.02, steel);
  }

  if (key === 'b') {
    // Transformator-Dose + schräge Abspannung zum Bodenanker.
    const can = mesh('Transformator', new THREE.CylinderGeometry(0.19, 0.19, 0.5, 10), steel);
    can.position.set(0, 4.6, 0.22);
    can.rotation.x = Math.PI / 2;
    rod([0, 4.6, 0.1], [0, 4.6, 0.02], 0.05, rust);
    // Kabel: durchhangende Sequenz von Segmenten zwischen Isolatoren (lokal ±X).
    const cableGeo = new THREE.CylinderGeometry(0.016, 0.016, 1, 5);
    for (const cx of [-0.6, 0, 0.6]) {
      const pts = [];
      for (let i = 0; i <= 6; i++) {
        const t = i / 6;
        pts.push(new THREE.Vector3(cx + t * 4 - 2, 6.3 - Math.sin(t * Math.PI) * 0.55, 0));
      }
      const curve = new THREE.CatmullRomCurve3(pts);
      const tube = mesh('Kabel', new THREE.TubeGeometry(curve, 12, 0.016, 5), cable);
      tube.castShadow = false;
    }
    // Bodenanker mit Schrägzug.
    const anchor = mesh('Bodenanker', new THREE.BoxGeometry(0.16, 0.16, 0.16), rust);
    anchor.position.set(1.4, 0.08, 0.9);
    rod([1.4, 0.16, 0.9], [0.1, 3.4, 0.05], 0.014, cable);
  } else {
    // Nur ein kurzes Kabelbund-Stummel Richtung +X (Mastreihe wird im Level fortgesetzt).
    const stub = mesh('Kabelstummel', new THREE.CylinderGeometry(0.016, 0.016, 2.4, 5), cable);
    stub.rotation.z = Math.PI / 2;
    stub.position.set(1.2, 6.16, 0);
  }

  group.updateMatrixWorld(true);
  return group;
}
window.WUESTE_ASSETS.telegraphPole = createTelegraphPole;
})();

// ---- water-tower.js (createWaterTower) ----
(function () {
'use strict';
const THREE = window.THREE;
// Wasserturm „Pumpstation 03" – Hero-Landmarke für Desert Wasteland.
// Grundfläche ~5 × 5 m, Gesamthöhe ~12,6 m: vier Stahlbeine bis 7,6 m,
// Kasten-Ausschießung, Wassertank (Radius 2,5 m, Höher 3,4 m) mit Kegel-
// dach, seitliche Leiter und bemaltem Band.
function createWaterTower() {
  const group = new THREE.Group();
  group.name = 'WaterTower';

  let seed = 31337;
  function hash(n) {
    n = Math.imul(n ^ (n >>> 16), 0x7feb352d);
    n = Math.imul(n ^ (n >>> 15), 0x846ca68b);
    return ((n ^ (n >>> 16)) >>> 0) / 4294967296;
  }
  let idx = 0;
  const rnd = () => hash(seed + ++idx);
  const range = (a, b) => a + (b - a) * rnd();

  const size = 128;
  function matTex(name, color, stain, roughness, metalness, opts) {
    opts = opts || {};
    const px = new Uint8Array(size * size * 4);
    const base = new THREE.Color(color);
    const st = new THREE.Color(stain);
    for (let y = 0; y < size; y++) {
      for (let x = 0; x < size; x++) {
        const u = x / size, v = y / size;
        const grain = hash(seed ^ 41 ^ (Math.floor(v * (opts.grainRows || 26)) * size + Math.floor(u * (opts.grainCols || 6))));
        const blotch = hash(seed ^ 83 ^ (Math.floor(v * 7) * size + Math.floor(u * 7)));
        let wear = Math.min(1, Math.max(0, grain * 0.6 + blotch * 0.45 - 0.4));
        const c = base.clone().lerp(st, wear);
        if (opts.band && v > opts.band[0] && v < opts.band[1]) {
          const stripe = opts.band[2] || 0xffffff;
          c.lerp(new THREE.Color(stripe), 0.75 - Math.abs(v - (opts.band[0] + opts.band[1]) / 2) * 2);
        }
        c.convertLinearToSRGB();
        const i = (y * size + x) * 4;
        px[i] = Math.round(c.r * 255); px[i + 1] = Math.round(c.g * 255);
        px[i + 2] = Math.round(c.b * 255); px[i + 3] = 255;
      }
    }
    const tex = new THREE.DataTexture(px, size, size);
    tex.name = name;
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
    tex.magFilter = THREE.LinearFilter;
    tex.minFilter = THREE.LinearMipmapLinearFilter;
    tex.generateMipmaps = true;
    tex.needsUpdate = true;
    return new THREE.MeshStandardMaterial({ name, map: tex, roughness, metalness });
  }

  const steel = matTex('Turm_Stahl', 0x6a7076, 0x7c4a2e, 0.68, 0.55, { grainRows: 40, grainCols: 4 });
  const tank = matTex('Tank_Blech', 0x9a8f78, 0x6e4630, 0.8, 0.3, { grainRows: 10, grainCols: 30, band: [0.42, 0.58, 0xc4574a] });
  const roof = matTex(' Dach_Rost', 0x8a5236, 0x4c2c20, 0.85, 0.3, { grainRows: 16, grainCols: 16 });
  const concrete = matTex('Fundament_Beton', 0xa7a190, 0x66625a, 0.95, 0);
  const ladderMat = matTex('Leiter_Stahl', 0x59636b, 0x6e4a33, 0.7, 0.5);

  function mesh(name, geo, m) {
    const o = new THREE.Mesh(geo, m);
    o.name = name;
    o.castShadow = true;
    o.receiveShadow = true;
    group.add(o);
    return o;
  }
  const up = new THREE.Vector3(0, 1, 0);
  const rodGeo = new THREE.CylinderGeometry(1, 1, 1, 6);
  function rod(a, b, r, m) {
    const s = new THREE.Vector3(...a), e = new THREE.Vector3(...b);
    const d = new THREE.Vector3().subVectors(e, s);
    const len = d.length();
    const o = mesh('Strebe', rodGeo, m);
    o.position.copy(s).lerp(e, 0.5);
    o.scale.set(r, len, r);
    o.quaternion.setFromUnitVectors(up, d.divideScalar(len));
    return o;
  }

  const LEG_H = 7.6;
  const LEG_TOP = 2.05; // Abstand der Beine zur Mitte oben
  //vier Betonfundamente + Stahlbeine, nach innen konisch.
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      const foot = mesh('Fundament', new THREE.BoxGeometry(0.8, 0.35, 0.8), concrete);
      foot.position.set(sx * 2.3, 0.17, sz * 2.3);
      rod([sx * 2.3, 0.3, sz * 2.3], [sx * LEG_TOP, LEG_H, sz * LEG_TOP], 0.13, steel);
    }
  }
  // Horizontal- und Diagonalstreben (alle vier Seiten, zwei Rasterhöhen).
  for (const y of [2.6, 5.2]) {
    const w = 2.3 - (2.3 - LEG_TOP) * (y / LEG_H);
    for (const side of [-1, 1]) {
      rod([-w, y, side * w], [w, y, side * w], 0.05, steel);
      rod([side * w, y, -w], [side * w, y, w], 0.05, steel);
    }
  }
  for (const side of [-1, 1]) {
    rod([-2.2, 0.4, side * 2.2], [2.0, 5.1, side * 2.1], 0.04, steel);
    rod([2.2, 0.4, side * 2.2], [-2.0, 5.1, side * 2.1], 0.04, steel);
    rod([side * 2.2, 0.4, -2.2], [side * 2.1, 5.1, 2.0], 0.04, steel);
    rod([side * 2.2, 0.4, 2.2], [side * 2.1, 5.1, -2.0], 0.04, steel);
  }
  // Tanktragring + begehbare Wartungsplattform.
  // Die Plattform ist ein breiter Ring um den Tank (2,45 m Tankradius): außen
  // 3,60 m, damit zwischen Tankwand und Geländer ein begehbarer Streifen von
  // 1,15 m liegt (Spielerradius 0,45 m). Die Kollision im Karten-Builder
  // (wueste.js, addTower) nutzt exakt PLATFORM_R und DECK_Y.
  const PLATFORM_R = 3.6;
  const DECK_Y = LEG_H + 0.15; // Oberkante der 0,1 m dicken Plattform = 7,75 m
  const RAIL_R = PLATFORM_R - 0.08;
  const ring = mesh('Tragring', new THREE.TorusGeometry(2.15, 0.09, 6, 20), steel);
  ring.rotation.x = Math.PI / 2;
  ring.position.y = LEG_H;
  const platform = mesh('Plattform', new THREE.CylinderGeometry(PLATFORM_R, PLATFORM_R, 0.1, 24), ladderMat);
  platform.position.y = LEG_H + 0.1;
  // Außenkranz + radiale Streben von den Beinköpfen zur Plattformkante.
  const rim = mesh('Plattformring', new THREE.TorusGeometry(PLATFORM_R - 0.05, 0.05, 5, 28), steel);
  rim.rotation.x = Math.PI / 2;
  rim.position.y = LEG_H + 0.14;
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    rod([Math.cos(a) * 2.05, LEG_H - 0.1, Math.sin(a) * 2.05],
        [Math.cos(a) * (PLATFORM_R - 0.1), LEG_H + 0.12, Math.sin(a) * (PLATFORM_R - 0.1)], 0.035, steel);
  }
  // Geländer um die Plattform; an der Leiter (+Z) bleibt eine Einstiegslücke.
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * Math.PI * 2;
    if (Math.abs(a - Math.PI / 2) < Math.PI / 16) continue;
    rod([Math.cos(a) * RAIL_R, LEG_H + 0.15, Math.sin(a) * RAIL_R],
        [Math.cos(a) * RAIL_R, LEG_H + 1.05, Math.sin(a) * RAIL_R], 0.028, steel);
  }
  const rail = mesh('Geländerring', new THREE.TorusGeometry(RAIL_R, 0.03, 5, 28, Math.PI * 1.75), steel);
  rail.rotation.x = Math.PI / 2;
  rail.rotation.z = Math.PI * 0.125; // Lücke zentriert auf +Z
  rail.position.y = LEG_H + 1.05;

  // Wassertank + Kegeldach.
  const TANK_H = 3.4;
  const body = mesh('Wassertank', new THREE.CylinderGeometry(2.45, 2.45, TANK_H, 20, 1, true), tank);
  body.position.y = LEG_H + 0.15 + TANK_H / 2;
  const bottom = mesh('Tankboden', new THREE.CylinderGeometry(2.45, 2.2, 0.3, 20), tank);
  bottom.position.y = LEG_H + 0.2;
  const cone = mesh('Kegeldach', new THREE.ConeGeometry(2.7, 1.35, 20), roof);
  cone.position.y = LEG_H + 0.15 + TANK_H + 0.62;
  const finial = mesh('Spitze', new THREE.CylinderGeometry(0.04, 0.04, 0.7, 6), steel);
  finial.position.y = LEG_H + 0.15 + TANK_H + 1.55;
  // Banner-Band am Tank (korallroter Akzent über der Mitte).
  const band = mesh('Band', new THREE.CylinderGeometry(2.48, 2.48, 0.5, 20, 1, true),
    new THREE.MeshStandardMaterial({ name: 'Band', color: 0xc4574a, roughness: 0.85, side: THREE.DoubleSide }));
  band.position.y = LEG_H + 1.6;

  // Seitliche Leiter von Boden bis über die Plattformkante (+Z-Seite). Sie sitzt
  // außen vor dem Plattformrand (PLATFORM_R + 0,06), damit der Aufstieg nicht
  // durch die Deckplatte läuft; die Kletterdaten in wueste.js nutzen dieselbe Spur.
  const LADDER_Z = PLATFORM_R + 0.06; // 3,66 m
  for (const side of [-1, 1]) {
    rod([side * 0.28, 0.1, LADDER_Z], [side * 0.28, DECK_Y + 0.45, LADDER_Z - 0.06], 0.03, ladderMat);
  }
  const rungGeo = new THREE.CylinderGeometry(0.02, 0.02, 0.56, 5);
  for (let y = 0.4; y < DECK_Y; y += 0.42) {
    const r = mesh('Sprosse', rungGeo, ladderMat);
    r.rotation.z = Math.PI / 2;
    r.position.set(0, y, LADDER_Z - (y / (DECK_Y + 0.45)) * 0.06);
  }

  group.updateMatrixWorld(true);
  return group;
}
window.WUESTE_ASSETS.waterTower = createWaterTower;
})();

// ---- barrel-cluster.js (createBarrelCluster) ----
(function () {
'use strict';
const THREE = window.THREE;
// Fass-Cluster – Set-Dressing für Desert Wasteland.
// Variante a: drei stehende Fässer + Palette; b: zwei Fässer (eines liegend)
// +Kiste + Plane; c: einzelne Faßronne + Reifen + Schutt. Höhe ≤ 1,1 m.
function createBarrelCluster(variant = 'a') {
  const key = String(variant);
  const group = new THREE.Group();
  group.name = 'BarrelCluster_' + key;

  let seed = 60221;
  for (let i = 0; i < key.length; i++) seed = Math.imul(seed ^ key.charCodeAt(i), 16777619);
  function hash(n) {
    n = Math.imul(n ^ (n >>> 16), 0x7feb352d);
    n = Math.imul(n ^ (n >>> 15), 0x846ca68b);
    return ((n ^ (n >>> 16)) >>> 0) / 4294967296;
  }
  let idx = 0;
  const rnd = () => hash(seed + ++idx);
  const range = (a, b) => a + (b - a) * rnd();

  const size = 128;
  function matTex(name, color, stain, roughness, metalness, opts) {
    opts = opts || {};
    const px = new Uint8Array(size * size * 4);
    const base = new THREE.Color(color);
    const st = new THREE.Color(stain);
    for (let y = 0; y < size; y++) {
      for (let x = 0; x < size; x++) {
        const u = x / size, v = y / size;
        const grain = hash(seed ^ 41 ^ (Math.floor(v * 24) * size + Math.floor(u * (opts.grainCols || 8))));
        const blotch = hash(seed ^ 83 ^ (Math.floor(v * 7) * size + Math.floor(u * 7)));
        const wear = Math.min(1, Math.max(0, grain * 0.55 + blotch * 0.5 - 0.38));
        const c = base.clone().lerp(st, wear);
        if (opts.ring && Math.abs(v - 0.5) < 0.06) c.lerp(new THREE.Color(0x3a2c22), 0.5);
        c.convertLinearToSRGB();
        const i = (y * size + x) * 4;
        px[i] = Math.round(c.r * 255); px[i + 1] = Math.round(c.g * 255);
        px[i + 2] = Math.round(c.b * 255); px[i + 3] = 255;
      }
    }
    const tex = new THREE.DataTexture(px, size, size);
    tex.name = name + '_' + key;
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
    tex.magFilter = THREE.LinearFilter;
    tex.minFilter = THREE.LinearMipmapLinearFilter;
    tex.generateMipmaps = true;
    tex.needsUpdate = true;
    return new THREE.MeshStandardMaterial({ name, map: tex, roughness, metalness });
  }

  const drumRust = matTex('Blech_Rostrot', 0x8f4a2e, 0x4a2a1c, 0.85, 0.3, { ring: true, grainCols: 3 });
  const drumTeal = matTex('Blech_Petrol', 0x3e6f6a, 0x54402c, 0.8, 0.35, { ring: true, grainCols: 3 });
  const drumOchre = matTex('Blech_Ocker', 0xb08a3e, 0x5c4526, 0.85, 0.25, { ring: true, grainCols: 3 });
  const wood = matTex('Palette_Holz', 0x8a7050, 0x4c3c28, 0.95, 0);
  const tarp = matTex('Plane_Oliv', 0x5c6247, 0x3a3d2c, 0.95, 0);
  const rubber = new THREE.MeshStandardMaterial({ name: 'Reifen', color: 0x2a2724, roughness: 0.95 });

  function mesh(name, geo, m) {
    const o = new THREE.Mesh(geo, m);
    o.name = name;
    o.castShadow = true;
    o.receiveShadow = true;
    group.add(o);
    return o;
  }

  const drumGeo = new THREE.CylinderGeometry(0.3, 0.3, 0.92, 14);
  const rimGeo = new THREE.TorusGeometry(0.305, 0.022, 5, 16);
  function drum(x, y, z, m, lying) {
    const d = mesh('Blechfaß', drumGeo, m);
    d.position.set(x, y + (lying ? 0.3 : 0.46), z);
    if (lying) {
      d.rotation.z = Math.PI / 2;
      d.rotation.y = range(0, Math.PI);
    }
    for (const hy of lying ? [-0.28, 0.28] : [-0.3, 0, 0.3]) {
      const r = mesh('Bundstube', rimGeo, m);
      r.rotation.x = Math.PI / 2;
      if (lying) { r.position.set(x + hy, y + 0.3, z); r.rotation.y = d.rotation.y; }
      else r.position.set(x, y + 0.46 + hy, z);
    }
    return d;
  }

  function pallet(x, z, yaw) {
    const p = new THREE.Group();
    p.position.set(x, 0, z);
    p.rotation.y = yaw;
    group.add(p);
    for (const sx of [-0.5, 0, 0.5]) {
      const bearer = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.1, 1.0), wood);
      bearer.position.set(sx, 0.05, 0);
      bearer.castShadow = true; bearer.receiveShadow = true;
      p.add(bearer);
    }
    for (let i = 0; i < 5; i++) {
      const slat = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.035, 0.15), wood);
      slat.position.set(0, 0.115, -0.4 + i * 0.2);
      slat.castShadow = true; slat.receiveShadow = true;
      p.add(slat);
    }
    return p;
  }

  if (key === 'a') {
    drum(-0.65, 0, -0.25, drumRust, false);
    drum(0.05, 0, -0.5, drumTeal, false);
    drum(-0.3, 0, 0.5, drumOchre, false);
    pallet(0.85, 0.35, 0.2);
    const crate = mesh('Kiste', new THREE.BoxGeometry(0.7, 0.55, 0.7), wood);
    crate.position.set(0.85, 0.42, 0.35);
    crate.rotation.y = 0.15;
  } else if (key === 'b') {
    drum(-0.7, 0, 0.2, drumTeal, false);
    drum(0.15, 0, -0.45, drumRust, true);
    const crate = mesh('Kiste', new THREE.BoxGeometry(0.8, 0.6, 0.6), wood);
    crate.position.set(0.85, 0.3, 0.4);
    crate.rotation.y = -0.3;
    const cover = mesh('Plane', new THREE.SphereGeometry(0.62, 10, 7, 0, Math.PI * 2, 0, Math.PI / 2), tarp);
    cover.scale.set(1.15, 0.55, 0.9);
    cover.position.set(0.1, 0.02, 0.55);
    cover.rotation.y = 0.4;
  } else {
    drum(0, 0, 0, drumOchre, true);
    const tire = mesh('Reifen', new THREE.TorusGeometry(0.34, 0.12, 8, 16), rubber);
    tire.rotation.x = Math.PI / 2;
    tire.position.set(-0.85, 0.12, 0.3);
    const tire2 = mesh('Reifen', tire.geometry, rubber);
    tire2.rotation.x = Math.PI / 2 + 0.2;
    tire2.position.set(-0.8, 0.34, 0.24);
    pallet(0.8, -0.3, -0.15);
    const rubble = mesh('Schutt', new THREE.DodecahedronGeometry(0.16), matTex('Schutt_Beton', 0xa7a190, 0x66625a, 0.95, 0));
    rubble.position.set(0.75, 0.2, -0.3);
    rubble.scale.y = 0.5;
  }

  group.updateMatrixWorld(true);
  return group;
}
window.WUESTE_ASSETS.barrelCluster = createBarrelCluster;
})();

// ---- signpost.js (createSignpost) ----
(function () {
'use strict';
const THREE = window.THREE;
// Wegweiser – Set-Dressing für Desert Wasteland.
// Variante a: Pfosten mit zwei Pfeiltafeln (Waage-Ochsen, verwaschen);
// b: drei Pfeiltafeln schräg verzerrt (Sturm); c: einsame Tafel ohne Pfostenfuß.
function createSignpost(variant = 'a') {
  const key = String(variant);
  const group = new THREE.Group();
  group.name = 'Signpost_' + key;

  let seed = 30977;
  for (let i = 0; i < key.length; i++) seed = Math.imul(seed ^ key.charCodeAt(i), 16777619);
  function hash(n) {
    n = Math.imul(n ^ (n >>> 16), 0x7feb352d);
    n = Math.imul(n ^ (n >>> 15), 0x846ca68b);
    return ((n ^ (n >>> 16)) >>> 0) / 4294967296;
  }
  let idx = 0;
  const rnd = () => hash(seed + ++idx);
  const range = (a, b) => a + (b - a) * rnd();

  const size = 128;
  function matTex(name, color, stain, roughness) {
    const px = new Uint8Array(size * size * 4);
    const base = new THREE.Color(color);
    const st = new THREE.Color(stain);
    for (let y = 0; y < size; y++) {
      for (let x = 0; x < size; x++) {
        const u = x / size, v = y / size;
        const grain = hash(91 ^ (Math.floor(v * 20) * size + Math.floor(u * 4)));
        const blotch = hash(151 ^ (Math.floor(v * 6) * size + Math.floor(u * 6)));
        const wear = Math.min(1, Math.max(0, grain * 0.5 + blotch * 0.55 - 0.32));
        const c = base.clone().lerp(st, wear);
        c.convertLinearToSRGB();
        const i = (y * size + x) * 4;
        px[i] = Math.round(c.r * 255); px[i + 1] = Math.round(c.g * 255);
        px[i + 2] = Math.round(c.b * 255); px[i + 3] = 255;
      }
    }
    const tex = new THREE.DataTexture(px, size, size);
    tex.name = name + '_' + key;
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
    tex.magFilter = THREE.LinearFilter;
    tex.minFilter = THREE.LinearMipmapLinearFilter;
    tex.generateMipmaps = true;
    tex.needsUpdate = true;
    return new THREE.MeshStandardMaterial({ name, map: tex, roughness, metalness: 0 });
  }

  const postWood = matTex('Wegweiser_Holz', 0x7a5f42, 0x463524, 0.95);
  const signRed = matTex('Tafel_Rot', 0x9e3b2c, 0x4c2c1e, 0.9);
  const signTeal = matTex('Tafel_Türkis', 0x3d7a72, 0x46352a, 0.9);
  const signOchre = matTex('Tafel_Ocker', 0xb08a3e, 0x5c4526, 0.9);
  const metal = new THREE.MeshStandardMaterial({ name: 'Bolzen', color: 0x55524c, roughness: 0.6, metalness: 0.6 });

  function mesh(name, geo, m) {
    const o = new THREE.Mesh(geo, m);
    o.name = name;
    o.castShadow = true;
    o.receiveShadow = true;
    group.add(o);
    return o;
  }

  const postH = key === 'c' ? 1.5 : 2.2;
  const post = mesh('Pfosten', new THREE.CylinderGeometry(0.07, 0.09, postH, 7), postWood);
  post.position.y = postH / 2;
  post.rotation.z = range(-0.04, 0.04);

  const cap = mesh('Pfostenkappe', new THREE.ConeGeometry(0.1, 0.14, 7), postWood);
  cap.position.y = postH + 0.05;

  // Pfeiltafel: rechteckiger Streifen + Spitze, flach 0.04
  function arrowSign(m, y, dir, tilt, len) {
    const s = new THREE.Group();
    s.position.set(0, y, 0);
    s.rotation.y = dir;
    s.rotation.z = tilt;
    const board = new THREE.Mesh(new THREE.BoxGeometry(len, 0.26, 0.04), m);
    board.position.x = len / 2 + 0.06;
    board.castShadow = true; board.receiveShadow = true;
    s.add(board);
    const tip = new THREE.Mesh(new THREE.ConeGeometry(0.19, 0.24, 4), m);
    tip.rotation.z = -Math.PI / 2;
    tip.scale.z = 0.2;
    tip.position.x = len + 0.16;
    tip.castShadow = true;
    s.add(tip);
    const bolt = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.1, 6), metal);
    bolt.rotation.x = Math.PI / 2;
    bolt.position.set(0.12, 0, 0.02);
    s.add(bolt);
    group.add(s);
    return s;
  }

  if (key === 'a') {
    arrowSign(signRed, 1.75, 0, -0.05, 1.1);
    arrowSign(signTeal, 1.35, Math.PI, 0.06, 0.95);
    mesh('Fußpfahl', new THREE.CylinderGeometry(0.03, 0.03, 0.5, 5), metal).position.set(0.3, 0.25, 0.3);
  } else if (key === 'b') {
    arrowSign(signOchre, 1.8, 0.5, -0.18, 1.0);
    arrowSign(signRed, 1.42, Math.PI - 0.4, 0.22, 1.15);
    arrowSign(signTeal, 1.05, -0.9, -0.1, 0.85);
  } else {
    arrowSign(signRed, 1.25, 0.2, 0.04, 1.2);
    // Sockel aus zwei Brettern statt Fundament
    for (const sx of [-0.28, 0.28]) {
      const brace = mesh('Strebe', new THREE.BoxGeometry(0.09, 0.9, 0.09), postWood);
      brace.position.set(sx, 0.45, 0);
      brace.rotation.z = sx > 0 ? -0.28 : 0.28;
    }
  }

  group.updateMatrixWorld(true);
  return group;
}
window.WUESTE_ASSETS.signpost = createSignpost;
})();

// ---- solar-array.js (createSolarArray) ----
(function () {
'use strict';
const THREE = window.THREE;
// Solaranlage – Set-Dressing für Desert Wasteland.
// Variante a: 2×2-Panel-Reihe auf Stahl-Gestell, geneigt;
// b: einzelne Panel-Reihe (3 Panels) auf freistehendem Rahmen;
// c: kompakter Turm-Lüfter-Generator mit Panel-Zelle an der Seite.
function createSolarArray(variant = 'a') {
  const key = String(variant);
  const group = new THREE.Group();
  group.name = 'SolarArray_' + key;

  let seed = 51733;
  for (let i = 0; i < key.length; i++) seed = Math.imul(seed ^ key.charCodeAt(i), 16777619);
  function hash(n) {
    n = Math.imul(n ^ (n >>> 16), 0x7feb352d);
    n = Math.imul(n ^ (n >>> 15), 0x846ca68b);
    return ((n ^ (n >>> 16)) >>> 0) / 4294967296;
  }
  let idx = 0;
  const rnd = () => hash(seed + ++idx);
  const range = (a, b) => a + (b - a) * rnd();

  const size = 128;
  function matTex(name, color, stain, roughness, metalness) {
    const px = new Uint8Array(size * size * 4);
    const base = new THREE.Color(color);
    const st = new THREE.Color(stain);
    for (let y = 0; y < size; y++) {
      for (let x = 0; x < size; x++) {
        const u = x / size, v = y / size;
        const grain = hash(23 ^ (Math.floor(v * 22) * size + Math.floor(u * 6)));
        const blotch = hash(67 ^ (Math.floor(v * 7) * size + Math.floor(u * 7)));
        const wear = Math.min(1, Math.max(0, grain * 0.5 + blotch * 0.5 - 0.4));
        const c = base.clone().lerp(st, wear);
        c.convertLinearToSRGB();
        const i = (y * size + x) * 4;
        px[i] = Math.round(c.r * 255); px[i + 1] = Math.round(c.g * 255);
        px[i + 2] = Math.round(c.b * 255); px[i + 3] = 255;
      }
    }
    const tex = new THREE.DataTexture(px, size, size);
    tex.name = name + '_' + key;
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
    tex.magFilter = THREE.LinearFilter;
    tex.minFilter = THREE.LinearMipmapLinearFilter;
    tex.generateMipmaps = true;
    tex.needsUpdate = true;
    return new THREE.MeshStandardMaterial({ name, map: tex, roughness, metalness });
  }

  const panel = matTex('Panel_Zelle', 0x1a2740, 0x2c3a52, 0.3, 0.6);
  const frame = matTex('Gestell_Stahl', 0x8a8578, 0x54432f, 0.75, 0.45);
  const rust = matTex('Gestell_Rost', 0x7c4a30, 0x463222, 0.85, 0.35);
  const boxMetal = matTex('Geraete_Kasten', 0x6f6a5e, 0x4a3c2c, 0.7, 0.4);

  function mesh(name, geo, m) {
    const o = new THREE.Mesh(geo, m);
    o.name = name;
    o.castShadow = true;
    o.receiveShadow = true;
    group.add(o);
    return o;
  }

  const tilt = -0.5; // nach Süden geneigt

  function panelUnit(x, y, z, w, h) {
    const p = mesh('Panel', new THREE.BoxGeometry(w, h, 0.05), panel);
    p.position.set(x, y, z);
    p.rotation.x = tilt;
    const rim = mesh('Panelrahmen', new THREE.BoxGeometry(w + 0.06, h + 0.06, 0.03), frame);
    rim.position.set(x, y - 0.01, z - 0.035);
    rim.rotation.x = tilt;
    return p;
  }

  function legPair(x, zFront, zBack, hFront, hBack) {
    const legGeo = new THREE.CylinderGeometry(0.045, 0.05, 1, 6);
    const f = mesh('Bein', legGeo, frame);
    f.position.set(x, hFront / 2, zFront);
    f.scale.y = hFront;
    const b = mesh('Bein', legGeo, frame);
    b.position.set(x, hBack / 2, zBack);
    b.scale.y = hBack;
    const brace = mesh('Strebe', new THREE.BoxGeometry(0.04, 0.04, Math.abs(zFront - zBack)), frame);
    brace.position.set(x, Math.min(hFront, hBack) * 0.5, (zFront + zBack) / 2);
  }

  if (key === 'a') {
    // 2×2-Panel-Reihe, Grundfläche ~4 × 2.6
    for (const z of [-0.75, 0.75]) {
      for (const x of [-0.95, 0.95]) {
        panelUnit(x, 1.35, z, 1.7, 1.05);
      }
    }
    for (const x of [-1.7, 0, 1.7]) legPair(x, 0.55, -0.55, 1.0, 1.7);
    // Querstreben
    const rail = mesh('Traverse', new THREE.BoxGeometry(3.9, 0.06, 0.06), frame);
    rail.position.set(0, 0.55, 0.2);
    const inv = mesh('Wechselrichter', new THREE.BoxGeometry(0.5, 0.7, 0.3), boxMetal);
    inv.position.set(1.85, 0.5, -0.85);
    mesh('Kabelkanal', new THREE.BoxGeometry(0.1, 0.1, 1.6), rust).position.set(1.85, 0.05, -0.2);
  } else if (key === 'b') {
    // Einzelne Reihe: 3 Panels
    for (let i = -1; i <= 1; i++) panelUnit(i * 1.55, 1.15, 0, 1.4, 0.95);
    for (const x of [-2.2, 0, 2.2]) legPair(x, 0.45, -0.45, 0.85, 1.5);
    const inv = mesh('Wechselrichter', new THREE.BoxGeometry(0.45, 0.6, 0.28), boxMetal);
    inv.position.set(-2.35, 0.45, 0.5);
  } else {
    // Turm-Generator: kleiner Mast mit Lüfterring + eine Panel-Zelle
    const mast = mesh('Mast', new THREE.CylinderGeometry(0.09, 0.13, 3.4, 8), rust);
    mast.position.y = 1.7;
    const housing = mesh('Gehaeuse', new THREE.CylinderGeometry(0.42, 0.42, 0.8, 10), boxMetal);
    housing.position.y = 3.0;
    housing.rotation.x = Math.PI / 2;
    const ring = mesh('Luefterring', new THREE.TorusGeometry(0.4, 0.04, 6, 14), frame);
    ring.position.set(0, 3.0, 0.42);
    const blades = mesh('Luefter', new THREE.BoxGeometry(0.62, 0.08, 0.02), frame);
    blades.position.set(0, 3.0, 0.44);
    blades.rotation.z = range(0, Math.PI);
    panelUnit(0, 0.9, 1.0, 1.6, 0.9);
    legPair(-0.6, 1.35, 0.65, 0.55, 1.2);
    legPair(0.6, 1.35, 0.65, 0.55, 1.2);
    mesh('Fundament', new THREE.BoxGeometry(0.5, 0.25, 0.5), frame).position.y = 0.12;
  }

  group.updateMatrixWorld(true);
  return group;
}
window.WUESTE_ASSETS.solarArray = createSolarArray;
})();

// ---- vent-stack.js (createVentStack) ----
(function () {
'use strict';
const THREE = window.THREE;
// Lüftungsrohr – Set-Dressing für Desert Wasteland.
// Variante a: Einzelrohr r0.35 h3.0 mit Pilzkappe;
// b: Doppelrohr unterschiedlicher Höhe + Querverband;
// c: niedriger Schacht mit Gitterhaube (Bodendüse).
function createVentStack(variant = 'a') {
  const key = String(variant);
  const group = new THREE.Group();
  group.name = 'VentStack_' + key;

  let seed = 71429;
  for (let i = 0; i < key.length; i++) seed = Math.imul(seed ^ key.charCodeAt(i), 16777619);
  function hash(n) {
    n = Math.imul(n ^ (n >>> 16), 0x7feb352d);
    n = Math.imul(n ^ (n >>> 15), 0x846ca68b);
    return ((n ^ (n >>> 16)) >>> 0) / 4294967296;
  }
  let idx = 0;
  const rnd = () => hash(seed + ++idx);
  const range = (a, b) => a + (b - a) * rnd();

  const size = 128;
  function matTex(name, color, stain, roughness, metalness) {
    const px = new Uint8Array(size * size * 4);
    const base = new THREE.Color(color);
    const st = new THREE.Color(stain);
    for (let y = 0; y < size; y++) {
      for (let x = 0; x < size; x++) {
        const u = x / size, v = y / size;
        const grain = hash(37 ^ (Math.floor(v * 26) * size + Math.floor(u * 5)));
        const blotch = hash(97 ^ (Math.floor(v * 6) * size + Math.floor(u * 6)));
        const wear = Math.min(1, Math.max(0, grain * 0.5 + blotch * 0.55 - 0.35));
        const c = base.clone().lerp(st, wear);
        c.convertLinearToSRGB();
        const i = (y * size + x) * 4;
        px[i] = Math.round(c.r * 255); px[i + 1] = Math.round(c.g * 255);
        px[i + 2] = Math.round(c.b * 255); px[i + 3] = 255;
      }
    }
    const tex = new THREE.DataTexture(px, size, size);
    tex.name = name + '_' + key;
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
    tex.magFilter = THREE.LinearFilter;
    tex.minFilter = THREE.LinearMipmapLinearFilter;
    tex.generateMipmaps = true;
    tex.needsUpdate = true;
    return new THREE.MeshStandardMaterial({ name, map: tex, roughness, metalness });
  }

  const pipe = matTex('Rohr_Blech', 0x7d8a8c, 0x5c4a34, 0.7, 0.5);
  const pipeRust = matTex('Rohr_Rostig', 0x8f5a38, 0x4a3424, 0.85, 0.35);
  const capMat = matTex('Kappe_Blech', 0x6f7d80, 0x4c3c2c, 0.75, 0.5);
  const grate = matTex('Gitter_Eisen', 0x4c4a46, 0x3a2e24, 0.8, 0.55);
  const concrete = matTex('Fundament_Beton', 0xa7a190, 0x66625a, 0.95, 0);

  function mesh(name, geo, m) {
    const o = new THREE.Mesh(geo, m);
    o.name = name;
    o.castShadow = true;
    o.receiveShadow = true;
    group.add(o);
    return o;
  }

  function stack(x, z, h, r, m) {
    const s = mesh('Rohr', new THREE.CylinderGeometry(r, r * 1.08, h, 10, 1, true), m);
    s.position.set(x, h / 2, z);
    // Kappe: Trichter über dem Rohr, von 4 Streben getragen
    const cap = mesh('Kappe', new THREE.ConeGeometry(r * 1.5, r * 1.2, 10, 1, true), capMat);
    cap.position.set(x, h + r * 0.75, z);
    const strutGeo = new THREE.CylinderGeometry(r * 0.05, r * 0.05, r * 1.1, 4);
    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * Math.PI * 2 + Math.PI / 4;
      const st = mesh('Kappenstrebe', strutGeo, grate);
      st.position.set(x + Math.cos(a) * r * 0.85, h + r * 0.25, z + Math.sin(a) * r * 0.85);
    }
    // Flansche
    for (const fy of [h * 0.33, h * 0.66]) {
      const fl = mesh('Flansch', new THREE.TorusGeometry(r * 1.06, r * 0.06, 5, 12), m);
      fl.rotation.x = Math.PI / 2;
      fl.position.set(x, fy, z);
    }
    return s;
  }

  if (key === 'a') {
    mesh('Sockel', new THREE.BoxGeometry(1.0, 0.3, 1.0), concrete).position.y = 0.15;
    stack(0, 0, 3.0, 0.35, pipe);
  } else if (key === 'b') {
    mesh('Sockel', new THREE.BoxGeometry(1.7, 0.3, 0.9), concrete).position.set(0, 0.15, 0);
    stack(-0.42, 0, 2.6, 0.3, pipeRust);
    stack(0.42, 0, 3.3, 0.34, pipe);
    const brace = mesh('Querverband', new THREE.BoxGeometry(0.05, 0.05, 0.6), grate);
    brace.position.set(0, 1.6, 0);
  } else {
    // Bodenschacht
    const box = mesh('Schacht', new THREE.BoxGeometry(1.1, 0.5, 1.1), concrete);
    box.position.y = 0.25;
    const lid = mesh('Gitterdeckel', new THREE.CylinderGeometry(0.52, 0.52, 0.12, 12), grate);
    lid.position.y = 0.56;
    for (let i = 0; i < 5; i++) {
      const bar = mesh('Gitterstab', new THREE.BoxGeometry(1.0, 0.04, 0.05), grate);
      bar.position.set(0, 0.63, -0.4 + i * 0.2);
    }
    const stub = mesh('Stumpf', new THREE.CylinderGeometry(0.16, 0.2, 0.9, 8), pipeRust);
    stub.position.set(0.42, 0.75, 0.42);
  }

  group.updateMatrixWorld(true);
  return group;
}
window.WUESTE_ASSETS.ventStack = createVentStack;
})();

window.WUESTE_READY = true;
try { window.dispatchEvent(new Event('wueste-assets-ready')); } catch (_) {}
})(window);
