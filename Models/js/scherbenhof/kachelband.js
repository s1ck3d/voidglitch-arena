import * as THREE from 'three';

export function createScherbenhofWayfindingBand(variant = 'a') {
  const width = 4;
  const height = 0.01;
  const depth = 0.40;
  const underpass = variant === 'b';

  const textureWidth = 512;
  const textureHeight = 64;
  const pixels = new Uint8Array(textureWidth * textureHeight * 4);
  const grout = [163, 147, 123];
  const tile = [225, 215, 191];
  const edge = [181, 125, 93];
  const marking = underpass ? [91, 113, 93] : [168, 108, 37];

  for (let row = 0; row < textureHeight; row++) {
    const z = Math.abs(((row + 0.5) / textureHeight - 0.5) * depth);

    for (let col = 0; col < textureWidth; col++) {
      // Vier Kacheln à 1 m; die Rampenpfeile zeigen nach lokal +X.
      const x = (((col + 0.5) / textureWidth) * width) % 1 - 0.5;
      const shaft = x >= -0.30 && x <= 0.05 && z <= 0.035;
      const tip = x >= 0.05 && x <= 0.31 && z <= (0.31 - x) * 0.42;
      const bars = Math.abs(Math.abs(x) - 0.21) <= 0.036 && z <= 0.13;
      const marked = underpass ? bars : shaft || tip;

      let color = tile;
      if (Math.abs(x) >= 0.488 || z >= 0.194) color = grout;
      else if (z >= 0.168) color = edge;
      else if (marked) color = marking;

      const offset = (row * textureWidth + col) * 4;
      pixels[offset] = color[0];
      pixels[offset + 1] = color[1];
      pixels[offset + 2] = color[2];
      pixels[offset + 3] = 255;
    }
  }

  const map = new THREE.DataTexture(pixels, textureWidth, textureHeight);
  map.colorSpace = THREE.SRGBColorSpace;
  map.magFilter = THREE.LinearFilter;
  map.minFilter = THREE.LinearMipmapLinearFilter;
  map.generateMipmaps = true;
  map.anisotropy = 4;
  map.needsUpdate = true;

  const top = new THREE.MeshStandardMaterial({ map, roughness: 0.86 });
  const sides = new THREE.MeshStandardMaterial({
    color: 0xa57d61,
    roughness: 0.92,
  });

  const geometry = new THREE.BoxGeometry(width, height, depth);
  geometry.translate(0, height / 2, 0);

  // Als Bodeneinlage bei y = 0,19 m einsetzen: Oberseite bündig bei 0,20 m.
  const band = new THREE.Mesh(geometry, [sides, sides, top, sides, sides, sides]);
  band.name = 'Scherbenhof-Kachelband';
  band.receiveShadow = true;
  return band;
}
