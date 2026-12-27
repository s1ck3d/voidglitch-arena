import * as THREE from 'three';

// Nachtprobe – Notenständer (0,5 × 0,4 m, Höhe 1,25 m). Ursprung: Boden.
// Orchesterpult mit Messingrohr, Neigungsmechanik und abgeknickter
// Notenablage. Variante a: Ablage leer, b: mit Notenblatt.
const unitBox = new THREE.BoxGeometry(1, 1, 1);
const unitCyl = new THREE.CylinderGeometry(0.5, 0.5, 1, 10);

const mats = {
  brass: new THREE.MeshStandardMaterial({ color: 0xb4874b, metalness: 0.72, roughness: 0.45 }),
  ink: new THREE.MeshStandardMaterial({ color: 0x1a1720, roughness: 0.88 }),
  dark: new THREE.MeshStandardMaterial({ color: 0x2c2730, roughness: 0.72 }),
  paper: new THREE.MeshStandardMaterial({ color: 0xe1d2c3, roughness: 0.85 }),
};

export function createNotenstaender(variant = 'a') {
  const group = new THREE.Group();
  group.name = `Nachtprobe_Notenständer_${variant}`;

  const batches = new Map();
  const pose = new THREE.Object3D();
  function box(mat, x, y, z, w, h, d, ry = 0, rx = 0, rz = 0) {
    let byMat = batches.get(unitBox);
    if (!byMat) batches.set(unitBox, byMat = new Map());
    let list = byMat.get(mat);
    if (!list) byMat.set(mat, list = []);
    pose.position.set(x, y, z);
    pose.rotation.set(rx, ry, rz);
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

  // Dreibein-Fuß: zentrale Nabe + drei schrägestellte Beine
  cylY(mats.ink, 0, 0.03, 0, 0.16, 0.06);
  for (let i = 0; i < 3; i++) {
    const a = (i / 3) * Math.PI * 2 + 0.5;
    const px = Math.cos(a) * 0.16, pz = Math.sin(a) * 0.16;
    box(mats.ink, px * 0.55, 0.06, pz * 0.55, 0.035, 0.05, 0.34, -a, 0.24);
    box(mats.brass, px, 0.012, pz, 0.05, 0.024, 0.05);
  }
  // Teleskopstab in zwei Segmenten
  cylY(mats.brass, 0, 0.45, 0, 0.024, 0.78);
  cylY(mats.dark, 0, 0.78, 0, 0.03, 0.2);
  cylY(mats.brass, 0, 0.98, 0, 0.018, 0.4);
  // Klemmknauf
  box(mats.dark, 0, 0.88, 0, 0.05, 0.06, 0.05);
  // Ablage: geneigte Platte mit Randlippe
  const desk = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.32, 0.02), mats.dark);
  desk.position.set(0, 1.18, 0.06);
  desk.rotation.x = -0.42;
  desk.castShadow = true;
  group.add(desk);
  if (variant === 'b') {
    const sheet = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.27, 0.005), mats.paper);
    sheet.position.set(0, 1.19, 0.065);
    sheet.rotation.x = -0.42 + 0.015;
    sheet.rotation.z = 0.02;
    group.add(sheet);
  }
  // Lippe unten an der Ablage
  box(mats.brass, 0, 1.05, 0.17, 0.44, 0.025, 0.02, 0, -0.42);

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
