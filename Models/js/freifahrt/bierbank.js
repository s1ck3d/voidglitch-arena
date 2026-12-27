import * as THREE from 'three';

// Bierbank – Maß-Kombination aus Tisch und zwei Bänken (Level 17).
// 2,0 m lang, Sitzbank-Oberkante y = 0,45 (begehbar), Tisch y = 0,75.
// Ursprung unten mittig, Länge entlang X, Bänke an ±Z.
// Variante a: helles Holz, Variante b: dunkles Holz mit Leuchter auf dem Tisch.
export function createBierbank(variant = 'a') {
  if (variant !== 'a' && variant !== 'b') {
    throw new RangeError(`Unbekannte Bierbank-Variante: ${variant}`);
  }
  const warm = variant === 'a';
  const root = new THREE.Group();
  root.name = `Bierbank_${variant}`;

  const mat = (color, roughness = 0.8, extra = {}) =>
    new THREE.MeshStandardMaterial({ color, roughness, ...extra });

  const bankMat = mat(warm ? '#8a5a33' : '#6e4226', 0.85);
  const tischMat = mat(warm ? '#e8d7b9' : '#d9c39a', 0.8);
  const stuhlMat = mat('#372725', 0.85);
  const messingMat = mat('#d2a354', 0.38, { metalness: 0.65 });
  const kerzeMat = mat('#ffe7b0', 0.4, { emissive: '#ffca7a', emissiveIntensity: 1.1 });

  function add(parent, geo, m, x, y, z) {
    const mesh = new THREE.Mesh(geo, m);
    mesh.position.set(x, y, z);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    parent.add(mesh);
    return mesh;
  }

  // --- Tisch ------------------------------------------------------------------
  add(root, new THREE.BoxGeometry(1.3, 0.09, 0.85), tischMat, 0, 0.705, 0);
  add(root, new THREE.CylinderGeometry(0.09, 0.12, 0.66, 10), stuhlMat, 0, 0.33, 0);
  add(root, new THREE.CylinderGeometry(0.3, 0.34, 0.07, 12), stuhlMat, 0, 0.035, 0);
  if (!warm) {
    // Kleiner Leuchter auf der Tischplatte (Variante b)
    add(root, new THREE.CylinderGeometry(0.05, 0.08, 0.12, 8), messingMat, 0.3, 0.81, 0);
    add(root, new THREE.SphereGeometry(0.06, 8, 8), kerzeMat, 0.3, 0.92, 0);
  }

  // --- zwei Bänke (begehbar, Oberkante 0,45) ----------------------------------
  for (const sz of [-1, 1]) {
    const z = sz * 0.85;
    add(root, new THREE.BoxGeometry(2.0, 0.09, 0.34), bankMat, 0, 0.405, z);
    for (const sx of [-1, 1]) {
      add(root, new THREE.BoxGeometry(0.09, 0.36, 0.3), stuhlMat, sx * 0.85, 0.18, z);
    }
    // Querstrebe unter der Sitzbank
    add(root, new THREE.BoxGeometry(1.8, 0.07, 0.09), stuhlMat, 0, 0.12, z);
  }

  root.userData = {
    variant,
    dimensions: { width: 2.0, depth: 2.05, height: 0.75 },
    colliders: [
      { name: 'Bank_Nord', center: [0, 0.225, -0.85], size: [2.0, 0.45, 0.34], walkable: true },
      { name: 'Bank_Sued', center: [0, 0.225, 0.85], size: [2.0, 0.45, 0.34], walkable: true },
      { name: 'Tisch', center: [0, 0.375, 0], size: [1.3, 0.75, 0.85] },
    ],
  };
  return root;
}