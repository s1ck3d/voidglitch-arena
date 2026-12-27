import * as THREE from 'three';

// Telefon-/Telegrafenmast – Set-Dressing für Desert Wasteland.
// Höhe ~7 m. Variante a: einfach mit Querverband + Isolatoren + durchhangendem
// Kabel; b: mit Transformator-Dose und schräger Abspannung.
export function createTelegraphPole(variant = 'a') {
  const key = String(variant);
  const group = new THREE.Group();
  group.name = 'TelegraphPole_' + key;

  let seed = 808871;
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
        const grain = hash(seed ^ 41 ^ (Math.floor(v * 30) * size + Math.floor(u * 5)));
        const blotch = hash(seed ^ 83 ^ (Math.floor(v * 8) * size + Math.floor(u * 8)));
        const wear = Math.min(1, Math.max(0, grain * 0.6 + blotch * 0.45 - 0.4));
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

  const wood = matTex('Mast_Holz', 0x7a6248, 0x453626, 0.95, 0);
  const steel = matTex('Mast_Stahl', 0x5b666d, 0x6e4a33, 0.7, 0.5);
  const ceramic = matTex('Isolator_Keramik', 0x8fa3a0, 0x5d6b68, 0.4, 0.05);
  const cable = new THREE.MeshStandardMaterial({ name: 'Kabel', color: 0x2c2a26, roughness: 0.8, metalness: 0.2 });
  const rust = matTex('Beschlag_Rost', 0x8a4f30, 0x4a2c1e, 0.85, 0.25);

  function mesh(name, geo, m) {
    const o = new THREE.Mesh(geo, m);
    o.name = name;
    o.castShadow = true;
    o.receiveShadow = true;
    group.add(o);
    return o;
  }
  const up = new THREE.Vector3(0, 1, 0);
  const rodGeo = new THREE.CylinderGeometry(1, 1, 1, 6);
  function rod(a, b, r, m) {
    const s = new THREE.Vector3(...a), e = new THREE.Vector3(...b);
    const d = new THREE.Vector3().subVectors(e, s);
    const len = d.length();
    const o = mesh('Strebe', rodGeo, m);
    o.position.copy(s).lerp(e, 0.5);
    o.scale.set(r, len, r);
    o.quaternion.setFromUnitVectors(up, d.divideScalar(len));
    return o;
  }

  // Mast (leicht konisch, drei Abschnitte).
  const H = 7.0;
  const trunk = mesh('Mast', new THREE.CylinderGeometry(0.11, 0.17, H, 8), wood);
  trunk.position.y = H / 2;
  // Erdungsdrähte entlang des Fußes.
  for (let i = 0; i < 3; i++) {
    const a = (i / 3) * Math.PI * 2 + 0.4;
    rod([Math.cos(a) * 0.55, 0.03, Math.sin(a) * 0.55], [0, 0.7, 0], 0.012, rust);
  }
  // Querverband bei 6,1 m mit drei Isolatoren.
  const cross = mesh('Querverband', new THREE.BoxGeometry(1.5, 0.09, 0.09), wood);
  cross.position.y = 6.1;
  for (const cx of [-0.6, 0, 0.6]) {
    const ins = mesh('Isolator', new THREE.CylinderGeometry(0.05, 0.07, 0.14, 8), ceramic);
    ins.position.set(cx, 6.22, 0);
    const cap = mesh('Isolatorkappe', new THREE.CylinderGeometry(0.06, 0.05, 0.03, 8), rust);
    cap.position.set(cx, 6.3, 0);
  }
  // Streben vom Mast zum Querverband.
  for (const side of [-1, 1]) {
    rod([side * 0.12, 5.4, 0], [side * 0.62, 6.06, 0], 0.02, steel);
  }

  if (key === 'b') {
    // Transformator-Dose + schräge Abspannung zum Bodenanker.
    const can = mesh('Transformator', new THREE.CylinderGeometry(0.19, 0.19, 0.5, 10), steel);
    can.position.set(0, 4.6, 0.22);
    can.rotation.x = Math.PI / 2;
    rod([0, 4.6, 0.1], [0, 4.6, 0.02], 0.05, rust);
    // Kabel: durchhangende Sequenz von Segmenten zwischen Isolatoren (lokal ±X).
    const cableGeo = new THREE.CylinderGeometry(0.016, 0.016, 1, 5);
    for (const cx of [-0.6, 0, 0.6]) {
      const pts = [];
      for (let i = 0; i <= 6; i++) {
        const t = i / 6;
        pts.push(new THREE.Vector3(cx + t * 4 - 2, 6.3 - Math.sin(t * Math.PI) * 0.55, 0));
      }
      const curve = new THREE.CatmullRomCurve3(pts);
      const tube = mesh('Kabel', new THREE.TubeGeometry(curve, 12, 0.016, 5), cable);
      tube.castShadow = false;
    }
    // Bodenanker mit Schrägzug.
    const anchor = mesh('Bodenanker', new THREE.BoxGeometry(0.16, 0.16, 0.16), rust);
    anchor.position.set(1.4, 0.08, 0.9);
    rod([1.4, 0.16, 0.9], [0.1, 3.4, 0.05], 0.014, cable);
  } else {
    // Nur ein kurzes Kabelbund-Stummel Richtung +X (Mastreihe wird im Level fortgesetzt).
    const stub = mesh('Kabelstummel', new THREE.CylinderGeometry(0.016, 0.016, 2.4, 5), cable);
    stub.rotation.z = Math.PI / 2;
    stub.position.set(1.2, 6.16, 0);
  }

  group.updateMatrixWorld(true);
  return group;
}