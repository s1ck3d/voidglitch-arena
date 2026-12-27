// tiefbecken-drinking-fountain.js
import * as THREE from 'three';

// Art-déco-Trinkbrunnen für Level 9 „Tiefbecken“: Porzellansäule mit Terrazzofuß,
// Messingbecken, zwei Druckknöpfen und geschwungenem Wasserbogen.
// Außenmaß ≈ 0,72 × 1,62 × 0,56 m. Ursprung: unten mittig (Rückwand bei z = -0,26,
// Vorderseite +Z). Variante a: petrolfarbene Zierkacheln, Variante b: roséfarbene.
export function createTiefbeckenDrinkingFountain(variant = 'a') {
  const isB = variant === 'b';
  const fountain = new THREE.Group();
  fountain.name = `Tiefbecken-Trinkbrunnen-${isB ? 'b' : 'a'}`;

  const std = (color, roughness, metalness = 0, flat = false, emissive = 0, emInt = 0) => {
    const m = new THREE.MeshStandardMaterial({ color, roughness, metalness, flatShading: flat });
    if (emissive) { m.emissive = new THREE.Color(emissive); m.emissiveIntensity = emInt; }
    return m;
  };
  const porc = std(0xeeeae1, 0.34, 0.05);
  const petrol = std(0x17474c, 0.42);
  const rose = std(0xc98f8c, 0.74);
  const brass = std(0xc9a468, 0.36, 0.55);
  const water = std(0x63cfc8, 0.12, 0.05, false, 0x63cfc8, 0.45);
  const tile = std(isB ? 0xc47a76 : 0x1f555b, 0.28);
  const tile2 = std(0xf1e8d8, 0.5);

  function add(mesh, x, y, z) {
    mesh.position.set(x, y, z);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    fountain.add(mesh);
    return mesh;
  }

  // Terrazzofuß + Sockel
  add(new THREE.Mesh(new THREE.BoxGeometry(0.64, 0.1, 0.52), rose), 0, 0.05, 0);
  add(new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.06, 0.42), petrol), 0, 0.13, 0);
  // Porzellansäule, leicht nach vorn geneigt
  const column = add(new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.92, 0.3), porc), 0, 0.62, -0.04);
  column.rotation.x = -0.06;
  // Zierkacheln vorn
  for (let r = 0; r < 3; r++) {
    for (let c = 0; c < 2; c++) {
      const m = (r + c) % 2 === 0 ? tile : tile2;
      const t = add(new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.11, 0.02), m), -0.075 + c * 0.15, 0.36 + r * 0.17, 0.115);
      t.rotation.x = -0.06;
    }
  }
  // Messingband
  add(new THREE.Mesh(new THREE.BoxGeometry(0.43, 0.05, 0.33), brass), 0, 1.08, -0.07);

  // Becken (Porzellanschale + Messingrand)
  const bowl = add(new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.2, 0.13, 12), porc), 0, 1.15, 0.08);
  const rim = add(new THREE.Mesh(new THREE.TorusGeometry(0.3, 0.03, 6, 16), brass), 0, 1.215, 0.08);
  rim.rotation.x = Math.PI / 2;
  const w = add(new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.26, 0.02, 12), water), 0, 1.2, 0.08);
  w.castShadow = false;

  // Wasserbogen aus Messingdüse
  add(new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.028, 0.2, 8), brass), 0, 1.3, -0.02).rotation.x = 0.6;
  const arcGeo = new THREE.TorusGeometry(0.11, 0.022, 6, 12, Math.PI * 0.62);
  const arc = add(new THREE.Mesh(arcGeo, water), 0, 1.34, 0.08);
  arc.rotation.y = Math.PI / 2;
  arc.rotation.z = -0.2;
  arc.castShadow = false;
  // Tropfen im Bogen
  add(new THREE.Mesh(new THREE.OctahedronGeometry(0.035, 0), water), 0, 1.24, 0.17).castShadow = false;
  add(new THREE.Mesh(new THREE.OctahedronGeometry(0.024, 0), water), 0.0, 1.27, 0.22).castShadow = false;

  // Rückwand mit zwei Druckknöpfen und Ablauf
  add(new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.5, 0.06), petrol), 0, 1.38, -0.24);
  add(new THREE.Mesh(new THREE.BoxGeometry(0.6, 0.05, 0.09), brass), 0, 1.65, -0.24);
  for (let s = -1; s <= 1; s += 2) {
    const btn = add(new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.05, 10), brass), s * 0.16, 1.42, -0.19);
    btn.rotation.x = Math.PI / 2;
    add(new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.02, 10), isB ? rose : tile), s * 0.16, 1.42, -0.16).rotation.x = Math.PI / 2;
  }
  add(new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 0.5, 8), brass), 0, 0.4, -0.24);

  return fountain;
}
