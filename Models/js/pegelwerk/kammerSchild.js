import * as THREE from 'three';

const VARIANTS = {
  a: { name: 'Welle', label: 'WELLE' },
  b: { name: 'Ring', label: 'RING' },
  c: { name: 'Zahn', label: 'ZAHN' },
};

// Vektorschrift aus normierten Strichzügen: x = Zeichenbreite, y = 0 bis 1.
const GLYPHS = {
  W: [0.84, [[[0, 1], [0.18, 0], [0.42, 0.65], [0.66, 0], [0.84, 1]]]],
  E: [0.57, [[[0.57, 1], [0, 1], [0, 0], [0.57, 0]], [[0, 0.52], [0.46, 0.52]]]],
  L: [0.52, [[[0, 1], [0, 0], [0.52, 0]]]],
  R: [0.62, [
    [[0, 0], [0, 1], [0.43, 1], [0.58, 0.89], [0.58, 0.65], [0.43, 0.53], [0, 0.53]],
    [[0.30, 0.53], [0.62, 0]],
  ]],
  I: [0.38, [[[0, 1], [0.38, 1]], [[0.19, 1], [0.19, 0]], [[0, 0], [0.38, 0]]]],
  N: [0.63, [[[0, 0], [0, 1], [0.63, 0], [0.63, 1]]]],
  G: [0.65, [[
    [0.64, 0.85], [0.50, 1], [0.16, 1], [0, 0.84], [0, 0.16],
    [0.16, 0], [0.50, 0], [0.65, 0.15], [0.65, 0.46], [0.37, 0.46],
  ]]],
  Z: [0.60, [[[0, 1], [0.60, 1], [0, 0], [0.60, 0]]]],
  A: [0.68, [[[0, 0], [0.34, 1], [0.68, 0]], [[0.136, 0.40], [0.544, 0.40]]]],
  H: [0.62, [[[0, 0], [0, 1]], [[0.62, 0], [0.62, 1]], [[0, 0.52], [0.62, 0.52]]]],
};

function buildStrokes(paths, width) {
  const positions = [];
  const radius = width / 2;
  const capSegments = 12;

  function triangle(a, b, c) {
    positions.push(a[0], a[1], 0, b[0], b[1], 0, c[0], c[1], 0);
  }

  function cap(point) {
    const [x, y] = point;
    for (let i = 0; i < capSegments; i++) {
      const a = (i / capSegments) * Math.PI * 2;
      const b = ((i + 1) / capSegments) * Math.PI * 2;
      triangle(
        point,
        [x + radius * Math.cos(a), y + radius * Math.sin(a)],
        [x + radius * Math.cos(b), y + radius * Math.sin(b)],
      );
    }
  }

  for (const { points, closed = false } of paths) {
    for (const point of points) cap(point);

    const segmentCount = closed ? points.length : points.length - 1;
    for (let i = 0; i < segmentCount; i++) {
      const [ax, ay] = points[i];
      const [bx, by] = points[(i + 1) % points.length];
      const dx = bx - ax;
      const dy = by - ay;
      const length = Math.hypot(dx, dy);
      if (length === 0) continue;

      const nx = (-dy / length) * radius;
      const ny = (dx / length) * radius;
      const aLeft = [ax + nx, ay + ny];
      const aRight = [ax - nx, ay - ny];
      const bLeft = [bx + nx, by + ny];
      const bRight = [bx - nx, by - ny];
      triangle(aLeft, aRight, bLeft);
      triangle(bLeft, aRight, bRight);
    }
  }

  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  return geometry;
}

function buildLabel(label) {
  const height = 0.34;
  const spacing = 0.23;
  const glyphs = Array.from(label, (letter) => GLYPHS[letter]);
  const width = glyphs.reduce((sum, [advance]) => sum + advance, 0)
    + spacing * (glyphs.length - 1);
  const paths = [];
  let x = -width * height / 2;

  for (const [advance, strokes] of glyphs) {
    for (const stroke of strokes) {
      paths.push({
        points: stroke.map(([u, v]) => [x + u * height, (v - 0.5) * height]),
      });
    }
    x += (advance + spacing) * height;
  }

  return buildStrokes(paths, 0.045);
}

function buildSymbol(variant) {
  if (variant === 'b') {
    const points = Array.from({ length: 48 }, (_, i) => {
      const angle = (i / 48) * Math.PI * 2;
      return [0.203 * Math.cos(angle), 0.203 * Math.sin(angle)];
    });
    return buildStrokes([{ points, closed: true }], 0.058);
  }

  if (variant === 'c') {
    return buildStrokes([{
      points: [
        [-0.253, -0.126], [-0.169, 0.126], [-0.084, -0.126],
        [0, 0.126], [0.084, -0.126], [0.169, 0.126], [0.253, -0.126],
      ],
    }], 0.058);
  }

  const points = Array.from({ length: 37 }, (_, i) => {
    const t = i / 36;
    return [(t - 0.5) * 0.51, 0.137 * Math.sin(t * Math.PI * 4)];
  });
  return buildStrokes([{ points }], 0.058);
}

/**
 * Mittig geankertes Schild, 2,8 × 0,18 × 0,9 m (Breite × Tiefe × Höhe).
 * Leseflächen zeigen lokal nach ±Z. Am Schleusenportal um Y um π/2 drehen,
 * damit das Schild aus beiden Richtungen des Ost–West-Laufwegs lesbar ist.
 */
export function createKammerSchild(variant = 'a') {
  const key = variant === 'b' || variant === 'c' ? variant : 'a';
  const { name, label } = VARIANTS[key];
  const sign = new THREE.Group();
  sign.name = `KammerSchild_${name}`;

  const steel = new THREE.MeshStandardMaterial({
    color: 0x68767a,
    metalness: 0.55,
    roughness: 0.48,
  });
  const panel = new THREE.MeshBasicMaterial({ color: 0x172327 });
  const divider = new THREE.MeshBasicMaterial({ color: 0x869495 });
  const lettering = new THREE.MeshBasicMaterial({
    color: 0xf5f0df,
    toneMapped: false,
  });

  function addMesh(parent, geometry, material, x = 0, y = 0, z = 0) {
    const mesh = new THREE.Mesh(geometry, material);
    mesh.position.set(x, y, z);
    parent.add(mesh);
    return mesh;
  }

  addMesh(sign, new THREE.BoxGeometry(2.8, 0.9, 0.14), steel);

  const horizontalRail = new THREE.BoxGeometry(2.8, 0.07, 0.18);
  const verticalRail = new THREE.BoxGeometry(0.07, 0.76, 0.18);
  for (const side of [-1, 1]) {
    addMesh(sign, horizontalRail, steel, 0, side * 0.415);
    addMesh(sign, verticalRail, steel, side * 1.365);
  }

  const faceGeometry = new THREE.PlaneGeometry(2.66, 0.76);
  const dividerGeometry = new THREE.PlaneGeometry(0.016, 0.56);
  const symbolGeometry = buildSymbol(key);
  const labelGeometry = buildLabel(label);
  const fastenerGeometry = new THREE.CylinderGeometry(0.024, 0.024, 0.009, 12);
  fastenerGeometry.rotateX(Math.PI / 2);

  for (const [side, rotation] of [['Vorderseite', 0], ['Rückseite', Math.PI]]) {
    const face = new THREE.Group();
    face.name = side;
    face.rotation.y = rotation;
    sign.add(face);

    addMesh(face, faceGeometry, panel, 0, 0, 0.075);
    addMesh(face, dividerGeometry, divider, -0.52, 0, 0.081);
    addMesh(face, symbolGeometry, lettering, -0.91, 0, 0.082);
    addMesh(face, labelGeometry, lettering, 0.43, 0, 0.082);

    for (const x of [-1.26, 1.26]) {
      for (const y of [-0.30, 0.30]) {
        addMesh(face, fastenerGeometry, steel, x, y, 0.082);
      }
    }
  }

  return sign;
}
