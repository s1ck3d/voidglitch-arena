// scherbenhof-mosaic-screen.js
import * as THREE from 'three';

const WIDTH = 800;
const HEIGHT = 360;
const STONE = 0xded7c7;
const GROUT = 0xbab09d;
const PALETTE = [0xeee8d8, 0x87977b, 0xc39a4e, 0xaf6b50];

function createMosaicTexture(horizontal) {
  const pixels = new Uint8Array(WIDTH * HEIGHT * 4);
  const left = 18;
  const right = WIDTH - 18;
  const bottom = 30;
  const top = HEIGHT - 24;
  let seed = horizontal ? 11062 : 11061;

  function random() {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  }

  function paintSpan(y, from, to, color, shade = 1) {
    const r = Math.min(255, Math.round(((color >> 16) & 255) * shade));
    const g = Math.min(255, Math.round(((color >> 8) & 255) * shade));
    const b = Math.min(255, Math.round((color & 255) * shade));

    for (let x = from, i = (y * WIDTH + from) * 4; x < to; x++, i += 4) {
      pixels[i] = r;
      pixels[i + 1] = g;
      pixels[i + 2] = b;
      pixels[i + 3] = 255;
    }
  }

  function paintShard(x0, y0, x1, y1, color) {
    const gap = 2;
    const w = x1 - x0 - gap * 2;
    const h = y1 - y0 - gap * 2;
    if (w <= 0 || h <= 0) return;

    const x = x0 + gap;
    const y = y0 + gap;
    const cut = Math.min(w, h) * (0.12 + random() * 0.18);
    const points = [
      [x + cut, y],
      [x + w - cut * 0.6, y + cut * random() * 0.4],
      [x + w, y + cut],
      [x + w - cut * random() * 0.5, y + h - cut],
      [x + w - cut, y + h],
      [x + cut * 0.8, y + h - cut * random() * 0.5],
      [x, y + h - cut],
      [x, y + cut * 1.2],
    ];
    const shade = 0.91 + random() * 0.16;

    for (let row = Math.max(bottom, Math.floor(y)); row < Math.min(top, Math.ceil(y + h)); row++) {
      const scanY = row + 0.5;
      let minX = Infinity;
      let maxX = -Infinity;

      for (let i = 0; i < points.length; i++) {
        const [ax, ay] = points[i];
        const [bx, by] = points[(i + 1) % points.length];
        if ((ay > scanY) === (by > scanY)) continue;
        const hitX = ax + ((scanY - ay) / (by - ay)) * (bx - ax);
        minX = Math.min(minX, hitX);
        maxX = Math.max(maxX, hitX);
      }

      const from = Math.max(left, Math.ceil(minX - 0.5));
      const to = Math.min(right, Math.ceil(maxX - 0.5));
      if (from < to) paintSpan(row, from, to, color, shade);
    }
  }

  for (let y = 0; y < HEIGHT; y++) {
    paintSpan(y, 0, WIDTH, STONE);
    if (y >= bottom && y < top) paintSpan(y, left, right, GROUT);
  }

  const bandColors = [1, 0, 2, 3, 0, 1, 2, 0];

  if (horizontal) {
    // B: Querbänder mit um eine halbe Scherbe versetzten Fugen.
    const rows = 8;
    const step = (right - left) / 9;

    for (let row = 0; row < rows; row++) {
      const y0 = bottom + (row / rows) * (top - bottom);
      const y1 = bottom + ((row + 1) / rows) * (top - bottom);
      const offset = (row % 2) * step * 0.5;

      for (let col = -1; col < 9; col++) {
        const x0 = left + col * step + offset;
        const color = PALETTE[(col + row * 2 + 10) % 9 === 0 ? 0 : bandColors[row]];
        paintShard(x0, y0, x0 + step, y1, color);
      }
    }
  } else {
    // A: Senkrechte Scherbenbänder mit unregelmäßigen Bruchfugen.
    const columns = 16;
    const step = (right - left) / columns;

    for (let col = 0; col < columns; col++) {
      const x0 = left + col * step;
      const count = 4 + Math.floor(random() * 3);
      const rise = (top - bottom) / count;
      const color = PALETTE[bandColors[col % bandColors.length]];
      let y0 = bottom;

      for (let i = 1; i <= count; i++) {
        const y1 = i === count ? top : bottom + (i + (random() - 0.5) * 0.5) * rise;
        paintShard(x0, y0, x0 + step, y1, color);
        y0 = y1;
      }
    }
  }

  const texture = new THREE.DataTexture(pixels, WIDTH, HEIGHT, THREE.RGBAFormat);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.magFilter = THREE.LinearFilter;
  texture.minFilter = THREE.LinearMipmapLinearFilter;
  texture.generateMipmaps = true;
  texture.needsUpdate = true;
  return texture;
}

export function createScherbenhofMosaicScreen(variant = 'a') {
  const stone = new THREE.MeshStandardMaterial({ color: STONE, roughness: 0.92 });
  const mosaic = new THREE.MeshStandardMaterial({
    map: createMosaicTexture(variant === 'b'),
    roughness: 0.78,
  });

  // Beide Varianten nutzen denselben geschlossenen Quader; nur die Textur wechselt.
  const geometry = new THREE.BoxGeometry(4, 1.8, 0.8);
  geometry.translate(0, 0.9, 0);

  const wall = new THREE.Mesh(geometry, [stone, stone, stone, stone, mosaic, mosaic]);
  wall.castShadow = true;
  wall.receiveShadow = true;

  const group = new THREE.Group();
  group.name = 'Scherbenhof-Mosaikwand';
  group.add(wall);
  return group;
}
