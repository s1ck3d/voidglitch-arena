import * as THREE from 'three';

// Glutwerk 04 – Glutkübel (Hexagon, Ø 0,85 m, Höhe 0,75 m). Ursprung: Boden.
// Gefüllter Aschebehälter mit glühendem Kern (emissive) – Hero-Detail an
// Rastpunkten. Variante a: glühend, b: erloschen (Asche dunkel).
const unitCyl = new THREE.CylinderGeometry(0.5, 0.5, 1, 6);
const unitBox = new THREE.BoxGeometry(1, 1, 1);

const mats = {
  steel: new THREE.MeshStandardMaterial({ color: 0x2c363b, roughness: 0.62, metalness: 0.55 }),
  ink: new THREE.MeshStandardMaterial({ color: 0x07141a, roughness: 0.92 }),
  rim: new THREE.MeshStandardMaterial({ color: 0x798892, roughness: 0.5, metalness: 0.6 }),
  coral: new THREE.MeshStandardMaterial({ color: 0xff6a3d, roughness: 0.75 }),
  glow: new THREE.MeshStandardMaterial({
    color: 0xffb36b, emissive: 0xff6a3d, emissiveIntensity: 0.95, roughness: 0.9,
  }),
  glowHot: new THREE.MeshStandardMaterial({
    color: 0xffdca0, emissive: 0xff8a4a, emissiveIntensity: 1.4, roughness: 0.9,
  }),
  ash: new THREE.MeshStandardMaterial({ color: 0x35393d, roughness: 0.98 }),
};

export function createEmberBasket(variant = 'a') {
  const group = new THREE.Group();
  group.name = `Glutwerk_Glutkübel_${variant}`;
  const lit = variant !== 'b';

  const batches = new Map();
  const pose = new THREE.Object3D();
  function part(geo, mat, x, y, z, sx, sy, sz, ry = 0, rx = 0) {
    let byMat = batches.get(geo);
    if (!byMat) batches.set(geo, byMat = new Map());
    let list = byMat.get(mat);
    if (!list) byMat.set(mat, list = []);
    pose.position.set(x, y, z);
    pose.rotation.set(rx, ry, 0);
    pose.scale.set(sx, sy, sz);
    pose.updateMatrix();
    list.push(pose.matrix.clone());
  }
  const hex = (mat, x, y, z, dia, h, ry = 0) => part(unitCyl, mat, x, y, z, dia, h, dia, ry);
  const box = (mat, x, y, z, w, h, d, ry = 0) => part(unitBox, mat, x, y, z, w, h, d, ry);

  // Konischer Korpus (unten schmaler)
  const body = new THREE.CylinderGeometry(0.425, 0.29, 0.62, 6);
  const bodyMesh = new THREE.Mesh(body, mats.steel);
  bodyMesh.position.y = 0.31;
  bodyMesh.castShadow = bodyMesh.receiveShadow = true;
  group.add(bodyMesh);
  // Bodenring und Oberrand
  hex(mats.ink, 0, 0.03, 0, 0.62, 0.06, Math.PI / 6);
  hex(mats.rim, 0, 0.64, 0, 0.9, 0.06, Math.PI / 6);
  hex(mats.steel, 0, 0.6, 0, 0.82, 0.05, Math.PI / 6);
  // Füllung
  hex(lit ? mats.glow : mats.ash, 0, 0.615, 0, 0.74, 0.07, Math.PI / 6);
  if (lit) {
    hex(mats.glowHot, 0.05, 0.655, 0.02, 0.4, 0.03, Math.PI / 6);
    box(mats.glow, -0.12, 0.66, -0.08, 0.16, 0.02, 0.1, 0.4);
  } else {
    hex(mats.ash, 0.03, 0.645, -0.02, 0.36, 0.03, Math.PI / 6);
  }
  // Korallfarbene Warnmarken auf zwei Wänden
  box(mats.coral, 0.28, 0.42, 0.3, 0.02, 0.1, 0.16);
  box(mats.coral, -0.28, 0.42, -0.3, 0.02, 0.1, 0.16);
  // Henkel
  box(mats.rim, 0.42, 0.74, 0, 0.04, 0.03, 0.2);
  box(mats.rim, -0.42, 0.74, 0, 0.04, 0.03, 0.2);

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
