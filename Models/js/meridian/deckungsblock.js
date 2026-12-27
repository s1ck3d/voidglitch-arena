import * as THREE from 'three';

const WIDTH = 3.2;
const HEIGHT = 1.35;
const DEPTH = 1.7;
const BEVEL = 0.045;
const CORNER_CUT = 0.09;

// Wiederholbare Granitkörnung ohne externe Texturdatei.
function createGraniteTexture() {
  const size = 64;
  const pixels = new Uint8Array(size * size * 4);
  let state = 0x6d2b79f5;

  function random() {
    state ^= state << 13;
    state ^= state >>> 17;
    state ^= state << 5;
    return (state >>> 0) / 4294967296;
  }

  for (let i = 0; i < pixels.length; i += 4) {
    const grain = random();
    const fleck = random();
    const value = Math.round(226 + 16 * grain + (fleck < 0.05 ? -32 : 0));
    pixels[i] = value;
    pixels[i + 1] = value;
    pixels[i + 2] = value;
    pixels[i + 3] = 255;
  }

  const texture = new THREE.DataTexture(pixels, size, size, THREE.RGBAFormat);
  texture.name = 'meridian-deckungsblock-granit';
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  texture.magFilter = THREE.LinearFilter;
  texture.minFilter = THREE.LinearMipmapLinearFilter;
  texture.generateMipmaps = true;
  texture.needsUpdate = true;
  return texture;
}

export function createMeridianDeckungsblock(variant = 'a') {
  // Die Fase ergänzt die eingerückte Kontur auf das Sollmaß.
  const x = WIDTH / 2 - BEVEL;
  const z = DEPTH / 2 - BEVEL;
  const cut = CORNER_CUT;

  const outline = new THREE.Shape();
  outline.moveTo(-x + cut, -z);
  outline.lineTo(x - cut, -z);
  outline.lineTo(x, -z + cut);
  outline.lineTo(x, z - cut);
  outline.lineTo(x - cut, z);
  outline.lineTo(-x + cut, z);
  outline.lineTo(-x, z - cut);
  outline.lineTo(-x, -z + cut);
  outline.closePath();

  const geometry = new THREE.ExtrudeGeometry(outline, {
    depth: HEIGHT - 2 * BEVEL,
    steps: 1,
    bevelEnabled: true,
    bevelThickness: BEVEL,
    bevelSize: BEVEL,
    bevelOffset: 0,
    bevelSegments: 2,
  });

  // Extrusionsachse nach oben drehen; Unterkante liegt auf y = 0.
  geometry.rotateX(-Math.PI / 2);
  geometry.translate(0, BEVEL, 0);

  const map = createGraniteTexture();
  const warm = variant === 'b';
  const faces = new THREE.MeshStandardMaterial({
    color: warm ? 0xb7aea0 : 0xb4b8b7,
    map,
    roughness: 0.91,
    metalness: 0,
  });
  const sides = new THREE.MeshStandardMaterial({
    color: warm ? 0x978d80 : 0x969d9d,
    map,
    roughness: 0.97,
    metalness: 0,
  });

  const block = new THREE.Mesh(geometry, [faces, sides]);
  block.name = 'meridian-deckungsblock-granit';
  block.castShadow = true;
  block.receiveShadow = true;

  // Je eine Instanz an den vier Kombinationen von x = ±34 und z = ±26.
  const group = new THREE.Group();
  group.name = 'meridian-deckungsblock';
  group.add(block);
  return group;
}
