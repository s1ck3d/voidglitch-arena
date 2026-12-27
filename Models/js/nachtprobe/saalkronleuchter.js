import * as THREE from 'three';

// Nachtprobe – Deckenleuchter (Ø 1,3 m, Drop 0,95 m). Ursprung: Decken-
// aufhängung (oben). Für die Saalmitte über dem Konzertflügel; nur Deko,
// kein echtes Licht (das Flackern läuft über userData.update am Prototyp).
// Variante a: warmes Bernstein, b: Mintweiß.
const unitCyl = new THREE.CylinderGeometry(0.5, 0.5, 1, 10);
const sphereGeo = new THREE.SphereGeometry(1, 12, 10);

const mats = {
  brass: new THREE.MeshStandardMaterial({ color: 0xb4874b, metalness: 0.74, roughness: 0.42 }),
  dark: new THREE.MeshStandardMaterial({ color: 0x2c2730, roughness: 0.7, metalness: 0.2 }),
  ink: new THREE.MeshStandardMaterial({ color: 0x1a1720, roughness: 0.88 }),
  warm: new THREE.MeshStandardMaterial({
    color: 0xffe9ce, emissive: 0xffb36b, emissiveIntensity: 0.85, roughness: 0.5,
  }),
  cool: new THREE.MeshStandardMaterial({
    color: 0xe9fff4, emissive: 0x6fc9a8, emissiveIntensity: 0.65, roughness: 0.5,
  }),
};

export function createSaalLeuchter(variant = 'a') {
  const group = new THREE.Group();
  group.name = `Nachtprobe_Leuchter_${variant}`;
  const glass = variant === 'b' ? mats.cool : mats.warm;

  const batches = new Map();
  const pose = new THREE.Object3D();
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
  function bulb(mat, x, y, z, r) {
    let byMat = batches.get(sphereGeo);
    if (!byMat) batches.set(sphereGeo, byMat = new Map());
    let list = byMat.get(mat);
    if (!list) byMat.set(mat, list = []);
    pose.position.set(x, y, z);
    pose.rotation.set(0, 0, 0);
    pose.scale.set(r, r * 1.25, r);
    pose.updateMatrix();
    list.push(pose.matrix.clone());
  }

  // Deckenrosette und Aufhängung
  cylY(mats.brass, 0, 0.02, 0, 0.3, 0.05);
  cylY(mats.dark, 0, 0.1, 0, 0.08, 0.14);
  cylY(mats.brass, 0, 0.24, 0, 0.035, 0.28);
  // Korpus: zentrale Spindel + zwei Ringetagen
  cylY(mats.brass, 0, 0.62, 0, 0.05, 0.5);
  cylY(mats.dark, 0, 0.62, 0, 0.16, 0.06);
  // Unterer Ring (Torus als Ring aus Zylindersegmenten angedeutet)
  const R1 = 0.52;
  const SEG = 12;
  for (let i = 0; i < SEG; i++) {
    const a = (i / SEG) * Math.PI * 2;
    cylY(mats.brass, Math.cos(a) * R1, 0.5, Math.sin(a) * R1, 0.035, 0.05);
    // Kerzen-Andeutung: Schälchen + Glaskugel auf dem Ring
    cylY(mats.brass, Math.cos(a) * R1, 0.56, Math.sin(a) * R1, 0.05, 0.06);
    bulb(glass, Math.cos(a) * R1, 0.64, Math.sin(a) * R1, 0.045);
  }
  // Oberer kleiner Ring mit vier Kugeln
  const R2 = 0.3;
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2 + 0.26;
    cylY(mats.brass, Math.cos(a) * R2, 0.78, Math.sin(a) * R2, 0.028, 0.04);
    bulb(glass, Math.cos(a) * R2, 0.85, Math.sin(a) * R2, 0.035);
  }
  // Abschlusskugel unten
  bulb(mats.brass, 0, 0.36, 0, 0.05);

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
