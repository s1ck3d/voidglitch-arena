import * as THREE from 'three';

const PALETTES = {
  a: {
    timber: 0x604536, plaster: 0xc4aa8e, roof: 0x3e4851,
    stone: 0x68737a, rock: 0x667689, snow: 0xeaf3fa, window: 0xf3c98c,
  },
  b: {
    timber: 0x514038, plaster: 0xaebbc1, roof: 0x364450,
    stone: 0x576773, rock: 0x596d83, snow: 0xdfeefa, window: 0xeac49c,
  },
  c: {
    timber: 0x70503b, plaster: 0xd2b496, roof: 0x51464a,
    stone: 0x756e70, rock: 0x787887, snow: 0xf4edf0, window: 0xffd6a0,
  },
};

export function createSchneekehreRandkulisse(variant = 'a') {
  const palette = Object.hasOwn(PALETTES, variant) ? PALETTES[variant] : PALETTES.a;
  const root = new THREE.Group();
  root.name = 'Schneekehre – Randkulisse';

  const halfWidth = 48;
  const halfDepth = 32;
  const height = 18;
  const fenceZ = -27.5;
  const fenceX = 47.84;
  const thickness = 0.32;

  // Lokale AABBs für die Kartenphysik; die sichtbaren Dächer sind keine Kollisionsflächen.
  root.userData.walkable = false;
  root.userData.colliders = [
    ...[-1, 1].map((side) => ({
      type: 'box',
      center: [0, height / 2, side * Math.abs(fenceZ)],
      size: [2 * halfWidth, height, thickness],
      walkable: false,
    })),
    ...[-1, 1].map((side) => ({
      type: 'box',
      center: [side * fenceX, height / 2, 0],
      size: [thickness, height, 2 * Math.abs(fenceZ)],
      walkable: false,
    })),
  ];

  const materials = {};
  for (const [name, color] of Object.entries(palette)) {
    if (name === 'rock') continue;
    materials[name] = new THREE.MeshStandardMaterial({
      name,
      color,
      roughness: 0.9,
      ...(name === 'window' ? { emissive: color, emissiveIntensity: 0.22 } : {}),
    });
  }

  const batches = new Map();

  // Jede Platzierung erhält ihr Gegenstück per 180°-Drehung um die Y-Achse.
  function box(material, x, y, z, width, boxHeight, depth) {
    if (!batches.has(material)) batches.set(material, []);
    batches.get(material).push([x, y, z, width, boxHeight, depth]);
  }

  function pairedMesh(name, geometry, material, x = 0, y = 0, z = 0, shadows = true) {
    for (const side of [1, -1]) {
      const mesh = new THREE.Mesh(geometry, material);
      mesh.name = name;
      mesh.position.set(side * x, y, side * z);
      mesh.rotation.y = side === 1 ? 0 : Math.PI;
      mesh.castShadow = shadows;
      mesh.receiveShadow = shadows;
      root.add(mesh);
    }
  }

  function buildFence(alongX) {
    const span = alongX ? 2 * halfWidth : 2 * Math.abs(fenceZ);
    const piece = (material, offset, y, length, h, depth) => {
      if (alongX) box(material, offset, y, fenceZ, length, h, depth);
      else box(material, fenceX, y, offset, depth, h, length);
    };

    piece('stone', 0, 0.18, span, 0.36, thickness);
    piece('snow', 0, 0.38, span, 0.04, thickness);
    piece('timber', 0, 0.73, span, 0.13, 0.14);
    piece('timber', 0, 1.24, span, 0.16, 0.16);
    piece('snow', 0, 1.335, span, 0.03, 0.17);

    const sections = alongX ? 32 : 18;
    const start = alongX ? -fenceX : fenceZ;
    const end = -start;
    const step = (end - start) / sections;

    // Die Eckpfosten gehören zu den Längsseiten, damit sie nicht doppelt gesetzt werden.
    for (let i = alongX ? 0 : 1; i <= sections - (alongX ? 0 : 1); i++) {
      const offset = start + i * step;
      piece('timber', offset, 0.94, thickness, 1.22, thickness);
      piece('snow', offset, 1.59, thickness, 0.08, thickness);
    }

    for (let i = 0; i < sections; i++) {
      for (const fraction of [0.25, 0.5, 0.75]) {
        piece('timber', start + (i + fraction) * step, 0.98, 0.095, 0.66, 0.105);
      }
    }
  }

  function profile(name, material, points, depth, x, y, z) {
    const shape = new THREE.Shape();
    shape.moveTo(...points[0]);
    for (let i = 1; i < points.length; i++) shape.lineTo(...points[i]);
    shape.closePath();

    const geometry = new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: false });
    geometry.translate(0, 0, -depth / 2);
    pairedMesh(name, geometry, materials[material], x, y, z);
  }

  function buildFacade(x, width, wallHeight, rise) {
    const z = -29.29;
    const depth = 2.72;
    const front = z + depth / 2;
    const half = width / 2;
    const overhang = 0.28;
    const edge = half + overhang;
    const edgeY = -rise * overhang / half;

    box('stone', x, 0.24, z, width + 0.08, 0.48, depth + 0.08);
    box('plaster', x, (wallHeight + 0.48) / 2, z, width, wallHeight - 0.48, depth);
    profile('Giebel', 'plaster', [[-half, 0], [0, rise], [half, 0]],
      depth, x, wallHeight, z);

    function roofLayer(name, material, bottom, top, roofDepth) {
      profile(name, material, [
        [-edge, edgeY + bottom], [0, rise + bottom], [edge, edgeY + bottom],
        [edge, edgeY + top], [0, rise + top], [-edge, edgeY + top],
      ], roofDepth, x, wallHeight, z);
    }

    roofLayer('Holzdach', 'roof', 0, 0.16, 3.38);
    roofLayer('Schneedecke', 'snow', 0.16, 0.30, 3.46);

    for (const side of [-1, 1]) {
      box('timber', x + side * (half - 0.12), (wallHeight + 0.48) / 2,
        front + 0.025, 0.19, wallHeight - 0.48, 0.11);
      const wx = x + side * width * 0.23;
      const wy = wallHeight * 0.63;
      box('timber', wx, wy, front + 0.035, 0.88, 1.02, 0.12);
      box('window', wx, wy, front + 0.099, 0.68, 0.81, 0.022);
      box('timber', wx, wy, front + 0.12, 0.055, 0.81, 0.03);
      box('timber', wx, wy, front + 0.12, 0.68, 0.052, 0.03);
      box('snow', wx, wy - 0.51, front + 0.09, 0.99, 0.075, 0.22);
    }

    box('timber', x, wallHeight - 0.10, front + 0.035, width, 0.18, 0.14);
  }

  function buildRidge() {
    // Punkte entlang des Bergkamms: X, Gipfelhöhe, Schneegrenze, Z am Grat.
    const ridge = [
      [-48, 8.0, 6.1, -31.62], [-42, 10.5, 8.0, -31.45],
      [-35, 15.2, 11.7, -31.80], [-29, 12.1, 9.5, -31.41],
      [-22, 17.1, 12.5, -31.75], [-16, 13.3, 10.0, -31.54],
      [-9, 9.0, 7.2, -31.38], [-3, 12.7, 9.5, -31.64],
      [4, 18.0, 13.0, -31.83], [10, 14.8, 11.1, -31.60],
      [17, 11.2, 8.5, -31.39], [24, 14.6, 10.9, -31.64],
      [30, 16.4, 12.1, -31.77], [36, 11.7, 9.0, -31.53],
      [42, 13.6, 10.2, -31.70], [48, 8.0, 6.1, -31.62],
    ];

    const positions = [];
    const colors = [];
    const rock = new THREE.Color(palette.rock);
    const snow = new THREE.Color(palette.snow);

    function triangle(a, b, c, base, shade) {
      const tone = base.clone().multiplyScalar(shade);
      for (const vertex of [a, b, c]) {
        positions.push(...vertex);
        colors.push(tone.r, tone.g, tone.b);
      }
    }

    function section([x, top, line, z], footZ) {
      return [
        [x, 0, footZ],
        [x, line, THREE.MathUtils.lerp(footZ, z, line / top)],
        [x, top, z],
      ];
    }

    for (const [footZ, rear] of [[-30.49, false], [-halfDepth, true]]) {
      for (let i = 0; i < ridge.length - 1; i++) {
        const left = section(ridge[i], footZ);
        const right = section(ridge[i + 1], footZ);
        for (let band = 0; band < 2; band++) {
          const a = left[band];
          const b = right[band];
          const c = right[band + 1];
          const d = left[band + 1];
          const color = band === 0 ? rock : snow;
          const shade = [0.86, 1, 0.94, 0.89][(i + band) % 4];
          if (rear) {
            triangle(a, c, b, color, shade);
            triangle(a, d, c, color, shade * 0.94);
          } else {
            triangle(a, b, c, color, shade);
            triangle(a, c, d, color, shade * 0.94);
          }
        }
      }
    }

    for (const [index, reverse] of [[0, false], [ridge.length - 1, true]]) {
      const front = section(ridge[index], -30.49);
      const rear = section(ridge[index], -halfDepth);
      const face = (a, b, c, color) => {
        triangle(a, reverse ? c : b, reverse ? b : c, color, 0.89);
      };
      face(front[0], front[1], rear[1], rock);
      face(front[0], rear[1], rear[0], rock);
      face(front[1], front[2], rear[1], snow);
    }

    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    geometry.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
    geometry.computeVertexNormals();

    const material = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1 });
    pairedMesh('Alpenkamm', geometry, material, 0, 0, 0, false);
  }

  buildRidge();
  buildFence(true);
  buildFence(false);

  for (const [x, width, wallHeight, rise] of [
    [-40, 8.1, 3.0, 2.05],
    [-27, 7.2, 3.7, 2.20],
    [-13, 8.6, 3.2, 2.35],
    [2, 7.6, 3.9, 2.25],
    [17, 8.4, 3.15, 2.1],
    [31, 7.1, 3.55, 2.30],
    [42, 5.6, 2.9, 1.85],
  ]) {
    buildFacade(x, width, wallHeight, rise);
  }

  const unitBox = new THREE.BoxGeometry(1, 1, 1);
  const matrix = new THREE.Matrix4();

  for (const [material, instances] of batches) {
    const mesh = new THREE.InstancedMesh(unitBox, materials[material], instances.length * 2);
    mesh.name = `Randkulisse – ${material}`;
    mesh.castShadow = material !== 'window';
    mesh.receiveShadow = true;

    let index = 0;
    for (const [x, y, z, width, boxHeight, depth] of instances) {
      for (const side of [1, -1]) {
        matrix.makeScale(width, boxHeight, depth);
        matrix.setPosition(side * x, y, side * z);
        mesh.setMatrixAt(index++, matrix);
      }
    }

    mesh.instanceMatrix.needsUpdate = true;
    root.add(mesh);
  }

  return root;
}
