import * as THREE from 'three';

const STATIONS = ['W', 'M', 'O'];

const PALETTES = {
  a: {
    case: 0x282320,
    frame: 0xad824b,
    trim: 0xd8b980,
    face: 0x101112,
    slot: 0x232321,
    edge: 0x62513a,
    symbol: 0xf7e8c7,
  },
  b: {
    case: 0x242628,
    frame: 0x8f7857,
    trim: 0xc4a97a,
    face: 0x101214,
    slot: 0x222426,
    edge: 0x5c5346,
    symbol: 0xf7e8c7,
  },
};

const LETTER_PATHS = {
  W: [[-0.09, 0.077], [-0.05, -0.077], [0, 0.008], [0.05, -0.077], [0.09, 0.077]],
  M: [[-0.08, -0.077], [-0.08, 0.077], [0, -0.012], [0.08, 0.077], [0.08, -0.077]],
  O: [
    [-0.08, -0.045], [-0.08, 0.045], [-0.048, 0.077], [0.048, 0.077],
    [0.08, 0.045], [0.08, -0.045], [0.048, -0.077], [-0.048, -0.077],
    [-0.08, -0.045],
  ],
};

function ignoreRaycast() {}

function strokeGeometry(path, width) {
  const half = width / 2;
  const shapes = [];

  for (let i = 1; i < path.length; i += 1) {
    const [x0, y0] = path[i - 1];
    const [x1, y1] = path[i];
    const length = Math.hypot(x1 - x0, y1 - y0);
    const ux = ((x1 - x0) / length) * half;
    const uy = ((y1 - y0) / length) * half;
    const nx = -uy;
    const ny = ux;
    const shape = new THREE.Shape();

    shape.moveTo(x0 - ux + nx, y0 - uy + ny);
    shape.lineTo(x0 - ux - nx, y0 - uy - ny);
    shape.lineTo(x1 + ux - nx, y1 + uy - ny);
    shape.lineTo(x1 + ux + nx, y1 + uy + ny);
    shape.closePath();
    shapes.push(shape);
  }

  return new THREE.ShapeGeometry(shapes);
}

/**
 * Ablauftafel für ein Foyer, 4 × 0,4 × 1,4 m (X × Z × Y).
 * Der Ursprung liegt mittig an der Unterkante; die Vorderseite zeigt nach +Z.
 * Beim Folgenwechsel auf beiden Instanzen setSequence(['W', 'M', 'O']) mit
 * der tatsächlich aktiven Folge aufrufen. Die Tafel erfasst keinen Fortschritt.
 */
export function createSiegbankAblauftafel(variant = 'a') {
  const style = variant === 'b' ? 'b' : 'a';
  const colors = PALETTES[style];
  const board = new THREE.Group();
  board.name = 'Siegelbank · Ablauftafel';
  board.userData.variant = style;
  board.userData.collidable = false;

  const housing = new THREE.Group();
  housing.position.y = 0.7;
  board.add(housing);

  const materials = {
    case: new THREE.MeshStandardMaterial({
      color: colors.case, metalness: 0.18, roughness: 0.68,
    }),
    frame: new THREE.MeshStandardMaterial({
      color: colors.frame, metalness: 0.58, roughness: 0.4,
    }),
    trim: new THREE.MeshBasicMaterial({ color: colors.trim }),
    face: new THREE.MeshBasicMaterial({ color: colors.face }),
    slot: new THREE.MeshBasicMaterial({ color: colors.slot }),
    edge: new THREE.MeshBasicMaterial({ color: colors.edge }),
    symbol: new THREE.MeshBasicMaterial({ color: colors.symbol }),
  };

  const unitBox = new THREE.BoxGeometry(1, 1, 1);
  const unitPlane = new THREE.PlaneGeometry(1, 1);
  const radius = 0.23;
  const diamond = new THREE.PlaneGeometry(radius * Math.SQRT2, radius * Math.SQRT2);
  diamond.rotateZ(Math.PI / 4);

  const symbols = {
    W: new THREE.CircleGeometry(radius, 48),
    M: diamond,
    O: new THREE.CircleGeometry(radius, 6),
  };
  const letters = Object.fromEntries(
    STATIONS.map((id) => [id, strokeGeometry(LETTER_PATHS[id], 0.023)]),
  );
  const arrow = strokeGeometry(
    [[-0.043, 0.075], [0.037, 0], [-0.043, -0.075]],
    0.028,
  );

  function addMesh(parent, name, geometry, material, x, y, z) {
    const mesh = new THREE.Mesh(geometry, material);
    mesh.name = name;
    mesh.position.set(x, y, z);
    mesh.raycast = ignoreRaycast;
    parent.add(mesh);
    return mesh;
  }

  function box(name, x, y, width, height, depth, material) {
    const mesh = addMesh(housing, name, unitBox, material, x, y, 0);
    mesh.scale.set(width, height, depth);
    return mesh;
  }

  function panel(parent, name, x, y, z, width, height, material) {
    const mesh = addMesh(parent, name, unitPlane, material, x, y, z);
    mesh.scale.set(width, height, 1);
    return mesh;
  }

  box('Gehäuse', 0, 0, 3.84, 1.24, 0.34, materials.case);
  box('Messingrahmen oben', 0, 0.66, 4, 0.08, 0.4, materials.frame);
  box('Messingrahmen unten', 0, -0.66, 4, 0.08, 0.4, materials.frame);
  box('Messingrahmen links', -1.96, 0, 0.08, 1.24, 0.4, materials.frame);
  box('Messingrahmen rechts', 1.96, 0, 0.08, 1.24, 0.4, materials.frame);

  function createFace(name, rotation) {
    const face = new THREE.Group();
    face.name = name;
    face.rotation.y = rotation;
    housing.add(face);

    panel(face, 'Schwarze Tafelfläche', 0, 0, 0.171, 3.84, 1.24, materials.face);

    for (const side of [-1, 1]) {
      panel(face, 'Messinglinie', 0, side * 0.514, 0.179, 3.56, 0.013, materials.trim);
      panel(face, 'Zierlinie', 0, side * 0.555, 0.179, 3.72, 0.008, materials.edge);
      panel(face, 'Randstreifen', side * 1.745, 0, 0.18, 0.025, 0.79, materials.trim);
      panel(face, 'Äußerer Randstreifen', side * 1.816, 0, 0.18, 0.015, 0.9, materials.edge);
      addMesh(face, 'Leserichtung', arrow, materials.trim, side * 0.57, 0.085, 0.189);
    }

    return [-1.14, 0, 1.14].map((x, index) => {
      const slot = new THREE.Group();
      slot.name = `Folgenplatz ${index + 1}`;
      slot.position.x = x;
      face.add(slot);

      panel(slot, 'Feldrahmen', 0, 0, 0.18, 0.87, 0.88, materials.edge);
      panel(slot, 'Feld', 0, 0, 0.183, 0.837, 0.847, materials.slot);
      panel(slot, 'Trennlinie', 0, -0.17, 0.187, 0.47, 0.009, materials.trim);

      const symbol = addMesh(
        slot, 'Stationszeichen', symbols.W, materials.symbol, 0, 0.115, 0.192,
      );
      const label = addMesh(
        slot, 'Stationskürzel', letters.W, materials.symbol, 0, -0.291, 0.192,
      );
      return { symbol, label };
    });
  }

  const faces = [
    createFace('Vorderseite', 0),
    createFace('Rückseite', Math.PI),
  ];

  board.setSequence = function setSequence(sequence) {
    if (
      !Array.isArray(sequence) ||
      sequence.length !== STATIONS.length ||
      !STATIONS.every((id) => sequence.includes(id))
    ) {
      throw new TypeError('Die Siegelfolge muss W, M und O genau einmal enthalten.');
    }

    for (const slots of faces) {
      for (let i = 0; i < slots.length; i += 1) {
        const id = sequence[i];
        slots[i].symbol.geometry = symbols[id];
        slots[i].label.geometry = letters[id];
      }
    }

    board.userData.sequence = sequence.slice();
    return board;
  };

  return board.setSequence(STATIONS);
}
