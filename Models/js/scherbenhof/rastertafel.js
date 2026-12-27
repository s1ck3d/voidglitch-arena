// scherbenhof-grid-display.js
import * as THREE from 'three';

export function createScherbenhofGridDisplay(variant = 'a') {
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
