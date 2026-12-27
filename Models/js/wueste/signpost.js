import * as THREE from 'three';

// Wegweiser – Set-Dressing für Desert Wasteland.
// Variante a: Pfosten mit zwei Pfeiltafeln (Waage-Ochsen, verwaschen);
// b: drei Pfeiltafeln schräg verzerrt (Sturm); c: einsame Tafel ohne Pfostenfuß.
export function createSignpost(variant = 'a') {
  const key = String(variant);
  const group = new THREE.Group();
  group.name = 'Signpost_' + key;

  let seed = 30977;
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
  function matTex(name, color, stain, roughness) {
    const px = new Uint8Array(size * size * 4);
    const base = new THREE.Color(color);
    const st = new THREE.Color(stain);
    for (let y = 0; y < size; y++) {
      for (let x = 0; x < size; x++) {
        const u = x / size, v = y / size;
        const grain = hash(91 ^ (Math.floor(v * 20) * size + Math.floor(u * 4)));
        const blotch = hash(151 ^ (Math.floor(v * 6) * size + Math.floor(u * 6)));
        const wear = Math.min(1, Math.max(0, grain * 0.5 + blotch * 0.55 - 0.32));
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
    return new THREE.MeshStandardMaterial({ name, map: tex, roughness, metalness: 0 });
  }

  const postWood = matTex('Wegweiser_Holz', 0x7a5f42, 0x463524, 0.95);
  const signRed = matTex('Tafel_Rot', 0x9e3b2c, 0x4c2c1e, 0.9);
  const signTeal = matTex('Tafel_Türkis', 0x3d7a72, 0x46352a, 0.9);
  const signOchre = matTex('Tafel_Ocker', 0xb08a3e, 0x5c4526, 0.9);
  const metal = new THREE.MeshStandardMaterial({ name: 'Bolzen', color: 0x55524c, roughness: 0.6, metalness: 0.6 });

  function mesh(name, geo, m) {
    const o = new THREE.Mesh(geo, m);
    o.name = name;
    o.castShadow = true;
    o.receiveShadow = true;
    group.add(o);
    return o;
  }

  const postH = key === 'c' ? 1.5 : 2.2;
  const post = mesh('Pfosten', new THREE.CylinderGeometry(0.07, 0.09, postH, 7), postWood);
  post.position.y = postH / 2;
  post.rotation.z = range(-0.04, 0.04);

  const cap = mesh('Pfostenkappe', new THREE.ConeGeometry(0.1, 0.14, 7), postWood);
  cap.position.y = postH + 0.05;

  // Pfeiltafel: rechteckiger Streifen + Spitze, flach 0.04
  function arrowSign(m, y, dir, tilt, len) {
    const s = new THREE.Group();
    s.position.set(0, y, 0);
    s.rotation.y = dir;
    s.rotation.z = tilt;
    const board = new THREE.Mesh(new THREE.BoxGeometry(len, 0.26, 0.04), m);
    board.position.x = len / 2 + 0.06;
    board.castShadow = true; board.receiveShadow = true;
    s.add(board);
    const tip = new THREE.Mesh(new THREE.ConeGeometry(0.19, 0.24, 4), m);
    tip.rotation.z = -Math.PI / 2;
    tip.scale.z = 0.2;
    tip.position.x = len + 0.16;
    tip.castShadow = true;
    s.add(tip);
    const bolt = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.1, 6), metal);
    bolt.rotation.x = Math.PI / 2;
    bolt.position.set(0.12, 0, 0.02);
    s.add(bolt);
    group.add(s);
    return s;
  }

  if (key === 'a') {
    arrowSign(signRed, 1.75, 0, -0.05, 1.1);
    arrowSign(signTeal, 1.35, Math.PI, 0.06, 0.95);
    mesh('Fußpfahl', new THREE.CylinderGeometry(0.03, 0.03, 0.5, 5), metal).position.set(0.3, 0.25, 0.3);
  } else if (key === 'b') {
    arrowSign(signOchre, 1.8, 0.5, -0.18, 1.0);
    arrowSign(signRed, 1.42, Math.PI - 0.4, 0.22, 1.15);
    arrowSign(signTeal, 1.05, -0.9, -0.1, 0.85);
  } else {
    arrowSign(signRed, 1.25, 0.2, 0.04, 1.2);
    // Sockel aus zwei Brettern statt Fundament
    for (const sx of [-0.28, 0.28]) {
      const brace = mesh('Strebe', new THREE.BoxGeometry(0.09, 0.9, 0.09), postWood);
      brace.position.set(sx, 0.45, 0);
      brace.rotation.z = sx > 0 ? -0.28 : 0.28;
    }
  }

  group.updateMatrixWorld(true);
  return group;
}