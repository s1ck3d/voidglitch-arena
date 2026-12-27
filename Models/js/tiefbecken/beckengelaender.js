// tiefbecken-pool-rail.js
import * as THREE from 'three';

export function createTiefbeckenPoolRail(variant = 'a') {
  const width = 2;
  const height = 1.25;
  const depth = 0.18;

  const rail = new THREE.Group();
  rail.name = 'Tiefbecken – Beckengeländer';

  const frame = new THREE.MeshStandardMaterial({
    color: 0x20282a,
    metalness: 0.55,
    roughness: 0.38,
  });
  const enamel = new THREE.MeshStandardMaterial({
    color: variant === 'b' ? 0xf1e8d2 : 0x16565b,
    roughness: 0.32,
  });

  function addBox(name, w, h, d, x, y, material) {
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), material);
    mesh.name = name;
    mesh.position.set(x, y, 0);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    rail.add(mesh);
  }

  const sillHeight = 0.07;
  const handrailHeight = 0.08;
  const postWidth = 0.08;
  const panelHeight = height - sillHeight - handrailHeight;
  const panelY = sillHeight + panelHeight / 2;
  const postX = (width - postWidth) / 2;

  // Der Ursprung liegt mittig auf der Aufstellfläche (y = 0).
  addBox('Sockelleiste', width, sillHeight, depth, 0, sillHeight / 2, frame);
  addBox('Handlauf', width, handrailHeight, depth, 0, height - handrailHeight / 2, frame);
  addBox('Linker Pfosten', postWidth, panelHeight, 0.14, -postX, panelY, frame);
  addBox('Rechter Pfosten', postWidth, panelHeight, 0.14, postX, panelY, frame);
  addBox('Emaillefüllung', width - 2 * postWidth, panelHeight, 0.06, 0, panelY, enamel);

  // Lokale Kollisionsbox für den Levelaufbau. An Rampen kein Segment setzen.
  rail.userData.collider = {
    type: 'box',
    size: [width, height, depth],
    center: [0, height / 2, 0],
  };

  return rail;
}
