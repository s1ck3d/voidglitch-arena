import * as THREE from 'three';

const WIDTH = 4;
const HEIGHT = 5;
const DEPTH = 0.8;
const RESOLUTION = 512;
const TAU = Math.PI * 2;

const geometry = new THREE.BoxGeometry(WIDTH, HEIGHT, DEPTH);
const surfaces = new Map();

const endMaterial = new THREE.MeshStandardMaterial({
  name: 'Pulsader_Felswand_Stirnseite',
  color: 0x29262d,
  roughness: 0.96,
});

const topMaterial = new THREE.MeshStandardMaterial({
  name: 'Pulsader_Felswand_Oberseite',
  color: 0x363139,
  roughness: 0.94,
});

const bottomMaterial = new THREE.MeshStandardMaterial({
  name: 'Pulsader_Felswand_Unterseite',
  color: 0x1c1a1f,
  roughness: 1,
});

function mix(a, b, t) {
  return a + (b - a) * t;
}

function clamp01(value) {
  return Math.max(0, Math.min(1, value));
}

function smoothstep(min, max, value) {
  const t = clamp01((value - min) / (max - min));
  return t * t * (3 - 2 * t);
}

function hash(x, y, seed) {
  let n = Math.imul(x + 1, 0x9e3779b1)
    ^ Math.imul(y + 1, 0x85ebca77)
    ^ seed;
  n = Math.imul(n ^ (n >>> 16), 0x7feb352d);
  n = Math.imul(n ^ (n >>> 15), 0x846ca68b);
  return ((n ^ (n >>> 16)) >>> 0) / 0xffffffff;
}

// Periodisches Werterauschen; die X-Texturkanten schließen bündig an.
function noise(u, v, cellsX, cellsY, seed) {
  const x = u * cellsX;
  const y = v * cellsY;
  const ix = Math.floor(x);
  const iy = Math.floor(y);
  const tx = smoothstep(0, 1, x - ix);
  const ty = smoothstep(0, 1, y - iy);

  const x0 = ix % cellsX;
  const y0 = iy % cellsY;
  const x1 = (x0 + 1) % cellsX;
  const y1 = (y0 + 1) % cellsY;

  return mix(
    mix(hash(x0, y0, seed), hash(x1, y0, seed), tx),
    mix(hash(x0, y1, seed), hash(x1, y1, seed), tx),
    ty,
  );
}

function makeTexture(pixels, name, colorSpace) {
  const texture = new THREE.DataTexture(
    pixels, RESOLUTION, RESOLUTION, THREE.RGBAFormat,
  );
  texture.name = name;
  texture.colorSpace = colorSpace;
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  texture.magFilter = THREE.LinearFilter;
  texture.minFilter = THREE.LinearMipmapLinearFilter;
  texture.generateMipmaps = true;
  texture.needsUpdate = true;
  return texture;
}

function writeGray(pixels, i, value) {
  const byte = Math.round(255 * clamp01(value));
  pixels[i] = pixels[i + 1] = pixels[i + 2] = byte;
  pixels[i + 3] = 255;
}

function fissureCenter(base, v, seed) {
  return base
    + 0.10 * (noise(base, v, 4, 7, seed) - 0.5)
    + 0.036 * (noise(base, v, 6, 27, seed + 1) - 0.5);
}

function makeSurface(variant) {
  const isB = variant === 'b';
  const albedo = new Uint8Array(RESOLUTION * RESOLUTION * 4);
  const relief = new Uint8Array(albedo.length);
  const glow = isB ? new Uint8Array(albedo.length) : null;

  for (let y = 0; y < RESOLUTION; y++) {
    const v = (y + 0.5) / RESOLUTION;
    const mainX = isB ? fissureCenter(0.58, v, 101) : 0;
    const leftX = isB ? fissureCenter(0.24, v, 131) : 0;
    const rightX = isB ? fissureCenter(0.81, v, 151) : 0;

    for (let x = 0; x < RESOLUTION; x++) {
      const u = (x + 0.5) / RESOLUTION;
      const i = 4 * (y * RESOLUTION + x);
      const broad = noise(u, v, 5, 6, 17);
      const warp = noise(u, v, 9, 11, 31);
      const chips = noise(u, v, 29, 37, 59);
      const grain = noise(u, v, 129, 157, 83);

      let stone = 45 + 20 * (broad - 0.5)
        + 9 * (chips - 0.5) + 8 * (grain - 0.5);
      let height = 0.54 + 0.16 * (chips - 0.5) + 0.10 * (grain - 0.5);
      let berry = 0;
      let lime = 0;

      if (!isB) {
        // Leicht versetzte waagerechte Lagen mit dunklen Schichtfugen.
        const phase = 15 * v + 0.58 * (broad - 0.5) + 0.22 * (warp - 0.5);
        const distance = Math.abs(phase - Math.round(phase));
        const seam = 1 - smoothstep(0.025, 0.18, distance);
        const ledge = Math.sin(TAU * phase);

        stone += 5 * ledge - 11 * seam;
        height += 0.075 * ledge - 0.17 * seam;
        berry = 0.22 * seam * smoothstep(0.30, 0.73, chips);
      } else {
        // Durchgehender Hauptriss und zwei stellenweise auslaufende Nebenrisse.
        const dMain = Math.abs(u - mainX);
        const main = 1 - smoothstep(0.003, 0.014, dMain);
        const left = (1 - smoothstep(0.002, 0.010, Math.abs(u - leftX)))
          * smoothstep(0.26, 0.62, warp);
        const right = (1 - smoothstep(0.002, 0.011, Math.abs(u - rightX)))
          * smoothstep(0.32, 0.69, broad);
        const crack = Math.max(main, 0.83 * left, 0.88 * right);
        const halo = 1 - smoothstep(0.010, 0.038, dMain);

        stone -= 16 * crack;
        height -= 0.25 * crack;
        berry = 0.46 * Math.max(halo * (0.5 + 0.5 * chips), left, right);

        // Nur der schmale Mineralkern leuchtet; keine zusätzliche Lichtquelle.
        const core = 1 - smoothstep(0.0015, 0.008, dMain);
        lime = core * smoothstep(0.43, 0.71, chips)
          * smoothstep(0.02, 0.10, Math.min(v, 1 - v));
      }

      const mineral = 0.32 * lime;
      albedo[i]     = Math.round(mix(mix(stone,     90, berry), 127, mineral));
      albedo[i + 1] = Math.round(mix(mix(stone - 3, 37, berry), 158, mineral));
      albedo[i + 2] = Math.round(mix(mix(stone + 4, 71, berry),  53, mineral));
      albedo[i + 3] = 255;

      writeGray(relief, i, height);
      if (glow) writeGray(glow, i, 0.40 * lime);
    }
  }

  const material = new THREE.MeshStandardMaterial({
    name: `Pulsader_Felswand_Fels_${variant}`,
    map: makeTexture(albedo, `Pulsader_Felswand_Farbe_${variant}`, THREE.SRGBColorSpace),
    bumpMap: makeTexture(relief, `Pulsader_Felswand_Relief_${variant}`, THREE.NoColorSpace),
    bumpScale: isB ? 0.045 : 0.035,
    roughness: isB ? 0.89 : 0.93,
    metalness: 0,
  });

  if (glow) {
    material.emissive.setHex(0xb8f24b);
    material.emissiveMap = makeTexture(
      glow, 'Pulsader_Felswand_Mineralmaske_b', THREE.NoColorSpace,
    );
    material.emissiveIntensity = 0.14;
  }

  return material;
}

export function createPulsaderRockWall(variant = 'a') {
  const key = variant === 'b' ? 'b' : 'a';

  if (!surfaces.has(key)) {
    surfaces.set(key, makeSurface(key));
  }

  const group = new THREE.Group();
  group.name = `Pulsader_04_Felswand_${key}`;

  const face = surfaces.get(key);
  // BoxGeometry-Reihenfolge: +X, −X, +Y, −Y, +Z, −Z.
  const wall = new THREE.Mesh(geometry, [
    endMaterial,
    endMaterial,
    topMaterial,
    bottomMaterial,
    face,
    face,
  ]);
  wall.name = 'Felswandsegment';
  wall.position.y = HEIGHT / 2;
  wall.castShadow = true;
  wall.receiveShadow = true;
  group.add(wall);

  return group;
}
