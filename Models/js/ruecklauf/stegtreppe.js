import * as THREE from 'three';

const WIDTH = 4;
const HEIGHT = 4;
const LENGTH = 10;
const STEP_COUNT = 20;
const STEP_RISE = HEIGHT / STEP_COUNT;
const STEP_RUN = LENGTH / STEP_COUNT;

function createStairGeometry() {
  const profile = new THREE.Shape();
  const start = -LENGTH / 2;

  profile.moveTo(start, 0);

  for (let step = 0; step < STEP_COUNT; step += 1) {
    const z = start + step * STEP_RUN;
    const y = (step + 1) * STEP_RISE;
    profile.lineTo(z, y);
    profile.lineTo(start + (step + 1) * STEP_RUN, y);
  }

  profile.lineTo(LENGTH / 2, 0);
  profile.closePath();

  const geometry = new THREE.ExtrudeGeometry(profile, {
    depth: WIDTH,
    bevelEnabled: false,
  });

  // Profilkoordinaten auf Z/Y abbilden und die Extrusion auf X zentrieren.
  geometry.rotateY(-Math.PI / 2);
  geometry.translate(WIDTH / 2, 0, 0);
  return geometry;
}

function createRampGeometry() {
  const x = WIDTH / 2;
  const z = LENGTH / 2;
  const geometry = new THREE.BufferGeometry();

  geometry.setAttribute(
    'position',
    new THREE.Float32BufferAttribute([
      -x, 0, -z,
       x, 0, -z,
      -x, HEIGHT, z,
       x, HEIGHT, z,
      -x, 0, z,
       x, 0, z,
    ], 3),
  );

  // Geschlossener Keil mit nach außen gerichteten Flächen.
  geometry.setIndex([
    0, 2, 1, 1, 2, 3, // Lauffläche
    0, 1, 4, 1, 5, 4, // Unterseite
    4, 5, 2, 5, 3, 2, // Stirnseite am Wartungssteg
    0, 4, 2,          // Linke Seite
    1, 3, 5,          // Rechte Seite
  ]);
  geometry.computeBoundingBox();
  geometry.computeBoundingSphere();

  return geometry;
}

export function createRuecklaufStegtreppe(variant = 'a') {
  const stair = new THREE.Group();
  stair.name = 'RuecklaufStegtreppe';

  // a: Nordtreppe, Mittelpunkt bei Z = −34 m, Aufstieg nach +Z.
  // b: Südtreppe, Mittelpunkt bei Z = +34 m, Aufstieg nach −Z.
  // Die Platzierung in der Halle übernimmt der Aufrufer.
  if (variant === 'b') {
    stair.rotation.y = Math.PI;
  }

  const visuals = new THREE.Group();
  visuals.name = 'SichtbareStufen';
  visuals.userData.collidable = false;
  stair.add(visuals);

  const sideMaterial = new THREE.MeshStandardMaterial({
    color: 0x303a42,
    metalness: 0.45,
    roughness: 0.7,
  });
  const stepMaterial = new THREE.MeshStandardMaterial({
    color: 0x56616a,
    metalness: 0.35,
    roughness: 0.75,
  });
  const stripeMaterial = new THREE.MeshStandardMaterial({
    color: 0xd6d8cd,
    roughness: 0.92,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -1,
  });

  const steps = new THREE.Mesh(createStairGeometry(), [
    sideMaterial,
    stepMaterial,
  ]);
  steps.name = 'Treppenkörper';
  steps.userData.collidable = false;
  steps.castShadow = true;
  steps.receiveShadow = true;
  visuals.add(steps);

  const stripeGeometry = new THREE.PlaneGeometry(WIDTH - 0.24, 0.07);
  stripeGeometry.rotateX(-Math.PI / 2);

  for (let step = 0; step < STEP_COUNT; step += 1) {
    const stripe = new THREE.Mesh(stripeGeometry, stripeMaterial);
    stripe.name = `Stufenkante-${step + 1}`;
    stripe.position.set(
      0,
      (step + 1) * STEP_RISE,
      -LENGTH / 2 + step * STEP_RUN + 0.07,
    );
    stripe.userData.collidable = false;
    stripe.receiveShadow = true;
    visuals.add(stripe);
  }

  // Nur dieses Mesh als statischen Collider registrieren. Die Rampe liegt
  // unter den Tritten und schließt am Steg bündig auf Y = +4 m an.
  const ramp = new THREE.Mesh(
    createRampGeometry(),
    new THREE.MeshBasicMaterial({ visible: false }),
  );
  ramp.name = 'Kollisionsrampe';
  ramp.userData.collidable = true;
  ramp.userData.walkable = true;
  ramp.userData.static = true;
  stair.add(ramp);

  stair.userData.colliderName = ramp.name;
  return stair;
}
