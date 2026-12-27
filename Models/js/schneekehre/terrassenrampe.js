import * as THREE from 'three';

// schneekehre-terrassenrampe.js
// Drehpunkt: Mitte der 12 × 4 m großen Grundfläche auf Straßenhöhe.
// Variante a: X = −38 m; Variante b: X = +38 m.
// Beide Varianten jeweils bei Z = −22 m und Z = +22 m platzieren.
export function createSchneekehreTerrassenrampe(variant = 'a') {
  const ramp = new THREE.Group();
  ramp.name = 'Schneekehre – Terrassenrampe';

  const length = 12;
  const rise = 4;
  const width = 4;
  const footX = -length / 2;
  const topX = length / 2;
  const nearZ = -width / 2;
  const farZ = width / 2;

  const positions = [];
  const colors = [];

  function triangle(a, b, c, color) {
    positions.push(...a, ...b, ...c);
    for (let i = 0; i < 3; i += 1) {
      colors.push(color.r, color.g, color.b);
    }
  }

  function quad(a, b, c, d, color) {
    triangle(a, b, c, color);
    triangle(a, c, d, color);
  }

  const footNear = [footX, 0, nearZ];
  const footFar = [footX, 0, farZ];
  const baseNear = [topX, 0, nearZ];
  const baseFar = [topX, 0, farZ];
  const topNear = [topX, rise, nearZ];
  const topFar = [topX, rise, farZ];

  // Geschlossener Keil: Der Rampenfuß liegt bündig auf Y = 0.
  quad(footNear, baseNear, baseFar, footFar, new THREE.Color(0x46362c));
  triangle(footNear, topNear, baseNear, new THREE.Color(0x6d5040));
  triangle(footFar, baseFar, topFar, new THREE.Color(0x6d5040));
  quad(baseNear, topNear, topFar, baseFar, new THREE.Color(0x5a4236));

  const plankColors = [0x987756, 0x8c6c50, 0xa1805d, 0x927052]
    .map((hex) => new THREE.Color(hex));
  const frostColors = [0xcbd9df, 0xbacdd6]
    .map((hex) => new THREE.Color(hex));
  const plankCount = 24;
  const frostWidth = 0.18;

  // Dielen und Schneeränder liegen in derselben Ebene: keine Fugen,
  // Schwellen oder Stufen am Übergang zur Terrasse auf Y = 4.
  for (let i = 0; i < plankCount; i += 1) {
    const t0 = i / plankCount;
    const t1 = (i + 1) / plankCount;
    const x0 = footX + length * t0;
    const x1 = footX + length * t1;
    const y0 = rise * t0;
    const y1 = rise * t1;
    const innerNearZ = nearZ + frostWidth;
    const innerFarZ = farZ - frostWidth;
    const frost = frostColors[i % frostColors.length];

    quad(
      [x0, y0, nearZ], [x0, y0, innerNearZ],
      [x1, y1, innerNearZ], [x1, y1, nearZ],
      frost,
    );
    quad(
      [x0, y0, innerNearZ], [x0, y0, innerFarZ],
      [x1, y1, innerFarZ], [x1, y1, innerNearZ],
      plankColors[i % plankColors.length],
    );
    quad(
      [x0, y0, innerFarZ], [x0, y0, farZ],
      [x1, y1, farZ], [x1, y1, innerFarZ],
      frost,
    );
  }

  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geometry.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  geometry.computeVertexNormals();
  geometry.computeBoundingBox();
  geometry.computeBoundingSphere();

  const material = new THREE.MeshStandardMaterial({
    vertexColors: true,
    roughness: 0.95,
    metalness: 0,
  });

  const mesh = new THREE.Mesh(geometry, material);
  mesh.name = 'Terrassenrampenkörper';
  mesh.castShadow = true;
  mesh.receiveShadow = true;

  // Im Osten steigt die Rampe nach −X an, im Westen nach +X.
  if (variant === 'b') {
    mesh.rotation.y = Math.PI;
  }

  ramp.add(mesh);
  return ramp;
}