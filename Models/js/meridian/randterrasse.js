import * as THREE from 'three';

const WIDTH = 22;
const HEIGHT = 2.4;
const DEPTH = 8;

const TEXTURE_WIDTH = 1024;
const TEXTURE_HEIGHT = 384;
const MARK_SPACING = 4;
const SQRT_3 = Math.sqrt(3);

function hash01(x, z) {
  let n = Math.imul(x + 1, 374761393) ^ Math.imul(z + 1, 668265263);
  n = Math.imul(n ^ (n >>> 13), 1274126177);
  return ((n ^ (n >>> 16)) >>> 0) / 4294967296;
}

function coverage(distance, feather) {
  return Math.min(1, Math.max(0, 0.5 - distance / feather));
}

function createGravelTexture(isSouth) {
  const pixels = new Uint8Array(TEXTURE_WIDTH * TEXTURE_HEIGHT * 4);
  const feather = Math.max(WIDTH / TEXTURE_WIDTH, DEPTH / TEXTURE_HEIGHT);
  const markOffsets = new Float32Array(TEXTURE_WIDTH);
  let offset = 0;

  for (let ix = 0; ix < TEXTURE_WIDTH; ix++) {
    const x = ((ix + 0.5) / TEXTURE_WIDTH - 0.5) * WIDTH;
    const nearestMark = Math.round(x / MARK_SPACING) * MARK_SPACING;
    markOffsets[ix] = Math.abs(nearestMark) <= 8 ? x - nearestMark : Infinity;
  }

  for (let iz = 0; iz < TEXTURE_HEIGHT; iz++) {
    // Die erste Texturzeile liegt auf der Oberseite an der Südkante.
    const z = (0.5 - (iz + 0.5) / TEXTURE_HEIGHT) * DEPTH;
    const edge = coverage(DEPTH / 2 - Math.abs(z) - 0.13, feather);

    for (let ix = 0; ix < TEXTURE_WIDTH; ix++) {
      const grain = (hash01(ix, iz) - 0.5) * 32;
      const stone = (hash01(ix >> 1, iz >> 1) - 0.5) * 24;
      const shade = grain + stone;
      let r = 167 + shade;
      let g = 159 + shade;
      let b = 144 + shade;

      // Die seitlichen Randstreifen lassen beide Rampenanschlüsse frei.
      r += (110 + shade * 0.4 - r) * edge;
      g += (108 + shade * 0.4 - g) * edge;
      b += (102 + shade * 0.4 - b) * edge;

      const dx = markOffsets[ix];
      if (Math.abs(dx) < 0.8 && Math.abs(z) < 0.8) {
        // Norden: Dreieck mit Spitze nach −Z. Süden: Kreis.
        const distance = isSouth
          ? Math.hypot(dx, z) - 0.47
          : Math.max(z - 0.33, (SQRT_3 * Math.abs(dx) - z - 0.66) / 2);

        const outline = coverage(distance - 0.065, feather);
        const fill = coverage(distance, feather);

        r += (62 - r) * outline;
        g += (59 - g) * outline;
        b += (54 - b) * outline;
        r += (242 + grain * 0.12 - r) * fill;
        g += (239 + grain * 0.12 - g) * fill;
        b += (226 + grain * 0.12 - b) * fill;
      }

      pixels[offset++] = Math.round(r);
      pixels[offset++] = Math.round(g);
      pixels[offset++] = Math.round(b);
      pixels[offset++] = 255;
    }
  }

  const texture = new THREE.DataTexture(
    pixels,
    TEXTURE_WIDTH,
    TEXTURE_HEIGHT,
    THREE.RGBAFormat,
    THREE.UnsignedByteType,
  );

  texture.colorSpace = THREE.SRGBColorSpace;
  texture.generateMipmaps = true;
  texture.minFilter = THREE.LinearMipmapLinearFilter;
  texture.magFilter = THREE.LinearFilter;
  texture.anisotropy = 4;
  texture.needsUpdate = true;

  return texture;
}

/**
 * Baustein 08: Kiesquerung mit Granitflanken.
 * Variante a: Nord, Dreiecke. Variante b: Süd, Kreise.
 * Lokaler Ursprung: mittig auf Bodenniveau. Platzierung bei z = −34 bzw. +34.
 */
export function createMeridianRandterrasse(variant = 'a') {
  const isSouth = variant === 'b';
  const group = new THREE.Group();
  group.name = isSouth ? 'Meridian-Randterrasse-Süd' : 'Meridian-Randterrasse-Nord';

  const granite = new THREE.MeshStandardMaterial({
    name: 'Granitflanken',
    color: 0x77736c,
    roughness: 0.95,
  });

  const gravel = new THREE.MeshStandardMaterial({
    name: isSouth ? 'Kies mit Kreismarken' : 'Kies mit Dreiecksmarken',
    map: createGravelTexture(isSouth),
    roughness: 1,
  });

  // Ein geschlossener Körper von y = 0 bis y = 2,4; die Marken liegen
  // in der Textur und verändern die ebene Lauffläche nicht.
  const geometry = new THREE.BoxGeometry(WIDTH, HEIGHT, DEPTH);
  geometry.translate(0, HEIGHT / 2, 0);

  const terrace = new THREE.Mesh(geometry, [
    granite, // +X
    granite, // −X
    gravel,  // +Y
    granite, // −Y
    granite, // +Z
    granite, // −Z
  ]);

  terrace.name = 'Terrassenkörper';
  terrace.castShadow = true;
  terrace.receiveShadow = true;
  group.add(terrace);

  return group;
}
