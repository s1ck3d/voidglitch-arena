import * as THREE from 'three';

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

export function createWallPanel(variant = 'a') {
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
