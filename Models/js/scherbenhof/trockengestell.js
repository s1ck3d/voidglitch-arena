// scherbenhof-drying-rack.js
import * as THREE from 'three';

export function createScherbenhofDryingRack(variant = 'a') {
  // Trockengestell 1,6 × 1,1 × 0,5 m mit drei Ablagen und Tongefäßen.
  // Ursprung: Bodenmitte, Ablagen öffnen nach +Z. Variante a = Salbei,
  // b = Terrakotta-Gefäße.
  const rack = new THREE.Group();
  rack.name = 'Scherbenhof Trockengestell';

  const wood = new THREE.MeshStandardMaterial({ color: 0x7a6248, roughness: 0.9 });
  const sage = new THREE.MeshStandardMaterial({ color: 0x82977a, roughness: 0.55 });
  const terra = new THREE.MeshStandardMaterial({ color: 0xb56548, roughness: 0.92 });
  const clay = variant === 'b' ? terra : sage;

  function box(w, h, d, mat, x, y, z) {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
    m.position.set(x, y, z);
    m.castShadow = true;
    m.receiveShadow = true;
    rack.add(m);
    return m;
  }

  // Gestell: vier Beine + Querstreben
  for (const x of [-0.72, 0.72]) {
    for (const z of [-0.2, 0.2]) box(0.07, 1.1, 0.07, wood, x, 0.55, z);
  }
  box(1.5, 0.06, 0.05, wood, 0, 1.08, -0.2);
  box(1.5, 0.06, 0.05, wood, 0, 1.08, 0.2);

  // Drei Ablagen mit Gefäßen
  const shelfY = [0.38, 0.68, 0.98];
  for (let s = 0; s < shelfY.length; s++) {
    box(1.5, 0.035, 0.46, wood, 0, shelfY[s], 0);
    const n = 2 + s % 2;
    for (let i = 0; i < n; i++) {
      const px = -0.45 + i * (0.9 / Math.max(1, n - 1));
      const r = 0.09 + (s * 0.015);
      const potMesh = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.65, r, r * 1.5, 10), clay);
      potMesh.position.set(px, shelfY[s] + 0.0175 + r * 0.75, (i % 2 === 0 ? -0.08 : 0.1));
      potMesh.castShadow = true;
      rack.add(potMesh);
    }
  }
  return rack;
}
