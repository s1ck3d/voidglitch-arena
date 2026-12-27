import * as THREE from 'three';

const WIDTH = 3.20;
const HEIGHT = 2.80;
const DEPTH = 0.45;
const BODY_DEPTH = 0.32;
const BODY_BOTTOM = 0.10;
const FRAME = 0.08;

const palette = {
  plum: '#512640',
  aubergine: '#291627',
  charcoal: '#222127',
  brass: '#b18a50',
  paleBrass: '#d4ae72',
  mint: '#a6d8c4',
  apricot: '#efb38c',
};

function makePainting(variant) {
  const canvas = typeof OffscreenCanvas === 'function'
    ? new OffscreenCanvas(1024, 856)
    : document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 856;

  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Kulissenflügel: Canvas-2D-Kontext nicht verfügbar.');

  ctx.scale(canvas.width / 1000, canvas.height / 840);
  ctx.lineJoin = 'round';

  function path(points, { fill, stroke, width = 2 } = {}) {
    ctx.beginPath();
    ctx.moveTo(...points[0]);
    for (const point of points.slice(1)) ctx.lineTo(...point);
    if (fill) {
      ctx.closePath();
      ctx.fillStyle = fill;
      ctx.fill();
    }
    if (stroke) {
      ctx.strokeStyle = stroke;
      ctx.lineWidth = width;
      ctx.stroke();
    }
  }

  function circle(x, y, radius, color) {
    ctx.beginPath();
    ctx.arc(x, y, radius, 0, 2 * Math.PI);
    ctx.fillStyle = color;
    ctx.fill();
  }

  function diamond(x, y, rx, ry, color) {
    path([[x, y - ry], [x + rx, y], [x, y + ry], [x - rx, y]], {
      fill: color,
    });
  }

  const ground = ctx.createLinearGradient(0, 0, 1000, 840);
  ground.addColorStop(0, palette.plum);
  ground.addColorStop(0.65, palette.aubergine);
  ground.addColorStop(1, palette.charcoal);
  ctx.fillStyle = ground;
  ctx.fillRect(0, 0, 1000, 840);

  ctx.save();
  ctx.beginPath();
  ctx.rect(50, 50, 900, 740);
  ctx.clip();

  if (variant === 'a') {
    // Mond und gestufte Türme über einem dunklen Bühnensockel.
    circle(500, 206, 66, palette.mint);
    for (const y of [302, 326, 350]) {
      path([[95, y], [300, y], [365, y - 38]], { stroke: '#87596a' });
      path([[905, y], [700, y], [635, y - 38]], { stroke: '#87596a' });
    }

    const towers = [
      { x: 56, y: 445, w: 205, color: '#3c2538' },
      { x: 739, y: 445, w: 205, color: '#3c2538' },
      { x: 224, y: 358, w: 205, color: '#5a304a' },
      { x: 571, y: 358, w: 205, color: '#5a304a' },
      { x: 370, y: 280, w: 260, color: '#412339' },
    ];

    for (const { x, y, w, color } of towers) {
      path([
        [x, 706], [x, y + 102], [x + w * 0.16, y + 102],
        [x + w * 0.16, y + 48], [x + w * 0.32, y + 48],
        [x + w * 0.32, y], [x + w * 0.68, y],
        [x + w * 0.68, y + 48], [x + w * 0.84, y + 48],
        [x + w * 0.84, y + 102], [x + w, y + 102],
        [x + w, 706],
      ], { fill: color, stroke: palette.brass, width: 2.5 });

      ctx.fillStyle = palette.paleBrass;
      for (let col = 1; col <= 3; col++) {
        const wx = x + (w * col) / 4;
        for (let wy = y + 120; wy < 665; wy += 39) {
          ctx.fillRect(wx - 3, wy, 6, 19);
        }
      }
    }

    path([[50, 694], [950, 694], [950, 790], [50, 790]], {
      fill: palette.charcoal,
    });
    path([[90, 715], [454, 715], [473, 735]], { stroke: palette.brass });
    path([[910, 715], [546, 715], [527, 735]], { stroke: palette.brass });
    diamond(500, 734, 22, 32, palette.apricot);
  } else {
    // Geometrischer Fächer mit Messinglinien und einer zentralen Raute.
    const center = [500, 697];
    const ray = (degrees, radius) => {
      const a = degrees * Math.PI / 180;
      return [
        center[0] + Math.cos(a) * 456 * radius,
        center[1] + Math.sin(a) * 565 * radius,
      ];
    };

    for (let i = 0; i < 12; i++) {
      const start = -174 + i * 14;
      path([center, ray(start, 1), ray(start + 14, 1)], {
        fill: i % 2 === 0 ? '#643650' : '#3c2438',
        stroke: palette.brass,
        width: 1.6,
      });
    }

    for (const radius of [0.58, 0.83, 1.04]) {
      const points = Array.from({ length: 13 }, (_, i) =>
        ray(-174 + i * 14, radius));
      path(points, { stroke: palette.paleBrass, width: 2.5 });
    }

    path([
      [50, 744], [283, 744], [283, 712], [371, 712], [371, 679],
      [629, 679], [629, 712], [717, 712], [717, 744], [950, 744],
      [950, 790], [50, 790],
    ], { fill: palette.charcoal, stroke: palette.brass, width: 3 });

    diamond(500, 628, 49, 73, palette.charcoal);
    diamond(500, 628, 37, 57, palette.apricot);
    circle(500, 727, 15, palette.mint);
  }
  ctx.restore();

  // Gestufte Ecklinien greifen die Formensprache der Motive auf.
  ctx.strokeStyle = palette.brass;
  ctx.lineWidth = 2.5;
  ctx.strokeRect(26, 26, 948, 788);
  for (const [x, y, sx, sy] of [
    [39, 39, 1, 1], [961, 39, -1, 1],
    [39, 801, 1, -1], [961, 801, -1, -1],
  ]) {
    path([[x + 112 * sx, y], [x + 28 * sx, y],
      [x + 28 * sx, y + 13 * sy], [x + 13 * sx, y + 13 * sy],
      [x + 13 * sx, y + 28 * sy], [x, y + 28 * sy],
      [x, y + 93 * sy]], { stroke: palette.paleBrass, width: 2 });
  }

  // Dezente, reproduzierbare Körnung für die matte Bühnenmalerei.
  let seed = variant === 'a' ? 501 : 502;
  function random() {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  }

  for (let i = 0; i < 5200; i++) {
    const x = random() * 1000;
    const y = random() * 840;
    ctx.fillStyle = i % 2 === 0 ? '#f6d6ad12' : '#100a161b';
    ctx.fillRect(x, y, 0.7 + random() * 2.0, 0.8);
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;
  return texture;
}

export function createKulissenfluegel(variant = 'a') {
  const motif = variant === 'b' ? 'b' : 'a';
  const group = new THREE.Group();
  group.name = `Kulissenfluegel_${motif}`;

  const bodyHeight = HEIGHT - BODY_BOTTOM;
  const bodyY = BODY_BOTTOM + bodyHeight / 2;
  const panelWidth = WIDTH - 2 * FRAME;
  const panelHeight = bodyHeight - 2 * FRAME;

  const bodyMaterial = new THREE.MeshStandardMaterial({
    color: palette.aubergine,
    roughness: 0.92,
  });
  const feetMaterial = new THREE.MeshStandardMaterial({
    color: palette.charcoal,
    roughness: 0.86,
  });
  const brassMaterial = new THREE.MeshStandardMaterial({
    color: palette.brass,
    metalness: 0.48,
    roughness: 0.43,
  });
  const paintingMaterial = new THREE.MeshStandardMaterial({
    map: makePainting(motif),
    roughness: 0.94,
  });

  function box(name, w, h, d, x, y, z, material) {
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), material);
    mesh.name = name;
    mesh.position.set(x, y, z);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    group.add(mesh);
  }

  box('Kulissenkörper', WIDTH, bodyHeight, BODY_DEPTH,
    0, bodyY, 0, bodyMaterial);

  for (const side of [-1, 1]) {
    box(side < 0 ? 'Standfuß links' : 'Standfuß rechts',
      0.36, 0.11, DEPTH, side * 1.02, 0.055, 0, feetMaterial);
  }

  const panelGeometry = new THREE.PlaneGeometry(panelWidth, panelHeight);
  const railDepth = 0.018;

  for (const side of [1, -1]) {
    const label = side === 1 ? 'Vorderseite' : 'Rückseite';
    const frameZ = side * (BODY_DEPTH / 2 + railDepth / 2);

    const panel = new THREE.Mesh(panelGeometry, paintingMaterial);
    panel.name = `${label} · Malerei`;
    panel.position.set(0, bodyY, side * (BODY_DEPTH / 2 + 0.001));
    panel.rotation.y = side === 1 ? 0 : Math.PI;
    panel.receiveShadow = true;
    group.add(panel);

    box(`${label} · Rahmen oben`, WIDTH, FRAME, railDepth,
      0, HEIGHT - FRAME / 2, frameZ, brassMaterial);
    box(`${label} · Rahmen unten`, WIDTH, FRAME, railDepth,
      0, BODY_BOTTOM + FRAME / 2, frameZ, brassMaterial);

    for (const edge of [-1, 1]) {
      box(`${label} · Pfosten ${edge < 0 ? 'links' : 'rechts'}`,
        FRAME, panelHeight, railDepth,
        edge * (WIDTH / 2 - FRAME / 2), bodyY, frameZ, brassMaterial);
    }
  }

  return group;
}
