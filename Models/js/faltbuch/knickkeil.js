import * as THREE from 'three';

export function createFaltbuchFoldCover(variant = 'a') {
  const coral = variant === 'b';
  const materials = [
    0x544b42,                   // Unterseite
    0xbba88e,                   // Rückseite
    0xdccbb1,                   // Rückwärtige Falte
    coral ? 0xd47768 : 0x94aa8c, // Obere Farbfläche
    coral ? 0xb85c51 : 0x708a70, // Stirnfläche (+Z)
    0xe4d5bd,                   // Schmale Papierkante
    0xc9b69a,                   // Seitlicher Querschnitt
  ].map((color) => new THREE.MeshStandardMaterial({ color, roughness: 0.88 }));

  // Maße (X × Y × Z): 2,4 × 1 × 1,2 m. Ursprung unten mittig.
  // Das Profil [y, z] beginnt unten an der Stirnseite (+Z).
  const profile = [
    [0, 0.60],
    [0, -0.60],
    [0.26, -0.60],
    [1, -0.16],
    [0.73, 0.48],
  ];

  const halfWidth = 1.20;
  const paperEdge = 0.045;
  const xStops = [-halfWidth, -halfWidth + paperEdge, halfWidth - paperEdge, halfWidth];
  const geometry = new THREE.BufferGeometry();
  const positions = [];

  function triangle(x0, i0, x1, i1, x2, i2) {
    positions.push(x0, ...profile[i0], x1, ...profile[i1], x2, ...profile[i2]);
  }

  for (let i = 0; i < profile.length; i++) {
    const j = (i + 1) % profile.length;

    for (let strip = 0; strip < xStops.length - 1; strip++) {
      const left = xStops[strip];
      const right = xStops[strip + 1];
      const start = positions.length / 3;

      triangle(left, i, left, j, right, j);
      triangle(left, i, right, j, right, i);
      geometry.addGroup(start, 6, i === 0 || strip === 1 ? i : 5);
    }
  }

  const capStart = positions.length / 3;
  for (let i = 1; i < profile.length - 1; i++) {
    triangle(-halfWidth, 0, -halfWidth, i + 1, -halfWidth, i);
    triangle(halfWidth, 0, halfWidth, i, halfWidth, i + 1);
  }
  geometry.addGroup(capStart, positions.length / 3 - capStart, 6);

  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geometry.computeVertexNormals();
  geometry.computeBoundingBox();

  const mesh = new THREE.Mesh(geometry, materials);
  mesh.castShadow = true;
  mesh.receiveShadow = true;

  const cover = new THREE.Group();
  cover.name = `Faltbuch_Knickkeil_${coral ? 'b' : 'a'}`;
  cover.add(mesh);

  return cover;
}
