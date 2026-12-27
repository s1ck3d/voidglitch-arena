import * as THREE from 'three';

// Hallenbank – Set-Dressing für Rücklauf. 2,4-m-Bank, Sitzhöhe 0.45.
// Variante a: mit Lehne; b: ohne Lehne (Hocker-Bank); c: mit Team-Akzent
// (Saphir-Band auf der Sitzfläche). Stahlrohrgestell, Holzlatten.
export function createHallenbank(variant = 'a') {
  const key = String(variant);
  const group = new THREE.Group();
  group.name = 'Hallenbank_' + key;

  let seed = 33107;
  for (let i = 0; i < key.length; i++) seed = Math.imul(seed ^ key.charCodeAt(i), 16777619);
  function hash(n) {
    n = Math.imul(n ^ (n >>> 16), 0x7feb352d);
    n = Math.imul(n ^ (n >>> 15), 0x846ca68b);
    return ((n ^ (n >>> 16)) >>> 0) / 4294967296;
  }
  let idx = 0;
  const rnd = () => hash(seed + ++idx);

  const size = 128;
  function matTex(name, color, stain, roughness, metalness) {
    const px = new Uint8Array(size * size * 4);
    const base = new THREE.Color(color);
    const st = new THREE.Color(stain);
    for (let y = 0; y < size; y++) {
      for (let x = 0; x < size; x++) {
        const u = x / size, v = y / size;
        const grain = hash(11 ^ (Math.floor(v * 22) * size + Math.floor(u * 5)));
        const blotch = hash(73 ^ (Math.floor(v * 6) * size + Math.floor(u * 6)));
        const wear = Math.min(1, Math.max(0, grain * 0.5 + blotch * 0.55 - 0.34));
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

  const wood = matTex('Bank_Holz', 0x7c6244, 0x4a3a28, 0.92, 0);
  const woodDark = matTex('Bank_Holz_Dunkel', 0x5c4832, 0x3a2e20, 0.95, 0);
  const steel = matTex('Bank_Stahl', 0x565f68, 0x3c3a36, 0.7, 0.5);
  const teamBlue = matTex('Akzent_Saphir', 0x3562FF, 0x24407e, 0.85, 0);

  function mesh(name, geo, m) {
    const o = new THREE.Mesh(geo, m);
    o.name = name;
    o.castShadow = true;
    o.receiveShadow = true;
    group.add(o);
    return o;
  }

  const L = 2.4;
  const withBack = key !== 'b';
  const seatY = 0.45;

  // Seitliche Stahlrohrgestelle (zwei pro Seite)
  const legGeo = new THREE.CylinderGeometry(0.035, 0.035, seatY, 6);
  for (const sx of [-L / 2 + 0.15, L / 2 - 0.15]) {
    for (const sz of [-0.2, 0.2]) {
      const leg = mesh('Bein', legGeo, steel);
      leg.position.set(sx, seatY / 2, sz);
    }
    const foot = mesh('Fuß', new THREE.BoxGeometry(0.1, 0.03, 0.5), steel);
    foot.position.set(sx, 0.015, 0);
  }
  // Längsträger
  for (const sz of [-0.2, 0.2]) {
    const rail = mesh('Laengertraeger', new THREE.BoxGeometry(L, 0.06, 0.06), steel);
    rail.position.set(0, seatY - 0.05, sz);
  }

  // Sitzlatten (4 quer)
  const slatGeo = new THREE.BoxGeometry(L, 0.045, 0.13);
  for (let i = 0; i < 4; i++) {
    const slat = mesh('Sitzlatte', slatGeo, i % 2 ? woodDark : wood);
    slat.position.set(0, seatY + 0.02, -0.195 + i * 0.13);
  }

  if (withBack) {
    // Lehne: zwei Streben + zwei Latten, leicht zurückgelehnt
    for (const sx of [-L / 2 + 0.15, L / 2 - 0.15]) {
      const post = mesh('Lehnenstrebe', new THREE.CylinderGeometry(0.03, 0.03, 0.55, 6), steel);
      post.position.set(sx, seatY + 0.25, -0.24);
      post.rotation.x = 0.18;
    }
    for (let i = 0; i < 2; i++) {
      const slat = mesh('lehnenlatte', new THREE.BoxGeometry(L, 0.12, 0.04), i ? wood : woodDark);
      slat.position.set(0, seatY + 0.28 + i * 0.18, -0.27 - i * 0.035);
      slat.rotation.x = 0.18;
    }
  } else {
    // Querstrebe als Fußablage
    const bar = mesh('Fussablage', new THREE.CylinderGeometry(0.03, 0.03, L - 0.3, 6), steel);
    bar.rotation.z = Math.PI / 2;
    bar.position.set(0, 0.18, 0.1);
  }

  if (key === 'c') {
    const band = mesh('Teamband', new THREE.BoxGeometry(L, 0.02, 0.06), teamBlue);
    band.position.set(0, seatY + 0.05, 0.19);
  }

  group.updateMatrixWorld(true);
  return group;
}