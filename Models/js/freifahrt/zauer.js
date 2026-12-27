import * as THREE from 'three';

// Zaun – Wellblech-Absperrung mit Rahmung (Level 17), 4,0 × 1,25 m.
// Nutzt den Zaun als mittlere Deckung an den Außenwegen und als Randsetzung.
// Ursprung unten mittig, Länge entlang X.
// Variante a: türkisblech mit cremefarbenen Streben, b: strobeerfarben.
export function createZauer(variant = 'a') {
  if (variant !== 'a' && variant !== 'b') {
    throw new RangeError(`Unbekannte Zaun-Variante: ${variant}`);
  }
  const warm = variant === 'b';
  const root = new THREE.Group();
  root.name = `Zaun_${variant}`;

  const mat = (color, roughness = 0.7, extra = {}) =>
    new THREE.MeshStandardMaterial({ color, roughness, ...extra });

  const blech = mat(warm ? '#c04764' : '#2d7375', 0.6, { metalness: 0.2 });
  const blechDunkel = mat(warm ? '#742e46' : '#1f5456', 0.65, { metalness: 0.2 });
  const rahmen = mat('#e8d7b9', 0.8);
  const pfahl = mat('#372725', 0.85);

  function add(parent, geo, m, x, y, z) {
    const mesh = new THREE.Mesh(geo, m);
    mesh.position.set(x, y, z);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    parent.add(mesh);
    return mesh;
  }

  // Wellblech: 20 senkrechte Latten im Wechsel tief/vor
  const slatGeometrie = new THREE.BoxGeometry(0.18, 1.06, 0.05);
  for (let i = 0; i < 20; i++) {
    const x = -1.9 + i * 0.2;
    const latte = add(root, slatGeometrie, i % 2 ? blech : blechDunkel, x, 0.62, i % 2 ? 0.035 : -0.035);
    latte.name = 'Latte';
  }
  // Rahmung: Ober- und Unterleiste, Eck- und Mittelpfosten
  add(root, new THREE.BoxGeometry(4.0, 0.09, 0.16), rahmen, 0, 1.2, 0);
  add(root, new THREE.BoxGeometry(4.0, 0.09, 0.16), rahmen, 0, 0.07, 0);
  for (const x of [-1.95, 0, 1.95]) {
    add(root, new THREE.BoxGeometry(0.13, 1.3, 0.13), pfahl, x, 0.65, 0);
    add(root, new THREE.SphereGeometry(0.08, 8, 8), rahmen, x, 1.34, 0);
  }

  root.userData = {
    variant,
    dimensions: { width: 4.0, depth: 0.18, height: 1.34 },
    collider: { name: 'Zaun', center: [0, 0.625, 0], size: [4.0, 1.25, 0.18] },
  };
  return root;
}