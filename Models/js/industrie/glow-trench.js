import * as THREE from 'three';

export function createGlowTrench(variant = 'a') {
  // 8 m entlang X, 3 m entlang Z; Unterseite y=0, Rahmenoberkante y=0,60 m.
  const group = new THREE.Group();
  group.name = `Glutrinne_${variant}`;

  const ink = '#07141A';
  const coral = '#FF6A3D';
  const ember = '#FFB36B';
  const material = (color, roughness, metalness = 0, extra = {}) =>
    new THREE.MeshStandardMaterial({ color, roughness, metalness, ...extra });

  const concrete = material(ink, 0.98);
  const blackSteel = material(ink, 0.66, 0.55);
  const steel = material('#798892', 0.72, 0.45);
  const petrol = material('#1F6A72', 0.85, 0.2);
  const warning = material(coral, 0.88);
  const hotBed = material(ink, 0.98, 0, {
    emissive: coral, emissiveIntensity: 0.23,
  });
  const hotPatch = material(coral, 0.98, 0, {
    emissive: coral, emissiveIntensity: 0.38,
  });
  const hotFleck = material(ember, 0.94, 0, {
    emissive: ember, emissiveIntensity: 0.48,
  });
  const steam = material('#F3EFE2', 1, 0, {
    transparent: true, opacity: 0.16, depthWrite: false,
  });

  const cube = new THREE.BoxGeometry(1, 1, 1);
  const hex = new THREE.CylinderGeometry(0.5, 0.5, 1, 6);
  const wisp = new THREE.CylinderGeometry(0.22, 0.5, 1, 5);
  const batches = new Map();
  const pose = new THREE.Object3D();

  function part(geometry, mat, x, y, z, sx, sy, sz, yaw = 0, tilt = 0) {
    if (!batches.has(geometry)) batches.set(geometry, new Map());
    const byMaterial = batches.get(geometry);
    if (!byMaterial.has(mat)) byMaterial.set(mat, []);
    pose.position.set(x, y, z);
    pose.rotation.set(0, yaw, tilt);
    pose.scale.set(sx, sy, sz);
    pose.updateMatrix();
    byMaterial.get(mat).push(pose.matrix.clone());
  }

  const box = (...args) => part(cube, ...args);

  // Durchgehende Bodenwanne; Wände und Rand lassen den Innenraum frei.
  box(concrete, 0, 0.05, 0, 8, 0.10, 3);
  box(blackSteel, 0, 0.13, 0, 7.28, 0.08, 2.28);
  box(hotBed, 0, 0.172, 0, 7.06, 0.012, 1.78);

  for (const side of [-1, 1]) {
    box(concrete, 0, 0.30, side * 1.32, 8, 0.40, 0.36);
    box(concrete, side * 3.82, 0.30, 0, 0.36, 0.40, 2.28);
    box(blackSteel, 0, 0.545, side * 1.29, 7.16, 0.09, 0.42);
    box(blackSteel, side * 3.79, 0.545, 0, 0.42, 0.09, 3);

    // Stählerne Außenlippen: Sie legen die Anschlusskante bei y=0,60 fest.
    box(steel, 0, 0.575, side * 1.463, 7.84, 0.05, 0.07);
    box(steel, side * 3.955, 0.575, 0, 0.07, 0.05, 3);

    for (let i = 0; i < 8; i++) {
      const x = (i - 3.5) * 0.89;
      box(blackSteel, x, 0.285, side * 1.11, 0.86, 0.33, 0.06);
      box(petrol, x, 0.425, side * 1.071, 0.80, 0.05, 0.018);
    }
    box(blackSteel, side * 3.61, 0.285, 0, 0.06, 0.33, 2.16);

    // Korallfarbene Warnstreifen, knapp über der Deckfläche.
    for (const end of [-1, 1]) {
      for (let i = 0; i < 4; i++) {
        box(warning, end * (2.25 + i * 0.32), 0.591, side * 1.255,
          0.21, 0.004, 0.099, side * Math.PI / 4);
      }
    }

    for (const z of [-1.15, -0.50, 0.50, 1.15]) {
      part(hex, steel, side * 3.76, 0.594, z, 0.085, 0.012, 0.085);
    }
    box(warning, side * 3.74, 0.591, 0, 0.12, 0.004, 0.50);

    // Zwei eingelassene Dampfauslässe mit starren, kantigen Schwaden.
    const ventX = side * 1.68;
    const ventZ = side * 0.965;
    box(blackSteel, ventX, 0.26, ventZ, 0.56, 0.07, 0.23);
    for (let i = -2; i <= 2; i++) {
      box(steel, ventX + i * 0.09, 0.299, ventZ, 0.026, 0.014, 0.18);
    }
    part(wisp, steam, ventX - side * 0.10, 0.404, ventZ,
      0.11, 0.20, 0.077, 0, side * 0.29);
    part(wisp, steam, ventX + side * 0.12, 0.365, ventZ - side * 0.025,
      0.074, 0.117, 0.060, 0, -side * 0.36);
  }

  // Reproduzierbare, breit gestreute Glutinseln; keine Zeitabhängigkeit.
  let seed = 2166136261;
  for (const char of String(variant)) {
    seed = Math.imul(seed ^ char.codePointAt(0), 16777619) >>> 0;
  }
  const random = () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  };

  for (let i = 0; i < 9; i++) {
    for (const lane of [-1, 1]) {
      const x = (i - 4) * 0.76 + (random() - 0.5) * 0.12;
      const z = lane * (0.37 + (random() - 0.5) * 0.28);
      const length = 0.22 + random() * 0.41;
      const width = 0.14 + random() * 0.22;
      const yaw = (random() - 0.5) * 0.32;
      box(hotPatch, x, 0.179, z, length, 0.004, width, yaw);
      if (random() < 0.42) {
        box(hotFleck, x, 0.182, z, length * 0.37, 0.003, width * 0.35, yaw);
      }
    }
  }

  for (const [geometry, byMaterial] of batches) {
    for (const [mat, matrices] of byMaterial) {
      const mesh = new THREE.InstancedMesh(geometry, mat, matrices.length);
      matrices.forEach((matrix, i) => mesh.setMatrixAt(i, matrix));
      mesh.instanceMatrix.needsUpdate = true;
      mesh.computeBoundingBox();
      mesh.computeBoundingSphere();
      mesh.castShadow = mat === concrete || mat === blackSteel || mat === steel;
      mesh.receiveShadow = mat !== steam;
      group.add(mesh);
    }
  }

  return group;
}
