// siegbank-galerietreppe.js
import * as THREE from 'three';

const WIDTH = 5;
const DEPTH = 12;
const HEIGHT = 3;
const STEP_COUNT = 24;

const HALF_WIDTH = WIDTH / 2;
const HALF_DEPTH = DEPTH / 2;
const TREAD_DEPTH = DEPTH / STEP_COUNT;
const RISER_HEIGHT = HEIGHT / STEP_COUNT;

export function createSiegbankGalerietreppe(variant = 'a') {
  const group = new THREE.Group();
  group.name = 'siegbank-galerietreppe';
  group.userData.variant = variant;

  // Lokaler Fußpunkt: y = 0 bei z = -6. Galerieanschluss: y = 3 bei z = +6.
  // Für das gegenüberliegende Galerieende die Instanz um π um Y drehen.
  const profile = new THREE.Shape();
  profile.moveTo(-HALF_DEPTH, 0);

  for (let i = 0; i < STEP_COUNT; i += 1) {
    const front = -HALF_DEPTH + i * TREAD_DEPTH;
    const back = -HALF_DEPTH + (i + 1) * TREAD_DEPTH;
    const top = (i + 1) * RISER_HEIGHT;
    profile.lineTo(front, top);
    profile.lineTo(back, top);
  }

  profile.lineTo(HALF_DEPTH, 0);
  profile.closePath();

  const stairGeometry = new THREE.ExtrudeGeometry(profile, {
    depth: WIDTH,
    bevelEnabled: false,
    steps: 1,
  });
  // Profil-X wird zu Welt-Z; die Extrusion reicht von x = +2,5 bis -2,5.
  stairGeometry.rotateY(-Math.PI / 2);
  stairGeometry.translate(HALF_WIDTH, 0, 0);

  const cheekMaterial = new THREE.MeshStandardMaterial({
    color: variant === 'b' ? 0x302e2b : 0x423e38,
    roughness: 0.82,
  });
  const terrazzoMaterial = new THREE.MeshStandardMaterial({
    color: variant === 'b' ? 0x88827a : 0xa39a8b,
    roughness: 0.72,
  });

  const stairs = new THREE.Mesh(stairGeometry, [cheekMaterial, terrazzoMaterial]);
  stairs.name = 'Sichtstufen';
  stairs.castShadow = true;
  stairs.receiveShadow = true;
  group.add(stairs);

  const inlayGeometry = new THREE.PlaneGeometry(WIDTH - 0.20, 0.035);
  inlayGeometry.rotateX(-Math.PI / 2);
  const brassMaterial = new THREE.MeshStandardMaterial({
    color: 0x98763d,
    metalness: 0.7,
    roughness: 0.38,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -1,
  });
  const inlays = new THREE.InstancedMesh(inlayGeometry, brassMaterial, STEP_COUNT);
  inlays.name = 'Messingeinlagen';
  inlays.receiveShadow = true;

  const transform = new THREE.Matrix4();
  for (let i = 0; i < STEP_COUNT; i += 1) {
    transform.makeTranslation(
      0,
      (i + 1) * RISER_HEIGHT,
      -HALF_DEPTH + i * TREAD_DEPTH + 0.055,
    );
    inlays.setMatrixAt(i, transform);
  }
  inlays.instanceMatrix.needsUpdate = true;
  inlays.computeBoundingSphere();
  group.add(inlays);

  const vertices = [
    [-HALF_WIDTH, 0, -HALF_DEPTH],
    [ HALF_WIDTH, 0, -HALF_DEPTH],
    [-HALF_WIDTH, 0,  HALF_DEPTH],
    [ HALF_WIDTH, 0,  HALF_DEPTH],
    [-HALF_WIDTH, HEIGHT, HALF_DEPTH],
    [ HALF_WIDTH, HEIGHT, HALF_DEPTH],
  ];

  const rampGeometry = new THREE.BufferGeometry();
  rampGeometry.setAttribute(
    'position',
    new THREE.Float32BufferAttribute(vertices.flat(), 3),
  );
  rampGeometry.setIndex([
    0, 1, 3, 0, 3, 2, // Unterseite
    0, 4, 5, 0, 5, 1, // Durchgehende Lauffläche
    0, 2, 4,          // Linke Seite
    1, 5, 3,          // Rechte Seite
    2, 3, 5, 2, 5, 4, // Stirnseite am Galerieanschluss
  ]);
  rampGeometry.computeVertexNormals();

  const ramp = new THREE.Mesh(rampGeometry, new THREE.MeshBasicMaterial());
  ramp.name = 'Rampenkollision';
  ramp.visible = false;
  group.add(ramp);

  // Für die Physik nur diese lokale Hülle mit der Welttransformation der
  // Gruppe registrieren; die sichtbaren Stufen und Einlagen sind keine Collider.
  group.userData.colliders = [
    { type: 'convex', meshName: ramp.name, vertices },
  ];

  return group;
}
