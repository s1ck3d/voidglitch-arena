import * as THREE from 'three';

// Nachtprobe – Stehleuchte (Ø 0,42 m, Höhe 1,72 m). Ursprung: Boden.
// Art-déco-Standlaterne: Messingschaft, geschwungene Füße, opale Kugel mit
// warmem Emissive. Variante a: warmes Bernstein, b: kühles Mintweiß.
const unitBox = new THREE.BoxGeometry(1, 1, 1);
const unitCyl = new THREE.CylinderGeometry(0.5, 0.5, 1, 12);

const mats = {
  brass: new THREE.MeshStandardMaterial({ color: 0xb4874b, metalness: 0.74, roughness: 0.42 }),
  dark: new THREE.MeshStandardMaterial({ color: 0x2c2730, roughness: 0.7, metalness: 0.2 }),
  ink: new THREE.MeshStandardMaterial({ color: 0x1a1720, roughness: 0.9 }),
  glassA: new THREE.MeshStandardMaterial({
    color: 0xffe9ce, emissive: 0xffb36b, emissiveIntensity: 0.75, roughness: 0.55,
  }),
  glassB: new THREE.MeshStandardMaterial({
    color: 0xe9fff4, emissive: 0x6fc9a8, emissiveIntensity: 0.6, roughness: 0.55,
  }),
};

export function createLeuchtkugel(variant = 'a') {
  const group = new THREE.Group();
  group.name = `Nachtprobe_Stehleuchte_${variant}`;
  const glass = variant === 'b' ? mats.glassB : mats.glassA;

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

  // Drei geschwungene Füße + Fußring
  for (let i = 0; i < 3; i++) {
    const a = (i / 3) * Math.PI * 2;
    box(mats.brass, Math.cos(a) * 0.13, 0.12, Math.sin(a) * 0.13,
      0.035, 0.24, 0.035, -a, 0.28 * Math.sin(a + 1.2));
  }
  cylY(mats.brass, 0, 0.02, 0, 0.3, 0.04);
  // Schaft mit Wulstringen
  cylY(mats.brass, 0, 0.55, 0, 0.05, 1.05);
  cylY(mats.dark, 0, 0.38, 0, 0.09, 0.05);
  cylY(mats.dark, 0, 0.85, 0, 0.09, 0.05);
  cylY(mats.brass, 0, 1.12, 0, 0.08, 0.06);
  // Opalkugel mit Messingkappe oben und Fassungsring
  const ball = new THREE.Mesh(new THREE.SphereGeometry(0.2, 18, 14), glass);
  ball.position.y = 1.42;
  group.add(ball);
  cylY(mats.brass, 0, 1.24, 0, 0.12, 0.05);
  cylY(mats.brass, 0, 1.64, 0, 0.07, 0.07);
  cylY(mats.brass, 0, 1.7, 0, 0.11, 0.04);
  // Lichtziel-Andeutung: flacher Messingteller unter der Kugel
  cylY(mats.ink, 0, 1.2, 0, 0.14, 0.02);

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
