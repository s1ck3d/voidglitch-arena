// faltbuch-pop-up-tree.js
import * as THREE from 'three';

// Pop-up-Origami-Baum für Level 8 „Faltbuch“: geknickter Stamm, drei gefaltete
// Kronenstufen. Außenmaß ≈ 2,2 × 3,1 × 2,2 m. Ursprung: unten mittig auf einer
// flachen Papierlasche. Variante a: Salbeigrün, Variante b: Korallblüte.
export function createFaltbuchPopUpTree(variant = 'a') {
  const isB = variant === 'b';
  const tree = new THREE.Group();
  tree.name = `Faltbuch-PopUp-Baum-${isB ? 'b' : 'a'}`;

  const std = (color, roughness, flat = false) =>
    new THREE.MeshStandardMaterial({ color, roughness, flatShading: flat });
  const paper = std(0xf1e6cf, 0.92);
  const crease = std(isB ? 0xd9796d : 0x86a08a, 0.88);
  const bark = std(0x9a7a5c, 0.88, true);
  const crownA = std(isB ? 0xd9796d : 0x7f9c7c, 0.86, true);
  const crownB = std(isB ? 0xe8a48e : 0x9db692, 0.86, true);
  const crownC = std(isB ? 0xc4635a : 0x64836f, 0.86, true);
  const bud = std(0xf7eedb, 0.9, true);

  function add(mesh, x, y, z) {
    mesh.position.set(x, y, z);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    tree.add(mesh);
    return mesh;
  }

  // Papierlasche am Boden (Pop-up-Sockel) mit Falzlinien
  add(new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.05, 1.5), paper), 0, 0.025, 0).rotation.y = Math.PI / 4;
  for (const s of [-1, 1]) {
    const line = add(new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.012, 0.05), crease), 0, 0.058, 0);
    line.rotation.y = Math.PI / 4;
    line.position.set(s * 0.16, 0.058, -s * 0.16);
  }

  // Geknickter Stamm: drei sich verjüngende Segmente
  const trunkMat = bark;
  const seg1 = add(new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.24, 0.95, 6), trunkMat), 0, 0.52, 0);
  seg1.rotation.y = 0.3;
  const seg2 = add(new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.16, 0.85, 6), trunkMat), 0.05, 1.32, 0.02);
  seg2.rotation.z = -0.09;
  const seg3 = add(new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.11, 0.8, 6), trunkMat), 0.12, 2.0, 0.0);
  seg3.rotation.z = -0.14;
  // Wurzelknoten
  add(new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.34, 0.12, 6), trunkMat), 0, 0.11, 0);

  // Drei gefaltete Kronenstufen (6-seitige Pyramiden, jeweils versetzt gedreht)
  const tier = (radius, height, y, mat, rot, x) => {
    const cone = add(new THREE.Mesh(new THREE.ConeGeometry(radius, height, 6), mat), x, y, 0);
    cone.rotation.y = rot;
    return cone;
  };
  // untere Stufe (breit, dunkler)
  tier(1.12, 0.72, 1.24, crownC, 0.0, 0.02);
  tier(0.98, 0.56, 1.42, crownB, 0.52, 0.03);
  // mittlere Stufe
  tier(0.82, 0.66, 1.86, crownA, 0.26, 0.07);
  tier(0.68, 0.5, 2.02, crownB, 0.78, 0.08);
  // obere Stufe
  tier(0.54, 0.72, 2.5, crownA, 0.52, 0.12);
  tier(0.4, 0.52, 2.66, crownC, 0.0, 0.12);
  // Knospe an der Spitze
  add(new THREE.Mesh(new THREE.OctahedronGeometry(0.11, 0), bud), 0.13, 2.94, 0);

  return tree;
}
