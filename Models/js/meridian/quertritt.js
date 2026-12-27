import * as THREE from 'three';

export function createMeridianQuertritt(variant = 'a') {
  const width = 5;
  const depth = 16;
  const thickness = 0.08;

  const group = new THREE.Group();
  group.name = 'meridian-quertritt';
  group.userData.variant = variant;

  // Der lokale Ursprung liegt auf Bodenniveau. Das Modul ist rein visuell
  // und wird ohne eigenen Collider auf dem durchgehenden Feldboden platziert.
  const paving = new THREE.MeshStandardMaterial({
    color: 0x77736a,
    roughness: 0.96,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -1,
  });

  const inlay = new THREE.MeshStandardMaterial({
    color: 0xc9c3b4,
    roughness: 0.9,
    polygonOffset: true,
    polygonOffsetFactor: -2,
    polygonOffsetUnits: -2,
  });

  const slab = new THREE.Mesh(
    new THREE.BoxGeometry(width, thickness, depth),
    paving,
  );
  slab.name = 'Bündiger Belag';
  slab.position.y = -thickness / 2;
  slab.receiveShadow = true;
  group.add(slab);

  function addInlay(name, geometry, x, z) {
    const mesh = new THREE.Mesh(geometry, inlay);
    mesh.name = name;
    mesh.rotation.x = -Math.PI / 2;
    mesh.position.set(x, 0, z);
    mesh.receiveShadow = true;
    group.add(mesh);
  }

  // Unterbrochene Randmarken ohne Pfeile: aus beiden Richtungen gleich lesbar.
  const edgeDash = new THREE.PlaneGeometry(0.1, 1.35);
  for (const x of [-2.15, 2.15]) {
    for (const z of [-6.5, -4, -1.5, 1.5, 4, 6.5]) {
      addInlay('Randmarke', edgeDash, x, z);
    }
  }

  const threshold = new THREE.PlaneGeometry(2.8, 0.12);
  for (const z of [-7.25, 7.25]) {
    addInlay('Endmarke', threshold, 0, z);
  }

  return group;
}
