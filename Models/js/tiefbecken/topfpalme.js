// tiefbecken-potted-palm.js
import * as THREE from 'three';

// Kübelpalme für Level 9 „Tiefbecken“: glasierter Art-déco-Pflanzkübel mit
// Messingreifen, geschwungenem Stamm und neun gefalteten Wedeln.
// Außenmaß ≈ 2,2 × 3,4 × 2,2 m. Ursprung: unten mittig. Kollisionsfrei.
// Variante a: petrolfarbener Kübel, Variante b: roséfarbener Kübel.
export function createTiefbeckenPottedPalm(variant = 'a') {
  const isB = variant === 'b';
  const palm = new THREE.Group();
  palm.name = `Tiefbecken-Topfpalme-${isB ? 'b' : 'a'}`;

  const std = (color, roughness, metalness = 0, flat = false, side = false) => {
    const m = new THREE.MeshStandardMaterial({ color, roughness, metalness, flatShading: flat });
    if (side) m.side = THREE.DoubleSide;
    return m;
  };
  const potMat = std(isB ? 0xc98f8c : 0x17474c, 0.3, 0.15, true);
  const bandMat = std(isB ? 0x17474c : 0xc98f8c, 0.6, 0.05);
  const brass = std(0xc9a468, 0.36, 0.55);
  const bark = std(0x8a6a4c, 0.9, 0, true);
  const soil = std(0x3d3229, 0.96);
  const leafA = std(0x3f6f63, 0.82, 0, false, true);
  const leafB = std(0x5f9179, 0.82, 0, false, true);
  const bud = std(0xe0a48c, 0.84, 0, true);

  function add(mesh, x, y, z) {
    mesh.position.set(x, y, z);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    palm.add(mesh);
    return mesh;
  }

  // --- Kübel (achteckiges Lathe-Profil) -------------------------------------------
  const potProfile = [
    new THREE.Vector2(0.28, 0.0),
    new THREE.Vector2(0.33, 0.06),
    new THREE.Vector2(0.44, 0.52),
    new THREE.Vector2(0.48, 0.74),
    new THREE.Vector2(0.52, 0.76),
    new THREE.Vector2(0.52, 0.84),
    new THREE.Vector2(0.43, 0.84),
    new THREE.Vector2(0.43, 0.76),
  ];
  const pot = add(new THREE.Mesh(new THREE.LatheGeometry(potProfile, 8), potMat), 0, 0, 0);
  pot.rotation.y = Math.PI / 8;
  // Terrazzo-Zierband + Messingreifen
  const zier = add(new THREE.Mesh(new THREE.CylinderGeometry(0.47, 0.46, 0.13, 8), bandMat), 0, 0.5, 0);
  zier.rotation.y = Math.PI / 8;
  add(new THREE.Mesh(new THREE.CylinderGeometry(0.535, 0.535, 0.045, 8), brass), 0, 0.81, 0).rotation.y = Math.PI / 8;
  add(new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.36, 0.03, 8), soil), 0, 0.8, 0);

  // --- Geschwungener Stamm ------------------------------------------------------------
  const s1 = add(new THREE.Mesh(new THREE.CylinderGeometry(0.115, 0.14, 0.72, 7), bark), 0, 1.15, 0);
  s1.rotation.z = -0.04;
  const s2 = add(new THREE.Mesh(new THREE.CylinderGeometry(0.095, 0.115, 0.72, 7), bark), 0.05, 1.83, 0.02);
  s2.rotation.z = -0.12;
  const s3 = add(new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.095, 0.66, 7), bark), 0.13, 2.47, 0.0);
  s3.rotation.z = -0.16;
  add(new THREE.Mesh(new THREE.SphereGeometry(0.14, 8, 6), bark), 0.19, 2.82, 0);

  // --- Wedel (9 Stück, zweifarbig) ---------------------------------------------------------
  const leafShape = new THREE.Shape();
  leafShape.moveTo(0, 0);
  leafShape.bezierCurveTo(0.2, 0.22, 0.24, 0.8, 0.02, 1.32);
  leafShape.bezierCurveTo(-0.22, 0.86, -0.18, 0.24, 0, 0);
  const leafGeo = new THREE.ShapeGeometry(leafShape, 8);
  const crown = new THREE.Vector3(0.19, 2.84, 0);
  const fronds = 9;
  for (let i = 0; i < fronds; i++) {
    const holder = new THREE.Group();
    holder.position.copy(crown);
    holder.rotation.y = (i / fronds) * Math.PI * 2 + (i % 2) * 0.22;
    palm.add(holder);
    const leaf = new THREE.Mesh(leafGeo, i % 2 === 0 ? leafA : leafB);
    leaf.rotation.x = 0.72 + ((i * 37) % 5) * 0.13;   // 0,72 … 1,24 rad Neigung nach außen
    leaf.position.y = 0.05;
    leaf.scale.setScalar(0.92 + (i % 3) * 0.1);
    leaf.castShadow = true;
    leaf.receiveShadow = true;
    holder.add(leaf);
    // Blütenstand an jedem dritten Wedelansatz
    if (i % 3 === 0) {
      const flower = new THREE.Mesh(new THREE.OctahedronGeometry(0.075, 0), bud);
      flower.position.set(0, 0.02, 0.12);
      holder.add(flower);
    }
  }

  return palm;
}
