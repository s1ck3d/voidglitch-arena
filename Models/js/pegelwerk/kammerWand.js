import * as THREE from 'three';

const WIDTH = 5.5;
const DEPTH = 12;
const HEIGHT = 3.6;

/**
 * Erzeugt ein einzelnes Wandsegment, mittig auf X/Z und mit Unterkante y = 0.
 * Für jede Wand bei z = ±11 liegen die Segmentmittelpunkte bei
 * x = ±6,75, ±12,25, ±17,75 und ±23,25. So bleibt der Quergang 8 m breit.
 */
export function createKammerWand(variant = 'a') {
  const wall = new THREE.Group();
  wall.name = 'Kammerwand';
  wall.userData.variant = variant;

  const concrete = new THREE.MeshStandardMaterial({
    color: 0x69767a,
    roughness: 0.94,
  });
  const plinth = new THREE.MeshStandardMaterial({
    color: 0x3c494d,
    roughness: 0.93,
  });
  const steel = new THREE.MeshStandardMaterial({
    color: 0x39484e,
    metalness: 0.55,
    roughness: 0.46,
  });

  function addBox(name, width, height, depth, x, y, z, material) {
    const mesh = new THREE.Mesh(
      new THREE.BoxGeometry(width, height, depth),
      material,
    );
    mesh.name = name;
    mesh.position.set(x, y, z);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    wall.add(mesh);
    return mesh;
  }

  addBox('Wandkörper', WIDTH, HEIGHT, DEPTH, 0, HEIGHT / 2, 0, concrete);

  // Bündige Sockel- und Stahlbänder an beiden Laufwegseiten.
  // Polygonversatz trennt die sichtbaren Flächen vom Beton, ohne die Maße zu ändern.
  for (const material of [plinth, steel]) {
    material.polygonOffset = true;
    material.polygonOffsetFactor = -1;
    material.polygonOffsetUnits = -1;
  }

  function addBand(name, width, height, x, y, side, material) {
    const band = new THREE.Mesh(new THREE.PlaneGeometry(width, height), material);
    band.name = name;
    band.position.set(x, y, side * DEPTH / 2);
    band.rotation.y = side < 0 ? Math.PI : 0;
    band.receiveShadow = true;
    wall.add(band);
  }

  for (const side of [-1, 1]) {
    addBand('Sockelband', WIDTH, 0.32, 0, 0.16, side, plinth);
    addBand('Stahlabschluss', WIDTH, 0.16, 0, HEIGHT - 0.08, side, steel);
    for (const x of [-1.375, 1.375]) {
      addBand('Schalungsfuge', 0.025, 3.08, x, 1.88, side, plinth);
    }
  }

  return wall;
}
