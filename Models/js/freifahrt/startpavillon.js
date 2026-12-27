import * as THREE from 'three';

export function createStartpavillon(variant = 'a') {
  const teams = {
    a: { name: 'Pflaume', color: '#713EC4', symbol: 'Raute', yaw: Math.PI / 2 },
    b: { name: 'Aprikose', color: '#FFB34D', symbol: 'Kreis', yaw: -Math.PI / 2 },
  };
  if (variant !== 'a' && variant !== 'b') {
    throw new RangeError(`Unbekannte Startpavillon-Variante: ${variant}`);
  }
  const team = teams[variant];

  // Lokaler Ursprung: Pavillonmitte auf Platzniveau.
  // Die Levelmontage (Umgebung/freifahrt.js) setzt A nach (−70, 0) und
  // B nach (+70, 0).
  const root = new THREE.Group();
  root.name = `Startpavillon_${team.name}`;
  const visuals = new THREE.Group();
  visuals.name = 'Pavillonbau';
  const anchors = new THREE.Group();
  anchors.name = 'Anker';
  root.add(visuals, anchors);

  const colliders = [];
  const spawnAnchors = [];
  const exits = [];
  root.userData = {
    variant,
    team: team.name,
    teamColor: team.color,
    teamSymbol: team.symbol,
    dimensions: { width: 12, depth: 10, height: 4 },
    spawnAnchors,
    exits,
    colliders,
  };

  const material = (color, roughness = 0.8, extra = {}) =>
    new THREE.MeshStandardMaterial({ color, roughness, ...extra });

  const wallMat = material('#E8D7B9');
  const woodMat = material('#372725');
  const trimMat = material('#B68748');
  const teamMat = material(team.color);
  const roofLightMat = material('#FFF0D3');
  const badgeMat = material('#261E26');
  const symbolMat = material('#FFF4DB', 0.5);
  const lampMat = material('#FFE7B0', 0.35, {
    emissive: '#FFD08A',
    emissiveIntensity: 0.7,
  });

  const wallHeight = 2.72;
  const exitWidth = 4;
  const eaveY = 3.06;
  const unitBox = new THREE.BoxGeometry(1, 1, 1);

  function addMesh(parent, name, geometry, mat, x, y, z) {
    const mesh = new THREE.Mesh(geometry, mat);
    mesh.name = name;
    mesh.position.set(x, y, z);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    parent.add(mesh);
    return mesh;
  }

  function box(name, width, height, depth, x, y, z, mat, solid = false) {
    const mesh = addMesh(visuals, name, unitBox, mat, x, y, z);
    mesh.scale.set(width, height, depth);
    if (solid) {
      // Achsenparallele Kollisionsbox in lokalen Pavillonkoordinaten.
      colliders.push({ name, center: [x, y, z], size: [width, height, depth] });
    }
    return mesh;
  }

  // Geschlossene Ost- und Westwände; Boden und Durchgänge bleiben schwellenlos.
  for (const sign of [-1, 1]) {
    const side = sign < 0 ? 'West' : 'Ost';
    box(`Wand_${side}`, 0.32, wallHeight, 9.68, sign * 5.68, wallHeight / 2, 0, wallMat, true);
    box(`Sockelleiste_${side}`, 0.08, 0.23, 9.36, sign * 5.85, 0.155, 0, woodMat);
    box(`Fries_${side}`, 0.08, 0.26, 9.36, sign * 5.85, 2.48, 0, teamMat);
    for (const z of [-4.5, -2.25, 0, 2.25, 4.5]) {
      box(`Wandpfosten_${side}_${z}`, 0.1, 2.72, 0.16, sign * 5.87, 1.36, z, woodMat);
    }
  }

  for (const sign of [-1, 1]) {
    const side = sign < 0 ? 'Nord' : 'Sued';
    for (const flank of [-1, 1]) {
      const x = flank * 3.76;
      box(`Wand_${side}_${flank}`, 3.52, wallHeight, 0.32, x, wallHeight / 2, sign * 4.68, wallMat, true);
      box(`Sockelleiste_${side}_${flank}`, 3.52, 0.23, 0.08, x, 0.155, sign * 4.86, woodMat);
      box(`Fries_${side}_${flank}`, 3.52, 0.26, 0.08, x, 2.48, sign * 4.86, teamMat);
      // Die innere Kante des Türpfostens liegt exakt bei x = ±2.
      box(`Tuerpfosten_${side}_${flank}`, 0.16, wallHeight, 0.08, flank * 2.08, 1.36, sign * 4.86, woodMat);
      box(`Eckpfosten_${side}_${flank}`, 0.16, wallHeight, 0.08, flank * 5.72, 1.36, sign * 4.86, woodMat);
    }
  }

  // Durchgehend 2,72 m lichte Höhe, auch unter den Eingangsschildern.
  box('Decke', 11.28, 0.12, 9.28, 0, wallHeight + 0.06, 0, wallMat);
  colliders.push({
    name: 'Dachunterkante',
    center: [0, wallHeight + 0.06, 0],
    size: [11.84, 0.12, 9.84],
  });
  const fasciaHeight = eaveY - wallHeight;
  for (const sign of [-1, 1]) {
    const y = wallHeight + fasciaHeight / 2;
    box(`Traufe_NS_${sign}`, 11.84, fasciaHeight, 0.28, 0, y, sign * 4.78, woodMat);
    box(`Traufe_OW_${sign}`, 0.28, fasciaHeight, 9.28, sign * 5.78, y, 0, woodMat);
  }

  // Gestreiftes Walmdach, 12 × 10 m an der Traufe und exakt 4 m am First.
  const eaves = [
    new THREE.Vector3(-6, eaveY, -5),
    new THREE.Vector3(-6, eaveY, 5),
    new THREE.Vector3(6, eaveY, 5),
    new THREE.Vector3(6, eaveY, -5),
  ];
  const ridgeWest = new THREE.Vector3(-2.6, 4, 0);
  const ridgeEast = new THREE.Vector3(2.6, 4, 0);
  const ridge = [ridgeWest, ridgeWest, ridgeEast, ridgeEast];
  for (let face = 0; face < eaves.length; face++) {
    const next = (face + 1) % eaves.length;
    const stripeCount = face % 2 === 0 ? 9 : 11;
    for (let stripe = 0; stripe < stripeCount; stripe++) {
      const u0 = stripe / stripeCount;
      const u1 = (stripe + 1) / stripeCount;
      const p0 = eaves[face].clone().lerp(eaves[next], u0);
      const p1 = eaves[face].clone().lerp(eaves[next], u1);
      const p2 = ridge[face].clone().lerp(ridge[next], u1);
      const p3 = ridge[face].clone().lerp(ridge[next], u0);
      const vertices = [p0, p1, p2];
      if (ridge[face] !== ridge[next]) vertices.push(p0, p2, p3);
      const geometry = new THREE.BufferGeometry();
      geometry.setAttribute(
        'position',
        new THREE.Float32BufferAttribute(vertices.flatMap(({ x, y, z }) => [x, y, z]), 3),
      );
      geometry.computeVertexNormals();
      addMesh(visuals, `Dachstreifen_${face}_${stripe}`, geometry, stripe % 2 ? roofLightMat : teamMat, 0, 0, 0);
    }
  }

  const badgeGeometry = new THREE.CylinderGeometry(0.22, 0.22, 0.04, 32);
  badgeGeometry.rotateX(Math.PI / 2);
  const symbolGeometry = variant === 'a'
    ? new THREE.PlaneGeometry(0.205, 0.205)
    : new THREE.CircleGeometry(0.133, 32);
  const lampGeometry = new THREE.SphereGeometry(0.037, 12, 8);

  for (const sign of [-1, 1]) {
    const direction = sign < 0 ? 'Nord' : 'Sued';
    const yaw = sign < 0 ? Math.PI : 0;
    const signGroup = new THREE.Group();
    signGroup.name = `Teamzeichen_${direction}`;
    signGroup.position.set(0, 2.98, sign * 4.947);
    signGroup.rotation.y = yaw;
    visuals.add(signGroup);

    addMesh(signGroup, 'Schild', badgeGeometry, badgeMat, 0, 0, 0);
    const symbol = addMesh(signGroup, team.symbol, symbolGeometry, symbolMat, 0, 0, 0.021);
    if (variant === 'a') symbol.rotation.z = Math.PI / 4;
    for (const x of [-1.65, -1.1, -0.55, 0.55, 1.1, 1.65]) {
      addMesh(signGroup, `Trauflicht_${x}`, lampGeometry, lampMat, x, -0.09, 0);
    }

    const exit = new THREE.Object3D();
    exit.name = `Ausgang_${direction}`;
    exit.position.set(0, 0, sign * 5);
    exit.rotation.y = yaw;
    exit.userData = { direction, clearWidth: exitWidth, clearHeight: wallHeight };
    anchors.add(exit);
    exits.push({
      name: exit.name,
      position: exit.position.toArray(),
      yaw,
      ...exit.userData,
    });
  }

  // Lokales +Z des Ankers ist die Startblickrichtung, jeweils zur Platzmitte.
  // QA-Fix (Bericht 3, Dezember 2026): Die Anker liegen nicht mehr im
  // Pavilloninneren (±2, ±2), sondern knapp außerhalb der Nord-/Süd-Ausgänge
  // (in der 4 m licht breiten Öffnung, 3,16 m vor der Außenwand). Die Third-
  // Person-Kamera hängt 4,8 m hinter der Figur ca. 3,0 m über deren Füßen —
  // im Pavilloninneren stünde sie über der Decke (2,72–2,84 m) in der
  // Dachzone und der erste Frame wäre nur der graue Kasten. Außerhalb der
  // Ausgänge bleiben Kamera und Blick frei. Positionen sind
  // 180°-rotationssymmetrisch: (x, z) → (−x, −z) bildet jeden Anker des
  // Ost-Pavillons auf einen Anker des West-Pavillons ab.
  const spawnPositions = [[-1, -8], [1, -8], [-1, 8], [1, 8]];
  const mirror = variant === 'a' ? 1 : -1;
  for (const [index, [x, z]] of spawnPositions.entries()) {
    const spawn = new THREE.Object3D();
    spawn.name = `Spawn_${String(index + 1).padStart(2, '0')}`;
    spawn.position.set(mirror * x, 0, mirror * z);
    spawn.rotation.y = team.yaw;
    anchors.add(spawn);
    spawnAnchors.push({ name: spawn.name, position: spawn.position.toArray(), yaw: team.yaw });
  }

  return root;
}

