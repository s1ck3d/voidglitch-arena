// tiefbecken-notice-board.js
import * as THREE from 'three';

// Art-déco-Anschlagtafel für Level 9 „Tiefbecken“ (Wandmontage): Messingrahmen,
// drei Plakate mit Bäderordnung und Bahnplan. Außenmaß 3,0 × 1,7 × 0,14 m.
// Ursprung: Mitte der Rückwand (z = 0), Vorderseite +Z. Variante a: petrolfarbene
// Kopfzeile („Bahnplan“), Variante b: roséfarbene Kopfzeile („Bäderordnung“).
export function createTiefbeckenNoticeBoard(variant = 'a') {
  const isB = variant === 'b';
  const board = new THREE.Group();
  board.name = `Tiefbecken-Anschlagtafel-${isB ? 'b' : 'a'}`;

  const std = (color, roughness, metalness = 0) =>
    new THREE.MeshStandardMaterial({ color, roughness, metalness });
  const frame = std(0x17474c, 0.45);
  const cream = std(0xf3ecdf, 0.86);
  const paper = std(0xfaf4e8, 0.9);
  const accent = std(isB ? 0xc47a76 : 0x1f555b, 0.7);
  const accent2 = std(isB ? 0x1f555b : 0xc47a76, 0.7);
  const brass = std(0xc9a468, 0.36, 0.55);
  const ink = std(0x21393d, 0.8);

  function box(material, w, h, d, x, y, z) {
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), material);
    mesh.position.set(x, y, z);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    board.add(mesh);
    return mesh;
  }

  // Rahmen und Rückwand
  box(frame, 3.0, 1.7, 0.07, 0, 0, 0.035);
  box(cream, 2.84, 1.54, 0.03, 0, 0, 0.08);
  // Messing-Zierleisten
  box(brass, 3.06, 0.06, 0.1, 0, 0.85, 0.05);
  box(brass, 3.06, 0.06, 0.1, 0, -0.85, 0.05);
  box(brass, 0.06, 1.76, 0.1, -1.5, 0, 0.05);
  box(brass, 0.06, 1.76, 0.1, 1.5, 0, 0.05);

  // Kopfzeile
  box(accent, 2.84, 0.3, 0.02, 0, 0.62, 0.105);
  box(cream, 0.9, 0.07, 0.01, -0.8, 0.62, 0.12);
  box(cream, 0.5, 0.05, 0.01, -1.0, 0.62, 0.12);
  // Dekozacke rechts in der Kopfzeile
  for (let i = 0; i < 4; i++) {
    const zacke = box(cream, 0.09, 0.2, 0.01, 0.98 - i * 0.12, 0.62, 0.12);
    zacke.rotation.z = i % 2 === 0 ? 0.6 : -0.6;
  }

  // Drei Plakate
  for (let p = 0; p < 3; p++) {
    const px = -0.95 + p * 0.95;
    box(paper, 0.82, 0.96, 0.025, px, -0.14, 0.105);
    const head = p === 1 ? accent2 : accent;
    box(head, 0.74, 0.11, 0.01, px, 0.29, 0.121);
    // Zeilenblöcke
    for (let l = 0; l < 5; l++) {
      const w = 0.62 - (l % 3) * 0.1;
      box(ink, w, 0.035, 0.008, px - (0.62 - w) / 2, 0.14 - l * 0.105, 0.121);
    }
    // Motiv: Sonne (p 0), Welle (p 1), Bahnen (p 2)
    if (p === 0) {
      const sun = new THREE.Mesh(new THREE.CircleGeometry(0.13, 14), accent2);
      sun.position.set(px, -0.46, 0.122);
      board.add(sun);
      for (let r = 0; r < 6; r++) {
        const ray = box(brass, 0.03, 0.12, 0.008, px + Math.cos(r * 1.047) * 0.21, -0.46 + Math.sin(r * 1.047) * 0.21, 0.122);
        ray.rotation.z = r * 1.047 - Math.PI / 2;
      }
    } else if (p === 1) {
      for (let w = 0; w < 3; w++) {
        const wave = box(ink, 0.2, 0.04, 0.008, px - 0.22 + w * 0.22, -0.5 + (w % 2) * 0.04, 0.122);
        wave.rotation.z = w % 2 === 0 ? 0.35 : -0.35;
      }
    } else {
      for (let l = 0; l < 3; l++) {
        box(ink, 0.62, 0.045, 0.008, px, -0.42 - l * 0.09, 0.122);
        box(accent2, 0.1, 0.045, 0.008, px - 0.27, -0.42 - l * 0.09, 0.126);
      }
    }
    // Messing-Nagel oben
    const nail = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.03, 8), brass);
    nail.rotation.x = Math.PI / 2;
    nail.position.set(px, 0.39, 0.125);
    board.add(nail);
  }

  // Ablageleiste mit Kreide-/Schlüssel-Andeutung
  box(frame, 2.9, 0.07, 0.16, 0, -0.78, 0.12);
  box(brass, 0.22, 0.04, 0.04, 0.9, -0.72, 0.14);
  box(cream, 0.12, 0.07, 0.05, -0.7, -0.72, 0.14);

  return board;
}
