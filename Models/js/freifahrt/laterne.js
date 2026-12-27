import * as THREE from 'three';

// Laterne – schmale Laternenpfähle als Lichtsetzung am Ring und an den
// Pavillons (Level 17). Ursprung unten mittig.
// Variante a: einfache Glühbirnen-Kugel auf 3,4 m Stahlpfahl, warm.
// Variante b: Doppelarm-Laterne (zwei Kugeln) auf 3,1 m Holzpfahl, kühl.
export function createLaterne(variant = 'a') {
  if (variant !== 'a' && variant !== 'b') {
    throw new RangeError(`Unbekannte Laterne-Variante: ${variant}`);
  }
  const warm = variant === 'a';
  const root = new THREE.Group();
  root.name = `Laterne_${variant}`;

  const HOEHE = warm ? 3.4 : 3.1;
  const pfahlMat = new THREE.MeshStandardMaterial({
    color: warm ? '#3d4449' : '#372725', roughness: 0.6, metalness: warm ? 0.35 : 0.05,
  });
  const kugelMat = new THREE.MeshStandardMaterial({
    color: warm ? '#ffe7b0' : '#e4f0ff', roughness: 0.35,
    emissive: warm ? '#ffd08a' : '#a8ccff', emissiveIntensity: 1.3,
  });
  const messingMat = new THREE.MeshStandardMaterial({ color: '#d2a354', roughness: 0.38, metalness: 0.65 });
  const fußMat = new THREE.MeshStandardMaterial({ color: '#2c2a30', roughness: 0.9 });

  function add(parent, geo, m, x, y, z) {
    const mesh = new THREE.Mesh(geo, m);
    mesh.position.set(x, y, z);
    mesh.castShadow = true;
    parent.add(mesh);
    return mesh;
  }

  // Sockel und Pfahl
  add(root, new THREE.CylinderGeometry(0.16, 0.2, 0.14, 10), fußMat, 0, 0.07, 0);
  add(root, new THREE.CylinderGeometry(0.06, 0.08, HOEHE - 0.14, 10), pfahlMat, 0, (HOEHE - 0.14) / 2 + 0.14, 0);
  // Ring am Pfahl
  add(root, new THREE.TorusGeometry(0.09, 0.02, 6, 14), messingMat, 0, HOEHE - 0.55, 0).rotation.x = Math.PI / 2;

  if (warm) {
    // Einfache Kugellaterne mit Kappe
    add(root, new THREE.CylinderGeometry(0.05, 0.12, 0.12, 8), messingMat, 0, HOEHE - 0.06, 0);
    add(root, new THREE.SphereGeometry(0.21, 12, 10), kugelMat, 0, HOEHE + 0.12, 0);
    add(root, new THREE.ConeGeometry(0.14, 0.14, 8), messingMat, 0, HOEHE + 0.34, 0);
  } else {
    // Doppelarm: zwei Kugeln an kurzen Querarmen
    add(root, new THREE.BoxGeometry(1.0, 0.07, 0.07), pfahlMat, 0, HOEHE - 0.28, 0);
    for (const sx of [-1, 1]) {
      add(root, new THREE.CylinderGeometry(0.03, 0.03, 0.16, 6), messingMat, sx * 0.42, HOEHE - 0.18, 0);
      add(root, new THREE.SphereGeometry(0.17, 12, 10), kugelMat, sx * 0.42, HOEHE - 0.02, 0);
      add(root, new THREE.ConeGeometry(0.11, 0.11, 8), messingMat, sx * 0.42, HOEHE + 0.17, 0);
    }
    add(root, new THREE.ConeGeometry(0.1, 0.16, 8), messingMat, 0, HOEHE + 0.02, 0);
  }

  root.userData = {
    variant,
    dimensions: { width: warm ? 0.44 : 1.2, depth: 0.44, height: HOEHE + 0.4 },
    collider: { name: 'Pfahl', center: [0, HOEHE / 2, 0], size: [0.28, HOEHE, 0.28] },
  };
  return root;
}