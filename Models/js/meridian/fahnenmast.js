import * as THREE from 'three';

// Fahnenmast – Set-Dressing für Fernmaß. 6-m-Mast mit teamfarbiger Fahne.
// Variante a: Saphir-Banner (West); b: Safran-Banner (Ost); c: zweischnittige
// Doppelhissetappe mit beiden Teamfarben. Fahne statisch geformt (Welle).
export function createFahnenmast(variant = 'a') {
  const key = String(variant);
  const group = new THREE.Group();
  group.name = 'Fahnenmast_' + key;

  let seed = 47331;
  for (let i = 0; i < key.length; i++) seed = Math.imul(seed ^ key.charCodeAt(i), 16777619);
  function hash(n) {
    n = Math.imul(n ^ (n >>> 16), 0x7feb352d);
    n = Math.imul(n ^ (n >>> 15), 0x846ca68b);
    return ((n ^ (n >>> 16)) >>> 0) / 4294967296;
  }

  const MAST_H = 6.0;

  const steel = new THREE.MeshStandardMaterial({ name: 'Mast_Stahl', color: 0x6a737c, roughness: 0.55, metalness: 0.6 });
  const brass = new THREE.MeshStandardMaterial({ name: 'Mast_Messing', color: 0xb08a3e, roughness: 0.4, metalness: 0.75 });
  const sapphire = new THREE.MeshStandardMaterial({
    name: 'Fahne_Saphir', color: 0x3562FF, roughness: 0.85, metalness: 0, side: THREE.DoubleSide,
  });
  const saffron = new THREE.MeshStandardMaterial({
    name: 'Fahne_Safran', color: 0xFFBD38, roughness: 0.85, metalness: 0, side: THREE.DoubleSide,
  });
  const ivory = new THREE.MeshStandardMaterial({
    name: 'Fahne_Ivory', color: 0xe8e2d2, roughness: 0.9, metalness: 0, side: THREE.DoubleSide,
  });

  function mesh(name, geo, m) {
    const o = new THREE.Mesh(geo, m);
    o.name = name;
    o.castShadow = true;
    o.receiveShadow = true;
    group.add(o);
    return o;
  }

  mesh('Fundament', new THREE.CylinderGeometry(0.35, 0.45, 0.35, 8), steel).position.y = 0.175;
  const mast = mesh('Mast', new THREE.CylinderGeometry(0.055, 0.09, MAST_H, 8), steel);
  mast.position.y = MAST_H / 2 + 0.3;
  mesh('Schlusskappe', new THREE.SphereGeometry(0.1, 8, 6), brass).position.y = MAST_H + 0.35;
  // Wanten zu drei Bodenankern
  for (let i = 0; i < 3; i++) {
    const a = (i / 3) * Math.PI * 2 + 0.5;
    const anchor = mesh('Verankerung', new THREE.CylinderGeometry(0.05, 0.05, 0.4, 6), brass);
    anchor.position.set(Math.cos(a) * 1.1, 0.2, Math.sin(a) * 1.1);
    const stay = mesh('Wante', new THREE.CylinderGeometry(0.012, 0.012, 2.2, 4), steel);
    stay.position.set(Math.cos(a) * 0.55, MAST_H * 0.45, Math.sin(a) * 0.55);
    stay.rotation.z = Math.cos(a) * 0.42;
    stay.rotation.x = -Math.sin(a) * 0.42;
  }

  function flag(w, h, m, phase) {
    const geo = new THREE.PlaneGeometry(w, h, 12, 8);
    const pos = geo.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i), y = pos.getY(i);
      const t = (x + w / 2) / w; // 0 am Mast, 1 an der Spitze
      const wave = Math.sin(t * 6 + phase) * 0.14 * (0.25 + t);
      pos.setZ(i, wave);
      // leichte Einrollung an der freien Seite
      pos.setY(i, y - t * t * 0.1);
    }
    geo.computeVertexNormals();
    const f = new THREE.Mesh(geo, m);
    f.position.set(w / 2 + 0.06, MAST_H - 0.35 - h / 2, 0);
    f.castShadow = true;
    f.receiveShadow = false;
    group.add(f);
    return f;
  }

  if (key === 'a') {
    flag(2.0, 1.2, sapphire, 0.8);
  } else if (key === 'b') {
    flag(2.0, 1.2, saffron, 2.1);
  } else {
    // Doppelbanner: saphir vorn, safran seitlich versetzt
    flag(1.8, 1.05, sapphire, 0.5);
    const f2 = flag(1.8, 1.05, saffron, 2.6);
    f2.position.y -= 1.25;
    const divider = mesh('Trennbord', new THREE.BoxGeometry(1.9, 0.08, 0.03), ivory);
    divider.position.set(1.0, MAST_H - 1.75, 0);
  }

  group.updateMatrixWorld(true);
  return group;
}