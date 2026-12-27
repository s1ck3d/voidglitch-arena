// scherbenhof-bridge-ramp.js
import * as THREE from 'three';

export function createScherbenhofBridgeRamp(variant = 'a') {
  const length = 8;
  const width = 4;
  const rise = 3.2;
  const railHeight = 1.1;
  const railThickness = 0.12;
  const lowX = -length / 2;
  const highX = length / 2;

  // Lokales y = 0 liegt auf dem Hofboden. Das Deck schließt bei +X an.
  const ramp = new THREE.Group();
  ramp.name = 'ScherbenhofBridgeRamp';

  const flankMaterial = new THREE.MeshStandardMaterial({
    color: variant === 'b' ? 0xaf6248 : 0xe4d8c2,
    roughness: 0.94,
  });
  const treadMaterial = new THREE.MeshStandardMaterial({
    color: 0xc7baa2,
    roughness: 0.95,
  });
  const railMaterial = new THREE.MeshStandardMaterial({
    color: 0x82705a,
    roughness: 0.88,
  });

  function extrudeProfile(points, depth) {
    const shape = new THREE.Shape();
    shape.moveTo(...points[0]);
    for (const point of points.slice(1)) shape.lineTo(...point);
    shape.closePath();

    return new THREE.ExtrudeGeometry(shape, {
      depth,
      steps: 1,
      bevelEnabled: false,
    });
  }

  function addMesh(name, geometry, material, z) {
    const mesh = new THREE.Mesh(geometry, material);
    mesh.name = name;
    mesh.position.z = z;
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    ramp.add(mesh);
  }

  // Geschlossener Keil: Die Stirnflächen der Extrusion bilden die Flanken.
  const bodyGeometry = extrudeProfile([
    [lowX, 0],
    [highX, 0],
    [highX, rise],
  ], width);
  addMesh('RampBody', bodyGeometry, [flankMaterial, treadMaterial], -width / 2);

  // Beide Geländer folgen der Steigung und bleiben innerhalb der 4 m Breite.
  const railGeometry = extrudeProfile([
    [lowX, 0],
    [highX, rise],
    [highX, rise + railHeight],
    [lowX, railHeight],
  ], railThickness);
  addMesh('RampRailNegativeZ', railGeometry, railMaterial, -width / 2);
  addMesh('RampRailPositiveZ', railGeometry, railMaterial, width / 2 - railThickness);

  return ramp;
}
