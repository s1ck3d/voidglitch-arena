import * as THREE from 'three';

// Nachtprobe – Läufer (3 × 1,2 m). Ursprung: Bodenmitte, Länge entlang X.
// Flacher roter Läufer mit Musterborte und Fransen, polygonOffset gegen
// Z-Fighting mit dem Terrazzo. Variante a: Bordeaux, b: Aubergine.
const unitBox = new THREE.BoxGeometry(1, 1, 1);

function runnerMaterial(base, stripe) {
  const mat = new THREE.MeshStandardMaterial({
    color: base, roughness: 0.96, polygonOffset: true,
    polygonOffsetFactor: -2, polygonOffsetUnits: -2,
  });
  mat.userData = mat.userData || {};
  return mat;
}

const mats = {
  bordeaux: runnerMaterial(0x5a1f26),
  aubergine: runnerMaterial(0x3d2138),
  gold: new THREE.MeshStandardMaterial({
    color: 0xb4874b, roughness: 0.6, metalness: 0.5,
    polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3,
  }),
  ivory: new THREE.MeshStandardMaterial({
    color: 0xd9c8b5, roughness: 0.85,
    polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3,
  }),
};

export function createTeppichzone(variant = 'a') {
  const group = new THREE.Group();
  group.name = `Nachtprobe_Läufer_${variant}`;
  const base = variant === 'b' ? mats.aubergine : mats.bordeaux;

  const batches = new Map();
  const pose = new THREE.Object3D();
  function box(mat, x, z, w, d) {
    let byMat = batches.get(unitBox);
    if (!byMat) batches.set(unitBox, byMat = new Map());
    let list = byMat.get(mat);
    if (!list) byMat.set(mat, list = []);
    pose.position.set(x, 0.012, z);
    pose.rotation.set(0, 0, 0);
    pose.scale.set(w, 0.006, d);
    pose.updateMatrix();
    list.push(pose.matrix.clone());
  }

  // Grundfläche
  box(base, 0, 0, 3.0, 1.2);
  // Borten längs (gold) + Schlussfelder (elfenbein)
  box(mats.gold, 0, -0.53, 3.0, 0.07);
  box(mats.gold, 0, 0.53, 3.0, 0.07);
  for (const x of [-1.35, 1.35]) box(mats.gold, x, 0, 0.1, 1.2);
  for (const x of [-1.2, 1.2]) box(mats.ivory, x, 0, 0.2, 0.92);
  // Mittelraute als Art-déco-Ornament
  box(mats.gold, 0, 0, 0.5, 0.16);
  box(mats.gold, -0.45, 0, 0.24, 0.08);
  box(mats.gold, 0.45, 0, 0.24, 0.08);
  box(base, 0, 0, 0.2, 0.07);

  for (const [geo, byMat] of batches) {
    for (const [mat, list] of byMat) {
      const mesh = new THREE.InstancedMesh(geo, mat, list.length);
      list.forEach((m, i) => mesh.setMatrixAt(i, m));
      mesh.instanceMatrix.needsUpdate = true;
      mesh.receiveShadow = true;
      group.add(mesh);
    }
  }
  return group;
}
