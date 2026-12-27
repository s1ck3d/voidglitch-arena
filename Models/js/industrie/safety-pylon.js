import * as THREE from 'three';

// Glutwerk 04 – Notsäule (0,34 × 0,34 m, Höhe 1,9 m). Ursprung: Boden.
// Steigeisleiter-Hinweissäule mit Leuchtstreifen und Glaskugel-Lampe.
// Variante a: Elfenbein mit Korallband, b: Petrol mit Elfenbeinband.
const unitBox = new THREE.BoxGeometry(1, 1, 1);
const unitCyl = new THREE.CylinderGeometry(0.5, 0.5, 1, 10);

const mats = {
  base: new THREE.MeshStandardMaterial({ color: 0x2c363b, roughness: 0.7, metalness: 0.45 }),
  ivory: new THREE.MeshStandardMaterial({ color: 0xf3efe2, roughness: 0.85 }),
  petrol: new THREE.MeshStandardMaterial({ color: 0x1f6a72, roughness: 0.7, metalness: 0.3 }),
  coral: new THREE.MeshStandardMaterial({ color: 0xff6a3d, roughness: 0.72 }),
  ink: new THREE.MeshStandardMaterial({ color: 0x07141a, roughness: 0.9 }),
  steel: new THREE.MeshStandardMaterial({ color: 0x798892, roughness: 0.5, metalness: 0.6 }),
  lamp: new THREE.MeshStandardMaterial({
    color: 0xffb36b, emissive: 0xff8a4a, emissiveIntensity: 0.9, roughness: 0.4,
  }),
};

export function createSafetyPylon(variant = 'a') {
  const group = new THREE.Group();
  group.name = `Glutwerk_Notsäule_${variant}`;
  const petrol = variant === 'b';
  const pole = petrol ? mats.petrol : mats.ivory;
  const band = petrol ? mats.ivory : mats.coral;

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
  function cyl(mat, x, y, z, dia, h) {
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

  // Fuß und Schaft
  box(mats.base, 0, 0.04, 0, 0.44, 0.08, 0.44);
  cyl(pole, 0, 0.95, 0, 0.2, 1.74);
  // Farbbänder oben/unten
  cyl(band, 0, 1.6, 0, 0.21, 0.22);
  cyl(band, 0, 0.36, 0, 0.21, 0.14);
  // Hinweistafel (dunkel, mit Leiterpiktogramm-Strichen)
  box(mats.ink, 0, 1.15, 0.11, 0.24, 0.34, 0.015);
  box(mats.ivory, 0, 1.26, 0.12, 0.04, 0.12, 0.005);
  for (let i = 0; i < 3; i++) box(mats.ivory, 0, 1.09 + i * 0.045, 0.12, 0.14, 0.012, 0.005);
  // Lampenkugel auf Abschlusskappe
  cyl(mats.steel, 0, 1.85, 0, 0.24, 0.05);
  const lampMesh = new THREE.Mesh(new THREE.SphereGeometry(0.09, 12, 10), mats.lamp);
  lampMesh.position.y = 1.92;
  group.add(lampMesh);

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
