// scherbenhof-ceramic-vase.js
import * as THREE from 'three';

export function createScherbenhofCeramicVase(variant = 'a') {
  // Bodenvase Ø 0,38 × 0,72 m mit Rillendekor. Ursprung: Bodenmitte.
  // Variante a = Salbei mit hellem Rand, b = Terrakotta mit Ockerband.
  const vase = new THREE.Group();
  vase.name = 'Scherbenhof Keramikvase';

  const koerper = new THREE.MeshStandardMaterial({
    color: variant === 'b' ? 0xb56548 : 0x82977a,
    roughness: variant === 'b' ? 0.9 : 0.4,
  });
  const band = new THREE.MeshStandardMaterial({
    color: variant === 'b' ? 0xc98d4a : 0xeee6d6,
    roughness: 0.35,
  });

  const points = [];
  for (let i = 0; i <= 12; i++) {
    const t = i / 12;
    const r = 0.06 + 0.14 * Math.sin(Math.PI * Math.min(1, t * 1.15)) + 0.02 * Math.sin(t * 22);
    points.push(new THREE.Vector2(Math.max(0.05, r), t * 0.72));
  }
  const lathe = new THREE.Mesh(new THREE.LatheGeometry(points, 14), koerper);
  lathe.castShadow = true;
  lathe.receiveShadow = true;
  vase.add(lathe);

  for (const y of [0.3, 0.38]) {
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.155, 0.012, 6, 18), band);
    ring.rotation.x = Math.PI / 2;
    ring.position.y = y;
    vase.add(ring);
  }
  return vase;
}
