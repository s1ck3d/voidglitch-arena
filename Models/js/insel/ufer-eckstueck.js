import * as THREE from 'three';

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
export function createInselUferkontur() {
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

export function createUferEckstueck(variant = 'a') {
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
