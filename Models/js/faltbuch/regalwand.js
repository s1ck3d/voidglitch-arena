// faltbuch-bookshelf.js
import * as THREE from 'three';

// Bücherregal-Wand für Level 8 „Faltbuch“.
// Außenmaß: 3,6 × 3,2 × 0,34 m. Ursprung: unten mittig, Rückseite bei z = −0,17,
// Vorderseite (Buchrücken) nach +Z. Variante a: salbeigrüne Rücken, Variante b:
// korallrote Rücken. Kollisionsfrei (reine Kulisse an der Buchkante).
export function createFaltbuchBookshelf(variant = 'a') {
  const isB = variant === 'b';
  const shelf = new THREE.Group();
  shelf.name = `Faltbuch-Regalwand-${isB ? 'b' : 'a'}`;

  const std = (color, roughness, metalness = 0) =>
    new THREE.MeshStandardMaterial({ color, roughness, metalness });
  const wood = std(0x5a4436, 0.86);
  const woodLight = std(0x8a6a4c, 0.84);
  const back = std(0x3a2c25, 0.94);
  const brass = std(0xc59a55, 0.45, 0.45);
  const cream = std(0xf0e4cc, 0.9);
  const sage = std(0x8ea78f, 0.86);
  const deepSage = std(0x5d7d6f, 0.84);
  const coral = std(0xd9796d, 0.84);
  const ochre = std(0xcf9f55, 0.86);
  const tan = std(0xb99d78, 0.88);

  const palette = isB
    ? [coral, coral, ochre, cream, tan, deepSage, coral, sage]
    : [sage, cream, deepSage, tan, ochre, coral, sage, cream];

  function box(parent, material, w, h, d, x, y, z) {
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), material);
    mesh.position.set(x, y, z);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    parent.add(mesh);
    return mesh;
  }

  function rng(seed) {
    let s = seed >>> 0;
    return () => {
      s = (Math.imul(s, 1664525) + 1013904223) >>> 0;
      return s / 4294967296;
    };
  }
  const rand = rng(isB ? 0x51b8 : 0xa73c);

  // --- Korpus -------------------------------------------------------------
  const W = 3.6, H = 3.2, D = 0.34;
  box(shelf, wood, W, 0.22, D + 0.02, 0, 0.11, 0);                 // Sockel
  box(shelf, back, W - 0.14, 2.82, 0.04, 0, 1.63, -0.15);          // Rückwand
  for (const s of [-1, 1]) {
    box(shelf, wood, 0.09, 2.9, D, s * (W / 2 - 0.045), 1.66, 0);  // Seitenwangen
    box(shelf, woodLight, 0.035, 2.74, 0.02, s * (W / 2 - 0.025), 1.66, 0.17); // Zierleiste
  }
  box(shelf, woodLight, W + 0.02, 0.06, D + 0.08, 0, 3.03, 0.04);  // Kranz
  box(shelf, wood, W + 0.14, 0.14, D + 0.06, 0, 3.13, 0);          // Abschlussbrett
  box(shelf, brass, W - 0.3, 0.02, 0.02, 0, 2.99, 0.215);          // Messingkante

  const shelves = [0.62, 1.18, 1.74, 2.30, 2.84];
  for (const y of shelves) box(shelf, woodLight, W - 0.18, 0.05, D - 0.04, 0, y, 0.01);

  // --- Buchreihen -----------------------------------------------------------
  function fillRow(y0, maxH, xStart, xEnd, density) {
    let x = xStart;
    while (x < xEnd - 0.07) {
      if (rand() > density) { x += 0.08 + rand() * 0.14; continue; }
      const w = 0.05 + rand() * 0.075;
      const h = maxH * (0.6 + rand() * 0.38);
      const d = 0.2 + rand() * 0.09;
      const mat = palette[Math.floor(rand() * palette.length)];
      const z = 0.02 + (0.3 - d) / 2;
      const lean = rand() < 0.07 ? (rand() < 0.5 ? -0.15 : 0.15) : 0;
      const book = box(shelf, mat, w, h, d, x + w / 2, y0 + h / 2, z);
      if (lean) {
        book.rotation.z = lean;
        book.position.x += Math.sign(lean) * 0.035;
        book.position.y = y0 + (h * Math.cos(lean) + w * Math.abs(Math.sin(lean))) / 2;
      } else if (rand() < 0.5) {
        // Rückenband / Titelstreifen
        const bandMat = rand() < 0.45 ? brass : cream;
        box(shelf, bandMat, w * 0.72, 0.032, 0.008, x + w / 2, y0 + h * (0.3 + rand() * 0.4), z + d / 2 + 0.004);
      }
      x += w + 0.006 + rand() * 0.03;
    }
  }
  fillRow(0.645, 0.44, -1.66, 1.66, 0.92);
  fillRow(1.205, 0.44, -1.66, 1.66, 0.86);
  fillRow(1.765, 0.44, -1.66, 1.66, 0.9);
  fillRow(2.325, 0.42, -1.66, 1.66, 0.84);

  // Unteres Fach: zwei liegende Stapel und ein Kasten.
  for (let i = 0; i < 3; i++) {
    box(shelf, palette[(i + (isB ? 0 : 2)) % palette.length], 0.5 - i * 0.05, 0.07, 0.3, -1.2 + (rand() - 0.5) * 0.06, 0.265 + i * 0.072, 0.02);
  }
  box(shelf, deepSage, 0.52, 0.3, 0.32, -0.45, 0.39, 0.0);
  box(shelf, brass, 0.06, 0.09, 0.02, -0.45, 0.4, 0.165);
  for (let i = 0; i < 2; i++) {
    box(shelf, palette[(i + (isB ? 3 : 1)) % palette.length], 0.46, 0.075, 0.3, 0.75 + i * 0.03, 0.28 + i * 0.078, 0.02);
  }
  box(shelf, cream, 0.34, 0.2, 0.26, 1.38, 0.33, 0.0);
  box(shelf, coral, 0.36, 0.04, 0.28, 1.38, 0.45, 0.0);

  // Oberes Fach: Globus, Stapel und ein kleines Lesezeichen.
  const globeY = 2.895;
  box(shelf, wood, 0.2, 0.035, 0.2, -1.08, globeY + 0.017, 0.02);
  const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.1, 8), brass);
  stem.position.set(-1.08, globeY + 0.08, 0.02); stem.castShadow = true; shelf.add(stem);
  const globe = new THREE.Mesh(new THREE.SphereGeometry(0.145, 14, 10), deepSage);
  globe.position.set(-1.08, globeY + 0.24, 0.02); globe.castShadow = true; globe.receiveShadow = true; shelf.add(globe);
  const meridian = new THREE.Mesh(new THREE.TorusGeometry(0.165, 0.012, 6, 18), brass);
  meridian.position.set(-1.08, globeY + 0.24, 0.02); meridian.rotation.y = 0.5; meridian.castShadow = true; shelf.add(meridian);

  for (let i = 0; i < 3; i++) {
    box(shelf, palette[(i + 1) % palette.length], 0.44 - i * 0.04, 0.065, 0.28, 0.75 - i * 0.02, globeY + 0.033 + i * 0.068, 0.02);
  }
  box(shelf, coral, 0.05, 0.24, 0.012, 0.9, globeY + 0.12, 0.168);
  box(shelf, cream, 0.16, 0.26, 0.16, 1.3, globeY + 0.13, 0.02);

  return shelf;
}
