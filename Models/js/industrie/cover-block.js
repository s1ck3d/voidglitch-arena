import * as THREE from 'three';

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

export function createCoverBlock(variant = 'a') {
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
