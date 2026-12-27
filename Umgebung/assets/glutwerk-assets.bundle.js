// AUTO-GENERIERT von Umgebung/assets/build-assets.mjs – nicht von Hand ändern.
// Klassisches Skript (kein ES-Modul): läuft unter http:// und file:///.
// Quelle: Models/js/industrie/*.js (dort bleibt die Modul-Fassung bestehen).
(function (window) {
'use strict';
if (!window.THREE) { console.error('[Assets] THREE fehlt – three.min.js muss vorher geladen sein.'); return; }
window.GLUTWERK_ASSETS = {};
// ---- floor-tile.js (createFloorTile) ----
(function () {
'use strict';
const THREE = window.THREE;
const floorBox = new THREE.BoxGeometry(1, 1, 1);
const floorBolt = new THREE.CylinderGeometry(0.5, 0.5, 1, 8, 1);

function makeConcreteTexture() {
  const size = 128;
  const pixels = new Uint8Array(size * size * 4);

  function hash(x, y) {
    let h = Math.imul(x + 1, 374761393) ^ Math.imul(y + 1, 668265263);
    h = Math.imul(h ^ (h >>> 13), 1274126177);
    return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
  }

  function noise(x, y) {
    const ix = Math.floor(x);
    const iy = Math.floor(y);
    const fx = x - ix;
    const fy = y - iy;
    const u = fx * fx * (3 - 2 * fx);
    const v = fy * fy * (3 - 2 * fy);
    const a = THREE.MathUtils.lerp(hash(ix, iy), hash(ix + 1, iy), u);
    const b = THREE.MathUtils.lerp(hash(ix, iy + 1), hash(ix + 1, iy + 1), u);
    return THREE.MathUtils.lerp(a, b, v);
  }

  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const grain = hash(x + 271, y + 503);
      const pores = grain < 0.04 ? 28 : 0;
      const value = 174 + 35 * noise(x / 19, y / 19)
        + 20 * noise(x / 5 + 37, y / 5) + 18 * grain - pores;
      const i = (y * size + x) * 4;
      pixels[i] = pixels[i + 1] = pixels[i + 2] = value;
      pixels[i + 3] = 255;
    }
  }

  const texture = new THREE.DataTexture(pixels, size, size, THREE.RGBAFormat);
  texture.generateMipmaps = true;
  texture.minFilter = THREE.LinearMipmapLinearFilter;
  texture.magFilter = THREE.LinearFilter;
  texture.needsUpdate = true;
  return texture;
}

const concreteTexture = makeConcreteTexture();
const concreteMaterial = new THREE.MeshStandardMaterial({
  map: concreteTexture,
  bumpMap: concreteTexture,
  bumpScale: 0.009,
  roughness: 0.96,
});
const edgeMaterial = new THREE.MeshStandardMaterial({ roughness: 0.93 });
const boltMaterial = new THREE.MeshStandardMaterial({
  roughness: 0.68,
  metalness: 0.45,
});

function addFloorBatch(group, name, geometry, material, parts) {
  const mesh = new THREE.InstancedMesh(geometry, material, parts.length);
  const matrix = new THREE.Matrix4();
  const color = new THREE.Color();

  parts.forEach(([x, y, z, width, height, depth, tint], i) => {
    matrix.makeScale(width, height, depth).setPosition(x, y, z);
    mesh.setMatrixAt(i, matrix);
    mesh.setColorAt(i, color.setHex(tint));
  });

  mesh.name = name;
  mesh.instanceMatrix.needsUpdate = true;
  mesh.instanceColor.needsUpdate = true;
  mesh.receiveShadow = true;
  group.add(mesh);
}

function createFloorTile(variant = 'a') {
  const staggered = variant === 'b';
  const group = new THREE.Group();
  group.name = `Hallenboden-Modul ${staggered ? 'b' : 'a'}`;

  const half = 2;
  const rim = 0.15;
  const rimInset = half - rim;
  const field = rimInset - 0.02;
  const halfJoint = 0.009;
  const bottom = -0.30;
  const jointBed = -0.026;
  const rimTop = -0.012;

  const shell = [];
  const panels = [];
  const bolts = [];

  function box(parts, x0, x1, z0, z1, y0, y1, tint) {
    parts.push([
      (x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2,
      x1 - x0, y1 - y0, z1 - z0, tint,
    ]);
  }

  // The recessed core shows through the joints; only the panels reach y = 0.
  box(shell, -half, half, -half, half, bottom, jointBed, 0x1b252a);
  box(shell, -half, half, -half, -rimInset, jointBed, rimTop, 0x303b40);
  box(shell, -half, half, rimInset, half, jointBed, rimTop, 0x303b40);
  box(shell, -half, -rimInset, -rimInset, rimInset, jointBed, rimTop, 0x2c373c);
  box(shell, rimInset, half, -rimInset, rimInset, jointBed, rimTop, 0x2c373c);

  function panelRow(z0, z1, splitX, leftTint, rightTint) {
    box(panels, -field, splitX - halfJoint, z0, z1, jointBed, 0, leftTint);
    box(panels, splitX + halfJoint, field, z0, z1, jointBed, 0, rightTint);
  }

  const splitZ = staggered ? 0.24 : 0;
  panelRow(-field, splitZ - halfJoint, staggered ? -0.46 : 0, 0x394449, 0x354146);
  panelRow(splitZ + halfJoint, field, staggered ? 0.38 : 0, 0x374347, 0x3b464b);

  if (staggered) {
    // Short, weathered edge marking; the plain variant has no paint.
    box(shell, 0.69, 0.95, -1.943, -1.911, rimTop - 0.001, rimTop + 0.001, 0xc7c2b5);
    box(shell, 0.98, 1.06, -1.943, -1.911, rimTop - 0.001, rimTop + 0.001, 0xbd5438);
  }

  const boltOffset = half - rim / 2;
  for (const x of [-boltOffset, boltOffset]) {
    for (const z of [-boltOffset, boltOffset]) {
      bolts.push([x, -0.010, z, 0.104, 0.008, 0.104, 0x202b30]);
      bolts.push([x, -0.005, z, 0.058, 0.006, 0.058, 0x798892]);
    }
  }

  addFloorBatch(group, 'Grundkörper, Rand und Markierung', floorBox, edgeMaterial, shell);
  addFloorBatch(group, 'Betonfelder', floorBox, concreteMaterial, panels);
  addFloorBatch(group, 'Eckbolzen und Unterlegscheiben', floorBolt, boltMaterial, bolts);
  return group;
}
window.GLUTWERK_ASSETS.floorTile = createFloorTile;
})();

// ---- wall-panel.js (createWallPanel) ----
(function () {
'use strict';
const THREE = window.THREE;
const wallBox = new THREE.BoxGeometry(1, 1, 1);
const wallCylinder = new THREE.CylinderGeometry(0.5, 0.5, 1, 8);

const wallMaterials = Object.fromEntries(
  Object.entries({
    concrete: [0x222c30, 0.96, 0.03],
    panel:    [0x2c393e, 0.83, 0.28],
    steel:    [0x435158, 0.68, 0.58],
    ink:      [0x07141a, 0.92, 0.12],
    clinker:  [0x413632, 0.98, 0.02],
    petrol:   [0x1f6a72, 0.76, 0.32],
    coral:    [0xff6a3d, 0.82, 0.08],
    ivory:    [0xf3efe2, 0.83, 0.08],
  }).map(([key, [color, roughness, metalness]]) => [
    key,
    new THREE.MeshStandardMaterial({ color, roughness, metalness }),
  ]),
);

function createWallPanel(variant = 'a') {
  const door = variant === 'b';
  const group = new THREE.Group();
  group.name = `Hallenwand-Modul_${door ? 'b' : 'a'}`;

  // X: 0–4 m, Y: 0–5 m, Z: −0,20–+0,20 m. Sichtseite: +Z.
  const batches = new Map();
  function add(geometry, material, x, y, z, sx, sy, sz, rx = 0) {
    const key = `${geometry.id}:${material}`;
    if (!batches.has(key)) batches.set(key, { geometry, material, parts: [] });
    batches.get(key).parts.push([x, y, z, sx, sy, sz, rx]);
  }

  const box = (mat, x, y, z, w, h, d) =>
    add(wallBox, mat, x, y, z, w, h, d);
  const span = (mat, x0, x1, y0, y1, z, d) =>
    box(mat, (x0 + x1) / 2, (y0 + y1) / 2, z, x1 - x0, y1 - y0, d);
  const cylinder = (mat, x, y, z, diameter, length, axisX = 0) =>
    add(wallCylinder, mat, x, y, z, diameter, length, diameter, axisX);

  const solidSpans = door ? [[0, 1.4], [2.6, 4]] : [[0, 4]];
  for (const [left, right] of solidSpans) {
    span('concrete', left, right, 0, 4.82, 0, 0.25);
    span('ink', left, right, 0, 0.47, 0, 0.33);
    span('steel', left, right, 0.44, 0.5, 0, 0.35);

    // Zwei versetzte Klinkerreihen mit offenen, dunklen Fugen.
    for (let row = 0; row < 2; row++) {
      for (let x = left - row * 0.19; x < right; x += 0.38) {
        const a = Math.max(left + 0.013, x + 0.013);
        const b = Math.min(right - 0.013, x + 0.367);
        if (b - a > 0.055) {
          const y = 0.035 + row * 0.2;
          span('clinker', a, b, y, y + 0.17, 0.168, 0.026);
        }
      }
    }
  }

  if (door) {
    // Dunkle Laibung statt Rückwand: 1,20 × 2,40 m bleiben frei.
    span('concrete', 1.4, 2.6, 2.4, 4.82, 0, 0.25);
    span('ink', 1.27, 1.4, 0, 2.53, 0, 0.36);
    span('ink', 2.6, 2.73, 0, 2.53, 0, 0.36);
    span('ink', 1.4, 2.6, 2.4, 2.53, 0, 0.36);
    span('steel', 1.27, 2.73, 2.47, 2.53, 0.181, 0.032);
  }

  const bays = [[0.14, 1.23], [1.45, 2.55], [2.77, 3.86]];
  for (const [i, [left, right]] of bays.entries()) {
    const overDoor = door && i === 1;
    if (!overDoor) span('panel', left, right, 0.55, 2.14, 0.135, 0.036);
    span('panel', left, right, overDoor ? 2.61 : 2.2, 4.67, 0.135, 0.036);
    if (!overDoor) span('ink', left, right, 2.155, 2.183, 0.128, 0.018);
  }

  for (const x of [0.055, 1.335, 2.665, 3.945]) {
    span('steel', x - 0.055, x + 0.055, 0.49, 4.8, 0, 0.382);
    box('ink', x, 4.55, 0.193, 0.064, 0.17, 0.014);
  }

  // Durchlaufende obere Kragenleiste mit abgesetzter Frontkante.
  span('ink',   0, 4, 4.72, 4.94, 0, 0.35);
  span('steel', 0, 4, 4.74, 4.79, 0, 0.4);
  span('steel', 0, 4, 4.93, 5,    0, 0.4);
  span('petrol', 0.02, 3.98, 4.84, 4.87, 0.179, 0.013);

  // Lüftungsfeld: dunkle Schlitze zwischen flachen Lamellen.
  box('ink', 3.32, 3.52, 0.158, 0.74, 0.44, 0.022);
  for (let i = 0; i < 4; i++) {
    box('steel', 3.32, 3.385 + i * 0.09, 0.176, 0.65, 0.044, 0.027);
  }

  // Kurzes Steigrohr mit zwei Schellen und Wandlaschen.
  cylinder('steel', 0.31, 2.03, 0.173, 0.044, 1.76);
  for (const y of [1.33, 2.72]) {
    box('ink', 0.31, y, 0.155, 0.125, 0.09, 0.021);
    cylinder('steel', 0.31, y, 0.173, 0.054, 0.066);
  }

  const signX = door ? 1.1 : 0.99;
  box('ink', signX, 1.53, 0.164, 0.23, 0.15, 0.024);
  box('ivory', signX - 0.015, 1.554, 0.178, 0.14, 0.026, 0.008);
  box('steel', signX - 0.038, 1.507, 0.178, 0.094, 0.016, 0.008);
  span('coral', 1.307, 1.363, 0.89, 1.19, 0.195, 0.01);
  if (door) span('coral', 2.637, 2.693, 0.89, 1.19, 0.195, 0.01);

  const transform = new THREE.Object3D();
  for (const { geometry, material, parts } of batches.values()) {
    const mesh = new THREE.InstancedMesh(
      geometry, wallMaterials[material], parts.length,
    );
    mesh.name = `${material}_${geometry === wallBox ? 'box' : 'cylinder'}`;
    for (let i = 0; i < parts.length; i++) {
      const [x, y, z, sx, sy, sz, rx] = parts[i];
      transform.position.set(x, y, z);
      transform.scale.set(sx, sy, sz);
      transform.rotation.set(rx, 0, 0);
      transform.updateMatrix();
      mesh.setMatrixAt(i, transform.matrix);
    }
    mesh.instanceMatrix.needsUpdate = true;
    mesh.castShadow = geometry === wallBox &&
      (material === 'concrete' || material === 'ink' || material === 'steel');
    mesh.receiveShadow = true;
    mesh.computeBoundingBox();
    mesh.computeBoundingSphere();
    group.add(mesh);
  }

  return group;
}
window.GLUTWERK_ASSETS.wallPanel = createWallPanel;
})();

// ---- cover-block.js (createCoverBlock) ----
(function () {
'use strict';
const THREE = window.THREE;
const INK = 0x07141a;
const PETROL = 0x1f6a72;
const STEEL = 0x798892;
const CORAL = 0xff6a3d;
const EMBER = 0xffb36b;

const material = (color, roughness, metalness = 0) =>
  new THREE.MeshStandardMaterial({ color, roughness, metalness });

const tint = (base, accent, amount) =>
  new THREE.Color(base).lerp(new THREE.Color(accent), amount);

const finish = {
  core: material(tint(INK, STEEL, 0.16), 0.88, 0.18),
  base: material(INK, 0.82, 0.28),
  armor: material(tint(INK, PETROL, 0.48), 0.68, 0.45),
  steel: material(STEEL, 0.63, 0.55),
  coral: material(CORAL, 0.76),
  ember: material(EMBER, 0.76),
};

const box = new THREE.BoxGeometry(1, 1, 1);
const hexBolt = new THREE.CylinderGeometry(1, 1, 1, 6);

// Four octagonal rings form the corner cuts and the top and bottom bevels.
function chamferedBox(width, height, depth, bevel) {
  const ring = (y, inset) => {
    const x = width / 2 - inset;
    const z = depth / 2 - inset;
    const cut = 2 * bevel - (2 - Math.SQRT2) * inset;
    return [
      [-x + cut, y, -z], [x - cut, y, -z],
      [x, y, -z + cut], [x, y, z - cut],
      [x - cut, y, z], [-x + cut, y, z],
      [-x, y, z - cut], [-x, y, -z + cut],
    ];
  };

  const half = height / 2;
  const rings = [
    ring(-half, bevel),
    ring(-half + bevel, 0),
    ring(half - bevel, 0),
    ring(half, bevel),
  ];
  const positions = [];
  const triangle = (a, b, c) => positions.push(...a, ...b, ...c);

  for (let r = 0; r < 3; r++) {
    const [lower, upper] = [rings[r], rings[r + 1]];
    for (let i = 0; i < 8; i++) {
      const j = (i + 1) % 8;
      triangle(lower[i], upper[i], lower[j]);
      triangle(lower[j], upper[i], upper[j]);
    }
  }

  for (let i = 1; i < 7; i++) {
    triangle(rings[0][0], rings[0][i], rings[0][i + 1]);
    triangle(rings[3][0], rings[3][i + 1], rings[3][i]);
  }

  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geometry.computeVertexNormals();
  return geometry;
}

const core = {
  a: chamferedBox(1.98, 1.413, 0.94, 0.055),
  b: chamferedBox(1.98, 0.913, 0.94, 0.055),
};
const plinth = chamferedBox(2.02, 0.128, 1.0, 0.035);
const lid = chamferedBox(1.68, 0.042, 0.68, 0.011);
const armorPlate = chamferedBox(0.70, 1, 0.036, 0.008);

function createCoverBlock(variant = 'a') {
  const low = variant === 'b';
  const height = low ? 1.0 : 1.5;
  const group = new THREE.Group();
  group.name = `Glutwerk 04 / Deckungsblock ${low ? 'b' : 'a'}`;

  const batches = new Map();
  const transform = new THREE.Object3D();

  function place(geometry, surface, x, y, z, sx = 1, sy = 1, sz = 1,
    yaw = 0, pitch = 0, roll = 0) {
    if (!batches.has(geometry)) batches.set(geometry, new Map());
    const surfaces = batches.get(geometry);
    if (!surfaces.has(surface)) surfaces.set(surface, []);

    transform.position.set(x, y, z);
    transform.rotation.set(pitch, yaw, roll, 'YXZ');
    transform.scale.set(sx, sy, sz);
    transform.updateMatrix();
    surfaces.get(surface).push(transform.matrix.clone());
  }

  place(core[low ? 'b' : 'a'], finish.core, 0, (height + 0.043) / 2, 0);
  place(plinth, finish.base, 0, 0.064, 0);
  place(lid, finish.armor, 0, height - 0.021, 0);

  const panelY = height * 0.51 + 0.012;
  const panelH = height - 0.42;

  for (const side of [-1, 1]) {
    // Stepped armor and four hex fasteners per plate on both long faces.
    for (const x of [-0.393, 0.393]) {
      place(box, finish.base, x, panelY, side * 0.468,
        0.756, panelH + 0.06, 0.024);
      place(armorPlate, finish.armor, x, panelY, side * 0.491,
        1, panelH, 1);

      for (const dx of [-0.272, 0.272]) {
        for (const dy of [-1, 1]) {
          place(hexBolt, finish.steel,
            x + dx, panelY + dy * (panelH / 2 - 0.075), side * 0.514,
            0.024, 0.015, 0.024, 0, Math.PI / 2);
        }
      }
    }

    // Recessed-looking end plate with two raised ribs.
    const endYaw = side * Math.PI / 2;
    place(box, finish.base, side * 0.986, panelY, 0,
      0.55, panelH * 0.74, 0.026, endYaw);
    place(box, finish.armor, side * 1.002, panelY, 0,
      0.47, panelH * 0.62, 0.022, endYaw);
    for (const offset of [-0.15, 0.15]) {
      place(box, finish.steel, side * 1.015, panelY + panelH * offset, 0,
        0.36, 0.024, 0.014, endYaw);
    }
  }

  // Warning bands sit directly on the four diagonal end edges.
  const railH = height - 0.26;
  const stripeCount = low ? 3 : 5;
  for (const end of [-1, 1]) {
    for (const side of [-1, 1]) {
      const yaw = Math.atan2(end, side);
      const nx = end * Math.SQRT1_2;
      const nz = side * Math.SQRT1_2;
      const x = end * 0.935;
      const z = side * 0.415;

      place(box, finish.base, x + nx * 0.007, panelY, z + nz * 0.007,
        0.145, railH, 0.022, yaw);

      for (let i = 0; i < stripeCount; i++) {
        const y = panelY + railH * ((i + 0.5) / stripeCount - 0.5);
        const color = i === 0 || i === stripeCount - 1 ? finish.coral : finish.ember;
        place(box, color, x + nx * 0.020, y, z + nz * 0.020,
          0.112, 0.069, 0.008, yaw, 0, end * side * 0.42);
      }
    }
  }

  for (const [geometry, surfaces] of batches) {
    for (const [surface, matrices] of surfaces) {
      const mesh = new THREE.InstancedMesh(geometry, surface, matrices.length);
      matrices.forEach((matrix, index) => mesh.setMatrixAt(index, matrix));
      mesh.instanceMatrix.needsUpdate = true;
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      group.add(mesh);
    }
  }

  return group;
}
window.GLUTWERK_ASSETS.coverBlock = createCoverBlock;
})();

// ---- catwalk.js (createCatwalk) ----
(function () {
'use strict';
const THREE = window.THREE;
const LENGTH = 6;
const WIDTH = 2.5;
const DECK_Y = 1.5;
const BED_DEPTH = 0.084;
const BED_TOP = -0.024;

const box = new THREE.BoxGeometry(1, 1, 1);
const post = new THREE.CylinderGeometry(0.5, 0.5, 1, 8);
const rampBed = new THREE.BoxGeometry(LENGTH, BED_DEPTH, 2.4);
rampBed.applyMatrix4(new THREE.Matrix4().set(
  1, 0, 0, 0,
  DECK_Y / LENGTH, 1, 0, 0,
  0, 0, 1, 0,
  0, 0, 0, 1,
));

const material = {
  ink: new THREE.MeshStandardMaterial({ color: 0x07141a, roughness: 0.92 }),
  petrol: new THREE.MeshStandardMaterial({
    color: 0x1f6a72, roughness: 0.75, metalness: 0.35,
  }),
  steel: new THREE.MeshStandardMaterial({
    color: 0x798892, roughness: 0.65, metalness: 0.5,
  }),
  ivory: new THREE.MeshStandardMaterial({ color: 0xf3efe2, roughness: 0.79 }),
  coral: new THREE.MeshStandardMaterial({ color: 0xff6a3d, roughness: 0.72 }),
};

function createCatwalk(variant = 'a') {
  const ramp = variant === 'ramp';
  const slope = ramp ? DECK_Y / LENGTH : 0;
  const angle = Math.atan(slope);
  const cos = Math.cos(angle);
  const deckY = (x) => ramp ? x * slope : DECK_Y;

  const group = new THREE.Group();
  group.name = ramp ? 'Glutwerk04_Catwalk_Ramp' : 'Glutwerk04_Catwalk_A';

  const batches = new Map();
  const position = new THREE.Vector3();
  const scale = new THREE.Vector3();
  const rotation = new THREE.Quaternion();
  const zAxis = new THREE.Vector3(0, 0, 1);

  function add(geometry, mat, x, y, z, sx, sy, sz, tilt = 0) {
    if (!batches.has(geometry)) batches.set(geometry, new Map());
    const byMaterial = batches.get(geometry);
    if (!byMaterial.has(mat)) byMaterial.set(mat, []);
    byMaterial.get(mat).push(new THREE.Matrix4().compose(
      position.set(x, y, z),
      rotation.setFromAxisAngle(zAxis, tilt),
      scale.set(sx, sy, sz),
    ));
  }

  // Oberkante des Profils relativ zur begehbaren Ebene.
  function profile(mat, x0, x1, z, top, depth, width) {
    const x = (x0 + x1) / 2;
    add(box, mat, x, deckY(x) + top - depth / (2 * cos), z,
      (x1 - x0) / cos, depth, width, angle);
  }

  const bedY = deckY(LENGTH / 2) + BED_TOP - BED_DEPTH / 2;
  if (ramp) {
    add(rampBed, material.ink, LENGTH / 2, bedY, 0, 1, 1, 1);
  } else {
    add(box, material.ink, LENGTH / 2, bedY, 0, LENGTH, BED_DEPTH, 2.4);
  }

  // Flacher Gitterrost: Querstege sitzen knapp unter den Längsstegen.
  for (let i = -3; i <= 3; i++) {
    profile(material.steel, 0.02, 5.98, i * 0.34, 0, 0.03, 0.036);
  }
  for (let i = 0; i < 16; i++) {
    const x = (i + 0.5) * LENGTH / 16;
    profile(material.steel, x - 0.018, x + 0.018, 0, -0.006, 0.024, 2.36);
  }

  const supportXs = ramp ? [1.55, 3.55, 5.6] : [0.4, 3, 5.6];
  for (const x of supportXs) {
    profile(material.petrol, x - 0.13, x + 0.13, 0, -0.085, 0.17, 2.12);
  }

  for (const side of [-1, 1]) {
    const supportZ = side * 0.94;
    const railZ = side * 1.196;

    profile(material.ivory, 0.02, 5.98, side * (WIDTH / 2 - 0.037),
      0, 0.095, 0.074);
    profile(material.petrol, ramp ? 1.08 : 0.04, 5.96, supportZ,
      -0.075, 0.18, 0.14);

    for (const x of supportXs) {
      const top = deckY(x) - 0.21;
      add(box, material.steel, x, 0.035, supportZ, 0.3, 0.07, 0.28);
      add(box, material.petrol, x, (top + 0.07) / 2, supportZ,
        0.15, top - 0.07, 0.15);
    }

    for (let i = 0; i < supportXs.length - 1; i++) {
      const x0 = supportXs[i];
      const x1 = supportXs[i + 1];
      const y0 = !ramp && i === 1 ? deckY(x0) - 0.32 : 0.115;
      const y1 = !ramp && i === 1 ? 0.115 : deckY(x1) - 0.32;
      add(box, material.steel, (x0 + x1) / 2, (y0 + y1) / 2, supportZ,
        Math.hypot(x1 - x0, y1 - y0), 0.075, 0.09,
        Math.atan2(y1 - y0, x1 - x0));
    }

    for (const x of [0.1, 1.55, 3, 4.45, 5.9]) {
      add(post, material.steel, x, deckY(x) + 0.515, railZ, 0.072, 1.09, 0.072);
    }
    profile(material.steel, 0.04, 5.96, railZ, 0.56, 0.055, 0.052);
    profile(material.steel, 0.04, 5.96, railZ, 1.09, 0.064, 0.064);

    for (const x of [0.32, 2.12, 3.88, 5.68]) {
      profile(material.coral, x - 0.23, x + 0.23, railZ, 1.104, 0.022, 0.07);
    }
  }

  for (const [geometry, byMaterial] of batches) {
    for (const [mat, matrices] of byMaterial) {
      const mesh = new THREE.InstancedMesh(geometry, mat, matrices.length);
      matrices.forEach((matrix, index) => mesh.setMatrixAt(index, matrix));
      mesh.instanceMatrix.needsUpdate = true;
      mesh.computeBoundingSphere();
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      group.add(mesh);
    }
  }

  return group;
}
window.GLUTWERK_ASSETS.catwalk = createCatwalk;
})();

// ---- jump-pad.js (createJumpPad) ----
(function () {
'use strict';
const THREE = window.THREE;
function createJumpPad(variant = 'a') {
  const group = new THREE.Group();
  group.name = 'NULLSPUR · Glutwerk 04 · Sprungpodest';

  const material = (color, metalness, roughness, extra = {}) =>
    new THREE.MeshStandardMaterial({ color, metalness, roughness, ...extra });

  const ink = material(0x07141a, 0.36, 0.78);
  const petrol = material(0x1f6a72, 0.52, 0.61);
  const steel = material(0x798892, 0.58, 0.53);
  const ivory = material(0xf3efe2, 0.16, 0.55);
  const coral = material(0xff6a3d, 0.12, 0.64);
  const ember = material(0xffb36b, 0.12, 0.48, {
    emissive: 0xffb36b,
    emissiveIntensity: 0.45,
  });
  const teal = material(0x5ff5e1, 0.18, 0.36, {
    emissive: 0x5ff5e1,
    emissiveIntensity: 1.8,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -2,
  });

  const box = new THREE.BoxGeometry(1, 1, 1);
  const cylinder = new THREE.CylinderGeometry(0.5, 0.5, 1, 8);

  function shapeBox(widthSegments, footprint) {
    const source = new THREE.BoxGeometry(1, 1, 1, widthSegments, 1, 1);
    const positions = source.attributes.position;
    for (let i = 0; i < positions.count; i++) {
      const [x, z] = footprint(positions.getX(i), positions.getZ(i));
      positions.setXYZ(i, x, positions.getY(i), z);
    }
    const geometry = source.toNonIndexed();
    source.dispose();
    geometry.computeVertexNormals();
    return geometry;
  }

  // Gleicher Versatz entlang X und Z ergibt vier 45°-Eckfasen.
  const octagon = shapeBox(3, (x, z) =>
    Math.abs(x) > 0.49 ? [x, z * 0.82] : [Math.sign(x) * 0.41, z]
  );

  // Beide Arme sind aus einem Stück; die Spitze zeigt zur Ivory-Kante (+Z).
  const chevron = shapeBox(2, (x, z) => [
    x,
    z + (0.5 - Math.abs(x)) * 4.4,
  ]);

  const batches = new Map();
  const transform = new THREE.Object3D();

  function add(geometry, surface, x, y, z, sx, sy, sz, yaw = 0) {
    const key = `${geometry.id}:${surface.id}`;
    let batch = batches.get(key);
    if (!batch) {
      batch = { geometry, surface, matrices: [] };
      batches.set(key, batch);
    }
    transform.position.set(x, y, z);
    transform.scale.set(sx, sy, sz);
    transform.rotation.set(0, yaw, 0);
    transform.updateMatrix();
    batch.matrices.push(transform.matrix.clone());
  }

  // Vier Standfüße: Sohlenunterkante bei y = 0.
  for (const x of [-1.06, 1.06]) {
    for (const z of [-1.06, 1.06]) {
      add(box, ink, x, 0.028, z, 0.43, 0.056, 0.43);
      add(box, steel, x, 0.101, z, 0.34, 0.09, 0.34);
    }
  }

  add(octagon, ink,    0, 0.186, 0, 2.84, 0.120, 2.84);
  add(octagon, petrol, 0, 0.253, 0, 2.94, 0.040, 2.94);
  add(octagon, ink,    0, 0.308, 0, 3.00, 0.092, 3.00);
  add(octagon, petrol, 0, 0.354, 0, 2.64, 0.022, 2.64);
  add(octagon, steel,  0, 0.377, 0, 2.56, 0.046, 2.56);

  add(box, ivory, 0, 0.310, 1.498, 2.40, 0.054, 0.010);

  // Korallene Warnstreifen auf dem tieferliegenden Rand.
  const stripeYaw = variant === 'b' ? -0.58 : 0.58;
  for (const side of [-1, 1]) {
    for (const cluster of [-1, 1]) {
      for (let i = 0; i < 4; i++) {
        const p = cluster * 0.63 + (i - 1.5) * 0.13;
        add(box, coral, p, 0.355, side * 1.408, 0.055, 0.004, 0.139, stripeYaw);
        add(box, coral, side * 1.408, 0.355, p, 0.055, 0.004, 0.139, stripeYaw + Math.PI / 2);
      }
    }
  }

  for (const x of [-1.316, 1.316]) {
    for (const z of [-1.316, 1.316]) {
      add(cylinder, steel, x, 0.359, z, 0.075, 0.010, 0.075, Math.PI / 8);
    }
  }
  for (const x of [-0.08, 0.08]) {
    add(box, ember, x, 0.355, -1.407, 0.069, 0.004, 0.045);
  }

  // Bündiges Leuchtmuster auf der begehbaren Ebene bei y = 0,40.
  add(chevron, teal, 0, 0.399, -0.52, 1.52, 0.002, 0.19);
  add(chevron, teal, 0, 0.399,  0.04, 1.52, 0.002, 0.19);

  for (const { geometry, surface, matrices } of batches.values()) {
    const mesh = new THREE.InstancedMesh(geometry, surface, matrices.length);
    matrices.forEach((matrix, i) => mesh.setMatrixAt(i, matrix));
    mesh.instanceMatrix.needsUpdate = true;
    mesh.castShadow = surface !== teal && surface !== coral && surface !== ember;
    mesh.receiveShadow = surface !== teal && surface !== ember;
    mesh.computeBoundingSphere();
    group.add(mesh);
  }

  return group;
}
window.GLUTWERK_ASSETS.jumpPad = createJumpPad;
})();

// ---- glow-trench.js (createGlowTrench) ----
(function () {
'use strict';
const THREE = window.THREE;
function createGlowTrench(variant = 'a') {
  // 8 m entlang X, 3 m entlang Z; Unterseite y=0, Rahmenoberkante y=0,60 m.
  const group = new THREE.Group();
  group.name = `Glutrinne_${variant}`;

  const ink = '#07141A';
  const coral = '#FF6A3D';
  const ember = '#FFB36B';
  const material = (color, roughness, metalness = 0, extra = {}) =>
    new THREE.MeshStandardMaterial({ color, roughness, metalness, ...extra });

  const concrete = material(ink, 0.98);
  const blackSteel = material(ink, 0.66, 0.55);
  const steel = material('#798892', 0.72, 0.45);
  const petrol = material('#1F6A72', 0.85, 0.2);
  const warning = material(coral, 0.88);
  const hotBed = material(ink, 0.98, 0, {
    emissive: coral, emissiveIntensity: 0.23,
  });
  const hotPatch = material(coral, 0.98, 0, {
    emissive: coral, emissiveIntensity: 0.38,
  });
  const hotFleck = material(ember, 0.94, 0, {
    emissive: ember, emissiveIntensity: 0.48,
  });
  const steam = material('#F3EFE2', 1, 0, {
    transparent: true, opacity: 0.16, depthWrite: false,
  });

  const cube = new THREE.BoxGeometry(1, 1, 1);
  const hex = new THREE.CylinderGeometry(0.5, 0.5, 1, 6);
  const wisp = new THREE.CylinderGeometry(0.22, 0.5, 1, 5);
  const batches = new Map();
  const pose = new THREE.Object3D();

  function part(geometry, mat, x, y, z, sx, sy, sz, yaw = 0, tilt = 0) {
    if (!batches.has(geometry)) batches.set(geometry, new Map());
    const byMaterial = batches.get(geometry);
    if (!byMaterial.has(mat)) byMaterial.set(mat, []);
    pose.position.set(x, y, z);
    pose.rotation.set(0, yaw, tilt);
    pose.scale.set(sx, sy, sz);
    pose.updateMatrix();
    byMaterial.get(mat).push(pose.matrix.clone());
  }

  const box = (...args) => part(cube, ...args);

  // Durchgehende Bodenwanne; Wände und Rand lassen den Innenraum frei.
  box(concrete, 0, 0.05, 0, 8, 0.10, 3);
  box(blackSteel, 0, 0.13, 0, 7.28, 0.08, 2.28);
  box(hotBed, 0, 0.172, 0, 7.06, 0.012, 1.78);

  for (const side of [-1, 1]) {
    box(concrete, 0, 0.30, side * 1.32, 8, 0.40, 0.36);
    box(concrete, side * 3.82, 0.30, 0, 0.36, 0.40, 2.28);
    box(blackSteel, 0, 0.545, side * 1.29, 7.16, 0.09, 0.42);
    box(blackSteel, side * 3.79, 0.545, 0, 0.42, 0.09, 3);

    // Stählerne Außenlippen: Sie legen die Anschlusskante bei y=0,60 fest.
    box(steel, 0, 0.575, side * 1.463, 7.84, 0.05, 0.07);
    box(steel, side * 3.955, 0.575, 0, 0.07, 0.05, 3);

    for (let i = 0; i < 8; i++) {
      const x = (i - 3.5) * 0.89;
      box(blackSteel, x, 0.285, side * 1.11, 0.86, 0.33, 0.06);
      box(petrol, x, 0.425, side * 1.071, 0.80, 0.05, 0.018);
    }
    box(blackSteel, side * 3.61, 0.285, 0, 0.06, 0.33, 2.16);

    // Korallfarbene Warnstreifen, knapp über der Deckfläche.
    for (const end of [-1, 1]) {
      for (let i = 0; i < 4; i++) {
        box(warning, end * (2.25 + i * 0.32), 0.591, side * 1.255,
          0.21, 0.004, 0.099, side * Math.PI / 4);
      }
    }

    for (const z of [-1.15, -0.50, 0.50, 1.15]) {
      part(hex, steel, side * 3.76, 0.594, z, 0.085, 0.012, 0.085);
    }
    box(warning, side * 3.74, 0.591, 0, 0.12, 0.004, 0.50);

    // Zwei eingelassene Dampfauslässe mit starren, kantigen Schwaden.
    const ventX = side * 1.68;
    const ventZ = side * 0.965;
    box(blackSteel, ventX, 0.26, ventZ, 0.56, 0.07, 0.23);
    for (let i = -2; i <= 2; i++) {
      box(steel, ventX + i * 0.09, 0.299, ventZ, 0.026, 0.014, 0.18);
    }
    part(wisp, steam, ventX - side * 0.10, 0.404, ventZ,
      0.11, 0.20, 0.077, 0, side * 0.29);
    part(wisp, steam, ventX + side * 0.12, 0.365, ventZ - side * 0.025,
      0.074, 0.117, 0.060, 0, -side * 0.36);
  }

  // Reproduzierbare, breit gestreute Glutinseln; keine Zeitabhängigkeit.
  let seed = 2166136261;
  for (const char of String(variant)) {
    seed = Math.imul(seed ^ char.codePointAt(0), 16777619) >>> 0;
  }
  const random = () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  };

  for (let i = 0; i < 9; i++) {
    for (const lane of [-1, 1]) {
      const x = (i - 4) * 0.76 + (random() - 0.5) * 0.12;
      const z = lane * (0.37 + (random() - 0.5) * 0.28);
      const length = 0.22 + random() * 0.41;
      const width = 0.14 + random() * 0.22;
      const yaw = (random() - 0.5) * 0.32;
      box(hotPatch, x, 0.179, z, length, 0.004, width, yaw);
      if (random() < 0.42) {
        box(hotFleck, x, 0.182, z, length * 0.37, 0.003, width * 0.35, yaw);
      }
    }
  }

  for (const [geometry, byMaterial] of batches) {
    for (const [mat, matrices] of byMaterial) {
      const mesh = new THREE.InstancedMesh(geometry, mat, matrices.length);
      matrices.forEach((matrix, i) => mesh.setMatrixAt(i, matrix));
      mesh.instanceMatrix.needsUpdate = true;
      mesh.computeBoundingBox();
      mesh.computeBoundingSphere();
      mesh.castShadow = mat === concrete || mat === blackSteel || mat === steel;
      mesh.receiveShadow = mat !== steam;
      group.add(mesh);
    }
  }

  return group;
}
window.GLUTWERK_ASSETS.glowTrench = createGlowTrench;
})();

// ---- pipe-run.js (createPipeRun) ----
(function () {
'use strict';
const THREE = window.THREE;
const SEGMENTS = 12;
const FACET = (2 * Math.PI) / SEGMENTS;
const BOX = new THREE.BoxGeometry(1, 1, 1);
const CYLINDER = new THREE.CylinderGeometry(1, 1, 1, SEGMENTS);
const FLAKE = new THREE.CylinderGeometry(1, 1, 1, 3, 1, true, 0, 3 * FACET);

const material = (color, roughness = 0.72, metalness = 0.35) =>
  new THREE.MeshStandardMaterial({ color, roughness, metalness });

const ink = material('#07141A');
const petrol = material('#1F6A72');
const steel = material('#798892', 0.62, 0.5);
const ivory = material('#F3EFE2');
const teal = material('#5FF5E1');
const coral = material('#FF6A3D');
const ember = material('#FFB36B');
const oxide = material(
  new THREE.Color('#07141A').lerp(new THREE.Color('#FF6A3D'), 0.48),
  0.96,
  0.12,
);

const UP = new THREE.Vector3(0, 1, 0);
const Z = new THREE.Vector3(0, 0, 1);
const ALONG_X = new THREE.Quaternion().setFromAxisAngle(Z, -Math.PI / 2);
const FACET_ROTATIONS = Array.from({ length: SEGMENTS }, (_, i) =>
  ALONG_X.clone().multiply(new THREE.Quaternion().setFromAxisAngle(UP, i * FACET)),
);

function createPipeRun(options = {}) {
  const group = new THREE.Group();
  group.name = 'NULLSPUR · Glutwerk 04 · Rohrbrücke 6 m';

  const batches = new Map();
  const pose = new THREE.Object3D();

  function part(geometry, mat, x, y, z, sx, sy, sz, rotation) {
    const key = `${geometry.id}:${mat.id}`;
    if (!batches.has(key)) batches.set(key, { geometry, mat, matrices: [] });
    pose.position.set(x, y, z);
    pose.scale.set(sx, sy, sz);
    if (rotation) pose.quaternion.copy(rotation);
    else pose.quaternion.identity();
    pose.updateMatrix();
    batches.get(key).matrices.push(pose.matrix.clone());
  }

  function box(mat, x, y, z, sx, sy, sz, yaw = 0) {
    const rotation = yaw ? new THREE.Quaternion().setFromAxisAngle(UP, yaw) : null;
    part(BOX, mat, x, y, z, sx, sy, sz, rotation);
  }

  const tube = (mat, x, y, z, r, length) =>
    part(CYLINDER, mat, x, y, z, r, length, r, ALONG_X);
  const post = (mat, x, y, z, r, height) =>
    part(CYLINDER, mat, x, y, z, r, height, r);

  const pipes = [
    { r: 0.24, z: -0.48, mat: petrol, stripe: coral, wear: [[0.60, 8, 0.30], [4.17, 9, 0.39]] },
    { r: 0.16, z:  0.07, mat: steel,  stripe: teal,  wear: [[1.43, 0, 0.42], [4.63, 9, 0.26]] },
    { r: 0.11, z:  0.49, mat: ink,    stripe: ivory, wear: [[2.20, 0, 0.33], [5.40, 0, 0.23]] },
  ];

  const supports = [1.02, 4.98];
  for (const x of supports) {
    box(ink, x, 0.04, 0, 0.56, 0.08, 0.74);
    box(steel, x, 0.64, 0, 0.12, 1.12, 0.29);
    for (const z of [-0.163, 0.163]) {
      box(steel, x, 0.64, z, 0.28, 1.12, 0.046);
    }
    box(steel, x, 1.155, 0, 0.28, 0.13, 1.65);
    box(oxide, x + 0.061, 0.22, 0.02, 0.006, 0.22, 0.16);
    for (const dx of [-0.19, 0.19]) {
      for (const z of [-0.26, 0.26]) post(steel, x + dx, 0.093, z, 0.032, 0.026);
    }
  }

  for (const { r, z, mat, stripe, wear } of pipes) {
    const y = 1.28 + r; // Gleiche Rohrunterkante für alle drei Durchmesser.
    tube(mat, 3, y, z, r, 6);

    for (const x of supports) {
      box(steel, x, 1.249, z, 0.27, 0.082, 1.55 * r + 0.10);
      tube(steel, x, y, z, r + 0.026, 0.19);
    }

    for (const end of [0, 6]) {
      const inward = end === 0 ? 1 : -1;
      const flangeR = r + 0.073;
      tube(steel, end + inward * 0.12, y, z, flangeR, 0.11);
      tube(ink, end + inward * 0.184, y, z, flangeR - 0.009, 0.018);
      for (let i = 0; i < 6; i++) {
        const a = (i * Math.PI) / 3;
        const boltR = flangeR - 0.027;
        tube(ivory, end + inward * 0.053,
          y + Math.cos(a) * boltR, z + Math.sin(a) * boltR, 0.017, 0.028);
      }
    }

    for (const x of [0.36, 5.64]) {
      tube(stripe, x, y, z, r + 0.007, 0.15);
      tube(ink, x, y, z, r + 0.011, 0.035);
    }

    for (const [x, facet, length] of wear) {
      part(FLAKE, oxide, x, y, z, r + 0.003, length, r + 0.003, FACET_ROTATIONS[facet]);
      part(FLAKE, ember, x + length * 0.23, y, z, r + 0.005, length * 0.24, r + 0.005,
        FACET_ROTATIONS[(facet + 1) % SEGMENTS]);
    }
  }

  // Absperrventil mit waagerechtem Handrad auf der Hauptleitung.
  const vx = 3.22;
  const vy = 1.52;
  const vz = -0.48;
  tube(petrol, vx, vy, vz, 0.295, 0.31);
  for (const dx of [-0.18, 0.18]) tube(steel, vx + dx, vy, vz, 0.312, 0.056);
  post(petrol, vx, 1.81, vz, 0.125, 0.18);
  post(steel, vx, 1.91, vz, 0.103, 0.07);
  post(steel, vx, 2.005, vz, 0.034, 0.16);

  const wheelY = 2.085;
  const wheelR = 0.175;
  post(ember, vx, wheelY, vz, 0.046, 0.049);
  for (let i = 0; i < SEGMENTS; i++) {
    const a = (i + 0.5) * FACET;
    const apothem = wheelR * Math.cos(FACET / 2);
    box(coral, vx + apothem * Math.cos(a), wheelY, vz + apothem * Math.sin(a),
      2 * wheelR * Math.sin(FACET / 2) + 0.004, 0.024, 0.026, -a - Math.PI / 2);
  }
  for (let i = 0; i < 3; i++) {
    const a = (i * 2 * Math.PI) / 3;
    box(coral, vx + (wheelR / 2) * Math.cos(a), wheelY, vz + (wheelR / 2) * Math.sin(a),
      wheelR, 0.022, 0.019, -a);
  }

  for (const { geometry, mat, matrices } of batches.values()) {
    const mesh = new THREE.InstancedMesh(geometry, mat, matrices.length);
    matrices.forEach((matrix, i) => mesh.setMatrixAt(i, matrix));
    mesh.instanceMatrix.needsUpdate = true;
    mesh.computeBoundingSphere();
    mesh.castShadow = mesh.receiveShadow = options.shadows ?? true;
    group.add(mesh);
  }

  return group;
}
window.GLUTWERK_ASSETS.pipeRun = createPipeRun;
})();

// ---- floor-marker.js (createFloorMarker) ----
(function () {
'use strict';
const THREE = window.THREE;
const markerGeometry = new THREE.BoxGeometry(1, 1, 1);
const markerMaterials = {
  ivory: new THREE.MeshStandardMaterial({ color: 0xf3efe2 }),
  coral: new THREE.MeshStandardMaterial({ color: 0xff6a3d }),
  ember: new THREE.MeshStandardMaterial({ color: 0xffb36b }),
};

for (const material of Object.values(markerMaterials)) {
  material.roughness = 0.96;
  material.metalness = 0;
  material.polygonOffset = true;
  material.polygonOffsetFactor = -1;
  material.polygonOffsetUnits = -1;
}

// Ein Strich als Box mit Längsachse entlang der beiden XZ-Endpunkte.
function stroke(x1, z1, x2, z2, width) {
  const dx = x2 - x1;
  const dz = z2 - z1;
  return [(x1 + x2) / 2, (z1 + z2) / 2, width, Math.hypot(dx, dz), Math.atan2(dx, dz)];
}

function createFloorMarker(variant = 'a') {
  const group = new THREE.Group();
  group.name = 'Wegmarkierung';

  const plate = new THREE.Object3D();

  function addPlates(material, plates) {
    const mesh = new THREE.InstancedMesh(markerGeometry, material, plates.length);

    plates.forEach(([x, z, width, length, yaw = 0], index) => {
      plate.position.set(x, 0.005, z);
      plate.rotation.y = yaw;
      plate.scale.set(width, 0.002, length);
      plate.updateMatrix();
      mesh.setMatrixAt(index, plate.matrix);
    });

    mesh.instanceMatrix.needsUpdate = true;
    mesh.computeBoundingSphere();
    group.add(mesh);
  }

  switch (variant) {
    case 'b': {
      // Korallfarbener Rahmen, 0,60 × 1,20 m. Die Platten überlappen nicht.
      addPlates(markerMaterials.coral, [
        [0, -0.5725, 0.6, 0.055],
        [0,  0.5725, 0.6, 0.055],
        [-0.2725, 0, 0.055, 1.09],
        [ 0.2725, 0, 0.055, 1.09],
      ]);

      const stripes = [];
      for (let i = -3; i <= 3; i++) {
        const offset = i * 0.205;
        const x1 = Math.max(-0.22, offset - 0.51);
        const x2 = Math.min( 0.22, offset + 0.51);
        stripes.push(stroke(x1, offset - x1, x2, offset - x2, 0.065));
      }

      addPlates(markerMaterials.ember, stripes);
      break;
    }

    case 'c':
      // Kantenlinie auf z = 0, T-Strich zur Anlaufseite (+Z).
      addPlates(markerMaterials.ivory, [
        [0, 0, 0.6, 0.075],
        [0, 0.175, 0.075, 0.26],
      ]);
      break;

    case 'a':
    default:
      // Segmentierter Richtungspfeil nach −Z, ca. 0,60 × 1,20 m.
      addPlates(markerMaterials.ivory, [
        stroke(0, 0.59, 0, -0.32, 0.10),
        stroke(-0.25, -0.15, -0.05, -0.58, 0.085),
        stroke( 0.25, -0.15,  0.05, -0.58, 0.085),
      ]);
      break;
  }

  return group;
}
window.GLUTWERK_ASSETS.floorMarker = createFloorMarker;
})();

// ---- radar-console.js (createRadarConsole) ----
(function () {
'use strict';
const THREE = window.THREE;
const palette = {
  ink: 0x07141a,
  petrol: 0x1f6a72,
  steel: 0x798892,
  ivory: 0xf3efe2,
  teal: 0x5ff5e1,
  coral: 0xff6a3d,
  ember: 0xffb36b,
};

const boxGeometry = new THREE.BoxGeometry(1, 1, 1);
const cylinderGeometry = new THREE.CylinderGeometry(0.5, 0.5, 1, 16);

const metal = (color) =>
  new THREE.MeshStandardMaterial({ color, metalness: 0.58, roughness: 0.5 });

const plastic = (color) =>
  new THREE.MeshStandardMaterial({ color, roughness: 0.68 });

const emissive = (color, emissiveColor, emissiveIntensity) =>
  new THREE.MeshStandardMaterial({
    color,
    emissive: emissiveColor,
    emissiveIntensity,
    roughness: 0.42,
  });

const mat = {
  ink: plastic(palette.ink),
  petrol: metal(palette.petrol),
  steel: metal(palette.steel),
  ivory: plastic(palette.ivory),
  coral: plastic(palette.coral),
  ember: plastic(palette.ember),
  glass: emissive(palette.ink, palette.teal, 0.16),
  grid: emissive(palette.petrol, palette.teal, 0.35),
  signal: emissive(palette.teal, palette.teal, 1.45),
};

function createRadarConsole(variant = 'a') {
  const tower = variant === 'b';
  const group = new THREE.Group();
  group.name = `NULLSPUR_RadarConsole_${tower ? 'B' : 'A'}`;

  const batches = new Map();
  const dummy = new THREE.Object3D();

  function part(geometry, material, x, y, z, w, h, d, rx = 0, ry = 0, rz = 0) {
    if (!batches.has(geometry)) batches.set(geometry, new Map());
    const byMaterial = batches.get(geometry);
    if (!byMaterial.has(material)) byMaterial.set(material, []);

    dummy.position.set(x, y, z);
    dummy.rotation.set(rx, ry, rz, 'XYZ');
    dummy.scale.set(w, h, d);
    dummy.updateMatrix();
    byMaterial.get(material).push(dummy.matrix.clone());
  }

  const box = (...args) => part(boxGeometry, ...args);
  const disc = (material, x, y, z, diameter, depth) =>
    part(cylinderGeometry, material, x, y, z, diameter, depth, diameter, Math.PI / 2);

  // +Z ist die Bedienseite; die Unterkante des Sockels liegt auf y = 0.
  box(mat.steel, 0, 0.060, 0, 1.40, 0.120, 0.80);
  box(mat.ink, 0, 0.139, -0.025, 1.24, 0.045, 0.64);
  box(mat.ink, 0, 0.061, 0.401, 1.30, 0.092, 0.006);
  for (const side of [-1, 1]) {
    for (let i = 0; i < 5; i++) {
      box(mat.coral, side * (0.402 + i * 0.052), 0.061, 0.407,
        0.019, 0.075, 0.006, 0, 0, -0.52);
    }
  }

  if (tower) {
    box(mat.steel, 0, 0.870, -0.305, 0.94, 1.440, 0.18);
    box(mat.ink, 0, 1.565, -0.305, 0.96, 0.060, 0.19);
    box(mat.petrol, 0, 1.380, -0.211, 0.83, 0.330, 0.018);
    box(mat.petrol, 0, 0.540, -0.120, 0.74, 0.780, 0.23);
    box(mat.steel, -0.310, 1.395, -0.194, 0.16, 0.050, 0.014);
    box(mat.coral, -0.310, 1.468, -0.194, 0.16, 0.022, 0.014);
    for (let i = 0; i < 3; i++) {
      box(i === 0 ? mat.signal : mat.grid, -0.363 + i * 0.050,
        1.320, -0.184, 0.024, 0.015, 0.010);
    }
  } else {
    box(mat.petrol, 0, 0.516, -0.070, 0.86, 0.744, 0.48);
    for (const x of [-0.435, 0.435]) {
      box(mat.steel, x, 0.518, -0.078, 0.036, 0.730, 0.43);
    }
    box(mat.steel, 0.465, 1.257, -0.243, 0.080, 0.230, 0.086);
    box(mat.petrol, 0.322, 1.344, -0.243, 0.360, 0.066, 0.075);
    box(mat.steel, 0.175, 1.396, -0.234, 0.096, 0.132, 0.110);
  }

  const doorZ = tower ? 0.002 : 0.177;
  box(mat.ink, -0.042, 0.500, doorZ, 0.56, 0.51, 0.025);
  box(mat.steel, -0.220, 0.674, doorZ + 0.018, 0.090, 0.032, 0.018);
  box(mat.ember, -0.092, 0.674, doorZ + 0.017, 0.104, 0.026, 0.012);
  for (let i = 0; i < 6; i++) {
    box(mat.steel, -0.237 + i * 0.073, 0.360, doorZ + 0.017,
      0.048, 0.075, 0.013);
  }

  // Kabelkanal mit sichtbaren Haltebügeln und abgewinkeltem Auslass.
  const ductX = tower ? 0.478 : 0.446;
  const ductZ = tower ? -0.122 : 0.106;
  box(mat.ink, ductX, 0.547, ductZ, 0.088, 0.704, 0.085);
  box(mat.ink, ductX, 0.854, ductZ - 0.044, 0.088, 0.090, 0.173);
  for (const y of [0.253, 0.475, 0.697, 0.798]) {
    box(mat.steel, ductX, y, ductZ, 0.107, 0.027, 0.101);
  }

  box(mat.ink, 0, 0.890, -0.027, 1.07, 0.190, 0.49);

  // Alle Einbauten folgen der Schräge des Pults.
  const tilt = 0.28;
  const c = Math.cos(tilt);
  const s = Math.sin(tilt);
  function deck(material, x, y, z, w, h, d, pitch = 0, yaw = 0) {
    box(material, x, 1.020 + c * y - s * z, 0.015 + s * y + c * z,
      w, h, d, tilt + pitch, yaw);
  }

  deck(mat.petrol, 0, 0, 0, 1.30, 0.240, 0.620);
  for (const x of [-0.610, 0.610]) {
    deck(mat.steel, x, 0.128, 0, 0.047, 0.024, 0.591);
  }
  deck(mat.steel, 0, 0.127, 0.286, 1.145, 0.020, 0.040);

  // Cyan-Display mit Raster, Messkurve und Statusbalken.
  deck(mat.ink, -0.177, 0.135, -0.098, 0.711, 0.038, 0.285);
  deck(mat.glass, -0.177, 0.154, -0.098, 0.638, 0.012, 0.223);
  for (let i = 0; i < 6; i++) {
    deck(mat.grid, -0.451 + i * 0.082, 0.162, -0.099, 0.004, 0.004, 0.151);
  }
  for (const z of [-0.174, -0.123, -0.074, -0.024]) {
    deck(mat.grid, -0.247, 0.162, z, 0.411, 0.004, 0.004);
  }

  const trace = [
    [-0.450, -0.077], [-0.391, -0.077], [-0.345, -0.114],
    [-0.290, -0.068], [-0.242, -0.145], [-0.193, -0.113],
    [-0.138, -0.159], [-0.084, -0.108], [-0.043, -0.108],
  ];
  for (let i = 1; i < trace.length; i++) {
    const [x0, z0] = trace[i - 1];
    const [x1, z1] = trace[i];
    const dx = x1 - x0;
    const dz = z1 - z0;
    deck(mat.signal, (x0 + x1) / 2, 0.167, (z0 + z1) / 2,
      Math.hypot(dx, dz) + 0.004, 0.005, 0.008, 0, -Math.atan2(dz, dx));
  }
  for (let i = 0; i < 3; i++) {
    deck(i === 0 ? mat.signal : mat.grid, 0.059, 0.163, -0.147 + i * 0.048,
      0.088 - i * 0.017, 0.004, 0.013);
  }

  deck(mat.ink, -0.182, 0.132, 0.166, 0.710, 0.027, 0.137);
  for (let i = 0; i < 7; i++) {
    const x = -0.466 + i * 0.095;
    deck(i === 6 ? mat.coral : mat.ivory, x, 0.155, 0.170,
      0.065, 0.030, 0.064);
    if (i === 1 || i === 4) {
      deck(mat.signal, x, 0.173, 0.170, 0.033, 0.006, 0.012);
    }
  }

  deck(mat.ink, 0.395, 0.131, -0.060, 0.284, 0.031, 0.341);
  for (const x of [0.322, 0.468]) {
    deck(mat.steel, x, 0.153, -0.063, 0.073, 0.022, 0.064);
    deck(mat.steel, x, 0.184, -0.055, 0.022, 0.066, 0.026, 0.32);
    deck(mat.ivory, x, 0.215, -0.044, 0.034, 0.025, 0.040, 0.32);
    deck(mat.signal, x, 0.151, -0.159, 0.040, 0.012, 0.016);
  }
  deck(mat.ember, 0.395, 0.151, 0.071, 0.201, 0.014, 0.022);

  // Rundschirm: am Ausleger (A) oder direkt in der Turmfront (B).
  const rx = tower ? 0.184 : 0.175;
  const ry = tower ? 1.397 : 1.408;
  const rz = tower ? -0.192 : -0.173;
  disc(mat.steel, rx, ry, rz, 0.362, 0.088);
  disc(mat.ink, rx, ry, rz + 0.045, 0.327, 0.018);
  disc(mat.glass, rx, ry, rz + 0.054, 0.297, 0.010);

  for (const radius of [0.071, 0.121]) {
    for (let i = 0; i < 16; i++) {
      const a = (i + 0.5) * Math.PI / 8;
      box(mat.grid, rx + Math.cos(a) * radius, ry + Math.sin(a) * radius,
        rz + 0.061, 2 * radius * Math.tan(Math.PI / 16) * 0.86,
        0.004, 0.004, 0, 0, a + Math.PI / 2);
    }
  }

  box(mat.grid, rx, ry, rz + 0.062, 0.260, 0.003, 0.004);
  box(mat.grid, rx, ry, rz + 0.062, 0.003, 0.260, 0.004);
  const sweep = 0.89;
  const reach = 0.133;
  box(mat.signal, rx + Math.cos(sweep) * reach / 2,
    ry + Math.sin(sweep) * reach / 2, rz + 0.065,
    reach, 0.006, 0.004, 0, 0, sweep);
  disc(mat.signal, rx - 0.063, ry + 0.043, rz + 0.065, 0.014, 0.005);
  disc(mat.signal, rx + 0.080, ry - 0.035, rz + 0.065, 0.010, 0.005);

  for (const [geometry, byMaterial] of batches) {
    for (const [material, matrices] of byMaterial) {
      const mesh = new THREE.InstancedMesh(geometry, material, matrices.length);
      for (let i = 0; i < matrices.length; i++) mesh.setMatrixAt(i, matrices[i]);
      mesh.instanceMatrix.needsUpdate = true;
      const lit = material === mat.signal || material === mat.grid || material === mat.glass;
      mesh.castShadow = !lit;
      mesh.receiveShadow = !lit;
      mesh.computeBoundingBox();
      mesh.computeBoundingSphere();
      group.add(mesh);
    }
  }

  return group;
}
window.GLUTWERK_ASSETS.radarConsole = createRadarConsole;
})();

// ---- laser-emitter.js (createLaserEmitter) ----
(function () {
'use strict';
const THREE = window.THREE;
const box = new THREE.BoxGeometry(1, 1, 1);
const cylinder = new THREE.CylinderGeometry(0.5, 0.5, 1, 12, 1);

// Achtseitiger Querschnitt mit vier breiten Flächen und vier schmalen Fasen.
const bevel = new THREE.CylinderGeometry(1, 1, 1, 8, 1, false, Math.PI / 8)
  .toNonIndexed();
const positions = bevel.getAttribute('position');
const chamfer = (v) =>
  Math.abs(v) < 1e-6 ? 0 : Math.sign(v) * (Math.abs(v) > 0.65 ? 0.5 : 0.40);

for (let i = 0; i < positions.count; i++) {
  positions.setX(i, chamfer(positions.getX(i)));
  positions.setZ(i, chamfer(positions.getZ(i)));
}
positions.needsUpdate = true;
bevel.computeVertexNormals();

const metal = (color, roughness, metalness) =>
  new THREE.MeshStandardMaterial({ color, roughness, metalness });

const lamp = (color, emissiveIntensity) =>
  new THREE.MeshStandardMaterial({
    color, emissive: color, emissiveIntensity, roughness: 0.3,
  });

const ink = metal(0x07141a, 0.55, 0.65);
const petrol = metal(0x1f6a72, 0.52, 0.48);
const steel = metal(0x798892, 0.39, 0.72);
const coral = metal(0xff6a3d, 0.57, 0.12);
const ivoryLight = lamp(0xf3efe2, 1.4);
const tealLight = lamp(0x5ff5e1, 1.8);
const emberLens = lamp(0xffb36b, 2.4);

function createLaserEmitter(variant = 'a') {
  const receiver = variant === 'b';
  const group = new THREE.Group();
  group.name = receiver ? 'Lasermodul – Empfänger' : 'Lasermodul – Sender';

  const batches = new Map();

  function part(geometry, material, x, y, z, sx, sy, sz, rx = 0, rz = 0) {
    const key = `${geometry.id}:${material.id}`;
    if (!batches.has(key)) batches.set(key, { geometry, material, parts: [] });
    batches.get(key).parts.push([x, y, z, sx, sy, sz, rx, rz]);
  }

  const block = (m, ...args) => part(box, m, ...args);
  const shell = (m, ...args) => part(bevel, m, ...args);
  const faceDisc = (m, x, y, z, diameter, depth) =>
    part(cylinder, m, x, y, z, diameter, depth, diameter, Math.PI / 2);

  // Sockel, gefastes Gehäuse und obere Abschlusskappe.
  shell(ink,    0, 0.044, 0, 0.350, 0.088, 0.350);
  shell(steel,  0, 0.091, 0, 0.326, 0.022, 0.326);
  shell(petrol, 0, 0.127, 0, 0.306, 0.070, 0.306);
  shell(ink,    0, 1.190, 0, 0.272, 2.120, 0.272);
  shell(petrol, 0, 2.235, 0, 0.292, 0.090, 0.292);
  shell(ink,    0, 2.311, 0, 0.292, 0.108, 0.292);
  shell(steel,  0, 2.376, 0, 0.318, 0.048, 0.318);

  // Seitliche Kühlblöcke mit einzeln abgesetzten Rippen.
  for (const side of [-1, 1]) {
    block(petrol, side * 0.137, 1.284, 0, 0.026, 0.330, 0.204);
    for (let i = 0; i < 6; i++) {
      block(steel, side * 0.151, 1.159 + i * 0.050, 0, 0.036, 0.016, 0.182);
    }
  }

  // Versenktes weißes Warnfenster unter dem überstehenden Deckel.
  block(steel,      0, 2.315, 0.148, 0.194, 0.054, 0.018);
  block(ivoryLight, 0, 2.315, 0.158, 0.148, 0.020, 0.010);

  // Frontblende und optische Achse auf der lokalen +Z-Seite.
  const axisY = 1.600;
  shell(petrol, 0, axisY, 0, 0.306, 0.224, 0.294);
  block(ink, 0, axisY, 0.149, 0.214, 0.170, 0.016);
  faceDisc(steel, 0, axisY, 0.159, 0.130, 0.022);
  faceDisc(ink,   0, axisY, 0.168, 0.102, 0.010);
  faceDisc(receiver ? tealLight : emberLens,
    0, axisY, 0.173, receiver ? 0.022 : 0.072, 0.004);

  for (const x of [-0.082, 0.082]) {
    faceDisc(steel, x, axisY - 0.057, 0.158, 0.014, 0.006);
    faceDisc(steel, x, axisY + 0.057, 0.158, 0.014, 0.006);
  }

  // Korallfarbenes Warndreieck auf der unteren Serviceblende.
  block(petrol, 0, 0.853, 0.137, 0.196, 0.422, 0.018);
  const triangle = [[-0.064, 0.885], [0.064, 0.885], [0, 0.996]];
  for (let i = 0; i < triangle.length; i++) {
    const [ax, ay] = triangle[i];
    const [bx, by] = triangle[(i + 1) % triangle.length];
    block(coral, (ax + bx) / 2, (ay + by) / 2, 0.148,
      Math.hypot(bx - ax, by - ay) + 0.003, 0.010, 0.005,
      0, Math.atan2(by - ay, bx - ax));
  }
  block(coral, 0, 0.928, 0.148, 0.010, 0.035, 0.005);
  block(coral, 0, 0.901, 0.148, 0.010, 0.009, 0.005);

  const transform = new THREE.Object3D();
  for (const { geometry, material, parts } of batches.values()) {
    const mesh = new THREE.InstancedMesh(geometry, material, parts.length);
    parts.forEach(([x, y, z, sx, sy, sz, rx, rz], i) => {
      transform.position.set(x, y, z);
      transform.rotation.set(rx, 0, rz);
      transform.scale.set(sx, sy, sz);
      transform.updateMatrix();
      mesh.setMatrixAt(i, transform.matrix);
    });
    mesh.instanceMatrix.needsUpdate = true;
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    group.add(mesh);
  }

  // Andockpunkt für den späteren Strahl; lokale Strahlrichtung ist +Z.
  const laserPort = new THREE.Object3D();
  laserPort.name = 'laserPort';
  laserPort.position.set(0, axisY, 0.175);
  group.add(laserPort);

  return group;
}
window.GLUTWERK_ASSETS.laserEmitter = createLaserEmitter;
})();

// ---- container.js (createContainer) ----
(function () {
'use strict';
const THREE = window.THREE;
const boxGeometry = new THREE.BoxGeometry(1, 1, 1);
const rodGeometry = new THREE.CylinderGeometry(1, 1, 1, 8, 1);

const profile = new THREE.Shape();
profile.moveTo(-0.5, 0);
profile.lineTo(0.5, 0);
profile.lineTo(0.31, 1);
profile.lineTo(-0.31, 1);
profile.closePath();

const ribGeometry = new THREE.ExtrudeGeometry(profile, {
  depth: 1,
  steps: 1,
  curveSegments: 1,
  bevelEnabled: false
});
ribGeometry.rotateX(Math.PI / 2);
ribGeometry.translate(0, 0.5, 0);

const finish = (color, roughness, metalness) =>
  new THREE.MeshStandardMaterial({ color, roughness, metalness });

const ink = finish(0x121c22, 0.86, 0.18);
const petrol = finish(0x21464c, 0.76, 0.32);
const petrolRib = finish(0x2c555b, 0.72, 0.34);
const steel = finish(0x47565d, 0.65, 0.52);
const steelRib = finish(0x57676e, 0.72, 0.38);
const hardware = finish(0x7d898c, 0.51, 0.62);
const coral = finish(0xe17868, 0.78, 0.14);

function createContainer(variant = 'a') {
  // X = 6,10 m (Türen bei +X), Y = 2,60 m, Z = 2,40 m.
  const group = new THREE.Group();
  const isSteel = variant === 'b';
  group.name = `Frachtcontainer_${isSteel ? 'b' : 'a'}`;

  const panel = isSteel ? steel : petrol;
  const rib = isSteel ? steelRib : petrolRib;
  const batches = new Map();
  const pose = new THREE.Object3D();

  function add(geometry, material, w, h, d, x, y, z, yaw = 0, tilt = 0) {
    const key = `${geometry.id}:${material.id}`;
    if (!batches.has(key)) batches.set(key, { geometry, material, matrices: [] });
    pose.position.set(x, y, z);
    pose.rotation.set(tilt, yaw, 0);
    pose.scale.set(w, h, d);
    pose.updateMatrix();
    batches.get(key).matrices.push(pose.matrix.clone());
  }

  const box = (material, w, h, d, x, y, z, tilt = 0) =>
    add(boxGeometry, material, w, h, d, x, y, z, 0, tilt);

  box(panel, 5.76, 2.20, 2.24, 0, 1.30, 0);
  box(ink, 5.78, 0.14, 2.27, 0, 0.095, 0);
  box(panel, 5.78, 0.068, 2.27, 0, 2.408, 0);

  // Längsträger, trapezförmige Blechprofile und Dachfalze.
  for (const side of [-1, 1]) {
    box(ink, 5.68, 0.21, 0.13, 0, 0.105, side * 1.135);
    box(steel, 5.68, 0.13, 0.13, 0, 2.495, side * 1.135);

    for (let i = 0; i < 22; i++) {
      add(ribGeometry, rib, 0.20, 2.25, 0.064,
        (i - 10.5) * 0.25, 1.315, side * 1.117, side < 0 ? Math.PI : 0);
    }

    for (const x of [-2.62, 2.62]) {
      for (let i = 0; i < 3; i++) {
        box(coral, 0.040, 0.090, 0.010,
          x + (i - 1) * 0.073, 0.12, side * 1.194);
      }
    }
  }

  for (let i = 0; i < 11; i++) {
    box(rib, 0.065, 0.026, 2.08, (i - 5) * 0.49, 2.449, 0);
  }

  for (let i = 0; i < 8; i++) {
    add(ribGeometry, rib, 0.18, 2.20, 0.065,
      -2.877, 1.32, (i - 3.5) * 0.245, -Math.PI / 2);
  }

  // Stirnrahmen und obere Eckbeschläge mit vertieften Taschen.
  for (const end of [-1, 1]) {
    const x = end * 2.925;
    box(ink, 0.15, 0.21, 2.04, end * 2.975, 0.105, 0);
    box(steel, 0.15, 0.14, 2.04, end * 2.975, 2.48, 0);

    for (const side of [-1, 1]) {
      const z = side * 1.09;
      box(steel, 0.19, 2.22, 0.19, x, 1.31, side * 1.105);
      box(steel, 0.25, 0.22, 0.22, x, 0.11, z);
      box(hardware, 0.25, 0.165, 0.22, x, 2.4825, z);
      box(ink, 0.10, 0.004, 0.08, x, 2.566, z);

      for (const offset of [-1, 1]) {
        box(hardware, 0.075, 0.035, 0.22, x + offset * 0.0875, 2.5825, z);
        box(hardware, 0.10, 0.035, 0.07, x, 2.5825, z + offset * 0.075);
      }
    }
  }

  // Zwei Türflügel mit Scharnieren, je zwei Stangen und Griffen.
  box(ink, 0.055, 2.214, 2.06, 2.90, 1.303, 0);

  for (const side of [-1, 1]) {
    const z = side * 0.501;
    box(panel, 0.052, 2.11, 0.964, 2.934, 1.31, z);

    for (const y of [0.31, 2.31]) {
      box(rib, 0.028, 0.096, 0.93, 2.965, y, z);
    }

    for (const y of [0.47, 1.32, 2.16]) {
      box(steel, 0.085, 0.085, 0.16, 2.974, y, side * 0.993);
      add(rodGeometry, hardware, 0.025, 0.117, 0.025, 2.998, y, side * 1.018);
    }

    for (const offset of [-0.25, 0.25]) {
      const rodZ = z + offset;
      add(rodGeometry, hardware, 0.017, 2.05, 0.017, 2.999, 1.31, rodZ);

      for (const y of [0.29, 0.66, 1.94, 2.33]) {
        box(steel, 0.061, 0.057, 0.074, 2.990, y, rodZ);
      }

      box(ink, 0.049, 0.066, 0.076, 2.977, 1.07, rodZ - side * 0.131);
      box(hardware, 0.035, 0.034, 0.156, 3.013,
        1.07, rodZ - side * 0.065, side * 0.10);
    }
  }

  // Kleine Typenplakette, ohne Textur- oder Font-Abhängigkeit.
  box(ink, 0.014, 0.205, 0.31, 2.966, 1.74, 0.50);
  box(coral, 0.004, 0.030, 0.255, 2.975, 1.797, 0.50);
  box(hardware, 0.004, 0.013, 0.195, 2.975, 1.738, 0.53);
  box(hardware, 0.004, 0.013, 0.128, 2.975, 1.704, 0.56);

  for (const { geometry, material, matrices } of batches.values()) {
    const mesh = new THREE.InstancedMesh(geometry, material, matrices.length);
    matrices.forEach((matrix, i) => mesh.setMatrixAt(i, matrix));
    mesh.instanceMatrix.needsUpdate = true;
    mesh.computeBoundingBox();
    mesh.computeBoundingSphere();
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    group.add(mesh);
  }

  return group;
}
window.GLUTWERK_ASSETS.container = createContainer;
})();

// ---- tank.js (createTank) ----
(function () {
'use strict';
const THREE = window.THREE;
const SIDES = 20;
const TAU = 2 * Math.PI;
const FACET = Math.cos(Math.PI / SIDES);

const tankGeo = {
  box: new THREE.BoxGeometry(1, 1, 1),
  drum: new THREE.CylinderGeometry(1, 1, 1, SIDES),
  round: new THREE.CylinderGeometry(1, 1, 1, 8),
  hopper: new THREE.CylinderGeometry(1, 0.27, 1, SIDES),
  roof: new THREE.CylinderGeometry(0.78, 1, 1, SIDES),
  crown: new THREE.CylinderGeometry(0.30, 1, 1, SIDES),
};

const metal = (color, metalness, roughness) =>
  new THREE.MeshStandardMaterial({ color, metalness, roughness });

const tankMat = {
  ink: metal(0x07141A, 0.40, 0.74),
  petrol: metal(0x1F6A72, 0.48, 0.58),
  steel: metal(0x798892, 0.65, 0.49),
  ivory: metal(0xF3EFE2, 0.30, 0.65),
  coral: metal(0xFF6A3D, 0.18, 0.65),
  ember: metal(0xFFB36B, 0.22, 0.58),
  status: new THREE.MeshStandardMaterial({
    color: 0x5FF5E1,
    emissive: 0x5FF5E1,
    emissiveIntensity: 1.3,
    roughness: 0.34,
  }),
};

function createTank(variant = 'a') {
  const g = new THREE.Group();
  const b = variant === 'b';
  g.name = `Glutwerk 04 | Regolith-Tank ${b ? 'B' : 'A'}`;

  const m = tankMat;
  const shell = b ? m.steel : m.petrol;
  const rings = b ? m.petrol : m.steel;
  const batches = new Map();
  const dummy = new THREE.Object3D();

  function add(geo, mat, x, y, z, sx, sy, sz, rx = 0, ry = 0, rz = 0) {
    const key = `${geo.id}:${mat.id}`;
    if (!batches.has(key)) batches.set(key, { geo, mat, matrices: [] });
    dummy.position.set(x, y, z);
    dummy.rotation.set(rx, ry, rz, 'YXZ');
    dummy.scale.set(sx, sy, sz);
    dummy.updateMatrix();
    batches.get(key).matrices.push(dummy.matrix.clone());
  }

  const box = (mat, ...args) => add(tankGeo.box, mat, ...args);

  function cylinder(geo, mat, radius, y, height, x = 0, z = 0, rx = 0) {
    add(geo, mat, x, y, z, radius, height, radius, rx);
  }

  const drum = (mat, r, y, h) => cylinder(tankGeo.drum, mat, r, y, h);
  const round = (mat, ...args) => cylinder(tankGeo.round, mat, ...args);

  // Lokaler Rahmen: u tangential, r radial, y nach oben.
  function radialBox(mat, angle, u, y, r, w, h, d, tilt = 0) {
    const s = Math.sin(angle);
    const c = Math.cos(angle);
    box(mat, r * s + u * c, y, r * c - u * s, w, h, d, 0, angle, tilt);
  }

  // Mantel, Trichter und zweistufiges Dach.
  drum(shell, 2.47, 5.20, 5.10);
  cylinder(tankGeo.hopper, shell, 2.47, 1.875, 1.55);
  cylinder(tankGeo.roof, shell, 2.47, 8.02, 0.54);
  cylinder(tankGeo.crown, rings, 2.47 * 0.78, 8.48, 0.38);
  round(m.ink, 0.31, 8.76, 0.20);
  round(m.steel, 0.39, 8.93, 0.14);

  // Umlaufende Verstärkungsringe mit dunkler Trennfuge.
  for (const [y, h] of [[2.66, 0.22], [4.18, 0.14], [6.35, 0.14], [7.76, 0.20]]) {
    drum(m.ink, 2.50, y - h * 0.53, h * 0.36);
    drum(rings, 2.54, y, h);
  }

  // Segmentiertes Ringfundament und sechs Stützen mit Kopfplatten.
  for (let i = 0; i < 24; i++) {
    radialBox(m.ink, i * TAU / 24, 0, 0.12, 2.02, 0.51, 0.24, 0.72);
  }
  for (let i = 0; i < 6; i++) {
    const a = (i + 0.5) * TAU / 6;
    radialBox(m.steel, a, 0, 0.30, 2.02, 0.56, 0.12, 0.65);
    radialBox(rings, a, 0, 1.49, 2.02, 0.28, 2.30, 0.34);
    radialBox(m.ink, a, 0, 0.61, 2.02, 0.35, 0.50, 0.41);
    radialBox(m.steel, a, 0, 2.56, 1.98, 0.43, 0.19, 0.91);
    for (const u of [-0.20, 0.20]) {
      for (const r of [1.80, 2.24]) {
        round(m.ink, 0.045, 0.385, 0.05,
          r * Math.sin(a) + u * Math.cos(a),
          r * Math.cos(a) - u * Math.sin(a));
      }
    }
  }

  // Bodenabgang mit Absperrgehäuse und nach vorn gerichtetem Flansch.
  round(m.steel, 0.72, 1.12, 0.14);
  round(m.ink, 0.31, 0.89, 0.43);
  box(m.petrol, 0, 0.69, 0, 0.63, 0.58, 0.62);
  round(m.steel, 0.22, 0.69, 0.99, 0, 0.73, Math.PI / 2);
  round(m.ink, 0.27, 0.69, 0.12, 0, 0.88, Math.PI / 2);
  round(m.steel, 0.34, 0.69, 0.15, 0, 1.24, Math.PI / 2);
  round(m.ink, 0.23, 0.69, 0.04, 0, 1.32, Math.PI / 2);
  for (let i = 0; i < 6; i++) {
    const a = i * TAU / 6;
    round(m.ember, 0.029, 0.69 + 0.28 * Math.cos(a), 0.04,
      0.28 * Math.sin(a), 1.33, Math.PI / 2);
  }

  // Korallfarbene Schrägstreifen, bündig auf den Mantelfacetten.
  drum(m.ink, 2.50, 3.11, 0.40);
  for (let i = 0; i < SIDES; i++) {
    const a = (i + 0.5) * TAU / SIDES;
    for (const u of [-0.17, 0.17]) {
      radialBox(m.coral, a, u, 3.11, 2.50 * FACET + 0.007,
        0.13, 0.33, 0.02, -0.43);
    }
  }

  // Leiter, Wandhalter und oberer Übertritt.
  const ladderZ = 2.68;
  for (const x of [-0.25, 0.25]) {
    box(m.steel, x, 4.42, ladderZ, 0.07, 7.94, 0.08);
    box(m.steel, x, 8.36, 2.43, 0.07, 0.08, 0.57);
    for (const y of [2.67, 4.18, 6.35, 7.76]) {
      box(m.ink, x, y, 2.56, 0.11, 0.12, 0.26);
    }
  }
  for (let i = 0; i < 23; i++) {
    box(i < 2 ? m.ember : m.steel, 0, 0.56 + i * 0.34, ladderZ,
      0.49, 0.055, 0.065);
  }
  box(m.steel, 0, 7.91, 2.52, 0.64, 0.09, 0.38);

  // Typenschild und Statusleuchte neben der Leiter.
  const panel = TAU / SIDES * 1.5;
  const face = 2.47 * FACET;
  radialBox(m.ink, panel, 0, 5.11, face + 0.026, 0.52, 0.38, 0.08);
  radialBox(m.ivory, panel, 0, 5.11, face + 0.069, 0.46, 0.32, 0.016);
  radialBox(m.ink, panel, -0.09, 5.15, face + 0.080, 0.19, 0.047, 0.008);
  radialBox(m.ink, panel, -0.13, 5.07, face + 0.080, 0.11, 0.033, 0.008);
  radialBox(m.coral, panel, 0.14, 5.11, face + 0.080, 0.075, 0.14, 0.008);

  radialBox(m.ink, panel, 0, 5.68, face + 0.094, 0.28, 0.19, 0.23);
  radialBox(m.status, panel, 0, 5.68, face + 0.217, 0.19, 0.075, 0.04);

  for (const { geo, mat, matrices } of batches.values()) {
    const mesh = new THREE.InstancedMesh(geo, mat, matrices.length);
    matrices.forEach((matrix, i) => mesh.setMatrixAt(i, matrix));
    mesh.instanceMatrix.needsUpdate = true;
    mesh.computeBoundingSphere();
    mesh.castShadow = mat !== m.status;
    mesh.receiveShadow = true;
    g.add(mesh);
  }

  return g;
}
window.GLUTWERK_ASSETS.tank = createTank;
})();

// ---- smokestack.js (createSmokestack) ----
(function () {
'use strict';
const THREE = window.THREE;
function createSmokestack(variant = 'a') {
  const group = new THREE.Group();
  group.name = 'Glutwerk 04 – Abgaskamin';

  const sides = 12;
  const steel = new THREE.MeshStandardMaterial({
    color: '#798892', metalness: 0.65, roughness: 0.52,
  });
  const concrete = new THREE.MeshStandardMaterial({
    color: '#798892', roughness: 0.96,
  });
  const petrol = new THREE.MeshStandardMaterial({
    color: '#1F6A72', metalness: 0.45, roughness: 0.64,
  });
  const ink = new THREE.MeshStandardMaterial({
    color: '#07141A', metalness: 0.35, roughness: 0.8, side: THREE.DoubleSide,
  });
  const coral = new THREE.MeshStandardMaterial({
    color: '#FF6A3D', roughness: 0.64,
  });
  const ember = new THREE.MeshStandardMaterial({
    color: '#FFB36B', emissive: '#FF6A3D', emissiveIntensity: 0.7,
  });
  const steam = new THREE.MeshStandardMaterial({
    color: '#F3EFE2', transparent: true, opacity: 0.24,
    depthWrite: false, roughness: 1,
  });

  const box = new THREE.BoxGeometry(1, 1, 1);
  const cylinder = new THREE.CylinderGeometry(1, 1, 1, sides);
  const batches = new Map();
  const pose = new THREE.Object3D();
  const up = new THREE.Vector3(0, 1, 0);
  const delta = new THREE.Vector3();
  const rotation = new THREE.Quaternion();
  const pipeRotation = new THREE.Quaternion().setFromAxisAngle(
    new THREE.Vector3(0, 0, 1), -Math.PI / 2,
  );

  function part(geometry, material, x, y, z, sx, sy, sz, orientation) {
    let byMaterial = batches.get(geometry);
    if (!byMaterial) batches.set(geometry, byMaterial = new Map());
    let matrices = byMaterial.get(material);
    if (!matrices) byMaterial.set(material, matrices = []);

    pose.position.set(x, y, z);
    pose.scale.set(sx, sy, sz);
    if (orientation) pose.quaternion.copy(orientation);
    else pose.quaternion.identity();
    pose.updateMatrix();
    matrices.push(pose.matrix.clone());
  }

  function ring(material, y, radius, height) {
    part(cylinder, material, 0, y, 0, radius, height, radius);
  }

  function beam(material, a, b, width) {
    delta.subVectors(b, a);
    const length = delta.length();
    rotation.setFromUnitVectors(up, delta.multiplyScalar(1 / length));
    part(box, material, (a.x + b.x) / 2, (a.y + b.y) / 2, (a.z + b.z) / 2,
      width, length, width, rotation);
  }

  function shell(material, bottom, top, rBottom, rTop) {
    const mesh = new THREE.Mesh(
      new THREE.CylinderGeometry(rTop, rBottom, top - bottom, sides, 1, true),
      material,
    );
    mesh.position.y = (bottom + top) / 2;
    mesh.castShadow = mesh.receiveShadow = true;
    group.add(mesh);
  }

  const shaftBottom = 1.18;
  const shaftTop = 13.66;
  const radiusAt = (y) => THREE.MathUtils.lerp(
    1.36, 0.90, (y - shaftBottom) / (shaftTop - shaftBottom),
  );

  ring(concrete, 0.59, 1.46, 1.18);
  ring(ink, 0.10, 1.50, 0.20);
  ring(steel, 0.47, 1.50, 0.12);
  ring(steel, 1.13, 1.49, 0.16);

  for (const [lo, hi, material] of [
    [shaftBottom, 6.64, steel],
    [6.64, 6.88, coral],
    [6.88, 7.01, steel],
    [7.01, 7.25, coral],
    [7.25, 13.25, steel],
    [13.25, 13.50, coral],
    [13.50, shaftTop, steel],
  ]) {
    shell(material, lo, hi, radiusAt(lo), radiusAt(hi));
  }
  for (const y of [1.47, 2.80, 5.15, 10.45, 12.65]) {
    ring(petrol, y, radiusAt(y) + 0.065, 0.10);
  }

  // Wartungsbühne: umlaufender Boden, zwei Geländerholme und sechs Streben.
  const deckY = 8.0;
  const railRadius = 1.72;
  const railPoint = (i, y, r = railRadius) => {
    const angle = i * Math.PI * 2 / sides;
    return new THREE.Vector3(Math.sin(angle) * r, y, Math.cos(angle) * r);
  };
  ring(ink, deckY - 0.09, 1.82, 0.18);
  ring(petrol, deckY - 0.025, 1.83, 0.05);
  for (let i = 0; i < sides; i++) {
    const p = railPoint(i, deckY);
    part(box, steel, p.x, deckY + 0.49, p.z, 0.065, 0.98, 0.065);
    for (const height of [0.44, 0.96]) {
      beam(height > 0.5 ? petrol : steel,
        railPoint(i, deckY + height), railPoint(i + 1, deckY + height), 0.055);
    }
    if (i % 2 === 0) {
      beam(steel, railPoint(i, deckY - 0.64, radiusAt(deckY - 0.64) - 0.04),
        railPoint(i, deckY - 0.13, railRadius - 0.04), 0.095);
    }
  }

  // Seitlicher Rohrstutzen mit Flansch und zurückgesetzter dunkler Stirn.
  part(cylinder, petrol, 1.67, 0.76, 0, 0.28, 0.90, 0.28, pipeRotation);
  part(cylinder, steel, 2.09, 0.76, 0, 0.36, 0.13, 0.36, pipeRotation);
  part(cylinder, ink, 2.154, 0.76, 0, 0.235, 0.008, 0.235, pipeRotation);
  for (let i = 0; i < 6; i++) {
    const a = i * Math.PI / 3;
    part(cylinder, ink, 2.17, 0.76 + Math.cos(a) * 0.30, Math.sin(a) * 0.30,
      0.027, 0.025, 0.027, pipeRotation);
  }

  if (variant === 'b') {
    part(box, ink, 0, 0.86, 1.47, 0.73, 0.72, 0.18);
    part(box, petrol, 0, 0.86, 1.575, 0.60, 0.58, 0.065);
    part(box, steel, 0, 1.245, 1.55, 0.89, 0.10, 0.42);
    part(box, coral, 0, 1.245, 1.765, 0.89, 0.075, 0.022);
    part(box, steel, 0.18, 0.86, 1.64, 0.052, 0.20, 0.07);
    for (const y of [0.68, 1.04]) {
      part(cylinder, steel, -0.266, y, 1.625, 0.035, 0.12, 0.035);
    }
  }

  // Offene Mündung mit tieferliegendem Boden und statischen Glutpunkten.
  shell(ink, shaftTop, 13.75, 0.90, 0.95);
  shell(ink, 13.75, 13.94, 0.95, 0.95);
  shell(ink, 13.94, 14.00, 0.95, 0.77);
  shell(ink, 13.49, 14.00, 0.77, 0.77);
  ring(ink, 13.49, 0.78, 0.08);
  for (const [x, y, z, size] of [
    [-0.34, 13.70, 0.22, 0.055],
    [0.27, 13.82, -0.14, 0.042],
    [0.39, 13.64, 0.29, 0.032],
    [-0.07, 13.60, -0.35, 0.038],
  ]) {
    part(box, ember, x, y, z, size, size * 0.65, size);
  }

  const puff = new THREE.CylinderGeometry(0.52, 1, 1, 6);
  for (const [x, y, z, radius, height, tilt] of [
    [-0.16, 13.99, -0.07, 0.18, 0.31, 0.25],
    [-0.29, 14.26, -0.09, 0.14, 0.22, 0.49],
  ]) {
    const mesh = new THREE.Mesh(puff, steam);
    mesh.position.set(x, y, z);
    mesh.scale.set(radius, height, radius);
    mesh.rotation.z = tilt;
    group.add(mesh);
  }

  for (const [geometry, byMaterial] of batches) {
    for (const [material, matrices] of byMaterial) {
      const mesh = new THREE.InstancedMesh(geometry, material, matrices.length);
      matrices.forEach((matrix, i) => mesh.setMatrixAt(i, matrix));
      mesh.instanceMatrix.needsUpdate = true;
      mesh.computeBoundingSphere();
      mesh.castShadow = material !== ember;
      mesh.receiveShadow = material !== ember;
      group.add(mesh);
    }
  }

  return group;
}
window.GLUTWERK_ASSETS.smokestack = createSmokestack;
})();

// ---- gantry-crane.js (createGantryCrane) ----
(function () {
'use strict';
const THREE = window.THREE;
const craneGeometry = {
  box: new THREE.BoxGeometry(1, 1, 1),
  cylinder: new THREE.CylinderGeometry(0.5, 0.5, 1, 8, 1),
};

const metal = (color, roughness, metalness) =>
  new THREE.MeshStandardMaterial({ color, roughness, metalness });

const craneMaterial = {
  ink: metal(0x07141a, 0.77, 0.30),
  petrol: metal(0x1f6a72, 0.59, 0.40),
  steel: metal(0x798892, 0.53, 0.58),
  ivory: metal(0xf3efe2, 0.72, 0.14),
  coral: metal(0xff6a3d, 0.60, 0.24),
  ember: new THREE.MeshStandardMaterial({
    color: 0xffb36b, emissive: 0xffb36b, emissiveIntensity: 0.85,
    roughness: 0.40,
  }),
  teal: new THREE.MeshStandardMaterial({
    color: 0x5ff5e1, emissive: 0x5ff5e1, emissiveIntensity: 0.50,
    roughness: 0.42,
  }),
};

function createGantryCrane(variant = 'a') {
  const root = new THREE.Group();
  root.name = 'Glutwerk 04 / Portalkran';
  // Lokale Kollisionsboxen für das Spiel; nur die Sockel sind begehbar.
  const colliders = root.userData.colliders = [];

  const batches = new Map();
  const pose = new THREE.Object3D();
  const up = new THREE.Vector3(0, 1, 0);
  const direction = new THREE.Vector3();
  const rotation = new THREE.Quaternion();

  function put(shape, material, x, y, z, sx, sy, sz, q, part = 'Deko') {
    const key = `${part}/${shape}/${material}`;
    if (!batches.has(key)) {
      batches.set(key, { shape, material, matrices: [] });
    }
    pose.position.set(x, y, z);
    pose.scale.set(sx, sy, sz);
    if (q) pose.quaternion.copy(q);
    else pose.quaternion.identity();
    pose.updateMatrix();
    batches.get(key).matrices.push(pose.matrix.clone());
  }

  const box = (material, x, y, z, sx, sy, sz) =>
    put('box', material, x, y, z, sx, sy, sz);

  function link(shape, material, a, b, width, depth = width) {
    direction.set(b[0] - a[0], b[1] - a[1], b[2] - a[2]);
    const length = direction.length();
    rotation.setFromUnitVectors(up, direction.multiplyScalar(1 / length));
    put(shape, material,
      (a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2,
      width, length, depth, rotation);
  }

  // Zwei ausgestreifte Stützenböcke, je einer an jedem Ende der Z-Spannweite.
  for (const end of [-1, 1]) {
    const z = end * 3.72;
    put('box', 'ink', 0, 0.12, z, 2.98, 0.24, 1.04, null, 'Stützenfuß');
    colliders.push({
      type: 'box', center: [0, 0.12, z], size: [2.98, 0.24, 1.04],
      walkable: true,
    });

    box('steel', 0, 0.33, z, 2.36, 0.18, 0.76);
    box('ink', 0, 1.08, z, 1.78, 0.26, 0.37);
    box('petrol', 0, 7.90, z, 2.42, 0.42, 0.56);

    for (const side of [-1, 1]) {
      const x = side * 0.85;
      box('petrol', x, 4.19, z, 0.44, 7.54, 0.46);
      box('petrol', x, 0.67, z, 0.64, 0.50, 0.66);
      box('steel', x + side * 0.225, 4.35, z, 0.04, 6.72, 0.26);
      box('ink', x, 7.78, z, 0.60, 0.28, 0.62);

      for (const dz of [-0.25, 0.25]) {
        put('cylinder', 'ink', x + side * 0.24, 0.45, z + dz,
          0.10, 0.06, 0.10);
      }

      link('box', 'petrol', [x, 6.85, z], [x, 8.25, z - end * 1.12],
        0.24, 0.27);
    }

    for (const [lo, hi] of [[1.18, 3.30], [3.30, 5.50], [5.50, 7.76]]) {
      link('box', 'steel', [-0.79, lo, z - 0.09], [0.79, hi, z - 0.09],
        0.14, 0.12);
      link('box', 'steel', [0.79, lo, z + 0.09], [-0.79, hi, z + 0.09],
        0.14, 0.12);
    }

    box('ink', 1.12, 1.58, z, 0.19, 0.54, 0.34);
    box('ivory', 1.221, 1.71, z, 0.018, 0.07, 0.19);
    box('teal', 1.222, 1.55, z + 0.065, 0.020, 0.065, 0.065);
  }

  // Brücke: zwei Längsträger mit Flanschen und aufgesetzten Laufschienen.
  for (const side of [-1, 1]) {
    const x = side * 0.85;
    box('petrol', x, 8.55, 0, 0.34, 0.69, 8.12);
    box('ink', x, 8.18, 0, 0.49, 0.10, 8.12);
    box('petrol', x, 8.91, 0, 0.49, 0.12, 8.12);
    box('steel', x, 9.02, 0, 0.11, 0.10, 8.03);

    for (const z of [-2.72, -1.80, -0.90, 0, 0.90, 1.80, 2.72]) {
      box('steel', x + side * 0.18, 8.54, z, 0.055, 0.62, 0.085);
    }

    for (const end of [-1, 1]) {
      box('coral', x, 9.13, end * 3.92, 0.23, 0.17, 0.20);
      const panelZ = end * 3.58;
      box('ink', x + side * 0.183, 8.56, panelZ, 0.034, 0.32, 0.88);
      for (let i = -2; i <= 2; i++) {
        const px = x + side * 0.205;
        const pz = panelZ + i * 0.145;
        link('box', 'coral', [px, 8.44, pz - 0.050],
          [px, 8.68, pz + 0.050], 0.014, 0.065);
      }
    }
  }

  for (const z of [-3.89, -2.58, 0, 2.58, 3.89]) {
    box('petrol', 0, 8.54, z, 1.40, 0.48, 0.26);
  }

  // Laufkatze: vier Räder, Fahrrahmen und Seiltrommel.
  const trolleyZ = variant === 'b' ? 1.47 : -1.24;
  const hookY = variant === 'b' ? 4.92 : 5.88;

  for (const x of [-0.85, 0.85]) {
    for (const dz of [-0.38, 0.38]) {
      const z = trolleyZ + dz;
      link('cylinder', 'steel', [x - 0.11, 9.22, z],
        [x + 0.11, 9.22, z], 0.30);
    }
    box('ink', x, 9.31, trolleyZ, 0.27, 0.21, 1.12);
  }

  box('ink', 0, 9.28, trolleyZ, 1.51, 0.14, 0.94);
  box('coral', 0, 9.44, trolleyZ, 1.15, 0.24, 0.76);
  box('ivory', -0.15, 9.44, trolleyZ + 0.386, 0.48, 0.065, 0.018);
  put('cylinder', 'ink', 0.38, 9.59, trolleyZ, 0.23, 0.065, 0.23);
  put('cylinder', 'ember', 0.38, 9.68, trolleyZ, 0.16, 0.13, 0.16);

  link('cylinder', 'steel', [-0.43, 8.99, trolleyZ],
    [0.43, 8.99, trolleyZ], 0.34);
  for (const x of [-0.34, 0.34]) {
    link('cylinder', 'ink', [x - 0.045, 8.99, trolleyZ],
      [x + 0.045, 8.99, trolleyZ], 0.42);
  }

  for (const x of [-0.105, 0.105]) {
    link('cylinder', 'steel', [x, 8.96, trolleyZ + 0.13],
      [x, hookY + 0.16, trolleyZ], 0.035);
  }
  box('coral', 0, hookY, trolleyZ, 0.43, 0.32, 0.30);
  box('ink', 0, hookY - 0.17, trolleyZ, 0.32, 0.06, 0.24);

  // Offene Hakensilhouette in der YZ-Ebene.
  const hook = [
    [0, hookY - 0.16, trolleyZ - 0.03],
    [0, hookY - 0.44, trolleyZ - 0.09],
    [0, hookY - 0.62, trolleyZ + 0.02],
    [0, hookY - 0.65, trolleyZ + 0.21],
    [0, hookY - 0.53, trolleyZ + 0.34],
    [0, hookY - 0.38, trolleyZ + 0.32],
  ];
  for (let i = 1; i < hook.length; i++) {
    link('cylinder', 'steel', hook[i - 1], hook[i], i === hook.length - 1 ? 0.09 : 0.12);
  }

  for (const [name, { shape, material, matrices }] of batches) {
    const mesh = new THREE.InstancedMesh(
      craneGeometry[shape], craneMaterial[material], matrices.length,
    );
    mesh.name = name;
    matrices.forEach((matrix, i) => mesh.setMatrixAt(i, matrix));
    mesh.instanceMatrix.needsUpdate = true;
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    root.add(mesh);
  }

  return root;
}
window.GLUTWERK_ASSETS.gantryCrane = createGantryCrane;
})();

// ---- barrel.js (createBarrel) ----
(function () {
'use strict';
const THREE = window.THREE;
// Glutwerk 04 – Fass (Ø 0,62 m, Höhe 0,92 m). Ursprung: Bodenmitte.
// Variante a: Rost-Orange (Korallband), Variante b: Petrol mit Elfenbeinring.
const unitCyl = new THREE.CylinderGeometry(0.5, 0.5, 1, 14);
const unitCyl8 = new THREE.CylinderGeometry(0.5, 0.5, 1, 8);
const unitBox = new THREE.BoxGeometry(1, 1, 1);

const mats = {
  bodyA: new THREE.MeshStandardMaterial({ color: 0x8a4a30, roughness: 0.82, metalness: 0.25 }),
  bodyB: new THREE.MeshStandardMaterial({ color: 0x1f6a72, roughness: 0.62, metalness: 0.35 }),
  hoop: new THREE.MeshStandardMaterial({ color: 0x2c363b, roughness: 0.6, metalness: 0.55 }),
  steel: new THREE.MeshStandardMaterial({ color: 0x798892, roughness: 0.55, metalness: 0.5 }),
  bandA: new THREE.MeshStandardMaterial({ color: 0xff6a3d, roughness: 0.7 }),
  bandB: new THREE.MeshStandardMaterial({ color: 0xf3efe2, roughness: 0.8 }),
  ink: new THREE.MeshStandardMaterial({ color: 0x07141a, roughness: 0.9 }),
};

function createBarrel(variant = 'a') {
  const group = new THREE.Group();
  group.name = `Glutwerk_Fass_${variant}`;
  const body = variant === 'b' ? mats.bodyB : mats.bodyA;
  const band = variant === 'b' ? mats.bandB : mats.bandA;

  const batches = new Map();
  const pose = new THREE.Object3D();
  function part(geo, mat, x, y, z, sx, sy, sz, ry = 0, rx = 0) {
    let byMat = batches.get(geo);
    if (!byMat) batches.set(geo, byMat = new Map());
    let list = byMat.get(mat);
    if (!list) byMat.set(mat, list = []);
    pose.position.set(x, y, z);
    pose.rotation.set(rx, ry, 0);
    pose.scale.set(sx, sy, sz);
    pose.updateMatrix();
    list.push(pose.matrix.clone());
  }
  const cyl = (mat, x, y, z, dia, h) => part(unitCyl, mat, x, y, z, dia, h, dia);
  const box = (mat, x, y, z, w, h, d) => part(unitBox, mat, x, y, z, w, h, d);

  // Bauch und Deckel
  cyl(body, 0, 0.46, 0, 0.62, 0.92);
  cyl(mats.steel, 0, 0.925, 0, 0.58, 0.03);       // Deckelrand
  cyl(body, 0, 0.945, 0, 0.54, 0.03);             // Deckel
  cyl(mats.hoop, 0, 0.015, 0, 0.6, 0.03);         // Bodenring
  // Zwei Wulstreifen (Lagerrollen)
  cyl(mats.hoop, 0, 0.24, 0, 0.645, 0.055);
  cyl(mats.hoop, 0, 0.68, 0, 0.645, 0.055);
  // Farbband als schmaler Kranz
  cyl(band, 0, 0.5, 0, 0.635, 0.11);
  // Füllstutzen + Bügel (a: geschlossen, b: offener Ausguss)
  cyl(mats.steel, 0.16, 0.96, 0.1, 0.11, 0.05);
  cyl(mats.ink, 0.16, 0.99, 0.1, 0.07, 0.012);
  box(mats.steel, -0.18, 0.97, -0.06, 0.02, 0.05, 0.02);
  box(mats.steel, 0.02, 0.97, 0.1, 0.2, 0.014, 0.016);
  // Riss-/Schmutz-Flicken als dunkle dünne Platten
  box(mats.ink, -0.2, 0.4, 0.27, 0.14, 0.2, 0.006, 0.5);
  box(mats.ink, 0.24, 0.78, -0.19, 0.1, 0.12, 0.006, -0.7);

  for (const [geo, byMat] of batches) {
    for (const [mat, list] of byMat) {
      const mesh = new THREE.InstancedMesh(geo, mat, list.length);
      list.forEach((m, i) => mesh.setMatrixAt(i, m));
      mesh.instanceMatrix.needsUpdate = true;
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      group.add(mesh);
    }
  }
  return group;
}
window.GLUTWERK_ASSETS.barrel = createBarrel;
})();

// ---- cable-drum.js (createCableDrum) ----
(function () {
'use strict';
const THREE = window.THREE;
// Glutwerk 04 – Kabeltrommel (Ø 1,3 m, Breite 0,9 m). Ursprung: Bodenmitte,
// Trommelachse entlang Z. Variante a: aufrecht, b: liegend (auf Rahmen).
const unitCyl = new THREE.CylinderGeometry(0.5, 0.5, 1, 18);
const unitBox = new THREE.BoxGeometry(1, 1, 1);

const mats = {
  drum: new THREE.MeshStandardMaterial({ color: 0x4a4038, roughness: 0.9 }),
  flange: new THREE.MeshStandardMaterial({ color: 0x55493f, roughness: 0.86 }),
  cable: new THREE.MeshStandardMaterial({ color: 0x181c1f, roughness: 0.95 }),
  steel: new THREE.MeshStandardMaterial({ color: 0x798892, roughness: 0.55, metalness: 0.55 }),
  ink: new THREE.MeshStandardMaterial({ color: 0x07141a, roughness: 0.9, metalness: 0.3 }),
  coral: new THREE.MeshStandardMaterial({ color: 0xff6a3d, roughness: 0.7 }),
};

function createCableDrum(variant = 'a') {
  const group = new THREE.Group();
  group.name = `Glutwerk_Kabeltrommel_${variant}`;
  const lying = variant === 'b';

  const batches = new Map();
  const pose = new THREE.Object3D();
  function part(geo, mat, x, y, z, sx, sy, sz, rx = 0, ry = 0, rz = 0) {
    let byMat = batches.get(geo);
    if (!byMat) batches.set(geo, byMat = new Map());
    let list = byMat.get(mat);
    if (!list) byMat.set(mat, list = []);
    pose.position.set(x, y, z);
    pose.rotation.set(rx, ry, rz);
    pose.scale.set(sx, sy, sz);
    pose.updateMatrix();
    list.push(pose.matrix.clone());
  }
  // Zylinder mit Y-Achse; für Achse entlang Z: rx = π/2.
  const cylZ = (mat, x, y, z, dia, h) => part(unitCyl, mat, x, y, z, dia, h, dia, Math.PI / 2);

  // Kern: Kabelwicklung zwischen zwei Flanschen
  cylZ(mats.cable, 0, 0.65, 0, 1.0, 0.62);
  // Flansche mit ausgesparter Nabe (außen + innen)
  for (const z of [-0.445, 0.445]) {
    cylZ(mats.flange, 0, 0.65, z, 1.3, 0.06);
    cylZ(mats.flange, 0, 0.65, z, 0.86, 0.08);
  }
  cylZ(mats.drum, 0, 0.65, -0.405, 0.86, 0.02);
  cylZ(mats.drum, 0, 0.65, 0.405, 0.86, 0.02);
  // Kabelspiral-Andeutung: Ringwülste auf der Wicklung
  for (const z of [-0.2, -0.07, 0.06, 0.19]) {
    cylZ(mats.cable, 0, 0.65, z, 1.02, 0.035);
  }
  // Nabe + Achse
  cylZ(mats.steel, 0, 0.65, 0, 0.2, 1.06);
  cylZ(mats.ink, 0, 0.65, 0.56, 0.12, 0.16);

  if (lying) {
    // Auf Rotlicht-Warnung: quer gerollt, liegend auf dem Boden
    group.rotation.z = Math.PI / 2;
    group.position.set(0, 0.66, 0);
    // Keil-Unterlage damit die Trommel nicht rollt
    part(unitBox, mats.ink, -0.2, -0.36, -0.42, 0.3, 0.2, 0.22);
    part(unitBox, mats.ink, -0.2, -0.36, 0.42, 0.3, 0.2, 0.22);
    // Restkabel abgewickelt, auf dem Boden liegend
    part(unitBox, mats.cable, 0.62, -0.63, 0.1, 0.9, 0.045, 0.34);
    part(unitBox, mats.cable, 0.75, -0.6, -0.32, 0.6, 0.04, 0.2, 0, 0.4);
  } else {
    // Abgewickeltes Kabelende vom Flansch bis zum Boden
    part(unitBox, mats.cable, 0.3, -0.05, 0.55, 0.05, 0.7, 0.05, 0, 0, 0.35);
    part(unitBox, mats.cable, 0.5, -0.6, 0.42, 0.4, 0.04, 0.2, 0, 0.5);
  }

  for (const [geo, byMat] of batches) {
    for (const [mat, list] of byMat) {
      const mesh = new THREE.InstancedMesh(geo, mat, list.length);
      list.forEach((m, i) => mesh.setMatrixAt(i, m));
      mesh.instanceMatrix.needsUpdate = true;
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      group.add(mesh);
    }
  }
  return group;
}
window.GLUTWERK_ASSETS.cableDrum = createCableDrum;
})();

// ---- crate-stack.js (createCrateStack) ----
(function () {
'use strict';
const THREE = window.THREE;
// Glutwerk 04 – Kistenstapel (2–3 Werkstattkisten). Ursprung: Bodenmitte.
// Variante a: 2 Kisten versetzt, b: 3 Kisten turmartig mit Gurtband.
const unitBox = new THREE.BoxGeometry(1, 1, 1);

const mats = {
  wood: new THREE.MeshStandardMaterial({ color: 0x6e5a44, roughness: 0.94 }),
  woodDark: new THREE.MeshStandardMaterial({ color: 0x4a3c30, roughness: 0.95 }),
  edge: new THREE.MeshStandardMaterial({ color: 0x2c363b, roughness: 0.7, metalness: 0.4 }),
  stencil: new THREE.MeshStandardMaterial({ color: 0xffb36b, roughness: 0.85 }),
  coral: new THREE.MeshStandardMaterial({ color: 0xff6a3d, roughness: 0.75 }),
  ink: new THREE.MeshStandardMaterial({ color: 0x07141a, roughness: 0.9 }),
  strap: new THREE.MeshStandardMaterial({ color: 0x1f6a72, roughness: 0.9 }),
};

function createCrateStack(variant = 'a') {
  const group = new THREE.Group();
  group.name = `Glutwerk_Kistenstapel_${variant}`;

  const batches = new Map();
  const pose = new THREE.Object3D();
  function box(mat, x, y, z, w, h, d, ry = 0) {
    let byMat = batches.get(unitBox);
    if (!byMat) batches.set(unitBox, byMat = new Map());
    let list = byMat.get(mat);
    if (!list) byMat.set(mat, list = []);
    pose.position.set(x, y, z);
    pose.rotation.set(0, ry, 0);
    pose.scale.set(w, h, d);
    pose.updateMatrix();
    list.push(pose.matrix.clone());
  }

  // Eine Kiste: 1,1 × 0,7 × 0,8 m mit Scharnierleisten und Stencil-Fleck.
  function crate(cx, cy, cz, ry) {
    const s = 0.06; // Leistenstärke
    box(mats.wood, cx, cy, cz, 1.1, 0.7, 0.8, ry);
    // Dunkle Kantenleisten (vertikal)
    for (const dx of [-0.52, 0.52]) {
      for (const dz of [-0.37, 0.37]) {
        const wx = Math.cos(ry) * dx + Math.sin(ry) * dz;
        const wz = -Math.sin(ry) * dx + Math.cos(ry) * dz;
        box(mats.woodDark, cx + wx, cy, cz + wz, 0.07, 0.72, 0.07, ry);
      }
    }
    // Deckel- und Bodenleiste
    box(mats.woodDark, cx, cy + 0.34, cz, 1.12, 0.05, 0.82, ry);
    box(mats.woodDark, cx, cy - 0.34, cz, 1.12, 0.05, 0.82, ry);
    // Stencil-Koralle vorn (klein, rechteckig, wie ein Sprühstempel)
    const fx = Math.sin(ry) * 0.41, fz = Math.cos(ry) * 0.41;
    box(mats.stencil, cx + fx * 0.6, cy + 0.05, cz + fz * 0.6, 0.22, 0.14, 0.005, ry);
  }

  if (variant === 'b') {
    crate(0, 0.35, 0, 0.06);
    crate(-0.05, 1.05, 0.02, -0.12);
    crate(0.03, 1.75, 0, 0.22);
    // Gurtband um den Turm
    box(mats.strap, 0, 1.02, 0.42, 1.2, 0.09, 0.02);
    box(mats.strap, 0, 1.02, -0.42, 1.2, 0.09, 0.02);
    box(mats.strap, 0, 1.72, 0.4, 1.18, 0.08, 0.02);
  } else {
    crate(0, 0.35, 0, 0.14);
    crate(0.12, 1.05, -0.06, -0.28);
    box(mats.coral, 0.42, 0.38, 0.42, 0.05, 0.55, 0.05); // Kantenmarkierung
  }
  // Blechdose und Schmutzfleck daneben als Kleinteil
  box(mats.ink, -0.72, 0.05, 0.34, 0.16, 0.1, 0.16, 0.4);

  for (const [geo, byMat] of batches) {
    for (const [mat, list] of byMat) {
      const mesh = new THREE.InstancedMesh(geo, mat, list.length);
      list.forEach((m, i) => mesh.setMatrixAt(i, m));
      mesh.instanceMatrix.needsUpdate = true;
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      group.add(mesh);
    }
  }
  return group;
}
window.GLUTWERK_ASSETS.crateStack = createCrateStack;
})();

// ---- ember-basket.js (createEmberBasket) ----
(function () {
'use strict';
const THREE = window.THREE;
// Glutwerk 04 – Glutkübel (Hexagon, Ø 0,85 m, Höhe 0,75 m). Ursprung: Boden.
// Gefüllter Aschebehälter mit glühendem Kern (emissive) – Hero-Detail an
// Rastpunkten. Variante a: glühend, b: erloschen (Asche dunkel).
const unitCyl = new THREE.CylinderGeometry(0.5, 0.5, 1, 6);
const unitBox = new THREE.BoxGeometry(1, 1, 1);

const mats = {
  steel: new THREE.MeshStandardMaterial({ color: 0x2c363b, roughness: 0.62, metalness: 0.55 }),
  ink: new THREE.MeshStandardMaterial({ color: 0x07141a, roughness: 0.92 }),
  rim: new THREE.MeshStandardMaterial({ color: 0x798892, roughness: 0.5, metalness: 0.6 }),
  coral: new THREE.MeshStandardMaterial({ color: 0xff6a3d, roughness: 0.75 }),
  glow: new THREE.MeshStandardMaterial({
    color: 0xffb36b, emissive: 0xff6a3d, emissiveIntensity: 0.95, roughness: 0.9,
  }),
  glowHot: new THREE.MeshStandardMaterial({
    color: 0xffdca0, emissive: 0xff8a4a, emissiveIntensity: 1.4, roughness: 0.9,
  }),
  ash: new THREE.MeshStandardMaterial({ color: 0x35393d, roughness: 0.98 }),
};

function createEmberBasket(variant = 'a') {
  const group = new THREE.Group();
  group.name = `Glutwerk_Glutkübel_${variant}`;
  const lit = variant !== 'b';

  const batches = new Map();
  const pose = new THREE.Object3D();
  function part(geo, mat, x, y, z, sx, sy, sz, ry = 0, rx = 0) {
    let byMat = batches.get(geo);
    if (!byMat) batches.set(geo, byMat = new Map());
    let list = byMat.get(mat);
    if (!list) byMat.set(mat, list = []);
    pose.position.set(x, y, z);
    pose.rotation.set(rx, ry, 0);
    pose.scale.set(sx, sy, sz);
    pose.updateMatrix();
    list.push(pose.matrix.clone());
  }
  const hex = (mat, x, y, z, dia, h, ry = 0) => part(unitCyl, mat, x, y, z, dia, h, dia, ry);
  const box = (mat, x, y, z, w, h, d, ry = 0) => part(unitBox, mat, x, y, z, w, h, d, ry);

  // Konischer Korpus (unten schmaler)
  const body = new THREE.CylinderGeometry(0.425, 0.29, 0.62, 6);
  const bodyMesh = new THREE.Mesh(body, mats.steel);
  bodyMesh.position.y = 0.31;
  bodyMesh.castShadow = bodyMesh.receiveShadow = true;
  group.add(bodyMesh);
  // Bodenring und Oberrand
  hex(mats.ink, 0, 0.03, 0, 0.62, 0.06, Math.PI / 6);
  hex(mats.rim, 0, 0.64, 0, 0.9, 0.06, Math.PI / 6);
  hex(mats.steel, 0, 0.6, 0, 0.82, 0.05, Math.PI / 6);
  // Füllung
  hex(lit ? mats.glow : mats.ash, 0, 0.615, 0, 0.74, 0.07, Math.PI / 6);
  if (lit) {
    hex(mats.glowHot, 0.05, 0.655, 0.02, 0.4, 0.03, Math.PI / 6);
    box(mats.glow, -0.12, 0.66, -0.08, 0.16, 0.02, 0.1, 0.4);
  } else {
    hex(mats.ash, 0.03, 0.645, -0.02, 0.36, 0.03, Math.PI / 6);
  }
  // Korallfarbene Warnmarken auf zwei Wänden
  box(mats.coral, 0.28, 0.42, 0.3, 0.02, 0.1, 0.16);
  box(mats.coral, -0.28, 0.42, -0.3, 0.02, 0.1, 0.16);
  // Henkel
  box(mats.rim, 0.42, 0.74, 0, 0.04, 0.03, 0.2);
  box(mats.rim, -0.42, 0.74, 0, 0.04, 0.03, 0.2);

  for (const [geo, byMat] of batches) {
    for (const [mat, list] of byMat) {
      const mesh = new THREE.InstancedMesh(geo, mat, list.length);
      list.forEach((m, i) => mesh.setMatrixAt(i, m));
      mesh.instanceMatrix.needsUpdate = true;
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      group.add(mesh);
    }
  }
  return group;
}
window.GLUTWERK_ASSETS.emberBasket = createEmberBasket;
})();

// ---- fan-unit.js (createFanUnit) ----
(function () {
'use strict';
const THREE = window.THREE;
// Glutwerk 04 – Lüfteraggregat (1,4 × 1,2 m, Höhe 1,1 m). Ursprung: Boden.
// Axialgebläse in Stahlrahmen. Variante a: laufend (rotierender Rotor via
// userData.update), b: stillstehend mit Freigebläse.
const unitBox = new THREE.BoxGeometry(1, 1, 1);
const unitCyl = new THREE.CylinderGeometry(0.5, 0.5, 1, 12);

const mats = {
  frame: new THREE.MeshStandardMaterial({ color: 0x2c363b, roughness: 0.6, metalness: 0.5 }),
  steel: new THREE.MeshStandardMaterial({ color: 0x798892, roughness: 0.5, metalness: 0.6 }),
  ink: new THREE.MeshStandardMaterial({ color: 0x07141a, roughness: 0.9 }),
  petrol: new THREE.MeshStandardMaterial({ color: 0x1f6a72, roughness: 0.6, metalness: 0.35 }),
  coral: new THREE.MeshStandardMaterial({ color: 0xff6a3d, roughness: 0.7 }),
  rotor: new THREE.MeshStandardMaterial({ color: 0x435158, roughness: 0.45, metalness: 0.7 }),
};

function createFanUnit(variant = 'a') {
  const group = new THREE.Group();
  group.name = `Glutwerk_Lüfter_${variant}`;
  const running = variant !== 'b';

  const batches = new Map();
  const pose = new THREE.Object3D();
  function box(mat, x, y, z, w, h, d, ry = 0) {
    let byMat = batches.get(unitBox);
    if (!byMat) batches.set(unitBox, byMat = new Map());
    let list = byMat.get(mat);
    if (!list) byMat.set(mat, list = []);
    pose.position.set(x, y, z);
    pose.rotation.set(0, ry, 0);
    pose.scale.set(w, h, d);
    pose.updateMatrix();
    list.push(pose.matrix.clone());
  }
  function cyl(mat, x, y, z, dia, h, rx = 0) {
    let byMat = batches.get(unitCyl);
    if (!byMat) batches.set(unitCyl, byMat = new Map());
    let list = byMat.get(mat);
    if (!list) byMat.set(mat, list = []);
    pose.position.set(x, y, z);
    pose.rotation.set(rx, 0, 0);
    pose.scale.set(dia, h, dia);
    pose.updateMatrix();
    list.push(pose.matrix.clone());
  }

  // Grundrahmen mit Gummipuffern
  box(mats.frame, 0, 0.06, 0, 1.4, 0.12, 1.2);
  for (const x of [-0.6, 0.6]) {
    for (const z of [-0.5, 0.5]) box(mats.ink, x, 0.01, z, 0.16, 0.02, 0.16);
  }
  // Gehäusering frontal (öffnung nach +Z)
  cyl(mats.frame, 0, 0.72, 0.3, 1.05, 0.5, Math.PI / 2);
  cyl(mats.ink, 0, 0.72, 0.32, 0.92, 0.46, Math.PI / 2);
  // Motorblock hinten mit Kühlrippen
  box(mats.petrol, 0, 0.72, -0.32, 0.72, 0.72, 0.5);
  for (let i = 0; i < 4; i++) box(mats.ink, 0, 0.48 + i * 0.16, -0.58, 0.74, 0.03, 0.05);
  // Klemmdose + Korallwarnstreifen
  box(mats.ink, 0.42, 1.16, -0.3, 0.16, 0.14, 0.2);
  box(mats.coral, -0.7, 0.5, 0.61, 0.04, 0.2, 0.03);
  // Schutzgitter (7 horizontale Streben im Ring)
  for (let i = 0; i < 7; i++) {
    const a = -0.42 + i * 0.14;
    box(mats.steel, 0, 0.72 + a, 0.56, 0.94, 0.02, 0.02);
  }

  // Rotor: separates Mesh (rotiert), kein Instancing nötig
  const rotor = new THREE.Group();
  rotor.name = 'Rotor';
  rotor.position.set(0, 0.72, 0.22);
  const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.2, 10), mats.rotor);
  hub.rotation.x = Math.PI / 2;
  rotor.add(hub);
  const bladeGeo = new THREE.BoxGeometry(0.06, 0.36, 0.015);
  for (let i = 0; i < 6; i++) {
    const blade = new THREE.Mesh(bladeGeo, mats.rotor);
    const a = (i / 6) * Math.PI * 2;
    blade.position.set(Math.cos(a) * 0.28, Math.sin(a) * 0.28, 0);
    blade.rotation.z = a + Math.PI / 2.4;
    blade.castShadow = true;
    rotor.add(blade);
  }
  group.add(rotor);
  if (running) {
    rotor.userData.update = function (dt, elapsed) {
      rotor.rotation.z = elapsed * 7.2;
    };
  } else {
    // Variante b: Freigebläse (Gitter fehlt, Rotor sichtbar), still.
    rotor.rotation.z = 0.7;
  }

  for (const [geo, byMat] of batches) {
    for (const [mat, list] of byMat) {
      const mesh = new THREE.InstancedMesh(geo, mat, list.length);
      list.forEach((m, i) => mesh.setMatrixAt(i, m));
      mesh.instanceMatrix.needsUpdate = true;
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      group.add(mesh);
    }
  }
  return group;
}
window.GLUTWERK_ASSETS.fanUnit = createFanUnit;
})();

// ---- safety-pylon.js (createSafetyPylon) ----
(function () {
'use strict';
const THREE = window.THREE;
// Glutwerk 04 – Notsäule (0,34 × 0,34 m, Höhe 1,9 m). Ursprung: Boden.
// Steigeisleiter-Hinweissäule mit Leuchtstreifen und Glaskugel-Lampe.
// Variante a: Elfenbein mit Korallband, b: Petrol mit Elfenbeinband.
const unitBox = new THREE.BoxGeometry(1, 1, 1);
const unitCyl = new THREE.CylinderGeometry(0.5, 0.5, 1, 10);

const mats = {
  base: new THREE.MeshStandardMaterial({ color: 0x2c363b, roughness: 0.7, metalness: 0.45 }),
  ivory: new THREE.MeshStandardMaterial({ color: 0xf3efe2, roughness: 0.85 }),
  petrol: new THREE.MeshStandardMaterial({ color: 0x1f6a72, roughness: 0.7, metalness: 0.3 }),
  coral: new THREE.MeshStandardMaterial({ color: 0xff6a3d, roughness: 0.72 }),
  ink: new THREE.MeshStandardMaterial({ color: 0x07141a, roughness: 0.9 }),
  steel: new THREE.MeshStandardMaterial({ color: 0x798892, roughness: 0.5, metalness: 0.6 }),
  lamp: new THREE.MeshStandardMaterial({
    color: 0xffb36b, emissive: 0xff8a4a, emissiveIntensity: 0.9, roughness: 0.4,
  }),
};

function createSafetyPylon(variant = 'a') {
  const group = new THREE.Group();
  group.name = `Glutwerk_Notsäule_${variant}`;
  const petrol = variant === 'b';
  const pole = petrol ? mats.petrol : mats.ivory;
  const band = petrol ? mats.ivory : mats.coral;

  const batches = new Map();
  const pose = new THREE.Object3D();
  function box(mat, x, y, z, w, h, d, ry = 0) {
    let byMat = batches.get(unitBox);
    if (!byMat) batches.set(unitBox, byMat = new Map());
    let list = byMat.get(mat);
    if (!list) byMat.set(mat, list = []);
    pose.position.set(x, y, z);
    pose.rotation.set(0, ry, 0);
    pose.scale.set(w, h, d);
    pose.updateMatrix();
    list.push(pose.matrix.clone());
  }
  function cyl(mat, x, y, z, dia, h) {
    let byMat = batches.get(unitCyl);
    if (!byMat) batches.set(unitCyl, byMat = new Map());
    let list = byMat.get(mat);
    if (!list) byMat.set(mat, list = []);
    pose.position.set(x, y, z);
    pose.rotation.set(0, 0, 0);
    pose.scale.set(dia, h, dia);
    pose.updateMatrix();
    list.push(pose.matrix.clone());
  }

  // Fuß und Schaft
  box(mats.base, 0, 0.04, 0, 0.44, 0.08, 0.44);
  cyl(pole, 0, 0.95, 0, 0.2, 1.74);
  // Farbbänder oben/unten
  cyl(band, 0, 1.6, 0, 0.21, 0.22);
  cyl(band, 0, 0.36, 0, 0.21, 0.14);
  // Hinweistafel (dunkel, mit Leiterpiktogramm-Strichen)
  box(mats.ink, 0, 1.15, 0.11, 0.24, 0.34, 0.015);
  box(mats.ivory, 0, 1.26, 0.12, 0.04, 0.12, 0.005);
  for (let i = 0; i < 3; i++) box(mats.ivory, 0, 1.09 + i * 0.045, 0.12, 0.14, 0.012, 0.005);
  // Lampenkugel auf Abschlusskappe
  cyl(mats.steel, 0, 1.85, 0, 0.24, 0.05);
  const lampMesh = new THREE.Mesh(new THREE.SphereGeometry(0.09, 12, 10), mats.lamp);
  lampMesh.position.y = 1.92;
  group.add(lampMesh);

  for (const [geo, byMat] of batches) {
    for (const [mat, list] of byMat) {
      const mesh = new THREE.InstancedMesh(geo, mat, list.length);
      list.forEach((m, i) => mesh.setMatrixAt(i, m));
      mesh.instanceMatrix.needsUpdate = true;
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      group.add(mesh);
    }
  }
  return group;
}
window.GLUTWERK_ASSETS.safetyPylon = createSafetyPylon;
})();

// ---- tool-bench.js (createToolBench) ----
(function () {
'use strict';
const THREE = window.THREE;
// Glutwerk 04 – Werkbank (2,2 × 0,7 m, Höhe 0,92 m). Ursprung: Bodenmitte,
// Länge entlang X, Arbeitsseite +Z. Variante a: mit Schraubstock und Werkzeug,
// b: mit Funkengerät und aufgespanntem Blech.
const unitBox = new THREE.BoxGeometry(1, 1, 1);
const unitCyl = new THREE.CylinderGeometry(0.5, 0.5, 1, 8);

const mats = {
  top: new THREE.MeshStandardMaterial({ color: 0x4a4038, roughness: 0.9 }),
  steel: new THREE.MeshStandardMaterial({ color: 0x798892, roughness: 0.5, metalness: 0.6 }),
  frame: new THREE.MeshStandardMaterial({ color: 0x2c363b, roughness: 0.62, metalness: 0.5 }),
  ink: new THREE.MeshStandardMaterial({ color: 0x07141a, roughness: 0.9 }),
  coral: new THREE.MeshStandardMaterial({ color: 0xff6a3d, roughness: 0.7 }),
  petrol: new THREE.MeshStandardMaterial({ color: 0x1f6a72, roughness: 0.6, metalness: 0.35 }),
  tool: new THREE.MeshStandardMaterial({ color: 0x8b8f94, roughness: 0.42, metalness: 0.75 }),
  wood: new THREE.MeshStandardMaterial({ color: 0x6e5a44, roughness: 0.93 }),
};

function createToolBench(variant = 'a') {
  const group = new THREE.Group();
  group.name = `Glutwerk_Werkbank_${variant}`;

  const batches = new Map();
  const pose = new THREE.Object3D();
  function box(mat, x, y, z, w, h, d, ry = 0) {
    let byMat = batches.get(unitBox);
    if (!byMat) batches.set(unitBox, byMat = new Map());
    let list = byMat.get(mat);
    if (!list) byMat.set(mat, list = []);
    pose.position.set(x, y, z);
    pose.rotation.set(0, ry, 0);
    pose.scale.set(w, h, d);
    pose.updateMatrix();
    list.push(pose.matrix.clone());
  }
  function cylY(mat, x, y, z, dia, h) {
    let byMat = batches.get(unitCyl);
    if (!byMat) batches.set(unitCyl, byMat = new Map());
    let list = byMat.get(mat);
    if (!list) byMat.set(mat, list = []);
    pose.position.set(x, y, z);
    pose.rotation.set(0, 0, 0);
    pose.scale.set(dia, h, dia);
    pose.updateMatrix();
    list.push(pose.matrix.clone());
  }

  // Gestell: 4 Beine + Längstraverse
  for (const x of [-0.98, 0.98]) {
    for (const z of [-0.24, 0.24]) box(mats.frame, x, 0.44, z, 0.07, 0.88, 0.07);
  }
  box(mats.frame, 0, 0.2, -0.24, 1.98, 0.07, 0.07);
  // Arbeitsplatte mit vorderem Stahlkantenschutz
  box(mats.top, 0, 0.9, 0, 2.2, 0.07, 0.7);
  box(mats.steel, 0, 0.885, 0.355, 2.2, 0.06, 0.03);
  // Unterbord mit two Werkzeugkästen
  box(mats.wood, 0, 0.5, -0.1, 1.9, 0.04, 0.5);
  box(mats.coral, -0.6, 0.58, -0.1, 0.34, 0.14, 0.22);
  box(mats.ink, 0.5, 0.58, -0.1, 0.3, 0.12, 0.2);

  if (variant === 'b') {
    // Aufgespanntes Blech + Handgerät
    box(mats.steel, -0.4, 1.0, 0.1, 0.5, 0.02, 0.36);
    box(mats.tool, 0.35, 1.02, 0.12, 0.24, 0.06, 0.14);
    cylY(mats.ink, 0.75, 1.02, 0.05, 0.14, 0.16);
    box(mats.ink, 0.75, 1.13, 0.05, 0.08, 0.06, 0.2);
    // Funkenauffangblech schräg vorn
    box(mats.coral, 0, 0.72, 0.42, 1.4, 0.02, 0.16);
  } else {
    // Schraubstock (zwei Backen + Spindel) und Hammer
    box(mats.tool, -0.62, 0.99, 0.02, 0.1, 0.14, 0.2);
    box(mats.tool, -0.5, 0.99, 0.02, 0.08, 0.14, 0.18);
    cylY(mats.tool, -0.38, 0.96, 0.02, 0.03, 0.24);
    box(mats.wood, 0.55, 1.0, 0.15, 0.26, 0.05, 0.05, 0.5);
    box(mats.tool, 0.71, 1.0, 0.26, 0.07, 0.06, 0.12, 0.5);
    // Ölkanne
    cylY(mats.coral, 0.85, 1.0, -0.14, 0.12, 0.16);
    box(mats.coral, 0.85, 1.12, -0.14, 0.05, 0.07, 0.16);
  }

  for (const [geo, byMat] of batches) {
    for (const [mat, list] of byMat) {
      const mesh = new THREE.InstancedMesh(geo, mat, list.length);
      list.forEach((m, i) => mesh.setMatrixAt(i, m));
      mesh.instanceMatrix.needsUpdate = true;
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      group.add(mesh);
    }
  }
  return group;
}
window.GLUTWERK_ASSETS.toolBench = createToolBench;
})();

// ---- valve-node.js (createValveNode) ----
(function () {
'use strict';
const THREE = window.THREE;
// Glutwerk 04 – Ventilstation (1,0 × 0,5 m, Höhe 1,25 m). Ursprung: Boden.
// Stehendes Rohr mit Flansch, Handrad und Manometer. Variante a: Handrad
// korall, b: Handrad petrol mit Doppelleitung.
const unitBox = new THREE.BoxGeometry(1, 1, 1);
const unitCyl = new THREE.CylinderGeometry(0.5, 0.5, 1, 12);
const torusGeo = new THREE.TorusGeometry(1, 0.09, 8, 20);

const mats = {
  steel: new THREE.MeshStandardMaterial({ color: 0x798892, roughness: 0.48, metalness: 0.62 }),
  frame: new THREE.MeshStandardMaterial({ color: 0x2c363b, roughness: 0.6, metalness: 0.55 }),
  ink: new THREE.MeshStandardMaterial({ color: 0x07141a, roughness: 0.9 }),
  coral: new THREE.MeshStandardMaterial({ color: 0xff6a3d, roughness: 0.68 }),
  petrol: new THREE.MeshStandardMaterial({ color: 0x1f6a72, roughness: 0.58, metalness: 0.4 }),
  ivory: new THREE.MeshStandardMaterial({ color: 0xf3efe2, roughness: 0.8 }),
};

function createValveNode(variant = 'a') {
  const group = new THREE.Group();
  group.name = `Glutwerk_Ventil_${variant}`;
  const wheelMat = variant === 'b' ? mats.petrol : mats.coral;

  const batches = new Map();
  const pose = new THREE.Object3D();
  function box(mat, x, y, z, w, h, d, ry = 0) {
    let byMat = batches.get(unitBox);
    if (!byMat) batches.set(unitBox, byMat = new Map());
    let list = byMat.get(mat);
    if (!list) byMat.set(mat, list = []);
    pose.position.set(x, y, z);
    pose.rotation.set(0, ry, 0);
    pose.scale.set(w, h, d);
    pose.updateMatrix();
    list.push(pose.matrix.clone());
  }
  function cylY(mat, x, y, z, dia, h) {
    let byMat = batches.get(unitCyl);
    if (!byMat) batches.set(unitCyl, byMat = new Map());
    let list = byMat.get(mat);
    if (!list) byMat.set(mat, list = []);
    pose.position.set(x, y, z);
    pose.rotation.set(0, 0, 0);
    pose.scale.set(dia, h, dia);
    pose.updateMatrix();
    list.push(pose.matrix.clone());
  }

  // Standfuß
  box(mats.frame, 0, 0.05, 0, 0.9, 0.1, 0.5);
  box(mats.frame, 0, 0.12, 0, 0.4, 0.08, 0.4);
  // Aufgehendes Rohr mit Flanschen
  cylY(mats.steel, 0, 0.72, 0, 0.19, 1.14);
  cylY(mats.frame, 0, 0.2, 0, 0.26, 0.07);
  cylY(mats.frame, 0, 1.18, 0, 0.26, 0.07);
  // Ventilgehäuse
  cylY(wheelMat, 0, 1.02, 0, 0.3, 0.16);
  // Handrad (Torus, frontal stehend), Speichen
  const wheel = new THREE.Mesh(torusGeo, wheelMat);
  wheel.scale.set(0.17, 0.17, 0.8);
  wheel.rotation.x = Math.PI / 2;
  wheel.position.y = 1.3;
  wheel.castShadow = true;
  group.add(wheel);
  for (let i = 0; i < 3; i++) {
    const a = (i / 3) * Math.PI * 2;
    box(mats.frame, Math.cos(a) * 0.11, 1.3, Math.sin(a) * 0.11, 0.2, 0.025, 0.025, -a);
  }
  box(mats.frame, 0, 1.28, 0, 0.05, 0.1, 0.05);
  // Manometer mit Elfenbeinring
  cylY(mats.ink, 0.24, 1.35, 0.02, 0.11, 0.05);
  cylY(mats.ivory, 0.24, 1.39, 0.02, 0.09, 0.015);

  if (variant === 'b') {
    // Zweite Leitung, abknickend zur Seite
    cylY(mats.steel, 0.42, 0.6, 0, 0.13, 1.0);
    box(mats.steel, 0.24, 1.1, 0, 0.4, 0.13, 0.13);
    cylY(mats.frame, 0.42, 1.14, 0, 0.19, 0.06);
  } else {
    // Warnstreifen am Fuß
    box(mats.coral, 0, 0.09, 0.26, 0.5, 0.04, 0.02);
  }

  for (const [geo, byMat] of batches) {
    for (const [mat, list] of byMat) {
      const mesh = new THREE.InstancedMesh(geo, mat, list.length);
      list.forEach((m, i) => mesh.setMatrixAt(i, m));
      mesh.instanceMatrix.needsUpdate = true;
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      group.add(mesh);
    }
  }
  return group;
}
window.GLUTWERK_ASSETS.valveNode = createValveNode;
})();

// ---- wall-shelf.js (createWallShelf) ----
(function () {
'use strict';
const THREE = window.THREE;
// Glutwerk 04 – Wandschrank (1,3 × 0,4 m, Höhe 0,9 m). Ursprung: Wand an
// z = 0, Korpus ragt nach +Z. Variante a: geschlossene Türen mit Petrol-
// Streifen, b: offenes Regal mit Vorratsdosen.
const unitBox = new THREE.BoxGeometry(1, 1, 1);
const unitCyl = new THREE.CylinderGeometry(0.5, 0.5, 1, 10);

const mats = {
  body: new THREE.MeshStandardMaterial({ color: 0x2c363b, roughness: 0.62, metalness: 0.45 }),
  steel: new THREE.MeshStandardMaterial({ color: 0x798892, roughness: 0.5, metalness: 0.6 }),
  petrol: new THREE.MeshStandardMaterial({ color: 0x1f6a72, roughness: 0.58, metalness: 0.35 }),
  ivory: new THREE.MeshStandardMaterial({ color: 0xf3efe2, roughness: 0.8 }),
  ink: new THREE.MeshStandardMaterial({ color: 0x07141a, roughness: 0.9 }),
  coral: new THREE.MeshStandardMaterial({ color: 0xff6a3d, roughness: 0.7 }),
  can: new THREE.MeshStandardMaterial({ color: 0x8b8f94, roughness: 0.4, metalness: 0.7 }),
};

function createWallShelf(variant = 'a') {
  const group = new THREE.Group();
  group.name = `Glutwerk_Wandschrank_${variant}`;
  const open = variant === 'b';

  const batches = new Map();
  const pose = new THREE.Object3D();
  function box(mat, x, y, z, w, h, d, ry = 0) {
    let byMat = batches.get(unitBox);
    if (!byMat) batches.set(unitBox, byMat = new Map());
    let list = byMat.get(mat);
    if (!list) byMat.set(mat, list = []);
    pose.position.set(x, y, z);
    pose.rotation.set(0, ry, 0);
    pose.scale.set(w, h, d);
    pose.updateMatrix();
    list.push(pose.matrix.clone());
  }
  function cylY(mat, x, y, z, dia, h) {
    let byMat = batches.get(unitCyl);
    if (!byMat) batches.set(unitCyl, byMat = new Map());
    let list = byMat.get(mat);
    if (!list) byMat.set(mat, list = []);
    pose.position.set(x, y, z);
    pose.rotation.set(0, 0, 0);
    pose.scale.set(dia, h, dia);
    pose.updateMatrix();
    list.push(pose.matrix.clone());
  }

  const y0 = 1.05; // Unterkante über dem Boden (Wandbefestigungshöhe)
  // Rückplatte und Korpusrahmen
  box(mats.body, 0, y0 + 0.45, 0.03, 1.3, 0.9, 0.05);
  for (const x of [-0.64, 0.64]) box(mats.body, x, y0 + 0.45, 0.22, 0.04, 0.9, 0.4);
  box(mats.body, 0, y0 + 0.02, 0.22, 1.3, 0.04, 0.4);
  box(mats.body, 0, y0 + 0.88, 0.22, 1.3, 0.04, 0.4);

  if (open) {
    // Zwei Böden + Dosenreihe
    for (const y of [y0 + 0.3, y0 + 0.6]) box(mats.steel, 0, y, 0.22, 1.22, 0.025, 0.38);
    for (let i = 0; i < 5; i++) {
      cylY(mats.can, -0.5 + i * 0.25, y0 + 0.39, 0.22, 0.13, 0.16);
      if (i % 2 === 0) cylY(mats.coral, -0.5 + i * 0.25, y0 + 0.69, 0.24, 0.1, 0.12);
    }
    box(mats.ivory, 0.55, y0 + 0.71, 0.2, 0.14, 0.18, 0.16);
  } else {
    // Zwei Türen mit Fugenstreifen, Petrol-Applikation, Griffe
    for (const side of [-1, 1]) {
      box(mats.body, side * 0.325, y0 + 0.45, 0.42, 0.62, 0.84, 0.02);
      box(mats.ink, 0, y0 + 0.45, 0.435, 0.02, 0.84, 0.012);
      box(mats.petrol, side * 0.325, y0 + 0.72, 0.437, 0.54, 0.1, 0.008);
      box(mats.steel, side * 0.1, y0 + 0.45, 0.445, 0.03, 0.14, 0.02);
    }
    // Kleines Etikett auf der linken Tür
    box(mats.ivory, -0.45, y0 + 0.25, 0.438, 0.16, 0.1, 0.006);
    box(mats.coral, -0.45, y0 + 0.21, 0.438, 0.16, 0.015, 0.006);
  }

  for (const [geo, byMat] of batches) {
    for (const [mat, list] of byMat) {
      const mesh = new THREE.InstancedMesh(geo, mat, list.length);
      list.forEach((m, i) => mesh.setMatrixAt(i, m));
      mesh.instanceMatrix.needsUpdate = true;
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      group.add(mesh);
    }
  }
  return group;
}
window.GLUTWERK_ASSETS.wallShelf = createWallShelf;
})();

// ---- melt-crucible.js (createMeltCrucible) ----
(function () {
'use strict';
const THREE = window.THREE;
// Glutwerk 04 – Gusspfanne (Hero-Detail, Ø 1,7 m, Höhe 1,1 m). Ursprung: Boden.
// Gefährdungsträger-Optik: schwere Stahlpfanne mit glühender Metallschmelze
// (emissive), angehoben an vier Ketten (nur Andeutung, keine Kollision).
// Variante a: voll (Schmelze sichtbar), b: leer/aschest hinten.
const unitCyl = new THREE.CylinderGeometry(0.5, 0.5, 1, 18);
const unitBox = new THREE.BoxGeometry(1, 1, 1);

const mats = {
  shell: new THREE.MeshStandardMaterial({ color: 0x2c363b, roughness: 0.58, metalness: 0.6 }),
  rim: new THREE.MeshStandardMaterial({ color: 0x435158, roughness: 0.45, metalness: 0.7 }),
  ink: new THREE.MeshStandardMaterial({ color: 0x07141a, roughness: 0.9 }),
  coral: new THREE.MeshStandardMaterial({ color: 0xff6a3d, roughness: 0.7 }),
  steel: new THREE.MeshStandardMaterial({ color: 0x798892, roughness: 0.5, metalness: 0.6 }),
  melt: new THREE.MeshStandardMaterial({
    color: 0xffdca0, emissive: 0xff6a3d, emissiveIntensity: 1.15, roughness: 0.7,
  }),
  meltHot: new THREE.MeshStandardMaterial({
    color: 0xfff2d8, emissive: 0xff8a4a, emissiveIntensity: 1.6, roughness: 0.6,
  }),
  crust: new THREE.MeshStandardMaterial({ color: 0x40332c, roughness: 0.95 }),
};

function createMeltCrucible(variant = 'a') {
  const group = new THREE.Group();
  group.name = `Glutwerk_Gusspfanne_${variant}`;
  const full = variant !== 'b';

  const batches = new Map();
  const pose = new THREE.Object3D();
  function part(geo, mat, x, y, z, sx, sy, sz, rx = 0, ry = 0) {
    let byMat = batches.get(geo);
    if (!byMat) batches.set(geo, byMat = new Map());
    let list = byMat.get(mat);
    if (!list) byMat.set(mat, list = []);
    pose.position.set(x, y, z);
    pose.rotation.set(rx, ry, 0);
    pose.scale.set(sx, sy, sz);
    pose.updateMatrix();
    list.push(pose.matrix.clone());
  }
  const cyl = (mat, x, y, z, dia, h) => part(unitCyl, mat, x, y, z, dia, h, dia);

  // Pfannenkorpus: konisch, mit Fußring und Tragzapfen
  const shell = new THREE.Mesh(new THREE.CylinderGeometry(0.85, 0.6, 0.95, 18), mats.shell);
  shell.position.y = 0.62;
  shell.castShadow = shell.receiveShadow = true;
  group.add(shell);
  cyl(mats.rim, 0, 1.11, 0, 1.76, 0.09);
  cyl(mats.ink, 0, 0.1, 0, 0.9, 0.14);
  cyl(mats.shell, 0, 0.24, 0, 1.28, 0.14);
  for (const a of [0, Math.PI * 2 / 3, Math.PI * 4 / 3]) {
    part(unitBox, mats.steel, Math.cos(a) * 0.78, 0.9, Math.sin(a) * 0.78,
      0.18, 0.3, 0.18, 0, -a);
    part(unitBox, mats.coral, Math.cos(a) * 0.78, 0.74, Math.sin(a) * 0.78,
      0.16, 0.05, 0.16, 0, -a);
  }
  // Ausgussnase
  part(unitBox, mats.shell, 0, 1.0, 0.86, 0.3, 0.12, 0.34);
  part(unitCyl, mats.rim, 0, 1.05, 0.98, 0.24, 0.08, 0.2);

  // Inhalt
  if (full) {
    cyl(mats.melt, 0, 1.1, 0, 1.6, 0.05);
    // Glutinseln auf der Schmelze
    part(unitCyl, mats.meltHot, 0.3, 1.13, -0.2, 0.5, 0.02, 0.44);
    part(unitCyl, mats.meltHot, -0.35, 1.13, 0.25, 0.34, 0.02, 0.3);
  } else {
    cyl(mats.crust, 0, 1.08, 0, 1.58, 0.04);
    cyl(mats.ink, 0.15, 1.1, -0.1, 0.7, 0.02);
  }

  for (const [geo, byMat] of batches) {
    for (const [mat, list] of byMat) {
      const mesh = new THREE.InstancedMesh(geo, mat, list.length);
      list.forEach((m, i) => mesh.setMatrixAt(i, m));
      mesh.instanceMatrix.needsUpdate = true;
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      group.add(mesh);
    }
  }
  return group;
}
window.GLUTWERK_ASSETS.meltCrucible = createMeltCrucible;
})();

// ---- mesh-grate.js (createMeshGrate) ----
(function () {
'use strict';
const THREE = window.THREE;
// Glutwerk 04 – Gitterrostplatte (1,95 × 1,95 m, Höhe 0,08 m). Ursprung:
// Plattenmitte, Oberkante y = 0,08. Wird als Boden-Deko über Glutrinnen und
// an Übergängen gelegt. Variante a: Rost warm (Korallkante), b: kalt (Petrol).
const unitBox = new THREE.BoxGeometry(1, 1, 1);

const mats = {
  bar: new THREE.MeshStandardMaterial({ color: 0x435158, roughness: 0.5, metalness: 0.65 }),
  ink: new THREE.MeshStandardMaterial({ color: 0x07141a, roughness: 0.9 }),
  edgeA: new THREE.MeshStandardMaterial({ color: 0xff6a3d, roughness: 0.7 }),
  edgeB: new THREE.MeshStandardMaterial({ color: 0x1f6a72, roughness: 0.62, metalness: 0.3 }),
};

function createMeshGrate(variant = 'a') {
  const group = new THREE.Group();
  group.name = `Glutwerk_Gitterrost_${variant}`;
  const edge = variant === 'b' ? mats.edgeB : mats.edgeA;

  const batches = new Map();
  const pose = new THREE.Object3D();
  function box(mat, x, y, z, w, h, d) {
    let byMat = batches.get(unitBox);
    if (!byMat) batches.set(unitBox, byMat = new Map());
    let list = byMat.get(mat);
    if (!list) byMat.set(mat, list = []);
    pose.position.set(x, y, z);
    pose.rotation.set(0, 0, 0);
    pose.scale.set(w, h, d);
    pose.updateMatrix();
    list.push(pose.matrix.clone());
  }

  // Randrahmen (4 Seiten, korall/petrol)
  box(edge, 0, 0.04, -0.955, 1.95, 0.08, 0.09);
  box(edge, 0, 0.04, 0.955, 1.95, 0.08, 0.09);
  box(edge, -0.955, 0.04, 0, 0.09, 0.08, 1.82);
  box(edge, 0.955, 0.04, 0, 0.09, 0.08, 1.82);
  // Querriegel: 11 Träger entlang Z
  for (let i = 0; i < 11; i++) {
    box(mats.bar, -0.8 + i * 0.16, 0.03, 0, 0.09, 0.06, 1.82);
  }
  // Längsstäbe oben (dünn, dicht) und darunter dunkler Boden
  for (let i = 0; i < 15; i++) {
    box(mats.bar, 0, 0.065, -0.85 + i * 0.121, 1.82, 0.015, 0.028);
  }
  box(mats.ink, 0, 0.005, 0, 1.8, 0.01, 1.8);

  for (const [geo, byMat] of batches) {
    for (const [mat, list] of byMat) {
      const mesh = new THREE.InstancedMesh(geo, mat, list.length);
      list.forEach((m, i) => mesh.setMatrixAt(i, m));
      mesh.instanceMatrix.needsUpdate = true;
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      group.add(mesh);
    }
  }
  return group;
}
window.GLUTWERK_ASSETS.meshGrate = createMeshGrate;
})();

// ---- slag-heap.js (createSlagHeap) ----
(function () {
'use strict';
const THREE = window.THREE;
// Glutwerk 04 – Schlackenkegel (Ø ~1,6 m, Höhe 0,55 m). Ursprung: Boden.
// Abgekühlte Schlackenhaufen als Bodendeko an Kanten. Variante a: dunkel
// mit Glutadern (emissive), b: kalt und verwittert.
const unitCyl = new THREE.CylinderGeometry(0.5, 0.5, 1, 7);
const unitBox = new THREE.BoxGeometry(1, 1, 1);
const dodeca = new THREE.DodecahedronGeometry(1, 0);

const mats = {
  slag: new THREE.MeshStandardMaterial({ color: 0x2a2f33, roughness: 0.96 }),
  slagCold: new THREE.MeshStandardMaterial({ color: 0x3c4247, roughness: 0.94 }),
  ember: new THREE.MeshStandardMaterial({
    color: 0xffb36b, emissive: 0xff6a3d, emissiveIntensity: 0.55, roughness: 0.9,
  }),
  ink: new THREE.MeshStandardMaterial({ color: 0x12181c, roughness: 0.97 }),
};

function createSlagHeap(variant = 'a') {
  const group = new THREE.Group();
  group.name = `Glutwerk_Schlacke_${variant}`;
  const cold = variant === 'b';
  const base = cold ? mats.slagCold : mats.slag;

  const batches = new Map();
  const pose = new THREE.Object3D();
  function part(geo, mat, x, y, z, sx, sy, sz, rx = 0, ry = 0, rz = 0) {
    let byMat = batches.get(geo);
    if (!byMat) batches.set(geo, byMat = new Map());
    let list = byMat.get(mat);
    if (!list) byMat.set(mat, list = []);
    pose.position.set(x, y, z);
    pose.rotation.set(rx, ry, rz);
    pose.scale.set(sx, sy, sz);
    pose.updateMatrix();
    list.push(pose.matrix.clone());
  }

  // Hauptkegel (unregelmäßig skaliert) + zwei Nebenkegel
  part(dodeca, base, 0, 0.2, 0, 0.85, 0.55, 0.8, 0.2, 0.4, 0.1);
  part(dodeca, base, 0.45, 0.13, 0.25, 0.5, 0.28, 0.45, -0.3, 1.2, 0.2);
  part(dodeca, base, -0.4, 0.11, -0.3, 0.42, 0.24, 0.4, 0.5, 2.1, -0.4);
  // Kleine Splitter drumherum
  part(dodeca, mats.ink, 0.7, 0.05, -0.35, 0.16, 0.1, 0.18, 0.1, 0.3, 0.6);
  part(dodeca, mats.ink, -0.62, 0.05, 0.4, 0.14, 0.09, 0.16, -0.2, 1.7, 0.3);
  // Glutader (nur Variante a): flache leuchtende Platte im Hauptkegel
  if (!cold) {
    part(unitCyl, mats.ember, 0.05, 0.31, 0.05, 0.42, 0.02, 0.3, 0, 0.3, 0);
    part(unitBox, mats.ember, -0.25, 0.2, 0.32, 0.2, 0.02, 0.08, 0, 0.7, 0.15);
  }

  for (const [geo, byMat] of batches) {
    for (const [mat, list] of byMat) {
      const mesh = new THREE.InstancedMesh(geo, mat, list.length);
      list.forEach((m, i) => mesh.setMatrixAt(i, m));
      mesh.instanceMatrix.needsUpdate = true;
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      group.add(mesh);
    }
  }
  return group;
}
window.GLUTWERK_ASSETS.slagHeap = createSlagHeap;
})();

// ---- molten-channel.js (createMoltenChannel) ----
(function () {
'use strict';
const THREE = window.THREE;
// Glutwerk 04 – Gussrinne (3 m lang, 0,5 m breit). Ursprung: Bodenmitte,
// Länge entlang X. Überkopf getragene Stahlablaufrinne mit glühendem
// Lauf. Variante a: laufend (glühender Kern), b: erloschen/verkrustet.
const unitBox = new THREE.BoxGeometry(1, 1, 1);

const mats = {
  steel: new THREE.MeshStandardMaterial({ color: 0x435158, roughness: 0.48, metalness: 0.68 }),
  frame: new THREE.MeshStandardMaterial({ color: 0x2c363b, roughness: 0.6, metalness: 0.5 }),
  ink: new THREE.MeshStandardMaterial({ color: 0x07141a, roughness: 0.9 }),
  coral: new THREE.MeshStandardMaterial({ color: 0xff6a3d, roughness: 0.7 }),
  glow: new THREE.MeshStandardMaterial({
    color: 0xffdca0, emissive: 0xff6a3d, emissiveIntensity: 1.2, roughness: 0.7,
  }),
  glowBright: new THREE.MeshStandardMaterial({
    color: 0xfff2d8, emissive: 0xff8a4a, emissiveIntensity: 1.7, roughness: 0.6,
  }),
  crust: new THREE.MeshStandardMaterial({ color: 0x40332c, roughness: 0.95 }),
};

function createMoltenChannel(variant = 'a') {
  const group = new THREE.Group();
  group.name = `Glutwerk_Gussrinne_${variant}`;
  const hot = variant !== 'b';
  const y = 1.15; // Rinne schwebt auf Stützen

  const batches = new Map();
  const pose = new THREE.Object3D();
  function box(mat, x, y, z, w, h, d, ry = 0, rz = 0) {
    let byMat = batches.get(unitBox);
    if (!byMat) batches.set(unitBox, byMat = new Map());
    let list = byMat.get(mat);
    if (!list) byMat.set(mat, list = []);
    pose.position.set(x, y, z);
    pose.rotation.set(0, ry, rz);
    pose.scale.set(w, h, d);
    pose.updateMatrix();
    list.push(pose.matrix.clone());
  }

  // Rinne: U-Profil aus drei Wänden
  box(mats.steel, 0, y, -0.22, 3.0, 0.3, 0.05);
  box(mats.steel, 0, y, 0.22, 3.0, 0.3, 0.05);
  box(mats.steel, 0, y - 0.13, 0, 3.0, 0.05, 0.44);
  // Außenrippen
  for (const x of [-1.35, -0.45, 0.45, 1.35]) {
    box(mats.frame, x, y, -0.25, 0.08, 0.34, 0.04);
    box(mats.frame, x, y, 0.25, 0.08, 0.34, 0.04);
  }
  // Inhalt
  if (hot) {
    box(mats.glow, 0, y - 0.1, 0, 2.94, 0.05, 0.36);
    // helle Strömungsinseln
    box(mats.glowBright, -0.8, y - 0.072, 0.03, 0.7, 0.012, 0.24);
    box(mats.glowBright, 0.5, y - 0.072, -0.04, 0.9, 0.012, 0.2);
    // Tropffleck unter der Rinne
    box(mats.glow, 1.2, 0.012, 0.1, 0.5, 0.012, 0.3);
  } else {
    box(mats.crust, 0, y - 0.1, 0, 2.9, 0.06, 0.36);
    box(mats.ink, 0.4, y - 0.06, 0.05, 1.0, 0.03, 0.2);
  }
  // Stützen: zwei A-Beine mit Fußplatte
  for (const x of [-1.1, 1.1]) {
    box(mats.frame, x, y / 2, -0.16, 0.09, y, 0.09, 0, 0.12);
    box(mats.frame, x, y / 2, 0.16, 0.09, y, 0.09, 0, -0.12);
    box(mats.frame, x, 0.03, 0, 0.34, 0.06, 0.42);
  }
  // Warnband an den Stützen
  for (const x of [-1.1, 1.1]) box(mats.coral, x, 0.35, 0, 0.1, 0.12, 0.14);

  for (const [geo, byMat] of batches) {
    for (const [mat, list] of byMat) {
      const mesh = new THREE.InstancedMesh(geo, mat, list.length);
      list.forEach((m, i) => mesh.setMatrixAt(i, m));
      mesh.instanceMatrix.needsUpdate = true;
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      group.add(mesh);
    }
  }
  return group;
}
window.GLUTWERK_ASSETS.moltenChannel = createMoltenChannel;
})();

// ---- mold-rack.js (createMoldRack) ----
(function () {
'use strict';
const THREE = window.THREE;
// Glutwerk 04 – Formenregal (2,4 × 0,7 m, Höhe 1,7 m). Ursprung: Boden.
// Schweres Stellregal mit Gussformen (Kokillen). Variante a: voll bestückt,
// b: halb leer mit Umzugskistchen.
const unitBox = new THREE.BoxGeometry(1, 1, 1);
const unitCyl = new THREE.CylinderGeometry(0.5, 0.5, 1, 10);

const mats = {
  frame: new THREE.MeshStandardMaterial({ color: 0x2c363b, roughness: 0.58, metalness: 0.55 }),
  steel: new THREE.MeshStandardMaterial({ color: 0x798892, roughness: 0.5, metalness: 0.6 }),
  mold: new THREE.MeshStandardMaterial({ color: 0x3c4247, roughness: 0.9 }),
  moldInk: new THREE.MeshStandardMaterial({ color: 0x1a2126, roughness: 0.92 }),
  coral: new THREE.MeshStandardMaterial({ color: 0xff6a3d, roughness: 0.72 }),
  petrol: new THREE.MeshStandardMaterial({ color: 0x1f6a72, roughness: 0.6, metalness: 0.3 }),
  wood: new THREE.MeshStandardMaterial({ color: 0x6e5a44, roughness: 0.93 }),
  ink: new THREE.MeshStandardMaterial({ color: 0x07141a, roughness: 0.9 }),
};

function createMoldRack(variant = 'a') {
  const group = new THREE.Group();
  group.name = `Glutwerk_Formenregal_${variant}`;
  const full = variant !== 'b';

  const batches = new Map();
  const pose = new THREE.Object3D();
  function box(mat, x, y, z, w, h, d, ry = 0) {
    let byMat = batches.get(unitBox);
    if (!byMat) batches.set(unitBox, byMat = new Map());
    let list = byMat.get(mat);
    if (!list) byMat.set(mat, list = []);
    pose.position.set(x, y, z);
    pose.rotation.set(0, ry, 0);
    pose.scale.set(w, h, d);
    pose.updateMatrix();
    list.push(pose.matrix.clone());
  }
  function cylY(mat, x, y, z, dia, h) {
    let byMat = batches.get(unitCyl);
    if (!byMat) batches.set(unitCyl, byMat = new Map());
    let list = byMat.get(mat);
    if (!list) byMat.set(mat, list = []);
    pose.position.set(x, y, z);
    pose.rotation.set(0, 0, 0);
    pose.scale.set(dia, h, dia);
    pose.updateMatrix();
    list.push(pose.matrix.clone());
  }

  // Gestell: zwei Rahmen + drei Böden
  for (const x of [-1.15, 1.15]) {
    for (const z of [-0.3, 0.3]) box(mats.frame, x, 0.85, z, 0.1, 1.7, 0.1);
  }
  box(mats.frame, 0, 1.45, -0.3, 2.4, 0.08, 0.06);
  for (const y of [0.12, 0.75, 1.4]) box(mats.steel, 0, y, 0, 2.4, 0.07, 0.7);

  // Kokillen: stehende Zylinder-Formen mit dunkler Öffnung oben
  function mold(x, y, dia, h) {
    cylY(mats.mold, x, y + h / 2, 0, dia, h);
    cylY(mats.moldInk, x, y + h + 0.012, 0, dia * 0.6, 0.025);
    cylY(mats.mold, x, y + h * 0.55, 0, dia * 1.12, 0.05);
  }

  if (full) {
    mold(-0.85, 0.19, 0.34, 0.5);
    mold(-0.4, 0.19, 0.3, 0.44);
    mold(0.1, 0.19, 0.36, 0.52);
    mold(0.62, 0.19, 0.28, 0.4);
    mold(-0.6, 0.82, 0.3, 0.46);
    mold(0.0, 0.82, 0.32, 0.5);
    mold(0.7, 0.82, 0.26, 0.38);
    // Korall-Markierungsringe
    cylY(mats.coral, 0.1, 0.2, 0, 0.4, 0.03);
    cylY(mats.coral, -0.6, 0.83, 0, 0.35, 0.03);
  } else {
    mold(-0.7, 0.19, 0.34, 0.5);
    mold(0.35, 0.19, 0.3, 0.44);
    box(mats.wood, 0.75, 0.98, 0, 0.55, 0.42, 0.5);
    box(mats.wood, 0.75, 1.2, 0, 0.6, 0.03, 0.54);
    cylY(mats.petrol, -0.2, 0.85, 0, 0.22, 0.3);
  }
  // Blechdose unten
  box(mats.ink, 1.0, 0.16, 0.1, 0.2, 0.16, 0.2);

  for (const [geo, byMat] of batches) {
    for (const [mat, list] of byMat) {
      const mesh = new THREE.InstancedMesh(geo, mat, list.length);
      list.forEach((m, i) => mesh.setMatrixAt(i, m));
      mesh.instanceMatrix.needsUpdate = true;
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      group.add(mesh);
    }
  }
  return group;
}
window.GLUTWERK_ASSETS.moldRack = createMoldRack;
})();

window.GLUTWERK_READY = true;
try { window.dispatchEvent(new Event('glutwerk-assets-ready')); } catch (_) {}
})(window);
