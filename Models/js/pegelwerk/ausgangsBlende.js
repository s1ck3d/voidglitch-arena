import * as THREE from 'three';

/**
 * Eine blickdichte Ausgangsblende: 8 m breit (X), 0,5 m tief (Z)
 * und 2,8 m hoch (Y). Der Ursprung liegt mittig auf Bodenhöhe.
 * Vier Instanzen ohne Drehung bei x = ±36 und z = ±10,5 platzieren.
 * Die kurzen Seiten bleiben frei, damit die Blende umlaufen werden kann.
 */
export function createAusgangsBlende(variant = 'a') {
  const group = new THREE.Group();
  group.name = 'Ausgangsblende';
  group.userData.variant = variant;

  const frameMaterial = new THREE.MeshStandardMaterial({
    color: 0x253038,
    roughness: 0.77,
    metalness: 0.24,
  });
  const panelMaterial = new THREE.MeshStandardMaterial({
    color: 0x46565e,
    roughness: 0.72,
    metalness: 0.18,
  });
  const edgeMaterial = new THREE.MeshStandardMaterial({
    color: 0xdbad4b,
    roughness: 0.72,
  });

  function addBox(name, geometry, material, x, y, z) {
    const mesh = new THREE.Mesh(geometry, material);
    mesh.name = name;
    mesh.position.set(x, y, z);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    group.add(mesh);
  }

  const plinth = new THREE.BoxGeometry(8, 0.24, 0.5);
  const wall = new THREE.BoxGeometry(8, 2.4, 0.44);
  const cap = new THREE.BoxGeometry(8, 0.16, 0.5);

  addBox('Sockel', plinth, frameMaterial, 0, 0.12, 0);
  addBox('Blickdichter Wandkörper', wall, frameMaterial, 0, 1.44, 0);
  addBox('Abschlussprofil', cap, frameMaterial, 0, 2.72, 0);

  const panel = new THREE.BoxGeometry(2.4, 2.12, 0.024);
  const edgeMark = new THREE.BoxGeometry(0.10, 0.54, 0.02);

  for (const side of [-1, 1]) {
    const face = side < 0 ? 'Nord' : 'Süd';

    for (const [index, x] of [-2.55, 0, 2.55].entries()) {
      addBox(`${face}: Paneel ${index + 1}`, panel, panelMaterial, x, 1.44, side * 0.23);
    }

    for (const x of [-3.86, 3.86]) {
      addBox(
        `${face}: Kantenmarkierung ${x < 0 ? 'West' : 'Ost'}`,
        edgeMark,
        edgeMaterial,
        x,
        1.27,
        side * 0.228,
      );
    }
  }

  return group;
}
