import * as THREE from 'three';

export function createHallenBoden(variant = 'a') {
  const breite = 88;
  const tiefe = 64;
  const dicke = 0.4;

  const baustein = new THREE.Group();
  baustein.name = 'hallenBoden';
  baustein.userData.variant = variant;

  const geometrie = new THREE.BoxGeometry(breite, dicke, tiefe);
  const material = new THREE.MeshStandardMaterial({
    color: 0x686c70,
    roughness: 0.92,
    metalness: 0,
  });

  const boden = new THREE.Mesh(geometrie, material);
  boden.name = 'Bodenplatte';
  // Der Ursprung des Bausteins liegt auf der durchgehenden Lauffläche.
  boden.position.y = -dicke / 2;
  boden.receiveShadow = true;

  baustein.add(boden);
  return baustein;
}