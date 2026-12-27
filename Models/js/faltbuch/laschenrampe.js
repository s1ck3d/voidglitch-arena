// faltbuch-tab-ramp.js
import * as THREE from 'three';

function createPrintTexture(variant) {
  const size = 256;
  const pixels = new Uint8Array(size * size * 4);

  function paint(x0, y0, x1, y1, [r, g, b]) {
    for (let y = y0; y < y1; y++) {
      for (let x = x0; x < x1; x++) {
        const i = (y * size + x) * 4;
        pixels[i] = r;
        pixels[i + 1] = g;
        pixels[i + 2] = b;
        pixels[i + 3] = 255;
      }
    }
  }

  paint(0, 0, size, size, [224, 195, 149]);

  const ink = [139, 106, 69];
  if (variant === 'b') {
    for (let y = 24; y <= 232; y += 26) {
      paint(113, y - 1, 143, y + 1, ink);
    }
  } else {
    paint(127, 10, 129, 246, ink);
  }

  const texture = new THREE.DataTexture(pixels, size, size, THREE.RGBAFormat);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.magFilter = THREE.LinearFilter;
  texture.minFilter = THREE.LinearMipmapLinearFilter;
  texture.generateMipmaps = true;
  texture.needsUpdate = true;
  return texture;
}

export function createFaltbuchTabRamp(variant = 'a') {
  // Ursprung: Mitte der Standfläche. Anstieg von z = −2 m nach z = +2 m.
  const a = [-2, 0, -2];
  const b = [ 2, 0, -2];
  const c = [ 2, 0,  2];
  const d = [-2, 0,  2];
  const e = [-2, 1.2, 2];
  const f = [ 2, 1.2, 2];

  const geometry = new THREE.BufferGeometry();
  const positions = [];
  const uvs = [];

  function addFace(corners, materialIndex) {
    const start = positions.length / 3;
    const faceUVs = [[0, 0], [0, 1], [1, 1], [1, 0]];
    const indices = corners.length === 4 ? [0, 1, 2, 0, 2, 3] : [0, 1, 2];

    for (const index of indices) {
      positions.push(...corners[index]);
      uvs.push(...faceUVs[index]);
    }

    geometry.addGroup(start, indices.length, materialIndex);
  }

  // Die Falz ist nur aufgedruckt: Die Oberseite bleibt eine durchgehende Ebene.
  addFace([a, e, f, b], 0); // Schräge
  addFace([a, d, e], 1);    // linke Seite
  addFace([b, f, c], 1);    // rechte Seite
  addFace([d, c, f, e], 1); // Anschluss ans Plateau
  addFace([a, b, c, d], 1); // Unterseite

  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geometry.computeVertexNormals();

  const materials = [
    new THREE.MeshStandardMaterial({ map: createPrintTexture(variant), roughness: 0.95 }),
    new THREE.MeshStandardMaterial({ color: 0xb48a59, roughness: 0.95 }),
  ];

  const ramp = new THREE.Mesh(geometry, materials);
  ramp.name = 'FaltbuchTabRamp';
  return ramp;
}
