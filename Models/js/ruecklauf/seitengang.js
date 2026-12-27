import * as THREE from 'three';

const WIDTH = 10;
const HEIGHT = 0.15;
const LENGTH = 68;
const STATION_Z = [-24, 0, 24];
const INNER_LINE_SECTIONS = [[-33, -15], [-9, 9], [15, 33]];

/**
 * Erstellt einen bodenbündigen Seitengang.
 * Variante a liegt im Westen bei X = −30, Variante b im Osten bei X = +30.
 */
export function createRuecklaufSeitengang(variant = 'a') {
  const east = variant === 'b';
  const inward = east ? -1 : 1;
  const teamColor = east ? 0xffbd38 : 0x3562ff;

  const group = new THREE.Group();
  group.name = east ? 'Ruecklauf-Seitengang-Ost' : 'Ruecklauf-Seitengang-West';
  group.position.set(east ? 30 : -30, 0, 0);

  // Die Lauffläche bleibt auf Y = 0. Der Tiefenversatz trennt sie
  // beim Rendern vom Hallenboden, ohne die Geometrie anzuheben.
  const surfaceMaterial = new THREE.MeshStandardMaterial({
    color: 0x343d46,
    roughness: 0.95,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -1,
  });

  const floor = new THREE.Mesh(
    new THREE.BoxGeometry(WIDTH, HEIGHT, LENGTH),
    surfaceMaterial,
  );
  floor.name = 'Lauffläche';
  floor.position.y = -HEIGHT / 2;
  floor.receiveShadow = true;
  group.add(floor);

  const markingMaterial = new THREE.MeshStandardMaterial({
    color: teamColor,
    roughness: 0.86,
    polygonOffset: true,
    polygonOffsetFactor: -3,
    polygonOffsetUnits: -3,
  });

  function addMarking(name, geometry, x, z) {
    const marking = new THREE.Mesh(geometry, markingMaterial);
    marking.name = name;
    marking.rotation.x = -Math.PI / 2;
    marking.position.set(x, 0, z);
    marking.receiveShadow = true;
    group.add(marking);
  }

  const lineX = WIDTH / 2 - 0.22;
  addMarking(
    'Äußere Leitlinie',
    new THREE.PlaneGeometry(0.12, LENGTH),
    -inward * lineX,
    0,
  );

  // An den vier Quergängen bleibt die hallenseitige Leitlinie offen.
  const innerLineGeometry = new THREE.PlaneGeometry(0.12, 18);
  for (const [start, end] of INNER_LINE_SECTIONS) {
    addMarking('Innere Leitlinie', innerLineGeometry, inward * lineX, (start + end) / 2);
  }

  const symbol = new THREE.Shape();
  if (east) {
    // Die Dreiecksspitze zeigt von der Ostseite zur Hallenmitte.
    symbol.moveTo(-0.38, 0);
    symbol.lineTo(0.24, -0.34);
    symbol.lineTo(0.24, 0.34);
  } else {
    symbol.moveTo(0, 0.38);
    symbol.lineTo(-0.32, 0);
    symbol.lineTo(0, -0.38);
    symbol.lineTo(0.32, 0);
  }
  symbol.closePath();

  const symbolGeometry = new THREE.ShapeGeometry(symbol);
  for (const [index, z] of STATION_Z.entries()) {
    addMarking(`Stationsmarkierung ${index + 1}`, symbolGeometry, inward * 3.85, z);
  }

  return group;
}
