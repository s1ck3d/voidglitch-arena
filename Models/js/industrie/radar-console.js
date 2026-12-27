import * as THREE from 'three';

const palette = {
  ink: 0x07141a,
  petrol: 0x1f6a72,
  steel: 0x798892,
  ivory: 0xf3efe2,
  teal: 0x5ff5e1,
  coral: 0xff6a3d,
  ember: 0xffb36b,
};

const boxGeometry = new THREE.BoxGeometry(1, 1, 1);
const cylinderGeometry = new THREE.CylinderGeometry(0.5, 0.5, 1, 16);

const metal = (color) =>
  new THREE.MeshStandardMaterial({ color, metalness: 0.58, roughness: 0.5 });

const plastic = (color) =>
  new THREE.MeshStandardMaterial({ color, roughness: 0.68 });

const emissive = (color, emissiveColor, emissiveIntensity) =>
  new THREE.MeshStandardMaterial({
    color,
    emissive: emissiveColor,
    emissiveIntensity,
    roughness: 0.42,
  });

const mat = {
  ink: plastic(palette.ink),
  petrol: metal(palette.petrol),
  steel: metal(palette.steel),
  ivory: plastic(palette.ivory),
  coral: plastic(palette.coral),
  ember: plastic(palette.ember),
  glass: emissive(palette.ink, palette.teal, 0.16),
  grid: emissive(palette.petrol, palette.teal, 0.35),
  signal: emissive(palette.teal, palette.teal, 1.45),
};

export function createRadarConsole(variant = 'a') {
  const tower = variant === 'b';
  const group = new THREE.Group();
  group.name = `NULLSPUR_RadarConsole_${tower ? 'B' : 'A'}`;

  const batches = new Map();
  const dummy = new THREE.Object3D();

  function part(geometry, material, x, y, z, w, h, d, rx = 0, ry = 0, rz = 0) {
    if (!batches.has(geometry)) batches.set(geometry, new Map());
    const byMaterial = batches.get(geometry);
    if (!byMaterial.has(material)) byMaterial.set(material, []);

    dummy.position.set(x, y, z);
    dummy.rotation.set(rx, ry, rz, 'XYZ');
    dummy.scale.set(w, h, d);
    dummy.updateMatrix();
    byMaterial.get(material).push(dummy.matrix.clone());
  }

  const box = (...args) => part(boxGeometry, ...args);
  const disc = (material, x, y, z, diameter, depth) =>
    part(cylinderGeometry, material, x, y, z, diameter, depth, diameter, Math.PI / 2);

  // +Z ist die Bedienseite; die Unterkante des Sockels liegt auf y = 0.
  box(mat.steel, 0, 0.060, 0, 1.40, 0.120, 0.80);
  box(mat.ink, 0, 0.139, -0.025, 1.24, 0.045, 0.64);
  box(mat.ink, 0, 0.061, 0.401, 1.30, 0.092, 0.006);
  for (const side of [-1, 1]) {
    for (let i = 0; i < 5; i++) {
      box(mat.coral, side * (0.402 + i * 0.052), 0.061, 0.407,
        0.019, 0.075, 0.006, 0, 0, -0.52);
    }
  }

  if (tower) {
    box(mat.steel, 0, 0.870, -0.305, 0.94, 1.440, 0.18);
    box(mat.ink, 0, 1.565, -0.305, 0.96, 0.060, 0.19);
    box(mat.petrol, 0, 1.380, -0.211, 0.83, 0.330, 0.018);
    box(mat.petrol, 0, 0.540, -0.120, 0.74, 0.780, 0.23);
    box(mat.steel, -0.310, 1.395, -0.194, 0.16, 0.050, 0.014);
    box(mat.coral, -0.310, 1.468, -0.194, 0.16, 0.022, 0.014);
    for (let i = 0; i < 3; i++) {
      box(i === 0 ? mat.signal : mat.grid, -0.363 + i * 0.050,
        1.320, -0.184, 0.024, 0.015, 0.010);
    }
  } else {
    box(mat.petrol, 0, 0.516, -0.070, 0.86, 0.744, 0.48);
    for (const x of [-0.435, 0.435]) {
      box(mat.steel, x, 0.518, -0.078, 0.036, 0.730, 0.43);
    }
    box(mat.steel, 0.465, 1.257, -0.243, 0.080, 0.230, 0.086);
    box(mat.petrol, 0.322, 1.344, -0.243, 0.360, 0.066, 0.075);
    box(mat.steel, 0.175, 1.396, -0.234, 0.096, 0.132, 0.110);
  }

  const doorZ = tower ? 0.002 : 0.177;
  box(mat.ink, -0.042, 0.500, doorZ, 0.56, 0.51, 0.025);
  box(mat.steel, -0.220, 0.674, doorZ + 0.018, 0.090, 0.032, 0.018);
  box(mat.ember, -0.092, 0.674, doorZ + 0.017, 0.104, 0.026, 0.012);
  for (let i = 0; i < 6; i++) {
    box(mat.steel, -0.237 + i * 0.073, 0.360, doorZ + 0.017,
      0.048, 0.075, 0.013);
  }

  // Kabelkanal mit sichtbaren Haltebügeln und abgewinkeltem Auslass.
  const ductX = tower ? 0.478 : 0.446;
  const ductZ = tower ? -0.122 : 0.106;
  box(mat.ink, ductX, 0.547, ductZ, 0.088, 0.704, 0.085);
  box(mat.ink, ductX, 0.854, ductZ - 0.044, 0.088, 0.090, 0.173);
  for (const y of [0.253, 0.475, 0.697, 0.798]) {
    box(mat.steel, ductX, y, ductZ, 0.107, 0.027, 0.101);
  }

  box(mat.ink, 0, 0.890, -0.027, 1.07, 0.190, 0.49);

  // Alle Einbauten folgen der Schräge des Pults.
  const tilt = 0.28;
  const c = Math.cos(tilt);
  const s = Math.sin(tilt);
  function deck(material, x, y, z, w, h, d, pitch = 0, yaw = 0) {
    box(material, x, 1.020 + c * y - s * z, 0.015 + s * y + c * z,
      w, h, d, tilt + pitch, yaw);
  }

  deck(mat.petrol, 0, 0, 0, 1.30, 0.240, 0.620);
  for (const x of [-0.610, 0.610]) {
    deck(mat.steel, x, 0.128, 0, 0.047, 0.024, 0.591);
  }
  deck(mat.steel, 0, 0.127, 0.286, 1.145, 0.020, 0.040);

  // Cyan-Display mit Raster, Messkurve und Statusbalken.
  deck(mat.ink, -0.177, 0.135, -0.098, 0.711, 0.038, 0.285);
  deck(mat.glass, -0.177, 0.154, -0.098, 0.638, 0.012, 0.223);
  for (let i = 0; i < 6; i++) {
    deck(mat.grid, -0.451 + i * 0.082, 0.162, -0.099, 0.004, 0.004, 0.151);
  }
  for (const z of [-0.174, -0.123, -0.074, -0.024]) {
    deck(mat.grid, -0.247, 0.162, z, 0.411, 0.004, 0.004);
  }

  const trace = [
    [-0.450, -0.077], [-0.391, -0.077], [-0.345, -0.114],
    [-0.290, -0.068], [-0.242, -0.145], [-0.193, -0.113],
    [-0.138, -0.159], [-0.084, -0.108], [-0.043, -0.108],
  ];
  for (let i = 1; i < trace.length; i++) {
    const [x0, z0] = trace[i - 1];
    const [x1, z1] = trace[i];
    const dx = x1 - x0;
    const dz = z1 - z0;
    deck(mat.signal, (x0 + x1) / 2, 0.167, (z0 + z1) / 2,
      Math.hypot(dx, dz) + 0.004, 0.005, 0.008, 0, -Math.atan2(dz, dx));
  }
  for (let i = 0; i < 3; i++) {
    deck(i === 0 ? mat.signal : mat.grid, 0.059, 0.163, -0.147 + i * 0.048,
      0.088 - i * 0.017, 0.004, 0.013);
  }

  deck(mat.ink, -0.182, 0.132, 0.166, 0.710, 0.027, 0.137);
  for (let i = 0; i < 7; i++) {
    const x = -0.466 + i * 0.095;
    deck(i === 6 ? mat.coral : mat.ivory, x, 0.155, 0.170,
      0.065, 0.030, 0.064);
    if (i === 1 || i === 4) {
      deck(mat.signal, x, 0.173, 0.170, 0.033, 0.006, 0.012);
    }
  }

  deck(mat.ink, 0.395, 0.131, -0.060, 0.284, 0.031, 0.341);
  for (const x of [0.322, 0.468]) {
    deck(mat.steel, x, 0.153, -0.063, 0.073, 0.022, 0.064);
    deck(mat.steel, x, 0.184, -0.055, 0.022, 0.066, 0.026, 0.32);
    deck(mat.ivory, x, 0.215, -0.044, 0.034, 0.025, 0.040, 0.32);
    deck(mat.signal, x, 0.151, -0.159, 0.040, 0.012, 0.016);
  }
  deck(mat.ember, 0.395, 0.151, 0.071, 0.201, 0.014, 0.022);

  // Rundschirm: am Ausleger (A) oder direkt in der Turmfront (B).
  const rx = tower ? 0.184 : 0.175;
  const ry = tower ? 1.397 : 1.408;
  const rz = tower ? -0.192 : -0.173;
  disc(mat.steel, rx, ry, rz, 0.362, 0.088);
  disc(mat.ink, rx, ry, rz + 0.045, 0.327, 0.018);
  disc(mat.glass, rx, ry, rz + 0.054, 0.297, 0.010);

  for (const radius of [0.071, 0.121]) {
    for (let i = 0; i < 16; i++) {
      const a = (i + 0.5) * Math.PI / 8;
      box(mat.grid, rx + Math.cos(a) * radius, ry + Math.sin(a) * radius,
        rz + 0.061, 2 * radius * Math.tan(Math.PI / 16) * 0.86,
        0.004, 0.004, 0, 0, a + Math.PI / 2);
    }
  }

  box(mat.grid, rx, ry, rz + 0.062, 0.260, 0.003, 0.004);
  box(mat.grid, rx, ry, rz + 0.062, 0.003, 0.260, 0.004);
  const sweep = 0.89;
  const reach = 0.133;
  box(mat.signal, rx + Math.cos(sweep) * reach / 2,
    ry + Math.sin(sweep) * reach / 2, rz + 0.065,
    reach, 0.006, 0.004, 0, 0, sweep);
  disc(mat.signal, rx - 0.063, ry + 0.043, rz + 0.065, 0.014, 0.005);
  disc(mat.signal, rx + 0.080, ry - 0.035, rz + 0.065, 0.010, 0.005);

  for (const [geometry, byMaterial] of batches) {
    for (const [material, matrices] of byMaterial) {
      const mesh = new THREE.InstancedMesh(geometry, material, matrices.length);
      for (let i = 0; i < matrices.length; i++) mesh.setMatrixAt(i, matrices[i]);
      mesh.instanceMatrix.needsUpdate = true;
      const lit = material === mat.signal || material === mat.grid || material === mat.glass;
      mesh.castShadow = !lit;
      mesh.receiveShadow = !lit;
      mesh.computeBoundingBox();
      mesh.computeBoundingSphere();
      group.add(mesh);
    }
  }

  return group;
}
