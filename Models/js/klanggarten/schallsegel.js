// klanggarten-acoustic-screen.js
import * as THREE from 'three';

const WIDTH = 8;
const HEIGHT = 2.6;
const DEPTH = 0.65;

function createFaceMaterial(horizontal) {
  const textureWidth = 1024;
  const textureHeight = 384;
  const colors = new Uint8Array(textureWidth * textureHeight * 4);
  const heights = new Uint8Array(colors.length);

  const sandstone = [210, 191, 159];
  const brass = [164, 137, 87];
  const lavender = [151, 143, 161];
  const frameWidth = 0.14;
  const fieldInset = 0.175;
  const slatCount = horizontal ? 11 : 36;

  for (let y = 0; y < textureHeight; y++) {
    const v = ((y + 0.5) / textureHeight) * HEIGHT;

    for (let x = 0; x < textureWidth; x++) {
      const u = ((x + 0.5) / textureWidth) * WIDTH;
      const edgeDistance = Math.min(u, WIDTH - u, v, HEIGHT - v);
      const i = (y * textureWidth + x) * 4;

      let color = sandstone;
      let brightness = 1;
      let relief = 1;

      if (edgeDistance >= fieldInset) {
        const axis = horizontal ? v : u;
        const span = (horizontal ? HEIGHT : WIDTH) - 2 * fieldInset;
        const slat = ((axis - fieldInset) / span) * slatCount;
        const phase = slat - Math.floor(slat);
        const seamDistance = Math.min(phase, 1 - phase);
        const bevel = THREE.MathUtils.smoothstep(seamDistance, 0.035, 0.15);

        color = lavender;
        brightness = 0.68 + 0.32 * bevel;
        relief = 0.12 + 0.68 * bevel;
      } else if (edgeDistance >= frameWidth) {
        color = brass;
        relief = 0.88;
      }

      for (let channel = 0; channel < 3; channel++) {
        colors[i + channel] = Math.round(color[channel] * brightness);
        heights[i + channel] = Math.round(relief * 255);
      }
      colors[i + 3] = 255;
      heights[i + 3] = 255;
    }
  }

  function makeTexture(data, colorSpace) {
    const texture = new THREE.DataTexture(
      data, textureWidth, textureHeight, THREE.RGBAFormat
    );
    texture.colorSpace = colorSpace;
    texture.generateMipmaps = true;
    texture.minFilter = THREE.LinearMipmapLinearFilter;
    texture.magFilter = THREE.LinearFilter;
    texture.needsUpdate = true;
    return texture;
  }

  return new THREE.MeshStandardMaterial({
    map: makeTexture(colors, THREE.SRGBColorSpace),
    bumpMap: makeTexture(heights, THREE.NoColorSpace),
    bumpScale: 0.025,
    roughness: 0.82,
  });
}

export function createKlanggartenAcousticScreen(variant = 'a') {
  const group = new THREE.Group();
  group.name = 'Klanggarten – Schallsegel';

  const edge = new THREE.MeshStandardMaterial({
    color: 0xd2bf9f,
    roughness: 0.9,
  });
  const face = createFaceMaterial(variant === 'b');

  // Das Relief liegt nur im Material: Beide Varianten bleiben geschlossene Quader.
  const screen = new THREE.Mesh(
    new THREE.BoxGeometry(WIDTH, HEIGHT, DEPTH),
    [edge, edge, edge, edge, face, face]
  );
  screen.name = 'Schallsegel – geschlossener Sichtschutz';
  screen.position.y = HEIGHT / 2;
  screen.castShadow = true;
  screen.receiveShadow = true;
  group.add(screen);

  return group;
}
