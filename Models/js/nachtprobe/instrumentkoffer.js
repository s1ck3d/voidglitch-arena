import * as THREE from 'three';

// Nachtprobe – Instrumentenkoffer-Stapel (1,0 × 0,4 m, Höhe ~0,9 m).
// Ursprung: Boden. Zwei bis drei geformte Koffer (Celli/Kontrabässe) mit
// Messingkanten, gestapelt und versetzt. Variante a: 2 Koffer liegend,
// b: 1 Koffer stehend + aufgesetzter Violinkasten.
const unitBox = new THREE.BoxGeometry(1, 1, 1);
const unitCyl = new THREE.CylinderGeometry(0.5, 0.5, 1, 12);

const mats = {
  shell: new THREE.MeshStandardMaterial({ color: 0x2c2730, roughness: 0.66 }),
  shellB: new THREE.MeshStandardMaterial({ color: 0x33292c, roughness: 0.66 }),
  trim: new THREE.MeshStandardMaterial({ color: 0xb4874b, metalness: 0.7, roughness: 0.42 }),
  ink: new THREE.MeshStandardMaterial({ color: 0x1a1720, roughness: 0.88 }),
  ivory: new THREE.MeshStandardMaterial({ color: 0xd9c8b5, roughness: 0.7 }),
  strap: new THREE.MeshStandardMaterial({ color: 0x3d2138, roughness: 0.92 }),
};

export function createInstrumentkoffer(variant = 'a') {
  const group = new THREE.Group();
  group.name = `Nachtprobe_Koffer_${variant}`;

  const batches = new Map();
  const pose = new THREE.Object3D();
  function box(mat, x, y, z, w, h, d, ry = 0, rz = 0) {
    let byMat = batches.get(unitBox);
    if (!byMat) batches.set(unitBox, byMat = new Map());
    let list = byMat.get(mat);
    if (!list) byMat.set(mat, list = []);
    pose.position.set(x, y, z);
    pose.rotation.set(0, ry, rz);
    pose.scale.set(w, h, d);
    pose.updateMatrix();
    list.push(pose.matrix.clone());
  }
  function cylY(mat, x, y, z, dia, h) {
    let byMat = batches.get(unitCyl);
    if (!byMat) batches.set(unitCyl, byMat = new Map());
    let list = byMat.get(mat);
    if (!list) byMat.set(mat, list = []);
    pose.position.set(x, y, z);
    pose.rotation.set(0, 0, 0);
    pose.scale.set(dia, h, dia);
    pose.updateMatrix();
    list.push(pose.matrix.clone());
  }

  // Ein liegender Koffer: Läufer mit gewölbtem Deckel + Messingbänder
  function caseFlat(cx, cy, cz, ry, mat) {
    box(mat, cx, cy + 0.09, cz, 1.0, 0.18, 0.38, ry);
    box(mat, cx, cy + 0.2, cz, 0.9, 0.06, 0.34, ry);      // gewölbter Deckel
    box(mats.trim, cx, cy + 0.015, cz, 1.02, 0.03, 0.4, ry);
    // Zwei Schnallenbänder um den Koffer
    for (const off of [-0.28, 0.28]) {
      const bx = cx + Math.cos(ry) * off, bz = cz - Math.sin(ry) * off;
      box(mats.trim, bx, cy + 0.12, bz, 0.05, 0.21, 0.395, ry);
    }
    // Etikett
    box(mats.ivory, cx + 0.4 * Math.cos(ry), cy + 0.16, cz + 0.19, 0.12, 0.06, 0.005, ry);
    // Griff
    box(mats.ink, cx - 0.4 * Math.cos(ry), cy + 0.235, cz, 0.12, 0.03, 0.06, ry);
  }

  if (variant === 'b') {
    // Stehender Cellokoffer an der Wand + Violinkasten obendrauf
    box(mats.shell, 0, 0.7, 0, 0.42, 1.4, 0.2);
    box(mats.shell, 0, 1.42, 0, 0.36, 0.1, 0.19);        // Hals-Ausbau
    box(mats.trim, 0, 0.03, 0, 0.44, 0.06, 0.22);
    box(mats.trim, 0, 0.7, 0.105, 0.1, 1.36, 0.015);
    cylY(mats.ink, 0, 0.55, -0.12, 0.07, 0.05);          // Resonanz-Polster
    // Violinkasten quer obendrauf
    caseFlat(0.02, 1.46, 0, Math.PI / 2, mats.shellB);
  } else {
    caseFlat(0, 0, 0, 0.1, mats.shell);
    caseFlat(0.08, 0.24, -0.03, -0.18, mats.shellB);
    // Gurt um beide
    box(mats.strap, -0.1, 0.26, 0.19, 0.06, 0.32, 0.02, 0.08);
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
