import * as THREE from 'three';

export function createRuecklaufWartungssteg(variant = 'a') {
  const group = new THREE.Group();
  group.name = 'RuecklaufWartungssteg';

  const width = 4;
  const length = 58;
  const deckY = 4;
  const deckBottom = 3.4;
  const deckPlateHeight = 0.24;
  const beamX = 1.62;

  const colors = variant === 'b'
    ? { deck: 0x56524b, steel: 0x3c3934, seam: 0x3c3934, marking: 0xeee1c4 }
    : { deck: 0x4d565c, steel: 0x303940, seam: 0x333b41, marking: 0xe4deb9 };

  const deckMaterial = new THREE.MeshStandardMaterial({
    color: colors.deck,
    roughness: 0.88,
    metalness: 0.25,
  });
  const steelMaterial = new THREE.MeshStandardMaterial({
    color: colors.steel,
    roughness: 0.74,
    metalness: 0.4,
  });

  function surfaceMaterial(color) {
    return new THREE.MeshStandardMaterial({
      color,
      roughness: 0.95,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -1,
    });
  }

  const seamMaterial = surfaceMaterial(colors.seam);
  const markingMaterial = surfaceMaterial(colors.marking);

  function addBox(name, size, center, material) {
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(...size), material);
    mesh.name = name;
    mesh.position.set(...center);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    group.add(mesh);
    return mesh;
  }

  function addDeckDetail(name, detailWidth, detailLength, x, z, material) {
    const mesh = new THREE.Mesh(
      new THREE.PlaneGeometry(detailWidth, detailLength),
      material,
    );
    mesh.name = name;
    mesh.rotation.x = -Math.PI / 2;
    mesh.position.set(x, deckY, z);
    mesh.receiveShadow = true;
    group.add(mesh);
  }

  // Der Gruppenursprung bleibt auf Hallenbodenniveau.
  addBox(
    'Durchgehende Lauffläche',
    [width, deckPlateHeight, length],
    [0, deckY - deckPlateHeight / 2, 0],
    deckMaterial,
  );

  for (const x of [-beamX, beamX]) {
    addBox('Längsträger – Untergurt', [0.38, 0.06, length], [x, 3.43, 0], steelMaterial);
    addBox('Längsträger – Steg', [0.16, 0.24, length], [x, 3.58, 0], steelMaterial);
    addBox('Längsträger – Obergurt', [0.38, 0.06, length], [x, 3.73, 0], steelMaterial);
  }

  for (let z = -26; z <= 26; z += 4) {
    addBox('Querträger', [3.08, 0.2, 0.22], [0, 3.62, z], steelMaterial);
  }

  // Fugen und Markierungen liegen bündig auf der Lauffläche.
  for (let z = -25; z <= 25; z += 5) {
    addDeckDetail('Plattenstoß', 3.4, 0.025, 0, z, seamMaterial);
  }
  for (const x of [-1.83, 1.83]) {
    addDeckDetail('Längsmarkierung', 0.09, 57.6, x, 0, markingMaterial);
  }
  for (const z of [-28.5, 28.5]) {
    addDeckDetail('Treppenanschlussmarkierung', 3.4, 0.14, 0, z, markingMaterial);
  }

  // Optionale Kollisionsboxen für die Levelintegration, in lokalen Koordinaten.
  group.userData.colliders = [{
    type: 'box',
    center: [0, (deckY + deckBottom) / 2, 0],
    size: [width, deckY - deckBottom, length],
    walkable: true,
  }];

  // Die Stützen stehen in den Zwischenräumen zwischen Stationen und Quergängen.
  for (const z of [-17, -7, 7, 17]) {
    for (const x of [-beamX, beamX]) {
      const parts = [
        { name: 'Stützenfuß', size: [0.56, 0.12, 0.56], center: [x, 0.06, z] },
        { name: 'Stütze', size: [0.28, 3.18, 0.28], center: [x, 1.71, z] },
        { name: 'Stützenkopf', size: [0.36, 0.1, 0.46], center: [x, 3.35, z] },
      ];

      for (const { name, size, center } of parts) {
        addBox(name, size, center, steelMaterial);
        group.userData.colliders.push({ type: 'box', center, size, walkable: false });
      }
    }
  }

  return group;
}
