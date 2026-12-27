// scherbenhof-courtyard-wall.js
import * as THREE from 'three';

export function createScherbenhofCourtyardWall(variant = 'a') {
  const width = 4;
  const height = 6;
  const depth = 0.60;
  const hasFrieze = variant === 'b';
  const geometry = new THREE.BoxGeometry(
    width, height, depth, 1, hasFrieze ? 30 : 1, 1,
  );

  // Der Ursprung liegt mittig an der Unterkante; die Wand reicht von y = 0 bis 6.
  geometry.translate(0, height / 2, 0);

  const plaster = new THREE.MeshStandardMaterial({
    color: 0xeee6d6,
    roughness: 0.94,
  });

  let material = plaster;
  if (hasFrieze) {
    const glaze = new THREE.MeshStandardMaterial({
      color: 0x789687,
      roughness: 0.23,
    });

    // Ein bündiger, 20 cm hoher Fries bei y = 4,60–4,80 m.
    // Pro senkrechter Fläche hat jede Reihe ein Quad mit sechs Indizes.
    const faces = geometry.groups.slice();
    geometry.clearGroups();

    for (const { start, count, materialIndex } of faces) {
      if (materialIndex === 2 || materialIndex === 3) {
        geometry.addGroup(start, count, 0);
        continue;
      }

      const row = 6;
      const indicesPerRow = 6;
      const before = row * indicesPerRow;
      geometry.addGroup(start, before, 0);
      geometry.addGroup(start + before, indicesPerRow, 1);
      geometry.addGroup(
        start + before + indicesPerRow,
        count - before - indicesPerRow,
        0,
      );
    }

    material = [plaster, glaze];
  }

  const wall = new THREE.Mesh(geometry, material);
  wall.name = 'Scherbenhof-Hofmauer';
  wall.castShadow = true;
  wall.receiveShadow = true;
  return wall;
}
