import * as THREE from 'three';

const ROWS = new Map([
  ['a', { label: 'N', z: -25 }],
  ['b', { label: 'M', z: 0 }],
  ['c', { label: 'S', z: 25 }],
]);

// Geschlossene Buchstabenkonturen in Metern, mittig um den Ursprung.
const LETTERS = {
  N: [
    [-0.39, -0.47], [-0.22, -0.47], [-0.22, 0.16],
    [0.23, -0.47], [0.39, -0.47], [0.39, 0.47],
    [0.22, 0.47], [0.22, -0.16], [-0.23, 0.47],
    [-0.39, 0.47],
  ],
  M: [
    [-0.44, -0.47], [-0.27, -0.47], [-0.27, 0.17],
    [0, -0.15], [0.27, 0.17], [0.27, -0.47],
    [0.44, -0.47], [0.44, 0.47], [0.29, 0.47],
    [0, 0.12], [-0.29, 0.47], [-0.44, 0.47],
  ],
  S: [
    [-0.33, 0.47], [0.38, 0.47], [0.38, 0.30],
    [-0.22, 0.30], [-0.22, 0.09], [0.29, 0.09],
    [0.39, -0.01], [0.39, -0.37], [0.29, -0.47],
    [-0.38, -0.47], [-0.38, -0.30], [0.22, -0.30],
    [0.22, -0.08], [-0.28, -0.08], [-0.39, 0.03],
    [-0.39, 0.37],
  ],
};

function createLetterGeometry(label) {
  const [first, ...rest] = LETTERS[label];
  const shape = new THREE.Shape();
  shape.moveTo(first[0], first[1]);
  for (const [x, y] of rest) shape.lineTo(x, y);
  shape.closePath();
  return new THREE.ShapeGeometry(shape);
}

/**
 * Erzeugt eine Messstele mit 1,8 × 5 × 1,8 m (X × Y × Z).
 * a = Nord, b = Mitte, c = Süd. Der lokale Ursprung liegt am Fuß.
 * Zur Kartenplatzierung: stele.position.set(0, 0, stele.userData.rowZ).
 * Die Spielsteuerung schaltet das Leuchtband über stele.setActive(boolean).
 */
export function createMeridianMessstele(variant = 'a') {
  const row = ROWS.get(variant);
  if (!row) {
    throw new RangeError('Messstelenvariante muss a, b oder c sein.');
  }

  const stele = new THREE.Group();
  stele.name = `Meridian-Messstele-${row.label}`;

  // Die Boxen bilden gemeinsam die feste Kollision im lokalen Raum der Gruppe.
  const collisionBoxes = [];
  Object.assign(stele.userData, {
    variant,
    row: row.label,
    rowZ: row.z,
    active: false,
    collider: { type: 'compound', boxes: collisionBoxes },
  });

  const stone = new THREE.MeshStandardMaterial({
    color: 0xeceeea,
    roughness: 0.84,
  });
  const plinth = new THREE.MeshStandardMaterial({
    color: 0xc4c8c5,
    roughness: 0.91,
  });
  const frame = new THREE.MeshStandardMaterial({
    color: 0x747e81,
    roughness: 0.65,
  });
  const panel = new THREE.MeshStandardMaterial({
    color: 0x161e24,
    roughness: 0.93,
  });
  const lettering = new THREE.MeshStandardMaterial({
    color: 0xf5f7f7,
    roughness: 0.76,
  });
  const lightBand = new THREE.MeshStandardMaterial({ roughness: 0.55 });

  function addBlock(name, width, bottom, top, material) {
    const height = top - bottom;
    const centerY = (bottom + top) / 2;
    const mesh = new THREE.Mesh(
      new THREE.BoxGeometry(width, height, width),
      material,
    );
    mesh.name = name;
    mesh.position.y = centerY;
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    stele.add(mesh);

    collisionBoxes.push({
      type: 'box',
      center: [0, centerY, 0],
      size: [width, height, width],
    });
  }

  const shaftWidth = 1.36;
  addBlock('Sockel', 1.8, 0, 0.28, plinth);
  addBlock('Sockelabsatz', 1.6, 0.28, 0.46, stone);
  addBlock('Schaft', shaftWidth, 0.46, 4.34, stone);
  addBlock('Leuchtbandfassung', 1.46, 4.34, 4.46, frame);
  addBlock('Leuchtband', shaftWidth, 4.46, 4.81, lightBand);
  addBlock('Abdeckplatte', 1.5, 4.81, 5, stone);

  const frameGeometry = new THREE.PlaneGeometry(1.2, 1.44);
  const panelGeometry = new THREE.PlaneGeometry(1.12, 1.36);
  const letterGeometry = createLetterGeometry(row.label);

  // Je eine nach außen gerichtete Tafel: Das Zeichen ist nie spiegelverkehrt.
  for (const [side, name] of [[-1, 'West'], [1, 'Ost']]) {
    const sign = new THREE.Group();
    sign.name = `Reihenkennung-${name}`;
    sign.position.set(side * shaftWidth / 2, 3.49, 0);
    sign.rotation.y = side * Math.PI / 2;

    const frameMesh = new THREE.Mesh(frameGeometry, frame);
    frameMesh.position.z = 0.002;
    const panelMesh = new THREE.Mesh(panelGeometry, panel);
    panelMesh.position.z = 0.004;
    const letterMesh = new THREE.Mesh(letterGeometry, lettering);
    letterMesh.name = row.label;
    letterMesh.position.z = 0.006;

    sign.add(frameMesh, panelMesh, letterMesh);
    stele.add(sign);
  }

  stele.setActive = (active) => {
    const enabled = Boolean(active);
    stele.userData.active = enabled;
    lightBand.color.setHex(enabled ? 0xffffff : 0x586368);
    lightBand.emissive.setHex(enabled ? 0xffffff : 0x000000);
    lightBand.emissiveIntensity = enabled ? 2 : 0;
  };

  stele.setActive(false);
  return stele;
}
