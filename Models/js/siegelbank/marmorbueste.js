import * as THREE from 'three';

// Deko: Marmorbüste auf hohem Sockel (Art-déco, stilisierter Kopf mit
// Wellenfrisur), 1,5 m hoch. Rostfreies lowCover-Solid im Builder.
// Variante a = heller Marmor, b = graugestreifter Marmor.
export function createSiegelbankBust(variant = 'a') {
  const m = new THREE.Group();
  m.name = 'Siegelbank-Marmorbueste';

  const marble = new THREE.MeshStandardMaterial({ color: variant === 'b' ? 0xb4ada0 : 0xd8d2c4, roughness: 0.3 });
  marble.name = 'Bueste_Marmor';
  const marbleDark = new THREE.MeshStandardMaterial({ color: variant === 'b' ? 0x8b8375 : 0xa89f8e, roughness: 0.4 });
  marbleDark.name = 'Bueste_Sockel';
  const brass = new THREE.MeshStandardMaterial({ color: 0xb08d57, roughness: 0.3, metalness: 0.85 });
  brass.name = 'Bueste_Messing';

  function mesh(name, geometry, surface, parent, x, y, z) {
    const part = new THREE.Mesh(geometry, surface);
    part.name = name;
    part.position.set(x, y, z);
    part.castShadow = true;
    part.receiveShadow = true;
    (parent || m).add(part);
    return part;
  }

  // Sockel: Plinthe + Schaft + Deckplatte.
  mesh('Plinthe', new THREE.BoxGeometry(0.66, 0.14, 0.66), marbleDark, null, 0, 0.07, 0);
  mesh('Sockelschaft', new THREE.BoxGeometry(0.44, 0.72, 0.44), marbleDark, null, 0, 0.5, 0);
  mesh('Deckplatte', new THREE.BoxGeometry(0.56, 0.08, 0.56), marble, null, 0, 0.9, 0);
  // Messingring als Zierrand.
  mesh('Zierring', new THREE.BoxGeometry(0.48, 0.05, 0.48), brass, null, 0, 0.94, 0);

  // Büste: Schultern (abgeflachter Kegelstumpf) + Kopf + Hals.
  mesh('Schultern', new THREE.CylinderGeometry(0.14, 0.34, 0.26, 12), marble, null, 0, 1.05, 0);
  mesh('Hals', new THREE.CylinderGeometry(0.07, 0.09, 0.1, 10), marble, null, 0, 1.2, 0);
  mesh('Kopf', new THREE.SphereGeometry(0.17, 14, 12), marble, null, 0, 1.35, 0);
  // Stilisierte Wellenfrisur: drei flache Bögen.
  mesh('Frisur hinten', new THREE.SphereGeometry(0.15, 12, 10, 0, Math.PI * 2, 0, Math.PI / 2), marble, null, 0, 1.36, -0.03);
  mesh('Frisurschopf', new THREE.SphereGeometry(0.12, 12, 10), marble, null, 0, 1.42, -0.05);
  // Nasenandeutung.
  mesh('Nase', new THREE.ConeGeometry(0.03, 0.1, 6), marble, null, 0, 1.33, 0.16).rotation.x = Math.PI / 2;

  return m;
}
