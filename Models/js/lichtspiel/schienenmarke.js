// lichtspiel-camera-track-mark.js
import * as THREE from 'three';

export function createLichtspielCameraTrackMark(variant = 'a') {
  const width = 4;
  const height = 0.01;
  const depth = 0.8;
  const stroke = 0.08;

  const mark = new THREE.Group();
  mark.name = 'LichtspielCameraTrackMark';
  mark.userData.collidable = false;

  const paint = new THREE.MeshStandardMaterial({
    color: 0xa58b70,
    roughness: 1,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -1,
  });

  // Lokales y = 0 liegt auf der Bodenoberfläche. Die Zeichnung
  // schließt bündig ab; der Tiefenversatz verhindert Z-Fighting.
  function addStroke(name, geometry, x, z) {
    const mesh = new THREE.Mesh(geometry, paint);
    mesh.name = name;
    mesh.position.set(x, -height / 2, z);
    mesh.receiveShadow = true;
    mesh.userData.collidable = false;
    mark.add(mesh);
  }

  const rail = new THREE.BoxGeometry(width, height, stroke);
  const railZ = (depth - stroke) / 2;
  addStroke('Schienenlinie Nord', rail, 0, -railZ);
  addStroke('Schienenlinie Süd', rail, 0, railZ);

  if (variant === 'b') {
    const endStroke = new THREE.BoxGeometry(stroke, height, depth - 2 * stroke);
    addStroke('Endstrich', endStroke, (width - stroke) / 2, 0);
  }

  return mark;
}
