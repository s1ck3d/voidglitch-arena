import * as THREE from 'three';

export function createFaltbuchPageStack(variant = 'a') {
  const width = 4;
  const height = 1.2;
  const depth = 4;
  const pageCount = 24;
  const rowsPerPage = 4;
  const heightSegments = pageCount * rowsPerPage;

  const edgeColor = new THREE.Color(variant === 'b' ? 0xd9796d : 0x9baa91);
  const topColor = new THREE.Color(0xf1ead9);
  const bottomColor = new THREE.Color(0xd8cfba);
  const color = new THREE.Color();

  // Der Block bleibt geschlossen; die Seitenlagen entstehen nur durch Farbe.
  const geometry = new THREE.BoxGeometry(width, height, depth, 1, heightSegments, 1);
  geometry.translate(0, height / 2, 0);

  const positions = geometry.getAttribute('position');
  const normals = geometry.getAttribute('normal');
  const colors = new Float32Array(positions.count * 3);
  const pageShading = [0.68, 0.96, 1.04, 0.92];

  for (let i = 0; i < positions.count; i++) {
    const normalY = normals.getY(i);

    if (normalY > 0) {
      color.copy(topColor);
    } else if (normalY < 0) {
      color.copy(bottomColor);
    } else {
      const row = Math.round((positions.getY(i) / height) * heightSegments);
      const page = Math.floor(row / rowsPerPage);
      const shade = pageShading[row % rowsPerPage];
      const variation = 1 + 0.045 * Math.sin(page * 2.4);
      color.copy(edgeColor).multiplyScalar(shade * variation);
    }

    color.toArray(colors, i * 3);
  }

  geometry.setAttribute('color', new THREE.BufferAttribute(colors, 3));

  const material = new THREE.MeshStandardMaterial({
    vertexColors: true,
    roughness: 0.9,
  });

  // Ursprung unten mittig; die ebene Oberseite liegt bei y = 1,2 m.
  const mesh = new THREE.Mesh(geometry, material);
  mesh.name = `FaltbuchPageStack-${variant === 'b' ? 'b' : 'a'}`;
  mesh.castShadow = true;
  mesh.receiveShadow = true;

  return mesh;
}
