// faltbuch-floor-tile.js
import * as THREE from 'three';

const SIZE = 4;
const THICKNESS = 0.25;
const IVORY = 0xf3ead6;
const INK = 0x8d8290;

const geometry = new THREE.BoxGeometry(SIZE, THICKNESS, SIZE);
geometry.translate(0, -THICKNESS / 2, 0);

const edgeMaterial = new THREE.MeshStandardMaterial({
  color: 0xe6d9bf,
  roughness: 0.95,
});

const ivoryMaterial = new THREE.MeshStandardMaterial({
  color: IVORY,
  roughness: 0.95,
});

let printedMaterial;

function getPrintedMaterial() {
  if (printedMaterial) return printedMaterial;

  const resolution = 512;
  const pitch = SIZE / 36;
  const pixel = SIZE / resolution;
  const pixels = new Uint8Array(resolution * resolution * 4);
  const smoothstep = THREE.MathUtils.smoothstep;

  const paper = [IVORY >> 16, (IVORY >> 8) & 255, IVORY & 255];
  const ink = [INK >> 16, (INK >> 8) & 255, INK & 255];

  for (let j = 0; j < resolution; j++) {
    const z = (j + 0.5) * pixel;
    const row = Math.floor(z / pitch);
    const dz = z - (row + 0.5) * pitch;

    for (let i = 0; i < resolution; i++) {
      const x = (i + 0.5) * pixel;
      const stagger = (row % 2) * 0.5;
      const column = Math.floor(x / pitch - stagger);
      const dx = x - (column + stagger + 0.5) * pitch;

      // Der Druck verblasst zu allen vier Seiten; 24 cm Rand bleiben frei.
      const edgeDistance = Math.min(x, z, SIZE - x, SIZE - z);
      const fade = smoothstep(edgeDistance, 0.24, 0.85);
      const tone = 0.5 + 0.5 * Math.sin(column * 0.41 + row * 0.23);
      const radius = (0.018 + 0.014 * tone) * (0.65 + 0.35 * fade);
      const dot = 1 - smoothstep(
        Math.hypot(dx, dz),
        radius - pixel / 2,
        radius + pixel / 2,
      );
      const coverage = dot * fade * (0.16 + 0.09 * tone);

      const offset = (j * resolution + i) * 4;
      for (let c = 0; c < 3; c++) {
        pixels[offset + c] = Math.round(paper[c] + (ink[c] - paper[c]) * coverage);
      }
      pixels[offset + 3] = 255;
    }
  }

  const map = new THREE.DataTexture(
    pixels, resolution, resolution, THREE.RGBAFormat,
  );
  map.colorSpace = THREE.SRGBColorSpace;
  map.magFilter = THREE.LinearFilter;
  map.minFilter = THREE.LinearMipmapLinearFilter;
  map.generateMipmaps = true;
  map.needsUpdate = true;

  printedMaterial = new THREE.MeshStandardMaterial({ map, roughness: 0.95 });
  return printedMaterial;
}

export function createFaltbuchFloorTile(variant = 'a') {
  if (variant !== 'a' && variant !== 'b') {
    throw new RangeError("createFaltbuchFloorTile: Variante muss 'a' oder 'b' sein.");
  }

  const group = new THREE.Group();
  group.name = `Faltbuch – Seitenkachel ${variant}`;
  group.userData.variant = variant;

  const top = variant === 'b' ? getPrintedMaterial() : ivoryMaterial;
  // BoxGeometry: +X, −X, +Y, −Y, +Z, −Z. Nur +Y trägt den Druck.
  const tile = new THREE.Mesh(geometry, [
    edgeMaterial, edgeMaterial, top, edgeMaterial, edgeMaterial, edgeMaterial,
  ]);
  tile.name = 'Seitenkachel';
  tile.receiveShadow = true;

  // Ursprung mittig auf der Lauffläche: Oberkante y = 0, Unterkante y = −0,25 m.
  group.add(tile);
  return group;
}
