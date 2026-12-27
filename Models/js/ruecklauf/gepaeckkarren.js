import * as THREE from 'three';

// Gepäckkarren – Set-Dressing für Rücklauf.
// Variante a: Karre 1.8×0.9 mit zwei Koffern; b: Karre mit Gepäckstapel
// (drei Koffer + Bänder); c: leere Karre mit Gitteraufbau. Höhe ≤ 1.3 m.
export function createGepaeckkarren(variant = 'a') {
  const key = String(variant);
  const group = new THREE.Group();
  group.name = 'Gepaeckkarren_' + key;

  let seed = 40813;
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
        const grain = hash(13 ^ (Math.floor(v * 22) * size + Math.floor(u * 6)));
        const blotch = hash(71 ^ (Math.floor(v * 7) * size + Math.floor(u * 7)));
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

  const steel = matTex('Karren_Stahl', 0x5a646e, 0x3c3a36, 0.7, 0.5);
  const chrome = matTex('Karren_Chrom', 0x9aa4ad, 0x5c564e, 0.4, 0.7);
  const leather = matTex('Koffer_Leder', 0x6e4a30, 0x3e2c1e, 0.9, 0);
  const leatherDark = matTex('Koffer_Dunkel', 0x46342a, 0x2c211a, 0.92, 0);
  const canvasBag = matTex('Tasche_Leinwand', 0x7c7258, 0x4c4636, 0.95, 0);
  const rubber = new THREE.MeshStandardMaterial({ name: 'Rad_Gummi', color: 0x2a2724, roughness: 0.95 });
  const teamBlue = matTex('Band_Saphir', 0x3562FF, 0x24407e, 0.85, 0);
  const teamGold = matTex('Band_Safran', 0xFFBD38, 0x8a6a26, 0.85, 0);

  function mesh(name, geo, m) {
    const o = new THREE.Mesh(geo, m);
    o.name = name;
    o.castShadow = true;
    o.receiveShadow = true;
    group.add(o);
    return o;
  }

  // Grundgestell: Rahmen 1.8 × 0.9 auf vier Rädern
  const deck = mesh('Plattform', new THREE.BoxGeometry(1.8, 0.08, 0.9), steel);
  deck.position.y = 0.32;
  for (const sx of [-0.78, 0.78]) {
    const rail = mesh('Rahmen', new THREE.BoxGeometry(0.06, 0.14, 0.9), steel);
    rail.position.set(sx, 0.26, 0);
  }
  const wheelGeo = new THREE.CylinderGeometry(0.16, 0.16, 0.09, 12);
  for (const sx of [-0.72, 0.72]) {
    for (const sz of [-0.36, 0.36]) {
      const w = mesh('Rad', wheelGeo, rubber);
      w.rotation.x = Math.PI / 2;
      w.position.set(sx, 0.16, sz);
      const hub = mesh('Nabe', new THREE.CylinderGeometry(0.05, 0.05, 0.11, 8), chrome);
      hub.rotation.x = Math.PI / 2;
      hub.position.set(sx, 0.16, sz);
    }
  }
  // Schubbügel
  const handleGeo = new THREE.CylinderGeometry(0.03, 0.03, 0.9, 6);
  for (const sz of [-0.32, 0.32]) {
    const h = mesh('Schubbügel', handleGeo, chrome);
    h.rotation.x = Math.PI / 2 - 0.5;
    h.position.set(-0.95, 0.62, sz);
  }
  const grip = mesh('Griff', new THREE.CylinderGeometry(0.035, 0.035, 0.7, 6), rubber);
  grip.rotation.x = Math.PI / 2;
  grip.position.set(-1.14, 0.82, 0);

  function suitcase(x, y, z, w, h, d, m, yaw) {
    const s = new THREE.Group();
    s.position.set(x, y, z);
    s.rotation.y = yaw;
    const body = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m);
    body.castShadow = true; body.receiveShadow = true;
    s.add(body);
    for (const sx of [-w * 0.3, w * 0.3]) {
      const strap = new THREE.Mesh(new THREE.BoxGeometry(0.04, h + 0.02, d + 0.02), steel);
      strap.position.x = sx;
      s.add(strap);
    }
    const latch = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.05, 0.03), chrome);
    latch.position.set(0, h * 0.15, d / 2 + 0.01);
    s.add(latch);
    group.add(s);
    return s;
  }

  if (key === 'a') {
    suitcase(-0.35, 0.52, 0, 0.7, 0.34, 0.5, leather, 0.06);
    suitcase(0.42, 0.48, 0.08, 0.55, 0.42, 0.42, leatherDark, -0.1);
  } else if (key === 'b') {
    suitcase(-0.5, 0.5, 0, 0.62, 0.3, 0.46, leatherDark, 0.05);
    suitcase(-0.48, 0.79, 0.02, 0.55, 0.28, 0.4, leather, -0.08);
    suitcase(0.4, 0.53, -0.05, 0.6, 0.36, 0.44, canvasBag, 0.12);
    const band = mesh('Gepäckband', new THREE.BoxGeometry(1.7, 0.02, 0.05), teamBlue);
    band.position.set(0, 0.95, 0);
    band.rotation.z = 0.03;
  } else {
    // Leere Karre mit Gitteraufbau
    for (const sx of [-0.85, 0.85]) {
      const end = mesh('Gitterseite', new THREE.BoxGeometry(0.05, 0.5, 0.9), steel);
      end.position.set(sx, 0.6, 0);
    }
    for (let i = 0; i < 6; i++) {
      const bar = mesh('Gitterstab', new THREE.BoxGeometry(1.75, 0.03, 0.03), chrome);
      bar.position.set(0, 0.42 + i * 0.1, 0);
    }
    const tag = mesh('Gepäcketikett', new THREE.BoxGeometry(0.16, 0.22, 0.02), teamGold);
    tag.position.set(-0.9, 0.85, 0.3);
    tag.rotation.z = 0.4;
  }

  group.updateMatrixWorld(true);
  return group;
}