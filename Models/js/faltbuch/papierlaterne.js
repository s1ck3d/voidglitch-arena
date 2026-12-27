// faltbuch-paper-lantern.js
import * as THREE from 'three';

// Faltlaterne auf Pfosten für Level 8 „Faltbuch“: warme Lichtinsel an Wegen und
// Toren. Außenmaß ≈ 1,05 × 3,5 × 1,05 m. Ursprung: unten mittig.
// Variante a: Akkordeon-Laube in Warmweiß (Korallquaste), Variante b: gefaltete
// Rautenlaterne (Salbeiquaste). Die Papierfläche leuchtet emissiv und bleibt
// von der Papierkorn-Textur des Builders ausgenommen.
export function createFaltbuchPaperLantern(variant = 'a') {
  const isB = variant === 'b';
  const group = new THREE.Group();
  group.name = `Faltbuch-Papierlaterne-${isB ? 'b' : 'a'}`;

  const std = (color, roughness, metalness = 0, flat = false) =>
    new THREE.MeshStandardMaterial({ color, roughness, metalness, flatShading: flat });
  const wood = std(0x5a4436, 0.86);
  const woodLight = std(0x8a6a4c, 0.84);
  const stone = std(0xe9dcc4, 0.92);
  const brass = std(0xc59a55, 0.38, 0.6);
  const accent = std(isB ? 0x86a08a : 0xd9796d, 0.84);
  const glow = new THREE.MeshStandardMaterial({
    color: isB ? 0xfff0c8 : 0xffe0a8,
    emissive: isB ? 0xffbe6a : 0xffb056,
    emissiveIntensity: isB ? 0.62 : 0.68,
    roughness: 0.82,
    flatShading: true,
  });

  function add(mesh, parent, x, y, z) {
    mesh.position.set(x, y, z);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    parent.add(mesh);
    return mesh;
  }

  // --- Sockel und Pfosten ------------------------------------------------------
  add(new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.36, 0.12, 6), stone), group, 0, 0.06, 0);
  add(new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.27, 0.1, 6), wood), group, 0, 0.17, 0);
  add(new THREE.Mesh(new THREE.BoxGeometry(0.11, 2.5, 0.11), wood), group, 0, 1.47, 0);
  add(new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.06, 0.15), brass), group, 0, 0.56, 0);
  add(new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.06, 0.15), brass), group, 0, 2.32, 0);
  // Kranz + Spitze
  add(new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.07, 0.2), woodLight), group, 0, 2.73, 0);
  add(new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.26, 4), brass), group, 0, 2.9, 0).rotation.y = Math.PI / 4;

  // Ausleger mit Strebe zum Pfosten (Laterne hängt bei x = +0,46)
  add(new THREE.Mesh(new THREE.BoxGeometry(0.84, 0.07, 0.07), wood), group, 0.26, 2.62, 0);
  const strut = add(new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.52, 0.05), woodLight), group, 0.17, 2.4, 0);
  strut.rotation.z = 0.72;
  add(new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.08, 0.1), brass), group, 0.56, 2.6, 0);
  add(new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.12, 6), brass), group, 0.56, 2.5, 0);

  // --- Laternenkörper -----------------------------------------------------------
  const lantern = new THREE.Group();
  lantern.position.set(0.56, 2.08, 0);
  group.add(lantern);

  let shapePts;
  if (isB) {
    // gefaltete Rautenlaterne (4-seitig)
    shapePts = [
      new THREE.Vector2(0.03, -0.46),
      new THREE.Vector2(0.2, -0.24),
      new THREE.Vector2(0.3, 0.0),
      new THREE.Vector2(0.2, 0.24),
      new THREE.Vector2(0.03, 0.46),
    ];
  } else {
    // Akkordeon-Laube: Zickzack-Profil
    shapePts = [];
    const n = 9;
    for (let i = 0; i < n; i++) {
      const t = i / (n - 1);
      const y = -0.36 + t * 0.72;
      const bulge = Math.sin(Math.PI * (0.08 + t * 0.84));
      const r = (i % 2 === 0 ? 0.19 : 0.35) * bulge + 0.06;
      shapePts.push(new THREE.Vector2(r, y));
    }
  }
  const lathe = new THREE.Mesh(new THREE.LatheGeometry(shapePts, isB ? 4 : 8), glow);
  lathe.castShadow = false;
  lathe.receiveShadow = false;
  if (isB) lathe.rotation.y = Math.PI / 4;
  lantern.add(lathe);

  // Kappen oben/unten
  add(new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.13, 0.06, 8), wood), lantern, 0, isB ? 0.48 : 0.39, 0);
  add(new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.07, 0.05, 8), wood), lantern, 0, isB ? -0.48 : -0.39, 0);
  // Quaste
  add(new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.08, 6), accent), lantern, 0, (isB ? -0.54 : -0.45), 0);
  add(new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.05, 0.3, 6), accent), lantern, 0, (isB ? -0.73 : -0.64), 0);

  return group;
}
