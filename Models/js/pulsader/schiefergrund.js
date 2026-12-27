import * as THREE from 'three';

const SIZE = 4;
const HEIGHT = 0.25;
const RESOLUTION = 192;
const TAU = Math.PI * 2;

const geometry = new THREE.BoxGeometry(SIZE, HEIGHT, SIZE);
const surfaces = new Map();

const sideMaterial = new THREE.MeshStandardMaterial({
  name: 'Pulsader_Schieferflanke',
  color: 0x29262b,
  roughness: 0.94,
});

const bottomMaterial = new THREE.MeshStandardMaterial({
  name: 'Pulsader_Schieferunterseite',
  color: 0x1c1a1f,
  roughness: 1,
});

function mix(a, b, t) {
  return a + (b - a) * t;
}

function smoothstep(min, max, value) {
  const t = Math.max(0, Math.min(1, (value - min) / (max - min)));
  return t * t * (3 - 2 * t);
}

function hash(x, z, seed) {
  let n = Math.imul(x + 1, 0x9e3779b1)
    ^ Math.imul(z + 1, 0x85ebca77)
    ^ seed;
  n = Math.imul(n ^ (n >>> 16), 0x7feb352d);
  n = Math.imul(n ^ (n >>> 15), 0x846ca68b);
  return ((n ^ (n >>> 16)) >>> 0) / 0xffffffff;
}

// Periodisches Werterauschen: u = 0 und u = 1 treffen aufeinander,
// ebenso v = 0 und v = 1.
function noise(u, v, cells, seed) {
  const x = u * cells;
  const z = v * cells;
  const ix = Math.floor(x);
  const iz = Math.floor(z);
  const tx = smoothstep(0, 1, x - ix);
  const tz = smoothstep(0, 1, z - iz);

  const x0 = ix % cells;
  const z0 = iz % cells;
  const x1 = (x0 + 1) % cells;
  const z1 = (z0 + 1) % cells;

  return mix(
    mix(hash(x0, z0, seed), hash(x1, z0, seed), tx),
    mix(hash(x0, z1, seed), hash(x1, z1, seed), tx),
    tz,
  );
}

function makeTexture(pixels, name, colorSpace) {
  const texture = new THREE.DataTexture(
    pixels, RESOLUTION, RESOLUTION, THREE.RGBAFormat,
  );
  texture.name = name;
  texture.colorSpace = colorSpace;
  texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
  texture.magFilter = THREE.LinearFilter;
  texture.minFilter = THREE.LinearMipmapLinearFilter;
  texture.generateMipmaps = true;
  texture.needsUpdate = true;
  return texture;
}

function makeSurface(variant) {
  const isB = variant === 'b';
  const rgba = new Uint8Array(RESOLUTION * RESOLUTION * 4);
  const glow = new Uint8Array(rgba.length);

  for (let z = 0; z < RESOLUTION; z++) {
    for (let x = 0; x < RESOLUTION; x++) {
      const u = x / (RESOLUTION - 1);
      const v = z / (RESOLUTION - 1);
      const i = 4 * (z * RESOLUTION + x);

      const broad = noise(u, v, 5, 17);
      const warp = noise(u, v, 9, 31);
      const chips = noise(u, v, 21, 59);
      const grain = noise(u, v, 72, 83);

      const phase = TAU * (2 * u + v + 0.46 * broad + 0.14 * warp);
      const layers = Math.sin(phase);
      const vein = 1 - smoothstep(0.018, 0.14, Math.abs(layers));
      const fractures = smoothstep(0.34, 0.71, chips);

      const edge = Math.min(u, v, 1 - u, 1 - v);
      const interior = smoothstep(0.025, 0.15, edge);
      const tint = interior * (isB ? 0.92 : 0.30) * vein * fractures;
      const fleck = interior * (isB ? 1 : 0.38)
        * vein * smoothstep(0.66, 0.86, chips);

      const slate = 45 + 19 * (broad - 0.5)
        + 8 * (grain - 0.5) + 4 * layers + 6 * vein;

      rgba[i]     = Math.round(mix(slate, 106, tint) + 15 * fleck);
      rgba[i + 1] = Math.round(mix(slate - 2, 42, tint) + 40 * fleck);
      rgba[i + 2] = Math.round(mix(slate + 3, 81, tint) - 8 * fleck);
      rgba[i + 3] = 255;

      const mask = Math.round(185 * fleck);
      glow[i] = glow[i + 1] = glow[i + 2] = mask;
      glow[i + 3] = 255;
    }
  }

  return new THREE.MeshStandardMaterial({
    name: `Pulsader_Schiefergrund_${variant}`,
    map: makeTexture(rgba, `Pulsader_Stein_${variant}`, THREE.SRGBColorSpace),
    roughness: 0.86,
    metalness: 0,
    emissive: 0xb8f24b,
    emissiveMap: makeTexture(
      glow, `Pulsader_Mineralmaske_${variant}`, THREE.NoColorSpace,
    ),
    emissiveIntensity: isB ? 0.34 : 0.20,
  });
}

export function createPulsaderFloor(variant = 'a') {
  const key = variant === 'b' ? 'b' : 'a';
  if (!surfaces.has(key)) {
    surfaces.set(key, makeSurface(key));
  }

  const group = new THREE.Group();
  group.name = `Pulsader_01_Schiefergrund_${key}`;

  // BoxGeometry-Materialreihenfolge: +X, −X, +Y, −Y, +Z, −Z.
  const tile = new THREE.Mesh(geometry, [
    sideMaterial,
    sideMaterial,
    surfaces.get(key),
    bottomMaterial,
    sideMaterial,
    sideMaterial,
  ]);
  tile.name = 'Schieferplatte';
  tile.position.y = HEIGHT / 2;
  tile.receiveShadow = true;
  group.add(tile);

  return group;
}
