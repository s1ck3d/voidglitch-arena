// lichtspiel-scenery-wall.js
import * as THREE from 'three';

/**
 * Solides Kulissensegment: 8 × 3,8 × 0,5 m.
 * Der Ursprung liegt mittig an der Unterkante. Die Bühnenseite zeigt nach +Z.
 * Beide Varianten haben dieselbe geschlossene Wand und dieselben Außenmaße.
 */
export function createLichtspielSceneryWall(variant = 'a') {
  const salon = variant === 'b';
  const wall = new THREE.Group();
  wall.name = 'Lichtspiel-Kulissensegment';

  const paint = (color) => new THREE.MeshStandardMaterial({
    color,
    roughness: 0.9,
  });

  function slab(name, material, x, y, width, height, zMin, zMax) {
    const mesh = new THREE.Mesh(
      new THREE.BoxGeometry(width, height, zMax - zMin),
      material,
    );
    mesh.name = name;
    mesh.position.set(x, y, (zMin + zMax) / 2);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    wall.add(mesh);
    return mesh;
  }

  // Rückwände lesbar, aber weiter gedämpft: hellere, ungestrichene Bretter
  // (wood), dunklere Rahmung (frame) und Mittelstreben (brace) als klare
  // Wertstufen; alle Matten teilen sich roughness 0.9 → ein Back-Bündel.
  const wood = paint(0xb5946e);
  const frame = paint(0x6f5540);
  const brace = paint(0x8c6f50);
  const seam = paint(0x94774f);   // Brettfugen (leicht dunkler als das Brett)
  const conduit = paint(0x4b423b); // Kabelkanal an der Rückseite
  const lampHousing = paint(0x2f2b29);
  const screw = paint(0x3b342e);
  const side = paint(0x453b33);
  const front = paint(salon ? 0x633941 : 0xa18b72);
  // Rückwandleuchte: kleines, gedämpft warmes Grundmaterial wie die Fenster
  // der Fernsilhouetten (kein eigenes Licht, kein zusätzlicher Draw-Call).
  const lampGlow = new THREE.MeshBasicMaterial({ color: 0xd9a468, fog: true });

  // Durchgehender Wandkörper: Fenster und Füllungen sind nur Dekor.
  slab('Wandkörper', [side, side, side, side, front, wood],
    0, 1.9, 8, 3.8, -0.15, 0.20);

  // Ungestrichene Rückseite zur Gasse, in beiden Varianten gleich.
  for (const y of [0.09, 3.71]) {
    slab('Querholz', frame, 0, y, 8, 0.18, -0.25, -0.15);
  }
  for (const x of [-3.91, 0, 3.91]) {
    slab('Ständer', frame, x, 1.9, 0.18, 3.44, -0.25, -0.15);
    for (const y of [0.34, 1.9, 3.46]) {
      slab('Schraubenkopf', screw, x, y, 0.045, 0.045, -0.25, -0.246);
    }
  }

  for (const direction of [-1, 1]) {
    const dx = direction * 3.48;
    const dy = 3.02;
    const strut = slab('Diagonalstrebe', brace, direction * 1.955, 1.9,
      Math.hypot(dx, dy), 0.14, -0.232, -0.15);
    strut.rotation.z = Math.atan2(dy, dx);
  }

  // Rückseite zur Gasse: Fachwerk-Struktur und Brettteilung. Alle Teile liegen
  // hinter/zwischen Ständern und Streben (z ≤ −0,15) und überlappen keine
  // Flächen (kein Z-Fighting): Mittelriegel bei −0,20, Fugen dicht am Brett.
  slab('Mittelriegel', frame, 0, 1.9, 7.64, 0.11, -0.20, -0.15);
  for (const x of [-1.95, 1.95]) {
    slab('Bundständer', frame, x, 1.9, 0.12, 3.44, -0.19, -0.15);
  }
  for (const y of [0.95, 2.85]) {
    slab('Brettfuge', seam, 0, y, 7.64, 0.026, -0.162, -0.15);
  }
  // Kabelkanal waagerecht über die Rückwand, Abzweig zur Leuchte am Mittelständer.
  slab('Kabelkanal', conduit, 0, 3.30, 7.64, 0.036, -0.178, -0.15);
  slab('Kabelkanal_Abzweig', conduit, 0.13, 3.14, 0.032, 0.32, -0.176, -0.15);
  // Rückwandleuchte (Röhrenlampe mit Schutzstab) am Mittelständer.
  slab('Rueckwandleuchte_Gehaeuse', lampHousing, 0, 2.98, 0.34, 0.15, -0.34, -0.25);
  slab('Rueckwandleuchte_Licht', lampGlow, 0, 2.98, 0.25, 0.085, -0.352, -0.34);
  slab('Rueckwandleuchte_Stab', lampHousing, 0, 2.98, 0.25, 0.02, -0.366, -0.352);

  if (salon) {
    const molding = paint(0xb78f6d);
    const inset = paint(0x402830);
    const panel = paint(0x79505a);

    slab('Sockelleiste', inset, 0, 0.12, 8, 0.24, 0.20, 0.25);
    slab('Brüstungsleiste', molding, 0, 1.12, 8, 0.10, 0.20, 0.25);
    slab('Kopfleiste', inset, 0, 3.70, 8, 0.20, 0.20, 0.25);

    for (const x of [-2.85, -0.95, 0.95, 2.85]) {
      for (const [y, height] of [[0.67, 0.60], [2.38, 2.08]]) {
        slab('Rahmen der Vertäfelung', molding,
          x, y, 1.58, height, 0.20, 0.223);
        slab('Schattenfuge', inset,
          x, y, 1.46, height - 0.12, 0.223, 0.227);
        slab('Kassettenfüllung', panel,
          x, y, 1.36, height - 0.22, 0.227, 0.24);
      }
    }
  } else {
    const base = paint(0x5e5146);
    const stone = paint(0xc9b69a);
    const window = paint(0x383b3d);
    const sash = paint(0x695d51);
    const joint = paint(0x83705f);

    slab('Steinsockel', base, 0, 0.38, 8, 0.76, 0.20, 0.23);
    slab('Sockelgesims', stone, 0, 0.80, 8, 0.08, 0.20, 0.25);
    slab('Dachgesims', stone, 0, 3.71, 8, 0.18, 0.20, 0.25);

    for (const x of [-2.55, 0, 2.55]) {
      slab('Fensterlaibung', stone, x, 2.25, 1.68, 1.98, 0.20, 0.222);
      slab('Dunkle Fensterscheibe', window, x, 2.25, 1.42, 1.70, 0.222, 0.228);
      slab('Fensterpfosten', sash, x, 2.25, 0.06, 1.70, 0.228, 0.245);
      for (const offset of [-0.37, 0.37]) {
        slab('Fenstersprosse', sash, x + offset, 2.44, 0.68, 0.06, 0.228, 0.245);
      }
      slab('Fensterbank', stone, x, 1.20, 1.88, 0.10, 0.20, 0.25);
    }

    for (const x of [-3.76, -1.27, 1.27, 3.76]) {
      for (const y of [1.50, 1.95, 2.40, 2.85, 3.30]) {
        slab('Putzfuge', joint, x, y, 0.42, 0.022, 0.20, 0.205);
      }
    }
  }

  return wall;
}
