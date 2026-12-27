import * as THREE from 'three';

export function createKlanggartenTuningFork(variant = 'a') {
  const group = new THREE.Group();
  group.name = 'Klanggarten – Stimmgabel';

  // Lokal: X = Breite, Y = Höhe, Z = Tiefe. Y = 0 liegt auf dem Portalscheitel.
  const mountMaterial = new THREE.MeshStandardMaterial({
    color: 0x67616e,
    metalness: 0.18,
    roughness: 0.82,
  });
  const stemMaterial = new THREE.MeshStandardMaterial({
    color: 0x9e855a,
    metalness: 0.58,
    roughness: 0.48,
  });
  const forkMaterial = new THREE.MeshStandardMaterial(
    variant === 'b'
      ? { color: 0x788575, metalness: 0.35, roughness: 0.85 }
      : { color: 0xd9c594, metalness: 0.72, roughness: 0.24 },
  );

  function addMesh(name, geometry, material, y) {
    const mesh = new THREE.Mesh(geometry, material);
    mesh.name = name;
    mesh.position.y = y;
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    group.add(mesh);
  }

  addMesh(
    'Montagefuß',
    new THREE.BoxGeometry(0.76, 0.14, 0.55),
    mountMaterial,
    0.07,
  );
  addMesh(
    'Sockelkragen',
    new THREE.BoxGeometry(0.49, 0.10, 0.40),
    stemMaterial,
    0.18,
  );
  addMesh(
    'Schaft',
    new THREE.BoxGeometry(0.28, 0.42, 0.27),
    stemMaterial,
    0.41,
  );

  // Beide Zinken und der gerundete Bügel bilden ein durchgehendes Profil.
  const profile = new THREE.Shape();
  profile.moveTo(-1.00, 2.34);
  profile.lineTo(-1.00, 1.34);
  profile.bezierCurveTo(-1.00, 0.83, -0.64, 0.47, 0, 0.47);
  profile.bezierCurveTo(0.64, 0.47, 1.00, 0.83, 1.00, 1.34);
  profile.lineTo(1.00, 2.34);
  profile.quadraticCurveTo(1.00, 2.40, 0.94, 2.40);
  profile.lineTo(0.70, 2.40);
  profile.quadraticCurveTo(0.64, 2.40, 0.64, 2.34);
  profile.lineTo(0.64, 1.34);
  profile.bezierCurveTo(0.64, 1.02, 0.43, 0.82, 0, 0.82);
  profile.bezierCurveTo(-0.43, 0.82, -0.64, 1.02, -0.64, 1.34);
  profile.lineTo(-0.64, 2.34);
  profile.quadraticCurveTo(-0.64, 2.40, -0.70, 2.40);
  profile.lineTo(-0.94, 2.40);
  profile.quadraticCurveTo(-1.00, 2.40, -1.00, 2.34);
  profile.closePath();

  const geometry = new THREE.ExtrudeGeometry(profile, {
    depth: 0.30,
    steps: 1,
    curveSegments: 16,
    bevelEnabled: true,
    bevelThickness: 0.03,
    bevelSize: 0.025,
    bevelSegments: 3,
  });

  // Die Fase ist in den Zielmaßen enthalten. Der Fuß bestimmt die Gesamttiefe.
  geometry.computeBoundingBox();
  const bounds = geometry.boundingBox;
  const size = bounds.getSize(new THREE.Vector3());
  const center = bounds.getCenter(new THREE.Vector3());
  geometry.translate(-center.x, -bounds.min.y, -center.z);
  geometry.scale(2.00 / size.x, (2.40 - 0.47) / size.y, 0.36 / size.z);

  addMesh('Stimmgabelbügel mit Zinken', geometry, forkMaterial, 0.47);

  return group;
}