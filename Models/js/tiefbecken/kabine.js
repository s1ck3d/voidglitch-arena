// tiefbecken-cabin.js
import * as THREE from 'three';

// Art-déco-Badekabine für Level 9 „Tiefbecken“ (flach, mit halb geöffnetem
// Vorhang). Außenmaß ≈ 2,3 × 2,6 × 1,0 m. Ursprung: unten mittig, Rückseite bei
// z = −0,5, Vorhangseite +Z. Kollisionsfrei. Variante a: rosé Vorhang,
// Variante b: petrolfarbener Vorhang.
export function createTiefbeckenCabin(variant = 'a') {
  const isB = variant === 'b';
  const cabin = new THREE.Group();
  cabin.name = `Tiefbecken-Kabine-${isB ? 'b' : 'a'}`;

  const std = (color, roughness, metalness = 0) =>
    new THREE.MeshStandardMaterial({ color, roughness, metalness });
  const porcelain = std(0xf1ebe1, 0.52);
  const petrol = std(0x17474c, 0.42);
  const deepPetrol = std(0x0f2e32, 0.46);
  const rose = std(0xcf8f8a, 0.78);
  const cream = std(0xf7efdf, 0.84);
  const brass = std(0xc9a468, 0.36, 0.55);
  const curtainMat = std(isB ? 0x1f555b : 0xcf8f8a, 0.88);
  const curtainDark = std(isB ? 0x164045 : 0xb37772, 0.9);

  function box(material, w, h, d, x, y, z) {
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), material);
    mesh.position.set(x, y, z);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    cabin.add(mesh);
    return mesh;
  }

  const W = 2.16, D = 1.0, H = 2.34;

  // --- Korpus -----------------------------------------------------------------
  box(deepPetrol, W + 0.04, 0.1, D + 0.04, 0, 0.05, 0);                    // Sockel
  box(porcelain, W, H, 0.07, 0, 0.1 + H / 2, -D / 2 + 0.035);               // Rückwand
  box(petrol, 0.08, H, D, -W / 2 + 0.04, 0.1 + H / 2, 0);                   // Seitenwand W
  box(petrol, 0.08, H, D, W / 2 - 0.04, 0.1 + H / 2, 0);                    // Seitenwand O
  // Innenverkleidung (Porzellankachel mit Petrolfuge)
  box(porcelain, 0.03, H - 0.5, D - 0.14, -W / 2 + 0.095, 0.14 + H / 2, 0);
  box(porcelain, 0.03, H - 0.5, D - 0.14, W / 2 - 0.095, 0.14 + H / 2, 0);
  for (const y of [0.95, 1.55]) {
    box(deepPetrol, W - 0.2, 0.045, 0.02, 0, y, -D / 2 + 0.08);
  }
  // Sitzbank und Haken
  box(cream, W - 0.34, 0.07, 0.42, 0, 0.55, -D / 2 + 0.28);
  box(deepPetrol, 0.08, 0.42, 0.36, -W / 2 + 0.2, 0.31, -D / 2 + 0.28);
  box(deepPetrol, 0.08, 0.42, 0.36, W / 2 - 0.2, 0.31, -D / 2 + 0.28);
  box(brass, 0.05, 0.16, 0.05, W / 2 - 0.2, 1.86, -D / 2 + 0.1);

  // Kranz, Dach, Abschlussblende
  box(petrol, W + 0.12, 0.2, D + 0.1, 0, 0.1 + H + 0.1, 0);
  box(porcelain, W + 0.16, 0.07, D + 0.14, 0, 0.1 + H + 0.235, 0);
  box(rose, W + 0.18, 0.05, D + 0.16, 0, 0.1 + H + 0.295, 0);
  box(cream, W - 0.3, 0.05, 0.02, 0, 0.1 + H + 0.06, D / 2 + 0.06);
  // Nummernschild (Messingrahmen mit hellem Feld und Balken)
  box(brass, 0.38, 0.26, 0.04, 0, 0.1 + H + 0.1, D / 2 + 0.075);
  box(cream, 0.3, 0.18, 0.02, 0, 0.1 + H + 0.1, D / 2 + 0.1);
  box(petrol, 0.05, 0.11, 0.012, isB ? 0.05 : -0.05, 0.1 + H + 0.1, D / 2 + 0.115);
  box(petrol, 0.12, 0.035, 0.012, isB ? -0.05 : 0.05, 0.1 + H + 0.12, D / 2 + 0.115);

  // Vorhangstange
  const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.026, 0.026, W - 0.14, 8), brass);
  rod.rotation.z = Math.PI / 2;
  rod.position.set(0, 0.1 + H - 0.02, D / 2 - 0.06);
  rod.castShadow = true;
  cabin.add(rod);

  // --- Halb geöffneter Vorhang (7 Falten, zur linken Seite gerafft) ---------------
  const curtain = new THREE.Group();
  curtain.name = 'Vorhang';
  cabin.add(curtain);
  const pleats = 7;
  for (let i = 0; i < pleats; i++) {
    const t = i / (pleats - 1);
    const r = 0.075 + 0.03 * (i % 2);
    const geo = new THREE.CylinderGeometry(r, r * 1.12, H - 0.42, 8);
    const fold = new THREE.Mesh(geo, i % 2 === 0 ? curtainMat : curtainDark);
    fold.position.set(-0.95 + i * 0.155, 0.14 + (H - 0.42) / 2, D / 2 - 0.07 + 0.025 * Math.sin(t * Math.PI * 2));
    fold.castShadow = true;
    fold.receiveShadow = true;
    curtain.add(fold);
  }
  // Saumband
  const hem = new THREE.Mesh(new THREE.BoxGeometry(1.12, 0.07, 0.05), cream);
  hem.position.set(-0.485, 0.26, D / 2 - 0.06);
  hem.castShadow = true;
  curtain.add(hem);
  // Halteringe
  for (let i = 0; i < 7; i++) {
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.045, 0.014, 6, 10), brass);
    ring.position.set(-0.95 + i * 0.155, 0.1 + H - 0.02, D / 2 - 0.06);
    curtain.add(ring);
  }
  // Bademantel-Andeutung an der freien Seite (Handtuch über der Stange)
  const towel = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.62, 0.045), isB ? cream : rose);
  towel.position.set(0.62, 0.1 + H - 0.34, D / 2 - 0.06);
  towel.castShadow = true;
  cabin.add(towel);

  return cabin;
}
