// pulsader-survey-stake.js
// Set-Dressing/Wegmarkierung: Trupp aus drei oder vier Messpflöcken mit
// leuchtenden Limettenkappen und kleinen Schieferwimpeln (bis 0,95 m).
// Kollisionsfrei, als feine Begleitung der Leitadern an Wegrändern.
import * as THREE from 'three';

export function createSurveyStake(variant = 'a') {
  const kind = variant === 'b' ? 'b' : 'a';
  const g = new THREE.Group();
  g.name = `Pulsader_Messpflock_${kind}`;

  const graphite = new THREE.MeshStandardMaterial({ color: 0x2e2f37, roughness: 0.66, metalness: 0.4 });
  graphite.name = 'Messpflock_Graphit';
  const dark = new THREE.MeshStandardMaterial({ color: 0x17171d, roughness: 0.84, metalness: 0.2, flatShading: true });
  dark.name = 'Messpflock_Schiefer';
  const lime = new THREE.MeshStandardMaterial({
    color: 0xd0f854, emissive: 0xc4ff32, emissiveIntensity: 0.95, roughness: 0.32,
  });
  lime.name = 'Messpflock_Limette';
  const blackberry = new THREE.MeshStandardMaterial({ color: 0x4a2940, roughness: 0.64, metalness: 0.2 });
  blackberry.name = 'Messpflock_Brombeer';

  function add(name, geo, mat, x, y, z, parent) {
    const mesh = new THREE.Mesh(geo, mat);
    mesh.name = name;
    mesh.position.set(x, y, z);
    mesh.castShadow = mat !== lime;
    mesh.receiveShadow = true;
    (parent || g).add(mesh);
    return mesh;
  }

  function stake(name, x, z, h, tiltX, tiltZ, yaw) {
    const pivot = new THREE.Group();
    pivot.name = name;
    pivot.position.set(x, 0, z);
    pivot.rotation.set(tiltX, yaw, tiltZ);
    g.add(pivot);
    add(name + '_Stab', new THREE.CylinderGeometry(0.02, 0.028, h, 6), graphite, 0, h / 2, 0, pivot);
    add(name + '_Kappe', new THREE.CylinderGeometry(0.046, 0.042, 0.11, 8), lime, 0, h + 0.03, 0, pivot).castShadow = false;
    add(name + '_Kappenhals', new THREE.CylinderGeometry(0.036, 0.036, 0.045, 8), blackberry, 0, h - 0.045, 0, pivot);
    // Wimpel: dunkle Platte mit Limettenstreifen.
    const flag = new THREE.Group();
    flag.name = name + '_Wimpel';
    flag.position.set(0.0, h - 0.16, 0);
    pivot.add(flag);
    add(name + '_Wimpelplatte', new THREE.BoxGeometry(0.17, 0.11, 0.016), dark, 0.085, 0, 0, flag);
    add(name + '_Wimpelstreifen', new THREE.BoxGeometry(0.15, 0.028, 0.02), lime, 0.08, 0.0, 0, flag).castShadow = false;
    return pivot;
  }

  if (kind === 'a') {
    stake('Pflock_1', 0.0, 0.0, 0.92, 0.03, -0.04, 0.2);
    stake('Pflock_2', -0.34, 0.18, 0.70, -0.05, -0.12, 0.9);
    stake('Pflock_3', 0.30, 0.24, 0.60, 0.08, 0.14, -0.4);
  } else {
    stake('Pflock_1', -0.66, 0.02, 0.82, 0.02, 0.05, 0.1);
    stake('Pflock_2', -0.22, -0.06, 0.64, -0.03, 0.1, 0.5);
    stake('Pflock_3', 0.22, 0.05, 0.94, 0.04, -0.06, -0.2);
    stake('Pflock_4', 0.66, -0.02, 0.72, -0.02, -0.1, 0.7);
  }
  // Kleine Schiefersteine am Fuß.
  const s1 = add('Stein_1', new THREE.DodecahedronGeometry(0.09, 0), slateMat(), kind === 'a' ? 0.12 : -0.44, 0.035, kind === 'a' ? 0.12 : -0.12);
  s1.scale.set(1.2, 0.55, 1.0);
  function slateMat() { const m = new THREE.MeshStandardMaterial({ color: 0x23242b, roughness: 0.88, metalness: 0.1, flatShading: true }); m.name = 'Messpflock_Fussstein'; return m; }
  const s2 = add('Stein_2', new THREE.DodecahedronGeometry(0.07, 0), s1.material, kind === 'a' ? -0.14 : 0.40, 0.028, kind === 'a' ? -0.02 : 0.16);
  s2.scale.set(1.1, 0.5, 1.1);

  g.userData.pulse = [{ mat: lime, base: 0.95, amp: 0.3, speed: 2.2, phase: kind === 'a' ? 0.1 : 1.2 }];
  return g;
}
