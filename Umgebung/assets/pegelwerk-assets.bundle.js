// AUTO-GENERIERT von Umgebung/assets/build-assets.mjs – nicht von Hand ändern.
// Klassisches Skript (kein ES-Modul): läuft unter http:// und file:///.
// Quelle: Models/js/pegelwerk/*.js (dort bleibt die Modul-Fassung bestehen).
(function (window) {
'use strict';
if (!window.THREE) { console.error('[Assets] THREE fehlt – three.min.js muss vorher geladen sein.'); return; }
window.PEGELWERK_ASSETS = {};
// ---- hallenBoden.js (createHallenBoden) ----
(function () {
'use strict';
const THREE = window.THREE;
function createHallenBoden(variant = 'a') {
  const breite = 88;
  const tiefe = 64;
  const dicke = 0.4;

  const baustein = new THREE.Group();
  baustein.name = 'hallenBoden';
  baustein.userData.variant = variant;

  const geometrie = new THREE.BoxGeometry(breite, dicke, tiefe);
  const material = new THREE.MeshStandardMaterial({
    color: 0x686c70,
    roughness: 0.92,
    metalness: 0,
  });

  const boden = new THREE.Mesh(geometrie, material);
  boden.name = 'Bodenplatte';
  // Der Ursprung des Bausteins liegt auf der durchgehenden Lauffläche.
  boden.position.y = -dicke / 2;
  boden.receiveShadow = true;

  baustein.add(boden);
  return baustein;
}
window.PEGELWERK_ASSETS.hallenBoden = createHallenBoden;
})();

// ---- hallenAbschluss.js (createHallenAbschluss) ----
(function () {
'use strict';
const THREE = window.THREE;
const WIDTH = 4;
const DEPTH = 0.4;
const HEIGHT = 4;

const wallGeometry = new THREE.BoxGeometry(WIDTH, HEIGHT, DEPTH);
const wallMaterial = new THREE.MeshStandardMaterial({
  color: '#687577',
  roughness: 0.94,
});

function createFaceGeometry() {
  const positions = [];
  const colors = [];
  const indices = [];
  const color = new THREE.Color();

  function vertex(x, y, z) {
    positions.push(x, y, z);
    colors.push(color.r, color.g, color.b);
  }

  for (const side of [-1, 1]) {
    const z = side * DEPTH / 2;

    function triangle(a, b, c) {
      if (side === 1) indices.push(a, b, c);
      else indices.push(a, c, b);
    }

    function strip(x0, y0, x1, y1, tint) {
      const start = positions.length / 3;
      color.set(tint);
      vertex(x0, y0, z);
      vertex(x1, y0, z);
      vertex(x1, y1, z);
      vertex(x0, y1, z);
      triangle(start, start + 1, start + 2);
      triangle(start, start + 2, start + 3);
    }

    function anchor(x, y) {
      const center = positions.length / 3;
      color.set('#414c4e');
      vertex(x, y, z);
      for (let i = 0; i < 8; i++) {
        const angle = i * Math.PI / 4;
        vertex(x + 0.027 * Math.cos(angle), y + 0.027 * Math.sin(angle), z);
      }
      for (let i = 0; i < 8; i++) {
        triangle(center, center + 1 + i, center + 1 + (i + 1) % 8);
      }
    }

    const edge = WIDTH / 2;
    strip(-edge, 0, edge, 0.30, '#394648');
    strip(-edge, 0.30, edge, 0.34, '#515f61');
    strip(-edge, 0.56, edge, 0.60, '#ad9356');
    strip(-edge, 2.00, edge, 2.025, '#505e60');
    strip(-edge, HEIGHT - 0.16, edge, HEIGHT, '#49585a');

    for (const x of [-1.96, 1.96]) {
      strip(x - 0.008, 0.64, x + 0.008, 2.00, '#556365');
      strip(x - 0.008, 2.025, x + 0.008, HEIGHT - 0.16, '#556365');
    }

    for (const x of [-1.72, 1.72]) {
      for (const y of [0.81, 1.78, 2.23, 3.58]) anchor(x, y);
    }
  }

  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geometry.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  return geometry;
}

const faceGeometry = createFaceGeometry();
const faceMaterial = new THREE.MeshStandardMaterial({
  vertexColors: true,
  roughness: 0.83,
  polygonOffset: true,
  polygonOffsetFactor: -1,
  polygonOffsetUnits: -4,
});

function createHallenAbschluss(variant = 'a') {
  const group = new THREE.Group();
  group.name = 'Hallenabschluss';
  group.userData.variant = variant;

  // Geschlossener Kollisionsquader in lokalen Koordinaten.
  // Wandfelder im 4-m-Raster fugenlos setzen; Eckstöße überlappen lassen.
  group.userData.collider = {
    type: 'box',
    solid: true,
    center: [0, HEIGHT / 2, 0],
    size: [WIDTH, HEIGHT, DEPTH],
  };

  const wall = new THREE.Mesh(wallGeometry, wallMaterial);
  wall.name = 'Wandkörper';
  wall.position.y = HEIGHT / 2;
  wall.castShadow = true;
  wall.receiveShadow = true;

  const faces = new THREE.Mesh(faceGeometry, faceMaterial);
  faces.name = 'Bündige Oberflächendetails';
  faces.receiveShadow = true;

  group.add(wall, faces);
  return group;
}
window.PEGELWERK_ASSETS.hallenAbschluss = createHallenAbschluss;
})();

// ---- pumpenHaus.js (createPumpenHaus) ----
(function () {
'use strict';
const THREE = window.THREE;
function createPumpenHaus(variant = 'a') {
  const east = variant === 'b';
  const side = east ? 1 : -1;
  const team = east ? 'Koralle' : 'Petrol';
  const teamColor = east ? '#FF795E' : '#007F86';
  const teamSymbol = east ? 'Quadrat' : 'Dreieck';

  const house = new THREE.Group();
  house.name = `Pumpenhaus ${team}`;

  // Lokaler Ursprung: Gebäudemitte auf y = 0. Die Level-Instanz
  // wird bei suggestedPosition platziert, ohne sie zu drehen.
  house.userData.suggestedPosition = { x: side * 36, y: 0, z: 0 };
  house.userData.team = { name: team, color: teamColor, symbol: teamSymbol };
  house.userData.spawnAnchors = [];
  house.userData.exitAnchors = [];

  const wall = new THREE.MeshStandardMaterial({
    color: '#66747B',
    roughness: 0.84,
    metalness: 0.16,
  });
  const steel = new THREE.MeshStandardMaterial({
    color: '#29383E',
    roughness: 0.68,
    metalness: 0.32,
  });
  const accent = new THREE.MeshStandardMaterial({
    color: teamColor,
    emissive: teamColor,
    emissiveIntensity: 0.16,
    roughness: 0.6,
  });

  function box(name, width, height, depth, x, y, z, material, solid = false) {
    const mesh = new THREE.Mesh(
      new THREE.BoxGeometry(width, height, depth),
      material,
    );
    mesh.name = name;
    mesh.position.set(x, y, z);
    mesh.castShadow = solid;
    mesh.receiveShadow = true;
    mesh.userData.collider = solid;
    house.add(mesh);
    return mesh;
  }

  const wallHeight = 4.6;
  const wallThickness = 0.4;
  const wallOffset = 5.75;
  const openingWidth = 4;
  const openingHeight = 3.2;

  // Kein eigener Boden und keine Schwellen: Die Hallenfläche bleibt auf y = 0.
  for (const x of [-wallOffset, wallOffset]) {
    box(
      x < 0 ? 'Westwand' : 'Ostwand',
      wallThickness, wallHeight, 11.1,
      x, wallHeight / 2, 0, wall, true,
    );
  }
  box('Dach', 12, 0.4, 12, 0, 4.8, 0, steel, true);

  const symbol = new THREE.Shape();
  if (east) {
    symbol.moveTo(-0.29, -0.29);
    symbol.lineTo(0.29, -0.29);
    symbol.lineTo(0.29, 0.29);
    symbol.lineTo(-0.29, 0.29);
  } else {
    symbol.moveTo(0, 0.36);
    symbol.lineTo(-0.35, -0.25);
    symbol.lineTo(0.35, -0.25);
  }
  symbol.closePath();
  const symbolGeometry = new THREE.ShapeGeometry(symbol);

  for (const sign of [-1, 1]) {
    const direction = sign < 0 ? 'Nord' : 'Süd';
    const wallZ = sign * wallOffset;

    // Die seitlichen Wandfelder enden bei x = ±2. Der Durchgang
    // bleibt vom Hallenboden bis zur Unterkante des Sturzes frei.
    for (const x of [-4, 4]) {
      box(
        `${direction}wand ${x < 0 ? 'West' : 'Ost'}`,
        4, wallHeight, wallThickness,
        x, wallHeight / 2, wallZ, wall, true,
      );
      box(
        `${direction}ausgang Farbstreifen ${x < 0 ? 'West' : 'Ost'}`,
        0.14, 2.64, 0.03,
        Math.sign(x) * 2.18, 1.6, sign * 5.965, accent,
      );
    }

    box(
      `${direction}ausgang Sturz`,
      openingWidth, wallHeight - openingHeight, wallThickness,
      0, (wallHeight + openingHeight) / 2, wallZ, steel, true,
    );

    for (const facing of [-1, 1]) {
      const face = facing === sign ? 'außen' : 'innen';
      const badgeZ = wallZ + facing * 0.215;
      box(
        `${direction}ausgang Schild ${face}`,
        1.12, 0.94, 0.03,
        0, 3.88, badgeZ, wall,
      );

      const glyph = new THREE.Mesh(symbolGeometry, accent);
      glyph.name = `${direction}ausgang ${teamSymbol} ${face}`;
      glyph.position.set(0, 3.88, wallZ + facing * 0.234);
      glyph.rotation.y = facing < 0 ? Math.PI : 0;
      house.add(glyph);
    }

    const exit = new THREE.Object3D();
    exit.name = `Ausgang${direction}`;
    exit.position.set(0, 0, sign * 6);
    exit.rotation.y = sign < 0 ? Math.PI : 0;
    exit.userData.clearWidth = openingWidth;
    exit.userData.clearHeight = openingHeight;
    house.add(exit);
    house.userData.exitAnchors.push(exit.name);
  }

  let spawnIndex = 1;
  for (const x of [side * 2, -side]) {
    for (const z of [-2, 2]) {
      const spawn = new THREE.Object3D();
      spawn.name = `Spawn${spawnIndex++}`;
      spawn.position.set(x, 0, z);
      // Die lokale +Z-Achse des Ankers zeigt zum Hallenzentrum.
      spawn.rotation.y = -side * Math.PI / 2;
      house.add(spawn);
      house.userData.spawnAnchors.push(spawn.name);
    }
  }

  return house;
}
window.PEGELWERK_ASSETS.pumpenHaus = createPumpenHaus;
})();

// ---- ausgangsBlende.js (createAusgangsBlende) ----
(function () {
'use strict';
const THREE = window.THREE;
/**
 * Eine blickdichte Ausgangsblende: 8 m breit (X), 0,5 m tief (Z)
 * und 2,8 m hoch (Y). Der Ursprung liegt mittig auf Bodenhöhe.
 * Vier Instanzen ohne Drehung bei x = ±36 und z = ±10,5 platzieren.
 * Die kurzen Seiten bleiben frei, damit die Blende umlaufen werden kann.
 */
function createAusgangsBlende(variant = 'a') {
  const group = new THREE.Group();
  group.name = 'Ausgangsblende';
  group.userData.variant = variant;

  const frameMaterial = new THREE.MeshStandardMaterial({
    color: 0x253038,
    roughness: 0.77,
    metalness: 0.24,
  });
  const panelMaterial = new THREE.MeshStandardMaterial({
    color: 0x46565e,
    roughness: 0.72,
    metalness: 0.18,
  });
  const edgeMaterial = new THREE.MeshStandardMaterial({
    color: 0xdbad4b,
    roughness: 0.72,
  });

  function addBox(name, geometry, material, x, y, z) {
    const mesh = new THREE.Mesh(geometry, material);
    mesh.name = name;
    mesh.position.set(x, y, z);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    group.add(mesh);
  }

  const plinth = new THREE.BoxGeometry(8, 0.24, 0.5);
  const wall = new THREE.BoxGeometry(8, 2.4, 0.44);
  const cap = new THREE.BoxGeometry(8, 0.16, 0.5);

  addBox('Sockel', plinth, frameMaterial, 0, 0.12, 0);
  addBox('Blickdichter Wandkörper', wall, frameMaterial, 0, 1.44, 0);
  addBox('Abschlussprofil', cap, frameMaterial, 0, 2.72, 0);

  const panel = new THREE.BoxGeometry(2.4, 2.12, 0.024);
  const edgeMark = new THREE.BoxGeometry(0.10, 0.54, 0.02);

  for (const side of [-1, 1]) {
    const face = side < 0 ? 'Nord' : 'Süd';

    for (const [index, x] of [-2.55, 0, 2.55].entries()) {
      addBox(`${face}: Paneel ${index + 1}`, panel, panelMaterial, x, 1.44, side * 0.23);
    }

    for (const x of [-3.86, 3.86]) {
      addBox(
        `${face}: Kantenmarkierung ${x < 0 ? 'West' : 'Ost'}`,
        edgeMark,
        edgeMaterial,
        x,
        1.27,
        side * 0.228,
      );
    }
  }

  return group;
}
window.PEGELWERK_ASSETS.ausgangsBlende = createAusgangsBlende;
})();

// ---- kammerWand.js (createKammerWand) ----
(function () {
'use strict';
const THREE = window.THREE;
const WIDTH = 5.5;
const DEPTH = 12;
const HEIGHT = 3.6;

/**
 * Erzeugt ein einzelnes Wandsegment, mittig auf X/Z und mit Unterkante y = 0.
 * Für jede Wand bei z = ±11 liegen die Segmentmittelpunkte bei
 * x = ±6,75, ±12,25, ±17,75 und ±23,25. So bleibt der Quergang 8 m breit.
 */
function createKammerWand(variant = 'a') {
  const wall = new THREE.Group();
  wall.name = 'Kammerwand';
  wall.userData.variant = variant;

  const concrete = new THREE.MeshStandardMaterial({
    color: 0x69767a,
    roughness: 0.94,
  });
  const plinth = new THREE.MeshStandardMaterial({
    color: 0x3c494d,
    roughness: 0.93,
  });
  const steel = new THREE.MeshStandardMaterial({
    color: 0x39484e,
    metalness: 0.55,
    roughness: 0.46,
  });

  function addBox(name, width, height, depth, x, y, z, material) {
    const mesh = new THREE.Mesh(
      new THREE.BoxGeometry(width, height, depth),
      material,
    );
    mesh.name = name;
    mesh.position.set(x, y, z);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    wall.add(mesh);
    return mesh;
  }

  addBox('Wandkörper', WIDTH, HEIGHT, DEPTH, 0, HEIGHT / 2, 0, concrete);

  // Bündige Sockel- und Stahlbänder an beiden Laufwegseiten.
  // Polygonversatz trennt die sichtbaren Flächen vom Beton, ohne die Maße zu ändern.
  for (const material of [plinth, steel]) {
    material.polygonOffset = true;
    material.polygonOffsetFactor = -1;
    material.polygonOffsetUnits = -1;
  }

  function addBand(name, width, height, x, y, side, material) {
    const band = new THREE.Mesh(new THREE.PlaneGeometry(width, height), material);
    band.name = name;
    band.position.set(x, y, side * DEPTH / 2);
    band.rotation.y = side < 0 ? Math.PI : 0;
    band.receiveShadow = true;
    wall.add(band);
  }

  for (const side of [-1, 1]) {
    addBand('Sockelband', WIDTH, 0.32, 0, 0.16, side, plinth);
    addBand('Stahlabschluss', WIDTH, 0.16, 0, HEIGHT - 0.08, side, steel);
    for (const x of [-1.375, 1.375]) {
      addBand('Schalungsfuge', 0.025, 3.08, x, 1.88, side, plinth);
    }
  }

  return wall;
}
window.PEGELWERK_ASSETS.kammerWand = createKammerWand;
})();

// ---- laufStreifen.js (createLaufStreifen) ----
(function () {
'use strict';
const THREE = window.THREE;
const WIDTH = 4;
const DEPTH = 0.7;
const HEIGHT = 0.04;
const SYMBOL_POSITIONS = [-1.32, 0, 1.32];

function createBand(points, thickness) {
  const shape = new THREE.Shape();
  const half = thickness / 2;

  shape.moveTo(points[0][0], points[0][1] + half);
  for (let i = 1; i < points.length; i += 1) {
    const [x, y] = points[i];
    shape.lineTo(x, y + half);
  }
  for (let i = points.length - 1; i >= 0; i -= 1) {
    const [x, y] = points[i];
    shape.lineTo(x, y - half);
  }
  shape.closePath();

  return shape;
}

function createWelle() {
  const points = [];
  const segments = 32;

  for (let i = 0; i <= segments; i += 1) {
    const t = i / segments;
    points.push([(t - 0.5) * 0.84, 0.12 * Math.sin(t * Math.PI * 2)]);
  }

  return createBand(points, 0.075);
}

function createRing() {
  const shape = new THREE.Shape();
  shape.absarc(0, 0, 0.21, 0, Math.PI * 2, false);
  shape.closePath();

  const hole = new THREE.Path();
  hole.absarc(0, 0, 0.135, 0, Math.PI * 2, true);
  hole.closePath();
  shape.holes.push(hole);

  return shape;
}

function createZahn() {
  return createBand([
    [-0.42, -0.11],
    [-0.28, 0.14],
    [-0.14, -0.11],
    [0, 0.14],
    [0.14, -0.11],
    [0.28, 0.14],
    [0.42, -0.11],
  ], 0.085);
}

function createLaufStreifen(variant = 'a') {
  const strip = new THREE.Group();
  let symbol;

  switch (variant) {
    case 'b':
      strip.name = 'Laufstreifen – Ring';
      symbol = createRing();
      break;
    case 'c':
      strip.name = 'Laufstreifen – Zahn';
      symbol = createZahn();
      break;
    case 'a':
    default:
      strip.name = 'Laufstreifen – Welle';
      symbol = createWelle();
      break;
  }

  const edgeMaterial = new THREE.MeshStandardMaterial({
    color: 0x343a3d,
    roughness: 0.88,
  });
  const topMaterial = new THREE.MeshStandardMaterial({
    color: 0x343a3d,
    roughness: 0.88,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -2,
  });
  const symbolMaterial = new THREE.MeshStandardMaterial({
    color: 0xf2eee2,
    roughness: 0.82,
    polygonOffset: true,
    polygonOffsetFactor: -2,
    polygonOffsetUnits: -4,
  });

  // Die Oberseite bleibt physisch auf y = 0; der Tiefenversatz trennt die
  // sichtbaren Flächen vom Hallenboden, ohne eine Schwelle zu erzeugen.
  const base = new THREE.Mesh(
    new THREE.BoxGeometry(WIDTH, HEIGHT, DEPTH),
    [
      edgeMaterial, edgeMaterial,
      topMaterial, edgeMaterial,
      edgeMaterial, edgeMaterial,
    ],
  );
  base.position.y = -HEIGHT / 2;
  base.receiveShadow = true;
  strip.add(base);

  const symbolGeometry = new THREE.ShapeGeometry(symbol, 32);
  symbolGeometry.rotateX(-Math.PI / 2);

  for (const x of SYMBOL_POSITIONS) {
    const marking = new THREE.Mesh(symbolGeometry, symbolMaterial);
    marking.position.x = x;
    marking.receiveShadow = true;
    strip.add(marking);
  }

  return strip;
}
window.PEGELWERK_ASSETS.laufStreifen = createLaufStreifen;
})();

// ---- schleusenPortal.js (createSchleusenPortal) ----
(function () {
'use strict';
const THREE = window.THREE;
const LETTERS = {
  A: ['01110', '10001', '10001', '11111', '10001', '10001', '10001'],
  E: ['11111', '10000', '10000', '11110', '10000', '10000', '11111'],
  G: ['01111', '10000', '10000', '10111', '10001', '10001', '01111'],
  H: ['10001', '10001', '10001', '11111', '10001', '10001', '10001'],
  I: ['11111', '00100', '00100', '00100', '00100', '00100', '11111'],
  L: ['10000', '10000', '10000', '10000', '10000', '10000', '11111'],
  N: ['10001', '11001', '10101', '10011', '10001', '10001', '10001'],
  R: ['11110', '10001', '10001', '11110', '10100', '10010', '10001'],
  W: ['10001', '10001', '10001', '10101', '10101', '11011', '10001'],
  Z: ['11111', '00001', '00010', '00100', '01000', '10000', '11111'],
};

function polygon(points) {
  const shape = new THREE.Shape();
  shape.moveTo(points[0][0], points[0][1]);
  for (let i = 1; i < points.length; i += 1) {
    shape.lineTo(points[i][0], points[i][1]);
  }
  shape.closePath();
  return shape;
}

function wordGeometry(word) {
  const cell = 0.084;
  const left = -((word.length * 6 - 1) * cell) / 2;
  const shapes = [];

  for (let i = 0; i < word.length; i += 1) {
    const glyph = LETTERS[word[i]];
    for (let row = 0; row < 7; row += 1) {
      for (let col = 0; col < 5;) {
        if (glyph[row][col] === '0') {
          col += 1;
          continue;
        }
        const start = col;
        while (col < 5 && glyph[row][col] === '1') col += 1;
        const x0 = left + (i * 6 + start) * cell;
        const x1 = left + (i * 6 + col) * cell;
        const y0 = (2.5 - row) * cell;
        const y1 = y0 + cell;
        shapes.push(polygon([[x0, y0], [x1, y0], [x1, y1], [x0, y1]]));
      }
    }
  }

  return new THREE.ShapeGeometry(shapes);
}

function strokeGeometry(points, width) {
  const radius = width / 2;
  const shapes = [];

  for (let i = 1; i < points.length; i += 1) {
    const [x0, y0] = points[i - 1];
    const [x1, y1] = points[i];
    const dx = x1 - x0;
    const dy = y1 - y0;
    const scale = radius / Math.hypot(dx, dy);
    const nx = -dy * scale;
    const ny = dx * scale;
    shapes.push(polygon([
      [x0 - nx, y0 - ny],
      [x1 - nx, y1 - ny],
      [x1 + nx, y1 + ny],
      [x0 + nx, y0 + ny],
    ]));
  }

  for (const [x, y] of points) {
    const cap = new THREE.Shape();
    cap.absarc(x, y, radius, 0, Math.PI * 2, false);
    shapes.push(cap);
  }

  return new THREE.ShapeGeometry(shapes, 8);
}

function profileGeometry(variant) {
  if (variant === 'b') {
    return new THREE.RingGeometry(0.25, 0.36, 48);
  }

  if (variant === 'c') {
    return strokeGeometry([
      [-0.55, -0.24], [-0.36, 0.25], [-0.18, -0.20],
      [0, 0.25], [0.18, -0.20], [0.36, 0.25], [0.55, -0.24],
    ], 0.105);
  }

  const points = Array.from({ length: 33 }, (_, i) => {
    const t = i / 32;
    return [1.10 * (t - 0.5), 0.23 * Math.sin(2 * Math.PI * t)];
  });
  return strokeGeometry(points, 0.105);
}

function box(parent, name, size, position, material) {
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(...size), material);
  mesh.name = name;
  mesh.position.set(...position);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  parent.add(mesh);
  return mesh;
}

function createSchleusenPortal(variant = 'a') {
  const key = variant === 'b' || variant === 'c' ? variant : 'a';
  const chamber = key === 'b' ? 'Ring' : key === 'c' ? 'Zahn' : 'Welle';

  const portal = new THREE.Group();
  portal.name = `Schleusenportal ${chamber}`;
  portal.userData.variant = key;
  portal.userData.chamber = chamber;

  const steel = new THREE.MeshStandardMaterial({
    color: 0x4c5960,
    metalness: 0.55,
    roughness: 0.56,
  });
  const flange = new THREE.MeshStandardMaterial({
    color: 0x343d42,
    metalness: 0.45,
    roughness: 0.66,
  });
  const hardware = new THREE.MeshStandardMaterial({
    color: 0x93a0a3,
    metalness: 0.65,
    roughness: 0.46,
  });
  const plaque = new THREE.MeshStandardMaterial({
    color: 0x1b2327,
    roughness: 0.84,
  });
  const lettering = new THREE.MeshStandardMaterial({
    color: 0xf0ebda,
    emissive: 0xf0ebda,
    emissiveIntensity: 0.28,
    roughness: 0.68,
  });

  // Lokaler Ursprung auf Bodenniveau; Durchgang entlang X, lichte Weite entlang Z.
  // Die Füße beginnen bei |z| = 5 m. Außenmaße (X × Z × Y): 1,4 × 11,2 × 5,5 m.
  const boltGeometry = new THREE.CylinderGeometry(0.055, 0.055, 0.06, 6);
  boltGeometry.rotateZ(Math.PI / 2);

  for (const side of [-1, 1]) {
    const z = side * 5.3;
    box(portal, 'Fußplatte', [1.40, 0.18, 0.60], [0, 0.09, z], flange);
    box(portal, 'Stütze', [0.96, 4.30, 0.48], [0, 2.33, z], steel);
    box(portal, 'Stützenkopf', [1.18, 0.20, 0.60], [0, 4.28, z], flange);

    for (const face of [-1, 1]) {
      box(portal, 'Fußlasche', [0.16, 0.56, 0.42], [face * 0.50, 0.46, z], flange);

      for (const y of [0.30, 0.62]) {
        const bolt = new THREE.Mesh(boltGeometry, hardware);
        bolt.name = 'Sechskantschraube';
        bolt.position.set(face * 0.60, y, z);
        bolt.castShadow = true;
        portal.add(bolt);
      }
    }
  }

  box(portal, 'Untergurt', [1.22, 0.18, 11.20], [0, 4.42, 0], flange);
  box(portal, 'Trägersteg', [1.00, 0.92, 11.00], [0, 4.96, 0], steel);
  box(portal, 'Obergurt', [1.22, 0.12, 11.20], [0, 5.44, 0], flange);

  const word = wordGeometry(chamber.toUpperCase());
  const profile = profileGeometry(key);

  for (const face of [-1, 1]) {
    const sign = new THREE.Group();
    sign.name = face === -1 ? 'Kammerzeichen West' : 'Kammerzeichen Ost';
    sign.position.set(face * 0.55, 4.95, 0);
    sign.rotation.y = face * Math.PI / 2;
    portal.add(sign);

    box(sign, 'Schildplatte', [5.16, 0.86, 0.08], [0, 0, 0], plaque);
    box(sign, 'Trennsteg', [0.024, 0.57, 0.012], [-0.84, 0, 0.044], hardware);

    const mark = new THREE.Mesh(profile, lettering);
    mark.name = `${chamber}profil`;
    mark.position.set(-1.69, 0, 0.052);
    sign.add(mark);

    const title = new THREE.Mesh(word, lettering);
    title.name = chamber.toUpperCase();
    title.position.set(0.77, 0, 0.052);
    sign.add(title);

    for (const z of [-4.55, 4.55]) {
      box(portal, 'Stegverstärkung', [0.13, 0.63, 0.18], [face * 0.50, 4.96, z], flange);
    }
  }

  return portal;
}
window.PEGELWERK_ASSETS.schleusenPortal = createSchleusenPortal;
})();

// ---- druckPult.js (createDruckPult) ----
(function () {
'use strict';
const THREE = window.THREE;
// a = Petrol / West, b = Koralle / Ost.
// Ursprung: Mitte der Grundfläche auf y = 0. Bedienseite: lokal +Z.
function createDruckPult(variant = 'a') {
  const isEast = variant === 'b';
  const team = isEast ? 'koralle' : 'petrol';
  const side = isEast ? 'ost' : 'west';
  const root = new THREE.Group();
  root.name = 'Druckpult';
  root.userData = {
    variant: isEast ? 'b' : 'a',
    team,
    side,
    interactionRadius: 1.6,
    bounds: { width: 1.6, depth: 1.2, height: 1.45 },
  };

  const material = (color, roughness, metalness = 0) =>
    new THREE.MeshStandardMaterial({ color, roughness, metalness });

  const frame = material(0x29353a, 0.62, 0.35);
  const steel = material(0x65747c, 0.46, 0.48);
  const inset = material(0x111b20, 0.84);
  const accent = material(isEast ? 0xff795e : 0x007f86, 0.58);
  const buttonFace = material(0x33434b, 0.68);
  const glyph = material(0xf2f7f7, 0.72);

  function mesh(parent, name, geometry, surface, x, y, z) {
    const part = new THREE.Mesh(geometry, surface);
    part.name = name;
    part.position.set(x, y, z);
    parent.add(part);
    return part;
  }

  function box(parent, name, w, h, d, surface, x, y, z) {
    return mesh(parent, name, new THREE.BoxGeometry(w, h, d), surface, x, y, z);
  }

  function disk(parent, name, radius, height, surface, x, y, z) {
    return mesh(
      parent, name, new THREE.CylinderGeometry(radius, radius, height, 32),
      surface, x, y, z,
    );
  }

  function teamBadge(parent, x, y, z, size, onDeck = false) {
    const badge = new THREE.Group();
    badge.name = 'Teamabzeichen';
    badge.position.set(x, y, z);
    if (onDeck) badge.rotation.x = -Math.PI / 2;
    parent.add(badge);

    box(badge, 'Schildrahmen', size, size, 0.018, frame, 0, 0, 0);
    box(badge, 'Teamfarbe', size * 0.86, size * 0.86, 0.008, accent, 0, 0, 0.012);

    const mark = new THREE.Shape();
    if (isEast) {
      const r = size * 0.23;
      mark.moveTo(-r, -r);
      mark.lineTo(r, -r);
      mark.lineTo(r, r);
      mark.lineTo(-r, r);
    } else {
      mark.moveTo(-size * 0.27, -size * 0.19);
      mark.lineTo(size * 0.27, -size * 0.19);
      mark.lineTo(0, size * 0.28);
    }
    mark.closePath();
    mesh(badge, 'Teamzeichen', new THREE.ShapeGeometry(mark), glyph, 0, 0, 0.017);
  }

  box(root, 'Bodenplatte', 1.6, 0.10, 1.2, frame, 0, 0.05, 0);
  box(root, 'Unterbau', 1.32, 0.14, 0.94, steel, 0, 0.17, 0);
  box(root, 'Standsäule', 0.98, 0.96, 0.60, frame, 0, 0.70, -0.035);
  box(root, 'Frontblende', 0.74, 0.68, 0.045, inset, 0, 0.69, 0.276);
  box(root, 'Teamstreifen links', 0.055, 0.62, 0.035, accent, -0.43, 0.70, 0.268);
  box(root, 'Teamstreifen rechts', 0.055, 0.62, 0.035, accent, 0.43, 0.70, 0.268);
  teamBadge(root, 0, 0.76, 0.311, 0.38);

  for (const x of [-0.68, 0.68]) {
    for (const z of [-0.48, 0.48]) {
      disk(root, 'Bodenanker', 0.043, 0.024, steel, x, 0.11, z);
    }
  }

  const angle = Math.PI / 10;
  const deck = new THREE.Group();
  deck.name = 'Bedienfeld';
  deck.rotation.x = angle;
  deck.position.set(0, 1.45 - 0.44 * Math.sin(angle) - 0.075 * Math.cos(angle), -0.035);
  root.add(deck);

  box(deck, 'Pultgehäuse', 1.6, 0.15, 0.88, steel, 0, 0, 0);
  box(deck, 'Bedienfläche', 1.40, 0.024, 0.68, inset, 0, 0.083, 0.025);
  teamBadge(deck, 0, 0.105, -0.12, 0.20, true);

  // Die Spielsteuerung prüft Team und Abstand in der XZ-Ebene und
  // verarbeitet die Aktion. Das Pult speichert oder zeigt keine Gebote.
  function button(x, action, label) {
    const control = new THREE.Group();
    control.name = label;
    control.position.set(x, 0.095, 0.10);
    control.userData.action = action;
    deck.add(control);

    disk(control, 'Tastenfassung', 0.193, 0.026, accent, 0, 0.013, 0);
    const cap = disk(control, 'Taste', 0.155, 0.029, buttonFace, 0, 0.037, 0);
    cap.userData.action = action;

    const horizontal = box(control, 'Querstrich', 0.151, 0.007, 0.033, glyph, 0, 0.053, 0);
    horizontal.userData.action = action;
    if (action === 'addMark') {
      const vertical = box(control, 'Längsstrich', 0.033, 0.007, 0.151, glyph, 0, 0.054, 0);
      vertical.userData.action = action;
    }
  }

  button(-0.40, 'removeMark', 'Marke zurücknehmen');
  button(0.40, 'addMark', 'Marke setzen');

  return root;
}
window.PEGELWERK_ASSETS.druckPult = createDruckPult;
})();

// ---- pegelRohr.js (createPegelRohr) ----
(function () {
'use strict';
const THREE = window.THREE;
const TEAM = {
  petrol: { color: '#007F86', symbol: 'Dreieck' },
  koralle: { color: '#FF795E', symbol: 'Quadrat' },
};

// Segmentfolge: oben, rechts oben, rechts unten, unten,
// links unten, links oben, Mitte.
const DIGITS = ['1111110', '0110000', '1101101', '1111001', '0110011'];

/**
 * Pegelrohr, 0,6 × 0,6 × 3,5 m, mit Standfläche bei y = 0.
 * a = Westportal (Petrol), b = Ostportal (Koralle).
 * Die Anzeigen sind aus beiden Richtungen entlang der lokalen X-Achse lesbar.
 * Die Platzierung an der Portalaußenseite übernimmt das Level.
 *
 * Zu Beginn und während der Spielzeit bleibt das Rohr neutral.
 * Nur bei der Auswertung showResult(petrolGebot, koralleGebot) aufrufen.
 * Vor der nächsten Spielzeit clearResult() aufrufen.
 */
function createPegelRohr(variant = 'a') {
  if (variant !== 'a' && variant !== 'b') {
    throw new RangeError("Pegelrohr: Variante muss 'a' oder 'b' sein.");
  }

  const ownTeam = variant === 'a' ? 'petrol' : 'koralle';
  const root = new THREE.Group();
  root.name = `Pegelrohr_${variant === 'a' ? 'West' : 'Ost'}`;

  const steel = new THREE.MeshStandardMaterial({
    color: '#45565B',
    metalness: 0.65,
    roughness: 0.42,
  });
  const fittings = new THREE.MeshStandardMaterial({
    color: '#708185',
    metalness: 0.55,
    roughness: 0.38,
  });
  const housing = new THREE.MeshStandardMaterial({
    color: '#26353A',
    metalness: 0.4,
    roughness: 0.55,
  });
  const panel = new THREE.MeshBasicMaterial({ color: '#111A1E' });
  const idle = new THREE.MeshBasicMaterial({ color: '#405054' });
  const white = new THREE.MeshBasicMaterial({ color: '#F2F5F3' });
  const teamMaterial = {
    petrol: new THREE.MeshBasicMaterial({ color: TEAM.petrol.color }),
    koralle: new THREE.MeshBasicMaterial({ color: TEAM.koralle.color }),
  };

  function addMesh(parent, geometry, material, x = 0, y = 0, z = 0) {
    const mesh = new THREE.Mesh(geometry, material);
    mesh.position.set(x, y, z);
    parent.add(mesh);
    return mesh;
  }

  function cylinder(radius, height, y, material) {
    return addMesh(
      root,
      new THREE.CylinderGeometry(radius, radius, height, 32),
      material,
      0,
      y,
    );
  }

  cylinder(0.30, 0.16, 0.08, fittings);
  cylinder(0.27, 0.13, 0.205, housing);
  cylinder(0.238, 2.48, 1.40, steel);
  cylinder(0.275, 0.09, 0.35, fittings);
  cylinder(0.275, 0.09, 2.51, fittings);
  cylinder(0.29, 0.13, 2.65, fittings);

  addMesh(root, new THREE.BoxGeometry(0.56, 0.74, 0.56), housing, 0, 3.06);
  addMesh(root, new THREE.BoxGeometry(0.60, 0.08, 0.60), fittings, 0, 3.46);

  function polygon(points) {
    const shape = new THREE.Shape();
    shape.moveTo(...points[0]);
    for (const point of points.slice(1)) shape.lineTo(...point);
    shape.closePath();
    return new THREE.ShapeGeometry(shape);
  }

  const segmentGeometry = polygon([
    [-0.071, 0],
    [-0.056, -0.014],
    [0.056, -0.014],
    [0.071, 0],
    [0.056, 0.014],
    [-0.056, 0.014],
  ]);
  const triangleGeometry = polygon([
    [-0.091, -0.063],
    [0.091, -0.063],
    [0, 0.095],
  ]);
  const squareGeometry = new THREE.PlaneGeometry(0.148, 0.148);
  const equalsGeometry = new THREE.PlaneGeometry(0.151, 0.026);
  const displayGeometry = new THREE.PlaneGeometry(0.46, 0.62);
  const gaugeGeometry = new THREE.BoxGeometry(0.214, 1.80, 0.072);
  const barGeometry = new THREE.PlaneGeometry(0.154, 0.105);

  function createFace(direction) {
    const face = new THREE.Group();
    face.rotation.y = direction * Math.PI / 2;
    root.add(face);

    const display = new THREE.Group();
    display.position.set(0, 3.06, 0.281);
    face.add(display);
    addMesh(display, displayGeometry, panel);

    const digit = new THREE.Group();
    digit.position.set(0, 0.109, 0.003);
    display.add(digit);

    const segmentPositions = [
      [0, 0.144, 0],
      [0.079, 0.072, Math.PI / 2],
      [0.079, -0.072, Math.PI / 2],
      [0, -0.144, 0],
      [-0.079, -0.072, Math.PI / 2],
      [-0.079, 0.072, Math.PI / 2],
      [0, 0, 0],
    ];
    const segments = segmentPositions.map(([x, y, rotation]) => {
      const segment = addMesh(digit, segmentGeometry, white, x, y);
      segment.rotation.z = rotation;
      return segment;
    });

    const symbols = new THREE.Group();
    symbols.position.set(0, -0.18, 0.003);
    display.add(symbols);

    const petrol = addMesh(symbols, triangleGeometry, teamMaterial.petrol);
    petrol.name = TEAM.petrol.symbol;
    const koralle = addMesh(symbols, squareGeometry, teamMaterial.koralle);
    koralle.name = TEAM.koralle.symbol;
    const tie = new THREE.Group();
    tie.name = 'Gleichstand';
    addMesh(tie, equalsGeometry, white, 0, 0.030);
    addMesh(tie, equalsGeometry, white, 0, -0.030);
    symbols.add(tie);

    addMesh(face, gaugeGeometry, housing, 0, 1.43, 0.235);
    const bars = Array.from({ length: 4 }, (_, index) =>
      addMesh(face, barGeometry, idle, 0, 0.80 + index * 0.42, 0.273),
    );

    return { segments, petrol, koralle, tie, bars };
  }

  const faces = [createFace(-1), createFace(1)];

  function clearResult() {
    for (const face of faces) {
      for (const segment of face.segments) segment.visible = false;
      face.petrol.visible = false;
      face.koralle.visible = false;
      face.tie.visible = false;
      for (const bar of face.bars) bar.material = idle;
    }
  }

  function showResult(petrolBid, koralleBid) {
    if (
      ![petrolBid, koralleBid].every(
        (bid) => Number.isInteger(bid) && bid >= 0 && bid <= 4,
      )
    ) {
      throw new RangeError('Pegelrohr: Beide Gebote müssen Ganzzahlen von 0 bis 4 sein.');
    }

    const value = ownTeam === 'petrol' ? petrolBid : koralleBid;
    const digit = DIGITS[value];

    for (const face of faces) {
      face.segments.forEach((segment, index) => {
        segment.visible = digit[index] === '1';
      });
      face.petrol.visible = petrolBid > koralleBid;
      face.koralle.visible = koralleBid > petrolBid;
      face.tie.visible = petrolBid === koralleBid;
      face.bars.forEach((bar, index) => {
        bar.material = index < value ? teamMaterial[ownTeam] : idle;
      });
    }
  }

  root.userData.team = ownTeam;
  root.userData.showResult = showResult;
  root.userData.clearResult = clearResult;
  clearResult();

  return root;
}
window.PEGELWERK_ASSETS.pegelRohr = createPegelRohr;
})();

// ---- rundenAnzeige.js (createRundenAnzeige) ----
(function () {
'use strict';
const THREE = window.THREE;
/* i18n: t() über window.I18N (js/i18n.js). Fehlt es (z. B. standalone Viewer),
   gilt der bisherige deutsche Text als Fallback. */
function i18nT(key, vars, fallback) {
  const I = (typeof window !== 'undefined') ? window.I18N : null;
  return (I && typeof I.t === 'function') ? I.t(key, vars, fallback) : fallback;
}
function i18nLang() {
  const I = (typeof window !== 'undefined') ? window.I18N : null;
  return (I && typeof I.getLanguage === 'function') ? I.getLanguage() : 'de';
}

const WIDTH = 4.2;
const DEPTH = 0.25;
const HEIGHT = 1.4;
const SCREEN_WIDTH = 4;
const SCREEN_HEIGHT = 1.2;
const CANVAS_WIDTH = 1200;
const CANVAS_HEIGHT = 360;

const PETROL = '#007F86';
const KORALLE = '#FF795E';
const WHITE = '#F2F7FA';
const MUTED = '#B6C8D1';
const ACCENT = '#FFD36D';

const CHAMBERS = [
  ['welle', 'WELLE'],
  ['ring', 'RING'],
  ['zahn', 'ZAHN'],
];

function integer(value, min, max, fallback) {
  return Number.isFinite(value)
    ? Math.min(max, Math.max(min, Math.floor(value)))
    : fallback;
}

function marker(ctx, team, x, y, size) {
  const half = size / 2;
  ctx.fillStyle = team === 'petrol' ? PETROL : KORALLE;
  ctx.strokeStyle = WHITE;
  ctx.lineWidth = 2;

  ctx.beginPath();
  if (team === 'petrol') {
    ctx.moveTo(x, y - half);
    ctx.lineTo(x + half, y + half);
    ctx.lineTo(x - half, y + half);
    ctx.closePath();
  } else {
    ctx.rect(x - half, y - half, size, size);
  }
  ctx.fill();
  ctx.stroke();
}

function label(ctx, text, x, y, size, {
  align = 'center',
  color = WHITE,
  weight = 700,
} = {}) {
  ctx.font = `${weight} ${size}px system-ui, sans-serif`;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.fillStyle = color;
  ctx.fillText(text, x, y);
}

function panel(ctx, x, y, width, height, fill, border) {
  ctx.fillStyle = fill;
  ctx.fillRect(x, y, width, height);
  ctx.strokeStyle = border;
  ctx.lineWidth = 2;
  ctx.strokeRect(x + 1, y + 1, width - 2, height - 2);
}

function teamLabel(team) {
  return team === 'petrol'
    ? i18nT('models.rundenanzeige.team.petrol', null, 'PETROL')
    : i18nT('models.rundenanzeige.team.koralle', null, 'KORALLE');
}

function drawScore(ctx, x, team, score) {
  const isPetrol = team === 'petrol';
  panel(ctx, x, 120, 568, 84, '#172630', isPetrol ? PETROL : KORALLE);
  marker(ctx, team, x + 38, 162, 30);
  label(ctx, teamLabel(team), x + 70, 162, 32, {
    align: 'left',
  });
  label(ctx, String(score), x + 538, 162, 56, { align: 'right' });
}

function drawResult(ctx, index, key, de, bid) {
  const x = 24 + index * 388;
  const center = x + 188;
  const petrol = bid?.[0];
  const koralle = bid?.[1];
  const known = petrol !== undefined && koralle !== undefined;
  const winner = !known || petrol === koralle
    ? null
    : petrol > koralle ? 'petrol' : 'koralle';
  const border = winner === 'petrol' ? PETROL : winner === 'koralle' ? KORALLE : '#405661';

  panel(ctx, x, 220, 376, 116, '#172630', border);
  label(ctx, i18nT(`models.rundenanzeige.chamber.${key}`, null, de), center, 242, 22, { color: MUTED });

  if (!known) {
    label(ctx, i18nT('models.rundenanzeige.pending', null, 'Ergebnis ausstehend'), center, 286, 24, { color: MUTED });
    return;
  }

  marker(ctx, 'petrol', center - 84, 278, 18);
  label(ctx, String(petrol), center - 54, 278, 30);
  label(ctx, ':', center, 278, 28, { color: MUTED });
  label(ctx, String(koralle), center + 54, 278, 30);
  marker(ctx, 'koralle', center + 84, 278, 18);
  label(
    ctx,
    winner === 'petrol' ? i18nT('models.rundenanzeige.petrolWins', null, 'PETROL GEWINNT')
      : winner === 'koralle' ? i18nT('models.rundenanzeige.koralleWins', null, 'KORALLE GEWINNT')
        : i18nT('models.rundenanzeige.tie', null, '= GLEICHSTAND'),
    center, 313, 21,
  );
}

/**
 * Variante a: Westvorplatz. Variante b: Ostvorplatz.
 * Die Gruppe wird am Montageort platziert; ihr lokaler Ursprung liegt an
 * der Unterkante in der Mitte. Beide Seiten sind lesbar. Die Breite von
 * 4,2 m gilt entlang der lokalen X-Achse vor der Ausrichtung.
 *
 * group.userData.setState(snapshot) ersetzt den sichtbaren Zustand:
 * {
 *   phase: 'play' | 'evaluation',
 *   round: 1,                  // 1 bis 8
 *   secondsLeft: 30,           // Restzeit der aktuellen Phase
 *   scores: { petrol: 0, koralle: 0 },
 *   bids: {                    // optional; nur in der Auswertung anzeigen
 *     welle: { petrol: 4, koralle: 1 },
 *     ring:  { petrol: 0, koralle: 3 },
 *     zahn:  { petrol: 2, koralle: 2 },
 *   },
 * }
 *
 * Die Spielsteuerung liefert Zeit und Punktestand. An Clients während der
 * Spielzeit keine gegnerischen Gebote senden; die Anzeige filtert nur visuell.
 * group.userData.dispose() gibt die Grafikressourcen der Instanz frei.
 */
function createRundenAnzeige(variant = 'a') {
  const east = variant === 'b';
  const group = new THREE.Group();
  group.name = east ? 'Rundenanzeige Ost' : 'Rundenanzeige West';
  group.rotation.y = east ? Math.PI / 2 : -Math.PI / 2;

  const canvas = typeof document !== 'undefined'
    ? document.createElement('canvas')
    : new OffscreenCanvas(CANVAS_WIDTH, CANVAS_HEIGHT);
  canvas.width = CANVAS_WIDTH;
  canvas.height = CANVAS_HEIGHT;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('Die Rundenanzeige benötigt einen 2D-Canvas-Kontext.');
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;

  const caseGeometry = new THREE.BoxGeometry(WIDTH, HEIGHT, DEPTH - 0.004);
  const caseMaterial = new THREE.MeshStandardMaterial({
    color: '#283940',
    metalness: 0.35,
    roughness: 0.65,
  });
  const housing = new THREE.Mesh(caseGeometry, caseMaterial);
  housing.name = 'Gehäuse';
  housing.position.y = HEIGHT / 2;
  group.add(housing);

  const screenGeometry = new THREE.PlaneGeometry(SCREEN_WIDTH, SCREEN_HEIGHT);
  const screenMaterial = new THREE.MeshBasicMaterial({
    map: texture,
    toneMapped: false,
  });

  for (const side of [1, -1]) {
    const screen = new THREE.Mesh(screenGeometry, screenMaterial);
    screen.name = side === 1 ? 'Anzeige vorn' : 'Anzeige hinten';
    screen.position.set(0, HEIGHT / 2, side * DEPTH / 2);
    screen.rotation.y = side === 1 ? 0 : Math.PI;
    group.add(screen);
  }

  let lastFrame = '';
  let lastSnapshot = {};
  let disposed = false;

  group.userData.setState = function setState(snapshot = {}) {
    if (disposed) return;
    lastSnapshot = snapshot;

    const evaluating = snapshot.phase === 'evaluation';
    const round = integer(snapshot.round, 1, 8, 1);
    const duration = evaluating ? 5 : 30;
    const seconds = integer(Math.ceil(snapshot.secondsLeft), 0, duration, duration);
    const petrolScore = integer(snapshot.scores?.petrol, 0, 24, 0);
    const koralleScore = integer(snapshot.scores?.koralle, 0, 24, 0);
    const results = evaluating
      ? CHAMBERS.map(([key]) => {
          const bid = snapshot.bids?.[key];
          if (!Number.isInteger(bid?.petrol) || bid.petrol < 0 || bid.petrol > 4 ||
              !Number.isInteger(bid?.koralle) || bid.koralle < 0 || bid.koralle > 4) {
            return null;
          }
          return [bid.petrol, bid.koralle];
        })
      : [];

    const frame = JSON.stringify([
      i18nLang(), evaluating, round, seconds, petrolScore, koralleScore, results,
    ]);
    if (frame === lastFrame) return;
    lastFrame = frame;

    ctx.fillStyle = '#0B151C';
    ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
    ctx.fillStyle = evaluating ? ACCENT : '#75919F';
    ctx.fillRect(0, 0, CANVAS_WIDTH, 6);

    label(
      ctx,
      i18nT('models.rundenanzeige.round', { round }, `RUNDE ${round} / 8`),
      24, 65, 34, { align: 'left' },
    );
    label(ctx, evaluating
      ? i18nT('models.rundenanzeige.evaluation', null, 'AUSWERTUNG')
      : i18nT('models.rundenanzeige.playTime', null, 'SPIELZEIT'),
    600, 38, 22, {
      color: evaluating ? ACCENT : MUTED,
    });
    label(ctx, `0:${String(seconds).padStart(2, '0')}`, 600, 80, 56, {
      color: evaluating ? ACCENT : WHITE,
    });
    label(ctx, i18nT('models.rundenanzeige.title', null, 'PEGELWERK'), 1176, 65, 26, { align: 'right', color: MUTED });

    drawScore(ctx, 24, 'petrol', petrolScore);
    drawScore(ctx, 608, 'koralle', koralleScore);

    if (evaluating) {
      CHAMBERS.forEach(([key, de], index) => drawResult(ctx, index, key, de, results[index]));
    } else {
      label(ctx, i18nT('models.rundenanzeige.chamberResults', null, 'KAMMERERGEBNISSE NACH RUNDENENDE'), 600, 272, 25, { color: MUTED });
    }

    texture.needsUpdate = true;
  };

  // Sprachwechsel: zuletzt gezeigten Stand mit neuer Sprache neu zeichnen.
  const onLangChange = () => {
    if (disposed) return;
    lastFrame = '';
    group.userData.setState(lastSnapshot);
  };
  if (typeof window !== 'undefined' && window.I18N && window.I18N.onChange) {
    window.I18N.onChange(onLangChange);
  }

  group.userData.dispose = function dispose() {
    if (disposed) return;
    disposed = true;
    if (typeof window !== 'undefined' && window.I18N && window.I18N.offChange) {
      window.I18N.offChange(onLangChange);
    }
    texture.dispose();
    screenMaterial.dispose();
    screenGeometry.dispose();
    caseMaterial.dispose();
    caseGeometry.dispose();
  };

  group.userData.setState();
  return group;
}
window.PEGELWERK_ASSETS.rundenAnzeige = createRundenAnzeige;
})();

// ---- querKran.js (createQuerKran) ----
(function () {
'use strict';
const THREE = window.THREE;
function createQuerKran(variant = 'a') {
  // Ursprung auf Hallenbodenhöhe; die Traverse verläuft entlang der Z-Achse.
  // Außenmaße: 4 × 62 × 2,4 m. Unterkante y = 6,6 m, Oberkante y = 9 m.
  const crane = new THREE.Group();
  crane.name = 'Querkran';
  crane.userData = {
    variant,
    decorative: true,
    collidable: false,
    walkable: false,
  };

  const yellow = new THREE.MeshStandardMaterial({
    color: 0xf4c430,
    roughness: 0.65,
    metalness: 0.28,
  });
  const darkSteel = new THREE.MeshStandardMaterial({
    color: 0x34383b,
    roughness: 0.78,
    metalness: 0.35,
  });

  const unitBox = new THREE.BoxGeometry(1, 1, 1);
  const up = new THREE.Vector3(0, 1, 0);

  function box(name, material, width, height, depth, x, y, z) {
    const mesh = new THREE.Mesh(unitBox, material);
    mesh.name = name;
    mesh.scale.set(width, height, depth);
    mesh.position.set(x, y, z);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    crane.add(mesh);
    return mesh;
  }

  function brace(name, material, from, to, thickness) {
    const start = new THREE.Vector3(...from);
    const axis = new THREE.Vector3(...to).sub(start);
    const length = axis.length();
    const center = start.addScaledVector(axis, 0.5);
    const mesh = box(
      name, material, thickness, length, thickness, center.x, center.y, center.z,
    );
    mesh.quaternion.setFromUnitVectors(up, axis.multiplyScalar(1 / length));
    return mesh;
  }

  const side = 1.81;
  const lower = 6.75;
  const upper = 8.85;
  const endNode = 30.78;
  const bays = 12;
  const nodes = Array.from({ length: bays + 1 }, (_, i) => (
    (i - bays / 2) * (2 * endNode / bays)
  ));

  for (const x of [-side, side]) {
    box('Untergurt', yellow, 0.38, 0.30, 62, x, lower, 0);
    box('Obergurt', yellow, 0.38, 0.30, 62, x, upper, 0);

    nodes.forEach((z, i) => {
      box('Fachwerkpfosten', yellow, 0.30, upper - lower, 0.28,
        x, (lower + upper) / 2, z);

      if (i < bays) {
        const rising = i % 2 === 0;
        brace('Fachwerkdiagonale', yellow,
          [x, rising ? lower : upper, z],
          [x, rising ? upper : lower, nodes[i + 1]],
          0.22);
      }
    });
  }

  nodes.forEach((z, i) => {
    box('Unterer Querträger', yellow, 3.62, 0.24, 0.30, 0, lower, z);
    box('Oberer Querträger', yellow, 3.62, 0.24, 0.30, 0, upper, z);

    if (i < bays) {
      const x = i % 2 === 0 ? -side : side;
      brace('Oberer Windverband', yellow,
        [x, upper, z], [-x, upper, nodes[i + 1]], 0.16);
    }
  });

  // Nur die Auflager der Traverse; die Kranböcke sind ein eigener Baustein.
  for (const z of [-30, 30]) {
    box('Auflagerplatte', darkSteel, 2.30, 0.16, 2, 0, 6.68, z);
    box('Auflagerquerträger', yellow, 3.70, 0.38, 0.78, 0, 6.92, z);
  }

  // Beidseitige Warnmarkierung über der Mitte des Quergangs.
  const stripes = new THREE.Shape();
  for (let i = 0; i < 4; i += 1) {
    const u = -0.78 + i * 0.34;
    stripes.moveTo(u, -0.26);
    stripes.lineTo(u + 0.15, -0.26);
    stripes.lineTo(u + 0.53, 0.26);
    stripes.lineTo(u + 0.38, 0.26);
    stripes.closePath();
  }
  const stripeGeometry = new THREE.ShapeGeometry(stripes);

  for (const sign of [-1, 1]) {
    box('Warnfeld', darkSteel, 0.04, 0.62, 1.82, sign * 1.963, 7.8, 0);

    const marking = new THREE.Mesh(stripeGeometry, yellow);
    marking.name = 'Gelbe Warnstreifen';
    marking.position.set(sign * 1.984, 7.8, 0);
    marking.rotation.y = sign * Math.PI / 2;
    marking.receiveShadow = true;
    crane.add(marking);
  }

  return crane;
}
window.PEGELWERK_ASSETS.querKran = createQuerKran;
})();

// ---- kranBock.js (createKranBock) ----
(function () {
'use strict';
const THREE = window.THREE;
function createKranBock(variant = 'a') {
  const group = new THREE.Group();
  group.name = 'kranBock';
  group.userData.variant = variant;

  // Eine Stütze pro Instanz. Der Ursprung liegt mittig auf dem Hallenboden.
  // Die Halle platziert die Stützen bei (0, 0, -30) und (0, 0, 30).
  // Außenmaß (X × Z × Y): 2,4 × 2,4 × 6,6 m.
  const steel = new THREE.MeshStandardMaterial({
    color: 0x39454c,
    metalness: 0.65,
    roughness: 0.48,
  });
  const edgeSteel = new THREE.MeshStandardMaterial({
    color: 0x232b30,
    metalness: 0.7,
    roughness: 0.5,
  });
  const yellow = new THREE.MeshStandardMaterial({
    color: 0xf0b927,
    metalness: 0.3,
    roughness: 0.53,
  });
  const boltSteel = new THREE.MeshStandardMaterial({
    color: 0x758089,
    metalness: 0.8,
    roughness: 0.4,
  });

  function addMesh(name, geometry, material, x, y, z) {
    const mesh = new THREE.Mesh(geometry, material);
    mesh.name = name;
    mesh.position.set(x, y, z);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    group.add(mesh);
    return mesh;
  }

  function box(name, width, height, depth, x, y, z, material) {
    return addMesh(
      name,
      new THREE.BoxGeometry(width, height, depth),
      material,
      x,
      y,
      z,
    );
  }

  box('Fussplatte', 2.4, 0.28, 2.4, 0, 0.14, 0, edgeSteel);
  box('Sockel', 1.6, 0.44, 1.6, 0, 0.5, 0, steel);
  box('Stahlstuetze', 1.2, 5.28, 1.2, 0, 3.36, 0, steel);

  // Durchgehende Versteifungsrippen auf allen vier Seiten.
  for (const side of [-1, 1]) {
    box('Laengsrippe X', 0.22, 5.28, 0.18, side * 0.68, 3.36, 0, edgeSteel);
    box('Laengsrippe Z', 0.18, 5.28, 0.22, 0, 3.36, side * 0.68, edgeSteel);
  }

  // Die Oberkante der Lagerplatte schließt bei y = 6,6 m an die Traverse an.
  box('Kranlager', 1.8, 0.36, 1.8, 0, 6.18, 0, yellow);
  box('Lagerplatte', 2.4, 0.24, 2.4, 0, 6.48, 0, edgeSteel);

  const washerGeometry = new THREE.CylinderGeometry(0.13, 0.13, 0.03, 12);
  const nutGeometry = new THREE.CylinderGeometry(0.092, 0.092, 0.08, 6);
  for (const x of [-0.94, 0.94]) {
    for (const z of [-0.94, 0.94]) {
      addMesh('Unterlegscheibe', washerGeometry, boltSteel, x, 0.295, z);
      addMesh('Ankermutter', nutGeometry, boltSteel, x, 0.35, z);
    }
  }

  return group;
}
window.PEGELWERK_ASSETS.kranBock = createKranBock;
})();

// ---- wartungsKiste.js (createWartungsKiste) ----
(function () {
'use strict';
const THREE = window.THREE;
function createWartungsKiste(variant = 'a') {
  const kiste = new THREE.Group();
  kiste.name = `Wartungskiste_${variant}`;

  const rumpf = new THREE.MeshStandardMaterial({
    color: 0x52616a,
    roughness: 0.78,
    metalness: 0.32,
  });
  const rahmen = new THREE.MeshStandardMaterial({
    color: 0x303b42,
    roughness: 0.72,
    metalness: 0.48,
  });
  const stahl = new THREE.MeshStandardMaterial({
    color: 0x87959b,
    roughness: 0.48,
    metalness: 0.65,
  });
  const dunkel = new THREE.MeshStandardMaterial({
    color: 0x1f292e,
    roughness: 0.9,
  });
  const markierung = new THREE.MeshStandardMaterial({
    color: 0xd3a64a,
    roughness: 0.82,
  });

  function quader(name, breite, hoehe, tiefe, x, y, z, material) {
    const mesh = new THREE.Mesh(
      new THREE.BoxGeometry(breite, hoehe, tiefe),
      material,
    );
    mesh.name = name;
    mesh.position.set(x, y, z);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    kiste.add(mesh);
    return mesh;
  }

  // Ursprung mittig auf dem Boden; Außenmaß: 2,8 × 1,4 × 1,2 m (X × Z × Y).
  for (const seite of [-1, 1]) {
    quader('Bodenkufe', 2.56, 0.13, 0.27, 0, 0.065, seite * 0.43, rahmen);
  }
  quader('Bodenrahmen', 2.74, 0.12, 1.34, 0, 0.16, 0, rahmen);
  quader('Korpus', 2.70, 0.81, 1.30, 0, 0.605, 0, rumpf);
  quader('Deckelrahmen', 2.80, 0.13, 1.40, 0, 1.075, 0, rahmen);
  quader('Deckelplatte', 2.68, 0.06, 1.28, 0, 1.17, 0, rumpf);

  for (const seite of [-1, 1]) {
    const z = seite;

    for (const x of [-1.24, 1.24]) {
      quader('Eckverstärkung', 0.15, 0.81, 0.06, x, 0.605, z * 0.65, rahmen);

      for (const y of [0.27, 0.92]) {
        quader('Nietkopf', 0.04, 0.04, 0.012, x, y, z * 0.683, stahl);
      }
    }

    quader('Versteifungsrippe', 2.31, 0.09, 0.035, 0, 0.35, z * 0.656, rahmen);

    for (const x of [-0.88, 0.88]) {
      quader('Verschlussplatte', 0.18, 0.17, 0.025, x, 0.925, z * 0.659, dunkel);
      quader('Deckelöse', 0.14, 0.055, 0.025, x, 1.033, z * 0.687, stahl);
      quader('Spannbügel', 0.08, 0.13, 0.032, x, 0.969, z * 0.682, stahl);
    }

    quader('Warnfeld', 0.56, 0.19, 0.016, 0, 0.66, z * 0.654, dunkel);
    for (const x of [-0.16, 0, 0.16]) {
      const streifen = quader(
        'Warnstreifen', 0.052, 0.17, 0.008, x, 0.66, z * 0.664, markierung,
      );
      streifen.rotation.z = -seite * Math.PI / 5;
    }

    const x = seite;
    quader('Griffmulde', 0.02, 0.20, 0.42, x * 1.352, 0.68, 0, dunkel);
    for (const griffZ of [-0.14, 0.14]) {
      quader('Griffhalter', 0.038, 0.09, 0.05, x * 1.368, 0.68, griffZ, rahmen);
    }
    quader('Tragegriff', 0.024, 0.04, 0.32, x * 1.381, 0.68, 0, stahl);
  }

  return kiste;
}
window.PEGELWERK_ASSETS.wartungsKiste = createWartungsKiste;
})();

// ---- kammerSchild.js (createKammerSchild) ----
(function () {
'use strict';
const THREE = window.THREE;
const VARIANTS = {
  a: { name: 'Welle', label: 'WELLE' },
  b: { name: 'Ring', label: 'RING' },
  c: { name: 'Zahn', label: 'ZAHN' },
};

// Vektorschrift aus normierten Strichzügen: x = Zeichenbreite, y = 0 bis 1.
const GLYPHS = {
  W: [0.84, [[[0, 1], [0.18, 0], [0.42, 0.65], [0.66, 0], [0.84, 1]]]],
  E: [0.57, [[[0.57, 1], [0, 1], [0, 0], [0.57, 0]], [[0, 0.52], [0.46, 0.52]]]],
  L: [0.52, [[[0, 1], [0, 0], [0.52, 0]]]],
  R: [0.62, [
    [[0, 0], [0, 1], [0.43, 1], [0.58, 0.89], [0.58, 0.65], [0.43, 0.53], [0, 0.53]],
    [[0.30, 0.53], [0.62, 0]],
  ]],
  I: [0.38, [[[0, 1], [0.38, 1]], [[0.19, 1], [0.19, 0]], [[0, 0], [0.38, 0]]]],
  N: [0.63, [[[0, 0], [0, 1], [0.63, 0], [0.63, 1]]]],
  G: [0.65, [[
    [0.64, 0.85], [0.50, 1], [0.16, 1], [0, 0.84], [0, 0.16],
    [0.16, 0], [0.50, 0], [0.65, 0.15], [0.65, 0.46], [0.37, 0.46],
  ]]],
  Z: [0.60, [[[0, 1], [0.60, 1], [0, 0], [0.60, 0]]]],
  A: [0.68, [[[0, 0], [0.34, 1], [0.68, 0]], [[0.136, 0.40], [0.544, 0.40]]]],
  H: [0.62, [[[0, 0], [0, 1]], [[0.62, 0], [0.62, 1]], [[0, 0.52], [0.62, 0.52]]]],
};

function buildStrokes(paths, width) {
  const positions = [];
  const radius = width / 2;
  const capSegments = 12;

  function triangle(a, b, c) {
    positions.push(a[0], a[1], 0, b[0], b[1], 0, c[0], c[1], 0);
  }

  function cap(point) {
    const [x, y] = point;
    for (let i = 0; i < capSegments; i++) {
      const a = (i / capSegments) * Math.PI * 2;
      const b = ((i + 1) / capSegments) * Math.PI * 2;
      triangle(
        point,
        [x + radius * Math.cos(a), y + radius * Math.sin(a)],
        [x + radius * Math.cos(b), y + radius * Math.sin(b)],
      );
    }
  }

  for (const { points, closed = false } of paths) {
    for (const point of points) cap(point);

    const segmentCount = closed ? points.length : points.length - 1;
    for (let i = 0; i < segmentCount; i++) {
      const [ax, ay] = points[i];
      const [bx, by] = points[(i + 1) % points.length];
      const dx = bx - ax;
      const dy = by - ay;
      const length = Math.hypot(dx, dy);
      if (length === 0) continue;

      const nx = (-dy / length) * radius;
      const ny = (dx / length) * radius;
      const aLeft = [ax + nx, ay + ny];
      const aRight = [ax - nx, ay - ny];
      const bLeft = [bx + nx, by + ny];
      const bRight = [bx - nx, by - ny];
      triangle(aLeft, aRight, bLeft);
      triangle(bLeft, aRight, bRight);
    }
  }

  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  return geometry;
}

function buildLabel(label) {
  const height = 0.34;
  const spacing = 0.23;
  const glyphs = Array.from(label, (letter) => GLYPHS[letter]);
  const width = glyphs.reduce((sum, [advance]) => sum + advance, 0)
    + spacing * (glyphs.length - 1);
  const paths = [];
  let x = -width * height / 2;

  for (const [advance, strokes] of glyphs) {
    for (const stroke of strokes) {
      paths.push({
        points: stroke.map(([u, v]) => [x + u * height, (v - 0.5) * height]),
      });
    }
    x += (advance + spacing) * height;
  }

  return buildStrokes(paths, 0.045);
}

function buildSymbol(variant) {
  if (variant === 'b') {
    const points = Array.from({ length: 48 }, (_, i) => {
      const angle = (i / 48) * Math.PI * 2;
      return [0.203 * Math.cos(angle), 0.203 * Math.sin(angle)];
    });
    return buildStrokes([{ points, closed: true }], 0.058);
  }

  if (variant === 'c') {
    return buildStrokes([{
      points: [
        [-0.253, -0.126], [-0.169, 0.126], [-0.084, -0.126],
        [0, 0.126], [0.084, -0.126], [0.169, 0.126], [0.253, -0.126],
      ],
    }], 0.058);
  }

  const points = Array.from({ length: 37 }, (_, i) => {
    const t = i / 36;
    return [(t - 0.5) * 0.51, 0.137 * Math.sin(t * Math.PI * 4)];
  });
  return buildStrokes([{ points }], 0.058);
}

/**
 * Mittig geankertes Schild, 2,8 × 0,18 × 0,9 m (Breite × Tiefe × Höhe).
 * Leseflächen zeigen lokal nach ±Z. Am Schleusenportal um Y um π/2 drehen,
 * damit das Schild aus beiden Richtungen des Ost–West-Laufwegs lesbar ist.
 */
function createKammerSchild(variant = 'a') {
  const key = variant === 'b' || variant === 'c' ? variant : 'a';
  const { name, label } = VARIANTS[key];
  const sign = new THREE.Group();
  sign.name = `KammerSchild_${name}`;

  const steel = new THREE.MeshStandardMaterial({
    color: 0x68767a,
    metalness: 0.55,
    roughness: 0.48,
  });
  const panel = new THREE.MeshBasicMaterial({ color: 0x172327 });
  const divider = new THREE.MeshBasicMaterial({ color: 0x869495 });
  const lettering = new THREE.MeshBasicMaterial({
    color: 0xf5f0df,
    toneMapped: false,
  });

  function addMesh(parent, geometry, material, x = 0, y = 0, z = 0) {
    const mesh = new THREE.Mesh(geometry, material);
    mesh.position.set(x, y, z);
    parent.add(mesh);
    return mesh;
  }

  addMesh(sign, new THREE.BoxGeometry(2.8, 0.9, 0.14), steel);

  const horizontalRail = new THREE.BoxGeometry(2.8, 0.07, 0.18);
  const verticalRail = new THREE.BoxGeometry(0.07, 0.76, 0.18);
  for (const side of [-1, 1]) {
    addMesh(sign, horizontalRail, steel, 0, side * 0.415);
    addMesh(sign, verticalRail, steel, side * 1.365);
  }

  const faceGeometry = new THREE.PlaneGeometry(2.66, 0.76);
  const dividerGeometry = new THREE.PlaneGeometry(0.016, 0.56);
  const symbolGeometry = buildSymbol(key);
  const labelGeometry = buildLabel(label);
  const fastenerGeometry = new THREE.CylinderGeometry(0.024, 0.024, 0.009, 12);
  fastenerGeometry.rotateX(Math.PI / 2);

  for (const [side, rotation] of [['Vorderseite', 0], ['Rückseite', Math.PI]]) {
    const face = new THREE.Group();
    face.name = side;
    face.rotation.y = rotation;
    sign.add(face);

    addMesh(face, faceGeometry, panel, 0, 0, 0.075);
    addMesh(face, dividerGeometry, divider, -0.52, 0, 0.081);
    addMesh(face, symbolGeometry, lettering, -0.91, 0, 0.082);
    addMesh(face, labelGeometry, lettering, 0.43, 0, 0.082);

    for (const x of [-1.26, 1.26]) {
      for (const y of [-0.30, 0.30]) {
        addMesh(face, fastenerGeometry, steel, x, y, 0.082);
      }
    }
  }

  return sign;
}
window.PEGELWERK_ASSETS.kammerSchild = createKammerSchild;
})();

// ---- ventilrad.js (createVentilRad) ----
(function () {
'use strict';
const THREE = window.THREE;
// Absperrventil mit großem Handrad für Level 18 „Pegelwerk“.
// Außenmaß ≈ 0,92 × 1,95 × 0,92 m, Ursprung unten mittig.
// Variante a: bernsteinfarbenes Rad (Süßwasser), Variante b: oxidrotes Rad (Salzwasser).
function createVentilRad(variant = 'a') {
  const isB = variant === 'b';
  const ventil = new THREE.Group();
  ventil.name = `Ventilrad_${variant}`;

  const guss = new THREE.MeshStandardMaterial({ color: 0x3c4b52, roughness: 0.82, metalness: 0.38 });
  const rohr = new THREE.MeshStandardMaterial({ color: 0x52666e, roughness: 0.6, metalness: 0.55 });
  const flansch = new THREE.MeshStandardMaterial({ color: 0x2b363c, roughness: 0.7, metalness: 0.5 });
  const stahl = new THREE.MeshStandardMaterial({ color: 0x8b9aa0, roughness: 0.45, metalness: 0.7 });
  const rad = new THREE.MeshStandardMaterial({ color: isB ? 0x9a4030 : 0xd3a64a, roughness: 0.62, metalness: 0.25 });
  const markierung = new THREE.MeshStandardMaterial({ color: 0xe8dcc0, roughness: 0.85 });

  function add(geo, mat, x, y, z) {
    const m = new THREE.Mesh(geo, mat);
    m.position.set(x, y, z);
    m.castShadow = true;
    m.receiveShadow = true;
    ventil.add(m);
    return m;
  }

  // Bodenflansch + Grundrohr
  add(new THREE.CylinderGeometry(0.42, 0.46, 0.1, 12), flansch, 0, 0.05, 0);
  add(new THREE.CylinderGeometry(0.3, 0.34, 0.08, 12), guss, 0, 0.14, 0);
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    add(new THREE.CylinderGeometry(0.035, 0.035, 0.05, 6), stahl, Math.cos(a) * 0.36, 0.12, Math.sin(a) * 0.36);
  }
  add(new THREE.CylinderGeometry(0.17, 0.17, 0.62, 12), rohr, 0, 0.48, 0);
  add(new THREE.CylinderGeometry(0.23, 0.23, 0.08, 12), flansch, 0, 0.82, 0);

  // Ventilkörper (Kugelform mit seitlichem Stutzen)
  const koerper = add(new THREE.SphereGeometry(0.24, 12, 10), guss, 0, 1.0, 0);
  koerper.scale.set(1, 0.92, 1);
  add(new THREE.CylinderGeometry(0.15, 0.15, 0.26, 10), guss, 0.34, 1.0, 0).rotation.z = Math.PI / 2;
  add(new THREE.CylinderGeometry(0.2, 0.2, 0.05, 10), flansch, 0.48, 1.0, 0).rotation.z = Math.PI / 2;
  add(new THREE.CylinderGeometry(0.2, 0.2, 0.05, 10), flansch, 0.2, 1.0, 0).rotation.z = Math.PI / 2;

  // Spindel + Stopfbuchse
  add(new THREE.CylinderGeometry(0.11, 0.14, 0.16, 8), guss, 0, 1.24, 0);
  add(new THREE.CylinderGeometry(0.045, 0.045, 0.44, 8), stahl, 0, 1.46, 0);

  // Handrad (Torus + 4 Speichen + Nabe), waagerecht bei y ≈ 1.72
  const radY = 1.72;
  const kranz = add(new THREE.TorusGeometry(0.42, 0.04, 8, 22), rad, 0, radY, 0);
  kranz.rotation.x = Math.PI / 2;
  const innen = add(new THREE.TorusGeometry(0.3, 0.022, 6, 18), rad, 0, radY, 0);
  innen.rotation.x = Math.PI / 2;
  add(new THREE.CylinderGeometry(0.08, 0.08, 0.1, 8), rad, 0, radY, 0);
  add(new THREE.CylinderGeometry(0.03, 0.03, 0.05, 6), stahl, 0, radY + 0.07, 0);
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2 + Math.PI / 4;
    const sp = add(new THREE.BoxGeometry(0.38, 0.035, 0.05), rad, Math.cos(a) * 0.21, radY, Math.sin(a) * 0.21);
    sp.rotation.y = -a;
  }
  // Griffknauf am Kranz
  add(new THREE.CylinderGeometry(0.032, 0.032, 0.16, 8), rad, 0.42, radY + 0.09, 0);

  // Richtungspfeil + Typenschild am Hals
  add(new THREE.BoxGeometry(0.3, 0.16, 0.03), markierung, 0, 0.48, 0.18);
  add(new THREE.BoxGeometry(0.2, 0.05, 0.035), rad, 0, 0.51, 0.19);
  add(new THREE.BoxGeometry(0.12, 0.04, 0.035), guss, -0.04, 0.44, 0.19);
  // Kleines Handrad-Anschlagblech
  add(new THREE.BoxGeometry(0.06, 0.1, 0.06), guss, 0.16, 1.47, 0.1);

  return ventil;
}
window.PEGELWERK_ASSETS.ventilrad = createVentilRad;
})();

// ---- druckbehaelter.js (createDruckBehaelter) ----
(function () {
'use strict';
const THREE = window.THREE;
// Druckkessel (Windkessel) für Level 18 „Pegelwerk“.
// Außenmaß ≈ 1,5 × 3,6 × 1,5 m, Ursprung unten mittig.
// Variante a: schiefergrauer Kessel mit Bernsteinring, Variante b: bronzefarbener Kessel mit Petrolring.
function createDruckBehaelter(variant = 'a') {
  const isB = variant === 'b';
  const kessel = new THREE.Group();
  kessel.name = `Druckbehaelter_${variant}`;

  const mantel = new THREE.MeshStandardMaterial({ color: isB ? 0x6b5a44 : 0x55686f, roughness: 0.55, metalness: 0.5 });
  const kappe = new THREE.MeshStandardMaterial({ color: isB ? 0x5a4a38 : 0x45545b, roughness: 0.6, metalness: 0.5 });
  const band = new THREE.MeshStandardMaterial({ color: isB ? 0x0f5a5e : 0xd3a64a, roughness: 0.6, metalness: 0.3 });
  const stahl = new THREE.MeshStandardMaterial({ color: 0x8b9aa0, roughness: 0.42, metalness: 0.72 });
  const dunkel = new THREE.MeshStandardMaterial({ color: 0x232d32, roughness: 0.85, metalness: 0.3 });
  const glas = new THREE.MeshStandardMaterial({ color: 0xe6eadf, roughness: 0.25, metalness: 0.1, emissive: 0xd9c79a, emissiveIntensity: 0.3 });
  const zeiger = new THREE.MeshStandardMaterial({ color: 0x8a2f22, roughness: 0.7 });

  function add(geo, mat, x, y, z) {
    const m = new THREE.Mesh(geo, mat);
    m.position.set(x, y, z);
    m.castShadow = true;
    m.receiveShadow = true;
    kessel.add(m);
    return m;
  }

  // Füße (3 Stück) + Sattel
  for (let i = 0; i < 3; i++) {
    const a = (i / 3) * Math.PI * 2 + Math.PI / 6;
    const fuss = add(new THREE.BoxGeometry(0.2, 0.46, 0.3), dunkel, Math.cos(a) * 0.46, 0.23, Math.sin(a) * 0.46);
    fuss.rotation.y = -a;
    add(new THREE.BoxGeometry(0.34, 0.05, 0.42), dunkel, Math.cos(a) * 0.46, 0.025, Math.sin(a) * 0.46).rotation.y = -a;
  }

  // Kesselzylinder + Kappen
  add(new THREE.CylinderGeometry(0.62, 0.62, 1.9, 18), mantel, 0, 1.42, 0);
  const unten = add(new THREE.SphereGeometry(0.62, 18, 8, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), kappe, 0, 0.47, 0);
  unten.scale.set(1, 0.62, 1);
  const oben = add(new THREE.SphereGeometry(0.62, 18, 8, 0, Math.PI * 2, 0, Math.PI / 2), kappe, 0, 2.37, 0);
  oben.scale.set(1, 0.62, 1);

  // Bänder
  for (const y of [0.72, 1.42, 2.12]) {
    add(new THREE.CylinderGeometry(0.645, 0.645, 0.09, 18), band, 0, y, 0);
  }
  // Schweißnähte
  add(new THREE.CylinderGeometry(0.625, 0.625, 0.03, 18), kappe, 0, 1.07, 0);
  add(new THREE.CylinderGeometry(0.625, 0.625, 0.03, 18), kappe, 0, 1.77, 0);

  // Stutzen oben + Rohrbogen + Flansch
  add(new THREE.CylinderGeometry(0.14, 0.16, 0.3, 10), stahl, 0, 2.74, 0);
  add(new THREE.CylinderGeometry(0.22, 0.22, 0.06, 10), dunkel, 0, 2.9, 0);
  const bogen = add(new THREE.TorusGeometry(0.2, 0.12, 8, 10, Math.PI / 2), stahl, 0.2, 3.12, 0);
  bogen.rotation.z = 0;
  add(new THREE.CylinderGeometry(0.12, 0.12, 0.5, 10), stahl, 0.4, 3.32, 0);
  add(new THREE.CylinderGeometry(0.2, 0.2, 0.05, 10), dunkel, 0.4, 3.58, 0);
  // Sicherheitsventil
  add(new THREE.CylinderGeometry(0.06, 0.08, 0.24, 8), band, -0.24, 2.86, 0.1);
  add(new THREE.CylinderGeometry(0.1, 0.1, 0.04, 8), stahl, -0.24, 2.99, 0.1);

  // Manometer vorn
  const gauge = add(new THREE.CylinderGeometry(0.17, 0.17, 0.06, 16), stahl, 0, 1.78, 0.66);
  gauge.rotation.x = Math.PI / 2;
  const face = add(new THREE.CylinderGeometry(0.14, 0.14, 0.02, 16), glas, 0, 1.78, 0.695);
  face.rotation.x = Math.PI / 2;
  const needle = add(new THREE.BoxGeometry(0.02, 0.13, 0.012), zeiger, 0.03, 1.82, 0.71);
  needle.rotation.z = -0.6;
  add(new THREE.CylinderGeometry(0.03, 0.04, 0.08, 8), stahl, 0, 1.78, 0.63).rotation.x = Math.PI / 2;

  // Steigleiter aus Stahl an der Rückseite
  for (let s = -1; s <= 1; s += 2) {
    add(new THREE.CylinderGeometry(0.022, 0.022, 2.3, 6), stahl, s * 0.2, 1.75, -0.72);
  }
  for (let r = 0; r < 6; r++) {
    add(new THREE.CylinderGeometry(0.018, 0.018, 0.4, 6), stahl, 0, 0.82 + r * 0.36, -0.72).rotation.z = Math.PI / 2;
  }
  // Halterungen zur Wand
  for (const y of [0.9, 2.1]) {
    add(new THREE.BoxGeometry(0.5, 0.05, 0.1), dunkel, 0, y, -0.78);
  }

  // Warnschild-Tafel
  add(new THREE.BoxGeometry(0.34, 0.24, 0.02), band, -0.02, 1.12, 0.64);
  add(new THREE.BoxGeometry(0.24, 0.05, 0.025), dunkel, -0.02, 1.17, 0.65);
  add(new THREE.BoxGeometry(0.16, 0.04, 0.025), dunkel, -0.06, 1.065, 0.65);

  return kessel;
}
window.PEGELWERK_ASSETS.druckbehaelter = createDruckBehaelter;
})();

// ---- rohrbogen.js (createRohrBogen) ----
(function () {
'use strict';
const THREE = window.THREE;
// Rohrknie (90°-Bogen) mit Flanschen für Level 18 „Pegelwerk“, liegend auf einem Sattel.
// Außenmaß ≈ 1,45 × 0,62 × 1,45 m, Ursprung unten mittig. Die beiden Enden zeigen
// nach +X und +Z. Variante a: schiefergrau mit Bernsteinband, Variante b: bronzefarben mit Petrolband.
function createRohrBogen(variant = 'a') {
  const isB = variant === 'b';
  const bogen = new THREE.Group();
  bogen.name = `Rohrbogen_${variant}`;

  const rohr = new THREE.MeshStandardMaterial({ color: isB ? 0x6b5a44 : 0x52666e, roughness: 0.55, metalness: 0.58 });
  const flansch = new THREE.MeshStandardMaterial({ color: 0x2b363c, roughness: 0.7, metalness: 0.5 });
  const stahl = new THREE.MeshStandardMaterial({ color: 0x8b9aa0, roughness: 0.42, metalness: 0.72 });
  const band = new THREE.MeshStandardMaterial({ color: isB ? 0x0f5a5e : 0xd3a64a, roughness: 0.62, metalness: 0.3 });
  const sattel = new THREE.MeshStandardMaterial({ color: 0x2a3236, roughness: 0.88, metalness: 0.2 });

  function add(geo, mat, x, y, z) {
    const m = new THREE.Mesh(geo, mat);
    m.position.set(x, y, z);
    m.castShadow = true;
    m.receiveShadow = true;
    bogen.add(m);
    return m;
  }

  const R = 0.62, r = 0.19;
  const yC = r + 0.08; // Rohrachse über dem Boden

  // Viertel-Torus in der XZ-Ebene: Bogen von +X nach +Z
  // Torus liegt in XY; rotation.x = PI/2 kippt ihn in die XZ-Ebene.
  const arc = add(new THREE.TorusGeometry(R, r, 12, 18, Math.PI / 2), rohr, 0, yC, 0);
  arc.rotation.x = Math.PI / 2;

  // Gerade Rohrstücke an beiden Enden
  const straight = 0.22;
  add(new THREE.CylinderGeometry(r, r, straight, 12), rohr, R + straight / 2, yC, 0).rotation.z = Math.PI / 2;
  add(new THREE.CylinderGeometry(r, r, straight, 12), rohr, 0, yC, R + straight / 2).rotation.x = Math.PI / 2;

  // Flansche an den Enden
  const fGeo = new THREE.CylinderGeometry(0.32, 0.32, 0.07, 14);
  const fx = add(fGeo, flansch, R + straight, yC, 0);
  fx.rotation.z = Math.PI / 2;
  const fz = add(fGeo.clone(), flansch, 0, yC, R + straight);
  fz.rotation.x = Math.PI / 2;
  // Schraubenköpfe an den Flanschen
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    const s1 = add(new THREE.CylinderGeometry(0.032, 0.032, 0.09, 6), stahl, R + straight + 0.01, yC + Math.sin(a) * 0.25, Math.cos(a) * 0.25);
    s1.rotation.z = Math.PI / 2;
    const s2 = add(new THREE.CylinderGeometry(0.032, 0.032, 0.09, 6), stahl, Math.cos(a) * 0.25, yC + Math.sin(a) * 0.25, R + straight + 0.01);
    s2.rotation.x = Math.PI / 2;
  }

  // Farbring am Bogen
  const ring = add(new THREE.TorusGeometry(R, r + 0.012, 8, 4, 0.35), band, 0, yC, 0);
  ring.rotation.x = Math.PI / 2;
  ring.rotation.z = Math.PI / 4 - 0.17;

  // Sattel unter dem Bogen (zwei Backen + Bodenplatte)
  const diag = Math.SQRT1_2;
  add(new THREE.BoxGeometry(1.16, 0.1, 0.5), sattel, 0, 0.05, 0);
  const sattelA = add(new THREE.BoxGeometry(0.22, yC - 0.12, 0.46), sattel, diag * R, (yC - 0.12) / 2 + 0.08, diag * R);
  sattelA.rotation.y = Math.PI / 4;
  // Haltebügel über dem Rohr
  const buegel = add(new THREE.TorusGeometry(r + 0.03, 0.025, 6, 12, Math.PI), stahl, diag * R, yC, diag * R);
  buegel.rotation.y = Math.PI / 4;

  // Blindkappe am Scheitel (Andeutung eines Abzweigs)
  add(new THREE.CylinderGeometry(0.1, 0.1, 0.16, 8), stahl, diag * (R + 0.02), yC + r + 0.06, diag * (R + 0.02));
  add(new THREE.CylinderGeometry(0.15, 0.15, 0.04, 8), band, diag * (R + 0.02), yC + r + 0.15, diag * (R + 0.02));

  return bogen;
}
window.PEGELWERK_ASSETS.rohrbogen = createRohrBogen;
})();

// ---- kabeltrommel.js (createKabeltrommel) ----
(function () {
'use strict';
const THREE = window.THREE;
// Kabeltrommel für Level 18 „Pegelwerk“: Stahltrommel mit aufgerolltem Starkstromkabel,
// Steckdosenleiste und Kabelende. Außenmaß ≈ 1,0 × 1,1 × 0,86 m, Ursprung unten mittig.
// Variante a: gelbes Kabel, Variante b: petrolfarbenes Kabel.
function createKabeltrommel(variant = 'a') {
  const isB = variant === 'b';
  const trommel = new THREE.Group();
  trommel.name = `Kabeltrommel_${variant}`;

  const scheibe = new THREE.MeshStandardMaterial({ color: 0x3a484e, roughness: 0.7, metalness: 0.4 });
  const kranz = new THREE.MeshStandardMaterial({ color: 0xd3a64a, roughness: 0.72, metalness: 0.2 });
  const kabel = new THREE.MeshStandardMaterial({ color: isB ? 0x1f6a70 : 0x2a2f33, roughness: 0.85 });
  const kabelMark = new THREE.MeshStandardMaterial({ color: isB ? 0xd3a64a : 0xd3a64a, roughness: 0.8 });
  const stahl = new THREE.MeshStandardMaterial({ color: 0x8b9aa0, roughness: 0.45, metalness: 0.7 });
  const leiste = new THREE.MeshStandardMaterial({ color: 0xb8502f, roughness: 0.7 });

  function add(geo, mat, x, y, z) {
    const m = new THREE.Mesh(geo, mat);
    m.position.set(x, y, z);
    m.castShadow = true;
    m.receiveShadow = true;
    trommel.add(m);
    return m;
  }

  // Trommel liegt auf der Kante: Achse entlang X, Scheiben in der YZ-Ebene
  const R = 0.5, w = 0.62, x0 = w / 2;
  // Achse (Standrohr) am Boden
  add(new THREE.CylinderGeometry(0.06, 0.06, w + 0.3, 8), stahl, 0, R, 0).rotation.z = Math.PI / 2;
  // Scheiben
  for (let s = -1; s <= 1; s += 2) {
    const disc = add(new THREE.CylinderGeometry(R, R, 0.06, 20), scheibe, s * x0, R, 0);
    disc.rotation.z = Math.PI / 2;
    // Außenkranz
    const rim = add(new THREE.TorusGeometry(R - 0.035, 0.035, 6, 22), kranz, s * x0, R, 0);
    rim.rotation.y = Math.PI / 2;
    // Speichen
    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * Math.PI * 2 + Math.PI / 4;
      const sp = add(new THREE.BoxGeometry(0.045, R - 0.12, 0.07), scheibe, s * (x0 + 0.035), R + Math.sin(a) * (R / 2 - 0.08), Math.cos(a) * (R / 2 - 0.08));
      sp.rotation.x = a;
      // Handgriff-Loch-Andeutung
    }
    add(new THREE.CylinderGeometry(0.1, 0.1, 0.1, 10), stahl, s * (x0 + 0.03), R, 0).rotation.z = Math.PI / 2;
  }

  // Kabelwicklung: 4 Ringe aus Torus + Füllzylinder
  const kern = add(new THREE.CylinderGeometry(0.34, 0.34, w - 0.08, 16), kabel, 0, R, 0);
  kern.rotation.z = Math.PI / 2;
  for (let i = 0; i < 4; i++) {
    const coil = add(new THREE.TorusGeometry(0.3 + (i % 2) * 0.03, 0.05, 7, 18), kabel, -0.2 + i * 0.135, R, 0);
    coil.rotation.y = Math.PI / 2;
    if (i % 2 === 0) {
      const mark = add(new THREE.TorusGeometry(0.3 + (i % 2) * 0.03, 0.052, 5, 5, 0.4), kabelMark, -0.2 + i * 0.135, R, 0);
      mark.rotation.y = Math.PI / 2;
      mark.rotation.x = 0.9;
    }
  }

  // Kabelende, das zu Boden läuft + Stecker
  const ende = add(new THREE.TorusGeometry(0.28, 0.045, 6, 10, Math.PI * 0.5), kabel, 0.42, 0.28, 0.3);
  ende.rotation.x = Math.PI / 2;
  add(new THREE.BoxGeometry(0.3, 0.1, 0.16), leiste, 0.62, 0.05, 0.44).rotation.y = 0.5;
  add(new THREE.BoxGeometry(0.2, 0.02, 0.1), stahl, 0.62, 0.105, 0.44).rotation.y = 0.5;
  for (let p = 0; p < 2; p++) {
    add(new THREE.CylinderGeometry(0.018, 0.018, 0.05, 6), kabelMark, 0.56 + p * 0.06, 0.12, 0.51).rotation.x = 0.4;
  }

  // Steckdosenleiste an der vorderen Scheibe
  add(new THREE.BoxGeometry(0.1, 0.24, 0.34), leiste, x0 + 0.09, R - 0.04, 0.05);
  for (let p = 0; p < 3; p++) {
    add(new THREE.CylinderGeometry(0.03, 0.03, 0.02, 8), stahl, x0 + 0.145, R - 0.04, -0.07 + p * 0.12).rotation.z = Math.PI / 2;
  }

  // Kabelbinder + Etikett
  add(new THREE.TorusGeometry(0.385, 0.018, 4, 14), kranz, -0.1, R, 0).rotation.y = Math.PI / 2;
  add(new THREE.BoxGeometry(0.02, 0.12, 0.08), kabelMark, x0 + 0.04, R + 0.25, -0.22);

  return trommel;
}
window.PEGELWERK_ASSETS.kabeltrommel = createKabeltrommel;
})();

// ---- werkzeugwagen.js (createWerkzeugwagen) ----
(function () {
'use strict';
const THREE = window.THREE;
// Werkzeugwagen für Level 18 „Pegelwerk“: Schubladenschrank auf Rollen mit
// Schraubstock, Werkzeugwanne und Schiebegriff. Außenmaß ≈ 1,0 × 1,1 × 0,56 m,
// Ursprung unten mittig. Variante a: petrolfarben, Variante b: oxidrot.
function createWerkzeugwagen(variant = 'a') {
  const isB = variant === 'b';
  const wagen = new THREE.Group();
  wagen.name = `Werkzeugwagen_${variant}`;

  const lack = new THREE.MeshStandardMaterial({ color: isB ? 0x7a3c2c : 0x1d545a, roughness: 0.55, metalness: 0.35 });
  const schublade = new THREE.MeshStandardMaterial({ color: 0x2f3b41, roughness: 0.6, metalness: 0.45 });
  const stahl = new THREE.MeshStandardMaterial({ color: 0x8b9aa0, roughness: 0.42, metalness: 0.72 });
  const dunkel = new THREE.MeshStandardMaterial({ color: 0x1f292e, roughness: 0.9 });
  const griff = new THREE.MeshStandardMaterial({ color: 0xd3a64a, roughness: 0.68, metalness: 0.2 });
  const rot = new THREE.MeshStandardMaterial({ color: 0xa8402f, roughness: 0.72 });

  function add(geo, mat, x, y, z) {
    const m = new THREE.Mesh(geo, mat);
    m.position.set(x, y, z);
    m.castShadow = true;
    m.receiveShadow = true;
    wagen.add(m);
    return m;
  }

  // Rollen
  for (let sx = -1; sx <= 1; sx += 2) {
    for (let sz = -1; sz <= 1; sz += 2) {
      const w = add(new THREE.CylinderGeometry(0.06, 0.06, 0.045, 10), dunkel, sx * 0.4, 0.06, sz * 0.2);
      w.rotation.z = Math.PI / 2;
      add(new THREE.BoxGeometry(0.06, 0.05, 0.08), stahl, sx * 0.4, 0.12, sz * 0.2);
    }
  }

  // Korpus
  add(new THREE.BoxGeometry(0.94, 0.76, 0.5), lack, 0, 0.15 + 0.38, 0);
  add(new THREE.BoxGeometry(0.98, 0.04, 0.54), stahl, 0, 0.93, 0);
  // Rückwand
  add(new THREE.BoxGeometry(0.94, 0.3, 0.03), lack, 0, 1.1, -0.24);
  for (let s = -1; s <= 1; s += 2) {
    add(new THREE.BoxGeometry(0.04, 0.3, 0.04), lack, s * 0.45, 1.1, -0.24);
  }

  // Fünf Schubladen mit Griffleisten
  for (let i = 0; i < 5; i++) {
    const y = 0.21 + i * 0.145;
    const h = i === 0 ? 0.16 : 0.12;
    add(new THREE.BoxGeometry(0.86, h, 0.03), schublade, 0, y + 0.04, 0.255);
    add(new THREE.BoxGeometry(0.74, 0.025, 0.03), stahl, 0, y + 0.04 + h / 2 - 0.02, 0.275);
  }
  // Oberste Schublade leicht geöffnet
  add(new THREE.BoxGeometry(0.86, 0.1, 0.03), schublade, 0.02, 0.85, 0.34);
  add(new THREE.BoxGeometry(0.86, 0.1, 0.1), schublade, 0.02, 0.85, 0.3);
  add(new THREE.BoxGeometry(0.74, 0.025, 0.03), stahl, 0.02, 0.85, 0.36);

  // Werkzeug in der offenen Schublade
  for (let i = 0; i < 4; i++) {
    add(new THREE.BoxGeometry(0.16, 0.03, 0.05), i % 2 === 0 ? stahl : griff, -0.28 + i * 0.18, 0.91, 0.34);
  }

  // Schraubstock auf der Arbeitsplatte
  add(new THREE.BoxGeometry(0.2, 0.08, 0.18), stahl, -0.26, 0.99, 0.1);
  add(new THREE.BoxGeometry(0.08, 0.14, 0.2), stahl, -0.32, 1.08, 0.1);
  add(new THREE.BoxGeometry(0.08, 0.14, 0.2), stahl, -0.2, 1.08, 0.1);
  add(new THREE.CylinderGeometry(0.025, 0.025, 0.26, 8), stahl, -0.26, 1.08, 0.24).rotation.x = Math.PI / 2;
  add(new THREE.CylinderGeometry(0.018, 0.018, 0.34, 8), griff, -0.26, 1.08, 0.38).rotation.z = Math.PI / 2;

  // Schraubendreher + Zange + Kanister rechts
  add(new THREE.CylinderGeometry(0.022, 0.022, 0.22, 6), griff, 0.14, 0.98, 0.02).rotation.x = Math.PI / 2;
  add(new THREE.CylinderGeometry(0.012, 0.012, 0.24, 6), stahl, 0.14, 0.98, 0.22).rotation.x = Math.PI / 2;
  add(new THREE.CylinderGeometry(0.04, 0.04, 0.14, 8), rot, 0.34, 1.02, 0.05);
  add(new THREE.BoxGeometry(0.1, 0.05, 0.1), rot, 0.34, 1.11, 0.05);
  add(new THREE.TorusGeometry(0.05, 0.012, 5, 10, Math.PI), stahl, 0.34, 1.13, 0.05);

  // Schiebegriff hinten
  for (let s = -1; s <= 1; s += 2) {
    add(new THREE.CylinderGeometry(0.022, 0.022, 0.26, 8), stahl, s * 0.36, 1.12, -0.3);
  }
  add(new THREE.CylinderGeometry(0.028, 0.028, 0.86, 10), griff, 0, 1.25, -0.3).rotation.z = Math.PI / 2;

  return wagen;
}
window.PEGELWERK_ASSETS.werkzeugwagen = createWerkzeugwagen;
})();

// ---- haengeLaterne.js (createHaengeLaterne) ----
(function () {
'use strict';
const THREE = window.THREE;
// Hängeleuchte (Industrie-Emaillelampenschirm) für Level 18 „Pegelwerk“.
// Ursprung = Aufhängepunkt oben; Kette, Schirm und Leuchtmittel hängen nach unten.
// Gesamthöhe ≈ 1,62 m, Schirmdurchmesser 0,96 m. Variante a: bernsteinfarbenes Licht,
// Variante b: kühleres Licht mit grünlich-grauem Schirm.
function createHaengeLaterne(variant = 'a') {
  const isB = variant === 'b';
  const lampe = new THREE.Group();
  lampe.name = `HaengeLaterne_${variant}`;

  const kette = new THREE.MeshStandardMaterial({ color: 0x2a3236, roughness: 0.7, metalness: 0.5 });
  const schirmMat = new THREE.MeshStandardMaterial({ color: isB ? 0x3c4a46 : 0x233c40, roughness: 0.5, metalness: 0.4, side: THREE.DoubleSide });
  const schirmInnen = new THREE.MeshStandardMaterial({ color: 0xd9d2bd, roughness: 0.6, metalness: 0.1, side: THREE.DoubleSide });
  const messing = new THREE.MeshStandardMaterial({ color: 0xb08f4f, roughness: 0.5, metalness: 0.55 });
  const leucht = new THREE.MeshStandardMaterial({
    color: 0xfff0d0,
    roughness: 0.4,
    emissive: new THREE.Color(isB ? 0xffe2b0 : 0xffc46a),
    emissiveIntensity: isB ? 1.05 : 1.15,
  });
  const glas = new THREE.MeshStandardMaterial({ color: 0xfff4dc, roughness: 0.15, transparent: true, opacity: 0.34, emissive: 0xffc46a, emissiveIntensity: 0.35, depthWrite: false });

  function add(geo, mat, x, y, z) {
    const m = new THREE.Mesh(geo, mat);
    m.position.set(x, y, z);
    lampe.add(m);
    return m;
  }

  // Deckenrosette
  add(new THREE.CylinderGeometry(0.12, 0.15, 0.08, 10), kette, 0, -0.04, 0);
  // Kette: 7 Glieder + Stange
  for (let i = 0; i < 7; i++) {
    const link = add(new THREE.TorusGeometry(0.045, 0.014, 5, 8), kette, 0, -0.16 - i * 0.1, 0);
    link.rotation.y = i % 2 === 0 ? 0 : Math.PI / 2;
    link.castShadow = true;
  }
  const stange = add(new THREE.CylinderGeometry(0.02, 0.02, 0.26, 8), messing, 0, -0.92, 0);
  stange.castShadow = true;
  // Schirmkappe + Kabel
  add(new THREE.CylinderGeometry(0.07, 0.1, 0.14, 10), schirmMat, 0, -1.04, 0);
  add(new THREE.CylinderGeometry(0.14, 0.16, 0.05, 12), schirmMat, 0, -1.12, 0);

  // Schirm (Lathe-Profil: Glocke)
  const profile = [
    new THREE.Vector2(0.07, 0),
    new THREE.Vector2(0.16, -0.02),
    new THREE.Vector2(0.3, -0.1),
    new THREE.Vector2(0.42, -0.24),
    new THREE.Vector2(0.48, -0.36),
  ];
  const schirm = add(new THREE.LatheGeometry(profile, 18), schirmMat, 0, -1.12, 0);
  schirm.castShadow = true;
  // Innenreflektor (etwas kleiner)
  const innenProfile = [
    new THREE.Vector2(0.1, -0.03),
    new THREE.Vector2(0.28, -0.11),
    new THREE.Vector2(0.46, -0.35),
  ];
  add(new THREE.LatheGeometry(innenProfile, 18), schirmInnen, 0, -1.12, 0);
  // Schirmrand
  const rand = add(new THREE.TorusGeometry(0.48, 0.022, 6, 22), messing, 0, -1.48, 0);
  rand.rotation.x = Math.PI / 2;
  rand.castShadow = true;

  // Lampenfassung + Leuchtmittel
  add(new THREE.CylinderGeometry(0.075, 0.09, 0.16, 10), messing, 0, -1.28, 0);
  const birne = add(new THREE.SphereGeometry(0.13, 12, 10), leucht, 0, -1.44, 0);
  birne.scale.set(1, 1.2, 1);
  // Glashaube
  const haube = add(new THREE.SphereGeometry(0.22, 12, 8, 0, Math.PI * 2, 0, Math.PI / 2), glas, 0, -1.44, 0);
  haube.rotation.x = Math.PI;
  // Korbring gegen Bruch
  const korb = add(new THREE.TorusGeometry(0.2, 0.014, 5, 14), kette, 0, -1.56, 0);
  korb.rotation.x = Math.PI / 2;

  return lampe;
}
window.PEGELWERK_ASSETS.haengeLaterne = createHaengeLaterne;
})();

// ---- kistenstapel.js (createKistenStapel) ----
(function () {
'use strict';
const THREE = window.THREE;
// Palettenstapel mit Kisten und Fässern für Level 18 „Pegelwerk“.
// Außenmaß ≈ 1,9 × 1,8 × 1,6 m, Ursprung unten mittig.
// Variante a: Holzpaletten mit petrolfarbenem Fass, Variante b: mit bernsteinfarbenem Fass.
function createKistenStapel(variant = 'a') {
  const isB = variant === 'b';
  const stapel = new THREE.Group();
  stapel.name = `Kistenstapel_${variant}`;

  const holz = new THREE.MeshStandardMaterial({ color: 0x8a6a4c, roughness: 0.88 });
  const holzHell = new THREE.MeshStandardMaterial({ color: 0xa4835f, roughness: 0.86 });
  const holzDunkel = new THREE.MeshStandardMaterial({ color: 0x5f4733, roughness: 0.9 });
  const kiste = new THREE.MeshStandardMaterial({ color: 0x4d5f66, roughness: 0.78, metalness: 0.25 });
  const kiste2 = new THREE.MeshStandardMaterial({ color: 0x3d4a50, roughness: 0.8, metalness: 0.3 });
  const fass = new THREE.MeshStandardMaterial({ color: isB ? 0xb08a35 : 0x1d545a, roughness: 0.6, metalness: 0.4 });
  const stahl = new THREE.MeshStandardMaterial({ color: 0x8b9aa0, roughness: 0.45, metalness: 0.7 });
  const mark = new THREE.MeshStandardMaterial({ color: 0xd3a64a, roughness: 0.8 });

  function add(geo, mat, x, y, z, ry = 0) {
    const m = new THREE.Mesh(geo, mat);
    m.position.set(x, y, z);
    m.rotation.y = ry;
    m.castShadow = true;
    m.receiveShadow = true;
    stapel.add(m);
    return m;
  }

  // Palette (unten links): 3 Kufen, 5 Bretter
  function palette(px, pz, y, ry) {
    for (let i = 0; i < 3; i++) {
      add(new THREE.BoxGeometry(1.0, 0.09, 0.12), holzDunkel, px, y + 0.045, pz + (i - 1) * 0.42, ry);
    }
    for (let i = 0; i < 5; i++) {
      add(new THREE.BoxGeometry(1.0, 0.03, 0.16), holzHell, px, y + 0.105, pz + (i - 2) * 0.2, ry);
    }
  }
  palette(-0.42, 0.1, 0, 0);
  palette(0.52, -0.36, 0, 0.06);

  // Kiste 1 (unten links) mit Verstärkungsleisten
  add(new THREE.BoxGeometry(0.9, 0.62, 0.72), kiste, -0.42, 0.12 + 0.31, 0.1, 0.02);
  for (let s = -1; s <= 1; s += 2) {
    add(new THREE.BoxGeometry(0.06, 0.64, 0.76), holz, -0.42 + s * 0.33, 0.43, 0.1, 0.02);
  }
  add(new THREE.BoxGeometry(0.94, 0.06, 0.76), holz, -0.42, 0.71, 0.1, 0.02);
  add(new THREE.BoxGeometry(0.24, 0.18, 0.03), mark, -0.42, 0.42, 0.47, 0.02);
  add(new THREE.BoxGeometry(0.16, 0.045, 0.035), kiste2, -0.44, 0.43, 0.475, 0.02);

  // Kiste 2 (darauf, gedreht)
  add(new THREE.BoxGeometry(0.7, 0.5, 0.56), kiste2, -0.36, 0.74 + 0.25, 0.06, -0.12);
  add(new THREE.BoxGeometry(0.74, 0.05, 0.6), holzHell, -0.36, 1.24, 0.06, -0.12);
  add(new THREE.BoxGeometry(0.06, 0.52, 0.6), holzHell, -0.64, 0.99, 0.06, -0.12);
  add(new THREE.BoxGeometry(0.06, 0.52, 0.6), holzHell, -0.08, 0.99, 0.06, -0.12);

  // Kiste 3 (rechts vorn, kleiner)
  add(new THREE.BoxGeometry(0.72, 0.48, 0.62), kiste, 0.56, 0.12 + 0.24, -0.32, -0.1);
  add(new THREE.BoxGeometry(0.76, 0.05, 0.66), holz, 0.56, 0.6, -0.32, -0.1);
  add(new THREE.BoxGeometry(0.22, 0.02, 0.16), stahl, 0.56, 0.635, -0.32, -0.1);

  // Kiste 4 (rechts hinten, hochkant)
  add(new THREE.BoxGeometry(0.5, 0.72, 0.5), kiste2, 0.42, 0.12 + 0.36, 0.44, 0.24);
  add(new THREE.BoxGeometry(0.54, 0.05, 0.54), holzHell, 0.42, 0.86, 0.44, 0.24);

  // Fass (stehend vorn links)
  const fx = -0.98, fz = -0.42;
  add(new THREE.CylinderGeometry(0.26, 0.26, 0.78, 14), fass, fx, 0.39, fz);
  add(new THREE.SphereGeometry(0.26, 14, 6, 0, Math.PI * 2, 0, Math.PI / 2), fass, fx, 0.78, fz);
  for (const y of [0.16, 0.39, 0.62]) {
    add(new THREE.TorusGeometry(0.265, 0.02, 5, 16), stahl, fx, y, fz).rotation.x = Math.PI / 2;
  }
  add(new THREE.CylinderGeometry(0.04, 0.04, 0.05, 6), stahl, fx + 0.1, 0.98, fz + 0.05);

  // Fass liegend rechts hinten
  const liegend = add(new THREE.CylinderGeometry(0.25, 0.25, 0.72, 14), fass, 0.98, 0.25, 0.2);
  liegend.rotation.z = Math.PI / 2;
  liegend.rotation.y = 0.5;
  for (const o of [-0.22, 0.22]) {
    const ring = add(new THREE.TorusGeometry(0.255, 0.018, 5, 16), stahl, 0.98 + Math.cos(0.5) * o, 0.25, 0.2 - Math.sin(0.5) * o);
    ring.rotation.y = Math.PI / 2 + 0.5;
  }

  // Bretterstapel auf der Palette
  for (let i = 0; i < 3; i++) {
    add(new THREE.BoxGeometry(1.0, 0.045, 0.14), i % 2 === 0 ? holz : holzHell, 0.55, 0.14 + i * 0.05, -0.78 + (i - 1) * 0.02, 0.04 * i);
  }

  return stapel;
}
window.PEGELWERK_ASSETS.kistenstapel = createKistenStapel;
})();

// ---- peilLatte.js (createPeilLatte) ----
(function () {
'use strict';
const THREE = window.THREE;
// Pegellatte (Wasserstandsanzeiger) für Level 18 „Pegelwerk“, Wandmontage.
// 16 Wechselblöcke bernstein/schwarz (b: korallenfarben/schwarz), Messingzeiger „Normalpegel“.
// Außenmaß 0,34 × 3,1 × 0,14 m. Ursprung: Rückwand Mitte (z = 0), Vorderseite +Z, unten mittig.
function createPeilLatte(variant = 'a') {
  const isB = variant === 'b';
  const latte = new THREE.Group();
  latte.name = `PeilLatte_${variant}`;

  const traeger = new THREE.MeshStandardMaterial({ color: 0x2b363c, roughness: 0.72, metalness: 0.45 });
  const stahl = new THREE.MeshStandardMaterial({ color: 0x8b9aa0, roughness: 0.45, metalness: 0.7 });
  const hell = new THREE.MeshStandardMaterial({ color: isB ? 0xd9694f : 0xd3a64a, roughness: 0.66 });
  const dunkel = new THREE.MeshStandardMaterial({ color: 0x1d2529, roughness: 0.8 });
  const weiss = new THREE.MeshStandardMaterial({ color: 0xe8dcc0, roughness: 0.82 });
  const rot = new THREE.MeshStandardMaterial({ color: 0xb03a2a, roughness: 0.7 });

  function add(geo, mat, x, y, z) {
    const m = new THREE.Mesh(geo, mat);
    m.position.set(x, y, z);
    m.castShadow = true;
    m.receiveShadow = true;
    latte.add(m);
    return m;
  }

  // Rückträger + Wandhalter
  add(new THREE.BoxGeometry(0.3, 3.06, 0.04), traeger, 0, 1.55, 0.02);
  for (const y of [0.35, 1.55, 2.8]) {
    add(new THREE.BoxGeometry(0.06, 0.06, 0.1), stahl, 0, y, 0.0);
  }
  // Seitliche Führungsschienen
  add(new THREE.BoxGeometry(0.035, 3.0, 0.06), stahl, -0.165, 1.55, 0.06);
  add(new THREE.BoxGeometry(0.035, 3.0, 0.06), stahl, 0.165, 1.55, 0.06);
  // Kopf- und Fußkappe
  add(new THREE.BoxGeometry(0.36, 0.06, 0.1), traeger, 0, 3.08, 0.06);
  add(new THREE.BoxGeometry(0.36, 0.08, 0.1), traeger, 0, 0.05, 0.06);

  // 16 Wechselblöcke (0,18 m hoch, ab y = 0,1)
  for (let i = 0; i < 16; i++) {
    const y = 0.1 + 0.09 + i * 0.18;
    const mat = i % 2 === 0 ? hell : dunkel;
    add(new THREE.BoxGeometry(0.28, 0.18, 0.03), mat, 0, y, 0.055);
    // Ziffernandeutung: kleine helle/dunkle Striche auf jedem zweiten Block
    if (i % 2 === 0) {
      add(new THREE.BoxGeometry(0.14, 0.03, 0.035), dunkel, 0, y + 0.03, 0.062);
      add(new THREE.BoxGeometry(0.03, 0.1, 0.035), dunkel, -0.04, y, 0.062);
      add(new THREE.BoxGeometry(0.03, 0.1, 0.035), dunkel, 0.04, y, 0.062);
    } else {
      add(new THREE.BoxGeometry(0.12, 0.03, 0.035), weiss, 0, y, 0.062);
    }
  }

  // Marken: Normalpegel (rot) und Hochwasser (weiß)
  const markY = 1.9;
  const zeiger = add(new THREE.ConeGeometry(0.075, 0.16, 3), rot, 0.26, markY, 0.1);
  zeiger.rotation.z = -Math.PI / 2;
  add(new THREE.BoxGeometry(0.1, 0.035, 0.035), rot, 0.345, markY, 0.07);
  const zeiger2 = add(new THREE.ConeGeometry(0.065, 0.14, 3), weiss, 0.26, 2.62, 0.1);
  zeiger2.rotation.z = -Math.PI / 2;
  add(new THREE.BoxGeometry(0.1, 0.035, 0.035), weiss, 0.345, 2.62, 0.07);

  // Kleine Schautafel mit Messmarke unten
  add(new THREE.BoxGeometry(0.26, 0.14, 0.025), weiss, 0, 0.2, 0.075);
  add(new THREE.BoxGeometry(0.18, 0.04, 0.03), rot, 0, 0.2, 0.08);
  // Kabelführung (Messsonde) an der Seite
  add(new THREE.CylinderGeometry(0.018, 0.018, 2.6, 6), stahl, 0.2, 1.5, 0.045);
  add(new THREE.BoxGeometry(0.08, 0.16, 0.07), traeger, 0.2, 2.86, 0.05);

  return latte;
}
window.PEGELWERK_ASSETS.peilLatte = createPeilLatte;
})();

// ---- kettenzug.js (createKettenzug) ----
(function () {
'use strict';
const THREE = window.THREE;
// Kettenzug mit angehängter Last für Level 18 „Pegelwerk“, hängt am Querkran.
// Ursprung = Aufhängepunkt oben (Laufkatze); alles hängt nach unten. Gesamthöhe ≈ 3,3 m.
// group.userData.update(elapsed) lässt die Last sanft pendeln (Pivot um den Ursprung).
// Variante a: gelbe Laufkatze, Variante b: korallenfarbene Laufkatze.
function createKettenzug(variant = 'a') {
  const isB = variant === 'b';
  const zug = new THREE.Group();
  zug.name = `Kettenzug_${variant}`;

  const gelb = new THREE.MeshStandardMaterial({ color: isB ? 0xc25a44 : 0xd3a64a, roughness: 0.62, metalness: 0.3 });
  const stahl = new THREE.MeshStandardMaterial({ color: 0x8b9aa0, roughness: 0.45, metalness: 0.72 });
  const dunkel = new THREE.MeshStandardMaterial({ color: 0x232d32, roughness: 0.82, metalness: 0.4 });
  const kette = new THREE.MeshStandardMaterial({ color: 0x3c4b52, roughness: 0.6, metalness: 0.62 });
  const last = new THREE.MeshStandardMaterial({ color: 0x4d5f66, roughness: 0.76, metalness: 0.3 });
  const band = new THREE.MeshStandardMaterial({ color: isB ? 0x1f6a70 : 0x1f6a70, roughness: 0.66 });

  function add(geo, mat, x, y, z, parent) {
    const m = new THREE.Mesh(geo, mat);
    m.position.set(x, y, z);
    m.castShadow = true;
    m.receiveShadow = true;
    (parent || zug).add(m);
    return m;
  }

  // Laufkatze (Klemmfahrwerk)
  add(new THREE.BoxGeometry(0.34, 0.2, 0.5), gelb, 0, -0.06, 0);
  for (const z of [-0.16, 0.16]) {
    for (const x of [-0.2, 0.2]) {
      const rolle = add(new THREE.CylinderGeometry(0.09, 0.09, 0.07, 10), stahl, x, 0.06, z);
      rolle.rotation.z = Math.PI / 2;
    }
  }
  add(new THREE.CylinderGeometry(0.035, 0.035, 0.22, 8), stahl, 0, 0.02, 0).rotation.z = Math.PI / 2;

  // Kettenzug-Gehäuse + Handkette
  add(new THREE.BoxGeometry(0.3, 0.38, 0.26), gelb, 0, -0.42, 0);
  add(new THREE.CylinderGeometry(0.13, 0.13, 0.3, 12), gelb, 0, -0.45, 0).rotation.z = Math.PI / 2;
  add(new THREE.BoxGeometry(0.32, 0.05, 0.28), dunkel, 0, -0.63, 0);
  // Handkette als Schleife seitlich
  const hand = add(new THREE.TorusGeometry(0.2, 0.022, 5, 16), kette, 0.22, -0.85, 0.0);
  hand.rotation.y = Math.PI / 2;
  hand.scale.set(1, 1.5, 1);

  // Lastkette: 8 Glieder + Haken
  for (let i = 0; i < 8; i++) {
    const glied = add(new THREE.TorusGeometry(0.05, 0.016, 5, 8), kette, 0, -0.74 - i * 0.095, 0);
    glied.rotation.y = i % 2 === 0 ? 0 : Math.PI / 2;
    glied.scale.set(0.8, 1.15, 0.8);
  }
  // Haken + Öse
  add(new THREE.TorusGeometry(0.07, 0.025, 6, 12, Math.PI * 1.5), stahl, 0, -1.58, 0).rotation.y = Math.PI / 2;
  add(new THREE.CylinderGeometry(0.045, 0.045, 0.14, 8), stahl, 0, -1.52, 0);

  // Anschlagmittel: zwei Schlaufen + Last (Kiste) bei y ≈ -2,3
  for (const x of [-0.22, 0.22]) {
    const schlaufe = add(new THREE.CylinderGeometry(0.02, 0.02, 0.62, 6), band, x, -1.92, 0);
    schlaufe.rotation.z = x < 0 ? -0.62 : 0.62;
  }
  add(new THREE.TorusGeometry(0.08, 0.02, 5, 10), band, 0, -1.66, 0).rotation.y = Math.PI / 2;
  add(new THREE.BoxGeometry(0.86, 0.58, 0.64), last, 0, -2.5, 0);
  add(new THREE.BoxGeometry(0.9, 0.06, 0.68), dunkel, 0, -2.22, 0);
  add(new THREE.BoxGeometry(0.9, 0.06, 0.68), dunkel, 0, -2.78, 0);
  add(new THREE.BoxGeometry(0.18, 0.14, 0.03), gelb, 0, -2.5, 0.33);
  add(new THREE.BoxGeometry(0.12, 0.04, 0.035), dunkel, 0, -2.49, 0.335);

  zug.userData.baseY = 0;
  zug.userData.update = function (elapsed) {
    const t = typeof elapsed === 'number' ? elapsed : 0;
    zug.rotation.z = Math.sin(t * 0.62 + (isB ? 1.7 : 0)) * 0.028;
    zug.rotation.x = Math.cos(t * 0.47 + (isB ? 0.6 : 2.1)) * 0.018;
  };

  return zug;
}
window.PEGELWERK_ASSETS.kettenzug = createKettenzug;
})();

// ---- poller.js (createPoller) ----
(function () {
'use strict';
const THREE = window.THREE;
// Festmachpoller aus Gusseisen mit Tau für Level 18 „Pegelwerk“.
// Außenmaß ≈ 0,72 × 0,86 × 0,72 m, Ursprung unten mittig.
// Variante a: Tau in Naturhanf, Variante b: Tau in Petrolblau.
function createPoller(variant = 'a') {
  const isB = variant === 'b';
  const poller = new THREE.Group();
  poller.name = `Poller_${variant}`;

  const guss = new THREE.MeshStandardMaterial({ color: 0x2e3a40, roughness: 0.82, metalness: 0.42 });
  const gussHell = new THREE.MeshStandardMaterial({ color: 0x47565d, roughness: 0.76, metalness: 0.4 });
  const stahl = new THREE.MeshStandardMaterial({ color: 0x8b9aa0, roughness: 0.45, metalness: 0.7 });
  const tau = new THREE.MeshStandardMaterial({ color: isB ? 0x1f6a70 : 0xbfa67a, roughness: 0.96 });
  const mark = new THREE.MeshStandardMaterial({ color: 0xd3a64a, roughness: 0.72 });

  function add(geo, mat, x, y, z) {
    const m = new THREE.Mesh(geo, mat);
    m.position.set(x, y, z);
    m.castShadow = true;
    m.receiveShadow = true;
    poller.add(m);
    return m;
  }

  // Sockelplatte (achteckig) + 4 Ankerbolzen
  const platte = add(new THREE.CylinderGeometry(0.34, 0.36, 0.08, 8), guss, 0, 0.04, 0);
  platte.rotation.y = Math.PI / 8;
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2 + Math.PI / 4;
    add(new THREE.CylinderGeometry(0.04, 0.04, 0.07, 6), stahl, Math.cos(a) * 0.27, 0.11, Math.sin(a) * 0.27);
  }
  // Hals + Pilzkopf
  add(new THREE.CylinderGeometry(0.17, 0.21, 0.44, 14), guss, 0, 0.3, 0);
  add(new THREE.CylinderGeometry(0.24, 0.2, 0.06, 14), gussHell, 0, 0.54, 0);
  add(new THREE.CylinderGeometry(0.2, 0.22, 0.12, 14), guss, 0, 0.61, 0);
  add(new THREE.CylinderGeometry(0.29, 0.29, 0.09, 16), gussHell, 0, 0.71, 0);
  add(new THREE.SphereGeometry(0.29, 16, 8, 0, Math.PI * 2, 0, Math.PI / 2), guss, 0, 0.755, 0).scale.set(1, 0.45, 1);
  // Zierring
  add(new THREE.TorusGeometry(0.215, 0.025, 6, 16), mark, 0, 0.2, 0).rotation.x = Math.PI / 2;

  // Tauschlingen um den Hals (3 Wicklungen) + Ende zum Boden
  for (let i = 0; i < 3; i++) {
    const wick = add(new THREE.TorusGeometry(0.235 + i * 0.012, 0.045, 7, 16), tau, 0, 0.34 + i * 0.075, 0);
    wick.rotation.x = Math.PI / 2;
    wick.rotation.z = i * 0.2;
  }
  // Tauende: Bogen zum Boden
  const ende = add(new THREE.TorusGeometry(0.3, 0.042, 6, 10, Math.PI * 0.55), tau, 0.3, 0.1, 0.26);
  ende.rotation.x = Math.PI / 2;
  ende.rotation.z = 0.5;
  add(new THREE.CylinderGeometry(0.045, 0.05, 0.34, 7), tau, 0.58, 0.05, 0.42).rotation.z = Math.PI / 2;
  add(new THREE.CylinderGeometry(0.05, 0.058, 0.1, 7), mark, 0.76, 0.05, 0.42).rotation.z = Math.PI / 2;

  return poller;
}
window.PEGELWERK_ASSETS.poller = createPoller;
})();

// ---- pfuetze.js (createPfuetze) ----
(function () {
'use strict';
const THREE = window.THREE;
// Öl-/Wasserpfütze für Level 18 „Pegelwerk“: flache, unregelmäßige Scheibe als EIN Mesh
// mit Vertexfarben, gedacht für InstancedMesh-Streuung mit setColorAt (Färbung).
// Maße ≈ 1,5 × 1,0 m, Urspung unten mittig; liegt bei y = 0,006 (z-fighting-frei).
// Variante a: dunkles Schmieröl, Variante b: blaugrünes Schleusenwasser.
function createPfuetze(variant = 'a') {
  const isB = variant === 'b';
  const pfuetze = new THREE.Group();
  pfuetze.name = `Pfuetze_${variant}`;

  const positions = [];
  const normals = [];
  const colors = [];
  const indices = [];
  const cInner = new THREE.Color(isB ? 0x2a5f68 : 0x1a2f36);
  const cMid = new THREE.Color(isB ? 0x1e4a52 : 0x16272c);
  const cEdge = new THREE.Color(isB ? 0x123238 : 0x101c20);

  // Zwei Lappen: Hauptfläche (8 Zipfel) + kleiner Nebenlappen
  function blob(cx, cz, rx, rz, rot, phase, rings) {
    const lobes = 8;
    const rTip = [];
    for (let i = 0; i < lobes; i++) {
      const a = (i / lobes) * Math.PI * 2;
      rTip.push(0.78 + 0.22 * Math.sin(i * 2.3 + phase) + 0.12 * Math.cos(i * 1.7 + phase * 0.5));
    }
    function radiusAt(a) {
      const t = ((a + Math.PI * 2) % (Math.PI * 2)) / (Math.PI * 2) * lobes;
      const i0 = Math.floor(t) % lobes, i1 = (i0 + 1) % lobes;
      const f = t - Math.floor(t);
      const s = f * f * (3 - 2 * f);
      return rTip[i0] * (1 - s) + rTip[i1] * s;
    }
    const y = 0.006;
    const base = positions.length / 3;
    const push = (x, z, col) => {
      const lx = x * Math.cos(rot) - z * Math.sin(rot);
      const lz = x * Math.sin(rot) + z * Math.cos(rot);
      positions.push(cx + lx, y, cz + lz);
      normals.push(0, 1, 0);
      colors.push(col.r, col.g, col.b);
    };
    push(0, 0, cInner);
    for (let k = 1; k <= rings; k++) {
      const rr = k / rings;
      for (let i = 0; i < lobes; i++) {
        const a = (i / lobes) * Math.PI * 2;
        const rad = radiusAt(a) * rr;
        const col = k === rings ? cEdge : (k === 1 ? cInner : cMid);
        push(Math.cos(a) * rad * rx, Math.sin(a) * rad * rz, col);
      }
    }
    for (let i = 0; i < lobes; i++) {
      indices.push(base, base + 1 + i, base + 1 + ((i + 1) % lobes));
    }
    for (let k = 1; k < rings; k++) {
      const r0 = base + 1 + (k - 1) * lobes;
      const r1 = base + 1 + k * lobes;
      for (let i = 0; i < lobes; i++) {
        const i1 = (i + 1) % lobes;
        indices.push(r0 + i, r1 + i, r1 + i1);
        indices.push(r0 + i, r1 + i1, r0 + i1);
      }
    }
  }
  blob(0, 0, 0.74, 0.46, 0.2, 0.7, 3);
  blob(0.52, 0.28, 0.36, 0.24, -0.4, 2.1, 2);
  blob(-0.5, -0.24, 0.28, 0.18, 0.9, 4.2, 2);

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3));
  geo.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  geo.setIndex(indices);

  const mat = new THREE.MeshStandardMaterial({
    vertexColors: true,
    roughness: 0.08,
    metalness: 0.35,
    transparent: true,
    opacity: 0.78,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -1,
  });
  mat.name = 'Pegelwerk_Pfuetze';

  const mesh = new THREE.Mesh(geo, mat);
  mesh.name = 'Pegelwerk_Pfuetze';
  mesh.castShadow = false;
  mesh.receiveShadow = true;
  mesh.renderOrder = 1;
  return mesh;
}
window.PEGELWERK_ASSETS.pfuetze = createPfuetze;
})();

window.PEGELWERK_READY = true;
try { window.dispatchEvent(new Event('pegelwerk-assets-ready')); } catch (_) {}
})(window);
