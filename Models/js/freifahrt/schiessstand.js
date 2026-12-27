import * as THREE from 'three';

// Schiessstand – Gamesbude mit Vogelhaus-Zielen (Level 17).
// 3,4 × 2,5 × 2,2 m, hohe Deckung (wie die Losbuden), Schauseite +Z.
// Ursprung unten mittig. Variante a: warm (strobeerfarben), b: kühl (türkis).
export function createSchiessstand(variant = 'a') {
  if (variant !== 'a' && variant !== 'b') {
    throw new RangeError(`Unbekannte Schiessstand-Variante: ${variant}`);
  }
  const warm = variant === 'a';
  const root = new THREE.Group();
  root.name = `Schiessstand_${variant}`;

  const mat = (color, roughness = 0.75, extra = {}) =>
    new THREE.MeshStandardMaterial({ color, roughness, ...extra });

  const wandMat = mat(warm ? '#e8d7b9' : '#dcc9a8', 0.8);
  const akzentMat = mat(warm ? '#c04764' : '#2d7375', 0.7);
  const thekenMat = mat('#8a5a33', 0.85);
  const stahlMat = mat('#3d4449', 0.55, { metalness: 0.3 });
  const zielCreme = mat('#f2e6cc', 0.6);
  const zielRot = mat('#c04764', 0.55, { emissive: '#c04764', emissiveIntensity: 0.25 });
  const zielGold = mat('#d2a354', 0.4, { metalness: 0.5, emissive: '#d2a354', emissiveIntensity: 0.35 });

  function add(parent, geo, m, x, y, z) {
    const mesh = new THREE.Mesh(geo, m);
    mesh.position.set(x, y, z);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    parent.add(mesh);
    return mesh;
  }

  // Rückwand mit drei Ziel-Scheiben
  add(root, new THREE.BoxGeometry(3.4, 2.2, 0.14), wandMat, 0, 1.1, -1.02);
  for (const sx of [-1, 1]) {
    add(root, new THREE.BoxGeometry(0.12, 2.2, 2.1), wandMat, sx * 1.64, 1.1, 0);
  }
  // Ziel-Scheiben (Ringe aus flachen Zylindern, Blick von +Z)
  for (const sx of [-1, 0, 1]) {
    const x = sx * 1.05;
    add(root, new THREE.CylinderGeometry(0.32, 0.32, 0.06, 18), zielCreme, x, 1.55, -0.92).rotation.x = Math.PI / 2;
    add(root, new THREE.CylinderGeometry(0.2, 0.2, 0.07, 16), zielRot, x, 1.55, -0.9);
    root.children[root.children.length - 1].rotation.x = Math.PI / 2;
    add(root, new THREE.CylinderGeometry(0.08, 0.08, 0.08, 10), zielGold, x, 1.55, -0.88).rotation.x = Math.PI / 2;
  }

  // Thekenbrett und Front
  add(root, new THREE.BoxGeometry(3.4, 0.1, 0.6), thekenMat, 0, 0.95, 0.78);
  add(root, new THREE.BoxGeometry(3.4, 0.9, 0.1), akzentMat, 0, 0.45, 1.02);
  // Dach: Walmdach aus zwei geneigten Platten + First
  const dachNeigung = mat(warm ? '#742e46' : '#1f5456', 0.75);
  for (const sz of [-1, 1]) {
    const fla = add(root, new THREE.BoxGeometry(3.7, 0.09, 1.55), dachNeigung, 0, 2.42, sz * 0.62);
    fla.rotation.x = sz * -0.32;
  }
  add(root, new THREE.BoxGeometry(3.74, 0.12, 0.24), akzentMat, 0, 2.66, 0);
  // Eckpfosten
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      add(root, new THREE.CylinderGeometry(0.06, 0.06, 2.3, 8), stahlMat, sx * 1.6, 1.15, sz * 0.95);
    }
  }
  // Wimpel an der Front Traufe
  for (let i = 0; i < 7; i++) {
    const f = add(root, new THREE.ConeGeometry(0.11, 0.24, 4), i % 2 ? zielCreme : akzentMat, -1.35 + i * 0.45, 2.12, 1.05);
    f.rotation.x = Math.PI;
  }

  root.userData = {
    variant,
    dimensions: { width: 3.7, depth: 2.4, height: 2.75 },
    collider: { name: 'Bude', center: [0, 1.25, 0], size: [3.4, 2.5, 2.2] },
  };
  return root;
}