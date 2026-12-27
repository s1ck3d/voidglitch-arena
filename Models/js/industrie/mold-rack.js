import * as THREE from 'three';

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

export function createMoldRack(variant = 'a') {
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
