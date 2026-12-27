// lichtspiel-exposure-pad.js
import * as THREE from 'three';

const OUTER_RADIUS = 1.3;
const FRAME_INNER_RADIUS = 1.16;
const HEIGHT = 0.02;
const SEGMENTS = 128;
const TAU = Math.PI * 2;

export function createLichtspielExposurePad(variant = 'a') {
  const pad = new THREE.Group();
  pad.name = 'LichtspielExposurePad';
  pad.userData.collidable = false;
  pad.userData.interactionRadius = OUTER_RADIUS;

  function addMesh(name, geometry, color, y = 0) {
    const mesh = new THREE.Mesh(
      geometry,
      new THREE.MeshBasicMaterial({ color }),
    );
    mesh.name = name;
    mesh.rotation.x = -Math.PI / 2;
    mesh.position.y = y;
    mesh.userData.collidable = false;
    mesh.raycast = () => {};
    pad.add(mesh);
    return mesh;
  }

  const frame = new THREE.Shape();
  frame.absarc(0, 0, OUTER_RADIUS, 0, TAU, false);

  const opening = new THREE.Path();
  opening.absarc(0, 0, FRAME_INNER_RADIUS, 0, TAU, true);
  frame.holes.push(opening);

  if (variant === 'b') {
    for (let i = 0; i < 32; i += 1) {
      const angle = i * TAU / 32;
      const cos = Math.cos(angle);
      const sin = Math.sin(angle);
      const slot = new THREE.Path();
      const corners = [
        [1.205, -0.045],
        [1.205, 0.045],
        [1.255, 0.045],
        [1.255, -0.045],
      ];

      corners.forEach(([radial, tangent], index) => {
        const x = radial * cos - tangent * sin;
        const y = radial * sin + tangent * cos;
        if (index === 0) slot.moveTo(x, y);
        else slot.lineTo(x, y);
      });

      slot.closePath();
      frame.holes.push(slot);
    }
  }

  addMesh(
    'Filmrahmen',
    new THREE.ExtrudeGeometry(frame, {
      depth: HEIGHT,
      bevelEnabled: false,
      curveSegments: SEGMENTS / 2,
    }),
    0xfff4df,
  );

  addMesh(
    'Fortschrittsspur',
    new THREE.RingGeometry(0.98, 1.10, SEGMENTS),
    0x38343a,
    0.017,
  );

  const progressGeometry = new THREE.RingGeometry(
    1.00, 1.08, SEGMENTS, 1, Math.PI / 2, TAU,
  );
  const progressArc = addMesh(
    'Bedienfortschritt',
    progressGeometry,
    0xffcc78,
    0.019,
  );
  // Der Fortschrittsbogen startet bei −Z und wächst im Uhrzeigersinn.
  progressArc.scale.x = -1;

  // Der Aufrufer setzt den lokalen Bedienfortschritt auf einen Wert von 0 bis 1.
  pad.setProgress = (value) => {
    const progress = Number.isFinite(value) ? Math.min(1, Math.max(0, value)) : 0;
    const visibleSegments = Math.round(progress * SEGMENTS);
    progressGeometry.setDrawRange(0, visibleSegments * 6);
    progressArc.visible = visibleSegments > 0;
  };

  pad.setProgress(0);
  return pad;
}
