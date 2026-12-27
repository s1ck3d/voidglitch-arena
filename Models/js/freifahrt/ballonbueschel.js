import * as THREE from 'three';

// Ballon-Buschel – hohe Ballon-Sträuße mit Gewichtsbox (Level 17).
// Sieben Ballons bis ≈ 4,2 m, nur die kleine Gewichtsbox hat Kollision.
// Liefert vertikale Akzente an Wegkreuzungen und Pavillon-Ausgängen.
// Variante a: warm (strobeerfarbe/gold), b: kühl (türkis/pflaume).
export function createBallonbueschel(variant = 'a') {
  if (variant !== 'a' && variant !== 'b') {
    throw new RangeError(`Unbekannte Ballonbueschel-Variante: ${variant}`);
  }
  const warm = variant === 'a';
  const root = new THREE.Group();
  root.name = `Ballonbueschel_${variant}`;

  const mat = (color, emissiveIntensity = 0.22) =>
    new THREE.MeshStandardMaterial({ color, roughness: 0.45, emissive: color, emissiveIntensity });

  const ballonMat = warm
    ? [mat('#c04764'), mat('#d2a354'), mat('#e8d7b9', 0.15), mat('#c04764')]
    : [mat('#713ec4'), mat('#2d7375'), mat('#e4f0ff', 0.15), mat('#9ad5c0')];
  const schnurMat = new THREE.MeshStandardMaterial({ color: '#d8cdbb', roughness: 0.9 });
  const gewichtMat = new THREE.MeshStandardMaterial({ color: warm ? '#742e46' : '#1f5456', roughness: 0.8 });

  function add(parent, geo, m, x, y, z) {
    const mesh = new THREE.Mesh(geo, m);
    mesh.position.set(x, y, z);
    mesh.castShadow = true;
    parent.add(mesh);
    return mesh;
  }

  // Gewichtsbox als Fußpunkt
  add(root, new THREE.BoxGeometry(0.32, 0.26, 0.32), gewichtMat, 0, 0.13, 0);
  add(root, new THREE.BoxGeometry(0.36, 0.05, 0.36), schnurMat, 0, 0.28, 0);

  const ballons = [
    { x: 0.0, y: 3.7, z: 0.02, r: 0.3, i: 0 },
    { x: 0.42, y: 3.25, z: 0.2, r: 0.25, i: 1 },
    { x: -0.4, y: 3.35, z: -0.16, r: 0.26, i: 2 },
    { x: 0.22, y: 4.0, z: -0.3, r: 0.24, i: 3 },
    { x: -0.26, y: 3.85, z: 0.28, r: 0.27, i: 1 },
    { x: 0.48, y: 3.55, z: -0.34, r: 0.23, i: 0 },
    { x: -0.5, y: 3.15, z: 0.36, r: 0.24, i: 2 },
  ];
  for (const b of ballons) {
    const m = ballonMat[b.i];
    const kugel = add(root, new THREE.SphereGeometry(b.r, 12, 10), m, b.x, b.y, b.z);
    kugel.scale.y = 1.15;
    add(root, new THREE.ConeGeometry(b.r * 0.3, b.r * 0.4, 6), m, b.x, b.y - b.r * 1.2, b.z);
    // Schnur bis zur Box
    const ende = b.y - b.r * 1.35;
    const laenge = ende - 0.3;
    const schnur = add(root, new THREE.CylinderGeometry(0.008, 0.008, laenge, 4), schnurMat,
      (b.x) / 2, 0.3 + laenge / 2, (b.z) / 2);
    // Schnur leicht nach oben Neigung zum Ballon
    schnur.rotation.z = -Math.atan2(b.x, laenge) * 0.5;
    schnur.rotation.x = Math.atan2(b.z, laenge) * 0.5;
  }

  root.userData = {
    variant,
    dimensions: { width: 1.4, depth: 1.2, height: 4.3 },
    collider: { name: 'Gewicht', center: [0, 0.15, 0], size: [0.36, 0.3, 0.36] },
  };
  return root;
}