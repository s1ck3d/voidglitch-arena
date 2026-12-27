import * as THREE from 'three';

const WIDTH = 3;
const DEPTH = 0.5;
const HEIGHT = 2.6;

const PALETTES = {
  a: {
    frame: 0x254a43,
    core: 0x30493e,
    boards: [0x557b69, 0x608573, 0x4e7462],
    trim: 0xe8d8ae,
  },
  b: {
    frame: 0x304753,
    core: 0x344952,
    boards: [0x587480, 0x617e89, 0x526d79],
    trim: 0xe8d8ae,
  },
};

/**
 * Geschlossene Sichtblende, 3 × 0,5 × 2,6 m (Breite × Tiefe × Höhe).
 * Ursprung: Mitte der Standfläche; lokale X-Achse entlang der Blende.
 * Pro Pavillonausgang eine Instanz außerhalb der 4 m lichten Breite
 * seitlich versetzt platzieren. Platzierung und Drehung übernimmt das Level.
 */
export function createAusgangsblende(variant = 'a') {
  const palette = variant === 'b' ? PALETTES.b : PALETTES.a;
  const group = new THREE.Group();
  group.name = 'Ausgangsblende';

  // Lokaler Kollisionsquader für die Levelintegration (Reihenfolge X, Y, Z).
  group.userData.collider = {
    type: 'box',
    center: [0, HEIGHT / 2, 0],
    size: [WIDTH, HEIGHT, DEPTH],
  };

  const painted = (color) =>
    new THREE.MeshStandardMaterial({ color, roughness: 0.82 });

  const frame = painted(palette.frame);
  const core = painted(palette.core);
  const boards = palette.boards.map(painted);
  const trim = painted(palette.trim);

  function addPart(name, geometry, material, x, y, z) {
    const mesh = new THREE.Mesh(geometry, material);
    mesh.name = name;
    mesh.position.set(x, y, z);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    group.add(mesh);
    return mesh;
  }

  const postWidth = 0.18;
  const railHeight = 0.16;
  const postX = (WIDTH - postWidth) / 2;

  // Die durchgehende Rückwand verhindert Sicht durch die dekorativen Brettfugen.
  addPart(
    'Geschlossene Wand',
    new THREE.BoxGeometry(WIDTH - 2 * postWidth + 0.02, HEIGHT - 0.16, 0.42),
    core,
    0,
    HEIGHT / 2,
    0,
  );

  const postGeometry = new THREE.BoxGeometry(postWidth, HEIGHT, DEPTH);
  addPart('Linker Pfosten', postGeometry, frame, -postX, HEIGHT / 2, 0);
  addPart('Rechter Pfosten', postGeometry, frame, postX, HEIGHT / 2, 0);

  const railGeometry = new THREE.BoxGeometry(WIDTH - 2 * postWidth, railHeight, DEPTH);
  addPart('Sockelriegel', railGeometry, frame, 0, railHeight / 2, 0);
  addPart('Kopfriegel', railGeometry, frame, 0, HEIGHT - railHeight / 2, 0);

  const boardCount = 9;
  const pitch = (WIDTH - 2 * postWidth) / boardCount;
  const boardGeometry = new THREE.BoxGeometry(pitch - 0.012, HEIGHT - 2 * railHeight, 0.024);
  const trimGeometry = new THREE.BoxGeometry(WIDTH - 2 * postWidth, 0.055, 0.03);

  for (const side of [-1, 1]) {
    const face = side < 0 ? 'Nordseite' : 'Südseite';
    for (let i = 0; i < boardCount; i += 1) {
      const x = (i - (boardCount - 1) / 2) * pitch;
      addPart(`${face} – Brett ${i + 1}`, boardGeometry, boards[i % boards.length], x, HEIGHT / 2, side * 0.22);
    }

    addPart(`${face} – untere Zierleiste`, trimGeometry, trim, 0, 0.38, side * 0.235);
    addPart(`${face} – obere Zierleiste`, trimGeometry, trim, 0, HEIGHT - 0.38, side * 0.235);
  }

  return group;
}
