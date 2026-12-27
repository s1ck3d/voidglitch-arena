import * as THREE from 'three';

const WIDTH = 8;
const DEPTH = 4;
const THICKNESS = 0.05;
const GOAL_X = 32;

const VARIANTS = {
  a: { owner: 'west', winner: 'east', outward: -1, color: 0x2457c5 },
  b: { owner: 'east', winner: 'west', outward: 1, color: 0xe85b38 },
};

/**
 * Zielbucht ohne blockierende Kollision. Variante a steht im Westen,
 * Variante b im Osten. Die Oberkante und die Markierungen liegen auf Y = 0.
 *
 * Nach jedem Bewegungsschritt checkSledCrossing(vorher, nachher) mit der
 * Schlittenmitte in Weltkoordinaten aufrufen. Die Methode liefert das
 * siegreiche Team ('west' oder 'east') oder null. Der Rundencontroller
 * verarbeitet das Ergebnis; Spielfiguren werden nicht geprüft.
 *
 * @param {'a' | 'b'} variant
 * @returns {THREE.Group}
 */
export function createSchneekehreZielbucht(variant = 'a') {
  if (variant !== 'a' && variant !== 'b') {
    throw new RangeError(`Unbekannte Zielbucht-Variante: ${variant}`);
  }

  const { owner, winner, outward, color } = VARIANTS[variant];
  const goal = new THREE.Group();
  goal.name = `schneekehre-zielbucht-${variant}`;
  goal.position.x = outward * GOAL_X;
  goal.userData.collidable = false;
  goal.userData.goal = {
    owner,
    winner,
    trigger: 'sled-center',
    lineX: 0,
    halfWidth: WIDTH / 2,
    outward,
  };

  // Polygonoffset hält die Markierungen sichtbar, ohne sie anzuheben.
  const makeMaterial = (baseColor, layer) =>
    new THREE.MeshStandardMaterial({
      color: baseColor,
      roughness: 0.92,
      polygonOffset: true,
      polygonOffsetFactor: -layer,
      polygonOffsetUnits: -layer,
    });

  const surface = makeMaterial(0xb9cad6, 1);
  const backing = makeMaterial(0x253444, 2);
  const team = makeMaterial(color, 3);
  const white = makeMaterial(0xffffff, 4);

  const floor = new THREE.Mesh(
    new THREE.BoxGeometry(DEPTH, THICKNESS, WIDTH),
    surface,
  );
  floor.name = 'buchtboden';
  floor.position.y = -THICKNESS / 2;
  goal.add(floor);

  function addDecal(name, geometry, material, x, z) {
    const mesh = new THREE.Mesh(geometry, material);
    mesh.name = name;
    mesh.rotation.x = -Math.PI / 2;
    mesh.position.set(x, 0, z);
    goal.add(mesh);
  }

  function addStrip(name, sizeX, sizeZ, x, z, material) {
    addDecal(name, new THREE.PlaneGeometry(sizeX, sizeZ), material, x, z);
  }

  function addSymbol(name, points, x, z) {
    const shape = new THREE.Shape();
    shape.moveTo(points[0][0], -points[0][1]);
    for (const [dx, dz] of points.slice(1)) {
      shape.lineTo(dx, -dz);
    }
    shape.closePath();
    addDecal(name, new THREE.ShapeGeometry(shape), white, x, z);
  }

  addStrip('ziellinie-kontrast', 0.46, WIDTH, 0, 0, backing);
  addStrip('ziellinie', 0.16, WIDTH, 0, 0, white);
  for (const side of [-1, 1]) {
    addStrip('ziellinie-teamkante', 0.07, WIDTH, side * 0.16, 0, team);

    // Die Teambadges liegen seitlich der sechs Meter breiten Fahrspur.
    const x = outward * 1.08;
    const z = side * 3.48;
    addStrip('teambadge-rahmen', 1.38, 0.78, x, z, backing);
    addStrip('teambadge-feld', 1.26, 0.66, x, z, team);

    if (owner === 'west') {
      const chevron = [
        [-0.22, 0], [0.02, -0.23], [0.18, -0.23],
        [-0.06, 0], [0.18, 0.23], [0.02, 0.23],
      ];
      addSymbol('doppelwinkel-links', chevron, x - 0.15, z);
      addSymbol('doppelwinkel-rechts', chevron, x + 0.15, z);
    } else {
      addSymbol(
        'raute',
        [[-0.31, 0], [0, -0.23], [0.31, 0], [0, 0.23]],
        x,
        z,
      );
    }
  }

  const inverse = new THREE.Matrix4();
  const from = new THREE.Vector3();
  const to = new THREE.Vector3();

  goal.checkSledCrossing = (previousCenterWorld, currentCenterWorld) => {
    goal.updateWorldMatrix(true, false);
    inverse.copy(goal.matrixWorld).invert();
    from.copy(previousCenterWorld).applyMatrix4(inverse);
    to.copy(currentCenterWorld).applyMatrix4(inverse);

    // Nur von der Bahnseite in Richtung Kartenrand; Stillstand und Rückfahrt
    // zählen nicht. Auch ein langer Simulationsschritt kann die Linie treffen.
    const start = outward * from.x;
    const end = outward * to.x;
    if (!(start < 0 && end >= 0)) return null;

    const t = -start / (end - start);
    const crossingZ = THREE.MathUtils.lerp(from.z, to.z, t);

    // Geprüft wird die Projektion der Schlittenmitte auf die bodengleiche Linie.
    return Math.abs(crossingZ) <= WIDTH / 2 ? winner : null;
  };

  return goal;
}