import * as THREE from 'three';

// Pegellatte (Wasserstandsanzeiger) für Level 18 „Pegelwerk“, Wandmontage.
// 16 Wechselblöcke bernstein/schwarz (b: korallenfarben/schwarz), Messingzeiger „Normalpegel“.
// Außenmaß 0,34 × 3,1 × 0,14 m. Ursprung: Rückwand Mitte (z = 0), Vorderseite +Z, unten mittig.
export function createPeilLatte(variant = 'a') {
  const isB = variant === 'b';
  const latte = new THREE.Group();
  latte.name = `PeilLatte_${variant}`;

  const traeger = new THREE.MeshStandardMaterial({ color: 0x2b363c, roughness: 0.72, metalness: 0.45 });
  const stahl = new THREE.MeshStandardMaterial({ color: 0x8b9aa0, roughness: 0.45, metalness: 0.7 });
  const hell = new THREE.MeshStandardMaterial({ color: isB ? 0xd9694f : 0xd3a64a, roughness: 0.66 });
  const dunkel = new THREE.MeshStandardMaterial({ color: 0x1d2529, roughness: 0.8 });
  const weiss = new THREE.MeshStandardMaterial({ color: 0xe8dcc0, roughness: 0.82 });
  const rot = new THREE.MeshStandardMaterial({ color: 0xb03a2a, roughness: 0.7 });

  function add(geo, mat, x, y, z) {
    const m = new THREE.Mesh(geo, mat);
    m.position.set(x, y, z);
    m.castShadow = true;
    m.receiveShadow = true;
    latte.add(m);
    return m;
  }

  // Rückträger + Wandhalter
  add(new THREE.BoxGeometry(0.3, 3.06, 0.04), traeger, 0, 1.55, 0.02);
  for (const y of [0.35, 1.55, 2.8]) {
    add(new THREE.BoxGeometry(0.06, 0.06, 0.1), stahl, 0, y, 0.0);
  }
  // Seitliche Führungsschienen
  add(new THREE.BoxGeometry(0.035, 3.0, 0.06), stahl, -0.165, 1.55, 0.06);
  add(new THREE.BoxGeometry(0.035, 3.0, 0.06), stahl, 0.165, 1.55, 0.06);
  // Kopf- und Fußkappe
  add(new THREE.BoxGeometry(0.36, 0.06, 0.1), traeger, 0, 3.08, 0.06);
  add(new THREE.BoxGeometry(0.36, 0.08, 0.1), traeger, 0, 0.05, 0.06);

  // 16 Wechselblöcke (0,18 m hoch, ab y = 0,1)
  for (let i = 0; i < 16; i++) {
    const y = 0.1 + 0.09 + i * 0.18;
    const mat = i % 2 === 0 ? hell : dunkel;
    add(new THREE.BoxGeometry(0.28, 0.18, 0.03), mat, 0, y, 0.055);
    // Ziffernandeutung: kleine helle/dunkle Striche auf jedem zweiten Block
    if (i % 2 === 0) {
      add(new THREE.BoxGeometry(0.14, 0.03, 0.035), dunkel, 0, y + 0.03, 0.062);
      add(new THREE.BoxGeometry(0.03, 0.1, 0.035), dunkel, -0.04, y, 0.062);
      add(new THREE.BoxGeometry(0.03, 0.1, 0.035), dunkel, 0.04, y, 0.062);
    } else {
      add(new THREE.BoxGeometry(0.12, 0.03, 0.035), weiss, 0, y, 0.062);
    }
  }

  // Marken: Normalpegel (rot) und Hochwasser (weiß)
  const markY = 1.9;
  const zeiger = add(new THREE.ConeGeometry(0.075, 0.16, 3), rot, 0.26, markY, 0.1);
  zeiger.rotation.z = -Math.PI / 2;
  add(new THREE.BoxGeometry(0.1, 0.035, 0.035), rot, 0.345, markY, 0.07);
  const zeiger2 = add(new THREE.ConeGeometry(0.065, 0.14, 3), weiss, 0.26, 2.62, 0.1);
  zeiger2.rotation.z = -Math.PI / 2;
  add(new THREE.BoxGeometry(0.1, 0.035, 0.035), weiss, 0.345, 2.62, 0.07);

  // Kleine Schautafel mit Messmarke unten
  add(new THREE.BoxGeometry(0.26, 0.14, 0.025), weiss, 0, 0.2, 0.075);
  add(new THREE.BoxGeometry(0.18, 0.04, 0.03), rot, 0, 0.2, 0.08);
  // Kabelführung (Messsonde) an der Seite
  add(new THREE.CylinderGeometry(0.018, 0.018, 2.6, 6), stahl, 0.2, 1.5, 0.045);
  add(new THREE.BoxGeometry(0.08, 0.16, 0.07), traeger, 0.2, 2.86, 0.05);

  return latte;
}
