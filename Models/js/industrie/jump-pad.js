import * as THREE from 'three';

export function createJumpPad(variant = 'a') {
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
