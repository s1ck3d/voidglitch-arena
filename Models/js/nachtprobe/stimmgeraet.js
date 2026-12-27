import * as THREE from 'three';

// Nachtprobe – Stimmgerät-Wagen (0,9 × 0,5 m, Höhe 0,85 m). Ursprung: Boden.
// Rollbarer Techniker-Wagen mit Stimmgerät (leuchtendes Zifferblatt) und
// Kabelrolle. Variante a: mit leuchtendem Display, b: abgeschaltet.
const unitBox = new THREE.BoxGeometry(1, 1, 1);
const unitCyl = new THREE.CylinderGeometry(0.5, 0.5, 1, 14);

const mats = {
  body: new THREE.MeshStandardMaterial({ color: 0x2c2730, roughness: 0.7, metalness: 0.2 }),
  brass: new THREE.MeshStandardMaterial({ color: 0xb4874b, metalness: 0.7, roughness: 0.45 }),
  ink: new THREE.MeshStandardMaterial({ color: 0x1a1720, roughness: 0.88 }),
  ivory: new THREE.MeshStandardMaterial({ color: 0xe1d2c3, roughness: 0.7 }),
  screenOn: new THREE.MeshStandardMaterial({
    color: 0x9be3c8, emissive: 0x51b79a, emissiveIntensity: 0.85, roughness: 0.5,
  }),
  screenOff: new THREE.MeshStandardMaterial({ color: 0x232830, roughness: 0.6 }),
  cable: new THREE.MeshStandardMaterial({ color: 0x14121a, roughness: 0.95 }),
  wheel: new THREE.MeshStandardMaterial({ color: 0x28242c, roughness: 0.8 }),
};

export function createStimmgeraet(variant = 'a') {
  const group = new THREE.Group();
  group.name = `Nachtprobe_Stimmgerät_${variant}`;
  const on = variant !== 'b';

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

  // Wagenkorpus mit Arbeitsplatte
  box(mats.body, 0, 0.72, 0, 0.9, 0.56, 0.5);
  box(mats.brass, 0, 1.01, 0, 0.94, 0.03, 0.54);
  box(mats.ink, 0, 0.5, -0.12, 0.84, 0.3, 0.02); // Rückwand-Inlay
  // Rollen
  for (const x of [-0.36, 0.36]) {
    for (const z of [-0.17, 0.17]) cylY(mats.wheel, x, 0.06, z, 0.12, 0.04);
  }
  box(mats.brass, 0, 0.08, -0.22, 0.8, 0.03, 0.03);
  box(mats.brass, 0, 0.08, 0.22, 0.8, 0.03, 0.03);
  // Stimmgerät: Gehäuse, Zifferblatt, Zeiger
  box(mats.ink, -0.24, 1.14, 0.02, 0.34, 0.2, 0.2);
  box(on ? mats.screenOn : mats.screenOff, -0.24, 1.155, 0.125, 0.26, 0.13, 0.01);
  box(mats.ivory, -0.24, 1.16, 0.132, 0.02, 0.1, 0.005, 0, 0); // Zeiger
  box(mats.brass, -0.24, 1.25, 0.02, 0.36, 0.02, 0.22);
  // Kabelrolle auf der Platte, Kabel läuft über die Kante
  cylY(mats.brass, 0.22, 1.08, -0.05, 0.2, 0.1);
  cylY(mats.cable, 0.22, 1.08, -0.05, 0.14, 0.11);
  cylY(mats.brass, 0.22, 1.13, -0.05, 0.04, 0.12);
  box(mats.cable, 0.3, 1.02, 0.16, 0.03, 0.02, 0.36, 0.6);
  box(mats.cable, 0.12, 0.9, 0.32, 0.03, 0.24, 0.03, 0, 0.3);
  // Mikrofonständer-Andeutung: Fuß + Stab + Kapsel
  cylY(mats.ink, 0.32, 0.03, -0.28, 0.22, 0.06);
  box(mats.brass, 0.28, 0.5, -0.3, 0.025, 0.95, 0.025, 0, 0.08);
  cylY(mats.ink, 0.24, 1.0, -0.31, 0.06, 0.1);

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
