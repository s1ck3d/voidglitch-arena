// AUTO-GENERIERT von Umgebung/assets/build-assets.mjs – nicht von Hand ändern.
// Klassisches Skript (kein ES-Modul): läuft unter http:// und file:///.
// Quelle: Models/js/meridian/*.js (dort bleibt die Modul-Fassung bestehen).
(function (window) {
'use strict';
if (!window.THREE) { console.error('[Assets] THREE fehlt – three.min.js muss vorher geladen sein.'); return; }
window.MERIDIAN_ASSETS = {};
// ---- feldboden.js (createMeridianFeldboden) ----
(function () {
'use strict';
const THREE = window.THREE;
function createMeridianFeldboden(variant = 'a') {
  const width = 120;
  const depth = 88;
  const thickness = 0.8;

  const geometry = new THREE.BoxGeometry(width, thickness, depth);
  const positions = geometry.getAttribute('position');

  // Der Modulursprung liegt in der Feldmitte auf der begehbaren Oberkante.
  for (let i = 0; i < positions.count; i += 1) {
    positions.setY(i, positions.getY(i) > 0 ? 0 : -thickness);
  }
  positions.needsUpdate = true;
  geometry.computeBoundingBox();
  geometry.computeBoundingSphere();

  const surface = new THREE.MeshStandardMaterial({
    // Dez 2026: etwas dunkler gekippt (vorher 0x999482), damit Feld und
    // Himmel nicht mehr in derselben Helligkeitsstufe liegen (QA-Befund
    // „kontrastarm").
    color: 0x928c79,
    roughness: 0.96,
    metalness: 0,
  });

  const sides = new THREE.MeshStandardMaterial({
    color: 0x706b60,
    roughness: 1,
    metalness: 0,
  });

  // BoxGeometry ordnet die Flächen als +X, −X, +Y, −Y, +Z, −Z an.
  const floor = new THREE.Mesh(geometry, [
    sides,
    sides,
    surface,
    sides,
    sides,
    sides,
  ]);

  floor.name = 'MeridianFeldboden';
  floor.userData.variant = variant;
  floor.receiveShadow = true;

  return floor;
}
window.MERIDIAN_ASSETS.feldboden = createMeridianFeldboden;
})();

// ---- randzaun.js (createMeridianRandzaun) ----
(function () {
'use strict';
const THREE = window.THREE;
function createMeridianRandzaun(variant = 'a') {
  const width = 8;
  const height = 3;
  const depth = 0.6;

  const group = new THREE.Group();
  group.name = 'meridian-randzaun';

  // Lokaler Quader: Die Kollisionsintegration übernimmt die Welttransformation
  // der Gruppe, damit sich der Quader beim Drehen des Segments mitdreht.
  group.userData.colliders = [
    { type: 'box', center: [0, height / 2, 0], size: [width, height, depth] },
  ];

  // Gerade Segmente im 8-m-Raster setzen. An Ecken die Endpunkte ihrer
  // Mittellinien zusammenlegen: Bei 90° überlappen die Quader um 0,3 × 0,3 m.
  const alternate = variant === 'b';
  const granite = new THREE.MeshStandardMaterial({
    color: alternate ? 0x777873 : 0x898a83,
    roughness: 0.94,
  });
  const coping = new THREE.MeshStandardMaterial({
    color: alternate ? 0x9b9c94 : 0xadaea5,
    roughness: 0.85,
  });
  const steel = new THREE.MeshStandardMaterial({
    color: alternate ? 0x51595b : 0x626c6e,
    roughness: 0.55,
    metalness: 0.55,
  });

  function boxGeometry(x, y, z) {
    return new THREE.BoxGeometry(x, y, z);
  }

  function addMesh(name, geometry, material, x, y, z = 0) {
    const mesh = new THREE.Mesh(geometry, material);
    mesh.name = name;
    mesh.position.set(x, y, z);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    group.add(mesh);
  }

  addMesh('Granitsockel', boxGeometry(width, 0.42, 0.54), granite, 0, 0.21);
  addMesh('Sockelabdeckung', boxGeometry(width, 0.08, depth), coping, 0, 0.46);

  const railGeometry = boxGeometry(width, 0.1, 0.14);
  addMesh('Unterer Holm', railGeometry, steel, 0, 0.66);
  addMesh('Oberer Holm', railGeometry, steel, 0, height - 0.05);

  const postWidth = 0.16;
  const postInset = width / 2 - postWidth / 2;
  const postGeometry = boxGeometry(postWidth, 2.4, 0.2);
  const postPositions = [-postInset, 0, postInset];

  for (const x of postPositions) {
    addMesh('Pfosten', postGeometry, steel, x, 1.7);
  }

  const barGeometry = boxGeometry(0.035, 2.19, 0.035);
  const barsPerBay = 22;

  for (let bay = 0; bay < postPositions.length - 1; bay += 1) {
    const left = postPositions[bay] + postWidth / 2;
    const right = postPositions[bay + 1] - postWidth / 2;
    const spacing = (right - left) / (barsPerBay + 1);

    for (let bar = 1; bar <= barsPerBay; bar += 1) {
      addMesh('Gitterstab', barGeometry, steel, left + bar * spacing, 1.805);
    }
  }

  return group;
}
window.MERIDIAN_ASSETS.randzaun = createMeridianRandzaun;
})();

// ---- starlaube.js (createMeridianStartlaube) ----
(function () {
'use strict';
const THREE = window.THREE;
function createMeridianStartlaube(variant = 'a') {
  // Lokaler Ursprung: Mitte der Laube auf Bodenniveau.
  // Variante A steht im Westen, Variante B im Osten.
  const east = variant === 'b';
  const inward = east ? -1 : 1;
  const teamColor = east ? 0xffb52e : 0x3065df;
  const spawnZ = [-16, -6, 6, 16];
  // Vier Öffnungen, je eine vor jedem Spawn (Dez 2026): vorher standen alle vier
  // Spawns vor einer geschlossenen Blendwand — kein Motiv im ersten Frame.
  const openings = [
    { name: 'Nord', minZ: -18, maxZ: -14 },
    { name: 'Nord-mitte', minZ: -8, maxZ: -4 },
    { name: 'Süd-mitte', minZ: 4, maxZ: 8 },
    { name: 'Süd', minZ: 14, maxZ: 18 },
  ];

  const group = new THREE.Group();
  group.name = `Meridian-Startlaube-${east ? 'Zenit' : 'Azimut'}`;
  group.userData = {
    variant: east ? 'b' : 'a',
    team: east ? 'zenit' : 'azimut',
    symbol: east ? 'quadrat' : 'raute',
    dimensions: [12, 4.2, 39],
    suggestedPosition: [east ? 52 : -52, 0, 0],
    spawnPoints: spawnZ.map((z) => [0, 0, z]),
    exits: openings.map(({ name, minZ, maxZ }) => ({
      name,
      position: [inward * 6, 0, (minZ + maxZ) / 2],
      direction: [inward, 0, 0],
      clearWidth: maxZ - minZ,
      clearHeight: 2.85,
    })),
    roofWalkable: false,
    colliders: [],
  };

  const granite = new THREE.MeshStandardMaterial({
    color: 0x9d9c94,
    roughness: 0.92,
  });
  const baffle = new THREE.MeshStandardMaterial({
    color: 0xc4c1b5,
    roughness: 0.88,
  });
  const roof = new THREE.MeshStandardMaterial({
    color: 0x485254,
    roughness: 0.72,
    metalness: 0.28,
  });
  const metal = new THREE.MeshStandardMaterial({
    color: 0x292f31,
    roughness: 0.67,
    metalness: 0.35,
  });
  const team = new THREE.MeshStandardMaterial({
    color: teamColor,
    roughness: 0.69,
  });
  const symbol = new THREE.MeshBasicMaterial({ color: 0xfff7e5 });
  const floorPaint = new THREE.MeshBasicMaterial({ color: 0x252d31 });
  const light = new THREE.MeshStandardMaterial({
    color: 0xfff2ce,
    emissive: 0xffe0a3,
    emissiveIntensity: 0.65,
    roughness: 0.55,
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
    group.add(mesh);

    if (solid) {
      mesh.userData.walkable = false;
      group.userData.colliders.push({
        name,
        type: 'box',
        center: [x, y, z],
        size: [width, height, depth],
        walkable: false,
      });
    }

    return mesh;
  }

  function wall(name, x, thickness, minZ, maxZ, bottom, top, material) {
    return box(
      name,
      thickness,
      top - bottom,
      maxZ - minZ,
      x,
      (bottom + top) / 2,
      (minZ + maxZ) / 2,
      material,
      true,
    );
  }

  function makeSymbolGeometry(size) {
    const r = size / 2;
    const points = east
      ? [[-r, -r], [r, -r], [r, r], [-r, r]]
      : [[0, -r], [r, 0], [0, r], [-r, 0]];
    const shape = new THREE.Shape();
    shape.moveTo(...points[0]);
    for (let i = 1; i < points.length; i += 1) {
      shape.lineTo(...points[i]);
    }
    shape.closePath();
    return new THREE.ShapeGeometry(shape);
  }

  const wallTop = 3.88;
  const endZ = 19.5;
  const endThickness = 0.4;
  const innerEndZ = endZ - endThickness;
  const sideX = 5.75;
  const sideThickness = 0.5;

  box('Dach', 12, 0.32, 39, 0, 4.04, 0, roof, true);
  wall(
    'Rückwand', -inward * sideX, sideThickness,
    -endZ, endZ, 0, wallTop, granite,
  );

  for (const sign of [-1, 1]) {
    box(
      sign < 0 ? 'Nordwand' : 'Südwand',
      11,
      wallTop,
      endThickness,
      0,
      wallTop / 2,
      sign * (endZ - endThickness / 2),
      granite,
      true,
    );
  }

  let segmentStart = -endZ;
  for (const { name, minZ, maxZ } of openings) {
    wall(
      `Feldwand vor Ausgang ${name}`, inward * sideX, sideThickness,
      segmentStart, minZ, 0, wallTop, granite,
    );
    wall(
      `Sturz ${name}`, inward * sideX, sideThickness,
      minZ, maxZ, 2.85, wallTop, metal,
    );
    segmentStart = maxZ;
  }
  wall(
    'Feldwand südliches Ende', inward * sideX, sideThickness,
    segmentStart, endZ, 0, wallTop, granite,
  );

  // Die Innenblenden versetzen den Laufweg gegenüber den Türöffnungen. Sie sind
  // in drei Segmente geteilt, damit die Lücken mit den vier Spawn-Öffnungen
  // fluchten: jeder Spawn blickt durch zwei Decken in das offene Feld.
  const screenX = inward * 3.65;
  wall('Innenblende Nord-mitte', screenX, 0.35, -14, -8, 0, wallTop, baffle);
  wall('Innenblende Mitte', screenX, 0.35, -4, 4, 0, wallTop, baffle);
  wall('Innenblende Süd-mitte', screenX, 0.35, 8, 14, 0, wallTop, baffle);

  const doorSymbolGeometry = makeSymbolGeometry(0.4);
  for (const { name, minZ, maxZ } of openings) {
    const z = (minZ + maxZ) / 2;
    box(`Teamschild ${name}`, 0.08, 0.62, 0.9, inward * 5.94, 3.36, z, team);

    const badge = new THREE.Mesh(doorSymbolGeometry, symbol);
    badge.name = `Teamsymbol ${name}`;
    badge.position.set(inward * 5.985, 3.36, z);
    badge.rotation.y = inward * Math.PI / 2;
    group.add(badge);

    box(`Ausgangsleuchte ${name}`, 0.08, 0.12, 1.2, inward * 5.45, 3.18, z, light);
  }

  const stripeGeometry = new THREE.PlaneGeometry(1.6, 1.6);
  const spawnSymbolGeometry = makeSymbolGeometry(0.84);
  for (const [index, z] of spawnZ.entries()) {
    const marker = new THREE.Mesh(stripeGeometry, floorPaint);
    marker.name = `Spawnmarke ${index + 1}`;
    marker.position.set(0, 0.012, z);
    marker.rotation.x = -Math.PI / 2;
    marker.renderOrder = 1;
    group.add(marker);

    const glyph = new THREE.Mesh(spawnSymbolGeometry, symbol);
    glyph.name = `Spawnsymbol ${index + 1}`;
    glyph.position.set(0, 0.016, z);
    glyph.rotation.x = -Math.PI / 2;
    glyph.renderOrder = 2;
    group.add(glyph);
  }

  for (const z of [-13, 0, 13]) {
    box(`Deckenleuchte ${z}`, 0.28, 0.1, 2.2, -inward * 1.3, 3.83, z, light);
  }

  return group;
}
window.MERIDIAN_ASSETS.startlaube = createMeridianStartlaube;
})();

// ---- spawnblende.js (createMeridianSpawnblende) ----
(function () {
'use strict';
const THREE = window.THREE;
function createMeridianSpawnblende(variant = 'a') {
  const blende = new THREE.Group();
  blende.name = 'meridian-spawnblende';

  const farben = variant === 'b'
    ? { sockel: 0x77716a, mauer: 0x9a9388, abdeckung: 0xada69b }
    : { sockel: 0x6c7074, mauer: 0x8c9297, abdeckung: 0xa4a9ad };

  function addGranitteil(name, breite, unterkante, oberkante, laenge, farbe) {
    const teil = new THREE.Mesh(
      new THREE.BoxGeometry(breite, oberkante - unterkante, laenge),
      new THREE.MeshStandardMaterial({
        color: farbe,
        roughness: 0.94,
        metalness: 0,
      }),
    );

    teil.name = name;
    teil.position.y = (unterkante + oberkante) / 2;
    teil.castShadow = true;
    teil.receiveShadow = true;
    blende.add(teil);
  }

  // Lokaler Ursprung: Bodenmitte. Die 8-m-Längsachse verläuft entlang Z.
  // Vier Instanzen stehen bei (x, z) = (±43, ±10).
  addGranitteil('Granitsockel', 1.2, 0, 0.26, 8, farben.sockel);
  addGranitteil('Blickdichte Granitmauer', 1.12, 0.26, 2.62, 7.92, farben.mauer);
  addGranitteil('Granitabdeckung', 1.2, 2.62, 2.8, 8, farben.abdeckung);

  return blende;
}
window.MERIDIAN_ASSETS.spawnblende = createMeridianSpawnblende;
})();

// ---- peilsockel.js (createMeridianPeilsockel) ----
(function () {
'use strict';
const THREE = window.THREE;
const PALETTEN = new Map([
  ['a', { granit: 0x777a76, flanke: 0x626661, markierung: 0xddd9c9 }],
  ['b', { granit: 0x827b70, flanke: 0x6d665b, markierung: 0xe5dcc9 }],
  ['c', { granit: 0x707980, flanke: 0x5b646b, markierung: 0xdce2df }],
]);

const HOEHE = 0.35;

function quadrat(halbbreite, y) {
  return [
    [-halbbreite, y, -halbbreite],
    [halbbreite, y, -halbbreite],
    [halbbreite, y, halbbreite],
    [-halbbreite, y, halbbreite],
  ];
}

function createMeridianPeilsockel(variant = 'a') {
  const farben = PALETTEN.get(variant) ?? PALETTEN.get('a');
  const materialien = [
    new THREE.MeshStandardMaterial({ color: farben.granit, roughness: 0.92 }),
    new THREE.MeshStandardMaterial({ color: farben.flanke, roughness: 0.95 }),
    new THREE.MeshStandardMaterial({ color: farben.markierung, roughness: 0.82 }),
  ];

  const geometrie = new THREE.BufferGeometry();
  const positionen = [];
  const indizes = [];

  function viereck(a, b, c, d, materialIndex) {
    const ersterPunkt = positionen.length / 3;
    const ersterIndex = indizes.length;
    positionen.push(...a, ...b, ...c, ...d);
    indizes.push(
      ersterPunkt, ersterPunkt + 1, ersterPunkt + 2,
      ersterPunkt, ersterPunkt + 2, ersterPunkt + 3,
    );
    geometrie.addGroup(ersterIndex, 6, materialIndex);
  }

  function ring(aussen, innen, materialIndex) {
    for (let i = 0; i < 4; i++) {
      const j = (i + 1) % 4;
      viereck(aussen[i], innen[i], innen[j], aussen[j], materialIndex);
    }
  }

  // 5 × 0,35 × 5 m; der Ursprung liegt mittig auf Bodenniveau.
  const basis = quadrat(2.5, 0);
  // Auf allen vier Seiten steigt der Sockel über 0,85 m ohne Stufe an.
  const plateau = quadrat(1.65, HOEHE);
  const markierungAussen = quadrat(1.52, HOEHE);
  const markierungInnen = quadrat(1.44, HOEHE);

  viereck(basis[0], basis[1], basis[2], basis[3], 1);
  ring(basis, plateau, 1);
  ring(plateau, markierungAussen, 0);
  // Die umlaufende Markierung ist Teil der ebenen Oberfläche.
  ring(markierungAussen, markierungInnen, 2);
  viereck(
    markierungInnen[0], markierungInnen[3],
    markierungInnen[2], markierungInnen[1],
    0,
  );

  geometrie.setAttribute('position', new THREE.Float32BufferAttribute(positionen, 3));
  geometrie.setIndex(indizes);
  geometrie.computeVertexNormals();
  geometrie.computeBoundingBox();
  geometrie.computeBoundingSphere();

  const sockel = new THREE.Mesh(geometrie, materialien);
  sockel.name = 'Meridian-Peilsockel';
  sockel.castShadow = true;
  sockel.receiveShadow = true;

  return sockel;
}
window.MERIDIAN_ASSETS.peilsockel = createMeridianPeilsockel;
})();

// ---- peilpult.js (createMeridianPeilpult) ----
(function () {
'use strict';
const THREE = window.THREE;
const HOLD_SECONDS = 0.6;
const ROWS = ['N', 'M', 'S'];

const VARIANTS = {
  a: { base: 0x4d5458, column: 0x9ea6a8, housing: 0xe6e9e5 },
  b: { base: 0x525451, column: 0xabb0a8, housing: 0xdce0d6 },
};

const STATUS = {
  inactive: 'INAKTIV',
  ready: 'BEREIT',
  holding: 'PEILUNG',
  confirmed: 'BESTÄTIGT',
};

const GLYPHS = {
  A: [14, 17, 17, 31, 17, 17, 17],
  Ä: [10, 0, 14, 17, 31, 17, 17],
  B: [30, 17, 17, 30, 17, 17, 30],
  E: [31, 16, 16, 30, 16, 16, 31],
  G: [14, 17, 16, 23, 17, 17, 15],
  I: [31, 4, 4, 4, 4, 4, 31],
  K: [17, 18, 20, 24, 20, 18, 17],
  L: [16, 16, 16, 16, 16, 16, 31],
  M: [17, 27, 21, 21, 17, 17, 17],
  N: [17, 25, 25, 21, 19, 19, 17],
  P: [30, 17, 17, 30, 16, 16, 16],
  R: [30, 17, 17, 30, 20, 18, 17],
  S: [15, 16, 16, 14, 1, 1, 30],
  T: [31, 4, 4, 4, 4, 4, 4],
  U: [17, 17, 17, 17, 17, 17, 14],
  V: [17, 17, 17, 17, 17, 10, 4],
};

function makeLabelGeometry(text, pixelSize) {
  const positions = [];
  const width = text.length * 6 - 1;

  for (let i = 0; i < text.length; i++) {
    const glyph = GLYPHS[text[i]];

    for (let row = 0; row < 7; row++) {
      for (let col = 0; col < 5; col++) {
        if ((glyph[row] & (1 << (4 - col))) === 0) continue;

        const x0 = (i * 6 + col - width / 2) * pixelSize;
        const y0 = (2.5 - row) * pixelSize;
        const x1 = x0 + pixelSize;
        const y1 = y0 + pixelSize;

        positions.push(
          x0, y0, 0, x1, y0, 0, x1, y1, 0,
          x0, y0, 0, x1, y1, 0, x0, y1, 0,
        );
      }
    }
  }

  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  return geometry;
}

/**
 * Peilpult, 1,30 × 1,25 × 0,80 m. Der Ursprung liegt mittig auf der
 * Unterseite; die Instanz wird mit y = 0,35 auf ihren Peilsockel gesetzt.
 *
 * setState({ row, active, holdSeconds, confirmed }) übernimmt den Zustand
 * für die Anzeige. row und active bleiben beim Weglassen unverändert;
 * holdSeconds und confirmed fallen auf 0 bzw. false zurück.
 * Bei Abbruch der Interaktion holdSeconds auf 0 setzen. Die Spiellogik
 * übernimmt Prüfung, Bestätigung und Wertung; ein voller Balken allein
 * gilt nicht als Bestätigung.
 */
function createMeridianPeilpult(variant = 'a') {
  const group = new THREE.Group();
  group.name = 'MeridianPeilpult';

  const finish = variant === 'b' ? 'b' : 'a';
  const colors = VARIANTS[finish];
  const geometries = new Set();
  const materials = new Set();

  const ownGeometry = (geometry) => {
    geometries.add(geometry);
    return geometry;
  };

  const ownMaterial = (material) => {
    materials.add(material);
    return material;
  };

  const solid = (color, roughness, metalness = 0) => ownMaterial(
    new THREE.MeshStandardMaterial({ color, roughness, metalness }),
  );

  const flat = (color) => ownMaterial(new THREE.MeshBasicMaterial({ color }));
  const colliderBoxes = [];

  function body(name, size, y, material) {
    const mesh = new THREE.Mesh(ownGeometry(new THREE.BoxGeometry(...size)), material);
    mesh.name = name;
    mesh.position.y = y;
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    group.add(mesh);
    colliderBoxes.push({ center: [0, y, 0], size });
  }

  body('Fußplatte', [1.30, 0.12, 0.80], 0.06, solid(colors.base, 0.91));
  body('Tragsäule', [0.46, 0.75, 0.48], 0.495, solid(colors.column, 0.67, 0.12));
  body('Pultkopf', [1.26, 0.38, 0.76], 1.06, solid(colors.housing, 0.73));

  const panelGeometry = ownGeometry(new THREE.PlaneGeometry(1.14, 0.29));
  const trackGeometry = ownGeometry(new THREE.PlaneGeometry(0.66, 0.034));
  const panelMaterial = flat(0x111a20);
  const trackMaterial = flat(0x45525a);
  const rowMaterial = flat(0xf3f6f7);
  const statusMaterials = {
    inactive: flat(0xaebdc6),
    ready: flat(0xf3f6f7),
    holding: flat(0x82e1fa),
    confirmed: flat(0xc4f69e),
  };

  const rowGeometries = Object.fromEntries(
    ROWS.map((row) => [row, ownGeometry(makeLabelGeometry(row, 0.025))]),
  );

  const statusGeometries = Object.fromEntries(
    Object.entries(STATUS).map(([key, label]) => [
      key,
      ownGeometry(makeLabelGeometry(label, 0.012)),
    ]),
  );

  const displays = [1, -1].map((side) => {
    const display = new THREE.Group();
    display.name = side === 1 ? 'Anzeige Südseite' : 'Anzeige Nordseite';
    display.position.set(0, 1.06, side * 0.381);
    display.rotation.y = side === 1 ? 0 : Math.PI;
    group.add(display);

    function addMesh(name, geometry, material, x, y, z) {
      const mesh = new THREE.Mesh(geometry, material);
      mesh.name = name;
      mesh.position.set(x, y, z);
      display.add(mesh);
      return mesh;
    }

    addMesh('Displayfeld', panelGeometry, panelMaterial, 0, 0, 0);
    const row = addMesh('Reihenkennung', rowGeometries.M, rowMaterial, -0.42, 0, 0.002);
    const status = addMesh(
      'Status', statusGeometries.inactive, statusMaterials.inactive, 0.14, 0.045, 0.002,
    );
    addMesh('Balkenhintergrund', trackGeometry, trackMaterial, 0.14, -0.05, 0.002);
    const progress = addMesh(
      'Bestätigungsfortschritt', trackGeometry, statusMaterials.holding, -0.19, -0.05, 0.003,
    );

    return { row, status, progress };
  });

  group.userData.variant = finish;
  group.userData.colliderBoxes = colliderBoxes;
  group.userData.interaction = {
    type: 'peilbestaetigung',
    holdSeconds: HOLD_SECONDS,
    anchor: [0, 1.06, 0],
  };

  let currentRow = 'M';
  let currentActive = false;

  group.setState = ({
    row = currentRow,
    active = currentActive,
    holdSeconds = 0,
    confirmed = false,
  } = {}) => {
    if (!ROWS.includes(row)) {
      throw new RangeError('Die Reihenkennung muss N, M oder S sein.');
    }

    currentRow = row;
    currentActive = Boolean(active);

    const isConfirmed = currentActive && Boolean(confirmed);
    const elapsed = currentActive && Number.isFinite(holdSeconds) ? holdSeconds : 0;
    const fraction = isConfirmed ? 1 : THREE.MathUtils.clamp(elapsed / HOLD_SECONDS, 0, 1);
    const status = !currentActive ? 'inactive'
      : isConfirmed ? 'confirmed'
        : fraction > 0 ? 'holding' : 'ready';

    for (const display of displays) {
      display.row.geometry = rowGeometries[currentRow];
      display.status.geometry = statusGeometries[status];
      display.status.material = statusMaterials[status];
      display.progress.visible = fraction > 0;
      display.progress.material = isConfirmed ? statusMaterials.confirmed : statusMaterials.holding;
      display.progress.scale.x = fraction;
      display.progress.position.x = -0.19 + 0.33 * fraction;
    }
  };

  group.dispose = () => {
    for (const geometry of geometries) geometry.dispose();
    for (const material of materials) material.dispose();
    geometries.clear();
    materials.clear();
  };

  group.setState();
  return group;
}
window.MERIDIAN_ASSETS.peilpult = createMeridianPeilpult;
})();

// ---- messstele.js (createMeridianMessstele) ----
(function () {
'use strict';
const THREE = window.THREE;
const ROWS = new Map([
  ['a', { label: 'N', z: -25 }],
  ['b', { label: 'M', z: 0 }],
  ['c', { label: 'S', z: 25 }],
]);

// Geschlossene Buchstabenkonturen in Metern, mittig um den Ursprung.
const LETTERS = {
  N: [
    [-0.39, -0.47], [-0.22, -0.47], [-0.22, 0.16],
    [0.23, -0.47], [0.39, -0.47], [0.39, 0.47],
    [0.22, 0.47], [0.22, -0.16], [-0.23, 0.47],
    [-0.39, 0.47],
  ],
  M: [
    [-0.44, -0.47], [-0.27, -0.47], [-0.27, 0.17],
    [0, -0.15], [0.27, 0.17], [0.27, -0.47],
    [0.44, -0.47], [0.44, 0.47], [0.29, 0.47],
    [0, 0.12], [-0.29, 0.47], [-0.44, 0.47],
  ],
  S: [
    [-0.33, 0.47], [0.38, 0.47], [0.38, 0.30],
    [-0.22, 0.30], [-0.22, 0.09], [0.29, 0.09],
    [0.39, -0.01], [0.39, -0.37], [0.29, -0.47],
    [-0.38, -0.47], [-0.38, -0.30], [0.22, -0.30],
    [0.22, -0.08], [-0.28, -0.08], [-0.39, 0.03],
    [-0.39, 0.37],
  ],
};

function createLetterGeometry(label) {
  const [first, ...rest] = LETTERS[label];
  const shape = new THREE.Shape();
  shape.moveTo(first[0], first[1]);
  for (const [x, y] of rest) shape.lineTo(x, y);
  shape.closePath();
  return new THREE.ShapeGeometry(shape);
}

/**
 * Erzeugt eine Messstele mit 1,8 × 5 × 1,8 m (X × Y × Z).
 * a = Nord, b = Mitte, c = Süd. Der lokale Ursprung liegt am Fuß.
 * Zur Kartenplatzierung: stele.position.set(0, 0, stele.userData.rowZ).
 * Die Spielsteuerung schaltet das Leuchtband über stele.setActive(boolean).
 */
function createMeridianMessstele(variant = 'a') {
  const row = ROWS.get(variant);
  if (!row) {
    throw new RangeError('Messstelenvariante muss a, b oder c sein.');
  }

  const stele = new THREE.Group();
  stele.name = `Meridian-Messstele-${row.label}`;

  // Die Boxen bilden gemeinsam die feste Kollision im lokalen Raum der Gruppe.
  const collisionBoxes = [];
  Object.assign(stele.userData, {
    variant,
    row: row.label,
    rowZ: row.z,
    active: false,
    collider: { type: 'compound', boxes: collisionBoxes },
  });

  const stone = new THREE.MeshStandardMaterial({
    color: 0xeceeea,
    roughness: 0.84,
  });
  const plinth = new THREE.MeshStandardMaterial({
    color: 0xc4c8c5,
    roughness: 0.91,
  });
  const frame = new THREE.MeshStandardMaterial({
    color: 0x747e81,
    roughness: 0.65,
  });
  const panel = new THREE.MeshStandardMaterial({
    color: 0x161e24,
    roughness: 0.93,
  });
  const lettering = new THREE.MeshStandardMaterial({
    color: 0xf5f7f7,
    roughness: 0.76,
  });
  const lightBand = new THREE.MeshStandardMaterial({ roughness: 0.55 });

  function addBlock(name, width, bottom, top, material) {
    const height = top - bottom;
    const centerY = (bottom + top) / 2;
    const mesh = new THREE.Mesh(
      new THREE.BoxGeometry(width, height, width),
      material,
    );
    mesh.name = name;
    mesh.position.y = centerY;
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    stele.add(mesh);

    collisionBoxes.push({
      type: 'box',
      center: [0, centerY, 0],
      size: [width, height, width],
    });
  }

  const shaftWidth = 1.36;
  addBlock('Sockel', 1.8, 0, 0.28, plinth);
  addBlock('Sockelabsatz', 1.6, 0.28, 0.46, stone);
  addBlock('Schaft', shaftWidth, 0.46, 4.34, stone);
  addBlock('Leuchtbandfassung', 1.46, 4.34, 4.46, frame);
  addBlock('Leuchtband', shaftWidth, 4.46, 4.81, lightBand);
  addBlock('Abdeckplatte', 1.5, 4.81, 5, stone);

  const frameGeometry = new THREE.PlaneGeometry(1.2, 1.44);
  const panelGeometry = new THREE.PlaneGeometry(1.12, 1.36);
  const letterGeometry = createLetterGeometry(row.label);

  // Je eine nach außen gerichtete Tafel: Das Zeichen ist nie spiegelverkehrt.
  for (const [side, name] of [[-1, 'West'], [1, 'Ost']]) {
    const sign = new THREE.Group();
    sign.name = `Reihenkennung-${name}`;
    sign.position.set(side * shaftWidth / 2, 3.49, 0);
    sign.rotation.y = side * Math.PI / 2;

    const frameMesh = new THREE.Mesh(frameGeometry, frame);
    frameMesh.position.z = 0.002;
    const panelMesh = new THREE.Mesh(panelGeometry, panel);
    panelMesh.position.z = 0.004;
    const letterMesh = new THREE.Mesh(letterGeometry, lettering);
    letterMesh.name = row.label;
    letterMesh.position.z = 0.006;

    sign.add(frameMesh, panelMesh, letterMesh);
    stele.add(sign);
  }

  stele.setActive = (active) => {
    const enabled = Boolean(active);
    stele.userData.active = enabled;
    lightBand.color.setHex(enabled ? 0xffffff : 0x586368);
    lightBand.emissive.setHex(enabled ? 0xffffff : 0x000000);
    lightBand.emissiveIntensity = enabled ? 2 : 0;
  };

  stele.setActive(false);
  return stele;
}
window.MERIDIAN_ASSETS.messstele = createMeridianMessstele;
})();

// ---- randterrasse.js (createMeridianRandterrasse) ----
(function () {
'use strict';
const THREE = window.THREE;
const WIDTH = 22;
const HEIGHT = 2.4;
const DEPTH = 8;

const TEXTURE_WIDTH = 1024;
const TEXTURE_HEIGHT = 384;
const MARK_SPACING = 4;
const SQRT_3 = Math.sqrt(3);

function hash01(x, z) {
  let n = Math.imul(x + 1, 374761393) ^ Math.imul(z + 1, 668265263);
  n = Math.imul(n ^ (n >>> 13), 1274126177);
  return ((n ^ (n >>> 16)) >>> 0) / 4294967296;
}

function coverage(distance, feather) {
  return Math.min(1, Math.max(0, 0.5 - distance / feather));
}

function createGravelTexture(isSouth) {
  const pixels = new Uint8Array(TEXTURE_WIDTH * TEXTURE_HEIGHT * 4);
  const feather = Math.max(WIDTH / TEXTURE_WIDTH, DEPTH / TEXTURE_HEIGHT);
  const markOffsets = new Float32Array(TEXTURE_WIDTH);
  let offset = 0;

  for (let ix = 0; ix < TEXTURE_WIDTH; ix++) {
    const x = ((ix + 0.5) / TEXTURE_WIDTH - 0.5) * WIDTH;
    const nearestMark = Math.round(x / MARK_SPACING) * MARK_SPACING;
    markOffsets[ix] = Math.abs(nearestMark) <= 8 ? x - nearestMark : Infinity;
  }

  for (let iz = 0; iz < TEXTURE_HEIGHT; iz++) {
    // Die erste Texturzeile liegt auf der Oberseite an der Südkante.
    const z = (0.5 - (iz + 0.5) / TEXTURE_HEIGHT) * DEPTH;
    const edge = coverage(DEPTH / 2 - Math.abs(z) - 0.13, feather);

    for (let ix = 0; ix < TEXTURE_WIDTH; ix++) {
      const grain = (hash01(ix, iz) - 0.5) * 32;
      const stone = (hash01(ix >> 1, iz >> 1) - 0.5) * 24;
      const shade = grain + stone;
      let r = 167 + shade;
      let g = 159 + shade;
      let b = 144 + shade;

      // Die seitlichen Randstreifen lassen beide Rampenanschlüsse frei.
      r += (110 + shade * 0.4 - r) * edge;
      g += (108 + shade * 0.4 - g) * edge;
      b += (102 + shade * 0.4 - b) * edge;

      const dx = markOffsets[ix];
      if (Math.abs(dx) < 0.8 && Math.abs(z) < 0.8) {
        // Norden: Dreieck mit Spitze nach −Z. Süden: Kreis.
        const distance = isSouth
          ? Math.hypot(dx, z) - 0.47
          : Math.max(z - 0.33, (SQRT_3 * Math.abs(dx) - z - 0.66) / 2);

        const outline = coverage(distance - 0.065, feather);
        const fill = coverage(distance, feather);

        r += (62 - r) * outline;
        g += (59 - g) * outline;
        b += (54 - b) * outline;
        r += (242 + grain * 0.12 - r) * fill;
        g += (239 + grain * 0.12 - g) * fill;
        b += (226 + grain * 0.12 - b) * fill;
      }

      pixels[offset++] = Math.round(r);
      pixels[offset++] = Math.round(g);
      pixels[offset++] = Math.round(b);
      pixels[offset++] = 255;
    }
  }

  const texture = new THREE.DataTexture(
    pixels,
    TEXTURE_WIDTH,
    TEXTURE_HEIGHT,
    THREE.RGBAFormat,
    THREE.UnsignedByteType,
  );

  texture.colorSpace = THREE.SRGBColorSpace;
  texture.generateMipmaps = true;
  texture.minFilter = THREE.LinearMipmapLinearFilter;
  texture.magFilter = THREE.LinearFilter;
  texture.anisotropy = 4;
  texture.needsUpdate = true;

  return texture;
}

/**
 * Baustein 08: Kiesquerung mit Granitflanken.
 * Variante a: Nord, Dreiecke. Variante b: Süd, Kreise.
 * Lokaler Ursprung: mittig auf Bodenniveau. Platzierung bei z = −34 bzw. +34.
 */
function createMeridianRandterrasse(variant = 'a') {
  const isSouth = variant === 'b';
  const group = new THREE.Group();
  group.name = isSouth ? 'Meridian-Randterrasse-Süd' : 'Meridian-Randterrasse-Nord';

  const granite = new THREE.MeshStandardMaterial({
    name: 'Granitflanken',
    color: 0x77736c,
    roughness: 0.95,
  });

  const gravel = new THREE.MeshStandardMaterial({
    name: isSouth ? 'Kies mit Kreismarken' : 'Kies mit Dreiecksmarken',
    map: createGravelTexture(isSouth),
    roughness: 1,
  });

  // Ein geschlossener Körper von y = 0 bis y = 2,4; die Marken liegen
  // in der Textur und verändern die ebene Lauffläche nicht.
  const geometry = new THREE.BoxGeometry(WIDTH, HEIGHT, DEPTH);
  geometry.translate(0, HEIGHT / 2, 0);

  const terrace = new THREE.Mesh(geometry, [
    granite, // +X
    granite, // −X
    gravel,  // +Y
    granite, // −Y
    granite, // +Z
    granite, // −Z
  ]);

  terrace.name = 'Terrassenkörper';
  terrace.castShadow = true;
  terrace.receiveShadow = true;
  group.add(terrace);

  return group;
}
window.MERIDIAN_ASSETS.randterrasse = createMeridianRandterrasse;
})();

// ---- terrassenrampe.js (createMeridianTerrassenrampe) ----
(function () {
'use strict';
const THREE = window.THREE;
/**
 * Erzeugt eine 9 × 2,4 × 5 m große Terrassenrampe.
 * Der lokale Ursprung liegt mittig auf Bodenniveau.
 * Variante 'a' steigt nach +X, Variante 'b' nach −X.
 */
function createMeridianTerrassenrampe(variant = 'a') {
  const halfLength = 4.5;
  const halfWidth = 2.5;
  const height = 2.4;

  const corners = [
    [-halfLength, 0, -halfWidth],
    [-halfLength, 0, halfWidth],
    [halfLength, 0, -halfWidth],
    [halfLength, 0, halfWidth],
    [halfLength, height, -halfWidth],
    [halfLength, height, halfWidth],
  ];

  // Geschlossener Keil: Der Antritt liegt bündig auf y = 0.
  const faces = [
    [0, 1, 5, 0, 5, 4], // Geneigte Lauffläche
    [0, 2, 3, 0, 3, 1], // Unterseite
    [2, 4, 5, 2, 5, 3], // Hohe Stirnseite
    [0, 4, 2],          // Nordseite
    [1, 3, 5],          // Südseite
  ];

  const geometry = new THREE.BufferGeometry();
  const positions = [];

  for (let i = 0; i < faces.length; i++) {
    const face = faces[i];
    geometry.addGroup(positions.length / 3, face.length, i === 0 ? 0 : 1);

    for (const corner of face) {
      positions.push(...corners[corner]);
    }
  }

  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geometry.computeVertexNormals();
  geometry.computeBoundingBox();
  geometry.computeBoundingSphere();

  const materials = [
    new THREE.MeshStandardMaterial({ color: 0xbcb4a5, roughness: 0.95 }),
    new THREE.MeshStandardMaterial({ color: 0x8c8880, roughness: 0.95 }),
  ];

  const wedge = new THREE.Mesh(geometry, materials);
  wedge.name = 'Rampenkeil';
  wedge.castShadow = true;
  wedge.receiveShadow = true;

  const ramp = new THREE.Group();
  ramp.name = 'meridian-terrassenrampe';
  ramp.add(wedge);

  // West: 'a' bei x = −15,5; Ost: 'b' bei x = +15,5.
  // Bei z = ±34 schließt das obere Ende jeweils bei x = ±11 an.
  if (variant === 'b') {
    ramp.rotation.y = Math.PI;
  }

  return ramp;
}
window.MERIDIAN_ASSETS.terrassenrampe = createMeridianTerrassenrampe;
})();

// ---- platzbelag.js (createMeridianPlatzbelag) ----
(function () {
'use strict';
const THREE = window.THREE;
const BREITE = 21;
const TIEFE = 12;
const STAERKE = 0.08;
const TEXTURBREITE = 256;

function createBelagtextur() {
  const pixel = new Uint8Array(TEXTURBREITE * 4);

  for (let x = 0; x < TEXTURBREITE; x++) {
    // Die beiden mittleren Texel ergeben eine ca. 16 cm breite Linie.
    const meridian = x === 127 || x === 128;
    const i = x * 4;
    pixel[i] = meridian ? 232 : 101;
    pixel[i + 1] = meridian ? 225 : 105;
    pixel[i + 2] = meridian ? 207 : 103;
    pixel[i + 3] = 255;
  }

  const textur = new THREE.DataTexture(
    pixel,
    TEXTURBREITE,
    1,
    THREE.RGBAFormat,
  );
  textur.name = 'Platzbelag mit Meridianlinie';
  textur.colorSpace = THREE.SRGBColorSpace;
  textur.magFilter = THREE.NearestFilter;
  textur.minFilter = THREE.LinearMipmapLinearFilter;
  textur.generateMipmaps = true;
  textur.needsUpdate = true;

  return textur;
}

function createMeridianPlatzbelag(variant = 'a') {
  const gruppe = new THREE.Group();
  gruppe.name = 'meridian-platzbelag';
  gruppe.userData.variant = variant;

  const stein = new THREE.MeshStandardMaterial({
    color: 0x656967,
    roughness: 0.94,
  });

  const oberseite = new THREE.MeshStandardMaterial({
    map: createBelagtextur(),
    roughness: 0.94,
    // Zeichnet den Belag vor dem bündigen Feldboden, ohne ihn anzuheben.
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -2,
  });

  const belag = new THREE.Mesh(
    new THREE.BoxGeometry(BREITE, STAERKE, TIEFE),
    [stein, stein, oberseite, stein, stein, stein],
  );
  belag.name = 'Bündiger Platzbelag';
  belag.position.y = -STAERKE / 2;
  belag.receiveShadow = true;

  // Die Oberkante liegt bei y = 0. Die Linie verläuft entlang der Z-Achse
  // bei x = 0 und ist Teil der Textur, nicht der Kollisionsgeometrie.
  gruppe.add(belag);
  return gruppe;
}
window.MERIDIAN_ASSETS.platzbelag = createMeridianPlatzbelag;
})();

// ---- windmauer.js (createMeridianWindmauer) ----
(function () {
'use strict';
const THREE = window.THREE;
const WIDTH = 1.2;
const HEIGHT = 2.5;
const DEPTH = 5;
const PLINTH_HEIGHT = 0.22;
const CAP_HEIGHT = 0.20;
const JOINT = 0.016;

const PALETTES = {
  a: {
    mortar: 0x55565a,
    plinth: 0x737477,
    cap: 0x97989a,
    stones: [0x828386, 0x77787b, 0x8d8e90, 0x7d7f82, 0x86878a],
  },
  b: {
    mortar: 0x575651,
    plinth: 0x76736d,
    cap: 0x9a978f,
    stones: [0x85827c, 0x7b7973, 0x908d86, 0x817e78, 0x8a8781],
  },
};

const COURSES = [
  [-2.46, -1.26, -0.06, 1.22, 2.46],
  [-2.46, -1.87, -0.65, 0.61, 1.84, 2.46],
  [-2.46, -1.19, 0.08, 1.34, 2.46],
  [-2.46, -1.82, -0.54, 0.73, 1.86, 2.46],
];

function granite(color) {
  return new THREE.MeshStandardMaterial({ color, roughness: 0.96 });
}

// Fase innerhalb der Sollmaße; der lokale Ursprung liegt unten mittig.
function beveledBlock(width, height, depth, bevel) {
  const x = width / 2 - bevel;
  const z = depth / 2 - bevel;
  const outline = new THREE.Shape();
  outline.moveTo(-x, -z);
  outline.lineTo(x, -z);
  outline.lineTo(x, z);
  outline.lineTo(-x, z);
  outline.closePath();

  const geometry = new THREE.ExtrudeGeometry(outline, {
    depth: height - 2 * bevel,
    steps: 1,
    bevelEnabled: true,
    bevelThickness: bevel,
    bevelSize: bevel,
    bevelSegments: 1,
  });
  geometry.translate(0, 0, bevel);
  geometry.rotateX(-Math.PI / 2);
  return geometry;
}

function addMesh(group, name, geometry, material, y = 0, z = 0) {
  const mesh = new THREE.Mesh(geometry, material);
  mesh.name = name;
  mesh.position.set(0, y, z);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  group.add(mesh);
}

/**
 * Einzelne Windmauer in Standardausrichtung, mit Standfläche bei y = 0.
 * Für den Meridianplatz dieselbe Fabrik bei x = ±11 und z = ±7 verwenden.
 * Variante 'a' und 'b' ändern nur die Granitfarbe.
 */
function createMeridianWindmauer(variant = 'a') {
  const palette = variant === 'b' ? PALETTES.b : PALETTES.a;
  const wall = new THREE.Group();
  wall.name = 'meridian-windmauer';
  wall.userData.collider = {
    type: 'box',
    center: [0, HEIGHT / 2, 0],
    size: [WIDTH, HEIGHT, DEPTH],
  };

  const capY = HEIGHT - CAP_HEIGHT;
  const courseHeight = (capY - PLINTH_HEIGHT) / COURSES.length;
  const stoneMaterials = palette.stones.map(granite);

  // Der durchgehende Kern füllt die Lager- und Stoßfugen blickdicht.
  const coreHeight = HEIGHT - 0.12;
  addMesh(
    wall,
    'mauerkern',
    new THREE.BoxGeometry(1.04, coreHeight, 4.88),
    granite(palette.mortar),
    HEIGHT / 2,
  );

  addMesh(
    wall,
    'sockel',
    beveledBlock(1.18, PLINTH_HEIGHT, 4.98, 0.025),
    granite(palette.plinth),
  );

  COURSES.forEach((edges, row) => {
    for (let col = 0; col < edges.length - 1; col += 1) {
      const start = edges[col];
      const end = edges[col + 1];
      const material = stoneMaterials[(row * 3 + col * 2) % stoneMaterials.length];
      addMesh(
        wall,
        `granit-${row + 1}-${col + 1}`,
        beveledBlock(1.14, courseHeight - JOINT, end - start - JOINT, 0.012),
        material,
        PLINTH_HEIGHT + row * courseHeight + JOINT / 2,
        (start + end) / 2,
      );
    }
  });

  addMesh(
    wall,
    'abdeckplatte',
    beveledBlock(WIDTH, CAP_HEIGHT, DEPTH, 0.035),
    granite(palette.cap),
    capY,
  );

  return wall;
}
window.MERIDIAN_ASSETS.windmauer = createMeridianWindmauer;
})();

// ---- quertritt.js (createMeridianQuertritt) ----
(function () {
'use strict';
const THREE = window.THREE;
function createMeridianQuertritt(variant = 'a') {
  const width = 5;
  const depth = 16;
  const thickness = 0.08;

  const group = new THREE.Group();
  group.name = 'meridian-quertritt';
  group.userData.variant = variant;

  // Der lokale Ursprung liegt auf Bodenniveau. Das Modul ist rein visuell
  // und wird ohne eigenen Collider auf dem durchgehenden Feldboden platziert.
  const paving = new THREE.MeshStandardMaterial({
    color: 0x77736a,
    roughness: 0.96,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -1,
  });

  const inlay = new THREE.MeshStandardMaterial({
    color: 0xc9c3b4,
    roughness: 0.9,
    polygonOffset: true,
    polygonOffsetFactor: -2,
    polygonOffsetUnits: -2,
  });

  const slab = new THREE.Mesh(
    new THREE.BoxGeometry(width, thickness, depth),
    paving,
  );
  slab.name = 'Bündiger Belag';
  slab.position.y = -thickness / 2;
  slab.receiveShadow = true;
  group.add(slab);

  function addInlay(name, geometry, x, z) {
    const mesh = new THREE.Mesh(geometry, inlay);
    mesh.name = name;
    mesh.rotation.x = -Math.PI / 2;
    mesh.position.set(x, 0, z);
    mesh.receiveShadow = true;
    group.add(mesh);
  }

  // Unterbrochene Randmarken ohne Pfeile: aus beiden Richtungen gleich lesbar.
  const edgeDash = new THREE.PlaneGeometry(0.1, 1.35);
  for (const x of [-2.15, 2.15]) {
    for (const z of [-6.5, -4, -1.5, 1.5, 4, 6.5]) {
      addInlay('Randmarke', edgeDash, x, z);
    }
  }

  const threshold = new THREE.PlaneGeometry(2.8, 0.12);
  for (const z of [-7.25, 7.25]) {
    addInlay('Endmarke', threshold, 0, z);
  }

  return group;
}
window.MERIDIAN_ASSETS.quertritt = createMeridianQuertritt;
})();

// ---- reihenanzeiger.js (createMeridianReihenanzeiger) ----
(function () {
'use strict';
const THREE = window.THREE;
const SCREEN_WIDTH = 96;
const SCREEN_HEIGHT = 168;
const SWITCH_SECONDS = 5;

const GLYPHS = {
  A: [14, 17, 17, 31, 17, 17, 17],
  Ä: [10, 0, 14, 17, 31, 17, 17],
  C: [14, 17, 16, 16, 16, 17, 14],
  E: [31, 16, 16, 30, 16, 16, 31],
  H: [17, 17, 17, 31, 17, 17, 17],
  I: [31, 4, 4, 4, 4, 4, 31],
  K: [17, 18, 20, 24, 20, 18, 17],
  M: [17, 27, 21, 21, 17, 17, 17],
  N: [17, 25, 21, 19, 17, 17, 17],
  R: [30, 17, 17, 30, 20, 18, 17],
  S: [15, 16, 16, 14, 1, 1, 30],
  T: [31, 4, 4, 4, 4, 4, 4],
  V: [17, 17, 17, 17, 17, 10, 4],
  s: [0, 0, 15, 16, 14, 1, 30],
  '0': [14, 17, 17, 17, 17, 17, 14],
  '1': [4, 12, 4, 4, 4, 4, 14],
  '2': [14, 17, 1, 2, 4, 8, 31],
  '3': [30, 1, 1, 14, 1, 1, 30],
  '4': [2, 6, 10, 18, 31, 2, 2],
  '5': [31, 16, 16, 30, 1, 1, 30],
};

function createDisplay() {
  const pixels = new Uint8Array(SCREEN_WIDTH * SCREEN_HEIGHT * 4);
  const texture = new THREE.DataTexture(
    pixels,
    SCREEN_WIDTH,
    SCREEN_HEIGHT,
    THREE.RGBAFormat,
  );

  texture.name = 'Meridian – Reihenanzeige';
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.magFilter = THREE.NearestFilter;
  texture.minFilter = THREE.NearestMipmapLinearFilter;
  texture.generateMipmaps = true;

  const background = [12, 17, 21];
  const foreground = [249, 250, 247];
  const divider = [105, 116, 121];

  function rect(x, y, width, height, color) {
    for (let dy = 0; dy < height; dy += 1) {
      let offset = ((SCREEN_HEIGHT - 1 - y - dy) * SCREEN_WIDTH + x) * 4;
      for (let dx = 0; dx < width; dx += 1) {
        pixels[offset] = color[0];
        pixels[offset + 1] = color[1];
        pixels[offset + 2] = color[2];
        pixels[offset + 3] = 255;
        offset += 4;
      }
    }
  }

  function centeredText(text, y, scale) {
    const width = (text.length * 6 - 1) * scale;
    const left = Math.floor((SCREEN_WIDTH - width) / 2);

    for (let i = 0; i < text.length; i += 1) {
      const glyph = GLYPHS[text[i]];
      if (!glyph) continue;

      for (let row = 0; row < 7; row += 1) {
        for (let col = 0; col < 5; col += 1) {
          if (glyph[row] & (1 << (4 - col))) {
            rect(left + (i * 6 + col) * scale, y + row * scale, scale, scale, foreground);
          }
        }
      }
    }
  }

  let lastFrame;

  function draw(row, phase, seconds) {
    const frame = `${row}:${phase}:${seconds}`;
    if (frame === lastFrame) return;

    const isNext = phase === 'next';

    rect(0, 0, SCREEN_WIDTH, SCREEN_HEIGHT, background);
    rect(7, 7, SCREEN_WIDTH - 14, 3, divider);
    rect(7, 40, SCREEN_WIDTH - 14, 1, divider);
    rect(7, 122, SCREEN_WIDTH - 14, 1, divider);
    centeredText(isNext ? 'NÄCHSTE' : 'AKTIV', 19, 2);
    centeredText(row, 50, 9);
    if (isNext) {
      centeredText(`${seconds} s`, 132, 4);
    } else {
      centeredText('REIHE', 139, 2);
    }

    texture.needsUpdate = true;
    lastFrame = frame;
  }

  return { texture, draw };
}

/**
 * Beidseitiger Reihenanzeiger, 0,9 × 3,2 × 0,9 m, Unterkante bei y = 0.
 * Die Anzeigeflächen zeigen nach ±X. Kartenpositionen (x, z): (−37, 0), (+37, 0).
 * Variante b verwendet wärmeren Stein; Anzeige und Maße bleiben gleich.
 *
 * Startzustand: Nord aktiv. Die Spiellogik setzt den Stand über userData.setState:
 *   setState({ row: 'S', phase: 'next', remainingSeconds: 4.2 })
 *   setState({ row: 'S', phase: 'active' })
 * Die Anzeige rundet die Restzeit auf volle Sekunden auf und schaltet nicht selbst um.
 */
function createMeridianReihenanzeiger(variant = 'a') {
  const group = new THREE.Group();
  group.name = 'Meridian-Reihenanzeiger';

  const stone = new THREE.MeshStandardMaterial({
    color: variant === 'b' ? 0xb9b2a3 : 0xb4b9bc,
    roughness: 0.91,
  });
  const cap = new THREE.MeshStandardMaterial({
    color: variant === 'b' ? 0xf0e9dc : 0xe9edef,
    roughness: 0.62,
  });
  const housing = new THREE.MeshStandardMaterial({
    color: 0x373e43,
    roughness: 0.53,
    metalness: 0.35,
  });
  const bezel = new THREE.MeshStandardMaterial({
    color: 0x171c20,
    roughness: 0.75,
  });

  function box(name, width, height, depth, x, y, material) {
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(width, height, depth), material);
    mesh.name = name;
    mesh.position.set(x, y, 0);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    group.add(mesh);
  }

  box('Bodenplatte', 0.9, 0.18, 0.9, 0, 0.09, stone);
  box('Sockelstufe', 0.78, 0.14, 0.78, 0, 0.25, stone);
  box('Standsäule', 0.5, 1.64, 0.54, 0, 1.11, stone);
  box('Gehäuseaufnahme', 0.66, 0.12, 0.73, 0, 1.63, housing);
  box('Tafelgehäuse', 0.64, 1.48, 0.86, 0, 2.39, housing);
  box('Abdeckplatte', 0.7, 0.09, 0.9, 0, 3.155, cap);

  const anchorGeometry = new THREE.CylinderGeometry(0.022, 0.022, 0.016, 6);
  for (const x of [-0.414, 0.414]) {
    for (const z of [-0.414, 0.414]) {
      const anchor = new THREE.Mesh(anchorGeometry, housing);
      anchor.name = 'Bodenanker';
      anchor.position.set(x, 0.188, z);
      group.add(anchor);
    }
  }

  const display = createDisplay();
  const displayMaterial = new THREE.MeshBasicMaterial({
    map: display.texture,
    toneMapped: false,
  });
  const displayGeometry = new THREE.PlaneGeometry(0.77, 1.3475);

  for (const side of [-1, 1]) {
    const direction = side < 0 ? 'West' : 'Ost';
    box(`Anzeigerahmen ${direction}`, 0.03, 1.42, 0.83, side * 0.331, 2.39, bezel);

    const face = new THREE.Mesh(displayGeometry, displayMaterial);
    face.name = `Anzeigefläche ${direction}`;
    face.position.set(side * 0.347, 2.39, 0);
    face.rotation.y = side * Math.PI / 2;
    group.add(face);
  }

  group.userData.setState = ({
    row,
    phase = 'active',
    remainingSeconds = SWITCH_SECONDS,
  }) => {
    if (row !== 'N' && row !== 'M' && row !== 'S') {
      throw new RangeError('Die Reihenkennung muss N, M oder S sein.');
    }
    if (phase !== 'active' && phase !== 'next') {
      throw new RangeError('Die Anzeigephase muss active oder next sein.');
    }

    let seconds = 0;
    if (phase === 'next') {
      if (!Number.isFinite(remainingSeconds)) {
        throw new TypeError('Die Restzeit muss eine endliche Zahl sein.');
      }
      seconds = Math.min(SWITCH_SECONDS, Math.max(0, Math.ceil(remainingSeconds)));
    }

    display.draw(row, phase, seconds);
  };

  group.userData.setState({ row: 'N' });
  return group;
}
window.MERIDIAN_ASSETS.reihenanzeiger = createMeridianReihenanzeiger;
})();

// ---- deckungsblock.js (createMeridianDeckungsblock) ----
(function () {
'use strict';
const THREE = window.THREE;
const WIDTH = 3.2;
const HEIGHT = 1.35;
const DEPTH = 1.7;
const BEVEL = 0.045;
const CORNER_CUT = 0.09;

// Wiederholbare Granitkörnung ohne externe Texturdatei.
function createGraniteTexture() {
  const size = 64;
  const pixels = new Uint8Array(size * size * 4);
  let state = 0x6d2b79f5;

  function random() {
    state ^= state << 13;
    state ^= state >>> 17;
    state ^= state << 5;
    return (state >>> 0) / 4294967296;
  }

  for (let i = 0; i < pixels.length; i += 4) {
    const grain = random();
    const fleck = random();
    const value = Math.round(226 + 16 * grain + (fleck < 0.05 ? -32 : 0));
    pixels[i] = value;
    pixels[i + 1] = value;
    pixels[i + 2] = value;
    pixels[i + 3] = 255;
  }

  const texture = new THREE.DataTexture(pixels, size, size, THREE.RGBAFormat);
  texture.name = 'meridian-deckungsblock-granit';
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  texture.magFilter = THREE.LinearFilter;
  texture.minFilter = THREE.LinearMipmapLinearFilter;
  texture.generateMipmaps = true;
  texture.needsUpdate = true;
  return texture;
}

function createMeridianDeckungsblock(variant = 'a') {
  // Die Fase ergänzt die eingerückte Kontur auf das Sollmaß.
  const x = WIDTH / 2 - BEVEL;
  const z = DEPTH / 2 - BEVEL;
  const cut = CORNER_CUT;

  const outline = new THREE.Shape();
  outline.moveTo(-x + cut, -z);
  outline.lineTo(x - cut, -z);
  outline.lineTo(x, -z + cut);
  outline.lineTo(x, z - cut);
  outline.lineTo(x - cut, z);
  outline.lineTo(-x + cut, z);
  outline.lineTo(-x, z - cut);
  outline.lineTo(-x, -z + cut);
  outline.closePath();

  const geometry = new THREE.ExtrudeGeometry(outline, {
    depth: HEIGHT - 2 * BEVEL,
    steps: 1,
    bevelEnabled: true,
    bevelThickness: BEVEL,
    bevelSize: BEVEL,
    bevelOffset: 0,
    bevelSegments: 2,
  });

  // Extrusionsachse nach oben drehen; Unterkante liegt auf y = 0.
  geometry.rotateX(-Math.PI / 2);
  geometry.translate(0, BEVEL, 0);

  const map = createGraniteTexture();
  const warm = variant === 'b';
  const faces = new THREE.MeshStandardMaterial({
    color: warm ? 0xb7aea0 : 0xb4b8b7,
    map,
    roughness: 0.91,
    metalness: 0,
  });
  const sides = new THREE.MeshStandardMaterial({
    color: warm ? 0x978d80 : 0x969d9d,
    map,
    roughness: 0.97,
    metalness: 0,
  });

  const block = new THREE.Mesh(geometry, [faces, sides]);
  block.name = 'meridian-deckungsblock-granit';
  block.castShadow = true;
  block.receiveShadow = true;

  // Je eine Instanz an den vier Kombinationen von x = ±34 und z = ±26.
  const group = new THREE.Group();
  group.name = 'meridian-deckungsblock';
  group.add(block);
  return group;
}
window.MERIDIAN_ASSETS.deckungsblock = createMeridianDeckungsblock;
})();

// ---- hochgeruest.js (createMeridianHochgeruest) ----
(function () {
'use strict';
const THREE = window.THREE;
// Meridian-Hochgerüst (zweite Etage, Level 15): 16 × 10 m Deckplatte mit
// Oberkante y = 12 m, acht Stützen (0,45 × 0,45 m) auf 16 × 10 m Grundriss,
// Fachwerkstreben, umlaufendem Geländer (1,1 m, Öffnungen für Aufzug an der
// Südseite mittig und für die Leiter seitlich), Aufzugsschacht (2,6 × 2,6 m,
// Mitte lokal z = 6,3) und Vermessungsmast auf der Nordkante.
// Variante a: Leiterlücke Süd bei lokal x = +4,6; Variante b: gespiegelt
// (lokal x = −4,6). Alle übrigen Teile sind zur lokalen X = 0-Ebene symmetrisch.
// Der lokale Ursprung liegt auf Bodenniveau in der Gerüstmitte.

const DECK_BREITE = 16;
const DECK_TIEFE = 10;
const DECK_DICKE = 0.35;
const DECK_TOP = 12;
const DECK_UNTEN = DECK_TOP - DECK_DICKE;   // 11,65
const STUETZE = 0.45;
const STUETZE_HALB = STUETZE / 2;
const GELAENDER_HOEHE = 1.1;
const GELAENDER_DICKE = 0.1;
const SCHACHT_HX = 1.3;
const SCHACHT_LZ = 6.3;
const SCHACHT_GUIDE_X = 1.34;
const LEITER_LX = 4.6;
const LEITER_SPALT = 0.65;

// Stützen in lokalen Koordinaten (Grundriss 16 × 10): Nordreihe z = −4,5,
// Südreihe z = +4,5 mit 6-m-Durchfahrt (x −3…+3) für den Aufzug.
const STUETZEN = [
  [-7.5, -4.5], [-2.5, -4.5], [2.5, -4.5], [7.5, -4.5],
  [-7.5, 4.5], [-3.0, 4.5], [3.0, 4.5], [7.5, 4.5],
];
const NORD_XS = [-7.5, -2.5, 2.5, 7.5];
const SUED_XS = [-7.5, -3.0, 3.0, 7.5];
const EBENEN_Y = [0.25, 3.0, 6.0, 9.0, 11.45];
const RAIL_Z = DECK_TIEFE / 2 - GELAENDER_DICKE / 2;   // 4,95
const RAIL_X = DECK_BREITE / 2 - GELAENDER_DICKE / 2;  // 7,95

// Wiederholbare Stahlkörnung (64 × 64, Grau 0,78…1,0): feines Korn plus
// waagerechte Walzstreifen; DataTexture nach dem Muster Klanggarten_Sandsteinkorn.
function createStahlTextur() {
  const size = 64;
  const pixels = new Uint8Array(size * size * 4);
  let state = 0x51ed270b;

  function random() {
    state ^= state << 13;
    state ^= state >>> 17;
    state ^= state << 5;
    return (state >>> 0) / 4294967296;
  }

  for (let iz = 0; iz < size; iz++) {
    for (let ix = 0; ix < size; ix++) {
      const grain = random();
      const walz = 0.5 + 0.5 * Math.sin(iz * 0.95 + Math.sin(ix * 0.19) * 0.7);
      const fleck = random() < 0.04 ? -24 : 0;
      const v = Math.max(0, Math.min(255, Math.round(206 + 20 * grain + 14 * walz + fleck)));
      const i = (iz * size + ix) * 4;
      pixels[i] = v;
      pixels[i + 1] = v;
      pixels[i + 2] = v;
      pixels[i + 3] = 255;
    }
  }

  const texture = new THREE.DataTexture(pixels, size, size, THREE.RGBAFormat);
  texture.name = 'Meridian_Hochgeruest_Stahlkorn';
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  texture.repeat.set(2, 2);
  texture.magFilter = THREE.LinearFilter;
  texture.minFilter = THREE.LinearMipmapLinearFilter;
  texture.generateMipmaps = true;
  texture.needsUpdate = true;
  return texture;
}

// Deckplanken (256 × 256) über die ganze Deckfläche 16 × 10 m: 20 Planken
// à 0,5 m quer zur X-Achse, versetzte Stoßfugen, feine Maserung und Fugen.
function createPlankenTextur() {
  const size = 256;
  const pixels = new Uint8Array(size * size * 4);
  const planken = 20;
  const plankHoehe = size / planken;
  const stoesse = [];
  const toene = [];
  let state = 0x2f6e2b1;

  function random() {
    state ^= state << 13;
    state ^= state >>> 17;
    state ^= state << 5;
    return (state >>> 0) / 4294967296;
  }

  for (let p = 0; p < planken; p++) {
    stoesse.push(Math.round((0.18 + 0.64 * random()) * size));
    toene.push(0.86 + 0.16 * random());
  }

  for (let iz = 0; iz < size; iz++) {
    const p = Math.min(planken - 1, Math.floor(iz / plankHoehe));
    const fy = (iz - p * plankHoehe + 0.5) % plankHoehe;
    const fuge = fy < 1.1 || fy > plankHoehe - 1.1;
    const ton = toene[p];
    for (let ix = 0; ix < size; ix++) {
      const maser = 0.5 + 0.5 * Math.sin(ix * 0.16 + p * 1.7 + Math.sin(iz * 0.33 + p) * 0.9);
      const fein = (random() - 0.5) * 18;
      let v = 0.86 + 0.1 * maser + fein * 0.004;
      if (fuge) v = 0.45;
      if (Math.abs(ix - stoesse[p]) <= 1) v *= 0.52;
      v *= ton;
      const r = Math.max(0, Math.min(255, Math.round(196 * v)));
      const g = Math.max(0, Math.min(255, Math.round(168 * v)));
      const b = Math.max(0, Math.min(255, Math.round(126 * v)));
      const i = (iz * size + ix) * 4;
      pixels[i] = r;
      pixels[i + 1] = g;
      pixels[i + 2] = b;
      pixels[i + 3] = 255;
    }
  }

  const texture = new THREE.DataTexture(pixels, size, size, THREE.RGBAFormat);
  texture.name = 'Meridian_Hochgeruest_Planken';
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.wrapS = THREE.ClampToEdgeWrapping;
  texture.wrapT = THREE.ClampToEdgeWrapping;
  texture.magFilter = THREE.LinearFilter;
  texture.minFilter = THREE.LinearMipmapLinearFilter;
  texture.generateMipmaps = true;
  texture.needsUpdate = true;
  return texture;
}

// Warn-Streifen-Textur (32 × 32, gelb/schwarz diagonal) für die Fußanker der
// Stützen (Dez 2026: QA-Befund „Gerüstfüße optisch ankern").
function createStreifenTextur() {
  const size = 32;
  const pixels = new Uint8Array(size * size * 4);
  for (let iz = 0; iz < size; iz++) {
    for (let ix = 0; ix < size; ix++) {
      const stripe = Math.floor((ix + iz) / 8) % 2 === 0;
      const i = (iz * size + ix) * 4;
      if (stripe) { pixels[i] = 214; pixels[i + 1] = 164; pixels[i + 2] = 32; }
      else { pixels[i] = 38; pixels[i + 1] = 40; pixels[i + 2] = 42; }
      pixels[i + 3] = 255;
    }
  }
  const texture = new THREE.DataTexture(pixels, size, size, THREE.RGBAFormat);
  texture.name = 'Meridian_Hochgeruest_Streifen';
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  texture.repeat.set(2, 2);
  texture.magFilter = THREE.NearestFilter;
  texture.minFilter = THREE.NearestFilter;
  texture.generateMipmaps = false;
  texture.needsUpdate = true;
  return texture;
}

function addBox(parent, material, w, h, d, x, y, z, name) {
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), material);
  mesh.position.set(x, y, z);
  mesh.name = name || 'Hochgeruest_Teil';
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  parent.add(mesh);
  return mesh;
}

// Strebe/Stab zwischen zwei lokalen Punkten (Box entlang der Verbindungsachse).
function addBeam(parent, material, a, b, thick, name) {
  const pa = new THREE.Vector3(a[0], a[1], a[2]);
  const pb = new THREE.Vector3(b[0], b[1], b[2]);
  const dir = pb.clone().sub(pa);
  const len = dir.length();
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(thick, len, thick), material);
  mesh.position.copy(pa).add(pb).multiplyScalar(0.5);
  mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.normalize());
  mesh.name = name || 'Hochgeruest_Strebe';
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  parent.add(mesh);
  return mesh;
}

// Geländerabschnitt achsparallel von (x1,z1) nach (x2,z2) auf Deckhöhe.
function addRailing(parent, material, x1, z1, x2, z2, name) {
  const alongX = Math.abs(x2 - x1) >= Math.abs(z2 - z1);
  const len = Math.abs(alongX ? x2 - x1 : z2 - z1);
  if (len < 0.2) return;
  const cx = (x1 + x2) / 2;
  const cz = (z1 + z2) / 2;
  const base = DECK_TOP;
  const railThick = GELAENDER_DICKE;
  if (alongX) {
    addBox(parent, material, len, 0.08, railThick, cx, base + GELAENDER_HOEHE - 0.04, cz, name + '_Handlauf');
    addBox(parent, material, len, 0.06, railThick * 0.8, cx, base + 0.56, cz, name + '_Mittelholm');
    addBox(parent, material, len, 0.1, railThick * 0.7, cx, base + 0.06, cz, name + '_Fussleiste');
  } else {
    addBox(parent, material, railThick, 0.08, len, cx, base + GELAENDER_HOEHE - 0.04, cz, name + '_Handlauf');
    addBox(parent, material, railThick * 0.8, 0.06, len, cx, base + 0.56, cz, name + '_Mittelholm');
    addBox(parent, material, railThick * 0.7, 0.1, len, cx, base + 0.06, cz, name + '_Fussleiste');
  }
  const n = Math.max(2, Math.ceil(len / 1.9) + 1);
  for (let i = 0; i < n; i++) {
    const t = n === 1 ? 0.5 : i / (n - 1);
    const px = x1 + (x2 - x1) * t;
    const pz = z1 + (z2 - z1) * t;
    addBox(parent, material, 0.08, GELAENDER_HOEHE, 0.08, px, base + GELAENDER_HOEHE / 2, pz, name + '_Pfosten');
  }
}

// Südliche Geländerabschnitte: Lücke für den Aufzug (x −1,35…+1,35) und für
// die Leiter (lokal x = mx · 4,6, Breite 1,3).
function suedSegmente(mx) {
  const lx = mx * LEITER_LX;
  const luecken = [[-SCHACHT_HX - 0.05, SCHACHT_HX + 0.05], [lx - LEITER_SPALT, lx + LEITER_SPALT]];
  luecken.sort(function (a, b) { return a[0] - b[0]; });
  const segs = [];
  let cursor = -DECK_BREITE / 2;
  for (let i = 0; i < luecken.length; i++) {
    if (luecken[i][0] - cursor > 0.2) segs.push([cursor, luecken[i][0]]);
    cursor = Math.max(cursor, luecken[i][1]);
  }
  if (DECK_BREITE / 2 - cursor > 0.2) segs.push([cursor, DECK_BREITE / 2]);
  return segs;
}

function createMeridianHochgeruest(variant = 'a') {
  const mx = variant === 'b' ? -1 : 1;
  const group = new THREE.Group();
  group.name = 'Meridian-Hochgeruest';
  group.userData.variant = variant;
  group.userData.deckTop = DECK_TOP;
  group.userData.deckBreite = DECK_BREITE;
  group.userData.deckTiefe = DECK_TIEFE;
  group.userData.gelaenderHoehe = GELAENDER_HOEHE;
  group.userData.leiterLocalX = mx * LEITER_LX;
  group.userData.schacht = { hx: SCHACHT_HX, lz: SCHACHT_LZ };

  const stahlMap = createStahlTextur();
  const stahl = new THREE.MeshStandardMaterial({
    name: 'Hochgeruest_Stahl',
    color: 0xa7b1b7,
    map: stahlMap,
    roughness: 0.6,
    metalness: 0.32,
  });
  const dunkelstahl = new THREE.MeshStandardMaterial({
    name: 'Hochgeruest_Dunkelstahl',
    color: 0x5f6a71,
    map: stahlMap,
    roughness: 0.7,
    metalness: 0.36,
  });
  const planken = new THREE.MeshStandardMaterial({
    name: 'Hochgeruest_Planken',
    color: 0xffffff,
    map: createPlankenTextur(),
    roughness: 0.9,
    metalness: 0,
  });
  const markierung = new THREE.MeshStandardMaterial({
    name: 'Hochgeruest_Markierung',
    color: 0xf1f3f1,
    roughness: 0.62,
    metalness: 0.08,
  });
  const lampe = new THREE.MeshStandardMaterial({
    name: 'Hochgeruest_Lampe',
    color: 0xd9f0ff,
    emissive: 0x7fc8ff,
    emissiveIntensity: 0.9,
    roughness: 0.4,
  });
  // Fußanker-Materialien (Dez 2026): Betonsohle + Warn-Streifenpolster.
  const beton = new THREE.MeshStandardMaterial({
    name: 'Hochgeruest_Beton',
    color: 0x75746c,
    roughness: 1.0,
    metalness: 0.0,
  });
  const streifen = new THREE.MeshStandardMaterial({
    name: 'Hochgeruest_Streifen',
    map: createStreifenTextur(),
    roughness: 0.8,
    metalness: 0.05,
  });

  // --- Deckplatte 16 × 10 × 0,35, Oberkante y = 12 ---------------------------
  const deckGeo = new THREE.BoxGeometry(DECK_BREITE, DECK_DICKE, DECK_TIEFE);
  deckGeo.translate(0, DECK_TOP - DECK_DICKE / 2, 0);
  const deck = new THREE.Mesh(deckGeo, [stahl, stahl, planken, dunkelstahl, stahl, stahl]);
  deck.name = 'Hochgeruest_Deckplatte';
  deck.castShadow = true;
  deck.receiveShadow = true;
  group.add(deck);

  // Weiße Deckkante (Vermessungsfeld): umlaufender Streifen an der Süd- und
  // Nordkante, unterbricht die Aufzug-/Leiterlücken nicht (rein visuell).
  addBox(group, markierung, DECK_BREITE - 0.2, 0.05, 0.12, 0, DECK_TOP - 0.19, DECK_TIEFE / 2 + 0.02, 'Hochgeruest_Deckkante_Sued');
  addBox(group, markierung, DECK_BREITE - 0.2, 0.05, 0.12, 0, DECK_TOP - 0.19, -DECK_TIEFE / 2 - 0.02, 'Hochgeruest_Deckkante_Nord');

  // --- Stützen (8) mit Fußplatten und Fußankern ------------------------------
  // Jeder Fuß steht auf einer Betonsohle mit Warn-Streifenpolster, damit die
  // Stützen optisch verankert sind (QA-Befund Dezember 2026).
  for (let i = 0; i < STUETZEN.length; i++) {
    const [sx, sz] = STUETZEN[i];
    addBox(group, stahl, STUETZE, DECK_UNTEN, STUETZE, sx, DECK_UNTEN / 2, sz, 'Hochgeruest_Stuetze');
    addBox(group, dunkelstahl, 0.74, 0.1, 0.74, sx, 0.05, sz, 'Hochgeruest_Fussplatte');
    const sohle = addBox(group, beton, 1.24, 0.12, 1.24, sx, 0.06, sz, 'Hochgeruest_Fussanker_Beton');
    const polster = addBox(group, streifen, 1.02, 0.07, 1.02, sx, 0.155, sz, 'Hochgeruest_Fussanker_Streifen');
    // Bodennahe Sohlen werfen kaum sichtbare Schatten – Shadow-Pass sparen.
    sohle.castShadow = false;
    polster.castShadow = false;
  }

  // --- Horizontale Riegel auf vier Ebenen ------------------------------------
  const riegelEbenen = [3.0, 6.0, 9.0, 11.44];
  for (let i = 0; i < riegelEbenen.length; i++) {
    const y = riegelEbenen[i];
    addBox(group, dunkelstahl, 15.0 + STUETZE, 0.2, 0.18, 0, y, -4.5, 'Hochgeruest_Riegel_Nord');
    addBox(group, dunkelstahl, 15.0 + STUETZE, 0.2, 0.18, 0, y, 4.5, 'Hochgeruest_Riegel_Sued');
    addBox(group, dunkelstahl, 0.18, 0.2, 9.0 + STUETZE, -7.5, y, 0, 'Hochgeruest_Riegel_West');
    addBox(group, dunkelstahl, 0.18, 0.2, 9.0 + STUETZE, 7.5, y, 0, 'Hochgeruest_Riegel_Ost');
  }

  // --- Fachwerkstreben (Diagonalen) in den Außenfeldern ----------------------
  const baeueche = [
    { achse: 'x', fest: -4.5, xs: NORD_XS },
    { achse: 'x', fest: 4.5, xs: SUED_XS },
    { achse: 'z', fest: -7.5, xs: [-4.5, 4.5] },
    { achse: 'z', fest: 7.5, xs: [-4.5, 4.5] },
  ];
  for (let bi = 0; bi < baeueche.length; bi++) {
    const feld = baeueche[bi];
    for (let k = 0; k < feld.xs.length - 1; k++) {
      const a0 = feld.xs[k], a1 = feld.xs[k + 1];
      for (let e = 0; e < EBENEN_Y.length - 1; e++) {
        const y0 = EBENEN_Y[e], y1 = EBENEN_Y[e + 1];
        const auf = (bi + k + e) % 2 === 0;
        const start = auf ? a0 : a1;
        const ende = auf ? a1 : a0;
        let p, q;
        if (feld.achse === 'x') {
          p = [start, y0, feld.fest];
          q = [ende, y1, feld.fest];
        } else {
          p = [feld.fest, y0, start];
          q = [feld.fest, y1, ende];
        }
        addBeam(group, stahl, p, q, 0.1, 'Hochgeruest_Strebe');
      }
    }
  }

  // --- Geländer (1,1 m) mit Aufzug- und Leiterlücke --------------------------
  addRailing(group, stahl, -DECK_BREITE / 2, -RAIL_Z, DECK_BREITE / 2, -RAIL_Z, 'Hochgeruest_Gelaender_Nord');
  addRailing(group, stahl, -RAIL_X, -DECK_TIEFE / 2, -RAIL_X, DECK_TIEFE / 2, 'Hochgeruest_Gelaender_West');
  addRailing(group, stahl, RAIL_X, -DECK_TIEFE / 2, RAIL_X, DECK_TIEFE / 2, 'Hochgeruest_Gelaender_Ost');
  const segs = suedSegmente(mx);
  for (let i = 0; i < segs.length; i++) {
    addRailing(group, stahl, segs[i][0], RAIL_Z, segs[i][1], RAIL_Z, 'Hochgeruest_Gelaender_Sued_' + (i + 1));
  }

  // --- Aufzugsschacht an der Südseite (2,6 × 2,6, Mitte lokal z = 6,3) -------
  for (const s of [-1, 1]) {
    addBox(group, dunkelstahl, 0.1, 13.2, 0.14, s * SCHACHT_GUIDE_X, 6.6, SCHACHT_LZ, 'Aufzugsschacht_Schiene');
    addBox(group, dunkelstahl, 0.34, 0.16, 0.6, s * SCHACHT_GUIDE_X, 0.08, SCHACHT_LZ, 'Aufzugsschacht_Fuss');
  }
  addBox(group, dunkelstahl, 2.9, 0.16, 0.16, 0, 13.08, SCHACHT_LZ, 'Aufzugsschacht_Traverse');
  addBox(group, stahl, 1.15, 0.5, 0.55, 0, 13.4, SCHACHT_LZ, 'Aufzugsschacht_Antrieb');
  addBox(group, lampe, 0.5, 0.14, 0.04, 0, 13.4, SCHACHT_LZ + 0.3, 'Aufzugsschacht_Lampe');
  for (const s of [-1, 1]) {
    const rad = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.26, 0.1, 16), dunkelstahl);
    rad.rotation.x = Math.PI / 2;
    rad.position.set(s * 0.36, 13.12, SCHACHT_LZ + 0.12);
    rad.name = 'Aufzugsschacht_Rolle';
    rad.castShadow = true;
    group.add(rad);
  }

  // --- Vermessungsmast auf der Nordkante (höchste Landmarke 15,4 m) ----------
  const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.085, 3.2, 8), markierung);
  mast.position.set(0, DECK_TOP + 1.6, -4.5);
  mast.name = 'Hochgeruest_Vermessungsmast';
  mast.castShadow = true;
  mast.receiveShadow = true;
  group.add(mast);
  addBox(group, stahl, 1.5, 0.07, 0.07, 0, DECK_TOP + 2.55, -4.5, 'Hochgeruest_Mast_Querbalken');
  const kugel = new THREE.Mesh(new THREE.SphereGeometry(0.17, 14, 10), lampe);
  kugel.position.set(0, DECK_TOP + 3.24, -4.5);
  kugel.name = 'Hochgeruest_Mast_Kugel';
  group.add(kugel);

  // --- Aufstiegsmarkierung an der Leiter (weiße Tafel an der Südseite) -------
  addBox(group, markierung, 0.9, 0.32, 0.05, mx * LEITER_LX, DECK_TOP - 0.6, DECK_TIEFE / 2 + 0.06, 'Hochgeruest_Leiter_Tafel');

  return group;
}
window.MERIDIAN_ASSETS.hochgeruest = createMeridianHochgeruest;
})();

// ---- leiter.js (createMeridianLeiter) ----
(function () {
'use strict';
const THREE = window.THREE;
// Meridian-Leiter (Level 15, zweite Etage): 13 m hohe Holme mit Sprossen
// (InstancedMesh) und Metallhalterungen an der Südseite des Hochgerüsts.
// Der Gruppenursprung liegt auf der Leiterachse auf Bodenniveau (der
// Karten-Builder setzt ihn auf Gerüstmitte + mx · 4,6, z = Gerüstmitte);
// die Leiter liegt in der lokalen Ebene x = 0 bei z = 5,14 vor der Deckkante
// (Deck y = 12 m). Die Kletterdaten (localX/localZ/deckTop/…) stehen in
// userData.climb und werden vom Karten-Builder in das ladders-Feld übernommen.
// game.js prüft die Kletterzone relativ zum Gruppenursprung (|localX| ≤ zoneX).

const DECK_TOP = 12;
const LEITER_LZ = 5.14;
const LEITER_DECK_LZ = 4.1;
const HOLM_HOEHE = 13.0;
const HOLM_ABSTAND = 0.29;
const SPROSSE_UNTEN = 0.35;
const SPROSSE_OBEN = 12.3;
const SPROSSE_ABSTAND = 0.35;

// Senkrechte Holzfaserung (128 × 128) für Holme und Sprossen: langgezogene
// Wert-Rauschstreifen plus feine helle/dunkle Poren. DataTexture nach dem
// Muster Klanggarten_Sandsteinkorn (nahtlos kachelnd, Grau 0,78…1,0).
function createHolzTextur() {
  const size = 128;
  const pixels = new Uint8Array(size * size * 4);

  function hash(ix, iz) {
    const s = Math.sin(ix * 127.1 + iz * 311.7 + 0.53) * 43758.5453;
    return s - Math.floor(s);
  }
  function vnoise(x, z, periodX, periodZ) {
    const xi = Math.floor(x), zi = Math.floor(z);
    const xf = x - xi, zf = z - zi;
    const sx = xf * xf * (3 - 2 * xf), sz = zf * zf * (3 - 2 * zf);
    const x0 = ((xi % periodX) + periodX) % periodX, x1 = (x0 + 1) % periodX;
    const z0 = ((zi % periodZ) + periodZ) % periodZ, z1 = (z0 + 1) % periodZ;
    const a = hash(x0, z0), b = hash(x1, z0), c = hash(x0, z1), d = hash(x1, z1);
    return a + (b - a) * sx + (c - a) * sz + (a - b - c + d) * sx * sz;
  }

  for (let iz = 0; iz < size; iz++) {
    for (let ix = 0; ix < size; ix++) {
      const u = ix / size, v = iz / size;
      // Faserung: feine Frequenz quer (u), grobe längs (v).
      const n = 0.5 * vnoise(u * 16, v * 4, 16, 4) + 0.3 * vnoise(u * 32, v * 8, 32, 8) + 0.2 * vnoise(u * 64, v * 16, 64, 16);
      let val = 0.84 + 0.16 * n;
      const pore = hash(Math.floor(ix / 2) + 5.3, Math.floor(iz / 6) + 11.9);
      if (pore > 0.975) val = Math.min(1, val + 0.07);
      else if (pore < 0.02) val *= 0.9;
      const c = Math.max(0, Math.min(255, Math.round(val * 255)));
      const i = (iz * size + ix) * 4;
      pixels[i] = c;
      pixels[i + 1] = c;
      pixels[i + 2] = c;
      pixels[i + 3] = 255;
    }
  }

  const texture = new THREE.DataTexture(pixels, size, size, THREE.RGBAFormat);
  texture.name = 'Meridian_Leiter_Holzkorn';
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  texture.magFilter = THREE.LinearFilter;
  texture.minFilter = THREE.LinearMipmapLinearFilter;
  texture.generateMipmaps = true;
  texture.needsUpdate = true;
  return texture;
}

function createMeridianLeiter(variant = 'a') {
  const lx = 0;
  const lz = LEITER_LZ;

  const group = new THREE.Group();
  group.name = 'Meridian-Leiter';
  Object.assign(group.userData, {
    variant,
    hoehe: HOLM_HOEHE,
    holmAbstand: HOLM_ABSTAND,
    sprossenAbstand: SPROSSE_ABSTAND,
    climb: {
      type: 'leiter',
      localX: lx,
      localZ: lz,
      deckLocalX: lx,
      deckLocalZ: LEITER_DECK_LZ,
      deckTop: DECK_TOP,
      deckTopY: DECK_TOP,
      zoneX: 0.6,
      zoneZMin: 5.45,
      zoneZMax: 7.5,
    },
  });

  const holz = new THREE.MeshStandardMaterial({
    name: 'Leiter_Holz',
    color: 0xc29a63,
    map: createHolzTextur(),
    roughness: 0.86,
    metalness: 0,
  });
  const metall = new THREE.MeshStandardMaterial({
    name: 'Leiter_Metall',
    color: 0x7d878d,
    roughness: 0.58,
    metalness: 0.4,
  });

  // Zwei Holme (0,09 × 13,0 × 0,11) bei lokal x ± 0,29.
  for (const s of [-1, 1]) {
    const holm = new THREE.Mesh(new THREE.BoxGeometry(0.09, HOLM_HOEHE, 0.11), holz);
    holm.name = 'Leiter_Holm';
    holm.position.set(lx + s * HOLM_ABSTAND, HOLM_HOEHE / 2, lz);
    holm.castShadow = true;
    holm.receiveShadow = true;
    group.add(holm);
    const holmKappe = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.08, 0.13), metall);
    holmKappe.name = 'Leiter_Holm_Kappe';
    holmKappe.position.set(lx + s * HOLM_ABSTAND, HOLM_HOEHE + 0.02, lz);
    holmKappe.castShadow = true;
    group.add(holmKappe);
  }

  // Sprossen (Rundholz, 0,56 m breit) als ein InstancedMesh.
  const anzahl = Math.floor((SPROSSE_OBEN - SPROSSE_UNTEN) / SPROSSE_ABSTAND + 1e-6) + 1;
  const sprossenGeo = new THREE.CylinderGeometry(0.032, 0.032, 0.56, 8);
  sprossenGeo.rotateZ(Math.PI / 2);
  const sprossen = new THREE.InstancedMesh(sprossenGeo, holz, anzahl);
  sprossen.name = 'Leiter_Sprossen';
  const m4 = new THREE.Matrix4();
  for (let i = 0; i < anzahl; i++) {
    m4.makeTranslation(lx, SPROSSE_UNTEN + i * SPROSSE_ABSTAND, lz);
    sprossen.setMatrixAt(i, m4);
  }
  sprossen.instanceMatrix.needsUpdate = true;
  sprossen.castShadow = true;
  sprossen.receiveShadow = true;
  group.add(sprossen);

  // Metallhalterungen an der Deckkante (z = 5,0) und Fußwinkel am Boden.
  for (const s of [-1, 1]) {
    for (const y of [12.12, 12.86]) {
      const halter = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.07, 0.36), metall);
      halter.name = 'Leiter_Halterung';
      halter.position.set(lx + s * HOLM_ABSTAND, y, 5.06);
      halter.castShadow = true;
      group.add(halter);
    }
    const fuss = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.06, 0.34), metall);
    fuss.name = 'Leiter_Fusswinkel';
    fuss.position.set(lx + s * HOLM_ABSTAND, 0.03, 5.08);
    fuss.castShadow = true;
    fuss.receiveShadow = true;
    group.add(fuss);
  }

  return group;
}
window.MERIDIAN_ASSETS.leiter = createMeridianLeiter;
})();

// ---- aufzug.js (createMeridianAufzug) ----
(function () {
'use strict';
const THREE = window.THREE;
// Meridian-Aufzug (Level 15, zweite Etage): offene Fahrstuhlplattform
// 2,6 × 2,6 m mit 0,25 m dickem Boden (Riffelblech) und seitlichen
// Geländern (1,0 m, lokal x = ±1,24); Nord- und Südseite bleiben für Ein-
// und Ausstieg offen. Der Gruppenursprung liegt mittig auf der begehbaren
// Bodenoberseite (lokal y = 0), der Boden reicht bis y = −0,25. Der Builder
// fährt die Gruppe zwischen y = 0,04 (Boden) und y = 12 (Deck des
// Hochgerüsts) und führt die Solids (Boden + Seitengeländer) mit.

const BREITE = 2.6;
const TIEFE = 2.6;
const BODEN_DICKE = 0.25;
const GELAENDER_HOEHE = 1.0;
const GELAENDER_X = 1.24;

// Riffelblech-Muster (64 × 64): 8 × 8 Felder mit versetzt hochgezogenen
// Rauten (Tränenblech), dazu feines Metallkorn. DataTexture nach dem Muster
// Klanggarten_Sandsteinkorn (nahtlos kachelnd, Grau 0,62…0,95).
function createRiffelTextur() {
  const size = 64;
  const felder = 8;
  const feldGroesse = size / felder;
  const pixels = new Uint8Array(size * size * 4);
  let state = 0x1b873593;

  function random() {
    state ^= state << 13;
    state ^= state >>> 17;
    state ^= state << 5;
    return (state >>> 0) / 4294967296;
  }

  for (let iz = 0; iz < size; iz++) {
    for (let ix = 0; ix < size; ix++) {
      const cx = Math.floor(ix / feldGroesse);
      const cz = Math.floor(iz / feldGroesse);
      const fx = ((ix % feldGroesse) + 0.5) / feldGroesse - 0.5;
      const fz = ((iz % feldGroesse) + 0.5) / feldGroesse - 0.5;
      const diag = ((cx + cz) & 1) === 0
        ? Math.abs(fx + fz)
        : Math.abs(fx - fz);
      // Raute entlang der Diagonale: 1 auf dem Grat, 0 am Rand (diag ≈ 0,5).
      const grat = Math.max(0, 1 - diag / 0.46);
      const korn = random();
      let val = 0.62 + 0.2 * korn + 0.22 * grat * grat;
      if (grat > 0.82) val = Math.min(1, val + 0.06);
      const c = Math.max(0, Math.min(255, Math.round(val * 255)));
      const i = (iz * size + ix) * 4;
      pixels[i] = c;
      pixels[i + 1] = c;
      pixels[i + 2] = c;
      pixels[i + 3] = 255;
    }
  }

  const texture = new THREE.DataTexture(pixels, size, size, THREE.RGBAFormat);
  texture.name = 'Meridian_Aufzug_Riffelblech';
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  texture.repeat.set(3, 3);
  texture.magFilter = THREE.LinearFilter;
  texture.minFilter = THREE.LinearMipmapLinearFilter;
  texture.generateMipmaps = true;
  texture.needsUpdate = true;
  return texture;
}

// Feines Stahlkorn (64 × 64) für Geländer und Pfosten des Aufzugs.
function createStahlTextur() {
  const size = 64;
  const pixels = new Uint8Array(size * size * 4);
  let state = 0x2545f491;

  function random() {
    state ^= state << 13;
    state ^= state >>> 17;
    state ^= state << 5;
    return (state >>> 0) / 4294967296;
  }

  for (let i = 0; i < pixels.length; i += 4) {
    const grain = random();
    const fleck = random() < 0.05 ? -22 : 0;
    const v = Math.max(0, Math.min(255, Math.round(208 + 20 * grain + fleck)));
    pixels[i] = v;
    pixels[i + 1] = v;
    pixels[i + 2] = v;
    pixels[i + 3] = 255;
  }

  const texture = new THREE.DataTexture(pixels, size, size, THREE.RGBAFormat);
  texture.name = 'Meridian_Aufzug_Stahlkorn';
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  texture.magFilter = THREE.LinearFilter;
  texture.minFilter = THREE.LinearMipmapLinearFilter;
  texture.generateMipmaps = true;
  texture.needsUpdate = true;
  return texture;
}

function createMeridianAufzug(variant = 'a') {
  const group = new THREE.Group();
  group.name = 'Meridian-Aufzug';
  Object.assign(group.userData, {
    variant,
    breite: BREITE,
    tiefe: TIEFE,
    bodenDicke: BODEN_DICKE,
    bodenUnten: -BODEN_DICKE,
    gelaenderHoehe: GELAENDER_HOEHE,
    gelaenderX: GELAENDER_X,
    offen: ['nord', 'sued'],
  });

  const riffel = new THREE.MeshStandardMaterial({
    name: 'Aufzug_Riffelblech',
    color: 0xc3ccd0,
    map: createRiffelTextur(),
    roughness: 0.56,
    metalness: 0.42,
  });
  const stahlMap = createStahlTextur();
  const stahl = new THREE.MeshStandardMaterial({
    name: 'Aufzug_Stahl',
    color: 0x96a2a9,
    map: stahlMap,
    roughness: 0.6,
    metalness: 0.38,
  });
  const dunkel = new THREE.MeshStandardMaterial({
    name: 'Aufzug_Dunkelstahl',
    color: 0x4f585e,
    map: stahlMap,
    roughness: 0.74,
    metalness: 0.3,
  });
  const markierung = new THREE.MeshStandardMaterial({
    name: 'Aufzug_Markierung',
    color: 0xf2d35b,
    emissive: 0x6b5310,
    emissiveIntensity: 0.35,
    roughness: 0.6,
  });

  // Boden 2,6 × 0,25 × 2,6, Oberseite lokal y = 0 (Riffelblech).
  const bodenGeo = new THREE.BoxGeometry(BREITE, BODEN_DICKE, TIEFE);
  bodenGeo.translate(0, -BODEN_DICKE / 2, 0);
  const boden = new THREE.Mesh(bodenGeo, [stahl, stahl, riffel, dunkel, stahl, stahl]);
  boden.name = 'Aufzug_Boden';
  boden.castShadow = true;
  boden.receiveShadow = true;
  group.add(boden);

  // Geländer an den beiden Längsseiten (x = ±1,24); Nord/Süd bleiben offen.
  for (const s of [-1, 1]) {
    const x = s * GELAENDER_X;
    const halter = [
      [x, 0.5, -1.22], [x, 0.5, 0], [x, 0.5, 1.22],
    ];
    for (let i = 0; i < halter.length; i++) {
      const pfosten = new THREE.Mesh(new THREE.BoxGeometry(0.06, GELAENDER_HOEHE, 0.06), stahl);
      pfosten.name = 'Aufzug_Gelaender_Pfosten';
      pfosten.position.set(halter[i][0], halter[i][1], halter[i][2]);
      pfosten.castShadow = true;
      pfosten.receiveShadow = true;
      group.add(pfosten);
    }
    const handlauf = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.07, 2.5), markierung);
    handlauf.name = 'Aufzug_Gelaender_Handlauf';
    handlauf.position.set(x, GELAENDER_HOEHE, 0);
    handlauf.castShadow = true;
    group.add(handlauf);
    const mittelholm = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.05, 2.5), stahl);
    mittelholm.name = 'Aufzug_Gelaender_Mittelholm';
    mittelholm.position.set(x, 0.55, 0);
    mittelholm.castShadow = true;
    group.add(mittelholm);
    const sockel = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.1, 2.5), dunkel);
    sockel.name = 'Aufzug_Gelaender_Sockel';
    sockel.position.set(x, 0.05, 0);
    group.add(sockel);
  }

  // Gelbe Trittkanten an Ein- und Ausstieg (Nord/Süd), 0,015 m über dem Boden.
  for (const s of [-1, 1]) {
    const kante = new THREE.Mesh(new THREE.BoxGeometry(2.24, 0.03, 0.08), markierung);
    kante.name = 'Aufzug_Trittkante';
    kante.position.set(0, 0.0, s * 1.22);
    kante.receiveShadow = true;
    group.add(kante);
  }

  return group;
}
window.MERIDIAN_ASSETS.aufzug = createMeridianAufzug;
})();

// ---- vermessungsstange.js (createVermessungsstange) ----
(function () {
'use strict';
const THREE = window.THREE;
// Vermessungsstange (Roden) – Set-Dressing für Fernmaß. Rot/weiß gestreifte
// Meßstangen h 2.4, r 0.04, mit Griff und Spize. Variante a: drei Stangen
// in einem Büschel, schräg abgestützt; b: zwei Stangen + Messing-Bussole
// am Boden; c: einzelne Stange auf Stativ-Dorn.
function createVermessungsstange(variant = 'a') {
  const key = String(variant);
  const group = new THREE.Group();
  group.name = 'Vermessungsstange_' + key;

  let seed = 66103;
  for (let i = 0; i < key.length; i++) seed = Math.imul(seed ^ key.charCodeAt(i), 16777619);
  function hash(n) {
    n = Math.imul(n ^ (n >>> 16), 0x7feb352d);
    n = Math.imul(n ^ (n >>> 15), 0x846ca68b);
    return ((n ^ (n >>> 16)) >>> 0) / 4294967296;
  }
  let idx = 0;
  const rnd = () => hash(seed + ++idx);
  const range = (a, b) => a + (b - a) * rnd();

  // Gestreifte Material-Textur: horizontale Bänder rot/weiß, 0.25-m-Raster
  const size = 128;
  const px = new Uint8Array(size * size * 4);
  const red = new THREE.Color(0xb03a2c);
  const white = new THREE.Color(0xe8e2d2);
  for (let y = 0; y < size; y++) {
    const v = 1 - y / size; // Textur v=0 unten
    const band = Math.floor(v * 2.4 / 0.25) % 2 === 0;
    const c = (band ? red : white).clone();
    const wear = hash(57 ^ Math.floor(v * 40));
    if (wear > 0.8) c.lerp(new THREE.Color(0x6e675a), 0.5);
    c.convertLinearToSRGB();
    for (let x = 0; x < size; x++) {
      const i = (y * size + x) * 4;
      px[i] = Math.round(c.r * 255); px[i + 1] = Math.round(c.g * 255);
      px[i + 2] = Math.round(c.b * 255); px[i + 3] = 255;
    }
  }
  const stripeTex = new THREE.DataTexture(px, size, size);
  stripeTex.name = 'Rod_Streifen_' + key;
  stripeTex.colorSpace = THREE.SRGBColorSpace;
  stripeTex.wrapS = stripeTex.wrapT = THREE.RepeatWrapping;
  stripeTex.magFilter = THREE.LinearFilter;
  stripeTex.minFilter = THREE.LinearMipmapLinearFilter;
  stripeTex.generateMipmaps = true;
  stripeTex.needsUpdate = true;
  const rodMat = new THREE.MeshStandardMaterial({ name: 'Rod', map: stripeTex, roughness: 0.8, metalness: 0 });

  const brass = new THREE.MeshStandardMaterial({ name: 'Messing', color: 0xb08a3e, roughness: 0.45, metalness: 0.7 });
  const wood = new THREE.MeshStandardMaterial({ name: 'Griff_Holz', color: 0x6e5638, roughness: 0.9, metalness: 0 });
  const steel = new THREE.MeshStandardMaterial({ name: 'Stahl', color: 0x5a646e, roughness: 0.6, metalness: 0.55 });

  function mesh(name, geo, m) {
    const o = new THREE.Mesh(geo, m);
    o.name = name;
    o.castShadow = true;
    o.receiveShadow = true;
    group.add(o);
    return o;
  }

  const ROD_H = 2.4;
  function rod(x, z, leanX, leanZ) {
    const g = new THREE.Group();
    g.position.set(x, 0, z);
    g.rotation.x = leanX;
    g.rotation.z = leanZ;
    const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.042, ROD_H, 8), rodMat);
    shaft.position.y = ROD_H / 2;
    shaft.castShadow = true; shaft.receiveShadow = true;
    g.add(shaft);
    const tip = new THREE.Mesh(new THREE.ConeGeometry(0.042, 0.12, 8), steel);
    tip.rotation.x = Math.PI;
    tip.position.y = 0.06;
    g.add(tip);
    const cap = new THREE.Mesh(new THREE.ConeGeometry(0.04, 0.1, 8), brass);
    cap.position.y = ROD_H + 0.05;
    g.add(cap);
    const handle = new THREE.Mesh(new THREE.TorusGeometry(0.06, 0.015, 5, 10), brass);
    handle.position.y = ROD_H * 0.55;
    g.add(handle);
    group.add(g);
    return g;
  }

  if (key === 'a') {
    // Drei Stangen, leicht gefächert
    rod(-0.22, 0.1, 0.12, 0.05);
    rod(0.02, -0.18, -0.06, -0.1);
    rod(0.24, 0.14, 0.09, 0.14);
    // Abstützung: quergelegtes Brett
    const plank = mesh('Abstützbrett', new THREE.BoxGeometry(1.0, 0.06, 0.18), wood);
    plank.position.set(0, 0.12, 0.3);
    plank.rotation.y = 0.3;
    plank.rotation.z = 0.06;
  } else if (key === 'b') {
    rod(-0.3, 0, 0.08, -0.04);
    rod(0.35, 0.15, -0.05, 0.1);
    // Bussole auf einem Kistchen
    const box = mesh('Kistchen', new THREE.BoxGeometry(0.5, 0.4, 0.5), wood);
    box.position.set(0.05, 0.2, -0.45);
    const compass = mesh('Bussole', new THREE.CylinderGeometry(0.14, 0.14, 0.07, 14), brass);
    compass.position.set(0.05, 0.44, -0.45);
    const face = mesh('Bussolenblatt', new THREE.CylinderGeometry(0.11, 0.11, 0.02, 14),
      new THREE.MeshStandardMaterial({ name: 'Bussolenblatt', color: 0xe8e2d2, roughness: 0.6 }));
    face.position.set(0.05, 0.485, -0.45);
    const needle = mesh('Bussolennadel', new THREE.BoxGeometry(0.16, 0.01, 0.02),
      new THREE.MeshStandardMaterial({ name: 'Nadel', color: 0xb03a2c, roughness: 0.5 }));
    needle.position.set(0.05, 0.5, -0.45);
    needle.rotation.y = 0.6;
  } else {
    // Einzelne Stange auf Dorn, senkrecht
    rod(0, 0, 0, 0);
    const spike = mesh('Dorn', new THREE.CylinderGeometry(0.02, 0.005, 0.4, 6), steel);
    spike.position.set(0, -0.13, 0);
    // Ankerstein als Auflage
    const stone = mesh('Auflage', new THREE.DodecahedronGeometry(0.22),
      new THREE.MeshStandardMaterial({ name: 'Stein', color: 0x8d8577, roughness: 0.95 }));
    stone.scale.y = 0.5;
    stone.position.set(0.12, 0.05, 0.08);
  }

  group.updateMatrixWorld(true);
  return group;
}
window.MERIDIAN_ASSETS.vermessungsstange = createVermessungsstange;
})();

// ---- theodolit.js (createTheodolit) ----
(function () {
'use strict';
const THREE = window.THREE;
// Theodolit – Set-Dressing für Fernmaß. Messing-Vermessungsinstrument
// auf Holzstativ, Gesamthöhe ~1.5. Variante a: mit Okular und Fernrohr-
// Visier; b: kompakter ohne Visierzapfen; c: mit zusätzlichem Libellen-
// ansatz. Footprint ~0.9.
function createTheodolit(variant = 'a') {
  const key = String(variant);
  const group = new THREE.Group();
  group.name = 'Theodolit_' + key;

  let seed = 74561;
  for (let i = 0; i < key.length; i++) seed = Math.imul(seed ^ key.charCodeAt(i), 16777619);
  function hash(n) {
    n = Math.imul(n ^ (n >>> 16), 0x7feb352d);
    n = Math.imul(n ^ (n >>> 15), 0x846ca68b);
    return ((n ^ (n >>> 16)) >>> 0) / 4294967296;
  }
  let idx = 0;
  const rnd = () => hash(seed + ++idx);
  const range = (a, b) => a + (b - a) * rnd();

  const brass = new THREE.MeshStandardMaterial({ name: 'Instrument_Messing', color: 0xb08a3e, roughness: 0.4, metalness: 0.75 });
  const brassDark = new THREE.MeshStandardMaterial({ name: 'Instrument_Messing_Dunkel', color: 0x8a6a2e, roughness: 0.5, metalness: 0.7 });
  const wood = new THREE.MeshStandardMaterial({ name: 'Stativ_Holz', color: 0x6e5638, roughness: 0.9, metalness: 0 });
  const woodDark = new THREE.MeshStandardMaterial({ name: 'Stativ_Holz_Dunkel', color: 0x54402a, roughness: 0.92, metalness: 0 });
  const glass = new THREE.MeshStandardMaterial({
    name: 'Linse', color: 0x9fc4d4, roughness: 0.15, metalness: 0.2,
    transparent: true, opacity: 0.55,
  });

  function mesh(name, geo, m) {
    const o = new THREE.Mesh(geo, m);
    o.name = name;
    o.castShadow = true;
    o.receiveShadow = true;
    group.add(o);
    return o;
  }

  // Stativ: drei Beine, weit unten verwachsen
  const headY = 1.05;
  for (let i = 0; i < 3; i++) {
    const a = (i / 3) * Math.PI * 2 + 0.4;
    const leg = new THREE.Group();
    leg.position.set(Math.cos(a) * 0.42, 0, Math.sin(a) * 0.42);
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.04, headY + 0.1, 6), i % 2 ? woodDark : wood);
    pole.position.y = (headY + 0.1) / 2 - 0.05;
    pole.rotation.z = -Math.cos(a) * 0.32;
    pole.rotation.x = Math.sin(a) * 0.32;
    pole.castShadow = true; pole.receiveShadow = true;
    leg.add(pole);
    const shoe = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.03, 0.06, 6), brassDark);
    shoe.position.y = -0.08;
    leg.add(shoe);
    group.add(leg);
  }
  // Stativkopf
  mesh('Stativkopf', new THREE.CylinderGeometry(0.14, 0.17, 0.12, 10), woodDark).position.y = headY;
  mesh('Trittschraube', new THREE.CylinderGeometry(0.02, 0.02, 0.12, 6), brass).position.y = headY - 0.12;
  const knobGeo = new THREE.SphereGeometry(0.035, 6, 5);
  for (let i = 0; i < 3; i++) {
    const a = (i / 3) * Math.PI * 2 + 1.2;
    const knob = mesh('Knebel', knobGeo, brassDark);
    knob.position.set(Math.cos(a) * 0.16, headY - 0.02, Math.sin(a) * 0.16);
  }

  // Instrumentenkasten
  const instY = headY + 0.22;
  mesh('Instrumentenkasten', new THREE.BoxGeometry(0.3, 0.22, 0.3), brass).position.y = instY;
  mesh('Plattendeckel', new THREE.CylinderGeometry(0.19, 0.19, 0.03, 12), brassDark).position.y = instY + 0.13;

  // Fernrohr horizontal, justierbar
  const scopeY = instY + 0.12;
  const scope = mesh('Fernrohr', new THREE.CylinderGeometry(0.055, 0.065, 0.5, 10), brass);
  scope.rotation.z = Math.PI / 2;
  scope.position.y = scopeY;
  scope.rotation.y = range(-0.3, 0.3);
  const objective = mesh('Objektiv', new THREE.CylinderGeometry(0.07, 0.055, 0.06, 10), brassDark);
  objective.rotation.z = Math.PI / 2;
  objective.position.set(0.27, scopeY, 0);
  const lens = mesh('Objektivlinse', new THREE.CylinderGeometry(0.05, 0.05, 0.015, 10), glass);
  lens.rotation.z = Math.PI / 2;
  lens.position.set(0.305, scopeY, 0);
  const eyepiece = mesh('Okular', new THREE.CylinderGeometry(0.035, 0.045, 0.1, 8), brassDark);
  eyepiece.rotation.z = Math.PI / 2;
  eyepiece.position.set(-0.29, scopeY, 0);
  // Fernrohrlager
  for (const sx of [-0.12, 0.12]) {
    const std = mesh('Fernrohrlager', new THREE.BoxGeometry(0.04, 0.14, 0.08), brassDark);
    std.position.set(sx, scopeY - 0.08, 0);
  }

  if (key !== 'b') {
    // Visierlatte auf dem Okular
    const vane = mesh('Visierlatte', new THREE.BoxGeometry(0.02, 0.22, 0.05), wood);
    vane.position.set(-0.38, scopeY + 0.1, 0);
    const sight = mesh('Visierkerbe', new THREE.BoxGeometry(0.03, 0.03, 0.02), brassDark);
    sight.position.set(-0.38, scopeY + 0.18, 0);
  }
  if (key === 'c') {
    // Libelle auf dem Kastendeckel
    const level = mesh('Libellenglas', new THREE.CylinderGeometry(0.045, 0.045, 0.05, 10), glass);
    level.position.set(0.1, instY + 0.16, 0.1);
    const levelRing = mesh('Libellenfassung', new THREE.TorusGeometry(0.045, 0.012, 5, 10), brassDark);
    levelRing.rotation.x = Math.PI / 2;
    levelRing.position.set(0.1, instY + 0.145, 0.1);
    // Zusätzlicher Knebel an der Seite
    const knob = mesh('Feinjustierung', new THREE.CylinderGeometry(0.03, 0.03, 0.06, 8), brass);
    knob.rotation.z = Math.PI / 2;
    knob.position.set(0.18, instY, 0);
  }

  group.updateMatrixWorld(true);
  return group;
}
window.MERIDIAN_ASSETS.theodolit = createTheodolit;
})();

// ---- windfahne.js (createWindfahne) ----
(function () {
'use strict';
const THREE = window.THREE;
// Windfahne – Set-Dressing für Fernmaß. Mast 8 m mit Richtungs-Windfahne.
// Variante a: azurith-blauer Doppel-Pfeil (Wetterhahn); b: zenit-goldener
// Schild mit Stern; c: Banner-Fahne im Wind (statisch geformt).
function createWindfahne(variant = 'a') {
  const key = String(variant);
  const group = new THREE.Group();
  group.name = 'Windfahne_' + key;

  let seed = 28499;
  for (let i = 0; i < key.length; i++) seed = Math.imul(seed ^ key.charCodeAt(i), 16777619);
  function hash(n) {
    n = Math.imul(n ^ (n >>> 16), 0x7feb352d);
    n = Math.imul(n ^ (n >>> 15), 0x846ca68b);
    return ((n ^ (n >>> 16)) >>> 0) / 4294967296;
  }
  let idx = 0;
  const rnd = () => hash(seed + ++idx);
  const range = (a, b) => a + (b - a) * rnd();

  const MAST_H = 8.0;

  const steel = new THREE.MeshStandardMaterial({ name: 'Mast_Stahl', color: 0x6a737c, roughness: 0.55, metalness: 0.6 });
  const brass = new THREE.MeshStandardMaterial({ name: 'Windfahne_Messing', color: 0xb08a3e, roughness: 0.4, metalness: 0.75 });
  const azurith = new THREE.MeshStandardMaterial({ name: 'Azurith', color: 0x2e5f9e, roughness: 0.5, metalness: 0.35 });
  const zenithGold = new THREE.MeshStandardMaterial({ name: 'Zenit_Gold', color: 0xd4af5a, roughness: 0.35, metalness: 0.8 });
  const bannerMat = new THREE.MeshStandardMaterial({
    name: 'Banner_Zenit', color: 0xe6f2ff, roughness: 0.85, metalness: 0,
    side: THREE.DoubleSide,
  });
  const bannerStripe = new THREE.MeshStandardMaterial({
    name: 'Banner_Streifen', color: 0x3562ff, roughness: 0.85, metalness: 0,
    side: THREE.DoubleSide,
  });

  function mesh(name, geo, m) {
    const o = new THREE.Mesh(geo, m);
    o.name = name;
    o.castShadow = true;
    o.receiveShadow = true;
    group.add(o);
    return o;
  }

  // Mast mit Spitze und Querarm
  mesh('Fundament', new THREE.CylinderGeometry(0.3, 0.4, 0.3, 8), steel).position.y = 0.15;
  const mast = mesh('Mast', new THREE.CylinderGeometry(0.06, 0.1, MAST_H, 8), steel);
  mast.position.y = MAST_H / 2 + 0.2;
  mesh('Mastspize', new THREE.ConeGeometry(0.08, 0.35, 8), brass).position.y = MAST_H + 0.35;
  const armY = MAST_H - 0.6;
  const arm = mesh('Querarm', new THREE.CylinderGeometry(0.03, 0.03, 1.4, 6), steel);
  arm.rotation.z = Math.PI / 2;
  arm.position.y = armY;

  if (key === 'a') {
    // Wetterhahn: Doppel-Pfeil in Azurith, frei drehbar an einem Stift
    mesh('Drehstift', new THREE.CylinderGeometry(0.02, 0.02, 0.5, 6), brass).position.y = MAST_H + 0.6;
    const cock = new THREE.Group();
    cock.position.y = MAST_H + 0.75;
    cock.rotation.y = range(-0.5, 0.5);
    const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 1.1, 6), azurith);
    shaft.rotation.z = Math.PI / 2;
    cock.add(shaft);
    const headPfeil = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.3, 4), azurith);
    headPfeil.rotation.z = -Math.PI / 2;
    headPfeil.position.x = 0.68;
    headPfeil.castShadow = true;
    cock.add(headPfeil);
    const tail = new THREE.Mesh(new THREE.ConeGeometry(0.14, 0.26, 3), azurith);
    tail.rotation.z = Math.PI / 2;
    tail.scale.z = 0.25;
    tail.position.x = -0.6;
    tail.castShadow = true;
    cock.add(tail);
    const ball = new THREE.Mesh(new THREE.SphereGeometry(0.07, 8, 6), brass);
    cock.add(ball);
    group.add(cock);
  } else if (key === 'b') {
    // Schild mit Stern am Querarm
    const shield = new THREE.Group();
    shield.position.set(0.7, armY - 0.55, 0);
    const plate = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.42, 0.05, 6), zenithGold);
    plate.rotation.x = Math.PI / 2;
    plate.castShadow = true;
    shield.add(plate);
    // Stern: fünf zugespitzte Kiele
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * Math.PI * 2 - Math.PI / 2;
      const point = new THREE.Mesh(new THREE.ConeGeometry(0.09, 0.3, 4), brass);
      point.position.set(Math.cos(a) * 0.2, Math.sin(a) * 0.2, 0.04);
      point.rotation.z = a - Math.PI / 2;
      shield.add(point);
    }
    const hub = new THREE.Mesh(new THREE.SphereGeometry(0.08, 8, 6), brass);
    hub.position.z = 0.05;
    shield.add(hub);
    group.add(shield);
    // Haken
    const hook = new THREE.Mesh(new THREE.TorusGeometry(0.08, 0.02, 5, 8, Math.PI), brass);
    hook.position.set(0.7, armY - 0.08, 0);
    hook.rotation.x = Math.PI / 2;
    group.add(hook);
  } else {
    // Banner: wellige Fahne statisch geformt, hängt vom Querarm
    const W = 1.6, H = 2.6;
    const geo = new THREE.PlaneGeometry(W, H, 10, 12);
    const pos = geo.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i), y = pos.getY(i);
      const wave = Math.sin(x * 3.2 + y * 1.5) * 0.12 * (0.4 + Math.abs(x) / (W / 2) * 0.6);
      pos.setZ(i, wave);
    }
    geo.computeVertexNormals();
    const banner = new THREE.Mesh(geo, bannerMat);
    banner.position.set(0, armY - H / 2 - 0.15, 0);
    banner.castShadow = true;
    group.add(banner);
    // Streifenband am unteren Rand
    const stripe = new THREE.Mesh(new THREE.BoxGeometry(W, 0.22, 0.02), bannerStripe);
    stripe.position.set(0, armY - H - 0.05, 0);
    group.add(stripe);
    // Querstange
    const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, W + 0.2, 6), brass);
    bar.rotation.z = Math.PI / 2;
    bar.position.set(0, armY - 0.12, 0);
    group.add(bar);
  }

  group.updateMatrixWorld(true);
  return group;
}
window.MERIDIAN_ASSETS.windfahne = createWindfahne;
})();

// ---- kompassrose.js (createKompassrose) ----
(function () {
'use strict';
const THREE = window.THREE;
// Kompassrose – bodenbündiger Fokuspunkt für Fernmaß. Rosette r 3.5 aus
// zwei Stein-Tönen mit acht Speichen und Messing-Mitte; liegt flach auf
// TERRASSE-/Feldniveau, Kollisionshöhe ~0.06. Variante a: vollständig mit
// Nordmatic; b: nur Radien und Mittelscheibe (schneller); c: mit
// Ringinschrift-Andeutung (dunkler Ring).
function createKompassrose(variant = 'a') {
  const key = String(variant);
  const group = new THREE.Group();
  group.name = 'Kompassrose_' + key;

  const R = 3.5;

  const size = 256;
  function discTexture(name, ringText) {
    const px = new Uint8Array(size * size * 4);
    const stoneA = new THREE.Color(0x9a9484);
    const stoneB = new THREE.Color(0x6f6a5e);
    const dark = new THREE.Color(0x2c3640);
    const brassC = new THREE.Color(0xb08a3e);
    const cx = size / 2, cy = size / 2;
    for (let y = 0; y < size; y++) {
      for (let x = 0; x < size; x++) {
        const dx = (x - cx) / cx, dy = (y - cy) / cy;
        const r = Math.sqrt(dx * dx + dy * dy);
        const a = Math.atan2(dy, dx);
        let c;
        if (r > 0.97) c = dark.clone();
        else if (r > 0.86) c = stoneB.clone().lerp(dark, 0.3);
        else if (ringText && r > 0.7) c = stoneA.clone().lerp(stoneB, (r - 0.7) / 0.16 * 0.5);
        else {
          // Speichen: 8 Radien, abwechselnd hell/dunkel
          const spoke = Math.floor((a + Math.PI) / (Math.PI / 8)) % 2 === 0;
          const base = spoke ? stoneA : stoneB;
          // Strahlen werden zum Rand hin dunkler
          c = base.clone().lerp(dark, Math.min(1, r * 0.55));
        }
        // Messing-Mitte
        if (r < 0.1) c = brassC.clone();
        else if (r < 0.14) c = dark.clone();
        const wear = Math.abs(Math.sin(a * 3 + r * 9)) * 0.12;
        c.lerp(dark, wear);
        c.convertLinearToSRGB();
        const i = (y * size + x) * 4;
        px[i] = Math.round(c.r * 255); px[i + 1] = Math.round(c.g * 255);
        px[i + 2] = Math.round(c.b * 255); px[i + 3] = 255;
      }
    }
    const tex = new THREE.DataTexture(px, size, size);
    tex.name = name + '_' + key;
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.magFilter = THREE.LinearFilter;
    tex.minFilter = THREE.LinearMipmapLinearFilter;
    tex.generateMipmaps = true;
    tex.needsUpdate = true;
    return tex;
  }

  const faceMat = new THREE.MeshStandardMaterial({
    name: 'Rose_Flaeche', map: discTexture('Rose_Textur', key === 'c'),
    roughness: 0.9, metalness: 0,
  });
  const rimMat = new THREE.MeshStandardMaterial({ name: 'Rose_Rand', color: 0x5c564a, roughness: 0.85 });
  const brass = new THREE.MeshStandardMaterial({ name: 'Rose_Messing', color: 0xb08a3e, roughness: 0.4, metalness: 0.75 });

  function mesh(name, geo, m) {
    const o = new THREE.Mesh(geo, m);
    o.name = name;
    o.receiveShadow = true;
    o.castShadow = false;
    group.add(o);
    return o;
  }

  // Grundplatte: flache Scheibe 0.06 hoch
  const plate = mesh('Rosette', new THREE.CylinderGeometry(R, R, 0.06, 48), rimMat);
  plate.position.y = 0.03;
  // Bemalte Fläche leicht erhöht
  const face = mesh('Rosettenflaeche', new THREE.CylinderGeometry(R * 0.94, R * 0.94, 0.02, 48), faceMat);
  face.position.y = 0.07;

  if (key !== 'b') {
    // Erhabene Speichen als Messing-Kiele (außer Nord-Speiche bei a rot markiert)
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      const len = i % 2 === 0 ? R * 0.8 : R * 0.62;
      const spoke = mesh('Speiche', new THREE.BoxGeometry(0.09, 0.05, len), i === 0 ? brass : rimMat);
      spoke.position.set(Math.sin(a) * len / 2, 0.09, -Math.cos(a) * len / 2);
      spoke.rotation.y = a;
    }
  }

  if (key === 'a') {
    // Nordsterne-Markierung: roter Pfeil nach +Z (Nord im Level-Sinn)
    const north = mesh('Nordzeiger', new THREE.ConeGeometry(0.22, 0.9, 4),
      new THREE.MeshStandardMaterial({ name: 'Nord_Rot', color: 0x9e3b2c, roughness: 0.7 }));
    north.rotation.x = Math.PI / 2;
    north.rotation.z = Math.PI / 4;
    north.position.set(0, 0.12, R * 0.42);
    north.castShadow = true;
    // Mittelnabe
    const hub = mesh('Nabe', new THREE.SphereGeometry(0.16, 10, 8), brass);
    hub.position.y = 0.12;
    hub.castShadow = true;
  } else {
    const hub = mesh('Nabe', new THREE.CylinderGeometry(0.2, 0.24, 0.1, 12), brass);
    hub.position.y = 0.1;
    hub.castShadow = true;
  }

  if (key === 'c') {
    // Außenring mit Markstein-Andeutung: 16 kleine Blöcke
    for (let i = 0; i < 16; i++) {
      const a = (i / 16) * Math.PI * 2;
      const mark = mesh('Winkelmarke', new THREE.BoxGeometry(0.14, 0.08, 0.3), rimMat);
      mark.position.set(Math.sin(a) * (R - 0.2), 0.1, -Math.cos(a) * (R - 0.2));
      mark.rotation.y = a;
      mark.castShadow = true;
    }
  }

  group.updateMatrixWorld(true);
  return group;
}
window.MERIDIAN_ASSETS.kompassrose = createKompassrose;
})();

// ---- fahnenmast.js (createFahnenmast) ----
(function () {
'use strict';
const THREE = window.THREE;
// Fahnenmast – Set-Dressing für Fernmaß. 6-m-Mast mit teamfarbiger Fahne.
// Variante a: Saphir-Banner (West); b: Safran-Banner (Ost); c: zweischnittige
// Doppelhissetappe mit beiden Teamfarben. Fahne statisch geformt (Welle).
function createFahnenmast(variant = 'a') {
  const key = String(variant);
  const group = new THREE.Group();
  group.name = 'Fahnenmast_' + key;

  let seed = 47331;
  for (let i = 0; i < key.length; i++) seed = Math.imul(seed ^ key.charCodeAt(i), 16777619);
  function hash(n) {
    n = Math.imul(n ^ (n >>> 16), 0x7feb352d);
    n = Math.imul(n ^ (n >>> 15), 0x846ca68b);
    return ((n ^ (n >>> 16)) >>> 0) / 4294967296;
  }

  const MAST_H = 6.0;

  const steel = new THREE.MeshStandardMaterial({ name: 'Mast_Stahl', color: 0x6a737c, roughness: 0.55, metalness: 0.6 });
  const brass = new THREE.MeshStandardMaterial({ name: 'Mast_Messing', color: 0xb08a3e, roughness: 0.4, metalness: 0.75 });
  const sapphire = new THREE.MeshStandardMaterial({
    name: 'Fahne_Saphir', color: 0x3562FF, roughness: 0.85, metalness: 0, side: THREE.DoubleSide,
  });
  const saffron = new THREE.MeshStandardMaterial({
    name: 'Fahne_Safran', color: 0xFFBD38, roughness: 0.85, metalness: 0, side: THREE.DoubleSide,
  });
  const ivory = new THREE.MeshStandardMaterial({
    name: 'Fahne_Ivory', color: 0xe8e2d2, roughness: 0.9, metalness: 0, side: THREE.DoubleSide,
  });

  function mesh(name, geo, m) {
    const o = new THREE.Mesh(geo, m);
    o.name = name;
    o.castShadow = true;
    o.receiveShadow = true;
    group.add(o);
    return o;
  }

  mesh('Fundament', new THREE.CylinderGeometry(0.35, 0.45, 0.35, 8), steel).position.y = 0.175;
  const mast = mesh('Mast', new THREE.CylinderGeometry(0.055, 0.09, MAST_H, 8), steel);
  mast.position.y = MAST_H / 2 + 0.3;
  mesh('Schlusskappe', new THREE.SphereGeometry(0.1, 8, 6), brass).position.y = MAST_H + 0.35;
  // Wanten zu drei Bodenankern
  for (let i = 0; i < 3; i++) {
    const a = (i / 3) * Math.PI * 2 + 0.5;
    const anchor = mesh('Verankerung', new THREE.CylinderGeometry(0.05, 0.05, 0.4, 6), brass);
    anchor.position.set(Math.cos(a) * 1.1, 0.2, Math.sin(a) * 1.1);
    const stay = mesh('Wante', new THREE.CylinderGeometry(0.012, 0.012, 2.2, 4), steel);
    stay.position.set(Math.cos(a) * 0.55, MAST_H * 0.45, Math.sin(a) * 0.55);
    stay.rotation.z = Math.cos(a) * 0.42;
    stay.rotation.x = -Math.sin(a) * 0.42;
  }

  function flag(w, h, m, phase) {
    const geo = new THREE.PlaneGeometry(w, h, 12, 8);
    const pos = geo.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i), y = pos.getY(i);
      const t = (x + w / 2) / w; // 0 am Mast, 1 an der Spitze
      const wave = Math.sin(t * 6 + phase) * 0.14 * (0.25 + t);
      pos.setZ(i, wave);
      // leichte Einrollung an der freien Seite
      pos.setY(i, y - t * t * 0.1);
    }
    geo.computeVertexNormals();
    const f = new THREE.Mesh(geo, m);
    f.position.set(w / 2 + 0.06, MAST_H - 0.35 - h / 2, 0);
    f.castShadow = true;
    f.receiveShadow = false;
    group.add(f);
    return f;
  }

  if (key === 'a') {
    flag(2.0, 1.2, sapphire, 0.8);
  } else if (key === 'b') {
    flag(2.0, 1.2, saffron, 2.1);
  } else {
    // Doppelbanner: saphir vorn, safran seitlich versetzt
    flag(1.8, 1.05, sapphire, 0.5);
    const f2 = flag(1.8, 1.05, saffron, 2.6);
    f2.position.y -= 1.25;
    const divider = mesh('Trennbord', new THREE.BoxGeometry(1.9, 0.08, 0.03), ivory);
    divider.position.set(1.0, MAST_H - 1.75, 0);
  }

  group.updateMatrixWorld(true);
  return group;
}
window.MERIDIAN_ASSETS.fahnenmast = createFahnenmast;
})();

// ---- steincairn.js (createSteincairn) ----
(function () {
'use strict';
const THREE = window.THREE;
// Steincairn – Set-Dressing und niedrige Deckung für Fernmaß. Geschichteter
// Cairn H ~0.9, Footprint ~0.7. Variante a: fünf Steine, stabil;
// b: sechs Steine, höherer Stapel mit Deckplatte; c: drei Steine plus
// liegendem Stein (niedrige Deckung).
function createSteincairn(variant = 'a') {
  const key = String(variant);
  const group = new THREE.Group();
  group.name = 'Steincairn_' + key;

  let seed = 19831;
  for (let i = 0; i < key.length; i++) seed = Math.imul(seed ^ key.charCodeAt(i), 16777619);
  function hash(n) {
    n = Math.imul(n ^ (n >>> 16), 0x7feb352d);
    n = Math.imul(n ^ (n >>> 15), 0x846ca68b);
    return ((n ^ (n >>> 16)) >>> 0) / 4294967296;
  }
  let idx = 0;
  const rnd = () => hash(seed + ++idx);
  const range = (a, b) => a + (b - a) * rnd();

  const stoneMats = [
    new THREE.MeshStandardMaterial({ name: 'Cairn_Stein_A', color: 0x8d8577, roughness: 0.95 }),
    new THREE.MeshStandardMaterial({ name: 'Cairn_Stein_B', color: 0x6f6a5e, roughness: 0.96 }),
    new THREE.MeshStandardMaterial({ name: 'Cairn_Stein_C', color: 0xa7a190, roughness: 0.93 }),
  ];

  function mesh(name, geo, m) {
    const o = new THREE.Mesh(geo, m);
    o.name = name;
    o.castShadow = true;
    o.receiveShadow = true;
    group.add(o);
    return o;
  }

  // Steine: leicht verformte Dodekaeder/Oktaeder, flach gedrückt
  function stone(x, y, z, r, sy, mi) {
    const geo = rnd() > 0.5
      ? new THREE.DodecahedronGeometry(r, 0)
      : new THREE.IcosahedronGeometry(r, 0);
    const s = mesh('Cairnstein', geo, stoneMats[mi % 3]);
    s.position.set(x, y, z);
    s.scale.set(1, sy, 1);
    s.rotation.set(range(0, Math.PI), range(0, Math.PI), range(0, Math.PI));
    return s;
  }

  function cairn(count, baseR) {
    let y = 0;
    const heights = [];
    for (let i = 0; i < count; i++) {
      const r = baseR * (1 - i / (count + 1.5)) * range(0.85, 1.1);
      const sy = range(0.55, 0.75);
      const h = r * sy * 1.6;
      y += h * 0.62;
      stone(range(-0.04, 0.04), y, range(-0.04, 0.04), r, sy, i);
      heights.push({ y, h, r });
    }
    return heights;
  }

  if (key === 'a') {
    cairn(5, 0.34);
  } else if (key === 'b') {
    cairn(6, 0.36);
    // Deckplatte
    const cap = mesh('Deckplatte', new THREE.BoxGeometry(0.5, 0.09, 0.42), stoneMats[2]);
    cap.position.y = 1.02;
    cap.rotation.y = 0.4;
    cap.rotation.z = 0.05;
  } else {
    // Niedrige Deckung: drei Steine + einer dahinter liegend
    cairn(3, 0.4);
    const lie = stone(0.55, 0.18, 0.25, 0.3, 0.55, 1);
    lie.rotation.z = Math.PI / 2 - 0.1;
    lie.position.y = 0.18;
  }

  group.updateMatrixWorld(true);
  return group;
}
window.MERIDIAN_ASSETS.steincairn = createSteincairn;
})();

// ---- armillarsphaere.js (createArmillarsphaere) ----
(function () {
'use strict';
const THREE = window.THREE;
// Armillarsphäre – Hero-Landmarke für Fernmaß. Sockel 1.2×0.9 (H 0.9)
// mit drei Messing-Ringen (r 0.8) um eine Zentral-Kugel; Gesamthöhe
// ~2.5. Variante a: Ringpalette azurith/messing, Vollsockel;
// b: nur zwei Ringe + Equatorialring dicker, Sockel mit Blendrahmen;
// c: kleinere Version (Ringe r 0.6) für Seitenecken.
function createArmillarsphaere(variant = 'a') {
  const key = String(variant);
  const group = new THREE.Group();
  group.name = 'Armillarsphaere_' + key;

  const small = key === 'c';
  const R = small ? 0.6 : 0.8;
  const SOCKEL_H = small ? 0.7 : 0.9;

  const brass = new THREE.MeshStandardMaterial({ name: 'Armilla_Messing', color: 0xb08a3e, roughness: 0.35, metalness: 0.8 });
  const brassDark = new THREE.MeshStandardMaterial({ name: 'Armilla_Messing_Dunkel', color: 0x8a6a2e, roughness: 0.45, metalness: 0.75 });
  const azurith = new THREE.MeshStandardMaterial({ name: 'Armilla_Azurith', color: 0x2e5f9e, roughness: 0.45, metalness: 0.4 });
  const stone = new THREE.MeshStandardMaterial({ name: 'Sockel_Stein', color: 0x8d8577, roughness: 0.9 });
  const stoneDark = new THREE.MeshStandardMaterial({ name: 'Sockel_Stein_Dunkel', color: 0x6f6a5e, roughness: 0.92 });
  const orbMat = new THREE.MeshStandardMaterial({
    name: 'Zentral_Kugel', color: 0x9fc4d4, roughness: 0.2, metalness: 0.3,
    emissive: 0x2a4a5a, emissiveIntensity: 0.5,
  });

  function mesh(name, geo, m) {
    const o = new THREE.Mesh(geo, m);
    o.name = name;
    o.castShadow = true;
    o.receiveShadow = true;
    group.add(o);
    return o;
  }

  // Sockel: gestuft, quadratisch
  mesh('Sockelstufe', new THREE.BoxGeometry(1.2, 0.25, 1.2 * (small ? 0.85 : 1)), stoneDark).position.y = 0.125;
  mesh('Sockelkoerper', new THREE.BoxGeometry(0.95, SOCKEL_H - 0.4, 0.95 * (small ? 0.85 : 1)), stone).position.y = 0.25 + (SOCKEL_H - 0.4) / 2;
  mesh('Sockelplatte', new THREE.BoxGeometry(1.1, 0.15, 1.1 * (small ? 0.85 : 1)), stoneDark).position.y = SOCKEL_H - 0.075;

  if (key === 'b') {
    // Blendrahmen an der Sockel Vorderseite
    const frame = mesh('Blendrahmen', new THREE.BoxGeometry(0.6, 0.4, 0.05), brassDark);
    frame.position.set(0, SOCKEL_H * 0.5, 0.5 * (small ? 0.85 : 1) * 0.5 + 0.01);
    const grille = mesh('Gitter', new THREE.BoxGeometry(0.5, 0.3, 0.02), stoneDark);
    grille.position.copy(frame.position);
    grille.position.z += 0.02;
  }

  // Ring-Drehklotz auf der Sockelplatte
  const hubY = SOCKEL_H + 0.08;
  mesh('Lagerbock', new THREE.CylinderGeometry(0.12, 0.18, 0.18, 10), brassDark).position.y = hubY;

  const centerY = hubY + 0.1 + R;
  const ringGeo = new THREE.TorusGeometry(R, 0.035, 8, 40);

  // Ring 1: Meridian (vertikal, NO-SO)
  const r1 = mesh('Ring_Meridian', ringGeo, brass);
  r1.position.y = centerY;
  r1.rotation.y = Math.PI / 5;

  // Ring 2: Equator (waagerecht)
  const r2 = mesh('Ring_Equator', new THREE.TorusGeometry(R * 1.02, key === 'b' ? 0.05 : 0.035, 8, 40), brassDark);
  r2.position.y = centerY;
  r2.rotation.x = Math.PI / 2;
  r2.rotation.y = 0.2;

  // Ring 3: Kollektur (schräg) – bei c nur einer 
  const r3 = mesh('Ring_Kollektur', ringGeo, azurith);
  r3.position.y = centerY;
  r3.rotation.x = Math.PI / 3;
  r3.rotation.z = 0.5;

  if (!small) {
    // Ring 4: kleiner horizontaler Innenring
    const r4 = mesh('Ring_Innen', new THREE.TorusGeometry(R * 0.62, 0.025, 6, 30), brass);
    r4.position.y = centerY;
    r4.rotation.x = Math.PI / 2 + 0.35;
  }

  // Zentral-Kugel + Achse
  const orb = mesh('Zentral_Kugel', new THREE.SphereGeometry(R * 0.3, 14, 10), orbMat);
  orb.position.y = centerY;
  const axis = mesh('Polachse', new THREE.CylinderGeometry(0.02, 0.02, R * 2.25, 6), brassDark);
  axis.position.y = centerY;
  axis.rotation.z = 0.41; // ≈ 23.5° Neigung
  for (const s of [1, -1]) {
    const cap = mesh('Polkappe', new THREE.SphereGeometry(0.045, 8, 6), brass);
    cap.position.set(s * Math.sin(0.41) * R * 1.12, centerY + s * Math.cos(0.41) * R * 1.12, 0);
  }

  // Graduierring-Andeutung: kleine Kugeln am Equator
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    const dot = mesh('Gradskala', new THREE.SphereGeometry(0.02, 5, 4), brass);
    dot.position.set(Math.cos(a) * R * 1.02, centerY, Math.sin(a) * R * 1.02);
    dot.castShadow = false;
  }

  group.updateMatrixWorld(true);
  return group;
}
window.MERIDIAN_ASSETS.armillarsphaere = createArmillarsphaere;
})();

// ---- markenstein.js (createMarkenstein) ----
(function () {
'use strict';
const THREE = window.THREE;
// Markenstein – Set-Dressing für Fernmaß. Schiefer Wegstein H ~1.2 mit
// gelbem Band und Meilenschrift-Andeutung. Variante a: klassische
// abgeschrägte Stele; b: rundere Stele mit Kopfstein; c: niedriger
// Findling mit Messing-Bolzen.
function createMarkenstein(variant = 'a') {
  const key = String(variant);
  const group = new THREE.Group();
  group.name = 'Markenstein_' + key;

  let seed = 60977;
  for (let i = 0; i < key.length; i++) seed = Math.imul(seed ^ key.charCodeAt(i), 16777619);
  function hash(n) {
    n = Math.imul(n ^ (n >>> 16), 0x7feb352d);
    n = Math.imul(n ^ (n >>> 15), 0x846ca68b);
    return ((n ^ (n >>> 16)) >>> 0) / 4294967296;
  }
  let idx = 0;
  const rnd = () => hash(seed + ++idx);
  const range = (a, b) => a + (b - a) * rnd();

  const slate = new THREE.MeshStandardMaterial({ name: 'Marken_Schiefer', color: 0x55606b, roughness: 0.85, metalness: 0.05 });
  const slateDark = new THREE.MeshStandardMaterial({ name: 'Marken_Schiefer_Dunkel', color: 0x3e474f, roughness: 0.9 });
  const bandMat = new THREE.MeshStandardMaterial({ name: 'Marken_Band', color: 0xd4af37, roughness: 0.6, metalness: 0.3 });
  const chalk = new THREE.MeshStandardMaterial({ name: 'Marken_Kreide', color: 0xe8e2d2, roughness: 0.95 });
  const brass = new THREE.MeshStandardMaterial({ name: 'Marken_Messing', color: 0xb08a3e, roughness: 0.4, metalness: 0.75 });

  function mesh(name, geo, m) {
    const o = new THREE.Mesh(geo, m);
    o.name = name;
    o.castShadow = true;
    o.receiveShadow = true;
    group.add(o);
    return o;
  }

  if (key === 'a') {
    // Abgeschrägte Stele: keilförmiger Querschnitt durch skaliertes Box-Geo
    const H = 1.2;
    const st = mesh('Wegstein', new THREE.CylinderGeometry(0.16, 0.24, H, 4), slate);
    st.position.y = H / 2;
    st.rotation.y = Math.PI / 4;
    st.scale.z = 0.62;
    // Gelbes Band
    const band = mesh('Band', new THREE.BoxGeometry(0.3, 0.09, 0.3), bandMat);
    band.position.y = H * 0.62;
    band.scale.z = 0.62;
    band.rotation.y = Math.PI / 4;
    // Schrift-Andeutung: drei weiße Striche
    for (let i = 0; i < 3; i++) {
      const mark = mesh('Inschrift', new THREE.BoxGeometry(0.14 - i * 0.03, 0.025, 0.02), chalk);
      mark.position.set(0, H * 0.3 + i * 0.09, 0.15);
      mark.scale.z = 1;
    }
    mesh('Sockelplatte', new THREE.BoxGeometry(0.5, 0.12, 0.5), slateDark).position.y = 0.06;
  } else if (key === 'b') {
    // Runde Stele mit Kopfstein
    const H = 1.0;
    const shaft = mesh('Wegstein', new THREE.CylinderGeometry(0.15, 0.2, H, 8), slate);
    shaft.position.y = H / 2 + 0.1;
    const head = mesh('Kopfstein', new THREE.SphereGeometry(0.19, 10, 8), slateDark);
    head.position.y = H + 0.12;
    head.scale.y = 0.8;
    const band = mesh('Band', new THREE.TorusGeometry(0.17, 0.025, 5, 14), bandMat);
    band.rotation.x = Math.PI / 2;
    band.position.y = H * 0.55 + 0.1;
    const mark = mesh('Inschrift', new THREE.BoxGeometry(0.1, 0.16, 0.02), chalk);
    mark.position.set(0, H * 0.35, 0.16);
    mesh('Sockel', new THREE.BoxGeometry(0.44, 0.2, 0.44), slateDark).position.y = 0.1;
  } else {
    // Flaches Fundament mit Messing-Bolzen
    const H = 0.55;
    const rock = mesh('Findling', new THREE.DodecahedronGeometry(0.42, 0), slate);
    rock.position.y = H * 0.45;
    rock.scale.set(1, 0.62, 0.85);
    rock.rotation.y = range(0, Math.PI);
    const bolt = mesh('Messingbolzen', new THREE.CylinderGeometry(0.035, 0.045, 0.22, 8), brass);
    bolt.position.y = H * 0.75 + 0.05;
    const cap = mesh('Bolzenkopf', new THREE.SphereGeometry(0.055, 8, 6), brass);
    cap.position.y = H * 0.75 + 0.18;
    const band = mesh('Band', new THREE.TorusGeometry(0.2, 0.02, 5, 12), bandMat);
    band.rotation.x = Math.PI / 2;
    band.position.y = H * 0.45;
    band.scale.set(1, 1, 0.85);
    const mark = mesh('Inschrift', new THREE.BoxGeometry(0.12, 0.03, 0.02), chalk);
    mark.position.set(0, H * 0.45, 0.36);
  }

  group.updateMatrixWorld(true);
  return group;
}
window.MERIDIAN_ASSETS.markenstein = createMarkenstein;
})();

window.MERIDIAN_READY = true;
try { window.dispatchEvent(new Event('meridian-assets-ready')); } catch (_) {}
})(window);
