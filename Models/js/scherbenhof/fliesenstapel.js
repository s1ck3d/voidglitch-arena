// scherbenhof-tile-stack.js
import * as THREE from 'three';

export function createScherbenhofTileStack(variant = 'a') {
  // Fliesenstapel 0,7 × 0,7 m, Höhe ~0,4 m: 6–8 liegende Hofkacheln, leicht
  // verdreht, mit zwei quer aufgelegten Fliesen. Ursprung: Bodenmitte.
  // Variante a = Kalkweiß, b = mit einer Terrakotta-Fliese oben.
  const stack = new THREE.Group();
  stack.name = 'Scherbenhof Fliesenstapel';

  const white = new THREE.MeshStandardMaterial({ color: 0xeee6d6, roughness: 0.5 });
  const terra = new THREE.MeshStandardMaterial({ color: 0xb56548, roughness: 0.88 });
  const salbei = new THREE.MeshStandardMaterial({ color: 0x82977a, roughness: 0.5 });

  const rng = (function () { let s = variant === 'b' ? 121 : 43; return function () { s = (s * 16807) % 2147483647; return s / 2147483647; }; })();
  const n = variant === 'b' ? 8 : 6;
  for (let i = 0; i < n; i++) {
    const mat = (variant === 'b' && i === n - 1) ? terra : (i % 4 === 3 ? salbei : white);
    const f = new THREE.Mesh(new THREE.BoxGeometry(0.66, 0.045, 0.66), mat);
    f.position.set((rng() - 0.5) * 0.05, 0.0225 + i * 0.047, (rng() - 0.5) * 0.05);
    f.rotation.y = (rng() - 0.5) * 0.14;
    f.castShadow = true;
    f.receiveShadow = true;
    stack.add(f);
  }
  return stack;
}
