// tiefbecken-relay-buoy.js
import * as THREE from 'three';

export function createTiefbeckenRelayBuoy(variant = 'a') {
  const isB = variant === 'b';
  const buoy = new THREE.Group();
  buoy.name = 'tiefbecken-relay-buoy';
  buoy.userData.collidable = false;

  // Lokaler Ursprung: Aufstandspunkt. Außenmaße: 0,30 × 0,48 × 0,30 m.
  const shellMaterial = new THREE.MeshStandardMaterial({
    color: isB ? 0xa6d817 : 0xd51a79,
    roughness: 0.42,
  });
  const trimMaterial = new THREE.MeshStandardMaterial({
    color: 0x142b2e,
    roughness: 0.78,
  });
  const symbolMaterial = new THREE.MeshStandardMaterial({
    color: isB ? 0xe3ff8b : 0xffb4d9,
    roughness: 0.5,
  });

  const addLathe = (profile, material, y = 0) => {
    const points = profile.map(([radius, height]) => new THREE.Vector2(radius, height));
    const mesh = new THREE.Mesh(new THREE.LatheGeometry(points, 48), material);
    mesh.position.y = y;
    buoy.add(mesh);
  };

  addLathe([
    [0, 0],
    [0.066, 0],
    [0.090, 0.008],
    [0.114, 0.028],
    [0.132, 0.060],
    [0.141, 0.106],
    [0.132, 0.152],
    [0.132, 0.284],
    [0.141, 0.320],
    [0.131, 0.352],
    [0.104, 0.382],
    [0.078, 0.403],
    [0.072, 0.415],
    [0, 0.415],
  ], shellMaterial);

  const bumperProfile = [
    [0.133, -0.014],
    [0.143, -0.014],
    [0.148, -0.010],
    [0.150, -0.004],
    [0.150, 0.004],
    [0.148, 0.010],
    [0.143, 0.014],
    [0.133, 0.014],
  ];
  addLathe(bumperProfile, trimMaterial, 0.106);
  addLathe(bumperProfile, trimMaterial, 0.320);

  const handle = new THREE.Mesh(
    new THREE.TorusGeometry(0.058, 0.014, 12, 24, Math.PI),
    trimMaterial,
  );
  handle.position.y = 0.408;
  buoy.add(handle);

  const badgeGeometry = new THREE.CylinderGeometry(0.055, 0.055, 0.026, 32);
  badgeGeometry.rotateX(Math.PI / 2);

  const symbol = new THREE.Shape();
  if (isB) {
    symbol.moveTo(-0.030, -0.030);
    symbol.lineTo(0.030, -0.030);
    symbol.lineTo(0.030, 0.030);
    symbol.lineTo(-0.030, 0.030);
  } else {
    symbol.moveTo(0, 0.040);
    symbol.lineTo(-0.038, -0.026);
    symbol.lineTo(0.038, -0.026);
  }
  symbol.closePath();
  const symbolGeometry = new THREE.ShapeGeometry(symbol);

  // Vier Abzeichen halten das Teamsymbol aus verschiedenen Blickwinkeln sichtbar.
  for (let side = 0; side < 4; side++) {
    const face = new THREE.Group();
    face.position.y = 0.218;
    face.rotation.y = side * Math.PI / 2;

    const badge = new THREE.Mesh(badgeGeometry, trimMaterial);
    badge.position.z = 0.123;

    const emblem = new THREE.Mesh(symbolGeometry, symbolMaterial);
    emblem.position.z = 0.137;

    face.add(badge, emblem);
    buoy.add(face);
  }

  return buoy;
}
