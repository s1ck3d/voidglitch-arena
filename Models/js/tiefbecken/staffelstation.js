// tiefbecken-relay-station.js
import * as THREE from 'three';

export function createTiefbeckenRelayStation(variant = 'a') {
  const isSquare = variant === 'b';
  const teamColor = isSquare ? 0xb8ed35 : 0xe32991;
  const segments = 64;

  const station = new THREE.Group();
  station.name = 'Tiefbecken-Staffelstation';
  station.userData.collidable = false;

  const petrol = new THREE.MeshStandardMaterial({
    color: 0x123b40,
    roughness: 0.85,
  });
  const porcelain = new THREE.MeshStandardMaterial({
    color: 0xeee9df,
    roughness: 0.75,
  });
  const enamel = new THREE.MeshStandardMaterial({
    color: teamColor,
    roughness: 0.6,
  });

  // Bodenanker bei y = 0; Gesamtmaß: 2,4 × 0,02 × 2,4 m.
  const base = new THREE.Mesh(
    new THREE.CylinderGeometry(1.2, 1.2, 0.018, segments),
    petrol,
  );
  base.position.y = 0.009;
  base.receiveShadow = true;
  station.add(base);

  function addMarking(geometry, material) {
    const marking = new THREE.Mesh(geometry, material);
    marking.rotation.x = -Math.PI / 2;
    marking.position.y = 0.02;
    marking.receiveShadow = true;
    station.add(marking);
  }

  addMarking(new THREE.RingGeometry(1.07, 1.13, segments), porcelain);
  addMarking(new THREE.RingGeometry(0.96, 0.99, segments), enamel);

  const emblem = new THREE.Shape();
  if (isSquare) {
    emblem.moveTo(-0.45, -0.45);
    emblem.lineTo(0.45, -0.45);
    emblem.lineTo(0.45, 0.45);
    emblem.lineTo(-0.45, 0.45);
  } else {
    emblem.moveTo(-0.55, -0.32);
    emblem.lineTo(0.55, -0.32);
    emblem.lineTo(0, 0.63);
  }
  emblem.closePath();
  addMarking(new THREE.ShapeGeometry(emblem), enamel);

  return station;
}
