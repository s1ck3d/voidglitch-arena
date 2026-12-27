import * as THREE from 'three';

// Windfahne – Set-Dressing für Fernmaß. Mast 8 m mit Richtungs-Windfahne.
// Variante a: azurith-blauer Doppel-Pfeil (Wetterhahn); b: zenit-goldener
// Schild mit Stern; c: Banner-Fahne im Wind (statisch geformt).
export function createWindfahne(variant = 'a') {
  const key = String(variant);
  const group = new THREE.Group();
  group.name = 'Windfahne_' + key;

  let seed = 28499;
  for (let i = 0; i < key.length; i++) seed = Math.imul(seed ^ key.charCodeAt(i), 16777619);
  function hash(n) {
    n = Math.imul(n ^ (n >>> 16), 0x7feb352d);
    n = Math.imul(n ^ (n >>> 15), 0x846ca68b);
    return ((n ^ (n >>> 16)) >>> 0) / 4294967296;
  }
  let idx = 0;
  const rnd = () => hash(seed + ++idx);
  const range = (a, b) => a + (b - a) * rnd();

  const MAST_H = 8.0;

  const steel = new THREE.MeshStandardMaterial({ name: 'Mast_Stahl', color: 0x6a737c, roughness: 0.55, metalness: 0.6 });
  const brass = new THREE.MeshStandardMaterial({ name: 'Windfahne_Messing', color: 0xb08a3e, roughness: 0.4, metalness: 0.75 });
  const azurith = new THREE.MeshStandardMaterial({ name: 'Azurith', color: 0x2e5f9e, roughness: 0.5, metalness: 0.35 });
  const zenithGold = new THREE.MeshStandardMaterial({ name: 'Zenit_Gold', color: 0xd4af5a, roughness: 0.35, metalness: 0.8 });
  const bannerMat = new THREE.MeshStandardMaterial({
    name: 'Banner_Zenit', color: 0xe6f2ff, roughness: 0.85, metalness: 0,
    side: THREE.DoubleSide,
  });
  const bannerStripe = new THREE.MeshStandardMaterial({
    name: 'Banner_Streifen', color: 0x3562ff, roughness: 0.85, metalness: 0,
    side: THREE.DoubleSide,
  });

  function mesh(name, geo, m) {
    const o = new THREE.Mesh(geo, m);
    o.name = name;
    o.castShadow = true;
    o.receiveShadow = true;
    group.add(o);
    return o;
  }

  // Mast mit Spitze und Querarm
  mesh('Fundament', new THREE.CylinderGeometry(0.3, 0.4, 0.3, 8), steel).position.y = 0.15;
  const mast = mesh('Mast', new THREE.CylinderGeometry(0.06, 0.1, MAST_H, 8), steel);
  mast.position.y = MAST_H / 2 + 0.2;
  mesh('Mastspize', new THREE.ConeGeometry(0.08, 0.35, 8), brass).position.y = MAST_H + 0.35;
  const armY = MAST_H - 0.6;
  const arm = mesh('Querarm', new THREE.CylinderGeometry(0.03, 0.03, 1.4, 6), steel);
  arm.rotation.z = Math.PI / 2;
  arm.position.y = armY;

  if (key === 'a') {
    // Wetterhahn: Doppel-Pfeil in Azurith, frei drehbar an einem Stift
    mesh('Drehstift', new THREE.CylinderGeometry(0.02, 0.02, 0.5, 6), brass).position.y = MAST_H + 0.6;
    const cock = new THREE.Group();
    cock.position.y = MAST_H + 0.75;
    cock.rotation.y = range(-0.5, 0.5);
    const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 1.1, 6), azurith);
    shaft.rotation.z = Math.PI / 2;
    cock.add(shaft);
    const headPfeil = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.3, 4), azurith);
    headPfeil.rotation.z = -Math.PI / 2;
    headPfeil.position.x = 0.68;
    headPfeil.castShadow = true;
    cock.add(headPfeil);
    const tail = new THREE.Mesh(new THREE.ConeGeometry(0.14, 0.26, 3), azurith);
    tail.rotation.z = Math.PI / 2;
    tail.scale.z = 0.25;
    tail.position.x = -0.6;
    tail.castShadow = true;
    cock.add(tail);
    const ball = new THREE.Mesh(new THREE.SphereGeometry(0.07, 8, 6), brass);
    cock.add(ball);
    group.add(cock);
  } else if (key === 'b') {
    // Schild mit Stern am Querarm
    const shield = new THREE.Group();
    shield.position.set(0.7, armY - 0.55, 0);
    const plate = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.42, 0.05, 6), zenithGold);
    plate.rotation.x = Math.PI / 2;
    plate.castShadow = true;
    shield.add(plate);
    // Stern: fünf zugespitzte Kiele
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * Math.PI * 2 - Math.PI / 2;
      const point = new THREE.Mesh(new THREE.ConeGeometry(0.09, 0.3, 4), brass);
      point.position.set(Math.cos(a) * 0.2, Math.sin(a) * 0.2, 0.04);
      point.rotation.z = a - Math.PI / 2;
      shield.add(point);
    }
    const hub = new THREE.Mesh(new THREE.SphereGeometry(0.08, 8, 6), brass);
    hub.position.z = 0.05;
    shield.add(hub);
    group.add(shield);
    // Haken
    const hook = new THREE.Mesh(new THREE.TorusGeometry(0.08, 0.02, 5, 8, Math.PI), brass);
    hook.position.set(0.7, armY - 0.08, 0);
    hook.rotation.x = Math.PI / 2;
    group.add(hook);
  } else {
    // Banner: wellige Fahne statisch geformt, hängt vom Querarm
    const W = 1.6, H = 2.6;
    const geo = new THREE.PlaneGeometry(W, H, 10, 12);
    const pos = geo.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i), y = pos.getY(i);
      const wave = Math.sin(x * 3.2 + y * 1.5) * 0.12 * (0.4 + Math.abs(x) / (W / 2) * 0.6);
      pos.setZ(i, wave);
    }
    geo.computeVertexNormals();
    const banner = new THREE.Mesh(geo, bannerMat);
    banner.position.set(0, armY - H / 2 - 0.15, 0);
    banner.castShadow = true;
    group.add(banner);
    // Streifenband am unteren Rand
    const stripe = new THREE.Mesh(new THREE.BoxGeometry(W, 0.22, 0.02), bannerStripe);
    stripe.position.set(0, armY - H - 0.05, 0);
    group.add(stripe);
    // Querstange
    const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, W + 0.2, 6), brass);
    bar.rotation.z = Math.PI / 2;
    bar.position.set(0, armY - 0.12, 0);
    group.add(bar);
  }

  group.updateMatrixWorld(true);
  return group;
}