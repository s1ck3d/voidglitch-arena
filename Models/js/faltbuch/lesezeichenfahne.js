// faltbuch-bookmark-banner.js
import * as THREE from 'three';

// Lesezeichen-Fahne für Level 8 „Faltbuch“: Holzmast mit Ausleger, daran drei
// wehende Lesezeichen (Koralle, Salbei, Ocker) mit Quasten. Außenmaß ≈ 1,0 × 3,7 × 0,4 m.
// Ursprung: unten mittig. Nicht klonen (userData.update schwingt die Lesezeichen);
// der Builder erzeugt je Standort eine frische Instanz und ruft update(sekunden).
export function createFaltbuchBookmarkBanner(variant = 'a') {
  const isB = variant === 'b';
  const group = new THREE.Group();
  group.name = `Faltbuch-Lesezeichenfahne-${isB ? 'b' : 'a'}`;

  const std = (color, roughness, metalness = 0, side = false) => {
    const m = new THREE.MeshStandardMaterial({ color, roughness, metalness });
    if (side) m.side = THREE.DoubleSide;
    return m;
  };
  const wood = std(0x5a4436, 0.86);
  const woodLight = std(0x8a6a4c, 0.84);
  const stone = std(0xe9dcc4, 0.92);
  const brass = std(0xc59a55, 0.38, 0.6);
  const cream = std(0xf3ead6, 0.9);
  const coral = std(0xd9796d, 0.86, 0, true);
  const sage = std(0x86a08a, 0.86, 0, true);
  const ochre = std(0xcf9f55, 0.86, 0, true);
  const band = std(0xfaf3e4, 0.9);

  function add(mesh, parent, x, y, z) {
    mesh.position.set(x, y, z);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    parent.add(mesh);
    return mesh;
  }

  // --- Sockel und Mast ---------------------------------------------------------
  add(new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.34, 0.1, 6), stone), group, 0, 0.05, 0);
  add(new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.24, 0.1, 6), woodLight), group, 0, 0.15, 0);
  add(new THREE.Mesh(new THREE.CylinderGeometry(0.048, 0.064, 3.3, 8), wood), group, 0, 1.8, 0);
  add(new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.075, 0.07, 8), brass), group, 0, 0.95, 0);
  add(new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 0.06, 8), brass), group, 0, 2.5, 0);
  add(new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.06, 0.08, 8), brass), group, 0, 3.44, 0);
  add(new THREE.Mesh(new THREE.OctahedronGeometry(0.13, 0), brass), group, 0, 3.58, 0);
  // Ausleger mit Strebe
  const arm = add(new THREE.Mesh(new THREE.BoxGeometry(1.05, 0.06, 0.06), woodLight), group, 0.2, 3.12, 0);
  arm.rotation.z = 0.05;
  const strut = add(new THREE.Mesh(new THREE.BoxGeometry(0.045, 0.62, 0.045), wood), group, 0.19, 2.86, 0);
  strut.rotation.z = 0.86;

  // --- Lesezeichen ---------------------------------------------------------------
  const colors = isB ? [sage, ochre, coral] : [coral, sage, ochre];
  const xs = [-0.24, 0.1, 0.44];
  const lens = [1.02, 1.28, 0.86];
  const bookmarks = [];

  function bookmarkGeo(width, length) {
    const s = new THREE.Shape();
    const hw = width / 2;
    s.moveTo(-hw, 0);
    s.lineTo(hw, 0);
    s.lineTo(hw, -length + 0.13);
    s.lineTo(0, -length);
    s.lineTo(-hw, -length + 0.13);
    s.closePath();
    return new THREE.ShapeGeometry(s);
  }

  for (let i = 0; i < 3; i++) {
    const pivot = new THREE.Group();
    pivot.position.set(xs[i], 3.08, 0);
    group.add(pivot);
    // Kordel
    add(new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.09, 5), band), pivot, 0, -0.045, 0);
    // Lesezeichenfläche (beidseitig)
    const len = lens[i];
    const sheet = new THREE.Mesh(bookmarkGeo(0.21, len), colors[i]);
    sheet.position.set(0, -0.07, 0);
    sheet.castShadow = true;
    pivot.add(sheet);
    // Druckbänder und Sternchen
    for (const fy of [0.16, 0.34]) {
      const bar = add(new THREE.Mesh(new THREE.BoxGeometry(0.165, 0.03, 0.008), band), pivot, 0, -0.07 - len * fy, 0.004);
      bar.receiveShadow = false;
    }
    const star = add(new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.09, 0.008), band), pivot, 0, -0.07 - len * 0.58, 0.004);
    star.rotation.z = Math.PI / 4;
    // Quaste
    add(new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.07, 6), brass), pivot, 0, -0.07 - len - 0.02, 0);
    add(new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.04, 0.22, 6), cream), pivot, 0, -0.07 - len - 0.17, 0);
    bookmarks.push({ pivot: pivot, phase: i * 2.1 + (isB ? 1.3 : 0) });
  }

  group.userData.update = function (elapsed) {
    const t = elapsed || 0;
    for (let i = 0; i < bookmarks.length; i++) {
      const b = bookmarks[i];
      b.pivot.rotation.x = Math.sin(t * 1.25 + b.phase) * 0.15;
      b.pivot.rotation.z = Math.sin(t * 0.85 + b.phase * 1.6) * 0.06;
    }
  };

  return group;
}
