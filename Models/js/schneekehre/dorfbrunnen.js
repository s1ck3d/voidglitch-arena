import * as THREE from 'three';

// Deko: verschneiter Dorfbrunnen – steinernes Trogbecken, zwei Pfosten mit
// Satteldach, hängender Eimer. 1,6 m hoch, 2,0 × 2,0 m. Rostfreies
// lowCover-Solid im Builder (hx/hz 1,1, top 0,95). Variante a = Holzschindeln,
// b = Bretterdach.
export function createSchneekehreWell(variant = 'a') {
  const m = new THREE.Group();
  m.name = 'Schneekehre-Dorfbrunnen';

  const stone = new THREE.MeshStandardMaterial({ color: 0x8b8e94, roughness: 0.9 });
  stone.name = 'Brunnen_Stein';
  const water = new THREE.MeshStandardMaterial({ color: 0x3f6f8a, roughness: 0.15, metalness: 0.1 });
  water.name = 'Brunnen_Wasser';
  const wood = new THREE.MeshStandardMaterial({ color: 0x6e5335, roughness: 0.9 });
  wood.name = 'Brunnen_Holz';
  const roof = new THREE.MeshStandardMaterial({ color: variant === 'b' ? 0x5b4632 : 0x7d5f3d, roughness: 0.85 });
  roof.name = 'Brunnen_Dach';
  const snow = new THREE.MeshStandardMaterial({ color: 0xeef3f8, roughness: 0.6 });
  snow.name = 'Brunnen_Schnee';
  const iron = new THREE.MeshStandardMaterial({ color: 0x3d3f43, roughness: 0.5, metalness: 0.7 });
  iron.name = 'Brunnen_Eisen';

  function mesh(name, geometry, surface, parent, x, y, z) {
    const part = new THREE.Mesh(geometry, surface);
    part.name = name;
    part.position.set(x, y, z);
    part.castShadow = true;
    part.receiveShadow = true;
    (parent || m).add(part);
    return part;
  }

  // Trogbecken: acht Steinquader im Kreis.
  const SEG = 8;
  for (let i = 0; i < SEG; i++) {
    const a = (i + 0.5) * (Math.PI * 2 / SEG);
    const ring = mesh('Trogstein', new THREE.BoxGeometry(0.52, 0.75, 0.36), stone, null, Math.cos(a) * 0.85, 0.375, Math.sin(a) * 0.85);
    ring.rotation.y = -a;
  }
  // Schneerand auf der Trogmauer.
  mesh('Trogdecke', new THREE.TorusGeometry(0.86, 0.06, 8, 16), snow, null, 0, 0.78, 0).rotation.x = Math.PI / 2;
  // Wasserfläche (leicht versenkt).
  mesh('Brunnenwasser', new THREE.CylinderGeometry(0.72, 0.72, 0.05, 16), water, null, 0, 0.62, 0);

  // Zwei Dachpfosten.
  mesh('Dachpfosten', new THREE.BoxGeometry(0.12, 1.35, 0.12), wood, null, -0.8, 0.68, 0);
  mesh('Dachpfosten', new THREE.BoxGeometry(0.12, 1.35, 0.12), wood, null, 0.8, 0.68, 0);
  // Querträger + Windenrolle.
  mesh('Quertraeger', new THREE.BoxGeometry(1.8, 0.08, 0.1), wood, null, 0, 1.38, 0);
  mesh('Rolle', new THREE.CylinderGeometry(0.07, 0.07, 1.0, 10), wood, null, 0, 1.46, 0).rotation.z = Math.PI / 2;
  // Hängender Eimer an Seil.
  mesh('Seil', new THREE.CylinderGeometry(0.012, 0.012, 0.35, 6), iron, null, 0, 1.24, 0);
  mesh('Eimer', new THREE.CylinderGeometry(0.11, 0.08, 0.16, 10), iron, null, 0, 1.02, 0);
  // Satteldach (zwei geneigte Flächen) + Schneekappe.
  mesh('Dachflaeche', new THREE.BoxGeometry(2.3, 0.06, 0.85), roof, null, 0, 1.62, -0.36).rotation.x = 0.42;
  mesh('Dachflaeche', new THREE.BoxGeometry(2.3, 0.06, 0.85), roof, null, 0, 1.62, 0.36).rotation.x = -0.42;
  mesh('Dachfirst', new THREE.BoxGeometry(2.3, 0.07, 0.12), roof, null, 0, 1.79, 0);
  mesh('Dachschnee', new THREE.BoxGeometry(2.3, 0.06, 0.3), snow, null, 0, 1.85, 0);

  return m;
}
