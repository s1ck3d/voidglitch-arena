import * as THREE from 'three';

// Sündenuhr – Hero-Landmarke für Rücklauf. Freistehende Standuhr-Säule
// (H ~3.6) mit doppeltem Ziffernblatt (r 0.75) auf sokkelartiger Basis.
// Variante a: ivory-blatt mit dunklen Zeigern; b: dunkles Blatt mit
// goldenen Zeigern (Ost-/West-Variante wahlweise im Level gemischt).
export function createSuenderuhr(variant = 'a') {
  const key = String(variant);
  const group = new THREE.Group();
  group.name = 'Suenderuhr_' + key;

  let seed = 88241;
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
        const grain = hash(17 ^ (Math.floor(v * 26) * size + Math.floor(u * 6)));
        const blotch = hash(79 ^ (Math.floor(v * 7) * size + Math.floor(u * 7)));
        const wear = Math.min(1, Math.max(0, grain * 0.5 + blotch * 0.5 - 0.38));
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

  const stone = matTex('Saeule_Stein', 0x8d8577, 0x5a544a, 0.9, 0);
  const brass = matTex('Messing', 0xb08a3e, 0x5c4526, 0.5, 0.7);
  const darkWood = matTex('Gehaeuse_Nussbaum', 0x4c3826, 0x2e2318, 0.85, 0);
  const faceIvory = matTex('Ziffernblatt_Ivory', 0xd9d2bd, 0x9a927c, 0.8, 0);
  const faceDark = matTex('Ziffernblatt_Nacht', 0x242c34, 0x171d23, 0.75, 0.1);
  const handMat = key === 'a'
    ? new THREE.MeshStandardMaterial({ name: 'Zeiger_Dunkel', color: 0x1e242b, roughness: 0.6, metalness: 0.3 })
    : new THREE.MeshStandardMaterial({ name: 'Zeiger_Gold', color: 0xd4af5a, roughness: 0.4, metalness: 0.7 });
  const faceMat = key === 'a' ? faceIvory : faceDark;

  function mesh(name, geo, m) {
    const o = new THREE.Mesh(geo, m);
    o.name = name;
    o.castShadow = true;
    o.receiveShadow = true;
    group.add(o);
    return o;
  }

  // Sockel: drei abgestufte Blöcke
  mesh('Sockelstufe1', new THREE.BoxGeometry(1.5, 0.25, 1.5), stone).position.y = 0.125;
  mesh('Sockelstufe2', new THREE.BoxGeometry(1.2, 0.22, 1.2), stone).position.y = 0.36;
  mesh('Sockelstufe3', new THREE.BoxGeometry(0.95, 0.18, 0.95), stone).position.y = 0.56;

  // Schaft: gedrungene Säule bis 2.9
  const shaft = mesh('Schaft', new THREE.CylinderGeometry(0.3, 0.38, 2.2, 10), darkWood);
  shaft.position.y = 0.65 + 1.1;
  for (const y of [0.75, 1.7, 2.75]) {
    const ring = mesh('Schaftreif', new THREE.TorusGeometry(0.33, 0.035, 6, 14), brass);
    ring.rotation.x = Math.PI / 2;
    ring.position.y = y;
  }
  // Kanellen andeutung: vier schmale Streben
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2 + Math.PI / 4;
    const flute = mesh('Kannelierung', new THREE.BoxGeometry(0.05, 2.0, 0.05), darkWood);
    flute.position.set(Math.cos(a) * 0.33, 1.75, Math.sin(a) * 0.33);
  }

  // Kopfgehäuse
  const head = mesh('Uhrenkopf', new THREE.BoxGeometry(1.7, 1.7, 0.55), darkWood);
  head.position.y = 2.95 + 0.55;
  const cornice = mesh('Hauptkranz', new THREE.BoxGeometry(1.9, 0.14, 0.7), stone);
  cornice.position.y = 2.95 + 1.45;
  const finial = mesh('Aufsatz', new THREE.ConeGeometry(0.22, 0.5, 8), brass);
  finial.position.y = 2.95 + 1.75;

  // Ziffernblatt doppelseitig (+Z / −Z)
  const faceGeo = new THREE.CylinderGeometry(0.75, 0.75, 0.06, 24);
  const rimGeo = new THREE.TorusGeometry(0.75, 0.05, 6, 24);
  for (const side of [1, -1]) {
    const f = mesh('Ziffernblatt', faceGeo, faceMat);
    f.rotation.x = Math.PI / 2;
    f.position.set(0, 3.5, side * 0.3);
    const rim = mesh('Blattrand', rimGeo, brass);
    rim.position.set(0, 3.5, side * 0.3);
    // Stundenmarken
    for (let h = 0; h < 12; h++) {
      const a = (h / 12) * Math.PI * 2;
      const mark = mesh('Stundenmarke', new THREE.BoxGeometry(0.05, 0.14, 0.02), handMat);
      mark.position.set(Math.sin(a) * 0.6, 3.5 + Math.cos(a) * 0.6, side * 0.34);
      mark.rotation.z = -a;
    }
    // Zeiger (fixiert auf ~10:09 – klassische Uhrwerkpose)
    const minute = mesh('Minutenzeiger', new THREE.BoxGeometry(0.045, 0.62, 0.025), handMat);
    minute.position.set(side * -0.16, 3.5 + 0.14, side * 0.36);
    minute.rotation.z = side * -1.05;
    const hour = mesh('Stundenzeiger', new THREE.BoxGeometry(0.055, 0.4, 0.025), handMat);
    hour.position.set(side * -0.1, 3.5 + 0.1, side * 0.37);
    hour.rotation.z = side * 1.05;
    const pin = mesh('Zeigerstift', new THREE.SphereGeometry(0.05, 8, 6), brass);
    pin.position.set(0, 3.5, side * 0.38);
  }

  // Pendelfenster andeutung: dunkler Schlitz im Schaft
  const window_ = mesh('Pendelfenster', new THREE.BoxGeometry(0.3, 0.9, 0.06), faceDark);
  window_.position.set(0, 1.8, 0.36);
  const pendulum = mesh('Pendel', new THREE.BoxGeometry(0.06, 0.55, 0.02), brass);
  pendulum.position.set(0, 1.85, 0.4);
  const bob = mesh('Pendelgewicht', new THREE.CylinderGeometry(0.11, 0.11, 0.04, 12), brass);
  bob.rotation.x = Math.PI / 2;
  bob.position.set(0, 1.55, 0.4);

  group.updateMatrixWorld(true);
  return group;
}