// AUTO-GENERIERT von Umgebung/assets/build-assets-8918.mjs – nicht von Hand ändern.
// Klassisches Skript (kein ES-Modul): läuft unter http:// und file:///.
// Quelle: Models/js/faltbuch/*.js (dort bleibt die Modul-Fassung bestehen).
(function (window) {
'use strict';
if (!window.THREE) { console.error('[Assets] THREE fehlt – three.min.js muss vorher geladen sein.'); return; }
window.FALTBUCH_ASSETS = {};
// ---- seitenkachel.js (createFaltbuchFloorTile) ----
(function () {
'use strict';
const THREE = window.THREE;
const SIZE = 4;
const THICKNESS = 0.25;
const IVORY = 0xf3ead6;
const INK = 0x8d8290;

const geometry = new THREE.BoxGeometry(SIZE, THICKNESS, SIZE);
geometry.translate(0, -THICKNESS / 2, 0);

const edgeMaterial = new THREE.MeshStandardMaterial({
  color: 0xe6d9bf,
  roughness: 0.95,
});

const ivoryMaterial = new THREE.MeshStandardMaterial({
  color: IVORY,
  roughness: 0.95,
});

let printedMaterial;

function getPrintedMaterial() {
  if (printedMaterial) return printedMaterial;

  const resolution = 512;
  const pitch = SIZE / 36;
  const pixel = SIZE / resolution;
  const pixels = new Uint8Array(resolution * resolution * 4);
  const smoothstep = THREE.MathUtils.smoothstep;

  const paper = [IVORY >> 16, (IVORY >> 8) & 255, IVORY & 255];
  const ink = [INK >> 16, (INK >> 8) & 255, INK & 255];

  for (let j = 0; j < resolution; j++) {
    const z = (j + 0.5) * pixel;
    const row = Math.floor(z / pitch);
    const dz = z - (row + 0.5) * pitch;

    for (let i = 0; i < resolution; i++) {
      const x = (i + 0.5) * pixel;
      const stagger = (row % 2) * 0.5;
      const column = Math.floor(x / pitch - stagger);
      const dx = x - (column + stagger + 0.5) * pitch;

      // Der Druck verblasst zu allen vier Seiten; 24 cm Rand bleiben frei.
      const edgeDistance = Math.min(x, z, SIZE - x, SIZE - z);
      const fade = smoothstep(edgeDistance, 0.24, 0.85);
      const tone = 0.5 + 0.5 * Math.sin(column * 0.41 + row * 0.23);
      const radius = (0.018 + 0.014 * tone) * (0.65 + 0.35 * fade);
      const dot = 1 - smoothstep(
        Math.hypot(dx, dz),
        radius - pixel / 2,
        radius + pixel / 2,
      );
      const coverage = dot * fade * (0.16 + 0.09 * tone);

      const offset = (j * resolution + i) * 4;
      for (let c = 0; c < 3; c++) {
        pixels[offset + c] = Math.round(paper[c] + (ink[c] - paper[c]) * coverage);
      }
      pixels[offset + 3] = 255;
    }
  }

  const map = new THREE.DataTexture(
    pixels, resolution, resolution, THREE.RGBAFormat,
  );
  map.colorSpace = THREE.SRGBColorSpace;
  map.magFilter = THREE.LinearFilter;
  map.minFilter = THREE.LinearMipmapLinearFilter;
  map.generateMipmaps = true;
  map.needsUpdate = true;

  printedMaterial = new THREE.MeshStandardMaterial({ map, roughness: 0.95 });
  return printedMaterial;
}

function createFaltbuchFloorTile(variant = 'a') {
  if (variant !== 'a' && variant !== 'b') {
    throw new RangeError("createFaltbuchFloorTile: Variante muss 'a' oder 'b' sein.");
  }

  const group = new THREE.Group();
  group.name = `Faltbuch – Seitenkachel ${variant}`;
  group.userData.variant = variant;

  const top = variant === 'b' ? getPrintedMaterial() : ivoryMaterial;
  // BoxGeometry: +X, −X, +Y, −Y, +Z, −Z. Nur +Y trägt den Druck.
  const tile = new THREE.Mesh(geometry, [
    edgeMaterial, edgeMaterial, top, edgeMaterial, edgeMaterial, edgeMaterial,
  ]);
  tile.name = 'Seitenkachel';
  tile.receiveShadow = true;

  // Ursprung mittig auf der Lauffläche: Oberkante y = 0, Unterkante y = −0,25 m.
  group.add(tile);
  return group;
}
window.FALTBUCH_ASSETS.seitenkachel = createFaltbuchFloorTile;
})();

// ---- buchkante.js (createFaltbuchBookEdge) ----
(function () {
'use strict';
const THREE = window.THREE;
function createFaltbuchBookEdge(variant = 'a') {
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
window.FALTBUCH_ASSETS.buchkante = createFaltbuchBookEdge;
})();

// ---- seitenstapel.js (createFaltbuchPageStack) ----
(function () {
'use strict';
const THREE = window.THREE;
function createFaltbuchPageStack(variant = 'a') {
  const width = 4;
  const height = 1.2;
  const depth = 4;
  const pageCount = 24;
  const rowsPerPage = 4;
  const heightSegments = pageCount * rowsPerPage;

  const edgeColor = new THREE.Color(variant === 'b' ? 0xd9796d : 0x9baa91);
  const topColor = new THREE.Color(0xf1ead9);
  const bottomColor = new THREE.Color(0xd8cfba);
  const color = new THREE.Color();

  // Der Block bleibt geschlossen; die Seitenlagen entstehen nur durch Farbe.
  const geometry = new THREE.BoxGeometry(width, height, depth, 1, heightSegments, 1);
  geometry.translate(0, height / 2, 0);

  const positions = geometry.getAttribute('position');
  const normals = geometry.getAttribute('normal');
  const colors = new Float32Array(positions.count * 3);
  const pageShading = [0.68, 0.96, 1.04, 0.92];

  for (let i = 0; i < positions.count; i++) {
    const normalY = normals.getY(i);

    if (normalY > 0) {
      color.copy(topColor);
    } else if (normalY < 0) {
      color.copy(bottomColor);
    } else {
      const row = Math.round((positions.getY(i) / height) * heightSegments);
      const page = Math.floor(row / rowsPerPage);
      const shade = pageShading[row % rowsPerPage];
      const variation = 1 + 0.045 * Math.sin(page * 2.4);
      color.copy(edgeColor).multiplyScalar(shade * variation);
    }

    color.toArray(colors, i * 3);
  }

  geometry.setAttribute('color', new THREE.BufferAttribute(colors, 3));

  const material = new THREE.MeshStandardMaterial({
    vertexColors: true,
    roughness: 0.9,
  });

  // Ursprung unten mittig; die ebene Oberseite liegt bei y = 1,2 m.
  const mesh = new THREE.Mesh(geometry, material);
  mesh.name = `FaltbuchPageStack-${variant === 'b' ? 'b' : 'a'}`;
  mesh.castShadow = true;
  mesh.receiveShadow = true;

  return mesh;
}
window.FALTBUCH_ASSETS.seitenstapel = createFaltbuchPageStack;
})();

// ---- laschenrampe.js (createFaltbuchTabRamp) ----
(function () {
'use strict';
const THREE = window.THREE;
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

function createFaltbuchTabRamp(variant = 'a') {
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
window.FALTBUCH_ASSETS.laschenrampe = createFaltbuchTabRamp;
})();

// ---- falzgelaender.js (createFaltbuchFoldRail) ----
(function () {
'use strict';
const THREE = window.THREE;
function createFaltbuchFoldRail(variant = 'a') {
  const rail = new THREE.Group();
  rail.name = `Faltbuch-Falzgeländer-${variant === 'b' ? 'b' : 'a'}`;

  // Maße in Metern: 2,00 entlang X, 0,95 nach oben, 0,18 entlang Z.
  // Der Ursprung liegt mittig auf der Aufstellfläche (Y = 0).
  const frame = new THREE.MeshStandardMaterial({
    color: 0x303a40,
    roughness: 0.55,
    metalness: 0.35,
  });
  const sheet = new THREE.MeshStandardMaterial({
    color: 0x87999e,
    roughness: 0.65,
    metalness: 0.25,
  });
  const stripe = new THREE.MeshStandardMaterial({
    color: 0xffd56a,
    roughness: 0.7,
  });

  function addBox(name, width, height, depth, x, y, z, material) {
    const mesh = new THREE.Mesh(
      new THREE.BoxGeometry(width, height, depth),
      material,
    );
    mesh.name = name;
    mesh.position.set(x, y, z);
    mesh.castShadow = material !== stripe;
    mesh.receiveShadow = true;
    rail.add(mesh);
  }

  for (const x of [-0.96, 0, 0.96]) {
    addBox('Fußplatte', 0.08, 0.018, 0.18, x, 0.009, 0, frame);
    addBox('Pfosten', 0.05, 0.887, 0.068, x, 0.4615, 0, frame);
  }

  addBox('Handlauf', 2, 0.05, 0.12, 0, 0.925, 0, frame);
  addBox('Untergurt', 2, 0.04, 0.066, 0, 0.12, 0, frame);

  // Gefalteter Blechquerschnitt in der YZ-Ebene.
  const folds = [
    [0.13, 0],
    [0.32, 0.031],
    [0.52, -0.027],
    [0.71, 0.025],
    [0.905, 0],
  ];
  const halfThickness = 0.004;
  const profile = new THREE.Shape();
  profile.moveTo(-folds[0][1] - halfThickness, folds[0][0]);
  for (const [y, z] of folds.slice(1)) {
    profile.lineTo(-z - halfThickness, y);
  }
  for (const [y, z] of [...folds].reverse()) {
    profile.lineTo(-z + halfThickness, y);
  }
  profile.closePath();

  const panelGeometry = new THREE.ExtrudeGeometry(profile, {
    depth: 0.91,
    bevelEnabled: false,
  });
  panelGeometry.rotateY(Math.PI / 2);

  for (const x of [-0.935, 0.025]) {
    const panel = new THREE.Mesh(panelGeometry, sheet);
    panel.name = 'Gefaltetes Füllblech';
    panel.position.x = x;
    panel.castShadow = true;
    panel.receiveShadow = true;
    rail.add(panel);
  }

  // Nur die Randmarkierung unterscheidet sich; der Handlauf bleibt durchgehend.
  for (const z of [-0.0605, 0.0605]) {
    if (variant === 'b') {
      for (let i = 0; i < 10; i++) {
        addBox('Randstrich', 0.12, 0.012, 0.001, (i - 4.5) * 0.19, 0.925, z, stripe);
      }
    } else {
      addBox('Randlinie', 1.88, 0.012, 0.001, 0, 0.925, z, stripe);
    }
  }

  return rail;
}
window.FALTBUCH_ASSETS.falzgelaender = createFaltbuchFoldRail;
})();

// ---- knickkeil.js (createFaltbuchFoldCover) ----
(function () {
'use strict';
const THREE = window.THREE;
function createFaltbuchFoldCover(variant = 'a') {
  const coral = variant === 'b';
  const materials = [
    0x544b42,                   // Unterseite
    0xbba88e,                   // Rückseite
    0xdccbb1,                   // Rückwärtige Falte
    coral ? 0xd47768 : 0x94aa8c, // Obere Farbfläche
    coral ? 0xb85c51 : 0x708a70, // Stirnfläche (+Z)
    0xe4d5bd,                   // Schmale Papierkante
    0xc9b69a,                   // Seitlicher Querschnitt
  ].map((color) => new THREE.MeshStandardMaterial({ color, roughness: 0.88 }));

  // Maße (X × Y × Z): 2,4 × 1 × 1,2 m. Ursprung unten mittig.
  // Das Profil [y, z] beginnt unten an der Stirnseite (+Z).
  const profile = [
    [0, 0.60],
    [0, -0.60],
    [0.26, -0.60],
    [1, -0.16],
    [0.73, 0.48],
  ];

  const halfWidth = 1.20;
  const paperEdge = 0.045;
  const xStops = [-halfWidth, -halfWidth + paperEdge, halfWidth - paperEdge, halfWidth];
  const geometry = new THREE.BufferGeometry();
  const positions = [];

  function triangle(x0, i0, x1, i1, x2, i2) {
    positions.push(x0, ...profile[i0], x1, ...profile[i1], x2, ...profile[i2]);
  }

  for (let i = 0; i < profile.length; i++) {
    const j = (i + 1) % profile.length;

    for (let strip = 0; strip < xStops.length - 1; strip++) {
      const left = xStops[strip];
      const right = xStops[strip + 1];
      const start = positions.length / 3;

      triangle(left, i, left, j, right, j);
      triangle(left, i, right, j, right, i);
      geometry.addGroup(start, 6, i === 0 || strip === 1 ? i : 5);
    }
  }

  const capStart = positions.length / 3;
  for (let i = 1; i < profile.length - 1; i++) {
    triangle(-halfWidth, 0, -halfWidth, i + 1, -halfWidth, i);
    triangle(halfWidth, 0, halfWidth, i, halfWidth, i + 1);
  }
  geometry.addGroup(capStart, positions.length / 3 - capStart, 6);

  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geometry.computeVertexNormals();
  geometry.computeBoundingBox();

  const mesh = new THREE.Mesh(geometry, materials);
  mesh.castShadow = true;
  mesh.receiveShadow = true;

  const cover = new THREE.Group();
  cover.name = `Faltbuch_Knickkeil_${coral ? 'b' : 'a'}`;
  cover.add(mesh);

  return cover;
}
window.FALTBUCH_ASSETS.knickkeil = createFaltbuchFoldCover;
})();

// ---- faltwand.js (createFaltbuchFoldScreen) ----
(function () {
'use strict';
const THREE = window.THREE;
function createFaltbuchFoldScreen(variant = 'a') {
  const width = 2.8;
  const height = 2.5;
  const depth = 0.9;
  const thickness = 0.045;
  const panelCount = 4;
  const diagonal = variant === 'b';

  // Der Druck sitzt auf der +Z-Seite und läuft über die Falze hinweg.
  const size = 256;
  const pixels = new Uint8Array(size * size * 4);
  const paper = [235, 223, 199];
  const ink = [155, 48, 39];
  const slope = diagonal ? 0.8 : 0;
  const bandHalfWidth = 0.145 * Math.hypot(1, slope);
  const pixelWidth = width / size;

  for (let row = 0; row < size; row++) {
    const y = ((row + 0.5) / size) * height;
    const center = diagonal ? slope * (y - height / 2) : -0.72;

    for (let col = 0; col < size; col++) {
      const x = ((col + 0.5) / size - 0.5) * width;
      const coverage = THREE.MathUtils.clamp(
        0.5 + (bandHalfWidth - Math.abs(x - center)) / pixelWidth,
        0,
        1
      );
      const offset = (row * size + col) * 4;

      for (let channel = 0; channel < 3; channel++) {
        pixels[offset + channel] = Math.round(
          THREE.MathUtils.lerp(paper[channel], ink[channel], coverage)
        );
      }
      pixels[offset + 3] = 255;
    }
  }

  const print = new THREE.DataTexture(pixels, size, size, THREE.RGBAFormat);
  print.colorSpace = THREE.SRGBColorSpace;
  print.magFilter = THREE.LinearFilter;
  print.minFilter = THREE.LinearMipmapLinearFilter;
  print.generateMipmaps = true;
  print.needsUpdate = true;

  // Vier gefaltete Paneele; der Ursprung liegt unten in der Mitte.
  const folds = Array.from({ length: panelCount + 1 }, (_, i) => {
    const x = (i / panelCount - 0.5) * width;
    const z = (i % 2 === 0 ? 1 : -1) * (depth - thickness) / 2;
    const front = z + thickness / 2;
    const back = z - thickness / 2;

    return {
      fb: [x, 0, front],
      ft: [x, height, front],
      bb: [x, 0, back],
      bt: [x, height, back],
    };
  });

  const geometry = new THREE.BufferGeometry();
  const positions = [];
  const uvs = [];

  function quad(a, b, c, d, u0 = 0, u1 = 1) {
    positions.push(...a, ...b, ...c, ...a, ...c, ...d);
    uvs.push(u0, 0, u1, 0, u1, 1, u0, 0, u1, 1, u0, 1);
  }

  for (let i = 0; i < panelCount; i++) {
    const a = folds[i];
    const b = folds[i + 1];
    quad(a.fb, b.fb, b.ft, a.ft, i / panelCount, (i + 1) / panelCount);
  }
  geometry.addGroup(0, positions.length / 3, 0);

  const backStart = positions.length / 3;
  for (let i = 0; i < panelCount; i++) {
    const a = folds[i];
    const b = folds[i + 1];
    quad(b.bb, a.bb, a.bt, b.bt);
  }
  geometry.addGroup(backStart, positions.length / 3 - backStart, 1);

  const edgeStart = positions.length / 3;
  for (let i = 0; i < panelCount; i++) {
    const a = folds[i];
    const b = folds[i + 1];
    quad(a.ft, b.ft, b.bt, a.bt);
    quad(a.bb, b.bb, b.fb, a.fb);
  }
  const left = folds[0];
  const right = folds[panelCount];
  quad(left.fb, left.ft, left.bt, left.bb);
  quad(right.bb, right.bt, right.ft, right.fb);
  geometry.addGroup(edgeStart, positions.length / 3 - edgeStart, 2);

  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geometry.computeVertexNormals();

  const screen = new THREE.Mesh(geometry, [
    new THREE.MeshStandardMaterial({ map: print, roughness: 0.88 }),
    new THREE.MeshStandardMaterial({ color: 0xd4c3a6, roughness: 0.9 }),
    new THREE.MeshStandardMaterial({ color: 0xa68e6d, roughness: 0.92 }),
  ]);

  screen.name = `Faltbuch_Faltwand_${diagonal ? 'b' : 'a'}`;
  screen.castShadow = true;
  screen.receiveShadow = true;
  return screen;
}
window.FALTBUCH_ASSETS.faltwand = createFaltbuchFoldScreen;
})();

// ---- lesezeichentor.js (createFaltbuchBookmarkGate) ----
(function () {
'use strict';
const THREE = window.THREE;
function createFaltbuchBookmarkGate(variant = 'a') {
  const gate = new THREE.Group();
  gate.name = `Faltbuch_Lesezeichentor_${variant === 'b' ? 'b' : 'a'}`;

  // Maße in Metern; Ursprung unten mittig, Stirnseite +Z.
  // Pfosteninnenkanten bei x = ±1,70; Unterkante der Überleiste bei y = 2,90.
  const material = (color) => new THREE.MeshStandardMaterial({
    color,
    roughness: 0.86,
  });

  const plum = material(0x49324e);
  const paper = material(0xf4e5bf);
  const paperEdge = material(0xc4a879);
  const teal = material(0x316c61);
  const tealLight = material(0x5a9880);
  const tealDark = material(0x234b46);
  const coral = material(0xaf5147);
  const gold = material(0xe6b052);

  function box(name, width, height, depth, x, y, z, surface) {
    const mesh = new THREE.Mesh(
      new THREE.BoxGeometry(width, height, depth),
      surface,
    );
    mesh.name = name;
    mesh.position.set(x, y, z);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    gate.add(mesh);
    return mesh;
  }

  function cutout(parent, points, z, surface) {
    const shape = new THREE.Shape();
    shape.moveTo(...points[0]);
    for (let i = 1; i < points.length; i += 1) {
      shape.lineTo(...points[i]);
    }
    shape.closePath();

    const mesh = new THREE.Mesh(new THREE.ShapeGeometry(shape), surface);
    mesh.position.z = z;
    parent.add(mesh);
    return mesh;
  }

  // Die Sockel sind 0,65 m tief und ragen nicht in den Durchgang.
  for (const x of [-1.95, 1.95]) {
    const side = x < 0 ? 'Links' : 'Rechts';
    box(`Pfosten_${side}`, 0.50, 2.90, 0.54, x, 1.45, 0, paper);
    box(`Sockel_${side}`, 0.50, 0.16, 0.65, x, 0.08, 0, plum);
    box(`Manschette_${side}`, 0.50, 0.06, 0.60, x, 0.19, 0, paperEdge);

    // Zwei Farbflächen bilden die sichtbare Papierfalte am Pfosten.
    const face = new THREE.Group();
    face.position.set(x, 0, 0.271);
    gate.add(face);
    cutout(face, [
      [-0.205, 0.29], [0.07, 0.29], [0.07, 2.77], [-0.15, 2.86],
      [-0.205, 2.68],
    ], 0, teal);
    cutout(face, [
      [0.07, 0.29], [0.205, 0.45], [0.205, 2.57], [0.07, 2.77],
    ], 0, tealLight);
  }

  // Überleiste: 4,40 m breit, Oberkante bei 3,40 m.
  box('Ueberleiste', 4.40, 0.50, 0.56, 0, 3.15, 0, plum);
  box('Papierkante_unten', 4.40, 0.045, 0.60, 0, 2.9225, 0, paperEdge);
  box('Papierkante_oben', 4.40, 0.055, 0.60, 0, 3.3725, 0, paper);

  const front = new THREE.Group();
  front.name = 'Stirnseite';
  front.position.set(0, 3.1475, 0.281);
  gate.add(front);

  // Gefaltete Bänder flankieren die Blattzeichen.
  for (const side of [-1, 1]) {
    const mirrored = (points) => points.map(([x, y]) => [side * x, y]);
    cutout(front, mirrored([
      [0.51, -0.047], [0.68, 0.035], [1.93, 0.035], [2.12, -0.047],
    ]), 0, teal);
    cutout(front, mirrored([
      [0.68, 0.035], [1.93, 0.035], [2.12, 0.097], [0.80, 0.097],
    ]), 0, tealLight);
  }

  function addBookmark(x, ribbonMaterial) {
    const sign = new THREE.Group();
    sign.name = 'Blattzeichen';
    sign.position.x = x;
    front.add(sign);

    // Lesezeichen mit geknickter Ecke und eingeschnittenem Ende.
    cutout(sign, [
      [-0.137, 0.167], [0.092, 0.167], [0.137, 0.122],
      [0.137, -0.168], [0, -0.107], [-0.137, -0.168],
    ], 0.008, ribbonMaterial);
    cutout(sign, [
      [0.092, 0.167], [0.092, 0.122], [0.137, 0.122],
    ], 0.009, paperEdge);

    const tip = [0.078, 0.100];
    const base = [-0.068, -0.052];

    cutout(sign, [
      base, [-0.076, 0.011], [-0.041, 0.069], tip,
    ], 0.012, paper);
    cutout(sign, [
      base, [0.017, -0.043], [0.066, 0.006], tip,
    ], 0.012, tealDark);
    cutout(sign, [
      [-0.090, -0.081], [-0.097, -0.074],
      [0.050, 0.071], [0.057, 0.064],
    ], 0.013, tealLight);
  }

  if (variant === 'b') {
    addBookmark(-0.18, gold);
    addBookmark(0.18, coral);
  } else {
    addBookmark(0, gold);
  }

  return gate;
}
window.FALTBUCH_ASSETS.lesezeichentor = createFaltbuchBookmarkGate;
})();

// ---- fussnotenmarker.js (createFaltbuchFootnoteMarker) ----
(function () {
'use strict';
const THREE = window.THREE;
/**
 * Fußnotenmarker für Level 8 „Faltbuch“.
 * Maße: 0,55 × 0,95 × 0,55 m. Ursprung: unten mittig.
 * Vorderseite: +Z. Variante a zeigt nach +X, Variante b nach ±X.
 */
function createFaltbuchFootnoteMarker(variant = 'a') {
  const marker = new THREE.Group();
  marker.name = `Faltbuch-Fußnotenmarker-${variant === 'b' ? 'b' : 'a'}`;

  const stone = new THREE.MeshStandardMaterial({
    color: 0x343c40,
    roughness: 0.94,
  });
  const stoneCap = new THREE.MeshStandardMaterial({
    color: 0x535e61,
    roughness: 0.88,
  });
  const binding = new THREE.MeshStandardMaterial({
    color: 0x47362d,
    roughness: 0.82,
  });
  const brass = new THREE.MeshStandardMaterial({
    color: 0xa57943,
    roughness: 0.55,
    metalness: 0.35,
  });
  const paper = new THREE.MeshStandardMaterial({
    color: 0xffecc0,
    emissive: 0xffecc0,
    emissiveIntensity: 0.24,
    roughness: 0.92,
  });
  const fold = new THREE.MeshStandardMaterial({
    color: 0xc29a59,
    emissive: 0xc29a59,
    emissiveIntensity: 0.15,
    roughness: 0.90,
  });
  const ink = new THREE.MeshBasicMaterial({ color: 0x211a16 });
  const accent = new THREE.MeshBasicMaterial({ color: 0x795127 });

  function shapeFrom(points) {
    const shape = new THREE.Shape();
    shape.moveTo(...points[0]);
    for (let i = 1; i < points.length; i++) shape.lineTo(...points[i]);
    shape.closePath();
    return shape;
  }

  function addMesh(parent, geometry, material, name, castsShadow = false) {
    const mesh = new THREE.Mesh(geometry, material);
    mesh.name = name;
    mesh.castShadow = castsShadow;
    mesh.receiveShadow = true;
    parent.add(mesh);
    return mesh;
  }

  function addPlinth(width, chamfer, height, bottom, material, name) {
    const r = width / 2;
    const s = r - chamfer;
    const outline = shapeFrom([
      [-s, -r], [s, -r], [r, -s], [r, s],
      [s, r], [-s, r], [-r, s], [-r, -s],
    ]);
    const mesh = addMesh(
      marker,
      new THREE.ExtrudeGeometry(outline, { depth: height, bevelEnabled: false }),
      material,
      name,
      true,
    );
    mesh.rotation.x = -Math.PI / 2;
    mesh.position.y = bottom;
  }

  function addFaceShape(face, points, material, name, z = 0) {
    const mesh = addMesh(
      face,
      new THREE.ShapeGeometry(shapeFrom(points)),
      material,
      name,
    );
    mesh.position.z = z;
    return mesh;
  }

  function addArrow(face, y, direction, halfHeight) {
    const points = [
      [-0.168, -0.022], [0.041, -0.022], [0.041, -halfHeight],
      [0.168, 0], [0.041, halfHeight], [0.041, 0.022], [-0.168, 0.022],
    ].map(([x, dy]) => [x * direction, y + dy]);
    addFaceShape(face, points, ink, 'Wegpfeil', 0.003);
  }

  addPlinth(0.55, 0.044, 0.077, 0, stone, 'Sockel');
  addPlinth(0.46, 0.038, 0.053, 0.077, stoneCap, 'Sockelstufe');

  const post = addMesh(
    marker,
    new THREE.BoxGeometry(0.126, 0.466, 0.072),
    binding,
    'Pfosten',
    true,
  );
  post.position.y = 0.36;

  const collar = addMesh(
    marker,
    new THREE.BoxGeometry(0.16, 0.027, 0.106),
    brass,
    'Messingmanschette',
    true,
  );
  collar.position.y = 0.157;

  const boardY = 0.73;
  const boardDepth = 0.084;
  const boardOutline = shapeFrom([
    [-0.26, -0.22], [0.26, -0.22], [0.26, 0.143], [0.183, 0.22],
    [-0.183, 0.22], [-0.26, 0.143],
  ]);
  const board = addMesh(
    marker,
    new THREE.ExtrudeGeometry(boardOutline, {
      depth: boardDepth,
      bevelEnabled: false,
    }),
    binding,
    'Schildträger',
    true,
  );
  board.position.set(0, boardY, -boardDepth / 2);

  for (const side of [1, -1]) {
    const face = new THREE.Group();
    face.name = side === 1 ? 'Vorderseite' : 'Rückseite';
    face.position.set(0, boardY, side * (boardDepth / 2 + 0.002));
    if (side === -1) face.rotation.y = Math.PI;
    marker.add(face);

    addFaceShape(face, [
      [-0.236, -0.194], [0.236, -0.194], [0.236, 0.132],
      [0.175, 0.194], [-0.175, 0.194], [-0.236, 0.132],
    ], paper, 'Papierfläche');

    addFaceShape(face, [
      [0.175, 0.194], [0.175, 0.132], [0.236, 0.132],
    ], fold, 'Gefaltete Ecke', 0.002);

    const asterisk = [];
    for (let i = 0; i < 6; i++) {
      const arm = Math.PI / 2 + i * Math.PI / 3;
      for (const [angle, radius] of [
        [arm - 0.17, 0.027],
        [arm + 0.17, 0.027],
        [arm + Math.PI / 6, 0.011],
      ]) {
        asterisk.push([
          -0.15 + Math.cos(angle) * radius,
          0.131 + Math.sin(angle) * radius,
        ]);
      }
    }
    addFaceShape(face, asterisk, accent, 'Fußnotenstern', 0.003);
    addFaceShape(face, [
      [-0.108, 0.128], [0.126, 0.128],
      [0.126, 0.134], [-0.108, 0.134],
    ], accent, 'Fußnotenlinie', 0.003);

    // Pfeile auf der Rückseite spiegeln, damit ihre Weltrichtung gleich bleibt.
    if (variant === 'b') {
      addArrow(face, 0.029, side, 0.057);
      addArrow(face, -0.108, -side, 0.057);
    } else {
      addArrow(face, -0.041, side, 0.079);
    }
  }

  return marker;
}
window.FALTBUCH_ASSETS.fussnotenmarker = createFaltbuchFootnoteMarker;
})();

// ---- einbandblende.js (createFaltbuchSpawnScreen) ----
(function () {
'use strict';
const THREE = window.THREE;
function createFaltbuchSpawnScreen(variant = 'a') {
  const isB = variant === 'b';
  const screen = new THREE.Group();
  screen.name = `Faltbuch-Einbandblende-${isB ? 'b' : 'a'}`;

  const material = (color, roughness = 0.85) =>
    new THREE.MeshStandardMaterial({ color, roughness });

  const cover = material(0x493d34);
  const binding = material(0x2f2722);
  const tooling = material(0x806547);
  const paper = material(0xd4bb91);
  const paperLines = material(0xaa906a);
  const badgeRim = material(0xe7d6ad, 0.68);
  const team = material(isB ? 0x783eaa : 0x18355f, 0.7);

  function addMesh(name, geometry, surface, x, y, z) {
    const mesh = new THREE.Mesh(geometry, surface);
    mesh.name = name;
    mesh.position.set(x, y, z);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    screen.add(mesh);
    return mesh;
  }

  function box(name, width, height, depth, surface, x, y, z) {
    return addMesh(
      name,
      new THREE.BoxGeometry(width, height, depth),
      surface,
      x, y, z,
    );
  }

  // 12 m entlang X, 3 m entlang Y, 1,2 m entlang Z. Unterkante bei Y = 0.
  // Der durchgehende Buchblock schließt die Sichtachse in beiden Z-Richtungen.
  box('Sockelkante', 12, 0.18, 1.2, binding, 0, 0.09, 0);
  box('Seitenblock', 11.8, 2.64, 0.9, paper, 0, 1.5, 0);
  box('Oberkante', 12, 0.18, 1.2, binding, 0, 2.91, 0);
  box('Buchrücken', 0.38, 2.64, 1.12, binding, -5.78, 1.5, 0);

  for (let i = 0; i < 13; i++) {
    box('Seitenfuge', 0.014, 0.012, 0.86, paperLines, 5.9, 0.39 + i * 0.18, 0);
  }

  // Vier Segmente ergeben auf der Einbandfläche eine aufrechte Raute.
  const segments = isB ? 4 : 48;
  const rimGeometry = new THREE.CylinderGeometry(0.59, 0.59, 0.018, segments);
  const teamGeometry = new THREE.CylinderGeometry(0.49, 0.49, 0.026, segments);
  rimGeometry.rotateX(Math.PI / 2);
  teamGeometry.rotateX(Math.PI / 2);

  for (const side of [-1, 1]) {
    box('Buchdeckel', 11.78, 2.64, 0.12, cover, 0, 1.5, side * 0.5);

    for (const y of [0.43, 2.57]) {
      box('Waagerechte Prägelinie', 10.9, 0.022, 0.012, tooling, 0, y, side * 0.561);
    }

    for (const x of [-5.44, 5.44]) {
      box('Senkrechte Prägelinie', 0.022, 2.14, 0.012, tooling, x, 1.5, side * 0.561);
    }

    addMesh('Wappenrand', rimGeometry, badgeRim, 0, 1.5, side * 0.569);
    addMesh(
      isB ? 'Teamkennung – violette Raute' : 'Teamkennung – marineblauer Kreis',
      teamGeometry,
      team,
      0, 1.5, side * 0.585,
    );
  }

  return screen;
}
window.FALTBUCH_ASSETS.einbandblende = createFaltbuchSpawnScreen;
})();

// ---- kontrollring.js (createFaltbuchControlRing) ----
(function () {
'use strict';
const THREE = window.THREE;
function createFaltbuchControlRing(variant = 'a') {
  const innerRadius = 3.0;
  // 6 m Nenndurchmesser am Innenrand; mit 4 cm Strichbreite außen 6,08 m.
  const outerRadius = innerRadius + 0.04;
  const printHeight = 0.01;
  const fullTurn = Math.PI * 2;

  const ring = new THREE.Group();
  ring.name = 'Faltbuch-Kontrollring';
  ring.userData.collidable = false;

  function createPrint(name, color, sections, coverage, steps) {
    const positions = [];
    const indices = [];
    const sectionAngle = fullTurn / sections;

    for (let section = 0; section < sections; section++) {
      const start = (section - coverage / 2) * sectionAngle;
      const base = positions.length / 3;

      for (let step = 0; step <= steps; step++) {
        const angle = start + (step / steps) * coverage * sectionAngle;
        const x = Math.cos(angle);
        const z = -Math.sin(angle);

        positions.push(
          innerRadius * x, 0, innerRadius * z,
          outerRadius * x, 0, outerRadius * z,
        );

        if (step < steps) {
          const i = base + step * 2;
          indices.push(i, i + 1, i + 3, i, i + 3, i + 2);
        }
      }
    }

    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    geometry.setIndex(indices);

    const material = new THREE.MeshBasicMaterial({ color, toneMapped: false });
    const mesh = new THREE.Mesh(geometry, material);
    mesh.name = name;
    mesh.position.y = printHeight;
    mesh.userData.collidable = false;
    mesh.raycast = () => {}; // Der Aufdruck fängt keine Zeiger- oder Raycast-Treffer ab.

    return mesh;
  }

  const active = createPrint('Vollring', 0xffc533, 1, 1, 192);
  const inactive = createPrint('Gestrichelter Ring', 0xb39753, 24, 0.62, 8);
  ring.add(active, inactive);

  ring.userData.setAktiv = (aktiv) => {
    ring.userData.aktiv = Boolean(aktiv);
    active.visible = ring.userData.aktiv;
    inactive.visible = !ring.userData.aktiv;
  };

  ring.userData.setAktiv(variant !== 'b');
  return ring;
}
window.FALTBUCH_ASSETS.kontrollring = createFaltbuchControlRing;
})();

// ---- papierkarpfen.js (createFaltbuchPaperKoi) ----
(function () {
'use strict';
const THREE = window.THREE;
function createFaltbuchPaperKoi(variant = 'a') {
  const palette = variant === 'b'
    ? {
        paper: [246, 241, 220], wash: [167, 185, 150], ink: [94, 127, 99],
        folds: [0xc5d1ac, 0x9db88f, 0xe5e5c8, 0x6f9273],
        crease: 0x54745c, eye: 0x293b32,
      }
    : {
        paper: [250, 239, 218], wash: [236, 155, 137], ink: [183, 76, 63],
        folds: [0xf2ad92, 0xdb7e6d, 0xf8d8b8, 0xbb5e50],
        crease: 0x9f4e43, eye: 0x482c29,
      };

  // Ruhemaße in Metern (X/Y/Z): 5,2 × 2,1 × 2,4. Der Kopf zeigt nach +X.
  // Den äußeren Anker setzt das Level mittig über die Nordterrasse.
  const root = new THREE.Group();
  root.name = 'Faltbuch · Papierkarpfen';
  root.userData.collidable = false;

  const koi = new THREE.Group();
  koi.name = 'Papierkarpfen · Schwebepivot';
  root.add(koi);

  const lerp = (a, b, t) => a + (b - a) * t;
  const fract = (x) => x - Math.floor(x);
  const smooth = (a, b, x) => {
    const t = THREE.MathUtils.clamp((x - a) / (b - a), 0, 1);
    return t * t * (3 - 2 * t);
  };

  // Gedruckte, versetzte Schuppenbögen. Der Druck läuft an Kopf und Bauch aus.
  // Die Textur wird ohne Canvas, Bilddateien oder Netzabrufe erzeugt.
  function makePrint() {
    const width = 512;
    const height = 256;
    const pixels = new Uint8Array(width * height * 4);
    for (let j = 0; j < height; j++) {
      const v = (j + 0.5) / height;
      const row = v * 6;
      const q = 2 * fract(row) - 1;
      const bow = 0.5 * (1 - Math.sqrt(1 - q * q));
      const stagger = 0.5 * (Math.floor(row) % 2);
      const bellyFade = smooth(0.13, 0.32, v) * (1 - smooth(0.81, 0.94, v));

      for (let i = 0; i < width; i++) {
        const u = (i + 0.5) / width;
        const fade = bellyFade * smooth(0.15, 0.31, u) * (1 - smooth(0.73, 0.82, u));
        const cell = fract(u * 14 - stagger - bow + 0.5) - 0.5;
        const stroke = 1 - smooth(0.025, 0.065, Math.abs(cell));
        const grain = ((((Math.imul(i + 1, 73856093) ^ Math.imul(j + 1, 19349663)) >>> 8) & 255) / 255 - 0.5) * 9;
        const pixel = (j * width + i) * 4;
        for (let c = 0; c < 3; c++) {
          const base = lerp(palette.paper[c], palette.wash[c], fade * (0.47 + 0.20 * cell));
          pixels[pixel + c] = Math.round(THREE.MathUtils.clamp(
            lerp(base, palette.ink[c], fade * stroke * 0.86) + grain, 0, 255,
          ));
        }
        pixels[pixel + 3] = 255;
      }
    }
    const texture = new THREE.DataTexture(pixels, width, height, THREE.RGBAFormat);
    texture.colorSpace = THREE.SRGBColorSpace;
    texture.generateMipmaps = true;
    texture.minFilter = THREE.LinearMipmapLinearFilter;
    texture.magFilter = THREE.LinearFilter;
    texture.needsUpdate = true;
    return texture;
  }

  const paper = { roughness: 0.95, metalness: 0 };
  const bodyMaterial = new THREE.MeshStandardMaterial({ ...paper, map: makePrint() });
  const foldMaterials = palette.folds.map((color) =>
    new THREE.MeshStandardMaterial({ ...paper, color, side: THREE.DoubleSide }),
  );
  const creaseMaterial = new THREE.LineBasicMaterial({
    color: palette.crease, transparent: true, opacity: 0.52,
  });
  const markMaterial = new THREE.LineBasicMaterial({ color: palette.crease });

  function surface(name, positions, material, uvs) {
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    if (uvs) geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
    geometry.computeVertexNormals();
    const mesh = new THREE.Mesh(geometry, material);
    mesh.name = name;
    koi.add(mesh);
    return mesh;
  }

  function line(points, material = creaseMaterial) {
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.Float32BufferAttribute(points.flat(), 3));
    koi.add(new THREE.Line(geometry, material));
  }

  // Achtkantige Querschnitte: X, Mittelhöhe, Rücken-, Bauch- und Seitenradius.
  const profile = [
    [1, 0], [0.60, 0.73], [0, 1], [-0.60, 0.77],
    [-1, 0], [-0.60, -0.77], [0, -1], [0.60, -0.73],
  ];
  const sections = [
    [-1.96, 0.03, 0.15, 0.13, 0.13],
    [-1.40, 0.06, 0.38, 0.33, 0.30],
    [-0.70, 0.05, 0.66, 0.57, 0.56],
    [0.18, 0.05, 0.83, 0.72, 0.74],
    [1.02, 0.05, 0.74, 0.65, 0.69],
    [1.72, 0.08, 0.53, 0.50, 0.53],
    [2.24, 0.07, 0.28, 0.27, 0.30],
    [2.60, 0.045, 0, 0, 0],
  ];
  const rings = sections.map(([x, y, top, bottom, halfWidth]) =>
    profile.map(([ky, kz]) => [x, y + ky * (ky >= 0 ? top : bottom), kz * halfWidth]),
  );

  const bodyPositions = [];
  const bodyUVs = [];
  const flank = [];
  function bodyTriangle(a, b, c, positiveFlank) {
    for (const p of [a, b, c]) {
      bodyPositions.push(...p);
      bodyUVs.push((p[0] + 2.6) / 5.2, (p[1] + 1.05) / 2.1);
    }
    if (positiveFlank) flank.push([a, b, c]);
  }
  for (let i = 0; i < rings.length - 1; i++) {
    for (let j = 0; j < 8; j++) {
      const k = (j + 1) % 8;
      bodyTriangle(rings[i][j], rings[i][k], rings[i + 1][j], j < 4);
      if (i < rings.length - 2) {
        bodyTriangle(rings[i][k], rings[i + 1][k], rings[i + 1][j], j < 4);
      }
    }
  }
  for (let j = 0; j < 8; j++) {
    bodyTriangle([sections[0][0], sections[0][1], 0], rings[0][(j + 1) % 8], rings[0][j], false);
  }
  surface('Körper · bedruckte Papierfacetten', bodyPositions, bodyMaterial, bodyUVs);

  function foldedFin(name, outline, ridge, shades, creases = []) {
    const faces = foldMaterials.map(() => []);
    outline.forEach((p, i) => {
      faces[shades[i]].push(...p, ...outline[(i + 1) % outline.length], ...ridge);
    });
    faces.forEach((positions, i) => {
      if (positions.length) surface(`${name} · Falz ${i + 1}`, positions, foldMaterials[i]);
    });
    for (const i of creases) line([outline[i], ridge]);
  }

  foldedFin('Schwanzflosse oben', [
    [-1.85, 0.04, 0], [-1.97, 0.37, 0.03], [-2.60, 1.05, 0.04],
    [-2.53, 0.43, -0.035], [-2.27, 0.025, 0],
  ], [-2.22, 0.36, 0.14], [1, 0, 2, 1, 3], [2]);
  foldedFin('Schwanzflosse unten', [
    [-1.85, 0.04, 0], [-2.27, 0.025, 0], [-2.51, -0.45, 0.025],
    [-2.60, -1.05, -0.035], [-1.96, -0.30, -0.025],
  ], [-2.22, -0.34, -0.14], [3, 1, 2, 0, 1], [3]);
  foldedFin('Rückenflosse', [
    [0.80, 0.73, 0], [0.48, 1.02, 0.035], [0.06, 1.03, 0.025],
    [-0.74, 0.72, -0.015], [-0.94, 0.60, 0],
  ], [0.01, 0.88, 0.13], [0, 2, 0, 1, 3], [1, 3]);
  foldedFin('Afterflosse', [
    [-0.19, -0.62, 0], [-0.53, -0.87, 0.04],
    [-1.20, -0.54, -0.015], [-1.13, -0.37, 0],
  ], [-0.68, -0.57, -0.10], [0, 2, 1, 3], [1]);

  for (const side of [-1, 1]) {
    const mirror = ([x, y, z]) => [x, y, side * z];
    foldedFin('Brustflosse', [
      [1.13, -0.15, 0.61], [0.52, -0.40, 0.64],
      [-0.39, -0.83, 1.20], [0.29, -0.49, 1.06],
    ].map(mirror), mirror([0.36, -0.45, 0.86]), [3, 1, 2, 0], [2]);
  }

  // Augen und Kiemendruck folgen den Flanken statt auf einer Ebene zu schweben.
  function skinZ(x, y) {
    let z = 0;
    for (const [a, b, c] of flank) {
      const dx1 = b[0] - a[0], dy1 = b[1] - a[1];
      const dx2 = c[0] - a[0], dy2 = c[1] - a[1];
      const det = dx1 * dy2 - dx2 * dy1;
      if (Math.abs(det) < 1e-8) continue;
      const u = ((x - a[0]) * dy2 - (y - a[1]) * dx2) / det;
      const v = (dx1 * (y - a[1]) - dy1 * (x - a[0])) / det;
      if (u >= -1e-6 && v >= -1e-6 && u + v <= 1 + 1e-6) {
        z = Math.max(z, a[2] + u * (b[2] - a[2]) + v * (c[2] - a[2]));
      }
    }
    return z;
  }

  const eyeRim = new THREE.MeshStandardMaterial({ ...paper, color: 0xffedcc, side: THREE.DoubleSide });
  const pupil = new THREE.MeshStandardMaterial({ ...paper, color: palette.eye, side: THREE.DoubleSide });

  for (const side of [-1, 1]) {
    const onSkin = (x, y, offset) => [x, y, side * (skinZ(x, y) + offset)];

    function dot(name, cx, cy, rx, ry, offset, material) {
      const positions = [];
      const segments = 24;
      const rings = 4;
      const point = (r, j) => {
        const a = 2 * Math.PI * j / segments;
        return onSkin(cx + rx * r * Math.cos(a), cy + ry * r * Math.sin(a), offset);
      };
      for (let r = 0; r < rings; r++) {
        for (let j = 0; j < segments; j++) {
          const a = point(r / rings, j);
          const b = point((r + 1) / rings, j);
          const c = point((r + 1) / rings, j + 1);
          positions.push(...a, ...b, ...c);
          if (r > 0) positions.push(...a, ...c, ...point(r / rings, j + 1));
        }
      }
      surface(name, positions, material);
    }

    function stroke(a, b, c) {
      const points = [];
      for (let i = 0; i <= 28; i++) {
        const t = i / 28;
        const x = lerp(lerp(a[0], b[0], t), lerp(b[0], c[0], t), t);
        const y = lerp(lerp(a[1], b[1], t), lerp(b[1], c[1], t), t);
        points.push(onSkin(x, y, 0.012));
      }
      line(points, markMaterial);
    }

    stroke([1.36, 0.47], [0.91, 0.00], [1.41, -0.42]);
    stroke([2.12, -0.088], [2.37, -0.103], [2.54, 0.032]);
    dot('Augenring', 1.81, 0.245, 0.148, 0.127, 0.014, eyeRim);
    dot('Pupille', 1.84, 0.247, 0.091, 0.087, 0.023, pupil);
    dot('Lichtpunkt', 1.866, 0.279, 0.027, 0.024, 0.032, eyeRim);
  }

  // t in Sekunden. Nur der innere Pivot bewegt sich; der Level-Anker bleibt fest.
  root.userData.update = (t) => {
    if (!Number.isFinite(t)) return;
    koi.position.y = 0.09 * Math.sin(t * 0.83);
    koi.rotation.z = 0.028 * Math.sin(t * 0.71);
    koi.rotation.x = 0.037 * Math.sin(t * 0.59);
  };

  return root;
}
window.FALTBUCH_ASSETS.papierkarpfen = createFaltbuchPaperKoi;
})();

// ---- stehfaecher.js (createFaltbuchStandingFan) ----
(function () {
'use strict';
const THREE = window.THREE;
function createFaltbuchStandingFan(variant = 'a') {
  const root = new THREE.Group();
  root.name = 'Faltbuch · Stehfächer';
  const fan = new THREE.Group();
  const hubY = 0.95;
  fan.position.y = hubY;
  root.add(fan);

  const mat = (color) => new THREE.MeshStandardMaterial({
    color, roughness: 0.82, side: THREE.DoubleSide,
  });
  const oak = mat(0x815338), brass = mat(0xb78b4f);

  function cylinder(parent, top, bottom, height, material, y, z = 0, face = false) {
    const mesh = new THREE.Mesh(new THREE.CylinderGeometry(top, bottom, height, 32), material);
    mesh.position.set(0, y, z);
    if (face) mesh.rotation.x = Math.PI / 2;
    parent.add(mesh);
  }

  cylinder(root, 0.57, 0.7, 0.18, oak, 0.09);
  cylinder(root, 0.14, 0.23, 0.78, oak, 0.56);
  cylinder(root, 0.24, 0.24, 0.045, brass, 0.205);
  cylinder(fan, 0.2, 0.2, 0.19, oak, 0, 0.015, true);
  cylinder(fan, 0.105, 0.105, 0.025, brass, 0, 0.12, true);

  const span = 28, arc = Math.PI * 0.46;
  const xRadius = 3 / Math.sin(arc);
  const paper = [[], []], edging = [], ink = [];

  function point(r, u, lift) {
    const a = (2 * u / span - 1) * arc;
    const ridge = 1 - Math.abs(u % 2 - 1);
    return [
      r * xRadius * Math.sin(a),
      r * (4.2 - hubY) * Math.cos(a),
      r * (-0.17 + 0.49 * ridge) + lift,
    ];
  }

  function band(out, r0, r1, u0, u1, lift = 0) {
    const steps = Math.ceil((u1 - u0) * 4);
    const du = (u1 - u0) / steps;
    for (let i = 0; i < steps; i++) {
      const a = u0 + du * i, b = u0 + du * (i + 1);
      const p = point(r0, a, lift), q = point(r0, b, lift);
      const s = point(r1, a, lift), t = point(r1, b, lift);
      out.push(...p, ...q, ...t, ...p, ...t, ...s);
    }
  }

  for (let u = 0; u < span; u++) {
    band(paper[u % 2], 0.01, 1, u, u + 1);
    if (u % 2 === 0) band(edging, 0.035, 0.99, u, u + 0.06, 0.012);
    if (variant === 'b') {
      band(ink, 0.31, 0.89, u + 0.42, u + 0.50, 0.018);
      band(ink, 0.52, 0.92, u + 0.62, u + 0.67, 0.018);
    }
  }

  band(edging, 0.975, 1, 0, span, 0.012);
  band(edging, 0.035, 0.99, span - 0.06, span, 0.012);
  if (variant !== 'b') {
    for (const r of [0.40, 0.59, 0.78, 0.90]) {
      band(ink, r, r + 0.009, 0, span, 0.018);
    }
  }

  function surface(vertices, material) {
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.Float32BufferAttribute(vertices, 3));
    geometry.computeVertexNormals();
    fan.add(new THREE.Mesh(geometry, material));
  }

  surface(paper[0], mat(0xf4dfb2));
  surface(paper[1], mat(0xe7bc8b));
  surface(edging, oak);
  surface(ink, mat(0x34636b));

  // Optional pro Frame mit t in Sekunden aufrufen.
  root.userData.update = (t) => {
    fan.rotation.y = 0.045 * Math.sin(t * 0.65);
  };
  return root;
}
window.FALTBUCH_ASSETS.stehfaecher = createFaltbuchStandingFan;
})();

// ---- falzstreifen.js (createFaltbuchCreaseStrip) ----
(function () {
'use strict';
const THREE = window.THREE;
function createFaltbuchCreaseStrip(variant = 'a') {
  const length = 2;
  const height = 0.02;
  const width = 0.16;
  const dashed = variant === 'b';
  const segmentCount = dashed ? 5 : 1;
  const gap = dashed ? 0.125 : 0;
  const segmentLength = (length - (segmentCount - 1) * gap) / segmentCount;
  const noRaycast = () => {};

  // X: Länge, Y: Höhe, Z: Breite. Der Ursprung liegt mittig.
  const strip = new THREE.Group();
  strip.name = `FaltbuchFalzstreifen_${dashed ? 'b' : 'a'}`;
  strip.userData.collidable = false;
  strip.raycast = noRaycast;

  const geometry = new THREE.BoxGeometry(segmentLength, height, width);
  const material = new THREE.MeshStandardMaterial({
    color: 0x6d523d,
    roughness: 0.95,
  });

  for (let i = 0; i < segmentCount; i++) {
    const segment = new THREE.Mesh(geometry, material);
    segment.position.x = (i - (segmentCount - 1) / 2) * (segmentLength + gap);
    segment.userData.collidable = false;
    segment.raycast = noRaycast;
    strip.add(segment);
  }

  return strip;
}
window.FALTBUCH_ASSETS.falzstreifen = createFaltbuchCreaseStrip;
})();

// ---- regalwand.js (createFaltbuchBookshelf) ----
(function () {
'use strict';
const THREE = window.THREE;
// Bücherregal-Wand für Level 8 „Faltbuch“.
// Außenmaß: 3,6 × 3,2 × 0,34 m. Ursprung: unten mittig, Rückseite bei z = −0,17,
// Vorderseite (Buchrücken) nach +Z. Variante a: salbeigrüne Rücken, Variante b:
// korallrote Rücken. Kollisionsfrei (reine Kulisse an der Buchkante).
function createFaltbuchBookshelf(variant = 'a') {
  const isB = variant === 'b';
  const shelf = new THREE.Group();
  shelf.name = `Faltbuch-Regalwand-${isB ? 'b' : 'a'}`;

  const std = (color, roughness, metalness = 0) =>
    new THREE.MeshStandardMaterial({ color, roughness, metalness });
  const wood = std(0x5a4436, 0.86);
  const woodLight = std(0x8a6a4c, 0.84);
  const back = std(0x3a2c25, 0.94);
  const brass = std(0xc59a55, 0.45, 0.45);
  const cream = std(0xf0e4cc, 0.9);
  const sage = std(0x8ea78f, 0.86);
  const deepSage = std(0x5d7d6f, 0.84);
  const coral = std(0xd9796d, 0.84);
  const ochre = std(0xcf9f55, 0.86);
  const tan = std(0xb99d78, 0.88);

  const palette = isB
    ? [coral, coral, ochre, cream, tan, deepSage, coral, sage]
    : [sage, cream, deepSage, tan, ochre, coral, sage, cream];

  function box(parent, material, w, h, d, x, y, z) {
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), material);
    mesh.position.set(x, y, z);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    parent.add(mesh);
    return mesh;
  }

  function rng(seed) {
    let s = seed >>> 0;
    return () => {
      s = (Math.imul(s, 1664525) + 1013904223) >>> 0;
      return s / 4294967296;
    };
  }
  const rand = rng(isB ? 0x51b8 : 0xa73c);

  // --- Korpus -------------------------------------------------------------
  const W = 3.6, H = 3.2, D = 0.34;
  box(shelf, wood, W, 0.22, D + 0.02, 0, 0.11, 0);                 // Sockel
  box(shelf, back, W - 0.14, 2.82, 0.04, 0, 1.63, -0.15);          // Rückwand
  for (const s of [-1, 1]) {
    box(shelf, wood, 0.09, 2.9, D, s * (W / 2 - 0.045), 1.66, 0);  // Seitenwangen
    box(shelf, woodLight, 0.035, 2.74, 0.02, s * (W / 2 - 0.025), 1.66, 0.17); // Zierleiste
  }
  box(shelf, woodLight, W + 0.02, 0.06, D + 0.08, 0, 3.03, 0.04);  // Kranz
  box(shelf, wood, W + 0.14, 0.14, D + 0.06, 0, 3.13, 0);          // Abschlussbrett
  box(shelf, brass, W - 0.3, 0.02, 0.02, 0, 2.99, 0.215);          // Messingkante

  const shelves = [0.62, 1.18, 1.74, 2.30, 2.84];
  for (const y of shelves) box(shelf, woodLight, W - 0.18, 0.05, D - 0.04, 0, y, 0.01);

  // --- Buchreihen -----------------------------------------------------------
  function fillRow(y0, maxH, xStart, xEnd, density) {
    let x = xStart;
    while (x < xEnd - 0.07) {
      if (rand() > density) { x += 0.08 + rand() * 0.14; continue; }
      const w = 0.05 + rand() * 0.075;
      const h = maxH * (0.6 + rand() * 0.38);
      const d = 0.2 + rand() * 0.09;
      const mat = palette[Math.floor(rand() * palette.length)];
      const z = 0.02 + (0.3 - d) / 2;
      const lean = rand() < 0.07 ? (rand() < 0.5 ? -0.15 : 0.15) : 0;
      const book = box(shelf, mat, w, h, d, x + w / 2, y0 + h / 2, z);
      if (lean) {
        book.rotation.z = lean;
        book.position.x += Math.sign(lean) * 0.035;
        book.position.y = y0 + (h * Math.cos(lean) + w * Math.abs(Math.sin(lean))) / 2;
      } else if (rand() < 0.5) {
        // Rückenband / Titelstreifen
        const bandMat = rand() < 0.45 ? brass : cream;
        box(shelf, bandMat, w * 0.72, 0.032, 0.008, x + w / 2, y0 + h * (0.3 + rand() * 0.4), z + d / 2 + 0.004);
      }
      x += w + 0.006 + rand() * 0.03;
    }
  }
  fillRow(0.645, 0.44, -1.66, 1.66, 0.92);
  fillRow(1.205, 0.44, -1.66, 1.66, 0.86);
  fillRow(1.765, 0.44, -1.66, 1.66, 0.9);
  fillRow(2.325, 0.42, -1.66, 1.66, 0.84);

  // Unteres Fach: zwei liegende Stapel und ein Kasten.
  for (let i = 0; i < 3; i++) {
    box(shelf, palette[(i + (isB ? 0 : 2)) % palette.length], 0.5 - i * 0.05, 0.07, 0.3, -1.2 + (rand() - 0.5) * 0.06, 0.265 + i * 0.072, 0.02);
  }
  box(shelf, deepSage, 0.52, 0.3, 0.32, -0.45, 0.39, 0.0);
  box(shelf, brass, 0.06, 0.09, 0.02, -0.45, 0.4, 0.165);
  for (let i = 0; i < 2; i++) {
    box(shelf, palette[(i + (isB ? 3 : 1)) % palette.length], 0.46, 0.075, 0.3, 0.75 + i * 0.03, 0.28 + i * 0.078, 0.02);
  }
  box(shelf, cream, 0.34, 0.2, 0.26, 1.38, 0.33, 0.0);
  box(shelf, coral, 0.36, 0.04, 0.28, 1.38, 0.45, 0.0);

  // Oberes Fach: Globus, Stapel und ein kleines Lesezeichen.
  const globeY = 2.895;
  box(shelf, wood, 0.2, 0.035, 0.2, -1.08, globeY + 0.017, 0.02);
  const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.1, 8), brass);
  stem.position.set(-1.08, globeY + 0.08, 0.02); stem.castShadow = true; shelf.add(stem);
  const globe = new THREE.Mesh(new THREE.SphereGeometry(0.145, 14, 10), deepSage);
  globe.position.set(-1.08, globeY + 0.24, 0.02); globe.castShadow = true; globe.receiveShadow = true; shelf.add(globe);
  const meridian = new THREE.Mesh(new THREE.TorusGeometry(0.165, 0.012, 6, 18), brass);
  meridian.position.set(-1.08, globeY + 0.24, 0.02); meridian.rotation.y = 0.5; meridian.castShadow = true; shelf.add(meridian);

  for (let i = 0; i < 3; i++) {
    box(shelf, palette[(i + 1) % palette.length], 0.44 - i * 0.04, 0.065, 0.28, 0.75 - i * 0.02, globeY + 0.033 + i * 0.068, 0.02);
  }
  box(shelf, coral, 0.05, 0.24, 0.012, 0.9, globeY + 0.12, 0.168);
  box(shelf, cream, 0.16, 0.26, 0.16, 1.3, globeY + 0.13, 0.02);

  return shelf;
}
window.FALTBUCH_ASSETS.regalwand = createFaltbuchBookshelf;
})();

// ---- buecherstapel.js (createFaltbuchBookStack) ----
(function () {
'use strict';
const THREE = window.THREE;
// Bücherstapel für Level 8 „Faltbuch“: vier bis fünf überformatige Bücher,
// schief übereinander, mit Lesebändchen. Außenmaß ≈ 1,35 × 1,10 × 1,00 m.
// Ursprung: unten mittig. Variante a: salbei/ocker, Variante b: koralle/creme.
function createFaltbuchBookStack(variant = 'a') {
  const isB = variant === 'b';
  const stack = new THREE.Group();
  stack.name = `Faltbuch-Bücherstapel-${isB ? 'b' : 'a'}`;

  const std = (color, roughness, metalness = 0) =>
    new THREE.MeshStandardMaterial({ color, roughness, metalness });
  const cream = std(0xf3e8d2, 0.9);
  const pages = std(0xe6d8bc, 0.94);
  const sage = std(0x86a08a, 0.84);
  const deepSage = std(0x53746a, 0.82);
  const coral = std(0xd46f62, 0.82);
  const ochre = std(0xcf9f55, 0.84);
  const brass = std(0xc59a55, 0.42, 0.5);
  const wood = std(0x6b4f3b, 0.86);

  function rng(seed) {
    let s = seed >>> 0;
    return () => {
      s = (Math.imul(s, 1664525) + 1013904223) >>> 0;
      return s / 4294967296;
    };
  }
  const rand = rng(isB ? 0x3d91 : 0x7c2a);

  function add(parent, material, w, h, d, x, y, z) {
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), material);
    mesh.position.set(x, y, z);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    parent.add(mesh);
    return mesh;
  }

  // Ein Buch: zwei Deckel, Rücken, Seitenblock (Rücken lokal bei −Z, Schnitt +Z).
  function makeBook(width, depth, thickness, cover, accent) {
    const book = new THREE.Group();
    const lid = 0.028;
    add(book, cover, width, lid, depth, 0, lid / 2, 0);
    add(book, cover, width, lid, depth, 0, thickness - lid / 2, 0);
    add(book, cover, width, thickness, 0.045, 0, thickness / 2, -depth / 2 + 0.0225);
    add(book, pages, width - 0.07, thickness - lid * 2 + 0.004, depth - 0.07, 0, thickness / 2, 0.022);
    // Zierbänder auf dem Rücken
    add(book, accent, width * 0.82, 0.022, 0.012, 0, thickness * 0.3, -depth / 2 - 0.006);
    add(book, accent, width * 0.82, 0.022, 0.012, 0, thickness * 0.72, -depth / 2 - 0.006);
    add(book, cream, width * 0.42, thickness * 0.32, 0.012, 0, thickness / 2, -depth / 2 - 0.006);
    return book;
  }

  const covers = isB ? [coral, ochre, deepSage, sage, coral] : [sage, coral, ochre, deepSage, sage];
  const accents = isB ? [brass, cream, brass, cream, brass] : [cream, brass, cream, brass, cream];
  const sizes = [
    [1.26, 0.94, 0.19],
    [1.14, 0.86, 0.17],
    [1.04, 0.8, 0.16],
    [0.9, 0.68, 0.14],
    [0.74, 0.56, 0.12],
  ];
  const turns = isB ? [0.06, -0.3, 0.22, -0.42, 0.62] : [0.06, -0.26, 0.3, -0.38, 0.5];
  const shifts = isB ? [-0.02, 0.07, -0.05, 0.08, -0.1] : [-0.02, -0.06, 0.06, -0.07, 0.09];

  let y = 0;
  for (let i = 0; i < sizes.length; i++) {
    const [w, d, t] = sizes[i];
    const book = makeBook(w, d, t, covers[i], accents[i]);
    book.position.set(shifts[i], y, (rand() - 0.5) * 0.08);
    book.rotation.y = turns[i];
    stack.add(book);
    y += t + 0.004;
  }

  // Lesebändchen aus dem obersten Buch, über den Stapel hängend.
  const topTurn = turns[turns.length - 1];
  const rb = add(stack, coral, 0.06, 0.012, 0.42, shifts[shifts.length - 1] + 0.2, y - 0.01, 0.18);
  rb.rotation.y = topTurn + 0.18;
  const rbDrop = add(stack, coral, 0.06, 0.34, 0.012, shifts[shifts.length - 1] + 0.2 + Math.sin(topTurn + 0.18) * 0.4, y - 0.18, 0.38);
  rbDrop.rotation.y = topTurn + 0.18;
  rbDrop.rotation.x = 0.12;

  // Kleine Messing-Leseklammer obenauf + Notizzettel.
  const note = add(stack, wood, 0.3, 0.012, 0.22, -0.24, y + 0.006, -0.06);
  note.rotation.y = -0.35;
  add(stack, cream, 0.26, 0.008, 0.19, -0.24, y + 0.016, -0.06).rotation.y = -0.35;

  return stack;
}
window.FALTBUCH_ASSETS.buecherstapel = createFaltbuchBookStack;
})();

// ---- tintenfass.js (createFaltbuchInkwell) ----
(function () {
'use strict';
const THREE = window.THREE;
// Überdimensionales Tintenfass mit Federkiel für Level 8 „Faltbuch“.
// Außenmaß ≈ 1,35 × 1,65 × 1,35 m (mit Kiel bis ≈ 2,35 m). Ursprung: unten mittig.
// Variante a: kohlschwarzes Glas, Creme-Feder mit Korallspitze, Kiel nach rechts.
// Variante b: petrolfarbenes Glas, Salbeifeder mit Cremespitze, Kiel nach links.
function createFaltbuchInkwell(variant = 'a') {
  const isB = variant === 'b';
  const inkwell = new THREE.Group();
  inkwell.name = `Faltbuch-Tintenfass-${isB ? 'b' : 'a'}`;

  const std = (color, roughness, metalness = 0, flat = false) =>
    new THREE.MeshStandardMaterial({ color, roughness, metalness, flatShading: flat });
  const glass = std(isB ? 0x1f4a4c : 0x1c2c33, 0.22, 0.25);
  const ink = std(0x0b1418, 0.12, 0.3);
  const brass = std(0xc59a55, 0.38, 0.6);
  const wood = std(0x6b4f3b, 0.86);
  const label = std(0xf1e6cf, 0.9);
  const inkMark = std(0x33282a, 0.8);
  const vane = std(isB ? 0x9db69a : 0xf3ead6, 0.88, 0, true);
  const tip = std(isB ? 0xf3ead6 : 0xd9796d, 0.86, 0, true);

  const featherMat = vane.clone();
  featherMat.side = THREE.DoubleSide;
  const tipMat = tip.clone();
  tipMat.side = THREE.DoubleSide;

  function add(mesh, x, y, z) {
    mesh.position.set(x, y, z);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    inkwell.add(mesh);
    return mesh;
  }

  // --- Untersetzer -----------------------------------------------------------
  add(new THREE.Mesh(new THREE.CylinderGeometry(0.64, 0.68, 0.07, 24), wood), 0, 0.035, 0);
  add(new THREE.Mesh(new THREE.CylinderGeometry(0.56, 0.56, 0.03, 24), brass), 0, 0.085, 0);

  // --- Glasflasche (Lathe-Profil) -------------------------------------------
  const profile = [
    new THREE.Vector2(0.34, 0.0),
    new THREE.Vector2(0.5, 0.04),
    new THREE.Vector2(0.58, 0.3),
    new THREE.Vector2(0.56, 0.56),
    new THREE.Vector2(0.44, 0.8),
    new THREE.Vector2(0.31, 0.94),
    new THREE.Vector2(0.29, 1.05),
  ];
  add(new THREE.Mesh(new THREE.LatheGeometry(profile, 18), glass), 0, 0.1, 0);
  // Glanzkanten: zwei dünne Facettenringe
  add(new THREE.Mesh(new THREE.CylinderGeometry(0.585, 0.585, 0.05, 18), brass), 0, 0.42, 0);
  add(new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.36, 0.09, 18), brass), 0, 1.16, 0);
  add(new THREE.Mesh(new THREE.CylinderGeometry(0.27, 0.27, 0.02, 18), ink), 0, 1.2, 0);

  // --- Etikett mit Stern und Tintenstrichen ----------------------------------
  const lab = add(new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.42, 0.03), label), 0, 0.56, 0.54);
  lab.rotation.x = -0.14;
  for (const s of [-1, 1]) {
    const bar = add(new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.022, 0.012), inkMark), 0, 0.48 + (s < 0 ? 0 : 0.07), 0.562);
    bar.rotation.x = -0.14;
  }
  for (const ang of [0, Math.PI / 3, -Math.PI / 3]) {
    const ray = add(new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.03, 0.012), inkMark), 0, 0.62, 0.566);
    ray.rotation.x = -0.14;
    ray.rotation.z = ang;
  }

  // --- Federkiel ---------------------------------------------------------------
  const quill = new THREE.Group();
  quill.position.set(0, 1.12, 0);
  quill.rotation.z = isB ? 0.3 : -0.3;
  quill.rotation.x = -0.12;
  inkwell.add(quill);

  const shape = (len, wid) => {
    const s = new THREE.Shape();
    s.moveTo(0, 0);
    s.bezierCurveTo(wid * 0.95, len * 0.16, wid * 1.05, len * 0.62, 0, len);
    s.bezierCurveTo(-wid * 1.05, len * 0.62, -wid * 0.95, len * 0.16, 0, 0);
    return s;
  };
  const vaneGeo = new THREE.ShapeGeometry(shape(1.25, 0.34), 14);
  const vaneMesh = new THREE.Mesh(vaneGeo, featherMat);
  vaneMesh.position.y = 0.26;
  vaneMesh.castShadow = true;
  quill.add(vaneMesh);
  // Spitzenstück (oberes Viertel) in Akzentfarbe, leicht davor
  const tipShape = shape(0.34, 0.2);
  const tipMesh = new THREE.Mesh(new THREE.ShapeGeometry(tipShape, 10), tipMat);
  tipMesh.position.set(0, 1.2, 0.004);
  tipMesh.castShadow = true;
  quill.add(tipMesh);
  // Kiel (Schaft)
  const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.026, 1.62, 6), label);
  shaft.position.y = 0.79;
  shaft.castShadow = true;
  quill.add(shaft);
  // Federschäfte (dünne Rippen) auf der Fahne
  for (const s of [-1, 1]) {
    const rib = new THREE.Mesh(new THREE.BoxGeometry(0.012, 0.98, 0.008), label);
    rib.position.set(s * 0.17, 0.72, 0.006);
    rib.rotation.z = -s * 0.2;
    quill.add(rib);
  }

  return inkwell;
}
window.FALTBUCH_ASSETS.tintenfass = createFaltbuchInkwell;
})();

// ---- papierlaterne.js (createFaltbuchPaperLantern) ----
(function () {
'use strict';
const THREE = window.THREE;
// Faltlaterne auf Pfosten für Level 8 „Faltbuch“: warme Lichtinsel an Wegen und
// Toren. Außenmaß ≈ 1,05 × 3,5 × 1,05 m. Ursprung: unten mittig.
// Variante a: Akkordeon-Laube in Warmweiß (Korallquaste), Variante b: gefaltete
// Rautenlaterne (Salbeiquaste). Die Papierfläche leuchtet emissiv und bleibt
// von der Papierkorn-Textur des Builders ausgenommen.
function createFaltbuchPaperLantern(variant = 'a') {
  const isB = variant === 'b';
  const group = new THREE.Group();
  group.name = `Faltbuch-Papierlaterne-${isB ? 'b' : 'a'}`;

  const std = (color, roughness, metalness = 0, flat = false) =>
    new THREE.MeshStandardMaterial({ color, roughness, metalness, flatShading: flat });
  const wood = std(0x5a4436, 0.86);
  const woodLight = std(0x8a6a4c, 0.84);
  const stone = std(0xe9dcc4, 0.92);
  const brass = std(0xc59a55, 0.38, 0.6);
  const accent = std(isB ? 0x86a08a : 0xd9796d, 0.84);
  const glow = new THREE.MeshStandardMaterial({
    color: isB ? 0xfff0c8 : 0xffe0a8,
    emissive: isB ? 0xffbe6a : 0xffb056,
    emissiveIntensity: isB ? 0.62 : 0.68,
    roughness: 0.82,
    flatShading: true,
  });

  function add(mesh, parent, x, y, z) {
    mesh.position.set(x, y, z);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    parent.add(mesh);
    return mesh;
  }

  // --- Sockel und Pfosten ------------------------------------------------------
  add(new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.36, 0.12, 6), stone), group, 0, 0.06, 0);
  add(new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.27, 0.1, 6), wood), group, 0, 0.17, 0);
  add(new THREE.Mesh(new THREE.BoxGeometry(0.11, 2.5, 0.11), wood), group, 0, 1.47, 0);
  add(new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.06, 0.15), brass), group, 0, 0.56, 0);
  add(new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.06, 0.15), brass), group, 0, 2.32, 0);
  // Kranz + Spitze
  add(new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.07, 0.2), woodLight), group, 0, 2.73, 0);
  add(new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.26, 4), brass), group, 0, 2.9, 0).rotation.y = Math.PI / 4;

  // Ausleger mit Strebe zum Pfosten (Laterne hängt bei x = +0,46)
  add(new THREE.Mesh(new THREE.BoxGeometry(0.84, 0.07, 0.07), wood), group, 0.26, 2.62, 0);
  const strut = add(new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.52, 0.05), woodLight), group, 0.17, 2.4, 0);
  strut.rotation.z = 0.72;
  add(new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.08, 0.1), brass), group, 0.56, 2.6, 0);
  add(new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.12, 6), brass), group, 0.56, 2.5, 0);

  // --- Laternenkörper -----------------------------------------------------------
  const lantern = new THREE.Group();
  lantern.position.set(0.56, 2.08, 0);
  group.add(lantern);

  let shapePts;
  if (isB) {
    // gefaltete Rautenlaterne (4-seitig)
    shapePts = [
      new THREE.Vector2(0.03, -0.46),
      new THREE.Vector2(0.2, -0.24),
      new THREE.Vector2(0.3, 0.0),
      new THREE.Vector2(0.2, 0.24),
      new THREE.Vector2(0.03, 0.46),
    ];
  } else {
    // Akkordeon-Laube: Zickzack-Profil
    shapePts = [];
    const n = 9;
    for (let i = 0; i < n; i++) {
      const t = i / (n - 1);
      const y = -0.36 + t * 0.72;
      const bulge = Math.sin(Math.PI * (0.08 + t * 0.84));
      const r = (i % 2 === 0 ? 0.19 : 0.35) * bulge + 0.06;
      shapePts.push(new THREE.Vector2(r, y));
    }
  }
  const lathe = new THREE.Mesh(new THREE.LatheGeometry(shapePts, isB ? 4 : 8), glow);
  lathe.castShadow = false;
  lathe.receiveShadow = false;
  if (isB) lathe.rotation.y = Math.PI / 4;
  lantern.add(lathe);

  // Kappen oben/unten
  add(new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.13, 0.06, 8), wood), lantern, 0, isB ? 0.48 : 0.39, 0);
  add(new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.07, 0.05, 8), wood), lantern, 0, isB ? -0.48 : -0.39, 0);
  // Quaste
  add(new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.08, 6), accent), lantern, 0, (isB ? -0.54 : -0.45), 0);
  add(new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.05, 0.3, 6), accent), lantern, 0, (isB ? -0.73 : -0.64), 0);

  return group;
}
window.FALTBUCH_ASSETS.papierlaterne = createFaltbuchPaperLantern;
})();

// ---- papierbaum.js (createFaltbuchPopUpTree) ----
(function () {
'use strict';
const THREE = window.THREE;
// Pop-up-Origami-Baum für Level 8 „Faltbuch“: geknickter Stamm, drei gefaltete
// Kronenstufen. Außenmaß ≈ 2,2 × 3,1 × 2,2 m. Ursprung: unten mittig auf einer
// flachen Papierlasche. Variante a: Salbeigrün, Variante b: Korallblüte.
function createFaltbuchPopUpTree(variant = 'a') {
  const isB = variant === 'b';
  const tree = new THREE.Group();
  tree.name = `Faltbuch-PopUp-Baum-${isB ? 'b' : 'a'}`;

  const std = (color, roughness, flat = false) =>
    new THREE.MeshStandardMaterial({ color, roughness, flatShading: flat });
  const paper = std(0xf1e6cf, 0.92);
  const crease = std(isB ? 0xd9796d : 0x86a08a, 0.88);
  const bark = std(0x9a7a5c, 0.88, true);
  const crownA = std(isB ? 0xd9796d : 0x7f9c7c, 0.86, true);
  const crownB = std(isB ? 0xe8a48e : 0x9db692, 0.86, true);
  const crownC = std(isB ? 0xc4635a : 0x64836f, 0.86, true);
  const bud = std(0xf7eedb, 0.9, true);

  function add(mesh, x, y, z) {
    mesh.position.set(x, y, z);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    tree.add(mesh);
    return mesh;
  }

  // Papierlasche am Boden (Pop-up-Sockel) mit Falzlinien
  add(new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.05, 1.5), paper), 0, 0.025, 0).rotation.y = Math.PI / 4;
  for (const s of [-1, 1]) {
    const line = add(new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.012, 0.05), crease), 0, 0.058, 0);
    line.rotation.y = Math.PI / 4;
    line.position.set(s * 0.16, 0.058, -s * 0.16);
  }

  // Geknickter Stamm: drei sich verjüngende Segmente
  const trunkMat = bark;
  const seg1 = add(new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.24, 0.95, 6), trunkMat), 0, 0.52, 0);
  seg1.rotation.y = 0.3;
  const seg2 = add(new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.16, 0.85, 6), trunkMat), 0.05, 1.32, 0.02);
  seg2.rotation.z = -0.09;
  const seg3 = add(new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.11, 0.8, 6), trunkMat), 0.12, 2.0, 0.0);
  seg3.rotation.z = -0.14;
  // Wurzelknoten
  add(new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.34, 0.12, 6), trunkMat), 0, 0.11, 0);

  // Drei gefaltete Kronenstufen (6-seitige Pyramiden, jeweils versetzt gedreht)
  const tier = (radius, height, y, mat, rot, x) => {
    const cone = add(new THREE.Mesh(new THREE.ConeGeometry(radius, height, 6), mat), x, y, 0);
    cone.rotation.y = rot;
    return cone;
  };
  // untere Stufe (breit, dunkler)
  tier(1.12, 0.72, 1.24, crownC, 0.0, 0.02);
  tier(0.98, 0.56, 1.42, crownB, 0.52, 0.03);
  // mittlere Stufe
  tier(0.82, 0.66, 1.86, crownA, 0.26, 0.07);
  tier(0.68, 0.5, 2.02, crownB, 0.78, 0.08);
  // obere Stufe
  tier(0.54, 0.72, 2.5, crownA, 0.52, 0.12);
  tier(0.4, 0.52, 2.66, crownC, 0.0, 0.12);
  // Knospe an der Spitze
  add(new THREE.Mesh(new THREE.OctahedronGeometry(0.11, 0), bud), 0.13, 2.94, 0);

  return tree;
}
window.FALTBUCH_ASSETS.papierbaum = createFaltbuchPopUpTree;
})();

// ---- papierkranich.js (createFaltbuchPaperCrane) ----
(function () {
'use strict';
const THREE = window.THREE;
// Origami-Kranich für Level 8 „Faltbuch“.
// Varianten a/b: Kranich auf Messingstab mit Sechsecksockel (≈ 0,95 × 1,75 × 0,75 m),
// Ursprung unten mittig, Blick nach +X. Variante a: Creme mit Korallflügelspitzen,
// Variante b: Salbei mit Cremespitzen.
// Varianten c/d: Mobil-Variante ohne Sockel (Ursprung in Körpermitte, dünner Faden
// nach oben) – für das schwebende Kranichmobil über dem Fächerplatz.
function createFaltbuchPaperCrane(variant = 'a') {
  const isMobile = variant === 'c' || variant === 'd';
  const isB = variant === 'b' || variant === 'd';
  const group = new THREE.Group();
  group.name = `Faltbuch-Papierkranich-${variant}`;

  const std = (color, roughness, flat = false, side = false) => {
    const m = new THREE.MeshStandardMaterial({ color, roughness, flatShading: flat });
    if (side) m.side = THREE.DoubleSide;
    return m;
  };
  const bodyMat = std(isB ? 0x9db69a : 0xf3ead6, 0.88, true);
  const wingMat = std(isB ? 0x9db69a : 0xf3ead6, 0.88, true, true);
  const tipMat = std(isB ? 0xf3ead6 : 0xd9796d, 0.86, true, true);
  const brass = std(0xc59a55, 0.38, false);
  brass.metalness = 0.6;
  const stone = std(isB ? 0x86a08a : 0xe9dcc4, 0.9, false, false);
  const thread = std(0xf3ead6, 0.9, false);

  function add(mesh, parent, x, y, z) {
    mesh.position.set(x, y, z);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    parent.add(mesh);
    return mesh;
  }

  // Dreieck aus drei Punkten (nicht-indiziert, flach)
  function triGeo(points) {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(points.flat()), 3));
    g.computeVertexNormals();
    return g;
  }
  function addTri(parent, mat, a, b, c) {
    const mesh = new THREE.Mesh(triGeo([a, b, c]), mat);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    parent.add(mesh);
    return mesh;
  }
  const lerp3 = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];

  const crane = new THREE.Group();
  crane.name = 'Kranich';
  group.add(crane);

  // Körper: gestauchtes Oktaeder (gefalteter Rumpf)
  const body = add(new THREE.Mesh(new THREE.OctahedronGeometry(0.26, 0), bodyMat), crane, 0, 0, 0);
  body.scale.set(1.75, 0.6, 0.82);
  // Brustfalte
  const chest = add(new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.34, 4), bodyMat), crane, 0.26, 0.05, 0);
  chest.rotation.z = -1.9;
  chest.scale.set(1, 1, 0.85);

  // Flügel: zwei große Dreieckssegel mit Akzent-Spitze
  for (const s of [-1, 1]) {
    const A = [0.3, 0.05, s * 0.07];
    const B = [-0.32, 0.05, s * 0.07];
    const C = [-0.06, 0.74, s * 0.56];
    addTri(crane, wingMat, A, B, C);
    // Spitzendreieck (oberes Drittel) in Akzentfarbe, minimal versetzt
    const off = s * 0.006;
    const A2 = lerp3(A, C, 0.6), A2o = [A2[0], A2[1], A2[2] + off];
    const B2 = lerp3(B, C, 0.6), B2o = [B2[0], B2[1], B2[2] + off];
    const Co = [C[0], C[1], C[2] + off];
    addTri(crane, tipMat, A2o, B2o, Co);
    // Untere Faltkante (Rückseite des Flügels)
    const D = [-0.08, 0.02, s * 0.42];
    addTri(crane, wingMat, A, D, C);
  }

  // Hals mit Kopf und Schwanz
  const neck = add(new THREE.Mesh(new THREE.ConeGeometry(0.1, 0.74, 4), bodyMat), crane, 0.46, 0.3, 0);
  neck.rotation.z = -0.82;
  neck.scale.set(1, 1, 0.62);
  const head = add(new THREE.Mesh(new THREE.ConeGeometry(0.07, 0.32, 4), bodyMat), crane, 0.83, 0.52, 0);
  head.rotation.z = -2.05;
  head.scale.set(1, 1, 0.62);
  const tail = add(new THREE.Mesh(new THREE.ConeGeometry(0.1, 0.62, 4), bodyMat), crane, -0.46, 0.28, 0);
  tail.rotation.z = 0.86;
  tail.scale.set(1, 1, 0.55);

  if (isMobile) {
    // Mobil: Ursprung in Körpermitte, Faden nach oben
    crane.position.set(0, 0, 0);
    add(new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.55, 4), thread), group, 0, 0.62, 0);
    return group;
  }

  // Ständer: Sechsecksockel + Messingstab bis unter den Rumpf
  add(new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.34, 0.08, 6), stone), group, 0, 0.04, 0);
  add(new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.24, 0.07, 6), brass), group, 0, 0.115, 0);
  add(new THREE.Mesh(new THREE.CylinderGeometry(0.026, 0.034, 1.02, 8), brass), group, 0, 0.63, 0);
  crane.position.set(0, 1.24, 0);

  return group;
}
window.FALTBUCH_ASSETS.papierkranich = createFaltbuchPaperCrane;
})();

// ---- papiergras.js (createFaltbuchPaperGrass) ----
(function () {
'use strict';
const THREE = window.THREE;
// Gefaltetes Papiergras für Level 8 „Faltbuch“ – ein einzelnes Mesh (nicht-
// indiziert, Vertexfarben), gedacht als InstancedMesh-Streuung an Kanten,
// Fugen, Wegrainen und Baumfüßen. Höhe ≈ 0,58 m, Ursprung unten mittig.
// Die Vertexfarben sind bewusst nahe Weiß/helles Salbei, damit die Instanzfarbe
// (InstancedMesh.setColorAt) sie pro Exemplar tönen kann.
function createFaltbuchPaperGrass(variant = 'a') {
  const blades = 9;
  const pos = [];
  const col = [];
  let seed = variant === 'b' ? 0x2f6d : 0x91c3;
  function rnd() {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  }
  const base = [0.66, 0.74, 0.62];
  const tip = [0.98, 0.95, 0.84];
  for (let i = 0; i < blades; i++) {
    const ang = (i / blades) * Math.PI * 2 + rnd() * 0.5;
    const r0 = 0.04 + rnd() * 0.08;
    const h = 0.34 + rnd() * 0.26;
    const lean = 0.12 + rnd() * 0.3;
    const half = 0.035 + rnd() * 0.03;
    const dirX = Math.cos(ang), dirZ = Math.sin(ang);
    const px = -dirZ, pz = dirX;
    const bx = dirX * r0, bz = dirZ * r0;
    // Blattspitze nach außen geneigt
    const tx = bx + dirX * lean, ty = h, tz = bz + dirZ * lean;
    // Fußpunkte links/rechts
    const lx = bx - px * half, lz = bz - pz * half;
    const rx = bx + px * half, rz = bz + pz * half;
    pos.push(lx, 0, lz, rx, 0, rz, tx, ty, tz);
    const k = 0.86 + rnd() * 0.14;
    col.push(base[0] * k, base[1] * k, base[2] * k, base[0] * k, base[1] * k, base[2] * k, tip[0], tip[1], tip[2]);
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(pos), 3));
  geo.setAttribute('color', new THREE.BufferAttribute(new Float32Array(col), 3));
  geo.computeVertexNormals();

  const mat = new THREE.MeshStandardMaterial({
    vertexColors: true,
    roughness: 0.95,
    metalness: 0.0,
    side: THREE.DoubleSide,
  });
  mat.name = 'Faltbuch_Papiergras';

  const mesh = new THREE.Mesh(geo, mat);
  mesh.name = `Faltbuch-Papiergras-${variant === 'b' ? 'b' : 'a'}`;
  mesh.castShadow = false;
  mesh.receiveShadow = true;
  return mesh;
}
window.FALTBUCH_ASSETS.papiergras = createFaltbuchPaperGrass;
})();

// ---- faltpavillon.js (createFaltbuchFoldPavilion) ----
(function () {
'use strict';
const THREE = window.THREE;
// Pop-up-Pavillon für Level 8 „Faltbuch“: gestufter Papiersockel, vier Pfosten,
// zweistufiges Origami-Dach mit Laterne, Wimpelkette und aufgeschlagenem Buch
// im Inneren. Außenmaß ≈ 6,3 × 6,4 × 6,3 m. Ursprung unten mittig. Kollisionsfrei.
// Variante a: salbeigrünes Dach, Korallknauf. Variante b: korallrotes Dach,
// Salbeiknauf.
function createFaltbuchFoldPavilion(variant = 'a') {
  const isB = variant === 'b';
  const pav = new THREE.Group();
  pav.name = `Faltbuch-Faltpavillon-${isB ? 'b' : 'a'}`;

  const std = (color, roughness, metalness = 0, flat = false, side = false) => {
    const m = new THREE.MeshStandardMaterial({ color, roughness, metalness, flatShading: flat });
    if (side) m.side = THREE.DoubleSide;
    return m;
  };
  const cream = std(0xf1e6cf, 0.92);
  const wood = std(0x5a4436, 0.86);
  const woodLight = std(0x8a6a4c, 0.84);
  const brass = std(0xc59a55, 0.4, 0.55);
  const roofA = std(isB ? 0xc9615a : 0x53746a, 0.84, 0, true);
  const roofB = std(isB ? 0xe8a48e : 0x8ea78f, 0.84, 0, true);
  const accentA = std(isB ? 0x86a08a : 0xd9796d, 0.82);
  const accentB = std(isB ? 0xf1e6cf : 0xcf9f55, 0.84);
  const glow = new THREE.MeshStandardMaterial({
    color: 0xffe2ae, emissive: 0xffb45c, emissiveIntensity: 0.62, roughness: 0.82, flatShading: true,
  });
  const flagA = std(isB ? 0x86a08a : 0xd9796d, 0.88, 0, false, true);
  const flagB = std(isB ? 0xf1e6cf : 0x86a08a, 0.88, 0, false, true);

  function add(parent, material, w, h, d, x, y, z, ry = 0) {
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), material);
    mesh.position.set(x, y, z);
    mesh.rotation.y = ry;
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    parent.add(mesh);
    return mesh;
  }
  function addMesh(parent, mesh, x, y, z) {
    mesh.position.set(x, y, z);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    parent.add(mesh);
    return mesh;
  }

  // --- Gestufter Papiersockel -------------------------------------------------
  add(pav, cream, 4.6, 0.22, 4.6, 0, 0.11, 0);
  add(pav, roofB, 4.0, 0.2, 4.0, 0, 0.32, 0);
  add(pav, cream, 3.7, 0.14, 3.7, 0, 0.49, 0);
  // Zierlinien an den Sockelkanten
  for (const s of [-1, 1]) {
    add(pav, accentA, 4.62, 0.05, 0.06, 0, 0.2, s * 2.29);
    add(pav, accentA, 0.06, 0.05, 4.62, s * 2.29, 0.2, 0);
  }

  // --- Pfosten und Ringbalken ---------------------------------------------------
  const TOP = 3.62;
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      add(pav, wood, 0.17, TOP - 0.56, 0.17, sx * 1.42, (TOP + 0.56) / 2, sz * 1.42);
      add(pav, brass, 0.22, 0.09, 0.22, sx * 1.42, 0.62, sz * 1.42);
      add(pav, brass, 0.2, 0.08, 0.2, sx * 1.42, TOP - 0.1, sz * 1.42);
    }
  }
  add(pav, woodLight, 3.1, 0.14, 0.14, 0, TOP, 1.42);
  add(pav, woodLight, 3.1, 0.14, 0.14, 0, TOP, -1.42);
  add(pav, woodLight, 0.14, 0.14, 3.1, 1.42, TOP, 0);
  add(pav, woodLight, 0.14, 0.14, 3.1, -1.42, TOP, 0);

  // --- Zweistufiges Origami-Dach -------------------------------------------------
  const roof1 = addMesh(pav, new THREE.Mesh(new THREE.ConeGeometry(3.2, 1.5, 8), roofA), 0, 4.35, 0);
  roof1.rotation.y = Math.PI / 8;
  const roof2 = addMesh(pav, new THREE.Mesh(new THREE.ConeGeometry(2.05, 1.3, 8), roofB), 0, 5.2, 0);
  roof2.rotation.y = 0;
  // Traufkante (Kranzlinie)
  const eave = addMesh(pav, new THREE.Mesh(new THREE.CylinderGeometry(3.22, 3.22, 0.07, 8), woodLight), 0, 3.63, 0);
  eave.rotation.y = Math.PI / 8;
  // Knauf
  addMesh(pav, new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.08, 0.42, 6), brass), 0, 6.0, 0);
  addMesh(pav, new THREE.Mesh(new THREE.SphereGeometry(0.17, 12, 8), accentA), 0, 6.2, 0);
  addMesh(pav, new THREE.Mesh(new THREE.ConeGeometry(0.07, 0.36, 6), accentB), 0, 6.5, 0);

  // --- Laterne unter der Dachmitte -------------------------------------------------
  add(pav, wood, 0.1, 0.5, 0.1, 0, 3.82, 0);
  add(pav, brass, 0.05, 0.22, 0.05, 0, 3.48, 0);
  const lamp = addMesh(pav, new THREE.Mesh(new THREE.OctahedronGeometry(0.3, 0), glow), 0, 3.14, 0);
  lamp.castShadow = false;
  add(pav, accentA, 0.035, 0.3, 0.035, 0, 2.72, 0);

  // --- Wimpelkette zwischen den Pfosten (4 Seiten × 4 Wimpel) ----------------------
  const flagShape = new THREE.Shape();
  flagShape.moveTo(-0.11, 0); flagShape.lineTo(0.11, 0); flagShape.lineTo(0, -0.3); flagShape.closePath();
  const flagGeo = new THREE.ShapeGeometry(flagShape);
  for (const side of [0, 1, 2, 3]) {
    const alongZ = side % 2 === 1;
    const fixed = side === 0 ? 1.42 : side === 2 ? -1.42 : side === 1 ? 1.42 : -1.42;
    for (let k = 0; k < 4; k++) {
      const t = -0.93 + k * 0.62;
      const sag = 0.08 * Math.sin(Math.PI * (k + 0.5) / 4);
      const flag = new THREE.Mesh(flagGeo, (k + side) % 2 === 0 ? flagA : flagB);
      if (alongZ) flag.position.set(fixed, 3.36 - sag, t);
      else flag.position.set(t, 3.36 - sag, fixed);
      flag.rotation.y = alongZ ? Math.PI / 2 : 0;
      flag.castShadow = true;
      pav.add(flag);
    }
  }

  // --- Podest mit aufgeschlagenem Riesenbuch -------------------------------------
  add(pav, wood, 0.95, 0.42, 0.7, 0, 0.77, 0);
  add(pav, cream, 1.05, 0.08, 0.8, 0, 1.02, 0);
  add(pav, accentA, 1.0, 0.06, 0.78, 0, 1.09, 0);                 // Buchdeckel
  for (const s of [-1, 1]) {
    const page = add(pav, cream, 0.46, 0.05, 0.7, s * 0.235, 1.17, 0);
    page.rotation.z = s * 0.22;
    // Zeilenandeutung
    for (let l = 0; l < 3; l++) {
      const line = add(pav, woodLight, 0.34, 0.008, 0.03, s * (0.25 + l * 0.015), 1.2 + l * 0.02, -0.18 + l * 0.18);
      line.rotation.z = s * 0.22;
    }
  }
  add(pav, accentB, 0.05, 0.05, 0.56, 0, 1.17, 0);

  return pav;
}
window.FALTBUCH_ASSETS.faltpavillon = createFaltbuchFoldPavilion;
})();

// ---- lesezeichenfahne.js (createFaltbuchBookmarkBanner) ----
(function () {
'use strict';
const THREE = window.THREE;
// Lesezeichen-Fahne für Level 8 „Faltbuch“: Holzmast mit Ausleger, daran drei
// wehende Lesezeichen (Koralle, Salbei, Ocker) mit Quasten. Außenmaß ≈ 1,0 × 3,7 × 0,4 m.
// Ursprung: unten mittig. Nicht klonen (userData.update schwingt die Lesezeichen);
// der Builder erzeugt je Standort eine frische Instanz und ruft update(sekunden).
function createFaltbuchBookmarkBanner(variant = 'a') {
  const isB = variant === 'b';
  const group = new THREE.Group();
  group.name = `Faltbuch-Lesezeichenfahne-${isB ? 'b' : 'a'}`;

  const std = (color, roughness, metalness = 0, side = false) => {
    const m = new THREE.MeshStandardMaterial({ color, roughness, metalness });
    if (side) m.side = THREE.DoubleSide;
    return m;
  };
  const wood = std(0x5a4436, 0.86);
  const woodLight = std(0x8a6a4c, 0.84);
  const stone = std(0xe9dcc4, 0.92);
  const brass = std(0xc59a55, 0.38, 0.6);
  const cream = std(0xf3ead6, 0.9);
  const coral = std(0xd9796d, 0.86, 0, true);
  const sage = std(0x86a08a, 0.86, 0, true);
  const ochre = std(0xcf9f55, 0.86, 0, true);
  const band = std(0xfaf3e4, 0.9);

  function add(mesh, parent, x, y, z) {
    mesh.position.set(x, y, z);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    parent.add(mesh);
    return mesh;
  }

  // --- Sockel und Mast ---------------------------------------------------------
  add(new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.34, 0.1, 6), stone), group, 0, 0.05, 0);
  add(new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.24, 0.1, 6), woodLight), group, 0, 0.15, 0);
  add(new THREE.Mesh(new THREE.CylinderGeometry(0.048, 0.064, 3.3, 8), wood), group, 0, 1.8, 0);
  add(new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.075, 0.07, 8), brass), group, 0, 0.95, 0);
  add(new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 0.06, 8), brass), group, 0, 2.5, 0);
  add(new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.06, 0.08, 8), brass), group, 0, 3.44, 0);
  add(new THREE.Mesh(new THREE.OctahedronGeometry(0.13, 0), brass), group, 0, 3.58, 0);
  // Ausleger mit Strebe
  const arm = add(new THREE.Mesh(new THREE.BoxGeometry(1.05, 0.06, 0.06), woodLight), group, 0.2, 3.12, 0);
  arm.rotation.z = 0.05;
  const strut = add(new THREE.Mesh(new THREE.BoxGeometry(0.045, 0.62, 0.045), wood), group, 0.19, 2.86, 0);
  strut.rotation.z = 0.86;

  // --- Lesezeichen ---------------------------------------------------------------
  const colors = isB ? [sage, ochre, coral] : [coral, sage, ochre];
  const xs = [-0.24, 0.1, 0.44];
  const lens = [1.02, 1.28, 0.86];
  const bookmarks = [];

  function bookmarkGeo(width, length) {
    const s = new THREE.Shape();
    const hw = width / 2;
    s.moveTo(-hw, 0);
    s.lineTo(hw, 0);
    s.lineTo(hw, -length + 0.13);
    s.lineTo(0, -length);
    s.lineTo(-hw, -length + 0.13);
    s.closePath();
    return new THREE.ShapeGeometry(s);
  }

  for (let i = 0; i < 3; i++) {
    const pivot = new THREE.Group();
    pivot.position.set(xs[i], 3.08, 0);
    group.add(pivot);
    // Kordel
    add(new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.09, 5), band), pivot, 0, -0.045, 0);
    // Lesezeichenfläche (beidseitig)
    const len = lens[i];
    const sheet = new THREE.Mesh(bookmarkGeo(0.21, len), colors[i]);
    sheet.position.set(0, -0.07, 0);
    sheet.castShadow = true;
    pivot.add(sheet);
    // Druckbänder und Sternchen
    for (const fy of [0.16, 0.34]) {
      const bar = add(new THREE.Mesh(new THREE.BoxGeometry(0.165, 0.03, 0.008), band), pivot, 0, -0.07 - len * fy, 0.004);
      bar.receiveShadow = false;
    }
    const star = add(new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.09, 0.008), band), pivot, 0, -0.07 - len * 0.58, 0.004);
    star.rotation.z = Math.PI / 4;
    // Quaste
    add(new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.07, 6), brass), pivot, 0, -0.07 - len - 0.02, 0);
    add(new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.04, 0.22, 6), cream), pivot, 0, -0.07 - len - 0.17, 0);
    bookmarks.push({ pivot: pivot, phase: i * 2.1 + (isB ? 1.3 : 0) });
  }

  group.userData.update = function (elapsed) {
    const t = elapsed || 0;
    for (let i = 0; i < bookmarks.length; i++) {
      const b = bookmarks[i];
      b.pivot.rotation.x = Math.sin(t * 1.25 + b.phase) * 0.15;
      b.pivot.rotation.z = Math.sin(t * 0.85 + b.phase * 1.6) * 0.06;
    }
  };

  return group;
}
window.FALTBUCH_ASSETS.lesezeichenfahne = createFaltbuchBookmarkBanner;
})();

// ---- seitenrolle.js (createFaltbuchPageRoll) ----
(function () {
'use strict';
const THREE = window.THREE;
// Gerollte Riesenseite für Level 8 „Faltbuch“: liegende Papierrolle mit Holzstab,
// Schleifenband und halb ausgerolltem Blatt. Außenmaß ≈ 1,75 × 0,86 × 1,15 m.
// Ursprung: unten mittig. Variante a: Korallband, Variante b: Salbeiband.
function createFaltbuchPageRoll(variant = 'a') {
  const isB = variant === 'b';
  const roll = new THREE.Group();
  roll.name = `Faltbuch-Seitenrolle-${isB ? 'b' : 'a'}`;

  const std = (color, roughness, metalness = 0, side = false) => {
    const m = new THREE.MeshStandardMaterial({ color, roughness, metalness });
    if (side) m.side = THREE.DoubleSide;
    return m;
  };
  const paper = std(0xf1e6cf, 0.92);
  const paperEdge = std(0xdccdb0, 0.94, 0, true);
  const inner = std(0xcbb894, 0.94);
  const rib = std(isB ? 0x86a08a : 0xd9796d, 0.84);
  const wood = std(0x7a5c46, 0.85);
  const brass = std(0xc59a55, 0.38, 0.6);
  const ink = std(0x4a3a35, 0.86);

  function add(mesh, x, y, z) {
    mesh.position.set(x, y, z);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    roll.add(mesh);
    return mesh;
  }

  const R = 0.4;
  // Rolle (Achse entlang X)
  const body = add(new THREE.Mesh(new THREE.CylinderGeometry(R, R, 1.48, 18), paper), 0, R, 0);
  body.rotation.z = Math.PI / 2;
  // Innenwicklung an beiden Enden
  for (const s of [-1, 1]) {
    const disc = add(new THREE.Mesh(new THREE.CircleGeometry(R * 0.72, 18), inner), s * 0.745, R, 0);
    disc.rotation.y = s * Math.PI / 2;
    disc.castShadow = false;
    const core = add(new THREE.Mesh(new THREE.CircleGeometry(R * 0.24, 12), ink), s * 0.748, R, 0);
    core.rotation.y = s * Math.PI / 2;
    core.castShadow = false;
  }
  // Lose äußere Lage (angedeutete abstehende Papierkante)
  const flap = add(new THREE.Mesh(new THREE.CylinderGeometry(R + 0.014, R + 0.014, 1.44, 5, 1, true, 0.35, 1.15), paperEdge), 0, R, 0);
  flap.rotation.z = Math.PI / 2;
  flap.rotation.x = 0.2;
  flap.castShadow = false;

  // Schleifenband (zwei Ringe) + Schleife
  for (const s of [-1, 1]) {
    const band = add(new THREE.Mesh(new THREE.TorusGeometry(R + 0.012, 0.028, 8, 22), rib), s * 0.36, R, 0);
    band.rotation.y = Math.PI / 2;
  }
  const knot = add(new THREE.Mesh(new THREE.OctahedronGeometry(0.085, 0), rib), -0.36, R + R + 0.03, 0);
  knot.scale.set(1.2, 0.7, 1);
  for (const s of [-1, 1]) {
    const tail = add(new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.015, 0.3), rib), -0.36, R + R + 0.05, s * 0.17);
    tail.rotation.x = s * 0.35;
  }

  // Holzstab mit Messingknäufen
  const rod = add(new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 1.76, 10), wood), 0, R, 0);
  rod.rotation.z = Math.PI / 2;
  for (const s of [-1, 1]) {
    add(new THREE.Mesh(new THREE.SphereGeometry(0.07, 10, 8), brass), s * 0.9, R, 0);
  }

  // Halb ausgerolltes Blatt vor der Rolle (mit angedeuteten Zeilen)
  const flat = add(new THREE.Mesh(new THREE.BoxGeometry(1.36, 0.014, 0.62), paperEdge), 0.05, 0.012, R + 0.44);
  flat.rotation.y = 0.06;
  for (let i = 0; i < 3; i++) {
    const line = add(new THREE.Mesh(new THREE.BoxGeometry(0.96 - i * 0.14, 0.006, 0.03), ink), 0.02 - i * 0.02, 0.022, R + 0.3 + i * 0.13);
    line.rotation.y = 0.06;
    line.castShadow = false;
  }

  return roll;
}
window.FALTBUCH_ASSETS.seitenrolle = createFaltbuchPageRoll;
})();

window.FALTBUCH_READY = true;
try { window.dispatchEvent(new Event('faltbuch-assets-ready')); } catch (_) {}
})(window);
