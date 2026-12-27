import * as THREE from 'three';

// Kistentrupp – Crate-/Fass-Cluster als niedrige bis mittlere Deckung
// (Level 17). Drei Anordnungen mit fester Streuung, damit die Setzkästen
// nicht uniform wirken. Ursprung unten mittig.
// a: zwei Kisten + Fass + Palette (top ≈ 0,9)
// b: gestapelte Kisten + Fass (top ≈ 1,5)
// c: drei Kisten im Winkel + Fass (top ≈ 0,9, breiter)
export function createKistentrupp(variant = 'a') {
  if (variant !== 'a' && variant !== 'b' && variant !== 'c') {
    throw new RangeError(`Unbekannte Kistentrupp-Variante: ${variant}`);
  }
  const root = new THREE.Group();
  root.name = `Kistentrupp_${variant}`;

  const holzT = { a: '#8a5a33', b: '#9c6b3f', c: '#7a4a2e' }[variant];
  const holz = new THREE.MeshStandardMaterial({ color: holzT, roughness: 0.85 });
  const holzDunkel = new THREE.MeshStandardMaterial({ color: '#5c3a22', roughness: 0.9 });
  const band = new THREE.MeshStandardMaterial({ color: '#3d4449', roughness: 0.5, metalness: 0.4 });
  const fass = new THREE.MeshStandardMaterial({ color: '#6e4226', roughness: 0.8 });
  const palette = new THREE.MeshStandardMaterial({ color: '#a8815a', roughness: 0.9 });

  function add(parent, geo, m, x, y, z) {
    const mesh = new THREE.Mesh(geo, m);
    mesh.position.set(x, y, z);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    parent.add(mesh);
    return mesh;
  }

  function kiste(x, y, z, groesse, drehung) {
    const g = new THREE.Group();
    g.position.set(x, y, z);
    g.rotation.y = drehung || 0;
    root.add(g);
    add(g, new THREE.BoxGeometry(groesse, groesse * 0.92, groesse), holz, 0, groesse * 0.46, 0);
    // Deckel und zwei Bandagen
    add(g, new THREE.BoxGeometry(groesse + 0.05, 0.06, groesse + 0.05), holzDunkel, 0, groesse * 0.92 + 0.03, 0);
    for (const sx of [-1, 1]) {
      add(g, new THREE.BoxGeometry(0.08, groesse * 0.95, groesse + 0.02), band, sx * groesse * 0.28, groesse * 0.46, 0);
    }
    return g;
  }

  function fassStack(x, z) {
    add(root, new THREE.CylinderGeometry(0.32, 0.32, 0.85, 14), fass, x, 0.425, z);
    for (const y of [0.18, 0.67]) {
      add(root, new THREE.CylinderGeometry(0.335, 0.335, 0.06, 14), band, x, y, z);
    }
  }

  function paletteStapel(x, z, drehung) {
    const g = new THREE.Group();
    g.position.set(x, 0, z);
    g.rotation.y = drehung || 0;
    root.add(g);
    for (const sx of [-0.36, 0, 0.36]) {
      add(g, new THREE.BoxGeometry(0.14, 0.05, 0.9), palette, sx, 0.1, 0);
    }
    for (const sz of [-0.38, 0.38]) {
      add(g, new THREE.BoxGeometry(1.0, 0.07, 0.12), palette, 0, 0.035, sz);
    }
  }

  let collider;
  if (variant === 'a') {
    kiste(-0.6, 0, 0.2, 0.85, 0.12);
    fassStack(0.55, -0.25);
    paletteStapel(0.35, 0.75, -0.2);
    collider = { name: 'Trupp', center: [-0.05, 0.45, 0.15], size: [2.3, 0.9, 1.9] };
  } else if (variant === 'b') {
    kiste(0, 0, 0, 0.8, 0);
    kiste(0.06, 0.77, -0.04, 0.55, 0.3);
    fassStack(-0.78, 0.3);
    collider = { name: 'Trupp', center: [-0.2, 0.75, 0.1], size: [2.0, 1.5, 1.5] };
  } else {
    kiste(-0.72, 0, 0.32, 0.8, 0.08);
    kiste(0.22, 0, 0.52, 0.8, -0.14);
    kiste(-0.22, 0, -0.5, 0.8, 0.2);
    fassStack(0.85, -0.2);
    collider = { name: 'Trupp', center: [0, 0.45, 0], size: [2.7, 0.9, 2.1] };
  }

  root.userData = {
    variant,
    dimensions: {
      width: collider.size[0], depth: collider.size[2], height: collider.size[1],
    },
    collider,
  };
  return root;
}