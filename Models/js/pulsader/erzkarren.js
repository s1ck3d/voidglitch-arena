// pulsader-ore-cart.js
// Set-Dressing/Erzählstück: Erzkarren auf kurzem Gleisstück (1,7 × 1,05 ×
// 0,9 m) mit Schieferbrocken und glimmenden Erzsplittern.
// Variante a: Wagen aufrecht auf Schienen; Variante b: gekippter Wagen mit
// ausgelaufenem Erzhaufen und loser Radscheibe.
import * as THREE from 'three';

export function createOreCart(variant = 'a') {
  const kind = variant === 'b' ? 'b' : 'a';
  const g = new THREE.Group();
  g.name = `Pulsader_Erzkarren_${kind}`;

  const graphite = new THREE.MeshStandardMaterial({ color: 0x303139, roughness: 0.72, metalness: 0.3, flatShading: true });
  graphite.name = 'Erzkarren_Graphit';
  const dark = new THREE.MeshStandardMaterial({ color: 0x17171d, roughness: 0.84, metalness: 0.2, flatShading: true });
  dark.name = 'Erzkarren_Dunkel';
  const steel = new THREE.MeshStandardMaterial({ color: 0x555b66, roughness: 0.4, metalness: 0.7 });
  steel.name = 'Erzkarren_Stahl';
  const blackberry = new THREE.MeshStandardMaterial({ color: 0x4c2941, roughness: 0.66, metalness: 0.2, flatShading: true });
  blackberry.name = 'Erzkarren_Brombeer';
  const ore = new THREE.MeshStandardMaterial({
    color: 0xa6da3a, emissive: 0xb2f72c, emissiveIntensity: 0.85, roughness: 0.32, metalness: 0.1, flatShading: true,
  });
  ore.name = 'Erzkarren_Erz';

  function add(name, geo, mat, x, y, z, parent) {
    const mesh = new THREE.Mesh(geo, mat);
    mesh.name = name;
    mesh.position.set(x, y, z);
    mesh.castShadow = mat !== ore;
    mesh.receiveShadow = true;
    (parent || g).add(mesh);
    return mesh;
  }

  function rock(name, x, y, z, r, mat, parent) {
    const m = add(name, new THREE.DodecahedronGeometry(r, 0), mat, x, y, z, parent);
    m.rotation.set(r * 7, r * 13, r * 5);
    m.scale.set(1, 0.78, 0.95);
    return m;
  }
  function shard(name, x, y, z, s, ry, rz, parent) {
    const m = add(name, new THREE.OctahedronGeometry(0.09), ore, x, y, z, parent);
    m.scale.set(s * 0.8, s * 2.1, s * 0.8);
    m.rotation.set(0.2, ry, rz);
    m.castShadow = false;
    return m;
  }

  if (kind === 'a') {
    // Kurzes Gleis: zwei Schienen, drei Schwellen.
    for (const s of [-1, 1]) add('Schiene_' + s, new THREE.BoxGeometry(1.9, 0.06, 0.07), steel, 0, 0.08, s * 0.3);
    for (const x of [-0.66, 0, 0.66]) add('Schwelle_' + x, new THREE.BoxGeometry(0.14, 0.05, 0.86), dark, x, 0.025, 0);

    // Wagen.
    const cart = new THREE.Group();
    cart.name = 'Wagen';
    g.add(cart);
    const tub = add('Mulde', new THREE.CylinderGeometry(0.74, 0.52, 0.56, 4), graphite, 0, 0.76, 0, cart);
    tub.rotation.y = Math.PI / 4;
    tub.scale.set(1.0, 1, 0.64);
    add('Muldenrand', new THREE.BoxGeometry(1.06, 0.06, 0.68), blackberry, 0, 1.04, 0, cart);
    add('Muldenband', new THREE.BoxGeometry(0.92, 0.05, 0.58), steel, 0, 0.70, 0, cart);
    for (const sx of [-1, 1]) {
      add('Achse_' + sx, new THREE.CylinderGeometry(0.032, 0.032, 0.70, 8), steel, sx * 0.42, 0.25, 0, cart).rotation.x = Math.PI / 2;
      for (const sz of [-1, 1]) {
        add('Rad_' + sx + '_' + sz, new THREE.CylinderGeometry(0.16, 0.16, 0.06, 12), steel, sx * 0.42, 0.24, sz * 0.3, cart).rotation.x = Math.PI / 2;
        add('Radkranz_' + sx + '_' + sz, new THREE.TorusGeometry(0.16, 0.028, 5, 12), dark, sx * 0.42, 0.24, sz * 0.335, cart);
        add('Radnabe_' + sx + '_' + sz, new THREE.CylinderGeometry(0.05, 0.05, 0.075, 8), blackberry, sx * 0.42, 0.24, sz * 0.3, cart).rotation.x = Math.PI / 2;
      }
    }
    for (const sx of [-1, 1]) add('Kufenstuetze_' + sx, new THREE.BoxGeometry(0.07, 0.3, 0.5), dark, sx * 0.36, 0.42, 0, cart);
    // Ladung.
    rock('Brocken_1', -0.24, 1.06, 0.04, 0.19, dark, cart);
    rock('Brocken_2', 0.10, 1.08, -0.10, 0.17, graphite, cart);
    rock('Brocken_3', 0.30, 1.03, 0.12, 0.13, blackberry, cart);
    rock('Brocken_4', -0.04, 1.10, 0.16, 0.12, dark, cart);
    shard('Erz_1', 0.02, 1.26, -0.02, 1.05, 0.4, 0.3, cart);
    shard('Erz_2', -0.22, 1.21, 0.13, 0.8, 1.3, -0.5, cart);
    shard('Erz_3', 0.24, 1.18, -0.14, 0.7, 2.1, 0.6, cart);
  } else {
    // Gekippter Wagen: gebrochenes Gleis, Mulde auf der Seite, Erdhaufen.
    add('Schiene_gebrochen', new THREE.BoxGeometry(1.1, 0.06, 0.07), steel, -0.45, 0.09, 0.34).rotation.z = 0.06;
    add('Schiene_kurz', new THREE.BoxGeometry(0.62, 0.06, 0.07), steel, 0.52, 0.06, 0.30);
    add('Schwelle_0', new THREE.BoxGeometry(0.14, 0.05, 0.86), dark, -0.6, 0.025, 0);
    add('Schwelle_1', new THREE.BoxGeometry(0.14, 0.05, 0.86), dark, 0.05, 0.025, 0.04).rotation.y = 0.12;

    const cart = new THREE.Group();
    cart.name = 'GekippterWagen';
    cart.position.set(-0.2, 0.30, -0.02);
    cart.rotation.set(0.1, 0.22, 1.28);
    g.add(cart);
    const tub = add('Mulde', new THREE.CylinderGeometry(0.74, 0.52, 0.56, 4), graphite, 0, 0.86, 0, cart);
    tub.rotation.y = Math.PI / 4;
    tub.scale.set(1.0, 1, 0.64);
    add('Muldenrand', new THREE.BoxGeometry(1.06, 0.06, 0.68), blackberry, 0, 1.14, 0, cart);
    add('Muldenband', new THREE.BoxGeometry(0.92, 0.05, 0.58), steel, 0, 0.80, 0, cart);
    for (const sz of [-1, 1]) {
      add('Rad_' + sz, new THREE.CylinderGeometry(0.16, 0.16, 0.06, 12), steel, 0.42, 0.2, sz * 0.3, cart).rotation.x = Math.PI / 2;
    }
    add('Achse', new THREE.CylinderGeometry(0.032, 0.032, 0.70, 8), steel, 0.42, 0.2, 0, cart).rotation.x = Math.PI / 2;

    // Ausgelaufenes Erz.
    add('Erzhaufen', new THREE.ConeGeometry(0.46, 0.34, 8), blackberry, 0.52, 0.16, 0.06);
    rock('Brocken_1', 0.48, 0.30, 0.02, 0.17, dark);
    rock('Brocken_2', 0.70, 0.22, 0.18, 0.13, graphite);
    rock('Brocken_3', 0.28, 0.20, 0.22, 0.12, dark);
    rock('Brocken_4', 0.62, 0.16, -0.2, 0.11, blackberry);
    shard('Erz_1', 0.50, 0.46, 0.04, 1.15, 0.3, 0.25);
    shard('Erz_2', 0.72, 0.34, 0.16, 0.85, 1.2, -0.5);
    shard('Erz_3', 0.30, 0.32, 0.20, 0.8, 2.0, 0.55);
    // Lose Radscheibe lehnt am Gleis.
    const disc = add('LosesRad', new THREE.CylinderGeometry(0.16, 0.16, 0.06, 12), steel, -0.72, 0.17, 0.36);
    disc.rotation.set(0.15, 0.4, Math.PI / 2 - 0.22);
  }

  g.userData.pulse = [{ mat: ore, base: 0.85, amp: 0.24, speed: 1.6, phase: kind === 'a' ? 0.4 : 1.7 }];
  return g;
}
