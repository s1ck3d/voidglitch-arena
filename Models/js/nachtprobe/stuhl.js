import * as THREE from 'three';

// Nachtprobe – Samtstuhl (0,52 × 0,55 m, Höhe 0,98 m). Ursprung: Bodenmitte.
// Gepolsteter Theatersessel mit Messingfüßen. Variante a: Aubergine,
// b: Petrolgrün.
const unitBox = new THREE.BoxGeometry(1, 1, 1);
const unitCyl = new THREE.CylinderGeometry(0.5, 0.5, 1, 10);

const mats = {
  fabricA: new THREE.MeshStandardMaterial({ color: 0x4a2c44, roughness: 0.94 }),
  fabricB: new THREE.MeshStandardMaterial({ color: 0x2c4a42, roughness: 0.94 }),
  cushion: new THREE.MeshStandardMaterial({ color: 0x38212f, roughness: 0.97 }),
  brass: new THREE.MeshStandardMaterial({ color: 0xb4874b, metalness: 0.72, roughness: 0.45 }),
  ink: new THREE.MeshStandardMaterial({ color: 0x221e26, roughness: 0.9 }),
};

export function createStuhl(variant = 'a') {
  const group = new THREE.Group();
  group.name = `Nachtprobe_Stuhl_${variant}`;
  const fabric = variant === 'b' ? mats.fabricB : mats.fabricA;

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

  // Vier gedrechselte Messingfüße
  for (const x of [-0.2, 0.2]) {
    for (const z of [-0.2, 0.2]) {
      cylY(mats.brass, x, 0.21, z, 0.045, 0.42);
      cylY(mats.ink, x, 0.015, z, 0.06, 0.03);
    }
  }
  // Sitzrahmen und Polster
  box(mats.ink, 0, 0.44, 0, 0.52, 0.06, 0.5);
  box(fabric, 0, 0.5, 0, 0.48, 0.1, 0.46);
  // Rückenlehne, leicht geneigt
  box(fabric, 0, 0.76, -0.22, 0.48, 0.56, 0.1, 0, 0.1);
  box(mats.ink, 0, 0.47, -0.235, 0.5, 0.09, 0.12, 0, 0.1);
  // Zierknauf oben auf der Lehne
  cylY(mats.brass, 0, 1.05, -0.25, 0.035, 0.05);
  // Armlehnen (Messingbögen als Boxen angedeutet)
  for (const x of [-0.235, 0.235]) {
    box(mats.brass, x, 0.63, 0.02, 0.04, 0.05, 0.4);
    box(mats.ink, x, 0.55, -0.17, 0.04, 0.18, 0.05, 0, 0.1);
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
