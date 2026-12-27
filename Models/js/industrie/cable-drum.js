import * as THREE from 'three';

// Glutwerk 04 – Kabeltrommel (Ø 1,3 m, Breite 0,9 m). Ursprung: Bodenmitte,
// Trommelachse entlang Z. Variante a: aufrecht, b: liegend (auf Rahmen).
const unitCyl = new THREE.CylinderGeometry(0.5, 0.5, 1, 18);
const unitBox = new THREE.BoxGeometry(1, 1, 1);

const mats = {
  drum: new THREE.MeshStandardMaterial({ color: 0x4a4038, roughness: 0.9 }),
  flange: new THREE.MeshStandardMaterial({ color: 0x55493f, roughness: 0.86 }),
  cable: new THREE.MeshStandardMaterial({ color: 0x181c1f, roughness: 0.95 }),
  steel: new THREE.MeshStandardMaterial({ color: 0x798892, roughness: 0.55, metalness: 0.55 }),
  ink: new THREE.MeshStandardMaterial({ color: 0x07141a, roughness: 0.9, metalness: 0.3 }),
  coral: new THREE.MeshStandardMaterial({ color: 0xff6a3d, roughness: 0.7 }),
};

export function createCableDrum(variant = 'a') {
  const group = new THREE.Group();
  group.name = `Glutwerk_Kabeltrommel_${variant}`;
  const lying = variant === 'b';

  const batches = new Map();
  const pose = new THREE.Object3D();
  function part(geo, mat, x, y, z, sx, sy, sz, rx = 0, ry = 0, rz = 0) {
    let byMat = batches.get(geo);
    if (!byMat) batches.set(geo, byMat = new Map());
    let list = byMat.get(mat);
    if (!list) byMat.set(mat, list = []);
    pose.position.set(x, y, z);
    pose.rotation.set(rx, ry, rz);
    pose.scale.set(sx, sy, sz);
    pose.updateMatrix();
    list.push(pose.matrix.clone());
  }
  // Zylinder mit Y-Achse; für Achse entlang Z: rx = π/2.
  const cylZ = (mat, x, y, z, dia, h) => part(unitCyl, mat, x, y, z, dia, h, dia, Math.PI / 2);

  // Kern: Kabelwicklung zwischen zwei Flanschen
  cylZ(mats.cable, 0, 0.65, 0, 1.0, 0.62);
  // Flansche mit ausgesparter Nabe (außen + innen)
  for (const z of [-0.445, 0.445]) {
    cylZ(mats.flange, 0, 0.65, z, 1.3, 0.06);
    cylZ(mats.flange, 0, 0.65, z, 0.86, 0.08);
  }
  cylZ(mats.drum, 0, 0.65, -0.405, 0.86, 0.02);
  cylZ(mats.drum, 0, 0.65, 0.405, 0.86, 0.02);
  // Kabelspiral-Andeutung: Ringwülste auf der Wicklung
  for (const z of [-0.2, -0.07, 0.06, 0.19]) {
    cylZ(mats.cable, 0, 0.65, z, 1.02, 0.035);
  }
  // Nabe + Achse
  cylZ(mats.steel, 0, 0.65, 0, 0.2, 1.06);
  cylZ(mats.ink, 0, 0.65, 0.56, 0.12, 0.16);

  if (lying) {
    // Auf Rotlicht-Warnung: quer gerollt, liegend auf dem Boden
    group.rotation.z = Math.PI / 2;
    group.position.set(0, 0.66, 0);
    // Keil-Unterlage damit die Trommel nicht rollt
    part(unitBox, mats.ink, -0.2, -0.36, -0.42, 0.3, 0.2, 0.22);
    part(unitBox, mats.ink, -0.2, -0.36, 0.42, 0.3, 0.2, 0.22);
    // Restkabel abgewickelt, auf dem Boden liegend
    part(unitBox, mats.cable, 0.62, -0.63, 0.1, 0.9, 0.045, 0.34);
    part(unitBox, mats.cable, 0.75, -0.6, -0.32, 0.6, 0.04, 0.2, 0, 0.4);
  } else {
    // Abgewickeltes Kabelende vom Flansch bis zum Boden
    part(unitBox, mats.cable, 0.3, -0.05, 0.55, 0.05, 0.7, 0.05, 0, 0, 0.35);
    part(unitBox, mats.cable, 0.5, -0.6, 0.42, 0.4, 0.04, 0.2, 0, 0.5);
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
