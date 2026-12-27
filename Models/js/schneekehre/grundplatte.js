import * as THREE from 'three';

const WIDTH = 96;
const HEIGHT = 1;
const DEPTH = 64;
const CENTER_Y = -HEIGHT / 2;

const PALETTES = {
  a: { snow: 0xe6eef4, base: 0xb1bec8 },
  b: { snow: 0xdce8f2, base: 0xa5b5c3 },
};

export function createSchneekehreGrundplatte(variant = 'a') {
  const palette = variant === 'b' ? PALETTES.b : PALETTES.a;

  const ground = new THREE.Group();
  ground.name = 'Schneekehre – Grundplatte';

  const baseMaterial = new THREE.MeshStandardMaterial({
    color: palette.base,
    roughness: 1,
    metalness: 0,
  });

  const snowMaterial = new THREE.MeshStandardMaterial({
    color: palette.snow,
    roughness: 1,
    metalness: 0,
    // Bündige Markierungen können sichtbar bleiben, ohne über Y = 0 zu liegen.
    polygonOffset: true,
    polygonOffsetFactor: 1,
    polygonOffsetUnits: 1,
  });

  const geometry = new THREE.BoxGeometry(WIDTH, HEIGHT, DEPTH);
  // Reihenfolge der Boxflächen: +X, -X, +Y, -Y, +Z, -Z.
  const slab = new THREE.Mesh(geometry, [
    baseMaterial,
    baseMaterial,
    snowMaterial,
    baseMaterial,
    baseMaterial,
    baseMaterial,
  ]);
  slab.name = 'Durchgehender Kartenboden';
  slab.position.y = CENTER_Y;
  slab.receiveShadow = true;
  ground.add(slab);

  // Lokale Kollisionsdaten für die Spielphysik; die normale Bodenreibung bleibt unverändert.
  ground.userData.collider = {
    type: 'box',
    bodyType: 'static',
    center: [0, CENTER_Y, 0],
    size: [WIDTH, HEIGHT, DEPTH],
    walkable: true,
    slippery: false,
  };

  return ground;
}
