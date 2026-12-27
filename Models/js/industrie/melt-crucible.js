import * as THREE from 'three';

// Glutwerk 04 – Gusspfanne (Hero-Detail, Ø 1,7 m, Höhe 1,1 m). Ursprung: Boden.
// Gefährdungsträger-Optik: schwere Stahlpfanne mit glühender Metallschmelze
// (emissive), angehoben an vier Ketten (nur Andeutung, keine Kollision).
// Variante a: voll (Schmelze sichtbar), b: leer/aschest hinten.
const unitCyl = new THREE.CylinderGeometry(0.5, 0.5, 1, 18);
const unitBox = new THREE.BoxGeometry(1, 1, 1);

const mats = {
  shell: new THREE.MeshStandardMaterial({ color: 0x2c363b, roughness: 0.58, metalness: 0.6 }),
  rim: new THREE.MeshStandardMaterial({ color: 0x435158, roughness: 0.45, metalness: 0.7 }),
  ink: new THREE.MeshStandardMaterial({ color: 0x07141a, roughness: 0.9 }),
  coral: new THREE.MeshStandardMaterial({ color: 0xff6a3d, roughness: 0.7 }),
  steel: new THREE.MeshStandardMaterial({ color: 0x798892, roughness: 0.5, metalness: 0.6 }),
  melt: new THREE.MeshStandardMaterial({
    color: 0xffdca0, emissive: 0xff6a3d, emissiveIntensity: 1.15, roughness: 0.7,
  }),
  meltHot: new THREE.MeshStandardMaterial({
    color: 0xfff2d8, emissive: 0xff8a4a, emissiveIntensity: 1.6, roughness: 0.6,
  }),
  crust: new THREE.MeshStandardMaterial({ color: 0x40332c, roughness: 0.95 }),
};

export function createMeltCrucible(variant = 'a') {
  const group = new THREE.Group();
  group.name = `Glutwerk_Gusspfanne_${variant}`;
  const full = variant !== 'b';

  const batches = new Map();
  const pose = new THREE.Object3D();
  function part(geo, mat, x, y, z, sx, sy, sz, rx = 0, ry = 0) {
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

  // Pfannenkorpus: konisch, mit Fußring und Tragzapfen
  const shell = new THREE.Mesh(new THREE.CylinderGeometry(0.85, 0.6, 0.95, 18), mats.shell);
  shell.position.y = 0.62;
  shell.castShadow = shell.receiveShadow = true;
  group.add(shell);
  cyl(mats.rim, 0, 1.11, 0, 1.76, 0.09);
  cyl(mats.ink, 0, 0.1, 0, 0.9, 0.14);
  cyl(mats.shell, 0, 0.24, 0, 1.28, 0.14);
  for (const a of [0, Math.PI * 2 / 3, Math.PI * 4 / 3]) {
    part(unitBox, mats.steel, Math.cos(a) * 0.78, 0.9, Math.sin(a) * 0.78,
      0.18, 0.3, 0.18, 0, -a);
    part(unitBox, mats.coral, Math.cos(a) * 0.78, 0.74, Math.sin(a) * 0.78,
      0.16, 0.05, 0.16, 0, -a);
  }
  // Ausgussnase
  part(unitBox, mats.shell, 0, 1.0, 0.86, 0.3, 0.12, 0.34);
  part(unitCyl, mats.rim, 0, 1.05, 0.98, 0.24, 0.08, 0.2);

  // Inhalt
  if (full) {
    cyl(mats.melt, 0, 1.1, 0, 1.6, 0.05);
    // Glutinseln auf der Schmelze
    part(unitCyl, mats.meltHot, 0.3, 1.13, -0.2, 0.5, 0.02, 0.44);
    part(unitCyl, mats.meltHot, -0.35, 1.13, 0.25, 0.34, 0.02, 0.3);
  } else {
    cyl(mats.crust, 0, 1.08, 0, 1.58, 0.04);
    cyl(mats.ink, 0.15, 1.1, -0.1, 0.7, 0.02);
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
