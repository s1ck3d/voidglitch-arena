// scherbenhof-bridge-deck.js
import * as THREE from 'three';

const WIDTH = 4;
const HEIGHT = 0.35;
const DEPTH = 4;
const TEXTURE_SIZE = 256;

function noise(x, y) {
  let n = Math.imul(x + 1, 374761393) ^ Math.imul(y + 1, 668265263);
  n = Math.imul(n ^ (n >>> 13), 1274126177);
  return ((n ^ (n >>> 16)) >>> 0) / 4294967296;
}

function makeTexture(data, colorSpace) {
  const texture = new THREE.DataTexture(data, TEXTURE_SIZE, TEXTURE_SIZE);
  texture.colorSpace = colorSpace;
  texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
  texture.magFilter = THREE.LinearFilter;
  texture.minFilter = THREE.LinearMipmapLinearFilter;
  texture.generateMipmaps = true;
  texture.anisotropy = 4;
  texture.needsUpdate = true;
  return texture;
}

function makeTopMaterial(clinker) {
  const colorData = new Uint8Array(TEXTURE_SIZE * TEXTURE_SIZE * 4);
  const bumpData = new Uint8Array(colorData.length);
  // QA-Fix „flacher weißer Balken“: Deck eine halbe Wert-Stufe dunkler, damit
  // die Brücke im Mitte-Blick Tiefe bekommt (vorne Deck / hinten Himmel).
  const base = clinker ? [170, 112, 83] : [176, 164, 141];
  const joint = [126, 103, 88];

  for (let y = 0; y < TEXTURE_SIZE; y++) {
    const row = Math.floor(y / 16);
    const stagger = (row % 2) * 16;

    for (let x = 0; x < TEXTURE_SIZE; x++) {
      const offset = (y * TEXTURE_SIZE + x) * 4;
      const grain = (noise(x, y) - 0.5) * 10;
      let surface;
      let tint;

      if (clinker) {
        // Matter Klinker im Läuferverband; das Raster kachelt an allen Kanten.
        const shiftedX = (x + stagger) % TEXTURE_SIZE;
        const brickX = (shiftedX % 32) + 0.5;
        const brickY = (y % 16) + 0.5;
        const edge = Math.min(brickX, 32 - brickX, brickY, 16 - brickY);
        surface = THREE.MathUtils.smoothstep(edge, 0.55, 1.65);
        tint = (noise(Math.floor(shiftedX / 32), row) - 0.5) * 24;

        for (let channel = 0; channel < 3; channel++) {
          colorData[offset + channel] = Math.round(
            THREE.MathUtils.lerp(joint[channel], base[channel] + tint, surface) + grain
          );
        }
      } else {
        // Querrillen liegen nur in der Textur; die Lauffläche bleibt eben.
        const grooveDistance = Math.abs((x % 8) + 0.5 - 4);
        surface = THREE.MathUtils.smoothstep(grooveDistance, 0.45, 1.9);
        tint = (surface - 1) * 29;

        for (let channel = 0; channel < 3; channel++) {
          colorData[offset + channel] = Math.round(base[channel] + tint + grain);
        }
      }

      const bump = Math.round(80 + surface * 150);
      bumpData[offset] = bumpData[offset + 1] = bumpData[offset + 2] = bump;
      colorData[offset + 3] = bumpData[offset + 3] = 255;
    }
  }

  return new THREE.MeshStandardMaterial({
    map: makeTexture(colorData, THREE.SRGBColorSpace),
    bumpMap: makeTexture(bumpData, THREE.NoColorSpace),
    bumpScale: clinker ? 0.008 : 0.006,
    roughness: clinker ? 0.96 : 0.88,
    metalness: 0,
  });
}

export function createScherbenhofBridgeDeck(variant = 'a') {
  const clinker = variant === 'b';
  const geometry = new THREE.BoxGeometry(WIDTH, HEIGHT, DEPTH);

  // Ursprung mittig an der Unterkante: Bei y = 3,05 m liegt die Oberkante
  // auf y = 3,40 m. Sechs Segmente im 4-m-Raster schließen bündig aneinander an.
  geometry.translate(0, HEIGHT / 2, 0);

  const sides = new THREE.MeshStandardMaterial({
    color: clinker ? 0x9b6249 : 0xa89a82,
    roughness: 0.94,
  });
  const underside = new THREE.MeshStandardMaterial({
    color: clinker ? 0x80533f : 0x877c68,
    roughness: 0.96,
  });

  // BoxGeometry-Reihenfolge: +X, −X, +Y, −Y, +Z, −Z.
  const deck = new THREE.Mesh(geometry, [
    sides, sides, makeTopMaterial(clinker), underside, sides, sides,
  ]);
  deck.name = 'ScherbenhofBridgeDeck';
  deck.castShadow = true;
  deck.receiveShadow = true;
  return deck;
}
