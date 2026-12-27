import * as THREE from 'three';

// Solaranlage – Set-Dressing für Desert Wasteland.
// Variante a: 2×2-Panel-Reihe auf Stahl-Gestell, geneigt;
// b: einzelne Panel-Reihe (3 Panels) auf freistehendem Rahmen;
// c: kompakter Turm-Lüfter-Generator mit Panel-Zelle an der Seite.
export function createSolarArray(variant = 'a') {
  const key = String(variant);
  const group = new THREE.Group();
  group.name = 'SolarArray_' + key;

  let seed = 51733;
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
        const grain = hash(23 ^ (Math.floor(v * 22) * size + Math.floor(u * 6)));
        const blotch = hash(67 ^ (Math.floor(v * 7) * size + Math.floor(u * 7)));
        const wear = Math.min(1, Math.max(0, grain * 0.5 + blotch * 0.5 - 0.4));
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

  const panel = matTex('Panel_Zelle', 0x1a2740, 0x2c3a52, 0.3, 0.6);
  const frame = matTex('Gestell_Stahl', 0x8a8578, 0x54432f, 0.75, 0.45);
  const rust = matTex('Gestell_Rost', 0x7c4a30, 0x463222, 0.85, 0.35);
  const boxMetal = matTex('Geraete_Kasten', 0x6f6a5e, 0x4a3c2c, 0.7, 0.4);

  function mesh(name, geo, m) {
    const o = new THREE.Mesh(geo, m);
    o.name = name;
    o.castShadow = true;
    o.receiveShadow = true;
    group.add(o);
    return o;
  }

  const tilt = -0.5; // nach Süden geneigt

  function panelUnit(x, y, z, w, h) {
    const p = mesh('Panel', new THREE.BoxGeometry(w, h, 0.05), panel);
    p.position.set(x, y, z);
    p.rotation.x = tilt;
    const rim = mesh('Panelrahmen', new THREE.BoxGeometry(w + 0.06, h + 0.06, 0.03), frame);
    rim.position.set(x, y - 0.01, z - 0.035);
    rim.rotation.x = tilt;
    return p;
  }

  function legPair(x, zFront, zBack, hFront, hBack) {
    const legGeo = new THREE.CylinderGeometry(0.045, 0.05, 1, 6);
    const f = mesh('Bein', legGeo, frame);
    f.position.set(x, hFront / 2, zFront);
    f.scale.y = hFront;
    const b = mesh('Bein', legGeo, frame);
    b.position.set(x, hBack / 2, zBack);
    b.scale.y = hBack;
    const brace = mesh('Strebe', new THREE.BoxGeometry(0.04, 0.04, Math.abs(zFront - zBack)), frame);
    brace.position.set(x, Math.min(hFront, hBack) * 0.5, (zFront + zBack) / 2);
  }

  if (key === 'a') {
    // 2×2-Panel-Reihe, Grundfläche ~4 × 2.6
    for (const z of [-0.75, 0.75]) {
      for (const x of [-0.95, 0.95]) {
        panelUnit(x, 1.35, z, 1.7, 1.05);
      }
    }
    for (const x of [-1.7, 0, 1.7]) legPair(x, 0.55, -0.55, 1.0, 1.7);
    // Querstreben
    const rail = mesh('Traverse', new THREE.BoxGeometry(3.9, 0.06, 0.06), frame);
    rail.position.set(0, 0.55, 0.2);
    const inv = mesh('Wechselrichter', new THREE.BoxGeometry(0.5, 0.7, 0.3), boxMetal);
    inv.position.set(1.85, 0.5, -0.85);
    mesh('Kabelkanal', new THREE.BoxGeometry(0.1, 0.1, 1.6), rust).position.set(1.85, 0.05, -0.2);
  } else if (key === 'b') {
    // Einzelne Reihe: 3 Panels
    for (let i = -1; i <= 1; i++) panelUnit(i * 1.55, 1.15, 0, 1.4, 0.95);
    for (const x of [-2.2, 0, 2.2]) legPair(x, 0.45, -0.45, 0.85, 1.5);
    const inv = mesh('Wechselrichter', new THREE.BoxGeometry(0.45, 0.6, 0.28), boxMetal);
    inv.position.set(-2.35, 0.45, 0.5);
  } else {
    // Turm-Generator: kleiner Mast mit Lüfterring + eine Panel-Zelle
    const mast = mesh('Mast', new THREE.CylinderGeometry(0.09, 0.13, 3.4, 8), rust);
    mast.position.y = 1.7;
    const housing = mesh('Gehaeuse', new THREE.CylinderGeometry(0.42, 0.42, 0.8, 10), boxMetal);
    housing.position.y = 3.0;
    housing.rotation.x = Math.PI / 2;
    const ring = mesh('Luefterring', new THREE.TorusGeometry(0.4, 0.04, 6, 14), frame);
    ring.position.set(0, 3.0, 0.42);
    const blades = mesh('Luefter', new THREE.BoxGeometry(0.62, 0.08, 0.02), frame);
    blades.position.set(0, 3.0, 0.44);
    blades.rotation.z = range(0, Math.PI);
    panelUnit(0, 0.9, 1.0, 1.6, 0.9);
    legPair(-0.6, 1.35, 0.65, 0.55, 1.2);
    legPair(0.6, 1.35, 0.65, 0.55, 1.2);
    mesh('Fundament', new THREE.BoxGeometry(0.5, 0.25, 0.5), frame).position.y = 0.12;
  }

  group.updateMatrixWorld(true);
  return group;
}