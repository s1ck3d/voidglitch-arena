import * as THREE from 'three';

const WEST = -96;
const EAST = 96;
const NORTH = -72;
const SOUTH = 72;
const TOP = 0;
const BOTTOM = -1;

const ROUTE_CENTERS = [-60, 0, 60];
const ROUTE_HALF_WIDTH = 1.3;
const INLAY_WIDTH = 0.06;
const TERRAZZO_REPEAT = 2.4;

const PALETTES = {
  a: { edge: 0x4b4640, field: 0xc3b8a5, route: 0x82796a, inlay: 0x9d8150 },
  b: { edge: 0x3d4140, field: 0xb7b9ad, route: 0x747d75, inlay: 0x91805a },
};

function createTerrazzoTexture() {
  const size = 128;
  const pixels = new Uint8Array(size * size * 4);
  let seed = 0x14a7c3e9;

  function random() {
    seed = (Math.imul(1664525, seed) + 1013904223) >>> 0;
    return seed / 0x100000000;
  }

  function paint(x, y, tone) {
    const offset = (((y + size) % size) * size + ((x + size) % size)) * 4;
    pixels[offset] = tone;
    pixels[offset + 1] = tone;
    pixels[offset + 2] = tone;
    pixels[offset + 3] = 255;
  }

  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      paint(x, y, 227 + Math.floor(random() * 9));
    }
  }

  const tones = [129, 155, 179, 200, 246, 255];
  for (let chip = 0; chip < 420; chip++) {
    const x = Math.floor(random() * size);
    const y = Math.floor(random() * size);
    const tone = tones[Math.floor(random() * tones.length)];
    paint(x, y, tone);

    if (random() < 0.52) {
      const dx = random() < 0.5 ? -1 : 1;
      const dy = random() < 0.5 ? -1 : 1;
      paint(x + dx, y, tone);
      if (random() < 0.55) paint(x, y + dy, tone);
      if (random() < 0.25) paint(x + dx, y + dy, tone);
    }
  }

  const texture = new THREE.DataTexture(pixels, size, size);
  texture.name = 'Siegelbank · Terrazzo';
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  texture.magFilter = THREE.LinearFilter;
  texture.minFilter = THREE.LinearMipmapLinearFilter;
  texture.generateMipmaps = true;
  texture.anisotropy = 4;
  texture.needsUpdate = true;
  return texture;
}

export function createSiegbankFundament(variant = 'a') {
  const palette = variant === 'b' ? PALETTES.b : PALETTES.a;
  const terrazzo = createTerrazzoTexture();
  const materials = [
    new THREE.MeshStandardMaterial({ color: palette.edge, roughness: 0.94 }),
    new THREE.MeshStandardMaterial({ color: palette.field, map: terrazzo, roughness: 0.79 }),
    new THREE.MeshStandardMaterial({ color: palette.route, map: terrazzo, roughness: 0.79 }),
    new THREE.MeshStandardMaterial({ color: palette.inlay, metalness: 0.58, roughness: 0.56 }),
  ];

  const EDGE = 0;
  const FIELD = 1;
  const ROUTE = 2;
  const INLAY = 3;
  const batches = materials.map(() => []);
  const plainUVs = [[0, 0], [1, 0], [1, 1], [0, 1]];

  function quad(material, corners, normal, uvs = plainUVs) {
    batches[material].push({ corners, normal, uvs });
  }

  function floorBand(left, right, material) {
    const corners = [
      [left, TOP, NORTH],
      [left, TOP, SOUTH],
      [right, TOP, SOUTH],
      [right, TOP, NORTH],
    ];
    const uvs = corners.map(([x, , z]) => [
      (x - WEST) / TERRAZZO_REPEAT,
      (z - NORTH) / TERRAZZO_REPEAT,
    ]);
    quad(material, corners, [0, 1, 0], uvs);
  }

  // Alle Streifen sind Teil derselben ebenen Oberfläche, ohne aufgesetzte Flächen.
  let nextX = WEST;
  for (const center of ROUTE_CENTERS) {
    const left = center - ROUTE_HALF_WIDTH;
    const right = center + ROUTE_HALF_WIDTH;
    floorBand(nextX, left - INLAY_WIDTH, FIELD);
    floorBand(left - INLAY_WIDTH, left, INLAY);
    floorBand(left, right, ROUTE);
    floorBand(right, right + INLAY_WIDTH, INLAY);
    nextX = right + INLAY_WIDTH;
  }
  floorBand(nextX, EAST, FIELD);

  quad(EDGE, [
    [WEST, BOTTOM, NORTH], [EAST, BOTTOM, NORTH],
    [EAST, BOTTOM, SOUTH], [WEST, BOTTOM, SOUTH],
  ], [0, -1, 0]);
  quad(EDGE, [
    [WEST, BOTTOM, NORTH], [WEST, TOP, NORTH],
    [EAST, TOP, NORTH], [EAST, BOTTOM, NORTH],
  ], [0, 0, -1]);
  quad(EDGE, [
    [WEST, BOTTOM, SOUTH], [EAST, BOTTOM, SOUTH],
    [EAST, TOP, SOUTH], [WEST, TOP, SOUTH],
  ], [0, 0, 1]);
  quad(EDGE, [
    [WEST, BOTTOM, NORTH], [WEST, BOTTOM, SOUTH],
    [WEST, TOP, SOUTH], [WEST, TOP, NORTH],
  ], [-1, 0, 0]);
  quad(EDGE, [
    [EAST, BOTTOM, NORTH], [EAST, TOP, NORTH],
    [EAST, TOP, SOUTH], [EAST, BOTTOM, SOUTH],
  ], [1, 0, 0]);

  const geometry = new THREE.BufferGeometry();
  const positions = [];
  const normals = [];
  const texcoords = [];
  const indices = [];

  for (const [materialIndex, faces] of batches.entries()) {
    const start = indices.length;
    for (const { corners, normal, uvs } of faces) {
      const base = positions.length / 3;
      for (let i = 0; i < 4; i++) {
        positions.push(...corners[i]);
        normals.push(...normal);
        texcoords.push(...uvs[i]);
      }
      indices.push(base, base + 1, base + 2, base, base + 2, base + 3);
    }
    geometry.addGroup(start, indices.length - start, materialIndex);
  }

  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geometry.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3));
  geometry.setAttribute('uv', new THREE.Float32BufferAttribute(texcoords, 2));
  geometry.setIndex(indices);
  geometry.computeBoundingBox();
  geometry.computeBoundingSphere();

  const fundament = new THREE.Mesh(geometry, materials);
  fundament.name = 'Siegelbank · Fundament';
  fundament.receiveShadow = true;
  return fundament;
}
