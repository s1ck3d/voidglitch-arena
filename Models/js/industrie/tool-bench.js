import * as THREE from 'three';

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

export function createToolBench(variant = 'a') {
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
