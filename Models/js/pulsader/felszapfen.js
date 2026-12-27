// pulsader-rock-spikes.js
// Set-Dressing/Rahmenebene: Felszapfen – Trupp aufstrebender Schieferspitzen
// am Wandfuß (0,8–2,5 m) mit einer glimmenden Limettenader am Hauptzapfen.
// Variante a: vier Zapfen; Variante b: sechs Zapfen (breiter Trupp).
import * as THREE from 'three';

export function createRockSpikes(variant = 'a') {
  const kind = variant === 'b' ? 'b' : 'a';
  const g = new THREE.Group();
  g.name = `Pulsader_Felszapfen_${kind}`;

  const graphite = new THREE.MeshStandardMaterial({ color: 0x33343d, roughness: 0.82, metalness: 0.14, flatShading: true });
  graphite.name = 'Felszapfen_Graphit';
  const slate = new THREE.MeshStandardMaterial({ color: 0x22232a, roughness: 0.88, metalness: 0.12, flatShading: true });
  slate.name = 'Felszapfen_Schiefer';
  const dark = new THREE.MeshStandardMaterial({ color: 0x14151a, roughness: 0.9, metalness: 0.1, flatShading: true });
  dark.name = 'Felszapfen_Dunkel';
  const seam = new THREE.MeshStandardMaterial({
    color: 0x9bd233, emissive: 0xb6ff2c, emissiveIntensity: 0.8, roughness: 0.42,
  });
  seam.name = 'Felszapfen_Limettader';

  function add(name, geo, mat, x, y, z, parent) {
    const mesh = new THREE.Mesh(geo, mat);
    mesh.name = name;
    mesh.position.set(x, y, z);
    mesh.castShadow = mat !== seam;
    mesh.receiveShadow = true;
    (parent || g).add(mesh);
    return mesh;
  }

  // Fußschutt als Sockel.
  const base = add('Schuttkegel', new THREE.IcosahedronGeometry(0.62, 0), slate, 0, 0.08, 0);
  base.scale.set(1.15, 0.42, 1.0);
  base.rotation.y = 0.6;

  function spike(name, x, z, r, h, ry, tiltX, tiltZ, mat) {
    const m = add(name, new THREE.ConeGeometry(r, h, 5), mat, x, h * 0.46, z);
    m.rotation.set(tiltX, ry, tiltZ);
    return m;
  }

  if (kind === 'a') {
    spike('Zapfen_1', 0.0, 0.0, 0.40, 2.35, 0.3, 0.04, -0.03, graphite);
    spike('Zapfen_2', 0.44, 0.16, 0.28, 1.5, 1.1, -0.08, 0.1, slate);
    spike('Zapfen_3', -0.4, -0.18, 0.25, 1.15, 2.0, 0.1, -0.12, dark);
    spike('Zapfen_4', 0.04, -0.42, 0.19, 0.8, 0.8, 0.14, 0.05, slate);
  } else {
    spike('Zapfen_1', -0.1, 0.02, 0.42, 2.5, 0.5, 0.03, 0.03, graphite);
    spike('Zapfen_2', 0.42, -0.06, 0.30, 1.7, 1.3, 0.05, 0.09, slate);
    spike('Zapfen_3', -0.52, 0.14, 0.27, 1.4, 2.2, -0.07, -0.1, dark);
    spike('Zapfen_4', 0.2, 0.40, 0.22, 1.0, 0.9, -0.12, 0.04, slate);
    spike('Zapfen_5', -0.3, -0.40, 0.2, 0.9, 0.2, 0.12, -0.06, dark);
    spike('Zapfen_6', 0.7, 0.32, 0.17, 0.7, 1.8, -0.1, 0.14, graphite);
  }
  // Glimmende Ader als Ring um den Hauptzapfen.
  const band = add('Ader', new THREE.CylinderGeometry(0.155, 0.175, 0.07, 5), seam, kind === 'a' ? -0.012 : -0.09, 1.0, kind === 'a' ? -0.012 : -0.015);
  band.rotation.y = 0.3;

  g.userData.pulse = [{ mat: seam, base: 0.8, amp: 0.26, speed: 1.1, phase: kind === 'a' ? 0.6 : 1.5 }];
  return g;
}
