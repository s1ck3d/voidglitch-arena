// AUTO-GENERIERT von Umgebung/assets/build-assets.mjs – nicht von Hand ändern.
// Klassisches Skript (kein ES-Modul): läuft unter http:// und file:///.
// Quelle: Models/js/ruecklauf/*.js (dort bleibt die Modul-Fassung bestehen).
(function (window) {
'use strict';
if (!window.THREE) { console.error('[Assets] THREE fehlt – three.min.js muss vorher geladen sein.'); return; }
window.RUECKLAUF_ASSETS = {};
// ---- hallenboden.js (createRuecklaufHallenboden) ----
(function () {
'use strict';
const THREE = window.THREE;
const BREITE = 108;
const HOEHE = 1;
const TIEFE = 84;
const FELDMASS = 3;
const TEXTURGROESSE = 256;

const FARBEN = {
  a: { oberseite: [146, 149, 148], seiten: 0x747875 },
  b: { oberseite: [136, 144, 151], seiten: 0x68737c },
  c: { oberseite: [157, 151, 139], seiten: 0x7c7466 },
};

function createBetontextur(farbe) {
  const groesse = TEXTURGROESSE;
  const pixel = new Uint8Array(groesse * groesse * 4);
  let zustand = 0x16b0de01;

  function zufall() {
    zustand ^= zustand << 13;
    zustand ^= zustand >>> 17;
    zustand ^= zustand << 5;
    return (zustand >>> 0) / 0x100000000;
  }

  for (let z = 0; z < groesse; z++) {
    for (let x = 0; x < groesse; x++) {
      const i = (z * groesse + x) * 4;
      const koernung = (zufall() - 0.5) * 8;
      const einschluss = zufall();
      const zuschlag = einschluss < 0.025 ? -15 : einschluss > 0.985 ? 12 : 0;
      const fuge = x === 0 || z === 0;
      const helligkeit = fuge ? -24 + koernung : koernung + zuschlag;

      for (let kanal = 0; kanal < 3; kanal++) {
        pixel[i + kanal] = Math.max(
          0,
          Math.min(255, Math.round(farbe[kanal] + helligkeit)),
        );
      }
      pixel[i + 3] = 255;
    }
  }

  const textur = new THREE.DataTexture(pixel, groesse, groesse, THREE.RGBAFormat);
  textur.name = 'Rücklauf – Beton mit bündigen Feldfugen';
  textur.colorSpace = THREE.SRGBColorSpace;
  textur.wrapS = THREE.RepeatWrapping;
  textur.wrapT = THREE.RepeatWrapping;
  textur.repeat.set(BREITE / FELDMASS, TIEFE / FELDMASS);
  textur.magFilter = THREE.LinearFilter;
  textur.minFilter = THREE.LinearMipmapLinearFilter;
  textur.generateMipmaps = true;
  textur.needsUpdate = true;
  return textur;
}

function createRuecklaufHallenboden(variant = 'a') {
  const farben = Object.hasOwn(FARBEN, variant) ? FARBEN[variant] : FARBEN.a;

  const oberseite = new THREE.MeshStandardMaterial({
    name: 'Rücklauf – Lauffläche',
    map: createBetontextur(farben.oberseite),
    roughness: 0.88,
    metalness: 0,
    // Nur den Tiefenwert verschieben: Markierungen können exakt auf Y = 0 liegen.
    polygonOffset: true,
    polygonOffsetFactor: 1,
    polygonOffsetUnits: 1,
  });

  const betonflanken = new THREE.MeshStandardMaterial({
    name: 'Rücklauf – Fundament',
    color: farben.seiten,
    roughness: 0.95,
    metalness: 0,
  });

  const geometrie = new THREE.BoxGeometry(BREITE, HOEHE, TIEFE);
  geometrie.translate(0, -HOEHE / 2, 0);

  // Reihenfolge der BoxGeometry-Flächen: +X, -X, +Y, -Y, +Z, -Z.
  const boden = new THREE.Mesh(geometrie, [
    betonflanken,
    betonflanken,
    oberseite,
    betonflanken,
    betonflanken,
    betonflanken,
  ]);
  boden.name = 'Rücklauf – Hallenboden';
  boden.receiveShadow = true;

  return boden;
}
window.RUECKLAUF_ASSETS.hallenboden = createRuecklaufHallenboden;
})();

// ---- hallenschale.js (createRuecklaufHallenschale) ----
(function () {
'use strict';
const THREE = window.THREE;
function createRuecklaufHallenschale(variant = 'a') {
  const shell = new THREE.Group();
  shell.name = 'RuecklaufHallenschale';

  const halfX = 54;
  const halfZ = 42;
  const height = 12;
  const wallThickness = 0.5;
  const roofThickness = 0.45;
  const innerX = halfX - wallThickness;
  const innerZ = halfZ - wallThickness;
  const ceilingY = height - roofThickness;

  const palette = variant === 'b'
    ? {
        wall: 0x9b9989, base: 0x4e5149, roof: 0x706f62,
        steel: 0x545b53, trim: 0xc7bba0, board: 0x303731,
        ink: 0xf1e8cc, glass: 0xe3e8d4, glow: 0xaebd9c,
      }
    : {
        wall: 0x8d9da3, base: 0x414d55, roof: 0x64747c,
        steel: 0x465760, trim: 0xb9c8c8, board: 0x293940,
        ink: 0xeaf1e8, glass: 0xdceef1, glow: 0xaad0d9,
      };

  const makeMaterial = (name, color, options = {}) => {
    const material = new THREE.MeshStandardMaterial({
      color,
      roughness: 0.78,
      ...options,
    });
    material.name = name;
    return material;
  };

  const wall = makeMaterial('Wandpaneele', palette.wall);
  const base = makeMaterial('Wandsockel', palette.base);
  const roof = makeMaterial('Dachfelder', palette.roof);
  const steel = makeMaterial('Tragwerk', palette.steel, {
    metalness: 0.3,
    roughness: 0.55,
  });
  const trim = makeMaterial('Profilleisten', palette.trim);
  const board = makeMaterial('Leittafeln', palette.board);
  const ink = makeMaterial('Gepäckpiktogramme', palette.ink, {
    emissive: palette.ink,
    emissiveIntensity: 0.16,
  });
  const glazing = makeMaterial('Mattglas der Oberlichter', palette.glass, {
    emissive: palette.glow,
    emissiveIntensity: 0.42,
    roughness: 0.4,
  });
  const diffuser = makeMaterial('Lichtbänder', palette.ink, {
    emissive: palette.glow,
    emissiveIntensity: 0.7,
  });

  const geometry = new THREE.BoxGeometry(1, 1, 1);
  const transform = new THREE.Object3D();
  const batches = new Map();

  function box(material, x, y, z, width, tall, depth, yaw = 0) {
    let matrices = batches.get(material);
    if (!matrices) {
      matrices = [];
      batches.set(material, matrices);
    }

    transform.position.set(x, y, z);
    transform.rotation.y = yaw;
    transform.scale.set(width, tall, depth);
    transform.updateMatrix();
    matrices.push(transform.matrix.clone());
  }

  // Die Längswände schließen die Stirnwände ein. Der separate Hallenboden
  // trifft die Unterkante der Schale bündig auf Y = 0.
  for (const side of [-1, 1]) {
    box(wall, side * (halfX - wallThickness / 2), ceilingY / 2, 0,
      wallThickness, ceilingY, halfZ * 2);
    box(wall, 0, ceilingY / 2, side * (halfZ - wallThickness / 2),
      innerX * 2, ceilingY, wallThickness);

    box(base, side * (innerX - 0.045), 0.6, 0,
      0.09, 1.2, innerZ * 2);
    box(base, 0, 0.6, side * (innerZ - 0.045),
      innerX * 2 - 0.18, 1.2, 0.09);

    for (const y of [1.24, 8.9]) {
      box(trim, side * (innerX - 0.055), y, 0,
        0.11, 0.08, innerZ * 2);
      box(trim, 0, y, side * (innerZ - 0.055),
        innerX * 2 - 0.22, 0.08, 0.11);
    }
  }

  const skylightXs = [-34, -12, 12, 34];
  const skylightZs = [-30, -15, 0, 15, 30];
  const skylightWidth = 4.8;
  const skylightDepth = 8.4;
  const roofY = height - roofThickness / 2;

  function roofField(left, right, north, south, material = roof) {
    box(material, (left + right) / 2, roofY, (north + south) / 2,
      right - left, roofThickness, south - north);
  }

  // Dachfelder und bündiges Mattglas bilden eine geschlossene Dachhaut.
  let left = -halfX;
  for (const x of skylightXs) {
    const paneLeft = x - skylightWidth / 2;
    const paneRight = x + skylightWidth / 2;
    roofField(left, paneLeft, -halfZ, halfZ);

    let north = -halfZ;
    for (const z of skylightZs) {
      const paneNorth = z - skylightDepth / 2;
      const paneSouth = z + skylightDepth / 2;
      roofField(paneLeft, paneRight, north, paneNorth);
      roofField(paneLeft, paneRight, paneNorth, paneSouth, glazing);
      north = paneSouth;

      const frame = 0.18;
      const frameY = ceilingY - 0.055;
      for (const side of [-1, 1]) {
        box(steel, x + side * (skylightWidth / 2 - frame / 2), frameY, z,
          frame, 0.11, skylightDepth);
        box(steel, x, frameY, z + side * (skylightDepth / 2 - frame / 2),
          skylightWidth - frame * 2, 0.11, frame);
      }
      box(steel, x, frameY, z, 0.1, 0.11, skylightDepth - frame * 2);
      for (const dz of [-skylightDepth / 6, skylightDepth / 6]) {
        box(steel, x, frameY, z + dz, skylightWidth - frame * 2, 0.11, 0.1);
      }
    }

    roofField(paneLeft, paneRight, north, halfZ);
    left = paneRight;
  }
  roofField(left, halfX, -halfZ, halfZ);

  // Tragwerk und Lichtbänder bleiben vollständig unter der Dachhaut.
  for (const z of [-37.5, -22.5, -7.5, 7.5, 22.5, 37.5]) {
    box(steel, 0, ceilingY - 0.29, z, innerX * 2, 0.58, 0.42);

    for (const side of [-1, 1]) {
      box(steel, side * (innerX - 0.18), 5.6, z, 0.36, 11.2, 0.62);
    }

    for (const x of [-38, -19, 0, 19, 38]) {
      box(board, x, ceilingY - 0.625, z, 5.4, 0.09, 0.28);
      box(diffuser, x, ceilingY - 0.692, z, 5.15, 0.044, 0.17);
    }
  }

  for (const side of [-1, 1]) {
    for (const x of [-42, -28, -14, 0, 14, 28, 42]) {
      box(steel, x, ceilingY / 2, side * (innerZ - 0.16),
        0.48, ceilingY, 0.32);
    }
  }

  // Leittafeln als Geometrie: Koffersymbol, drei Leitleisten und Feldkennung.
  // Die Ausrichtung zeigt immer in die Halle.
  function baggageSign(x, y, z, yaw, section) {
    const cos = Math.cos(yaw);
    const sin = Math.sin(yaw);

    function plate(material, u, v, offset, width, tall, depth) {
      box(material, x + cos * u + sin * offset, y + v,
        z - sin * u + cos * offset, width, tall, depth, yaw);
    }

    plate(steel, 0, 0, 0.055, 5.8, 1.66, 0.11);
    plate(board, 0, 0, 0.135, 5.58, 1.44, 0.05);

    plate(ink, -1.66, -0.08, 0.175, 1.04, 0.62, 0.03);
    plate(ink, -1.66, 0.39, 0.175, 0.39, 0.075, 0.03);
    for (const dx of [-0.158, 0.158]) {
      plate(ink, -1.66 + dx, 0.31, 0.175, 0.075, 0.16, 0.03);
    }
    for (const dx of [-0.27, 0.27]) {
      plate(board, -1.66 + dx, -0.08, 0.198, 0.07, 0.62, 0.016);
    }

    plate(trim, -0.82, 0, 0.175, 0.035, 0.92, 0.03);
    for (const [v, width] of [[0.25, 2.37], [0.02, 1.91], [-0.21, 1.48]]) {
      plate(ink, -0.52 + width / 2, v, 0.175, width, 0.065, 0.03);
    }

    for (let i = 0; i < 3; i += 1) {
      plate(i === section ? ink : steel, 2.01 + i * 0.21, -0.45, 0.175,
        0.13, 0.13, 0.03);
    }
  }

  for (const side of [-1, 1]) {
    skylightZs.filter((_, i) => i % 2 === 0).forEach((z, section) => {
      baggageSign(side * innerX, 6.8, z, -side * Math.PI / 2, section);
    });
  }
  baggageSign(7, 6.8, -innerZ, 0, 0);
  baggageSign(-7, 6.8, innerZ, Math.PI, 2);

  for (const [material, matrices] of batches) {
    const mesh = new THREE.InstancedMesh(geometry, material, matrices.length);
    mesh.name = material.name;
    matrices.forEach((matrix, index) => mesh.setMatrixAt(index, matrix));
    mesh.instanceMatrix.needsUpdate = true;
    mesh.receiveShadow = material !== diffuser && material !== glazing;
    mesh.castShadow = material === wall || material === roof || material === steel;
    mesh.computeBoundingSphere();
    shell.add(mesh);
  }

  // Optionale Kollisionsdaten in lokalen Metern: nur einseitige Innenflächen,
  // keine Außenflächen und keine begehbare Dachfläche. Der Boden ist separat.
  shell.userData.collisionSurfaces = [
    { min: [-innerX, 0, -innerZ], max: [-innerX, ceilingY, innerZ], normal: [1, 0, 0] },
    { min: [innerX, 0, -innerZ], max: [innerX, ceilingY, innerZ], normal: [-1, 0, 0] },
    { min: [-innerX, 0, -innerZ], max: [innerX, ceilingY, -innerZ], normal: [0, 0, 1] },
    { min: [-innerX, 0, innerZ], max: [innerX, ceilingY, innerZ], normal: [0, 0, -1] },
    { min: [-innerX, ceilingY, -innerZ], max: [innerX, ceilingY, innerZ], normal: [0, -1, 0] },
  ];

  return shell;
}
window.RUECKLAUF_ASSETS.hallenschale = createRuecklaufHallenschale;
})();

// ---- starbucht.js (createRuecklaufStartbucht) ----
(function () {
'use strict';
const THREE = window.THREE;
const TEAMS = {
  west: { name: 'Saphir', color: '#3562FF', symbol: 'diamond', inward: 1 },
  east: { name: 'Safran', color: '#FFBD38', symbol: 'triangle', inward: -1 },
};

const SPAWN_Z = [-12, -7, -2, 2, 7, 12];
const EXITS = [
  { name: 'Nord', x: 5.8, zMin: -11, zMax: -7 },
  { name: 'Süd', x: 4.8, zMin: 6, zMax: 10 },
];

function createSymbolGeometry(symbol) {
  const shape = new THREE.Shape();

  if (symbol === 'diamond') {
    shape.moveTo(0, 0.5);
    shape.lineTo(-0.5, 0);
    shape.lineTo(0, -0.5);
    shape.lineTo(0.5, 0);
  } else if (symbol === 'triangle') {
    shape.moveTo(0, 0.5);
    shape.lineTo(-0.5, -0.4);
    shape.lineTo(0.5, -0.4);
  } else {
    throw new RangeError('Das Teamsymbol muss "diamond" oder "triangle" sein.');
  }

  shape.closePath();
  return new THREE.ShapeGeometry(shape);
}

/**
 * Baustein 03: Startbucht, 12 × 3,5 × 32 m. Lokaler Ursprung auf Hallenboden.
 * 'a' = West/Saphir, 'b' = Ost/Safran. Alternativ:
 * createRuecklaufStartbucht({ side: 'east', color: '#FFBD38', symbol: 'triangle' })
 *
 * Zur Hallenmontage: group.position.fromArray(group.userData.hallPosition).
 * Spawnpunkte, Ausgänge und Kollisionsboxen sind in lokalen Koordinaten angegeben.
 * Die Spawn-Drehung setzt voraus, dass die Vorwärtsachse der Spielfigur −Z ist.
 */
function createRuecklaufStartbucht(variant = 'a') {
  let options;
  if (variant === 'a' || variant === 'b') {
    options = { side: variant === 'a' ? 'west' : 'east' };
  } else if (variant && typeof variant === 'object') {
    options = variant;
  } else {
    throw new TypeError('Erwartet wird "a", "b" oder ein Optionsobjekt.');
  }

  const side = options.side ?? 'west';
  if (side !== 'west' && side !== 'east') {
    throw new RangeError('Die Teamseite muss "west" oder "east" sein.');
  }

  const team = TEAMS[side];
  const color = new THREE.Color(options.color ?? team.color);
  const symbol = options.symbol ?? team.symbol;
  const symbolGeometry = createSymbolGeometry(symbol);
  const { inward } = team;
  const yaw = -inward * Math.PI / 2;
  const x = (westX) => westX * inward;

  const group = new THREE.Group();
  group.name = `Rücklauf – Startbucht ${team.name}`;
  group.userData = {
    side,
    color: `#${color.getHexString()}`,
    symbol,
    dimensions: [12, 3.5, 32],
    hallPosition: [x(-48), 0, 0],
    spawnPoints: [],
    exits: [],
    colliders: [],
  };

  const wallMaterial = new THREE.MeshStandardMaterial({
    color: '#34404B', roughness: 0.84, metalness: 0.14,
  });
  const frameMaterial = new THREE.MeshStandardMaterial({
    color: '#1F2932', roughness: 0.72, metalness: 0.25,
  });
  const teamMaterial = new THREE.MeshBasicMaterial({ color, toneMapped: false });
  const ringMaterial = new THREE.MeshBasicMaterial({
    color: '#E2E8ED', toneMapped: false,
  });

  function addBox(name, xMin, xMax, yMin, yMax, zMin, zMax, material, solid = true) {
    const size = [xMax - xMin, yMax - yMin, zMax - zMin];
    const center = [
      x((xMin + xMax) / 2),
      (yMin + yMax) / 2,
      (zMin + zMax) / 2,
    ];
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(...size), material);
    mesh.name = name;
    mesh.position.fromArray(center);
    mesh.castShadow = solid;
    mesh.receiveShadow = solid;
    group.add(mesh);

    if (solid) group.userData.colliders.push({ name, center, size });
  }

  function addFloorMark(name, geometry, material, westX, y, z, scale = 1) {
    const mesh = new THREE.Mesh(geometry, material);
    mesh.name = name;
    mesh.position.set(x(westX), y, z);
    mesh.rotation.set(-Math.PI / 2, yaw, 0, 'YXZ');
    mesh.scale.setScalar(scale);
    group.add(mesh);
  }

  // Die Halle liefert den Boden. Die Bucht fügt nur flache Markierungen hinzu.
  addBox('Rückwand', -6, -5.6, 0, 3.5, -16, 16, wallMaterial);
  addBox('Stirnwand Nord', -5.6, 6, 0, 3.5, -16, -15.6, wallMaterial);
  addBox('Stirnwand Süd', -5.6, 5, 0, 3.5, 15.6, 16, wallMaterial);

  // Der südliche Ausgang liegt einen Meter hinter dem nördlichen.
  addBox('Frontwand Nord außen', 5.6, 6, 0, 3.5, -15.6, -11, wallMaterial);
  addBox('Frontwand Nord innen', 5.6, 6, 0, 3.5, -7, -0.2, wallMaterial);
  addBox('Frontwand Versatz', 4.6, 6, 0, 3.5, -0.2, 0.2, wallMaterial);
  addBox('Frontwand Süd innen', 4.6, 5, 0, 3.5, 0.2, 6, wallMaterial);
  addBox('Frontwand Süd außen', 4.6, 5, 0, 3.5, 10, 15.6, wallMaterial);

  const laneGeometry = new THREE.PlaneGeometry(0.16, 1.2);
  for (const exit of EXITS) {
    const z = (exit.zMin + exit.zMax) / 2;
    addBox(`Sturz ${exit.name}`, exit.x - 0.2, exit.x + 0.2,
      2.9, 3.5, exit.zMin, exit.zMax, frameMaterial);
    addBox(`Teamstreifen ${exit.name}`, exit.x - 0.21, exit.x - 0.2,
      3.12, 3.28, exit.zMin + 0.15, exit.zMax - 0.15, teamMaterial, false);

    for (const offset of [-1.75, 1.75]) {
      addFloorMark(`Leitlinie ${exit.name}`, laneGeometry, teamMaterial,
        exit.x - 0.65, 0.008, z + offset);
    }
    addFloorMark(`Teamsymbol Ausgang ${exit.name}`, symbolGeometry, teamMaterial,
      exit.x - 1.25, 0.009, z, 0.7);

    group.userData.exits.push({
      name: exit.name,
      position: [x(exit.x), 0, z],
      direction: [inward, 0, 0],
      width: exit.zMax - exit.zMin,
      clearHeight: 2.9,
    });
  }

  addBox('Tafel an der Rückwand', -5.6, -5.48, 1.38, 3.12, -1.35, 1.35,
    frameMaterial, false);
  const emblem = new THREE.Mesh(symbolGeometry, teamMaterial);
  emblem.name = `Wandzeichen ${team.name}`;
  emblem.position.set(x(-5.475), 2.25, 0);
  emblem.rotation.y = inward * Math.PI / 2;
  emblem.scale.setScalar(1.25);
  group.add(emblem);

  const ringGeometry = new THREE.RingGeometry(0.57, 0.63, 32);
  SPAWN_Z.forEach((z, index) => {
    const name = `Spawn ${String(index + 1).padStart(2, '0')}`;
    const position = [x(-1), 0, z];
    const point = new THREE.Object3D();
    point.name = name;
    point.position.fromArray(position);
    point.rotation.y = yaw;
    group.add(point);

    addFloorMark(`${name} – Ring`, ringGeometry, ringMaterial, -1, 0.008, z);
    addFloorMark(`${name} – Teamsymbol`, symbolGeometry, teamMaterial,
      -1, 0.009, z, 0.72);

    group.userData.spawnPoints.push({ name, position, yaw });
  });

  return group;
}
window.RUECKLAUF_ASSETS.startbucht = createRuecklaufStartbucht;
})();

// ---- blickblende.js (createRuecklaufBlickblende) ----
(function () {
'use strict';
const THREE = window.THREE;
function createRuecklaufBlickblende(variant = 'a') {
  const isEast = variant === 'b';
  const accent = isEast ? 0xffbd38 : 0x3562ff;

  // Lokaler Ursprung: Mitte der Grundfläche. Y = 0 liegt auf dem Hallenboden.
  // Je eine Instanz zwischen den beiden Ausgängen der jeweiligen Startbucht.
  const group = new THREE.Group();
  group.name = 'blickblende';

  const base = new THREE.MeshStandardMaterial({
    color: 0x30383e,
    roughness: 0.88,
    metalness: 0.12,
  });
  const frame = new THREE.MeshStandardMaterial({
    color: 0x48545c,
    roughness: 0.62,
    metalness: 0.38,
  });
  const panel = new THREE.MeshStandardMaterial({
    color: 0x75818a,
    roughness: 0.8,
    metalness: 0.14,
  });
  const inset = new THREE.MeshStandardMaterial({
    color: 0x242e35,
    roughness: 0.82,
    metalness: 0.1,
  });
  const team = new THREE.MeshStandardMaterial({
    color: accent,
    roughness: 0.64,
    metalness: 0.08,
  });

  function box(name, width, height, depth, x, y, z, material) {
    const mesh = new THREE.Mesh(
      new THREE.BoxGeometry(width, height, depth),
      material,
    );
    mesh.name = name;
    mesh.position.set(x, y, z);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    group.add(mesh);
  }

  // Sockel und Abschluss setzen das Außenmaß: 3 × 3 × 16 m.
  box('sockel', 3, 0.22, 16, 0, 0.11, 0, base);
  box('abschluss', 3, 0.14, 16, 0, 2.93, 0, frame);

  // Durchgehender, blickdichter Kern hinter allen Paneelfugen.
  box('sichtschutzkern', 2.76, 2.64, 15.76, 0, 1.54, 0, base);

  for (const end of [-1, 1]) {
    box('stirnkappe', 2.88, 2.64, 0.12, 0, 1.54, end * 7.94, frame);
  }

  const emblem = new THREE.Shape();
  if (isEast) {
    emblem.moveTo(0, 0.21);
    emblem.lineTo(-0.23, -0.19);
    emblem.lineTo(0.23, -0.19);
  } else {
    emblem.moveTo(0, 0.24);
    emblem.lineTo(-0.24, 0);
    emblem.lineTo(0, -0.24);
    emblem.lineTo(0.24, 0);
  }
  emblem.closePath();
  const emblemGeometry = new THREE.ShapeGeometry(emblem);

  for (const face of [-1, 1]) {
    for (let bay = 0; bay < 5; bay += 1) {
      const z = (bay - 2) * 3.12;
      box('blechpaneel', 0.06, 2.4, 3.04, face * 1.4, 1.53, z, panel);
      box('stossleiste', 0.055, 0.18, 3.04, face * 1.45, 0.55, z, frame);
      box('farbstreifen', 0.035, 0.09, 3.04, face * 1.443, 2.49, z, team);
    }

    for (let joint = 0; joint < 6; joint += 1) {
      const z = (joint - 2.5) * 3.12;
      box('paneelprofil', 0.08, 2.58, 0.08, face * 1.42, 1.54, z, frame);
    }

    box('schildtraeger', 0.055, 0.68, 0.78, face * 1.45, 1.77, 0, inset);
    const badge = new THREE.Mesh(emblemGeometry, team);
    badge.name = isEast ? 'safran-dreieck' : 'saphir-raute';
    badge.position.set(face * 1.479, 1.77, 0);
    badge.rotation.y = face * Math.PI / 2;
    group.add(badge);
  }

  return group;
}
window.RUECKLAUF_ASSETS.blickblende = createRuecklaufBlickblende;
})();

// ---- seitengang.js (createRuecklaufSeitengang) ----
(function () {
'use strict';
const THREE = window.THREE;
const WIDTH = 10;
const HEIGHT = 0.15;
const LENGTH = 68;
const STATION_Z = [-24, 0, 24];
const INNER_LINE_SECTIONS = [[-33, -15], [-9, 9], [15, 33]];

/**
 * Erstellt einen bodenbündigen Seitengang.
 * Variante a liegt im Westen bei X = −30, Variante b im Osten bei X = +30.
 */
function createRuecklaufSeitengang(variant = 'a') {
  const east = variant === 'b';
  const inward = east ? -1 : 1;
  const teamColor = east ? 0xffbd38 : 0x3562ff;

  const group = new THREE.Group();
  group.name = east ? 'Ruecklauf-Seitengang-Ost' : 'Ruecklauf-Seitengang-West';
  group.position.set(east ? 30 : -30, 0, 0);

  // Die Lauffläche bleibt auf Y = 0. Der Tiefenversatz trennt sie
  // beim Rendern vom Hallenboden, ohne die Geometrie anzuheben.
  const surfaceMaterial = new THREE.MeshStandardMaterial({
    color: 0x343d46,
    roughness: 0.95,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -1,
  });

  const floor = new THREE.Mesh(
    new THREE.BoxGeometry(WIDTH, HEIGHT, LENGTH),
    surfaceMaterial,
  );
  floor.name = 'Lauffläche';
  floor.position.y = -HEIGHT / 2;
  floor.receiveShadow = true;
  group.add(floor);

  const markingMaterial = new THREE.MeshStandardMaterial({
    color: teamColor,
    roughness: 0.86,
    polygonOffset: true,
    polygonOffsetFactor: -3,
    polygonOffsetUnits: -3,
  });

  function addMarking(name, geometry, x, z) {
    const marking = new THREE.Mesh(geometry, markingMaterial);
    marking.name = name;
    marking.rotation.x = -Math.PI / 2;
    marking.position.set(x, 0, z);
    marking.receiveShadow = true;
    group.add(marking);
  }

  const lineX = WIDTH / 2 - 0.22;
  addMarking(
    'Äußere Leitlinie',
    new THREE.PlaneGeometry(0.12, LENGTH),
    -inward * lineX,
    0,
  );

  // An den vier Quergängen bleibt die hallenseitige Leitlinie offen.
  const innerLineGeometry = new THREE.PlaneGeometry(0.12, 18);
  for (const [start, end] of INNER_LINE_SECTIONS) {
    addMarking('Innere Leitlinie', innerLineGeometry, inward * lineX, (start + end) / 2);
  }

  const symbol = new THREE.Shape();
  if (east) {
    // Die Dreiecksspitze zeigt von der Ostseite zur Hallenmitte.
    symbol.moveTo(-0.38, 0);
    symbol.lineTo(0.24, -0.34);
    symbol.lineTo(0.24, 0.34);
  } else {
    symbol.moveTo(0, 0.38);
    symbol.lineTo(-0.32, 0);
    symbol.lineTo(0, -0.38);
    symbol.lineTo(0.32, 0);
  }
  symbol.closePath();

  const symbolGeometry = new THREE.ShapeGeometry(symbol);
  for (const [index, z] of STATION_Z.entries()) {
    addMarking(`Stationsmarkierung ${index + 1}`, symbolGeometry, inward * 3.85, z);
  }

  return group;
}
window.RUECKLAUF_ASSETS.seitengang = createRuecklaufSeitengang;
})();

// ---- quergang.js (createRuecklaufQuergang) ----
(function () {
'use strict';
const THREE = window.THREE;
const LENGTH = 60;
const DEPTH = 6;
const THICKNESS = 0.15;

const PALETTES = new Map([
  ['a', { floor: 0x3b4247, border: 0x292f33, marking: 0xb6c3c9 }],
  ['b', { floor: 0x40474b, border: 0x2d3336, marking: 0xc0c9cd }],
  ['c', { floor: 0x3a4348, border: 0x282f34, marking: 0xb5c5ce }],
  ['d', { floor: 0x42484a, border: 0x2e3335, marking: 0xc2cbcd }],
]);

function createRuecklaufQuergang(variant = 'a') {
  const palette = PALETTES.get(variant) ?? PALETTES.get('a');
  const group = new THREE.Group();
  group.name = 'RuecklaufQuergang';

  function makeMaterial(color, roughness, depthBias) {
    return new THREE.MeshStandardMaterial({
      color,
      roughness,
      polygonOffset: true,
      polygonOffsetFactor: depthBias,
      polygonOffsetUnits: depthBias,
    });
  }

  // Tiefenbias statt Höhenversatz: Boden und Markierungen bleiben bündig.
  const floorMaterial = makeMaterial(palette.floor, 0.94, -1);
  const borderMaterial = makeMaterial(palette.border, 0.9, -2);
  const markingMaterial = makeMaterial(palette.marking, 0.83, -3);

  const floor = new THREE.Mesh(
    new THREE.BoxGeometry(LENGTH, THICKNESS, DEPTH),
    floorMaterial,
  );
  floor.name = 'Gangboden';
  floor.position.y = -THICKNESS / 2;
  floor.receiveShadow = true;
  group.add(floor);

  function addFlatMesh(name, geometry, material, x, z, angle = 0) {
    const mesh = new THREE.Mesh(geometry, material);
    mesh.name = name;
    mesh.position.set(x, 0, z);
    mesh.rotation.x = -Math.PI / 2;
    mesh.rotateZ(angle);
    mesh.receiveShadow = true;
    group.add(mesh);
  }

  const borderGeometry = new THREE.PlaneGeometry(LENGTH, 0.56);
  const lineGeometry = new THREE.PlaneGeometry(LENGTH, 0.08);

  // Die Innenkanten der Leitlinien lassen mittig 4,52 m frei.
  for (const side of [-1, 1]) {
    addFlatMesh('Randstreifen', borderGeometry, borderMaterial, 0, side * 2.68);
    addFlatMesh('Leitlinie', lineGeometry, markingMaterial, 0, side * 2.3);
  }

  const tickGeometry = new THREE.PlaneGeometry(0.1, 0.3);
  tickGeometry.rotateX(-Math.PI / 2);
  const ticks = new THREE.InstancedMesh(tickGeometry, markingMaterial, 20);
  ticks.name = 'Randmarkierungen';
  ticks.receiveShadow = true;

  const transform = new THREE.Matrix4();
  let index = 0;
  for (const side of [-1, 1]) {
    for (let x = -27; x <= 27; x += 6) {
      transform.makeTranslation(x, 0, side * 2.68);
      ticks.setMatrixAt(index++, transform);
    }
  }
  ticks.instanceMatrix.needsUpdate = true;
  ticks.computeBoundingSphere();
  group.add(ticks);

  const arrowShape = new THREE.Shape();
  arrowShape.moveTo(-0.55, -0.05);
  arrowShape.lineTo(0.15, -0.05);
  arrowShape.lineTo(0.15, -0.2);
  arrowShape.lineTo(0.55, 0);
  arrowShape.lineTo(0.15, 0.2);
  arrowShape.lineTo(0.15, 0.05);
  arrowShape.lineTo(-0.55, 0.05);
  arrowShape.closePath();
  const arrowGeometry = new THREE.ShapeGeometry(arrowShape);

  for (const side of [-1, 1]) {
    for (const x of [-24, -12, 12, 24]) {
      addFlatMesh(
        'Pfeil zum Seitengang',
        arrowGeometry,
        markingMaterial,
        x,
        side * 2.68,
        x < 0 ? Math.PI : 0,
      );
    }
  }

  // Vier Instanzen bei X = 0, Y = 0 und Z = −36, −12, +12, +36 m platzieren.
  return group;
}
window.RUECKLAUF_ASSETS.quergang = createRuecklaufQuergang;
})();

// ---- sortierweiche.js (createRuecklaufSortierweiche) ----
(function () {
'use strict';
const THREE = window.THREE;
const LANDMARK_NAMES = Object.freeze({
  a: 'Nord – Kompassrose',
  b: 'Mitte – Rollbanduhr',
  c: 'Süd – Kofferanhänger',
});

const ROUTE_COLORS = Object.freeze({
  west: 0x3562ff,
  east: 0xffbd38,
  neutral: 0x9ca6ac,
});

const BELT_Y = 1;
const HALF_LANE = 1.2;
const Y_AXIS = new THREE.Vector3(0, 1, 0);

function hasKey(object, key) {
  return Object.prototype.hasOwnProperty.call(object, key);
}

function standard(color, roughness = 0.65, metalness = 0.15) {
  return new THREE.MeshStandardMaterial({ color, roughness, metalness });
}

function mesh(parent, name, geometry, material, x = 0, y = 0, z = 0) {
  const result = new THREE.Mesh(geometry, material);
  result.name = name;
  result.position.set(x, y, z);
  result.castShadow = true;
  result.receiveShadow = true;
  parent.add(result);
  return result;
}

function box(parent, name, material, x, y, z, width, height, depth) {
  return mesh(parent, name, new THREE.BoxGeometry(width, height, depth), material, x, y, z);
}

function group(parent, name, x = 0, y = 0, z = 0, yaw = 0) {
  const result = new THREE.Group();
  result.name = name;
  result.position.set(x, y, z);
  result.rotation.y = yaw;
  parent.add(result);
  return result;
}

function polygon(points) {
  const shape = new THREE.Shape();
  shape.moveTo(...points[0]);
  for (let i = 1; i < points.length; i += 1) shape.lineTo(...points[i]);
  shape.closePath();
  return shape;
}

function relief(parent, name, shape, material, x = 0, y = 0, depth = 0.022) {
  return mesh(
    parent,
    name,
    new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: false, curveSegments: 24 }),
    material,
    x, y, 0,
  );
}

function bar(parent, name, material, x1, y1, x2, y2, width, depth, z) {
  const result = box(
    parent, name, material,
    (x1 + x2) / 2, (y1 + y2) / 2, z,
    Math.hypot(x2 - x1, y2 - y1), width, depth,
  );
  result.rotation.z = Math.atan2(y2 - y1, x2 - x1);
  return result;
}

function makeRun(parent, name, materials, x, z, yaw, length, isReturn = false) {
  const run = group(parent, name, x, 0, z, yaw);
  const housing = isReturn ? materials.dark : materials.paint;

  box(run, 'Unterbau', housing, 0, 0.68, 0, 2.4, 0.36, length);
  box(run, 'Bandbett', materials.rubber, 0, 0.895, 0, 2.16, 0.09, length);

  for (const side of [-1, 1]) {
    box(run, 'Führungsschiene', materials.steel, side * 1.14, 0.93, 0, 0.12, 0.23, length);
    box(run, 'Schienenkante', materials.trim, side * 1.14, 1.049, 0, 0.07, 0.008, length);
    for (const offset of [-length / 2 + 0.42, length / 2 - 0.42]) {
      box(run, 'Stütze', materials.dark, side * 0.83, 0.26, offset, 0.22, 0.52, 0.26);
      box(run, 'Bodenplatte', materials.steel, side * 0.83, 0.035, offset, 0.39, 0.07, 0.40);
    }
  }

  const count = Math.ceil(length / 0.20);
  const rollers = new THREE.InstancedMesh(
    new THREE.CylinderGeometry(0.038, 0.038, 2.10, 12),
    isReturn ? materials.returnRoller : materials.roller,
    count,
  );
  rollers.name = 'Tragrollen';
  rollers.receiveShadow = true;

  const transform = new THREE.Object3D();
  transform.rotation.z = Math.PI / 2;
  for (let i = 0; i < count; i += 1) {
    transform.position.set(0, BELT_Y - 0.038, length * ((i + 0.5) / count - 0.5));
    transform.updateMatrix();
    rollers.setMatrixAt(i, transform.matrix);
  }
  rollers.instanceMatrix.needsUpdate = true;
  rollers.computeBoundingSphere();
  run.add(rollers);
  return run;
}

function makeCompass(face, materials) {
  const ring = mesh(face, 'Kompassring', new THREE.RingGeometry(0.279, 0.302, 48), materials.trim);
  ring.position.z = 0.018;

  for (let i = 0; i < 8; i += 1) {
    const ray = relief(
      face, 'Kompassstrahl',
      polygon([[0, 0.05], [-0.067, 0.12], [0, i % 2 === 0 ? 0.338 : 0.241], [0.067, 0.12]]),
      i === 0 ? materials.accent : i % 2 === 0 ? materials.ivory : materials.steel,
    );
    ray.rotation.z = i * Math.PI / 4;
  }

  mesh(face, 'Kompassnabe', new THREE.CircleGeometry(0.066, 24), materials.trim, 0, 0, 0.025);
}

function makeClock(face, materials) {
  mesh(face, 'Zifferblatt', new THREE.CircleGeometry(0.306, 48), materials.ivory);
  mesh(face, 'Uhrenring', new THREE.RingGeometry(0.306, 0.332, 48), materials.trim, 0, 0, 0.012);

  for (let i = 0; i < 12; i += 1) {
    const tick = group(face, 'Stundenmarke', 0, 0, 0.012);
    tick.rotation.z = i * Math.PI / 6;
    box(tick, 'Strich', materials.dark, 0, 0.257, 0, 0.018, i % 3 === 0 ? 0.068 : 0.039, 0.012);
  }

  bar(face, 'Stundenzeiger', materials.dark, 0, 0, -0.125, 0.076, 0.037, 0.020, 0.025);
  bar(face, 'Minutenzeiger', materials.dark, 0, 0, 0.105, 0.191, 0.025, 0.020, 0.029);
  mesh(face, 'Zeigerachse', new THREE.CircleGeometry(0.036, 20), materials.accent, 0, 0, 0.043);
}

function makeTags(face, materials) {
  const tags = [
    { x: -0.31, y: 0.035, angle: -0.32, material: materials.ivory },
    { x: 0, y: -0.02, angle: 0.16, material: materials.accent },
    { x: 0.31, y: 0.035, angle: 0.36, material: materials.trim },
  ];

  for (const { x, y, angle, material } of tags) {
    const tag = group(face, 'Kofferanhänger', x, y);
    tag.rotation.z = angle;
    const shape = polygon([
      [-0.125, -0.215], [0.125, -0.215], [0.125, 0.12],
      [0.058, 0.215], [-0.058, 0.215], [-0.125, 0.12],
    ]);
    const hole = new THREE.Path();
    hole.absarc(0, 0.126, 0.039, 0, Math.PI * 2, true);
    shape.holes.push(hole);
    relief(tag, 'Anhängerplatte', shape, material);
    for (let i = 0; i < 4; i += 1) {
      box(tag, 'Balken', materials.dark, -0.065 + i * 0.042, -0.097, 0.023, i % 2 ? 0.018 : 0.01, 0.11, 0.005);
    }
  }
}

function makeLandmarks(parent, materials) {
  const stand = group(parent, 'Landmarkenträger', 3.48, 0, -2.56);
  box(stand, 'Fundament', materials.dark, 0, 0.09, 0, 1.53, 0.18, 0.71);
  box(stand, 'Standsäule', materials.paint, 0, 0.76, 0, 0.45, 1.34, 0.37);
  box(stand, 'Reliefhalter', materials.steel, 0, 1.49, 0, 0.95, 0.22, 0.40);
  box(stand, 'Rahmen', materials.trim, 0, 1.96, 0, 1.44, 0.88, 0.24);
  box(stand, 'Tafel', materials.dark, 0, 1.96, 0, 1.32, 0.76, 0.258);

  const landmarks = {};
  for (const [key, build] of Object.entries({ a: makeCompass, b: makeClock, c: makeTags })) {
    const insert = group(stand, LANDMARK_NAMES[key], 0, 1.96);
    build(group(insert, 'Südseite', 0, 0, 0.132), materials);
    build(group(insert, 'Nordseite', 0, 0, -0.132, Math.PI), materials);
    landmarks[key] = insert;
  }
  return landmarks;
}

function routeSymbol(route, size) {
  if (route === 'west') return polygon([[0, size], [-size, 0], [0, -size], [size, 0]]);
  if (route === 'east') return polygon([[0, size], [-size, -size * 0.76], [size, -size * 0.76]]);
  const shape = new THREE.Shape();
  shape.absarc(0, 0, size * 0.87, 0, Math.PI * 2);
  return shape;
}

function makeSignals(parent, materials, lamps) {
  const post = group(parent, 'Weichenzustandsanzeige', -3.48, 0, -2.56);
  box(post, 'Fuß', materials.dark, 0, 0.07, 0, 0.70, 0.14, 0.57);
  box(post, 'Mast', materials.paint, 0, 0.81, 0, 0.24, 1.48, 0.24);
  box(post, 'Anzeigengehäuse', materials.steel, 0, 1.77, 0, 0.68, 0.66, 0.30);
  box(post, 'Dunkelblende', materials.dark, 0, 1.77, 0, 0.60, 0.58, 0.32);

  const symbols = {};
  for (const route of Object.keys(ROUTE_COLORS)) {
    const symbol = group(post, route, 0, 1.77);
    const shape = routeSymbol(route, 0.22);
    relief(group(symbol, 'Südseite', 0, 0, 0.163), 'Signal', shape, lamps[route], 0, 0, 0.015);
    relief(group(symbol, 'Nordseite', 0, 0, -0.163, Math.PI), 'Signal', shape, lamps[route], 0, 0, 0.015);
    symbols[route] = symbol;
  }
  return symbols;
}

function makePath(route) {
  const point = (x, z) => new THREE.Vector3(x, BELT_Y, z);
  const path = new THREE.CurvePath();

  if (route === 'neutral') {
    path.add(new THREE.LineCurve3(point(0, -5), point(0, 5)));
  } else {
    const side = route === 'west' ? -1 : 1;
    path.add(new THREE.LineCurve3(point(0, -5), point(0, -HALF_LANE)));
    path.add(new THREE.QuadraticBezierCurve3(
      point(0, -HALF_LANE), point(0, 0), point(side * HALF_LANE, 0),
    ));
    path.add(new THREE.LineCurve3(point(side * HALF_LANE, 0), point(side * 7, 0)));
  }
  return path;
}

/**
 * Sortierweiche, 14 × 2,4 × 10 m. Lokaler Ursprung: Stationsmitte auf Bodenhöhe.
 * Zuführung bei (0, 1, −5); Übergaben bei (−7, 1, 0), (7, 1, 0) und (0, 1, 5).
 * Varianten: a = Nord, b = Mitte, c = Süd. Die Weiche startet neutral.
 * Bedienung, Freigabetakt und Wertung bleiben bei der Stationslogik.
 */
function createRuecklaufSortierweiche(variant = 'a') {
  if (!hasKey(LANDMARK_NAMES, variant)) {
    throw new RangeError(`Unbekannte Landmarkenvariante: ${variant}`);
  }

  const root = new THREE.Group();
  root.name = 'RuecklaufSortierweiche';
  const materials = {
    paint: standard(0x2d505a, 0.56, 0.38),
    steel: standard(0x697c82, 0.45, 0.65),
    dark: standard(0x242c30),
    rubber: standard(0x202629, 0.91, 0.03),
    roller: standard(0x9faeb1, 0.43, 0.67),
    returnRoller: standard(0x667477, 0.60, 0.50),
    trim: standard(0xc1cbc7, 0.51, 0.30),
    ivory: standard(0xe9e3ca, 0.66, 0.05),
    accent: standard(0xe27f4a, 0.58, 0.12),
  };
  const lamps = {};
  for (const [route, color] of Object.entries(ROUTE_COLORS)) {
    lamps[route] = new THREE.MeshStandardMaterial({
      color, emissive: color, emissiveIntensity: 0.42, roughness: 0.48,
    });
  }

  makeRun(root, 'Zuführung', materials, 0, -3.1, Math.PI, 3.8);
  makeRun(root, 'Auslauf West', materials, -4.1, 0, -Math.PI / 2, 5.8);
  makeRun(root, 'Auslauf Ost', materials, 4.1, 0, Math.PI / 2, 5.8);
  const returnRun = makeRun(root, 'Neutralrücklauf', materials, 0, 3.1, 0, 3.8, true);

  for (const side of [-1, 1]) {
    box(returnRun, 'Rücklaufportal – Pfosten', materials.dark, side * 1.13, 1.28, 1.54, 0.14, 0.70, 0.72);
  }
  box(returnRun, 'Rücklaufportal – Blende', materials.paint, 0, 1.72, 1.54, 2.4, 0.19, 0.72);
  for (const [z, yaw] of [[1.174, Math.PI], [1.906, 0]]) {
    const sign = group(returnRun, 'Neutralzeichen', 0, 1.72, z, yaw);
    relief(sign, 'Grauer Kreis', routeSymbol('neutral', 0.092), lamps.neutral, 0, 0, 0.008);
  }

  box(root, 'Weichensockel', materials.dark, 0, 0.27, 0, 1.72, 0.54, 1.72);
  box(root, 'Weichenkasten', materials.paint, 0, 0.66, 0, 2.4, 0.46, 2.4);
  box(root, 'Umlenkplatte', materials.rubber, 0, 0.945, 0, 2.4, 0.11, 2.4);

  const dial = group(root, 'Richtungsanzeiger', 0, BELT_Y + 0.003);
  const rim = mesh(dial, 'Skalenring', new THREE.RingGeometry(0.803, 0.825, 48), materials.steel);
  rim.rotation.x = -Math.PI / 2;
  rim.castShadow = false;
  const arrow = mesh(
    dial, 'Richtungspfeil',
    new THREE.ShapeGeometry(polygon([
      [0, -0.70], [0.29, -0.17], [0.115, -0.17], [0.115, 0.48],
      [-0.115, 0.48], [-0.115, -0.17], [-0.29, -0.17],
    ])),
    lamps.neutral, 0, 0.001, 0,
  );
  arrow.rotation.x = -Math.PI / 2;
  arrow.castShadow = false;

  const landmarks = makeLandmarks(root, materials);
  const signals = makeSignals(root, materials, lamps);
  const paths = { west: makePath('west'), east: makePath('east'), neutral: makePath('neutral') };
  let activeRoute = 'neutral';
  let activeLandmark = variant;

  function checkRoute(route) {
    if (!hasKey(ROUTE_COLORS, route)) throw new RangeError(`Unbekannter Weichenweg: ${route}`);
  }

  function setRoute(route) {
    checkRoute(route);
    activeRoute = route;
    dial.rotation.y = route === 'west' ? -Math.PI / 2 : route === 'east' ? Math.PI / 2 : 0;
    arrow.material = lamps[route];
    for (const key of Object.keys(signals)) signals[key].visible = key === route;
  }

  function setLandmark(key) {
    if (!hasKey(LANDMARK_NAMES, key)) throw new RangeError(`Unbekannte Landmarkenvariante: ${key}`);
    activeLandmark = key;
    for (const id of Object.keys(landmarks)) landmarks[id].visible = id === key;
  }

  root.userData.setRoute = setRoute;
  root.userData.getRoute = () => activeRoute;
  root.userData.setLandmark = setLandmark;
  root.userData.getLandmark = () => activeLandmark;

  // Eigene Kurveninstanz für die Übergabe an ein externes Transportsystem.
  root.userData.getRoutePath = (route = activeRoute) => {
    checkRoute(route);
    return makePath(route);
  };

  // Gepäck als direktes Kind der Weiche, mit Ursprung an der Unterkante und +Z
  // nach vorn. Den bei der Freigabe gelesenen Weg bis zur Übergabe mitgeben.
  root.userData.placeLuggage = (luggage, progress, route = activeRoute) => {
    checkRoute(route);
    if (luggage.parent !== root) throw new Error('Gepäck muss ein direktes Kind der Weiche sein.');
    if (!Number.isFinite(progress)) throw new TypeError('Gepäckfortschritt muss endlich sein.');

    const t = THREE.MathUtils.clamp(progress, 0, 1);
    const path = paths[route];
    const tangent = path.getTangent(t);
    path.getPoint(t, luggage.position);
    luggage.quaternion.setFromAxisAngle(Y_AXIS, Math.atan2(tangent.x, tangent.z));
    return luggage;
  };

  setLandmark(variant);
  setRoute('neutral');
  return root;
}
window.RUECKLAUF_ASSETS.sortierweiche = createRuecklaufSortierweiche;
})();

// ---- bedienpult.js (createRuecklaufBedienpult) ----
(function () {
'use strict';
const THREE = window.THREE;
const HOLD_SECONDS = 2;
const SEGMENTS = 10;

const TEAMS = {
  a: { side: 'west', color: 0x3562ff },
  b: { side: 'east', color: 0xffbd38 },
};

const FONT = {
  '2': [14, 17, 1, 2, 4, 8, 31],
  A: [14, 17, 17, 31, 17, 17, 17],
  Ä: [10, 0, 14, 17, 31, 17, 17],
  E: [31, 16, 16, 30, 16, 16, 31],
  F: [31, 16, 16, 30, 16, 16, 16],
  G: [14, 17, 16, 23, 17, 17, 15],
  H: [17, 17, 17, 31, 17, 17, 17],
  I: [31, 4, 4, 4, 4, 4, 31],
  K: [17, 18, 20, 24, 20, 18, 17],
  L: [16, 16, 16, 16, 16, 16, 31],
  M: [17, 27, 21, 21, 17, 17, 17],
  N: [17, 25, 21, 19, 17, 17, 17],
  O: [14, 17, 17, 17, 17, 17, 14],
  P: [30, 17, 17, 30, 16, 16, 16],
  R: [30, 17, 17, 30, 20, 18, 17],
  S: [15, 16, 16, 14, 1, 1, 30],
  T: [31, 4, 4, 4, 4, 4, 4],
  U: [17, 17, 17, 17, 17, 17, 14],
  V: [17, 17, 17, 17, 17, 10, 4],
  Z: [31, 1, 2, 4, 8, 16, 31],
};

function addMesh(parent, geometry, material, x, y, z) {
  const mesh = new THREE.Mesh(geometry, material);
  mesh.position.set(x, y, z);
  parent.add(mesh);
  return mesh;
}

function box(parent, material, x, y, z, width, height, depth) {
  return addMesh(parent, new THREE.BoxGeometry(width, height, depth), material, x, y, z);
}

function label(parent, text, material, x, y, z, pixel) {
  const positions = [];
  const halfWidth = (text.length * 6 - 1) * pixel / 2;
  const fill = pixel * 0.86;

  for (let i = 0; i < text.length; i++) {
    const rows = FONT[text[i]];
    if (!rows) continue;

    for (let row = 0; row < 7; row++) {
      for (let col = 0; col < 5; col++) {
        if (!(rows[row] & (1 << (4 - col)))) continue;
        const left = (i * 6 + col) * pixel - halfWidth;
        const bottom = (3 - row) * pixel - fill / 2;
        const right = left + fill;
        const top = bottom + fill;
        positions.push(
          left, bottom, 0, right, bottom, 0, right, top, 0,
          left, bottom, 0, right, top, 0, left, top, 0,
        );
      }
    }
  }

  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  return addMesh(parent, geometry, material, x, y, z);
}

function teamMark(parent, variant, material, x, y, z, size) {
  const r = size / 2;
  const shape = new THREE.Shape();
  shape.moveTo(0, r);
  if (variant === 'a') {
    shape.lineTo(-r, 0);
    shape.lineTo(0, -r);
    shape.lineTo(r, 0);
  } else {
    shape.lineTo(-r, -r * 0.75);
    shape.lineTo(r, -r * 0.75);
  }
  shape.closePath();
  return addMesh(parent, new THREE.ShapeGeometry(shape), material, x, y, z);
}

/**
 * Bedienpult mit Bodenursprung und Außenmaßen 2 × 1,2 × 1,6 m.
 * a: West/Saphir, Bedienseite −X. b: Ost/Safran, Bedienseite +X.
 *
 * group.setState({ phase, holdSeconds, lockedBy }) übernimmt die Anzeige
 * von der Stationslogik. Phasen: closed, open, contested, locked.
 * holdSeconds ist die laufende, ununterbrochene Haltezeit dieses Pults.
 * lockedBy ist bei locked 'a', 'b' oder null (Team nicht angegeben).
 * Das Modul verarbeitet keine Eingaben, startet keine Timer und wertet nicht.
 * Der benannte Kindknoten „Interaktionspunkt“ markiert die Bedientaste.
 */
function createRuecklaufBedienpult(variant = 'a') {
  if (variant !== 'a' && variant !== 'b') {
    throw new RangeError("Bedienpult: variant muss 'a' oder 'b' sein.");
  }
  const team = TEAMS[variant];
  const group = new THREE.Group();
  group.name = `RuecklaufBedienpult-${team.side}`;
  group.userData.variant = variant;
  group.userData.teamSide = team.side;

  const housing = new THREE.Group();
  housing.rotation.y = variant === 'b' ? Math.PI : 0;
  group.add(housing);

  const metal = new THREE.MeshStandardMaterial({
    color: 0x344350, roughness: 0.55, metalness: 0.48,
  });
  const trim = new THREE.MeshStandardMaterial({
    color: 0x19232d, roughness: 0.83, metalness: 0.2,
  });
  const steel = new THREE.MeshStandardMaterial({
    color: 0x778997, roughness: 0.46, metalness: 0.65,
  });
  const teamPaint = new THREE.MeshStandardMaterial({
    color: team.color, emissive: team.color, emissiveIntensity: 0.18, roughness: 0.54,
  });
  const face = new THREE.MeshBasicMaterial({ color: 0x0d151d });
  const lettering = new THREE.MeshBasicMaterial({ color: 0xc3d1dd });
  const symbolInk = new THREE.MeshBasicMaterial({ color: 0x0d1722 });

  box(housing, trim, 0, 0.06, 0, 2, 0.12, 1.6);
  box(housing, steel, 0, 0.145, 0, 1.85, 0.05, 1.47);
  box(housing, metal, 0.11, 0.45, 0, 1.38, 0.56, 1.28);
  box(housing, trim, -0.59, 0.445, 0, 0.05, 0.37, 0.98);
  box(housing, teamPaint, -0.621, 0.57, 0, 0.014, 0.054, 0.91);
  for (let i = 0; i < 6; i++) {
    box(housing, steel, -0.621, 0.4, (i - 2.5) * 0.137, 0.012, 0.11, 0.065);
  }
  box(housing, metal, 0.24, 0.695, 0, 0.62, 0.45, 1.25);
  box(housing, steel, 0.67, 1.165, 0, 0.12, 0.07, 1.32);
  for (const side of [-1, 1]) {
    box(housing, trim, 0.67, 0.8, side * 0.589, 0.12, 0.66, 0.14);
  }

  // Lokales X der Bedienfläche zeigt aus Bedienersicht nach rechts,
  // lokales Y nach oben auf der Schräge, lokales Z aus der Oberfläche.
  const panel = new THREE.Group();
  const angle = THREE.MathUtils.degToRad(23);
  const c = Math.cos(angle);
  const s = Math.sin(angle);
  panel.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(
    new THREE.Vector3(0, 0, 1),
    new THREE.Vector3(c, s, 0),
    new THREE.Vector3(-s, c, 0),
  ));
  panel.position.set(-0.13, 0.97, 0);
  housing.add(panel);
  box(panel, metal, 0, 0, 0, 1.46, 0.84, 0.10);
  box(panel, trim, 0, 0, 0.052, 1.414, 0.785, 0.016);
  box(panel, face, 0, 0, 0.061, 1.365, 0.729, 0.010);

  function makeStatus(name, title, x, color) {
    const tile = new THREE.Group();
    tile.name = `Anzeige-${name}`;
    tile.position.set(x, 0.21, 0.07);
    panel.add(tile);
    const background = new THREE.MeshBasicMaterial({ color: 0x18242e });
    const ink = new THREE.MeshBasicMaterial({ color: 0x80929f });
    box(tile, background, 0, 0, 0, 0.427, 0.266, 0.008);
    label(tile, title, ink, 0, -0.065, 0.007, 0.0056);
    return { tile, background, ink, color };
  }

  const open = makeStatus('offen', 'OFFEN', -0.462, 0x63ecd0);
  addMesh(open.tile, new THREE.RingGeometry(0.034, 0.046, 28), open.ink, 0, 0.046, 0.007);

  const contested = makeStatus('umkämpft', 'UMKÄMPFT', 0, 0xff9075);
  for (const sign of [-1, 1]) {
    const stroke = box(contested.tile, contested.ink, 0, 0.046, 0.008, 0.102, 0.013, 0.004);
    stroke.rotation.z = sign * Math.PI / 4;
  }

  const locked = makeStatus('verriegelt', 'VERRIEGELT', 0.462, 0xe6edf5);
  addMesh(
    locked.tile,
    new THREE.RingGeometry(0.020, 0.030, 24, 1, 0, Math.PI),
    locked.ink, -0.042, 0.059, 0.007,
  );
  box(locked.tile, locked.ink, -0.042, 0.039, 0.008, 0.080, 0.046, 0.004);
  const westLock = teamMark(locked.tile, 'a', locked.ink, 0.068, 0.05, 0.007, 0.084);
  const eastLock = teamMark(locked.tile, 'b', locked.ink, 0.068, 0.05, 0.007, 0.084);

  const progressPanel = new THREE.Group();
  progressPanel.name = 'Haltefortschritt';
  progressPanel.position.set(-0.18, -0.19, 0.07);
  panel.add(progressPanel);
  box(progressPanel, face, 0, 0, 0, 0.982, 0.31, 0.008);
  label(progressPanel, 'HALTEZEIT', lettering, 0, 0.094, 0.008, 0.0068);
  const holdTime = label(progressPanel, '2 S', lettering, 0, -0.107, 0.008, 0.0058);
  const closedText = label(progressPanel, 'PULT ZU', lettering, 0, -0.107, 0.008, 0.0058);

  const trough = new THREE.MeshBasicMaterial({ color: 0x2a3947 });
  const progressInk = new THREE.MeshBasicMaterial({ color: team.color });
  const bars = [];
  const barWidth = 0.078;
  for (let i = 0; i < SEGMENTS; i++) {
    const x = (i - (SEGMENTS - 1) / 2) * 0.092;
    box(progressPanel, trough, x, -0.012, 0.007, barWidth, 0.072, 0.006);
    const fill = box(progressPanel, progressInk, x, -0.012, 0.012, barWidth, 0.072, 0.004);
    bars.push({ fill, left: x - barWidth / 2 });
  }

  function buttonPart(material, radius, depth, z) {
    const part = addMesh(
      panel, new THREE.CylinderGeometry(radius, radius, depth, 32),
      material, 0.512, -0.193, z,
    );
    part.rotation.x = Math.PI / 2;
    return part;
  }

  buttonPart(steel, 0.147, 0.030, 0.076);
  buttonPart(trim, 0.127, 0.028, 0.094);
  buttonPart(teamPaint, 0.106, 0.036, 0.11).name = 'Bedientaste';
  teamMark(panel, variant, symbolInk, 0.512, -0.193, 0.129, 0.118);

  const interactionPoint = new THREE.Object3D();
  interactionPoint.name = 'Interaktionspunkt';
  interactionPoint.position.set(0.512, -0.193, 0.129);
  panel.add(interactionPoint);

  housing.traverse((object) => {
    if (object.isMesh && object.material.isMeshStandardMaterial) {
      object.castShadow = true;
      object.receiveShadow = true;
    }
  });

  function showStatus(status, active, accent = status.color) {
    status.background.color.setHex(0x18242e);
    if (active) {
      status.background.color.lerp(status.ink.color.setHex(accent), 0.17);
    } else {
      status.ink.color.setHex(0x80929f);
    }
  }

  group.setState = function setState({
    phase = 'closed',
    holdSeconds = 0,
    lockedBy = null,
  } = {}) {
    if (phase !== 'closed' && phase !== 'open' && phase !== 'contested' && phase !== 'locked') {
      throw new RangeError(`Bedienpult: unbekannte Phase '${phase}'.`);
    }
    if (phase === 'locked' && lockedBy !== null && lockedBy !== 'a' && lockedBy !== 'b') {
      throw new RangeError("Bedienpult: lockedBy muss 'a', 'b' oder null sein.");
    }

    const isLocked = phase === 'locked';
    const owner = isLocked && lockedBy !== null ? TEAMS[lockedBy] : null;

    showStatus(open, phase === 'open');
    showStatus(contested, phase === 'contested');
    showStatus(locked, isLocked, owner ? owner.color : locked.color);
    westLock.visible = isLocked && lockedBy === 'a';
    eastLock.visible = isLocked && lockedBy === 'b';
    holdTime.visible = phase !== 'closed';
    closedText.visible = phase === 'closed';

    let progress = 0;
    if (phase === 'open' && Number.isFinite(holdSeconds)) {
      progress = THREE.MathUtils.clamp(holdSeconds / HOLD_SECONDS, 0, 1);
    } else if (isLocked && lockedBy === variant) {
      progress = 1;
    }

    bars.forEach(({ fill, left }, i) => {
      const fraction = THREE.MathUtils.clamp(progress * SEGMENTS - i, 0, 1);
      fill.visible = fraction > 0;
      fill.scale.x = fraction;
      fill.position.x = left + barWidth * fraction / 2;
    });
  };

  group.setState();
  return group;
}
window.RUECKLAUF_ASSETS.bedienpult = createRuecklaufBedienpult;
})();

// ---- auslaufband.js (createRuecklaufAuslaufband) ----
(function () {
'use strict';
const THREE = window.THREE;
function createRuecklaufAuslaufband(variant = 'a') {
  const east = variant === 'b';
  const direction = east ? 1 : -1;
  const length = 10;
  const height = 1;
  const width = 2.4;
  const beltY = 0.82;
  const beltWidth = 1.88;
  const drumRadius = 0.21;
  const drumX = length / 2 - drumRadius;
  const drumY = beltY - drumRadius;
  const flatLength = 2 * drumX;

  const group = new THREE.Group();
  group.name = `Ruecklauf_Auslaufband_${east ? 'Ost' : 'West'}`;
  group.userData = {
    variant: east ? 'b' : 'a',
    dimensions: { x: length, y: height, z: width },
    cargoDirection: { x: direction, y: 0, z: 0 },
    beltSurfaceY: beltY,
    movesPlayers: false,
  };

  // Das Modell läuft intern nach +X. Der Ursprung liegt mittig auf dem Boden.
  const model = new THREE.Group();
  model.rotation.y = east ? 0 : Math.PI;
  group.add(model);

  const frame = new THREE.MeshStandardMaterial({
    color: 0x34434d,
    metalness: 0.48,
    roughness: 0.44,
  });
  const steel = new THREE.MeshStandardMaterial({
    color: 0x8998a0,
    metalness: 0.64,
    roughness: 0.38,
  });
  const rubber = new THREE.MeshStandardMaterial({
    color: 0x20282d,
    roughness: 0.94,
  });
  const tread = new THREE.MeshStandardMaterial({
    color: 0x333e44,
    roughness: 0.92,
  });
  const accent = new THREE.MeshStandardMaterial({
    color: east ? 0xffbd38 : 0x3562ff,
    roughness: 0.55,
  });

  function mesh(geometry, material, x, y, z, castShadow = true) {
    const part = new THREE.Mesh(geometry, material);
    part.position.set(x, y, z);
    part.castShadow = castShadow;
    part.receiveShadow = true;
    model.add(part);
    return part;
  }

  function box(sx, sy, sz, x, y, z, material) {
    return mesh(new THREE.BoxGeometry(sx, sy, sz), material, x, y, z);
  }

  // Vier Standfüße, zwei Querträger und zwei durchgehende Längsträger.
  for (const x of [-3.85, 3.85]) {
    box(0.26, 0.15, 2.16, x, 0.43, 0, frame);
    for (const z of [-0.84, 0.84]) {
      box(0.58, 0.06, 0.45, x, 0.03, z, steel);
      box(0.25, 0.46, 0.23, x, 0.29, z, frame);
    }
  }

  const railWidth = 0.14;
  const railZ = (width - railWidth) / 2;
  for (const side of [-1, 1]) {
    const z = side * railZ;
    box(length, 0.18, 0.18, 0, 0.56, side * 1.06, frame);
    for (const x of [-4.65, -2.35, 0, 2.35, 4.65]) {
      box(0.15, 0.31, 0.12, x, 0.79, z, frame);
    }
    box(length, 0.06, railWidth, 0, 0.968, z, steel);
  }

  // Obergurt, Untergurt und Umlenktrommeln lassen beide Stirnseiten offen.
  box(flatLength, 0.055, beltWidth, 0, beltY - 0.0275, 0, rubber);
  box(flatLength, 0.04, beltWidth, 0, drumY - drumRadius + 0.02, 0, rubber);

  const drumGeometry = new THREE.CylinderGeometry(
    drumRadius, drumRadius, beltWidth, 48,
  );
  const hubGeometry = new THREE.CylinderGeometry(0.115, 0.115, 0.11, 24);
  for (const x of [-drumX, drumX]) {
    mesh(drumGeometry, rubber, x, drumY, 0).rotation.x = Math.PI / 2;
    for (const side of [-1, 1]) {
      mesh(hubGeometry, steel, x, drumY, side * 0.985).rotation.x = Math.PI / 2;
    }
  }

  // Feststehende Richtungspfeile auf beiden Führungsleisten.
  const arrow = new THREE.Shape();
  arrow.moveTo(-0.27, -0.018);
  arrow.lineTo(0.055, -0.018);
  arrow.lineTo(0.055, -0.048);
  arrow.lineTo(0.27, 0);
  arrow.lineTo(0.055, 0.048);
  arrow.lineTo(0.055, 0.018);
  arrow.lineTo(-0.27, 0.018);
  arrow.closePath();

  const arrowGeometry = new THREE.ShapeGeometry(arrow);
  for (const x of [-3.6, -1.2, 1.2, 3.6]) {
    for (const z of [-railZ, railZ]) {
      mesh(arrowGeometry, accent, x, height, z, false).rotation.x = -Math.PI / 2;
    }
  }

  const stripeCount = 24;
  const stripePitch = flatLength / stripeCount;
  const stripeWidth = 0.032;
  const stripeGeometry = new THREE.PlaneGeometry(1, beltWidth - 0.08);
  stripeGeometry.rotateX(-Math.PI / 2);
  const stripes = Array.from({ length: stripeCount + 1 }, () =>
    mesh(stripeGeometry, tread, 0, beltY + 0.001, 0, false),
  );

  // Optionale Animation: absolute Bandstrecke in Metern, ohne Einfluss auf Figuren.
  group.setBeltTravel = function setBeltTravel(distance = 0) {
    if (!Number.isFinite(distance)) return;
    const offset = THREE.MathUtils.euclideanModulo(distance, stripePitch);
    for (let i = 0; i < stripes.length; i++) {
      const center = -drumX + i * stripePitch + offset - stripePitch / 2;
      const start = Math.max(-drumX, center - stripeWidth / 2);
      const end = Math.min(drumX, center + stripeWidth / 2);
      const stripe = stripes[i];
      stripe.visible = end > start;
      if (stripe.visible) {
        stripe.position.x = (start + end) / 2;
        stripe.scale.x = end - start;
      }
    }
  };

  // Lokaler Gepäckpfad: 0 an der Weiche, 1 an der Rückgabemulde.
  // Der Aufrufer steuert den Fortschritt und setzt die Position des Gepäckstücks.
  group.getCargoPosition = function getCargoPosition(
    progress,
    target = new THREE.Vector3(),
  ) {
    const t = THREE.MathUtils.clamp(Number.isFinite(progress) ? progress : 0, 0, 1);
    return target.set(direction * (t - 0.5) * length, beltY, 0);
  };

  group.setBeltTravel(0);
  return group;
}
window.RUECKLAUF_ASSETS.auslaufband = createRuecklaufAuslaufband;
})();

// ---- rueckgabemulde.js (createRuecklaufRueckgabemulde) ----
(function () {
'use strict';
const THREE = window.THREE;
/**
 * rueckgabemulde.js — Baustein 10, 4 × 2 × 3 m (X × Y × Z).
 * Der Ursprung liegt mittig auf der Standfläche (Y = 0).
 * Variante 'a': West / Saphir / Raute, Einlauf bei X = +2.
 * Variante 'b': Ost / Safran / Dreieck, Einlauf bei X = −2.
 *
 * Pro Station je eine Mulde pro Team platzieren. Die Spielsteuerung ruft
 * userData.pulse() nach einer extern verbuchten Wertung auf und führt
 * userData.update(deltaSeconds) im Spiel-Loop aus. Die Mulde wertet nicht selbst.
 */
function createRuecklaufRueckgabemulde(variant = 'a') {
  const ost = variant === 'b';
  const teamfarbe = ost ? '#FFBD38' : '#3562FF';
  const mulde = new THREE.Group();
  mulde.name = ost ? 'Rückgabemulde Ost – Safran' : 'Rückgabemulde West – Saphir';

  const aufbau = new THREE.Group();
  aufbau.rotation.y = ost ? Math.PI : 0;
  mulde.add(aufbau);

  const material = (color, roughness, metalness = 0) =>
    new THREE.MeshStandardMaterial({ color, roughness, metalness });

  const rahmen = material('#28343E', 0.62, 0.35);
  const verkleidung = material('#53616B', 0.54, 0.32);
  const innenblech = material('#687882', 0.61, 0.25);
  const gummi = material('#1C242A', 0.93);
  const kante = material('#A3ADB2', 0.46, 0.48);
  const schild = material('#121B24', 0.75);

  // Diese beiden Materialien gehören nur dieser Instanz.
  const symbollicht = new THREE.MeshStandardMaterial({
    color: teamfarbe,
    emissive: teamfarbe,
    emissiveIntensity: 0.32,
    roughness: 0.44,
  });
  const impulslicht = new THREE.MeshStandardMaterial({
    color: teamfarbe,
    emissive: teamfarbe,
    emissiveIntensity: 0.12,
    roughness: 0.48,
  });

  function mesh(name, geometry, oberflaeche, x, y, z) {
    const teil = new THREE.Mesh(geometry, oberflaeche);
    teil.name = name;
    teil.position.set(x, y, z);
    aufbau.add(teil);
    return teil;
  }

  function box(name, breite, hoehe, tiefe, x, y, z, oberflaeche) {
    return mesh(name, new THREE.BoxGeometry(breite, hoehe, tiefe), oberflaeche, x, y, z);
  }

  box('Bodenrahmen', 4, 0.16, 3, 0, 0.08, 0, rahmen);
  box('Unterbau', 3.78, 0.42, 2.84, -0.02, 0.37, 0, rahmen);
  box('Rückwand', 0.20, 1.84, 2.90, -1.90, 1.08, 0, verkleidung);
  box('Prallpolster', 0.14, 0.89, 2.58, -1.73, 1.07, 0, gummi);
  box('Obere Rückwandkante', 0.11, 0.08, 2.78, -1.74, 1.91, 0, kante);
  box('Rückwand-Impulsleiste', 0.05, 0.07, 2.54, -1.76, 1.79, 0, impulslicht);

  // Das Aufnahmeblech fällt vom offenen Einlauf zur gepolsterten Rückwand ab.
  const aufnahme = box('Geneigtes Aufnahmeblech', 3.46, 0.10, 2.66,
    0.02, 0.70, 0, innenblech);
  aufnahme.rotation.z = 0.105;

  for (const seite of [-1, 1]) {
    box('Seitenwand', 3.68, 1.22, 0.16, 0.02, 0.77, seite * 1.40, verkleidung);
    box('Seitlicher Kantenschutz', 3.70, 0.12, 0.20,
      0.04, 1.41, seite * 1.40, rahmen);
    box('Seitliche Impulsleiste', 3.36, 0.04, 0.08,
      0.02, 1.49, seite * 1.40, impulslicht);
    box('Symbolträger', 0.96, 0.77, 0.014, -0.32, 0.94, seite * 1.487, schild);
  }

  box('Einlauftraverse', 0.21, 0.15, 2.64, 1.89, 0.745, 0, rahmen);
  const einlaufrolle = mesh('Einlaufrolle',
    new THREE.CylinderGeometry(0.09, 0.09, 2.60, 20),
    gummi, 1.87, 0.91, 0);
  einlaufrolle.rotation.x = Math.PI / 2;

  const symbolform = new THREE.Shape();
  symbolform.moveTo(0, 0.28);
  if (ost) {
    symbolform.lineTo(-0.29, -0.23);
    symbolform.lineTo(0.29, -0.23);
  } else {
    symbolform.lineTo(-0.25, 0);
    symbolform.lineTo(0, -0.28);
    symbolform.lineTo(0.25, 0);
  }
  symbolform.closePath();

  const symbolgeometrie = new THREE.ShapeGeometry(symbolform);
  for (const seite of [-1, 1]) {
    const teamsymbol = mesh(ost ? 'Safran-Dreieck' : 'Saphir-Raute',
      symbolgeometrie, symbollicht, -0.32, 0.94, seite * 1.497);
    teamsymbol.rotation.y = seite < 0 ? Math.PI : 0;
  }

  const volleHelligkeit = 0.10;
  const impulsdauer = 0.85;
  let impulszeit = impulsdauer;

  function setzeImpuls(staerke) {
    symbollicht.emissiveIntensity = 0.32 + 1.65 * staerke;
    impulslicht.emissiveIntensity = 0.12 + 2.10 * staerke;
  }

  mulde.userData.team = ost ? 'ost' : 'west';
  mulde.userData.pulse = () => {
    impulszeit = 0;
    setzeImpuls(1);
  };
  mulde.userData.update = (deltaSeconds) => {
    if (!Number.isFinite(deltaSeconds) || deltaSeconds <= 0 || impulszeit >= impulsdauer) {
      return;
    }

    impulszeit = Math.min(impulsdauer, impulszeit + deltaSeconds);
    const rest = 1 - THREE.MathUtils.clamp(
      (impulszeit - volleHelligkeit) / (impulsdauer - volleHelligkeit), 0, 1,
    );
    setzeImpuls(rest * rest * (3 - 2 * rest));
  };

  return mulde;
}
window.RUECKLAUF_ASSETS.rueckgabemulde = createRuecklaufRueckgabemulde;
})();

// ---- gepaeckstapel.js (createRuecklaufGepaeckstapel) ----
(function () {
'use strict';
const THREE = window.THREE;
function roundedBox(width, height, depth, radius) {
  const segments = 5;
  const geometry = new THREE.BoxGeometry(1, 1, 1, segments, segments, segments);
  const positions = geometry.attributes.position;
  const normals = geometry.attributes.normal;
  const halfCell = 0.5 / segments;
  const r = Math.min(radius, width / 2, height / 2, depth / 2);
  const normal = new THREE.Vector3();

  for (let i = 0; i < positions.count; i += 1) {
    const x = positions.getX(i);
    const y = positions.getY(i);
    const z = positions.getZ(i);
    const sx = Math.sign(x);
    const sy = Math.sign(y);
    const sz = Math.sign(z);

    normal.set(x - sx * halfCell, y - sy * halfCell, z - sz * halfCell).normalize();
    positions.setXYZ(
      i,
      sx * (width / 2 - r) + normal.x * r,
      sy * (height / 2 - r) + normal.y * r,
      sz * (depth / 2 - r) + normal.z * r,
    );
    normals.setXYZ(i, normal.x, normal.y, normal.z);
  }

  positions.needsUpdate = true;
  normals.needsUpdate = true;
  geometry.computeBoundingBox();
  geometry.computeBoundingSphere();
  return geometry;
}

function createRuecklaufGepaeckstapel(variant = 'a') {
  const mirrored = variant === 'b';
  const root = new THREE.Group();
  root.name = 'Ruecklauf_Gepaeckstapel';
  root.userData.variant = mirrored ? 'b' : 'a';
  root.userData.colliders = [];

  // Ursprung: Mitte der Grundfläche, Y = 0. Das Level platziert je ein
  // a/b-Paar an den Stationszugängen außerhalb der Lauf- und Bedienflächen.
  const pile = new THREE.Group();
  pile.name = 'Kofferstapel';
  pile.scale.x = mirrored ? -1 : 1;
  root.add(pile);

  const material = (color, roughness, metalness = 0) =>
    new THREE.MeshStandardMaterial({ color, roughness, metalness });

  const trim = material(0x24292c, 0.86);
  const hardware = material(0x92999a, 0.46, 0.45);
  const paper = material(0xd7cfb0, 0.95);
  const ink = material(0x353936, 0.95);

  function part(parent, name, width, height, depth, radius, surface, x, y, z) {
    const mesh = new THREE.Mesh(roundedBox(width, height, depth, radius), surface);
    mesh.name = name;
    mesh.position.set(x, y, z);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    parent.add(mesh);
    return mesh;
  }

  function suitcase({ name, x, y, z, w, h, d, color, face }) {
    const item = new THREE.Group();
    item.name = name;
    item.position.set(x, y, z);
    pile.add(item);

    const shell = material(color, 0.67);
    const lip = 0.034;
    const lower = h * 0.49 - lip / 2;
    const upper = h - lower - lip;

    part(item, 'Unterschale', w, lower, d, 0.064, shell, 0, lower / 2, 0);
    part(item, 'Kofferrand', w - 0.018, lip, d - 0.018, 0.015, trim, 0, lower + lip / 2, 0);
    part(item, 'Oberschale', w, upper, d, 0.064, shell, 0, h - upper / 2, 0);

    const panel = d / 2;
    const gripWidth = Math.min(w * 0.36, 0.32);
    const gripY = h * 0.73;

    for (const side of [-1, 1]) {
      part(item, 'Griffhalter', 0.046, 0.056, 0.034, 0.008, hardware,
        side * (gripWidth / 2 - 0.024), gripY, face * (panel + 0.005));
      part(item, 'Stoßschutz', 0.104, 0.075, 0.026, 0.012, trim,
        side * (w / 2 - 0.105), h * 0.24, face * (panel + 0.003));
    }

    part(item, 'Tragegriff', gripWidth, 0.036, 0.024, 0.010, trim,
      0, gripY, face * (panel + 0.021));

    const labelX = -w * 0.29;
    const labelY = h * 0.75;
    part(item, 'Gepäckaufkleber', 0.124, 0.071, 0.006, 0.003, paper,
      labelX, labelY, face * (panel + 0.003));
    part(item, 'Aufkleberzeile', 0.076, 0.007, 0.003, 0.001, ink,
      labelX, labelY + 0.013, face * (panel + 0.007));

    // Lokale AABBs der tragenden Koffer; Griffe und Aufkleber sind Dekor.
    root.userData.colliders.push({
      center: [mirrored ? -x : x, y + h / 2, z],
      size: [w, h, d],
    });
  }

  // Außenmaß der Gruppe: 3,00 × 1,60 × 2,20 m.
  suitcase({ name: 'Graphitkoffer', x: -0.76, y: 0, z: 0.02,
    w: 1.48, h: 0.62, d: 2.16, color: 0x40474b, face: -1 });
  suitcase({ name: 'Petrolkoffer', x: 0.76, y: 0, z: -0.04,
    w: 1.48, h: 0.62, d: 2.12, color: 0x42686a, face: 1 });
  suitcase({ name: 'Reisekoffer', x: -0.31, y: 0.62, z: 0.1,
    w: 1.92, h: 0.53, d: 1.63, color: 0x825444, face: 1 });
  suitcase({ name: 'Schmalkoffer', x: 1.04, y: 0.62, z: -0.17,
    w: 0.72, h: 0.41, d: 1.34, color: 0x595c50, face: 1 });
  suitcase({ name: 'Handgepäck', x: -0.39, y: 1.15, z: 0.03,
    w: 1.12, h: 0.45, d: 0.96, color: 0x63737c, face: -1 });

  return root;
}
window.RUECKLAUF_ASSETS.gepaeckstapel = createRuecklaufGepaeckstapel;
})();

// ---- wartungssteg.js (createRuecklaufWartungssteg) ----
(function () {
'use strict';
const THREE = window.THREE;
function createRuecklaufWartungssteg(variant = 'a') {
  const group = new THREE.Group();
  group.name = 'RuecklaufWartungssteg';

  const width = 4;
  const length = 58;
  const deckY = 4;
  const deckBottom = 3.4;
  const deckPlateHeight = 0.24;
  const beamX = 1.62;

  const colors = variant === 'b'
    ? { deck: 0x56524b, steel: 0x3c3934, seam: 0x3c3934, marking: 0xeee1c4 }
    : { deck: 0x4d565c, steel: 0x303940, seam: 0x333b41, marking: 0xe4deb9 };

  const deckMaterial = new THREE.MeshStandardMaterial({
    color: colors.deck,
    roughness: 0.88,
    metalness: 0.25,
  });
  const steelMaterial = new THREE.MeshStandardMaterial({
    color: colors.steel,
    roughness: 0.74,
    metalness: 0.4,
  });

  function surfaceMaterial(color) {
    return new THREE.MeshStandardMaterial({
      color,
      roughness: 0.95,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -1,
    });
  }

  const seamMaterial = surfaceMaterial(colors.seam);
  const markingMaterial = surfaceMaterial(colors.marking);

  function addBox(name, size, center, material) {
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(...size), material);
    mesh.name = name;
    mesh.position.set(...center);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    group.add(mesh);
    return mesh;
  }

  function addDeckDetail(name, detailWidth, detailLength, x, z, material) {
    const mesh = new THREE.Mesh(
      new THREE.PlaneGeometry(detailWidth, detailLength),
      material,
    );
    mesh.name = name;
    mesh.rotation.x = -Math.PI / 2;
    mesh.position.set(x, deckY, z);
    mesh.receiveShadow = true;
    group.add(mesh);
  }

  // Der Gruppenursprung bleibt auf Hallenbodenniveau.
  addBox(
    'Durchgehende Lauffläche',
    [width, deckPlateHeight, length],
    [0, deckY - deckPlateHeight / 2, 0],
    deckMaterial,
  );

  for (const x of [-beamX, beamX]) {
    addBox('Längsträger – Untergurt', [0.38, 0.06, length], [x, 3.43, 0], steelMaterial);
    addBox('Längsträger – Steg', [0.16, 0.24, length], [x, 3.58, 0], steelMaterial);
    addBox('Längsträger – Obergurt', [0.38, 0.06, length], [x, 3.73, 0], steelMaterial);
  }

  for (let z = -26; z <= 26; z += 4) {
    addBox('Querträger', [3.08, 0.2, 0.22], [0, 3.62, z], steelMaterial);
  }

  // Fugen und Markierungen liegen bündig auf der Lauffläche.
  for (let z = -25; z <= 25; z += 5) {
    addDeckDetail('Plattenstoß', 3.4, 0.025, 0, z, seamMaterial);
  }
  for (const x of [-1.83, 1.83]) {
    addDeckDetail('Längsmarkierung', 0.09, 57.6, x, 0, markingMaterial);
  }
  for (const z of [-28.5, 28.5]) {
    addDeckDetail('Treppenanschlussmarkierung', 3.4, 0.14, 0, z, markingMaterial);
  }

  // Optionale Kollisionsboxen für die Levelintegration, in lokalen Koordinaten.
  group.userData.colliders = [{
    type: 'box',
    center: [0, (deckY + deckBottom) / 2, 0],
    size: [width, deckY - deckBottom, length],
    walkable: true,
  }];

  // Die Stützen stehen in den Zwischenräumen zwischen Stationen und Quergängen.
  for (const z of [-17, -7, 7, 17]) {
    for (const x of [-beamX, beamX]) {
      const parts = [
        { name: 'Stützenfuß', size: [0.56, 0.12, 0.56], center: [x, 0.06, z] },
        { name: 'Stütze', size: [0.28, 3.18, 0.28], center: [x, 1.71, z] },
        { name: 'Stützenkopf', size: [0.36, 0.1, 0.46], center: [x, 3.35, z] },
      ];

      for (const { name, size, center } of parts) {
        addBox(name, size, center, steelMaterial);
        group.userData.colliders.push({ type: 'box', center, size, walkable: false });
      }
    }
  }

  return group;
}
window.RUECKLAUF_ASSETS.wartungssteg = createRuecklaufWartungssteg;
})();

// ---- stegtreppe.js (createRuecklaufStegtreppe) ----
(function () {
'use strict';
const THREE = window.THREE;
const WIDTH = 4;
const HEIGHT = 4;
const LENGTH = 10;
const STEP_COUNT = 20;
const STEP_RISE = HEIGHT / STEP_COUNT;
const STEP_RUN = LENGTH / STEP_COUNT;

function createStairGeometry() {
  const profile = new THREE.Shape();
  const start = -LENGTH / 2;

  profile.moveTo(start, 0);

  for (let step = 0; step < STEP_COUNT; step += 1) {
    const z = start + step * STEP_RUN;
    const y = (step + 1) * STEP_RISE;
    profile.lineTo(z, y);
    profile.lineTo(start + (step + 1) * STEP_RUN, y);
  }

  profile.lineTo(LENGTH / 2, 0);
  profile.closePath();

  const geometry = new THREE.ExtrudeGeometry(profile, {
    depth: WIDTH,
    bevelEnabled: false,
  });

  // Profilkoordinaten auf Z/Y abbilden und die Extrusion auf X zentrieren.
  geometry.rotateY(-Math.PI / 2);
  geometry.translate(WIDTH / 2, 0, 0);
  return geometry;
}

function createRampGeometry() {
  const x = WIDTH / 2;
  const z = LENGTH / 2;
  const geometry = new THREE.BufferGeometry();

  geometry.setAttribute(
    'position',
    new THREE.Float32BufferAttribute([
      -x, 0, -z,
       x, 0, -z,
      -x, HEIGHT, z,
       x, HEIGHT, z,
      -x, 0, z,
       x, 0, z,
    ], 3),
  );

  // Geschlossener Keil mit nach außen gerichteten Flächen.
  geometry.setIndex([
    0, 2, 1, 1, 2, 3, // Lauffläche
    0, 1, 4, 1, 5, 4, // Unterseite
    4, 5, 2, 5, 3, 2, // Stirnseite am Wartungssteg
    0, 4, 2,          // Linke Seite
    1, 3, 5,          // Rechte Seite
  ]);
  geometry.computeBoundingBox();
  geometry.computeBoundingSphere();

  return geometry;
}

function createRuecklaufStegtreppe(variant = 'a') {
  const stair = new THREE.Group();
  stair.name = 'RuecklaufStegtreppe';

  // a: Nordtreppe, Mittelpunkt bei Z = −34 m, Aufstieg nach +Z.
  // b: Südtreppe, Mittelpunkt bei Z = +34 m, Aufstieg nach −Z.
  // Die Platzierung in der Halle übernimmt der Aufrufer.
  if (variant === 'b') {
    stair.rotation.y = Math.PI;
  }

  const visuals = new THREE.Group();
  visuals.name = 'SichtbareStufen';
  visuals.userData.collidable = false;
  stair.add(visuals);

  const sideMaterial = new THREE.MeshStandardMaterial({
    color: 0x303a42,
    metalness: 0.45,
    roughness: 0.7,
  });
  const stepMaterial = new THREE.MeshStandardMaterial({
    color: 0x56616a,
    metalness: 0.35,
    roughness: 0.75,
  });
  const stripeMaterial = new THREE.MeshStandardMaterial({
    color: 0xd6d8cd,
    roughness: 0.92,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -1,
  });

  const steps = new THREE.Mesh(createStairGeometry(), [
    sideMaterial,
    stepMaterial,
  ]);
  steps.name = 'Treppenkörper';
  steps.userData.collidable = false;
  steps.castShadow = true;
  steps.receiveShadow = true;
  visuals.add(steps);

  const stripeGeometry = new THREE.PlaneGeometry(WIDTH - 0.24, 0.07);
  stripeGeometry.rotateX(-Math.PI / 2);

  for (let step = 0; step < STEP_COUNT; step += 1) {
    const stripe = new THREE.Mesh(stripeGeometry, stripeMaterial);
    stripe.name = `Stufenkante-${step + 1}`;
    stripe.position.set(
      0,
      (step + 1) * STEP_RISE,
      -LENGTH / 2 + step * STEP_RUN + 0.07,
    );
    stripe.userData.collidable = false;
    stripe.receiveShadow = true;
    visuals.add(stripe);
  }

  // Nur dieses Mesh als statischen Collider registrieren. Die Rampe liegt
  // unter den Tritten und schließt am Steg bündig auf Y = +4 m an.
  const ramp = new THREE.Mesh(
    createRampGeometry(),
    new THREE.MeshBasicMaterial({ visible: false }),
  );
  ramp.name = 'Kollisionsrampe';
  ramp.userData.collidable = true;
  ramp.userData.walkable = true;
  ramp.userData.static = true;
  stair.add(ramp);

  stair.userData.colliderName = ramp.name;
  return stair;
}
window.RUECKLAUF_ASSETS.stegtreppe = createRuecklaufStegtreppe;
})();

// ---- fundtafel.js (createRuecklaufFundtafel) ----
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

const WIDTH = 1536;
const HEIGHT = 448;
const CARD_WIDTH = 484;

const TEAMS = {
  west: {
    nameKey: 'models.fundtafel.team.west.name', deName: 'SAPHIR',
    sideKey: 'models.fundtafel.team.west.side', deSide: 'WEST',
    color: '#3562FF', symbol: 'diamond',
  },
  east: {
    nameKey: 'models.fundtafel.team.east.name', deName: 'SAFRAN',
    sideKey: 'models.fundtafel.team.east.side', deSide: 'OST',
    color: '#FFBD38', symbol: 'triangle',
  },
};

function teamName(team) {
  return i18nT(team.nameKey, null, team.deName);
}
function teamSide(team) {
  return i18nT(team.sideKey, null, team.deSide);
}

const SWITCH_STATES = {
  neutral: { labelKey: 'models.fundtafel.state.neutral', de: 'NEUTRAL', color: '#A4AFBD', symbol: 'circle' },
  open: { labelKey: 'models.fundtafel.state.open', de: 'OFFEN', color: '#A4AFBD', symbol: 'ring' },
  contested: { labelKey: 'models.fundtafel.state.contested', de: 'UMKÄMPFT', color: '#F1F5F9', symbol: 'cross' },
  west: { ...TEAMS.west, labelKey: 'models.fundtafel.state.west', de: 'SAPHIR · VERRIEGELT' },
  east: { ...TEAMS.east, labelKey: 'models.fundtafel.state.east', de: 'SAFRAN · VERRIEGELT' },
};

const STATIONS = [
  { key: 'north', de: 'NORD', icon: 'compass' },
  { key: 'middle', de: 'MITTE', icon: 'clock' },
  { key: 'south', de: 'SÜD', icon: 'tag' },
];

function makeDisplayCanvas() {
  const canvas = typeof document !== 'undefined'
    ? document.createElement('canvas')
    : typeof OffscreenCanvas !== 'undefined'
      ? new OffscreenCanvas(WIDTH, HEIGHT)
      : null;

  if (!canvas) {
    throw new Error('Die Fundtafel benötigt Canvas-2D-Unterstützung.');
  }

  canvas.width = WIDTH;
  canvas.height = HEIGHT;

  const context = canvas.getContext('2d');
  if (!context) {
    throw new Error('Der 2D-Kontext für die Fundtafel konnte nicht erstellt werden.');
  }

  return { canvas, context };
}

function fillRect(ctx, x, y, width, height, color) {
  ctx.fillStyle = color;
  ctx.fillRect(x, y, width, height);
}

function text(ctx, value, x, y, size, {
  color = '#F1F5F9',
  align = 'left',
  weight = 700,
  family = 'system-ui, sans-serif',
  maxWidth = WIDTH,
} = {}) {
  ctx.font = `${weight} ${size}px ${family}`;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.fillStyle = color;
  ctx.fillText(String(value), x, y, maxWidth);
}

function symbol(ctx, kind, x, y, radius, color) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(radius, radius);
  ctx.fillStyle = color;
  ctx.strokeStyle = color;
  ctx.lineWidth = 0.14;
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';
  ctx.beginPath();

  switch (kind) {
    case 'diamond':
      ctx.moveTo(0, -1);
      ctx.lineTo(0.86, 0);
      ctx.lineTo(0, 1);
      ctx.lineTo(-0.86, 0);
      ctx.closePath();
      ctx.fill();
      break;
    case 'triangle':
      ctx.moveTo(0, -1);
      ctx.lineTo(0.94, 0.78);
      ctx.lineTo(-0.94, 0.78);
      ctx.closePath();
      ctx.fill();
      break;
    case 'circle':
      ctx.arc(0, 0, 0.78, 0, Math.PI * 2);
      ctx.fill();
      break;
    case 'ring':
      ctx.arc(0, 0, 0.76, 0, Math.PI * 2);
      ctx.stroke();
      break;
    case 'cross':
      ctx.moveTo(-0.60, -0.60);
      ctx.lineTo(0.60, 0.60);
      ctx.moveTo(0.60, -0.60);
      ctx.lineTo(-0.60, 0.60);
      ctx.stroke();
      break;
    case 'compass':
      ctx.arc(0, 0, 0.79, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      for (let i = 0; i < 8; i += 1) {
        const angle = -Math.PI / 2 + i * Math.PI / 4;
        const length = i % 2 === 0 ? 1 : 0.27;
        const px = Math.cos(angle) * length;
        const py = Math.sin(angle) * length;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();
      ctx.fill();
      break;
    case 'clock':
      ctx.arc(0, 0, 0.86, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(0, -0.52);
      ctx.lineTo(0, 0);
      ctx.lineTo(0.39, 0.19);
      ctx.stroke();
      break;
    case 'tag':
      ctx.moveTo(-0.87, -0.37);
      ctx.lineTo(-0.50, -0.73);
      ctx.lineTo(0.84, -0.73);
      ctx.lineTo(0.84, 0.73);
      ctx.lineTo(-0.50, 0.73);
      ctx.lineTo(-0.87, 0.37);
      ctx.closePath();
      ctx.moveTo(-0.31, 0);
      ctx.arc(-0.46, 0, 0.15, 0, Math.PI * 2);
      ctx.stroke();
      break;
  }

  ctx.restore();
}

function drawScore(ctx, x, team, score) {
  fillRect(ctx, x, 78, CARD_WIDTH, 124, '#142033');
  fillRect(ctx, x, 78, CARD_WIDTH, 5, team.color);
  symbol(ctx, team.symbol, x + 57, 142, 27, team.color);
  text(ctx, teamSide(team), x + 105, 115, 20, { color: '#A4AFBD' });
  text(ctx, teamName(team), x + 105, 155, 35, { maxWidth: 155 });
  text(ctx, score, x + CARD_WIDTH - 24, 145, 64, {
    align: 'right',
    family: 'monospace',
    maxWidth: 176,
  });
}

function formatCountdown(seconds) {
  if (seconds === null) return '–:––';
  const minutes = Math.floor(seconds / 60);
  const remainder = seconds % 60;
  return `${String(minutes).padStart(2, '0')}:${String(remainder).padStart(2, '0')}`;
}

function drawDisplay(ctx, state) {
  fillRect(ctx, 0, 0, WIDTH, HEIGHT, '#0A101A');
  text(ctx, i18nT('models.fundtafel.title', null, 'FUNDTAFEL'), 24, 37, 38);
  text(ctx, i18nT('models.fundtafel.subtitle', null, 'RÜCKLAUF  /  GEPÄCKHALLE'), WIDTH - 24, 38, 22, {
    color: '#A4AFBD',
    align: 'right',
  });

  drawScore(ctx, 24, TEAMS.west, state.westScore);
  drawScore(ctx, 1028, TEAMS.east, state.eastScore);

  const centerX = WIDTH / 2;
  fillRect(ctx, 526, 78, CARD_WIDTH, 124, '#1B293B');
  text(ctx, i18nT('models.fundtafel.nextTick', null, 'NÄCHSTER TAKT IN'), centerX, 109, 23, {
    color: '#CED8E5',
    align: 'center',
  });
  text(ctx, formatCountdown(state.secondsToTick), centerX, 161, 61, {
    align: 'center',
    family: 'monospace',
    maxWidth: CARD_WIDTH - 48,
  });

  text(ctx, i18nT('models.fundtafel.switchStatus', null, 'WEICHENSTATUS'), 24, 229, 21, { color: '#A4AFBD' });

  STATIONS.forEach(({ key, de, icon }, index) => {
    const x = 24 + index * 502;
    const status = SWITCH_STATES[state[key]];

    fillRect(ctx, x, 251, CARD_WIDTH, 173, '#142033');
    fillRect(ctx, x + 18, 265, 60, 60, '#0A101A');
    symbol(ctx, icon, x + 48, 295, 22, '#E2E8F0');
    text(ctx, i18nT(`models.fundtafel.station.${key}`, null, de), x + 96, 295, 35);
    fillRect(ctx, x + 18, 339, CARD_WIDTH - 36, 2, '#344256');

    symbol(ctx, status.symbol, x + 48, 381, 19, status.color);
    text(ctx, i18nT(status.labelKey, null, status.de), x + 96, 381, 27, {
      maxWidth: CARD_WIDTH - 120,
    });
    fillRect(ctx, x, 419, CARD_WIDTH, 5, status.color);
  });
}

function validateScore(score) {
  if (!Number.isSafeInteger(score) || score < 0) {
    throw new RangeError('Punktestände müssen nichtnegative sichere Ganzzahlen sein.');
  }
}

function validateSwitch(value) {
  if (typeof value !== 'string'
    || !Object.prototype.hasOwnProperty.call(SWITCH_STATES, value)) {
    throw new RangeError('Weichenzustand: neutral, open, contested, west oder east.');
  }
}

/**
 * Doppelseitige Fundtafel (8 × 2,5 × 0,5 m).
 * Der Gruppenursprung liegt in der Gehäusemitte. Standardposition: (0, 8, 0)
 * über Station Mitte, mit lesbaren Anzeigen nach Norden und Süden.
 *
 * group.userData.setDisplay({ secondsToTick, scores, switches }) übernimmt
 * Werte aus der Spielsteuerung. Ausgelassene Felder bleiben unverändert.
 * secondsToTick: Restsekunden oder null; Anzeige rundet auf volle Sekunden auf.
 * scores: { west, east }
 * switches: { north, middle, south }, jeweils neutral/open/contested/west/east.
 *
 * group.userData.dispose() gibt die eigenen GPU-Ressourcen frei.
 */
function createRuecklaufFundtafel(variant = 'a') {
  const { canvas, context } = makeDisplayCanvas();
  const state = {
    secondsToTick: null,
    westScore: 0,
    eastScore: 0,
    north: 'neutral',
    middle: 'neutral',
    south: 'neutral',
  };

  drawDisplay(context, state);

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.minFilter = THREE.LinearMipmapLinearFilter;
  texture.magFilter = THREE.LinearFilter;
  texture.anisotropy = 4;

  const group = new THREE.Group();
  group.name = `RuecklaufFundtafel_${variant}`;
  group.position.set(0, 8, 0);

  const caseGeometry = new THREE.BoxGeometry(8, 2.5, 0.46);
  const caseMaterial = new THREE.MeshStandardMaterial({
    color: '#293343',
    roughness: 0.66,
    metalness: 0.32,
  });
  const enclosure = new THREE.Mesh(caseGeometry, caseMaterial);
  enclosure.name = 'Fundtafel_Gehäuse';
  group.add(enclosure);

  const backingGeometry = new THREE.BoxGeometry(7.86, 2.38, 0.024);
  const backingMaterial = new THREE.MeshStandardMaterial({
    color: '#141B25',
    roughness: 0.72,
    metalness: 0.18,
  });
  const screenGeometry = new THREE.PlaneGeometry(7.68, 2.24);
  const screenMaterial = new THREE.MeshBasicMaterial({
    map: texture,
    toneMapped: false,
  });

  for (const side of [-1, 1]) {
    const direction = side < 0 ? 'Nord' : 'Süd';
    const backing = new THREE.Mesh(backingGeometry, backingMaterial);
    backing.name = `Fundtafel_Rahmen_${direction}`;
    backing.position.z = side * 0.236;
    group.add(backing);

    const screen = new THREE.Mesh(screenGeometry, screenMaterial);
    screen.name = `Fundtafel_Anzeige_${direction}`;
    screen.position.z = side * 0.25;
    screen.rotation.y = side < 0 ? Math.PI : 0;
    group.add(screen);
  }

  let disposed = false;
  let lastLang = i18nLang();

  group.userData.setDisplay = ({
    secondsToTick = state.secondsToTick,
    scores: { west = state.westScore, east = state.eastScore } = {},
    switches: {
      north = state.north,
      middle = state.middle,
      south = state.south,
    } = {},
  } = {}) => {
    if (disposed) throw new Error('Die Fundtafel wurde bereits freigegeben.');

    if (secondsToTick !== null
      && (!Number.isFinite(secondsToTick) || secondsToTick < 0)) {
      throw new RangeError('Die Restzeit muss nichtnegativ und endlich oder null sein.');
    }
    validateScore(west);
    validateScore(east);
    validateSwitch(north);
    validateSwitch(middle);
    validateSwitch(south);

    const next = {
      secondsToTick: secondsToTick === null ? null : Math.ceil(secondsToTick),
      westScore: west,
      eastScore: east,
      north,
      middle,
      south,
    };

    const lang = i18nLang();
    const unchanged = Object.keys(next).every((key) => next[key] === state[key]);
    if (unchanged && lang === lastLang) return;
    lastLang = lang;

    Object.assign(state, next);
    drawDisplay(context, state);
    texture.needsUpdate = true;
  };

  // Sprachwechsel: aktuellen Stand mit neuer Sprache neu zeichnen.
  const onLangChange = () => {
    if (disposed) return;
    drawDisplay(context, state);
    texture.needsUpdate = true;
  };
  if (typeof window !== 'undefined' && window.I18N && window.I18N.onChange) {
    window.I18N.onChange(onLangChange);
  }

  group.userData.dispose = () => {
    if (disposed) return;
    disposed = true;
    if (typeof window !== 'undefined' && window.I18N && window.I18N.offChange) {
      window.I18N.offChange(onLangChange);
    }
    texture.dispose();
    screenMaterial.dispose();
    screenGeometry.dispose();
    backingMaterial.dispose();
    backingGeometry.dispose();
    caseMaterial.dispose();
    caseGeometry.dispose();
  };

  return group;
}
window.RUECKLAUF_ASSETS.fundtafel = createRuecklaufFundtafel;
})();

// ---- gepaeckkarren.js (createGepaeckkarren) ----
(function () {
'use strict';
const THREE = window.THREE;
// Gepäckkarren – Set-Dressing für Rücklauf.
// Variante a: Karre 1.8×0.9 mit zwei Koffern; b: Karre mit Gepäckstapel
// (drei Koffer + Bänder); c: leere Karre mit Gitteraufbau. Höhe ≤ 1.3 m.
function createGepaeckkarren(variant = 'a') {
  const key = String(variant);
  const group = new THREE.Group();
  group.name = 'Gepaeckkarren_' + key;

  let seed = 40813;
  for (let i = 0; i < key.length; i++) seed = Math.imul(seed ^ key.charCodeAt(i), 16777619);
  function hash(n) {
    n = Math.imul(n ^ (n >>> 16), 0x7feb352d);
    n = Math.imul(n ^ (n >>> 15), 0x846ca68b);
    return ((n ^ (n >>> 16)) >>> 0) / 4294967296;
  }
  let idx = 0;
  const rnd = () => hash(seed + ++idx);
  const range = (a, b) => a + (b - a) * rnd();

  const size = 128;
  function matTex(name, color, stain, roughness, metalness) {
    const px = new Uint8Array(size * size * 4);
    const base = new THREE.Color(color);
    const st = new THREE.Color(stain);
    for (let y = 0; y < size; y++) {
      for (let x = 0; x < size; x++) {
        const u = x / size, v = y / size;
        const grain = hash(13 ^ (Math.floor(v * 22) * size + Math.floor(u * 6)));
        const blotch = hash(71 ^ (Math.floor(v * 7) * size + Math.floor(u * 7)));
        const wear = Math.min(1, Math.max(0, grain * 0.5 + blotch * 0.5 - 0.36));
        const c = base.clone().lerp(st, wear);
        c.convertLinearToSRGB();
        const i = (y * size + x) * 4;
        px[i] = Math.round(c.r * 255); px[i + 1] = Math.round(c.g * 255);
        px[i + 2] = Math.round(c.b * 255); px[i + 3] = 255;
      }
    }
    const tex = new THREE.DataTexture(px, size, size);
    tex.name = name + '_' + key;
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
    tex.magFilter = THREE.LinearFilter;
    tex.minFilter = THREE.LinearMipmapLinearFilter;
    tex.generateMipmaps = true;
    tex.needsUpdate = true;
    return new THREE.MeshStandardMaterial({ name, map: tex, roughness, metalness });
  }

  const steel = matTex('Karren_Stahl', 0x5a646e, 0x3c3a36, 0.7, 0.5);
  const chrome = matTex('Karren_Chrom', 0x9aa4ad, 0x5c564e, 0.4, 0.7);
  const leather = matTex('Koffer_Leder', 0x6e4a30, 0x3e2c1e, 0.9, 0);
  const leatherDark = matTex('Koffer_Dunkel', 0x46342a, 0x2c211a, 0.92, 0);
  const canvasBag = matTex('Tasche_Leinwand', 0x7c7258, 0x4c4636, 0.95, 0);
  const rubber = new THREE.MeshStandardMaterial({ name: 'Rad_Gummi', color: 0x2a2724, roughness: 0.95 });
  const teamBlue = matTex('Band_Saphir', 0x3562FF, 0x24407e, 0.85, 0);
  const teamGold = matTex('Band_Safran', 0xFFBD38, 0x8a6a26, 0.85, 0);

  function mesh(name, geo, m) {
    const o = new THREE.Mesh(geo, m);
    o.name = name;
    o.castShadow = true;
    o.receiveShadow = true;
    group.add(o);
    return o;
  }

  // Grundgestell: Rahmen 1.8 × 0.9 auf vier Rädern
  const deck = mesh('Plattform', new THREE.BoxGeometry(1.8, 0.08, 0.9), steel);
  deck.position.y = 0.32;
  for (const sx of [-0.78, 0.78]) {
    const rail = mesh('Rahmen', new THREE.BoxGeometry(0.06, 0.14, 0.9), steel);
    rail.position.set(sx, 0.26, 0);
  }
  const wheelGeo = new THREE.CylinderGeometry(0.16, 0.16, 0.09, 12);
  for (const sx of [-0.72, 0.72]) {
    for (const sz of [-0.36, 0.36]) {
      const w = mesh('Rad', wheelGeo, rubber);
      w.rotation.x = Math.PI / 2;
      w.position.set(sx, 0.16, sz);
      const hub = mesh('Nabe', new THREE.CylinderGeometry(0.05, 0.05, 0.11, 8), chrome);
      hub.rotation.x = Math.PI / 2;
      hub.position.set(sx, 0.16, sz);
    }
  }
  // Schubbügel
  const handleGeo = new THREE.CylinderGeometry(0.03, 0.03, 0.9, 6);
  for (const sz of [-0.32, 0.32]) {
    const h = mesh('Schubbügel', handleGeo, chrome);
    h.rotation.x = Math.PI / 2 - 0.5;
    h.position.set(-0.95, 0.62, sz);
  }
  const grip = mesh('Griff', new THREE.CylinderGeometry(0.035, 0.035, 0.7, 6), rubber);
  grip.rotation.x = Math.PI / 2;
  grip.position.set(-1.14, 0.82, 0);

  function suitcase(x, y, z, w, h, d, m, yaw) {
    const s = new THREE.Group();
    s.position.set(x, y, z);
    s.rotation.y = yaw;
    const body = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m);
    body.castShadow = true; body.receiveShadow = true;
    s.add(body);
    for (const sx of [-w * 0.3, w * 0.3]) {
      const strap = new THREE.Mesh(new THREE.BoxGeometry(0.04, h + 0.02, d + 0.02), steel);
      strap.position.x = sx;
      s.add(strap);
    }
    const latch = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.05, 0.03), chrome);
    latch.position.set(0, h * 0.15, d / 2 + 0.01);
    s.add(latch);
    group.add(s);
    return s;
  }

  if (key === 'a') {
    suitcase(-0.35, 0.52, 0, 0.7, 0.34, 0.5, leather, 0.06);
    suitcase(0.42, 0.48, 0.08, 0.55, 0.42, 0.42, leatherDark, -0.1);
  } else if (key === 'b') {
    suitcase(-0.5, 0.5, 0, 0.62, 0.3, 0.46, leatherDark, 0.05);
    suitcase(-0.48, 0.79, 0.02, 0.55, 0.28, 0.4, leather, -0.08);
    suitcase(0.4, 0.53, -0.05, 0.6, 0.36, 0.44, canvasBag, 0.12);
    const band = mesh('Gepäckband', new THREE.BoxGeometry(1.7, 0.02, 0.05), teamBlue);
    band.position.set(0, 0.95, 0);
    band.rotation.z = 0.03;
  } else {
    // Leere Karre mit Gitteraufbau
    for (const sx of [-0.85, 0.85]) {
      const end = mesh('Gitterseite', new THREE.BoxGeometry(0.05, 0.5, 0.9), steel);
      end.position.set(sx, 0.6, 0);
    }
    for (let i = 0; i < 6; i++) {
      const bar = mesh('Gitterstab', new THREE.BoxGeometry(1.75, 0.03, 0.03), chrome);
      bar.position.set(0, 0.42 + i * 0.1, 0);
    }
    const tag = mesh('Gepäcketikett', new THREE.BoxGeometry(0.16, 0.22, 0.02), teamGold);
    tag.position.set(-0.9, 0.85, 0.3);
    tag.rotation.z = 0.4;
  }

  group.updateMatrixWorld(true);
  return group;
}
window.RUECKLAUF_ASSETS.gepaeckkarren = createGepaeckkarren;
})();

// ---- schildgantry.js (createSchildgantry) ----
(function () {
'use strict';
const THREE = window.THREE;
// Schild-Gantry – Set-Dressing für Rücklauf. Zwei Pfosten (H 3.4) überspannen
// ~6 m, dazwischen hängt eine Bahnhofstafel. Variante a: volle Tafel
// „GLEIS 3 · RÜCKLAUF“; b: zwei kleinere Schilder schräg aufgehängt;
// c: hängendes Uhrzeiger-Schild. Top 3.4.
function createSchildgantry(variant = 'a') {
  const key = String(variant);
  const group = new THREE.Group();
  group.name = 'Schildgantry_' + key;

  let seed = 62017;
  for (let i = 0; i < key.length; i++) seed = Math.imul(seed ^ key.charCodeAt(i), 16777619);
  function hash(n) {
    n = Math.imul(n ^ (n >>> 16), 0x7feb352d);
    n = Math.imul(n ^ (n >>> 15), 0x846ca68b);
    return ((n ^ (n >>> 16)) >>> 0) / 4294967296;
  }
  let idx = 0;
  const rnd = () => hash(seed + ++idx);
  const range = (a, b) => a + (b - a) * rnd();

  const size = 128;
  function matTex(name, color, stain, roughness, metalness) {
    const px = new Uint8Array(size * size * 4);
    const base = new THREE.Color(color);
    const st = new THREE.Color(stain);
    for (let y = 0; y < size; y++) {
      for (let x = 0; x < size; x++) {
        const u = x / size, v = y / size;
        const grain = hash(29 ^ (Math.floor(v * 24) * size + Math.floor(u * 6)));
        const blotch = hash(83 ^ (Math.floor(v * 7) * size + Math.floor(u * 7)));
        const wear = Math.min(1, Math.max(0, grain * 0.5 + blotch * 0.5 - 0.36));
        const c = base.clone().lerp(st, wear);
        c.convertLinearToSRGB();
        const i = (y * size + x) * 4;
        px[i] = Math.round(c.r * 255); px[i + 1] = Math.round(c.g * 255);
        px[i + 2] = Math.round(c.b * 255); px[i + 3] = 255;
      }
    }
    const tex = new THREE.DataTexture(px, size, size);
    tex.name = name + '_' + key;
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
    tex.magFilter = THREE.LinearFilter;
    tex.minFilter = THREE.LinearMipmapLinearFilter;
    tex.generateMipmaps = true;
    tex.needsUpdate = true;
    return new THREE.MeshStandardMaterial({ name, map: tex, roughness, metalness });
  }

  const steel = matTex('Gantry_Stahl', 0x515c66, 0x3a3630, 0.65, 0.55);
  const ivory = matTex('Tafel_Elfenbein', 0xd9d2bd, 0x8f8874, 0.85, 0);
  const darkPanel = matTex('Tafel_Dunkel', 0x2c3640, 0x1e242b, 0.8, 0.1);
  const teamBlue = matTex('Akzent_Saphir', 0x3562FF, 0x24407e, 0.8, 0);
  const teamGold = matTex('Akzent_Safran', 0xFFBD38, 0x8a6a26, 0.8, 0);
  const chainMat = new THREE.MeshStandardMaterial({ name: 'Kette', color: 0x6a6f74, roughness: 0.5, metalness: 0.7 });

  function mesh(name, geo, m) {
    const o = new THREE.Mesh(geo, m);
    o.name = name;
    o.castShadow = true;
    o.receiveShadow = true;
    group.add(o);
    return o;
  }

  const SPAN = 6.0;
  const postH = 3.4;
  const postGeo = new THREE.CylinderGeometry(0.11, 0.14, postH, 8);
  for (const sx of [-SPAN / 2, SPAN / 2]) {
    const p = mesh('Pfosten', postGeo, steel);
    p.position.set(sx, postH / 2, 0);
    const foot = mesh('Fußplatte', new THREE.BoxGeometry(0.4, 0.1, 0.4), steel);
    foot.position.set(sx, 0.05, 0);
    const cap = mesh('Pfostenkappe', new THREE.SphereGeometry(0.13, 8, 6), steel);
    cap.position.set(sx, postH + 0.05, 0);
  }
  // Traverse
  const beam = mesh('Traverse', new THREE.BoxGeometry(SPAN + 0.3, 0.14, 0.14), steel);
  beam.position.y = postH - 0.1;

  function hangSign(x, y, w, h, faceMat, accent) {
    const s = new THREE.Group();
    s.position.set(x, y, 0);
    const board = new THREE.Mesh(new THREE.BoxGeometry(w, h, 0.06), faceMat);
    board.castShadow = true; board.receiveShadow = true;
    s.add(board);
    const stripe = new THREE.Mesh(new THREE.BoxGeometry(w + 0.02, h * 0.16, 0.07), accent);
    stripe.position.y = -h * 0.3;
    s.add(stripe);
    // zwei Ketten zur Traverse (Traverse liegt lokal bei y = postH - 0.1 - y)
    const beamY = postH - 0.1 - y;
    const chainLen = Math.max(0.15, beamY - h / 2);
    for (const sx of [-w * 0.35, w * 0.35]) {
      const chain = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, chainLen, 5), chainMat);
      chain.position.set(sx, h / 2 + chainLen / 2, 0);
      s.add(chain);
    }
    group.add(s);
    return s;
  }

  if (key === 'a') {
    const sign = hangSign(0, 2.5, 3.4, 0.85, ivory, teamBlue);
    // Ziffern-Andeutung: drei dunkle Felder auf der Tafel
    for (let i = -1; i <= 1; i++) {
      const field = new THREE.Mesh(new THREE.BoxGeometry(0.8, 0.4, 0.02), darkPanel);
      field.position.set(i * 1.05, 0.08, 0.045);
      sign.add(field);
    }
  } else if (key === 'b') {
    const s1 = hangSign(-1.7, 2.55, 1.9, 0.6, darkPanel, teamGold);
    s1.rotation.z = 0.05;
    const s2 = hangSign(1.7, 2.45, 1.7, 0.55, ivory, teamBlue);
    s2.rotation.z = -0.07;
  } else {
    // Rund Schild mit Uhrmotiv
    const sign = new THREE.Group();
    sign.position.set(0, 2.5, 0);
    const disc = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.55, 0.08, 18), ivory);
    disc.rotation.x = Math.PI / 2;
    disc.castShadow = true;
    sign.add(disc);
    const rim = new THREE.Mesh(new THREE.TorusGeometry(0.55, 0.045, 6, 18), teamGold);
    rim.position.z = 0.01;
    sign.add(rim);
    const hand = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.38, 0.03), darkPanel);
    hand.position.set(0, 0.14, 0.06);
    sign.add(hand);
    const hand2 = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.26, 0.03), darkPanel);
    hand2.rotation.z = -1.1;
    hand2.position.set(0.1, 0.05, 0.06);
    sign.add(hand2);
    group.add(sign);
    for (const sx of [-0.3, 0.3]) {
      const chain = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 0.55, 5), chainMat);
      chain.position.set(sx, 3.05, 0);
      group.add(chain);
    }
  }

  group.updateMatrixWorld(true);
  return group;
}
window.RUECKLAUF_ASSETS.schildgantry = createSchildgantry;
})();

// ---- suenderuhr.js (createSuenderuhr) ----
(function () {
'use strict';
const THREE = window.THREE;
// Sündenuhr – Hero-Landmarke für Rücklauf. Freistehende Standuhr-Säule
// (H ~3.6) mit doppeltem Ziffernblatt (r 0.75) auf sokkelartiger Basis.
// Variante a: ivory-blatt mit dunklen Zeigern; b: dunkles Blatt mit
// goldenen Zeigern (Ost-/West-Variante wahlweise im Level gemischt).
function createSuenderuhr(variant = 'a') {
  const key = String(variant);
  const group = new THREE.Group();
  group.name = 'Suenderuhr_' + key;

  let seed = 88241;
  for (let i = 0; i < key.length; i++) seed = Math.imul(seed ^ key.charCodeAt(i), 16777619);
  function hash(n) {
    n = Math.imul(n ^ (n >>> 16), 0x7feb352d);
    n = Math.imul(n ^ (n >>> 15), 0x846ca68b);
    return ((n ^ (n >>> 16)) >>> 0) / 4294967296;
  }
  let idx = 0;
  const rnd = () => hash(seed + ++idx);

  const size = 128;
  function matTex(name, color, stain, roughness, metalness) {
    const px = new Uint8Array(size * size * 4);
    const base = new THREE.Color(color);
    const st = new THREE.Color(stain);
    for (let y = 0; y < size; y++) {
      for (let x = 0; x < size; x++) {
        const u = x / size, v = y / size;
        const grain = hash(17 ^ (Math.floor(v * 26) * size + Math.floor(u * 6)));
        const blotch = hash(79 ^ (Math.floor(v * 7) * size + Math.floor(u * 7)));
        const wear = Math.min(1, Math.max(0, grain * 0.5 + blotch * 0.5 - 0.38));
        const c = base.clone().lerp(st, wear);
        c.convertLinearToSRGB();
        const i = (y * size + x) * 4;
        px[i] = Math.round(c.r * 255); px[i + 1] = Math.round(c.g * 255);
        px[i + 2] = Math.round(c.b * 255); px[i + 3] = 255;
      }
    }
    const tex = new THREE.DataTexture(px, size, size);
    tex.name = name + '_' + key;
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
    tex.magFilter = THREE.LinearFilter;
    tex.minFilter = THREE.LinearMipmapLinearFilter;
    tex.generateMipmaps = true;
    tex.needsUpdate = true;
    return new THREE.MeshStandardMaterial({ name, map: tex, roughness, metalness });
  }

  const stone = matTex('Saeule_Stein', 0x8d8577, 0x5a544a, 0.9, 0);
  const brass = matTex('Messing', 0xb08a3e, 0x5c4526, 0.5, 0.7);
  const darkWood = matTex('Gehaeuse_Nussbaum', 0x4c3826, 0x2e2318, 0.85, 0);
  const faceIvory = matTex('Ziffernblatt_Ivory', 0xd9d2bd, 0x9a927c, 0.8, 0);
  const faceDark = matTex('Ziffernblatt_Nacht', 0x242c34, 0x171d23, 0.75, 0.1);
  const handMat = key === 'a'
    ? new THREE.MeshStandardMaterial({ name: 'Zeiger_Dunkel', color: 0x1e242b, roughness: 0.6, metalness: 0.3 })
    : new THREE.MeshStandardMaterial({ name: 'Zeiger_Gold', color: 0xd4af5a, roughness: 0.4, metalness: 0.7 });
  const faceMat = key === 'a' ? faceIvory : faceDark;

  function mesh(name, geo, m) {
    const o = new THREE.Mesh(geo, m);
    o.name = name;
    o.castShadow = true;
    o.receiveShadow = true;
    group.add(o);
    return o;
  }

  // Sockel: drei abgestufte Blöcke
  mesh('Sockelstufe1', new THREE.BoxGeometry(1.5, 0.25, 1.5), stone).position.y = 0.125;
  mesh('Sockelstufe2', new THREE.BoxGeometry(1.2, 0.22, 1.2), stone).position.y = 0.36;
  mesh('Sockelstufe3', new THREE.BoxGeometry(0.95, 0.18, 0.95), stone).position.y = 0.56;

  // Schaft: gedrungene Säule bis 2.9
  const shaft = mesh('Schaft', new THREE.CylinderGeometry(0.3, 0.38, 2.2, 10), darkWood);
  shaft.position.y = 0.65 + 1.1;
  for (const y of [0.75, 1.7, 2.75]) {
    const ring = mesh('Schaftreif', new THREE.TorusGeometry(0.33, 0.035, 6, 14), brass);
    ring.rotation.x = Math.PI / 2;
    ring.position.y = y;
  }
  // Kanellen andeutung: vier schmale Streben
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2 + Math.PI / 4;
    const flute = mesh('Kannelierung', new THREE.BoxGeometry(0.05, 2.0, 0.05), darkWood);
    flute.position.set(Math.cos(a) * 0.33, 1.75, Math.sin(a) * 0.33);
  }

  // Kopfgehäuse
  const head = mesh('Uhrenkopf', new THREE.BoxGeometry(1.7, 1.7, 0.55), darkWood);
  head.position.y = 2.95 + 0.55;
  const cornice = mesh('Hauptkranz', new THREE.BoxGeometry(1.9, 0.14, 0.7), stone);
  cornice.position.y = 2.95 + 1.45;
  const finial = mesh('Aufsatz', new THREE.ConeGeometry(0.22, 0.5, 8), brass);
  finial.position.y = 2.95 + 1.75;

  // Ziffernblatt doppelseitig (+Z / −Z)
  const faceGeo = new THREE.CylinderGeometry(0.75, 0.75, 0.06, 24);
  const rimGeo = new THREE.TorusGeometry(0.75, 0.05, 6, 24);
  for (const side of [1, -1]) {
    const f = mesh('Ziffernblatt', faceGeo, faceMat);
    f.rotation.x = Math.PI / 2;
    f.position.set(0, 3.5, side * 0.3);
    const rim = mesh('Blattrand', rimGeo, brass);
    rim.position.set(0, 3.5, side * 0.3);
    // Stundenmarken
    for (let h = 0; h < 12; h++) {
      const a = (h / 12) * Math.PI * 2;
      const mark = mesh('Stundenmarke', new THREE.BoxGeometry(0.05, 0.14, 0.02), handMat);
      mark.position.set(Math.sin(a) * 0.6, 3.5 + Math.cos(a) * 0.6, side * 0.34);
      mark.rotation.z = -a;
    }
    // Zeiger (fixiert auf ~10:09 – klassische Uhrwerkpose)
    const minute = mesh('Minutenzeiger', new THREE.BoxGeometry(0.045, 0.62, 0.025), handMat);
    minute.position.set(side * -0.16, 3.5 + 0.14, side * 0.36);
    minute.rotation.z = side * -1.05;
    const hour = mesh('Stundenzeiger', new THREE.BoxGeometry(0.055, 0.4, 0.025), handMat);
    hour.position.set(side * -0.1, 3.5 + 0.1, side * 0.37);
    hour.rotation.z = side * 1.05;
    const pin = mesh('Zeigerstift', new THREE.SphereGeometry(0.05, 8, 6), brass);
    pin.position.set(0, 3.5, side * 0.38);
  }

  // Pendelfenster andeutung: dunkler Schlitz im Schaft
  const window_ = mesh('Pendelfenster', new THREE.BoxGeometry(0.3, 0.9, 0.06), faceDark);
  window_.position.set(0, 1.8, 0.36);
  const pendulum = mesh('Pendel', new THREE.BoxGeometry(0.06, 0.55, 0.02), brass);
  pendulum.position.set(0, 1.85, 0.4);
  const bob = mesh('Pendelgewicht', new THREE.CylinderGeometry(0.11, 0.11, 0.04, 12), brass);
  bob.rotation.x = Math.PI / 2;
  bob.position.set(0, 1.55, 0.4);

  group.updateMatrixWorld(true);
  return group;
}
window.RUECKLAUF_ASSETS.suenderuhr = createSuenderuhr;
})();

// ---- hallenbank.js (createHallenbank) ----
(function () {
'use strict';
const THREE = window.THREE;
// Hallenbank – Set-Dressing für Rücklauf. 2,4-m-Bank, Sitzhöhe 0.45.
// Variante a: mit Lehne; b: ohne Lehne (Hocker-Bank); c: mit Team-Akzent
// (Saphir-Band auf der Sitzfläche). Stahlrohrgestell, Holzlatten.
function createHallenbank(variant = 'a') {
  const key = String(variant);
  const group = new THREE.Group();
  group.name = 'Hallenbank_' + key;

  let seed = 33107;
  for (let i = 0; i < key.length; i++) seed = Math.imul(seed ^ key.charCodeAt(i), 16777619);
  function hash(n) {
    n = Math.imul(n ^ (n >>> 16), 0x7feb352d);
    n = Math.imul(n ^ (n >>> 15), 0x846ca68b);
    return ((n ^ (n >>> 16)) >>> 0) / 4294967296;
  }
  let idx = 0;
  const rnd = () => hash(seed + ++idx);

  const size = 128;
  function matTex(name, color, stain, roughness, metalness) {
    const px = new Uint8Array(size * size * 4);
    const base = new THREE.Color(color);
    const st = new THREE.Color(stain);
    for (let y = 0; y < size; y++) {
      for (let x = 0; x < size; x++) {
        const u = x / size, v = y / size;
        const grain = hash(11 ^ (Math.floor(v * 22) * size + Math.floor(u * 5)));
        const blotch = hash(73 ^ (Math.floor(v * 6) * size + Math.floor(u * 6)));
        const wear = Math.min(1, Math.max(0, grain * 0.5 + blotch * 0.55 - 0.34));
        const c = base.clone().lerp(st, wear);
        c.convertLinearToSRGB();
        const i = (y * size + x) * 4;
        px[i] = Math.round(c.r * 255); px[i + 1] = Math.round(c.g * 255);
        px[i + 2] = Math.round(c.b * 255); px[i + 3] = 255;
      }
    }
    const tex = new THREE.DataTexture(px, size, size);
    tex.name = name + '_' + key;
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
    tex.magFilter = THREE.LinearFilter;
    tex.minFilter = THREE.LinearMipmapLinearFilter;
    tex.generateMipmaps = true;
    tex.needsUpdate = true;
    return new THREE.MeshStandardMaterial({ name, map: tex, roughness, metalness });
  }

  const wood = matTex('Bank_Holz', 0x7c6244, 0x4a3a28, 0.92, 0);
  const woodDark = matTex('Bank_Holz_Dunkel', 0x5c4832, 0x3a2e20, 0.95, 0);
  const steel = matTex('Bank_Stahl', 0x565f68, 0x3c3a36, 0.7, 0.5);
  const teamBlue = matTex('Akzent_Saphir', 0x3562FF, 0x24407e, 0.85, 0);

  function mesh(name, geo, m) {
    const o = new THREE.Mesh(geo, m);
    o.name = name;
    o.castShadow = true;
    o.receiveShadow = true;
    group.add(o);
    return o;
  }

  const L = 2.4;
  const withBack = key !== 'b';
  const seatY = 0.45;

  // Seitliche Stahlrohrgestelle (zwei pro Seite)
  const legGeo = new THREE.CylinderGeometry(0.035, 0.035, seatY, 6);
  for (const sx of [-L / 2 + 0.15, L / 2 - 0.15]) {
    for (const sz of [-0.2, 0.2]) {
      const leg = mesh('Bein', legGeo, steel);
      leg.position.set(sx, seatY / 2, sz);
    }
    const foot = mesh('Fuß', new THREE.BoxGeometry(0.1, 0.03, 0.5), steel);
    foot.position.set(sx, 0.015, 0);
  }
  // Längsträger
  for (const sz of [-0.2, 0.2]) {
    const rail = mesh('Laengertraeger', new THREE.BoxGeometry(L, 0.06, 0.06), steel);
    rail.position.set(0, seatY - 0.05, sz);
  }

  // Sitzlatten (4 quer)
  const slatGeo = new THREE.BoxGeometry(L, 0.045, 0.13);
  for (let i = 0; i < 4; i++) {
    const slat = mesh('Sitzlatte', slatGeo, i % 2 ? woodDark : wood);
    slat.position.set(0, seatY + 0.02, -0.195 + i * 0.13);
  }

  if (withBack) {
    // Lehne: zwei Streben + zwei Latten, leicht zurückgelehnt
    for (const sx of [-L / 2 + 0.15, L / 2 - 0.15]) {
      const post = mesh('Lehnenstrebe', new THREE.CylinderGeometry(0.03, 0.03, 0.55, 6), steel);
      post.position.set(sx, seatY + 0.25, -0.24);
      post.rotation.x = 0.18;
    }
    for (let i = 0; i < 2; i++) {
      const slat = mesh('lehnenlatte', new THREE.BoxGeometry(L, 0.12, 0.04), i ? wood : woodDark);
      slat.position.set(0, seatY + 0.28 + i * 0.18, -0.27 - i * 0.035);
      slat.rotation.x = 0.18;
    }
  } else {
    // Querstrebe als Fußablage
    const bar = mesh('Fussablage', new THREE.CylinderGeometry(0.03, 0.03, L - 0.3, 6), steel);
    bar.rotation.z = Math.PI / 2;
    bar.position.set(0, 0.18, 0.1);
  }

  if (key === 'c') {
    const band = mesh('Teamband', new THREE.BoxGeometry(L, 0.02, 0.06), teamBlue);
    band.position.set(0, seatY + 0.05, 0.19);
  }

  group.updateMatrixWorld(true);
  return group;
}
window.RUECKLAUF_ASSETS.hallenbank = createHallenbank;
})();

// ---- planencluster.js (createPlanencluster) ----
(function () {
'use strict';
const THREE = window.THREE;
// Planencluster – Set-Dressing für Rücklauf. Palette mit Kisten, darüber
// eine Plane; Fußabdruck ~2.6 × 1.8, Höhe ≤ 1.3. Variante a: volle Plane;
// b: Plane zur Seite geschoben, Kisten sichtbar; c: nur Kistenstapel +
// rolled-up Plane.
function createPlanencluster(variant = 'a') {
  const key = String(variant);
  const group = new THREE.Group();
  group.name = 'Planencluster_' + key;

  let seed = 55927;
  for (let i = 0; i < key.length; i++) seed = Math.imul(seed ^ key.charCodeAt(i), 16777619);
  function hash(n) {
    n = Math.imul(n ^ (n >>> 16), 0x7feb352d);
    n = Math.imul(n ^ (n >>> 15), 0x846ca68b);
    return ((n ^ (n >>> 16)) >>> 0) / 4294967296;
  }
  let idx = 0;
  const rnd = () => hash(seed + ++idx);
  const range = (a, b) => a + (b - a) * rnd();

  const size = 128;
  function matTex(name, color, stain, roughness, metalness) {
    const px = new Uint8Array(size * size * 4);
    const base = new THREE.Color(color);
    const st = new THREE.Color(stain);
    for (let y = 0; y < size; y++) {
      for (let x = 0; x < size; x++) {
        const u = x / size, v = y / size;
        const grain = hash(19 ^ (Math.floor(v * 24) * size + Math.floor(u * 6)));
        const blotch = hash(89 ^ (Math.floor(v * 7) * size + Math.floor(u * 7)));
        const wear = Math.min(1, Math.max(0, grain * 0.5 + blotch * 0.5 - 0.36));
        const c = base.clone().lerp(st, wear);
        c.convertLinearToSRGB();
        const i = (y * size + x) * 4;
        px[i] = Math.round(c.r * 255); px[i + 1] = Math.round(c.g * 255);
        px[i + 2] = Math.round(c.b * 255); px[i + 3] = 255;
      }
    }
    const tex = new THREE.DataTexture(px, size, size);
    tex.name = name + '_' + key;
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
    tex.magFilter = THREE.LinearFilter;
    tex.minFilter = THREE.LinearMipmapLinearFilter;
    tex.generateMipmaps = true;
    tex.needsUpdate = true;
    return new THREE.MeshStandardMaterial({ name, map: tex, roughness, metalness });
  }

  const palletWood = matTex('Palette_Holz', 0x8a7050, 0x4c3c28, 0.95, 0);
  const crateWood = matTex('Kiste_Holz', 0x9a7f5c, 0x584430, 0.92, 0);
  const tarpOlive = matTex('Plane_Oliv', 0x5c6247, 0x3a3d2c, 0.95, 0);
  const tarpStripe = matTex('Plane_Streifen', 0x7a7460, 0x4a4638, 0.95, 0);
  const strap = matTex('Zurrband', 0x3f4a55, 0x2a3038, 0.9, 0);
  const steel = matTex('Beschlag', 0x5a646e, 0x3c3a36, 0.7, 0.5);

  function mesh(name, geo, m) {
    const o = new THREE.Mesh(geo, m);
    o.name = name;
    o.castShadow = true;
    o.receiveShadow = true;
    group.add(o);
    return o;
  }

  function pallet(x, z, yaw) {
    const p = new THREE.Group();
    p.position.set(x, 0, z);
    p.rotation.y = yaw;
    for (const sx of [-0.5, 0, 0.5]) {
      const bearer = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.1, 1.0), palletWood);
      bearer.position.set(sx, 0.05, 0);
      bearer.castShadow = true; bearer.receiveShadow = true;
      p.add(bearer);
    }
    for (let i = 0; i < 5; i++) {
      const slat = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.035, 0.15), palletWood);
      slat.position.set(0, 0.115, -0.4 + i * 0.2);
      slat.castShadow = true; slat.receiveShadow = true;
      p.add(slat);
    }
    group.add(p);
    return p;
  }

  function crate(x, y, z, w, h, d, yaw, m) {
    const c = mesh('Kiste', new THREE.BoxGeometry(w, h, d), m || crateWood);
    c.position.set(x, y, z);
    c.rotation.y = yaw;
    for (const sx of [-w * 0.3, w * 0.3]) {
      const band = mesh('Kistenband', new THREE.BoxGeometry(0.03, h + 0.01, d + 0.01), steel);
      band.position.set(x + sx * Math.cos(yaw), y, z - sx * Math.sin(yaw));
      band.rotation.y = yaw;
    }
    return c;
  }

  if (key === 'a') {
    pallet(-0.6, 0, 0.1);
    pallet(0.7, 0.15, -0.15);
    crate(-0.6, 0.42, 0, 0.9, 0.55, 0.8, 0.1);
    crate(0.7, 0.38, 0.15, 0.75, 0.5, 0.7, -0.12);
    crate(-0.55, 0.95, 0.05, 0.6, 0.5, 0.55, 0.25, palletWood);
    // Plane über dem Ganzen
    const tarp = mesh('Plane', new THREE.SphereGeometry(1.25, 12, 8, 0, Math.PI * 2, 0, Math.PI / 2), tarpOlive);
    tarp.scale.set(1.05, 0.5, 0.75);
    tarp.position.set(0.05, 0.55, 0.05);
    tarp.rotation.y = 0.08;
    const b1 = mesh('Zurrband', new THREE.BoxGeometry(0.05, 0.9, 1.9), strap);
    b1.position.set(-0.6, 0.75, 0);
    b1.rotation.x = Math.PI / 2 - 0.1;
  } else if (key === 'b') {
    pallet(0, 0, 0);
    crate(-0.55, 0.4, 0.1, 0.8, 0.55, 0.75, 0.15);
    crate(0.5, 0.36, -0.15, 0.7, 0.48, 0.65, -0.2, crateWood);
    crate(0.05, 0.85, 0, 0.55, 0.42, 0.5, 0.4, palletWood);
    // Plane halb heruntergerollt seitlich
    const rolled = mesh('Plane_rolliert', new THREE.CylinderGeometry(0.28, 0.28, 1.3, 10), tarpStripe);
    rolled.rotation.z = Math.PI / 2;
    rolled.position.set(-1.0, 0.28, 0.55);
    const flap = mesh('Plane_Lapelle', new THREE.BoxGeometry(1.2, 0.04, 0.9), tarpOlive);
    flap.position.set(-1.0, 0.06, -0.35);
    flap.rotation.x = 0.1;
  } else {
    // Nur Stapel + aufgerollte Plane
    crate(-0.3, 0.35, 0, 0.85, 0.6, 0.8, 0.05);
    crate(-0.25, 0.9, 0.05, 0.65, 0.45, 0.6, -0.15, palletWood);
    crate(0.6, 0.3, -0.2, 0.6, 0.5, 0.55, 0.3);
    const rolled = mesh('Plane_rolliert', new THREE.CylinderGeometry(0.22, 0.22, 1.5, 10), tarpOlive);
    rolled.rotation.x = Math.PI / 2;
    rolled.position.set(0.1, 1.25, 0);
    const strapA = mesh('Zurrband', new THREE.TorusGeometry(0.24, 0.02, 5, 12), strap);
    strapA.rotation.y = Math.PI / 2;
    strapA.position.set(0.1, 1.25, -0.4);
    const strapB = strapA.clone();
    strapB.position.z = 0.4;
    group.add(strapB);
  }

  group.updateMatrixWorld(true);
  return group;
}
window.RUECKLAUF_ASSETS.planencluster = createPlanencluster;
})();

// ---- lichtband.js (createLichtband) ----
(function () {
'use strict';
const THREE = window.THREE;
// Lichtband – Set-Dressing für Rücklauf. 4-m-Deckenleuchte aus der
// Hallenschale (Einbauhöhe y 9.5): Stahlgehäuse, zwei Leuchtstoffröhren
// (emissive), Hängestreben. Variante a: zwei Röhren; b: drei Röhren +
// Reflektorkappe; c: einzelne Röhre mit Kästchen-Gitter. Top ~0.45 unter
// der Einbauhöhe.
function createLichtband(variant = 'a') {
  const key = String(variant);
  const group = new THREE.Group();
  group.name = 'Lichtband_' + key;

  const L = 4.0;

  const housingMat = new THREE.MeshStandardMaterial({
    name: 'Lichtband_Gehaeuse', color: 0x4a525a, roughness: 0.6, metalness: 0.55,
  });
  const tubeMat = new THREE.MeshStandardMaterial({
    name: 'Lichtband_roehre', color: 0xeef2e8, roughness: 0.4, metalness: 0,
    emissive: 0xdfe8c8, emissiveIntensity: 1.4,
  });
  const reflectorMat = new THREE.MeshStandardMaterial({
    name: 'Lichtband_Reflektor', color: 0xc9cfc9, roughness: 0.35, metalness: 0.6,
    emissive: 0x39423a, emissiveIntensity: 0.4,
  });
  const rodMat = new THREE.MeshStandardMaterial({
    name: 'Lichtband_Gewaenderde', color: 0x6a7076, roughness: 0.5, metalness: 0.7,
  });

  function mesh(name, geo, m) {
    const o = new THREE.Mesh(geo, m);
    o.name = name;
    o.castShadow = true;
    o.receiveShadow = false; // Deckenleuchte wirft keinen Schatten nach unten
    group.add(o);
    return o;
  }

  // Gehäuse: offene Rinnenform (Boden + zwei Wangen)
  const body = mesh('Gehaeuse', new THREE.BoxGeometry(L, 0.1, 0.5), housingMat);
  body.position.y = 0;
  for (const sz of [-0.25, 0.25]) {
    const wall = mesh('Wange', new THREE.BoxGeometry(L, 0.22, 0.04), housingMat);
    wall.position.set(0, 0.08, sz);
  }
  for (const sx of [-L / 2, L / 2]) {
    const endCap = mesh('Stirnplatte', new THREE.BoxGeometry(0.05, 0.26, 0.54), housingMat);
    endCap.position.set(sx, 0.06, 0);
  }

  const tubeGeo = new THREE.CylinderGeometry(0.045, 0.045, L - 0.3, 8);
  function tube(x, y) {
    const t = mesh('Rohre', tubeGeo, tubeMat);
    t.rotation.z = Math.PI / 2;
    t.position.set(x, y, 0);
    t.castShadow = false;
  }

  if (key === 'a') {
    tube(-0.12, 0.1);
    tube(0.12, 0.1);
    // Hängegewinde an beiden Enden
    for (const sx of [-L / 2 + 0.4, L / 2 - 0.4]) {
      const rod = mesh('Haengestab', new THREE.CylinderGeometry(0.02, 0.02, 0.7, 5), rodMat);
      rod.position.set(sx, 0.45, 0);
      rod.castShadow = false;
    }
  } else if (key === 'b') {
    tube(-0.16, 0.1);
    tube(0, 0.1);
    tube(0.16, 0.1);
    // Reflektorrinne darunter
    const refl = mesh('Reflektor', new THREE.BoxGeometry(L - 0.2, 0.04, 0.4), reflectorMat);
    refl.position.set(0, -0.08, 0);
    for (const sx of [-L / 2 + 0.4, 0, L / 2 - 0.4]) {
      const rod = mesh('Haengestab', new THREE.CylinderGeometry(0.02, 0.02, 0.7, 5), rodMat);
      rod.position.set(sx, 0.45, 0);
      rod.castShadow = false;
    }
  } else {
    tube(0, 0.1);
    // Schutzgitter: Längs- und Querdrähte
    for (let i = 0; i < 5; i++) {
      const bar = mesh('Gitterstab', new THREE.BoxGeometry(L - 0.2, 0.02, 0.02), rodMat);
      bar.position.set(0, -0.02, -0.18 + i * 0.09);
      bar.castShadow = false;
    }
    for (const sx of [-L / 2 + 0.5, 0, L / 2 - 0.5]) {
      const rod = mesh('Haengestab', new THREE.CylinderGeometry(0.02, 0.02, 0.7, 5), rodMat);
      rod.position.set(sx, 0.45, 0);
      rod.castShadow = false;
    }
  }

  group.updateMatrixWorld(true);
  return group;
}
window.RUECKLAUF_ASSETS.lichtband = createLichtband;
})();

// ---- stuetzsaeule.js (createStuetzsaeule) ----
(function () {
'use strict';
const THREE = window.THREE;
// Stützsäule – Set-Dressing für Rücklauf. Halle-Säule vom Boden bis zur
// Deckenschale (y 11.55), footprint ~0.9 × 0.9. Variante a: gegliederte
// Basler Stele mit Ring und Kopf; b: schlanke Stahl-Stütze mit Niete-
// Andeutung; c: Betonsäule mit Sockelplatte und Kabelrinne.
function createStuetzsaeule(variant = 'a') {
  const key = String(variant);
  const group = new THREE.Group();
  group.name = 'Stuetzsaeule_' + key;

  const DECKE_Y = 11.55;

  let seed = 91051;
  for (let i = 0; i < key.length; i++) seed = Math.imul(seed ^ key.charCodeAt(i), 16777619);
  function hash(n) {
    n = Math.imul(n ^ (n >>> 16), 0x7feb352d);
    n = Math.imul(n ^ (n >>> 15), 0x846ca68b);
    return ((n ^ (n >>> 16)) >>> 0) / 4294967296;
  }

  const size = 128;
  function matTex(name, color, stain, roughness, metalness) {
    const px = new Uint8Array(size * size * 4);
    const base = new THREE.Color(color);
    const st = new THREE.Color(stain);
    for (let y = 0; y < size; y++) {
      for (let x = 0; x < size; x++) {
        const u = x / size, v = y / size;
        const grain = hash(31 ^ (Math.floor(v * 26) * size + Math.floor(u * 6)));
        const blotch = hash(93 ^ (Math.floor(v * 7) * size + Math.floor(u * 7)));
        const wear = Math.min(1, Math.max(0, grain * 0.5 + blotch * 0.5 - 0.38));
        const c = base.clone().lerp(st, wear);
        c.convertLinearToSRGB();
        const i = (y * size + x) * 4;
        px[i] = Math.round(c.r * 255); px[i + 1] = Math.round(c.g * 255);
        px[i + 2] = Math.round(c.b * 255); px[i + 3] = 255;
      }
    }
    const tex = new THREE.DataTexture(px, size, size);
    tex.name = name + '_' + key;
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
    tex.magFilter = THREE.LinearFilter;
    tex.minFilter = THREE.LinearMipmapLinearFilter;
    tex.generateMipmaps = true;
    tex.needsUpdate = true;
    return new THREE.MeshStandardMaterial({ name, map: tex, roughness, metalness });
  }

  const stone = matTex('Saeule_Stein', 0x8d8577, 0x5a544a, 0.9, 0);
  const stoneDark = matTex('Saeule_Stein_Dunkel', 0x6f6a5e, 0x4a463e, 0.92, 0);
  const steel = matTex('Saeule_Stahl', 0x5a646e, 0x3c3a36, 0.65, 0.55);
  const concrete = matTex('Saeule_Beton', 0x9a9484, 0x625e54, 0.95, 0);
  const brass = matTex('Saeule_Messing', 0xb08a3e, 0x5c4526, 0.55, 0.65);

  function mesh(name, geo, m) {
    const o = new THREE.Mesh(geo, m);
    o.name = name;
    o.castShadow = true;
    o.receiveShadow = true;
    group.add(o);
    return o;
  }

  const H = DECKE_Y;

  if (key === 'a') {
    mesh('Sockel', new THREE.BoxGeometry(0.9, 0.5, 0.9), stoneDark).position.y = 0.25;
    const shaft = mesh('Schaft', new THREE.CylinderGeometry(0.28, 0.34, H - 1.4, 10), stone);
    shaft.position.y = 0.5 + (H - 1.4) / 2;
    for (const y of [1.2, 4.2, 7.2, H - 1.6]) {
      const ring = mesh('Ring', new THREE.TorusGeometry(0.32, 0.04, 6, 14), stoneDark);
      ring.rotation.x = Math.PI / 2;
      ring.position.y = y;
    }
    mesh('Kapkappe', new THREE.BoxGeometry(0.8, 0.35, 0.8), stone).position.y = H - 0.72;
    mesh('Kopfplatte', new THREE.BoxGeometry(0.9, 0.2, 0.9), stoneDark).position.y = H - 0.45;
    const band = mesh('Zierband', new THREE.TorusGeometry(0.35, 0.03, 6, 14), brass);
    band.rotation.x = Math.PI / 2;
    band.position.y = 0.62;
  } else if (key === 'b') {
    // Stahl-Stützprofil: I-förmig angedeutet
    mesh('Basisplatte', new THREE.BoxGeometry(0.7, 0.08, 0.7), steel).position.y = 0.04;
    const web = mesh('Steg', new THREE.BoxGeometry(0.08, H - 0.16, 0.34), steel);
    web.position.y = H / 2;
    for (const sx of [-0.18, 0.18]) {
      const flange = mesh('Flansch', new THREE.BoxGeometry(0.05, H - 0.16, 0.4), steel);
      flange.position.set(sx, H / 2, 0);
    }
    // Nietreihen andeutung: kleine Kugeln
    const rivetGeo = new THREE.SphereGeometry(0.025, 5, 4);
    for (let y = 0.8; y < H - 0.5; y += 1.4) {
      for (const sx of [-0.21, 0.21]) {
        const rivet = mesh('Niete', rivetGeo, steel);
        rivet.position.set(sx, y, 0.21);
        rivet.castShadow = false;
      }
    }
    mesh('Kopfplatte', new THREE.BoxGeometry(0.6, 0.16, 0.6), steel).position.y = H - 0.08;
  } else {
    mesh('Sockelplatte', new THREE.BoxGeometry(0.9, 0.3, 0.9), concrete).position.y = 0.15;
    const shaft = mesh('Schaft', new THREE.BoxGeometry(0.42, H - 0.6, 0.42), concrete);
    shaft.position.y = 0.3 + (H - 0.6) / 2;
    // Kabelrinne an der Schmalseite
    const channel = mesh('Kabelrinne', new THREE.BoxGeometry(0.1, H - 0.8, 0.08), steel);
    channel.position.set(0.26, 0.3 + (H - 0.6) / 2, 0);
    for (let y = 1.0; y < H - 1; y += 2.2) {
      const clamp = mesh('Schelle', new THREE.BoxGeometry(0.14, 0.05, 0.12), steel);
      clamp.position.set(0.26, y, 0);
    }
    mesh('Kopfblock', new THREE.BoxGeometry(0.7, 0.3, 0.7), concrete).position.y = H - 0.15;
  }

  group.updateMatrixWorld(true);
  return group;
}
window.RUECKLAUF_ASSETS.stuetzsaeule = createStuetzsaeule;
})();

// ---- signalampel.js (createSignalampel) ----
(function () {
'use strict';
const THREE = window.THREE;
// Signalampel – Set-Dressing für Rücklauf. Pfosten 2.6 m, Kopf mit zwei
// Lampen (rot oben, grün unten), Variante bestimmt den aktiven Strahl.
// a: Rot aktiv; b: Grün aktiv; c: beide gedimmt (Aus-Form).
function createSignalampel(variant = 'a') {
  const key = String(variant);
  const group = new THREE.Group();
  group.name = 'Signalampel_' + key;

  const size = 128;
  function matTex(name, color, stain, roughness, metalness) {
    const px = new Uint8Array(size * size * 4);
    const base = new THREE.Color(color);
    const st = new THREE.Color(stain);
    for (let y = 0; y < size; y++) {
      for (let x = 0; x < size; x++) {
        const u = x / size, v = y / size;
        const grain = hash(43 ^ (Math.floor(v * 22) * size + Math.floor(u * 5)));
        const blotch = hash(101 ^ (Math.floor(v * 6) * size + Math.floor(u * 6)));
        const wear = Math.min(1, Math.max(0, grain * 0.5 + blotch * 0.5 - 0.36));
        const c = base.clone().lerp(st, wear);
        c.convertLinearToSRGB();
        const i = (y * size + x) * 4;
        px[i] = Math.round(c.r * 255); px[i + 1] = Math.round(c.g * 255);
        px[i + 2] = Math.round(c.b * 255); px[i + 3] = 255;
      }
    }
    const tex = new THREE.DataTexture(px, size, size);
    tex.name = name + '_' + key;
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
    tex.magFilter = THREE.LinearFilter;
    tex.minFilter = THREE.LinearMipmapLinearFilter;
    tex.generateMipmaps = true;
    tex.needsUpdate = true;
    return new THREE.MeshStandardMaterial({ name, map: tex, roughness, metalness });
  }
  function hash(n) {
    n = Math.imul(n ^ (n >>> 16), 0x7feb352d);
    n = Math.imul(n ^ (n >>> 15), 0x846ca68b);
    return ((n ^ (n >>> 16)) >>> 0) / 4294967296;
  }

  const steel = matTex('Ampel_Stahl', 0x4c545c, 0x38342e, 0.65, 0.55);
  const housing = matTex('Ampel_Gehaeuse', 0x2e343a, 0x1e2226, 0.7, 0.3);
  const redOn = new THREE.MeshStandardMaterial({
    name: 'Lampe_Rot', color: 0x7e1d15, roughness: 0.3,
    emissive: 0xff3524, emissiveIntensity: key === 'a' ? 2.2 : 0.12,
  });
  const redOff = new THREE.MeshStandardMaterial({
    name: 'Lampe_Rot_aus', color: 0x57231d, roughness: 0.5,
    emissive: 0x2a0c08, emissiveIntensity: 0.3,
  });
  const greenOn = new THREE.MeshStandardMaterial({
    name: 'Lampe_Gruen', color: 0x1d5e2a, roughness: 0.3,
    emissive: 0x37e05a, emissiveIntensity: key === 'b' ? 2.2 : 0.12,
  });
  const greenOff = new THREE.MeshStandardMaterial({
    name: 'Lampe_Gruen_aus', color: 0x1e4a28, roughness: 0.5,
    emissive: 0x0c2a12, emissiveIntensity: 0.3,
  });

  function mesh(name, geo, m) {
    const o = new THREE.Mesh(geo, m);
    o.name = name;
    o.castShadow = true;
    o.receiveShadow = true;
    group.add(o);
    return o;
  }

  const POST_H = 2.6;
  mesh('Sockel', new THREE.BoxGeometry(0.4, 0.15, 0.4), steel).position.y = 0.075;
  const post = mesh('Pfosten', new THREE.CylinderGeometry(0.07, 0.09, POST_H, 8), steel);
  post.position.y = POST_H / 2 + 0.1;

  // Kopf: Kasten mit zwei Lampen (rot über grün), Visiere
  const headY = POST_H - 0.25;
  const head = mesh('Ampelkopf', new THREE.BoxGeometry(0.42, 0.95, 0.34), housing);
  head.position.y = headY;
  mesh('Kopfdeckel', new THREE.BoxGeometry(0.48, 0.06, 0.4), steel).position.y = headY + 0.5;

  const lensGeo = new THREE.CylinderGeometry(0.13, 0.13, 0.06, 14);
  const hoodGeo = new THREE.CylinderGeometry(0.16, 0.14, 0.14, 14, 1, true);
  function lamp(m, y) {
    const l = mesh('Linse', lensGeo, m);
    l.rotation.x = Math.PI / 2;
    l.position.set(0, y, 0.18);
    const hood = mesh('Visier', hoodGeo, housing);
    hood.rotation.x = Math.PI / 2;
    hood.position.set(0, y + 0.03, 0.14);
  }
  lamp(key === 'a' ? redOn : redOff, headY + 0.22);
  lamp(key === 'c' ? greenOff : greenOn, headY - 0.22);

  // Nummeriertafel (Andeutung): kleines dunkles Feld
  const plate = mesh('Typenschild', new THREE.BoxGeometry(0.2, 0.12, 0.02), steel);
  plate.position.set(0, headY - 0.62, 0.12);

  group.updateMatrixWorld(true);
  return group;
}
window.RUECKLAUF_ASSETS.signalampel = createSignalampel;
})();

window.RUECKLAUF_READY = true;
try { window.dispatchEvent(new Event('ruecklauf-assets-ready')); } catch (_) {}
})(window);
