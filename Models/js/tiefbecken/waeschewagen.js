// tiefbecken-laundry-cart.js
import * as THREE from 'three';

// Wäschewagen für Level 9 „Tiefbecken“: Messinggestell mit vier Rollen,
// gefaltetem Handtuchstapel, gerollten Tüchern und Leinenbeutel.
// Außenmaß 1,15 × 1,22 × 0,62 m. Ursprung: unten mittig. Kollisionsfrei.
// Variante a: petrolfarbenes Tuch, Variante b: roséfarbenes Tuch.
export function createTiefbeckenLaundryCart(variant = 'a') {
  const isB = variant === 'b';
  const cart = new THREE.Group();
  cart.name = `Tiefbecken-Waeschewagen-${isB ? 'b' : 'a'}`;

  const std = (color, roughness, metalness = 0, flat = false, side = false) => {
    const m = new THREE.MeshStandardMaterial({ color, roughness, metalness, flatShading: flat });
    if (side) m.side = THREE.DoubleSide;
    return m;
  };
  const brass = std(0xc9a468, 0.36, 0.55);
  const rail = std(0x17474c, 0.42, 0.2);
  const shelf = std(0xf1e8d8, 0.8);
  const cream = std(0xfaf4e8, 0.92);
  const rose = std(0xcf8f8a, 0.9);
  const petrol = std(isB ? 0xcf8f8a : 0x1f555b, 0.9);
  const petrolDark = std(isB ? 0xb57a76 : 0x17474c, 0.9);
  const cream2 = std(0xebe0cc, 0.92);
  const rubber = std(0x23282a, 0.9);

  function add(mesh, x, y, z) {
    mesh.position.set(x, y, z);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    cart.add(mesh);
    return mesh;
  }

  // Gestell: 4 Pfosten + Querstreben
  const hx = 0.5, hz = 0.24, postH = 0.74;
  for (let sx = -1; sx <= 1; sx += 2) {
    for (let sz = -1; sz <= 1; sz += 2) {
      add(new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, postH, 8), rail), sx * hx, 0.16 + postH / 2, sz * hz);
    }
  }
  for (let sz = -1; sz <= 1; sz += 2) {
    add(new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 1.04, 8), rail), 0, 0.9, sz * hz).rotation.z = Math.PI / 2;
    add(new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 1.04, 8), rail), 0, 0.32, sz * hz).rotation.z = Math.PI / 2;
  }
  for (let sx = -1; sx <= 1; sx += 2) {
    add(new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.52, 8), rail), sx * hx, 0.9, 0).rotation.x = Math.PI / 2;
    add(new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.52, 8), rail), sx * hx, 0.32, 0).rotation.x = Math.PI / 2;
  }
  // Schubgriff (Messing)
  const handle = add(new THREE.Mesh(new THREE.TorusGeometry(0.1, 0.02, 6, 12, Math.PI), brass), 0, 0.92, 0.26);
  handle.rotation.y = Math.PI / 2;
  // Rollen
  for (let sx = -1; sx <= 1; sx += 2) {
    for (let sz = -1; sz <= 1; sz += 2) {
      const wheel = add(new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.075, 0.05, 10), rubber), sx * (hx - 0.04), 0.09, sz * hz);
      wheel.rotation.z = Math.PI / 2;
      const hub = add(new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.06, 8), brass), sx * (hx - 0.04), 0.09, sz * hz);
      hub.rotation.z = Math.PI / 2;
    }
  }

  // Untere Ablage + Wäschestapel
  add(new THREE.Mesh(new THREE.BoxGeometry(1.04, 0.035, 0.52), shelf), 0, 0.33, 0);
  // Obere Ablage (Wannenboden)
  add(new THREE.Mesh(new THREE.BoxGeometry(1.04, 0.035, 0.52), shelf), 0, 0.9, 0);

  // Handtuchstapel oben (5 Stück, wechselnde Farben)
  const palette = [cream, rose, cream2, petrol, cream];
  for (let i = 0; i < 5; i++) {
    const w = 0.42 - (i % 2) * 0.05;
    const t = add(new THREE.Mesh(new THREE.BoxGeometry(w, 0.065, 0.34 - (i % 3) * 0.02), palette[i]), -0.25 + (i % 2) * 0.025, 0.95 + i * 0.068, 0.02);
    t.rotation.y = (i % 2 === 0 ? 1 : -1) * 0.05;
    // Saumstreifen
    add(new THREE.Mesh(new THREE.BoxGeometry(w + 0.004, 0.02, 0.345), i % 2 === 0 ? petrolDark : rose), t.position.x, t.position.y + 0.012, 0.02).rotation.y = t.rotation.y;
  }
  // Gerollte Tücher oben rechts
  const rolls = [
    [0.28, 1.0, 0.08, 0.12, petrol],
    [0.42, 1.0, 0.06, 0.1, cream2],
    [0.31, 1.115, 0.0, 0.085, rose],
  ];
  for (const [x, y, z, r, mat] of rolls) {
    const roll = add(new THREE.Mesh(new THREE.CylinderGeometry(r, r, 0.36, 10), mat), x, y, z);
    roll.rotation.x = Math.PI / 2;
    roll.rotation.z = 0.3;
  }

  // Untere Ablage: Leinenbeutel + weiterer Stapel
  const bag = add(new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.24, 0.44, 10), cream2), -0.24, 0.57, 0);
  bag.scale.set(1.0, 1, 0.86);
  add(new THREE.Mesh(new THREE.TorusGeometry(0.17, 0.02, 6, 12), petrol), -0.24, 0.79, 0).rotation.x = Math.PI / 2;
  const bag2 = add(new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.19, 0.38, 10), isB ? cream : petrolDark), 0.26, 0.54, 0.02);
  bag2.scale.set(1.0, 1, 0.86);
  add(new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.1, 0.3), cream), 0.26, 0.79, 0.02);

  // Handtuch über der Querstange vorn
  const drape = add(new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.3, 0.02), cream), -0.05, 0.79, hz + 0.03);
  drape.rotation.x = 0.04;
  add(new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.04, 0.024), rose), -0.05, 0.66, hz + 0.034);

  return cart;
}
