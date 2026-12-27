import * as THREE from 'three';

export function createPumpTower(variant = 'a') {
  const isB = String(variant).toLowerCase() === 'b';
  const tower = new THREE.Group();
  tower.name = `PumpTower_${isB ? 'b' : 'a'}`;

  // Meter: x = Breite, y = Höhe, z = Tiefe. Vorderseite ist +Z.
  // Das Fundament belegt 6 × 6 m; der Deckel des Signallichts endet bei y = 11.
  const boxGeometry = new THREE.BoxGeometry(1, 1, 1);
  const cylinderGeometry = new THREE.CylinderGeometry(1, 1, 1, 24);
  const sphereGeometry = new THREE.SphereGeometry(1, 24, 16);
  const up = new THREE.Vector3(0, 1, 0);
  let parent = tower;
  let seed = isB ? 0x143c0f2b : 0x24b602cd;

  function random() {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  }

  // Periodisches Wertrauschen: Die Texturen kacheln ohne sichtbare Naht.
  function noiseField(size) {
    const grid = Float32Array.from({ length: size * size }, random);
    const lerp = (a, b, t) => a + (b - a) * t;
    const smooth = (t) => t * t * (3 - 2 * t);
    const at = (x, y) => grid[(y % size) * size + (x % size)];
    return (u, v) => {
      const x = u * size;
      const y = v * size;
      const i = Math.floor(x);
      const j = Math.floor(y);
      const a = smooth(x - i);
      const b = smooth(y - j);
      return lerp(
        lerp(at(i, j), at(i + 1, j), a),
        lerp(at(i, j + 1), at(i + 1, j + 1), a),
        b,
      );
    };
  }

  function weathered(color, roughness, metalness, wear, bumpScale) {
    const size = 128;
    const broad = noiseField(5);
    const fine = noiseField(23);
    const data = new Uint8Array(size * size * 4);

    for (let y = 0; y < size; y++) {
      for (let x = 0; x < size; x++) {
        const u = x / size;
        const v = y / size;
        const clouds = broad(u, v);
        const pits = fine(u, v);
        const grain = random();
        const value = 1 - wear * (
          0.48 * clouds + 0.26 * pits + 0.16 * grain +
          (grain > 0.97 ? 0.10 : 0)
        );
        const i = (y * size + x) * 4;
        data[i] = data[i + 1] = data[i + 2] = Math.round(value * 255);
        data[i + 3] = 255;
      }
    }

    const texture = new THREE.DataTexture(data, size, size);
    texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
    texture.generateMipmaps = true;
    texture.minFilter = THREE.LinearMipmapLinearFilter;
    texture.magFilter = THREE.LinearFilter;
    texture.needsUpdate = true;

    return new THREE.MeshStandardMaterial({
      color, roughness, metalness, map: texture, bumpMap: texture, bumpScale,
    });
  }

  const concrete = weathered(0xa59d8b, 0.96, 0, 0.42, 0.026);
  const sand = weathered(0xb7a27a, 1, 0, 0.29, 0.013);
  const slate = weathered(isB ? 0x505c5f : 0x434e55, 0.82, 0.38, 0.38, 0.015);
  const rust = weathered(isB ? 0x955335 : 0xa15937, 0.92, 0.19, 0.53, 0.024);
  const yellow = weathered(0xd6a332, 0.78, 0.17, 0.48, 0.013);
  const dark = weathered(0x24282a, 0.89, 0.25, 0.29, 0.009);
  const bare = weathered(0x777873, 0.66, 0.54, 0.31, 0.009);
  const dial = new THREE.MeshStandardMaterial({ color: 0xd7c8a3, roughness: 0.75 });
  const glow = new THREE.MeshStandardMaterial({
    color: 0xf7a347,
    emissive: 0xff601b,
    emissiveIntensity: 1.8,
    roughness: 0.36,
  });

  function section(name) {
    parent = new THREE.Group();
    parent.name = name;
    tower.add(parent);
  }

  function mesh(geometry, material, x = 0, y = 0, z = 0) {
    const object = new THREE.Mesh(geometry, material);
    object.position.set(x, y, z);
    object.castShadow = true;
    object.receiveShadow = true;
    parent.add(object);
    return object;
  }

  function box(x, y, z, w, h, d, material) {
    const object = mesh(boxGeometry, material, x, y, z);
    object.scale.set(w, h, d);
    return object;
  }

  function cylinder(x, y, z, radius, height, material, axis = 'y') {
    const object = mesh(cylinderGeometry, material, x, y, z);
    object.scale.set(radius, height, radius);
    if (axis === 'x') object.rotation.z = -Math.PI / 2;
    if (axis === 'z') object.rotation.x = Math.PI / 2;
    return object;
  }

  function ellipsoid(x, y, z, rx, ry, rz, material) {
    const object = mesh(sphereGeometry, material, x, y, z);
    object.scale.set(rx, ry, rz);
    return object;
  }

  function bar(a, b, width, depth, material) {
    const start = new THREE.Vector3(...a);
    const end = new THREE.Vector3(...b);
    const direction = end.clone().sub(start);
    const center = start.lerp(end, 0.5);
    const object = box(
      center.x, center.y, center.z, width, direction.length(), depth, material,
    );
    object.quaternion.setFromUnitVectors(up, direction.normalize());
    return object;
  }

  function pipe(points, radius, bend, material) {
    const corners = points.map((point) => new THREE.Vector3(...point));
    const path = new THREE.CurvePath();
    let from = corners[0];

    for (let i = 1; i < corners.length - 1; i++) {
      const corner = corners[i];
      const before = corners[i - 1].clone().sub(corner);
      const after = corners[i + 1].clone().sub(corner);
      const trim = Math.min(bend, before.length() * 0.45, after.length() * 0.45);
      const entry = corner.clone().add(before.setLength(trim));
      const exit = corner.clone().add(after.setLength(trim));
      path.add(new THREE.LineCurve3(from, entry));
      path.add(new THREE.QuadraticBezierCurve3(entry, corner, exit));
      from = exit;
    }

    path.add(new THREE.LineCurve3(from, corners[corners.length - 1]));
    return mesh(new THREE.TubeGeometry(path, 64, radius, 12, false), material);
  }

  section('Fundament');
  box(0, 0.13, 0, 6, 0.26, 6, concrete);
  box(0, 0.30, 0, 5.78, 0.08, 5.78, sand);
  box(0, 0.40, 0, 4.86, 0.20, 4.55, concrete);

  for (const x of [-1.91, 1.91]) {
    for (const z of [-1.72, 1.72]) {
      box(x, 0.66, z, 0.74, 0.32, 0.74, concrete);
      box(x, 0.86, z, 0.57, 0.08, 0.57, rust);
      for (const dx of [-0.20, 0.20]) {
        for (const dz of [-0.20, 0.20]) {
          cylinder(x + dx, 0.93, z + dz, 0.047, 0.06, bare);
        }
      }
    }
  }

  section('Tragwerk und Wartungsdecks');
  for (const x of [-1.91, 1.91]) {
    for (const z of [-1.72, 1.72]) {
      box(x, 4.48, z, 0.29, 7.16, 0.29, slate);
      for (const y of [1.05, 3.16, 5.50, 7.76]) {
        box(x, y, z, 0.37, 0.16, 0.37, rust);
      }
    }

    for (const [low, high] of [[1.08, 3.13], [3.53, 5.48], [5.54, 7.73]]) {
      bar([x, low, -1.72], [x, high, 1.72], 0.14, 0.16, slate);
    }
  }

  bar([-1.91, 3.55, -1.72], [1.91, 7.74, -1.72], 0.17, 0.14, rust);
  bar([1.91, 3.55, -1.72], [-1.91, 7.74, -1.72], 0.17, 0.14, slate);

  for (const y of [3.33, 7.98]) {
    box(0, y, 0, 4.38, 0.18, 4.28, slate);
    box(0, y - 0.06, 2.10, 4.44, 0.25, 0.12, rust);
    for (const x of [-2.08, 2.08]) {
      box(x, y - 0.06, 0, 0.17, 0.25, 4.22, rust);
    }
    for (let i = 0; i < 13; i++) {
      box(-1.98 + i * 0.33, y + 0.095, 1.78, 0.035, 0.024, 0.54, bare);
    }

    // Die vordere Lücke rechts bleibt als Einstieg von der Leiter frei.
    const rail = (ax, az, bx, bz) => {
      for (const h of [0.46, 0.95]) {
        bar([ax, y + h, az], [bx, y + h, bz], 0.074, 0.074, yellow);
      }
    };
    rail(-2.06, -1.96, 2.06, -1.96);
    rail(-2.06, -1.96, -2.06, 2.02);
    rail(2.06, -1.96, 2.06, 2.02);
    rail(-2.06, 2.02, 1.06, 2.02);
    for (const [x, z] of [
      [-2.06, -1.96], [0, -1.96], [2.06, -1.96], [-2.06, 0], [2.06, 0],
      [-2.06, 2.02], [-0.52, 2.02], [1.06, 2.02], [2.06, 2.02],
    ]) {
      box(x, y + 0.53, z, 0.095, 0.96, 0.095, slate);
    }
  }

  section('Leiter');
  for (const x of [1.20, 1.85]) {
    box(x, 4.73, 2.34, 0.08, 8.42, 0.085, yellow);
    for (const y of [0.80, 2.17, 3.33, 5.48, 7.98]) {
      box(x, y, 2.20, 0.17, 0.10, 0.31, slate);
    }
  }
  for (let i = 0; i < 26; i++) {
    box(1.525, 0.67 + i * 0.31, 2.34, 0.64, 0.048, 0.066, bare);
  }

  section('Pumpe und Schwungrad');
  box(0.12, 0.60, 0.31, 2.46, 0.20, 1.96, slate);
  for (const x of [-0.53, 0.75]) {
    box(x, 0.94, 0.29, 0.36, 0.49, 1.41, rust);
  }
  cylinder(0.12, 1.62, 0.25, 0.68, 1.50, slate, 'z');
  cylinder(0.12, 1.62, 0.96, 0.75, 0.16, rust, 'z');
  cylinder(0.12, 1.62, 1.19, 0.18, 0.46, bare, 'z');

  const wx = 0.12;
  const wy = 1.62;
  const wz = 1.43;
  mesh(new THREE.TorusGeometry(0.72, 0.09, 10, 40), yellow, wx, wy, wz);
  for (let i = 0; i < 6; i++) {
    const angle = i * Math.PI / 3;
    bar(
      [wx, wy, wz],
      [wx + Math.cos(angle) * 0.72, wy + Math.sin(angle) * 0.72, wz],
      0.10, 0.11, rust,
    );
  }
  cylinder(wx, wy, wz, 0.23, 0.21, slate, 'z');
  cylinder(wx, wy, wz + 0.12, 0.10, 0.07, bare, 'z');

  section('Druckbehälter und Steigleitungen');
  const tankZ = -0.49;
  cylinder(0, 5.66, tankZ, 1.03, 3.73, slate);
  ellipsoid(0, 3.81, tankZ, 1.03, 0.39, 1.03, slate);
  ellipsoid(0, 7.51, tankZ, 1.03, 0.35, 1.03, slate);
  cylinder(0, 3.50, tankZ, 0.72, 0.25, rust);
  for (const y of [3.86, 5.26, 6.44, 7.45]) {
    cylinder(0, y, tankZ, 1.071, 0.095, rust);
  }

  pipe([
    [-0.45, 1.18, 0.40], [-2.47, 1.18, 0.40],
    [-2.47, 7.04, 0.40], [-2.47, 7.04, tankZ], [-0.94, 7.04, tankZ],
  ], 0.205, 0.36, rust);
  for (const y of [1.95, 3.25, 4.77, 6.18]) {
    cylinder(-2.47, y, 0.40, 0.29, 0.13, slate);
  }
  cylinder(-1.02, 7.04, tankZ, 0.30, 0.16, bare, 'x');

  pipe([
    [0.76, 5.88, -1.11], [1.48, 5.88, -1.11],
    [1.48, 0.89, -1.11], [0.68, 0.89, -1.11],
  ], 0.125, 0.28, bare);
  for (const y of [1.54, 3.50, 5.23]) {
    cylinder(1.48, y, -1.11, 0.18, 0.085, rust);
  }

  cylinder(0.12, 5.63, 0.62, 0.25, 0.24, dark, 'z');
  cylinder(0.12, 5.63, 0.752, 0.199, 0.027, dial, 'z');
  for (let i = 0; i < 7; i++) {
    const angle = Math.PI * (0.12 + i * 0.76 / 6);
    const x = 0.12 + Math.cos(angle) * 0.16;
    const y = 5.63 + Math.sin(angle) * 0.16;
    const mark = box(x, y, 0.77, 0.014, 0.029, 0.007, dark);
    mark.rotation.z = angle - Math.PI / 2;
  }
  bar([0.12, 5.63, 0.777], [0.21, 5.74, 0.777], 0.022, 0.012, rust);
  cylinder(0.12, 5.63, 0.781, 0.033, 0.014, dark, 'z');

  section('Hubwerk und Signallicht');
  box(-1.37, 9.12, -0.51, 0.33, 2.10, 0.38, slate);
  box(0.13, 10.19, -0.51, 3.62, 0.28, 0.43, slate);
  bar([1.65, 8.08, -0.51], [0.62, 10.13, -0.51], 0.21, 0.25, rust);
  bar([-1.37, 8.15, 0.97], [-1.37, 10.08, -0.51], 0.17, 0.19, slate);
  box(0.80, 9.94, -0.51, 0.63, 0.20, 0.55, yellow);
  cylinder(0.80, 9.73, -0.51, 0.19, 0.40, dark, 'z');
  cylinder(0.80, 9.73, -0.29, 0.22, 0.055, rust, 'z');
  bar([0.80, 9.71, -0.42], [0.80, 8.48, -0.42], 0.037, 0.037, dark);
  box(0.80, 8.41, -0.42, 0.27, 0.19, 0.23, yellow);

  cylinder(-1.37, 10.40, -0.51, 0.25, 0.16, dark);
  cylinder(-1.37, 10.63, -0.51, 0.17, 0.36, glow);
  for (let i = 0; i < 4; i++) {
    const angle = i * Math.PI / 2 + Math.PI / 4;
    cylinder(
      -1.37 + Math.cos(angle) * 0.198, 10.64,
      -0.51 + Math.sin(angle) * 0.198, 0.022, 0.47, slate,
    );
  }
  cylinder(-1.37, 10.94, -0.51, 0.235, 0.12, rust);

  section('Kennschild P-13');
  const width = 128;
  const height = 64;
  const pixels = new Uint8Array(width * height * 4);
  const glyphs = {
    P: ['1110', '1001', '1001', '1110', '1000', '1000', '1000'],
    '-': ['0000', '0000', '0000', '1111', '0000', '0000', '0000'],
    1: ['0100', '1100', '0100', '0100', '0100', '0100', '1110'],
    3: ['1110', '0001', '0001', '0110', '0001', '0001', '1110'],
  };

  function paint(x, y, r, g, b) {
    const i = ((height - 1 - y) * width + x) * 4;
    const dust = random() < 0.045 ? 0.72 : 1;
    pixels[i] = Math.round(r * dust);
    pixels[i + 1] = Math.round(g * dust);
    pixels[i + 2] = Math.round(b * dust);
    pixels[i + 3] = 255;
  }

  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const border = x < 3 || x >= width - 3 || y < 3 || y >= height - 3;
      const stripe = y >= 52 && (x + y) % 20 < 10;
      if (border) paint(x, y, 135, 132, 113);
      else if (stripe) paint(x, y, 204, 153, 51);
      else paint(x, y, 40, 47, 49);
    }
  }

  [...'P-13'].forEach((char, index) => {
    glyphs[char].forEach((row, gy) => {
      [...row].forEach((bit, gx) => {
        if (bit !== '1') return;
        for (let dy = 0; dy < 5; dy++) {
          for (let dx = 0; dx < 5; dx++) {
            paint(16 + index * 25 + gx * 5 + dx, 11 + gy * 5 + dy, 224, 211, 172);
          }
        }
      });
    });
  });

  const signTexture = new THREE.DataTexture(pixels, width, height);
  signTexture.colorSpace = THREE.SRGBColorSpace;
  signTexture.generateMipmaps = true;
  signTexture.minFilter = THREE.LinearMipmapLinearFilter;
  signTexture.magFilter = THREE.NearestFilter;
  signTexture.needsUpdate = true;
  const signMaterial = new THREE.MeshStandardMaterial({
    map: signTexture, roughness: 0.88, metalness: 0.12,
  });

  box(-0.52, 8.67, 2.086, 1.86, 0.95, 0.085, rust);
  const sign = mesh(new THREE.PlaneGeometry(1.80, 0.90), signMaterial, -0.52, 8.67, 2.131);
  sign.castShadow = false;
  for (const x of [-1.354, 0.314]) {
    for (const y of [8.27, 9.07]) {
      cylinder(x, y, 2.147, 0.024, 0.026, bare, 'z');
    }
  }

  return tower;
}
