import * as THREE from 'three';

function createPorcelainTexture() {
  const size = 64;
  const pixels = new Uint8Array(size * size * 4);
  const tau = Math.PI * 2;
  let seed = 0x6ba2f431;

  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;

      const u = x / size;
      const v = y / size;
      const glaze =
        2.4 * Math.sin(tau * (2 * u + v)) +
        1.6 * Math.cos(tau * (u - 3 * v));
      const grain = 3 * (seed / 4294967296 - 0.5);
      const shade = Math.round(249 + glaze + grain);
      const i = (y * size + x) * 4;

      pixels[i] = shade;
      pixels[i + 1] = shade;
      pixels[i + 2] = shade;
      pixels[i + 3] = 255;
    }
  }

  const texture = new THREE.DataTexture(
    pixels,
    size,
    size,
    THREE.RGBAFormat,
    THREE.UnsignedByteType,
  );
  texture.name = 'ArchivePorcelainGlaze';
  texture.colorSpace = THREE.NoColorSpace;
  texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
  texture.magFilter = THREE.LinearFilter;
  texture.minFilter = THREE.LinearMipmapLinearFilter;
  texture.generateMipmaps = true;
  texture.needsUpdate = true;
  return texture;
}

// Die Fase ist in den angegebenen Außenmaßen enthalten.
function beveledBlock(width, height, depth, bevel) {
  const x = width / 2 - bevel;
  const y = height / 2 - bevel;
  const shape = new THREE.Shape();

  shape.moveTo(-x, -y);
  shape.lineTo(-x, y);
  shape.lineTo(x, y);
  shape.lineTo(x, -y);
  shape.closePath();

  const geometry = new THREE.ExtrudeGeometry(shape, {
    depth: depth - 2 * bevel,
    steps: 1,
    bevelEnabled: true,
    bevelThickness: bevel,
    bevelSize: bevel,
    bevelSegments: 2,
  });
  geometry.translate(0, 0, -depth / 2 + bevel);
  return geometry;
}

function flutedPanel(width, height, depth) {
  const fluteCount = 7;
  const geometry = new THREE.BoxGeometry(
    width, height, depth, fluteCount * 12, 24, 1,
  );
  const positions = geometry.attributes.position;

  for (let i = 0; i < positions.count; i++) {
    const z = positions.getZ(i);
    if (z <= 0) continue;

    const x = positions.getX(i);
    const y = positions.getY(i);
    const u = x / width + 0.5;
    const groove = (1 - Math.cos(2 * Math.PI * fluteCount * u)) / 2;

    // Die Kanneluren laufen aus und lassen die Paneelkanten geschlossen.
    const fadeX = THREE.MathUtils.smoothstep(width / 2 - Math.abs(x), 0, 0.055);
    const fadeY = THREE.MathUtils.smoothstep(height / 2 - Math.abs(y), 0, 0.095);
    positions.setZ(i, z - 0.021 * groove * fadeX * fadeY);
  }

  positions.needsUpdate = true;
  geometry.computeVertexNormals();
  return geometry;
}

export function createArchiveParapet(variant = 'a') {
  if (variant !== 'a' && variant !== 'b') {
    throw new RangeError("createArchiveParapet: Variante muss 'a' oder 'b' sein.");
  }

  const group = new THREE.Group();
  group.name = `ArchiveParapet_${variant}`;

  const glaze = createPorcelainTexture();
  const porcelain = new THREE.MeshStandardMaterial({
    color: 0xf8f4fb,
    roughness: 0.42,
    map: glaze,
  });
  const lilac = new THREE.MeshStandardMaterial({
    color: 0xdcd0ed,
    roughness: 0.49,
    map: glaze,
  });
  const iris = new THREE.MeshStandardMaterial({
    color: 0x483064,
    roughness: 0.78,
  });

  function addMesh(name, geometry, material, x, y, z, rotationY = 0) {
    const mesh = new THREE.Mesh(geometry, material);
    mesh.name = name;
    mesh.position.set(x, y, z);
    mesh.rotation.y = rotationY;
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    group.add(mesh);
  }

  function addCourse(name, width, bottom, top, depth, bevel, material) {
    const geometry = beveledBlock(width, top - bottom, depth, bevel);
    addMesh(name, geometry, material, 0, (bottom + top) / 2, 0);
  }

  addCourse('Plinth',      4.00, 0.000, 0.110, 0.650, 0.012, porcelain);
  addCourse('LowerReveal', 3.92, 0.110, 0.145, 0.570, 0.004, iris);
  addCourse('JointCore',   3.94, 0.145, 1.025, 0.490, 0.004, iris);
  addCourse('UpperReveal', 3.94, 1.025, 1.055, 0.570, 0.004, iris);
  addCourse('Coping',      4.00, 1.055, 1.150, 0.650, 0.016, porcelain);

  const panelBottom = 0.158;
  const panelTop = 1.012;
  const panelHeight = panelTop - panelBottom;
  const panelY = (panelBottom + panelTop) / 2;
  const panelCount = 4;
  const panelSpan = 3.868;
  const jointWidth = 0.012;
  const panelWidth = (panelSpan - (panelCount - 1) * jointWidth) / panelCount;
  const panelDepth = 0.048;

  const panelGeometry = variant === 'b'
    ? flutedPanel(panelWidth, panelHeight, panelDepth)
    : beveledBlock(panelWidth, panelHeight, panelDepth, 0.007);

  for (const side of [1, -1]) {
    const face = side === 1 ? 'Front' : 'Back';

    for (let i = 0; i < panelCount; i++) {
      const x = -panelSpan / 2 + panelWidth / 2 + i * (panelWidth + jointWidth);
      addMesh(
        `${face}Panel_${i + 1}`,
        panelGeometry,
        lilac,
        x, panelY, side * 0.264,
        side === 1 ? 0 : Math.PI,
      );
    }
  }

  const endGeometry = beveledBlock(0.050, panelHeight, 0.560, 0.007);
  addMesh('LeftEnd', endGeometry, lilac, -1.970, panelY, 0);
  addMesh('RightEnd', endGeometry, lilac, 1.970, panelY, 0);

  return group;
}
