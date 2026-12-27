import * as THREE from 'three';

// Nachtprobe – Theaterkulisse (Projektor-Turm / Blende, Breite 3,2 m,
// Höhe 3,6 m). Ursprung: Bodenmitte, Fläche schaut nach +Z. Für die
// Rückwand hinter den Flaggenbasen; bildet die dunkle dritte Tiefenebene.
// Variante a: Aubergine-Folie, b: Petrol-Folie, beide mit Goldkante.
const unitBox = new THREE.BoxGeometry(1, 1, 1);

function makeFoil(base, edge) {
  const cv = document.createElement('canvas');
  cv.width = 128; cv.height = 64;
  const g = cv.getContext('2d');
  g.fillStyle = base;
  g.fillRect(0, 0, 128, 64);
  // senkrechte Samt-Falten
  for (let i = 0; i < 16; i++) {
    const x = i * 8 + 2;
    const grd = g.createLinearGradient(x, 0, x + 8, 0);
    grd.addColorStop(0, 'rgba(255,255,255,0.05)');
    grd.addColorStop(0.5, 'rgba(0,0,0,0.30)');
    grd.addColorStop(1, 'rgba(255,255,255,0.05)');
    g.fillStyle = grd;
    g.fillRect(x, 0, 8, 64);
  }
  g.strokeStyle = edge;
  g.globalAlpha = 0.8;
  g.lineWidth = 3;
  g.strokeRect(1.5, 1.5, 125, 61);
  // Sternstaub oben
  g.globalAlpha = 0.5;
  g.fillStyle = edge;
  for (let i = 0; i < 26; i++) {
    const sx = Math.random() * 128, sy = Math.random() * 20;
    g.fillRect(sx, sy, 1.5, 1.5);
  }
  const tex = new THREE.CanvasTexture(cv);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  return tex;
}

const foilA = makeFoil('#2a1730', '#c9a35a');
const foilB = makeFoil('#122a2e', '#8fd9b8');

const mats = {
  frame: new THREE.MeshStandardMaterial({ color: 0x241d26, roughness: 0.82 }),
  gold: new THREE.MeshStandardMaterial({ color: 0xc9a35a, metalness: 0.82, roughness: 0.34 }),
  foilA: new THREE.MeshStandardMaterial({ map: foilA, roughness: 0.94 }),
  foilB: new THREE.MeshStandardMaterial({ map: foilB, roughness: 0.94 }),
};

const W = 3.2, H = 3.6, T = 0.14;

export function createSaalKulisse(variant = 'a') {
  const group = new THREE.Group();
  group.name = `Nachtprobe_Kulisse_${variant}`;
  const foil = variant === 'b' ? mats.foilB : mats.foilA;

  const batches = new Map();
  const pose = new THREE.Object3D();
  function box(mat, x, y, z, sx, sy, sz) {
    let byMat = batches.get(unitBox);
    if (!byMat) batches.set(unitBox, byMat = new Map());
    let list = byMat.get(mat);
    if (!list) byMat.set(mat, list = []);
    pose.position.set(x, y, z);
    pose.rotation.set(0, 0, 0);
    pose.scale.set(sx, sy, sz);
    pose.updateMatrix();
    list.push(pose.matrix.clone());
  }

  // Folienfläche
  box(foil, 0, H * 0.5, 0, W - 0.3, H - 0.3, 0.04);
  // Rahmen: zwei Pfosten, Sturz, Schwelle
  box(mats.frame, -(W / 2 - 0.1), H * 0.5, 0.02, 0.2, H, 0.22);
  box(mats.frame, (W / 2 - 0.1), H * 0.5, 0.02, 0.2, H, 0.22);
  box(mats.frame, 0, H - 0.1, 0.02, W, 0.2, 0.22);
  box(mats.frame, 0, 0.06, 0.02, W, 0.12, 0.26);
  // Goldzinke oben (kleine Keile entlang des Sturzes)
  for (let i = 0; i < 8; i++) {
    const x = -W / 2 + 0.34 + i * ((W - 0.68) / 7);
    box(mats.gold, x, H + 0.06, 0.02, 0.12, 0.16, 0.2);
  }
  // seitliche Stützstreben (nach hinten)
  box(mats.frame, -(W / 2 - 0.3), H * 0.42, -0.5, 0.08, H * 0.8, 0.08);
  box(mats.frame, (W / 2 - 0.3), H * 0.42, -0.5, 0.08, H * 0.8, 0.08);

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
