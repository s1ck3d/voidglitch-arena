import * as THREE from 'three';

// Toter Akazien-Busch – Set-Dressing für Desert Wasteland.
// Variante a: knorriger Stamm mit wenigen Ästen; b: aufrecht, viel Astwerk;
// c: stummelig, fast baumlos. Höhe ~2,6…4,2 m, Grundfläche ~2 × 2 m.
export function createDeadTree(variant = 'a') {
  const key = String(variant);
  const group = new THREE.Group();
  group.name = 'DeadTree_' + key;

  let seed = 19770413;
  for (let i = 0; i < key.length; i++) seed = Math.imul(seed ^ key.charCodeAt(i), 16777619);
  function hash(n) {
    n = Math.imul(n ^ (n >>> 16), 0x7feb352d);
    n = Math.imul(n ^ (n >>> 15), 0x846ca68b);
    return ((n ^ (n >>> 16)) >>> 0) / 4294967296;
  }
  let idx = 0;
  const rnd = () => hash(seed + ++idx);
  const range = (a, b) => a + (b - a) * rnd();

  function mat(name, color, stain, roughness, metalness) {
    const size = 128;
    const base = new THREE.Color(color);
    const st = new THREE.Color(stain);
    const px = new Uint8Array(size * size * 4);
    for (let y = 0; y < size; y++) {
      for (let x = 0; x < size; x++) {
        const u = x / size, v = y / size;
        const grain = hash(seed ^ 31 ^ (Math.floor(v * 42) * size + Math.floor(u * 6)));
        const blotch = hash(seed ^ 77 ^ (Math.floor(v * 9) * size + Math.floor(u * 9)));
        const wear = Math.min(1, Math.max(0, grain * 0.55 + blotch * 0.5 - 0.35));
        const c = base.clone().lerp(st, wear);
        if (grain > 0.86) c.lerp(new THREE.Color(0xd8cbb2), (grain - 0.86) * 2);
        c.convertLinearToSRGB();
        const i = (y * size + x) * 4;
        px[i] = Math.round(c.r * 255); px[i + 1] = Math.round(c.g * 255);
        px[i + 2] = Math.round(c.b * 255); px[i + 3] = 255;
      }
    }
    const tex = new THREE.DataTexture(px, size, size);
    tex.name = name + '_' + key;
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
    tex.magFilter = THREE.LinearFilter;
    tex.minFilter = THREE.LinearMipmapLinearFilter;
    tex.generateMipmaps = true;
    tex.needsUpdate = true;
    return new THREE.MeshStandardMaterial({ name, map: tex, roughness, metalness });
  }

  const bark = mat('Holz_Rostbraun', 0x6e5844, 0x3d3227, 0.95, 0);
  const wood = mat('Ast_Graugelb', 0x9c8a6e, 0x5c4f3d, 0.9, 0);
  const rootMat = mat('Wurzel_Hell', 0x8a7458, 0x4a3d2e, 0.95, 0);

  function mesh(parent, name, geo, m) {
    const o = new THREE.Mesh(geo, m);
    o.name = name;
    o.castShadow = true;
    o.receiveShadow = true;
    parent.add(o);
    return o;
  }

  const up = new THREE.Vector3(0, 1, 0);
  const segGeo = new THREE.CylinderGeometry(1, 1, 1, 6, 1, true);
  function limb(a, b, r0, r1, m) {
    const start = new THREE.Vector3(...a);
    const end = new THREE.Vector3(...b);
    const dir = new THREE.Vector3().subVectors(end, start);
    const len = dir.length();
    const o = mesh(group, 'Ast', segGeo, m);
    o.position.copy(start).lerp(end, 0.5);
    o.scale.set((r0 + r1) / 2, len, (r0 + r1) / 2);
    o.quaternion.setFromUnitVectors(up, dir.divideScalar(len));
    return o;
  }

  const height = key === 'c' ? range(2.2, 2.8) : key === 'b' ? range(3.6, 4.2) : range(3.0, 3.6);
  const lean = key === 'a' ? range(0.1, 0.22) * (rnd() < 0.5 ? 1 : -1) : range(-0.05, 0.05);

  // Stamm aus drei geknickten Segmenten.
  let p = [0, 0, 0];
  const segs = 3;
  for (let i = 0; i < segs; i++) {
    const t0 = i / segs, t1 = (i + 1) / segs;
    const nx = lean * height * t1 + range(-0.08, 0.08);
    const nz = range(-0.1, 0.1) * (1 - t1);
    limb(p, [nx, height * t1, nz], 0.16 * (1 - t0 * 0.55), 0.16 * (1 - t1 * 0.55), bark);
    p = [nx, height * t1, nz];
  }
  // Wurzelfuß.
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2 + range(-0.4, 0.4);
    limb([Math.cos(a) * 0.5, 0.02, Math.sin(a) * 0.5], [0, range(0.5, 0.9), 0], 0.09, 0.13, rootMat);
  }
  // Äste: Anzahl je Variante,Enden mit feinen Zweigen.
  const branches = key === 'b' ? 7 : key === 'c' ? 2 : 4;
  for (let i = 0; i < branches; i++) {
    const t = range(0.45, 0.95);
    const a = range(0, Math.PI * 2);
    const len = range(0.7, 1.5) * (1.15 - t * 0.5);
    const sx = lean * height * t;
    const ex = sx + Math.cos(a) * len;
    const ez = Math.sin(a) * len;
    const ey = height * t + range(0.25, 0.8);
    limb([sx, height * t, 0], [ex, ey, ez], 0.055, 0.02, wood);
    if (rnd() < 0.7) {
      limb([ex, ey, ez], [ex + Math.cos(a + range(-0.8, 0.8)) * range(0.3, 0.7), ey + range(0.2, 0.55), ez + Math.sin(a) * range(0.2, 0.6)], 0.022, 0.008, wood);
    }
  }

  group.updateMatrixWorld(true);
  return group;
}