import * as THREE from 'three';

const WIDTH = 4;
const DEPTH = 0.7;
const HEIGHT = 0.04;
const SYMBOL_POSITIONS = [-1.32, 0, 1.32];

function createBand(points, thickness) {
  const shape = new THREE.Shape();
  const half = thickness / 2;

  shape.moveTo(points[0][0], points[0][1] + half);
  for (let i = 1; i < points.length; i += 1) {
    const [x, y] = points[i];
    shape.lineTo(x, y + half);
  }
  for (let i = points.length - 1; i >= 0; i -= 1) {
    const [x, y] = points[i];
    shape.lineTo(x, y - half);
  }
  shape.closePath();

  return shape;
}

function createWelle() {
  const points = [];
  const segments = 32;

  for (let i = 0; i <= segments; i += 1) {
    const t = i / segments;
    points.push([(t - 0.5) * 0.84, 0.12 * Math.sin(t * Math.PI * 2)]);
  }

  return createBand(points, 0.075);
}

function createRing() {
  const shape = new THREE.Shape();
  shape.absarc(0, 0, 0.21, 0, Math.PI * 2, false);
  shape.closePath();

  const hole = new THREE.Path();
  hole.absarc(0, 0, 0.135, 0, Math.PI * 2, true);
  hole.closePath();
  shape.holes.push(hole);

  return shape;
}

function createZahn() {
  return createBand([
    [-0.42, -0.11],
    [-0.28, 0.14],
    [-0.14, -0.11],
    [0, 0.14],
    [0.14, -0.11],
    [0.28, 0.14],
    [0.42, -0.11],
  ], 0.085);
}

export function createLaufStreifen(variant = 'a') {
  const strip = new THREE.Group();
  let symbol;

  switch (variant) {
    case 'b':
      strip.name = 'Laufstreifen – Ring';
      symbol = createRing();
      break;
    case 'c':
      strip.name = 'Laufstreifen – Zahn';
      symbol = createZahn();
      break;
    case 'a':
    default:
      strip.name = 'Laufstreifen – Welle';
      symbol = createWelle();
      break;
  }

  const edgeMaterial = new THREE.MeshStandardMaterial({
    color: 0x343a3d,
    roughness: 0.88,
  });
  const topMaterial = new THREE.MeshStandardMaterial({
    color: 0x343a3d,
    roughness: 0.88,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -2,
  });
  const symbolMaterial = new THREE.MeshStandardMaterial({
    color: 0xf2eee2,
    roughness: 0.82,
    polygonOffset: true,
    polygonOffsetFactor: -2,
    polygonOffsetUnits: -4,
  });

  // Die Oberseite bleibt physisch auf y = 0; der Tiefenversatz trennt die
  // sichtbaren Flächen vom Hallenboden, ohne eine Schwelle zu erzeugen.
  const base = new THREE.Mesh(
    new THREE.BoxGeometry(WIDTH, HEIGHT, DEPTH),
    [
      edgeMaterial, edgeMaterial,
      topMaterial, edgeMaterial,
      edgeMaterial, edgeMaterial,
    ],
  );
  base.position.y = -HEIGHT / 2;
  base.receiveShadow = true;
  strip.add(base);

  const symbolGeometry = new THREE.ShapeGeometry(symbol, 32);
  symbolGeometry.rotateX(-Math.PI / 2);

  for (const x of SYMBOL_POSITIONS) {
    const marking = new THREE.Mesh(symbolGeometry, symbolMaterial);
    marking.position.x = x;
    marking.receiveShadow = true;
    strip.add(marking);
  }

  return strip;
}
