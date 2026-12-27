// lichtspiel-studio-wall.js
import * as THREE from 'three';

const WIDTH = 4;
const HEIGHT = 7;
const DEPTH = 0.6;
const PIXELS_PER_METER = 64;

const finishes = new Map();

function createWallFinish(acoustic) {
  const width = WIDTH * PIXELS_PER_METER;
  const height = HEIGHT * PIXELS_PER_METER;
  const pixels = new Uint8Array(width * height * 4);
  let seed = 0x10c17e1;

  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
      const grain = ((seed >>> 24) / 255 - 0.5) * 10;
      const mottling = 3 * Math.sin(x * 0.08 + y * 0.04)
        + 2 * Math.sin(y * 0.12 - x * 0.05);
      // Dunkle Wandflächen etwas angehoben (68/63/58 statt 49/46/44), damit
      // die Außenwände in der Dämmerung nicht in Schwarz absaufen; die
      // senkrechte Fuge zwischen den 4-m-Modulen bekommt eine leichte Kante.
      let r = 68;
      let g = 63;
      let b = 58;
      let shade = grain + mottling;
      if (x < 2 || x >= width - 2) shade -= 10;
      // Sockelstreifen am Wandfuß (Texturzeile 0 = unten) mit heller Kante.
      if (y >= height - 8) {
        r = 54; g = 49; b = 45;
      } else if (y === height - 9) {
        shade += 12;
      }

      if (acoustic && x >= 8 && x < width - 8 && y >= 8 && y < height - 8) {
        // Drei Spalten und sechs Reihen; Fugen und Lochung bleiben flach.
        const u = (x - 8) % 80;
        const v = (y - 8) % 72;
        if (u >= 2 && u < 78 && v >= 2 && v < 70) {
          // Gealtertes Akustikpanel: gedämpftes Elfenbein statt hellem Creme,
          // damit die Außenwände bei Nacht nicht wie Zebrastreifen wirken.
          r = 182;
          g = 168;
          b = 143;
          const edge = Math.min(u - 2, 77 - u, v - 2, 69 - v);
          if (edge < 2) shade += v >= 68 ? 14 : -17;

          const holeX = u % 6 - 3;
          const holeY = v % 6 - 3;
          if (edge >= 3 && holeX * holeX + holeY * holeY <= 1) shade -= 41;
        }
      }

      const i = (y * width + x) * 4;
      pixels[i] = r + shade;
      pixels[i + 1] = g + shade;
      pixels[i + 2] = b + shade;
      pixels[i + 3] = 255;
    }
  }

  const map = new THREE.DataTexture(pixels, width, height, THREE.RGBAFormat);
  map.colorSpace = THREE.SRGBColorSpace;
  map.magFilter = THREE.LinearFilter;
  map.minFilter = THREE.LinearMipmapLinearFilter;
  map.generateMipmaps = true;
  map.needsUpdate = true;

  return new THREE.MeshStandardMaterial({ map, roughness: 0.95 });
}

const edgeMaterial = new THREE.MeshStandardMaterial({
  color: 0x312e2c,
  roughness: 0.95,
});

export function createLichtspielStudioWall(variant = 'a') {
  const acoustic = variant === 'b';
  if (!finishes.has(acoustic)) finishes.set(acoustic, createWallFinish(acoustic));
  const faceMaterial = finishes.get(acoustic);

  // Geschlossener Quader: Unterkante bei y = 0, Wandflächen bei z = ±0,30 m.
  const geometry = new THREE.BoxGeometry(WIDTH, HEIGHT, DEPTH);
  geometry.translate(0, HEIGHT / 2, 0);

  const wall = new THREE.Mesh(geometry, [
    edgeMaterial, edgeMaterial,
    edgeMaterial, edgeMaterial,
    faceMaterial, faceMaterial,
  ]);
  wall.name = 'LichtspielStudioWall';
  wall.castShadow = true;
  wall.receiveShadow = true;
  return wall;
}
