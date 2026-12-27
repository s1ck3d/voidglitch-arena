import * as THREE from 'three';

// Werkzeugwagen für Level 18 „Pegelwerk“: Schubladenschrank auf Rollen mit
// Schraubstock, Werkzeugwanne und Schiebegriff. Außenmaß ≈ 1,0 × 1,1 × 0,56 m,
// Ursprung unten mittig. Variante a: petrolfarben, Variante b: oxidrot.
export function createWerkzeugwagen(variant = 'a') {
  const isB = variant === 'b';
  const wagen = new THREE.Group();
  wagen.name = `Werkzeugwagen_${variant}`;

  const lack = new THREE.MeshStandardMaterial({ color: isB ? 0x7a3c2c : 0x1d545a, roughness: 0.55, metalness: 0.35 });
  const schublade = new THREE.MeshStandardMaterial({ color: 0x2f3b41, roughness: 0.6, metalness: 0.45 });
  const stahl = new THREE.MeshStandardMaterial({ color: 0x8b9aa0, roughness: 0.42, metalness: 0.72 });
  const dunkel = new THREE.MeshStandardMaterial({ color: 0x1f292e, roughness: 0.9 });
  const griff = new THREE.MeshStandardMaterial({ color: 0xd3a64a, roughness: 0.68, metalness: 0.2 });
  const rot = new THREE.MeshStandardMaterial({ color: 0xa8402f, roughness: 0.72 });

  function add(geo, mat, x, y, z) {
    const m = new THREE.Mesh(geo, mat);
    m.position.set(x, y, z);
    m.castShadow = true;
    m.receiveShadow = true;
    wagen.add(m);
    return m;
  }

  // Rollen
  for (let sx = -1; sx <= 1; sx += 2) {
    for (let sz = -1; sz <= 1; sz += 2) {
      const w = add(new THREE.CylinderGeometry(0.06, 0.06, 0.045, 10), dunkel, sx * 0.4, 0.06, sz * 0.2);
      w.rotation.z = Math.PI / 2;
      add(new THREE.BoxGeometry(0.06, 0.05, 0.08), stahl, sx * 0.4, 0.12, sz * 0.2);
    }
  }

  // Korpus
  add(new THREE.BoxGeometry(0.94, 0.76, 0.5), lack, 0, 0.15 + 0.38, 0);
  add(new THREE.BoxGeometry(0.98, 0.04, 0.54), stahl, 0, 0.93, 0);
  // Rückwand
  add(new THREE.BoxGeometry(0.94, 0.3, 0.03), lack, 0, 1.1, -0.24);
  for (let s = -1; s <= 1; s += 2) {
    add(new THREE.BoxGeometry(0.04, 0.3, 0.04), lack, s * 0.45, 1.1, -0.24);
  }

  // Fünf Schubladen mit Griffleisten
  for (let i = 0; i < 5; i++) {
    const y = 0.21 + i * 0.145;
    const h = i === 0 ? 0.16 : 0.12;
    add(new THREE.BoxGeometry(0.86, h, 0.03), schublade, 0, y + 0.04, 0.255);
    add(new THREE.BoxGeometry(0.74, 0.025, 0.03), stahl, 0, y + 0.04 + h / 2 - 0.02, 0.275);
  }
  // Oberste Schublade leicht geöffnet
  add(new THREE.BoxGeometry(0.86, 0.1, 0.03), schublade, 0.02, 0.85, 0.34);
  add(new THREE.BoxGeometry(0.86, 0.1, 0.1), schublade, 0.02, 0.85, 0.3);
  add(new THREE.BoxGeometry(0.74, 0.025, 0.03), stahl, 0.02, 0.85, 0.36);

  // Werkzeug in der offenen Schublade
  for (let i = 0; i < 4; i++) {
    add(new THREE.BoxGeometry(0.16, 0.03, 0.05), i % 2 === 0 ? stahl : griff, -0.28 + i * 0.18, 0.91, 0.34);
  }

  // Schraubstock auf der Arbeitsplatte
  add(new THREE.BoxGeometry(0.2, 0.08, 0.18), stahl, -0.26, 0.99, 0.1);
  add(new THREE.BoxGeometry(0.08, 0.14, 0.2), stahl, -0.32, 1.08, 0.1);
  add(new THREE.BoxGeometry(0.08, 0.14, 0.2), stahl, -0.2, 1.08, 0.1);
  add(new THREE.CylinderGeometry(0.025, 0.025, 0.26, 8), stahl, -0.26, 1.08, 0.24).rotation.x = Math.PI / 2;
  add(new THREE.CylinderGeometry(0.018, 0.018, 0.34, 8), griff, -0.26, 1.08, 0.38).rotation.z = Math.PI / 2;

  // Schraubendreher + Zange + Kanister rechts
  add(new THREE.CylinderGeometry(0.022, 0.022, 0.22, 6), griff, 0.14, 0.98, 0.02).rotation.x = Math.PI / 2;
  add(new THREE.CylinderGeometry(0.012, 0.012, 0.24, 6), stahl, 0.14, 0.98, 0.22).rotation.x = Math.PI / 2;
  add(new THREE.CylinderGeometry(0.04, 0.04, 0.14, 8), rot, 0.34, 1.02, 0.05);
  add(new THREE.BoxGeometry(0.1, 0.05, 0.1), rot, 0.34, 1.11, 0.05);
  add(new THREE.TorusGeometry(0.05, 0.012, 5, 10, Math.PI), stahl, 0.34, 1.13, 0.05);

  // Schiebegriff hinten
  for (let s = -1; s <= 1; s += 2) {
    add(new THREE.CylinderGeometry(0.022, 0.022, 0.26, 8), stahl, s * 0.36, 1.12, -0.3);
  }
  add(new THREE.CylinderGeometry(0.028, 0.028, 0.86, 10), griff, 0, 1.25, -0.3).rotation.z = Math.PI / 2;

  return wagen;
}
