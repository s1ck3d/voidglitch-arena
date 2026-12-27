import * as THREE from 'three';

// Begehbare Wartungsleiter für die Wüste (Desert Wasteland), Grundlage: Entwurf
// createLadder von FH Genie Web, angepasst an den Nord-Laufsteg (Lauffläche y = 1,0)
// und die Wüsten-Palette (Schieferstahl, blanker Stahl, verblichenes Signalgelb).
//
// Einheit: Meter. Koordinaten und Kletterdaten sind lokal zur zurückgegebenen Group.
// Fuß bei y = 0, Einstieg auf der +Z-Seite, Bühne/Deck auf der −Z-Seite (Kante bei
// z = −setback). Die Montageplatten liegen mit ihrer Rückseite an dieser Kante.
// Bündel-Tauglichkeit (Umgebung/assets/build-assets.mjs): genau EINE Export-Zeile,
// keine weiteren import/export-Zeilen, kein Import anderer Modelle.

const PALETTE_WUESTE = {
  rail: 0x4b5352,    // steel aus catwalk-railing.js (Schieferstahl)
  tread: 0x777873,   // bare aus pump-tower.js (blanker, sandgestrahlter Stahl)
  bracket: 0x24282a, // dark aus pump-tower.js
  bolt: 0xa59d8b,    // concrete aus pump-tower.js (verwitterte Schraubenköpfe)
  accent: 0xc4a34f,  // yellow aus catwalk-railing.js (verblichenes Signalgelb)
};

// Benannte Voreinstellungen für die übrigen erhöhten Flächen der Karten, damit die
// Leiter ohne Umbau auch an einem anderen Kandidaten (z. B. Abgaskamin-Bühne,
// Glutwerk-Laufsteg, Sprungpodest, Lander, Radarturm) sitzen kann.
// Höhen aus den jeweiligen Modulen bzw. Level-Buildern abgelesen.
const PRESETS = {
  a: { name: 'Ladder_A', deckY: 1.0, palette: PALETTE_WUESTE },
  wueste: { name: 'Ladder_Wueste', deckY: 1.0, palette: PALETTE_WUESTE },
  // Glutwerk-Laufsteg (Models/js/industrie/catwalk.js, DECK_Y 1.5), Palette ivory/petrol/steel/coral.
  glutwerk: { name: 'Ladder_Glutwerk', deckY: 1.5, palette: { rail: 0x798892, tread: 0xa9b2b4, bracket: 0x07141a, bolt: 0xf3efe2, accent: 0xff6a3d } },
  // Pumpenturm P-13 (Models/js/wueste/pump-tower.js, oberes Wartungsdeck 8.07).
  pumpturm: { name: 'Ladder_PumpTurm', deckY: 8.07, palette: PALETTE_WUESTE },
  // Radarturm der Mondbasis (Umgebung/assets/radar-tower.js, Plattform 7.49).
  radarturm: { name: 'Ladder_Radarturm', deckY: 7.49, palette: { rail: 0x8a9199, tread: 0x737d83, bracket: 0x3a4046, bolt: 0xc9ced2, accent: 0xc58e2f } },
  // Landefähre (Umgebung/assets/lander.js, Trägerplattform 3.1).
  lander: { name: 'Ladder_Lander', deckY: 3.1, palette: { rail: 0x798892, tread: 0x8b9698, bracket: 0x22343a, bolt: 0xd8d3c4, accent: 0xc58e2f } },
  // Abgaskamin (Models/js/industrie/smokestack.js, Wartungsbühne 8.0) – dort ist der
  // Ring allerdings nur 1.82 m tief (Schaft r ≈ 1.11), für den Spieler zu schmal.
  kamin: { name: 'Ladder_Kamin', deckY: 8.0, palette: { rail: 0x798892, tread: 0x8b9698, bracket: 0x07141a, bolt: 0xf3efe2, accent: 0xff6a3d } },
  // Sprungpodest (Models/js/industrie/jump-pad.js, Standfläche 0.4).
  sprungpodest: { name: 'Ladder_Sprungpodest', deckY: 0.4, palette: { rail: 0x1f6a72, tread: 0x798892, bracket: 0x07141a, bolt: 0xf3efe2, accent: 0x5ff5e1 } },
};

const DEFAULTS = {
  deckY: 1.0,
  clearWidth: 0.48,
  maxPitch: 0.30,
  setback: 0.18, // Abstand von der Holmachse zur senkrechten Bühnenkante
  palette: PALETTE_WUESTE,
};

function makeSurfaceTexture(grip) {
  const size = 64;
  const pixels = new Uint8Array(size * size * 4);
  let seed = grip ? 0x91bd762c : 0xb4631d7f;
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      // Reproduzierbare Körnung ohne Canvas und externe Bilder.
      seed ^= seed << 13; seed ^= seed >>> 17; seed ^= seed << 5;
      const grain = (seed >>> 0) / 4294967296 - 0.5;
      const u = (x + 0.5) / size; const v = (y + 0.5) / size;
      const tau = 2 * Math.PI;
      const relief = grip
        ? Math.pow((0.5 + 0.5 * Math.cos(tau * (8 * u + 3 * v))) * (0.5 + 0.5 * Math.cos(tau * (8 * u - 3 * v))), 2)
        : 0.5 + 0.5 * Math.sin(tau * (18 * u + 0.15 * Math.sin(tau * v)));
      const shade = Math.round(150 + 78 * relief + (grip ? 12 : 26) * grain);
      const i = 4 * (y * size + x);
      pixels[i] = pixels[i + 1] = pixels[i + 2] = shade; pixels[i + 3] = 255;
    }
  }
  const texture = new THREE.DataTexture(pixels, size, size, THREE.RGBAFormat);
  texture.name = grip ? 'Ladder_Grip' : 'Ladder_BrushedMetal';
  texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
  texture.magFilter = THREE.LinearFilter;
  texture.minFilter = THREE.LinearMipmapLinearFilter;
  texture.generateMipmaps = true; texture.needsUpdate = true;
  return texture;
}

/**
 * Ohne Argument oder mit 'a' bzw. 'wueste': Wüsten-Standardleiter (Deck y = 1,0).
 * Andere Namen aus PRESETS (z. B. 'glutwerk', 'pumpturm', 'sprungpodest') wählen
 * Höhe, Name und Palette des jeweiligen Kandidaten.
 * Mit Objekt: Abmessungen und/oder Palette überschreiben, z. B.
 * createLadder({ deckY: 3.1, palette: { rail: 0x454b50 } }).
 */
export function createLadder(variant = 'a') {
  let base, options;
  if (variant == null) variant = 'a';
  if (typeof variant === 'string') {
    if (!Object.prototype.hasOwnProperty.call(PRESETS, variant)) {
      throw new TypeError("createLadder: Unbekannte Variante '" + variant + "'.");
    }
    base = PRESETS[variant];
    options = base;
  } else if (typeof variant === 'object' && !Array.isArray(variant)) {
    base = PRESETS.a;
    options = variant;
  } else {
    throw new TypeError("createLadder: Erwartet 'a', einen Preset-Namen oder ein Konfigurationsobjekt.");
  }
  const { deckY, clearWidth, maxPitch, setback } = { ...DEFAULTS, ...base, ...options };
  const palette = { ...DEFAULTS.palette, ...(base.palette || {}), ...(options.palette || {}) };
  const name = options.name || base.name || 'Ladder_A';
  if (![deckY, clearWidth, maxPitch, setback].every(Number.isFinite) ||
      deckY < 0.4 || clearWidth < 0.25 || maxPitch < 0.12 || setback < 0.10) {
    throw new RangeError('createLadder: Ungültige Höhe, Breite, Trittweite oder Ausladung.');
  }
  // Fußboden und Bühnendeck sind die beiden Enden desselben Trittrasters.
  const intervals = Math.max(2, Math.ceil(deckY / maxPitch));
  if (intervals > 128) throw new RangeError('createLadder: Mehr als 128 Trittintervalle.');
  const pitch = deckY / intervals;
  const group = new THREE.Group();
  group.name = name;
  const brushed = makeSurfaceTexture(false);
  const grip = makeSurfaceTexture(true);
  const rail = new THREE.MeshStandardMaterial({ color: palette.rail, metalness: 0.55, roughness: 0.83, roughnessMap: brushed, bumpMap: brushed, bumpScale: 0.002 });
  const tread = new THREE.MeshStandardMaterial({ color: palette.tread, metalness: 0.67, roughness: 0.87, roughnessMap: grip, bumpMap: grip, bumpScale: 0.012 });
  const bracket = new THREE.MeshStandardMaterial({ color: palette.bracket, metalness: 0.54, roughness: 0.90, roughnessMap: brushed });
  const bolt = new THREE.MeshStandardMaterial({ color: palette.bolt, metalness: 0.76, roughness: 0.48 });
  const accent = new THREE.MeshStandardMaterial({ color: palette.accent, metalness: 0.22, roughness: 0.76, roughnessMap: brushed });
  const boxGeometry = new THREE.BoxGeometry(1, 1, 1);
  const boltGeometry = new THREE.CylinderGeometry(1, 1, 1, 6);
  function add(name, geometry, material, x, y, z) {
    const mesh = new THREE.Mesh(geometry, material);
    mesh.name = name; mesh.position.set(x, y, z);
    mesh.castShadow = true; mesh.receiveShadow = true;
    group.add(mesh); return mesh;
  }
  function box(name, material, w, h, d, x, y, z) {
    const mesh = add(name, boxGeometry, material, x, y, z);
    mesh.scale.set(w, h, d); return mesh;
  }
  function fastener(name, x, y, z, axis, radius = 0.010, height = 0.009) {
    const mesh = add(name, boltGeometry, bolt, x, y, z);
    mesh.scale.set(radius, height, radius);
    if (axis === 'z') mesh.rotation.x = Math.PI / 2;
  }
  const railW = 0.062, railD = 0.064;
  const railX = (clearWidth + railW) / 2;
  const footH = 0.018;
  const handholdTop = deckY + 0.52;
  const capH = 0.022;
  const railTop = handholdTop - capH;
  const faceZ = -setback;
  const plateT = 0.014;
  const mountY = deckY - 0.090;
  const armRearZ = faceZ + plateT;
  const armFrontZ = -railD / 2 + 0.010;
  for (const side of [-1, 1]) {
    const x = side * railX;
    const suffix = side < 0 ? 'L' : 'R';
    box(`Rail_${suffix}`, rail, railW, railTop - footH, railD, x, (railTop + footH) / 2, 0);
    box(`RailCap_${suffix}`, accent, railW + 0.004, capH, railD + 0.004, x, railTop + capH / 2, 0);
    // Die Unterseite beider Fußplatten liegt exakt bei y = 0.
    box(`FootPlate_${suffix}`, bracket, 0.136, footH, 0.186, x, footH / 2, 0);
    for (const sign of [-1, 1]) fastener(`FootBolt_${suffix}_${sign}`, x, footH + 0.0045, sign * 0.068, 'y');
    // Die Rückseite der Montageplatte liegt direkt an der Bühnenkante.
    box(`DeckPlate_${suffix}`, bracket, 0.104, 0.120, plateT, x, mountY, faceZ + plateT / 2);
    box(`DeckArm_${suffix}`, bracket, 0.044, 0.041, armFrontZ - armRearZ, x, mountY, (armFrontZ + armRearZ) / 2);
    for (const sign of [-1, 1]) fastener(`DeckBolt_${suffix}_${sign}`, x, mountY + sign * 0.038, faceZ + plateT + 0.0045, 'z');
  }
  const treadH = 0.035, treadD = 0.108, treadZ = 0.012;
  const rungTops = [];
  for (let i = 1; i < intervals; i++) {
    const topY = i * pitch;
    box(`Rung_${String(i).padStart(2, '0')}`, tread, clearWidth + 0.024, treadH, treadD, 0, topY - treadH / 2, treadZ);
    rungTops.push(topY);
  }
  group.userData.climb = {
    type: 'ladder',
    // Werte für die Fußposition der Spielfigur, nicht für deren Körpermitte.
    entry: { x: 0, y: 0, z: 0.32 },
    exit: { x: 0, y: deckY, z: faceZ - 0.25 },
    approachNormal: { x: 0, y: 0, z: 1 },
    trigger: { min: { x: -clearWidth / 2, y: 0, z: 0.04 }, max: { x: clearWidth / 2, y: deckY, z: 0.42 } },
    rungTops, pitch, deckY, deckEdgeZ: faceZ,
  };
  return group;
}
