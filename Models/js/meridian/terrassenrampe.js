import * as THREE from 'three';

/**
 * Erzeugt eine 9 × 2,4 × 5 m große Terrassenrampe.
 * Der lokale Ursprung liegt mittig auf Bodenniveau.
 * Variante 'a' steigt nach +X, Variante 'b' nach −X.
 */
export function createMeridianTerrassenrampe(variant = 'a') {
  const halfLength = 4.5;
  const halfWidth = 2.5;
  const height = 2.4;

  const corners = [
    [-halfLength, 0, -halfWidth],
    [-halfLength, 0, halfWidth],
    [halfLength, 0, -halfWidth],
    [halfLength, 0, halfWidth],
    [halfLength, height, -halfWidth],
    [halfLength, height, halfWidth],
  ];

  // Geschlossener Keil: Der Antritt liegt bündig auf y = 0.
  const faces = [
    [0, 1, 5, 0, 5, 4], // Geneigte Lauffläche
    [0, 2, 3, 0, 3, 1], // Unterseite
    [2, 4, 5, 2, 5, 3], // Hohe Stirnseite
    [0, 4, 2],          // Nordseite
    [1, 3, 5],          // Südseite
  ];

  const geometry = new THREE.BufferGeometry();
  const positions = [];

  for (let i = 0; i < faces.length; i++) {
    const face = faces[i];
    geometry.addGroup(positions.length / 3, face.length, i === 0 ? 0 : 1);

    for (const corner of face) {
      positions.push(...corners[corner]);
    }
  }

  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geometry.computeVertexNormals();
  geometry.computeBoundingBox();
  geometry.computeBoundingSphere();

  const materials = [
    new THREE.MeshStandardMaterial({ color: 0xbcb4a5, roughness: 0.95 }),
    new THREE.MeshStandardMaterial({ color: 0x8c8880, roughness: 0.95 }),
  ];

  const wedge = new THREE.Mesh(geometry, materials);
  wedge.name = 'Rampenkeil';
  wedge.castShadow = true;
  wedge.receiveShadow = true;

  const ramp = new THREE.Group();
  ramp.name = 'meridian-terrassenrampe';
  ramp.add(wedge);

  // West: 'a' bei x = −15,5; Ost: 'b' bei x = +15,5.
  // Bei z = ±34 schließt das obere Ende jeweils bei x = ±11 an.
  if (variant === 'b') {
    ramp.rotation.y = Math.PI;
  }

  return ramp;
}
