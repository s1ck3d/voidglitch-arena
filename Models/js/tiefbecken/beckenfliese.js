// Dateiname-Vorschlag: tiefbecken-pool-tile.js
import * as THREE from 'three';

function createSpeckleTexture() {
  const size = 256;
  const pixels = new Uint8Array(size * size * 4).fill(255);
  const petrol = [154, 196, 190];
  let seed = 0x9e3779b9;

  function random() {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  }

  for (let i = 0; i < 420; i++) {
    const cx = random() * size;
    const cy = random() * size;
    const radius = 0.65 + random() * 1.45;
    const strength = 0.35 + random() * 0.45;

    for (let y = Math.max(0, Math.floor(cy - radius - 1));
      y <= Math.min(size - 1, Math.ceil(cy + radius + 1)); y++) {
      for (let x = Math.max(0, Math.floor(cx - radius - 1));
        x <= Math.min(size - 1, Math.ceil(cx + radius + 1)); x++) {
        const edge = Math.min(x + 0.5, y + 0.5, size - x - 0.5, size - y - 0.5);
        // Der äußere Streifen bleibt porzellanweiß; nach innen nimmt die Sprenkelung zu.
        const t = THREE.MathUtils.clamp((edge - 6) / 24, 0, 1);
        const fade = t * t * (3 - 2 * t);
        const distance = Math.hypot(x + 0.5 - cx, y + 0.5 - cy);
        const coverage = THREE.MathUtils.clamp(radius + 0.5 - distance, 0, 1);
        const amount = strength * fade * coverage;
        const offset = (y * size + x) * 4;

        for (let channel = 0; channel < 3; channel++) {
          const value = Math.round(255 + (petrol[channel] - 255) * amount);
          pixels[offset + channel] = Math.min(pixels[offset + channel], value);
        }
      }
    }
  }

  const texture = new THREE.DataTexture(pixels, size, size, THREE.RGBAFormat);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.magFilter = THREE.LinearFilter;
  texture.minFilter = THREE.LinearMipmapLinearFilter;
  texture.generateMipmaps = true;
  texture.needsUpdate = true;
  return texture;
}

/**
 * Beckenfliese (4 × 0,25 × 4 m): nahtloser Unterbau und sichtbarer Beckenboden.
 * Der Ursprung liegt mittig an der Unterseite, die Lauffläche bei y = 0,25 m.
 * a: Porzellanweiß. b: blasse Petrolsprenkel, die vor den Kanten auslaufen.
 */
export function createTiefbeckenPoolTile(variant = 'a') {
  const geometry = new THREE.BoxGeometry(4, 0.25, 4);
  geometry.translate(0, 0.125, 0);

  const porcelain = new THREE.MeshStandardMaterial({
    color: 0xf5f3ed,
    roughness: 0.42,
  });

  let material = porcelain;
  if (variant === 'b') {
    const top = porcelain.clone();
    top.map = createSpeckleTexture();
    // Reihenfolge der BoxGeometry: +X, −X, +Y, −Y, +Z, −Z.
    material = [porcelain, porcelain, top, porcelain, porcelain, porcelain];
  }

  const tile = new THREE.Mesh(geometry, material);
  tile.name = 'Beckenfliese';
  tile.receiveShadow = true;
  return tile;
}
