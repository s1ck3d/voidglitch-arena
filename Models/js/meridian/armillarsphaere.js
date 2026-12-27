import * as THREE from 'three';

// Armillarsphäre – Hero-Landmarke für Fernmaß. Sockel 1.2×0.9 (H 0.9)
// mit drei Messing-Ringen (r 0.8) um eine Zentral-Kugel; Gesamthöhe
// ~2.5. Variante a: Ringpalette azurith/messing, Vollsockel;
// b: nur zwei Ringe + Equatorialring dicker, Sockel mit Blendrahmen;
// c: kleinere Version (Ringe r 0.6) für Seitenecken.
export function createArmillarsphaere(variant = 'a') {
  const key = String(variant);
  const group = new THREE.Group();
  group.name = 'Armillarsphaere_' + key;

  const small = key === 'c';
  const R = small ? 0.6 : 0.8;
  const SOCKEL_H = small ? 0.7 : 0.9;

  const brass = new THREE.MeshStandardMaterial({ name: 'Armilla_Messing', color: 0xb08a3e, roughness: 0.35, metalness: 0.8 });
  const brassDark = new THREE.MeshStandardMaterial({ name: 'Armilla_Messing_Dunkel', color: 0x8a6a2e, roughness: 0.45, metalness: 0.75 });
  const azurith = new THREE.MeshStandardMaterial({ name: 'Armilla_Azurith', color: 0x2e5f9e, roughness: 0.45, metalness: 0.4 });
  const stone = new THREE.MeshStandardMaterial({ name: 'Sockel_Stein', color: 0x8d8577, roughness: 0.9 });
  const stoneDark = new THREE.MeshStandardMaterial({ name: 'Sockel_Stein_Dunkel', color: 0x6f6a5e, roughness: 0.92 });
  const orbMat = new THREE.MeshStandardMaterial({
    name: 'Zentral_Kugel', color: 0x9fc4d4, roughness: 0.2, metalness: 0.3,
    emissive: 0x2a4a5a, emissiveIntensity: 0.5,
  });

  function mesh(name, geo, m) {
    const o = new THREE.Mesh(geo, m);
    o.name = name;
    o.castShadow = true;
    o.receiveShadow = true;
    group.add(o);
    return o;
  }

  // Sockel: gestuft, quadratisch
  mesh('Sockelstufe', new THREE.BoxGeometry(1.2, 0.25, 1.2 * (small ? 0.85 : 1)), stoneDark).position.y = 0.125;
  mesh('Sockelkoerper', new THREE.BoxGeometry(0.95, SOCKEL_H - 0.4, 0.95 * (small ? 0.85 : 1)), stone).position.y = 0.25 + (SOCKEL_H - 0.4) / 2;
  mesh('Sockelplatte', new THREE.BoxGeometry(1.1, 0.15, 1.1 * (small ? 0.85 : 1)), stoneDark).position.y = SOCKEL_H - 0.075;

  if (key === 'b') {
    // Blendrahmen an der Sockel Vorderseite
    const frame = mesh('Blendrahmen', new THREE.BoxGeometry(0.6, 0.4, 0.05), brassDark);
    frame.position.set(0, SOCKEL_H * 0.5, 0.5 * (small ? 0.85 : 1) * 0.5 + 0.01);
    const grille = mesh('Gitter', new THREE.BoxGeometry(0.5, 0.3, 0.02), stoneDark);
    grille.position.copy(frame.position);
    grille.position.z += 0.02;
  }

  // Ring-Drehklotz auf der Sockelplatte
  const hubY = SOCKEL_H + 0.08;
  mesh('Lagerbock', new THREE.CylinderGeometry(0.12, 0.18, 0.18, 10), brassDark).position.y = hubY;

  const centerY = hubY + 0.1 + R;
  const ringGeo = new THREE.TorusGeometry(R, 0.035, 8, 40);

  // Ring 1: Meridian (vertikal, NO-SO)
  const r1 = mesh('Ring_Meridian', ringGeo, brass);
  r1.position.y = centerY;
  r1.rotation.y = Math.PI / 5;

  // Ring 2: Equator (waagerecht)
  const r2 = mesh('Ring_Equator', new THREE.TorusGeometry(R * 1.02, key === 'b' ? 0.05 : 0.035, 8, 40), brassDark);
  r2.position.y = centerY;
  r2.rotation.x = Math.PI / 2;
  r2.rotation.y = 0.2;

  // Ring 3: Kollektur (schräg) – bei c nur einer 
  const r3 = mesh('Ring_Kollektur', ringGeo, azurith);
  r3.position.y = centerY;
  r3.rotation.x = Math.PI / 3;
  r3.rotation.z = 0.5;

  if (!small) {
    // Ring 4: kleiner horizontaler Innenring
    const r4 = mesh('Ring_Innen', new THREE.TorusGeometry(R * 0.62, 0.025, 6, 30), brass);
    r4.position.y = centerY;
    r4.rotation.x = Math.PI / 2 + 0.35;
  }

  // Zentral-Kugel + Achse
  const orb = mesh('Zentral_Kugel', new THREE.SphereGeometry(R * 0.3, 14, 10), orbMat);
  orb.position.y = centerY;
  const axis = mesh('Polachse', new THREE.CylinderGeometry(0.02, 0.02, R * 2.25, 6), brassDark);
  axis.position.y = centerY;
  axis.rotation.z = 0.41; // ≈ 23.5° Neigung
  for (const s of [1, -1]) {
    const cap = mesh('Polkappe', new THREE.SphereGeometry(0.045, 8, 6), brass);
    cap.position.set(s * Math.sin(0.41) * R * 1.12, centerY + s * Math.cos(0.41) * R * 1.12, 0);
  }

  // Graduierring-Andeutung: kleine Kugeln am Equator
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    const dot = mesh('Gradskala', new THREE.SphereGeometry(0.02, 5, 4), brass);
    dot.position.set(Math.cos(a) * R * 1.02, centerY, Math.sin(a) * R * 1.02);
    dot.castShadow = false;
  }

  group.updateMatrixWorld(true);
  return group;
}