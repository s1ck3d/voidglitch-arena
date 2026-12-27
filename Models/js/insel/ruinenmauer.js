import * as THREE from 'three';

const TAU32 = 4294967296;
const clamp01 = (x) => Math.max(0, Math.min(1, x));
const mix = (a, b, t) => a + (b - a) * t;
const smooth = (t) => t * t * (3 - 2 * t);

function hash32(x) {
  x = Math.imul(x ^ (x >>> 16), 0x7feb352d);
  x = Math.imul(x ^ (x >>> 15), 0x846ca68b);
  return (x ^ (x >>> 16)) >>> 0;
}

// Periodisches Wertrauschen: Die Textur ist in beiden Richtungen kachelbar.
function noise(u, v, cells, seed) {
  const x = u * cells;
  const y = v * cells;
  const ix = Math.floor(x);
  const iy = Math.floor(y);
  const tx = smooth(x - ix);
  const ty = smooth(y - iy);
  const sample = (a, b) =>
    hash32(
      Math.imul(a % cells, 0x9e3779b1) ^
      Math.imul(b % cells, 0x85ebca77) ^
      seed
    ) / TAU32;

  return mix(
    mix(sample(ix, iy), sample(ix + 1, iy), tx),
    mix(sample(ix, iy + 1), sample(ix + 1, iy + 1), tx),
    ty
  );
}

function makeTextures(seed) {
  const size = 128;
  const side = new Uint8Array(size * size * 4);
  const top = new Uint8Array(side.length);
  const relief = new Uint8Array(side.length);

  const stone = [0x77, 0x7e, 0x72];
  const mossDark = [48, 65, 34];
  const mossLight = [108, 132, 70];

  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const u = x / size;
      const v = y / size;
      const i = (y * size + x) * 4;

      const broad = noise(u, v, 5, seed + 1);
      const flecks = noise(u, v, 19, seed + 2);
      const grain = noise(u, v, 58, seed + 3);
      const seam = Math.abs(noise(u, v, 9, seed + 4) - 0.5);
      const crack = (1 - smooth(clamp01(seam / 0.025))) *
        smooth(clamp01((broad - 0.37) * 4));

      const tone = (broad - 0.5) * 30 + (flecks - 0.5) * 24 +
        (grain - 0.5) * 26 - crack * 24;
      const growth = noise(u, v, 6, seed + 5) * 0.62 +
        flecks * 0.28 + grain * 0.10;
      const sideMoss = smooth(clamp01((growth - 0.56) / 0.17));
      const topMoss = smooth(clamp01((growth - 0.45) / 0.19));
      const height = Math.round(255 * clamp01(
        0.40 + broad * 0.23 + flecks * 0.15 + grain * 0.16 - crack * 0.17
      ));

      for (let c = 0; c < 3; c++) {
        const moss = mix(mossDark[c], mossLight[c], flecks * 0.65 + grain * 0.35);
        side[i + c] = Math.round(mix(stone[c] + tone, moss, sideMoss));
        top[i + c] = Math.round(mix(stone[c] + tone, moss, topMoss));
        relief[i + c] = height;
      }
      side[i + 3] = top[i + 3] = relief[i + 3] = 255;
    }
  }

  function texture(data, colorSpace) {
    const tex = new THREE.DataTexture(data, size, size, THREE.RGBAFormat);
    tex.colorSpace = colorSpace;
    tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
    tex.magFilter = THREE.LinearFilter;
    tex.minFilter = THREE.LinearMipmapLinearFilter;
    tex.generateMipmaps = true;
    tex.needsUpdate = true;
    return tex;
  }

  return {
    side: texture(side, THREE.SRGBColorSpace),
    top: texture(top, THREE.SRGBColorSpace),
    relief: texture(relief, THREE.NoColorSpace),
  };
}

// Vier Ringe bilden die Standfläche, die Fasen und die geneigte Oberseite.
function makeStoneGeometry(width, height, depth, random) {
  const hx = width / 2;
  const hz = depth / 2;
  const bevel = Math.min(height * 0.22, 0.042);
  const inset = 1 - 2 * bevel / Math.min(width, depth);
  const [a, b, c, d] = Array.from(
    { length: 4 },
    () => Math.min(width, depth, height) * (0.14 + random() * 0.21)
  );

  const outline = [
    [-hx + a, -hz], [hx - b, -hz], [hx, -hz + b], [hx, hz - c],
    [hx - c, hz], [-hx + d, hz], [-hx, hz - d], [-hx, -hz + a],
  ];

  const tiltX = (random() - 0.5) * bevel * 1.2;
  const tiltZ = (random() - 0.5) * bevel * 1.2;
  const tilt = outline.map(([x, z]) => tiltX * x / hx + tiltZ * z / hz);
  const maxTilt = Math.max(...tilt);
  const ring = (scale, y, sloped = false) => outline.map(([x, z], i) => [
    x * scale,
    y + (sloped ? tilt[i] - maxTilt : 0),
    z * scale,
  ]);

  const rings = [
    ring(inset, 0),
    ring(1, bevel),
    ring(1, height - 1.5 * bevel),
    ring(inset, height, true),
  ];

  const positions = [];
  const uvs = [];
  const uOffset = random();
  const vOffset = random();
  const tile = 0.72; // Meter pro Texturkachel

  function face(vertices, project) {
    for (let i = 1; i + 1 < vertices.length; i++) {
      for (const p of [vertices[0], vertices[i], vertices[i + 1]]) {
        positions.push(...p);
        uvs.push(...project(p));
      }
    }
  }

  const horizontal = ([x, , z]) => [x / tile + uOffset, z / tile + vOffset];
  face(rings[0], horizontal);

  for (let i = 0; i < outline.length; i++) {
    const j = (i + 1) % outline.length;
    const dx = outline[j][0] - outline[i][0];
    const dz = outline[j][1] - outline[i][1];
    const length = Math.hypot(dx, dz);
    const vertical = ([x, y, z]) => [
      (x * dx + z * dz) / (length * tile) + uOffset,
      y / tile + vOffset,
    ];

    for (let r = 0; r < rings.length - 1; r++) {
      face([rings[r][i], rings[r + 1][i], rings[r + 1][j], rings[r][j]], vertical);
    }
  }

  const topStart = positions.length / 3;
  face([...rings[3]].reverse(), horizontal);

  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geometry.addGroup(0, topStart, 0);
  geometry.addGroup(topStart, positions.length / 3 - topStart, 1);
  geometry.computeVertexNormals();
  return geometry;
}

export function createRuinenmauer(variant = 'a') {
  const key = String(variant);
  let seed = 0x524d4155;
  for (const char of key) seed = hash32(seed ^ char.codePointAt(0));

  let state = seed;
  const random = () => {
    state = (state + 0x9e3779b9) >>> 0;
    return hash32(state) / TAU32;
  };

  const group = new THREE.Group();
  group.name = `Ruinenmauer_${key}`;

  const maps = makeTextures(seed);
  const stoneSide = new THREE.MeshStandardMaterial({
    map: maps.side,
    bumpMap: maps.relief,
    bumpScale: 0.016,
    roughness: 0.96,
  });
  const stoneTop = new THREE.MeshStandardMaterial({
    map: maps.top,
    bumpMap: maps.relief,
    bumpScale: 0.019,
    roughness: 0.99,
  });
  const mortar = new THREE.MeshStandardMaterial({
    color: '#929187',
    map: maps.side,
    bumpMap: maps.relief,
    bumpScale: 0.008,
    roughness: 1,
  });
  const stoneMaterials = [stoneSide, stoneTop];
  const mirror = key === 'b' ? -1 : 1;

  function addBlock(name, x0, x1, y, height, depth, z, recessed = false) {
    const geometry = makeStoneGeometry(x1 - x0, height, depth, random);
    const mesh = new THREE.Mesh(geometry, recessed ? mortar : stoneMaterials);
    mesh.name = name;
    mesh.position.set(mirror * (x0 + x1) / 2, y, z);
    if (mirror < 0) mesh.scale.x = -1;
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    group.add(mesh);
  }

  // Zurückgesetztes Mauerinnere: Die offenen Fugen bleiben als Schatten sichtbar.
  addBlock('Mauerinneres_unten', -1.41, 1.40, 0.025, 0.53, 0.43, 0, true);
  addBlock('Mauerinneres_mitte', -1.18, 1.11, 0.49, 0.22, 0.39, 0, true);
  addBlock('Mauerinneres_oben', -0.86, 0.71, 0.68, 0.15, 0.36, 0, true);
  addBlock('Mauerinneres_Krone', -0.76, -0.08, 0.87, 0.09, 0.29, 0, true);

  // Je Stein: [linke X-Kante, rechte X-Kante, Höhe, Tiefe, Z-Versatz].
  const courses = [
    [0.000, [
      [-1.500, -0.910, 0.310, 0.580, 0.015],
      [-0.885, -0.220, 0.310, 0.650, 0.000],
      [-0.195,  0.450, 0.300, 0.610, -0.010],
      [ 0.475,  1.040, 0.310, 0.600, 0.014],
      [ 1.065,  1.500, 0.300, 0.570, -0.018],
    ]],
    [0.329, [
      [-1.430, -0.640, 0.297, 0.540, -0.010],
      [-0.615,  0.080, 0.306, 0.580, 0.015],
      [ 0.104,  0.820, 0.297, 0.570, -0.021],
      [ 0.844,  1.400, 0.265, 0.530, 0.018],
    ]],
    [0.647, [
      [-1.290, -0.950, 0.164, 0.490, 0.010],
      [-0.926, -0.340, 0.270, 0.510, -0.016],
      [-0.316,  0.294, 0.270, 0.550, 0.012],
      [ 0.320,  0.860, 0.212, 0.500, -0.021],
      [ 0.882,  1.190, 0.129, 0.460, 0.016],
    ]],
    [0.930, [
      [-0.830, -0.370, 0.170, 0.445, -0.015],
      [-0.345,  0.020, 0.126, 0.460, 0.010],
    ]],
  ];

  courses.forEach(([y, blocks], row) => {
    blocks.forEach(([x0, x1, height, depth, z], index) => {
      addBlock(`Stein_${row + 1}_${index + 1}`, x0, x1, y, height, depth, z);
    });
  });

  return group;
}
