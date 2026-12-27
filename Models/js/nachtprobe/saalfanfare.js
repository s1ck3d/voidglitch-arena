import * as THREE from 'three';

// Nachtprobe – Fanfarenständer (Trompeten-Ständer mit Instrument, Höhe
// ~1,35 m). Ursprung: Boden. Für Bühnenränder und Portale; reine Deko,
// keine Solids. Variante a: Messing, b: versilbert.
const unitCyl = new THREE.CylinderGeometry(0.5, 0.5, 1, 10);
const sphereGeo = new THREE.SphereGeometry(1, 12, 10);

const mats = {
  brass: new THREE.MeshStandardMaterial({ color: 0xc79a4e, metalness: 0.85, roughness: 0.3 }),
  silver: new THREE.MeshStandardMaterial({ color: 0xc8ccd4, metalness: 0.88, roughness: 0.26 }),
  wood: new THREE.MeshStandardMaterial({ color: 0x3a2620, roughness: 0.72 }),
  dark: new THREE.MeshStandardMaterial({ color: 0x221c26, roughness: 0.8 }),
};

export function createSaalFanfare(variant = 'a') {
  const group = new THREE.Group();
  group.name = `Nachtprobe_Fanfare_${variant}`;
  const metal = variant === 'b' ? mats.silver : mats.brass;

  const batches = new Map();
  const pose = new THREE.Object3D();
  function cylY(mat, x, y, z, dia, h, tiltX = 0, tiltZ = 0) {
    let byMat = batches.get(unitCyl);
    if (!byMat) batches.set(unitCyl, byMat = new Map());
    let list = byMat.get(mat);
    if (!list) byMat.set(mat, list = []);
    pose.position.set(x, y, z);
    pose.rotation.set(tiltX, 0, tiltZ);
    pose.scale.set(dia, h, dia);
    pose.updateMatrix();
    list.push(pose.matrix.clone());
  }
  function ball(mat, x, y, z, r) {
    let byMat = batches.get(sphereGeo);
    if (!byMat) batches.set(sphereGeo, byMat = new Map());
    let list = byMat.get(mat);
    if (!list) byMat.set(mat, list = []);
    pose.position.set(x, y, z);
    pose.rotation.set(0, 0, 0);
    pose.scale.set(r, r, r);
    pose.updateMatrix();
    list.push(pose.matrix.clone());
  }

  // Dreifuß-Stativ
  for (let i = 0; i < 3; i++) {
    const a = (i / 3) * Math.PI * 2;
    cylY(mats.dark, Math.cos(a) * 0.16, 0.16, Math.sin(a) * 0.16, 0.03, 0.32, Math.sin(a) * 0.5, -Math.cos(a) * 0.5);
  }
  ball(mats.dark, 0, 0.04, 0, 0.09);
  // Standsäule
  cylY(mats.dark, 0, 0.5, 0, 0.035, 0.72);
  cylY(mats.dark, 0, 0.86, 0, 0.1, 0.04); // Ablage
  // Trompete: liegender Konus nach vorn-oben geneigt
  const tilt = -0.5;
  cylY(metal, 0, 0.98, 0.05, 0.045, 0.5, tilt);
  // Schallstück (weite Tute) vorn
  cylY(metal, 0, 1.18, 0.26, 0.09, 0.2, tilt);
  ball(metal, 0, 1.24, 0.31, 0.055);
  // Mundstück hinten
  cylY(metal, 0, 0.8, -0.12, 0.03, 0.1, tilt);
  // Ventil-Zylinder
  cylY(metal, 0.05, 1.0, 0.02, 0.035, 0.09, 0, 0);
  cylY(metal, -0.05, 1.0, 0.02, 0.035, 0.09, 0, 0);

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
