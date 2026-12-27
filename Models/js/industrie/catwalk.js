import * as THREE from 'three';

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

export function createCatwalk(variant = 'a') {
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
