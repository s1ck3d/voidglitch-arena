import * as THREE from 'three';

// Glutwerk 04 – Kistenstapel (2–3 Werkstattkisten). Ursprung: Bodenmitte.
// Variante a: 2 Kisten versetzt, b: 3 Kisten turmartig mit Gurtband.
const unitBox = new THREE.BoxGeometry(1, 1, 1);

const mats = {
  wood: new THREE.MeshStandardMaterial({ color: 0x6e5a44, roughness: 0.94 }),
  woodDark: new THREE.MeshStandardMaterial({ color: 0x4a3c30, roughness: 0.95 }),
  edge: new THREE.MeshStandardMaterial({ color: 0x2c363b, roughness: 0.7, metalness: 0.4 }),
  stencil: new THREE.MeshStandardMaterial({ color: 0xffb36b, roughness: 0.85 }),
  coral: new THREE.MeshStandardMaterial({ color: 0xff6a3d, roughness: 0.75 }),
  ink: new THREE.MeshStandardMaterial({ color: 0x07141a, roughness: 0.9 }),
  strap: new THREE.MeshStandardMaterial({ color: 0x1f6a72, roughness: 0.9 }),
};

export function createCrateStack(variant = 'a') {
  const group = new THREE.Group();
  group.name = `Glutwerk_Kistenstapel_${variant}`;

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

  // Eine Kiste: 1,1 × 0,7 × 0,8 m mit Scharnierleisten und Stencil-Fleck.
  function crate(cx, cy, cz, ry) {
    const s = 0.06; // Leistenstärke
    box(mats.wood, cx, cy, cz, 1.1, 0.7, 0.8, ry);
    // Dunkle Kantenleisten (vertikal)
    for (const dx of [-0.52, 0.52]) {
      for (const dz of [-0.37, 0.37]) {
        const wx = Math.cos(ry) * dx + Math.sin(ry) * dz;
        const wz = -Math.sin(ry) * dx + Math.cos(ry) * dz;
        box(mats.woodDark, cx + wx, cy, cz + wz, 0.07, 0.72, 0.07, ry);
      }
    }
    // Deckel- und Bodenleiste
    box(mats.woodDark, cx, cy + 0.34, cz, 1.12, 0.05, 0.82, ry);
    box(mats.woodDark, cx, cy - 0.34, cz, 1.12, 0.05, 0.82, ry);
    // Stencil-Koralle vorn (klein, rechteckig, wie ein Sprühstempel)
    const fx = Math.sin(ry) * 0.41, fz = Math.cos(ry) * 0.41;
    box(mats.stencil, cx + fx * 0.6, cy + 0.05, cz + fz * 0.6, 0.22, 0.14, 0.005, ry);
  }

  if (variant === 'b') {
    crate(0, 0.35, 0, 0.06);
    crate(-0.05, 1.05, 0.02, -0.12);
    crate(0.03, 1.75, 0, 0.22);
    // Gurtband um den Turm
    box(mats.strap, 0, 1.02, 0.42, 1.2, 0.09, 0.02);
    box(mats.strap, 0, 1.02, -0.42, 1.2, 0.09, 0.02);
    box(mats.strap, 0, 1.72, 0.4, 1.18, 0.08, 0.02);
  } else {
    crate(0, 0.35, 0, 0.14);
    crate(0.12, 1.05, -0.06, -0.28);
    box(mats.coral, 0.42, 0.38, 0.42, 0.05, 0.55, 0.05); // Kantenmarkierung
  }
  // Blechdose und Schmutzfleck daneben als Kleinteil
  box(mats.ink, -0.72, 0.05, 0.34, 0.16, 0.1, 0.16, 0.4);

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
