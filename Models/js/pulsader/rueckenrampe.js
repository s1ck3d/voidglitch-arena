import * as THREE from 'three';

const smooth = THREE.MathUtils.smoothstep;
const mix = THREE.MathUtils.lerp;

function hash(x, y) {
  let n = Math.imul(x + 137, 0x1f123bb5) ^ Math.imul(y + 251, 0x5f356495);
  n = Math.imul(n ^ (n >>> 16), 0x45d9f3b);
  return ((n ^ (n >>> 16)) >>> 0) / 4294967296;
}

function noise(x, y) {
  const ix = Math.floor(x);
  const iy = Math.floor(y);
  const tx = smooth(x - ix, 0, 1);
  const ty = smooth(y - iy, 0, 1);

  return mix(
    mix(hash(ix, iy), hash(ix + 1, iy), tx),
    mix(hash(ix, iy + 1), hash(ix + 1, iy + 1), tx),
    ty
  );
}

function makeTexture(data, width, height, name, isColor) {
  const texture = new THREE.DataTexture(
    data, width, height, THREE.RGBAFormat, THREE.UnsignedByteType
  );
  texture.name = name;
  texture.colorSpace = isColor ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  texture.magFilter = THREE.LinearFilter;
  texture.minFilter = THREE.LinearMipmapLinearFilter;
  texture.generateMipmaps = true;
  texture.anisotropy = 4;
  texture.needsUpdate = true;
  return texture;
}

function makeSurfaceMaps(worn) {
  const width = 512;
  const height = 512;
  const color = new Uint8Array(width * height * 4);
  const relief = new Uint8Array(color.length);

  for (let y = 0; y < height; y++) {
    const v = (y + 0.5) / height;

    const veinA = 0.24 + 0.065 * Math.sin(v * 8)
      + 0.036 * (noise(v * 48, 7) - 0.5);
    const veinB = 0.77 + 0.055 * Math.sin(v * 11 + 1)
      + 0.032 * (noise(v * 54, 19) - 0.5);
    const trackA = 0.38 + 0.035 * Math.sin(v * 10);
    const trackB = 0.62 + 0.040 * Math.sin(v * 8 + 2);
    const limeRow = Math.abs(v - 0.14) < 0.016 || Math.abs(v - 0.86) < 0.016;

    for (let x = 0; x < width; x++) {
      const u = (x + 0.5) / width;
      const i = (y * width + x) * 4;
      const grain = hash(x, y) - 0.5;
      const stone = noise(u * 23 + 4, v * 57 + 2);

      // Querlamellen: dunkle Fuge und schmale, gebrochene Schieferkante.
      const band = v * 18 + 0.13 * (noise(u * 24, v * 29) - 0.5);
      const row = Math.floor(band);
      const f = band - row;
      const joint = 1 - smooth(Math.min(f, 1 - f), 0.012, 0.057);
      const lip = smooth(f, 0.025, 0.056) * (1 - smooth(f, 0.070, 0.144));
      const graphite = 24 + 9 * (hash(row, 41) - 0.5)
        + 12 * (stone - 0.5) + 8 * grain - 12 * joint + 10 * lip;

      const veinDistance = Math.min(Math.abs(u - veinA), Math.abs(u - veinB));
      const berry = (1 - smooth(veinDistance, 0.002, 0.010))
        * (0.42 + 0.46 * stone) * (1 - 0.56 * joint);

      let r = mix(graphite, 72, berry);
      let g = mix(graphite - 2, 32, berry);
      let b = mix(graphite + 4, 67, berry);

      if (worn) {
        // Zwei unregelmäßige Laufspuren mit feinen Kratzern in Rampenrichtung.
        const distance = Math.min(Math.abs(u - trackA), Math.abs(u - trackB));
        const lane = 1 - smooth(distance, 0.026, 0.101);
        const scuff = 0.7 * noise(u * 103, v * 20) + 0.3 * stone;
        const wear = lane * smooth(scuff, 0.34, 0.75) * (1 - 0.86 * joint);
        r = mix(r, 112 + 12 * grain, wear);
        g = mix(g, 105 + 12 * grain, wear);
        b = mix(b, 117 + 12 * grain, wear);
      }

      const edge = Math.min(u, 1 - u);
      if (limeRow && Math.abs(edge - 0.043) < 0.007) {
        const inlay = (0.82 + 0.18 * stone) * (1 - 0.48 * joint);
        r = mix(r, 170, inlay);
        g = mix(g, 218, inlay);
        b = mix(b, 51, inlay);
      }

      color[i] = r;
      color[i + 1] = g;
      color[i + 2] = b;
      color[i + 3] = 255;

      // Nur die Schieferstruktur prägt das Relief, nicht Abrieb oder Farbe.
      const h = 135 + 14 * (stone - 0.5) + 8 * grain - 69 * joint + 32 * lip;
      relief[i] = relief[i + 1] = relief[i + 2] = h;
      relief[i + 3] = 255;
    }
  }

  return {
    map: makeTexture(color, width, height, 'Pulsader_Ramp_Slate', true),
    bumpMap: makeTexture(relief, width, height, 'Pulsader_Ramp_Relief', false),
  };
}

function makeShellMap() {
  const size = 256;
  const data = new Uint8Array(size * size * 4);

  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const u = (x + 0.5) / size;
      const v = (y + 0.5) / size;
      const chip = noise(u * 18, v * 41);
      const seam = 0.5 + 0.5 * Math.sin(
        2 * Math.PI * (v * 12 + 0.29 * noise(u * 7, v * 20))
      );
      const layer = Math.pow(seam, 10);
      const base = 19 + 10 * (chip - 0.5) + 8 * (hash(x, y) - 0.5);
      const i = (y * size + x) * 4;

      data[i] = base + 14 * layer;
      data[i + 1] = base - 2 - 3 * layer;
      data[i + 2] = base + 4 + 9 * layer;
      data[i + 3] = 255;
    }
  }

  return makeTexture(data, size, size, 'Pulsader_Ramp_Graphite', true);
}

function makeWedgeGeometry() {
  const a = [-2, 0, -3];
  const b = [ 2, 0, -3];
  const c = [-2, 0,  3];
  const d = [ 2, 0,  3];
  const e = [-2, 2,  3];
  const f = [ 2, 2,  3];

  const positions = [];
  const uvs = [];
  const indices = [];

  // Getrennte Eckpunkte je Fläche ergeben harte Außenkanten und flache Normalen.
  function face(corners, coords) {
    const start = positions.length / 3;
    for (let i = 0; i < corners.length; i++) {
      positions.push(...corners[i]);
      uvs.push(...coords[i]);
    }
    for (let i = 1; i < corners.length - 1; i++) {
      indices.push(start, start + i, start + i + 1);
    }
  }

  face([a, e, f, b], [[0, 0], [0, 1], [1, 1], [1, 0]]); // Lauffläche
  const surfaceCount = indices.length;

  face([a, c, e],    [[0, 0], [1, 0], [1, 1]]);         // linke Wange
  face([b, f, d],    [[0, 0], [1, 1], [1, 0]]);         // rechte Wange
  face([c, d, f, e], [[0, 0], [1, 0], [1, 1], [0, 1]]); // Plateauanschluss
  face([a, b, d, c], [[0, 0], [1, 0], [1, 1], [0, 1]]); // Unterseite

  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geometry.setIndex(indices);
  geometry.addGroup(0, surfaceCount, 0);
  geometry.addGroup(surfaceCount, indices.length - surfaceCount, 1);
  geometry.computeVertexNormals();
  geometry.computeBoundingBox();
  geometry.computeBoundingSphere();
  return geometry;
}

export function createPulsaderRidgeRamp(variant = 'a') {
  const worn = variant === 'b';
  const surface = new THREE.MeshStandardMaterial({
    name: worn ? 'Pulsader_Slate_Worn' : 'Pulsader_Slate_Dark',
    ...makeSurfaceMaps(worn),
    bumpScale: 0.035,
    roughness: worn ? 0.83 : 0.92,
  });
  const shell = new THREE.MeshStandardMaterial({
    name: 'Pulsader_Graphite_Shell',
    map: makeShellMap(),
    roughness: 0.96,
  });

  const ramp = new THREE.Mesh(makeWedgeGeometry(), [surface, shell]);
  ramp.name = 'Pulsader_RidgeRamp_Wedge';
  ramp.castShadow = true;
  ramp.receiveShadow = true;

  const group = new THREE.Group();
  group.name = `Pulsader_RidgeRamp_${worn ? 'b' : 'a'}`;
  group.add(ramp);
  return group;
}
