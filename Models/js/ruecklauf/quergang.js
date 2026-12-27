import * as THREE from 'three';

const LENGTH = 60;
const DEPTH = 6;
const THICKNESS = 0.15;

const PALETTES = new Map([
  ['a', { floor: 0x3b4247, border: 0x292f33, marking: 0xb6c3c9 }],
  ['b', { floor: 0x40474b, border: 0x2d3336, marking: 0xc0c9cd }],
  ['c', { floor: 0x3a4348, border: 0x282f34, marking: 0xb5c5ce }],
  ['d', { floor: 0x42484a, border: 0x2e3335, marking: 0xc2cbcd }],
]);

export function createRuecklaufQuergang(variant = 'a') {
  const palette = PALETTES.get(variant) ?? PALETTES.get('a');
  const group = new THREE.Group();
  group.name = 'RuecklaufQuergang';

  function makeMaterial(color, roughness, depthBias) {
    return new THREE.MeshStandardMaterial({
      color,
      roughness,
      polygonOffset: true,
      polygonOffsetFactor: depthBias,
      polygonOffsetUnits: depthBias,
    });
  }

  // Tiefenbias statt Höhenversatz: Boden und Markierungen bleiben bündig.
  const floorMaterial = makeMaterial(palette.floor, 0.94, -1);
  const borderMaterial = makeMaterial(palette.border, 0.9, -2);
  const markingMaterial = makeMaterial(palette.marking, 0.83, -3);

  const floor = new THREE.Mesh(
    new THREE.BoxGeometry(LENGTH, THICKNESS, DEPTH),
    floorMaterial,
  );
  floor.name = 'Gangboden';
  floor.position.y = -THICKNESS / 2;
  floor.receiveShadow = true;
  group.add(floor);

  function addFlatMesh(name, geometry, material, x, z, angle = 0) {
    const mesh = new THREE.Mesh(geometry, material);
    mesh.name = name;
    mesh.position.set(x, 0, z);
    mesh.rotation.x = -Math.PI / 2;
    mesh.rotateZ(angle);
    mesh.receiveShadow = true;
    group.add(mesh);
  }

  const borderGeometry = new THREE.PlaneGeometry(LENGTH, 0.56);
  const lineGeometry = new THREE.PlaneGeometry(LENGTH, 0.08);

  // Die Innenkanten der Leitlinien lassen mittig 4,52 m frei.
  for (const side of [-1, 1]) {
    addFlatMesh('Randstreifen', borderGeometry, borderMaterial, 0, side * 2.68);
    addFlatMesh('Leitlinie', lineGeometry, markingMaterial, 0, side * 2.3);
  }

  const tickGeometry = new THREE.PlaneGeometry(0.1, 0.3);
  tickGeometry.rotateX(-Math.PI / 2);
  const ticks = new THREE.InstancedMesh(tickGeometry, markingMaterial, 20);
  ticks.name = 'Randmarkierungen';
  ticks.receiveShadow = true;

  const transform = new THREE.Matrix4();
  let index = 0;
  for (const side of [-1, 1]) {
    for (let x = -27; x <= 27; x += 6) {
      transform.makeTranslation(x, 0, side * 2.68);
      ticks.setMatrixAt(index++, transform);
    }
  }
  ticks.instanceMatrix.needsUpdate = true;
  ticks.computeBoundingSphere();
  group.add(ticks);

  const arrowShape = new THREE.Shape();
  arrowShape.moveTo(-0.55, -0.05);
  arrowShape.lineTo(0.15, -0.05);
  arrowShape.lineTo(0.15, -0.2);
  arrowShape.lineTo(0.55, 0);
  arrowShape.lineTo(0.15, 0.2);
  arrowShape.lineTo(0.15, 0.05);
  arrowShape.lineTo(-0.55, 0.05);
  arrowShape.closePath();
  const arrowGeometry = new THREE.ShapeGeometry(arrowShape);

  for (const side of [-1, 1]) {
    for (const x of [-24, -12, 12, 24]) {
      addFlatMesh(
        'Pfeil zum Seitengang',
        arrowGeometry,
        markingMaterial,
        x,
        side * 2.68,
        x < 0 ? Math.PI : 0,
      );
    }
  }

  // Vier Instanzen bei X = 0, Y = 0 und Z = −36, −12, +12, +36 m platzieren.
  return group;
}
