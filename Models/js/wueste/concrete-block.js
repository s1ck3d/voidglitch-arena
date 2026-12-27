import * as THREE from 'three';

const WIDTH = 2;
const HEIGHT = 0.9;
const DEPTH = 0.8;
const BEVEL = 0.028;

const CONCRETE = [151, 144, 131];
const SAND = [190, 163, 117];
const RUST = [139, 78, 47];
const YELLOW = [225, 181, 43];
const DARK = [91, 85, 75];

// Reihenfolge der Materialgruppen von THREE.BoxGeometry.
const FACE_SIZES = [
  [DEPTH, HEIGHT], [DEPTH, HEIGHT], // +X, -X
  [WIDTH, DEPTH], [WIDTH, DEPTH],   // +Y, -Y
  [WIDTH, HEIGHT], [WIDTH, HEIGHT], // +Z, -Z
];

function clamp01(value) {
  return Math.max(0, Math.min(1, value));
}

function smoothstep(min, max, value) {
  const t = clamp01((value - min) / (max - min));
  return t * t * (3 - 2 * t);
}

function hash2(x, y, seed) {
  let h = seed ^ Math.imul(x, 374761393) ^ Math.imul(y, 668265263);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}

function noise2(x, y, seed) {
  const ix = Math.floor(x);
  const iy = Math.floor(y);
  const fx = x - ix;
  const fy = y - iy;
  const u = fx * fx * (3 - 2 * fx);
  const v = fy * fy * (3 - 2 * fy);

  const a = hash2(ix, iy, seed);
  const b = hash2(ix + 1, iy, seed);
  const c = hash2(ix, iy + 1, seed);
  const d = hash2(ix + 1, iy + 1, seed);
  return THREE.MathUtils.lerp(
    THREE.MathUtils.lerp(a, b, u),
    THREE.MathUtils.lerp(c, d, u),
    v,
  );
}

function mixColor(color, tint, amount) {
  for (let i = 0; i < 3; i++) {
    color[i] += (tint[i] - color[i]) * amount;
  }
}

function makeTexture(data, width, height, format, colorSpace) {
  const texture = new THREE.DataTexture(data, width, height, format);
  texture.colorSpace = colorSpace;
  texture.generateMipmaps = true;
  texture.minFilter = THREE.LinearMipmapLinearFilter;
  texture.magFilter = THREE.LinearFilter;
  texture.needsUpdate = true;
  return texture;
}

function makeFaceMaterial(face, seed, paintedFace, name) {
  const [width, height] = FACE_SIZES[face];
  const cols = Math.ceil(width * 112);
  const rows = Math.ceil(height * 112);
  const pixels = new Uint8Array(cols * rows * 4);
  const relief = new Uint8Array(cols * rows);
  const wall = face !== 2 && face !== 3;
  const faceSeed = seed ^ Math.imul(face + 1, 2654435761);

  const rustX = width * (0.18 + 0.64 * hash2(1, 0, faceSeed));
  const rustTop = 0.58 + 0.26 * hash2(2, 0, faceSeed);
  const paintX = face === 4 ? width * 0.33 : width * 0.67;

  for (let row = 0; row < rows; row++) {
    const y = (row + 0.5) / rows * height;

    for (let col = 0; col < cols; col++) {
      const x = (col + 0.5) / cols * width;
      const index = row * cols + col;
      const cloud = noise2(x * 4, y * 4, faceSeed);
      const aggregate = noise2(x * 34, y * 34, faceSeed + 1);
      const grain = hash2(col, row, faceSeed + 2);
      const pits = smoothstep(0.68, 0.92, aggregate)
        * smoothstep(0.46, 0.9, grain);

      const shade = (cloud - 0.5) * 26
        + (aggregate - 0.5) * 17
        + (grain - 0.5) * 13
        - pits * 29;
      const color = CONCRETE.map((channel) => channel + shade);

      const sand = wall
        ? 1 - smoothstep(0.01, 0.25, y + (cloud - 0.5) * 0.14)
        : face === 2 ? cloud * 0.22 : 0.56;
      mixColor(color, SAND, sand * 0.67);

      if (wall) {
        const streakNoise = noise2(x * 39, y * 9, faceSeed + 3);
        const streakX = rustX + (cloud - 0.5) * 0.023;
        const streakWidth = 0.012 + 0.027 * smoothstep(0.17, rustTop, y);
        const streak = (1 - smoothstep(
          streakWidth * 0.3, streakWidth, Math.abs(x - streakX),
        )) * smoothstep(0.17, rustTop - 0.06, y)
           * (1 - smoothstep(rustTop, rustTop + 0.045, y));
        mixColor(color, RUST, streak * (0.32 + 0.52 * streakNoise));
      }

      if (face === paintedFace) {
        const distress = noise2(x * 55, y * 55, faceSeed + 4);
        const edgeWear = (distress - 0.5) * 0.035;
        const panel = (1 - smoothstep(0.31, 0.33, Math.abs(x - paintX) + edgeWear))
          * smoothstep(0.27, 0.29, y + edgeWear)
          * (1 - smoothstep(0.57, 0.59, y + edgeWear));
        const stripe = Math.floor((x + y * 0.85) / 0.115) % 2;
        const adhesion = smoothstep(0.15, 0.44, distress + (grain - 0.5) * 0.18);
        mixColor(color, stripe === 0 ? YELLOW : DARK, panel * adhesion * 0.88);
      }

      for (let channel = 0; channel < 3; channel++) {
        pixels[index * 4 + channel] = Math.round(
          Math.max(0, Math.min(255, color[channel])),
        );
      }
      pixels[index * 4 + 3] = 255;
      relief[index] = Math.round(255 * clamp01(
        0.52 + (aggregate - 0.5) * 0.31 + (grain - 0.5) * 0.12 - pits * 0.27,
      ));
    }
  }

  return new THREE.MeshStandardMaterial({
    name: `${name}.Face${face}`,
    map: makeTexture(pixels, cols, rows, THREE.RGBAFormat, THREE.SRGBColorSpace),
    bumpMap: makeTexture(relief, cols, rows, THREE.RedFormat, THREE.NoColorSpace),
    bumpScale: 0.022,
    roughness: 0.96,
    metalness: 0,
  });
}

// Legt die äußeren Gitterreihen an die Fase statt mitten auf die Fläche.
function bevelGrid(value, halfSize) {
  const step = Math.round(2 * value / halfSize);
  if (Math.abs(step) === 2) return Math.sign(step) * halfSize;
  return step * (halfSize - BEVEL);
}

function makeBlockGeometry() {
  const geometry = new THREE.BoxGeometry(WIDTH, HEIGHT, DEPTH, 4, 4, 4);
  const position = geometry.getAttribute('position');
  const normal = geometry.getAttribute('normal');
  const uv = geometry.getAttribute('uv');
  const hx = WIDTH / 2;
  const hy = HEIGHT / 2;
  const hz = DEPTH / 2;

  for (let i = 0; i < position.count; i++) {
    const uHalf = normal.getX(i) !== 0 ? hz : hx;
    const vHalf = normal.getY(i) !== 0 ? hz : hy;
    uv.setXY(
      i,
      0.5 + bevelGrid((uv.getX(i) * 2 - 1) * uHalf, uHalf) / (2 * uHalf),
      0.5 + bevelGrid((uv.getY(i) * 2 - 1) * vHalf, vHalf) / (2 * vHalf),
    );

    const x = bevelGrid(position.getX(i), hx);
    const y = bevelGrid(position.getY(i), hy);
    const z = bevelGrid(position.getZ(i), hz);

    // Projiziert die äußeren Gitterpunkte auf den abgerundeten Rand.
    const bx = THREE.MathUtils.clamp(x, -hx + BEVEL, hx - BEVEL);
    const by = THREE.MathUtils.clamp(y, -hy + BEVEL, hy - BEVEL);
    const bz = THREE.MathUtils.clamp(z, -hz + BEVEL, hz - BEVEL);
    const dx = x - bx;
    const dy = y - by;
    const dz = z - bz;
    const length = Math.hypot(dx, dy, dz);
    const nx = dx / length;
    const ny = dy / length;
    const nz = dz / length;

    position.setXYZ(i, bx + nx * BEVEL, by + ny * BEVEL + hy, bz + nz * BEVEL);
    normal.setXYZ(i, nx, ny, nz);
  }

  position.needsUpdate = true;
  normal.needsUpdate = true;
  uv.needsUpdate = true;
  geometry.computeBoundingBox();
  geometry.computeBoundingSphere();
  return geometry;
}

export function createConcreteBlock(variant = 'a') {
  const label = String(variant);
  let seed = 2166136261;
  for (let i = 0; i < label.length; i++) {
    seed = Math.imul(seed ^ label.charCodeAt(i), 16777619);
  }

  const group = new THREE.Group();
  group.name = `ConcreteBlock_${label}`;

  const paintedFace = label === 'a' ? 4 : label === 'b' ? 5 : 4 + (seed & 1);
  const materials = FACE_SIZES.map((_, face) =>
    makeFaceMaterial(face, seed, paintedFace, group.name),
  );

  const mesh = new THREE.Mesh(makeBlockGeometry(), materials);
  mesh.name = 'ConcreteBody';
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  group.add(mesh);

  return group;
}
