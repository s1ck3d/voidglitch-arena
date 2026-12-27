import * as THREE from 'three';

// Festmachpoller aus Gusseisen mit Tau für Level 18 „Pegelwerk“.
// Außenmaß ≈ 0,72 × 0,86 × 0,72 m, Ursprung unten mittig.
// Variante a: Tau in Naturhanf, Variante b: Tau in Petrolblau.
export function createPoller(variant = 'a') {
  const isB = variant === 'b';
  const poller = new THREE.Group();
  poller.name = `Poller_${variant}`;

  const guss = new THREE.MeshStandardMaterial({ color: 0x2e3a40, roughness: 0.82, metalness: 0.42 });
  const gussHell = new THREE.MeshStandardMaterial({ color: 0x47565d, roughness: 0.76, metalness: 0.4 });
  const stahl = new THREE.MeshStandardMaterial({ color: 0x8b9aa0, roughness: 0.45, metalness: 0.7 });
  const tau = new THREE.MeshStandardMaterial({ color: isB ? 0x1f6a70 : 0xbfa67a, roughness: 0.96 });
  const mark = new THREE.MeshStandardMaterial({ color: 0xd3a64a, roughness: 0.72 });

  function add(geo, mat, x, y, z) {
    const m = new THREE.Mesh(geo, mat);
    m.position.set(x, y, z);
    m.castShadow = true;
    m.receiveShadow = true;
    poller.add(m);
    return m;
  }

  // Sockelplatte (achteckig) + 4 Ankerbolzen
  const platte = add(new THREE.CylinderGeometry(0.34, 0.36, 0.08, 8), guss, 0, 0.04, 0);
  platte.rotation.y = Math.PI / 8;
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2 + Math.PI / 4;
    add(new THREE.CylinderGeometry(0.04, 0.04, 0.07, 6), stahl, Math.cos(a) * 0.27, 0.11, Math.sin(a) * 0.27);
  }
  // Hals + Pilzkopf
  add(new THREE.CylinderGeometry(0.17, 0.21, 0.44, 14), guss, 0, 0.3, 0);
  add(new THREE.CylinderGeometry(0.24, 0.2, 0.06, 14), gussHell, 0, 0.54, 0);
  add(new THREE.CylinderGeometry(0.2, 0.22, 0.12, 14), guss, 0, 0.61, 0);
  add(new THREE.CylinderGeometry(0.29, 0.29, 0.09, 16), gussHell, 0, 0.71, 0);
  add(new THREE.SphereGeometry(0.29, 16, 8, 0, Math.PI * 2, 0, Math.PI / 2), guss, 0, 0.755, 0).scale.set(1, 0.45, 1);
  // Zierring
  add(new THREE.TorusGeometry(0.215, 0.025, 6, 16), mark, 0, 0.2, 0).rotation.x = Math.PI / 2;

  // Tauschlingen um den Hals (3 Wicklungen) + Ende zum Boden
  for (let i = 0; i < 3; i++) {
    const wick = add(new THREE.TorusGeometry(0.235 + i * 0.012, 0.045, 7, 16), tau, 0, 0.34 + i * 0.075, 0);
    wick.rotation.x = Math.PI / 2;
    wick.rotation.z = i * 0.2;
  }
  // Tauende: Bogen zum Boden
  const ende = add(new THREE.TorusGeometry(0.3, 0.042, 6, 10, Math.PI * 0.55), tau, 0.3, 0.1, 0.26);
  ende.rotation.x = Math.PI / 2;
  ende.rotation.z = 0.5;
  add(new THREE.CylinderGeometry(0.045, 0.05, 0.34, 7), tau, 0.58, 0.05, 0.42).rotation.z = Math.PI / 2;
  add(new THREE.CylinderGeometry(0.05, 0.058, 0.1, 7), mark, 0.76, 0.05, 0.42).rotation.z = Math.PI / 2;

  return poller;
}
