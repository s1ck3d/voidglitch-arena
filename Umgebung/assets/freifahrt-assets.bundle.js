// AUTO-GENERIERT von Umgebung/assets/build-assets.mjs – nicht von Hand ändern.
// Klassisches Skript (kein ES-Modul): läuft unter http:// und file:///.
// Quelle: Models/js/freifahrt/*.js (dort bleibt die Modul-Fassung bestehen).
(function (window) {
'use strict';
if (!window.THREE) { console.error('[Assets] THREE fehlt – three.min.js muss vorher geladen sein.'); return; }
window.FREIFAHRT_ASSETS = {};
// ---- festplatzboden.js (createFestplatzboden) ----
(function () {
'use strict';
const THREE = window.THREE;
const BREITE = 168;
const TIEFE = 136;
const DICKE = 0.4;
const ROUTEN_HALBBREITE = 5;
const RING_MITTELRADIUS = 9.5;

// Ein Quadrant genügt: Die Zuläufe und Außenwege werden an x und z gespiegelt.
// Die Punkte sind auf die verdoppelte Karte skaliert (Karte 168 × 136 m).
const MITTELZULAUF = [
  [9.5, 0],
  [36, 0],
  [48, 7],
  [58, 15],
  [70, 10],
];

const AUSSENWEG = [
  [0, 50],
  [14, 44],
  [28, 36],
  [46, 36],
  [58, 32],
  [68, 22],
  [70, 10],
];

const PALETTEN = {
  a: {
    platz: 0xada18c,
    mitte: 0x768e88,
    mittelrand: 0xc5d3bb,
    aussen: 0xa87558,
    aussenrand: 0xe0ba8c,
    sockel: 0x6e6456,
  },
  b: {
    platz: 0xa8a39a,
    mitte: 0x697f86,
    mittelrand: 0xb9d1ce,
    aussen: 0x9e6a50,
    aussenrand: 0xd8af87,
    sockel: 0x64615b,
  },
};

function abstandZumLinienzug(x, z, punkte) {
  let minimum = Infinity;

  for (let i = 1; i < punkte.length; i++) {
    const [ax, az] = punkte[i - 1];
    const [bx, bz] = punkte[i];
    const dx = bx - ax;
    const dz = bz - az;
    const t = THREE.MathUtils.clamp(
      ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz),
      0,
      1,
    );

    minimum = Math.min(minimum, Math.hypot(x - ax - t * dx, z - az - t * dz));
  }

  return minimum;
}

function steinton(x, z) {
  const spalte = Math.floor(Math.abs(x));
  const zeile = Math.floor(Math.abs(z));
  let hash = Math.imul(spalte + 1, 0x45d9f3b) ^ Math.imul(zeile + 1, 0x27d4eb2d);
  hash ^= hash >>> 16;
  return 0.93 + (hash & 255) * (0.14 / 255);
}

function createFugentextur() {
  const groesse = 64;
  const daten = new Uint8Array(groesse * groesse * 4);

  for (let z = 0; z < groesse; z++) {
    for (let x = 0; x < groesse; x++) {
      const rand = Math.min(x, z, groesse - 1 - x, groesse - 1 - z);
      const ton = rand === 0 ? 112 : rand === 1 ? 208 : 255;
      const i = (z * groesse + x) * 4;
      daten[i] = ton;
      daten[i + 1] = ton;
      daten[i + 2] = ton;
      daten[i + 3] = 255;
    }
  }

  const textur = new THREE.DataTexture(daten, groesse, groesse, THREE.RGBAFormat);
  textur.name = 'Festplatzboden – Pflasterfugen';
  textur.wrapS = THREE.RepeatWrapping;
  textur.wrapT = THREE.RepeatWrapping;
  textur.repeat.set(BREITE, TIEFE);
  textur.magFilter = THREE.LinearFilter;
  textur.minFilter = THREE.LinearMipmapLinearFilter;
  textur.generateMipmaps = true;
  textur.needsUpdate = true;
  return textur;
}

function createFestplatzboden(variant = 'a') {
  const palette = variant === 'b' ? PALETTEN.b : PALETTEN.a;
  const raster = new THREE.BoxGeometry(BREITE, DICKE, TIEFE, BREITE, 1, TIEFE);
  const geometrie = raster.toNonIndexed();
  raster.dispose();

  const positionen = geometrie.getAttribute('position');
  const farben = new Float32Array(positionen.count * 3).fill(1);

  // Der Ursprung bleibt in der Platzmitte auf der geschlossenen Oberseite.
  for (let i = 0; i < positionen.count; i++) {
    positionen.setY(i, positionen.getY(i) > 0 ? 0 : -DICKE);
  }
  positionen.needsUpdate = true;

  const oberseite = geometrie.groups.find(({ materialIndex }) => materialIndex === 2);
  const farbe = new THREE.Color();

  // Je sechs aufeinanderfolgende Vertices bilden einen bündigen Pflasterstein.
  for (let i = oberseite.start; i < oberseite.start + oberseite.count; i += 6) {
    let x = 0;
    let z = 0;
    for (let ecke = 0; ecke < 6; ecke++) {
      x += positionen.getX(i + ecke);
      z += positionen.getZ(i + ecke);
    }
    x = Math.abs(x / 6);
    z = Math.abs(z / 6);

    // Der kurze Mittelweg teilt sich um den Kern in zwei Halbkreise.
    const mitte = Math.min(
      Math.abs(Math.hypot(x, z) - RING_MITTELRADIUS),
      abstandZumLinienzug(x, z, MITTELZULAUF),
    );
    const aussen = abstandZumLinienzug(x, z, AUSSENWEG);

    let ton = palette.platz;
    if (mitte <= ROUTEN_HALBBREITE && mitte <= aussen) {
      ton = mitte >= 1.6 ? palette.mittelrand : palette.mitte;
    } else if (aussen <= ROUTEN_HALBBREITE) {
      ton = aussen >= 1.6 ? palette.aussenrand : palette.aussen;
    }

    farbe.setHex(ton).multiplyScalar(steinton(x, z));
    for (let ecke = 0; ecke < 6; ecke++) {
      const index = (i + ecke) * 3;
      farben[index] = farbe.r;
      farben[index + 1] = farbe.g;
      farben[index + 2] = farbe.b;
    }
  }

  geometrie.setAttribute('color', new THREE.BufferAttribute(farben, 3));
  geometrie.computeBoundingBox();
  geometrie.computeBoundingSphere();

  const sockel = new THREE.MeshStandardMaterial({
    color: palette.sockel,
    roughness: 1,
  });

  const pflaster = new THREE.MeshStandardMaterial({
    vertexColors: true,
    map: createFugentextur(),
    roughness: 0.94,
    // Bündige Ringsegmente bleiben sichtbar, ohne die Bodenhöhe zu ändern.
    polygonOffset: true,
    polygonOffsetFactor: 1,
    polygonOffsetUnits: 1,
  });

  const boden = new THREE.Mesh(geometrie, [sockel, sockel, pflaster, sockel, sockel, sockel]);
  boden.name = 'Festplatzboden';
  boden.receiveShadow = true;
  return boden;
}
window.FREIFAHRT_ASSETS.festplatzboden = createFestplatzboden;
})();

// ---- platzabschluss.js (createPlatzabschluss) ----
(function () {
'use strict';
const THREE = window.THREE;
const WIDTH = 4;
const DEPTH = 0.35;
const HEIGHT = 4;

const PALETTES = {
  a: {
    backing: 0x234744,
    slats: [0x32645e, 0x3b736b],
    trim: 0x193d3a,
    accent: 0xe9bf72,
  },
  b: {
    backing: 0x653738,
    slats: [0x794345, 0x8c4e4d],
    trim: 0x522c30,
    accent: 0xe9bf72,
  },
};

function createPlatzabschluss(variant = 'a') {
  const palette = variant === 'b' ? PALETTES.b : PALETTES.a;
  const group = new THREE.Group();
  group.name = 'Platzabschluss';

  // Lokaler Ursprung: Feldmitte auf Bodenniveau. Die Stirnseiten liegen
  // bei x = ±2 m; benachbarte Felder schließen dort bündig an.
  // Ein durchgehender Quader blockiert das gesamte Feld, auch zwischen
  // den Zierleisten. Der Collider wird mit der Gruppe transformiert.
  group.userData.colliders = [
    {
      type: 'box',
      center: [0, HEIGHT / 2, 0],
      size: [WIDTH, HEIGHT, DEPTH],
    },
  ];

  const paint = (color) => new THREE.MeshStandardMaterial({
    color,
    roughness: 0.75,
  });

  const backing = paint(palette.backing);
  const slats = palette.slats.map(paint);
  const trim = paint(palette.trim);
  const accent = new THREE.MeshStandardMaterial({
    color: palette.accent,
    roughness: 0.45,
    metalness: 0.25,
  });

  function place(name, geometry, material, x, y, z) {
    const mesh = new THREE.Mesh(geometry, material);
    mesh.name = name;
    mesh.position.set(x, y, z);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    group.add(mesh);
    return mesh;
  }

  place('Geschlossene Füllung', new THREE.BoxGeometry(WIDTH, 3.8, 0.16),
    backing, 0, 1.99, 0);
  place('Sockel', new THREE.BoxGeometry(WIDTH, 0.26, DEPTH),
    trim, 0, 0.13, 0);
  place('Abschlussleiste', new THREE.BoxGeometry(WIDTH, 0.16, DEPTH),
    trim, 0, HEIGHT - 0.08, 0);

  const slatGeometry = new THREE.BoxGeometry(0.452, 3.62, 0.045);
  const railGeometry = new THREE.BoxGeometry(WIDTH, 0.14, 0.07);
  const stripeGeometry = new THREE.BoxGeometry(WIDTH, 0.026, 0.014);
  const diamondGeometry = new THREE.BoxGeometry(0.16, 0.16, 0.022);

  for (const side of [-1, 1]) {
    for (let i = 0; i < 8; i += 1) {
      const x = -WIDTH / 2 + (i + 0.5) * (WIDTH / 8);
      place('Zaunlatte', slatGeometry, slats[i % slats.length],
        x, 2.05, side * 0.094);
    }

    for (const y of [0.62, 2.9]) {
      place('Querriegel', railGeometry, trim, 0, y, side * 0.116);
      place('Zierstreifen', stripeGeometry, accent, 0, y, side * 0.153);
    }

    for (const x of [-1.5, -0.5, 0.5, 1.5]) {
      const diamond = place('Zierraute', diamondGeometry, accent,
        x, 3.38, side * 0.12);
      diamond.rotation.z = Math.PI / 4;
    }
  }

  return group;
}
window.FREIFAHRT_ASSETS.platzabschluss = createPlatzabschluss;
})();

// ---- startpavillon.js (createStartpavillon) ----
(function () {
'use strict';
const THREE = window.THREE;
function createStartpavillon(variant = 'a') {
  const teams = {
    a: { name: 'Pflaume', color: '#713EC4', symbol: 'Raute', yaw: Math.PI / 2 },
    b: { name: 'Aprikose', color: '#FFB34D', symbol: 'Kreis', yaw: -Math.PI / 2 },
  };
  if (variant !== 'a' && variant !== 'b') {
    throw new RangeError(`Unbekannte Startpavillon-Variante: ${variant}`);
  }
  const team = teams[variant];

  // Lokaler Ursprung: Pavillonmitte auf Platzniveau.
  // Die Levelmontage (Umgebung/freifahrt.js) setzt A nach (−70, 0) und
  // B nach (+70, 0).
  const root = new THREE.Group();
  root.name = `Startpavillon_${team.name}`;
  const visuals = new THREE.Group();
  visuals.name = 'Pavillonbau';
  const anchors = new THREE.Group();
  anchors.name = 'Anker';
  root.add(visuals, anchors);

  const colliders = [];
  const spawnAnchors = [];
  const exits = [];
  root.userData = {
    variant,
    team: team.name,
    teamColor: team.color,
    teamSymbol: team.symbol,
    dimensions: { width: 12, depth: 10, height: 4 },
    spawnAnchors,
    exits,
    colliders,
  };

  const material = (color, roughness = 0.8, extra = {}) =>
    new THREE.MeshStandardMaterial({ color, roughness, ...extra });

  const wallMat = material('#E8D7B9');
  const woodMat = material('#372725');
  const trimMat = material('#B68748');
  const teamMat = material(team.color);
  const roofLightMat = material('#FFF0D3');
  const badgeMat = material('#261E26');
  const symbolMat = material('#FFF4DB', 0.5);
  const lampMat = material('#FFE7B0', 0.35, {
    emissive: '#FFD08A',
    emissiveIntensity: 0.7,
  });

  const wallHeight = 2.72;
  const exitWidth = 4;
  const eaveY = 3.06;
  const unitBox = new THREE.BoxGeometry(1, 1, 1);

  function addMesh(parent, name, geometry, mat, x, y, z) {
    const mesh = new THREE.Mesh(geometry, mat);
    mesh.name = name;
    mesh.position.set(x, y, z);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    parent.add(mesh);
    return mesh;
  }

  function box(name, width, height, depth, x, y, z, mat, solid = false) {
    const mesh = addMesh(visuals, name, unitBox, mat, x, y, z);
    mesh.scale.set(width, height, depth);
    if (solid) {
      // Achsenparallele Kollisionsbox in lokalen Pavillonkoordinaten.
      colliders.push({ name, center: [x, y, z], size: [width, height, depth] });
    }
    return mesh;
  }

  // Geschlossene Ost- und Westwände; Boden und Durchgänge bleiben schwellenlos.
  for (const sign of [-1, 1]) {
    const side = sign < 0 ? 'West' : 'Ost';
    box(`Wand_${side}`, 0.32, wallHeight, 9.68, sign * 5.68, wallHeight / 2, 0, wallMat, true);
    box(`Sockelleiste_${side}`, 0.08, 0.23, 9.36, sign * 5.85, 0.155, 0, woodMat);
    box(`Fries_${side}`, 0.08, 0.26, 9.36, sign * 5.85, 2.48, 0, teamMat);
    for (const z of [-4.5, -2.25, 0, 2.25, 4.5]) {
      box(`Wandpfosten_${side}_${z}`, 0.1, 2.72, 0.16, sign * 5.87, 1.36, z, woodMat);
    }
  }

  for (const sign of [-1, 1]) {
    const side = sign < 0 ? 'Nord' : 'Sued';
    for (const flank of [-1, 1]) {
      const x = flank * 3.76;
      box(`Wand_${side}_${flank}`, 3.52, wallHeight, 0.32, x, wallHeight / 2, sign * 4.68, wallMat, true);
      box(`Sockelleiste_${side}_${flank}`, 3.52, 0.23, 0.08, x, 0.155, sign * 4.86, woodMat);
      box(`Fries_${side}_${flank}`, 3.52, 0.26, 0.08, x, 2.48, sign * 4.86, teamMat);
      // Die innere Kante des Türpfostens liegt exakt bei x = ±2.
      box(`Tuerpfosten_${side}_${flank}`, 0.16, wallHeight, 0.08, flank * 2.08, 1.36, sign * 4.86, woodMat);
      box(`Eckpfosten_${side}_${flank}`, 0.16, wallHeight, 0.08, flank * 5.72, 1.36, sign * 4.86, woodMat);
    }
  }

  // Durchgehend 2,72 m lichte Höhe, auch unter den Eingangsschildern.
  box('Decke', 11.28, 0.12, 9.28, 0, wallHeight + 0.06, 0, wallMat);
  colliders.push({
    name: 'Dachunterkante',
    center: [0, wallHeight + 0.06, 0],
    size: [11.84, 0.12, 9.84],
  });
  const fasciaHeight = eaveY - wallHeight;
  for (const sign of [-1, 1]) {
    const y = wallHeight + fasciaHeight / 2;
    box(`Traufe_NS_${sign}`, 11.84, fasciaHeight, 0.28, 0, y, sign * 4.78, woodMat);
    box(`Traufe_OW_${sign}`, 0.28, fasciaHeight, 9.28, sign * 5.78, y, 0, woodMat);
  }

  // Gestreiftes Walmdach, 12 × 10 m an der Traufe und exakt 4 m am First.
  const eaves = [
    new THREE.Vector3(-6, eaveY, -5),
    new THREE.Vector3(-6, eaveY, 5),
    new THREE.Vector3(6, eaveY, 5),
    new THREE.Vector3(6, eaveY, -5),
  ];
  const ridgeWest = new THREE.Vector3(-2.6, 4, 0);
  const ridgeEast = new THREE.Vector3(2.6, 4, 0);
  const ridge = [ridgeWest, ridgeWest, ridgeEast, ridgeEast];
  for (let face = 0; face < eaves.length; face++) {
    const next = (face + 1) % eaves.length;
    const stripeCount = face % 2 === 0 ? 9 : 11;
    for (let stripe = 0; stripe < stripeCount; stripe++) {
      const u0 = stripe / stripeCount;
      const u1 = (stripe + 1) / stripeCount;
      const p0 = eaves[face].clone().lerp(eaves[next], u0);
      const p1 = eaves[face].clone().lerp(eaves[next], u1);
      const p2 = ridge[face].clone().lerp(ridge[next], u1);
      const p3 = ridge[face].clone().lerp(ridge[next], u0);
      const vertices = [p0, p1, p2];
      if (ridge[face] !== ridge[next]) vertices.push(p0, p2, p3);
      const geometry = new THREE.BufferGeometry();
      geometry.setAttribute(
        'position',
        new THREE.Float32BufferAttribute(vertices.flatMap(({ x, y, z }) => [x, y, z]), 3),
      );
      geometry.computeVertexNormals();
      addMesh(visuals, `Dachstreifen_${face}_${stripe}`, geometry, stripe % 2 ? roofLightMat : teamMat, 0, 0, 0);
    }
  }

  const badgeGeometry = new THREE.CylinderGeometry(0.22, 0.22, 0.04, 32);
  badgeGeometry.rotateX(Math.PI / 2);
  const symbolGeometry = variant === 'a'
    ? new THREE.PlaneGeometry(0.205, 0.205)
    : new THREE.CircleGeometry(0.133, 32);
  const lampGeometry = new THREE.SphereGeometry(0.037, 12, 8);

  for (const sign of [-1, 1]) {
    const direction = sign < 0 ? 'Nord' : 'Sued';
    const yaw = sign < 0 ? Math.PI : 0;
    const signGroup = new THREE.Group();
    signGroup.name = `Teamzeichen_${direction}`;
    signGroup.position.set(0, 2.98, sign * 4.947);
    signGroup.rotation.y = yaw;
    visuals.add(signGroup);

    addMesh(signGroup, 'Schild', badgeGeometry, badgeMat, 0, 0, 0);
    const symbol = addMesh(signGroup, team.symbol, symbolGeometry, symbolMat, 0, 0, 0.021);
    if (variant === 'a') symbol.rotation.z = Math.PI / 4;
    for (const x of [-1.65, -1.1, -0.55, 0.55, 1.1, 1.65]) {
      addMesh(signGroup, `Trauflicht_${x}`, lampGeometry, lampMat, x, -0.09, 0);
    }

    const exit = new THREE.Object3D();
    exit.name = `Ausgang_${direction}`;
    exit.position.set(0, 0, sign * 5);
    exit.rotation.y = yaw;
    exit.userData = { direction, clearWidth: exitWidth, clearHeight: wallHeight };
    anchors.add(exit);
    exits.push({
      name: exit.name,
      position: exit.position.toArray(),
      yaw,
      ...exit.userData,
    });
  }

  // Lokales +Z des Ankers ist die Startblickrichtung, jeweils zur Platzmitte.
  // QA-Fix (Bericht 3, Dezember 2026): Die Anker liegen nicht mehr im
  // Pavilloninneren (±2, ±2), sondern knapp außerhalb der Nord-/Süd-Ausgänge
  // (in der 4 m licht breiten Öffnung, 3,16 m vor der Außenwand). Die Third-
  // Person-Kamera hängt 4,8 m hinter der Figur ca. 3,0 m über deren Füßen —
  // im Pavilloninneren stünde sie über der Decke (2,72–2,84 m) in der
  // Dachzone und der erste Frame wäre nur der graue Kasten. Außerhalb der
  // Ausgänge bleiben Kamera und Blick frei. Positionen sind
  // 180°-rotationssymmetrisch: (x, z) → (−x, −z) bildet jeden Anker des
  // Ost-Pavillons auf einen Anker des West-Pavillons ab.
  const spawnPositions = [[-1, -8], [1, -8], [-1, 8], [1, 8]];
  const mirror = variant === 'a' ? 1 : -1;
  for (const [index, [x, z]] of spawnPositions.entries()) {
    const spawn = new THREE.Object3D();
    spawn.name = `Spawn_${String(index + 1).padStart(2, '0')}`;
    spawn.position.set(mirror * x, 0, mirror * z);
    spawn.rotation.y = team.yaw;
    anchors.add(spawn);
    spawnAnchors.push({ name: spawn.name, position: spawn.position.toArray(), yaw: team.yaw });
  }

  return root;
}
window.FREIFAHRT_ASSETS.startpavillon = createStartpavillon;
})();

// ---- ausgangsblende.js (createAusgangsblende) ----
(function () {
'use strict';
const THREE = window.THREE;
const WIDTH = 3;
const DEPTH = 0.5;
const HEIGHT = 2.6;

const PALETTES = {
  a: {
    frame: 0x254a43,
    core: 0x30493e,
    boards: [0x557b69, 0x608573, 0x4e7462],
    trim: 0xe8d8ae,
  },
  b: {
    frame: 0x304753,
    core: 0x344952,
    boards: [0x587480, 0x617e89, 0x526d79],
    trim: 0xe8d8ae,
  },
};

/**
 * Geschlossene Sichtblende, 3 × 0,5 × 2,6 m (Breite × Tiefe × Höhe).
 * Ursprung: Mitte der Standfläche; lokale X-Achse entlang der Blende.
 * Pro Pavillonausgang eine Instanz außerhalb der 4 m lichten Breite
 * seitlich versetzt platzieren. Platzierung und Drehung übernimmt das Level.
 */
function createAusgangsblende(variant = 'a') {
  const palette = variant === 'b' ? PALETTES.b : PALETTES.a;
  const group = new THREE.Group();
  group.name = 'Ausgangsblende';

  // Lokaler Kollisionsquader für die Levelintegration (Reihenfolge X, Y, Z).
  group.userData.collider = {
    type: 'box',
    center: [0, HEIGHT / 2, 0],
    size: [WIDTH, HEIGHT, DEPTH],
  };

  const painted = (color) =>
    new THREE.MeshStandardMaterial({ color, roughness: 0.82 });

  const frame = painted(palette.frame);
  const core = painted(palette.core);
  const boards = palette.boards.map(painted);
  const trim = painted(palette.trim);

  function addPart(name, geometry, material, x, y, z) {
    const mesh = new THREE.Mesh(geometry, material);
    mesh.name = name;
    mesh.position.set(x, y, z);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    group.add(mesh);
    return mesh;
  }

  const postWidth = 0.18;
  const railHeight = 0.16;
  const postX = (WIDTH - postWidth) / 2;

  // Die durchgehende Rückwand verhindert Sicht durch die dekorativen Brettfugen.
  addPart(
    'Geschlossene Wand',
    new THREE.BoxGeometry(WIDTH - 2 * postWidth + 0.02, HEIGHT - 0.16, 0.42),
    core,
    0,
    HEIGHT / 2,
    0,
  );

  const postGeometry = new THREE.BoxGeometry(postWidth, HEIGHT, DEPTH);
  addPart('Linker Pfosten', postGeometry, frame, -postX, HEIGHT / 2, 0);
  addPart('Rechter Pfosten', postGeometry, frame, postX, HEIGHT / 2, 0);

  const railGeometry = new THREE.BoxGeometry(WIDTH - 2 * postWidth, railHeight, DEPTH);
  addPart('Sockelriegel', railGeometry, frame, 0, railHeight / 2, 0);
  addPart('Kopfriegel', railGeometry, frame, 0, HEIGHT - railHeight / 2, 0);

  const boardCount = 9;
  const pitch = (WIDTH - 2 * postWidth) / boardCount;
  const boardGeometry = new THREE.BoxGeometry(pitch - 0.012, HEIGHT - 2 * railHeight, 0.024);
  const trimGeometry = new THREE.BoxGeometry(WIDTH - 2 * postWidth, 0.055, 0.03);

  for (const side of [-1, 1]) {
    const face = side < 0 ? 'Nordseite' : 'Südseite';
    for (let i = 0; i < boardCount; i += 1) {
      const x = (i - (boardCount - 1) / 2) * pitch;
      addPart(`${face} – Brett ${i + 1}`, boardGeometry, boards[i % boards.length], x, HEIGHT / 2, side * 0.22);
    }

    addPart(`${face} – untere Zierleiste`, trimGeometry, trim, 0, 0.38, side * 0.235);
    addPart(`${face} – obere Zierleiste`, trimGeometry, trim, 0, HEIGHT - 0.38, side * 0.235);
  }

  return group;
}
window.FREIFAHRT_ASSETS.ausgangsblende = createAusgangsblende;
})();

// ---- karussellkern.js (createKarussellkern) ----
(function () {
'use strict';
const THREE = window.THREE;
const RADIUS = 7;
const HEIGHT = 3.2;
const RADIAL_SEGMENTS = 96;
const HEIGHT_SEGMENTS = 16;
const FULL_TURN = Math.PI * 2;

const PALETTES = {
  a: {
    panel: 0x793b35,
    alternate: 0x89443b,
    seam: 0x572b29,
    base: 0x453634,
    trim: 0xb79251,
    cap: 0x59413b,
  },
  b: {
    panel: 0x285754,
    alternate: 0x326662,
    seam: 0x204441,
    base: 0x303e3e,
    trim: 0xb7ad88,
    cap: 0x40514f,
  },
};

function createCoreGeometry(palette) {
  const cylinder = new THREE.CylinderGeometry(
    RADIUS,
    RADIUS,
    HEIGHT,
    RADIAL_SEGMENTS,
    HEIGHT_SEGMENTS,
    false,
  );
  const geometry = cylinder.toNonIndexed();
  cylinder.dispose();

  const positions = geometry.getAttribute('position');
  const normals = geometry.getAttribute('normal');
  const colors = new Float32Array(positions.count * 3);
  const color = new THREE.Color();

  // Die Farben liegen direkt auf dem geschlossenen Mantel. Keine Leiste
  // ragt über den Durchmesser hinaus oder bildet eine begehbare Stufe.
  for (let i = 0; i < positions.count; i += 3) {
    const normalY = normals.getY(i);
    let shade;

    if (normalY > 0.5) {
      shade = palette.cap;
    } else if (normalY < -0.5) {
      shade = palette.base;
    } else {
      const x = (positions.getX(i) + positions.getX(i + 1) + positions.getX(i + 2)) / 3;
      const y = (positions.getY(i) + positions.getY(i + 1) + positions.getY(i + 2)) / 3;
      const z = (positions.getZ(i) + positions.getZ(i + 1) + positions.getZ(i + 2)) / 3;
      const row = Math.floor(((y + HEIGHT / 2) / HEIGHT) * HEIGHT_SEGMENTS);

      if (row < 2) {
        shade = palette.base;
      } else if (row === 2 || row === HEIGHT_SEGMENTS - 2) {
        shade = palette.trim;
      } else if (row === HEIGHT_SEGMENTS - 1) {
        shade = palette.cap;
      } else {
        const angle = (Math.atan2(x, z) + FULL_TURN) % FULL_TURN;
        const sector = Math.floor((angle / FULL_TURN) * RADIAL_SEGMENTS);
        const panel = Math.floor(sector / 8);
        shade = sector % 8 === 0
          ? palette.seam
          : panel % 2 === 0 ? palette.panel : palette.alternate;
      }
    }

    color.setHex(shade);
    for (let vertex = i; vertex < i + 3; vertex += 1) {
      colors[vertex * 3] = color.r;
      colors[vertex * 3 + 1] = color.g;
      colors[vertex * 3 + 2] = color.b;
    }
  }

  geometry.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  return geometry;
}

function createKarussellkern(variant = 'a') {
  const key = variant === 'b' ? 'b' : 'a';
  const core = new THREE.Group();
  core.name = 'Karussellkern';
  core.userData.variant = key;

  // Lokale Kollisionsdaten: ein fester Vollzylinder, keine Lauffläche.
  core.userData.collider = {
    type: 'cylinder',
    center: [0, HEIGHT / 2, 0],
    radius: RADIUS,
    height: HEIGHT,
    static: true,
    walkable: false,
  };

  const shell = new THREE.Mesh(
    createCoreGeometry(PALETTES[key]),
    new THREE.MeshStandardMaterial({
      vertexColors: true,
      roughness: 0.78,
      metalness: 0.08,
    }),
  );
  shell.name = 'Geschlossener Karussellmantel';
  shell.position.y = HEIGHT / 2;
  shell.castShadow = true;
  shell.receiveShadow = true;
  core.add(shell);

  return core;
}
window.FREIFAHRT_ASSETS.karussellkern = createKarussellkern;
})();

// ---- karussellkrone.js (createKarussellkrone) ----
(function () {
'use strict';
const THREE = window.THREE;
function createKarussellkrone(variant = 'a') {
  const TAU = Math.PI * 2;
  const root = new THREE.Group();
  root.name = 'Karussellkrone';

  // Lokaler Fuß bei y = 0. Auf dem Karussellkern bei y = 3,2 platzieren.
  // Die gesamte Krone ist Dekoration und gehört nicht in die Kollisionsgeometrie.
  root.userData.decorative = true;
  root.userData.collidable = false;

  const rotor = new THREE.Group();
  rotor.name = 'Kronenrotor';
  root.add(rotor);

  const alternate = variant === 'b';
  const material = (color, roughness = 0.6, metalness = 0) =>
    new THREE.MeshStandardMaterial({ color, roughness, metalness });

  const gold = material(0xe6b553, 0.36, 0.48);
  const dark = material(alternate ? 0x203b40 : 0x3c1c29);
  const lacquer = material(alternate ? 0x216c73 : 0xa53441, 0.4);
  const ivory = material(0xffe9bb);
  const wood = material(0x77503b);
  const hoof = material(0x332629);
  const eye = material(0x1d1519, 0.32);
  const coats = [ivory, material(0xbb7143), material(0x69516d), material(0xd8b881)];
  const manes = [material(0x805139), hoof, ivory, material(0x503234)];
  const bulbs = new THREE.MeshStandardMaterial({
    color: 0xffedb2,
    emissive: 0xffbc57,
    emissiveIntensity: 0.85,
    roughness: 0.42,
  });

  const sphere = new THREE.SphereGeometry(1, 16, 12);
  const unitRod = new THREE.CylinderGeometry(1, 1, 1, 12);
  const up = new THREE.Vector3(0, 1, 0);

  function mesh(parent, geometry, surface, x = 0, y = 0, z = 0) {
    const object = new THREE.Mesh(geometry, surface);
    object.position.set(x, y, z);
    parent.add(object);
    return object;
  }

  function cylinder(parent, top, bottom, height, y, surface, segments = 96) {
    return mesh(parent, new THREE.CylinderGeometry(top, bottom, height, segments), surface, 0, y);
  }

  function ring(parent, radius, tube, y, surface) {
    const object = mesh(parent, new THREE.TorusGeometry(radius, tube, 8, 96), surface, 0, y);
    object.rotation.x = Math.PI / 2;
    return object;
  }

  function oval(parent, surface, x, y, z, sx, sy, sz, tilt = 0) {
    const object = mesh(parent, sphere, surface, x, y, z);
    object.scale.set(sx, sy, sz);
    object.rotation.z = tilt;
    return object;
  }

  function rod(parent, surface, start, end, radius) {
    const a = new THREE.Vector3(...start);
    const b = new THREE.Vector3(...end);
    const axis = new THREE.Vector3().subVectors(b, a);
    const object = mesh(parent, unitRod, surface);
    object.position.copy(a).addScaledVector(axis, 0.5);
    object.quaternion.setFromUnitVectors(up, axis.clone().normalize());
    object.scale.set(radius, axis.length(), radius);
    return object;
  }

  // Fester Sockel, darüber Drehscheibe und zentraler Schaft.
  cylinder(root, 6.88, 6.88, 0.26, 0.13, dark);
  ring(root, 6.90, 0.10, 0.16, gold);
  cylinder(rotor, 6.76, 6.82, 0.16, 0.34, lacquer);
  cylinder(rotor, 6.69, 6.69, 0.05, 0.445, wood);
  ring(rotor, 6.73, 0.045, 0.43, gold);
  cylinder(rotor, 0.65, 0.84, 3.60, 2.25, dark, 32);
  for (const y of [0.62, 1.22, 3.62, 3.94]) {
    ring(rotor, 0.86 - (y - 0.45) * 0.05, 0.055, y, gold);
  }

  // Geschlossene Dachunterseite und gestreifte, geschwungene Dachhaut.
  cylinder(rotor, 6.94, 6.84, 0.26, 4.14, lacquer);
  ring(rotor, 6.81, 0.055, 4.02, gold);
  ring(rotor, 6.92, 0.08, 4.26, gold);
  const profile = [
    [7.00, 4.26],
    [6.88, 4.39],
    [6.45, 4.51],
    [5.62, 4.66],
    [4.54, 4.91],
    [3.44, 5.26],
    [2.30, 5.66],
    [1.22, 5.98],
    [0.52, 6.11],
    [0.00, 6.13],
  ].map(([radius, y]) => new THREE.Vector2(radius, y));
  const sectorCount = 16;
  const sectorAngle = TAU / sectorCount;
  const roofSector = new THREE.LatheGeometry(profile, 6, 0, sectorAngle);

  for (let i = 0; i < sectorCount; i += 1) {
    const panel = mesh(rotor, roofSector, i % 2 === 0 ? lacquer : ivory);
    panel.rotation.y = i * sectorAngle;
    panel.castShadow = true;
  }

  for (let i = 0; i < 48; i += 1) {
    const angle = TAU * i / 48;
    oval(rotor, bulbs, 6.86 * Math.cos(angle), 4.12, 6.86 * Math.sin(angle), 0.075, 0.075, 0.075);
  }

  // Vergoldeter Kronenabschluss; Oberkante bei lokal y = 6,8.
  cylinder(rotor, 0.44, 0.52, 0.14, 6.16, gold, 48);
  ring(rotor, 0.42, 0.048, 6.24, gold);
  for (let i = 0; i < 6; i += 1) {
    const angle = TAU * i / 6;
    const x = Math.cos(angle);
    const z = Math.sin(angle);
    rod(rotor, gold, [0.39 * x, 6.21, 0.39 * z], [0.51 * x, 6.60, 0.51 * z], 0.05);
    oval(rotor, gold, 0.51 * x, 6.62, 0.51 * z, 0.073, 0.073, 0.073);
  }
  rod(rotor, gold, [0, 6.20, 0], [0, 6.70, 0], 0.065);
  oval(rotor, gold, 0, 6.725, 0, 0.075, 0.075, 0.075);

  function addHorse(parent, index) {
    const horse = new THREE.Group();
    horse.name = `Karussellpferd_${index + 1}`;
    horse.position.y = 1.90 + (index % 2 === 0 ? 0.20 : -0.18);
    parent.add(horse);

    const coat = coats[index % coats.length];
    const mane = manes[index % manes.length];
    oval(horse, coat, -0.05, 0, 0, 0.79, 0.32, 0.27);
    oval(horse, coat, 0.45, 0.04, 0, 0.33, 0.34, 0.26);
    oval(horse, coat, 0.59, 0.34, 0, 0.49, 0.20, 0.19, 1.15);
    oval(horse, mane, 0.50, 0.45, 0, 0.37, 0.075, 0.17, 1.14);
    oval(horse, coat, 0.83, 0.68, 0, 0.32, 0.18, 0.16, -0.24);
    oval(horse, coat, 1.05, 0.58, 0, 0.17, 0.115, 0.135, -0.24);
    oval(horse, ivory, 1.15, 0.56, 0, 0.095, 0.085, 0.105);
    oval(horse, mane, 0.82, 0.82, 0, 0.16, 0.055, 0.15, -0.32);

    for (const side of [-1, 1]) {
      oval(horse, coat, 0.69, 0.86, side * 0.09, 0.062, 0.156, 0.062, 0.15);
      oval(horse, eye, 0.91, 0.72, side * 0.145, 0.035, 0.030, 0.018);
      oval(horse, gold, 0.95, 0.57, side * 0.137, 0.025, 0.107, 0.025, 0.30);
    }

    const legs = [
      [[0.46, -0.16, 0.16], [0.79, -0.42, 0.17], [0.70, -0.66, 0.17]],
      [[0.40, -0.16, -0.16], [0.55, -0.51, -0.17], [0.94, -0.59, -0.17]],
      [[-0.54, -0.15, 0.17], [-0.76, -0.48, 0.18], [-1.00, -0.67, 0.18]],
      [[-0.55, -0.14, -0.17], [-0.43, -0.52, -0.18], [-0.69, -0.77, -0.18]],
    ];
    for (const [hip, knee, foot] of legs) {
      rod(horse, coat, hip, knee, 0.097);
      oval(horse, coat, ...knee, 0.091, 0.091, 0.091);
      rod(horse, coat, knee, foot, 0.065);
      oval(horse, hoof, ...foot, 0.115, 0.082, 0.090, -0.15);
    }

    const tail = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-0.67, 0.11, 0),
      new THREE.Vector3(-0.99, 0.03, 0.04),
      new THREE.Vector3(-1.22, -0.25, 0.09),
      new THREE.Vector3(-1.39, -0.39, 0.14),
    ]);
    mesh(horse, new THREE.TubeGeometry(tail, 12, 0.071, 8, false), mane);
    oval(horse, gold, -0.15, 0.22, 0, 0.39, 0.13, 0.30);
    oval(horse, lacquer, -0.17, 0.29, 0, 0.33, 0.12, 0.26);
  }

  for (let i = 0; i < 8; i += 1) {
    const angle = TAU * i / 8;
    const mount = new THREE.Group();
    mount.position.set(4.75 * Math.cos(angle), 0, 4.75 * Math.sin(angle));
    mount.rotation.y = Math.PI / 2 - angle;
    rotor.add(mount);

    rod(mount, gold, [-0.14, 0.47, 0], [-0.14, 4.06, 0], 0.055);
    oval(mount, gold, -0.14, 0.53, 0, 0.11, 0.07, 0.11);
    oval(mount, gold, -0.14, 4.00, 0, 0.11, 0.07, 0.11);
    addHorse(mount, i);
  }

  // Pro Instanz mit einem THREE.AnimationMixer für root abspielen.
  // Der Clip läuft mit der Standardaktion von Three.js in Endlosschleife.
  const duration = 48;
  root.animations.push(new THREE.AnimationClip('Kronenkarussell_Umlauf', duration, [
    new THREE.NumberKeyframeTrack('Kronenrotor.rotation[y]', [0, duration], [0, TAU]),
  ]));

  return root;
}
window.FREIFAHRT_ASSETS.karussellkrone = createKarussellkrone;
})();

// ---- ringsegment.js (createRingsegment) ----
(function () {
'use strict';
const THREE = window.THREE;
const INNER_RADIUS = 7;
const OUTER_RADIUS = 12;
const SWEEP = Math.PI / 4;
const THICKNESS = 0.08;

function createRingsegment(variant = 'a') {
  const shape = new THREE.Shape();

  shape.moveTo(OUTER_RADIUS, 0);
  shape.absarc(0, 0, OUTER_RADIUS, 0, SWEEP, false);
  shape.lineTo(INNER_RADIUS * Math.cos(SWEEP), INNER_RADIUS * Math.sin(SWEEP));
  shape.absarc(0, 0, INNER_RADIUS, SWEEP, 0, true);
  shape.closePath();

  const geometry = new THREE.ExtrudeGeometry(shape, {
    depth: THICKNESS,
    bevelEnabled: false,
    curveSegments: 32,
  });

  // Die Oberseite liegt bündig bei y = 0; die Dicke liegt unter dem Platz.
  geometry.rotateX(-Math.PI / 2);
  geometry.translate(0, -THICKNESS, 0);

  const material = new THREE.MeshStandardMaterial({
    color: variant === 'b' ? 0xb99567 : 0xd3b68d,
    roughness: 0.92,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -1,
  });

  // Acht Instanzen am selben Mittelpunkt mit rotation.y = i * SWEEP
  // schließen den Ring. Die Bodenkollision bleibt beim Festplatzboden.
  const segment = new THREE.Mesh(geometry, material);
  segment.name = 'ringsegment';
  segment.receiveShadow = true;
  return segment;
}
window.FREIFAHRT_ASSETS.ringsegment = createRingsegment;
})();

// ---- fahrkartenknipser.js (createFahrkartenknipser) ----
(function () {
'use strict';
const THREE = window.THREE;
// fahrkartenknipser.js
// A = West, B = Ost, C = Nord, D = Süd. Der Ursprung liegt mittig am Boden.
// Die Levelsteuerung wertet Bedienzeit, Stempelpaare und Phasenwechsel aus.

const STATIONEN = {
  a: { richtung: 'west', schild: 'WESTEN', pfeil: Math.PI / 2, startAktiv: true },
  b: { richtung: 'ost', schild: 'OSTEN', pfeil: -Math.PI / 2, startAktiv: true },
  c: { richtung: 'nord', schild: 'NORDEN', pfeil: 0, startAktiv: false },
  d: { richtung: 'sued', schild: 'SÜDEN', pfeil: Math.PI, startAktiv: false },
};

const VARIANTEN = new Map([
  ['a', 'a'], ['west', 'a'], ['westen', 'a'],
  ['b', 'b'], ['ost', 'b'], ['osten', 'b'],
  ['c', 'c'], ['nord', 'c'], ['norden', 'c'],
  ['d', 'd'], ['süd', 'd'], ['sued', 'd'], ['süden', 'd'], ['sueden', 'd'],
]);

const GLYPHEN = {
  D: ['11110', '10001', '10001', '10001', '10001', '10001', '11110'],
  E: ['11111', '10000', '10000', '11110', '10000', '10000', '11111'],
  N: ['10001', '11001', '11001', '10101', '10011', '10011', '10001'],
  O: ['01110', '10001', '10001', '10001', '10001', '10001', '01110'],
  R: ['11110', '10001', '10001', '11110', '10100', '10010', '10001'],
  S: ['01111', '10000', '10000', '01110', '00001', '00001', '11110'],
  T: ['11111', '00100', '00100', '00100', '00100', '00100', '00100'],
  Ü: ['01010', '00000', '10001', '10001', '10001', '10001', '10001', '10001', '01110'],
  W: ['10001', '10001', '10001', '10101', '10101', '11011', '10001'],
};

function schriftGeometrie(text, raster) {
  const positionen = [];
  const links = -(text.length * 6 - 1) * raster / 2;

  for (let zeichen = 0; zeichen < text.length; zeichen += 1) {
    const glyph = GLYPHEN[text[zeichen]];
    const oben = (glyph.length - 7) * raster + 3.5 * raster;

    for (let zeile = 0; zeile < glyph.length; zeile += 1) {
      for (let spalte = 0; spalte < 5; spalte += 1) {
        if (glyph[zeile][spalte] !== '1') continue;
        const x0 = links + (zeichen * 6 + spalte) * raster;
        const x1 = x0 + raster;
        const y1 = oben - zeile * raster;
        const y0 = y1 - raster;
        positionen.push(
          x0, y0, 0, x1, y0, 0, x1, y1, 0,
          x0, y0, 0, x1, y1, 0, x0, y1, 0,
        );
      }
    }
  }

  const geometrie = new THREE.BufferGeometry();
  geometrie.setAttribute('position', new THREE.Float32BufferAttribute(positionen, 3));
  return geometrie;
}

function polygon(punkte) {
  const form = new THREE.Shape();
  form.moveTo(...punkte[0]);
  for (const punkt of punkte.slice(1)) form.lineTo(...punkt);
  form.closePath();
  return new THREE.ShapeGeometry(form);
}

function quader(eltern, material, breite, hoehe, tiefe, x, y, z, schatten = false) {
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(breite, hoehe, tiefe), material);
  mesh.position.set(x, y, z);
  mesh.castShadow = schatten;
  mesh.receiveShadow = schatten;
  eltern.add(mesh);
  return mesh;
}

function flaeche(eltern, geometrie, material, x, y, z) {
  const mesh = new THREE.Mesh(geometrie, material);
  mesh.position.set(x, y, z);
  eltern.add(mesh);
  return mesh;
}

function baueHebel(eltern, metall, griffMaterial) {
  const fuss = new THREE.Vector3(0.338, 0.745, 0.346);
  const spitze = new THREE.Vector3(0.428, 0.874, 0.367);
  const achse = spitze.clone().sub(fuss);
  const hebel = new THREE.Mesh(
    new THREE.CylinderGeometry(0.012, 0.016, achse.length(), 10),
    metall,
  );
  hebel.position.copy(fuss).lerp(spitze, 0.5);
  hebel.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), achse.normalize());
  eltern.add(hebel);
  flaeche(eltern, new THREE.SphereGeometry(0.026, 12, 8), griffMaterial, ...spitze.toArray());
}

function createFahrkartenknipser(variant = 'a') {
  const schluessel = VARIANTEN.get(String(variant).trim().toLowerCase());
  if (!schluessel) throw new RangeError(`Unbekannte Fahrkartenknipser-Variante: ${variant}`);
  const station = STATIONEN[schluessel];

  const gruppe = new THREE.Group();
  gruppe.name = `Fahrkartenknipser ${station.schild}`;
  Object.assign(gruppe.userData, {
    variant: schluessel,
    direction: station.richtung,
    interactionRadius: 1.5,
    interactionDuration: 1,
    interactionAnchor: [0, 0, 0],
    dimensions: { width: 1.2, depth: 0.8, height: 1.4 },
  });

  const metall = new THREE.MeshStandardMaterial({
    color: 0xa87a46, metalness: 0.62, roughness: 0.36,
  });
  const gehaeuse = new THREE.MeshStandardMaterial({
    color: 0x28474c, metalness: 0.22, roughness: 0.55,
  });
  const blende = new THREE.MeshStandardMaterial({ color: 0x173036, roughness: 0.62 });
  const dunkel = new THREE.MeshStandardMaterial({ color: 0x111b1e, roughness: 0.68 });
  const schrift = new THREE.MeshBasicMaterial({ color: 0xffefd2 });
  const pfeilgrund = new THREE.MeshBasicMaterial({ color: 0x324a4d });
  const aktivLampe = new THREE.MeshStandardMaterial({ roughness: 0.32 });
  const symbolMaterialien = {
    pflaume: new THREE.MeshBasicMaterial(),
    aprikose: new THREE.MeshBasicMaterial(),
  };
  const teamfarben = { pflaume: 0x713ec4, aprikose: 0xffb34d };
  const stempel = { pflaume: false, aprikose: false };
  let aktiv = false;

  quader(gruppe, dunkel, 1.2, 0.12, 0.8, 0, 0.06, 0, true);
  quader(gruppe, metall, 1.1, 0.05, 0.72, 0, 0.145, 0, true);
  quader(gruppe, gehaeuse, 0.98, 0.75, 0.62, 0, 0.545, 0, true);
  quader(gruppe, metall, 1.12, 0.10, 0.76, 0, 0.97, 0, true);
  quader(gruppe, gehaeuse, 0.92, 0.32, 0.46, 0, 1.18, 0, true);
  quader(gruppe, metall, 1.04, 0.06, 0.58, 0, 1.37, 0, true);

  const richtungstext = schriftGeometrie(station.schild, 0.016);
  const pfeil = polygon([
    [-0.018, -0.053], [0.018, -0.053], [0.018, 0.002],
    [0.054, 0.002], [0, 0.057], [-0.054, 0.002], [-0.018, 0.002],
  ]);
  const raute = polygon([[0, -0.058], [0.058, 0], [0, 0.058], [-0.058, 0]]);
  const kreis = new THREE.CircleGeometry(0.052, 32);
  const symbolfassung = new THREE.CircleGeometry(0.078, 32);
  const pfeilfassung = new THREE.CircleGeometry(0.088, 32);

  // Beide Anlaufseiten zeigen denselben Richtungshinweis und denselben Zustand.
  for (const winkel of [0, Math.PI]) {
    const seite = new THREE.Group();
    seite.rotation.y = winkel;
    gruppe.add(seite);

    quader(seite, dunkel, 0.86, 0.26, 0.018, 0, 1.18, 0.233);
    flaeche(seite, richtungstext, schrift, -0.103, 1.205, 0.244);
    flaeche(seite, pfeilfassung, pfeilgrund, 0.319, 1.205, 0.244);
    flaeche(seite, pfeil, schrift, 0.319, 1.205, 0.245).rotation.z = station.pfeil;
    quader(seite, metall, 0.59, 0.032, 0.015, -0.103, 1.088, 0.246);
    quader(seite, aktivLampe, 0.55, 0.018, 0.012, -0.103, 1.088, 0.254);

    quader(seite, blende, 0.86, 0.58, 0.016, 0, 0.554, 0.314);
    quader(seite, metall, 0.53, 0.116, 0.026, -0.045, 0.77, 0.333);
    quader(seite, dunkel, 0.43, 0.033, 0.008, -0.045, 0.779, 0.348);
    quader(seite, gehaeuse, 0.45, 0.02, 0.036, -0.045, 0.742, 0.35);

    flaeche(seite, symbolfassung, dunkel, -0.18, 0.53, 0.324);
    flaeche(seite, symbolfassung, dunkel, 0.18, 0.53, 0.324);
    flaeche(seite, raute, symbolMaterialien.pflaume, -0.18, 0.53, 0.326);
    flaeche(seite, kreis, symbolMaterialien.aprikose, 0.18, 0.53, 0.326);

    baueHebel(seite, metall, dunkel);
  }

  gruppe.setActive = (wert) => {
    aktiv = Boolean(wert);
    aktivLampe.color.setHex(aktiv ? 0xfff4cf : 0x465453);
    aktivLampe.emissive.setHex(aktiv ? 0xffdc8e : 0x000000);
    aktivLampe.emissiveIntensity = aktiv ? 1.3 : 0;
  };

  // Ein Stempel verändert ausschließlich den Zustand des angegebenen Teams.
  gruppe.setStamped = (team, wert = true) => {
    if (!Object.hasOwn(stempel, team)) throw new RangeError(`Unbekanntes Team: ${team}`);
    stempel[team] = Boolean(wert);
    symbolMaterialien[team].color.setHex(stempel[team] ? teamfarben[team] : 0x566265);
  };

  gruppe.resetStamps = () => {
    gruppe.setStamped('pflaume', false);
    gruppe.setStamped('aprikose', false);
  };

  gruppe.getState = () => ({ active: aktiv, stamped: { ...stempel } });

  gruppe.setActive(station.startAktiv);
  gruppe.resetStamps();
  return gruppe;
}
window.FREIFAHRT_ASSETS.fahrkartenknipser = createFahrkartenknipser;
})();

// ---- paaranzeige.js (createPaaranzeige) ----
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

const WIDTH = 2.4;
const DEPTH = 0.25;
const HEIGHT = 1.2;
const PHASE_COUNT = 12;
const PHASE_SECONDS = 30;
const WARNING_SECONDS = 3;

const PAIRS = [
  { labelKey: 'models.paaranzeige.pair.weost', de: 'WEST / OST', arrows: [Math.PI, 0] },
  { labelKey: 'models.paaranzeige.pair.nosued', de: 'NORD / SÜD', arrows: [-Math.PI / 2, Math.PI / 2] },
];

const TEAMS = [
  { labelKey: 'models.paaranzeige.team.pflaume', de: 'PFLAUME', color: '#713EC4', symbol: 'diamond' },
  { labelKey: 'models.paaranzeige.team.aprikose', de: 'APRIKOSE', color: '#FFB34D', symbol: 'circle' },
];

function teamLabel(team) {
  return i18nT(team.labelKey, null, team.de);
}

function createCanvas() {
  if (typeof document !== 'undefined') {
    const canvas = document.createElement('canvas');
    canvas.width = 1024;
    canvas.height = 512;
    return canvas;
  }
  if (typeof OffscreenCanvas !== 'undefined') {
    return new OffscreenCanvas(1024, 512);
  }
  throw new Error('Die Paaranzeige benötigt einen 2D-Canvas.');
}

function drawText(ctx, value, x, y, size, {
  color = '#F5F8F7',
  align = 'center',
  weight = 700,
  font = 'system-ui, sans-serif',
} = {}) {
  ctx.font = `${weight} ${size}px ${font}`;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.fillStyle = color;
  ctx.fillText(value, x, y);
}

function drawArrow(ctx, x, y, angle) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.beginPath();
  ctx.moveTo(-19, 0);
  ctx.lineTo(19, 0);
  ctx.moveTo(6, -13);
  ctx.lineTo(19, 0);
  ctx.lineTo(6, 13);
  ctx.strokeStyle = '#F5F8F7';
  ctx.lineWidth = 5;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.stroke();
  ctx.restore();
}

function drawScore(ctx, x, team, score) {
  const y = 320;
  const width = 458;
  const height = 116;
  const symbolX = x + 42;
  const symbolY = y + height / 2;

  ctx.fillStyle = '#182631';
  ctx.fillRect(x, y, width, height);
  ctx.fillStyle = team.color;
  ctx.fillRect(x, y, 6, height);

  ctx.beginPath();
  if (team.symbol === 'diamond') {
    ctx.moveTo(symbolX, symbolY - 20);
    ctx.lineTo(symbolX + 20, symbolY);
    ctx.lineTo(symbolX, symbolY + 20);
    ctx.lineTo(symbolX - 20, symbolY);
    ctx.closePath();
  } else {
    ctx.arc(symbolX, symbolY, 18, 0, Math.PI * 2);
  }
  ctx.fillStyle = team.color;
  ctx.fill();
  ctx.strokeStyle = '#F5F8F7';
  ctx.lineWidth = 2;
  ctx.stroke();

  drawText(ctx, teamLabel(team), x + 78, symbolY, 30, { align: 'left' });
  drawText(ctx, String(score), x + width - 24, symbolY, 60, {
    align: 'right',
    font: 'monospace',
  });
}

function drawDisplay(ctx, state, secondsToShow, warning, trim) {
  const { phaseIndex, pflaume, aprikose } = state;
  const finished = phaseIndex === PHASE_COUNT;
  const activePair = finished ? null : PAIRS[phaseIndex % PAIRS.length];
  const nextPair = warning ? PAIRS[(phaseIndex + 1) % PAIRS.length] : null;

  ctx.fillStyle = '#0A1016';
  ctx.fillRect(0, 0, 1024, 512);
  ctx.strokeStyle = trim;
  ctx.lineWidth = 6;
  ctx.strokeRect(13, 13, 998, 486);

  ctx.fillStyle = '#182631';
  ctx.fillRect(42, 42, 630, 182);
  ctx.fillRect(692, 42, 290, 182);

  const muted = '#C5D2DA';
  drawText(ctx, finished ? i18nT('models.paaranzeige.result', null, 'ERGEBNIS') : i18nT('models.paaranzeige.activePair', null, 'AKTIVES PAAR'), 357, 78, 24, {
    color: muted,
  });

  if (activePair) {
    drawArrow(ctx, 111, 151, activePair.arrows[0]);
    drawText(ctx, i18nT(activePair.labelKey, null, activePair.de), 357, 151, 56);
    drawArrow(ctx, 603, 151, activePair.arrows[1]);
  } else {
    drawText(ctx, i18nT('models.paaranzeige.gameOver', null, 'SPIELENDE'), 357, 151, 56);
  }

  drawText(ctx, i18nT('models.paaranzeige.phaseTime', null, 'PHASENZEIT'), 837, 78, 24, { color: muted });
  drawText(ctx, `00:${String(secondsToShow).padStart(2, '0')}`, 837, 151, 68, {
    font: 'monospace',
  });

  let status = i18nT('models.paaranzeige.stampPair', null, 'STEMPELPAAR');
  if (finished) {
    status = pflaume === aprikose
      ? i18nT('models.paaranzeige.draw', null, 'UNENTSCHIEDEN')
      : i18nT('models.paaranzeige.wins', { team: pflaume > aprikose ? teamLabel(TEAMS[0]) : teamLabel(TEAMS[1]) }, '{team} GEWINNT');
  } else if (nextPair) {
    status = i18nT('models.paaranzeige.switchIn', { seconds: secondsToShow, pair: i18nT(nextPair.labelKey, null, nextPair.de) }, 'WECHSEL IN {seconds} s: {pair}');
  }

  ctx.fillStyle = warning ? '#F7D489' : '#111B24';
  ctx.fillRect(42, 242, 940, 60);
  drawText(ctx, status, 512, 272, 26, {
    color: warning ? '#151109' : muted,
  });

  drawScore(ctx, 42, TEAMS[0], pflaume);
  drawScore(ctx, 524, TEAMS[1], aprikose);

  drawText(
    ctx,
    finished
      ? i18nT('models.paaranzeige.phasesPlayed', { count: PHASE_COUNT }, '{count} PHASEN GESPIELT')
      : i18nT('models.paaranzeige.phaseOf', { phase: phaseIndex + 1, count: PHASE_COUNT }, 'PHASE {phase} / {count}'),
    512,
    468,
    22,
    { color: muted },
  );
}

function validateScore(score, team) {
  if (!Number.isInteger(score) || score < 0 || score > PHASE_COUNT) {
    throw new RangeError(`Der Punktestand für ${team} muss ganzzahlig zwischen 0 und 12 liegen.`);
  }
}

/**
 * Erstellt eine Paaranzeige mit 2,4 × 0,25 × 1,2 m (X × Z × Y).
 * Der Ursprung liegt mittig an der Unterkante; die Leseseite zeigt nach +Z.
 * Pro Pavillon eine Instanz über dem Ausgang platzieren und zum Laufweg drehen.
 * Variante „b“ ändert nur das Gehäuse; die Anzeige bleibt in beiden Varianten teamneutral.
 *
 * Die Spielsteuerung speist beide Instanzen mit demselben Zustand:
 * group.setState({ phaseIndex: 0, remainingSeconds: 30, scores: { pflaume: 0, aprikose: 0 } })
 * Phasen 0–11 sind Spielphasen, Index 12 bedeutet Spielende. Teilupdates sind möglich.
 * Das aktive Paar wechselt nur mit phaseIndex, nicht mit der Timeranzeige.
 * group.dispose() gibt die Ressourcen dieser Instanz frei.
 */
function createPaaranzeige(variant = 'a') {
  const alternate = variant === 'b';
  const trim = alternate ? '#796857' : '#546A76';
  const canvas = createCanvas();
  const ctx = canvas.getContext('2d');

  if (!ctx) {
    throw new Error('Für die Paaranzeige konnte kein 2D-Kontext erstellt werden.');
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;

  const housing = new THREE.MeshStandardMaterial({
    color: alternate ? '#43382F' : '#27343E',
    metalness: 0.2,
    roughness: 0.65,
  });
  const face = new THREE.MeshBasicMaterial({
    map: texture,
    toneMapped: false,
  });
  const geometry = new THREE.BoxGeometry(WIDTH, HEIGHT, DEPTH);
  // BoxGeometry ordnet die Seite +Z dem Materialindex 4 zu.
  const caseMesh = new THREE.Mesh(geometry, [housing, housing, housing, housing, face, housing]);
  caseMesh.name = 'Paaranzeige-Gehäuse';
  caseMesh.position.y = HEIGHT / 2;

  const group = new THREE.Group();
  group.name = `Paaranzeige-${alternate ? 'b' : 'a'}`;
  group.add(caseMesh);

  let state = { phaseIndex: 0, remainingSeconds: PHASE_SECONDS, pflaume: 0, aprikose: 0 };
  let displayKey = null;
  let disposed = false;

  function refresh() {
    const { phaseIndex, remainingSeconds, pflaume, aprikose } = state;
    const finished = phaseIndex === PHASE_COUNT;
    const secondsToShow = finished ? 0 : Math.ceil(remainingSeconds);
    const warning = phaseIndex < PHASE_COUNT - 1
      && remainingSeconds > 0
      && remainingSeconds <= WARNING_SECONDS;
    const key = `${i18nLang()}:${phaseIndex}:${secondsToShow}:${Number(warning)}:${pflaume}:${aprikose}`;

    if (key !== displayKey) {
      drawDisplay(ctx, state, secondsToShow, warning, trim);
      texture.needsUpdate = true;
      displayKey = key;
    }
  }

  group.setState = function setState({
    phaseIndex = state.phaseIndex,
    remainingSeconds = phaseIndex === state.phaseIndex ? state.remainingSeconds : PHASE_SECONDS,
    scores: { pflaume = state.pflaume, aprikose = state.aprikose } = {},
  } = {}) {
    if (disposed) {
      throw new Error('Die Paaranzeige wurde bereits freigegeben.');
    }
    if (!Number.isInteger(phaseIndex) || phaseIndex < 0 || phaseIndex > PHASE_COUNT) {
      throw new RangeError('Der Phasenindex muss ganzzahlig zwischen 0 und 12 liegen.');
    }
    if (!Number.isFinite(remainingSeconds)) {
      throw new TypeError('Die verbleibende Phasenzeit muss eine endliche Zahl sein.');
    }
    validateScore(pflaume, TEAMS[0].de);
    validateScore(aprikose, TEAMS[1].de);

    state = {
      phaseIndex,
      remainingSeconds: phaseIndex === PHASE_COUNT
        ? 0
        : THREE.MathUtils.clamp(remainingSeconds, 0, PHASE_SECONDS),
      pflaume,
      aprikose,
    };
    refresh();
    return group;
  };

  group.dispose = function dispose() {
    if (disposed) return;
    disposed = true;
    if (I18N && I18N.offChange) I18N.offChange(onLangChange);
    group.remove(caseMesh);
    geometry.dispose();
    housing.dispose();
    face.dispose();
    texture.dispose();
  };

  // Sprachwechsel: Anzeige neu zeichnen (Texte werden erst maleseits nachgeschlagen).
  const I18N = (typeof window !== 'undefined') ? window.I18N : null;
  const onLangChange = function () {
    displayKey = null;
    refresh();
  };
  if (I18N && I18N.onChange) I18N.onChange(onLangChange);

  refresh();
  return group;
}
window.FREIFAHRT_ASSETS.paaranzeige = createPaaranzeige;
})();

// ---- losbude.js (createLosbude) ----
(function () {
'use strict';
const THREE = window.THREE;
function createLosbude(variant = 'a') {
  const booth = new THREE.Group();
  booth.name = 'Losbude';

  // Lokaler Ursprung: Bodenmitte. Die Schauseite zeigt nach +Z.
  // Der Levelaufbau hält diese Grundfläche außerhalb der Knipser-Interaktionsbereiche.
  booth.userData.collider = {
    type: 'box',
    center: [0, 1.4, 0],
    size: [3.2, 2.8, 2.4],
    solid: true,
    walkable: false,
  };

  const palette = variant === 'b'
    ? { wood: 0x245b60, trim: 0x173e43, stripe: 0x398784, accent: 0xf0b868 }
    : { wood: 0x873c38, trim: 0x58282b, stripe: 0xb74e43, accent: 0xeab060 };

  const painted = (color, roughness = 0.8) =>
    new THREE.MeshStandardMaterial({ color, roughness });

  const wood = painted(palette.wood);
  const trim = painted(palette.trim);
  const stripe = painted(palette.stripe);
  const accent = painted(palette.accent, 0.55);
  const cream = painted(0xffe4b0);
  const backing = painted(0x242129);
  const lettering = new THREE.MeshBasicMaterial({ color: 0xffe8ba });

  function addMesh(name, geometry, material, x, y, z) {
    const mesh = new THREE.Mesh(geometry, material);
    mesh.name = name;
    mesh.position.set(x, y, z);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    booth.add(mesh);
    return mesh;
  }

  function box(name, width, height, depth, x, y, z, material) {
    return addMesh(name, new THREE.BoxGeometry(width, height, depth), material, x, y, z);
  }

  box('Sockel', 3.12, 0.12, 2.22, 0, 0.06, 0, trim);
  box('Geschlossener Budenkörper', 3, 2.34, 2.06, 0, 1.29, 0, wood);

  for (const x of [-1.44, 1.44]) {
    for (const z of [-1.01, 1.01]) {
      box('Eckpfosten', 0.14, 2.3, 0.15, x, 1.27, z, trim);
    }
  }

  for (const x of [-1.507, 1.507]) {
    box('Seitlicher Zierfries', 0.034, 0.11, 1.85, x, 1.95, 0, accent);
    box('Seitliche Sockelleiste', 0.04, 0.13, 1.85, x, 0.28, 0, trim);
  }

  box('Rückwandfries', 2.78, 0.11, 0.04, 0, 1.95, -1.042, accent);
  box('Rückwandleiste', 2.78, 0.13, 0.04, 0, 0.28, -1.042, trim);

  box('Geschlossene Auslage', 2.58, 0.94, 0.06, 0, 1.4, 1.044, backing);
  box('Oberer Auslagenrahmen', 2.72, 0.09, 0.12, 0, 1.9, 1.053, trim);
  for (const x of [-1.32, 1.32]) {
    box('Seitlicher Auslagenrahmen', 0.08, 0.98, 0.12, x, 1.4, 1.053, trim);
  }
  box('Verkaufstheke', 2.88, 0.095, 0.22, 0, 0.93, 1.09, accent);

  for (let i = 0; i < 5; i++) {
    const x = (i - 2) * 0.55;
    box('Frontkassette', 0.45, 0.52, 0.04, x, 0.5, 1.044, trim);
    box('Kassettenfüllung', 0.35, 0.42, 0.03, x, 0.5, 1.073, wood);
  }

  for (const x of [-0.84, -0.42, 0, 0.42, 0.84]) {
    const y = x === 0 ? 1.46 : 1.37;
    const ticket = box('Dekorlos', 0.24, 0.32, 0.025, x, y, 1.087, cream);
    ticket.rotation.z = -x * 0.16;
    const token = addMesh(
      'Losmarke',
      new THREE.CylinderGeometry(0.057, 0.057, 0.018, 16),
      stripe,
      x, y, 1.108,
    );
    token.rotation.x = Math.PI / 2;
  }

  box('Schildrahmen', 2.64, 0.44, 0.12, 0, 2.16, 1.07, accent);
  box('Schildfläche', 2.49, 0.33, 0.035, 0, 2.16, 1.133, trim);

  const glyphs = {
    L: ['10000', '10000', '10000', '10000', '11111'],
    O: ['01110', '10001', '10001', '10001', '01110'],
    S: ['01111', '10000', '01110', '00001', '11110'],
    B: ['11110', '10001', '11110', '10001', '11110'],
    U: ['10001', '10001', '10001', '10001', '01110'],
    D: ['11110', '10001', '10001', '10001', '11110'],
    E: ['11111', '10000', '11110', '10000', '11111'],
  };

  const label = 'LOSBUDE';
  const pitch = 0.047;
  const pixels = [];

  for (let i = 0; i < label.length; i++) {
    const rows = glyphs[label[i]];
    for (let row = 0; row < rows.length; row++) {
      for (let col = 0; col < rows[row].length; col++) {
        if (rows[row][col] === '1') {
          pixels.push([
            (i * 6 + col - (label.length * 6 - 2) / 2) * pitch,
            2.16 + (2 - row) * pitch,
          ]);
        }
      }
    }
  }

  const text = new THREE.InstancedMesh(
    new THREE.BoxGeometry(pitch, pitch, 0.009),
    lettering,
    pixels.length,
  );
  text.name = label;
  const matrix = new THREE.Matrix4();
  pixels.forEach(([x, y], index) => {
    text.setMatrixAt(index, matrix.makeTranslation(x, y, 1.155));
  });
  text.instanceMatrix.needsUpdate = true;
  booth.add(text);

  const roofProfile = new THREE.Shape();
  roofProfile.moveTo(-1.2, 2.42);
  roofProfile.lineTo(1.2, 2.42);
  roofProfile.lineTo(1.2, 2.51);
  roofProfile.lineTo(0, 2.8);
  roofProfile.lineTo(-1.2, 2.51);
  roofProfile.closePath();

  const roofStrip = new THREE.ExtrudeGeometry(roofProfile, {
    depth: 0.32,
    bevelEnabled: false,
  });
  for (let i = 0; i < 10; i++) {
    const roof = addMesh(
      'Dachstreifen',
      roofStrip,
      i % 2 === 0 ? stripe : cream,
      1.6 - i * 0.32, 0, 0,
    );
    roof.rotation.y = -Math.PI / 2;
  }

  return booth;
}
window.FREIFAHRT_ASSETS.losbude = createLosbude;
})();

// ---- seitenpodest.js (createSeitenpodest) ----
(function () {
'use strict';
const THREE = window.THREE;
const WIDTH = 8;
const DEPTH = 6;
const HEIGHT = 1.5;

function createSeitenpodest(variant = 'a') {
  const platform = new THREE.Group();
  platform.name = 'seitenpodest';

  // Variante b ist das um 180° gedrehte Gegenstück.
  // Der Ursprung bleibt für beide Varianten mittig auf Platzniveau.
  const model = new THREE.Group();
  model.rotation.y = variant === 'b' ? Math.PI : 0;
  platform.add(model);

  function material(color, roughness, layer = 0) {
    return new THREE.MeshStandardMaterial({
      color,
      roughness,
      polygonOffset: layer > 0,
      polygonOffsetFactor: -layer,
      polygonOffsetUnits: -layer,
    });
  }

  function inlay(parent, name, width, height, surface, x, y, angle = 0) {
    const mesh = new THREE.Mesh(new THREE.PlaneGeometry(width, height), surface);
    mesh.name = name;
    mesh.position.set(x, y, 0);
    mesh.rotation.z = angle;
    mesh.receiveShadow = true;
    parent.add(mesh);
    return mesh;
  }

  const endWood = material(0x51362d, 0.92);
  const sidePaint = material(0x264e51, 0.84);
  const deckSeams = material(0x42332b, 0.95);
  const underside = material(0x392a24, 0.95);

  const body = new THREE.Mesh(
    new THREE.BoxGeometry(WIDTH, HEIGHT, DEPTH),
    [endWood, endWood, deckSeams, underside, sidePaint, sidePaint],
  );
  body.name = 'seitenpodest-koerper';
  body.position.y = HEIGHT / 2;
  body.castShadow = true;
  body.receiveShadow = true;
  model.add(body);

  // Der Quader ist die Kollisionsform. Alle Zierelemente liegen bündig.
  platform.userData.collider = {
    type: 'box',
    size: [WIDTH, HEIGHT, DEPTH],
    center: [0, HEIGHT / 2, 0],
  };
  platform.userData.walkableTopY = HEIGHT;

  const deck = new THREE.Group();
  deck.name = 'laufflaeche';
  deck.position.y = HEIGHT;
  deck.rotation.x = -Math.PI / 2;
  model.add(deck);

  const plankMaterials = [
    material(0xa5744e, 0.91, 1),
    material(0xb38156, 0.91, 1),
    material(0x996b49, 0.91, 1),
    material(0xad7950, 0.91, 1),
  ];
  const plankCount = 12;
  const plankPitch = DEPTH / plankCount;

  for (let index = 0; index < plankCount; index += 1) {
    inlay(
      deck,
      `bohle-${index + 1}`,
      WIDTH,
      plankPitch - 0.012,
      plankMaterials[(index * 3 + Math.floor(index / 3)) % plankMaterials.length],
      0,
      -DEPTH / 2 + (index + 0.5) * plankPitch,
    );
  }

  const threshold = material(0xe6c68b, 0.88, 2);
  for (const end of [-1, 1]) {
    inlay(deck, 'anschlussmarkierung', 0.12, DEPTH, threshold, end * 3.82, 0);

    // Beide Anschlüsse sind 6 m breit. Lokales +X zeigt vom Podest weg.
    const anchor = new THREE.Object3D();
    anchor.name = end < 0 ? 'rampenanschluss-minus-x' : 'rampenanschluss-plus-x';
    anchor.position.set(end * WIDTH / 2, HEIGHT, 0);
    anchor.rotation.y = end < 0 ? Math.PI : 0;
    anchor.userData.width = DEPTH;
    model.add(anchor);
  }

  const trim = material(0xc99b57, 0.77, 1);
  const panel = material(0x34666a, 0.86, 1);
  const ornament = material(0xf1d29a, 0.79, 2);

  for (const side of [-1, 1]) {
    const fascia = new THREE.Group();
    fascia.name = side < 0 ? 'seitenblende-minus-z' : 'seitenblende-plus-z';
    fascia.position.set(0, 0, side * DEPTH / 2);
    fascia.rotation.y = side < 0 ? Math.PI : 0;
    model.add(fascia);

    inlay(fascia, 'zierleiste-unten', 7.84, 0.07, trim, 0, 0.12);
    inlay(fascia, 'zierleiste-oben', 7.84, 0.07, trim, 0, 1.35);

    for (let index = 0; index < 4; index += 1) {
      const x = (index - 1.5) * 1.9;
      inlay(fascia, 'füllung', 1.73, 0.83, panel, x, 0.74);
      inlay(fascia, 'raute', 0.3, 0.3, ornament, x, 0.74, Math.PI / 4);
    }
  }

  return platform;
}
window.FREIFAHRT_ASSETS.seitenpodest = createSeitenpodest;
})();

// ---- podestrampe.js (createPodestRampe) ----
(function () {
'use strict';
const THREE = window.THREE;
/**
 * Erzeugt eine einzelne, geschlossene Podest­rampe (3 × 6 × 1,5 m).
 * Der Ursprung liegt mittig im Grundriss auf Platzniveau.
 * Der untere Anschluss liegt bei +Z, der obere bei −Z.
 * Für das gegenüberliegende Podestende eine zweite Instanz um Y drehen.
 */
function createPodestRampe(variant = 'a') {
  const halfWidth = 1.5;
  const halfDepth = 3;
  const height = 1.5;

  const lowerLeft = [-halfWidth, 0, halfDepth];
  const lowerRight = [halfWidth, 0, halfDepth];
  const upperLeft = [-halfWidth, height, -halfDepth];
  const upperRight = [halfWidth, height, -halfDepth];
  const rearLeft = [-halfWidth, 0, -halfDepth];
  const rearRight = [halfWidth, 0, -halfDepth];

  const geometry = new THREE.BufferGeometry();
  const positions = [];

  function addFace(materialIndex, ...vertices) {
    const start = positions.length / 3;
    for (const vertex of vertices) positions.push(...vertex);
    geometry.addGroup(start, vertices.length, materialIndex);
  }

  // Die Lauffläche endet unten und oben bündig, ohne Schwellen.
  addFace(0, lowerLeft, lowerRight, upperRight, lowerLeft, upperRight, upperLeft);
  addFace(1, lowerLeft, upperLeft, rearLeft);
  addFace(1, lowerRight, rearRight, upperRight);
  addFace(1, rearLeft, upperLeft, upperRight, rearLeft, upperRight, rearRight);
  addFace(1, lowerLeft, rearLeft, rearRight, lowerLeft, rearRight, lowerRight);

  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geometry.computeVertexNormals();
  geometry.computeBoundingBox();
  geometry.computeBoundingSphere();

  const materials = [
    new THREE.MeshStandardMaterial({
      color: variant === 'b' ? 0xb28f67 : 0xc4a37a,
      roughness: 0.9,
    }),
    new THREE.MeshStandardMaterial({
      color: 0x675144,
      roughness: 0.95,
    }),
  ];

  const ramp = new THREE.Mesh(geometry, materials);
  ramp.name = 'PodestRampe';
  ramp.castShadow = true;
  ramp.receiveShadow = true;
  ramp.userData.lowerConnection = [0, 0, halfDepth];
  ramp.userData.upperConnection = [0, height, -halfDepth];

  return ramp;
}
window.FREIFAHRT_ASSETS.podestrampe = createPodestRampe;
})();

// ---- festplatzbogen.js (createFestplatzbogen) ----
(function () {
'use strict';
const THREE = window.THREE;
function createFestplatzbogen(variant = 'a') {
  // Lokaler Ursprung: Bodenmitte. X = Breite, Y = Höhe, Z = Tiefe.
  // Variante A: Sterne am Nordbogen. Variante B: Streifen am Südbogen.
  const stripes = variant === 'b';
  const group = new THREE.Group();
  group.name = stripes ? 'Festplatzbogen-Sued' : 'Festplatzbogen-Nord';

  const width = 9;
  const depth = 2;
  const height = 12;
  const clearWidth = 6.3;
  const springY = 7.05;
  const pillarWidth = (width - clearWidth) / 2;
  const pillarX = clearWidth / 2 + pillarWidth / 2;
  const bodyDepth = 1.64;

  const palette = stripes
    ? { body: 0x942c28, panel: 0x631c23, accent: 0xe35d36, light: 0xffe3af }
    : { body: 0x17656a, panel: 0x103e49, accent: 0x47a99d, light: 0xffdb78 };

  const finish = (color) => new THREE.MeshStandardMaterial({
    color,
    roughness: 0.68,
  });
  const paint = (color) => new THREE.MeshStandardMaterial({
    color,
    roughness: 0.57,
    side: THREE.DoubleSide,
  });

  const body = finish(palette.body);
  const base = finish(palette.panel);
  const molding = finish(palette.accent);
  const lightPaint = paint(palette.light);
  const accentPaint = paint(palette.accent);

  function box(name, w, h, d, x, y, z, material) {
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), material);
    mesh.name = name;
    mesh.position.set(x, y, z);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    group.add(mesh);
  }

  function facePair(name, shape, x, y, z, material) {
    const geometry = new THREE.ShapeGeometry(shape, 48);
    for (const side of [-1, 1]) {
      const mesh = new THREE.Mesh(geometry, material);
      mesh.name = `${name}-${side === 1 ? 'Vorn' : 'Hinten'}`;
      mesh.position.set(x, y, side * z);
      mesh.receiveShadow = true;
      group.add(mesh);
    }
  }

  function pointOnArch(angle, bandPosition) {
    const rx = clearWidth / 2 + pillarWidth * bandPosition;
    const ry = 3.65 + (height - springY - 3.65) * bandPosition;
    return [rx * Math.cos(angle), ry * Math.sin(angle)];
  }

  function archBand(start, end, inner, outer) {
    const shape = new THREE.Shape();
    const steps = Math.max(4, Math.ceil(96 * (end - start) / Math.PI));

    shape.moveTo(...pointOnArch(start, outer));
    for (let i = 1; i <= steps; i++) {
      shape.lineTo(...pointOnArch(start + (end - start) * i / steps, outer));
    }
    for (let i = steps; i >= 0; i--) {
      shape.lineTo(...pointOnArch(start + (end - start) * i / steps, inner));
    }
    shape.closePath();
    return shape;
  }

  function star(radius) {
    const shape = new THREE.Shape();
    for (let i = 0; i < 10; i++) {
      const angle = Math.PI / 2 + i * Math.PI / 5;
      const r = i % 2 === 0 ? radius : radius * 0.43;
      const x = Math.cos(angle) * r;
      const y = Math.sin(angle) * r;
      if (i === 0) shape.moveTo(x, y);
      else shape.lineTo(x, y);
    }
    shape.closePath();
    return shape;
  }

  function pillarStripe() {
    const shape = new THREE.Shape();
    shape.moveTo(-0.46, -0.27);
    shape.lineTo(0.46, 0.01);
    shape.lineTo(0.46, 0.28);
    shape.lineTo(-0.46, 0);
    shape.closePath();
    return shape;
  }

  for (const side of [-1, 1]) {
    const x = side * pillarX;
    const name = side < 0 ? 'Linker-Pfeiler' : 'Rechter-Pfeiler';
    box(`${name}-Sockel`, pillarWidth, 0.28, depth, x, 0.14, 0, base);
    box(`${name}-Sockelgesims`, pillarWidth, 0.22, 1.86, x, 0.39, 0, molding);
    box(`${name}-Schaft`, pillarWidth, 6.28, bodyDepth, x, 3.64, 0, body);
    box(`${name}-Kapitell`, pillarWidth, springY - 6.78, 1.86,
      x, (springY + 6.78) / 2, 0, molding);

    for (const front of [-1, 1]) {
      box(`${name}-Zierfeld`, 1.08, 5.6, 0.06,
        x, 3.64, front * 0.835, base);
    }

    if (stripes) {
      for (let i = 0; i < 11; i++) {
        facePair(`${name}-Streifen-${i + 1}`, pillarStripe(),
          x, 1.24 + i * 0.48, 0.868, i % 2 === 0 ? lightPaint : accentPaint);
      }
    } else {
      for (const [i, y] of [1.63, 3.64, 5.65].entries()) {
        facePair(`${name}-Stern-${i + 1}`, star(i === 1 ? 0.44 : 0.34),
          x, y, 0.868, lightPaint);
      }
    }
  }

  const archGeometry = new THREE.ExtrudeGeometry(archBand(0, Math.PI, 0, 1), {
    depth: bodyDepth,
    bevelEnabled: false,
  });
  const arch = new THREE.Mesh(archGeometry, body);
  arch.name = 'Bogenkoerper';
  arch.position.set(0, springY, -bodyDepth / 2);
  arch.castShadow = true;
  arch.receiveShadow = true;
  group.add(arch);

  const faceZ = bodyDepth / 2 + 0.003;
  facePair('Innenkontur', archBand(0, Math.PI, 0.055, 0.115),
    0, springY, faceZ, accentPaint);
  facePair('Aussenkontur', archBand(0, Math.PI, 0.885, 0.95),
    0, springY, faceZ, lightPaint);

  if (stripes) {
    const count = 17;
    const step = Math.PI / count;
    for (let i = 0; i < count; i++) {
      const start = (i + 0.17) * step;
      const end = (i + 0.83) * step;
      facePair(`Bogenstreifen-${i + 1}`, archBand(start, end, 0.19, 0.81),
        0, springY, faceZ, i % 2 === 0 ? lightPaint : accentPaint);
    }
  } else {
    const count = 9;
    for (let i = 0; i < count; i++) {
      const angle = Math.PI * (i + 0.65) / (count + 0.3);
      const [x, y] = pointOnArch(angle, 0.5);
      facePair(`Bogenstern-${i + 1}`, star(i === 4 ? 0.44 : 0.34),
        x, springY + y, faceZ, lightPaint);
    }
  }

  return group;
}
window.FREIFAHRT_ASSETS.festplatzbogen = createFestplatzbogen;
})();

// ---- zuckerwagen.js (createZuckerwagen) ----
(function () {
'use strict';
const THREE = window.THREE;
function createZuckerwagen(variant = 'a') {
  const wagon = new THREE.Group();
  wagon.name = 'Zuckerwagen';

  // Kollisionsdaten im lokalen Raum des Wagens, in Metern.
  wagon.userData.colliders = [
    { type: 'box', center: [0, 0.55, 0], size: [2.8, 1.1, 1.4] },
  ];

  const model = new THREE.Group();
  model.name = 'Wagenaufbau';
  // Die zweite Instanz ist das um 180° gedrehte Gegenstück.
  // Die Ausrichtung der äußeren Gruppe bleibt für den Levelaufbau frei.
  model.rotation.y = variant === 'b' ? Math.PI : 0;
  wagon.add(model);

  const paint = (color, roughness = 0.65, metalness = 0) =>
    new THREE.MeshStandardMaterial({ color, roughness, metalness });

  const cream = paint(0xffebc5);
  const strawberry = paint(0xc04764);
  const darkRed = paint(0x742e46);
  const teal = paint(0x2d7375);
  const mint = paint(0x9ad5c0);
  const brass = paint(0xd2a354, 0.38, 0.65);
  const steel = paint(0x3d4449, 0.48, 0.45);
  const rubber = paint(0x29252b, 0.95);

  function mesh(parent, name, geometry, material, x, y, z) {
    const part = new THREE.Mesh(geometry, material);
    part.name = name;
    part.position.set(x, y, z);
    part.castShadow = true;
    part.receiveShadow = true;
    parent.add(part);
    return part;
  }

  function box(parent, name, material, w, h, d, x, y, z) {
    return mesh(parent, name, new THREE.BoxGeometry(w, h, d), material, x, y, z);
  }

  function cylinderZ(parent, name, geometry, material, x, y, z) {
    const part = mesh(parent, name, geometry, material, x, y, z);
    part.rotation.x = Math.PI / 2;
    return part;
  }

  // Geschlossener Aufbau mit niedriger, vollständig ebener Abdeckung.
  box(model, 'Fahrgestell', steel, 2.68, 0.16, 1.12, 0, 0.34, 0);
  box(model, 'Wagenkasten', strawberry, 2.68, 0.615, 1.18, 0, 0.7275, 0);
  box(model, 'Untere Rahmenleiste', darkRed, 2.72, 0.07, 1.23, 0, 0.445, 0);
  box(model, 'Obere Rahmenleiste', teal, 2.74, 0.065, 1.25, 0, 1.0025, 0);
  box(model, 'Thekenkante', cream, 2.8, 0.048, 1.4, 0, 1.062, 0);
  box(model, 'Thekenauflage', mint, 2.64, 0.014, 1.24, 0, 1.093, 0);

  const tire = new THREE.CylinderGeometry(0.245, 0.245, 0.14, 32);
  const rim = new THREE.CylinderGeometry(0.174, 0.174, 0.014, 28);
  const hub = new THREE.CylinderGeometry(0.056, 0.056, 0.016, 16);
  const axle = new THREE.CylinderGeometry(0.039, 0.039, 1.23, 12);

  for (const x of [-0.94, 0.94]) {
    cylinderZ(model, 'Achse', axle, steel, x, 0.245, 0);
    for (const side of [-1, 1]) {
      cylinderZ(model, 'Reifen', tire, rubber, x, 0.245, side * 0.615);
      cylinderZ(model, 'Felge', rim, cream, x, 0.245, side * 0.685);
      cylinderZ(model, 'Radnabe', hub, brass, x, 0.245, side * 0.692);
    }
  }

  const badge = new THREE.CylinderGeometry(0.135, 0.135, 0.022, 32);
  const candy = new THREE.CylinderGeometry(0.104, 0.104, 0.016, 32);

  const wrapper = new THREE.Shape();
  wrapper.moveTo(0.078, -0.034);
  wrapper.lineTo(0.164, -0.066);
  wrapper.lineTo(0.148, 0);
  wrapper.lineTo(0.164, 0.066);
  wrapper.lineTo(0.078, 0.034);
  wrapper.closePath();
  const wrapperGeometry = new THREE.ExtrudeGeometry(wrapper, {
    depth: 0.009,
    bevelEnabled: false,
  });

  const spiralPoints = [];
  for (let i = 0; i <= 40; i++) {
    const t = i / 40;
    const angle = t * Math.PI * 3.6;
    const radius = 0.008 + t * 0.073;
    spiralPoints.push(
      new THREE.Vector3(Math.cos(angle) * radius, Math.sin(angle) * radius, 0),
    );
  }
  const spiral = new THREE.TubeGeometry(
    new THREE.CatmullRomCurve3(spiralPoints),
    48,
    0.009,
    6,
    false,
  );

  for (const side of [-1, 1]) {
    const facade = new THREE.Group();
    facade.name = 'Verzierte Längsseite';
    facade.position.z = side * 0.59;
    facade.rotation.y = side < 0 ? Math.PI : 0;
    model.add(facade);

    box(facade, 'Zierfeldrahmen', cream, 2.39, 0.39, 0.024, 0, 0.733, 0.01);
    box(facade, 'Zierfeld', teal, 2.32, 0.328, 0.014, 0, 0.733, 0.026);

    for (const x of [-0.97, -0.8, -0.63, 0.63, 0.8, 0.97]) {
      box(facade, 'Zuckerstange', cream, 0.065, 0.264, 0.01, x, 0.733, 0.038);
    }

    for (const sign of [-1, 1]) {
      const fold = mesh(
        facade, 'Bonbonpapier', wrapperGeometry, mint, 0, 0.733, 0.043,
      );
      if (sign < 0) fold.rotation.z = Math.PI;
    }

    cylinderZ(facade, 'Medaillonrand', badge, brass, 0, 0.733, 0.049);
    cylinderZ(facade, 'Bonbonmedaillon', candy, strawberry, 0, 0.733, 0.064);
    mesh(facade, 'Zuckerspirale', spiral, cream, 0, 0.733, 0.074);
  }

  // Markisen-Dach (Dezember 2026): vier Eckpfosten, gewölbtes Zelt aus
  // Creme mit strobeerfarbener Borte und warmen Glühbirnen. Rein dekorativ
  // über Kopf (Thekenauflage bleibt die Kollisionsoberkante bei y = 1,1).
  const birneMat = paint(0xffe7b0, 0.35);
  birneMat.emissive = new THREE.Color(0xffbe6e);
  birneMat.emissiveIntensity = 1.25;

  for (const x of [-1.28, 1.28]) {
    for (const z of [-0.55, 0.55]) {
      mesh(model, 'Markisenpfosten', new THREE.CylinderGeometry(0.03, 0.03, 0.9, 8), brass, x, 1.54, z);
    }
  }
  const markise = mesh(
    model, 'Markise',
    new THREE.CylinderGeometry(0.95, 0.95, 2.9, 20, 1, true, 0, Math.PI),
    cream, 0, 1.98, 0,
  );
  markise.rotation.z = Math.PI / 2;   // Achse entlang X, Wölbung nach oben
  for (const z of [-0.93, 0.93]) {
    box(model, 'Markisenborte', strawberry, 2.94, 0.1, 0.06, 0, 1.95, z);
  }
  const birnenGeometrie = new THREE.SphereGeometry(0.042, 8, 8);
  for (let i = 0; i < 6; i++) {
    mesh(model, 'Markisenbirne', birnenGeometrie, birneMat, -1.15 + i * 0.46, 1.88, 0.96);
  }

  // Der Schiebegriff sitzt unter der überstehenden Thekenkante.
  for (const z of [-0.34, 0.34]) {
    box(model, 'Griffhalter', brass, 0.055, 0.055, 0.07, 1.3575, 0.77, z);
  }
  cylinderZ(
    model,
    'Schiebegriff',
    new THREE.CylinderGeometry(0.021, 0.021, 0.74, 12),
    brass,
    1.378,
    0.77,
    0,
  );

  return wagon;
}
window.FREIFAHRT_ASSETS.zuckerwagen = createZuckerwagen;
})();

// ---- riesenrad.js (createRiesenrad) ----
(function () {
'use strict';
const THREE = window.THREE;
// Riesenrad – Hero-Landmarke des Freifahrts-Abends (Level 17).
// Radius 8,2 m, Nabe bei y = 9,2, Gesamthöhe ≈ 17,9 m. Ursprung unten mittig,
// Radachse entlang Z (Rad steht in der X-Y-Ebene, Blick von Süden frontal).
// Variante a: warmes Bernstein-Licht, strobeerfarbene Kabinen.
// Variante b: kaltes Mondlicht-Blau, türkise Kabinen.
// AnimationClip „Riesenrad_Umlauf" (84 s) treibt den Rotor über rotation[z];
// der Level-Builder hängt einen AnimationMixer an root.animations[0].
function createRiesenrad(variant = 'a') {
  if (variant !== 'a' && variant !== 'b') {
    throw new RangeError(`Unbekannte Riesenrad-Variante: ${variant}`);
  }
  const warm = variant === 'a';
  const root = new THREE.Group();
  root.name = `Riesenrad_${warm ? 'a' : 'b'}`;

  const R = 8.2;              // Radius der Radfelge
  const NABE_Y = 9.2;         // Nabenhöhe
  const FUSSEN_X = 2.6;       // Stellbreite der Stützen (außen)

  const mat = (color, roughness = 0.75, extra = {}) =>
    new THREE.MeshStandardMaterial({ color, roughness, ...extra });

  const stahl = mat('#3d4449', 0.55, { metalness: 0.35 });
  const stahlHell = mat('#5a6268', 0.5, { metalness: 0.3 });
  const stroh = mat(warm ? '#c04764' : '#2d7375', 0.7);
  const creme = mat('#e8d7b9', 0.8);
  const holz = mat('#372725', 0.85);
  const birne = mat(warm ? '#ffd9a0' : '#cfe8ff', 0.35, {
    emissive: warm ? '#ffbe6e' : '#9fd0ff',
    emissiveIntensity: 1.35,
  });
  const fenster = mat('#ffe7b0', 0.4, {
    emissive: warm ? '#ffd08a' : '#bcd9ff',
    emissiveIntensity: 0.9,
  });

  function box(name, w, h, d, x, y, z, m, parent) {
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m);
    mesh.name = name;
    mesh.position.set(x, y, z);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    parent.add(mesh);
    return mesh;
  }

  // --- Stützgerüst: zwei A-Frames, quer verbunden ----------------------------
  const fuesse = new THREE.Group();
  fuesse.name = 'Stuetzwerk';
  root.add(fuesse);

  const beinLaenge = Math.hypot(FUSSEN_X, NABE_Y) + 0.25;   // ≈ 9,8
  const beinWinkel = Math.atan2(FUSSEN_X, NABE_Y);          // ≈ 0,276 rad
  for (const sz of [-1, 1]) {
    for (const sx of [-1, 1]) {
      const bein = box(
        `Strebe_${sx < 0 ? 'w' : 'o'}_${sz < 0 ? 'n' : 's'}`,
        0.28, beinLaenge, 0.28,
        sx * FUSSEN_X * 0.5, NABE_Y * 0.5, sz * 0.9, stahl, fuesse
      );
      bein.rotation.z = sx * beinWinkel;
    }
    // Fußplatte und Querstrebe je Seite
    box('Fussplatte', 1.5, 0.16, 1.9, 0, 0.08, sz * 0.9, stahlHell, fuesse);
    for (const y of [1.6, 4.6, 7.4]) {
      box('Querstrebe', FUSSEN_X * 2 - 0.3, 0.14, 0.14, 0, y, sz * 0.9, stahlHell, fuesse);
    }
  }
  // Längsverbände zwischen den A-Frames
  for (const y of [2.2, 6.2]) {
    box('Laengsverband', 0.16, 0.16, 2.1, -FUSSEN_X * 0.62, y, 0, stahlHell, fuesse);
    box('Laengsverband', 0.16, 0.16, 2.1, FUSSEN_X * 0.62, y, 0, stahlHell, fuesse);
  }
  // Nabenachse
  const achse = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.34, 2.4, 14), stahlHell);
  achse.name = 'Nabenachse';
  achse.rotation.x = Math.PI / 2;
  achse.position.set(0, NABE_Y, 0);
  achse.castShadow = true;
  fuesse.add(achse);

  // --- Rotor (dreht sich) ----------------------------------------------------
  const rotor = new THREE.Group();
  rotor.name = 'Rotor';
  rotor.position.set(0, NABE_Y, 0);
  root.add(rotor);

  // Nabe + Speiche pro Radseite
  const nabe = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.55, 0.5, 16), stahl);
  nabe.name = 'Nabe';
  nabe.rotation.x = Math.PI / 2;
  nabe.castShadow = true;
  rotor.add(nabe);

  const speichenGeometrie = new THREE.CylinderGeometry(0.07, 0.07, R, 8);
  const felgeGeometrie = new THREE.TorusGeometry(R, 0.14, 10, 48);
  const kabineGehaeuse = new THREE.BoxGeometry(0.85, 0.7, 0.85);
  const kabineDach = new THREE.BoxGeometry(0.97, 0.1, 0.97);
  const kabineFenster = new THREE.BoxGeometry(0.72, 0.26, 0.9);
  const birnenGeometrie = new THREE.SphereGeometry(0.09, 8, 8);

  for (const sz of [-1, 1]) {
    const felge = new THREE.Mesh(felgeGeometrie, stahlHell);
    felge.name = 'Felge';
    felge.position.set(0, 0, sz * 0.55);
    felge.castShadow = true;
    rotor.add(felge);
  }

  const KABINEN = 12;
  for (let i = 0; i < KABINEN; i++) {
    const a = (i / KABINEN) * Math.PI * 2;
    // Speiche in der Mittelebene
    const speiche = new THREE.Mesh(speichenGeometrie, stahl);
    speiche.name = 'Speiche';
    speiche.position.set((R / 2) * Math.cos(a), (R / 2) * Math.sin(a), 0);
    speiche.rotation.z = a - Math.PI / 2;
    speiche.castShadow = true;
    rotor.add(speiche);
    // Querstrebe zwischen den Radseiten am Rand
    const strebe = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.12, 1.24), stahlHell);
    strebe.name = 'Randstrebe';
    strebe.position.set(R * Math.cos(a), R * Math.sin(a), 0);
    strebe.rotation.z = a - Math.PI / 2;
    rotor.add(strebe);
    // Kabine am Speichenende, hängt unter der Felge
    const kabine = new THREE.Group();
    kabine.name = 'Kabine';
    kabine.position.set((R - 0.42) * Math.cos(a), (R - 0.42) * Math.sin(a), 0);
    kabine.rotation.z = a - Math.PI / 2;   // Kabine hängt radial nach außen
    const geh = new THREE.Mesh(kabineGehaeuse, i % 3 === 0 ? stroh : creme);
    geh.name = 'Kabinen Korpus';
    geh.castShadow = true;
    const dach = new THREE.Mesh(kabineDach, stroh);
    dach.name = 'Kabinen Dach';
    dach.position.y = 0.4;
    const fen = new THREE.Mesh(kabineFenster, fenster);
    fen.name = 'Kabinen Fenster';
    rotor.add(kabine);
    kabine.add(geh, dach, fen);
    // Glühbirne am Speichenende
    const birneMesh = new THREE.Mesh(birnenGeometrie, birne);
    birneMesh.name = 'Birne';
    birneMesh.position.set((R + 0.22) * Math.cos(a), (R + 0.22) * Math.sin(a), 0);
    rotor.add(birneMesh);
  }
  // Zweite Birnenreihe zwischen den Kabinen (kalt/warm im Wechsel)
  const birneWechsel = mat(warm ? '#ffca7a' : '#bfe8ff', 0.35, {
    emissive: warm ? '#ff9e4a' : '#8fc5ff',
    emissiveIntensity: 1.2,
  });
  for (let i = 0; i < KABINEN; i++) {
    const a = ((i + 0.5) / KABINEN) * Math.PI * 2;
    const b = new THREE.Mesh(birnenGeometrie, birneWechsel);
    b.name = 'Birne';
    b.position.set((R + 0.22) * Math.cos(a), (R + 0.22) * Math.sin(a), 0);
    rotor.add(b);
  }

  root.userData = {
    variant,
    dimensions: { width: 2 * (R + 0.5), depth: 3.2, height: NABE_Y + R + 0.5 },
    radius: R,
    colliders: [
      { name: 'Stuetze_West', center: [-FUSSEN_X * 0.75, 1.1, 0], size: [1.5, 2.2, 2.4] },
      { name: 'Stuetze_Ost', center: [FUSSEN_X * 0.75, 1.1, 0], size: [1.5, 2.2, 2.4] },
    ],
  };

  const UMLAUF = 84;
  root.animations = [
    new THREE.AnimationClip('Riesenrad_Umlauf', UMLAUF, [
      new THREE.NumberKeyframeTrack('Rotor.rotation[z]', [0, UMLAUF], [0, Math.PI * 2]),
    ]),
  ];
  return root;
}
window.FREIFAHRT_ASSETS.riesenrad = createRiesenrad;
})();

// ---- laterne.js (createLaterne) ----
(function () {
'use strict';
const THREE = window.THREE;
// Laterne – schmale Laternenpfähle als Lichtsetzung am Ring und an den
// Pavillons (Level 17). Ursprung unten mittig.
// Variante a: einfache Glühbirnen-Kugel auf 3,4 m Stahlpfahl, warm.
// Variante b: Doppelarm-Laterne (zwei Kugeln) auf 3,1 m Holzpfahl, kühl.
function createLaterne(variant = 'a') {
  if (variant !== 'a' && variant !== 'b') {
    throw new RangeError(`Unbekannte Laterne-Variante: ${variant}`);
  }
  const warm = variant === 'a';
  const root = new THREE.Group();
  root.name = `Laterne_${variant}`;

  const HOEHE = warm ? 3.4 : 3.1;
  const pfahlMat = new THREE.MeshStandardMaterial({
    color: warm ? '#3d4449' : '#372725', roughness: 0.6, metalness: warm ? 0.35 : 0.05,
  });
  const kugelMat = new THREE.MeshStandardMaterial({
    color: warm ? '#ffe7b0' : '#e4f0ff', roughness: 0.35,
    emissive: warm ? '#ffd08a' : '#a8ccff', emissiveIntensity: 1.3,
  });
  const messingMat = new THREE.MeshStandardMaterial({ color: '#d2a354', roughness: 0.38, metalness: 0.65 });
  const fußMat = new THREE.MeshStandardMaterial({ color: '#2c2a30', roughness: 0.9 });

  function add(parent, geo, m, x, y, z) {
    const mesh = new THREE.Mesh(geo, m);
    mesh.position.set(x, y, z);
    mesh.castShadow = true;
    parent.add(mesh);
    return mesh;
  }

  // Sockel und Pfahl
  add(root, new THREE.CylinderGeometry(0.16, 0.2, 0.14, 10), fußMat, 0, 0.07, 0);
  add(root, new THREE.CylinderGeometry(0.06, 0.08, HOEHE - 0.14, 10), pfahlMat, 0, (HOEHE - 0.14) / 2 + 0.14, 0);
  // Ring am Pfahl
  add(root, new THREE.TorusGeometry(0.09, 0.02, 6, 14), messingMat, 0, HOEHE - 0.55, 0).rotation.x = Math.PI / 2;

  if (warm) {
    // Einfache Kugellaterne mit Kappe
    add(root, new THREE.CylinderGeometry(0.05, 0.12, 0.12, 8), messingMat, 0, HOEHE - 0.06, 0);
    add(root, new THREE.SphereGeometry(0.21, 12, 10), kugelMat, 0, HOEHE + 0.12, 0);
    add(root, new THREE.ConeGeometry(0.14, 0.14, 8), messingMat, 0, HOEHE + 0.34, 0);
  } else {
    // Doppelarm: zwei Kugeln an kurzen Querarmen
    add(root, new THREE.BoxGeometry(1.0, 0.07, 0.07), pfahlMat, 0, HOEHE - 0.28, 0);
    for (const sx of [-1, 1]) {
      add(root, new THREE.CylinderGeometry(0.03, 0.03, 0.16, 6), messingMat, sx * 0.42, HOEHE - 0.18, 0);
      add(root, new THREE.SphereGeometry(0.17, 12, 10), kugelMat, sx * 0.42, HOEHE - 0.02, 0);
      add(root, new THREE.ConeGeometry(0.11, 0.11, 8), messingMat, sx * 0.42, HOEHE + 0.17, 0);
    }
    add(root, new THREE.ConeGeometry(0.1, 0.16, 8), messingMat, 0, HOEHE + 0.02, 0);
  }

  root.userData = {
    variant,
    dimensions: { width: warm ? 0.44 : 1.2, depth: 0.44, height: HOEHE + 0.4 },
    collider: { name: 'Pfahl', center: [0, HOEHE / 2, 0], size: [0.28, HOEHE, 0.28] },
  };
  return root;
}
window.FREIFAHRT_ASSETS.laterne = createLaterne;
})();

// ---- ballonstand.js (createBallonstand) ----
(function () {
'use strict';
const THREE = window.THREE;
// Ballonstand – Markttheke mit Sonnendach und Luftballon-Buschel (Level 17).
// 3,0 × 1,1 × 2,2 m, Thekenoberkante y ≈ 1,1 (tiefe Deckung), Dach bis ≈ 3,7 m.
// Schauseite ist +Z (wie die Losbuden). Ursprung unten mittig.
// Variante a: Creme-Dach mit strobeerfarbenen Borten, Ballons warm.
// Variante b: Türkis-Dach mit Creme-Borten, Ballons kühl/pflaume.
function createBallonstand(variant = 'a') {
  if (variant !== 'a' && variant !== 'b') {
    throw new RangeError(`Unbekannte Ballonstand-Variante: ${variant}`);
  }
  const warm = variant === 'a';
  const root = new THREE.Group();
  root.name = `Ballonstand_${variant}`;

  const mat = (color, roughness = 0.75, extra = {}) =>
    new THREE.MeshStandardMaterial({ color, roughness, ...extra });

  const holz = mat('#8a5a33', 0.85);
  const thekeMat = mat('#e8d7b9', 0.8);
  const platteMat = mat(warm ? '#2d7375' : '#c04764', 0.7);
  const dachMat = mat(warm ? '#e8d7b9' : '#2d7375', 0.7);
  const borteMat = mat(warm ? '#c04764' : '#e8d7b9', 0.7);
  const pfahlMat = mat('#372725', 0.8);
  const ballonMat = mat(warm ? '#c04764' : '#713ec4', 0.45, { emissive: warm ? '#c04764' : '#713ec4', emissiveIntensity: 0.22 });
  const ballonMat2 = mat('#d2a354', 0.45, { emissive: '#d2a354', emissiveIntensity: 0.22 });
  const ballonMat3 = mat('#9ad5c0', 0.45, { emissive: '#9ad5c0', emissiveIntensity: 0.22 });
  const schnurMat = mat('#d8cdbb', 0.9);

  function add(parent, geo, m, x, y, z) {
    const mesh = new THREE.Mesh(geo, m);
    mesh.position.set(x, y, z);
    mesh.castShadow = true;
    parent.add(mesh);
    return mesh;
  }

  // --- Theke ------------------------------------------------------------------
  add(root, new THREE.BoxGeometry(3.0, 1.0, 1.1), thekeMat, 0, 0.5, 0);
  // Senkrechte Holzleisten an der Schauseite
  for (let i = 0; i < 5; i++) {
    add(root, new THREE.BoxGeometry(0.22, 0.92, 0.06), holz, -1.2 + i * 0.6, 0.5, 0.56);
  }
  // Thekenplatte mit Überstand
  add(root, new THREE.BoxGeometry(3.2, 0.09, 1.3), platteMat, 0, 1.045, 0);

  // --- Eckpfosten und Dach ----------------------------------------------------
  const PFOSTH = 2.4;
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      add(root, new THREE.CylinderGeometry(0.05, 0.05, PFOSTH, 8), pfahlMat, sx * 1.42, PFOSTH / 2, sz * 0.52);
    }
  }
  // Halbzylinder-Dach (Wölbung nach oben, Achse entlang X)
  const dach = new THREE.Mesh(
    new THREE.CylinderGeometry(1.3, 1.3, 3.3, 20, 1, true, 0, Math.PI),
    dachMat
  );
  dach.name = 'Dach';
  dach.rotation.z = Math.PI / 2;
  dach.position.set(0, PFOSTH, 0);
  dach.castShadow = true;
  root.add(dach);
  // Borte an den Dachseiten
  for (const sz of [-1, 1]) {
    add(root, new THREE.BoxGeometry(3.34, 0.16, 0.06), borteMat, 0, PFOSTH - 0.06, sz * 1.28);
  }

  // --- Ballon-Buschel auf der Theke ------------------------------------------
  const ballons = [
    { x: -1.05, y: 1.95, z: 0.18, r: 0.26, m: ballonMat },
    { x: -0.42, y: 2.2, z: -0.12, r: 0.23, m: ballonMat2 },
    { x: 0.12, y: 2.0, z: 0.22, r: 0.28, m: ballonMat3 },
    { x: 0.68, y: 2.28, z: -0.08, r: 0.24, m: ballonMat },
    { x: 1.18, y: 1.92, z: 0.14, r: 0.25, m: ballonMat2 },
    { x: -0.72, y: 2.45, z: 0.05, r: 0.21, m: ballonMat3 },
    { x: 0.42, y: 2.5, z: 0.1, r: 0.22, m: ballonMat },
  ];
  for (const b of ballons) {
    const kugel = add(root, new THREE.SphereGeometry(b.r, 12, 10), b.m, b.x, b.y, b.z);
    kugel.scale.y = 1.15;
    add(root, new THREE.ConeGeometry(b.r * 0.32, b.r * 0.4, 6), b.m, b.x, b.y - b.r * 1.2, b.z);
    // Schnur bis zur Thekenplatte
    const laenge = b.y - b.r * 1.3 - 1.09;
    add(root, new THREE.CylinderGeometry(0.008, 0.008, laenge, 4), schnurMat, b.x, 1.09 + laenge / 2, b.z);
  }

  root.userData = {
    variant,
    dimensions: { width: 3.3, depth: 2.7, height: PFOSTH + 1.3 },
    collider: { name: 'Theke', center: [0, 0.55, 0], size: [3.0, 1.1, 1.2] },
  };
  return root;
}
window.FREIFAHRT_ASSETS.ballonstand = createBallonstand;
})();

// ---- schiessstand.js (createSchiessstand) ----
(function () {
'use strict';
const THREE = window.THREE;
// Schiessstand – Gamesbude mit Vogelhaus-Zielen (Level 17).
// 3,4 × 2,5 × 2,2 m, hohe Deckung (wie die Losbuden), Schauseite +Z.
// Ursprung unten mittig. Variante a: warm (strobeerfarben), b: kühl (türkis).
function createSchiessstand(variant = 'a') {
  if (variant !== 'a' && variant !== 'b') {
    throw new RangeError(`Unbekannte Schiessstand-Variante: ${variant}`);
  }
  const warm = variant === 'a';
  const root = new THREE.Group();
  root.name = `Schiessstand_${variant}`;

  const mat = (color, roughness = 0.75, extra = {}) =>
    new THREE.MeshStandardMaterial({ color, roughness, ...extra });

  const wandMat = mat(warm ? '#e8d7b9' : '#dcc9a8', 0.8);
  const akzentMat = mat(warm ? '#c04764' : '#2d7375', 0.7);
  const thekenMat = mat('#8a5a33', 0.85);
  const stahlMat = mat('#3d4449', 0.55, { metalness: 0.3 });
  const zielCreme = mat('#f2e6cc', 0.6);
  const zielRot = mat('#c04764', 0.55, { emissive: '#c04764', emissiveIntensity: 0.25 });
  const zielGold = mat('#d2a354', 0.4, { metalness: 0.5, emissive: '#d2a354', emissiveIntensity: 0.35 });

  function add(parent, geo, m, x, y, z) {
    const mesh = new THREE.Mesh(geo, m);
    mesh.position.set(x, y, z);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    parent.add(mesh);
    return mesh;
  }

  // Rückwand mit drei Ziel-Scheiben
  add(root, new THREE.BoxGeometry(3.4, 2.2, 0.14), wandMat, 0, 1.1, -1.02);
  for (const sx of [-1, 1]) {
    add(root, new THREE.BoxGeometry(0.12, 2.2, 2.1), wandMat, sx * 1.64, 1.1, 0);
  }
  // Ziel-Scheiben (Ringe aus flachen Zylindern, Blick von +Z)
  for (const sx of [-1, 0, 1]) {
    const x = sx * 1.05;
    add(root, new THREE.CylinderGeometry(0.32, 0.32, 0.06, 18), zielCreme, x, 1.55, -0.92).rotation.x = Math.PI / 2;
    add(root, new THREE.CylinderGeometry(0.2, 0.2, 0.07, 16), zielRot, x, 1.55, -0.9);
    root.children[root.children.length - 1].rotation.x = Math.PI / 2;
    add(root, new THREE.CylinderGeometry(0.08, 0.08, 0.08, 10), zielGold, x, 1.55, -0.88).rotation.x = Math.PI / 2;
  }

  // Thekenbrett und Front
  add(root, new THREE.BoxGeometry(3.4, 0.1, 0.6), thekenMat, 0, 0.95, 0.78);
  add(root, new THREE.BoxGeometry(3.4, 0.9, 0.1), akzentMat, 0, 0.45, 1.02);
  // Dach: Walmdach aus zwei geneigten Platten + First
  const dachNeigung = mat(warm ? '#742e46' : '#1f5456', 0.75);
  for (const sz of [-1, 1]) {
    const fla = add(root, new THREE.BoxGeometry(3.7, 0.09, 1.55), dachNeigung, 0, 2.42, sz * 0.62);
    fla.rotation.x = sz * -0.32;
  }
  add(root, new THREE.BoxGeometry(3.74, 0.12, 0.24), akzentMat, 0, 2.66, 0);
  // Eckpfosten
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      add(root, new THREE.CylinderGeometry(0.06, 0.06, 2.3, 8), stahlMat, sx * 1.6, 1.15, sz * 0.95);
    }
  }
  // Wimpel an der Front Traufe
  for (let i = 0; i < 7; i++) {
    const f = add(root, new THREE.ConeGeometry(0.11, 0.24, 4), i % 2 ? zielCreme : akzentMat, -1.35 + i * 0.45, 2.12, 1.05);
    f.rotation.x = Math.PI;
  }

  root.userData = {
    variant,
    dimensions: { width: 3.7, depth: 2.4, height: 2.75 },
    collider: { name: 'Bude', center: [0, 1.25, 0], size: [3.4, 2.5, 2.2] },
  };
  return root;
}
window.FREIFAHRT_ASSETS.schiessstand = createSchiessstand;
})();

// ---- bierbank.js (createBierbank) ----
(function () {
'use strict';
const THREE = window.THREE;
// Bierbank – Maß-Kombination aus Tisch und zwei Bänken (Level 17).
// 2,0 m lang, Sitzbank-Oberkante y = 0,45 (begehbar), Tisch y = 0,75.
// Ursprung unten mittig, Länge entlang X, Bänke an ±Z.
// Variante a: helles Holz, Variante b: dunkles Holz mit Leuchter auf dem Tisch.
function createBierbank(variant = 'a') {
  if (variant !== 'a' && variant !== 'b') {
    throw new RangeError(`Unbekannte Bierbank-Variante: ${variant}`);
  }
  const warm = variant === 'a';
  const root = new THREE.Group();
  root.name = `Bierbank_${variant}`;

  const mat = (color, roughness = 0.8, extra = {}) =>
    new THREE.MeshStandardMaterial({ color, roughness, ...extra });

  const bankMat = mat(warm ? '#8a5a33' : '#6e4226', 0.85);
  const tischMat = mat(warm ? '#e8d7b9' : '#d9c39a', 0.8);
  const stuhlMat = mat('#372725', 0.85);
  const messingMat = mat('#d2a354', 0.38, { metalness: 0.65 });
  const kerzeMat = mat('#ffe7b0', 0.4, { emissive: '#ffca7a', emissiveIntensity: 1.1 });

  function add(parent, geo, m, x, y, z) {
    const mesh = new THREE.Mesh(geo, m);
    mesh.position.set(x, y, z);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    parent.add(mesh);
    return mesh;
  }

  // --- Tisch ------------------------------------------------------------------
  add(root, new THREE.BoxGeometry(1.3, 0.09, 0.85), tischMat, 0, 0.705, 0);
  add(root, new THREE.CylinderGeometry(0.09, 0.12, 0.66, 10), stuhlMat, 0, 0.33, 0);
  add(root, new THREE.CylinderGeometry(0.3, 0.34, 0.07, 12), stuhlMat, 0, 0.035, 0);
  if (!warm) {
    // Kleiner Leuchter auf der Tischplatte (Variante b)
    add(root, new THREE.CylinderGeometry(0.05, 0.08, 0.12, 8), messingMat, 0.3, 0.81, 0);
    add(root, new THREE.SphereGeometry(0.06, 8, 8), kerzeMat, 0.3, 0.92, 0);
  }

  // --- zwei Bänke (begehbar, Oberkante 0,45) ----------------------------------
  for (const sz of [-1, 1]) {
    const z = sz * 0.85;
    add(root, new THREE.BoxGeometry(2.0, 0.09, 0.34), bankMat, 0, 0.405, z);
    for (const sx of [-1, 1]) {
      add(root, new THREE.BoxGeometry(0.09, 0.36, 0.3), stuhlMat, sx * 0.85, 0.18, z);
    }
    // Querstrebe unter der Sitzbank
    add(root, new THREE.BoxGeometry(1.8, 0.07, 0.09), stuhlMat, 0, 0.12, z);
  }

  root.userData = {
    variant,
    dimensions: { width: 2.0, depth: 2.05, height: 0.75 },
    colliders: [
      { name: 'Bank_Nord', center: [0, 0.225, -0.85], size: [2.0, 0.45, 0.34], walkable: true },
      { name: 'Bank_Sued', center: [0, 0.225, 0.85], size: [2.0, 0.45, 0.34], walkable: true },
      { name: 'Tisch', center: [0, 0.375, 0], size: [1.3, 0.75, 0.85] },
    ],
  };
  return root;
}
window.FREIFAHRT_ASSETS.bierbank = createBierbank;
})();

// ---- zauer.js (createZauer) ----
(function () {
'use strict';
const THREE = window.THREE;
// Zaun – Wellblech-Absperrung mit Rahmung (Level 17), 4,0 × 1,25 m.
// Nutzt den Zaun als mittlere Deckung an den Außenwegen und als Randsetzung.
// Ursprung unten mittig, Länge entlang X.
// Variante a: türkisblech mit cremefarbenen Streben, b: strobeerfarben.
function createZauer(variant = 'a') {
  if (variant !== 'a' && variant !== 'b') {
    throw new RangeError(`Unbekannte Zaun-Variante: ${variant}`);
  }
  const warm = variant === 'b';
  const root = new THREE.Group();
  root.name = `Zaun_${variant}`;

  const mat = (color, roughness = 0.7, extra = {}) =>
    new THREE.MeshStandardMaterial({ color, roughness, ...extra });

  const blech = mat(warm ? '#c04764' : '#2d7375', 0.6, { metalness: 0.2 });
  const blechDunkel = mat(warm ? '#742e46' : '#1f5456', 0.65, { metalness: 0.2 });
  const rahmen = mat('#e8d7b9', 0.8);
  const pfahl = mat('#372725', 0.85);

  function add(parent, geo, m, x, y, z) {
    const mesh = new THREE.Mesh(geo, m);
    mesh.position.set(x, y, z);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    parent.add(mesh);
    return mesh;
  }

  // Wellblech: 20 senkrechte Latten im Wechsel tief/vor
  const slatGeometrie = new THREE.BoxGeometry(0.18, 1.06, 0.05);
  for (let i = 0; i < 20; i++) {
    const x = -1.9 + i * 0.2;
    const latte = add(root, slatGeometrie, i % 2 ? blech : blechDunkel, x, 0.62, i % 2 ? 0.035 : -0.035);
    latte.name = 'Latte';
  }
  // Rahmung: Ober- und Unterleiste, Eck- und Mittelpfosten
  add(root, new THREE.BoxGeometry(4.0, 0.09, 0.16), rahmen, 0, 1.2, 0);
  add(root, new THREE.BoxGeometry(4.0, 0.09, 0.16), rahmen, 0, 0.07, 0);
  for (const x of [-1.95, 0, 1.95]) {
    add(root, new THREE.BoxGeometry(0.13, 1.3, 0.13), pfahl, x, 0.65, 0);
    add(root, new THREE.SphereGeometry(0.08, 8, 8), rahmen, x, 1.34, 0);
  }

  root.userData = {
    variant,
    dimensions: { width: 4.0, depth: 0.18, height: 1.34 },
    collider: { name: 'Zaun', center: [0, 0.625, 0], size: [4.0, 1.25, 0.18] },
  };
  return root;
}
window.FREIFAHRT_ASSETS.zauer = createZauer;
})();

// ---- kistentrupp.js (createKistentrupp) ----
(function () {
'use strict';
const THREE = window.THREE;
// Kistentrupp – Crate-/Fass-Cluster als niedrige bis mittlere Deckung
// (Level 17). Drei Anordnungen mit fester Streuung, damit die Setzkästen
// nicht uniform wirken. Ursprung unten mittig.
// a: zwei Kisten + Fass + Palette (top ≈ 0,9)
// b: gestapelte Kisten + Fass (top ≈ 1,5)
// c: drei Kisten im Winkel + Fass (top ≈ 0,9, breiter)
function createKistentrupp(variant = 'a') {
  if (variant !== 'a' && variant !== 'b' && variant !== 'c') {
    throw new RangeError(`Unbekannte Kistentrupp-Variante: ${variant}`);
  }
  const root = new THREE.Group();
  root.name = `Kistentrupp_${variant}`;

  const holzT = { a: '#8a5a33', b: '#9c6b3f', c: '#7a4a2e' }[variant];
  const holz = new THREE.MeshStandardMaterial({ color: holzT, roughness: 0.85 });
  const holzDunkel = new THREE.MeshStandardMaterial({ color: '#5c3a22', roughness: 0.9 });
  const band = new THREE.MeshStandardMaterial({ color: '#3d4449', roughness: 0.5, metalness: 0.4 });
  const fass = new THREE.MeshStandardMaterial({ color: '#6e4226', roughness: 0.8 });
  const palette = new THREE.MeshStandardMaterial({ color: '#a8815a', roughness: 0.9 });

  function add(parent, geo, m, x, y, z) {
    const mesh = new THREE.Mesh(geo, m);
    mesh.position.set(x, y, z);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    parent.add(mesh);
    return mesh;
  }

  function kiste(x, y, z, groesse, drehung) {
    const g = new THREE.Group();
    g.position.set(x, y, z);
    g.rotation.y = drehung || 0;
    root.add(g);
    add(g, new THREE.BoxGeometry(groesse, groesse * 0.92, groesse), holz, 0, groesse * 0.46, 0);
    // Deckel und zwei Bandagen
    add(g, new THREE.BoxGeometry(groesse + 0.05, 0.06, groesse + 0.05), holzDunkel, 0, groesse * 0.92 + 0.03, 0);
    for (const sx of [-1, 1]) {
      add(g, new THREE.BoxGeometry(0.08, groesse * 0.95, groesse + 0.02), band, sx * groesse * 0.28, groesse * 0.46, 0);
    }
    return g;
  }

  function fassStack(x, z) {
    add(root, new THREE.CylinderGeometry(0.32, 0.32, 0.85, 14), fass, x, 0.425, z);
    for (const y of [0.18, 0.67]) {
      add(root, new THREE.CylinderGeometry(0.335, 0.335, 0.06, 14), band, x, y, z);
    }
  }

  function paletteStapel(x, z, drehung) {
    const g = new THREE.Group();
    g.position.set(x, 0, z);
    g.rotation.y = drehung || 0;
    root.add(g);
    for (const sx of [-0.36, 0, 0.36]) {
      add(g, new THREE.BoxGeometry(0.14, 0.05, 0.9), palette, sx, 0.1, 0);
    }
    for (const sz of [-0.38, 0.38]) {
      add(g, new THREE.BoxGeometry(1.0, 0.07, 0.12), palette, 0, 0.035, sz);
    }
  }

  let collider;
  if (variant === 'a') {
    kiste(-0.6, 0, 0.2, 0.85, 0.12);
    fassStack(0.55, -0.25);
    paletteStapel(0.35, 0.75, -0.2);
    collider = { name: 'Trupp', center: [-0.05, 0.45, 0.15], size: [2.3, 0.9, 1.9] };
  } else if (variant === 'b') {
    kiste(0, 0, 0, 0.8, 0);
    kiste(0.06, 0.77, -0.04, 0.55, 0.3);
    fassStack(-0.78, 0.3);
    collider = { name: 'Trupp', center: [-0.2, 0.75, 0.1], size: [2.0, 1.5, 1.5] };
  } else {
    kiste(-0.72, 0, 0.32, 0.8, 0.08);
    kiste(0.22, 0, 0.52, 0.8, -0.14);
    kiste(-0.22, 0, -0.5, 0.8, 0.2);
    fassStack(0.85, -0.2);
    collider = { name: 'Trupp', center: [0, 0.45, 0], size: [2.7, 0.9, 2.1] };
  }

  root.userData = {
    variant,
    dimensions: {
      width: collider.size[0], depth: collider.size[2], height: collider.size[1],
    },
    collider,
  };
  return root;
}
window.FREIFAHRT_ASSETS.kistentrupp = createKistentrupp;
})();

// ---- wimpelkette.js (createWimpelkette) ----
(function () {
'use strict';
const THREE = window.THREE;
// Wimpelkette – zwei Pfähle mit durchhängender Fahnenkette (Level 17).
// 8,4 m Spannweite, Pfähle 3,0 m, Wimpel hängen an der Senkrechten; führt
// die Blickachse zu den Ring-Zuläufen. Ursprung unten mittig, Achse entlang X.
// Variante a: warme Fahnen (strobeerfarbe/gold/creme), b: kühl (türkis/pflaume).
function createWimpelkette(variant = 'a') {
  if (variant !== 'a' && variant !== 'b') {
    throw new RangeError(`Unbekannte Wimpelkette-Variante: ${variant}`);
  }
  const warm = variant === 'a';
  const root = new THREE.Group();
  root.name = `Wimpelkette_${variant}`;

  const SPAN = 8.4;            // Pfahlmitte zu Pfahlmitte
  const PFahlH = 3.0;

  const pfahlMat = new THREE.MeshStandardMaterial({ color: '#3d4449', roughness: 0.55, metalness: 0.3 });
  const kugelMat = new THREE.MeshStandardMaterial({ color: '#d2a354', roughness: 0.38, metalness: 0.65 });
  const schnurMat = new THREE.MeshStandardMaterial({ color: '#d8cdbb', roughness: 0.9 });
  const fahnen = warm
    ? ['#c04764', '#d2a354', '#e8d7b9', '#c04764', '#2d7375']
    : ['#2d7375', '#713ec4', '#e8d7b9', '#9ad5c0', '#c04764'];
  const fahnMat = fahnen.map((c) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.7, side: THREE.DoubleSide }));

  function add(parent, geo, m, x, y, z) {
    const mesh = new THREE.Mesh(geo, m);
    mesh.position.set(x, y, z);
    mesh.castShadow = true;
    parent.add(mesh);
    return mesh;
  }

  // Pfähle mit Kugelabschlüssen
  for (const sx of [-1, 1]) {
    add(root, new THREE.CylinderGeometry(0.05, 0.08, PFahlH, 10), pfahlMat, sx * SPAN / 2, PFahlH / 2, 0);
    add(root, new THREE.SphereGeometry(0.1, 10, 8), kugelMat, sx * SPAN / 2, PFahlH + 0.08, 0);
    add(root, new THREE.CylinderGeometry(0.14, 0.18, 0.1, 8), pfahlMat, sx * SPAN / 2, 0.05, 0);
  }

  // Durchhängende Schnur (Catmull-Rom-Röhre)
  const punkte = [];
  const ANZ = 12;
  for (let i = 0; i <= ANZ; i++) {
    const t = i / ANZ;
    const x = -SPAN / 2 + SPAN * t;
    const y = PFahlH - 0.15 - 0.62 * Math.sin(Math.PI * t);
    punkte.push(new THREE.Vector3(x, y, 0));
  }
  const kurve = new THREE.CatmullRomCurve3(punkte);
  const schnur = new THREE.Mesh(new THREE.TubeGeometry(kurve, 32, 0.016, 6), schnurMat);
  schnur.name = 'Schnur';
  root.add(schnur);

  // Wimpel (flache Dreiecke) an der Schnur
  const wimpelGeometrie = new THREE.BufferGeometry();
  // Ein dreieckiges Banner: Spitze unten
  const w = 0.16, h = 0.34;
  const pos = new Float32Array([
    -w, 0, 0, w, 0, 0, 0, -h, 0,
  ]);
  wimpelGeometrie.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  wimpelGeometrie.computeVertexNormals();
  for (let i = 0; i < 11; i++) {
    const t = (i + 0.5) / 11;
    const p = kurve.getPoint(t);
    const f = new THREE.Mesh(wimpelGeometrie, fahnMat[i % fahnMat.length]);
    f.name = 'Wimpel';
    f.position.set(p.x, p.y - 0.02, 0);
    f.rotation.y = (i % 2 ? 0.25 : -0.25);   // leichte Drehung gegen den Wind
    root.add(f);
  }

  root.userData = {
    variant,
    dimensions: { width: SPAN + 0.4, depth: 0.4, height: PFahlH + 0.2 },
    colliders: [
      { name: 'Pfahl_West', center: [-SPAN / 2, PFahlH / 2, 0], size: [0.22, PFahlH, 0.22] },
      { name: 'Pfahl_Ost', center: [SPAN / 2, PFahlH / 2, 0], size: [0.22, PFahlH, 0.22] },
    ],
  };
  return root;
}
window.FREIFAHRT_ASSETS.wimpelkette = createWimpelkette;
})();

// ---- ballonbueschel.js (createBallonbueschel) ----
(function () {
'use strict';
const THREE = window.THREE;
// Ballon-Buschel – hohe Ballon-Sträuße mit Gewichtsbox (Level 17).
// Sieben Ballons bis ≈ 4,2 m, nur die kleine Gewichtsbox hat Kollision.
// Liefert vertikale Akzente an Wegkreuzungen und Pavillon-Ausgängen.
// Variante a: warm (strobeerfarbe/gold), b: kühl (türkis/pflaume).
function createBallonbueschel(variant = 'a') {
  if (variant !== 'a' && variant !== 'b') {
    throw new RangeError(`Unbekannte Ballonbueschel-Variante: ${variant}`);
  }
  const warm = variant === 'a';
  const root = new THREE.Group();
  root.name = `Ballonbueschel_${variant}`;

  const mat = (color, emissiveIntensity = 0.22) =>
    new THREE.MeshStandardMaterial({ color, roughness: 0.45, emissive: color, emissiveIntensity });

  const ballonMat = warm
    ? [mat('#c04764'), mat('#d2a354'), mat('#e8d7b9', 0.15), mat('#c04764')]
    : [mat('#713ec4'), mat('#2d7375'), mat('#e4f0ff', 0.15), mat('#9ad5c0')];
  const schnurMat = new THREE.MeshStandardMaterial({ color: '#d8cdbb', roughness: 0.9 });
  const gewichtMat = new THREE.MeshStandardMaterial({ color: warm ? '#742e46' : '#1f5456', roughness: 0.8 });

  function add(parent, geo, m, x, y, z) {
    const mesh = new THREE.Mesh(geo, m);
    mesh.position.set(x, y, z);
    mesh.castShadow = true;
    parent.add(mesh);
    return mesh;
  }

  // Gewichtsbox als Fußpunkt
  add(root, new THREE.BoxGeometry(0.32, 0.26, 0.32), gewichtMat, 0, 0.13, 0);
  add(root, new THREE.BoxGeometry(0.36, 0.05, 0.36), schnurMat, 0, 0.28, 0);

  const ballons = [
    { x: 0.0, y: 3.7, z: 0.02, r: 0.3, i: 0 },
    { x: 0.42, y: 3.25, z: 0.2, r: 0.25, i: 1 },
    { x: -0.4, y: 3.35, z: -0.16, r: 0.26, i: 2 },
    { x: 0.22, y: 4.0, z: -0.3, r: 0.24, i: 3 },
    { x: -0.26, y: 3.85, z: 0.28, r: 0.27, i: 1 },
    { x: 0.48, y: 3.55, z: -0.34, r: 0.23, i: 0 },
    { x: -0.5, y: 3.15, z: 0.36, r: 0.24, i: 2 },
  ];
  for (const b of ballons) {
    const m = ballonMat[b.i];
    const kugel = add(root, new THREE.SphereGeometry(b.r, 12, 10), m, b.x, b.y, b.z);
    kugel.scale.y = 1.15;
    add(root, new THREE.ConeGeometry(b.r * 0.3, b.r * 0.4, 6), m, b.x, b.y - b.r * 1.2, b.z);
    // Schnur bis zur Box
    const ende = b.y - b.r * 1.35;
    const laenge = ende - 0.3;
    const schnur = add(root, new THREE.CylinderGeometry(0.008, 0.008, laenge, 4), schnurMat,
      (b.x) / 2, 0.3 + laenge / 2, (b.z) / 2);
    // Schnur leicht nach oben Neigung zum Ballon
    schnur.rotation.z = -Math.atan2(b.x, laenge) * 0.5;
    schnur.rotation.x = Math.atan2(b.z, laenge) * 0.5;
  }

  root.userData = {
    variant,
    dimensions: { width: 1.4, depth: 1.2, height: 4.3 },
    collider: { name: 'Gewicht', center: [0, 0.15, 0], size: [0.36, 0.3, 0.36] },
  };
  return root;
}
window.FREIFAHRT_ASSETS.ballonbueschel = createBallonbueschel;
})();

window.FREIFAHRT_READY = true;
try { window.dispatchEvent(new Event('freifahrt-assets-ready')); } catch (_) {}
})(window);
