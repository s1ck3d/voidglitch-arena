import * as THREE from 'three';

// Ballonstand – Markttheke mit Sonnendach und Luftballon-Buschel (Level 17).
// 3,0 × 1,1 × 2,2 m, Thekenoberkante y ≈ 1,1 (tiefe Deckung), Dach bis ≈ 3,7 m.
// Schauseite ist +Z (wie die Losbuden). Ursprung unten mittig.
// Variante a: Creme-Dach mit strobeerfarbenen Borten, Ballons warm.
// Variante b: Türkis-Dach mit Creme-Borten, Ballons kühl/pflaume.
export function createBallonstand(variant = 'a') {
  if (variant !== 'a' && variant !== 'b') {
    throw new RangeError(`Unbekannte Ballonstand-Variante: ${variant}`);
  }
  const warm = variant === 'a';
  const root = new THREE.Group();
  root.name = `Ballonstand_${variant}`;

  const mat = (color, roughness = 0.75, extra = {}) =>
    new THREE.MeshStandardMaterial({ color, roughness, ...extra });

  const holz = mat('#8a5a33', 0.85);
  const thekeMat = mat('#e8d7b9', 0.8);
  const platteMat = mat(warm ? '#2d7375' : '#c04764', 0.7);
  const dachMat = mat(warm ? '#e8d7b9' : '#2d7375', 0.7);
  const borteMat = mat(warm ? '#c04764' : '#e8d7b9', 0.7);
  const pfahlMat = mat('#372725', 0.8);
  const ballonMat = mat(warm ? '#c04764' : '#713ec4', 0.45, { emissive: warm ? '#c04764' : '#713ec4', emissiveIntensity: 0.22 });
  const ballonMat2 = mat('#d2a354', 0.45, { emissive: '#d2a354', emissiveIntensity: 0.22 });
  const ballonMat3 = mat('#9ad5c0', 0.45, { emissive: '#9ad5c0', emissiveIntensity: 0.22 });
  const schnurMat = mat('#d8cdbb', 0.9);

  function add(parent, geo, m, x, y, z) {
    const mesh = new THREE.Mesh(geo, m);
    mesh.position.set(x, y, z);
    mesh.castShadow = true;
    parent.add(mesh);
    return mesh;
  }

  // --- Theke ------------------------------------------------------------------
  add(root, new THREE.BoxGeometry(3.0, 1.0, 1.1), thekeMat, 0, 0.5, 0);
  // Senkrechte Holzleisten an der Schauseite
  for (let i = 0; i < 5; i++) {
    add(root, new THREE.BoxGeometry(0.22, 0.92, 0.06), holz, -1.2 + i * 0.6, 0.5, 0.56);
  }
  // Thekenplatte mit Überstand
  add(root, new THREE.BoxGeometry(3.2, 0.09, 1.3), platteMat, 0, 1.045, 0);

  // --- Eckpfosten und Dach ----------------------------------------------------
  const PFOSTH = 2.4;
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      add(root, new THREE.CylinderGeometry(0.05, 0.05, PFOSTH, 8), pfahlMat, sx * 1.42, PFOSTH / 2, sz * 0.52);
    }
  }
  // Halbzylinder-Dach (Wölbung nach oben, Achse entlang X)
  const dach = new THREE.Mesh(
    new THREE.CylinderGeometry(1.3, 1.3, 3.3, 20, 1, true, 0, Math.PI),
    dachMat
  );
  dach.name = 'Dach';
  dach.rotation.z = Math.PI / 2;
  dach.position.set(0, PFOSTH, 0);
  dach.castShadow = true;
  root.add(dach);
  // Borte an den Dachseiten
  for (const sz of [-1, 1]) {
    add(root, new THREE.BoxGeometry(3.34, 0.16, 0.06), borteMat, 0, PFOSTH - 0.06, sz * 1.28);
  }

  // --- Ballon-Buschel auf der Theke ------------------------------------------
  const ballons = [
    { x: -1.05, y: 1.95, z: 0.18, r: 0.26, m: ballonMat },
    { x: -0.42, y: 2.2, z: -0.12, r: 0.23, m: ballonMat2 },
    { x: 0.12, y: 2.0, z: 0.22, r: 0.28, m: ballonMat3 },
    { x: 0.68, y: 2.28, z: -0.08, r: 0.24, m: ballonMat },
    { x: 1.18, y: 1.92, z: 0.14, r: 0.25, m: ballonMat2 },
    { x: -0.72, y: 2.45, z: 0.05, r: 0.21, m: ballonMat3 },
    { x: 0.42, y: 2.5, z: 0.1, r: 0.22, m: ballonMat },
  ];
  for (const b of ballons) {
    const kugel = add(root, new THREE.SphereGeometry(b.r, 12, 10), b.m, b.x, b.y, b.z);
    kugel.scale.y = 1.15;
    add(root, new THREE.ConeGeometry(b.r * 0.32, b.r * 0.4, 6), b.m, b.x, b.y - b.r * 1.2, b.z);
    // Schnur bis zur Thekenplatte
    const laenge = b.y - b.r * 1.3 - 1.09;
    add(root, new THREE.CylinderGeometry(0.008, 0.008, laenge, 4), schnurMat, b.x, 1.09 + laenge / 2, b.z);
  }

  root.userData = {
    variant,
    dimensions: { width: 3.3, depth: 2.7, height: PFOSTH + 1.3 },
    collider: { name: 'Theke', center: [0, 0.55, 0], size: [3.0, 1.1, 1.2] },
  };
  return root;
}