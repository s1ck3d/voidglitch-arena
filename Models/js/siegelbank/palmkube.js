import * as THREE from 'three';

// Deko: Messing-Kübelpflanze mit stilisierter Palme (Art-déco, fächernde
// Blätter aus gebogenen Flächen), 2,3 m hoch. Rostfreies niedriges Solid
// im Builder (hx/hz 0,55, top 0,95). Variante a = Palme, b = Farnwedel.
export function createSiegelbankPlanter(variant = 'a') {
  const m = new THREE.Group();
  m.name = 'Siegelbank-Palmkube';

  const brass = new THREE.MeshStandardMaterial({ color: 0xb08d57, roughness: 0.3, metalness: 0.85 });
  brass.name = 'Kuebel_Messing';
  const brassDark = new THREE.MeshStandardMaterial({ color: 0x7d5f38, roughness: 0.45, metalness: 0.8 });
  brassDark.name = 'Kuebel_Bronze';
  const soil = new THREE.MeshStandardMaterial({ color: 0x3a2f24, roughness: 1.0 });
  soil.name = 'Kuebel_Erde';
  const leaf = new THREE.MeshStandardMaterial({ color: variant === 'b' ? 0x5d7a4a : 0x4a6b45, roughness: 0.7 });
  leaf.name = 'Kuebel_Laub';

  function mesh(name, geometry, surface, parent, x, y, z) {
    const part = new THREE.Mesh(geometry, surface);
    part.name = name;
    part.position.set(x, y, z);
    part.castShadow = true;
    part.receiveShadow = true;
    (parent || m).add(part);
    return part;
  }

  // Kübel: konisch mit Deckelrand und Fußring.
  mesh('Kuebelkoerper', new THREE.CylinderGeometry(0.46, 0.34, 0.75, 14), brass, null, 0, 0.42, 0);
  mesh('Kuebelrand', new THREE.CylinderGeometry(0.5, 0.5, 0.07, 14), brassDark, null, 0, 0.8, 0);
  mesh('Kuebelfuss', new THREE.CylinderGeometry(0.3, 0.36, 0.08, 12), brassDark, null, 0, 0.04, 0);
  // Zierrippen.
  for (let i = 0; i < 4; i++) {
    mesh('Zierrippe', new THREE.TorusGeometry(0.44, 0.015, 6, 18), brassDark, null, 0, 0.18 + i * 0.16, 0).rotation.x = Math.PI / 2;
  }
  // Erde.
  mesh('Erde', new THREE.CylinderGeometry(0.45, 0.45, 0.05, 14), soil, null, 0, 0.83, 0);

  // Stängel + fächernde Blätter.
  mesh('Staengel', new THREE.CylinderGeometry(0.035, 0.05, 1.2, 8), leaf, null, 0, 1.4, 0);
  const leaves = variant === 'b' ? 7 : 6;
  for (let i = 0; i < leaves; i++) {
    const a = i * (Math.PI * 2 / leaves);
    const leafMesh = mesh('Blatt', new THREE.BoxGeometry(0.1, 0.85, 0.02), leaf, null, Math.cos(a) * 0.32, 1.95, Math.sin(a) * 0.32);
    // Blätter stehen radial, leicht nach oben geneigt und gedreht.
    leafMesh.rotation.z = Math.cos(a) * -0.55 + 0.12;
    leafMesh.rotation.x = Math.sin(a) * 0.55;
    leafMesh.rotation.y = -a;
  }

  return m;
}
