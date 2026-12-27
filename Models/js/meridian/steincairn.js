import * as THREE from 'three';

// Steincairn – Set-Dressing und niedrige Deckung für Fernmaß. Geschichteter
// Cairn H ~0.9, Footprint ~0.7. Variante a: fünf Steine, stabil;
// b: sechs Steine, höherer Stapel mit Deckplatte; c: drei Steine plus
// liegendem Stein (niedrige Deckung).
export function createSteincairn(variant = 'a') {
  const key = String(variant);
  const group = new THREE.Group();
  group.name = 'Steincairn_' + key;

  let seed = 19831;
  for (let i = 0; i < key.length; i++) seed = Math.imul(seed ^ key.charCodeAt(i), 16777619);
  function hash(n) {
    n = Math.imul(n ^ (n >>> 16), 0x7feb352d);
    n = Math.imul(n ^ (n >>> 15), 0x846ca68b);
    return ((n ^ (n >>> 16)) >>> 0) / 4294967296;
  }
  let idx = 0;
  const rnd = () => hash(seed + ++idx);
  const range = (a, b) => a + (b - a) * rnd();

  const stoneMats = [
    new THREE.MeshStandardMaterial({ name: 'Cairn_Stein_A', color: 0x8d8577, roughness: 0.95 }),
    new THREE.MeshStandardMaterial({ name: 'Cairn_Stein_B', color: 0x6f6a5e, roughness: 0.96 }),
    new THREE.MeshStandardMaterial({ name: 'Cairn_Stein_C', color: 0xa7a190, roughness: 0.93 }),
  ];

  function mesh(name, geo, m) {
    const o = new THREE.Mesh(geo, m);
    o.name = name;
    o.castShadow = true;
    o.receiveShadow = true;
    group.add(o);
    return o;
  }

  // Steine: leicht verformte Dodekaeder/Oktaeder, flach gedrückt
  function stone(x, y, z, r, sy, mi) {
    const geo = rnd() > 0.5
      ? new THREE.DodecahedronGeometry(r, 0)
      : new THREE.IcosahedronGeometry(r, 0);
    const s = mesh('Cairnstein', geo, stoneMats[mi % 3]);
    s.position.set(x, y, z);
    s.scale.set(1, sy, 1);
    s.rotation.set(range(0, Math.PI), range(0, Math.PI), range(0, Math.PI));
    return s;
  }

  function cairn(count, baseR) {
    let y = 0;
    const heights = [];
    for (let i = 0; i < count; i++) {
      const r = baseR * (1 - i / (count + 1.5)) * range(0.85, 1.1);
      const sy = range(0.55, 0.75);
      const h = r * sy * 1.6;
      y += h * 0.62;
      stone(range(-0.04, 0.04), y, range(-0.04, 0.04), r, sy, i);
      heights.push({ y, h, r });
    }
    return heights;
  }

  if (key === 'a') {
    cairn(5, 0.34);
  } else if (key === 'b') {
    cairn(6, 0.36);
    // Deckplatte
    const cap = mesh('Deckplatte', new THREE.BoxGeometry(0.5, 0.09, 0.42), stoneMats[2]);
    cap.position.y = 1.02;
    cap.rotation.y = 0.4;
    cap.rotation.z = 0.05;
  } else {
    // Niedrige Deckung: drei Steine + einer dahinter liegend
    cairn(3, 0.4);
    const lie = stone(0.55, 0.18, 0.25, 0.3, 0.55, 1);
    lie.rotation.z = Math.PI / 2 - 0.1;
    lie.position.y = 0.18;
  }

  group.updateMatrixWorld(true);
  return group;
}