import * as THREE from 'three';

const TAU = Math.PI * 2;
const mix = (a, b, t) => a + (b - a) * t;
const smooth = (t) => t * t * (3 - 2 * t);

function hash(x, y, seed) {
  let h = Math.imul(x, 374761393) ^ Math.imul(y, 668265263) ^ seed;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}

// Periodisches Rauschen: Wiederholungen haben keine sichtbare Texturwrap-Naht.
function noise(u, v, cols, rows, seed) {
  const x = u * cols;
  const y = v * rows;
  const ix = Math.floor(x);
  const iy = Math.floor(y);
  const sx = smooth(x - ix);
  const sy = smooth(y - iy);
  const jx = (ix + 1) % cols;
  const jy = (iy + 1) % rows;

  return mix(
    mix(hash(ix, iy, seed), hash(jx, iy, seed), sx),
    mix(hash(ix, jy, seed), hash(jx, jy, seed), sx),
    sy
  );
}

function makeSurface(base, wear, seed, options) {
  const { metalness, roughness, weathering, bumpScale, streaked = false } = options;
  const size = 256;
  const colors = new Uint8Array(size * size * 4);
  const heights = new Uint8Array(colors.length);

  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const u = (x + 0.5) / size;
      const v = (y + 0.5) / size;
      const grain = hash(x, y, seed + 1);
      const mottling = noise(u, v, 7, 11, seed + 2);
      const grit = noise(u, v, 43, 53, seed + 3);
      const runs = streaked ? noise(u, v, 4, 37, seed + 4) : grit;
      const patch = 0.55 * mottling + 0.28 * runs + 0.17 * grit;
      const blend = smooth(THREE.MathUtils.clamp((patch - 0.48) * 3.8, 0, 1));
      const tint = blend * weathering;
      const brightness = 0.86 + 0.15 * grit + 0.11 * grain;
      const i = (y * size + x) * 4;

      for (let channel = 0; channel < 3; channel++) {
        const shift = 16 - channel * 8;
        const a = (base >>> shift) & 255;
        const b = (wear >>> shift) & 255;
        colors[i + channel] = Math.round(Math.min(255, mix(a, b, tint) * brightness));
      }

      const height = Math.round(255 * (0.28 * grain + 0.48 * grit + 0.24 * blend));
      heights[i] = heights[i + 1] = heights[i + 2] = height;
      colors[i + 3] = heights[i + 3] = 255;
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

  return new THREE.MeshStandardMaterial({
    map: texture(colors, THREE.SRGBColorSpace),
    bumpMap: texture(heights, THREE.NoColorSpace),
    bumpScale,
    metalness,
    roughness,
  });
}

export function createSedimentTank(variant = 'a') {
  const dusty = variant === 'b';
  const group = new THREE.Group();
  group.name = dusty ? 'SedimentTank_b' : 'SedimentTank_a';

  const shell = makeSurface(dusty ? 0x77766a : 0x59646a, 0x985a36, 1349, {
    metalness: 0.48, roughness: 0.79, weathering: dusty ? 0.88 : 0.60,
    bumpScale: 0.009, streaked: true,
  });
  const concrete = makeSurface(dusty ? 0xb19a78 : 0x9f9686, 0xcbb08a, 4831, {
    metalness: 0, roughness: 0.97, weathering: 0.86, bumpScale: 0.016,
  });
  const rust = makeSurface(0x523a32, 0xa4673e, 6027, {
    metalness: 0.28, roughness: 0.88, weathering: 0.82, bumpScale: 0.010,
  });
  const steel = new THREE.MeshStandardMaterial({
    color: 0x363e44, metalness: 0.55, roughness: 0.78,
  });
  const yellow = makeSurface(0xd8aa2d, 0x927349, 7841, {
    metalness: 0.18, roughness: 0.75, weathering: 0.58, bumpScale: 0.004,
  });

  function mesh(name, geometry, material, x, y, z) {
    const part = new THREE.Mesh(geometry, material);
    part.name = name;
    part.position.set(x, y, z);
    part.castShadow = true;
    part.receiveShadow = true;
    group.add(part);
    return part;
  }

  function box(name, w, h, d, material, x, y, z) {
    return mesh(name, new THREE.BoxGeometry(w, h, d), material, x, y, z);
  }

  function cylinder(name, radius, length, material, x, y, z, axis = 'y', sides = 32) {
    const part = mesh(name, new THREE.CylinderGeometry(radius, radius, length, sides),
      material, x, y, z);
    if (axis === 'x') part.rotation.z = -Math.PI / 2;
    if (axis === 'z') part.rotation.x = Math.PI / 2;
    return part;
  }

  function ring(name, radius, tube, material, x, y, z, axis = 'x') {
    // 8 × 40 Segmente statt 10 × 64: dünne Schweiß-/Bandringe am 1,05-m-Mantel
    // (Sehnenfehler ~3 mm) – spart rund 40 % der Tank-Dreiecke.
    const part = mesh(name, new THREE.TorusGeometry(radius, tube, 8, 40),
      material, x, y, z);
    if (axis === 'x') part.rotation.y = Math.PI / 2;
    return part;
  }

  const axisY = 1.28;
  const radius = 1.05;
  const halfStraight = 2.30;
  const headDepth = 0.70;
  const profile = [];

  // Zylindrischer Mantel mit tangential anschließenden, gewölbten Böden.
  for (let i = 0; i <= 12; i++) {
    const angle = (i / 12) * Math.PI / 2;
    profile.push(new THREE.Vector2(
      radius * Math.sin(angle),
      -halfStraight - headDepth * Math.cos(angle)
    ));
  }
  for (let i = 0; i <= 12; i++) {
    const angle = (1 - i / 12) * Math.PI / 2;
    profile.push(new THREE.Vector2(
      radius * Math.sin(angle),
      halfStraight + headDepth * Math.cos(angle)
    ));
  }

  const body = new THREE.LatheGeometry(profile, 40);
  const positions = body.getAttribute('position');
  const uv = body.getAttribute('uv');
  for (let i = 0; i < uv.count; i++) {
    // Verhindert, dass die dicht gesetzten Profilpunkte an den Böden
    // den größten Teil der Textur belegen.
    uv.setY(i, (positions.getY(i) + 3) / 6);
  }
  uv.needsUpdate = true;
  mesh('VesselShell', body, shell, 0, axisY, 0).rotation.z = -Math.PI / 2;

  for (const side of [-1, 1]) {
    const label = side < 0 ? 'Left' : 'Right';
    const x = side * 1.55;

    ring(`HeadWeld_${label}`, radius + 0.004, 0.014, rust,
      side * halfStraight, axisY, 0);
    cylinder(`TankBand_${label}`, radius + 0.022, 0.13, steel,
      x, axisY, 0, 'x', 40);
    for (const edge of [-1, 1]) {
      ring(`BandEdge_${label}_${edge}`, radius + 0.013, 0.014, rust,
        x + edge * 0.065, axisY, 0);
    }

    box(`ConcreteFoot_${label}`, 1.02, 0.125, 2.50, concrete, x, 0.0625, 0);
    box(`SaddleBase_${label}`, 0.76, 0.05, 1.96, rust, x, 0.15, 0);

    // Die Oberkante der Stahlwange folgt der Rundung des Tanks.
    const shape = new THREE.Shape();
    shape.moveTo(-0.82, 0.17);
    shape.lineTo(0.82, 0.17);
    for (let i = 0; i <= 24; i++) {
      const z = mix(0.82, -0.82, i / 24);
      const y = axisY - Math.sqrt((radius - 0.025) ** 2 - z * z);
      shape.lineTo(z, y);
    }
    shape.closePath();

    const saddle = new THREE.ExtrudeGeometry(shape, { depth: 0.36, bevelEnabled: false });
    saddle.translate(0, 0, -0.18);
    mesh(`SteelSaddle_${label}`, saddle, steel, x, 0, 0).rotation.y = Math.PI / 2;

    for (const dx of [-0.28, 0.28]) {
      for (const z of [-0.87, 0.87]) {
        cylinder(`Anchor_${label}_${dx}_${z}`, 0.042, 0.046, rust,
          x + dx, 0.189, z, 'y', 6);
      }
    }
  }

  const hatchX = -0.58;
  cylinder('HatchNeck', 0.23, 0.16, rust, hatchX, 2.35, 0);
  cylinder('HatchFlange', 0.33, 0.055, steel, hatchX, 2.415, 0);
  cylinder('HatchLid', 0.255, 0.0625, yellow, hatchX, 2.46875, 0);
  for (let i = 0; i < 8; i++) {
    const angle = i * TAU / 8;
    cylinder(`HatchBolt_${i}`, 0.025, 0.025, rust,
      hatchX + 0.285 * Math.cos(angle), 2.448, 0.285 * Math.sin(angle), 'y', 6);
  }

  cylinder('VentStem', 0.047, 0.18, rust, 0.78, 2.36, -0.20);
  cylinder('VentCap', 0.075, 0.032, steel, 0.78, 2.45, -0.20);

  const drainX = 2.05;
  const drainY = 0.76;
  cylinder('DrainFlange', 0.15, 0.10, rust, drainX, drainY, 0.89, 'z');
  cylinder('DrainBody', 0.082, 0.22, steel, drainX, drainY, 0.99, 'z');
  cylinder('DrainStem', 0.029, 0.10, rust, drainX, drainY, 1.13, 'z');
  ring('DrainHandwheel', 0.115, 0.016, yellow, drainX, drainY, 1.18, 'z');
  for (let i = 0; i < 3; i++) {
    const spoke = box(`DrainSpoke_${i}`, 0.224, 0.017, 0.018, yellow,
      drainX, drainY, 1.18);
    spoke.rotation.z = i * Math.PI / 3;
  }

  box('WarningPlateFrame', 0.56, 0.24, 0.044, steel, 0.32, 1.37, 1.05);
  box('WarningPlate', 0.49, 0.17, 0.012, yellow, 0.32, 1.37, 1.076);
  for (let i = -1; i <= 1; i++) {
    const stripe = box(`WarningStripe_${i}`, 0.047, 0.162, 0.004, steel,
      0.32 + i * 0.118, 1.37, 1.084);
    stripe.rotation.z = -0.53;
  }

  return group;
}
