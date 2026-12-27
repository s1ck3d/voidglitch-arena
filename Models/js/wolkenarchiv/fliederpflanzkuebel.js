// wolkenarchiv-fliederpflanzkuebel.js
// Set-Dressing: Fliederbäumchen im achteckigen Porzellankübel (1,85 m) –
// skulpturale „Wolkenblüte“ aus Fliederkugeln mit Messingblüten.
// Variante a: runde Wolkenkrone; Variante b: gedrehter Säulenflieder.
import * as THREE from 'three';

export function createLilacPlanter(variant = 'a') {
  const kind = variant === 'b' ? 'b' : 'a';
  const g = new THREE.Group();
  g.name = `Wolkenarchiv_Fliederkuebel_${kind}`;

  const iris = new THREE.MeshStandardMaterial({ color: 0x3a2863, roughness: 0.55, metalness: 0.2 });
  iris.name = 'Fliederkuebel_Iris';
  const porcelain = new THREE.MeshStandardMaterial({ color: 0xf4f0f8, roughness: 0.34 });
  porcelain.name = 'Fliederkuebel_Porzellan';
  const lilac = new THREE.MeshStandardMaterial({ color: 0xc5b1dc, roughness: 0.58, flatShading: true });
  lilac.name = 'Fliederkuebel_Flieder';
  const deep = new THREE.MeshStandardMaterial({ color: 0x9d82cc, roughness: 0.6, flatShading: true });
  deep.name = 'Fliederkuebel_Irisflieder';
  const pale = new THREE.MeshStandardMaterial({ color: 0xe6d6f6, roughness: 0.6, flatShading: true });
  pale.name = 'Fliederkuebel_Blassflieder';
  const brass = new THREE.MeshStandardMaterial({ color: 0xdfb264, roughness: 0.34, metalness: 0.64 });
  brass.name = 'Fliederkuebel_Messing';
  const soil = new THREE.MeshStandardMaterial({ color: 0x2c1d47, roughness: 0.92 });
  soil.name = 'Fliederkuebel_Erde';

  function add(name, geo, mat, x, y, z, parent) {
    const mesh = new THREE.Mesh(geo, mat);
    mesh.name = name;
    mesh.position.set(x, y, z);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    (parent || g).add(mesh);
    return mesh;
  }

  // Kübel: Irisfuß, Porzellankörper (achteckig), Fliederband, Messingrand.
  add('Kuebelfuss', new THREE.CylinderGeometry(0.40, 0.44, 0.10, 8), iris, 0, 0.05, 0);
  add('Kuebelkoerper', new THREE.CylinderGeometry(0.52, 0.38, 0.56, 8), porcelain, 0, 0.38, 0);
  add('Kuebelband', new THREE.CylinderGeometry(0.475, 0.455, 0.075, 8), lilac, 0, 0.47, 0);
  add('Kuebelrand', new THREE.CylinderGeometry(0.545, 0.545, 0.06, 8), brass, 0, 0.665, 0);
  add('Kuebelerde', new THREE.CylinderGeometry(0.49, 0.49, 0.04, 8), soil, 0, 0.66, 0);

  // Stamm.
  add('Stamm', new THREE.CylinderGeometry(0.05, 0.075, 0.66, 8), iris, 0, 1.0, 0);
  add('Stammknoten', new THREE.SphereGeometry(0.085, 8, 6), deep, 0, 1.32, 0);

  // Blattkugeln (Icosaeder, flach schattiert) + Messingblüten.
  function puff(name, x, y, z, r, mat) {
    const m = add(name, new THREE.IcosahedronGeometry(r, 1), mat, x, y, z);
    m.rotation.set(x * 1.7, y, z * 2.3);
    return m;
  }
  function blossom(name, x, y, z) {
    const b = add(name, new THREE.OctahedronGeometry(0.055), brass, x, y, z);
    b.castShadow = false;
    return b;
  }

  if (kind === 'a') {
    // Runde Wolkenkrone aus sieben Kugeln.
    puff('Krone_mitte', 0, 1.72, 0, 0.36, lilac);
    puff('Krone_links', -0.34, 1.60, 0.06, 0.26, pale);
    puff('Krone_rechts', 0.35, 1.62, -0.05, 0.27, deep);
    puff('Krone_vorn', 0.04, 1.56, 0.32, 0.24, deep);
    puff('Krone_hinten', -0.02, 1.58, -0.32, 0.25, pale);
    puff('Krone_oben', -0.06, 1.98, 0.02, 0.22, pale);
    puff('Krone_oben_rechts', 0.20, 1.90, 0.10, 0.17, lilac);
    for (const [x, y, z] of [[-0.30, 1.86, 0.22], [0.40, 1.80, 0.16], [0.02, 2.18, 0.0], [-0.42, 1.72, -0.14], [0.16, 1.72, 0.44]]) {
      blossom('Bluete', x, y, z);
    }
  } else {
    // Gedrehter Säulenflieder: drei versetzte Kugeltürme.
    add('Zweitstamm', new THREE.CylinderGeometry(0.035, 0.05, 0.62, 7), iris, 0.18, 1.12, 0.04).rotation.z = -0.3;
    puff('Saeule_unten', 0, 1.42, 0, 0.27, deep);
    puff('Saeule_mitte', -0.05, 1.72, 0.05, 0.24, lilac);
    puff('Saeule_oben', 0.06, 1.98, -0.03, 0.19, pale);
    puff('Saeule_spitze', 0.0, 2.18, 0.02, 0.13, deep);
    puff('Seitenturm_unten', 0.30, 1.46, 0.08, 0.20, pale);
    puff('Seitenturm_oben', 0.34, 1.70, 0.02, 0.15, lilac);
    puff('Seitenturm_links', -0.28, 1.58, -0.06, 0.19, lilac);
    for (const [x, y, z] of [[0.34, 1.86, 0.06], [-0.30, 1.78, -0.08], [0.03, 2.32, 0.0], [0.12, 1.60, 0.28], [-0.14, 1.68, 0.24]]) {
      blossom('Bluete', x, y, z);
    }
  }

  return g;
}
