// AUTO-GENERIERT von Umgebung/assets/build-assets.mjs – nicht von Hand ändern.
// Klassisches Skript (kein ES-Modul): läuft unter http:// und file:///.
// Quelle: Models/js/siegelbank/*.js (dort bleibt die Modul-Fassung bestehen).
(function (window) {
'use strict';
if (!window.THREE) { console.error('[Assets] THREE fehlt – three.min.js muss vorher geladen sein.'); return; }
window.SIEGELBANK_ASSETS = {};
// ---- fundament.js (createSiegbankFundament) ----
(function () {
'use strict';
const THREE = window.THREE;
const WEST = -96;
const EAST = 96;
const NORTH = -72;
const SOUTH = 72;
const TOP = 0;
const BOTTOM = -1;

const ROUTE_CENTERS = [-60, 0, 60];
const ROUTE_HALF_WIDTH = 1.3;
const INLAY_WIDTH = 0.06;
const TERRAZZO_REPEAT = 2.4;

const PALETTES = {
  a: { edge: 0x4b4640, field: 0xc3b8a5, route: 0x82796a, inlay: 0x9d8150 },
  b: { edge: 0x3d4140, field: 0xb7b9ad, route: 0x747d75, inlay: 0x91805a },
};

function createTerrazzoTexture() {
  const size = 128;
  const pixels = new Uint8Array(size * size * 4);
  let seed = 0x14a7c3e9;

  function random() {
    seed = (Math.imul(1664525, seed) + 1013904223) >>> 0;
    return seed / 0x100000000;
  }

  function paint(x, y, tone) {
    const offset = (((y + size) % size) * size + ((x + size) % size)) * 4;
    pixels[offset] = tone;
    pixels[offset + 1] = tone;
    pixels[offset + 2] = tone;
    pixels[offset + 3] = 255;
  }

  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      paint(x, y, 227 + Math.floor(random() * 9));
    }
  }

  const tones = [129, 155, 179, 200, 246, 255];
  for (let chip = 0; chip < 420; chip++) {
    const x = Math.floor(random() * size);
    const y = Math.floor(random() * size);
    const tone = tones[Math.floor(random() * tones.length)];
    paint(x, y, tone);

    if (random() < 0.52) {
      const dx = random() < 0.5 ? -1 : 1;
      const dy = random() < 0.5 ? -1 : 1;
      paint(x + dx, y, tone);
      if (random() < 0.55) paint(x, y + dy, tone);
      if (random() < 0.25) paint(x + dx, y + dy, tone);
    }
  }

  const texture = new THREE.DataTexture(pixels, size, size);
  texture.name = 'Siegelbank · Terrazzo';
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  texture.magFilter = THREE.LinearFilter;
  texture.minFilter = THREE.LinearMipmapLinearFilter;
  texture.generateMipmaps = true;
  texture.anisotropy = 4;
  texture.needsUpdate = true;
  return texture;
}

function createSiegbankFundament(variant = 'a') {
  const palette = variant === 'b' ? PALETTES.b : PALETTES.a;
  const terrazzo = createTerrazzoTexture();
  const materials = [
    new THREE.MeshStandardMaterial({ color: palette.edge, roughness: 0.94 }),
    new THREE.MeshStandardMaterial({ color: palette.field, map: terrazzo, roughness: 0.79 }),
    new THREE.MeshStandardMaterial({ color: palette.route, map: terrazzo, roughness: 0.79 }),
    new THREE.MeshStandardMaterial({ color: palette.inlay, metalness: 0.58, roughness: 0.56 }),
  ];

  const EDGE = 0;
  const FIELD = 1;
  const ROUTE = 2;
  const INLAY = 3;
  const batches = materials.map(() => []);
  const plainUVs = [[0, 0], [1, 0], [1, 1], [0, 1]];

  function quad(material, corners, normal, uvs = plainUVs) {
    batches[material].push({ corners, normal, uvs });
  }

  function floorBand(left, right, material) {
    const corners = [
      [left, TOP, NORTH],
      [left, TOP, SOUTH],
      [right, TOP, SOUTH],
      [right, TOP, NORTH],
    ];
    const uvs = corners.map(([x, , z]) => [
      (x - WEST) / TERRAZZO_REPEAT,
      (z - NORTH) / TERRAZZO_REPEAT,
    ]);
    quad(material, corners, [0, 1, 0], uvs);
  }

  // Alle Streifen sind Teil derselben ebenen Oberfläche, ohne aufgesetzte Flächen.
  let nextX = WEST;
  for (const center of ROUTE_CENTERS) {
    const left = center - ROUTE_HALF_WIDTH;
    const right = center + ROUTE_HALF_WIDTH;
    floorBand(nextX, left - INLAY_WIDTH, FIELD);
    floorBand(left - INLAY_WIDTH, left, INLAY);
    floorBand(left, right, ROUTE);
    floorBand(right, right + INLAY_WIDTH, INLAY);
    nextX = right + INLAY_WIDTH;
  }
  floorBand(nextX, EAST, FIELD);

  quad(EDGE, [
    [WEST, BOTTOM, NORTH], [EAST, BOTTOM, NORTH],
    [EAST, BOTTOM, SOUTH], [WEST, BOTTOM, SOUTH],
  ], [0, -1, 0]);
  quad(EDGE, [
    [WEST, BOTTOM, NORTH], [WEST, TOP, NORTH],
    [EAST, TOP, NORTH], [EAST, BOTTOM, NORTH],
  ], [0, 0, -1]);
  quad(EDGE, [
    [WEST, BOTTOM, SOUTH], [EAST, BOTTOM, SOUTH],
    [EAST, TOP, SOUTH], [WEST, TOP, SOUTH],
  ], [0, 0, 1]);
  quad(EDGE, [
    [WEST, BOTTOM, NORTH], [WEST, BOTTOM, SOUTH],
    [WEST, TOP, SOUTH], [WEST, TOP, NORTH],
  ], [-1, 0, 0]);
  quad(EDGE, [
    [EAST, BOTTOM, NORTH], [EAST, TOP, NORTH],
    [EAST, TOP, SOUTH], [EAST, BOTTOM, SOUTH],
  ], [1, 0, 0]);

  const geometry = new THREE.BufferGeometry();
  const positions = [];
  const normals = [];
  const texcoords = [];
  const indices = [];

  for (const [materialIndex, faces] of batches.entries()) {
    const start = indices.length;
    for (const { corners, normal, uvs } of faces) {
      const base = positions.length / 3;
      for (let i = 0; i < 4; i++) {
        positions.push(...corners[i]);
        normals.push(...normal);
        texcoords.push(...uvs[i]);
      }
      indices.push(base, base + 1, base + 2, base, base + 2, base + 3);
    }
    geometry.addGroup(start, indices.length - start, materialIndex);
  }

  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geometry.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3));
  geometry.setAttribute('uv', new THREE.Float32BufferAttribute(texcoords, 2));
  geometry.setIndex(indices);
  geometry.computeBoundingBox();
  geometry.computeBoundingSphere();

  const fundament = new THREE.Mesh(geometry, materials);
  fundament.name = 'Siegelbank · Fundament';
  fundament.receiveShadow = true;
  return fundament;
}
window.SIEGELBANK_ASSETS.fundament = createSiegbankFundament;
})();

// ---- randwand.js (createSiegbankRandwand) ----
(function () {
'use strict';
const THREE = window.THREE;
const HALF_WIDTH = 6;
const HALF_DEPTH = 0.5;
const HEIGHT = 12;

/**
 * Randwandsegment, 12 × 1 × 12 m (Breite × Tiefe × Höhe).
 * Der Ursprung liegt mittig an der Unterkante; lokal +Z zeigt zur Spielfläche.
 *
 * a: beide Enden gerade
 * b: Gehrung rechts (+X)
 * c: Gehrung links (−X)
 * d: Gehrung an beiden Enden
 *
 * Für eine 90°-Ecke treffen sich die äußeren Gehrungskanten zweier
 * Segmente am Eckpunkt. Beide Segmente zeigen mit +Z nach innen.
 */
function createSiegbankRandwand(variant = 'a') {
  if (!['a', 'b', 'c', 'd'].includes(variant)) {
    throw new RangeError(`Unbekannte Randwandvariante: ${variant}`);
  }

  const leftMiter = variant === 'c' || variant === 'd';
  const rightMiter = variant === 'b' || variant === 'd';
  const depth = 2 * HALF_DEPTH;
  const footprint = [
    [-HALF_WIDTH, -HALF_DEPTH],
    [HALF_WIDTH, -HALF_DEPTH],
    [HALF_WIDTH - (rightMiter ? depth : 0), HALF_DEPTH],
    [-HALF_WIDTH + (leftMiter ? depth : 0), HALF_DEPTH],
  ];

  const materials = [
    new THREE.MeshStandardMaterial({
      name: 'Schwarzer Steinsockel',
      color: 0x232323,
      roughness: 0.72,
    }),
    new THREE.MeshStandardMaterial({
      name: 'Gebürstetes Messing',
      color: 0xa88343,
      metalness: 0.7,
      roughness: 0.42,
    }),
    new THREE.MeshStandardMaterial({
      name: 'Heller Kalkstein',
      color: 0xbdb4a3,
      roughness: 0.88,
    }),
    new THREE.MeshStandardMaterial({
      name: 'Dunkler Kalkstein',
      color: 0x746d61,
      roughness: 0.85,
    }),
  ];

  // Die Zierbänder wechseln nur das Material. Alle Wandflächen bleiben eben.
  const bands = [
    [0, 0.94, 0],
    [0.94, 1.00, 1],
    [1.00, 10.92, 2],
    [10.92, 11.04, 3],
    [11.04, 11.10, 1],
    [11.10, 11.28, 3],
    [11.28, 11.33, 1],
    [11.33, HEIGHT, 3],
  ];

  const geometry = new THREE.BufferGeometry();
  const positions = [];
  const vertex = (index, y) => {
    const [x, z] = footprint[index];
    return [x, y, z];
  };

  const quad = (a, b, c, d) => {
    positions.push(...a, ...b, ...c, ...a, ...c, ...d);
  };

  for (const [bottom, top, materialIndex] of bands) {
    const start = positions.length / 3;
    for (let i = 0; i < footprint.length; i += 1) {
      const next = (i + 1) % footprint.length;
      quad(vertex(i, bottom), vertex(i, top), vertex(next, top), vertex(next, bottom));
    }
    geometry.addGroup(start, positions.length / 3 - start, materialIndex);
  }

  geometry.addGroup(positions.length / 3, 6, 0);
  quad(vertex(0, 0), vertex(1, 0), vertex(2, 0), vertex(3, 0));

  geometry.addGroup(positions.length / 3, 6, 3);
  quad(vertex(3, HEIGHT), vertex(2, HEIGHT), vertex(1, HEIGHT), vertex(0, HEIGHT));

  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geometry.computeVertexNormals();
  geometry.computeBoundingBox();
  geometry.computeBoundingSphere();

  const wall = new THREE.Mesh(geometry, materials);
  wall.name = `siegbank-randwand-${variant}`;
  wall.castShadow = true;
  wall.receiveShadow = true;

  // Lokale Eckpunkte der massiven Kollisionshülle. Beim Platzieren mit
  // wall.matrixWorld transformieren und beim Physiksystem registrieren.
  wall.userData.collider = {
    type: 'convex',
    vertices: [
      ...footprint.map(([x, z]) => [x, 0, z]),
      ...footprint.map(([x, z]) => [x, HEIGHT, z]),
    ],
  };

  return wall;
}
window.SIEGELBANK_ASSETS.randwand = createSiegbankRandwand;
})();

// ---- spawnfoyer.js (createSiegbankSpawnfoyer) ----
(function () {
'use strict';
const THREE = window.THREE;
// siegbank-spawnfoyer.js — Baustein 03
// Lokal: x = −14…14, z = −5…5, y = 0…5 (Der Builder verdoppelt das Fußmaß
// per scale [2, 1, 2] auf 56 × 20). Blickrichtung: +z.
// Nord: Variante 'a' bei (0, 0, −60).
// Süd: Variante 'b' bei (0, 0, +60), mit rotation.y = Math.PI.
function createSiegbankSpawnfoyer(variant = 'a') {
  const south = variant === 'b';
  const foyer = new THREE.Group();
  foyer.name = `Siegbank-Spawnfoyer-${south ? 'Sued' : 'Nord'}`;

  const colliders = [];
  const spawnPoints = [-12, -4, 4, 12].map((x) => ({
    position: [x, 0, 0],
    direction: [0, 0, 1],
  }));

  // Kollisionsboxen und Spawnpunkte sind lokal zur Gruppe.
  foyer.userData.colliders = colliders;
  foyer.userData.spawnPoints = spawnPoints;

  const limestone = new THREE.MeshStandardMaterial({
    color: 0xc4b7a1,
    roughness: 0.86,
  });
  const blackStone = new THREE.MeshStandardMaterial({
    color: 0x242326,
    roughness: 0.58,
  });
  const brass = new THREE.MeshStandardMaterial({
    color: 0xb58a47,
    metalness: 0.68,
    roughness: 0.34,
  });
  const teamColor = new THREE.MeshBasicMaterial({
    color: south ? 0xeba42b : 0x3762d9,
  });

  function box(name, material, x0, x1, y0, y1, z0, z1) {
    const mesh = new THREE.Mesh(
      new THREE.BoxGeometry(x1 - x0, y1 - y0, z1 - z0),
      material,
    );
    mesh.name = name;
    mesh.position.set((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2);
    mesh.receiveShadow = true;
    foyer.add(mesh);
    return mesh;
  }

  function wall(name, x0, x1, z0, z1) {
    // Sockel, Stein und Messing schließen bündig ab; eine Box genügt.
    box(`${name}-Sockel`, blackStone, x0, x1, 0, 0.32, z0, z1).castShadow = true;
    box(`${name}-Stein`, limestone, x0, x1, 0.32, 3.82, z0, z1).castShadow = true;
    box(`${name}-Messingband`, brass, x0, x1, 3.82, 3.9, z0, z1).castShadow = true;
    box(`${name}-Kopf`, limestone, x0, x1, 3.9, 5, z0, z1).castShadow = true;
    colliders.push({ name, min: [x0, 0, z0], max: [x1, 5, z1] });
  }

  wall('Rueckwand', -14, 14, -5, -4.5);
  wall('Sichtschutz-zur-Kartenmitte', -14, 14, 4.5, 5);
  wall('Aussenwand-West', -14, -13.5, -4.5, 2);
  wall('Aussenwand-Ost', 13.5, 14, -4.5, 2);

  // Bei z < 0.6 geht es seitlich um die Blenden, danach Richtung +z
  // und durch einen der beiden 2,5 m breiten Ausgänge in den Seitenwänden.
  wall('Ausgangsblende-West', -9.9, -9.3, 0.6, 4.5);
  wall('Ausgangsblende-Ost', 9.3, 9.9, 0.6, 4.5);

  // Teamzeichen an der Rückwand, ohne eigene Kollision.
  box('Wappenrahmen', brass, -0.75, 0.75, 2.3, 3.8, -4.5, -4.46);
  box('Wappentafel', blackStone, -0.69, 0.69, 2.36, 3.74, -4.46, -4.43);

  const wallSymbol = new THREE.Mesh(
    south
      ? new THREE.PlaneGeometry(0.72, 0.72)
      : new THREE.CircleGeometry(0.53, 3, Math.PI / 2),
    teamColor,
  );
  wallSymbol.name = 'Teamzeichen';
  wallSymbol.position.set(0, 3.05, -4.429);
  foyer.add(wallSymbol);

  // Markierungen liegen knapp über dem Hauptboden aus Baustein 01.
  const spawnSymbolGeometry = south
    ? new THREE.PlaneGeometry(0.56, 0.56)
    : new THREE.CircleGeometry(0.42, 3, -Math.PI / 2);

  spawnPoints.forEach(({ position: [x, , z] }, index) => {
    const marker = new THREE.Mesh(spawnSymbolGeometry, teamColor);
    marker.name = `Spawnmarkierung-${index + 1}`;
    marker.rotation.x = -Math.PI / 2;
    marker.position.set(x, 0.006, z);
    foyer.add(marker);
  });

  return foyer;
}
window.SIEGELBANK_ASSETS.spawnfoyer = createSiegbankSpawnfoyer;
})();

// ---- schalterwand.js (createSiegbankSchalterwand) ----
(function () {
'use strict';
const THREE = window.THREE;
function createSiegbankSchalterwand(variant = 'a') {
  const group = new THREE.Group();
  group.name = 'Siegelbank · Schalterwand';

  const finish = variant === 'b' ? 'b' : 'a';
  const palette = finish === 'b'
    ? { stone: 0x25292a, panel: 0x39423e, trim: 0xad8652 }
    : { stone: 0x282421, panel: 0x504039, trim: 0xc49a5d };

  const stone = new THREE.MeshStandardMaterial({
    color: palette.stone,
    roughness: 0.76,
  });
  const panel = new THREE.MeshStandardMaterial({
    color: palette.panel,
    roughness: 0.60,
  });
  const enamel = new THREE.MeshStandardMaterial({
    color: 0x191a19,
    metalness: 0.12,
    roughness: 0.43,
  });
  const brass = new THREE.MeshStandardMaterial({
    color: palette.trim,
    metalness: 0.78,
    roughness: 0.34,
  });

  // Lokaler Ursprung: mittig auf dem Boden. Außenmaße: 6 × 2 × 3 m.
  // Die Karte bestimmt den seitlichen Versatz und die Drehung.
  group.userData.variant = finish;
  group.userData.colliders = [];

  const geometries = new Map();

  function box(name, width, height, depth, x, y, z, material, solid = false) {
    const key = `${width}:${height}:${depth}`;
    let geometry = geometries.get(key);
    if (!geometry) {
      geometry = new THREE.BoxGeometry(width, height, depth);
      geometries.set(key, geometry);
    }

    const mesh = new THREE.Mesh(geometry, material);
    mesh.name = name;
    mesh.position.set(x, y, z);
    mesh.castShadow = solid;
    mesh.receiveShadow = true;
    group.add(mesh);

    // Kollisionsboxen im lokalen Raum; Zierleisten zählen nicht als Deckung.
    if (solid) {
      group.userData.colliders.push({
        type: 'box',
        center: [x, y, z],
        size: [width, height, depth],
      });
    }

    return mesh;
  }

  // Durchgehend massiv: Auch hinter den dunklen Schalterblenden gibt es
  // keine Öffnungen. Sockel, Wandkern und Krone schließen bündig in y an.
  box('Massiver Steinsockel', 6, 0.66, 2, 0, 0.33, 0, stone, true);
  box('Blickdichter Wandkern', 5.92, 2.08, 1.88, 0, 1.70, 0, stone, true);
  box('Gestufter Kronenfuß', 5.96, 0.10, 1.94, 0, 2.79, 0, stone, true);
  box('Massive Abdeckplatte', 6, 0.16, 2, 0, 2.92, 0, stone, true);

  // Beide Anlaufseiten erhalten dieselbe Art-déco-Gliederung.
  for (const side of [-1, 1]) {
    const face = side < 0 ? 'Nord' : 'Süd';
    const detail = (name, width, height, depth, x, y, z, material) =>
      box(`${face} · ${name}`, width, height, depth, x, y, side * z, material);

    detail('Unteres Messingband', 5.80, 0.045, 0.030, 0, 0.77, 0.953, brass);
    detail('Oberes Messingband', 5.80, 0.045, 0.030, 0, 2.62, 0.953, brass);

    for (const x of [-1.78, 0, 1.78]) {
      detail('Steinfeld', 1.66, 1.60, 0.030, x, 1.70, 0.952, panel);
      detail('Geschlossene Schalterblende', 1.44, 0.83, 0.022, x, 1.90, 0.977, enamel);

      for (const dx of [-0.61, 0.61]) {
        detail('Senkrechte Messingintarsie', 0.035, 0.71, 0.010,
          x + dx, 1.90, 0.990, brass);
      }

      detail('Breite Stufenintarsie', 0.70, 0.038, 0.014, x, 1.33, 0.970, brass);
      detail('Schmale Stufenintarsie', 0.40, 0.038, 0.014, x, 1.23, 0.970, brass);
    }

    for (const x of [-2.81, 2.81]) {
      detail('Äußerer Messingpilaster', 0.10, 1.72, 0.050, x, 1.70, 0.960, brass);
    }
  }

  return group;
}
window.SIEGELBANK_ASSETS.schalterwand = createSiegbankSchalterwand;
})();

// ---- pfeilerpaar.js (createSiegbankPfeilerpaar) ----
(function () {
'use strict';
const THREE = window.THREE;
function createSiegbankPfeilerpaar(variant = 'a') {
  const group = new THREE.Group();
  group.name = 'siegbank-pfeilerpaar';

  const alternate = variant === 'b';
  const stone = new THREE.MeshStandardMaterial({
    color: alternate ? 0x6b6257 : 0xb4a38b,
    roughness: 0.78,
  });
  const darkStone = new THREE.MeshStandardMaterial({
    color: alternate ? 0x252323 : 0x39332f,
    roughness: 0.66,
  });
  const brass = new THREE.MeshStandardMaterial({
    color: alternate ? 0x987344 : 0xc5a05d,
    metalness: 0.74,
    roughness: 0.36,
  });

  function addBox(parent, name, width, depth, height, x, bottom, z, material) {
    const mesh = new THREE.Mesh(
      new THREE.BoxGeometry(width, height, depth),
      material,
    );
    mesh.name = name;
    mesh.position.set(x, bottom + height / 2, z);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    parent.add(mesh);
  }

  // Außenmaß: 5 × 2 × 6 m. Zwischen den Sockeln bleiben 2,60 m frei.
  // Der Ursprung liegt ebenerdig in der Mitte des Durchgangs.
  for (const side of [-1, 1]) {
    const pillar = new THREE.Group();
    pillar.name = side < 0 ? 'pfeiler-west' : 'pfeiler-ost';
    pillar.position.x = side * 1.9;
    group.add(pillar);

    addBox(pillar, 'sockelplatte', 1.20, 2.00, 0.26, 0, 0.00, 0, darkStone);
    addBox(pillar, 'sockelfuss', 1.12, 1.92, 0.36, 0, 0.26, 0, stone);
    addBox(pillar, 'sockelband', 1.12, 1.92, 0.06, 0, 0.62, 0, brass);
    addBox(pillar, 'sockelabschluss', 1.06, 1.86, 0.12, 0, 0.68, 0, darkStone);
    addBox(pillar, 'schaft', 1.00, 1.80, 4.56, 0, 0.80, 0, stone);
    addBox(pillar, 'kapitellband', 1.06, 1.86, 0.08, 0, 5.36, 0, brass);
    addBox(pillar, 'kapitellstufe', 1.12, 1.92, 0.24, 0, 5.44, 0, stone);
    addBox(pillar, 'deckplatte', 1.20, 2.00, 0.32, 0, 5.68, 0, darkStone);

    // Gleiche Art-déco-Verzierung auf Nord- und Südseite.
    for (const face of [-1, 1]) {
      const label = face < 0 ? 'nord' : 'sued';
      addBox(pillar, `spiegel-${label}`, 0.62, 0.04, 3.76,
        0, 1.20, face * 0.91, darkStone);

      for (const offset of [-1, 0, 1]) {
        const height = offset === 0 ? 3.28 : 2.84;
        addBox(pillar, `messinglinie-${label}-${offset}`, 0.045, 0.025, height,
          offset * 0.16, 3.08 - height / 2, face * 0.936, brass);
      }
    }
  }

  return group;
}
window.SIEGELBANK_ASSETS.pfeilerpaar = createSiegbankPfeilerpaar;
})();

// ---- bankinsel.js (createSiegbankBankinsel) ----
(function () {
'use strict';
const THREE = window.THREE;
const PALETTES = {
  a: {
    plinth: 0x262321,
    stone: 0xc5b49b,
    seat: 0x594439,
    back: 0x715446,
    brass: 0xb88c50,
  },
  b: {
    plinth: 0x202726,
    stone: 0x9fa69a,
    seat: 0x33443e,
    back: 0x475a51,
    brass: 0xbca06a,
  },
};

/**
 * Massive, beidseitig nutzbare Sitzinsel für die Außenflügel.
 * Lokaler Ursprung: Mitte der Grundfläche auf y = 0.
 * Außenmaße: 5 × 2 × 1,2 m (Breite × Tiefe × Höhe).
 */
function createSiegbankBankinsel(variant = 'a') {
  const key = variant === 'b' ? 'b' : 'a';
  const palette = PALETTES[key];
  const group = new THREE.Group();
  group.name = `SiegbankBankinsel-${key}`;

  const materials = {
    plinth: new THREE.MeshStandardMaterial({
      color: palette.plinth,
      roughness: 0.8,
    }),
    stone: new THREE.MeshStandardMaterial({
      color: palette.stone,
      roughness: 0.69,
    }),
    seat: new THREE.MeshStandardMaterial({
      color: palette.seat,
      roughness: 0.5,
    }),
    back: new THREE.MeshStandardMaterial({
      color: palette.back,
      roughness: 0.62,
    }),
    brass: new THREE.MeshStandardMaterial({
      color: palette.brass,
      roughness: 0.38,
      metalness: 0.65,
    }),
  };

  const width = 5;
  const depth = 2;
  const seatHeight = 0.6;
  const backWidth = 4.8;
  const backDepth = 0.38;
  const top = 1.2;

  function addBand(name, bandWidth, bandDepth, bottom, upper, material) {
    const mesh = new THREE.Mesh(
      new THREE.BoxGeometry(bandWidth, upper - bottom, bandDepth),
      material,
    );
    mesh.name = name;
    mesh.position.y = (bottom + upper) / 2;
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    group.add(mesh);
  }

  // Durchgehender Sockel ohne Hohlräume oder begehbare Unterseite.
  addBand('Sockelfuß', width, depth, 0, 0.12, materials.plinth);
  addBand('Unteres Messingband', width, depth, 0.12, 0.14, materials.brass);
  addBand('Massiver Steinkörper', width, depth, 0.14, 0.49, materials.stone);
  addBand('Sitzrahmen', width, depth, 0.49, 0.53, materials.plinth);
  addBand('Durchgehende Sitzplatte', width, depth, 0.53, seatHeight, materials.seat);

  // Die mittige Rückenlehne lässt auf Nord- und Südseite gleich tiefe Sitzflächen.
  // Die Messingbänder bleiben bündig und erzeugen keine Vorsprünge.
  addBand('Lehnenfuß', backWidth, backDepth, seatHeight, 0.67, materials.plinth);
  addBand('Massive Rückenlehne', backWidth, backDepth, 0.67, 1.13, materials.back);
  addBand('Oberes Messingband', backWidth, backDepth, 1.13, 1.15, materials.brass);
  addBand('Lehnenabschluss', backWidth, backDepth, 1.15, top, materials.seat);

  // Lokale Kollisionsdaten: Mittelpunkt und volle Kantenlängen in [x, y, z].
  // Die beiden Quader decken den massiven Körper ab; Zierbänder brauchen
  // keine eigenen Kollisionskörper.
  group.userData.colliders = [
    {
      type: 'box',
      center: [0, seatHeight / 2, 0],
      size: [width, seatHeight, depth],
    },
    {
      type: 'box',
      center: [0, (seatHeight + top) / 2, 0],
      size: [backWidth, top - seatHeight, backDepth],
    },
  ];

  return group;
}
window.SIEGELBANK_ASSETS.bankinsel = createSiegbankBankinsel;
})();

// ---- querpassage.js (createSiegbankQuerpassage) ----
(function () {
'use strict';
const THREE = window.THREE;
function createSiegbankQuerpassage(variant = 'a') {
  const group = new THREE.Group();
  group.name = 'Siegelbank – Querpassage';

  // Lokale Außenmaße: 68 × 6 × 4 m (x × z × y).
  // Bei x = 0, y = 0 und z = −22 bzw. +22 platzieren.
  // Der Hauptboden bleibt frei: keine Bodenplatte und keine Schwellen.
  const dark = variant === 'b';
  const terrazzo = new THREE.MeshStandardMaterial({
    color: dark ? 0x68615a : 0xb8a995,
    roughness: 0.84,
  });
  const stone = new THREE.MeshStandardMaterial({
    color: dark ? 0x363431 : 0x504942,
    roughness: 0.77,
  });
  const enamel = new THREE.MeshStandardMaterial({
    color: 0x242322,
    roughness: 0.54,
    metalness: 0.16,
  });
  const brass = new THREE.MeshStandardMaterial({
    color: dark ? 0x967440 : 0xb49051,
    roughness: 0.39,
    metalness: 0.65,
  });

  function box(name, width, depth, bottom, top, x, z, material, collidable = true) {
    const mesh = new THREE.Mesh(
      new THREE.BoxGeometry(width, top - bottom, depth),
      material,
    );
    mesh.name = name;
    mesh.position.set(x, (bottom + top) / 2, z);
    mesh.castShadow = collidable;
    mesh.receiveShadow = true;
    mesh.userData.collidable = collidable;
    group.add(mesh);
    return mesh;
  }

  // Vier Pfeilerpaare rahmen auf beiden Längsseiten die Zugänge
  // zu West-, Mittel- und Ostroute. Die Querachse bleibt pfostenfrei.
  const pierXs = [-33.2, -13, 13, 33.2];
  const pierZ = 2.5;
  const beamDepth = 0.64;

  for (const side of [-1, 1]) {
    const z = side * pierZ;
    const name = side < 0 ? 'Nord' : 'Süd';

    box(`${name} – Längsträger`, 68, beamDepth, 3.36, 4, 0, z, enamel);

    for (const face of [-1, 1]) {
      const trimZ = z + face * (beamDepth / 2 + 0.008);
      box(`${name} – unteres Messingband ${face}`, 67.8, 0.016,
        3.43, 3.48, 0, trimZ, brass, false);
      box(`${name} – oberes Messingband ${face}`, 67.8, 0.016,
        3.84, 3.87, 0, trimZ, brass, false);
    }

    for (const [i, x] of pierXs.entries()) {
      const pier = `${name} – Pfeiler ${i + 1}`;

      box(`${pier} – Sockel`, 1.6, 1, 0, 0.26, x, z, stone);
      box(`${pier} – Sockelstufe`, 1.38, 0.88, 0.26, 0.38, x, z, terrazzo);
      box(`${pier} – Schaft`, 1.18, 0.76, 0.38, 3.1, x, z, terrazzo);
      box(`${pier} – Kapitellstufe`, 1.34, 0.86, 3.1, 3.23, x, z, stone);
      box(`${pier} – Kapitell`, 1.52, 0.96, 3.23, 3.36, x, z, stone);

      for (const face of [-1, 1]) {
        for (const [j, offset] of [-0.19, 0, 0.19].entries()) {
          const rise = offset === 0 ? 0.14 : 0;
          box(`${pier} – Messingader ${face}/${j + 1}`, 0.045, 0.014,
            2.28 - rise, 2.97, x + offset, z + face * 0.387, brass, false);
        }
      }
    }
  }

  // Die Querträger verbinden die Pfeilerpaare nur über Kopfhöhe.
  // An den West- und Ostenden bleibt der Durchgang ebenfalls offen.
  const crossbeamDepth = 2 * pierZ - beamDepth;
  for (const [i, x] of pierXs.entries()) {
    box(`Querträger ${i + 1}`, 1.18, crossbeamDepth, 3.58, 4, x, 0, enamel);
    box(`Querträger ${i + 1} – Messingkante West`, 0.025, crossbeamDepth,
      3.65, 3.7, x - 0.6025, 0, brass, false);
    box(`Querträger ${i + 1} – Messingkante Ost`, 0.025, crossbeamDepth,
      3.65, 3.7, x + 0.6025, 0, brass, false);
  }

  return group;
}
window.SIEGELBANK_ASSETS.querpassage = createSiegbankQuerpassage;
})();

// ---- seitengalerie.js (createSiegbankSeitengalerie) ----
(function () {
'use strict';
const THREE = window.THREE;
function createSiegbankSeitengalerie(variant = 'a') {
  // Lokale Außenmaße: 7 × 18 × 4,2 m. Die Innenseite zeigt nach +X.
  // Westgalerie ungedreht platzieren, Ostgalerie um π um Y drehen.
  const group = new THREE.Group();
  group.name = 'Siegbank – Seitengalerie';

  const palette = variant === 'b'
    ? { stone: 0x343638, terrazzo: 0xb5b3a8, accent: 0x535958, brass: 0xa88a54 }
    : { stone: 0x302b29, terrazzo: 0xc8bcaa, accent: 0x665348, brass: 0xb99a61 };

  const finish = (color, roughness, metalness = 0) =>
    new THREE.MeshStandardMaterial({ color, roughness, metalness });

  const stone = finish(palette.stone, 0.78);
  const terrazzo = finish(palette.terrazzo, 0.65);
  const accent = finish(palette.accent, 0.71);
  const brass = finish(palette.brass, 0.36, 0.72);
  const iron = finish(0x242629, 0.55, 0.55);
  const unitBox = new THREE.BoxGeometry(1, 1, 1);

  // Kollisionsquader in lokalen Koordinaten; mit der Galerie transformieren.
  const colliders = [];
  group.userData.colliders = colliders;
  group.userData.stairSockets = [
    { position: [-1, 3, -9], outward: [0, 0, -1] },
    { position: [-1, 3, 9], outward: [0, 0, 1] },
  ];

  function box(name, width, height, depth, x, y, z, material) {
    const mesh = new THREE.Mesh(unitBox, material);
    mesh.name = name;
    mesh.scale.set(width, height, depth);
    mesh.position.set(x, y, z);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    group.add(mesh);
  }

  function solid(name, width, height, depth, x, y, z) {
    colliders.push({ name, center: [x, y, z], size: [width, height, depth] });
  }

  box('Tragplatte', 7, 0.36, 18, 0, 2.8, 0, stone);
  solid('Galerieplatte', 7, 0.38, 18, 0, 2.81, 0);

  // Alle Beläge enden bündig auf y = 3, auch an den Treppenanschlüssen.
  const floorBands = [
    [-3.5, -3.17, accent],
    [-3.17, -3.10, brass],
    [-3.10, -1.38, terrazzo],
    [-1.38, -1.31, brass],
    [-1.31, -1.02, accent],
    [-1.02, 3.5, stone],
  ];

  for (const [left, right, material] of floorBands) {
    box('Bündiger Bodenstreifen', right - left, 0.02, 18,
      (left + right) / 2, 2.99, 0, material);
  }

  for (const x of [-3.12, 3.12]) {
    for (const z of [-6, 0, 6]) {
      box('Pfeilersockel', 0.76, 0.20, 0.90, x, 0.10, z, stone);
      box('Pfeilerschaft', 0.52, 2.22, 0.64, x, 1.31, z, stone);
      box('Pfeilerkapitell', 0.70, 0.20, 0.80, x, 2.52, z, accent);
      solid('Pfeilersockel', 0.76, 0.20, 0.90, x, 0.10, z);
      solid('Pfeilerschaft', 0.52, 2.22, 0.64, x, 1.31, z);
      solid('Pfeilerkapitell', 0.70, 0.20, 0.80, x, 2.52, z);

      const innerFace = x - Math.sign(x) * 0.264;
      for (const offset of [-0.17, 0, 0.17]) {
        box('Messingnut am Pfeiler', 0.008, 1.86, 0.022,
          innerFace, 1.32, z + offset, brass);
      }
    }
  }

  function railing(name, axis, fixed, start, end) {
    const span = end - start;
    const mid = (start + end) / 2;
    const alongZ = axis === 'z';

    function piece(label, length, height, thickness, at, y, material) {
      box(`${name} – ${label}`, alongZ ? thickness : length, height,
        alongZ ? length : thickness, alongZ ? fixed : at, y,
        alongZ ? at : fixed, material);
    }

    piece('Handlauf', span, 0.08, 0.16, mid, 4.08, brass);
    piece('Untergurt', span, 0.06, 0.10, mid, 3.18, iron);

    const fields = Math.ceil(span / 1.5);
    const first = start + 0.08;
    const step = (span - 0.16) / fields;

    for (let i = 0; i <= fields; i++) {
      piece('Pfosten', 0.12, 1.04, 0.12, first + i * step, 3.52, iron);
    }
    for (let i = 0; i < fields; i++) {
      for (const fraction of [0.25, 0.5, 0.75]) {
        piece('Füllstab', 0.034, 0.83, 0.034,
          first + (i + fraction) * step, 3.625, brass);
      }
    }

    solid(name, alongZ ? 0.16 : span, 1.12, alongZ ? span : 0.16,
      alongZ ? fixed : mid, 3.56, alongZ ? mid : fixed);
  }

  railing('Außengeländer', 'z', -3.42, -9, 9);

  // Das zurückgesetzte Laufband hält Abstand zur blickdichten Innenbrüstung.
  // Die Rückläufe sperren nur den Vorstreifen, nicht die Treppenzugänge.
  railing('Laufbandgeländer', 'z', -1.10, -9, 9);
  railing('Nördlicher Rücklauf', 'x', -8.92, -1.10, 3.42);
  railing('Südlicher Rücklauf', 'x', 8.92, -1.10, 3.42);
  railing('Innengeländer Nord', 'z', 3.42, -9, -7.5);
  railing('Innengeländer Süd', 'z', 3.42, 7.5, 9);

  // Die benachbarte Siegelstation liegt mittig vor diesem geschlossenen Feld.
  box('Blickdichte Innenbrüstung', 0.32, 1.10, 15, 3.32, 3.55, 0, stone);
  box('Messingabschluss der Innenbrüstung', 0.36, 0.10, 15, 3.32, 4.15, 0, brass);
  solid('Blickdichte Innenbrüstung', 0.32, 1.10, 15, 3.32, 3.55, 0);
  solid('Brüstungsabschluss', 0.36, 0.10, 15, 3.32, 4.15, 0);

  box('Brüstungsfries unten', 0.04, 0.07, 15, 3.14, 3.22, 0, brass);
  box('Brüstungsfries oben', 0.04, 0.035, 15, 3.14, 3.94, 0, brass);

  for (const z of [-6, -4, -2, 0, 2, 4, 6]) {
    box('Art-déco-Lisenenfuß', 0.04, 0.10, 0.34, 3.14, 3.31, z, accent);
    box('Art-déco-Lisene', 0.04, 0.50, 0.18, 3.14, 3.61, z, accent);
    box('Messingkrone der Lisene', 0.04, 0.05, 0.26, 3.14, 3.885, z, brass);
  }

  return group;
}
window.SIEGELBANK_ASSETS.seitengalerie = createSiegbankSeitengalerie;
})();

// ---- galerietreppe.js (createSiegbankGalerietreppe) ----
(function () {
'use strict';
const THREE = window.THREE;
const WIDTH = 5;
const DEPTH = 12;
const HEIGHT = 3;
const STEP_COUNT = 24;

const HALF_WIDTH = WIDTH / 2;
const HALF_DEPTH = DEPTH / 2;
const TREAD_DEPTH = DEPTH / STEP_COUNT;
const RISER_HEIGHT = HEIGHT / STEP_COUNT;

function createSiegbankGalerietreppe(variant = 'a') {
  const group = new THREE.Group();
  group.name = 'siegbank-galerietreppe';
  group.userData.variant = variant;

  // Lokaler Fußpunkt: y = 0 bei z = -6. Galerieanschluss: y = 3 bei z = +6.
  // Für das gegenüberliegende Galerieende die Instanz um π um Y drehen.
  const profile = new THREE.Shape();
  profile.moveTo(-HALF_DEPTH, 0);

  for (let i = 0; i < STEP_COUNT; i += 1) {
    const front = -HALF_DEPTH + i * TREAD_DEPTH;
    const back = -HALF_DEPTH + (i + 1) * TREAD_DEPTH;
    const top = (i + 1) * RISER_HEIGHT;
    profile.lineTo(front, top);
    profile.lineTo(back, top);
  }

  profile.lineTo(HALF_DEPTH, 0);
  profile.closePath();

  const stairGeometry = new THREE.ExtrudeGeometry(profile, {
    depth: WIDTH,
    bevelEnabled: false,
    steps: 1,
  });
  // Profil-X wird zu Welt-Z; die Extrusion reicht von x = +2,5 bis -2,5.
  stairGeometry.rotateY(-Math.PI / 2);
  stairGeometry.translate(HALF_WIDTH, 0, 0);

  const cheekMaterial = new THREE.MeshStandardMaterial({
    color: variant === 'b' ? 0x302e2b : 0x423e38,
    roughness: 0.82,
  });
  const terrazzoMaterial = new THREE.MeshStandardMaterial({
    color: variant === 'b' ? 0x88827a : 0xa39a8b,
    roughness: 0.72,
  });

  const stairs = new THREE.Mesh(stairGeometry, [cheekMaterial, terrazzoMaterial]);
  stairs.name = 'Sichtstufen';
  stairs.castShadow = true;
  stairs.receiveShadow = true;
  group.add(stairs);

  const inlayGeometry = new THREE.PlaneGeometry(WIDTH - 0.20, 0.035);
  inlayGeometry.rotateX(-Math.PI / 2);
  const brassMaterial = new THREE.MeshStandardMaterial({
    color: 0x98763d,
    metalness: 0.7,
    roughness: 0.38,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -1,
  });
  const inlays = new THREE.InstancedMesh(inlayGeometry, brassMaterial, STEP_COUNT);
  inlays.name = 'Messingeinlagen';
  inlays.receiveShadow = true;

  const transform = new THREE.Matrix4();
  for (let i = 0; i < STEP_COUNT; i += 1) {
    transform.makeTranslation(
      0,
      (i + 1) * RISER_HEIGHT,
      -HALF_DEPTH + i * TREAD_DEPTH + 0.055,
    );
    inlays.setMatrixAt(i, transform);
  }
  inlays.instanceMatrix.needsUpdate = true;
  inlays.computeBoundingSphere();
  group.add(inlays);

  const vertices = [
    [-HALF_WIDTH, 0, -HALF_DEPTH],
    [ HALF_WIDTH, 0, -HALF_DEPTH],
    [-HALF_WIDTH, 0,  HALF_DEPTH],
    [ HALF_WIDTH, 0,  HALF_DEPTH],
    [-HALF_WIDTH, HEIGHT, HALF_DEPTH],
    [ HALF_WIDTH, HEIGHT, HALF_DEPTH],
  ];

  const rampGeometry = new THREE.BufferGeometry();
  rampGeometry.setAttribute(
    'position',
    new THREE.Float32BufferAttribute(vertices.flat(), 3),
  );
  rampGeometry.setIndex([
    0, 1, 3, 0, 3, 2, // Unterseite
    0, 4, 5, 0, 5, 1, // Durchgehende Lauffläche
    0, 2, 4,          // Linke Seite
    1, 5, 3,          // Rechte Seite
    2, 3, 5, 2, 5, 4, // Stirnseite am Galerieanschluss
  ]);
  rampGeometry.computeVertexNormals();

  const ramp = new THREE.Mesh(rampGeometry, new THREE.MeshBasicMaterial());
  ramp.name = 'Rampenkollision';
  ramp.visible = false;
  group.add(ramp);

  // Für die Physik nur diese lokale Hülle mit der Welttransformation der
  // Gruppe registrieren; die sichtbaren Stufen und Einlagen sind keine Collider.
  group.userData.colliders = [
    { type: 'convex', meshName: ramp.name, vertices },
  ];

  return group;
}
window.SIEGELBANK_ASSETS.galerietreppe = createSiegbankGalerietreppe;
})();

// ---- siegelstation.js (createSiegbankSiegelstation) ----
(function () {
'use strict';
const THREE = window.THREE;
// siegbank-siegelstation.js
// Varianten: a = West, b = Mitte, c = Ost. Ursprung: Bodenmitte.
// Norden liegt auf −z, Süden auf +z. Die Spielwelt platziert die Stationen.

const STATIONS = {
  a: { id: 'W', name: 'Stempelhalle', symbol: 'circle', segments: 64, angle: 0 },
  b: { id: 'M', name: 'Messingschalter', symbol: 'diamond', segments: 4, angle: 0 },
  c: { id: 'O', name: 'Zahlengalerie', symbol: 'hexagon', segments: 6, angle: Math.PI / 6 },
};

const TEAMS = ['north', 'south'];
const SEQUENCES = ['WMO', 'WOM', 'OWM', 'OMW', 'MOW', 'MWO'];
const CONFIRM_SECONDS = 1.25;
const MATCH_SECONDS = 8 * 60;
const WIN_SCORE = 5;
const EPSILON = 1e-9;

function boxFromCenter(width, height, depth, x, y, z) {
  return new THREE.Box3(
    new THREE.Vector3(x - width / 2, y - height / 2, z - depth / 2),
    new THREE.Vector3(x + width / 2, y + height / 2, z + depth / 2),
  );
}

/**
 * Ein Controller pro Partie:
 *   const match = west.userData.siegelstation.createSequenceController([west, mitte, ost]);
 *
 * step(dt, players) einmal pro Simulationsschritt für alle drei Stationen aufrufen,
 * nachdem Bewegung und Schaden aufgelöst wurden. dt ist in Sekunden.
 * Spielereingabe: { id, team, feet, interacting, damaged, alive }.
 * id ist eine stabile, eindeutige Zeichenkette, team ist 'north' oder 'south',
 * feet ist die Fußposition in Weltkoordinaten und interacting die gehaltene
 * Interaktionstaste. damaged gilt nur für den aktuellen Schritt. Abwesende
 * Spieler und Spieler mit alive === false können nicht bestätigen.
 *
 * step liefert { state, events }; getState() liefert denselben HUD-Zustand
 * ohne Fortschreibung. Die Spielwelt verwaltet Schaden, Bewegung und Respawns.
 */
function createSequenceController(stationGroups) {
  const stations = new Map();
  for (const group of stationGroups) {
    const station = group?.userData?.siegelstation;
    if (
      !station ||
      !['W', 'M', 'O'].includes(station.id) ||
      typeof station.getSide !== 'function' ||
      stations.has(station.id)
    ) {
      throw new TypeError('Erwartet wird genau eine Siegelstation für W, M und O.');
    }
    stations.set(station.id, station);
  }
  if (stations.size !== 3) {
    throw new TypeError('Erwartet wird genau eine Siegelstation für W, M und O.');
  }

  const teams = {
    north: { score: 0, confirmed: 0, attempt: null },
    south: { score: 0, confirmed: 0, attempt: null },
  };

  let sequenceIndex = 0;
  let timeRemaining = MATCH_SECONDS;
  let overtime = false;
  let winner = null;

  function getState() {
    const sequence = [...SEQUENCES[sequenceIndex]];
    return {
      sequenceIndex,
      sequence,
      timeRemaining,
      overtime,
      winner,
      teams: Object.fromEntries(TEAMS.map((team) => {
        const { score, confirmed, attempt } = teams[team];
        return [team, {
          score,
          confirmed,
          confirmedStations: sequence.slice(0, confirmed),
          nextStation: winner ? null : sequence[confirmed] ?? null,
          attempt: attempt ? {
            ...attempt,
            progress: Math.min(1, attempt.elapsed / CONFIRM_SECONDS),
          } : null,
        }];
      })),
    };
  }

  function step(dt, players = []) {
    if (!Number.isFinite(dt) || dt < 0) {
      throw new RangeError('dt muss eine endliche, nichtnegative Sekundenangabe sein.');
    }

    const events = [];
    if (winner || dt === 0) return { state: getState(), events };

    const sequence = SEQUENCES[sequenceIndex];
    const finishers = [];

    for (const team of TEAMS) {
      const current = teams[team];
      const stationId = sequence[current.confirmed];
      const station = stations.get(stationId);
      const previous = current.attempt;
      let candidate = null;

      for (const player of players) {
        if (
          player.team !== team ||
          typeof player.id !== 'string' ||
          player.alive === false ||
          player.damaged ||
          !player.interacting ||
          !player.feet
        ) continue;

        const side = station.getSide(player.feet);
        if (side === null) continue;

        // Eine gültige laufende Bestätigung hat Vorrang. Andernfalls
        // entscheidet die stabile Spieler-ID, nicht die Eingabereihenfolge.
        if (previous?.playerId === player.id && previous.side === side) {
          candidate = { playerId: player.id, side, elapsed: previous.elapsed };
          break;
        }
        if (!candidate || player.id < candidate.playerId) {
          candidate = { playerId: player.id, side, elapsed: 0 };
        }
      }

      current.attempt = candidate ? { ...candidate, stationId } : null;
      if (!current.attempt) continue;

      current.attempt.elapsed += dt;
      if (current.attempt.elapsed + EPSILON < CONFIRM_SECONDS) continue;

      current.confirmed += 1;
      current.attempt = null;
      events.push({
        type: 'confirmed',
        team,
        stationId,
        side: candidate.side,
        playerId: candidate.playerId,
        confirmed: current.confirmed,
      });
      if (current.confirmed === sequence.length) finishers.push(team);
    }

    function win(team) {
      winner = team;
      for (const id of TEAMS) teams[id].attempt = null;
      events.push({ type: 'win', team });
    }

    // Beide Ergebnisse liegen vor, bevor ein Punkt vergeben oder rotiert wird.
    if (finishers.length > 0) {
      const scoringTeam = finishers.length === 1 ? finishers[0] : null;
      if (scoringTeam) {
        teams[scoringTeam].score += 1;
        events.push({ type: 'point', team: scoringTeam, score: teams[scoringTeam].score });
      } else {
        events.push({ type: 'simultaneousFinish' });
      }

      sequenceIndex = (sequenceIndex + 1) % SEQUENCES.length;
      for (const team of TEAMS) {
        teams[team].confirmed = 0;
        teams[team].attempt = null;
      }
      events.push({ type: 'sequenceChanged', sequence: [...SEQUENCES[sequenceIndex]] });

      if (scoringTeam && (overtime || teams[scoringTeam].score >= WIN_SCORE)) {
        win(scoringTeam);
      }
    }

    // Am Ende des Schritts zählt der bereits aufgelöste Punktestand.
    timeRemaining = Math.max(0, timeRemaining - dt);
    if (timeRemaining <= EPSILON) timeRemaining = 0;
    if (!winner && !overtime && timeRemaining === 0) {
      const difference = teams.north.score - teams.south.score;
      if (difference === 0) {
        overtime = true;
        events.push({ type: 'overtime' });
      } else {
        win(difference > 0 ? 'north' : 'south');
      }
    }

    return { state: getState(), events };
  }

  return { getState, step };
}

function createSiegbankSiegelstation(variant = 'a') {
  if (!Object.prototype.hasOwnProperty.call(STATIONS, variant)) {
    throw new RangeError('Unbekannte Siegelstationsvariante; erwartet a, b oder c.');
  }
  const station = STATIONS[variant];
  const group = new THREE.Group();
  group.name = `Siegelstation ${station.id} – ${station.name}`;

  const stone = new THREE.MeshStandardMaterial({ color: 0x242327, roughness: 0.82 });
  const enamel = new THREE.MeshStandardMaterial({
    color: 0x14161a,
    roughness: 0.36,
    metalness: 0.2,
  });
  const brass = new THREE.MeshStandardMaterial({
    color: 0xb8924c,
    metalness: 0.72,
    roughness: 0.32,
  });
  const ivory = new THREE.MeshStandardMaterial({ color: 0xf5e6bf, roughness: 0.52 });
  const colliders = [];

  function addBox(name, width, height, depth, x, y, z, material, solid = false) {
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(width, height, depth), material);
    mesh.name = name;
    mesh.position.set(x, y, z);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    group.add(mesh);

    if (solid) colliders.push(boxFromCenter(width, height, depth, x, y, z));
    return mesh;
  }

  // Außenmaße: 3 × 2 × 2,4 m (Breite × Tiefe × Höhe).
  addBox('Steinsockel', 3, 0.16, 2, 0, 0.08, 0, stone, true);
  addBox('Sockelstufe', 2.8, 0.13, 1.82, 0, 0.225, 0, stone, true);
  addBox('Schalterkörper', 2.62, 1.02, 1.64, 0, 0.80, 0, enamel, true);
  addBox('Tresenkante', 2.88, 0.14, 1.94, 0, 1.38, 0, brass, true);
  addBox('Zeichenträger', 1.12, 0.82, 1.02, 0, 1.86, 0, enamel, true);
  addBox('Messingkrone', 1.24, 0.13, 1.12, 0, 2.335, 0, brass, true);

  const symbolBorder = new THREE.CircleGeometry(0.33, station.segments, station.angle);
  const symbolFace = new THREE.CircleGeometry(0.255, station.segments, station.angle);

  for (const [side, direction] of [['north', -1], ['south', 1]]) {
    for (const x of [-1.06, -0.88, 0.88, 1.06]) {
      addBox('Art-déco-Lisene', 0.065, 0.78, 0.025, x, 0.80, direction * 0.825, brass);
    }

    addBox(`Bedienfläche ${side}`, 0.84, 0.045, 0.34, 0, 1.4725, direction * 0.74, enamel);
    addBox(`Siegeltaste ${side}`, 0.29, 0.055, 0.18, 0, 1.5225, direction * 0.77, ivory);
    for (const x of [-0.25, 0.25]) {
      addBox('Einlage', 0.065, 0.012, 0.14, x, 1.501, direction * 0.77, brass);
    }

    for (const [geometry, material, offset] of [
      [symbolBorder, brass, 0.516],
      [symbolFace, ivory, 0.519],
    ]) {
      const mesh = new THREE.Mesh(geometry, material);
      mesh.name = `Stationszeichen ${station.id} ${side}`;
      mesh.position.set(0, 1.86, direction * offset);
      if (direction < 0) mesh.rotation.y = Math.PI;
      group.add(mesh);
    }
  }

  // Unsichtbare Bedienbereiche in Stationskoordinaten, ohne Kollision.
  // Die Höhenbegrenzung prüft die Fußposition und schließt die Galerie aus.
  const interactionZones = {
    north: new THREE.Box3(
      new THREE.Vector3(-0.85, -0.10, -2.30),
      new THREE.Vector3(0.85, 0.45, -1.02),
    ),
    south: new THREE.Box3(
      new THREE.Vector3(-0.85, -0.10, 1.02),
      new THREE.Vector3(0.85, 0.45, 2.30),
    ),
  };
  const localFeet = new THREE.Vector3();

  group.userData.siegelstation = {
    id: station.id,
    symbol: station.symbol,
    confirmationSeconds: CONFIRM_SECONDS,
    colliders,
    interactionZones,
    getSide(worldFeet) {
      group.worldToLocal(localFeet.copy(worldFeet));
      if (interactionZones.north.containsPoint(localFeet)) return 'north';
      if (interactionZones.south.containsPoint(localFeet)) return 'south';
      return null;
    },
    createSequenceController,
  };

  return group;
}
window.SIEGELBANK_ASSETS.siegelstation = createSiegbankSiegelstation;
})();

// ---- stempeluhr.js (createSiegbankStempeluhr) ----
(function () {
'use strict';
const THREE = window.THREE;
// siegbank-stempeluhr.js
// Außenmaß: 4 × 2 × 6 m (X × Z × Y). Der Ursprung liegt mittig auf dem Boden.
// Die Schauseiten zeigen nach Nord (−Z) und Süd (+Z).
// Seitlich neben der Weststation platzieren, nicht vor einer Bedienfläche.
// Beispiel: x = −28.25 statt −24 bei z = 0. Zwischen den Gehäusen bleiben
// dann 0.75 m; die Zugänge zur Station müssen bei der Platzierung frei bleiben.

function createSiegbankStempeluhr(variant = 'a') {
  const group = new THREE.Group();
  group.name = 'Siegelbank – Stempeluhr';

  const darkFinish = variant === 'b';
  const material = (color, metalness, roughness) =>
    new THREE.MeshStandardMaterial({ color, metalness, roughness });

  const stone = material(0x292724, 0.05, 0.8);
  const enamel = material(darkFinish ? 0x32302c : 0x403129, 0.3, 0.48);
  const brass = material(darkFinish ? 0xa88758 : 0xb38a4b, 0.65, 0.4);
  const brightBrass = material(0xe0bc79, 0.5, 0.35);
  const ivory = material(0xeee2c5, 0.05, 0.65);
  const ink = material(0x201d1a, 0.1, 0.56);

  const unitBox = new THREE.BoxGeometry(1, 1, 1);
  const discs = new Map();
  const rings = new Map();

  function mesh(parent, name, geometry, finish, x, y, z) {
    const part = new THREE.Mesh(geometry, finish);
    part.name = name;
    part.position.set(x, y, z);
    parent.add(part);
    return part;
  }

  function box(parent, name, finish, width, height, depth, x, y, z) {
    const part = mesh(parent, name, unitBox, finish, x, y, z);
    part.scale.set(width, height, depth);
    return part;
  }

  function disc(parent, name, finish, radius, depth, x, y, z) {
    const key = `${radius}:${depth}`;
    if (!discs.has(key)) {
      const geometry = new THREE.CylinderGeometry(radius, radius, depth, 64);
      geometry.rotateX(Math.PI / 2);
      discs.set(key, geometry);
    }
    return mesh(parent, name, discs.get(key), finish, x, y, z);
  }

  function ring(parent, name, finish, radius, tube, y, z) {
    const key = `${radius}:${tube}`;
    if (!rings.has(key)) {
      rings.set(key, new THREE.TorusGeometry(radius, tube, 8, 64));
    }
    return mesh(parent, name, rings.get(key), finish, 0, y, z);
  }

  // Gestufter Sockel, schmaler Schrank und eine breite, runde Uhrkrone.
  box(group, 'Steinsockel', stone, 4, 0.24, 2, 0, 0.12, 0);
  box(group, 'Sockelband', brass, 3.76, 0.08, 1.8, 0, 0.28, 0);
  box(group, 'Sockelstufe', enamel, 3.5, 0.2, 1.56, 0, 0.42, 0);
  box(group, 'Uhrschrank', enamel, 2.84, 3.48, 1.16, 0, 2.26, 0);
  box(group, 'Schulterband', brass, 3.22, 0.14, 1.36, 0, 3.18, 0);
  box(group, 'Schulterstufe', enamel, 3.07, 0.25, 1.3, 0, 3.375, 0);

  const dialY = 4.39;
  disc(group, 'Rundes Uhrgehäuse', enamel, 1.51, 1.36, 0, dialY, 0);
  box(group, 'Kronenfuß', enamel, 1.12, 0.15, 0.84, 0, 5.825, 0);
  box(group, 'Kronenabschluss', brass, 0.76, 0.1, 0.68, 0, 5.95, 0);

  function hand(face, name, angle, length, width, z) {
    const pivot = new THREE.Group();
    pivot.name = name;
    pivot.position.set(0, dialY, z);
    pivot.rotation.z = -angle;
    face.add(pivot);

    const tail = 0.12;
    box(pivot, 'Zeigerkörper', ink, width, length + tail, 0.026,
      0, (length - tail) / 2, 0);
  }

  function addFace(name, rotation) {
    const face = new THREE.Group();
    face.name = name;
    face.rotation.y = rotation;
    group.add(face);

    // Gleiche Geometrie auf beiden Seiten, jeweils nach außen gedreht.
    disc(face, 'Messinglünette', brass, 1.4, 0.12, 0, dialY, 0.703);
    disc(face, 'Zifferblatt', ivory, 1.27, 0.06, 0, dialY, 0.761);
    ring(face, 'Lünettenkante', brightBrass, 1.335, 0.026, dialY, 0.768);
    ring(face, 'Minutenkreis', ink, 1.135, 0.012, dialY, 0.793);

    for (let hour = 0; hour < 12; hour += 1) {
      const angle = hour * Math.PI / 6;
      const cardinal = hour % 3 === 0;
      const radius = cardinal ? 0.994 : 1.02;
      const tick = box(
        face, `Stundenmarke ${hour || 12}`, ink,
        cardinal ? 0.087 : 0.048, cardinal ? 0.2 : 0.125, 0.02,
        Math.sin(angle) * radius, dialY + Math.cos(angle) * radius, 0.801
      );
      tick.rotation.z = -angle;
    }

    // Fest auf 10:10 gestellt; die Landmarke braucht keine laufende Animation.
    hand(face, 'Stundenzeiger', (10 + 10 / 60) * Math.PI / 6, 0.62, 0.105, 0.828);
    hand(face, 'Minutenzeiger', 10 * Math.PI / 30, 0.91, 0.068, 0.861);
    disc(face, 'Zeigernabe', brightBrass, 0.12, 0.045, 0, dialY, 0.892);

    for (const side of [-1, 1]) {
      box(face, 'Äußere Messingrippe', brass, 0.14, 2.48, 0.1,
        side * 1.19, 1.8, 0.61);
      box(face, 'Innere Messingrippe', brightBrass, 0.045, 1.92, 0.06,
        side * 1.01, 1.71, 0.615);
    }

    box(face, 'Rahmen des Stempelschlitzes', brass, 1.34, 0.25, 0.16,
      0, 2.74, 0.63);
    box(face, 'Dunkler Stempelschlitz', ink, 1.08, 0.09, 0.03,
      0, 2.75, 0.719);
    box(face, 'Papierauflage', brightBrass, 1.19, 0.045, 0.19,
      0, 2.65, 0.666);

    // Das runde Stationszeichen bleibt auch ohne Farberkennung lesbar.
    const badgeY = 1.64;
    box(face, 'Schildfeld', stone, 1.76, 1.64, 0.1, 0, badgeY, 0.617);
    disc(face, 'Träger des Westzeichens', brass, 0.69, 0.09, 0, badgeY, 0.696);
    disc(face, 'Dunkles Zeichenfeld', ink, 0.615, 0.055, 0, badgeY, 0.746);
    disc(face, 'Rundes Westzeichen', ivory, 0.38, 0.037, 0, badgeY, 0.784);
  }

  addFace('Südseite', 0);
  addFace('Nordseite', Math.PI);

  return group;
}
window.SIEGELBANK_ASSETS.stempeluhr = createSiegbankStempeluhr;
})();

// ---- messinggitter.js (createSiegbankMessinggitter) ----
(function () {
'use strict';
const THREE = window.THREE;
/**
 * Siegelbank, Baustein 12: Messinggitter.
 * Außenmaße: 8 × 0,5 × 3,5 m (Breite × Tiefe × Höhe).
 * Der lokale Ursprung liegt mittig auf der Unterkante. Beide Seiten
 * sind gleich gestaltet; die Drehung erfolgt bei der Platzierung.
 */
function createSiegbankMessinggitter(variant = 'a') {
  const group = new THREE.Group();
  group.name = 'siegbank-messinggitter';

  const patiniert = variant === 'b';
  const stein = new THREE.MeshStandardMaterial({
    color: patiniert ? 0x34302b : 0x262422,
    roughness: 0.76,
  });
  const dunklesMessing = new THREE.MeshStandardMaterial({
    color: patiniert ? 0x67573b : 0x85602f,
    metalness: 0.66,
    roughness: patiniert ? 0.57 : 0.39,
  });
  const messing = new THREE.MeshStandardMaterial({
    color: patiniert ? 0x9b895d : 0xc59b50,
    metalness: 0.68,
    roughness: patiniert ? 0.49 : 0.32,
  });

  const sockel = new THREE.Group();
  sockel.name = 'massiver-sockel';
  group.add(sockel);

  const gitter = new THREE.Group();
  gitter.name = 'ziergitter';
  group.add(gitter);

  // Nur der Sockel zählt als Deckung. Die Angaben sind im lokalen Raum
  // des Moduls und können beim Platzieren ins Physiksystem übernommen werden.
  group.userData.colliders = [
    { type: 'box', center: [0, 0.6, 0], size: [8, 1.2, 0.5] },
  ];

  const wuerfel = new THREE.BoxGeometry(1, 1, 1);
  const keinStrahlentreffer = () => {};

  function mesh(parent, name, geometry, material) {
    const objekt = new THREE.Mesh(geometry, material);
    objekt.name = name;
    objekt.castShadow = true;
    objekt.receiveShadow = true;
    if (parent === gitter) objekt.raycast = keinStrahlentreffer;
    parent.add(objekt);
    return objekt;
  }

  function quader(parent, name, material, breite, hoehe, tiefe, x, y) {
    const objekt = mesh(parent, name, wuerfel, material);
    objekt.scale.set(breite, hoehe, tiefe);
    objekt.position.set(x, y, 0);
    return objekt;
  }

  // Durchgehender Sockel von y = 0 bis y = 1,2.
  quader(sockel, 'fussleiste', dunklesMessing, 8, 0.12, 0.5, 0, 0.06);
  quader(sockel, 'steinkorpus', stein, 8, 0.94, 0.5, 0, 0.59);
  quader(sockel, 'abschlussband', dunklesMessing, 8, 0.04, 0.5, 0, 1.08);
  quader(sockel, 'schalterkante', messing, 8, 0.10, 0.5, 0, 1.15);

  quader(gitter, 'unterer-rahmen', dunklesMessing, 8, 0.12, 0.28, 0, 1.26);
  quader(gitter, 'linker-rahmenpfosten', messing, 0.20, 1.83, 0.28, -3.90, 2.235);
  quader(gitter, 'rechter-rahmenpfosten', messing, 0.20, 1.83, 0.28, 3.90, 2.235);

  // Gestufter Art-déco-Abschluss; die oberste Kante liegt auf y = 3,5.
  quader(gitter, 'kopfriegel', dunklesMessing, 8, 0.12, 0.28, 0, 3.21);
  quader(gitter, 'kronenstufe', messing, 7.78, 0.08, 0.25, 0, 3.31);
  quader(gitter, 'kronenleiste', dunklesMessing, 7.50, 0.15, 0.22, 0, 3.425);

  // Die Zwischenräume bleiben offen; nur schmale Stäbe füllen den Rahmen.
  const stabpositionen = [0.72, 1.04, 1.36, 1.68, 2.00, 2.32, 2.64, 2.96, 3.28, 3.60];

  for (const seite of [-1, 1]) {
    const richtung = seite < 0 ? 'links' : 'rechts';

    for (let i = 0; i < stabpositionen.length; i += 1) {
      const x = seite * stabpositionen[i];
      const feldpfosten = i === 2 || i === 6;
      const name = `${richtung}-${i + 1}`;

      quader(
        gitter,
        `${feldpfosten ? 'feldpfosten' : 'zierstab'}-${name}`,
        feldpfosten ? dunklesMessing : messing,
        feldpfosten ? 0.10 : 0.045,
        1.83,
        feldpfosten ? 0.16 : 0.085,
        x,
        2.235,
      );

      if (feldpfosten) {
        quader(gitter, `manschette-unten-${name}`, messing, 0.14, 0.07, 0.19, x, 1.49);
        quader(gitter, `manschette-oben-${name}`, messing, 0.14, 0.07, 0.19, x, 2.98);
      }
    }
  }

  // Das rautenförmige Stationszeichen ist von beiden Bedienseiten sichtbar.
  const raute = new THREE.Shape();
  raute.moveTo(0, 0.58);
  raute.lineTo(-0.56, 0);
  raute.lineTo(0, -0.58);
  raute.lineTo(0.56, 0);
  raute.closePath();

  const aussparung = new THREE.Path();
  aussparung.moveTo(0, 0.44);
  aussparung.lineTo(0.42, 0);
  aussparung.lineTo(0, -0.44);
  aussparung.lineTo(-0.42, 0);
  aussparung.closePath();
  raute.holes.push(aussparung);

  const rautenGeometrie = new THREE.ExtrudeGeometry(raute, {
    depth: 0.12,
    bevelEnabled: false,
  });
  rautenGeometrie.translate(0, 0, -0.06);

  const stationszeichen = mesh(gitter, 'stationszeichen-raute', rautenGeometrie, messing);
  stationszeichen.position.y = 2.235;

  // Die Halter greifen knapp über die Spitzen; die Rautenmitte bleibt frei.
  quader(gitter, 'rautenhalter-unten', dunklesMessing, 0.07, 0.33, 0.085, 0, 1.485);
  quader(gitter, 'rautenhalter-oben', dunklesMessing, 0.07, 0.33, 0.085, 0, 2.985);

  return group;
}
window.SIEGELBANK_ASSETS.messinggitter = createSiegbankMessinggitter;
})();

// ---- zahlentafel.js (createSiegbankZahlentafel) ----
(function () {
'use strict';
const THREE = window.THREE;
function createSiegbankZahlentafel(variant = 'a') {
  const board = new THREE.Group();
  board.name = 'siegbank-zahlentafel';
  board.userData.collidable = false;

  const material = (color, roughness, metalness = 0) =>
    new THREE.MeshStandardMaterial({ color, roughness, metalness });

  const casing = material(0x18191c, 0.44, 0.5);
  const enamel = material(0x08090b, 0.76);
  const flap = material(0x202124, 0.65);
  const seam = material(0x0c0d0f, 0.85);
  const brass = material(0x9c7844, 0.38, 0.65);
  const ivory = material(0xe0d7bf, 0.64);
  const badge = new THREE.MeshStandardMaterial({
    color: 0xf1e1b9,
    emissive: 0x8b7041,
    emissiveIntensity: 0.28,
    roughness: 0.54,
  });

  function box(parent, name, mat, width, height, depth, x, y, z) {
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(width, height, depth), mat);
    mesh.name = name;
    mesh.position.set(x, y, z);
    parent.add(mesh);
    return mesh;
  }

  // 7 × 0,5 × 2,5 m: Der Korpus reicht von y = 4 bis y = 6,5.
  // Die Schraubenköpfe schließen bei z = ±0,25 ab. Kein Physikkörper.
  box(board, 'Korpus', casing, 7, 2.5, 0.4, 0, 5.25, 0);

  function hexagon(path, radius, direction) {
    for (let i = 0; i < 6; i += 1) {
      const angle = Math.PI / 2 + direction * i * Math.PI / 3;
      const x = radius * Math.cos(angle);
      const y = radius * Math.sin(angle);
      if (i === 0) path.moveTo(x, y);
      else path.lineTo(x, y);
    }
    path.closePath();
    return path;
  }

  const outline = hexagon(new THREE.Shape(), 0.73, 1);
  outline.holes.push(hexagon(new THREE.Path(), 0.58, -1));
  const hexGeometry = new THREE.ShapeGeometry(outline);
  const screwGeometry = new THREE.CylinderGeometry(0.043, 0.043, 0.02, 12);

  // Segmente: oben, rechts oben, rechts unten, unten, links unten, links oben, Mitte.
  const segments = [
    [0, 0.29, 0.24, 0.044],
    [0.146, 0.145, 0.044, 0.22],
    [0.146, -0.145, 0.044, 0.22],
    [0, -0.29, 0.24, 0.044],
    [-0.146, -0.145, 0.044, 0.22],
    [-0.146, 0.145, 0.044, 0.22],
    [0, 0, 0.24, 0.044],
  ];
  const digitSegments = [
    '012345', '12', '01346', '01236', '1256',
    '02356', '023456', '012', '0123456', '012356',
  ];
  const segmentGeometries = segments.map(([, , width, height]) =>
    new THREE.PlaneGeometry(width, height)
  );
  const numbers = variant === 'b' ? ['07', '14'] : ['04', '14'];

  function addNumber(face, text, centerX) {
    for (let i = 0; i < text.length; i += 1) {
      const digit = text[i];
      const x = centerX + (i - (text.length - 1) / 2) * 0.53;
      box(face, `Klappe ${digit}`, flap, 0.49, 0.89, 0.016, x, 0, 0.023);
      for (const key of digitSegments[Number(digit)]) {
        const index = Number(key);
        const [dx, dy] = segments[index];
        const glyph = new THREE.Mesh(segmentGeometries[index], ivory);
        glyph.position.set(x + dx, dy, 0.033);
        face.add(glyph);
      }
      box(face, 'Klappenspalt', seam, 0.49, 0.012, 0.002, x, 0, 0.035);
    }
  }

  function addFace(name, direction) {
    const face = new THREE.Group();
    face.name = name;
    face.position.set(0, 5.25, direction * 0.2);
    face.rotation.y = direction < 0 ? Math.PI : 0;
    board.add(face);

    box(face, 'Schwarze Emailletafel', enamel, 6.77, 2.27, 0.012, 0, 0, 0.006);
    for (const y of [-1.045, 1.045]) {
      box(face, 'Waagerechte Messingleiste', brass, 6.51, 0.045, 0.018, 0, y, 0.025);
    }
    for (const x of [-3.2325, 3.2325]) {
      box(face, 'Senkrechte Messingleiste', brass, 0.045, 2.045, 0.018, x, 0, 0.025);
    }

    const symbol = new THREE.Mesh(hexGeometry, badge);
    symbol.name = 'Stationszeichen Ost';
    symbol.position.z = 0.038;
    face.add(symbol);

    addNumber(face, numbers[0], -1.9);
    addNumber(face, numbers[1], 1.9);

    for (const x of [-3.09, 3.09]) {
      for (const y of [-0.9, 0.9]) {
        const screw = new THREE.Mesh(screwGeometry, brass);
        screw.name = 'Schraubenkopf';
        screw.rotation.x = Math.PI / 2;
        screw.position.set(x, y, 0.04);
        face.add(screw);
      }
    }
  }

  addFace('Nordseite', -1);
  addFace('Südseite', 1);

  return board;
}
window.SIEGELBANK_ASSETS.zahlentafel = createSiegbankZahlentafel;
})();

// ---- ablauftafel.js (createSiegbankAblauftafel) ----
(function () {
'use strict';
const THREE = window.THREE;
const STATIONS = ['W', 'M', 'O'];

const PALETTES = {
  a: {
    case: 0x282320,
    frame: 0xad824b,
    trim: 0xd8b980,
    face: 0x101112,
    slot: 0x232321,
    edge: 0x62513a,
    symbol: 0xf7e8c7,
  },
  b: {
    case: 0x242628,
    frame: 0x8f7857,
    trim: 0xc4a97a,
    face: 0x101214,
    slot: 0x222426,
    edge: 0x5c5346,
    symbol: 0xf7e8c7,
  },
};

const LETTER_PATHS = {
  W: [[-0.09, 0.077], [-0.05, -0.077], [0, 0.008], [0.05, -0.077], [0.09, 0.077]],
  M: [[-0.08, -0.077], [-0.08, 0.077], [0, -0.012], [0.08, 0.077], [0.08, -0.077]],
  O: [
    [-0.08, -0.045], [-0.08, 0.045], [-0.048, 0.077], [0.048, 0.077],
    [0.08, 0.045], [0.08, -0.045], [0.048, -0.077], [-0.048, -0.077],
    [-0.08, -0.045],
  ],
};

function ignoreRaycast() {}

function strokeGeometry(path, width) {
  const half = width / 2;
  const shapes = [];

  for (let i = 1; i < path.length; i += 1) {
    const [x0, y0] = path[i - 1];
    const [x1, y1] = path[i];
    const length = Math.hypot(x1 - x0, y1 - y0);
    const ux = ((x1 - x0) / length) * half;
    const uy = ((y1 - y0) / length) * half;
    const nx = -uy;
    const ny = ux;
    const shape = new THREE.Shape();

    shape.moveTo(x0 - ux + nx, y0 - uy + ny);
    shape.lineTo(x0 - ux - nx, y0 - uy - ny);
    shape.lineTo(x1 + ux - nx, y1 + uy - ny);
    shape.lineTo(x1 + ux + nx, y1 + uy + ny);
    shape.closePath();
    shapes.push(shape);
  }

  return new THREE.ShapeGeometry(shapes);
}

/**
 * Ablauftafel für ein Foyer, 4 × 0,4 × 1,4 m (X × Z × Y).
 * Der Ursprung liegt mittig an der Unterkante; die Vorderseite zeigt nach +Z.
 * Beim Folgenwechsel auf beiden Instanzen setSequence(['W', 'M', 'O']) mit
 * der tatsächlich aktiven Folge aufrufen. Die Tafel erfasst keinen Fortschritt.
 */
function createSiegbankAblauftafel(variant = 'a') {
  const style = variant === 'b' ? 'b' : 'a';
  const colors = PALETTES[style];
  const board = new THREE.Group();
  board.name = 'Siegelbank · Ablauftafel';
  board.userData.variant = style;
  board.userData.collidable = false;

  const housing = new THREE.Group();
  housing.position.y = 0.7;
  board.add(housing);

  const materials = {
    case: new THREE.MeshStandardMaterial({
      color: colors.case, metalness: 0.18, roughness: 0.68,
    }),
    frame: new THREE.MeshStandardMaterial({
      color: colors.frame, metalness: 0.58, roughness: 0.4,
    }),
    trim: new THREE.MeshBasicMaterial({ color: colors.trim }),
    face: new THREE.MeshBasicMaterial({ color: colors.face }),
    slot: new THREE.MeshBasicMaterial({ color: colors.slot }),
    edge: new THREE.MeshBasicMaterial({ color: colors.edge }),
    symbol: new THREE.MeshBasicMaterial({ color: colors.symbol }),
  };

  const unitBox = new THREE.BoxGeometry(1, 1, 1);
  const unitPlane = new THREE.PlaneGeometry(1, 1);
  const radius = 0.23;
  const diamond = new THREE.PlaneGeometry(radius * Math.SQRT2, radius * Math.SQRT2);
  diamond.rotateZ(Math.PI / 4);

  const symbols = {
    W: new THREE.CircleGeometry(radius, 48),
    M: diamond,
    O: new THREE.CircleGeometry(radius, 6),
  };
  const letters = Object.fromEntries(
    STATIONS.map((id) => [id, strokeGeometry(LETTER_PATHS[id], 0.023)]),
  );
  const arrow = strokeGeometry(
    [[-0.043, 0.075], [0.037, 0], [-0.043, -0.075]],
    0.028,
  );

  function addMesh(parent, name, geometry, material, x, y, z) {
    const mesh = new THREE.Mesh(geometry, material);
    mesh.name = name;
    mesh.position.set(x, y, z);
    mesh.raycast = ignoreRaycast;
    parent.add(mesh);
    return mesh;
  }

  function box(name, x, y, width, height, depth, material) {
    const mesh = addMesh(housing, name, unitBox, material, x, y, 0);
    mesh.scale.set(width, height, depth);
    return mesh;
  }

  function panel(parent, name, x, y, z, width, height, material) {
    const mesh = addMesh(parent, name, unitPlane, material, x, y, z);
    mesh.scale.set(width, height, 1);
    return mesh;
  }

  box('Gehäuse', 0, 0, 3.84, 1.24, 0.34, materials.case);
  box('Messingrahmen oben', 0, 0.66, 4, 0.08, 0.4, materials.frame);
  box('Messingrahmen unten', 0, -0.66, 4, 0.08, 0.4, materials.frame);
  box('Messingrahmen links', -1.96, 0, 0.08, 1.24, 0.4, materials.frame);
  box('Messingrahmen rechts', 1.96, 0, 0.08, 1.24, 0.4, materials.frame);

  function createFace(name, rotation) {
    const face = new THREE.Group();
    face.name = name;
    face.rotation.y = rotation;
    housing.add(face);

    panel(face, 'Schwarze Tafelfläche', 0, 0, 0.171, 3.84, 1.24, materials.face);

    for (const side of [-1, 1]) {
      panel(face, 'Messinglinie', 0, side * 0.514, 0.179, 3.56, 0.013, materials.trim);
      panel(face, 'Zierlinie', 0, side * 0.555, 0.179, 3.72, 0.008, materials.edge);
      panel(face, 'Randstreifen', side * 1.745, 0, 0.18, 0.025, 0.79, materials.trim);
      panel(face, 'Äußerer Randstreifen', side * 1.816, 0, 0.18, 0.015, 0.9, materials.edge);
      addMesh(face, 'Leserichtung', arrow, materials.trim, side * 0.57, 0.085, 0.189);
    }

    return [-1.14, 0, 1.14].map((x, index) => {
      const slot = new THREE.Group();
      slot.name = `Folgenplatz ${index + 1}`;
      slot.position.x = x;
      face.add(slot);

      panel(slot, 'Feldrahmen', 0, 0, 0.18, 0.87, 0.88, materials.edge);
      panel(slot, 'Feld', 0, 0, 0.183, 0.837, 0.847, materials.slot);
      panel(slot, 'Trennlinie', 0, -0.17, 0.187, 0.47, 0.009, materials.trim);

      const symbol = addMesh(
        slot, 'Stationszeichen', symbols.W, materials.symbol, 0, 0.115, 0.192,
      );
      const label = addMesh(
        slot, 'Stationskürzel', letters.W, materials.symbol, 0, -0.291, 0.192,
      );
      return { symbol, label };
    });
  }

  const faces = [
    createFace('Vorderseite', 0),
    createFace('Rückseite', Math.PI),
  ];

  board.setSequence = function setSequence(sequence) {
    if (
      !Array.isArray(sequence) ||
      sequence.length !== STATIONS.length ||
      !STATIONS.every((id) => sequence.includes(id))
    ) {
      throw new TypeError('Die Siegelfolge muss W, M und O genau einmal enthalten.');
    }

    for (const slots of faces) {
      for (let i = 0; i < slots.length; i += 1) {
        const id = sequence[i];
        slots[i].symbol.geometry = symbols[id];
        slots[i].label.geometry = letters[id];
      }
    }

    board.userData.sequence = sequence.slice();
    return board;
  };

  return board.setSequence(STATIONS);
}
window.SIEGELBANK_ASSETS.ablauftafel = createSiegbankAblauftafel;
})();

// ---- tresortuer.js (createSiegelbankVaultDoor) ----
(function () {
'use strict';
const THREE = window.THREE;
// Deko: massive Art-déco-Tresortür in der Nord-/Südwand – geschlossener
// Panzerriegel mit Runddeckel, Speichenrad und Nietenkranz. 4,4 m hoch,
// 4,4 m breit, 0,7 m tief. Rostfreies Wand-Solid im Builder.
// Variante a = Messing auf Marmor, b = dunklere Bronze auf Marmor.
function createSiegelbankVaultDoor(variant = 'a') {
  const m = new THREE.Group();
  m.name = 'Siegelbank-Tresortuer';

  const marble = new THREE.MeshStandardMaterial({ color: 0xcfc4ad, roughness: 0.35 });
  marble.name = 'Tresortuer_Marmor';
  const steel = new THREE.MeshStandardMaterial({ color: 0x8d9298, roughness: 0.35, metalness: 0.9 });
  steel.name = 'Tresortuer_Panzerstahl';
  const brass = new THREE.MeshStandardMaterial({ color: variant === 'b' ? 0x93703f : 0xb08d57, roughness: 0.3, metalness: 0.85 });
  brass.name = 'Tresortuer_Messing';
  const brassDark = new THREE.MeshStandardMaterial({ color: 0x6e5330, roughness: 0.45, metalness: 0.8 });
  brassDark.name = 'Tresortuer_Bronze';

  function mesh(name, geometry, surface, parent, x, y, z) {
    const part = new THREE.Mesh(geometry, surface);
    part.name = name;
    part.position.set(x, y, z);
    part.castShadow = true;
    part.receiveShadow = true;
    (parent || m).add(part);
    return part;
  }

  // Marmorrahmen (Lintel + zwei Pfosten).
  mesh('Tuersturz', new THREE.BoxGeometry(4.4, 0.6, 0.7), marble, null, 0, 4.1, 0);
  mesh('Tuerpfosten', new THREE.BoxGeometry(0.6, 3.8, 0.7), marble, null, -1.9, 2.1, 0);
  mesh('Tuerpfosten', new THREE.BoxGeometry(0.6, 3.8, 0.7), marble, null, 1.9, 2.1, 0);
  // Treppenförmige Art-déco-Bekrönung.
  mesh('Bekroenung', new THREE.BoxGeometry(2.8, 0.35, 0.6), marble, null, 0, 4.55, 0);
  mesh('Bekroenungsspitze', new THREE.BoxGeometry(1.4, 0.3, 0.5), marble, null, 0, 4.85, 0);

  // Türblatt: Platte + großer Runddeckel.
  mesh('Tuerblatt', new THREE.BoxGeometry(3.2, 3.5, 0.35), steel, null, 0, 1.95, 0.18);
  mesh('Runddeckel', new THREE.CylinderGeometry(1.45, 1.45, 0.22, 24), steel, null, 0, 1.95, 0.42).rotation.x = Math.PI / 2;
  // Nietenkranz auf dem Deckel.
  for (let i = 0; i < 12; i++) {
    const a = i * (Math.PI * 2 / 12);
    mesh('Niete', new THREE.SphereGeometry(0.06, 8, 6), brassDark, null, Math.cos(a) * 1.28, 1.95 + Math.sin(a) * 1.28, 0.55);
  }
  // Speichenrad in der Mitte.
  mesh('Radnabe', new THREE.CylinderGeometry(0.18, 0.18, 0.14, 12), brass, null, 0, 1.95, 0.56).rotation.x = Math.PI / 2;
  for (let i = 0; i < 4; i++) {
    const a = i * (Math.PI / 4);
    mesh('Radspoke', new THREE.BoxGeometry(0.09, 1.0, 0.07), brass, null, Math.cos(a + Math.PI / 2) * 0.5, 1.95 + Math.sin(a + Math.PI / 2) * 0.5, 0.57).rotation.z = a;
  }
  // Schließbolzen oben/unten.
  mesh('Schliessbolzen', new THREE.BoxGeometry(0.3, 0.5, 0.2), brassDark, null, 0, 3.9, 0.3);
  mesh('Schliessbolzen', new THREE.BoxGeometry(0.3, 0.5, 0.2), brassDark, null, 0, 0.35, 0.3);
  // Scharnierbänder seitlich.
  mesh('Scharnier', new THREE.BoxGeometry(0.22, 1.0, 0.3), brassDark, null, -1.45, 2.9, 0.2);
  mesh('Scharnier', new THREE.BoxGeometry(0.22, 1.0, 0.3), brassDark, null, -1.45, 1.0, 0.2);
  mesh('Scharnier', new THREE.BoxGeometry(0.22, 1.0, 0.3), brassDark, null, 1.45, 2.9, 0.2);
  mesh('Scharnier', new THREE.BoxGeometry(0.22, 1.0, 0.3), brassDark, null, 1.45, 1.0, 0.2);

  return m;
}
window.SIEGELBANK_ASSETS.tresortuer = createSiegelbankVaultDoor;
})();

// ---- marmorbueste.js (createSiegelbankBust) ----
(function () {
'use strict';
const THREE = window.THREE;
// Deko: Marmorbüste auf hohem Sockel (Art-déco, stilisierter Kopf mit
// Wellenfrisur), 1,5 m hoch. Rostfreies lowCover-Solid im Builder.
// Variante a = heller Marmor, b = graugestreifter Marmor.
function createSiegelbankBust(variant = 'a') {
  const m = new THREE.Group();
  m.name = 'Siegelbank-Marmorbueste';

  const marble = new THREE.MeshStandardMaterial({ color: variant === 'b' ? 0xb4ada0 : 0xd8d2c4, roughness: 0.3 });
  marble.name = 'Bueste_Marmor';
  const marbleDark = new THREE.MeshStandardMaterial({ color: variant === 'b' ? 0x8b8375 : 0xa89f8e, roughness: 0.4 });
  marbleDark.name = 'Bueste_Sockel';
  const brass = new THREE.MeshStandardMaterial({ color: 0xb08d57, roughness: 0.3, metalness: 0.85 });
  brass.name = 'Bueste_Messing';

  function mesh(name, geometry, surface, parent, x, y, z) {
    const part = new THREE.Mesh(geometry, surface);
    part.name = name;
    part.position.set(x, y, z);
    part.castShadow = true;
    part.receiveShadow = true;
    (parent || m).add(part);
    return part;
  }

  // Sockel: Plinthe + Schaft + Deckplatte.
  mesh('Plinthe', new THREE.BoxGeometry(0.66, 0.14, 0.66), marbleDark, null, 0, 0.07, 0);
  mesh('Sockelschaft', new THREE.BoxGeometry(0.44, 0.72, 0.44), marbleDark, null, 0, 0.5, 0);
  mesh('Deckplatte', new THREE.BoxGeometry(0.56, 0.08, 0.56), marble, null, 0, 0.9, 0);
  // Messingring als Zierrand.
  mesh('Zierring', new THREE.BoxGeometry(0.48, 0.05, 0.48), brass, null, 0, 0.94, 0);

  // Büste: Schultern (abgeflachter Kegelstumpf) + Kopf + Hals.
  mesh('Schultern', new THREE.CylinderGeometry(0.14, 0.34, 0.26, 12), marble, null, 0, 1.05, 0);
  mesh('Hals', new THREE.CylinderGeometry(0.07, 0.09, 0.1, 10), marble, null, 0, 1.2, 0);
  mesh('Kopf', new THREE.SphereGeometry(0.17, 14, 12), marble, null, 0, 1.35, 0);
  // Stilisierte Wellenfrisur: drei flache Bögen.
  mesh('Frisur hinten', new THREE.SphereGeometry(0.15, 12, 10, 0, Math.PI * 2, 0, Math.PI / 2), marble, null, 0, 1.36, -0.03);
  mesh('Frisurschopf', new THREE.SphereGeometry(0.12, 12, 10), marble, null, 0, 1.42, -0.05);
  // Nasenandeutung.
  mesh('Nase', new THREE.ConeGeometry(0.03, 0.1, 6), marble, null, 0, 1.33, 0.16).rotation.x = Math.PI / 2;

  return m;
}
window.SIEGELBANK_ASSETS.marmorbueste = createSiegelbankBust;
})();

// ---- stehleuchte.js (createSiegelbankFloorLamp) ----
(function () {
'use strict';
const THREE = window.THREE;
// Deko: Art-déco-Stehleuchte (Torchère) mit Alabasterschale, 3,2 m hoch,
// Fuß 0,5² – schlank, kollisionsfrei (kein Solid). Warmweiße Schale mit
// Emissive statt neuem PointLight: Lichtkontrast über Material.
// Variante a = Messing, b = dunklere Bronze mit größerer Schale.
function createSiegelbankFloorLamp(variant = 'a') {
  const m = new THREE.Group();
  m.name = 'Siegelbank-Stehleuchte';

  const brass = new THREE.MeshStandardMaterial({ color: variant === 'b' ? 0x93703f : 0xb08d57, roughness: 0.28, metalness: 0.85 });
  brass.name = 'Leuchte_Messing';
  const brassDark = new THREE.MeshStandardMaterial({ color: 0x6e5330, roughness: 0.45, metalness: 0.8 });
  brassDark.name = 'Leuchte_Bronze';
  const alabaster = new THREE.MeshStandardMaterial({ color: 0xfff2da, roughness: 0.35, emissive: 0xffedc8, emissiveIntensity: 0.75, transparent: true, opacity: 0.9 });
  alabaster.name = 'Leuchte_Alabast';

  function mesh(name, geometry, surface, parent, x, y, z) {
    const part = new THREE.Mesh(geometry, surface);
    part.name = name;
    part.position.set(x, y, z);
    part.castShadow = true;
    part.receiveShadow = true;
    (parent || m).add(part);
    return part;
  }

  // Fuß: gestufte Basis.
  mesh('Fussplatte', new THREE.BoxGeometry(0.5, 0.06, 0.5), brassDark, null, 0, 0.03, 0);
  mesh('Fussstufe', new THREE.BoxGeometry(0.36, 0.07, 0.36), brass, null, 0, 0.09, 0);
  // Schaft: schlanke Säule mit zwei Ringen.
  mesh('Schaft', new THREE.CylinderGeometry(0.045, 0.06, 2.5, 10), brass, null, 0, 1.35, 0);
  mesh('Schafring', new THREE.CylinderGeometry(0.09, 0.09, 0.05, 10), brassDark, null, 0, 0.85, 0);
  mesh('Schafring', new THREE.CylinderGeometry(0.08, 0.08, 0.05, 10), brassDark, null, 0, 1.9, 0);
  // Kelchboden.
  const bowlR = variant === 'b' ? 0.4 : 0.34;
  mesh('Kelchboden', new THREE.CylinderGeometry(bowlR, 0.09, 0.12, 14), brass, null, 0, 2.68, 0);
  // Alabasterschale (leicht konisch, leuchtend).
  mesh('Alabasterschale', new THREE.CylinderGeometry(bowlR, bowlR * 0.72, 0.34, 14), alabaster, null, 0, 2.9, 0);
  // Deckelring + Fächerkranz als Art-déco-Abschluss.
  mesh('Deckelring', new THREE.TorusGeometry(bowlR * 0.7, 0.035, 8, 16), brassDark, null, 0, 3.08, 0).rotation.x = Math.PI / 2;
  for (let i = 0; i < 6; i++) {
    const a = i * (Math.PI * 2 / 6);
    mesh('Faecherblatt', new THREE.BoxGeometry(0.08, 0.22, 0.02), brass, null, Math.cos(a) * 0.16, 3.14, Math.sin(a) * 0.16).rotation.y = -a;
  }

  return m;
}
window.SIEGELBANK_ASSETS.stehleuchte = createSiegelbankFloorLamp;
})();

// ---- palmkube.js (createSiegelbankPlanter) ----
(function () {
'use strict';
const THREE = window.THREE;
// Deko: Messing-Kübelpflanze mit stilisierter Palme (Art-déco, fächernde
// Blätter aus gebogenen Flächen), 2,3 m hoch. Rostfreies niedriges Solid
// im Builder (hx/hz 0,55, top 0,95). Variante a = Palme, b = Farnwedel.
function createSiegelbankPlanter(variant = 'a') {
  const m = new THREE.Group();
  m.name = 'Siegelbank-Palmkube';

  const brass = new THREE.MeshStandardMaterial({ color: 0xb08d57, roughness: 0.3, metalness: 0.85 });
  brass.name = 'Kuebel_Messing';
  const brassDark = new THREE.MeshStandardMaterial({ color: 0x7d5f38, roughness: 0.45, metalness: 0.8 });
  brassDark.name = 'Kuebel_Bronze';
  const soil = new THREE.MeshStandardMaterial({ color: 0x3a2f24, roughness: 1.0 });
  soil.name = 'Kuebel_Erde';
  const leaf = new THREE.MeshStandardMaterial({ color: variant === 'b' ? 0x5d7a4a : 0x4a6b45, roughness: 0.7 });
  leaf.name = 'Kuebel_Laub';

  function mesh(name, geometry, surface, parent, x, y, z) {
    const part = new THREE.Mesh(geometry, surface);
    part.name = name;
    part.position.set(x, y, z);
    part.castShadow = true;
    part.receiveShadow = true;
    (parent || m).add(part);
    return part;
  }

  // Kübel: konisch mit Deckelrand und Fußring.
  mesh('Kuebelkoerper', new THREE.CylinderGeometry(0.46, 0.34, 0.75, 14), brass, null, 0, 0.42, 0);
  mesh('Kuebelrand', new THREE.CylinderGeometry(0.5, 0.5, 0.07, 14), brassDark, null, 0, 0.8, 0);
  mesh('Kuebelfuss', new THREE.CylinderGeometry(0.3, 0.36, 0.08, 12), brassDark, null, 0, 0.04, 0);
  // Zierrippen.
  for (let i = 0; i < 4; i++) {
    mesh('Zierrippe', new THREE.TorusGeometry(0.44, 0.015, 6, 18), brassDark, null, 0, 0.18 + i * 0.16, 0).rotation.x = Math.PI / 2;
  }
  // Erde.
  mesh('Erde', new THREE.CylinderGeometry(0.45, 0.45, 0.05, 14), soil, null, 0, 0.83, 0);

  // Stängel + fächernde Blätter.
  mesh('Staengel', new THREE.CylinderGeometry(0.035, 0.05, 1.2, 8), leaf, null, 0, 1.4, 0);
  const leaves = variant === 'b' ? 7 : 6;
  for (let i = 0; i < leaves; i++) {
    const a = i * (Math.PI * 2 / leaves);
    const leafMesh = mesh('Blatt', new THREE.BoxGeometry(0.1, 0.85, 0.02), leaf, null, Math.cos(a) * 0.32, 1.95, Math.sin(a) * 0.32);
    // Blätter stehen radial, leicht nach oben geneigt und gedreht.
    leafMesh.rotation.z = Math.cos(a) * -0.55 + 0.12;
    leafMesh.rotation.x = Math.sin(a) * 0.55;
    leafMesh.rotation.y = -a;
  }

  return m;
}
window.SIEGELBANK_ASSETS.palmkube = createSiegelbankPlanter;
})();

// ---- standuhr.js (createSiegelbankGrandfatherClock) ----
(function () {
'use strict';
const THREE = window.THREE;
// Deko: Art-déco-Standuhr (Gehäuse mit Zifferblatt und Pendel-Schlitz),
// 2,6 m hoch, 0,7 m breit. Rostfreies Solid im Builder (top 2,6).
// Variante a = Palisander mit Messing, b = Nussholz dunkler.
function createSiegelbankGrandfatherClock(variant = 'a') {
  const m = new THREE.Group();
  m.name = 'Siegelbank-Standuhr';

  const wood = new THREE.MeshStandardMaterial({ color: variant === 'b' ? 0x3f2c1e : 0x5b3f28, roughness: 0.6 });
  wood.name = 'Standuhr_Holz';
  const brass = new THREE.MeshStandardMaterial({ color: 0xb08d57, roughness: 0.3, metalness: 0.85 });
  brass.name = 'Standuhr_Messing';
  const face = new THREE.MeshStandardMaterial({ color: 0xf2ead6, roughness: 0.4 });
  face.name = 'Standuhr_Zifferblatt';
  const glass = new THREE.MeshStandardMaterial({ color: 0x2a2c30, roughness: 0.1, metalness: 0.3, transparent: true, opacity: 0.5 });
  glass.name = 'Standuhr_Glas';

  function mesh(name, geometry, surface, parent, x, y, z) {
    const part = new THREE.Mesh(geometry, surface);
    part.name = name;
    part.position.set(x, y, z);
    part.castShadow = true;
    part.receiveShadow = true;
    (parent || m).add(part);
    return part;
  }

  // Gehäuse: Sockel, Korpus, Kapitell.
  mesh('Sockel', new THREE.BoxGeometry(0.78, 0.16, 0.42), wood, null, 0, 0.08, 0);
  mesh('Korpus', new THREE.BoxGeometry(0.6, 1.9, 0.34), wood, null, 0, 1.1, 0);
  mesh('Kapitell', new THREE.BoxGeometry(0.7, 0.2, 0.4), wood, null, 0, 2.14, 0);
  mesh('Kapitellabschluss', new THREE.BoxGeometry(0.5, 0.12, 0.32), wood, null, 0, 2.3, 0);
  // Zinnenartige Art-déco-Aufsätze.
  mesh('Aufsatz', new THREE.BoxGeometry(0.1, 0.16, 0.26), wood, null, -0.18, 2.44, 0);
  mesh('Aufsatz', new THREE.BoxGeometry(0.1, 0.16, 0.26), wood, null, 0.18, 2.44, 0);

  // Zifferblatt mit Messingkranz.
  mesh('Blattrand', new THREE.CylinderGeometry(0.26, 0.26, 0.05, 18), brass, null, 0, 1.98, 0.18).rotation.x = Math.PI / 2;
  mesh('Zifferblatt', new THREE.CylinderGeometry(0.23, 0.23, 0.04, 18), face, null, 0, 1.98, 0.2).rotation.x = Math.PI / 2;
  // Zeiger.
  mesh('Zeiger gross', new THREE.BoxGeometry(0.03, 0.16, 0.015), brass, null, 0, 2.03, 0.225);
  mesh('Zeiger klein', new THREE.BoxGeometry(0.12, 0.025, 0.015), brass, null, 0.045, 1.98, 0.225).rotation.z = 0.5;
  // Uhrschlüssel-Ornament oben.
  mesh('Kranzornament', new THREE.SphereGeometry(0.06, 8, 6), brass, null, 0, 2.38, 0.12);

  // Pendelschlitz: Glasfront + sichtbares Pendel.
  mesh('Pendelfenster', new THREE.BoxGeometry(0.36, 1.3, 0.02), glass, null, 0, 1.1, 0.18);
  mesh('Pendelstange', new THREE.BoxGeometry(0.025, 0.95, 0.02), brass, null, 0, 1.05, 0.12);
  mesh('Pendellinse', new THREE.CylinderGeometry(0.12, 0.12, 0.03, 14), brass, null, 0, 0.62, 0.12).rotation.x = Math.PI / 2;

  return m;
}
window.SIEGELBANK_ASSETS.standuhr = createSiegelbankGrandfatherClock;
})();

// ---- schirmstaender.js (createSiegelbankUmbrellaStand) ----
(function () {
'use strict';
const THREE = window.THREE;
// Deko: Messing-Schirmständer mit Regenschirmen und Spazierstöcken
// (Art-déco, Zutrittshalle), 1,15 m hoch, 0,5². Komplett kollisionsfrei.
// Variante a = drei Schirme, b = zwei Schirme + zwei Stöcke.
function createSiegelbankUmbrellaStand(variant = 'a') {
  const m = new THREE.Group();
  m.name = 'Siegelbank-Schirmstaender';

  const brass = new THREE.MeshStandardMaterial({ color: 0xb08d57, roughness: 0.3, metalness: 0.85 });
  brass.name = 'Schirmstaender_Messing';
  const brassDark = new THREE.MeshStandardMaterial({ color: 0x7d5f38, roughness: 0.45, metalness: 0.8 });
  brassDark.name = 'Schirmstaender_Bronze';
  const clothA = new THREE.MeshStandardMaterial({ color: 0x4a5b66, roughness: 0.8 });
  clothA.name = 'Schirm_Stoff';
  const clothB = new THREE.MeshStandardMaterial({ color: 0x6b5a4a, roughness: 0.8 });
  clothB.name = 'Schirm_Stoff2';
  const wood = new THREE.MeshStandardMaterial({ color: 0x5b4632, roughness: 0.85 });
  wood.name = 'Schirmstaender_Holz';

  function mesh(name, geometry, surface, parent, x, y, z) {
    const part = new THREE.Mesh(geometry, surface);
    part.name = name;
    part.position.set(x, y, z);
    part.castShadow = true;
    part.receiveShadow = true;
    (parent || m).add(part);
    return part;
  }

  // Kübel: zylindrisch mit Rand und Fuß.
  mesh('Staenderkoerper', new THREE.CylinderGeometry(0.22, 0.19, 0.55, 14), brass, null, 0, 0.32, 0);
  mesh('Staenderrand', new THREE.TorusGeometry(0.23, 0.02, 8, 16), brassDark, null, 0, 0.6, 0).rotation.x = Math.PI / 2;
  mesh('Staenderfuss', new THREE.CylinderGeometry(0.26, 0.28, 0.06, 14), brassDark, null, 0, 0.03, 0);
  // Ziergurt.
  mesh('Ziergurt', new THREE.TorusGeometry(0.215, 0.012, 6, 16), brassDark, null, 0, 0.3, 0).rotation.x = Math.PI / 2;

  // Ein Schirm (Stab + Kegel) an Position (x, z, Neigung).
  function schirm(x, z, lean, surface) {
    const stab = mesh('Schirmstab', new THREE.CylinderGeometry(0.014, 0.014, 0.95, 6), brassDark, null, x, 0.55 + 0.12, z);
    stab.rotation.z = lean * 0.12;
    stab.rotation.x = lean * 0.05;
    mesh('Schirmschirm', new THREE.ConeGeometry(0.16, 0.14, 10), surface, null, x - lean * 0.1, 1.05, z);
    mesh('Schirmknauf', new THREE.SphereGeometry(0.025, 8, 6), brassDark, null, x + lean * 0.05, 1.03 + 0.45, z);
  }
  schirm(-0.08, 0.05, 1, clothA);
  schirm(0.07, -0.04, -1, clothB);
  if (variant === 'a') {
    schirm(0.0, -0.1, 0.6, clothA);
  } else {
    // Zwei Spazierstöcke.
    mesh('Stock', new THREE.CylinderGeometry(0.012, 0.012, 0.9, 6), wood, null, -0.02, 0.5, -0.12).rotation.z = 0.06;
    mesh('Stockgriff', new THREE.TorusGeometry(0.035, 0.012, 6, 10), brassDark, null, -0.05, 0.96, -0.12);
    mesh('Stock', new THREE.CylinderGeometry(0.012, 0.012, 0.9, 6), wood, null, 0.1, 0.5, 0.08).rotation.z = -0.05;
    mesh('Stockgriff', new THREE.TorusGeometry(0.035, 0.012, 6, 10), brassDark, null, 0.13, 0.96, 0.08);
  }

  return m;
}
window.SIEGELBANK_ASSETS.schirmstaender = createSiegelbankUmbrellaStand;
})();

window.SIEGELBANK_READY = true;
try { window.dispatchEvent(new Event('siegelbank-assets-ready')); } catch (_) {}
})(window);
