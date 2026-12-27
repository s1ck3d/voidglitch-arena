import * as THREE from 'three';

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

export function createLaserEmitter(variant = 'a') {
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
