// tiefbecken-wall-relief.js
import * as THREE from 'three';

// Art-déco-Wandrelief für Level 9 „Tiefbecken“ (hohe Hallenwände): flaches
// Terrazzo-Medaillon mit Sonnenstrahlen und Wellenbogen, Messingrahmen.
// Außenmaß 4,4 × 2,6 × 0,22 m. Ursprung: Mitte der Rückwand (z = 0),
// Vorderseite +Z. Variante a: petrolfarbenes Feld, Variante b: roséfarbenes Feld.
export function createTiefbeckenWallRelief(variant = 'a') {
  const isB = variant === 'b';
  const relief = new THREE.Group();
  relief.name = `Tiefbecken-Wandrelief-${isB ? 'b' : 'a'}`;

  const std = (color, roughness, metalness = 0, flat = false) => {
    const m = new THREE.MeshStandardMaterial({ color, roughness, metalness, flatShading: flat });
    return m;
  };
  const field = std(isB ? 0xc98f8c : 0x17474c, 0.62);
  const field2 = std(isB ? 0x1f555b : 0xc98f8c, 0.62);
  const porcelain = std(0xf1ece2, 0.45);
  const brass = std(0xc9a468, 0.36, 0.55);
  const cream = std(0xf5eddd, 0.8);

  function add(mesh, x, y, z) {
    mesh.position.set(x, y, z);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    relief.add(mesh);
    return mesh;
  }

  // Rückplatte + Rahmen
  add(new THREE.Mesh(new THREE.BoxGeometry(4.2, 2.4, 0.06), porcelain), 0, 0, 0.03);
  add(new THREE.Mesh(new THREE.BoxGeometry(4.4, 0.14, 0.14), brass), 0, 1.23, 0.07);
  add(new THREE.Mesh(new THREE.BoxGeometry(4.4, 0.14, 0.14), brass), 0, -1.23, 0.07);
  add(new THREE.Mesh(new THREE.BoxGeometry(0.14, 2.6, 0.14), brass), -2.13, 0, 0.07);
  add(new THREE.Mesh(new THREE.BoxGeometry(0.14, 2.6, 0.14), brass), 2.13, 0, 0.07);

  // Innenfeld (abgerundete Stufen)
  add(new THREE.Mesh(new THREE.BoxGeometry(3.7, 1.9, 0.05), field), 0, 0, 0.08);
  add(new THREE.Mesh(new THREE.BoxGeometry(3.3, 1.5, 0.04), field2), 0, 0, 0.12);

  // Sonnenmedaillon in der Mitte
  const disc = add(new THREE.Mesh(new THREE.CylinderGeometry(0.46, 0.46, 0.06, 24), porcelain), 0, 0.02, 0.16);
  disc.rotation.x = Math.PI / 2;
  const discIn = add(new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.28, 0.07, 24), brass), 0, 0.02, 0.17);
  discIn.rotation.x = Math.PI / 2;
  const hub = add(new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.13, 0.08, 16), field), 0, 0.02, 0.18);
  hub.rotation.x = Math.PI / 2;
  // 16 Strahlen im Wechsel
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * Math.PI * 2;
    const len = i % 2 === 0 ? 0.42 : 0.28;
    const ray = new THREE.Mesh(new THREE.BoxGeometry(len, i % 2 === 0 ? 0.07 : 0.05, 0.045), i % 2 === 0 ? brass : cream);
    ray.position.set(Math.cos(a) * (0.52 + len / 2), 0.02 + Math.sin(a) * (0.52 + len / 2), 0.155);
    ray.rotation.z = a;
    ray.castShadow = true;
    relief.add(ray);
  }

  // Wellenbögen links und rechts
  for (let s = -1; s <= 1; s += 2) {
    for (let w = 0; w < 3; w++) {
      const arc = new THREE.Mesh(
        new THREE.TorusGeometry(0.5 - w * 0.16, 0.045, 6, 14, Math.PI),
        w % 2 === 0 ? porcelain : brass
      );
      arc.position.set(s * 1.25, -0.58, 0.155);
      arc.rotation.z = w % 2 === 0 ? 0 : 0;
      arc.castShadow = true;
      relief.add(arc);
    }
    // Stufenzierlinien
    for (let k = 0; k < 3; k++) {
      add(new THREE.Mesh(new THREE.BoxGeometry(0.9 - k * 0.2, 0.05, 0.03), k % 2 === 0 ? cream : brass), s * 1.25, 0.58 + k * 0.09, 0.155);
    }
  }

  // Eckrosetten
  for (let sx = -1; sx <= 1; sx += 2) {
    for (let sy = -1; sy <= 1; sy += 2) {
      const rosette = add(new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.05, 8), brass), sx * 1.78, sy * 0.8, 0.13);
      rosette.rotation.x = Math.PI / 2;
    }
  }

  return relief;
}
