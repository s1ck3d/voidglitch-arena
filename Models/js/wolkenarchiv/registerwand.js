import * as THREE from 'three';

const WIDTH = 3.50;
const HEIGHT = 2.45;
const DEPTH = 0.75;
const TAU = 2 * Math.PI;

const boxGeometry = new THREE.BoxGeometry(1, 1, 1);
const materialSets = new Map();

function grainAt(x, y) {
  let hash = Math.imul(x + 1, 0x9e3779b1)
    ^ Math.imul(y + 1, 0x85ebca6b);
  hash = Math.imul(hash ^ (hash >>> 16), 0x7feb352d);
  return ((hash ^ (hash >>> 15)) >>> 0) / 0x100000000;
}

function makeTexture(name, width, height, sample) {
  const pixels = new Uint8Array(width * height * 4);

  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const [r, g, b] = sample(x, y, (x + 0.5) / width, (y + 0.5) / height);
      const i = 4 * (y * width + x);
      pixels[i]     = Math.round(THREE.MathUtils.clamp(r, 0, 255));
      pixels[i + 1] = Math.round(THREE.MathUtils.clamp(g, 0, 255));
      pixels[i + 2] = Math.round(THREE.MathUtils.clamp(b, 0, 255));
      pixels[i + 3] = 255;
    }
  }

  const texture = new THREE.DataTexture(
    pixels, width, height, THREE.RGBAFormat, THREE.UnsignedByteType,
  );
  texture.name = name;
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.magFilter = THREE.LinearFilter;
  texture.minFilter = THREE.LinearMipmapLinearFilter;
  texture.generateMipmaps = true;
  texture.needsUpdate = true;
  return texture;
}

function ceramic(name, color, profile = 'plain') {
  const { smoothstep } = THREE.MathUtils;

  const map = makeTexture(`Wolkenarchiv_B03_${name}`, 128, 64, (x, y, u, v) => {
    const grain = 2.4 * (grainAt(x, y) - 0.5);
    let tone = grain + 1.8 * Math.sin(TAU * (u + 2 * v))
      + 1.2 * Math.cos(TAU * (2 * u - v));

    if (profile !== 'plain') {
      const aspect = profile === 'cassette' ? 0.37 : 0.52;
      const edge = Math.min(u, 1 - u, v * aspect, (1 - v) * aspect);
      tone -= 14 * (1 - smoothstep(edge, 0.003, 0.014));

      if (profile === 'cassette') {
        // Schmale Schattenlinie im Kassettenfalz, ohne aufgesetzte Beschläge.
        tone -= 11 * (1 - smoothstep(Math.abs(edge - 0.024), 0.002, 0.005));
      }
    }

    return color.map((channel) => channel + tone);
  });

  return new THREE.MeshStandardMaterial({ name, map, roughness: 0.76 });
}

function labelMaterial() {
  // Bitmap-Schrift „REG“, von oben nach unten gelesen.
  const glyphs = [
    [6, 5, 6, 5, 5], // R
    [7, 4, 6, 4, 7], // E
    [7, 4, 5, 5, 7], // G
  ];

  const map = makeTexture('Wolkenarchiv_B03_Registeretikett', 128, 32, (x, y) => {
    const top = 31 - y;
    const col = Math.floor((x - 13) / 3);
    const row = Math.floor((top - 6) / 4);
    const glyph = glyphs[Math.floor(col / 4)];
    const bit = 2 - (col % 4);
    const letter = glyph && row >= 0 && row < 5 && bit >= 0
      && (glyph[row] & (1 << bit));
    const rule = x >= 59 && (
      (x < 111 && top >= 9 && top < 12)
      || (x < 95 && top >= 19 && top < 22)
    );

    if (letter || rule) return [79, 57, 119];
    if (x < 2 || x > 125 || y < 2 || y > 29) return [178, 165, 200];
    return [248, 245, 250];
  });

  return new THREE.MeshStandardMaterial({
    name: 'Registeretikett',
    map,
    roughness: 0.88,
  });
}

const porcelain = ceramic('Porzellan', [242, 238, 248]);
const lilac = ceramic('Flieder', [209, 194, 229]);
const iris = new THREE.MeshStandardMaterial({
  name: 'Irisviolett',
  color: 0x4b336d,
  roughness: 0.82,
});

function frontMaterials(edge, front) {
  // BoxGeometry: +X, −X, +Y, −Y, +Z, −Z.
  return [edge, edge, edge, edge, front, edge];
}

function getMaterials(variant) {
  if (!materialSets.has(variant)) {
    if (variant === 'a') {
      const drawer = ceramic('Schubfront', [235, 229, 244], 'drawer');
      const hardware = new THREE.MeshStandardMaterial({
        name: 'Griff_Irisviolett',
        color: 0x583b7f,
        roughness: 0.46,
        metalness: 0.18,
      });

      materialSets.set(variant, {
        face: frontMaterials(lilac, drawer),
        hardware,
        label: frontMaterials(lilac, labelMaterial()),
      });
    } else {
      const pale = ceramic('Kassette_Porzellan', [239, 234, 248], 'cassette');
      const violet = ceramic('Kassette_Flieder', [219, 206, 237], 'cassette');

      materialSets.set(variant, {
        face: frontMaterials(lilac, pale),
        accent: frontMaterials(lilac, violet),
      });
    }
  }

  return materialSets.get(variant);
}

function addBox(group, name, material, width, height, depth, x, y, z) {
  const mesh = new THREE.Mesh(boxGeometry, material);
  mesh.name = name;
  mesh.scale.set(width, height, depth);
  mesh.position.set(x, y, z);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  group.add(mesh);
}

function addBoxBatch(group, name, material, width, height, depth, positions) {
  if (!positions.length) return;

  const mesh = new THREE.InstancedMesh(boxGeometry, material, positions.length);
  const matrix = new THREE.Matrix4().makeScale(width, height, depth);

  positions.forEach(([x, y, z], i) => {
    matrix.setPosition(x, y, z);
    mesh.setMatrixAt(i, matrix);
  });

  mesh.name = name;
  mesh.instanceMatrix.needsUpdate = true;
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  group.add(mesh);
}

export function createRegisterWall(variant = 'a') {
  if (variant !== 'a' && variant !== 'b') {
    throw new RangeError('createRegisterWall: Variante muss "a" oder "b" sein.');
  }

  const group = new THREE.Group();
  group.name = `Wolkenarchiv_B03_Registerwand_${variant}`;

  const materials = getMaterials(variant);
  const baseHeight = 0.12;
  const capHeight = 0.09;
  const jambWidth = 0.11;
  const frontHeight = HEIGHT - baseHeight - capHeight;

  addBox(group, 'Sockel', iris, WIDTH, baseHeight, DEPTH,
    0, baseHeight / 2, 0);
  addBox(group, 'Porzellanabschluss', porcelain, WIDTH, capHeight, DEPTH,
    0, HEIGHT - capHeight / 2, 0);

  // Der massive Korpus schließt alle sichtbaren Fugen hinter den Fronten.
  addBox(group, 'Geschlossener_Korpus', frontMaterials(lilac, iris),
    3.46, 2.27, 0.615, 0, 1.235, -0.0425);

  const jambX = (WIDTH - jambWidth) / 2;
  const jambY = baseHeight + frontHeight / 2;
  addBoxBatch(group, 'Rahmenwangen', porcelain, jambWidth, frontHeight, 0.122, [
    [-jambX, jambY, 0.314],
    [ jambX, jambY, 0.314],
  ]);

  addBoxBatch(group, 'Rueckwandfelder', porcelain, 0.828, 2.16, 0.026,
    [-1.26, -0.42, 0.42, 1.26].map((x) => [x, 1.24, -0.360]));

  const drawers = variant === 'a';
  const columns = 4;
  const rows = drawers ? 5 : 7;
  const fieldWidth = WIDTH - 2 * (jambWidth + 0.025);
  const fieldHeight = frontHeight - 2 * 0.045;
  const stepX = fieldWidth / columns;
  const stepY = fieldHeight / rows;
  const gap = drawers ? 0.024 : 0.016;
  const faces = [];
  const accents = [];
  const labels = [];
  const grips = [];
  const gripFeet = [];

  for (let row = 0; row < rows; row++) {
    const y = baseHeight + 0.045 + (row + 0.5) * stepY;

    for (let column = 0; column < columns; column++) {
      const x = -fieldWidth / 2 + (column + 0.5) * stepX;

      if (drawers) {
        faces.push([x, y, 0.286]);
        labels.push([x, y + 0.085, 0.315]);
        grips.push([x, y - 0.045, 0.354]);
        gripFeet.push(
          [x - 0.094, y - 0.045, 0.332],
          [x + 0.094, y - 0.045, 0.332],
        );
      } else {
        const destination = (row + 2 * column) % 5 === 0 ? accents : faces;
        destination.push([x, y, 0.2715]);
      }
    }
  }

  const panelWidth = stepX - gap;
  const panelHeight = stepY - gap;
  addBoxBatch(group, drawers ? 'Geschlossene_Schuebe' : 'Flache_Kassetten',
    materials.face, panelWidth, panelHeight, drawers ? 0.050 : 0.017, faces);

  if (drawers) {
    addBoxBatch(group, 'Registeretiketten', materials.label, 0.150, 0.047, 0.010, labels);
    addBoxBatch(group, 'Griffhalter', materials.hardware, 0.024, 0.029, 0.044, gripFeet);
    addBoxBatch(group, 'Griffstege', materials.hardware, 0.212, 0.022, 0.018, grips);
  } else {
    addBoxBatch(group, 'Fliederfarbene_Kassetten', materials.accent,
      panelWidth, panelHeight, 0.017, accents);
  }

  return group;
}
