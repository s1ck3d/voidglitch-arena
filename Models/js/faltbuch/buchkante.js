import * as THREE from 'three';

export function createFaltbuchBookEdge(variant = 'a') {
  const width = 4;
  const height = 4.5;
  const depth = 0.8;
  const coverHeight = 0.115;
  const pageHeight = height - 2 * coverHeight;
  const pageDepth = depth - 0.06;

  // Ursprung: unten mittig. Die Innenseite zur Karte liegt auf +Z.
  const broad = variant === 'b';
  const edge = new THREE.Group();
  edge.name = `Faltbuch-Buchkante-${broad ? 'b' : 'a'}`;

  const layers = broad ? 32 : 116;
  const texWidth = 128;
  const texHeight = 1024;
  const pixels = new Uint8Array(texWidth * texHeight * 4);
  const paper = [231, 216, 186];
  const grooveWidth = broad ? 0.10 : 0.18;
  const grooveDepth = broad ? 46 : 32;

  // Durchgehende Papierlagen im Material; der Seitenblock bleibt geschlossen.
  for (let y = 0; y < texHeight; y++) {
    const position = ((y + 0.5) / texHeight) * layers;
    const layer = Math.floor(position);
    const phase = position - layer;
    const distance = Math.min(phase, 1 - phase);
    const groove = Math.max(0, 1 - distance / grooveWidth);
    const tone = (((layer * 37 + 17) % 23) - 11) * (broad ? 1.25 : 0.65);

    for (let x = 0; x < texWidth; x++) {
      const angle = ((x + 0.5) / texWidth) * Math.PI * 2;
      const fiber = 2.2 * Math.cos(3 * angle + layer * 0.43)
        + 1.3 * Math.cos(11 * angle - layer * 0.71);
      const shade = tone + fiber - groove * groove * grooveDepth;
      const index = (y * texWidth + x) * 4;

      pixels[index] = Math.round(paper[0] + shade);
      pixels[index + 1] = Math.round(paper[1] + shade);
      pixels[index + 2] = Math.round(paper[2] + shade);
      pixels[index + 3] = 255;
    }
  }

  const pageTexture = new THREE.DataTexture(
    pixels, texWidth, texHeight, THREE.RGBAFormat, THREE.UnsignedByteType,
  );
  pageTexture.name = 'Faltbuch-Papierlagen';
  pageTexture.colorSpace = THREE.SRGBColorSpace;
  pageTexture.generateMipmaps = true;
  pageTexture.minFilter = THREE.LinearMipmapLinearFilter;
  pageTexture.magFilter = THREE.LinearFilter;
  pageTexture.needsUpdate = true;

  const pageMaterial = new THREE.MeshStandardMaterial({
    map: pageTexture,
    roughness: 0.94,
  });
  const coverMaterial = new THREE.MeshStandardMaterial({
    color: 0x654a3d,
    roughness: 0.87,
  });

  function addMesh(name, geometry, material, y) {
    const mesh = new THREE.Mesh(geometry, material);
    mesh.name = name;
    mesh.position.y = y;
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    edge.add(mesh);
  }

  addMesh(
    'Seitenblock',
    new THREE.BoxGeometry(width, pageHeight, pageDepth),
    pageMaterial,
    height / 2,
  );

  const coverGeometry = new THREE.BoxGeometry(width, coverHeight, depth);
  addMesh('Unterer Buchdeckel', coverGeometry, coverMaterial, coverHeight / 2);
  addMesh('Oberer Buchdeckel', coverGeometry, coverMaterial, height - coverHeight / 2);

  return edge;
}
