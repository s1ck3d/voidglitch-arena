// scherbenhof-clay-pot.js
import * as THREE from 'three';

export function createScherbenhofClayPot(variant = 'a') {
  // Tonkrug Ø 0,5 × 0,62 m. Ursprung: Bodenmitte.
  const pot = new THREE.Group();
  pot.name = 'Scherbenhof Tontopf';

  const glazed = variant === 'b';
  const body = new THREE.MeshStandardMaterial({
    color: glazed ? 0x789687 : 0xa8734f,
    roughness: glazed ? 0.32 : 0.96,
  });
  const rim = new THREE.MeshStandardMaterial({
    color: glazed ? 0x5d7a6c : 0x8f5f40,
    roughness: glazed ? 0.4 : 0.94,
  });

  const points = [];
  for (let i = 0; i <= 10; i++) {
    const t = i / 10;
    // Bauch bei t ≈ 0,35, schmaler Hals oben
    const r = 0.10 + 0.16 * Math.sin(Math.PI * Math.min(1, t * 1.35)) + 0.06 * t;
    points.push(new THREE.Vector2(Math.max(0.09, r), t * 0.62));
  }
  const lathe = new THREE.LatheGeometry(points, 14);
  const mesh = new THREE.Mesh(lathe, body);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  pot.add(mesh);

  const rand = new THREE.Mesh(new THREE.TorusGeometry(0.155, 0.028, 8, 16), rim);
  rand.rotation.x = Math.PI / 2;
  rand.position.y = 0.62;
  rand.castShadow = true;
  pot.add(rand);

  return pot;
}
