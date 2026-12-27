import * as THREE from 'three';

export function createPumpenHaus(variant = 'a') {
  const east = variant === 'b';
  const side = east ? 1 : -1;
  const team = east ? 'Koralle' : 'Petrol';
  const teamColor = east ? '#FF795E' : '#007F86';
  const teamSymbol = east ? 'Quadrat' : 'Dreieck';

  const house = new THREE.Group();
  house.name = `Pumpenhaus ${team}`;

  // Lokaler Ursprung: Gebäudemitte auf y = 0. Die Level-Instanz
  // wird bei suggestedPosition platziert, ohne sie zu drehen.
  house.userData.suggestedPosition = { x: side * 36, y: 0, z: 0 };
  house.userData.team = { name: team, color: teamColor, symbol: teamSymbol };
  house.userData.spawnAnchors = [];
  house.userData.exitAnchors = [];

  const wall = new THREE.MeshStandardMaterial({
    color: '#66747B',
    roughness: 0.84,
    metalness: 0.16,
  });
  const steel = new THREE.MeshStandardMaterial({
    color: '#29383E',
    roughness: 0.68,
    metalness: 0.32,
  });
  const accent = new THREE.MeshStandardMaterial({
    color: teamColor,
    emissive: teamColor,
    emissiveIntensity: 0.16,
    roughness: 0.6,
  });

  function box(name, width, height, depth, x, y, z, material, solid = false) {
    const mesh = new THREE.Mesh(
      new THREE.BoxGeometry(width, height, depth),
      material,
    );
    mesh.name = name;
    mesh.position.set(x, y, z);
    mesh.castShadow = solid;
    mesh.receiveShadow = true;
    mesh.userData.collider = solid;
    house.add(mesh);
    return mesh;
  }

  const wallHeight = 4.6;
  const wallThickness = 0.4;
  const wallOffset = 5.75;
  const openingWidth = 4;
  const openingHeight = 3.2;

  // Kein eigener Boden und keine Schwellen: Die Hallenfläche bleibt auf y = 0.
  for (const x of [-wallOffset, wallOffset]) {
    box(
      x < 0 ? 'Westwand' : 'Ostwand',
      wallThickness, wallHeight, 11.1,
      x, wallHeight / 2, 0, wall, true,
    );
  }
  box('Dach', 12, 0.4, 12, 0, 4.8, 0, steel, true);

  const symbol = new THREE.Shape();
  if (east) {
    symbol.moveTo(-0.29, -0.29);
    symbol.lineTo(0.29, -0.29);
    symbol.lineTo(0.29, 0.29);
    symbol.lineTo(-0.29, 0.29);
  } else {
    symbol.moveTo(0, 0.36);
    symbol.lineTo(-0.35, -0.25);
    symbol.lineTo(0.35, -0.25);
  }
  symbol.closePath();
  const symbolGeometry = new THREE.ShapeGeometry(symbol);

  for (const sign of [-1, 1]) {
    const direction = sign < 0 ? 'Nord' : 'Süd';
    const wallZ = sign * wallOffset;

    // Die seitlichen Wandfelder enden bei x = ±2. Der Durchgang
    // bleibt vom Hallenboden bis zur Unterkante des Sturzes frei.
    for (const x of [-4, 4]) {
      box(
        `${direction}wand ${x < 0 ? 'West' : 'Ost'}`,
        4, wallHeight, wallThickness,
        x, wallHeight / 2, wallZ, wall, true,
      );
      box(
        `${direction}ausgang Farbstreifen ${x < 0 ? 'West' : 'Ost'}`,
        0.14, 2.64, 0.03,
        Math.sign(x) * 2.18, 1.6, sign * 5.965, accent,
      );
    }

    box(
      `${direction}ausgang Sturz`,
      openingWidth, wallHeight - openingHeight, wallThickness,
      0, (wallHeight + openingHeight) / 2, wallZ, steel, true,
    );

    for (const facing of [-1, 1]) {
      const face = facing === sign ? 'außen' : 'innen';
      const badgeZ = wallZ + facing * 0.215;
      box(
        `${direction}ausgang Schild ${face}`,
        1.12, 0.94, 0.03,
        0, 3.88, badgeZ, wall,
      );

      const glyph = new THREE.Mesh(symbolGeometry, accent);
      glyph.name = `${direction}ausgang ${teamSymbol} ${face}`;
      glyph.position.set(0, 3.88, wallZ + facing * 0.234);
      glyph.rotation.y = facing < 0 ? Math.PI : 0;
      house.add(glyph);
    }

    const exit = new THREE.Object3D();
    exit.name = `Ausgang${direction}`;
    exit.position.set(0, 0, sign * 6);
    exit.rotation.y = sign < 0 ? Math.PI : 0;
    exit.userData.clearWidth = openingWidth;
    exit.userData.clearHeight = openingHeight;
    house.add(exit);
    house.userData.exitAnchors.push(exit.name);
  }

  let spawnIndex = 1;
  for (const x of [side * 2, -side]) {
    for (const z of [-2, 2]) {
      const spawn = new THREE.Object3D();
      spawn.name = `Spawn${spawnIndex++}`;
      spawn.position.set(x, 0, z);
      // Die lokale +Z-Achse des Ankers zeigt zum Hallenzentrum.
      spawn.rotation.y = -side * Math.PI / 2;
      house.add(spawn);
      house.userData.spawnAnchors.push(spawn.name);
    }
  }

  return house;
}
