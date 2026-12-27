import * as THREE from 'three';

const SIZE = 3;
const HEIGHT = 2.6;
const THICKNESS = 0.24;
const RETURN_LENGTH = SIZE - THICKNESS;
const RESOLUTION = 512;
const COLUMNS = 3;
const TAU = 2 * Math.PI;

// Fugenhöhen in Metern: Sockel, drei Kassettenreihen, Kopfband.
const COURSES = [0, 0.18, 0.94, 1.70, 2.46, HEIGHT];
const IRIS = [72, 47, 104];
const PORCELAIN = [242, 237, 247];
const LILAC = [219, 204, 234];
const PLINTH = [195, 176, 216];

let assets;

function grainAt(x, y) {
  let hash = Math.imul(x + 1, 0x9e3779b1)
    ^ Math.imul(y + 1, 0x85ebca6b);
  hash = Math.imul(hash ^ (hash >>> 16), 0x7feb352d);
  return ((hash ^ (hash >>> 15)) >>> 0) / 0x100000000;
}

function createCeramicTexture(length, name) {
  const pixels = new Uint8Array(RESOLUTION * RESOLUTION * 4);
  const { lerp, smoothstep } = THREE.MathUtils;

  for (let y = 0; y < RESOLUTION; y++) {
    const v = (y + 0.5) / RESOLUTION;
    const h = v * HEIGHT;
    const isPlinth = h < COURSES[1];
    const isCrown = h >= COURSES[4];
    const isPanel = !isPlinth && !isCrown;

    let horizontalJoint = Infinity;
    for (const course of COURSES) {
      horizontalJoint = Math.min(horizontalJoint, Math.abs(h - course));
    }

    for (let x = 0; x < RESOLUTION; x++) {
      // Symmetrisches Muster: Beide Varianten nutzen dieselben Texturen.
      const mirroredX = Math.min(x, RESOLUTION - 1 - x);
      const u = (mirroredX + 0.5) / RESOLUTION;
      const column = u * COLUMNS;
      const localU = column - Math.floor(column);
      const verticalJoint = isPanel
        ? Math.min(localU, 1 - localU) * (length / COLUMNS)
        : u * length;

      const joint = Math.min(horizontalJoint, verticalJoint);
      const ceramic = smoothstep(joint, 0.008, 0.020);
      const rim = 1 - smoothstep(joint, 0.023, 0.060);
      const isLilacPanel = isPanel
        && column >= 1
        && h >= COURSES[2]
        && h < COURSES[3];
      const glaze = isPlinth ? PLINTH : isLilacPanel ? LILAC : PORCELAIN;
      const tone = 2.1 * Math.cos(TAU * (2 * u + v))
        + 1.4 * Math.sin(TAU * (u - 2 * v))
        + 2.2 * (grainAt(mirroredX, y) - 0.5);

      const offset = 4 * (y * RESOLUTION + x);
      for (let channel = 0; channel < 3; channel++) {
        const color = lerp(IRIS[channel], glaze[channel] + tone - 6 * rim, ceramic);
        pixels[offset + channel] = Math.round(color);
      }
      pixels[offset + 3] = 255;
    }
  }

  const texture = new THREE.DataTexture(
    pixels, RESOLUTION, RESOLUTION, THREE.RGBAFormat, THREE.UnsignedByteType,
  );
  texture.name = `Wolkenarchiv_Spawnblende_${name}`;
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.magFilter = THREE.LinearFilter;
  texture.minFilter = THREE.LinearMipmapLinearFilter;
  texture.generateMipmaps = true;
  texture.needsUpdate = true;
  return texture;
}

function getAssets() {
  if (assets) return assets;

  const edge = new THREE.MeshStandardMaterial({
    name: 'Fliederkante',
    color: 0xc3afd7,
    roughness: 0.80,
  });
  const crown = new THREE.MeshStandardMaterial({
    name: 'Porzellanoberkante',
    color: 0xf2edf7,
    roughness: 0.74,
  });
  const back = new THREE.MeshStandardMaterial({
    map: createCeramicTexture(SIZE, 'Rueckwand'),
    roughness: 0.76,
  });
  const side = new THREE.MeshStandardMaterial({
    map: createCeramicTexture(RETURN_LENGTH, 'Seitenschenkel'),
    roughness: 0.76,
  });

  // BoxGeometry-Materialreihenfolge: +X, −X, +Y, −Y, +Z, −Z.
  assets = {
    backGeometry: new THREE.BoxGeometry(SIZE, HEIGHT, THICKNESS),
    backMaterials: [edge, edge, crown, edge, back, back],
    sideGeometry: new THREE.BoxGeometry(THICKNESS, HEIGHT, RETURN_LENGTH),
    sideMaterials: [side, side, crown, edge, edge, edge],
  };
  return assets;
}

export function createSpawnScreen(variant = 'a') {
  if (variant !== 'a' && variant !== 'b') {
    throw new RangeError('createSpawnScreen: Variante muss "a" oder "b" sein.');
  }

  const { backGeometry, backMaterials, sideGeometry, sideMaterials } = getAssets();
  const group = new THREE.Group();
  group.name = `Wolkenarchiv_B04_Spawnblende_${variant}`;

  const back = new THREE.Mesh(backGeometry, backMaterials);
  back.name = 'Rueckwand';
  back.position.set(0, HEIGHT / 2, -(SIZE - THICKNESS) / 2);

  const side = new THREE.Mesh(sideGeometry, sideMaterials);
  side.name = variant === 'a' ? 'Seitenschenkel_Links' : 'Seitenschenkel_Rechts';
  const sign = variant === 'a' ? -1 : 1;
  // Stößt bündig an die Rückwand, ohne sie zu überlappen.
  side.position.set(sign * (SIZE - THICKNESS) / 2, HEIGHT / 2, THICKNESS / 2);

  for (const wall of [back, side]) {
    wall.castShadow = true;
    wall.receiveShadow = true;
    group.add(wall);
  }

  return group;
}
