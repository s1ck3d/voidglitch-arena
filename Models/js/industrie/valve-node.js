import * as THREE from 'three';

// Glutwerk 04 – Ventilstation (1,0 × 0,5 m, Höhe 1,25 m). Ursprung: Boden.
// Stehendes Rohr mit Flansch, Handrad und Manometer. Variante a: Handrad
// korall, b: Handrad petrol mit Doppelleitung.
const unitBox = new THREE.BoxGeometry(1, 1, 1);
const unitCyl = new THREE.CylinderGeometry(0.5, 0.5, 1, 12);
const torusGeo = new THREE.TorusGeometry(1, 0.09, 8, 20);

const mats = {
  steel: new THREE.MeshStandardMaterial({ color: 0x798892, roughness: 0.48, metalness: 0.62 }),
  frame: new THREE.MeshStandardMaterial({ color: 0x2c363b, roughness: 0.6, metalness: 0.55 }),
  ink: new THREE.MeshStandardMaterial({ color: 0x07141a, roughness: 0.9 }),
  coral: new THREE.MeshStandardMaterial({ color: 0xff6a3d, roughness: 0.68 }),
  petrol: new THREE.MeshStandardMaterial({ color: 0x1f6a72, roughness: 0.58, metalness: 0.4 }),
  ivory: new THREE.MeshStandardMaterial({ color: 0xf3efe2, roughness: 0.8 }),
};

export function createValveNode(variant = 'a') {
  const group = new THREE.Group();
  group.name = `Glutwerk_Ventil_${variant}`;
  const wheelMat = variant === 'b' ? mats.petrol : mats.coral;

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

  // Standfuß
  box(mats.frame, 0, 0.05, 0, 0.9, 0.1, 0.5);
  box(mats.frame, 0, 0.12, 0, 0.4, 0.08, 0.4);
  // Aufgehendes Rohr mit Flanschen
  cylY(mats.steel, 0, 0.72, 0, 0.19, 1.14);
  cylY(mats.frame, 0, 0.2, 0, 0.26, 0.07);
  cylY(mats.frame, 0, 1.18, 0, 0.26, 0.07);
  // Ventilgehäuse
  cylY(wheelMat, 0, 1.02, 0, 0.3, 0.16);
  // Handrad (Torus, frontal stehend), Speichen
  const wheel = new THREE.Mesh(torusGeo, wheelMat);
  wheel.scale.set(0.17, 0.17, 0.8);
  wheel.rotation.x = Math.PI / 2;
  wheel.position.y = 1.3;
  wheel.castShadow = true;
  group.add(wheel);
  for (let i = 0; i < 3; i++) {
    const a = (i / 3) * Math.PI * 2;
    box(mats.frame, Math.cos(a) * 0.11, 1.3, Math.sin(a) * 0.11, 0.2, 0.025, 0.025, -a);
  }
  box(mats.frame, 0, 1.28, 0, 0.05, 0.1, 0.05);
  // Manometer mit Elfenbeinring
  cylY(mats.ink, 0.24, 1.35, 0.02, 0.11, 0.05);
  cylY(mats.ivory, 0.24, 1.39, 0.02, 0.09, 0.015);

  if (variant === 'b') {
    // Zweite Leitung, abknickend zur Seite
    cylY(mats.steel, 0.42, 0.6, 0, 0.13, 1.0);
    box(mats.steel, 0.24, 1.1, 0, 0.4, 0.13, 0.13);
    cylY(mats.frame, 0.42, 1.14, 0, 0.19, 0.06);
  } else {
    // Warnstreifen am Fuß
    box(mats.coral, 0, 0.09, 0.26, 0.5, 0.04, 0.02);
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
