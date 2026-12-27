// AUTO-GENERIERT von Umgebung/assets/build-assets.mjs – nicht von Hand ändern.
// Klassisches Skript (kein ES-Modul): läuft unter http:// und file:///.
// Quelle: Models/js/scherbenhof/*.js (dort bleibt die Modul-Fassung bestehen).
(function (window) {
'use strict';
if (!window.THREE) { console.error('[Assets] THREE fehlt – three.min.js muss vorher geladen sein.'); return; }
window.SCHERBENHOF_ASSETS = {};
// ---- hofkachel.js (createScherbenhofFloorTile) ----
(function () {
'use strict';
const THREE = window.THREE;
// Hofkachel: 4 × 0,20 × 4 m (Breite × Höhe × Tiefe).
// Nahtloser Unterbau für Hof, Umgänge und Spawn-Flächen.
function createScherbenhofFloorTile(variant = 'a') {
  const hasInlays = variant === 'b';
  const segments = hasInlays ? 16 : 1;
  const geometry = new THREE.BoxGeometry(4, 0.20, 4, segments, 1, segments);

  // Ursprung mittig an der Unterseite; Lauffläche bei y = 0,20 m.
  geometry.translate(0, 0.10, 0);

  // QA-Fix Scherbenhof „Wert-Kollaps“: Boden eine Wert-Stufe dunkler und
  // gesättigter (vorher 0xe4ddca ≈ Wand 0xeee6d6 ≈ Himmel), damit die
  // Deckungs-Silhouetten vor dem hellen Grund stehen (Guide 1.2/1.6).
  const limestone = new THREE.MeshStandardMaterial({
    color: 0xc7b295,
    roughness: 0.92,
  });

  let material = limestone;

  if (hasInlays) {
    const terracotta = new THREE.MeshStandardMaterial({
      color: 0x9d6b52,
      roughness: 0.95,
    });
    material = [limestone, terracotta];

    // Nur die Materialzuordnung auf der Oberseite ändert sich:
    // Die Einlagen liegen bündig und berühren keine Kachelkante.
    const groups = geometry.groups.slice();
    geometry.clearGroups();

    for (const group of groups) {
      if (group.materialIndex !== 2) {
        geometry.addGroup(group.start, group.count, 0);
        continue;
      }

      for (let row = 0; row < segments; row++) {
        for (let col = 0; col < segments; col++) {
          const inlay =
            (row === 4 && col >= 3 && col <= 5) ||
            (row === 11 && col >= 10 && col <= 12) ||
            (row === 10 && col === 12);
          const start = group.start + (row * segments + col) * 6;
          const index = inlay ? 1 : 0;
          const previous = geometry.groups[geometry.groups.length - 1];

          if (previous?.materialIndex === index &&
              previous.start + previous.count === start) {
            previous.count += 6;
          } else {
            geometry.addGroup(start, 6, index);
          }
        }
      }
    }
  }

  const tile = new THREE.Mesh(geometry, material);
  tile.name = 'Hofkachel';
  tile.receiveShadow = true;
  return tile;
}
window.SCHERBENHOF_ASSETS.hofkachel = createScherbenhofFloorTile;
})();

// ---- hofmauer.js (createScherbenhofCourtyardWall) ----
(function () {
'use strict';
const THREE = window.THREE;
function createScherbenhofCourtyardWall(variant = 'a') {
  const width = 4;
  const height = 6;
  const depth = 0.60;
  const hasFrieze = variant === 'b';
  const geometry = new THREE.BoxGeometry(
    width, height, depth, 1, hasFrieze ? 30 : 1, 1,
  );

  // Der Ursprung liegt mittig an der Unterkante; die Wand reicht von y = 0 bis 6.
  geometry.translate(0, height / 2, 0);

  const plaster = new THREE.MeshStandardMaterial({
    color: 0xeee6d6,
    roughness: 0.94,
  });

  let material = plaster;
  if (hasFrieze) {
    const glaze = new THREE.MeshStandardMaterial({
      color: 0x789687,
      roughness: 0.23,
    });

    // Ein bündiger, 20 cm hoher Fries bei y = 4,60–4,80 m.
    // Pro senkrechter Fläche hat jede Reihe ein Quad mit sechs Indizes.
    const faces = geometry.groups.slice();
    geometry.clearGroups();

    for (const { start, count, materialIndex } of faces) {
      if (materialIndex === 2 || materialIndex === 3) {
        geometry.addGroup(start, count, 0);
        continue;
      }

      const row = 6;
      const indicesPerRow = 6;
      const before = row * indicesPerRow;
      geometry.addGroup(start, before, 0);
      geometry.addGroup(start + before, indicesPerRow, 1);
      geometry.addGroup(
        start + before + indicesPerRow,
        count - before - indicesPerRow,
        0,
      );
    }

    material = [plaster, glaze];
  }

  const wall = new THREE.Mesh(geometry, material);
  wall.name = 'Scherbenhof-Hofmauer';
  wall.castShadow = true;
  wall.receiveShadow = true;
  return wall;
}
window.SCHERBENHOF_ASSETS.hofmauer = createScherbenhofCourtyardWall;
})();

// ---- spielfliese.js (createScherbenhofClaimTile) ----
(function () {
'use strict';
const THREE = window.THREE;
const RADIUS = 1.5;
const THICKNESS = 0.02;
const SEGMENTS = 128;

const COLORS = {
  neutral: 0x50594f,
  west: 0x253cc7,
  east: 0xe05249,
  progress: 0xb77b2f,
};

function ceramic(color, offset = 0) {
  return new THREE.MeshStandardMaterial({
    color,
    roughness: 0.78,
    polygonOffset: offset !== 0,
    polygonOffsetFactor: offset,
    polygonOffsetUnits: offset,
  });
}

function ring(inner, outer, start = 0) {
  return new THREE.RingGeometry(
    inner, outer, SEGMENTS, 1, start,
  ).rotateX(-Math.PI / 2);
}

/**
 * Spielfliese Ø 3 m, 2 cm stark. Die Oberseite liegt lokal bei y = 0.
 * Für den bündigen Einbau auf y = 0.20 setzen und den Hofboden dort aussparen.
 *
 * tile.userData.setState({ owner, progress, claimingTeam }) setzt die Anzeige:
 * owner: 'neutral' | 'west' | 'east', progress: 0–1,
 * claimingTeam: 'west' | 'east' | null.
 * Besitz, Interaktion und Wertung verwaltet die Moduslogik.
 */
function createScherbenhofClaimTile(variant = 'a') {
  const tile = new THREE.Group();
  tile.name = 'Scherbenhof – Spielfliese';
  tile.userData.interactionRadius = RADIUS;

  function add(geometry, material) {
    const mesh = new THREE.Mesh(geometry, material);
    mesh.receiveShadow = true;
    tile.add(mesh);
    return mesh;
  }

  const body = add(
    new THREE.CylinderGeometry(RADIUS, RADIUS, THICKNESS, SEGMENTS),
    ceramic(0xeee5d2),
  );
  body.position.y = -THICKNESS / 2;

  add(ring(1.31, RADIUS), ceramic(0x879478, -1));

  if (variant === 'b') {
    const count = 144;
    const specks = new THREE.InstancedMesh(
      new THREE.CircleGeometry(1, 6).rotateX(-Math.PI / 2),
      ceramic(0xffffff, -2),
      count,
    );
    const stamp = new THREE.Object3D();
    const pigments = [0xc5cbae, 0x606f58, 0xbe8565].map(
      (color) => new THREE.Color(color),
    );

    let seed = 311;
    const random = () => {
      seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
      return seed / 4294967296;
    };

    for (let i = 0; i < count; i++) {
      const angle = (i + random()) / count * Math.PI * 2;
      const radius = 1.34 + random() * 0.13;
      const size = 0.006 + random() * 0.014;
      stamp.position.set(Math.cos(angle) * radius, 0, Math.sin(angle) * radius);
      stamp.rotation.y = random() * Math.PI;
      stamp.scale.set(size, 1, size * (0.55 + random() * 0.45));
      stamp.updateMatrix();
      specks.setMatrixAt(i, stamp.matrix);
      specks.setColorAt(i, pigments[Math.floor(random() * pigments.length)]);
    }

    specks.instanceMatrix.needsUpdate = true;
    specks.instanceColor.needsUpdate = true;
    specks.receiveShadow = true;
    tile.add(specks);
  }

  const signs = {
    neutral: add(ring(0.34, 0.44), ceramic(COLORS.neutral, -1)),
    west: add(
      new THREE.CircleGeometry(0.59, 3, Math.PI / 2).rotateX(-Math.PI / 2),
      ceramic(COLORS.west, -1),
    ),
    east: add(
      new THREE.CircleGeometry(0.55, 4, Math.PI / 4).rotateX(-Math.PI / 2),
      ceramic(COLORS.east, -1),
    ),
  };

  add(ring(1.09, 1.19), ceramic(0xd5ccb8, -1));
  const progressMaterial = ceramic(COLORS.progress, -2);
  const progressArc = add(ring(1.09, 1.19, Math.PI / 2), progressMaterial);
  progressArc.scale.x = -1; // Ab Norden im Uhrzeigersinn.

  tile.userData.setState = ({
    owner = 'neutral',
    progress = 0,
    claimingTeam = null,
  } = {}) => {
    const currentOwner = owner === 'west' || owner === 'east' ? owner : 'neutral';
    for (const [key, sign] of Object.entries(signs)) {
      sign.visible = key === currentOwner;
    }

    const fraction = Number.isFinite(progress)
      ? THREE.MathUtils.clamp(progress, 0, 1)
      : 0;
    const filledSegments = Math.floor(fraction * SEGMENTS);
    progressArc.geometry.setDrawRange(0, filledSegments * 6);
    progressArc.visible = filledSegments > 0;
    progressMaterial.color.setHex(
      claimingTeam === 'west' || claimingTeam === 'east'
        ? COLORS[claimingTeam]
        : COLORS.progress,
    );
  };

  tile.userData.setState();
  return tile;
}
window.SCHERBENHOF_ASSETS.spielfliese = createScherbenhofClaimTile;
})();

// ---- rastertafel.js (createScherbenhofGridDisplay) ----
(function () {
'use strict';
const THREE = window.THREE;
function createScherbenhofGridDisplay(variant = 'a') {
  const width = 3.6;
  const height = 1.2;
  const depth = 0.20;
  const rim = 0.10;
  const innerWidth = width - 2 * rim;
  const innerHeight = height - 2 * rim;
  const backingDepth = 0.16;

  const board = new THREE.Group();
  board.name = 'Scherbenhof-Rastertafel';
  board.position.y = 4.80; // Der lokale Ursprung liegt mittig an der Unterkante.

  const frameMaterial = new THREE.MeshStandardMaterial({
    color: variant === 'b' ? 0x3e4942 : 0xeee3cb,
    roughness: 0.32,
  });
  const groutMaterial = new THREE.MeshStandardMaterial({
    color: 0x59574e,
    roughness: 0.90,
  });
  const tileMaterial = new THREE.MeshStandardMaterial({
    color: 0xf3e9d5,
    roughness: 0.38,
  });

  const horizontalRim = new THREE.BoxGeometry(width, rim, depth);
  const verticalRim = new THREE.BoxGeometry(rim, innerHeight, depth);

  function addMesh(parent, geometry, material, x, y, z) {
    const mesh = new THREE.Mesh(geometry, material);
    mesh.position.set(x, y, z);
    parent.add(mesh);
    return mesh;
  }

  addMesh(board, horizontalRim, frameMaterial, 0, rim / 2, 0);
  addMesh(board, horizontalRim, frameMaterial, 0, height - rim / 2, 0);
  for (const side of [-1, 1]) {
    addMesh(board, verticalRim, frameMaterial, side * (width - rim) / 2, height / 2, 0);
  }
  addMesh(
    board,
    new THREE.BoxGeometry(innerWidth, innerHeight, backingDepth),
    groutMaterial,
    0, height / 2, 0,
  );

  const triangle = new THREE.Shape();
  triangle.moveTo(0, 0.116);
  triangle.lineTo(-0.109, -0.073);
  triangle.lineTo(0.109, -0.073);
  triangle.closePath();

  const owners = ['neutral', 'west', 'east'];
  const symbols = [
    {
      geometry: new THREE.RingGeometry(0.073, 0.100, 40),
      material: new THREE.MeshBasicMaterial({ color: 0x626e62 }),
    },
    {
      geometry: new THREE.ShapeGeometry(triangle),
      material: new THREE.MeshBasicMaterial({ color: 0x2542c5 }),
    },
    {
      geometry: new THREE.PlaneGeometry(0.174, 0.174),
      material: new THREE.MeshBasicMaterial({ color: 0xd94a42 }),
    },
  ];

  const cellDepth = 0.010;
  const cellGeometry = new THREE.BoxGeometry(1.04, 0.28, cellDepth);
  const faces = [];

  for (const side of [1, -1]) {
    const face = new THREE.Group();
    face.position.set(0, height / 2, side * backingDepth / 2);
    if (side === -1) face.rotation.y = Math.PI;
    board.add(face);

    // Auf beiden Seiten wie im HUD: Norden oben, Westen links.
    const cells = [];
    for (let row = 0; row < 3; row++) {
      for (let col = 0; col < 3; col++) {
        const x = (col - 1) * 1.10;
        const y = (1 - row) * 0.32;
        addMesh(face, cellGeometry, tileMaterial, x, y, cellDepth / 2);
        cells.push(symbols.map(({ geometry, material }, index) => {
          const mark = addMesh(face, geometry, material, x, y, cellDepth + 0.001);
          mark.visible = index === 0;
          return mark;
        }));
      }
    }
    faces.push(cells);
  }

  // Neun Besitzstände in Zeilenfolge: Nord → Süd, je Zeile West → Ost.
  // Die Moduslogik übergibt 'neutral', 'west' oder 'east' pro Feld.
  board.userData.setOwners = (values) => {
    if (!Array.isArray(values) || values.length !== 9) {
      throw new TypeError('Die Rastertafel erwartet genau neun Besitzstände.');
    }

    const indices = [];
    for (let i = 0; i < 9; i++) {
      const index = owners.indexOf(values[i]);
      if (index === -1) throw new TypeError(`Ungültiger Besitzstand an Index ${i}.`);
      indices.push(index);
    }

    for (const cells of faces) {
      for (let i = 0; i < cells.length; i++) {
        for (let j = 0; j < cells[i].length; j++) {
          cells[i][j].visible = j === indices[i];
        }
      }
    }
  };

  return board;
}
window.SCHERBENHOF_ASSETS.rastertafel = createScherbenhofGridDisplay;
})();

// ---- spawnblende.js (createScherbenhofSpawnScreen) ----
(function () {
'use strict';
const THREE = window.THREE;
function createScherbenhofSpawnScreen(variant = 'a') {
  const isEast = variant === 'b';
  const width = 8;
  const height = 2.8;
  const depth = 0.60;

  // Ursprung: Mitte der Unterkante. Im Level bei x = ±22, y = 0.20, z = 0 platzieren.
  const root = new THREE.Group();
  root.name = 'ScherbenhofSpawnScreen';

  // Die geschlossene Blende verläuft von z = −4 bis +4.
  // Die beiden Ausgänge liegen jenseits der Enden, nicht in der Wand.
  const screen = new THREE.Group();
  screen.rotation.y = Math.PI / 2;
  root.add(screen);

  const wall = new THREE.Mesh(
    new THREE.BoxGeometry(width, height, depth),
    new THREE.MeshStandardMaterial({ color: 0xeee6d4, roughness: 0.94 }),
  );
  wall.name = 'SpawnScreenWall';
  wall.position.y = height / 2;
  wall.castShadow = true;
  wall.receiveShadow = true;
  screen.add(wall);

  // Bündige Keramikauflagen verändern die Außenmaße der Blende nicht.
  function ceramic(color, roughness) {
    return new THREE.MeshStandardMaterial({
      color,
      roughness,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -1,
    });
  }

  const plinthGeometry = new THREE.PlaneGeometry(7.84, 0.30);
  const trimGeometry = new THREE.PlaneGeometry(7.84, 0.09);
  const plinthMaterial = ceramic(0xaf6348, 0.88);
  const trimMaterial = ceramic(0xb78a47, 0.66);
  const emblemMaterial = ceramic(isEast ? 0xef6256 : 0x2446bd, 0.43);

  const emblem = new THREE.Shape();
  if (isEast) {
    emblem.moveTo(-0.40, -0.40);
    emblem.lineTo(0.40, -0.40);
    emblem.lineTo(0.40, 0.40);
    emblem.lineTo(-0.40, 0.40);
  } else {
    emblem.moveTo(-0.56, -0.32);
    emblem.lineTo(0.56, -0.32);
    emblem.lineTo(0, 0.65);
  }
  emblem.closePath();
  const emblemGeometry = new THREE.ShapeGeometry(emblem);

  for (const side of [-1, 1]) {
    const face = new THREE.Group();
    face.position.z = side * depth / 2;
    if (side < 0) face.rotation.y = Math.PI;

    const plinth = new THREE.Mesh(plinthGeometry, plinthMaterial);
    plinth.position.y = 0.19;

    const trim = new THREE.Mesh(trimGeometry, trimMaterial);
    trim.position.y = 2.65;

    const badge = new THREE.Mesh(emblemGeometry, emblemMaterial);
    badge.position.y = 1.53;

    face.add(plinth, trim, badge);
    screen.add(face);
  }

  return root;
}
window.SCHERBENHOF_ASSETS.spawnblende = createScherbenhofSpawnScreen;
})();

// ---- mosaikwand.js (createScherbenhofMosaicScreen) ----
(function () {
'use strict';
const THREE = window.THREE;
const WIDTH = 800;
const HEIGHT = 360;
const STONE = 0xded7c7;
const GROUT = 0xbab09d;
const PALETTE = [0xeee8d8, 0x87977b, 0xc39a4e, 0xaf6b50];

function createMosaicTexture(horizontal) {
  const pixels = new Uint8Array(WIDTH * HEIGHT * 4);
  const left = 18;
  const right = WIDTH - 18;
  const bottom = 30;
  const top = HEIGHT - 24;
  let seed = horizontal ? 11062 : 11061;

  function random() {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  }

  function paintSpan(y, from, to, color, shade = 1) {
    const r = Math.min(255, Math.round(((color >> 16) & 255) * shade));
    const g = Math.min(255, Math.round(((color >> 8) & 255) * shade));
    const b = Math.min(255, Math.round((color & 255) * shade));

    for (let x = from, i = (y * WIDTH + from) * 4; x < to; x++, i += 4) {
      pixels[i] = r;
      pixels[i + 1] = g;
      pixels[i + 2] = b;
      pixels[i + 3] = 255;
    }
  }

  function paintShard(x0, y0, x1, y1, color) {
    const gap = 2;
    const w = x1 - x0 - gap * 2;
    const h = y1 - y0 - gap * 2;
    if (w <= 0 || h <= 0) return;

    const x = x0 + gap;
    const y = y0 + gap;
    const cut = Math.min(w, h) * (0.12 + random() * 0.18);
    const points = [
      [x + cut, y],
      [x + w - cut * 0.6, y + cut * random() * 0.4],
      [x + w, y + cut],
      [x + w - cut * random() * 0.5, y + h - cut],
      [x + w - cut, y + h],
      [x + cut * 0.8, y + h - cut * random() * 0.5],
      [x, y + h - cut],
      [x, y + cut * 1.2],
    ];
    const shade = 0.91 + random() * 0.16;

    for (let row = Math.max(bottom, Math.floor(y)); row < Math.min(top, Math.ceil(y + h)); row++) {
      const scanY = row + 0.5;
      let minX = Infinity;
      let maxX = -Infinity;

      for (let i = 0; i < points.length; i++) {
        const [ax, ay] = points[i];
        const [bx, by] = points[(i + 1) % points.length];
        if ((ay > scanY) === (by > scanY)) continue;
        const hitX = ax + ((scanY - ay) / (by - ay)) * (bx - ax);
        minX = Math.min(minX, hitX);
        maxX = Math.max(maxX, hitX);
      }

      const from = Math.max(left, Math.ceil(minX - 0.5));
      const to = Math.min(right, Math.ceil(maxX - 0.5));
      if (from < to) paintSpan(row, from, to, color, shade);
    }
  }

  for (let y = 0; y < HEIGHT; y++) {
    paintSpan(y, 0, WIDTH, STONE);
    if (y >= bottom && y < top) paintSpan(y, left, right, GROUT);
  }

  const bandColors = [1, 0, 2, 3, 0, 1, 2, 0];

  if (horizontal) {
    // B: Querbänder mit um eine halbe Scherbe versetzten Fugen.
    const rows = 8;
    const step = (right - left) / 9;

    for (let row = 0; row < rows; row++) {
      const y0 = bottom + (row / rows) * (top - bottom);
      const y1 = bottom + ((row + 1) / rows) * (top - bottom);
      const offset = (row % 2) * step * 0.5;

      for (let col = -1; col < 9; col++) {
        const x0 = left + col * step + offset;
        const color = PALETTE[(col + row * 2 + 10) % 9 === 0 ? 0 : bandColors[row]];
        paintShard(x0, y0, x0 + step, y1, color);
      }
    }
  } else {
    // A: Senkrechte Scherbenbänder mit unregelmäßigen Bruchfugen.
    const columns = 16;
    const step = (right - left) / columns;

    for (let col = 0; col < columns; col++) {
      const x0 = left + col * step;
      const count = 4 + Math.floor(random() * 3);
      const rise = (top - bottom) / count;
      const color = PALETTE[bandColors[col % bandColors.length]];
      let y0 = bottom;

      for (let i = 1; i <= count; i++) {
        const y1 = i === count ? top : bottom + (i + (random() - 0.5) * 0.5) * rise;
        paintShard(x0, y0, x0 + step, y1, color);
        y0 = y1;
      }
    }
  }

  const texture = new THREE.DataTexture(pixels, WIDTH, HEIGHT, THREE.RGBAFormat);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.magFilter = THREE.LinearFilter;
  texture.minFilter = THREE.LinearMipmapLinearFilter;
  texture.generateMipmaps = true;
  texture.needsUpdate = true;
  return texture;
}

function createScherbenhofMosaicScreen(variant = 'a') {
  const stone = new THREE.MeshStandardMaterial({ color: STONE, roughness: 0.92 });
  const mosaic = new THREE.MeshStandardMaterial({
    map: createMosaicTexture(variant === 'b'),
    roughness: 0.78,
  });

  // Beide Varianten nutzen denselben geschlossenen Quader; nur die Textur wechselt.
  const geometry = new THREE.BoxGeometry(4, 1.8, 0.8);
  geometry.translate(0, 0.9, 0);

  const wall = new THREE.Mesh(geometry, [stone, stone, stone, stone, mosaic, mosaic]);
  wall.castShadow = true;
  wall.receiveShadow = true;

  const group = new THREE.Group();
  group.name = 'Scherbenhof-Mosaikwand';
  group.add(wall);
  return group;
}
window.SCHERBENHOF_ASSETS.mosaikwand = createScherbenhofMosaicScreen;
})();

// ---- brueckenrampe.js (createScherbenhofBridgeRamp) ----
(function () {
'use strict';
const THREE = window.THREE;
function createScherbenhofBridgeRamp(variant = 'a') {
  const length = 8;
  const width = 4;
  const rise = 3.2;
  const railHeight = 1.1;
  const railThickness = 0.12;
  const lowX = -length / 2;
  const highX = length / 2;

  // Lokales y = 0 liegt auf dem Hofboden. Das Deck schließt bei +X an.
  const ramp = new THREE.Group();
  ramp.name = 'ScherbenhofBridgeRamp';

  const flankMaterial = new THREE.MeshStandardMaterial({
    color: variant === 'b' ? 0xaf6248 : 0xe4d8c2,
    roughness: 0.94,
  });
  const treadMaterial = new THREE.MeshStandardMaterial({
    color: 0xc7baa2,
    roughness: 0.95,
  });
  const railMaterial = new THREE.MeshStandardMaterial({
    color: 0x82705a,
    roughness: 0.88,
  });

  function extrudeProfile(points, depth) {
    const shape = new THREE.Shape();
    shape.moveTo(...points[0]);
    for (const point of points.slice(1)) shape.lineTo(...point);
    shape.closePath();

    return new THREE.ExtrudeGeometry(shape, {
      depth,
      steps: 1,
      bevelEnabled: false,
    });
  }

  function addMesh(name, geometry, material, z) {
    const mesh = new THREE.Mesh(geometry, material);
    mesh.name = name;
    mesh.position.z = z;
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    ramp.add(mesh);
  }

  // Geschlossener Keil: Die Stirnflächen der Extrusion bilden die Flanken.
  const bodyGeometry = extrudeProfile([
    [lowX, 0],
    [highX, 0],
    [highX, rise],
  ], width);
  addMesh('RampBody', bodyGeometry, [flankMaterial, treadMaterial], -width / 2);

  // Beide Geländer folgen der Steigung und bleiben innerhalb der 4 m Breite.
  const railGeometry = extrudeProfile([
    [lowX, 0],
    [highX, rise],
    [highX, rise + railHeight],
    [lowX, railHeight],
  ], railThickness);
  addMesh('RampRailNegativeZ', railGeometry, railMaterial, -width / 2);
  addMesh('RampRailPositiveZ', railGeometry, railMaterial, width / 2 - railThickness);

  return ramp;
}
window.SCHERBENHOF_ASSETS.brueckenrampe = createScherbenhofBridgeRamp;
})();

// ---- brueckendeck.js (createScherbenhofBridgeDeck) ----
(function () {
'use strict';
const THREE = window.THREE;
const WIDTH = 4;
const HEIGHT = 0.35;
const DEPTH = 4;
const TEXTURE_SIZE = 256;

function noise(x, y) {
  let n = Math.imul(x + 1, 374761393) ^ Math.imul(y + 1, 668265263);
  n = Math.imul(n ^ (n >>> 13), 1274126177);
  return ((n ^ (n >>> 16)) >>> 0) / 4294967296;
}

function makeTexture(data, colorSpace) {
  const texture = new THREE.DataTexture(data, TEXTURE_SIZE, TEXTURE_SIZE);
  texture.colorSpace = colorSpace;
  texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
  texture.magFilter = THREE.LinearFilter;
  texture.minFilter = THREE.LinearMipmapLinearFilter;
  texture.generateMipmaps = true;
  texture.anisotropy = 4;
  texture.needsUpdate = true;
  return texture;
}

function makeTopMaterial(clinker) {
  const colorData = new Uint8Array(TEXTURE_SIZE * TEXTURE_SIZE * 4);
  const bumpData = new Uint8Array(colorData.length);
  // QA-Fix „flacher weißer Balken“: Deck eine halbe Wert-Stufe dunkler, damit
  // die Brücke im Mitte-Blick Tiefe bekommt (vorne Deck / hinten Himmel).
  const base = clinker ? [170, 112, 83] : [176, 164, 141];
  const joint = [126, 103, 88];

  for (let y = 0; y < TEXTURE_SIZE; y++) {
    const row = Math.floor(y / 16);
    const stagger = (row % 2) * 16;

    for (let x = 0; x < TEXTURE_SIZE; x++) {
      const offset = (y * TEXTURE_SIZE + x) * 4;
      const grain = (noise(x, y) - 0.5) * 10;
      let surface;
      let tint;

      if (clinker) {
        // Matter Klinker im Läuferverband; das Raster kachelt an allen Kanten.
        const shiftedX = (x + stagger) % TEXTURE_SIZE;
        const brickX = (shiftedX % 32) + 0.5;
        const brickY = (y % 16) + 0.5;
        const edge = Math.min(brickX, 32 - brickX, brickY, 16 - brickY);
        surface = THREE.MathUtils.smoothstep(edge, 0.55, 1.65);
        tint = (noise(Math.floor(shiftedX / 32), row) - 0.5) * 24;

        for (let channel = 0; channel < 3; channel++) {
          colorData[offset + channel] = Math.round(
            THREE.MathUtils.lerp(joint[channel], base[channel] + tint, surface) + grain
          );
        }
      } else {
        // Querrillen liegen nur in der Textur; die Lauffläche bleibt eben.
        const grooveDistance = Math.abs((x % 8) + 0.5 - 4);
        surface = THREE.MathUtils.smoothstep(grooveDistance, 0.45, 1.9);
        tint = (surface - 1) * 29;

        for (let channel = 0; channel < 3; channel++) {
          colorData[offset + channel] = Math.round(base[channel] + tint + grain);
        }
      }

      const bump = Math.round(80 + surface * 150);
      bumpData[offset] = bumpData[offset + 1] = bumpData[offset + 2] = bump;
      colorData[offset + 3] = bumpData[offset + 3] = 255;
    }
  }

  return new THREE.MeshStandardMaterial({
    map: makeTexture(colorData, THREE.SRGBColorSpace),
    bumpMap: makeTexture(bumpData, THREE.NoColorSpace),
    bumpScale: clinker ? 0.008 : 0.006,
    roughness: clinker ? 0.96 : 0.88,
    metalness: 0,
  });
}

function createScherbenhofBridgeDeck(variant = 'a') {
  const clinker = variant === 'b';
  const geometry = new THREE.BoxGeometry(WIDTH, HEIGHT, DEPTH);

  // Ursprung mittig an der Unterkante: Bei y = 3,05 m liegt die Oberkante
  // auf y = 3,40 m. Sechs Segmente im 4-m-Raster schließen bündig aneinander an.
  geometry.translate(0, HEIGHT / 2, 0);

  const sides = new THREE.MeshStandardMaterial({
    color: clinker ? 0x9b6249 : 0xa89a82,
    roughness: 0.94,
  });
  const underside = new THREE.MeshStandardMaterial({
    color: clinker ? 0x80533f : 0x877c68,
    roughness: 0.96,
  });

  // BoxGeometry-Reihenfolge: +X, −X, +Y, −Y, +Z, −Z.
  const deck = new THREE.Mesh(geometry, [
    sides, sides, makeTopMaterial(clinker), underside, sides, sides,
  ]);
  deck.name = 'ScherbenhofBridgeDeck';
  deck.castShadow = true;
  deck.receiveShadow = true;
  return deck;
}
window.SCHERBENHOF_ASSETS.brueckendeck = createScherbenhofBridgeDeck;
})();

// ---- brueckengelaender.js (createScherbenhofBridgeRail) ----
(function () {
'use strict';
const THREE = window.THREE;
function createScherbenhofBridgeRail(variant = 'a') {
  const rail = new THREE.Group();
  rail.name = 'Scherbenhof-Brückengeländer';

  // 4 × 1,10 × 0,12 m; der Ursprung liegt mittig auf dem Deck.
  const width = 4;
  const height = 1.10;
  const depth = 0.12;
  const bodyDepth = 0.10;
  const plinthHeight = 0.13;
  const copingHeight = 0.09;
  const isDiamond = variant === 'b';

  const limestone = new THREE.MeshStandardMaterial({
    color: 0xe6ddc8,
    roughness: 0.86,
  });
  const terracotta = new THREE.MeshStandardMaterial({
    color: 0xad674e,
    roughness: 0.91,
  });
  const glaze = new THREE.MeshStandardMaterial({
    color: isDiamond ? 0xbc893c : 0x809373,
    roughness: 0.48,
  });

  function addBox(name, boxHeight, boxDepth, bottom, material) {
    const mesh = new THREE.Mesh(
      new THREE.BoxGeometry(width, boxHeight, boxDepth),
      material,
    );
    mesh.name = name;
    mesh.position.y = bottom + boxHeight / 2;
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    rail.add(mesh);
  }

  // Der geschlossene Grundkörper bleibt in beiden Varianten gleich.
  addBox('Sockel', plinthHeight, depth, 0, terracotta);
  addBox(
    'Geschlossene Brüstung',
    height - plinthHeight - copingHeight,
    bodyDepth,
    plinthHeight,
    limestone,
  );
  addBox('Handlauf', copingHeight, depth, height - copingHeight, limestone);

  function archRelief() {
    const arch = new THREE.Shape();
    const bottom = 0.24;
    const spring = 0.54;
    const outer = 0.32;
    const inner = 0.26;

    arch.moveTo(outer, bottom);
    arch.lineTo(outer, spring);
    arch.absarc(0, spring, outer, 0, Math.PI, false);
    arch.lineTo(-outer, bottom);
    arch.lineTo(-inner, bottom);
    arch.lineTo(-inner, spring);
    arch.absarc(0, spring, inner, Math.PI, 0, true);
    arch.lineTo(inner, bottom);
    arch.closePath();
    return arch;
  }

  function diamondRelief() {
    const diamond = new THREE.Shape();
    diamond.moveTo(0, 0.88);
    diamond.lineTo(0.34, 0.55);
    diamond.lineTo(0, 0.22);
    diamond.lineTo(-0.34, 0.55);
    diamond.closePath();

    // Die Aussparung betrifft nur das Relief, nicht die Brüstung.
    const inset = new THREE.Path();
    inset.moveTo(0, 0.79);
    inset.lineTo(-0.25, 0.55);
    inset.lineTo(0, 0.31);
    inset.lineTo(0.25, 0.55);
    inset.closePath();
    diamond.holes.push(inset);
    return diamond;
  }

  const reliefGeometry = new THREE.ExtrudeGeometry(
    isDiamond ? diamondRelief() : archRelief(),
    { depth: 0.008, bevelEnabled: false, curveSegments: 20 },
  );

  // Beidseitiges Relief, leicht in die Fläche eingelassen.
  // Es bleibt innerhalb der Tiefe von Sockel und Handlauf.
  for (const side of [-1, 1]) {
    for (const x of [-1.5, -0.5, 0.5, 1.5]) {
      const relief = new THREE.Mesh(reliefGeometry, glaze);
      relief.name = isDiamond ? 'Rautenrelief' : 'Rundbogenrelief';
      relief.position.set(x, 0, side * (bodyDepth / 2 - 0.001));
      relief.rotation.y = side === -1 ? Math.PI : 0;
      relief.receiveShadow = true;
      rail.add(relief);
    }
  }

  return rail;
}
window.SCHERBENHOF_ASSETS.brueckengelaender = createScherbenhofBridgeRail;
})();

// ---- brueckenpfeiler.js (createScherbenhofBridgePier) ----
(function () {
'use strict';
const THREE = window.THREE;
function createScherbenhofBridgePier(variant = 'a') {
  const halfWidth = 0.40;
  const halfDepth = 0.30;
  const height = 2.85;

  const limestone = new THREE.Color(0xd4cbb8);
  const plinth = new THREE.Color(0xe6decb);
  const band = variant === 'b' ? new THREE.Color(0xb1843c) : plinth;

  const corners = [
    [-halfWidth, halfDepth],
    [halfWidth, halfDepth],
    [halfWidth, -halfDepth],
    [-halfWidth, -halfDepth],
  ];

  const positions = [];
  const colors = [];
  const indices = [];

  function addFace(vertices, color) {
    const start = positions.length / 3;
    for (const [x, y, z] of vertices) {
      positions.push(x, y, z);
      colors.push(color.r, color.g, color.b);
    }
    indices.push(start, start + 1, start + 2, start, start + 2, start + 3);
  }

  // Das Band liegt bündig in den Seitenflächen. Beide Varianten
  // haben dieselbe geschlossene Geometrie mit Standfläche bei y = 0.
  const courses = [
    [0, 0.20, plinth],
    [0.20, 0.36, band],
    [0.36, 0.52, plinth],
    [0.52, height, limestone],
  ];

  for (const [bottom, top, color] of courses) {
    for (let side = 0; side < corners.length; side++) {
      const [ax, az] = corners[side];
      const [bx, bz] = corners[(side + 1) % corners.length];
      addFace(
        [[ax, bottom, az], [bx, bottom, bz], [bx, top, bz], [ax, top, az]],
        color,
      );
    }
  }

  addFace(corners.map(([x, z]) => [x, height, z]), limestone);
  addFace([...corners].reverse().map(([x, z]) => [x, 0, z]), plinth);

  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geometry.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();

  const material = new THREE.MeshStandardMaterial({
    vertexColors: true,
    roughness: 0.88,
  });

  const pier = new THREE.Mesh(geometry, material);
  pier.name = 'scherbenhof-bridge-pier';
  pier.castShadow = true;
  pier.receiveShadow = true;
  return pier;
}
window.SCHERBENHOF_ASSETS.brueckenpfeiler = createScherbenhofBridgePier;
})();

// ---- sonnenrelief.js (createScherbenhofSunRelief) ----
(function () {
'use strict';
const THREE = window.THREE;
function createScherbenhofSunRelief(variant = 'a') {
  const alternatingRays = String(variant).toLowerCase() === 'b';
  const relief = new THREE.Group();
  relief.name = 'Scherbenhof Fliesensonne';

  // 6 × 3,2 × 0,45 m. Unterkante bei y = 0, Wandanschluss bei z = 0.
  // An der Nordmauer hinter der Brücke oberhalb der Laufzone montieren;
  // die Bildseite zeigt ohne Drehung in den Hof (+z).
  const ceramic = (color, roughness) =>
    new THREE.MeshStandardMaterial({ color, roughness });

  const backing = ceramic(0x96846e, 0.94);
  const frame = ceramic(0xb18c60, 0.82);
  const field = [
    ceramic(0xeee4cc, 0.89),
    ceramic(0xe2d4b8, 0.83),
    ceramic(0xd8c7a8, 0.88),
  ];
  const ochre = [
    ceramic(0xdba23e, 0.53),
    ceramic(0xc6892a, 0.59),
    ceramic(0xe5af4c, 0.48),
  ];
  const rim = ceramic(0x9f621e, 0.66);
  const center = ceramic(0xe7b34c, 0.50);

  function addMesh(geometry, material, x, y, z) {
    const mesh = new THREE.Mesh(geometry, material);
    mesh.position.set(x, y, z);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    relief.add(mesh);
    return mesh;
  }

  function box(width, height, depth, material, x, y, z) {
    return addMesh(new THREE.BoxGeometry(width, height, depth), material, x, y, z);
  }

  box(6, 3.2, 0.30, backing, 0, 1.6, 0.15);

  const border = 0.16;
  const innerWidth = 6 - 2 * border;
  const innerHeight = 3.2 - 2 * border;
  box(6, border, 0.06, frame, 0, border / 2, 0.33);
  box(6, border, 0.06, frame, 0, 3.2 - border / 2, 0.33);
  for (const side of [-1, 1]) {
    box(border, innerHeight, 0.06, frame, side * (3 - border / 2), 1.6, 0.33);
  }

  const columns = 8;
  const rows = 4;
  const pitchX = innerWidth / columns;
  const pitchY = innerHeight / rows;
  const joint = 0.016;
  const tileGeometry = new THREE.BoxGeometry(pitchX - joint, pitchY - joint, 0.04);

  for (let row = 0; row < rows; row++) {
    for (let column = 0; column < columns; column++) {
      addMesh(
        tileGeometry,
        field[(column + 2 * row + Math.floor(column / 3)) % field.length],
        -innerWidth / 2 + (column + 0.5) * pitchX,
        border + (row + 0.5) * pitchY,
        0.32,
      );
    }
  }

  // Der elliptische Strahlenkranz nutzt das breite Format der Wandtafel.
  const rayCount = 16;
  const root = 0.77;
  for (let i = 0; i < rayCount; i++) {
    const angle = (i / rayCount) * Math.PI * 2;
    const dx = Math.cos(angle);
    const dy = Math.sin(angle);
    const longTip = 1 / Math.hypot(dx / 2.61, dy / 1.33);
    const tip = alternatingRays && i % 2 === 1
      ? root + (longTip - root) * 0.55
      : longTip;
    const shoulder = root + (tip - root) * 0.36;

    const shape = new THREE.Shape();
    const point = (distance, offset) => [
      dx * distance - dy * offset,
      dy * distance + dx * offset,
    ];
    shape.moveTo(...point(root, -0.055));
    shape.lineTo(...point(shoulder, -0.11));
    shape.lineTo(...point(tip, 0));
    shape.lineTo(...point(shoulder, 0.11));
    shape.lineTo(...point(root, 0.055));
    shape.closePath();

    addMesh(
      new THREE.ExtrudeGeometry(shape, {
        depth: 0.066,
        bevelEnabled: true,
        bevelThickness: 0.007,
        bevelSize: 0.007,
        bevelSegments: 1,
      }),
      ochre[i % ochre.length],
      0,
      1.6,
      0.348,
    );
  }

  function disc(radius, back, front, material, segments) {
    const mesh = addMesh(
      new THREE.CylinderGeometry(radius, radius, front - back, segments),
      material,
      0,
      1.6,
      (back + front) / 2,
    );
    mesh.rotation.x = Math.PI / 2;
  }

  disc(0.70, 0.34, 0.425, rim, 64);
  disc(0.60, 0.42, 0.45, center, 64);

  return relief;
}
window.SCHERBENHOF_ASSETS.sonnenrelief = createScherbenhofSunRelief;
})();

// ---- wellenrelief.js (createScherbenhofWaveRelief) ----
(function () {
'use strict';
const THREE = window.THREE;
/**
 * Südlandmarke aus glasierter Keramik, 6 × 3,2 × 0,45 m.
 * Lokaler Ursprung: mittig in X und Z, Unterkante bei Y = 0.
 * Die Sichtseite zeigt nach +Z. An der Südwand um Math.PI um Y drehen;
 * bei z = 25,775 m liegt die Rückseite bündig an der Wand bei z = 26 m.
 */
function createScherbenhofWaveRelief(variant = 'a') {
  const relief = new THREE.Group();
  relief.name = 'Scherbenhof – Wellenrelief';

  const stone = new THREE.MeshStandardMaterial({
    color: 0xe4ddc6,
    roughness: 0.92,
  });
  const frame = new THREE.MeshStandardMaterial({
    color: 0xb78060,
    roughness: 0.84,
  });
  const grout = new THREE.MeshStandardMaterial({
    color: 0x52634e,
    roughness: 0.94,
  });
  const glazes = [0x8ca281, 0x9eb391, 0xaabd9b, 0x829b78, 0xb1c2a3].map(
    (color) => new THREE.MeshStandardMaterial({ color, roughness: 0.38 }),
  );

  function addBox(width, height, depth, x, y, z, material) {
    const mesh = new THREE.Mesh(
      new THREE.BoxGeometry(width, height, depth),
      material,
    );
    mesh.position.set(x, y, z);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    relief.add(mesh);
  }

  addBox(6, 3.2, 0.24, 0, 1.6, -0.105, stone);
  for (const y of [0.16, 3.04]) {
    addBox(5.8, 0.1, 0.06, 0, y, 0.045, frame);
  }
  for (const x of [-2.85, 2.85]) {
    addBox(0.1, 2.78, 0.06, x, 1.6, 0.045, frame);
  }

  const columns = 10;
  const rows = 5;
  const pitchX = 5.55 / columns;
  const pitchY = 2.75 / rows;
  const field = new THREE.InstancedMesh(
    new THREE.BoxGeometry(pitchX - 0.014, pitchY - 0.014, 0.024),
    new THREE.MeshStandardMaterial({ roughness: 0.8 }),
    columns * rows,
  );
  const fieldColors = [0xf0eadb, 0xe9e2d0, 0xece5d6, 0xf4eee0].map(
    (color) => new THREE.Color(color),
  );
  const transform = new THREE.Matrix4();

  for (let row = 0; row < rows; row++) {
    for (let column = 0; column < columns; column++) {
      const index = row * columns + column;
      transform.makeTranslation(
        (column + 0.5 - columns / 2) * pitchX,
        1.6 + (row + 0.5 - rows / 2) * pitchY,
        0.027,
      );
      field.setMatrixAt(index, transform);
      field.setColorAt(index, fieldColors[(column * 3 + row * 7 + column * row) % 4]);
    }
  }
  field.instanceMatrix.needsUpdate = true;
  field.instanceColor.needsUpdate = true;
  field.receiveShadow = true;
  relief.add(field);

  function addWave(centerY, width, amplitude, shadeOffset) {
    const halfSpan = 2.58;
    const tileCount = 16;

    function edge(u, side) {
      const wave = Math.sin(2 * Math.PI * u - 0.65);
      const taper = 0.48 + 0.52 * Math.sin(Math.PI * u);
      return centerY + amplitude * wave + side * width * taper / 2;
    }

    function ribbon(start, end, samples, inset = 0) {
      const shape = new THREE.Shape();
      for (let i = 0; i <= samples; i++) {
        const u = start + (end - start) * i / samples;
        const x = (2 * u - 1) * halfSpan;
        const y = edge(u, 1) - inset;
        if (i === 0) shape.moveTo(x, y);
        else shape.lineTo(x, y);
      }
      for (let i = samples; i >= 0; i--) {
        const u = start + (end - start) * i / samples;
        shape.lineTo((2 * u - 1) * halfSpan, edge(u, -1) + inset);
      }
      shape.closePath();
      return shape;
    }

    function addExtrusion(shape, options, z, material) {
      const mesh = new THREE.Mesh(new THREE.ExtrudeGeometry(shape, options), material);
      mesh.position.z = z;
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      relief.add(mesh);
    }

    addExtrusion(ribbon(0, 1, 64), {
      depth: 0.088,
      bevelEnabled: false,
    }, 0.039, grout);

    const seam = 0.038 / (2 * halfSpan);
    for (let i = 0; i < tileCount; i++) {
      const start = i / tileCount + seam / 2;
      const end = (i + 1) / tileCount - seam / 2;
      const glaze = glazes[(i * 3 + Math.floor(i / 4) + shadeOffset) % glazes.length];
      addExtrusion(ribbon(start, end, 4, 0.018), {
        depth: 0.09,
        bevelEnabled: true,
        bevelSize: 0.01,
        bevelThickness: 0.01,
        bevelSegments: 2,
      }, 0.125, glaze);
    }
  }

  if (variant === 'b') {
    addWave(1.21, 0.34, 0.39, 0);
    addWave(1.99, 0.34, 0.39, 2);
  } else {
    addWave(1.6, 1.05, 0.52, 0);
  }

  return relief;
}
window.SCHERBENHOF_ASSETS.wellenrelief = createScherbenhofWaveRelief;
})();

// ---- kachelband.js (createScherbenhofWayfindingBand) ----
(function () {
'use strict';
const THREE = window.THREE;
function createScherbenhofWayfindingBand(variant = 'a') {
  const width = 4;
  const height = 0.01;
  const depth = 0.40;
  const underpass = variant === 'b';

  const textureWidth = 512;
  const textureHeight = 64;
  const pixels = new Uint8Array(textureWidth * textureHeight * 4);
  const grout = [163, 147, 123];
  const tile = [225, 215, 191];
  const edge = [181, 125, 93];
  const marking = underpass ? [91, 113, 93] : [168, 108, 37];

  for (let row = 0; row < textureHeight; row++) {
    const z = Math.abs(((row + 0.5) / textureHeight - 0.5) * depth);

    for (let col = 0; col < textureWidth; col++) {
      // Vier Kacheln à 1 m; die Rampenpfeile zeigen nach lokal +X.
      const x = (((col + 0.5) / textureWidth) * width) % 1 - 0.5;
      const shaft = x >= -0.30 && x <= 0.05 && z <= 0.035;
      const tip = x >= 0.05 && x <= 0.31 && z <= (0.31 - x) * 0.42;
      const bars = Math.abs(Math.abs(x) - 0.21) <= 0.036 && z <= 0.13;
      const marked = underpass ? bars : shaft || tip;

      let color = tile;
      if (Math.abs(x) >= 0.488 || z >= 0.194) color = grout;
      else if (z >= 0.168) color = edge;
      else if (marked) color = marking;

      const offset = (row * textureWidth + col) * 4;
      pixels[offset] = color[0];
      pixels[offset + 1] = color[1];
      pixels[offset + 2] = color[2];
      pixels[offset + 3] = 255;
    }
  }

  const map = new THREE.DataTexture(pixels, textureWidth, textureHeight);
  map.colorSpace = THREE.SRGBColorSpace;
  map.magFilter = THREE.LinearFilter;
  map.minFilter = THREE.LinearMipmapLinearFilter;
  map.generateMipmaps = true;
  map.anisotropy = 4;
  map.needsUpdate = true;

  const top = new THREE.MeshStandardMaterial({ map, roughness: 0.86 });
  const sides = new THREE.MeshStandardMaterial({
    color: 0xa57d61,
    roughness: 0.92,
  });

  const geometry = new THREE.BoxGeometry(width, height, depth);
  geometry.translate(0, height / 2, 0);

  // Als Bodeneinlage bei y = 0,19 m einsetzen: Oberseite bündig bei 0,20 m.
  const band = new THREE.Mesh(geometry, [sides, sides, top, sides, sides, sides]);
  band.name = 'Scherbenhof-Kachelband';
  band.receiveShadow = true;
  return band;
}
window.SCHERBENHOF_ASSETS.kachelband = createScherbenhofWayfindingBand;
})();

// ---- wandlaterne.js (createScherbenhofWallLantern) ----
(function () {
'use strict';
const THREE = window.THREE;
function createScherbenhofWallLantern(variant = 'a') {
  const lantern = new THREE.Group();
  lantern.name = 'Scherbenhof Wandlaterne';

  // 0,65 × 0,90 × 0,45 m. Rückseite bei z = 0, Unterkante bei y = 0.
  // Bei der Platzierung zeigt +Z zum Umgang; die Laterne sitzt über der Laufzone.
  const terracotta = variant === 'b';
  const ceramic = new THREE.MeshStandardMaterial({
    color: terracotta ? 0xb56548 : 0x82977a,
    roughness: terracotta ? 0.94 : 0.48,
  });
  const trim = new THREE.MeshStandardMaterial({
    color: terracotta ? 0x92503b : 0x60775a,
    roughness: terracotta ? 0.96 : 0.54,
  });
  const opalGlass = new THREE.MeshStandardMaterial({
    color: 0xffe3aa,
    emissive: 0xffb450,
    emissiveIntensity: 0.65,
    roughness: 0.72,
  });

  function add(geometry, material, x, y, z) {
    const mesh = new THREE.Mesh(geometry, material);
    mesh.position.set(x, y, z);
    lantern.add(mesh);
  }

  function box(width, height, depth, material, x, y, z) {
    add(new THREE.BoxGeometry(width, height, depth), material, x, y, z);
  }

  function taperedSection(width, height, depth, topScale, bottomScale, y) {
    const geometry = new THREE.CylinderGeometry(
      Math.SQRT1_2 * topScale,
      Math.SQRT1_2 * bottomScale,
      height,
      4,
    );
    geometry.rotateY(Math.PI / 4);
    geometry.scale(width, 1, depth);
    add(geometry, ceramic, 0, y, 0.24);
  }

  box(0.34, 0.80, 0.06, trim, 0, 0.45, 0.03); // Wandplatte
  taperedSection(0.52, 0.155, 0.34, 1, 0.56, 0.0775);
  box(0.56, 0.065, 0.38, ceramic, 0, 0.1875, 0.24);

  // Warm leuchtendes Opalglas, eingefasst von vier Keramikstreben.
  box(0.46, 0.48, 0.29, opalGlass, 0, 0.46, 0.245);
  const post = new THREE.BoxGeometry(0.045, 0.48, 0.045);
  for (const x of [-0.23, 0.23]) {
    for (const z of [0.10, 0.39]) {
      add(post, trim, x, 0.46, z);
    }
  }

  box(0.65, 0.05, 0.42, trim, 0, 0.725, 0.24);
  taperedSection(0.65, 0.15, 0.42, 0.52, 1, 0.825);

  return lantern;
}
window.SCHERBENHOF_ASSETS.wandlaterne = createScherbenhofWallLantern;
})();

// ---- tontopf.js (createScherbenhofClayPot) ----
(function () {
'use strict';
const THREE = window.THREE;
function createScherbenhofClayPot(variant = 'a') {
  // Tonkrug Ø 0,5 × 0,62 m. Ursprung: Bodenmitte.
  const pot = new THREE.Group();
  pot.name = 'Scherbenhof Tontopf';

  const glazed = variant === 'b';
  const body = new THREE.MeshStandardMaterial({
    color: glazed ? 0x789687 : 0xa8734f,
    roughness: glazed ? 0.32 : 0.96,
  });
  const rim = new THREE.MeshStandardMaterial({
    color: glazed ? 0x5d7a6c : 0x8f5f40,
    roughness: glazed ? 0.4 : 0.94,
  });

  const points = [];
  for (let i = 0; i <= 10; i++) {
    const t = i / 10;
    // Bauch bei t ≈ 0,35, schmaler Hals oben
    const r = 0.10 + 0.16 * Math.sin(Math.PI * Math.min(1, t * 1.35)) + 0.06 * t;
    points.push(new THREE.Vector2(Math.max(0.09, r), t * 0.62));
  }
  const lathe = new THREE.LatheGeometry(points, 14);
  const mesh = new THREE.Mesh(lathe, body);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  pot.add(mesh);

  const rand = new THREE.Mesh(new THREE.TorusGeometry(0.155, 0.028, 8, 16), rim);
  rand.rotation.x = Math.PI / 2;
  rand.position.y = 0.62;
  rand.castShadow = true;
  pot.add(rand);

  return pot;
}
window.SCHERBENHOF_ASSETS.tontopf = createScherbenhofClayPot;
})();

// ---- scherbenhaufen.js (createScherbenhofShardPile) ----
(function () {
'use strict';
const THREE = window.THREE;
function createScherbenhofShardPile(variant = 'a') {
  // Scherbenhaufen Ø ~0,9 × 0,28 m: übereinander liegende Bruchstücke.
  // Ursprung: Bodenmitte. Variante a = naturbelassen, b = glasierte Splitter.
  const pile = new THREE.Group();
  pile.name = 'Scherbenhof Scherbenhaufen';

  const shards = new THREE.MeshStandardMaterial({
    color: variant === 'b' ? 0x9fc3b4 : 0xd8cdb8,
    roughness: variant === 'b' ? 0.4 : 0.95,
  });
  const terra = new THREE.MeshStandardMaterial({
    color: 0xb56548,
    roughness: 0.94,
  });
  const mats = [shards, terra];

  const dodeca = new THREE.DodecahedronGeometry(1, 0);
  const rng = (function () { let s = variant === 'b' ? 77 : 31; return function () { s = (s * 16807) % 2147483647; return s / 2147483647; }; })();

  for (let i = 0; i < 9; i++) {
    const a = rng() * Math.PI * 2;
    const rad = rng() * 0.32;
    const size = 0.10 + rng() * 0.13;
    const mesh = new THREE.Mesh(dodeca, mats[i % 2]);
    mesh.position.set(Math.cos(a) * rad, 0.04 + rng() * 0.05 + i * 0.012, Math.sin(a) * rad);
    mesh.scale.set(size * 1.6, size * 0.5, size * 1.3);
    mesh.rotation.set(rng() * 0.7 - 0.35, rng() * Math.PI, rng() * 0.7 - 0.35);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    pile.add(mesh);
  }
  return pile;
}
window.SCHERBENHOF_ASSETS.scherbenhaufen = createScherbenhofShardPile;
})();

// ---- trockengestell.js (createScherbenhofDryingRack) ----
(function () {
'use strict';
const THREE = window.THREE;
function createScherbenhofDryingRack(variant = 'a') {
  // Trockengestell 1,6 × 1,1 × 0,5 m mit drei Ablagen und Tongefäßen.
  // Ursprung: Bodenmitte, Ablagen öffnen nach +Z. Variante a = Salbei,
  // b = Terrakotta-Gefäße.
  const rack = new THREE.Group();
  rack.name = 'Scherbenhof Trockengestell';

  const wood = new THREE.MeshStandardMaterial({ color: 0x7a6248, roughness: 0.9 });
  const sage = new THREE.MeshStandardMaterial({ color: 0x82977a, roughness: 0.55 });
  const terra = new THREE.MeshStandardMaterial({ color: 0xb56548, roughness: 0.92 });
  const clay = variant === 'b' ? terra : sage;

  function box(w, h, d, mat, x, y, z) {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
    m.position.set(x, y, z);
    m.castShadow = true;
    m.receiveShadow = true;
    rack.add(m);
    return m;
  }

  // Gestell: vier Beine + Querstreben
  for (const x of [-0.72, 0.72]) {
    for (const z of [-0.2, 0.2]) box(0.07, 1.1, 0.07, wood, x, 0.55, z);
  }
  box(1.5, 0.06, 0.05, wood, 0, 1.08, -0.2);
  box(1.5, 0.06, 0.05, wood, 0, 1.08, 0.2);

  // Drei Ablagen mit Gefäßen
  const shelfY = [0.38, 0.68, 0.98];
  for (let s = 0; s < shelfY.length; s++) {
    box(1.5, 0.035, 0.46, wood, 0, shelfY[s], 0);
    const n = 2 + s % 2;
    for (let i = 0; i < n; i++) {
      const px = -0.45 + i * (0.9 / Math.max(1, n - 1));
      const r = 0.09 + (s * 0.015);
      const potMesh = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.65, r, r * 1.5, 10), clay);
      potMesh.position.set(px, shelfY[s] + 0.0175 + r * 0.75, (i % 2 === 0 ? -0.08 : 0.1));
      potMesh.castShadow = true;
      rack.add(potMesh);
    }
  }
  return rack;
}
window.SCHERBENHOF_ASSETS.trockengestell = createScherbenhofDryingRack;
})();

// ---- brennofen.js (createScherbenhofKiln) ----
(function () {
'use strict';
const THREE = window.THREE;
function createScherbenhofKiln(variant = 'a') {
  // Brennofen Ø 1,3 × 2,0 m: zylindrischer Ofenkörper mit Wärmekammer-Schlitz.
  // Ursprung: Bodenmitte. Variante a = kalt (Ziegel), b = heiß (glühender Schlitz).
  const kiln = new THREE.Group();
  kiln.name = 'Scherbenhof Brennofen';

  const brick = new THREE.MeshStandardMaterial({ color: variant === 'b' ? 0x9a5a40 : 0x8a7a66, roughness: 0.96 });
  const cap = new THREE.MeshStandardMaterial({ color: 0x6e6052, roughness: 0.9 });
  const ember = new THREE.MeshStandardMaterial({
    color: 0xffc078,
    emissive: variant === 'b' ? 0xff6a30 : 0x331a10,
    emissiveIntensity: variant === 'b' ? 1.1 : 0.25,
    roughness: 0.7,
  });

  const body = new THREE.Mesh(new THREE.CylinderGeometry(0.65, 0.75, 1.7, 14), brick);
  body.position.y = 0.85;
  body.castShadow = true;
  body.receiveShadow = true;
  kiln.add(body);

  const kappe = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.68, 0.32, 14), cap);
  kappe.position.y = 1.86;
  kappe.castShadow = true;
  kiln.add(kappe);

  const luft = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 0.16, 8), cap);
  luft.position.y = 2.08;
  kiln.add(luft);

  // Feuertür mit glühendem Schlitz
  const tuere = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.44, 0.1), brick);
  tuere.position.set(0, 0.42, 0.72);
  tuere.castShadow = true;
  kiln.add(tuere);
  const schlitz = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.1, 0.04), ember);
  schlitz.position.set(0, 0.38, 0.78);
  kiln.add(schlitz);

  return kiln;
}
window.SCHERBENHOF_ASSETS.brennofen = createScherbenhofKiln;
})();

// ---- fliesenwagen.js (createScherbenhofTileCart) ----
(function () {
'use strict';
const THREE = window.THREE;
function createScherbenhofTileCart(variant = 'a') {
  // Fliesenwagen 1,0 × 0,7 × 0,55 m: Holzgestell mit zwei Fliesenstapeln.
  // Ursprung: Bodenmitte. Variante a = weiße Fliesen, b = Terrakotta-Fliesen.
  const cart = new THREE.Group();
  cart.name = 'Scherbenhof Fliesenwagen';

  const wood = new THREE.MeshStandardMaterial({ color: 0x7a6248, roughness: 0.9 });
  const iron = new THREE.MeshStandardMaterial({ color: 0x4a4540, roughness: 0.6, metalness: 0.4 });
  const white = new THREE.MeshStandardMaterial({ color: 0xeee6d6, roughness: 0.42 });
  const terra = new THREE.MeshStandardMaterial({ color: 0xb56548, roughness: 0.88 });
  const tile = variant === 'b' ? terra : white;

  function box(w, h, d, mat, x, y, z) {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
    m.position.set(x, y, z);
    m.castShadow = true;
    m.receiveShadow = true;
    cart.add(m);
    return m;
  }

  // Ladefläche + Griff
  box(1.0, 0.06, 0.7, wood, 0, 0.42, 0);
  box(0.06, 0.06, 0.5, iron, -0.52, 0.62, 0.1);
  box(0.06, 0.06, 0.5, iron, 0.52, 0.62, 0.1);
  // Räder
  for (const x of [-0.4, 0.4]) {
    for (const z of [-0.28, 0.28]) {
      const rad = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 0.06, 12), iron);
      rad.rotation.z = Math.PI / 2;
      rad.position.set(x, 0.14, z);
      rad.castShadow = true;
      cart.add(rad);
    }
  }
  // Zwei Fliesenstapel (à 5 Fliesen, leicht verdreht)
  for (const [sx, sz] of [[-0.28, 0], [0.3, 0.06]]) {
    for (let i = 0; i < 5; i++) {
      const f = box(0.44, 0.028, 0.44, tile, sx, 0.48 + i * 0.03, sz);
      f.rotation.y = i * 0.06;
    }
  }
  return cart;
}
window.SCHERBENHOF_ASSETS.fliesenwagen = createScherbenhofTileCart;
})();

// ---- glasurfass.js (createScherbenhofGlazeBarrel) ----
(function () {
'use strict';
const THREE = window.THREE;
function createScherbenhofGlazeBarrel(variant = 'a') {
  // Glasurfass Ø 0,6 × 0,85 m: Holzfass mit aufgelegten Glasurringen und
  // Löffel. Ursprung: Bodenmitte. Variante a = Salbei-Glasur, b = Ocker-Glasur.
  const barrel = new THREE.Group();
  barrel.name = 'Scherbenhof Glasurfass';

  const wood = new THREE.MeshStandardMaterial({ color: 0x7a6248, roughness: 0.94 });
  const iron = new THREE.MeshStandardMaterial({ color: 0x4a4540, roughness: 0.6, metalness: 0.4 });
  const glaze = new THREE.MeshStandardMaterial({
    color: variant === 'b' ? 0xc98d4a : 0x82977a,
    roughness: 0.28,
  });

  const points = [];
  for (let i = 0; i <= 8; i++) {
    const t = i / 8;
    const r = 0.24 + 0.045 * Math.sin(Math.PI * t);
    points.push(new THREE.Vector2(r, t * 0.85));
  }
  const koerper = new THREE.Mesh(new THREE.LatheGeometry(points, 14), wood);
  koerper.castShadow = true;
  koerper.receiveShadow = true;
  barrel.add(koerper);

  // Drei Eisenringe
  for (const y of [0.14, 0.42, 0.72]) {
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.262, 0.016, 6, 18), iron);
    ring.rotation.x = Math.PI / 2;
    ring.position.y = y;
    barrel.add(ring);
  }
  // Glasuroberfläche im offenen Fass
  const spiegel = new THREE.Mesh(new THREE.CircleGeometry(0.225, 14), glaze);
  spiegel.rotation.x = -Math.PI / 2;
  spiegel.position.y = 0.83;
  barrel.add(spiegel);
  // Schöpfkelle am Rand
  const stiel = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.014, 0.3, 6), wood);
  stiel.position.set(0.2, 0.92, 0.08);
  stiel.rotation.z = -0.5;
  stiel.castShadow = true;
  barrel.add(stiel);
  const kelle = new THREE.Mesh(new THREE.SphereGeometry(0.05, 8, 6), glaze);
  kelle.position.set(0.27, 1.05, 0.08);
  barrel.add(kelle);

  return barrel;
}
window.SCHERBENHOF_ASSETS.glasurfass = createScherbenhofGlazeBarrel;
})();

// ---- fliesenstapel.js (createScherbenhofTileStack) ----
(function () {
'use strict';
const THREE = window.THREE;
function createScherbenhofTileStack(variant = 'a') {
  // Fliesenstapel 0,7 × 0,7 m, Höhe ~0,4 m: 6–8 liegende Hofkacheln, leicht
  // verdreht, mit zwei quer aufgelegten Fliesen. Ursprung: Bodenmitte.
  // Variante a = Kalkweiß, b = mit einer Terrakotta-Fliese oben.
  const stack = new THREE.Group();
  stack.name = 'Scherbenhof Fliesenstapel';

  const white = new THREE.MeshStandardMaterial({ color: 0xeee6d6, roughness: 0.5 });
  const terra = new THREE.MeshStandardMaterial({ color: 0xb56548, roughness: 0.88 });
  const salbei = new THREE.MeshStandardMaterial({ color: 0x82977a, roughness: 0.5 });

  const rng = (function () { let s = variant === 'b' ? 121 : 43; return function () { s = (s * 16807) % 2147483647; return s / 2147483647; }; })();
  const n = variant === 'b' ? 8 : 6;
  for (let i = 0; i < n; i++) {
    const mat = (variant === 'b' && i === n - 1) ? terra : (i % 4 === 3 ? salbei : white);
    const f = new THREE.Mesh(new THREE.BoxGeometry(0.66, 0.045, 0.66), mat);
    f.position.set((rng() - 0.5) * 0.05, 0.0225 + i * 0.047, (rng() - 0.5) * 0.05);
    f.rotation.y = (rng() - 0.5) * 0.14;
    f.castShadow = true;
    f.receiveShadow = true;
    stack.add(f);
  }
  return stack;
}
window.SCHERBENHOF_ASSETS.fliesenstapel = createScherbenhofTileStack;
})();

// ---- keramikvase.js (createScherbenhofCeramicVase) ----
(function () {
'use strict';
const THREE = window.THREE;
function createScherbenhofCeramicVase(variant = 'a') {
  // Bodenvase Ø 0,38 × 0,72 m mit Rillendekor. Ursprung: Bodenmitte.
  // Variante a = Salbei mit hellem Rand, b = Terrakotta mit Ockerband.
  const vase = new THREE.Group();
  vase.name = 'Scherbenhof Keramikvase';

  const koerper = new THREE.MeshStandardMaterial({
    color: variant === 'b' ? 0xb56548 : 0x82977a,
    roughness: variant === 'b' ? 0.9 : 0.4,
  });
  const band = new THREE.MeshStandardMaterial({
    color: variant === 'b' ? 0xc98d4a : 0xeee6d6,
    roughness: 0.35,
  });

  const points = [];
  for (let i = 0; i <= 12; i++) {
    const t = i / 12;
    const r = 0.06 + 0.14 * Math.sin(Math.PI * Math.min(1, t * 1.15)) + 0.02 * Math.sin(t * 22);
    points.push(new THREE.Vector2(Math.max(0.05, r), t * 0.72));
  }
  const lathe = new THREE.Mesh(new THREE.LatheGeometry(points, 14), koerper);
  lathe.castShadow = true;
  lathe.receiveShadow = true;
  vase.add(lathe);

  for (const y of [0.3, 0.38]) {
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.155, 0.012, 6, 18), band);
    ring.rotation.x = Math.PI / 2;
    ring.position.y = y;
    vase.add(ring);
  }
  return vase;
}
window.SCHERBENHOF_ASSETS.keramikvase = createScherbenhofCeramicVase;
})();

// ---- palettenhocker.js (createScherbenhofPainterStool) ----
(function () {
'use strict';
const THREE = window.THREE;
function createScherbenhofPainterStool(variant = 'a') {
  // Malerhocker 0,42 × 0,5 m mit Farbschale und Pinsel. Ursprung: Bodenmitte.
  // Variante a = Salbei-Sitz, b = Terrakotta-Sitz.
  const stool = new THREE.Group();
  stool.name = 'Scherbenhof Malerhocker';

  const wood = new THREE.MeshStandardMaterial({ color: 0x7a6248, roughness: 0.9 });
  const sitz = new THREE.MeshStandardMaterial({
    color: variant === 'b' ? 0xb56548 : 0x82977a,
    roughness: 0.55,
  });
  const schale = new THREE.MeshStandardMaterial({ color: 0x4a4540, roughness: 0.5, metalness: 0.3 });

  const platte = new THREE.Mesh(new THREE.CylinderGeometry(0.21, 0.19, 0.05, 12), sitz);
  platte.position.y = 0.48;
  platte.castShadow = true;
  platte.receiveShadow = true;
  stool.add(platte);

  for (let i = 0; i < 3; i++) {
    const a = (i / 3) * Math.PI * 2;
    const bein = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.03, 0.48, 8), wood);
    bein.position.set(Math.cos(a) * 0.13, 0.24, Math.sin(a) * 0.13);
    bein.rotation.set(Math.sin(a) * 0.16, 0, -Math.cos(a) * 0.16);
    bein.castShadow = true;
    stool.add(bein);
  }
  // Ringstrebe
  const ring = new THREE.Mesh(new THREE.TorusGeometry(0.135, 0.012, 6, 14), wood);
  ring.rotation.x = Math.PI / 2;
  ring.position.y = 0.16;
  stool.add(ring);

  // Farbschale + Pinsel auf dem Sitz
  const napf = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.055, 0.045, 10), schale);
  napf.position.set(0.07, 0.527, 0.05);
  napf.castShadow = true;
  stool.add(napf);
  const farbe = new THREE.Mesh(new THREE.CircleGeometry(0.058, 10),
    new THREE.MeshStandardMaterial({ color: variant === 'b' ? 0x82977a : 0xc98d4a, roughness: 0.4 }));
  farbe.rotation.x = -Math.PI / 2;
  farbe.position.set(0.07, 0.551, 0.05);
  stool.add(farbe);
  const pinsel = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.22, 6), wood);
  pinsel.position.set(-0.06, 0.525, -0.04);
  pinsel.rotation.z = 0.35;
  stool.add(pinsel);

  return stool;
}
window.SCHERBENHOF_ASSETS.palettenhocker = createScherbenhofPainterStool;
})();

// ---- torscheibe.js (createScherbenhofShardDisc) ----
(function () {
'use strict';
const THREE = window.THREE;
function createScherbenhofShardDisc(variant = 'a') {
  // Dekorative Scherbenscheibe Ø 0,9 × 0,06 m: aufgestellte Fliesenscheibe auf
  // einem kurzen Ständer (Gartenlupa des Hofs). Ursprung: Bodenmitte.
  // Variante a = Salbei-Raster, b = Terrakotta-Spirale.
  const disc = new THREE.Group();
  disc.name = 'Scherbenhof Scherbenscheibe';

  const stein = new THREE.MeshStandardMaterial({ color: 0x8a8172, roughness: 0.9 });
  const sage = new THREE.MeshStandardMaterial({ color: 0x82977a, roughness: 0.42 });
  const terra = new THREE.MeshStandardMaterial({ color: 0xb56548, roughness: 0.85 });
  const moat = variant === 'b' ? terra : sage;

  // Standfuß
  const fuss = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.3, 0.18, 10), stein);
  fuss.position.y = 0.09;
  fuss.castShadow = true;
  fuss.receiveShadow = true;
  disc.add(fuss);
  const stange = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.055, 0.5, 8), stein);
  stange.position.y = 0.43;
  stange.castShadow = true;
  disc.add(stange);

  // Geneigte Scheibe
  const platte = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.45, 0.06, 18), moat);
  platte.position.y = 0.78;
  platte.rotation.x = -0.35;
  platte.castShadow = true;
  platte.receiveShadow = true;
  disc.add(platte);

  // aufgelegte Scherben (kleine Kacheln im Raster/Spiral-Muster)
  const kachelGeo = new THREE.BoxGeometry(0.11, 0.015, 0.11);
  for (let i = 0; i < 10; i++) {
    const a = variant === 'b' ? i * 0.85 : (Math.floor(i / 5) * Math.PI / 2) + (i % 5) * 0.35;
    const rad = variant === 'b' ? 0.06 + i * 0.036 : 0.14 + (i % 5) * 0.07;
    const k = new THREE.Mesh(kachelGeo, i % 2 === 0 ? (variant === 'b' ? sage : terra) : moat);
    k.position.set(Math.cos(a) * rad, 0.835 + rad * 0.35, Math.sin(a) * rad * 0.94);
    k.rotation.set(-0.35 + (i % 2 ? 0.02 : -0.02), -a, 0);
    k.castShadow = true;
    disc.add(k);
  }
  return disc;
}
window.SCHERBENHOF_ASSETS.torscheibe = createScherbenhofShardDisc;
})();

window.SCHERBENHOF_READY = true;
try { window.dispatchEvent(new Event('scherbenhof-assets-ready')); } catch (_) {}
})(window);
