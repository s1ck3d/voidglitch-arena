import * as THREE from 'three';

const LENGTH = 64;
const WIDTH = 6;
const DECK_DEPTH = 0.5;
const DECK_Y = 4;
const TERRACE_Z = 22;
const BRIDGE_X = 18;
const BRIDGE_WIDTH = 5;
const RAMP_WIDTH = 4;
const POST_SIZE = 0.14;
const RAIL_HEIGHT = 1.1;

export function createSchneekehreTerrasse(variant = 'a') {
  const south = variant === 'b';
  const terrace = new THREE.Group();
  terrace.name = `Schneekehre-Terrasse-${south ? 'b' : 'a'}`;
  terrace.position.set(0, DECK_Y, south ? TERRACE_Z : -TERRACE_Z);
  if (south) terrace.rotation.y = Math.PI;

  const timber = new THREE.MeshStandardMaterial({
    color: 0x574034,
    roughness: 0.93,
  });
  const floor = new THREE.MeshStandardMaterial({
    color: 0x675044,
    roughness: 0.96,
  });
  const railing = new THREE.MeshStandardMaterial({
    color: 0x77543d,
    roughness: 0.88,
  });
  const snow = new THREE.MeshStandardMaterial({
    color: 0xe4eff6,
    roughness: 0.96,
  });

  const cube = new THREE.BoxGeometry(1, 1, 1);

  function box(parent, name, material, width, height, depth, x, y, z) {
    const mesh = new THREE.Mesh(cube, material);
    mesh.name = name;
    mesh.scale.set(width, height, depth);
    mesh.position.set(x, y, z);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    parent.add(mesh);
    return mesh;
  }

  // Lokales Y = 0 ist die durchgehende Lauffläche auf Welt-Y = 4.
  const deck = box(
    terrace, 'Terrassendeck',
    [timber, timber, floor, timber, timber, timber],
    LENGTH, DECK_DEPTH, WIDTH, 0, -DECK_DEPTH / 2, 0,
  );
  deck.userData.walkable = true;

  // Die Dielenfugen sind rein visuell; die Lauffläche bleibt geschlossen.
  const plankGeometry = new THREE.PlaneGeometry(1, 1);
  plankGeometry.rotateX(-Math.PI / 2);
  const plankMaterial = new THREE.MeshStandardMaterial({
    roughness: 0.94,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -1,
  });
  const tones = [0x8a6a52, 0x917057, 0x96765d, 0x82644f, 0x9b7b63]
    .map((color) => new THREE.Color(color));
  const rows = 20;
  const rowWidth = WIDTH / rows;
  const plankLength = 4;
  const seam = 0.012;
  const planks = [];

  for (let row = 0; row < rows; row++) {
    const z = -WIDTH / 2 + (row + 0.5) * rowWidth;
    let start = -LENGTH / 2;
    let index = 0;
    let span = row % 2 === 0 ? plankLength : plankLength / 2;

    while (start < LENGTH / 2) {
      const end = Math.min(start + span, LENGTH / 2);
      planks.push({
        x: (start + end) / 2,
        z,
        length: end - start - seam,
        tone: tones[(row * 3 + index * 2) % tones.length],
      });
      start = end;
      span = plankLength;
      index++;
    }
  }

  const boards = new THREE.InstancedMesh(plankGeometry, plankMaterial, planks.length);
  boards.name = 'Dielenoptik';
  boards.receiveShadow = true;
  const matrix = new THREE.Matrix4();

  planks.forEach(({ x, z, length, tone }, index) => {
    matrix.makeScale(length, 1, rowWidth - seam);
    matrix.setPosition(x, 0, z);
    boards.setMatrixAt(index, matrix);
    boards.setColorAt(index, tone);
  });

  boards.instanceMatrix.needsUpdate = true;
  boards.instanceColor.needsUpdate = true;
  terrace.add(boards);

  function addRail(name, x, z, length, across = false) {
    const rail = new THREE.Group();
    rail.name = name;
    rail.position.set(x, 0, z);
    if (across) rail.rotation.y = Math.PI / 2;
    terrace.add(rail);

    const postSpan = length - POST_SIZE;
    const bays = Math.max(1, Math.ceil(postSpan / 2.4));

    for (let i = 0; i <= bays; i++) {
      const postX = postSpan * (i / bays - 0.5);
      box(rail, 'Pfosten', timber,
        POST_SIZE, RAIL_HEIGHT, POST_SIZE, postX, RAIL_HEIGHT / 2, 0);
    }

    box(rail, 'Unterholm', railing, length, 0.12, 0.10, 0, 0.46, 0);
    box(rail, 'Handlauf', railing, length, 0.14, POST_SIZE,
      0, RAIL_HEIGHT - 0.07, 0);
    box(rail, 'Schneeauflage', snow, length - 0.04, 0.03, POST_SIZE - 0.02,
      0, RAIL_HEIGHT + 0.015, 0);
  }

  const halfLength = LENGTH / 2;
  const halfWidth = WIDTH / 2;
  const sideZ = halfWidth - POST_SIZE / 2;
  addRail('Außengeländer', 0, -sideZ, LENGTH);

  // Zwei je 5 m breite Öffnungen auf der zur Dorfstraße gerichteten Seite.
  const halfBridge = BRIDGE_WIDTH / 2;
  const innerSections = [
    [-halfLength, -BRIDGE_X - halfBridge],
    [-BRIDGE_X + halfBridge, BRIDGE_X - halfBridge],
    [BRIDGE_X + halfBridge, halfLength],
  ];

  innerSections.forEach(([start, end], index) => {
    addRail(`Innengeländer-${index + 1}`, (start + end) / 2, sideZ, end - start);
  });

  // An beiden Stirnseiten bleiben die mittleren 4 m für die Rampen frei.
  const halfRamp = RAMP_WIDTH / 2;
  const endRailLength = halfWidth - POST_SIZE - halfRamp;
  const endRailZ = halfRamp + endRailLength / 2;

  for (const end of [-1, 1]) {
    for (const side of [-1, 1]) {
      addRail(`Stirngeländer-${end}-${side}`,
        end * (halfLength - POST_SIZE / 2), side * endRailZ, endRailLength, true);
    }
  }

  return terrace;
}
