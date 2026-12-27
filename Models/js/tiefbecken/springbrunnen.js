// tiefbecken-fountain.js
import * as THREE from 'three';

// Art-déco-Springbrunnen für Level 9 „Tiefbecken“ – dekorativer Fokuspunkt auf
// der Promenade. Achteckiges Terrazzobecken, zweistufiger Porzellansockel,
// Messingstrahl mit leuchtendem Wasserkegel. Außenmaß ≈ 3,7 × 3,2 × 3,7 m.
// Ursprung: unten mittig. Kollisionsfrei. Variante a: Porzellanschale mit
// Petrolband, Variante b: Roséschale mit Cremeband.
export function createTiefbeckenFountain(variant = 'a') {
  const isB = variant === 'b';
  const fountain = new THREE.Group();
  fountain.name = `Tiefbecken-Springbrunnen-${isB ? 'b' : 'a'}`;

  const std = (color, roughness, metalness = 0, flat = false, side = false) => {
    const m = new THREE.MeshStandardMaterial({ color, roughness, metalness, flatShading: flat });
    if (side) m.side = THREE.DoubleSide;
    return m;
  };
  const petrol = std(0x17474c, 0.4, 0.05, true);
  const deepPetrol = std(0x0f2e32, 0.45, 0.05, true);
  const porcelain = std(0xf3ece2, 0.5);
  const rose = std(0xc98f8c, 0.72, 0, true);
  const brass = std(0xc9a468, 0.35, 0.55);
  const water = new THREE.MeshStandardMaterial({
    color: 0xb7ece6, emissive: 0x63cfc8, emissiveIntensity: 0.55, roughness: 0.18, metalness: 0.1,
  });
  const waterJet = new THREE.MeshStandardMaterial({
    color: 0xd8f7f2, emissive: 0x7fdcd4, emissiveIntensity: 0.75, roughness: 0.25,
    transparent: true, opacity: 0.82, side: THREE.DoubleSide,
  });

  function add(mesh, x, y, z, shadow = true) {
    mesh.position.set(x, y, z);
    mesh.castShadow = shadow;
    mesh.receiveShadow = shadow;
    fountain.add(mesh);
    return mesh;
  }

  // --- Becken (Achteck) ----------------------------------------------------------
  const basin = add(new THREE.Mesh(new THREE.CylinderGeometry(1.72, 1.82, 0.6, 8), petrol), 0, 0.3, 0);
  basin.rotation.y = Math.PI / 8;
  const rim = add(new THREE.Mesh(new THREE.CylinderGeometry(1.84, 1.84, 0.11, 8), porcelain), 0, 0.65, 0);
  rim.rotation.y = Math.PI / 8;
  // Zierband aus Rosé-Terrazzo an der Beckenwand
  const band = add(new THREE.Mesh(new THREE.CylinderGeometry(1.79, 1.81, 0.15, 8), isB ? porcelain : rose), 0, 0.34, 0, false);
  band.rotation.y = Math.PI / 8;
  // Wasserfläche im Becken
  const pool = add(new THREE.Mesh(new THREE.CylinderGeometry(1.6, 1.6, 0.05, 8), water), 0, 0.58, 0, false);
  pool.rotation.y = Math.PI / 8;

  // --- Sockel und Schale ------------------------------------------------------------
  add(new THREE.Mesh(new THREE.CylinderGeometry(0.56, 0.7, 0.16, 8), deepPetrol), 0, 0.68, 0);
  add(new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.48, 0.74, 8), petrol), 0, 1.11, 0);
  add(new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.42, 0.07, 8), brass), 0, 1.15, 0);
  // Schale (Lathe-Profil)
  const bowlProfile = [
    new THREE.Vector2(0.1, 0.0),
    new THREE.Vector2(0.42, 0.04),
    new THREE.Vector2(0.74, 0.14),
    new THREE.Vector2(0.86, 0.3),
    new THREE.Vector2(0.8, 0.32),
    new THREE.Vector2(0.66, 0.22),
    new THREE.Vector2(0.12, 0.1),
  ];
  add(new THREE.Mesh(new THREE.LatheGeometry(bowlProfile, 16), isB ? rose : porcelain), 0, 1.5, 0);
  const bowlWater = add(new THREE.Mesh(new THREE.CylinderGeometry(0.7, 0.7, 0.03, 16), water), 0, 1.71, 0, false);
  bowlWater.receiveShadow = false;

  // --- Strahl -------------------------------------------------------------------------
  add(new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.12, 0.5, 8), brass), 0, 1.9, 0);
  add(new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 0.05, 8), brass), 0, 2.15, 0);
  const jet = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.15, 0.82, 8, 1, true), waterJet);
  jet.position.set(0, 2.6, 0);
  jet.castShadow = false;
  jet.receiveShadow = false;
  jet.userData.noBake = false;
  fountain.add(jet);
  const crown = new THREE.Mesh(new THREE.OctahedronGeometry(0.085, 0), waterJet);
  crown.position.set(0, 3.05, 0);
  crown.castShadow = false;
  fountain.add(crown);
  // Vier kleine Messingstrahlrohre auf dem Schalenrand
  for (let i = 0; i < 4; i++) {
    const a = i * Math.PI / 2 + Math.PI / 4;
    const spout = add(new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.055, 0.22, 6), brass), Math.cos(a) * 0.76, 1.8, Math.sin(a) * 0.76);
    spout.rotation.z = -Math.cos(a) * 0.5;
    spout.rotation.x = Math.sin(a) * 0.5;
  }

  return fountain;
}
