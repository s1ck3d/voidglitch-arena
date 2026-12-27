import * as THREE from 'three';

const SIDES = 20;
const TAU = 2 * Math.PI;
const FACET = Math.cos(Math.PI / SIDES);

const tankGeo = {
  box: new THREE.BoxGeometry(1, 1, 1),
  drum: new THREE.CylinderGeometry(1, 1, 1, SIDES),
  round: new THREE.CylinderGeometry(1, 1, 1, 8),
  hopper: new THREE.CylinderGeometry(1, 0.27, 1, SIDES),
  roof: new THREE.CylinderGeometry(0.78, 1, 1, SIDES),
  crown: new THREE.CylinderGeometry(0.30, 1, 1, SIDES),
};

const metal = (color, metalness, roughness) =>
  new THREE.MeshStandardMaterial({ color, metalness, roughness });

const tankMat = {
  ink: metal(0x07141A, 0.40, 0.74),
  petrol: metal(0x1F6A72, 0.48, 0.58),
  steel: metal(0x798892, 0.65, 0.49),
  ivory: metal(0xF3EFE2, 0.30, 0.65),
  coral: metal(0xFF6A3D, 0.18, 0.65),
  ember: metal(0xFFB36B, 0.22, 0.58),
  status: new THREE.MeshStandardMaterial({
    color: 0x5FF5E1,
    emissive: 0x5FF5E1,
    emissiveIntensity: 1.3,
    roughness: 0.34,
  }),
};

export function createTank(variant = 'a') {
  const g = new THREE.Group();
  const b = variant === 'b';
  g.name = `Glutwerk 04 | Regolith-Tank ${b ? 'B' : 'A'}`;

  const m = tankMat;
  const shell = b ? m.steel : m.petrol;
  const rings = b ? m.petrol : m.steel;
  const batches = new Map();
  const dummy = new THREE.Object3D();

  function add(geo, mat, x, y, z, sx, sy, sz, rx = 0, ry = 0, rz = 0) {
    const key = `${geo.id}:${mat.id}`;
    if (!batches.has(key)) batches.set(key, { geo, mat, matrices: [] });
    dummy.position.set(x, y, z);
    dummy.rotation.set(rx, ry, rz, 'YXZ');
    dummy.scale.set(sx, sy, sz);
    dummy.updateMatrix();
    batches.get(key).matrices.push(dummy.matrix.clone());
  }

  const box = (mat, ...args) => add(tankGeo.box, mat, ...args);

  function cylinder(geo, mat, radius, y, height, x = 0, z = 0, rx = 0) {
    add(geo, mat, x, y, z, radius, height, radius, rx);
  }

  const drum = (mat, r, y, h) => cylinder(tankGeo.drum, mat, r, y, h);
  const round = (mat, ...args) => cylinder(tankGeo.round, mat, ...args);

  // Lokaler Rahmen: u tangential, r radial, y nach oben.
  function radialBox(mat, angle, u, y, r, w, h, d, tilt = 0) {
    const s = Math.sin(angle);
    const c = Math.cos(angle);
    box(mat, r * s + u * c, y, r * c - u * s, w, h, d, 0, angle, tilt);
  }

  // Mantel, Trichter und zweistufiges Dach.
  drum(shell, 2.47, 5.20, 5.10);
  cylinder(tankGeo.hopper, shell, 2.47, 1.875, 1.55);
  cylinder(tankGeo.roof, shell, 2.47, 8.02, 0.54);
  cylinder(tankGeo.crown, rings, 2.47 * 0.78, 8.48, 0.38);
  round(m.ink, 0.31, 8.76, 0.20);
  round(m.steel, 0.39, 8.93, 0.14);

  // Umlaufende Verstärkungsringe mit dunkler Trennfuge.
  for (const [y, h] of [[2.66, 0.22], [4.18, 0.14], [6.35, 0.14], [7.76, 0.20]]) {
    drum(m.ink, 2.50, y - h * 0.53, h * 0.36);
    drum(rings, 2.54, y, h);
  }

  // Segmentiertes Ringfundament und sechs Stützen mit Kopfplatten.
  for (let i = 0; i < 24; i++) {
    radialBox(m.ink, i * TAU / 24, 0, 0.12, 2.02, 0.51, 0.24, 0.72);
  }
  for (let i = 0; i < 6; i++) {
    const a = (i + 0.5) * TAU / 6;
    radialBox(m.steel, a, 0, 0.30, 2.02, 0.56, 0.12, 0.65);
    radialBox(rings, a, 0, 1.49, 2.02, 0.28, 2.30, 0.34);
    radialBox(m.ink, a, 0, 0.61, 2.02, 0.35, 0.50, 0.41);
    radialBox(m.steel, a, 0, 2.56, 1.98, 0.43, 0.19, 0.91);
    for (const u of [-0.20, 0.20]) {
      for (const r of [1.80, 2.24]) {
        round(m.ink, 0.045, 0.385, 0.05,
          r * Math.sin(a) + u * Math.cos(a),
          r * Math.cos(a) - u * Math.sin(a));
      }
    }
  }

  // Bodenabgang mit Absperrgehäuse und nach vorn gerichtetem Flansch.
  round(m.steel, 0.72, 1.12, 0.14);
  round(m.ink, 0.31, 0.89, 0.43);
  box(m.petrol, 0, 0.69, 0, 0.63, 0.58, 0.62);
  round(m.steel, 0.22, 0.69, 0.99, 0, 0.73, Math.PI / 2);
  round(m.ink, 0.27, 0.69, 0.12, 0, 0.88, Math.PI / 2);
  round(m.steel, 0.34, 0.69, 0.15, 0, 1.24, Math.PI / 2);
  round(m.ink, 0.23, 0.69, 0.04, 0, 1.32, Math.PI / 2);
  for (let i = 0; i < 6; i++) {
    const a = i * TAU / 6;
    round(m.ember, 0.029, 0.69 + 0.28 * Math.cos(a), 0.04,
      0.28 * Math.sin(a), 1.33, Math.PI / 2);
  }

  // Korallfarbene Schrägstreifen, bündig auf den Mantelfacetten.
  drum(m.ink, 2.50, 3.11, 0.40);
  for (let i = 0; i < SIDES; i++) {
    const a = (i + 0.5) * TAU / SIDES;
    for (const u of [-0.17, 0.17]) {
      radialBox(m.coral, a, u, 3.11, 2.50 * FACET + 0.007,
        0.13, 0.33, 0.02, -0.43);
    }
  }

  // Leiter, Wandhalter und oberer Übertritt.
  const ladderZ = 2.68;
  for (const x of [-0.25, 0.25]) {
    box(m.steel, x, 4.42, ladderZ, 0.07, 7.94, 0.08);
    box(m.steel, x, 8.36, 2.43, 0.07, 0.08, 0.57);
    for (const y of [2.67, 4.18, 6.35, 7.76]) {
      box(m.ink, x, y, 2.56, 0.11, 0.12, 0.26);
    }
  }
  for (let i = 0; i < 23; i++) {
    box(i < 2 ? m.ember : m.steel, 0, 0.56 + i * 0.34, ladderZ,
      0.49, 0.055, 0.065);
  }
  box(m.steel, 0, 7.91, 2.52, 0.64, 0.09, 0.38);

  // Typenschild und Statusleuchte neben der Leiter.
  const panel = TAU / SIDES * 1.5;
  const face = 2.47 * FACET;
  radialBox(m.ink, panel, 0, 5.11, face + 0.026, 0.52, 0.38, 0.08);
  radialBox(m.ivory, panel, 0, 5.11, face + 0.069, 0.46, 0.32, 0.016);
  radialBox(m.ink, panel, -0.09, 5.15, face + 0.080, 0.19, 0.047, 0.008);
  radialBox(m.ink, panel, -0.13, 5.07, face + 0.080, 0.11, 0.033, 0.008);
  radialBox(m.coral, panel, 0.14, 5.11, face + 0.080, 0.075, 0.14, 0.008);

  radialBox(m.ink, panel, 0, 5.68, face + 0.094, 0.28, 0.19, 0.23);
  radialBox(m.status, panel, 0, 5.68, face + 0.217, 0.19, 0.075, 0.04);

  for (const { geo, mat, matrices } of batches.values()) {
    const mesh = new THREE.InstancedMesh(geo, mat, matrices.length);
    matrices.forEach((matrix, i) => mesh.setMatrixAt(i, matrix));
    mesh.instanceMatrix.needsUpdate = true;
    mesh.computeBoundingSphere();
    mesh.castShadow = mat !== m.status;
    mesh.receiveShadow = true;
    g.add(mesh);
  }

  return g;
}
