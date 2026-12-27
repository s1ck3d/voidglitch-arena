import * as THREE from 'three';

export function createFaltbuchFoldRail(variant = 'a') {
  const rail = new THREE.Group();
  rail.name = `Faltbuch-Falzgeländer-${variant === 'b' ? 'b' : 'a'}`;

  // Maße in Metern: 2,00 entlang X, 0,95 nach oben, 0,18 entlang Z.
  // Der Ursprung liegt mittig auf der Aufstellfläche (Y = 0).
  const frame = new THREE.MeshStandardMaterial({
    color: 0x303a40,
    roughness: 0.55,
    metalness: 0.35,
  });
  const sheet = new THREE.MeshStandardMaterial({
    color: 0x87999e,
    roughness: 0.65,
    metalness: 0.25,
  });
  const stripe = new THREE.MeshStandardMaterial({
    color: 0xffd56a,
    roughness: 0.7,
  });

  function addBox(name, width, height, depth, x, y, z, material) {
    const mesh = new THREE.Mesh(
      new THREE.BoxGeometry(width, height, depth),
      material,
    );
    mesh.name = name;
    mesh.position.set(x, y, z);
    mesh.castShadow = material !== stripe;
    mesh.receiveShadow = true;
    rail.add(mesh);
  }

  for (const x of [-0.96, 0, 0.96]) {
    addBox('Fußplatte', 0.08, 0.018, 0.18, x, 0.009, 0, frame);
    addBox('Pfosten', 0.05, 0.887, 0.068, x, 0.4615, 0, frame);
  }

  addBox('Handlauf', 2, 0.05, 0.12, 0, 0.925, 0, frame);
  addBox('Untergurt', 2, 0.04, 0.066, 0, 0.12, 0, frame);

  // Gefalteter Blechquerschnitt in der YZ-Ebene.
  const folds = [
    [0.13, 0],
    [0.32, 0.031],
    [0.52, -0.027],
    [0.71, 0.025],
    [0.905, 0],
  ];
  const halfThickness = 0.004;
  const profile = new THREE.Shape();
  profile.moveTo(-folds[0][1] - halfThickness, folds[0][0]);
  for (const [y, z] of folds.slice(1)) {
    profile.lineTo(-z - halfThickness, y);
  }
  for (const [y, z] of [...folds].reverse()) {
    profile.lineTo(-z + halfThickness, y);
  }
  profile.closePath();

  const panelGeometry = new THREE.ExtrudeGeometry(profile, {
    depth: 0.91,
    bevelEnabled: false,
  });
  panelGeometry.rotateY(Math.PI / 2);

  for (const x of [-0.935, 0.025]) {
    const panel = new THREE.Mesh(panelGeometry, sheet);
    panel.name = 'Gefaltetes Füllblech';
    panel.position.x = x;
    panel.castShadow = true;
    panel.receiveShadow = true;
    rail.add(panel);
  }

  // Nur die Randmarkierung unterscheidet sich; der Handlauf bleibt durchgehend.
  for (const z of [-0.0605, 0.0605]) {
    if (variant === 'b') {
      for (let i = 0; i < 10; i++) {
        addBox('Randstrich', 0.12, 0.012, 0.001, (i - 4.5) * 0.19, 0.925, z, stripe);
      }
    } else {
      addBox('Randlinie', 1.88, 0.012, 0.001, 0, 0.925, z, stripe);
    }
  }

  return rail;
}
