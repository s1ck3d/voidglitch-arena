import * as THREE from 'three';

const HEIGHT = 3.40;
const TAU = 2 * Math.PI;
const TEXTURE_WIDTH = 256;
const TEXTURE_HEIGHT = 512;

// Profilpunkte [Radius, Höhe] in Metern, jeweils von unten nach oben.
// Nur Sockel und Kapitell schließen den Pfeiler an den Außenenden.
const PROFILES = [
  {
    name: 'Sockel',
    points: [
      [0.000, 0.000],
      [0.505, 0.000],
      [0.550, 0.045],
      [0.550, 0.150],
      [0.510, 0.190],
      [0.490, 0.190],
      [0.490, 0.310],
      [0.460, 0.340],
      [0.445, 0.340],
      [0.415, 0.375],
      [0.415, 0.490],
    ],
  },
  {
    name: 'Schaft',
    points: [
      [0.415, 0.490],
      [0.415, 0.620],
      [0.400, 0.920],
      [0.400, 2.500],
      [0.415, 2.800],
      [0.415, 2.930],
    ],
  },
  {
    name: 'Kapitell',
    points: [
      [0.415, 2.930],
      [0.415, 3.010],
      [0.445, 3.055],
      [0.490, 3.055],
      [0.490, 3.180],
      [0.550, 3.240],
      [0.550, 3.355],
      [0.505, 3.400],
      [0.000, 3.400],
    ],
  },
];

const variantCache = new Map();
let porcelainTexture;

function grainAt(x, y) {
  let hash = Math.imul(x + 1, 0x9e3779b1)
    ^ Math.imul(y + 1, 0x85ebca6b);
  hash = Math.imul(hash ^ (hash >>> 16), 0x7feb352d);
  return ((hash ^ (hash >>> 15)) >>> 0) / 0x100000000;
}

function bandAt(y, start, end, feather = 0.008) {
  const { smoothstep } = THREE.MathUtils;
  return smoothstep(y, start - feather, start)
    * (1 - smoothstep(y, end, end + feather));
}

function createPorcelainTexture() {
  const pixels = new Uint8Array(TEXTURE_WIDTH * TEXTURE_HEIGHT * 4);
  const { lerp } = THREE.MathUtils;

  for (let row = 0; row < TEXTURE_HEIGHT; row++) {
    const v = (row + 0.5) / TEXTURE_HEIGHT;
    const y = v * HEIGHT;

    const lilac = Math.max(
      bandAt(y, 0.048, 0.143),
      bandAt(y, 0.344, 0.376),
      bandAt(y, 3.012, 3.053),
      bandAt(y, 3.245, 3.350),
    );

    const iris = Math.max(
      bandAt(y, 0.225, 0.273),
      bandAt(y, 3.099, 3.147),
    );

    for (let col = 0; col < TEXTURE_WIDTH; col++) {
      const u = (col + 0.5) / TEXTURE_WIDTH;
      // Periodische Glasurwolken halten den Übergang an der UV-Naht bündig.
      const tone = 2.3 * Math.sin(TAU * (3 * u + 1.4 * v))
        + 1.4 * Math.cos(TAU * (7 * u - 2 * v))
        + 2.2 * (grainAt(col, row) - 0.5);

      const offset = 4 * (row * TEXTURE_WIDTH + col);
      pixels[offset]     = Math.round(lerp(lerp(247, 213, lilac), 65, iris) + tone);
      pixels[offset + 1] = Math.round(lerp(lerp(243, 201, lilac), 39, iris) + tone);
      pixels[offset + 2] = Math.round(lerp(lerp(250, 230, lilac), 103, iris) + tone);
      pixels[offset + 3] = 255;
    }
  }

  const texture = new THREE.DataTexture(
    pixels, TEXTURE_WIDTH, TEXTURE_HEIGHT,
    THREE.RGBAFormat, THREE.UnsignedByteType,
  );
  texture.name = 'Wolkenarchiv_B05_Porzellanglasur';
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.ClampToEdgeWrapping;
  texture.magFilter = THREE.LinearFilter;
  texture.minFilter = THREE.LinearMipmapLinearFilter;
  texture.generateMipmaps = true;
  texture.needsUpdate = true;
  return texture;
}

function getVariantAssets(variant) {
  if (variantCache.has(variant)) return variantCache.get(variant);

  const faceted = variant === 'b';
  const segments = faceted ? 8 : 64;
  const phiStart = faceted ? Math.PI / 8 : 0;

  // Beim Achteck bestimmt der Inkreisradius das Außenmaß auf X und Z.
  const radiusScale = faceted ? 1 / Math.cos(phiStart) : 1;

  porcelainTexture ??= createPorcelainTexture();
  const material = new THREE.MeshStandardMaterial({
    map: porcelainTexture,
    roughness: 0.54,
    metalness: 0,
    flatShading: faceted,
  });
  material.name = `Wolkenarchiv_B05_Porzellan_${variant}`;

  const parts = PROFILES.map(({ name, points }) => {
    const profile = points.map(([radius, y]) =>
      new THREE.Vector2(radius * radiusScale, y),
    );
    const geometry = new THREE.LatheGeometry(profile, segments, phiStart, TAU);
    geometry.name = `Wolkenarchiv_B05_${name}_${variant}`;

    // Die Glasurbänder folgen der tatsächlichen Höhe, nicht dem Profilindex.
    const positions = geometry.getAttribute('position');
    const uv = geometry.getAttribute('uv');
    for (let i = 0; i < uv.count; i++) {
      uv.setY(i, positions.getY(i) / HEIGHT);
    }
    uv.needsUpdate = true;

    return { name, geometry };
  });

  const assets = { material, parts };
  variantCache.set(variant, assets);
  return assets;
}

export function createPorcelainPier(variant = 'a') {
  if (variant !== 'a' && variant !== 'b') {
    throw new RangeError('createPorcelainPier: Variante muss "a" oder "b" sein.');
  }

  const group = new THREE.Group();
  group.name = `Wolkenarchiv_B05_Porzellanpfeiler_${variant}`;

  const { material, parts } = getVariantAssets(variant);
  for (const { name, geometry } of parts) {
    const mesh = new THREE.Mesh(geometry, material);
    mesh.name = name;
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    group.add(mesh);
  }

  return group;
}
