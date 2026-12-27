import * as THREE from 'three';

const SIZE = 4;
const RES = 256;
const GREEN = [52, 115, 75]; // #34734b
const SAND = [217, 186, 131]; // #d9ba83 – Sandstufe wie boden-kachel.js
const HUMUS = [64, 50, 37];
const LEAF_COLORS = [
  [131, 89, 48],
  [157, 112, 62],
  [104, 72, 45],
  [166, 128, 73],
  [83, 105, 58],
  [55, 87, 52],
];

const clamp01 = (x) => Math.min(1, Math.max(0, x));
const mix = (a, b, t) => a + (b - a) * t;
const wrap = (x, size) => ((x % size) + size) % size;
const byte = (x) => Math.round(Math.min(255, Math.max(0, x)));

function smoothstep(a, b, x) {
  const t = clamp01((x - a) / (b - a));
  return t * t * (3 - 2 * t);
}

function hash(x, y, seed) {
  let h = Math.imul(x ^ seed, 0x45d9f3b) ^ Math.imul(y + seed, 0x27d4eb2d);
  h = Math.imul(h ^ (h >>> 16), 0x7feb352d);
  return ((h ^ (h >>> 15)) >>> 0) / 4294967296;
}

function tileNoise(u, v, cells, seed) {
  const x = u * cells;
  const y = v * cells;
  const ix = Math.floor(x);
  const iy = Math.floor(y);
  const tx = smoothstep(0, 1, x - ix);
  const ty = smoothstep(0, 1, y - iy);
  const x0 = wrap(ix, cells);
  const x1 = wrap(ix + 1, cells);
  const y0 = wrap(iy, cells);
  const y1 = wrap(iy + 1, cells);

  return mix(
    mix(hash(x0, y0, seed), hash(x1, y0, seed), tx),
    mix(hash(x0, y1, seed), hash(x1, y1, seed), tx),
    ty,
  );
}

function createGroundTexture(hasSandEdge) {
  const pixels = new Uint8Array(RES * RES * 4);
  const cover = new Float32Array(RES * RES);

  // v = 0 liegt nach der Rotation der Plane an der +Z-Kante.
  for (let y = 0; y < RES; y++) {
    const v = (y + 0.5) / RES;

    for (let x = 0; x < RES; x++) {
      const u = (x + 0.5) / RES;
      const p = y * RES + x;
      const i = p * 4;
      const broad = tileNoise(u, v, 5, 17);
      const fine = tileNoise(u, v, 26, 41);
      const grain = hash(x, y, 79) - 0.5;

      const bend = (tileNoise(u, v, 3, 121) - 0.5) * 0.22
        + (tileNoise(u, v, 9, 151) - 0.5) * 0.06;
      const forest = hasSandEdge ? smoothstep(0.15, 0.81, v + bend) : 1;
      cover[p] = forest;

      const moss = smoothstep(0.23, 0.78, broad * 0.7 + fine * 0.3);
      const forestShade = (broad - 0.5) * 22 + (fine - 0.5) * 26 + grain * 18;
      // Zur Außenkante hin nur noch feines Korn, keine breiten Farbflecken.
      const sandShade = (broad - 0.5) * 10 * smoothstep(0, 0.15, v)
        + (fine - 0.5) * 7 + grain * 10;

      for (let c = 0; c < 3; c++) {
        const soil = mix(HUMUS[c], GREEN[c], moss) + forestShade;
        pixels[i + c] = byte(mix(SAND[c] + sandShade, soil, forest));
      }
      pixels[i + 3] = 255;
    }
  }

  // Beide Varianten verwenden dieselbe Blattverteilung.
  // Am Waldrand dünnt die Deckung aus; zur Sandkante verschwindet sie ganz.
  let state = 0x1f4b3a95;
  const random = () => {
    state ^= state << 13;
    state ^= state >>> 17;
    state ^= state << 5;
    return (state >>> 0) / 4294967296;
  };

  for (let leaf = 0; leaf < 900; leaf++) {
    const cx = random() * RES;
    const cy = random() * RES;
    const angle = random() * Math.PI * 2;
    const cos = Math.cos(angle);
    const sin = Math.sin(angle);
    const length = 2.5 + random() * 7.5; // Halblänge in Texeln
    const width = length * (0.22 + random() * 0.23);
    const color = LEAF_COLORS[Math.floor(random() * LEAF_COLORS.length)];
    const opacity = 0.58 + random() * 0.36;
    const threshold = 0.16 + random() * 0.74;
    const radius = Math.ceil(length + width + 2);

    for (let y = Math.floor(cy) - radius; y <= Math.floor(cy) + radius; y++) {
      for (let x = Math.floor(cx) - radius; x <= Math.floor(cx) + radius; x++) {
        const dx = x + 0.5 - cx;
        const dy = y + 0.5 - cy;
        const along = (dx * cos + dy * sin) / length;
        if (Math.abs(along) >= 1) continue;

        const profile = 1 - along * along;
        const across = -dx * sin + dy * cos - width * 0.22 * profile;
        const edge = clamp01(width * Math.pow(profile, 0.8) - Math.abs(across) + 0.5);
        if (edge === 0) continue;

        const p = wrap(y, RES) * RES + wrap(x, RES);
        const forest = cover[p];
        const alpha = opacity * edge * forest
          * smoothstep(threshold - 0.13, threshold + 0.09, forest);
        if (alpha === 0) continue;

        const vein = (1 - smoothstep(0.05, 0.8, Math.abs(across))) * profile;
        const shade = 7 * across / width + 24 * vein - 9 * (1 - edge);
        const i = p * 4;

        for (let c = 0; c < 3; c++) {
          pixels[i + c] = byte(mix(pixels[i + c], color[c] + shade, alpha));
        }
      }
    }
  }

  const texture = new THREE.DataTexture(
    pixels, RES, RES, THREE.RGBAFormat, THREE.UnsignedByteType,
  );
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = hasSandEdge ? THREE.ClampToEdgeWrapping : THREE.RepeatWrapping;
  texture.magFilter = THREE.LinearFilter;
  texture.minFilter = THREE.LinearMipmapLinearFilter;
  texture.generateMipmaps = true;
  texture.needsUpdate = true;
  return texture;
}

export function createDschungelboden(variant = 'a') {
  if (variant !== 'a' && variant !== 'b') {
    throw new RangeError("Dschungelboden: Variante muss 'a' oder 'b' sein.");
  }

  const group = new THREE.Group();
  group.name = `Dschungelboden_${variant}`;

  const geometry = new THREE.PlaneGeometry(SIZE, SIZE);
  geometry.rotateX(-Math.PI / 2);

  const material = new THREE.MeshStandardMaterial({
    map: createGroundTexture(variant === 'b'),
    roughness: 0.96,
  });

  const floor = new THREE.Mesh(geometry, material);
  floor.name = 'Bodenoberflaeche';
  floor.receiveShadow = true;
  floor.userData.walkable = true;
  group.add(floor);

  return group;
}
