import * as THREE from 'three';

const WIDTH = 4;
const DEPTH = 0.4;
const HEIGHT = 4;

const wallGeometry = new THREE.BoxGeometry(WIDTH, HEIGHT, DEPTH);
const wallMaterial = new THREE.MeshStandardMaterial({
  color: '#687577',
  roughness: 0.94,
});

function createFaceGeometry() {
  const positions = [];
  const colors = [];
  const indices = [];
  const color = new THREE.Color();

  function vertex(x, y, z) {
    positions.push(x, y, z);
    colors.push(color.r, color.g, color.b);
  }

  for (const side of [-1, 1]) {
    const z = side * DEPTH / 2;

    function triangle(a, b, c) {
      if (side === 1) indices.push(a, b, c);
      else indices.push(a, c, b);
    }

    function strip(x0, y0, x1, y1, tint) {
      const start = positions.length / 3;
      color.set(tint);
      vertex(x0, y0, z);
      vertex(x1, y0, z);
      vertex(x1, y1, z);
      vertex(x0, y1, z);
      triangle(start, start + 1, start + 2);
      triangle(start, start + 2, start + 3);
    }

    function anchor(x, y) {
      const center = positions.length / 3;
      color.set('#414c4e');
      vertex(x, y, z);
      for (let i = 0; i < 8; i++) {
        const angle = i * Math.PI / 4;
        vertex(x + 0.027 * Math.cos(angle), y + 0.027 * Math.sin(angle), z);
      }
      for (let i = 0; i < 8; i++) {
        triangle(center, center + 1 + i, center + 1 + (i + 1) % 8);
      }
    }

    const edge = WIDTH / 2;
    strip(-edge, 0, edge, 0.30, '#394648');
    strip(-edge, 0.30, edge, 0.34, '#515f61');
    strip(-edge, 0.56, edge, 0.60, '#ad9356');
    strip(-edge, 2.00, edge, 2.025, '#505e60');
    strip(-edge, HEIGHT - 0.16, edge, HEIGHT, '#49585a');

    for (const x of [-1.96, 1.96]) {
      strip(x - 0.008, 0.64, x + 0.008, 2.00, '#556365');
      strip(x - 0.008, 2.025, x + 0.008, HEIGHT - 0.16, '#556365');
    }

    for (const x of [-1.72, 1.72]) {
      for (const y of [0.81, 1.78, 2.23, 3.58]) anchor(x, y);
    }
  }

  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geometry.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  return geometry;
}

const faceGeometry = createFaceGeometry();
const faceMaterial = new THREE.MeshStandardMaterial({
  vertexColors: true,
  roughness: 0.83,
  polygonOffset: true,
  polygonOffsetFactor: -1,
  polygonOffsetUnits: -4,
});

export function createHallenAbschluss(variant = 'a') {
  const group = new THREE.Group();
  group.name = 'Hallenabschluss';
  group.userData.variant = variant;

  // Geschlossener Kollisionsquader in lokalen Koordinaten.
  // Wandfelder im 4-m-Raster fugenlos setzen; Eckstöße überlappen lassen.
  group.userData.collider = {
    type: 'box',
    solid: true,
    center: [0, HEIGHT / 2, 0],
    size: [WIDTH, HEIGHT, DEPTH],
  };

  const wall = new THREE.Mesh(wallGeometry, wallMaterial);
  wall.name = 'Wandkörper';
  wall.position.y = HEIGHT / 2;
  wall.castShadow = true;
  wall.receiveShadow = true;

  const faces = new THREE.Mesh(faceGeometry, faceMaterial);
  faces.name = 'Bündige Oberflächendetails';
  faces.receiveShadow = true;

  group.add(wall, faces);
  return group;
}
