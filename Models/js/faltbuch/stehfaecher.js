// faltbuch-standing-fan.js
// Ursprung: Bodenmitte. Im Level am Südrand außerhalb der Laufwege platzieren.
import * as THREE from 'three';

export function createFaltbuchStandingFan(variant = 'a') {
  const root = new THREE.Group();
  root.name = 'Faltbuch · Stehfächer';
  const fan = new THREE.Group();
  const hubY = 0.95;
  fan.position.y = hubY;
  root.add(fan);

  const mat = (color) => new THREE.MeshStandardMaterial({
    color, roughness: 0.82, side: THREE.DoubleSide,
  });
  const oak = mat(0x815338), brass = mat(0xb78b4f);

  function cylinder(parent, top, bottom, height, material, y, z = 0, face = false) {
    const mesh = new THREE.Mesh(new THREE.CylinderGeometry(top, bottom, height, 32), material);
    mesh.position.set(0, y, z);
    if (face) mesh.rotation.x = Math.PI / 2;
    parent.add(mesh);
  }

  cylinder(root, 0.57, 0.7, 0.18, oak, 0.09);
  cylinder(root, 0.14, 0.23, 0.78, oak, 0.56);
  cylinder(root, 0.24, 0.24, 0.045, brass, 0.205);
  cylinder(fan, 0.2, 0.2, 0.19, oak, 0, 0.015, true);
  cylinder(fan, 0.105, 0.105, 0.025, brass, 0, 0.12, true);

  const span = 28, arc = Math.PI * 0.46;
  const xRadius = 3 / Math.sin(arc);
  const paper = [[], []], edging = [], ink = [];

  function point(r, u, lift) {
    const a = (2 * u / span - 1) * arc;
    const ridge = 1 - Math.abs(u % 2 - 1);
    return [
      r * xRadius * Math.sin(a),
      r * (4.2 - hubY) * Math.cos(a),
      r * (-0.17 + 0.49 * ridge) + lift,
    ];
  }

  function band(out, r0, r1, u0, u1, lift = 0) {
    const steps = Math.ceil((u1 - u0) * 4);
    const du = (u1 - u0) / steps;
    for (let i = 0; i < steps; i++) {
      const a = u0 + du * i, b = u0 + du * (i + 1);
      const p = point(r0, a, lift), q = point(r0, b, lift);
      const s = point(r1, a, lift), t = point(r1, b, lift);
      out.push(...p, ...q, ...t, ...p, ...t, ...s);
    }
  }

  for (let u = 0; u < span; u++) {
    band(paper[u % 2], 0.01, 1, u, u + 1);
    if (u % 2 === 0) band(edging, 0.035, 0.99, u, u + 0.06, 0.012);
    if (variant === 'b') {
      band(ink, 0.31, 0.89, u + 0.42, u + 0.50, 0.018);
      band(ink, 0.52, 0.92, u + 0.62, u + 0.67, 0.018);
    }
  }

  band(edging, 0.975, 1, 0, span, 0.012);
  band(edging, 0.035, 0.99, span - 0.06, span, 0.012);
  if (variant !== 'b') {
    for (const r of [0.40, 0.59, 0.78, 0.90]) {
      band(ink, r, r + 0.009, 0, span, 0.018);
    }
  }

  function surface(vertices, material) {
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.Float32BufferAttribute(vertices, 3));
    geometry.computeVertexNormals();
    fan.add(new THREE.Mesh(geometry, material));
  }

  surface(paper[0], mat(0xf4dfb2));
  surface(paper[1], mat(0xe7bc8b));
  surface(edging, oak);
  surface(ink, mat(0x34636b));

  // Optional pro Frame mit t in Sekunden aufrufen.
  root.userData.update = (t) => {
    fan.rotation.y = 0.045 * Math.sin(t * 0.65);
  };
  return root;
}
