// pulsader-spawn-screen.js
import * as THREE from 'three';

export function createPulsaderSpawnScreen(variant = 'a') {
  const isEast = variant === 'b';
  const screen = new THREE.Group();
  screen.name = `Pulsader_Spawnblende_${isEast ? 'B_Ost' : 'A_West'}`;

  // Meter: X = Breite, Y = Höhe, Z = Tiefe.
  // Außenmaß: 3,2 × 2,5 × 1,6 m. Ursprung mittig auf Bodenniveau.
  const surface = (color, roughness, metalness) =>
    new THREE.MeshStandardMaterial({ color, roughness, metalness });

  const signal = (color, emissiveIntensity) =>
    new THREE.MeshStandardMaterial({
      color,
      emissive: color,
      emissiveIntensity,
      roughness: 0.42,
      metalness: 0.08,
    });

  const graphite = surface(0x282933, 0.70, 0.30);
  const edge = surface(0x484954, 0.52, 0.45);
  const shadow = surface(0x17161e, 0.86, 0.12);
  const blackberry = surface(0x522648, 0.62, 0.25);
  const darkBlackberry = surface(0x301a33, 0.72, 0.20);
  const lime = signal(0xbaff46, 0.40);
  const marker = signal(isEast ? 0xff76c3 : 0x9be9ff, 0.65);

  function addMesh(parent, name, geometry, material, x, y, z) {
    const mesh = new THREE.Mesh(geometry, material);
    mesh.name = name;
    mesh.position.set(x, y, z);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    parent.add(mesh);
    return mesh;
  }

  function box(parent, name, w, h, d, x, y, z, material) {
    return addMesh(parent, name, new THREE.BoxGeometry(w, h, d), material, x, y, z);
  }

  function plate(parent, name, points, depth, x, y, z, material) {
    const shape = new THREE.Shape();
    shape.moveTo(...points[0]);
    for (const point of points.slice(1)) shape.lineTo(...point);
    shape.closePath();

    const geometry = new THREE.ExtrudeGeometry(shape, {
      depth,
      steps: 1,
      bevelEnabled: false,
    });
    return addMesh(parent, name, geometry, material, x, y, z);
  }

  // Die geschlossene Kernwand überlappt mit Pfosten, Sockel und Kopfprofil.
  box(screen, 'Sichtdichter Kern', 2.88, 2.28, 0.30, 0, 1.27, 0, shadow);
  box(screen, 'Durchgehender Sockel', 2.88, 0.18, 0.46, 0, 0.09, 0, graphite);
  box(screen, 'Kopfprofil', 3.20, 0.16, 0.58, 0, 2.42, 0, graphite);

  for (const side of [-1, 1]) {
    const x = side * 1.48;
    box(screen, 'Rahmenpfosten', 0.24, 2.27, 0.54, x, 1.205, 0, graphite);
    box(screen, 'Standkufe', 0.24, 0.14, 1.60, x, 0.07, 0, graphite);
    box(screen, 'Kufenauflage', 0.18, 0.07, 1.40, x, 0.175, 0, edge);
  }

  for (const direction of [1, -1]) {
    const face = new THREE.Group();
    face.name = direction === 1 ? 'Vorderseite' : 'Rückseite';
    face.rotation.y = direction === 1 ? 0 : Math.PI;
    screen.add(face);

    plate(face, 'Brombeer-Paneel', [
      [-1.35, 0.43], [-1.15, 0.23], [1.06, 0.23], [1.35, 0.52],
      [1.35, 2.09], [1.15, 2.29], [-1.08, 2.29], [-1.35, 2.02],
    ], 0.07, 0, 0, 0.15, blackberry);

    plate(face, 'Diagonales Panzerfeld', [
      [-1.35, 0.43], [-1.15, 0.23], [1.06, 0.23], [1.35, 0.52],
      [1.35, 0.91], [-1.35, 0.57],
    ], 0.045, 0, 0, 0.22, darkBlackberry);

    for (const side of [-1, 1]) {
      const x = side * 1.48;
      box(face, 'Pfostenleiste', 0.095, 1.62, 0.035, x, 1.23, 0.2825, edge);
      box(face, 'Limettenmarke am Pfosten', 0.055, 0.18, 0.018, x, 1.91, 0.309, lime);
      box(face, 'Limettenmarke an der Kufe', 0.12, 0.028, 0.035, x, 0.09, 0.775, lime);
    }

    box(face, 'Limettenlinie am Kopfprofil', 0.64, 0.035, 0.018, 0, 2.42, 0.295, lime);

    plate(face, 'Kennzeichenträger', [
      [-0.52, -0.22], [-0.40, -0.34], [0.38, -0.34], [0.52, -0.20],
      [0.52, 0.22], [0.40, 0.34], [-0.38, 0.34], [-0.52, 0.20],
    ], 0.055, 0, 1.38, 0.22, shadow);

    if (isEast) {
      for (const x of [-0.12, 0.12]) {
        plate(face, 'Rosa Schrägstrich', [
          [-0.135, -0.19], [-0.025, -0.19], [0.135, 0.19], [0.025, 0.19],
        ], 0.024, x, 1.38, 0.275, marker);
      }
    } else {
      plate(face, 'Eisblaues Dreieck', [
        [-0.235, -0.16], [0.235, -0.16], [0, 0.25],
      ], 0.024, 0, 1.38, 0.275, marker);
    }
  }

  return screen;
}
