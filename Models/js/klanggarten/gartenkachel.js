// Dateiname-Vorschlag: klanggarten-floor-tile.js
import * as THREE from 'three';

// Gartenkachel: 4 × 0,20 × 4 m (Breite × Höhe × Tiefe).
// Nahtloser Unterbau für sämtliche Wege und Spawn-Flächen.
// a: heller Sandstein; b: derselbe Sandstein mit feinen Quarzlinien.
export function createKlanggartenFloorTile(variant = 'a') {
  const geometry = new THREE.BoxGeometry(4, 0.20, 4);
  geometry.translate(0, 0.10, 0); // Unterkante y = 0, Lauffläche y = 0,20 m.

  const sandstone = new THREE.MeshStandardMaterial({
    color: 0xe3d3b9,
    roughness: 0.92,
  });

  let material = sandstone;
  if (variant === 'b') {
    const quartzTop = new THREE.MeshStandardMaterial({
      map: createQuartzTexture(),
      roughness: 0.92,
    });
    // BoxGeometry: +X, −X, +Y, −Y, +Z, −Z.
    material = [sandstone, sandstone, quartzTop, sandstone, sandstone, sandstone];
  }

  const tile = new THREE.Mesh(geometry, material);
  tile.name = 'Gartenkachel';
  tile.receiveShadow = true;
  return tile;
}

function createQuartzTexture() {
  const size = 256;
  const pixels = new Uint8Array(size * size * 4);
  const veins = [
    // Start-U, Ende-U, Höhe, Steigung, Wellenphase
    [0.09, 0.83, 0.26, 0.16, 0.4],
    [0.22, 0.92, 0.52, 0.21, 1.6],
    [0.14, 0.65, 0.73, 0.13, 2.8],
  ];

  for (let y = 0; y < size; y++) {
    const v = (y + 0.5) / size;
    for (let x = 0; x < size; x++) {
      const u = (x + 0.5) / size;
      let quartz = 0;
      for (const [start, end, height, slope, phase] of veins) {
        if (u <= start || u >= end) continue;
        const center = height + slope * (u - start)
          + 0.012 * Math.sin(15 * u + phase)
          + 0.004 * Math.sin(39 * u + phase);
        const distance = Math.abs(v - center);
        const line = 1 - THREE.MathUtils.smoothstep(distance, 0.001, 0.004);
        const fade = THREE.MathUtils.smoothstep(Math.min(u - start, end - u), 0, 0.06);
        quartz = Math.max(quartz, line * fade);
      }

      const i = 4 * (y * size + x);
      pixels[i] = Math.round(227 + 18 * quartz);
      pixels[i + 1] = Math.round(211 + 28 * quartz);
      pixels[i + 2] = Math.round(185 + 38 * quartz);
      pixels[i + 3] = 255;
    }
  }

  // Die Linien bleiben in der Textur; Oberfläche und Kachelränder bleiben eben.
  const texture = new THREE.DataTexture(pixels, size, size, THREE.RGBAFormat);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.magFilter = THREE.LinearFilter;
  texture.minFilter = THREE.LinearMipmapLinearFilter;
  texture.generateMipmaps = true;
  texture.needsUpdate = true;
  return texture;
}
