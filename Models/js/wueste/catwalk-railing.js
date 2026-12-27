import * as THREE from 'three';

const LENGTH = 4;
const HEIGHT = 1;
const DEPTH = 0.15;

const FOOT_HEIGHT = 0.018;
const HANDRAIL_HEIGHT = 0.062;
const POST_X = [-1.9, -0.64, 0.64, 1.9];

const PALETTE = {
  steel: 0x4b5352,
  rust: 0x9c5136,
  sand: 0xc6a171,
  yellow: 0xc4a34f,
};

const boxCache = new Map();
let materials;
let boltGeometry;

function hash(x, y, seed) {
  let h = Math.imul(x + 1, 0x45d9f3b)
    ^ Math.imul(y + 1, 0x119de1f3)
    ^ seed;
  h = Math.imul(h ^ (h >>> 16), 0x45d9f3b);
  return ((h ^ (h >>> 16)) >>> 0) / 0xffffffff;
}

// Periodisches Wertrauschen: Die Textur lässt sich ohne sichtbare Naht kacheln.
function noise(u, v, cells, seed) {
  const x = u * cells;
  const y = v * cells;
  const x0 = Math.floor(x);
  const y0 = Math.floor(y);
  const x1 = (x0 + 1) % cells;
  const y1 = (y0 + 1) % cells;
  const dx = x - x0;
  const dy = y - y0;
  const sx = dx * dx * (3 - 2 * dx);
  const sy = dy * dy * (3 - 2 * dy);
  const { lerp } = THREE.MathUtils;

  return lerp(
    lerp(hash(x0, y0, seed), hash(x1, y0, seed), sx),
    lerp(hash(x0, y1, seed), hash(x1, y1, seed), sx),
    sy,
  );
}

function makeTexture(data, size, colorSpace) {
  const texture = new THREE.DataTexture(data, size, size, THREE.RGBAFormat);
  texture.colorSpace = colorSpace;
  texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
  texture.magFilter = THREE.LinearFilter;
  texture.minFilter = THREE.LinearMipmapLinearFilter;
  texture.generateMipmaps = true;
  texture.needsUpdate = true;
  return texture;
}

function makeWeatheredMaterial(name, painted) {
  const size = 128;
  const color = new Uint8Array(size * size * 4);
  const roughness = new Uint8Array(color.length);
  const { clamp, lerp } = THREE.MathUtils;

  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const u = (x + 0.5) / size;
      const v = (y + 0.5) / size;
      const patches = noise(u, v, 7, 41);
      const flecks = noise(u, v, 34, 97);
      const grain = hash(x, y, 173);

      const chips = painted ? clamp((patches * 0.45 + flecks * 0.55 - 0.62) * 4, 0, 1) : 0;
      const rust = clamp((patches * 0.75 + flecks * 0.25 - 0.60) * 2.8, 0, 0.82)
        * (painted ? 0.18 + chips * 0.82 : 1);
      const dust = clamp((noise(u, v, 5, 211) - 0.38) * 0.56, 0, 0.32);
      const tone = 0.89 + flecks * 0.16 + grain * 0.09;
      const i = (y * size + x) * 4;
      const matte = Math.round(clamp(0.72 + dust * 0.35 + rust * 0.2, 0, 1) * 255);

      for (let c = 0; c < 3; c++) {
        const shift = (2 - c) * 8;
        const steel = (PALETTE.steel >> shift) & 255;
        const yellow = (PALETTE.yellow >> shift) & 255;
        const oxide = (PALETTE.rust >> shift) & 255;
        const sand = (PALETTE.sand >> shift) & 255;
        const base = painted ? lerp(yellow, steel, chips) : steel;
        color[i + c] = Math.round(clamp(lerp(lerp(base, oxide, rust), sand, dust) * tone, 0, 255));
        roughness[i + c] = matte;
      }

      color[i + 3] = roughness[i + 3] = 255;
    }
  }

  return new THREE.MeshStandardMaterial({
    name,
    map: makeTexture(color, size, THREE.SRGBColorSpace),
    roughnessMap: makeTexture(roughness, size, THREE.NoColorSpace),
    roughness: 1,
    metalness: painted ? 0.12 : 0.38,
  });
}

function getBox(width, height, depth) {
  const key = `${width}:${height}:${depth}`;
  if (boxCache.has(key)) return boxCache.get(key);

  const geometry = new THREE.BoxGeometry(width, height, depth);
  const uv = geometry.getAttribute('uv');
  // BoxGeometry: +X, -X, +Y, -Y, +Z, -Z. Eine Kachel deckt 0,30 m ab.
  const faceSizes = [
    [depth, height], [depth, height],
    [width, depth], [width, depth],
    [width, height], [width, height],
  ];

  for (let face = 0; face < faceSizes.length; face++) {
    const [uSize, vSize] = faceSizes[face];
    for (let i = face * 4; i < face * 4 + 4; i++) {
      uv.setXY(i, uv.getX(i) * uSize / 0.30, uv.getY(i) * vSize / 0.30);
    }
  }
  uv.needsUpdate = true;
  boxCache.set(key, geometry);
  return geometry;
}

export function createCatwalkRailing(variant = 'a') {
  const isB = variant === 'b';
  materials ??= {
    steel: makeWeatheredMaterial('Schieferstahl · Rost und Sand', false),
    yellow: makeWeatheredMaterial('Verblichenes Signalgelb', true),
    bolts: new THREE.MeshStandardMaterial({
      name: 'Schieferstahl · Schraubenköpfe',
      color: PALETTE.steel,
      metalness: 0.48,
      roughness: 0.79,
    }),
  };
  boltGeometry ??= new THREE.CylinderGeometry(0.009, 0.009, 0.010, 6);

  const group = new THREE.Group();
  group.name = `DesertWasteland_CatwalkRailing_${isB ? 'B' : 'A'}`;

  function attach(mesh, name) {
    mesh.name = name;
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    group.add(mesh);
  }

  function addBox(name, material, x, y, width, height, depth) {
    const mesh = new THREE.Mesh(getBox(width, height, depth), material);
    mesh.position.set(x, y, 0);
    attach(mesh, name);
  }

  function addBatch(name, geometry, material, positions) {
    const mesh = new THREE.InstancedMesh(geometry, material, positions.length);
    const matrix = new THREE.Matrix4();
    positions.forEach(([x, y, z], i) => {
      mesh.setMatrixAt(i, matrix.makeTranslation(x, y, z));
    });
    mesh.instanceMatrix.needsUpdate = true;
    mesh.computeBoundingSphere();
    attach(mesh, name);
  }

  const postHeight = HEIGHT - HANDRAIL_HEIGHT - FOOT_HEIGHT;
  addBatch('Fußplatten', getBox(0.18, FOOT_HEIGHT, DEPTH), materials.steel,
    POST_X.map((x) => [x, FOOT_HEIGHT / 2, 0]));
  addBatch('Pfosten', getBox(0.06, postHeight, 0.06), materials.steel,
    POST_X.map((x) => [x, FOOT_HEIGHT + postHeight / 2, 0]));

  const boltPositions = [];
  for (const x of POST_X) {
    for (const dx of [-0.059, 0.059]) {
      for (const z of [-0.049, 0.049]) {
        boltPositions.push([x + dx, FOOT_HEIGHT + 0.005, z]);
      }
    }
  }
  addBatch('Ankerschrauben', boltGeometry, materials.bolts, boltPositions);

  addBox('Knieholm', materials.steel, 0, 0.54, 3.96, 0.044, 0.046);
  addBox('Fußleiste', materials.steel, 0, 0.115, 3.96, 0.13, 0.032);

  // A markiert beide Enden, B die Mitte. Die Segmente stoßen bündig aneinander.
  const left = -LENGTH / 2;
  const right = LENGTH / 2;
  const segments = isB
    ? [[left, -0.24, false], [-0.24, 0.24, true], [0.24, right, false]]
    : [[left, -1.68, true], [-1.68, 1.68, false], [1.68, right, true]];

  segments.forEach(([x0, x1, marked], i) => {
    addBox(
      `Handlauf_${i + 1}`,
      marked ? materials.yellow : materials.steel,
      (x0 + x1) / 2,
      HEIGHT - HANDRAIL_HEIGHT / 2,
      x1 - x0,
      HANDRAIL_HEIGHT,
      0.068,
    );
  });

  return group;
}
