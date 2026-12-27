// scherbenhof-tile-cart.js
import * as THREE from 'three';

export function createScherbenhofTileCart(variant = 'a') {
  // Fliesenwagen 1,0 × 0,7 × 0,55 m: Holzgestell mit zwei Fliesenstapeln.
  // Ursprung: Bodenmitte. Variante a = weiße Fliesen, b = Terrakotta-Fliesen.
  const cart = new THREE.Group();
  cart.name = 'Scherbenhof Fliesenwagen';

  const wood = new THREE.MeshStandardMaterial({ color: 0x7a6248, roughness: 0.9 });
  const iron = new THREE.MeshStandardMaterial({ color: 0x4a4540, roughness: 0.6, metalness: 0.4 });
  const white = new THREE.MeshStandardMaterial({ color: 0xeee6d6, roughness: 0.42 });
  const terra = new THREE.MeshStandardMaterial({ color: 0xb56548, roughness: 0.88 });
  const tile = variant === 'b' ? terra : white;

  function box(w, h, d, mat, x, y, z) {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
    m.position.set(x, y, z);
    m.castShadow = true;
    m.receiveShadow = true;
    cart.add(m);
    return m;
  }

  // Ladefläche + Griff
  box(1.0, 0.06, 0.7, wood, 0, 0.42, 0);
  box(0.06, 0.06, 0.5, iron, -0.52, 0.62, 0.1);
  box(0.06, 0.06, 0.5, iron, 0.52, 0.62, 0.1);
  // Räder
  for (const x of [-0.4, 0.4]) {
    for (const z of [-0.28, 0.28]) {
      const rad = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 0.06, 12), iron);
      rad.rotation.z = Math.PI / 2;
      rad.position.set(x, 0.14, z);
      rad.castShadow = true;
      cart.add(rad);
    }
  }
  // Zwei Fliesenstapel (à 5 Fliesen, leicht verdreht)
  for (const [sx, sz] of [[-0.28, 0], [0.3, 0.06]]) {
    for (let i = 0; i < 5; i++) {
      const f = box(0.44, 0.028, 0.44, tile, sx, 0.48 + i * 0.03, sz);
      f.rotation.y = i * 0.06;
    }
  }
  return cart;
}
