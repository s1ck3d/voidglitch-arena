import * as THREE from 'three';

export function createSiegbankSeitengalerie(variant = 'a') {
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
