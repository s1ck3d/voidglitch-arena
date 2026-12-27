// scherbenhof-spawn-screen.js
import * as THREE from 'three';

export function createScherbenhofSpawnScreen(variant = 'a') {
  const isEast = variant === 'b';
  const width = 8;
  const height = 2.8;
  const depth = 0.60;

  // Ursprung: Mitte der Unterkante. Im Level bei x = ±22, y = 0.20, z = 0 platzieren.
  const root = new THREE.Group();
  root.name = 'ScherbenhofSpawnScreen';

  // Die geschlossene Blende verläuft von z = −4 bis +4.
  // Die beiden Ausgänge liegen jenseits der Enden, nicht in der Wand.
  const screen = new THREE.Group();
  screen.rotation.y = Math.PI / 2;
  root.add(screen);

  const wall = new THREE.Mesh(
    new THREE.BoxGeometry(width, height, depth),
    new THREE.MeshStandardMaterial({ color: 0xeee6d4, roughness: 0.94 }),
  );
  wall.name = 'SpawnScreenWall';
  wall.position.y = height / 2;
  wall.castShadow = true;
  wall.receiveShadow = true;
  screen.add(wall);

  // Bündige Keramikauflagen verändern die Außenmaße der Blende nicht.
  function ceramic(color, roughness) {
    return new THREE.MeshStandardMaterial({
      color,
      roughness,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -1,
    });
  }

  const plinthGeometry = new THREE.PlaneGeometry(7.84, 0.30);
  const trimGeometry = new THREE.PlaneGeometry(7.84, 0.09);
  const plinthMaterial = ceramic(0xaf6348, 0.88);
  const trimMaterial = ceramic(0xb78a47, 0.66);
  const emblemMaterial = ceramic(isEast ? 0xef6256 : 0x2446bd, 0.43);

  const emblem = new THREE.Shape();
  if (isEast) {
    emblem.moveTo(-0.40, -0.40);
    emblem.lineTo(0.40, -0.40);
    emblem.lineTo(0.40, 0.40);
    emblem.lineTo(-0.40, 0.40);
  } else {
    emblem.moveTo(-0.56, -0.32);
    emblem.lineTo(0.56, -0.32);
    emblem.lineTo(0, 0.65);
  }
  emblem.closePath();
  const emblemGeometry = new THREE.ShapeGeometry(emblem);

  for (const side of [-1, 1]) {
    const face = new THREE.Group();
    face.position.z = side * depth / 2;
    if (side < 0) face.rotation.y = Math.PI;

    const plinth = new THREE.Mesh(plinthGeometry, plinthMaterial);
    plinth.position.y = 0.19;

    const trim = new THREE.Mesh(trimGeometry, trimMaterial);
    trim.position.y = 2.65;

    const badge = new THREE.Mesh(emblemGeometry, emblemMaterial);
    badge.position.y = 1.53;

    face.add(plinth, trim, badge);
    screen.add(face);
  }

  return root;
}
