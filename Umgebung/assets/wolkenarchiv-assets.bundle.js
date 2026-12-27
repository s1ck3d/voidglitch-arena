// AUTO-GENERIERT von Umgebung/assets/build-assets.mjs – nicht von Hand ändern.
// Klassisches Skript (kein ES-Modul): läuft unter http:// und file:///.
// Quelle: Models/js/wolkenarchiv/*.js (dort bleibt die Modul-Fassung bestehen).
(function (window) {
'use strict';
if (!window.THREE) { console.error('[Assets] THREE fehlt – three.min.js muss vorher geladen sein.'); return; }
window.WOLKENARCHIV_ASSETS = {};
// ---- archiv-kachel.js (createArchiveTile) ----
(function () {
'use strict';
const THREE = window.THREE;
const SIZE = 8;
const HEIGHT = 0.2;
const PANELS = 4;
const RESOLUTION = 512;
const TAU = 2 * Math.PI;

const geometry = new THREE.BoxGeometry(SIZE, HEIGHT, SIZE);
geometry.translate(0, HEIGHT / 2, 0);

const sideMaterial = new THREE.MeshStandardMaterial({
  color: 0xaaa0bb,
  roughness: 0.88,
});

const materialSets = new Map();

function distanceToJoint(t) {
  const panelCoordinate = t * PANELS;
  const position = panelCoordinate - Math.floor(panelCoordinate);
  return Math.min(position, 1 - position) * (SIZE / PANELS);
}

function grainAt(x, y) {
  let hash = Math.imul(x + 1, 0x9e3779b1)
    ^ Math.imul(y + 1, 0x85ebca6b);
  hash = Math.imul(hash ^ (hash >>> 16), 0x7feb352d);
  return ((hash ^ (hash >>> 15)) >>> 0) / 0x100000000;
}

function paintedStroke(u, v, start, end, row) {
  const nearestU = THREE.MathUtils.clamp(u, start, end);
  const distance = Math.hypot(u - nearestU, v - row) * SIZE;
  return 1 - THREE.MathUtils.smoothstep(distance, 0.035, 0.065);
}

function createSurfaceTexture(variant) {
  const pixels = new Uint8Array(RESOLUTION * RESOLUTION * 4);
  const mix = THREE.MathUtils.lerp;
  const smoothstep = THREE.MathUtils.smoothstep;

  for (let y = 0; y < RESOLUTION; y++) {
    const v = (y + 0.5) / RESOLUTION;
    const jointV = distanceToJoint(v);

    for (let x = 0; x < RESOLUTION; x++) {
      const u = (x + 0.5) / RESOLUTION;
      const jointDistance = Math.min(distanceToJoint(u), jointV);
      const ceramic = smoothstep(jointDistance, 0.012, 0.038);

      // Ganzzahlige Frequenzen halten den Farbverlauf an den Rändern bündig.
      const tone = 2.8 * Math.sin(TAU * (2 * u + v))
        + 1.8 * Math.cos(TAU * (u - 3 * v))
        + 2.4 * (grainAt(x, y) - 0.5);

      // Leitstriche liegen innerhalb eines Porzellanfelds, fern von den Fugen.
      const ink = variant === 'b'
        ? Math.max(
            paintedStroke(u, v, 0.29, 0.46, 0.065),
            paintedStroke(u, v, 0.32, 0.46, 0.095),
          )
        : 0;

      const offset = 4 * (y * RESOLUTION + x);
      pixels[offset]     = Math.round(mix(174, mix(228 + tone, 128, ink), ceramic));
      pixels[offset + 1] = Math.round(mix(166, mix(222 + tone, 104, ink), ceramic));
      pixels[offset + 2] = Math.round(mix(189, mix(238 + tone, 176, ink), ceramic));
      pixels[offset + 3] = 255;
    }
  }

  const texture = new THREE.DataTexture(
    pixels, RESOLUTION, RESOLUTION, THREE.RGBAFormat, THREE.UnsignedByteType,
  );
  texture.name = `Wolkenarchiv_Porzellan_${variant}`;
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
  texture.magFilter = THREE.LinearFilter;
  texture.minFilter = THREE.LinearMipmapLinearFilter;
  texture.generateMipmaps = true;
  texture.needsUpdate = true;
  return texture;
}

function getMaterials(variant) {
  if (!materialSets.has(variant)) {
    const topMaterial = new THREE.MeshStandardMaterial({
      map: createSurfaceTexture(variant),
      roughness: 0.76,
    });

    // BoxGeometry-Reihenfolge: +X, −X, +Y, −Y, +Z, −Z.
    materialSets.set(variant, [
      sideMaterial, sideMaterial, topMaterial,
      sideMaterial, sideMaterial, sideMaterial,
    ]);
  }
  return materialSets.get(variant);
}

function createArchiveTile(variant = 'a') {
  if (variant !== 'a' && variant !== 'b') {
    throw new RangeError('createArchiveTile: Variante muss "a" oder "b" sein.');
  }

  const group = new THREE.Group();
  group.name = `Wolkenarchiv_B01_Keramikboden_${variant}`;

  const slab = new THREE.Mesh(geometry, getMaterials(variant));
  slab.name = 'Porzellanplatte';
  slab.receiveShadow = true;
  group.add(slab);

  return group;
}
window.WOLKENARCHIV_ASSETS.archivKachel = createArchiveTile;
})();

// ---- sockelwand.js (createArchiveParapet) ----
(function () {
'use strict';
const THREE = window.THREE;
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

function createArchiveParapet(variant = 'a') {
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
window.WOLKENARCHIV_ASSETS.sockelwand = createArchiveParapet;
})();

// ---- registerwand.js (createRegisterWall) ----
(function () {
'use strict';
const THREE = window.THREE;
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

function createRegisterWall(variant = 'a') {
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
window.WOLKENARCHIV_ASSETS.registerwand = createRegisterWall;
})();

// ---- spawnblende.js (createSpawnScreen) ----
(function () {
'use strict';
const THREE = window.THREE;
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

function createSpawnScreen(variant = 'a') {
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
window.WOLKENARCHIV_ASSETS.spawnblende = createSpawnScreen;
})();

// ---- porzellanpfeiler.js (createPorcelainPier) ----
(function () {
'use strict';
const THREE = window.THREE;
const HEIGHT = 3.40;
const TAU = 2 * Math.PI;
const TEXTURE_WIDTH = 256;
const TEXTURE_HEIGHT = 512;

// Profilpunkte [Radius, Höhe] in Metern, jeweils von unten nach oben.
// Nur Sockel und Kapitell schließen den Pfeiler an den Außenenden.
const PROFILES = [
  {
    name: 'Sockel',
    points: [
      [0.000, 0.000],
      [0.505, 0.000],
      [0.550, 0.045],
      [0.550, 0.150],
      [0.510, 0.190],
      [0.490, 0.190],
      [0.490, 0.310],
      [0.460, 0.340],
      [0.445, 0.340],
      [0.415, 0.375],
      [0.415, 0.490],
    ],
  },
  {
    name: 'Schaft',
    points: [
      [0.415, 0.490],
      [0.415, 0.620],
      [0.400, 0.920],
      [0.400, 2.500],
      [0.415, 2.800],
      [0.415, 2.930],
    ],
  },
  {
    name: 'Kapitell',
    points: [
      [0.415, 2.930],
      [0.415, 3.010],
      [0.445, 3.055],
      [0.490, 3.055],
      [0.490, 3.180],
      [0.550, 3.240],
      [0.550, 3.355],
      [0.505, 3.400],
      [0.000, 3.400],
    ],
  },
];

const variantCache = new Map();
let porcelainTexture;

function grainAt(x, y) {
  let hash = Math.imul(x + 1, 0x9e3779b1)
    ^ Math.imul(y + 1, 0x85ebca6b);
  hash = Math.imul(hash ^ (hash >>> 16), 0x7feb352d);
  return ((hash ^ (hash >>> 15)) >>> 0) / 0x100000000;
}

function bandAt(y, start, end, feather = 0.008) {
  const { smoothstep } = THREE.MathUtils;
  return smoothstep(y, start - feather, start)
    * (1 - smoothstep(y, end, end + feather));
}

function createPorcelainTexture() {
  const pixels = new Uint8Array(TEXTURE_WIDTH * TEXTURE_HEIGHT * 4);
  const { lerp } = THREE.MathUtils;

  for (let row = 0; row < TEXTURE_HEIGHT; row++) {
    const v = (row + 0.5) / TEXTURE_HEIGHT;
    const y = v * HEIGHT;

    const lilac = Math.max(
      bandAt(y, 0.048, 0.143),
      bandAt(y, 0.344, 0.376),
      bandAt(y, 3.012, 3.053),
      bandAt(y, 3.245, 3.350),
    );

    const iris = Math.max(
      bandAt(y, 0.225, 0.273),
      bandAt(y, 3.099, 3.147),
    );

    for (let col = 0; col < TEXTURE_WIDTH; col++) {
      const u = (col + 0.5) / TEXTURE_WIDTH;
      // Periodische Glasurwolken halten den Übergang an der UV-Naht bündig.
      const tone = 2.3 * Math.sin(TAU * (3 * u + 1.4 * v))
        + 1.4 * Math.cos(TAU * (7 * u - 2 * v))
        + 2.2 * (grainAt(col, row) - 0.5);

      const offset = 4 * (row * TEXTURE_WIDTH + col);
      pixels[offset]     = Math.round(lerp(lerp(247, 213, lilac), 65, iris) + tone);
      pixels[offset + 1] = Math.round(lerp(lerp(243, 201, lilac), 39, iris) + tone);
      pixels[offset + 2] = Math.round(lerp(lerp(250, 230, lilac), 103, iris) + tone);
      pixels[offset + 3] = 255;
    }
  }

  const texture = new THREE.DataTexture(
    pixels, TEXTURE_WIDTH, TEXTURE_HEIGHT,
    THREE.RGBAFormat, THREE.UnsignedByteType,
  );
  texture.name = 'Wolkenarchiv_B05_Porzellanglasur';
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.ClampToEdgeWrapping;
  texture.magFilter = THREE.LinearFilter;
  texture.minFilter = THREE.LinearMipmapLinearFilter;
  texture.generateMipmaps = true;
  texture.needsUpdate = true;
  return texture;
}

function getVariantAssets(variant) {
  if (variantCache.has(variant)) return variantCache.get(variant);

  const faceted = variant === 'b';
  const segments = faceted ? 8 : 64;
  const phiStart = faceted ? Math.PI / 8 : 0;

  // Beim Achteck bestimmt der Inkreisradius das Außenmaß auf X und Z.
  const radiusScale = faceted ? 1 / Math.cos(phiStart) : 1;

  porcelainTexture ??= createPorcelainTexture();
  const material = new THREE.MeshStandardMaterial({
    map: porcelainTexture,
    roughness: 0.54,
    metalness: 0,
    flatShading: faceted,
  });
  material.name = `Wolkenarchiv_B05_Porzellan_${variant}`;

  const parts = PROFILES.map(({ name, points }) => {
    const profile = points.map(([radius, y]) =>
      new THREE.Vector2(radius * radiusScale, y),
    );
    const geometry = new THREE.LatheGeometry(profile, segments, phiStart, TAU);
    geometry.name = `Wolkenarchiv_B05_${name}_${variant}`;

    // Die Glasurbänder folgen der tatsächlichen Höhe, nicht dem Profilindex.
    const positions = geometry.getAttribute('position');
    const uv = geometry.getAttribute('uv');
    for (let i = 0; i < uv.count; i++) {
      uv.setY(i, positions.getY(i) / HEIGHT);
    }
    uv.needsUpdate = true;

    return { name, geometry };
  });

  const assets = { material, parts };
  variantCache.set(variant, assets);
  return assets;
}

function createPorcelainPier(variant = 'a') {
  if (variant !== 'a' && variant !== 'b') {
    throw new RangeError('createPorcelainPier: Variante muss "a" oder "b" sein.');
  }

  const group = new THREE.Group();
  group.name = `Wolkenarchiv_B05_Porzellanpfeiler_${variant}`;

  const { material, parts } = getVariantAssets(variant);
  for (const { name, geometry } of parts) {
    const mesh = new THREE.Mesh(geometry, material);
    mesh.name = name;
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    group.add(mesh);
  }

  return group;
}
window.WOLKENARCHIV_ASSETS.porzellanpfeiler = createPorcelainPier;
})();

// ---- lichtprisma.js (createLightPrism) ----
(function () {
'use strict';
const THREE = window.THREE;
const TAU = 2 * Math.PI;
const RESOLUTION = 128;
const HX = 1.94;
const HZ = 1.25;
const CHAMFER = 0.56;

// Achteckiger Querschnitt mit langen Hauptflächen und schmalen Eckfacetten.
const OUTLINE = [
  [-HX + CHAMFER, -HZ],
  [ HX - CHAMFER, -HZ],
  [ HX, -HZ + CHAMFER],
  [ HX,  HZ - CHAMFER],
  [ HX - CHAMFER,  HZ],
  [-HX + CHAMFER,  HZ],
  [-HX,  HZ - CHAMFER],
  [-HX, -HZ + CHAMFER],
];

let sharedTextures;

function makeTexture(name, colorSpace, sample) {
  const pixels = new Uint8Array(RESOLUTION * RESOLUTION * 4);
  let seed = 0x6ba2f431;

  for (let y = 0; y < RESOLUTION; y++) {
    const v = (y + 0.5) / RESOLUTION;
    for (let x = 0; x < RESOLUTION; x++) {
      const u = (x + 0.5) / RESOLUTION;
      seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
      const grain = seed / 0x100000000 - 0.5;
      const value = Math.round(
        255 * THREE.MathUtils.clamp(sample(u, v, grain), 0, 1),
      );
      const i = 4 * (y * RESOLUTION + x);
      pixels[i] = pixels[i + 1] = pixels[i + 2] = value;
      pixels[i + 3] = 255;
    }
  }

  const texture = new THREE.DataTexture(
    pixels, RESOLUTION, RESOLUTION, THREE.RGBAFormat, THREE.UnsignedByteType,
  );
  texture.name = name;
  texture.colorSpace = colorSpace;
  texture.magFilter = THREE.LinearFilter;
  texture.minFilter = THREE.LinearMipmapLinearFilter;
  texture.generateMipmaps = true;
  texture.needsUpdate = true;
  return texture;
}

function getTextures() {
  if (sharedTextures) return sharedTextures;

  const glaze = makeTexture(
    'Wolkenarchiv_Lichtprisma_Porzellanglasur',
    THREE.SRGBColorSpace,
    (u, v, grain) => 0.974
      + 0.009 * Math.sin(TAU * (2 * u + v))
      + 0.006 * Math.cos(TAU * (u - 3 * v))
      + 0.010 * grain,
  );

  const glow = makeTexture(
    'Wolkenarchiv_Lichtprisma_Lichtmaske',
    THREE.NoColorSpace,
    (u, v) => {
      const edge = Math.min(u, 1 - u, v, 1 - v);
      const rim = 1 - THREE.MathUtils.smoothstep(edge, 0.01, 0.06);
      const distance = Math.abs(u - (0.28 + 0.44 * v));
      const streak = 1 - THREE.MathUtils.smoothstep(distance, 0.025, 0.22);
      return 0.20 + 0.20 * rim
        + 0.44 * streak * Math.sin(Math.PI * v);
    },
  );

  sharedTextures = { glaze, glow };
  return sharedTextures;
}

// Wie bei der Sockelwand liegt die Fase innerhalb der angegebenen Außenmaße.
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

// Geschlossene Hülle; getrennte Vertices halten Facettenkanten scharf.
function facetedCrystal(rings) {
  const positions = [];
  const uvs = [];
  const colors = [];
  const vertices = rings.map(([y, scale]) =>
    OUTLINE.map(([x, z]) => [x * scale, y, z * scale]),
  );

  function put([x, y, z], [u, v], shade) {
    positions.push(x, y, z);
    uvs.push(u, v);
    colors.push(shade, shade, shade);
  }

  function triangle(a, b, c, uvA, uvB, uvC, shade) {
    put(a, uvA, shade);
    put(b, uvB, shade);
    put(c, uvC, shade);
  }

  const sw = [0, 0];
  const se = [1, 0];
  const nw = [0, 1];
  const ne = [1, 1];
  const facetTones = [1.0, 0.88, 0.96, 0.91, 0.98, 0.86, 0.95, 0.90];

  for (let band = 0; band < vertices.length - 1; band++) {
    const lower = vertices[band];
    const upper = vertices[band + 1];
    for (let i = 0; i < OUTLINE.length; i++) {
      const j = (i + 1) % OUTLINE.length;
      const shade = facetTones[i];
      triangle(lower[i], upper[i], upper[j], sw, nw, ne, shade);
      triangle(lower[i], upper[j], lower[j], sw, ne, se, shade);
    }
  }

  const last = vertices.length - 1;
  for (const end of [0, last]) {
    const [y, scale] = rings[end];
    const center = [0, y, 0];
    const uv = ([x, , z]) => [
      0.5 + x / (2 * HX * scale),
      0.5 + z / (2 * HZ * scale),
    ];
    for (let i = 0; i < OUTLINE.length; i++) {
      const j = (i + 1) % OUTLINE.length;
      const a = vertices[end][end === 0 ? i : j];
      const b = vertices[end][end === 0 ? j : i];
      triangle(center, a, b, uv(center), uv(a), uv(b), 1);
    }
  }

  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geometry.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  geometry.computeVertexNormals();
  return geometry;
}

function createLightPrism(variant = 'a') {
  if (variant !== 'a' && variant !== 'b') {
    throw new RangeError('createLightPrism: Variante muss "a" oder "b" sein.');
  }

  const milk = variant === 'b';
  const { glaze, glow } = getTextures();
  const group = new THREE.Group();
  group.name = `Wolkenarchiv_B06_Lichtprisma_${variant}`;

  const porcelain = new THREE.MeshStandardMaterial({
    color: 0xf8f4fb, map: glaze, roughness: 0.46,
  });
  const lilac = new THREE.MeshStandardMaterial({
    color: 0xdcd0ed, map: glaze, roughness: 0.54,
  });
  const iris = new THREE.MeshStandardMaterial({
    color: 0x483064, roughness: 0.76,
  });

  function addMesh(name, geometry, material, shadows = true) {
    const mesh = new THREE.Mesh(geometry, material);
    mesh.name = name;
    mesh.castShadow = shadows;
    mesh.receiveShadow = shadows;
    group.add(mesh);
    return mesh;
  }

  function addCourse(name, width, bottom, top, depth, bevel, material) {
    const mesh = addMesh(
      name, beveledBlock(width, top - bottom, depth, bevel), material,
    );
    mesh.position.y = (bottom + top) / 2;
  }

  addCourse('Sockelfuss',       6.00, 0.00, 0.20, 4.00, 0.045, porcelain);
  addCourse('SchattenfugeUnten', 5.76, 0.20, 0.27, 3.76, 0.014, iris);
  addCourse('Massivsockel',     5.68, 0.27, 2.06, 3.68, 0.045, iris);
  addCourse('SchattenfugeOben',  5.78, 2.06, 2.12, 3.78, 0.012, iris);
  addCourse('Deckplatte',      5.92, 2.12, 2.30, 3.92, 0.045, porcelain);
  addCourse('Prismafassung',   3.40, 2.30, 2.45, 2.42, 0.035, iris);

  function addPanels(name, count, span, offset, rotationY) {
    const gap = 0.035;
    const width = (span - (count - 1) * gap) / count;
    const geometry = beveledBlock(width, 1.60, 0.08, 0.012);
    const sin = Math.sin(rotationY);
    const cos = Math.cos(rotationY);

    for (let i = 0; i < count; i++) {
      const u = -span / 2 + width / 2 + i * (width + gap);
      const material = count === 3 && i === 1 ? lilac : porcelain;
      const mesh = addMesh(`${name}_${i + 1}`, geometry, material);
      mesh.position.set(u * cos + offset * sin, 1.165, -u * sin + offset * cos);
      mesh.rotation.y = rotationY;
    }
  }

  addPanels('Porzellan_Sued', 3, 5.46, 1.85, 0);
  addPanels('Porzellan_Nord', 3, 5.46, 1.85, Math.PI);
  addPanels('Porzellan_Ost',  2, 3.48, 2.85, Math.PI / 2);
  addPanels('Porzellan_West', 2, 3.48, 2.85, -Math.PI / 2);

  const coreMaterial = new THREE.MeshStandardMaterial({
    color: milk ? 0xe5dbf7 : 0x543183,
    roughness: 0.36,
    emissive: milk ? 0xe9dcff : 0x8845e5,
    emissiveMap: glow,
    vertexColors: true,
  });

  addMesh(
    milk ? 'Lichtspeicher' : 'Violettkern',
    facetedCrystal([[2.46, 0.27], [3.18, 0.50], [3.87, 0.37], [4.26, 0.10]]),
    coreMaterial,
    false,
  );

  const crownMaterial = new THREE.MeshPhysicalMaterial({
    color: milk ? 0xf6efff : 0xd9bcff,
    roughness: milk ? 0.43 : 0.13,
    transmission: milk ? 0.43 : 0.87,
    thickness: milk ? 0.65 : 0.42,
    ior: 1.46,
    attenuationColor: milk ? 0xe8dafe : 0xab79e6,
    attenuationDistance: milk ? 2.2 : 1.8,
    emissive: milk ? 0xf0e4ff : 0xb984ff,
    emissiveMap: glow,
    vertexColors: true,
  });

  addMesh(
    milk ? 'Milchglaskrone' : 'KlarePrismafacetten',
    facetedCrystal(milk
      ? [[2.43, 0.76], [3.02, 1.00], [4.10, 0.87], [4.80, 0.43]]
      : [[2.43, 0.76], [3.02, 1.00], [4.24, 0.79], [4.80, 0.25]]),
    crownMaterial,
    false,
  );

  // Optional aus dem Renderloop aufrufen; t ist die verstrichene Zeit in Sekunden.
  group.userData.update = (t) => {
    const pulse = Math.sin(TAU * t / 7.5);
    coreMaterial.emissiveIntensity = milk ? 0.63 + 0.06 * pulse : 1.30 + 0.13 * pulse;
    crownMaterial.emissiveIntensity = milk ? 0.50 + 0.06 * pulse : 0.34 + 0.04 * pulse;
  };
  group.userData.update(0);

  return group;
}
window.WOLKENARCHIV_ASSETS.lichtprisma = createLightPrism;
})();

// ---- galeriedeck.js (createGalleryDeck) ----
(function () {
'use strict';
const THREE = window.THREE;
function createDeckTextures(embossed) {
  const width = 768;
  const height = 512;
  const color = new Uint8Array(width * height * 4);
  const bump = embossed ? new Uint8Array(width * height) : null;

  const porcelain = [242, 239, 247];
  const lilac = [197, 179, 223];
  const { lerp, smoothstep } = THREE.MathUtils;
  const tau = 2 * Math.PI;
  const distanceToGrid = (value, step) =>
    Math.abs(value - step * Math.round(value / step));

  for (let j = 0; j < height; j++) {
    const z = ((j + 0.5) / height - 0.5) * 4;
    const side = Math.abs(z);

    const rim = smoothstep(side, 1.74, 1.77);
    const keyline = 1 - smoothstep(Math.abs(side - 1.715), 0.004, 0.017);
    const groutFade = 1 - smoothstep(side, 1.66, 1.70);
    const groutZ = distanceToGrid(z, 1);

    for (let i = 0; i < width; i++) {
      const x = ((i + 0.5) / width) * 6;
      const texel = j * width + i;
      const offset = texel * 4;

      // Alle X-Muster wiederholen sich nach 6 m, auch über Segmentstöße.
      const groutX = distanceToGrid(x, 1.5);
      const grout =
        groutFade * (1 - smoothstep(Math.min(groutX, groutZ), 0.003, 0.016));
      const glaze =
        1.5 * Math.sin(tau * (7 * x / 6 + 1.3 * z)) +
        0.8 * Math.sin(tau * (29 * x / 6 - 3.7 * z));

      let relief = 0;
      if (bump) {
        const diamond =
          distanceToGrid(x - 0.15, 0.30) / 0.09 +
          Math.abs(side - 1.885) / 0.053;
        relief = 1 - smoothstep(diamond, 0.68, 1);
        bump[texel] = Math.round(128 + 100 * relief);
      }

      for (let channel = 0; channel < 3; channel++) {
        color[offset + channel] = Math.round(
          lerp(porcelain[channel], lilac[channel], rim) +
          glaze - 13 * grout - 17 * keyline + 4 * relief
        );
      }
      color[offset + 3] = 255;
    }
  }

  function makeTexture(data, format, name) {
    const texture = new THREE.DataTexture(data, width, height, format);
    texture.name = name;
    texture.wrapS = THREE.RepeatWrapping;
    texture.magFilter = THREE.LinearFilter;
    texture.minFilter = THREE.LinearMipmapLinearFilter;
    texture.generateMipmaps = true;
    texture.needsUpdate = true;
    return texture;
  }

  const map = makeTexture(color, THREE.RGBAFormat, 'GalleryDeck_Glaze');
  map.colorSpace = THREE.SRGBColorSpace;

  return {
    map,
    bumpMap: bump
      ? makeTexture(bump, THREE.RedFormat, 'GalleryDeck_RimEmboss')
      : null,
  };
}

function createGalleryDeck(variant = 'a') {
  if (variant !== 'a' && variant !== 'b') {
    throw new RangeError("createGalleryDeck: Erwartete Variante 'a' oder 'b'.");
  }

  const group = new THREE.Group();
  group.name = `Wolkenarchiv_Galeriedeck_${variant}`;

  const { map, bumpMap } = createDeckTextures(variant === 'b');
  const tread = new THREE.MeshStandardMaterial({
    map,
    bumpMap,
    bumpScale: bumpMap ? 0.014 : 0,
    roughness: 0.42,
  });
  const porcelain = new THREE.MeshStandardMaterial({
    color: 0xf2eef7,
    roughness: 0.46,
  });
  const lilac = new THREE.MeshStandardMaterial({
    color: 0xbda9d3,
    roughness: 0.57,
  });
  const iris = new THREE.MeshStandardMaterial({
    color: 0x3a2863,
    roughness: 0.49,
    metalness: 0.18,
  });
  const irisFlange = new THREE.MeshStandardMaterial({
    color: 0x554078,
    roughness: 0.45,
    metalness: 0.22,
  });

  function addBox(name, width, depth, top, bottom, x, z, material) {
    const mesh = new THREE.Mesh(
      new THREE.BoxGeometry(width, top - bottom, depth),
      material
    );
    mesh.name = name;
    mesh.position.set(x, (top + bottom) / 2, z);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    group.add(mesh);
    return mesh;
  }

  // Reihenfolge der Boxflächen: +X, -X, +Y, -Y, +Z, -Z.
  addBox('PorcelainTread', 6, 4, 0, -0.065, 0, 0, [
    porcelain, porcelain, tread, porcelain, porcelain, porcelain,
  ]);
  addBox('LilacBedding', 6, 3.94, -0.065, -0.10, 0, 0, lilac);

  // Durchlaufende Längsträger: Steg und von unten sichtbarer Flansch.
  for (const [side, z] of [['North', -1.80], ['South', 1.80]]) {
    addBox(`${side}_StringerWeb`, 6, 0.12, -0.10, -0.25, 0, z, iris);
    addBox(`${side}_StringerFlange`, 6, 0.24, -0.25, -0.30, 0, z, irisFlange);
  }

  // 1,50-m-Raster, das sich über den Segmentstoß fortsetzt.
  for (const [index, x] of [-2.25, -0.75, 0.75, 2.25].entries()) {
    const name = `CrossBeam_${index + 1}`;
    addBox(`${name}_Web`, 0.12, 3.50, -0.10, -0.21, x, 0, iris);
    addBox(`${name}_Flange`, 0.22, 3.50, -0.21, -0.245, x, 0, irisFlange);
  }

  return group;
}
window.WOLKENARCHIV_ASSETS.galeriedeck = createGalleryDeck;
})();

// ---- galerierampe.js (createGalleryRamp) ----
(function () {
'use strict';
const THREE = window.THREE;
function createGalleryRamp(variant = 'a') {
  const mode = variant === 'b' ? 'b' : 'a';
  const direction = mode === 'b' ? -1 : 1;
  const length = 8;
  const rise = 2.40;
  const halfDepth = 1.50;
  const yAt = x => x * rise / length;

  const group = new THREE.Group();
  group.name = `Wolkenarchiv_Galerierampe_${mode}`;
  group.userData.variant = mode;

  const standard = (color, roughness, metalness = 0) =>
    new THREE.MeshStandardMaterial({ color, roughness, metalness });

  const iris = standard(0x332350, 0.78);
  const irisSatin = standard(0x51406e, 0.56, 0.18);
  const porcelainRail = standard(0xf3eef8, 0.53);
  const lavenderRail = standard(0xb9a3d8, 0.60);
  const fasciaInlay = new THREE.MeshStandardMaterial({
    color: 0xa991cb,
    roughness: 0.68,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -1,
  });

  // Nahtlos kachelbare Griffnoppen mit versetzten Reihen und feiner Körnung.
  function makeGripTextures() {
    const size = 128;
    const albedo = new Uint8Array(size * size * 4);
    const relief = new Uint8Array(albedo.length);
    let seed = 0x6a1b9f27;

    function writeGray(data, i, value) {
      data[i] = data[i + 1] = data[i + 2] = Math.round(value);
      data[i + 3] = 255;
    }

    for (let j = 0; j < size; j++) {
      const v = (j + 0.5) * 8 / size;
      const row = Math.floor(v);
      const dy = v - row - 0.5;

      for (let i = 0; i < size; i++) {
        const u = (i + 0.5) * 8 / size + (row % 2) * 0.5;
        const dx = u - Math.floor(u) - 0.5;
        const dome = Math.max(0, 1 - (dx / 0.27) ** 2 - (dy / 0.24) ** 2);
        const edge = Math.min(i, j, size - 1 - i, size - 1 - j);
        const seam = Math.max(0, 1 - edge / 2);

        seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
        const grain = (seed >>> 24) / 255 - 0.5;
        const offset = 4 * (j * size + i);
        writeGray(albedo, offset, 247 + 5 * dome + 6 * grain - 18 * seam);
        writeGray(relief, offset, 110 + 64 * dome ** 2 + 10 * grain - 22 * seam);
      }
    }

    function texture(data, name, colorSpace) {
      const result = new THREE.DataTexture(data, size, size, THREE.RGBAFormat);
      result.name = name;
      result.colorSpace = colorSpace;
      result.wrapS = result.wrapT = THREE.RepeatWrapping;
      result.magFilter = THREE.LinearFilter;
      result.minFilter = THREE.LinearMipmapLinearFilter;
      result.generateMipmaps = true;
      result.anisotropy = 4;
      result.needsUpdate = true;
      return result;
    }

    return {
      map: texture(albedo, 'Wolkenarchiv_Griffmuster', THREE.SRGBColorSpace),
      bumpMap: texture(relief, 'Wolkenarchiv_Griffrelief', THREE.NoColorSpace),
    };
  }

  const gripTextures = makeGripTextures();
  const treadMaterial = color => new THREE.MeshStandardMaterial({
    color,
    ...gripTextures,
    bumpScale: 0.012,
    roughness: 0.94,
  });
  const porcelain = treadMaterial(0xf7f3fa);
  const lavender = treadMaterial(0xcebce6);

  function addMesh(parent, name, geometry, material) {
    const mesh = new THREE.Mesh(geometry, material);
    mesh.name = name;
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    parent.add(mesh);
    return mesh;
  }

  // Spiegelung direkt in der Geometrie. Die Dreiecksreihenfolge wird
  // mitgespiegelt, damit die Normalen auch bei Variante b nach außen zeigen.
  function addFaces(parent, name, faces, material, materialIndices) {
    const positions = [];
    const uvs = [];
    const indices = [];
    const geometry = new THREE.BufferGeometry();

    faces.forEach((face, faceIndex) => {
      const base = positions.length / 3;
      const start = indices.length;
      for (const [x, y, z, u = 0, v = 0] of face) {
        positions.push(direction * x, y, z);
        uvs.push(u, v);
      }
      for (let i = 1; i < face.length - 1; i++) {
        if (direction > 0) indices.push(base, base + i, base + i + 1);
        else indices.push(base, base + i + 1, base + i);
      }
      if (materialIndices) {
        geometry.addGroup(start, indices.length - start, materialIndices[faceIndex]);
      }
    });

    geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
    geometry.setIndex(indices);
    geometry.computeVertexNormals();
    return addMesh(parent, name, geometry, material);
  }

  const lowN = [0, 0, -halfDepth];
  const lowP = [0, 0, halfDepth];
  const highN = [length, rise, -halfDepth];
  const highP = [length, rise, halfDepth];
  const baseN = [length, 0, -halfDepth];
  const baseP = [length, 0, halfDepth];

  addFaces(group, 'Unterkonstruktion_Iris', [
    [lowN, baseN, baseP, lowP],
    [lowN, highN, baseN],
    [lowP, baseP, highP],
    [baseN, highN, highP, baseP],
  ], iris);

  // Drei bündige Felder, durchgehende UVs und keine Schwelle am Austritt.
  const treadPoint = (x, z) => [x, yAt(x), z, 16 * x / length, 2 * (z + halfDepth)];
  const treadStrip = (z0, z1) => [
    treadPoint(0, z0), treadPoint(0, z1),
    treadPoint(length, z1), treadPoint(length, z0),
  ];
  const tread = addFaces(group, 'Laufsohle_Porzellan_Flieder', [
    treadStrip(-halfDepth, -1),
    treadStrip(-1, 1),
    treadStrip(1, halfDepth),
  ], [lavender, porcelain], [0, 1, 0]);
  tread.userData.walkable = true;

  // Geneigte Profile mit lotrechten Stirnflächen.
  function beam(parent, name, x0, x1, z, width, lo, hi, material) {
    const point = (x, height, side) => [x, yAt(x) + height, z + side * width / 2];
    const a = point(x0, lo, -1), b = point(x0, lo, 1);
    const c = point(x1, lo, 1), d = point(x1, lo, -1);
    const A = point(x0, hi, -1), B = point(x0, hi, 1);
    const C = point(x1, hi, 1), D = point(x1, hi, -1);

    return addFaces(parent, name, [
      [A, B, C, D], [a, d, c, b],
      [a, A, D, d], [b, c, C, B],
      [a, b, B, A], [d, D, C, c],
    ], material);
  }

  const unitBox = new THREE.BoxGeometry(1, 1, 1);
  function box(parent, name, x, y, z, dx, dy, dz, material) {
    const mesh = addMesh(parent, name, unitBox, material);
    mesh.position.set(direction * x, y, z);
    mesh.scale.set(dx, dy, dz);
    return mesh;
  }

  for (const side of [-1, 1]) {
    const label = side < 0 ? 'Zminus' : 'Zplus';
    const zOuter = side * halfDepth;

    // Bündige Einlagen: Die Gesamtbreite bleibt bei 3 m.
    function sideBand(name, x0, x1, drop, width) {
      const face = [
        [x0, yAt(x0) - drop - width, zOuter],
        [x1, yAt(x1) - drop - width, zOuter],
        [x1, yAt(x1) - drop, zOuter],
        [x0, yAt(x0) - drop, zOuter],
      ];
      if (side < 0) face.reverse();
      addFaces(group, `${name}_${label}`, [face], fasciaInlay).castShadow = false;
    }

    sideBand('Fliederfries_oben', 0.42, 7.94, 0.056, 0.023);
    sideBand('Fliederfries_unten', 0.93, 7.70, 0.156, 0.012);

    const rail = new THREE.Group();
    rail.name = `Seitengelaender_${label}`;
    group.add(rail);
    const z = side * 1.42;

    beam(rail, 'Sockelprofil', 0.12, 7.88, z, 0.096, 0, 0.100, iris);
    beam(rail, 'Fliederleiste', 0.12, 7.88, z, 0.100, 0.100, 0.121, lavenderRail);
    beam(rail, 'Unterholm', 0.15, 7.85, z, 0.044, 0.415, 0.458, irisSatin);
    beam(rail, 'Mittelholm', 0.15, 7.85, z, 0.044, 0.675, 0.718, irisSatin);
    beam(rail, 'Handlaufkern', 0.09, 7.91, z, 0.104, 0.965, 1.020, irisSatin);
    beam(rail, 'Handlauf_Porzellan', 0.09, 7.91, z, 0.112, 1.020, 1.050, porcelainRail);

    [0.15, 1.69, 3.23, 4.77, 6.31, 7.85].forEach((x, i) => {
      box(rail, `Pfosten_${i + 1}`, x, yAt(x) + 0.495, z, 0.070, 1.030, 0.078, iris);
      box(rail, `Pfostenband_${i + 1}`, x, yAt(x) + 0.864, z,
        0.078, 0.030, 0.086, lavenderRail);
    });
  }

  return group;
}
window.WOLKENARCHIV_ASSETS.galerierampe = createGalleryRamp;
})();

// ---- galeriesichtblende.js (createGalleryScreen) ----
(function () {
'use strict';
const THREE = window.THREE;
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

function createGalleryScreen(variant = 'a') {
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
window.WOLKENARCHIV_ASSETS.galeriesichtblende = createGalleryScreen;
})();

// ---- galeriereling.js (createGalleryRail) ----
(function () {
'use strict';
const THREE = window.THREE;
const WIDTH = 3.00;
const HEIGHT = 1.00;
const DEPTH = 0.12;

const POST_WIDTH = 0.050;
const POST_X = [-1.44, 0, 1.44];
const ROD_BOTTOM = 0.103;
const ROD_TOP = 0.932;
const RODS_PER_BAY = 12;

function createFinishTexture(name, brushed = false) {
  const size = 64;
  const data = new Uint8Array(size * size * 4);
  const tau = 2 * Math.PI;

  for (let y = 0; y < size; y++) {
    const v = (y + 0.5) / size;

    for (let x = 0; x < size; x++) {
      const u = (x + 0.5) / size;
      const value = Math.round(brushed
        ? 212
          + 15 * Math.sin(tau * 23 * u)
          + 9 * Math.sin(tau * (11 * u + v))
        : 249
          + 2.8 * Math.sin(tau * (2 * u + v))
          + 1.7 * Math.sin(tau * (7 * u - 3 * v)));

      const offset = (y * size + x) * 4;
      data[offset] = value;
      data[offset + 1] = value;
      data[offset + 2] = value;
      data[offset + 3] = 255;
    }
  }

  const texture = new THREE.DataTexture(data, size, size, THREE.RGBAFormat);
  texture.name = name;
  texture.colorSpace = brushed ? THREE.NoColorSpace : THREE.SRGBColorSpace;
  texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
  texture.magFilter = THREE.LinearFilter;
  texture.minFilter = THREE.LinearMipmapLinearFilter;
  texture.generateMipmaps = true;
  texture.needsUpdate = true;
  return texture;
}

function createRailProfile(bottom, top, depth, radius) {
  const left = -depth / 2;
  const right = depth / 2;
  const r = radius;
  const profile = new THREE.Shape();

  profile.moveTo(left + r, bottom);
  profile.lineTo(right - r, bottom);
  profile.quadraticCurveTo(right, bottom, right, bottom + r);
  profile.lineTo(right, top - r);
  profile.quadraticCurveTo(right, top, right - r, top);
  profile.lineTo(left + r, top);
  profile.quadraticCurveTo(left, top, left, top - r);
  profile.lineTo(left, bottom + r);
  profile.quadraticCurveTo(left, bottom, left + r, bottom);
  profile.closePath();

  // Nur den Querschnitt abrunden: Die Stirnflächen bleiben bündig bei ±1,50 m.
  const geometry = new THREE.ExtrudeGeometry(profile, {
    depth: WIDTH,
    bevelEnabled: false,
    curveSegments: 4,
  });
  geometry.translate(0, 0, -WIDTH / 2);
  geometry.rotateY(Math.PI / 2);
  return geometry;
}

function createGalleryRail(variant = 'a') {
  if (variant !== 'a' && variant !== 'b') {
    throw new RangeError("createGalleryRail: Erwartete Variante 'a' oder 'b'.");
  }

  const group = new THREE.Group();
  group.name = `Wolkenarchiv_Galeriereling_${variant}`;

  const glaze = createFinishTexture('GalleryRail_PorcelainGlaze');
  const porcelain = new THREE.MeshStandardMaterial({
    color: 0xf4f0f8, map: glaze, roughness: 0.42,
  });
  const lilac = new THREE.MeshStandardMaterial({
    color: 0xc5b1dc, map: glaze, roughness: 0.49,
  });
  const iris = new THREE.MeshStandardMaterial({
    color: 0x3a2863, roughness: 0.52, metalness: 0.10,
  });
  const brass = new THREE.MeshStandardMaterial({
    color: 0xb99055,
    roughnessMap: createFinishTexture('GalleryRail_BrassBrushing', true),
    roughness: 0.45,
    metalness: 0.72,
  });

  function addMesh(name, geometry, material, x = 0, y = 0) {
    const mesh = new THREE.Mesh(geometry, material);
    mesh.name = name;
    mesh.position.set(x, y, 0);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    group.add(mesh);
  }

  function addBox(name, width, depth, bottom, top, x, material) {
    addMesh(
      name,
      new THREE.BoxGeometry(width, top - bottom, depth),
      material,
      x, (bottom + top) / 2,
    );
  }

  addMesh('LowerRail_Lilac', createRailProfile(0.081, 0.114, 0.044, 0.006), lilac);
  addMesh('Handrail_IrisCore', createRailProfile(0.919, 0.944, 0.079, 0.005), iris);
  addMesh('Handrail_BrassBand', createRailProfile(0.935, 0.950, 0.092, 0.004), brass);
  addMesh('Handrail_Porcelain', createRailProfile(0.945, HEIGHT, 0.108, 0.012), porcelain);

  for (const [index, x] of POST_X.entries()) {
    const name = `Post_${index + 1}`;
    addBox(`${name}_Foot`, 0.088, DEPTH, 0.000, 0.018, x, iris);
    addBox(`${name}_Plinth`, 0.067, 0.087, 0.015, 0.035, x, lilac);
    addBox(`${name}_Shaft`, POST_WIDTH, 0.058, 0.027, 0.937, x, iris);
    addBox(`${name}_Collar`, 0.061, 0.070, 0.895, 0.911, x, brass);
  }

  const porcelainRods = [];
  const brassRods = [];
  const lean = variant === 'b' ? 0.36 : 0;
  const embed = 0.010;

  for (let bay = 0; bay < POST_X.length - 1; bay++) {
    const left = POST_X[bay] + POST_WIDTH / 2 - embed;
    const right = POST_X[bay + 1] - POST_WIDTH / 2 + embed;
    const pitch = (right - left) / RODS_PER_BAY;
    const first = Math.floor(-lean / pitch);

    for (let i = first; i < RODS_PER_BAY; i++) {
      const x = left + (i + 0.5) * pitch;

      // Diagonalen am Pfosten kürzen; ihre Enden sitzen im Pfostenprofil.
      let t0 = 0;
      let t1 = 1;
      if (lean > 0) {
        t0 = Math.max(0, (left - x) / lean);
        t1 = Math.min(1, (right - x) / lean);
      }
      if (t1 <= t0) continue;

      const rod = [
        x + lean * t0, THREE.MathUtils.lerp(ROD_BOTTOM, ROD_TOP, t0),
        x + lean * t1, THREE.MathUtils.lerp(ROD_BOTTOM, ROD_TOP, t1),
      ];
      (i % 3 === 0 ? brassRods : porcelainRods).push(rod);
    }
  }

  const rodGeometry = new THREE.CylinderGeometry(1, 1, 1, 12);
  const up = new THREE.Vector3(0, 1, 0);
  const direction = new THREE.Vector3();
  const transform = new THREE.Object3D();

  function addRods(name, rods, radius, material) {
    const mesh = new THREE.InstancedMesh(rodGeometry, material, rods.length);
    mesh.name = name;
    mesh.castShadow = true;
    mesh.receiveShadow = true;

    for (const [index, [x0, y0, x1, y1]] of rods.entries()) {
      direction.set(x1 - x0, y1 - y0, 0);
      const length = direction.length();
      transform.position.set((x0 + x1) / 2, (y0 + y1) / 2, 0);
      transform.quaternion.setFromUnitVectors(up, direction.multiplyScalar(1 / length));
      transform.scale.set(radius, length, radius);
      transform.updateMatrix();
      mesh.setMatrixAt(index, transform.matrix);
    }

    mesh.instanceMatrix.needsUpdate = true;
    group.add(mesh);
  }

  addRods('Balusters_Porcelain', porcelainRods, 0.009, porcelain);
  addRods('Balusters_Brass', brassRods, 0.007, brass);

  return group;
}
window.WOLKENARCHIV_ASSETS.galeriereling = createGalleryRail;
})();

// ---- klangbogen.js (createResonanceArch) ----
(function () {
'use strict';
const THREE = window.THREE;
function createGlazeTexture() {
  const size = 128;
  const pixels = new Uint8Array(size * size * 4);
  const tau = Math.PI * 2;
  let seed = 0x194c6a3d;

  function random() {
    seed ^= seed << 13;
    seed ^= seed >>> 17;
    seed ^= seed << 5;
    return (seed >>> 0) / 4294967296;
  }

  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const u = x / size;
      const v = y / size;
      const cloud =
        2.8 * Math.sin(tau * (u + 2 * v)) +
        1.7 * Math.cos(tau * (3 * u - v)) +
        1.2 * Math.sin(tau * (5 * u + 4 * v));
      const shade = Math.round(247 + cloud + (random() - 0.5) * 3);
      const i = (y * size + x) * 4;

      pixels[i] = shade;
      pixels[i + 1] = shade - 1;
      pixels[i + 2] = Math.min(255, shade + 2);
      pixels[i + 3] = 255;
    }
  }

  const texture = new THREE.DataTexture(
    pixels, size, size, THREE.RGBAFormat, THREE.UnsignedByteType
  );
  texture.name = 'Klangbogen_Glasur';
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
  texture.magFilter = THREE.LinearFilter;
  texture.minFilter = THREE.LinearMipmapLinearFilter;
  texture.generateMipmaps = true;
  texture.needsUpdate = true;
  return texture;
}

function createResonanceArch(variant = 'a') {
  const doubleContour = variant === 'b';
  const group = new THREE.Group();
  group.name = `Klangbogen_${doubleContour ? 'b' : 'a'}`;

  const glaze = createGlazeTexture();
  const porcelain = new THREE.MeshStandardMaterial({
    color: 0xf7f3ef, map: glaze, roughness: 0.31,
  });
  const lilac = new THREE.MeshStandardMaterial({
    color: 0xd8c8e8, map: glaze, roughness: 0.36,
  });
  const iris = new THREE.MeshStandardMaterial({
    color: 0x302046, roughness: 0.58,
  });
  const brass = new THREE.MeshStandardMaterial({
    color: 0xbf9858, metalness: 0.68, roughness: 0.34,
  });

  // XY: Bogenprofil. Z: Tiefe des Durchgangs.
  // Außen- und Innenprofil haben einander entsprechende Eckpunkte.
  const outer = [
    [-2.00, 0], [-2.00, 2.81], [-1.78, 3.19], [-1.36, 3.47],
    [-0.85, 3.60], [0.85, 3.60], [1.36, 3.47], [1.78, 3.19],
    [2.00, 2.81], [2.00, 0],
  ].map(([x, y]) => new THREE.Vector2(x, y));

  const inner = [
    [-1.40, 0], [-1.40, 2.68], [-1.17, 2.95], [-0.87, 3.10],
    [-0.54, 3.18], [0.54, 3.18], [0.87, 3.10], [1.17, 2.95],
    [1.40, 2.68], [1.40, 0],
  ].map(([x, y]) => new THREE.Vector2(x, y));

  // Fugen werden entlang der Mittellinie in Metern bemessen.
  const middle = inner.map((p, i) => p.clone().lerp(outer[i], 0.5));
  const distance = [0];
  const last = middle.length - 1;
  for (let i = 1; i <= last; i++) {
    distance.push(distance[i - 1] + middle[i].distanceTo(middle[i - 1]));
  }
  const total = distance[last];

  function distanceAt(index) {
    if (index >= last) return total;
    const i = Math.floor(index);
    return THREE.MathUtils.lerp(distance[i], distance[i + 1], index - i);
  }

  function profileVertex(i, across) {
    return inner[i].clone().lerp(outer[i], across);
  }

  function pointAt(d, across) {
    let i = 0;
    while (i < last - 1 && d > distance[i + 1]) i++;
    const t = (d - distance[i]) / (distance[i + 1] - distance[i]);
    return profileVertex(i, across).lerp(profileVertex(i + 1, across), t);
  }

  function profileSection(start, end, across) {
    const points = [pointAt(start, across)];
    for (let i = 1; i < last; i++) {
      if (distance[i] > start && distance[i] < end) {
        points.push(profileVertex(i, across));
      }
    }
    points.push(pointAt(end, across));
    return points;
  }

  function closedShape(points) {
    const shape = new THREE.Shape(points);
    shape.closePath();
    return shape;
  }

  function ribbon(start, end, from, to) {
    return closedShape([
      ...profileSection(start, end, to),
      ...profileSection(start, end, from).reverse(),
    ]);
  }

  function extrude(shapes, depth) {
    return new THREE.ExtrudeGeometry(shapes, {
      depth, steps: 1, bevelEnabled: false,
    });
  }

  const halfCore = 0.36;
  // Die Fugen sind der sichtbare Iriskern hinter den Keramikplatten.
  const core = new THREE.Mesh(
    extrude(ribbon(0, total, 0, 1), 2 * halfCore),
    [iris, lilac]
  );
  core.name = 'Kern_und_Laibung';
  core.position.z = -halfCore;
  group.add(core);

  function addFacePair(name, shapes, material, depth, startZ = halfCore) {
    if (shapes.length === 0) return;
    const geometry = extrude(shapes, depth);

    const front = new THREE.Mesh(geometry, material);
    front.name = `${name}_Vorderseite`;
    front.position.z = startZ;

    const rear = new THREE.Mesh(geometry, material);
    rear.name = `${name}_Rueckseite`;
    rear.position.z = -startZ;
    rear.rotation.y = Math.PI;

    group.add(front, rear);
  }

  const cuts = [
    0, 0.12, 0.37, 0.65, 0.86, 1, 2, 3, 4,
    5, 6, 7, 8, 8.14, 8.35, 8.63, 8.88, 9,
  ].map(distanceAt);

  const halfJoint = 0.006;
  const porcelainTiles = [];
  const lilacTiles = [];
  const plinths = [];
  const panelBands = doubleContour
    ? [[0, 0.207], [0.302, 0.630], [0.740, 1]]
    : [[0, 0.207], [0.302, 1]];

  for (let i = 0; i < cuts.length - 1; i++) {
    const first = i === 0;
    const final = i === cuts.length - 2;
    const start = cuts[i] + (first ? 0 : halfJoint);
    const end = cuts[i + 1] - (final ? 0 : halfJoint);

    if (first || final) {
      plinths.push(ribbon(start, end, 0, 1));
      continue;
    }

    const mirroredIndex = Math.min(i, cuts.length - 2 - i);
    panelBands.forEach(([from, to], band) => {
      const isLilac = band === 0 || mirroredIndex === 2 || mirroredIndex === 6;
      (isLilac ? lilacTiles : porcelainTiles).push(ribbon(start, end, from, to));
    });
  }

  addFacePair('Porzellanregister', porcelainTiles, porcelain, 0.033);
  addFacePair('Fliederregister', lilacTiles, lilac, 0.033);
  addFacePair('Sockelplatten', plinths, lilac, 0.040);

  const contourStart = cuts[1] + halfJoint;
  const contourEnd = cuts[cuts.length - 2] - halfJoint;
  const contours = [ribbon(contourStart, contourEnd, 0.237, 0.271)];
  if (doubleContour) {
    contours.push(ribbon(contourStart, contourEnd, 0.665, 0.705));
  }
  addFacePair('Messingkontur', contours, brass, 0.037);

  // Kleine Raute im Scheitelregister, innerhalb der maximalen Tiefe.
  const diamond = closedShape([
    new THREE.Vector2(-0.10, 3.386),
    new THREE.Vector2(0, 3.434),
    new THREE.Vector2(0.10, 3.386),
    new THREE.Vector2(0, 3.338),
  ]);
  addFacePair('Scheitelraute', [diamond], brass, 0.007, 0.393);

  return group;
}
window.WOLKENARCHIV_ASSETS.klangbogen = createResonanceArch;
})();

// ---- schaukasten.js (createSpecimenCase) ----
(function () {
'use strict';
const THREE = window.THREE;
const WIDTH = 1.80;
const HEIGHT = 0.95;
const DEPTH = 1.25;
const TAU = Math.PI * 2;

function makeTexture(name, width, height, sample, repeatS = false) {
  const data = new Uint8Array(width * height * 4);

  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const [r, g, b] = sample((x + 0.5) / width, (y + 0.5) / height);
      const i = (y * width + x) * 4;
      data[i] = r;
      data[i + 1] = g;
      data[i + 2] = b;
      data[i + 3] = 255;
    }
  }

  const map = new THREE.DataTexture(data, width, height, THREE.RGBAFormat);
  map.name = name;
  map.colorSpace = THREE.SRGBColorSpace;
  map.wrapS = repeatS ? THREE.RepeatWrapping : THREE.ClampToEdgeWrapping;
  map.magFilter = THREE.LinearFilter;
  map.minFilter = THREE.LinearMipmapLinearFilter;
  map.generateMipmaps = true;
  map.needsUpdate = true;
  return map;
}

function makeGlaze() {
  return makeTexture('SpecimenCase_PorcelainGlaze', 128, 128, (u, v) => {
    const tone = Math.round(
      247 +
      2.8 * Math.sin(TAU * (2 * u + v)) +
      1.6 * Math.sin(TAU * (7 * u - 3 * v)) +
      0.9 * Math.sin(TAU * (29 * u + 23 * v))
    );
    return [tone, tone, tone + 2];
  });
}

function gridDistance(t, count) {
  return Math.abs(t * count - Math.round(t * count)) / count;
}

function makeDrumChart() {
  return makeTexture('SpecimenCase_WeatherChart', 256, 128, (u, v) => {
    if (v < 0.065 || v > 0.935) return [169, 148, 185];
    if (v < 0.08 || v > 0.92) return [111, 83, 136];

    const traceA = 0.61 + 0.095 * Math.sin(TAU * 2 * u)
                        + 0.038 * Math.sin(TAU * (7 * u + 0.2));
    const traceB = 0.34 + 0.066 * Math.sin(TAU * (3 * u + 0.3))
                        + 0.024 * Math.sin(TAU * 11 * u);

    if (Math.abs(v - traceA) < 0.012) return [77, 48, 111];
    if (Math.abs(v - traceB) < 0.010) return [153, 104, 53];
    if (gridDistance(u, 24) < 0.0024 || gridDistance(v, 12) < 0.004) {
      return [213, 198, 222];
    }
    return [246, 239, 228];
  }, true);
}

function makePlateFace() {
  return makeTexture('SpecimenCase_MeasuringPlate', 128, 128, (u, v) => {
    const edge = Math.min(u, 1 - u, v, 1 - v);
    if (edge < 0.035) return [196, 178, 215];
    if (edge < 0.052) return [130, 99, 153];

    const x = u - 0.42;
    const y = v - 0.52;
    const r = Math.hypot(x, y);
    if (Math.abs(r - 0.22) < 0.009 || Math.abs(r - 0.12) < 0.007) {
      return [138, 109, 161];
    }
    if (r < 0.26 && (Math.abs(x) < 0.006 || Math.abs(y) < 0.006)) {
      return [87, 62, 122];
    }
    if (r < 0.030) return [171, 124, 65];

    if (u > 0.75 && u < 0.90 && v > 0.20 && v < 0.80) {
      const tickEnd = gridDistance(v, 5) < 0.011 ? 0.90 : 0.84;
      if (u < 0.771 || (u < tickEnd && gridDistance(v, 20) < 0.008)) {
        return [87, 62, 122];
      }
    }
    return [246, 241, 249];
  });
}

function makePlaque(variant) {
  const glyphs = {
    A: ['010', '101', '111', '101', '101'],
    B: ['110', '101', '110', '101', '110'],
    1: ['010', '110', '010', '010', '111'],
    2: ['110', '001', '010', '100', '111'],
  };
  const label = `${variant.toUpperCase()}12`;

  return makeTexture('SpecimenCase_ArchiveNumber', 128, 32, (u, v) => {
    const x = Math.floor(u * 128);
    const y = Math.floor((1 - v) * 32);
    const edge = Math.min(x, 127 - x, y, 31 - y);
    if (edge === 2) return [169, 128, 75];
    if (x >= 13 && x <= 22 && y >= 9 && y <= 22) {
      return [184, 144, 89];
    }

    const px = x - 48;
    const py = y - 6;
    if (px >= 0 && px < 44 && py >= 0 && py < 20) {
      const ch = label[Math.floor(px / 16)];
      const col = Math.floor((px % 16) / 4);
      const row = Math.floor(py / 4);
      if (ch && col < 3 && glyphs[ch][row][col] === '1') {
        return [243, 228, 199];
      }
    }
    return [55, 38, 80];
  });
}

function createSpecimenCase(variant = 'a') {
  if (variant !== 'a' && variant !== 'b') {
    throw new RangeError("createSpecimenCase: Erwartete Variante 'a' oder 'b'.");
  }

  const group = new THREE.Group();
  group.name = `Wolkenarchiv_Schaukasten_${variant}`;

  const glaze = makeGlaze();
  const porcelain = new THREE.MeshStandardMaterial({
    color: 0xf4f0f8, map: glaze, roughness: 0.39,
  });
  const lilac = new THREE.MeshStandardMaterial({
    color: 0xc5b1dc, map: glaze, roughness: 0.47,
  });
  const iris = new THREE.MeshStandardMaterial({
    color: 0x3a2863, roughness: 0.54,
  });
  const liner = new THREE.MeshStandardMaterial({
    color: 0x2c1d47, roughness: 0.84,
  });
  const brass = new THREE.MeshStandardMaterial({
    color: 0xb78d52, metalness: 0.68, roughness: 0.36,
  });
  const glass = new THREE.MeshStandardMaterial({
    color: 0xded5f2,
    roughness: 0.22,
    transparent: true,
    opacity: 0.16,
    depthWrite: false,
    side: THREE.FrontSide,
  });

  function mesh(name, geometry, material, x, y, z, parent = group) {
    const object = new THREE.Mesh(geometry, material);
    object.name = name;
    object.position.set(x, y, z);
    object.castShadow = material !== glass;
    object.receiveShadow = material !== glass;
    parent.add(object);
    return object;
  }

  function box(name, w, d, bottom, top, material, x = 0, z = 0, parent = group) {
    return mesh(
      name, new THREE.BoxGeometry(w, top - bottom, d),
      material, x, (bottom + top) / 2, z, parent
    );
  }

  function beveledLayer(name, w, d, bottom, top, bevel, material) {
    const x = w / 2 - bevel;
    const z = d / 2 - bevel;
    const shape = new THREE.Shape();
    shape.moveTo(-x, -z);
    shape.lineTo(x, -z);
    shape.lineTo(x, z);
    shape.lineTo(-x, z);
    shape.closePath();

    const geometry = new THREE.ExtrudeGeometry(shape, {
      depth: top - bottom - 2 * bevel,
      steps: 1,
      bevelEnabled: true,
      bevelSize: bevel,
      bevelThickness: bevel,
      bevelSegments: 1,
    });
    geometry.rotateX(-Math.PI / 2);
    return mesh(name, geometry, material, 0, bottom + bevel, 0);
  }

  function ring(name, w, d, rail, bottom, top, material) {
    const x = (w - rail) / 2;
    const z = (d - rail) / 2;
    box(`${name}_Front`, w, rail, bottom, top, material, 0, z);
    box(`${name}_Rear`, w, rail, bottom, top, material, 0, -z);
    box(`${name}_Left`, rail, d - 2 * rail, bottom, top, material, -x);
    box(`${name}_Right`, rail, d - 2 * rail, bottom, top, material, x);
  }

  // Irisvioletter Sockel, Fliederfuge und offene Porzellaneinfassung.
  beveledLayer('IrisToe', WIDTH, DEPTH, 0, 0.068, 0.012, iris);
  box('RecessedToeJoint', 1.710, 1.160, 0.068, 0.096, liner);
  beveledLayer('IrisPlinth', 1.768, 1.218, 0.096, 0.424, 0.014, iris);
  box('LilacBand', 1.776, 1.226, 0.424, 0.452, lilac);
  box('PorcelainShoulder', WIDTH, DEPTH, 0.452, 0.552, porcelain);

  const rim = 0.110;
  const trayBottom = 0.565;
  ring('PorcelainRim', WIDTH, DEPTH, rim, 0.552, 0.605, porcelain);
  box('RecessedLiner', WIDTH - 2 * rim, DEPTH - 2 * rim,
      0.552, trayBottom, liner);

  box('BrassPlaque', 0.306, 0.013, 0.263, 0.341, brass, 0, 0.614);
  const plaque = new THREE.MeshStandardMaterial({
    map: makePlaque(variant), roughness: 0.56,
  });
  mesh('ArchiveNumber', new THREE.PlaneGeometry(0.280, 0.064),
       plaque, 0, 0.302, 0.621);

  // Messingrahmen und einzelne Scheiben; das Glas wirft keinen Schatten.
  const frameW = 1.716;
  const frameD = 1.166;
  const rail = 0.026;
  const frameBottom = 0.605;
  const paneBottom = 0.629;
  const paneTop = 0.924;
  const postX = (frameW - rail) / 2;
  const postZ = (frameD - rail) / 2;
  const clearW = frameW - 2 * rail;
  const clearD = frameD - 2 * rail;

  ring('BrassSill', frameW, frameD, rail, frameBottom, paneBottom, brass);
  ring('BrassCrown', frameW, frameD, rail, paneTop, HEIGHT, brass);

  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      box(`BrassPost_${sx}_${sz}`, rail, rail, paneBottom, paneTop,
          brass, sx * postX, sz * postZ);
    }
  }

  const paneY = (paneBottom + paneTop) / 2;
  const paneH = paneTop - paneBottom;
  const longPane = new THREE.PlaneGeometry(clearW, paneH);
  const shortPane = new THREE.PlaneGeometry(clearD, paneH);

  mesh('GlassFront', longPane, glass, 0, paneY, postZ);
  mesh('GlassRear', longPane, glass, 0, paneY, -postZ).rotation.y = Math.PI;
  mesh('GlassLeft', shortPane, glass, -postX, paneY, 0).rotation.y = -Math.PI / 2;
  mesh('GlassRight', shortPane, glass, postX, paneY, 0).rotation.y = Math.PI / 2;
  mesh('GlassLid', new THREE.PlaneGeometry(clearW, clearD),
       glass, 0, (paneTop + HEIGHT) / 2, 0).rotation.x = -Math.PI / 2;

  if (variant === 'a') {
    const chart = new THREE.MeshStandardMaterial({
      map: makeDrumChart(), roughness: 0.77,
    });
    const drumGeometry = new THREE.CylinderGeometry(0.105, 0.105, 0.290, 40);
    const axleGeometry = new THREE.CylinderGeometry(0.015, 0.015, 0.380, 16);
    const collarGeometry = new THREE.CylinderGeometry(0.108, 0.108, 0.010, 40);
    const y = 0.750;
    const z = -0.035;

    for (let i = 0; i < 3; i++) {
      const x = (i - 1) * 0.490;
      const name = `WeatherDrum_${i + 1}`;

      for (const side of [-1, 1]) {
        box(`${name}_Bearing_${side}`, 0.045, 0.094, trayBottom, 0.759,
            lilac, x + side * 0.175, z);
        mesh(`${name}_Collar_${side}`, collarGeometry, brass,
             x + side * 0.139, y, z).rotation.z = -Math.PI / 2;
      }

      mesh(`${name}_Axle`, axleGeometry, brass, x, y, z).rotation.z = -Math.PI / 2;
      const drum = mesh(name, drumGeometry, [chart, brass, brass], x, y, z);
      drum.rotation.z = -Math.PI / 2;
      drum.rotateY(i * 0.74);
    }
  } else {
    const plateMap = makePlateFace();
    const plateGeometry = new THREE.BoxGeometry(0.316, 0.024, 0.254);
    const whiteFace = new THREE.MeshStandardMaterial({
      map: plateMap, roughness: 0.42,
    });
    const lilacFace = new THREE.MeshStandardMaterial({
      color: 0xe3d5f0, map: plateMap, roughness: 0.44,
    });

    for (let row = 0; row < 2; row++) {
      for (let col = 0; col < 3; col++) {
        const x = (col - 1) * 0.444;
        const z = (row - 0.5) * 0.446;
        const name = `MeasuringPlate_${row * 3 + col + 1}`;
        const face = (row + col) % 2 === 0 ? whiteFace : lilacFace;

        box(`${name}_Mount`, 0.194, 0.086, trayBottom, 0.640, brass, x, z);
        const plate = mesh(name, plateGeometry,
          [lilac, lilac, face, porcelain, lilac, lilac], x, 0.645, z);
        // Vorderkante tiefer, damit die Skala von +Z aus lesbar bleibt.
        plate.rotation.x = 0.20;
      }
    }
  }

  return group;
}
window.WOLKENARCHIV_ASSETS.schaukasten = createSpecimenCase;
})();

// ---- aussenwand.js (createArchiveBoundary) ----
(function () {
'use strict';
const THREE = window.THREE;
const WIDTH = 8;
const HEIGHT = 4.5;
const DEPTH = 0.4;
const HALF_WIDTH = WIDTH / 2;
const HALF_DEPTH = DEPTH / 2;
const CORE_FACE = 0.172;

function createSurfaceTexture(name, seed, frosted = false) {
  const size = 64;
  const pixels = new Uint8Array(size * size * 4);
  const tau = 2 * Math.PI;

  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const u = x / size;
      const v = y / size;
      let hash = Math.imul(x + seed, 73856093) ^ Math.imul(y + 1, 19349663);
      hash = Math.imul(hash ^ (hash >>> 13), 1274126177);
      const grain = ((hash ^ (hash >>> 16)) >>> 0) / 0xffffffff - 0.5;
      const cloud =
        Math.sin(tau * (2 * u + v) + 1.4 * Math.sin(tau * v)) * 0.6 +
        Math.cos(tau * (u - 3 * v)) * 0.4;

      const tone = frosted
        ? Math.round(234 + 13 * cloud + 11 * grain)
        : Math.round(246 + 4 * cloud + 6 * grain);

      const i = 4 * (y * size + x);
      pixels[i] = pixels[i + 1] = pixels[i + 2] = tone;
      pixels[i + 3] = 255;
    }
  }

  const texture = new THREE.DataTexture(pixels, size, size, THREE.RGBAFormat);
  texture.name = name;
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.generateMipmaps = true;
  texture.minFilter = THREE.LinearMipmapLinearFilter;
  texture.magFilter = THREE.LinearFilter;
  texture.needsUpdate = true;
  return texture;
}

function createArchiveBoundary(variant = 'a') {
  if (variant !== 'a' && variant !== 'b') {
    throw new RangeError("createArchiveBoundary: Variante muss 'a' oder 'b' sein.");
  }

  const group = new THREE.Group();
  group.name = `Wolkenarchiv_13_Aussenwand_${variant}`;
  group.userData = { level: 6, part: 13, variant };

  const ceramicMap = createSurfaceTexture('Wolkenarchiv_Porzellanglasur', 13);
  const material = (name, color, roughness, map = null) =>
    new THREE.MeshStandardMaterial({ name, color, roughness, map });

  const grout = material('Irisviolette Fugen', 0x392552, 0.78);
  const trim = material('Irisviolette Einfassung', 0x654881, 0.58);
  const porcelain = material('Porzellanweiss', 0xf5f0fa, 0.38, ceramicMap);
  const lilac = material('Fliederglasur', 0xc6b0dc, 0.43, ceramicMap);
  const paleLilac = material('Blassflieder', 0xe4d7ee, 0.41, ceramicMap);

  // Quader pro Material bündeln, damit das Kachelraster wenig Draw Calls braucht.
  const batches = new Map();

  function block(mat, x0, x1, y0, y1, z0, z1) {
    if (!batches.has(mat)) batches.set(mat, []);
    batches.get(mat).push([x0, x1, y0, y1, z0, z1]);
  }

  function ring(mat, rect, width, z0, z1) {
    const { x0, x1, y0, y1 } = rect;
    const inner = {
      x0: x0 + width,
      x1: x1 - width,
      y0: y0 + width,
      y1: y1 - width,
    };

    block(mat, x0, inner.x0, y0, y1, z0, z1);
    block(mat, inner.x1, x1, y0, y1, z0, z1);
    block(mat, inner.x0, inner.x1, y0, inner.y0, z0, z1);
    block(mat, inner.x0, inner.x1, inner.y1, y1, z0, z1);
    return inner;
  }

  const opening = {
    x0: -1.20,
    x1: 1.20,
    y0: variant === 'a' ? 0.94 : 2.22,
    y1: variant === 'a' ? 3.08 : 3.84,
  };
  const { x0, x1, y0, y1 } = opening;

  // Der violette Kern bleibt in den Fugen sichtbar und reicht bis zur Kachelgrenze.
  block(grout, -HALF_WIDTH, HALF_WIDTH, 0, y0, -CORE_FACE, CORE_FACE);
  block(grout, -HALF_WIDTH, HALF_WIDTH, y1, HEIGHT, -CORE_FACE, CORE_FACE);
  block(grout, -HALF_WIDTH, x0, y0, y1, -CORE_FACE, CORE_FACE);
  block(grout, x1, HALF_WIDTH, y0, y1, -CORE_FACE, CORE_FACE);

  const nicheBackZ = 0.031;
  if (variant === 'a') {
    block(grout, x0, x1, y0, y1, -CORE_FACE, nicheBackZ);
  }

  const grid = [-HALF_WIDTH, -3, -2, x0, 0, x1, 2, 3, HALF_WIDTH];
  const joint = 0.009; // halbe Fugenbreite, auch an beiden Modulenden

  function facade(z0, z1, leaveOpening) {
    for (let i = 0; i < grid.length - 1; i++) {
      const left = grid[i] + joint;
      const right = grid[i + 1] - joint;
      const inOpening = grid[i] >= x0 && grid[i + 1] <= x1;

      block(lilac, left, right, 0.012, 0.254, z0, z1);
      block(paleLilac, left, right, 0.272, 0.360, z0, z1);
      block(porcelain, left, right, 0.378, y0 - joint, z0, z1);

      if (!leaveOpening || !inOpening) {
        const field = i === 1 || i === 6 ? paleLilac : porcelain;
        block(field, left, right, y0 + joint, y1 - joint, z0, z1);
      }

      block(porcelain, left, right, y1 + joint, 4.116, z0, z1);
      block(trim, left, right, 4.134, 4.202, z0, z1);
      block(paleLilac, left, right, 4.220, HEIGHT - 0.012, z0, z1);
    }
  }

  facade(CORE_FACE, HALF_DEPTH, true);
  facade(-HALF_DEPTH, -CORE_FACE, variant === 'b');

  if (variant === 'a') {
    const reveal = ring(lilac, opening, 0.074, nicheBackZ, 0.194);
    const back = ring(trim, reveal, 0.027, nicheBackZ, 0.105);

    // Drei eingelassene Porzellanplatten vor der geschlossenen Rückwand.
    const step = (back.x1 - back.x0) / 3;
    for (let i = 0; i < 3; i++) {
      block(
        i === 1 ? porcelain : paleLilac,
        back.x0 + i * step + joint,
        back.x0 + (i + 1) * step - joint,
        back.y0 + joint,
        back.y1 - joint,
        nicheBackZ,
        0.053
      );
    }
  } else {
    const reveal = ring(lilac, opening, 0.074, -0.194, 0.194);
    const glazing = ring(trim, reveal, 0.028, -0.064, 0.064);
    const frostMap = createSurfaceTexture('Wolkenarchiv_Milchglas', 61, true);
    const glass = new THREE.MeshStandardMaterial({
      name: 'Milchglas, sanft leuchtend',
      color: 0xe9e4f5,
      map: frostMap,
      roughness: 0.72,
      emissive: 0xc9b7ef,
      emissiveMap: frostMap,
      emissiveIntensity: 0.22,
      // Absichtlich blickdicht: diffuse Milchglasoptik ohne Alpha-Sortierung.
    });

    const step = (glazing.x1 - glazing.x0) / 3;
    const halfBar = 0.018;

    for (let i = 0; i < 3; i++) {
      const left = glazing.x0 + i * step;
      const right = glazing.x0 + (i + 1) * step;
      block(
        glass,
        left + (i > 0 ? halfBar : 0),
        right - (i < 2 ? halfBar : 0),
        glazing.y0,
        glazing.y1,
        -0.020,
        0.020
      );

      if (i < 2) {
        block(
          trim, right - halfBar, right + halfBar,
          glazing.y0, glazing.y1, -0.064, 0.064
        );
      }
    }
  }

  const box = new THREE.BoxGeometry(1, 1, 1);
  const matrix = new THREE.Matrix4();

  for (const [mat, parts] of batches) {
    const mesh = new THREE.InstancedMesh(box, mat, parts.length);
    mesh.name = mat.name;
    mesh.castShadow = true;
    mesh.receiveShadow = true;

    parts.forEach(([xa, xb, ya, yb, za, zb], index) => {
      matrix.makeScale(xb - xa, yb - ya, zb - za);
      matrix.setPosition((xa + xb) / 2, (ya + yb) / 2, (za + zb) / 2);
      mesh.setMatrixAt(index, matrix);
    });

    mesh.instanceMatrix.needsUpdate = true;
    mesh.computeBoundingBox();
    mesh.computeBoundingSphere();
    group.add(mesh);
  }

  return group;
}
window.WOLKENARCHIV_ASSETS.aussenwand = createArchiveBoundary;
})();

// ---- wegstele.js (createRouteStele) ----
(function () {
'use strict';
const THREE = window.THREE;
function ceramicTexture() {
  const size = 64;
  const pixels = new Uint8Array(size * size * 4);
  const tau = 2 * Math.PI;

  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const u = x / size;
      const v = y / size;
      const hash = Math.imul(1 + x + y * size, 0x9e3779b1);
      const grain = ((hash ^ (hash >>> 16)) & 255) / 255 - 0.5;
      const glaze =
        3 * Math.sin(tau * (2 * u + v)) +
        2 * Math.cos(tau * (u - 3 * v));
      const value = Math.round(248 + glaze + 4 * grain);
      const i = 4 * (x + y * size);
      pixels[i] = pixels[i + 1] = pixels[i + 2] = value;
      pixels[i + 3] = 255;
    }
  }

  const texture = new THREE.DataTexture(pixels, size, size, THREE.RGBAFormat);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
  texture.magFilter = THREE.LinearFilter;
  texture.minFilter = THREE.LinearMipmapLinearFilter;
  texture.generateMipmaps = true;
  texture.needsUpdate = true;
  return texture;
}

function roundedRect(width, height) {
  const x = width / 2;
  const y = height / 2;
  const r = Math.min(width, height) * 0.14;
  const shape = new THREE.Shape();

  shape.moveTo(-x + r, -y);
  shape.lineTo(x - r, -y);
  shape.quadraticCurveTo(x, -y, x, -y + r);
  shape.lineTo(x, y - r);
  shape.quadraticCurveTo(x, y, x - r, y);
  shape.lineTo(-x + r, y);
  shape.quadraticCurveTo(-x, y, -x, y - r);
  shape.lineTo(-x, -y + r);
  shape.quadraticCurveTo(-x, -y, -x + r, -y);
  shape.closePath();
  return shape;
}

function polygon(points) {
  const shape = new THREE.Shape();
  shape.moveTo(...points[0]);
  for (let i = 1; i < points.length; i++) shape.lineTo(...points[i]);
  shape.closePath();
  return shape;
}

function extrude(shape, depth, bevel) {
  return new THREE.ExtrudeGeometry(shape, {
    depth,
    steps: 1,
    curveSegments: 5,
    bevelEnabled: true,
    bevelSize: bevel,
    bevelThickness: bevel,
    bevelSegments: 2,
  });
}

function addMesh(parent, name, geometry, material, x, y, z) {
  const mesh = new THREE.Mesh(geometry, material);
  mesh.name = name;
  mesh.position.set(x, y, z);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  parent.add(mesh);
  return mesh;
}

function slab(parent, name, material, width, height, depth, x, y, z) {
  const bevel = Math.min(width, height, depth) * 0.17;
  const geometry = extrude(
    roundedRect(width, height),
    depth - 2 * bevel,
    bevel,
  );

  // Auch mit Fase gelten die angegebenen Außenmaße.
  geometry.computeBoundingBox();
  const size = geometry.boundingBox.getSize(new THREE.Vector3());
  geometry.center();
  geometry.scale(width / size.x, height / size.y, depth / size.z);
  return addMesh(parent, name, geometry, material, x, y, z);
}

function insetPolygon(points, factor) {
  let cx = 0;
  let cy = 0;
  for (const [x, y] of points) {
    cx += x;
    cy += y;
  }
  cx /= points.length;
  cy /= points.length;
  return points.map(([x, y]) => [
    cx + (x - cx) * factor,
    cy + (y - cy) * factor,
  ]);
}

function createRouteStele(variant = 'a') {
  const kind = variant === 'b' ? 'b' : 'a';
  const stele = new THREE.Group();
  stele.name = `L06_Wolkenarchiv_Wegstele_${kind}`;
  stele.userData.variant = kind;
  stele.userData.destination = kind === 'a' ? 'Galerie' : 'Prismensaal';

  const glaze = ceramicTexture();
  const ceramic = (color, roughness = 0.34) =>
    new THREE.MeshStandardMaterial({ color, map: glaze, roughness });
  const porcelain = ceramic(0xf5f0ea);
  const lilac = ceramic(0xc2addf);
  const signField = ceramic(0x876da8);
  const iris = new THREE.MeshStandardMaterial({
    color: 0x37234f,
    roughness: 0.57,
  });
  const brass = new THREE.MeshStandardMaterial({
    color: 0xdfb264,
    metalness: 0.58,
    roughness: 0.33,
  });
  const enamelLight = ceramic(0xe0cff3, 0.24);
  const enamelDark = ceramic(0x593977, 0.27);

  slab(stele, 'Porzellansockel', porcelain, 1.000, 0.140, 0.450, 0, 0.070, 0);
  slab(stele, 'Sockelfuge', iris,            0.932, 0.022, 0.397, 0, 0.151, 0);
  slab(stele, 'Porzellanschaft', porcelain,  0.900, 1.698, 0.354, 0, 1.011, 0);
  slab(stele, 'Kopffuge', iris,              0.920, 0.024, 0.375, 0, 1.872, 0);
  slab(stele, 'Fliederkrone', lilac,         0.965, 0.116, 0.416, 0, 1.942, 0);

  for (const side of [1, -1]) {
    const face = new THREE.Group();
    face.name = side === 1 ? 'Vorderseite' : 'Rückseite';
    face.position.z = side * 0.177;
    if (side === -1) face.rotation.y = Math.PI;
    stele.add(face);

    slab(face, 'Relieffuge', iris,        0.724, 0.750, 0.022, 0, 1.340, 0.007);
    slab(face, 'Relieftafel', signField,  0.675, 0.701, 0.012, 0, 1.340, 0.019);
    slab(face, 'Unterfeldfuge', iris,     0.676, 0.572, 0.010, 0, 0.525, 0.001);
    slab(face, 'Fliederfüllung', lilac,   0.650, 0.546, 0.010, 0, 0.525, 0.006);
    slab(face, 'Messingstrich', brass,    0.230, 0.014, 0.009, 0, 0.873, 0.004);

    if (kind === 'a') {
      const stairs = [
        [-0.249, -0.168], [0.249, -0.168], [0.249, 0.180],
        [ 0.083,  0.180], [0.083,  0.064], [-0.083, 0.064],
        [-0.083, -0.052], [-0.249, -0.052],
      ];
      addMesh(
        face, 'Treppenrelief',
        extrude(polygon(stairs), 0.019, 0.0025),
        brass, 0, 1.340, 0.024,
      );
    } else {
      const a = [-0.248, -0.190];
      const b = [-0.082,  0.160];
      const c = [ 0.096, -0.190];
      const bBack = [0.073,  0.238];
      const cBack = [0.251, -0.112];

      addMesh(
        face, 'Prisma-Messingfassung',
        extrude(polygon([a, b, bBack, cBack, c]), 0.018, 0.0025),
        brass, 0, 1.340, 0.024,
      );

      for (const [name, points, material] of [
        ['Prisma-Stirnfläche', [a, b, c], enamelLight],
        ['Prisma-Seitenfläche', [b, bBack, cBack, c], enamelDark],
      ]) {
        addMesh(
          face, name,
          extrude(polygon(insetPolygon(points, 0.90)), 0.002, 0.0006),
          material, 0, 1.340, 0.0418,
        );
      }
    }
  }

  return stele;
}
window.WOLKENARCHIV_ASSETS.wegstele = createRouteStele;
})();

// ---- wetterfahne.js (createWeatherVane) ----
(function () {
'use strict';
const THREE = window.THREE;
function createWeatherVane(variant = 'a') {
  const kind = variant === 'b' ? 'b' : 'a';
  const g = new THREE.Group();
  g.name = `Wolkenarchiv_Wetterfahne_${kind}`;

  const iris = new THREE.MeshStandardMaterial({ color: 0x3a2863, roughness: 0.55, metalness: 0.25 });
  iris.name = 'Wetterfahne_Iris';
  const porcelain = new THREE.MeshStandardMaterial({ color: 0xf4f0f8, roughness: 0.36 });
  porcelain.name = 'Wetterfahne_Porzellan';
  const lilac = new THREE.MeshStandardMaterial({ color: 0xc5b1dc, roughness: 0.45 });
  lilac.name = 'Wetterfahne_Flieder';
  const brass = new THREE.MeshStandardMaterial({ color: 0xdfb264, roughness: 0.34, metalness: 0.62 });
  brass.name = 'Wetterfahne_Messing';

  function add(name, geo, mat, x, y, z, parent) {
    const mesh = new THREE.Mesh(geo, mat);
    mesh.name = name;
    mesh.position.set(x, y, z);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    (parent || g).add(mesh);
    return mesh;
  }

  // Fuß, Schaft und Messingzwingen.
  add('Irisfuss', new THREE.CylinderGeometry(0.20, 0.28, 0.22, 8), iris, 0, 0.11, 0);
  add('Fusskranz', new THREE.CylinderGeometry(0.25, 0.25, 0.05, 8), brass, 0, 0.235, 0);
  add('Schaft', new THREE.CylinderGeometry(0.052, 0.075, 3.15, 10), porcelain, 0, 1.82, 0);
  for (const y of [0.62, 2.18]) {
    add('Zwinge_' + y, new THREE.CylinderGeometry(0.095, 0.095, 0.07, 10), brass, 0, y, 0);
  }
  add('Kragen', new THREE.CylinderGeometry(0.12, 0.08, 0.12, 10), lilac, 0, 3.44, 0);

  // Windrose: zwei gekreuzte Arme mit Porzellan-Endplättchen.
  for (let i = 0; i < 2; i++) {
    const arm = add('Windrose_Arm_' + i, new THREE.BoxGeometry(1.26, 0.045, 0.045), brass, 0, 2.62, 0);
    arm.rotation.y = i * Math.PI / 2;
    for (const s of [-1, 1]) {
      const tip = add('Windrose_Platte_' + i + '_' + s, new THREE.BoxGeometry(0.015, 0.17, 0.17), lilac,
        s * 0.555, 0, 0, arm);
      tip.castShadow = false;
      add('Windrose_Kappe_' + i + '_' + s, new THREE.SphereGeometry(0.035, 6, 5), brass, s * 0.655, 0, 0, arm);
    }
  }

  // Anemometer: drei Arme mit Messingbechern (dreht in update()).
  const cups = new THREE.Group();
  cups.name = 'Anemometer';
  cups.position.y = 3.06;
  g.add(cups);
  add('Anemometer_Nabe', new THREE.CylinderGeometry(0.075, 0.075, 0.11, 10), brass, 0, 0, 0, cups);
  for (let i = 0; i < 3; i++) {
    const a = i * Math.PI * 2 / 3;
    const arm = add('Anemometer_Arm_' + i, new THREE.BoxGeometry(0.42, 0.028, 0.028), brass, 0, 0, 0, cups);
    arm.position.set(Math.cos(a) * 0.21, 0, Math.sin(a) * 0.21);
    arm.rotation.y = -a;
    const cup = add('Anemometer_Becher_' + i, new THREE.SphereGeometry(0.085, 8, 6), lilac, 0, 0, 0, cups);
    cup.scale.set(1, 1, 0.62);
    cup.position.set(Math.cos(a) * 0.42, 0, Math.sin(a) * 0.42);
    cup.rotation.y = -a;
  }

  // Pfeilfahne (dreht in update()).
  const vane = new THREE.Group();
  vane.name = 'Fahne';
  vane.position.y = 3.88;
  vane.rotation.y = kind === 'a' ? 0.5 : -0.7;
  g.add(vane);
  add('Fahnenstange', new THREE.BoxGeometry(1.34, 0.038, 0.032), brass, 0, 0, 0, vane);
  const head = add('Pfeilspitze', new THREE.ConeGeometry(0.115, 0.28, 4), brass, 0.72, 0, 0, vane);
  head.rotation.z = -Math.PI / 2;
  head.rotation.x = Math.PI / 4;
  add('Fahnenschwanz', new THREE.BoxGeometry(0.36, 0.24, 0.022), iris, -0.5, 0.05, 0, vane);
  add('Fahnenkiel', new THREE.BoxGeometry(0.52, 0.03, 0.034), brass, -0.56, -0.085, 0, vane);
  if (kind === 'a') {
    // Sonnenscheibe mit acht kurzen Strahlen.
    add('Sonnenscheibe', new THREE.TorusGeometry(0.13, 0.028, 6, 16), brass, -0.17, 0.07, 0, vane);
    for (let i = 0; i < 4; i++) {
      const ray = add('Sonnenstrahl_' + i, new THREE.BoxGeometry(0.10, 0.022, 0.016), brass, -0.17, 0.07, 0, vane);
      ray.rotation.z = i * Math.PI / 4;
      ray.translateX(0.19);
    }
    add('Sonnenkern', new THREE.SphereGeometry(0.05, 8, 6), lilac, -0.17, 0.07, 0, vane);
  } else {
    // Kometenschweif: drei kürzer werdende Fliederstäbe hinter dem Pfeil.
    for (let i = 0; i < 3; i++) {
      const tail = add('Kometenschweif_' + i, new THREE.BoxGeometry(0.34 - i * 0.08, 0.05, 0.02),
        i % 2 ? lilac : brass, -0.20 - i * 0.30, 0.03 - i * 0.035, 0, vane);
      tail.rotation.z = -0.12;
    }
    add('Kometenkern', new THREE.OctahedronGeometry(0.10), lilac, -0.17, 0.07, 0, vane);
  }
  add('Fahnenkugel', new THREE.SphereGeometry(0.065, 8, 6), brass, 0, 0.03, 0, vane);

  // Krone.
  add('Krone_Kugel', new THREE.SphereGeometry(0.07, 8, 6), brass, 0, 4.06, 0);
  add('Krone_Spitze', new THREE.ConeGeometry(0.045, 0.32, 8), porcelain, 0, 4.26, 0);

  const baseVane = vane.rotation.y;
  g.userData.update = (t) => {
    cups.rotation.y = t * 1.9;
    vane.rotation.y = baseVane + 0.22 * Math.sin(t * 0.45) + 0.08 * Math.sin(t * 1.1);
  };
  return g;
}
window.WOLKENARCHIV_ASSETS.wetterfahne = createWeatherVane;
})();

// ---- archivbanner.js (createArchiveBanner) ----
(function () {
'use strict';
const THREE = window.THREE;
function rng(seed) {
  let s = seed >>> 0;
  return () => {
    s = (Math.imul(s, 1664525) + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

function makeBannerTexture(kind) {
  const W = 64, H = 192;
  const data = new Uint8Array(W * H * 4);
  const rand = rng(kind === 'a' ? 9137 : 4421);
  const deep = [58, 40, 99];      // Irisviolett
  const mid = [108, 82, 160];     // Iris hell
  const pale = [224, 207, 243];   // Fliederlicht
  const lilac = [185, 166, 221];  // Flieder
  const brass = [205, 164, 92];
  const ink = kind === 'a' ? pale : deep;
  const ground = kind === 'a' ? deep : lilac;
  const ground2 = kind === 'a' ? [48, 32, 86] : [166, 146, 206];

  function emblem(u, v) {
    if (kind === 'a') {
      // Wolke aus drei Kreisen über einem Balken.
      const d1 = Math.hypot(u - 0.40, v - 0.585) - 0.085;
      const d2 = Math.hypot(u - 0.54, v - 0.63) - 0.105;
      const d3 = Math.hypot(u - 0.66, v - 0.58) - 0.078;
      const bar = Math.max(Math.abs(u - 0.52) - 0.25, Math.abs(v - 0.535) - 0.035);
      return Math.min(d1, d2, d3, bar) < 0;
    }
    // Prisma: Dreieck mit Mittelgrat und Lichtstrahl.
    if (Math.abs(v - 0.47) < 0.012 && u > 0.5 && u < 0.74) return true;
    if (Math.abs(v - 0.60) < 0.012 && u > 0.5 && u < 0.68) return true;
    const half = (0.74 - v) * 0.72;           // halbe Breite wächst nach unten
    if (v < 0.44 || v > 0.76) return false;
    const dx = Math.abs(u - 0.5);
    if (dx > half) {
      return v < 0.62 && dx < half + 0.02 && dx > half - 0.012; // Rand
    }
    return dx < 0.014;                         // Mittelgrat
  }

  for (let y = 0; y < H; y++) {
    for (let x = 0; x < W; x++) {
      const u = (x + 0.5) / W;
      const v = (y + 0.5) / H;
      let c = ground;
      // Webstreifen
      if ((x + Math.floor(v * 14)) % 9 === 0) c = ground2;
      // Rand einfassung
      const edge = Math.min(u, 1 - u);
      if (v > 0.08 && v < 0.97) {
        if (edge < 0.045) c = ink;
        else if (edge < 0.075) c = mid;
      }
      // Stangenköcher oben (Messing) und Saum
      if (v > 0.945) c = brass;
      else if (v > 0.915) c = mid;
      // Zierbänder
      if (v > 0.24 && v < 0.262) c = ink;
      if (v > 0.275 && v < 0.288) c = mid;
      if (v > 0.862 && v < 0.876) c = ink;
      // Emblemfeld
      const ex = Math.abs(u - 0.5), ey = v - 0.565;
      if (ex < 0.27 && Math.abs(ey) < 0.235) {
        if (ex > 0.245 || Math.abs(ey) > 0.212) c = mid;
        else c = ground2;
        if (emblem(u, v)) c = ink;
      }
      // Fransen unten
      if (v < 0.075) c = (Math.floor(u * 12) % 2 === 0) ? brass : (kind === 'a' ? deep : mid);
      // feine Webkörnung
      const n = (rand() - 0.5) * 10;
      const i = (y * W + x) * 4;
      data[i] = Math.max(0, Math.min(255, Math.round(c[0] + n)));
      data[i + 1] = Math.max(0, Math.min(255, Math.round(c[1] + n)));
      data[i + 2] = Math.max(0, Math.min(255, Math.round(c[2] + n)));
      data[i + 3] = 255;
    }
  }
  const tex = new THREE.DataTexture(data, W, H, THREE.RGBAFormat);
  tex.name = 'Archivbanner_Tuch_' + kind;
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.magFilter = THREE.LinearFilter;
  tex.minFilter = THREE.LinearMipmapLinearFilter;
  tex.generateMipmaps = true;
  tex.needsUpdate = true;
  return tex;
}

// Tuch als Fläche mit Schwalbenschwanz-Zuschnitt; UVs auf 0…1 normiert.
function clothGeometry(width, height, notch) {
  const w = width / 2;
  const shape = new THREE.Shape();
  shape.moveTo(-w, height);
  shape.lineTo(w, height);
  shape.lineTo(w, 0);
  shape.lineTo(0, notch);
  shape.lineTo(-w, 0);
  shape.closePath();
  const geo = new THREE.ShapeGeometry(shape);
  const pos = geo.attributes.position;
  const uv = new Float32Array(pos.count * 2);
  for (let i = 0; i < pos.count; i++) {
    uv[i * 2] = (pos.getX(i) + w) / width;
    uv[i * 2 + 1] = pos.getY(i) / height;
  }
  geo.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  geo.computeVertexNormals();
  return geo;
}

function createArchiveBanner(variant = 'a') {
  const kind = variant === 'b' ? 'b' : 'a';
  const g = new THREE.Group();
  g.name = `Wolkenarchiv_Archivbanner_${kind}`;

  const iris = new THREE.MeshStandardMaterial({ color: 0x3a2863, roughness: 0.55, metalness: 0.3 });
  iris.name = 'Archivbanner_Iris';
  const porcelain = new THREE.MeshStandardMaterial({ color: 0xf4f0f8, roughness: 0.38 });
  porcelain.name = 'Archivbanner_Porzellan';
  const brass = new THREE.MeshStandardMaterial({ color: 0xdfb264, roughness: 0.34, metalness: 0.62 });
  brass.name = 'Archivbanner_Messing';
  const clothMat = new THREE.MeshStandardMaterial({
    map: makeBannerTexture(kind), roughness: 0.82, side: THREE.DoubleSide,
  });
  clothMat.name = 'Archivbanner_Tuch';

  function add(name, geo, mat, x, y, z, parent) {
    const mesh = new THREE.Mesh(geo, mat);
    mesh.name = name;
    mesh.position.set(x, y, z);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    (parent || g).add(mesh);
    return mesh;
  }

  const H = 4.95;
  // Porzellanfuß mit Irisfassung.
  add('Fuss', new THREE.CylinderGeometry(0.24, 0.31, 0.26, 8), porcelain, 0, 0.13, 0);
  add('Fusskappe', new THREE.CylinderGeometry(0.27, 0.27, 0.06, 8), iris, 0, 0.30, 0);
  add('Fussring', new THREE.CylinderGeometry(0.13, 0.20, 0.16, 8), iris, 0, 0.40, 0);
  // Stange.
  add('Stange', new THREE.CylinderGeometry(0.045, 0.06, H - 0.48, 10), iris, 0, 0.48 + (H - 0.48) / 2, 0);
  add('Zwinge_unten', new THREE.CylinderGeometry(0.085, 0.085, 0.07, 10), brass, 0, 1.2, 0);
  add('Zwinge_oben', new THREE.CylinderGeometry(0.08, 0.08, 0.07, 10), brass, 0, H - 0.55, 0);
  add('Spitze_Kugel', new THREE.SphereGeometry(0.085, 10, 8), brass, 0, H - 0.06, 0);
  add('Spitze_Kegel', new THREE.ConeGeometry(0.055, 0.26, 8), porcelain, 0, H + 0.10, 0);
  add('Spitze_Halter', new THREE.BoxGeometry(0.03, 0.30, 0.03), brass, 0, H + 0.34, 0);
  add('Spitze_Prisma', new THREE.OctahedronGeometry(0.10), kind === 'a' ? porcelain : brass, 0, H + 0.36, 0).scale.set(0.8, 1.5, 0.8);

  // Querstange und Tuch (schwingt in update()).
  const rodY = H - 0.72;
  add('Querstange', new THREE.CylinderGeometry(0.032, 0.032, 1.2, 8), brass, 0, rodY, 0).rotation.z = Math.PI / 2;
  for (const s of [-1, 1]) add('Querstange_Kugel_' + s, new THREE.SphereGeometry(0.055, 8, 6), brass, s * 0.60, rodY, 0);

  const cloth = new THREE.Group();
  cloth.name = 'Tuch';
  cloth.position.set(0, rodY - 0.02, 0);
  g.add(cloth);
  const panel = add('Tuchflaeche', clothGeometry(0.92, 2.55, 0.34), clothMat, 0, -2.55, 0.045, cloth);
  panel.castShadow = true;
  // Schmale Seitenbänder aus Porzellan als Beschwerung.
  for (const s of [-1, 1]) add('Tuchband_' + s, new THREE.BoxGeometry(0.035, 2.32, 0.03), porcelain, s * 0.455, -1.16, 0.045, cloth);

  g.userData.update = (t) => {
    cloth.rotation.x = -0.05 + 0.055 * Math.sin(t * 0.9 + (kind === 'a' ? 0 : 1.3));
    cloth.rotation.z = 0.025 * Math.sin(t * 0.6 + (kind === 'a' ? 0.8 : 0));
  };
  return g;
}
window.WOLKENARCHIV_ASSETS.archivbanner = createArchiveBanner;
})();

// ---- wolkenbecken.js (createCloudBasin) ----
(function () {
'use strict';
const THREE = window.THREE;
function rng(seed) {
  let s = seed >>> 0;
  return () => {
    s = (Math.imul(s, 1664525) + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

function makeWaterTexture(kind) {
  const N = 128;
  const data = new Uint8Array(N * N * 4);
  const rand = rng(kind === 'a' ? 77 : 131);
  for (let y = 0; y < N; y++) {
    for (let x = 0; x < N; x++) {
      const u = x / N - 0.5, v = y / N - 0.5;
      const r = Math.hypot(u, v) * 2;
      const ring = 0.5 + 0.5 * Math.sin(r * 42 - 1.2) * Math.exp(-r * 1.6);
      const n = (rand() - 0.5) * 0.08;
      const t = Math.max(0, Math.min(1, 0.62 + 0.26 * ring + n));
      const i = (y * N + x) * 4;
      data[i] = Math.round(150 + 70 * t);
      data[i + 1] = Math.round(132 + 74 * t);
      data[i + 2] = Math.round(214 + 34 * t);
      data[i + 3] = 255;
    }
  }
  const tex = new THREE.DataTexture(data, N, N, THREE.RGBAFormat);
  tex.name = 'Wolkenbecken_Wasser_' + kind;
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.magFilter = THREE.LinearFilter;
  tex.minFilter = THREE.LinearMipmapLinearFilter;
  tex.generateMipmaps = true;
  tex.needsUpdate = true;
  return tex;
}

function createCloudBasin(variant = 'a') {
  const kind = variant === 'b' ? 'b' : 'a';
  const g = new THREE.Group();
  g.name = `Wolkenarchiv_Wolkenbecken_${kind}`;

  const iris = new THREE.MeshStandardMaterial({ color: 0x3a2863, roughness: 0.55, metalness: 0.22 });
  iris.name = 'Wolkenbecken_Iris';
  const porcelain = new THREE.MeshStandardMaterial({ color: 0xf4f0f8, roughness: 0.32 });
  porcelain.name = 'Wolkenbecken_Porzellan';
  const lilac = new THREE.MeshStandardMaterial({ color: 0xc5b1dc, roughness: 0.42 });
  lilac.name = 'Wolkenbecken_Flieder';
  const brass = new THREE.MeshStandardMaterial({ color: 0xdfb264, roughness: 0.33, metalness: 0.66 });
  brass.name = 'Wolkenbecken_Messing';
  const waterMat = new THREE.MeshStandardMaterial({
    map: makeWaterTexture(kind), color: 0xd8ccff,
    roughness: 0.12, metalness: 0.25, emissive: 0x5b48ad, emissiveIntensity: 0.35,
  });
  waterMat.name = 'Wolkenbecken_Wasser';

  function add(name, geo, mat, x, y, z, parent) {
    const mesh = new THREE.Mesh(geo, mat);
    mesh.name = name;
    mesh.position.set(x, y, z);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    (parent || g).add(mesh);
    return mesh;
  }

  const sides = kind === 'a' ? 8 : 8;
  // Irispodest, Fliederband, Porzellanabsatz.
  add('Podest', new THREE.CylinderGeometry(0.98, 1.06, 0.30, sides), iris, 0, 0.15, 0);
  add('Podestband', new THREE.CylinderGeometry(1.01, 1.01, 0.055, sides), lilac, 0, 0.32, 0);
  add('Podestfuss', new THREE.CylinderGeometry(1.08, 1.12, 0.05, sides), brass, 0, 0.025, 0);

  // Beckenschale als Rotationskörper (außen Porzellan, innen bis zum Wasser).
  const seg = kind === 'a' ? 28 : 8;
  const profile = [
    [0.00, 0.34], [0.56, 0.34], [0.90, 0.55], [1.07, 0.80], [1.12, 0.97],
    [1.12, 1.07], [1.05, 1.10], [0.98, 1.02], [0.86, 0.80], [0.60, 0.63], [0.00, 0.62],
  ].map(([r, y]) => new THREE.Vector2(r, y));
  add('Beckenschale', new THREE.LatheGeometry(profile, seg), porcelain, 0, 0, 0);
  // Messingrand.
  add('Beckenrand', new THREE.TorusGeometry(1.055, 0.055, 8, seg), brass, 0, 1.085, 0).rotation.x = Math.PI / 2;
  // Wasserspiegel.
  const water = add('Wasserspiegel', new THREE.CircleGeometry(0.955, seg), waterMat, 0, 1.012, 0);
  water.rotation.x = -Math.PI / 2;
  water.castShadow = false;

  if (kind === 'a') {
    // Dreistufige Wolkenfontäne: drei übereinander schwebende Porzellanschalen.
    add('Fontaenenfuss', new THREE.CylinderGeometry(0.16, 0.24, 0.22, 12), iris, 0, 1.10, 0);
    add('Fontaenenstiel', new THREE.CylinderGeometry(0.065, 0.095, 0.78, 12), porcelain, 0, 1.55, 0);
    const tiers = [[1.42, 0.36, porcelain], [1.66, 0.28, lilac], [1.88, 0.20, porcelain]];
    for (let i = 0; i < tiers.length; i++) {
      const [y, r, mat] = tiers[i];
      const disc = add('Wolkenschale_' + i, new THREE.CylinderGeometry(r, r * 0.42, 0.085, 18), mat, 0, y, 0);
      disc.castShadow = true;
      add('Wolkenschale_Rand_' + i, new THREE.TorusGeometry(r, 0.018, 6, 20), brass, 0, y + 0.04, 0).rotation.x = Math.PI / 2;
    }
    add('Tropfen', new THREE.SphereGeometry(0.085, 10, 8), brass, 0, 2.06, 0).scale.set(1, 1.35, 1);
    add('Tropfenspitze', new THREE.ConeGeometry(0.06, 0.2, 10), brass, 0, 2.22, 0);
  } else {
    // Achteckbecken: hohe Porzellansäule mit Fliederringen, vier Messingspeier.
    add('Saeulenfuss', new THREE.CylinderGeometry(0.24, 0.32, 0.2, 8), iris, 0, 1.10, 0);
    add('Saeule', new THREE.CylinderGeometry(0.12, 0.18, 1.35, 8), porcelain, 0, 1.85, 0);
    for (const y of [1.42, 1.78, 2.14]) {
      add('Saeulenring_' + y, new THREE.CylinderGeometry(0.215 - (y - 1.42) * 0.09, 0.215 - (y - 1.42) * 0.09, 0.07, 8), lilac, 0, y, 0);
    }
    add('Saeulenkrone', new THREE.CylinderGeometry(0.24, 0.16, 0.14, 8), iris, 0, 2.58, 0);
    add('Saeulenkugel', new THREE.SphereGeometry(0.12, 12, 8), porcelain, 0, 2.78, 0);
    add('Saeulenkegel', new THREE.ConeGeometry(0.07, 0.3, 8), brass, 0, 2.98, 0);
    for (let i = 0; i < 4; i++) {
      const a = i * Math.PI / 2 + Math.PI / 4;
      const spout = add('Speier_' + i, new THREE.BoxGeometry(0.34, 0.07, 0.09), brass, Math.cos(a) * 0.32, 2.34, Math.sin(a) * 0.32);
      spout.rotation.y = -a;
      const lip = add('Speierlippe_' + i, new THREE.CylinderGeometry(0.035, 0.05, 0.25, 8), brass, Math.cos(a) * 0.50, 2.22, Math.sin(a) * 0.50);
      lip.rotation.z = 0.55 * Math.cos(a);
      lip.rotation.x = 0.55 * Math.sin(a);
    }
  }

  return g;
}
window.WOLKENARCHIV_ASSETS.wolkenbecken = createCloudBasin;
})();

// ---- messsaeule.js (createGaugeColumn) ----
(function () {
'use strict';
const THREE = window.THREE;
function createGaugeColumn(variant = 'a') {
  const kind = variant === 'b' ? 'b' : 'a';
  const g = new THREE.Group();
  g.name = `Wolkenarchiv_Messsaeule_${kind}`;

  const iris = new THREE.MeshStandardMaterial({ color: 0x3a2863, roughness: 0.55, metalness: 0.2 });
  iris.name = 'Messsaeule_Iris';
  const porcelain = new THREE.MeshStandardMaterial({ color: 0xf4f0f8, roughness: 0.36 });
  porcelain.name = 'Messsaeule_Porzellan';
  const lilac = new THREE.MeshStandardMaterial({ color: 0xc5b1dc, roughness: 0.45 });
  lilac.name = 'Messsaeule_Flieder';
  const brass = new THREE.MeshStandardMaterial({ color: 0xdfb264, roughness: 0.34, metalness: 0.62 });
  brass.name = 'Messsaeule_Messing';
  const tube = new THREE.MeshStandardMaterial({
    color: 0xd9c6ff, emissive: 0x9b7cf0, emissiveIntensity: 0.75, roughness: 0.22, metalness: 0.1,
  });
  tube.name = 'Messsaeule_Roehre';

  function add(name, geo, mat, x, y, z, parent) {
    const mesh = new THREE.Mesh(geo, mat);
    mesh.name = name;
    mesh.position.set(x, y, z);
    mesh.castShadow = mat !== tube;
    mesh.receiveShadow = mat !== tube;
    (parent || g).add(mesh);
    return mesh;
  }

  // Sockel.
  add('Sockel', new THREE.BoxGeometry(0.58, 0.20, 0.58), porcelain, 0, 0.10, 0);
  add('Sockelfuge', new THREE.BoxGeometry(0.50, 0.045, 0.50), iris, 0, 0.222, 0);
  add('Sockelband', new THREE.BoxGeometry(0.62, 0.05, 0.62), lilac, 0, 0.06, 0);

  // Iriskern.
  add('Kern', new THREE.CylinderGeometry(0.17, 0.19, 1.55, 8), iris, 0, 1.02, 0);

  if (kind === 'a') {
    // Drei Ringpaare mit Messing-Teilkreis.
    for (let i = 0; i < 3; i++) {
      const y = 0.52 + i * 0.42;
      add('Porzellanring_' + i, new THREE.CylinderGeometry(0.27, 0.27, 0.20, 16), porcelain, 0, y, 0);
      add('Fliederband_' + i, new THREE.CylinderGeometry(0.276, 0.276, 0.05, 16), lilac, 0, y + 0.06, 0);
      add('Teilkreis_' + i, new THREE.TorusGeometry(0.278, 0.014, 5, 20), brass, 0, y - 0.055, 0).rotation.x = Math.PI / 2;
      const tick = add('Teilstrich_' + i, new THREE.BoxGeometry(0.03, 0.11, 0.03), brass, 0, y, 0.285);
      tick.castShadow = false;
    }
    // Messröhre vorn.
    add('Roehrenfassung_unten', new THREE.CylinderGeometry(0.075, 0.095, 0.14, 10), brass, 0, 1.42, 0.235);
    add('Roehrenfassung_oben', new THREE.CylinderGeometry(0.075, 0.075, 0.10, 10), brass, 0, 2.46, 0.235);
    add('Messroehre', new THREE.CylinderGeometry(0.045, 0.045, 0.98, 10), tube, 0, 1.94, 0.235);
  } else {
    // Fünf gestaffelte Ringe, nach oben schmaler.
    for (let i = 0; i < 5; i++) {
      const y = 0.42 + i * 0.31;
      const r = 0.31 - i * 0.022;
      add('Staffelring_' + i, new THREE.CylinderGeometry(r, r * 0.86, 0.16, 8), i % 2 ? lilac : porcelain, 0, y, 0);
      add('Staffelkreis_' + i, new THREE.TorusGeometry(r, 0.016, 5, 16), brass, 0, y + 0.085, 0).rotation.x = Math.PI / 2;
    }
    // Doppelröhre links und rechts am Kern.
    for (const sx of [-1, 1]) {
      add('Roehrenfassung_' + sx, new THREE.CylinderGeometry(0.06, 0.075, 0.12, 8), brass, sx * 0.235, 1.30, 0.10);
      add('Messroehre_' + sx, new THREE.CylinderGeometry(0.036, 0.036, 0.82 + (sx > 0 ? 0.16 : 0), 8), tube, sx * 0.235, 1.78 + (sx > 0 ? 0.08 : 0), 0.10).castShadow = false;
    }
  }

  // Krone: Messingkappe, Fliederkugel, Porzellanspitze (Gesamthöhe ≈ 3,1 m).
  const crownY = kind === 'a' ? 2.52 : 2.42;
  add('Krone_Kappe', new THREE.CylinderGeometry(0.21, 0.25, 0.14, 12), brass, 0, crownY, 0);
  add('Krone_Hals', new THREE.CylinderGeometry(0.12, 0.2, 0.14, 12), lilac, 0, crownY + 0.17, 0);
  add('Krone_Kugel', new THREE.SphereGeometry(0.105, 12, 8), lilac, 0, crownY + 0.32, 0);
  add('Krone_Spitze', new THREE.ConeGeometry(0.05, 0.24, 8), porcelain, 0, crownY + 0.48, 0);

  return g;
}
window.WOLKENARCHIV_ASSETS.messsaeule = createGaugeColumn;
})();

// ---- regenmesser.js (createRainGauge) ----
(function () {
'use strict';
const THREE = window.THREE;
function createRainGauge(variant = 'a') {
  const kind = variant === 'b' ? 'b' : 'a';
  const g = new THREE.Group();
  g.name = `Wolkenarchiv_Regenmesser_${kind}`;

  const iris = new THREE.MeshStandardMaterial({ color: 0x3a2863, roughness: 0.55, metalness: 0.22 });
  iris.name = 'Regenmesser_Iris';
  const porcelain = new THREE.MeshStandardMaterial({ color: 0xf4f0f8, roughness: 0.36 });
  porcelain.name = 'Regenmesser_Porzellan';
  const lilac = new THREE.MeshStandardMaterial({ color: 0xc5b1dc, roughness: 0.45 });
  lilac.name = 'Regenmesser_Flieder';
  const brass = new THREE.MeshStandardMaterial({ color: 0xdfb264, roughness: 0.33, metalness: 0.66 });
  brass.name = 'Regenmesser_Messing';
  const glass = new THREE.MeshStandardMaterial({
    color: 0xd9c6ff, emissive: 0x9b7cf0, emissiveIntensity: 0.6, roughness: 0.25,
  });
  glass.name = 'Regenmesser_Glas';

  function add(name, geo, mat, x, y, z, parent) {
    const mesh = new THREE.Mesh(geo, mat);
    mesh.name = name;
    mesh.position.set(x, y, z);
    mesh.castShadow = mat !== glass;
    mesh.receiveShadow = mat !== glass;
    (parent || g).add(mesh);
    return mesh;
  }

  const inner = new THREE.MeshStandardMaterial({ color: 0x483064, roughness: 0.5, side: THREE.DoubleSide });
  inner.name = 'Regenmesser_Trichterinneres';

  function funnel(name, x, y, z, r, parent) {
    add(name + '_Kegel', new THREE.CylinderGeometry(r, r * 0.32, r * 1.05, 12, 1, true), inner, x, y, z, parent);
    add(name + '_Rand', new THREE.TorusGeometry(r, r * 0.075, 6, 16), brass, x, y + r * 0.53, z, parent).rotation.x = Math.PI / 2;
    add(name + '_Hals', new THREE.CylinderGeometry(r * 0.34, r * 0.34, r * 0.25, 10), brass, x, y - r * 0.62, z, parent);
  }

  // Iristisch mit Messingfuß.
  add('Tischfuss', new THREE.CylinderGeometry(0.30, 0.36, 0.07, 8), brass, 0, 0.035, 0);
  add('Tisch', new THREE.CylinderGeometry(0.32, 0.28, 0.10, 8), iris, 0, 0.12, 0);
  add('Tischband', new THREE.CylinderGeometry(0.325, 0.325, 0.035, 8), lilac, 0, 0.17, 0);

  if (kind === 'a') {
    const defs = [
      ['Trichter_Nord', 0.00, 0.62, -0.12, 0.15],
      ['Trichter_Ost', 0.15, 0.84, 0.10, 0.125],
      ['Trichter_West', -0.16, 1.04, 0.06, 0.105],
    ];
    for (const [name, x, top, z, r] of defs) {
      add(name + '_Staender', new THREE.CylinderGeometry(0.035, 0.05, top - 0.17, 10), porcelain, x, 0.17 + (top - 0.17) / 2, z);
      funnel(name, x, top, z, r);
      // Messingring am Ständer.
      add(name + '_Ring', new THREE.CylinderGeometry(0.06, 0.06, 0.04, 10), brass, x, 0.17 + (top - 0.17) * 0.45, z);
    }
    // Schräge Fliederscheibe mit Messingrahmen.
    const dial = new THREE.Group();
    dial.name = 'Messscheibe';
    dial.position.set(-0.02, 0.72, 0.30);
    dial.rotation.x = -0.42;
    g.add(dial);
    add('Messscheibe_Feld', new THREE.CylinderGeometry(0.16, 0.16, 0.03, 16), lilac, 0, 0, 0, dial);
    add('Messscheibe_Rahmen', new THREE.TorusGeometry(0.16, 0.022, 6, 18), brass, 0, 0, 0, dial).rotation.x = Math.PI / 2;
    add('Messscheibe_Zeiger', new THREE.BoxGeometry(0.02, 0.025, 0.25), iris, 0, 0.02, 0.04, dial);
    add('Messscheibe_Achse', new THREE.SphereGeometry(0.035, 8, 6), brass, 0, 0.025, 0, dial);
    add('Scheibenhalter', new THREE.BoxGeometry(0.05, 0.32, 0.05), iris, 0, 0.42, 0.23);
  } else {
    // Großer Trichter auf Porzellanfass.
    add('Fass', new THREE.CylinderGeometry(0.17, 0.21, 0.56, 12), porcelain, -0.06, 0.17 + 0.28, -0.04);
    add('Fassband_unten', new THREE.CylinderGeometry(0.215, 0.215, 0.045, 12), lilac, -0.06, 0.24, -0.04);
    add('Fassband_oben', new THREE.CylinderGeometry(0.185, 0.185, 0.045, 12), lilac, -0.06, 0.68, -0.04);
    funnel('GrosserTrichter', -0.06, 0.97, -0.04, 0.245);
    // Drei Messgläser in Messinghalterung.
    add('Glasrahmen_Fuss', new THREE.BoxGeometry(0.36, 0.035, 0.14), brass, 0.02, 0.19, 0.24);
    add('Glasrahmen_Buegel', new THREE.BoxGeometry(0.36, 0.035, 0.05), brass, 0.02, 0.62, 0.28);
    add('Glasrahmen_Pfosten', new THREE.BoxGeometry(0.035, 0.46, 0.035), brass, 0.195, 0.40, 0.28);
    for (let i = 0; i < 3; i++) {
      const gx = -0.10 + i * 0.12;
      const h = 0.30 + (i % 2) * 0.12;
      add('Messglas_' + i, new THREE.CylinderGeometry(0.036, 0.036, h, 10), glass, gx, 0.21 + h / 2, 0.24).castShadow = false;
      add('Messglas_Kappe_' + i, new THREE.CylinderGeometry(0.042, 0.042, 0.03, 10), brass, gx, 0.21 + h + 0.015, 0.24);
    }
  }

  return g;
}
window.WOLKENARCHIV_ASSETS.regenmesser = createRainGauge;
})();

// ---- windrose.js (createWindRose) ----
(function () {
'use strict';
const THREE = window.THREE;
function makeRoseTexture(kind) {
  const N = 128;
  const data = new Uint8Array(N * N * 4);
  const porcelain = [242, 238, 249];
  const lilac = [190, 172, 226];
  const iris = [70, 50, 120];
  const deep = [48, 33, 86];
  const brass = [212, 172, 100];
  const PI = Math.PI;

  function angDist(a, b) {
    let d = Math.abs(a - b) % (2 * PI);
    return d > PI ? 2 * PI - d : d;
  }

  for (let y = 0; y < N; y++) {
    for (let x = 0; x < N; x++) {
      const dx = (x + 0.5) / N - 0.5;
      const dy = (y + 0.5) / N - 0.5;
      const rr = Math.hypot(dx, dy) * 2;        // 0 Mitte … 1 Rand
      const th = Math.atan2(dy, dx);
      let c = porcelain;
      if (rr > 0.955) c = iris;
      else if (rr > 0.90) c = brass;
      else if (rr > 0.855) c = lilac;
      else {
        // Teilkreis-Kerben.
        for (let k = 0; k < 24; k++) {
          const a = k * PI / 12;
          if (angDist(th, a) < 0.035 && rr > (k % 6 === 0 ? 0.70 : 0.78) && rr < 0.84) { c = iris; break; }
        }
        // Kompassrose: acht Spitzen, abwechselnd Iris (Haupt) und Flieder (diagonal).
        if (c === porcelain) {
          for (let i = 0; i < 8; i++) {
            const a = i * PI / 4 + (kind === 'b' ? PI / 8 : 0);
            const d = angDist(th, a);
            const half = PI / 8;
            if (d < half) {
              const reach = (i % 2 === 0 ? 0.82 : 0.60) * (1 - d / half);
              if (rr < reach) {
                const side = Math.sin(th - a - (kind === 'b' ? PI / 8 : 0)) > 0;
                if (i % 2 === 0) c = side ? iris : (kind === 'b' ? brass : lilac);
                else c = side ? lilac : deep;
                break;
              }
            }
          }
        }
        if (rr < (kind === 'b' ? 0.20 : 0.17)) c = brass;
        if (rr < 0.12) c = iris;
        if (kind === 'b' && rr < 0.12) {
          // Prismen-Glyphe im Zentrum.
          const tri = Math.abs(dx) * 1.9 + (dy + 0.05);
          if (dy > -0.05 && dy < 0.07 && Math.abs(dx) < (0.07 - dy) * 0.95 && tri > 0.02) c = porcelain;
        } else if (kind === 'a' && rr < 0.12) {
          if (Math.abs(dx) < 0.022 || Math.abs(dy) < 0.022) c = brass;
        }
      }
      const i = (y * N + x) * 4;
      data[i] = c[0]; data[i + 1] = c[1]; data[i + 2] = c[2]; data[i + 3] = 255;
    }
  }
  const tex = new THREE.DataTexture(data, N, N, THREE.RGBAFormat);
  tex.name = 'Windrose_Medaillon_' + kind;
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.magFilter = THREE.LinearFilter;
  tex.minFilter = THREE.LinearMipmapLinearFilter;
  tex.generateMipmaps = true;
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  return tex;
}

function createWindRose(variant = 'a') {
  const kind = variant === 'b' ? 'b' : 'a';
  const g = new THREE.Group();
  g.name = `Wolkenarchiv_Windrose_${kind}`;

  const side = new THREE.MeshStandardMaterial({ color: 0xdfb264, roughness: 0.36, metalness: 0.6 });
  side.name = 'Windrose_Rand';
  const top = new THREE.MeshStandardMaterial({ map: makeRoseTexture(kind), roughness: 0.34, metalness: 0.12 });
  top.name = 'Windrose_Feld';
  const bottom = new THREE.MeshStandardMaterial({ color: 0x3a2863, roughness: 0.7 });
  bottom.name = 'Windrose_Sockel';

  // Flaches achteckiges Medaillon, Oberfläche bei y = 0,022.
  const disc = new THREE.Mesh(new THREE.CylinderGeometry(0.95, 0.98, 0.022, 8), [side, top, bottom]);
  disc.name = 'Medaillon';
  disc.position.y = 0.011;
  disc.rotation.y = Math.PI / 8;
  disc.castShadow = false;
  disc.receiveShadow = true;
  g.add(disc);

  // Vier Messing-Nadeln an den Hauptachsen als kleine Reliefakzente.
  const pinMat = new THREE.MeshStandardMaterial({ color: 0xdfb264, roughness: 0.3, metalness: 0.7 });
  pinMat.name = 'Windrose_Nadel';
  for (let i = 0; i < 4; i++) {
    const a = i * Math.PI / 2;
    const pin = new THREE.Mesh(new THREE.ConeGeometry(0.055, 0.26, 4), pinMat);
    pin.name = 'Nadel_' + i;
    pin.position.set(Math.cos(a) * 0.62, 0.026, Math.sin(a) * 0.62);
    pin.rotation.y = -a;
    pin.rotation.z = -Math.PI / 2;
    pin.scale.set(0.5, 1, 1);
    pin.castShadow = false;
    pin.receiveShadow = false;
    g.add(pin);
  }

  return g;
}
window.WOLKENARCHIV_ASSETS.windrose = createWindRose;
})();

// ---- wolkenlaterne.js (createCloudLantern) ----
(function () {
'use strict';
const THREE = window.THREE;
function createCloudLantern(variant = 'a') {
  const kind = variant === 'b' ? 'b' : 'a';
  const g = new THREE.Group();
  g.name = `Wolkenarchiv_Wolkenlaterne_${kind}`;

  const iris = new THREE.MeshStandardMaterial({ color: 0x3a2863, roughness: 0.55, metalness: 0.3 });
  iris.name = 'Wolkenlaterne_Iris';
  const porcelain = new THREE.MeshStandardMaterial({ color: 0xf4f0f8, roughness: 0.38 });
  porcelain.name = 'Wolkenlaterne_Porzellan';
  const lilac = new THREE.MeshStandardMaterial({ color: 0xc5b1dc, roughness: 0.45 });
  lilac.name = 'Wolkenlaterne_Flieder';
  const brass = new THREE.MeshStandardMaterial({ color: 0xdfb264, roughness: 0.34, metalness: 0.64 });
  brass.name = 'Wolkenlaterne_Messing';
  // Warmes Milchglas (Lichtinsel) + kühler Fliederkristall.
  const glow = new THREE.MeshStandardMaterial({
    color: 0xfff0d6, emissive: 0xffd7a0, emissiveIntensity: 0.95, roughness: 0.28,
  });
  glow.name = 'Wolkenlaterne_Milchglas';
  const crystal = new THREE.MeshStandardMaterial({
    color: 0xd9c6ff, emissive: 0x8f6ff0, emissiveIntensity: 0.7, roughness: 0.2, metalness: 0.1,
  });
  crystal.name = 'Wolkenlaterne_Kristall';

  function add(name, geo, mat, x, y, z, parent) {
    const mesh = new THREE.Mesh(geo, mat);
    mesh.name = name;
    mesh.position.set(x, y, z);
    mesh.castShadow = mat !== glow && mat !== crystal;
    mesh.receiveShadow = mat !== glow && mat !== crystal;
    (parent || g).add(mesh);
    return mesh;
  }

  // Gemeinsamer Fuß und Schaft.
  add('Fuss', new THREE.CylinderGeometry(0.20, 0.27, 0.18, 8), iris, 0, 0.09, 0);
  add('Fusskranz', new THREE.CylinderGeometry(0.22, 0.22, 0.05, 8), brass, 0, 0.205, 0);
  add('Schaft', new THREE.CylinderGeometry(0.05, 0.068, 2.05, 10), porcelain, 0, 1.25, 0);
  add('Zwinge_unten', new THREE.CylinderGeometry(0.085, 0.085, 0.07, 10), brass, 0, 0.55, 0);
  add('Zwinge_mitte', new THREE.CylinderGeometry(0.08, 0.08, 0.06, 10), lilac, 0, 1.45, 0);

  if (kind === 'a') {
    // Quadratischer Laternenkopf.
    add('Laternenboden', new THREE.BoxGeometry(0.40, 0.06, 0.40), iris, 0, 2.30, 0);
    add('Laternenkragen', new THREE.CylinderGeometry(0.10, 0.17, 0.10, 8), lilac, 0, 2.38, 0);
    const glass = add('Laternenglas', new THREE.BoxGeometry(0.29, 0.40, 0.29), glow, 0, 2.60, 0);
    glass.castShadow = false;
    for (const sx of [-1, 1]) {
      for (const sz of [-1, 1]) {
        add('Laternenecke_' + sx + '_' + sz, new THREE.BoxGeometry(0.045, 0.42, 0.045), porcelain, sx * 0.155, 2.60, sz * 0.155);
      }
    }
    for (const [dx, dz, ry] of [[0, 0.158, 0], [0, -0.158, 0], [0.158, 0, Math.PI / 2], [-0.158, 0, Math.PI / 2]]) {
      add('Laternensprosse', new THREE.BoxGeometry(0.02, 0.42, 0.018), brass, dx, 2.60, dz).rotation.y = ry;
    }
    add('Laternendach', new THREE.ConeGeometry(0.34, 0.26, 4), iris, 0, 2.94, 0).rotation.y = Math.PI / 4;
    add('Dachknopf', new THREE.SphereGeometry(0.055, 8, 6), brass, 0, 3.10, 0);
    // Kristall-Anhänger unter dem Kopf.
    add('Anhaengerkette', new THREE.CylinderGeometry(0.012, 0.012, 0.16, 6), brass, 0, 2.19, 0);
    add('Anhaengerkristall', new THREE.OctahedronGeometry(0.085), crystal, 0, 2.05, 0).scale.set(0.85, 1.5, 0.85);
  } else {
    // Geschweifter Arm mit Messingkäfig und Fliederglaskugel.
    add('Arm_Schaft', new THREE.CylinderGeometry(0.05, 0.06, 2.30, 10), iris, 0, 1.36, 0);
    const armA = add('Arm_Bogen', new THREE.BoxGeometry(0.07, 0.55, 0.07), iris, 0.14, 2.62, 0);
    armA.rotation.z = -0.72;
    const armB = add('Arm_Ausleger', new THREE.BoxGeometry(0.52, 0.06, 0.06), iris, 0.40, 2.86, 0);
    armB.rotation.z = -0.08;
    const hx = 0.66, hy = 2.84;
    add('Kugel_Hals', new THREE.CylinderGeometry(0.03, 0.05, 0.14, 8), brass, hx, hy - 0.12, 0);
    add('Kugel_Haube', new THREE.ConeGeometry(0.24, 0.16, 12), brass, hx, hy + 0.05, 0);
    const globe = add('Kugel_Glas', new THREE.SphereGeometry(0.20, 16, 12), glow, hx, hy - 0.32, 0);
    globe.castShadow = false;
    add('Kugel_Ring_Aequator', new THREE.TorusGeometry(0.235, 0.022, 6, 22), brass, hx, hy - 0.32, 0).rotation.x = Math.PI / 2;
    add('Kugel_Ring_Meridian', new THREE.TorusGeometry(0.235, 0.022, 6, 22), brass, hx, hy - 0.32, 0);
    add('Kugel_Spitze', new THREE.ConeGeometry(0.05, 0.16, 8), brass, hx, hy - 0.58, 0).rotation.x = Math.PI;
    add('Kugel_Kristall', new THREE.OctahedronGeometry(0.075), crystal, hx, hy - 0.74, 0).scale.set(0.85, 1.5, 0.85);
  }

  // Sanftes Atmen des Milchglases.
  g.userData.pulse = [{ mat: glow, base: 0.95, amp: 0.12, speed: 1.3, phase: kind === 'a' ? 0 : 1.7 }];
  g.userData.update = (t) => {
    const p = g.userData.pulse[0];
    p.mat.emissiveIntensity = p.base + p.amp * Math.sin(t * p.speed + p.phase);
  };
  return g;
}
window.WOLKENARCHIV_ASSETS.wolkenlaterne = createCloudLantern;
})();

// ---- registerstapel.js (createRegisterStack) ----
(function () {
'use strict';
const THREE = window.THREE;
function createRegisterStack(variant = 'a') {
  const kind = variant === 'b' ? 'b' : 'a';
  const g = new THREE.Group();
  g.name = `Wolkenarchiv_Registerstapel_${kind}`;

  const iris = new THREE.MeshStandardMaterial({ color: 0x3a2863, roughness: 0.55, metalness: 0.25 });
  iris.name = 'Registerstapel_Iris';
  const porcelain = new THREE.MeshStandardMaterial({ color: 0xf4f0f8, roughness: 0.42 });
  porcelain.name = 'Registerstapel_Porzellan';
  const lilac = new THREE.MeshStandardMaterial({ color: 0xc5b1dc, roughness: 0.5 });
  lilac.name = 'Registerstapel_Flieder';
  const pale = new THREE.MeshStandardMaterial({ color: 0xe6daf4, roughness: 0.5 });
  pale.name = 'Registerstapel_Blassflieder';
  const brass = new THREE.MeshStandardMaterial({ color: 0xdfb264, roughness: 0.34, metalness: 0.62 });
  brass.name = 'Registerstapel_Messing';
  const ink = new THREE.MeshStandardMaterial({ color: 0x2c1d47, roughness: 0.7 });
  ink.name = 'Registerstapel_Ruecken';

  function add(name, geo, mat, x, y, z, parent) {
    const mesh = new THREE.Mesh(geo, mat);
    mesh.name = name;
    mesh.position.set(x, y, z);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    (parent || g).add(mesh);
    return mesh;
  }

  // Aktenband: Buchblock (Material) mit Rückenstreifen (Iris) und Messingschild.
  function folio(name, x, y, z, w, h, d, ry, mat, parent) {
    const grp = new THREE.Group();
    grp.name = name;
    grp.position.set(x, y, z);
    grp.rotation.y = ry || 0;
    (parent || g).add(grp);
    add(name + '_Block', new THREE.BoxGeometry(w, h, d), mat, 0, 0, 0, grp);
    add(name + '_Ruecken', new THREE.BoxGeometry(w + 0.01, h * 0.92, 0.03), iris, 0, 0, d / 2 + 0.012, grp);
    add(name + '_Schild', new THREE.BoxGeometry(w * 0.32, h * 0.4, 0.015), brass, 0, 0, d / 2 + 0.03, grp);
    add(name + '_Deckel', new THREE.BoxGeometry(w * 1.02, 0.02, d * 1.02), mat === porcelain ? lilac : porcelain, 0, h / 2 + 0.01, -0.012, grp);
    return grp;
  }

  function scroll(name, x, y, z, ry, rz, len, r, parent) {
    const s = add(name, new THREE.CylinderGeometry(r, r, len, 10), lilac, x, y, z, parent);
    s.rotation.set(0, ry || 0, Math.PI / 2 + (rz || 0));
    const cap = add(name + '_Band', new THREE.CylinderGeometry(r * 1.06, r * 1.06, 0.035, 10), iris, 0, 0, 0, s);
    cap.castShadow = false;
    const seal = add(name + '_Siegel', new THREE.CylinderGeometry(r * 1.09, r * 1.09, 0.06, 10), brass, 0, len * 0.28, 0, s);
    seal.castShadow = false;
    return s;
  }

  if (kind === 'a') {
    // Iriswagen: Plattform, vier Messingräder, Schiebegriff.
    add('Wagen_Platte', new THREE.BoxGeometry(1.16, 0.07, 0.74), iris, 0, 0.30, 0);
    add('Wagen_Kante', new THREE.BoxGeometry(1.20, 0.035, 0.78), brass, 0, 0.345, 0);
    for (const sx of [-1, 1]) {
      for (const sz of [-1, 1]) {
        const wheel = add('Rad_' + sx + '_' + sz, new THREE.CylinderGeometry(0.115, 0.115, 0.055, 12), brass, sx * 0.44, 0.115, sz * 0.32);
        wheel.rotation.x = Math.PI / 2;
        add('Radnabe_' + sx + '_' + sz, new THREE.CylinderGeometry(0.04, 0.04, 0.07, 8), iris, sx * 0.44, 0.115, sz * 0.32).rotation.x = Math.PI / 2;
      }
    }
    add('Wagen_Achse', new THREE.CylinderGeometry(0.028, 0.028, 0.72, 8), iris, 0, 0.115, 0).rotation.x = Math.PI / 2;
    const bar = add('Wagen_Griff', new THREE.BoxGeometry(1.12, 0.045, 0.045), brass, 0, 0.86, -0.39);
    bar.castShadow = true;
    for (const sx of [-1, 1]) add('Wagen_Griffstange_' + sx, new THREE.CylinderGeometry(0.025, 0.025, 0.52, 8), iris, sx * 0.52, 0.60, -0.39);
    // Stapel links (drei Bände), Stapel rechts (zwei Bände + Rollen).
    folio('Band_1', -0.28, 0.42, 0.02, 0.44, 0.105, 0.58, 0.06, porcelain);
    folio('Band_2', -0.28, 0.53, 0.0, 0.42, 0.095, 0.56, -0.08, lilac);
    folio('Band_3', -0.29, 0.635, 0.03, 0.40, 0.10, 0.54, 0.13, pale);
    folio('Band_4', 0.27, 0.42, -0.05, 0.42, 0.105, 0.54, -0.05, lilac);
    folio('Band_5', 0.28, 0.535, -0.03, 0.40, 0.11, 0.52, 0.10, porcelain);
    for (let i = 0; i < 3; i++) {
      scroll('Rolle_' + i, 0.25 + (i - 1) * 0.075, 0.68 + (i === 1 ? 0.065 : 0), 0.10, 0.12 * (i - 1), 0, 0.62, 0.048);
    }
    add('Wagen_Band', new THREE.BoxGeometry(0.03, 0.07, 0.60), brass, 0.29, 0.68, -0.02);
  } else {
    // Loser Bodenstapel: fünf Bände unregelmäßig, daneben Rollenkorb.
    folio('Band_1', 0.0, 0.055, 0.0, 0.46, 0.11, 0.60, 0.1, porcelain);
    folio('Band_2', 0.03, 0.165, -0.02, 0.44, 0.10, 0.58, -0.16, lilac);
    folio('Band_3', -0.04, 0.272, 0.03, 0.43, 0.11, 0.56, 0.34, pale);
    folio('Band_4', 0.02, 0.382, 0.0, 0.40, 0.10, 0.52, -0.24, porcelain);
    folio('Band_5', -0.01, 0.487, 0.02, 0.36, 0.095, 0.48, 0.55, lilac);
    add('Korb_Fuss', new THREE.CylinderGeometry(0.24, 0.22, 0.05, 12), iris, 0.52, 0.025, 0.08);
    const korb = add('Rollenkorb', new THREE.CylinderGeometry(0.25, 0.20, 0.42, 12, 1, true), new THREE.MeshStandardMaterial({
      color: 0xb9a4d8, roughness: 0.6, side: THREE.DoubleSide,
    }), 0.52, 0.26, 0.08);
    korb.name = 'Korb_Wand';
    add('Korb_Ring_unten', new THREE.TorusGeometry(0.21, 0.02, 6, 14), brass, 0.52, 0.07, 0.08).rotation.x = Math.PI / 2;
    add('Korb_Ring_oben', new THREE.TorusGeometry(0.25, 0.025, 6, 14), brass, 0.52, 0.47, 0.08).rotation.x = Math.PI / 2;
    const dirs = [[0.03, 0.05, 0.3], [-0.05, 0.08, -0.5], [0.0, -0.07, 1.1], [0.05, -0.03, -1.2], [-0.03, -0.05, 0.1]];
    for (let i = 0; i < dirs.length; i++) {
      scroll('Korbrolle_' + i, 0.52 + dirs[i][0], 0.66 + (i === 1 ? 0.08 : 0), 0.08 + dirs[i][1], 0.1 * i, dirs[i][2] * 0.14, 0.70, 0.048);
    }
  }

  return g;
}
window.WOLKENARCHIV_ASSETS.registerstapel = createRegisterStack;
})();

// ---- windspielbaum.js (createWindChimeTree) ----
(function () {
'use strict';
const THREE = window.THREE;
function createWindChimeTree(variant = 'a') {
  const kind = variant === 'b' ? 'b' : 'a';
  const g = new THREE.Group();
  g.name = `Wolkenarchiv_Windspielbaum_${kind}`;

  const iris = new THREE.MeshStandardMaterial({ color: 0x3a2863, roughness: 0.55, metalness: 0.3 });
  iris.name = 'Windspiel_Iris';
  const porcelain = new THREE.MeshStandardMaterial({ color: 0xf4f0f8, roughness: 0.36 });
  porcelain.name = 'Windspiel_Porzellan';
  const lilac = new THREE.MeshStandardMaterial({ color: 0xc5b1dc, roughness: 0.45 });
  lilac.name = 'Windspiel_Flieder';
  const brass = new THREE.MeshStandardMaterial({ color: 0xdfb264, roughness: 0.34, metalness: 0.64 });
  brass.name = 'Windspiel_Messing';

  function add(name, geo, mat, x, y, z, parent) {
    const mesh = new THREE.Mesh(geo, mat);
    mesh.name = name;
    mesh.position.set(x, y, z);
    mesh.castShadow = mat !== brass;
    mesh.receiveShadow = true;
    (parent || g).add(mesh);
    return mesh;
  }

  const span = kind === 'a' ? 0.46 : 0.52;
  // Portal: zwei Porzellanpfosten auf Iriskappen, oben Fliederbalken.
  for (const s of [-1, 1]) {
    add('Fuss_' + s, new THREE.CylinderGeometry(0.13, 0.17, 0.16, 8), iris, s * span, 0.08, 0);
    add('Pfosten_' + s, new THREE.CylinderGeometry(0.055, 0.07, 2.35, 10), porcelain, s * span, 1.33, 0);
    add('Zwinge_' + s, new THREE.CylinderGeometry(0.085, 0.085, 0.07, 10), brass, s * span, 2.38, 0);
  }
  add('Balken', new THREE.BoxGeometry(span * 2 + 0.36, 0.09, 0.12), lilac, 0, 2.50, 0);
  add('Balken_Messing', new THREE.BoxGeometry(span * 2 + 0.44, 0.035, 0.15), brass, 0, 2.55, 0);
  // Dachesfirst: flacher Irisgiebel mit Messingknauf.
  const roofL = add('Dach_links', new THREE.BoxGeometry(0.74, 0.055, 0.30), iris, -0.28, 2.73, 0);
  roofL.rotation.z = 0.34;
  const roofR = add('Dach_rechts', new THREE.BoxGeometry(0.74, 0.055, 0.30), iris, 0.28, 2.73, 0);
  roofR.rotation.z = -0.34;
  add('Dachknauf', new THREE.SphereGeometry(0.065, 8, 6), brass, 0, 2.97, 0);
  add('Dachspitze', new THREE.ConeGeometry(0.035, 0.16, 8), porcelain, 0, 3.08, 0);

  // Klanggruppe (pendelt in update()).
  const chimes = new THREE.Group();
  chimes.name = 'Klangroehren';
  chimes.position.set(0, 2.45, 0);
  g.add(chimes);

  const specs = kind === 'a'
    ? [[-0.32, 0.86, 0.040], [-0.16, 1.02, 0.034], [0.0, 0.74, 0.046], [0.16, 0.94, 0.036], [0.32, 0.80, 0.042]]
    : [[-0.36, 0.62, 0.034], [-0.24, 0.78, 0.030], [-0.12, 0.56, 0.036], [0.0, 0.86, 0.030],
       [0.12, 0.64, 0.034], [0.24, 0.72, 0.030], [0.36, 0.58, 0.034]];
  for (let i = 0; i < specs.length; i++) {
    const [x, len, r] = specs[i];
    const pivot = new THREE.Group();
    pivot.name = 'Roehre_' + i;
    pivot.position.set(x, 0, 0);
    pivot.userData.phase = i * 1.37;
    chimes.add(pivot);
    add('Schnur_' + i, new THREE.CylinderGeometry(0.008, 0.008, 0.10, 5), brass, 0, -0.05, 0, pivot);
    const tube = add('Klangrohr_' + i, new THREE.CylinderGeometry(r, r, len, 10), i % 2 ? porcelain : lilac, 0, -0.10 - len / 2, 0, pivot);
    tube.castShadow = true;
    add('Klangrohr_Kappe_' + i, new THREE.CylinderGeometry(r * 1.12, r * 1.12, 0.04, 10), brass, 0, -0.10 - len - 0.02, 0, pivot);
    add('Klangrohr_Knoten_' + i, new THREE.SphereGeometry(r * 1.4, 6, 5), iris, 0, -0.12, 0, pivot);
  }
  // Windfang: Fliedersegel mit Prismen-/Wolkenplättchen in der Mitte.
  const sail = new THREE.Group();
  sail.name = 'Windfang';
  sail.position.set(kind === 'a' ? 0.0 : 0.0, -0.30, 0);
  chimes.add(sail);
  add('Segelschnur', new THREE.CylinderGeometry(0.01, 0.01, 0.95, 5), brass, 0, -0.62, 0, sail);
  add('Segelplatte', new THREE.BoxGeometry(0.16, 0.24, 0.02), lilac, 0, -1.27, 0, sail);
  add('Segelzeichen', new THREE.OctahedronGeometry(0.055), brass, 0, -1.27, 0.02, sail).scale.set(1, 1.3, 0.4);

  g.userData.update = (t) => {
    for (let i = 0; i < chimes.children.length; i++) {
      const p = chimes.children[i];
      p.rotation.z = 0.06 * Math.sin(t * 1.25 + p.userData.phase);
      p.rotation.x = 0.03 * Math.sin(t * 0.9 + p.userData.phase * 0.6);
    }
  };
  return g;
}
window.WOLKENARCHIV_ASSETS.windspielbaum = createWindChimeTree;
})();

// ---- wolkenbank.js (createCloudBench) ----
(function () {
'use strict';
const THREE = window.THREE;
function createCloudBench(variant = 'a') {
  const kind = variant === 'b' ? 'b' : 'a';
  const g = new THREE.Group();
  g.name = `Wolkenarchiv_Wolkenbank_${kind}`;

  const iris = new THREE.MeshStandardMaterial({ color: 0x3a2863, roughness: 0.55, metalness: 0.22 });
  iris.name = 'Wolkenbank_Iris';
  const porcelain = new THREE.MeshStandardMaterial({ color: 0xf4f0f8, roughness: 0.36 });
  porcelain.name = 'Wolkenbank_Porzellan';
  const lilac = new THREE.MeshStandardMaterial({ color: 0xc5b1dc, roughness: 0.45 });
  lilac.name = 'Wolkenbank_Flieder';
  const brass = new THREE.MeshStandardMaterial({ color: 0xdfb264, roughness: 0.34, metalness: 0.64 });
  brass.name = 'Wolkenbank_Messing';

  function add(name, geo, mat, x, y, z, parent) {
    const mesh = new THREE.Mesh(geo, mat);
    mesh.name = name;
    mesh.position.set(x, y, z);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    (parent || g).add(mesh);
    return mesh;
  }

  // Iriswangen (leicht nach hinten geneigt), Messingfüße.
  for (const s of [-1, 1]) {
    const leg = add('Wange_' + s, new THREE.BoxGeometry(0.14, 0.44, 0.54), iris, s * 0.80, 0.24, 0.02);
    leg.castShadow = true;
    add('Wangenfuss_' + s, new THREE.BoxGeometry(0.17, 0.05, 0.60), brass, s * 0.80, 0.025, 0.02);
    add('Wangenband_' + s, new THREE.BoxGeometry(0.155, 0.05, 0.56), lilac, s * 0.80, 0.35, 0.02);
  }
  // Sitzplatte mit Fliederkante.
  add('Sitzplatte', new THREE.BoxGeometry(1.86, 0.09, 0.60), porcelain, 0, 0.50, 0.02);
  add('Sitzkante', new THREE.BoxGeometry(1.88, 0.035, 0.63), lilac, 0, 0.448, 0.02);
  add('Sitzfuge', new THREE.BoxGeometry(1.50, 0.02, 0.03), iris, 0, 0.545, 0.02);

  // Lehne, 14° nach hinten geneigt.
  const back = new THREE.Group();
  back.name = 'Lehne';
  back.position.set(0, 0.55, -0.25);
  back.rotation.x = -0.24;
  g.add(back);
  if (kind === 'a') {
    add('Lehnenbrett', new THREE.BoxGeometry(1.56, 0.30, 0.07), porcelain, 0, 0.22, 0, back);
    add('Lehnenfeld', new THREE.BoxGeometry(1.38, 0.20, 0.025), lilac, 0, 0.22, 0.045, back);
    // Drei Wolkenbuckel als Abschluss.
    for (let i = -1; i <= 1; i++) {
      const bump = add('Wolkenbuckel_' + i, new THREE.CylinderGeometry(0.15, 0.15, 0.085, 14), porcelain, i * 0.48, 0.37, 0, back);
      bump.rotation.x = Math.PI / 2;
      bump.scale.set(1, 1, 0.9);
    }
  } else {
    for (let i = -1; i <= 1; i++) {
      const slat = add('Lehnenlamelle_' + i, new THREE.BoxGeometry(0.46, 0.34, 0.055), i === 0 ? porcelain : lilac, i * 0.52, 0.26 + (i === 0 ? 0.04 : 0), 0, back);
      slat.rotation.x = 0;
      add('Lamellenkappe_' + i, new THREE.BoxGeometry(0.48, 0.04, 0.075), brass, i * 0.52, 0.26 + (i === 0 ? 0.04 : 0) + 0.175, 0, back);
    }
    add('Lehnenholm', new THREE.BoxGeometry(1.62, 0.05, 0.06), iris, 0, 0.10, -0.02, back);
  }
  // Messingarmkappen über den Wangen.
  for (const s of [-1, 1]) {
    add('Armkappe_' + s, new THREE.BoxGeometry(0.17, 0.04, 0.58), brass, s * 0.80, 0.565, 0.02);
    add('Armstuetze_' + s, new THREE.CylinderGeometry(0.03, 0.03, 0.16, 8), brass, s * 0.80, 0.50, -0.22);
  }

  return g;
}
window.WOLKENARCHIV_ASSETS.wolkenbank = createCloudBench;
})();

// ---- fliederpflanzkuebel.js (createLilacPlanter) ----
(function () {
'use strict';
const THREE = window.THREE;
function createLilacPlanter(variant = 'a') {
  const kind = variant === 'b' ? 'b' : 'a';
  const g = new THREE.Group();
  g.name = `Wolkenarchiv_Fliederkuebel_${kind}`;

  const iris = new THREE.MeshStandardMaterial({ color: 0x3a2863, roughness: 0.55, metalness: 0.2 });
  iris.name = 'Fliederkuebel_Iris';
  const porcelain = new THREE.MeshStandardMaterial({ color: 0xf4f0f8, roughness: 0.34 });
  porcelain.name = 'Fliederkuebel_Porzellan';
  const lilac = new THREE.MeshStandardMaterial({ color: 0xc5b1dc, roughness: 0.58, flatShading: true });
  lilac.name = 'Fliederkuebel_Flieder';
  const deep = new THREE.MeshStandardMaterial({ color: 0x9d82cc, roughness: 0.6, flatShading: true });
  deep.name = 'Fliederkuebel_Irisflieder';
  const pale = new THREE.MeshStandardMaterial({ color: 0xe6d6f6, roughness: 0.6, flatShading: true });
  pale.name = 'Fliederkuebel_Blassflieder';
  const brass = new THREE.MeshStandardMaterial({ color: 0xdfb264, roughness: 0.34, metalness: 0.64 });
  brass.name = 'Fliederkuebel_Messing';
  const soil = new THREE.MeshStandardMaterial({ color: 0x2c1d47, roughness: 0.92 });
  soil.name = 'Fliederkuebel_Erde';

  function add(name, geo, mat, x, y, z, parent) {
    const mesh = new THREE.Mesh(geo, mat);
    mesh.name = name;
    mesh.position.set(x, y, z);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    (parent || g).add(mesh);
    return mesh;
  }

  // Kübel: Irisfuß, Porzellankörper (achteckig), Fliederband, Messingrand.
  add('Kuebelfuss', new THREE.CylinderGeometry(0.40, 0.44, 0.10, 8), iris, 0, 0.05, 0);
  add('Kuebelkoerper', new THREE.CylinderGeometry(0.52, 0.38, 0.56, 8), porcelain, 0, 0.38, 0);
  add('Kuebelband', new THREE.CylinderGeometry(0.475, 0.455, 0.075, 8), lilac, 0, 0.47, 0);
  add('Kuebelrand', new THREE.CylinderGeometry(0.545, 0.545, 0.06, 8), brass, 0, 0.665, 0);
  add('Kuebelerde', new THREE.CylinderGeometry(0.49, 0.49, 0.04, 8), soil, 0, 0.66, 0);

  // Stamm.
  add('Stamm', new THREE.CylinderGeometry(0.05, 0.075, 0.66, 8), iris, 0, 1.0, 0);
  add('Stammknoten', new THREE.SphereGeometry(0.085, 8, 6), deep, 0, 1.32, 0);

  // Blattkugeln (Icosaeder, flach schattiert) + Messingblüten.
  function puff(name, x, y, z, r, mat) {
    const m = add(name, new THREE.IcosahedronGeometry(r, 1), mat, x, y, z);
    m.rotation.set(x * 1.7, y, z * 2.3);
    return m;
  }
  function blossom(name, x, y, z) {
    const b = add(name, new THREE.OctahedronGeometry(0.055), brass, x, y, z);
    b.castShadow = false;
    return b;
  }

  if (kind === 'a') {
    // Runde Wolkenkrone aus sieben Kugeln.
    puff('Krone_mitte', 0, 1.72, 0, 0.36, lilac);
    puff('Krone_links', -0.34, 1.60, 0.06, 0.26, pale);
    puff('Krone_rechts', 0.35, 1.62, -0.05, 0.27, deep);
    puff('Krone_vorn', 0.04, 1.56, 0.32, 0.24, deep);
    puff('Krone_hinten', -0.02, 1.58, -0.32, 0.25, pale);
    puff('Krone_oben', -0.06, 1.98, 0.02, 0.22, pale);
    puff('Krone_oben_rechts', 0.20, 1.90, 0.10, 0.17, lilac);
    for (const [x, y, z] of [[-0.30, 1.86, 0.22], [0.40, 1.80, 0.16], [0.02, 2.18, 0.0], [-0.42, 1.72, -0.14], [0.16, 1.72, 0.44]]) {
      blossom('Bluete', x, y, z);
    }
  } else {
    // Gedrehter Säulenflieder: drei versetzte Kugeltürme.
    add('Zweitstamm', new THREE.CylinderGeometry(0.035, 0.05, 0.62, 7), iris, 0.18, 1.12, 0.04).rotation.z = -0.3;
    puff('Saeule_unten', 0, 1.42, 0, 0.27, deep);
    puff('Saeule_mitte', -0.05, 1.72, 0.05, 0.24, lilac);
    puff('Saeule_oben', 0.06, 1.98, -0.03, 0.19, pale);
    puff('Saeule_spitze', 0.0, 2.18, 0.02, 0.13, deep);
    puff('Seitenturm_unten', 0.30, 1.46, 0.08, 0.20, pale);
    puff('Seitenturm_oben', 0.34, 1.70, 0.02, 0.15, lilac);
    puff('Seitenturm_links', -0.28, 1.58, -0.06, 0.19, lilac);
    for (const [x, y, z] of [[0.34, 1.86, 0.06], [-0.30, 1.78, -0.08], [0.03, 2.32, 0.0], [0.12, 1.60, 0.28], [-0.14, 1.68, 0.24]]) {
      blossom('Bluete', x, y, z);
    }
  }

  return g;
}
window.WOLKENARCHIV_ASSETS.fliederpflanzkuebel = createLilacPlanter;
})();

// ---- fernturm.js (createFarTower) ----
(function () {
'use strict';
const THREE = window.THREE;
function createFarTower(variant = 'a') {
  const kind = variant === 'b' ? 'b' : 'a';
  const g = new THREE.Group();
  g.name = `Wolkenarchiv_Fernturm_${kind}`;

  const stone = new THREE.MeshStandardMaterial({ color: 0xc3b9e4, roughness: 0.92 });
  stone.name = 'Fernturm_Blassviolett';
  const mid = new THREE.MeshStandardMaterial({ color: 0xa596d2, roughness: 0.9 });
  mid.name = 'Fernturm_Flieder';
  const dark = new THREE.MeshStandardMaterial({ color: 0x7e70b4, roughness: 0.88 });
  dark.name = 'Fernturm_Iris';
  const light = new THREE.MeshStandardMaterial({ color: 0xfff0d2, emissive: 0xffd79e, emissiveIntensity: 0.75, roughness: 0.6 });
  light.name = 'Fernturm_Laterne';

  function add(name, geo, mat, x, y, z, parent) {
    const mesh = new THREE.Mesh(geo, mat);
    mesh.name = name;
    mesh.position.set(x, y, z);
    mesh.castShadow = false;
    mesh.receiveShadow = false;
    (parent || g).add(mesh);
    return mesh;
  }

  if (kind === 'a') {
    // Hoher Archivturm (~36 m): Terrassen, Galerie, Leuchtlaterne, Spitze.
    add('Turm_Terrasse', new THREE.BoxGeometry(9, 10, 9), stone, 0, 5, 0);
    add('Turm_Gesims', new THREE.BoxGeometry(10.4, 0.9, 10.4), mid, 0, 10.2, 0);
    add('Turm_Tier2', new THREE.BoxGeometry(6.4, 8, 6.4), stone, 0, 14.4, 0);
    add('Turm_Galerie', new THREE.CylinderGeometry(3.9, 3.4, 1.3, 12), mid, 0, 18.9, 0);
    add('Turm_Trommel', new THREE.CylinderGeometry(2.6, 2.9, 3.2, 12), dark, 0, 21.0, 0);
    add('Turm_Laterne', new THREE.CylinderGeometry(2.05, 2.05, 1.5, 12), light, 0, 23.3, 0);
    add('Turm_Kranz', new THREE.CylinderGeometry(2.5, 2.1, 0.9, 12), mid, 0, 24.4, 0);
    add('Turm_Kuppel', new THREE.ConeGeometry(2.6, 4.6, 12), dark, 0, 27.0, 0);
    add('Turm_Spitze', new THREE.ConeGeometry(0.55, 7.5, 8), stone, 0, 33.0, 0);
    add('Turm_Wetterring', new THREE.TorusGeometry(2.3, 0.32, 6, 18), mid, 0, 29.3, 0).rotation.x = Math.PI / 2;
    for (const [sx, sz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) {
      add('Turm_Ecknadel_' + sx + '_' + sz, new THREE.ConeGeometry(1.1, 5.5, 6), mid, sx * 4.4, 13.2, sz * 4.4);
    }
    add('Turm_Fahne', new THREE.BoxGeometry(3.2, 1.4, 0.25), light, 1.6, 35.0, 0);
  } else {
    // Gestaffeltes Terrassenarchiv (~24 m) mit Beobachtungsschüssel.
    add('Archiv_Sockel', new THREE.BoxGeometry(15, 7, 9), stone, 0, 3.5, 0);
    add('Archiv_Gesims', new THREE.BoxGeometry(16, 0.7, 10), mid, 0, 7.35, 0);
    add('Archiv_Obergeschoss', new THREE.BoxGeometry(8.5, 5.6, 6.5), stone, 2.4, 10.5, -0.4);
    add('Archiv_Dachplatte', new THREE.BoxGeometry(10.5, 0.7, 7.6), mid, 2.9, 13.65, -0.4);
    add('Archiv_Fenster', new THREE.BoxGeometry(5.6, 1.3, 0.3), light, 2.4, 10.4, 2.9);
    add('Archiv_Seitenfluegel', new THREE.BoxGeometry(4.2, 4.6, 5.4), mid, -6.2, 9.3, 0.4);
    add('Archiv_Fluegelfenster', new THREE.BoxGeometry(2.2, 0.9, 0.25), light, -6.2, 9.6, 3.12);
    // Dachgeschoss mit Laterne, Säulenkranz, Kuppel, Mast und Beobachtungsschüssel.
    add('Archiv_Dachgeschoss', new THREE.BoxGeometry(6.4, 3.2, 5.2), stone, 2.6, 15.6, -0.4);
    add('Archiv_Dachlaterne', new THREE.BoxGeometry(3.2, 1.1, 0.3), light, 2.6, 15.9, 2.26);
    add('Archiv_Dachlaterne_Seite', new THREE.BoxGeometry(0.3, 1.1, 2.6), light, 5.86, 15.9, -0.4);
    for (const sx of [0.6, 1.9, 3.3, 4.6]) {
      add('Archiv_Saeule_vorn_' + sx, new THREE.CylinderGeometry(0.32, 0.36, 3.2, 8), mid, sx, 15.6, 2.5);
      add('Archiv_Saeule_hinten_' + sx, new THREE.CylinderGeometry(0.32, 0.36, 3.2, 8), mid, sx, 15.6, -3.3);
    }
    add('Archiv_Dachgesims', new THREE.BoxGeometry(7.8, 0.5, 6.6), mid, 2.6, 17.45, -0.4);
    add('Archiv_Kuppel', new THREE.ConeGeometry(3.2, 2.8, 12), dark, 2.6, 19.1, -0.4);
    add('Archiv_Kuppelring', new THREE.TorusGeometry(3.1, 0.28, 6, 18), mid, 2.6, 17.8, -0.4).rotation.x = Math.PI / 2;
    add('Archiv_Mast', new THREE.CylinderGeometry(0.22, 0.36, 4.2, 8), dark, 2.6, 22.1, -0.4);
    const dish = add('Archiv_Schuessel', new THREE.SphereGeometry(2.8, 14, 8, 0, Math.PI * 2, 0, Math.PI / 2.5), stone, 2.6, 24.2, 0.0);
    dish.material = stone;
    dish.rotation.x = -0.9;
    add('Archiv_Schuesselkern', new THREE.CylinderGeometry(0.12, 0.16, 2.4, 6), dark, 2.6, 25.0, 0.8).rotation.x = -0.9;
  }

  return g;
}
window.WOLKENARCHIV_ASSETS.fernturm = createFarTower;
})();

// ---- wolkenhuegel.js (createCloudBank) ----
(function () {
'use strict';
const THREE = window.THREE;
function createCloudBank(variant = 'a') {
  const kind = variant === 'b' ? 'b' : 'a';
  const g = new THREE.Group();
  g.name = `Wolkenarchiv_Wolkenhuegel_${kind}`;

  const cream = new THREE.MeshStandardMaterial({
    color: 0xfff6f1, roughness: 1.0, metalness: 0.0, emissive: 0x9a8cc4, emissiveIntensity: 0.22, flatShading: false,
  });
  cream.name = 'Wolkenhuegel_Creme';
  const rose = new THREE.MeshStandardMaterial({
    color: 0xf6e3ea, roughness: 1.0, metalness: 0.0, emissive: 0x9a7fb0, emissiveIntensity: 0.2,
  });
  rose.name = 'Wolkenhuegel_Rosé';

  function puff(name, x, y, z, sx, sy, sz, mat) {
    const m = new THREE.Mesh(new THREE.SphereGeometry(1, 12, 8), mat);
    m.name = name;
    m.position.set(x, y, z);
    m.scale.set(sx, sy, sz);
    m.castShadow = false;
    m.receiveShadow = false;
    g.add(m);
    return m;
  }

  if (kind === 'a') {
    puff('Ballen_1', 0, 0.2, 0, 11, 4.6, 7.5, cream);
    puff('Ballen_2', -10.5, -0.6, 1.5, 7.5, 3.4, 6, rose);
    puff('Ballen_3', 10.8, -0.8, -1.2, 8, 3.2, 6.4, rose);
    puff('Ballen_4', 3.5, 2.6, -1.5, 5.6, 3.6, 4.6, cream);
    puff('Ballen_5', -4.5, 2.0, 1.2, 4.6, 3.0, 4.2, cream);
  } else {
    puff('Ballen_1', 0, 0.0, 0, 9.5, 4.2, 7.5, cream);
    puff('Ballen_2', -6.8, -0.8, 1.0, 6.2, 3.0, 5.6, rose);
    puff('Ballen_3', 7.0, -0.6, -0.8, 6.4, 3.0, 5.8, rose);
    puff('Ballen_4', 1.6, 4.4, -0.6, 6.0, 3.8, 5.0, cream);
    puff('Ballen_5', -1.8, 7.6, 0.4, 4.4, 3.2, 3.8, cream);
    puff('Ballen_6', 3.4, 8.8, 0.0, 3.0, 2.4, 2.8, rose);
  }

  return g;
}
window.WOLKENARCHIV_ASSETS.wolkenhuegel = createCloudBank;
})();

// ---- keramiksplitter.js (createCeramicShardField) ----
(function () {
'use strict';
const THREE = window.THREE;
function rng(seed) {
  let s = seed >>> 0;
  return () => {
    s = (Math.imul(s, 1664525) + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

function createCeramicShardField(variant = 'a') {
  const kind = variant === 'b' ? 'b' : 'a';
  const g = new THREE.Group();
  g.name = `Wolkenarchiv_Keramiksplitter_${kind}`;

  const glaze = new THREE.MeshStandardMaterial({ color: 0xf2edf8, roughness: 0.38, metalness: 0.05 });
  glaze.name = 'Splitter_Porzellan';
  const lilacMat = new THREE.MeshStandardMaterial({ color: 0xbfa9dd, roughness: 0.48, metalness: 0.05 });
  lilacMat.name = 'Splitter_Flieder';

  const geoA = kind === 'a'
    ? new THREE.BoxGeometry(0.17, 0.028, 0.11)
    : new THREE.SphereGeometry(0.075, 6, 4).scale(1.25, 0.22, 0.8);
  const geoB = geoA.clone();

  const counts = [22, 14];
  const mats = [glaze, lilacMat];
  const geos = [geoA, geoB];
  const rand = rng(kind === 'a' ? 20261 : 77113);
  const clusters = [[0.55, -0.45, 0.45], [-0.65, 0.35, 0.38], [0.05, 0.85, 0.32]];

  const dummy = new THREE.Object3D();
  for (let m = 0; m < 2; m++) {
    const inst = new THREE.InstancedMesh(geos[m], mats[m], counts[m]);
    inst.name = (m === 0 ? 'Porzellanscherben' : 'Fliederscherben');
    inst.castShadow = false;
    inst.receiveShadow = true;
    for (let i = 0; i < counts[m]; i++) {
      const c = clusters[i % clusters.length];
      const a = rand() * Math.PI * 2;
      const r = Math.sqrt(rand()) * c[2] * 1.5;
      const sc = 0.55 + rand() * 1.0;
      const x = c[0] + Math.cos(a) * r;
      const z = c[1] + Math.sin(a) * r;
      dummy.position.set(x, kind === 'a' ? 0.016 + rand() * 0.03 : 0.012 + rand() * 0.013, z);
      dummy.rotation.set(
        kind === 'a' ? (rand() - 0.5) * 0.5 : (rand() - 0.5) * 0.18,
        rand() * Math.PI * 2,
        kind === 'a' ? (rand() - 0.5) * 0.5 : (rand() - 0.5) * 0.18,
      );
      dummy.scale.setScalar(sc);
      dummy.updateMatrix();
      inst.setMatrixAt(i, dummy.matrix);
    }
    inst.instanceMatrix.needsUpdate = true;
    inst.computeBoundingSphere();
    g.add(inst);
  }

  return g;
}
window.WOLKENARCHIV_ASSETS.keramiksplitter = createCeramicShardField;
})();

window.WOLKENARCHIV_READY = true;
try { window.dispatchEvent(new Event('wolkenarchiv-assets-ready')); } catch (_) {}
})(window);
