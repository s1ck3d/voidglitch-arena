import * as THREE from 'three';

const INNER_RADIUS = 7;
const OUTER_RADIUS = 12;
const SWEEP = Math.PI / 4;
const THICKNESS = 0.08;

export function createRingsegment(variant = 'a') {
  const shape = new THREE.Shape();

  shape.moveTo(OUTER_RADIUS, 0);
  shape.absarc(0, 0, OUTER_RADIUS, 0, SWEEP, false);
  shape.lineTo(INNER_RADIUS * Math.cos(SWEEP), INNER_RADIUS * Math.sin(SWEEP));
  shape.absarc(0, 0, INNER_RADIUS, SWEEP, 0, true);
  shape.closePath();

  const geometry = new THREE.ExtrudeGeometry(shape, {
    depth: THICKNESS,
    bevelEnabled: false,
    curveSegments: 32,
  });

  // Die Oberseite liegt bündig bei y = 0; die Dicke liegt unter dem Platz.
  geometry.rotateX(-Math.PI / 2);
  geometry.translate(0, -THICKNESS, 0);

  const material = new THREE.MeshStandardMaterial({
    color: variant === 'b' ? 0xb99567 : 0xd3b68d,
    roughness: 0.92,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -1,
  });

  // Acht Instanzen am selben Mittelpunkt mit rotation.y = i * SWEEP
  // schließen den Ring. Die Bodenkollision bleibt beim Festplatzboden.
  const segment = new THREE.Mesh(geometry, material);
  segment.name = 'ringsegment';
  segment.receiveShadow = true;
  return segment;
}