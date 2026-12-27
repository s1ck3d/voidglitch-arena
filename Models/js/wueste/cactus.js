import * as THREE from 'three';

// Wüstenbewohner – Set-Dressing für Desert Wasteland.
// Variante a: Saguaro (Stamm + zwei Arme), Höhe ~2,4 m;
// b: Fasskaktus-Cluster (gerippte Kugeln), Höhe ~0,7 m;
// c: Opuntien-Fladen (ovalen Pairies), Höhe ~1,1 m.
export function createCactus(variant = 'a') {
  const key = String(variant);
  const group = new THREE.Group();
  group.name = 'Cactus_' + key;

  let seed = 5150327;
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
  const px = new Uint8Array(size * size * 4);
  const base = new THREE.Color(0x5e7d46);
  const dark = new THREE.Color(0x39512c);
  const hi = new THREE.Color(0x9ab86e);
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const u = x / size, v = y / size;
      // Vertikale Rippen als heller/dunkler Streifen + Flecken.
      const rib = 0.5 + 0.5 * Math.sin(u * Math.PI * 2 * 9);
      const blotch = hash(seed ^ 17 ^ (Math.floor(v * 11) * size + Math.floor(u * 11)));
      const c = base.clone().lerp(dark, (1 - rib) * 0.55 + blotch * 0.2);
      if (blotch > 0.85) c.lerp(hi, 0.4);
      c.convertLinearToSRGB();
      const i = (y * size + x) * 4;
      px[i] = Math.round(c.r * 255); px[i + 1] = Math.round(c.g * 255);
      px[i + 2] = Math.round(c.b * 255); px[i + 3] = 255;
    }
  }
  const tex = new THREE.DataTexture(px, size, size);
  tex.name = 'KaktusGrün_' + key;
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.magFilter = THREE.LinearFilter;
  tex.minFilter = THREE.LinearMipmapLinearFilter;
  tex.generateMipmaps = true;
  tex.needsUpdate = true;
  const green = new THREE.MeshStandardMaterial({ name: 'Kaktus', map: tex, roughness: 0.85, metalness: 0 });
  const spine = new THREE.MeshStandardMaterial({ name: 'Stacheln', color: 0xd9cfa8, roughness: 0.9 });

  function mesh(name, geo, m) {
    const o = new THREE.Mesh(geo, m);
    o.name = name;
    o.castShadow = true;
    o.receiveShadow = true;
    group.add(o);
    return o;
  }

  if (key === 'a') {
    // Saguaro: gerippter Stamm (Kapsel) + zwei nach oben gekrümmte Arme.
    const trunk = mesh('Stamm', new THREE.CapsuleGeometry(0.22, 1.7, 4, 10), green);
    trunk.position.y = 1.15;
    trunk.scale.z = 0.85;
    for (const side of [-1, 1]) {
      if (side > 0 && rnd() < 0.4) continue; // max. ein Arm
      const arm = new THREE.Group();
      arm.name = 'Arm';
      arm.position.set(side * 0.2, range(0.9, 1.3), 0);
      group.add(arm);
      const out = mesh('Arm_Auslass', new THREE.CapsuleGeometry(0.13, 0.4, 4, 8), green);
      out.rotation.z = side * Math.PI / 2;
      out.position.set(side * 0.22, 0, 0);
      arm.add(out);
      const up = mesh('Arm_Aufgang', new THREE.CapsuleGeometry(0.12, 0.6, 4, 8), green);
      up.position.set(side * 0.42, 0.42, 0);
      arm.add(up);
    }
    // Blüte auf dem Kopf (korallroter Akzent, 10%-Farbe).
    const bloom = mesh('Blüte', new THREE.SphereGeometry(0.07, 8, 6),
      new THREE.MeshStandardMaterial({ name: 'Blüte', color: 0xc4574a, roughness: 0.8 }));
    bloom.position.y = 2.32;
  } else if (key === 'b') {
    // Fasskaktus-Cluster: drei gerippte Kugeln unterschiedlicher Größe.
    const geo = new THREE.SphereGeometry(1, 14, 10);
    const pos = geo.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i), z = pos.getZ(i);
      const a = Math.atan2(z, x);
      const rib = 1 + 0.09 * Math.sin(a * 11);
      pos.setX(i, x * rib); pos.setZ(i, z * rib);
      pos.setY(i, pos.getY(i) * 0.82);
    }
    geo.computeVertexNormals();
    const spots = [[0, 0, 0.42], [0.55, 0.18, 0.26], [-0.48, -0.3, 0.2]];
    for (const [sx, sz, r] of spots) {
      const b = mesh('Fasskaktus', geo, green);
      b.scale.setScalar(r);
      b.position.set(sx, r * 0.8, sz);
      b.rotation.y = range(0, Math.PI);
    }
  } else {
    // Opuntien: drei ovale Fladen übereinandergewachsen.
    const padGeo = new THREE.SphereGeometry(1, 12, 10);
    const pads = [
      [0, 0.42, 0, 0.42, 0.55, 0.1],
      [0.3, 0.95, 0.06, 0.3, 0.42, 0.08],
      [-0.26, 0.85, -0.08, 0.26, 0.36, 0.08],
    ];
    for (const [px2, py, pz, sx, sy, sz] of pads) {
      const p = mesh('Flade', padGeo, green);
      p.scale.set(sx, sy, sz);
      p.position.set(px2, py, pz);
      p.rotation.y = range(-0.5, 0.5);
    }
  }

  group.updateMatrixWorld(true);
  return group;
}