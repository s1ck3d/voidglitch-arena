import * as THREE from 'three';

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

export function createContainer(variant = 'a') {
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
