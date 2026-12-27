import * as THREE from 'three';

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

export function createPipeRun(options = {}) {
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
