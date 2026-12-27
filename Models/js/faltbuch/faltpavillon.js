// faltbuch-fold-pavilion.js
import * as THREE from 'three';

// Pop-up-Pavillon für Level 8 „Faltbuch“: gestufter Papiersockel, vier Pfosten,
// zweistufiges Origami-Dach mit Laterne, Wimpelkette und aufgeschlagenem Buch
// im Inneren. Außenmaß ≈ 6,3 × 6,4 × 6,3 m. Ursprung unten mittig. Kollisionsfrei.
// Variante a: salbeigrünes Dach, Korallknauf. Variante b: korallrotes Dach,
// Salbeiknauf.
export function createFaltbuchFoldPavilion(variant = 'a') {
  const isB = variant === 'b';
  const pav = new THREE.Group();
  pav.name = `Faltbuch-Faltpavillon-${isB ? 'b' : 'a'}`;

  const std = (color, roughness, metalness = 0, flat = false, side = false) => {
    const m = new THREE.MeshStandardMaterial({ color, roughness, metalness, flatShading: flat });
    if (side) m.side = THREE.DoubleSide;
    return m;
  };
  const cream = std(0xf1e6cf, 0.92);
  const wood = std(0x5a4436, 0.86);
  const woodLight = std(0x8a6a4c, 0.84);
  const brass = std(0xc59a55, 0.4, 0.55);
  const roofA = std(isB ? 0xc9615a : 0x53746a, 0.84, 0, true);
  const roofB = std(isB ? 0xe8a48e : 0x8ea78f, 0.84, 0, true);
  const accentA = std(isB ? 0x86a08a : 0xd9796d, 0.82);
  const accentB = std(isB ? 0xf1e6cf : 0xcf9f55, 0.84);
  const glow = new THREE.MeshStandardMaterial({
    color: 0xffe2ae, emissive: 0xffb45c, emissiveIntensity: 0.62, roughness: 0.82, flatShading: true,
  });
  const flagA = std(isB ? 0x86a08a : 0xd9796d, 0.88, 0, false, true);
  const flagB = std(isB ? 0xf1e6cf : 0x86a08a, 0.88, 0, false, true);

  function add(parent, material, w, h, d, x, y, z, ry = 0) {
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), material);
    mesh.position.set(x, y, z);
    mesh.rotation.y = ry;
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    parent.add(mesh);
    return mesh;
  }
  function addMesh(parent, mesh, x, y, z) {
    mesh.position.set(x, y, z);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    parent.add(mesh);
    return mesh;
  }

  // --- Gestufter Papiersockel -------------------------------------------------
  add(pav, cream, 4.6, 0.22, 4.6, 0, 0.11, 0);
  add(pav, roofB, 4.0, 0.2, 4.0, 0, 0.32, 0);
  add(pav, cream, 3.7, 0.14, 3.7, 0, 0.49, 0);
  // Zierlinien an den Sockelkanten
  for (const s of [-1, 1]) {
    add(pav, accentA, 4.62, 0.05, 0.06, 0, 0.2, s * 2.29);
    add(pav, accentA, 0.06, 0.05, 4.62, s * 2.29, 0.2, 0);
  }

  // --- Pfosten und Ringbalken ---------------------------------------------------
  const TOP = 3.62;
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      add(pav, wood, 0.17, TOP - 0.56, 0.17, sx * 1.42, (TOP + 0.56) / 2, sz * 1.42);
      add(pav, brass, 0.22, 0.09, 0.22, sx * 1.42, 0.62, sz * 1.42);
      add(pav, brass, 0.2, 0.08, 0.2, sx * 1.42, TOP - 0.1, sz * 1.42);
    }
  }
  add(pav, woodLight, 3.1, 0.14, 0.14, 0, TOP, 1.42);
  add(pav, woodLight, 3.1, 0.14, 0.14, 0, TOP, -1.42);
  add(pav, woodLight, 0.14, 0.14, 3.1, 1.42, TOP, 0);
  add(pav, woodLight, 0.14, 0.14, 3.1, -1.42, TOP, 0);

  // --- Zweistufiges Origami-Dach -------------------------------------------------
  const roof1 = addMesh(pav, new THREE.Mesh(new THREE.ConeGeometry(3.2, 1.5, 8), roofA), 0, 4.35, 0);
  roof1.rotation.y = Math.PI / 8;
  const roof2 = addMesh(pav, new THREE.Mesh(new THREE.ConeGeometry(2.05, 1.3, 8), roofB), 0, 5.2, 0);
  roof2.rotation.y = 0;
  // Traufkante (Kranzlinie)
  const eave = addMesh(pav, new THREE.Mesh(new THREE.CylinderGeometry(3.22, 3.22, 0.07, 8), woodLight), 0, 3.63, 0);
  eave.rotation.y = Math.PI / 8;
  // Knauf
  addMesh(pav, new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.08, 0.42, 6), brass), 0, 6.0, 0);
  addMesh(pav, new THREE.Mesh(new THREE.SphereGeometry(0.17, 12, 8), accentA), 0, 6.2, 0);
  addMesh(pav, new THREE.Mesh(new THREE.ConeGeometry(0.07, 0.36, 6), accentB), 0, 6.5, 0);

  // --- Laterne unter der Dachmitte -------------------------------------------------
  add(pav, wood, 0.1, 0.5, 0.1, 0, 3.82, 0);
  add(pav, brass, 0.05, 0.22, 0.05, 0, 3.48, 0);
  const lamp = addMesh(pav, new THREE.Mesh(new THREE.OctahedronGeometry(0.3, 0), glow), 0, 3.14, 0);
  lamp.castShadow = false;
  add(pav, accentA, 0.035, 0.3, 0.035, 0, 2.72, 0);

  // --- Wimpelkette zwischen den Pfosten (4 Seiten × 4 Wimpel) ----------------------
  const flagShape = new THREE.Shape();
  flagShape.moveTo(-0.11, 0); flagShape.lineTo(0.11, 0); flagShape.lineTo(0, -0.3); flagShape.closePath();
  const flagGeo = new THREE.ShapeGeometry(flagShape);
  for (const side of [0, 1, 2, 3]) {
    const alongZ = side % 2 === 1;
    const fixed = side === 0 ? 1.42 : side === 2 ? -1.42 : side === 1 ? 1.42 : -1.42;
    for (let k = 0; k < 4; k++) {
      const t = -0.93 + k * 0.62;
      const sag = 0.08 * Math.sin(Math.PI * (k + 0.5) / 4);
      const flag = new THREE.Mesh(flagGeo, (k + side) % 2 === 0 ? flagA : flagB);
      if (alongZ) flag.position.set(fixed, 3.36 - sag, t);
      else flag.position.set(t, 3.36 - sag, fixed);
      flag.rotation.y = alongZ ? Math.PI / 2 : 0;
      flag.castShadow = true;
      pav.add(flag);
    }
  }

  // --- Podest mit aufgeschlagenem Riesenbuch -------------------------------------
  add(pav, wood, 0.95, 0.42, 0.7, 0, 0.77, 0);
  add(pav, cream, 1.05, 0.08, 0.8, 0, 1.02, 0);
  add(pav, accentA, 1.0, 0.06, 0.78, 0, 1.09, 0);                 // Buchdeckel
  for (const s of [-1, 1]) {
    const page = add(pav, cream, 0.46, 0.05, 0.7, s * 0.235, 1.17, 0);
    page.rotation.z = s * 0.22;
    // Zeilenandeutung
    for (let l = 0; l < 3; l++) {
      const line = add(pav, woodLight, 0.34, 0.008, 0.03, s * (0.25 + l * 0.015), 1.2 + l * 0.02, -0.18 + l * 0.18);
      line.rotation.z = s * 0.22;
    }
  }
  add(pav, accentB, 0.05, 0.05, 0.56, 0, 1.17, 0);

  return pav;
}
