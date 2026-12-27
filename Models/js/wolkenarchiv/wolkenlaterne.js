// wolkenarchiv-wolkenlaterne.js
// Set-Dressing/Wegleuchte: schlanke Archivlaterne (2,95 m) – warme Lichtinsel
// über Emissive-Milchglas statt zusätzlicher Punktlichter.
// Variante a: quadratische Porzellanlaterne mit Kristall-Anhänger;
// Variante b: Messingkäfig mit leuchtender Fliederglaskugel auf geschweiftem Arm.
import * as THREE from 'three';

export function createCloudLantern(variant = 'a') {
  const kind = variant === 'b' ? 'b' : 'a';
  const g = new THREE.Group();
  g.name = `Wolkenarchiv_Wolkenlaterne_${kind}`;

  const iris = new THREE.MeshStandardMaterial({ color: 0x3a2863, roughness: 0.55, metalness: 0.3 });
  iris.name = 'Wolkenlaterne_Iris';
  const porcelain = new THREE.MeshStandardMaterial({ color: 0xf4f0f8, roughness: 0.38 });
  porcelain.name = 'Wolkenlaterne_Porzellan';
  const lilac = new THREE.MeshStandardMaterial({ color: 0xc5b1dc, roughness: 0.45 });
  lilac.name = 'Wolkenlaterne_Flieder';
  const brass = new THREE.MeshStandardMaterial({ color: 0xdfb264, roughness: 0.34, metalness: 0.64 });
  brass.name = 'Wolkenlaterne_Messing';
  // Warmes Milchglas (Lichtinsel) + kühler Fliederkristall.
  const glow = new THREE.MeshStandardMaterial({
    color: 0xfff0d6, emissive: 0xffd7a0, emissiveIntensity: 0.95, roughness: 0.28,
  });
  glow.name = 'Wolkenlaterne_Milchglas';
  const crystal = new THREE.MeshStandardMaterial({
    color: 0xd9c6ff, emissive: 0x8f6ff0, emissiveIntensity: 0.7, roughness: 0.2, metalness: 0.1,
  });
  crystal.name = 'Wolkenlaterne_Kristall';

  function add(name, geo, mat, x, y, z, parent) {
    const mesh = new THREE.Mesh(geo, mat);
    mesh.name = name;
    mesh.position.set(x, y, z);
    mesh.castShadow = mat !== glow && mat !== crystal;
    mesh.receiveShadow = mat !== glow && mat !== crystal;
    (parent || g).add(mesh);
    return mesh;
  }

  // Gemeinsamer Fuß und Schaft.
  add('Fuss', new THREE.CylinderGeometry(0.20, 0.27, 0.18, 8), iris, 0, 0.09, 0);
  add('Fusskranz', new THREE.CylinderGeometry(0.22, 0.22, 0.05, 8), brass, 0, 0.205, 0);
  add('Schaft', new THREE.CylinderGeometry(0.05, 0.068, 2.05, 10), porcelain, 0, 1.25, 0);
  add('Zwinge_unten', new THREE.CylinderGeometry(0.085, 0.085, 0.07, 10), brass, 0, 0.55, 0);
  add('Zwinge_mitte', new THREE.CylinderGeometry(0.08, 0.08, 0.06, 10), lilac, 0, 1.45, 0);

  if (kind === 'a') {
    // Quadratischer Laternenkopf.
    add('Laternenboden', new THREE.BoxGeometry(0.40, 0.06, 0.40), iris, 0, 2.30, 0);
    add('Laternenkragen', new THREE.CylinderGeometry(0.10, 0.17, 0.10, 8), lilac, 0, 2.38, 0);
    const glass = add('Laternenglas', new THREE.BoxGeometry(0.29, 0.40, 0.29), glow, 0, 2.60, 0);
    glass.castShadow = false;
    for (const sx of [-1, 1]) {
      for (const sz of [-1, 1]) {
        add('Laternenecke_' + sx + '_' + sz, new THREE.BoxGeometry(0.045, 0.42, 0.045), porcelain, sx * 0.155, 2.60, sz * 0.155);
      }
    }
    for (const [dx, dz, ry] of [[0, 0.158, 0], [0, -0.158, 0], [0.158, 0, Math.PI / 2], [-0.158, 0, Math.PI / 2]]) {
      add('Laternensprosse', new THREE.BoxGeometry(0.02, 0.42, 0.018), brass, dx, 2.60, dz).rotation.y = ry;
    }
    add('Laternendach', new THREE.ConeGeometry(0.34, 0.26, 4), iris, 0, 2.94, 0).rotation.y = Math.PI / 4;
    add('Dachknopf', new THREE.SphereGeometry(0.055, 8, 6), brass, 0, 3.10, 0);
    // Kristall-Anhänger unter dem Kopf.
    add('Anhaengerkette', new THREE.CylinderGeometry(0.012, 0.012, 0.16, 6), brass, 0, 2.19, 0);
    add('Anhaengerkristall', new THREE.OctahedronGeometry(0.085), crystal, 0, 2.05, 0).scale.set(0.85, 1.5, 0.85);
  } else {
    // Geschweifter Arm mit Messingkäfig und Fliederglaskugel.
    add('Arm_Schaft', new THREE.CylinderGeometry(0.05, 0.06, 2.30, 10), iris, 0, 1.36, 0);
    const armA = add('Arm_Bogen', new THREE.BoxGeometry(0.07, 0.55, 0.07), iris, 0.14, 2.62, 0);
    armA.rotation.z = -0.72;
    const armB = add('Arm_Ausleger', new THREE.BoxGeometry(0.52, 0.06, 0.06), iris, 0.40, 2.86, 0);
    armB.rotation.z = -0.08;
    const hx = 0.66, hy = 2.84;
    add('Kugel_Hals', new THREE.CylinderGeometry(0.03, 0.05, 0.14, 8), brass, hx, hy - 0.12, 0);
    add('Kugel_Haube', new THREE.ConeGeometry(0.24, 0.16, 12), brass, hx, hy + 0.05, 0);
    const globe = add('Kugel_Glas', new THREE.SphereGeometry(0.20, 16, 12), glow, hx, hy - 0.32, 0);
    globe.castShadow = false;
    add('Kugel_Ring_Aequator', new THREE.TorusGeometry(0.235, 0.022, 6, 22), brass, hx, hy - 0.32, 0).rotation.x = Math.PI / 2;
    add('Kugel_Ring_Meridian', new THREE.TorusGeometry(0.235, 0.022, 6, 22), brass, hx, hy - 0.32, 0);
    add('Kugel_Spitze', new THREE.ConeGeometry(0.05, 0.16, 8), brass, hx, hy - 0.58, 0).rotation.x = Math.PI;
    add('Kugel_Kristall', new THREE.OctahedronGeometry(0.075), crystal, hx, hy - 0.74, 0).scale.set(0.85, 1.5, 0.85);
  }

  // Sanftes Atmen des Milchglases.
  g.userData.pulse = [{ mat: glow, base: 0.95, amp: 0.12, speed: 1.3, phase: kind === 'a' ? 0 : 1.7 }];
  g.userData.update = (t) => {
    const p = g.userData.pulse[0];
    p.mat.emissiveIntensity = p.base + p.amp * Math.sin(t * p.speed + p.phase);
  };
  return g;
}
