import * as THREE from 'three';

/**
 * Fächerharfe — 6,00 × 2,60 × 0,60 m (Breite × Höhe × Tiefe).
 * Ursprung: mittig an der rückseitigen Unterkante. Die Schauseite zeigt nach +Z.
 * An der Nordwand sitzt der Ursprung 2,80 m über der Lauffläche.
 */
export function createKlanggartenFanHarp(variant = 'a') {
  const harp = new THREE.Group();
  harp.name = 'Klanggarten – Fächerharfe';

  const stone = new THREE.MeshStandardMaterial({
    color: 0xe1cda7,
    roughness: 0.82,
  });
  const brass = new THREE.MeshStandardMaterial({
    color: 0xb79858,
    metalness: 0.62,
    roughness: 0.46,
  });
  const hardware = new THREE.MeshStandardMaterial({
    color: 0x746d7d,
    metalness: 0.35,
    roughness: 0.64,
  });
  const stringMaterial = new THREE.MeshStandardMaterial({
    color: 0xf1d897,
    metalness: 0.48,
    roughness: 0.36,
  });

  function addMesh(name, geometry, material, x = 0, y = 0, z = 0, shadows = true) {
    const mesh = new THREE.Mesh(geometry, material);
    mesh.name = name;
    mesh.position.set(x, y, z);
    mesh.castShadow = shadows;
    mesh.receiveShadow = shadows;
    harp.add(mesh);
    return mesh;
  }

  function addRelief(name, shape, material, back, front) {
    return addMesh(
      name,
      new THREE.ExtrudeGeometry(shape, {
        depth: front - back,
        bevelEnabled: false,
        curveSegments: 48,
      }),
      material,
      0,
      0,
      back,
    );
  }

  const frame = new THREE.Shape();
  frame.moveTo(-3, 1.77);
  frame.quadraticCurveTo(0, 3.43, 3, 1.77);
  frame.lineTo(0.52, 0);
  frame.lineTo(-0.52, 0);
  frame.closePath();

  const opening = new THREE.Path();
  opening.moveTo(-0.4, 0.22);
  opening.lineTo(0.4, 0.22);
  opening.lineTo(2.68, 1.66);
  opening.quadraticCurveTo(0, 3.14, -2.68, 1.66);
  opening.closePath();
  frame.holes.push(opening);
  addRelief('Sandsteinrahmen', frame, stone, 0.16, 0.455);

  const rim = new THREE.Shape();
  rim.moveTo(-2.9, 1.80);
  rim.quadraticCurveTo(0, 3.34, 2.9, 1.80);
  rim.lineTo(2.9, 1.74);
  rim.quadraticCurveTo(0, 3.28, -2.9, 1.74);
  rim.closePath();
  addRelief('Messingkante am Fächerbogen', rim, brass, 0.455, 0.48);

  const bridge = new THREE.Shape();
  bridge.moveTo(-0.59, 0.11);
  bridge.lineTo(-0.65, 0.27);
  bridge.quadraticCurveTo(0, 0.41, 0.65, 0.27);
  bridge.lineTo(0.59, 0.11);
  bridge.closePath();
  addRelief('Saitensteg', bridge, brass, 0.435, 0.52);

  addMesh(
    'Unterer Messingbeschlag',
    new THREE.BoxGeometry(0.82, 0.08, 0.145),
    brass,
    0,
    0.068,
    0.5275,
  );

  const wallPlate = new THREE.BoxGeometry(0.32, 0.32, 0.045);
  const wallSpacer = new THREE.BoxGeometry(0.16, 0.16, 0.135);
  for (const side of [-1, 1]) {
    const x = side * 1.16;
    addMesh('Wandplatte', wallPlate, hardware, x, 0.55, 0.0225);
    addMesh('Wandhalter', wallSpacer, hardware, x, 0.55, 0.1075);
  }

  const pinGeometry = new THREE.CylinderGeometry(0.028, 0.028, 0.09, 12);
  const eyeletGeometry = new THREE.CylinderGeometry(0.022, 0.022, 0.034, 12);
  const stringGeometry = new THREE.CylinderGeometry(0.008, 0.008, 1, 8);
  const up = new THREE.Vector3(0, 1, 0);
  const direction = new THREE.Vector3();
  const stringCount = 12;
  const paired = variant === 'b';

  for (let i = 0; i < stringCount; i += 1) {
    // Beide Varianten haben dieselben äußersten Saiten und dieselben Beschläge.
    const t = paired
      ? -1 + 0.368 * Math.floor(i / 2) + 0.16 * (i % 2)
      : -1 + (2 * i) / (stringCount - 1);

    const upperX = 2.38 * t;
    const upperY = 2.455 - 0.74 * (upperX / 2.68) ** 2;
    const lowerX = 0.51 * t;
    const lowerY = 0.265 - 0.025 * t * t;
    const stringZ = 0.532;

    const pin = addMesh('Stimmwirbel', pinGeometry, brass, upperX, upperY, 0.50);
    pin.rotation.x = Math.PI / 2;

    const eyelet = addMesh('Saitenöse', eyeletGeometry, hardware, lowerX, lowerY, 0.537);
    eyelet.rotation.x = Math.PI / 2;

    direction.set(upperX - lowerX, upperY - lowerY, 0);
    const length = direction.length();
    const string = addMesh(
      `Saite ${i + 1}`,
      stringGeometry,
      stringMaterial,
      (lowerX + upperX) / 2,
      (lowerY + upperY) / 2,
      stringZ,
      false,
    );
    string.scale.y = length;
    string.quaternion.setFromUnitVectors(up, direction.divideScalar(length));
  }

  return harp;
}
