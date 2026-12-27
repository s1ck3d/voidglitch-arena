// faltbuch-book-stack.js
import * as THREE from 'three';

// Bücherstapel für Level 8 „Faltbuch“: vier bis fünf überformatige Bücher,
// schief übereinander, mit Lesebändchen. Außenmaß ≈ 1,35 × 1,10 × 1,00 m.
// Ursprung: unten mittig. Variante a: salbei/ocker, Variante b: koralle/creme.
export function createFaltbuchBookStack(variant = 'a') {
  const isB = variant === 'b';
  const stack = new THREE.Group();
  stack.name = `Faltbuch-Bücherstapel-${isB ? 'b' : 'a'}`;

  const std = (color, roughness, metalness = 0) =>
    new THREE.MeshStandardMaterial({ color, roughness, metalness });
  const cream = std(0xf3e8d2, 0.9);
  const pages = std(0xe6d8bc, 0.94);
  const sage = std(0x86a08a, 0.84);
  const deepSage = std(0x53746a, 0.82);
  const coral = std(0xd46f62, 0.82);
  const ochre = std(0xcf9f55, 0.84);
  const brass = std(0xc59a55, 0.42, 0.5);
  const wood = std(0x6b4f3b, 0.86);

  function rng(seed) {
    let s = seed >>> 0;
    return () => {
      s = (Math.imul(s, 1664525) + 1013904223) >>> 0;
      return s / 4294967296;
    };
  }
  const rand = rng(isB ? 0x3d91 : 0x7c2a);

  function add(parent, material, w, h, d, x, y, z) {
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), material);
    mesh.position.set(x, y, z);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    parent.add(mesh);
    return mesh;
  }

  // Ein Buch: zwei Deckel, Rücken, Seitenblock (Rücken lokal bei −Z, Schnitt +Z).
  function makeBook(width, depth, thickness, cover, accent) {
    const book = new THREE.Group();
    const lid = 0.028;
    add(book, cover, width, lid, depth, 0, lid / 2, 0);
    add(book, cover, width, lid, depth, 0, thickness - lid / 2, 0);
    add(book, cover, width, thickness, 0.045, 0, thickness / 2, -depth / 2 + 0.0225);
    add(book, pages, width - 0.07, thickness - lid * 2 + 0.004, depth - 0.07, 0, thickness / 2, 0.022);
    // Zierbänder auf dem Rücken
    add(book, accent, width * 0.82, 0.022, 0.012, 0, thickness * 0.3, -depth / 2 - 0.006);
    add(book, accent, width * 0.82, 0.022, 0.012, 0, thickness * 0.72, -depth / 2 - 0.006);
    add(book, cream, width * 0.42, thickness * 0.32, 0.012, 0, thickness / 2, -depth / 2 - 0.006);
    return book;
  }

  const covers = isB ? [coral, ochre, deepSage, sage, coral] : [sage, coral, ochre, deepSage, sage];
  const accents = isB ? [brass, cream, brass, cream, brass] : [cream, brass, cream, brass, cream];
  const sizes = [
    [1.26, 0.94, 0.19],
    [1.14, 0.86, 0.17],
    [1.04, 0.8, 0.16],
    [0.9, 0.68, 0.14],
    [0.74, 0.56, 0.12],
  ];
  const turns = isB ? [0.06, -0.3, 0.22, -0.42, 0.62] : [0.06, -0.26, 0.3, -0.38, 0.5];
  const shifts = isB ? [-0.02, 0.07, -0.05, 0.08, -0.1] : [-0.02, -0.06, 0.06, -0.07, 0.09];

  let y = 0;
  for (let i = 0; i < sizes.length; i++) {
    const [w, d, t] = sizes[i];
    const book = makeBook(w, d, t, covers[i], accents[i]);
    book.position.set(shifts[i], y, (rand() - 0.5) * 0.08);
    book.rotation.y = turns[i];
    stack.add(book);
    y += t + 0.004;
  }

  // Lesebändchen aus dem obersten Buch, über den Stapel hängend.
  const topTurn = turns[turns.length - 1];
  const rb = add(stack, coral, 0.06, 0.012, 0.42, shifts[shifts.length - 1] + 0.2, y - 0.01, 0.18);
  rb.rotation.y = topTurn + 0.18;
  const rbDrop = add(stack, coral, 0.06, 0.34, 0.012, shifts[shifts.length - 1] + 0.2 + Math.sin(topTurn + 0.18) * 0.4, y - 0.18, 0.38);
  rbDrop.rotation.y = topTurn + 0.18;
  rbDrop.rotation.x = 0.12;

  // Kleine Messing-Leseklammer obenauf + Notizzettel.
  const note = add(stack, wood, 0.3, 0.012, 0.22, -0.24, y + 0.006, -0.06);
  note.rotation.y = -0.35;
  add(stack, cream, 0.26, 0.008, 0.19, -0.24, y + 0.016, -0.06).rotation.y = -0.35;

  return stack;
}
