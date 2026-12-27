// tiefbecken-lane-stripe.js
import * as THREE from 'three';

export function createTiefbeckenLaneStripe(variant = 'a') {
  const width = 4;
  const height = 0.02;
  const depth = 0.3;
  const stripe = new THREE.Group();
  stripe.name = 'Tiefbecken-Bahnenstreifen';
  stripe.userData.collidable = false;

  const material = new THREE.MeshStandardMaterial({
    color: 0x17191b,
    roughness: 0.85,
  });

  // X folgt der Bahn; die Unterkante liegt bei y = 0.
  function addSegment(length, thickness, x) {
    const mesh = new THREE.Mesh(
      new THREE.BoxGeometry(length, height, thickness),
      material,
    );
    mesh.position.set(x, height / 2, 0);
    mesh.receiveShadow = true;
    mesh.userData.collidable = false;
    stripe.add(mesh);
  }

  if (variant === 'b') {
    // Der Querbalken sitzt am +X-Ende, innerhalb der Außenmaße.
    const capLength = 0.1;
    addSegment(width - capLength, 0.1, -capLength / 2);
    addSegment(capLength, depth, (width - capLength) / 2);
  } else {
    addSegment(width, depth, 0);
  }

  return stripe;
}
