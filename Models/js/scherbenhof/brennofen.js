// scherbenhof-kiln.js
import * as THREE from 'three';

export function createScherbenhofKiln(variant = 'a') {
  // Brennofen Ø 1,3 × 2,0 m: zylindrischer Ofenkörper mit Wärmekammer-Schlitz.
  // Ursprung: Bodenmitte. Variante a = kalt (Ziegel), b = heiß (glühender Schlitz).
  const kiln = new THREE.Group();
  kiln.name = 'Scherbenhof Brennofen';

  const brick = new THREE.MeshStandardMaterial({ color: variant === 'b' ? 0x9a5a40 : 0x8a7a66, roughness: 0.96 });
  const cap = new THREE.MeshStandardMaterial({ color: 0x6e6052, roughness: 0.9 });
  const ember = new THREE.MeshStandardMaterial({
    color: 0xffc078,
    emissive: variant === 'b' ? 0xff6a30 : 0x331a10,
    emissiveIntensity: variant === 'b' ? 1.1 : 0.25,
    roughness: 0.7,
  });

  const body = new THREE.Mesh(new THREE.CylinderGeometry(0.65, 0.75, 1.7, 14), brick);
  body.position.y = 0.85;
  body.castShadow = true;
  body.receiveShadow = true;
  kiln.add(body);

  const kappe = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.68, 0.32, 14), cap);
  kappe.position.y = 1.86;
  kappe.castShadow = true;
  kiln.add(kappe);

  const luft = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 0.16, 8), cap);
  luft.position.y = 2.08;
  kiln.add(luft);

  // Feuertür mit glühendem Schlitz
  const tuere = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.44, 0.1), brick);
  tuere.position.set(0, 0.42, 0.72);
  tuere.castShadow = true;
  kiln.add(tuere);
  const schlitz = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.1, 0.04), ember);
  schlitz.position.set(0, 0.38, 0.78);
  kiln.add(schlitz);

  return kiln;
}
