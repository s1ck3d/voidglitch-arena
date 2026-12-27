// Dateiname: lichtspiel-floor-tile.js
import * as THREE from 'three';

const GRAPHITE = [41, 41, 44];
const STAGE_DUST = [204, 192, 169];

// 4 × 0,20 × 4 m (Breite × Höhe × Tiefe).
// X/Z sind zentriert; die Unterseite liegt bei y = 0, die Lauffläche bei y = 0,20.
const geometry = new THREE.BoxGeometry(4, 0.20, 4);
geometry.translate(0, 0.10, 0);

// Graphitboden mit feiner Struktur: dunkle Fuge am Kachelrand (4-m-Raster),
// weicher Abrieb in der Mitte, Wolken und einzelne helle Laufspuren. Die
// Farbwerte sind sRGB und liegen um das alte Graphit 0x29292c.
function makeGraphiteMap() {
  const N = 128;
  const data = new Uint8Array(N * N * 4);
  let seed = 0x51a7e;
  for (let y = 0; y < N; y++) {
    for (let x = 0; x < N; x++) {
      seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
      const r1 = (seed >>> 24) / 255;
      const u = x / (N - 1);
      const v = y / (N - 1);
      const edge = Math.min(u, v, 1 - u, 1 - v);
      const seam = edge < 0.014 ? -12 : 0;
      const du = Math.abs(u - 0.5) * 2;
      const dv = Math.abs(v - 0.5) * 2;
      const fall = 1 - 0.09 * du * du * du - 0.09 * dv * dv * dv;
      const cloud =
        3.4 * Math.sin(u * 9.1 + v * 4.3) +
        2.8 * Math.sin(v * 11.7 - u * 5.2) +
        3.6 * Math.cos(u * 17.3 - v * 13.1);
      const scuff = (r1 > 0.955 ? 14 : 0) + (r1 < 0.03 ? -7 : 0);
      const base = 45 * fall + cloud * 0.5 + seam + scuff + (r1 - 0.5) * 5;
      const i = (y * N + x) * 4;
      data[i] = Math.max(0, Math.min(255, Math.round(base + 1)));
      data[i + 1] = Math.max(0, Math.min(255, Math.round(base + 0.5)));
      data[i + 2] = Math.max(0, Math.min(255, Math.round(base + 2.5)));
      data[i + 3] = 255;
    }
  }
  const tex = new THREE.DataTexture(data, N, N, THREE.RGBAFormat);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.magFilter = THREE.LinearFilter;
  tex.minFilter = THREE.LinearMipmapLinearFilter;
  tex.generateMipmaps = true;
  tex.needsUpdate = true;
  return tex;
}

const graphiteMaterial = new THREE.MeshStandardMaterial({
  map: makeGraphiteMap(),
  roughness: 1,
  metalness: 0,
});

let dustyMaterials;

function getDustyMaterials() {
  if (dustyMaterials) return dustyMaterials;

  const size = 128;
  const pixels = new Uint8Array(size * size * 4);
  let seed = 731;

  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const u = x / (size - 1);
      const v = y / (size - 1);
      const edgeDistance = Math.min(u, v, 1 - u, 1 - v);

      // Der Staub läuft weich aus; die äußersten 0,20 m bleiben graphitfarben.
      const t = THREE.MathUtils.clamp((edgeDistance - 0.05) / 0.22, 0, 1);
      const fade = t * t * (3 - 2 * t);

      seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
      const grain = seed / 4294967296;
      const patches =
        0.30 +
        0.12 * Math.sin(21 * u + 9 * v) +
        0.10 * Math.sin(11 * v - 15 * u);
      const dust = fade * (patches + 0.38 * grain ** 5);

      const i = (y * size + x) * 4;
      for (let channel = 0; channel < 3; channel++) {
        pixels[i + channel] = Math.round(
          THREE.MathUtils.lerp(GRAPHITE[channel], STAGE_DUST[channel], dust),
        );
      }
      pixels[i + 3] = 255;
    }
  }

  const map = new THREE.DataTexture(pixels, size, size, THREE.RGBAFormat);
  map.colorSpace = THREE.SRGBColorSpace;
  map.magFilter = THREE.LinearFilter;
  map.minFilter = THREE.LinearMipmapLinearFilter;
  map.generateMipmaps = true;
  map.needsUpdate = true;

  const dustyTop = new THREE.MeshStandardMaterial({
    map,
    roughness: 1,
    metalness: 0,
  });

  // BoxGeometry: +X, -X, +Y, -Y, +Z, -Z. Nur die Oberseite trägt Staub.
  dustyMaterials = [
    graphiteMaterial, graphiteMaterial, dustyTop,
    graphiteMaterial, graphiteMaterial, graphiteMaterial,
  ];
  return dustyMaterials;
}

// Studioboden: nahtloser, ebener Unterbau für alle Wege.
// A: mattes Graphit. B: heller Bühnenstaub bei unveränderter Geometrie.
export function createLichtspielFloorTile(variant = 'a') {
  const tile = new THREE.Mesh(
    geometry,
    variant === 'b' ? getDustyMaterials() : graphiteMaterial,
  );
  tile.name = 'Studioboden';
  tile.receiveShadow = true;
  return tile;
}
