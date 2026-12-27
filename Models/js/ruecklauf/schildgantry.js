import * as THREE from 'three';

// Schild-Gantry – Set-Dressing für Rücklauf. Zwei Pfosten (H 3.4) überspannen
// ~6 m, dazwischen hängt eine Bahnhofstafel. Variante a: volle Tafel
// „GLEIS 3 · RÜCKLAUF“; b: zwei kleinere Schilder schräg aufgehängt;
// c: hängendes Uhrzeiger-Schild. Top 3.4.
export function createSchildgantry(variant = 'a') {
  const key = String(variant);
  const group = new THREE.Group();
  group.name = 'Schildgantry_' + key;

  let seed = 62017;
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
        const grain = hash(29 ^ (Math.floor(v * 24) * size + Math.floor(u * 6)));
        const blotch = hash(83 ^ (Math.floor(v * 7) * size + Math.floor(u * 7)));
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

  const steel = matTex('Gantry_Stahl', 0x515c66, 0x3a3630, 0.65, 0.55);
  const ivory = matTex('Tafel_Elfenbein', 0xd9d2bd, 0x8f8874, 0.85, 0);
  const darkPanel = matTex('Tafel_Dunkel', 0x2c3640, 0x1e242b, 0.8, 0.1);
  const teamBlue = matTex('Akzent_Saphir', 0x3562FF, 0x24407e, 0.8, 0);
  const teamGold = matTex('Akzent_Safran', 0xFFBD38, 0x8a6a26, 0.8, 0);
  const chainMat = new THREE.MeshStandardMaterial({ name: 'Kette', color: 0x6a6f74, roughness: 0.5, metalness: 0.7 });

  function mesh(name, geo, m) {
    const o = new THREE.Mesh(geo, m);
    o.name = name;
    o.castShadow = true;
    o.receiveShadow = true;
    group.add(o);
    return o;
  }

  const SPAN = 6.0;
  const postH = 3.4;
  const postGeo = new THREE.CylinderGeometry(0.11, 0.14, postH, 8);
  for (const sx of [-SPAN / 2, SPAN / 2]) {
    const p = mesh('Pfosten', postGeo, steel);
    p.position.set(sx, postH / 2, 0);
    const foot = mesh('Fußplatte', new THREE.BoxGeometry(0.4, 0.1, 0.4), steel);
    foot.position.set(sx, 0.05, 0);
    const cap = mesh('Pfostenkappe', new THREE.SphereGeometry(0.13, 8, 6), steel);
    cap.position.set(sx, postH + 0.05, 0);
  }
  // Traverse
  const beam = mesh('Traverse', new THREE.BoxGeometry(SPAN + 0.3, 0.14, 0.14), steel);
  beam.position.y = postH - 0.1;

  function hangSign(x, y, w, h, faceMat, accent) {
    const s = new THREE.Group();
    s.position.set(x, y, 0);
    const board = new THREE.Mesh(new THREE.BoxGeometry(w, h, 0.06), faceMat);
    board.castShadow = true; board.receiveShadow = true;
    s.add(board);
    const stripe = new THREE.Mesh(new THREE.BoxGeometry(w + 0.02, h * 0.16, 0.07), accent);
    stripe.position.y = -h * 0.3;
    s.add(stripe);
    // zwei Ketten zur Traverse (Traverse liegt lokal bei y = postH - 0.1 - y)
    const beamY = postH - 0.1 - y;
    const chainLen = Math.max(0.15, beamY - h / 2);
    for (const sx of [-w * 0.35, w * 0.35]) {
      const chain = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, chainLen, 5), chainMat);
      chain.position.set(sx, h / 2 + chainLen / 2, 0);
      s.add(chain);
    }
    group.add(s);
    return s;
  }

  if (key === 'a') {
    const sign = hangSign(0, 2.5, 3.4, 0.85, ivory, teamBlue);
    // Ziffern-Andeutung: drei dunkle Felder auf der Tafel
    for (let i = -1; i <= 1; i++) {
      const field = new THREE.Mesh(new THREE.BoxGeometry(0.8, 0.4, 0.02), darkPanel);
      field.position.set(i * 1.05, 0.08, 0.045);
      sign.add(field);
    }
  } else if (key === 'b') {
    const s1 = hangSign(-1.7, 2.55, 1.9, 0.6, darkPanel, teamGold);
    s1.rotation.z = 0.05;
    const s2 = hangSign(1.7, 2.45, 1.7, 0.55, ivory, teamBlue);
    s2.rotation.z = -0.07;
  } else {
    // Rund Schild mit Uhrmotiv
    const sign = new THREE.Group();
    sign.position.set(0, 2.5, 0);
    const disc = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.55, 0.08, 18), ivory);
    disc.rotation.x = Math.PI / 2;
    disc.castShadow = true;
    sign.add(disc);
    const rim = new THREE.Mesh(new THREE.TorusGeometry(0.55, 0.045, 6, 18), teamGold);
    rim.position.z = 0.01;
    sign.add(rim);
    const hand = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.38, 0.03), darkPanel);
    hand.position.set(0, 0.14, 0.06);
    sign.add(hand);
    const hand2 = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.26, 0.03), darkPanel);
    hand2.rotation.z = -1.1;
    hand2.position.set(0.1, 0.05, 0.06);
    sign.add(hand2);
    group.add(sign);
    for (const sx of [-0.3, 0.3]) {
      const chain = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 0.55, 5), chainMat);
      chain.position.set(sx, 3.05, 0);
      group.add(chain);
    }
  }

  group.updateMatrixWorld(true);
  return group;
}