import * as THREE from 'three';

// Glutwerk 04 – Gussrinne (3 m lang, 0,5 m breit). Ursprung: Bodenmitte,
// Länge entlang X. Überkopf getragene Stahlablaufrinne mit glühendem
// Lauf. Variante a: laufend (glühender Kern), b: erloschen/verkrustet.
const unitBox = new THREE.BoxGeometry(1, 1, 1);

const mats = {
  steel: new THREE.MeshStandardMaterial({ color: 0x435158, roughness: 0.48, metalness: 0.68 }),
  frame: new THREE.MeshStandardMaterial({ color: 0x2c363b, roughness: 0.6, metalness: 0.5 }),
  ink: new THREE.MeshStandardMaterial({ color: 0x07141a, roughness: 0.9 }),
  coral: new THREE.MeshStandardMaterial({ color: 0xff6a3d, roughness: 0.7 }),
  glow: new THREE.MeshStandardMaterial({
    color: 0xffdca0, emissive: 0xff6a3d, emissiveIntensity: 1.2, roughness: 0.7,
  }),
  glowBright: new THREE.MeshStandardMaterial({
    color: 0xfff2d8, emissive: 0xff8a4a, emissiveIntensity: 1.7, roughness: 0.6,
  }),
  crust: new THREE.MeshStandardMaterial({ color: 0x40332c, roughness: 0.95 }),
};

export function createMoltenChannel(variant = 'a') {
  const group = new THREE.Group();
  group.name = `Glutwerk_Gussrinne_${variant}`;
  const hot = variant !== 'b';
  const y = 1.15; // Rinne schwebt auf Stützen

  const batches = new Map();
  const pose = new THREE.Object3D();
  function box(mat, x, y, z, w, h, d, ry = 0, rz = 0) {
    let byMat = batches.get(unitBox);
    if (!byMat) batches.set(unitBox, byMat = new Map());
    let list = byMat.get(mat);
    if (!list) byMat.set(mat, list = []);
    pose.position.set(x, y, z);
    pose.rotation.set(0, ry, rz);
    pose.scale.set(w, h, d);
    pose.updateMatrix();
    list.push(pose.matrix.clone());
  }

  // Rinne: U-Profil aus drei Wänden
  box(mats.steel, 0, y, -0.22, 3.0, 0.3, 0.05);
  box(mats.steel, 0, y, 0.22, 3.0, 0.3, 0.05);
  box(mats.steel, 0, y - 0.13, 0, 3.0, 0.05, 0.44);
  // Außenrippen
  for (const x of [-1.35, -0.45, 0.45, 1.35]) {
    box(mats.frame, x, y, -0.25, 0.08, 0.34, 0.04);
    box(mats.frame, x, y, 0.25, 0.08, 0.34, 0.04);
  }
  // Inhalt
  if (hot) {
    box(mats.glow, 0, y - 0.1, 0, 2.94, 0.05, 0.36);
    // helle Strömungsinseln
    box(mats.glowBright, -0.8, y - 0.072, 0.03, 0.7, 0.012, 0.24);
    box(mats.glowBright, 0.5, y - 0.072, -0.04, 0.9, 0.012, 0.2);
    // Tropffleck unter der Rinne
    box(mats.glow, 1.2, 0.012, 0.1, 0.5, 0.012, 0.3);
  } else {
    box(mats.crust, 0, y - 0.1, 0, 2.9, 0.06, 0.36);
    box(mats.ink, 0.4, y - 0.06, 0.05, 1.0, 0.03, 0.2);
  }
  // Stützen: zwei A-Beine mit Fußplatte
  for (const x of [-1.1, 1.1]) {
    box(mats.frame, x, y / 2, -0.16, 0.09, y, 0.09, 0, 0.12);
    box(mats.frame, x, y / 2, 0.16, 0.09, y, 0.09, 0, -0.12);
    box(mats.frame, x, 0.03, 0, 0.34, 0.06, 0.42);
  }
  // Warnband an den Stützen
  for (const x of [-1.1, 1.1]) box(mats.coral, x, 0.35, 0, 0.1, 0.12, 0.14);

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
