// AUTO-GENERIERT von Umgebung/assets/build-assets-8918.mjs – nicht von Hand ändern.
// Klassisches Skript (kein ES-Modul): läuft unter http:// und file:///.
// Quelle: Models/js/tiefbecken/*.js (dort bleibt die Modul-Fassung bestehen).
(function (window) {
'use strict';
if (!window.THREE) { console.error('[Assets] THREE fehlt – three.min.js muss vorher geladen sein.'); return; }
window.TIEFBECKEN_ASSETS = {};
// ---- beckenfliese.js (createTiefbeckenPoolTile) ----
(function () {
'use strict';
const THREE = window.THREE;
function createSpeckleTexture() {
  const size = 256;
  const pixels = new Uint8Array(size * size * 4).fill(255);
  const petrol = [154, 196, 190];
  let seed = 0x9e3779b9;

  function random() {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  }

  for (let i = 0; i < 420; i++) {
    const cx = random() * size;
    const cy = random() * size;
    const radius = 0.65 + random() * 1.45;
    const strength = 0.35 + random() * 0.45;

    for (let y = Math.max(0, Math.floor(cy - radius - 1));
      y <= Math.min(size - 1, Math.ceil(cy + radius + 1)); y++) {
      for (let x = Math.max(0, Math.floor(cx - radius - 1));
        x <= Math.min(size - 1, Math.ceil(cx + radius + 1)); x++) {
        const edge = Math.min(x + 0.5, y + 0.5, size - x - 0.5, size - y - 0.5);
        // Der äußere Streifen bleibt porzellanweiß; nach innen nimmt die Sprenkelung zu.
        const t = THREE.MathUtils.clamp((edge - 6) / 24, 0, 1);
        const fade = t * t * (3 - 2 * t);
        const distance = Math.hypot(x + 0.5 - cx, y + 0.5 - cy);
        const coverage = THREE.MathUtils.clamp(radius + 0.5 - distance, 0, 1);
        const amount = strength * fade * coverage;
        const offset = (y * size + x) * 4;

        for (let channel = 0; channel < 3; channel++) {
          const value = Math.round(255 + (petrol[channel] - 255) * amount);
          pixels[offset + channel] = Math.min(pixels[offset + channel], value);
        }
      }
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

/**
 * Beckenfliese (4 × 0,25 × 4 m): nahtloser Unterbau und sichtbarer Beckenboden.
 * Der Ursprung liegt mittig an der Unterseite, die Lauffläche bei y = 0,25 m.
 * a: Porzellanweiß. b: blasse Petrolsprenkel, die vor den Kanten auslaufen.
 */
function createTiefbeckenPoolTile(variant = 'a') {
  const geometry = new THREE.BoxGeometry(4, 0.25, 4);
  geometry.translate(0, 0.125, 0);

  const porcelain = new THREE.MeshStandardMaterial({
    color: 0xf5f3ed,
    roughness: 0.42,
  });

  let material = porcelain;
  if (variant === 'b') {
    const top = porcelain.clone();
    top.map = createSpeckleTexture();
    // Reihenfolge der BoxGeometry: +X, −X, +Y, −Y, +Z, −Z.
    material = [porcelain, porcelain, top, porcelain, porcelain, porcelain];
  }

  const tile = new THREE.Mesh(geometry, material);
  tile.name = 'Beckenfliese';
  tile.receiveShadow = true;
  return tile;
}
window.TIEFBECKEN_ASSETS.beckenfliese = createTiefbeckenPoolTile;
})();

// ---- promenadenblock.js (createTiefbeckenDeckBlock) ----
(function () {
'use strict';
const THREE = window.THREE;
const WIDTH = 4;
const HEIGHT = 1.2;
const DEPTH = 4;
const SIZE = 256;

const PALETTES = {
  a: [[203, 156, 153], [239, 217, 202], [167, 112, 115], [188, 140, 129], [112, 91, 91]],
  b: [[226, 219, 201], [247, 241, 225], [189, 175, 157], [204, 184, 176], [133, 127, 117]],
};

const materials = new Map();

function getMaterial(variant) {
  if (materials.has(variant)) return materials.get(variant);

  const [base, ...chips] = PALETTES[variant];
  const pixels = new Uint8Array(SIZE * SIZE * 4);
  for (let i = 0; i < pixels.length; i += 4) {
    pixels.set(base, i);
    pixels[i + 3] = 255;
  }

  let seed = 9127;
  const random = () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  };

  for (let i = 0; i < 920; i++) {
    const cx = Math.floor(random() * SIZE);
    const cy = Math.floor(random() * SIZE);
    const rx = 0.8 + random() * 2.4;
    const ry = 0.65 + random() * 1.7;
    const angle = random() * Math.PI;
    const cos = Math.cos(angle);
    const sin = Math.sin(angle);
    const color = chips[Math.floor(random() * chips.length)];
    const radius = Math.ceil(Math.max(rx, ry));

    for (let dy = -radius; dy <= radius; dy++) {
      for (let dx = -radius; dx <= radius; dx++) {
        const u = (dx * cos + dy * sin) / rx;
        const v = (dy * cos - dx * sin) / ry;
        if (u * u + v * v > 1) continue;

        const x = (cx + dx + SIZE) % SIZE;
        const y = (cy + dy + SIZE) % SIZE;
        pixels.set(color, (y * SIZE + x) * 4);
      }
    }
  }

  const map = new THREE.DataTexture(pixels, SIZE, SIZE, THREE.RGBAFormat);
  map.colorSpace = THREE.SRGBColorSpace;
  map.wrapS = map.wrapT = THREE.RepeatWrapping;
  map.magFilter = THREE.LinearFilter;
  map.minFilter = THREE.LinearMipmapLinearFilter;
  map.generateMipmaps = true;
  map.needsUpdate = true;

  const material = new THREE.MeshStandardMaterial({ map, roughness: 0.8 });
  materials.set(variant, material);
  return material;
}

function createTiefbeckenDeckBlock(variant = 'a') {
  const style = variant === 'b' ? 'b' : 'a';
  const geometry = new THREE.BoxGeometry(WIDTH, HEIGHT, DEPTH);
  const { normal, uv } = geometry.attributes;

  // Gleiche Körnung auf Deckfläche und Seitenwänden.
  for (let i = 0; i < uv.count; i++) {
    if (normal.getY(i) === 0) {
      uv.setY(i, uv.getY(i) * HEIGHT / WIDTH);
    }
  }

  // X/Z mittig; Unterkante auf der lokalen Auflagehöhe y = 0.
  geometry.translate(0, HEIGHT / 2, 0);

  const block = new THREE.Mesh(geometry, getMaterial(style));
  block.name = `Promenadenblock ${style}`;
  block.castShadow = true;
  block.receiveShadow = true;
  return block;
}
window.TIEFBECKEN_ASSETS.promenadenblock = createTiefbeckenDeckBlock;
})();

// ---- beckenrampe.js (createTiefbeckenPoolRamp) ----
(function () {
'use strict';
const THREE = window.THREE;
const WIDTH = 4;
const HEIGHT = 1.2;
const DEPTH = 4;

/**
 * Beckenrampe – 4 × 1,2 × 4 m (Breite × Höhe × Tiefe).
 * A: dunkle Randstreifen. B: kurze Querstriche.
 * Ursprung mittig in X/Z: Das tiefe Ende liegt bei +Z auf y = 0,
 * das hohe Ende bei −Z auf y = 1,2. Auf y = 0,25 platziert,
 * schließt die Rampe bündig an Beckenboden und Promenade an.
 *
 * @param {'a' | 'b' | 'A' | 'B'} [variant='a']
 * @returns {THREE.Mesh}
 */
function createTiefbeckenPoolRamp(variant = 'a') {
  const style = String(variant).toLowerCase();
  if (style !== 'a' && style !== 'b') {
    throw new RangeError('Beckenrampe: Variante a oder b erwartet.');
  }

  const halfWidth = WIDTH / 2;
  const halfDepth = DEPTH / 2;
  const positionsByMaterial = [[], [], []];
  const [surface, marking, body] = positionsByMaterial;

  const top = (x, z) => [x, HEIGHT * (halfDepth - z) / DEPTH, z];

  function triangle(buffer, a, b, c) {
    buffer.push(...a, ...b, ...c);
  }

  function quad(buffer, a, b, c, d) {
    triangle(buffer, a, b, c);
    triangle(buffer, a, c, d);
  }

  // Beide Varianten verwenden dieselben Flächen; nur das Material wechselt.
  const xs = [-halfWidth, -1.88, -1.72, -1.22, 1.22, 1.72, 1.88, halfWidth];
  const zs = [-halfDepth, -1.18, -1.02, -0.08, 0.08, 1.02, 1.18, halfDepth];

  for (let i = 0; i < xs.length - 1; i++) {
    for (let j = 0; j < zs.length - 1; j++) {
      const marked = style === 'a'
        ? i === 0 || i === xs.length - 2
        : (i === 2 || i === 4) && j % 2 === 1;

      quad(
        marked ? marking : surface,
        top(xs[i], zs[j]),
        top(xs[i], zs[j + 1]),
        top(xs[i + 1], zs[j + 1]),
        top(xs[i + 1], zs[j]),
      );
    }
  }

  const lowLeft = [-halfWidth, 0, halfDepth];
  const lowRight = [halfWidth, 0, halfDepth];
  const baseLeft = [-halfWidth, 0, -halfDepth];
  const baseRight = [halfWidth, 0, -halfDepth];
  const highLeft = top(-halfWidth, -halfDepth);
  const highRight = top(halfWidth, -halfDepth);

  quad(body, baseLeft, baseRight, lowRight, lowLeft);
  quad(body, baseLeft, highLeft, highRight, baseRight);
  triangle(body, baseLeft, lowLeft, highLeft);
  triangle(body, baseRight, highRight, lowRight);

  const geometry = new THREE.BufferGeometry();
  const positions = new Float32Array(
    positionsByMaterial.reduce((length, buffer) => length + buffer.length, 0),
  );

  let offset = 0;
  positionsByMaterial.forEach((buffer, materialIndex) => {
    positions.set(buffer, offset);
    geometry.addGroup(offset / 3, buffer.length / 3, materialIndex);
    offset += buffer.length;
  });

  geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geometry.computeVertexNormals();
  geometry.computeBoundingBox();

  const mesh = new THREE.Mesh(geometry, [
    new THREE.MeshStandardMaterial({ color: 0xd7c5bd, roughness: 0.86 }),
    new THREE.MeshStandardMaterial({ color: 0x203034, roughness: 0.88 }),
    new THREE.MeshStandardMaterial({ color: 0x769394, roughness: 0.84 }),
  ]);
  mesh.name = 'Beckenrampe';
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  return mesh;
}
window.TIEFBECKEN_ASSETS.beckenrampe = createTiefbeckenPoolRamp;
})();

// ---- beckengelaender.js (createTiefbeckenPoolRail) ----
(function () {
'use strict';
const THREE = window.THREE;
function createTiefbeckenPoolRail(variant = 'a') {
  const width = 2;
  const height = 1.25;
  const depth = 0.18;

  const rail = new THREE.Group();
  rail.name = 'Tiefbecken – Beckengeländer';

  const frame = new THREE.MeshStandardMaterial({
    color: 0x20282a,
    metalness: 0.55,
    roughness: 0.38,
  });
  const enamel = new THREE.MeshStandardMaterial({
    color: variant === 'b' ? 0xf1e8d2 : 0x16565b,
    roughness: 0.32,
  });

  function addBox(name, w, h, d, x, y, material) {
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), material);
    mesh.name = name;
    mesh.position.set(x, y, 0);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    rail.add(mesh);
  }

  const sillHeight = 0.07;
  const handrailHeight = 0.08;
  const postWidth = 0.08;
  const panelHeight = height - sillHeight - handrailHeight;
  const panelY = sillHeight + panelHeight / 2;
  const postX = (width - postWidth) / 2;

  // Der Ursprung liegt mittig auf der Aufstellfläche (y = 0).
  addBox('Sockelleiste', width, sillHeight, depth, 0, sillHeight / 2, frame);
  addBox('Handlauf', width, handrailHeight, depth, 0, height - handrailHeight / 2, frame);
  addBox('Linker Pfosten', postWidth, panelHeight, 0.14, -postX, panelY, frame);
  addBox('Rechter Pfosten', postWidth, panelHeight, 0.14, postX, panelY, frame);
  addBox('Emaillefüllung', width - 2 * postWidth, panelHeight, 0.06, 0, panelY, enamel);

  // Lokale Kollisionsbox für den Levelaufbau. An Rampen kein Segment setzen.
  rail.userData.collider = {
    type: 'box',
    size: [width, height, depth],
    center: [0, height / 2, 0],
  };

  return rail;
}
window.TIEFBECKEN_ASSETS.beckengelaender = createTiefbeckenPoolRail;
})();

// ---- hallenwand.js (createTiefbeckenHallWall) ----
(function () {
'use strict';
const THREE = window.THREE;
function createTiefbeckenHallWall(variant = 'a') {
  const wall = new THREE.Group();
  wall.name = 'Tiefbecken – Hallenwand';

  // Lokale Kollisionsbox: x = ±2, y = 0…6, z = ±0,3.
  // Die Innenseite zeigt nach +Z. Sockel und Gesims liegen auf der Grenzebene;
  // Fliesen und Relief bleiben innerhalb der nominellen Wandstärke.
  const material = (color, roughness) =>
    new THREE.MeshStandardMaterial({ color, roughness });

  const porcelain = material(0xeee8df, 0.78);
  const petrol = material(0x164747, 0.55);
  const rose = material(0xb78483, 0.72);

  function addMesh(name, geometry, surface, x, y, z) {
    const mesh = new THREE.Mesh(geometry, surface);
    mesh.name = name;
    mesh.position.set(x, y, z);
    mesh.receiveShadow = true;
    wall.add(mesh);
    return mesh;
  }

  function addBox(name, width, height, x, y, back, front, surface) {
    return addMesh(
      name,
      new THREE.BoxGeometry(width, height, front - back),
      surface,
      x,
      y,
      (back + front) / 2,
    );
  }

  // Geschlossener Wandkörper, ohne Öffnungen oder seitliche Überstände.
  const body = addBox('Wandkörper', 4, 6, 0, 3, -0.3, 0.276, porcelain);
  body.castShadow = true;

  addBox('Petrolsockel', 4, 0.54, 0, 0.27, 0.275, 0.3, petrol);
  addBox('Roséfarbene Sockelkante', 4, 0.055, 0, 0.5675, 0.275, 0.294, rose);
  addBox('Gesims', 4, 0.16, 0, 5.92, 0.275, 0.3, porcelain);
  addBox('Gesimsfries', 4, 0.065, 0, 5.8075, 0.275, 0.294, petrol);

  if (String(variant).toLowerCase() === 'b') {
    addBox('Relieffeld', 1.58, 4.12, 0, 3.1, 0.275, 0.283, porcelain);

    for (const x of [-0.7, 0.7]) {
      addBox('Seitliche Reliefrippe', 0.045, 3.8, x, 3.1, 0.282, 0.294, rose);
    }

    // Drei gestaffelte Winkel bilden ein flaches Art-déco-Relief.
    for (const [index, halfWidth] of [0.58, 0.47, 0.36].entries()) {
      const shape = new THREE.Shape();
      shape.moveTo(-halfWidth, 0);
      shape.lineTo(0, 0.38);
      shape.lineTo(halfWidth, 0);
      shape.lineTo(halfWidth, -0.115);
      shape.lineTo(0, 0.265);
      shape.lineTo(-halfWidth, -0.115);
      shape.closePath();

      addMesh(
        'Reliefwinkel',
        new THREE.ExtrudeGeometry(shape, {
          depth: 0.014,
          bevelEnabled: false,
        }),
        index === 1 ? rose : petrol,
        0,
        3.65 - index * 0.39,
        0.282,
      );
    }

    for (const [index, height] of [0.8, 1.02, 0.8].entries()) {
      addBox('Reliefsteg', 0.065, height, (index - 1) * 0.145,
        1.47 + height / 2, 0.282, 0.295, porcelain);
    }
  } else {
    addBox('Fugenbett des Fliesenbands', 1.06, 4.16, 0, 3.1, 0.275, 0.285, petrol);

    const tile = new THREE.BoxGeometry(0.324, 0.297, 0.012);
    const glaze = [
      material(0x286968, 0.31),
      material(0x377c77, 0.34),
      material(0x225d5c, 0.32),
    ];

    for (let row = 0; row < 13; row++) {
      for (let col = 0; col < 3; col++) {
        addMesh(
          'Glasierte Fliese',
          tile,
          glaze[(row * 2 + col) % glaze.length],
          (col - 1) * 0.34,
          3.1 + (row - 6) * 0.31,
          0.29,
        );
      }
    }
  }

  return wall;
}
window.TIEFBECKEN_ASSETS.hallenwand = createTiefbeckenHallWall;
})();

// ---- spindwand.js (createTiefbeckenLockerScreen) ----
(function () {
'use strict';
const THREE = window.THREE;
function createTiefbeckenLockerScreen(variant = 'a') {
  const isB = variant === 'b';
  const screen = new THREE.Group();
  screen.name = 'Tiefbecken Spindwand';

  const material = (color, roughness, metalness = 0) =>
    new THREE.MeshStandardMaterial({ color, roughness, metalness });

  const frame = material(0x173d40, 0.58, 0.25);
  const enamel = material(0x316266, 0.48, 0.18);
  const trim = material(0xe7dfd1, 0.46, 0.12);
  const vents = material(0x102a2c, 0.84);
  const emblem = material(isB ? 0xb6eb3e : 0xf02a9d, 0.45);

  function addBox(parent, width, height, depth, x, y, z, surface, castShadow = true) {
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(width, height, depth), surface);
    mesh.position.set(x, y, z);
    mesh.castShadow = castShadow;
    mesh.receiveShadow = true;
    parent.add(mesh);
    return mesh;
  }

  // Durchgehender Sichtschutz; die beiden Stirnseiten bleiben frei umlaufbar.
  // Lokale Standfläche bei y = 0; Außenmaß: 10 × 2,8 × 0,9 m.
  addBox(screen, 10, 2.8, 0.84, 0, 1.4, 0, frame);

  const symbol = new THREE.Shape();
  if (isB) {
    symbol.moveTo(-0.29, -0.29);
    symbol.lineTo(0.29, -0.29);
    symbol.lineTo(0.29, 0.29);
    symbol.lineTo(-0.29, 0.29);
  } else {
    symbol.moveTo(-0.34, -0.24);
    symbol.lineTo(0.34, -0.24);
    symbol.lineTo(0, 0.35);
  }
  symbol.closePath();
  const symbolGeometry = new THREE.ShapeGeometry(symbol);

  for (const rotation of [0, Math.PI]) {
    const face = new THREE.Group();
    face.rotation.y = rotation;
    screen.add(face);

    addBox(face, 10, 0.16, 0.03, 0, 0.08, 0.435, frame);
    addBox(face, 10, 0.12, 0.03, 0, 2.74, 0.435, trim);
    addBox(face, 1.26, 2.28, 0.02, 0, 1.4, 0.43, enamel);
    addBox(face, 0.92, 0.92, 0.008, 0, 1.76, 0.444, frame);

    const badge = new THREE.Mesh(symbolGeometry, emblem);
    badge.position.set(0, 1.76, 0.449);
    face.add(badge);

    for (const side of [-1, 1]) {
      for (let i = 0; i < 5; i += 1) {
        const x = side * (1.1 + i * 0.83);
        addBox(face, 0.78, 2.28, 0.02, x, 1.4, 0.43, enamel);

        for (let slot = 0; slot < 3; slot += 1) {
          const offset = slot * 0.044;
          addBox(face, 0.34, 0.021, 0.004, x, 2.29 - offset, 0.442, vents, false);
          addBox(face, 0.34, 0.021, 0.004, x, 0.51 + offset, 0.442, vents, false);
        }

        addBox(face, 0.045, 0.19, 0.01, x + 0.24, 1.38, 0.445, trim);
      }
    }
  }

  return screen;
}
window.TIEFBECKEN_ASSETS.spindwand = createTiefbeckenLockerScreen;
})();

// ---- startblock.js (createTiefbeckenStartBlockCover) ----
(function () {
'use strict';
const THREE = window.THREE;
function createTiefbeckenStartBlockCover(variant = 'a') {
  const group = new THREE.Group();
  group.name = 'Tiefbecken – Doppelstartblock';

  const lanes = variant === 'b' ? [6, 7] : [2, 3];

  const porcelain = new THREE.MeshStandardMaterial({
    color: 0xeeeae1,
    roughness: 0.45,
  });
  const petrol = new THREE.MeshStandardMaterial({
    color: 0x153e43,
    roughness: 0.55,
  });
  const grip = new THREE.MeshStandardMaterial({
    color: 0x212729,
    roughness: 0.92,
  });
  const enamel = new THREE.MeshStandardMaterial({
    color: 0xfff6e4,
    roughness: 0.38,
  });

  function addBox(name, width, height, depth, x, bottom, z, material) {
    const mesh = new THREE.Mesh(
      new THREE.BoxGeometry(width, height, depth),
      material,
    );
    mesh.name = name;
    mesh.position.set(x, bottom + height / 2, z);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    group.add(mesh);
  }

  // Segmentreihenfolge: oben, rechts oben, rechts unten, unten,
  // links unten, links oben, Mitte.
  const segments = [
    [0, 0.54, 0.68, false],
    [0.39, 0.27, 0.43, true],
    [0.39, -0.27, 0.43, true],
    [0, -0.54, 0.68, false],
    [-0.39, -0.27, 0.43, true],
    [-0.39, 0.27, 0.43, true],
    [0, 0, 0.68, false],
  ];
  const digits = {
    2: [0, 1, 3, 4, 6],
    3: [0, 1, 2, 3, 6],
    6: [0, 2, 3, 4, 5, 6],
    7: [0, 1, 2],
  };

  function makeDigitGeometry(lane) {
    const shapes = digits[lane].map((index) => {
      const [cx, cy, length, vertical] = segments[index];
      const half = length / 2;
      const edge = 0.052;
      const shape = new THREE.Shape();
      const points = [
        [-half, 0],
        [-half + edge, -edge],
        [half - edge, -edge],
        [half, 0],
        [half - edge, edge],
        [-half + edge, edge],
      ];

      points.forEach(([u, v], i) => {
        const x = cx + (vertical ? -v : u);
        const y = cy + (vertical ? u : v);
        if (i === 0) shape.moveTo(x, y);
        else shape.lineTo(x, y);
      });
      shape.closePath();
      return shape;
    });
    return new THREE.ShapeGeometry(shapes);
  }

  function addDigit(name, geometry, x, y, z, size, onTop = false) {
    const mesh = new THREE.Mesh(geometry, enamel);
    mesh.name = name;
    mesh.position.set(x, y, z);
    mesh.scale.setScalar(size);
    if (onTop) mesh.rotation.x = -Math.PI / 2;
    mesh.receiveShadow = true;
    group.add(mesh);
  }

  // Lokaler Ursprung auf dem Beckenboden; Außenmaß: 2,4 × 0,95 × 1,2 m.
  addBox('Gemeinsamer Sockel', 2.4, 0.14, 1.2, 0, 0, 0, petrol);
  addBox('Porzellanstufe', 2.32, 0.06, 1.12, 0, 0.14, 0, porcelain);

  lanes.forEach((lane, i) => {
    const x = i === 0 ? -0.6 : 0.6;

    addBox('Blockkörper', 1.02, 0.62, 0.94, x, 0.2, 0, porcelain);
    addBox('Startplatte', 1.12, 0.11, 1.06, x, 0.82, 0, petrol);
    addBox('Rutschfester Belag', 1.02, 0.019, 0.96, x, 0.93, 0, grip);
    addBox('Nummernschild', 0.38, 0.36, 0.024, x, 0.34, 0.482, petrol);

    const digit = makeDigitGeometry(lane);
    addDigit(`Bahn ${lane} – vorne`, digit, x, 0.52, 0.495, 0.24);
    addDigit(`Bahn ${lane} – oben`, digit, x, 0.95, 0, 0.44, true);
  });

  return group;
}
window.TIEFBECKEN_ASSETS.startblock = createTiefbeckenStartBlockCover;
})();

// ---- umkleidebogen.js (createTiefbeckenChangingArch) ----
(function () {
'use strict';
const THREE = window.THREE;
function createTiefbeckenChangingArch(variant = 'a') {
  const arch = new THREE.Group();
  arch.name = 'Tiefbecken – Umkleidebogen';

  // Außenmaß: 4,6 × 3,4 × 0,7 m. Ursprung mittig auf der Aufstellfläche.
  // Die lichte Breite beträgt bis zum Bogenansatz bei y = 2,35 m genau 3,6 m.
  const enamel = variant === 'b';
  const porcelain = new THREE.MeshStandardMaterial({ color: 0xf3ece0, roughness: 0.48 });
  const terrazzo = new THREE.MeshStandardMaterial({ color: 0xc59190, roughness: 0.78 });
  const petrol = new THREE.MeshStandardMaterial({ color: 0x174749, roughness: 0.55 });
  const tile = new THREE.MeshStandardMaterial({ color: 0xdddccd, roughness: 0.34 });
  const enamelPaint = new THREE.MeshStandardMaterial({
    color: 0x125457,
    roughness: 0.24,
    metalness: 0.12,
  });

  const outline = new THREE.Shape();
  outline.moveTo(-2.3, 0);
  outline.lineTo(-2.3, 2.65);
  outline.absellipse(0, 2.65, 2.3, 0.75, Math.PI, 0, true);
  outline.lineTo(2.3, 0);
  outline.lineTo(1.8, 0);
  outline.lineTo(1.8, 2.35);
  outline.absellipse(0, 2.35, 1.8, 0.53, 0, Math.PI, false);
  outline.lineTo(-1.8, 0);
  outline.closePath();

  const bodyGeometry = new THREE.ExtrudeGeometry(outline, {
    depth: 0.66,
    bevelEnabled: false,
    curveSegments: 32,
  });
  bodyGeometry.translate(0, 0, -0.33);
  const body = new THREE.Mesh(bodyGeometry, porcelain);
  body.castShadow = true;
  body.receiveShadow = true;
  arch.add(body);

  const plinthGeometry = new THREE.BoxGeometry(0.5, 0.18, 0.7);
  for (const x of [-2.05, 2.05]) {
    const plinth = new THREE.Mesh(plinthGeometry, terrazzo);
    plinth.position.set(x, 0.09, 0);
    plinth.castShadow = true;
    plinth.receiveShadow = true;
    arch.add(plinth);
  }

  // Das Petrolband folgt der Innenkante, ohne in den Durchgang zu ragen.
  const band = new THREE.Shape();
  band.moveTo(-1.94, 0.18);
  band.lineTo(-1.94, 2.35);
  band.absellipse(0, 2.35, 1.94, 0.67, Math.PI, 0, true);
  band.lineTo(1.94, 0.18);
  band.lineTo(1.87, 0.18);
  band.lineTo(1.87, 2.35);
  band.absellipse(0, 2.35, 1.87, 0.60, 0, Math.PI, false);
  band.lineTo(-1.87, 0.18);
  band.closePath();
  const bandGeometry = new THREE.ShapeGeometry(band, 32);

  function roundedPlate(width, height, radius) {
    const x = width / 2;
    const y = height / 2;
    const shape = new THREE.Shape();
    shape.moveTo(-x + radius, -y);
    shape.lineTo(x - radius, -y);
    shape.quadraticCurveTo(x, -y, x, -y + radius);
    shape.lineTo(x, y - radius);
    shape.quadraticCurveTo(x, y, x - radius, y);
    shape.lineTo(-x + radius, y);
    shape.quadraticCurveTo(-x, y, -x, y - radius);
    shape.lineTo(-x, -y + radius);
    shape.quadraticCurveTo(-x, -y, -x + radius, -y);
    shape.closePath();
    return new THREE.ShapeGeometry(shape);
  }

  const frameGeometry = enamel
    ? roundedPlate(1.76, 0.29, 0.12)
    : new THREE.PlaneGeometry(1.76, 0.29);
  const insertGeometry = enamel
    ? roundedPlate(1.71, 0.245, 0.10)
    : new THREE.PlaneGeometry(0.16, 0.116);

  // 5 × 7 Rasterbuchstaben: keine Schriftdatei und kein DOM nötig.
  const glyphs = {
    U: [17, 17, 17, 17, 17, 17, 14],
    M: [17, 27, 21, 21, 17, 17, 17],
    K: [17, 18, 20, 24, 20, 18, 17],
    L: [16, 16, 16, 16, 16, 16, 31],
    E: [31, 16, 16, 30, 16, 16, 31],
    I: [31, 4, 4, 4, 4, 4, 31],
    D: [30, 17, 17, 17, 17, 17, 30],
  };
  const label = 'UMKLEIDE';
  const step = 0.023;
  const pixels = [];
  for (let i = 0; i < label.length; i++) {
    for (let row = 0; row < 7; row++) {
      for (let col = 0; col < 5; col++) {
        if (glyphs[label[i]][row] & (1 << (4 - col))) {
          pixels.push([(i * 6 + col - 23) * step, (3 - row) * step]);
        }
      }
    }
  }

  const pixelGeometry = new THREE.PlaneGeometry(step, step);
  const pixelTransform = new THREE.Matrix4();
  for (const side of [1, -1]) {
    const face = new THREE.Group();
    face.position.z = side * 0.331;
    face.rotation.y = side === 1 ? 0 : Math.PI;
    arch.add(face);
    face.add(new THREE.Mesh(bandGeometry, petrol));

    const sign = new THREE.Group();
    sign.position.y = 3.17;
    face.add(sign);

    const frame = new THREE.Mesh(frameGeometry, enamel ? terrazzo : petrol);
    frame.position.z = 0.007;
    sign.add(frame);

    if (enamel) {
      const insert = new THREE.Mesh(insertGeometry, enamelPaint);
      insert.position.z = 0.012;
      sign.add(insert);
    } else {
      for (let col = 0; col < 10; col++) {
        for (const row of [-1, 1]) {
          const insert = new THREE.Mesh(insertGeometry, tile);
          insert.position.set((col - 4.5) * 0.17, row * 0.063, 0.012);
          sign.add(insert);
        }
      }
    }

    const lettering = new THREE.InstancedMesh(
      pixelGeometry,
      enamel ? porcelain : petrol,
      pixels.length,
    );
    pixels.forEach(([x, y], i) => {
      lettering.setMatrixAt(i, pixelTransform.makeTranslation(x, y, 0.016));
    });
    lettering.instanceMatrix.needsUpdate = true;
    sign.add(lettering);
  }

  return arch;
}
window.TIEFBECKEN_ASSETS.umkleidebogen = createTiefbeckenChangingArch;
})();

// ---- bahnenstreifen.js (createTiefbeckenLaneStripe) ----
(function () {
'use strict';
const THREE = window.THREE;
function createTiefbeckenLaneStripe(variant = 'a') {
  const width = 4;
  const height = 0.02;
  const depth = 0.3;
  const stripe = new THREE.Group();
  stripe.name = 'Tiefbecken-Bahnenstreifen';
  stripe.userData.collidable = false;

  const material = new THREE.MeshStandardMaterial({
    color: 0x17191b,
    roughness: 0.85,
  });

  // X folgt der Bahn; die Unterkante liegt bei y = 0.
  function addSegment(length, thickness, x) {
    const mesh = new THREE.Mesh(
      new THREE.BoxGeometry(length, height, thickness),
      material,
    );
    mesh.position.set(x, height / 2, 0);
    mesh.receiveShadow = true;
    mesh.userData.collidable = false;
    stripe.add(mesh);
  }

  if (variant === 'b') {
    // Der Querbalken sitzt am +X-Ende, innerhalb der Außenmaße.
    const capLength = 0.1;
    addSegment(width - capLength, 0.1, -capLength / 2);
    addSegment(capLength, depth, (width - capLength) / 2);
  } else {
    addSegment(width, depth, 0);
  }

  return stripe;
}
window.TIEFBECKEN_ASSETS.bahnenstreifen = createTiefbeckenLaneStripe;
})();

// ---- wendeuhr.js (createTiefbeckenPaceClock) ----
(function () {
'use strict';
const THREE = window.THREE;
function createTiefbeckenPaceClock(variant = 'a') {
  const clock = new THREE.Group();
  clock.name = 'Tiefbecken – Wendeuhr';

  // 4,2 × 4,5 × 0,8 m. Standfläche bei y = 0,
  // Rückseite bündig zur Hallenwand bei z = −0,4, Zifferblatt nach +Z.
  const material = (color, roughness, metalness = 0) =>
    new THREE.MeshStandardMaterial({ color, roughness, metalness });

  const petrol = material(0x17474c, 0.42);
  const darkPetrol = material(0x102e32, 0.45);
  const porcelain = material(0xf3ece2, 0.52);
  const terrazzo = material(0xb98280, 0.76);
  const trim = material(0xcfa7a0, 0.36, 0.2);
  const ink = material(0x173237, 0.65);
  const handMaterial = material(0x963f47, 0.42);

  function mesh(geometry, finish, x, y, z, structural = false) {
    const part = new THREE.Mesh(geometry, finish);
    part.position.set(x, y, z);
    part.castShadow = structural;
    part.receiveShadow = structural;
    clock.add(part);
    return part;
  }

  function box(width, height, depth, x, y, z, finish, structural = false) {
    return mesh(
      new THREE.BoxGeometry(width, height, depth),
      finish, x, y, z, structural,
    );
  }

  function casing(width, bottom, top, front, finish) {
    const back = -0.4;
    return box(
      width, top - bottom, front - back,
      0, (bottom + top) / 2, (back + front) / 2, finish, true,
    );
  }

  casing(4.2, 0, 0.18, 0.4, darkPetrol);
  casing(4.02, 0.18, 0.35, 0.34, terrazzo);
  casing(3.84, 0.35, 0.49, 0.28, trim);
  casing(3.68, 0.49, 4.08, 0.17, petrol);
  casing(3.28, 4.08, 4.22, 0.15, darkPetrol);
  casing(2.8, 4.22, 4.36, 0.13, petrol);
  casing(2.24, 4.36, 4.5, 0.11, trim);

  for (const side of [-1, 1]) {
    box(0.065, 2.88, 0.034, side * 1.64, 2.36, 0.181, trim);
    box(0.035, 2.56, 0.024, side * 1.75, 2.36, 0.177, trim);
  }
  box(1.48, 0.048, 0.034, 0, 0.88, 0.181, trim);
  box(1.08, 0.034, 0.034, 0, 0.76, 0.181, trim);

  const dialY = 2.55;

  function disc(radius, back, front, finish, structural = false) {
    const part = mesh(
      new THREE.CylinderGeometry(radius, radius, front - back, 96),
      finish, 0, dialY, (back + front) / 2, structural,
    );
    part.rotation.x = Math.PI / 2;
    return part;
  }

  disc(1.51, 0.16, 0.27, darkPetrol, true);
  disc(1.44, 0.26, 0.304, trim, true);
  disc(1.375, 0.295, 0.33, porcelain, true);

  function tick(angle, radius, width, length) {
    const mark = box(
      width, length, 0.006,
      Math.sin(angle) * radius,
      dialY + Math.cos(angle) * radius,
      0.332, ink,
    );
    mark.rotation.z = -angle;
  }

  if (String(variant).toLowerCase() === 'b') {
    // B: 60 Teilstriche, jede fünfte Markierung ist länger.
    for (let i = 0; i < 60; i++) {
      const major = i % 5 === 0;
      const length = major ? 0.22 : 0.09;
      tick(i * Math.PI / 30, 1.29 - length / 2, major ? 0.048 : 0.019, length);
    }
  } else {
    // A: aufrechte Schwimmbadskala mit Ziffern von 5 bis 60.
    const digits = [
      'abcdef', 'bc', 'abdeg', 'abcdg', 'bcfg',
      'acdfg', 'acdefg', 'abc', 'abcdefg', 'abcdfg',
    ];
    const segments = {
      a: [0, 0.085, 0.076, 0.016],
      b: [0.047, 0.044, 0.016, 0.064],
      c: [0.047, -0.044, 0.016, 0.064],
      d: [0, -0.085, 0.076, 0.016],
      e: [-0.047, -0.044, 0.016, 0.064],
      f: [-0.047, 0.044, 0.016, 0.064],
      g: [0, 0, 0.076, 0.016],
    };

    for (let i = 0; i < 12; i++) {
      const angle = i * Math.PI / 6;
      const label = String(i === 0 ? 60 : i * 5);
      const x = Math.sin(angle) * 1.12;
      const y = dialY + Math.cos(angle) * 1.12;
      tick(angle, 1.29, 0.027, 0.065);

      for (let j = 0; j < label.length; j++) {
        const digitX = x + (j - (label.length - 1) / 2) * 0.128;
        for (const segment of digits[Number(label[j])]) {
          const [dx, dy, width, height] = segments[segment];
          box(width, height, 0.006, digitX + dx, y + dy, 0.332, ink);
        }
      }
    }
  }

  // Der feststehende Zeiger gehört zur Kulisse, nicht zur Matchzeit.
  const pointer = new THREE.Shape();
  pointer.moveTo(-0.055, -0.24);
  pointer.lineTo(0.055, -0.24);
  pointer.lineTo(0.033, 0.79);
  pointer.lineTo(0, 1.01);
  pointer.lineTo(-0.033, 0.79);
  pointer.closePath();

  const hand = mesh(
    new THREE.ExtrudeGeometry(pointer, { depth: 0.025, bevelEnabled: false }),
    handMaterial, 0, dialY, 0.345,
  );
  hand.rotation.z = -Math.PI * 0.71;
  disc(0.093, 0.364, 0.4, darkPetrol);

  return clock;
}
window.TIEFBECKEN_ASSETS.wendeuhr = createTiefbeckenPaceClock;
})();

// ---- oberlicht.js (createTiefbeckenSkylight) ----
(function () {
'use strict';
const THREE = window.THREE;
function createTiefbeckenSkylight(variant = 'a') {
  const skylight = new THREE.Group();
  skylight.name = 'TiefbeckenSkylight';
  skylight.userData.collidable = false;

  // 8 × 0,6 × 4 m, in X/Z zentriert. Lokales Y = 0 ist die Unterkante.
  const rose = variant === 'b';
  const enamel = new THREE.MeshStandardMaterial({
    color: 0x164349,
    roughness: 0.42,
    metalness: 0.18,
  });
  const trim = new THREE.MeshStandardMaterial({
    color: 0xb7aa91,
    roughness: 0.36,
    metalness: 0.48,
  });
  const mullion = new THREE.MeshStandardMaterial({
    color: 0x28575c,
    roughness: 0.5,
    metalness: 0.15,
  });
  const glass = new THREE.MeshStandardMaterial({
    color: rose ? 0xf0d0d5 : 0xf1f2e9,
    roughness: 0.52,
    emissive: rose ? 0xeabcc7 : 0xe9eee1,
    emissiveIntensity: 0.28,
  });

  function place(name, geometry, material, x, y, z) {
    const mesh = new THREE.Mesh(geometry, material);
    mesh.name = name;
    mesh.position.set(x, y, z);
    skylight.add(mesh);
  }

  const openingWidth = 7.4;
  const openingDepth = 3.4;

  function frame(name, width, depth, bottom, height, material) {
    const endDepth = (depth - openingDepth) / 2;
    const sideWidth = (width - openingWidth) / 2;
    const end = new THREE.BoxGeometry(width, height, endDepth);
    const side = new THREE.BoxGeometry(sideWidth, height, openingDepth);
    const y = bottom + height / 2;

    for (const sign of [-1, 1]) {
      place(`${name}-end-${sign}`, end, material, 0, y,
        sign * (openingDepth + endDepth) / 2);
      place(`${name}-side-${sign}`, side, material,
        sign * (openingWidth + sideWidth) / 2, y, 0);
    }
  }

  frame('LowerBezel', 7.84, 3.84, 0, 0.09, enamel);
  frame('MetalInlay', 7.92, 3.92, 0.09, 0.05, trim);
  frame('MainFrame', 8, 4, 0.14, 0.40, enamel);
  frame('TopCap', 7.92, 3.92, 0.54, 0.06, trim);

  const columns = 6;
  const rows = 3;
  const bar = 0.07;
  const paneWidth = (openingWidth - (columns - 1) * bar) / columns;
  const paneDepth = (openingDepth - (rows - 1) * bar) / rows;
  const stepX = paneWidth + bar;
  const stepZ = paneDepth + bar;

  const pane = new THREE.BoxGeometry(paneWidth, 0.075, paneDepth);
  const longBar = new THREE.BoxGeometry(openingWidth, 0.18, bar);
  const shortBar = new THREE.BoxGeometry(bar, 0.18, paneDepth);

  for (let row = 0; row < rows; row++) {
    const z = -openingDepth / 2 + paneDepth / 2 + row * stepZ;

    for (let column = 0; column < columns; column++) {
      const x = -openingWidth / 2 + paneWidth / 2 + column * stepX;
      place(`Glass-${row}-${column}`, pane, glass, x, 0.27, z);

      if (column < columns - 1) {
        place(`Crossbar-${row}-${column}`, shortBar, mullion,
          x + stepX / 2, 0.24, z);
      }
    }

    if (row < rows - 1) {
      place(`LongBar-${row}`, longBar, mullion, 0, 0.24, z + stepZ / 2);
    }
  }

  return skylight;
}
window.TIEFBECKEN_ASSETS.oberlicht = createTiefbeckenSkylight;
})();

// ---- wendemarke.js (createTiefbeckenTurnMark) ----
(function () {
'use strict';
const THREE = window.THREE;
function createTiefbeckenTurnMark(variant = 'a') {
  const active = variant !== 'b';
  const radius = 1.5;
  const height = 0.02;

  const mark = new THREE.Group();
  mark.name = 'tiefbecken-turn-mark';
  mark.userData.collidable = false;

  // Unterkante auf y = 0; der Ring liegt flach in der XZ-Ebene.
  const outline = new THREE.Shape();
  outline.absarc(0, 0, radius, 0, Math.PI * 2, false);

  const hole = new THREE.Path();
  hole.absarc(0, 0, radius - 0.14, 0, Math.PI * 2, true);
  outline.holes.push(hole);

  const geometry = new THREE.ExtrudeGeometry(outline, {
    depth: height,
    bevelEnabled: false,
    curveSegments: 48,
  });
  geometry.rotateX(-Math.PI / 2);

  const material = new THREE.MeshStandardMaterial({
    color: active ? 0xf5c429 : 0x346464,
    roughness: active ? 0.58 : 0.95,
    emissive: active ? 0xf5c429 : 0x000000,
    emissiveIntensity: active ? 0.18 : 0,
  });

  const ring = new THREE.Mesh(geometry, material);
  ring.name = 'ring';
  mark.add(ring);

  if (!active) {
    const label = new THREE.Group();
    label.name = 'section-number';
    label.position.y = height;
    label.rotation.x = -Math.PI / 2;
    mark.add(label);

    const horizontal = new THREE.PlaneGeometry(0.30, 0.06);
    const vertical = new THREE.PlaneGeometry(0.06, 0.22);
    const layout = [
      [horizontal, 0, 0.28],
      [vertical, 0.18, 0.14],
      [vertical, 0.18, -0.14],
      [horizontal, 0, -0.28],
      [vertical, -0.18, -0.14],
      [vertical, -0.18, 0.14],
      [horizontal, 0, 0],
    ];
    const segments = layout.map(([shape, x, y]) => {
      const segment = new THREE.Mesh(shape, material);
      segment.position.set(x, y, 0);
      label.add(segment);
      return segment;
    });

    const digits = [
      [1, 2],
      [0, 1, 3, 4, 6],
      [0, 1, 2, 3, 6],
    ];

    // Nummer nach Staffelreihenfolge setzen, ohne die Geometrie neu zu erzeugen.
    mark.setSectionNumber = (section) => {
      if (!Number.isInteger(section) || section < 1 || section > digits.length) {
        throw new RangeError('Die Abschnittsnummer muss 1, 2 oder 3 sein.');
      }
      const visible = digits[section - 1];
      segments.forEach((segment, index) => {
        segment.visible = visible.includes(index);
      });
      label.position.x = section === 1 ? -0.18 : 0;
    };

    mark.setSectionNumber(1);
  }

  return mark;
}
window.TIEFBECKEN_ASSETS.wendemarke = createTiefbeckenTurnMark;
})();

// ---- staffelboje.js (createTiefbeckenRelayBuoy) ----
(function () {
'use strict';
const THREE = window.THREE;
function createTiefbeckenRelayBuoy(variant = 'a') {
  const isB = variant === 'b';
  const buoy = new THREE.Group();
  buoy.name = 'tiefbecken-relay-buoy';
  buoy.userData.collidable = false;

  // Lokaler Ursprung: Aufstandspunkt. Außenmaße: 0,30 × 0,48 × 0,30 m.
  const shellMaterial = new THREE.MeshStandardMaterial({
    color: isB ? 0xa6d817 : 0xd51a79,
    roughness: 0.42,
  });
  const trimMaterial = new THREE.MeshStandardMaterial({
    color: 0x142b2e,
    roughness: 0.78,
  });
  const symbolMaterial = new THREE.MeshStandardMaterial({
    color: isB ? 0xe3ff8b : 0xffb4d9,
    roughness: 0.5,
  });

  const addLathe = (profile, material, y = 0) => {
    const points = profile.map(([radius, height]) => new THREE.Vector2(radius, height));
    const mesh = new THREE.Mesh(new THREE.LatheGeometry(points, 48), material);
    mesh.position.y = y;
    buoy.add(mesh);
  };

  addLathe([
    [0, 0],
    [0.066, 0],
    [0.090, 0.008],
    [0.114, 0.028],
    [0.132, 0.060],
    [0.141, 0.106],
    [0.132, 0.152],
    [0.132, 0.284],
    [0.141, 0.320],
    [0.131, 0.352],
    [0.104, 0.382],
    [0.078, 0.403],
    [0.072, 0.415],
    [0, 0.415],
  ], shellMaterial);

  const bumperProfile = [
    [0.133, -0.014],
    [0.143, -0.014],
    [0.148, -0.010],
    [0.150, -0.004],
    [0.150, 0.004],
    [0.148, 0.010],
    [0.143, 0.014],
    [0.133, 0.014],
  ];
  addLathe(bumperProfile, trimMaterial, 0.106);
  addLathe(bumperProfile, trimMaterial, 0.320);

  const handle = new THREE.Mesh(
    new THREE.TorusGeometry(0.058, 0.014, 12, 24, Math.PI),
    trimMaterial,
  );
  handle.position.y = 0.408;
  buoy.add(handle);

  const badgeGeometry = new THREE.CylinderGeometry(0.055, 0.055, 0.026, 32);
  badgeGeometry.rotateX(Math.PI / 2);

  const symbol = new THREE.Shape();
  if (isB) {
    symbol.moveTo(-0.030, -0.030);
    symbol.lineTo(0.030, -0.030);
    symbol.lineTo(0.030, 0.030);
    symbol.lineTo(-0.030, 0.030);
  } else {
    symbol.moveTo(0, 0.040);
    symbol.lineTo(-0.038, -0.026);
    symbol.lineTo(0.038, -0.026);
  }
  symbol.closePath();
  const symbolGeometry = new THREE.ShapeGeometry(symbol);

  // Vier Abzeichen halten das Teamsymbol aus verschiedenen Blickwinkeln sichtbar.
  for (let side = 0; side < 4; side++) {
    const face = new THREE.Group();
    face.position.y = 0.218;
    face.rotation.y = side * Math.PI / 2;

    const badge = new THREE.Mesh(badgeGeometry, trimMaterial);
    badge.position.z = 0.123;

    const emblem = new THREE.Mesh(symbolGeometry, symbolMaterial);
    emblem.position.z = 0.137;

    face.add(badge, emblem);
    buoy.add(face);
  }

  return buoy;
}
window.TIEFBECKEN_ASSETS.staffelboje = createTiefbeckenRelayBuoy;
})();

// ---- staffelstation.js (createTiefbeckenRelayStation) ----
(function () {
'use strict';
const THREE = window.THREE;
function createTiefbeckenRelayStation(variant = 'a') {
  const isSquare = variant === 'b';
  const teamColor = isSquare ? 0xb8ed35 : 0xe32991;
  const segments = 64;

  const station = new THREE.Group();
  station.name = 'Tiefbecken-Staffelstation';
  station.userData.collidable = false;

  const petrol = new THREE.MeshStandardMaterial({
    color: 0x123b40,
    roughness: 0.85,
  });
  const porcelain = new THREE.MeshStandardMaterial({
    color: 0xeee9df,
    roughness: 0.75,
  });
  const enamel = new THREE.MeshStandardMaterial({
    color: teamColor,
    roughness: 0.6,
  });

  // Bodenanker bei y = 0; Gesamtmaß: 2,4 × 0,02 × 2,4 m.
  const base = new THREE.Mesh(
    new THREE.CylinderGeometry(1.2, 1.2, 0.018, segments),
    petrol,
  );
  base.position.y = 0.009;
  base.receiveShadow = true;
  station.add(base);

  function addMarking(geometry, material) {
    const marking = new THREE.Mesh(geometry, material);
    marking.rotation.x = -Math.PI / 2;
    marking.position.y = 0.02;
    marking.receiveShadow = true;
    station.add(marking);
  }

  addMarking(new THREE.RingGeometry(1.07, 1.13, segments), porcelain);
  addMarking(new THREE.RingGeometry(0.96, 0.99, segments), enamel);

  const emblem = new THREE.Shape();
  if (isSquare) {
    emblem.moveTo(-0.45, -0.45);
    emblem.lineTo(0.45, -0.45);
    emblem.lineTo(0.45, 0.45);
    emblem.lineTo(-0.45, 0.45);
  } else {
    emblem.moveTo(-0.55, -0.32);
    emblem.lineTo(0.55, -0.32);
    emblem.lineTo(0, 0.63);
  }
  emblem.closePath();
  addMarking(new THREE.ShapeGeometry(emblem), enamel);

  return station;
}
window.TIEFBECKEN_ASSETS.staffelstation = createTiefbeckenRelayStation;
})();

// ---- springbrunnen.js (createTiefbeckenFountain) ----
(function () {
'use strict';
const THREE = window.THREE;
// Art-déco-Springbrunnen für Level 9 „Tiefbecken“ – dekorativer Fokuspunkt auf
// der Promenade. Achteckiges Terrazzobecken, zweistufiger Porzellansockel,
// Messingstrahl mit leuchtendem Wasserkegel. Außenmaß ≈ 3,7 × 3,2 × 3,7 m.
// Ursprung: unten mittig. Kollisionsfrei. Variante a: Porzellanschale mit
// Petrolband, Variante b: Roséschale mit Cremeband.
function createTiefbeckenFountain(variant = 'a') {
  const isB = variant === 'b';
  const fountain = new THREE.Group();
  fountain.name = `Tiefbecken-Springbrunnen-${isB ? 'b' : 'a'}`;

  const std = (color, roughness, metalness = 0, flat = false, side = false) => {
    const m = new THREE.MeshStandardMaterial({ color, roughness, metalness, flatShading: flat });
    if (side) m.side = THREE.DoubleSide;
    return m;
  };
  const petrol = std(0x17474c, 0.4, 0.05, true);
  const deepPetrol = std(0x0f2e32, 0.45, 0.05, true);
  const porcelain = std(0xf3ece2, 0.5);
  const rose = std(0xc98f8c, 0.72, 0, true);
  const brass = std(0xc9a468, 0.35, 0.55);
  const water = new THREE.MeshStandardMaterial({
    color: 0xb7ece6, emissive: 0x63cfc8, emissiveIntensity: 0.55, roughness: 0.18, metalness: 0.1,
  });
  const waterJet = new THREE.MeshStandardMaterial({
    color: 0xd8f7f2, emissive: 0x7fdcd4, emissiveIntensity: 0.75, roughness: 0.25,
    transparent: true, opacity: 0.82, side: THREE.DoubleSide,
  });

  function add(mesh, x, y, z, shadow = true) {
    mesh.position.set(x, y, z);
    mesh.castShadow = shadow;
    mesh.receiveShadow = shadow;
    fountain.add(mesh);
    return mesh;
  }

  // --- Becken (Achteck) ----------------------------------------------------------
  const basin = add(new THREE.Mesh(new THREE.CylinderGeometry(1.72, 1.82, 0.6, 8), petrol), 0, 0.3, 0);
  basin.rotation.y = Math.PI / 8;
  const rim = add(new THREE.Mesh(new THREE.CylinderGeometry(1.84, 1.84, 0.11, 8), porcelain), 0, 0.65, 0);
  rim.rotation.y = Math.PI / 8;
  // Zierband aus Rosé-Terrazzo an der Beckenwand
  const band = add(new THREE.Mesh(new THREE.CylinderGeometry(1.79, 1.81, 0.15, 8), isB ? porcelain : rose), 0, 0.34, 0, false);
  band.rotation.y = Math.PI / 8;
  // Wasserfläche im Becken
  const pool = add(new THREE.Mesh(new THREE.CylinderGeometry(1.6, 1.6, 0.05, 8), water), 0, 0.58, 0, false);
  pool.rotation.y = Math.PI / 8;

  // --- Sockel und Schale ------------------------------------------------------------
  add(new THREE.Mesh(new THREE.CylinderGeometry(0.56, 0.7, 0.16, 8), deepPetrol), 0, 0.68, 0);
  add(new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.48, 0.74, 8), petrol), 0, 1.11, 0);
  add(new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.42, 0.07, 8), brass), 0, 1.15, 0);
  // Schale (Lathe-Profil)
  const bowlProfile = [
    new THREE.Vector2(0.1, 0.0),
    new THREE.Vector2(0.42, 0.04),
    new THREE.Vector2(0.74, 0.14),
    new THREE.Vector2(0.86, 0.3),
    new THREE.Vector2(0.8, 0.32),
    new THREE.Vector2(0.66, 0.22),
    new THREE.Vector2(0.12, 0.1),
  ];
  add(new THREE.Mesh(new THREE.LatheGeometry(bowlProfile, 16), isB ? rose : porcelain), 0, 1.5, 0);
  const bowlWater = add(new THREE.Mesh(new THREE.CylinderGeometry(0.7, 0.7, 0.03, 16), water), 0, 1.71, 0, false);
  bowlWater.receiveShadow = false;

  // --- Strahl -------------------------------------------------------------------------
  add(new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.12, 0.5, 8), brass), 0, 1.9, 0);
  add(new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 0.05, 8), brass), 0, 2.15, 0);
  const jet = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.15, 0.82, 8, 1, true), waterJet);
  jet.position.set(0, 2.6, 0);
  jet.castShadow = false;
  jet.receiveShadow = false;
  jet.userData.noBake = false;
  fountain.add(jet);
  const crown = new THREE.Mesh(new THREE.OctahedronGeometry(0.085, 0), waterJet);
  crown.position.set(0, 3.05, 0);
  crown.castShadow = false;
  fountain.add(crown);
  // Vier kleine Messingstrahlrohre auf dem Schalenrand
  for (let i = 0; i < 4; i++) {
    const a = i * Math.PI / 2 + Math.PI / 4;
    const spout = add(new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.055, 0.22, 6), brass), Math.cos(a) * 0.76, 1.8, Math.sin(a) * 0.76);
    spout.rotation.z = -Math.cos(a) * 0.5;
    spout.rotation.x = Math.sin(a) * 0.5;
  }

  return fountain;
}
window.TIEFBECKEN_ASSETS.springbrunnen = createTiefbeckenFountain;
})();

// ---- kabine.js (createTiefbeckenCabin) ----
(function () {
'use strict';
const THREE = window.THREE;
// Art-déco-Badekabine für Level 9 „Tiefbecken“ (flach, mit halb geöffnetem
// Vorhang). Außenmaß ≈ 2,3 × 2,6 × 1,0 m. Ursprung: unten mittig, Rückseite bei
// z = −0,5, Vorhangseite +Z. Kollisionsfrei. Variante a: rosé Vorhang,
// Variante b: petrolfarbener Vorhang.
function createTiefbeckenCabin(variant = 'a') {
  const isB = variant === 'b';
  const cabin = new THREE.Group();
  cabin.name = `Tiefbecken-Kabine-${isB ? 'b' : 'a'}`;

  const std = (color, roughness, metalness = 0) =>
    new THREE.MeshStandardMaterial({ color, roughness, metalness });
  const porcelain = std(0xf1ebe1, 0.52);
  const petrol = std(0x17474c, 0.42);
  const deepPetrol = std(0x0f2e32, 0.46);
  const rose = std(0xcf8f8a, 0.78);
  const cream = std(0xf7efdf, 0.84);
  const brass = std(0xc9a468, 0.36, 0.55);
  const curtainMat = std(isB ? 0x1f555b : 0xcf8f8a, 0.88);
  const curtainDark = std(isB ? 0x164045 : 0xb37772, 0.9);

  function box(material, w, h, d, x, y, z) {
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), material);
    mesh.position.set(x, y, z);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    cabin.add(mesh);
    return mesh;
  }

  const W = 2.16, D = 1.0, H = 2.34;

  // --- Korpus -----------------------------------------------------------------
  box(deepPetrol, W + 0.04, 0.1, D + 0.04, 0, 0.05, 0);                    // Sockel
  box(porcelain, W, H, 0.07, 0, 0.1 + H / 2, -D / 2 + 0.035);               // Rückwand
  box(petrol, 0.08, H, D, -W / 2 + 0.04, 0.1 + H / 2, 0);                   // Seitenwand W
  box(petrol, 0.08, H, D, W / 2 - 0.04, 0.1 + H / 2, 0);                    // Seitenwand O
  // Innenverkleidung (Porzellankachel mit Petrolfuge)
  box(porcelain, 0.03, H - 0.5, D - 0.14, -W / 2 + 0.095, 0.14 + H / 2, 0);
  box(porcelain, 0.03, H - 0.5, D - 0.14, W / 2 - 0.095, 0.14 + H / 2, 0);
  for (const y of [0.95, 1.55]) {
    box(deepPetrol, W - 0.2, 0.045, 0.02, 0, y, -D / 2 + 0.08);
  }
  // Sitzbank und Haken
  box(cream, W - 0.34, 0.07, 0.42, 0, 0.55, -D / 2 + 0.28);
  box(deepPetrol, 0.08, 0.42, 0.36, -W / 2 + 0.2, 0.31, -D / 2 + 0.28);
  box(deepPetrol, 0.08, 0.42, 0.36, W / 2 - 0.2, 0.31, -D / 2 + 0.28);
  box(brass, 0.05, 0.16, 0.05, W / 2 - 0.2, 1.86, -D / 2 + 0.1);

  // Kranz, Dach, Abschlussblende
  box(petrol, W + 0.12, 0.2, D + 0.1, 0, 0.1 + H + 0.1, 0);
  box(porcelain, W + 0.16, 0.07, D + 0.14, 0, 0.1 + H + 0.235, 0);
  box(rose, W + 0.18, 0.05, D + 0.16, 0, 0.1 + H + 0.295, 0);
  box(cream, W - 0.3, 0.05, 0.02, 0, 0.1 + H + 0.06, D / 2 + 0.06);
  // Nummernschild (Messingrahmen mit hellem Feld und Balken)
  box(brass, 0.38, 0.26, 0.04, 0, 0.1 + H + 0.1, D / 2 + 0.075);
  box(cream, 0.3, 0.18, 0.02, 0, 0.1 + H + 0.1, D / 2 + 0.1);
  box(petrol, 0.05, 0.11, 0.012, isB ? 0.05 : -0.05, 0.1 + H + 0.1, D / 2 + 0.115);
  box(petrol, 0.12, 0.035, 0.012, isB ? -0.05 : 0.05, 0.1 + H + 0.12, D / 2 + 0.115);

  // Vorhangstange
  const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.026, 0.026, W - 0.14, 8), brass);
  rod.rotation.z = Math.PI / 2;
  rod.position.set(0, 0.1 + H - 0.02, D / 2 - 0.06);
  rod.castShadow = true;
  cabin.add(rod);

  // --- Halb geöffneter Vorhang (7 Falten, zur linken Seite gerafft) ---------------
  const curtain = new THREE.Group();
  curtain.name = 'Vorhang';
  cabin.add(curtain);
  const pleats = 7;
  for (let i = 0; i < pleats; i++) {
    const t = i / (pleats - 1);
    const r = 0.075 + 0.03 * (i % 2);
    const geo = new THREE.CylinderGeometry(r, r * 1.12, H - 0.42, 8);
    const fold = new THREE.Mesh(geo, i % 2 === 0 ? curtainMat : curtainDark);
    fold.position.set(-0.95 + i * 0.155, 0.14 + (H - 0.42) / 2, D / 2 - 0.07 + 0.025 * Math.sin(t * Math.PI * 2));
    fold.castShadow = true;
    fold.receiveShadow = true;
    curtain.add(fold);
  }
  // Saumband
  const hem = new THREE.Mesh(new THREE.BoxGeometry(1.12, 0.07, 0.05), cream);
  hem.position.set(-0.485, 0.26, D / 2 - 0.06);
  hem.castShadow = true;
  curtain.add(hem);
  // Halteringe
  for (let i = 0; i < 7; i++) {
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.045, 0.014, 6, 10), brass);
    ring.position.set(-0.95 + i * 0.155, 0.1 + H - 0.02, D / 2 - 0.06);
    curtain.add(ring);
  }
  // Bademantel-Andeutung an der freien Seite (Handtuch über der Stange)
  const towel = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.62, 0.045), isB ? cream : rose);
  towel.position.set(0.62, 0.1 + H - 0.34, D / 2 - 0.06);
  towel.castShadow = true;
  cabin.add(towel);

  return cabin;
}
window.TIEFBECKEN_ASSETS.kabine = createTiefbeckenCabin;
})();

// ---- liegestuhl.js (createTiefbeckenDeckChair) ----
(function () {
'use strict';
const THREE = window.THREE;
// Art-déco-Sonnenliege für Level 9 „Tiefbecken“: Porzellanrahmen, Messingfüße,
// gestreifter Bezug, hochgestellte Rückenlehne mit Kopfkissen.
// Außenmaß ≈ 0,72 × 1,02 × 1,95 m. Ursprung: unten mittig, Kopfende bei −Z.
// Variante a: rosé/creme gestreift, Variante b: petrol/creme gestreift.
function createTiefbeckenDeckChair(variant = 'a') {
  const isB = variant === 'b';
  const chair = new THREE.Group();
  chair.name = `Tiefbecken-Liegestuhl-${isB ? 'b' : 'a'}`;

  const std = (color, roughness, metalness = 0) =>
    new THREE.MeshStandardMaterial({ color, roughness, metalness });
  const porcelain = std(0xeeeae1, 0.5);
  const brass = std(0xc9a468, 0.36, 0.55);
  const stripeA = std(isB ? 0x1f555b : 0xcf8f8a, 0.88);
  const stripeB = std(0xf5eddd, 0.88);
  const pillow = std(0xf7f0e2, 0.9);

  function box(parent, material, w, h, d, x, y, z) {
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), material);
    mesh.position.set(x, y, z);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    parent.add(mesh);
    return mesh;
  }

  const HW = 0.3;   // halbe Breite des Bezugs

  // --- Beine mit Messingkappen -------------------------------------------------
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      const leg = box(chair, porcelain, 0.055, 0.4, 0.055, sx * (HW + 0.03), 0.2, sz * 0.72);
      leg.rotation.x = sz * 0.06;
      box(chair, brass, 0.07, 0.035, 0.07, sx * (HW + 0.03), 0.018, sz * 0.735);
    }
    // Längsholm
    box(chair, porcelain, 0.055, 0.065, 1.86, sx * (HW + 0.04), 0.4, 0);
    // Armauflage
    box(chair, porcelain, 0.09, 0.05, 0.66, sx * (HW + 0.065), 0.66, 0.1);
    box(chair, brass, 0.05, 0.26, 0.05, sx * (HW + 0.065), 0.53, 0.36);
  }

  // --- Sitzfläche: 8 gestreifte Segmente -----------------------------------------
  const segLen = 0.135;
  for (let i = 0; i < 8; i++) {
    const z = 0.86 - i * (segLen + 0.008);
    box(chair, i % 2 === 0 ? stripeA : stripeB, HW * 2, 0.035, segLen, 0, 0.45, z);
  }
  // Abschlussrolle am Fußende
  const roll = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, HW * 2 + 0.04, 8), porcelain);
  roll.rotation.z = Math.PI / 2;
  roll.position.set(0, 0.44, 0.95);
  roll.castShadow = true;
  chair.add(roll);

  // --- Rückenlehne (hochgestellt) -------------------------------------------------
  const back = new THREE.Group();
  back.position.set(0, 0.45, -0.18);
  back.rotation.x = 0.62;
  chair.add(back);
  for (let i = 0; i < 6; i++) {
    const z = -0.075 - i * (segLen + 0.008);
    box(back, (i + 8) % 2 === 0 ? stripeA : stripeB, HW * 2, 0.035, segLen, 0, 0, z);
  }
  for (const sx of [-1, 1]) {
    box(back, porcelain, 0.055, 0.065, 0.86, sx * (HW + 0.04), -0.02, -0.42);
  }
  // Kopfstütze / Querholm
  box(back, porcelain, HW * 2 + 0.14, 0.06, 0.06, 0, -0.02, -0.86);
  box(back, brass, 0.2, 0.03, 0.03, 0, -0.02, -0.9);
  // Kopfkissen
  const pil = box(back, pillow, 0.42, 0.075, 0.2, 0, 0.055, -0.67);
  pil.rotation.x = -0.05;

  return chair;
}
window.TIEFBECKEN_ASSETS.liegestuhl = createTiefbeckenDeckChair;
})();

// ---- sonnenschirm.js (createTiefbeckenParasol) ----
(function () {
'use strict';
const THREE = window.THREE;
// Art-déco-Sonnenschirm für Level 9 „Tiefbecken“: achteckiger Terrazzosockel,
// Messinghülse, Petrol- oder Rosésegel mit Creme-Borte. Außenmaß ≈ 3,04 × 2,95 × 3,04 m.
// Ursprung: unten mittig. Kollisionsfrei. Variante a: Petrolsegel, Variante b: Rosésegel.
function createTiefbeckenParasol(variant = 'a') {
  const isB = variant === 'b';
  const parasol = new THREE.Group();
  parasol.name = `Tiefbecken-Sonnenschirm-${isB ? 'b' : 'a'}`;

  const std = (color, roughness, metalness = 0, flat = false, side = false) => {
    const m = new THREE.MeshStandardMaterial({ color, roughness, metalness, flatShading: flat });
    if (side) m.side = THREE.DoubleSide;
    return m;
  };
  const base = std(0xc98f8c, 0.8, 0, true);
  const baseTop = std(0xf1e8d8, 0.62, 0, true);
  const brass = std(0xc9a468, 0.36, 0.55);
  const pole = std(0x17474c, 0.45, 0.1);
  const canvas = std(isB ? 0xd09a94 : 0x1f555b, 0.86, 0, true, true);
  const trim = std(0xf5eddd, 0.88, 0, false, true);

  function add(mesh, x, y, z) {
    mesh.position.set(x, y, z);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    parasol.add(mesh);
    return mesh;
  }

  // Sockel
  const foot = add(new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.4, 0.12, 8), base), 0, 0.06, 0);
  foot.rotation.y = Math.PI / 8;
  const footTop = add(new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.3, 0.07, 8), baseTop), 0, 0.155, 0);
  footTop.rotation.y = Math.PI / 8;
  add(new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.095, 0.22, 8), brass), 0, 0.29, 0);

  // Mast
  add(new THREE.Mesh(new THREE.CylinderGeometry(0.034, 0.045, 2.62, 8), pole), 0, 1.55, 0);
  add(new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.075, 0.06, 8), brass), 0, 2.56, 0);

  // Segel (offener Achtkegel) + Borte
  const canopy = add(new THREE.Mesh(new THREE.ConeGeometry(1.5, 0.58, 8, 1, true), canvas), 0, 2.58, 0);
  canopy.rotation.y = Math.PI / 8;
  const valance = add(new THREE.Mesh(new THREE.CylinderGeometry(1.5, 1.52, 0.17, 8, 1, true), trim), 0, 2.22, 0);
  valance.rotation.y = Math.PI / 8;
  // Rippen unter dem Segel
  for (let i = 0; i < 8; i++) {
    const a = i * Math.PI / 4 + Math.PI / 8;
    const rib = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.03, 1.42), brass);
    rib.position.set(Math.cos(a) * 0.68, 2.42, Math.sin(a) * 0.68);
    rib.rotation.y = -a + Math.PI / 2;
    rib.rotation.x = 0.4;
    parasol.add(rib);
  }

  // Knauf
  add(new THREE.Mesh(new THREE.SphereGeometry(0.07, 10, 8), brass), 0, 2.9, 0);
  add(new THREE.Mesh(new THREE.ConeGeometry(0.04, 0.16, 6), brass), 0, 3.0, 0);

  return parasol;
}
window.TIEFBECKEN_ASSETS.sonnenschirm = createTiefbeckenParasol;
})();

// ---- topfpalme.js (createTiefbeckenPottedPalm) ----
(function () {
'use strict';
const THREE = window.THREE;
// Kübelpalme für Level 9 „Tiefbecken“: glasierter Art-déco-Pflanzkübel mit
// Messingreifen, geschwungenem Stamm und neun gefalteten Wedeln.
// Außenmaß ≈ 2,2 × 3,4 × 2,2 m. Ursprung: unten mittig. Kollisionsfrei.
// Variante a: petrolfarbener Kübel, Variante b: roséfarbener Kübel.
function createTiefbeckenPottedPalm(variant = 'a') {
  const isB = variant === 'b';
  const palm = new THREE.Group();
  palm.name = `Tiefbecken-Topfpalme-${isB ? 'b' : 'a'}`;

  const std = (color, roughness, metalness = 0, flat = false, side = false) => {
    const m = new THREE.MeshStandardMaterial({ color, roughness, metalness, flatShading: flat });
    if (side) m.side = THREE.DoubleSide;
    return m;
  };
  const potMat = std(isB ? 0xc98f8c : 0x17474c, 0.3, 0.15, true);
  const bandMat = std(isB ? 0x17474c : 0xc98f8c, 0.6, 0.05);
  const brass = std(0xc9a468, 0.36, 0.55);
  const bark = std(0x8a6a4c, 0.9, 0, true);
  const soil = std(0x3d3229, 0.96);
  const leafA = std(0x3f6f63, 0.82, 0, false, true);
  const leafB = std(0x5f9179, 0.82, 0, false, true);
  const bud = std(0xe0a48c, 0.84, 0, true);

  function add(mesh, x, y, z) {
    mesh.position.set(x, y, z);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    palm.add(mesh);
    return mesh;
  }

  // --- Kübel (achteckiges Lathe-Profil) -------------------------------------------
  const potProfile = [
    new THREE.Vector2(0.28, 0.0),
    new THREE.Vector2(0.33, 0.06),
    new THREE.Vector2(0.44, 0.52),
    new THREE.Vector2(0.48, 0.74),
    new THREE.Vector2(0.52, 0.76),
    new THREE.Vector2(0.52, 0.84),
    new THREE.Vector2(0.43, 0.84),
    new THREE.Vector2(0.43, 0.76),
  ];
  const pot = add(new THREE.Mesh(new THREE.LatheGeometry(potProfile, 8), potMat), 0, 0, 0);
  pot.rotation.y = Math.PI / 8;
  // Terrazzo-Zierband + Messingreifen
  const zier = add(new THREE.Mesh(new THREE.CylinderGeometry(0.47, 0.46, 0.13, 8), bandMat), 0, 0.5, 0);
  zier.rotation.y = Math.PI / 8;
  add(new THREE.Mesh(new THREE.CylinderGeometry(0.535, 0.535, 0.045, 8), brass), 0, 0.81, 0).rotation.y = Math.PI / 8;
  add(new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.36, 0.03, 8), soil), 0, 0.8, 0);

  // --- Geschwungener Stamm ------------------------------------------------------------
  const s1 = add(new THREE.Mesh(new THREE.CylinderGeometry(0.115, 0.14, 0.72, 7), bark), 0, 1.15, 0);
  s1.rotation.z = -0.04;
  const s2 = add(new THREE.Mesh(new THREE.CylinderGeometry(0.095, 0.115, 0.72, 7), bark), 0.05, 1.83, 0.02);
  s2.rotation.z = -0.12;
  const s3 = add(new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.095, 0.66, 7), bark), 0.13, 2.47, 0.0);
  s3.rotation.z = -0.16;
  add(new THREE.Mesh(new THREE.SphereGeometry(0.14, 8, 6), bark), 0.19, 2.82, 0);

  // --- Wedel (9 Stück, zweifarbig) ---------------------------------------------------------
  const leafShape = new THREE.Shape();
  leafShape.moveTo(0, 0);
  leafShape.bezierCurveTo(0.2, 0.22, 0.24, 0.8, 0.02, 1.32);
  leafShape.bezierCurveTo(-0.22, 0.86, -0.18, 0.24, 0, 0);
  const leafGeo = new THREE.ShapeGeometry(leafShape, 8);
  const crown = new THREE.Vector3(0.19, 2.84, 0);
  const fronds = 9;
  for (let i = 0; i < fronds; i++) {
    const holder = new THREE.Group();
    holder.position.copy(crown);
    holder.rotation.y = (i / fronds) * Math.PI * 2 + (i % 2) * 0.22;
    palm.add(holder);
    const leaf = new THREE.Mesh(leafGeo, i % 2 === 0 ? leafA : leafB);
    leaf.rotation.x = 0.72 + ((i * 37) % 5) * 0.13;   // 0,72 … 1,24 rad Neigung nach außen
    leaf.position.y = 0.05;
    leaf.scale.setScalar(0.92 + (i % 3) * 0.1);
    leaf.castShadow = true;
    leaf.receiveShadow = true;
    holder.add(leaf);
    // Blütenstand an jedem dritten Wedelansatz
    if (i % 3 === 0) {
      const flower = new THREE.Mesh(new THREE.OctahedronGeometry(0.075, 0), bud);
      flower.position.set(0, 0.02, 0.12);
      holder.add(flower);
    }
  }

  return palm;
}
window.TIEFBECKEN_ASSETS.topfpalme = createTiefbeckenPottedPalm;
})();

// ---- anschlagtafel.js (createTiefbeckenNoticeBoard) ----
(function () {
'use strict';
const THREE = window.THREE;
// Art-déco-Anschlagtafel für Level 9 „Tiefbecken“ (Wandmontage): Messingrahmen,
// drei Plakate mit Bäderordnung und Bahnplan. Außenmaß 3,0 × 1,7 × 0,14 m.
// Ursprung: Mitte der Rückwand (z = 0), Vorderseite +Z. Variante a: petrolfarbene
// Kopfzeile („Bahnplan“), Variante b: roséfarbene Kopfzeile („Bäderordnung“).
function createTiefbeckenNoticeBoard(variant = 'a') {
  const isB = variant === 'b';
  const board = new THREE.Group();
  board.name = `Tiefbecken-Anschlagtafel-${isB ? 'b' : 'a'}`;

  const std = (color, roughness, metalness = 0) =>
    new THREE.MeshStandardMaterial({ color, roughness, metalness });
  const frame = std(0x17474c, 0.45);
  const cream = std(0xf3ecdf, 0.86);
  const paper = std(0xfaf4e8, 0.9);
  const accent = std(isB ? 0xc47a76 : 0x1f555b, 0.7);
  const accent2 = std(isB ? 0x1f555b : 0xc47a76, 0.7);
  const brass = std(0xc9a468, 0.36, 0.55);
  const ink = std(0x21393d, 0.8);

  function box(material, w, h, d, x, y, z) {
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), material);
    mesh.position.set(x, y, z);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    board.add(mesh);
    return mesh;
  }

  // Rahmen und Rückwand
  box(frame, 3.0, 1.7, 0.07, 0, 0, 0.035);
  box(cream, 2.84, 1.54, 0.03, 0, 0, 0.08);
  // Messing-Zierleisten
  box(brass, 3.06, 0.06, 0.1, 0, 0.85, 0.05);
  box(brass, 3.06, 0.06, 0.1, 0, -0.85, 0.05);
  box(brass, 0.06, 1.76, 0.1, -1.5, 0, 0.05);
  box(brass, 0.06, 1.76, 0.1, 1.5, 0, 0.05);

  // Kopfzeile
  box(accent, 2.84, 0.3, 0.02, 0, 0.62, 0.105);
  box(cream, 0.9, 0.07, 0.01, -0.8, 0.62, 0.12);
  box(cream, 0.5, 0.05, 0.01, -1.0, 0.62, 0.12);
  // Dekozacke rechts in der Kopfzeile
  for (let i = 0; i < 4; i++) {
    const zacke = box(cream, 0.09, 0.2, 0.01, 0.98 - i * 0.12, 0.62, 0.12);
    zacke.rotation.z = i % 2 === 0 ? 0.6 : -0.6;
  }

  // Drei Plakate
  for (let p = 0; p < 3; p++) {
    const px = -0.95 + p * 0.95;
    box(paper, 0.82, 0.96, 0.025, px, -0.14, 0.105);
    const head = p === 1 ? accent2 : accent;
    box(head, 0.74, 0.11, 0.01, px, 0.29, 0.121);
    // Zeilenblöcke
    for (let l = 0; l < 5; l++) {
      const w = 0.62 - (l % 3) * 0.1;
      box(ink, w, 0.035, 0.008, px - (0.62 - w) / 2, 0.14 - l * 0.105, 0.121);
    }
    // Motiv: Sonne (p 0), Welle (p 1), Bahnen (p 2)
    if (p === 0) {
      const sun = new THREE.Mesh(new THREE.CircleGeometry(0.13, 14), accent2);
      sun.position.set(px, -0.46, 0.122);
      board.add(sun);
      for (let r = 0; r < 6; r++) {
        const ray = box(brass, 0.03, 0.12, 0.008, px + Math.cos(r * 1.047) * 0.21, -0.46 + Math.sin(r * 1.047) * 0.21, 0.122);
        ray.rotation.z = r * 1.047 - Math.PI / 2;
      }
    } else if (p === 1) {
      for (let w = 0; w < 3; w++) {
        const wave = box(ink, 0.2, 0.04, 0.008, px - 0.22 + w * 0.22, -0.5 + (w % 2) * 0.04, 0.122);
        wave.rotation.z = w % 2 === 0 ? 0.35 : -0.35;
      }
    } else {
      for (let l = 0; l < 3; l++) {
        box(ink, 0.62, 0.045, 0.008, px, -0.42 - l * 0.09, 0.122);
        box(accent2, 0.1, 0.045, 0.008, px - 0.27, -0.42 - l * 0.09, 0.126);
      }
    }
    // Messing-Nagel oben
    const nail = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.03, 8), brass);
    nail.rotation.x = Math.PI / 2;
    nail.position.set(px, 0.39, 0.125);
    board.add(nail);
  }

  // Ablageleiste mit Kreide-/Schlüssel-Andeutung
  box(frame, 2.9, 0.07, 0.16, 0, -0.78, 0.12);
  box(brass, 0.22, 0.04, 0.04, 0.9, -0.72, 0.14);
  box(cream, 0.12, 0.07, 0.05, -0.7, -0.72, 0.14);

  return board;
}
window.TIEFBECKEN_ASSETS.anschlagtafel = createTiefbeckenNoticeBoard;
})();

// ---- trinkbrunnen.js (createTiefbeckenDrinkingFountain) ----
(function () {
'use strict';
const THREE = window.THREE;
// Art-déco-Trinkbrunnen für Level 9 „Tiefbecken“: Porzellansäule mit Terrazzofuß,
// Messingbecken, zwei Druckknöpfen und geschwungenem Wasserbogen.
// Außenmaß ≈ 0,72 × 1,62 × 0,56 m. Ursprung: unten mittig (Rückwand bei z = -0,26,
// Vorderseite +Z). Variante a: petrolfarbene Zierkacheln, Variante b: roséfarbene.
function createTiefbeckenDrinkingFountain(variant = 'a') {
  const isB = variant === 'b';
  const fountain = new THREE.Group();
  fountain.name = `Tiefbecken-Trinkbrunnen-${isB ? 'b' : 'a'}`;

  const std = (color, roughness, metalness = 0, flat = false, emissive = 0, emInt = 0) => {
    const m = new THREE.MeshStandardMaterial({ color, roughness, metalness, flatShading: flat });
    if (emissive) { m.emissive = new THREE.Color(emissive); m.emissiveIntensity = emInt; }
    return m;
  };
  const porc = std(0xeeeae1, 0.34, 0.05);
  const petrol = std(0x17474c, 0.42);
  const rose = std(0xc98f8c, 0.74);
  const brass = std(0xc9a468, 0.36, 0.55);
  const water = std(0x63cfc8, 0.12, 0.05, false, 0x63cfc8, 0.45);
  const tile = std(isB ? 0xc47a76 : 0x1f555b, 0.28);
  const tile2 = std(0xf1e8d8, 0.5);

  function add(mesh, x, y, z) {
    mesh.position.set(x, y, z);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    fountain.add(mesh);
    return mesh;
  }

  // Terrazzofuß + Sockel
  add(new THREE.Mesh(new THREE.BoxGeometry(0.64, 0.1, 0.52), rose), 0, 0.05, 0);
  add(new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.06, 0.42), petrol), 0, 0.13, 0);
  // Porzellansäule, leicht nach vorn geneigt
  const column = add(new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.92, 0.3), porc), 0, 0.62, -0.04);
  column.rotation.x = -0.06;
  // Zierkacheln vorn
  for (let r = 0; r < 3; r++) {
    for (let c = 0; c < 2; c++) {
      const m = (r + c) % 2 === 0 ? tile : tile2;
      const t = add(new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.11, 0.02), m), -0.075 + c * 0.15, 0.36 + r * 0.17, 0.115);
      t.rotation.x = -0.06;
    }
  }
  // Messingband
  add(new THREE.Mesh(new THREE.BoxGeometry(0.43, 0.05, 0.33), brass), 0, 1.08, -0.07);

  // Becken (Porzellanschale + Messingrand)
  const bowl = add(new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.2, 0.13, 12), porc), 0, 1.15, 0.08);
  const rim = add(new THREE.Mesh(new THREE.TorusGeometry(0.3, 0.03, 6, 16), brass), 0, 1.215, 0.08);
  rim.rotation.x = Math.PI / 2;
  const w = add(new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.26, 0.02, 12), water), 0, 1.2, 0.08);
  w.castShadow = false;

  // Wasserbogen aus Messingdüse
  add(new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.028, 0.2, 8), brass), 0, 1.3, -0.02).rotation.x = 0.6;
  const arcGeo = new THREE.TorusGeometry(0.11, 0.022, 6, 12, Math.PI * 0.62);
  const arc = add(new THREE.Mesh(arcGeo, water), 0, 1.34, 0.08);
  arc.rotation.y = Math.PI / 2;
  arc.rotation.z = -0.2;
  arc.castShadow = false;
  // Tropfen im Bogen
  add(new THREE.Mesh(new THREE.OctahedronGeometry(0.035, 0), water), 0, 1.24, 0.17).castShadow = false;
  add(new THREE.Mesh(new THREE.OctahedronGeometry(0.024, 0), water), 0.0, 1.27, 0.22).castShadow = false;

  // Rückwand mit zwei Druckknöpfen und Ablauf
  add(new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.5, 0.06), petrol), 0, 1.38, -0.24);
  add(new THREE.Mesh(new THREE.BoxGeometry(0.6, 0.05, 0.09), brass), 0, 1.65, -0.24);
  for (let s = -1; s <= 1; s += 2) {
    const btn = add(new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.05, 10), brass), s * 0.16, 1.42, -0.19);
    btn.rotation.x = Math.PI / 2;
    add(new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.02, 10), isB ? rose : tile), s * 0.16, 1.42, -0.16).rotation.x = Math.PI / 2;
  }
  add(new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 0.5, 8), brass), 0, 0.4, -0.24);

  return fountain;
}
window.TIEFBECKEN_ASSETS.trinkbrunnen = createTiefbeckenDrinkingFountain;
})();

// ---- waeschewagen.js (createTiefbeckenLaundryCart) ----
(function () {
'use strict';
const THREE = window.THREE;
// Wäschewagen für Level 9 „Tiefbecken“: Messinggestell mit vier Rollen,
// gefaltetem Handtuchstapel, gerollten Tüchern und Leinenbeutel.
// Außenmaß 1,15 × 1,22 × 0,62 m. Ursprung: unten mittig. Kollisionsfrei.
// Variante a: petrolfarbenes Tuch, Variante b: roséfarbenes Tuch.
function createTiefbeckenLaundryCart(variant = 'a') {
  const isB = variant === 'b';
  const cart = new THREE.Group();
  cart.name = `Tiefbecken-Waeschewagen-${isB ? 'b' : 'a'}`;

  const std = (color, roughness, metalness = 0, flat = false, side = false) => {
    const m = new THREE.MeshStandardMaterial({ color, roughness, metalness, flatShading: flat });
    if (side) m.side = THREE.DoubleSide;
    return m;
  };
  const brass = std(0xc9a468, 0.36, 0.55);
  const rail = std(0x17474c, 0.42, 0.2);
  const shelf = std(0xf1e8d8, 0.8);
  const cream = std(0xfaf4e8, 0.92);
  const rose = std(0xcf8f8a, 0.9);
  const petrol = std(isB ? 0xcf8f8a : 0x1f555b, 0.9);
  const petrolDark = std(isB ? 0xb57a76 : 0x17474c, 0.9);
  const cream2 = std(0xebe0cc, 0.92);
  const rubber = std(0x23282a, 0.9);

  function add(mesh, x, y, z) {
    mesh.position.set(x, y, z);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    cart.add(mesh);
    return mesh;
  }

  // Gestell: 4 Pfosten + Querstreben
  const hx = 0.5, hz = 0.24, postH = 0.74;
  for (let sx = -1; sx <= 1; sx += 2) {
    for (let sz = -1; sz <= 1; sz += 2) {
      add(new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, postH, 8), rail), sx * hx, 0.16 + postH / 2, sz * hz);
    }
  }
  for (let sz = -1; sz <= 1; sz += 2) {
    add(new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 1.04, 8), rail), 0, 0.9, sz * hz).rotation.z = Math.PI / 2;
    add(new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 1.04, 8), rail), 0, 0.32, sz * hz).rotation.z = Math.PI / 2;
  }
  for (let sx = -1; sx <= 1; sx += 2) {
    add(new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.52, 8), rail), sx * hx, 0.9, 0).rotation.x = Math.PI / 2;
    add(new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.52, 8), rail), sx * hx, 0.32, 0).rotation.x = Math.PI / 2;
  }
  // Schubgriff (Messing)
  const handle = add(new THREE.Mesh(new THREE.TorusGeometry(0.1, 0.02, 6, 12, Math.PI), brass), 0, 0.92, 0.26);
  handle.rotation.y = Math.PI / 2;
  // Rollen
  for (let sx = -1; sx <= 1; sx += 2) {
    for (let sz = -1; sz <= 1; sz += 2) {
      const wheel = add(new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.075, 0.05, 10), rubber), sx * (hx - 0.04), 0.09, sz * hz);
      wheel.rotation.z = Math.PI / 2;
      const hub = add(new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.06, 8), brass), sx * (hx - 0.04), 0.09, sz * hz);
      hub.rotation.z = Math.PI / 2;
    }
  }

  // Untere Ablage + Wäschestapel
  add(new THREE.Mesh(new THREE.BoxGeometry(1.04, 0.035, 0.52), shelf), 0, 0.33, 0);
  // Obere Ablage (Wannenboden)
  add(new THREE.Mesh(new THREE.BoxGeometry(1.04, 0.035, 0.52), shelf), 0, 0.9, 0);

  // Handtuchstapel oben (5 Stück, wechselnde Farben)
  const palette = [cream, rose, cream2, petrol, cream];
  for (let i = 0; i < 5; i++) {
    const w = 0.42 - (i % 2) * 0.05;
    const t = add(new THREE.Mesh(new THREE.BoxGeometry(w, 0.065, 0.34 - (i % 3) * 0.02), palette[i]), -0.25 + (i % 2) * 0.025, 0.95 + i * 0.068, 0.02);
    t.rotation.y = (i % 2 === 0 ? 1 : -1) * 0.05;
    // Saumstreifen
    add(new THREE.Mesh(new THREE.BoxGeometry(w + 0.004, 0.02, 0.345), i % 2 === 0 ? petrolDark : rose), t.position.x, t.position.y + 0.012, 0.02).rotation.y = t.rotation.y;
  }
  // Gerollte Tücher oben rechts
  const rolls = [
    [0.28, 1.0, 0.08, 0.12, petrol],
    [0.42, 1.0, 0.06, 0.1, cream2],
    [0.31, 1.115, 0.0, 0.085, rose],
  ];
  for (const [x, y, z, r, mat] of rolls) {
    const roll = add(new THREE.Mesh(new THREE.CylinderGeometry(r, r, 0.36, 10), mat), x, y, z);
    roll.rotation.x = Math.PI / 2;
    roll.rotation.z = 0.3;
  }

  // Untere Ablage: Leinenbeutel + weiterer Stapel
  const bag = add(new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.24, 0.44, 10), cream2), -0.24, 0.57, 0);
  bag.scale.set(1.0, 1, 0.86);
  add(new THREE.Mesh(new THREE.TorusGeometry(0.17, 0.02, 6, 12), petrol), -0.24, 0.79, 0).rotation.x = Math.PI / 2;
  const bag2 = add(new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.19, 0.38, 10), isB ? cream : petrolDark), 0.26, 0.54, 0.02);
  bag2.scale.set(1.0, 1, 0.86);
  add(new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.1, 0.3), cream), 0.26, 0.79, 0.02);

  // Handtuch über der Querstange vorn
  const drape = add(new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.3, 0.02), cream), -0.05, 0.79, hz + 0.03);
  drape.rotation.x = 0.04;
  add(new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.04, 0.024), rose), -0.05, 0.66, hz + 0.034);

  return cart;
}
window.TIEFBECKEN_ASSETS.waeschewagen = createTiefbeckenLaundryCart;
})();

// ---- schwimmring.js (createTiefbeckenLifebuoy) ----
(function () {
'use strict';
const THREE = window.THREE;
// Rettungsring auf Messingwandhalter für Level 9 „Tiefbecken“ (Wandmontage):
// Porzellanring mit vier Petrol- bzw. Rosésegmenten, Leine und Haltehaken.
// Außenmaß ≈ 0,78 × 0,82 × 0,2 m. Ursprung: Mitte der Rückwand (z = 0),
// Ringmitte bei y = 0, Vorderseite +Z. Variante a: petrolfarbene Segmente,
// Variante b: roséfarbene Segmente.
function createTiefbeckenLifebuoy(variant = 'a') {
  const isB = variant === 'b';
  const buoy = new THREE.Group();
  buoy.name = `Tiefbecken-Rettungsring-${isB ? 'b' : 'a'}`;

  const std = (color, roughness, metalness = 0) =>
    new THREE.MeshStandardMaterial({ color, roughness, metalness });
  const porcelain = std(0xf1ece2, 0.5);
  const accent = std(isB ? 0xc47a76 : 0x1f555b, 0.6);
  const brass = std(0xc9a468, 0.36, 0.55);
  const rope = std(0xd9c9a8, 0.95);
  const wall = std(0x17474c, 0.45);

  function add(mesh) {
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    buoy.add(mesh);
    return mesh;
  }

  // Wandplatte + Haken
  const plate = add(new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.62, 0.04), wall));
  plate.position.set(0, 0.02, 0.02);
  const plateTrim = add(new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.05, 0.055), brass));
  plateTrim.position.set(0, 0.33, 0.03);
  const plateTrim2 = add(new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.05, 0.055), brass));
  plateTrim2.position.set(0, -0.29, 0.03);
  const hook = add(new THREE.Mesh(new THREE.TorusGeometry(0.05, 0.016, 6, 10, Math.PI * 1.3), brass));
  hook.position.set(0, 0.26, 0.08);
  hook.rotation.y = Math.PI / 2;

  // Ring (Torus in der XY-Ebene, liegt vor der Wand)
  const R = 0.31, r = 0.085;
  const ring = add(new THREE.Mesh(new THREE.TorusGeometry(R, r, 12, 32), porcelain));
  ring.position.set(0, -0.03, 0.15);

  // Vier Farbsegmente
  for (let i = 0; i < 4; i++) {
    const seg = new THREE.Mesh(new THREE.TorusGeometry(R, r + 0.004, 10, 8, Math.PI / 3.2), accent);
    seg.rotation.z = i * Math.PI / 2 + Math.PI / 4 - Math.PI / 6.4;
    seg.position.set(0, -0.03, 0.15);
    seg.castShadow = true;
    buoy.add(seg);
  }

  // Leine außen um den Ring (4 Abschnitte mit leichter Wölbung)
  const ropeR = R + r + 0.02;
  for (let i = 0; i < 4; i++) {
    const a0 = i * Math.PI / 2 + Math.PI / 4 - 0.28;
    const line = new THREE.Mesh(new THREE.TorusGeometry(ropeR, 0.014, 5, 6, 0.56), rope);
    line.rotation.z = a0;
    line.position.set(0, -0.03, 0.15);
    buoy.add(line);
  }
  // Knoten
  for (let i = 0; i < 4; i++) {
    const a = i * Math.PI / 2 + Math.PI / 4;
    const knot = add(new THREE.Mesh(new THREE.SphereGeometry(0.03, 6, 5), rope));
    knot.position.set(Math.cos(a) * ropeR, -0.03 + Math.sin(a) * ropeR, 0.15);
  }

  // Namensschild-Plakette
  const tag = add(new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.08, 0.02), brass));
  tag.position.set(0, 0.36, 0.055);
  const tagIn = add(new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.03, 0.022), wall));
  tagIn.position.set(0, 0.36, 0.058);

  return buoy;
}
window.TIEFBECKEN_ASSETS.schwimmring = createTiefbeckenLifebuoy;
})();

// ---- wandrelief.js (createTiefbeckenWallRelief) ----
(function () {
'use strict';
const THREE = window.THREE;
// Art-déco-Wandrelief für Level 9 „Tiefbecken“ (hohe Hallenwände): flaches
// Terrazzo-Medaillon mit Sonnenstrahlen und Wellenbogen, Messingrahmen.
// Außenmaß 4,4 × 2,6 × 0,22 m. Ursprung: Mitte der Rückwand (z = 0),
// Vorderseite +Z. Variante a: petrolfarbenes Feld, Variante b: roséfarbenes Feld.
function createTiefbeckenWallRelief(variant = 'a') {
  const isB = variant === 'b';
  const relief = new THREE.Group();
  relief.name = `Tiefbecken-Wandrelief-${isB ? 'b' : 'a'}`;

  const std = (color, roughness, metalness = 0, flat = false) => {
    const m = new THREE.MeshStandardMaterial({ color, roughness, metalness, flatShading: flat });
    return m;
  };
  const field = std(isB ? 0xc98f8c : 0x17474c, 0.62);
  const field2 = std(isB ? 0x1f555b : 0xc98f8c, 0.62);
  const porcelain = std(0xf1ece2, 0.45);
  const brass = std(0xc9a468, 0.36, 0.55);
  const cream = std(0xf5eddd, 0.8);

  function add(mesh, x, y, z) {
    mesh.position.set(x, y, z);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    relief.add(mesh);
    return mesh;
  }

  // Rückplatte + Rahmen
  add(new THREE.Mesh(new THREE.BoxGeometry(4.2, 2.4, 0.06), porcelain), 0, 0, 0.03);
  add(new THREE.Mesh(new THREE.BoxGeometry(4.4, 0.14, 0.14), brass), 0, 1.23, 0.07);
  add(new THREE.Mesh(new THREE.BoxGeometry(4.4, 0.14, 0.14), brass), 0, -1.23, 0.07);
  add(new THREE.Mesh(new THREE.BoxGeometry(0.14, 2.6, 0.14), brass), -2.13, 0, 0.07);
  add(new THREE.Mesh(new THREE.BoxGeometry(0.14, 2.6, 0.14), brass), 2.13, 0, 0.07);

  // Innenfeld (abgerundete Stufen)
  add(new THREE.Mesh(new THREE.BoxGeometry(3.7, 1.9, 0.05), field), 0, 0, 0.08);
  add(new THREE.Mesh(new THREE.BoxGeometry(3.3, 1.5, 0.04), field2), 0, 0, 0.12);

  // Sonnenmedaillon in der Mitte
  const disc = add(new THREE.Mesh(new THREE.CylinderGeometry(0.46, 0.46, 0.06, 24), porcelain), 0, 0.02, 0.16);
  disc.rotation.x = Math.PI / 2;
  const discIn = add(new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.28, 0.07, 24), brass), 0, 0.02, 0.17);
  discIn.rotation.x = Math.PI / 2;
  const hub = add(new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.13, 0.08, 16), field), 0, 0.02, 0.18);
  hub.rotation.x = Math.PI / 2;
  // 16 Strahlen im Wechsel
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * Math.PI * 2;
    const len = i % 2 === 0 ? 0.42 : 0.28;
    const ray = new THREE.Mesh(new THREE.BoxGeometry(len, i % 2 === 0 ? 0.07 : 0.05, 0.045), i % 2 === 0 ? brass : cream);
    ray.position.set(Math.cos(a) * (0.52 + len / 2), 0.02 + Math.sin(a) * (0.52 + len / 2), 0.155);
    ray.rotation.z = a;
    ray.castShadow = true;
    relief.add(ray);
  }

  // Wellenbögen links und rechts
  for (let s = -1; s <= 1; s += 2) {
    for (let w = 0; w < 3; w++) {
      const arc = new THREE.Mesh(
        new THREE.TorusGeometry(0.5 - w * 0.16, 0.045, 6, 14, Math.PI),
        w % 2 === 0 ? porcelain : brass
      );
      arc.position.set(s * 1.25, -0.58, 0.155);
      arc.rotation.z = w % 2 === 0 ? 0 : 0;
      arc.castShadow = true;
      relief.add(arc);
    }
    // Stufenzierlinien
    for (let k = 0; k < 3; k++) {
      add(new THREE.Mesh(new THREE.BoxGeometry(0.9 - k * 0.2, 0.05, 0.03), k % 2 === 0 ? cream : brass), s * 1.25, 0.58 + k * 0.09, 0.155);
    }
  }

  // Eckrosetten
  for (let sx = -1; sx <= 1; sx += 2) {
    for (let sy = -1; sy <= 1; sy += 2) {
      const rosette = add(new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.05, 8), brass), sx * 1.78, sy * 0.8, 0.13);
      rosette.rotation.x = Math.PI / 2;
    }
  }

  return relief;
}
window.TIEFBECKEN_ASSETS.wandrelief = createTiefbeckenWallRelief;
})();

// ---- mosaikstern.js (createTiefbeckenMosaicStar) ----
(function () {
'use strict';
const THREE = window.THREE;
// Terrazzo-Mosaikstern für Level 9 „Tiefbecken“: flache, achteckige Bodenintarsie
// als EIN Mesh mit Vertexfarben, gedacht für InstancedMesh-Streuung mit setColorAt.
// Maße 0,9 × 0,9 m, Dicke 0,022 m, Ursprung: unten mittig. Liegt flach auf dem Boden.
function createTiefbeckenMosaicStar(variant = 'a') {
  const isB = variant === 'b';
  const positions = [];
  const normals = [];
  const colors = [];
  const indices = [];

  const cWhite = new THREE.Color(0xf5efe2);
  const cAccent = new THREE.Color(isB ? 0xc47a76 : 0x1f555b); // wird von setColorAt variiert
  const cRose = new THREE.Color(0xcf8f8a);
  const cDeep = new THREE.Color(0x17474c);
  const cBrass = new THREE.Color(0xc9a468);

  function pushTri(a, b, c, color) {
    const base = positions.length / 3;
    const n = new THREE.Vector3().subVectors(b, a).cross(new THREE.Vector3().subVectors(c, a)).normalize();
    if (n.y < 0) n.negate();
    for (const v of [a, b, c]) {
      positions.push(v.x, v.y, v.z);
      normals.push(n.x, n.y, n.z);
      colors.push(color.r, color.g, color.b);
    }
    indices.push(base, base + 1, base + 2);
  }

  // Flaches achteckiges Feld aus 8 Dreieckssektoren (Mitte → Ring → Spitze)
  const top = 0.022, bottom = 0.0;
  const R = 0.45, rIn = 0.25, rTip = 0.34;
  const sides = 8;
  const ringColor = (i) => (i % 2 === 0 ? cAccent : cWhite);

  for (let i = 0; i < sides; i++) {
    const a0 = (i / sides) * Math.PI * 2;
    const a1 = ((i + 1) / sides) * Math.PI * 2;
    const am = (a0 + a1) / 2;
    const y = top;
    const p0 = new THREE.Vector3(Math.cos(a0) * rIn, y, Math.sin(a0) * rIn);
    const p1 = new THREE.Vector3(Math.cos(a1) * rIn, y, Math.sin(a1) * rIn);
    const t0 = new THREE.Vector3(Math.cos(a0) * R * 0.86, y, Math.sin(a0) * R * 0.86);
    const t1 = new THREE.Vector3(Math.cos(a1) * R * 0.86, y, Math.sin(a1) * R * 0.86);
    const tip = new THREE.Vector3(Math.cos(am) * R, y, Math.sin(am) * R);
    const midO = new THREE.Vector3(Math.cos(a0) * rTip, y, Math.sin(a0) * rTip);
    const midI = new THREE.Vector3(Math.cos(a1) * rTip, y, Math.sin(a1) * rTip);
    // innerer Ring (Akzent/Weiß im Wechsel)
    pushTri(new THREE.Vector3(0, y, 0), p0, p1, ringColor(i));
    // mittlerer Ring (weiß/rosé)
    pushTri(p0, midO, midI, i % 2 === 0 ? cWhite : cRose);
    pushTri(p0, midI, p1, i % 2 === 0 ? cWhite : cRose);
    // Strahl zur Spitze (Akzent)
    pushTri(midO, tip, midI, i % 2 === 0 ? cAccent : cWhite);
    // Außenflügel (gold/weiß)
    pushTri(p0, t0, midO, i % 2 === 0 ? cBrass : cWhite);
    pushTri(p1, midI, t1, i % 2 === 0 ? cBrass : cWhite);
  }
  // Zentrum
  {
    const y = top;
    const seg = 8;
    for (let i = 0; i < seg; i++) {
      const a0 = (i / seg) * Math.PI * 2, a1 = ((i + 1) / seg) * Math.PI * 2;
      pushTri(
        new THREE.Vector3(0, y, 0),
        new THREE.Vector3(Math.cos(a0) * rIn, y, Math.sin(a0) * rIn),
        new THREE.Vector3(Math.cos(a1) * rIn, y, Math.sin(a1) * rIn),
        i % 2 === 0 ? cDeep : cBrass
      );
    }
  }
  // Seitenwände (Rand, dunkel) damit die Platte nicht schwebt
  for (let i = 0; i < sides; i++) {
    const a0 = (i / sides) * Math.PI * 2;
    const a1 = ((i + 1) / sides) * Math.PI * 2;
    const am = (a0 + a1) / 2;
    const b0 = new THREE.Vector3(Math.cos(a0) * R * 0.86, bottom, Math.sin(a0) * R * 0.86);
    const b1 = new THREE.Vector3(Math.cos(a1) * R * 0.86, bottom, Math.sin(a1) * R * 0.86);
    const bTip = new THREE.Vector3(Math.cos(am) * R, bottom, Math.sin(am) * R);
    const t0 = new THREE.Vector3(Math.cos(a0) * R * 0.86, top, Math.sin(a0) * R * 0.86);
    const t1 = new THREE.Vector3(Math.cos(a1) * R * 0.86, top, Math.sin(a1) * R * 0.86);
    const tipT = new THREE.Vector3(Math.cos(am) * R, top, Math.sin(am) * R);
    pushTri(t0, b0, bTip, cDeep);
    pushTri(t0, bTip, tipT, cDeep);
    pushTri(tipT, bTip, b1, cDeep);
    pushTri(tipT, b1, t1, cDeep);
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3));
  geo.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  geo.setIndex(indices);

  const mat = new THREE.MeshStandardMaterial({
    vertexColors: true,
    roughness: 0.55,
    metalness: 0.05,
    side: THREE.DoubleSide,
  });
  mat.name = 'Tiefbecken_Mosaikstern';

  const mesh = new THREE.Mesh(geo, mat);
  mesh.name = 'Tiefbecken_Mosaikstern';
  mesh.castShadow = false;
  mesh.receiveShadow = true;
  return mesh;
}
window.TIEFBECKEN_ASSETS.mosaikstern = createTiefbeckenMosaicStar;
})();

window.TIEFBECKEN_READY = true;
try { window.dispatchEvent(new Event('tiefbecken-assets-ready')); } catch (_) {}
})(window);
