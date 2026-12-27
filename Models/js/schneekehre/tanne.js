import * as THREE from 'three';

// Deko: verschneite Dorftanne (drei gestaffelte Kronen-Etagen), 5–7 m hoch.
// Kollision: nur der Stamm (Builder setzt ein kleines Solid am Fuß).
// Variante a = 6,4 m schlank, b = 5,2 m breiter.
export function createSchneekehreTanne(variant = 'a') {
  const m = new THREE.Group();
  m.name = 'Schneekehre-Tanne';

  const tall = variant !== 'b';
  const H = tall ? 6.4 : 5.2;
  const R = tall ? 1.5 : 1.8;

  const bark = new THREE.MeshStandardMaterial({ color: 0x4a3826, roughness: 0.95 });
  bark.name = 'Tanne_Rinde';
  const needles = new THREE.MeshStandardMaterial({ color: 0x2f4a3a, roughness: 0.9 });
  needles.name = 'Tanne_Nadeln';
  const snow = new THREE.MeshStandardMaterial({ color: 0xeef3f8, roughness: 0.6 });
  snow.name = 'Tanne_Schnee';

  function mesh(name, geometry, surface, parent, x, y, z) {
    const part = new THREE.Mesh(geometry, surface);
    part.name = name;
    part.position.set(x, y, z);
    part.castShadow = true;
    part.receiveShadow = true;
    (parent || m).add(part);
    return part;
  }

  // Stamm.
  mesh('Stamm', new THREE.CylinderGeometry(0.14, 0.22, H * 0.45, 8), bark, null, 0, H * 0.225, 0);

  // Drei Kronen-Etagen als Kegelstümpfe, dazuliegende Schneekappen.
  const tiers = [
    { y: H * 0.34, r: R, h: H * 0.42 },
    { y: H * 0.58, r: R * 0.72, h: H * 0.34 },
    { y: H * 0.80, r: R * 0.44, h: H * 0.28 },
  ];
  for (let i = 0; i < tiers.length; i++) {
    const t = tiers[i];
    mesh('Krone', new THREE.ConeGeometry(t.r, t.h, 9), needles, null, 0, t.y + t.h / 2, 0);
    mesh('Schneehaube', new THREE.ConeGeometry(t.r * 0.55, t.h * 0.3, 9), snow, null, 0, t.y + t.h - t.h * 0.1, 0);
  }
  // Spitze.
  mesh('Gipfel', new THREE.ConeGeometry(R * 0.2, H * 0.16, 8), needles, null, 0, H * 0.94 + H * 0.08, 0);
  // Schneering unterm Stammfuß.
  mesh('Schneefuss', new THREE.CylinderGeometry(0.55, 0.7, 0.12, 10), snow, null, 0, 0.06, 0);

  return m;
}
