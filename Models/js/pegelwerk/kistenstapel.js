import * as THREE from 'three';

// Palettenstapel mit Kisten und Fässern für Level 18 „Pegelwerk“.
// Außenmaß ≈ 1,9 × 1,8 × 1,6 m, Ursprung unten mittig.
// Variante a: Holzpaletten mit petrolfarbenem Fass, Variante b: mit bernsteinfarbenem Fass.
export function createKistenStapel(variant = 'a') {
  const isB = variant === 'b';
  const stapel = new THREE.Group();
  stapel.name = `Kistenstapel_${variant}`;

  const holz = new THREE.MeshStandardMaterial({ color: 0x8a6a4c, roughness: 0.88 });
  const holzHell = new THREE.MeshStandardMaterial({ color: 0xa4835f, roughness: 0.86 });
  const holzDunkel = new THREE.MeshStandardMaterial({ color: 0x5f4733, roughness: 0.9 });
  const kiste = new THREE.MeshStandardMaterial({ color: 0x4d5f66, roughness: 0.78, metalness: 0.25 });
  const kiste2 = new THREE.MeshStandardMaterial({ color: 0x3d4a50, roughness: 0.8, metalness: 0.3 });
  const fass = new THREE.MeshStandardMaterial({ color: isB ? 0xb08a35 : 0x1d545a, roughness: 0.6, metalness: 0.4 });
  const stahl = new THREE.MeshStandardMaterial({ color: 0x8b9aa0, roughness: 0.45, metalness: 0.7 });
  const mark = new THREE.MeshStandardMaterial({ color: 0xd3a64a, roughness: 0.8 });

  function add(geo, mat, x, y, z, ry = 0) {
    const m = new THREE.Mesh(geo, mat);
    m.position.set(x, y, z);
    m.rotation.y = ry;
    m.castShadow = true;
    m.receiveShadow = true;
    stapel.add(m);
    return m;
  }

  // Palette (unten links): 3 Kufen, 5 Bretter
  function palette(px, pz, y, ry) {
    for (let i = 0; i < 3; i++) {
      add(new THREE.BoxGeometry(1.0, 0.09, 0.12), holzDunkel, px, y + 0.045, pz + (i - 1) * 0.42, ry);
    }
    for (let i = 0; i < 5; i++) {
      add(new THREE.BoxGeometry(1.0, 0.03, 0.16), holzHell, px, y + 0.105, pz + (i - 2) * 0.2, ry);
    }
  }
  palette(-0.42, 0.1, 0, 0);
  palette(0.52, -0.36, 0, 0.06);

  // Kiste 1 (unten links) mit Verstärkungsleisten
  add(new THREE.BoxGeometry(0.9, 0.62, 0.72), kiste, -0.42, 0.12 + 0.31, 0.1, 0.02);
  for (let s = -1; s <= 1; s += 2) {
    add(new THREE.BoxGeometry(0.06, 0.64, 0.76), holz, -0.42 + s * 0.33, 0.43, 0.1, 0.02);
  }
  add(new THREE.BoxGeometry(0.94, 0.06, 0.76), holz, -0.42, 0.71, 0.1, 0.02);
  add(new THREE.BoxGeometry(0.24, 0.18, 0.03), mark, -0.42, 0.42, 0.47, 0.02);
  add(new THREE.BoxGeometry(0.16, 0.045, 0.035), kiste2, -0.44, 0.43, 0.475, 0.02);

  // Kiste 2 (darauf, gedreht)
  add(new THREE.BoxGeometry(0.7, 0.5, 0.56), kiste2, -0.36, 0.74 + 0.25, 0.06, -0.12);
  add(new THREE.BoxGeometry(0.74, 0.05, 0.6), holzHell, -0.36, 1.24, 0.06, -0.12);
  add(new THREE.BoxGeometry(0.06, 0.52, 0.6), holzHell, -0.64, 0.99, 0.06, -0.12);
  add(new THREE.BoxGeometry(0.06, 0.52, 0.6), holzHell, -0.08, 0.99, 0.06, -0.12);

  // Kiste 3 (rechts vorn, kleiner)
  add(new THREE.BoxGeometry(0.72, 0.48, 0.62), kiste, 0.56, 0.12 + 0.24, -0.32, -0.1);
  add(new THREE.BoxGeometry(0.76, 0.05, 0.66), holz, 0.56, 0.6, -0.32, -0.1);
  add(new THREE.BoxGeometry(0.22, 0.02, 0.16), stahl, 0.56, 0.635, -0.32, -0.1);

  // Kiste 4 (rechts hinten, hochkant)
  add(new THREE.BoxGeometry(0.5, 0.72, 0.5), kiste2, 0.42, 0.12 + 0.36, 0.44, 0.24);
  add(new THREE.BoxGeometry(0.54, 0.05, 0.54), holzHell, 0.42, 0.86, 0.44, 0.24);

  // Fass (stehend vorn links)
  const fx = -0.98, fz = -0.42;
  add(new THREE.CylinderGeometry(0.26, 0.26, 0.78, 14), fass, fx, 0.39, fz);
  add(new THREE.SphereGeometry(0.26, 14, 6, 0, Math.PI * 2, 0, Math.PI / 2), fass, fx, 0.78, fz);
  for (const y of [0.16, 0.39, 0.62]) {
    add(new THREE.TorusGeometry(0.265, 0.02, 5, 16), stahl, fx, y, fz).rotation.x = Math.PI / 2;
  }
  add(new THREE.CylinderGeometry(0.04, 0.04, 0.05, 6), stahl, fx + 0.1, 0.98, fz + 0.05);

  // Fass liegend rechts hinten
  const liegend = add(new THREE.CylinderGeometry(0.25, 0.25, 0.72, 14), fass, 0.98, 0.25, 0.2);
  liegend.rotation.z = Math.PI / 2;
  liegend.rotation.y = 0.5;
  for (const o of [-0.22, 0.22]) {
    const ring = add(new THREE.TorusGeometry(0.255, 0.018, 5, 16), stahl, 0.98 + Math.cos(0.5) * o, 0.25, 0.2 - Math.sin(0.5) * o);
    ring.rotation.y = Math.PI / 2 + 0.5;
  }

  // Bretterstapel auf der Palette
  for (let i = 0; i < 3; i++) {
    add(new THREE.BoxGeometry(1.0, 0.045, 0.14), i % 2 === 0 ? holz : holzHell, 0.55, 0.14 + i * 0.05, -0.78 + (i - 1) * 0.02, 0.04 * i);
  }

  return stapel;
}
