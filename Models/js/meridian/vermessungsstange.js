import * as THREE from 'three';

// Vermessungsstange (Roden) – Set-Dressing für Fernmaß. Rot/weiß gestreifte
// Meßstangen h 2.4, r 0.04, mit Griff und Spize. Variante a: drei Stangen
// in einem Büschel, schräg abgestützt; b: zwei Stangen + Messing-Bussole
// am Boden; c: einzelne Stange auf Stativ-Dorn.
export function createVermessungsstange(variant = 'a') {
  const key = String(variant);
  const group = new THREE.Group();
  group.name = 'Vermessungsstange_' + key;

  let seed = 66103;
  for (let i = 0; i < key.length; i++) seed = Math.imul(seed ^ key.charCodeAt(i), 16777619);
  function hash(n) {
    n = Math.imul(n ^ (n >>> 16), 0x7feb352d);
    n = Math.imul(n ^ (n >>> 15), 0x846ca68b);
    return ((n ^ (n >>> 16)) >>> 0) / 4294967296;
  }
  let idx = 0;
  const rnd = () => hash(seed + ++idx);
  const range = (a, b) => a + (b - a) * rnd();

  // Gestreifte Material-Textur: horizontale Bänder rot/weiß, 0.25-m-Raster
  const size = 128;
  const px = new Uint8Array(size * size * 4);
  const red = new THREE.Color(0xb03a2c);
  const white = new THREE.Color(0xe8e2d2);
  for (let y = 0; y < size; y++) {
    const v = 1 - y / size; // Textur v=0 unten
    const band = Math.floor(v * 2.4 / 0.25) % 2 === 0;
    const c = (band ? red : white).clone();
    const wear = hash(57 ^ Math.floor(v * 40));
    if (wear > 0.8) c.lerp(new THREE.Color(0x6e675a), 0.5);
    c.convertLinearToSRGB();
    for (let x = 0; x < size; x++) {
      const i = (y * size + x) * 4;
      px[i] = Math.round(c.r * 255); px[i + 1] = Math.round(c.g * 255);
      px[i + 2] = Math.round(c.b * 255); px[i + 3] = 255;
    }
  }
  const stripeTex = new THREE.DataTexture(px, size, size);
  stripeTex.name = 'Rod_Streifen_' + key;
  stripeTex.colorSpace = THREE.SRGBColorSpace;
  stripeTex.wrapS = stripeTex.wrapT = THREE.RepeatWrapping;
  stripeTex.magFilter = THREE.LinearFilter;
  stripeTex.minFilter = THREE.LinearMipmapLinearFilter;
  stripeTex.generateMipmaps = true;
  stripeTex.needsUpdate = true;
  const rodMat = new THREE.MeshStandardMaterial({ name: 'Rod', map: stripeTex, roughness: 0.8, metalness: 0 });

  const brass = new THREE.MeshStandardMaterial({ name: 'Messing', color: 0xb08a3e, roughness: 0.45, metalness: 0.7 });
  const wood = new THREE.MeshStandardMaterial({ name: 'Griff_Holz', color: 0x6e5638, roughness: 0.9, metalness: 0 });
  const steel = new THREE.MeshStandardMaterial({ name: 'Stahl', color: 0x5a646e, roughness: 0.6, metalness: 0.55 });

  function mesh(name, geo, m) {
    const o = new THREE.Mesh(geo, m);
    o.name = name;
    o.castShadow = true;
    o.receiveShadow = true;
    group.add(o);
    return o;
  }

  const ROD_H = 2.4;
  function rod(x, z, leanX, leanZ) {
    const g = new THREE.Group();
    g.position.set(x, 0, z);
    g.rotation.x = leanX;
    g.rotation.z = leanZ;
    const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.042, ROD_H, 8), rodMat);
    shaft.position.y = ROD_H / 2;
    shaft.castShadow = true; shaft.receiveShadow = true;
    g.add(shaft);
    const tip = new THREE.Mesh(new THREE.ConeGeometry(0.042, 0.12, 8), steel);
    tip.rotation.x = Math.PI;
    tip.position.y = 0.06;
    g.add(tip);
    const cap = new THREE.Mesh(new THREE.ConeGeometry(0.04, 0.1, 8), brass);
    cap.position.y = ROD_H + 0.05;
    g.add(cap);
    const handle = new THREE.Mesh(new THREE.TorusGeometry(0.06, 0.015, 5, 10), brass);
    handle.position.y = ROD_H * 0.55;
    g.add(handle);
    group.add(g);
    return g;
  }

  if (key === 'a') {
    // Drei Stangen, leicht gefächert
    rod(-0.22, 0.1, 0.12, 0.05);
    rod(0.02, -0.18, -0.06, -0.1);
    rod(0.24, 0.14, 0.09, 0.14);
    // Abstützung: quergelegtes Brett
    const plank = mesh('Abstützbrett', new THREE.BoxGeometry(1.0, 0.06, 0.18), wood);
    plank.position.set(0, 0.12, 0.3);
    plank.rotation.y = 0.3;
    plank.rotation.z = 0.06;
  } else if (key === 'b') {
    rod(-0.3, 0, 0.08, -0.04);
    rod(0.35, 0.15, -0.05, 0.1);
    // Bussole auf einem Kistchen
    const box = mesh('Kistchen', new THREE.BoxGeometry(0.5, 0.4, 0.5), wood);
    box.position.set(0.05, 0.2, -0.45);
    const compass = mesh('Bussole', new THREE.CylinderGeometry(0.14, 0.14, 0.07, 14), brass);
    compass.position.set(0.05, 0.44, -0.45);
    const face = mesh('Bussolenblatt', new THREE.CylinderGeometry(0.11, 0.11, 0.02, 14),
      new THREE.MeshStandardMaterial({ name: 'Bussolenblatt', color: 0xe8e2d2, roughness: 0.6 }));
    face.position.set(0.05, 0.485, -0.45);
    const needle = mesh('Bussolennadel', new THREE.BoxGeometry(0.16, 0.01, 0.02),
      new THREE.MeshStandardMaterial({ name: 'Nadel', color: 0xb03a2c, roughness: 0.5 }));
    needle.position.set(0.05, 0.5, -0.45);
    needle.rotation.y = 0.6;
  } else {
    // Einzelne Stange auf Dorn, senkrecht
    rod(0, 0, 0, 0);
    const spike = mesh('Dorn', new THREE.CylinderGeometry(0.02, 0.005, 0.4, 6), steel);
    spike.position.set(0, -0.13, 0);
    // Ankerstein als Auflage
    const stone = mesh('Auflage', new THREE.DodecahedronGeometry(0.22),
      new THREE.MeshStandardMaterial({ name: 'Stein', color: 0x8d8577, roughness: 0.95 }));
    stone.scale.y = 0.5;
    stone.position.set(0.12, 0.05, 0.08);
  }

  group.updateMatrixWorld(true);
  return group;
}