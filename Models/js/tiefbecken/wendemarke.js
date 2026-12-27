// tiefbecken-turn-mark.js
import * as THREE from 'three';

export function createTiefbeckenTurnMark(variant = 'a') {
  const active = variant !== 'b';
  const radius = 1.5;
  const height = 0.02;

  const mark = new THREE.Group();
  mark.name = 'tiefbecken-turn-mark';
  mark.userData.collidable = false;

  // Unterkante auf y = 0; der Ring liegt flach in der XZ-Ebene.
  const outline = new THREE.Shape();
  outline.absarc(0, 0, radius, 0, Math.PI * 2, false);

  const hole = new THREE.Path();
  hole.absarc(0, 0, radius - 0.14, 0, Math.PI * 2, true);
  outline.holes.push(hole);

  const geometry = new THREE.ExtrudeGeometry(outline, {
    depth: height,
    bevelEnabled: false,
    curveSegments: 48,
  });
  geometry.rotateX(-Math.PI / 2);

  const material = new THREE.MeshStandardMaterial({
    color: active ? 0xf5c429 : 0x346464,
    roughness: active ? 0.58 : 0.95,
    emissive: active ? 0xf5c429 : 0x000000,
    emissiveIntensity: active ? 0.18 : 0,
  });

  const ring = new THREE.Mesh(geometry, material);
  ring.name = 'ring';
  mark.add(ring);

  if (!active) {
    const label = new THREE.Group();
    label.name = 'section-number';
    label.position.y = height;
    label.rotation.x = -Math.PI / 2;
    mark.add(label);

    const horizontal = new THREE.PlaneGeometry(0.30, 0.06);
    const vertical = new THREE.PlaneGeometry(0.06, 0.22);
    const layout = [
      [horizontal, 0, 0.28],
      [vertical, 0.18, 0.14],
      [vertical, 0.18, -0.14],
      [horizontal, 0, -0.28],
      [vertical, -0.18, -0.14],
      [vertical, -0.18, 0.14],
      [horizontal, 0, 0],
    ];
    const segments = layout.map(([shape, x, y]) => {
      const segment = new THREE.Mesh(shape, material);
      segment.position.set(x, y, 0);
      label.add(segment);
      return segment;
    });

    const digits = [
      [1, 2],
      [0, 1, 3, 4, 6],
      [0, 1, 2, 3, 6],
    ];

    // Nummer nach Staffelreihenfolge setzen, ohne die Geometrie neu zu erzeugen.
    mark.setSectionNumber = (section) => {
      if (!Number.isInteger(section) || section < 1 || section > digits.length) {
        throw new RangeError('Die Abschnittsnummer muss 1, 2 oder 3 sein.');
      }
      const visible = digits[section - 1];
      segments.forEach((segment, index) => {
        segment.visible = visible.includes(index);
      });
      label.position.x = section === 1 ? -0.18 : 0;
    };

    mark.setSectionNumber(1);
  }

  return mark;
}
