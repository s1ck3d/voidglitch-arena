// scherbenhof-bridge-pier.js
import * as THREE from 'three';

export function createScherbenhofBridgePier(variant = 'a') {
  const halfWidth = 0.40;
  const halfDepth = 0.30;
  const height = 2.85;

  const limestone = new THREE.Color(0xd4cbb8);
  const plinth = new THREE.Color(0xe6decb);
  const band = variant === 'b' ? new THREE.Color(0xb1843c) : plinth;

  const corners = [
    [-halfWidth, halfDepth],
    [halfWidth, halfDepth],
    [halfWidth, -halfDepth],
    [-halfWidth, -halfDepth],
  ];

  const positions = [];
  const colors = [];
  const indices = [];

  function addFace(vertices, color) {
    const start = positions.length / 3;
    for (const [x, y, z] of vertices) {
      positions.push(x, y, z);
      colors.push(color.r, color.g, color.b);
    }
    indices.push(start, start + 1, start + 2, start, start + 2, start + 3);
  }

  // Das Band liegt bündig in den Seitenflächen. Beide Varianten
  // haben dieselbe geschlossene Geometrie mit Standfläche bei y = 0.
  const courses = [
    [0, 0.20, plinth],
    [0.20, 0.36, band],
    [0.36, 0.52, plinth],
    [0.52, height, limestone],
  ];

  for (const [bottom, top, color] of courses) {
    for (let side = 0; side < corners.length; side++) {
      const [ax, az] = corners[side];
      const [bx, bz] = corners[(side + 1) % corners.length];
      addFace(
        [[ax, bottom, az], [bx, bottom, bz], [bx, top, bz], [ax, top, az]],
        color,
      );
    }
  }

  addFace(corners.map(([x, z]) => [x, height, z]), limestone);
  addFace([...corners].reverse().map(([x, z]) => [x, 0, z]), plinth);

  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geometry.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();

  const material = new THREE.MeshStandardMaterial({
    vertexColors: true,
    roughness: 0.88,
  });

  const pier = new THREE.Mesh(geometry, material);
  pier.name = 'scherbenhof-bridge-pier';
  pier.castShadow = true;
  pier.receiveShadow = true;
  return pier;
}
