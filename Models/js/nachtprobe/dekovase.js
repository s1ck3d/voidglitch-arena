import * as THREE from 'three';

// Nachtprobe – Deko-Vase (Ø 0,34 m, Höhe 0,62 m). Ursprung: Boden.
// Art-déco-Bodenvase mit Messinghals und Musterband, für Nischen und
// Podest-Ränder. Variante a: Aubergine mit Goldband, b: Petrol mit Elfenbein.
const unitCyl = new THREE.CylinderGeometry(0.5, 0.5, 1, 16);
const unitBox = new THREE.BoxGeometry(1, 1, 1);
const sphereGeo = new THREE.SphereGeometry(1, 16, 12);

const mats = {
  bodyA: new THREE.MeshStandardMaterial({ color: 0x3d2138, roughness: 0.62 }),
  bodyB: new THREE.MeshStandardMaterial({ color: 0x24443c, roughness: 0.6 }),
  brass: new THREE.MeshStandardMaterial({ color: 0xb4874b, metalness: 0.72, roughness: 0.4 }),
  ivory: new THREE.MeshStandardMaterial({ color: 0xd9c8b5, roughness: 0.7 }),
  ink: new THREE.MeshStandardMaterial({ color: 0x1a1720, roughness: 0.88 }),
};

export function createDekoVase(variant = 'a') {
  const group = new THREE.Group();
  group.name = `Nachtprobe_Vase_${variant}`;
  const body = variant === 'b' ? mats.bodyB : mats.bodyA;
  const band = variant === 'b' ? mats.ivory : mats.brass;

  const batches = new Map();
  const pose = new THREE.Object3D();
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

  // Bauch (abgeflachte Kugel), Fuß, Hals, Mündung
  const belly = new THREE.Mesh(sphereGeo, body);
  belly.scale.set(0.17, 0.2, 0.17);
  belly.position.y = 0.3;
  belly.castShadow = true;
  group.add(belly);
  cylY(mats.ink, 0, 0.03, 0, 0.22, 0.06);
  cylY(body, 0, 0.08, 0, 0.2, 0.05);
  cylY(body, 0, 0.5, 0, 0.09, 0.24);
  cylY(band, 0, 0.44, 0, 0.115, 0.05);
  cylY(mats.brass, 0, 0.615, 0, 0.13, 0.05);
  cylY(mats.ink, 0, 0.63, 0, 0.1, 0.02);
  // Getriebene Fugen (dünne dunkle Ringe)
  cylY(mats.ink, 0, 0.3, 0, 0.175, 0.012);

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
