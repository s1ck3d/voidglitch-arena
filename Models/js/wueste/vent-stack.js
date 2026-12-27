import * as THREE from 'three';

// Lüftungsrohr – Set-Dressing für Desert Wasteland.
// Variante a: Einzelrohr r0.35 h3.0 mit Pilzkappe;
// b: Doppelrohr unterschiedlicher Höhe + Querverband;
// c: niedriger Schacht mit Gitterhaube (Bodendüse).
export function createVentStack(variant = 'a') {
  const key = String(variant);
  const group = new THREE.Group();
  group.name = 'VentStack_' + key;

  let seed = 71429;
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
        const grain = hash(37 ^ (Math.floor(v * 26) * size + Math.floor(u * 5)));
        const blotch = hash(97 ^ (Math.floor(v * 6) * size + Math.floor(u * 6)));
        const wear = Math.min(1, Math.max(0, grain * 0.5 + blotch * 0.55 - 0.35));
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

  const pipe = matTex('Rohr_Blech', 0x7d8a8c, 0x5c4a34, 0.7, 0.5);
  const pipeRust = matTex('Rohr_Rostig', 0x8f5a38, 0x4a3424, 0.85, 0.35);
  const capMat = matTex('Kappe_Blech', 0x6f7d80, 0x4c3c2c, 0.75, 0.5);
  const grate = matTex('Gitter_Eisen', 0x4c4a46, 0x3a2e24, 0.8, 0.55);
  const concrete = matTex('Fundament_Beton', 0xa7a190, 0x66625a, 0.95, 0);

  function mesh(name, geo, m) {
    const o = new THREE.Mesh(geo, m);
    o.name = name;
    o.castShadow = true;
    o.receiveShadow = true;
    group.add(o);
    return o;
  }

  function stack(x, z, h, r, m) {
    const s = mesh('Rohr', new THREE.CylinderGeometry(r, r * 1.08, h, 10, 1, true), m);
    s.position.set(x, h / 2, z);
    // Kappe: Trichter über dem Rohr, von 4 Streben getragen
    const cap = mesh('Kappe', new THREE.ConeGeometry(r * 1.5, r * 1.2, 10, 1, true), capMat);
    cap.position.set(x, h + r * 0.75, z);
    const strutGeo = new THREE.CylinderGeometry(r * 0.05, r * 0.05, r * 1.1, 4);
    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * Math.PI * 2 + Math.PI / 4;
      const st = mesh('Kappenstrebe', strutGeo, grate);
      st.position.set(x + Math.cos(a) * r * 0.85, h + r * 0.25, z + Math.sin(a) * r * 0.85);
    }
    // Flansche
    for (const fy of [h * 0.33, h * 0.66]) {
      const fl = mesh('Flansch', new THREE.TorusGeometry(r * 1.06, r * 0.06, 5, 12), m);
      fl.rotation.x = Math.PI / 2;
      fl.position.set(x, fy, z);
    }
    return s;
  }

  if (key === 'a') {
    mesh('Sockel', new THREE.BoxGeometry(1.0, 0.3, 1.0), concrete).position.y = 0.15;
    stack(0, 0, 3.0, 0.35, pipe);
  } else if (key === 'b') {
    mesh('Sockel', new THREE.BoxGeometry(1.7, 0.3, 0.9), concrete).position.set(0, 0.15, 0);
    stack(-0.42, 0, 2.6, 0.3, pipeRust);
    stack(0.42, 0, 3.3, 0.34, pipe);
    const brace = mesh('Querverband', new THREE.BoxGeometry(0.05, 0.05, 0.6), grate);
    brace.position.set(0, 1.6, 0);
  } else {
    // Bodenschacht
    const box = mesh('Schacht', new THREE.BoxGeometry(1.1, 0.5, 1.1), concrete);
    box.position.y = 0.25;
    const lid = mesh('Gitterdeckel', new THREE.CylinderGeometry(0.52, 0.52, 0.12, 12), grate);
    lid.position.y = 0.56;
    for (let i = 0; i < 5; i++) {
      const bar = mesh('Gitterstab', new THREE.BoxGeometry(1.0, 0.04, 0.05), grate);
      bar.position.set(0, 0.63, -0.4 + i * 0.2);
    }
    const stub = mesh('Stumpf', new THREE.CylinderGeometry(0.16, 0.2, 0.9, 8), pipeRust);
    stub.position.set(0.42, 0.75, 0.42);
  }

  group.updateMatrixWorld(true);
  return group;
}