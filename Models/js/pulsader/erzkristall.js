// pulsader-ore-crystal.js
// Set-Dressing/Lichtinsel: Limetten-Erzkristall, der aus einem dunklen
// Schieferbuckel bricht (0,75–1,5 m). Variante a: drei Kristalle (Fächer),
// Variante b: fünf Kristalle. Leuchtet über Emissive-Materialien; die Pulse
// laufen über userData.pulse (Builder animiert emissiveIntensity).
import * as THREE from 'three';

export function createOreCrystal(variant = 'a') {
  const kind = variant === 'b' ? 'b' : 'a';
  const g = new THREE.Group();
  g.name = `Pulsader_Erzkristall_${kind}`;

  const slate = new THREE.MeshStandardMaterial({ color: 0x2a2b33, roughness: 0.86, metalness: 0.12, flatShading: true });
  slate.name = 'Erzkristall_Schiefer';
  const dark = new THREE.MeshStandardMaterial({ color: 0x18181e, roughness: 0.9, metalness: 0.1, flatShading: true });
  dark.name = 'Erzkristall_Schieferdunkel';
  const body = new THREE.MeshStandardMaterial({
    color: 0x7fae2c, emissive: 0xa4ec24, emissiveIntensity: 0.5, roughness: 0.3, metalness: 0.12, flatShading: true,
  });
  body.name = 'Erzkristall_Koerper';
  const tip = new THREE.MeshStandardMaterial({
    color: 0xccf552, emissive: 0xd6ff4a, emissiveIntensity: 0.95, roughness: 0.24, metalness: 0.08, flatShading: true,
  });
  tip.name = 'Erzkristall_Spitze';

  function add(name, geo, mat, x, y, z, parent) {
    const mesh = new THREE.Mesh(geo, mat);
    mesh.name = name;
    mesh.position.set(x, y, z);
    mesh.castShadow = mat !== tip;
    mesh.receiveShadow = true;
    (parent || g).add(mesh);
    return mesh;
  }

  // Schieferbuckel als Wurzel.
  const mound = add('Schieferbuckel', new THREE.IcosahedronGeometry(0.46, 0), slate, 0, 0.08, 0);
  mound.scale.set(1.15, 0.46, 1.05);
  mound.rotation.y = 0.4;
  const mound2 = add('Schieferkante', new THREE.IcosahedronGeometry(0.28, 0), dark, 0.34, 0.06, 0.2);
  mound2.scale.set(1.1, 0.5, 0.9);
  mound2.rotation.y = 1.3;

  function shard(name, x, z, h, r, tiltX, tiltZ, yaw) {
    const pivot = new THREE.Group();
    pivot.name = name;
    pivot.position.set(x, 0.12, z);
    pivot.rotation.set(tiltX, yaw, tiltZ);
    g.add(pivot);
    add(name + '_Prisma', new THREE.CylinderGeometry(r * 0.82, r, h * 0.72, 6), body, 0, h * 0.36, 0, pivot);
    add(name + '_Spitze', new THREE.ConeGeometry(r * 0.82, h * 0.30, 6), tip, 0, h * 0.87, 0, pivot);
    return pivot;
  }

  if (kind === 'a') {
    shard('Kristall_Mitte', 0.0, -0.02, 1.42, 0.20, 0.06, 0.04, 0.3);
    shard('Kristall_Links', -0.26, 0.10, 0.92, 0.135, 0.10, -0.38, 0.9);
    shard('Kristall_Rechts', 0.24, 0.06, 0.74, 0.115, -0.22, 0.36, 0.1);
  } else {
    shard('Kristall_Mitte', 0.02, 0.0, 1.50, 0.19, -0.04, 0.05, 0.5);
    shard('Kristall_Links', -0.27, 0.10, 0.98, 0.13, 0.08, -0.42, 0.9);
    shard('Kristall_Rechts', 0.26, 0.08, 0.86, 0.125, -0.14, 0.42, 0.2);
    shard('Kristall_Vorn', 0.02, 0.26, 0.62, 0.105, -0.48, 0.08, 0.7);
    shard('Kristall_Hinten', -0.06, -0.26, 0.54, 0.10, 0.46, -0.12, 0.45);
  }

  g.userData.pulse = [
    { mat: body, base: 0.5, amp: 0.22, speed: 1.5, phase: kind === 'a' ? 0.3 : 1.4 },
    { mat: tip, base: 0.95, amp: 0.35, speed: 1.5, phase: kind === 'a' ? 0.9 : 2.0 },
  ];
  return g;
}
