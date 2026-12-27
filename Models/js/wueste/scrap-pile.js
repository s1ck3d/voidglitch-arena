import * as THREE from 'three';

export function createScrapPile(variant = 'a') {
  const key = String(variant);
  const group = new THREE.Group();
  group.name = `ScrapPile_${key}`;

  const pile = new THREE.Group();
  pile.name = 'Gitter, Bleche und Schutt';
  group.add(pile);

  let seed = 2166136261;
  for (let i = 0; i < key.length; i++) {
    seed = Math.imul(seed ^ key.charCodeAt(i), 16777619);
  }

  function hash(n) {
    n = Math.imul(n ^ (n >>> 16), 0x7feb352d);
    n = Math.imul(n ^ (n >>> 15), 0x846ca68b);
    return ((n ^ (n >>> 16)) >>> 0) / 4294967296;
  }

  let index = 0;
  const random = () => hash(seed + ++index);
  const range = (min, max) => min + (max - min) * random();
  const mix = (a, b, t) => a + (b - a) * t;
  const smooth = (t) => t * t * (3 - 2 * t);

  function noise(u, v, cols, rows, salt) {
    const x = u * cols;
    const y = v * rows;
    const ix = Math.floor(x);
    const iy = Math.floor(y);
    const tx = smooth(x - ix);
    const ty = smooth(y - iy);
    const value = (a, b) =>
      hash(seed ^ salt ^ Math.imul(a % cols, 73856093) ^
        Math.imul(b % rows, 19349663));

    return mix(
      mix(value(ix, iy), value(ix + 1, iy), tx),
      mix(value(ix, iy + 1), value(ix + 1, iy + 1), tx),
      ty
    );
  }

  function material(name, colors, roughness, metalness, salt, striped = false) {
    const [base, stain, highlight] = colors.map((hex) => new THREE.Color(hex));
    const color = new THREE.Color();
    const size = 128;
    const pixels = new Uint8Array(size * size * 4);

    for (let y = 0; y < size; y++) {
      for (let x = 0; x < size; x++) {
        const u = x / size;
        const v = y / size;
        const pits = noise(u, v, 29, 31, salt + 1);
        const patches = noise(u, v, 5, 7, salt);
        const grain = hash(seed ^ salt ^ (y * size + x));
        const scratch = noise(u, v, 52, 8, salt + 2);
        const wear = THREE.MathUtils.clamp(patches * 0.8 + pits * 0.45 - 0.22, 0, 1);

        color.copy(base).lerp(stain, wear);
        if (striped && ((u + v) * 3) % 1 < 0.32) {
          color.lerp(stain, 0.65 + pits * 0.25);
        }
        color.lerp(highlight, Math.max(0, grain - 0.7) * 0.6);
        if (metalness > 0 && scratch > 0.84 && grain > 0.35) {
          color.lerp(highlight, 0.28);
        }
        color.convertLinearToSRGB();

        const i = (y * size + x) * 4;
        pixels[i] = Math.round(color.r * 255);
        pixels[i + 1] = Math.round(color.g * 255);
        pixels[i + 2] = Math.round(color.b * 255);
        pixels[i + 3] = 255;
      }
    }

    const map = new THREE.DataTexture(pixels, size, size);
    map.name = `${name}_${key}`;
    map.colorSpace = THREE.SRGBColorSpace;
    map.wrapS = map.wrapT = THREE.RepeatWrapping;
    map.magFilter = THREE.LinearFilter;
    map.minFilter = THREE.LinearMipmapLinearFilter;
    map.generateMipmaps = true;
    map.needsUpdate = true;

    return new THREE.MeshStandardMaterial({ name, map, roughness, metalness });
  }

  const concrete = material('Beton', [0xa7a190, 0x666259, 0xd0c6b2], 0.95, 0, 11);
  const sand = material('Sand', [0xbfa77b, 0x887452, 0xe0c69b], 1, 0, 23);
  const rust = material('Rost', [0x954e30, 0x4c2c23, 0xc7804e], 0.88, 0.22, 37);
  const steel = material('Schieferstahl', [0x55636c, 0x634333, 0x93a0a4], 0.73, 0.55, 53);
  const yellow = material('Signalgelb', [0xd8a626, 0x564838, 0xf1ca59], 0.79, 0.28, 71, true);

  function mesh(parent, name, geometry, mat) {
    const object = new THREE.Mesh(geometry, mat);
    object.name = name;
    object.castShadow = true;
    object.receiveShadow = true;
    parent.add(object);
    return object;
  }

  // Offene Stäbe (ohne Deckel): Die 5–21 mm dünnen Enden sind nicht sichtbar,
  // die Deckel machten die Hälfte der Stab-Dreiecke aus.
  const rodGeometry = new THREE.CylinderGeometry(1, 1, 1, 6, 1, true);
  const up = new THREE.Vector3(0, 1, 0);

  function rod(parent, a, b, radius, mat) {
    const start = new THREE.Vector3(...a);
    const end = new THREE.Vector3(...b);
    const direction = new THREE.Vector3().subVectors(end, start);
    const length = direction.length();

    const object = mesh(parent, 'Stab', rodGeometry, mat);
    object.position.copy(start).lerp(end, 0.5);
    object.scale.set(radius, length, radius);
    object.quaternion.setFromUnitVectors(up, direction.divideScalar(length));
  }

  function grate(name, width, height, position, rotation, bend, broken) {
    const frame = new THREE.Group();
    frame.name = name;
    frame.position.set(...position);
    frame.rotation.set(...rotation);
    pile.add(frame);

    // Der Knick sitzt bei 62 % der Breite. Rahmen und Drähte folgen ihm.
    const fold = 0.62;
    const point = (u, v) => [
      (u - 0.5) * width,
      (v - 0.5) * height,
      Math.max(0, u - fold) * bend
    ];

    function crossbar(v, from, to, radius, mat) {
      if (from < fold && to > fold) {
        rod(frame, point(from, v), point(fold, v), radius, mat);
        rod(frame, point(fold, v), point(to, v), radius, mat);
      } else {
        rod(frame, point(from, v), point(to, v), radius, mat);
      }
    }

    crossbar(0, 0, 1, 0.021, steel);
    crossbar(1, 0, broken ? 0.77 : 1, 0.021, rust);
    rod(frame, point(0, 0), point(0, 1), 0.021, rust);
    rod(frame, point(1, 0), point(1, broken ? 0.58 : 1), 0.021, steel);

    const columns = Math.round(width / 0.12);
    const rows = Math.round(height / 0.11);
    for (let i = 1; i < columns; i++) {
      const u = i / columns;
      const top = broken && u > 0.68 ? range(0.58, 0.9) : 1;
      rod(frame, point(u, 0), point(u, top), range(0.005, 0.008),
        random() < 0.38 ? rust : steel);
    }
    for (let i = 1; i < rows; i++) {
      const v = i / rows;
      const end = broken && v > 0.62 ? range(0.68, 0.92) : 1;
      crossbar(v, 0, end, 0.006, random() < 0.48 ? rust : steel);
    }
  }

  function sheet(name, width, height, position, rotation, mat, corrugation) {
    const cols = 36;
    const rows = 8;
    const stride = cols + 1;
    const layer = stride * (rows + 1);
    const vertices = [];
    const uvs = [];
    const faces = [];
    const ends = Array.from({ length: rows + 1 }, () => [
      range(-0.04, 0.05), range(-0.06, 0.04)
    ]);
    const lower = Array.from({ length: cols + 1 }, () => range(-0.025, 0.03));
    const upper = Array.from({ length: cols + 1 }, () => range(-0.04, 0.025));
    const waves = Math.max(2, Math.round(width / 0.15));

    for (let side = 0; side < 2; side++) {
      for (let j = 0; j <= rows; j++) {
        const v = j / rows;
        for (let i = 0; i <= cols; i++) {
          const u = i / cols;
          const x = (u - 0.5 + mix(ends[j][0], ends[j][1], u)) * width;
          const y = (v - 0.5 + mix(lower[i], upper[i], v)) * height;
          const z = Math.sin(u * waves * 2 * Math.PI) * corrugation
            + 0.022 * Math.sin(Math.PI * v) * (2 * u - 1)
            + 0.045 * Math.max(0, u + v - 1.55)
            + (side === 0 ? 0.003 : -0.003);
          vertices.push(x, y, z);
          uvs.push(u, v);
        }
      }
    }

    for (let j = 0; j < rows; j++) {
      for (let i = 0; i < cols; i++) {
        const a = j * stride + i;
        const b = a + 1;
        const c = a + stride;
        const d = c + 1;
        faces.push(a, b, c, b, d, c);
        faces.push(a + layer, c + layer, b + layer, b + layer, c + layer, d + layer);
      }
    }

    // Der im Uhrzeigersinn von hinten sichtbare Rand schließt die Blechdicke.
    const edge = (a, b) => faces.push(a, a + layer, b, b, a + layer, b + layer);
    for (let i = 0; i < cols; i++) {
      edge(i, i + 1);
      edge(rows * stride + i + 1, rows * stride + i);
    }
    for (let j = 0; j < rows; j++) {
      edge((j + 1) * stride, j * stride);
      edge(j * stride + cols, (j + 1) * stride + cols);
    }

    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.Float32BufferAttribute(vertices, 3));
    geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
    geometry.setIndex(faces);
    geometry.computeVertexNormals();

    const object = mesh(pile, name, geometry, mat);
    object.position.set(...position);
    object.rotation.set(...rotation);
  }

  const rubbleGeometry = new THREE.DodecahedronGeometry(1);
  for (let i = 0; i < 14; i++) {
    const isConcrete = i < 5;
    const size = isConcrete ? range(0.13, 0.23) : range(0.065, 0.17);
    const chunk = mesh(pile, isConcrete ? 'Betonbruch' : 'Sandiger Schutt',
      rubbleGeometry, isConcrete ? concrete : sand);
    chunk.scale.set(size * range(1, 1.6), size * range(0.28, 0.55), size);
    chunk.position.set(range(-0.9, 0.9), chunk.scale.y * 0.8, range(-0.58, 0.64));
    chunk.rotation.set(range(-0.2, 0.2), range(-Math.PI, Math.PI), range(-0.2, 0.2));
  }

  grate('Gitterrost unten', 1.67, 0.82, [-0.22, 0.19, 0.24],
    [-1.31, 0.08, -0.15], -0.13, false);
  sheet('Rostiges Wellblech', 1.34, 0.76, [0.44, 0.28, 0.1],
    [-1.36, -0.22, 0.31], rust, 0.018);
  sheet('Schieferstahl-Blech', 1.16, 0.64, [-0.48, 0.39, -0.21],
    [-0.97, 0.13, -0.22], steel, 0.013);
  grate('Gebrochenes Gitter oben', 1.41, 0.72, [0.12, 0.51, -0.24],
    [-0.93, -0.15, 0.26], -0.32, true);
  sheet('Abgerissenes Warnblech', 0.66, 0.32, [0.52, 0.52, 0.22],
    [-1.09, 0.15, -0.32], yellow, 0.004);

  rod(pile, [-0.99, 0.07, 0.65], [-0.46, 0.24, 0.46], 0.018, rust);
  rod(pile, [-0.46, 0.24, 0.46], [-0.2, 0.29, 0.3], 0.018, rust);
  rod(pile, [0.79, 0.12, -0.52], [0.29, 0.36, -0.26], 0.025, steel);

  // Die tatsächliche Geometrie einpassen, einschließlich verdrehter Blechränder.
  const bounds = new THREE.Box3().setFromObject(pile, true);
  const size = bounds.getSize(new THREE.Vector3());
  const center = bounds.getCenter(new THREE.Vector3());
  pile.scale.set(2.5 / size.x, 0.8 / size.y, 1.8 / size.z);
  pile.position.set(
    -center.x * pile.scale.x,
    -bounds.min.y * pile.scale.y,
    -center.z * pile.scale.z
  );

  group.updateMatrixWorld(true);
  return group;
}
