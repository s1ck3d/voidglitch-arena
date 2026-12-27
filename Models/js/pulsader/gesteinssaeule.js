// pulsader-rock-spire.js
// Set-Dressing/Rahmenebene: Bruchsporn – gestapelte, leicht verdrehte
// Schieferplatten, zwischen denen eine Limettenader glimmt (3,9 m).
// Variante a: einzelner Sporn; Variante b: Hauptsporn mit schräg
// angelehntem Nebenbruch.
import * as THREE from 'three';

export function createRockSpire(variant = 'a') {
  const kind = variant === 'b' ? 'b' : 'a';
  const g = new THREE.Group();
  g.name = `Pulsader_Gesteinssaeule_${kind}`;

  const graphite = new THREE.MeshStandardMaterial({ color: 0x34353e, roughness: 0.8, metalness: 0.14, flatShading: true });
  graphite.name = 'Bruchsporn_Graphit';
  const slate = new THREE.MeshStandardMaterial({ color: 0x24252c, roughness: 0.86, metalness: 0.12, flatShading: true });
  slate.name = 'Bruchsporn_Schiefer';
  const dark = new THREE.MeshStandardMaterial({ color: 0x15161c, roughness: 0.9, metalness: 0.1, flatShading: true });
  dark.name = 'Bruchsporn_Dunkel';
  const seam = new THREE.MeshStandardMaterial({
    color: 0x9bd233, emissive: 0xb6ff2c, emissiveIntensity: 0.85, roughness: 0.4, metalness: 0.05,
  });
  seam.name = 'Bruchsporn_Limettader';

  function add(name, geo, mat, x, y, z, parent) {
    const mesh = new THREE.Mesh(geo, mat);
    mesh.name = name;
    mesh.position.set(x, y, z);
    mesh.castShadow = mat !== seam;
    mesh.receiveShadow = mat !== seam;
    (parent || g).add(mesh);
    return mesh;
  }

  // Sporn aus sechs Platten: [yMitte, Höhe, Breite(x), Tiefe(z), Drehung, VersatzX, VersatzZ, Material]
  const stack = [
    [0.45, 0.90, 1.28, 1.12, 0.10, 0.02, 0.00, graphite],
    [1.18, 0.56, 1.08, 0.96, 0.38, -0.05, 0.04, slate],
    [1.76, 0.60, 0.94, 0.84, -0.22, 0.05, -0.03, graphite],
    [2.36, 0.60, 0.78, 0.70, 0.46, -0.04, 0.03, slate],
    [2.92, 0.54, 0.62, 0.58, -0.3, 0.06, -0.02, graphite],
    [3.42, 0.48, 0.46, 0.44, 0.3, -0.02, 0.02, slate],
  ];
  for (let i = 0; i < stack.length; i++) {
    const [y, h, w, d, ry, ox, oz, mat] = stack[i];
    const slab = add('Platte_' + i, new THREE.BoxGeometry(w, h, d), mat, ox, y, oz);
    slab.rotation.y = ry;
    // Ader in der Fuge zur nächsten Platte.
    if (i === 1 || i === 3) {
      const next = stack[i + 1];
      const gapY = (y + h / 2 + (next[0] - next[1] / 2)) / 2;
      const glow = add('Ader_' + i, new THREE.BoxGeometry(next[2] * 0.72, 0.06, next[3] * 0.72), seam, next[5] || 0, gapY, next[6] || 0);
      glow.rotation.y = next[4] * 0.5;
    }
  }
  add('Spornspitze', new THREE.ConeGeometry(0.26, 0.62, 5), dark, 0.02, 3.95, 0).rotation.y = 0.5;
  // Fußschutt.
  const footA = add('Fussbrocken_A', new THREE.DodecahedronGeometry(0.30, 0), slate, 0.62, 0.16, 0.34);
  footA.scale.set(1.2, 0.6, 1.0);
  footA.rotation.y = 0.4;
  const footB = add('Fussbrocken_B', new THREE.DodecahedronGeometry(0.24, 0), dark, -0.56, 0.12, -0.32);
  footB.scale.set(1.0, 0.6, 1.2);
  footB.rotation.y = 1.1;

  if (kind === 'b') {
    // Schräg angelehnter Nebenbruch.
    const side = new THREE.Group();
    side.name = 'Nebenbruch';
    side.position.set(0.62, 0.0, -0.12);
    side.rotation.z = -0.17;
    side.rotation.y = 0.25;
    g.add(side);
    const cool = [graphite, slate, dark, graphite];
    const dims = [[0.86, 0.86, 0.70, 0.10], [0.62, 0.50, 0.58, 0.36], [0.50, 0.46, 0.46, -0.3]];
    let y = 0.0;
    for (let i = 0; i < dims.length; i++) {
      const [h, w, d, ry] = dims[i];
      const s = add('Nebenplatte_' + i, new THREE.BoxGeometry(w, h, d), cool[i % cool.length], 0, y + h / 2, 0, side);
      s.rotation.y = ry;
      y += h - 0.02;
    }
    add('Nebenspitze', new THREE.ConeGeometry(0.18, 0.5, 5), slate, 0, y + 0.22, 0, side);
    add('Nebenader', new THREE.BoxGeometry(0.36, 0.05, 0.36), seam, 0, 0.88, 0, side);
  }

  g.userData.pulse = [{ mat: seam, base: 0.85, amp: 0.25, speed: 1.2, phase: kind === 'a' ? 0.4 : 1.8 }];
  return g;
}
