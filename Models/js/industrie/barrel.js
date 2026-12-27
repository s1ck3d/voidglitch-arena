import * as THREE from 'three';

// Glutwerk 04 – Fass (Ø 0,62 m, Höhe 0,92 m). Ursprung: Bodenmitte.
// Variante a: Rost-Orange (Korallband), Variante b: Petrol mit Elfenbeinring.
const unitCyl = new THREE.CylinderGeometry(0.5, 0.5, 1, 14);
const unitCyl8 = new THREE.CylinderGeometry(0.5, 0.5, 1, 8);
const unitBox = new THREE.BoxGeometry(1, 1, 1);

const mats = {
  bodyA: new THREE.MeshStandardMaterial({ color: 0x8a4a30, roughness: 0.82, metalness: 0.25 }),
  bodyB: new THREE.MeshStandardMaterial({ color: 0x1f6a72, roughness: 0.62, metalness: 0.35 }),
  hoop: new THREE.MeshStandardMaterial({ color: 0x2c363b, roughness: 0.6, metalness: 0.55 }),
  steel: new THREE.MeshStandardMaterial({ color: 0x798892, roughness: 0.55, metalness: 0.5 }),
  bandA: new THREE.MeshStandardMaterial({ color: 0xff6a3d, roughness: 0.7 }),
  bandB: new THREE.MeshStandardMaterial({ color: 0xf3efe2, roughness: 0.8 }),
  ink: new THREE.MeshStandardMaterial({ color: 0x07141a, roughness: 0.9 }),
};

export function createBarrel(variant = 'a') {
  const group = new THREE.Group();
  group.name = `Glutwerk_Fass_${variant}`;
  const body = variant === 'b' ? mats.bodyB : mats.bodyA;
  const band = variant === 'b' ? mats.bandB : mats.bandA;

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
  const cyl = (mat, x, y, z, dia, h) => part(unitCyl, mat, x, y, z, dia, h, dia);
  const box = (mat, x, y, z, w, h, d) => part(unitBox, mat, x, y, z, w, h, d);

  // Bauch und Deckel
  cyl(body, 0, 0.46, 0, 0.62, 0.92);
  cyl(mats.steel, 0, 0.925, 0, 0.58, 0.03);       // Deckelrand
  cyl(body, 0, 0.945, 0, 0.54, 0.03);             // Deckel
  cyl(mats.hoop, 0, 0.015, 0, 0.6, 0.03);         // Bodenring
  // Zwei Wulstreifen (Lagerrollen)
  cyl(mats.hoop, 0, 0.24, 0, 0.645, 0.055);
  cyl(mats.hoop, 0, 0.68, 0, 0.645, 0.055);
  // Farbband als schmaler Kranz
  cyl(band, 0, 0.5, 0, 0.635, 0.11);
  // Füllstutzen + Bügel (a: geschlossen, b: offener Ausguss)
  cyl(mats.steel, 0.16, 0.96, 0.1, 0.11, 0.05);
  cyl(mats.ink, 0.16, 0.99, 0.1, 0.07, 0.012);
  box(mats.steel, -0.18, 0.97, -0.06, 0.02, 0.05, 0.02);
  box(mats.steel, 0.02, 0.97, 0.1, 0.2, 0.014, 0.016);
  // Riss-/Schmutz-Flicken als dunkle dünne Platten
  box(mats.ink, -0.2, 0.4, 0.27, 0.14, 0.2, 0.006, 0.5);
  box(mats.ink, 0.24, 0.78, -0.19, 0.1, 0.12, 0.006, -0.7);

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
