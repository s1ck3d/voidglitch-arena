import * as THREE from 'three';

const TEAMS = {
  west: { name: 'Saphir', color: '#3562FF', symbol: 'diamond', inward: 1 },
  east: { name: 'Safran', color: '#FFBD38', symbol: 'triangle', inward: -1 },
};

const SPAWN_Z = [-12, -7, -2, 2, 7, 12];
const EXITS = [
  { name: 'Nord', x: 5.8, zMin: -11, zMax: -7 },
  { name: 'Süd', x: 4.8, zMin: 6, zMax: 10 },
];

function createSymbolGeometry(symbol) {
  const shape = new THREE.Shape();

  if (symbol === 'diamond') {
    shape.moveTo(0, 0.5);
    shape.lineTo(-0.5, 0);
    shape.lineTo(0, -0.5);
    shape.lineTo(0.5, 0);
  } else if (symbol === 'triangle') {
    shape.moveTo(0, 0.5);
    shape.lineTo(-0.5, -0.4);
    shape.lineTo(0.5, -0.4);
  } else {
    throw new RangeError('Das Teamsymbol muss "diamond" oder "triangle" sein.');
  }

  shape.closePath();
  return new THREE.ShapeGeometry(shape);
}

/**
 * Baustein 03: Startbucht, 12 × 3,5 × 32 m. Lokaler Ursprung auf Hallenboden.
 * 'a' = West/Saphir, 'b' = Ost/Safran. Alternativ:
 * createRuecklaufStartbucht({ side: 'east', color: '#FFBD38', symbol: 'triangle' })
 *
 * Zur Hallenmontage: group.position.fromArray(group.userData.hallPosition).
 * Spawnpunkte, Ausgänge und Kollisionsboxen sind in lokalen Koordinaten angegeben.
 * Die Spawn-Drehung setzt voraus, dass die Vorwärtsachse der Spielfigur −Z ist.
 */
export function createRuecklaufStartbucht(variant = 'a') {
  let options;
  if (variant === 'a' || variant === 'b') {
    options = { side: variant === 'a' ? 'west' : 'east' };
  } else if (variant && typeof variant === 'object') {
    options = variant;
  } else {
    throw new TypeError('Erwartet wird "a", "b" oder ein Optionsobjekt.');
  }

  const side = options.side ?? 'west';
  if (side !== 'west' && side !== 'east') {
    throw new RangeError('Die Teamseite muss "west" oder "east" sein.');
  }

  const team = TEAMS[side];
  const color = new THREE.Color(options.color ?? team.color);
  const symbol = options.symbol ?? team.symbol;
  const symbolGeometry = createSymbolGeometry(symbol);
  const { inward } = team;
  const yaw = -inward * Math.PI / 2;
  const x = (westX) => westX * inward;

  const group = new THREE.Group();
  group.name = `Rücklauf – Startbucht ${team.name}`;
  group.userData = {
    side,
    color: `#${color.getHexString()}`,
    symbol,
    dimensions: [12, 3.5, 32],
    hallPosition: [x(-48), 0, 0],
    spawnPoints: [],
    exits: [],
    colliders: [],
  };

  const wallMaterial = new THREE.MeshStandardMaterial({
    color: '#34404B', roughness: 0.84, metalness: 0.14,
  });
  const frameMaterial = new THREE.MeshStandardMaterial({
    color: '#1F2932', roughness: 0.72, metalness: 0.25,
  });
  const teamMaterial = new THREE.MeshBasicMaterial({ color, toneMapped: false });
  const ringMaterial = new THREE.MeshBasicMaterial({
    color: '#E2E8ED', toneMapped: false,
  });

  function addBox(name, xMin, xMax, yMin, yMax, zMin, zMax, material, solid = true) {
    const size = [xMax - xMin, yMax - yMin, zMax - zMin];
    const center = [
      x((xMin + xMax) / 2),
      (yMin + yMax) / 2,
      (zMin + zMax) / 2,
    ];
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(...size), material);
    mesh.name = name;
    mesh.position.fromArray(center);
    mesh.castShadow = solid;
    mesh.receiveShadow = solid;
    group.add(mesh);

    if (solid) group.userData.colliders.push({ name, center, size });
  }

  function addFloorMark(name, geometry, material, westX, y, z, scale = 1) {
    const mesh = new THREE.Mesh(geometry, material);
    mesh.name = name;
    mesh.position.set(x(westX), y, z);
    mesh.rotation.set(-Math.PI / 2, yaw, 0, 'YXZ');
    mesh.scale.setScalar(scale);
    group.add(mesh);
  }

  // Die Halle liefert den Boden. Die Bucht fügt nur flache Markierungen hinzu.
  addBox('Rückwand', -6, -5.6, 0, 3.5, -16, 16, wallMaterial);
  addBox('Stirnwand Nord', -5.6, 6, 0, 3.5, -16, -15.6, wallMaterial);
  addBox('Stirnwand Süd', -5.6, 5, 0, 3.5, 15.6, 16, wallMaterial);

  // Der südliche Ausgang liegt einen Meter hinter dem nördlichen.
  addBox('Frontwand Nord außen', 5.6, 6, 0, 3.5, -15.6, -11, wallMaterial);
  addBox('Frontwand Nord innen', 5.6, 6, 0, 3.5, -7, -0.2, wallMaterial);
  addBox('Frontwand Versatz', 4.6, 6, 0, 3.5, -0.2, 0.2, wallMaterial);
  addBox('Frontwand Süd innen', 4.6, 5, 0, 3.5, 0.2, 6, wallMaterial);
  addBox('Frontwand Süd außen', 4.6, 5, 0, 3.5, 10, 15.6, wallMaterial);

  const laneGeometry = new THREE.PlaneGeometry(0.16, 1.2);
  for (const exit of EXITS) {
    const z = (exit.zMin + exit.zMax) / 2;
    addBox(`Sturz ${exit.name}`, exit.x - 0.2, exit.x + 0.2,
      2.9, 3.5, exit.zMin, exit.zMax, frameMaterial);
    addBox(`Teamstreifen ${exit.name}`, exit.x - 0.21, exit.x - 0.2,
      3.12, 3.28, exit.zMin + 0.15, exit.zMax - 0.15, teamMaterial, false);

    for (const offset of [-1.75, 1.75]) {
      addFloorMark(`Leitlinie ${exit.name}`, laneGeometry, teamMaterial,
        exit.x - 0.65, 0.008, z + offset);
    }
    addFloorMark(`Teamsymbol Ausgang ${exit.name}`, symbolGeometry, teamMaterial,
      exit.x - 1.25, 0.009, z, 0.7);

    group.userData.exits.push({
      name: exit.name,
      position: [x(exit.x), 0, z],
      direction: [inward, 0, 0],
      width: exit.zMax - exit.zMin,
      clearHeight: 2.9,
    });
  }

  addBox('Tafel an der Rückwand', -5.6, -5.48, 1.38, 3.12, -1.35, 1.35,
    frameMaterial, false);
  const emblem = new THREE.Mesh(symbolGeometry, teamMaterial);
  emblem.name = `Wandzeichen ${team.name}`;
  emblem.position.set(x(-5.475), 2.25, 0);
  emblem.rotation.y = inward * Math.PI / 2;
  emblem.scale.setScalar(1.25);
  group.add(emblem);

  const ringGeometry = new THREE.RingGeometry(0.57, 0.63, 32);
  SPAWN_Z.forEach((z, index) => {
    const name = `Spawn ${String(index + 1).padStart(2, '0')}`;
    const position = [x(-1), 0, z];
    const point = new THREE.Object3D();
    point.name = name;
    point.position.fromArray(position);
    point.rotation.y = yaw;
    group.add(point);

    addFloorMark(`${name} – Ring`, ringGeometry, ringMaterial, -1, 0.008, z);
    addFloorMark(`${name} – Teamsymbol`, symbolGeometry, teamMaterial,
      -1, 0.009, z, 0.72);

    group.userData.spawnPoints.push({ name, position, yaw });
  });

  return group;
}
