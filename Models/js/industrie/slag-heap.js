import * as THREE from 'three';

// Glutwerk 04 – Schlackenkegel (Ø ~1,6 m, Höhe 0,55 m). Ursprung: Boden.
// Abgekühlte Schlackenhaufen als Bodendeko an Kanten. Variante a: dunkel
// mit Glutadern (emissive), b: kalt und verwittert.
const unitCyl = new THREE.CylinderGeometry(0.5, 0.5, 1, 7);
const unitBox = new THREE.BoxGeometry(1, 1, 1);
const dodeca = new THREE.DodecahedronGeometry(1, 0);

const mats = {
  slag: new THREE.MeshStandardMaterial({ color: 0x2a2f33, roughness: 0.96 }),
  slagCold: new THREE.MeshStandardMaterial({ color: 0x3c4247, roughness: 0.94 }),
  ember: new THREE.MeshStandardMaterial({
    color: 0xffb36b, emissive: 0xff6a3d, emissiveIntensity: 0.55, roughness: 0.9,
  }),
  ink: new THREE.MeshStandardMaterial({ color: 0x12181c, roughness: 0.97 }),
};

export function createSlagHeap(variant = 'a') {
  const group = new THREE.Group();
  group.name = `Glutwerk_Schlacke_${variant}`;
  const cold = variant === 'b';
  const base = cold ? mats.slagCold : mats.slag;

  const batches = new Map();
  const pose = new THREE.Object3D();
  function part(geo, mat, x, y, z, sx, sy, sz, rx = 0, ry = 0, rz = 0) {
    let byMat = batches.get(geo);
    if (!byMat) batches.set(geo, byMat = new Map());
    let list = byMat.get(mat);
    if (!list) byMat.set(mat, list = []);
    pose.position.set(x, y, z);
    pose.rotation.set(rx, ry, rz);
    pose.scale.set(sx, sy, sz);
    pose.updateMatrix();
    list.push(pose.matrix.clone());
  }

  // Hauptkegel (unregelmäßig skaliert) + zwei Nebenkegel
  part(dodeca, base, 0, 0.2, 0, 0.85, 0.55, 0.8, 0.2, 0.4, 0.1);
  part(dodeca, base, 0.45, 0.13, 0.25, 0.5, 0.28, 0.45, -0.3, 1.2, 0.2);
  part(dodeca, base, -0.4, 0.11, -0.3, 0.42, 0.24, 0.4, 0.5, 2.1, -0.4);
  // Kleine Splitter drumherum
  part(dodeca, mats.ink, 0.7, 0.05, -0.35, 0.16, 0.1, 0.18, 0.1, 0.3, 0.6);
  part(dodeca, mats.ink, -0.62, 0.05, 0.4, 0.14, 0.09, 0.16, -0.2, 1.7, 0.3);
  // Glutader (nur Variante a): flache leuchtende Platte im Hauptkegel
  if (!cold) {
    part(unitCyl, mats.ember, 0.05, 0.31, 0.05, 0.42, 0.02, 0.3, 0, 0.3, 0);
    part(unitBox, mats.ember, -0.25, 0.2, 0.32, 0.2, 0.02, 0.08, 0, 0.7, 0.15);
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
