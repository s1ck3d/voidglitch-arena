// faltbuch-crease-strip.js
import * as THREE from 'three';

export function createFaltbuchCreaseStrip(variant = 'a') {
  const length = 2;
  const height = 0.02;
  const width = 0.16;
  const dashed = variant === 'b';
  const segmentCount = dashed ? 5 : 1;
  const gap = dashed ? 0.125 : 0;
  const segmentLength = (length - (segmentCount - 1) * gap) / segmentCount;
  const noRaycast = () => {};

  // X: Länge, Y: Höhe, Z: Breite. Der Ursprung liegt mittig.
  const strip = new THREE.Group();
  strip.name = `FaltbuchFalzstreifen_${dashed ? 'b' : 'a'}`;
  strip.userData.collidable = false;
  strip.raycast = noRaycast;

  const geometry = new THREE.BoxGeometry(segmentLength, height, width);
  const material = new THREE.MeshStandardMaterial({
    color: 0x6d523d,
    roughness: 0.95,
  });

  for (let i = 0; i < segmentCount; i++) {
    const segment = new THREE.Mesh(geometry, material);
    segment.position.x = (i - (segmentCount - 1) / 2) * (segmentLength + gap);
    segment.userData.collidable = false;
    segment.raycast = noRaycast;
    strip.add(segment);
  }

  return strip;
}
