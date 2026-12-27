import * as THREE from 'three';

export function createKranBock(variant = 'a') {
  const group = new THREE.Group();
  group.name = 'kranBock';
  group.userData.variant = variant;

  // Eine Stütze pro Instanz. Der Ursprung liegt mittig auf dem Hallenboden.
  // Die Halle platziert die Stützen bei (0, 0, -30) und (0, 0, 30).
  // Außenmaß (X × Z × Y): 2,4 × 2,4 × 6,6 m.
  const steel = new THREE.MeshStandardMaterial({
    color: 0x39454c,
    metalness: 0.65,
    roughness: 0.48,
  });
  const edgeSteel = new THREE.MeshStandardMaterial({
    color: 0x232b30,
    metalness: 0.7,
    roughness: 0.5,
  });
  const yellow = new THREE.MeshStandardMaterial({
    color: 0xf0b927,
    metalness: 0.3,
    roughness: 0.53,
  });
  const boltSteel = new THREE.MeshStandardMaterial({
    color: 0x758089,
    metalness: 0.8,
    roughness: 0.4,
  });

  function addMesh(name, geometry, material, x, y, z) {
    const mesh = new THREE.Mesh(geometry, material);
    mesh.name = name;
    mesh.position.set(x, y, z);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    group.add(mesh);
    return mesh;
  }

  function box(name, width, height, depth, x, y, z, material) {
    return addMesh(
      name,
      new THREE.BoxGeometry(width, height, depth),
      material,
      x,
      y,
      z,
    );
  }

  box('Fussplatte', 2.4, 0.28, 2.4, 0, 0.14, 0, edgeSteel);
  box('Sockel', 1.6, 0.44, 1.6, 0, 0.5, 0, steel);
  box('Stahlstuetze', 1.2, 5.28, 1.2, 0, 3.36, 0, steel);

  // Durchgehende Versteifungsrippen auf allen vier Seiten.
  for (const side of [-1, 1]) {
    box('Laengsrippe X', 0.22, 5.28, 0.18, side * 0.68, 3.36, 0, edgeSteel);
    box('Laengsrippe Z', 0.18, 5.28, 0.22, 0, 3.36, side * 0.68, edgeSteel);
  }

  // Die Oberkante der Lagerplatte schließt bei y = 6,6 m an die Traverse an.
  box('Kranlager', 1.8, 0.36, 1.8, 0, 6.18, 0, yellow);
  box('Lagerplatte', 2.4, 0.24, 2.4, 0, 6.48, 0, edgeSteel);

  const washerGeometry = new THREE.CylinderGeometry(0.13, 0.13, 0.03, 12);
  const nutGeometry = new THREE.CylinderGeometry(0.092, 0.092, 0.08, 6);
  for (const x of [-0.94, 0.94]) {
    for (const z of [-0.94, 0.94]) {
      addMesh('Unterlegscheibe', washerGeometry, boltSteel, x, 0.295, z);
      addMesh('Ankermutter', nutGeometry, boltSteel, x, 0.35, z);
    }
  }

  return group;
}
