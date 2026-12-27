// AUTO-GENERIERT von Umgebung/assets/build-assets.mjs – nicht von Hand ändern.
// Klassisches Skript (kein ES-Modul): läuft unter http:// und file:///.
// Quelle: Models/js/nachtprobe/*.js (dort bleibt die Modul-Fassung bestehen).
(function (window) {
'use strict';
if (!window.THREE) { console.error('[Assets] THREE fehlt – three.min.js muss vorher geladen sein.'); return; }
window.NACHTPROBE_ASSETS = {};
// ---- terrazzo-kachel.js (createNachtprobeTerrazzoTile) ----
(function () {
'use strict';
const THREE = window.THREE;
function createNachtprobeTerrazzoTile() {
  const size = 4;
  const thickness = 0.2;
  const resolution = 256;
  const albedo = new Uint8Array(resolution * resolution * 4);
  const surface = new Uint8Array(albedo.length);

  // Ein eigener Seed lässt alle Kacheln gleich aussehen.
  let seed = 0x8a31f26d;
  function random() {
    seed ^= seed << 13;
    seed ^= seed >>> 17;
    seed ^= seed << 5;
    return (seed >>> 0) / 4294967296;
  }

  // Dunkler Stein mit feiner Körnung.
  for (let i = 0; i < albedo.length; i += 4) {
    const grain = Math.floor(random() * 11) - 5;
    albedo.set([48 + grain, 43 + grain, 53 + grain, 255], i);
  }

  // Kleine, leicht unregelmäßige Mineraleinschlüsse.
  const chips = [
    [93, 77, 89],    // Pflaume
    [103, 97, 103],  // Kalkgrau
    [72, 75, 86],    // Schiefer
    [117, 101, 87],  // Warmer Stein
  ];

  for (let n = 0; n < 1050; n++) {
    const cx = Math.floor(random() * resolution);
    const cy = Math.floor(random() * resolution);
    const rx = 0.7 + random() * 1.8;
    const ry = 0.6 + random() * 1.4;
    const skew = (random() - 0.5) * 0.9;
    const color = chips[Math.floor(random() * chips.length)];

    for (let dy = -2; dy <= 2; dy++) {
      for (let dx = -4; dx <= 4; dx++) {
        if (((dx + skew * dy) / rx) ** 2 + (dy / ry) ** 2 > 1) continue;
        const x = (cx + dx + resolution) % resolution;
        const y = (cy + dy + resolution) % resolution;
        albedo.set([...color, 255], (y * resolution + x) * 4);
      }
    }
  }

  for (let y = 0; y < resolution; y++) {
    for (let x = 0; x < resolution; x++) {
      const i = (y * resolution + x) * 4;
      const edge = Math.min(x, y, resolution - 1 - x, resolution - 1 - y);
      const seam = edge === 0;
      const brass = edge === 5 || edge === 6;
      const grain = Math.floor(random() * 9) - 4;

      if (seam) albedo.set([29, 26, 32, 255], i);
      if (brass) albedo.set([135 + grain, 103 + grain, 66 + grain, 255], i);

      // MeshStandardMaterial liest Rauheit aus Grün, Metallgrad aus Blau.
      const roughness = brass ? 132 : seam ? 234 : 188 + grain;
      surface.set([255, roughness, brass ? 205 : 0, 255], i);
    }
  }

  function makeTexture(data, name, colorSpace) {
    const texture = new THREE.DataTexture(
      data, resolution, resolution, THREE.RGBAFormat
    );
    texture.name = name;
    texture.colorSpace = colorSpace;
    texture.generateMipmaps = true;
    texture.minFilter = THREE.LinearMipmapLinearFilter;
    texture.magFilter = THREE.LinearFilter;
    texture.needsUpdate = true;
    return texture;
  }

  const colorMap = makeTexture(albedo, 'Nachtprobe_Terrazzo_Farbe', THREE.SRGBColorSpace);
  const surfaceMap = makeTexture(surface, 'Nachtprobe_Terrazzo_Material', THREE.NoColorSpace);

  const top = new THREE.MeshStandardMaterial({
    map: colorMap,
    roughnessMap: surfaceMap,
    metalnessMap: surfaceMap,
    roughness: 1,
    metalness: 1,
  });

  const sides = new THREE.MeshStandardMaterial({
    color: 0x242129,
    roughness: 0.92,
  });

  const group = new THREE.Group();
  group.name = 'Nachtprobe_Terrazzokachel_4x4';

  // Materialreihenfolge der Box: +x, -x, +y, -y, +z, -z.
  const slab = new THREE.Mesh(
    new THREE.BoxGeometry(size, thickness, size),
    [sides, sides, top, sides, sides, sides]
  );
  slab.name = 'Terrazzo_Bodenplatte';
  slab.position.y = -thickness / 2;
  slab.receiveShadow = true;
  group.add(slab);

  return group;
}
window.NACHTPROBE_ASSETS.terrazzoKachel = createNachtprobeTerrazzoTile;
})();

// ---- flaggenpodest.js (createFlaggenpodest) ----
(function () {
'use strict';
const THREE = window.THREE;
function createTexturedCanvas(width, height, color, seed, grain, brush = 0) {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;

  const ctx = canvas.getContext('2d');
  ctx.fillStyle = color;
  ctx.fillRect(0, 0, width, height);

  const image = ctx.getImageData(0, 0, width, height);
  const { data } = image;
  let state = seed >>> 0;

  function noise() {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
    return state / 4294967296 - 0.5;
  }

  for (let y = 0; y < height; y++) {
    const row = noise() * brush;
    for (let x = 0; x < width; x++) {
      const i = (y * width + x) * 4;
      const delta = noise() * grain + row;
      data[i] += delta;
      data[i + 1] += delta;
      data[i + 2] += delta;
    }
  }

  ctx.putImageData(image, 0, 0);
  return { canvas, ctx };
}

function asTexture(canvas) {
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;
  return texture;
}

function createVelvetTexture(accent) {
  const size = 512;
  const { canvas, ctx } = createTexturedCanvas(
    size, size, '#49304c', 147, 11, 1.5,
  );

  // Doppelrahmen und vier symmetrische Art-déco-Fächer.
  ctx.strokeStyle = '#a28a60';
  ctx.lineWidth = 3;
  ctx.strokeRect(20, 20, 472, 472);
  ctx.lineWidth = 1.5;
  ctx.strokeRect(29, 29, 454, 454);

  for (let corner = 0; corner < 4; corner++) {
    ctx.save();
    ctx.translate(size / 2, size / 2);
    ctx.rotate(corner * Math.PI / 2);
    ctx.translate(-size / 2, -size / 2);

    ctx.strokeStyle = '#a28a60';
    ctx.lineWidth = 2;
    for (const radius of [18, 32, 46]) {
      ctx.beginPath();
      ctx.arc(47, 47, radius, 0, Math.PI / 2);
      ctx.stroke();
    }

    ctx.strokeStyle = accent;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(47, 47);
    ctx.lineTo(85, 85);
    ctx.stroke();
    ctx.restore();
  }

  // Flache Stellmarke für die Flagge, nur in der Textur.
  for (const [radius, color, width] of [
    [40, '#a28a60', 2],
    [29, accent, 3],
  ]) {
    ctx.strokeStyle = color;
    ctx.lineWidth = width;
    ctx.beginPath();
    ctx.moveTo(256, 256 - radius);
    ctx.lineTo(256 + radius, 256);
    ctx.lineTo(256, 256 + radius);
    ctx.lineTo(256 - radius, 256);
    ctx.closePath();
    ctx.stroke();
  }

  return asTexture(canvas);
}

function createRiserTexture(accent) {
  const { canvas, ctx } = createTexturedCanvas(
    512, 64, '#342036', 281, 8, 2,
  );

  // Durchgehende Linien treffen sich an den vier Seitenkanten.
  ctx.fillStyle = '#8d7652';
  ctx.fillRect(0, 8, 512, 2);
  ctx.fillRect(0, 54, 512, 2);

  ctx.strokeStyle = '#694667';
  ctx.lineWidth = 2;
  ctx.beginPath();
  for (let x = 16; x < 512; x += 16) {
    ctx.moveTo(x, 21);
    ctx.lineTo(x, 43);
  }
  ctx.stroke();

  ctx.fillStyle = accent;
  ctx.fillRect(234, 30, 44, 4);
  return asTexture(canvas);
}

function createFlaggenpodest(variant = 'a') {
  const isApricot = variant === 'b';
  const accent = isApricot ? '#dda68b' : '#a5c7b4';

  const group = new THREE.Group();
  group.name = isApricot ? 'Flaggenpodest_Apricot' : 'Flaggenpodest_Mint';

  const anthracite = new THREE.MeshStandardMaterial({
    color: '#252429',
    roughness: 0.88,
  });

  const aubergine = new THREE.MeshStandardMaterial({
    map: createRiserTexture(accent),
    roughness: 0.8,
  });

  const velvet = new THREE.MeshStandardMaterial({
    map: createVelvetTexture(accent),
    roughness: 0.96,
  });

  const brassCanvas = createTexturedCanvas(
    256, 64, '#ad9365', 419, 6, 15,
  ).canvas;
  const brass = new THREE.MeshStandardMaterial({
    map: asTexture(brassCanvas),
    metalness: 0.65,
    roughness: 0.62,
  });

  // BoxGeometry-Materialreihenfolge: +X, -X, +Y, -Y, +Z, -Z.
  function addLayer(name, size, height, topY, side, top = side, bottom = side) {
    const mesh = new THREE.Mesh(
      new THREE.BoxGeometry(size, height, size),
      [side, side, top, bottom, side, side],
    );
    mesh.name = name;
    mesh.position.y = topY - height / 2;
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    group.add(mesh);
  }

  // Von oben nach unten: Samtplatte, Messingkante, Zarge, Sockel.
  addLayer('Samtplatte',    2.96875, 0.03125,   0,         aubergine, velvet);
  addLayer('Messingkante',  2.984375, 0.015625, -0.03125,  brass);
  addLayer('Auberginezarge', 2.90625, 0.140625, -0.046875, aubergine);
  addLayer('Sockel',        3,       0.0625,   -0.1875,   anthracite);

  return group;
}
window.NACHTPROBE_ASSETS.flaggenpodest = createFlaggenpodest;
})();

// ---- flaggenstaender.js (createFlaggenstaender) ----
(function () {
'use strict';
const THREE = window.THREE;
const VARIANTEN = {
  a: { symbolfarbe: 0x8fffd0, segmente: 64 },
  b: { symbolfarbe: 0xffb388, segmente: 4 },
};

function createFlaggenstaender(variant = 'a') {
  const basis = String(variant).trim().toLowerCase();
  if (basis !== 'a' && basis !== 'b') {
    throw new RangeError(`Unbekannte Basis "${variant}": erwartet "a" oder "b".`);
  }

  const { symbolfarbe, segmente } = VARIANTEN[basis];
  const gruppe = new THREE.Group();
  gruppe.name = `Flaggenstaender_${basis.toUpperCase()}`;

  // Die Texturen entstehen direkt im Speicher, ohne Canvas oder Bilddateien.
  const aubergine = new THREE.MeshStandardMaterial({
    map: createOberflaeche([76, 45, 71], 8, 0x2317),
    roughness: 0.76,
    metalness: 0.08,
  });
  const anthrazit = new THREE.MeshStandardMaterial({
    map: createOberflaeche([43, 45, 51], 7, 0x3649),
    roughness: 0.86,
    metalness: 0.14,
  });
  const messing = new THREE.MeshStandardMaterial({
    map: createOberflaeche([164, 133, 81], 8, 0x5923, true),
    roughness: 0.64,
    metalness: 0.62,
  });
  const leuchtmaterial = new THREE.MeshStandardMaterial({
    color: symbolfarbe,
    emissive: symbolfarbe,
    emissiveIntensity: 0.9,
    roughness: 0.46,
    metalness: 0,
  });

  function mesh(name, geometrie, material, x = 0, y = 0, z = 0) {
    const objekt = new THREE.Mesh(geometrie, material);
    objekt.name = name;
    objekt.position.set(x, y, z);
    objekt.castShadow = material !== leuchtmaterial;
    objekt.receiveShadow = material !== leuchtmaterial;
    gruppe.add(objekt);
    return objekt;
  }

  function quader(name, b, h, t, material, x, y, z) {
    return mesh(name, new THREE.BoxGeometry(b, h, t), material, x, y, z);
  }

  function sockelstufe(name, breite, ecke, unten, hoehe, material) {
    const r = breite / 2;
    const k = r - ecke;
    const geo = polygon([
      [-k, -r], [k, -r], [r, -k], [r, k],
      [k, r], [-k, r], [-r, k], [-r, -k],
    ], hoehe);
    geo.rotateX(-Math.PI / 2);
    mesh(name, geo, material, 0, unten + hoehe / 2, 0);
  }

  // Abgeschrägte Sockelecken und gestaffelte Art-déco-Profile.
  sockelstufe('Sockel_Grundplatte', 0.65, 0.068, 0, 0.095, anthrazit);
  sockelstufe('Sockel_Messingfuge', 0.605, 0.061, 0.095, 0.017, messing);
  sockelstufe('Sockel_Mittelstufe', 0.56, 0.058, 0.112, 0.078, aubergine);
  sockelstufe('Sockel_Schulter', 0.466, 0.048, 0.19, 0.038, aubergine);
  sockelstufe('Sockel_Kragen', 0.326, 0.034, 0.228, 0.041, anthrazit);

  quader('Schaft', 0.266, 1.218, 0.224, aubergine, 0, 0.862, 0);
  quader('Kopfauflage', 0.314, 0.05, 0.254, anthrazit, 0, 1.449, 0);
  quader('Kopfauflage_Messing', 0.288, 0.019, 0.238, messing, 0, 1.48, 0);

  const kopfkontur = [
    [-0.153, -0.34], [0.153, -0.34], [0.225, -0.262], [0.225, 0.238],
    [0.151, 0.312], [-0.151, 0.312], [-0.225, 0.238], [-0.225, -0.262],
  ];
  mesh('Kopf_Gehaeuse', polygon(kopfkontur, 0.176), aubergine, 0, 1.8, 0);

  quader('Krone_Unterstufe', 0.28, 0.038, 0.18, anthrazit, 0, 2.12, 0);
  quader('Krone_Messingband', 0.22, 0.032, 0.155, messing, 0, 2.153, 0);
  quader('Krone_Abschluss', 0.152, 0.031, 0.128, aubergine, 0, 2.1845, 0);

  const kopfblende = polygon(
    kopfkontur.map(([x, y]) => [x * 0.91, y * 0.93]),
    0.016,
  );
  const fassung = medaillon(0.195, 0.034, segmente);
  const schattenfuge = medaillon(0.174, 0.022, segmente);
  const leuchtzeichen = medaillon(0.153, 0.024, segmente);

  for (const seite of [1, -1]) {
    const ansicht = seite === 1 ? 'Vorn' : 'Hinten';

    quader(`${ansicht}_Schaftfeld`, 0.148, 1.112, 0.016,
      anthrazit, 0, 0.855, seite * 0.116);

    for (const x of [-0.103, 0.103]) {
      quader(`${ansicht}_Messingader_${x < 0 ? 'L' : 'R'}`,
        0.012, 1.076, 0.014, messing, x, 0.855, seite * 0.117);
    }

    mesh(`${ansicht}_Kopfblende`, kopfblende, anthrazit, 0, 1.8, seite * 0.09);
    mesh(`${ansicht}_Symbolfassung`, fassung, messing, 0, 1.836, seite * 0.104);
    mesh(`${ansicht}_Schattenfuge`, schattenfuge, anthrazit, 0, 1.836, seite * 0.123);
    mesh(`${ansicht}_Leuchtsymbol`, leuchtzeichen, leuchtmaterial, 0, 1.836, seite * 0.14);

    // Unter dem Symbol wiederholt ein dreistufiges Relief die Silhouette der Krone.
    for (let i = 0; i < 3; i++) {
      quader(`${ansicht}_Relief_${i + 1}`, 0.088 + i * 0.047, 0.01, 0.009,
        messing, 0, 1.566 + i * 0.026, seite * 0.101);
    }
  }

  // t ist die verstrichene Zeit in Sekunden. Ohne Update leuchtet das Symbol konstant.
  gruppe.userData.update = (t) => {
    if (!Number.isFinite(t)) return;
    leuchtmaterial.emissiveIntensity = 0.9 + 0.13 * Math.sin(t * 2 * Math.PI / 4.6);
  };

  return gruppe;
}

function polygon(punkte, tiefe) {
  const form = new THREE.Shape();
  form.moveTo(...punkte[0]);
  for (let i = 1; i < punkte.length; i++) form.lineTo(...punkte[i]);
  form.closePath();

  const geo = new THREE.ExtrudeGeometry(form, {
    depth: tiefe,
    bevelEnabled: false,
  });
  geo.translate(0, 0, -tiefe / 2);
  return geo;
}

function medaillon(radius, tiefe, segmente) {
  // Vier Segmente ergeben nach dem Drehen eine Raute mit senkrechter Spitze.
  return new THREE.CylinderGeometry(radius, radius, tiefe, segmente)
    .rotateX(Math.PI / 2);
}

function createOberflaeche(rgb, koernung, seed, gebuerstet = false) {
  const groesse = 128;
  const daten = new Uint8Array(groesse * groesse * 4);
  let zustand = seed >>> 0;

  function zufall() {
    zustand = (Math.imul(zustand, 1664525) + 1013904223) >>> 0;
    return zustand / 4294967296;
  }

  for (let y = 0; y < groesse; y++) {
    const bürstspur = gebuerstet ? (zufall() - 0.5) * 13 : 0;
    for (let x = 0; x < groesse; x++) {
      const i = (y * groesse + x) * 4;
      const korn = (zufall() - 0.5) * koernung + bürstspur;
      for (let kanal = 0; kanal < 3; kanal++) {
        daten[i + kanal] = Math.max(0, Math.min(255, Math.round(rgb[kanal] + korn)));
      }
      daten[i + 3] = 255;
    }
  }

  const textur = new THREE.DataTexture(daten, groesse, groesse, THREE.RGBAFormat);
  textur.colorSpace = THREE.SRGBColorSpace;
  textur.magFilter = THREE.LinearFilter;
  textur.minFilter = THREE.LinearMipmapLinearFilter;
  textur.generateMipmaps = true;
  textur.needsUpdate = true;
  return textur;
}
window.NACHTPROBE_ASSETS.flaggenstaender = createFlaggenstaender;
})();

// ---- akustikwand.js (createAkustikwand) ----
(function () {
'use strict';
const THREE = window.THREE;
function createStofftextur() {
  const size = 128;
  const data = new Uint8Array(size * size * 4);
  let seed = 0x5a17c9e3;

  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      seed ^= seed << 13;
      seed ^= seed >>> 17;
      seed ^= seed << 5;

      // Kette und Schuss wechseln sich an den Kreuzungen ab.
      const warpOnTop = ((x >> 2) + (y >> 2)) % 2 === 0;
      const thread = (warpOnTop ? x : y) % 4;
      const ridge = thread === 1 || thread === 2 ? 13 : -7;
      const grain = ((seed >>> 0) % 11) - 5;
      const value = 216 + ridge + grain;
      const i = (y * size + x) * 4;

      data[i] = data[i + 1] = data[i + 2] = value;
      data[i + 3] = 255;
    }
  }

  const texture = new THREE.DataTexture(data, size, size, THREE.RGBAFormat);
  texture.name = 'Nachtprobe_Akustikwand_Stoffgewebe';
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
  texture.repeat.set(2, 6);
  texture.generateMipmaps = true;
  texture.minFilter = THREE.LinearMipmapLinearFilter;
  texture.magFilter = THREE.LinearFilter;
  texture.needsUpdate = true;
  return texture;
}

function createAkustikwand(variant = 'a') {
  const hasBand = variant === 'b';
  const group = new THREE.Group();
  group.name = `Nachtprobe_Akustikwand_${hasBand ? 'b' : 'a'}`;

  const box = new THREE.BoxGeometry(1, 1, 1);
  const metal = new THREE.MeshStandardMaterial({
    color: 0xb58b55,
    metalness: 0.72,
    roughness: 0.44,
  });
  const matte = (color, roughness = 0.9) =>
    new THREE.MeshStandardMaterial({ color, roughness });

  // QA-Fix „pechschwarze, detaillose Wandplatte“: Träger und Paneel eine
  // Wert-Stufe anheben, Stoff zusätzlich minimal emissiv, damit die Front
  // auch unbeleuchtet noch Struktur zeigt (kein Voll-Schwarz mehr).
  const anthrazit = matte(0x322c38);
  const aubergine = matte(0x433043);
  const stoffMap = createStofftextur();
  const stoff = (color) =>
    new THREE.MeshStandardMaterial({
      color, map: stoffMap, roughness: 0.98,
      emissive: 0x1b131c, emissiveIntensity: 0.55,
    });
  const pflaumensamt = stoff(0x6d4a67);
  const dunklerStoff = stoff(0x514858);

  function block(name, material, w, h, d, x, y, z) {
    const mesh = new THREE.Mesh(box, material);
    mesh.name = name;
    mesh.scale.set(w, h, d);
    mesh.position.set(x, y, z);
    mesh.receiveShadow = true;
    group.add(mesh);
    return mesh;
  }

  // Träger von z = −0,20 bis +0,14; der Sockel reicht bis +0,20.
  const traeger = block('Wandtraeger', anthrazit, 4, 4, 0.34, 0, 2, -0.03);
  traeger.castShadow = true;
  block('Sockel', anthrazit, 4, 0.24, 0.06, 0, 0.12, 0.17);
  block('Oberer_Abschluss', anthrazit, 4, 0.24, 0.044, 0, 3.88, 0.162);

  const strips = [];

  function messingleiste(x1, y1, x2, y2, width = 0.012, z = 0.188, depth = 0.012) {
    const dx = x2 - x1;
    const dy = y2 - y1;
    strips.push({
      x: (x1 + x2) / 2,
      y: (y1 + y2) / 2,
      z,
      length: Math.hypot(dx, dy),
      angle: Math.atan2(dy, dx),
      width,
      depth,
    });
  }

  [-1.5, -0.5, 0.5, 1.5].forEach((x, i) => {
    const inner = i === 1 || i === 2;
    const left = x - 0.39;
    const right = x + 0.39;
    const fabric = inner ? pflaumensamt : dunklerStoff;

    block(`Paneel_${i + 1}`, inner ? aubergine : anthrazit,
      0.94, 3.44, 0.032, x, 2, 0.156);

    // Nur die Vorderseite (+Z) trägt das Gewebe; die Kanten sind dunkel.
    block(`Absorberfeld_${i + 1}`,
      [aubergine, aubergine, aubergine, aubergine, fabric, aubergine],
      0.76, 2.28, 0.026, x, 2, 0.169);

    messingleiste(left, 0.84, right, 0.84);
    messingleiste(left, 3.16, right, 3.16);
    messingleiste(left, 0.84, left, 3.16);
    messingleiste(right, 0.84, right, 3.16);

    // Zwei gestaffelte Winkel bilden die Art-déco-Krone.
    for (const [halfWidth, base, peak] of [
      [0.34, 3.24, 3.56],
      [0.22, 3.23, 3.44],
    ]) {
      messingleiste(x - halfWidth, base, x, peak);
      messingleiste(x, peak, x + halfWidth, base);
    }

    if (!hasBand) messingleiste(x - 0.33, 3.88, x + 0.33, 3.88);
  });

  if (hasBand) {
    messingleiste(-2, 3.88, 2, 3.88, 0.065, 0.192, 0.016);
  }

  // Rückseite (−Z): eigenes Stofffeld je Paneel mit Messingrahmen, damit die
  // Wand von hinten (Basistaschen, Kulissengang) keine schwarze glatte Platte
  // ist, sondern dieselbe Sprache spricht wie die Front (QA-Fix Nachtprobe).
  [-1.5, -0.5, 0.5, 1.5].forEach((x, i) => {
    const inner = i === 1 || i === 2;
    const fabric = inner ? pflaumensamt : dunklerStoff;
    block(`Rueckfeld_${i + 1}`, fabric, 0.94, 3.44, 0.028, x, 2, -0.216);
    const left = x - 0.39;
    const right = x + 0.39;
    messingleiste(left, 0.84, right, 0.84, 0.012, -0.234);
    messingleiste(left, 3.16, right, 3.16, 0.012, -0.234);
    messingleiste(left, 0.84, left, 3.16, 0.012, -0.234);
    messingleiste(right, 0.84, right, 3.16, 0.012, -0.234);
  });

  // Alle Messingleisten teilen sich Geometrie und Draw Call.
  const brasswork = new THREE.InstancedMesh(box, metal, strips.length);
  brasswork.name = hasBand ? 'Messingprofile_mit_Band' : 'Messingprofile';
  brasswork.receiveShadow = true;

  const transform = new THREE.Object3D();
  strips.forEach((strip, i) => {
    transform.position.set(strip.x, strip.y, strip.z);
    transform.rotation.z = strip.angle;
    transform.scale.set(strip.length, strip.width, strip.depth);
    transform.updateMatrix();
    brasswork.setMatrixAt(i, transform.matrix);
  });
  brasswork.instanceMatrix.needsUpdate = true;
  group.add(brasswork);

  const mint = new THREE.Mesh(
    new THREE.CylinderGeometry(0.047, 0.047, 0.014, 24),
    matte(0x91cdb3, 0.62),
  );
  mint.name = 'Mint_Kreis';
  mint.rotation.x = Math.PI / 2;
  mint.position.set(-0.5, 0.58, 0.178);
  group.add(mint);

  const apricot = block('Apricot_Raute', matte(0xe4a383, 0.62),
    0.073, 0.073, 0.014, 0.5, 0.58, 0.178);
  apricot.rotation.z = Math.PI / 4;

  return group;
}
window.NACHTPROBE_ASSETS.akustikwand = createAkustikwand;
})();

// ---- vorhangportal.js (createVorhangportal) ----
(function () {
'use strict';
const THREE = window.THREE;
function createVorhangportal(variant = 'a') {
  const mode = variant === 'b' ? 'b' : 'a';
  const halfClosed = mode === 'b';
  const root = new THREE.Group();
  root.name = `Vorhangportal_${mode}`;

  const group = (name) => {
    const node = new THREE.Group();
    node.name = name;
    root.add(node);
    return node;
  };

  const frame = group('Art-déco-Rahmen');
  const hardware = group('Messingstange und Ringe');
  const drapery = group('Pflaumensamt und Quasten');

  const standard = (color, metalness = 0, roughness = 0.65) =>
    new THREE.MeshStandardMaterial({ color, metalness, roughness });

  const charcoal = standard(0x26232a, 0.18, 0.59);
  const aubergine = standard(0x342138, 0.12, 0.54);
  const recess = standard(0x1d1721, 0.08, 0.76);
  const brass = standard(0xb18a4b, 0.76, 0.33);
  const darkBrass = standard(0x76552d, 0.64, 0.46);
  const braid = standard(0x8f693c, 0.29, 0.58);
  const braidLight = standard(0xc29c60, 0.35, 0.52);
  const stitch = standard(0x49243e, 0, 0.84);

  function mesh(parent, geometry, material, x = 0, y = 0, z = 0) {
    const node = new THREE.Mesh(geometry, material);
    node.position.set(x, y, z);
    node.castShadow = true;
    node.receiveShadow = true;
    parent.add(node);
    return node;
  }

  function box(parent, material, x, y, z, w, h, d) {
    return mesh(parent, new THREE.BoxGeometry(w, h, d), material, x, y, z);
  }

  function bar(material, x1, y1, x2, y2, z, thickness) {
    const dx = x2 - x1;
    const dy = y2 - y1;
    const node = box(frame, material, (x1 + x2) / 2, (y1 + y2) / 2, z,
      Math.hypot(dx, dy), thickness, 0.012);
    node.rotation.z = Math.atan2(dy, dx);
  }

  function tube(parent, points, radius, material, segments = 40, sides = 6) {
    const curve = new THREE.CatmullRomCurve3(points);
    return mesh(parent, new THREE.TubeGeometry(curve, segments, radius, sides, false), material);
  }

  const point = (x, y, z) => new THREE.Vector3(x, y, z);
  const lerp = THREE.MathUtils.lerp;
  const smooth = (t) => t * t * (3 - 2 * t);

  // Die beiden Sockel bilden die Außenkanten und setzen die Gesamttiefe.
  for (const side of [-1, 1]) {
    const x = side * 1.83;
    box(frame, charcoal, x, 0.075, 0, 0.34, 0.15, 0.70);
    box(frame, darkBrass, x, 0.168, 0, 0.32, 0.036, 0.58);
    box(frame, aubergine, x, 1.915, -0.035, 0.28, 3.46, 0.47);
    box(frame, recess, x, 1.90, 0.207, 0.15, 3.25, 0.024);
    box(frame, charcoal, x, 3.60, -0.005, 0.32, 0.12, 0.55);

    for (const offset of [-0.083, 0.083]) {
      box(frame, brass, x + offset, 1.89, 0.226, 0.014, 3.19, 0.016);
    }

    for (const y of [0.33, 3.43]) {
      box(frame, darkBrass, x, y, 0.230, 0.12, 0.022, 0.016);
    }

    if (halfClosed) {
      const y = 2.82;
      if (side < 0) {
        const disk = (material, radius, depth, z) => {
          const node = mesh(frame,
            new THREE.CylinderGeometry(radius, radius, depth, 32), material, x, y, z);
          node.rotation.x = Math.PI / 2;
        };
        disk(brass, 0.055, 0.018, 0.232);
        disk(standard(0x8be0c5, 0.10, 0.36), 0.044, 0.012, 0.245);
      } else {
        box(frame, brass, x, y, 0.232, 0.084, 0.084, 0.018).rotation.z = Math.PI / 4;
        box(frame, standard(0xf0aa83, 0.10, 0.36),
          x, y, 0.245, 0.066, 0.066, 0.012).rotation.z = Math.PI / 4;
      }
    }
  }

  // Gestufter Sturz mit symmetrischem Messingfächer.
  box(frame, charcoal, 0, 3.77, -0.012, 4.00, 0.24, 0.54);
  box(frame, aubergine, 0, 3.88, -0.012, 3.90, 0.10, 0.58);
  box(frame, charcoal, 0, 3.95, -0.012, 3.78, 0.10, 0.52);
  box(frame, brass, 0, 3.909, 0.282, 3.90, 0.018, 0.025);
  box(frame, darkBrass, 0, 3.676, 0.260, 3.98, 0.018, 0.023);

  for (const side of [-1, 1]) {
    for (let i = 0; i < 3; i++) {
      const y = 3.72 + i * 0.044;
      bar(darkBrass, side * (0.40 + i * 0.15), y, side * 1.75, y, 0.265, 0.010);
    }
    for (let i = 1; i <= 3; i++) {
      bar(brass, 0, 3.697, side * i * 0.102, 3.857 - i * 0.016, 0.271, 0.010);
    }
  }
  bar(brass, 0, 3.697, 0, 3.875, 0.271, 0.012);

  const rodY = 3.575;
  const rodZ = 0.142;
  mesh(hardware, new THREE.CylinderGeometry(0.025, 0.025, 3.60, 24),
    brass, 0, rodY, rodZ).rotation.z = Math.PI / 2;

  const finial = new THREE.LatheGeometry([
    [0.000, 0.000], [0.040, 0.000], [0.043, 0.012], [0.032, 0.024],
    [0.033, 0.035], [0.050, 0.052], [0.046, 0.071], [0.026, 0.087],
    [0.000, 0.097],
  ].map(([r, y]) => new THREE.Vector2(r, y)), 24);

  for (const side of [-1, 1]) {
    mesh(hardware, finial, brass, side * 1.80, rodY, rodZ).rotation.z =
      -side * Math.PI / 2;
  }

  // Wiederholbares Fadenrelief, ohne Bilddatei, Canvas oder DOM.
  const texSize = 32;
  const pixels = new Uint8Array(texSize * texSize * 4);
  for (let y = 0; y < texSize; y++) {
    for (let x = 0; x < texSize; x++) {
      const warp = Math.cos(2 * Math.PI * x / 4);
      const weft = Math.cos(2 * Math.PI * y / 4);
      const offset = (y * texSize + x) * 4;
      const value = Math.round(128 + 24 * warp + 11 * weft + 8 * warp * weft);
      pixels[offset] = pixels[offset + 1] = pixels[offset + 2] = value;
      pixels[offset + 3] = 255;
    }
  }

  const weave = new THREE.DataTexture(pixels, texSize, texSize, THREE.RGBAFormat);
  weave.wrapS = weave.wrapT = THREE.RepeatWrapping;
  weave.repeat.set(4, 16);
  weave.magFilter = THREE.LinearFilter;
  weave.minFilter = THREE.LinearMipmapLinearFilter;
  weave.generateMipmaps = true;
  weave.needsUpdate = true;

  const velvet = new THREE.MeshPhysicalMaterial({
    color: 0xffffff,
    vertexColors: true,
    side: THREE.DoubleSide,
    roughness: 0.87,
    sheen: 0.85,
    sheenColor: 0x9d5d8d,
    sheenRoughness: 0.82,
    bumpMap: weave,
    bumpScale: 0.0012,
  });

  const tieT = 0.60;
  const outer = 1.73;
  const panels = halfClosed ? [0.47, 0.87, 0.78] : [0.89, 1.40, 1.19];

  function innerAt(t) {
    return t <= tieT
      ? lerp(panels[0], panels[1], smooth(t / tieT))
      : lerp(panels[1], panels[2], smooth((t - tieT) / (1 - tieT)));
  }

  function foldPhase(s, t) {
    return 2 * Math.PI * (7 * s + 0.18 * Math.sin(7 * s + 3 * t)) +
      0.53 * Math.sin(Math.PI * t);
  }

  function clothPoint(side, s, t) {
    const phase = foldPhase(s, t);
    const gather = Math.exp(-((t - tieT) ** 2) / 0.019);
    const amplitude = (0.054 + 0.024 * t - 0.034 * gather) *
      lerp(0.46, 1, Math.min(1, t * 12));
    const x = lerp(outer, innerAt(t), s) +
      0.010 * Math.sin(Math.PI * s) * Math.sin(phase);
    const y = 3.525 - 3.455 * t +
      0.021 * t ** 9 * (0.5 + 0.5 * Math.cos(phase));
    const z = 0.112 + 0.030 * Math.exp(-16 * t) +
      amplitude * (Math.cos(phase) + 0.22 * Math.cos(2 * phase));
    return point(side * x, y, z);
  }

  const basePlum = new THREE.Color(0x582c50);
  const color = new THREE.Color();
  const ring = new THREE.TorusGeometry(0.034, 0.0055, 8, 24);
  const strap = new THREE.BoxGeometry(0.016, 0.035, 0.012);

  function makePanel(side) {
    const columns = 84;
    const rows = 64;
    const stride = columns + 1;
    const positions = [];
    const uvs = [];
    const colors = [];
    const indices = [];

    for (let j = 0; j <= rows; j++) {
      const t = j / rows;
      for (let i = 0; i <= columns; i++) {
        const s = i / columns;
        const p = clothPoint(side, s, t);
        positions.push(p.x, p.y, p.z);
        uvs.push(s, 1 - t);
        const fold = 0.5 + 0.5 * Math.cos(foldPhase(s, t));
        const hem = t > 0.978 ? 0.79 : 1;
        color.copy(basePlum).multiplyScalar((0.74 + fold * 0.34) * hem);
        colors.push(color.r, color.g, color.b);
      }
    }

    for (let j = 0; j < rows; j++) {
      for (let i = 0; i < columns; i++) {
        const a = j * stride + i;
        const b = a + 1;
        const c = a + stride;
        const d = c + 1;
        if (side > 0) indices.push(a, b, c, b, d, c);
        else indices.push(a, c, b, b, c, d);
      }
    }

    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
    geometry.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
    geometry.setIndex(indices);
    geometry.computeVertexNormals();

    const panel = mesh(drapery, geometry, velvet);
    panel.name = side < 0 ? 'Samtbahn links' : 'Samtbahn rechts';

    tube(drapery, Array.from({ length: 41 }, (_, i) => clothPoint(side, 1, i / 40)),
      0.008, stitch, 64);
    tube(drapery, Array.from({ length: 85 }, (_, i) => clothPoint(side, i / 84, 1)),
      0.007, stitch, 96);

    for (let i = 0; i < 8; i++) {
      const p = clothPoint(side, (i + 0.5) / 8, 0);
      mesh(hardware, ring, brass, p.x, rodY, rodZ).rotation.y = Math.PI / 2;
      mesh(drapery, strap, stitch, p.x, 3.534, p.z);
    }
  }

  function twistedCord(points, turns, radius) {
    const guide = new THREE.CatmullRomCurve3(points);
    const segments = Math.max(24, turns * 12);
    const frames = guide.computeFrenetFrames(segments, false);

    for (let strand = 0; strand < 2; strand++) {
      const samples = [];
      for (let i = 0; i <= segments; i++) {
        const t = i / segments;
        const angle = 2 * Math.PI * turns * t + Math.PI * strand;
        samples.push(guide.getPointAt(t)
          .addScaledVector(frames.normals[i], radius * Math.cos(angle))
          .addScaledVector(frames.binormals[i], radius * Math.sin(angle)));
      }
      tube(drapery, samples, radius * 1.08, strand ? braidLight : braid, segments);
    }
  }

  const tasselCap = new THREE.LatheGeometry([
    [0.000, 0.000], [0.028, 0.000], [0.032, 0.015], [0.024, 0.030],
    [0.020, 0.044], [0.026, 0.052], [0.017, 0.064], [0.000, 0.067],
  ].map(([r, y]) => new THREE.Vector2(r, y)), 24);

  const tasselCore = new THREE.CylinderGeometry(0.019, 0.036, 0.129, 20);

  function makeTieback(side) {
    const y = clothPoint(side, 1, tieT).y;
    const inner = innerAt(tieT);
    const knot = point(side * (inner - 0.018), y - 0.031, 0.205);

    twistedCord([
      point(side * 1.79, y + 0.096, 0.193),
      point(side * 1.70, y + 0.017, 0.192),
      point(side * lerp(outer, inner, 0.50), y - 0.042, 0.213),
      knot,
    ], 16, 0.007);

    mesh(drapery, new THREE.SphereGeometry(0.020, 14, 10), braidLight,
      knot.x, knot.y, knot.z);

    const x = knot.x - side * 0.043;
    const top = knot.y - 0.152;
    const z = 0.221;
    twistedCord([
      knot,
      point(knot.x - side * 0.045, knot.y - 0.050, 0.229),
      point(x, top + 0.060, z),
    ], 5, 0.005);

    mesh(drapery, tasselCap, brass, x, top, z);
    mesh(drapery, tasselCore, braid, x, top - 0.060, z);

    for (let i = 0; i < 18; i++) {
      const samples = [];
      for (let j = 0; j <= 8; j++) {
        const t = j / 8;
        const angle = 2 * Math.PI * i / 18 + 0.72 * t;
        const r = lerp(0.021, 0.041, t ** 0.8);
        const length = 0.140 + 0.006 * Math.sin(i * 2.4);
        samples.push(point(x + r * Math.cos(angle), top - length * t,
          z + r * Math.sin(angle)));
      }
      tube(drapery, samples, 0.0031, i % 3 === 0 ? braidLight : braid, 10, 5);
    }
  }

  for (const side of [-1, 1]) {
    makePanel(side);
    makeTieback(side);
  }

  return root;
}
window.NACHTPROBE_ASSETS.vorhangportal = createVorhangportal;
})();

// ---- kulissenfluegel.js (createKulissenfluegel) ----
(function () {
'use strict';
const THREE = window.THREE;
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

function createKulissenfluegel(variant = 'a') {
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
window.NACHTPROBE_ASSETS.kulissenfluegel = createKulissenfluegel;
})();

// ---- sitzinsel.js (createSitzinsel) ----
(function () {
'use strict';
const THREE = window.THREE;
function createSitzinsel(variant = 'a') {
  const key = variant === 'b' ? 'b' : 'a';
  const seats = key === 'a' ? 2 : 3;
  const group = new THREE.Group();
  group.name = `L05_B07_Sitzinsel_${key}`;
  group.userData.variant = key;
  group.userData.seatCount = seats;

  function addMesh(parent, name, geometry, material, x, y, z) {
    const mesh = new THREE.Mesh(geometry, material);
    mesh.name = name;
    mesh.position.set(x, y, z);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    parent.add(mesh);
    return mesh;
  }

  function subGroup(parent, name, x, y, z, rotationX = 0) {
    const part = new THREE.Group();
    part.name = name;
    part.position.set(x, y, z);
    part.rotation.x = rotationX;
    parent.add(part);
    return part;
  }

  // Nahtlos kachelbarer Samtflor, ohne Canvas oder externe Bilddateien.
  function velvetTextures() {
    const size = 128;
    const color = new Uint8Array(size * size * 4);
    const bump = new Uint8Array(color.length);
    let seed = 0x53a71f09;

    for (let y = 0; y < size; y++) {
      for (let x = 0; x < size; x++) {
        seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
        const noise = (seed >>> 24) / 255 - 0.5;
        const warp = Math.sin(2 * Math.PI * (33 * x + 5 * y) / size);
        const nap = Math.sin(2 * Math.PI * (8 * x - y) / size);
        const c = Math.round(227 + 21 * noise + 7 * warp + 4 * nap);
        const h = Math.round(128 + 70 * noise + 18 * warp);
        const i = 4 * (y * size + x);
        color[i] = color[i + 1] = color[i + 2] = c;
        bump[i] = bump[i + 1] = bump[i + 2] = h;
        color[i + 3] = bump[i + 3] = 255;
      }
    }

    function texture(data, colorSpace) {
      const tex = new THREE.DataTexture(data, size, size, THREE.RGBAFormat);
      tex.colorSpace = colorSpace;
      tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
      tex.repeat.set(2.5, 2.5);
      tex.magFilter = THREE.LinearFilter;
      tex.minFilter = THREE.LinearMipmapLinearFilter;
      tex.generateMipmaps = true;
      tex.anisotropy = 4;
      tex.needsUpdate = true;
      return tex;
    }

    return {
      map: texture(color, THREE.SRGBColorSpace),
      bumpMap: texture(bump, THREE.NoColorSpace),
    };
  }

  const velvet = new THREE.MeshPhysicalMaterial({
    color: key === 'a' ? 0x613753 : 0x77405d,
    ...velvetTextures(),
    bumpScale: 0.0008,
    roughness: 0.86,
    sheen: 0.9,
    sheenColor: key === 'a' ? 0xb16e94 : 0xcd809c,
    sheenRoughness: 0.78,
  });
  const pipingMaterial = new THREE.MeshStandardMaterial({
    color: key === 'a' ? 0x8c526f : 0xa15c77,
    roughness: 0.85,
  });
  const anthracite = new THREE.MeshStandardMaterial({
    color: 0x29252e, roughness: 0.72, metalness: 0.18,
  });
  const aubergine = new THREE.MeshStandardMaterial({
    color: 0x392538, roughness: 0.65,
  });
  const brass = new THREE.MeshStandardMaterial({
    color: 0xb7955c, roughness: 0.35, metalness: 0.68,
  });
  const satinBrass = new THREE.MeshStandardMaterial({
    color: 0x8f7147, roughness: 0.47, metalness: 0.58,
  });
  const mint = new THREE.MeshStandardMaterial({
    color: 0x9bdbc4, roughness: 0.38,
  });
  const apricot = new THREE.MeshStandardMaterial({
    color: 0xe6aa86, roughness: 0.38,
  });

  function roundedRect(w, h, r) {
    const x = w / 2;
    const y = h / 2;
    const s = new THREE.Shape();
    s.moveTo(-x + r, -y);
    s.lineTo(x - r, -y);
    s.quadraticCurveTo(x, -y, x, -y + r);
    s.lineTo(x, y - r);
    s.quadraticCurveTo(x, y, x - r, y);
    s.lineTo(-x + r, y);
    s.quadraticCurveTo(-x, y, -x, y - r);
    s.lineTo(-x, -y + r);
    s.quadraticCurveTo(-x, -y, -x + r, -y);
    return s;
  }

  // Breite und Höhe liegen in XY, die Dicke in Z.
  const boxCache = new Map();
  function boxGeometry(w, h, d, r, bevel) {
    const id = [w, h, d, r, bevel].join('/');
    if (!boxCache.has(id)) {
      const depth = d - 2 * bevel;
      const geometry = new THREE.ExtrudeGeometry(
        roundedRect(w - 2 * bevel, h - 2 * bevel, r - bevel),
        {
          depth,
          steps: 1,
          curveSegments: 5,
          bevelEnabled: true,
          bevelThickness: bevel,
          bevelSize: bevel,
          bevelSegments: 3,
        },
      );
      geometry.translate(0, 0, -depth / 2);
      boxCache.set(id, geometry);
    }
    return boxCache.get(id);
  }

  function block(parent, name, material, x, y, z, w, h, d, r, bevel) {
    return addMesh(parent, name, boxGeometry(w, h, d, r, bevel), material, x, y, z);
  }

  function pipingGeometry(w, h, r, inset, thickness) {
    const points = roundedRect(w - 2 * inset, h - 2 * inset, r - inset)
      .getPoints(6)
      .map(({ x, y }) => new THREE.Vector3(x, y, 0));
    points.pop(); // Der geschlossene Spline ergänzt den doppelten Endpunkt.
    const curve = new THREE.CatmullRomCurve3(points, true, 'centripetal');
    return new THREE.TubeGeometry(curve, 96, thickness, 6, true);
  }

  function turnedGeometry(profile) {
    return new THREE.LatheGeometry(
      profile.map(([radius, height]) => new THREE.Vector2(radius, height)),
      20,
    );
  }

  const base = subGroup(group, 'Sockel_und_Messinggestell', 0, 0, 0);
  for (const side of [-1, 1]) {
    block(base, `Bodenkufe_${side}`, satinBrass, side * 1.60, 0.055, 0,
      0.20, 0.11, 1.60, 0.047, 0.034);
    block(base, `Kufenauflage_${side}`, anthracite, side * 1.60, 0.118, 0,
      0.16, 0.038, 1.42, 0.016, 0.010);
  }
  block(base, 'Geschlossener_Sockel', anthracite, 0, 0.195, 0,
    3.18, 0.20, 1.36, 0.065, 0.030);
  block(base, 'Sitztraverse', satinBrass, 0, 0.327, 0.020,
    3.16, 0.11, 1.31, 0.046, 0.024);
  block(base, 'Vordere_Zarge', aubergine, 0, 0.236, 0.651,
    3.07, 0.171, 0.124, 0.044, 0.016);

  // Gestufte Messinglinien und zwei kleine, nicht leuchtende Emaillezeichen.
  for (const side of [-1, 1]) {
    block(base, `Zargenlinie_${side}_lang`, brass, side * 0.79, 0.273, 0.711,
      1.25, 0.013, 0.009, 0.005, 0.002);
    block(base, `Zargenlinie_${side}_kurz`, satinBrass, side * 0.91, 0.194, 0.711,
      0.99, 0.010, 0.009, 0.004, 0.002);
  }
  const badgeRim = new THREE.CylinderGeometry(0.050, 0.050, 0.012, 32);
  const badgeFace = new THREE.CylinderGeometry(0.041, 0.041, 0.010, 32);
  addMesh(base, 'Fassung_Kreis', badgeRim, brass, -0.13, 0.233, 0.717)
    .rotation.x = Math.PI / 2;
  addMesh(base, 'Mint_Kreis', badgeFace, mint, -0.13, 0.233, 0.724)
    .rotation.x = Math.PI / 2;
  block(base, 'Fassung_Raute', brass, 0.13, 0.233, 0.717,
    0.073, 0.073, 0.013, 0.008, 0.004).rotation.z = Math.PI / 4;
  block(base, 'Apricot_Raute', apricot, 0.13, 0.233, 0.724,
    0.060, 0.060, 0.011, 0.007, 0.003).rotation.z = Math.PI / 4;

  const back = subGroup(group, 'Geneigte_Rueckenlehne', 0, 0.801, -0.490, -0.14);
  block(back, 'Lehnenschale', aubergine, 0, 0, 0,
    3.14, 0.65, 0.162, 0.088, 0.035);
  block(back, 'Rueckwand_Einsatz', anthracite, 0, -0.026, -0.083,
    2.98, 0.46, 0.043, 0.061, 0.014);
  block(group, 'Messingkrone', brass, 0, 1.125, -0.541,
    3.16, 0.050, 0.154, 0.021, 0.012);

  const span = 3.0;
  const pitch = span / seats;
  const seatW = pitch - 0.135;
  const backW = pitch - 0.088;
  const seatSeam = pipingGeometry(seatW, 1.10, 0.155, 0.075, 0.006);
  const backSeam = pipingGeometry(backW, 0.56, 0.126, 0.061, 0.005);

  for (let i = 0; i < seats; i++) {
    const x = -span / 2 + (i + 0.5) * pitch;
    const n = i + 1;
    const seat = subGroup(group, `Sitzplatz_${n}`, x, 0.452, 0.108, -Math.PI / 2);

    block(seat, `Sitzkissen_${n}`, velvet, 0, 0, 0,
      seatW, 1.10, 0.180, 0.155, 0.060);
    addMesh(seat, `Sitzkeder_${n}`, seatSeam, pipingMaterial, 0, 0, 0.089);

    block(back, `Lehnenpolster_${n}`, velvet, x, -0.027, 0.113,
      backW, 0.56, 0.145, 0.126, 0.048);
    addMesh(back, `Lehnenkeder_${n}`, backSeam, pipingMaterial, x, -0.027, 0.185);

    const motifW = Math.min(0.64, pitch * 0.62);
    for (let step = 0; step < 3; step++) {
      block(back, `Rueckwandlinie_${n}_${step}`, satinBrass,
        x, 0.055 - step * 0.044, -0.105,
        motifW * (1 - step * 0.23), 0.011, 0.008, 0.004, 0.002);
    }
  }

  const post = turnedGeometry([
    [0, 0], [0.072, 0], [0.072, 0.026], [0.059, 0.038],
    [0.043, 0.070], [0.034, 0.099], [0.035, 0.139],
    [0.048, 0.171], [0.051, 0.202], [0.046, 0.228],
    [0.034, 0.259], [0.035, 0.292], [0.054, 0.319],
    [0.057, 0.350], [0, 0.350],
  ]);
  const grip = turnedGeometry([
    [0, -0.432], [0.038, -0.432], [0.054, -0.412],
    [0.056, -0.381], [0.047, -0.351], [0.046, -0.310],
    [0.060, -0.250], [0.066, -0.130], [0.066, 0.130],
    [0.060, 0.250], [0.046, 0.310], [0.047, 0.351],
    [0.056, 0.381], [0.054, 0.412], [0.038, 0.432], [0, 0.432],
  ]);
  const collar = new THREE.CylinderGeometry(0.059, 0.059, 0.021, 20);

  for (let i = 0; i <= seats; i++) {
    const x = -span / 2 + i * pitch;
    const arm = subGroup(group, `Armlehne_${i + 1}`, x, 0, 0);
    for (const end of [-1, 1]) {
      addMesh(arm, `Spindel_${end}`, post, satinBrass, 0, 0.337, end * 0.346);
      addMesh(arm, `Messingring_${end}`, collar, brass, 0, 0.699, end * 0.384)
        .rotation.x = Math.PI / 2;
    }
    addMesh(arm, 'Gedrechselter_Griff', grip, aubergine, 0, 0.699, 0)
      .rotation.x = Math.PI / 2;
  }

  return group;
}
window.NACHTPROBE_ASSETS.sitzinsel = createSitzinsel;
})();

// ---- konzertfluegel.js (createKonzertfluegel) ----
(function () {
'use strict';
const THREE = window.THREE;
function createKonzertfluegel(variant = 'a') {
  const isB = variant === 'b';
  const group = new THREE.Group();
  group.name = `Konzertfluegel_${isB ? 'b' : 'a'}`;

  const standard = (color, roughness, metalness = 0) =>
    new THREE.MeshStandardMaterial({ color, roughness, metalness });

  const lacquer = new THREE.MeshPhysicalMaterial({
    color: 0x17121a,
    roughness: 0.24,
    metalness: 0.18,
    clearcoat: 1,
    clearcoatRoughness: 0.13,
  });
  const plum = standard(0x352135, 0.7);
  const charcoal = standard(0x27242a, 0.55);
  const brass = standard(0xc69a52, 0.32, 0.72);
  const ivory = standard(0xf5eee2, 0.28);
  const ebony = standard(0x131218, 0.3);

  function mesh(geometry, material, parent = group) {
    const object = new THREE.Mesh(geometry, material);
    object.castShadow = true;
    object.receiveShadow = true;
    parent.add(object);
    return object;
  }

  function box(w, h, d, x, y, z, material, parent = group) {
    const object = mesh(new THREE.BoxGeometry(w, h, d), material, parent);
    object.position.set(x, y, z);
    return object;
  }

  function cylinder(rt, rb, h, x, y, z, material, sides = 16) {
    const object = mesh(new THREE.CylinderGeometry(rt, rb, h, sides), material);
    object.position.set(x, y, z);
    return object;
  }

  const up = new THREE.Vector3(0, 1, 0);
  const xAxis = new THREE.Vector3(1, 0, 0);

  function rod(from, to, radius, material) {
    const d = new THREE.Vector3().subVectors(to, from);
    const object = mesh(
      new THREE.CylinderGeometry(radius, radius, d.length(), 10),
      material,
    );
    object.position.copy(from).addScaledVector(d, 0.5);
    object.quaternion.setFromUnitVectors(up, d.normalize());
    return object;
  }

  // Gerade Scharnierseite bei −Z, geschwungene Flanke bei +Z.
  // Die Pfadkoordinate −z wird beim Drehen der Geometrie wieder zu +Z.
  function outline(path = new THREE.Shape(), scale = 1) {
    const p = (x, z) => [x * scale, -z * scale];
    path.moveTo(...p(-1.09, -0.765));
    path.lineTo(...p(0.48, -0.765));
    path.bezierCurveTo(...p(1.00, -0.765), ...p(1.31, -0.64), ...p(1.34, -0.38));
    path.bezierCurveTo(...p(1.39, -0.14), ...p(1.20, 0.085), ...p(0.94, 0.13));
    path.bezierCurveTo(...p(0.74, 0.17), ...p(0.59, 0.11), ...p(0.40, 0.22));
    path.bezierCurveTo(...p(0.17, 0.35), ...p(0.12, 0.64), ...p(-0.19, 0.72));
    path.bezierCurveTo(...p(-0.30, 0.755), ...p(-0.47, 0.76), ...p(-0.61, 0.76));
    path.lineTo(...p(-1.09, 0.76));
    path.closePath();
    return path;
  }

  function ring(outer, inner) {
    const shape = outline(new THREE.Shape(), outer);
    shape.holes.push(outline(new THREE.Path(), inner));
    return shape;
  }

  function slab(shape, y, thickness, material, parent = group, z = 0) {
    const geometry = new THREE.ExtrudeGeometry(shape, {
      depth: thickness,
      bevelEnabled: false,
      curveSegments: 22,
    });
    const object = mesh(geometry, material, parent);
    object.rotation.x = -Math.PI / 2;
    object.position.set(0, y, z);
    return object;
  }

  function texture(pixel) {
    const size = 128;
    const data = new Uint8Array(size * size * 4);
    for (let j = 0; j < size; j++) {
      for (let i = 0; i < size; i++) {
        const k = 4 * (j * size + i);
        const [r, g, b] = pixel((i + 0.5) / size, (j + 0.5) / size);
        data[k] = r;
        data[k + 1] = g;
        data[k + 2] = b;
        data[k + 3] = 255;
      }
    }
    const map = new THREE.DataTexture(data, size, size, THREE.RGBAFormat);
    map.colorSpace = THREE.SRGBColorSpace;
    map.magFilter = THREE.LinearFilter;
    map.minFilter = THREE.LinearMipmapLinearFilter;
    map.generateMipmaps = true;
    map.needsUpdate = true;
    return map;
  }

  // Lackkorpus, Pflaumenfilz und umlaufende Messinglinien.
  slab(outline(), 0.615, 0.080, lacquer);
  slab(ring(1, 0.925), 0.695, 0.096, lacquer);
  slab(ring(0.926, 0.909), 0.700, 0.072, plum);
  slab(ring(1.002, 0.997), 0.666, 0.005, brass);
  slab(ring(1.002, 0.997), 0.778, 0.006, brass);

  const woodMap = texture((u, v) => {
    const grain = 5 * Math.sin(190 * v + 1.8 * Math.sin(8 * u + 11 * v))
      + 3 * Math.sin(410 * v + 5 * u);
    return [158 + grain, 107 + grain, 66 + grain];
  });
  const boardMaterial = new THREE.MeshStandardMaterial({
    map: woodMap,
    roughness: 0.66,
  });
  const boardGeometry = new THREE.ShapeGeometry(outline(new THREE.Shape(), 0.919), 22);
  const points = boardGeometry.attributes.position;
  const uv = boardGeometry.attributes.uv;
  for (let i = 0; i < points.count; i++) {
    uv.setXY(i, (points.getX(i) + 1.35) / 2.7, (points.getY(i) + 0.78) / 1.56);
  }
  const board = mesh(boardGeometry, boardMaterial);
  board.rotation.x = -Math.PI / 2;
  board.position.y = 0.698;

  const strings = [];
  for (let i = 0; i < 44; i++) {
    const t = i / 43;
    strings.push(
      -0.92, 0.722, -0.625 + 1.23 * t,
       1.13 - 1.43 * Math.pow(t, 0.85), 0.722, -0.58 + 1.04 * t,
    );
  }
  const stringGeometry = new THREE.BufferGeometry();
  stringGeometry.setAttribute('position', new THREE.Float32BufferAttribute(strings, 3));
  const stringBed = new THREE.LineSegments(
    stringGeometry,
    new THREE.LineBasicMaterial({ color: 0xba985d }),
  );
  stringBed.name = 'Saitenbett';
  group.add(stringBed);
  box(0.036, 0.017, 1.26, -0.91, 0.712, 0, brass);

  // Deckel und Stütze: Der Drehpunkt liegt auf der geraden Korpusseite.
  const lid = new THREE.Group();
  lid.name = 'Fluegeldeckel';
  lid.position.set(0, 0.801, -0.752);
  lid.rotation.x = isB ? -0.125 : -0.25;
  group.add(lid);
  slab(outline(), 0, 0.034, lacquer, lid, 0.752);
  slab(ring(1.002, 0.997), 0.012, 0.005, brass, lid, 0.752);
  slab(outline(new THREE.Shape(), 0.961), -0.005, 0.005, charcoal, lid, 0.752);

  for (const x of [-0.72, -0.07, 0.52]) {
    cylinder(0.011, 0.011, 0.11, x, 0.796, -0.752, brass).rotation.z = Math.PI / 2;
  }
  const propTop = new THREE.Vector3(-0.47, -0.005, 0.652 + 0.752)
    .applyAxisAngle(xAxis, lid.rotation.x)
    .add(lid.position);
  rod(new THREE.Vector3(-0.54, 0.722, 0.643), propTop, 0.012, brass);

  // Spieltisch: 52 weiße und 36 schwarze Tasten von A0 bis C8.
  box(0.26, 0.085, 1.43, -1.22, 0.667, 0, lacquer);
  box(0.010, 0.005, 1.35, -1.348, 0.659, 0, brass);
  box(0.23, 0.007, 1.21, -1.219, 0.713, 0, plum);
  for (const z of [-0.657, 0.657]) {
    box(0.235, 0.042, 0.094, -1.219, 0.730, z, lacquer);
    box(0.198, 0.003, 0.004, -1.219, 0.752, z, brass);
  }

  const pitch = 0.0232;
  const firstZ = -51 * pitch / 2;
  const hasBlackAfter = [true, false, true, true, false, true, true];
  const whiteKeys = new THREE.InstancedMesh(
    new THREE.BoxGeometry(0.224, 0.023, pitch - 0.0013), ivory, 52,
  );
  const blackKeys = new THREE.InstancedMesh(
    new THREE.BoxGeometry(0.126, 0.021, 0.0132), ebony, 36,
  );
  whiteKeys.name = 'Weisse_Tasten';
  blackKeys.name = 'Schwarze_Tasten';
  const matrix = new THREE.Matrix4();
  for (let i = 0, j = 0; i < 52; i++) {
    const z = firstZ + i * pitch;
    whiteKeys.setMatrixAt(i, matrix.makeTranslation(-1.221, 0.729, z));
    if (i < 51 && hasBlackAfter[i % 7]) {
      blackKeys.setMatrixAt(j++, matrix.makeTranslation(-1.164, 0.747, z + pitch / 2));
    }
  }
  for (const keys of [whiteKeys, blackKeys]) {
    keys.instanceMatrix.needsUpdate = true;
    keys.castShadow = true;
    keys.receiveShadow = true;
    group.add(keys);
  }

  // Art-déco-Stufenzier am Frontapron.
  for (let i = -2; i <= 2; i++) {
    box(0.005, 0.019 - 0.005 * Math.abs(i), 0.009,
      -1.351, 0.636, 0.018 * i, brass);
  }

  // Drei konische Beine mit Messingschuhen und Laufrollen; Radunterkante y = 0.
  for (const [x, z] of [[-0.91, -0.62], [-0.91, 0.62], [1.04, -0.34]]) {
    cylinder(0.095, 0.078, 0.034, x, 0.606, z, lacquer, 4).rotation.y = Math.PI / 4;
    cylinder(0.077, 0.038, 0.448, x, 0.373, z, lacquer, 4).rotation.y = Math.PI / 4;
    cylinder(0.042, 0.038, 0.017, x, 0.153, z, brass, 4).rotation.y = Math.PI / 4;
    cylinder(0.037, 0.031, 0.079, x, 0.110, z, brass);
    cylinder(0.037, 0.037, 0.034, x, 0.037, z, charcoal).rotation.x = Math.PI / 2;
    for (const side of [-1, 1]) {
      box(0.036, 0.046, 0.008, x, 0.062, z + side * 0.021, brass);
      cylinder(0.024, 0.024, 0.005, x, 0.037, z + side * 0.025, brass)
        .rotation.x = Math.PI / 2;
    }
  }

  // Pedallyra unter der Tastatur.
  box(0.039, 0.036, 0.28, -0.99, 0.239, 0, lacquer);
  for (const z of [-0.105, 0.105]) {
    rod(new THREE.Vector3(-0.99, 0.25, z), new THREE.Vector3(-0.94, 0.616, z * 0.72),
      0.012, brass);
  }
  for (const z of [-0.065, 0, 0.065]) {
    box(0.13, 0.015, 0.035, -1.046, 0.222, z, brass).rotation.z = 0.08;
  }

  if (isB) {
    const rest = new THREE.Group();
    rest.name = 'Notenpult_Mint_Apricot';
    rest.position.set(-1.131, 0.763, 0);
    rest.rotation.z = -0.14;
    group.add(rest);
    box(0.016, 0.200, 0.58, 0, 0.098, 0, lacquer, rest);
    box(0.03, 0.009, 0.60, -0.010, 0.002, 0, brass, rest);

    const noteMap = texture((u, v) => {
      if (Math.abs(u - 0.5) < 0.010) return [45, 34, 44];
      const left = u < 0.5;
      const x = (u * 2) % 1;
      const dx = x - 0.5;
      const dy = v - 0.805;
      if (v > 0.66) {
        if (left && dx * dx + 4 * dy * dy < 0.019) return [140, 221, 193];
        if (!left && Math.abs(dx) + 2 * Math.abs(dy) < 0.169) return [246, 173, 123];
      }
      for (const base of [0.19, 0.43]) {
        if (x > 0.12 && x < 0.88) {
          for (let line = 0; line < 5; line++) {
            if (Math.abs(v - base - line * 0.028) < 0.0045) return [94, 75, 82];
          }
          for (let n = 0; n < 4; n++) {
            const nx = 0.24 + n * 0.15;
            const ny = base + (1 + ((n + (left ? 0 : 2)) % 4)) * 0.028;
            if (((x - nx) / 0.027) ** 2 + ((v - ny) / 0.012) ** 2 < 1
              || (Math.abs(x - nx - 0.021) < 0.008 && v > ny && v < ny + 0.048)) {
              return [54, 42, 54];
            }
          }
        }
      }
      return [242, 232, 215];
    });

    const sheets = mesh(
      new THREE.PlaneGeometry(0.49, 0.167),
      new THREE.MeshStandardMaterial({ map: noteMap, roughness: 0.83 }),
      rest,
    );
    sheets.rotation.y = -Math.PI / 2;
    sheets.position.set(-0.009, 0.099, 0);
    sheets.castShadow = false;
  }

  return group;
}
window.NACHTPROBE_ASSETS.konzertfluegel = createKonzertfluegel;
})();

// ---- transportkiste.js (createTransportkiste) ----
(function () {
'use strict';
const THREE = window.THREE;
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

function createTransportkiste(variant = 'a') {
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
window.NACHTPROBE_ASSETS.transportkiste = createTransportkiste;
})();

// ---- galeriesegment.js (createGaleriesegment) ----
(function () {
'use strict';
const THREE = window.THREE;
const LENGTH = 4;
const DEPTH = 3;
const THICKNESS = 0.25;
const DECK_BOTTOM = -0.18;
const EDGE_WIDTH = 0.05;
const DECK_DEPTH = DEPTH - 2 * EDGE_WIDTH;

function createFloorTexture(accent) {
  const width = 1024;
  const height = 768;
  const canvas = typeof document !== 'undefined'
    ? document.createElement('canvas')
    : new OffscreenCanvas(width, height);

  canvas.width = width;
  canvas.height = height;

  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  const base = ctx.createLinearGradient(0, 0, 0, height);
  base.addColorStop(0, '#27262e');
  base.addColorStop(0.23, '#392a38');
  base.addColorStop(0.50, '#302831');
  base.addColorStop(0.77, '#392a38');
  base.addColorStop(1, '#27262e');
  ctx.fillStyle = base;
  ctx.fillRect(0, 0, width, height);

  // Dezente, reproduzierbare Körnung ohne Bilddatei.
  const pixels = ctx.getImageData(0, 0, width, height);
  let seed = 0x8a5e13d7;
  for (let i = 0; i < pixels.data.length; i += 4) {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    const grain = (seed >>> 29) - 4;
    pixels.data[i] += grain;
    pixels.data[i + 1] += grain;
    pixels.data[i + 2] += grain;
  }
  ctx.putImageData(pixels, 0, 0);

  // Ab hier entsprechen die Zeichenkoordinaten lokalen X/Z-Metern.
  ctx.setTransform(width / LENGTH, 0, 0, height / DECK_DEPTH, width / 2, height / 2);
  ctx.lineJoin = 'miter';
  ctx.lineCap = 'butt';

  function stroke(points, color, lineWidth) {
    ctx.beginPath();
    ctx.moveTo(points[0][0], points[0][1]);
    for (const [x, z] of points.slice(1)) ctx.lineTo(x, z);
    ctx.strokeStyle = color;
    ctx.lineWidth = lineWidth;
    ctx.stroke();
  }

  for (const side of [-1, 1]) {
    for (const z of [1.16, 1.35]) {
      stroke([[-2, side * z], [2, side * z]], '#50404d', 0.009);
    }

    // Acht identische Wiederholungen; das Muster setzt sich an X = ±2 fort.
    for (let i = 0; i < 8; i++) {
      const x = -1.75 + i * 0.5;
      stroke([
        [x - 0.25, side * 1.27],
        [x - 0.09, side * 1.27],
        [x, side * 1.21],
        [x + 0.09, side * 1.27],
        [x + 0.25, side * 1.27],
      ], '#60505b', 0.009);
    }
  }

  if (accent) {
    ctx.fillStyle = '#272831';
    ctx.fillRect(-2, -0.24, 4, 0.48);
    stroke([[-2, 0], [2, 0]], '#a3c9b7', 0.016);

    for (let i = 0; i < 8; i++) {
      const x = -1.75 + i * 0.5;
      for (const side of [-1, 1]) {
        stroke([
          [x - 0.13, side * 0.15],
          [x, side * 0.055],
          [x + 0.13, side * 0.15],
        ], '#a3c9b7', 0.016);
        stroke([
          [x - 0.10, side * 0.21],
          [x, side * 0.14],
          [x + 0.10, side * 0.21],
        ], '#dfaa8d', 0.016);
      }
    }
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.name = `Galerie_Belag_${accent ? 'b' : 'a'}`;
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.wrapS = THREE.RepeatWrapping;
  return texture;
}

function createGaleriesegment(variant = 'a') {
  const accent = variant === 'b';
  const root = new THREE.Group();
  root.name = `Galeriesegment_${accent ? 'b' : 'a'}`;

  const floor = new THREE.MeshStandardMaterial({
    map: createFloorTexture(accent),
    roughness: 0.72,
  });
  const charcoal = new THREE.MeshStandardMaterial({
    color: '#2e2a32', roughness: 0.78,
  });
  const underside = new THREE.MeshStandardMaterial({
    color: '#3c2b3a', roughness: 0.76,
  });
  const beam = new THREE.MeshStandardMaterial({
    color: '#222129', roughness: 0.65,
  });
  const brass = new THREE.MeshStandardMaterial({
    color: '#b59155', metalness: 0.62, roughness: 0.38,
  });
  const bronze = new THREE.MeshStandardMaterial({
    color: '#795c3d', metalness: 0.48, roughness: 0.52,
  });
  const enamel = new THREE.MeshStandardMaterial({
    color: '#4a3447', roughness: 0.5,
  });

  const unitBox = new THREE.BoxGeometry(1, 1, 1);

  function addMesh(parent, name, geometry, material) {
    const mesh = new THREE.Mesh(geometry, material);
    mesh.name = name;
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    parent.add(mesh);
    return mesh;
  }

  function box(parent, name, x, z, width, depth, top, bottom, material) {
    const mesh = addMesh(parent, name, unitBox, material);
    mesh.position.set(x, (top + bottom) / 2, z);
    mesh.scale.set(width, top - bottom, depth);
    return mesh;
  }

  // BoxGeometry-Materialreihenfolge: +X, -X, +Y, -Y, +Z, -Z.
  box(root, 'Bodenplatte', 0, 0, LENGTH, DECK_DEPTH, 0, DECK_BOTTOM,
    [charcoal, charcoal, floor, underside, charcoal, charcoal]);

  for (const side of [-1, 1]) {
    const z = side * (DEPTH / 2 - EDGE_WIDTH / 2);
    const suffix = side < 0 ? 'Z_minus' : 'Z_plus';
    box(root, `Messingkante_${suffix}`, 0, z,
      LENGTH, EDGE_WIDTH, 0, -0.026, brass);
    box(root, `Laengsblende_${suffix}`, 0, z,
      LENGTH, EDGE_WIDTH, -0.026, -0.223, charcoal);
    box(root, `Messingfalz_${suffix}`, 0, z,
      LENGTH, EDGE_WIDTH, -0.223, -THICKNESS, bronze);
  }

  // Die Endprofile enden bündig an X = ±2, auch an ihrer schmalen Messingsohle.
  for (const x of [-2, -1, 0, 1, 2]) {
    const atEnd = Math.abs(x) === LENGTH / 2;
    const webWidth = atEnd ? 0.065 : 0.13;
    const capWidth = atEnd ? 0.039 : 0.078;
    const webX = atEnd ? x - Math.sign(x) * webWidth / 2 : x;
    const capX = atEnd ? x - Math.sign(x) * capWidth / 2 : x;

    box(root, `Quertraeger_${x}`, webX, 0,
      webWidth, DECK_DEPTH, DECK_BOTTOM, -0.232, beam);
    box(root, `Traegersohle_${x}`, capX, 0,
      capWidth, DECK_DEPTH, -0.232, -THICKNESS, bronze);
  }

  const relief = new THREE.Group();
  const steppedOutline = [
    [-0.13, -1.15], [0.13, -1.15], [0.13, -1.00], [0.25, -1.00],
    [0.25, -0.79], [0.34, -0.79], [0.34, 0.79], [0.25, 0.79],
    [0.25, 1.00], [0.13, 1.00], [0.13, 1.15], [-0.13, 1.15],
    [-0.13, 1.00], [-0.25, 1.00], [-0.25, 0.79], [-0.34, 0.79],
    [-0.34, -0.79], [-0.25, -0.79], [-0.25, -1.00], [-0.13, -1.00],
  ];

  function plaque(name, outline, sx, sz, top, bottom, material) {
    const shape = new THREE.Shape();
    shape.moveTo(outline[0][0] * sx, outline[0][1] * sz);
    for (const [x, z] of outline.slice(1)) shape.lineTo(x * sx, z * sz);
    shape.closePath();

    const geometry = new THREE.ExtrudeGeometry(shape, {
      depth: top - bottom,
      bevelEnabled: false,
      steps: 1,
    });
    const mesh = addMesh(relief, name, geometry, material);
    // Die Kontur liegt in X/Z; die Extrusion zeigt nach unten in den Saal.
    mesh.rotation.x = Math.PI / 2;
    mesh.position.y = top;
  }

  plaque('Stufenrahmen', steppedOutline, 1, 1, -0.179, -0.202, bronze);
  plaque('Aubergine_Innenfeld', steppedOutline, 0.89, 0.965, -0.201, -0.219, enamel);

  const diamond = [[0, -0.25], [0.13, 0], [0, 0.25], [-0.13, 0]];
  plaque('Messingraute', diamond, 1, 1, -0.218, -0.239, brass);
  plaque('Rautenkern', diamond, 0.62, 0.68, -0.238, -0.246, charcoal);

  function rib(name, x1, z1, x2, z2, width, material) {
    const dx = x2 - x1;
    const dz = z2 - z1;
    const mesh = box(relief, name, (x1 + x2) / 2, (z1 + z2) / 2,
      Math.hypot(dx, dz), width, -0.218, -0.235, material);
    mesh.rotation.y = -Math.atan2(dz, dx);
  }

  for (const side of [-1, 1]) {
    rib('Faecher_Mittelrippe', 0, side * 0.30, 0, side * 1.01, 0.026, brass);
    for (const wing of [-1, 1]) {
      rib('Faecher_Innenrippe', wing * 0.038, side * 0.33,
        wing * 0.16, side * 0.86, 0.022, brass);
      rib('Faecher_Aussenrippe', wing * 0.069, side * 0.32,
        wing * 0.24, side * 0.69, 0.023, bronze);
    }
  }

  for (const x of [-1.5, -0.5, 0.5, 1.5]) {
    const panel = relief.clone(true);
    panel.name = `Art_Deco_Relief_${x}`;
    panel.position.x = x;
    root.add(panel);
  }

  return root;
}
window.NACHTPROBE_ASSETS.galeriesegment = createGaleriesegment;
})();

// ---- bruestung.js (createBruestung) ----
(function () {
'use strict';
const THREE = window.THREE;
const WIDTH = 4;
const HEIGHT = 1.10;
const DEPTH = 0.18;

let sharedMaterials;

function makeFinishTexture(brushed) {
  const size = 64;
  const pixels = new Uint8Array(size * size * 4);
  let seed = brushed ? 571 : 1105;

  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
      const grain = (seed >>> 24) / 255 - 0.5;
      const u = (x / size) * Math.PI * 2;
      const v = (y / size) * Math.PI * 2;
      const pattern = brushed
        ? 5 * Math.sin(17 * v + 0.25 * Math.sin(2 * u))
        : 4 * Math.sin(16 * u) * Math.cos(16 * v)
          + 2 * Math.sin(3 * u + 2 * v);

      const value = Math.round(238 + pattern + 8 * grain);
      const i = (y * size + x) * 4;
      pixels[i] = pixels[i + 1] = pixels[i + 2] = value;
      pixels[i + 3] = 255;
    }
  }

  const texture = new THREE.DataTexture(pixels, size, size, THREE.RGBAFormat);
  texture.name = brushed ? 'Messing · Bürstung' : 'Pflaumensamt · Gewebe';
  texture.colorSpace = THREE.NoColorSpace;
  texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
  texture.magFilter = THREE.LinearFilter;
  texture.minFilter = THREE.LinearMipmapLinearFilter;
  texture.generateMipmaps = true;
  texture.needsUpdate = true;
  return texture;
}

function getMaterials() {
  if (sharedMaterials) return sharedMaterials;

  const metal = makeFinishTexture(true);
  const cloth = makeFinishTexture(false);

  const finish = (color, roughness, metalness = 0, map = null) =>
    new THREE.MeshStandardMaterial({ color, roughness, metalness, map });

  sharedMaterials = {
    anthracite: finish(0x28252d, 0.67, 0.12),
    aubergine: finish(0x382238, 0.80),
    plum: finish(0x58324f, 0.92, 0, cloth),
    brass: finish(0xc5a26b, 0.37, 0.76, metal),
    darkBrass: finish(0x8a6b49, 0.49, 0.60, metal),
    mint: finish(0xa6dbc5, 0.54),
    apricot: finish(0xf1ad83, 0.54),
  };

  return sharedMaterials;
}

function addMesh(parent, name, geometry, material, x = 0, y = 0, z = 0) {
  const mesh = new THREE.Mesh(geometry, material);
  mesh.name = name;
  mesh.position.set(x, y, z);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  parent.add(mesh);
  return mesh;
}

function box(parent, name, material, w, h, d, x, y, z) {
  return addMesh(parent, name, new THREE.BoxGeometry(w, h, d), material, x, y, z);
}

function handrail(parent, material) {
  const halfDepth = DEPTH / 2;
  const profile = new THREE.Shape();

  // Profilkoordinaten: Tiefe und Höhe. Extrusion anschließend auf X drehen.
  profile.moveTo(-0.070, 1.010);
  profile.lineTo( 0.070, 1.010);
  profile.lineTo( halfDepth, 1.030);
  profile.lineTo( halfDepth, 1.078);
  profile.lineTo( 0.068, HEIGHT);
  profile.lineTo(-0.068, HEIGHT);
  profile.lineTo(-halfDepth, 1.078);
  profile.lineTo(-halfDepth, 1.030);
  profile.closePath();

  const geometry = new THREE.ExtrudeGeometry(profile, {
    depth: WIDTH,
    bevelEnabled: false,
  });
  geometry.translate(0, 0, -WIDTH / 2);
  geometry.rotateY(Math.PI / 2);

  addMesh(parent, 'Messinghandlauf', geometry, material);
}

function disc(parent, name, material, radius, depth, x, y, z) {
  const geometry = new THREE.CylinderGeometry(radius, radius, depth, 24);
  geometry.rotateX(Math.PI / 2);
  return addMesh(parent, name, geometry, material, x, y, z);
}

function diamond(parent, name, material, size, depth, x, y, z) {
  const mesh = box(parent, name, material, size, size, depth, x, y, z);
  mesh.rotation.z = Math.PI / 4;
  return mesh;
}

function createBruestung(variant = 'a') {
  if (variant !== 'a' && variant !== 'b') {
    throw new RangeError("createBruestung: Variante muss 'a' oder 'b' sein.");
  }

  const b = variant === 'b';
  const m = getMaterials();
  const group = new THREE.Group();
  group.name = `Bruestung_Nachtprobe_${variant}`;

  box(group, 'Sockel', m.anthracite, WIDTH, 0.125, 0.160, 0, 0.0625, 0);
  box(group, 'Sockelkante', m.darkBrass, WIDTH, 0.014, 0.166, 0, 0.119, 0);
  box(group, 'Geschlossene Füllung', m.aubergine, WIDTH, 0.886, 0.094, 0, 0.555, 0);
  box(group, 'Obergurt', m.anthracite, WIDTH, 0.066, 0.146, 0, 0.978, 0);

  // Halbe Endpfosten bleiben innerhalb der Modulgrenzen bei X = ±2.
  for (let i = 0; i <= 4; i++) {
    const end = i === 0 || i === 4;
    const center = i === 2 && b;
    const width = end ? 0.038 : center ? 0.150 : 0.076;
    const x = i - 2 + (i === 0 ? width / 2 : i === 4 ? -width / 2 : 0);
    box(group, `Pfosten ${i + 1}`, m.anthracite, width, 0.880, 0.146, x, 0.563, 0);
  }

  for (const side of [-1, 1]) {
    const face = new THREE.Group();
    face.name = side === 1 ? 'Sichtseite +Z' : 'Sichtseite -Z';
    group.add(face);

    for (let i = 0; i < 4; i++) {
      const x = i - 1.5;
      const bay = new THREE.Group();
      bay.name = `Dekorfeld ${i + 1}`;
      bay.position.x = x;
      face.add(bay);

      box(bay, 'Pflaumensamt', m.plum, 0.880, 0.738, 0.012, 0, 0.540, side * 0.052);
      for (const y of [0.194, 0.888]) {
        box(bay, 'Messingrahmen', m.darkBrass, 0.810, 0.010, 0.010, 0, y, side * 0.062);
      }

      // Sieben Stäbe; die Höhen steigen zur Mitte in drei Stufen an.
      for (let j = -3; j <= 3; j++) {
        const h = [0.523, 0.445, 0.358, 0.265][Math.abs(j)];
        const material = Math.abs(j) % 2 === 0 ? m.brass : m.darkBrass;
        box(bay, `Déco-Stab ${j + 4}`, material,
          j === 0 ? 0.024 : 0.017, h, 0.014, j * 0.081, 0.225 + h / 2, side * 0.064);
      }

      if (!b && i === 1) {
        disc(bay, 'Mint-Kreis', m.mint, 0.027, 0.010, 0, 0.820, side * 0.064);
      }
      if (!b && i === 2) {
        diamond(bay, 'Apricot-Raute', m.apricot, 0.041, 0.010, 0, 0.820, side * 0.064);
      }
    }

    if (b) {
      box(face, 'Durchlaufende Messinglinie', m.brass,
        WIDTH, 0.008, 0.010, 0, 0.152, side * 0.076);
      box(face, 'Mittlere Messingader', m.darkBrass,
        0.014, 0.590, 0.008, 0, 0.540, side * 0.076);
      diamond(face, 'Rautenfassung', m.brass, 0.078, 0.008, 0, 0.582, side * 0.080);
      diamond(face, 'Apricot-Raute', m.apricot, 0.057, 0.006, 0, 0.582, side * 0.086);
      disc(face, 'Mint-Kreis', m.mint, 0.025, 0.009, 0, 0.758, side * 0.082);
    }
  }

  handrail(group, m.brass);
  return group;
}
window.NACHTPROBE_ASSETS.bruestung = createBruestung;
})();

// ---- galerierampe.js (createGalerierampe) ----
(function () {
'use strict';
const THREE = window.THREE;
function createGalerierampe(variant = 'a') {
  const mode = variant === 'b' ? 'b' : 'a';
  const L = 8;
  const H = 2;
  const D = 3;
  const halfD = D / 2;
  const grade = H / L;
  const angle = Math.atan(grade);
  const slopeScale = Math.hypot(1, grade);
  const yAt = x => x * grade;

  const group = new THREE.Group();
  group.name = `Galerierampe_${mode}`;
  group.userData.variant = mode;

  const standard = (color, roughness, metalness = 0) =>
    new THREE.MeshStandardMaterial({ color, roughness, metalness });

  const anthrazit = standard(0x29262d, 0.82);
  const pflaume = standard(0x482c44, 0.88);
  const messing = standard(0xb69053, 0.38, 0.68);
  const altesMessing = standard(0x80643e, 0.54, 0.54);

  // Kachelbares Griffmuster: versetzte Noppen, feine Körnung, matte Oberfläche.
  function makeTreadTexture() {
    const size = 128;
    const data = new Uint8Array(size * size * 4);
    let seed = 0x36a2197d;

    for (let j = 0; j < size; j++) {
      const v = ((j + 0.5) / size) * 8;
      const row = Math.floor(v);
      const dy = v - row - 0.5;

      for (let i = 0; i < size; i++) {
        const u = ((i + 0.5) / size) * 8 + (row % 2) * 0.5;
        const dx = u - Math.floor(u) - 0.5;
        const radius = Math.hypot(dx / 0.25, dy / 0.27);
        const stud = Math.max(0, 1 - radius) * (22 - 20 * (dx + dy));

        seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
        const grain = ((seed >>> 24) / 255 - 0.5) * 14;
        const k = 4 * (j * size + i);
        data[k] = Math.round(52 + grain + stud);
        data[k + 1] = Math.round(39 + grain + stud);
        data[k + 2] = Math.round(49 + grain + stud);
        data[k + 3] = 255;
      }
    }

    const texture = new THREE.DataTexture(data, size, size, THREE.RGBAFormat);
    texture.name = 'Galerierampe_Griffstruktur';
    texture.colorSpace = THREE.SRGBColorSpace;
    texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
    texture.repeat.set(16, 6);
    texture.magFilter = THREE.LinearFilter;
    texture.minFilter = THREE.LinearMipmapLinearFilter;
    texture.generateMipmaps = true;
    texture.needsUpdate = true;
    return texture;
  }

  const tread = new THREE.MeshStandardMaterial({
    map: makeTreadTexture(),
    roughness: 0.96,
    metalness: 0,
  });

  // Jede Fläche erhält eigene Vertices für harte Kanten am Rampenkörper.
  function faceGeometry(faces) {
    const positions = [];
    const uvs = [];
    const indices = [];
    const corners = [[0, 0], [0, 1], [1, 1], [1, 0]];

    for (const face of faces) {
      const base = positions.length / 3;
      face.forEach((point, i) => {
        positions.push(...point);
        uvs.push(...corners[i]);
      });
      indices.push(base, base + 1, base + 2);
      if (face.length === 4) indices.push(base, base + 2, base + 3);
    }

    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
    geometry.setIndex(indices);
    geometry.computeVertexNormals();
    return geometry;
  }

  function add(parent, name, geometry, material, castShadow = false) {
    const mesh = new THREE.Mesh(geometry, material);
    mesh.name = name;
    mesh.castShadow = castShadow;
    mesh.receiveShadow = true;
    parent.add(mesh);
    return mesh;
  }

  const lowN = [0, 0, -halfD];
  const lowP = [0, 0, halfD];
  const highN = [L, H, -halfD];
  const highP = [L, H, halfD];
  const baseN = [L, 0, -halfD];
  const baseP = [L, 0, halfD];

  const walkingSurface = add(
    group, 'Laufsohle',
    faceGeometry([[lowN, lowP, highP, highN]]),
    tread,
  );
  walkingSurface.userData.walkable = true;

  add(group, 'Rampenkörper', faceGeometry([
    [lowN, baseN, baseP, lowP],
    [baseN, highN, highP, baseP],
    [lowN, highN, baseN],
    [lowP, baseP, highP],
  ]), anthrazit, true);

  // Flache Einlagen folgen der Neigung. x und dx bleiben Grundrissmaße.
  const deck = new THREE.Group();
  deck.name = 'Einlagen_Laufsohle';
  deck.rotation.z = angle;
  group.add(deck);

  const flatPlane = new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2);
  function inlay(name, x, dx, z, dz, material, lift = 0.0025) {
    const mesh = add(deck, name, flatPlane, material);
    mesh.position.set(x * slopeScale, lift, z);
    mesh.scale.set(dx * slopeScale, 1, dz);
    return mesh;
  }

  const unitBox = new THREE.BoxGeometry(1, 1, 1);
  function box(parent, name, x, y, z, dx, dy, dz, material) {
    const mesh = add(parent, name, unitBox, material, true);
    mesh.position.set(x, y, z);
    mesh.scale.set(dx, dy, dz);
    return mesh;
  }

  function slopedBox(parent, name, x0, x1, height, z, dy, dz, material) {
    const x = (x0 + x1) / 2;
    const mesh = box(
      parent, name, x, yAt(x) + height, z,
      (x1 - x0) * slopeScale, dy, dz, material,
    );
    mesh.rotation.z = angle;
    return mesh;
  }

  function sideBand(name, side, x0, x1, drop, width, material) {
    const z = side * (halfD + 0.001);
    const y0 = yAt(x0) - drop;
    const y1 = yAt(x1) - drop;
    const points = [
      [x0, y0 - width, z], [x1, y1 - width, z],
      [x1, y1, z], [x0, y0, z],
    ];
    if (side < 0) points.reverse();
    add(group, name, faceGeometry([points]), material);
  }

  for (const side of [-1, 1]) {
    const label = side < 0 ? 'Zminus' : 'Zplus';
    inlay(`Messingkante_${label}`, 4, 7.94, side * 1.475, 0.028, messing);

    // Gestaffelte Enden bilden das Art-déco-Motiv an den Außenseiten.
    sideBand(`Zierstreifen_oben_${label}`, side, 0.50, 7.94, 0.057, 0.028, messing);
    sideBand(`Zierstreifen_mitte_${label}`, side, 1.03, 7.73, 0.156, 0.046, pflaume);
    sideBand(`Zierstreifen_unten_${label}`, side, 1.58, 7.52, 0.254, 0.020, altesMessing);

    const rail = new THREE.Group();
    rail.name = `Seitengeländer_${label}`;
    group.add(rail);
    const z = side * 1.432;

    // Geschlossene untere Brüstung, offenes Feld bis zum oberen Handlauf.
    slopedBox(rail, 'Brüstungsfüllung', 0.16, 7.84, 0.30, z, 0.40, 0.058, pflaume);
    slopedBox(rail, 'Brüstungssockel', 0.14, 7.86, 0.083, z, 0.060, 0.078, anthrazit);
    slopedBox(rail, 'Brüstungsabschluss', 0.14, 7.86, 0.51, z, 0.045, 0.084, messing);
    slopedBox(rail, 'Brüstungsfries', 0.30, 7.70, 0.40, z, 0.020, 0.065, altesMessing);
    slopedBox(rail, 'Handlaufkern', 0.095, 7.905, 1.015, z, 0.061, 0.112, anthrazit);
    slopedBox(rail, 'Handlauf_Messing', 0.095, 7.905, 1.051, z, 0.026, 0.108, messing);

    [0.16, 1.70, 3.23, 4.77, 6.30, 7.84].forEach((x, i) => {
      const y = yAt(x);
      box(rail, `Pfosten_${i + 1}`, x, y + 0.514, z, 0.068, 1.028, 0.078, anthrazit);
      box(rail, `Pfostenband_${i + 1}`, x, y + 0.875, z, 0.075, 0.033, 0.084, messing);
    });
  }

  if (mode === 'b') {
    const mint = standard(0x92dec1, 0.65);
    const apricot = standard(0xf3ad83, 0.65);
    const emblems = [1.90, 4.00, 6.10];

    for (let i = 0; i < 21; i++) {
      const x = 0.40 + i * 0.36;
      if (emblems.some(center => Math.abs(center - x) < 0.27)) continue;
      inlay(`Mittellinie_${i + 1}`, x, 0.19, 0, 0.026, mint);
    }

    const ringGeometry = new THREE.RingGeometry(0.108, 0.145, 40)
      .rotateX(-Math.PI / 2);

    emblems.forEach((x, i) => {
      const ring = add(deck, `Mint_Kreis_${i + 1}`, ringGeometry, mint);
      ring.position.set(x * slopeScale, 0.003, 0);

      const diamond = inlay(
        `Apricot_Raute_${i + 1}`, x, 0.113 / slopeScale, 0, 0.113, apricot, 0.003,
      );
      diamond.rotation.y = Math.PI / 4;
    });
  }

  return group;
}
window.NACHTPROBE_ASSETS.galerierampe = createGalerierampe;
})();

// ---- wandnische.js (createWandnische) ----
(function () {
'use strict';
const THREE = window.THREE;
function createWandnische(variant = 'a') {
  const id = variant === 'b' ? 'b' : 'a';
  const group = new THREE.Group();
  group.name = `Wandnische_${id}`;

  // Maße in Metern. Außenkanten: x ±0,60; y 0–3,50; z ±1,80.
  const width = 1.20;
  const height = 3.50;
  const depth = 3.60;
  const front = depth / 2;
  const back = -front;
  const recess = front - 0.42;
  const opening = 0.86;
  const sillY = 0.27;
  const lintelY = 3.12;

  function grainTexture(seed, brushed = false) {
    const size = 64;
    const pixels = new Uint8Array(size * size * 4);
    let state = seed >>> 0;
    const random = () => {
      state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
      return state / 4294967296;
    };

    for (let y = 0; y < size; y++) {
      const streak = (random() - 0.5) * 44;
      for (let x = 0; x < size; x++) {
        const i = (y * size + x) * 4;
        const value = brushed
          ? 209 + streak + (random() - 0.5) * 15
          : 230 + (random() - 0.5) * 24 + ((x + y) % 2 ? 5 : -5);
        pixels[i] = pixels[i + 1] = pixels[i + 2] = Math.round(value);
        pixels[i + 3] = 255;
      }
    }

    const texture = new THREE.DataTexture(
      pixels, size, size, THREE.RGBAFormat
    );
    if (!brushed) texture.colorSpace = THREE.SRGBColorSpace;
    texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
    texture.magFilter = THREE.LinearFilter;
    texture.minFilter = THREE.LinearMipmapLinearFilter;
    texture.generateMipmaps = true;
    texture.needsUpdate = true;
    return texture;
  }

  const grain = grainTexture(51);
  const brush = grainTexture(83, true);
  const material = (name, color, options = {}) => {
    const mat = new THREE.MeshStandardMaterial({ color, ...options });
    mat.name = name;
    return mat;
  };

  const anthracite = material('Anthrazit', 0x2c2830, {
    map: grain, roughness: 0.86,
  });
  const dark = material('Schattenfuge', 0x18151d, { roughness: 0.94 });
  const aubergine = material('Aubergine', 0x48263f, {
    map: grain, roughness: 0.59,
  });
  const velvet = material('Pflaumensamt', 0x683956, {
    map: grain, roughness: 0.97,
  });
  const brass = material('Messing gebürstet', 0xcba467, {
    metalness: 0.6, roughness: 0.53, roughnessMap: brush,
  });
  const bronze = material('Messing patiniert', 0x80603e, {
    metalness: 0.45, roughness: 0.68, roughnessMap: brush,
  });
  const glass = material('Warmes Lampenglas', 0xffdfae, {
    emissive: 0xffc983, emissiveIntensity: 0.55, roughness: 0.35,
  });
  const accentColor = id === 'a' ? 0x9be3c8 : 0xffb58a;
  const enamel = material(id === 'a' ? 'Mint-Emaille' : 'Apricot-Emaille', accentColor, {
    emissive: accentColor, emissiveIntensity: 0.12, roughness: 0.33,
  });

  // Quader und Zierleisten je Material bündeln, damit sich das Modul
  // mit wenigen Draw Calls entlang der Saalwand wiederholen lässt.
  const batches = new Map();

  function box(mat, x, y, z, w, h, d, angle = 0) {
    if (!batches.has(mat)) batches.set(mat, []);
    batches.get(mat).push([x, y, z, w, h, d, angle]);
  }

  function line(mat, z, thickness, x1, y1, x2, y2) {
    const dx = x2 - x1;
    const dy = y2 - y1;
    box(mat, (x1 + x2) / 2, (y1 + y2) / 2, z,
      Math.hypot(dx, dy), thickness, 0.010, Math.atan2(dy, dx));
  }

  function relief(name, mat, points, x, y, z, thickness) {
    const shape = new THREE.Shape();
    shape.moveTo(...points[0]);
    for (const point of points.slice(1)) shape.lineTo(...point);
    shape.closePath();
    const mesh = new THREE.Mesh(
      new THREE.ExtrudeGeometry(shape, { depth: thickness, bevelEnabled: false }),
      mat
    );
    mesh.name = name;
    mesh.position.set(x, y, z);
    group.add(mesh);
  }

  // Wandkörper und Laibung: vorne offen, hinten geschlossen.
  box(anthracite, 0, height / 2, (back + recess) / 2,
    width, height, recess - back);

  const faceBase = front - 0.04;
  const returnZ = (recess + faceBase) / 2;
  const returnDepth = faceBase - recess;

  for (const s of [-1, 1]) {
    box(anthracite, s * 0.515, height / 2, returnZ, 0.17, height, returnDepth);
    box(aubergine, s * 0.421, 1.695, returnZ, 0.018, 2.82, returnDepth);
    box(bronze, s * 0.410, 1.695, returnZ, 0.008, 2.72, 0.024);

    // Kannelierte Pilaster mit gestaffelten Sockeln und Kapitellen.
    box(aubergine, s * 0.515, 1.75, front - 0.022, 0.132, 3.40, 0.036);
    for (const dx of [-0.032, 0, 0.032]) {
      box(dx === 0 ? brass : bronze, s * 0.515 + dx, 1.695,
        front - 0.009, 0.009, 2.65, 0.016);
    }
    for (const y of [0.25, 3.15]) {
      box(bronze, s * 0.515, y, front - 0.010, 0.137, 0.060, 0.018);
      box(brass, s * 0.515, y, front - 0.005, 0.104, 0.024, 0.010);
    }
    box(brass, s * 0.431, 1.695, front - 0.005, 0.018, 2.85, 0.010);
  }

  box(anthracite, 0, sillY / 2, returnZ, opening, sillY, returnDepth);
  box(anthracite, 0, (lintelY + height) / 2, returnZ,
    opening, height - lintelY, returnDepth);
  box(dark, 0, sillY + 0.007, returnZ, 0.85, 0.014, returnDepth);
  box(dark, 0, 0.138, front - 0.022, opening, 0.222, 0.036);
  box(aubergine, 0, 3.309, front - 0.022, opening, 0.326, 0.036);

  for (const y of [sillY, lintelY]) {
    box(brass, 0, y, front - 0.005, 0.86, 0.018, 0.010);
  }
  for (const s of [-1, 1]) {
    for (let i = 0; i < 3; i++) {
      const y = 3.245 + i * 0.045;
      line(i === 2 ? brass : bronze, front - 0.006, 0.011,
        s * (0.035 + i * 0.027), y, s * (0.223 + i * 0.065), y);
    }
  }
  box(brass, 0, 3.31, front - 0.005, 0.026, 0.164, 0.010);
  box(bronze, 0, 0.129, front - 0.006, 0.59, 0.010, 0.010);

  // Gestufte, samtbezogene Rückwand im Messingrahmen.
  box(aubergine, 0, 1.695, recess + 0.013, 0.84, 2.83, 0.026);

  const stepped = (w, h) => [
    [-0.59 * w, -h], [0.59 * w, -h],
    [0.59 * w, -0.91 * h], [0.81 * w, -0.91 * h],
    [0.81 * w, -0.80 * h], [w, -0.80 * h],
    [w, 0.80 * h], [0.81 * w, 0.80 * h],
    [0.81 * w, 0.91 * h], [0.59 * w, 0.91 * h],
    [0.59 * w, h], [-0.59 * w, h],
    [-0.59 * w, 0.91 * h], [-0.81 * w, 0.91 * h],
    [-0.81 * w, 0.80 * h], [-w, 0.80 * h],
    [-w, -0.80 * h], [-0.81 * w, -0.80 * h],
    [-0.81 * w, -0.91 * h], [-0.59 * w, -0.91 * h],
  ];
  relief('Vitrinenrahmen', brass, stepped(0.35, 1.02), 0, 1.64, 1.404, 0.026);
  relief('Rahmenfalz', dark, stepped(0.331, 0.984), 0, 1.64, 1.429, 0.012);
  relief('Samtbespannung', velvet, stepped(0.314, 0.955), 0, 1.64, 1.440, 0.010);

  const motifY = 1.98;
  const motifZ = 1.450;

  if (id === 'a') {
    const disc = (name, mat, radius, z, thickness) => {
      const mesh = new THREE.Mesh(
        new THREE.CylinderGeometry(radius, radius, thickness, 48), mat
      );
      mesh.name = name;
      mesh.rotation.x = Math.PI / 2;
      mesh.position.set(0, motifY, z);
      group.add(mesh);
    };

    disc('Kreisfassung', brass, 0.222, motifZ + 0.013, 0.026);
    disc('Kreisgrund', dark, 0.203, motifZ + 0.029, 0.012);
    disc('Mint-Kreis', enamel, 0.116, motifZ + 0.041, 0.016);

    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.157, 0.006, 8, 48), brass);
    ring.name = 'Kreisornament';
    ring.position.set(0, motifY, motifZ + 0.040);
    group.add(ring);

    for (let i = -2; i <= 2; i++) {
      line(i === 0 ? brass : bronze, motifZ + 0.007, 0.012,
        i * 0.024, 1.08, i * 0.102, 1.53 - Math.abs(i) * 0.026);
    }
  } else {
    const diamond = (w, h) => [[0, -h], [w, 0], [0, h], [-w, 0]];

    relief('Rautenfassung', brass, diamond(0.238, 0.296), 0, motifY, motifZ, 0.025);
    relief('Rautengrund', dark, diamond(0.207, 0.258), 0, motifY, motifZ + 0.024, 0.014);
    relief('Apricot-Raute', enamel, diamond(0.133, 0.170), 0, motifY, motifZ + 0.037, 0.016);

    for (let i = 0; i < 3; i++) {
      const y = 1.09 + i * 0.13;
      const span = 0.137 + i * 0.027;
      for (const s of [-1, 1]) {
        line(i === 2 ? brass : bronze, motifZ + 0.007, 0.012,
          0, y, s * span, y + 0.125);
      }
    }
  }

  for (let i = 0; i < 3; i++) {
    box(i === 0 ? brass : bronze, 0, 0.95 - i * 0.063, motifZ + 0.006,
      0.30 - i * 0.058, 0.013, 0.012);
  }

  // Wandlampe mit warmem Leuchtglas; keine dynamische Lichtquelle.
  box(bronze, 0, 2.886, 1.443, 0.47, 0.219, 0.076);
  box(dark, 0, 2.886, 1.496, 0.438, 0.178, 0.058);
  box(glass, 0, 2.886, 1.534, 0.366, 0.083, 0.054);

  for (const s of [-1, 1]) {
    box(brass, s * 0.201, 2.886, 1.542, 0.041, 0.139, 0.066);
    box(brass, 0, 2.886 + s * 0.062, 1.550, 0.401, 0.016, 0.059);
  }
  for (const x of [-0.122, 0, 0.122]) {
    box(bronze, x, 2.886, 1.564, 0.010, 0.086, 0.010);
  }

  const unitBox = new THREE.BoxGeometry(1, 1, 1);
  const transform = new THREE.Object3D();

  for (const [mat, parts] of batches) {
    const mesh = new THREE.InstancedMesh(unitBox, mat, parts.length);
    mesh.name = `Wandnische · ${mat.name}`;
    parts.forEach(([x, y, z, w, h, d, angle], index) => {
      transform.position.set(x, y, z);
      transform.rotation.z = angle;
      transform.scale.set(w, h, d);
      transform.updateMatrix();
      mesh.setMatrixAt(index, transform.matrix);
    });
    mesh.instanceMatrix.needsUpdate = true;
    mesh.computeBoundingBox();
    mesh.computeBoundingSphere();
    group.add(mesh);
  }

  return group;
}
window.NACHTPROBE_ASSETS.wandnische = createWandnische;
})();

// ---- wandstrahler.js (createWandstrahler) ----
(function () {
'use strict';
const THREE = window.THREE;
function createWandstrahler(variant = 'a') {
  const isMint = variant === 'b';
  const group = new THREE.Group();
  group.name = `Wandstrahler_${isMint ? 'b' : 'a'}`;

  // Prozedurale Rauheit für gebürstetes Messing, ohne externe Assets.
  function createBrushedRoughness() {
    const width = 64;
    const height = 128;
    const pixels = new Uint8Array(width * height * 4);
    const grain = new Float32Array(width);
    let seed = 1729;

    function random() {
      seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
      return seed / 4294967296;
    }

    for (let x = 0; x < width; x++) grain[x] = random() - 0.5;

    for (let y = 0; y < height; y++) {
      for (let x = 0; x < width; x++) {
        const value = Math.round(156 + 58 * grain[x] + 15 * (random() - 0.5));
        const index = 4 * (y * width + x);
        pixels[index] = pixels[index + 1] = pixels[index + 2] = value;
        pixels[index + 3] = 255;
      }
    }

    const texture = new THREE.DataTexture(pixels, width, height, THREE.RGBAFormat);
    texture.name = 'Wandstrahler_Messingbuerstung';
    texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
    texture.repeat.set(5, 3);
    texture.magFilter = THREE.LinearFilter;
    texture.minFilter = THREE.LinearMipmapLinearFilter;
    texture.generateMipmaps = true;
    texture.needsUpdate = true;
    return texture;
  }

  const roughnessMap = createBrushedRoughness();
  const brass = new THREE.MeshStandardMaterial({
    color: 0xb4874b,
    metalness: 0.78,
    roughness: 0.73,
    roughnessMap,
  });
  const polishedBrass = new THREE.MeshStandardMaterial({
    color: 0xd6ae70,
    metalness: 0.74,
    roughness: 0.35,
  });
  const plum = new THREE.MeshStandardMaterial({
    color: 0x382638,
    metalness: 0.12,
    roughness: 0.78,
  });
  const charcoal = new THREE.MeshStandardMaterial({
    color: 0x28262c,
    metalness: 0.35,
    roughness: 0.62,
  });
  const glassGlow = 0.46;
  const milkGlass = new THREE.MeshStandardMaterial({
    color: 0xffe9ce,
    emissive: 0xffc077,
    emissiveIntensity: glassGlow,
    roughness: 0.62,
  });
  const badge = new THREE.MeshStandardMaterial({
    color: isMint ? 0x9ae0c7 : 0xd39a55,
    emissive: isMint ? 0x51b79a : 0xa95e21,
    emissiveIntensity: isMint ? 0.28 : 0.10,
    roughness: 0.4,
  });

  function profile(name, points, material, z, depth, bevel = 0) {
    const shape = new THREE.Shape();
    shape.moveTo(...points[0]);
    for (let i = 1; i < points.length; i++) shape.lineTo(...points[i]);
    shape.closePath();

    const mesh = new THREE.Mesh(new THREE.ExtrudeGeometry(shape, {
      depth,
      steps: 1,
      bevelEnabled: bevel > 0,
      bevelThickness: bevel,
      bevelSize: bevel,
      bevelSegments: 2,
    }), material);
    mesh.name = name;
    mesh.position.z = z;
    group.add(mesh);
    return mesh;
  }

  function disc(name, radius, depth, y, z, material) {
    const mesh = new THREE.Mesh(
      new THREE.CylinderGeometry(radius, radius, depth, 32), material,
    );
    mesh.name = name;
    mesh.rotation.x = Math.PI / 2;
    mesh.position.set(0, y, z);
    group.add(mesh);
  }

  const backplate = [
    [-0.075, 0.000], [0.075, 0.000], [0.075, 0.025], [0.102, 0.052],
    [0.102, 0.140], [0.128, 0.166], [0.128, 0.432], [0.094, 0.466],
    [0.094, 0.510], [0.054, 0.550], [-0.054, 0.550], [-0.094, 0.510],
    [-0.094, 0.466], [-0.128, 0.432], [-0.128, 0.166], [-0.102, 0.140],
    [-0.102, 0.052], [-0.075, 0.025],
  ];
  profile('Messing-Wandplatte', backplate, brass, 0, 0.022);
  profile(
    'Pflaumenfarbene Einlage',
    backplate.map(([x, y]) => [x * 0.84, y * 0.91 + 0.024]),
    plum, 0.022, 0.011,
  );

  // Seitenprofil: Nach der Drehung entspricht die erste Koordinate +Z.
  const arm = profile('Ausleger', [
    [0.029, 0.145], [0.095, 0.145], [0.150, 0.184], [0.222, 0.199],
    [0.241, 0.223], [0.241, 0.253], [0.196, 0.251], [0.124, 0.225],
    [0.029, 0.209],
  ], brass, 0, 0.074, 0.003);
  arm.rotation.y = -Math.PI / 2;
  arm.position.x = 0.037;

  const fan = [
    [-0.045, 0.223], [0.045, 0.223], [0.094, 0.276], [0.132, 0.332],
    [0.173, 0.408], [0.173, 0.441], [0.146, 0.470], [0.114, 0.468],
    [0.092, 0.499], [0.057, 0.495], [0.036, 0.523], [-0.036, 0.523],
    [-0.057, 0.495], [-0.092, 0.499], [-0.114, 0.468], [-0.146, 0.470],
    [-0.173, 0.441], [-0.173, 0.408], [-0.132, 0.332], [-0.094, 0.276],
  ];
  profile('Fächerrücken', fan, charcoal, 0.221, 0.022, 0.002);
  profile('Messingfassung', fan, brass, 0.242, 0.014, 0.002);
  profile(
    'Milchglasfächer',
    fan.map(([x, y]) => [x * 0.915, y * 0.94 + 0.0225]),
    milkGlass, 0.257, 0.032, 0.0035,
  );

  const ribGeometry = new THREE.CylinderGeometry(0.00125, 0.0021, 1, 10);
  const up = new THREE.Vector3(0, 1, 0);

  function rib(x0, y0, x1, y1) {
    const direction = new THREE.Vector3(x1 - x0, y1 - y0, 0);
    const mesh = new THREE.Mesh(ribGeometry, polishedBrass);
    mesh.name = 'Messingrippe';
    mesh.position.set((x0 + x1) / 2, (y0 + y1) / 2, 0.2935);
    mesh.scale.y = direction.length();
    mesh.quaternion.setFromUnitVectors(up, direction.normalize());
    group.add(mesh);
  }

  rib(0, 0.248, 0, 0.506);
  for (const side of [-1, 1]) {
    rib(side * 0.008, 0.244, side * 0.040, 0.500);
    rib(side * 0.017, 0.242, side * 0.082, 0.475);
    rib(side * 0.026, 0.242, side * 0.131, 0.446);
  }

  disc('Medaillonfassung', 0.018, 0.009, 0.247, 0.294, polishedBrass);
  disc(isMint ? 'Mint-Kreis' : 'Bernstein-Kreis', 0.012, 0.0032, 0.247, 0.2984, badge);
  disc('Unterer Messingknopf', 0.010, 0.005, 0.065, 0.034, polishedBrass);
  disc('Oberer Messingknopf', 0.005, 0.004, 0.535, 0.023, polishedBrass);

  // Kurzer Lichtwurf nach vorn und leicht nach oben, ohne transparente Kegelfläche.
  const lightLevel = 3.2;
  const spot = new THREE.SpotLight(0xffc386, lightLevel, 1.45, 0.60, 0.78, 2);
  spot.name = 'Warmer Fächerstrahler';
  spot.position.set(0, 0.389, 0.301);
  spot.target.position.set(0, 0.72, 0.97);
  group.add(spot, spot.target);

  group.userData.update = (t) => {
    const flicker = 1
      + 0.013 * Math.sin(t * 3.1)
      + 0.007 * Math.sin(t * 7.7 + 0.8)
      + 0.004 * Math.sin(t * 13.4 + 1.6);
    milkGlass.emissiveIntensity = glassGlow * flicker;
    spot.intensity = lightLevel * flicker;
  };

  return group;
}
window.NACHTPROBE_ASSETS.wandstrahler = createWandstrahler;
})();

// ---- stuhl.js (createStuhl) ----
(function () {
'use strict';
const THREE = window.THREE;
// Nachtprobe – Samtstuhl (0,52 × 0,55 m, Höhe 0,98 m). Ursprung: Bodenmitte.
// Gepolsteter Theatersessel mit Messingfüßen. Variante a: Aubergine,
// b: Petrolgrün.
const unitBox = new THREE.BoxGeometry(1, 1, 1);
const unitCyl = new THREE.CylinderGeometry(0.5, 0.5, 1, 10);

const mats = {
  fabricA: new THREE.MeshStandardMaterial({ color: 0x4a2c44, roughness: 0.94 }),
  fabricB: new THREE.MeshStandardMaterial({ color: 0x2c4a42, roughness: 0.94 }),
  cushion: new THREE.MeshStandardMaterial({ color: 0x38212f, roughness: 0.97 }),
  brass: new THREE.MeshStandardMaterial({ color: 0xb4874b, metalness: 0.72, roughness: 0.45 }),
  ink: new THREE.MeshStandardMaterial({ color: 0x221e26, roughness: 0.9 }),
};

function createStuhl(variant = 'a') {
  const group = new THREE.Group();
  group.name = `Nachtprobe_Stuhl_${variant}`;
  const fabric = variant === 'b' ? mats.fabricB : mats.fabricA;

  const batches = new Map();
  const pose = new THREE.Object3D();
  function box(mat, x, y, z, w, h, d, ry = 0, rz = 0) {
    let byMat = batches.get(unitBox);
    if (!byMat) batches.set(unitBox, byMat = new Map());
    let list = byMat.get(mat);
    if (!list) byMat.set(mat, list = []);
    pose.position.set(x, y, z);
    pose.rotation.set(0, ry, rz);
    pose.scale.set(w, h, d);
    pose.updateMatrix();
    list.push(pose.matrix.clone());
  }
  function cylY(mat, x, y, z, dia, h) {
    let byMat = batches.get(unitCyl);
    if (!byMat) batches.set(unitCyl, byMat = new Map());
    let list = byMat.get(mat);
    if (!list) byMat.set(mat, list = []);
    pose.position.set(x, y, z);
    pose.rotation.set(0, 0, 0);
    pose.scale.set(dia, h, dia);
    pose.updateMatrix();
    list.push(pose.matrix.clone());
  }

  // Vier gedrechselte Messingfüße
  for (const x of [-0.2, 0.2]) {
    for (const z of [-0.2, 0.2]) {
      cylY(mats.brass, x, 0.21, z, 0.045, 0.42);
      cylY(mats.ink, x, 0.015, z, 0.06, 0.03);
    }
  }
  // Sitzrahmen und Polster
  box(mats.ink, 0, 0.44, 0, 0.52, 0.06, 0.5);
  box(fabric, 0, 0.5, 0, 0.48, 0.1, 0.46);
  // Rückenlehne, leicht geneigt
  box(fabric, 0, 0.76, -0.22, 0.48, 0.56, 0.1, 0, 0.1);
  box(mats.ink, 0, 0.47, -0.235, 0.5, 0.09, 0.12, 0, 0.1);
  // Zierknauf oben auf der Lehne
  cylY(mats.brass, 0, 1.05, -0.25, 0.035, 0.05);
  // Armlehnen (Messingbögen als Boxen angedeutet)
  for (const x of [-0.235, 0.235]) {
    box(mats.brass, x, 0.63, 0.02, 0.04, 0.05, 0.4);
    box(mats.ink, x, 0.55, -0.17, 0.04, 0.18, 0.05, 0, 0.1);
  }

  for (const [geo, byMat] of batches) {
    for (const [mat, list] of byMat) {
      const mesh = new THREE.InstancedMesh(geo, mat, list.length);
      list.forEach((m, i) => mesh.setMatrixAt(i, m));
      mesh.instanceMatrix.needsUpdate = true;
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      group.add(mesh);
    }
  }
  return group;
}
window.NACHTPROBE_ASSETS.stuhl = createStuhl;
})();

// ---- stimmgeraet.js (createStimmgeraet) ----
(function () {
'use strict';
const THREE = window.THREE;
// Nachtprobe – Stimmgerät-Wagen (0,9 × 0,5 m, Höhe 0,85 m). Ursprung: Boden.
// Rollbarer Techniker-Wagen mit Stimmgerät (leuchtendes Zifferblatt) und
// Kabelrolle. Variante a: mit leuchtendem Display, b: abgeschaltet.
const unitBox = new THREE.BoxGeometry(1, 1, 1);
const unitCyl = new THREE.CylinderGeometry(0.5, 0.5, 1, 14);

const mats = {
  body: new THREE.MeshStandardMaterial({ color: 0x2c2730, roughness: 0.7, metalness: 0.2 }),
  brass: new THREE.MeshStandardMaterial({ color: 0xb4874b, metalness: 0.7, roughness: 0.45 }),
  ink: new THREE.MeshStandardMaterial({ color: 0x1a1720, roughness: 0.88 }),
  ivory: new THREE.MeshStandardMaterial({ color: 0xe1d2c3, roughness: 0.7 }),
  screenOn: new THREE.MeshStandardMaterial({
    color: 0x9be3c8, emissive: 0x51b79a, emissiveIntensity: 0.85, roughness: 0.5,
  }),
  screenOff: new THREE.MeshStandardMaterial({ color: 0x232830, roughness: 0.6 }),
  cable: new THREE.MeshStandardMaterial({ color: 0x14121a, roughness: 0.95 }),
  wheel: new THREE.MeshStandardMaterial({ color: 0x28242c, roughness: 0.8 }),
};

function createStimmgeraet(variant = 'a') {
  const group = new THREE.Group();
  group.name = `Nachtprobe_Stimmgerät_${variant}`;
  const on = variant !== 'b';

  const batches = new Map();
  const pose = new THREE.Object3D();
  function box(mat, x, y, z, w, h, d, ry = 0, rz = 0) {
    let byMat = batches.get(unitBox);
    if (!byMat) batches.set(unitBox, byMat = new Map());
    let list = byMat.get(mat);
    if (!list) byMat.set(mat, list = []);
    pose.position.set(x, y, z);
    pose.rotation.set(0, ry, rz);
    pose.scale.set(w, h, d);
    pose.updateMatrix();
    list.push(pose.matrix.clone());
  }
  function cylY(mat, x, y, z, dia, h) {
    let byMat = batches.get(unitCyl);
    if (!byMat) batches.set(unitCyl, byMat = new Map());
    let list = byMat.get(mat);
    if (!list) byMat.set(mat, list = []);
    pose.position.set(x, y, z);
    pose.rotation.set(0, 0, 0);
    pose.scale.set(dia, h, dia);
    pose.updateMatrix();
    list.push(pose.matrix.clone());
  }

  // Wagenkorpus mit Arbeitsplatte
  box(mats.body, 0, 0.72, 0, 0.9, 0.56, 0.5);
  box(mats.brass, 0, 1.01, 0, 0.94, 0.03, 0.54);
  box(mats.ink, 0, 0.5, -0.12, 0.84, 0.3, 0.02); // Rückwand-Inlay
  // Rollen
  for (const x of [-0.36, 0.36]) {
    for (const z of [-0.17, 0.17]) cylY(mats.wheel, x, 0.06, z, 0.12, 0.04);
  }
  box(mats.brass, 0, 0.08, -0.22, 0.8, 0.03, 0.03);
  box(mats.brass, 0, 0.08, 0.22, 0.8, 0.03, 0.03);
  // Stimmgerät: Gehäuse, Zifferblatt, Zeiger
  box(mats.ink, -0.24, 1.14, 0.02, 0.34, 0.2, 0.2);
  box(on ? mats.screenOn : mats.screenOff, -0.24, 1.155, 0.125, 0.26, 0.13, 0.01);
  box(mats.ivory, -0.24, 1.16, 0.132, 0.02, 0.1, 0.005, 0, 0); // Zeiger
  box(mats.brass, -0.24, 1.25, 0.02, 0.36, 0.02, 0.22);
  // Kabelrolle auf der Platte, Kabel läuft über die Kante
  cylY(mats.brass, 0.22, 1.08, -0.05, 0.2, 0.1);
  cylY(mats.cable, 0.22, 1.08, -0.05, 0.14, 0.11);
  cylY(mats.brass, 0.22, 1.13, -0.05, 0.04, 0.12);
  box(mats.cable, 0.3, 1.02, 0.16, 0.03, 0.02, 0.36, 0.6);
  box(mats.cable, 0.12, 0.9, 0.32, 0.03, 0.24, 0.03, 0, 0.3);
  // Mikrofonständer-Andeutung: Fuß + Stab + Kapsel
  cylY(mats.ink, 0.32, 0.03, -0.28, 0.22, 0.06);
  box(mats.brass, 0.28, 0.5, -0.3, 0.025, 0.95, 0.025, 0, 0.08);
  cylY(mats.ink, 0.24, 1.0, -0.31, 0.06, 0.1);

  for (const [geo, byMat] of batches) {
    for (const [mat, list] of byMat) {
      const mesh = new THREE.InstancedMesh(geo, mat, list.length);
      list.forEach((m, i) => mesh.setMatrixAt(i, m));
      mesh.instanceMatrix.needsUpdate = true;
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      group.add(mesh);
    }
  }
  return group;
}
window.NACHTPROBE_ASSETS.stimmgeraet = createStimmgeraet;
})();

// ---- teppichzone.js (createTeppichzone) ----
(function () {
'use strict';
const THREE = window.THREE;
// Nachtprobe – Läufer (3 × 1,2 m). Ursprung: Bodenmitte, Länge entlang X.
// Flacher roter Läufer mit Musterborte und Fransen, polygonOffset gegen
// Z-Fighting mit dem Terrazzo. Variante a: Bordeaux, b: Aubergine.
const unitBox = new THREE.BoxGeometry(1, 1, 1);

function runnerMaterial(base, stripe) {
  const mat = new THREE.MeshStandardMaterial({
    color: base, roughness: 0.96, polygonOffset: true,
    polygonOffsetFactor: -2, polygonOffsetUnits: -2,
  });
  mat.userData = mat.userData || {};
  return mat;
}

const mats = {
  bordeaux: runnerMaterial(0x5a1f26),
  aubergine: runnerMaterial(0x3d2138),
  gold: new THREE.MeshStandardMaterial({
    color: 0xb4874b, roughness: 0.6, metalness: 0.5,
    polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3,
  }),
  ivory: new THREE.MeshStandardMaterial({
    color: 0xd9c8b5, roughness: 0.85,
    polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3,
  }),
};

function createTeppichzone(variant = 'a') {
  const group = new THREE.Group();
  group.name = `Nachtprobe_Läufer_${variant}`;
  const base = variant === 'b' ? mats.aubergine : mats.bordeaux;

  const batches = new Map();
  const pose = new THREE.Object3D();
  function box(mat, x, z, w, d) {
    let byMat = batches.get(unitBox);
    if (!byMat) batches.set(unitBox, byMat = new Map());
    let list = byMat.get(mat);
    if (!list) byMat.set(mat, list = []);
    pose.position.set(x, 0.012, z);
    pose.rotation.set(0, 0, 0);
    pose.scale.set(w, 0.006, d);
    pose.updateMatrix();
    list.push(pose.matrix.clone());
  }

  // Grundfläche
  box(base, 0, 0, 3.0, 1.2);
  // Borten längs (gold) + Schlussfelder (elfenbein)
  box(mats.gold, 0, -0.53, 3.0, 0.07);
  box(mats.gold, 0, 0.53, 3.0, 0.07);
  for (const x of [-1.35, 1.35]) box(mats.gold, x, 0, 0.1, 1.2);
  for (const x of [-1.2, 1.2]) box(mats.ivory, x, 0, 0.2, 0.92);
  // Mittelraute als Art-déco-Ornament
  box(mats.gold, 0, 0, 0.5, 0.16);
  box(mats.gold, -0.45, 0, 0.24, 0.08);
  box(mats.gold, 0.45, 0, 0.24, 0.08);
  box(base, 0, 0, 0.2, 0.07);

  for (const [geo, byMat] of batches) {
    for (const [mat, list] of byMat) {
      const mesh = new THREE.InstancedMesh(geo, mat, list.length);
      list.forEach((m, i) => mesh.setMatrixAt(i, m));
      mesh.instanceMatrix.needsUpdate = true;
      mesh.receiveShadow = true;
      group.add(mesh);
    }
  }
  return group;
}
window.NACHTPROBE_ASSETS.teppichzone = createTeppichzone;
})();

// ---- leuchtkugel.js (createLeuchtkugel) ----
(function () {
'use strict';
const THREE = window.THREE;
// Nachtprobe – Stehleuchte (Ø 0,42 m, Höhe 1,72 m). Ursprung: Boden.
// Art-déco-Standlaterne: Messingschaft, geschwungene Füße, opale Kugel mit
// warmem Emissive. Variante a: warmes Bernstein, b: kühles Mintweiß.
const unitBox = new THREE.BoxGeometry(1, 1, 1);
const unitCyl = new THREE.CylinderGeometry(0.5, 0.5, 1, 12);

const mats = {
  brass: new THREE.MeshStandardMaterial({ color: 0xb4874b, metalness: 0.74, roughness: 0.42 }),
  dark: new THREE.MeshStandardMaterial({ color: 0x2c2730, roughness: 0.7, metalness: 0.2 }),
  ink: new THREE.MeshStandardMaterial({ color: 0x1a1720, roughness: 0.9 }),
  glassA: new THREE.MeshStandardMaterial({
    color: 0xffe9ce, emissive: 0xffb36b, emissiveIntensity: 0.75, roughness: 0.55,
  }),
  glassB: new THREE.MeshStandardMaterial({
    color: 0xe9fff4, emissive: 0x6fc9a8, emissiveIntensity: 0.6, roughness: 0.55,
  }),
};

function createLeuchtkugel(variant = 'a') {
  const group = new THREE.Group();
  group.name = `Nachtprobe_Stehleuchte_${variant}`;
  const glass = variant === 'b' ? mats.glassB : mats.glassA;

  const batches = new Map();
  const pose = new THREE.Object3D();
  function box(mat, x, y, z, w, h, d, ry = 0, rz = 0) {
    let byMat = batches.get(unitBox);
    if (!byMat) batches.set(unitBox, byMat = new Map());
    let list = byMat.get(mat);
    if (!list) byMat.set(mat, list = []);
    pose.position.set(x, y, z);
    pose.rotation.set(0, ry, rz);
    pose.scale.set(w, h, d);
    pose.updateMatrix();
    list.push(pose.matrix.clone());
  }
  function cylY(mat, x, y, z, dia, h) {
    let byMat = batches.get(unitCyl);
    if (!byMat) batches.set(unitCyl, byMat = new Map());
    let list = byMat.get(mat);
    if (!list) byMat.set(mat, list = []);
    pose.position.set(x, y, z);
    pose.rotation.set(0, 0, 0);
    pose.scale.set(dia, h, dia);
    pose.updateMatrix();
    list.push(pose.matrix.clone());
  }

  // Drei geschwungene Füße + Fußring
  for (let i = 0; i < 3; i++) {
    const a = (i / 3) * Math.PI * 2;
    box(mats.brass, Math.cos(a) * 0.13, 0.12, Math.sin(a) * 0.13,
      0.035, 0.24, 0.035, -a, 0.28 * Math.sin(a + 1.2));
  }
  cylY(mats.brass, 0, 0.02, 0, 0.3, 0.04);
  // Schaft mit Wulstringen
  cylY(mats.brass, 0, 0.55, 0, 0.05, 1.05);
  cylY(mats.dark, 0, 0.38, 0, 0.09, 0.05);
  cylY(mats.dark, 0, 0.85, 0, 0.09, 0.05);
  cylY(mats.brass, 0, 1.12, 0, 0.08, 0.06);
  // Opalkugel mit Messingkappe oben und Fassungsring
  const ball = new THREE.Mesh(new THREE.SphereGeometry(0.2, 18, 14), glass);
  ball.position.y = 1.42;
  group.add(ball);
  cylY(mats.brass, 0, 1.24, 0, 0.12, 0.05);
  cylY(mats.brass, 0, 1.64, 0, 0.07, 0.07);
  cylY(mats.brass, 0, 1.7, 0, 0.11, 0.04);
  // Lichtziel-Andeutung: flacher Messingteller unter der Kugel
  cylY(mats.ink, 0, 1.2, 0, 0.14, 0.02);

  for (const [geo, byMat] of batches) {
    for (const [mat, list] of byMat) {
      const mesh = new THREE.InstancedMesh(geo, mat, list.length);
      list.forEach((m, i) => mesh.setMatrixAt(i, m));
      mesh.instanceMatrix.needsUpdate = true;
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      group.add(mesh);
    }
  }
  return group;
}
window.NACHTPROBE_ASSETS.leuchtkugel = createLeuchtkugel;
})();

// ---- notenstaender.js (createNotenstaender) ----
(function () {
'use strict';
const THREE = window.THREE;
// Nachtprobe – Notenständer (0,5 × 0,4 m, Höhe 1,25 m). Ursprung: Boden.
// Orchesterpult mit Messingrohr, Neigungsmechanik und abgeknickter
// Notenablage. Variante a: Ablage leer, b: mit Notenblatt.
const unitBox = new THREE.BoxGeometry(1, 1, 1);
const unitCyl = new THREE.CylinderGeometry(0.5, 0.5, 1, 10);

const mats = {
  brass: new THREE.MeshStandardMaterial({ color: 0xb4874b, metalness: 0.72, roughness: 0.45 }),
  ink: new THREE.MeshStandardMaterial({ color: 0x1a1720, roughness: 0.88 }),
  dark: new THREE.MeshStandardMaterial({ color: 0x2c2730, roughness: 0.72 }),
  paper: new THREE.MeshStandardMaterial({ color: 0xe1d2c3, roughness: 0.85 }),
};

function createNotenstaender(variant = 'a') {
  const group = new THREE.Group();
  group.name = `Nachtprobe_Notenständer_${variant}`;

  const batches = new Map();
  const pose = new THREE.Object3D();
  function box(mat, x, y, z, w, h, d, ry = 0, rx = 0, rz = 0) {
    let byMat = batches.get(unitBox);
    if (!byMat) batches.set(unitBox, byMat = new Map());
    let list = byMat.get(mat);
    if (!list) byMat.set(mat, list = []);
    pose.position.set(x, y, z);
    pose.rotation.set(rx, ry, rz);
    pose.scale.set(w, h, d);
    pose.updateMatrix();
    list.push(pose.matrix.clone());
  }
  function cylY(mat, x, y, z, dia, h) {
    let byMat = batches.get(unitCyl);
    if (!byMat) batches.set(unitCyl, byMat = new Map());
    let list = byMat.get(mat);
    if (!list) byMat.set(mat, list = []);
    pose.position.set(x, y, z);
    pose.rotation.set(0, 0, 0);
    pose.scale.set(dia, h, dia);
    pose.updateMatrix();
    list.push(pose.matrix.clone());
  }

  // Dreibein-Fuß: zentrale Nabe + drei schrägestellte Beine
  cylY(mats.ink, 0, 0.03, 0, 0.16, 0.06);
  for (let i = 0; i < 3; i++) {
    const a = (i / 3) * Math.PI * 2 + 0.5;
    const px = Math.cos(a) * 0.16, pz = Math.sin(a) * 0.16;
    box(mats.ink, px * 0.55, 0.06, pz * 0.55, 0.035, 0.05, 0.34, -a, 0.24);
    box(mats.brass, px, 0.012, pz, 0.05, 0.024, 0.05);
  }
  // Teleskopstab in zwei Segmenten
  cylY(mats.brass, 0, 0.45, 0, 0.024, 0.78);
  cylY(mats.dark, 0, 0.78, 0, 0.03, 0.2);
  cylY(mats.brass, 0, 0.98, 0, 0.018, 0.4);
  // Klemmknauf
  box(mats.dark, 0, 0.88, 0, 0.05, 0.06, 0.05);
  // Ablage: geneigte Platte mit Randlippe
  const desk = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.32, 0.02), mats.dark);
  desk.position.set(0, 1.18, 0.06);
  desk.rotation.x = -0.42;
  desk.castShadow = true;
  group.add(desk);
  if (variant === 'b') {
    const sheet = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.27, 0.005), mats.paper);
    sheet.position.set(0, 1.19, 0.065);
    sheet.rotation.x = -0.42 + 0.015;
    sheet.rotation.z = 0.02;
    group.add(sheet);
  }
  // Lippe unten an der Ablage
  box(mats.brass, 0, 1.05, 0.17, 0.44, 0.025, 0.02, 0, -0.42);

  for (const [geo, byMat] of batches) {
    for (const [mat, list] of byMat) {
      const mesh = new THREE.InstancedMesh(geo, mat, list.length);
      list.forEach((m, i) => mesh.setMatrixAt(i, m));
      mesh.instanceMatrix.needsUpdate = true;
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      group.add(mesh);
    }
  }
  return group;
}
window.NACHTPROBE_ASSETS.notenstaender = createNotenstaender;
})();

// ---- dekovase.js (createDekoVase) ----
(function () {
'use strict';
const THREE = window.THREE;
// Nachtprobe – Deko-Vase (Ø 0,34 m, Höhe 0,62 m). Ursprung: Boden.
// Art-déco-Bodenvase mit Messinghals und Musterband, für Nischen und
// Podest-Ränder. Variante a: Aubergine mit Goldband, b: Petrol mit Elfenbein.
const unitCyl = new THREE.CylinderGeometry(0.5, 0.5, 1, 16);
const unitBox = new THREE.BoxGeometry(1, 1, 1);
const sphereGeo = new THREE.SphereGeometry(1, 16, 12);

const mats = {
  bodyA: new THREE.MeshStandardMaterial({ color: 0x3d2138, roughness: 0.62 }),
  bodyB: new THREE.MeshStandardMaterial({ color: 0x24443c, roughness: 0.6 }),
  brass: new THREE.MeshStandardMaterial({ color: 0xb4874b, metalness: 0.72, roughness: 0.4 }),
  ivory: new THREE.MeshStandardMaterial({ color: 0xd9c8b5, roughness: 0.7 }),
  ink: new THREE.MeshStandardMaterial({ color: 0x1a1720, roughness: 0.88 }),
};

function createDekoVase(variant = 'a') {
  const group = new THREE.Group();
  group.name = `Nachtprobe_Vase_${variant}`;
  const body = variant === 'b' ? mats.bodyB : mats.bodyA;
  const band = variant === 'b' ? mats.ivory : mats.brass;

  const batches = new Map();
  const pose = new THREE.Object3D();
  function cylY(mat, x, y, z, dia, h) {
    let byMat = batches.get(unitCyl);
    if (!byMat) batches.set(unitCyl, byMat = new Map());
    let list = byMat.get(mat);
    if (!list) byMat.set(mat, list = []);
    pose.position.set(x, y, z);
    pose.rotation.set(0, 0, 0);
    pose.scale.set(dia, h, dia);
    pose.updateMatrix();
    list.push(pose.matrix.clone());
  }
  function box(mat, x, y, z, w, h, d, ry = 0) {
    let byMat = batches.get(unitBox);
    if (!byMat) batches.set(unitBox, byMat = new Map());
    let list = byMat.get(mat);
    if (!list) byMat.set(mat, list = []);
    pose.position.set(x, y, z);
    pose.rotation.set(0, ry, 0);
    pose.scale.set(w, h, d);
    pose.updateMatrix();
    list.push(pose.matrix.clone());
  }

  // Bauch (abgeflachte Kugel), Fuß, Hals, Mündung
  const belly = new THREE.Mesh(sphereGeo, body);
  belly.scale.set(0.17, 0.2, 0.17);
  belly.position.y = 0.3;
  belly.castShadow = true;
  group.add(belly);
  cylY(mats.ink, 0, 0.03, 0, 0.22, 0.06);
  cylY(body, 0, 0.08, 0, 0.2, 0.05);
  cylY(body, 0, 0.5, 0, 0.09, 0.24);
  cylY(band, 0, 0.44, 0, 0.115, 0.05);
  cylY(mats.brass, 0, 0.615, 0, 0.13, 0.05);
  cylY(mats.ink, 0, 0.63, 0, 0.1, 0.02);
  // Getriebene Fugen (dünne dunkle Ringe)
  cylY(mats.ink, 0, 0.3, 0, 0.175, 0.012);

  for (const [geo, byMat] of batches) {
    for (const [mat, list] of byMat) {
      const mesh = new THREE.InstancedMesh(geo, mat, list.length);
      list.forEach((m, i) => mesh.setMatrixAt(i, m));
      mesh.instanceMatrix.needsUpdate = true;
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      group.add(mesh);
    }
  }
  return group;
}
window.NACHTPROBE_ASSETS.dekovase = createDekoVase;
})();

// ---- instrumentkoffer.js (createInstrumentkoffer) ----
(function () {
'use strict';
const THREE = window.THREE;
// Nachtprobe – Instrumentenkoffer-Stapel (1,0 × 0,4 m, Höhe ~0,9 m).
// Ursprung: Boden. Zwei bis drei geformte Koffer (Celli/Kontrabässe) mit
// Messingkanten, gestapelt und versetzt. Variante a: 2 Koffer liegend,
// b: 1 Koffer stehend + aufgesetzter Violinkasten.
const unitBox = new THREE.BoxGeometry(1, 1, 1);
const unitCyl = new THREE.CylinderGeometry(0.5, 0.5, 1, 12);

const mats = {
  shell: new THREE.MeshStandardMaterial({ color: 0x2c2730, roughness: 0.66 }),
  shellB: new THREE.MeshStandardMaterial({ color: 0x33292c, roughness: 0.66 }),
  trim: new THREE.MeshStandardMaterial({ color: 0xb4874b, metalness: 0.7, roughness: 0.42 }),
  ink: new THREE.MeshStandardMaterial({ color: 0x1a1720, roughness: 0.88 }),
  ivory: new THREE.MeshStandardMaterial({ color: 0xd9c8b5, roughness: 0.7 }),
  strap: new THREE.MeshStandardMaterial({ color: 0x3d2138, roughness: 0.92 }),
};

function createInstrumentkoffer(variant = 'a') {
  const group = new THREE.Group();
  group.name = `Nachtprobe_Koffer_${variant}`;

  const batches = new Map();
  const pose = new THREE.Object3D();
  function box(mat, x, y, z, w, h, d, ry = 0, rz = 0) {
    let byMat = batches.get(unitBox);
    if (!byMat) batches.set(unitBox, byMat = new Map());
    let list = byMat.get(mat);
    if (!list) byMat.set(mat, list = []);
    pose.position.set(x, y, z);
    pose.rotation.set(0, ry, rz);
    pose.scale.set(w, h, d);
    pose.updateMatrix();
    list.push(pose.matrix.clone());
  }
  function cylY(mat, x, y, z, dia, h) {
    let byMat = batches.get(unitCyl);
    if (!byMat) batches.set(unitCyl, byMat = new Map());
    let list = byMat.get(mat);
    if (!list) byMat.set(mat, list = []);
    pose.position.set(x, y, z);
    pose.rotation.set(0, 0, 0);
    pose.scale.set(dia, h, dia);
    pose.updateMatrix();
    list.push(pose.matrix.clone());
  }

  // Ein liegender Koffer: Läufer mit gewölbtem Deckel + Messingbänder
  function caseFlat(cx, cy, cz, ry, mat) {
    box(mat, cx, cy + 0.09, cz, 1.0, 0.18, 0.38, ry);
    box(mat, cx, cy + 0.2, cz, 0.9, 0.06, 0.34, ry);      // gewölbter Deckel
    box(mats.trim, cx, cy + 0.015, cz, 1.02, 0.03, 0.4, ry);
    // Zwei Schnallenbänder um den Koffer
    for (const off of [-0.28, 0.28]) {
      const bx = cx + Math.cos(ry) * off, bz = cz - Math.sin(ry) * off;
      box(mats.trim, bx, cy + 0.12, bz, 0.05, 0.21, 0.395, ry);
    }
    // Etikett
    box(mats.ivory, cx + 0.4 * Math.cos(ry), cy + 0.16, cz + 0.19, 0.12, 0.06, 0.005, ry);
    // Griff
    box(mats.ink, cx - 0.4 * Math.cos(ry), cy + 0.235, cz, 0.12, 0.03, 0.06, ry);
  }

  if (variant === 'b') {
    // Stehender Cellokoffer an der Wand + Violinkasten obendrauf
    box(mats.shell, 0, 0.7, 0, 0.42, 1.4, 0.2);
    box(mats.shell, 0, 1.42, 0, 0.36, 0.1, 0.19);        // Hals-Ausbau
    box(mats.trim, 0, 0.03, 0, 0.44, 0.06, 0.22);
    box(mats.trim, 0, 0.7, 0.105, 0.1, 1.36, 0.015);
    cylY(mats.ink, 0, 0.55, -0.12, 0.07, 0.05);          // Resonanz-Polster
    // Violinkasten quer obendrauf
    caseFlat(0.02, 1.46, 0, Math.PI / 2, mats.shellB);
  } else {
    caseFlat(0, 0, 0, 0.1, mats.shell);
    caseFlat(0.08, 0.24, -0.03, -0.18, mats.shellB);
    // Gurt um beide
    box(mats.strap, -0.1, 0.26, 0.19, 0.06, 0.32, 0.02, 0.08);
  }

  for (const [geo, byMat] of batches) {
    for (const [mat, list] of byMat) {
      const mesh = new THREE.InstancedMesh(geo, mat, list.length);
      list.forEach((m, i) => mesh.setMatrixAt(i, m));
      mesh.instanceMatrix.needsUpdate = true;
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      group.add(mesh);
    }
  }
  return group;
}
window.NACHTPROBE_ASSETS.instrumentkoffer = createInstrumentkoffer;
})();

// ---- saalkronleuchter.js (createSaalLeuchter) ----
(function () {
'use strict';
const THREE = window.THREE;
// Nachtprobe – Deckenleuchter (Ø 1,3 m, Drop 0,95 m). Ursprung: Decken-
// aufhängung (oben). Für die Saalmitte über dem Konzertflügel; nur Deko,
// kein echtes Licht (das Flackern läuft über userData.update am Prototyp).
// Variante a: warmes Bernstein, b: Mintweiß.
const unitCyl = new THREE.CylinderGeometry(0.5, 0.5, 1, 10);
const sphereGeo = new THREE.SphereGeometry(1, 12, 10);

const mats = {
  brass: new THREE.MeshStandardMaterial({ color: 0xb4874b, metalness: 0.74, roughness: 0.42 }),
  dark: new THREE.MeshStandardMaterial({ color: 0x2c2730, roughness: 0.7, metalness: 0.2 }),
  ink: new THREE.MeshStandardMaterial({ color: 0x1a1720, roughness: 0.88 }),
  warm: new THREE.MeshStandardMaterial({
    color: 0xffe9ce, emissive: 0xffb36b, emissiveIntensity: 0.85, roughness: 0.5,
  }),
  cool: new THREE.MeshStandardMaterial({
    color: 0xe9fff4, emissive: 0x6fc9a8, emissiveIntensity: 0.65, roughness: 0.5,
  }),
};

function createSaalLeuchter(variant = 'a') {
  const group = new THREE.Group();
  group.name = `Nachtprobe_Leuchter_${variant}`;
  const glass = variant === 'b' ? mats.cool : mats.warm;

  const batches = new Map();
  const pose = new THREE.Object3D();
  function cylY(mat, x, y, z, dia, h) {
    let byMat = batches.get(unitCyl);
    if (!byMat) batches.set(unitCyl, byMat = new Map());
    let list = byMat.get(mat);
    if (!list) byMat.set(mat, list = []);
    pose.position.set(x, y, z);
    pose.rotation.set(0, 0, 0);
    pose.scale.set(dia, h, dia);
    pose.updateMatrix();
    list.push(pose.matrix.clone());
  }
  function bulb(mat, x, y, z, r) {
    let byMat = batches.get(sphereGeo);
    if (!byMat) batches.set(sphereGeo, byMat = new Map());
    let list = byMat.get(mat);
    if (!list) byMat.set(mat, list = []);
    pose.position.set(x, y, z);
    pose.rotation.set(0, 0, 0);
    pose.scale.set(r, r * 1.25, r);
    pose.updateMatrix();
    list.push(pose.matrix.clone());
  }

  // Deckenrosette und Aufhängung
  cylY(mats.brass, 0, 0.02, 0, 0.3, 0.05);
  cylY(mats.dark, 0, 0.1, 0, 0.08, 0.14);
  cylY(mats.brass, 0, 0.24, 0, 0.035, 0.28);
  // Korpus: zentrale Spindel + zwei Ringetagen
  cylY(mats.brass, 0, 0.62, 0, 0.05, 0.5);
  cylY(mats.dark, 0, 0.62, 0, 0.16, 0.06);
  // Unterer Ring (Torus als Ring aus Zylindersegmenten angedeutet)
  const R1 = 0.52;
  const SEG = 12;
  for (let i = 0; i < SEG; i++) {
    const a = (i / SEG) * Math.PI * 2;
    cylY(mats.brass, Math.cos(a) * R1, 0.5, Math.sin(a) * R1, 0.035, 0.05);
    // Kerzen-Andeutung: Schälchen + Glaskugel auf dem Ring
    cylY(mats.brass, Math.cos(a) * R1, 0.56, Math.sin(a) * R1, 0.05, 0.06);
    bulb(glass, Math.cos(a) * R1, 0.64, Math.sin(a) * R1, 0.045);
  }
  // Oberer kleiner Ring mit vier Kugeln
  const R2 = 0.3;
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2 + 0.26;
    cylY(mats.brass, Math.cos(a) * R2, 0.78, Math.sin(a) * R2, 0.028, 0.04);
    bulb(glass, Math.cos(a) * R2, 0.85, Math.sin(a) * R2, 0.035);
  }
  // Abschlusskugel unten
  bulb(mats.brass, 0, 0.36, 0, 0.05);

  for (const [geo, byMat] of batches) {
    for (const [mat, list] of byMat) {
      const mesh = new THREE.InstancedMesh(geo, mat, list.length);
      list.forEach((m, i) => mesh.setMatrixAt(i, m));
      mesh.instanceMatrix.needsUpdate = true;
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      group.add(mesh);
    }
  }
  return group;
}
window.NACHTPROBE_ASSETS.saalkronleuchter = createSaalLeuchter;
})();

// ---- saalkulisse.js (createSaalKulisse) ----
(function () {
'use strict';
const THREE = window.THREE;
// Nachtprobe – Theaterkulisse (Projektor-Turm / Blende, Breite 3,2 m,
// Höhe 3,6 m). Ursprung: Bodenmitte, Fläche schaut nach +Z. Für die
// Rückwand hinter den Flaggenbasen; bildet die dunkle dritte Tiefenebene.
// Variante a: Aubergine-Folie, b: Petrol-Folie, beide mit Goldkante.
const unitBox = new THREE.BoxGeometry(1, 1, 1);

function makeFoil(base, edge) {
  const cv = document.createElement('canvas');
  cv.width = 128; cv.height = 64;
  const g = cv.getContext('2d');
  g.fillStyle = base;
  g.fillRect(0, 0, 128, 64);
  // senkrechte Samt-Falten
  for (let i = 0; i < 16; i++) {
    const x = i * 8 + 2;
    const grd = g.createLinearGradient(x, 0, x + 8, 0);
    grd.addColorStop(0, 'rgba(255,255,255,0.05)');
    grd.addColorStop(0.5, 'rgba(0,0,0,0.30)');
    grd.addColorStop(1, 'rgba(255,255,255,0.05)');
    g.fillStyle = grd;
    g.fillRect(x, 0, 8, 64);
  }
  g.strokeStyle = edge;
  g.globalAlpha = 0.8;
  g.lineWidth = 3;
  g.strokeRect(1.5, 1.5, 125, 61);
  // Sternstaub oben
  g.globalAlpha = 0.5;
  g.fillStyle = edge;
  for (let i = 0; i < 26; i++) {
    const sx = Math.random() * 128, sy = Math.random() * 20;
    g.fillRect(sx, sy, 1.5, 1.5);
  }
  const tex = new THREE.CanvasTexture(cv);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  return tex;
}

const foilA = makeFoil('#2a1730', '#c9a35a');
const foilB = makeFoil('#122a2e', '#8fd9b8');

const mats = {
  frame: new THREE.MeshStandardMaterial({ color: 0x241d26, roughness: 0.82 }),
  gold: new THREE.MeshStandardMaterial({ color: 0xc9a35a, metalness: 0.82, roughness: 0.34 }),
  foilA: new THREE.MeshStandardMaterial({ map: foilA, roughness: 0.94 }),
  foilB: new THREE.MeshStandardMaterial({ map: foilB, roughness: 0.94 }),
};

const W = 3.2, H = 3.6, T = 0.14;

function createSaalKulisse(variant = 'a') {
  const group = new THREE.Group();
  group.name = `Nachtprobe_Kulisse_${variant}`;
  const foil = variant === 'b' ? mats.foilB : mats.foilA;

  const batches = new Map();
  const pose = new THREE.Object3D();
  function box(mat, x, y, z, sx, sy, sz) {
    let byMat = batches.get(unitBox);
    if (!byMat) batches.set(unitBox, byMat = new Map());
    let list = byMat.get(mat);
    if (!list) byMat.set(mat, list = []);
    pose.position.set(x, y, z);
    pose.rotation.set(0, 0, 0);
    pose.scale.set(sx, sy, sz);
    pose.updateMatrix();
    list.push(pose.matrix.clone());
  }

  // Folienfläche
  box(foil, 0, H * 0.5, 0, W - 0.3, H - 0.3, 0.04);
  // Rahmen: zwei Pfosten, Sturz, Schwelle
  box(mats.frame, -(W / 2 - 0.1), H * 0.5, 0.02, 0.2, H, 0.22);
  box(mats.frame, (W / 2 - 0.1), H * 0.5, 0.02, 0.2, H, 0.22);
  box(mats.frame, 0, H - 0.1, 0.02, W, 0.2, 0.22);
  box(mats.frame, 0, 0.06, 0.02, W, 0.12, 0.26);
  // Goldzinke oben (kleine Keile entlang des Sturzes)
  for (let i = 0; i < 8; i++) {
    const x = -W / 2 + 0.34 + i * ((W - 0.68) / 7);
    box(mats.gold, x, H + 0.06, 0.02, 0.12, 0.16, 0.2);
  }
  // seitliche Stützstreben (nach hinten)
  box(mats.frame, -(W / 2 - 0.3), H * 0.42, -0.5, 0.08, H * 0.8, 0.08);
  box(mats.frame, (W / 2 - 0.3), H * 0.42, -0.5, 0.08, H * 0.8, 0.08);

  for (const [geo, byMat] of batches) {
    for (const [mat, list] of byMat) {
      const mesh = new THREE.InstancedMesh(geo, mat, list.length);
      list.forEach((m, i) => mesh.setMatrixAt(i, m));
      mesh.instanceMatrix.needsUpdate = true;
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      group.add(mesh);
    }
  }
  return group;
}
window.NACHTPROBE_ASSETS.saalkulisse = createSaalKulisse;
})();

// ---- saalfanfare.js (createSaalFanfare) ----
(function () {
'use strict';
const THREE = window.THREE;
// Nachtprobe – Fanfarenständer (Trompeten-Ständer mit Instrument, Höhe
// ~1,35 m). Ursprung: Boden. Für Bühnenränder und Portale; reine Deko,
// keine Solids. Variante a: Messing, b: versilbert.
const unitCyl = new THREE.CylinderGeometry(0.5, 0.5, 1, 10);
const sphereGeo = new THREE.SphereGeometry(1, 12, 10);

const mats = {
  brass: new THREE.MeshStandardMaterial({ color: 0xc79a4e, metalness: 0.85, roughness: 0.3 }),
  silver: new THREE.MeshStandardMaterial({ color: 0xc8ccd4, metalness: 0.88, roughness: 0.26 }),
  wood: new THREE.MeshStandardMaterial({ color: 0x3a2620, roughness: 0.72 }),
  dark: new THREE.MeshStandardMaterial({ color: 0x221c26, roughness: 0.8 }),
};

function createSaalFanfare(variant = 'a') {
  const group = new THREE.Group();
  group.name = `Nachtprobe_Fanfare_${variant}`;
  const metal = variant === 'b' ? mats.silver : mats.brass;

  const batches = new Map();
  const pose = new THREE.Object3D();
  function cylY(mat, x, y, z, dia, h, tiltX = 0, tiltZ = 0) {
    let byMat = batches.get(unitCyl);
    if (!byMat) batches.set(unitCyl, byMat = new Map());
    let list = byMat.get(mat);
    if (!list) byMat.set(mat, list = []);
    pose.position.set(x, y, z);
    pose.rotation.set(tiltX, 0, tiltZ);
    pose.scale.set(dia, h, dia);
    pose.updateMatrix();
    list.push(pose.matrix.clone());
  }
  function ball(mat, x, y, z, r) {
    let byMat = batches.get(sphereGeo);
    if (!byMat) batches.set(sphereGeo, byMat = new Map());
    let list = byMat.get(mat);
    if (!list) byMat.set(mat, list = []);
    pose.position.set(x, y, z);
    pose.rotation.set(0, 0, 0);
    pose.scale.set(r, r, r);
    pose.updateMatrix();
    list.push(pose.matrix.clone());
  }

  // Dreifuß-Stativ
  for (let i = 0; i < 3; i++) {
    const a = (i / 3) * Math.PI * 2;
    cylY(mats.dark, Math.cos(a) * 0.16, 0.16, Math.sin(a) * 0.16, 0.03, 0.32, Math.sin(a) * 0.5, -Math.cos(a) * 0.5);
  }
  ball(mats.dark, 0, 0.04, 0, 0.09);
  // Standsäule
  cylY(mats.dark, 0, 0.5, 0, 0.035, 0.72);
  cylY(mats.dark, 0, 0.86, 0, 0.1, 0.04); // Ablage
  // Trompete: liegender Konus nach vorn-oben geneigt
  const tilt = -0.5;
  cylY(metal, 0, 0.98, 0.05, 0.045, 0.5, tilt);
  // Schallstück (weite Tute) vorn
  cylY(metal, 0, 1.18, 0.26, 0.09, 0.2, tilt);
  ball(metal, 0, 1.24, 0.31, 0.055);
  // Mundstück hinten
  cylY(metal, 0, 0.8, -0.12, 0.03, 0.1, tilt);
  // Ventil-Zylinder
  cylY(metal, 0.05, 1.0, 0.02, 0.035, 0.09, 0, 0);
  cylY(metal, -0.05, 1.0, 0.02, 0.035, 0.09, 0, 0);

  for (const [geo, byMat] of batches) {
    for (const [mat, list] of byMat) {
      const mesh = new THREE.InstancedMesh(geo, mat, list.length);
      list.forEach((m, i) => mesh.setMatrixAt(i, m));
      mesh.instanceMatrix.needsUpdate = true;
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      group.add(mesh);
    }
  }
  return group;
}
window.NACHTPROBE_ASSETS.saalfanfare = createSaalFanfare;
})();

window.NACHTPROBE_READY = true;
try { window.dispatchEvent(new Event('nachtprobe-assets-ready')); } catch (_) {}
})(window);
