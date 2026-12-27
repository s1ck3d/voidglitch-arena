import * as THREE from 'three';

export function createFaltbuchSpawnScreen(variant = 'a') {
  const isB = variant === 'b';
  const screen = new THREE.Group();
  screen.name = `Faltbuch-Einbandblende-${isB ? 'b' : 'a'}`;

  const material = (color, roughness = 0.85) =>
    new THREE.MeshStandardMaterial({ color, roughness });

  const cover = material(0x493d34);
  const binding = material(0x2f2722);
  const tooling = material(0x806547);
  const paper = material(0xd4bb91);
  const paperLines = material(0xaa906a);
  const badgeRim = material(0xe7d6ad, 0.68);
  const team = material(isB ? 0x783eaa : 0x18355f, 0.7);

  function addMesh(name, geometry, surface, x, y, z) {
    const mesh = new THREE.Mesh(geometry, surface);
    mesh.name = name;
    mesh.position.set(x, y, z);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    screen.add(mesh);
    return mesh;
  }

  function box(name, width, height, depth, surface, x, y, z) {
    return addMesh(
      name,
      new THREE.BoxGeometry(width, height, depth),
      surface,
      x, y, z,
    );
  }

  // 12 m entlang X, 3 m entlang Y, 1,2 m entlang Z. Unterkante bei Y = 0.
  // Der durchgehende Buchblock schließt die Sichtachse in beiden Z-Richtungen.
  box('Sockelkante', 12, 0.18, 1.2, binding, 0, 0.09, 0);
  box('Seitenblock', 11.8, 2.64, 0.9, paper, 0, 1.5, 0);
  box('Oberkante', 12, 0.18, 1.2, binding, 0, 2.91, 0);
  box('Buchrücken', 0.38, 2.64, 1.12, binding, -5.78, 1.5, 0);

  for (let i = 0; i < 13; i++) {
    box('Seitenfuge', 0.014, 0.012, 0.86, paperLines, 5.9, 0.39 + i * 0.18, 0);
  }

  // Vier Segmente ergeben auf der Einbandfläche eine aufrechte Raute.
  const segments = isB ? 4 : 48;
  const rimGeometry = new THREE.CylinderGeometry(0.59, 0.59, 0.018, segments);
  const teamGeometry = new THREE.CylinderGeometry(0.49, 0.49, 0.026, segments);
  rimGeometry.rotateX(Math.PI / 2);
  teamGeometry.rotateX(Math.PI / 2);

  for (const side of [-1, 1]) {
    box('Buchdeckel', 11.78, 2.64, 0.12, cover, 0, 1.5, side * 0.5);

    for (const y of [0.43, 2.57]) {
      box('Waagerechte Prägelinie', 10.9, 0.022, 0.012, tooling, 0, y, side * 0.561);
    }

    for (const x of [-5.44, 5.44]) {
      box('Senkrechte Prägelinie', 0.022, 2.14, 0.012, tooling, x, 1.5, side * 0.561);
    }

    addMesh('Wappenrand', rimGeometry, badgeRim, 0, 1.5, side * 0.569);
    addMesh(
      isB ? 'Teamkennung – violette Raute' : 'Teamkennung – marineblauer Kreis',
      teamGeometry,
      team,
      0, 1.5, side * 0.585,
    );
  }

  return screen;
}
