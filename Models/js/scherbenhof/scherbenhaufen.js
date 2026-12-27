// scherbenhof-shard-pile.js
import * as THREE from 'three';

export function createScherbenhofShardPile(variant = 'a') {
  // Scherbenhaufen Ø ~0,9 × 0,28 m: übereinander liegende Bruchstücke.
  // Ursprung: Bodenmitte. Variante a = naturbelassen, b = glasierte Splitter.
  const pile = new THREE.Group();
  pile.name = 'Scherbenhof Scherbenhaufen';

  const shards = new THREE.MeshStandardMaterial({
    color: variant === 'b' ? 0x9fc3b4 : 0xd8cdb8,
    roughness: variant === 'b' ? 0.4 : 0.95,
  });
  const terra = new THREE.MeshStandardMaterial({
    color: 0xb56548,
    roughness: 0.94,
  });
  const mats = [shards, terra];

  const dodeca = new THREE.DodecahedronGeometry(1, 0);
  const rng = (function () { let s = variant === 'b' ? 77 : 31; return function () { s = (s * 16807) % 2147483647; return s / 2147483647; }; })();

  for (let i = 0; i < 9; i++) {
    const a = rng() * Math.PI * 2;
    const rad = rng() * 0.32;
    const size = 0.10 + rng() * 0.13;
    const mesh = new THREE.Mesh(dodeca, mats[i % 2]);
    mesh.position.set(Math.cos(a) * rad, 0.04 + rng() * 0.05 + i * 0.012, Math.sin(a) * rad);
    mesh.scale.set(size * 1.6, size * 0.5, size * 1.3);
    mesh.rotation.set(rng() * 0.7 - 0.35, rng() * Math.PI, rng() * 0.7 - 0.35);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    pile.add(mesh);
  }
  return pile;
}
