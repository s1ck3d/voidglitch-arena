import * as THREE from 'three';

export function createMeridianStartlaube(variant = 'a') {
  // Lokaler Ursprung: Mitte der Laube auf Bodenniveau.
  // Variante A steht im Westen, Variante B im Osten.
  const east = variant === 'b';
  const inward = east ? -1 : 1;
  const teamColor = east ? 0xffb52e : 0x3065df;
  const spawnZ = [-16, -6, 6, 16];
  // Vier Öffnungen, je eine vor jedem Spawn (Dez 2026): vorher standen alle vier
  // Spawns vor einer geschlossenen Blendwand — kein Motiv im ersten Frame.
  const openings = [
    { name: 'Nord', minZ: -18, maxZ: -14 },
    { name: 'Nord-mitte', minZ: -8, maxZ: -4 },
    { name: 'Süd-mitte', minZ: 4, maxZ: 8 },
    { name: 'Süd', minZ: 14, maxZ: 18 },
  ];

  const group = new THREE.Group();
  group.name = `Meridian-Startlaube-${east ? 'Zenit' : 'Azimut'}`;
  group.userData = {
    variant: east ? 'b' : 'a',
    team: east ? 'zenit' : 'azimut',
    symbol: east ? 'quadrat' : 'raute',
    dimensions: [12, 4.2, 39],
    suggestedPosition: [east ? 52 : -52, 0, 0],
    spawnPoints: spawnZ.map((z) => [0, 0, z]),
    exits: openings.map(({ name, minZ, maxZ }) => ({
      name,
      position: [inward * 6, 0, (minZ + maxZ) / 2],
      direction: [inward, 0, 0],
      clearWidth: maxZ - minZ,
      clearHeight: 2.85,
    })),
    roofWalkable: false,
    colliders: [],
  };

  const granite = new THREE.MeshStandardMaterial({
    color: 0x9d9c94,
    roughness: 0.92,
  });
  const baffle = new THREE.MeshStandardMaterial({
    color: 0xc4c1b5,
    roughness: 0.88,
  });
  const roof = new THREE.MeshStandardMaterial({
    color: 0x485254,
    roughness: 0.72,
    metalness: 0.28,
  });
  const metal = new THREE.MeshStandardMaterial({
    color: 0x292f31,
    roughness: 0.67,
    metalness: 0.35,
  });
  const team = new THREE.MeshStandardMaterial({
    color: teamColor,
    roughness: 0.69,
  });
  const symbol = new THREE.MeshBasicMaterial({ color: 0xfff7e5 });
  const floorPaint = new THREE.MeshBasicMaterial({ color: 0x252d31 });
  const light = new THREE.MeshStandardMaterial({
    color: 0xfff2ce,
    emissive: 0xffe0a3,
    emissiveIntensity: 0.65,
    roughness: 0.55,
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
    group.add(mesh);

    if (solid) {
      mesh.userData.walkable = false;
      group.userData.colliders.push({
        name,
        type: 'box',
        center: [x, y, z],
        size: [width, height, depth],
        walkable: false,
      });
    }

    return mesh;
  }

  function wall(name, x, thickness, minZ, maxZ, bottom, top, material) {
    return box(
      name,
      thickness,
      top - bottom,
      maxZ - minZ,
      x,
      (bottom + top) / 2,
      (minZ + maxZ) / 2,
      material,
      true,
    );
  }

  function makeSymbolGeometry(size) {
    const r = size / 2;
    const points = east
      ? [[-r, -r], [r, -r], [r, r], [-r, r]]
      : [[0, -r], [r, 0], [0, r], [-r, 0]];
    const shape = new THREE.Shape();
    shape.moveTo(...points[0]);
    for (let i = 1; i < points.length; i += 1) {
      shape.lineTo(...points[i]);
    }
    shape.closePath();
    return new THREE.ShapeGeometry(shape);
  }

  const wallTop = 3.88;
  const endZ = 19.5;
  const endThickness = 0.4;
  const innerEndZ = endZ - endThickness;
  const sideX = 5.75;
  const sideThickness = 0.5;

  box('Dach', 12, 0.32, 39, 0, 4.04, 0, roof, true);
  wall(
    'Rückwand', -inward * sideX, sideThickness,
    -endZ, endZ, 0, wallTop, granite,
  );

  for (const sign of [-1, 1]) {
    box(
      sign < 0 ? 'Nordwand' : 'Südwand',
      11,
      wallTop,
      endThickness,
      0,
      wallTop / 2,
      sign * (endZ - endThickness / 2),
      granite,
      true,
    );
  }

  let segmentStart = -endZ;
  for (const { name, minZ, maxZ } of openings) {
    wall(
      `Feldwand vor Ausgang ${name}`, inward * sideX, sideThickness,
      segmentStart, minZ, 0, wallTop, granite,
    );
    wall(
      `Sturz ${name}`, inward * sideX, sideThickness,
      minZ, maxZ, 2.85, wallTop, metal,
    );
    segmentStart = maxZ;
  }
  wall(
    'Feldwand südliches Ende', inward * sideX, sideThickness,
    segmentStart, endZ, 0, wallTop, granite,
  );

  // Die Innenblenden versetzen den Laufweg gegenüber den Türöffnungen. Sie sind
  // in drei Segmente geteilt, damit die Lücken mit den vier Spawn-Öffnungen
  // fluchten: jeder Spawn blickt durch zwei Decken in das offene Feld.
  const screenX = inward * 3.65;
  wall('Innenblende Nord-mitte', screenX, 0.35, -14, -8, 0, wallTop, baffle);
  wall('Innenblende Mitte', screenX, 0.35, -4, 4, 0, wallTop, baffle);
  wall('Innenblende Süd-mitte', screenX, 0.35, 8, 14, 0, wallTop, baffle);

  const doorSymbolGeometry = makeSymbolGeometry(0.4);
  for (const { name, minZ, maxZ } of openings) {
    const z = (minZ + maxZ) / 2;
    box(`Teamschild ${name}`, 0.08, 0.62, 0.9, inward * 5.94, 3.36, z, team);

    const badge = new THREE.Mesh(doorSymbolGeometry, symbol);
    badge.name = `Teamsymbol ${name}`;
    badge.position.set(inward * 5.985, 3.36, z);
    badge.rotation.y = inward * Math.PI / 2;
    group.add(badge);

    box(`Ausgangsleuchte ${name}`, 0.08, 0.12, 1.2, inward * 5.45, 3.18, z, light);
  }

  const stripeGeometry = new THREE.PlaneGeometry(1.6, 1.6);
  const spawnSymbolGeometry = makeSymbolGeometry(0.84);
  for (const [index, z] of spawnZ.entries()) {
    const marker = new THREE.Mesh(stripeGeometry, floorPaint);
    marker.name = `Spawnmarke ${index + 1}`;
    marker.position.set(0, 0.012, z);
    marker.rotation.x = -Math.PI / 2;
    marker.renderOrder = 1;
    group.add(marker);

    const glyph = new THREE.Mesh(spawnSymbolGeometry, symbol);
    glyph.name = `Spawnsymbol ${index + 1}`;
    glyph.position.set(0, 0.016, z);
    glyph.rotation.x = -Math.PI / 2;
    glyph.renderOrder = 2;
    group.add(glyph);
  }

  for (const z of [-13, 0, 13]) {
    box(`Deckenleuchte ${z}`, 0.28, 0.1, 2.2, -inward * 1.3, 3.83, z, light);
  }

  return group;
}
