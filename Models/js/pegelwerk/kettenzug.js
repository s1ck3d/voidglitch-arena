import * as THREE from 'three';

// Kettenzug mit angehängter Last für Level 18 „Pegelwerk“, hängt am Querkran.
// Ursprung = Aufhängepunkt oben (Laufkatze); alles hängt nach unten. Gesamthöhe ≈ 3,3 m.
// group.userData.update(elapsed) lässt die Last sanft pendeln (Pivot um den Ursprung).
// Variante a: gelbe Laufkatze, Variante b: korallenfarbene Laufkatze.
export function createKettenzug(variant = 'a') {
  const isB = variant === 'b';
  const zug = new THREE.Group();
  zug.name = `Kettenzug_${variant}`;

  const gelb = new THREE.MeshStandardMaterial({ color: isB ? 0xc25a44 : 0xd3a64a, roughness: 0.62, metalness: 0.3 });
  const stahl = new THREE.MeshStandardMaterial({ color: 0x8b9aa0, roughness: 0.45, metalness: 0.72 });
  const dunkel = new THREE.MeshStandardMaterial({ color: 0x232d32, roughness: 0.82, metalness: 0.4 });
  const kette = new THREE.MeshStandardMaterial({ color: 0x3c4b52, roughness: 0.6, metalness: 0.62 });
  const last = new THREE.MeshStandardMaterial({ color: 0x4d5f66, roughness: 0.76, metalness: 0.3 });
  const band = new THREE.MeshStandardMaterial({ color: isB ? 0x1f6a70 : 0x1f6a70, roughness: 0.66 });

  function add(geo, mat, x, y, z, parent) {
    const m = new THREE.Mesh(geo, mat);
    m.position.set(x, y, z);
    m.castShadow = true;
    m.receiveShadow = true;
    (parent || zug).add(m);
    return m;
  }

  // Laufkatze (Klemmfahrwerk)
  add(new THREE.BoxGeometry(0.34, 0.2, 0.5), gelb, 0, -0.06, 0);
  for (const z of [-0.16, 0.16]) {
    for (const x of [-0.2, 0.2]) {
      const rolle = add(new THREE.CylinderGeometry(0.09, 0.09, 0.07, 10), stahl, x, 0.06, z);
      rolle.rotation.z = Math.PI / 2;
    }
  }
  add(new THREE.CylinderGeometry(0.035, 0.035, 0.22, 8), stahl, 0, 0.02, 0).rotation.z = Math.PI / 2;

  // Kettenzug-Gehäuse + Handkette
  add(new THREE.BoxGeometry(0.3, 0.38, 0.26), gelb, 0, -0.42, 0);
  add(new THREE.CylinderGeometry(0.13, 0.13, 0.3, 12), gelb, 0, -0.45, 0).rotation.z = Math.PI / 2;
  add(new THREE.BoxGeometry(0.32, 0.05, 0.28), dunkel, 0, -0.63, 0);
  // Handkette als Schleife seitlich
  const hand = add(new THREE.TorusGeometry(0.2, 0.022, 5, 16), kette, 0.22, -0.85, 0.0);
  hand.rotation.y = Math.PI / 2;
  hand.scale.set(1, 1.5, 1);

  // Lastkette: 8 Glieder + Haken
  for (let i = 0; i < 8; i++) {
    const glied = add(new THREE.TorusGeometry(0.05, 0.016, 5, 8), kette, 0, -0.74 - i * 0.095, 0);
    glied.rotation.y = i % 2 === 0 ? 0 : Math.PI / 2;
    glied.scale.set(0.8, 1.15, 0.8);
  }
  // Haken + Öse
  add(new THREE.TorusGeometry(0.07, 0.025, 6, 12, Math.PI * 1.5), stahl, 0, -1.58, 0).rotation.y = Math.PI / 2;
  add(new THREE.CylinderGeometry(0.045, 0.045, 0.14, 8), stahl, 0, -1.52, 0);

  // Anschlagmittel: zwei Schlaufen + Last (Kiste) bei y ≈ -2,3
  for (const x of [-0.22, 0.22]) {
    const schlaufe = add(new THREE.CylinderGeometry(0.02, 0.02, 0.62, 6), band, x, -1.92, 0);
    schlaufe.rotation.z = x < 0 ? -0.62 : 0.62;
  }
  add(new THREE.TorusGeometry(0.08, 0.02, 5, 10), band, 0, -1.66, 0).rotation.y = Math.PI / 2;
  add(new THREE.BoxGeometry(0.86, 0.58, 0.64), last, 0, -2.5, 0);
  add(new THREE.BoxGeometry(0.9, 0.06, 0.68), dunkel, 0, -2.22, 0);
  add(new THREE.BoxGeometry(0.9, 0.06, 0.68), dunkel, 0, -2.78, 0);
  add(new THREE.BoxGeometry(0.18, 0.14, 0.03), gelb, 0, -2.5, 0.33);
  add(new THREE.BoxGeometry(0.12, 0.04, 0.035), dunkel, 0, -2.49, 0.335);

  zug.userData.baseY = 0;
  zug.userData.update = function (elapsed) {
    const t = typeof elapsed === 'number' ? elapsed : 0;
    zug.rotation.z = Math.sin(t * 0.62 + (isB ? 1.7 : 0)) * 0.028;
    zug.rotation.x = Math.cos(t * 0.47 + (isB ? 0.6 : 2.1)) * 0.018;
  };

  return zug;
}
