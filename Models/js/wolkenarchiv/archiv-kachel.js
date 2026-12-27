import * as THREE from 'three';

const SIZE = 8;
const HEIGHT = 0.2;
const PANELS = 4;
const RESOLUTION = 512;
const TAU = 2 * Math.PI;

const geometry = new THREE.BoxGeometry(SIZE, HEIGHT, SIZE);
geometry.translate(0, HEIGHT / 2, 0);

const sideMaterial = new THREE.MeshStandardMaterial({
  color: 0xaaa0bb,
  roughness: 0.88,
});

const materialSets = new Map();

function distanceToJoint(t) {
  const panelCoordinate = t * PANELS;
  const position = panelCoordinate - Math.floor(panelCoordinate);
  return Math.min(position, 1 - position) * (SIZE / PANELS);
}

function grainAt(x, y) {
  let hash = Math.imul(x + 1, 0x9e3779b1)
    ^ Math.imul(y + 1, 0x85ebca6b);
  hash = Math.imul(hash ^ (hash >>> 16), 0x7feb352d);
  return ((hash ^ (hash >>> 15)) >>> 0) / 0x100000000;
}

function paintedStroke(u, v, start, end, row) {
  const nearestU = THREE.MathUtils.clamp(u, start, end);
  const distance = Math.hypot(u - nearestU, v - row) * SIZE;
  return 1 - THREE.MathUtils.smoothstep(distance, 0.035, 0.065);
}

function createSurfaceTexture(variant) {
  const pixels = new Uint8Array(RESOLUTION * RESOLUTION * 4);
  const mix = THREE.MathUtils.lerp;
  const smoothstep = THREE.MathUtils.smoothstep;

  for (let y = 0; y < RESOLUTION; y++) {
    const v = (y + 0.5) / RESOLUTION;
    const jointV = distanceToJoint(v);

    for (let x = 0; x < RESOLUTION; x++) {
      const u = (x + 0.5) / RESOLUTION;
      const jointDistance = Math.min(distanceToJoint(u), jointV);
      const ceramic = smoothstep(jointDistance, 0.012, 0.038);

      // Ganzzahlige Frequenzen halten den Farbverlauf an den Rändern bündig.
      const tone = 2.8 * Math.sin(TAU * (2 * u + v))
        + 1.8 * Math.cos(TAU * (u - 3 * v))
        + 2.4 * (grainAt(x, y) - 0.5);

      // Leitstriche liegen innerhalb eines Porzellanfelds, fern von den Fugen.
      const ink = variant === 'b'
        ? Math.max(
            paintedStroke(u, v, 0.29, 0.46, 0.065),
            paintedStroke(u, v, 0.32, 0.46, 0.095),
          )
        : 0;

      const offset = 4 * (y * RESOLUTION + x);
      pixels[offset]     = Math.round(mix(174, mix(228 + tone, 128, ink), ceramic));
      pixels[offset + 1] = Math.round(mix(166, mix(222 + tone, 104, ink), ceramic));
      pixels[offset + 2] = Math.round(mix(189, mix(238 + tone, 176, ink), ceramic));
      pixels[offset + 3] = 255;
    }
  }

  const texture = new THREE.DataTexture(
    pixels, RESOLUTION, RESOLUTION, THREE.RGBAFormat, THREE.UnsignedByteType,
  );
  texture.name = `Wolkenarchiv_Porzellan_${variant}`;
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
  texture.magFilter = THREE.LinearFilter;
  texture.minFilter = THREE.LinearMipmapLinearFilter;
  texture.generateMipmaps = true;
  texture.needsUpdate = true;
  return texture;
}

function getMaterials(variant) {
  if (!materialSets.has(variant)) {
    const topMaterial = new THREE.MeshStandardMaterial({
      map: createSurfaceTexture(variant),
      roughness: 0.76,
    });

    // BoxGeometry-Reihenfolge: +X, −X, +Y, −Y, +Z, −Z.
    materialSets.set(variant, [
      sideMaterial, sideMaterial, topMaterial,
      sideMaterial, sideMaterial, sideMaterial,
    ]);
  }
  return materialSets.get(variant);
}

export function createArchiveTile(variant = 'a') {
  if (variant !== 'a' && variant !== 'b') {
    throw new RangeError('createArchiveTile: Variante muss "a" oder "b" sein.');
  }

  const group = new THREE.Group();
  group.name = `Wolkenarchiv_B01_Keramikboden_${variant}`;

  const slab = new THREE.Mesh(geometry, getMaterials(variant));
  slab.name = 'Porzellanplatte';
  slab.receiveShadow = true;
  group.add(slab);

  return group;
}
