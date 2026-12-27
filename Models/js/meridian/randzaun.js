import * as THREE from 'three';

export function createMeridianRandzaun(variant = 'a') {
  const width = 8;
  const height = 3;
  const depth = 0.6;

  const group = new THREE.Group();
  group.name = 'meridian-randzaun';

  // Lokaler Quader: Die Kollisionsintegration übernimmt die Welttransformation
  // der Gruppe, damit sich der Quader beim Drehen des Segments mitdreht.
  group.userData.colliders = [
    { type: 'box', center: [0, height / 2, 0], size: [width, height, depth] },
  ];

  // Gerade Segmente im 8-m-Raster setzen. An Ecken die Endpunkte ihrer
  // Mittellinien zusammenlegen: Bei 90° überlappen die Quader um 0,3 × 0,3 m.
  const alternate = variant === 'b';
  const granite = new THREE.MeshStandardMaterial({
    color: alternate ? 0x777873 : 0x898a83,
    roughness: 0.94,
  });
  const coping = new THREE.MeshStandardMaterial({
    color: alternate ? 0x9b9c94 : 0xadaea5,
    roughness: 0.85,
  });
  const steel = new THREE.MeshStandardMaterial({
    color: alternate ? 0x51595b : 0x626c6e,
    roughness: 0.55,
    metalness: 0.55,
  });

  function boxGeometry(x, y, z) {
    return new THREE.BoxGeometry(x, y, z);
  }

  function addMesh(name, geometry, material, x, y, z = 0) {
    const mesh = new THREE.Mesh(geometry, material);
    mesh.name = name;
    mesh.position.set(x, y, z);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    group.add(mesh);
  }

  addMesh('Granitsockel', boxGeometry(width, 0.42, 0.54), granite, 0, 0.21);
  addMesh('Sockelabdeckung', boxGeometry(width, 0.08, depth), coping, 0, 0.46);

  const railGeometry = boxGeometry(width, 0.1, 0.14);
  addMesh('Unterer Holm', railGeometry, steel, 0, 0.66);
  addMesh('Oberer Holm', railGeometry, steel, 0, height - 0.05);

  const postWidth = 0.16;
  const postInset = width / 2 - postWidth / 2;
  const postGeometry = boxGeometry(postWidth, 2.4, 0.2);
  const postPositions = [-postInset, 0, postInset];

  for (const x of postPositions) {
    addMesh('Pfosten', postGeometry, steel, x, 1.7);
  }

  const barGeometry = boxGeometry(0.035, 2.19, 0.035);
  const barsPerBay = 22;

  for (let bay = 0; bay < postPositions.length - 1; bay += 1) {
    const left = postPositions[bay] + postWidth / 2;
    const right = postPositions[bay + 1] - postWidth / 2;
    const spacing = (right - left) / (barsPerBay + 1);

    for (let bar = 1; bar <= barsPerBay; bar += 1) {
      addMesh('Gitterstab', barGeometry, steel, left + bar * spacing, 1.805);
    }
  }

  return group;
}
