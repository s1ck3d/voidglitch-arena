import * as THREE from 'three';

// Glutwerk 04 – Lüfteraggregat (1,4 × 1,2 m, Höhe 1,1 m). Ursprung: Boden.
// Axialgebläse in Stahlrahmen. Variante a: laufend (rotierender Rotor via
// userData.update), b: stillstehend mit Freigebläse.
const unitBox = new THREE.BoxGeometry(1, 1, 1);
const unitCyl = new THREE.CylinderGeometry(0.5, 0.5, 1, 12);

const mats = {
  frame: new THREE.MeshStandardMaterial({ color: 0x2c363b, roughness: 0.6, metalness: 0.5 }),
  steel: new THREE.MeshStandardMaterial({ color: 0x798892, roughness: 0.5, metalness: 0.6 }),
  ink: new THREE.MeshStandardMaterial({ color: 0x07141a, roughness: 0.9 }),
  petrol: new THREE.MeshStandardMaterial({ color: 0x1f6a72, roughness: 0.6, metalness: 0.35 }),
  coral: new THREE.MeshStandardMaterial({ color: 0xff6a3d, roughness: 0.7 }),
  rotor: new THREE.MeshStandardMaterial({ color: 0x435158, roughness: 0.45, metalness: 0.7 }),
};

export function createFanUnit(variant = 'a') {
  const group = new THREE.Group();
  group.name = `Glutwerk_Lüfter_${variant}`;
  const running = variant !== 'b';

  const batches = new Map();
  const pose = new THREE.Object3D();
  function box(mat, x, y, z, w, h, d, ry = 0) {
    let byMat = batches.get(unitBox);
    if (!byMat) batches.set(unitBox, byMat = new Map());
    let list = byMat.get(mat);
    if (!list) byMat.set(mat, list = []);
    pose.position.set(x, y, z);
    pose.rotation.set(0, ry, 0);
    pose.scale.set(w, h, d);
    pose.updateMatrix();
    list.push(pose.matrix.clone());
  }
  function cyl(mat, x, y, z, dia, h, rx = 0) {
    let byMat = batches.get(unitCyl);
    if (!byMat) batches.set(unitCyl, byMat = new Map());
    let list = byMat.get(mat);
    if (!list) byMat.set(mat, list = []);
    pose.position.set(x, y, z);
    pose.rotation.set(rx, 0, 0);
    pose.scale.set(dia, h, dia);
    pose.updateMatrix();
    list.push(pose.matrix.clone());
  }

  // Grundrahmen mit Gummipuffern
  box(mats.frame, 0, 0.06, 0, 1.4, 0.12, 1.2);
  for (const x of [-0.6, 0.6]) {
    for (const z of [-0.5, 0.5]) box(mats.ink, x, 0.01, z, 0.16, 0.02, 0.16);
  }
  // Gehäusering frontal (öffnung nach +Z)
  cyl(mats.frame, 0, 0.72, 0.3, 1.05, 0.5, Math.PI / 2);
  cyl(mats.ink, 0, 0.72, 0.32, 0.92, 0.46, Math.PI / 2);
  // Motorblock hinten mit Kühlrippen
  box(mats.petrol, 0, 0.72, -0.32, 0.72, 0.72, 0.5);
  for (let i = 0; i < 4; i++) box(mats.ink, 0, 0.48 + i * 0.16, -0.58, 0.74, 0.03, 0.05);
  // Klemmdose + Korallwarnstreifen
  box(mats.ink, 0.42, 1.16, -0.3, 0.16, 0.14, 0.2);
  box(mats.coral, -0.7, 0.5, 0.61, 0.04, 0.2, 0.03);
  // Schutzgitter (7 horizontale Streben im Ring)
  for (let i = 0; i < 7; i++) {
    const a = -0.42 + i * 0.14;
    box(mats.steel, 0, 0.72 + a, 0.56, 0.94, 0.02, 0.02);
  }

  // Rotor: separates Mesh (rotiert), kein Instancing nötig
  const rotor = new THREE.Group();
  rotor.name = 'Rotor';
  rotor.position.set(0, 0.72, 0.22);
  const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.2, 10), mats.rotor);
  hub.rotation.x = Math.PI / 2;
  rotor.add(hub);
  const bladeGeo = new THREE.BoxGeometry(0.06, 0.36, 0.015);
  for (let i = 0; i < 6; i++) {
    const blade = new THREE.Mesh(bladeGeo, mats.rotor);
    const a = (i / 6) * Math.PI * 2;
    blade.position.set(Math.cos(a) * 0.28, Math.sin(a) * 0.28, 0);
    blade.rotation.z = a + Math.PI / 2.4;
    blade.castShadow = true;
    rotor.add(blade);
  }
  group.add(rotor);
  if (running) {
    rotor.userData.update = function (dt, elapsed) {
      rotor.rotation.z = elapsed * 7.2;
    };
  } else {
    // Variante b: Freigebläse (Gitter fehlt, Rotor sichtbar), still.
    rotor.rotation.z = 0.7;
  }

  for (const [geo, byMat] of batches) {
    for (const [mat, list] of byMat) {
      const mesh = new THREE.InstancedMesh(geo, mat, list.length);
      list.forEach((m, i) => mesh.setMatrixAt(i, m));
      mesh.instanceMatrix.needsUpdate = true;
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      group.add(mesh);
    }
  }
  return group;
}
