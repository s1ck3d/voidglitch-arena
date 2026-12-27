import * as THREE from 'three';

const craneGeometry = {
  box: new THREE.BoxGeometry(1, 1, 1),
  cylinder: new THREE.CylinderGeometry(0.5, 0.5, 1, 8, 1),
};

const metal = (color, roughness, metalness) =>
  new THREE.MeshStandardMaterial({ color, roughness, metalness });

const craneMaterial = {
  ink: metal(0x07141a, 0.77, 0.30),
  petrol: metal(0x1f6a72, 0.59, 0.40),
  steel: metal(0x798892, 0.53, 0.58),
  ivory: metal(0xf3efe2, 0.72, 0.14),
  coral: metal(0xff6a3d, 0.60, 0.24),
  ember: new THREE.MeshStandardMaterial({
    color: 0xffb36b, emissive: 0xffb36b, emissiveIntensity: 0.85,
    roughness: 0.40,
  }),
  teal: new THREE.MeshStandardMaterial({
    color: 0x5ff5e1, emissive: 0x5ff5e1, emissiveIntensity: 0.50,
    roughness: 0.42,
  }),
};

export function createGantryCrane(variant = 'a') {
  const root = new THREE.Group();
  root.name = 'Glutwerk 04 / Portalkran';
  // Lokale Kollisionsboxen für das Spiel; nur die Sockel sind begehbar.
  const colliders = root.userData.colliders = [];

  const batches = new Map();
  const pose = new THREE.Object3D();
  const up = new THREE.Vector3(0, 1, 0);
  const direction = new THREE.Vector3();
  const rotation = new THREE.Quaternion();

  function put(shape, material, x, y, z, sx, sy, sz, q, part = 'Deko') {
    const key = `${part}/${shape}/${material}`;
    if (!batches.has(key)) {
      batches.set(key, { shape, material, matrices: [] });
    }
    pose.position.set(x, y, z);
    pose.scale.set(sx, sy, sz);
    if (q) pose.quaternion.copy(q);
    else pose.quaternion.identity();
    pose.updateMatrix();
    batches.get(key).matrices.push(pose.matrix.clone());
  }

  const box = (material, x, y, z, sx, sy, sz) =>
    put('box', material, x, y, z, sx, sy, sz);

  function link(shape, material, a, b, width, depth = width) {
    direction.set(b[0] - a[0], b[1] - a[1], b[2] - a[2]);
    const length = direction.length();
    rotation.setFromUnitVectors(up, direction.multiplyScalar(1 / length));
    put(shape, material,
      (a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2,
      width, length, depth, rotation);
  }

  // Zwei ausgestreifte Stützenböcke, je einer an jedem Ende der Z-Spannweite.
  for (const end of [-1, 1]) {
    const z = end * 3.72;
    put('box', 'ink', 0, 0.12, z, 2.98, 0.24, 1.04, null, 'Stützenfuß');
    colliders.push({
      type: 'box', center: [0, 0.12, z], size: [2.98, 0.24, 1.04],
      walkable: true,
    });

    box('steel', 0, 0.33, z, 2.36, 0.18, 0.76);
    box('ink', 0, 1.08, z, 1.78, 0.26, 0.37);
    box('petrol', 0, 7.90, z, 2.42, 0.42, 0.56);

    for (const side of [-1, 1]) {
      const x = side * 0.85;
      box('petrol', x, 4.19, z, 0.44, 7.54, 0.46);
      box('petrol', x, 0.67, z, 0.64, 0.50, 0.66);
      box('steel', x + side * 0.225, 4.35, z, 0.04, 6.72, 0.26);
      box('ink', x, 7.78, z, 0.60, 0.28, 0.62);

      for (const dz of [-0.25, 0.25]) {
        put('cylinder', 'ink', x + side * 0.24, 0.45, z + dz,
          0.10, 0.06, 0.10);
      }

      link('box', 'petrol', [x, 6.85, z], [x, 8.25, z - end * 1.12],
        0.24, 0.27);
    }

    for (const [lo, hi] of [[1.18, 3.30], [3.30, 5.50], [5.50, 7.76]]) {
      link('box', 'steel', [-0.79, lo, z - 0.09], [0.79, hi, z - 0.09],
        0.14, 0.12);
      link('box', 'steel', [0.79, lo, z + 0.09], [-0.79, hi, z + 0.09],
        0.14, 0.12);
    }

    box('ink', 1.12, 1.58, z, 0.19, 0.54, 0.34);
    box('ivory', 1.221, 1.71, z, 0.018, 0.07, 0.19);
    box('teal', 1.222, 1.55, z + 0.065, 0.020, 0.065, 0.065);
  }

  // Brücke: zwei Längsträger mit Flanschen und aufgesetzten Laufschienen.
  for (const side of [-1, 1]) {
    const x = side * 0.85;
    box('petrol', x, 8.55, 0, 0.34, 0.69, 8.12);
    box('ink', x, 8.18, 0, 0.49, 0.10, 8.12);
    box('petrol', x, 8.91, 0, 0.49, 0.12, 8.12);
    box('steel', x, 9.02, 0, 0.11, 0.10, 8.03);

    for (const z of [-2.72, -1.80, -0.90, 0, 0.90, 1.80, 2.72]) {
      box('steel', x + side * 0.18, 8.54, z, 0.055, 0.62, 0.085);
    }

    for (const end of [-1, 1]) {
      box('coral', x, 9.13, end * 3.92, 0.23, 0.17, 0.20);
      const panelZ = end * 3.58;
      box('ink', x + side * 0.183, 8.56, panelZ, 0.034, 0.32, 0.88);
      for (let i = -2; i <= 2; i++) {
        const px = x + side * 0.205;
        const pz = panelZ + i * 0.145;
        link('box', 'coral', [px, 8.44, pz - 0.050],
          [px, 8.68, pz + 0.050], 0.014, 0.065);
      }
    }
  }

  for (const z of [-3.89, -2.58, 0, 2.58, 3.89]) {
    box('petrol', 0, 8.54, z, 1.40, 0.48, 0.26);
  }

  // Laufkatze: vier Räder, Fahrrahmen und Seiltrommel.
  const trolleyZ = variant === 'b' ? 1.47 : -1.24;
  const hookY = variant === 'b' ? 4.92 : 5.88;

  for (const x of [-0.85, 0.85]) {
    for (const dz of [-0.38, 0.38]) {
      const z = trolleyZ + dz;
      link('cylinder', 'steel', [x - 0.11, 9.22, z],
        [x + 0.11, 9.22, z], 0.30);
    }
    box('ink', x, 9.31, trolleyZ, 0.27, 0.21, 1.12);
  }

  box('ink', 0, 9.28, trolleyZ, 1.51, 0.14, 0.94);
  box('coral', 0, 9.44, trolleyZ, 1.15, 0.24, 0.76);
  box('ivory', -0.15, 9.44, trolleyZ + 0.386, 0.48, 0.065, 0.018);
  put('cylinder', 'ink', 0.38, 9.59, trolleyZ, 0.23, 0.065, 0.23);
  put('cylinder', 'ember', 0.38, 9.68, trolleyZ, 0.16, 0.13, 0.16);

  link('cylinder', 'steel', [-0.43, 8.99, trolleyZ],
    [0.43, 8.99, trolleyZ], 0.34);
  for (const x of [-0.34, 0.34]) {
    link('cylinder', 'ink', [x - 0.045, 8.99, trolleyZ],
      [x + 0.045, 8.99, trolleyZ], 0.42);
  }

  for (const x of [-0.105, 0.105]) {
    link('cylinder', 'steel', [x, 8.96, trolleyZ + 0.13],
      [x, hookY + 0.16, trolleyZ], 0.035);
  }
  box('coral', 0, hookY, trolleyZ, 0.43, 0.32, 0.30);
  box('ink', 0, hookY - 0.17, trolleyZ, 0.32, 0.06, 0.24);

  // Offene Hakensilhouette in der YZ-Ebene.
  const hook = [
    [0, hookY - 0.16, trolleyZ - 0.03],
    [0, hookY - 0.44, trolleyZ - 0.09],
    [0, hookY - 0.62, trolleyZ + 0.02],
    [0, hookY - 0.65, trolleyZ + 0.21],
    [0, hookY - 0.53, trolleyZ + 0.34],
    [0, hookY - 0.38, trolleyZ + 0.32],
  ];
  for (let i = 1; i < hook.length; i++) {
    link('cylinder', 'steel', hook[i - 1], hook[i], i === hook.length - 1 ? 0.09 : 0.12);
  }

  for (const [name, { shape, material, matrices }] of batches) {
    const mesh = new THREE.InstancedMesh(
      craneGeometry[shape], craneMaterial[material], matrices.length,
    );
    mesh.name = name;
    matrices.forEach((matrix, i) => mesh.setMatrixAt(i, matrix));
    mesh.instanceMatrix.needsUpdate = true;
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    root.add(mesh);
  }

  return root;
}
