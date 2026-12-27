// klanggarten-garden-wall.js
import * as THREE from 'three';

export function createKlanggartenGardenWall(variant = 'a') {
  const hasReedBand = variant === 'b' || variant === 'B';
  const width = 4;
  const height = 4;
  const depth = 0.5;

  // Der Ursprung liegt mittig an der Unterkante.
  const geometry = new THREE.BoxGeometry(width, height, depth, 1, 10, 1);
  geometry.translate(0, height / 2, 0);

  const plaster = new THREE.MeshStandardMaterial({
    color: 0xd9cbb5,
    roughness: 0.95,
  });
  let material = plaster;

  if (hasReedBand) {
    const reedBand = new THREE.MeshStandardMaterial({
      color: 0x788260,
      roughness: 0.88,
    });
    material = [plaster, reedBand];

    // Das Band liegt bündig auf beiden Breitflächen, von y = 2,4 bis 2,8 m.
    // Die Stirnseiten bleiben durchgehend verputzt.
    const { index } = geometry;
    const { position, normal } = geometry.attributes;
    geometry.clearGroups();

    let start = 0;
    let previous = 0;

    for (let i = 0; i < index.count; i += 3) {
      const a = index.getX(i);
      const b = index.getX(i + 1);
      const c = index.getX(i + 2);
      const centerY = (position.getY(a) + position.getY(b) + position.getY(c)) / 3;
      const current = Math.abs(normal.getZ(a)) > 0.5 &&
        centerY > 2.4 && centerY < 2.8 ? 1 : 0;

      if (i === 0) {
        previous = current;
      } else if (current !== previous) {
        geometry.addGroup(start, i - start, previous);
        start = i;
        previous = current;
      }
    }

    geometry.addGroup(start, index.count - start, previous);
  }

  const wall = new THREE.Mesh(geometry, material);
  wall.name = 'Klanggarten – Gartenmauer';
  wall.castShadow = true;
  wall.receiveShadow = true;
  return wall;
}
