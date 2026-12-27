// tiefbecken-deck-chair.js
import * as THREE from 'three';

// Art-déco-Sonnenliege für Level 9 „Tiefbecken“: Porzellanrahmen, Messingfüße,
// gestreifter Bezug, hochgestellte Rückenlehne mit Kopfkissen.
// Außenmaß ≈ 0,72 × 1,02 × 1,95 m. Ursprung: unten mittig, Kopfende bei −Z.
// Variante a: rosé/creme gestreift, Variante b: petrol/creme gestreift.
export function createTiefbeckenDeckChair(variant = 'a') {
  const isB = variant === 'b';
  const chair = new THREE.Group();
  chair.name = `Tiefbecken-Liegestuhl-${isB ? 'b' : 'a'}`;

  const std = (color, roughness, metalness = 0) =>
    new THREE.MeshStandardMaterial({ color, roughness, metalness });
  const porcelain = std(0xeeeae1, 0.5);
  const brass = std(0xc9a468, 0.36, 0.55);
  const stripeA = std(isB ? 0x1f555b : 0xcf8f8a, 0.88);
  const stripeB = std(0xf5eddd, 0.88);
  const pillow = std(0xf7f0e2, 0.9);

  function box(parent, material, w, h, d, x, y, z) {
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), material);
    mesh.position.set(x, y, z);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    parent.add(mesh);
    return mesh;
  }

  const HW = 0.3;   // halbe Breite des Bezugs

  // --- Beine mit Messingkappen -------------------------------------------------
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      const leg = box(chair, porcelain, 0.055, 0.4, 0.055, sx * (HW + 0.03), 0.2, sz * 0.72);
      leg.rotation.x = sz * 0.06;
      box(chair, brass, 0.07, 0.035, 0.07, sx * (HW + 0.03), 0.018, sz * 0.735);
    }
    // Längsholm
    box(chair, porcelain, 0.055, 0.065, 1.86, sx * (HW + 0.04), 0.4, 0);
    // Armauflage
    box(chair, porcelain, 0.09, 0.05, 0.66, sx * (HW + 0.065), 0.66, 0.1);
    box(chair, brass, 0.05, 0.26, 0.05, sx * (HW + 0.065), 0.53, 0.36);
  }

  // --- Sitzfläche: 8 gestreifte Segmente -----------------------------------------
  const segLen = 0.135;
  for (let i = 0; i < 8; i++) {
    const z = 0.86 - i * (segLen + 0.008);
    box(chair, i % 2 === 0 ? stripeA : stripeB, HW * 2, 0.035, segLen, 0, 0.45, z);
  }
  // Abschlussrolle am Fußende
  const roll = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, HW * 2 + 0.04, 8), porcelain);
  roll.rotation.z = Math.PI / 2;
  roll.position.set(0, 0.44, 0.95);
  roll.castShadow = true;
  chair.add(roll);

  // --- Rückenlehne (hochgestellt) -------------------------------------------------
  const back = new THREE.Group();
  back.position.set(0, 0.45, -0.18);
  back.rotation.x = 0.62;
  chair.add(back);
  for (let i = 0; i < 6; i++) {
    const z = -0.075 - i * (segLen + 0.008);
    box(back, (i + 8) % 2 === 0 ? stripeA : stripeB, HW * 2, 0.035, segLen, 0, 0, z);
  }
  for (const sx of [-1, 1]) {
    box(back, porcelain, 0.055, 0.065, 0.86, sx * (HW + 0.04), -0.02, -0.42);
  }
  // Kopfstütze / Querholm
  box(back, porcelain, HW * 2 + 0.14, 0.06, 0.06, 0, -0.02, -0.86);
  box(back, brass, 0.2, 0.03, 0.03, 0, -0.02, -0.9);
  // Kopfkissen
  const pil = box(back, pillow, 0.42, 0.075, 0.2, 0, 0.055, -0.67);
  pil.rotation.x = -0.05;

  return chair;
}
