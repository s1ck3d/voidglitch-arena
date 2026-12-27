// AUTO-GENERIERT von Umgebung/assets/build-assets.mjs – nicht von Hand ändern.
// Klassisches Skript (kein ES-Modul): läuft unter http:// und file:///.
// Quelle: Models/js/lichtspiel/*.js (dort bleibt die Modul-Fassung bestehen).
(function (window) {
'use strict';
if (!window.THREE) { console.error('[Assets] THREE fehlt – three.min.js muss vorher geladen sein.'); return; }
window.LICHTSPIEL_ASSETS = {};
// ---- bodenkachel.js (createLichtspielFloorTile) ----
(function () {
'use strict';
const THREE = window.THREE;
const GRAPHITE = [41, 41, 44];
const STAGE_DUST = [204, 192, 169];

// 4 × 0,20 × 4 m (Breite × Höhe × Tiefe).
// X/Z sind zentriert; die Unterseite liegt bei y = 0, die Lauffläche bei y = 0,20.
const geometry = new THREE.BoxGeometry(4, 0.20, 4);
geometry.translate(0, 0.10, 0);

// Graphitboden mit feiner Struktur: dunkle Fuge am Kachelrand (4-m-Raster),
// weicher Abrieb in der Mitte, Wolken und einzelne helle Laufspuren. Die
// Farbwerte sind sRGB und liegen um das alte Graphit 0x29292c.
function makeGraphiteMap() {
  const N = 128;
  const data = new Uint8Array(N * N * 4);
  let seed = 0x51a7e;
  for (let y = 0; y < N; y++) {
    for (let x = 0; x < N; x++) {
      seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
      const r1 = (seed >>> 24) / 255;
      const u = x / (N - 1);
      const v = y / (N - 1);
      const edge = Math.min(u, v, 1 - u, 1 - v);
      const seam = edge < 0.014 ? -12 : 0;
      const du = Math.abs(u - 0.5) * 2;
      const dv = Math.abs(v - 0.5) * 2;
      const fall = 1 - 0.09 * du * du * du - 0.09 * dv * dv * dv;
      const cloud =
        3.4 * Math.sin(u * 9.1 + v * 4.3) +
        2.8 * Math.sin(v * 11.7 - u * 5.2) +
        3.6 * Math.cos(u * 17.3 - v * 13.1);
      const scuff = (r1 > 0.955 ? 14 : 0) + (r1 < 0.03 ? -7 : 0);
      const base = 45 * fall + cloud * 0.5 + seam + scuff + (r1 - 0.5) * 5;
      const i = (y * N + x) * 4;
      data[i] = Math.max(0, Math.min(255, Math.round(base + 1)));
      data[i + 1] = Math.max(0, Math.min(255, Math.round(base + 0.5)));
      data[i + 2] = Math.max(0, Math.min(255, Math.round(base + 2.5)));
      data[i + 3] = 255;
    }
  }
  const tex = new THREE.DataTexture(data, N, N, THREE.RGBAFormat);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.magFilter = THREE.LinearFilter;
  tex.minFilter = THREE.LinearMipmapLinearFilter;
  tex.generateMipmaps = true;
  tex.needsUpdate = true;
  return tex;
}

const graphiteMaterial = new THREE.MeshStandardMaterial({
  map: makeGraphiteMap(),
  roughness: 1,
  metalness: 0,
});

let dustyMaterials;

function getDustyMaterials() {
  if (dustyMaterials) return dustyMaterials;

  const size = 128;
  const pixels = new Uint8Array(size * size * 4);
  let seed = 731;

  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const u = x / (size - 1);
      const v = y / (size - 1);
      const edgeDistance = Math.min(u, v, 1 - u, 1 - v);

      // Der Staub läuft weich aus; die äußersten 0,20 m bleiben graphitfarben.
      const t = THREE.MathUtils.clamp((edgeDistance - 0.05) / 0.22, 0, 1);
      const fade = t * t * (3 - 2 * t);

      seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
      const grain = seed / 4294967296;
      const patches =
        0.30 +
        0.12 * Math.sin(21 * u + 9 * v) +
        0.10 * Math.sin(11 * v - 15 * u);
      const dust = fade * (patches + 0.38 * grain ** 5);

      const i = (y * size + x) * 4;
      for (let channel = 0; channel < 3; channel++) {
        pixels[i + channel] = Math.round(
          THREE.MathUtils.lerp(GRAPHITE[channel], STAGE_DUST[channel], dust),
        );
      }
      pixels[i + 3] = 255;
    }
  }

  const map = new THREE.DataTexture(pixels, size, size, THREE.RGBAFormat);
  map.colorSpace = THREE.SRGBColorSpace;
  map.magFilter = THREE.LinearFilter;
  map.minFilter = THREE.LinearMipmapLinearFilter;
  map.generateMipmaps = true;
  map.needsUpdate = true;

  const dustyTop = new THREE.MeshStandardMaterial({
    map,
    roughness: 1,
    metalness: 0,
  });

  // BoxGeometry: +X, -X, +Y, -Y, +Z, -Z. Nur die Oberseite trägt Staub.
  dustyMaterials = [
    graphiteMaterial, graphiteMaterial, dustyTop,
    graphiteMaterial, graphiteMaterial, graphiteMaterial,
  ];
  return dustyMaterials;
}

// Studioboden: nahtloser, ebener Unterbau für alle Wege.
// A: mattes Graphit. B: heller Bühnenstaub bei unveränderter Geometrie.
function createLichtspielFloorTile(variant = 'a') {
  const tile = new THREE.Mesh(
    geometry,
    variant === 'b' ? getDustyMaterials() : graphiteMaterial,
  );
  tile.name = 'Studioboden';
  tile.receiveShadow = true;
  return tile;
}
window.LICHTSPIEL_ASSETS.bodenkachel = createLichtspielFloorTile;
})();

// ---- studiowand.js (createLichtspielStudioWall) ----
(function () {
'use strict';
const THREE = window.THREE;
const WIDTH = 4;
const HEIGHT = 7;
const DEPTH = 0.6;
const PIXELS_PER_METER = 64;

const finishes = new Map();

function createWallFinish(acoustic) {
  const width = WIDTH * PIXELS_PER_METER;
  const height = HEIGHT * PIXELS_PER_METER;
  const pixels = new Uint8Array(width * height * 4);
  let seed = 0x10c17e1;

  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
      const grain = ((seed >>> 24) / 255 - 0.5) * 10;
      const mottling = 3 * Math.sin(x * 0.08 + y * 0.04)
        + 2 * Math.sin(y * 0.12 - x * 0.05);
      // Dunkle Wandflächen etwas angehoben (68/63/58 statt 49/46/44), damit
      // die Außenwände in der Dämmerung nicht in Schwarz absaufen; die
      // senkrechte Fuge zwischen den 4-m-Modulen bekommt eine leichte Kante.
      let r = 68;
      let g = 63;
      let b = 58;
      let shade = grain + mottling;
      if (x < 2 || x >= width - 2) shade -= 10;
      // Sockelstreifen am Wandfuß (Texturzeile 0 = unten) mit heller Kante.
      if (y >= height - 8) {
        r = 54; g = 49; b = 45;
      } else if (y === height - 9) {
        shade += 12;
      }

      if (acoustic && x >= 8 && x < width - 8 && y >= 8 && y < height - 8) {
        // Drei Spalten und sechs Reihen; Fugen und Lochung bleiben flach.
        const u = (x - 8) % 80;
        const v = (y - 8) % 72;
        if (u >= 2 && u < 78 && v >= 2 && v < 70) {
          // Gealtertes Akustikpanel: gedämpftes Elfenbein statt hellem Creme,
          // damit die Außenwände bei Nacht nicht wie Zebrastreifen wirken.
          r = 182;
          g = 168;
          b = 143;
          const edge = Math.min(u - 2, 77 - u, v - 2, 69 - v);
          if (edge < 2) shade += v >= 68 ? 14 : -17;

          const holeX = u % 6 - 3;
          const holeY = v % 6 - 3;
          if (edge >= 3 && holeX * holeX + holeY * holeY <= 1) shade -= 41;
        }
      }

      const i = (y * width + x) * 4;
      pixels[i] = r + shade;
      pixels[i + 1] = g + shade;
      pixels[i + 2] = b + shade;
      pixels[i + 3] = 255;
    }
  }

  const map = new THREE.DataTexture(pixels, width, height, THREE.RGBAFormat);
  map.colorSpace = THREE.SRGBColorSpace;
  map.magFilter = THREE.LinearFilter;
  map.minFilter = THREE.LinearMipmapLinearFilter;
  map.generateMipmaps = true;
  map.needsUpdate = true;

  return new THREE.MeshStandardMaterial({ map, roughness: 0.95 });
}

const edgeMaterial = new THREE.MeshStandardMaterial({
  color: 0x312e2c,
  roughness: 0.95,
});

function createLichtspielStudioWall(variant = 'a') {
  const acoustic = variant === 'b';
  if (!finishes.has(acoustic)) finishes.set(acoustic, createWallFinish(acoustic));
  const faceMaterial = finishes.get(acoustic);

  // Geschlossener Quader: Unterkante bei y = 0, Wandflächen bei z = ±0,30 m.
  const geometry = new THREE.BoxGeometry(WIDTH, HEIGHT, DEPTH);
  geometry.translate(0, HEIGHT / 2, 0);

  const wall = new THREE.Mesh(geometry, [
    edgeMaterial, edgeMaterial,
    edgeMaterial, edgeMaterial,
    faceMaterial, faceMaterial,
  ]);
  wall.name = 'LichtspielStudioWall';
  wall.castShadow = true;
  wall.receiveShadow = true;
  return wall;
}
window.LICHTSPIEL_ASSETS.studiowand = createLichtspielStudioWall;
})();

// ---- kulissenwand.js (createLichtspielSceneryWall) ----
(function () {
'use strict';
const THREE = window.THREE;
/**
 * Solides Kulissensegment: 8 × 3,8 × 0,5 m.
 * Der Ursprung liegt mittig an der Unterkante. Die Bühnenseite zeigt nach +Z.
 * Beide Varianten haben dieselbe geschlossene Wand und dieselben Außenmaße.
 */
function createLichtspielSceneryWall(variant = 'a') {
  const salon = variant === 'b';
  const wall = new THREE.Group();
  wall.name = 'Lichtspiel-Kulissensegment';

  const paint = (color) => new THREE.MeshStandardMaterial({
    color,
    roughness: 0.9,
  });

  function slab(name, material, x, y, width, height, zMin, zMax) {
    const mesh = new THREE.Mesh(
      new THREE.BoxGeometry(width, height, zMax - zMin),
      material,
    );
    mesh.name = name;
    mesh.position.set(x, y, (zMin + zMax) / 2);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    wall.add(mesh);
    return mesh;
  }

  // Rückwände lesbar, aber weiter gedämpft: hellere, ungestrichene Bretter
  // (wood), dunklere Rahmung (frame) und Mittelstreben (brace) als klare
  // Wertstufen; alle Matten teilen sich roughness 0.9 → ein Back-Bündel.
  const wood = paint(0xb5946e);
  const frame = paint(0x6f5540);
  const brace = paint(0x8c6f50);
  const seam = paint(0x94774f);   // Brettfugen (leicht dunkler als das Brett)
  const conduit = paint(0x4b423b); // Kabelkanal an der Rückseite
  const lampHousing = paint(0x2f2b29);
  const screw = paint(0x3b342e);
  const side = paint(0x453b33);
  const front = paint(salon ? 0x633941 : 0xa18b72);
  // Rückwandleuchte: kleines, gedämpft warmes Grundmaterial wie die Fenster
  // der Fernsilhouetten (kein eigenes Licht, kein zusätzlicher Draw-Call).
  const lampGlow = new THREE.MeshBasicMaterial({ color: 0xd9a468, fog: true });

  // Durchgehender Wandkörper: Fenster und Füllungen sind nur Dekor.
  slab('Wandkörper', [side, side, side, side, front, wood],
    0, 1.9, 8, 3.8, -0.15, 0.20);

  // Ungestrichene Rückseite zur Gasse, in beiden Varianten gleich.
  for (const y of [0.09, 3.71]) {
    slab('Querholz', frame, 0, y, 8, 0.18, -0.25, -0.15);
  }
  for (const x of [-3.91, 0, 3.91]) {
    slab('Ständer', frame, x, 1.9, 0.18, 3.44, -0.25, -0.15);
    for (const y of [0.34, 1.9, 3.46]) {
      slab('Schraubenkopf', screw, x, y, 0.045, 0.045, -0.25, -0.246);
    }
  }

  for (const direction of [-1, 1]) {
    const dx = direction * 3.48;
    const dy = 3.02;
    const strut = slab('Diagonalstrebe', brace, direction * 1.955, 1.9,
      Math.hypot(dx, dy), 0.14, -0.232, -0.15);
    strut.rotation.z = Math.atan2(dy, dx);
  }

  // Rückseite zur Gasse: Fachwerk-Struktur und Brettteilung. Alle Teile liegen
  // hinter/zwischen Ständern und Streben (z ≤ −0,15) und überlappen keine
  // Flächen (kein Z-Fighting): Mittelriegel bei −0,20, Fugen dicht am Brett.
  slab('Mittelriegel', frame, 0, 1.9, 7.64, 0.11, -0.20, -0.15);
  for (const x of [-1.95, 1.95]) {
    slab('Bundständer', frame, x, 1.9, 0.12, 3.44, -0.19, -0.15);
  }
  for (const y of [0.95, 2.85]) {
    slab('Brettfuge', seam, 0, y, 7.64, 0.026, -0.162, -0.15);
  }
  // Kabelkanal waagerecht über die Rückwand, Abzweig zur Leuchte am Mittelständer.
  slab('Kabelkanal', conduit, 0, 3.30, 7.64, 0.036, -0.178, -0.15);
  slab('Kabelkanal_Abzweig', conduit, 0.13, 3.14, 0.032, 0.32, -0.176, -0.15);
  // Rückwandleuchte (Röhrenlampe mit Schutzstab) am Mittelständer.
  slab('Rueckwandleuchte_Gehaeuse', lampHousing, 0, 2.98, 0.34, 0.15, -0.34, -0.25);
  slab('Rueckwandleuchte_Licht', lampGlow, 0, 2.98, 0.25, 0.085, -0.352, -0.34);
  slab('Rueckwandleuchte_Stab', lampHousing, 0, 2.98, 0.25, 0.02, -0.366, -0.352);

  if (salon) {
    const molding = paint(0xb78f6d);
    const inset = paint(0x402830);
    const panel = paint(0x79505a);

    slab('Sockelleiste', inset, 0, 0.12, 8, 0.24, 0.20, 0.25);
    slab('Brüstungsleiste', molding, 0, 1.12, 8, 0.10, 0.20, 0.25);
    slab('Kopfleiste', inset, 0, 3.70, 8, 0.20, 0.20, 0.25);

    for (const x of [-2.85, -0.95, 0.95, 2.85]) {
      for (const [y, height] of [[0.67, 0.60], [2.38, 2.08]]) {
        slab('Rahmen der Vertäfelung', molding,
          x, y, 1.58, height, 0.20, 0.223);
        slab('Schattenfuge', inset,
          x, y, 1.46, height - 0.12, 0.223, 0.227);
        slab('Kassettenfüllung', panel,
          x, y, 1.36, height - 0.22, 0.227, 0.24);
      }
    }
  } else {
    const base = paint(0x5e5146);
    const stone = paint(0xc9b69a);
    const window = paint(0x383b3d);
    const sash = paint(0x695d51);
    const joint = paint(0x83705f);

    slab('Steinsockel', base, 0, 0.38, 8, 0.76, 0.20, 0.23);
    slab('Sockelgesims', stone, 0, 0.80, 8, 0.08, 0.20, 0.25);
    slab('Dachgesims', stone, 0, 3.71, 8, 0.18, 0.20, 0.25);

    for (const x of [-2.55, 0, 2.55]) {
      slab('Fensterlaibung', stone, x, 2.25, 1.68, 1.98, 0.20, 0.222);
      slab('Dunkle Fensterscheibe', window, x, 2.25, 1.42, 1.70, 0.222, 0.228);
      slab('Fensterpfosten', sash, x, 2.25, 0.06, 1.70, 0.228, 0.245);
      for (const offset of [-0.37, 0.37]) {
        slab('Fenstersprosse', sash, x + offset, 2.44, 0.68, 0.06, 0.228, 0.245);
      }
      slab('Fensterbank', stone, x, 1.20, 1.88, 0.10, 0.20, 0.25);
    }

    for (const x of [-3.76, -1.27, 1.27, 3.76]) {
      for (const y of [1.50, 1.95, 2.40, 2.85, 3.30]) {
        slab('Putzfuge', joint, x, y, 0.42, 0.022, 0.20, 0.205);
      }
    }
  }

  return wall;
}
window.LICHTSPIEL_ASSETS.kulissenwand = createLichtspielSceneryWall;
})();

// ---- durchgangsrahmen.js (createLichtspielPassageFrame) ----
(function () {
'use strict';
const THREE = window.THREE;
function createLichtspielPassageFrame(variant = 'a') {
  const frame = new THREE.Group();
  frame.name = 'Lichtspiel-Durchgangsrahmen';

  const width = 4;
  const height = 3.5;
  const depth = 0.8;
  const clearWidth = 3.4;
  const lintelHeight = 0.55;
  const clearHeight = height - lintelHeight;
  const postWidth = (width - clearWidth) / 2;
  const lintelDepth = 0.76;

  const matte = (color) => new THREE.MeshStandardMaterial({ color, roughness: 0.85 });
  const graphite = matte(0x302c2b);
  const sepia = matte(0x78604b);
  const ivory = matte(0xeadbb9);

  function timber(w, h, d, x, y, material) {
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), material);
    mesh.position.set(x, y, 0);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    frame.add(mesh);
  }

  // Lokaler Ursprung: mittig in der Öffnung, auf Höhe des Bodens.
  const postX = (clearWidth + postWidth) / 2;
  timber(postWidth, clearHeight, depth, -postX, clearHeight / 2, graphite);
  timber(postWidth, clearHeight, depth, postX, clearHeight / 2, graphite);
  timber(width, lintelHeight, lintelDepth, 0, clearHeight + lintelHeight / 2, sepia);

  const sign = new THREE.Group();

  function panel(w, h, x, y, z, material) {
    const mesh = new THREE.Mesh(new THREE.PlaneGeometry(w, h), material);
    mesh.position.set(x, y, z);
    sign.add(mesh);
  }

  function silhouette(shape, z, material) {
    const mesh = new THREE.Mesh(new THREE.ShapeGeometry(shape), material);
    mesh.position.z = z;
    sign.add(mesh);
  }

  if (variant === 'b') {
    // Abwechselnde Stoffstreifen; der gewellte Saum bleibt vor dem Sturz.
    const fabric = [matte(0x702b3c), matte(0xad855f)];
    const stripeWidth = 0.27;
    const stripeCount = 12;
    const leftEdge = -(stripeCount * stripeWidth) / 2;

    for (let i = 0; i < stripeCount; i++) {
      const left = leftEdge + i * stripeWidth;
      const right = left + stripeWidth;
      const stripe = new THREE.Shape();
      stripe.moveTo(left, 0.18);
      stripe.lineTo(left, -0.12);
      stripe.quadraticCurveTo((left + right) / 2, -0.27, right, -0.12);
      stripe.lineTo(right, 0.18);
      stripe.closePath();
      silhouette(stripe, 0, fabric[i % fabric.length]);
    }
    panel(3.24, 0.028, 0, 0.166, 0.001, graphite);
  } else {
    // Filmklappe mit schrägen Streifen und der geometrisch gezeichneten Nummer 04.
    panel(1.14, 0.27, 0, -0.065, 0, graphite);
    panel(1.14, 0.11, 0, 0.14, 0, graphite);

    for (let i = 0; i < 6; i++) {
      const x = -0.54 + i * 0.18;
      const stripe = new THREE.Shape();
      stripe.moveTo(x, 0.085);
      stripe.lineTo(x + 0.09, 0.085);
      stripe.lineTo(x + 0.17, 0.195);
      stripe.lineTo(x + 0.08, 0.195);
      stripe.closePath();
      silhouette(stripe, 0.001, ivory);
    }

    const segments = {
      top:    [0, 0.078, 0.092, 0.018],
      middle: [0, 0, 0.092, 0.018],
      bottom: [0, -0.078, 0.092, 0.018],
      ul:     [-0.052, 0.039, 0.018, 0.062],
      ur:     [0.052, 0.039, 0.018, 0.062],
      ll:     [-0.052, -0.039, 0.018, 0.062],
      lr:     [0.052, -0.039, 0.018, 0.062],
    };

    function digit(centerX, strokes) {
      for (const stroke of strokes) {
        const [x, y, w, h] = segments[stroke];
        panel(w, h, centerX + x, -0.055 + y, 0.001, ivory);
      }
    }

    digit(-0.085, ['top', 'ul', 'ur', 'll', 'lr', 'bottom']);
    digit(0.085, ['ul', 'ur', 'middle', 'lr']);
  }

  sign.position.set(0, clearHeight + lintelHeight / 2, lintelDepth / 2 + 0.001);
  const reverse = sign.clone();
  reverse.position.z = -sign.position.z;
  reverse.rotation.y = Math.PI;
  frame.add(sign, reverse);

  return frame;
}
window.LICHTSPIEL_ASSETS.durchgangsrahmen = createLichtspielPassageFrame;
})();

// ---- spawnblende.js (createLichtspielSpawnScreen) ----
(function () {
'use strict';
const THREE = window.THREE;
function createLichtspielSpawnScreen(variant = 'a') {
  const mintDiamond = variant === 'b';
  const screen = new THREE.Group();
  screen.name = 'Lichtspiel-Spawn-Blende';

  // Lokale Maße: 8 × 2,8 × 0,6 m (im Level x ×2 → 16 m). Der Ursprung liegt
  // mittig an der Unterkante. +Z zeigt zur Arena, −Z zur Spawn-Seite.
  const width = 8;
  const height = 2.8;
  const depth = 0.6;
  const frameWidth = 0.12;
  const panelDepth = 0.56;
  const centerY = height / 2;

  const matte = (color) => new THREE.MeshStandardMaterial({
    color,
    roughness: 0.9,
  });

  const graphite = matte(0x29272a);
  const panel = matte(0x423b36);
  const seam = matte(0x312c2a);
  const ivory = matte(0xe4d5b8);
  const teamColor = matte(mintDiamond ? 0x79dfb6 : 0x2959df);
  // Messing und Eisen bleiben matt (gleiche Rauheit wie die übrigen Matten),
  // damit sie im Backen im selben Werkstoff-Bündel landen.
  const brass = matte(0xb28b57);
  const iron = matte(0x35302e);
  // Leuchtflächen: unbeleuchtetes warmes Grundmaterial (wie die Fenster der
  // Fernsilhouetten) – ruhig hell, ohne eigene Lichtquelle.
  const lensGlow = new THREE.MeshBasicMaterial({ color: 0xffe0b4, fog: true });
  const bulbGlow = new THREE.MeshBasicMaterial({ color: 0xe8b878, fog: true });

  function addMesh(parent, name, geometry, material, x, y, z) {
    const mesh = new THREE.Mesh(geometry, material);
    mesh.name = name;
    mesh.position.set(x || 0, y || 0, z || 0);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    parent.add(mesh);
    return mesh;
  }

  function addBox(parent, name, w, h, d, x, y, z, material) {
    return addMesh(parent, name, new THREE.BoxGeometry(w, h, d), material, x, y, z);
  }

  // --- Geschlossene Sichtwand mit Rahmen (unverändert in Maß und Lage) --------
  const innerWidth = width - 2 * frameWidth;
  const innerHeight = height - 2 * frameWidth;

  addBox(screen, 'Geschlossene Sichtfläche', innerWidth, innerHeight, panelDepth, 0, centerY, 0, panel);
  for (const side of [-1, 1]) {
    addBox(screen, 'Seitlicher Rahmen', frameWidth, height, depth,
      side * (width - frameWidth) / 2, centerY, 0, graphite);
    addBox(screen, 'Waagerechter Rahmen', innerWidth, frameWidth, depth,
      0, centerY + side * (height - frameWidth) / 2, 0, graphite);
  }

  const segments = mintDiamond ? 4 : 64;
  const outline = new THREE.CircleGeometry(mintDiamond ? 0.59 : 0.51, segments);
  const symbol = new THREE.CircleGeometry(mintDiamond ? 0.53 : 0.46, segments);
  const seamGeometry = new THREE.PlaneGeometry(0.018, innerHeight);

  // Das Teamsymbol ist von beiden Seiten sichtbar und bleibt im Maß des Rahmens.
  for (const side of [-1, 1]) {
    function addPaint(name, geometry, material, x, offset) {
      const mesh = new THREE.Mesh(geometry, material);
      mesh.name = name;
      mesh.position.set(x, centerY, side * (panelDepth / 2 + offset));
      mesh.rotation.y = side < 0 ? Math.PI : 0;
      mesh.receiveShadow = true;
      screen.add(mesh);
    }

    for (const x of [-2, 2]) {
      addPaint('Plattenstoß', seamGeometry, seam, x, 0.001);
    }
    addPaint('Elfenbeinkontur', outline, ivory, 0, 0.002);
    addPaint(mintDiamond ? 'Mintgrüne Raute' : 'Kobaltblauer Kreis',
      symbol, teamColor, 0, 0.003);
  }

  // --- Spawn-Seite (−Z): Messingleisten und Kastenlampen ----------------------
  // Gruppe in echten Weltmaßen (x wird vor dem ×2 des Builders halbiert).
  const face = new THREE.Group();
  face.name = 'Blenden-Front';
  face.scale.set(0.5, 1, 1);
  screen.add(face);
  // Weltbreite 16 m → x −8 … +8; Frontebene der Wand bei z = −0.28.
  const FACE_Z = -0.286;
  // Zwei Messingbänder rahmen die Sichtfläche.
  addBox(face, 'Messingband_oben', 15.0, 0.075, 0.024, 0, 2.30, FACE_Z, brass);
  addBox(face, 'Messingband_unten', 15.0, 0.075, 0.024, 0, 0.50, FACE_Z, brass);
  // Seitliche Messing-Pilaster neben den Kastenlampenreihen.
  for (const side of [-1, 1]) {
    addBox(face, 'Messingpilaster', 0.07, 1.72, 0.022, side * 6.86, 1.40, FACE_Z, brass);
  }
  // Kastenlampen-Reihe unter dem oberen Rahmen (11 Lämpchen).
  const bulbGeometry = new THREE.SphereGeometry(0.085, 8, 6);
  for (let i = 0; i < 11; i++) {
    addMesh(face, 'Kastenlampe_oben_' + i, bulbGeometry, bulbGlow, -7.0 + i * 1.4, 2.55, -0.275);
  }
  // Zwei kurze Lämpchen-Säulen an den Rändern (je 4).
  const smallBulb = new THREE.SphereGeometry(0.065, 8, 6);
  for (const side of [-1, 1]) {
    for (let i = 0; i < 4; i++) {
      addMesh(face, 'Kastenlampe_seite_' + side + '_' + i, smallBulb, bulbGlow,
        side * 7.26, 0.82 + i * 0.47, -0.275);
    }
  }

  // --- Krone über der Wand (Welt y 2,83 … 4,45 m): Traverse, Scheinwerfer ----
  const hero = new THREE.Group();
  hero.name = 'Blenden-Krone';
  hero.scale.set(0.5, 1, 1);
  screen.add(hero);

  // Traversenbalken auf der Oberkante (Weltbreite 16 m, 0,30 m hoch).
  addBox(hero, 'Traversenbalken', 15.8, 0.30, 0.44, 0, 2.98, 0, graphite);
  addBox(hero, 'Traversenband', 15.8, 0.05, 0.05, 0, 3.155, -0.285, brass);
  addBox(hero, 'Traversenband', 15.8, 0.05, 0.05, 0, 2.805, -0.285, brass);
  // Fachwerk-Streben auf der Spawn-Seite des Balkens.
  for (let i = 0; i < 12; i++) {
    const bx = -6.6 + i * 1.2;
    const strut = addBox(hero, 'Traversenstrebe_' + i, 0.05, 0.40, 0.03, bx, 2.98, -0.235, brass);
    strut.rotation.z = i % 2 === 0 ? 0.72 : -0.72;
  }
  // Eckpfosten oben (kleine Aufsätze an den Balkenenden).
  for (const side of [-1, 1]) {
    addBox(hero, 'Traversenpfosten', 0.16, 0.34, 0.16, side * 7.82, 3.22, 0, graphite);
    addMesh(hero, 'Traversenknauf', new THREE.SphereGeometry(0.09, 8, 6), brass, side * 7.82, 3.44, 0);
  }

  // Sonnen-Emblem in der Mitte (strahlt wie ein Filmstudio-Zeichen).
  const crest = new THREE.Group();
  crest.name = 'Sonnenemblem';
  crest.position.set(0, 3.74, -0.06);
  hero.add(crest);
  addBox(crest, 'Emblemhalter', 0.10, 0.34, 0.10, 0, -0.30, 0.02, graphite);
  const crestFace = addMesh(crest, 'Emblemring', new THREE.TorusGeometry(0.25, 0.038, 6, 20), brass, 0, 0, 0);
  crestFace.castShadow = false;
  const crestDisc = addMesh(crest, 'Emblemscheibe', new THREE.CircleGeometry(0.21, 20), lensGlow, 0, 0, -0.012);
  crestDisc.rotation.y = Math.PI;
  crestDisc.castShadow = false;
  crestDisc.receiveShadow = false;
  for (let k = 0; k < 8; k++) {
    const ang = (k * Math.PI) / 4;
    const ray = addBox(crest, 'Emblemstrahl_' + k, 0.055, k % 2 === 0 ? 0.26 : 0.20, 0.022,
      Math.sin(ang) * 0.46, Math.cos(ang) * 0.46, -0.02, brass);
    ray.rotation.z = -ang;
    ray.castShadow = false;
  }

  // Zwei große Atelier-Scheinwerfer (Fresnel-Trommel mit Flügeltüren), leicht
  // nach unten zur Spawn-Seite geneigt.
  function addStudioLamp(lx, tilt) {
    const lamp = new THREE.Group();
    lamp.name = 'Atelierscheinwerfer';
    lamp.position.set(lx, 3.78, -0.04);
    lamp.rotation.x = tilt; // negativ → Linse schaut zur Spawn-Seite leicht nach unten
    hero.add(lamp);

    // Fuß und Joch (Y-förmiger Bügel) auf dem Traversenbalken.
    addBox(lamp, 'Lampenfuß', 0.46, 0.10, 0.40, 0, -0.50, 0.06, graphite);
    addBox(lamp, 'Jochquer', 1.10, 0.07, 0.11, 0, -0.36, 0.06, iron);
    for (const s of [-1, 1]) {
      addBox(lamp, 'Jocharm_' + s, 0.065, 0.62, 0.12, s * 0.55, -0.08, 0.06, iron);
      const bolt = addMesh(lamp, 'Jochbolzen_' + s, new THREE.CylinderGeometry(0.075, 0.075, 0.08, 10), brass, s * 0.60, 0, 0.06);
      bolt.rotation.z = Math.PI / 2;
    }
    // Trommel (Achse entlang z), Rückdeckel, Frontring.
    const drum = addMesh(lamp, 'Lampentrommel', new THREE.CylinderGeometry(0.44, 0.44, 0.52, 20), graphite, 0, 0, 0.08);
    drum.rotation.x = Math.PI / 2;
    const rear = addMesh(lamp, 'Lampenruecken', new THREE.CylinderGeometry(0.30, 0.37, 0.14, 16), iron, 0, 0, 0.41);
    rear.rotation.x = Math.PI / 2;
    const ring = addMesh(lamp, 'Frontring', new THREE.TorusGeometry(0.44, 0.05, 6, 20), brass, 0, 0, -0.185);
    ring.castShadow = false;
    // Fresnel-Linse (leuchtet) mit Stufenringen.
    const lens = addMesh(lamp, 'Fresnellinse', new THREE.CircleGeometry(0.395, 24), lensGlow, 0, 0, -0.192);
    lens.rotation.y = Math.PI;
    lens.castShadow = false;
    lens.receiveShadow = false;
    for (const r of [0.16, 0.27, 0.36]) {
      const step = addMesh(lamp, 'Fresnelstufe_' + r, new THREE.TorusGeometry(r, 0.014, 4, 18), ivory, 0, 0, -0.198);
      step.castShadow = false;
    }
    // Flügeltüren (aufgeklappt, ca. 43°).
    const open = 0.75;
    const topPivot = new THREE.Group();
    topPivot.position.set(0, 0.44, -0.20);
    topPivot.rotation.x = -open;
    lamp.add(topPivot);
    addBox(topPivot, 'Fluegel_oben', 0.82, 0.32, 0.026, 0, 0.16, 0, graphite);
    const botPivot = new THREE.Group();
    botPivot.position.set(0, -0.44, -0.20);
    botPivot.rotation.x = open;
    lamp.add(botPivot);
    addBox(botPivot, 'Fluegel_unten', 0.82, 0.32, 0.026, 0, -0.16, 0, graphite);
    for (const s of [-1, 1]) {
      const sidePivot = new THREE.Group();
      sidePivot.position.set(s * 0.44, 0, -0.20);
      sidePivot.rotation.y = s * open;
      lamp.add(sidePivot);
      addBox(sidePivot, 'Fluegel_seite_' + s, 0.32, 0.82, 0.026, s * 0.16, 0, 0, graphite);
    }
    // Tragegriff oben am Gehäuse.
    const handle = addMesh(lamp, 'Tragebuegel', new THREE.TorusGeometry(0.12, 0.022, 5, 12, Math.PI), brass, 0, 0.46, 0.10);
    handle.castShadow = false;
    return lamp;
  }
  addStudioLamp(-2.7, -0.14);
  addStudioLamp(2.7, -0.14);

  return screen;
}
window.LICHTSPIEL_ASSETS.spawnblende = createLichtspielSpawnScreen;
})();

// ---- requisitenstapel.js (createLichtspielPropStack) ----
(function () {
'use strict';
const THREE = window.THREE;
// Lokales Maß: 2,4 × 1,3 × 1,4 m. Der Ursprung liegt auf Bodenhöhe.
const STACK = [
  { center: [-0.57, 0.37, 0], size: [1.26, 0.74, 1.40], cloth: 0xb6a488 },
  { center: [0.65, 0.32, 0.02], size: [1.10, 0.64, 1.32], cloth: 0x79565c },
  { center: [-0.60, 1.02, -0.04], size: [1.08, 0.56, 1.04], cloth: 0xc9b89b },
];

function createCrateTexture() {
  const size = 128;
  const pixels = new Uint8Array(size * size * 4);

  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const u = (x + 0.5) / size;
      const v = (y + 0.5) / size;
      const margin = Math.min(u, 1 - u, v, 1 - v);
      const frame = margin < 0.10;
      const brace = Math.abs(v - (0.16 + 0.68 * u)) < 0.045;
      const plank = Math.floor(v * 5);
      const joint = (v * 5) % 1 < 0.055;
      const grain = Math.sin(0.77 * y + 1.1 * Math.sin(x * 0.053))
        + 0.45 * Math.sin(2.03 * y + x * 0.017);
      const nail = Math.hypot(Math.min(u, 1 - u) - 0.052,
        Math.min(v, 1 - v) - 0.052) < 0.014;
      const stamp = u > 0.17 && u < 0.32 && v > 0.69 && v < 0.76;
      const stripe = stamp && Math.floor((u - 0.17) * 80) % 4 < 2;

      let color = [132 + plank * 3, 96 + plank * 2, 63 + plank * 2];
      let shade = 1 + grain * 0.035;
      if (frame || brace) {
        color = [106, 76, 51];
        if (margin > 0.083 && frame) shade *= 0.76;
      } else if (joint) {
        shade *= 0.55;
      }
      if (stamp) color = stripe ? [76, 64, 51] : [195, 175, 140];
      if (nail) color = [56, 53, 49];

      const i = 4 * (y * size + x);
      pixels[i] = Math.round(color[0] * shade);
      pixels[i + 1] = Math.round(color[1] * shade);
      pixels[i + 2] = Math.round(color[2] * shade);
      pixels[i + 3] = 255;
    }
  }

  const texture = new THREE.DataTexture(pixels, size, size, THREE.RGBAFormat);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.magFilter = THREE.LinearFilter;
  texture.minFilter = THREE.LinearMipmapLinearFilter;
  texture.generateMipmaps = true;
  texture.needsUpdate = true;
  return texture;
}

function createDrapedGeometry(size, fabric, phase) {
  const geometry = new THREE.BoxGeometry(...size, 36, 28, 36);
  const { position, normal, uv } = geometry.attributes;
  const colors = new Float32Array(position.count * 3);
  const color = new THREE.Color(fabric);

  for (let i = 0; i < position.count; i++) {
    const u = uv.getX(i);
    const v = uv.getY(i);
    const nx = normal.getX(i);
    const ny = normal.getY(i);
    const nz = normal.getZ(i);
    let shade = 1;

    if (ny >= 0) {
      const top = ny > 0;
      const fold = 0.5 + 0.5 * Math.cos(
        2 * Math.PI * (u * (top ? 3 : 5) + 0.24 * Math.sin(v * 5 + phase)),
      );
      // Die Falten liegen innerhalb der gemeinsamen Silhouette.
      const edge = Math.sin(Math.PI * u) * Math.sin(Math.PI * v);
      const inset = edge * (0.004 + (top ? 0.013 : 0.034) * fold ** 2);
      position.setXYZ(i,
        position.getX(i) - nx * inset,
        position.getY(i) - ny * inset,
        position.getZ(i) - nz * inset,
      );
      shade = 1.08 - edge * fold * 0.20;
      if (!top && v < 0.14) {
        shade *= 0.75 + 0.23 * Math.exp(-((v - 0.085) ** 2) / 0.0005);
      }
    }

    colors[3 * i] = color.r * shade;
    colors[3 * i + 1] = color.g * shade;
    colors[3 * i + 2] = color.b * shade;
  }

  geometry.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  geometry.computeVertexNormals();
  return geometry;
}

function createLichtspielPropStack(variant = 'a') {
  const draped = variant === 'b';
  const group = new THREE.Group();
  group.name = 'Lichtspiel – Requisitenstapel';

  const material = new THREE.MeshStandardMaterial(draped
    ? { vertexColors: true, roughness: 0.99 }
    : { map: createCrateTexture(), roughness: 0.88 });

  // Beide Varianten liefern dieselben lokalen Kollisionsboxen für die Deckung.
  group.userData.colliderBoxes = STACK.map(({ center, size }) => ({
    center: [...center],
    size: [...size],
  }));

  for (const [index, { center, size, cloth }] of STACK.entries()) {
    const geometry = draped
      ? createDrapedGeometry(size, cloth, index * 1.4)
      : new THREE.BoxGeometry(...size);
    const mesh = new THREE.Mesh(geometry, material);
    mesh.name = `${draped ? 'Verhülltes Möbel' : 'Transportkiste'} ${index + 1}`;
    mesh.position.set(...center);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    group.add(mesh);
  }

  return group;
}
window.LICHTSPIEL_ASSETS.requisitenstapel = createLichtspielPropStack;
})();

// ---- regengiebel.js (createLichtspielRainGables) ----
(function () {
'use strict';
const THREE = window.THREE;
function createLichtspielRainGables(variant = 'a') {
  const group = new THREE.Group();
  group.name = 'Lichtspiel – Regengiebel';

  // Wandrelief: 8 × 4,6 × 0,55 m. Ursprung unten mittig,
  // Rückseite bei z = -0,275, bemalte Seite zur Bühne (+Z).
  const darkWindows = variant === 'b';
  const backing = new THREE.MeshBasicMaterial({ color: 0x59504a });
  const frame = new THREE.MeshBasicMaterial({ color: 0x302a29 });

  function box(name, width, height, depth, x, y, z, material) {
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(width, height, depth), material);
    mesh.name = name;
    mesh.position.set(x, y, z);
    group.add(mesh);
  }

  box('Kulissenträger', 8, 4.6, 0.5, 0, 2.3, -0.025, backing);
  box('Rahmen unten', 8, 0.08, 0.05, 0, 0.04, 0.25, frame);
  box('Rahmen oben', 8, 0.08, 0.05, 0, 4.56, 0.25, frame);
  for (const x of [-3.96, 3.96]) {
    box('Rahmen seitlich', 0.08, 4.44, 0.05, x, 2.3, 0.25, frame);
  }

  // Die Malerei liegt in dünnen Schichten auf dem Träger.
  const layers = new Map();

  function paint(points, color, z) {
    const key = `${z}:${color}`;
    if (!layers.has(key)) layers.set(key, { color, z, shapes: [] });

    const shape = new THREE.Shape();
    shape.moveTo(...points[0]);
    for (let i = 1; i < points.length; i++) shape.lineTo(...points[i]);
    shape.closePath();
    layers.get(key).shapes.push(shape);
  }

  function rect(x, y, w, h, color, z) {
    paint([[x, y], [x + w, y], [x + w, y + h], [x, y + h]], color, z);
  }

  const glass = darkWindows ? 0x302c2c : 0xf4d38f;
  const muntin = darkWindows ? 0x5c5047 : 0x886c52;

  function window(x, y, w, h) {
    const arch = (left, bottom, width, height) => [
      [left, bottom], [left + width, bottom],
      [left + width, bottom + height * 0.72],
      [left + width * 0.82, bottom + height * 0.91],
      [left + width * 0.5, bottom + height],
      [left + width * 0.18, bottom + height * 0.91],
      [left, bottom + height * 0.72],
    ];

    paint(arch(x, y, w, h), 0x382f2c, 0.251);
    paint(arch(x + 0.035, y + 0.045, w - 0.07, h - 0.085), glass, 0.253);
    rect(x + w / 2 - 0.012, y + 0.045, 0.024, h - 0.085, muntin, 0.255);
    rect(x + 0.035, y + h * 0.48, w - 0.07, 0.022, muntin, 0.255);
    rect(x - 0.035, y - 0.04, w + 0.07, 0.04, 0xa38b70, 0.253);
  }

  const houses = [
    { left: -3.80, right: -2.06, eave: 2.93, peak: 3.83, color: 0x8d7662 },
    { left: -1.99, right: -0.25, eave: 3.15, peak: 4.38, color: 0xa0886c },
    { left: -0.18, right: 1.74, eave: 2.77, peak: 3.67, color: 0x796351 },
    { left: 1.81, right: 3.80, eave: 3.03, peak: 4.12, color: 0x937861 },
  ];

  for (const { left, right, eave, peak, color } of houses) {
    const center = (left + right) / 2;
    const width = right - left;
    paint([
      [left, 0.45], [right, 0.45], [right, eave],
      [center, peak], [left, eave],
    ], color, 0.237);
    paint([
      [left - 0.055, eave - 0.03], [center, peak + 0.045],
      [right + 0.055, eave - 0.03], [right - 0.07, eave - 0.07],
      [center, peak - 0.095], [left + 0.07, eave - 0.07],
    ], 0x403430, 0.245);

    rect(left, eave - 0.13, width, 0.055, 0xb0977a, 0.243);
    rect(left, 1.57, width, 0.045, 0xb0977a, 0.243);
    rect(left, 0.45, width, 0.17, 0x55453c, 0.243);

    for (const fraction of [0.28, 0.72]) {
      const x = left + width * fraction - 0.19;
      window(x, 0.84, 0.38, 0.55);
      window(x, 1.82, 0.38, 0.64);
    }
    window(center - 0.14, eave + 0.08, 0.28, 0.33);
  }

  rect(-3.91, 0.09, 7.82, 0.36, 0x49403d, 0.239);
  for (let i = 0; i < 17; i++) {
    const x = -3.80 + i * 0.445;
    const y = 0.15 + (i % 4) * 0.067;
    const length = 0.22 + (i % 3) * 0.10;
    paint([[x, y], [x + length, y + 0.012], [x + 0.06, y + 0.03]],
      i % 3 === 0 ? 0x8a7562 : 0x655850, 0.243);
  }

  for (const { color, z, shapes } of layers.values()) {
    const mesh = new THREE.Mesh(
      new THREE.ShapeGeometry(shapes),
      new THREE.MeshBasicMaterial({ color }),
    );
    mesh.position.z = z;
    group.add(mesh);
  }

  // 3D-Relief über der Malerei: vier Schornsteine mit Kappen ragen über die
  // Dächer und brechen die Silhouette der Giebelzeile (nur Grundfarben, damit
  // die Landmarke wie die Malerei unbeleuchtet bleibt).
  const stackMat = new THREE.MeshBasicMaterial({ color: 0x3a3231 });
  const capMat = new THREE.MeshBasicMaterial({ color: 0x6c5c52 });
  const stacks = [
    { x: 0.62, peak: 3.67, top: 4.34, w: 0.3 },
    { x: -3.08, peak: 3.83, top: 4.48, w: 0.32 },
    { x: -0.98, peak: 4.38, top: 5.02, w: 0.28 },
    { x: 2.9, peak: 4.12, top: 4.78, w: 0.32 },
  ];
  for (const s of stacks) {
    const bottom = s.peak - 0.35;
    const h = s.top - bottom;
    const stack = new THREE.Mesh(new THREE.BoxGeometry(s.w, h, 0.26), stackMat);
    stack.name = 'Schornstein';
    stack.position.set(s.x, bottom + h / 2, 0.14);
    group.add(stack);
    const cap = new THREE.Mesh(new THREE.BoxGeometry(s.w + 0.09, 0.07, 0.3), capMat);
    cap.name = 'Schornsteinkappe';
    cap.position.set(s.x, s.top + 0.035, 0.14);
    group.add(cap);
  }

  // Feste Pinselstriche: ein einziges Mesh, keine Partikel oder Animation.
  let seed = 0x4c494348;
  function random() {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 0x100000000;
  }

  const strokes = [];
  for (let i = 0; i < 155; i++) {
    const x = -3.87 + random() * 7.60;
    const y = 0.38 + random() * 4.08;
    const length = 0.10 + random() * 0.19;
    const dx = length * 0.42;
    const width = 0.006 + random() * 0.006;
    const stroke = new THREE.Shape();
    stroke.moveTo(x, y);
    stroke.lineTo(x + dx, y - length);
    stroke.lineTo(x + dx + width, y - length);
    stroke.lineTo(x + width, y);
    stroke.closePath();
    strokes.push(stroke);
  }

  const rain = new THREE.Mesh(
    new THREE.ShapeGeometry(strokes),
    new THREE.MeshBasicMaterial({
      color: 0xd2c5b5,
      transparent: true,
      opacity: 0.32,
      depthWrite: false,
    }),
  );
  rain.name = 'Gemalter Regen';
  rain.position.z = 0.265;
  group.add(rain);

  return group;
}
window.LICHTSPIEL_ASSETS.regengiebel = createLichtspielRainGables;
})();

// ---- salonfaecher.js (createLichtspielSalonFan) ----
(function () {
'use strict';
const THREE = window.THREE;
function createLichtspielSalonFan(variant = 'a') {
  const fan = new THREE.Group();
  fan.name = 'Lichtspiel – Salonfächer';

  // 8 × 4,6 × 0,55 m, Unterkante bei y = 0.
  // Die Rückseite liegt bei z = +0,275, das Relief zeigt nach −Z zur Bühne.
  const material = (color, roughness = 0.82, metalness = 0) =>
    new THREE.MeshStandardMaterial({ color, roughness, metalness });

  const graphite = material(0x292529);
  const sepia = material(0x45322e);
  const brass = material(0x9d7550, 0.53, 0.28);
  const wineLight = material(0x80293f);
  const wineDark = material(0x581629);
  const ivoryLight = material(0xf0dfbc);
  const ivoryDark = material(0xd7be96);

  function addMesh(geometry, surface, x = 0, y = 0, z = 0) {
    const mesh = new THREE.Mesh(geometry, surface);
    mesh.position.set(x, y, z);
    fan.add(mesh);
    return mesh;
  }

  function addBox(width, height, depth, surface, x, y, z) {
    return addMesh(new THREE.BoxGeometry(width, height, depth), surface, x, y, z);
  }

  addBox(8, 4.6, 0.2, graphite, 0, 2.3, 0.175);
  addBox(7.74, 4.34, 0.05, sepia, 0, 2.3, 0.05);

  for (const x of [-3.86, 3.86]) {
    addBox(0.04, 4.28, 0.025, brass, x, 2.3, 0.023);
  }
  for (const y of [0.14, 4.46]) {
    addBox(7.76, 0.04, 0.025, brass, 0, y, 0.023);
  }

  const pivotY = 0.72;
  const slatCount = 15;
  const subdivisions = 8;
  const halfAngle = THREE.MathUtils.degToRad(77);
  const radii = [0.085, 0.83, 1];
  const faces = [[], [], [], [], []];

  function slatPoint(slat, step, radius) {
    const across = step / subdivisions;
    const angle = -halfAngle + 2 * halfAngle * (slat + across) / slatCount;
    const ridge = 1 - Math.abs(2 * across - 1);

    return [
      3.65 * radius * Math.sin(angle),
      pivotY + 3.5 * radius * Math.cos(angle),
      -0.045 - 0.018 * radius - 0.126 * ridge * (0.55 + 0.45 * radius),
    ];
  }

  function quad(bucket, a, b, c, d) {
    faces[bucket].push(...a, ...b, ...c, ...a, ...c, ...d);
  }

  function closeEdge(a, b) {
    const back = ([x, y]) => [x, y, 0.027];
    quad(4, b, a, back(a), back(b));
  }

  for (let slat = 0; slat < slatCount; slat++) {
    for (let band = 0; band < radii.length - 1; band++) {
      for (let step = 0; step < subdivisions; step++) {
        const a = slatPoint(slat, step, radii[band]);
        const b = slatPoint(slat, step, radii[band + 1]);
        const c = slatPoint(slat, step + 1, radii[band + 1]);
        const d = slatPoint(slat, step + 1, radii[band]);
        const flank = step < subdivisions / 2 ? 0 : 1;

        quad(2 * band + flank, a, b, c, d);
        if (band === radii.length - 2) closeEdge(b, c);
        if (slat === 0 && step === 0) closeEdge(a, b);
        if (slat === slatCount - 1 && step === subdivisions - 1) closeEdge(c, d);
      }
    }
  }

  const geometry = new THREE.BufferGeometry();
  const positions = new Float32Array(faces.reduce((sum, bucket) => sum + bucket.length, 0));
  let offset = 0;
  for (let index = 0; index < faces.length; index++) {
    const bucket = faces[index];
    positions.set(bucket, offset);
    geometry.addGroup(offset / 3, bucket.length / 3, index);
    offset += bucket.length;
  }
  geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geometry.computeVertexNormals();

  const ivoryTips = variant === 'b';
  addMesh(geometry, [
    wineLight,
    wineDark,
    ivoryTips ? ivoryLight : wineLight,
    ivoryTips ? ivoryDark : wineDark,
    wineDark,
  ]);

  const pivot = addMesh(
    new THREE.CylinderGeometry(0.34, 0.34, 0.23, 32),
    brass, 0, pivotY, -0.095,
  );
  pivot.rotation.x = -Math.PI / 2;

  const cap = addMesh(
    new THREE.CylinderGeometry(0.19, 0.22, 0.065, 24),
    wineDark, 0, pivotY, -0.2425,
  );
  cap.rotation.x = -Math.PI / 2;

  // Kranzgesims und zwei Messing-Wandappliken mit warmen Kugeln: brechen das
  // flache Relief zur Bühne hin und geben der Landmarke ein eigenes Licht.
  addBox(8, 0.12, 0.14, graphite, 0, 4.6, -0.02);
  addBox(7.84, 0.05, 0.18, brass, 0, 4.5, -0.04);
  const sconceGlow = new THREE.MeshStandardMaterial({
    color: 0xffe6bf, emissive: 0xffb45e, emissiveIntensity: 1.0, roughness: 0.35,
  });
  sconceGlow.name = 'Salonfaecher_Wandleuchte';
  for (const x of [-3.35, 3.35]) {
    const plate = addMesh(new THREE.CylinderGeometry(0.16, 0.16, 0.045, 16), brass, x, 2.62, -0.005);
    plate.rotation.x = Math.PI / 2;
    plate.name = 'Applikplatte';
    addBox(0.05, 0.05, 0.32, brass, x, 2.62, -0.15).name = 'Applikarm';
    addMesh(new THREE.CylinderGeometry(0.12, 0.05, 0.1, 12), brass, x, 2.7, -0.31).name = 'Appliktasse';
    addMesh(new THREE.SphereGeometry(0.115, 14, 10), sconceGlow, x, 2.86, -0.31).name = 'Applikkugel';
  }
  fan.userData.pulse = [{ mat: sconceGlow, base: 1.0, amp: 0.16, speed: 1.9, phase: 0.4 }];

  return fan;
}
window.LICHTSPIEL_ASSETS.salonfaecher = createLichtspielSalonFan;
})();

// ---- haengeklappe.js (createLichtspielOverheadClapper) ----
(function () {
'use strict';
const THREE = window.THREE;
function createLichtspielOverheadClapper(variant = 'a') {
  const inverted = variant === 'b';
  const root = new THREE.Group();
  root.name = 'Lichtspiel-Hängeklappe';
  // Kartenmitte; lokales y = 0 ist die Unterkante.
  root.position.set(0, 4.8, 0);
  // Reines Szenenobjekt: nicht in die Laufkollision aufnehmen.
  root.userData.collidable = false;

  const material = (color) =>
    new THREE.MeshStandardMaterial({ color, roughness: 0.8 });

  const graphite = material(0x29282b);
  const ivory = material(0xf1e4c7);
  const board = inverted ? ivory : graphite;
  const clapper = inverted ? graphite : ivory;
  const inset = material(inverted ? 0xdfcfaf : 0x363338);
  const ink = material(inverted ? 0x60513f : 0xc5b89e);
  const brass = material(0xa68154);

  function box(parent, name, width, height, depth, x, y, z, finish) {
    const mesh = new THREE.Mesh(
      new THREE.BoxGeometry(width, height, depth),
      finish,
    );
    mesh.name = name;
    mesh.position.set(x, y, z);
    parent.add(mesh);
    return mesh;
  }

  // Außenmaß: 4 × 2 × 0,4 m. Beide Varianten nutzen dieselbe Geometrie.
  box(root, 'Tafel', 4, 1.47, 0.32, 0, 0.735, 0, board);
  box(root, 'Anschlagleiste', 4, 0.11, 0.4, 0, 1.525, 0, clapper);
  box(root, 'Schlagleiste', 4, 0.38, 0.38, 0, 1.81, 0, clapper);

  const stripe = new THREE.Shape();
  stripe.moveTo(0, 0);
  stripe.lineTo(0.25, 0);
  stripe.lineTo(0.47, 0.38);
  stripe.lineTo(0.22, 0.38);
  stripe.closePath();
  const stripeGeometry = new THREE.ShapeGeometry(stripe);

  // Das Motiv ist von der Nord- und der Südbühne aus zu erkennen.
  for (const rotation of [0, Math.PI]) {
    const face = new THREE.Group();
    face.rotation.y = rotation;
    root.add(face);

    box(face, 'Schreibfeld', 3.72, 1.19, 0.016, 0, 0.735, 0.168, inset);
    for (const y of [0.49, 0.87]) {
      box(face, 'Schreiblinie', 3.36, 0.018, 0.008, 0, y, 0.18, ink);
    }
    for (const x of [-0.62, 0.62]) {
      box(face, 'Feldteiler', 0.018, 0.38, 0.008, x, 0.68, 0.18, ink);
    }

    for (let i = 0; i < 6; i += 1) {
      const mark = new THREE.Mesh(stripeGeometry, board);
      mark.position.set(-1.4 + i * 0.55, 1.62, 0.194);
      face.add(mark);
    }

    box(face, 'Scharnierplatte', 0.25, 0.4, 0.012, -1.77, 1.7, 0.193, board);
    for (const y of [1.56, 1.84]) {
      const pin = new THREE.Mesh(
        new THREE.CircleGeometry(0.045, 16),
        brass,
      );
      pin.position.set(-1.77, y, 0.2);
      face.add(pin);
    }
  }

  return root;
}
window.LICHTSPIEL_ASSETS.haengeklappe = createLichtspielOverheadClapper;
})();

// ---- schienenmarke.js (createLichtspielCameraTrackMark) ----
(function () {
'use strict';
const THREE = window.THREE;
function createLichtspielCameraTrackMark(variant = 'a') {
  const width = 4;
  const height = 0.01;
  const depth = 0.8;
  const stroke = 0.08;

  const mark = new THREE.Group();
  mark.name = 'LichtspielCameraTrackMark';
  mark.userData.collidable = false;

  const paint = new THREE.MeshStandardMaterial({
    color: 0xa58b70,
    roughness: 1,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -1,
  });

  // Lokales y = 0 liegt auf der Bodenoberfläche. Die Zeichnung
  // schließt bündig ab; der Tiefenversatz verhindert Z-Fighting.
  function addStroke(name, geometry, x, z) {
    const mesh = new THREE.Mesh(geometry, paint);
    mesh.name = name;
    mesh.position.set(x, -height / 2, z);
    mesh.receiveShadow = true;
    mesh.userData.collidable = false;
    mark.add(mesh);
  }

  const rail = new THREE.BoxGeometry(width, height, stroke);
  const railZ = (depth - stroke) / 2;
  addStroke('Schienenlinie Nord', rail, 0, -railZ);
  addStroke('Schienenlinie Süd', rail, 0, railZ);

  if (variant === 'b') {
    const endStroke = new THREE.BoxGeometry(stroke, height, depth - 2 * stroke);
    addStroke('Endstrich', endStroke, (width - stroke) / 2, 0);
  }

  return mark;
}
window.LICHTSPIEL_ASSETS.schienenmarke = createLichtspielCameraTrackMark;
})();

// ---- atelierleuchte.js (createLichtspielStudioLamp) ----
(function () {
'use strict';
const THREE = window.THREE;
function createLichtspielStudioLamp(variant = 'a') {
  const lamp = new THREE.Group();
  lamp.name = 'Lichtspiel · Atelierleuchte';
  lamp.userData.collidable = false;

  const graphite = new THREE.MeshStandardMaterial({
    color: 0x302d2c,
    metalness: 0.55,
    roughness: 0.52,
  });
  const darkMetal = new THREE.MeshStandardMaterial({
    color: 0x1d1b1a,
    metalness: 0.48,
    roughness: 0.6,
  });
  const bronze = new THREE.MeshStandardMaterial({
    color: 0x7f6651,
    metalness: 0.63,
    roughness: 0.46,
  });
  const ivory = new THREE.MeshStandardMaterial({
    color: 0xffedd1,
    emissive: 0xffca87,
    emissiveIntensity: 0.42,
    roughness: 0.38,
  });

  function add(name, geometry, material, x = 0, y = 0, z = 0) {
    const mesh = new THREE.Mesh(geometry, material);
    mesh.name = name;
    mesh.position.set(x, y, z);
    lamp.add(mesh);
    return mesh;
  }

  // Each profile specifies height, half-width, half-depth, and corner cut.
  function loft(profiles) {
    const rings = profiles.map(([y, w, d, c]) => [
      [-w + c, y, -d], [w - c, y, -d],
      [w, y, -d + c], [w, y, d - c],
      [w - c, y, d], [-w + c, y, d],
      [-w, y, d - c], [-w, y, -d + c],
    ]);
    const positions = [];
    const triangle = (a, b, c) => positions.push(...a, ...b, ...c);
    const bottom = rings[0];
    const top = rings[rings.length - 1];
    const bottomCenter = [0, bottom[0][1], 0];
    const topCenter = [0, top[0][1], 0];

    for (let i = 0; i < 8; i++) {
      const j = (i + 1) % 8;
      triangle(bottomCenter, bottom[i], bottom[j]);
      triangle(topCenter, top[j], top[i]);
      for (let k = 1; k < rings.length; k++) {
        const lower = rings[k - 1];
        const upper = rings[k];
        triangle(lower[i], upper[i], upper[j]);
        triangle(lower[i], upper[j], lower[j]);
      }
    }

    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    geometry.computeVertexNormals();
    return geometry;
  }

  // The origin sits at the center of the underside. Envelope: 1.6 × 0.65 × 0.8 m.
  add('Elfenbein-Diffusor', loft([
    [0, 0.721, 0.321, 0.064],
    [0.032, 0.747, 0.347, 0.075],
  ]), ivory);
  add('Bördelrand', loft([
    [0.018, 0.776, 0.376, 0.084],
    [0.041, 0.800, 0.400, 0.096],
    [0.068, 0.800, 0.400, 0.096],
    [0.085, 0.783, 0.383, 0.092],
  ]), darkMetal);
  add('Schirm', loft([
    [0.085, 0.783, 0.383, 0.092],
    [0.370, 0.650, 0.250, 0.070],
    [0.405, 0.590, 0.215, 0.062],
  ]), graphite);

  if (variant !== 'b') {
    function ribProfile(y, relief) {
      const t = (y - 0.085) / (0.370 - 0.085);
      return [
        y,
        THREE.MathUtils.lerp(0.783, 0.650, t) + relief,
        THREE.MathUtils.lerp(0.383, 0.250, t) + relief,
        THREE.MathUtils.lerp(0.092, 0.070, t),
      ];
    }

    for (const y of [0.133, 0.197, 0.261, 0.325]) {
      add('Schirmrippe', loft([
        ribProfile(y - 0.012, -0.002),
        ribProfile(y - 0.005, 0.014),
        ribProfile(y + 0.005, 0.014),
        ribProfile(y + 0.012, -0.002),
      ]), graphite);
    }
  }

  add('Deckenplatte', new THREE.BoxGeometry(0.76, 0.05, 0.23), darkMetal, 0, 0.625, 0);
  const rod = new THREE.CylinderGeometry(0.018, 0.018, 0.20, 12);
  const socket = new THREE.CylinderGeometry(0.049, 0.061, 0.04, 16);
  for (const x of [-0.27, 0.27]) {
    add('Aufhängestange', rod, darkMetal, x, 0.514, 0);
    add('Aufhängungsfassung', socket, bronze, x, 0.418, 0);
  }

  return lamp;
}
window.LICHTSPIEL_ASSETS.atelierleuchte = createLichtspielStudioLamp;
})();

// ---- belichtungspult.js (createLichtspielExposureConsole) ----
(function () {
'use strict';
const THREE = window.THREE;
// Maße: 1,20 × 1,15 × 0,60 m. Der Sockel steht bei y = 0.
// Die Bedienseite zeigt nach +Z. Das Level platziert das Pult neben der Bedienmarke.
function createLichtspielExposureConsole(variant = 'a') {
  const consoleGroup = new THREE.Group();
  consoleGroup.name = 'LichtspielExposureConsole';

  const material = (color, roughness, metalness = 0) =>
    new THREE.MeshStandardMaterial({ color, roughness, metalness });

  const graphite = material(0x29282a, 0.82);
  const enamel = material(0x484140, 0.63);
  const brass = material(0x98734e, 0.48, 0.45);
  const ivory = material(0xe8d7b4, 0.74);
  const sepia = material(0x3e2c24, 0.65);
  const burgundy = material(0x662d3a, 0.7);

  function mesh(parent, geometry, surface, x, y, z) {
    const object = new THREE.Mesh(geometry, surface);
    object.position.set(x, y, z);
    object.castShadow = true;
    object.receiveShadow = true;
    parent.add(object);
    return object;
  }

  function box(parent, surface, w, h, d, x, y, z) {
    return mesh(parent, new THREE.BoxGeometry(w, h, d), surface, x, y, z);
  }

  function disc(parent, surface, radius, height, x, y, z, segments = 32) {
    return mesh(
      parent,
      new THREE.CylinderGeometry(radius, radius, height, segments),
      surface, x, y, z
    );
  }

  box(consoleGroup, graphite, 1.16, 0.09, 0.56, 0, 0.045, 0);
  box(consoleGroup, enamel, 1.08, 0.76, 0.49, 0, 0.46, 0);
  box(consoleGroup, graphite, 0.86, 0.49, 0.024, 0, 0.44, 0.246);
  box(consoleGroup, brass, 0.77, 0.025, 0.012, 0, 0.62, 0.261);

  const profile = new THREE.Shape();
  profile.moveTo(-0.30, 0.81);
  profile.lineTo(0.30, 0.81);
  profile.lineTo(0.30, 0.96);
  profile.lineTo(-0.30, 1.15);
  profile.closePath();

  const housing = new THREE.ExtrudeGeometry(profile, {
    depth: 1.20,
    bevelEnabled: false
  });
  housing.rotateY(-Math.PI / 2);
  housing.translate(0.60, 0, 0);
  mesh(consoleGroup, housing, enamel, 0, 0, 0);

  const panel = new THREE.Group();
  panel.position.y = 1.055;
  panel.rotation.x = Math.atan2(0.19, 0.60);
  consoleGroup.add(panel);

  for (const [index, x] of [-0.29, 0.29].entries()) {
    const z = -0.09;

    if (variant === 'b') {
      box(panel, brass, 0.25, 0.020, 0.20, x, 0.009, z);
      box(panel, sepia, 0.218, 0.010, 0.165, x, 0.020, z);
      for (let i = 0; i < 5; i++) {
        const height = 0.031 + i * 0.016;
        box(
          panel, i <= 1 + index ? ivory : brass, 0.020, 0.004, height,
          x + (i - 2) * 0.035, 0.027, z + 0.052 - height / 2
        );
      }
    } else {
      disc(panel, brass, 0.116, 0.020, x, 0.009, z);
      disc(panel, ivory, 0.101, 0.010, x, 0.020, z);
      for (let i = 0; i < 5; i++) {
        const angle = (i - 2) * Math.PI / 6;
        const tick = box(
          panel, sepia, 0.007, 0.004, 0.015,
          x + Math.sin(angle) * 0.077, 0.027, z - Math.cos(angle) * 0.077
        );
        tick.rotation.y = -angle;
      }
      const angle = index === 0 ? -0.34 : 0.48;
      const needle = box(
        panel, burgundy, 0.008, 0.004, 0.062,
        x + Math.sin(angle) * 0.031, 0.029, z - Math.cos(angle) * 0.031
      );
      needle.rotation.y = -angle;
      disc(panel, sepia, 0.012, 0.008, x, 0.030, z, 16);
    }

    disc(panel, brass, 0.043, 0.014, x, 0.006, 0.147, 24);
    disc(panel, burgundy, 0.032, 0.011, x, 0.016, 0.147, 24);
  }

  for (const x of [-0.52, 0.52]) {
    for (const z of [-0.23, 0.23]) {
      disc(panel, brass, 0.014, 0.007, x, 0.003, z, 12);
      box(panel, sepia, 0.014, 0.002, 0.003, x, 0.007, z);
    }
  }

  const badgeZ = 0.147;
  box(panel, brass, 0.23, 0.012, 0.098, 0, 0.005, badgeZ);
  box(panel, graphite, 0.214, 0.006, 0.082, 0, 0.012, badgeZ);

  const glyphs = {
    P: '110101110100100',
    0: '111101101101111',
    1: '010110010010111',
    2: '111001111100111',
    3: '111001111001111',
    4: '101101111001001',
    5: '111100111001111',
    6: '111100111101111',
    7: '111001010010010',
    8: '111101111101111',
    9: '111101111001111'
  };
  const pixels = new THREE.InstancedMesh(
    new THREE.BoxGeometry(0.011, 0.002, 0.011), ivory, 45
  );
  panel.add(pixels);
  const pixelTransform = new THREE.Matrix4();

  // Für die vier Standorte kann das Level die Kennungen P01 bis P04 vergeben.
  consoleGroup.userData.setConsoleId = (id) => {
    if (!Number.isInteger(id) || id < 1 || id > 99) {
      throw new RangeError('Die Pultnummer muss zwischen 1 und 99 liegen.');
    }

    const label = `P${String(id).padStart(2, '0')}`;
    let count = 0;
    for (let char = 0; char < label.length; char++) {
      const glyph = glyphs[label[char]];
      for (let cell = 0; cell < 15; cell++) {
        if (glyph[cell] !== '1') continue;
        pixelTransform.makeTranslation(
          (char - 1) * 0.052 + (cell % 3 - 1) * 0.013,
          0.017,
          badgeZ + (Math.floor(cell / 3) - 2) * 0.013
        );
        pixels.setMatrixAt(count++, pixelTransform);
      }
    }
    pixels.count = count;
    pixels.instanceMatrix.needsUpdate = true;
    pixels.computeBoundingSphere();
    consoleGroup.userData.consoleId = label;
  };

  consoleGroup.userData.setConsoleId(1);
  return consoleGroup;
}
window.LICHTSPIEL_ASSETS.belichtungspult = createLichtspielExposureConsole;
})();

// ---- belichtungsfeld.js (createLichtspielExposurePad) ----
(function () {
'use strict';
const THREE = window.THREE;
const OUTER_RADIUS = 1.3;
const FRAME_INNER_RADIUS = 1.16;
const HEIGHT = 0.02;
const SEGMENTS = 128;
const TAU = Math.PI * 2;

function createLichtspielExposurePad(variant = 'a') {
  const pad = new THREE.Group();
  pad.name = 'LichtspielExposurePad';
  pad.userData.collidable = false;
  pad.userData.interactionRadius = OUTER_RADIUS;

  function addMesh(name, geometry, color, y = 0) {
    const mesh = new THREE.Mesh(
      geometry,
      new THREE.MeshBasicMaterial({ color }),
    );
    mesh.name = name;
    mesh.rotation.x = -Math.PI / 2;
    mesh.position.y = y;
    mesh.userData.collidable = false;
    mesh.raycast = () => {};
    pad.add(mesh);
    return mesh;
  }

  const frame = new THREE.Shape();
  frame.absarc(0, 0, OUTER_RADIUS, 0, TAU, false);

  const opening = new THREE.Path();
  opening.absarc(0, 0, FRAME_INNER_RADIUS, 0, TAU, true);
  frame.holes.push(opening);

  if (variant === 'b') {
    for (let i = 0; i < 32; i += 1) {
      const angle = i * TAU / 32;
      const cos = Math.cos(angle);
      const sin = Math.sin(angle);
      const slot = new THREE.Path();
      const corners = [
        [1.205, -0.045],
        [1.205, 0.045],
        [1.255, 0.045],
        [1.255, -0.045],
      ];

      corners.forEach(([radial, tangent], index) => {
        const x = radial * cos - tangent * sin;
        const y = radial * sin + tangent * cos;
        if (index === 0) slot.moveTo(x, y);
        else slot.lineTo(x, y);
      });

      slot.closePath();
      frame.holes.push(slot);
    }
  }

  addMesh(
    'Filmrahmen',
    new THREE.ExtrudeGeometry(frame, {
      depth: HEIGHT,
      bevelEnabled: false,
      curveSegments: SEGMENTS / 2,
    }),
    0xfff4df,
  );

  addMesh(
    'Fortschrittsspur',
    new THREE.RingGeometry(0.98, 1.10, SEGMENTS),
    0x38343a,
    0.017,
  );

  const progressGeometry = new THREE.RingGeometry(
    1.00, 1.08, SEGMENTS, 1, Math.PI / 2, TAU,
  );
  const progressArc = addMesh(
    'Bedienfortschritt',
    progressGeometry,
    0xffcc78,
    0.019,
  );
  // Der Fortschrittsbogen startet bei −Z und wächst im Uhrzeigersinn.
  progressArc.scale.x = -1;

  // Der Aufrufer setzt den lokalen Bedienfortschritt auf einen Wert von 0 bis 1.
  pad.setProgress = (value) => {
    const progress = Number.isFinite(value) ? Math.min(1, Math.max(0, value)) : 0;
    const visibleSegments = Math.round(progress * SEGMENTS);
    progressGeometry.setDrawRange(0, visibleSegments * 6);
    progressArc.visible = visibleSegments > 0;
  };

  pad.setProgress(0);
  return pad;
}
window.LICHTSPIEL_ASSETS.belichtungsfeld = createLichtspielExposurePad;
})();

// ---- belichtungsanzeige.js (createLichtspielExposureDisplay) ----
(function () {
'use strict';
const THREE = window.THREE;
const GLYPHEN = {
  A: '25755', B: '65656', C: '34443', D: '65556', E: '74647',
  F: '74644', G: '34553', H: '55755', I: '72227', J: '11152',
  K: '55655', L: '44447', M: '57755', N: '57775', O: '25552',
  P: '65644', Q: '25573', R: '65655', S: '34216', T: '72222',
  U: '55557', V: '55552', W: '55775', X: '55255', Y: '55222',
  Z: '71247',
  0: '75557', 1: '26227', 2: '71247', 3: '71317', 4: '55711',
  5: '74617', 6: '74657', 7: '71122', 8: '75757', 9: '75717',
  '-': '00700', ' ': '00000', '?': '61202',
};

// Statische Teile desselben Materials zu EINEM Mesh verschmelzen (Position,
// Normale, UV, Index). Die Teile sind Rechtecke (auf 1×1-Ebene skaliert) oder
// Quader; ihre Matrizen werden direkt eingerechnet, damit das Ergebnis in
// Gruppenkoordinaten liegt.
function verschmelze(teile) {
  let verts = 0, inds = 0;
  for (const t of teile) {
    const g = t.geo;
    verts += g.attributes.position.count;
    inds += g.index ? g.index.count : g.attributes.position.count;
  }
  const P = new Float32Array(verts * 3);
  const N = new Float32Array(verts * 3);
  const U = new Float32Array(verts * 2);
  const I = verts > 65535 ? new Uint32Array(inds) : new Uint16Array(inds);
  const n3 = new THREE.Matrix3();
  const v = new THREE.Vector3();
  let vo = 0, io = 0;
  for (const t of teile) {
    const g = t.geo, m = t.matrix;
    const pos = g.attributes.position, nor = g.attributes.normal, uv = g.attributes.uv;
    n3.getNormalMatrix(m);
    for (let i = 0; i < pos.count; i++) {
      v.fromBufferAttribute(pos, i).applyMatrix4(m);
      P[(vo + i) * 3] = v.x; P[(vo + i) * 3 + 1] = v.y; P[(vo + i) * 3 + 2] = v.z;
      if (nor) v.fromBufferAttribute(nor, i).applyMatrix3(n3).normalize();
      else v.set(0, 0, 1);
      N[(vo + i) * 3] = v.x; N[(vo + i) * 3 + 1] = v.y; N[(vo + i) * 3 + 2] = v.z;
      U[(vo + i) * 2] = uv ? uv.getX(i) : 0;
      U[(vo + i) * 2 + 1] = uv ? uv.getY(i) : 0;
    }
    if (g.index) {
      for (let i = 0; i < g.index.count; i++) I[io + i] = g.index.getX(i) + vo;
      io += g.index.count;
    } else {
      for (let i = 0; i < pos.count; i++) I[io + i] = vo + i;
      io += pos.count;
    }
    vo += pos.count;
  }
  const out = new THREE.BufferGeometry();
  out.setAttribute('position', new THREE.BufferAttribute(P, 3));
  out.setAttribute('normal', new THREE.BufferAttribute(N, 3));
  out.setAttribute('uv', new THREE.BufferAttribute(U, 2));
  out.setIndex(new THREE.BufferAttribute(I, 1));
  out.computeBoundingBox();
  out.computeBoundingSphere();
  return out;
}

function verschiebung(x, y, z) {
  return new THREE.Matrix4().makeTranslation(x, y, z);
}

function rechteckMatrix(b, h, x, y, z) {
  return new THREE.Matrix4().makeScale(b, h, 1).setPosition(x, y, z);
}

function createLichtspielExposureDisplay(variant = 'a') {
  const gruppe = new THREE.Group();
  gruppe.name = 'Lichtspiel – Belichtungsanzeige';
  gruppe.userData.collidable = false;

  // 1,8 × 0,65 × 0,18 m, Ursprung mittig. Die Vorderseite (+Z) zur
  // Bedienmarke drehen und die Gruppe hoch über dem Lichtpult platzieren.
  const rahmen = new THREE.MeshStandardMaterial({
    color: variant === 'b' ? 0x353538 : 0xe9dfc7,
    roughness: 0.82,
  });
  const display = new THREE.MeshBasicMaterial({ color: 0x18181b });
  const weiss = new THREE.MeshBasicMaterial({ color: 0xfffaf0 });
  const inaktiv = new THREE.MeshBasicMaterial({ color: 0x3c3c42 });
  const kobalt = new THREE.MeshBasicMaterial({ color: 0x4b7bff });
  const mint = new THREE.MeshBasicMaterial({ color: 0x76e4ba });
  const flaeche = new THREE.PlaneGeometry(1, 1);

  // --- Rahmen: 5 Quader (Rückwand + 2 Leisten × 2 Seiten) → 1 Mesh ----------
  const rahmenTeile = [];
  function quader(b, h, t, x, y, z) {
    rahmenTeile.push({ geo: new THREE.BoxGeometry(b, h, t), matrix: verschiebung(x, y, z) });
  }
  quader(1.8, 0.65, 0.164, 0, 0, -0.008);
  for (const seite of [-1, 1]) {
    quader(1.8, 0.06, 0.016, 0, seite * 0.295, 0.082);
    quader(0.06, 0.53, 0.016, seite * 0.87, 0, 0.082);
  }
  const rahmenMesh = new THREE.Mesh(verschmelze(rahmenTeile), rahmen);
  rahmenMesh.name = 'Rahmen';
  gruppe.add(rahmenMesh);

  // Displayfläche und Trennstrich: je 1 Rechteck, eigene Materialien.
  const displayMesh = new THREE.Mesh(flaeche, display);
  displayMesh.name = 'Display';
  displayMesh.scale.set(1.68, 0.53, 1);
  displayMesh.position.set(0, 0, 0.075);
  gruppe.add(displayMesh);

  const strichMesh = new THREE.Mesh(flaeche, inaktiv);
  strichMesh.name = 'Trennstrich';
  strichMesh.scale.set(0.012, 0.39, 1);
  strichMesh.position.set(-0.205, 0, 0.079);
  gruppe.add(strichMesh);

  // --- Kennung: Pixel in einem InstancedMesh (dynamisch je Text) -----------
  const kennungMesh = new THREE.InstancedMesh(flaeche, weiss, 6 * 15);
  kennungMesh.name = 'Kennung';
  kennungMesh.count = 0;
  kennungMesh.frustumCulled = false;
  gruppe.add(kennungMesh);
  const matrix = new THREE.Matrix4();
  let letzteKennung;

  function zeigeKennung(kennung) {
    const text = String(kennung ?? '--').toUpperCase().trim().slice(0, 6) || '--';
    if (text === letzteKennung) return;
    letzteKennung = text;

    const spalten = text.length * 4 - 1;
    const raster = Math.min(0.036, 0.55 / spalten);
    let anzahl = 0;
    for (let zeichen = 0; zeichen < text.length; zeichen++) {
      const glyph = GLYPHEN[text[zeichen]] ?? GLYPHEN['?'];
      for (let zeile = 0; zeile < 5; zeile++) {
        for (let spalte = 0; spalte < 3; spalte++) {
          if (!(Number(glyph[zeile]) & (4 >> spalte))) continue;
          const x = -0.52 + (zeichen * 4 + spalte - (spalten - 1) / 2) * raster;
          matrix.makeScale(raster * 0.86, raster * 0.86, 1);
          matrix.setPosition(x, (2 - zeile) * raster, 0.081);
          kennungMesh.setMatrixAt(anzahl++, matrix);
        }
      }
    }
    kennungMesh.count = anzahl;
    kennungMesh.instanceMatrix.needsUpdate = true;
  }

  // --- Filmrahmen: 16 weiße Rechtecke (2 Seiten × [Stege + Perforationen]) --
  const filmrahmen = new THREE.Group();
  filmrahmen.name = 'Filmrahmen';
  gruppe.add(filmrahmen);
  const filmTeile = [];
  for (const seite of [-1, 1]) {
    filmTeile.push({ geo: flaeche, matrix: rechteckMatrix(0.86, 0.026, 0.315, seite * 0.169, 0.081) });
    filmTeile.push({ geo: flaeche, matrix: rechteckMatrix(0.024, 0.312, 0.315 + seite * 0.418, 0, 0.081) });
    for (let i = 0; i < 6; i++) {
      filmTeile.push({ geo: flaeche, matrix: rechteckMatrix(0.045, 0.024, 0.04 + i * 0.11, seite * 0.112, 0.081) });
    }
  }
  const filmMesh = new THREE.Mesh(verschmelze(filmTeile), weiss);
  filmMesh.name = 'FilmrahmenBild';
  filmrahmen.add(filmMesh);

  // --- Teamzeilen: Symbol + 6 inaktive Segmente (verschmolzen) + 6 Füll-
  //     segmente als InstancedMesh (Breite = Anteil × Segmentbreite) ---------
  const segmentbreite = 0.102;
  const segmentHoehe = 0.084;

  function teamzeile(y, material, istRaute, name, fuellungName) {
    const zeile = new THREE.Group();
    zeile.name = name;
    zeile.position.y = y;
    gruppe.add(zeile);

    const symbol = istRaute
      ? new THREE.Mesh(new THREE.PlaneGeometry(0.104, 0.104), material)
      : new THREE.Mesh(new THREE.CircleGeometry(0.074, 32), material);
    symbol.name = 'Symbol';
    if (istRaute) symbol.rotation.z = Math.PI / 4;
    symbol.position.set(-0.095, 0, 0.082);
    zeile.add(symbol);

    const basisTeile = [];
    const segmente = [];
    for (let i = 0; i < 6; i++) {
      const x = 0.071 + i * 0.119;
      basisTeile.push({ geo: flaeche, matrix: rechteckMatrix(segmentbreite, segmentHoehe, x, 0, 0.079) });
      segmente.push({ links: x - segmentbreite / 2 });
    }
    const basis = new THREE.Mesh(verschmelze(basisTeile), inaktiv);
    basis.name = 'Basis';
    zeile.add(basis);

    const fuellung = new THREE.InstancedMesh(flaeche, material, 6);
    fuellung.name = fuellungName || 'Fuellung';
    fuellung.count = 0;
    fuellung.frustumCulled = false;
    fuellung.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    zeile.add(fuellung);
    const fm = new THREE.Matrix4();

    return (sekunden) => {
      zeile.visible = sekunden > 0;
      let anzahl = 0;
      for (let i = 0; i < 6; i++) {
        const anteil = THREE.MathUtils.clamp(sekunden - i, 0, 1);
        if (!(anteil > 0)) continue;
        const breite = anteil * segmentbreite;
        fm.makeScale(breite, segmentHoehe, 1);
        fm.setPosition(segmente[i].links + breite / 2, 0, 0.082);
        fuellung.setMatrixAt(anzahl++, fm);
      }
      fuellung.count = anzahl;
      fuellung.instanceMatrix.needsUpdate = true;
    };
  }

  const zeigeBlau = teamzeile(0.12, kobalt, false, 'Zeile_Kobalt', 'Fuellung_Kobalt');
  const zeigeMint = teamzeile(-0.12, mint, true, 'Zeile_Mint', 'Fuellung_Mint');
  const restzeit = (wert) => Number.isFinite(wert)
    ? THREE.MathUtils.clamp(wert, 0, 6)
    : 0;

  // Zustandsbild aus der Moduslogik: Kennung bis 6 Zeichen, Teamwerte in
  // Restsekunden. Fehlende Teamwerte gelten als 0; die Kennung bleibt erhalten.
  gruppe.userData.setWert = ({ kennung = letzteKennung, blau = 0, mint = 0 } = {}) => {
    zeigeKennung(kennung);
    const blauRest = restzeit(blau);
    const mintRest = restzeit(mint);
    zeigeBlau(blauRest);
    zeigeMint(mintRest);
    filmrahmen.visible = blauRest === 0 && mintRest === 0;
  };

  gruppe.userData.setWert();
  return gruppe;
}
window.LICHTSPIEL_ASSETS.belichtungsanzeige = createLichtspielExposureDisplay;
})();

// ---- scheinwerferturm.js (createLichtspielSpotlightTower) ----
(function () {
'use strict';
const THREE = window.THREE;
const CACHE = {};
function mat(key, color, roughness, metalness) {
  if (!CACHE[key]) {
    const m = new THREE.MeshStandardMaterial({ color: color, roughness: roughness, metalness: metalness || 0 });
    m.name = key;
    CACHE[key] = m;
  }
  return CACHE[key];
}

function add(parent, name, geo, material, x, y, z, cast) {
  const mesh = new THREE.Mesh(geo, material);
  mesh.name = name;
  mesh.position.set(x || 0, y || 0, z || 0);
  const shadow = cast !== false;
  mesh.castShadow = shadow;
  mesh.receiveShadow = shadow;
  parent.add(mesh);
  return mesh;
}

function createLichtspielSpotlightTower(variant = 'a') {
  const kind = variant === 'b' ? 'b' : 'a';
  const g = new THREE.Group();
  g.name = `Lichtspiel_Scheinwerferturm_${kind}`;
  g.userData.collidable = false;

  const frame = mat('Scheinwerferturm_Gestell', 0x2a2627, 0.6, 0.38);
  const iron = mat('Scheinwerferturm_Eisen', 0x1b1919, 0.55, 0.55);
  const brass = mat('Scheinwerferturm_Messing', 0xa47b52, 0.4, 0.62);
  const ivory = mat('Scheinwerferturm_Elfenbein', 0xdfcda9, 0.68, 0.0);
  const lens = new THREE.MeshStandardMaterial({
    color: 0xfff0d2, emissive: 0xffb45e, emissiveIntensity: 1.05, roughness: 0.25,
  });
  lens.name = 'Scheinwerferturm_Linse';

  // --- Fahrgestell: Nabe, drei schräge Arme, Rollen --------------------------
  add(g, 'Nabe', new THREE.CylinderGeometry(0.25, 0.31, 0.2, 12), frame, 0, 0.32, 0);
  for (let k = 0; k < 3; k++) {
    const ang = (k * Math.PI * 2) / 3 + Math.PI / 6;
    const arm = add(g, 'Fahrarm_' + k, new THREE.BoxGeometry(0.11, 0.09, 1.0), frame,
      Math.sin(ang) * 0.5, 0.23, Math.cos(ang) * 0.5);
    arm.rotation.y = ang;
    const brace = add(g, 'Fahrstrebe_' + k, new THREE.BoxGeometry(0.06, 0.06, 0.86), iron,
      Math.sin(ang) * 0.42, 0.38, Math.cos(ang) * 0.42);
    brace.rotation.y = ang;
    brace.rotation.x = -0.32;
    const wheelPivot = new THREE.Group();
    wheelPivot.name = 'Rollenhalter_' + k;
    wheelPivot.position.set(Math.sin(ang) * 0.96, 0.14, Math.cos(ang) * 0.96);
    wheelPivot.rotation.y = ang;
    g.add(wheelPivot);
    const wheel = add(wheelPivot, 'Rolle_' + k, new THREE.CylinderGeometry(0.14, 0.14, 0.08, 14), iron, 0, 0, 0);
    wheel.rotation.z = Math.PI / 2;
    const hub = add(wheelPivot, 'Rollemnabe_' + k, new THREE.CylinderGeometry(0.055, 0.055, 0.1, 10), brass, 0, 0, 0);
    hub.rotation.z = Math.PI / 2;
    const fork = add(wheelPivot, 'Rollengabel_' + k, new THREE.BoxGeometry(0.14, 0.2, 0.05), frame, 0, 0.16, 0);
    fork.rotation.y = 0;
  }
  add(g, 'Nabenkappe', new THREE.CylinderGeometry(0.12, 0.15, 0.08, 12), brass, 0, 0.44, 0);

  // --- Säule mit Kurbel und Klemmring ---------------------------------------
  add(g, 'Saeule_unten', new THREE.CylinderGeometry(0.072, 0.086, 1.5, 12), frame, 0, 1.2, 0);
  add(g, 'Klemmring', new THREE.CylinderGeometry(0.105, 0.105, 0.09, 12), brass, 0, 1.97, 0);
  add(g, 'Saeule_oben', new THREE.CylinderGeometry(0.052, 0.062, 1.12, 12), iron, 0, 2.55, 0);
  add(g, 'Kopfring', new THREE.CylinderGeometry(0.086, 0.086, 0.1, 12), brass, 0, 3.08, 0);
  const crankArm = add(g, 'Kurbelarm', new THREE.BoxGeometry(0.3, 0.035, 0.04), brass, 0.17, 2.08, 0.09);
  crankArm.rotation.z = 0.12;
  const crankKnob = add(g, 'Kurbelgriff', new THREE.CylinderGeometry(0.034, 0.034, 0.14, 8), ivory, 0.31, 2.1, 0.16);
  crankKnob.rotation.x = Math.PI / 2;

  // --- Joch (U-Bügel) ---------------------------------------------------------
  const headY = 3.62;
  const yokW = kind === 'b' ? 0.6 : 0.49;
  add(g, 'Joch_Quer', new THREE.BoxGeometry(yokW * 2 + 0.08, 0.08, 0.09), frame, 0, 3.13, 0);
  for (const s of [-1, 1]) {
    add(g, 'Joch_Arm_' + s, new THREE.BoxGeometry(0.075, 0.66, 0.1), frame, s * yokW, headY - 0.2, 0);
    const bolt = add(g, 'Joch_Bolzen_' + s, new THREE.CylinderGeometry(0.085, 0.085, 0.07, 12), brass, s * (yokW + 0.06), headY, 0);
    bolt.rotation.z = Math.PI / 2;
    const knob = add(g, 'Joch_Griff_' + s, new THREE.BoxGeometry(0.05, 0.05, 0.24), brass, s * (yokW + 0.1), headY - 0.16, 0);
    knob.rotation.z = 0.5 * s;
  }

  if (kind === 'a') {
    // --- Trommelkopf mit Flügeltüren und Fresnel-Linse ------------------------
    const drum = add(g, 'Lampentrommel', new THREE.CylinderGeometry(0.42, 0.42, 0.78, 22), frame, 0, headY, 0.02);
    drum.rotation.x = Math.PI / 2;
    const rear = add(g, 'Rueckdeckel', new THREE.CylinderGeometry(0.3, 0.35, 0.16, 18), iron, 0, headY, -0.42);
    rear.rotation.x = Math.PI / 2;
    for (let i = -1; i <= 1; i++) {
      add(g, 'Lueftungsschlitz_' + (i + 1), new THREE.BoxGeometry(0.32, 0.035, 0.03), brass, 0, headY + i * 0.11, -0.505);
    }
    add(g, 'Frontring', new THREE.TorusGeometry(0.42, 0.052, 10, 26), brass, 0, headY, 0.43);
    const glas = add(g, 'Fresnellinse', new THREE.CircleGeometry(0.385, 30), lens, 0, headY, 0.452, false);
    glas.material = lens;
    for (const r of [0.16, 0.27, 0.345]) {
      add(g, 'Fresnelstufe_' + r, new THREE.TorusGeometry(r, 0.014, 6, 26), ivory, 0, headY, 0.463, false);
    }
    // Flügeltüren (aufgeklappt, ca. 32° geöffnet)
    const open = 0.56;
    const topPivot = new THREE.Group();
    topPivot.position.set(0, headY + 0.42, 0.47);
    topPivot.rotation.x = open;
    g.add(topPivot);
    add(topPivot, 'Fluegel_oben', new THREE.BoxGeometry(0.7, 0.3, 0.026), frame, 0, 0.15, 0);
    const botPivot = new THREE.Group();
    botPivot.position.set(0, headY - 0.42, 0.47);
    botPivot.rotation.x = -open;
    g.add(botPivot);
    add(botPivot, 'Fluegel_unten', new THREE.BoxGeometry(0.7, 0.3, 0.026), frame, 0, -0.15, 0);
    for (const s of [-1, 1]) {
      const sidePivot = new THREE.Group();
      sidePivot.position.set(s * 0.42, headY, 0.47);
      sidePivot.rotation.y = -s * open;
      g.add(sidePivot);
      add(sidePivot, 'Fluegel_seite_' + s, new THREE.BoxGeometry(0.3, 0.7, 0.026), frame, s * 0.15, 0, 0);
      const hinge = add(sidePivot, 'Fluegelscharnier_' + s, new THREE.CylinderGeometry(0.022, 0.022, 0.72, 8), brass, 0, 0, 0);
      hinge.rotation.z = Math.PI / 2;
    }
    for (const s of [-1, 1]) {
      const grip = add(g, 'Tragegriff_' + s, new THREE.TorusGeometry(0.085, 0.02, 6, 12), brass, s * 0.46, headY, 0.0);
      grip.rotation.y = Math.PI / 2;
    }
  } else {
    // --- Großflächen-Scheinwerfer: 2×2-Linsenfeld im Kasten ------------------
    add(g, 'Lampenkasten', new THREE.BoxGeometry(1.02, 0.62, 0.5), frame, 0, headY, 0.02);
    add(g, 'Kastenhaube', new THREE.BoxGeometry(1.1, 0.05, 0.32), iron, 0, headY + 0.33, 0.06);
    const back = add(g, 'Kastenruecken', new THREE.BoxGeometry(0.86, 0.46, 0.05), iron, 0, headY, -0.24);
    back.rotation.y = 0;
    for (const sx of [-1, 1]) {
      for (const sy of [-1, 1]) {
        add(g, 'Flutlinse_' + sx + '_' + sy, new THREE.BoxGeometry(0.4, 0.22, 0.035), lens,
          sx * 0.235, headY + sy * 0.145, 0.285, false);
        add(g, 'Linsenrahmen_' + sx + '_' + sy, new THREE.BoxGeometry(0.45, 0.27, 0.02), brass,
          sx * 0.235, headY + sy * 0.145, 0.262);
      }
    }
    add(g, 'Mittelsteg', new THREE.BoxGeometry(0.045, 0.6, 0.04), brass, 0, headY, 0.3);
    const handle = add(g, 'Tragebuegel', new THREE.TorusGeometry(0.13, 0.024, 6, 14), brass, 0, headY + 0.42, 0.0);
    handle.rotation.x = 0.0;
    for (const s of [-1, 1]) {
      const side = add(g, 'Seitenlasche_' + s, new THREE.BoxGeometry(0.045, 0.4, 0.36), iron, s * 0.54, headY, 0.02);
      side.rotation.z = 0;
    }
  }

  // Sanftes Atmen der Linse (gilt auch für gebackene Klone, da Material geteilt).
  g.userData.pulse = [{ mat: lens, base: 1.05, amp: 0.14, speed: 1.05, phase: kind === 'b' ? 1.3 : 0 }];
  // Lokale Lampenmitte (für Lichtkegel-Berechnung im Builder).
  g.userData.lampLocal = [0, headY, 0.5];
  return g;
}
window.LICHTSPIEL_ASSETS.scheinwerferturm = createLichtspielSpotlightTower;
})();

// ---- projektor.js (createLichtspielProjector) ----
(function () {
'use strict';
const THREE = window.THREE;
const CACHE = {};
function mat(key, color, roughness, metalness) {
  if (!CACHE[key]) {
    const m = new THREE.MeshStandardMaterial({ color: color, roughness: roughness, metalness: metalness || 0 });
    m.name = key;
    CACHE[key] = m;
  }
  return CACHE[key];
}

function add(parent, name, geo, material, x, y, z, cast) {
  const mesh = new THREE.Mesh(geo, material);
  mesh.name = name;
  mesh.position.set(x || 0, y || 0, z || 0);
  const shadow = cast !== false;
  mesh.castShadow = shadow;
  mesh.receiveShadow = shadow;
  parent.add(mesh);
  return mesh;
}

function createLichtspielProjector(variant = 'a') {
  const kind = variant === 'b' ? 'b' : 'a';
  const g = new THREE.Group();
  g.name = `Lichtspiel_Projektor_${kind}`;
  g.userData.collidable = false;

  const wood = mat('Projektor_Holz', 0x5a4032, 0.72, 0.05);
  const dark = mat('Projektor_Graphit', 0x272324, 0.55, 0.4);
  const iron = mat('Projektor_Eisen', 0x1a1818, 0.5, 0.55);
  const brass = mat('Projektor_Messing', 0xa67d52, 0.4, 0.62);
  const film = mat('Projektor_Film', 0x2b1d19, 0.5, 0.15);
  const ivory = mat('Projektor_Etikett', 0xe2d1ad, 0.8, 0);
  const lens = new THREE.MeshStandardMaterial({
    color: 0xfff0d0, emissive: 0xffbe6e, emissiveIntensity: 0.95, roughness: 0.25,
  });
  lens.name = 'Projektor_Objektivlicht';

  function makeReel(name, radius) {
    const reel = new THREE.Group();
    reel.name = name;
    add(reel, name + '_Nabe', new THREE.CylinderGeometry(0.05, 0.05, 0.08, 10), brass, 0, 0, 0).rotation.x = Math.PI / 2;
    for (let i = 0; i < 3; i++) {
      const spoke = add(reel, name + '_Speiche_' + i, new THREE.BoxGeometry(radius * 1.72, 0.035, 0.022), brass, 0, 0, 0);
      spoke.rotation.z = (i * Math.PI) / 3;
    }
    add(reel, name + '_Kranz', new THREE.TorusGeometry(radius, 0.024, 6, 22), brass, 0, 0, 0);
    const wound = add(reel, name + '_Film', new THREE.CylinderGeometry(radius * 0.84, radius * 0.84, 0.035, 20), film, 0, 0, 0);
    wound.rotation.x = Math.PI / 2;
    add(reel, name + '_Achse', new THREE.CylinderGeometry(0.024, 0.024, 0.14, 8), iron, 0, 0, -0.04).rotation.x = Math.PI / 2;
    return reel;
  }

  let reelA, reelB;

  if (kind === 'a') {
    // --- Beistelltisch -------------------------------------------------------
    add(g, 'Tischplatte', new THREE.BoxGeometry(1.0, 0.06, 0.62), wood, 0, 0.84, 0);
    add(g, 'Tischzarge', new THREE.BoxGeometry(0.9, 0.09, 0.5), wood, 0, 0.77, 0);
    for (const sx of [-1, 1]) {
      for (const sz of [-1, 1]) {
        add(g, 'Tischbein_' + sx + '_' + sz, new THREE.CylinderGeometry(0.034, 0.026, 0.76, 10), wood, sx * 0.44, 0.4, sz * 0.24);
      }
    }
    add(g, 'Tischboden', new THREE.BoxGeometry(0.84, 0.035, 0.46), wood, 0, 0.3, 0);
    add(g, 'Schublade', new THREE.BoxGeometry(0.56, 0.09, 0.025), ivory, 0, 0.75, 0.262);
    add(g, 'Schubladenknopf', new THREE.SphereGeometry(0.028, 10, 8), brass, 0, 0.75, 0.285);
    // Filmdosen im Tischfach
    for (const sx of [-1, 1]) {
      add(g, 'Fachdose_' + sx, new THREE.CylinderGeometry(0.14, 0.14, 0.07, 16), iron, sx * 0.24, 0.355, 0.0);
      add(g, 'Fachdosenetikett_' + sx, new THREE.CylinderGeometry(0.085, 0.085, 0.012, 16), ivory, sx * 0.24, 0.395, 0.0);
    }

    // --- Projektorkörper -----------------------------------------------------
    add(g, 'Grundplatte', new THREE.BoxGeometry(0.52, 0.04, 0.42), brass, 0, 0.89, -0.02);
    const body = add(g, 'Lampenhaus', new THREE.BoxGeometry(0.4, 0.34, 0.38), dark, 0, 1.08, -0.04);
    body.rotation.x = 0;
    for (const sx of [-1, 1]) {
      add(g, 'Lueftungsrippe_' + sx, new THREE.BoxGeometry(0.022, 0.04, 0.26), brass, sx * 0.208, 1.1, -0.06);
      add(g, 'Lueftungsrippe_tief_' + sx, new THREE.BoxGeometry(0.022, 0.04, 0.26), brass, sx * 0.208, 1.01, -0.06);
    }
    add(g, 'Lampentuer', new THREE.BoxGeometry(0.3, 0.26, 0.03), iron, 0, 1.08, -0.245);
    add(g, 'Tuerknopf', new THREE.SphereGeometry(0.022, 8, 6), brass, 0.1, 1.08, -0.27);
    const barrel = add(g, 'Objektivtubus', new THREE.CylinderGeometry(0.055, 0.072, 0.36, 14), brass, 0, 1.1, 0.33);
    barrel.rotation.x = Math.PI / 2;
    add(g, 'Objektivring', new THREE.TorusGeometry(0.07, 0.018, 6, 16), iron, 0, 1.1, 0.51);
    add(g, 'Objektivlinse', new THREE.CircleGeometry(0.05, 16), lens, 0, 1.1, 0.516, false);
    add(g, 'Bildfenster', new THREE.BoxGeometry(0.2, 0.24, 0.06), brass, 0, 1.1, 0.16);
    for (const sx of [-0.1, 0.1]) {
      add(g, 'Filmschiene_' + sx, new THREE.BoxGeometry(0.03, 0.3, 0.04), iron, sx, 1.3, 0.17);
    }

    // --- Filmrollen auf Trägerarmen -----------------------------------------
    add(g, 'Rollentraeger', new THREE.BoxGeometry(0.05, 0.62, 0.08), iron, 0, 1.42, -0.2);
    const armA = add(g, 'Rollentraeger_vorn', new THREE.BoxGeometry(0.045, 0.05, 0.36), iron, 0, 1.72, -0.06);
    armA.rotation.x = -0.14;
    reelA = makeReel('Filmrolle_gross', 0.22);
    reelA.position.set(0, 1.7, 0.08);
    g.add(reelA);
    reelB = makeReel('Filmrolle_klein', 0.17);
    reelB.position.set(0, 1.62, -0.26);
    g.add(reelB);
    const strip = add(g, 'Filmstreifen', new THREE.BoxGeometry(0.034, 0.46, 0.008), film, 0.045, 1.44, 0.15);
    strip.rotation.z = 0.2;
  } else {
    // --- Reisekino: Stativ, Holzkasten, eine große Rolle ---------------------
    for (let k = 0; k < 3; k++) {
      const ang = (k * Math.PI * 2) / 3 + 0.4;
      const pivot = new THREE.Group();
      pivot.position.set(0, 1.02, 0);
      pivot.rotation.y = ang;
      g.add(pivot);
      const leg = add(pivot, 'Stativbein_' + k, new THREE.CylinderGeometry(0.026, 0.02, 1.16, 10), dark, 0.24, -0.52, 0);
      leg.rotation.z = 0.45;
      add(pivot, 'Stativfuss_' + k, new THREE.CylinderGeometry(0.05, 0.05, 0.03, 10), brass, 0.49, -1.02, 0);
      add(pivot, 'Stativstrebe_' + k, new THREE.BoxGeometry(0.04, 0.04, 0.04), iron, 0.28, -0.2, 0);
    }
    add(g, 'Stativkopf', new THREE.CylinderGeometry(0.075, 0.06, 0.16, 12), brass, 0, 1.08, 0);
    add(g, 'Reisetisch', new THREE.BoxGeometry(0.72, 0.06, 0.5), wood, 0, 1.17, 0);
    for (const sx of [-1, 1]) {
      add(g, 'Tischklammer_' + sx, new THREE.BoxGeometry(0.05, 0.1, 0.42), brass, sx * 0.3, 1.1, 0);
    }
    add(g, 'Kofferriemen', new THREE.BoxGeometry(0.74, 0.025, 0.055), film, 0, 1.205, 0.12);
    add(g, 'Kofferriemen_hinten', new THREE.BoxGeometry(0.74, 0.025, 0.055), film, 0, 1.205, -0.12);
    add(g, 'Grundplatte', new THREE.BoxGeometry(0.42, 0.035, 0.36), brass, 0, 1.22, 0.0);
    add(g, 'Lampenhaus', new THREE.BoxGeometry(0.34, 0.3, 0.34), dark, 0, 1.38, -0.03);
    add(g, 'Lampentuer', new THREE.BoxGeometry(0.24, 0.22, 0.03), iron, 0, 1.38, -0.215);
    for (const sy of [-0.06, 0.06]) {
      add(g, 'Lueftungsrippe_' + sy, new THREE.BoxGeometry(0.36, 0.028, 0.2), brass, 0, 1.38 + sy, -0.03);
    }
    const barrel = add(g, 'Objektivtubus', new THREE.CylinderGeometry(0.06, 0.075, 0.32, 14), brass, 0, 1.4, 0.29);
    barrel.rotation.x = Math.PI / 2;
    add(g, 'Objektivring', new THREE.TorusGeometry(0.074, 0.018, 6, 16), iron, 0, 1.4, 0.45);
    add(g, 'Objektivlinse', new THREE.CircleGeometry(0.054, 16), lens, 0, 1.4, 0.456, false);
    add(g, 'Bildfenster', new THREE.BoxGeometry(0.17, 0.21, 0.06), brass, 0, 1.4, 0.14);
    add(g, 'Rollentraeger', new THREE.BoxGeometry(0.05, 0.5, 0.07), iron, 0, 1.66, -0.16);
    const armTop = add(g, 'Rollentraeger_oben', new THREE.BoxGeometry(0.045, 0.05, 0.3), iron, 0, 1.9, -0.07);
    armTop.rotation.x = -0.12;
    reelA = makeReel('Filmrolle_gross', 0.23);
    reelA.position.set(0, 1.94, 0.04);
    g.add(reelA);
    reelB = makeReel('Filmrolle_klein', 0.13);
    reelB.position.set(0.0, 1.56, -0.27);
    g.add(reelB);
    // Dosenkorb am Stativ
    const can = add(g, 'Filmdose_haengend', new THREE.CylinderGeometry(0.13, 0.13, 0.3, 14), iron, 0.33, 0.62, 0.05);
    can.rotation.z = 0.15;
    add(g, 'Filmdosenband', new THREE.CylinderGeometry(0.135, 0.135, 0.05, 14), ivory, 0.33, 0.64, 0.05).rotation.z = 0.15;
  }

  // Bewegte Teile markieren: Der Builder nimmt nur diese Rollen vom statischen
  // Backen aus (eigene kleine Live-Gruppe), der ruhende Projektorkörper wird
  // gebacken und die update-Funktion dreht die Rollen weiter.
  if (reelA) reelA.userData.dynamic = true;
  if (reelB) reelB.userData.dynamic = true;

  // Filmrollen drehen (Sekundenzeit).
  g.userData.update = (t) => {
    if (reelA) reelA.rotation.z = -t * 1.7;
    if (reelB) reelB.rotation.z = -t * (kind === 'b' ? 2.1 : 2.5);
  };
  g.userData.pulse = [{ mat: lens, base: 0.95, amp: 0.1, speed: 2.2, phase: kind === 'b' ? 0.7 : 0 }];
  return g;
}
window.LICHTSPIEL_ASSETS.projektor = createLichtspielProjector;
})();

// ---- kameradolly.js (createLichtspielCameraDolly) ----
(function () {
'use strict';
const THREE = window.THREE;
const CACHE = {};
function mat(key, color, roughness, metalness) {
  if (!CACHE[key]) {
    const m = new THREE.MeshStandardMaterial({ color: color, roughness: roughness, metalness: metalness || 0 });
    m.name = key;
    CACHE[key] = m;
  }
  return CACHE[key];
}

function add(parent, name, geo, material, x, y, z, cast) {
  const mesh = new THREE.Mesh(geo, material);
  mesh.name = name;
  mesh.position.set(x || 0, y || 0, z || 0);
  const shadow = cast !== false;
  mesh.castShadow = shadow;
  mesh.receiveShadow = shadow;
  parent.add(mesh);
  return mesh;
}

function createLichtspielCameraDolly(variant = 'a') {
  const kind = variant === 'b' ? 'b' : 'a';
  const g = new THREE.Group();
  g.name = `Lichtspiel_Kameradolly_${kind}`;
  g.userData.collidable = false;

  const wood = mat('Kameradolly_Holz', 0x5a4032, 0.72, 0.05);
  const dark = mat('Kameradolly_Graphit', 0x272324, 0.52, 0.42);
  const iron = mat('Kameradolly_Eisen', 0x1a1818, 0.5, 0.56);
  const brass = mat('Kameradolly_Messing', 0xa67d52, 0.4, 0.62);
  const ivory = mat('Kameradolly_Elfenbein', 0xdfcda9, 0.68, 0);
  const glass = mat('Kameradolly_Glas', 0x1c2130, 0.12, 0.85);

  function magazine(name, radius, y, z) {
    const m = new THREE.Group();
    m.name = name;
    m.position.set(0, y, z);
    g.add(m);
    add(m, name + '_Trommel', new THREE.CylinderGeometry(radius, radius, 0.15, 22), dark, 0, 0, 0).rotation.z = Math.PI / 2;
    for (const sx of [-1, 1]) {
      add(m, name + '_Rand_' + sx, new THREE.CylinderGeometry(radius + 0.012, radius + 0.012, 0.02, 22), brass, sx * 0.075, 0, 0).rotation.z = Math.PI / 2;
      add(m, name + '_Nabe_' + sx, new THREE.CylinderGeometry(radius * 0.3, radius * 0.3, 0.028, 14), brass, sx * 0.09, 0, 0).rotation.z = Math.PI / 2;
    }
    return m;
  }

  if (kind === 'a') {
    // --- Dolly-Plattform mit vier Rollen -------------------------------------
    add(g, 'Dolly_Plattform', new THREE.BoxGeometry(1.05, 0.11, 1.5), dark, 0, 0.33, 0);
    for (const sx of [-1, 1]) {
      add(g, 'Dolly_Seitenholm_' + sx, new THREE.BoxGeometry(0.06, 0.14, 1.54), wood, sx * 0.53, 0.33, 0);
    }
    for (const sz of [-1, 1]) {
      add(g, 'Dolly_Stossstange_' + sz, new THREE.BoxGeometry(1.1, 0.12, 0.07), iron, 0, 0.33, sz * 0.77);
    }
    for (const sx of [-1, 1]) {
      for (const sz of [-1, 1]) {
        const wheel = add(g, 'Dolly_Rolle_' + sx + '_' + sz, new THREE.CylinderGeometry(0.17, 0.17, 0.09, 16), iron, sx * 0.56, 0.17, sz * 0.54);
        wheel.rotation.z = Math.PI / 2;
        const hub = add(g, 'Dolly_Rollennabe_' + sx + '_' + sz, new THREE.CylinderGeometry(0.06, 0.06, 0.11, 10), brass, sx * 0.56, 0.17, sz * 0.54);
        hub.rotation.z = Math.PI / 2;
        add(g, 'Dolly_Achshalter_' + sx + '_' + sz, new THREE.BoxGeometry(0.13, 0.2, 0.06), dark, sx * 0.56, 0.34, sz * 0.54);
      }
    }
    // --- Hubsäule mit Kurbel -------------------------------------------------
    add(g, 'Saeulenplatte', new THREE.BoxGeometry(0.34, 0.05, 0.38), brass, 0, 0.41, 0);
    add(g, 'Hubsaeule', new THREE.CylinderGeometry(0.075, 0.088, 0.72, 12), iron, 0, 0.78, 0);
    add(g, 'Saeulenkragen', new THREE.CylinderGeometry(0.1, 0.1, 0.07, 12), brass, 0, 0.62, 0);
    const crank = add(g, 'Hubkurbel', new THREE.TorusGeometry(0.12, 0.024, 6, 16), brass, 0.17, 0.86, 0.02);
    crank.rotation.y = Math.PI / 2;
    add(g, 'Kurbelspeiche_a', new THREE.BoxGeometry(0.025, 0.22, 0.03), brass, 0.17, 0.86, 0.02);
    add(g, 'Kurbelspeiche_b', new THREE.BoxGeometry(0.03, 0.03, 0.22), brass, 0.17, 0.86, 0.02);
    add(g, 'Kurbelknopf', new THREE.CylinderGeometry(0.03, 0.03, 0.12, 8), ivory, 0.22, 0.97, 0.11).rotation.x = Math.PI / 2;

    // --- Schwenkkopf ---------------------------------------------------------
    add(g, 'Kopfschale', new THREE.CylinderGeometry(0.15, 0.1, 0.11, 14), brass, 0, 1.19, 0);
    const panBar = add(g, 'Schwenkstange', new THREE.CylinderGeometry(0.018, 0.018, 0.58, 8), brass, 0.25, 1.24, 0.2);
    panBar.rotation.set(1.15, 0, -0.5);
    add(g, 'Schwenkgriff', new THREE.SphereGeometry(0.038, 10, 8), ivory, 0.47, 1.3, 0.5);

    // --- Kamerakörper --------------------------------------------------------
    add(g, 'Kamera_Grundplatte', new THREE.BoxGeometry(0.46, 0.05, 0.72), brass, 0, 1.27, 0.02);
    add(g, 'Kamera_Gehaeuse', new THREE.BoxGeometry(0.44, 0.4, 0.62), dark, 0, 1.48, 0.0);
    for (const sx of [-1, 1]) {
      add(g, 'Kamera_Seitenblech_' + sx, new THREE.BoxGeometry(0.03, 0.28, 0.44), ivory, sx * 0.225, 1.47, 0.0);
      add(g, 'Kamera_Seitenschraube_' + sx, new THREE.CylinderGeometry(0.035, 0.035, 0.04, 10), brass, sx * 0.245, 1.47, -0.12).rotation.z = Math.PI / 2;
    }
    add(g, 'Kamera_Rueckwand', new THREE.BoxGeometry(0.38, 0.34, 0.03), iron, 0, 1.48, -0.32);
    add(g, 'Kamera_Frontplatte', new THREE.BoxGeometry(0.42, 0.36, 0.03), iron, 0, 1.48, 0.32);
    add(g, 'Kamera_Sucher', new THREE.BoxGeometry(0.055, 0.055, 0.24), iron, 0.27, 1.62, 0.02);
    add(g, 'Kamera_Suchermuschel', new THREE.CylinderGeometry(0.045, 0.03, 0.05, 10), brass, 0.27, 1.62, -0.12).rotation.x = Math.PI / 2;
    magazine('Magazin_vorn', 0.185, 1.86, 0.19);
    magazine('Magazin_hinten', 0.185, 1.86, -0.17);

    const lens = add(g, 'Objektivtubus', new THREE.CylinderGeometry(0.075, 0.088, 0.26, 14), brass, 0, 1.48, 0.45);
    lens.rotation.x = Math.PI / 2;
    add(g, 'Objektivring', new THREE.TorusGeometry(0.088, 0.02, 6, 16), iron, 0, 1.48, 0.58);
    add(g, 'Objektivglas', new THREE.CircleGeometry(0.068, 16), glass, 0, 1.48, 0.585, false);
    add(g, 'Gegenlichtblende', new THREE.BoxGeometry(0.4, 0.3, 0.12), dark, 0, 1.48, 0.69);
    add(g, 'Blendenschirm_oben', new THREE.BoxGeometry(0.4, 0.02, 0.14), iron, 0, 1.645, 0.76).rotation.x = 0.35;
    add(g, 'Blendenschirm_unten', new THREE.BoxGeometry(0.4, 0.02, 0.14), iron, 0, 1.315, 0.76).rotation.x = -0.35;
    add(g, 'Kamera_Kurbel', new THREE.BoxGeometry(0.04, 0.04, 0.16), brass, 0.26, 1.38, -0.24);
    add(g, 'Kamera_Kurbelgriff', new THREE.CylinderGeometry(0.026, 0.026, 0.1, 8), ivory, 0.3, 1.38, -0.31).rotation.z = Math.PI / 2;
  } else {
    // --- Hohes Stativ --------------------------------------------------------
    for (let k = 0; k < 3; k++) {
      const ang = (k * Math.PI * 2) / 3 + 0.5;
      const pivot = new THREE.Group();
      pivot.position.set(0, 1.12, 0);
      pivot.rotation.y = ang;
      g.add(pivot);
      const leg = add(pivot, 'Stativbein_' + k, new THREE.CylinderGeometry(0.028, 0.022, 1.3, 10), dark, 0.27, -0.58, 0);
      leg.rotation.z = 0.44;
      add(pivot, 'Stativfuss_' + k, new THREE.CylinderGeometry(0.055, 0.055, 0.035, 10), brass, 0.55, -1.14, 0);
      add(pivot, 'Stativklemmung_' + k, new THREE.CylinderGeometry(0.04, 0.04, 0.06, 8), brass, 0.14, 0.02, 0);
    }
    const spreader = add(g, 'Spreizring', new THREE.TorusGeometry(0.3, 0.02, 6, 20), brass, 0, 0.42, 0);
    spreader.rotation.x = Math.PI / 2;
    for (let k = 0; k < 3; k++) {
      const ang = (k * Math.PI * 2) / 3 + 0.5;
      const spoke = add(g, 'Spreizspeiche_' + k, new THREE.BoxGeometry(0.03, 0.03, 0.42), iron, Math.sin(ang) * 0.2, 0.42, Math.cos(ang) * 0.2);
      spoke.rotation.y = ang;
    }
    add(g, 'Stativkopf', new THREE.CylinderGeometry(0.085, 0.06, 0.22, 12), brass, 0, 1.16, 0);
    add(g, 'Stativgriff', new THREE.CylinderGeometry(0.02, 0.02, 0.5, 8), brass, 0.3, 1.14, 0.12).rotation.set(1.2, 0, -0.5);
    add(g, 'Kopfschale', new THREE.CylinderGeometry(0.14, 0.09, 0.09, 14), dark, 0, 1.31, 0);

    // --- Leichtere Kamera mit einem Magazin ---------------------------------
    add(g, 'Kamera_Grundplatte', new THREE.BoxGeometry(0.38, 0.05, 0.58), brass, 0, 1.38, 0.02);
    add(g, 'Kamera_Gehaeuse', new THREE.BoxGeometry(0.34, 0.3, 0.48), dark, 0, 1.55, 0.0);
    add(g, 'Kamera_Seitenblech', new THREE.BoxGeometry(0.03, 0.2, 0.34), ivory, 0.175, 1.55, 0.0);
    add(g, 'Kamera_Seitenblech_b', new THREE.BoxGeometry(0.03, 0.2, 0.34), ivory, -0.175, 1.55, 0.0);
    add(g, 'Kamera_Frontplatte', new THREE.BoxGeometry(0.33, 0.28, 0.03), iron, 0, 1.55, 0.25);
    add(g, 'Kamera_Rueckwand', new THREE.BoxGeometry(0.3, 0.26, 0.03), iron, 0, 1.55, -0.25);
    magazine('Magazin', 0.21, 1.88, -0.02);
    const lens = add(g, 'Objektivtubus', new THREE.CylinderGeometry(0.07, 0.082, 0.28, 14), brass, 0, 1.55, 0.37);
    lens.rotation.x = Math.PI / 2;
    add(g, 'Sonnenblende', new THREE.CylinderGeometry(0.14, 0.085, 0.2, 14, 1, true), iron, 0, 1.55, 0.58);
    add(g, 'Sonnenblende_hinter', new THREE.CylinderGeometry(0.14, 0.085, 0.2, 14, 1, true), iron, 0, 1.55, 0.58).rotation.x = Math.PI;
    add(g, 'Objektivglas', new THREE.CircleGeometry(0.062, 16), glass, 0, 1.55, 0.5, false);
    add(g, 'Kamera_Sucher', new THREE.BoxGeometry(0.05, 0.05, 0.22), iron, 0.2, 1.7, 0.05);
    add(g, 'Kamera_Kurbel', new THREE.BoxGeometry(0.04, 0.04, 0.14), brass, -0.2, 1.48, -0.18);
  }

  return g;
}
window.LICHTSPIEL_ASSETS.kameradolly = createLichtspielCameraDolly;
})();

// ---- filmrollen.js (createLichtspielFilmReels) ----
(function () {
'use strict';
const THREE = window.THREE;
const CACHE = {};
function mat(key, color, roughness, metalness) {
  if (!CACHE[key]) {
    const m = new THREE.MeshStandardMaterial({ color: color, roughness: roughness, metalness: metalness || 0 });
    m.name = key;
    CACHE[key] = m;
  }
  return CACHE[key];
}

function add(parent, name, geo, material, x, y, z, cast) {
  const mesh = new THREE.Mesh(geo, material);
  mesh.name = name;
  mesh.position.set(x || 0, y || 0, z || 0);
  const shadow = cast !== false;
  mesh.castShadow = shadow;
  mesh.receiveShadow = shadow;
  parent.add(mesh);
  return mesh;
}

function createLichtspielFilmReels(variant = 'a') {
  const kind = variant === 'b' ? 'b' : 'a';
  const g = new THREE.Group();
  g.name = `Lichtspiel_Filmrollen_${kind}`;
  g.userData.collidable = false;

  const tin = mat('Filmrollen_Blech', 0x484446, 0.42, 0.62);
  const dark = mat('Filmrollen_Graphit', 0x262324, 0.55, 0.42);
  const brass = mat('Filmrollen_Messing', 0xa67d52, 0.4, 0.62);
  const label = mat('Filmrollen_Etikett', 0xe2d1ad, 0.85, 0);
  const film = mat('Filmrollen_Film', 0x2b1d19, 0.5, 0.15);
  const wood = mat('Filmrollen_Holz', 0x5c4334, 0.78, 0.04);

  function makeReel(name, radius) {
    const reel = new THREE.Group();
    reel.name = name;
    add(reel, name + '_Nabe', new THREE.CylinderGeometry(radius * 0.22, radius * 0.22, 0.06, 10), brass, 0, 0, 0).rotation.x = Math.PI / 2;
    for (let i = 0; i < 3; i++) {
      const spoke = add(reel, name + '_Speiche_' + i, new THREE.BoxGeometry(radius * 1.72, radius * 0.15, 0.022), dark, 0, 0, 0);
      spoke.rotation.z = (i * Math.PI) / 3;
    }
    add(reel, name + '_Kranz', new THREE.TorusGeometry(radius, 0.022, 6, 22), dark, 0, 0, 0);
    const wound = add(reel, name + '_Film', new THREE.CylinderGeometry(radius * 0.85, radius * 0.85, 0.036, 20), film, 0, 0, 0);
    wound.rotation.x = Math.PI / 2;
    add(reel, name + '_Achse', new THREE.CylinderGeometry(0.022, 0.022, 0.12, 8), brass, 0, 0, 0).rotation.x = Math.PI / 2;
    return reel;
  }

  function makeCan(name, radius, height, x, y, z, yaw) {
    const can = new THREE.Group();
    can.name = name;
    can.position.set(x, y, z);
    can.rotation.y = yaw || 0;
    g.add(can);
    add(can, name + '_Mantel', new THREE.CylinderGeometry(radius, radius, height, 20), tin, 0, 0, 0);
    add(can, name + '_Rand', new THREE.TorusGeometry(radius, 0.012, 6, 22), brass, 0, height / 2 - 0.006, 0).rotation.x = Math.PI / 2;
    add(can, name + '_Deckel', new THREE.CylinderGeometry(radius * 0.58, radius * 0.58, 0.008, 18), label, 0, height / 2 + 0.004, 0);
    add(can, name + '_Deckelring', new THREE.TorusGeometry(radius * 0.58, 0.008, 5, 20), dark, 0, height / 2 + 0.006, 0).rotation.x = Math.PI / 2;
    add(can, name + '_Verschluss', new THREE.BoxGeometry(0.05, height * 0.55, 0.035), brass, radius + 0.005, 0, 0);
    return can;
  }

  if (kind === 'a') {
    makeCan('Filmdose_unten', 0.28, 0.115, 0, 0.058, 0, 0.25);
    makeCan('Filmdose_mitte', 0.28, 0.115, 0.05, 0.174, 0.03, -0.5);
    makeCan('Filmdose_oben', 0.26, 0.105, -0.02, 0.285, -0.01, 0.8);
    const leaning = makeReel('Lehnende_Rolle', 0.25);
    leaning.position.set(0.5, 0.25, 0.02);
    leaning.rotation.set(0.06, 1.05, 0.2);
    g.add(leaning);
    const flat = makeReel('Liegende_Rolle', 0.23);
    flat.position.set(-0.44, 0.03, 0.36);
    flat.rotation.x = -Math.PI / 2;
    g.add(flat);
    // Filmstreifen-Ende, das sich aus der Rolle auf den Boden ringelt.
    const s1 = add(g, 'Filmstreifen_a', new THREE.BoxGeometry(0.044, 0.008, 0.42), film, 0.34, 0.012, 0.34);
    s1.rotation.y = 0.55;
    const s2 = add(g, 'Filmstreifen_b', new THREE.BoxGeometry(0.044, 0.008, 0.34), film, 0.08, 0.012, 0.56);
    s2.rotation.y = -0.3;
    const loop = add(g, 'Filmstreifen_schleife', new THREE.TorusGeometry(0.11, 0.022, 5, 14, Math.PI * 1.3), film, 0.2, 0.026, 0.4);
    loop.rotation.x = -Math.PI / 2;
    loop.rotation.z = 0.6;
    loop.scale.set(1, 1, 0.3);
    add(g, 'Etikett_klein', new THREE.BoxGeometry(0.16, 0.004, 0.1), label, -0.44, 0.03, 0.12).rotation.y = 0.3;
  } else {
    // Lattenkiste
    add(g, 'Kistenboden', new THREE.BoxGeometry(0.96, 0.05, 0.56), wood, 0, 0.045, 0);
    for (const sx of [-1, 1]) {
      for (const sz of [-1, 1]) {
        add(g, 'Kistenpfosten_' + sx + '_' + sz, new THREE.BoxGeometry(0.055, 0.44, 0.055), wood, sx * 0.455, 0.24, sz * 0.255);
      }
    }
    for (const sz of [-1, 1]) {
      for (let k = 0; k < 2; k++) {
        add(g, 'Kistenlatte_' + sz + '_' + k, new THREE.BoxGeometry(0.96, 0.14, 0.03), wood, 0, 0.15 + k * 0.2, sz * 0.265);
      }
    }
    for (const sx of [-1, 1]) {
      for (let k = 0; k < 2; k++) {
        add(g, 'Kistenseite_' + sx + '_' + k, new THREE.BoxGeometry(0.03, 0.14, 0.56), wood, sx * 0.465, 0.15 + k * 0.2, 0);
      }
    }
    for (const sz of [-1, 1]) {
      add(g, 'Kistenband_' + sz, new THREE.BoxGeometry(0.06, 0.45, 0.012), dark, 0.3, 0.24, sz * 0.285);
      add(g, 'Kistengriff_' + sz, new THREE.TorusGeometry(0.06, 0.014, 5, 12, Math.PI), brass, -0.2, 0.33, sz * 0.3).rotation.z = Math.PI;
    }
    const r1 = makeReel('Rolle_stehend_a', 0.2);
    r1.position.set(-0.24, 0.262, 0.02);
    r1.rotation.y = 0.12;
    g.add(r1);
    const r2 = makeReel('Rolle_stehend_b', 0.2);
    r2.position.set(0.08, 0.262, -0.03);
    r2.rotation.y = -0.1;
    g.add(r2);
    const r3 = makeReel('Rolle_angelehnt', 0.18);
    r3.position.set(0.33, 0.28, 0.31);
    r3.rotation.set(-0.45, 0.2, 0.05);
    g.add(r3);
    makeCan('Filmdose_oben', 0.15, 0.1, -0.3, 0.52, -0.05, 0.6);
    makeCan('Filmdose_Boden', 0.13, 0.09, 0.66, 0.047, 0.1, -0.4);
    makeCan('Filmdose_Boden_b', 0.13, 0.09, 0.68, 0.14, 0.04, 0.9);
  }

  return g;
}
window.LICHTSPIEL_ASSETS.filmrollen = createLichtspielFilmReels;
})();

// ---- regiestuhl.js (createLichtspielDirectorChair) ----
(function () {
'use strict';
const THREE = window.THREE;
const CACHE = {};
function mat(key, color, roughness, metalness) {
  if (!CACHE[key]) {
    const m = new THREE.MeshStandardMaterial({ color: color, roughness: roughness, metalness: metalness || 0 });
    m.name = key;
    CACHE[key] = m;
  }
  return CACHE[key];
}

function add(parent, name, geo, material, x, y, z, cast) {
  const mesh = new THREE.Mesh(geo, material);
  mesh.name = name;
  mesh.position.set(x || 0, y || 0, z || 0);
  const shadow = cast !== false;
  mesh.castShadow = shadow;
  mesh.receiveShadow = shadow;
  parent.add(mesh);
  return mesh;
}

function createLichtspielDirectorChair(variant = 'a') {
  const kind = variant === 'b' ? 'b' : 'a';
  const g = new THREE.Group();
  g.name = `Lichtspiel_Regiestuhl_${kind}`;
  g.userData.collidable = false;

  const wood = mat('Regiestuhl_Holz', 0x5c4334, 0.74, 0.05);
  const canvas = mat('Regiestuhl_Segeltuch', 0xe0cda6, 0.88, 0);
  const burgundy = mat('Regiestuhl_Samt', 0x74263a, 0.78, 0);
  const wineDark = mat('Regiestuhl_Samt_tief', 0x521a2a, 0.8, 0);
  const brass = mat('Regiestuhl_Messing', 0xa67d52, 0.4, 0.62);
  const dark = mat('Regiestuhl_Graphit', 0x262324, 0.55, 0.42);

  if (kind === 'a') {
    // Sitzfläche mit Rahmen
    add(g, 'Sitz', new THREE.BoxGeometry(0.52, 0.045, 0.44), canvas, 0, 0.465, 0);
    for (const sx of [-1, 1]) {
      const rail = add(g, 'Sitzholm_' + sx, new THREE.BoxGeometry(0.035, 0.045, 0.5), wood, sx * 0.275, 0.43, 0);
      rail.rotation.x = 0;
    }
    for (const sz of [-1, 1]) {
      add(g, 'Sitzquerholz_' + sz, new THREE.BoxGeometry(0.55, 0.045, 0.03), wood, 0, 0.43, sz * 0.245);
    }
    // Gekreuzte Klappbeine je Seite (X in der YZ-Ebene)
    for (const sx of [-1, 1]) {
      const legA = add(g, 'Klappbein_a_' + sx, new THREE.BoxGeometry(0.036, 0.84, 0.045), wood, sx * 0.285, 0.36, 0.0);
      legA.rotation.x = 0.42;
      const legB = add(g, 'Klappbein_b_' + sx, new THREE.BoxGeometry(0.036, 0.84, 0.045), wood, sx * 0.305, 0.36, 0.0);
      legB.rotation.x = -0.42;
      add(g, 'Niet_' + sx, new THREE.CylinderGeometry(0.026, 0.026, 0.012, 10), brass, sx * 0.33, 0.37, 0.0).rotation.z = Math.PI / 2;
      // Armlehne
      add(g, 'Armlehne_' + sx, new THREE.BoxGeometry(0.06, 0.035, 0.58), wood, sx * 0.3, 0.73, -0.01);
      add(g, 'Armstuetze_' + sx, new THREE.BoxGeometry(0.035, 0.2, 0.04), wood, sx * 0.3, 0.62, 0.24);
      // Rückenpfosten
      const post = add(g, 'Rueckenpfosten_' + sx, new THREE.BoxGeometry(0.036, 0.5, 0.042), wood, sx * 0.285, 0.95, -0.26);
      post.rotation.x = -0.1;
    }
    // Segeltuch-Rücken mit weinroten Streifen
    const back = new THREE.Group();
    back.name = 'Rueckentuch';
    back.position.set(0, 0.93, -0.25);
    back.rotation.x = -0.1;
    g.add(back);
    add(back, 'Rueckenflaeche', new THREE.BoxGeometry(0.52, 0.36, 0.035), canvas, 0, 0, 0);
    add(back, 'Zierstreifen_oben', new THREE.BoxGeometry(0.52, 0.05, 0.012), burgundy, 0, 0.085, 0.022);
    add(back, 'Zierstreifen_unten', new THREE.BoxGeometry(0.52, 0.05, 0.012), burgundy, 0, -0.085, 0.022);
    add(back, 'Rueckenholm_oben', new THREE.BoxGeometry(0.56, 0.04, 0.045), wood, 0, 0.19, -0.01);
  } else {
    // Salonstuhl: gedrechselte Beine, Samtpolster, Messingfußkappen
    for (const sx of [-1, 1]) {
      for (const sz of [-1, 1]) {
        add(g, 'Bein_' + sx + '_' + sz, new THREE.CylinderGeometry(0.036, 0.022, 0.45, 10), wood, sx * 0.225, 0.235, sz * 0.215);
        add(g, 'Fusskappe_' + sx + '_' + sz, new THREE.CylinderGeometry(0.027, 0.024, 0.05, 10), brass, sx * 0.225, 0.025, sz * 0.215);
      }
    }
    add(g, 'Sitzrahmen', new THREE.BoxGeometry(0.54, 0.07, 0.5), wood, 0, 0.48, 0);
    add(g, 'Sitzkissen', new THREE.BoxGeometry(0.49, 0.12, 0.46), burgundy, 0, 0.57, 0.0);
    add(g, 'Sitzkante', new THREE.BoxGeometry(0.5, 0.03, 0.475), wineDark, 0, 0.52, 0.0);
    for (const sx of [-1, 1]) {
      const stile = add(g, 'Rueckenholm_' + sx, new THREE.BoxGeometry(0.042, 0.66, 0.042), wood, sx * 0.235, 0.86, -0.24);
      stile.rotation.x = -0.1;
    }
    const back = new THREE.Group();
    back.name = 'Rueckenpolster';
    back.position.set(0, 0.92, -0.245);
    back.rotation.x = -0.1;
    g.add(back);
    add(back, 'Polster', new THREE.BoxGeometry(0.44, 0.5, 0.09), burgundy, 0, 0.0, 0.02);
    add(back, 'Polsterkante', new THREE.BoxGeometry(0.46, 0.52, 0.04), wineDark, 0, 0.0, -0.02);
    add(back, 'Rueckenleiste', new THREE.BoxGeometry(0.56, 0.075, 0.055), wood, 0, 0.3, -0.01);
    add(back, 'Nagelleiste', new THREE.BoxGeometry(0.46, 0.022, 0.014), brass, 0, 0.245, 0.062);
    add(back, 'Nagelleiste_unten', new THREE.BoxGeometry(0.46, 0.022, 0.014), brass, 0, -0.245, 0.062);
    add(g, 'Zierknopf', new THREE.SphereGeometry(0.035, 10, 8), brass, 0, 1.2, -0.275);
  }

  return g;
}
window.LICHTSPIEL_ASSETS.regiestuhl = createLichtspielDirectorChair;
})();

// ---- kabeltrommel.js (createLichtspielCableDrum) ----
(function () {
'use strict';
const THREE = window.THREE;
const CACHE = {};
function mat(key, color, roughness, metalness) {
  if (!CACHE[key]) {
    const m = new THREE.MeshStandardMaterial({ color: color, roughness: roughness, metalness: metalness || 0 });
    m.name = key;
    CACHE[key] = m;
  }
  return CACHE[key];
}

function add(parent, name, geo, material, x, y, z, cast) {
  const mesh = new THREE.Mesh(geo, material);
  mesh.name = name;
  mesh.position.set(x || 0, y || 0, z || 0);
  const shadow = cast !== false;
  mesh.castShadow = shadow;
  mesh.receiveShadow = shadow;
  parent.add(mesh);
  return mesh;
}

function createLichtspielCableDrum(variant = 'a') {
  const kind = variant === 'b' ? 'b' : 'a';
  const g = new THREE.Group();
  g.name = `Lichtspiel_Kabeltrommel_${kind}`;
  g.userData.collidable = false;

  const wood = mat('Kabeltrommel_Holz', 0x604736, 0.78, 0.04);
  const woodDark = mat('Kabeltrommel_Kern', 0x3e2d24, 0.82, 0.03);
  const rubber = mat('Kabeltrommel_Gummi', 0x1b1a1b, 0.86, 0.05);
  const brass = mat('Kabeltrommel_Messing', 0xa67d52, 0.42, 0.62);
  const ivory = mat('Kabeltrommel_Elfenbein', 0xdfcda9, 0.7, 0);
  const enamel = mat('Kabeltrommel_Gehaeuse', 0x2b2828, 0.55, 0.4);

  function spool(radius, flange, height) {
    for (const y of [flange / 2, height - flange / 2]) {
      add(g, 'Trommelflansch_' + y, new THREE.CylinderGeometry(radius, radius, flange, 24), wood, 0, y, 0);
    }
    add(g, 'Trommelkern', new THREE.CylinderGeometry(radius * 0.56, radius * 0.56, height - flange * 2, 18), woodDark, 0, height / 2, 0);
    // Flanschbohrungen / Muttern
    for (let k = 0; k < 6; k++) {
      const a = (k * Math.PI) / 3;
      add(g, 'Flanschmutter_' + k, new THREE.CylinderGeometry(0.028, 0.028, 0.022, 8), brass,
        Math.sin(a) * radius * 0.82, height + 0.004, Math.cos(a) * radius * 0.82);
    }
    // Flanschbretter (Fugenlinien auf der Oberseite)
    for (const off of [-0.45, 0.0, 0.45]) {
      add(g, 'Flanschbrett_' + off, new THREE.BoxGeometry(radius * 0.1, 0.012, radius * 1.9), woodDark,
        off * radius, height + 0.004, 0).rotation.y = 0.0;
    }
  }

  if (kind === 'a') {
    spool(0.48, 0.055, 0.95);
    for (let i = 0; i < 5; i++) {
      const coil = add(g, 'Kabelwicklung_' + i, new THREE.TorusGeometry(0.325, 0.05, 8, 26), rubber, 0, 0.22 + i * 0.125, 0);
      coil.rotation.x = Math.PI / 2;
      coil.rotation.z = i * 0.4;
    }
    const wrap = add(g, 'Kabelwicklung_kreuz', new THREE.TorusGeometry(0.34, 0.045, 8, 26), rubber, 0, 0.46, 0);
    wrap.rotation.set(Math.PI / 2, 0, 0.35);
    wrap.scale.set(1, 1, 1.04);
    // Kabelende mit Stecker auf dem Boden
    const trailA = add(g, 'Kabelende_a', new THREE.BoxGeometry(0.05, 0.035, 0.36), rubber, 0.36, 0.03, 0.42);
    trailA.rotation.y = 0.5;
    const trailB = add(g, 'Kabelende_b', new THREE.BoxGeometry(0.05, 0.035, 0.3), rubber, 0.22, 0.03, 0.67);
    trailB.rotation.y = -0.35;
    const plug = add(g, 'Stecker', new THREE.BoxGeometry(0.11, 0.07, 0.17), ivory, 0.12, 0.038, 0.86);
    plug.rotation.y = -0.35;
    add(g, 'Steckerstift_a', new THREE.CylinderGeometry(0.012, 0.012, 0.07, 6), brass, 0.1, 0.038, 0.96).rotation.x = Math.PI / 2;
    add(g, 'Steckerstift_b', new THREE.CylinderGeometry(0.012, 0.012, 0.07, 6), brass, 0.16, 0.038, 0.94).rotation.x = Math.PI / 2;
    add(g, 'Trommelgriff', new THREE.TorusGeometry(0.11, 0.022, 6, 14, Math.PI), brass, 0, 0.955, -0.26).rotation.x = 0.25;
  } else {
    spool(0.38, 0.05, 0.8);
    for (let i = 0; i < 3; i++) {
      const coil = add(g, 'Kabelwicklung_' + i, new THREE.TorusGeometry(0.25, 0.042, 8, 24), rubber, 0, 0.22 + i * 0.14, 0);
      coil.rotation.x = Math.PI / 2;
    }
    // Stromverteiler obenauf
    const boxY = 0.8 + 0.13;
    add(g, 'Verteilerkasten', new THREE.BoxGeometry(0.46, 0.26, 0.3), enamel, 0, boxY, 0);
    add(g, 'Verteilerfront', new THREE.BoxGeometry(0.42, 0.2, 0.02), ivory, 0, boxY, 0.155);
    for (const sx of [-1, 1]) {
      for (const sy of [-1, 1]) {
        add(g, 'Steckdose_' + sx + '_' + sy, new THREE.CylinderGeometry(0.046, 0.046, 0.024, 14), enamel,
          sx * 0.105, boxY + sy * 0.045, 0.17).rotation.x = Math.PI / 2;
        add(g, 'Steckdosenkern_' + sx + '_' + sy, new THREE.CylinderGeometry(0.022, 0.022, 0.03, 8), enamel,
          sx * 0.105, boxY + sy * 0.045, 0.178).rotation.x = Math.PI / 2;
      }
    }
    for (const sx of [-1, 1]) {
      add(g, 'Schalter_' + sx, new THREE.BoxGeometry(0.055, 0.03, 0.03), brass, sx * 0.15, boxY + 0.095, 0.16);
      add(g, 'Kontrolllampe_' + sx, new THREE.SphereGeometry(0.018, 8, 6), ivory, sx * 0.05, boxY + 0.095, 0.168);
    }
    add(g, 'Verteilergriff', new THREE.TorusGeometry(0.1, 0.02, 6, 14, Math.PI), brass, 0, boxY + 0.13, 0).rotation.y = Math.PI / 2;
    add(g, 'Verteilerkabel', new THREE.TorusGeometry(0.2, 0.03, 8, 18, Math.PI * 1.15), rubber, 0.3, 0.72, 0.02).rotation.set(0, Math.PI / 2, -0.4);
    const loop = add(g, 'Kabelring', new THREE.TorusGeometry(0.17, 0.03, 8, 20), rubber, -0.41, 0.42, 0.03);
    loop.rotation.y = Math.PI / 2;
    loop.rotation.z = 0.3;
  }

  return g;
}
window.LICHTSPIEL_ASSETS.kabeltrommel = createLichtspielCableDrum;
})();

// ---- requisitenkoffer.js (createLichtspielPropTrunk) ----
(function () {
'use strict';
const THREE = window.THREE;
const CACHE = {};
function mat(key, color, roughness, metalness) {
  if (!CACHE[key]) {
    const m = new THREE.MeshStandardMaterial({ color: color, roughness: roughness, metalness: metalness || 0 });
    m.name = key;
    CACHE[key] = m;
  }
  return CACHE[key];
}

function add(parent, name, geo, material, x, y, z, cast) {
  const mesh = new THREE.Mesh(geo, material);
  mesh.name = name;
  mesh.position.set(x || 0, y || 0, z || 0);
  const shadow = cast !== false;
  mesh.castShadow = shadow;
  mesh.receiveShadow = shadow;
  parent.add(mesh);
  return mesh;
}

function createLichtspielPropTrunk(variant = 'a') {
  const kind = variant === 'b' ? 'b' : 'a';
  const g = new THREE.Group();
  g.name = `Lichtspiel_Requisitenkoffer_${kind}`;
  g.userData.collidable = false;

  const leather = mat('Requisitenkoffer_Leder', 0x5c3b2b, 0.72, 0.05);
  const leatherDark = mat('Requisitenkoffer_Leder_tief', 0x38241c, 0.75, 0.05);
  const brass = mat('Requisitenkoffer_Messing', 0xa8804f, 0.38, 0.65);
  const ivory = mat('Requisitenkoffer_Elfenbein', 0xe2d1ad, 0.8, 0);
  const burgundy = mat('Requisitenkoffer_Weinrot', 0x74263a, 0.8, 0);
  const amber = mat('Requisitenkoffer_Ocker', 0xbf8a4c, 0.82, 0);
  const wax = mat('Requisitenkoffer_Wachs', 0xf1e2c2, 0.6, 0);

  function cornerCaps(cx, halfW, top, halfD) {
    for (const sx of [-1, 1]) {
      for (const sz of [-1, 1]) {
        add(g, 'Eckbeschlag_unten_' + sx + '_' + sz, new THREE.BoxGeometry(0.075, 0.075, 0.075), brass, cx + sx * (halfW - 0.025), 0.04, sz * (halfD - 0.025));
        add(g, 'Eckbeschlag_oben_' + sx + '_' + sz, new THREE.BoxGeometry(0.075, 0.075, 0.075), brass, cx + sx * (halfW - 0.025), top - 0.04, sz * (halfD - 0.025));
      }
    }
  }

  if (kind === 'a') {
    // Kofferkasten
    add(g, 'Kofferkasten', new THREE.BoxGeometry(0.9, 0.4, 0.56), leather, 0, 0.2, 0);
    cornerCaps(0, 0.45, 0.4, 0.28);
    for (const sx of [-1, 1]) {
      add(g, 'Kofferriemen_' + sx, new THREE.BoxGeometry(0.07, 0.41, 0.575), leatherDark, sx * 0.24, 0.2, 0);
      add(g, 'Kofferschnalle_' + sx, new THREE.BoxGeometry(0.1, 0.06, 0.025), brass, sx * 0.24, 0.3, 0.292);
      add(g, 'Kofferschloss_' + sx, new THREE.BoxGeometry(0.07, 0.07, 0.03), brass, sx * 0.055, 0.37, 0.288);
    }
    add(g, 'Kofferraum', new THREE.BoxGeometry(0.84, 0.02, 0.5), leatherDark, 0, 0.405, 0);
    // Innen: Stoffstapel
    add(g, 'Stoff_weinrot', new THREE.BoxGeometry(0.36, 0.08, 0.3), burgundy, -0.2, 0.445, 0.05);
    add(g, 'Stoff_elfenbein', new THREE.BoxGeometry(0.33, 0.055, 0.27), ivory, -0.19, 0.51, 0.03).rotation.y = 0.08;
    add(g, 'Stoff_ocker', new THREE.BoxGeometry(0.28, 0.05, 0.23), amber, -0.17, 0.56, 0.01).rotation.y = -0.1;
    // Perlenkette auf dem Stoff
    for (let i = 0; i < 6; i++) {
      add(g, 'Perle_' + i, new THREE.SphereGeometry(0.026, 8, 6), ivory, -0.34 + i * 0.062, 0.598 + 0.012 * Math.sin(i * 1.3), 0.11 + 0.07 * Math.sin(i * 0.9));
    }
    // Kerzenleuchter
    add(g, 'Leuchterfuss', new THREE.CylinderGeometry(0.06, 0.075, 0.03, 14), brass, 0.3, 0.425, -0.1);
    add(g, 'Leuchterschaft', new THREE.CylinderGeometry(0.024, 0.03, 0.14, 10), brass, 0.3, 0.5, -0.1);
    add(g, 'Leuchtertasse', new THREE.CylinderGeometry(0.06, 0.035, 0.035, 12), brass, 0.3, 0.585, -0.1);
    add(g, 'Kerze', new THREE.CylinderGeometry(0.022, 0.024, 0.14, 10), wax, 0.3, 0.67, -0.1);
    // Drehbuch
    add(g, 'Drehbuchdecke', new THREE.BoxGeometry(0.27, 0.018, 0.33), leatherDark, 0.16, 0.44, 0.14).rotation.y = 0.25;
    add(g, 'Drehbuchseiten', new THREE.BoxGeometry(0.24, 0.04, 0.3), ivory, 0.16, 0.462, 0.14).rotation.y = 0.25;
    // Aufgestellter Deckel
    const lid = new THREE.Group();
    lid.name = 'Kofferdeckel';
    lid.position.set(0, 0.4, -0.28);
    lid.rotation.x = -1.85;
    g.add(lid);
    add(lid, 'Deckel', new THREE.BoxGeometry(0.9, 0.07, 0.4), leather, 0, 0, 0.2);
    add(lid, 'Deckelfutter', new THREE.BoxGeometry(0.82, 0.02, 0.32), ivory, 0, -0.044, 0.2);
    for (const sx of [-1, 1]) {
      add(lid, 'Deckelriemen_' + sx, new THREE.BoxGeometry(0.07, 0.08, 0.405), leatherDark, sx * 0.24, 0, 0.2);
    }
    add(lid, 'Deckelrand', new THREE.BoxGeometry(0.91, 0.03, 0.03), brass, 0, 0, 0.398);
  } else {
    // Gestapeltes Gepäck
    add(g, 'Reisekoffer_unten', new THREE.BoxGeometry(0.88, 0.36, 0.54), leather, 0, 0.18, 0);
    cornerCaps(0, 0.44, 0.36, 0.27);
    for (const sx of [-1, 1]) {
      add(g, 'Kofferriemen_' + sx, new THREE.BoxGeometry(0.065, 0.37, 0.555), leatherDark, sx * 0.25, 0.18, 0);
      add(g, 'Kofferschnalle_' + sx, new THREE.BoxGeometry(0.095, 0.055, 0.025), brass, sx * 0.25, 0.27, 0.282);
    }
    // Handkoffer schräg obendrauf
    const top = new THREE.Group();
    top.name = 'Handkoffer';
    top.position.set(0.02, 0.5, 0.0);
    top.rotation.y = 0.14;
    g.add(top);
    add(top, 'Handkoffer', new THREE.BoxGeometry(0.72, 0.27, 0.45), leatherDark, 0, 0, 0);
    for (const sx of [-1, 1]) {
      add(top, 'Handkofferriemen_' + sx, new THREE.BoxGeometry(0.06, 0.28, 0.465), leather, sx * 0.2, 0, 0);
      add(top, 'Handkofferschnalle_' + sx, new THREE.BoxGeometry(0.085, 0.05, 0.022), brass, sx * 0.2, 0.05, 0.236);
      add(top, 'Handkofferbeschlag_' + sx, new THREE.BoxGeometry(0.07, 0.07, 0.06), brass, sx * 0.33, 0.105, 0.195);
    }
    add(top, 'Tragebuegel', new THREE.TorusGeometry(0.09, 0.02, 6, 14, Math.PI), brass, 0, 0.15, 0).rotation.y = Math.PI / 2;
    // Hutkassette
    const hat = new THREE.Group();
    hat.name = 'Hutkassette';
    hat.position.set(0.02, 0.635, 0.0);
    top.add(hat);
    add(hat, 'Kassette', new THREE.CylinderGeometry(0.23, 0.23, 0.22, 22), ivory, 0, 0.13, 0);
    add(hat, 'Kassettenband', new THREE.CylinderGeometry(0.236, 0.236, 0.06, 22), burgundy, 0, 0.13, 0);
    add(hat, 'Kassettendeckel', new THREE.CylinderGeometry(0.245, 0.245, 0.035, 22), ivory, 0, 0.255, 0);
    add(hat, 'Kassettenschleife', new THREE.TorusGeometry(0.055, 0.022, 6, 12), burgundy, 0.06, 0.285, 0.02).rotation.x = Math.PI / 2;
    add(hat, 'Kassettenschleife_b', new THREE.TorusGeometry(0.055, 0.022, 6, 12), burgundy, -0.05, 0.285, -0.02).rotation.x = Math.PI / 2;
  }

  return g;
}
window.LICHTSPIEL_ASSETS.requisitenkoffer = createLichtspielPropTrunk;
})();

// ---- kleiderstaender.js (createLichtspielWardrobeRack) ----
(function () {
'use strict';
const THREE = window.THREE;
const CACHE = {};
function mat(key, color, roughness, metalness) {
  if (!CACHE[key]) {
    const m = new THREE.MeshStandardMaterial({ color: color, roughness: roughness, metalness: metalness || 0 });
    m.name = key;
    CACHE[key] = m;
  }
  return CACHE[key];
}

function add(parent, name, geo, material, x, y, z, cast) {
  const mesh = new THREE.Mesh(geo, material);
  mesh.name = name;
  mesh.position.set(x || 0, y || 0, z || 0);
  const shadow = cast !== false;
  mesh.castShadow = shadow;
  mesh.receiveShadow = shadow;
  parent.add(mesh);
  return mesh;
}

function createLichtspielWardrobeRack(variant = 'a') {
  const kind = variant === 'b' ? 'b' : 'a';
  const g = new THREE.Group();
  g.name = `Lichtspiel_Kleiderstaender_${kind}`;
  g.userData.collidable = false;

  const iron = mat('Kleiderstaender_Eisen', 0x201d1d, 0.52, 0.5);
  const brass = mat('Kleiderstaender_Messing', 0xa8804f, 0.4, 0.62);
  const graphite = mat('Kleiderstaender_Stoff_dunkel', 0x322d30, 0.86, 0);
  const ivoryCloth = mat('Kleiderstaender_Stoff_elfenbein', 0xcbb894, 0.86, 0);
  const burgundy = mat('Kleiderstaender_Stoff_weinrot', 0x782840, 0.8, 0);
  const wineDark = mat('Kleiderstaender_Stoff_weinrot_tief', 0x53192b, 0.82, 0);
  const cream = mat('Kleiderstaender_Spitze', 0xe6dcc4, 0.8, 0);
  const wood = mat('Kleiderstaender_Holz', 0x5c4334, 0.75, 0.04);

  function hanger(parent, y) {
    const hook = add(parent, 'Buegelhaken', new THREE.TorusGeometry(0.045, 0.011, 5, 12, Math.PI * 1.4), brass, 0, y + 0.02, 0);
    hook.rotation.z = 0.3;
    add(parent, 'Buegelstange', new THREE.BoxGeometry(0.42, 0.03, 0.04), wood, 0, y - 0.07, 0);
    for (const s of [-1, 1]) {
      add(parent, 'Buegelschulter_' + s, new THREE.BoxGeometry(0.2, 0.025, 0.035), wood, s * 0.11, y - 0.035, 0).rotation.z = 0.3 * s;
    }
  }

  function garments(railY, items) {
    for (const item of items) {
      if (item.type === 'coat') {
        const coat = new THREE.Group();
        coat.name = 'Dunkler_Mantel';
        coat.position.set(item.x, railY, 0);
        g.add(coat);
        hanger(coat, 0);
        add(coat, 'Mantel_Oberteil', new THREE.BoxGeometry(0.44, 0.95, 0.075), graphite, 0, -0.59, 0);
        add(coat, 'Mantel_Saum', new THREE.BoxGeometry(0.5, 0.5, 0.1), graphite, 0, -1.07, 0);
        for (const s of [-1, 1]) {
          add(coat, 'Mantel_Aermel_' + s, new THREE.BoxGeometry(0.11, 0.72, 0.095), graphite, s * 0.275, -0.52, 0).rotation.z = 0.045 * s;
          add(coat, 'Mantel_Revers_' + s, new THREE.BoxGeometry(0.05, 0.3, 0.02), ivoryCloth, s * 0.065, -0.4, 0.046).rotation.z = 0.32 * s;
        }
        for (let i = 0; i < 3; i++) add(coat, 'Mantelknopf_' + i, new THREE.SphereGeometry(0.024, 8, 6), brass, 0.02, -0.5 - i * 0.13, 0.046);
      } else if (item.type === 'dress') {
        const dress = new THREE.Group();
        dress.name = 'Abendkleid';
        dress.position.set(item.x, railY, 0.02);
        g.add(dress);
        hanger(dress, 0);
        add(dress, 'Kleid_Oberteil', new THREE.BoxGeometry(0.32, 0.42, 0.075), burgundy, 0, -0.35, 0);
        add(dress, 'Kleid_Schaerpe', new THREE.BoxGeometry(0.35, 0.07, 0.09), cream, 0, -0.58, 0);
        add(dress, 'Kleid_Rock', new THREE.CylinderGeometry(0.165, 0.4, 1.06, 14), wineDark, 0, -1.12, 0);
        add(dress, 'Kleid_Rock_ueberwurf', new THREE.CylinderGeometry(0.2, 0.335, 0.62, 14), burgundy, 0, -0.9, 0);
        add(dress, 'Kleid_Saum', new THREE.CylinderGeometry(0.41, 0.42, 0.06, 14), cream, 0, -1.62, 0);
        for (const s of [-1, 1]) {
          add(dress, 'Kleid_Traeger_' + s, new THREE.BoxGeometry(0.035, 0.24, 0.03), burgundy, s * 0.1, -0.1, 0.0);
        }
      } else if (item.type === 'trench') {
        const trench = new THREE.Group();
        trench.name = 'Trenchcoat';
        trench.position.set(item.x, railY, -0.02);
        g.add(trench);
        hanger(trench, 0);
        add(trench, 'Trench_Oberteil', new THREE.BoxGeometry(0.42, 0.9, 0.07), ivoryCloth, 0, -0.57, 0);
        add(trench, 'Trench_Saum', new THREE.BoxGeometry(0.48, 0.44, 0.09), ivoryCloth, 0, -1.07, 0);
        add(trench, 'Trench_Guertel', new THREE.BoxGeometry(0.44, 0.07, 0.085), wood, 0, -0.72, 0);
        add(trench, 'Trench_Guertelschnalle', new THREE.BoxGeometry(0.07, 0.06, 0.02), brass, 0.06, -0.72, 0.05);
        for (const s of [-1, 1]) {
          add(trench, 'Trench_Aermel_' + s, new THREE.BoxGeometry(0.105, 0.68, 0.09), ivoryCloth, s * 0.265, -0.5, 0).rotation.z = 0.04 * s;
          add(trench, 'Trench_Kragen_' + s, new THREE.BoxGeometry(0.13, 0.1, 0.03), cream, s * 0.09, -0.17, 0.045).rotation.z = 0.4 * s;
        }
        for (let i = 0; i < 3; i++) add(trench, 'Trenchknopf_' + i, new THREE.SphereGeometry(0.02, 8, 6), wood, -0.02, -0.44 - i * 0.14, 0.046);
      } else if (item.type === 'cape') {
        // Kurzer weinroter Opernumhang mit breitem Kragen (endet über dem Ablagebrett)
        const cape = new THREE.Group();
        cape.name = 'Opernumhang';
        cape.position.set(item.x, railY, 0);
        g.add(cape);
        hanger(cape, 0);
        add(cape, 'Umhang_Kragen', new THREE.BoxGeometry(0.62, 0.14, 0.13), wineDark, 0, -0.12, 0);
        add(cape, 'Umhang_Oberteil', new THREE.BoxGeometry(0.56, 0.7, 0.1), burgundy, 0, -0.52, 0);
        add(cape, 'Umhang_Saum', new THREE.CylinderGeometry(0.29, 0.42, 0.62, 10), wineDark, 0, -1.18, 0);
        add(cape, 'Umhang_Schliesse', new THREE.SphereGeometry(0.05, 10, 8), brass, 0, -0.2, 0.08);
        for (const s of [-1, 1]) {
          add(cape, 'Umhang_Futter_' + s, new THREE.BoxGeometry(0.06, 0.62, 0.02), cream, s * 0.08, -0.56, 0.058).rotation.z = 0.08 * s;
        }
      }
    }
  }

  function umbrella(name, x, z, lean, canopyMat, handleMat) {
    const u = new THREE.Group();
    u.name = name;
    u.position.set(x, 0, z);
    u.rotation.z = lean;
    g.add(u);
    add(u, name + '_Stock', new THREE.CylinderGeometry(0.016, 0.016, 1.32, 8), wood, 0, 0.68, 0);
    add(u, name + '_Huelle', new THREE.CylinderGeometry(0.028, 0.075, 0.72, 10), canopyMat, 0, 0.76, 0);
    add(u, name + '_Griff', new THREE.TorusGeometry(0.055, 0.017, 6, 12, Math.PI), handleMat, 0.055, 1.36, 0).rotation.z = 0;
    return u;
  }

  if (kind === 'a') {
    for (const s of [-1, 1]) {
      add(g, 'Staenderpfosten_' + s, new THREE.CylinderGeometry(0.028, 0.032, 1.52, 10), iron, s * 0.86, 1.2, 0);
      add(g, 'Staenderfuss_a_' + s, new THREE.BoxGeometry(0.06, 0.055, 0.66), iron, s * 0.86, 0.065, 0).rotation.y = 0.62;
      add(g, 'Staenderfuss_b_' + s, new THREE.BoxGeometry(0.06, 0.055, 0.66), iron, s * 0.86, 0.065, 0).rotation.y = -0.62;
      add(g, 'Staenderkappe_' + s, new THREE.SphereGeometry(0.048, 10, 8), brass, s * 0.86, 1.98, 0);
      add(g, 'Staendermuffe_' + s, new THREE.CylinderGeometry(0.05, 0.05, 0.08, 10), brass, s * 0.86, 1.88, 0);
    }
    const rail = add(g, 'Kleiderstange', new THREE.CylinderGeometry(0.027, 0.027, 1.86, 10), iron, 0, 1.89, 0);
    rail.rotation.z = Math.PI / 2;
    const low = add(g, 'Querstrebe', new THREE.CylinderGeometry(0.02, 0.02, 1.72, 8), iron, 0, 0.4, 0);
    low.rotation.z = Math.PI / 2;
    garments(1.89, [{ type: 'coat', x: -0.54 }, { type: 'dress', x: -0.02 }, { type: 'trench', x: 0.5 }]);
  } else {
    for (const s of [-1, 1]) {
      add(g, 'Staenderpfosten_' + s, new THREE.CylinderGeometry(0.026, 0.03, 1.46, 10), iron, s * 0.66, 1.12, 0);
      add(g, 'Staenderfuss_lang_' + s, new THREE.BoxGeometry(0.06, 0.055, 0.56), iron, s * 0.66, 0.065, 0).rotation.y = Math.PI / 2;
      add(g, 'Staenderkappe_' + s, new THREE.SphereGeometry(0.045, 10, 8), brass, s * 0.66, 1.87, 0);
    }
    const rail = add(g, 'Kleiderstange', new THREE.CylinderGeometry(0.025, 0.025, 1.42, 10), iron, 0, 1.79, 0);
    rail.rotation.z = Math.PI / 2;
    add(g, 'Ablagebrett', new THREE.BoxGeometry(1.34, 0.04, 0.46), wood, 0, 0.3, 0);
    add(g, 'Ablagewange_a', new THREE.BoxGeometry(0.05, 0.3, 0.4), wood, -0.64, 0.15, 0);
    add(g, 'Ablagewange_b', new THREE.BoxGeometry(0.05, 0.3, 0.4), wood, 0.64, 0.15, 0);
    garments(1.79, [{ type: 'cape', x: -0.36 }, { type: 'coat', x: 0.06 }]);
    umbrella('Regenschirm_a', 0.46, 0.1, -0.13, graphite, brass);
    umbrella('Regenschirm_b', 0.54, -0.05, -0.09, burgundy, ivoryCloth);
    // Stiefel
    for (const sx of [-0.5, -0.36]) {
      add(g, 'Stiefel_Schaft_' + sx, new THREE.CylinderGeometry(0.052, 0.06, 0.3, 10), wineDark, sx, 0.47, 0.02);
      add(g, 'Stiefel_Fuss_' + sx, new THREE.BoxGeometry(0.095, 0.07, 0.25), wineDark, sx, 0.355, 0.08);
    }
    // Hutkassette
    add(g, 'Hutkassette', new THREE.CylinderGeometry(0.17, 0.17, 0.18, 20), ivoryCloth, 0.12, 0.41, 0.0);
    add(g, 'Hutkassettenband', new THREE.CylinderGeometry(0.174, 0.174, 0.05, 20), burgundy, 0.12, 0.42, 0.0);
    add(g, 'Hutkassettendeckel', new THREE.CylinderGeometry(0.18, 0.18, 0.03, 20), ivoryCloth, 0.12, 0.5, 0.0);
  }

  return g;
}
window.LICHTSPIEL_ASSETS.kleiderstaender = createLichtspielWardrobeRack;
})();

// ---- kulissenbaum.js (createLichtspielSceneryTree) ----
(function () {
'use strict';
const THREE = window.THREE;
const CACHE = {};
function mat(key, color, roughness, metalness) {
  if (!CACHE[key]) {
    const m = new THREE.MeshStandardMaterial({ color: color, roughness: roughness, metalness: metalness || 0 });
    m.name = key;
    CACHE[key] = m;
  }
  return CACHE[key];
}

function add(parent, name, geo, material, x, y, z, cast) {
  const mesh = new THREE.Mesh(geo, material);
  mesh.name = name;
  mesh.position.set(x || 0, y || 0, z || 0);
  const shadow = cast !== false;
  mesh.castShadow = shadow;
  mesh.receiveShadow = shadow;
  parent.add(mesh);
  return mesh;
}

// Scheibe in der XY-Ebene (Dicke entlang z), optional oval (ry streckt y).
function disc(parent, name, radius, material, x, y, z, ry, cast) {
  const mesh = add(parent, name, new THREE.CylinderGeometry(radius, radius, 0.05, 22), material, x, y, z, cast);
  mesh.rotation.x = Math.PI / 2;
  if (ry && ry !== 1) mesh.scale.set(1, 1, ry);
  return mesh;
}

function createLichtspielSceneryTree(variant = 'a') {
  const kind = variant === 'b' ? 'b' : 'a';
  const g = new THREE.Group();
  g.name = `Lichtspiel_Kulissenbaum_${kind}`;
  g.userData.collidable = false;

  const edge = mat('Kulissenbaum_Rand', 0x372c25, 0.9, 0);
  const mossDark = mat('Kulissenbaum_Moos_dunkel', 0x4a5a3f, 0.92, 0);
  const moss = mat('Kulissenbaum_Moos', 0x62734b, 0.92, 0);
  const mossLight = mat('Kulissenbaum_Moos_hell', 0x808f5d, 0.92, 0);
  const trunk = mat('Kulissenbaum_Stamm', 0x6b503a, 0.9, 0);
  const wood = mat('Kulissenbaum_Gestell', 0x352924, 0.82, 0.05);

  // --- Gemeinsames A-Gestell hinter dem Flach --------------------------------
  for (const s of [-1, 1]) {
    const leg = add(g, 'Gestellbein_' + s, new THREE.BoxGeometry(0.065, 1.3, 0.055), wood, s * 0.34, 0.63, -0.12);
    leg.rotation.x = 0.16;
  }
  const strut = add(g, 'Gestellstrebe', new THREE.BoxGeometry(0.06, 0.95, 0.05), wood, 0, 0.47, -0.255);
  strut.rotation.x = -0.3;
  add(g, 'Gestellquerholz', new THREE.BoxGeometry(0.8, 0.05, 0.045), wood, 0, 0.3, -0.16);

  if (kind === 'a') {
    // Dunkler Rand (ausgesägte Kontur)
    disc(g, 'Kontur_Krone', 0.74, edge, 0, 2.24, -0.045);
    disc(g, 'Kontur_links', 0.54, edge, -0.54, 1.86, -0.045);
    disc(g, 'Kontur_rechts', 0.54, edge, 0.54, 1.9, -0.045);
    add(g, 'Kontur_Stamm', new THREE.BoxGeometry(0.34, 1.5, 0.05), edge, 0, 0.78, -0.045);
    for (const s of [-1, 1]) {
      const root = add(g, 'Kontur_Wurzel_' + s, new THREE.BoxGeometry(0.12, 0.42, 0.05), edge, s * 0.2, 0.14, -0.045);
      root.rotation.z = -0.55 * s;
    }
    // Bemalte Krone
    disc(g, 'Krone', 0.66, moss, 0, 2.24, 0.0);
    disc(g, 'Krone_links', 0.46, mossDark, -0.5, 1.88, 0.0);
    disc(g, 'Krone_rechts', 0.46, moss, 0.5, 1.92, 0.0);
    disc(g, 'Krone_Licht', 0.32, mossLight, 0.12, 2.36, 0.02);
    disc(g, 'Krone_Licht_klein', 0.17, mossLight, -0.28, 2.0, 0.02);
    disc(g, 'Krone_Schatten', 0.2, mossDark, 0.46, 1.78, 0.03);
    // Stamm und Äste (bemalt)
    add(g, 'Stamm', new THREE.BoxGeometry(0.26, 1.56, 0.045), trunk, 0, 0.8, 0.0);
    for (const s of [-1, 1]) {
      const branch = add(g, 'Ast_' + s, new THREE.BoxGeometry(0.09, 0.5, 0.04), trunk, s * 0.2, 1.5, 0.005);
      branch.rotation.z = -0.6 * s;
      const root = add(g, 'Wurzel_' + s, new THREE.BoxGeometry(0.09, 0.38, 0.04), trunk, s * 0.18, 0.14, 0.0);
      root.rotation.z = -0.55 * s;
    }
    add(g, 'Stamm_Schatten', new THREE.BoxGeometry(0.07, 1.3, 0.052), wood, 0.07, 0.75, 0.004);
    // Einzelne bemalte Blätterpunkte
    const leaves = [[-0.42, 2.5, 0.09], [0.36, 2.62, 0.08], [-0.7, 1.95, 0.08], [0.72, 2.1, 0.08], [0.04, 1.86, 0.07]];
    for (let i = 0; i < leaves.length; i++) {
      disc(g, 'Blatt_' + i, leaves[i][2], i % 2 ? mossLight : mossDark, leaves[i][0], leaves[i][1], 0.036);
    }
    // Querlatte auf der Rückseite zur Versteifung
    add(g, 'Rueckenlatte', new THREE.BoxGeometry(1.35, 0.07, 0.04), wood, 0, 1.0, -0.06);
  } else {
    // Zypresse (schmale, hohe Kontur)
    disc(g, 'Kontur_Krone', 0.6, edge, 0, 1.92, -0.045, 2.3);
    disc(g, 'Kontur_Busch_links', 0.38, edge, -0.44, 0.42, -0.045);
    disc(g, 'Kontur_Busch_rechts', 0.32, edge, 0.4, 0.34, -0.045);
    add(g, 'Kontur_Stamm', new THREE.BoxGeometry(0.24, 0.62, 0.05), edge, 0, 0.32, -0.045);
    disc(g, 'Krone', 0.52, mossDark, 0, 1.92, 0.0, 2.3);
    disc(g, 'Krone_Licht', 0.27, moss, 0.05, 2.2, 0.02, 2.35);
    disc(g, 'Krone_Spitze', 0.13, mossLight, 0.02, 2.82, 0.036, 2.2);
    disc(g, 'Busch_links', 0.3, moss, -0.44, 0.42, 0.0);
    disc(g, 'Busch_links_Licht', 0.15, mossLight, -0.48, 0.5, 0.022);
    disc(g, 'Busch_rechts', 0.24, mossDark, 0.4, 0.34, 0.0);
    add(g, 'Stamm', new THREE.BoxGeometry(0.2, 0.7, 0.045), trunk, 0, 0.36, 0.0);
    add(g, 'Stamm_Schatten', new THREE.BoxGeometry(0.06, 0.55, 0.052), wood, 0.05, 0.32, 0.004);
    add(g, 'Rueckenlatte', new THREE.BoxGeometry(0.95, 0.07, 0.04), wood, 0, 0.95, -0.06);
    const tips = [[-0.14, 2.45, 0.07], [0.16, 2.62, 0.06], [-0.2, 1.86, 0.07], [0.22, 1.66, 0.06]];
    for (let i = 0; i < tips.length; i++) {
      disc(g, 'Nadelbusch_' + i, tips[i][2], i % 2 ? mossDark : mossLight, tips[i][0], tips[i][1], 0.04);
    }
  }

  return g;
}
window.LICHTSPIEL_ASSETS.kulissenbaum = createLichtspielSceneryTree;
})();

// ---- schminktisch.js (createLichtspielVanity) ----
(function () {
'use strict';
const THREE = window.THREE;
const CACHE = {};
function mat(key, color, roughness, metalness, extra) {
  if (!CACHE[key]) {
    const cfg = Object.assign({ color: color, roughness: roughness, metalness: metalness || 0 }, extra || {});
    const m = new THREE.MeshStandardMaterial(cfg);
    m.name = key;
    CACHE[key] = m;
  }
  return CACHE[key];
}

function add(parent, name, geo, material, x, y, z, cast) {
  const mesh = new THREE.Mesh(geo, material);
  mesh.name = name;
  mesh.position.set(x || 0, y || 0, z || 0);
  const shadow = cast !== false;
  mesh.castShadow = shadow;
  mesh.receiveShadow = shadow;
  parent.add(mesh);
  return mesh;
}

function createLichtspielVanity(variant = 'a') {
  const kind = variant === 'b' ? 'b' : 'a';
  const g = new THREE.Group();
  g.name = `Lichtspiel_Schminktisch_${kind}`;
  g.userData.collidable = false;

  const wood = mat('Schminktisch_Holz', 0x5c4334, 0.72, 0.05);
  const woodDark = mat('Schminktisch_Holz_tief', 0x3c2b22, 0.78, 0.04);
  const brass = mat('Schminktisch_Messing', 0xa8804f, 0.38, 0.65);
  const ivory = mat('Schminktisch_Elfenbein', 0xe2d1ad, 0.78, 0.0);
  const burgundy = mat('Schminktisch_Samt', 0x74263a, 0.82, 0.0);
  const wineDark = mat('Schminktisch_Samt_tief', 0x521a2a, 0.84, 0.0);
  const mirror = mat('Schminktisch_Spiegel', 0xb9c2cc, 0.12, 0.82, { emissive: 0xffe2bb, emissiveIntensity: 0.24 });
  const bulb = new THREE.MeshStandardMaterial({
    color: 0xfff2d6, emissive: 0xffc67a, emissiveIntensity: 1.05, roughness: 0.3,
  });
  bulb.name = 'Schminktisch_Gluehbirne';

  function bulbAt(parent, name, x, y, z) {
    add(parent, name + '_Fassung', new THREE.CylinderGeometry(0.036, 0.042, 0.055, 10), brass, x, y, z - 0.035).rotation.x = Math.PI / 2;
    add(parent, name, new THREE.SphereGeometry(0.052, 12, 10), bulb, x, y, z, false);
  }

  if (kind === 'a') {
    // --- Tisch ---------------------------------------------------------------
    add(g, 'Tischplatte', new THREE.BoxGeometry(1.5, 0.06, 0.58), wood, 0, 0.83, 0);
    add(g, 'Tischzarge', new THREE.BoxGeometry(1.38, 0.1, 0.5), woodDark, 0, 0.76, 0);
    for (const sx of [-1, 1]) {
      for (const sz of [-1, 1]) {
        add(g, 'Tischbein_' + sx + '_' + sz, new THREE.CylinderGeometry(0.04, 0.028, 0.8, 10), wood, sx * 0.68, 0.4, sz * 0.22);
      }
      add(g, 'Schublade_' + sx, new THREE.BoxGeometry(0.42, 0.08, 0.025), ivory, sx * 0.36, 0.765, 0.256);
      add(g, 'Schubladenknopf_' + sx, new THREE.SphereGeometry(0.026, 8, 6), brass, sx * 0.36, 0.765, 0.276);
    }
    add(g, 'Tischboden', new THREE.BoxGeometry(1.24, 0.03, 0.4), woodDark, 0, 0.25, 0);
    add(g, 'Tischschuerze', new THREE.BoxGeometry(1.2, 0.32, 0.02), burgundy, 0, 0.5, 0.245);

    // --- Dreiteiliger Spiegel -------------------------------------------------
    add(g, 'Spiegelruecken', new THREE.BoxGeometry(1.06, 1.02, 0.05), woodDark, 0, 1.43, -0.21);
    add(g, 'Spiegelflaeche', new THREE.BoxGeometry(0.86, 0.84, 0.03), mirror, 0, 1.43, -0.172);
    for (const sy of [-1, 1]) {
      add(g, 'Spiegelrahmen_quer_' + sy, new THREE.BoxGeometry(0.94, 0.045, 0.055), brass, 0, 1.43 + sy * 0.435, -0.165);
    }
    for (const sx of [-1, 1]) {
      add(g, 'Spiegelrahmen_seit_' + sx, new THREE.BoxGeometry(0.045, 0.92, 0.055), brass, sx * 0.45, 1.43, -0.165);
      add(g, 'Spiegelfluegel_' + sx, new THREE.BoxGeometry(0.3, 0.88, 0.045), woodDark, sx * 0.68, 1.43, -0.13).rotation.y = -sx * 0.45;
      add(g, 'Spiegelfluegelglas_' + sx, new THREE.BoxGeometry(0.21, 0.72, 0.03), mirror, sx * 0.68 + 0.02 * sx, 1.43, -0.1).rotation.y = -sx * 0.45;
    }
    // Glühbirnen am Rahmen
    let bi = 0;
    for (const x of [-0.38, -0.19, 0, 0.19, 0.38]) bulbAt(g, 'Birne_oben_' + (bi++), x, 1.905, -0.115);
    for (const sx of [-1, 1]) {
      for (const y of [1.66, 1.43, 1.2]) bulbAt(g, 'Birne_seite_' + (bi++), sx * 0.5, y, -0.115);
    }
    for (const x of [-0.22, 0.22]) bulbAt(g, 'Birne_unten_' + (bi++), x, 0.975, -0.115);

    // --- Frisierutensilien ----------------------------------------------------
    add(g, 'Puderdose', new THREE.CylinderGeometry(0.085, 0.085, 0.05, 16), ivory, -0.46, 0.885, 0.08);
    add(g, 'Puderdosendeckel', new THREE.CylinderGeometry(0.088, 0.088, 0.016, 16), brass, -0.46, 0.92, 0.08);
    add(g, 'Parfuemflakon', new THREE.CylinderGeometry(0.045, 0.058, 0.13, 10), ivory, -0.06, 0.925, 0.12);
    add(g, 'Parfuemhals', new THREE.CylinderGeometry(0.018, 0.02, 0.035, 8), brass, -0.06, 1.005, 0.12);
    add(g, 'Parfuemstopfen', new THREE.SphereGeometry(0.032, 10, 8), burgundy, -0.06, 1.04, 0.12);
    add(g, 'Parfuemflakon_b', new THREE.CylinderGeometry(0.036, 0.048, 0.1, 10), burgundy, 0.1, 0.91, 0.05);
    add(g, 'Parfuemstopfen_b', new THREE.SphereGeometry(0.026, 10, 8), brass, 0.1, 0.975, 0.05);
    add(g, 'Haarbuerste_Griff', new THREE.CylinderGeometry(0.02, 0.026, 0.2, 8), wood, 0.44, 0.875, 0.06).rotation.z = Math.PI / 2;
    add(g, 'Haarbuerste_Borsten', new THREE.BoxGeometry(0.1, 0.035, 0.09), woodDark, 0.54, 0.87, 0.06);
    add(g, 'Brief', new THREE.BoxGeometry(0.22, 0.012, 0.15), ivory, 0.24, 0.866, 0.16).rotation.y = 0.3;

    // --- Frisierhocker (unter die Tischkante geschoben) -----------------------
    add(g, 'Hockerpolster', new THREE.CylinderGeometry(0.2, 0.22, 0.09, 16), burgundy, 0, 0.52, 0.32);
    add(g, 'Hockerkante', new THREE.CylinderGeometry(0.225, 0.225, 0.03, 16), wineDark, 0, 0.49, 0.32);
    for (let k = 0; k < 3; k++) {
      const a = (k * Math.PI * 2) / 3 + 0.5;
      add(g, 'Hockerbein_' + k, new THREE.CylinderGeometry(0.026, 0.02, 0.46, 8), wood,
        Math.sin(a) * 0.15, 0.24, 0.32 + Math.cos(a) * 0.15);
    }
  } else {
    // --- Schwenkspiegel (Cheval) ---------------------------------------------
    for (const sx of [-1, 1]) {
      add(g, 'Fussholm_' + sx, new THREE.BoxGeometry(0.07, 0.07, 0.62), wood, sx * 0.36, 0.07, 0);
      for (const sz of [-1, 1]) {
        add(g, 'Rolle_' + sx + '_' + sz, new THREE.SphereGeometry(0.05, 10, 8), brass, sx * 0.36, 0.05, sz * 0.27);
      }
      add(g, 'Pfosten_' + sx, new THREE.CylinderGeometry(0.034, 0.038, 1.78, 10), wood, sx * 0.38, 0.98, 0);
      add(g, 'Pfostenkappe_' + sx, new THREE.SphereGeometry(0.052, 10, 8), brass, sx * 0.38, 1.9, 0);
      add(g, 'Schwenkbolzen_' + sx, new THREE.CylinderGeometry(0.05, 0.05, 0.05, 12), brass, sx * 0.4, 1.15, 0).rotation.z = Math.PI / 2;
      add(g, 'Querholm_' + sx, new THREE.CylinderGeometry(0.022, 0.022, 0.5, 8), woodDark, sx * 0.38, 0.75, 0);
    }
    add(g, 'Unterholm', new THREE.CylinderGeometry(0.024, 0.024, 0.76, 8), wood, 0, 0.2, 0).rotation.z = Math.PI / 2;
    const frame = new THREE.Group();
    frame.name = 'Spiegelrahmen';
    frame.position.set(0, 1.15, 0);
    frame.rotation.x = -0.1;
    g.add(frame);
    add(frame, 'Rahmen', new THREE.BoxGeometry(0.68, 1.52, 0.06), woodDark, 0, 1.15 - 1.15, 0);
    add(frame, 'Rahmenglas', new THREE.BoxGeometry(0.56, 1.38, 0.03), mirror, 0, 0, 0.04);
    for (const sy of [-1, 1]) {
      add(frame, 'Rahmenleiste_quer_' + sy, new THREE.BoxGeometry(0.62, 0.045, 0.06), brass, 0, sy * 0.7, 0.05);
    }
    for (const sx of [-1, 1]) {
      add(frame, 'Rahmenleiste_seit_' + sx, new THREE.BoxGeometry(0.045, 1.42, 0.06), brass, sx * 0.29, 0, 0.05);
      add(frame, 'Rahmenbogen_' + sx, new THREE.TorusGeometry(0.16, 0.035, 6, 16, Math.PI), woodDark, sx * 0.14, 0.72, 0);
    }
    let bi = 0;
    for (const x of [-0.2, 0, 0.2]) bulbAt(frame, 'Birne_oben_' + (bi++), x, 0.635, 0.075);
    for (const x of [-0.2, 0, 0.2]) bulbAt(frame, 'Birne_unten_' + (bi++), x, -0.635, 0.075);
    add(frame, 'Spiegelknauf', new THREE.SphereGeometry(0.045, 10, 8), brass, 0, 0.86, 0);
  }

  g.userData.pulse = [{ mat: bulb, base: 1.05, amp: 0.1, speed: 1.4, phase: kind === 'b' ? 1.1 : 0 }];
  return g;
}
window.LICHTSPIEL_ASSETS.schminktisch = createLichtspielVanity;
})();

// ---- filmplakat.js (createLichtspielFilmPoster) ----
(function () {
'use strict';
const THREE = window.THREE;
/* i18n: t() über window.I18N (js/i18n.js). Fehlt es (z. B. standalone Viewer),
   gilt der bisherige deutsche Text als Fallback. */
function i18nT(key, vars, fallback) {
  const I = (typeof window !== 'undefined') ? window.I18N : null;
  return (I && typeof I.t === 'function') ? I.t(key, vars, fallback) : fallback;
}

const CACHE = {};
const POSTERS = {};
function mat(key, color, roughness, metalness) {
  if (!CACHE[key]) {
    const m = new THREE.MeshStandardMaterial({ color: color, roughness: roughness, metalness: metalness || 0 });
    m.name = key;
    CACHE[key] = m;
  }
  return CACHE[key];
}

function add(parent, name, geo, material, x, y, z, cast) {
  const mesh = new THREE.Mesh(geo, material);
  mesh.name = name;
  mesh.position.set(x || 0, y || 0, z || 0);
  const shadow = cast !== false;
  mesh.castShadow = shadow;
  mesh.receiveShadow = shadow;
  parent.add(mesh);
  return mesh;
}

function speckle(ctx, w, h, seed, count, alpha) {
  let s = seed;
  const rnd = () => { s = (Math.imul(s, 1664525) + 1013904223) >>> 0; return s / 4294967296; };
  for (let i = 0; i < count; i++) {
    const x = rnd() * w, y = rnd() * h, r = 2 + rnd() * 16;
    ctx.fillStyle = rnd() > 0.5 ? 'rgba(30,20,16,' + (alpha * rnd()).toFixed(3) + ')' : 'rgba(255,240,210,' + (alpha * 0.6 * rnd()).toFixed(3) + ')';
    ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
  }
}

function paintAll(kind, c) {
  const W = 384, H = 576;
  if (kind === 'a') {
    // --- DIE REGENSTADT: Sepia-Papier, weinroter Rahmen ----------------------
    c.fillStyle = '#d6c096'; c.fillRect(0, 0, W, H);
    speckle(c, W, H, 0x51a7, 70, 0.1);
    c.strokeStyle = '#68202f'; c.lineWidth = 16; c.strokeRect(10, 10, W - 20, H - 20);
    c.strokeStyle = '#b4894c'; c.lineWidth = 3; c.strokeRect(28, 28, W - 56, H - 56);
    c.fillStyle = '#241d1e'; c.textAlign = 'center';
    c.font = 'bold 17px Georgia, serif';
    c.fillText(i18nT('models.filmplakat.a.header', null, 'LICHTSPIEL-THEATER  ·  PREMIERE'), W / 2, 62);
    c.font = 'bold 46px Georgia, serif';
    c.fillText(i18nT('models.filmplakat.a.title1', null, 'DIE'), W / 2, 112);
    c.font = 'bold 43px Georgia, serif';
    c.fillText(i18nT('models.filmplakat.a.title2', null, 'REGENSTADT'), W / 2, 160);
    c.fillStyle = '#68202f'; c.font = 'italic 17px Georgia, serif';
    c.fillText(i18nT('models.filmplakat.a.tagline', null, 'Ein Stummfilm in vier Akten'), W / 2, 188);
    // Nachthimmel im Bildfeld
    const sky = c.createLinearGradient(0, 204, 0, 462);
    sky.addColorStop(0, '#2a2430'); sky.addColorStop(0.6, '#4c3a3c'); sky.addColorStop(1, '#7a5a48');
    c.fillStyle = sky; c.fillRect(34, 204, W - 68, 258);
    // Mond
    c.fillStyle = '#ecd9ae'; c.beginPath(); c.arc(300, 246, 20, 0, Math.PI * 2); c.fill();
    c.fillStyle = '#3a3038'; c.beginPath(); c.arc(292, 242, 17, 0, Math.PI * 2); c.fill();
    // Giebelzeile
    const houses = [
      { x: 40, w: 86, eave: 386, peak: 318, c: '#3a2e2b' },
      { x: 122, w: 78, eave: 372, peak: 296, c: '#463734' },
      { x: 196, w: 94, eave: 392, peak: 326, c: '#342a28' },
      { x: 286, w: 64, eave: 398, peak: 344, c: '#3f322f' },
    ];
    for (const h of houses) {
      c.fillStyle = h.c;
      c.beginPath();
      c.moveTo(h.x, 462); c.lineTo(h.x, h.eave); c.lineTo(h.x + h.w / 2, h.peak);
      c.lineTo(h.x + h.w, h.eave); c.lineTo(h.x + h.w, 462); c.closePath(); c.fill();
      // Schornstein
      c.fillRect(h.x + h.w * 0.68, h.peak + 16, 9, 22);
      // erleuchtete Fenster
      for (const wx of [0.26, 0.68]) {
        for (const wy of [0.42, 0.66]) {
          const lit = ((h.x + wx * 100 + wy * 50) | 0) % 3 !== 0;
          c.fillStyle = lit ? '#f0b45e' : '#221a19';
          c.fillRect(h.x + h.w * wx - 6, h.eave + 12 + (h.wy || 0) + (462 - h.eave) * wy * 0.5, 12, 17);
        }
      }
    }
    // Straßenlaterne
    c.strokeStyle = '#1d1717'; c.lineWidth = 4;
    c.beginPath(); c.moveTo(250, 462); c.lineTo(250, 404); c.stroke();
    const glow = c.createRadialGradient(250, 400, 2, 250, 400, 46);
    glow.addColorStop(0, 'rgba(255,205,120,0.95)'); glow.addColorStop(0.35, 'rgba(255,180,90,0.45)'); glow.addColorStop(1, 'rgba(255,170,80,0)');
    c.fillStyle = glow; c.beginPath(); c.arc(250, 400, 46, 0, Math.PI * 2); c.fill();
    c.fillStyle = '#ffe6b4'; c.beginPath(); c.arc(250, 400, 7, 0, Math.PI * 2); c.fill();
    // Regen
    c.strokeStyle = 'rgba(240,228,205,0.55)'; c.lineWidth = 1.2;
    let seed = 0x8ea1;
    const rnd = () => { seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0; return seed / 4294967296; };
    for (let i = 0; i < 120; i++) {
      const x = 36 + rnd() * (W - 72), y = 206 + rnd() * 250, l = 10 + rnd() * 20;
      c.beginPath(); c.moveTo(x, y); c.lineTo(x - l * 0.32, y + l); c.stroke();
    }
    // Pfützen
    c.fillStyle = 'rgba(240,205,140,0.35)';
    c.beginPath(); c.ellipse(150, 450, 34, 5, 0, 0, Math.PI * 2); c.fill();
    c.beginPath(); c.ellipse(300, 446, 22, 4, 0, 0, Math.PI * 2); c.fill();
    // Fußleiste
    c.fillStyle = '#68202f'; c.fillRect(34, 474, W - 68, 44);
    c.fillStyle = '#ead7b0'; c.font = 'bold 17px Georgia, serif';
    c.fillText(i18nT('models.filmplakat.a.director', null, 'REGIE: MARA LICHTER'), W / 2, 494);
    c.font = '15px Georgia, serif';
    c.fillText(i18nT('models.filmplakat.a.showtime', null, 'J E D E N   A B E N D   ·   2 0   U H R'), W / 2, 512);
    c.fillStyle = '#241d1e'; c.font = 'bold 15px Georgia, serif';
    c.fillText(i18nT('models.filmplakat.a.tickets', null, 'KARTEN AN DER ABENDKASSE'), W / 2, 540);
  } else {
    // --- SALON DER NACHT: Weinrot, Art-déco-Fächer in Creme und Gold ----------
    c.fillStyle = '#5c1c2c'; c.fillRect(0, 0, W, H);
    speckle(c, W, H, 0x5a10, 60, 0.12);
    c.strokeStyle = '#d9b374'; c.lineWidth = 4; c.strokeRect(16, 16, W - 32, H - 32);
    c.strokeStyle = '#d9b374'; c.lineWidth = 1.5; c.strokeRect(26, 26, W - 52, H - 52);
    c.textAlign = 'center';
    c.fillStyle = '#f0dfbc'; c.font = 'bold 50px Georgia, serif';
    c.fillText(i18nT('models.filmplakat.b.title1', null, 'SALON'), W / 2, 98);
    c.fillStyle = '#d9b374'; c.font = 'bold 38px Georgia, serif';
    c.fillText(i18nT('models.filmplakat.b.title2', null, 'DER NACHT'), W / 2, 144);
    c.fillStyle = '#f0dfbc'; c.font = 'italic 15px Georgia, serif';
    c.fillText(i18nT('models.filmplakat.b.tagline', null, 'Ein Farbenrausch in drei Bildern'), W / 2, 174);
    // Fächer
    const px = W / 2, py = 408, R = 212, slats = 15, half = 1.32;
    for (let i = 0; i < slats; i++) {
      const a0 = -Math.PI / 2 - half + (2 * half * i) / slats;
      const a1 = -Math.PI / 2 - half + (2 * half * (i + 1)) / slats;
      c.fillStyle = i % 2 === 0 ? '#ecdab4' : '#c79a55';
      c.beginPath(); c.moveTo(px, py);
      c.arc(px, py, R, a0, a1); c.closePath(); c.fill();
      c.strokeStyle = 'rgba(60,20,28,0.55)'; c.lineWidth = 1.4;
      c.beginPath(); c.moveTo(px, py);
      c.lineTo(px + Math.cos(a0) * R, py + Math.sin(a0) * R); c.stroke();
    }
    // Innenbogen + Schattenbogen
    c.strokeStyle = '#8e2c3f'; c.lineWidth = 16; c.beginPath(); c.arc(px, py, R * 0.42, 0, Math.PI * 2); c.stroke();
    c.strokeStyle = '#d9b374'; c.lineWidth = 4; c.beginPath(); c.arc(px, py, R * 0.42 + 11, 0, Math.PI * 2); c.stroke();
    c.fillStyle = '#d9b374'; c.beginPath(); c.arc(px, py, 30, 0, Math.PI * 2); c.fill();
    c.fillStyle = '#5c1c2c'; c.beginPath(); c.arc(px, py, 16, 0, Math.PI * 2); c.fill();
    // Art-déco-Strahlen und Sterne
    c.fillStyle = '#f0dfbc';
    for (const [sx, sy, sr] of [[74, 226, 9], [312, 218, 8], [96, 300, 6], [296, 296, 7], [52, 372, 5], [334, 360, 6]]) {
      c.beginPath(); c.moveTo(sx, sy - sr); c.lineTo(sx + sr * 0.35, sy - sr * 0.35); c.lineTo(sx + sr, sy);
      c.lineTo(sx + sr * 0.35, sy + sr * 0.35); c.lineTo(sx, sy + sr); c.lineTo(sx - sr * 0.35, sy + sr * 0.35);
      c.lineTo(sx - sr, sy); c.lineTo(sx - sr * 0.35, sy - sr * 0.35); c.closePath(); c.fill();
    }
    c.fillStyle = '#d9b374'; c.fillRect(58, 436, W - 116, 3);
    c.fillStyle = '#f0dfbc'; c.font = 'bold 17px Georgia, serif';
    c.fillText(i18nT('models.filmplakat.b.footer', null, 'LICHTSPIEL  ·  SALONBÜHNE'), W / 2, 468);
    c.fillStyle = '#d9b374'; c.font = 'italic 16px Georgia, serif';
    c.fillText(i18nT('models.filmplakat.b.limited', null, 'Nur drei Tage – mit Klavier und Kerzenschein'), W / 2, 494);
    c.fillStyle = '#f0dfbc'; c.font = 'bold 15px Georgia, serif';
    c.fillText(i18nT('models.filmplakat.b.start', null, 'B E G I N N   2 1   U H R'), W / 2, 534);
  }
}

function paintPoster(kind) {
  if (POSTERS[kind]) return POSTERS[kind].tex;
  const cv = document.createElement('canvas');
  cv.width = 384; cv.height = 576;
  paintAll(kind, cv.getContext('2d'));
  const tex = new THREE.CanvasTexture(cv);
  tex.name = 'Filmplakat_Malerei_' + kind;
  if (THREE.SRGBColorSpace !== undefined) tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  POSTERS[kind] = { tex, cv };
  return tex;
}

// Sprachwechsel: bereits gemalte Plakate neu zeichnen (Texturen bleiben dieselben).
function repaintPosters() {
  for (const kind of Object.keys(POSTERS)) {
    const entry = POSTERS[kind];
    paintAll(kind, entry.cv.getContext('2d'));
    entry.tex.needsUpdate = true;
  }
}
if (typeof window !== 'undefined' && window.I18N && window.I18N.onChange) {
  window.I18N.onChange(repaintPosters);
}

function createLichtspielFilmPoster(variant = 'a') {
  const kind = variant === 'b' ? 'b' : 'a';
  const g = new THREE.Group();
  g.name = `Lichtspiel_Filmplakat_${kind}`;
  g.userData.collidable = false;

  const wood = mat('Filmplakat_Holz', 0x5c4334, 0.76, 0.04);
  const woodDark = mat('Filmplakat_Holz_tief', 0x3a2a22, 0.8, 0.04);
  const paperKey = 'Filmplakat_Papier_' + kind;
  let paper = CACHE[paperKey];
  if (!paper) {
    paper = new THREE.MeshStandardMaterial({ map: paintPoster(kind), roughness: 0.88, metalness: 0 });
    paper.name = paperKey;
    CACHE[paperKey] = paper;
  }

  // --- Staffelei -------------------------------------------------------------
  for (const s of [-1, 1]) {
    const leg = add(g, 'Staffeleibein_' + s, new THREE.BoxGeometry(0.055, 1.95, 0.055), wood, s * 0.43, 0.965, 0.02);
    leg.rotation.z = s * 0.055;
  }
  const backLeg = add(g, 'Staffeleihinterbein', new THREE.BoxGeometry(0.05, 1.5, 0.05), woodDark, 0, 0.75, -0.22);
  backLeg.rotation.x = 0.28;
  add(g, 'Staffeleiquerholz', new THREE.BoxGeometry(0.84, 0.045, 0.045), woodDark, 0, 0.32, -0.1);
  add(g, 'Staffeleiauflage', new THREE.BoxGeometry(0.98, 0.045, 0.12), wood, 0, 0.46, 0.085);
  add(g, 'Staffeleiklemme', new THREE.BoxGeometry(0.24, 0.12, 0.075), woodDark, 0, 1.86, 0.01);

  // --- Plakattafel (leicht nach hinten geneigt) ------------------------------
  const board = new THREE.Group();
  board.name = 'Plakattafel';
  board.position.set(0, 1.19, 0.06);
  board.rotation.x = -0.07;
  g.add(board);
  add(board, 'Tafelrueckwand', new THREE.BoxGeometry(0.92, 1.38, 0.035), woodDark, 0, 0, -0.005);
  add(board, 'Plakat', new THREE.BoxGeometry(0.86, 1.3, 0.012), paper, 0, 0, 0.022);
  for (const s of [-1, 1]) {
    add(board, 'Tafelrahmen_seit_' + s, new THREE.BoxGeometry(0.035, 1.44, 0.045), wood, s * 0.465, 0, 0.012);
  }
  add(board, 'Tafelrahmen_oben', new THREE.BoxGeometry(0.97, 0.04, 0.045), wood, 0, 0.7, 0.012);
  add(board, 'Tafelrahmen_unten', new THREE.BoxGeometry(0.97, 0.04, 0.045), wood, 0, -0.7, 0.012);
  add(board, 'Plakatnagel_a', new THREE.SphereGeometry(0.016, 8, 6), woodDark, -0.38, 0.66, 0.034);
  add(board, 'Plakatnagel_b', new THREE.SphereGeometry(0.016, 8, 6), woodDark, 0.38, 0.66, 0.034);

  return g;
}
window.LICHTSPIEL_ASSETS.filmplakat = createLichtspielFilmPoster;
})();

// ---- salonfluegel.js (createLichtspielStagePiano) ----
(function () {
'use strict';
const THREE = window.THREE;
const CACHE = {};
function mat(key, color, roughness, metalness) {
  if (!CACHE[key]) {
    const m = new THREE.MeshStandardMaterial({ color: color, roughness: roughness, metalness: metalness || 0 });
    m.name = key;
    CACHE[key] = m;
  }
  return CACHE[key];
}

function add(parent, name, geo, material, x, y, z, cast) {
  const mesh = new THREE.Mesh(geo, material);
  mesh.name = name;
  mesh.position.set(x || 0, y || 0, z || 0);
  const shadow = cast !== false;
  mesh.castShadow = shadow;
  mesh.receiveShadow = shadow;
  parent.add(mesh);
  return mesh;
}

function createLichtspielStagePiano(variant = 'a') {
  const kind = variant === 'b' ? 'b' : 'a';
  const g = new THREE.Group();
  g.name = `Lichtspiel_Salonfluegel_${kind}`;
  g.userData.collidable = false;

  const wood = mat('Buehnenklavier_Mahagoni', 0x45291f, 0.55, 0.08);
  const woodLight = mat('Buehnenklavier_Mahagoni_hell', 0x5f3a2a, 0.5, 0.1);
  const brass = mat('Buehnenklavier_Messing', 0xa8804f, 0.36, 0.68);
  const ivory = mat('Buehnenklavier_Elfenbein', 0xe6d7b6, 0.5, 0.0);
  const ebony = mat('Buehnenklavier_Ebenholz', 0x171414, 0.45, 0.1);
  const burgundy = mat('Buehnenklavier_Samt', 0x74263a, 0.82, 0);
  const wax = mat('Buehnenklavier_Wachs', 0xf1e2c2, 0.6, 0);
  const tarp = mat('Buehnenklavier_Persenning', 0x8b826c, 0.92, 0);
  const tarpDark = mat('Buehnenklavier_Persenning_tief', 0x6c6452, 0.94, 0);

  // --- Beine / Seitenteile (beide Varianten) ---------------------------------
  for (const s of [-1, 1]) {
    add(g, 'Seitenwange_' + s, new THREE.BoxGeometry(0.075, 0.62, 0.44), wood, s * 0.69, 0.31, -0.02);
    add(g, 'Fussrolle_' + s, new THREE.CylinderGeometry(0.05, 0.05, 0.05, 10), brass, s * 0.69, 0.03, 0.12).rotation.z = Math.PI / 2;
    add(g, 'Fussrolle_hinten_' + s, new THREE.CylinderGeometry(0.05, 0.05, 0.05, 10), brass, s * 0.69, 0.03, -0.16).rotation.z = Math.PI / 2;
  }

  if (kind === 'a') {
    let core;
    // Korpus
    add(g, 'Korpus', new THREE.BoxGeometry(1.46, 1.02, 0.48), wood, 0, 0.74, -0.05);
    add(g, 'Deckel', new THREE.BoxGeometry(1.5, 0.06, 0.54), woodLight, 0, 1.28, -0.04);
    add(g, 'Deckelkante', new THREE.BoxGeometry(1.52, 0.03, 0.05), wood, 0, 1.25, 0.225);
    add(g, 'Oberfront', new THREE.BoxGeometry(1.36, 0.5, 0.04), woodLight, 0, 1.0, 0.2);
    add(g, 'Frontintarsie', new THREE.BoxGeometry(1.1, 0.32, 0.02), wood, 0, 1.0, 0.226);
    add(g, 'Frontleiste', new THREE.BoxGeometry(1.36, 0.035, 0.03), brass, 0, 0.755, 0.225);
    // Tastatur
    add(g, 'Tastenboden', new THREE.BoxGeometry(1.46, 0.09, 0.3), woodLight, 0, 0.66, 0.26);
    add(g, 'Tastenbelag', new THREE.BoxGeometry(1.22, 0.03, 0.16), ivory, 0, 0.72, 0.3);
    add(g, 'Tastaturvorderkante', new THREE.BoxGeometry(1.24, 0.035, 0.025), wood, 0, 0.725, 0.385);
    for (let o = 0; o < 5; o++) {
      const base = -0.55 + o * 0.24;
      for (const off of [0.032, 0.066, 0.138, 0.172, 0.206]) {
        add(g, 'Obertaste_' + o + '_' + off, new THREE.BoxGeometry(0.022, 0.032, 0.095), ebony, base + off, 0.745, 0.275);
      }
    }
    for (const s of [-1, 1]) {
      add(g, 'Tastaturwange_' + s, new THREE.BoxGeometry(0.075, 0.13, 0.31), wood, s * 0.695, 0.79, 0.255);
    }
    // Notenpult mit aufgeschlagenem Notenblatt
    const desk = add(g, 'Notenpult', new THREE.BoxGeometry(0.86, 0.34, 0.025), wood, 0, 1.07, 0.195);
    desk.rotation.x = -0.28;
    const sheet = new THREE.Group();
    sheet.name = 'Notenblatt';
    sheet.position.set(0, 1.06, 0.215);
    sheet.rotation.x = -0.28;
    g.add(sheet);
    add(sheet, 'Notenpapier', new THREE.BoxGeometry(0.5, 0.3, 0.008), ivory, 0, 0, 0);
    for (let i = 0; i < 4; i++) {
      add(sheet, 'Notenzeile_' + i, new THREE.BoxGeometry(0.42, 0.007, 0.004), ebony, 0, 0.09 - i * 0.06, 0.006, false);
    }
    // Unterfront: Weinroter Vorhang + Pedale
    add(g, 'Vorhangbrett', new THREE.BoxGeometry(1.24, 0.32, 0.025), burgundy, 0, 0.4, 0.165);
    add(g, 'Pedalleier_a', new THREE.CylinderGeometry(0.018, 0.018, 0.26, 8), brass, -0.1, 0.2, 0.16);
    add(g, 'Pedalleier_b', new THREE.CylinderGeometry(0.018, 0.018, 0.26, 8), brass, 0.1, 0.2, 0.16);
    for (const s of [-1, 1]) {
      add(g, 'Pedal_' + s, new THREE.BoxGeometry(0.075, 0.025, 0.15), brass, s * 0.1, 0.055, 0.22);
    }
    // Kerzenleuchter auf dem Deckel (2 Flammen je Leuchter)
    const flame = new THREE.MeshStandardMaterial({
      color: 0xfff0c8, emissive: 0xffb14a, emissiveIntensity: 1.15, roughness: 0.3,
    });
    flame.name = 'Buehnenklavier_Kerzenflamme';
    for (const s of [-1, 1]) {
      const holder = new THREE.Group();
      holder.name = 'Kerzenleuchter_' + s;
      holder.position.set(s * 0.46, 1.31, 0.0);
      g.add(holder);
      add(holder, 'Leuchterfuss', new THREE.CylinderGeometry(0.03, 0.065, 0.09, 12), brass, 0, 0.045, 0);
      add(holder, 'Leuchterarm', new THREE.BoxGeometry(0.26, 0.02, 0.025), brass, 0, 0.105, 0);
      for (const a of [-1, 1]) {
        add(holder, 'Leuchtertasse_' + a, new THREE.CylinderGeometry(0.045, 0.028, 0.04, 10), brass, a * 0.11, 0.135, 0);
        add(holder, 'Kerze_' + a, new THREE.CylinderGeometry(0.02, 0.023, 0.14, 8), wax, a * 0.11, 0.215, 0);
        const fl = add(holder, 'Flamme_' + a, new THREE.SphereGeometry(0.027, 8, 8), flame, a * 0.11, 0.305, 0, false);
        fl.scale.set(0.72, 1.5, 0.72);
      }
    }
    g.userData.pulse = [{ mat: flame, base: 1.15, amp: 0.2, speed: 2.6, phase: 0 }];
    core = true;
    if (core) { /* Variante a vollständig */ }
  } else {
    // --- Verhülltes Klavier unter Persenning ----------------------------------
    add(g, 'Persenning_Korpus', new THREE.BoxGeometry(1.52, 1.0, 0.56), tarp, 0, 0.82, -0.02);
    add(g, 'Persenning_Dach', new THREE.BoxGeometry(1.36, 0.12, 0.46), tarp, 0, 1.37, -0.03);
    add(g, 'Persenning_First', new THREE.BoxGeometry(1.1, 0.07, 0.26), tarp, 0, 1.45, -0.03);
    add(g, 'Persenning_Front', new THREE.BoxGeometry(1.4, 0.62, 0.06), tarpDark, 0, 0.92, 0.28);
    add(g, 'Persenning_Front_wulst', new THREE.BoxGeometry(1.44, 0.34, 0.07), tarp, 0, 0.78, 0.295);
    add(g, 'Persenning_Schurz', new THREE.BoxGeometry(1.42, 0.5, 0.05), tarp, 0, 0.5, 0.27).rotation.x = 0.08;
    for (const s of [-1, 1]) {
      add(g, 'Persenning_Seite_' + s, new THREE.BoxGeometry(0.07, 0.96, 0.6), tarpDark, s * 0.76, 0.82, -0.02);
      add(g, 'Persenningzipfel_' + s, new THREE.BoxGeometry(0.12, 0.72, 0.08), tarp, s * 0.7, 0.62, 0.26).rotation.z = s * 0.05;
    }
    for (const x of [-0.38, 0.02, 0.4]) {
      add(g, 'Persenning_Falte_' + x, new THREE.BoxGeometry(0.06, 0.86, 0.022), tarpDark, x, 0.82, 0.318).rotation.z = 0.05;
    }
    add(g, 'Persenning_Schnur', new THREE.BoxGeometry(1.6, 0.045, 0.66), tarpDark, 0, 0.66, -0.02);
    add(g, 'Persenning_Knoten', new THREE.SphereGeometry(0.05, 8, 6), tarpDark, 0.3, 0.66, 0.33);
    add(g, 'Pedal_links', new THREE.BoxGeometry(0.075, 0.025, 0.15), brass, -0.1, 0.055, 0.22);
    add(g, 'Pedal_rechts', new THREE.BoxGeometry(0.075, 0.025, 0.15), brass, 0.1, 0.055, 0.22);
  }

  return g;
}
window.LICHTSPIEL_ASSETS.salonfluegel = createLichtspielStagePiano;
})();

// ---- buehnenrampe.js (createLichtspielStageRamp) ----
(function () {
'use strict';
const THREE = window.THREE;
const CACHE = {};
function mat(key, color, roughness, metalness) {
  if (!CACHE[key]) {
    const m = new THREE.MeshStandardMaterial({ color: color, roughness: roughness, metalness: metalness || 0 });
    m.name = key;
    CACHE[key] = m;
  }
  return CACHE[key];
}

function add(parent, name, geo, material, x, y, z, cast) {
  const mesh = new THREE.Mesh(geo, material);
  mesh.name = name;
  mesh.position.set(x || 0, y || 0, z || 0);
  const shadow = cast !== false;
  mesh.castShadow = shadow;
  mesh.receiveShadow = shadow;
  parent.add(mesh);
  return mesh;
}

function createLichtspielStageRamp(variant = 'a') {
  const kind = variant === 'b' ? 'b' : 'a';
  const g = new THREE.Group();
  g.name = `Lichtspiel_Buehnenrampe_${kind}`;
  g.userData.collidable = false;

  const iron = mat('Buehnenrampe_Blech', 0x27262b, 0.62, 0.55);
  const ironDark = mat('Buehnenrampe_Blech_tief', 0x1a191d, 0.7, 0.5);
  const brass = mat('Buehnenrampe_Messing', 0xa8804f, 0.36, 0.68);
  const wood = mat('Buehnenrampe_Holz', 0x35251e, 0.7, 0.05);
  const glass = mat('Buehnenrampe_Milchglas', 0xe9dcc0, 0.35, 0.0);
  glass.emissive.setHex(0xffb45e);
  glass.emissiveIntensity = 0.45;

  const glow = new THREE.MeshStandardMaterial({
    color: 0xfff2d2, emissive: 0xffab4c, emissiveIntensity: 1.25, roughness: 0.3,
  });
  glow.name = 'Buehnenrampe_Licht';
  const pulses = [{ mat: glow, base: 1.25, amp: 0.12, speed: 1.6, phase: 0 }];
  if (kind === 'b') pulses.push({ mat: glass, base: 0.45, amp: 0.06, speed: 1.1, phase: 1.2 });

  if (kind === 'a') {
    add(g, 'Rampe_Sockel', new THREE.BoxGeometry(4.6, 0.12, 0.3), wood, 0, 0.06, 0);
    add(g, 'Rampe_Blendleiste', new THREE.BoxGeometry(4.6, 0.035, 0.05), brass, 0, 0.12, 0.15);
    for (let i = 0; i < 6; i++) {
      const x = -1.95 + i * 0.78;
      const h = new THREE.Group();
      h.name = 'Fusslicht_' + i;
      h.position.set(x, 0.12, 0.02);
      g.add(h);
      add(h, 'Gehaeuse', new THREE.BoxGeometry(0.42, 0.1, 0.24), ironDark, 0, 0.05, 0);
      add(h, 'Blende', new THREE.BoxGeometry(0.44, 0.045, 0.2), iron, 0, 0.21, 0.05).rotation.x = 0.62;
      add(h, 'Blendenzaun', new THREE.BoxGeometry(0.44, 0.06, 0.025), iron, 0, 0.25, 0.134);
      add(h, 'Lichtsaum', new THREE.BoxGeometry(0.38, 0.06, 0.02), glow, 0, 0.13, 0.118, false);
      add(h, 'Scharnier_a', new THREE.CylinderGeometry(0.016, 0.016, 0.05, 6), brass, -0.18, 0.15, -0.06).rotation.z = Math.PI / 2;
      add(h, 'Scharnier_b', new THREE.CylinderGeometry(0.016, 0.016, 0.05, 6), brass, 0.18, 0.15, -0.06).rotation.z = Math.PI / 2;
    }
  } else {
    add(g, 'Rampe_Sockel', new THREE.BoxGeometry(4.6, 0.16, 0.26), wood, 0, 0.08, 0);
    add(g, 'Rampe_Sockelprofil', new THREE.BoxGeometry(4.62, 0.04, 0.3), brass, 0, 0.17, 0);
    add(g, 'Rampe_Stange', new THREE.CylinderGeometry(0.022, 0.022, 4.3, 8), brass, 0, 0.36, 0).rotation.z = Math.PI / 2;
    for (let i = 0; i < 5; i++) {
      const x = -1.8 + i * 0.9;
      const l = new THREE.Group();
      l.name = 'Kugelleuchte_' + i;
      l.position.set(x, 0.16, 0);
      g.add(l);
      add(l, 'Staenderfuss', new THREE.CylinderGeometry(0.09, 0.12, 0.04, 12), brass, 0, 0.02, 0);
      add(l, 'Staender', new THREE.CylinderGeometry(0.03, 0.045, 0.34, 10), brass, 0, 0.21, 0);
      add(l, 'Kelch', new THREE.CylinderGeometry(0.085, 0.045, 0.07, 12), brass, 0, 0.4, 0);
      add(l, 'Globus', new THREE.SphereGeometry(0.13, 14, 10), glass, 0, 0.55, 0);
      add(l, 'Globusring', new THREE.TorusGeometry(0.132, 0.014, 6, 18), brass, 0, 0.55, 0, false).rotation.x = Math.PI / 2;
      add(l, 'Glutkern', new THREE.SphereGeometry(0.06, 8, 8), glow, 0, 0.55, 0, false);
    }
  }

  g.userData.pulse = pulses;
  return g;
}
window.LICHTSPIEL_ASSETS.buehnenrampe = createLichtspielStageRamp;
})();

// ---- teppichlaeufer.js (createLichtspielCarpet) ----
(function () {
'use strict';
const THREE = window.THREE;
const CACHE = {};
function mat(key, color, roughness, metalness) {
  if (!CACHE[key]) {
    const m = new THREE.MeshStandardMaterial({ color: color, roughness: roughness, metalness: metalness || 0 });
    m.name = key;
    CACHE[key] = m;
  }
  return CACHE[key];
}

const TEX = {};
function paintRunner() {
  if (TEX.runner) return TEX.runner;
  const cv = document.createElement('canvas');
  cv.width = 384;
  cv.height = 1024;
  const c = cv.getContext('2d');
  if (!c) return null;
  // Grundfeld
  c.fillStyle = '#571d2c';
  c.fillRect(0, 0, 384, 1024);
  // Laufspuren (Abrieb in der Mitte)
  const wear = c.createLinearGradient(0, 0, 384, 0);
  wear.addColorStop(0, 'rgba(120,96,78,0)');
  wear.addColorStop(0.5, 'rgba(120,96,78,0.22)');
  wear.addColorStop(1, 'rgba(120,96,78,0)');
  c.fillStyle = wear;
  c.fillRect(120, 0, 150, 1024);
  // Rautenmuster
  for (let row = 0; row < 11; row++) {
    const cy = 64 + row * 90;
    const cx = 192 + (row % 2 ? 48 : -48) * 0;
    for (const dx of [-72, 0, 72]) {
      c.save();
      c.translate(cx + dx, cy);
      c.rotate(Math.PI / 4);
      c.fillStyle = row % 2 ? '#6f2737' : '#7c2d3f';
      c.fillRect(-22, -22, 44, 44);
      c.strokeStyle = 'rgba(214,190,146,0.55)';
      c.lineWidth = 3;
      c.strokeRect(-22, -22, 44, 44);
      c.fillStyle = 'rgba(214,190,146,0.4)';
      c.fillRect(-6, -6, 12, 12);
      c.restore();
    }
  }
  // Schmutz-/Feuchtränder
  const edge = c.createLinearGradient(0, 0, 0, 1024);
  edge.addColorStop(0, 'rgba(36,29,28,0.5)');
  edge.addColorStop(0.08, 'rgba(36,29,28,0)');
  edge.addColorStop(0.92, 'rgba(36,29,28,0)');
  edge.addColorStop(1, 'rgba(36,29,28,0.5)');
  c.fillStyle = edge;
  c.fillRect(0, 0, 384, 1024);
  // Borte
  c.strokeStyle = '#a98554';
  c.lineWidth = 20;
  c.strokeRect(16, 16, 352, 992);
  c.strokeStyle = '#d9c49b';
  c.lineWidth = 5;
  c.strokeRect(38, 38, 308, 948);
  c.strokeStyle = '#2b1a1c';
  c.lineWidth = 3;
  c.strokeRect(50, 50, 284, 924);
  const tex = new THREE.CanvasTexture(cv);
  if (THREE.SRGBColorSpace !== undefined) tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  TEX.runner = tex;
  return tex;
}

function paintOval() {
  if (TEX.oval) return TEX.oval;
  const cv = document.createElement('canvas');
  cv.width = 512;
  cv.height = 512;
  const c = cv.getContext('2d');
  if (!c) return null;
  c.fillStyle = '#3b2127';
  c.fillRect(0, 0, 512, 512);
  // Konzentrische Borten
  const rings = [[246, '#a98554', 18], [226, '#d9c49b', 5], [214, '#571d2c', 26], [186, '#7a2b3d', 10], [176, '#d9c49b', 3]];
  for (const r of rings) {
    c.beginPath();
    c.arc(256, 256, r[0], 0, Math.PI * 2);
    c.strokeStyle = r[1];
    c.lineWidth = r[2];
    c.stroke();
  }
  // Zickzack im Feld
  c.strokeStyle = 'rgba(214,190,146,0.28)';
  c.lineWidth = 3;
  for (let i = 0; i < 24; i++) {
    const a = (i / 24) * Math.PI * 2;
    const a2 = a + Math.PI / 24;
    c.beginPath();
    c.moveTo(256 + Math.cos(a) * 120, 256 + Math.sin(a) * 120);
    c.lineTo(256 + Math.cos(a2) * 164, 256 + Math.sin(a2) * 164);
    c.stroke();
  }
  // Sternmedaillon
  c.fillStyle = '#7c2d3f';
  c.beginPath();
  c.arc(256, 256, 112, 0, Math.PI * 2);
  c.fill();
  c.strokeStyle = '#d9c49b';
  c.lineWidth = 5;
  c.stroke();
  c.fillStyle = '#c9a86f';
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * Math.PI * 2;
    const r = i % 2 ? 44 : 98;
    c.beginPath();
    c.moveTo(256 + Math.cos(a) * r, 256 + Math.sin(a) * r);
    c.lineTo(256 + Math.cos(a + 0.2) * 16, 256 + Math.sin(a + 0.2) * 16);
    c.lineTo(256 + Math.cos(a - 0.2) * 16, 256 + Math.sin(a - 0.2) * 16);
    c.closePath();
    c.fill();
  }
  c.fillStyle = '#3b2127';
  c.beginPath();
  c.arc(256, 256, 22, 0, Math.PI * 2);
  c.fill();
  // Abrieb
  const wear = c.createRadialGradient(256, 256, 40, 256, 256, 240);
  wear.addColorStop(0, 'rgba(130,104,84,0.16)');
  wear.addColorStop(0.6, 'rgba(130,104,84,0.05)');
  wear.addColorStop(1, 'rgba(36,29,28,0.35)');
  c.fillStyle = wear;
  c.fillRect(0, 0, 512, 512);
  const tex = new THREE.CanvasTexture(cv);
  if (THREE.SRGBColorSpace !== undefined) tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  TEX.oval = tex;
  return tex;
}

function createLichtspielCarpet(variant = 'a') {
  const kind = variant === 'b' ? 'b' : 'a';
  const g = new THREE.Group();
  g.name = `Lichtspiel_Teppichlaeufer_${kind}`;
  g.userData.collidable = false;

  if (kind === 'a') {
    const map = paintRunner();
    const m = new THREE.MeshStandardMaterial({ map: map, color: 0xffffff, roughness: 0.96, metalness: 0 });
    m.name = 'Teppichlaeufer_Laeufer';
    const top = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.018, 10), m);
    top.name = 'Laeuferflaeche';
    top.position.set(0, 0.009, 0);
    top.castShadow = false;
    top.receiveShadow = true;
    g.add(top);
    // Fransen an beiden Schmalseiten
    const fringe = mat('Teppichlaeufer_Fransen', 0xc8b48c, 0.95, 0);
    for (const s of [-1, 1]) {
      for (let i = 0; i < 16; i++) {
        const x = -1.5 + i * 0.2;
        const f = new THREE.Mesh(new THREE.BoxGeometry(0.075, 0.012, 0.13), fringe);
        f.name = `Fransen_${s}_${i}`;
        f.position.set(x, 0.007, s * 5.05);
        f.rotation.y = (i % 3 - 1) * 0.08;
        f.castShadow = false;
        f.receiveShadow = true;
        g.add(f);
      }
    }
  } else {
    const map = paintOval();
    const m = new THREE.MeshStandardMaterial({ map: map, color: 0xffffff, roughness: 0.97, metalness: 0 });
    m.name = 'Teppichlaeufer_Oval';
    const top = new THREE.Mesh(new THREE.CircleGeometry(1, 48), m);
    top.name = 'Teppichflaeche';
    top.rotation.x = -Math.PI / 2;
    top.scale.set(3.2, 2.1, 1);
    top.position.set(0, 0.012, 0);
    top.castShadow = false;
    top.receiveShadow = true;
    g.add(top);
  }

  return g;
}
window.LICHTSPIEL_ASSETS.teppichlaeufer = createLichtspielCarpet;
})();

// ---- lichttraverse.js (createLichtspielLightTruss) ----
(function () {
'use strict';
const THREE = window.THREE;
const CACHE = {};
function mat(key, color, roughness, metalness, side) {
  if (!CACHE[key]) {
    const m = new THREE.MeshStandardMaterial({ color: color, roughness: roughness, metalness: metalness || 0 });
    m.name = key;
    if (side) { m.side = side; m.shadowSide = THREE.DoubleSide; }
    CACHE[key] = m;
  }
  return CACHE[key];
}

function add(parent, name, geo, material, x, y, z, cast) {
  const mesh = new THREE.Mesh(geo, material);
  mesh.name = name;
  mesh.position.set(x || 0, y || 0, z || 0);
  const shadow = cast === true;
  mesh.castShadow = shadow;
  mesh.receiveShadow = shadow;
  parent.add(mesh);
  return mesh;
}

function createLichtspielLightTruss(variant = 'a') {
  const kind = variant === 'b' ? 'b' : 'a';
  const g = new THREE.Group();
  g.name = `Lichtspiel_Lichttraverse_${kind}`;
  g.userData.collidable = false;

  const iron = mat('Lichttraverse_Stahl', 0x25252a, 0.6, 0.6);
  const ironDark = mat('Lichttraverse_Stahl_tief', 0x161619, 0.7, 0.5);
  const enamel = mat('Lichttraverse_Emailleschirm', 0x2d3a31, 0.45, 0.1);
  const enamelIn = mat('Lichttraverse_Emaille_innen', 0xdfcda9, 0.6, 0.0, THREE.DoubleSide);
  const brass = mat('Lichttraverse_Messing', 0xa8804f, 0.36, 0.68);
  const cream = mat('Lichttraverse_Cremegehaeuse', 0xd6c3a0, 0.5, 0.12);

  const glow = new THREE.MeshStandardMaterial({
    color: 0xfff2d2, emissive: 0xffb45e, emissiveIntensity: 1.1, roughness: 0.3, side: THREE.DoubleSide,
  });
  glow.name = 'Lichttraverse_Glut';
  const pulses = [{ mat: glow, base: 1.1, amp: 0.1, speed: 1.3, phase: 0 }];

  // --- Fachwerkträger, Länge 14 m -------------------------------------------
  const half = 7.0;
  for (const sy of [-1, 1]) {
    for (const sz of [-1, 1]) {
      add(g, `Gurt_${sy}_${sz}`, new THREE.CylinderGeometry(0.028, 0.028, half * 2, 8), iron, 0, sy * 0.255, sz * 0.2).rotation.z = Math.PI / 2;
    }
  }
  const bays = 20;
  const bayLen = (half * 2) / bays;
  for (let i = 0; i <= bays; i++) {
    const x = -half + i * bayLen;
    add(g, 'Querriegel_' + i, new THREE.BoxGeometry(0.03, 0.03, 0.4), ironDark, x, 0.255, 0);
    add(g, 'Querriegel_unten_' + i, new THREE.BoxGeometry(0.03, 0.03, 0.4), ironDark, x, -0.255, 0);
    if (i < bays) {
      const mid = x + bayLen / 2;
      for (const sz of [-1, 1]) {
        add(g, 'Strebe_' + i + '_' + sz, new THREE.BoxGeometry(0.024, 0.024, 0.03), ironDark, mid, 0, sz * 0.2);
        const a = add(g, 'Diagonale_' + i + '_' + sz, new THREE.BoxGeometry(bayLen * 1.06, 0.022, 0.022), iron, mid, 0, sz * 0.2, false);
        a.rotation.z = (i % 2 ? 1 : -1) * Math.atan2(0.51, bayLen);
      }
      add(g, 'Laengsstrebe_' + i, new THREE.BoxGeometry(bayLen * 1.04, 0.022, 0.022), ironDark, mid, 0.255, 0.2);
    }
  }
  // Aufhängung
  for (const x of [-6.6, -2.2, 2.2, 6.6]) {
    add(g, 'Aufhaengung_' + x, new THREE.CylinderGeometry(0.016, 0.016, 0.55, 6), ironDark, x, 0.255 + 0.275, 0);
    add(g, 'Karabiner_' + x, new THREE.TorusGeometry(0.04, 0.012, 6, 10), brass, x, 0.82, 0, false);
  }
  // Kabelkette
  add(g, 'Kabelstrang', new THREE.CylinderGeometry(0.022, 0.022, 13.4, 6), ironDark, 0, 0.3, 0.12).rotation.z = Math.PI / 2;

  function pendant(x, scale) {
    const s = scale || 1;
    const p = new THREE.Group();
    p.name = 'Pendelleuchte_' + x;
    p.position.set(x, -0.34, 0);
    g.add(p);
    add(p, 'Pendelrohr', new THREE.CylinderGeometry(0.018, 0.018, 0.5 * s, 8), brass, 0, -0.25 * s, 0);
    add(p, 'Pendelkappe', new THREE.CylinderGeometry(0.055, 0.075, 0.06, 12), brass, 0, -0.02, 0);
    add(p, 'Schirm', new THREE.CylinderGeometry(0.085 * s, 0.38 * s, 0.32 * s, 18, 1, true), enamelIn, 0, -0.66 * s, 0);
    add(p, 'Schirmrand', new THREE.TorusGeometry(0.38 * s, 0.022 * s, 6, 20), enamel, 0, -0.82 * s, 0, false).rotation.x = Math.PI / 2;
    add(p, 'Schirmkappe', new THREE.CylinderGeometry(0.09 * s, 0.095 * s, 0.09 * s, 12), enamel, 0, -0.51 * s, 0);
    add(p, 'Gluehkolben', new THREE.SphereGeometry(0.115 * s, 12, 10), glow, 0, -0.78 * s, 0);
  }

  if (kind === 'a') {
    pendant(-5.0, 1.0);
    pendant(0, 1.0);
    pendant(5.0, 1.0);
  } else {
    for (const x of [-5.1, -1.7, 1.7, 5.1]) {
      const c = new THREE.Group();
      c.name = 'PAR_Scheinwerfer_' + x;
      c.position.set(x, -0.36, 0);
      c.rotation.x = 0.5;
      g.add(c);
      add(c, 'Buegel', new THREE.BoxGeometry(0.3, 0.03, 0.03), ironDark, 0, -0.02, 0);
      add(c, 'Buegelarm_a', new THREE.BoxGeometry(0.03, 0.26, 0.03), ironDark, -0.14, -0.12, 0);
      add(c, 'Buegelarm_b', new THREE.BoxGeometry(0.03, 0.26, 0.03), ironDark, 0.14, -0.12, 0);
      add(c, 'Gehaeuse', new THREE.CylinderGeometry(0.115, 0.125, 0.34, 16), cream, 0, -0.2, 0).rotation.x = Math.PI / 2;
      add(c, 'Gehaeuseheck', new THREE.CylinderGeometry(0.09, 0.115, 0.08, 16), ironDark, 0, -0.2, -0.2).rotation.x = Math.PI / 2;
      add(c, 'Linsenfassung', new THREE.TorusGeometry(0.105, 0.016, 6, 18), brass, 0, -0.2, 0.172, false);
      add(c, 'Streuscheibe', new THREE.CircleGeometry(0.1, 18), glow, 0, -0.2, 0.176, false);
      for (const a of [-1, 1]) {
        add(c, 'Blendtor_' + a, new THREE.BoxGeometry(0.19, 0.012, 0.1), ironDark, 0, -0.2 + a * 0.145, 0.235, false).rotation.x = a * 0.55;
        add(c, 'Blendfluegel_' + a, new THREE.BoxGeometry(0.012, 0.19, 0.1), ironDark, a * 0.145, -0.2, 0.235, false).rotation.z = a * -0.55;
      }
    }
    pendant(0, 0.8);
  }

  g.userData.pulse = pulses;
  return g;
}
window.LICHTSPIEL_ASSETS.lichttraverse = createLichtspielLightTruss;
})();

// ---- fernsilhouette.js (createLichtspielFarSilhouette) ----
(function () {
'use strict';
const THREE = window.THREE;
const CACHE = {};
function mat(key, color) {
  if (!CACHE[key]) {
    const m = new THREE.MeshBasicMaterial({ color: color, fog: true });
    m.name = key;
    CACHE[key] = m;
  }
  return CACHE[key];
}

function add(parent, name, geo, material, x, y, z) {
  const mesh = new THREE.Mesh(geo, material);
  mesh.name = name;
  mesh.position.set(x || 0, y || 0, z || 0);
  mesh.castShadow = false;
  mesh.receiveShadow = false;
  parent.add(mesh);
  return mesh;
}

function gable(w, h, d) {
  const shape = new THREE.Shape();
  shape.moveTo(-w / 2, 0);
  shape.lineTo(w / 2, 0);
  shape.lineTo(0, h);
  shape.closePath();
  const geo = new THREE.ExtrudeGeometry(shape, { depth: d, bevelEnabled: false });
  geo.translate(0, 0, -d / 2);
  return geo;
}

function createLichtspielFarSilhouette(variant = 'a') {
  const kind = variant === 'b' ? 'b' : 'a';
  const g = new THREE.Group();
  g.name = `Lichtspiel_Fernsilhouette_${kind}`;
  g.userData.collidable = false;

  const dark = mat('Fernsilhouette_Dunkel', 0x231e2c);
  const mid = mat('Fernsilhouette_Mittel', 0x2d2637);
  const deep = mat('Fernsilhouette_Tiefe', 0x1a1624);
  const amber = mat('Fernsilhouette_Fenster_warm', 0x9a6238);
  const amberDim = mat('Fernsilhouette_Fenster_gedimmt', 0x6a4632);
  const unlit = mat('Fernsilhouette_Fenster_dunkel', 0x181524);

  if (kind === 'a') {
    // Tonhalle
    add(g, 'Haupthalle', new THREE.BoxGeometry(36, 13, 16), mid, 0, 6.5, 0);
    add(g, 'Lichthof', new THREE.BoxGeometry(28, 4.6, 10), mid, 0, 15.3, 0);
    add(g, 'Dachstufe_1', new THREE.BoxGeometry(30.5, 1.5, 11.8), dark, 0, 18.35, 0);
    add(g, 'Dachstufe_2', new THREE.BoxGeometry(22, 1.4, 9), dark, 0, 19.7, 0);
    add(g, 'Dachstufe_3', new THREE.BoxGeometry(12, 1.3, 6.2), dark, 0, 20.9, 0);
    add(g, 'Sockel', new THREE.BoxGeometry(40, 1.2, 18), deep, 0, 0.6, 0);
    for (let i = 0; i < 7; i++) {
      const x = -15 + i * 5;
      add(g, 'Pfeiler_' + i, new THREE.BoxGeometry(1.1, 13, 0.9), dark, x, 6.5, 8.25);
    }
    add(g, 'Traufe', new THREE.BoxGeometry(37, 0.9, 0.8), dark, 0, 13.2, 8.2);
    // Fensterreihen vorn
    for (let r = 0; r < 2; r++) {
      for (let i = 0; i < 6; i++) {
        const x = -12.5 + i * 5;
        const pick = (i * 7 + r * 3) % 5;
        const m = pick === 0 ? amber : pick === 1 || pick === 2 ? amberDim : unlit;
        add(g, `Fenster_${r}_${i}`, new THREE.BoxGeometry(2.4, r === 0 ? 3.2 : 2.4, 0.14), m, x, r === 0 ? 5.4 : 10.4, 8.04);
      }
    }
    for (let i = 0; i < 5; i++) {
      const m = i % 2 ? amberDim : unlit;
      add(g, 'Lichthoffenster_' + i, new THREE.BoxGeometry(2.2, 2.4, 0.14), m, -11 + i * 5.5, 15.2, 5.04);
    }
    // Lichttafel über dem Eingang
    add(g, 'Lichttrafel', new THREE.BoxGeometry(13, 2.6, 0.7), dark, 0, 15.1, 5.6);
    add(g, 'Lichttrafel_Schrift', new THREE.BoxGeometry(9.5, 0.7, 0.12), amberDim, 0, 15.1, 5.99);
    // Anbau
    add(g, 'Anbau', new THREE.BoxGeometry(11, 8.4, 13), dark, -23, 4.2, -1.5);
    add(g, 'Anbau_Dach', new THREE.BoxGeometry(12, 0.9, 14), deep, -23, 8.85, -1.5);
    add(g, 'Anbau_Fenster_1', new THREE.BoxGeometry(1.8, 2.4, 0.12), amberDim, -20.5, 3.4, 5.04);
    add(g, 'Anbau_Fenster_2', new THREE.BoxGeometry(1.8, 2.4, 0.12), unlit, -25.5, 3.4, 5.04);
    // Wasserturm
    const tx = 24;
    for (const sx of [-1.6, 1.6]) {
      for (const sz of [-1.6, 1.6]) {
        add(g, 'Turmbein_' + sx + '_' + sz, new THREE.BoxGeometry(0.55, 9.5, 0.55), deep, tx + sx, 5.3, sz);
      }
    }
    add(g, 'Turmplattform', new THREE.BoxGeometry(5.2, 0.5, 5.2), dark, tx, 10.15, 0);
    add(g, 'Turmbehaelter', new THREE.CylinderGeometry(3.7, 3.7, 5.2, 14), mid, tx, 13.0, 0);
    add(g, 'Turmhaube', new THREE.CylinderGeometry(0.25, 4.1, 2.4, 14), dark, tx, 16.8, 0);
    add(g, 'Turmspitze', new THREE.BoxGeometry(0.18, 1.8, 0.18), deep, tx, 18.7, 0);
    add(g, 'Turmband', new THREE.CylinderGeometry(3.78, 3.78, 0.3, 14), deep, tx, 13.6, 0);
  } else {
    // Giebelzeile
    const houses = [
      { x: -19, w: 10, h: 11.5, rh: 5.6, d: 10, c: mid },
      { x: -8, w: 11.5, h: 14, rh: 6.2, d: 10.5, c: dark },
      { x: 5, w: 8.5, h: 10, rh: 5.2, d: 9.5, c: mid },
      { x: 15.5, w: 10.5, h: 12.5, rh: 6, d: 10, c: dark },
    ];
    houses.forEach((hs, hi) => {
      add(g, 'Haus_' + hi, new THREE.BoxGeometry(hs.w, hs.h, hs.d), hs.c, hs.x, hs.h / 2, 0);
      add(g, 'Giebel_' + hi, gable(hs.w + 0.7, hs.rh, hs.d + 0.5), deep, hs.x, hs.h, 0);
      const rows = [hs.h * 0.38, hs.h * 0.72];
      const cols = hs.w > 9.5 ? 3 : 2;
      for (let r = 0; r < 2; r++) {
        for (let c = 0; c < cols; c++) {
          const x = hs.x + (c - (cols - 1) / 2) * (hs.w / (cols + 0.6));
          const pick = (hi * 5 + r * 3 + c * 2) % 4;
          const m = pick === 0 ? amber : pick === 1 ? amberDim : unlit;
          add(g, `Fenster_${hi}_${r}_${c}`, new THREE.BoxGeometry(1.25, 1.9, 0.14), m, x, rows[r], hs.d / 2 + 0.04);
        }
      }
      // Dachgaube
      add(g, 'Gaube_' + hi, new THREE.BoxGeometry(1.6, 1.5, 1.2), deep, hs.x + hs.w * 0.18, hs.h + hs.rh * 0.42, hs.d / 2 - 1.2);
      add(g, 'Gaubenfenster_' + hi, new THREE.BoxGeometry(0.8, 0.9, 0.1), hi % 2 ? amberDim : unlit, hs.x + hs.w * 0.18, hs.h + hs.rh * 0.42, hs.d / 2 - 0.58);
      add(g, 'Schornstein_' + hi, new THREE.BoxGeometry(0.9, 2.8, 0.9), deep, hs.x - hs.w * 0.24, hs.h + hs.rh * 0.78, -1);
    });
    // Großer Fabrikschornstein
    add(g, 'Schornstein_Schaft', new THREE.CylinderGeometry(1.1, 1.7, 22, 12), deep, -2, 11, -5);
    add(g, 'Schornstein_Kranz', new THREE.CylinderGeometry(1.45, 1.35, 1.1, 12), dark, -2, 22.1, -5);
    // Reklametafel auf dem Dach von Haus 0
    add(g, 'Reklame_Geruest_a', new THREE.BoxGeometry(0.35, 5.2, 0.35), deep, -22.5, 15.2, 3.2);
    add(g, 'Reklame_Geruest_b', new THREE.BoxGeometry(0.35, 5.2, 0.35), deep, -15.5, 15.2, 3.2);
    add(g, 'Reklame_Tafel', new THREE.BoxGeometry(9.6, 3.9, 0.4), dark, -19, 17.4, 3.2);
    add(g, 'Reklame_Rahmen', new THREE.BoxGeometry(10.1, 0.35, 0.5), deep, -19, 19.45, 3.2);
    add(g, 'Reklame_Schrift_1', new THREE.BoxGeometry(7, 0.75, 0.14), amberDim, -19, 18.3, 3.47);
    add(g, 'Reklame_Schrift_2', new THREE.BoxGeometry(5.2, 0.6, 0.14), amber, -19.4, 16.95, 3.47);
  }

  return g;
}
window.LICHTSPIEL_ASSETS.fernsilhouette = createLichtspielFarSilhouette;
})();

window.LICHTSPIEL_READY = true;
try { window.dispatchEvent(new Event('lichtspiel-assets-ready')); } catch (_) {}
})(window);
