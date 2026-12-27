// scherbenhof-decorative-shard-disc.js
import * as THREE from 'three';

export function createScherbenhofShardDisc(variant = 'a') {
  // Dekorative Scherbenscheibe Ø 0,9 × 0,06 m: aufgestellte Fliesenscheibe auf
  // einem kurzen Ständer (Gartenlupa des Hofs). Ursprung: Bodenmitte.
  // Variante a = Salbei-Raster, b = Terrakotta-Spirale.
  const disc = new THREE.Group();
  disc.name = 'Scherbenhof Scherbenscheibe';

  const stein = new THREE.MeshStandardMaterial({ color: 0x8a8172, roughness: 0.9 });
  const sage = new THREE.MeshStandardMaterial({ color: 0x82977a, roughness: 0.42 });
  const terra = new THREE.MeshStandardMaterial({ color: 0xb56548, roughness: 0.85 });
  const moat = variant === 'b' ? terra : sage;

  // Standfuß
  const fuss = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.3, 0.18, 10), stein);
  fuss.position.y = 0.09;
  fuss.castShadow = true;
  fuss.receiveShadow = true;
  disc.add(fuss);
  const stange = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.055, 0.5, 8), stein);
  stange.position.y = 0.43;
  stange.castShadow = true;
  disc.add(stange);

  // Geneigte Scheibe
  const platte = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.45, 0.06, 18), moat);
  platte.position.y = 0.78;
  platte.rotation.x = -0.35;
  platte.castShadow = true;
  platte.receiveShadow = true;
  disc.add(platte);

  // aufgelegte Scherben (kleine Kacheln im Raster/Spiral-Muster)
  const kachelGeo = new THREE.BoxGeometry(0.11, 0.015, 0.11);
  for (let i = 0; i < 10; i++) {
    const a = variant === 'b' ? i * 0.85 : (Math.floor(i / 5) * Math.PI / 2) + (i % 5) * 0.35;
    const rad = variant === 'b' ? 0.06 + i * 0.036 : 0.14 + (i % 5) * 0.07;
    const k = new THREE.Mesh(kachelGeo, i % 2 === 0 ? (variant === 'b' ? sage : terra) : moat);
    k.position.set(Math.cos(a) * rad, 0.835 + rad * 0.35, Math.sin(a) * rad * 0.94);
    k.rotation.set(-0.35 + (i % 2 ? 0.02 : -0.02), -a, 0);
    k.castShadow = true;
    disc.add(k);
  }
  return disc;
}
