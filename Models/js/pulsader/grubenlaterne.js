// pulsader-mine-lantern.js
// Set-Dressing/Wegleuchte: Grubenlaterne (2,75 m) mit limettengrünem
// Lampenglas (Emissive-Lichtinsel, kein zusätzliches Punktlicht).
// Variante a: gerade Laterne mit quadratischem Käfig;
// Variante b: geschweifter Ausleger mit achteckiger Hängelaterne.
import * as THREE from 'three';

export function createMineLantern(variant = 'a') {
  const kind = variant === 'b' ? 'b' : 'a';
  const g = new THREE.Group();
  g.name = `Pulsader_Grubenlaterne_${kind}`;

  const graphite = new THREE.MeshStandardMaterial({ color: 0x2c2d35, roughness: 0.62, metalness: 0.45 });
  graphite.name = 'Grubenlaterne_Graphit';
  const dark = new THREE.MeshStandardMaterial({ color: 0x15151b, roughness: 0.8, metalness: 0.3 });
  dark.name = 'Grubenlaterne_Dunkel';
  const steel = new THREE.MeshStandardMaterial({ color: 0x4d525c, roughness: 0.4, metalness: 0.7 });
  steel.name = 'Grubenlaterne_Stahl';
  const glow = new THREE.MeshStandardMaterial({
    color: 0xd6ff5a, emissive: 0xc4ff3a, emissiveIntensity: 1.05, roughness: 0.3, metalness: 0.05,
  });
  glow.name = 'Grubenlaterne_Limettenglas';

  function add(name, geo, mat, x, y, z, parent) {
    const mesh = new THREE.Mesh(geo, mat);
    mesh.name = name;
    mesh.position.set(x, y, z);
    mesh.castShadow = mat !== glow;
    mesh.receiveShadow = mat !== glow;
    (parent || g).add(mesh);
    return mesh;
  }

  // Schieferfuß mit Ankerbolzen.
  add('Fuss', new THREE.BoxGeometry(0.42, 0.20, 0.42), graphite, 0, 0.10, 0);
  add('Fusskappe', new THREE.CylinderGeometry(0.16, 0.24, 0.12, 8), dark, 0, 0.26, 0);
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    add('Bolzen_' + sx + '_' + sz, new THREE.CylinderGeometry(0.028, 0.028, 0.05, 6), steel, sx * 0.15, 0.215, sz * 0.15);
  }

  if (kind === 'a') {
    add('Pfosten', new THREE.BoxGeometry(0.08, 2.08, 0.08), graphite, 0, 1.34, 0);
    add('Pfostenband', new THREE.BoxGeometry(0.11, 0.06, 0.11), steel, 0, 1.10, 0);
    add('Laternenboden', new THREE.BoxGeometry(0.34, 0.06, 0.34), dark, 0, 2.39, 0);
    add('Lampenkragen', new THREE.CylinderGeometry(0.07, 0.12, 0.08, 8), graphite, 0, 2.46, 0);
    const core = add('Lampenglas', new THREE.BoxGeometry(0.21, 0.32, 0.21), glow, 0, 2.66, 0);
    core.castShadow = false;
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
      add('Kaefigstrebe_' + sx + '_' + sz, new THREE.BoxGeometry(0.035, 0.36, 0.035), dark, sx * 0.125, 2.66, sz * 0.125);
    }
    add('Kaefigring', new THREE.BoxGeometry(0.30, 0.03, 0.30), steel, 0, 2.66, 0);
    add('Laternendach', new THREE.ConeGeometry(0.29, 0.20, 4), dark, 0, 2.93, 0).rotation.y = Math.PI / 4;
    add('Dachknopf', new THREE.SphereGeometry(0.045, 6, 5), steel, 0, 3.06, 0);
  } else {
    add('Pfosten', new THREE.CylinderGeometry(0.05, 0.07, 2.24, 8), graphite, 0, 1.42, 0);
    add('Pfostenband', new THREE.CylinderGeometry(0.08, 0.08, 0.07, 8), steel, 0, 1.30, 0);
    const armA = add('Ausleger_Bogen', new THREE.BoxGeometry(0.07, 0.62, 0.07), graphite, 0.16, 2.66, 0);
    armA.rotation.z = -0.78;
    const armB = add('Ausleger_Arm', new THREE.BoxGeometry(0.62, 0.06, 0.06), graphite, 0.44, 2.92, 0);
    armB.rotation.z = -0.05;
    add('Ausleger_Stuetze', new THREE.BoxGeometry(0.05, 0.52, 0.05), graphite, 0.26, 2.42, 0).rotation.z = 0.62;
    const hx = 0.70, top = 2.86;
    add('Kette', new THREE.CylinderGeometry(0.014, 0.014, 0.16, 6), steel, hx, top - 0.08, 0);
    add('Haenger_Laternenkappe', new THREE.ConeGeometry(0.20, 0.15, 8), dark, hx, top - 0.19, 0);
    const core = add('Lampenglas', new THREE.CylinderGeometry(0.105, 0.115, 0.30, 8), glow, hx, top - 0.42, 0);
    core.castShadow = false;
    add('Laternenring_oben', new THREE.TorusGeometry(0.135, 0.02, 5, 12), steel, hx, top - 0.28, 0).rotation.x = Math.PI / 2;
    add('Laternenring_unten', new THREE.TorusGeometry(0.135, 0.02, 5, 12), steel, hx, top - 0.56, 0).rotation.x = Math.PI / 2;
    for (let i = 0; i < 4; i++) {
      const a = i * Math.PI / 4;
      add('Kaefigstrebe_' + i, new THREE.BoxGeometry(0.025, 0.31, 0.025), dark, hx + Math.cos(a) * 0.125, top - 0.42, Math.sin(a) * 0.125);
    }
    add('Laternenboden', new THREE.ConeGeometry(0.14, 0.10, 8), dark, hx, top - 0.62, 0).rotation.x = Math.PI;
    add('Laternenzapfen', new THREE.SphereGeometry(0.04, 6, 5), steel, hx, top - 0.70, 0);
  }

  g.userData.pulse = [{ mat: glow, base: 1.05, amp: 0.16, speed: 1.7, phase: kind === 'a' ? 0 : 1.1 }];
  return g;
}
