// scherbenhof-glaze-barrel.js
import * as THREE from 'three';

export function createScherbenhofGlazeBarrel(variant = 'a') {
  // Glasurfass Ø 0,6 × 0,85 m: Holzfass mit aufgelegten Glasurringen und
  // Löffel. Ursprung: Bodenmitte. Variante a = Salbei-Glasur, b = Ocker-Glasur.
  const barrel = new THREE.Group();
  barrel.name = 'Scherbenhof Glasurfass';

  const wood = new THREE.MeshStandardMaterial({ color: 0x7a6248, roughness: 0.94 });
  const iron = new THREE.MeshStandardMaterial({ color: 0x4a4540, roughness: 0.6, metalness: 0.4 });
  const glaze = new THREE.MeshStandardMaterial({
    color: variant === 'b' ? 0xc98d4a : 0x82977a,
    roughness: 0.28,
  });

  const points = [];
  for (let i = 0; i <= 8; i++) {
    const t = i / 8;
    const r = 0.24 + 0.045 * Math.sin(Math.PI * t);
    points.push(new THREE.Vector2(r, t * 0.85));
  }
  const koerper = new THREE.Mesh(new THREE.LatheGeometry(points, 14), wood);
  koerper.castShadow = true;
  koerper.receiveShadow = true;
  barrel.add(koerper);

  // Drei Eisenringe
  for (const y of [0.14, 0.42, 0.72]) {
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.262, 0.016, 6, 18), iron);
    ring.rotation.x = Math.PI / 2;
    ring.position.y = y;
    barrel.add(ring);
  }
  // Glasuroberfläche im offenen Fass
  const spiegel = new THREE.Mesh(new THREE.CircleGeometry(0.225, 14), glaze);
  spiegel.rotation.x = -Math.PI / 2;
  spiegel.position.y = 0.83;
  barrel.add(spiegel);
  // Schöpfkelle am Rand
  const stiel = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.014, 0.3, 6), wood);
  stiel.position.set(0.2, 0.92, 0.08);
  stiel.rotation.z = -0.5;
  stiel.castShadow = true;
  barrel.add(stiel);
  const kelle = new THREE.Mesh(new THREE.SphereGeometry(0.05, 8, 6), glaze);
  kelle.position.set(0.27, 1.05, 0.08);
  barrel.add(kelle);

  return barrel;
}
