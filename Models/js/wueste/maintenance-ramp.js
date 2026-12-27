import * as THREE from 'three';

const PALETTE = {
  concrete: [139, 130, 114],
  sand: [183, 155, 111],
  rust: [126, 66, 39],
  steel: [67, 77, 84],
  yellow: [224, 178, 43],
};

function hashString(text) {
  let hash = 2166136261;
  for (let i = 0; i < text.length; i++) {
    hash = Math.imul(hash ^ text.charCodeAt(i), 16777619);
  }
  return hash >>> 0;
}

function makeNoise(seed) {
  function cell(x, y) {
    let h = seed ^ Math.imul(x, 374761393) ^ Math.imul(y, 668265263);
    h = Math.imul(h ^ (h >>> 13), 1274126177);
    return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
  }

  function smooth(x, y) {
    const ix = Math.floor(x);
    const iy = Math.floor(y);
    const fx = x - ix;
    const fy = y - iy;
    const sx = fx * fx * (3 - 2 * fx);
    const sy = fy * fy * (3 - 2 * fy);
    const a = THREE.MathUtils.lerp(cell(ix, iy), cell(ix + 1, iy), sx);
    const b = THREE.MathUtils.lerp(cell(ix, iy + 1), cell(ix + 1, iy + 1), sx);
    return THREE.MathUtils.lerp(a, b, sy);
  }

  return { cell, smooth };
}

function mixColor(a, b, t) {
  return [
    THREE.MathUtils.lerp(a[0], b[0], t),
    THREE.MathUtils.lerp(a[1], b[1], t),
    THREE.MathUtils.lerp(a[2], b[2], t),
  ];
}

function makeMaterial(name, width, height, sample) {
  const colors = new Uint8ClampedArray(width * height * 4);
  const surface = new Uint8ClampedArray(colors.length);

  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const { color, grain, roughness, metalness } = sample(
        (x + 0.5) / width,
        (y + 0.5) / height,
        x,
        y,
      );
      const i = (y * width + x) * 4;
      colors[i] = color[0] + grain;
      colors[i + 1] = color[1] + grain;
      colors[i + 2] = color[2] + grain;
      colors[i + 3] = 255;

      // MeshStandardMaterial liest Rauheit aus Grün und Metallanteil aus Blau.
      surface[i] = 255;
      surface[i + 1] = 255 * roughness;
      surface[i + 2] = 255 * metalness;
      surface[i + 3] = 255;
    }
  }

  function texture(data, suffix, colorSpace) {
    const map = new THREE.DataTexture(
      new Uint8Array(data.buffer),
      width,
      height,
      THREE.RGBAFormat,
    );
    map.name = `${name}_${suffix}`;
    map.colorSpace = colorSpace;
    map.magFilter = THREE.LinearFilter;
    map.minFilter = THREE.LinearMipmapLinearFilter;
    map.generateMipmaps = true;
    map.anisotropy = 4;
    map.needsUpdate = true;
    return map;
  }

  const map = texture(colors, 'Albedo', THREE.SRGBColorSpace);
  const materialMap = texture(surface, 'RoughnessMetalness', THREE.NoColorSpace);

  return new THREE.MeshStandardMaterial({
    name,
    map,
    roughness: 1,
    roughnessMap: materialMap,
    metalness: 1,
    metalnessMap: materialMap,
  });
}

function makeMesh(name, faces, material) {
  const positions = [];
  const uvs = [];
  const indices = [];

  for (const face of faces) {
    const offset = positions.length / 3;
    for (const [x, y, z, u, v] of face) {
      positions.push(x, y, z);
      uvs.push(u, v);
    }
    indices.push(offset, offset + 1, offset + 2);
    if (face.length === 4) indices.push(offset, offset + 2, offset + 3);
  }

  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  geometry.computeBoundingBox();
  geometry.computeBoundingSphere();

  const mesh = new THREE.Mesh(geometry, material);
  mesh.name = name;
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  return mesh;
}

/**
 * 4 m breit, 1 m hoch, 8 m lang. Die Rampe steigt in Richtung −Z:
 * Einstieg bei (0, 0, 4), oberer Anschluss bei (0, 1, −4).
 * Varianten ändern nur die Oberflächenabnutzung, nicht die Geometrie.
 */
export function createMaintenanceRamp(variant = 'a') {
  const key = String(variant);
  const group = new THREE.Group();
  group.name = `DesertWasteland_MaintenanceRamp_${key}`;
  const { cell, smooth } = makeNoise(hashString(key));

  const deckMaterial = makeMaterial('MaintenanceRamp_Deck', 256, 512, (u, v, x, y) => {
    const across = u * 4;
    const along = v * 8;
    const edge = Math.min(across, 4 - across);
    const patch = smooth(across * 1.7 + 3, along * 1.4);
    const grit = cell(x, y + 1000);
    const grain = (grit - 0.5) * 19;
    const dust = THREE.MathUtils.clamp(
      patch * 0.48 + 0.22 * (1 - Math.min(edge, 1)),
      0,
      0.8,
    );

    let color = mixColor(PALETTE.concrete, PALETTE.sand, dust);
    let roughness = 0.9;
    let metalness = 0;

    if (edge < 0.18) {
      const corrosion = THREE.MathUtils.clamp(
        (smooth(across * 32, along * 6 + 27) - 0.42) * 1.8,
        0,
        0.85,
      );
      color = mixColor(PALETTE.steel, PALETTE.rust, corrosion);
      roughness = 0.53 + 0.35 * corrosion;
      metalness = 0.72 * (1 - corrosion);

      const joint = Math.abs(along - Math.round(along / 2) * 2);
      if (joint < 0.018 && along > 0.1 && along < 7.9) {
        color = mixColor(color, [29, 31, 31], 0.68);
      }

      const boltY = (along % 0.5) - 0.25;
      const boltRadius = Math.hypot(edge - 0.09, boltY);
      if (boltRadius < 0.047) {
        color = mixColor(color, PALETTE.rust, 0.65);
        if (boltRadius < 0.027) {
          color = mixColor(PALETTE.steel, [141, 142, 132], 0.5);
          roughness = 0.48;
          metalness = 0.65;
        }
      }
    } else if (edge > 0.23 && edge < 0.33 && along > 0.12 && along < 7.88) {
      const dash = (along - 0.12) % 1.0;
      const wear = smooth(across * 55 + 17, along * 48);
      if (dash < 0.64 && wear * 0.7 + grit * 0.3 > 0.26) {
        color = mixColor(PALETTE.yellow, PALETTE.sand, dust * 0.48);
        roughness = 0.77;
      }
    }

    return { color, grain, roughness, metalness };
  });

  const shellMaterial = makeMaterial('MaintenanceRamp_Concrete', 512, 128, (u, v, x, y) => {
    const patch = smooth(u * 11 + 60, v * 4);
    const streak = smooth(u * 61 + 81, v * 2.1 + 9);
    const footDust = (1 - v) ** 2;
    const dust = THREE.MathUtils.clamp(patch * 0.36 + footDust * 0.43, 0, 0.8);
    const rust = Math.max(0, streak - 0.65) * (0.34 + v * 0.9);
    let color = mixColor(PALETTE.concrete, PALETTE.sand, dust);
    color = mixColor(color, PALETTE.rust, rust);

    return {
      color,
      grain: (cell(x + 900, y + 2000) - 0.5) * 21,
      roughness: 0.91,
      metalness: 0,
    };
  });

  // Oberseite: ein durchgehendes Rechteck ohne vorstehende Kanten.
  const deck = makeMesh('MaintenanceRamp_WalkableDeck', [
    [
      [-2, 0,  4, 0, 0],
      [ 2, 0,  4, 1, 0],
      [ 2, 1, -4, 1, 1],
      [-2, 1, -4, 0, 1],
    ],
  ], deckMaterial);
  deck.userData.walkable = true;

  // Geschlossener Keilkörper. Am Einstieg fallen Ober- und Unterkante zusammen.
  const shell = makeMesh('MaintenanceRamp_ConcreteShell', [
    // Unterseite: y = 0.
    [
      [-2, 0,  4, 0, 0],
      [-2, 0, -4, 1, 0],
      [ 2, 0, -4, 1, 1],
      [ 2, 0,  4, 0, 1],
    ],
    // Linke Seite.
    [
      [-2, 0,  4, 0, 0],
      [-2, 1, -4, 1, 1],
      [-2, 0, -4, 1, 0],
    ],
    // Rechte Seite.
    [
      [ 2, 0,  4, 1, 0],
      [ 2, 0, -4, 0, 0],
      [ 2, 1, -4, 0, 1],
    ],
    // Stirnseite am oberen Anschluss.
    [
      [-2, 0, -4, 0, 0],
      [-2, 1, -4, 0, 1],
      [ 2, 1, -4, 1, 1],
      [ 2, 0, -4, 1, 0],
    ],
  ], shellMaterial);

  group.add(deck, shell);
  return group;
}
