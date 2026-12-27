// wolkenarchiv-wolkenbecken.js
// Set-Dressing/Fokus: Wolkenschale – flaches Porzellanbecken auf Irispodest
// mit Messingrand und stillem Fliederwasserspiegel (1,8 m hoch, Ø 2,2 m).
// Variante a: rundes Becken mit dreistufiger Wolkenfontäne aus Porzellan;
// Variante b: achteckiges Becken mit hoher Brunnensäule und vier Speiern.
import * as THREE from 'three';

function rng(seed) {
  let s = seed >>> 0;
  return () => {
    s = (Math.imul(s, 1664525) + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

function makeWaterTexture(kind) {
  const N = 128;
  const data = new Uint8Array(N * N * 4);
  const rand = rng(kind === 'a' ? 77 : 131);
  for (let y = 0; y < N; y++) {
    for (let x = 0; x < N; x++) {
      const u = x / N - 0.5, v = y / N - 0.5;
      const r = Math.hypot(u, v) * 2;
      const ring = 0.5 + 0.5 * Math.sin(r * 42 - 1.2) * Math.exp(-r * 1.6);
      const n = (rand() - 0.5) * 0.08;
      const t = Math.max(0, Math.min(1, 0.62 + 0.26 * ring + n));
      const i = (y * N + x) * 4;
      data[i] = Math.round(150 + 70 * t);
      data[i + 1] = Math.round(132 + 74 * t);
      data[i + 2] = Math.round(214 + 34 * t);
      data[i + 3] = 255;
    }
  }
  const tex = new THREE.DataTexture(data, N, N, THREE.RGBAFormat);
  tex.name = 'Wolkenbecken_Wasser_' + kind;
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.magFilter = THREE.LinearFilter;
  tex.minFilter = THREE.LinearMipmapLinearFilter;
  tex.generateMipmaps = true;
  tex.needsUpdate = true;
  return tex;
}

export function createCloudBasin(variant = 'a') {
  const kind = variant === 'b' ? 'b' : 'a';
  const g = new THREE.Group();
  g.name = `Wolkenarchiv_Wolkenbecken_${kind}`;

  const iris = new THREE.MeshStandardMaterial({ color: 0x3a2863, roughness: 0.55, metalness: 0.22 });
  iris.name = 'Wolkenbecken_Iris';
  const porcelain = new THREE.MeshStandardMaterial({ color: 0xf4f0f8, roughness: 0.32 });
  porcelain.name = 'Wolkenbecken_Porzellan';
  const lilac = new THREE.MeshStandardMaterial({ color: 0xc5b1dc, roughness: 0.42 });
  lilac.name = 'Wolkenbecken_Flieder';
  const brass = new THREE.MeshStandardMaterial({ color: 0xdfb264, roughness: 0.33, metalness: 0.66 });
  brass.name = 'Wolkenbecken_Messing';
  const waterMat = new THREE.MeshStandardMaterial({
    map: makeWaterTexture(kind), color: 0xd8ccff,
    roughness: 0.12, metalness: 0.25, emissive: 0x5b48ad, emissiveIntensity: 0.35,
  });
  waterMat.name = 'Wolkenbecken_Wasser';

  function add(name, geo, mat, x, y, z, parent) {
    const mesh = new THREE.Mesh(geo, mat);
    mesh.name = name;
    mesh.position.set(x, y, z);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    (parent || g).add(mesh);
    return mesh;
  }

  const sides = kind === 'a' ? 8 : 8;
  // Irispodest, Fliederband, Porzellanabsatz.
  add('Podest', new THREE.CylinderGeometry(0.98, 1.06, 0.30, sides), iris, 0, 0.15, 0);
  add('Podestband', new THREE.CylinderGeometry(1.01, 1.01, 0.055, sides), lilac, 0, 0.32, 0);
  add('Podestfuss', new THREE.CylinderGeometry(1.08, 1.12, 0.05, sides), brass, 0, 0.025, 0);

  // Beckenschale als Rotationskörper (außen Porzellan, innen bis zum Wasser).
  const seg = kind === 'a' ? 28 : 8;
  const profile = [
    [0.00, 0.34], [0.56, 0.34], [0.90, 0.55], [1.07, 0.80], [1.12, 0.97],
    [1.12, 1.07], [1.05, 1.10], [0.98, 1.02], [0.86, 0.80], [0.60, 0.63], [0.00, 0.62],
  ].map(([r, y]) => new THREE.Vector2(r, y));
  add('Beckenschale', new THREE.LatheGeometry(profile, seg), porcelain, 0, 0, 0);
  // Messingrand.
  add('Beckenrand', new THREE.TorusGeometry(1.055, 0.055, 8, seg), brass, 0, 1.085, 0).rotation.x = Math.PI / 2;
  // Wasserspiegel.
  const water = add('Wasserspiegel', new THREE.CircleGeometry(0.955, seg), waterMat, 0, 1.012, 0);
  water.rotation.x = -Math.PI / 2;
  water.castShadow = false;

  if (kind === 'a') {
    // Dreistufige Wolkenfontäne: drei übereinander schwebende Porzellanschalen.
    add('Fontaenenfuss', new THREE.CylinderGeometry(0.16, 0.24, 0.22, 12), iris, 0, 1.10, 0);
    add('Fontaenenstiel', new THREE.CylinderGeometry(0.065, 0.095, 0.78, 12), porcelain, 0, 1.55, 0);
    const tiers = [[1.42, 0.36, porcelain], [1.66, 0.28, lilac], [1.88, 0.20, porcelain]];
    for (let i = 0; i < tiers.length; i++) {
      const [y, r, mat] = tiers[i];
      const disc = add('Wolkenschale_' + i, new THREE.CylinderGeometry(r, r * 0.42, 0.085, 18), mat, 0, y, 0);
      disc.castShadow = true;
      add('Wolkenschale_Rand_' + i, new THREE.TorusGeometry(r, 0.018, 6, 20), brass, 0, y + 0.04, 0).rotation.x = Math.PI / 2;
    }
    add('Tropfen', new THREE.SphereGeometry(0.085, 10, 8), brass, 0, 2.06, 0).scale.set(1, 1.35, 1);
    add('Tropfenspitze', new THREE.ConeGeometry(0.06, 0.2, 10), brass, 0, 2.22, 0);
  } else {
    // Achteckbecken: hohe Porzellansäule mit Fliederringen, vier Messingspeier.
    add('Saeulenfuss', new THREE.CylinderGeometry(0.24, 0.32, 0.2, 8), iris, 0, 1.10, 0);
    add('Saeule', new THREE.CylinderGeometry(0.12, 0.18, 1.35, 8), porcelain, 0, 1.85, 0);
    for (const y of [1.42, 1.78, 2.14]) {
      add('Saeulenring_' + y, new THREE.CylinderGeometry(0.215 - (y - 1.42) * 0.09, 0.215 - (y - 1.42) * 0.09, 0.07, 8), lilac, 0, y, 0);
    }
    add('Saeulenkrone', new THREE.CylinderGeometry(0.24, 0.16, 0.14, 8), iris, 0, 2.58, 0);
    add('Saeulenkugel', new THREE.SphereGeometry(0.12, 12, 8), porcelain, 0, 2.78, 0);
    add('Saeulenkegel', new THREE.ConeGeometry(0.07, 0.3, 8), brass, 0, 2.98, 0);
    for (let i = 0; i < 4; i++) {
      const a = i * Math.PI / 2 + Math.PI / 4;
      const spout = add('Speier_' + i, new THREE.BoxGeometry(0.34, 0.07, 0.09), brass, Math.cos(a) * 0.32, 2.34, Math.sin(a) * 0.32);
      spout.rotation.y = -a;
      const lip = add('Speierlippe_' + i, new THREE.CylinderGeometry(0.035, 0.05, 0.25, 8), brass, Math.cos(a) * 0.50, 2.22, Math.sin(a) * 0.50);
      lip.rotation.z = 0.55 * Math.cos(a);
      lip.rotation.x = 0.55 * Math.sin(a);
    }
  }

  return g;
}
