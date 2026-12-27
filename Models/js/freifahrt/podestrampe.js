import * as THREE from 'three';

/**
 * Erzeugt eine einzelne, geschlossene Podest­rampe (3 × 6 × 1,5 m).
 * Der Ursprung liegt mittig im Grundriss auf Platzniveau.
 * Der untere Anschluss liegt bei +Z, der obere bei −Z.
 * Für das gegenüberliegende Podestende eine zweite Instanz um Y drehen.
 */
export function createPodestRampe(variant = 'a') {
  const halfWidth = 1.5;
  const halfDepth = 3;
  const height = 1.5;

  const lowerLeft = [-halfWidth, 0, halfDepth];
  const lowerRight = [halfWidth, 0, halfDepth];
  const upperLeft = [-halfWidth, height, -halfDepth];
  const upperRight = [halfWidth, height, -halfDepth];
  const rearLeft = [-halfWidth, 0, -halfDepth];
  const rearRight = [halfWidth, 0, -halfDepth];

  const geometry = new THREE.BufferGeometry();
  const positions = [];

  function addFace(materialIndex, ...vertices) {
    const start = positions.length / 3;
    for (const vertex of vertices) positions.push(...vertex);
    geometry.addGroup(start, vertices.length, materialIndex);
  }

  // Die Lauffläche endet unten und oben bündig, ohne Schwellen.
  addFace(0, lowerLeft, lowerRight, upperRight, lowerLeft, upperRight, upperLeft);
  addFace(1, lowerLeft, upperLeft, rearLeft);
  addFace(1, lowerRight, rearRight, upperRight);
  addFace(1, rearLeft, upperLeft, upperRight, rearLeft, upperRight, rearRight);
  addFace(1, lowerLeft, rearLeft, rearRight, lowerLeft, rearRight, lowerRight);

  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geometry.computeVertexNormals();
  geometry.computeBoundingBox();
  geometry.computeBoundingSphere();

  const materials = [
    new THREE.MeshStandardMaterial({
      color: variant === 'b' ? 0xb28f67 : 0xc4a37a,
      roughness: 0.9,
    }),
    new THREE.MeshStandardMaterial({
      color: 0x675144,
      roughness: 0.95,
    }),
  ];

  const ramp = new THREE.Mesh(geometry, materials);
  ramp.name = 'PodestRampe';
  ramp.castShadow = true;
  ramp.receiveShadow = true;
  ramp.userData.lowerConnection = [0, 0, halfDepth];
  ramp.userData.upperConnection = [0, height, -halfDepth];

  return ramp;
}
