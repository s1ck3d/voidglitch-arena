// wolkenarchiv-wolkenbank.js
// Set-Dressing/Ruhezone: Archivbank (1,9 × 0,92 × 0,64 m) aus Porzellan-
// Sitzplatte und Fliederlehne mit Wolkenbuckeln auf Iriswangen.
// Variante a: geschlossene Lehne mit drei Wolkenbuckeln; Variante b: Lehne
// aus drei Fliederlamellen. Beide mit Messingarmkappen.
import * as THREE from 'three';

export function createCloudBench(variant = 'a') {
  const kind = variant === 'b' ? 'b' : 'a';
  const g = new THREE.Group();
  g.name = `Wolkenarchiv_Wolkenbank_${kind}`;

  const iris = new THREE.MeshStandardMaterial({ color: 0x3a2863, roughness: 0.55, metalness: 0.22 });
  iris.name = 'Wolkenbank_Iris';
  const porcelain = new THREE.MeshStandardMaterial({ color: 0xf4f0f8, roughness: 0.36 });
  porcelain.name = 'Wolkenbank_Porzellan';
  const lilac = new THREE.MeshStandardMaterial({ color: 0xc5b1dc, roughness: 0.45 });
  lilac.name = 'Wolkenbank_Flieder';
  const brass = new THREE.MeshStandardMaterial({ color: 0xdfb264, roughness: 0.34, metalness: 0.64 });
  brass.name = 'Wolkenbank_Messing';

  function add(name, geo, mat, x, y, z, parent) {
    const mesh = new THREE.Mesh(geo, mat);
    mesh.name = name;
    mesh.position.set(x, y, z);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    (parent || g).add(mesh);
    return mesh;
  }

  // Iriswangen (leicht nach hinten geneigt), Messingfüße.
  for (const s of [-1, 1]) {
    const leg = add('Wange_' + s, new THREE.BoxGeometry(0.14, 0.44, 0.54), iris, s * 0.80, 0.24, 0.02);
    leg.castShadow = true;
    add('Wangenfuss_' + s, new THREE.BoxGeometry(0.17, 0.05, 0.60), brass, s * 0.80, 0.025, 0.02);
    add('Wangenband_' + s, new THREE.BoxGeometry(0.155, 0.05, 0.56), lilac, s * 0.80, 0.35, 0.02);
  }
  // Sitzplatte mit Fliederkante.
  add('Sitzplatte', new THREE.BoxGeometry(1.86, 0.09, 0.60), porcelain, 0, 0.50, 0.02);
  add('Sitzkante', new THREE.BoxGeometry(1.88, 0.035, 0.63), lilac, 0, 0.448, 0.02);
  add('Sitzfuge', new THREE.BoxGeometry(1.50, 0.02, 0.03), iris, 0, 0.545, 0.02);

  // Lehne, 14° nach hinten geneigt.
  const back = new THREE.Group();
  back.name = 'Lehne';
  back.position.set(0, 0.55, -0.25);
  back.rotation.x = -0.24;
  g.add(back);
  if (kind === 'a') {
    add('Lehnenbrett', new THREE.BoxGeometry(1.56, 0.30, 0.07), porcelain, 0, 0.22, 0, back);
    add('Lehnenfeld', new THREE.BoxGeometry(1.38, 0.20, 0.025), lilac, 0, 0.22, 0.045, back);
    // Drei Wolkenbuckel als Abschluss.
    for (let i = -1; i <= 1; i++) {
      const bump = add('Wolkenbuckel_' + i, new THREE.CylinderGeometry(0.15, 0.15, 0.085, 14), porcelain, i * 0.48, 0.37, 0, back);
      bump.rotation.x = Math.PI / 2;
      bump.scale.set(1, 1, 0.9);
    }
  } else {
    for (let i = -1; i <= 1; i++) {
      const slat = add('Lehnenlamelle_' + i, new THREE.BoxGeometry(0.46, 0.34, 0.055), i === 0 ? porcelain : lilac, i * 0.52, 0.26 + (i === 0 ? 0.04 : 0), 0, back);
      slat.rotation.x = 0;
      add('Lamellenkappe_' + i, new THREE.BoxGeometry(0.48, 0.04, 0.075), brass, i * 0.52, 0.26 + (i === 0 ? 0.04 : 0) + 0.175, 0, back);
    }
    add('Lehnenholm', new THREE.BoxGeometry(1.62, 0.05, 0.06), iris, 0, 0.10, -0.02, back);
  }
  // Messingarmkappen über den Wangen.
  for (const s of [-1, 1]) {
    add('Armkappe_' + s, new THREE.BoxGeometry(0.17, 0.04, 0.58), brass, s * 0.80, 0.565, 0.02);
    add('Armstuetze_' + s, new THREE.CylinderGeometry(0.03, 0.03, 0.16, 8), brass, s * 0.80, 0.50, -0.22);
  }

  return g;
}
