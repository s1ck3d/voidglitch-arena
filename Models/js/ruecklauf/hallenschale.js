import * as THREE from 'three';

export function createRuecklaufHallenschale(variant = 'a') {
  const shell = new THREE.Group();
  shell.name = 'RuecklaufHallenschale';

  const halfX = 54;
  const halfZ = 42;
  const height = 12;
  const wallThickness = 0.5;
  const roofThickness = 0.45;
  const innerX = halfX - wallThickness;
  const innerZ = halfZ - wallThickness;
  const ceilingY = height - roofThickness;

  const palette = variant === 'b'
    ? {
        wall: 0x9b9989, base: 0x4e5149, roof: 0x706f62,
        steel: 0x545b53, trim: 0xc7bba0, board: 0x303731,
        ink: 0xf1e8cc, glass: 0xe3e8d4, glow: 0xaebd9c,
      }
    : {
        wall: 0x8d9da3, base: 0x414d55, roof: 0x64747c,
        steel: 0x465760, trim: 0xb9c8c8, board: 0x293940,
        ink: 0xeaf1e8, glass: 0xdceef1, glow: 0xaad0d9,
      };

  const makeMaterial = (name, color, options = {}) => {
    const material = new THREE.MeshStandardMaterial({
      color,
      roughness: 0.78,
      ...options,
    });
    material.name = name;
    return material;
  };

  const wall = makeMaterial('Wandpaneele', palette.wall);
  const base = makeMaterial('Wandsockel', palette.base);
  const roof = makeMaterial('Dachfelder', palette.roof);
  const steel = makeMaterial('Tragwerk', palette.steel, {
    metalness: 0.3,
    roughness: 0.55,
  });
  const trim = makeMaterial('Profilleisten', palette.trim);
  const board = makeMaterial('Leittafeln', palette.board);
  const ink = makeMaterial('Gepäckpiktogramme', palette.ink, {
    emissive: palette.ink,
    emissiveIntensity: 0.16,
  });
  const glazing = makeMaterial('Mattglas der Oberlichter', palette.glass, {
    emissive: palette.glow,
    emissiveIntensity: 0.42,
    roughness: 0.4,
  });
  const diffuser = makeMaterial('Lichtbänder', palette.ink, {
    emissive: palette.glow,
    emissiveIntensity: 0.7,
  });

  const geometry = new THREE.BoxGeometry(1, 1, 1);
  const transform = new THREE.Object3D();
  const batches = new Map();

  function box(material, x, y, z, width, tall, depth, yaw = 0) {
    let matrices = batches.get(material);
    if (!matrices) {
      matrices = [];
      batches.set(material, matrices);
    }

    transform.position.set(x, y, z);
    transform.rotation.y = yaw;
    transform.scale.set(width, tall, depth);
    transform.updateMatrix();
    matrices.push(transform.matrix.clone());
  }

  // Die Längswände schließen die Stirnwände ein. Der separate Hallenboden
  // trifft die Unterkante der Schale bündig auf Y = 0.
  for (const side of [-1, 1]) {
    box(wall, side * (halfX - wallThickness / 2), ceilingY / 2, 0,
      wallThickness, ceilingY, halfZ * 2);
    box(wall, 0, ceilingY / 2, side * (halfZ - wallThickness / 2),
      innerX * 2, ceilingY, wallThickness);

    box(base, side * (innerX - 0.045), 0.6, 0,
      0.09, 1.2, innerZ * 2);
    box(base, 0, 0.6, side * (innerZ - 0.045),
      innerX * 2 - 0.18, 1.2, 0.09);

    for (const y of [1.24, 8.9]) {
      box(trim, side * (innerX - 0.055), y, 0,
        0.11, 0.08, innerZ * 2);
      box(trim, 0, y, side * (innerZ - 0.055),
        innerX * 2 - 0.22, 0.08, 0.11);
    }
  }

  const skylightXs = [-34, -12, 12, 34];
  const skylightZs = [-30, -15, 0, 15, 30];
  const skylightWidth = 4.8;
  const skylightDepth = 8.4;
  const roofY = height - roofThickness / 2;

  function roofField(left, right, north, south, material = roof) {
    box(material, (left + right) / 2, roofY, (north + south) / 2,
      right - left, roofThickness, south - north);
  }

  // Dachfelder und bündiges Mattglas bilden eine geschlossene Dachhaut.
  let left = -halfX;
  for (const x of skylightXs) {
    const paneLeft = x - skylightWidth / 2;
    const paneRight = x + skylightWidth / 2;
    roofField(left, paneLeft, -halfZ, halfZ);

    let north = -halfZ;
    for (const z of skylightZs) {
      const paneNorth = z - skylightDepth / 2;
      const paneSouth = z + skylightDepth / 2;
      roofField(paneLeft, paneRight, north, paneNorth);
      roofField(paneLeft, paneRight, paneNorth, paneSouth, glazing);
      north = paneSouth;

      const frame = 0.18;
      const frameY = ceilingY - 0.055;
      for (const side of [-1, 1]) {
        box(steel, x + side * (skylightWidth / 2 - frame / 2), frameY, z,
          frame, 0.11, skylightDepth);
        box(steel, x, frameY, z + side * (skylightDepth / 2 - frame / 2),
          skylightWidth - frame * 2, 0.11, frame);
      }
      box(steel, x, frameY, z, 0.1, 0.11, skylightDepth - frame * 2);
      for (const dz of [-skylightDepth / 6, skylightDepth / 6]) {
        box(steel, x, frameY, z + dz, skylightWidth - frame * 2, 0.11, 0.1);
      }
    }

    roofField(paneLeft, paneRight, north, halfZ);
    left = paneRight;
  }
  roofField(left, halfX, -halfZ, halfZ);

  // Tragwerk und Lichtbänder bleiben vollständig unter der Dachhaut.
  for (const z of [-37.5, -22.5, -7.5, 7.5, 22.5, 37.5]) {
    box(steel, 0, ceilingY - 0.29, z, innerX * 2, 0.58, 0.42);

    for (const side of [-1, 1]) {
      box(steel, side * (innerX - 0.18), 5.6, z, 0.36, 11.2, 0.62);
    }

    for (const x of [-38, -19, 0, 19, 38]) {
      box(board, x, ceilingY - 0.625, z, 5.4, 0.09, 0.28);
      box(diffuser, x, ceilingY - 0.692, z, 5.15, 0.044, 0.17);
    }
  }

  for (const side of [-1, 1]) {
    for (const x of [-42, -28, -14, 0, 14, 28, 42]) {
      box(steel, x, ceilingY / 2, side * (innerZ - 0.16),
        0.48, ceilingY, 0.32);
    }
  }

  // Leittafeln als Geometrie: Koffersymbol, drei Leitleisten und Feldkennung.
  // Die Ausrichtung zeigt immer in die Halle.
  function baggageSign(x, y, z, yaw, section) {
    const cos = Math.cos(yaw);
    const sin = Math.sin(yaw);

    function plate(material, u, v, offset, width, tall, depth) {
      box(material, x + cos * u + sin * offset, y + v,
        z - sin * u + cos * offset, width, tall, depth, yaw);
    }

    plate(steel, 0, 0, 0.055, 5.8, 1.66, 0.11);
    plate(board, 0, 0, 0.135, 5.58, 1.44, 0.05);

    plate(ink, -1.66, -0.08, 0.175, 1.04, 0.62, 0.03);
    plate(ink, -1.66, 0.39, 0.175, 0.39, 0.075, 0.03);
    for (const dx of [-0.158, 0.158]) {
      plate(ink, -1.66 + dx, 0.31, 0.175, 0.075, 0.16, 0.03);
    }
    for (const dx of [-0.27, 0.27]) {
      plate(board, -1.66 + dx, -0.08, 0.198, 0.07, 0.62, 0.016);
    }

    plate(trim, -0.82, 0, 0.175, 0.035, 0.92, 0.03);
    for (const [v, width] of [[0.25, 2.37], [0.02, 1.91], [-0.21, 1.48]]) {
      plate(ink, -0.52 + width / 2, v, 0.175, width, 0.065, 0.03);
    }

    for (let i = 0; i < 3; i += 1) {
      plate(i === section ? ink : steel, 2.01 + i * 0.21, -0.45, 0.175,
        0.13, 0.13, 0.03);
    }
  }

  for (const side of [-1, 1]) {
    skylightZs.filter((_, i) => i % 2 === 0).forEach((z, section) => {
      baggageSign(side * innerX, 6.8, z, -side * Math.PI / 2, section);
    });
  }
  baggageSign(7, 6.8, -innerZ, 0, 0);
  baggageSign(-7, 6.8, innerZ, Math.PI, 2);

  for (const [material, matrices] of batches) {
    const mesh = new THREE.InstancedMesh(geometry, material, matrices.length);
    mesh.name = material.name;
    matrices.forEach((matrix, index) => mesh.setMatrixAt(index, matrix));
    mesh.instanceMatrix.needsUpdate = true;
    mesh.receiveShadow = material !== diffuser && material !== glazing;
    mesh.castShadow = material === wall || material === roof || material === steel;
    mesh.computeBoundingSphere();
    shell.add(mesh);
  }

  // Optionale Kollisionsdaten in lokalen Metern: nur einseitige Innenflächen,
  // keine Außenflächen und keine begehbare Dachfläche. Der Boden ist separat.
  shell.userData.collisionSurfaces = [
    { min: [-innerX, 0, -innerZ], max: [-innerX, ceilingY, innerZ], normal: [1, 0, 0] },
    { min: [innerX, 0, -innerZ], max: [innerX, ceilingY, innerZ], normal: [-1, 0, 0] },
    { min: [-innerX, 0, -innerZ], max: [innerX, ceilingY, -innerZ], normal: [0, 0, 1] },
    { min: [-innerX, 0, innerZ], max: [innerX, ceilingY, innerZ], normal: [0, 0, -1] },
    { min: [-innerX, ceilingY, -innerZ], max: [innerX, ceilingY, innerZ], normal: [0, -1, 0] },
  ];

  return shell;
}
