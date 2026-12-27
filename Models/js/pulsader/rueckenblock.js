import * as THREE from 'three';

const HALF = 2;
const HEIGHT = 2;
const ROWS = [0, 0.15, 0.33, 0.53, 0.72, 0.91, 1];

const mix = (a, b, t) => a + (b - a) * t;
const clamp01 = x => Math.min(1, Math.max(0, x));
const ease = x => {
  const t = clamp01(x);
  return t * t * (3 - 2 * t);
};
const byte = x => Math.round(Math.min(255, Math.max(0, x)));

function hash(x, y, seed) {
  let h = Math.imul(x, 374761393) ^ Math.imul(y, 668265263) ^ seed;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967295;
}

function noise(x, y, seed) {
  const ix = Math.floor(x);
  const iy = Math.floor(y);
  const u = ease(x - ix);
  const v = ease(y - iy);

  return mix(
    mix(hash(ix, iy, seed), hash(ix + 1, iy, seed), u),
    mix(hash(ix, iy + 1, seed), hash(ix + 1, iy + 1, seed), u),
    v,
  );
}

// Dieselbe Höhenlinie steuert den Bruch im Mesh und die Ader in der Textur.
function fractureHeight(u) {
  return 0.53
    + (noise(u * 9, 0, 71) - 0.5) * 0.12
    + (noise(u * 21, 0, 73) - 0.5) * 0.025;
}

function limeVein(u, v) {
  const center = fractureHeight(u);
  const width = mix(0.004, 0.012, noise(u * 17, 0, 83));
  const main = (1 - ease((Math.abs(v - center) - width * 0.5) / width))
    * ease((u - 0.08) / 0.07)
    * ease((0.93 - u) / 0.08);

  const branchCenter = center + 0.45 * (u - 0.52);
  const branch = (1 - ease((Math.abs(v - branchCenter) - 0.002) / 0.005))
    * ease((u - 0.52) / 0.025)
    * ease((0.73 - u) / 0.075);

  return Math.max(main, branch * 0.8);
}

function dataTexture(bytes, width, height, name, colorSpace) {
  const texture = new THREE.DataTexture(
    bytes, width, height, THREE.RGBAFormat, THREE.UnsignedByteType,
  );
  texture.name = name;
  texture.colorSpace = colorSpace;
  texture.magFilter = THREE.LinearFilter;
  texture.minFilter = THREE.LinearMipmapLinearFilter;
  texture.generateMipmaps = true;
  texture.needsUpdate = true;
  return texture;
}

function slateMaterial(kind) {
  const top = kind === 'plateau';
  const broken = kind === 'bruchkante';
  const width = 256;
  const height = top ? 256 : 128;
  const color = new Uint8Array(width * height * 4);
  const glow = broken ? new Uint8Array(color.length) : null;

  for (let y = 0; y < height; y++) {
    const v = (y + 0.5) / height;

    for (let x = 0; x < width; x++) {
      const u = (x + 0.5) / width;
      const warp = noise(u * 7, v * 3, 19) - 0.5;
      const strata = v * (top ? 9 : 13) + warp * (top ? 0.7 : 0.42);
      const distance = Math.abs(strata - Math.round(strata));
      const groove = 1 - ease((distance - 0.014) / 0.078);
      const lip = 1 - ease((Math.abs(distance - 0.11) - 0.012) / 0.05);
      const berry = groove * ease((noise(u * 6, strata * 0.24, 29) - 0.26) / 0.48);
      const stone = (noise(u * 13, v * (top ? 11 : 22), 31) - 0.5) * 21
        + (hash(x, y, 37) - 0.5) * 7
        - groove * 19 + lip * 5;
      const base = top ? 58 : 45;
      const vein = broken ? limeVein(u, v) : 0;
      const i = (y * width + x) * 4;

      color[i]     = byte(mix(base + stone + berry * 31, 182, vein));
      color[i + 1] = byte(mix(base + stone + 1 - berry * 5, 241, vein));
      color[i + 2] = byte(mix(base + stone + 7 + berry * 24, 55, vein));
      color[i + 3] = 255;

      if (glow) {
        const level = byte(255 * vein);
        glow[i] = glow[i + 1] = glow[i + 2] = level;
        glow[i + 3] = 255;
      }
    }
  }

  const material = new THREE.MeshStandardMaterial({
    name: `PULSADER_Schiefer_${kind}`,
    map: dataTexture(color, width, height, `${kind}_Farbe`, THREE.SRGBColorSpace),
    roughness: top ? 0.91 : 0.95,
    metalness: 0,
  });

  if (glow) {
    material.emissive.setHex(0xb6f137);
    material.emissiveIntensity = 0.36;
    material.emissiveMap = dataTexture(
      glow, width, height, `${kind}_Adermaske`, THREE.NoColorSpace,
    );
  }

  return material;
}

export function createPulsaderRidgeBlock(variant = 'a') {
  if (variant !== 'a' && variant !== 'b') {
    throw new RangeError("Rückenblock: Variante muss 'a' oder 'b' sein.");
  }

  const broken = variant === 'b';
  const columns = broken ? 24 : 16;
  const front = ROWS.map((level, row) =>
    Array.from({ length: columns + 1 }, (_, col) => {
      const u = col / columns;
      const edge = ease(6 * Math.min(u, 1 - u));
      const x = mix(-HALF, HALF, u);
      if (row === 0) return [x, 0, HALF];

      if (row === ROWS.length - 1) {
        const bevel = broken
          ? mix(0.065, 0.22, noise(u * 10, 0, 53))
          : mix(0.018, 0.065, noise(u * 7, 0, 53));
        return [x, HEIGHT, HALF - bevel * edge];
      }

      const levelOffset = (noise(u * 8, row * 1.3, 59) - 0.5)
        * (broken ? 0.045 : 0.023) * edge;
      const y = HEIGHT * (broken && row === 3
        ? fractureHeight(u)
        : level + levelOffset);

      const recess = broken
        ? (row === 3 ? 0.12 : 0.025) + 0.085 * noise(u * 12, row * 2, 61)
        : (row % 2 ? 0.03 : 0.008) + 0.024 * noise(u * 9, row, 61);
      return [x, y, HALF - recess * edge];
    }),
  );

  const geometry = new THREE.BufferGeometry();
  const positions = [];
  const uvs = [];

  function patch(materialIndex, build) {
    const start = positions.length / 3;
    build();
    geometry.addGroup(start, positions.length / 3 - start, materialIndex);
  }

  function quad(a, b, c, d, project, flip = false) {
    const triangles = flip ? [a, b, d, b, c, d] : [a, b, c, a, c, d];
    for (const point of triangles) {
      positions.push(...point);
      uvs.push(...project(point));
    }
  }

  const uvFront = ([x, y]) => [(x + HALF) / (2 * HALF), y / HEIGHT];
  const uvBack = ([x, y]) => [(HALF - x) / (2 * HALF), y / HEIGHT];
  const uvLeft = ([, y, z]) => [(z + HALF) / (2 * HALF), y / HEIGHT];
  const uvRight = ([, y, z]) => [(HALF - z) / (2 * HALF), y / HEIGHT];
  const uvFlat = ([x, , z]) => [(x + HALF) / (2 * HALF), (HALF - z) / (2 * HALF)];

  patch(broken ? 2 : 0, () => {
    for (let row = 0; row < front.length - 1; row++) {
      for (let col = 0; col < columns; col++) {
        quad(
          front[row][col], front[row][col + 1],
          front[row + 1][col + 1], front[row + 1][col],
          uvFront, broken && (row + col) % 2 === 0,
        );
      }
    }
  });

  patch(1, () => {
    const rim = front[front.length - 1];
    for (let col = 0; col < columns; col++) {
      const a = rim[col];
      const b = rim[col + 1];
      quad(a, b, [b[0], HEIGHT, -HALF], [a[0], HEIGHT, -HALF], uvFlat);
    }
  });

  patch(0, () => {
    quad([HALF, 0, -HALF], [-HALF, 0, -HALF],
      [-HALF, HEIGHT, -HALF], [HALF, HEIGHT, -HALF], uvBack);
    quad([-HALF, 0, -HALF], [-HALF, 0, HALF],
      [-HALF, HEIGHT, HALF], [-HALF, HEIGHT, -HALF], uvLeft);
    quad([HALF, 0, HALF], [HALF, 0, -HALF],
      [HALF, HEIGHT, -HALF], [HALF, HEIGHT, HALF], uvRight);
    quad([-HALF, 0, -HALF], [HALF, 0, -HALF],
      [HALF, 0, HALF], [-HALF, 0, HALF], uvFlat);
  });

  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geometry.computeVertexNormals();
  geometry.computeBoundingBox();
  geometry.computeBoundingSphere();

  const materials = [slateMaterial('schichtkante'), slateMaterial('plateau')];
  if (broken) materials.push(slateMaterial('bruchkante'));

  const mesh = new THREE.Mesh(geometry, materials);
  mesh.name = 'PULSADER_Schieferkoerper';
  mesh.castShadow = true;
  mesh.receiveShadow = true;

  const group = new THREE.Group();
  group.name = `PULSADER_Rueckenblock_${variant}`;
  group.add(mesh);
  return group;
}
