import * as THREE from 'three';

// Signalampel – Set-Dressing für Rücklauf. Pfosten 2.6 m, Kopf mit zwei
// Lampen (rot oben, grün unten), Variante bestimmt den aktiven Strahl.
// a: Rot aktiv; b: Grün aktiv; c: beide gedimmt (Aus-Form).
export function createSignalampel(variant = 'a') {
  const key = String(variant);
  const group = new THREE.Group();
  group.name = 'Signalampel_' + key;

  const size = 128;
  function matTex(name, color, stain, roughness, metalness) {
    const px = new Uint8Array(size * size * 4);
    const base = new THREE.Color(color);
    const st = new THREE.Color(stain);
    for (let y = 0; y < size; y++) {
      for (let x = 0; x < size; x++) {
        const u = x / size, v = y / size;
        const grain = hash(43 ^ (Math.floor(v * 22) * size + Math.floor(u * 5)));
        const blotch = hash(101 ^ (Math.floor(v * 6) * size + Math.floor(u * 6)));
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
  function hash(n) {
    n = Math.imul(n ^ (n >>> 16), 0x7feb352d);
    n = Math.imul(n ^ (n >>> 15), 0x846ca68b);
    return ((n ^ (n >>> 16)) >>> 0) / 4294967296;
  }

  const steel = matTex('Ampel_Stahl', 0x4c545c, 0x38342e, 0.65, 0.55);
  const housing = matTex('Ampel_Gehaeuse', 0x2e343a, 0x1e2226, 0.7, 0.3);
  const redOn = new THREE.MeshStandardMaterial({
    name: 'Lampe_Rot', color: 0x7e1d15, roughness: 0.3,
    emissive: 0xff3524, emissiveIntensity: key === 'a' ? 2.2 : 0.12,
  });
  const redOff = new THREE.MeshStandardMaterial({
    name: 'Lampe_Rot_aus', color: 0x57231d, roughness: 0.5,
    emissive: 0x2a0c08, emissiveIntensity: 0.3,
  });
  const greenOn = new THREE.MeshStandardMaterial({
    name: 'Lampe_Gruen', color: 0x1d5e2a, roughness: 0.3,
    emissive: 0x37e05a, emissiveIntensity: key === 'b' ? 2.2 : 0.12,
  });
  const greenOff = new THREE.MeshStandardMaterial({
    name: 'Lampe_Gruen_aus', color: 0x1e4a28, roughness: 0.5,
    emissive: 0x0c2a12, emissiveIntensity: 0.3,
  });

  function mesh(name, geo, m) {
    const o = new THREE.Mesh(geo, m);
    o.name = name;
    o.castShadow = true;
    o.receiveShadow = true;
    group.add(o);
    return o;
  }

  const POST_H = 2.6;
  mesh('Sockel', new THREE.BoxGeometry(0.4, 0.15, 0.4), steel).position.y = 0.075;
  const post = mesh('Pfosten', new THREE.CylinderGeometry(0.07, 0.09, POST_H, 8), steel);
  post.position.y = POST_H / 2 + 0.1;

  // Kopf: Kasten mit zwei Lampen (rot über grün), Visiere
  const headY = POST_H - 0.25;
  const head = mesh('Ampelkopf', new THREE.BoxGeometry(0.42, 0.95, 0.34), housing);
  head.position.y = headY;
  mesh('Kopfdeckel', new THREE.BoxGeometry(0.48, 0.06, 0.4), steel).position.y = headY + 0.5;

  const lensGeo = new THREE.CylinderGeometry(0.13, 0.13, 0.06, 14);
  const hoodGeo = new THREE.CylinderGeometry(0.16, 0.14, 0.14, 14, 1, true);
  function lamp(m, y) {
    const l = mesh('Linse', lensGeo, m);
    l.rotation.x = Math.PI / 2;
    l.position.set(0, y, 0.18);
    const hood = mesh('Visier', hoodGeo, housing);
    hood.rotation.x = Math.PI / 2;
    hood.position.set(0, y + 0.03, 0.14);
  }
  lamp(key === 'a' ? redOn : redOff, headY + 0.22);
  lamp(key === 'c' ? greenOff : greenOn, headY - 0.22);

  // Nummeriertafel (Andeutung): kleines dunkles Feld
  const plate = mesh('Typenschild', new THREE.BoxGeometry(0.2, 0.12, 0.02), steel);
  plate.position.set(0, headY - 0.62, 0.12);

  group.updateMatrixWorld(true);
  return group;
}