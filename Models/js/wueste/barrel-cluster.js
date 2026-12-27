import * as THREE from 'three';

// Fass-Cluster – Set-Dressing für Desert Wasteland.
// Variante a: drei stehende Fässer + Palette; b: zwei Fässer (eines liegend)
// +Kiste + Plane; c: einzelne Faßronne + Reifen + Schutt. Höhe ≤ 1,1 m.
export function createBarrelCluster(variant = 'a') {
  const key = String(variant);
  const group = new THREE.Group();
  group.name = 'BarrelCluster_' + key;

  let seed = 60221;
  for (let i = 0; i < key.length; i++) seed = Math.imul(seed ^ key.charCodeAt(i), 16777619);
  function hash(n) {
    n = Math.imul(n ^ (n >>> 16), 0x7feb352d);
    n = Math.imul(n ^ (n >>> 15), 0x846ca68b);
    return ((n ^ (n >>> 16)) >>> 0) / 4294967296;
  }
  let idx = 0;
  const rnd = () => hash(seed + ++idx);
  const range = (a, b) => a + (b - a) * rnd();

  const size = 128;
  function matTex(name, color, stain, roughness, metalness, opts) {
    opts = opts || {};
    const px = new Uint8Array(size * size * 4);
    const base = new THREE.Color(color);
    const st = new THREE.Color(stain);
    for (let y = 0; y < size; y++) {
      for (let x = 0; x < size; x++) {
        const u = x / size, v = y / size;
        const grain = hash(seed ^ 41 ^ (Math.floor(v * 24) * size + Math.floor(u * (opts.grainCols || 8))));
        const blotch = hash(seed ^ 83 ^ (Math.floor(v * 7) * size + Math.floor(u * 7)));
        const wear = Math.min(1, Math.max(0, grain * 0.55 + blotch * 0.5 - 0.38));
        const c = base.clone().lerp(st, wear);
        if (opts.ring && Math.abs(v - 0.5) < 0.06) c.lerp(new THREE.Color(0x3a2c22), 0.5);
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

  const drumRust = matTex('Blech_Rostrot', 0x8f4a2e, 0x4a2a1c, 0.85, 0.3, { ring: true, grainCols: 3 });
  const drumTeal = matTex('Blech_Petrol', 0x3e6f6a, 0x54402c, 0.8, 0.35, { ring: true, grainCols: 3 });
  const drumOchre = matTex('Blech_Ocker', 0xb08a3e, 0x5c4526, 0.85, 0.25, { ring: true, grainCols: 3 });
  const wood = matTex('Palette_Holz', 0x8a7050, 0x4c3c28, 0.95, 0);
  const tarp = matTex('Plane_Oliv', 0x5c6247, 0x3a3d2c, 0.95, 0);
  const rubber = new THREE.MeshStandardMaterial({ name: 'Reifen', color: 0x2a2724, roughness: 0.95 });

  function mesh(name, geo, m) {
    const o = new THREE.Mesh(geo, m);
    o.name = name;
    o.castShadow = true;
    o.receiveShadow = true;
    group.add(o);
    return o;
  }

  const drumGeo = new THREE.CylinderGeometry(0.3, 0.3, 0.92, 14);
  const rimGeo = new THREE.TorusGeometry(0.305, 0.022, 5, 16);
  function drum(x, y, z, m, lying) {
    const d = mesh('Blechfaß', drumGeo, m);
    d.position.set(x, y + (lying ? 0.3 : 0.46), z);
    if (lying) {
      d.rotation.z = Math.PI / 2;
      d.rotation.y = range(0, Math.PI);
    }
    for (const hy of lying ? [-0.28, 0.28] : [-0.3, 0, 0.3]) {
      const r = mesh('Bundstube', rimGeo, m);
      r.rotation.x = Math.PI / 2;
      if (lying) { r.position.set(x + hy, y + 0.3, z); r.rotation.y = d.rotation.y; }
      else r.position.set(x, y + 0.46 + hy, z);
    }
    return d;
  }

  function pallet(x, z, yaw) {
    const p = new THREE.Group();
    p.position.set(x, 0, z);
    p.rotation.y = yaw;
    group.add(p);
    for (const sx of [-0.5, 0, 0.5]) {
      const bearer = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.1, 1.0), wood);
      bearer.position.set(sx, 0.05, 0);
      bearer.castShadow = true; bearer.receiveShadow = true;
      p.add(bearer);
    }
    for (let i = 0; i < 5; i++) {
      const slat = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.035, 0.15), wood);
      slat.position.set(0, 0.115, -0.4 + i * 0.2);
      slat.castShadow = true; slat.receiveShadow = true;
      p.add(slat);
    }
    return p;
  }

  if (key === 'a') {
    drum(-0.65, 0, -0.25, drumRust, false);
    drum(0.05, 0, -0.5, drumTeal, false);
    drum(-0.3, 0, 0.5, drumOchre, false);
    pallet(0.85, 0.35, 0.2);
    const crate = mesh('Kiste', new THREE.BoxGeometry(0.7, 0.55, 0.7), wood);
    crate.position.set(0.85, 0.42, 0.35);
    crate.rotation.y = 0.15;
  } else if (key === 'b') {
    drum(-0.7, 0, 0.2, drumTeal, false);
    drum(0.15, 0, -0.45, drumRust, true);
    const crate = mesh('Kiste', new THREE.BoxGeometry(0.8, 0.6, 0.6), wood);
    crate.position.set(0.85, 0.3, 0.4);
    crate.rotation.y = -0.3;
    const cover = mesh('Plane', new THREE.SphereGeometry(0.62, 10, 7, 0, Math.PI * 2, 0, Math.PI / 2), tarp);
    cover.scale.set(1.15, 0.55, 0.9);
    cover.position.set(0.1, 0.02, 0.55);
    cover.rotation.y = 0.4;
  } else {
    drum(0, 0, 0, drumOchre, true);
    const tire = mesh('Reifen', new THREE.TorusGeometry(0.34, 0.12, 8, 16), rubber);
    tire.rotation.x = Math.PI / 2;
    tire.position.set(-0.85, 0.12, 0.3);
    const tire2 = mesh('Reifen', tire.geometry, rubber);
    tire2.rotation.x = Math.PI / 2 + 0.2;
    tire2.position.set(-0.8, 0.34, 0.24);
    pallet(0.8, -0.3, -0.15);
    const rubble = mesh('Schutt', new THREE.DodecahedronGeometry(0.16), matTex('Schutt_Beton', 0xa7a190, 0x66625a, 0.95, 0));
    rubble.position.set(0.75, 0.2, -0.3);
    rubble.scale.y = 0.5;
  }

  group.updateMatrixWorld(true);
  return group;
}