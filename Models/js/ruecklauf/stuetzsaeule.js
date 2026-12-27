import * as THREE from 'three';

// Stützsäule – Set-Dressing für Rücklauf. Halle-Säule vom Boden bis zur
// Deckenschale (y 11.55), footprint ~0.9 × 0.9. Variante a: gegliederte
// Basler Stele mit Ring und Kopf; b: schlanke Stahl-Stütze mit Niete-
// Andeutung; c: Betonsäule mit Sockelplatte und Kabelrinne.
export function createStuetzsaeule(variant = 'a') {
  const key = String(variant);
  const group = new THREE.Group();
  group.name = 'Stuetzsaeule_' + key;

  const DECKE_Y = 11.55;

  let seed = 91051;
  for (let i = 0; i < key.length; i++) seed = Math.imul(seed ^ key.charCodeAt(i), 16777619);
  function hash(n) {
    n = Math.imul(n ^ (n >>> 16), 0x7feb352d);
    n = Math.imul(n ^ (n >>> 15), 0x846ca68b);
    return ((n ^ (n >>> 16)) >>> 0) / 4294967296;
  }

  const size = 128;
  function matTex(name, color, stain, roughness, metalness) {
    const px = new Uint8Array(size * size * 4);
    const base = new THREE.Color(color);
    const st = new THREE.Color(stain);
    for (let y = 0; y < size; y++) {
      for (let x = 0; x < size; x++) {
        const u = x / size, v = y / size;
        const grain = hash(31 ^ (Math.floor(v * 26) * size + Math.floor(u * 6)));
        const blotch = hash(93 ^ (Math.floor(v * 7) * size + Math.floor(u * 7)));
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
  const stoneDark = matTex('Saeule_Stein_Dunkel', 0x6f6a5e, 0x4a463e, 0.92, 0);
  const steel = matTex('Saeule_Stahl', 0x5a646e, 0x3c3a36, 0.65, 0.55);
  const concrete = matTex('Saeule_Beton', 0x9a9484, 0x625e54, 0.95, 0);
  const brass = matTex('Saeule_Messing', 0xb08a3e, 0x5c4526, 0.55, 0.65);

  function mesh(name, geo, m) {
    const o = new THREE.Mesh(geo, m);
    o.name = name;
    o.castShadow = true;
    o.receiveShadow = true;
    group.add(o);
    return o;
  }

  const H = DECKE_Y;

  if (key === 'a') {
    mesh('Sockel', new THREE.BoxGeometry(0.9, 0.5, 0.9), stoneDark).position.y = 0.25;
    const shaft = mesh('Schaft', new THREE.CylinderGeometry(0.28, 0.34, H - 1.4, 10), stone);
    shaft.position.y = 0.5 + (H - 1.4) / 2;
    for (const y of [1.2, 4.2, 7.2, H - 1.6]) {
      const ring = mesh('Ring', new THREE.TorusGeometry(0.32, 0.04, 6, 14), stoneDark);
      ring.rotation.x = Math.PI / 2;
      ring.position.y = y;
    }
    mesh('Kapkappe', new THREE.BoxGeometry(0.8, 0.35, 0.8), stone).position.y = H - 0.72;
    mesh('Kopfplatte', new THREE.BoxGeometry(0.9, 0.2, 0.9), stoneDark).position.y = H - 0.45;
    const band = mesh('Zierband', new THREE.TorusGeometry(0.35, 0.03, 6, 14), brass);
    band.rotation.x = Math.PI / 2;
    band.position.y = 0.62;
  } else if (key === 'b') {
    // Stahl-Stützprofil: I-förmig angedeutet
    mesh('Basisplatte', new THREE.BoxGeometry(0.7, 0.08, 0.7), steel).position.y = 0.04;
    const web = mesh('Steg', new THREE.BoxGeometry(0.08, H - 0.16, 0.34), steel);
    web.position.y = H / 2;
    for (const sx of [-0.18, 0.18]) {
      const flange = mesh('Flansch', new THREE.BoxGeometry(0.05, H - 0.16, 0.4), steel);
      flange.position.set(sx, H / 2, 0);
    }
    // Nietreihen andeutung: kleine Kugeln
    const rivetGeo = new THREE.SphereGeometry(0.025, 5, 4);
    for (let y = 0.8; y < H - 0.5; y += 1.4) {
      for (const sx of [-0.21, 0.21]) {
        const rivet = mesh('Niete', rivetGeo, steel);
        rivet.position.set(sx, y, 0.21);
        rivet.castShadow = false;
      }
    }
    mesh('Kopfplatte', new THREE.BoxGeometry(0.6, 0.16, 0.6), steel).position.y = H - 0.08;
  } else {
    mesh('Sockelplatte', new THREE.BoxGeometry(0.9, 0.3, 0.9), concrete).position.y = 0.15;
    const shaft = mesh('Schaft', new THREE.BoxGeometry(0.42, H - 0.6, 0.42), concrete);
    shaft.position.y = 0.3 + (H - 0.6) / 2;
    // Kabelrinne an der Schmalseite
    const channel = mesh('Kabelrinne', new THREE.BoxGeometry(0.1, H - 0.8, 0.08), steel);
    channel.position.set(0.26, 0.3 + (H - 0.6) / 2, 0);
    for (let y = 1.0; y < H - 1; y += 2.2) {
      const clamp = mesh('Schelle', new THREE.BoxGeometry(0.14, 0.05, 0.12), steel);
      clamp.position.set(0.26, y, 0);
    }
    mesh('Kopfblock', new THREE.BoxGeometry(0.7, 0.3, 0.7), concrete).position.y = H - 0.15;
  }

  group.updateMatrixWorld(true);
  return group;
}