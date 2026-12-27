import * as THREE from 'three';

export function createKonzertfluegel(variant = 'a') {
  const isB = variant === 'b';
  const group = new THREE.Group();
  group.name = `Konzertfluegel_${isB ? 'b' : 'a'}`;

  const standard = (color, roughness, metalness = 0) =>
    new THREE.MeshStandardMaterial({ color, roughness, metalness });

  const lacquer = new THREE.MeshPhysicalMaterial({
    color: 0x17121a,
    roughness: 0.24,
    metalness: 0.18,
    clearcoat: 1,
    clearcoatRoughness: 0.13,
  });
  const plum = standard(0x352135, 0.7);
  const charcoal = standard(0x27242a, 0.55);
  const brass = standard(0xc69a52, 0.32, 0.72);
  const ivory = standard(0xf5eee2, 0.28);
  const ebony = standard(0x131218, 0.3);

  function mesh(geometry, material, parent = group) {
    const object = new THREE.Mesh(geometry, material);
    object.castShadow = true;
    object.receiveShadow = true;
    parent.add(object);
    return object;
  }

  function box(w, h, d, x, y, z, material, parent = group) {
    const object = mesh(new THREE.BoxGeometry(w, h, d), material, parent);
    object.position.set(x, y, z);
    return object;
  }

  function cylinder(rt, rb, h, x, y, z, material, sides = 16) {
    const object = mesh(new THREE.CylinderGeometry(rt, rb, h, sides), material);
    object.position.set(x, y, z);
    return object;
  }

  const up = new THREE.Vector3(0, 1, 0);
  const xAxis = new THREE.Vector3(1, 0, 0);

  function rod(from, to, radius, material) {
    const d = new THREE.Vector3().subVectors(to, from);
    const object = mesh(
      new THREE.CylinderGeometry(radius, radius, d.length(), 10),
      material,
    );
    object.position.copy(from).addScaledVector(d, 0.5);
    object.quaternion.setFromUnitVectors(up, d.normalize());
    return object;
  }

  // Gerade Scharnierseite bei −Z, geschwungene Flanke bei +Z.
  // Die Pfadkoordinate −z wird beim Drehen der Geometrie wieder zu +Z.
  function outline(path = new THREE.Shape(), scale = 1) {
    const p = (x, z) => [x * scale, -z * scale];
    path.moveTo(...p(-1.09, -0.765));
    path.lineTo(...p(0.48, -0.765));
    path.bezierCurveTo(...p(1.00, -0.765), ...p(1.31, -0.64), ...p(1.34, -0.38));
    path.bezierCurveTo(...p(1.39, -0.14), ...p(1.20, 0.085), ...p(0.94, 0.13));
    path.bezierCurveTo(...p(0.74, 0.17), ...p(0.59, 0.11), ...p(0.40, 0.22));
    path.bezierCurveTo(...p(0.17, 0.35), ...p(0.12, 0.64), ...p(-0.19, 0.72));
    path.bezierCurveTo(...p(-0.30, 0.755), ...p(-0.47, 0.76), ...p(-0.61, 0.76));
    path.lineTo(...p(-1.09, 0.76));
    path.closePath();
    return path;
  }

  function ring(outer, inner) {
    const shape = outline(new THREE.Shape(), outer);
    shape.holes.push(outline(new THREE.Path(), inner));
    return shape;
  }

  function slab(shape, y, thickness, material, parent = group, z = 0) {
    const geometry = new THREE.ExtrudeGeometry(shape, {
      depth: thickness,
      bevelEnabled: false,
      curveSegments: 22,
    });
    const object = mesh(geometry, material, parent);
    object.rotation.x = -Math.PI / 2;
    object.position.set(0, y, z);
    return object;
  }

  function texture(pixel) {
    const size = 128;
    const data = new Uint8Array(size * size * 4);
    for (let j = 0; j < size; j++) {
      for (let i = 0; i < size; i++) {
        const k = 4 * (j * size + i);
        const [r, g, b] = pixel((i + 0.5) / size, (j + 0.5) / size);
        data[k] = r;
        data[k + 1] = g;
        data[k + 2] = b;
        data[k + 3] = 255;
      }
    }
    const map = new THREE.DataTexture(data, size, size, THREE.RGBAFormat);
    map.colorSpace = THREE.SRGBColorSpace;
    map.magFilter = THREE.LinearFilter;
    map.minFilter = THREE.LinearMipmapLinearFilter;
    map.generateMipmaps = true;
    map.needsUpdate = true;
    return map;
  }

  // Lackkorpus, Pflaumenfilz und umlaufende Messinglinien.
  slab(outline(), 0.615, 0.080, lacquer);
  slab(ring(1, 0.925), 0.695, 0.096, lacquer);
  slab(ring(0.926, 0.909), 0.700, 0.072, plum);
  slab(ring(1.002, 0.997), 0.666, 0.005, brass);
  slab(ring(1.002, 0.997), 0.778, 0.006, brass);

  const woodMap = texture((u, v) => {
    const grain = 5 * Math.sin(190 * v + 1.8 * Math.sin(8 * u + 11 * v))
      + 3 * Math.sin(410 * v + 5 * u);
    return [158 + grain, 107 + grain, 66 + grain];
  });
  const boardMaterial = new THREE.MeshStandardMaterial({
    map: woodMap,
    roughness: 0.66,
  });
  const boardGeometry = new THREE.ShapeGeometry(outline(new THREE.Shape(), 0.919), 22);
  const points = boardGeometry.attributes.position;
  const uv = boardGeometry.attributes.uv;
  for (let i = 0; i < points.count; i++) {
    uv.setXY(i, (points.getX(i) + 1.35) / 2.7, (points.getY(i) + 0.78) / 1.56);
  }
  const board = mesh(boardGeometry, boardMaterial);
  board.rotation.x = -Math.PI / 2;
  board.position.y = 0.698;

  const strings = [];
  for (let i = 0; i < 44; i++) {
    const t = i / 43;
    strings.push(
      -0.92, 0.722, -0.625 + 1.23 * t,
       1.13 - 1.43 * Math.pow(t, 0.85), 0.722, -0.58 + 1.04 * t,
    );
  }
  const stringGeometry = new THREE.BufferGeometry();
  stringGeometry.setAttribute('position', new THREE.Float32BufferAttribute(strings, 3));
  const stringBed = new THREE.LineSegments(
    stringGeometry,
    new THREE.LineBasicMaterial({ color: 0xba985d }),
  );
  stringBed.name = 'Saitenbett';
  group.add(stringBed);
  box(0.036, 0.017, 1.26, -0.91, 0.712, 0, brass);

  // Deckel und Stütze: Der Drehpunkt liegt auf der geraden Korpusseite.
  const lid = new THREE.Group();
  lid.name = 'Fluegeldeckel';
  lid.position.set(0, 0.801, -0.752);
  lid.rotation.x = isB ? -0.125 : -0.25;
  group.add(lid);
  slab(outline(), 0, 0.034, lacquer, lid, 0.752);
  slab(ring(1.002, 0.997), 0.012, 0.005, brass, lid, 0.752);
  slab(outline(new THREE.Shape(), 0.961), -0.005, 0.005, charcoal, lid, 0.752);

  for (const x of [-0.72, -0.07, 0.52]) {
    cylinder(0.011, 0.011, 0.11, x, 0.796, -0.752, brass).rotation.z = Math.PI / 2;
  }
  const propTop = new THREE.Vector3(-0.47, -0.005, 0.652 + 0.752)
    .applyAxisAngle(xAxis, lid.rotation.x)
    .add(lid.position);
  rod(new THREE.Vector3(-0.54, 0.722, 0.643), propTop, 0.012, brass);

  // Spieltisch: 52 weiße und 36 schwarze Tasten von A0 bis C8.
  box(0.26, 0.085, 1.43, -1.22, 0.667, 0, lacquer);
  box(0.010, 0.005, 1.35, -1.348, 0.659, 0, brass);
  box(0.23, 0.007, 1.21, -1.219, 0.713, 0, plum);
  for (const z of [-0.657, 0.657]) {
    box(0.235, 0.042, 0.094, -1.219, 0.730, z, lacquer);
    box(0.198, 0.003, 0.004, -1.219, 0.752, z, brass);
  }

  const pitch = 0.0232;
  const firstZ = -51 * pitch / 2;
  const hasBlackAfter = [true, false, true, true, false, true, true];
  const whiteKeys = new THREE.InstancedMesh(
    new THREE.BoxGeometry(0.224, 0.023, pitch - 0.0013), ivory, 52,
  );
  const blackKeys = new THREE.InstancedMesh(
    new THREE.BoxGeometry(0.126, 0.021, 0.0132), ebony, 36,
  );
  whiteKeys.name = 'Weisse_Tasten';
  blackKeys.name = 'Schwarze_Tasten';
  const matrix = new THREE.Matrix4();
  for (let i = 0, j = 0; i < 52; i++) {
    const z = firstZ + i * pitch;
    whiteKeys.setMatrixAt(i, matrix.makeTranslation(-1.221, 0.729, z));
    if (i < 51 && hasBlackAfter[i % 7]) {
      blackKeys.setMatrixAt(j++, matrix.makeTranslation(-1.164, 0.747, z + pitch / 2));
    }
  }
  for (const keys of [whiteKeys, blackKeys]) {
    keys.instanceMatrix.needsUpdate = true;
    keys.castShadow = true;
    keys.receiveShadow = true;
    group.add(keys);
  }

  // Art-déco-Stufenzier am Frontapron.
  for (let i = -2; i <= 2; i++) {
    box(0.005, 0.019 - 0.005 * Math.abs(i), 0.009,
      -1.351, 0.636, 0.018 * i, brass);
  }

  // Drei konische Beine mit Messingschuhen und Laufrollen; Radunterkante y = 0.
  for (const [x, z] of [[-0.91, -0.62], [-0.91, 0.62], [1.04, -0.34]]) {
    cylinder(0.095, 0.078, 0.034, x, 0.606, z, lacquer, 4).rotation.y = Math.PI / 4;
    cylinder(0.077, 0.038, 0.448, x, 0.373, z, lacquer, 4).rotation.y = Math.PI / 4;
    cylinder(0.042, 0.038, 0.017, x, 0.153, z, brass, 4).rotation.y = Math.PI / 4;
    cylinder(0.037, 0.031, 0.079, x, 0.110, z, brass);
    cylinder(0.037, 0.037, 0.034, x, 0.037, z, charcoal).rotation.x = Math.PI / 2;
    for (const side of [-1, 1]) {
      box(0.036, 0.046, 0.008, x, 0.062, z + side * 0.021, brass);
      cylinder(0.024, 0.024, 0.005, x, 0.037, z + side * 0.025, brass)
        .rotation.x = Math.PI / 2;
    }
  }

  // Pedallyra unter der Tastatur.
  box(0.039, 0.036, 0.28, -0.99, 0.239, 0, lacquer);
  for (const z of [-0.105, 0.105]) {
    rod(new THREE.Vector3(-0.99, 0.25, z), new THREE.Vector3(-0.94, 0.616, z * 0.72),
      0.012, brass);
  }
  for (const z of [-0.065, 0, 0.065]) {
    box(0.13, 0.015, 0.035, -1.046, 0.222, z, brass).rotation.z = 0.08;
  }

  if (isB) {
    const rest = new THREE.Group();
    rest.name = 'Notenpult_Mint_Apricot';
    rest.position.set(-1.131, 0.763, 0);
    rest.rotation.z = -0.14;
    group.add(rest);
    box(0.016, 0.200, 0.58, 0, 0.098, 0, lacquer, rest);
    box(0.03, 0.009, 0.60, -0.010, 0.002, 0, brass, rest);

    const noteMap = texture((u, v) => {
      if (Math.abs(u - 0.5) < 0.010) return [45, 34, 44];
      const left = u < 0.5;
      const x = (u * 2) % 1;
      const dx = x - 0.5;
      const dy = v - 0.805;
      if (v > 0.66) {
        if (left && dx * dx + 4 * dy * dy < 0.019) return [140, 221, 193];
        if (!left && Math.abs(dx) + 2 * Math.abs(dy) < 0.169) return [246, 173, 123];
      }
      for (const base of [0.19, 0.43]) {
        if (x > 0.12 && x < 0.88) {
          for (let line = 0; line < 5; line++) {
            if (Math.abs(v - base - line * 0.028) < 0.0045) return [94, 75, 82];
          }
          for (let n = 0; n < 4; n++) {
            const nx = 0.24 + n * 0.15;
            const ny = base + (1 + ((n + (left ? 0 : 2)) % 4)) * 0.028;
            if (((x - nx) / 0.027) ** 2 + ((v - ny) / 0.012) ** 2 < 1
              || (Math.abs(x - nx - 0.021) < 0.008 && v > ny && v < ny + 0.048)) {
              return [54, 42, 54];
            }
          }
        }
      }
      return [242, 232, 215];
    });

    const sheets = mesh(
      new THREE.PlaneGeometry(0.49, 0.167),
      new THREE.MeshStandardMaterial({ map: noteMap, roughness: 0.83 }),
      rest,
    );
    sheets.rotation.y = -Math.PI / 2;
    sheets.position.set(-0.009, 0.099, 0);
    sheets.castShadow = false;
  }

  return group;
}
