import * as THREE from 'three';

export function createSchneekehreSchneebank(variant = 'a') {
  const group = new THREE.Group();
  group.name = 'schneekehre-schneebank';

  // Lokaler Boden bei Y = 0. Vier Instanzen bei X = ±26 m und Z = ±14 m.
  const mirrored = variant === 'b' ? -1 : 1;
  const segments = 32;
  const rings = [
    // Höhe, X-Halbachse, Z-Halbachse, X-Versatz, Z-Versatz, Welligkeit
    [0.00, 3.00, 1.00,  0.00,  0.00, 0.000],
    [0.17, 2.97, 0.98,  0.00,  0.00, 0.020],
    [0.48, 2.80, 0.89,  0.02,  0.01, 0.032],
    [0.80, 2.54, 0.77,  0.04, -0.02, 0.045],
    [1.07, 2.19, 0.62,  0.01, -0.03, 0.040],
    [1.27, 1.66, 0.43, -0.06, -0.04, 0.026],
    [1.37, 0.89, 0.23, -0.14, -0.04, 0.012],
  ];

  const positions = [];
  const colors = [];
  const indices = [];
  const baseColor = new THREE.Color(0x9db8cc);
  const crestColor = new THREE.Color(0xf6fbff);
  const color = new THREE.Color();

  function addVertex(x, y, z) {
    const index = positions.length / 3;
    positions.push(x, y, z);
    color.copy(baseColor).lerp(crestColor, Math.pow(y / 1.4, 0.55));
    colors.push(color.r, color.g, color.b);
    return index;
  }

  function roundedAxis(value) {
    return Math.sign(value) * Math.pow(Math.abs(value), 0.72);
  }

  for (const [height, radiusX, radiusZ, offsetX, offsetZ, ripple] of rings) {
    for (let i = 0; i < segments; i++) {
      const angle = (i / segments) * Math.PI * 2;
      addVertex(
        radiusX * roundedAxis(Math.cos(angle)) + mirrored * offsetX,
        height + ripple * Math.sin(3 * angle + mirrored * 0.65),
        radiusZ * roundedAxis(Math.sin(angle)) + offsetZ,
      );
    }
  }

  for (let ring = 0; ring < rings.length - 1; ring++) {
    const lower = ring * segments;
    const upper = lower + segments;

    for (let i = 0; i < segments; i++) {
      const next = (i + 1) % segments;
      indices.push(lower + i, upper + i, lower + next);
      indices.push(upper + i, upper + next, lower + next);
    }
  }

  const bottom = addVertex(0, 0, 0);
  const crest = addVertex(-0.18 * mirrored, 1.4, -0.04);
  const topRing = (rings.length - 1) * segments;

  for (let i = 0; i < segments; i++) {
    const next = (i + 1) % segments;
    indices.push(bottom, i, next);
    indices.push(crest, topRing + next, topRing + i);
  }

  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geometry.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  geometry.computeBoundingBox();
  geometry.computeBoundingSphere();

  const material = new THREE.MeshStandardMaterial({
    vertexColors: true,
    roughness: 0.96,
    metalness: 0,
  });

  const snowbank = new THREE.Mesh(geometry, material);
  snowbank.name = 'schneebank-koerper';
  snowbank.castShadow = true;
  snowbank.receiveShadow = true;

  // Das Spiel registriert dieses geschlossene Mesh als statischen Collider.
  // Three.js selbst berechnet keine Kollisionen; es gibt keinen Eis- oder Verformungseffekt.
  snowbank.userData.collider = { type: 'trimesh', static: true };

  group.add(snowbank);
  return group;
}