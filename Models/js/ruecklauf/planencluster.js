import * as THREE from 'three';

// Planencluster – Set-Dressing für Rücklauf. Palette mit Kisten, darüber
// eine Plane; Fußabdruck ~2.6 × 1.8, Höhe ≤ 1.3. Variante a: volle Plane;
// b: Plane zur Seite geschoben, Kisten sichtbar; c: nur Kistenstapel +
// rolled-up Plane.
export function createPlanencluster(variant = 'a') {
  const key = String(variant);
  const group = new THREE.Group();
  group.name = 'Planencluster_' + key;

  let seed = 55927;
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
  function matTex(name, color, stain, roughness, metalness) {
    const px = new Uint8Array(size * size * 4);
    const base = new THREE.Color(color);
    const st = new THREE.Color(stain);
    for (let y = 0; y < size; y++) {
      for (let x = 0; x < size; x++) {
        const u = x / size, v = y / size;
        const grain = hash(19 ^ (Math.floor(v * 24) * size + Math.floor(u * 6)));
        const blotch = hash(89 ^ (Math.floor(v * 7) * size + Math.floor(u * 7)));
        const wear = Math.min(1, Math.max(0, grain * 0.5 + blotch * 0.5 - 0.36));
        const c = base.clone().lerp(st, wear);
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

  const palletWood = matTex('Palette_Holz', 0x8a7050, 0x4c3c28, 0.95, 0);
  const crateWood = matTex('Kiste_Holz', 0x9a7f5c, 0x584430, 0.92, 0);
  const tarpOlive = matTex('Plane_Oliv', 0x5c6247, 0x3a3d2c, 0.95, 0);
  const tarpStripe = matTex('Plane_Streifen', 0x7a7460, 0x4a4638, 0.95, 0);
  const strap = matTex('Zurrband', 0x3f4a55, 0x2a3038, 0.9, 0);
  const steel = matTex('Beschlag', 0x5a646e, 0x3c3a36, 0.7, 0.5);

  function mesh(name, geo, m) {
    const o = new THREE.Mesh(geo, m);
    o.name = name;
    o.castShadow = true;
    o.receiveShadow = true;
    group.add(o);
    return o;
  }

  function pallet(x, z, yaw) {
    const p = new THREE.Group();
    p.position.set(x, 0, z);
    p.rotation.y = yaw;
    for (const sx of [-0.5, 0, 0.5]) {
      const bearer = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.1, 1.0), palletWood);
      bearer.position.set(sx, 0.05, 0);
      bearer.castShadow = true; bearer.receiveShadow = true;
      p.add(bearer);
    }
    for (let i = 0; i < 5; i++) {
      const slat = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.035, 0.15), palletWood);
      slat.position.set(0, 0.115, -0.4 + i * 0.2);
      slat.castShadow = true; slat.receiveShadow = true;
      p.add(slat);
    }
    group.add(p);
    return p;
  }

  function crate(x, y, z, w, h, d, yaw, m) {
    const c = mesh('Kiste', new THREE.BoxGeometry(w, h, d), m || crateWood);
    c.position.set(x, y, z);
    c.rotation.y = yaw;
    for (const sx of [-w * 0.3, w * 0.3]) {
      const band = mesh('Kistenband', new THREE.BoxGeometry(0.03, h + 0.01, d + 0.01), steel);
      band.position.set(x + sx * Math.cos(yaw), y, z - sx * Math.sin(yaw));
      band.rotation.y = yaw;
    }
    return c;
  }

  if (key === 'a') {
    pallet(-0.6, 0, 0.1);
    pallet(0.7, 0.15, -0.15);
    crate(-0.6, 0.42, 0, 0.9, 0.55, 0.8, 0.1);
    crate(0.7, 0.38, 0.15, 0.75, 0.5, 0.7, -0.12);
    crate(-0.55, 0.95, 0.05, 0.6, 0.5, 0.55, 0.25, palletWood);
    // Plane über dem Ganzen
    const tarp = mesh('Plane', new THREE.SphereGeometry(1.25, 12, 8, 0, Math.PI * 2, 0, Math.PI / 2), tarpOlive);
    tarp.scale.set(1.05, 0.5, 0.75);
    tarp.position.set(0.05, 0.55, 0.05);
    tarp.rotation.y = 0.08;
    const b1 = mesh('Zurrband', new THREE.BoxGeometry(0.05, 0.9, 1.9), strap);
    b1.position.set(-0.6, 0.75, 0);
    b1.rotation.x = Math.PI / 2 - 0.1;
  } else if (key === 'b') {
    pallet(0, 0, 0);
    crate(-0.55, 0.4, 0.1, 0.8, 0.55, 0.75, 0.15);
    crate(0.5, 0.36, -0.15, 0.7, 0.48, 0.65, -0.2, crateWood);
    crate(0.05, 0.85, 0, 0.55, 0.42, 0.5, 0.4, palletWood);
    // Plane halb heruntergerollt seitlich
    const rolled = mesh('Plane_rolliert', new THREE.CylinderGeometry(0.28, 0.28, 1.3, 10), tarpStripe);
    rolled.rotation.z = Math.PI / 2;
    rolled.position.set(-1.0, 0.28, 0.55);
    const flap = mesh('Plane_Lapelle', new THREE.BoxGeometry(1.2, 0.04, 0.9), tarpOlive);
    flap.position.set(-1.0, 0.06, -0.35);
    flap.rotation.x = 0.1;
  } else {
    // Nur Stapel + aufgerollte Plane
    crate(-0.3, 0.35, 0, 0.85, 0.6, 0.8, 0.05);
    crate(-0.25, 0.9, 0.05, 0.65, 0.45, 0.6, -0.15, palletWood);
    crate(0.6, 0.3, -0.2, 0.6, 0.5, 0.55, 0.3);
    const rolled = mesh('Plane_rolliert', new THREE.CylinderGeometry(0.22, 0.22, 1.5, 10), tarpOlive);
    rolled.rotation.x = Math.PI / 2;
    rolled.position.set(0.1, 1.25, 0);
    const strapA = mesh('Zurrband', new THREE.TorusGeometry(0.24, 0.02, 5, 12), strap);
    strapA.rotation.y = Math.PI / 2;
    strapA.position.set(0.1, 1.25, -0.4);
    const strapB = strapA.clone();
    strapB.position.z = 0.4;
    group.add(strapB);
  }

  group.updateMatrixWorld(true);
  return group;
}