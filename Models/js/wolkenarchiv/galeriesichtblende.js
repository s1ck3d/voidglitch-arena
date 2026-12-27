import * as THREE from 'three';

const WIDTH = 2.80;
const HEIGHT = 2.15;
const DEPTH = 0.35;

const BASE_TOP = 0.12;
const CAP_BOTTOM = 2.08;
const POST_WIDTH = 0.075;
const JOINT = 0.016;
const CORE_DEPTH = 0.234;

function createGlazeTexture() {
  const size = 256;
  const data = new Uint8Array(size * size * 4);
  const tau = 2 * Math.PI;

  for (let j = 0; j < size; j++) {
    const v = (j + 0.5) / size;

    for (let i = 0; i < size; i++) {
      const u = (i + 0.5) / size;
      const glaze =
        248 +
        2.6 * Math.sin(tau * (2 * u + v)) +
        1.8 * Math.sin(tau * (7 * u - 3 * v)) +
        0.9 * Math.sin(tau * (37 * u + 29 * v));
      const offset = (j * size + i) * 4;

      data[offset] = Math.round(glaze);
      data[offset + 1] = Math.round(glaze);
      data[offset + 2] = Math.round(glaze + 1);
      data[offset + 3] = 255;
    }
  }

  const texture = new THREE.DataTexture(data, size, size, THREE.RGBAFormat);
  texture.name = 'GalleryScreen_PorcelainGlaze';
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.magFilter = THREE.LinearFilter;
  texture.minFilter = THREE.LinearMipmapLinearFilter;
  texture.generateMipmaps = true;
  texture.needsUpdate = true;
  return texture;
}

function createReliefGeometry(width, height, direction) {
  const geometry = new THREE.PlaneGeometry(width, height, 32, 36);
  const position = geometry.getAttribute('position');
  const uv = geometry.getAttribute('uv');
  const { lerp, smoothstep } = THREE.MathUtils;

  for (let index = 0; index < position.count; index++) {
    // Mehr Stützpunkte am Rand ergeben eine weiche keramische Fase.
    const u = (1 - Math.cos(Math.PI * uv.getX(index))) / 2;
    const v = (1 - Math.cos(Math.PI * uv.getY(index))) / 2;
    const edgeDistance = Math.min(u * width, (1 - u) * width,
                                  v * height, (1 - v) * height);
    const bevel = smoothstep(edgeDistance, 0, 0.036);
    const relief = Math.sin(Math.PI * u) ** 2 * Math.sin(Math.PI * v) ** 2;

    // Der äußerste Plattenrand taucht in den Fugenkern ein.
    const z = lerp(CORE_DEPTH / 2 - 0.001, 0.149, bevel)
            + direction * 0.025 * relief;

    position.setXYZ(index, (u - 0.5) * width, (v - 0.5) * height, z);
    uv.setXY(index, u, v);
  }

  geometry.computeVertexNormals();
  return geometry;
}

export function createGalleryScreen(variant = 'a') {
  if (variant !== 'a' && variant !== 'b') {
    throw new RangeError("createGalleryScreen: Erwartete Variante 'a' oder 'b'.");
  }

  const group = new THREE.Group();
  group.name = `Wolkenarchiv_Galeriesichtblende_${variant}`;

  const map = createGlazeTexture();
  const porcelain = new THREE.MeshStandardMaterial({
    color: 0xf4f0f8, map, roughness: 0.43,
  });
  const paleLilac = new THREE.MeshStandardMaterial({
    color: 0xdfd2ec, map, roughness: 0.46,
  });
  const lilac = new THREE.MeshStandardMaterial({
    color: 0xc5b1dc, map, roughness: 0.52,
  });
  const iris = new THREE.MeshStandardMaterial({
    color: 0x3a2863, roughness: 0.57,
  });

  function addMesh(name, geometry, material, x, y, z = 0) {
    const mesh = new THREE.Mesh(geometry, material);
    mesh.name = name;
    mesh.position.set(x, y, z);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    group.add(mesh);
    return mesh;
  }

  function addBox(name, width, depth, bottom, top, x, material) {
    return addMesh(
      name,
      new THREE.BoxGeometry(width, top - bottom, depth),
      material,
      x, (bottom + top) / 2
    );
  }

  const innerWidth = WIDTH - 2 * POST_WIDTH;
  const postX = (WIDTH - POST_WIDTH) / 2;

  addBox('IrisPlinth', WIDTH, DEPTH, 0, 0.027, 0, iris);
  addBox('LilacBase', WIDTH, 0.332, 0.027, BASE_TOP, 0, lilac);
  addBox('PorcelainCap', WIDTH, DEPTH, CAP_BOTTOM, HEIGHT, 0, porcelain);
  addBox('LeftJamb', POST_WIDTH, 0.330, BASE_TOP, CAP_BOTTOM, -postX, lilac);
  addBox('RightJamb', POST_WIDTH, 0.330, BASE_TOP, CAP_BOTTOM, postX, lilac);
  addBox('SolidIrisJointCore', innerWidth, CORE_DEPTH, BASE_TOP, CAP_BOTTOM, 0, iris);

  const columns = 4;
  const tileWidth = (innerWidth - (columns + 1) * JOINT) / columns;
  const midJoint = 0.78;
  const rows = [
    [BASE_TOP + JOINT, midJoint - JOINT / 2, 'Lower'],
    [midJoint + JOINT / 2, CAP_BOTTOM - JOINT, 'Upper'],
  ];
  const direction = variant === 'a' ? -1 : 1;

  for (const [bottom, top, rowName] of rows) {
    const geometry = createReliefGeometry(tileWidth, top - bottom, direction);
    const y = (bottom + top) / 2;

    for (let column = 0; column < columns; column++) {
      const x = -innerWidth / 2 + JOINT + tileWidth / 2
              + column * (tileWidth + JOINT);
      const material = rowName === 'Lower'
        ? lilac
        : (column === 0 || column === columns - 1 ? paleLilac : porcelain);
      const name = `${rowName}_${column + 1}`;

      // Dieselbe Geometrie zeigt nach vorn (+Z) und gedreht nach hinten (−Z).
      addMesh(`Front_${name}`, geometry, material, x, y);
      const rear = addMesh(`Rear_${name}`, geometry, material, x, y);
      rear.rotation.y = Math.PI;
    }
  }

  return group;
}
