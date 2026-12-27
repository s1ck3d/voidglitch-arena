import * as THREE from 'three';

export function createKlanggartenWayfindingBand(variant = 'a') {
  const halfWidth = 2;
  const halfDepth = 0.175;
  const bottom = -0.01;
  const stone = new THREE.Color(0x625d69);
  const brass = new THREE.Color(0xe2c58b);

  const positions = [];
  const colors = [];
  const indices = [];

  function quad(a, b, c, d, color) {
    const first = positions.length / 3;
    positions.push(...a, ...b, ...c, ...d);
    for (let i = 0; i < 4; i++) {
      colors.push(color.r, color.g, color.b);
    }
    indices.push(first, first + 1, first + 2, first, first + 2, first + 3);
  }

  // Der Ursprung liegt auf der Oberseite: y entspricht der Bodenhöhe.
  function surface(x0, x1, z0, z1, color) {
    quad([x0, 0, z0], [x0, 0, z1], [x1, 0, z1], [x1, 0, z0], color);
  }

  const rows = variant === 'b'
    ? [-0.095, 0, 0.095].map((z, row) => ({
        z,
        width: 0.042,
        spans: Array.from({ length: 4 }, (_, i) => {
          const start = -1.555 + (row - 1) * 0.20 + i * 0.82;
          return [start, start + 0.65];
        }),
      }))
    : [-0.066, 0.066].map((z) => ({
        z,
        width: 0.048,
        spans: [[-1.80, 1.80]],
      }));

  // Stein und Messing teilen sich die Oberfläche ohne überlappende Flächen.
  let zCursor = -halfDepth;
  for (const { z, width, spans } of rows) {
    const z0 = z - width / 2;
    const z1 = z + width / 2;
    surface(-halfWidth, halfWidth, zCursor, z0, stone);

    let xCursor = -halfWidth;
    for (const [x0, x1] of spans) {
      surface(xCursor, x0, z0, z1, stone);
      surface(x0, x1, z0, z1, brass);
      xCursor = x1;
    }
    surface(xCursor, halfWidth, z0, z1, stone);
    zCursor = z1;
  }
  surface(-halfWidth, halfWidth, zCursor, halfDepth, stone);

  const lbn = [-halfWidth, bottom, -halfDepth];
  const lbf = [-halfWidth, bottom, halfDepth];
  const rbn = [halfWidth, bottom, -halfDepth];
  const rbf = [halfWidth, bottom, halfDepth];
  const ltn = [-halfWidth, 0, -halfDepth];
  const ltf = [-halfWidth, 0, halfDepth];
  const rtn = [halfWidth, 0, -halfDepth];
  const rtf = [halfWidth, 0, halfDepth];

  quad(lbf, lbn, rbn, rbf, stone);
  quad(rbn, lbn, ltn, rtn, stone);
  quad(lbf, rbf, rtf, ltf, stone);
  quad(lbn, lbf, ltf, ltn, stone);
  quad(rbf, rbn, rtn, rtf, stone);

  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geometry.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();

  const material = new THREE.MeshStandardMaterial({
    vertexColors: true,
    roughness: 0.78,
    metalness: 0.08,
    // Hält die bündige Einlage auch auf einer durchgehenden Bodenkachel sichtbar.
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -1,
  });

  const mesh = new THREE.Mesh(geometry, material);
  mesh.name = 'KLANGGARTEN – Leitband';
  mesh.receiveShadow = true;
  return mesh;
}
