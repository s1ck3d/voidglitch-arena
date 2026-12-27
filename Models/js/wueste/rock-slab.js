import * as THREE from 'three';

const { lerp, smoothstep } = THREE.MathUtils;

function seedFromString(text) {
  let seed = 2166136261;
  for (let i = 0; i < text.length; i++) {
    seed = Math.imul(seed ^ text.charCodeAt(i), 16777619);
  }
  return seed >>> 0;
}

function hashNoise(x, z, seed) {
  let h = Math.imul(x, 0x1f123bb5) ^ Math.imul(z, 0x5f356495) ^ seed;
  h = Math.imul(h ^ (h >>> 16), 0x45d9f3b);
  h = Math.imul(h ^ (h >>> 16), 0x45d9f3b);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}

function noise(x, z, seed) {
  const ix = Math.floor(x);
  const iz = Math.floor(z);
  const fx = x - ix;
  const fz = z - iz;
  const u = fx * fx * (3 - 2 * fx);
  const v = fz * fz * (3 - 2 * fz);

  return lerp(
    lerp(hashNoise(ix, iz, seed), hashNoise(ix + 1, iz, seed), u),
    lerp(hashNoise(ix, iz + 1, seed), hashNoise(ix + 1, iz + 1, seed), u),
    v,
  );
}

function makeSurfaceTextures(seed) {
  const size = 256;
  const tone = new Uint8Array(size * size * 4);
  const surface = new Uint8Array(tone.length);
  const byte = (value) => Math.round(255 * THREE.MathUtils.clamp(value, 0, 1));

  for (let z = 0; z < size; z++) {
    for (let x = 0; x < size; x++) {
      const u = (x + 0.5) / size;
      const v = (z + 0.5) / size;
      const mottling = noise(16 * u, 11 * v, seed ^ 0x174a);
      const scratches = noise(18 * u, 95 * (v + 0.22 * u), seed ^ 0x2b8d);
      const grain = hashNoise(x, z, seed ^ 0x3d91);
      const pits = smoothstep(noise(90 * u, 62 * v, seed ^ 0x496f), 0.72, 0.95);

      const i = (z * size + x) * 4;
      const shade = byte(0.76 + 0.19 * mottling + 0.07 * grain - 0.12 * pits);
      tone[i] = tone[i + 1] = tone[i + 2] = shade;
      tone[i + 3] = 255;

      // Three.js liest die Bump-Map aus Rot und die Roughness-Map aus Grün.
      surface[i] = byte(0.51 + 0.18 * scratches + 0.07 * grain - 0.20 * pits);
      surface[i + 1] = byte(0.79 + 0.12 * mottling + 0.07 * pits);
      surface[i + 3] = 255;
    }
  }

  function texture(data, name) {
    // Lineare Daten: Die eigentlichen Palettenfarben kommen aus den Vertex-Farben.
    const tex = new THREE.DataTexture(data, size, size, THREE.RGBAFormat);
    tex.name = name;
    tex.magFilter = THREE.LinearFilter;
    tex.minFilter = THREE.LinearMipmapLinearFilter;
    tex.generateMipmaps = true;
    tex.needsUpdate = true;
    return tex;
  }

  return {
    map: texture(tone, 'RockSlab_Tone'),
    detail: texture(surface, 'RockSlab_BumpR_RoughnessG'),
  };
}

/**
 * Abgeschliffene Felsplatte, um X/Z zentriert, Unterseite bei y = 0.
 * @param {string} variant
 * @returns {THREE.Group}
 */
export function createRockSlab(variant = 'a') {
  const key = String(variant);
  const seed = seedFromString(key);
  const phase = 2 * Math.PI * hashNoise(0, 0, seed);
  // 48 statt 96 Umfangssegmente: Die Konturwellen (3/5/9 Zähler) bleiben mit
  // über 5 Stützpunkten je Welle erhalten, die Fläche bleibt glatt schattiert.
  const segments = 48;

  // Radiusfaktor, Höhe in Metern, Stärke der Höhenvariation.
  // Von der leicht gewölbten Oberseite über die Rundkante bis zur flachen Sohle.
  const profile = [
    [0.20, 0.394, 0.003],
    [0.43, 0.389, 0.006],
    [0.65, 0.379, 0.007],
    [0.82, 0.361, 0.009],
    [0.93, 0.326, 0.012],
    [0.98, 0.273, 0.014],
    [1.00, 0.219, 0.013],
    [0.998, 0.179, 0.011],
    [0.989, 0.140, 0.009],
    [0.975, 0.102, 0.007],
    [0.954, 0.065, 0.005],
    [0.924, 0.027, 0.003],
    [0.888, 0.000, 0.000],
    [0.790, 0.000, 0.000],
  ];

  const positions = [0, 0.4, 0];
  const indices = [];
  const rounded = (v) => Math.sign(v) * Math.pow(Math.abs(v), 0.70);

  for (const [radius, height, variation] of profile) {
    for (let i = 0; i < segments; i++) {
      const a = (2 * Math.PI * i) / segments;
      const edge = 1 + 0.045 * Math.sin(3 * a + phase)
        + 0.026 * Math.cos(5 * a - phase)
        + 0.014 * Math.sin(9 * a + 2 * phase);
      const wave = 0.65 * Math.sin(2 * a + phase)
        + 0.35 * Math.cos(5 * a - phase);

      positions.push(
        radius * edge * rounded(Math.cos(a)),
        height + variation * wave,
        radius * edge * rounded(Math.sin(a)),
      );
    }
  }

  const bottom = positions.length / 3;
  positions.push(0, 0, 0);

  for (let i = 0; i < segments; i++) {
    const next = (i + 1) % segments;
    indices.push(0, 1 + next, 1 + i);

    for (let ring = 0; ring < profile.length - 1; ring++) {
      const a = 1 + ring * segments + i;
      const b = 1 + ring * segments + next;
      indices.push(a, b, a + segments, b, b + segments, a + segments);
    }

    const last = 1 + (profile.length - 1) * segments;
    indices.push(last + i, last + next, bottom);
  }

  // Auch bei asymmetrischer Kontur bleibt die Außenbox 3 × 0,4 × 2 m.
  let minX = Infinity, maxX = -Infinity;
  let minZ = Infinity, maxZ = -Infinity;
  for (let i = 0; i < positions.length; i += 3) {
    minX = Math.min(minX, positions[i]);
    maxX = Math.max(maxX, positions[i]);
    minZ = Math.min(minZ, positions[i + 2]);
    maxZ = Math.max(maxZ, positions[i + 2]);
  }

  const uvs = [];
  for (let i = 0; i < positions.length; i += 3) {
    const u = (positions[i] - minX) / (maxX - minX);
    const v = (positions[i + 2] - minZ) / (maxZ - minZ);
    positions[i] = 3 * u - 1.5;
    positions[i + 2] = 2 * v - 1;
    uvs.push(u, v);
  }

  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  geometry.computeBoundingBox();
  geometry.computeBoundingSphere();

  const sand = new THREE.Color(0xc6a171);
  const sediment = new THREE.Color(0x79604c);
  const slate = new THREE.Color(0x4b5352);
  const shade = new THREE.Color();
  const normals = geometry.getAttribute('normal');
  const colors = new Float32Array(positions.length);

  for (let i = 0; i < normals.count; i++) {
    const x = positions[3 * i];
    const y = positions[3 * i + 1];
    const z = positions[3 * i + 2];
    const top = smoothstep(normals.getY(i), 0.12, 0.87);

    const drift = noise(1.8 * x + 4, 2.1 * z + 4, seed ^ 0x5213);
    const dust = smoothstep(drift, 0.38, 0.79);
    const layer = 0.5 + 0.5 * Math.sin(61 * y + 2.0 * drift + phase);
    const band = smoothstep(layer, 0.31, 0.90);

    shade.copy(slate)
      .lerp(sediment, lerp(0.24 + 0.66 * band, 0.22 + 0.37 * dust, top))
      .lerp(sand, dust * lerp(0.12, 0.62, top));

    colors[3 * i] = shade.r;
    colors[3 * i + 1] = shade.g;
    colors[3 * i + 2] = shade.b;
  }
  geometry.setAttribute('color', new THREE.BufferAttribute(colors, 3));

  const { map, detail } = makeSurfaceTextures(seed);
  const material = new THREE.MeshStandardMaterial({
    vertexColors: true,
    map,
    bumpMap: detail,
    bumpScale: 0.018,
    roughnessMap: detail,
    roughness: 1,
    metalness: 0,
  });

  const mesh = new THREE.Mesh(geometry, material);
  mesh.name = 'RockSlab_Surface';
  mesh.castShadow = true;
  mesh.receiveShadow = true;

  const group = new THREE.Group();
  group.name = `DesertWasteland_RockSlab_${key}`;
  group.add(mesh);
  return group;
}
