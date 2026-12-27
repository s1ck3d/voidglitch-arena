// Dateiname-Vorschlag: tiefbecken-deck-block.js
// Promenadenblock — 4 × 1,2 × 4 m (Breite × Höhe × Tiefe).
// Massives Podest auf dem Unterbau; bildet den Umgang und die innere Beckenwand.
// a: roséfarbener Terrazzo · b: heller Terrazzo. Beide Varianten sind maßgleich.

import * as THREE from 'three';

const WIDTH = 4;
const HEIGHT = 1.2;
const DEPTH = 4;
const SIZE = 256;

const PALETTES = {
  a: [[203, 156, 153], [239, 217, 202], [167, 112, 115], [188, 140, 129], [112, 91, 91]],
  b: [[226, 219, 201], [247, 241, 225], [189, 175, 157], [204, 184, 176], [133, 127, 117]],
};

const materials = new Map();

function getMaterial(variant) {
  if (materials.has(variant)) return materials.get(variant);

  const [base, ...chips] = PALETTES[variant];
  const pixels = new Uint8Array(SIZE * SIZE * 4);
  for (let i = 0; i < pixels.length; i += 4) {
    pixels.set(base, i);
    pixels[i + 3] = 255;
  }

  let seed = 9127;
  const random = () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  };

  for (let i = 0; i < 920; i++) {
    const cx = Math.floor(random() * SIZE);
    const cy = Math.floor(random() * SIZE);
    const rx = 0.8 + random() * 2.4;
    const ry = 0.65 + random() * 1.7;
    const angle = random() * Math.PI;
    const cos = Math.cos(angle);
    const sin = Math.sin(angle);
    const color = chips[Math.floor(random() * chips.length)];
    const radius = Math.ceil(Math.max(rx, ry));

    for (let dy = -radius; dy <= radius; dy++) {
      for (let dx = -radius; dx <= radius; dx++) {
        const u = (dx * cos + dy * sin) / rx;
        const v = (dy * cos - dx * sin) / ry;
        if (u * u + v * v > 1) continue;

        const x = (cx + dx + SIZE) % SIZE;
        const y = (cy + dy + SIZE) % SIZE;
        pixels.set(color, (y * SIZE + x) * 4);
      }
    }
  }

  const map = new THREE.DataTexture(pixels, SIZE, SIZE, THREE.RGBAFormat);
  map.colorSpace = THREE.SRGBColorSpace;
  map.wrapS = map.wrapT = THREE.RepeatWrapping;
  map.magFilter = THREE.LinearFilter;
  map.minFilter = THREE.LinearMipmapLinearFilter;
  map.generateMipmaps = true;
  map.needsUpdate = true;

  const material = new THREE.MeshStandardMaterial({ map, roughness: 0.8 });
  materials.set(variant, material);
  return material;
}

export function createTiefbeckenDeckBlock(variant = 'a') {
  const style = variant === 'b' ? 'b' : 'a';
  const geometry = new THREE.BoxGeometry(WIDTH, HEIGHT, DEPTH);
  const { normal, uv } = geometry.attributes;

  // Gleiche Körnung auf Deckfläche und Seitenwänden.
  for (let i = 0; i < uv.count; i++) {
    if (normal.getY(i) === 0) {
      uv.setY(i, uv.getY(i) * HEIGHT / WIDTH);
    }
  }

  // X/Z mittig; Unterkante auf der lokalen Auflagehöhe y = 0.
  geometry.translate(0, HEIGHT / 2, 0);

  const block = new THREE.Mesh(geometry, getMaterial(style));
  block.name = `Promenadenblock ${style}`;
  block.castShadow = true;
  block.receiveShadow = true;
  return block;
}
