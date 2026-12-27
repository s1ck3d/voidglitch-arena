import * as THREE from 'three';

// Glutwerk 04 – Gitterrostplatte (1,95 × 1,95 m, Höhe 0,08 m). Ursprung:
// Plattenmitte, Oberkante y = 0,08. Wird als Boden-Deko über Glutrinnen und
// an Übergängen gelegt. Variante a: Rost warm (Korallkante), b: kalt (Petrol).
const unitBox = new THREE.BoxGeometry(1, 1, 1);

const mats = {
  bar: new THREE.MeshStandardMaterial({ color: 0x435158, roughness: 0.5, metalness: 0.65 }),
  ink: new THREE.MeshStandardMaterial({ color: 0x07141a, roughness: 0.9 }),
  edgeA: new THREE.MeshStandardMaterial({ color: 0xff6a3d, roughness: 0.7 }),
  edgeB: new THREE.MeshStandardMaterial({ color: 0x1f6a72, roughness: 0.62, metalness: 0.3 }),
};

export function createMeshGrate(variant = 'a') {
  const group = new THREE.Group();
  group.name = `Glutwerk_Gitterrost_${variant}`;
  const edge = variant === 'b' ? mats.edgeB : mats.edgeA;

  const batches = new Map();
  const pose = new THREE.Object3D();
  function box(mat, x, y, z, w, h, d) {
    let byMat = batches.get(unitBox);
    if (!byMat) batches.set(unitBox, byMat = new Map());
    let list = byMat.get(mat);
    if (!list) byMat.set(mat, list = []);
    pose.position.set(x, y, z);
    pose.rotation.set(0, 0, 0);
    pose.scale.set(w, h, d);
    pose.updateMatrix();
    list.push(pose.matrix.clone());
  }

  // Randrahmen (4 Seiten, korall/petrol)
  box(edge, 0, 0.04, -0.955, 1.95, 0.08, 0.09);
  box(edge, 0, 0.04, 0.955, 1.95, 0.08, 0.09);
  box(edge, -0.955, 0.04, 0, 0.09, 0.08, 1.82);
  box(edge, 0.955, 0.04, 0, 0.09, 0.08, 1.82);
  // Querriegel: 11 Träger entlang Z
  for (let i = 0; i < 11; i++) {
    box(mats.bar, -0.8 + i * 0.16, 0.03, 0, 0.09, 0.06, 1.82);
  }
  // Längsstäbe oben (dünn, dicht) und darunter dunkler Boden
  for (let i = 0; i < 15; i++) {
    box(mats.bar, 0, 0.065, -0.85 + i * 0.121, 1.82, 0.015, 0.028);
  }
  box(mats.ink, 0, 0.005, 0, 1.8, 0.01, 1.8);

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
