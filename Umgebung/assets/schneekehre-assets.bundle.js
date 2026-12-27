// AUTO-GENERIERT von Umgebung/assets/build-assets.mjs – nicht von Hand ändern.
// Klassisches Skript (kein ES-Modul): läuft unter http:// und file:///.
// Quelle: Models/js/schneekehre/*.js (dort bleibt die Modul-Fassung bestehen).
(function (window) {
'use strict';
if (!window.THREE) { console.error('[Assets] THREE fehlt – three.min.js muss vorher geladen sein.'); return; }
window.SCHNEEKEEHRE_ASSETS = {};
// ---- grundplatte.js (createSchneekehreGrundplatte) ----
(function () {
'use strict';
const THREE = window.THREE;
const WIDTH = 96;
const HEIGHT = 1;
const DEPTH = 64;
const CENTER_Y = -HEIGHT / 2;

const PALETTES = {
  a: { snow: 0xe6eef4, base: 0xb1bec8 },
  b: { snow: 0xdce8f2, base: 0xa5b5c3 },
};

function createSchneekehreGrundplatte(variant = 'a') {
  const palette = variant === 'b' ? PALETTES.b : PALETTES.a;

  const ground = new THREE.Group();
  ground.name = 'Schneekehre – Grundplatte';

  const baseMaterial = new THREE.MeshStandardMaterial({
    color: palette.base,
    roughness: 1,
    metalness: 0,
  });

  const snowMaterial = new THREE.MeshStandardMaterial({
    color: palette.snow,
    roughness: 1,
    metalness: 0,
    // Bündige Markierungen können sichtbar bleiben, ohne über Y = 0 zu liegen.
    polygonOffset: true,
    polygonOffsetFactor: 1,
    polygonOffsetUnits: 1,
  });

  const geometry = new THREE.BoxGeometry(WIDTH, HEIGHT, DEPTH);
  // Reihenfolge der Boxflächen: +X, -X, +Y, -Y, +Z, -Z.
  const slab = new THREE.Mesh(geometry, [
    baseMaterial,
    baseMaterial,
    snowMaterial,
    baseMaterial,
    baseMaterial,
    baseMaterial,
  ]);
  slab.name = 'Durchgehender Kartenboden';
  slab.position.y = CENTER_Y;
  slab.receiveShadow = true;
  ground.add(slab);

  // Lokale Kollisionsdaten für die Spielphysik; die normale Bodenreibung bleibt unverändert.
  ground.userData.collider = {
    type: 'box',
    bodyType: 'static',
    center: [0, CENTER_Y, 0],
    size: [WIDTH, HEIGHT, DEPTH],
    walkable: true,
    slippery: false,
  };

  return ground;
}
window.SCHNEEKEEHRE_ASSETS.grundplatte = createSchneekehreGrundplatte;
})();

// ---- randkulisse.js (createSchneekehreRandkulisse) ----
(function () {
'use strict';
const THREE = window.THREE;
const PALETTES = {
  a: {
    timber: 0x604536, plaster: 0xc4aa8e, roof: 0x3e4851,
    stone: 0x68737a, rock: 0x667689, snow: 0xeaf3fa, window: 0xf3c98c,
  },
  b: {
    timber: 0x514038, plaster: 0xaebbc1, roof: 0x364450,
    stone: 0x576773, rock: 0x596d83, snow: 0xdfeefa, window: 0xeac49c,
  },
  c: {
    timber: 0x70503b, plaster: 0xd2b496, roof: 0x51464a,
    stone: 0x756e70, rock: 0x787887, snow: 0xf4edf0, window: 0xffd6a0,
  },
};

function createSchneekehreRandkulisse(variant = 'a') {
  const palette = Object.hasOwn(PALETTES, variant) ? PALETTES[variant] : PALETTES.a;
  const root = new THREE.Group();
  root.name = 'Schneekehre – Randkulisse';

  const halfWidth = 48;
  const halfDepth = 32;
  const height = 18;
  const fenceZ = -27.5;
  const fenceX = 47.84;
  const thickness = 0.32;

  // Lokale AABBs für die Kartenphysik; die sichtbaren Dächer sind keine Kollisionsflächen.
  root.userData.walkable = false;
  root.userData.colliders = [
    ...[-1, 1].map((side) => ({
      type: 'box',
      center: [0, height / 2, side * Math.abs(fenceZ)],
      size: [2 * halfWidth, height, thickness],
      walkable: false,
    })),
    ...[-1, 1].map((side) => ({
      type: 'box',
      center: [side * fenceX, height / 2, 0],
      size: [thickness, height, 2 * Math.abs(fenceZ)],
      walkable: false,
    })),
  ];

  const materials = {};
  for (const [name, color] of Object.entries(palette)) {
    if (name === 'rock') continue;
    materials[name] = new THREE.MeshStandardMaterial({
      name,
      color,
      roughness: 0.9,
      ...(name === 'window' ? { emissive: color, emissiveIntensity: 0.22 } : {}),
    });
  }

  const batches = new Map();

  // Jede Platzierung erhält ihr Gegenstück per 180°-Drehung um die Y-Achse.
  function box(material, x, y, z, width, boxHeight, depth) {
    if (!batches.has(material)) batches.set(material, []);
    batches.get(material).push([x, y, z, width, boxHeight, depth]);
  }

  function pairedMesh(name, geometry, material, x = 0, y = 0, z = 0, shadows = true) {
    for (const side of [1, -1]) {
      const mesh = new THREE.Mesh(geometry, material);
      mesh.name = name;
      mesh.position.set(side * x, y, side * z);
      mesh.rotation.y = side === 1 ? 0 : Math.PI;
      mesh.castShadow = shadows;
      mesh.receiveShadow = shadows;
      root.add(mesh);
    }
  }

  function buildFence(alongX) {
    const span = alongX ? 2 * halfWidth : 2 * Math.abs(fenceZ);
    const piece = (material, offset, y, length, h, depth) => {
      if (alongX) box(material, offset, y, fenceZ, length, h, depth);
      else box(material, fenceX, y, offset, depth, h, length);
    };

    piece('stone', 0, 0.18, span, 0.36, thickness);
    piece('snow', 0, 0.38, span, 0.04, thickness);
    piece('timber', 0, 0.73, span, 0.13, 0.14);
    piece('timber', 0, 1.24, span, 0.16, 0.16);
    piece('snow', 0, 1.335, span, 0.03, 0.17);

    const sections = alongX ? 32 : 18;
    const start = alongX ? -fenceX : fenceZ;
    const end = -start;
    const step = (end - start) / sections;

    // Die Eckpfosten gehören zu den Längsseiten, damit sie nicht doppelt gesetzt werden.
    for (let i = alongX ? 0 : 1; i <= sections - (alongX ? 0 : 1); i++) {
      const offset = start + i * step;
      piece('timber', offset, 0.94, thickness, 1.22, thickness);
      piece('snow', offset, 1.59, thickness, 0.08, thickness);
    }

    for (let i = 0; i < sections; i++) {
      for (const fraction of [0.25, 0.5, 0.75]) {
        piece('timber', start + (i + fraction) * step, 0.98, 0.095, 0.66, 0.105);
      }
    }
  }

  function profile(name, material, points, depth, x, y, z) {
    const shape = new THREE.Shape();
    shape.moveTo(...points[0]);
    for (let i = 1; i < points.length; i++) shape.lineTo(...points[i]);
    shape.closePath();

    const geometry = new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: false });
    geometry.translate(0, 0, -depth / 2);
    pairedMesh(name, geometry, materials[material], x, y, z);
  }

  function buildFacade(x, width, wallHeight, rise) {
    const z = -29.29;
    const depth = 2.72;
    const front = z + depth / 2;
    const half = width / 2;
    const overhang = 0.28;
    const edge = half + overhang;
    const edgeY = -rise * overhang / half;

    box('stone', x, 0.24, z, width + 0.08, 0.48, depth + 0.08);
    box('plaster', x, (wallHeight + 0.48) / 2, z, width, wallHeight - 0.48, depth);
    profile('Giebel', 'plaster', [[-half, 0], [0, rise], [half, 0]],
      depth, x, wallHeight, z);

    function roofLayer(name, material, bottom, top, roofDepth) {
      profile(name, material, [
        [-edge, edgeY + bottom], [0, rise + bottom], [edge, edgeY + bottom],
        [edge, edgeY + top], [0, rise + top], [-edge, edgeY + top],
      ], roofDepth, x, wallHeight, z);
    }

    roofLayer('Holzdach', 'roof', 0, 0.16, 3.38);
    roofLayer('Schneedecke', 'snow', 0.16, 0.30, 3.46);

    for (const side of [-1, 1]) {
      box('timber', x + side * (half - 0.12), (wallHeight + 0.48) / 2,
        front + 0.025, 0.19, wallHeight - 0.48, 0.11);
      const wx = x + side * width * 0.23;
      const wy = wallHeight * 0.63;
      box('timber', wx, wy, front + 0.035, 0.88, 1.02, 0.12);
      box('window', wx, wy, front + 0.099, 0.68, 0.81, 0.022);
      box('timber', wx, wy, front + 0.12, 0.055, 0.81, 0.03);
      box('timber', wx, wy, front + 0.12, 0.68, 0.052, 0.03);
      box('snow', wx, wy - 0.51, front + 0.09, 0.99, 0.075, 0.22);
    }

    box('timber', x, wallHeight - 0.10, front + 0.035, width, 0.18, 0.14);
  }

  function buildRidge() {
    // Punkte entlang des Bergkamms: X, Gipfelhöhe, Schneegrenze, Z am Grat.
    const ridge = [
      [-48, 8.0, 6.1, -31.62], [-42, 10.5, 8.0, -31.45],
      [-35, 15.2, 11.7, -31.80], [-29, 12.1, 9.5, -31.41],
      [-22, 17.1, 12.5, -31.75], [-16, 13.3, 10.0, -31.54],
      [-9, 9.0, 7.2, -31.38], [-3, 12.7, 9.5, -31.64],
      [4, 18.0, 13.0, -31.83], [10, 14.8, 11.1, -31.60],
      [17, 11.2, 8.5, -31.39], [24, 14.6, 10.9, -31.64],
      [30, 16.4, 12.1, -31.77], [36, 11.7, 9.0, -31.53],
      [42, 13.6, 10.2, -31.70], [48, 8.0, 6.1, -31.62],
    ];

    const positions = [];
    const colors = [];
    const rock = new THREE.Color(palette.rock);
    const snow = new THREE.Color(palette.snow);

    function triangle(a, b, c, base, shade) {
      const tone = base.clone().multiplyScalar(shade);
      for (const vertex of [a, b, c]) {
        positions.push(...vertex);
        colors.push(tone.r, tone.g, tone.b);
      }
    }

    function section([x, top, line, z], footZ) {
      return [
        [x, 0, footZ],
        [x, line, THREE.MathUtils.lerp(footZ, z, line / top)],
        [x, top, z],
      ];
    }

    for (const [footZ, rear] of [[-30.49, false], [-halfDepth, true]]) {
      for (let i = 0; i < ridge.length - 1; i++) {
        const left = section(ridge[i], footZ);
        const right = section(ridge[i + 1], footZ);
        for (let band = 0; band < 2; band++) {
          const a = left[band];
          const b = right[band];
          const c = right[band + 1];
          const d = left[band + 1];
          const color = band === 0 ? rock : snow;
          const shade = [0.86, 1, 0.94, 0.89][(i + band) % 4];
          if (rear) {
            triangle(a, c, b, color, shade);
            triangle(a, d, c, color, shade * 0.94);
          } else {
            triangle(a, b, c, color, shade);
            triangle(a, c, d, color, shade * 0.94);
          }
        }
      }
    }

    for (const [index, reverse] of [[0, false], [ridge.length - 1, true]]) {
      const front = section(ridge[index], -30.49);
      const rear = section(ridge[index], -halfDepth);
      const face = (a, b, c, color) => {
        triangle(a, reverse ? c : b, reverse ? b : c, color, 0.89);
      };
      face(front[0], front[1], rear[1], rock);
      face(front[0], rear[1], rear[0], rock);
      face(front[1], front[2], rear[1], snow);
    }

    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    geometry.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
    geometry.computeVertexNormals();

    const material = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1 });
    pairedMesh('Alpenkamm', geometry, material, 0, 0, 0, false);
  }

  buildRidge();
  buildFence(true);
  buildFence(false);

  for (const [x, width, wallHeight, rise] of [
    [-40, 8.1, 3.0, 2.05],
    [-27, 7.2, 3.7, 2.20],
    [-13, 8.6, 3.2, 2.35],
    [2, 7.6, 3.9, 2.25],
    [17, 8.4, 3.15, 2.1],
    [31, 7.1, 3.55, 2.30],
    [42, 5.6, 2.9, 1.85],
  ]) {
    buildFacade(x, width, wallHeight, rise);
  }

  const unitBox = new THREE.BoxGeometry(1, 1, 1);
  const matrix = new THREE.Matrix4();

  for (const [material, instances] of batches) {
    const mesh = new THREE.InstancedMesh(unitBox, materials[material], instances.length * 2);
    mesh.name = `Randkulisse – ${material}`;
    mesh.castShadow = material !== 'window';
    mesh.receiveShadow = true;

    let index = 0;
    for (const [x, y, z, width, boxHeight, depth] of instances) {
      for (const side of [1, -1]) {
        matrix.makeScale(width, boxHeight, depth);
        matrix.setPosition(side * x, y, side * z);
        mesh.setMatrixAt(index++, matrix);
      }
    }

    mesh.instanceMatrix.needsUpdate = true;
    root.add(mesh);
  }

  return root;
}
window.SCHNEEKEEHRE_ASSETS.randkulisse = createSchneekehreRandkulisse;
})();

// ---- schlittenbahn.js (createSchneekehreSchlittenbahn) ----
(function () {
'use strict';
const THREE = window.THREE;
function createSchneekehreSchlittenbahn(variant = 'a') {
  const length = 64;
  const width = 6;
  const thickness = 0.05;

  const palette = variant === 'b'
    ? { surface: 0xb9cbd5, sides: 0x9dabb4, grooves: 0x8fabbc, edges: 0xd9e4e9 }
    : { surface: 0xcbd7de, sides: 0xaab9c3, grooves: 0xa1b7c5, edges: 0xe4edf1 };

  const track = new THREE.Group();
  track.name = 'schneekehre-schlittenbahn';
  track.userData.collidable = false;

  const sides = new THREE.MeshStandardMaterial({
    color: palette.sides,
    roughness: 0.95,
  });

  const surface = new THREE.MeshStandardMaterial({
    color: palette.surface,
    roughness: 0.9,
    // Die Oberseite liegt bündig auf Y = 0, auch wenn der Kartenboden durchläuft.
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -2,
  });

  // BoxGeometry verwendet Materialindex 2 für die Oberseite (+Y).
  const base = new THREE.Mesh(
    new THREE.BoxGeometry(length, thickness, width),
    [sides, sides, surface, sides, sides, sides],
  );
  base.name = 'fahrspur';
  base.position.y = -thickness / 2;
  base.receiveShadow = true;
  track.add(base);

  function addMirroredStrips(name, color, stripLength, stripWidth, offsetZ) {
    const geometry = new THREE.PlaneGeometry(stripLength, stripWidth);
    geometry.rotateX(-Math.PI / 2);

    const material = new THREE.MeshStandardMaterial({
      color,
      roughness: 0.9,
      polygonOffset: true,
      polygonOffsetFactor: -2,
      polygonOffsetUnits: -4,
    });

    for (const side of [-1, 1]) {
      const strip = new THREE.Mesh(geometry, material);
      strip.name = `${name}-${side < 0 ? 'nord' : 'sued'}`;
      strip.position.z = side * offsetZ;
      strip.receiveShadow = true;
      track.add(strip);
    }
  }

  // Gleitrillen und Spurränder sind flache Markierungen ohne Kollisionswirkung.
  addMirroredStrips('gleitrille', palette.grooves, 63.6, 0.16, 0.75);
  addMirroredStrips('spurrand', palette.edges, 63.6, 0.08, 2.86);

  return track;
}
window.SCHNEEKEEHRE_ASSETS.schlittenbahn = createSchneekehreSchlittenbahn;
})();

// ---- zugschlitten.js (createSchneekehreZugschlitten) ----
(function () {
'use strict';
const THREE = window.THREE;
const SPEED = 2;
const PUSH_RADIUS_SQ = 6 ** 2;
const STREET_Y_TOLERANCE = 0.1;

const STATE_COLOR = {
  idle: 0xd1e4f2,
  moving: 0x52eda6,
  contested: 0xffb341,
};

const PALETTES = {
  a: { wood: 0x784627, alternate: 0x95613a, frame: 0x302019 },
  b: { wood: 0x9c754c, alternate: 0xb58e60, frame: 0x473024 },
};

/**
 * Nicht blockierender Zugschlitten (3 × 1,6 × 2,2 m).
 * Ursprung: Schlittenmitte auf Straßenhöhe. X ist die Fahrtrichtung.
 *
 * update(dt, players) erwartet Sekunden und aktive Spielfiguren als Iterable
 * von { team: 'west' | 'east', position: { x, y, z } }. Die Position ist
 * der Fußpunkt in Levelkoordinaten. Der Schlitten hängt direkt im Levelraum.
 *
 * Die Zielbucht wertet position.x aus. Nach Erreichen eines Ziels bleibt
 * der Schlitten bis zum nächsten reset() dort.
 *
 * options.goalX überschreibt die Zielweite (Standard 32; die vergrößerte
 * Karte Schneekehre nutzt 38,4 = 32 × 1,2).
 */
function createSchneekehreZugschlitten(variant = 'a', options = {}) {
  const GOAL_X = Number.isFinite(options.goalX) ? options.goalX : 32;
  const palette = variant === 'b' ? PALETTES.b : PALETTES.a;
  const sled = new THREE.Group();
  sled.name = 'schneekehre-zugschlitten';
  sled.userData = {
    collidable: false,
    colliders: [],
    state: 'idle',
    direction: 0,
  };

  const wood = new THREE.MeshStandardMaterial({
    color: palette.wood,
    roughness: 0.88,
  });
  const alternateWood = new THREE.MeshStandardMaterial({
    color: palette.alternate,
    roughness: 0.88,
  });
  const frame = new THREE.MeshStandardMaterial({
    color: palette.frame,
    roughness: 0.84,
  });
  const steel = new THREE.MeshStandardMaterial({
    color: 0x526170,
    metalness: 0.65,
    roughness: 0.4,
  });
  const housing = new THREE.MeshStandardMaterial({
    color: 0x18242e,
    roughness: 0.72,
  });
  const signal = new THREE.MeshStandardMaterial({
    color: STATE_COLOR.idle,
    emissive: STATE_COLOR.idle,
    emissiveIntensity: 0.65,
    roughness: 0.55,
  });
  const symbol = new THREE.MeshBasicMaterial({ color: STATE_COLOR.idle });

  function mesh(geometry, material, x, y, z, parent = sled, shadows = true) {
    const part = new THREE.Mesh(geometry, material);
    part.position.set(x, y, z);
    part.castShadow = shadows;
    part.receiveShadow = shadows;
    parent.add(part);
    return part;
  }

  function box(w, h, d, material, x, y, z, parent = sled, shadows = true) {
    return mesh(new THREE.BoxGeometry(w, h, d), material, x, y, z, parent, shadows);
  }

  // An beiden Enden gleich aufgebogene Kufen für die Fahrt in beide Richtungen.
  const runner = new THREE.Shape();
  runner.moveTo(-1.5, 0.3);
  runner.quadraticCurveTo(-1.4, 0, -1.18, 0);
  runner.lineTo(1.18, 0);
  runner.quadraticCurveTo(1.4, 0, 1.5, 0.3);
  runner.lineTo(1.5, 0.43);
  runner.quadraticCurveTo(1.38, 0.15, 1.14, 0.15);
  runner.lineTo(-1.14, 0.15);
  runner.quadraticCurveTo(-1.38, 0.15, -1.5, 0.43);
  runner.closePath();

  const runnerGeometry = new THREE.ExtrudeGeometry(runner, {
    depth: 0.16,
    bevelEnabled: false,
    curveSegments: 12,
  });
  runnerGeometry.translate(0, 0, -0.08);

  for (const z of [-1.02, 1.02]) {
    mesh(runnerGeometry, steel, 0, 0, z);
    box(2.08, 0.18, 0.14, frame, 0, 0.54, z);
    for (const x of [-0.85, 0, 0.85]) {
      box(0.19, 0.39, 0.14, frame, x, 0.34, z);
      box(0.23, 0.07, 0.16, steel, x, 0.21, z);
    }
  }

  const boltGeometry = new THREE.CylinderGeometry(0.035, 0.035, 0.025, 10);
  for (const x of [-0.94, 0.94]) {
    box(0.21, 0.16, 2.08, frame, x, 0.59, 0);
    for (const z of [-0.76, 0.76]) {
      box(0.14, 0.29, 0.14, steel, x, 0.85, z);
      mesh(boltGeometry, steel, x, 1.0525, z);
    }
    box(0.17, 0.13, 1.72, frame, x, 0.99, 0);
  }

  for (let i = 0; i < 5; i += 1) {
    box(2.31, 0.12, 0.34, i % 2 ? alternateWood : wood, 0, 0.72, (i - 2) * 0.36);
  }

  // Die Leuchte ist rundum sichtbar. Die Zeichen zeigen den Zustand auch
  // ohne Farberkennung: Strich = Stillstand, Pfeil = Fahrt, Kreuz = umkämpft.
  box(0.31, 0.42, 0.3, frame, 0, 0.98, 0);
  box(0.68, 0.32, 0.44, housing, 0, 1.31, 0);
  box(0.5, 0.11, 0.36, signal, 0, 1.465, 0);
  box(0.57, 0.08, 0.42, steel, 0, 1.56, 0);

  const arrowShape = new THREE.Shape();
  arrowShape.moveTo(-0.24, -0.035);
  arrowShape.lineTo(0.025, -0.035);
  arrowShape.lineTo(0.025, -0.105);
  arrowShape.lineTo(0.24, 0);
  arrowShape.lineTo(0.025, 0.105);
  arrowShape.lineTo(0.025, 0.035);
  arrowShape.lineTo(-0.24, 0.035);
  arrowShape.closePath();
  const arrowGeometry = new THREE.ShapeGeometry(arrowShape);

  const displays = [-1, 1].map((side) => {
    const face = new THREE.Group();
    face.position.set(0, 1.31, side * 0.224);
    face.rotation.y = side === 1 ? 0 : Math.PI;
    sled.add(face);

    const idle = box(0.33, 0.06, 0.01, symbol, 0, 0, 0, face, false);
    const moving = mesh(arrowGeometry, symbol, 0, 0, 0, face, false);
    const contested = new THREE.Group();
    face.add(contested);
    for (const angle of [-Math.PI / 4, Math.PI / 4]) {
      const bar = box(0.27, 0.054, 0.01, symbol, 0, 0, 0, contested, false);
      bar.rotation.z = angle;
    }
    return { side, idle, moving, contested };
  });

  function showState(state, direction = 0) {
    sled.userData.state = state;
    sled.userData.direction = direction;
    const color = STATE_COLOR[state];
    signal.color.setHex(color);
    signal.emissive.setHex(color);
    symbol.color.setHex(color);

    for (const display of displays) {
      display.idle.visible = state === 'idle';
      display.moving.visible = state === 'moving';
      display.contested.visible = state === 'contested';
      display.moving.rotation.z = direction * display.side < 0 ? Math.PI : 0;
    }
  }

  sled.reset = function reset() {
    sled.position.set(0, 0, 0);
    showState('idle');
  };

  sled.update = function update(dt, players = []) {
    if (!Number.isFinite(dt) || dt < 0) return;
    if (Math.abs(sled.position.x) >= GOAL_X) {
      showState('idle');
      return;
    }

    let west = false;
    let east = false;
    for (const player of players) {
      if (!player || player.alive === false) continue;
      const { team, position } = player;
      if (team !== 'west' && team !== 'east') continue;
      if (!position || !Number.isFinite(position.y)) continue;
      if (Math.abs(position.y) > STREET_Y_TOLERANCE) continue;

      const dx = position.x - sled.position.x;
      const dz = position.z - sled.position.z;
      if (!(dx * dx + dz * dz <= PUSH_RADIUS_SQ)) continue;

      if (team === 'west') west = true;
      else east = true;
      if (west && east) break;
    }

    if (west && east) {
      showState('contested');
    } else if (!west && !east) {
      showState('idle');
    } else {
      const direction = west ? 1 : -1;
      sled.position.x = THREE.MathUtils.clamp(
        sled.position.x + direction * SPEED * dt,
        -GOAL_X,
        GOAL_X,
      );
      if (Math.abs(sled.position.x) === GOAL_X) showState('idle');
      else showState('moving', direction);
    }
  };

  sled.reset();
  return sled;
}
window.SCHNEEKEEHRE_ASSETS.zugschlitten = createSchneekehreZugschlitten;
})();

// ---- zielbucht.js (createSchneekehreZielbucht) ----
(function () {
'use strict';
const THREE = window.THREE;
const WIDTH = 8;
const DEPTH = 4;
const THICKNESS = 0.05;
const GOAL_X = 32;

const VARIANTS = {
  a: { owner: 'west', winner: 'east', outward: -1, color: 0x2457c5 },
  b: { owner: 'east', winner: 'west', outward: 1, color: 0xe85b38 },
};

/**
 * Zielbucht ohne blockierende Kollision. Variante a steht im Westen,
 * Variante b im Osten. Die Oberkante und die Markierungen liegen auf Y = 0.
 *
 * Nach jedem Bewegungsschritt checkSledCrossing(vorher, nachher) mit der
 * Schlittenmitte in Weltkoordinaten aufrufen. Die Methode liefert das
 * siegreiche Team ('west' oder 'east') oder null. Der Rundencontroller
 * verarbeitet das Ergebnis; Spielfiguren werden nicht geprüft.
 *
 * @param {'a' | 'b'} variant
 * @returns {THREE.Group}
 */
function createSchneekehreZielbucht(variant = 'a') {
  if (variant !== 'a' && variant !== 'b') {
    throw new RangeError(`Unbekannte Zielbucht-Variante: ${variant}`);
  }

  const { owner, winner, outward, color } = VARIANTS[variant];
  const goal = new THREE.Group();
  goal.name = `schneekehre-zielbucht-${variant}`;
  goal.position.x = outward * GOAL_X;
  goal.userData.collidable = false;
  goal.userData.goal = {
    owner,
    winner,
    trigger: 'sled-center',
    lineX: 0,
    halfWidth: WIDTH / 2,
    outward,
  };

  // Polygonoffset hält die Markierungen sichtbar, ohne sie anzuheben.
  const makeMaterial = (baseColor, layer) =>
    new THREE.MeshStandardMaterial({
      color: baseColor,
      roughness: 0.92,
      polygonOffset: true,
      polygonOffsetFactor: -layer,
      polygonOffsetUnits: -layer,
    });

  const surface = makeMaterial(0xb9cad6, 1);
  const backing = makeMaterial(0x253444, 2);
  const team = makeMaterial(color, 3);
  const white = makeMaterial(0xffffff, 4);

  const floor = new THREE.Mesh(
    new THREE.BoxGeometry(DEPTH, THICKNESS, WIDTH),
    surface,
  );
  floor.name = 'buchtboden';
  floor.position.y = -THICKNESS / 2;
  goal.add(floor);

  function addDecal(name, geometry, material, x, z) {
    const mesh = new THREE.Mesh(geometry, material);
    mesh.name = name;
    mesh.rotation.x = -Math.PI / 2;
    mesh.position.set(x, 0, z);
    goal.add(mesh);
  }

  function addStrip(name, sizeX, sizeZ, x, z, material) {
    addDecal(name, new THREE.PlaneGeometry(sizeX, sizeZ), material, x, z);
  }

  function addSymbol(name, points, x, z) {
    const shape = new THREE.Shape();
    shape.moveTo(points[0][0], -points[0][1]);
    for (const [dx, dz] of points.slice(1)) {
      shape.lineTo(dx, -dz);
    }
    shape.closePath();
    addDecal(name, new THREE.ShapeGeometry(shape), white, x, z);
  }

  addStrip('ziellinie-kontrast', 0.46, WIDTH, 0, 0, backing);
  addStrip('ziellinie', 0.16, WIDTH, 0, 0, white);
  for (const side of [-1, 1]) {
    addStrip('ziellinie-teamkante', 0.07, WIDTH, side * 0.16, 0, team);

    // Die Teambadges liegen seitlich der sechs Meter breiten Fahrspur.
    const x = outward * 1.08;
    const z = side * 3.48;
    addStrip('teambadge-rahmen', 1.38, 0.78, x, z, backing);
    addStrip('teambadge-feld', 1.26, 0.66, x, z, team);

    if (owner === 'west') {
      const chevron = [
        [-0.22, 0], [0.02, -0.23], [0.18, -0.23],
        [-0.06, 0], [0.18, 0.23], [0.02, 0.23],
      ];
      addSymbol('doppelwinkel-links', chevron, x - 0.15, z);
      addSymbol('doppelwinkel-rechts', chevron, x + 0.15, z);
    } else {
      addSymbol(
        'raute',
        [[-0.31, 0], [0, -0.23], [0.31, 0], [0, 0.23]],
        x,
        z,
      );
    }
  }

  const inverse = new THREE.Matrix4();
  const from = new THREE.Vector3();
  const to = new THREE.Vector3();

  goal.checkSledCrossing = (previousCenterWorld, currentCenterWorld) => {
    goal.updateWorldMatrix(true, false);
    inverse.copy(goal.matrixWorld).invert();
    from.copy(previousCenterWorld).applyMatrix4(inverse);
    to.copy(currentCenterWorld).applyMatrix4(inverse);

    // Nur von der Bahnseite in Richtung Kartenrand; Stillstand und Rückfahrt
    // zählen nicht. Auch ein langer Simulationsschritt kann die Linie treffen.
    const start = outward * from.x;
    const end = outward * to.x;
    if (!(start < 0 && end >= 0)) return null;

    const t = -start / (end - start);
    const crossingZ = THREE.MathUtils.lerp(from.z, to.z, t);

    // Geprüft wird die Projektion der Schlittenmitte auf die bodengleiche Linie.
    return Math.abs(crossingZ) <= WIDTH / 2 ? winner : null;
  };

  return goal;
}
window.SCHNEEKEEHRE_ASSETS.zielbucht = createSchneekehreZielbucht;
})();

// ---- startchalet.js (createSchneekehreStartchalet) ----
(function () {
'use strict';
const THREE = window.THREE;
function createSchneekehreStartchalet(variant = 'a') {
  const isEast = variant === 'b';
  const chalet = new THREE.Group();
  chalet.name = `schneekehre-startchalet-${isEast ? 'ost' : 'west'}`;
  chalet.userData.team = isEast ? 'ost' : 'west';
  chalet.userData.placementX = isEast ? 42 : -42;
  chalet.userData.colliders = [];

  // Lokaler Ursprung auf Straßenhöhe; die Levelmontage setzt X auf ±42 m.
  // Die Grundplatte stellt den Boden, Baustein 07 die Spawnmarker.
  const material = (color, roughness = 0.9) =>
    new THREE.MeshStandardMaterial({ color, roughness });

  const wood = material(0x79523a);
  const darkWood = material(0x463025);
  const trim = material(0xab7953);
  const stone = material(0x6c747a);
  const snow = material(0xf1f7ff);
  const teamPaint = material(isEast ? 0xe85b38 : 0x2457c5, 0.75);
  const whitePaint = material(0xffffff, 0.8);
  whitePaint.side = THREE.DoubleSide;

  function mesh(name, geometry, surface, parent = chalet) {
    const object = new THREE.Mesh(geometry, surface);
    object.name = name;
    object.castShadow = true;
    object.receiveShadow = true;
    parent.add(object);
    return object;
  }

  function box(name, surface, size, center, solid = false, parent = chalet) {
    const object = mesh(name, new THREE.BoxGeometry(...size), surface, parent);
    object.position.set(...center);
    if (solid) {
      chalet.userData.colliders.push({ name, center: [...center], size: [...size] });
    }
    return object;
  }

  function polygon(points) {
    const shape = new THREE.Shape();
    points.forEach(([x, y], index) => {
      if (index === 0) shape.moveTo(x, y);
      else shape.lineTo(x, y);
    });
    shape.closePath();
    return shape;
  }

  function extrude(name, points, surface, zMin, zMax) {
    const geometry = new THREE.ExtrudeGeometry(polygon(points), {
      depth: zMax - zMin,
      bevelEnabled: false,
    });
    geometry.translate(0, 0, zMin);
    return mesh(name, geometry, surface);
  }

  function shield(name, x, y, z, angle) {
    const sign = new THREE.Group();
    sign.name = name;
    sign.position.set(x, y, z);
    sign.rotation.y = angle;
    chalet.add(sign);

    box('Holzrahmen', darkWood, [0.98, 0.66, 0.1], [0, 0, 0], false, sign);
    box('Teamfarbe', teamPaint, [0.86, 0.54, 0.03], [0, 0, 0.055], false, sign);

    function symbol(name, points, offsetX = 0) {
      const mark = mesh(name, new THREE.ShapeGeometry(polygon(points)), whitePaint, sign);
      mark.position.set(offsetX, 0, 0.072);
      mark.castShadow = false;
    }

    if (isEast) {
      symbol('Weiße Raute', [[0, 0.19], [-0.23, 0], [0, -0.19], [0.23, 0]]);
    } else {
      const chevron = [
        [-0.13, 0.18], [-0.02, 0.18], [0.15, 0],
        [-0.02, -0.18], [-0.13, -0.18], [0.04, 0],
      ];
      symbol('Weißer Winkel links', chevron, -0.135);
      symbol('Weißer Winkel rechts', chevron, 0.135);
    }
  }

  const wallHeight = 3.48;
  const wallHalfWidth = 5.68;
  const doorHalfWidth = 1.55;
  const doorHeight = 2.6;
  const endWallZ = 6.58;
  const endWallDepth = 0.26;
  const frontX = isEast ? -1 : 1;

  // Beide X-Wände sind durchgehend und blickdicht. Die Bahn liegt bei
  // Variante A in +X-Richtung und bei Variante B in −X-Richtung.
  for (const side of [-1, 1]) {
    const name = side === frontX ? 'Bahnfront' : 'Rückwand';
    box(name, wood, [0.32, wallHeight, 13.42], [side * 5.52, wallHeight / 2, 0], true);
    box(`${name}: Steinsockel`, stone, [0.08, 0.42, 13.42], [side * 5.69, 0.21, 0]);

    for (const y of [0.74, 1.14, 1.54, 1.94, 2.34, 2.74, 3.14]) {
      box(`${name}: Brettfuge`, darkWood, [0.024, 0.025, 13.42], [side * 5.688, y, 0]);
    }
    for (const z of [-6.49, 0, 6.49]) {
      box(`${name}: Ständer`, trim, [0.12, wallHeight - 0.42, 0.19], [
        side * 5.72, (wallHeight + 0.42) / 2, z,
      ]);
    }
  }

  // Die segmentierten Stirnwände lassen je einen bodengleichen
  // Durchgang von 3,10 × 2,60 m nach Norden und Süden frei.
  for (const side of [-1, 1]) {
    const name = side < 0 ? 'Nordausgang' : 'Südausgang';
    const z = side * endWallZ;
    const wingWidth = wallHalfWidth - doorHalfWidth;

    for (const wing of [-1, 1]) {
      const x = wing * (doorHalfWidth + wingWidth / 2);
      box(`${name}: Wandfeld ${wing}`, wood, [wingWidth, wallHeight, endWallDepth], [
        x, wallHeight / 2, z,
      ], true);
      box(`${name}: Steinsockel ${wing}`, stone, [wingWidth, 0.42, 0.08], [
        x, 0.21, side * 6.73,
      ]);
      box(`${name}: Pfosten ${wing}`, trim, [0.18, doorHeight, 0.12], [
        wing * (doorHalfWidth + 0.09), doorHeight / 2, side * 6.73,
      ]);
    }

    const lintelHeight = wallHeight - doorHeight;
    box(`${name}: Sturz`, darkWood, [2 * doorHalfWidth, lintelHeight, endWallDepth], [
      0, doorHeight + lintelHeight / 2, z,
    ], true);
    extrude(`${name}: Giebel`, [
      [-wallHalfWidth, 3.35], [wallHalfWidth, 3.35], [0, 4.76],
    ], wood, z - endWallDepth / 2, z + endWallDepth / 2);

    shield(`${name}: Teamzeichen`, 0, 3.06, side * 6.77, side < 0 ? Math.PI : 0);
  }

  shield('Teamzeichen an der Bahnfront', frontX * 5.84, 2.55, 0, frontX * Math.PI / 2);

  // Satteldach mit Schneedecke: Außenmaß 12 × 5 × 14 m ab Y = 0.
  extrude('Satteldach aus Holz', [
    [-5.96, 3.3], [0, 4.63], [5.96, 3.3],
    [5.96, 3.53], [0, 4.86], [-5.96, 3.53],
  ], darkWood, -6.94, 6.94);
  extrude('Geschlossene Schneedecke', [
    [-6, 3.52], [0, 4.85], [6, 3.52],
    [6, 3.67], [0, 5], [-6, 3.67],
  ], snow, -7, 7);

  return chalet;
}
window.SCHNEEKEEHRE_ASSETS.startchalet = createSchneekehreStartchalet;
})();

// ---- spawnmarker.js (createSchneekehreSpawnmarker) ----
(function () {
'use strict';
const THREE = window.THREE;
// schneekehre-spawnmarker.js
// a–d: Westchalet; e–h: Ostchalet. Jeweils von Nord nach Süd.
const SPAWNS = new Map([
  ['a', ['west', -5]],
  ['b', ['west', -2]],
  ['c', ['west', 2]],
  ['d', ['west', 5]],
  ['e', ['ost', -5]],
  ['f', ['ost', -2]],
  ['g', ['ost', 2]],
  ['h', ['ost', 5]],
]);

const TEAMS = {
  west: { x: -42, color: 0x2457c5 },
  ost: { x: 42, color: 0xe85b38 },
};

const MARKER_HEIGHT = 0.02;

function polygon(points) {
  const shape = new THREE.Shape();
  shape.moveTo(...points[0]);
  for (const point of points.slice(1)) {
    shape.lineTo(...point);
  }
  shape.closePath();
  return shape;
}

function createTeamSymbol(team) {
  if (team === 'ost') {
    return [polygon([[0, 0.28], [0.20, 0], [0, -0.28], [-0.20, 0]])];
  }

  return [-0.13, 0.13].map((y) => polygon([
    [-0.24, y - 0.07],
    [0, y + 0.12],
    [0.24, y - 0.07],
    [0.17, y - 0.13],
    [0, y],
    [-0.17, y - 0.13],
  ]));
}

function createSchneekehreSpawnmarker(variant = 'a') {
  const spawn = SPAWNS.get(variant);
  if (!spawn) {
    throw new RangeError('Unbekannte Spawnmarker-Variante. Erlaubt sind a bis h.');
  }

  const [team, z] = spawn;
  const { x, color } = TEAMS[team];
  const facesNorth = z < 0;

  // Der Gruppenursprung ist die Spawnposition; lokales −Z ist vorwärts.
  const marker = new THREE.Group();
  marker.name = `schneekehre-spawnmarker-${variant}`;
  marker.position.set(x, 0, z);
  marker.rotation.y = facesNorth ? 0 : Math.PI;
  marker.userData = {
    type: 'spawnmarker',
    variant,
    team,
    exit: facesNorth ? 'nord' : 'sued',
    collidable: false,
  };

  // Nur für die Editoransicht: marker.visible = true.
  marker.visible = false;

  const plate = new THREE.Mesh(
    new THREE.BoxGeometry(1, MARKER_HEIGHT, 1),
    new THREE.MeshBasicMaterial({ color }),
  );
  plate.position.y = MARKER_HEIGHT / 2;
  marker.add(plate);

  const symbol = new THREE.Mesh(
    new THREE.ShapeGeometry(createTeamSymbol(team)),
    new THREE.MeshBasicMaterial({
      color: 0xffffff,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -1,
    }),
  );
  symbol.rotation.x = -Math.PI / 2;
  symbol.position.y = MARKER_HEIGHT;
  marker.add(symbol);

  return marker;
}
window.SCHNEEKEEHRE_ASSETS.spawnmarker = createSchneekehreSpawnmarker;
})();

// ---- terrasse.js (createSchneekehreTerrasse) ----
(function () {
'use strict';
const THREE = window.THREE;
const LENGTH = 64;
const WIDTH = 6;
const DECK_DEPTH = 0.5;
const DECK_Y = 4;
const TERRACE_Z = 22;
const BRIDGE_X = 18;
const BRIDGE_WIDTH = 5;
const RAMP_WIDTH = 4;
const POST_SIZE = 0.14;
const RAIL_HEIGHT = 1.1;

function createSchneekehreTerrasse(variant = 'a') {
  const south = variant === 'b';
  const terrace = new THREE.Group();
  terrace.name = `Schneekehre-Terrasse-${south ? 'b' : 'a'}`;
  terrace.position.set(0, DECK_Y, south ? TERRACE_Z : -TERRACE_Z);
  if (south) terrace.rotation.y = Math.PI;

  const timber = new THREE.MeshStandardMaterial({
    color: 0x574034,
    roughness: 0.93,
  });
  const floor = new THREE.MeshStandardMaterial({
    color: 0x675044,
    roughness: 0.96,
  });
  const railing = new THREE.MeshStandardMaterial({
    color: 0x77543d,
    roughness: 0.88,
  });
  const snow = new THREE.MeshStandardMaterial({
    color: 0xe4eff6,
    roughness: 0.96,
  });

  const cube = new THREE.BoxGeometry(1, 1, 1);

  function box(parent, name, material, width, height, depth, x, y, z) {
    const mesh = new THREE.Mesh(cube, material);
    mesh.name = name;
    mesh.scale.set(width, height, depth);
    mesh.position.set(x, y, z);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    parent.add(mesh);
    return mesh;
  }

  // Lokales Y = 0 ist die durchgehende Lauffläche auf Welt-Y = 4.
  const deck = box(
    terrace, 'Terrassendeck',
    [timber, timber, floor, timber, timber, timber],
    LENGTH, DECK_DEPTH, WIDTH, 0, -DECK_DEPTH / 2, 0,
  );
  deck.userData.walkable = true;

  // Die Dielenfugen sind rein visuell; die Lauffläche bleibt geschlossen.
  const plankGeometry = new THREE.PlaneGeometry(1, 1);
  plankGeometry.rotateX(-Math.PI / 2);
  const plankMaterial = new THREE.MeshStandardMaterial({
    roughness: 0.94,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -1,
  });
  const tones = [0x8a6a52, 0x917057, 0x96765d, 0x82644f, 0x9b7b63]
    .map((color) => new THREE.Color(color));
  const rows = 20;
  const rowWidth = WIDTH / rows;
  const plankLength = 4;
  const seam = 0.012;
  const planks = [];

  for (let row = 0; row < rows; row++) {
    const z = -WIDTH / 2 + (row + 0.5) * rowWidth;
    let start = -LENGTH / 2;
    let index = 0;
    let span = row % 2 === 0 ? plankLength : plankLength / 2;

    while (start < LENGTH / 2) {
      const end = Math.min(start + span, LENGTH / 2);
      planks.push({
        x: (start + end) / 2,
        z,
        length: end - start - seam,
        tone: tones[(row * 3 + index * 2) % tones.length],
      });
      start = end;
      span = plankLength;
      index++;
    }
  }

  const boards = new THREE.InstancedMesh(plankGeometry, plankMaterial, planks.length);
  boards.name = 'Dielenoptik';
  boards.receiveShadow = true;
  const matrix = new THREE.Matrix4();

  planks.forEach(({ x, z, length, tone }, index) => {
    matrix.makeScale(length, 1, rowWidth - seam);
    matrix.setPosition(x, 0, z);
    boards.setMatrixAt(index, matrix);
    boards.setColorAt(index, tone);
  });

  boards.instanceMatrix.needsUpdate = true;
  boards.instanceColor.needsUpdate = true;
  terrace.add(boards);

  function addRail(name, x, z, length, across = false) {
    const rail = new THREE.Group();
    rail.name = name;
    rail.position.set(x, 0, z);
    if (across) rail.rotation.y = Math.PI / 2;
    terrace.add(rail);

    const postSpan = length - POST_SIZE;
    const bays = Math.max(1, Math.ceil(postSpan / 2.4));

    for (let i = 0; i <= bays; i++) {
      const postX = postSpan * (i / bays - 0.5);
      box(rail, 'Pfosten', timber,
        POST_SIZE, RAIL_HEIGHT, POST_SIZE, postX, RAIL_HEIGHT / 2, 0);
    }

    box(rail, 'Unterholm', railing, length, 0.12, 0.10, 0, 0.46, 0);
    box(rail, 'Handlauf', railing, length, 0.14, POST_SIZE,
      0, RAIL_HEIGHT - 0.07, 0);
    box(rail, 'Schneeauflage', snow, length - 0.04, 0.03, POST_SIZE - 0.02,
      0, RAIL_HEIGHT + 0.015, 0);
  }

  const halfLength = LENGTH / 2;
  const halfWidth = WIDTH / 2;
  const sideZ = halfWidth - POST_SIZE / 2;
  addRail('Außengeländer', 0, -sideZ, LENGTH);

  // Zwei je 5 m breite Öffnungen auf der zur Dorfstraße gerichteten Seite.
  const halfBridge = BRIDGE_WIDTH / 2;
  const innerSections = [
    [-halfLength, -BRIDGE_X - halfBridge],
    [-BRIDGE_X + halfBridge, BRIDGE_X - halfBridge],
    [BRIDGE_X + halfBridge, halfLength],
  ];

  innerSections.forEach(([start, end], index) => {
    addRail(`Innengeländer-${index + 1}`, (start + end) / 2, sideZ, end - start);
  });

  // An beiden Stirnseiten bleiben die mittleren 4 m für die Rampen frei.
  const halfRamp = RAMP_WIDTH / 2;
  const endRailLength = halfWidth - POST_SIZE - halfRamp;
  const endRailZ = halfRamp + endRailLength / 2;

  for (const end of [-1, 1]) {
    for (const side of [-1, 1]) {
      addRail(`Stirngeländer-${end}-${side}`,
        end * (halfLength - POST_SIZE / 2), side * endRailZ, endRailLength, true);
    }
  }

  return terrace;
}
window.SCHNEEKEEHRE_ASSETS.terrasse = createSchneekehreTerrasse;
})();

// ---- terrassenrampe.js (createSchneekehreTerrassenrampe) ----
(function () {
'use strict';
const THREE = window.THREE;
// schneekehre-terrassenrampe.js
// Drehpunkt: Mitte der 12 × 4 m großen Grundfläche auf Straßenhöhe.
// Variante a: X = −38 m; Variante b: X = +38 m.
// Beide Varianten jeweils bei Z = −22 m und Z = +22 m platzieren.
function createSchneekehreTerrassenrampe(variant = 'a') {
  const ramp = new THREE.Group();
  ramp.name = 'Schneekehre – Terrassenrampe';

  const length = 12;
  const rise = 4;
  const width = 4;
  const footX = -length / 2;
  const topX = length / 2;
  const nearZ = -width / 2;
  const farZ = width / 2;

  const positions = [];
  const colors = [];

  function triangle(a, b, c, color) {
    positions.push(...a, ...b, ...c);
    for (let i = 0; i < 3; i += 1) {
      colors.push(color.r, color.g, color.b);
    }
  }

  function quad(a, b, c, d, color) {
    triangle(a, b, c, color);
    triangle(a, c, d, color);
  }

  const footNear = [footX, 0, nearZ];
  const footFar = [footX, 0, farZ];
  const baseNear = [topX, 0, nearZ];
  const baseFar = [topX, 0, farZ];
  const topNear = [topX, rise, nearZ];
  const topFar = [topX, rise, farZ];

  // Geschlossener Keil: Der Rampenfuß liegt bündig auf Y = 0.
  quad(footNear, baseNear, baseFar, footFar, new THREE.Color(0x46362c));
  triangle(footNear, topNear, baseNear, new THREE.Color(0x6d5040));
  triangle(footFar, baseFar, topFar, new THREE.Color(0x6d5040));
  quad(baseNear, topNear, topFar, baseFar, new THREE.Color(0x5a4236));

  const plankColors = [0x987756, 0x8c6c50, 0xa1805d, 0x927052]
    .map((hex) => new THREE.Color(hex));
  const frostColors = [0xcbd9df, 0xbacdd6]
    .map((hex) => new THREE.Color(hex));
  const plankCount = 24;
  const frostWidth = 0.18;

  // Dielen und Schneeränder liegen in derselben Ebene: keine Fugen,
  // Schwellen oder Stufen am Übergang zur Terrasse auf Y = 4.
  for (let i = 0; i < plankCount; i += 1) {
    const t0 = i / plankCount;
    const t1 = (i + 1) / plankCount;
    const x0 = footX + length * t0;
    const x1 = footX + length * t1;
    const y0 = rise * t0;
    const y1 = rise * t1;
    const innerNearZ = nearZ + frostWidth;
    const innerFarZ = farZ - frostWidth;
    const frost = frostColors[i % frostColors.length];

    quad(
      [x0, y0, nearZ], [x0, y0, innerNearZ],
      [x1, y1, innerNearZ], [x1, y1, nearZ],
      frost,
    );
    quad(
      [x0, y0, innerNearZ], [x0, y0, innerFarZ],
      [x1, y1, innerFarZ], [x1, y1, innerNearZ],
      plankColors[i % plankColors.length],
    );
    quad(
      [x0, y0, innerFarZ], [x0, y0, farZ],
      [x1, y1, farZ], [x1, y1, innerFarZ],
      frost,
    );
  }

  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geometry.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  geometry.computeVertexNormals();
  geometry.computeBoundingBox();
  geometry.computeBoundingSphere();

  const material = new THREE.MeshStandardMaterial({
    vertexColors: true,
    roughness: 0.95,
    metalness: 0,
  });

  const mesh = new THREE.Mesh(geometry, material);
  mesh.name = 'Terrassenrampenkörper';
  mesh.castShadow = true;
  mesh.receiveShadow = true;

  // Im Osten steigt die Rampe nach −X an, im Westen nach +X.
  if (variant === 'b') {
    mesh.rotation.y = Math.PI;
  }

  ramp.add(mesh);
  return ramp;
}
window.SCHNEEKEEHRE_ASSETS.terrassenrampe = createSchneekehreTerrassenrampe;
})();

// ---- laubensteg.js (createSchneekehreLaubensteg) ----
(function () {
'use strict';
const THREE = window.THREE;
// schneekehre-laubensteg.js
// Überdachter Laubensteg (5 × 3,5 × 38 m): verbindet die beiden Terrassen quer
// über der Dorfstraße. Ursprung: Mitte der begehbaren Deckfläche (lokal Y = 0
// ist die Lauffläche; in der Karte auf Welt-Y = 4 gesetzt). Lokal: Breite 5
// entlang X (−2,5…+2,5), Länge 38 entlang Z (−19…+19).
// Das Deck ist 0,50 m stark (lokal Y −0,50…0). Pfosten, Dach und Geländer
// stehen auf dem Deck; unterhalb von Y = −0,50 gibt es keine Geometrie, damit
// die Durchfahrt auf Straßenhöhe stützenfrei bleibt. First und Schneedecke
// enden bei lokal Y = 3,50 (Welt-Y = 7,50).
// Variante a: helle Fichtenstämme mit rotem Zierband; Variante b: dunklere
// Stämme mit grünem Zierband.
function createSchneekehreLaubensteg(variant = 'a') {
  const isB = variant === 'b';
  const group = new THREE.Group();
  group.name = `schneekehre-laubensteg-${isB ? 'b' : 'a'}`;

  const WIDTH = 5;
  const LENGTH = 38;
  const HALF_W = WIDTH / 2;
  const HALF_L = LENGTH / 2;
  const DECK_T = 0.5;
  const RAIL_H = 1.1;
  const POST = 0.14;
  const ROOF_POST = 0.2;
  const ROOF_POST_X = 2.24;
  const ROOF_POST_H = 2.54;
  const RIDGE_MID = 3.375;   // Mitte der Dachfläche am First
  const ROOF_SLOPE = 0.24;   // Gefälle pro Meter
  const ROOF_HALF = 2.47;    // waagerechte Dachhalbbreite (Schnee bis 2,50)
  const ROOF_T = 0.14;
  const SNOW_T = 0.05;

  const material = (color, roughness = 0.92) =>
    new THREE.MeshStandardMaterial({ color, roughness });

  const timber = material(isB ? 0x4f3a31 : 0x5b4335);
  const floor = material(isB ? 0x61493c : 0x6c5344);
  const railing = material(isB ? 0x6d4e39 : 0x7b573f);
  const beam = material(isB ? 0x443028 : 0x4d3428);
  const roofWood = material(isB ? 0x3b4652 : 0x4a3a32);
  const snow = material(0xe6f0f7, 0.96);
  const accent = material(isB ? 0x35685c : 0x9c4336, 0.8);

  const cube = new THREE.BoxGeometry(1, 1, 1);

  function box(parent, name, surface, width, height, depth, x, y, z) {
    const part = new THREE.Mesh(cube, surface);
    part.name = name;
    part.scale.set(width, height, depth);
    part.position.set(x, y, z);
    part.castShadow = true;
    part.receiveShadow = true;
    parent.add(part);
    return part;
  }

  // --- Deck (Oberfläche lokal Y = 0, 0,50 m stark, Unterkante −0,50) ---------
  box(group, 'Laubenstegdeck', [timber, timber, floor, timber, timber, timber],
    WIDTH, DECK_T, LENGTH, 0, -DECK_T / 2, 0);

  // Dielenoptik: 16 Reihen à 0,3125 m, versetzte Fugen, rein visuell.
  const plankGeometry = new THREE.PlaneGeometry(1, 1);
  plankGeometry.rotateX(-Math.PI / 2);
  const plankMaterial = new THREE.MeshStandardMaterial({
    roughness: 0.94,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -1,
  });
  const tones = [0x8a6a52, 0x917057, 0x96765d, 0x82644f, 0x9b7b63]
    .map((color) => new THREE.Color(color));
  const rows = 16;
  const rowWidth = WIDTH / rows;
  const plankLength = 4;
  const seam = 0.012;
  const planks = [];
  for (let row = 0; row < rows; row++) {
    const x = -HALF_W + (row + 0.5) * rowWidth;
    let start = -HALF_L;
    let index = 0;
    let span = row % 2 === 0 ? plankLength : plankLength / 2;
    while (start < HALF_L) {
      const end = Math.min(start + span, HALF_L);
      planks.push({
        x,
        z: (start + end) / 2,
        length: end - start - seam,
        tone: tones[(row * 3 + index * 2) % tones.length],
      });
      start = end;
      span = plankLength;
      index++;
    }
  }
  const boards = new THREE.InstancedMesh(plankGeometry, plankMaterial, planks.length);
  boards.name = 'Laubensteg-Dielenoptik';
  boards.receiveShadow = true;
  const matrix = new THREE.Matrix4();
  planks.forEach(({ x, z, length, tone }, index) => {
    matrix.makeScale(rowWidth - seam, 1, length);
    matrix.setPosition(x, 0.004, z);
    boards.setMatrixAt(index, matrix);
    boards.setColorAt(index, tone);
  });
  boards.instanceMatrix.needsUpdate = true;
  boards.instanceColor.needsUpdate = true;
  group.add(boards);

  // --- Geländer beidseitig (Oberkante 1,10 + Schneeauflage) -----------------
  const railX = HALF_W - POST / 2;
  const postSpan = LENGTH - POST;
  const bays = Math.max(1, Math.ceil(postSpan / 2.4));

  for (const side of [-1, 1]) {
    const rail = new THREE.Group();
    rail.name = side < 0 ? 'Geländer West' : 'Geländer Ost';
    rail.position.x = side * railX;
    group.add(rail);

    for (let i = 0; i <= bays; i++) {
      const z = postSpan * (i / bays - 0.5);
      box(rail, 'Geländerpfosten', timber, POST, RAIL_H, POST, 0, RAIL_H / 2, z);
    }
    box(rail, 'Unterholm', railing, 0.10, 0.12, LENGTH, 0, 0.46, 0);
    box(rail, 'Handlauf', railing, POST, 0.14, LENGTH, 0, RAIL_H - 0.07, 0);
    box(rail, 'Schneeauflage', snow, POST - 0.02, 0.03, LENGTH - 0.04,
      0, RAIL_H + 0.015, 0);
  }

  // --- Dachtragwerk: neun Pfostenpaare auf dem Deck --------------------------
  const roofPostZ = [];
  for (let k = 0; k < 9; k++) roofPostZ.push(-18.8 + k * 4.7);

  for (const side of [-1, 1]) {
    for (const z of roofPostZ) {
      box(group, 'Dachpfosten', timber, ROOF_POST, ROOF_POST_H, ROOF_POST,
        side * ROOF_POST_X, ROOF_POST_H / 2, z);
      box(group, 'Pfosten-Zierband', accent, ROOF_POST + 0.04, 0.2, ROOF_POST + 0.04,
        side * ROOF_POST_X, 0.42, z);
    }
    box(group, 'Fußpfette', beam, 0.18, 0.16, LENGTH, side * ROOF_POST_X, 2.62, 0);
    box(group, 'Zierband der Fußpfette', accent, 0.02, 0.1, LENGTH - 0.02,
      side * (ROOF_POST_X + 0.095), 2.62, 0);
  }

  const angle = Math.atan(ROOF_SLOPE);
  const cos = Math.cos(angle);
  const sin = Math.sin(angle);

  for (const z of roofPostZ) {
    box(group, 'Querbalken', beam, 2 * (ROOF_POST_X + 0.1), 0.14, 0.16, 0, 2.61, z);
    for (const side of [-1, 1]) {
      const rafterHalf = 1.21;
      const rafterLen = Math.hypot(rafterHalf, ROOF_SLOPE * rafterHalf);
      const offset = (ROOF_T / 2 + 0.065) / cos;
      const rafter = box(group, 'Sparren', timber, rafterLen, 0.13, 0.1,
        side * rafterHalf, RIDGE_MID - ROOF_SLOPE * rafterHalf - offset, z);
      rafter.rotation.z = -side * angle;
    }
  }

  box(group, 'Firstbalken', beam, 0.16, 0.16, LENGTH, 0, 3.14, 0);
  for (const side of [-1, 1]) {
    box(group, 'Mittelpfeite', timber, 0.12, 0.14, LENGTH, side * 1.3, 2.92, 0);
  }

  // --- Satteldach mit Schneedecke (First bis lokal Y = 3,50) -----------------
  const roofSlopeLen = Math.hypot(ROOF_HALF, ROOF_SLOPE * ROOF_HALF);
  const roofMidX = ROOF_HALF / 2;
  const roofMidY = RIDGE_MID - ROOF_SLOPE * roofMidX;
  const snowOffset = (ROOF_T / 2 + SNOW_T / 2) / cos;
  for (const side of [-1, 1]) {
    const panel = box(group, 'Dachfläche', roofWood, roofSlopeLen, ROOF_T, LENGTH,
      side * roofMidX, roofMidY, 0);
    panel.rotation.z = -side * angle;
    const cap = box(group, 'Schneedecke', snow, roofSlopeLen + 0.06, SNOW_T, LENGTH,
      side * roofMidX, roofMidY + snowOffset, 0);
    cap.rotation.z = -side * angle;
  }

  // --- Giebel an beiden Stegenden (über Kopfhöhe, Passage bleibt frei) --------
  const gableShape = new THREE.Shape();
  gableShape.moveTo(-2.42, ROOF_POST_H);
  gableShape.lineTo(2.42, ROOF_POST_H);
  gableShape.lineTo(0, 3.30);
  gableShape.closePath();
  const gableGeometry = new THREE.ExtrudeGeometry(gableShape, {
    depth: 0.12,
    bevelEnabled: false,
  });
  gableGeometry.translate(0, 0, -0.06);

  for (const side of [-1, 1]) {
    const gable = new THREE.Mesh(gableGeometry, timber);
    gable.name = side < 0 ? 'Nordgiebel' : 'Südgiebel';
    gable.position.z = side * (HALF_L - 0.08);
    gable.castShadow = true;
    gable.receiveShadow = true;
    group.add(gable);
    box(group, 'Giebel-Zierband', accent, 4.84, 0.12, 0.03, 0, ROOF_POST_H + 0.06,
      side * (HALF_L - 0.008));
  }

  return group;
}
window.SCHNEEKEEHRE_ASSETS.laubensteg = createSchneekehreLaubensteg;
})();

// ---- marktstand.js (createSchneekehreMarktstand) ----
(function () {
'use strict';
const THREE = window.THREE;
function createSchneekehreMarktstand(variant = 'a') {
  const stand = new THREE.Group();
  stand.name = 'Schneekehre-Marktstand';

  // Ursprung auf Straßenhöhe. Die Verkaufsseite zeigt nach −Z.
  // Bei Z = +13 bleibt die Drehung 0; bei Z = −13 um π drehen.
  // Auf beiden Seiten je eine Instanz bei X = −6 und X = +6 platzieren.
  stand.userData.colliders = [];

  const material = (color, roughness = 0.88) =>
    new THREE.MeshStandardMaterial({ color, roughness });

  const beam = material(0x4b3023);
  const boards = [0x79543b, 0x855e42, 0x906548].map((color) => material(color));
  const counter = material(0xa9754e);
  const roofWood = material(0x533b32);
  const snow = material(0xf1f7fc, 0.96);
  const snowEdge = material(0xd3e2ed, 0.96);
  const accent = material(variant === 'b' ? 0x35685c : 0x9c4336);
  const canvas = material(0xe9dbc0, 0.98);

  function mesh(name, geometry, surface, x, y, z) {
    const part = new THREE.Mesh(geometry, surface);
    part.name = name;
    part.position.set(x, y, z);
    part.castShadow = true;
    part.receiveShadow = true;
    stand.add(part);
    return part;
  }

  function box(name, sx, sy, sz, x, y, z, surface) {
    return mesh(name, new THREE.BoxGeometry(sx, sy, sz), surface, x, y, z);
  }

  // Lokale Kollisionen; bei der Registrierung mit der Gruppe transformieren.
  function solidBox(name, sx, sy, sz, x, y, z, surface) {
    box(name, sx, sy, sz, x, y, z, surface);
    stand.userData.colliders.push({
      type: 'box',
      center: [x, y, z],
      size: [sx, sy, sz],
    });
  }

  // Geschlossene Rückwand vom Boden bis zum Dach, ohne Lücken zwischen Brettern.
  solidBox('Rückwand', 4.68, 2.39, 0.24, 0, 1.195, 1.74, beam);
  for (let i = 0; i < 17; i++) {
    const x = (i - 8) * 0.27;
    box('Rückwandbrett außen', 0.258, 2.29, 0.035, x, 1.175, 1.87, boards[i % 3]);
    box('Rückwandbrett innen', 0.258, 2.29, 0.035, x, 1.175, 1.61, boards[(i + 1) % 3]);
  }
  for (const y of [0.28, 1.98]) {
    box('Wandriegel', 4.66, 0.14, 0.085, 0, y, 1.565, beam);
  }

  for (const x of [-2.19, 2.19]) {
    solidBox('Vorderpfosten', 0.24, 2.76, 0.24, x, 1.38, -1.66, beam);
    box('Eckholz hinten', 0.26, 2.39, 0.34, x, 1.195, 1.74, beam);
  }
  box('Oberer Querbalken', 4.66, 0.20, 0.24, 0, 2.66, -1.66, beam);

  solidBox('Geschlossene Verkaufstheke', 3.96, 0.98, 0.64, 0, 0.49, -1.30, beam);
  solidBox('Thekenplatte', 4.08, 0.12, 0.78, 0, 1.04, -1.30, counter);
  for (let i = 0; i < 13; i++) {
    box('Thekenbrett', 0.286, 0.80, 0.05, (i - 6) * 0.30, 0.50, -1.638, boards[i % 3]);
  }
  box('Farbleiste der Theke', 3.96, 0.12, 0.04, 0, 0.84, -1.671, accent);

  // Das Pultdach fällt nach hinten ab. Dach und Schnee begrenzen den Stand
  // auf 5 × 3 × 4 m; die Vorderkante endet bei lokal Z = −2.
  const roofHeight = (z) => 2.94 - (z + 2) * 0.115;

  function roofPanel(name, width, z0, z1, upperOffset, lowerOffset, surface) {
    const profile = new THREE.Shape();
    profile.moveTo(-z0, roofHeight(z0) + lowerOffset);
    profile.lineTo(-z1, roofHeight(z1) + lowerOffset);
    profile.lineTo(-z1, roofHeight(z1) + upperOffset);
    profile.lineTo(-z0, roofHeight(z0) + upperOffset);
    profile.closePath();

    const geometry = new THREE.ExtrudeGeometry(profile, {
      depth: width,
      steps: 1,
      bevelEnabled: false,
    });
    geometry.rotateY(Math.PI / 2);
    geometry.translate(-width / 2, 0, 0);
    mesh(name, geometry, surface, 0, 0, 0);
  }

  roofPanel('Pultdach', 4.94, -1.97, 1.97, 0, -0.15, roofWood);
  roofPanel('Schneesaum', 5.00, -2.00, 2.00, 0.025, -0.03, snowEdge);
  roofPanel('Schneedecke', 4.96, -2.00, 1.98, 0.06, 0.025, snow);

  // Gestreifter Volant unter der straßenseitigen Dachkante.
  for (let i = 0; i < 15; i++) {
    const stripeWidth = 4.68 / 15;
    const x = -2.34 + (i + 0.5) * stripeWidth;
    box('Volantstreifen', stripeWidth, 0.21, 0.065, x, 2.69, -1.91,
      i % 2 === 0 ? accent : canvas);
  }

  for (const x of [-1.28, 1.28]) {
    box('Auslageboden', 0.70, 0.06, 0.42, x, 1.13, -1.27, boards[0]);
    for (const dz of [-0.185, 0.185]) {
      box('Auslagerand längs', 0.70, 0.12, 0.05, x, 1.22, -1.27 + dz, boards[2]);
    }
    for (const dx of [-0.325, 0.325]) {
      box('Auslagerand quer', 0.05, 0.12, 0.32, x + dx, 1.22, -1.27, boards[1]);
    }
  }

  return stand;
}
window.SCHNEEKEEHRE_ASSETS.marktstand = createSchneekehreMarktstand;
})();

// ---- schneebank.js (createSchneekehreSchneebank) ----
(function () {
'use strict';
const THREE = window.THREE;
function createSchneekehreSchneebank(variant = 'a') {
  const group = new THREE.Group();
  group.name = 'schneekehre-schneebank';

  // Lokaler Boden bei Y = 0. Vier Instanzen bei X = ±26 m und Z = ±14 m.
  const mirrored = variant === 'b' ? -1 : 1;
  const segments = 32;
  const rings = [
    // Höhe, X-Halbachse, Z-Halbachse, X-Versatz, Z-Versatz, Welligkeit
    [0.00, 3.00, 1.00,  0.00,  0.00, 0.000],
    [0.17, 2.97, 0.98,  0.00,  0.00, 0.020],
    [0.48, 2.80, 0.89,  0.02,  0.01, 0.032],
    [0.80, 2.54, 0.77,  0.04, -0.02, 0.045],
    [1.07, 2.19, 0.62,  0.01, -0.03, 0.040],
    [1.27, 1.66, 0.43, -0.06, -0.04, 0.026],
    [1.37, 0.89, 0.23, -0.14, -0.04, 0.012],
  ];

  const positions = [];
  const colors = [];
  const indices = [];
  const baseColor = new THREE.Color(0x9db8cc);
  const crestColor = new THREE.Color(0xf6fbff);
  const color = new THREE.Color();

  function addVertex(x, y, z) {
    const index = positions.length / 3;
    positions.push(x, y, z);
    color.copy(baseColor).lerp(crestColor, Math.pow(y / 1.4, 0.55));
    colors.push(color.r, color.g, color.b);
    return index;
  }

  function roundedAxis(value) {
    return Math.sign(value) * Math.pow(Math.abs(value), 0.72);
  }

  for (const [height, radiusX, radiusZ, offsetX, offsetZ, ripple] of rings) {
    for (let i = 0; i < segments; i++) {
      const angle = (i / segments) * Math.PI * 2;
      addVertex(
        radiusX * roundedAxis(Math.cos(angle)) + mirrored * offsetX,
        height + ripple * Math.sin(3 * angle + mirrored * 0.65),
        radiusZ * roundedAxis(Math.sin(angle)) + offsetZ,
      );
    }
  }

  for (let ring = 0; ring < rings.length - 1; ring++) {
    const lower = ring * segments;
    const upper = lower + segments;

    for (let i = 0; i < segments; i++) {
      const next = (i + 1) % segments;
      indices.push(lower + i, upper + i, lower + next);
      indices.push(upper + i, upper + next, lower + next);
    }
  }

  const bottom = addVertex(0, 0, 0);
  const crest = addVertex(-0.18 * mirrored, 1.4, -0.04);
  const topRing = (rings.length - 1) * segments;

  for (let i = 0; i < segments; i++) {
    const next = (i + 1) % segments;
    indices.push(bottom, i, next);
    indices.push(crest, topRing + next, topRing + i);
  }

  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geometry.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  geometry.computeBoundingBox();
  geometry.computeBoundingSphere();

  const material = new THREE.MeshStandardMaterial({
    vertexColors: true,
    roughness: 0.96,
    metalness: 0,
  });

  const snowbank = new THREE.Mesh(geometry, material);
  snowbank.name = 'schneebank-koerper';
  snowbank.castShadow = true;
  snowbank.receiveShadow = true;

  // Das Spiel registriert dieses geschlossene Mesh als statischen Collider.
  // Three.js selbst berechnet keine Kollisionen; es gibt keinen Eis- oder Verformungseffekt.
  snowbank.userData.collider = { type: 'trimesh', static: true };

  group.add(snowbank);
  return group;
}
window.SCHNEEKEEHRE_ASSETS.schneebank = createSchneekehreSchneebank;
})();

// ---- dorfuhrbogen.js (createSchneekehreDorfuhrbogen) ----
(function () {
'use strict';
const THREE = window.THREE;
const PALETTES = {
  a: {
    timber: 0x75472d,
    trim: 0xa87246,
    endgrain: 0x523321,
    stone: 0x687176,
    stoneCap: 0x949c9e,
    iron: 0x343331,
    brass: 0xb58c50,
    roof: 0x4b3e35,
    snow: 0xe9f2f6,
    dial: 0xf4e6c6,
    ink: 0x302923,
  },
  b: {
    timber: 0x59473e,
    trim: 0x8c7563,
    endgrain: 0x3c302a,
    stone: 0x606c78,
    stoneCap: 0x929ea8,
    iron: 0x30343a,
    brass: 0xc39b5e,
    roof: 0x3e454e,
    snow: 0xecf4f8,
    dial: 0xf1e7cd,
    ink: 0x292b30,
  },
};

function createSchneekehreDorfuhrbogen(variant = 'a') {
  const palette = variant === 'b' ? PALETTES.b : PALETTES.a;
  const group = new THREE.Group();
  group.name = 'Schneekehre – Dorfuhrbogen';

  const materials = {};
  for (const [key, color] of Object.entries(palette)) {
    const metal = key === 'iron' || key === 'brass';
    materials[key] = new THREE.MeshStandardMaterial({
      color,
      roughness: metal ? 0.48 : 0.86,
      metalness: metal ? 0.5 : 0,
    });
  }

  function mesh(parent, name, geometry, material, x = 0, y = 0, z = 0) {
    const object = new THREE.Mesh(geometry, materials[material]);
    object.name = name;
    object.position.set(x, y, z);
    object.castShadow = true;
    object.receiveShadow = true;
    parent.add(object);
    return object;
  }

  function box(parent, name, material, width, height, depth, x, y, z) {
    return mesh(
      parent, name, new THREE.BoxGeometry(width, height, depth),
      material, x, y, z,
    );
  }

  // In den Uhrgruppen zeigt die lokale +Z-Achse zur jeweiligen Zielbucht.
  function disc(parent, name, material, radius, thickness, x, y, z, segments = 64) {
    const geometry = new THREE.CylinderGeometry(radius, radius, thickness, segments);
    geometry.rotateX(Math.PI / 2);
    return mesh(parent, name, geometry, material, x, y, z);
  }

  function profileGeometry(shape, depth, segments = 24) {
    const geometry = new THREE.ExtrudeGeometry(shape, {
      depth,
      steps: 1,
      bevelEnabled: false,
      curveSegments: segments,
    });
    geometry.translate(0, 0, -depth / 2);
    return geometry;
  }

  function polygon(points) {
    const shape = new THREE.Shape();
    shape.moveTo(...points[0]);
    for (const point of points.slice(1)) shape.lineTo(...point);
    shape.closePath();
    return shape;
  }

  // Nullpunkt: X = Z = 0, Straßenhöhe: Y = 0.
  // Außenmaß: 3 × 7 × 16 m. Der nächste Sockelrand liegt bei |Z| = 6,4 m.
  for (const side of [-1, 1]) {
    const pier = new THREE.Group();
    pier.name = side < 0 ? 'Nordpfeiler' : 'Südpfeiler';
    pier.position.z = side * 7.2;
    group.add(pier);

    box(pier, 'Sockelfuß', 'stone', 2.32, 0.24, 1.6, 0, 0.12, 0);
    box(pier, 'Sockelkern', 'stone', 2.08, 0.38, 1.46, 0, 0.43, 0);
    box(pier, 'Sockelabdeckung', 'stoneCap', 2.18, 0.12, 1.54, 0, 0.67, 0);
    box(pier, 'Holzpfosten', 'timber', 1.42, 2.86, 1.24, 0, 2.08, 0);
    box(pier, 'Pfostenkopf', 'trim', 1.58, 0.22, 1.38, 0, 3.37, 0);

    for (const y of [0.95, 2.98]) {
      box(pier, 'Eisenband', 'iron', 1.48, 0.12, 1.30, 0, y, 0);
    }
    for (const face of [-1, 1]) {
      for (const z of [-0.44, 0.44]) {
        box(pier, 'Kantenleiste', 'trim', 0.04, 1.78, 0.07, face * 0.72, 1.96, z);
      }
    }
  }

  // Das offene Bogenprofil liegt in der YZ-Ebene; es gibt keine Füllfläche.
  const arch = new THREE.Shape();
  arch.moveTo(-7.79, 3.18);
  arch.bezierCurveTo(-6.66, 5.09, -3.96, 6.56, 0, 6.56);
  arch.bezierCurveTo(3.96, 6.56, 6.66, 5.09, 7.79, 3.18);
  arch.lineTo(6.53, 3.18);
  arch.bezierCurveTo(5.57, 4.47, 3.30, 5.35, 0, 5.35);
  arch.bezierCurveTo(-3.30, 5.35, -5.57, 4.47, -6.53, 3.18);
  arch.closePath();

  const archGeometry = profileGeometry(arch, 1.34);
  archGeometry.rotateY(Math.PI / 2);
  mesh(group, 'Hölzerner Bogenträger', archGeometry, 'timber');

  box(group, 'Dachauflager', 'endgrain', 1.42, 0.34, 2.70, 0, 6.63, 0);

  const roof = polygon([
    [-1.47, 6.51], [0, 6.80], [1.47, 6.51],
    [1.47, 6.61], [0, 6.94], [-1.47, 6.61],
  ]);
  mesh(group, 'Satteldach', profileGeometry(roof, 3.34, 1), 'roof');

  const snow = polygon([
    [-1.5, 6.60], [0, 6.93], [1.5, 6.60],
    [1.5, 6.67], [0, 7], [-1.5, 6.67],
  ]);
  mesh(group, 'Schneehaube', profileGeometry(snow, 3.40, 1), 'snow');

  function stroke(parent, name, material, x1, y1, x2, y2, z, width, depth) {
    const dx = x2 - x1;
    const dy = y2 - y1;
    const object = box(
      parent, name, material, Math.hypot(dx, dy), width, depth,
      (x1 + x2) / 2, (y1 + y2) / 2, z,
    );
    object.rotation.z = Math.atan2(dy, dx);
    return object;
  }

  const romanGlyphs = {
    I: [[0, -1, 0, 1]],
    V: [[-0.5, 1, 0, -1], [0, -1, 0.5, 1]],
    X: [[-0.5, -1, 0.5, 1], [-0.5, 1, 0.5, -1]],
  };

  function romanNumeral(face, text, x, y) {
    const spacing = 0.061;
    for (let i = 0; i < text.length; i++) {
      const cx = x + (i - (text.length - 1) / 2) * spacing;
      for (const [x1, y1, x2, y2] of romanGlyphs[text[i]]) {
        stroke(
          face, text, 'ink',
          cx + x1 * 0.049, y + y1 * 0.061,
          cx + x2 * 0.049, y + y2 * 0.061,
          0.414, 0.016, 0.012,
        );
      }
    }
  }

  function hand(face, name, turns, length, tail, width, z) {
    const angle = turns * Math.PI * 2;
    const dx = Math.sin(angle);
    const dy = Math.cos(angle);
    stroke(
      face, name, 'ink', -dx * tail, -dy * tail, dx * length, dy * length,
      z, width, 0.022,
    );
  }

  for (const side of [-1, 1]) {
    const face = new THREE.Group();
    face.name = side < 0 ? 'Uhrseite West' : 'Uhrseite Ost';
    face.position.set(side * 0.67, 5.56, 0);
    face.rotation.y = side * Math.PI / 2;
    group.add(face);

    disc(face, 'Uhrgehäuse', 'endgrain', 1.04, 0.32, 0, 0, 0.15);
    disc(face, 'Messingfassung', 'brass', 0.975, 0.12, 0, 0, 0.33);
    disc(face, 'Zifferblatt', 'dial', 0.914, 0.034, 0, 0, 0.389);

    for (let i = 0; i < 60; i++) {
      const angle = i * Math.PI / 30;
      const dx = Math.sin(angle);
      const dy = Math.cos(angle);
      const major = i % 5 === 0;
      const inner = major ? 0.778 : 0.849;
      const outer = 0.879;
      stroke(
        face, major ? 'Stundenstrich' : 'Minutenstrich', 'ink',
        dx * inner, dy * inner, dx * outer, dy * outer,
        0.414, major ? 0.027 : 0.011, 0.012,
      );
    }

    romanNumeral(face, 'XII', 0, 0.672);
    romanNumeral(face, 'III', 0.662, 0);
    romanNumeral(face, 'VI', 0, -0.672);
    romanNumeral(face, 'IX', -0.662, 0);

    // Neutrale, feste Landmarkenanzeige: auf beiden Seiten 10:10.
    hand(face, 'Stundenzeiger', (10 + 10 / 60) / 12, 0.47, 0.105, 0.074, 0.439);
    hand(face, 'Minutenzeiger', 10 / 60, 0.745, 0.135, 0.039, 0.469);
    disc(face, 'Zeigerkappe', 'brass', 0.078, 0.032, 0, 0, 0.493, 24);

    for (const z of [-1, 1]) {
      for (const [offset, y] of [[2.85, 5.72], [4.70, 5.24], [6.35, 4.26]]) {
        disc(face, 'Verbindungsbolzen', 'iron', 0.048, 0.024, z * offset, y - 5.56, 0.01, 12);
      }
    }
  }

  return group;
}
window.SCHNEEKEEHRE_ASSETS.dorfuhrbogen = createSchneekehreDorfuhrbogen;
})();

// ---- ziellaterne.js (createSchneekehreZiellaterne) ----
(function () {
'use strict';
const THREE = window.THREE;
function createSchneekehreZiellaterne(variant = 'a') {
  // a: West, Kobaltblau mit Doppelwinkel. b: Ost, Korallorange mit Raute.
  const east = variant === 'b';
  const team = east ? 'ost' : 'west';
  const color = east ? '#E85B38' : '#2457C5';

  const lantern = new THREE.Group();
  lantern.name = `Schneekehre-Ziellaterne-${team}`;
  lantern.position.set(east ? 32 : -32, 0, east ? 5 : -5);
  lantern.userData.team = team;
  lantern.userData.symbol = east ? 'raute' : 'doppelwinkel';

  const stone = new THREE.MeshStandardMaterial({
    color: '#78848E',
    roughness: 0.94,
  });
  const iron = new THREE.MeshStandardMaterial({
    color: '#24303A',
    roughness: 0.58,
    metalness: 0.42,
  });
  const trim = new THREE.MeshStandardMaterial({
    color,
    roughness: 0.62,
  });
  const snow = new THREE.MeshStandardMaterial({
    color: '#F0F6FB',
    roughness: 0.95,
  });
  const glass = new THREE.MeshStandardMaterial({
    color,
    emissive: color,
    emissiveIntensity: 0.45,
    roughness: 0.38,
  });
  const emblem = new THREE.MeshBasicMaterial({
    color: '#FFFFFF',
    toneMapped: false,
  });

  function addMesh(geometry, material, x, y, z, castsShadow = true) {
    const mesh = new THREE.Mesh(geometry, material);
    mesh.position.set(x, y, z);
    mesh.castShadow = castsShadow;
    mesh.receiveShadow = castsShadow;
    lantern.add(mesh);
    return mesh;
  }

  function box(width, height, depth, y, material, x = 0, z = 0) {
    return addMesh(new THREE.BoxGeometry(width, height, depth), material, x, y, z);
  }

  function squareFrustum(topWidth, bottomWidth, height, y, material) {
    const geometry = new THREE.CylinderGeometry(
      topWidth * Math.SQRT1_2,
      bottomWidth * Math.SQRT1_2,
      height,
      4,
    );
    geometry.rotateY(Math.PI / 4);
    return addMesh(geometry, material, 0, y, 0);
  }

  function collar(radius, height, y, material) {
    return addMesh(
      new THREE.CylinderGeometry(radius, radius, height, 16),
      material,
      0, y, 0,
    );
  }

  // Der Sockel steht auf Straßenhöhe; die Schneekappe und Spitze bleiben
  // innerhalb des Instanzmaßes von 0,8 × 4,5 × 0,8 m.
  box(0.8, 0.16, 0.8, 0.08, stone);
  squareFrustum(0.58, 0.8, 0.14, 0.23, stone);
  squareFrustum(0.32, 0.42, 0.2, 0.4, iron);

  addMesh(
    new THREE.CylinderGeometry(0.105, 0.14, 2.83, 16),
    iron,
    0, 1.875, 0,
  );
  collar(0.165, 0.09, 0.54, iron);
  collar(0.147, 0.18, 0.69, trim);
  collar(0.135, 0.1, 3.03, trim);

  squareFrustum(0.56, 0.27, 0.2, 3.25, iron);
  box(0.64, 0.08, 0.64, 3.38, iron);
  box(0.56, 0.62, 0.56, 3.73, glass);
  for (const x of [-0.28, 0.28]) {
    for (const z of [-0.28, 0.28]) {
      box(0.055, 0.62, 0.055, 3.73, iron, x, z);
    }
  }
  box(0.64, 0.08, 0.64, 4.08, iron);
  squareFrustum(0.62, 0.62, 0.025, 4.123, trim);
  squareFrustum(0.23, 0.76, 0.24, 4.24, iron);
  squareFrustum(0.13, 0.25, 0.045, 4.376, snow);
  addMesh(new THREE.SphereGeometry(0.055, 16, 12), trim, 0, 4.445, 0);

  function polygon(points, offsetX = 0) {
    const shape = new THREE.Shape();
    shape.moveTo(points[0][0] + offsetX, points[0][1]);
    for (const [x, y] of points.slice(1)) {
      shape.lineTo(x + offsetX, y);
    }
    shape.closePath();
    return shape;
  }

  const chevron = [
    [0.045, 0.16],
    [0.11, 0.16],
    [-0.015, 0],
    [0.11, -0.16],
    [0.045, -0.16],
    [-0.09, 0],
  ];
  const symbolShapes = east
    ? [polygon([[0, 0.18], [0.16, 0], [0, -0.18], [-0.16, 0]])]
    : [polygon(chevron, -0.105), polygon(chevron, 0.105)];
  const symbolGeometry = new THREE.ShapeGeometry(symbolShapes);

  // Das Symbol ist von der Bahn und aus beiden Seitengassen lesbar.
  const faceOffset = 0.282;
  for (let face = 0; face < 4; face += 1) {
    const angle = face * Math.PI / 2;
    const sign = addMesh(
      symbolGeometry,
      emblem,
      Math.sin(angle) * faceOffset,
      3.73,
      Math.cos(angle) * faceOffset,
      false,
    );
    sign.rotation.y = angle;
  }

  return lantern;
}
window.SCHNEEKEEHRE_ASSETS.ziellaterne = createSchneekehreZiellaterne;
})();

// ---- tanne.js (createSchneekehreTanne) ----
(function () {
'use strict';
const THREE = window.THREE;
// Deko: verschneite Dorftanne (drei gestaffelte Kronen-Etagen), 5–7 m hoch.
// Kollision: nur der Stamm (Builder setzt ein kleines Solid am Fuß).
// Variante a = 6,4 m schlank, b = 5,2 m breiter.
function createSchneekehreTanne(variant = 'a') {
  const m = new THREE.Group();
  m.name = 'Schneekehre-Tanne';

  const tall = variant !== 'b';
  const H = tall ? 6.4 : 5.2;
  const R = tall ? 1.5 : 1.8;

  const bark = new THREE.MeshStandardMaterial({ color: 0x4a3826, roughness: 0.95 });
  bark.name = 'Tanne_Rinde';
  const needles = new THREE.MeshStandardMaterial({ color: 0x2f4a3a, roughness: 0.9 });
  needles.name = 'Tanne_Nadeln';
  const snow = new THREE.MeshStandardMaterial({ color: 0xeef3f8, roughness: 0.6 });
  snow.name = 'Tanne_Schnee';

  function mesh(name, geometry, surface, parent, x, y, z) {
    const part = new THREE.Mesh(geometry, surface);
    part.name = name;
    part.position.set(x, y, z);
    part.castShadow = true;
    part.receiveShadow = true;
    (parent || m).add(part);
    return part;
  }

  // Stamm.
  mesh('Stamm', new THREE.CylinderGeometry(0.14, 0.22, H * 0.45, 8), bark, null, 0, H * 0.225, 0);

  // Drei Kronen-Etagen als Kegelstümpfe, dazuliegende Schneekappen.
  const tiers = [
    { y: H * 0.34, r: R, h: H * 0.42 },
    { y: H * 0.58, r: R * 0.72, h: H * 0.34 },
    { y: H * 0.80, r: R * 0.44, h: H * 0.28 },
  ];
  for (let i = 0; i < tiers.length; i++) {
    const t = tiers[i];
    mesh('Krone', new THREE.ConeGeometry(t.r, t.h, 9), needles, null, 0, t.y + t.h / 2, 0);
    mesh('Schneehaube', new THREE.ConeGeometry(t.r * 0.55, t.h * 0.3, 9), snow, null, 0, t.y + t.h - t.h * 0.1, 0);
  }
  // Spitze.
  mesh('Gipfel', new THREE.ConeGeometry(R * 0.2, H * 0.16, 8), needles, null, 0, H * 0.94 + H * 0.08, 0);
  // Schneering unterm Stammfuß.
  mesh('Schneefuss', new THREE.CylinderGeometry(0.55, 0.7, 0.12, 10), snow, null, 0, 0.06, 0);

  return m;
}
window.SCHNEEKEEHRE_ASSETS.tanne = createSchneekehreTanne;
})();

// ---- schneemann.js (createSchneekehreSnowman) ----
(function () {
'use strict';
const THREE = window.THREE;
// Deko: klassischer Dorf-Schneemann (drei Kugeln, Karottennase, Kohleaugen,
// Besen und Topf), 1,65 m hoch. Rostfreies niedriges Solid im Builder.
// Variante a = mit Topf, b = mit Schal (Stoffring).
function createSchneekehreSnowman(variant = 'a') {
  const m = new THREE.Group();
  m.name = 'Schneekehre-Schneemann';

  const snow = new THREE.MeshStandardMaterial({ color: 0xf2f6fa, roughness: 0.55 });
  snow.name = 'Schneemann_Schnee';
  const coal = new THREE.MeshStandardMaterial({ color: 0x2a2a2e, roughness: 0.4 });
  coal.name = 'Schneemann_Kohle';
  const carrot = new THREE.MeshStandardMaterial({ color: 0xd8842f, roughness: 0.7 });
  carrot.name = 'Schneemann_Nase';
  const wood = new THREE.MeshStandardMaterial({ color: 0x6e5335, roughness: 0.9 });
  wood.name = 'Schneemann_Holz';
  const cloth = new THREE.MeshStandardMaterial({ color: 0x8c3b3b, roughness: 0.95 });
  cloth.name = 'Schneemann_Schal';

  function mesh(name, geometry, surface, parent, x, y, z) {
    const part = new THREE.Mesh(geometry, surface);
    part.name = name;
    part.position.set(x, y, z);
    part.castShadow = true;
    part.receiveShadow = true;
    (parent || m).add(part);
    return part;
  }

  // Drei Kugeln.
  mesh('Fusskugel', new THREE.SphereGeometry(0.52, 14, 12), snow, null, 0, 0.5, 0);
  mesh('Bauchkugel', new THREE.SphereGeometry(0.38, 14, 12), snow, null, 0, 1.18, 0);
  mesh('Kopf', new THREE.SphereGeometry(0.27, 14, 12), snow, null, 0, 1.72, 0);
  // Knöpfe.
  mesh('Knopf', new THREE.SphereGeometry(0.045, 8, 6), coal, null, 0, 1.3, 0.36);
  mesh('Knopf', new THREE.SphereGeometry(0.045, 8, 6), coal, null, 0, 1.12, 0.37);
  // Augen.
  mesh('Auge', new THREE.SphereGeometry(0.035, 8, 6), coal, null, -0.09, 1.79, 0.24);
  mesh('Auge', new THREE.SphereGeometry(0.035, 8, 6), coal, null, 0.09, 1.79, 0.24);
  // Karottennase.
  mesh('Nase', new THREE.ConeGeometry(0.045, 0.22, 8), carrot, null, 0, 1.7, 0.36).rotation.x = Math.PI / 2;
  // Arme (Äste).
  mesh('Arm links', new THREE.CylinderGeometry(0.03, 0.02, 0.7, 6), wood, null, -0.55, 1.28, 0).rotation.z = 1.1;
  mesh('Arm rechts', new THREE.CylinderGeometry(0.03, 0.02, 0.7, 6), wood, null, 0.55, 1.28, 0).rotation.z = -1.1;

  if (variant === 'b') {
    // Schal um den Hals.
    mesh('Schal', new THREE.TorusGeometry(0.24, 0.06, 8, 14), cloth, null, 0, 1.5, 0).rotation.x = Math.PI / 2;
    mesh('Schalende', new THREE.BoxGeometry(0.12, 0.4, 0.05), cloth, null, 0.2, 1.3, 0.2);
  } else {
    // Alter Topf als Hut.
    mesh('Hutrand', new THREE.CylinderGeometry(0.24, 0.24, 0.05, 12), coal, null, 0, 1.95, 0);
    mesh('Hutkessel', new THREE.CylinderGeometry(0.16, 0.18, 0.18, 12), coal, null, 0, 2.04, 0);
  }
  // Besen an der Seite.
  mesh('Besenstiel', new THREE.CylinderGeometry(0.025, 0.025, 1.1, 6), wood, null, 0.48, 0.85, 0.22);
  mesh('Besenkopf', new THREE.CylinderGeometry(0.09, 0.13, 0.28, 8), wood, null, 0.48, 0.24, 0.22);

  return m;
}
window.SCHNEEKEEHRE_ASSETS.schneemann = createSchneekehreSnowman;
})();

// ---- holzstapel.js (createSchneekehreWoodpile) ----
(function () {
'use strict';
const THREE = window.THREE;
// Deko: aufgeschichteter Brennholz-Stapel (drei Lagen Rundhölzer, oben
// Schneedecke), 1,9 m breit, 0,95 m hoch. Rostfreies lowCover-Solid im
// Builder (Deckung dahinter). Variante a = drei Lagen, b = zwei Lagen +
// Schneekante.
function createSchneekehreWoodpile(variant = 'a') {
  const m = new THREE.Group();
  m.name = 'Schneekehre-Holzstapel';

  const log = new THREE.MeshStandardMaterial({ color: 0x7a5c3d, roughness: 0.9 });
  log.name = 'Holzstapel_Rundholz';
  const cut = new THREE.MeshStandardMaterial({ color: 0xc9b48d, roughness: 0.8 });
  cut.name = 'Holzstapel_Schnittflaeche';
  const snow = new THREE.MeshStandardMaterial({ color: 0xeef3f8, roughness: 0.6 });
  snow.name = 'Holzstapel_Schnee';

  function mesh(name, geometry, surface, parent, x, y, z) {
    const part = new THREE.Mesh(geometry, surface);
    part.name = name;
    part.position.set(x, y, z);
    part.castShadow = true;
    part.receiveShadow = true;
    (parent || m).add(part);
    return part;
  }

  const LOG_R = 0.11;
  const rows = variant === 'b' ? 2 : 3;
  for (let row = 0; row < rows; row++) {
    const n = 5 - row;
    const y = 0.12 + row * (LOG_R * 2 - 0.02);
    for (let i = 0; i < n; i++) {
      const x = (i - (n - 1) / 2) * (LOG_R * 2 + 0.015);
      mesh('Scheit', new THREE.CylinderGeometry(LOG_R, LOG_R, 1.7, 8), log, null, x, y, 0).rotation.z = Math.PI / 2;
      // Stirnseite als heller Deckel.
      mesh('Scheitdeckel', new THREE.CylinderGeometry(LOG_R * 0.99, LOG_R * 0.99, 0.02, 8), cut, null, x, y, 0.86).rotation.z = Math.PI / 2;
    }
  }
  // Schneedecke oben (leichte Wölbung angedeutet).
  mesh('Stapelschnee', new THREE.BoxGeometry(1.55, 0.09, 0.3), snow, null, 0, 0.14 + rows * (LOG_R * 2 - 0.02), 0);
  // Zwei Stützpfosten hinten.
  mesh('Stuetzpfosten', new THREE.BoxGeometry(0.08, 0.7, 0.08), log, null, -0.8, 0.35, -0.2);
  mesh('Stuetzpfosten', new THREE.BoxGeometry(0.08, 0.7, 0.08), log, null, 0.8, 0.35, -0.2);

  return m;
}
window.SCHNEEKEEHRE_ASSETS.holzstapel = createSchneekehreWoodpile;
})();

// ---- dorfbrunnen.js (createSchneekehreWell) ----
(function () {
'use strict';
const THREE = window.THREE;
// Deko: verschneiter Dorfbrunnen – steinernes Trogbecken, zwei Pfosten mit
// Satteldach, hängender Eimer. 1,6 m hoch, 2,0 × 2,0 m. Rostfreies
// lowCover-Solid im Builder (hx/hz 1,1, top 0,95). Variante a = Holzschindeln,
// b = Bretterdach.
function createSchneekehreWell(variant = 'a') {
  const m = new THREE.Group();
  m.name = 'Schneekehre-Dorfbrunnen';

  const stone = new THREE.MeshStandardMaterial({ color: 0x8b8e94, roughness: 0.9 });
  stone.name = 'Brunnen_Stein';
  const water = new THREE.MeshStandardMaterial({ color: 0x3f6f8a, roughness: 0.15, metalness: 0.1 });
  water.name = 'Brunnen_Wasser';
  const wood = new THREE.MeshStandardMaterial({ color: 0x6e5335, roughness: 0.9 });
  wood.name = 'Brunnen_Holz';
  const roof = new THREE.MeshStandardMaterial({ color: variant === 'b' ? 0x5b4632 : 0x7d5f3d, roughness: 0.85 });
  roof.name = 'Brunnen_Dach';
  const snow = new THREE.MeshStandardMaterial({ color: 0xeef3f8, roughness: 0.6 });
  snow.name = 'Brunnen_Schnee';
  const iron = new THREE.MeshStandardMaterial({ color: 0x3d3f43, roughness: 0.5, metalness: 0.7 });
  iron.name = 'Brunnen_Eisen';

  function mesh(name, geometry, surface, parent, x, y, z) {
    const part = new THREE.Mesh(geometry, surface);
    part.name = name;
    part.position.set(x, y, z);
    part.castShadow = true;
    part.receiveShadow = true;
    (parent || m).add(part);
    return part;
  }

  // Trogbecken: acht Steinquader im Kreis.
  const SEG = 8;
  for (let i = 0; i < SEG; i++) {
    const a = (i + 0.5) * (Math.PI * 2 / SEG);
    const ring = mesh('Trogstein', new THREE.BoxGeometry(0.52, 0.75, 0.36), stone, null, Math.cos(a) * 0.85, 0.375, Math.sin(a) * 0.85);
    ring.rotation.y = -a;
  }
  // Schneerand auf der Trogmauer.
  mesh('Trogdecke', new THREE.TorusGeometry(0.86, 0.06, 8, 16), snow, null, 0, 0.78, 0).rotation.x = Math.PI / 2;
  // Wasserfläche (leicht versenkt).
  mesh('Brunnenwasser', new THREE.CylinderGeometry(0.72, 0.72, 0.05, 16), water, null, 0, 0.62, 0);

  // Zwei Dachpfosten.
  mesh('Dachpfosten', new THREE.BoxGeometry(0.12, 1.35, 0.12), wood, null, -0.8, 0.68, 0);
  mesh('Dachpfosten', new THREE.BoxGeometry(0.12, 1.35, 0.12), wood, null, 0.8, 0.68, 0);
  // Querträger + Windenrolle.
  mesh('Quertraeger', new THREE.BoxGeometry(1.8, 0.08, 0.1), wood, null, 0, 1.38, 0);
  mesh('Rolle', new THREE.CylinderGeometry(0.07, 0.07, 1.0, 10), wood, null, 0, 1.46, 0).rotation.z = Math.PI / 2;
  // Hängender Eimer an Seil.
  mesh('Seil', new THREE.CylinderGeometry(0.012, 0.012, 0.35, 6), iron, null, 0, 1.24, 0);
  mesh('Eimer', new THREE.CylinderGeometry(0.11, 0.08, 0.16, 10), iron, null, 0, 1.02, 0);
  // Satteldach (zwei geneigte Flächen) + Schneekappe.
  mesh('Dachflaeche', new THREE.BoxGeometry(2.3, 0.06, 0.85), roof, null, 0, 1.62, -0.36).rotation.x = 0.42;
  mesh('Dachflaeche', new THREE.BoxGeometry(2.3, 0.06, 0.85), roof, null, 0, 1.62, 0.36).rotation.x = -0.42;
  mesh('Dachfirst', new THREE.BoxGeometry(2.3, 0.07, 0.12), roof, null, 0, 1.79, 0);
  mesh('Dachschnee', new THREE.BoxGeometry(2.3, 0.06, 0.3), snow, null, 0, 1.85, 0);

  return m;
}
window.SCHNEEKEEHRE_ASSETS.dorfbrunnen = createSchneekehreWell;
})();

// ---- wegelaterne.js (createSchneekehreStreetLantern) ----
(function () {
'use strict';
const THREE = window.THREE;
// Deko: schlanke Wegelaterne am Straßenrand, 2,3 m hoch (Pfosten 0,09 × 0,09,
// kollisionsfrei – Spieler laufen nicht fest). Warme Glasscheiben mit
// Emissive (0xffd9a3) statt neuem PointLight: Lichtkontrast über Material.
// Variante a = schwarz schmiedeeisen, b = dunkelgrün gestrichen.
function createSchneekehreStreetLantern(variant = 'a') {
  const m = new THREE.Group();
  m.name = 'Schneekehre-Wegelaterne';

  const metal = new THREE.MeshStandardMaterial({ color: variant === 'b' ? 0x2e4234 : 0x2b2e33, roughness: 0.6, metalness: 0.6 });
  metal.name = 'Wegelaterne_Eisen';
  const glass = new THREE.MeshStandardMaterial({ color: 0xffd9a3, roughness: 0.4, emissive: 0xffd9a3, emissiveIntensity: 0.9, transparent: true, opacity: 0.95 });
  glass.name = 'Wegelaterne_Glas';
  const snow = new THREE.MeshStandardMaterial({ color: 0xeef3f8, roughness: 0.6 });
  snow.name = 'Wegelaterne_Schnee';

  function mesh(name, geometry, surface, parent, x, y, z) {
    const part = new THREE.Mesh(geometry, surface);
    part.name = name;
    part.position.set(x, y, z);
    part.castShadow = true;
    part.receiveShadow = true;
    (parent || m).add(part);
    return part;
  }

  // Fuß + Pfosten.
  mesh('Laternefuss', new THREE.CylinderGeometry(0.14, 0.18, 0.08, 10), metal, null, 0, 0.04, 0);
  mesh('Pfosten', new THREE.BoxGeometry(0.09, 1.85, 0.09), metal, null, 0, 0.98, 0);
  // Querarm mit Schlaufe als Zierat.
  mesh('Zierarm', new THREE.BoxGeometry(0.06, 0.06, 0.22), metal, null, 0, 1.5, 0);
  // Leuchtkopf: Rahmen + vier Glasscheiben.
  mesh('Kopfdeckel', new THREE.BoxGeometry(0.24, 0.05, 0.24), metal, null, 0, 2.2, 0);
  mesh('Kopfbasis', new THREE.BoxGeometry(0.22, 0.05, 0.22), metal, null, 0, 1.92, 0);
  for (const [dx, dz, ry] of [[0, 0.085, 0], [0, -0.085, 0], [0.085, 0, Math.PI / 2], [-0.085, 0, Math.PI / 2]]) {
    mesh('Leuchtscheibe', new THREE.BoxGeometry(0.14, 0.2, 0.012), glass, null, dx, 2.06, dz).rotation.y = ry;
  }
  // Spitze + Schneekappe.
  mesh('Kopfspitze', new THREE.ConeGeometry(0.06, 0.15, 8), metal, null, 0, 2.29, 0);
  mesh('Kopfschnee', new THREE.BoxGeometry(0.24, 0.04, 0.24), snow, null, 0, 2.24, 0);

  return m;
}
window.SCHNEEKEEHRE_ASSETS.wegelaterne = createSchneekehreStreetLantern;
})();

// ---- rodelschlitten.js (createSchneekehreSledRack) ----
(function () {
'use strict';
const THREE = window.THREE;
// Deko: aufgeschichtete Rodelschlitten (Parkerie neben der Bahn), drei
// schräg aneinander gelehnte Rodeln mit Kufen und Sitzfläche. Ca. 1,1 m
// hoch, 1,3 m breit. Komplett kollisionsfrei (nur Deko am Wegesrand).
// Variante a = drei Rodeln, b = zwei Rodeln + Snowboard.
function createSchneekehreSledRack(variant = 'a') {
  const m = new THREE.Group();
  m.name = 'Schneekehre-Rodelschlitten';

  const runner = new THREE.MeshStandardMaterial({ color: 0x8a6a3f, roughness: 0.7 });
  runner.name = 'Rodel_Kufen';
  const slat = new THREE.MeshStandardMaterial({ color: 0xb5884e, roughness: 0.75 });
  slat.name = 'Rodel_Latten';
  const paint = new THREE.MeshStandardMaterial({ color: 0x9c4a3a, roughness: 0.6 });
  paint.name = 'Rodel_Lack';
  const board = new THREE.MeshStandardMaterial({ color: 0x556b7a, roughness: 0.5 });
  board.name = 'Snowboard_Belag';

  function mesh(name, geometry, surface, parent, x, y, z) {
    const part = new THREE.Mesh(geometry, surface);
    part.name = name;
    part.position.set(x, y, z);
    part.castShadow = true;
    part.receiveShadow = true;
    (parent || m).add(part);
    return part;
  }

  // Eine einzelne Rodel (Ursprung am unteren Kufenende) bauen und als
  // Untergruppe mehrfach anlehnen.
  function rodel() {
    const g = new THREE.Group();
    g.name = 'Rodel';
    // Zwei Kufen (leicht gebogen angedeutet: Boden + Steigung).
    mesh('Kufe', new THREE.BoxGeometry(0.05, 0.06, 1.05), runner, g, -0.18, 0.05, 0);
    mesh('Kufe', new THREE.BoxGeometry(0.05, 0.06, 1.05), runner, g, 0.18, 0.05, 0);
    mesh('Kufenspitze', new THREE.BoxGeometry(0.05, 0.05, 0.18), runner, g, -0.18, 0.1, -0.58).rotation.x = -0.6;
    mesh('Kufenspitze', new THREE.BoxGeometry(0.05, 0.05, 0.18), runner, g, 0.18, 0.1, -0.58).rotation.x = -0.6;
    // Sitzfläche aus Latten.
    mesh('Sitzlatte', new THREE.BoxGeometry(0.09, 0.03, 0.85), slat, g, -0.12, 0.12, 0.03);
    mesh('Sitzlatte', new THREE.BoxGeometry(0.09, 0.03, 0.85), slat, g, 0, 0.12, 0.03);
    mesh('Sitzlatte', new THREE.BoxGeometry(0.09, 0.03, 0.85), slat, g, 0.12, 0.12, 0.03);
    // Sitzkante.
    mesh('Lehne', new THREE.BoxGeometry(0.42, 0.2, 0.04), paint, g, 0, 0.22, 0.45);
    return g;
  }

  // Drei Rodeln schräg aneinandergeneigt (Lehnwinkel ~20°).
  const count = variant === 'b' ? 2 : 3;
  for (let i = 0; i < count; i++) {
    const r = rodel();
    r.position.set((i - (count - 1) / 2) * 0.44, 0, 0);
    r.rotation.x = -0.35 - i * 0.03;
    m.add(r);
  }
  if (variant === 'b') {
    // Snowboard schräg daneben.
    mesh('Snowboard', new THREE.BoxGeometry(0.24, 1.35, 0.04), board, null, 0.75, 0.68, 0.05);
    m.children[m.children.length - 1].rotation.x = -0.42;
  }

  return m;
}
window.SCHNEEKEEHRE_ASSETS.rodelschlitten = createSchneekehreSledRack;
})();

window.SCHNEEKEEHRE_READY = true;
try { window.dispatchEvent(new Event('schneekehre-assets-ready')); } catch (_) {}
})(window);
