// AUTO-GENERIERT von Umgebung/assets/build-assets.mjs – nicht von Hand ändern.
// Klassisches Skript (kein ES-Modul): läuft unter http:// und file:///.
// Quelle: Models/js/insel/*.js (dort bleibt die Modul-Fassung bestehen).
(function (window) {
'use strict';
if (!window.THREE) { console.error('[Assets] THREE fehlt – three.min.js muss vorher geladen sein.'); return; }
window.INSEL_ASSETS = {};
// ---- ufer-eckstueck.js (createInselUferkontur) ----
(function () {
'use strict';
const THREE = window.THREE;
const OUTLINE = [
  [-17, -26], [-8, -30], [3, -28], [9, -22],
  [15, -20], [24, -24], [31, -19], [33, -12],
  [27, -5], [22, -2], [23, 4], [30, 8],
  [34, 16], [28, 23], [17, 26], [8, 24],
  [1, 30], [-9, 28], [-18, 23], [-25, 24],
  [-32, 18], [-34, 10], [-28, 5], [-22, 2],
  [-23, -4], [-30, -10], [-30, -17], [-24, -22],
];

const STEPS_PER_SPAN = 48;
const CONTOUR_STEPS = OUTLINE.length * STEPS_PER_SPAN;
const TARGET_AREA = 2560;
const DEPTH = 0.25;
const WATER_Y = -0.12;
const LOCAL_WATER_Y = DEPTH + WATER_Y;
const WET_WIDTH = 0.45;
const APRON_WIDTH = 0.35;
const WATER_SLOPE = 2 * (DEPTH - LOCAL_WATER_Y) / WET_WIDTH;

// Abstand zur Wasserlinie: negativ = seewärts, positiv = landeinwärts.
const OFFSETS = [
  -APRON_WIDTH, -0.26, -0.17, -0.08, 0,
  0.075, 0.15, 0.225, 0.30, 0.375, WET_WIDTH,
  0.65, 0.85, 1.05, 1.25, 1.45, 1.65, 1.85, 2.05, 2.25,
];

const SPANS = {
  a: [8, 11],  // Ostbucht
  b: [11, 14], // Basaltkap
};

// Gleiche Wert-Stufen wie in boden-kachel.js (Sand eine Stufe tiefer).
const WET_SAND = new THREE.Color(0xac8557);
const DRY_SAND = new THREE.Color(0xd9ba83);
const GRASS = new THREE.Color(0x6e7a41);
const SUBSOIL = new THREE.Color(0xa58b61);
const smoothstep = THREE.MathUtils.smoothstep;

/**
 * Gemeinsame Wasserlinie in Weltkoordinaten. Stützpunkt i liegt bei t = i / 28.
 * Für ein deckungsgleiches Ufer- oder Wasserband bei i / 1344 abtasten.
 */
function createInselUferkontur() {
  const points = OUTLINE.map(([x, z]) => new THREE.Vector3(
    0.94 * x, WATER_Y, 0.94 * z
  ));
  const curve = new THREE.CatmullRomCurve3(points, true, 'centripetal');

  let twiceArea = 0;
  let previous = curve.getPoint(0);
  for (let i = 1; i <= CONTOUR_STEPS; i++) {
    const next = curve.getPoint(i / CONTOUR_STEPS);
    twiceArea += previous.x * next.z - next.x * previous.z;
    previous = next;
  }

  const scale = Math.sqrt(TARGET_AREA / (Math.abs(twiceArea) * 0.5));
  for (const point of points) {
    point.x *= scale;
    point.z *= scale;
  }

  return curve;
}

function sampleProfile(distance) {
  if (distance < 0) {
    const t = 1 + distance / APRON_WIDTH;
    return {
      y: LOCAL_WATER_Y - 0.5 * WATER_SLOPE * APRON_WIDTH * (1 - t * t),
      slope: WATER_SLOPE * t,
    };
  }

  const t = Math.min(distance / WET_WIDTH, 1);
  return {
    y: LOCAL_WATER_Y + (DEPTH - LOCAL_WATER_Y) * t * (2 - t),
    slope: WATER_SLOPE * (1 - t),
  };
}

function createSurfaceMaps() {
  const size = 128;
  const color = new Uint8Array(size * size * 4);
  const bump = new Uint8Array(color.length);
  let state = 421;

  for (let z = 0; z < size; z++) {
    for (let x = 0; x < size; x++) {
      const i = (z * size + x) * 4;
      state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
      const grain = state / 4294967296 - 0.5;
      const u = 2 * Math.PI * x / size;
      const v = 2 * Math.PI * z / size;
      const mottling = Math.sin(3 * u + 2 * v) * Math.cos(u - 4 * v);

      color.fill(Math.round(236 + 16 * grain + 5 * mottling), i, i + 3);
      bump.fill(Math.round(128 + 100 * grain + 20 * mottling), i, i + 3);
      color[i + 3] = bump[i + 3] = 255;
    }
  }

  function makeTexture(data, colorSpace) {
    const texture = new THREE.DataTexture(data, size, size, THREE.RGBAFormat);
    texture.colorSpace = colorSpace;
    texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
    texture.magFilter = THREE.LinearFilter;
    texture.minFilter = THREE.LinearMipmapLinearFilter;
    texture.generateMipmaps = true;
    texture.needsUpdate = true;
    return texture;
  }

  return {
    map: makeTexture(color, THREE.SRGBColorSpace),
    bumpMap: makeTexture(bump, THREE.NoColorSpace),
  };
}

function createUferEckstueck(variant = 'a') {
  if (variant !== 'a' && variant !== 'b') {
    throw new RangeError("createUferEckstueck: Variante muss 'a' oder 'b' sein.");
  }

  const [first, last] = SPANS[variant];
  const curve = createInselUferkontur();
  const positions = [];
  const normals = [];
  const colors = [];
  const uvs = [];
  const indices = [];
  const top = [];
  const bottom = [];
  const tint = new THREE.Color();

  function vertex(x, y, z, nx, ny, nz, color) {
    const index = positions.length / 3;
    positions.push(x, y, z);
    normals.push(nx, ny, nz);
    colors.push(color.r, color.g, color.b);
    // Inselkoordinaten halten die Textur am Stoß phasengleich.
    uvs.push(x / 1.5, z / 1.5);
    return index;
  }

  function quad(a, b, c, d) {
    indices.push(a, b, c, b, d, c);
  }

  for (let i = first * STEPS_PER_SPAN; i <= last * STEPS_PER_SPAN; i++) {
    const t = i / CONTOUR_STEPS;
    const shore = curve.getPoint(t);
    const tangent = curve.getTangent(t);
    const nx = -tangent.z;
    const nz = tangent.x;
    const upperRow = [];
    const lowerRow = [];

    for (const distance of OFFSETS) {
      const x = shore.x + nx * distance;
      const z = shore.z + nz * distance;
      const { y, slope } = sampleProfile(distance);
      const normalScale = 1 / Math.hypot(1, slope);
      const dry = smoothstep(distance, 0.12, 0.65);
      const grassEdge = 0.15 * Math.sin(1.4 * x + 0.7 * z)
        + 0.08 * Math.sin(3.1 * z - 1.1 * x);
      const grass = smoothstep(distance + grassEdge, 1.15, 2.0);

      tint.copy(WET_SAND).lerp(DRY_SAND, dry).lerp(GRASS, grass);
      upperRow.push(vertex(
        x, y, z, -nx * slope * normalScale, normalScale,
        -nz * slope * normalScale, tint
      ));
      lowerRow.push(vertex(x, 0, z, 0, -1, 0, SUBSOIL));
    }

    top.push(upperRow);
    bottom.push(lowerRow);
  }

  const end = top.length - 1;
  const inner = OFFSETS.length - 1;

  for (let i = 0; i < end; i++) {
    for (let j = 0; j < inner; j++) {
      quad(top[i][j], top[i][j + 1], top[i + 1][j], top[i + 1][j + 1]);
      quad(bottom[i][j], bottom[i + 1][j], bottom[i][j + 1], bottom[i + 1][j + 1]);
    }
  }

  // Seitliche Abschlüsse und Stirnseiten; separate Normalen für harte Kanten.
  const rim = [
    ...top.map(row => row[0]),
    ...top[end].slice(1),
    ...top.slice(0, end).reverse().map(row => row[inner]),
    ...top[0].slice(1, inner).reverse(),
  ];

  for (let i = 0; i < rim.length; i++) {
    const a = 3 * rim[i];
    const b = 3 * rim[(i + 1) % rim.length];
    const dx = positions[b] - positions[a];
    const dz = positions[b + 2] - positions[a + 2];
    const length = Math.hypot(dx, dz);
    const nx = dz / length;
    const nz = -dx / length;

    function wallVertex(offset, y) {
      return vertex(positions[offset], y, positions[offset + 2], nx, 0, nz, SUBSOIL);
    }

    quad(
      wallVertex(a, positions[a + 1]), wallVertex(b, positions[b + 1]),
      wallVertex(a, 0), wallVertex(b, 0)
    );
  }

  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geometry.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3));
  geometry.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geometry.setIndex(indices);
  geometry.computeBoundingBox();

  const center = geometry.boundingBox.getCenter(new THREE.Vector3());
  geometry.translate(-center.x, 0, -center.z);
  geometry.computeBoundingSphere();

  const material = new THREE.MeshStandardMaterial({
    name: 'Ufer_Sand_Gras',
    ...createSurfaceMaps(),
    vertexColors: true,
    roughness: 0.93,
    bumpScale: 0.018,
  });

  const mesh = new THREE.Mesh(geometry, material);
  mesh.name = 'UferEckstueck_Mesh';

  const group = new THREE.Group();
  group.name = 'UferEckstueck';
  group.userData.variant = variant;
  group.userData.placement = [center.x, -DEPTH, center.z];
  group.add(mesh);
  return group;
}
window.INSEL_ASSETS.uferkontur = createInselUferkontur;
window.INSEL_UFER = window.INSEL_UFER || {}; Object.assign(window.INSEL_UFER, { createInselUferkontur: createInselUferkontur, createUferEckstueck: createUferEckstueck });
})();

// ---- ufer-eckstueck.js (createUferEckstueck) ----
(function () {
'use strict';
const THREE = window.THREE;
const OUTLINE = [
  [-17, -26], [-8, -30], [3, -28], [9, -22],
  [15, -20], [24, -24], [31, -19], [33, -12],
  [27, -5], [22, -2], [23, 4], [30, 8],
  [34, 16], [28, 23], [17, 26], [8, 24],
  [1, 30], [-9, 28], [-18, 23], [-25, 24],
  [-32, 18], [-34, 10], [-28, 5], [-22, 2],
  [-23, -4], [-30, -10], [-30, -17], [-24, -22],
];

const STEPS_PER_SPAN = 48;
const CONTOUR_STEPS = OUTLINE.length * STEPS_PER_SPAN;
const TARGET_AREA = 2560;
const DEPTH = 0.25;
const WATER_Y = -0.12;
const LOCAL_WATER_Y = DEPTH + WATER_Y;
const WET_WIDTH = 0.45;
const APRON_WIDTH = 0.35;
const WATER_SLOPE = 2 * (DEPTH - LOCAL_WATER_Y) / WET_WIDTH;

// Abstand zur Wasserlinie: negativ = seewärts, positiv = landeinwärts.
const OFFSETS = [
  -APRON_WIDTH, -0.26, -0.17, -0.08, 0,
  0.075, 0.15, 0.225, 0.30, 0.375, WET_WIDTH,
  0.65, 0.85, 1.05, 1.25, 1.45, 1.65, 1.85, 2.05, 2.25,
];

const SPANS = {
  a: [8, 11],  // Ostbucht
  b: [11, 14], // Basaltkap
};

// Gleiche Wert-Stufen wie in boden-kachel.js (Sand eine Stufe tiefer).
const WET_SAND = new THREE.Color(0xac8557);
const DRY_SAND = new THREE.Color(0xd9ba83);
const GRASS = new THREE.Color(0x6e7a41);
const SUBSOIL = new THREE.Color(0xa58b61);
const smoothstep = THREE.MathUtils.smoothstep;

/**
 * Gemeinsame Wasserlinie in Weltkoordinaten. Stützpunkt i liegt bei t = i / 28.
 * Für ein deckungsgleiches Ufer- oder Wasserband bei i / 1344 abtasten.
 */
function createInselUferkontur() {
  const points = OUTLINE.map(([x, z]) => new THREE.Vector3(
    0.94 * x, WATER_Y, 0.94 * z
  ));
  const curve = new THREE.CatmullRomCurve3(points, true, 'centripetal');

  let twiceArea = 0;
  let previous = curve.getPoint(0);
  for (let i = 1; i <= CONTOUR_STEPS; i++) {
    const next = curve.getPoint(i / CONTOUR_STEPS);
    twiceArea += previous.x * next.z - next.x * previous.z;
    previous = next;
  }

  const scale = Math.sqrt(TARGET_AREA / (Math.abs(twiceArea) * 0.5));
  for (const point of points) {
    point.x *= scale;
    point.z *= scale;
  }

  return curve;
}

function sampleProfile(distance) {
  if (distance < 0) {
    const t = 1 + distance / APRON_WIDTH;
    return {
      y: LOCAL_WATER_Y - 0.5 * WATER_SLOPE * APRON_WIDTH * (1 - t * t),
      slope: WATER_SLOPE * t,
    };
  }

  const t = Math.min(distance / WET_WIDTH, 1);
  return {
    y: LOCAL_WATER_Y + (DEPTH - LOCAL_WATER_Y) * t * (2 - t),
    slope: WATER_SLOPE * (1 - t),
  };
}

function createSurfaceMaps() {
  const size = 128;
  const color = new Uint8Array(size * size * 4);
  const bump = new Uint8Array(color.length);
  let state = 421;

  for (let z = 0; z < size; z++) {
    for (let x = 0; x < size; x++) {
      const i = (z * size + x) * 4;
      state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
      const grain = state / 4294967296 - 0.5;
      const u = 2 * Math.PI * x / size;
      const v = 2 * Math.PI * z / size;
      const mottling = Math.sin(3 * u + 2 * v) * Math.cos(u - 4 * v);

      color.fill(Math.round(236 + 16 * grain + 5 * mottling), i, i + 3);
      bump.fill(Math.round(128 + 100 * grain + 20 * mottling), i, i + 3);
      color[i + 3] = bump[i + 3] = 255;
    }
  }

  function makeTexture(data, colorSpace) {
    const texture = new THREE.DataTexture(data, size, size, THREE.RGBAFormat);
    texture.colorSpace = colorSpace;
    texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
    texture.magFilter = THREE.LinearFilter;
    texture.minFilter = THREE.LinearMipmapLinearFilter;
    texture.generateMipmaps = true;
    texture.needsUpdate = true;
    return texture;
  }

  return {
    map: makeTexture(color, THREE.SRGBColorSpace),
    bumpMap: makeTexture(bump, THREE.NoColorSpace),
  };
}

function createUferEckstueck(variant = 'a') {
  if (variant !== 'a' && variant !== 'b') {
    throw new RangeError("createUferEckstueck: Variante muss 'a' oder 'b' sein.");
  }

  const [first, last] = SPANS[variant];
  const curve = createInselUferkontur();
  const positions = [];
  const normals = [];
  const colors = [];
  const uvs = [];
  const indices = [];
  const top = [];
  const bottom = [];
  const tint = new THREE.Color();

  function vertex(x, y, z, nx, ny, nz, color) {
    const index = positions.length / 3;
    positions.push(x, y, z);
    normals.push(nx, ny, nz);
    colors.push(color.r, color.g, color.b);
    // Inselkoordinaten halten die Textur am Stoß phasengleich.
    uvs.push(x / 1.5, z / 1.5);
    return index;
  }

  function quad(a, b, c, d) {
    indices.push(a, b, c, b, d, c);
  }

  for (let i = first * STEPS_PER_SPAN; i <= last * STEPS_PER_SPAN; i++) {
    const t = i / CONTOUR_STEPS;
    const shore = curve.getPoint(t);
    const tangent = curve.getTangent(t);
    const nx = -tangent.z;
    const nz = tangent.x;
    const upperRow = [];
    const lowerRow = [];

    for (const distance of OFFSETS) {
      const x = shore.x + nx * distance;
      const z = shore.z + nz * distance;
      const { y, slope } = sampleProfile(distance);
      const normalScale = 1 / Math.hypot(1, slope);
      const dry = smoothstep(distance, 0.12, 0.65);
      const grassEdge = 0.15 * Math.sin(1.4 * x + 0.7 * z)
        + 0.08 * Math.sin(3.1 * z - 1.1 * x);
      const grass = smoothstep(distance + grassEdge, 1.15, 2.0);

      tint.copy(WET_SAND).lerp(DRY_SAND, dry).lerp(GRASS, grass);
      upperRow.push(vertex(
        x, y, z, -nx * slope * normalScale, normalScale,
        -nz * slope * normalScale, tint
      ));
      lowerRow.push(vertex(x, 0, z, 0, -1, 0, SUBSOIL));
    }

    top.push(upperRow);
    bottom.push(lowerRow);
  }

  const end = top.length - 1;
  const inner = OFFSETS.length - 1;

  for (let i = 0; i < end; i++) {
    for (let j = 0; j < inner; j++) {
      quad(top[i][j], top[i][j + 1], top[i + 1][j], top[i + 1][j + 1]);
      quad(bottom[i][j], bottom[i + 1][j], bottom[i][j + 1], bottom[i + 1][j + 1]);
    }
  }

  // Seitliche Abschlüsse und Stirnseiten; separate Normalen für harte Kanten.
  const rim = [
    ...top.map(row => row[0]),
    ...top[end].slice(1),
    ...top.slice(0, end).reverse().map(row => row[inner]),
    ...top[0].slice(1, inner).reverse(),
  ];

  for (let i = 0; i < rim.length; i++) {
    const a = 3 * rim[i];
    const b = 3 * rim[(i + 1) % rim.length];
    const dx = positions[b] - positions[a];
    const dz = positions[b + 2] - positions[a + 2];
    const length = Math.hypot(dx, dz);
    const nx = dz / length;
    const nz = -dx / length;

    function wallVertex(offset, y) {
      return vertex(positions[offset], y, positions[offset + 2], nx, 0, nz, SUBSOIL);
    }

    quad(
      wallVertex(a, positions[a + 1]), wallVertex(b, positions[b + 1]),
      wallVertex(a, 0), wallVertex(b, 0)
    );
  }

  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geometry.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3));
  geometry.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geometry.setIndex(indices);
  geometry.computeBoundingBox();

  const center = geometry.boundingBox.getCenter(new THREE.Vector3());
  geometry.translate(-center.x, 0, -center.z);
  geometry.computeBoundingSphere();

  const material = new THREE.MeshStandardMaterial({
    name: 'Ufer_Sand_Gras',
    ...createSurfaceMaps(),
    vertexColors: true,
    roughness: 0.93,
    bumpScale: 0.018,
  });

  const mesh = new THREE.Mesh(geometry, material);
  mesh.name = 'UferEckstueck_Mesh';

  const group = new THREE.Group();
  group.name = 'UferEckstueck';
  group.userData.variant = variant;
  group.userData.placement = [center.x, -DEPTH, center.z];
  group.add(mesh);
  return group;
}
window.INSEL_ASSETS.shoreCorner = createUferEckstueck;
window.INSEL_UFER = window.INSEL_UFER || {}; Object.assign(window.INSEL_UFER, { createInselUferkontur: createInselUferkontur, createUferEckstueck: createUferEckstueck });
})();

// ---- boden-kachel.js (createBodenKachel) ----
(function () {
'use strict';
const THREE = window.THREE;
const { createInselUferkontur } = window.INSEL_UFER;
const SIZE = 4;
const HALF = SIZE / 2;
const DEPTH = 0.25;
const DRY_GRID = 8;
const GRASS_FADE = 1.25;

const STEPS = 1344;
const WET_WIDTH = 0.45;
const APRON = 0.35;
const OFFSETS = [
  -APRON, -0.26, -0.17, -0.08, 0,
  0.075, 0.15, 0.225, 0.30, 0.375, WET_WIDTH,
  0.65, 0.85, 1.05, 1.25, 1.45, 1.65, 1.85, 2.05, 2.25,
];

// Dieselben Abtastintervalle wie in createUferEckstueck.
const CORNER_SPANS = {
  a: [8 * 48, 11 * 48],
  b: [11 * 48, 14 * 48],
};

// Wert-Stufen (Guide 1.2): Sand als helle begehbare Fläche eine Stufe unter
// Akzent, aber klar über Wasser/Himmel; Gras/Deckung dunkler als Sand.
const DRY = new THREE.Color('#d9ba83');
const WET = new THREE.Color('#ac8557');
const GRASS = new THREE.Color('#6e7a41');
const SUBSOIL = new THREE.Color('#a58b61');
const smooth = THREE.MathUtils.smoothstep;

let islandCache;
let materialCache;

// Punktformat: [x, z, y, nx, ny, nz, r, g, b].
// x/z bleiben bis zur Mesh-Erzeugung in Inselkoordinaten.
function point(x, z, y, nx, ny, nz, color) {
  return [x, z, y, nx, ny, nz, color.r, color.g, color.b];
}

function bounds(points) {
  const box = [Infinity, -Infinity, Infinity, -Infinity];
  for (const [x, z] of points) {
    box[0] = Math.min(box[0], x);
    box[1] = Math.max(box[1], x);
    box[2] = Math.min(box[2], z);
    box[3] = Math.max(box[3], z);
  }
  return box;
}

function overlaps(a, b) {
  return a[0] <= b[1] && a[1] >= b[0] && a[2] <= b[3] && a[3] >= b[2];
}

function clipPlane(poly, axis, edge, keepGreater) {
  if (!poly.length) return poly;

  const result = [];
  const inside = p => keepGreater ? p[axis] >= edge : p[axis] <= edge;
  let a = poly[poly.length - 1];
  let aInside = inside(a);

  for (const b of poly) {
    const bInside = inside(b);
    if (aInside !== bInside) {
      const t = (edge - a[axis]) / (b[axis] - a[axis]);
      const p = a.map((value, i) => value + t * (b[i] - value));
      p[axis] = edge;
      result.push(p);
    }
    if (bInside) result.push(b);
    a = b;
    aInside = bInside;
  }

  return result;
}

function clipRect(poly, [minX, maxX, minZ, maxZ]) {
  poly = clipPlane(poly, 0, minX, true);
  poly = clipPlane(poly, 0, maxX, false);
  poly = clipPlane(poly, 1, minZ, true);
  return clipPlane(poly, 1, maxZ, false);
}

function buildIsland() {
  if (islandCache) return islandCache;

  const curve = createInselUferkontur();
  const localWaterY = DEPTH + curve.getPoint(0).y;
  const rise = DEPTH - localWaterY;
  const waterSlope = 2 * rise / WET_WIDTH;
  const tint = new THREE.Color();
  const rows = [];

  for (let i = 0; i < STEPS; i++) {
    const t = i / STEPS;
    const shore = curve.getPoint(t);
    const tangent = curve.getTangent(t);
    const nx = -tangent.z;
    const nz = tangent.x;

    rows.push(OFFSETS.map(d => {
      const x = shore.x + nx * d;
      const z = shore.z + nz * d;
      let y;
      let slope;

      if (d < 0) {
        const s = 1 + d / APRON;
        y = localWaterY - 0.5 * waterSlope * APRON * (1 - s * s);
        slope = waterSlope * s;
      } else {
        const s = Math.min(d / WET_WIDTH, 1);
        y = d >= WET_WIDTH ? DEPTH : localWaterY + rise * s * (2 - s);
        slope = waterSlope * (1 - s);
      }

      const grassEdge = 0.15 * Math.sin(1.4 * x + 0.7 * z)
        + 0.08 * Math.sin(3.1 * z - 1.1 * x);
      tint.copy(WET)
        .lerp(DRY, smooth(d, 0.12, 0.65))
        .lerp(GRASS, smooth(d + grassEdge, 1.15, 2.0));

      const n = 1 / Math.hypot(1, slope);
      return point(x, z, y, -nx * slope * n, n, -nz * slope * n, tint);
    }));
  }

  const last = OFFSETS.length - 1;
  const inner = rows.map(row => row[last].slice(0, 2));
  const outline = inner.map(([x, z]) => new THREE.Vector2(x, z));
  const land = THREE.ShapeUtils.triangulateShape(outline, []).map(face => {
    const poly = face.map(i => inner[i]);
    return { poly, box: bounds(poly) };
  });

  const bands = rows.map((a, i) => {
    const b = rows[(i + 1) % STEPS];
    return { a, b, box: bounds([...a, ...b]) };
  });

  const innerEdges = inner.map((a, i) => {
    const b = inner[(i + 1) % STEPS];
    return { a, b, box: bounds([a, b]) };
  });

  islandCache = { land, bands, innerEdges };
  return islandCache;
}

function distanceSquaredToEdge(x, z, { a, b }) {
  const dx = b[0] - a[0];
  const dz = b[1] - a[1];
  const len2 = dx * dx + dz * dz;
  const t = len2
    ? THREE.MathUtils.clamp(((x - a[0]) * dx + (z - a[1]) * dz) / len2, 0, 1)
    : 0;
  return (x - a[0] - t * dx) ** 2 + (z - a[1] - t * dz) ** 2;
}

function getMaterial() {
  if (materialCache) return materialCache;

  // Gleiches Mikrorelief und gleicher UV-Maßstab wie am Ufer-Eckstück.
  const size = 128;
  const color = new Uint8Array(size * size * 4);
  const bump = new Uint8Array(color.length);
  let state = 421;

  for (let z = 0; z < size; z++) {
    for (let x = 0; x < size; x++) {
      const i = (z * size + x) * 4;
      state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
      const grain = state / 4294967296 - 0.5;
      const u = 2 * Math.PI * x / size;
      const v = 2 * Math.PI * z / size;
      const mottle = Math.sin(3 * u + 2 * v) * Math.cos(u - 4 * v);

      color.fill(Math.round(236 + 16 * grain + 5 * mottle), i, i + 3);
      bump.fill(Math.round(128 + 100 * grain + 20 * mottle), i, i + 3);
      color[i + 3] = bump[i + 3] = 255;
    }
  }

  function texture(data, colorSpace) {
    const map = new THREE.DataTexture(data, size, size, THREE.RGBAFormat);
    map.colorSpace = colorSpace;
    map.wrapS = map.wrapT = THREE.RepeatWrapping;
    map.magFilter = THREE.LinearFilter;
    map.minFilter = THREE.LinearMipmapLinearFilter;
    map.generateMipmaps = true;
    map.needsUpdate = true;
    return map;
  }

  materialCache = new THREE.MeshStandardMaterial({
    name: 'Boden_Sand_Nasssaum_Gras',
    map: texture(color, THREE.SRGBColorSpace),
    bumpMap: texture(bump, THREE.NoColorSpace),
    vertexColors: true,
    roughness: 0.93,
    bumpScale: 0.018,
  });
  return materialCache;
}

/**
 * x/z: Mittelpunkt der Kachel in Inselkoordinaten.
 * uferEckstuecke: Abschnitte, die durch separat platzierte Uferteile
 * ersetzt werden. Für diese Teile deren userData.placement verwenden.
 */
function createBodenKachel(
  variant = 'a',
  { x, z, uferEckstuecke = [] } = {},
) {
  if (variant !== 'a' && variant !== 'b') {
    throw new RangeError("createBodenKachel: Variante muss 'a' oder 'b' sein.");
  }

  const island = variant === 'b' ? buildIsland() : null;
  const preview = island?.bands[0].a[4]; // Offset 0: Wasserlinie
  x ??= preview?.[0] ?? 0;
  z ??= preview?.[1] ?? 0;
  if (!Number.isFinite(x) || !Number.isFinite(z)) {
    throw new TypeError('createBodenKachel: x und z müssen endliche Zahlen sein.');
  }

  const group = new THREE.Group();
  group.name = 'BodenKachel';
  group.position.set(x, -DEPTH, z);
  group.userData.variant = variant;
  group.userData.placement = [x, -DEPTH, z];

  const tile = [x - HALF, x + HALF, z - HALF, z + HALF];
  const positions = [];
  const normals = [];
  const colors = [];
  const uvs = [];

  function vertex(p) {
    positions.push(p[0] - x, p[2], p[1] - z);
    const n = Math.hypot(p[3], p[4], p[5]) || 1;
    normals.push(p[3] / n, p[4] / n, p[5] / n);
    colors.push(p[6], p[7], p[8]);
    uvs.push(p[0] / 1.5, p[1] / 1.5);
  }

  function base(p) {
    return point(p[0], p[1], 0, 0, -1, 0, SUBSOIL);
  }

  function surface(poly) {
    const a = poly[0];
    for (let i = 1; i + 1 < poly.length; i++) {
      let b = poly[i];
      let c = poly[i + 1];
      const area2 = (b[0] - a[0]) * (c[1] - a[1])
        - (b[1] - a[1]) * (c[0] - a[0]);
      if (Math.abs(area2) < 1e-12) continue;
      if (area2 > 0) [b, c] = [c, b]; // Oberseite zeigt nach +Y.
      vertex(a); vertex(b); vertex(c);
      vertex(base(a)); vertex(base(c)); vertex(base(b));
    }
  }

  function coastWall(a, b) {
    const dx = b[0] - a[0];
    const dz = b[1] - a[1];
    const len = Math.hypot(dx, dz);
    if (!len) return;

    // Segment auf das Rasterrechteck begrenzen; keine Wände im Kachelstoß.
    let lo = 0;
    let hi = 1;
    for (let axis = 0; axis < 2; axis++) {
      const delta = b[axis] - a[axis];
      const min = tile[axis * 2];
      const max = tile[axis * 2 + 1];
      if (!delta) {
        if (a[axis] < min || a[axis] > max) return;
      } else {
        const t0 = (min - a[axis]) / delta;
        const t1 = (max - a[axis]) / delta;
        lo = Math.max(lo, Math.min(t0, t1));
        hi = Math.min(hi, Math.max(t0, t1));
      }
    }
    if (hi <= lo) return;

    function wallPoint(t, top) {
      return point(
        a[0] + dx * t, a[1] + dz * t,
        top ? a[2] + (b[2] - a[2]) * t : 0,
        dz / len, 0, -dx / len, SUBSOIL,
      );
    }

    const aTop = wallPoint(lo, true);
    const bTop = wallPoint(hi, true);
    const aBase = wallPoint(lo, false);
    const bBase = wallPoint(hi, false);
    vertex(aTop); vertex(bTop); vertex(aBase);
    vertex(bTop); vertex(bBase); vertex(aBase);
  }

  const expanded = [
    tile[0] - GRASS_FADE, tile[1] + GRASS_FADE,
    tile[2] - GRASS_FADE, tile[3] + GRASS_FADE,
  ];
  const edgeCandidates = island?.innerEdges.filter(e => overlaps(e.box, expanded)) ?? [];
  const sandTint = new THREE.Color();
  const groundTint = new THREE.Color();

  function dryPoint([px, pz]) {
    // In Inselkoordinaten ausgewertet: kein Farbwechsel am Rasterstoß.
    const tone = 1 + 0.035 * Math.sin(0.63 * px + 0.41 * pz)
      + 0.022 * Math.cos(1.07 * px - 0.79 * pz);
    sandTint.copy(DRY).multiplyScalar(tone);

    let d2 = GRASS_FADE ** 2;
    for (const edge of edgeCandidates) {
      d2 = Math.min(d2, distanceSquaredToEdge(px, pz, edge));
    }
    const dry = smooth(Math.sqrt(d2), 0, GRASS_FADE);
    groundTint.copy(GRASS).lerp(sandTint, dry);
    return point(px, pz, DEPTH, 0, 1, 0, groundTint);
  }

  if (island) {
    const omitted = uferEckstuecke.map(name => {
      if (!Object.hasOwn(CORNER_SPANS, name)) {
        throw new RangeError(`Unbekanntes Ufer-Eckstück: ${name}`);
      }
      return CORNER_SPANS[name];
    });

    for (let i = 0; i < island.bands.length; i++) {
      const { a, b, box } = island.bands[i];
      if (!overlaps(box, tile)) continue;
      if (omitted.some(([first, last]) => i >= first && i < last)) continue;

      for (let j = 0; j + 1 < a.length; j++) {
        surface(clipRect([a[j], a[j + 1], b[j]], tile));
        surface(clipRect([a[j + 1], b[j + 1], b[j]], tile));
      }
      coastWall(a[0], b[0]);
    }
  }

  // Das trockene Innere wird separat trianguliert. Dadurch funktionieren
  // auch konkave Buchten und mehrere getrennte Teilflächen in einer Kachel.
  const land = island ? island.land.filter(t => overlaps(t.box, tile)) : null;
  const step = SIZE / DRY_GRID;

  for (let iz = 0; iz < DRY_GRID; iz++) {
    for (let ix = 0; ix < DRY_GRID; ix++) {
      const x0 = tile[0] + ix * step;
      const x1 = tile[0] + (ix + 1) * step;
      const z0 = tile[2] + iz * step;
      const z1 = tile[2] + (iz + 1) * step;

      if (!land) {
        surface([[x0, z0], [x1, z0], [x1, z1], [x0, z1]].map(dryPoint));
        continue;
      }

      const cell = [x0, x1, z0, z1];
      for (const triangle of land) {
        if (!overlaps(triangle.box, cell)) continue;
        const poly = clipRect(triangle.poly, cell);
        if (poly.length >= 3) surface(poly.map(dryPoint));
      }
    }
  }

  if (!positions.length) return group;

  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geometry.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3));
  geometry.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geometry.computeBoundingBox();
  geometry.computeBoundingSphere();

  const mesh = new THREE.Mesh(geometry, getMaterial());
  mesh.name = 'BodenKachel_Mesh';
  mesh.receiveShadow = true;
  group.add(mesh);
  return group;
}
window.INSEL_ASSETS.sandTile = createBodenKachel;
window.INSEL_UFER = window.INSEL_UFER || {}; Object.assign(window.INSEL_UFER, { createBodenKachel: createBodenKachel });
})();

// ---- dschungelboden.js (createDschungelboden) ----
(function () {
'use strict';
const THREE = window.THREE;
const SIZE = 4;
const RES = 256;
const GREEN = [52, 115, 75]; // #34734b
const SAND = [217, 186, 131]; // #d9ba83 – Sandstufe wie boden-kachel.js
const HUMUS = [64, 50, 37];
const LEAF_COLORS = [
  [131, 89, 48],
  [157, 112, 62],
  [104, 72, 45],
  [166, 128, 73],
  [83, 105, 58],
  [55, 87, 52],
];

const clamp01 = (x) => Math.min(1, Math.max(0, x));
const mix = (a, b, t) => a + (b - a) * t;
const wrap = (x, size) => ((x % size) + size) % size;
const byte = (x) => Math.round(Math.min(255, Math.max(0, x)));

function smoothstep(a, b, x) {
  const t = clamp01((x - a) / (b - a));
  return t * t * (3 - 2 * t);
}

function hash(x, y, seed) {
  let h = Math.imul(x ^ seed, 0x45d9f3b) ^ Math.imul(y + seed, 0x27d4eb2d);
  h = Math.imul(h ^ (h >>> 16), 0x7feb352d);
  return ((h ^ (h >>> 15)) >>> 0) / 4294967296;
}

function tileNoise(u, v, cells, seed) {
  const x = u * cells;
  const y = v * cells;
  const ix = Math.floor(x);
  const iy = Math.floor(y);
  const tx = smoothstep(0, 1, x - ix);
  const ty = smoothstep(0, 1, y - iy);
  const x0 = wrap(ix, cells);
  const x1 = wrap(ix + 1, cells);
  const y0 = wrap(iy, cells);
  const y1 = wrap(iy + 1, cells);

  return mix(
    mix(hash(x0, y0, seed), hash(x1, y0, seed), tx),
    mix(hash(x0, y1, seed), hash(x1, y1, seed), tx),
    ty,
  );
}

function createGroundTexture(hasSandEdge) {
  const pixels = new Uint8Array(RES * RES * 4);
  const cover = new Float32Array(RES * RES);

  // v = 0 liegt nach der Rotation der Plane an der +Z-Kante.
  for (let y = 0; y < RES; y++) {
    const v = (y + 0.5) / RES;

    for (let x = 0; x < RES; x++) {
      const u = (x + 0.5) / RES;
      const p = y * RES + x;
      const i = p * 4;
      const broad = tileNoise(u, v, 5, 17);
      const fine = tileNoise(u, v, 26, 41);
      const grain = hash(x, y, 79) - 0.5;

      const bend = (tileNoise(u, v, 3, 121) - 0.5) * 0.22
        + (tileNoise(u, v, 9, 151) - 0.5) * 0.06;
      const forest = hasSandEdge ? smoothstep(0.15, 0.81, v + bend) : 1;
      cover[p] = forest;

      const moss = smoothstep(0.23, 0.78, broad * 0.7 + fine * 0.3);
      const forestShade = (broad - 0.5) * 22 + (fine - 0.5) * 26 + grain * 18;
      // Zur Außenkante hin nur noch feines Korn, keine breiten Farbflecken.
      const sandShade = (broad - 0.5) * 10 * smoothstep(0, 0.15, v)
        + (fine - 0.5) * 7 + grain * 10;

      for (let c = 0; c < 3; c++) {
        const soil = mix(HUMUS[c], GREEN[c], moss) + forestShade;
        pixels[i + c] = byte(mix(SAND[c] + sandShade, soil, forest));
      }
      pixels[i + 3] = 255;
    }
  }

  // Beide Varianten verwenden dieselbe Blattverteilung.
  // Am Waldrand dünnt die Deckung aus; zur Sandkante verschwindet sie ganz.
  let state = 0x1f4b3a95;
  const random = () => {
    state ^= state << 13;
    state ^= state >>> 17;
    state ^= state << 5;
    return (state >>> 0) / 4294967296;
  };

  for (let leaf = 0; leaf < 900; leaf++) {
    const cx = random() * RES;
    const cy = random() * RES;
    const angle = random() * Math.PI * 2;
    const cos = Math.cos(angle);
    const sin = Math.sin(angle);
    const length = 2.5 + random() * 7.5; // Halblänge in Texeln
    const width = length * (0.22 + random() * 0.23);
    const color = LEAF_COLORS[Math.floor(random() * LEAF_COLORS.length)];
    const opacity = 0.58 + random() * 0.36;
    const threshold = 0.16 + random() * 0.74;
    const radius = Math.ceil(length + width + 2);

    for (let y = Math.floor(cy) - radius; y <= Math.floor(cy) + radius; y++) {
      for (let x = Math.floor(cx) - radius; x <= Math.floor(cx) + radius; x++) {
        const dx = x + 0.5 - cx;
        const dy = y + 0.5 - cy;
        const along = (dx * cos + dy * sin) / length;
        if (Math.abs(along) >= 1) continue;

        const profile = 1 - along * along;
        const across = -dx * sin + dy * cos - width * 0.22 * profile;
        const edge = clamp01(width * Math.pow(profile, 0.8) - Math.abs(across) + 0.5);
        if (edge === 0) continue;

        const p = wrap(y, RES) * RES + wrap(x, RES);
        const forest = cover[p];
        const alpha = opacity * edge * forest
          * smoothstep(threshold - 0.13, threshold + 0.09, forest);
        if (alpha === 0) continue;

        const vein = (1 - smoothstep(0.05, 0.8, Math.abs(across))) * profile;
        const shade = 7 * across / width + 24 * vein - 9 * (1 - edge);
        const i = p * 4;

        for (let c = 0; c < 3; c++) {
          pixels[i + c] = byte(mix(pixels[i + c], color[c] + shade, alpha));
        }
      }
    }
  }

  const texture = new THREE.DataTexture(
    pixels, RES, RES, THREE.RGBAFormat, THREE.UnsignedByteType,
  );
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = hasSandEdge ? THREE.ClampToEdgeWrapping : THREE.RepeatWrapping;
  texture.magFilter = THREE.LinearFilter;
  texture.minFilter = THREE.LinearMipmapLinearFilter;
  texture.generateMipmaps = true;
  texture.needsUpdate = true;
  return texture;
}

function createDschungelboden(variant = 'a') {
  if (variant !== 'a' && variant !== 'b') {
    throw new RangeError("Dschungelboden: Variante muss 'a' oder 'b' sein.");
  }

  const group = new THREE.Group();
  group.name = `Dschungelboden_${variant}`;

  const geometry = new THREE.PlaneGeometry(SIZE, SIZE);
  geometry.rotateX(-Math.PI / 2);

  const material = new THREE.MeshStandardMaterial({
    map: createGroundTexture(variant === 'b'),
    roughness: 0.96,
  });

  const floor = new THREE.Mesh(geometry, material);
  floor.name = 'Bodenoberflaeche';
  floor.receiveShadow = true;
  floor.userData.walkable = true;
  group.add(floor);

  return group;
}
window.INSEL_ASSETS.jungleFloor = createDschungelboden;
window.INSEL_UFER = window.INSEL_UFER || {}; Object.assign(window.INSEL_UFER, { createDschungelboden: createDschungelboden });
})();

// ---- pfad-abschnitt.js (createPfadAbschnitt) ----
(function () {
'use strict';
const THREE = window.THREE;
const WEGE = {
  kueste: {
    breite: 2.3,
    // Pfad dunkler als der Sand: klare Leading Line (Guide 1.7).
    farbe: [175, 133, 88],
    geschlossen: true,
    punkte: [
      [-24, 7], [-16, 3], [-17, -4], [-23, -10], [-23, -15],
      [-16, -19], [-7, -23], [1, -21], [9, -15], [16, -14],
      [23, -17], [27, -12], [22, -7], [16, -2], [17, 5],
      [23, 10], [26, 15], [22, 19], [14, 20], [7, 18],
      [0, 23], [-8, 22], [-16, 17], [-23, 18], [-27, 12],
    ],
  },
  dschungel: {
    breite: 1.7,
    farbe: [121, 89, 58],
    geschlossen: false,
    punkte: [
      [1, -21], [-4, -16], [-5, -10], [-1, -4],
      [3, 3], [1, 9], [-6, 14], [-8, 22],
    ],
  },
};

const plankurven = new Map();
const materialien = new Map();
const weich = THREE.MathUtils.smoothstep;

class Musterkurve extends THREE.Curve {
  constructor(variante, spiegeln) {
    super();
    this.variante = variante;
    this.seite = spiegeln ? -1 : 1;
    this.arcLengthDivisions = 512;
  }

  getPoint(t, ziel = new THREE.Vector3()) {
    if (this.variante === 'a') {
      const r = 8.2;
      const w = t * Math.PI / 3;
      return ziel.set(this.seite * r * (1 - Math.cos(w)), 0, r * Math.sin(w));
    }

    const s = t ** 3 * (10 + t * (-15 + 6 * t));
    return ziel.set(this.seite * 3.4 * s, 0, 9 * t);
  }

  getTangent(t, ziel = new THREE.Vector3()) {
    if (this.variante === 'a') {
      const w = t * Math.PI / 3;
      return ziel.set(this.seite * Math.sin(w), 0, Math.cos(w));
    }

    const dx = this.seite * 3.4 * 30 * t ** 2 * (1 - t) ** 2;
    return ziel.set(dx, 0, 9).normalize();
  }
}

function plankurve(weg) {
  if (!plankurven.has(weg)) {
    const daten = WEGE[weg];
    const kurve = new THREE.CatmullRomCurve3(
      daten.punkte.map(([x, z]) => new THREE.Vector3(x, 0, z)),
      daten.geschlossen,
      'centripetal',
    );
    kurve.arcLengthDivisions = 4096;
    plankurven.set(weg, kurve);
  }
  return plankurven.get(weg);
}

function korn(x, y) {
  let n = Math.imul(x + 1, 0x9e3779b1) ^ Math.imul(y + 1, 0x85ebca6b);
  n = Math.imul(n ^ (n >>> 16), 0x7feb352d);
  return ((n ^ (n >>> 15)) >>> 0) / 4294967296;
}

function pfadmaterial(weg) {
  if (materialien.has(weg)) return materialien.get(weg);

  const n = 128;
  const pixel = new Uint8Array(n * n * 4);
  const farbe = WEGE[weg].farbe;

  for (let y = 0; y < n; y++) {
    const phase = 2 * Math.PI * (y + 0.5) / n;

    for (let x = 0; x < n; x++) {
      const quer = 2 * (x + 0.5) / n - 1;
      const rand = 1 - Math.abs(quer);
      const saum = 0.025 * Math.sin(5 * phase + 2 * quer)
                 + 0.015 * Math.sin(13 * phase - 4 * quer);
      const zufall = korn(x, y);
      const fleck = Math.sin(3 * phase + 6 * quer)
                  * Math.cos(5 * phase - 9 * quer);
      const ton = 15 * (zufall - 0.5) + 10 * fleck
                + (zufall > 0.967 ? 31 : zufall < 0.035 ? -23 : 0)
                - 17 * (1 - weich(rand, 0.02, 0.46));
      const i = 4 * (y * n + x);

      for (let c = 0; c < 3; c++) {
        pixel[i + c] = Math.round(THREE.MathUtils.clamp(farbe[c] + ton, 0, 255));
      }
      pixel[i + 3] = Math.round(255 * weich(rand, 0.03 + saum, 0.165 + saum));
    }
  }

  const map = new THREE.DataTexture(pixel, n, n, THREE.RGBAFormat);
  map.name = `Pfadtextur_${weg}`;
  map.colorSpace = THREE.SRGBColorSpace;
  map.wrapS = THREE.ClampToEdgeWrapping;
  map.wrapT = THREE.RepeatWrapping;
  map.magFilter = THREE.LinearFilter;
  map.minFilter = THREE.LinearMipmapLinearFilter;
  map.generateMipmaps = true;
  map.needsUpdate = true;

  const material = new THREE.MeshStandardMaterial({
    map,
    roughness: 0.96,
    transparent: true,
    vertexColors: true,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -2,
  });

  materialien.set(weg, material);
  return material;
}

// Erwartet die fertig skalierte, geschlossene Uferkurve, keine Stützpunktliste.
function uferpolygon(kurve) {
  if (!kurve) return null;
  if (typeof kurve.getPoint !== 'function') {
    throw new TypeError('uferkontur muss eine geschlossene THREE-Kurve sein.');
  }
  return Array.from({ length: 512 }, (_, i) => {
    const p = kurve.getPoint(i / 512);
    return [p.x, p.z ?? p.y];
  });
}

function uferabstand(x, z, polygon) {
  let innen = false;
  let minQuadrat = Infinity;

  for (let i = 0, j = polygon.length - 1; i < polygon.length; j = i++) {
    const [ax, az] = polygon[j];
    const [bx, bz] = polygon[i];
    const dx = bx - ax;
    const dz = bz - az;
    const q = dx * dx + dz * dz;
    const t = q > 0
      ? THREE.MathUtils.clamp(((x - ax) * dx + (z - az) * dz) / q, 0, 1)
      : 0;
    minQuadrat = Math.min(minQuadrat, (x - ax - t * dx) ** 2 + (z - az - t * dz) ** 2);

    if ((az > z) !== (bz > z) && x < ax + (z - az) * dx / dz) {
      innen = !innen;
    }
  }

  return (innen ? 1 : -1) * Math.sqrt(minQuadrat);
}

/**
 * Einzelstück: createPfadAbschnitt('a')
 * Gespiegelte S-Kurve: createPfadAbschnitt({
 *   variante: 'b', weg: 'dschungel', spiegeln: true
 * })
 * Planabschnitt: createPfadAbschnitt({
 *   plan: true, weg: 'kueste', von: 0, bis: 0.25, uferkontur
 * })
 *
 * von/bis sind Anteile der Bogenlänge. Im Planmodus bestimmt die
 * Routenführung die Form; variante und spiegeln gelten für Einzelstücke.
 */
function createPfadAbschnitt(variant = 'a') {
  const optionen = typeof variant === 'string' ? { variante: variant } : variant;
  const {
    variante = 'a', weg = 'kueste', spiegeln = false,
    plan = false, von = 0, bis = 1, uferkontur = null,
  } = optionen ?? {};

  if (variante !== 'a' && variante !== 'b') {
    throw new RangeError("variante muss 'a' oder 'b' sein.");
  }
  if (weg !== 'kueste' && weg !== 'dschungel') {
    throw new RangeError("weg muss 'kueste' oder 'dschungel' sein.");
  }
  if (!(Number.isFinite(von) && Number.isFinite(bis)
      && 0 <= von && von < bis && bis <= 1)) {
    throw new RangeError('Benötigt 0 <= von < bis <= 1.');
  }
  if (uferkontur && !plan) {
    throw new RangeError('Die Uferprüfung benötigt einen Planabschnitt in Inselkoordinaten.');
  }

  const { breite, geschlossen } = WEGE[weg];
  const ring = plan && geschlossen;
  const kurve = plan ? plankurve(weg) : new Musterkurve(variante, spiegeln);
  const laenge = kurve.getLength();
  const teillaenge = (bis - von) * laenge;
  const reihen = Math.max(2, Math.ceil(teillaenge / 0.16));
  // Ganze Texturperioden: auch der Ringschluss hat dieselbe Phase.
  const wiederholungen = Math.max(1, Math.round(laenge / 2.6));
  const ufer = uferpolygon(uferkontur);

  const punkt = u => kurve.getPointAt(ring ? THREE.MathUtils.euclideanModulo(u, 1) : u);
  const tangente = u => {
    if (!ring) return kurve.getTangentAt(u);
    // Am Ringschluss von beiden Seiten abtasten, nicht einseitig.
    const eps = 1e-5;
    return punkt(u + eps).sub(punkt(u - eps)).normalize();
  };

  const mitte = punkt((von + bis) / 2);
  const positionen = [];
  const normalen = [];
  const uv = [];
  const farben = [];
  const index = [];
  let minUferabstand = Infinity;

  for (let i = 0; i <= reihen; i++) {
    const u = i === reihen ? bis : von + (bis - von) * i / reihen;
    const p = punkt(u);
    const t = tangente(u);
    const alpha = plan && weg === 'dschungel'
      ? weich(Math.min(u, 1 - u) * laenge, 0, 0.85)
      : 1;

    for (let k = 0; k < 2; k++) {
      const d = (k - 0.5) * breite;
      const x = p.x + d * t.z;
      const z = p.z - d * t.x;

      positionen.push(x - mitte.x, 0, z - mitte.z);
      normalen.push(0, 1, 0);
      uv.push(k, u * wiederholungen);
      farben.push(1, 1, 1, alpha);

      if (ufer) minUferabstand = Math.min(minUferabstand, uferabstand(x, z, ufer));
    }

    if (i < reihen) {
      const a = 2 * i;
      index.push(a, a + 2, a + 1, a + 1, a + 2, a + 3);
    }
  }

  const geometrie = new THREE.BufferGeometry();
  geometrie.setAttribute('position', new THREE.Float32BufferAttribute(positionen, 3));
  geometrie.setAttribute('normal', new THREE.Float32BufferAttribute(normalen, 3));
  geometrie.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  geometrie.setAttribute('color', new THREE.Float32BufferAttribute(farben, 4));
  geometrie.setIndex(index);

  const band = new THREE.Mesh(geometrie, pfadmaterial(weg));
  band.name = 'Pfadband';
  band.receiveShadow = true;
  band.renderOrder = weg === 'kueste' ? 10 : 11;

  const gruppe = new THREE.Group();
  gruppe.name = `PfadAbschnitt_${weg}_${plan ? 'Plan' : variante}`;
  gruppe.add(band);
  if (plan) gruppe.position.copy(mitte);

  const anschluss = u => {
    const p = punkt(u).sub(mitte);
    const t = tangente(u);
    return { position: [p.x, 0, p.z], winkelY: Math.atan2(t.x, t.z) };
  };

  gruppe.userData.breite = breite;
  gruppe.userData.laenge = teillaenge;
  gruppe.userData.anschluesse = { start: anschluss(von), ende: anschluss(bis) };

  if (ufer) {
    gruppe.userData.uferabstandMin = minUferabstand;
    gruppe.userData.uferabstandUnterSoll = minUferabstand < 2;
  }

  return gruppe;
}
window.INSEL_ASSETS.pathSection = createPfadAbschnitt;
window.INSEL_UFER = window.INSEL_UFER || {}; Object.assign(window.INSEL_UFER, { createPfadAbschnitt: createPfadAbschnitt });
})();

// ---- wasserflaeche.js (createWasserflaeche) ----
(function () {
'use strict';
const THREE = window.THREE;
const GROESSE = 128;
const WASSER_Y = -0.12;
const KONTURFLAECHE = 2560;
const TEXTURGROESSE = 256;
const DISTANZLIMIT = 18;

const STUETZPUNKTE = [
  [-17, -26], [-8, -30], [3, -28], [9, -22], [15, -20], [24, -24],
  [31, -19], [33, -12], [27, -5], [22, -2], [23, 4], [30, 8],
  [34, 16], [28, 23], [17, 26], [8, 24], [1, 30], [-9, 28],
  [-18, 23], [-25, 24], [-32, 18], [-34, 10], [-28, 5], [-22, 2],
  [-23, -4], [-30, -10], [-30, -17], [-24, -22],
];

let standardDistanzdaten;

function polygonflaeche(punkte) {
  let doppelteFlaeche = 0;

  for (let i = 0; i < punkte.length; i++) {
    const [ax, az] = punkte[i];
    const [bx, bz] = punkte[(i + 1) % punkte.length];
    doppelteFlaeche += ax * bz - bx * az;
  }

  return Math.abs(doppelteFlaeche) * 0.5;
}

function createStandardkontur() {
  const kurve = new THREE.CatmullRomCurve3(
    STUETZPUNKTE.map(([x, z]) => new THREE.Vector3(x * 0.94, 0, z * 0.94)),
    true,
    'centripetal',
  );

  const samples = kurve.getPoints(STUETZPUNKTE.length * 8);
  samples.pop(); // Bei der geschlossenen Kurve ist der Endpunkt doppelt.

  const punkte = samples.map(({ x, z }) => [x, z]);
  const faktor = Math.sqrt(KONTURFLAECHE / polygonflaeche(punkte));
  return punkte.map(([x, z]) => [x * faktor, z * faktor]);
}

function createDistanzdaten(punkte) {
  const segmente = [];

  for (let i = 0; i < punkte.length; i++) {
    const [ax, az] = punkte[i];
    const [bx, bz] = punkte[(i + 1) % punkte.length];
    const dx = bx - ax;
    const dz = bz - az;
    const laenge2 = dx * dx + dz * dz;

    if (laenge2 > 0) {
      segmente.push({ ax, az, bz, dx, dz, invLaenge2: 1 / laenge2 });
    }
  }

  const daten = new Uint8Array(TEXTURGROESSE * TEXTURGROESSE);
  const schritt = GROESSE / TEXTURGROESSE;

  for (let zeile = 0; zeile < TEXTURGROESSE; zeile++) {
    const z = (zeile + 0.5) * schritt - GROESSE / 2;

    for (let spalte = 0; spalte < TEXTURGROESSE; spalte++) {
      const x = (spalte + 0.5) * schritt - GROESSE / 2;
      let innen = false;
      let naechsteDistanz2 = DISTANZLIMIT * DISTANZLIMIT;

      for (const { ax, az, bz, dx, dz, invLaenge2 } of segmente) {
        const rx = x - ax;
        const rz = z - az;

        if ((az > z) !== (bz > z) && rx < (rz * dx) / dz) {
          innen = !innen;
        }

        const t = Math.max(0, Math.min(1, (rx * dx + rz * dz) * invLaenge2));
        const ex = rx - t * dx;
        const ez = rz - t * dz;
        naechsteDistanz2 = Math.min(naechsteDistanz2, ex * ex + ez * ez);
      }

      // Negativ auf Land, positiv im Wasser. Die Küstenlinie liegt bei 0,5.
      const distanz = Math.sqrt(naechsteDistanz2) * (innen ? -1 : 1);
      daten[zeile * TEXTURGROESSE + spalte] =
        Math.round(255 * (0.5 + 0.5 * distanz / DISTANZLIMIT));
    }
  }

  return daten;
}

function variantenphase(variant) {
  if (variant === 'a') return 0;

  let hash = 0;
  for (const zeichen of String(variant)) {
    hash = (Math.imul(hash, 31) + zeichen.codePointAt(0)) >>> 0;
  }
  return (hash % 1024) * (2 * Math.PI / 1024);
}

function createWasserflaeche(variant = 'a') {
  const gruppe = new THREE.Group();
  gruppe.name = `Wasserflaeche_${variant}`;

  standardDistanzdaten ??= createDistanzdaten(createStandardkontur());

  const kuestentextur = new THREE.DataTexture(
    standardDistanzdaten,
    TEXTURGROESSE,
    TEXTURGROESSE,
    THREE.RedFormat,
    THREE.UnsignedByteType,
  );
  kuestentextur.minFilter = THREE.LinearFilter;
  kuestentextur.magFilter = THREE.LinearFilter;
  kuestentextur.generateMipmaps = false;
  kuestentextur.colorSpace = THREE.NoColorSpace;
  kuestentextur.needsUpdate = true;

  const uniforms = Object.assign(
    THREE.UniformsUtils.clone(THREE.UniformsLib.fog),
    {
      uKueste: { value: kuestentextur },
      uGroesse: { value: GROESSE },
      uDistanzlimit: { value: DISTANZLIMIT },
      // Wert-Stufen (Guide 1.2): Flachwasser eine Stufe dunkler als der Sand,
      // die Tiefe als dunkelste Fläche, aber nicht mehr pechblau abgesetzt.
      uFlach: { value: new THREE.Color('#33a89b') },
      uTief: { value: new THREE.Color('#2a738c') },
      uGlanz: { value: new THREE.Color('#d3f4ec') },
      uZeit: { value: 0 },
      uPhase: { value: variantenphase(variant) },
    },
  );

  const material = new THREE.ShaderMaterial({
    name: 'Wasserflaeche_Oberflaeche',
    uniforms,
    fog: true,
    toneMapped: false,
    vertexShader: /* glsl */ `
      varying vec2 vXZ;
      #include <fog_pars_vertex>

      void main() {
        vXZ = position.xz;
        vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
        gl_Position = projectionMatrix * mvPosition;
        #include <fog_vertex>
      }
    `,
    fragmentShader: /* glsl */ `
      uniform sampler2D uKueste;
      uniform float uGroesse;
      uniform float uDistanzlimit;
      uniform vec3 uFlach;
      uniform vec3 uTief;
      uniform vec3 uGlanz;
      uniform float uZeit;
      uniform float uPhase;

      varying vec2 vXZ;
      #include <fog_pars_fragment>

      void main() {
        vec2 uvKueste = vXZ / uGroesse + 0.5;
        float distanz = (texture2D(uKueste, uvKueste).r * 2.0 - 1.0)
                        * uDistanzlimit;

        // In der Ostlagune reicht das Flachwasser weiter hinaus.
        vec2 lagune = (vXZ - vec2(28.0, -2.0)) / vec2(12.0, 9.0);
        float flachbreite = mix(8.5, 15.0, exp(-dot(lagune, lagune)));
        // Organische Flachwassergrenze: überlagerte Wellen heben die Breite
        // lokal an und ab, damit die Lagunenkante geschwungen statt als
        // geradlinige Ellipsen-/Rechteckkante verläuft.
        flachbreite += 0.9 * sin(0.42 * vXZ.x + 0.31 * vXZ.y)
                     + 0.6 * sin(0.23 * vXZ.x - 0.55 * vXZ.y + 2.1)
                     + 0.35 * sin(0.77 * vXZ.x + 1.13 * vXZ.y + 4.4);
        // Breiter, weich gestaffelter Übergang: das tiefe Blau ist erst weit
        // draußen voll erreicht, der Horizont bricht nicht hart ab.
        float tiefe = smoothstep(0.6, 2.2 * flachbreite, distanz);
        vec3 farbe = mix(uFlach, uTief, tiefe);

        float a = sin(dot(vXZ, vec2(1.37, 0.81)) + 1.10 * uZeit + uPhase);
        float b = sin(dot(vXZ, vec2(-1.11, 2.16)) - 0.83 * uZeit - uPhase);
        float c = sin(dot(vXZ, vec2(2.46, 0.53)) + 0.67 * uZeit);
        float welle = 0.55 * a + 0.30 * b + 0.15 * c;

        // Feine Details ausblenden, sobald sie kaum noch auflösbar sind.
        float meterProPixel = max(length(dFdx(vXZ)), length(dFdy(vXZ)));
        float detail = 1.0 - smoothstep(0.25, 1.2, meterProPixel);

        float glitzer = smoothstep(0.76, 0.99, a)
                      * smoothstep(0.76, 0.99, b)
                      * smoothstep(0.12, 0.92, c);

        farbe *= 1.0 + 0.045 * welle * detail;
        farbe = mix(farbe, uGlanz, glitzer * detail * mix(0.14, 0.08, tiefe));

        gl_FragColor = vec4(farbe, 1.0);
        #include <encodings_fragment>
        #include <fog_fragment>
      }
    `,
  });

  const geometrie = new THREE.PlaneGeometry(GROESSE, GROESSE);
  geometrie.rotateX(-Math.PI / 2);

  const oberflaeche = new THREE.Mesh(geometrie, material);
  oberflaeche.name = 'Wasseroberflaeche_128x128';
  oberflaeche.position.y = WASSER_Y;
  gruppe.add(oberflaeche);

  // Absolute Zeit in Sekunden, kein Frame-Delta.
  gruppe.userData.update = (t) => {
    if (Number.isFinite(t)) uniforms.uZeit.value = t;
  };

  // Optional: fertig interpolierte [x, z]-Stützpunkte in lokalen Metern.
  // Der letzte Punkt wird mit dem ersten verbunden; keine Nachskalierung.
  gruppe.userData.setKuestenkontur = (punkte) => {
    if (
      !Array.isArray(punkte) ||
      punkte.length < 3 ||
      !punkte.every((p) =>
        Array.isArray(p) && Number.isFinite(p[0]) && Number.isFinite(p[1])
      ) ||
      !(polygonflaeche(punkte) > 0)
    ) {
      throw new TypeError('Küstenkontur als Liste von [x, z]-Punkten erwartet.');
    }

    kuestentextur.image.data = createDistanzdaten(punkte);
    kuestentextur.needsUpdate = true;
  };

  return gruppe;
}
window.INSEL_ASSETS.waterSurface = createWasserflaeche;
window.INSEL_UFER = window.INSEL_UFER || {}; Object.assign(window.INSEL_UFER, { createWasserflaeche: createWasserflaeche });
})();

// ---- schaumstreifen.js (createSchaumstreifen) ----
(function () {
'use strict';
const THREE = window.THREE;
const ufer = window.INSEL_UFER;
const WASSER_Y = -0.12;
const SCHRITT = 0.12;
const { euclideanModulo, lerp, smoothstep } = THREE.MathUtils;

const VARIANTEN = {
  a: {
    anker: [-13, -27],
    abschnitte: [[-6, 6]],
    breite: 0.62,
    abstand: 0.07,
    deckkraft: 0.88,
  },
  b: {
    anker: [22, -2],
    abschnitte: [[-2.75, -1.35], [-0.92, 0.63], [1.15, 2.2]],
    breite: 0.33,
    abstand: 0.10,
    deckkraft: 0.64,
  },
};

function lesekontur() {
  const { createInselUferkontur } = ufer;
  if (typeof createInselUferkontur !== 'function') {
    throw new Error('schaumstreifen.js benötigt createInselUferkontur aus ufer-eckstueck.js.');
  }

  const kontur = createInselUferkontur();
  const kurve = kontur?.curve ?? kontur;
  const roh = typeof kurve?.getSpacedPoints === 'function'
    ? kurve.getSpacedPoints(1024)
    : kontur?.points ?? kontur;

  if (!Array.isArray(roh)) {
    throw new TypeError('Die Inselkontur muss eine Kurve oder ein Punktring sein.');
  }

  // [x, z], Vector2(x, z) oder Vector3(x, y, z).
  const ring = [];
  const epsilon = 1e-6;

  for (const p of roh) {
    const [x, z] = Array.isArray(p) ? p : [p?.x, p?.z ?? p?.y];
    if (!Number.isFinite(x) || !Number.isFinite(z)) {
      throw new TypeError('Ungültiger XZ-Punkt in der Inselkontur.');
    }

    const punkt = new THREE.Vector2(x, z);
    if (!ring.length || punkt.distanceTo(ring[ring.length - 1]) > epsilon) {
      ring.push(punkt);
    }
  }

  if (ring.length > 1 && ring[0].distanceTo(ring[ring.length - 1]) <= epsilon) {
    ring.pop();
  }
  if (ring.length < 3) {
    throw new Error('Die Inselkontur enthält weniger als drei verschiedene Punkte.');
  }

  const laengen = [0];
  let doppelteFlaeche = 0;
  for (let i = 0; i < ring.length; i++) {
    const a = ring[i];
    const b = ring[(i + 1) % ring.length];
    laengen.push(laengen[i] + a.distanceTo(b));
    doppelteFlaeche += a.cross(b);
  }

  if (Math.abs(doppelteFlaeche) <= epsilon) {
    throw new Error('Die Inselkontur umschließt keine Fläche.');
  }

  const umfang = laengen[ring.length];

  function punktBei(meter) {
    const s = euclideanModulo(meter, umfang);
    let links = 0;
    let rechts = ring.length;

    while (rechts - links > 1) {
      const mitte = (links + rechts) >>> 1;
      if (laengen[mitte] <= s) links = mitte;
      else rechts = mitte;
    }

    const t = (s - laengen[links]) / (laengen[links + 1] - laengen[links]);
    return ring[links].clone().lerp(ring[(links + 1) % ring.length], t);
  }

  function meterNahe([x, z]) {
    const ziel = new THREE.Vector2(x, z);
    const kante = new THREE.Vector2();
    const delta = new THREE.Vector2();
    let besterAbstand = Infinity;
    let bestePosition = 0;

    for (let i = 0; i < ring.length; i++) {
      const a = ring[i];
      kante.subVectors(ring[(i + 1) % ring.length], a);
      delta.subVectors(ziel, a);
      const t = THREE.MathUtils.clamp(delta.dot(kante) / kante.lengthSq(), 0, 1);
      const abstand = delta.addScaledVector(kante, -t).lengthSq();

      if (abstand < besterAbstand) {
        besterAbstand = abstand;
        bestePosition = lerp(laengen[i], laengen[i + 1], t);
      }
    }

    return bestePosition;
  }

  return { punktBei, meterNahe, umlauf: Math.sign(doppelteFlaeche) };
}

function hash(x, y, seed) {
  let n = Math.imul(x + seed, 374761393) ^ Math.imul(y, 668265263);
  n = Math.imul(n ^ (n >>> 13), 1274126177);
  return ((n ^ (n >>> 16)) >>> 0) / 4294967296;
}

// Entlang U periodisch, damit die Textur ohne sichtbare Naht treiben kann.
function rauschen(u, v, spalten, zeilen, seed) {
  const x = u * spalten;
  const y = v * zeilen;
  const ix = Math.floor(x);
  const iy = Math.floor(y);
  const nx = (ix + 1) % spalten;
  const tx = smoothstep(x - ix, 0, 1);
  const ty = smoothstep(y - iy, 0, 1);

  return lerp(
    lerp(hash(ix, iy, seed), hash(nx, iy, seed), tx),
    lerp(hash(ix, iy + 1, seed), hash(nx, iy + 1, seed), tx),
    ty,
  );
}

function createSchaumtextur() {
  const breite = 256;
  const hoehe = 64;
  const pixel = new Uint8Array(breite * hoehe * 4);

  for (let y = 0; y < hoehe; y++) {
    const v = (y + 0.5) / hoehe;
    for (let x = 0; x < breite; x++) {
      const u = (x + 0.5) / breite;
      const versatz = (rauschen(u, v, 9, 3, 17) - 0.5) * 0.25;
      const grob = rauschen(u, v, 22, 7, 43);
      const fein = rauschen(u, v, 87, 23, 71);
      const kamm = 1 - smoothstep(Math.abs(v - 0.27 - versatz), 0.025, 0.18);
      const flocken = 1 - smoothstep(Math.abs(v - 0.57 + versatz), 0.04, 0.26);
      const alpha =
        0.81 * kamm * smoothstep(0.65 * grob + 0.35 * fein, 0.19, 0.68)
        + 0.19 * flocken * smoothstep(0.45 * grob + 0.55 * fein, 0.47, 0.78);

      const i = (y * breite + x) * 4;
      pixel[i] = pixel[i + 1] = pixel[i + 2] = 255;
      pixel[i + 3] = Math.round(255 * alpha);
    }
  }

  const textur = new THREE.DataTexture(pixel, breite, hoehe, THREE.RGBAFormat);
  textur.name = 'Schaumstreifen_Alphamaske';
  textur.wrapS = THREE.RepeatWrapping;
  textur.wrapT = THREE.ClampToEdgeWrapping;
  textur.magFilter = THREE.LinearFilter;
  textur.minFilter = THREE.LinearMipmapLinearFilter;
  textur.generateMipmaps = true;
  textur.needsUpdate = true;
  return textur;
}

function createSchaumstreifen(variant = 'a') {
  if (variant !== 'a' && variant !== 'b') {
    throw new RangeError("Schaumstreifen: Variante muss 'a' oder 'b' sein.");
  }

  const profil = VARIANTEN[variant];
  const { punktBei, meterNahe, umlauf } = lesekontur();
  const mitte = meterNahe(profil.anker);
  const positionen = [];
  const uvs = [];
  const musterU = [];
  const indizes = [];

  for (const [start, ende] of profil.abschnitte) {
    const laenge = ende - start;
    const schritte = Math.ceil(laenge / SCHRITT);
    const basis = positionen.length / 3;

    for (let i = 0; i <= schritte; i++) {
      const u = i / schritte;
      const lokal = lerp(start, ende, u);
      const s = mitte + lokal;
      const p = punktBei(s);
      const tangente = punktBei(s + 0.06).sub(punktBei(s - 0.06)).normalize();

      // Die Umlaufrichtung entscheidet, welche Seite im Wasser liegt.
      const nx = umlauf * tangente.y;
      const nz = -umlauf * tangente.x;
      const innen = profil.abstand + 0.025 * Math.sin(lokal * 3.2);
      const breite = profil.breite
        * (0.70 + 0.22 * Math.sin(Math.PI * u) + 0.08 * Math.sin(lokal * 2.7));

      for (const v of [0, 1]) {
        const abstand = innen + v * breite;
        positionen.push(p.x + nx * abstand, 0, p.y + nz * abstand);
        uvs.push(u, v);
        musterU.push(lokal / 2.8);
      }

      if (i < schritte) {
        const j = basis + 2 * i;
        if (umlauf > 0) {
          indizes.push(j, j + 2, j + 1, j + 1, j + 2, j + 3);
        } else {
          indizes.push(j, j + 1, j + 2, j + 1, j + 3, j + 2);
        }
      }
    }
  }

  const geometrie = new THREE.BufferGeometry();
  geometrie.setAttribute('position', new THREE.Float32BufferAttribute(positionen, 3));
  geometrie.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geometrie.setAttribute('patternU', new THREE.Float32BufferAttribute(musterU, 1));
  geometrie.setIndex(indizes);
  geometrie.computeBoundingBox();

  // Lokaler Ursprung: Mitte der Grundfläche, auf Höhe des Schaumbands.
  const ursprung = geometrie.boundingBox.getCenter(new THREE.Vector3());
  geometrie.translate(-ursprung.x, 0, -ursprung.z);

  const zeit = { value: 0 };
  const material = new THREE.ShaderMaterial({
    name: 'Schaumstreifen_Material',
    uniforms: {
      uSchaum: { value: createSchaumtextur() },
      uZeit: zeit,
      uDeckkraft: { value: profil.deckkraft },
    },
    transparent: true,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -2,
    toneMapped: false,
    vertexShader: `
      attribute float patternU;
      varying vec2 vUv;
      varying float vPatternU;

      void main() {
        vUv = uv;
        vPatternU = patternU;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: `
      uniform sampler2D uSchaum;
      uniform float uZeit;
      uniform float uDeckkraft;
      varying vec2 vUv;
      varying float vPatternU;

      void main() {
        // Nur das Muster driftet; Geometrie und Lücken bleiben am Ufer.
        float phase = 6.283185 * vPatternU - 0.9 * uZeit;
        vec2 sampleUv = vec2(
          vPatternU - 0.045 * uZeit,
          vUv.y + 0.035 * sin(phase)
        );
        float schaum = texture2D(uSchaum, sampleUv).a;
        float enden = smoothstep(0.0, 0.17, min(vUv.x, 1.0 - vUv.x));
        float quer = smoothstep(0.0, 0.12, vUv.y)
                   * (1.0 - smoothstep(0.68, 1.0, vUv.y));
        float alpha = uDeckkraft * schaum * enden * quer;

        gl_FragColor = vec4(0.94, 0.98, 1.0, alpha);
        #include <encodings_fragment>
      }
    `,
  });

  const mesh = new THREE.Mesh(geometrie, material);
  mesh.name = 'Schaumband';
  mesh.renderOrder = 1; // Nach der Wasserfläche bei deren Standardwert 0.

  const group = new THREE.Group();
  group.name = `Schaumstreifen_${variant}`;
  group.position.set(ursprung.x, WASSER_Y, ursprung.z);
  group.add(mesh);

  // Optional aus der Spielschleife aufrufen; ohne Aufruf bleibt der Schaum statisch.
  group.userData.update = (sekunden) => {
    zeit.value = sekunden;
  };

  return group;
}
window.INSEL_ASSETS.foamStrip = createSchaumstreifen;
window.INSEL_UFER = window.INSEL_UFER || {}; Object.assign(window.INSEL_UFER, { createSchaumstreifen: createSchaumstreifen });
})();

// ---- kokospalme.js (createKokospalme) ----
(function () {
'use strict';
const THREE = window.THREE;
const PROFILE = {
  a: {
    height: 5.8,
    leanX: 1.65,
    leanZ: 0.35,
    baseRadius: 0.25,
    crownRadius: 0.17,
    frondLength: 2.65,
    frondWidth: 0.76,
    phase: 0.22,
    seed: 7157,
  },
  b: {
    height: 5.2,
    leanX: -1.05,
    leanZ: 0.52,
    baseRadius: 0.19,
    crownRadius: 0.13,
    frondLength: 2.05,
    frondWidth: 0.56,
    phase: 0.75,
    seed: 9113,
  },
};

const TAU = Math.PI * 2;
let materials;

function randomFrom(seed) {
  return () => {
    seed = (Math.imul(1664525, seed) + 1013904223) >>> 0;
    return seed / 4294967296;
  };
}

function makeTexture(width, height, pixel) {
  const data = new Uint8Array(width * height * 4);
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const i = (y * width + x) * 4;
      const [r, g, b] = pixel((x + 0.5) / width, (y + 0.5) / height);
      data[i] = Math.round(THREE.MathUtils.clamp(r, 0, 255));
      data[i + 1] = Math.round(THREE.MathUtils.clamp(g, 0, 255));
      data[i + 2] = Math.round(THREE.MathUtils.clamp(b, 0, 255));
      data[i + 3] = 255;
    }
  }

  const texture = new THREE.DataTexture(data, width, height, THREE.RGBAFormat);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.magFilter = THREE.LinearFilter;
  texture.minFilter = THREE.LinearMipmapLinearFilter;
  texture.generateMipmaps = true;
  texture.needsUpdate = true;
  return texture;
}

function getMaterials() {
  if (materials) return materials;

  const barkNoise = randomFrom(147);
  const bark = makeTexture(128, 256, (u, v) => {
    const ripple = 0.085 * Math.sin(TAU * u * 3)
      + 0.037 * Math.sin(TAU * u * 7 + 1.1);
    const band = ((v * 29 + ripple) % 1 + 1) % 1;
    const scar = band < 0.11 ? -35 : band < 0.19 ? 16 : 0;
    const fibres = 6 * Math.sin(TAU * u * 37 + 1.8 * Math.sin(TAU * v * 2));
    const tone = scar + fibres + (barkNoise() - 0.5) * 17;
    return [127 + tone, 101 + tone, 73 + tone];
  });
  bark.wrapS = THREE.RepeatWrapping;

  const leafNoise = randomFrom(431);
  const leaf = makeTexture(64, 128, (u, v) => {
    const vein = 1 - Math.min(1, Math.abs(u - 0.5) * 17);
    const pleats = 5 * Math.cos(TAU * (v * 21 - Math.abs(u - 0.5) * 2));
    const tone = vein * 28 + pleats + (leafNoise() - 0.5) * 9;
    return [59 + v * 23 + tone, 119 + v * 18 + tone, 42 + tone * 0.58];
  });

  const huskNoise = randomFrom(803);
  const husk = makeTexture(64, 64, (u, v) => {
    const fibres = 10 * Math.sin(TAU * u * 17 + 2 * Math.sin(TAU * v));
    const tone = fibres + (huskNoise() - 0.5) * 15;
    return [131 + tone, 109 + tone, 59 + tone];
  });
  husk.wrapS = THREE.RepeatWrapping;

  materials = {
    bark: new THREE.MeshStandardMaterial({ map: bark, roughness: 0.95 }),
    leaf: new THREE.MeshStandardMaterial({
      map: leaf,
      roughness: 0.82,
      side: THREE.DoubleSide,
      vertexColors: true,
    }),
    rib: new THREE.MeshStandardMaterial({ color: 0x82924b, roughness: 0.86 }),
    bud: new THREE.MeshStandardMaterial({ color: 0x697642, roughness: 0.9 }),
    nut: new THREE.MeshStandardMaterial({ map: husk, roughness: 0.94 }),
    nutGeometry: new THREE.SphereGeometry(1, 10, 7),
  };
  return materials;
}

function makeMesh(name, geometry, material) {
  const mesh = new THREE.Mesh(geometry, material);
  mesh.name = name;
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  return mesh;
}

function trunkPoint(p, t) {
  return new THREE.Vector3(
    p.leanX * t * t * (1.15 - 0.15 * t),
    p.height * t,
    p.leanZ * t * t,
  );
}

function makeTrunk(p) {
  const rings = 36;
  const sides = 12;
  const positions = [];
  const normals = [];
  const uvs = [];
  const indices = [];

  for (let i = 0; i <= rings; i++) {
    const t = i / rings;
    const center = trunkPoint(p, t);
    const tangent = new THREE.Vector3(
      p.leanX * (2.3 * t - 0.45 * t * t),
      p.height,
      2 * p.leanZ * t,
    ).normalize();
    const axisX = new THREE.Vector3(1, 0, 0)
      .addScaledVector(tangent, -tangent.x).normalize();
    const axisZ = new THREE.Vector3().crossVectors(axisX, tangent);
    const radius = THREE.MathUtils.lerp(p.baseRadius * 0.8, p.crownRadius, t)
      + p.baseRadius * 0.2 * Math.exp(-t * 22);

    for (let j = 0; j <= sides; j++) {
      const angle = TAU * (j % sides) / sides;
      const radial = axisX.clone().multiplyScalar(Math.cos(angle))
        .addScaledVector(axisZ, Math.sin(angle));
      const point = center.clone().addScaledVector(radial, radius);
      positions.push(point.x, point.y, point.z);
      normals.push(radial.x, radial.y, radial.z);
      uvs.push(j / sides, t);

      if (i < rings && j < sides) {
        const a = i * (sides + 1) + j;
        const b = a + sides + 1;
        indices.push(a, b, a + 1, a + 1, b, b + 1);
      }
    }
  }

  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geometry.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3));
  geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geometry.setIndex(indices);
  return geometry;
}

function makeFronds(crown, p, mat, rng) {
  const positions = [];
  const uvs = [];
  const colors = [];
  const indices = [];
  const frondCount = 10;

  for (let i = 0; i < frondCount; i++) {
    const upper = i >= 7;
    const angle = p.phase + (upper ? (i - 7) / 3 + 0.075 : i / 7) * TAU
      + (rng() - 0.5) * 0.23;
    const forward = new THREE.Vector3(Math.cos(angle), 0, Math.sin(angle));
    const sideways = new THREE.Vector3(-Math.sin(angle), 0, Math.cos(angle));
    const length = p.frondLength * (upper ? 0.76 : 1) * (0.88 + rng() * 0.24);
    const lift = length * (upper ? 0.95 : 0.72);
    const drop = length * (upper ? 0.68 : 0.99);
    const sweep = (rng() - 0.5) * 0.48;

    const spine = (t) => {
      const point = forward.clone().multiplyScalar(0.09 + length * t);
      point.addScaledVector(sideways, sweep * t * t);
      point.y = (upper ? 0.15 : 0.02) + lift * t - drop * t * t;
      return point;
    };

    const path = new THREE.CatmullRomCurve3(
      Array.from({ length: 9 }, (_, j) => spine(j / 8)),
    );
    crown.add(makeMesh(
      `Wedelrippe_${i + 1}`,
      new THREE.TubeGeometry(path, 12, upper ? 0.014 : 0.019, 5, false),
      mat.rib,
    ));

    for (const side of [-1, 1]) {
      for (let j = 0; j < 13; j++) {
        const t = 0.14 + j * 0.064 + (side > 0 ? 0.012 : 0);
        const envelope = Math.pow(Math.sin(Math.PI * t), 0.85) * (1 - 0.46 * t);
        const spread = p.frondWidth * envelope * (upper ? 0.84 : 1)
          * (0.88 + rng() * 0.24);
        const root = spine(t);
        const tip = spine(Math.min(1, t + 0.08 + 0.10 * t));
        tip.addScaledVector(sideways, side * spread);
        tip.y -= spread * (upper ? 0.32 : 0.57);

        const cross = tip.clone().sub(root);
        const across = new THREE.Vector3(-cross.z, 0, cross.x).normalize();
        const maxWidth = spread * (0.14 + rng() * 0.05);
        const light = (upper ? 1.07 : 0.88) + rng() * 0.14;
        const first = positions.length / 3;
        const steps = 7;

        // Schmale Ansatzkante, gefaltete Mittelrippe, zulaufende Spitze.
        for (let k = 0; k < steps; k++) {
          const s = k / steps;
          const width = maxWidth * Math.pow(Math.sin(Math.PI * s), 0.72)
            + 0.004 * (1 - s);
          const mid = root.clone().lerp(tip, s);
          mid.y += spread * 0.17 * Math.sin(Math.PI * s);

          for (let col = 0; col < 3; col++) {
            const point = mid.clone().addScaledVector(across, (col - 1) * width);
            if (col !== 1) point.y -= width * 0.40;
            positions.push(point.x, point.y, point.z);
            uvs.push(col / 2, s);
            colors.push(light, light, light);
          }

          if (k < steps - 1) {
            const a = first + k * 3;
            for (let col = 0; col < 2; col++) {
              const n = a + col;
              indices.push(n, n + 1, n + 3, n + 1, n + 4, n + 3);
            }
          }
        }

        const tipIndex = positions.length / 3;
        positions.push(tip.x, tip.y, tip.z);
        uvs.push(0.5, 1);
        colors.push(light, light, light);
        const last = first + (steps - 1) * 3;
        indices.push(last, last + 1, tipIndex, last + 1, last + 2, tipIndex);
      }
    }
  }

  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geometry.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  crown.add(makeMesh('Gefiederte_Wedel', geometry, mat.leaf));
}

function createKokospalme(variant = 'a') {
  const key = variant === 'b' ? 'b' : 'a';
  const p = PROFILE[key];
  const mat = getMaterials();
  const rng = randomFrom(p.seed);

  const palm = new THREE.Group();
  palm.name = `Kokospalme_${key}`;
  palm.add(makeMesh('Gebogener_Stamm', makeTrunk(p), mat.bark));

  const crown = new THREE.Group();
  crown.name = 'Palmenkrone';
  crown.position.copy(trunkPoint(p, 1));
  palm.add(crown);

  const bud = makeMesh('Kronenansatz', mat.nutGeometry, mat.bud);
  bud.position.y = 0.025;
  bud.scale.set(p.crownRadius * 1.52, 0.28, p.crownRadius * 1.46);
  crown.add(bud);

  makeFronds(crown, p, mat, rng);

  const nuts = new THREE.Group();
  nuts.name = 'Kokosnuesse';
  const count = key === 'a' ? 5 : 3;

  for (let i = 0; i < count; i++) {
    const angle = p.phase + i * TAU / count + (rng() - 0.5) * 0.3;
    const radius = p.crownRadius + 0.08 + rng() * 0.05;
    const size = (key === 'a' ? 1 : 0.86) * (0.9 + rng() * 0.2);
    const nut = makeMesh(`Kokosnuss_${i + 1}`, mat.nutGeometry, mat.nut);
    nut.position.set(
      Math.cos(angle) * radius,
      -0.13 - rng() * 0.18,
      Math.sin(angle) * radius,
    );
    nut.scale.set(0.115 * size, 0.165 * size, 0.106 * size);
    nut.rotation.set(Math.sin(angle) * 0.32, angle, -Math.cos(angle) * 0.32);
    nuts.add(nut);
  }

  crown.add(nuts);
  return palm;
}
window.INSEL_ASSETS.palm = createKokospalme;
window.INSEL_UFER = window.INSEL_UFER || {}; Object.assign(window.INSEL_UFER, { createKokospalme: createKokospalme });
})();

// ---- dschungelbaum.js (createDschungelbaum) ----
(function () {
'use strict';
const THREE = window.THREE;
const TAU = Math.PI * 2;
const v3 = (x, y, z) => new THREE.Vector3(x, y, z);

function seededRandom(key) {
  let state = 2166136261;
  for (const char of String(key)) {
    state = Math.imul(state ^ char.codePointAt(0), 16777619);
  }
  return () => {
    state = (state + 0x6D2B79F5) | 0;
    let n = Math.imul(state ^ (state >>> 15), state | 1);
    n ^= n + Math.imul(n ^ (n >>> 7), n | 61);
    return ((n ^ (n >>> 14)) >>> 0) / 4294967296;
  };
}

function makeTexture(width, height, sample, repeat = false) {
  const pixels = new Uint8ClampedArray(width * height * 4);
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const [r, g, b] = sample((x + 0.5) / width, (y + 0.5) / height);
      pixels.set([r, g, b, 255], 4 * (y * width + x));
    }
  }
  const texture = new THREE.DataTexture(
    new Uint8Array(pixels.buffer), width, height, THREE.RGBAFormat
  );
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.magFilter = THREE.LinearFilter;
  texture.minFilter = THREE.LinearMipmapLinearFilter;
  texture.generateMipmaps = true;
  if (repeat) texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
  texture.needsUpdate = true;
  return texture;
}

function makeLeafGeometry() {
  const rows = 8;
  const positions = [], uvs = [], indices = [];
  for (let i = 0; i <= rows; i++) {
    const t = i / rows;
    const arc = i === rows ? 0 : Math.sin(Math.PI * t);
    const width = 0.26 * arc ** 0.85 * (1.15 - 0.35 * t);
    for (const side of [-1, 0, 1]) {
      positions.push(
        side * width,
        0.11 * arc - 0.10 * t * t - 0.28 * width * Math.abs(side),
        t - 0.5
      );
      uvs.push((side + 1) / 2, t);
    }
    if (i === rows) continue;
    for (let j = 0; j < 2; j++) {
      const a = i * 3 + j, b = a + 1, c = a + 3, d = c + 1;
      if (i > 0) indices.push(a, c, b);
      if (i < rows - 1) indices.push(b, c, d);
    }
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  return geometry;
}

function createDschungelbaum(variant = 'a') {
  const random = seededRandom(variant);
  const phase = random() * TAU;
  const tree = new THREE.Group();
  tree.name = `Dschungelbaum_${variant}`;

  const model = new THREE.Group();
  model.name = 'Baumkörper';
  tree.add(model);

  const bark = new THREE.MeshStandardMaterial({
    roughness: 0.96,
    map: makeTexture(128, 256, (u, v) => {
      const warp = 0.55 * Math.sin(TAU * (2 * v + 3 * u))
        + 0.32 * Math.sin(TAU * (5 * v - 2 * u));
      const groove = (0.5 + 0.5 * Math.sin(TAU * 19 * u + warp)) ** 6;
      const grain = Math.sin(TAU * (43 * u - 2 * v) + 1.4 * warp);
      const mottling = Math.sin(TAU * (7 * u + v)) * Math.cos(TAU * 3 * v);
      const d = -32 * groove + 7 * grain + 9 * mottling;
      return [108 + d, 79 + 0.8 * d, 53 + 0.6 * d];
    }, true)
  });

  const leafMaterial = new THREE.MeshStandardMaterial({
    side: THREE.DoubleSide,
    roughness: 0.86,
    map: makeTexture(96, 128, (u, v) => {
      const edge = Math.abs(u - 0.5);
      const midrib = Math.exp(-125 * edge);
      const veins = (0.5 + 0.5 * Math.cos(TAU * (8 * v - 5 * edge))) ** 12;
      const mottling = Math.sin(TAU * (3 * u + v)) * Math.cos(TAU * 4 * v);
      const d = 17 * midrib + 8 * veins * (1 - edge) + 5 * mottling - 17 * edge;
      return [52 + 0.7 * d, 115 + d, 75 + 0.65 * d]; // Basis: #34734b
    })
  });

  function addWood(name, points, radii, rings = 14, sides = 10, flatBase = false) {
    const curve = new THREE.CatmullRomCurve3(points);
    const { normals, binormals } = curve.computeFrenetFrames(rings, false);
    const positions = [], uvs = [], indices = [];
    const stride = sides + 1;
    const repeat = Math.max(1, curve.getLength() / 2.8);
    const point = v3(0, 0, 0);

    for (let j = 0; j <= rings; j++) {
      const t = j / rings;
      const center = curve.getPointAt(t);
      const f = t * (radii.length - 1);
      const k = Math.min(Math.floor(f), radii.length - 2);
      const radius = THREE.MathUtils.lerp(radii[k], radii[k + 1], f - k);
      for (let i = 0; i <= sides; i++) {
        const a = TAU * (i % sides) / sides;
        const ridge = flatBase ? 0.07 + 0.11 * (1 - t) : 0.07;
        const r = radius * (1 + ridge * Math.sin(5 * a + phase + 2 * t));
        point.copy(center)
          .addScaledVector(normals[j], Math.cos(a) * r)
          .addScaledVector(binormals[j], Math.sin(a) * r);
        positions.push(point.x, flatBase && j === 0 ? 0 : Math.max(0, point.y), point.z);
        uvs.push(i / sides, t * repeat);
        if (j < rings && i < sides) {
          const p = j * stride + i;
          indices.push(p, p + 1, p + stride, p + 1, p + stride + 1, p + stride);
        }
      }
    }

    for (const j of [0, rings]) {
      const center = curve.getPointAt(j / rings);
      const cap = positions.length / 3;
      positions.push(center.x, center.y, center.z);
      uvs.push(0.5, j / rings * repeat);
      for (let i = 0; i < sides; i++) {
        const a = j * stride + i;
        if (j === 0) indices.push(cap, a + 1, a);
        else indices.push(cap, a, a + 1);
      }
    }

    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
    geometry.setIndex(indices);
    geometry.computeVertexNormals();

    // Die Normalen an der UV-Naht zusammenführen.
    const normalsAttr = geometry.getAttribute('normal');
    const other = v3(0, 0, 0);
    for (let j = 0; j <= rings; j++) {
      const first = j * stride, last = first + sides;
      point.fromBufferAttribute(normalsAttr, first)
        .add(other.fromBufferAttribute(normalsAttr, last)).normalize();
      normalsAttr.setXYZ(first, point.x, point.y, point.z);
      normalsAttr.setXYZ(last, point.x, point.y, point.z);
    }

    const mesh = new THREE.Mesh(geometry, bark);
    mesh.name = name;
    mesh.castShadow = mesh.receiveShadow = true;
    model.add(mesh);
    return curve;
  }

  const trunk = addWood('Stamm', [
    v3(0, 0, 0), v3(0.08, 1.1, -0.10), v3(-0.15, 2.5, -0.03),
    v3(0.02, 3.6, 0.13), v3(0.17, 4.6, -0.04), v3(-0.04, 5.84, -0.15)
  ], [0.51, 0.29, 0.23, 0.18, 0.14, 0.09, 0.025], 28, 16, true);

  for (let i = 0; i < 5; i++) {
    const a = phase + i * TAU / 5 + (random() - 0.5) * 0.35;
    const length = 0.95 + random() * 0.36;
    const along = (r, y, turn = 0) => v3(
      Math.cos(a + turn) * r, y, Math.sin(a + turn) * r
    );
    addWood(`Brettwurzel_${i + 1}`, [
      along(0.14, 0.83 + random() * 0.22),
      along(0.40, 0.42),
      along(length * 0.72, 0.12, 0.13),
      along(length, 0.012, 0.22)
    ], [0.30, 0.25, 0.13, 0.012], 12, 10);
  }

  // Mittelpunkt und Halbachsen der überlappenden Kronenpolster.
  const lobes = [
    [-1.57, 5.08,  0.37, 1.00, 0.62, 0.90],
    [ 1.53, 5.18, -0.27, 1.04, 0.70, 0.94],
    [-0.54, 5.35, -1.43, 1.00, 0.71, 0.97],
    [ 0.62, 5.09,  1.40, 1.04, 0.66, 0.96],
    [-1.11, 5.65,  1.02, 0.89, 0.71, 0.84],
    [ 1.12, 5.69, -1.01, 0.96, 0.70, 0.85],
    [-0.93, 6.03, -0.49, 0.99, 0.71, 0.96],
    [ 0.82, 6.02,  0.60, 0.99, 0.75, 0.96],
    [ 0.00, 6.30, -0.04, 1.10, 0.70, 1.06]
  ].map(([x, y, z, rx, ry, rz]) => [
    x + (random() - 0.5) * 0.20,
    y + (random() - 0.5) * 0.14,
    z + (random() - 0.5) * 0.20,
    rx, ry, rz
  ]);

  lobes.forEach(([x, y, z], i) => {
    const start = trunk.getPointAt(0.48 + i * 0.037);
    const radius = 0.17 - i * 0.007;
    const branch = addWood(`Ast_${i + 1}`, [
      start,
      v3(x * 0.52, start.y + (y - start.y) * 0.48, z * 0.52),
      v3(x * 0.94, y - 0.12, z * 0.94)
    ], [radius, radius * 0.58, 0.015]);

    if (i < 6) {
      addWood(`Astgabel_${i + 1}`, [
        branch.getPointAt(0.65),
        v3(x * 0.88 - z * 0.24, y - 0.39, z * 0.88 + x * 0.24),
        v3(x - z * 0.40, y - 0.20, z + x * 0.40)
      ], [radius * 0.37, radius * 0.21, 0.009], 8, 8);
    }
  });

  const crown = new THREE.Group();
  crown.name = 'Breitkrone';
  crown.position.set(0, 4.65, 0);
  model.add(crown);

  const leavesPerLobe = 170;
  const leafGeometry = makeLeafGeometry();
  const foliage = new THREE.InstancedMesh(
    leafGeometry, leafMaterial, lobes.length * leavesPerLobe
  );
  foliage.name = 'Blattwerk';
  foliage.castShadow = foliage.receiveShadow = true;
  crown.add(foliage);

  const leaf = new THREE.Object3D();
  leaf.rotation.order = 'YXZ';
  const tint = new THREE.Color();
  const point = v3(0, 0, 0);
  const bounds = new THREE.Box3();
  const vertices = leafGeometry.getAttribute('position');
  let index = 0;

  for (const [x, y, z, rx, ry, rz] of lobes) {
    for (let i = 0; i < leavesPerLobe; i++) {
      const a = random() * TAU;
      const h = 2 * random() - 1;
      const r = i % 5 === 0 ? 0.72 * Math.cbrt(random()) : 0.70 + 0.30 * random();
      const horizontal = r * Math.sqrt(1 - h * h);
      leaf.position.set(
        x + rx * horizontal * Math.cos(a),
        y + ry * r * h - crown.position.y,
        z + rz * horizontal * Math.sin(a)
      );
      leaf.rotation.set(
        0.23 - 0.28 * h + (random() - 0.5) * 0.76,
        Math.PI / 2 - a + (random() - 0.5) * 1.8,
        (random() - 0.5) * 1.25
      );
      const size = 0.30 + 0.31 * random();
      leaf.scale.set(size * (0.83 + 0.37 * random()), size, size);
      leaf.updateMatrix();

      const light = 0.78 + 0.38 * random() + 0.10 * h;
      tint.setRGB(light * (0.93 + 0.14 * random()), light, light * 0.97);
      foliage.setMatrixAt(index, leaf.matrix);
      foliage.setColorAt(index++, tint);

      // Die tatsächlichen Blattspitzen für die Ruhemaße erfassen.
      for (let j = 0; j < vertices.count; j++) {
        bounds.expandByPoint(point.fromBufferAttribute(vertices, j).applyMatrix4(leaf.matrix));
      }
    }
  }
  foliage.instanceMatrix.needsUpdate = true;
  foliage.instanceColor.needsUpdate = true;
  foliage.boundingBox = bounds;
  foliage.boundingSphere = bounds.getBoundingSphere(new THREE.Sphere());

  const restBox = new THREE.Box3().setFromObject(model, true);
  const size = restBox.getSize(v3(0, 0, 0));
  const center = restBox.getCenter(v3(0, 0, 0));
  model.scale.set(5 / size.x, 7 / size.y, 5 / size.z);
  model.position.set(
    -center.x * model.scale.x,
    -restBox.min.y * model.scale.y,
    -center.z * model.scale.z
  );

  tree.userData.update = (t) => {
    crown.rotation.x = 0.018 * Math.sin(0.73 * t + phase);
    crown.rotation.z = 0.025 * Math.sin(0.51 * t + phase);
  };

  tree.updateMatrixWorld(true);
  return tree;
}
window.INSEL_ASSETS.jungleTree = createDschungelbaum;
window.INSEL_UFER = window.INSEL_UFER || {}; Object.assign(window.INSEL_UFER, { createDschungelbaum: createDschungelbaum });
})();

// ---- farnbueschel.js (createFarnbueschel) ----
(function () {
'use strict';
const THREE = window.THREE;
function seededRandom(key) {
  let state = 2166136261;
  for (let i = 0; i < key.length; i++) {
    state = Math.imul(state ^ key.charCodeAt(i), 16777619);
  }
  state = (state >>> 0) || 1;

  return () => {
    state ^= state << 13;
    state ^= state >>> 17;
    state ^= state << 5;
    return (state >>> 0) / 4294967296;
  };
}

function createLeafTexture(random) {
  const width = 64;
  const height = 128;
  const pixels = new Uint8Array(width * height * 4);
  const [r, g, b] = [0x34, 0x73, 0x4b];

  for (let y = 0; y < height; y++) {
    const v = y / (height - 1);
    for (let x = 0; x < width; x++) {
      const d = Math.abs(2 * x / (width - 1) - 1);
      const midrib = Math.exp(-((d / 0.065) ** 2));
      const phase = (v - 0.23 * d) * 12;
      const sideVeins =
        Math.exp(-(((phase - Math.round(phase)) * 9) ** 2)) *
        (1 - d) * 0.32;
      const vein = midrib + sideVeins;
      const shade = 0.89 + 0.17 * v - 0.19 * d ** 3 +
        0.07 * (random() - 0.5);
      const i = 4 * (y * width + x);

      pixels[i] = r * shade + 26 * vein;
      pixels[i + 1] = g * shade + 31 * vein;
      pixels[i + 2] = b * shade + 14 * vein;
      pixels[i + 3] = 255;
    }
  }

  const texture = new THREE.DataTexture(pixels, width, height, THREE.RGBAFormat);
  texture.name = 'Farnblatt – prozedurale Adern';
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.generateMipmaps = true;
  texture.minFilter = THREE.LinearMipmapLinearFilter;
  texture.magFilter = THREE.LinearFilter;
  texture.needsUpdate = true;
  return texture;
}

function createFarnbueschel(variant = 'a') {
  const key = String(variant);
  const random = seededRandom(`farn/form/${key}`);
  const range = (min, max) => min + (max - min) * random();

  const group = new THREE.Group();
  group.name = `Farnbueschel-${key}`;

  const crown = new THREE.Group();
  crown.name = 'Farnkrone';
  group.add(crown);

  const leafMaterial = new THREE.MeshStandardMaterial({
    map: createLeafTexture(seededRandom(`farn/textur/${key}`)),
    vertexColors: true,
    side: THREE.DoubleSide,
    roughness: 0.88,
  });
  const stemMaterial = new THREE.MeshStandardMaterial({
    color: '#487749',
    roughness: 0.9,
  });

  const sideAxis = new THREE.Vector3(1, 0, 0);
  const wind = [];

  function addFrond(angle, reach, rise, arc, pairs, leafletSize) {
    const frond = new THREE.Group();
    frond.name = `Wedel-${wind.length + 1}`;
    frond.rotation.y = angle;
    crown.add(frond);

    const positions = [];
    const uvs = [];
    const colors = [];
    const indices = [];

    const point = (s) => new THREE.Vector3(
      0,
      rise * Math.sin(arc * s),
      reach * s * (0.45 + 0.55 * s),
    );

    const tangent = (s) => new THREE.Vector3(
      0,
      rise * arc * Math.cos(arc * s),
      reach * (0.45 + 1.1 * s),
    ).normalize();

    function addBlade(root, tip, normal, halfWidth, sweep, tint) {
      const first = positions.length / 3;
      const rows = 12;
      const axis = tip.clone().sub(root);
      const length = axis.length();
      const across = new THREE.Vector3().crossVectors(normal, axis).normalize();

      for (let row = 0; row <= rows; row++) {
        const v = row / rows;
        const envelope = Math.sin(Math.PI * v);
        const serration = row % 2 === 0 ? 1 : 0.88;
        const width = halfWidth * Math.max(0.005, envelope ** 0.78) *
          (1.15 - 0.43 * v) * serration;
        const center = root.clone().addScaledVector(axis, v)
          .addScaledVector(across, sweep * length * v * v)
          .addScaledVector(normal, length * (0.10 * envelope - 0.09 * v * v));

        for (let column = 0; column < 3; column++) {
          const side = column - 1;
          const p = center.clone()
            .addScaledVector(across, side * width)
            .addScaledVector(normal, -Math.abs(side) * width * 0.23);
          positions.push(p.x, p.y, p.z);
          uvs.push(column / 2, v);
          colors.push(tint, tint, tint);
        }

        if (row < rows) {
          for (let column = 0; column < 2; column++) {
            const a = first + row * 3 + column;
            indices.push(a, a + 3, a + 1, a + 1, a + 3, a + 4);
          }
        }
      }
    }

    for (let i = 0; i < pairs; i++) {
      const s = 0.16 + 0.73 * i / (pairs - 1);
      const profile = Math.sin(Math.PI * s) ** 0.85 * (1 - 0.24 * s);

      for (const side of [-1, 1]) {
        const u = s + range(-0.014, 0.014);
        const root = point(u);
        const forward = tangent(u);
        const normal = forward.clone().cross(sideAxis).normalize();
        const length = leafletSize * profile * range(0.87, 1.12);
        const tip = root.clone()
          .addScaledVector(sideAxis, side * length * 0.93)
          .addScaledVector(forward, length * (0.40 + 0.40 * u))
          .addScaledVector(normal, length * range(-0.09, 0.12));

        addBlade(root, tip, normal, length * range(0.12, 0.17),
          -side * 0.10, range(0.76, 1.10));
      }
    }

    const tipRoot = point(0.88);
    addBlade(
      tipRoot,
      point(1).addScaledVector(tangent(1), 0.04),
      tangent(0.92).cross(sideAxis).normalize(),
      leafletSize * 0.095,
      0,
      range(0.92, 1.08),
    );

    const leaves = new THREE.BufferGeometry();
    leaves.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    leaves.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
    leaves.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
    leaves.setIndex(indices);
    leaves.computeVertexNormals();

    const stemPath = new THREE.CatmullRomCurve3(
      Array.from({ length: 13 }, (_, i) => point(0.98 * i / 12)),
    );
    const stem = new THREE.TubeGeometry(stemPath, 28, 0.0028, 5, false);

    function makeSwayMesh(geometry, material) {
      const position = geometry.getAttribute('position');
      const offsets = new Float32Array(position.count * 3);
      for (let i = 0; i < position.count; i++) {
        const u = THREE.MathUtils.clamp(
          0.58 * position.getZ(i) / reach + 0.42 * position.getY(i) / rise,
          0, 1,
        );
        const bend = u * u;
        // Nur horizontal biegen: Die Unterseite bleibt auf Bodenhöhe.
        offsets[3 * i] = 0.035 * bend;
        offsets[3 * i + 2] = 0.016 * bend;
      }
      geometry.morphTargetsRelative = true;
      geometry.morphAttributes.position = [
        new THREE.BufferAttribute(offsets, 3),
      ];

      const mesh = new THREE.Mesh(geometry, material);
      frond.add(mesh);
      return mesh;
    }

    wind.push({
      leaves: makeSwayMesh(leaves, leafMaterial),
      stem: makeSwayMesh(stem, stemMaterial),
      phase: angle + range(-0.45, 0.45),
    });
  }

  const startAngle = range(0, Math.PI * 2);
  for (let i = 0; i < 8; i++) {
    addFrond(
      startAngle + i * Math.PI / 4 + range(-0.16, 0.16),
      range(0.53, 0.67), range(0.39, 0.55), range(2.22, 2.62),
      11 + Math.floor(range(0, 3)), range(0.13, 0.17),
    );
  }

  for (let i = 0; i < 5; i++) {
    addFrond(
      startAngle + 0.32 + i * 2 * Math.PI / 5 + range(-0.18, 0.18),
      range(0.25, 0.43), range(0.62, 0.79), range(1.72, 2.17),
      9 + Math.floor(range(0, 3)), range(0.09, 0.13),
    );
  }

  // Ungestellte Geometrie messen und die Ruhemaße exakt einstellen.
  group.updateMatrixWorld(true);
  const bounds = new THREE.Box3().setFromObject(crown, true);
  const size = bounds.getSize(new THREE.Vector3());
  const center = bounds.getCenter(new THREE.Vector3());

  crown.scale.set(1.4 / size.x, 0.8 / size.y, 1.4 / size.z);
  crown.position.set(
    -center.x * crown.scale.x,
    -bounds.min.y * crown.scale.y,
    -center.z * crown.scale.z,
  );
  group.updateMatrixWorld(true);

  group.userData.update = (t) => {
    if (!Number.isFinite(t)) return;

    for (const { leaves, stem, phase } of wind) {
      const sway = 0.75 * Math.sin(1.15 * t + phase) +
        0.25 * Math.sin(0.63 * t + 1.8 * phase);
      leaves.morphTargetInfluences[0] = sway;
      stem.morphTargetInfluences[0] = sway;
    }
  };

  return group;
}
window.INSEL_ASSETS.fern = createFarnbueschel;
window.INSEL_UFER = window.INSEL_UFER || {}; Object.assign(window.INSEL_UFER, { createFarnbueschel: createFarnbueschel });
})();

// ---- buschgruppe.js (createBuschgruppe) ----
(function () {
'use strict';
const THREE = window.THREE;
// Deckung eine Wert-Stufe dunkler als Boden/Wasser, damit Busch-Silhouetten
// vor dem Sand stehen (UNREAL_STYLE_GUIDE 1.2/1.6).
const BLAETTERGRUEN = 0x2c6140;

// Pro Krone: Mittelpunkt x, y, z und Halbachsen rx, ry, rz in Metern.
const KRONEN = {
  a: [
    [-0.69, 0.40,  0.09, 0.61, 0.40, 0.48],
    [ 0.59, 0.43,  0.16, 0.63, 0.43, 0.51],
    [ 0.04, 0.46, -0.40, 0.68, 0.45, 0.54],
    [-0.30, 0.76, -0.08, 0.64, 0.56, 0.56],
    [ 0.40, 0.72, -0.13, 0.59, 0.49, 0.50],
    [ 0.02, 0.36,  0.43, 0.58, 0.36, 0.48],
  ],
  b: [
    [-0.52, 0.20,  0.04, 0.48, 0.20, 0.34],
    [ 0.43, 0.20, -0.06, 0.50, 0.20, 0.36],
    [-0.09, 0.27, -0.10, 0.47, 0.27, 0.39],
    [ 0.12, 0.16,  0.22, 0.40, 0.16, 0.28],
  ],
};

function zufallMitSeed(seed) {
  return () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  };
}

function graustufenTextur(grau, n, kacheln = false) {
  const rgba = new Uint8Array(n * n * 4);
  for (let i = 0; i < grau.length; i++) {
    rgba.set([grau[i], grau[i], grau[i], 255], i * 4);
  }
  const map = new THREE.DataTexture(rgba, n, n, THREE.RGBAFormat);
  // Die Textur moduliert die Materialfarbe als linearer Helligkeitsfaktor.
  map.colorSpace = THREE.NoColorSpace;
  map.generateMipmaps = true;
  map.minFilter = THREE.LinearMipmapLinearFilter;
  map.magFilter = THREE.LinearFilter;
  if (kacheln) map.wrapS = map.wrapT = THREE.RepeatWrapping;
  map.needsUpdate = true;
  return map;
}

function kronenTextur() {
  const n = 128;
  const grau = new Uint8Array(n * n).fill(162);
  const zufall = zufallMitSeed(7231);

  // Überlappende, gedrehte Blattformen mit angedeuteten Mittelrippen.
  for (let i = 0; i < 320; i++) {
    const x = Math.floor(zufall() * n);
    const y = Math.floor(zufall() * n);
    const winkel = zufall() * Math.PI * 2;
    const c = Math.cos(winkel);
    const s = Math.sin(winkel);
    const laenge = 3 + zufall() * 5;
    const breite = laenge * (0.35 + zufall() * 0.2);
    const ton = 181 + zufall() * 52;
    const rand = Math.ceil(laenge);

    for (let dy = -rand; dy <= rand; dy++) {
      for (let dx = -rand; dx <= rand; dx++) {
        const u = (dx * c + dy * s) / laenge;
        const v = (-dx * s + dy * c) / breite;
        const form = u * u + v * v;
        if (form >= 1) continue;
        const rippe = Math.abs(v) < 0.16 ? 12 * (1 - Math.abs(u)) : 0;
        const px = (x + dx + n) % n;
        const py = (y + dy + n) % n;
        grau[py * n + px] = ton - 22 * form + rippe;
      }
    }
  }
  return graustufenTextur(grau, n, true);
}

function blattTextur() {
  const n = 64;
  const grau = new Uint8Array(n * n);
  for (let y = 0; y < n; y++) {
    for (let x = 0; x < n; x++) {
      const u = Math.abs((x + 0.5) / n * 2 - 1);
      const v = y / (n - 1);
      const mittelrippe = 25 * Math.exp(-u * u * 560) * (1 - 0.65 * v);
      const seitennerven = 8 * Math.pow(
        0.5 + 0.5 * Math.cos((v - u * 0.18) * Math.PI * 18), 8
      );
      grau[y * n + x] = 214 + 11 * v - 21 * u + mittelrippe + seitennerven;
    }
  }
  return graustufenTextur(grau, n);
}

function kronenGeometrie() {
  const geo = new THREE.SphereGeometry(1, 20, 14);
  const p = geo.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i);
    const y = p.getY(i);
    const z = p.getZ(i);
    const f = 1 + 0.055 * Math.sin(8 * x + 3 * y) * Math.cos(7 * z - 2 * y)
                + 0.028 * Math.sin(11 * z + 5 * x);
    p.setXYZ(i, x * f, y * f, z * f);
  }
  geo.computeVertexNormals();
  return geo;
}

function blattGeometrie() {
  const position = [];
  const uv = [];
  const index = [];
  const segmente = 6;

  for (let i = 0; i <= segmente; i++) {
    const t = i / segmente;
    const profil = Math.pow(Math.sin(Math.PI * t), 0.8);
    const breite = Math.max(0.002, 0.23 * profil * (1.15 - 0.45 * t));
    const bogen = 0.12 * profil - 0.055 * t * t;
    for (let seite = -1; seite <= 1; seite++) {
      position.push(seite * breite, bogen - Math.abs(seite) * 0.05 * profil, t);
      uv.push((seite + 1) / 2, t);
    }
    if (i < segmente) {
      for (let j = 0; j < 2; j++) {
        const k = i * 3 + j;
        index.push(k, k + 3, k + 1, k + 1, k + 3, k + 4);
      }
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(position, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  geo.setIndex(index);
  geo.computeVertexNormals();
  return geo;
}

function createBuschgruppe(variant = 'a') {
  const typ = variant === 'b' ? 'b' : 'a';
  const niedrig = typ === 'b';
  const kronen = KRONEN[typ];
  const blaetterJeKrone = niedrig ? 22 : 28;
  const zufall = zufallMitSeed(niedrig ? 8417 : 2761);
  const gruppe = new THREE.Group();
  gruppe.name = `Buschgruppe_${typ}`;

  const kronenMesh = new THREE.InstancedMesh(
    kronenGeometrie(),
    new THREE.MeshStandardMaterial({
      color: BLAETTERGRUEN,
      map: kronenTextur(),
      roughness: 0.96,
    }),
    kronen.length
  );
  const blattMesh = new THREE.InstancedMesh(
    blattGeometrie(),
    new THREE.MeshStandardMaterial({
      color: BLAETTERGRUEN,
      map: blattTextur(),
      roughness: 0.84,
      side: THREE.DoubleSide,
    }),
    kronen.length * blaetterJeKrone
  );
  kronenMesh.name = 'Laubkronen';
  blattMesh.name = 'Einzelblaetter';

  const transform = new THREE.Object3D();
  const farbe = new THREE.Color();
  const punkt = new THREE.Vector3();
  const grenzen = new THREE.Box3();

  function instanzSetzen(mesh, i, ton) {
    transform.updateMatrix();
    mesh.setMatrixAt(i, transform.matrix);
    mesh.setColorAt(i, farbe.setRGB(ton * 0.96, ton, ton * 0.92));
    const p = mesh.geometry.attributes.position;
    for (let j = 0; j < p.count; j++) {
      punkt.fromBufferAttribute(p, j).applyMatrix4(transform.matrix);
      grenzen.expandByPoint(punkt);
    }
  }

  let blattIndex = 0;
  kronen.forEach(([x, y, z, rx, ry, rz], i) => {
    transform.position.set(x, y, z);
    transform.rotation.set(0, zufall() * Math.PI * 2, 0, 'YXZ');
    transform.scale.set(rx, ry, rz);
    instanzSetzen(kronenMesh, i, 0.86 + 0.14 * zufall());

    // Ansatzpunkte auf derselben gedrehten Krone verteilen.
    const drehung = transform.rotation.y;
    const c = Math.cos(drehung);
    const s = Math.sin(drehung);
    for (let j = 0; j < blaetterJeKrone; j++) {
      const azimut = (j + zufall()) / blaetterJeKrone * Math.PI * 2;
      const hoehenanteil = 0.10 + 0.87 * zufall();
      const ring = 0.96 * Math.sqrt(1 - hoehenanteil * hoehenanteil);
      const dx = rx * Math.sin(azimut) * ring;
      const dz = rz * Math.cos(azimut) * ring;
      const laenge = niedrig ? 0.13 + 0.14 * zufall() : 0.17 + 0.23 * zufall();

      transform.position.set(x + c * dx + s * dz, y + ry * hoehenanteil, z - s * dx + c * dz);
      transform.rotation.set(
        niedrig ? 0.18 - 0.48 * zufall() : 0.16 - 0.72 * zufall(),
        Math.atan2(dx, dz) + drehung + (zufall() - 0.5) * 0.55,
        (zufall() - 0.5) * 0.55,
        'YXZ'
      );
      transform.scale.set(laenge * (0.85 + 0.30 * zufall()), laenge, laenge);
      instanzSetzen(blattMesh, blattIndex++, 0.83 + 0.17 * zufall());
    }
  });

  // X/Z-Mitte der Gesamtform und tiefster Punkt treffen den Gruppenursprung.
  const mitte = grenzen.getCenter(new THREE.Vector3());
  const mass = grenzen.getSize(new THREE.Vector3());
  for (const mesh of [kronenMesh, blattMesh]) {
    mesh.position.set(-mitte.x, -grenzen.min.y, -mitte.z);
    mesh.instanceMatrix.needsUpdate = true;
    mesh.instanceColor.needsUpdate = true;
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    gruppe.add(mesh);
  }

  gruppe.userData.footprintRadius = 0.5 * Math.hypot(mass.x, mass.z);
  return gruppe;
}
window.INSEL_ASSETS.bush = createBuschgruppe;
window.INSEL_UFER = window.INSEL_UFER || {}; Object.assign(window.INSEL_UFER, { createBuschgruppe: createBuschgruppe });
})();

// ---- basalt-felsgruppe.js (createBasaltFelsgruppe) ----
(function () {
'use strict';
const THREE = window.THREE;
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

function createBasaltFelsgruppe(variant = 'a') {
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
window.INSEL_ASSETS.basaltRock = createBasaltFelsgruppe;
window.INSEL_UFER = window.INSEL_UFER || {}; Object.assign(window.INSEL_UFER, { createBasaltFelsgruppe: createBasaltFelsgruppe });
})();

// ---- treibholzstamm.js (createTreibholzstamm) ----
(function () {
'use strict';
const THREE = window.THREE;
function createTreibholzstamm(variant = 'a') {
  const variantName = String(variant);
  const group = new THREE.Group();
  group.name = `Treibholzstamm_${variantName}`;

  let seed = 2166136261;
  for (let i = 0; i < variantName.length; i++) {
    seed = Math.imul(seed ^ variantName.charCodeAt(i), 16777619);
  }

  const TAU = Math.PI * 2;
  const mix = (a, b, t) => a + (b - a) * t;
  const smooth = (a, b, x) => {
    const t = THREE.MathUtils.clamp((x - a) / (b - a), 0, 1);
    return t * t * (3 - 2 * t);
  };

  function hash(x, y) {
    let h = seed ^ Math.imul(x, 374761393) ^ Math.imul(y, 668265263);
    h = Math.imul(h ^ (h >>> 13), 1274126177);
    return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
  }

  // Interpoliertes Rauschen; periodY macht die Manteltextur nahtlos.
  function noise(x, y, periodY = 0) {
    const i = Math.floor(x);
    const j = Math.floor(y);
    const u = smooth(0, 1, x - i);
    const v = smooth(0, 1, y - j);
    const wrap = (k) => periodY ? ((k % periodY) + periodY) % periodY : k;
    return mix(
      mix(hash(i, wrap(j)), hash(i + 1, wrap(j)), u),
      mix(hash(i, wrap(j + 1)), hash(i + 1, wrap(j + 1)), u),
      v,
    );
  }

  function makeTexture(name, width, height, sample, wrapAround = false) {
    const data = new Uint8Array(width * height * 4);
    for (let y = 0; y < height; y++) {
      for (let x = 0; x < width; x++) {
        const [r, g, b] = sample((x + 0.5) / width, (y + 0.5) / height);
        const i = 4 * (y * width + x);
        data[i] = THREE.MathUtils.clamp(Math.round(r), 0, 255);
        data[i + 1] = THREE.MathUtils.clamp(Math.round(g), 0, 255);
        data[i + 2] = THREE.MathUtils.clamp(Math.round(b), 0, 255);
        data[i + 3] = 255;
      }
    }

    const texture = new THREE.DataTexture(data, width, height, THREE.RGBAFormat);
    texture.name = name;
    texture.colorSpace = THREE.SRGBColorSpace;
    texture.wrapT = wrapAround ? THREE.RepeatWrapping : THREE.ClampToEdgeWrapping;
    texture.magFilter = THREE.LinearFilter;
    texture.minFilter = THREE.LinearMipmapLinearFilter;
    texture.generateMipmaps = true;
    texture.needsUpdate = true;
    return texture;
  }

  function woodWithSand(base, grain, sand, flecks) {
    return base.map((channel, i) =>
      mix(channel + grain, [199, 181, 151][i] + flecks, sand),
    );
  }

  const mantleMap = makeTexture(`${group.name}_Maserung`, 512, 256, (u, v) => {
    const drift = 0.8 * (noise(u * 5, v * 12, 12) - 0.5);
    const fibers = noise(u * 8, v * 108 + drift, 108);
    const bands = noise(u * 4 + 20, v * 36 + drift, 36);
    const fine = noise(u * 95, v * 190, 190);
    const split = (1 - smooth(0.06, 0.24, fibers)) * smooth(0.38, 0.7, bands);
    const grain = (fibers - 0.5) * 28 + (bands - 0.5) * 36 + (fine - 0.5) * 14
      - split * 65;

    const underside = -Math.cos(TAU * v);
    const deposits = noise(u * 12 + 50, v * 18, 18);
    const sand = 0.8 * smooth(0.28, 0.85, underside)
      * smooth(0.34, 0.71, deposits + (fine - 0.5) * 0.23);

    return woodWithSand([164, 158, 146], grain, sand, (fine - 0.5) * 48);
  }, true);

  function makeEndMap(end) {
    const offset = 83 + 97 * end;
    const cracks = Array.from({ length: 7 }, (_, i) => ({
      angle: TAU * hash(offset, i),
      start: 0.24 + 0.53 * hash(offset + 1, i),
      width: 0.012 + 0.018 * hash(offset + 2, i),
    }));

    return makeTexture(`${group.name}_Stirnholz_${end}`, 256, 256, (u, v) => {
      // Die horizontale Texturkoordinate entspricht am Stamm der Höhe.
      const x = (u - 0.5) / 0.48;
      const y = (v - 0.5) / 0.48;
      const px = x - 0.16 * (hash(offset + 3, 0) - 0.5);
      const py = y - (end === 0 ? 0.10 : -0.08);
      const radius = Math.hypot(px, py);
      const angle = Math.atan2(py, px);
      const warp = noise(offset + x * 5, y * 5) - 0.5;
      const ring = 0.5 + 0.5 * Math.cos(TAU * (radius * 17 + warp));
      const pores = noise(offset + x * 80, y * 80);
      let split = 0;

      for (const crack of cracks) {
        const delta = angle - crack.angle + 0.05 * warp;
        const distance = Math.abs(Math.atan2(Math.sin(delta), Math.cos(delta)));
        split = Math.max(split, (1 - smooth(0, crack.width, distance))
          * smooth(crack.start, crack.start + 0.12, radius));
      }

      const grain = -26 * ring ** 4 + 25 * warp + 26 * (pores - 0.5) - 76 * split;
      const sand = 0.75 * smooth(0.32, 0.92, -x)
        * smooth(0.34, 0.73, noise(offset + x * 9, y * 9));
      return woodWithSand([177, 167, 150], grain, sand, (pores - 0.5) * 45);
    });
  }

  const lengthSteps = 48;
  const ringSteps = 48;
  const stride = ringSteps + 1;
  const phase = TAU * hash(8, 3);
  const positions = [];
  const uvs = [];
  const indices = [];

  for (let i = 0; i <= lengthSteps; i++) {
    const t = i / lengthSteps;
    const taper = mix(1.06, 0.83, t) + 0.05 * Math.sin(TAU * t + phase);
    const bendY = 0.029 * Math.sin(Math.PI * t);
    const bendZ = 0.055 * Math.sin(Math.PI * t) * Math.cos(phase + 2 * t);

    for (let j = 0; j <= ringSteps; j++) {
      const angle = TAU * (j % ringSteps) / ringSteps;
      const ridge = 1 + 0.078 * Math.sin(3 * angle + phase + 2 * t)
        + 0.041 * Math.cos(7 * angle - 2 * t)
        + 0.022 * Math.sin(13 * angle + phase + 5 * t);
      const leftChip = 0.085 * (0.5 + 0.5 * Math.sin(5 * angle + phase)) ** 3;
      const rightChip = 0.12 * (0.5 + 0.5 * Math.cos(4 * angle - phase)) ** 3;

      positions.push(
        mix(-1.25, 1.25, t) + leftChip * (1 - t) ** 10 - rightChip * t ** 10,
        bendY + 0.20 * taper * ridge * Math.cos(angle),
        bendZ + 0.325 * taper * ridge * Math.sin(angle),
      );
      uvs.push(t, j / ringSteps);

      if (i < lengthSteps && j < ringSteps) {
        const a = i * stride + j;
        const b = a + stride;
        indices.push(a, a + 1, b, a + 1, b + 1, b);
      }
    }
  }

  function makeGeometry(points, texCoords, triangles) {
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.Float32BufferAttribute(points, 3));
    geometry.setAttribute('uv', new THREE.Float32BufferAttribute(texCoords, 2));
    geometry.setIndex(triangles);
    return geometry;
  }

  const mantle = makeGeometry(positions, uvs, indices);

  function makeEndGeometry(end) {
    const first = 3 * (end === 0 ? 0 : lengthSteps * stride);
    const points = [0, 0, 0];
    const texCoords = [0.5, 0.5];
    const triangles = [];

    for (let j = 0; j < ringSteps; j++) {
      const k = first + 3 * j;
      const angle = TAU * j / ringSteps;
      points.push(positions[k], positions[k + 1], positions[k + 2]);
      for (let axis = 0; axis < 3; axis++) {
        points[axis] += positions[k + axis] / ringSteps;
      }
      texCoords.push(0.5 + 0.48 * Math.cos(angle), 0.5 + 0.48 * Math.sin(angle));
      const next = 1 + (j + 1) % ringSteps;
      if (end === 0) triangles.push(0, next, j + 1);
      else triangles.push(0, j + 1, next);
    }

    return makeGeometry(points, texCoords, triangles);
  }

  const leftEnd = makeEndGeometry(0);
  const rightEnd = makeEndGeometry(1);

  // Auf Zielmaße bringen, in X/Z zentrieren und auf y = 0 setzen.
  mantle.computeBoundingBox();
  const { min, max } = mantle.boundingBox;
  const center = mantle.boundingBox.getCenter(new THREE.Vector3());
  const size = mantle.boundingBox.getSize(new THREE.Vector3());
  const floor = min.y;

  for (const geometry of [mantle, leftEnd, rightEnd]) {
    geometry.translate(-center.x, -floor, -center.z);
    geometry.scale(2.5 / size.x, 0.4 / size.y, 0.65 / size.z);
    geometry.computeVertexNormals();
    geometry.computeBoundingBox();
    geometry.computeBoundingSphere();
  }

  // Die UV-Naht benötigt doppelte Vertices, aber identische Normalen.
  const normals = mantle.getAttribute('normal');
  const a = new THREE.Vector3();
  const b = new THREE.Vector3();
  for (let i = 0; i <= lengthSteps; i++) {
    const first = i * stride;
    const last = first + ringSteps;
    a.fromBufferAttribute(normals, first)
      .add(b.fromBufferAttribute(normals, last))
      .normalize();
    normals.setXYZ(first, a.x, a.y, a.z);
    normals.setXYZ(last, a.x, a.y, a.z);
  }
  normals.needsUpdate = true;

  function addPart(name, geometry, map) {
    const material = new THREE.MeshStandardMaterial({
      map,
      roughness: 0.94,
      metalness: 0,
    });
    const mesh = new THREE.Mesh(geometry, material);
    mesh.name = `${group.name}_${name}`;
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    group.add(mesh);
  }

  addPart('Mantel', mantle, mantleMap);
  addPart('Bruchende_links', leftEnd, makeEndMap(0));
  addPart('Bruchende_rechts', rightEnd, makeEndMap(1));

  return group;
}
window.INSEL_ASSETS.driftwood = createTreibholzstamm;
window.INSEL_UFER = window.INSEL_UFER || {}; Object.assign(window.INSEL_UFER, { createTreibholzstamm: createTreibholzstamm });
})();

// ---- steinbogen.js (createSteinbogen) ----
(function () {
'use strict';
const THREE = window.THREE;
const TAU = Math.PI * 2;
const SPRING = 1.64;
const WEDGE_COUNT = 11;
const SIZE = { x: 3.5, y: 3, z: 0.9 };

let stoneMaterials;

function seededRandom(value) {
  let state = 2166136261;
  for (const char of String(value)) {
    state = Math.imul(state ^ char.codePointAt(0), 16777619);
  }
  return () => {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
    return state / 4294967296;
  };
}

function smooth(lo, hi, value) {
  const t = THREE.MathUtils.clamp((value - lo) / (hi - lo), 0, 1);
  return t * t * (3 - 2 * t);
}

// Periodisches Werterauschen für nahtlos kachelbare Texturen.
function noise(u, v, period, salt) {
  const x = u * period;
  const y = v * period;
  const ix = Math.floor(x);
  const iy = Math.floor(y);
  const sx = smooth(0, 1, x - ix);
  const sy = smooth(0, 1, y - iy);

  function hash(a, b) {
    a = ((a % period) + period) % period;
    b = ((b % period) + period) % period;
    let h = Math.imul(a + salt, 374761393) ^ Math.imul(b, 668265263);
    h = Math.imul(h ^ (h >>> 13), 1274126177);
    return ((h ^ (h >>> 16)) >>> 0) / 4294967295;
  }

  const mix = THREE.MathUtils.lerp;
  return mix(
    mix(hash(ix, iy), hash(ix + 1, iy), sx),
    mix(hash(ix, iy + 1), hash(ix + 1, iy + 1), sx),
    sy,
  );
}

function getStoneMaterials() {
  if (stoneMaterials) return stoneMaterials;

  const size = 128;
  const levels = [0.66, 0.53, 0.40];
  const albedos = levels.map(() => new Uint8Array(size * size * 4));
  const relief = new Uint8Array(size * size * 4);
  const gray = [119, 126, 114]; // #777e72
  const darkMoss = [49, 76, 41];
  const lightMoss = [116, 143, 77];
  const mix = THREE.MathUtils.lerp;
  const byte = (v) => Math.round(THREE.MathUtils.clamp(v, 0, 255));

  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const u = (x + 0.5) / size;
      const v = (y + 0.5) / size;
      const broad = noise(u, v, 5, 19);
      const patch = noise(u, v, 13, 41);
      const grain = noise(u, v, 37, 53);
      const grit = noise(u, v, 61, 79);
      const p = 4 * (y * size + x);

      const pits = smooth(0.77, 0.96, grit);
      const height = byte(128 + 36 * (patch - 0.5) + 60 * (grain - 0.5) - 35 * pits);
      relief.set([height, height, height, 255], p);

      for (let k = 0; k < levels.length; k++) {
        const moss = smooth(
          levels[k] - 0.095,
          levels[k] + 0.095,
          0.60 * broad + 0.31 * patch + 0.09 * grain,
        );
        for (let c = 0; c < 3; c++) {
          const rock = gray[c] + 32 * (patch - 0.5) + 22 * (grain - 0.5) - 23 * pits;
          const green = mix(darkMoss[c], lightMoss[c], 0.58 * patch + 0.42 * grit);
          albedos[k][p + c] = byte(mix(rock, green, moss));
        }
        albedos[k][p + 3] = 255;
      }
    }
  }

  function texture(data, colorSpace) {
    const map = new THREE.DataTexture(data, size, size, THREE.RGBAFormat);
    map.colorSpace = colorSpace;
    map.wrapS = map.wrapT = THREE.RepeatWrapping;
    map.magFilter = THREE.LinearFilter;
    map.minFilter = THREE.LinearMipmapLinearFilter;
    map.generateMipmaps = true;
    map.needsUpdate = true;
    return map;
  }

  const bumpMap = texture(relief, THREE.NoColorSpace);
  stoneMaterials = albedos.map((data, i) => new THREE.MeshStandardMaterial({
    name: `Ruinenstein – Moosstufe ${i + 1}`,
    map: texture(data, THREE.SRGBColorSpace),
    bumpMap,
    bumpScale: 0.035,
    roughness: 0.96,
  }));
  return stoneMaterials;
}

function archPoint(rx, ry, angle) {
  return [rx * Math.cos(angle), SPRING + ry * Math.sin(angle)];
}

function addStone(group, points, depth, z, material, random, bevel = 0.022) {
  const shape = new THREE.Shape();
  shape.moveTo(...points[0]);
  for (const point of points.slice(1)) shape.lineTo(...point);
  shape.closePath();

  const geometry = new THREE.ExtrudeGeometry(shape, {
    depth,
    bevelEnabled: bevel > 0,
    bevelSize: bevel,
    bevelThickness: bevel,
    bevelSegments: 2,
  });
  geometry.translate(0, 0, z - depth / 2);

  const uv = geometry.getAttribute('uv');
  if (random) {
    const u = random();
    const v = random();
    for (let i = 0; i < uv.count; i++) {
      uv.setXY(i, uv.getX(i) * 0.85 + u, uv.getY(i) * 0.85 + v);
    }
    uv.needsUpdate = true;
  }

  const stone = new THREE.Mesh(geometry, material);
  stone.castShadow = stone.receiveShadow = true;
  group.add(stone);
}

function addVine(group, x, y, side, random, stemMaterial, leafMaterial) {
  const vine = new THREE.Group();
  vine.name = 'Ranke';
  vine.position.set(x, y, side * 0.367);
  group.add(vine);

  const length = 0.49 + random() * 0.57;
  const drift = (random() - 0.5) * 0.25;
  const phase = random() * TAU;
  const points = Array.from({ length: 10 }, (_, i) => {
    const f = i / 9;
    return new THREE.Vector3(
      drift * f + Math.sin(phase + f * TAU * 1.25) * 0.044 * f,
      -length * f,
      side * 0.068 * Math.min(f * 4, 1),
    );
  });
  const curve = new THREE.CatmullRomCurve3(points);
  vine.add(new THREE.Mesh(new THREE.TubeGeometry(curve, 20, 0.006, 5), stemMaterial));

  const positions = [];
  const colors = [];
  const indices = [];
  const palette = [0x456c36, 0x5d803d, 0x719b4a, 0x3c663f];
  const count = 7 + Math.floor(random() * 4);

  for (let i = 0; i < count; i++) {
    const f = (i + 1) / (count + 1);
    const p = curve.getPointAt(0.13 + f * 0.85);
    const flip = i % 2 === 0 ? 1 : -1;
    const angle = -0.33 - random() * 0.52;
    const dx = flip * Math.cos(angle);
    const dy = Math.sin(angle);
    const len = (0.095 + random() * 0.085) * (1 - f * 0.25);
    const width = len * (0.22 + random() * 0.09);
    const color = new THREE.Color(palette[Math.floor(random() * palette.length)]);
    const start = positions.length / 3;

    function vertex(along, across, rise, shade) {
      positions.push(
        p.x + along * dx - across * dy,
        p.y + along * dy + across * dx,
        p.z + side * rise,
      );
      colors.push(color.r * shade, color.g * shade, color.b * shade);
    }

    vertex(0, 0, 0, 0.70);
    vertex(len * 0.43, width, 0.002, 0.90);
    vertex(len, 0, 0.004, 1.03);
    vertex(len * 0.49, -width, 0.002, 0.76);
    vertex(len * 0.48, 0, 0.009, 1.17);
    for (const index of [0, 4, 1, 1, 4, 2, 2, 4, 3, 3, 4, 0]) {
      indices.push(start + index);
    }
  }

  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geometry.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  const leaves = new THREE.Mesh(geometry, leafMaterial);
  leaves.castShadow = leaves.receiveShadow = true;
  vine.add(leaves);

  return { vine, phase, length };
}

function createSteinbogen(variant = 'a') {
  const root = new THREE.Group();
  root.name = `Steinbogen_${variant}`;

  const random = seededRandom(variant);
  const materials = getStoneMaterials();
  const masonry = new THREE.Group();
  masonry.name = 'Mauerwerk';
  root.add(masonry);

  // Zurückgesetzter Kern: Die Fugen bleiben sichtbar, ohne durchzuschauen.
  const core = [[-1.63, 0.015]];
  for (let i = 0; i <= 32; i++) {
    core.push(archPoint(1.63, 1.22, Math.PI * (1 - i / 32)));
  }
  core.push([1.63, 0.015], [1.10, 0.015]);
  for (let i = 0; i <= 32; i++) {
    core.push(archPoint(1.10, 1.00, Math.PI * i / 32));
  }
  core.push([-1.10, 0.015]);
  addStone(masonry, core, 0.56, 0, new THREE.MeshStandardMaterial({
    name: 'Dunkle Fugen',
    color: 0x4b5246,
    roughness: 1,
  }), null, 0);

  for (const side of [-1, 1]) {
    for (let row = 0; row < 4; row++) {
      const y0 = row === 0 ? 0.022 : row * SPRING / 4 + 0.025;
      const y1 = (row + 1) * SPRING / 4 - (row === 3 ? 0.034 : 0.025);
      const inner = 1.01 + (random() - 0.5) * 0.09;
      const outer = 1.72 + (random() - 0.5) * 0.08;
      const c = 0.035 + random() * 0.044;
      const points = [
        [inner + c, y0], [outer - c, y0],
        [outer, y0 + c], [outer - 0.018, y1 - c],
        [outer - c, y1], [inner + c, y1 - 0.009],
        [inner, y1 - c], [inner - 0.014, y0 + c],
      ].map(([x, y]) => [side * x, y]);
      const material = row === 0 ? materials[2] : materials[Math.floor(random() * 3)];
      addStone(masonry, points, 0.76 + random() * 0.06, (random() - 0.5) * 0.036, material, random);
    }
  }

  const step = Math.PI / WEDGE_COUNT;
  const cuts = Array.from({ length: WEDGE_COUNT + 1 }, (_, i) =>
    i * step + (i === 0 || i === WEDGE_COUNT ? 0 : (random() - 0.5) * 0.048),
  );

  for (let i = 0; i < WEDGE_COUNT; i++) {
    const a = cuts[i] + (i === 0 ? 0 : 0.027);
    const b = cuts[i + 1] - (i === WEDGE_COUNT - 1 ? 0 : 0.027);
    const mid = (a + b) / 2;
    const outer = (angle) => archPoint(1.72, 1.30 + (random() - 0.5) * 0.046, angle);
    const inner = (angle) => archPoint(1.02, 0.94 + (random() - 0.5) * 0.040, angle);
    const material = materials[random() < 0.66 ? 2 : 1];
    addStone(
      masonry,
      [outer(a), outer(mid), outer(b), inner(b), inner(mid), inner(a)],
      0.73 + random() * 0.06,
      (random() - 0.5) * 0.035,
      material,
      random,
      0.018,
    );
  }

  // Einschließlich abgeschrägter Steinkanten exakt einpassen.
  const bounds = new THREE.Box3().setFromObject(masonry, true);
  const span = bounds.getSize(new THREE.Vector3());
  const center = bounds.getCenter(new THREE.Vector3());
  masonry.scale.set(SIZE.x / span.x, SIZE.y / span.y, SIZE.z / span.z);
  masonry.position.set(
    -center.x * masonry.scale.x,
    -bounds.min.y * masonry.scale.y,
    -center.z * masonry.scale.z,
  );

  const vegetation = new THREE.Group();
  vegetation.name = 'Bewuchs';
  root.add(vegetation);
  const stemMaterial = new THREE.MeshStandardMaterial({ color: 0x374f29, roughness: 0.94 });
  const leafMaterial = new THREE.MeshStandardMaterial({
    vertexColors: true,
    side: THREE.DoubleSide,
    roughness: 0.85,
  });

  const vines = [];
  for (const side of [1, -1]) {
    const slots = side === 1 ? [1, 3, 5, 7, 9] : [2, 5, 8];
    for (const slot of slots) {
      const angle = (cuts[slot] + cuts[slot + 1]) / 2;
      const [x, y] = archPoint(1.37, 1.12, angle);
      vines.push(addVine(
        vegetation,
        x * masonry.scale.x + masonry.position.x,
        y * masonry.scale.y + masonry.position.y,
        side, random, stemMaterial, leafMaterial,
      ));
    }
  }

  root.userData.update = (t) => {
    for (const { vine, phase, length } of vines) {
      vine.rotation.z = (0.027 + 0.014 * length) * Math.sin(t * 1.4 + phase);
    }
  };

  return root;
}
window.INSEL_ASSETS.stoneArch = createSteinbogen;
window.INSEL_UFER = window.INSEL_UFER || {}; Object.assign(window.INSEL_UFER, { createSteinbogen: createSteinbogen });
})();

// ---- ruinenmauer.js (createRuinenmauer) ----
(function () {
'use strict';
const THREE = window.THREE;
const TAU32 = 4294967296;
const clamp01 = (x) => Math.max(0, Math.min(1, x));
const mix = (a, b, t) => a + (b - a) * t;
const smooth = (t) => t * t * (3 - 2 * t);

function hash32(x) {
  x = Math.imul(x ^ (x >>> 16), 0x7feb352d);
  x = Math.imul(x ^ (x >>> 15), 0x846ca68b);
  return (x ^ (x >>> 16)) >>> 0;
}

// Periodisches Wertrauschen: Die Textur ist in beiden Richtungen kachelbar.
function noise(u, v, cells, seed) {
  const x = u * cells;
  const y = v * cells;
  const ix = Math.floor(x);
  const iy = Math.floor(y);
  const tx = smooth(x - ix);
  const ty = smooth(y - iy);
  const sample = (a, b) =>
    hash32(
      Math.imul(a % cells, 0x9e3779b1) ^
      Math.imul(b % cells, 0x85ebca77) ^
      seed
    ) / TAU32;

  return mix(
    mix(sample(ix, iy), sample(ix + 1, iy), tx),
    mix(sample(ix, iy + 1), sample(ix + 1, iy + 1), tx),
    ty
  );
}

function makeTextures(seed) {
  const size = 128;
  const side = new Uint8Array(size * size * 4);
  const top = new Uint8Array(side.length);
  const relief = new Uint8Array(side.length);

  const stone = [0x77, 0x7e, 0x72];
  const mossDark = [48, 65, 34];
  const mossLight = [108, 132, 70];

  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const u = x / size;
      const v = y / size;
      const i = (y * size + x) * 4;

      const broad = noise(u, v, 5, seed + 1);
      const flecks = noise(u, v, 19, seed + 2);
      const grain = noise(u, v, 58, seed + 3);
      const seam = Math.abs(noise(u, v, 9, seed + 4) - 0.5);
      const crack = (1 - smooth(clamp01(seam / 0.025))) *
        smooth(clamp01((broad - 0.37) * 4));

      const tone = (broad - 0.5) * 30 + (flecks - 0.5) * 24 +
        (grain - 0.5) * 26 - crack * 24;
      const growth = noise(u, v, 6, seed + 5) * 0.62 +
        flecks * 0.28 + grain * 0.10;
      const sideMoss = smooth(clamp01((growth - 0.56) / 0.17));
      const topMoss = smooth(clamp01((growth - 0.45) / 0.19));
      const height = Math.round(255 * clamp01(
        0.40 + broad * 0.23 + flecks * 0.15 + grain * 0.16 - crack * 0.17
      ));

      for (let c = 0; c < 3; c++) {
        const moss = mix(mossDark[c], mossLight[c], flecks * 0.65 + grain * 0.35);
        side[i + c] = Math.round(mix(stone[c] + tone, moss, sideMoss));
        top[i + c] = Math.round(mix(stone[c] + tone, moss, topMoss));
        relief[i + c] = height;
      }
      side[i + 3] = top[i + 3] = relief[i + 3] = 255;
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

  return {
    side: texture(side, THREE.SRGBColorSpace),
    top: texture(top, THREE.SRGBColorSpace),
    relief: texture(relief, THREE.NoColorSpace),
  };
}

// Vier Ringe bilden die Standfläche, die Fasen und die geneigte Oberseite.
function makeStoneGeometry(width, height, depth, random) {
  const hx = width / 2;
  const hz = depth / 2;
  const bevel = Math.min(height * 0.22, 0.042);
  const inset = 1 - 2 * bevel / Math.min(width, depth);
  const [a, b, c, d] = Array.from(
    { length: 4 },
    () => Math.min(width, depth, height) * (0.14 + random() * 0.21)
  );

  const outline = [
    [-hx + a, -hz], [hx - b, -hz], [hx, -hz + b], [hx, hz - c],
    [hx - c, hz], [-hx + d, hz], [-hx, hz - d], [-hx, -hz + a],
  ];

  const tiltX = (random() - 0.5) * bevel * 1.2;
  const tiltZ = (random() - 0.5) * bevel * 1.2;
  const tilt = outline.map(([x, z]) => tiltX * x / hx + tiltZ * z / hz);
  const maxTilt = Math.max(...tilt);
  const ring = (scale, y, sloped = false) => outline.map(([x, z], i) => [
    x * scale,
    y + (sloped ? tilt[i] - maxTilt : 0),
    z * scale,
  ]);

  const rings = [
    ring(inset, 0),
    ring(1, bevel),
    ring(1, height - 1.5 * bevel),
    ring(inset, height, true),
  ];

  const positions = [];
  const uvs = [];
  const uOffset = random();
  const vOffset = random();
  const tile = 0.72; // Meter pro Texturkachel

  function face(vertices, project) {
    for (let i = 1; i + 1 < vertices.length; i++) {
      for (const p of [vertices[0], vertices[i], vertices[i + 1]]) {
        positions.push(...p);
        uvs.push(...project(p));
      }
    }
  }

  const horizontal = ([x, , z]) => [x / tile + uOffset, z / tile + vOffset];
  face(rings[0], horizontal);

  for (let i = 0; i < outline.length; i++) {
    const j = (i + 1) % outline.length;
    const dx = outline[j][0] - outline[i][0];
    const dz = outline[j][1] - outline[i][1];
    const length = Math.hypot(dx, dz);
    const vertical = ([x, y, z]) => [
      (x * dx + z * dz) / (length * tile) + uOffset,
      y / tile + vOffset,
    ];

    for (let r = 0; r < rings.length - 1; r++) {
      face([rings[r][i], rings[r + 1][i], rings[r + 1][j], rings[r][j]], vertical);
    }
  }

  const topStart = positions.length / 3;
  face([...rings[3]].reverse(), horizontal);

  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geometry.addGroup(0, topStart, 0);
  geometry.addGroup(topStart, positions.length / 3 - topStart, 1);
  geometry.computeVertexNormals();
  return geometry;
}

function createRuinenmauer(variant = 'a') {
  const key = String(variant);
  let seed = 0x524d4155;
  for (const char of key) seed = hash32(seed ^ char.codePointAt(0));

  let state = seed;
  const random = () => {
    state = (state + 0x9e3779b9) >>> 0;
    return hash32(state) / TAU32;
  };

  const group = new THREE.Group();
  group.name = `Ruinenmauer_${key}`;

  const maps = makeTextures(seed);
  const stoneSide = new THREE.MeshStandardMaterial({
    map: maps.side,
    bumpMap: maps.relief,
    bumpScale: 0.016,
    roughness: 0.96,
  });
  const stoneTop = new THREE.MeshStandardMaterial({
    map: maps.top,
    bumpMap: maps.relief,
    bumpScale: 0.019,
    roughness: 0.99,
  });
  const mortar = new THREE.MeshStandardMaterial({
    color: '#929187',
    map: maps.side,
    bumpMap: maps.relief,
    bumpScale: 0.008,
    roughness: 1,
  });
  const stoneMaterials = [stoneSide, stoneTop];
  const mirror = key === 'b' ? -1 : 1;

  function addBlock(name, x0, x1, y, height, depth, z, recessed = false) {
    const geometry = makeStoneGeometry(x1 - x0, height, depth, random);
    const mesh = new THREE.Mesh(geometry, recessed ? mortar : stoneMaterials);
    mesh.name = name;
    mesh.position.set(mirror * (x0 + x1) / 2, y, z);
    if (mirror < 0) mesh.scale.x = -1;
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    group.add(mesh);
  }

  // Zurückgesetztes Mauerinnere: Die offenen Fugen bleiben als Schatten sichtbar.
  addBlock('Mauerinneres_unten', -1.41, 1.40, 0.025, 0.53, 0.43, 0, true);
  addBlock('Mauerinneres_mitte', -1.18, 1.11, 0.49, 0.22, 0.39, 0, true);
  addBlock('Mauerinneres_oben', -0.86, 0.71, 0.68, 0.15, 0.36, 0, true);
  addBlock('Mauerinneres_Krone', -0.76, -0.08, 0.87, 0.09, 0.29, 0, true);

  // Je Stein: [linke X-Kante, rechte X-Kante, Höhe, Tiefe, Z-Versatz].
  const courses = [
    [0.000, [
      [-1.500, -0.910, 0.310, 0.580, 0.015],
      [-0.885, -0.220, 0.310, 0.650, 0.000],
      [-0.195,  0.450, 0.300, 0.610, -0.010],
      [ 0.475,  1.040, 0.310, 0.600, 0.014],
      [ 1.065,  1.500, 0.300, 0.570, -0.018],
    ]],
    [0.329, [
      [-1.430, -0.640, 0.297, 0.540, -0.010],
      [-0.615,  0.080, 0.306, 0.580, 0.015],
      [ 0.104,  0.820, 0.297, 0.570, -0.021],
      [ 0.844,  1.400, 0.265, 0.530, 0.018],
    ]],
    [0.647, [
      [-1.290, -0.950, 0.164, 0.490, 0.010],
      [-0.926, -0.340, 0.270, 0.510, -0.016],
      [-0.316,  0.294, 0.270, 0.550, 0.012],
      [ 0.320,  0.860, 0.212, 0.500, -0.021],
      [ 0.882,  1.190, 0.129, 0.460, 0.016],
    ]],
    [0.930, [
      [-0.830, -0.370, 0.170, 0.445, -0.015],
      [-0.345,  0.020, 0.126, 0.460, 0.010],
    ]],
  ];

  courses.forEach(([y, blocks], row) => {
    blocks.forEach(([x0, x1, height, depth, z], index) => {
      addBlock(`Stein_${row + 1}_${index + 1}`, x0, x1, y, height, depth, z);
    });
  });

  return group;
}
window.INSEL_ASSETS.ruinWall = createRuinenmauer;
window.INSEL_UFER = window.INSEL_UFER || {}; Object.assign(window.INSEL_UFER, { createRuinenmauer: createRuinenmauer });
})();

// ---- lagunensteg.js (createLagunensteg) ----
(function () {
'use strict';
const THREE = window.THREE;
// Lagunensteg: begehbarer Holzsteg über das Flachwasser der Ostlagune.
// Deck entlang der lokalen X-Achse (Länge ≈ 9 m, Breite ≈ 1,7 m), Oberkante
// y = 0,55. Pfähle ragen ins Wasser; das Level legt den begehbaren Solid.
const PROFILE = {
  a: { laenge: 9.0, breite: 1.7, hoehe: 0.55, planken: 19, seed: 5521 },
  b: { laenge: 6.4, breite: 1.5, hoehe: 0.45, planken: 14, seed: 7309 },
};

const TAU = Math.PI * 2;
let materials;

function zufall(seed) {
  return () => {
    seed = (Math.imul(1664525, seed) + 1013904223) >>> 0;
    return seed / 4294967296;
  };
}

function textur(groesseW, groesseH, pixel) {
  const daten = new Uint8Array(groesseW * groesseH * 4);
  for (let y = 0; y < groesseH; y++) {
    for (let x = 0; x < groesseW; x++) {
      const i = (y * groesseW + x) * 4;
      const [r, g, b] = pixel((x + 0.5) / groesseW, (y + 0.5) / groesseH);
      daten[i] = THREE.MathUtils.clamp(r, 0, 255);
      daten[i + 1] = THREE.MathUtils.clamp(g, 0, 255);
      daten[i + 2] = THREE.MathUtils.clamp(b, 0, 255);
      daten[i + 3] = 255;
    }
  }
  const t = new THREE.DataTexture(daten, groesseW, groesseH, THREE.RGBAFormat);
  t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.magFilter = THREE.LinearFilter;
  t.minFilter = THREE.LinearMipmapLinearFilter;
  t.generateMipmaps = true;
  t.needsUpdate = true;
  return t;
}

function getMaterials() {
  if (materials) return materials;

  const noise = zufall(311);
  // Verwitterte Dielen: warmes Graubraun mit Faserstreifen und Salzwasserrändern.
  const dielen = textur(128, 128, (u, v) => {
    const faser = 7 * Math.sin(TAU * u * 5 + 2.4 * Math.sin(TAU * v * 2));
    const maserung = 9 * Math.sin(TAU * v * 23 + faser * 0.2);
    const fleck = 16 * (noise() - 0.5);
    const salz = v < 0.08 || v > 0.92 ? -14 : 0;
    const ton = faser + maserung * 0.5 + fleck + salz;
    return [128 + ton, 106 + ton, 78 + ton * 0.8];
  });

  const pfahlNoise = zufall(607);
  // Pfähle: dunkler, nassgrünlich im unteren Bereich (via vertexColors gefärbt).
  const pfahl = textur(64, 128, (u, v) => {
    const ring = 8 * Math.sin(TAU * u * 9);
    const ton = ring + (pfahlNoise() - 0.5) * 14;
    return [96 + ton, 78 + ton, 56 + ton];
  });

  materials = {
    deck: new THREE.MeshStandardMaterial({ map: dielen, roughness: 0.88 }),
    pfahl: new THREE.MeshStandardMaterial({ map: pfahl, roughness: 0.95 }),
    seil: new THREE.MeshStandardMaterial({ color: 0x8a7a5c, roughness: 0.97 }),
  };
  return materials;
}

function mesh(name, geo, mat) {
  const m = new THREE.Mesh(geo, mat);
  m.name = name;
  m.castShadow = true;
  m.receiveShadow = true;
  return m;
}

function createLagunensteg(variant = 'a') {
  const key = variant === 'b' ? 'b' : 'a';
  const p = PROFILE[key];
  const mat = getMaterials();
  const rand = zufall(p.seed);

  const steg = new THREE.Group();
  steg.name = `Lagunensteg_${key}`;

  // --- Deck: Einzelplanken mit Fugen und leichter Höhenstreuung -------------
  const plankenGeo = new THREE.BoxGeometry(1, 1, 1);
  const plankBreite = p.breite / 5;
  const plankLaenge = p.laenge / p.planken;
  for (let i = 0; i < p.planken; i++) {
    for (let j = 0; j < 5; j++) {
      const plank = mesh(`Planke_${i * 5 + j + 1}`, plankenGeo, mat.deck);
      plank.scale.set(
        plankLaenge * 0.93,
        0.055,
        plankBreite * 0.9,
      );
      plank.position.set(
        -p.laenge / 2 + plankLaenge * (i + 0.5),
        p.hoehe - 0.03 + (rand() - 0.5) * 0.012,
        -p.breite / 2 + plankBreite * (j + 0.5),
      );
      plank.rotation.y = (rand() - 0.5) * 0.012;
      steg.add(plank);
    }
  }

  // --- Zwei Längsträger unter dem Deck ---------------------------------------
  const traegerGeo = new THREE.BoxGeometry(p.laenge * 0.97, 0.12, 0.14);
  for (const seite of [-1, 1]) {
    const traeger = mesh(`Laengstraeger_${seite > 0 ? 'Ost' : 'West'}`, traegerGeo, mat.deck);
    traeger.position.set(0, p.hoehe - 0.12, seite * (p.breite / 2 - 0.14));
    steg.add(traeger);
  }

  // --- Pfähle: Paare, die ins Wasser ragen -----------------------------------
  const pfahlPaare = key === 'a' ? 5 : 4;
  const pfahlGeo = new THREE.CylinderGeometry(0.09, 0.11, 1, 8);
  for (let i = 0; i < pfahlPaare; i++) {
    const x = -p.laenge / 2 + (i + 0.5) * (p.laenge / pfahlPaare);
    for (const seite of [-1, 1]) {
      const pfahl = mesh(`Pfahl_${i * 2 + (seite > 0 ? 2 : 1)}`, pfahlGeo, mat.pfahl);
      // Vom Deckboden (≈ hoehe − 0,18) bis unter die Wasserlinie (−0,45).
      const oben = p.hoehe - 0.15;
      const unten = -0.45;
      pfahl.scale.y = oben - unten;
      pfahl.position.set(x + (rand() - 0.5) * 0.05, (oben + unten) / 2, seite * (p.breite / 2 - 0.12));
      pfahl.rotation.z = (rand() - 0.5) * 0.035;
      steg.add(pfahl);

      // Pfahlkappe: abgesägter Abschluss.
      const kappe = mesh(`Pfahlkappe_${i * 2 + (seite > 0 ? 2 : 1)}`, pfahlGeo, mat.pfahl);
      kappe.scale.set(1.14, 0.045, 1.14);
      kappe.position.set(pfahl.position.x, oben + 0.01, pfahl.position.z);
      steg.add(kappe);
    }
  }

  // --- Seilschlingen an den Endpfählen (Detail, keine Barriere) --------------
  const seilGeo = new THREE.TorusGeometry(0.11, 0.024, 6, 14);
  for (const seite of [-1, 1]) {
    const x = seite * (p.laenge / 2 - 0.35);
    for (const z of [-1, 1]) {
      const schlinge = mesh(`Seilschlinge_${seite > 0 ? 'Ost' : 'West'}${z > 0 ? 'Nord' : 'Sued'}`, seilGeo, mat.seil);
      schlinge.position.set(x, p.hoehe - 0.1, z * (p.breite / 2 - 0.12));
      schlinge.rotation.x = Math.PI / 2;
      steg.add(schlinge);
    }
  }

  return steg;
}
window.INSEL_ASSETS.boardwalk = createLagunensteg;
window.INSEL_UFER = window.INSEL_UFER || {}; Object.assign(window.INSEL_UFER, { createLagunensteg: createLagunensteg });
})();

// ---- feuerschale.js (createFeuerschale) ----
(function () {
'use strict';
const THREE = window.THREE;
// Feuerschale am Strand: Dreifuß aus dunklem Metall, Schale mit glühender
// Holzkohle (emissive). Das Level ergänzt Partikel und Licht.
let materials;

function getMaterials() {
  if (materials) return materials;
  materials = {
    metall: new THREE.MeshStandardMaterial({
      color: 0x3a3236, roughness: 0.62, metalness: 0.55,
    }),
    rost: new THREE.MeshStandardMaterial({
      color: 0x54413a, roughness: 0.85, metalness: 0.2,
    }),
    holle: new THREE.MeshStandardMaterial({
      color: 0x241d1a, roughness: 0.96,
    }),
    glut: new THREE.MeshStandardMaterial({
      color: 0x1a0d08, emissive: new THREE.Color(0xff7a2a),
      emissiveIntensity: 1.6, roughness: 0.9,
    }),
  };
  return materials;
}

function mesh(name, geo, mat) {
  const m = new THREE.Mesh(geo, mat);
  m.name = name;
  m.castShadow = true;
  m.receiveShadow = true;
  return m;
}

function createFeuerschale(variant = 'a') {
  const key = variant === 'b' ? 'b' : 'a';
  const mat = getMaterials();

  const schale = new THREE.Group();
  schale.name = `Feuerschale_${key}`;
  const gross = key === 'a';

  // --- Dreifuß: drei schräge Beine mit Ringhalterung -------------------------
  const beinGeo = new THREE.CylinderGeometry(0.035, 0.05, 1, 7);
  const beinLaenge = gross ? 0.85 : 0.68;
  for (let i = 0; i < 3; i++) {
    const winkel = i * (Math.PI * 2 / 3) + (gross ? 0.2 : 0.9);
    const bein = mesh(`Dreifussbein_${i + 1}`, beinGeo, mat.metall);
    bein.scale.y = beinLaenge;
    bein.position.set(
      Math.cos(winkel) * 0.2,
      beinLaenge / 2,
      Math.sin(winkel) * 0.2,
    );
    bein.rotation.set(
      Math.sin(winkel) * 0.32,
      0,
      -Math.cos(winkel) * 0.32,
    );
    schale.add(bein);
  }

  // Halterungsring für die Beine.
  const ring = mesh('Dreifussring', new THREE.TorusGeometry(0.27, 0.022, 6, 18), mat.metall);
  ring.position.y = beinLaenge * 0.52;
  ring.rotation.x = Math.PI / 2;
  schale.add(ring);

  // --- Schale: Halbkugel-Schale auf kurzem Hals ------------------------------
  const radius = gross ? 0.42 : 0.33;
  const halb = mesh('Feuerschale_Korpus', new THREE.SphereGeometry(radius, 18, 10, 0, Math.PI * 2, 0, Math.PI * 0.55), mat.metall);
  halb.position.y = beinLaenge + 0.06;
  schale.add(halb);

  const hals = mesh('Feuerschale_Hals', new THREE.CylinderGeometry(0.045, 0.06, 0.14, 8), mat.metall);
  hals.position.y = beinLaenge - 0.02;
  schale.add(hals);

  // --- Inhalt: Kohlebett mit glühenden Herzstücken ---------------------------
  const koehle = new THREE.Group();
  koehle.name = 'Kohlebett';
  const kugel = new THREE.SphereGeometry(1, 7, 5);
  const rand = (i) => {
    let s = (key === 'a' ? 911 : 379) + i * 37;
    return () => {
      s = (Math.imul(1664525, s) + 1013904223) >>> 0;
      return s / 4294967296;
    };
  };

  const dunkel = 9;
  for (let i = 0; i < dunkel; i++) {
    const r = rand(i);
    const stueck = mesh(`Kohle_${i + 1}`, kugel, i % 3 === 0 ? mat.glut : mat.holle);
    const winkel = r() * Math.PI * 2;
    const abstand = r() * radius * 0.62;
    stueck.position.set(
      Math.cos(winkel) * abstand,
      beinLaenge + radius * 0.62 + r() * 0.06,
      Math.sin(winkel) * abstand,
    );
    stueck.scale.set(0.07 + r() * 0.06, 0.05 + r() * 0.045, 0.07 + r() * 0.055);
    stueck.rotation.set(r() * Math.PI, r() * Math.PI, r() * Math.PI);
    koehle.add(stueck);
  }
  schale.add(koehle);

  // Rosteinsatz über der Schale (Seitenansicht: schräge Stäbe).
  const stabGeo = new THREE.CylinderGeometry(0.014, 0.014, radius * 1.7, 5);
  for (let i = 0; i < 5; i++) {
    const stab = mesh(`Roststab_${i + 1}`, stabGeo, mat.rost);
    stab.position.set(0, beinLaenge + radius * 0.86, 0);
    stab.rotation.z = Math.PI / 2;
    stab.rotation.y = i * (Math.PI / 5);
    schale.add(stab);
  }

  return schale;
}
window.INSEL_ASSETS.firebowl = createFeuerschale;
window.INSEL_UFER = window.INSEL_UFER || {}; Object.assign(window.INSEL_UFER, { createFeuerschale: createFeuerschale });
})();

// ---- kuestenfelsen.js (createKuestenfelsen) ----
(function () {
'use strict';
const THREE = window.THREE;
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

function createKuestenfelsen(variant = 'a') {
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
window.INSEL_ASSETS.shoreRock = createKuestenfelsen;
window.INSEL_UFER = window.INSEL_UFER || {}; Object.assign(window.INSEL_UFER, { createKuestenfelsen: createKuestenfelsen });
})();

// ---- treibgut.js (createTreibgut) ----
(function () {
'use strict';
const THREE = window.THREE;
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

function createTreibgut(variant = 'a') {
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
window.INSEL_ASSETS.flotsam = createTreibgut;
window.INSEL_UFER = window.INSEL_UFER || {}; Object.assign(window.INSEL_UFER, { createTreibgut: createTreibgut });
})();

// ---- bambusgruppe.js (createBambusgruppe) ----
(function () {
'use strict';
const THREE = window.THREE;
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

function createBambusgruppe(variant = 'a', T) {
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
window.INSEL_ASSETS.bamboo = createBambusgruppe;
window.INSEL_UFER = window.INSEL_UFER || {}; Object.assign(window.INSEL_UFER, { createBambusgruppe: createBambusgruppe });
})();

// ---- dschungelbluete.js (createDschungelbluete) ----
(function () {
'use strict';
const THREE = window.THREE;
const TAU = Math.PI * 2;

// Dschungelblüte: farbiger Blütenbusch als sparsamer Akzent (10 %-Anteil der
// 60/30/10-Farbregel). Stängel, Blattfächer, Blütenkugel mit Stempelpunkt.
const FARBEN = {
  a: { blueten: 0xe4572e, stempel: 0xffd449 }, // Koralle
  b: { blueten: 0xd6336c, stempel: 0xffe08a }, // Fuchsia
  c: { blueten: 0xff8c42, stempel: 0xfff0b3 }, // Mango
};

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
    staengel: new THREE.MeshStandardMaterial({ color: 0x4a6b33, roughness: 0.85 }),
    blatt: new THREE.MeshStandardMaterial({
      color: 0x3f7034, roughness: 0.8, side: THREE.DoubleSide,
    }),
  };
  for (const [key, farbe] of Object.entries(FARBEN)) {
    mats['bluete' + key] = new THREE.MeshStandardMaterial({
      color: farbe.blueten, roughness: 0.62,
    });
    mats['stempel' + key] = new THREE.MeshStandardMaterial({
      color: farbe.stempel, roughness: 0.55, emissive: new THREE.Color(farbe.stempel), emissiveIntensity: 0.14,
    });
  }
  return mats;
}

function mesh(name, geo, mat) {
  const m = new THREE.Mesh(geo, mat);
  m.name = name;
  m.castShadow = true;
  m.receiveShadow = true;
  return m;
}

function createDschungelbluete(variant = 'a') {
  const key = ['b', 'c'].includes(variant) ? variant : 'a';
  const mat = getMats();
  const rand = zufall(key === 'a' ? 6101 : key === 'b' ? 6689 : 7253);

  const gruppe = new THREE.Group();
  gruppe.name = `Dschungelbluete_${key}`;

  // --- Zwei bis drei Stängel mit Blattfächern und je einer Blüte -------------
  const stängelZahl = 2 + Math.floor(rand() * 2);
  const halmGeo = new THREE.CylinderGeometry(0.016, 0.028, 1, 6);
  const blattGeo = new THREE.SphereGeometry(1, 7, 5, 0, Math.PI * 2, 0, Math.PI * 0.5);
  const knospenGeo = new THREE.SphereGeometry(1, 9, 7);

  for (let i = 0; i < stängelZahl; i++) {
    const winkel = i * (Math.PI * 2 / stängelZahl) + (rand() - 0.5) * 0.6;
    const abstand = 0.06 + rand() * 0.1;
    const x = Math.cos(winkel) * abstand;
    const z = Math.sin(winkel) * abstand;
    const hoehe = 0.42 + rand() * 0.3;
    const neigung = 0.1 + rand() * 0.22;

    const halm = mesh(`Staengel_${i + 1}`, halmGeo, mat.staengel);
    halm.scale.y = hoehe;
    halm.position.set(x + Math.cos(winkel) * hoehe * neigung * 0.5, hoehe / 2, z + Math.sin(winkel) * hoehe * neigung * 0.5);
    halm.rotation.set(Math.sin(winkel) * neigung, 0, -Math.cos(winkel) * neigung);
    gruppe.add(halm);

    // Blattfächer am Stängelfuß (3–4 Blätter als Halbkugelschalen).
    const blaetter = 3 + Math.floor(rand() * 2);
    for (let b = 0; b < blaetter; b++) {
      const bWinkel = b * TAU / blaetter + (rand() - 0.5) * 0.5;
      const blatt = mesh(`Laubblatt_${i + 1}_${b + 1}`, blattGeo, mat.blatt);
      const bGroesse = 0.09 + rand() * 0.05;
      blatt.position.set(
        x + Math.cos(bWinkel) * 0.055,
        0.1 + rand() * 0.12,
        z + Math.sin(bWinkel) * 0.055,
      );
      blatt.scale.set(bGroesse, bGroesse * 0.55, bGroesse);
      blatt.rotation.set(Math.PI * 0.1, bWinkel, Math.sin(bWinkel) * 0.3);
      gruppe.add(blatt);
    }

    // Blüte: Kugel aus Blütenblatt-Schuppen + Stempelkugel.
    const kopfX = x + Math.cos(winkel) * hoehe * neigung;
    const kopfZ = z + Math.sin(winkel) * hoehe * neigung;
    const bluetenGruppe = new THREE.Group();
    bluetenGruppe.name = `Bluete_${i + 1}`;
    bluetenGruppe.position.set(kopfX, hoehe, kopfZ);

    const schuppen = 7;
    const schuppenGeo = new THREE.SphereGeometry(1, 6, 4, 0, Math.PI * 2, 0, Math.PI * 0.55);
    for (let s = 0; s < schuppen; s++) {
      const sWinkel = s * TAU / schuppen;
      const schuppe = mesh(`Bluetenblatt_${i + 1}_${s + 1}`, schuppenGeo, mat['bluete' + key]);
      const sGroesse = 0.052 + rand() * 0.014;
      schuppe.position.set(Math.cos(sWinkel) * 0.028, 0, Math.sin(sWinkel) * 0.028);
      schuppe.scale.set(sGroesse, sGroesse * 0.85, sGroesse * 1.35);
      schuppe.rotation.set(-0.5, 0, -sWinkel);
      bluetenGruppe.add(schuppe);
    }

    const stempel = mesh(`Stempel_${i + 1}`, knospenGeo, mat['stempel' + key]);
    stempel.scale.setScalar(0.026);
    stempel.position.y = 0.018;
    bluetenGruppe.add(stempel);
    bluetenGruppe.rotation.y = winkel;
    gruppe.add(bluetenGruppe);
  }

  return gruppe;
}
window.INSEL_ASSETS.jungleBloom = createDschungelbluete;
window.INSEL_UFER = window.INSEL_UFER || {}; Object.assign(window.INSEL_UFER, { createDschungelbluete: createDschungelbluete });
})();

// ---- ruinenfragment.js (createRuinenfragment) ----
(function () {
'use strict';
const THREE = window.THREE;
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

function createRuinenfragment(variant = 'a') {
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
window.INSEL_ASSETS.ruinDebris = createRuinenfragment;
window.INSEL_UFER = window.INSEL_UFER || {}; Object.assign(window.INSEL_UFER, { createRuinenfragment: createRuinenfragment });
})();

// ---- palmenspross.js (createPalmenspross) ----
(function () {
'use strict';
const THREE = window.THREE;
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

function createPalmenspross(variant = 'a') {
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
window.INSEL_ASSETS.palmSprout = createPalmenspross;
window.INSEL_UFER = window.INSEL_UFER || {}; Object.assign(window.INSEL_UFER, { createPalmenspross: createPalmenspross });
})();

// ---- netzstaender.js (createNetzstaender) ----
(function () {
'use strict';
const THREE = window.THREE;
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

function createNetzstaender(variant = 'a') {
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
window.INSEL_ASSETS.netRack = createNetzstaender;
window.INSEL_UFER = window.INSEL_UFER || {}; Object.assign(window.INSEL_UFER, { createNetzstaender: createNetzstaender });
})();

// ---- strandschild.js (createStrandschild) ----
(function () {
'use strict';
const THREE = window.THREE;
// Strandschild: Holzschild auf Pfahl mit eingeritztem Richtungspfeil, an den
// Pfadkreuzen. Variante a = Pfeil links, b = Pfeil rechts. Kollisionsfrei
// (Pfahl ist dünn; Level setzt optional einen schmalen Solid).
const TAU = Math.PI * 2;
let mats;

function zufall(seed) {
  return () => {
    seed = (Math.imul(1664525, seed) + 1013904223) >>> 0;
    return seed / 4294967296;
  };
}

function textur(w, h, pixel) {
  const daten = new Uint8Array(w * h * 4);
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const i = (y * w + x) * 4;
      const [r, g, b] = pixel((x + 0.5) / w, (y + 0.5) / h);
      daten[i] = THREE.MathUtils.clamp(r, 0, 255);
      daten[i + 1] = THREE.MathUtils.clamp(g, 0, 255);
      daten[i + 2] = THREE.MathUtils.clamp(b, 0, 255);
      daten[i + 3] = 255;
    }
  }
  const t = new THREE.DataTexture(daten, w, h, THREE.RGBAFormat);
  t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.magFilter = THREE.LinearFilter;
  t.minFilter = THREE.LinearMipmapLinearFilter;
  t.generateMipmaps = true;
  t.needsUpdate = true;
  return t;
}

function getMats() {
  if (mats) return mats;
  const noise = zufall(12143);
  const brett = textur(128, 64, (u, v) => {
    const maserung = 8 * Math.sin(TAU * v * 6 + 2.2 * Math.sin(TAU * u * 2));
    const wetter = 12 * (noise() - 0.5);
    const randKante = u < 0.04 || u > 0.96 || v < 0.08 || v > 0.92 ? -18 : 0;
    const ton = maserung + wetter + randKante;
    return [142 + ton, 118 + ton, 86 + ton];
  });
  mats = {
    holz: new THREE.MeshStandardMaterial({ map: brett, roughness: 0.9 }),
    pfahl: new THREE.MeshStandardMaterial({ color: 0x6e5c44, roughness: 0.93 }),
    schnitz: new THREE.MeshStandardMaterial({ color: 0x3f3125, roughness: 0.88 }),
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

function createStrandschild(variant = 'a') {
  const key = variant === 'b' ? 'b' : 'a';
  const mat = getMats();
  const rand = zufall(key === 'a' ? 12881 : 13241);

  const gruppe = new THREE.Group();
  gruppe.name = `Strandschild_${key}`;

  // --- Pfahl mit Spitze -------------------------------------------------------
  const pfahl = mesh('Schildpfahl', new THREE.CylinderGeometry(0.045, 0.06, 1.35, 7), mat.pfahl);
  pfahl.position.y = 0.675;
  gruppe.add(pfahl);
  const spitze = mesh('Pfahlspitze', new THREE.ConeGeometry(0.062, 0.14, 7), mat.pfahl);
  spitze.position.y = 1.41;
  gruppe.add(spitze);

  // --- Brett, leicht geneigt, Richtung hängt an der Variante ------------------
  const brett = mesh('Schildbrett', new THREE.BoxGeometry(0.72, 0.26, 0.035), mat.holz);
  brett.position.set(key === 'a' ? -0.3 : 0.3, 1.18, 0);
  brett.rotation.z = (rand() - 0.5) * 0.08;
  brett.rotation.x = -0.06;
  gruppe.add(brett);

  // --- Eingeritzter Pfeil (dünne Boxen, dunkel) ------------------------------
  const richtung = key === 'a' ? -1 : 1;
  const pfeilSchaft = mesh('Pfeilschaft', new THREE.BoxGeometry(0.34, 0.03, 0.012), mat.schnitz);
  pfeilSchaft.position.set(
    brett.position.x - richtung * 0.06,
    brett.position.y + 0.02,
    0.026,
  );
  gruppe.add(pfeilSchaft);
  const pfeilSpitzeL = mesh('Pfeilspitze_L', new THREE.BoxGeometry(0.09, 0.03, 0.012), mat.schnitz);
  pfeilSpitzeL.position.set(brett.position.x - richtung * 0.26, brett.position.y + 0.045, 0.026);
  pfeilSpitzeL.rotation.z = 0.55;
  gruppe.add(pfeilSpitzeL);
  const pfeilSpitzeR = mesh('Pfeilspitze_R', new THREE.BoxGeometry(0.09, 0.03, 0.012), mat.schnitz);
  pfeilSpitzeR.position.set(brett.position.x - richtung * 0.26, brett.position.y - 0.005, 0.026);
  pfeilSpitzeR.rotation.z = -0.55;
  gruppe.add(pfeilSpitzeR);

  // Seilschlinge am Pfahl unter dem Brett (Detail).
  const schlinge = mesh('Seilschlinge', new THREE.TorusGeometry(0.055, 0.011, 5, 12), mat.schnitz);
  schlinge.position.y = 0.96;
  schlinge.rotation.x = Math.PI / 2;
  gruppe.add(schlinge);

  void rand;
  return gruppe;
}
window.INSEL_ASSETS.signpost = createStrandschild;
window.INSEL_UFER = window.INSEL_UFER || {}; Object.assign(window.INSEL_UFER, { createStrandschild: createStrandschild });
})();

// ---- lagunenglitzer.js (createLagunenglitzerPunkte) ----
(function () {
'use strict';
const THREE = window.THREE;
// Lagunenglitzer: Sonnenreflex-Punkte knapp über dem Flachwasser. Das Modul
// liefert nur die Geometrie-Metadaten; die Points-Instanz baut das Level.
function createLagunenglitzerPunkte(zahl, seed, bereich) {
  let s = seed >>> 0;
  const rand = () => {
    s = (Math.imul(1664525, s) + 1013904223) >>> 0;
    return s / 4294967296;
  };
  const punkte = new Float32Array(zahl * 3);
  for (let i = 0; i < zahl; i++) {
    const winkel = rand() * Math.PI * 2;
    const abstand = Math.sqrt(rand()) * bereich.radius;
    punkte[i * 3] = bereich.x + Math.cos(winkel) * abstand;
    punkte[i * 3 + 1] = bereich.y + rand() * 0.12;
    punkte[i * 3 + 2] = bereich.z + Math.sin(winkel) * abstand;
  }
  return punkte;
}
window.INSEL_ASSETS.lagoonSparkle = createLagunenglitzerPunkte;
window.INSEL_UFER = window.INSEL_UFER || {}; Object.assign(window.INSEL_UFER, { createLagunenglitzerPunkte: createLagunenglitzerPunkte });
})();

window.INSEL_READY = true;
try { window.dispatchEvent(new Event('insel-assets-ready')); } catch (_) {}
})(window);
