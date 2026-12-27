// scherbenhof-painter-stool.js
import * as THREE from 'three';

export function createScherbenhofPainterStool(variant = 'a') {
  // Malerhocker 0,42 × 0,5 m mit Farbschale und Pinsel. Ursprung: Bodenmitte.
  // Variante a = Salbei-Sitz, b = Terrakotta-Sitz.
  const stool = new THREE.Group();
  stool.name = 'Scherbenhof Malerhocker';

  const wood = new THREE.MeshStandardMaterial({ color: 0x7a6248, roughness: 0.9 });
  const sitz = new THREE.MeshStandardMaterial({
    color: variant === 'b' ? 0xb56548 : 0x82977a,
    roughness: 0.55,
  });
  const schale = new THREE.MeshStandardMaterial({ color: 0x4a4540, roughness: 0.5, metalness: 0.3 });

  const platte = new THREE.Mesh(new THREE.CylinderGeometry(0.21, 0.19, 0.05, 12), sitz);
  platte.position.y = 0.48;
  platte.castShadow = true;
  platte.receiveShadow = true;
  stool.add(platte);

  for (let i = 0; i < 3; i++) {
    const a = (i / 3) * Math.PI * 2;
    const bein = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.03, 0.48, 8), wood);
    bein.position.set(Math.cos(a) * 0.13, 0.24, Math.sin(a) * 0.13);
    bein.rotation.set(Math.sin(a) * 0.16, 0, -Math.cos(a) * 0.16);
    bein.castShadow = true;
    stool.add(bein);
  }
  // Ringstrebe
  const ring = new THREE.Mesh(new THREE.TorusGeometry(0.135, 0.012, 6, 14), wood);
  ring.rotation.x = Math.PI / 2;
  ring.position.y = 0.16;
  stool.add(ring);

  // Farbschale + Pinsel auf dem Sitz
  const napf = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.055, 0.045, 10), schale);
  napf.position.set(0.07, 0.527, 0.05);
  napf.castShadow = true;
  stool.add(napf);
  const farbe = new THREE.Mesh(new THREE.CircleGeometry(0.058, 10),
    new THREE.MeshStandardMaterial({ color: variant === 'b' ? 0x82977a : 0xc98d4a, roughness: 0.4 }));
  farbe.rotation.x = -Math.PI / 2;
  farbe.position.set(0.07, 0.551, 0.05);
  stool.add(farbe);
  const pinsel = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.22, 6), wood);
  pinsel.position.set(-0.06, 0.525, -0.04);
  pinsel.rotation.z = 0.35;
  stool.add(pinsel);

  return stool;
}
