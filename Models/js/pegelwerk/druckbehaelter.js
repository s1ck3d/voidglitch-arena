import * as THREE from 'three';

// Druckkessel (Windkessel) für Level 18 „Pegelwerk“.
// Außenmaß ≈ 1,5 × 3,6 × 1,5 m, Ursprung unten mittig.
// Variante a: schiefergrauer Kessel mit Bernsteinring, Variante b: bronzefarbener Kessel mit Petrolring.
export function createDruckBehaelter(variant = 'a') {
  const isB = variant === 'b';
  const kessel = new THREE.Group();
  kessel.name = `Druckbehaelter_${variant}`;

  const mantel = new THREE.MeshStandardMaterial({ color: isB ? 0x6b5a44 : 0x55686f, roughness: 0.55, metalness: 0.5 });
  const kappe = new THREE.MeshStandardMaterial({ color: isB ? 0x5a4a38 : 0x45545b, roughness: 0.6, metalness: 0.5 });
  const band = new THREE.MeshStandardMaterial({ color: isB ? 0x0f5a5e : 0xd3a64a, roughness: 0.6, metalness: 0.3 });
  const stahl = new THREE.MeshStandardMaterial({ color: 0x8b9aa0, roughness: 0.42, metalness: 0.72 });
  const dunkel = new THREE.MeshStandardMaterial({ color: 0x232d32, roughness: 0.85, metalness: 0.3 });
  const glas = new THREE.MeshStandardMaterial({ color: 0xe6eadf, roughness: 0.25, metalness: 0.1, emissive: 0xd9c79a, emissiveIntensity: 0.3 });
  const zeiger = new THREE.MeshStandardMaterial({ color: 0x8a2f22, roughness: 0.7 });

  function add(geo, mat, x, y, z) {
    const m = new THREE.Mesh(geo, mat);
    m.position.set(x, y, z);
    m.castShadow = true;
    m.receiveShadow = true;
    kessel.add(m);
    return m;
  }

  // Füße (3 Stück) + Sattel
  for (let i = 0; i < 3; i++) {
    const a = (i / 3) * Math.PI * 2 + Math.PI / 6;
    const fuss = add(new THREE.BoxGeometry(0.2, 0.46, 0.3), dunkel, Math.cos(a) * 0.46, 0.23, Math.sin(a) * 0.46);
    fuss.rotation.y = -a;
    add(new THREE.BoxGeometry(0.34, 0.05, 0.42), dunkel, Math.cos(a) * 0.46, 0.025, Math.sin(a) * 0.46).rotation.y = -a;
  }

  // Kesselzylinder + Kappen
  add(new THREE.CylinderGeometry(0.62, 0.62, 1.9, 18), mantel, 0, 1.42, 0);
  const unten = add(new THREE.SphereGeometry(0.62, 18, 8, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), kappe, 0, 0.47, 0);
  unten.scale.set(1, 0.62, 1);
  const oben = add(new THREE.SphereGeometry(0.62, 18, 8, 0, Math.PI * 2, 0, Math.PI / 2), kappe, 0, 2.37, 0);
  oben.scale.set(1, 0.62, 1);

  // Bänder
  for (const y of [0.72, 1.42, 2.12]) {
    add(new THREE.CylinderGeometry(0.645, 0.645, 0.09, 18), band, 0, y, 0);
  }
  // Schweißnähte
  add(new THREE.CylinderGeometry(0.625, 0.625, 0.03, 18), kappe, 0, 1.07, 0);
  add(new THREE.CylinderGeometry(0.625, 0.625, 0.03, 18), kappe, 0, 1.77, 0);

  // Stutzen oben + Rohrbogen + Flansch
  add(new THREE.CylinderGeometry(0.14, 0.16, 0.3, 10), stahl, 0, 2.74, 0);
  add(new THREE.CylinderGeometry(0.22, 0.22, 0.06, 10), dunkel, 0, 2.9, 0);
  const bogen = add(new THREE.TorusGeometry(0.2, 0.12, 8, 10, Math.PI / 2), stahl, 0.2, 3.12, 0);
  bogen.rotation.z = 0;
  add(new THREE.CylinderGeometry(0.12, 0.12, 0.5, 10), stahl, 0.4, 3.32, 0);
  add(new THREE.CylinderGeometry(0.2, 0.2, 0.05, 10), dunkel, 0.4, 3.58, 0);
  // Sicherheitsventil
  add(new THREE.CylinderGeometry(0.06, 0.08, 0.24, 8), band, -0.24, 2.86, 0.1);
  add(new THREE.CylinderGeometry(0.1, 0.1, 0.04, 8), stahl, -0.24, 2.99, 0.1);

  // Manometer vorn
  const gauge = add(new THREE.CylinderGeometry(0.17, 0.17, 0.06, 16), stahl, 0, 1.78, 0.66);
  gauge.rotation.x = Math.PI / 2;
  const face = add(new THREE.CylinderGeometry(0.14, 0.14, 0.02, 16), glas, 0, 1.78, 0.695);
  face.rotation.x = Math.PI / 2;
  const needle = add(new THREE.BoxGeometry(0.02, 0.13, 0.012), zeiger, 0.03, 1.82, 0.71);
  needle.rotation.z = -0.6;
  add(new THREE.CylinderGeometry(0.03, 0.04, 0.08, 8), stahl, 0, 1.78, 0.63).rotation.x = Math.PI / 2;

  // Steigleiter aus Stahl an der Rückseite
  for (let s = -1; s <= 1; s += 2) {
    add(new THREE.CylinderGeometry(0.022, 0.022, 2.3, 6), stahl, s * 0.2, 1.75, -0.72);
  }
  for (let r = 0; r < 6; r++) {
    add(new THREE.CylinderGeometry(0.018, 0.018, 0.4, 6), stahl, 0, 0.82 + r * 0.36, -0.72).rotation.z = Math.PI / 2;
  }
  // Halterungen zur Wand
  for (const y of [0.9, 2.1]) {
    add(new THREE.BoxGeometry(0.5, 0.05, 0.1), dunkel, 0, y, -0.78);
  }

  // Warnschild-Tafel
  add(new THREE.BoxGeometry(0.34, 0.24, 0.02), band, -0.02, 1.12, 0.64);
  add(new THREE.BoxGeometry(0.24, 0.05, 0.025), dunkel, -0.02, 1.17, 0.65);
  add(new THREE.BoxGeometry(0.16, 0.04, 0.025), dunkel, -0.06, 1.065, 0.65);

  return kessel;
}
