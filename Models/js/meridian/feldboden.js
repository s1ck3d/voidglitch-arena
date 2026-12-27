import * as THREE from 'three';

export function createMeridianFeldboden(variant = 'a') {
  const width = 120;
  const depth = 88;
  const thickness = 0.8;

  const geometry = new THREE.BoxGeometry(width, thickness, depth);
  const positions = geometry.getAttribute('position');

  // Der Modulursprung liegt in der Feldmitte auf der begehbaren Oberkante.
  for (let i = 0; i < positions.count; i += 1) {
    positions.setY(i, positions.getY(i) > 0 ? 0 : -thickness);
  }
  positions.needsUpdate = true;
  geometry.computeBoundingBox();
  geometry.computeBoundingSphere();

  const surface = new THREE.MeshStandardMaterial({
    // Dez 2026: etwas dunkler gekippt (vorher 0x999482), damit Feld und
    // Himmel nicht mehr in derselben Helligkeitsstufe liegen (QA-Befund
    // „kontrastarm").
    color: 0x928c79,
    roughness: 0.96,
    metalness: 0,
  });

  const sides = new THREE.MeshStandardMaterial({
    color: 0x706b60,
    roughness: 1,
    metalness: 0,
  });

  // BoxGeometry ordnet die Flächen als +X, −X, +Y, −Y, +Z, −Z an.
  const floor = new THREE.Mesh(geometry, [
    sides,
    sides,
    surface,
    sides,
    sides,
    sides,
  ]);

  floor.name = 'MeridianFeldboden';
  floor.userData.variant = variant;
  floor.receiveShadow = true;

  return floor;
}
