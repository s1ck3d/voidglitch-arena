import * as THREE from 'three';

// Deko: schlanke Wegelaterne am Straßenrand, 2,3 m hoch (Pfosten 0,09 × 0,09,
// kollisionsfrei – Spieler laufen nicht fest). Warme Glasscheiben mit
// Emissive (0xffd9a3) statt neuem PointLight: Lichtkontrast über Material.
// Variante a = schwarz schmiedeeisen, b = dunkelgrün gestrichen.
export function createSchneekehreStreetLantern(variant = 'a') {
  const m = new THREE.Group();
  m.name = 'Schneekehre-Wegelaterne';

  const metal = new THREE.MeshStandardMaterial({ color: variant === 'b' ? 0x2e4234 : 0x2b2e33, roughness: 0.6, metalness: 0.6 });
  metal.name = 'Wegelaterne_Eisen';
  const glass = new THREE.MeshStandardMaterial({ color: 0xffd9a3, roughness: 0.4, emissive: 0xffd9a3, emissiveIntensity: 0.9, transparent: true, opacity: 0.95 });
  glass.name = 'Wegelaterne_Glas';
  const snow = new THREE.MeshStandardMaterial({ color: 0xeef3f8, roughness: 0.6 });
  snow.name = 'Wegelaterne_Schnee';

  function mesh(name, geometry, surface, parent, x, y, z) {
    const part = new THREE.Mesh(geometry, surface);
    part.name = name;
    part.position.set(x, y, z);
    part.castShadow = true;
    part.receiveShadow = true;
    (parent || m).add(part);
    return part;
  }

  // Fuß + Pfosten.
  mesh('Laternefuss', new THREE.CylinderGeometry(0.14, 0.18, 0.08, 10), metal, null, 0, 0.04, 0);
  mesh('Pfosten', new THREE.BoxGeometry(0.09, 1.85, 0.09), metal, null, 0, 0.98, 0);
  // Querarm mit Schlaufe als Zierat.
  mesh('Zierarm', new THREE.BoxGeometry(0.06, 0.06, 0.22), metal, null, 0, 1.5, 0);
  // Leuchtkopf: Rahmen + vier Glasscheiben.
  mesh('Kopfdeckel', new THREE.BoxGeometry(0.24, 0.05, 0.24), metal, null, 0, 2.2, 0);
  mesh('Kopfbasis', new THREE.BoxGeometry(0.22, 0.05, 0.22), metal, null, 0, 1.92, 0);
  for (const [dx, dz, ry] of [[0, 0.085, 0], [0, -0.085, 0], [0.085, 0, Math.PI / 2], [-0.085, 0, Math.PI / 2]]) {
    mesh('Leuchtscheibe', new THREE.BoxGeometry(0.14, 0.2, 0.012), glass, null, dx, 2.06, dz).rotation.y = ry;
  }
  // Spitze + Schneekappe.
  mesh('Kopfspitze', new THREE.ConeGeometry(0.06, 0.15, 8), metal, null, 0, 2.29, 0);
  mesh('Kopfschnee', new THREE.BoxGeometry(0.24, 0.04, 0.24), snow, null, 0, 2.24, 0);

  return m;
}
