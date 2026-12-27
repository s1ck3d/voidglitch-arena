// tiefbecken-parasol.js
import * as THREE from 'three';

// Art-déco-Sonnenschirm für Level 9 „Tiefbecken“: achteckiger Terrazzosockel,
// Messinghülse, Petrol- oder Rosésegel mit Creme-Borte. Außenmaß ≈ 3,04 × 2,95 × 3,04 m.
// Ursprung: unten mittig. Kollisionsfrei. Variante a: Petrolsegel, Variante b: Rosésegel.
export function createTiefbeckenParasol(variant = 'a') {
  const isB = variant === 'b';
  const parasol = new THREE.Group();
  parasol.name = `Tiefbecken-Sonnenschirm-${isB ? 'b' : 'a'}`;

  const std = (color, roughness, metalness = 0, flat = false, side = false) => {
    const m = new THREE.MeshStandardMaterial({ color, roughness, metalness, flatShading: flat });
    if (side) m.side = THREE.DoubleSide;
    return m;
  };
  const base = std(0xc98f8c, 0.8, 0, true);
  const baseTop = std(0xf1e8d8, 0.62, 0, true);
  const brass = std(0xc9a468, 0.36, 0.55);
  const pole = std(0x17474c, 0.45, 0.1);
  const canvas = std(isB ? 0xd09a94 : 0x1f555b, 0.86, 0, true, true);
  const trim = std(0xf5eddd, 0.88, 0, false, true);

  function add(mesh, x, y, z) {
    mesh.position.set(x, y, z);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    parasol.add(mesh);
    return mesh;
  }

  // Sockel
  const foot = add(new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.4, 0.12, 8), base), 0, 0.06, 0);
  foot.rotation.y = Math.PI / 8;
  const footTop = add(new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.3, 0.07, 8), baseTop), 0, 0.155, 0);
  footTop.rotation.y = Math.PI / 8;
  add(new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.095, 0.22, 8), brass), 0, 0.29, 0);

  // Mast
  add(new THREE.Mesh(new THREE.CylinderGeometry(0.034, 0.045, 2.62, 8), pole), 0, 1.55, 0);
  add(new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.075, 0.06, 8), brass), 0, 2.56, 0);

  // Segel (offener Achtkegel) + Borte
  const canopy = add(new THREE.Mesh(new THREE.ConeGeometry(1.5, 0.58, 8, 1, true), canvas), 0, 2.58, 0);
  canopy.rotation.y = Math.PI / 8;
  const valance = add(new THREE.Mesh(new THREE.CylinderGeometry(1.5, 1.52, 0.17, 8, 1, true), trim), 0, 2.22, 0);
  valance.rotation.y = Math.PI / 8;
  // Rippen unter dem Segel
  for (let i = 0; i < 8; i++) {
    const a = i * Math.PI / 4 + Math.PI / 8;
    const rib = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.03, 1.42), brass);
    rib.position.set(Math.cos(a) * 0.68, 2.42, Math.sin(a) * 0.68);
    rib.rotation.y = -a + Math.PI / 2;
    rib.rotation.x = 0.4;
    parasol.add(rib);
  }

  // Knauf
  add(new THREE.Mesh(new THREE.SphereGeometry(0.07, 10, 8), brass), 0, 2.9, 0);
  add(new THREE.Mesh(new THREE.ConeGeometry(0.04, 0.16, 6), brass), 0, 3.0, 0);

  return parasol;
}
