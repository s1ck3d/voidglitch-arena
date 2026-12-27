// faltbuch-inkwell.js
import * as THREE from 'three';

// Überdimensionales Tintenfass mit Federkiel für Level 8 „Faltbuch“.
// Außenmaß ≈ 1,35 × 1,65 × 1,35 m (mit Kiel bis ≈ 2,35 m). Ursprung: unten mittig.
// Variante a: kohlschwarzes Glas, Creme-Feder mit Korallspitze, Kiel nach rechts.
// Variante b: petrolfarbenes Glas, Salbeifeder mit Cremespitze, Kiel nach links.
export function createFaltbuchInkwell(variant = 'a') {
  const isB = variant === 'b';
  const inkwell = new THREE.Group();
  inkwell.name = `Faltbuch-Tintenfass-${isB ? 'b' : 'a'}`;

  const std = (color, roughness, metalness = 0, flat = false) =>
    new THREE.MeshStandardMaterial({ color, roughness, metalness, flatShading: flat });
  const glass = std(isB ? 0x1f4a4c : 0x1c2c33, 0.22, 0.25);
  const ink = std(0x0b1418, 0.12, 0.3);
  const brass = std(0xc59a55, 0.38, 0.6);
  const wood = std(0x6b4f3b, 0.86);
  const label = std(0xf1e6cf, 0.9);
  const inkMark = std(0x33282a, 0.8);
  const vane = std(isB ? 0x9db69a : 0xf3ead6, 0.88, 0, true);
  const tip = std(isB ? 0xf3ead6 : 0xd9796d, 0.86, 0, true);

  const featherMat = vane.clone();
  featherMat.side = THREE.DoubleSide;
  const tipMat = tip.clone();
  tipMat.side = THREE.DoubleSide;

  function add(mesh, x, y, z) {
    mesh.position.set(x, y, z);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    inkwell.add(mesh);
    return mesh;
  }

  // --- Untersetzer -----------------------------------------------------------
  add(new THREE.Mesh(new THREE.CylinderGeometry(0.64, 0.68, 0.07, 24), wood), 0, 0.035, 0);
  add(new THREE.Mesh(new THREE.CylinderGeometry(0.56, 0.56, 0.03, 24), brass), 0, 0.085, 0);

  // --- Glasflasche (Lathe-Profil) -------------------------------------------
  const profile = [
    new THREE.Vector2(0.34, 0.0),
    new THREE.Vector2(0.5, 0.04),
    new THREE.Vector2(0.58, 0.3),
    new THREE.Vector2(0.56, 0.56),
    new THREE.Vector2(0.44, 0.8),
    new THREE.Vector2(0.31, 0.94),
    new THREE.Vector2(0.29, 1.05),
  ];
  add(new THREE.Mesh(new THREE.LatheGeometry(profile, 18), glass), 0, 0.1, 0);
  // Glanzkanten: zwei dünne Facettenringe
  add(new THREE.Mesh(new THREE.CylinderGeometry(0.585, 0.585, 0.05, 18), brass), 0, 0.42, 0);
  add(new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.36, 0.09, 18), brass), 0, 1.16, 0);
  add(new THREE.Mesh(new THREE.CylinderGeometry(0.27, 0.27, 0.02, 18), ink), 0, 1.2, 0);

  // --- Etikett mit Stern und Tintenstrichen ----------------------------------
  const lab = add(new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.42, 0.03), label), 0, 0.56, 0.54);
  lab.rotation.x = -0.14;
  for (const s of [-1, 1]) {
    const bar = add(new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.022, 0.012), inkMark), 0, 0.48 + (s < 0 ? 0 : 0.07), 0.562);
    bar.rotation.x = -0.14;
  }
  for (const ang of [0, Math.PI / 3, -Math.PI / 3]) {
    const ray = add(new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.03, 0.012), inkMark), 0, 0.62, 0.566);
    ray.rotation.x = -0.14;
    ray.rotation.z = ang;
  }

  // --- Federkiel ---------------------------------------------------------------
  const quill = new THREE.Group();
  quill.position.set(0, 1.12, 0);
  quill.rotation.z = isB ? 0.3 : -0.3;
  quill.rotation.x = -0.12;
  inkwell.add(quill);

  const shape = (len, wid) => {
    const s = new THREE.Shape();
    s.moveTo(0, 0);
    s.bezierCurveTo(wid * 0.95, len * 0.16, wid * 1.05, len * 0.62, 0, len);
    s.bezierCurveTo(-wid * 1.05, len * 0.62, -wid * 0.95, len * 0.16, 0, 0);
    return s;
  };
  const vaneGeo = new THREE.ShapeGeometry(shape(1.25, 0.34), 14);
  const vaneMesh = new THREE.Mesh(vaneGeo, featherMat);
  vaneMesh.position.y = 0.26;
  vaneMesh.castShadow = true;
  quill.add(vaneMesh);
  // Spitzenstück (oberes Viertel) in Akzentfarbe, leicht davor
  const tipShape = shape(0.34, 0.2);
  const tipMesh = new THREE.Mesh(new THREE.ShapeGeometry(tipShape, 10), tipMat);
  tipMesh.position.set(0, 1.2, 0.004);
  tipMesh.castShadow = true;
  quill.add(tipMesh);
  // Kiel (Schaft)
  const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.026, 1.62, 6), label);
  shaft.position.y = 0.79;
  shaft.castShadow = true;
  quill.add(shaft);
  // Federschäfte (dünne Rippen) auf der Fahne
  for (const s of [-1, 1]) {
    const rib = new THREE.Mesh(new THREE.BoxGeometry(0.012, 0.98, 0.008), label);
    rib.position.set(s * 0.17, 0.72, 0.006);
    rib.rotation.z = -s * 0.2;
    quill.add(rib);
  }

  return inkwell;
}
