import * as THREE from 'three';

// schneekehre-spawnmarker.js
// a–d: Westchalet; e–h: Ostchalet. Jeweils von Nord nach Süd.
const SPAWNS = new Map([
  ['a', ['west', -5]],
  ['b', ['west', -2]],
  ['c', ['west', 2]],
  ['d', ['west', 5]],
  ['e', ['ost', -5]],
  ['f', ['ost', -2]],
  ['g', ['ost', 2]],
  ['h', ['ost', 5]],
]);

const TEAMS = {
  west: { x: -42, color: 0x2457c5 },
  ost: { x: 42, color: 0xe85b38 },
};

const MARKER_HEIGHT = 0.02;

function polygon(points) {
  const shape = new THREE.Shape();
  shape.moveTo(...points[0]);
  for (const point of points.slice(1)) {
    shape.lineTo(...point);
  }
  shape.closePath();
  return shape;
}

function createTeamSymbol(team) {
  if (team === 'ost') {
    return [polygon([[0, 0.28], [0.20, 0], [0, -0.28], [-0.20, 0]])];
  }

  return [-0.13, 0.13].map((y) => polygon([
    [-0.24, y - 0.07],
    [0, y + 0.12],
    [0.24, y - 0.07],
    [0.17, y - 0.13],
    [0, y],
    [-0.17, y - 0.13],
  ]));
}

export function createSchneekehreSpawnmarker(variant = 'a') {
  const spawn = SPAWNS.get(variant);
  if (!spawn) {
    throw new RangeError('Unbekannte Spawnmarker-Variante. Erlaubt sind a bis h.');
  }

  const [team, z] = spawn;
  const { x, color } = TEAMS[team];
  const facesNorth = z < 0;

  // Der Gruppenursprung ist die Spawnposition; lokales −Z ist vorwärts.
  const marker = new THREE.Group();
  marker.name = `schneekehre-spawnmarker-${variant}`;
  marker.position.set(x, 0, z);
  marker.rotation.y = facesNorth ? 0 : Math.PI;
  marker.userData = {
    type: 'spawnmarker',
    variant,
    team,
    exit: facesNorth ? 'nord' : 'sued',
    collidable: false,
  };

  // Nur für die Editoransicht: marker.visible = true.
  marker.visible = false;

  const plate = new THREE.Mesh(
    new THREE.BoxGeometry(1, MARKER_HEIGHT, 1),
    new THREE.MeshBasicMaterial({ color }),
  );
  plate.position.y = MARKER_HEIGHT / 2;
  marker.add(plate);

  const symbol = new THREE.Mesh(
    new THREE.ShapeGeometry(createTeamSymbol(team)),
    new THREE.MeshBasicMaterial({
      color: 0xffffff,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -1,
    }),
  );
  symbol.rotation.x = -Math.PI / 2;
  symbol.position.y = MARKER_HEIGHT;
  marker.add(symbol);

  return marker;
}
