// AUTO-GENERIERT von Umgebung/assets/build-assets.mjs – nicht von Hand ändern.
// Klassisches Skript (kein ES-Modul): läuft unter http:// und file:///.
// Quelle: Models/js/klanggarten/*.js (dort bleibt die Modul-Fassung bestehen).
(function (window) {
'use strict';
if (!window.THREE) { console.error('[Assets] THREE fehlt – three.min.js muss vorher geladen sein.'); return; }
window.KLANGGARTEN_ASSETS = {};
// ---- gartenkachel.js (createKlanggartenFloorTile) ----
(function () {
'use strict';
const THREE = window.THREE;
// Gartenkachel: 4 × 0,20 × 4 m (Breite × Höhe × Tiefe).
// Nahtloser Unterbau für sämtliche Wege und Spawn-Flächen.
// a: heller Sandstein; b: derselbe Sandstein mit feinen Quarzlinien.
function createKlanggartenFloorTile(variant = 'a') {
  const geometry = new THREE.BoxGeometry(4, 0.20, 4);
  geometry.translate(0, 0.10, 0); // Unterkante y = 0, Lauffläche y = 0,20 m.

  const sandstone = new THREE.MeshStandardMaterial({
    color: 0xe3d3b9,
    roughness: 0.92,
  });

  let material = sandstone;
  if (variant === 'b') {
    const quartzTop = new THREE.MeshStandardMaterial({
      map: createQuartzTexture(),
      roughness: 0.92,
    });
    // BoxGeometry: +X, −X, +Y, −Y, +Z, −Z.
    material = [sandstone, sandstone, quartzTop, sandstone, sandstone, sandstone];
  }

  const tile = new THREE.Mesh(geometry, material);
  tile.name = 'Gartenkachel';
  tile.receiveShadow = true;
  return tile;
}

function createQuartzTexture() {
  const size = 256;
  const pixels = new Uint8Array(size * size * 4);
  const veins = [
    // Start-U, Ende-U, Höhe, Steigung, Wellenphase
    [0.09, 0.83, 0.26, 0.16, 0.4],
    [0.22, 0.92, 0.52, 0.21, 1.6],
    [0.14, 0.65, 0.73, 0.13, 2.8],
  ];

  for (let y = 0; y < size; y++) {
    const v = (y + 0.5) / size;
    for (let x = 0; x < size; x++) {
      const u = (x + 0.5) / size;
      let quartz = 0;
      for (const [start, end, height, slope, phase] of veins) {
        if (u <= start || u >= end) continue;
        const center = height + slope * (u - start)
          + 0.012 * Math.sin(15 * u + phase)
          + 0.004 * Math.sin(39 * u + phase);
        const distance = Math.abs(v - center);
        const line = 1 - THREE.MathUtils.smoothstep(distance, 0.001, 0.004);
        const fade = THREE.MathUtils.smoothstep(Math.min(u - start, end - u), 0, 0.06);
        quartz = Math.max(quartz, line * fade);
      }

      const i = 4 * (y * size + x);
      pixels[i] = Math.round(227 + 18 * quartz);
      pixels[i + 1] = Math.round(211 + 28 * quartz);
      pixels[i + 2] = Math.round(185 + 38 * quartz);
      pixels[i + 3] = 255;
    }
  }

  // Die Linien bleiben in der Textur; Oberfläche und Kachelränder bleiben eben.
  const texture = new THREE.DataTexture(pixels, size, size, THREE.RGBAFormat);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.magFilter = THREE.LinearFilter;
  texture.minFilter = THREE.LinearMipmapLinearFilter;
  texture.generateMipmaps = true;
  texture.needsUpdate = true;
  return texture;
}
window.KLANGGARTEN_ASSETS.gartenkachel = createKlanggartenFloorTile;
})();

// ---- gartenmauer.js (createKlanggartenGardenWall) ----
(function () {
'use strict';
const THREE = window.THREE;
function createKlanggartenGardenWall(variant = 'a') {
  const hasReedBand = variant === 'b' || variant === 'B';
  const width = 4;
  const height = 4;
  const depth = 0.5;

  // Der Ursprung liegt mittig an der Unterkante.
  const geometry = new THREE.BoxGeometry(width, height, depth, 1, 10, 1);
  geometry.translate(0, height / 2, 0);

  const plaster = new THREE.MeshStandardMaterial({
    color: 0xd9cbb5,
    roughness: 0.95,
  });
  let material = plaster;

  if (hasReedBand) {
    const reedBand = new THREE.MeshStandardMaterial({
      color: 0x788260,
      roughness: 0.88,
    });
    material = [plaster, reedBand];

    // Das Band liegt bündig auf beiden Breitflächen, von y = 2,4 bis 2,8 m.
    // Die Stirnseiten bleiben durchgehend verputzt.
    const { index } = geometry;
    const { position, normal } = geometry.attributes;
    geometry.clearGroups();

    let start = 0;
    let previous = 0;

    for (let i = 0; i < index.count; i += 3) {
      const a = index.getX(i);
      const b = index.getX(i + 1);
      const c = index.getX(i + 2);
      const centerY = (position.getY(a) + position.getY(b) + position.getY(c)) / 3;
      const current = Math.abs(normal.getZ(a)) > 0.5 &&
        centerY > 2.4 && centerY < 2.8 ? 1 : 0;

      if (i === 0) {
        previous = current;
      } else if (current !== previous) {
        geometry.addGroup(start, i - start, previous);
        start = i;
        previous = current;
      }
    }

    geometry.addGroup(start, index.count - start, previous);
  }

  const wall = new THREE.Mesh(geometry, material);
  wall.name = 'Klanggarten – Gartenmauer';
  wall.castShadow = true;
  wall.receiveShadow = true;
  return wall;
}
window.KLANGGARTEN_ASSETS.gartenmauer = createKlanggartenGardenWall;
})();

// ---- resonanzring.js (createKlanggartenResonanceRing) ----
(function () {
'use strict';
const THREE = window.THREE;
function createKlanggartenResonanceRing(variant = 'a') {
  const ring = new THREE.Group();
  ring.name = 'Klanggarten – Resonanzring';

  // Den Ursprung auf die Lauffläche setzen (im Level: y = 0,20 m).
  // Die Einlage reicht von lokal y = −0,02 m bis y = 0.
  const outerRadius = 1.80;
  const rimInnerRadius = 1.62;
  const thickness = 0.02;
  const segments = 192;

  const brass = new THREE.MeshStandardMaterial({
    color: 0xb69859,
    metalness: 0.45,
    roughness: 0.55,
    side: THREE.DoubleSide,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -1,
  });

  function flatMaterial(color, offset = -1) {
    return new THREE.MeshBasicMaterial({
      color,
      polygonOffset: true,
      polygonOffsetFactor: offset,
      polygonOffsetUnits: offset,
    });
  }

  function addFlatMesh(parent, geometry, material, y = 0) {
    const mesh = new THREE.Mesh(geometry, material);
    mesh.rotation.x = -Math.PI / 2;
    mesh.position.y = y;
    parent.add(mesh);
    return mesh;
  }

  function addBand(inner, outer, material, y = 0, startAngle = 0) {
    return addFlatMesh(
      ring,
      new THREE.RingGeometry(inner, outer, segments, 1, startAngle),
      material,
      y,
    );
  }

  addBand(rimInnerRadius, outerRadius, brass);
  addBand(rimInnerRadius, outerRadius, brass, -thickness);

  for (const radius of [rimInnerRadius, outerRadius]) {
    const wall = new THREE.Mesh(
      new THREE.CylinderGeometry(radius, radius, thickness, segments, 1, true),
      brass,
    );
    wall.position.y = -thickness / 2;
    ring.add(wall);
  }

  if (variant === 'b') {
    // Schmale Hell-Dunkel-Facetten zeichnen die Riffelung bündig ins Messing.
    const positions = [];
    const colors = [];
    const inner = 1.645;
    const outer = 1.775;
    const pitch = (2 * Math.PI) / 144;
    const highlight = new THREE.Color(0xd3b578);
    const shadow = new THREE.Color(0x80683e);

    function addFacet(from, to, color) {
      const corners = [[inner, from], [outer, from], [outer, to], [inner, to]];
      for (const index of [0, 1, 2, 0, 2, 3]) {
        const [radius, angle] = corners[index];
        positions.push(radius * Math.cos(angle), 0, -radius * Math.sin(angle));
        colors.push(color.r, color.g, color.b);
      }
    }

    for (let i = 0; i < 144; i += 1) {
      const angle = i * pitch;
      addFacet(angle, angle + pitch * 0.12, highlight);
      addFacet(angle + pitch * 0.12, angle + pitch * 0.30, shadow);
    }

    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    geometry.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
    geometry.computeVertexNormals();

    const flutes = brass.clone();
    flutes.color.set(0xffffff);
    flutes.vertexColors = true;
    flutes.polygonOffsetFactor = flutes.polygonOffsetUnits = -2;
    ring.add(new THREE.Mesh(geometry, flutes));
  }

  addBand(1.565, rimInnerRadius, flatMaterial(0x38333d));
  addBand(1.577, 1.608, flatMaterial(0xffffff, -2));

  const track = addBand(1.41, 1.565, flatMaterial(0x514b55));
  const teamMaterial = flatMaterial(0xffffff, -2);
  const fill = addBand(1.41, 1.565, teamMaterial, 0, Math.PI / 2);

  const westSymbol = new THREE.Group();
  for (const z of [-0.12, 0.12]) {
    const stroke = addFlatMesh(westSymbol, new THREE.PlaneGeometry(0.62, 0.10), teamMaterial);
    stroke.position.z = z;
  }
  ring.add(westSymbol);

  const diamond = new THREE.Shape();
  diamond.moveTo(0, 0.35);
  diamond.lineTo(0.29, 0);
  diamond.lineTo(0, -0.35);
  diamond.lineTo(-0.29, 0);
  diamond.closePath();
  const eastSymbol = addFlatMesh(ring, new THREE.ShapeGeometry(diamond), teamMaterial);

  // fraction: Füllstand 0…1, bei Aktivierung steigend, beim Nachhall fallend.
  // Interaktion, Zeitmessung und Punktwertung bleiben in der Moduslogik.
  ring.userData.setState = ({
    phase = 'neutral',
    team = null,
    fraction = phase === 'active' ? 1 : 0,
  } = {}) => {
    const west = team === 'west';
    const east = team === 'east';
    const showTeam = (phase === 'activating' || phase === 'active') && (west || east);
    const amount = Number.isFinite(fraction) ? THREE.MathUtils.clamp(fraction, 0, 1) : 0;
    const filled = showTeam ? Math.ceil(amount * segments) : 0;

    track.visible = showTeam;
    fill.visible = filled > 0;
    westSymbol.visible = showTeam && west;
    eastSymbol.visible = showTeam && east;

    if (showTeam) teamMaterial.color.set(west ? 0x16787f : 0xc93482);
    // Jeder Sektor hat sechs Indizes. Vom Nordpunkt aus im Uhrzeigersinn füllen.
    fill.geometry.setDrawRange((segments - filled) * 6, filled * 6);
  };

  ring.userData.setState();
  return ring;
}
window.KLANGGARTEN_ASSETS.resonanzring = createKlanggartenResonanceRing;
})();

// ---- resonanzportal.js (createKlanggartenResonancePortal) ----
(function () {
'use strict';
const THREE = window.THREE;
function createKlanggartenResonancePortal(variant = 'a') {
  const portal = new THREE.Group();
  portal.name = 'KlanggartenResonancePortal';

  const sandstone = new THREE.MeshStandardMaterial({
    color: 0xcab99d,
    roughness: 0.86,
  });
  const shadowStone = new THREE.MeshStandardMaterial({
    color: 0xa39787,
    roughness: 0.82,
  });
  const bronze = new THREE.MeshStandardMaterial({
    color: 0x6e5840,
    metalness: 0.55,
    roughness: 0.58,
  });
  const fascia = new THREE.MeshStandardMaterial(
    variant === 'b'
      ? { color: 0x9891a5, metalness: 0.12, roughness: 0.78 }
      : { color: 0xb49653, metalness: 0.62, roughness: 0.49 },
  );

  function box(name, width, height, depth, x, baseY, z, material) {
    const mesh = new THREE.Mesh(
      new THREE.BoxGeometry(width, height, depth),
      material,
    );
    mesh.name = name;
    mesh.position.set(x, baseY + height / 2, z);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    portal.add(mesh);
  }

  // Lokal: 5,80 × 4,40 × 0,70 m, Standfläche bei y = 0.
  // Spannachse ist X; mit rotation.y = Math.PI / 2 verläuft sie in Nord-Süd-Richtung.
  const postWidth = 0.45;
  const clearWidth = 4.90;
  const postOffset = (clearWidth + postWidth) / 2;

  for (const side of [-1, 1]) {
    const x = side * postOffset;
    const label = side < 0 ? 'Left' : 'Right';

    box(`Plinth${label}`, postWidth, 0.20, 0.70, x, 0, 0, shadowStone);
    box(`Post${label}`, postWidth, 3.50, 0.60, x, 0.20, 0, sandstone);
    box(`Capital${label}`, postWidth, 0.20, 0.70, x, 3.70, 0, shadowStone);

    for (const face of [-1, 1]) {
      box('PostInlay', 0.045, 3.06, 0.012, x, 0.42, face * 0.302, bronze);
    }

    // Die Halter flankieren die 2,40 m breite Anzeige mit je 1 cm Spielraum.
    box(`DisplayBracket${label}`, 0.08, 0.09, 0.26, side * 1.25, 3.82, 0, bronze);
  }

  box('Lintel', 5.80, 0.42, 0.62, 0, 3.90, 0, sandstone);
  box('Coping', 5.80, 0.08, 0.70, 0, 4.32, 0, shadowStone);

  for (const face of [-1, 1]) {
    box('Fascia', 5.66, 0.26, 0.04, 0, 4.02, face * 0.32, fascia);
    for (const baseY of [4.04, 4.25]) {
      box('FasciaTrim', 5.52, 0.012, 0.010, 0, baseY, face * 0.342, bronze);
    }
  }

  // Bezugspunkt für die separate Taktanzeige: Mitte ihrer Unterkante.
  // Ihr 0,60 m hohes Gehäuse schließt oben bündig an den Sturz an.
  const displayMount = new THREE.Object3D();
  displayMount.name = 'RingDisplayMount';
  displayMount.position.set(0, 3.30, 0);
  portal.add(displayMount);

  return portal;
}
window.KLANGGARTEN_ASSETS.resonanzportal = createKlanggartenResonancePortal;
})();

// ---- taktanzeige.js (createKlanggartenRingDisplay) ----
(function () {
'use strict';
const THREE = window.THREE;
const SWEEP_SEGMENTS = 96;
const SECONDS_PER_ECHO = 4;
const COLORS = {
  west: 0x36b8b2,
  east: 0xef67c6,
  neutral: 0xffffff,
};
const DIGITS = [
  'abcdef', 'bc', 'abdeg', 'abcdg', 'bcfg',
  'acdfg', 'acdefg', 'abc', 'abcdefg', 'abcdfg',
];

/**
 * Taktanzeige, vor der Drehung 2,40 × 0,60 × 0,18 m.
 * Der Ursprung liegt mittig an der Unterkante. Die Standardplatzierung
 * gilt im Kartenkoordinatensystem: 3,30 m über der Lauffläche bei y = 0,20 m.
 *
 * Die Moduslogik aktualisiert die Anzeige über group.userData.setState:
 *   { phase: 'neutral' }
 *   { phase: 'activating', team: 'west' | 'east', progress: 0 … 1 }
 *   { phase: 'active', team: 'west' | 'east', remainingSeconds: 0 … 4 }
 */
function createKlanggartenRingDisplay(variant = 'a') {
  const group = new THREE.Group();
  group.name = 'Klanggarten Taktanzeige';
  group.position.y = 0.20 + 3.30;
  group.rotation.y = Math.PI / 2; // Die beiden Sichtflächen zeigen nach Ost und West.

  const brass = variant === 'b';
  const frame = new THREE.MeshStandardMaterial({
    color: brass ? 0xa78a53 : 0xd8c5a3,
    roughness: brass ? 0.56 : 0.88,
    metalness: brass ? 0.65 : 0,
  });
  const panel = new THREE.MeshStandardMaterial({
    color: 0x211f28,
    roughness: 0.9,
  });

  function box(width, height, depth, material, x, y) {
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(width, height, depth), material);
    mesh.position.set(x, y, 0);
    group.add(mesh);
  }

  box(2.40, 0.055, 0.18, frame, 0, 0.0275);
  box(2.40, 0.055, 0.18, frame, 0, 0.5725);
  box(0.055, 0.49, 0.18, frame, -1.1725, 0.30);
  box(0.055, 0.49, 0.18, frame, 1.1725, 0.30);
  box(2.29, 0.49, 0.174, panel, 0, 0.30);

  const ink = new THREE.MeshBasicMaterial({ color: COLORS.neutral, toneMapped: false });
  const outline = new THREE.RingGeometry(0.145, 0.165, SWEEP_SEGMENTS);
  const sweep = new THREE.CircleGeometry(0.145, SWEEP_SEGMENTS, Math.PI / 2);
  const stripe = new THREE.PlaneGeometry(0.25, 0.038);
  const diamond = new THREE.PlaneGeometry(0.15, 0.15);
  const horizontal = new THREE.PlaneGeometry(0.078, 0.016);
  const vertical = new THREE.PlaneGeometry(0.016, 0.076);
  const point = new THREE.CircleGeometry(0.012, 16);

  function mark(parent, geometry, x, y) {
    const mesh = new THREE.Mesh(geometry, ink);
    mesh.position.set(x, y, -0.001);
    parent.add(mesh);
    return mesh;
  }

  function makeDigit(parent, x) {
    const segments = {
      a: mark(parent, horizontal, x, 0.108),
      b: mark(parent, vertical, x + 0.05, 0.054),
      c: mark(parent, vertical, x + 0.05, -0.054),
      d: mark(parent, horizontal, x, -0.108),
      e: mark(parent, vertical, x - 0.05, -0.054),
      f: mark(parent, vertical, x - 0.05, 0.054),
      g: mark(parent, horizontal, x, 0),
    };
    return (value) => {
      for (const [segment, mesh] of Object.entries(segments)) {
        mesh.visible = DIGITS[value].includes(segment);
      }
    };
  }

  const faces = [0, Math.PI].map((angle) => {
    const face = new THREE.Group();
    face.rotation.y = angle;
    face.position.set(0, 0.30, angle === 0 ? 0.09 : -0.09);
    group.add(face);

    mark(face, outline, 0, 0);
    mark(face, sweep, 0, 0);

    const west = new THREE.Group();
    face.add(west);
    mark(west, stripe, -0.74, 0.043);
    mark(west, stripe, -0.74, -0.043);
    const east = mark(face, diamond, -0.74, 0);
    east.rotation.z = Math.PI / 4;

    const clock = new THREE.Group();
    face.add(clock);
    const units = makeDigit(clock, 0.64);
    mark(clock, point, 0.75, -0.108);
    const tenths = makeDigit(clock, 0.86);

    return { west, east, clock, units, tenths };
  });

  function clamp(value, max) {
    return Number.isFinite(value) ? THREE.MathUtils.clamp(value, 0, max) : 0;
  }

  group.userData.setState = ({
    phase = 'neutral',
    team = null,
    progress = 0,
    remainingSeconds = 0,
  } = {}) => {
    const hasTeam = team === 'west' || team === 'east';
    const activating = hasTeam && phase === 'activating';
    const active = hasTeam && phase === 'active';
    const remaining = clamp(remainingSeconds, SECONDS_PER_ECHO);
    const fill = active ? remaining / SECONDS_PER_ECHO : activating ? clamp(progress, 1) : 0;
    const showTeam = activating || active;

    ink.color.setHex(showTeam ? COLORS[team] : COLORS.neutral);
    sweep.setDrawRange(0, 3 * Math.round(fill * SWEEP_SEGMENTS));

    const time = Math.ceil(remaining * 10);
    for (const face of faces) {
      face.west.visible = showTeam && team === 'west';
      face.east.visible = showTeam && team === 'east';
      face.clock.visible = active;
      if (active) {
        face.units(Math.floor(time / 10));
        face.tenths(time % 10);
      }
    }
  };

  group.userData.setState();
  return group;
}
window.KLANGGARTEN_ASSETS.taktanzeige = createKlanggartenRingDisplay;
})();

// ---- schallsegel.js (createKlanggartenAcousticScreen) ----
(function () {
'use strict';
const THREE = window.THREE;
const WIDTH = 8;
const HEIGHT = 2.6;
const DEPTH = 0.65;

function createFaceMaterial(horizontal) {
  const textureWidth = 1024;
  const textureHeight = 384;
  const colors = new Uint8Array(textureWidth * textureHeight * 4);
  const heights = new Uint8Array(colors.length);

  const sandstone = [210, 191, 159];
  const brass = [164, 137, 87];
  const lavender = [151, 143, 161];
  const frameWidth = 0.14;
  const fieldInset = 0.175;
  const slatCount = horizontal ? 11 : 36;

  for (let y = 0; y < textureHeight; y++) {
    const v = ((y + 0.5) / textureHeight) * HEIGHT;

    for (let x = 0; x < textureWidth; x++) {
      const u = ((x + 0.5) / textureWidth) * WIDTH;
      const edgeDistance = Math.min(u, WIDTH - u, v, HEIGHT - v);
      const i = (y * textureWidth + x) * 4;

      let color = sandstone;
      let brightness = 1;
      let relief = 1;

      if (edgeDistance >= fieldInset) {
        const axis = horizontal ? v : u;
        const span = (horizontal ? HEIGHT : WIDTH) - 2 * fieldInset;
        const slat = ((axis - fieldInset) / span) * slatCount;
        const phase = slat - Math.floor(slat);
        const seamDistance = Math.min(phase, 1 - phase);
        const bevel = THREE.MathUtils.smoothstep(seamDistance, 0.035, 0.15);

        color = lavender;
        brightness = 0.68 + 0.32 * bevel;
        relief = 0.12 + 0.68 * bevel;
      } else if (edgeDistance >= frameWidth) {
        color = brass;
        relief = 0.88;
      }

      for (let channel = 0; channel < 3; channel++) {
        colors[i + channel] = Math.round(color[channel] * brightness);
        heights[i + channel] = Math.round(relief * 255);
      }
      colors[i + 3] = 255;
      heights[i + 3] = 255;
    }
  }

  function makeTexture(data, colorSpace) {
    const texture = new THREE.DataTexture(
      data, textureWidth, textureHeight, THREE.RGBAFormat
    );
    texture.colorSpace = colorSpace;
    texture.generateMipmaps = true;
    texture.minFilter = THREE.LinearMipmapLinearFilter;
    texture.magFilter = THREE.LinearFilter;
    texture.needsUpdate = true;
    return texture;
  }

  return new THREE.MeshStandardMaterial({
    map: makeTexture(colors, THREE.SRGBColorSpace),
    bumpMap: makeTexture(heights, THREE.NoColorSpace),
    bumpScale: 0.025,
    roughness: 0.82,
  });
}

function createKlanggartenAcousticScreen(variant = 'a') {
  const group = new THREE.Group();
  group.name = 'Klanggarten – Schallsegel';

  const edge = new THREE.MeshStandardMaterial({
    color: 0xd2bf9f,
    roughness: 0.9,
  });
  const face = createFaceMaterial(variant === 'b');

  // Das Relief liegt nur im Material: Beide Varianten bleiben geschlossene Quader.
  const screen = new THREE.Mesh(
    new THREE.BoxGeometry(WIDTH, HEIGHT, DEPTH),
    [edge, edge, edge, edge, face, face]
  );
  screen.name = 'Schallsegel – geschlossener Sichtschutz';
  screen.position.y = HEIGHT / 2;
  screen.castShadow = true;
  screen.receiveShadow = true;
  group.add(screen);

  return group;
}
window.KLANGGARTEN_ASSETS.schallsegel = createKlanggartenAcousticScreen;
})();

// ---- klangbank.js (createKlanggartenSoundBench) ----
(function () {
'use strict';
const THREE = window.THREE;
function createKlanggartenSoundBench(variant = 'a') {
  const bench = new THREE.Group();
  bench.name = 'Klangbank';

  // Ursprung: Mitte der Standfläche. X = Länge, Y = Höhe, Z = Tiefe.
  // Außenmaß und massiver Deckungskörper sind in beiden Varianten gleich.
  const sandstone = new THREE.MeshStandardMaterial({
    color: 0xd6c3a2,
    roughness: 0.92,
  });
  const lightStone = new THREE.MeshStandardMaterial({
    color: 0xe5d5b9,
    roughness: 0.85,
  });
  const lavenderStone = new THREE.MeshStandardMaterial({
    color: 0x89838e,
    roughness: 0.9,
  });
  const recessStone = new THREE.MeshStandardMaterial({
    color: 0x746755,
    roughness: 0.96,
  });

  function addMesh(parent, geometry, material, x = 0, y = 0, z = 0) {
    const mesh = new THREE.Mesh(geometry, material);
    mesh.position.set(x, y, z);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    parent.add(mesh);
    return mesh;
  }

  function addCourse(width, bottom, top, depth, material) {
    addMesh(
      bench,
      new THREE.BoxGeometry(width, top - bottom, depth),
      material,
      0,
      (bottom + top) / 2,
    );
  }

  addCourse(5.94, 0, 0.16, 1.20, lavenderStone);
  addCourse(5.78, 0.16, 1.39, 1.06, sandstone);
  addCourse(5.90, 1.39, 1.43, 1.14, lavenderStone);
  addCourse(6.00, 1.43, 1.55, 1.20, lightStone);

  const face = new THREE.Group();
  face.position.set(0, 0.82, 0.53);

  const panelWidth = 5.36;
  const panelHeight = 0.66;
  const backingDepth = 0.008;
  const panelDepth = 0.036;
  const halfWidth = panelWidth / 2;
  const halfHeight = panelHeight / 2;

  const panel = new THREE.Shape();
  panel.moveTo(-halfWidth, -halfHeight);
  panel.lineTo(halfWidth, -halfHeight);
  panel.lineTo(halfWidth, halfHeight);
  panel.lineTo(-halfWidth, halfHeight);
  panel.closePath();

  const rows = [-0.17, 0, 0.17];
  const brassInlays = [];

  if (variant === 'b') {
    for (let row = 0; row < rows.length; row += 1) {
      const count = row === 1 ? 10 : 9;

      for (let column = 0; column < count; column += 1) {
        const x = (column - (count - 1) / 2) * 0.48;
        const y = rows[row];

        const bore = new THREE.Path();
        bore.absarc(x, y, 0.052, 0, Math.PI * 2, true);
        bore.closePath();
        panel.holes.push(bore);

        const inlay = new THREE.Shape();
        inlay.absarc(x, y, 0.046, 0, Math.PI * 2, false);
        inlay.closePath();
        brassInlays.push(inlay);
      }
    }
  } else {
    const halfLength = 2.37;
    const halfGrooveWidth = 0.017;
    const segments = 96;

    for (let row = 0; row < rows.length; row += 1) {
      const groove = new THREE.Path();
      const waveY = (t) =>
        rows[row] + 0.045 * Math.sin(6 * Math.PI * t + row * 0.65);

      for (let i = 0; i <= segments; i += 1) {
        const t = i / segments;
        const x = (2 * t - 1) * halfLength;
        const y = waveY(t) + halfGrooveWidth;
        if (i === 0) groove.moveTo(x, y);
        else groove.lineTo(x, y);
      }

      for (let i = segments; i >= 0; i -= 1) {
        const t = i / segments;
        groove.lineTo((2 * t - 1) * halfLength, waveY(t) - halfGrooveWidth);
      }

      groove.closePath();
      panel.holes.push(groove);
    }
  }

  // Die Aussparungen reichen bis zur dunkleren Steinrücklage.
  addMesh(
    face,
    new THREE.BoxGeometry(panelWidth, panelHeight, backingDepth),
    recessStone,
    0,
    0,
    backingDepth / 2,
  );
  addMesh(
    face,
    new THREE.ExtrudeGeometry(panel, {
      depth: panelDepth,
      bevelEnabled: false,
      curveSegments: 12,
    }),
    [lightStone, sandstone],
    0,
    0,
    backingDepth,
  );

  if (brassInlays.length > 0) {
    const brass = new THREE.MeshStandardMaterial({
      color: 0xb5904f,
      metalness: 0.72,
      roughness: 0.49,
    });
    const inlayDepth = 0.018;
    const inset = 0.002;

    addMesh(
      face,
      new THREE.ExtrudeGeometry(brassInlays, {
        depth: inlayDepth,
        bevelEnabled: false,
        curveSegments: 12,
      }),
      brass,
      0,
      0,
      backingDepth + panelDepth - inlayDepth - inset,
    );
  }

  const oppositeFace = face.clone();
  oppositeFace.position.z = -face.position.z;
  oppositeFace.rotation.y = Math.PI;
  bench.add(face, oppositeFace);

  return bench;
}
window.KLANGGARTEN_ASSETS.klangbank = createKlanggartenSoundBench;
})();

// ---- spawnblende.js (createKlanggartenSpawnScreen) ----
(function () {
'use strict';
const THREE = window.THREE;
/**
 * Geschlossene Spawn-Blende für Level 12 „Klanggarten“.
 * Lokale Maße: 9 × 3 × 0,65 m (X × Y × Z), Ursprung mittig an der Unterkante.
 * Im Level um Y um 90° drehen und bei x = ±24 m, y = 0,20 m, z = 0
 * platzieren. Die Blende reicht dann von z = −4,50 m bis z = +4,50 m.
 */
function createKlanggartenSpawnScreen(variant = 'a') {
  const isEast = variant === 'b';
  const width = 9;
  const height = 3;
  const depth = 0.65;

  const screen = new THREE.Group();
  screen.name = 'Klanggarten: Spawn-Blende';

  const sandstone = new THREE.MeshStandardMaterial({
    color: 0xd9c6a6,
    roughness: 0.91,
  });
  const lavenderGray = new THREE.MeshStandardMaterial({
    color: 0xa39ba6,
    roughness: 0.88,
  });

  // Ein durchgehender, blickdichter Körper ohne seitliche Anbauten.
  // Reihenfolge der Box-Materialien: +X, −X, +Y, −Y, +Z, −Z.
  const body = new THREE.Mesh(
    new THREE.BoxGeometry(width, height, depth),
    [lavenderGray, lavenderGray, lavenderGray, sandstone, sandstone, sandstone],
  );
  body.name = 'Geschlossener Sichtschutz';
  body.position.y = height / 2;
  body.castShadow = true;
  body.receiveShadow = true;
  screen.add(body);

  // Bündige Einlagen: Der Tiefenversatz verhindert Flimmern, ohne die
  // Geometrie über die Außenflächen der Blende hinausragen zu lassen.
  const inlay = new THREE.MeshStandardMaterial({
    color: isEast ? 0xb82d78 : 0x17636a,
    roughness: 0.76,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -1,
  });

  const markParts = [];
  if (isEast) {
    const diamond = new THREE.Shape();
    diamond.moveTo(0, 0.58);
    diamond.lineTo(-0.58, 0);
    diamond.lineTo(0, -0.58);
    diamond.lineTo(0.58, 0);
    diamond.closePath();
    markParts.push({ geometry: new THREE.ShapeGeometry(diamond), y: 0 });
  } else {
    const stroke = new THREE.PlaneGeometry(1.40, 0.19);
    markParts.push(
      { geometry: stroke, y: 0.23 },
      { geometry: stroke, y: -0.23 },
    );
  }

  for (const side of [1, -1]) {
    const mark = new THREE.Group();
    mark.name = isEast ? 'Magentafarbene Raute' : 'Petrolfarbener Doppelstrich';
    mark.position.set(0, height / 2, side * depth / 2);
    mark.rotation.y = side === 1 ? 0 : Math.PI;

    for (const { geometry, y } of markParts) {
      const part = new THREE.Mesh(geometry, inlay);
      part.position.y = y;
      part.receiveShadow = true;
      mark.add(part);
    }

    screen.add(mark);
  }

  return screen;
}
window.KLANGGARTEN_ASSETS.spawnblende = createKlanggartenSpawnScreen;
})();

// ---- spawnmarke.js (createKlanggartenSpawnMarker) ----
(function () {
'use strict';
const THREE = window.THREE;
function createKlanggartenSpawnMarker(variant = 'a') {
  const width = 0.8;
  const height = 0.02;
  const depth = 0.8;
  const isDiamond = variant === 'b';

  const marker = new THREE.Group();
  marker.name = 'KlanggartenSpawnMarker';

  // Die Oberseite liegt lokal bei y = 0. Für den bündigen Einbau
  // die Gruppe auf Höhe der Lauffläche platzieren (im Level: y = 0,20 m).
  const stoneMaterial = new THREE.MeshStandardMaterial({
    color: 0xd8c8ad,
    roughness: 0.88,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -1,
  });

  const base = new THREE.Mesh(
    new THREE.BoxGeometry(width, height, depth),
    stoneMaterial,
  );
  base.name = 'Sandsteineinlage';
  base.position.y = -height / 2;
  base.receiveShadow = true;
  marker.add(base);

  // Das Zeichen liegt auf derselben Höhe wie der Stein. Der stärkere
  // Tiefenversatz hält es sichtbar, ohne die Einlage zu erhöhen.
  const symbolMaterial = new THREE.MeshStandardMaterial({
    color: isDiamond ? 0x9e216b : 0x005e63,
    roughness: 0.78,
    polygonOffset: true,
    polygonOffsetFactor: -2,
    polygonOffsetUnits: -2,
  });

  function addSymbol(geometry, name, x = 0) {
    const symbol = new THREE.Mesh(geometry, symbolMaterial);
    symbol.name = name;
    symbol.rotation.x = -Math.PI / 2;
    symbol.position.x = x;
    symbol.receiveShadow = true;
    marker.add(symbol);
  }

  if (isDiamond) {
    const halfDiagonal = 0.28;
    const diamond = new THREE.Shape();
    diamond.moveTo(0, halfDiagonal);
    diamond.lineTo(-halfDiagonal, 0);
    diamond.lineTo(0, -halfDiagonal);
    diamond.lineTo(halfDiagonal, 0);
    diamond.closePath();

    addSymbol(new THREE.ShapeGeometry(diamond), 'Raute');
  } else {
    const stripe = new THREE.PlaneGeometry(0.1, 0.5);
    addSymbol(stripe, 'DoppelstrichLinks', -0.11);
    addSymbol(stripe, 'DoppelstrichRechts', 0.11);
  }

  return marker;
}
window.KLANGGARTEN_ASSETS.spawnmarke = createKlanggartenSpawnMarker;
})();

// ---- faecherharfe.js (createKlanggartenFanHarp) ----
(function () {
'use strict';
const THREE = window.THREE;
/**
 * Fächerharfe — 6,00 × 2,60 × 0,60 m (Breite × Höhe × Tiefe).
 * Ursprung: mittig an der rückseitigen Unterkante. Die Schauseite zeigt nach +Z.
 * An der Nordwand sitzt der Ursprung 2,80 m über der Lauffläche.
 */
function createKlanggartenFanHarp(variant = 'a') {
  const harp = new THREE.Group();
  harp.name = 'Klanggarten – Fächerharfe';

  const stone = new THREE.MeshStandardMaterial({
    color: 0xe1cda7,
    roughness: 0.82,
  });
  const brass = new THREE.MeshStandardMaterial({
    color: 0xb79858,
    metalness: 0.62,
    roughness: 0.46,
  });
  const hardware = new THREE.MeshStandardMaterial({
    color: 0x746d7d,
    metalness: 0.35,
    roughness: 0.64,
  });
  const stringMaterial = new THREE.MeshStandardMaterial({
    color: 0xf1d897,
    metalness: 0.48,
    roughness: 0.36,
  });

  function addMesh(name, geometry, material, x = 0, y = 0, z = 0, shadows = true) {
    const mesh = new THREE.Mesh(geometry, material);
    mesh.name = name;
    mesh.position.set(x, y, z);
    mesh.castShadow = shadows;
    mesh.receiveShadow = shadows;
    harp.add(mesh);
    return mesh;
  }

  function addRelief(name, shape, material, back, front) {
    return addMesh(
      name,
      new THREE.ExtrudeGeometry(shape, {
        depth: front - back,
        bevelEnabled: false,
        curveSegments: 48,
      }),
      material,
      0,
      0,
      back,
    );
  }

  const frame = new THREE.Shape();
  frame.moveTo(-3, 1.77);
  frame.quadraticCurveTo(0, 3.43, 3, 1.77);
  frame.lineTo(0.52, 0);
  frame.lineTo(-0.52, 0);
  frame.closePath();

  const opening = new THREE.Path();
  opening.moveTo(-0.4, 0.22);
  opening.lineTo(0.4, 0.22);
  opening.lineTo(2.68, 1.66);
  opening.quadraticCurveTo(0, 3.14, -2.68, 1.66);
  opening.closePath();
  frame.holes.push(opening);
  addRelief('Sandsteinrahmen', frame, stone, 0.16, 0.455);

  const rim = new THREE.Shape();
  rim.moveTo(-2.9, 1.80);
  rim.quadraticCurveTo(0, 3.34, 2.9, 1.80);
  rim.lineTo(2.9, 1.74);
  rim.quadraticCurveTo(0, 3.28, -2.9, 1.74);
  rim.closePath();
  addRelief('Messingkante am Fächerbogen', rim, brass, 0.455, 0.48);

  const bridge = new THREE.Shape();
  bridge.moveTo(-0.59, 0.11);
  bridge.lineTo(-0.65, 0.27);
  bridge.quadraticCurveTo(0, 0.41, 0.65, 0.27);
  bridge.lineTo(0.59, 0.11);
  bridge.closePath();
  addRelief('Saitensteg', bridge, brass, 0.435, 0.52);

  addMesh(
    'Unterer Messingbeschlag',
    new THREE.BoxGeometry(0.82, 0.08, 0.145),
    brass,
    0,
    0.068,
    0.5275,
  );

  const wallPlate = new THREE.BoxGeometry(0.32, 0.32, 0.045);
  const wallSpacer = new THREE.BoxGeometry(0.16, 0.16, 0.135);
  for (const side of [-1, 1]) {
    const x = side * 1.16;
    addMesh('Wandplatte', wallPlate, hardware, x, 0.55, 0.0225);
    addMesh('Wandhalter', wallSpacer, hardware, x, 0.55, 0.1075);
  }

  const pinGeometry = new THREE.CylinderGeometry(0.028, 0.028, 0.09, 12);
  const eyeletGeometry = new THREE.CylinderGeometry(0.022, 0.022, 0.034, 12);
  const stringGeometry = new THREE.CylinderGeometry(0.008, 0.008, 1, 8);
  const up = new THREE.Vector3(0, 1, 0);
  const direction = new THREE.Vector3();
  const stringCount = 12;
  const paired = variant === 'b';

  for (let i = 0; i < stringCount; i += 1) {
    // Beide Varianten haben dieselben äußersten Saiten und dieselben Beschläge.
    const t = paired
      ? -1 + 0.368 * Math.floor(i / 2) + 0.16 * (i % 2)
      : -1 + (2 * i) / (stringCount - 1);

    const upperX = 2.38 * t;
    const upperY = 2.455 - 0.74 * (upperX / 2.68) ** 2;
    const lowerX = 0.51 * t;
    const lowerY = 0.265 - 0.025 * t * t;
    const stringZ = 0.532;

    const pin = addMesh('Stimmwirbel', pinGeometry, brass, upperX, upperY, 0.50);
    pin.rotation.x = Math.PI / 2;

    const eyelet = addMesh('Saitenöse', eyeletGeometry, hardware, lowerX, lowerY, 0.537);
    eyelet.rotation.x = Math.PI / 2;

    direction.set(upperX - lowerX, upperY - lowerY, 0);
    const length = direction.length();
    const string = addMesh(
      `Saite ${i + 1}`,
      stringGeometry,
      stringMaterial,
      (lowerX + upperX) / 2,
      (lowerY + upperY) / 2,
      stringZ,
      false,
    );
    string.scale.y = length;
    string.quaternion.setFromUnitVectors(up, direction.divideScalar(length));
  }

  return harp;
}
window.KLANGGARTEN_ASSETS.faecherharfe = createKlanggartenFanHarp;
})();

// ---- bronzering.js (createKlanggartenBronzeRing) ----
(function () {
'use strict';
const THREE = window.THREE;
const WIDTH = 4.80;
const HEIGHT = 2.80;
const DEPTH = 0.55;
const BACK = 0.12;
const NOTCH_COUNT = 40;
const STEPS_PER_NOTCH = 12;
const NOTCH_DEPTH = 0.028;

// Profilpunkt: Radiusfaktor, Tiefe, Kerbentiefe als Anteil, Material bis zum nächsten Punkt.
// Materialien: 0 = dunkle Bronze, 1 = polierte Kante, 2 = Patina.
const OUTER_PROFILE = [
  [0.970, BACK, 0, 2],
  [0.991, 0.147, 0, 1],
  [1.000, 0.183],
  [1.000, 0.483],
  [0.993, 0.519, 0, 1],
  [0.977, 0.542, 0, 1],
  [0.958, DEPTH],
];

const GROOVED_FACE = [
  [0.937, DEPTH, 0, 1],
  [0.929, 0.537, 0, 2],
  [0.917, 0.537, 0, 1],
  [0.909, DEPTH],
  [0.866, DEPTH, 0, 1],
  [0.858, 0.534, 0, 2],
  [0.844, 0.534, 0, 1],
  [0.836, DEPTH],
  [0.792, DEPTH, 0, 1],
  [0.784, 0.537, 0, 2],
  [0.772, 0.537, 0, 1],
  [0.764, DEPTH],
];

const NOTCHED_FACE = [
  [0.940, DEPTH],
  [0.919, DEPTH, 0.5],
  [0.897, DEPTH, 1],
  [0.766, DEPTH, 1],
  [0.744, DEPTH, 0.5],
  [0.724, DEPTH],
];

const INNER_PROFILE = [
  [0.713, DEPTH, 0, 1],
  [0.695, 0.536, 0, 1],
  [0.681, 0.509],
  [0.675, 0.474],
  [0.675, 0.181, 0, 2],
  [0.686, 0.147, 0, 2],
  [0.707, BACK, 0, 2],
];

function notchWeight(step) {
  const phase = step % STEPS_PER_NOTCH;
  const distance = Math.min(phase, STEPS_PER_NOTCH - phase);
  const t = THREE.MathUtils.clamp((distance - 1) / 3, 0, 1);
  return 1 - t * t * (3 - 2 * t);
}

function createRingGeometry(notched) {
  const profile = [
    ...OUTER_PROFILE,
    ...(notched ? NOTCHED_FACE : GROOVED_FACE),
    ...INNER_PROFILE,
  ];
  const segments = notched ? NOTCH_COUNT * STEPS_PER_NOTCH : 160;
  const rx = WIDTH / 2;
  const ry = HEIGHT / 2;
  const positions = [];
  const indices = [];
  const geometry = new THREE.BufferGeometry();
  const angles = Array.from({ length: segments }, (_, step) => {
    const angle = (step / segments) * Math.PI * 2;
    return [
      Math.cos(angle),
      Math.sin(angle),
      notched ? notchWeight(step) * NOTCH_DEPTH : 0,
    ];
  });

  function appendLoop([radius, depth, notch = 0]) {
    for (const [cos, sin, recess] of angles) {
      positions.push(rx * radius * cos, ry + ry * radius * sin, depth - notch * recess);
    }
  }

  for (let strip = 0; strip < profile.length; strip += 1) {
    const current = profile[strip];
    const next = profile[(strip + 1) % profile.length];
    const materialIndex = current[3] ?? 0;
    const vertexStart = positions.length / 3;
    const indexStart = indices.length;

    // Getrennte Streifen halten die Profilkanten scharf; der Umfang bleibt glatt.
    appendLoop(current);
    appendLoop(next);

    for (let step = 0; step < segments; step += 1) {
      const a = vertexStart + step;
      const b = vertexStart + ((step + 1) % segments);
      const c = b + segments;
      const d = a + segments;
      indices.push(a, b, c, a, c, d);
    }

    const count = indices.length - indexStart;
    const previousGroup = geometry.groups[geometry.groups.length - 1];
    if (previousGroup?.materialIndex === materialIndex) {
      previousGroup.count += count;
    } else {
      geometry.addGroup(indexStart, count, materialIndex);
    }
  }

  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  geometry.computeBoundingBox();
  geometry.computeBoundingSphere();
  return geometry;
}

/**
 * Südlandmarke mit Unterkante bei lokal y = 0, Wandfläche bei z = 0
 * und Sichtseite in Richtung +Z. Für die Südwand um Y um π drehen
 * und die Gruppe 2,80 m über der Lauffläche platzieren.
 */
function createKlanggartenBronzeRing(variant = 'a') {
  const notched = variant === 'b' || variant === 'B';
  const group = new THREE.Group();
  group.name = 'Klanggarten – Bronzering';

  const bronze = new THREE.MeshStandardMaterial({
    color: 0x674333,
    metalness: 0.65,
    roughness: 0.46,
  });
  const polishedBronze = new THREE.MeshStandardMaterial({
    color: 0x916647,
    metalness: 0.72,
    roughness: 0.34,
  });
  const patina = new THREE.MeshStandardMaterial({
    color: 0x382e28,
    metalness: 0.48,
    roughness: 0.69,
  });

  const ring = new THREE.Mesh(
    createRingGeometry(notched),
    [bronze, polishedBronze, patina],
  );
  ring.name = notched ? 'Bronzering – radiale Kerben' : 'Bronzering – konzentrische Rillen';
  ring.castShadow = true;
  ring.receiveShadow = true;
  group.add(ring);

  const mountDepth = BACK + 0.025;
  const mountGeometry = new THREE.BoxGeometry(0.28, 0.18, mountDepth);
  for (const x of [-1.46, 1.46]) {
    for (const y of [-0.72, 0.72]) {
      const mount = new THREE.Mesh(mountGeometry, patina);
      mount.name = 'Wandhalterung';
      mount.position.set(x, HEIGHT / 2 + y, mountDepth / 2);
      mount.castShadow = true;
      mount.receiveShadow = true;
      group.add(mount);
    }
  }

  return group;
}
window.KLANGGARTEN_ASSETS.bronzering = createKlanggartenBronzeRing;
})();

// ---- stimmgabel.js (createKlanggartenTuningFork) ----
(function () {
'use strict';
const THREE = window.THREE;
function createKlanggartenTuningFork(variant = 'a') {
  const group = new THREE.Group();
  group.name = 'Klanggarten – Stimmgabel';

  // Lokal: X = Breite, Y = Höhe, Z = Tiefe. Y = 0 liegt auf dem Portalscheitel.
  const mountMaterial = new THREE.MeshStandardMaterial({
    color: 0x67616e,
    metalness: 0.18,
    roughness: 0.82,
  });
  const stemMaterial = new THREE.MeshStandardMaterial({
    color: 0x9e855a,
    metalness: 0.58,
    roughness: 0.48,
  });
  const forkMaterial = new THREE.MeshStandardMaterial(
    variant === 'b'
      ? { color: 0x788575, metalness: 0.35, roughness: 0.85 }
      : { color: 0xd9c594, metalness: 0.72, roughness: 0.24 },
  );

  function addMesh(name, geometry, material, y) {
    const mesh = new THREE.Mesh(geometry, material);
    mesh.name = name;
    mesh.position.y = y;
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    group.add(mesh);
  }

  addMesh(
    'Montagefuß',
    new THREE.BoxGeometry(0.76, 0.14, 0.55),
    mountMaterial,
    0.07,
  );
  addMesh(
    'Sockelkragen',
    new THREE.BoxGeometry(0.49, 0.10, 0.40),
    stemMaterial,
    0.18,
  );
  addMesh(
    'Schaft',
    new THREE.BoxGeometry(0.28, 0.42, 0.27),
    stemMaterial,
    0.41,
  );

  // Beide Zinken und der gerundete Bügel bilden ein durchgehendes Profil.
  const profile = new THREE.Shape();
  profile.moveTo(-1.00, 2.34);
  profile.lineTo(-1.00, 1.34);
  profile.bezierCurveTo(-1.00, 0.83, -0.64, 0.47, 0, 0.47);
  profile.bezierCurveTo(0.64, 0.47, 1.00, 0.83, 1.00, 1.34);
  profile.lineTo(1.00, 2.34);
  profile.quadraticCurveTo(1.00, 2.40, 0.94, 2.40);
  profile.lineTo(0.70, 2.40);
  profile.quadraticCurveTo(0.64, 2.40, 0.64, 2.34);
  profile.lineTo(0.64, 1.34);
  profile.bezierCurveTo(0.64, 1.02, 0.43, 0.82, 0, 0.82);
  profile.bezierCurveTo(-0.43, 0.82, -0.64, 1.02, -0.64, 1.34);
  profile.lineTo(-0.64, 2.34);
  profile.quadraticCurveTo(-0.64, 2.40, -0.70, 2.40);
  profile.lineTo(-0.94, 2.40);
  profile.quadraticCurveTo(-1.00, 2.40, -1.00, 2.34);
  profile.closePath();

  const geometry = new THREE.ExtrudeGeometry(profile, {
    depth: 0.30,
    steps: 1,
    curveSegments: 16,
    bevelEnabled: true,
    bevelThickness: 0.03,
    bevelSize: 0.025,
    bevelSegments: 3,
  });

  // Die Fase ist in den Zielmaßen enthalten. Der Fuß bestimmt die Gesamttiefe.
  geometry.computeBoundingBox();
  const bounds = geometry.boundingBox;
  const size = bounds.getSize(new THREE.Vector3());
  const center = bounds.getCenter(new THREE.Vector3());
  geometry.translate(-center.x, -bounds.min.y, -center.z);
  geometry.scale(2.00 / size.x, (2.40 - 0.47) / size.y, 0.36 / size.z);

  addMesh('Stimmgabelbügel mit Zinken', geometry, forkMaterial, 0.47);

  return group;
}
window.KLANGGARTEN_ASSETS.stimmgabel = createKlanggartenTuningFork;
})();

// ---- leitband.js (createKlanggartenWayfindingBand) ----
(function () {
'use strict';
const THREE = window.THREE;
function createKlanggartenWayfindingBand(variant = 'a') {
  const halfWidth = 2;
  const halfDepth = 0.175;
  const bottom = -0.01;
  const stone = new THREE.Color(0x625d69);
  const brass = new THREE.Color(0xe2c58b);

  const positions = [];
  const colors = [];
  const indices = [];

  function quad(a, b, c, d, color) {
    const first = positions.length / 3;
    positions.push(...a, ...b, ...c, ...d);
    for (let i = 0; i < 4; i++) {
      colors.push(color.r, color.g, color.b);
    }
    indices.push(first, first + 1, first + 2, first, first + 2, first + 3);
  }

  // Der Ursprung liegt auf der Oberseite: y entspricht der Bodenhöhe.
  function surface(x0, x1, z0, z1, color) {
    quad([x0, 0, z0], [x0, 0, z1], [x1, 0, z1], [x1, 0, z0], color);
  }

  const rows = variant === 'b'
    ? [-0.095, 0, 0.095].map((z, row) => ({
        z,
        width: 0.042,
        spans: Array.from({ length: 4 }, (_, i) => {
          const start = -1.555 + (row - 1) * 0.20 + i * 0.82;
          return [start, start + 0.65];
        }),
      }))
    : [-0.066, 0.066].map((z) => ({
        z,
        width: 0.048,
        spans: [[-1.80, 1.80]],
      }));

  // Stein und Messing teilen sich die Oberfläche ohne überlappende Flächen.
  let zCursor = -halfDepth;
  for (const { z, width, spans } of rows) {
    const z0 = z - width / 2;
    const z1 = z + width / 2;
    surface(-halfWidth, halfWidth, zCursor, z0, stone);

    let xCursor = -halfWidth;
    for (const [x0, x1] of spans) {
      surface(xCursor, x0, z0, z1, stone);
      surface(x0, x1, z0, z1, brass);
      xCursor = x1;
    }
    surface(xCursor, halfWidth, z0, z1, stone);
    zCursor = z1;
  }
  surface(-halfWidth, halfWidth, zCursor, halfDepth, stone);

  const lbn = [-halfWidth, bottom, -halfDepth];
  const lbf = [-halfWidth, bottom, halfDepth];
  const rbn = [halfWidth, bottom, -halfDepth];
  const rbf = [halfWidth, bottom, halfDepth];
  const ltn = [-halfWidth, 0, -halfDepth];
  const ltf = [-halfWidth, 0, halfDepth];
  const rtn = [halfWidth, 0, -halfDepth];
  const rtf = [halfWidth, 0, halfDepth];

  quad(lbf, lbn, rbn, rbf, stone);
  quad(rbn, lbn, ltn, rtn, stone);
  quad(lbf, rbf, rtf, ltf, stone);
  quad(lbn, lbf, ltf, ltn, stone);
  quad(rbf, rbn, rtn, rtf, stone);

  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geometry.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();

  const material = new THREE.MeshStandardMaterial({
    vertexColors: true,
    roughness: 0.78,
    metalness: 0.08,
    // Hält die bündige Einlage auch auf einer durchgehenden Bodenkachel sichtbar.
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -1,
  });

  const mesh = new THREE.Mesh(geometry, material);
  mesh.name = 'KLANGGARTEN – Leitband';
  mesh.receiveShadow = true;
  return mesh;
}
window.KLANGGARTEN_ASSETS.leitband = createKlanggartenWayfindingBand;
})();

// ---- partiturtafel.js (createKlanggartenScoreboard) ----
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

const RINGS = [
  ['north', 'NORD'],
  ['center', 'MITTE'],
  ['south', 'SÜD'],
];

const TEAMS = {
  west: { color: '#55d4c6', labelKey: 'models.partiturtafel.team.west', de: 'WEST' },
  east: { color: '#f689c5', labelKey: 'models.partiturtafel.team.east', de: 'OST' },
};

function teamLabel(team) {
  return i18nT(TEAMS[team].labelKey, null, TEAMS[team].de);
}

const WIDTH = 1024;
const HEIGHT = 320;
const ECHO_SECONDS = 4;
const FULL_CIRCLE = Math.PI * 2;

function teamOf(value) {
  return value === 'west' || value === 'east' ? value : null;
}

function clampNumber(value, max) {
  return Number.isFinite(value) ? Math.max(0, Math.min(max, value)) : 0;
}

function scoreOf(value) {
  return Number.isSafeInteger(value) && value >= 0 ? value : 0;
}

function readRing(state) {
  const echoTeam = teamOf(state?.echo?.team);
  const seconds = clampNumber(state?.echo?.remainingSeconds, ECHO_SECONDS);
  const activationTeam = teamOf(state?.activation?.team);

  return {
    echo: echoTeam && seconds > 0 ? { team: echoTeam, seconds } : null,
    activation: activationTeam
      ? { team: activationTeam, progress: clampNumber(state.activation.progress, 1) }
      : null,
    contested: state?.contested === true,
  };
}

function text(ctx, value, x, y, options = {}) {
  const {
    size = 18,
    color = '#ece9e3',
    align = 'left',
    mono = false,
    maxWidth = WIDTH,
  } = options;

  ctx.font = `700 ${size}px ${mono ? 'monospace' : 'system-ui, sans-serif'}`;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.fillStyle = color;
  ctx.fillText(value, x, y, maxWidth);
}

function teamMark(ctx, team, x, y, size) {
  ctx.strokeStyle = TEAMS[team].color;
  ctx.fillStyle = TEAMS[team].color;

  if (team === 'west') {
    const width = size * 0.19;
    ctx.fillRect(x - size * 0.29, y - size * 0.45, width, size * 0.9);
    ctx.fillRect(x + size * 0.10, y - size * 0.45, width, size * 0.9);
    return;
  }

  const h = size * 0.44;
  ctx.lineWidth = Math.max(1.5, size * 0.12);
  ctx.beginPath();
  ctx.moveTo(x, y - h);
  ctx.lineTo(x + h, y);
  ctx.lineTo(x, y + h);
  ctx.lineTo(x - h, y);
  ctx.closePath();
  ctx.stroke();
}

function drawScore(ctx, team, x, score) {
  ctx.fillStyle = '#24212c';
  ctx.fillRect(x, 16, 300, 86);
  ctx.fillStyle = TEAMS[team].color;
  ctx.fillRect(x, 16, 300, 3);

  teamMark(ctx, team, x + 34, 59, 32);
  text(ctx, teamLabel(team), x + 65, 60, { size: 24 });
  text(ctx, String(score), x + 278, 60, {
    size: 48,
    align: 'right',
    mono: true,
    maxWidth: 152,
  });
}

function drawRingDial(ctx, x, y, team, fraction) {
  const start = -Math.PI / 2;

  if (team) {
    ctx.fillStyle = '#383441';
    ctx.beginPath();
    ctx.arc(x, y, 31, 0, FULL_CIRCLE);
    ctx.fill();

    if (fraction > 0) {
      ctx.fillStyle = TEAMS[team].color;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.arc(x, y, 31, start, start + FULL_CIRCLE * fraction);
      ctx.closePath();
      ctx.fill();
    }

    ctx.fillStyle = '#24212c';
    ctx.beginPath();
    ctx.arc(x, y, 17, 0, FULL_CIRCLE);
    ctx.fill();
    teamMark(ctx, team, x, y, 19);
  }

  ctx.strokeStyle = team ? '#a8a2b0' : '#ffffff';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(x, y, 32, 0, FULL_CIRCLE);
  ctx.stroke();
}

function drawRing(ctx, ringKey, ringDe, x, state) {
  const { echo, activation, contested } = state;
  const team = echo?.team ?? activation?.team;
  const fraction = echo ? echo.seconds / ECHO_SECONDS : (activation?.progress ?? 0);
  const label = i18nT(`models.partiturtafel.ring.${ringKey}`, null, ringDe);

  ctx.fillStyle = '#24212c';
  ctx.fillRect(x, 118, 320, 182);
  ctx.fillStyle = '#4c4558';
  ctx.fillRect(x + 16, 163, 288, 1);

  text(ctx, label, x + 16, 143, { size: 20 });
  if (contested) {
    text(ctx, i18nT('models.partiturtafel.contested', null, 'UMKÄMPFT'), x + 304, 143, {
      size: 14,
      color: '#f1cc91',
      align: 'right',
    });
  }

  drawRingDial(ctx, x + 53, 212, team, fraction);
  text(ctx, echo
    ? i18nT('models.partiturtafel.echo', null, 'NACHHALL')
    : activation
      ? i18nT('models.partiturtafel.activation', null, 'AKTIVIERUNG')
      : i18nT('models.partiturtafel.neutral', null, 'NEUTRAL'),
    x + 104, 193, { size: 15, color: '#c6bfce' });

  if (echo) {
    const seconds = Math.ceil(echo.seconds * 10) / 10;
    text(ctx, `${seconds.toFixed(1).replace('.', ',')} s`, x + 104, 224, {
      size: 31,
      mono: true,
    });
  } else {
    text(ctx, activation ? teamLabel(activation.team) : '—', x + 104, 224, {
      size: 27,
    });
  }

  // Bei einer Überschreibung bleiben laufender Nachhall und neuer Fortschritt sichtbar.
  if (activation) {
    const color = TEAMS[activation.team].color;
    const percent = Math.floor(activation.progress * 100);
    teamMark(ctx, activation.team, x + 24, 273, 15);

    ctx.fillStyle = '#484252';
    ctx.fillRect(x + 43, 270, 205, 6);
    ctx.fillStyle = color;
    ctx.fillRect(x + 43, 270, 205 * activation.progress, 6);
    text(ctx, `${percent} %`, x + 304, 273, {
      size: 15,
      align: 'right',
      mono: true,
    });
  }
}

/**
 * Partiturtafel, 3,40 × 1,20 × 0,20 m. Ursprung mittig an der Unterkante,
 * Rückseite bei z = −0,10 m, Anzeige nach +Z. A: hell, B: dunkel.
 *
 * group.userData.setState({ score, rings }) übernimmt einen vollständigen
 * Anzeigestand. score = { west, east }; rings = { north, center, south }.
 * Pro Ring sind echo = { team, remainingSeconds },
 * activation = { team, progress } und contested (boolean) optional.
 * team ist 'west' oder 'east', progress liegt zwischen 0 und 1.
 * Fehlende Einträge werden neutral bzw. als 0 angezeigt. Die Moduslogik
 * liefert Restzeit und Fortschritt; das Modul führt keine eigene Uhr.
 *
 * group.userData.dispose() gibt die Ressourcen der Tafel frei.
 */
function createKlanggartenScoreboard(variant = 'a') {
  const group = new THREE.Group();
  group.name = 'Klanggarten – Partiturtafel';

  const dark = variant === 'b' || variant === 'B';
  const frameMaterial = new THREE.MeshStandardMaterial({
    color: dark ? 0x4c4654 : 0xd0bb98,
    roughness: 0.79,
  });
  const caseMaterial = new THREE.MeshStandardMaterial({
    color: dark ? 0x34303a : 0x9f8e75,
    roughness: 0.88,
  });

  const geometries = [];
  function addBox(name, width, height, depth, x, y, z, material) {
    const geometry = new THREE.BoxGeometry(width, height, depth);
    geometries.push(geometry);
    const mesh = new THREE.Mesh(geometry, material);
    mesh.name = name;
    mesh.position.set(x, y, z);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    group.add(mesh);
  }

  addBox('Gehäuse', 3.40, 1.20, 0.19, 0, 0.60, -0.005, caseMaterial);
  addBox('Rahmen oben', 3.40, 0.10, 0.02, 0, 1.15, 0.09, frameMaterial);
  addBox('Rahmen unten', 3.40, 0.10, 0.02, 0, 0.05, 0.09, frameMaterial);
  addBox('Rahmen links', 0.10, 1.00, 0.02, -1.65, 0.60, 0.09, frameMaterial);
  addBox('Rahmen rechts', 0.10, 1.00, 0.02, 1.65, 0.60, 0.09, frameMaterial);

  const canvas = typeof document !== 'undefined'
    ? document.createElement('canvas')
    : new OffscreenCanvas(WIDTH, HEIGHT);
  canvas.width = WIDTH;
  canvas.height = HEIGHT;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Partiturtafel: Canvas-2D-Kontext nicht verfügbar.');

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;

  const displayMaterial = new THREE.MeshBasicMaterial({
    map: texture,
    toneMapped: false,
  });
  const displayGeometry = new THREE.PlaneGeometry(3.20, 1.00);
  geometries.push(displayGeometry);

  const display = new THREE.Mesh(displayGeometry, displayMaterial);
  display.name = 'Punktestand und Ringzustände';
  display.position.set(0, 0.60, 0.097);
  group.add(display);

  let disposed = false;
  let lastFrame = '';
  let lastSnapshot = {};

  function setState({ score, rings } = {}) {
    if (disposed) return;
    lastSnapshot = { score, rings };

    const west = scoreOf(score?.west);
    const east = scoreOf(score?.east);
    const ringStates = RINGS.map(([key]) => readRing(rings?.[key]));
    const frame = JSON.stringify([i18nLang(), west, east, ringStates]);
    if (frame === lastFrame) return;

    ctx.fillStyle = '#17151e';
    ctx.fillRect(0, 0, WIDTH, HEIGHT);
    drawScore(ctx, 'west', 20, west);
    drawScore(ctx, 'east', 704, east);

    text(ctx, i18nT('models.partiturtafel.title', null, 'PARTITUR'), 512, 47, { size: 28, align: 'center' });
    text(ctx, i18nT('models.partiturtafel.subtitle', null, 'KLANGGARTEN'), 512, 78, {
      size: 14,
      color: '#c6bfce',
      align: 'center',
    });

    RINGS.forEach(([key, de], index) => {
      drawRing(ctx, key, de, 20 + index * 332, ringStates[index]);
    });

    texture.needsUpdate = true;
    lastFrame = frame;
  }

  group.userData.setState = setState;
  group.userData.dispose = () => {
    if (disposed) return;
    disposed = true;
    if (I18N && I18N.offChange) I18N.offChange(onLangChange);
    for (const geometry of geometries) geometry.dispose();
    frameMaterial.dispose();
    caseMaterial.dispose();
    displayMaterial.dispose();
    texture.dispose();
  };

  // Sprachwechsel: Tafel neu zeichnen (Texte werden erst maleseits nachgeschlagen).
  const I18N = (typeof window !== 'undefined') ? window.I18N : null;
  const onLangChange = function () {
    lastFrame = '';
    setState(lastSnapshot);
  };
  if (I18N && I18N.onChange) I18N.onChange(onLangChange);

  setState();
  return group;
}
window.KLANGGARTEN_ASSETS.partiturtafel = createKlanggartenScoreboard;
})();

// ---- metronom.js (createKlanggartenMetronome) ----
(function () {
'use strict';
const THREE = window.THREE;
// Deko-Fokuspunkt: übergroßer Metronom auf Sandsteinsockel (2,25 m hoch).
// Das Pendel heißt 'Pendel' (Kind-Gruppe, Drehpunkt oben) und wird vom
// Karten-Builder sanft ausschlagen gelassen – dazu das Modell mit keep:true
// platzieren und in update() pendel.rotation.z animieren.
// Variante a = Sandstein + Messing, b = Lavendelgrau + dunkle Bronze.
function createKlanggartenMetronome(variant = 'a') {
  const m = new THREE.Group();
  m.name = 'Klanggarten-Metronom';

  const sand = new THREE.MeshStandardMaterial({ color: variant === 'b' ? 0x9d97a8 : 0xd8cdb8, roughness: 0.9 });
  sand.name = 'Metronom_Sockel';
  const stone = new THREE.MeshStandardMaterial({ color: variant === 'b' ? 0x6e6878 : 0xc4b7a2, roughness: 0.85 });
  stone.name = 'Metronom_Korpus';
  const brass = new THREE.MeshStandardMaterial({ color: 0xb08d57, roughness: 0.35, metalness: 0.85 });
  brass.name = 'Metronom_Messing';
  const brassDark = new THREE.MeshStandardMaterial({ color: 0x7d5f38, roughness: 0.4, metalness: 0.8 });
  brassDark.name = 'Metronom_Bronze';
  const slate = new THREE.MeshStandardMaterial({ color: 0x3a352e, roughness: 0.6 });
  slate.name = 'Metronom_Schlitz';

  function mesh(name, geometry, surface, x, y, z) {
    const part = new THREE.Mesh(geometry, surface);
    part.name = name;
    part.position.set(x, y, z);
    part.castShadow = true;
    part.receiveShadow = true;
    m.add(part);
    return part;
  }

  // Sockel (1,7 × 0,5 × 1,3) mit Fase.
  mesh('Sockel', new THREE.BoxGeometry(1.7, 0.5, 1.3), sand, 0, 0.25, 0);
  mesh('Sockelplatte', new THREE.BoxGeometry(1.9, 0.1, 1.5), stone, 0, 0.05, 0);
  mesh('Sockelband', new THREE.BoxGeometry(1.74, 0.08, 1.34), brassDark, 0, 0.46, 0);

  // Pyramidenstumpf-Korpus (unten 1,30 × 0,90, oben 0,80 × 0,56), y 0,50…2,25.
  const H = 1.75;
  const profile = new THREE.Shape();
  profile.moveTo(-0.65, 0);
  profile.lineTo(0.65, 0);
  profile.lineTo(0.4, H);
  profile.lineTo(-0.4, H);
  profile.closePath();
  const bodyGeo = new THREE.ExtrudeGeometry(profile, { depth: 0.9, steps: 1, bevelEnabled: false });
  bodyGeo.translate(0, 0, -0.45);
  bodyGeo.translate(0, 0.5, 0);
  // Oben leicht verjüngt in z: Deckel schmaler als Sockelbreite.
  mesh('Korpus', bodyGeo, stone, 0, 0, 0);
  mesh('Deckel', new THREE.BoxGeometry(0.84, 0.09, 0.6), brass, 0, 0.5 + H + 0.045, 0);

  // Frontblende mit Tempo-Skala (Messingpunkte) und Pendelschlitz.
  const frontShape = new THREE.Shape();
  frontShape.moveTo(-0.5, 0);
  frontShape.lineTo(0.5, 0);
  frontShape.lineTo(0.32, H - 0.08);
  frontShape.lineTo(-0.32, H - 0.08);
  frontShape.closePath();
  const frontGeo = new THREE.ExtrudeGeometry(frontShape, { depth: 0.04, steps: 1, bevelEnabled: false });
  frontGeo.translate(0, 0, -0.02);
  mesh('Frontblende', frontGeo, brassDark, 0, 0.52, 0.46);
  for (let i = 0; i < 7; i++) {
    const f = i / 6;
    const y = 0.62 + f * (H - 0.28);
    const x = 0.18 - 0.36 * f;
    mesh('Skalenpunkt', new THREE.BoxGeometry(0.05, 0.05, 0.02), brass, x, y, 0.49);
  }

  // Pendelschlitz (dunkle Einlage vor dem Korpus) – der Schlitz selbst bleibt
  // offen, damit das Pendel sichtbar darin schwingt.
  mesh('Schlitz unten', new THREE.BoxGeometry(0.16, 0.3, 0.05), slate, 0, 0.66, 0.47);

  // Pendel: Drehpunkt (0, 2.0, 0.3), Stab nach unten, Messinggewicht oben.
  const pendel = new THREE.Group();
  pendel.name = 'Pendel';
  pendel.position.set(0, 2.0, 0.3);
  const stab = new THREE.Mesh(new THREE.BoxGeometry(0.07, 1.25, 0.045), brass);
  stab.name = 'Pendelstab';
  stab.position.set(0, -0.62, 0);
  stab.castShadow = true;
  const gewicht = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.16, 0.07), brassDark);
  gewicht.name = 'Pendelgewicht';
  gewicht.position.set(0, -0.38, 0);
  gewicht.castShadow = true;
  pendel.add(stab, gewicht);
  m.add(pendel);

  // Achse des Pendels als kleiner Messingstift von der Seite.
  mesh('Achse', new THREE.BoxGeometry(0.9, 0.06, 0.06), brass, 0, 2.0, 0.3);

  return m;
}
window.KLANGGARTEN_ASSETS.metronom = createKlanggartenMetronome;
})();

// ---- windspiel.js (createKlanggartenWindChime) ----
(function () {
'use strict';
const THREE = window.THREE;
// Deko: freistehendes Windspiel (Röhrenglocken) an einem Sandstein-Galgen,
// 2,8 m hoch, 2,4 m breit. Zwei A-Scheren bei lokal x = ±1,1 (Beine in z
// gespreizt) tragen den Firstbalken (entlang x); darunter hängt am
// Querbalken (entlang z) die Gruppe 'Klaenge' mit fünf Messingröhren –
// der Builder lässt sie sanft schaukeln (keep:true, update() rotiert
// klaenge.rotation.x/z minimal).
// Variante a = Sandstein + Messing, b = Lavendelgrau + dunklere Röhren.
function createKlanggartenWindChime(variant = 'a') {
  const m = new THREE.Group();
  m.name = 'Klanggarten-Windspiel';

  const sand = new THREE.MeshStandardMaterial({ color: variant === 'b' ? 0x9d97a8 : 0xd8cdb8, roughness: 0.9 });
  sand.name = 'Windspiel_Sandstein';
  const stone = new THREE.MeshStandardMaterial({ color: variant === 'b' ? 0x6e6878 : 0xc4b7a2, roughness: 0.85 });
  stone.name = 'Windspiel_Stein';
  const brass = new THREE.MeshStandardMaterial({ color: variant === 'b' ? 0x93703f : 0xb08d57, roughness: 0.32, metalness: 0.85 });
  brass.name = 'Windspiel_Messing';
  const brassDark = new THREE.MeshStandardMaterial({ color: 0x7d5f38, roughness: 0.4, metalness: 0.8 });
  brassDark.name = 'Windspiel_Bronze';
  const draht = new THREE.MeshStandardMaterial({ color: 0x5a5248, roughness: 0.6, metalness: 0.5 });
  draht.name = 'Windspiel_Draht';

  function mesh(name, geometry, surface, parent, x, y, z) {
    const part = new THREE.Mesh(geometry, surface);
    part.name = name;
    part.position.set(x, y, z);
    part.castShadow = true;
    part.receiveShadow = true;
    (parent || m).add(part);
    return part;
  }

  // Zwei A-Scheren bei lokal x = ±1,1: Beine bei z = ±0,55, First bei
  // (±1,1 | 2,6 | 0). Beinlänge ≈ √(0,55² + 2,6²) ≈ 2,66.
  const FIRST_Y = 2.6;
  const SPREAD_Z = 0.55;
  const LEG_LEN = Math.hypot(SPREAD_Z, FIRST_Y);
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      const leg = mesh('Galgenbein', new THREE.BoxGeometry(0.12, LEG_LEN, 0.12), sand, null, sx * 1.1, LEG_LEN / 2, sz * SPREAD_Z);
      // Bein neigt sich zur Firstspitze (sz → 0): Rotation um x.
      leg.rotation.x = -sz * Math.atan2(SPREAD_Z, FIRST_Y);
    }
    // Querriegel der Schere knapp über dem Boden.
    mesh('Scherenriegel', new THREE.BoxGeometry(0.1, 0.08, SPREAD_Z * 2 - 0.1), stone, null, sx * 1.1, 0.35, 0);
  }

  // Firstbalken entlang x zwischen den beiden Scherenspitzen.
  mesh('Firstbalken', new THREE.BoxGeometry(2.5, 0.14, 0.16), stone, null, 0, FIRST_Y + 0.07, 0);
  // Abschlusskugeln an den Balkenenden.
  mesh('Balkenkugel', new THREE.SphereGeometry(0.09, 10, 8), brass, null, -1.22, FIRST_Y + 0.16, 0);
  mesh('Balkenkugel', new THREE.SphereGeometry(0.09, 10, 8), brass, null, 1.22, FIRST_Y + 0.16, 0);

  // Querbalken (entlang z) unter der Firstmitte, daran die Röhren.
  mesh('Querbalken', new THREE.BoxGeometry(0.12, 0.1, 1.5), brassDark, null, 0, FIRST_Y - 0.16, 0);

  // Hängende Röhren (5 Stück, absteigende Längen) in der Gruppe 'Klaenge'
  // mit Drehpunkt am Querbalken.
  const klaenge = new THREE.Group();
  klaenge.name = 'Klaenge';
  klaenge.position.set(0, FIRST_Y - 0.16, 0);
  m.add(klaenge);
  const lens = [1.35, 1.15, 0.95, 0.78, 0.62];
  const zs = [-0.55, -0.275, 0, 0.275, 0.55];
  for (let i = 0; i < lens.length; i++) {
    const L = lens[i];
    // Aufhängedraht vom Balken zur Röhre.
    mesh('Draht', new THREE.BoxGeometry(0.02, 0.14, 0.02), draht, klaenge, 0, -0.07, zs[i]);
    // Röhre (offen unten), Ursprung an der Oberkante.
    mesh('Klangroehre', new THREE.CylinderGeometry(0.075, 0.075, L, 12, 1, true), brass, klaenge, 0, -0.14 - L / 2, zs[i]);
    // Deckel oben und Klöppelplatte unten.
    mesh('Roehrendeckel', new THREE.CylinderGeometry(0.078, 0.078, 0.04, 12), brassDark, klaenge, 0, -0.13, zs[i]);
    mesh('Kloepelplatte', new THREE.CylinderGeometry(0.05, 0.05, 0.03, 10), brassDark, klaenge, 0, -0.14 - L - 0.02, zs[i]);
  }

  // Schwere Grundplatte, damit der Galgen standsicher wirkt.
  mesh('Standplatte', new THREE.BoxGeometry(2.7, 0.14, 1.1), stone, null, 0, 0.07, 0);

  return m;
}
window.KLANGGARTEN_ASSETS.windspiel = createKlanggartenWindChime;
})();

// ---- brunnen.js (createKlanggartenBasin) ----
(function () {
'use strict';
const THREE = window.THREE;
// Deko: Brunnenbecken aus Sandstein mit Mittelsäule und Schale – Höhe 1,7 m,
// Durchmesser 3,2 m. Rostfreier Kollisionsspalt (Spieler kann nicht
// hineinlaufen): Builder setzt ein lowCover-Solid (hx/hz 1,7, top 0,55).
// Wasser in Perlmutt (NICHT Petrol, das ist Teamfarbe West) mit ganz
// schwachem warmem Emissive, damit es Licht kontrastreich aufnimmt.
// Variante a = Sandstein, b = blasser Muschelkalk.
function createKlanggartenBasin(variant = 'a') {
  const m = new THREE.Group();
  m.name = 'Klanggarten-Brunnen';

  const stone = new THREE.MeshStandardMaterial({ color: variant === 'b' ? 0xd3c9b4 : 0xc4b7a2, roughness: 0.85 });
  stone.name = 'Brunnen_Sandstein';
  const stoneDark = new THREE.MeshStandardMaterial({ color: variant === 'b' ? 0xa89d88 : 0x9d9078, roughness: 0.9 });
  stoneDark.name = 'Brunnen_Sockelstein';
  const basinMat = new THREE.MeshStandardMaterial({ color: 0xd9e8e4, roughness: 0.18, metalness: 0.05 });
  basinMat.name = 'Brunnen_Wasser';
  basinMat.emissive = new THREE.Color(0x1c1710);
  const brass = new THREE.MeshStandardMaterial({ color: 0xb08d57, roughness: 0.32, metalness: 0.85 });
  brass.name = 'Brunnen_Messing';

  function mesh(name, geometry, surface, parent, x, y, z) {
    const part = new THREE.Mesh(geometry, surface);
    part.name = name;
    part.position.set(x, y, z);
    part.castShadow = true;
    part.receiveShadow = true;
    (parent || m).add(part);
    return part;
  }

  // Rand des Beckens: Ring aus acht Segmenten (kein Torus, damit die
  // Level-Textur per Box-Projektion sauber greift).
  const SEG = 8;
  for (let i = 0; i < SEG; i++) {
    const a = (i + 0.5) * (Math.PI * 2 / SEG);
    const ring = mesh('Beckenrand', new THREE.BoxGeometry(0.78, 0.55, 0.5), stone, null, Math.cos(a) * 1.36, 0.275, Math.sin(a) * 1.36);
    ring.rotation.y = -a;
  }
  // Bodenring unterm Beckenrand.
  mesh('Sockelring', new THREE.CylinderGeometry(1.55, 1.65, 0.12, 16), stoneDark, null, 0, 0.06, 0);
  // Wasserfläche (leicht versenkt, Fläche emittiert minimales Schimmern).
  mesh('Wasser', new THREE.CylinderGeometry(1.3, 1.3, 0.06, 20), basinMat, null, 0, 0.42, 0);

  // Mittelsäule mit Wandung.
  mesh('Mittelsaeule', new THREE.CylinderGeometry(0.24, 0.3, 0.9, 12), stone, null, 0, 0.9, 0);
  // Kleine Schale (gestapelte Teller) mit Wasserfilm.
  mesh('Schale', new THREE.CylinderGeometry(0.72, 0.5, 0.22, 16), stone, null, 0, 1.4, 0);
  mesh('SchaleWasser', new THREE.CylinderGeometry(0.64, 0.64, 0.05, 16), basinMat, null, 0, 1.5, 0);
  // Bekrönende Messingspitze.
  mesh('Spitze', new THREE.ConeGeometry(0.13, 0.28, 10), brass, null, 0, 1.66, 0);

  return m;
}
window.KLANGGARTEN_ASSETS.brunnen = createKlanggartenBasin;
})();

// ---- gartenlaterne.js (createKlanggartenLantern) ----
(function () {
'use strict';
const THREE = window.THREE;
// Deko: schlanke Gartenlaterne, 1,6 m hoch, Pfosten 0,12 × 0,12 – Spieler
// laufen nicht dagegen fest (kein Solid, aber schlank). Warme Leucht-
// scheiben mit Emissive (0xffe9c0) statt zusätzlichem PointLight:
// Lichtkontrast über Material, nicht über Lichterzahl (Style-Guide).
// Variante a = Sandstein, b = gealtertes Lavendelgrau.
function createKlanggartenLantern(variant = 'a') {
  const m = new THREE.Group();
  m.name = 'Klanggarten-Laterne';

  const stone = new THREE.MeshStandardMaterial({ color: variant === 'b' ? 0x9d97a8 : 0xc4b7a2, roughness: 0.85 });
  stone.name = 'Laterne_Sandstein';
  const stoneDark = new THREE.MeshStandardMaterial({ color: variant === 'b' ? 0x6e6878 : 0x8b8370, roughness: 0.9 });
  stoneDark.name = 'Laterne_Fuss';
  const brass = new THREE.MeshStandardMaterial({ color: 0xb08d57, roughness: 0.35, metalness: 0.85 });
  brass.name = 'Laterne_Messing';
  const glass = new THREE.MeshStandardMaterial({ color: 0xffe9c0, roughness: 0.4, emissive: 0xffe9c0, emissiveIntensity: 0.85, transparent: true, opacity: 0.92 });
  glass.name = 'Laterne_Glas';

  function mesh(name, geometry, surface, parent, x, y, z) {
    const part = new THREE.Mesh(geometry, surface);
    part.name = name;
    part.position.set(x, y, z);
    part.castShadow = true;
    part.receiveShadow = true;
    (parent || m).add(part);
    return part;
  }

  // Fußplatte.
  mesh('Fussplatte', new THREE.BoxGeometry(0.3, 0.08, 0.3), stoneDark, null, 0, 0.04, 0);
  // Pfosten mit Kapitell-Zwischenring.
  mesh('Pfosten', new THREE.BoxGeometry(0.12, 1.2, 0.12), stone, null, 0, 0.68, 0);
  mesh('Zwischenring', new THREE.BoxGeometry(0.17, 0.05, 0.17), brass, null, 0, 1.28, 0);
  // Leuchtkopf: Rahmen + vier warme Glas-Scheiben.
  mesh('Kopfdeckel', new THREE.BoxGeometry(0.26, 0.05, 0.26), brass, null, 0, 1.52, 0);
  mesh('Kopfbasis', new THREE.BoxGeometry(0.24, 0.05, 0.24), stoneDark, null, 0, 1.31, 0);
  const GL = 0.15;
  for (const [dx, dz, ry] of [[0, 0.09, 0], [0, -0.09, 0], [0.09, 0, Math.PI / 2], [-0.09, 0, Math.PI / 2]]) {
    mesh('Leuchtscheibe', new THREE.BoxGeometry(GL, 0.18, 0.015), glass, null, dx, 1.41, dz).rotation.y = ry;
  }
  // Spitze.
  mesh('Kopfspitze', new THREE.ConeGeometry(0.06, 0.16, 8), brass, null, 0, 1.62, 0);

  return m;
}
window.KLANGGARTEN_ASSETS.gartenlaterne = createKlanggartenLantern;
})();

// ---- schilfhalme.js (createKlanggartenReeds) ----
(function () {
'use strict';
const THREE = window.THREE;
// Deko: Schilf-/Bambushalm-Cluster (7 Halme, geneigt, mit Kolben), ca. 2,2 m
// hoch, stelle ihn an Mauern und Ecken. Kein Solid – dünn und weich, Spieler
// laufen durch (nur optische Tiefe für die Rahmen-Ebene des Style-Guides).
// Variante a = warmes Bambusgrün, b = ausgetrocknetes Strohgelb.
function createKlanggartenReeds(variant = 'a') {
  const m = new THREE.Group();
  m.name = 'Klanggarten-Schilf';

  const reed = new THREE.MeshStandardMaterial({ color: variant === 'b' ? 0xc0a86a : 0x7e9455, roughness: 0.8 });
  reed.name = 'Schilf_Halm';
  const cattail = new THREE.MeshStandardMaterial({ color: variant === 'b' ? 0xa8894f : 0x6b5a38, roughness: 0.95 });
  cattail.name = 'Schilf_Kolben';

  function mesh(name, geometry, surface, parent, x, y, z) {
    const part = new THREE.Mesh(geometry, surface);
    part.name = name;
    part.position.set(x, y, z);
    part.castShadow = true;
    part.receiveShadow = true;
    (parent || m).add(part);
    return part;
  }

  // Sieben Halme mit pseudo-zufälliger, aber fester Streuung (deterministisch,
  // damit alle Klone identisch backen).
  const reeds = [
    { x: -0.34, z: 0.10, lean: 0.16, dir: 0.7, h: 2.2, k: 1 },
    { x: -0.18, z: -0.22, lean: 0.10, dir: 2.1, h: 1.8, k: 0 },
    { x: -0.02, z: 0.26, lean: 0.20, dir: 4.0, h: 2.05, k: 1 },
    { x: 0.12, z: -0.08, lean: 0.13, dir: 5.2, h: 1.6, k: 0 },
    { x: 0.26, z: 0.20, lean: 0.22, dir: 1.3, h: 2.15, k: 1 },
    { x: 0.36, z: -0.18, lean: 0.09, dir: 3.4, h: 1.45, k: 0 },
    { x: 0.02, z: 0.02, lean: 0.05, dir: 0.0, h: 1.95, k: 1 }
  ];
  for (const r of reeds) {
    const stem = mesh('Halm', new THREE.CylinderGeometry(0.022, 0.035, r.h, 6), reed, null, r.x, r.h / 2, r.z);
    // Neigung über zwei Achsen aus Richtung + Stärke.
    stem.rotation.z = Math.cos(r.dir) * r.lean;
    stem.rotation.x = Math.sin(r.dir) * r.lean;
    // Halme mit Kolben bekommen oben eine Schilfblüte.
    if (r.k) {
      mesh('Kolben', new THREE.CylinderGeometry(0.055, 0.055, 0.22, 6), cattail, null, r.x + Math.cos(r.dir) * r.lean * r.h, r.h + 0.08, r.z + Math.sin(r.dir) * r.lean * r.h);
    }
  }
  // Bodenreisig, damit der Cluster verwurzelt aussieht.
  mesh('Reisig', new THREE.BoxGeometry(0.9, 0.05, 0.6), cattail, null, 0, 0.025, 0);

  return m;
}
window.KLANGGARTEN_ASSETS.schilfhalme = createKlanggartenReeds;
})();

// ---- pauke.js (createKlanggartenKettleDrum) ----
(function () {
'use strict';
const THREE = window.THREE;
// Deko: Pauke (Kesseltrommel) auf Stellrahmen, 1,05 m hoch, Durchmesser 1,1 m.
// Rostfreies Solid im Builder: hx/hz 0,6, top 1,05, lowCover (man kann
// dahinter in Deckung gehen). Variante a = Kupferkessel, b = helleres
// Messing mit dunklerem Rahmen.
function createKlanggartenKettleDrum(variant = 'a') {
  const m = new THREE.Group();
  m.name = 'Klanggarten-Pauke';

  const metal = new THREE.MeshStandardMaterial({ color: variant === 'b' ? 0xc9a76a : 0xa8734b, roughness: 0.28, metalness: 0.85 });
  metal.name = 'Pauke_Kessel';
  const metalDark = new THREE.MeshStandardMaterial({ color: 0x7d5f38, roughness: 0.4, metalness: 0.8 });
  metalDark.name = 'Pauke_Beschlag';
  const hide = new THREE.MeshStandardMaterial({ color: 0xe8e0cd, roughness: 0.75 });
  hide.name = 'Pauke_Fell';
  const wood = new THREE.MeshStandardMaterial({ color: 0x6e5a3f, roughness: 0.8 });
  wood.name = 'Pauke_Rahmen';

  function mesh(name, geometry, surface, parent, x, y, z) {
    const part = new THREE.Mesh(geometry, surface);
    part.name = name;
    part.position.set(x, y, z);
    part.castShadow = true;
    part.receiveShadow = true;
    (parent || m).add(part);
    return part;
  }

  // Kessel (Kegelstumpf, unten schmaler) mit Bodenrand.
  mesh('Kessel', new THREE.CylinderGeometry(0.55, 0.42, 0.4, 16), metal, null, 0, 0.65, 0);
  mesh('Kesselboden', new THREE.CylinderGeometry(0.43, 0.43, 0.06, 16), metalDark, null, 0, 0.47, 0);
  // Trommelfell mit Spannring.
  mesh('Fell', new THREE.CylinderGeometry(0.55, 0.55, 0.05, 16), hide, null, 0, 0.87, 0);
  mesh('Spannring', new THREE.TorusGeometry(0.55, 0.035, 8, 20), metalDark, null, 0, 0.86, 0).rotation.x = Math.PI / 2;
  // Spannschrauben (6 Stück am Umfang).
  for (let i = 0; i < 6; i++) {
    const a = i * (Math.PI * 2 / 6);
    mesh('Spannschraube', new THREE.BoxGeometry(0.05, 0.12, 0.05), metalDark, null, Math.cos(a) * 0.5, 0.72, Math.sin(a) * 0.5);
  }

  // Drei Beine am Stellrahmen.
  for (let i = 0; i < 3; i++) {
    const a = i * (Math.PI * 2 / 3) + Math.PI / 6;
    const leg = mesh('Paukenbein', new THREE.BoxGeometry(0.06, 0.5, 0.06), wood, null, Math.cos(a) * 0.34, 0.25, Math.sin(a) * 0.34);
    // Beine stehen leicht nach außen gespreizt.
    leg.rotation.z = -Math.cos(a) * 0.22;
    leg.rotation.x = Math.sin(a) * 0.22;
  }
  // Räder unten (dekorativ, Pauken stehen mobil herum).
  for (let i = 0; i < 3; i++) {
    const a = i * (Math.PI * 2 / 3) + Math.PI / 6;
    mesh('Paukenrad', new THREE.CylinderGeometry(0.07, 0.07, 0.04, 10), metalDark, null, Math.cos(a) * 0.4, 0.07, Math.sin(a) * 0.4).rotation.z = Math.PI / 2;
  }

  return m;
}
window.KLANGGARTEN_ASSETS.pauke = createKlanggartenKettleDrum;
})();

window.KLANGGARTEN_READY = true;
try { window.dispatchEvent(new Event('klanggarten-assets-ready')); } catch (_) {}
})(window);
