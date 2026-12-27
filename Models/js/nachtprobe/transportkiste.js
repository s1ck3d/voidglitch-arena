import * as THREE from 'three';

/* i18n: t() über window.I18N (js/i18n.js). Fehlt es (z. B. standalone Viewer),
   gilt der bisherige deutsche Text als Fallback. */
function i18nT(key, vars, fallback) {
  const I = (typeof window !== 'undefined') ? window.I18N : null;
  return (I && typeof I.t === 'function') ? I.t(key, vars, fallback) : fallback;
}

const STENCILS = [];

function canvasTexture(width, height, draw) {
  let canvas;
  if (typeof document !== 'undefined') {
    canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
  } else if (typeof OffscreenCanvas !== 'undefined') {
    canvas = new OffscreenCanvas(width, height);
  } else {
    throw new Error('Transportkiste benötigt Canvas oder OffscreenCanvas.');
  }

  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Kein 2D-Canvas-Kontext verfügbar.');
  draw(ctx, width, height);

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

function randomFrom(seed) {
  return () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  };
}

function makeWoodTexture() {
  return canvasTexture(768, 384, (ctx, w, h) => {
    const random = randomFrom(905);
    const plankColors = ['#3d303d', '#322a34', '#352c36', '#29272e'];
    const plankHeight = h / plankColors.length;

    for (let i = 0; i < plankColors.length; i++) {
      const y = i * plankHeight;
      ctx.fillStyle = plankColors[i];
      ctx.fillRect(0, y, w, plankHeight);

      const shade = ctx.createLinearGradient(0, y, 0, y + plankHeight);
      shade.addColorStop(0, 'rgba(181,143,158,0.10)');
      shade.addColorStop(0.25, 'rgba(181,143,158,0)');
      shade.addColorStop(1, 'rgba(6,4,8,0.24)');
      ctx.fillStyle = shade;
      ctx.fillRect(0, y, w, plankHeight);
    }

    ctx.lineCap = 'round';
    for (let i = 0; i < 1700; i++) {
      const x = random() * w;
      const y = 3 + random() * (h - 6);
      const length = 10 + random() ** 2 * 250;
      const bend = (random() - 0.5) * 5;
      ctx.lineWidth = 0.4 + random() * 1.1;
      ctx.strokeStyle = random() < 0.5
        ? 'rgba(181,140,157,0.09)'
        : 'rgba(8,5,10,0.19)';
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.bezierCurveTo(
        x + length * 0.3, y + bend,
        x + length * 0.7, y - bend,
        x + length, y
      );
      ctx.stroke();
    }

    for (let y = plankHeight; y < h; y += plankHeight) {
      ctx.fillStyle = '#211c24';
      ctx.fillRect(0, y - 1, w, 2);
      ctx.fillStyle = 'rgba(159,121,143,0.15)';
      ctx.fillRect(0, y + 1, w, 1);
    }
  });
}

function drawStencil(ctx, w, h, isB) {
  const accent = isB ? '#f2ad88' : '#93d9ba';

  // Abgeschrägter Rahmen und feine Messinglinie im Art-déco-Stil.
  ctx.beginPath();
  ctx.moveTo(40, 18);
  ctx.lineTo(w - 40, 18);
  ctx.lineTo(w - 18, 40);
  ctx.lineTo(w - 18, h - 40);
  ctx.lineTo(w - 40, h - 18);
  ctx.lineTo(40, h - 18);
  ctx.lineTo(18, h - 40);
  ctx.lineTo(18, 40);
  ctx.closePath();
  ctx.fillStyle = '#29222d';
  ctx.fill();
  ctx.strokeStyle = '#b18a58';
  ctx.lineWidth = 3;
  ctx.stroke();

  ctx.save();
  ctx.translate(126, 128);
  ctx.fillStyle = accent;
  ctx.strokeStyle = accent;

  if (isB) {
    ctx.beginPath();
    ctx.moveTo(0, -69);
    ctx.lineTo(69, 0);
    ctx.lineTo(0, 69);
    ctx.lineTo(-69, 0);
    ctx.closePath();
    ctx.fill();

    ctx.strokeStyle = '#38252e';
    ctx.lineWidth = 4;
    for (const inset of [0, 13, 26]) {
      ctx.beginPath();
      ctx.moveTo(-32 + inset, 8);
      ctx.lineTo(8 + inset, -32);
      ctx.stroke();
    }
  } else {
    ctx.beginPath();
    ctx.arc(0, 0, 59, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = '#29413b';
    ctx.lineWidth = 2;
    for (const radius of [16, 28, 40, 52]) {
      ctx.beginPath();
      ctx.arc(0, 0, radius, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.fillStyle = '#29413b';
    ctx.fillRect(-3, -3, 6, 6);
  }
  ctx.restore();

  ctx.fillStyle = '#b18a58';
  ctx.fillRect(216, 57, 2, 142);
  ctx.fillRect(244, 153, 331, 2);

  ctx.textBaseline = 'middle';
  ctx.fillStyle = accent;
  ctx.font = '700 43px sans-serif';
  ctx.fillText(
    isB
      ? i18nT('models.transportkiste.title.b', null, 'REQUISITE 09')
      : i18nT('models.transportkiste.title.a', null, 'NACHTPROBE'),
    244, 113, 350
  );
  ctx.fillStyle = '#e1d2c3';
  ctx.font = '600 20px sans-serif';
  ctx.fillText(
    isB
      ? i18nT('models.transportkiste.sub.b', null, 'NACHTPROBE  /  BÜHNENFRACHT')
      : i18nT('models.transportkiste.sub.a', null, 'SAAL 05  /  TONTECHNIK'),
    245, 180, 350
  );

  // Kleine Fehlstellen in der Druckfarbe, reproduzierbar je Motiv.
  const random = randomFrom(isB ? 591 : 590);
  ctx.globalCompositeOperation = 'destination-out';
  for (let i = 0; i < 120; i++) {
    ctx.fillRect(
      20 + random() * (w - 40),
      19 + random() * (h - 38),
      0.6 + random() * 2.4,
      0.5 + random()
    );
  }
  ctx.globalCompositeOperation = 'source-over';
}

function makeStencilTexture(variant) {
  const isB = variant === 'b';
  return canvasTexture(640, 256, (ctx, w, h) => drawStencil(ctx, w, h, isB));
}

// Sprachwechsel: alle bereits gezeichneten Stencil-Texturen neu zeichnen.
function repaintStencils() {
  for (const entry of STENCILS) {
    const canvas = entry.tex.image;
    drawStencil(canvas.getContext('2d'), canvas.width, canvas.height, entry.isB);
    entry.tex.needsUpdate = true;
  }
}
if (typeof window !== 'undefined' && window.I18N && window.I18N.onChange) {
  window.I18N.onChange(repaintStencils);
}

export function createTransportkiste(variant = 'a') {
  const style = variant === 'b' ? 'b' : 'a';
  const crate = new THREE.Group();
  crate.name = `Transportkiste_${style}`;

  const wood = new THREE.MeshStandardMaterial({
    map: makeWoodTexture(),
    roughness: 0.88,
  });
  const plum = new THREE.MeshStandardMaterial({
    color: 0x3b293c, roughness: 0.76,
  });
  const anthracite = new THREE.MeshStandardMaterial({
    color: 0x25242b, roughness: 0.73, metalness: 0.22,
  });
  const brass = new THREE.MeshStandardMaterial({
    color: 0xa77b43, roughness: 0.43, metalness: 0.68,
  });
  const brassEdge = new THREE.MeshStandardMaterial({
    color: 0xc8a368, roughness: 0.37, metalness: 0.65,
  });
  const webbing = new THREE.MeshStandardMaterial({
    color: 0x2f232e, roughness: 0.97,
  });
  const stitch = new THREE.MeshStandardMaterial({
    color: 0x73606a, roughness: 0.98,
  });
  const stencilTex = makeStencilTexture(style);
  STENCILS.push({ tex: stencilTex, isB: style === 'b' });
  const decal = new THREE.MeshStandardMaterial({
    map: stencilTex,
    transparent: true,
    alphaTest: 0.25,
    depthWrite: false,
    roughness: 0.98,
  });

  function part(parent, name, geometry, material, x, y, z) {
    const mesh = new THREE.Mesh(geometry, material);
    mesh.name = name;
    mesh.position.set(x, y, z);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    parent.add(mesh);
    return mesh;
  }

  function box(parent, name, material, x, y, z, width, height, depth) {
    return part(parent, name, new THREE.BoxGeometry(width, height, depth),
      material, x, y, z);
  }

  const studGeometry = new THREE.CylinderGeometry(0.008, 0.009, 0.006, 10);
  function rivet(parent, x, y, z, upward = false) {
    const mesh = part(parent, 'Messingniete', studGeometry, brassEdge, x, y, z);
    if (!upward) mesh.rotation.x = Math.PI / 2;
  }

  function face(name, x, z, rotation) {
    const group = new THREE.Group();
    group.name = name;
    group.position.set(x, 0, z);
    group.rotation.y = rotation;
    crate.add(group);
    return group;
  }

  // Der tiefste Punkt sind die beiden Kufen bei y = 0.
  for (const x of [-0.49, 0.49]) {
    box(crate, 'Bodenkufe', anthracite, x, 0.0325, 0, 0.19, 0.065, 0.74);
  }
  box(crate, 'Holzkorpus', wood, 0, 0.515, 0, 1.42, 0.90, 0.82);
  box(crate, 'Deckelfuge', anthracite, 0, 0.971, 0, 1.414, 0.012, 0.814);
  box(crate, 'Deckel', wood, 0, 1.024, 0, 1.428, 0.094, 0.828);

  const front = face('Vorderseite', 0, 0.410, 0);
  const back = face('Rückseite', 0, -0.410, Math.PI);
  const left = face('Linke Seite', -0.710, 0, -Math.PI / 2);
  const right = face('Rechte Seite', 0.710, 0, Math.PI / 2);

  for (const [panel, width] of [[front, 1.42], [back, 1.42], [left, 0.82], [right, 0.82]]) {
    box(panel, 'Sockelschiene', anthracite, 0, 0.096, 0.011, width, 0.048, 0.022);
    box(panel, 'Rahmenschiene', plum, 0, 0.942, 0.010, width, 0.034, 0.020);
    box(panel, 'Deckelschiene', anthracite, 0, 1.049, 0.013, width, 0.040, 0.022);

    for (const side of [-1, 1]) {
      const x = side * (width / 2 - 0.054);
      for (const [y, height] of [[0.135, 0.104], [0.901, 0.104], [1.035, 0.068]]) {
        box(panel, 'Eckbeschlag', brass, x, y, 0.022, 0.116, height, 0.016);
        rivet(panel, x - 0.032, y, 0.0325);
        rivet(panel, x + 0.032, y, 0.0325);
      }
    }
  }

  for (const x of [-0.663, 0.663]) {
    for (const z of [-0.365, 0.365]) {
      box(crate, 'Obere Eckkappe', brass, x, 1.083, z, 0.121, 0.024, 0.113);
      rivet(crate, x, 1.097, z, true);
    }
  }

  for (const x of [-0.46, 0.46]) {
    box(crate, 'Deckelriemen', webbing, x, 1.080, 0, 0.083, 0.018, 0.888);

    for (const panel of [front, back]) {
      box(panel, 'Gurtband', webbing, x, 0.576, 0.027, 0.083, 1.026, 0.014);
      for (const edge of [-1, 1]) {
        box(panel, 'Gurtnaht', stitch, x + edge * 0.032, 0.576, 0.0345,
          0.002, 0.994, 0.001);
        box(crate, 'Deckelnaht', stitch, x + edge * 0.032, 1.0895, 0,
          0.002, 0.001, 0.87);
      }
    }

    const y = 0.762;
    for (const side of [-1, 1]) {
      box(front, 'Schnallenholm', brass, x + side * 0.053, y, 0.038,
        0.013, 0.126, 0.014);
      box(front, 'Schnallensteg', brass, x, y + side * 0.057, 0.038,
        0.094, 0.012, 0.014);
    }
    box(front, 'Schnallendorn', brassEdge, x, y + 0.010, 0.044,
      0.009, 0.076, 0.008);
  }

  for (const x of [-0.269, 0.269]) {
    box(front, 'Verschlussplatte', brass, x, 0.946, 0.018, 0.078, 0.082, 0.018);
    box(front, 'Verschlusshaken', brassEdge, x, 0.990, 0.023, 0.041, 0.034, 0.018);
    box(front, 'Schnapphebel', brassEdge, x, 0.959, 0.032, 0.036, 0.058, 0.017);
    rivet(front, x, 0.921, 0.0295);
    box(back, 'Deckelscharnier', brass, x, 0.974, 0.020, 0.099, 0.097, 0.022);
    box(back, 'Scharnierachse', brassEdge, x, 0.973, 0.033, 0.108, 0.012, 0.013);
  }

  const handlePath = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.106, 0.038, 0.021),
    new THREE.Vector3(-0.100, -0.006, 0.031),
    new THREE.Vector3(-0.073, -0.039, 0.041),
    new THREE.Vector3( 0.073, -0.039, 0.041),
    new THREE.Vector3( 0.100, -0.006, 0.031),
    new THREE.Vector3( 0.106, 0.038, 0.021),
  ]);
  const handleGeometry = new THREE.TubeGeometry(handlePath, 28, 0.010, 8, false);

  for (const panel of [left, right]) {
    box(panel, 'Griffplatte', anthracite, 0, 0.562, 0.008, 0.31, 0.162, 0.016);
    for (const x of [-0.106, 0.106]) {
      box(panel, 'Grifflager', brass, x, 0.600, 0.020, 0.042, 0.032, 0.024);
    }
    part(panel, 'Bügelgriff', handleGeometry, brassEdge, 0, 0.562, 0);
  }

  for (const [panel, width] of [[front, 0.74], [back, 0.50]]) {
    const label = part(panel, `Stencil_${style}`,
      new THREE.PlaneGeometry(width, width * 0.4), decal, 0, 0.536, 0.002);
    label.castShadow = false;
  }

  return crate;
}
