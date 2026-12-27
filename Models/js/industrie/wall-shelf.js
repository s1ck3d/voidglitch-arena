import * as THREE from 'three';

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

export function createWallShelf(variant = 'a') {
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
