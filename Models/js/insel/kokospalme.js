import * as THREE from 'three';

const PROFILE = {
  a: {
    height: 5.8,
    leanX: 1.65,
    leanZ: 0.35,
    baseRadius: 0.25,
    crownRadius: 0.17,
    frondLength: 2.65,
    frondWidth: 0.76,
    phase: 0.22,
    seed: 7157,
  },
  b: {
    height: 5.2,
    leanX: -1.05,
    leanZ: 0.52,
    baseRadius: 0.19,
    crownRadius: 0.13,
    frondLength: 2.05,
    frondWidth: 0.56,
    phase: 0.75,
    seed: 9113,
  },
};

const TAU = Math.PI * 2;
let materials;

function randomFrom(seed) {
  return () => {
    seed = (Math.imul(1664525, seed) + 1013904223) >>> 0;
    return seed / 4294967296;
  };
}

function makeTexture(width, height, pixel) {
  const data = new Uint8Array(width * height * 4);
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const i = (y * width + x) * 4;
      const [r, g, b] = pixel((x + 0.5) / width, (y + 0.5) / height);
      data[i] = Math.round(THREE.MathUtils.clamp(r, 0, 255));
      data[i + 1] = Math.round(THREE.MathUtils.clamp(g, 0, 255));
      data[i + 2] = Math.round(THREE.MathUtils.clamp(b, 0, 255));
      data[i + 3] = 255;
    }
  }

  const texture = new THREE.DataTexture(data, width, height, THREE.RGBAFormat);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.magFilter = THREE.LinearFilter;
  texture.minFilter = THREE.LinearMipmapLinearFilter;
  texture.generateMipmaps = true;
  texture.needsUpdate = true;
  return texture;
}

function getMaterials() {
  if (materials) return materials;

  const barkNoise = randomFrom(147);
  const bark = makeTexture(128, 256, (u, v) => {
    const ripple = 0.085 * Math.sin(TAU * u * 3)
      + 0.037 * Math.sin(TAU * u * 7 + 1.1);
    const band = ((v * 29 + ripple) % 1 + 1) % 1;
    const scar = band < 0.11 ? -35 : band < 0.19 ? 16 : 0;
    const fibres = 6 * Math.sin(TAU * u * 37 + 1.8 * Math.sin(TAU * v * 2));
    const tone = scar + fibres + (barkNoise() - 0.5) * 17;
    return [127 + tone, 101 + tone, 73 + tone];
  });
  bark.wrapS = THREE.RepeatWrapping;

  const leafNoise = randomFrom(431);
  const leaf = makeTexture(64, 128, (u, v) => {
    const vein = 1 - Math.min(1, Math.abs(u - 0.5) * 17);
    const pleats = 5 * Math.cos(TAU * (v * 21 - Math.abs(u - 0.5) * 2));
    const tone = vein * 28 + pleats + (leafNoise() - 0.5) * 9;
    return [59 + v * 23 + tone, 119 + v * 18 + tone, 42 + tone * 0.58];
  });

  const huskNoise = randomFrom(803);
  const husk = makeTexture(64, 64, (u, v) => {
    const fibres = 10 * Math.sin(TAU * u * 17 + 2 * Math.sin(TAU * v));
    const tone = fibres + (huskNoise() - 0.5) * 15;
    return [131 + tone, 109 + tone, 59 + tone];
  });
  husk.wrapS = THREE.RepeatWrapping;

  materials = {
    bark: new THREE.MeshStandardMaterial({ map: bark, roughness: 0.95 }),
    leaf: new THREE.MeshStandardMaterial({
      map: leaf,
      roughness: 0.82,
      side: THREE.DoubleSide,
      vertexColors: true,
    }),
    rib: new THREE.MeshStandardMaterial({ color: 0x82924b, roughness: 0.86 }),
    bud: new THREE.MeshStandardMaterial({ color: 0x697642, roughness: 0.9 }),
    nut: new THREE.MeshStandardMaterial({ map: husk, roughness: 0.94 }),
    nutGeometry: new THREE.SphereGeometry(1, 10, 7),
  };
  return materials;
}

function makeMesh(name, geometry, material) {
  const mesh = new THREE.Mesh(geometry, material);
  mesh.name = name;
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  return mesh;
}

function trunkPoint(p, t) {
  return new THREE.Vector3(
    p.leanX * t * t * (1.15 - 0.15 * t),
    p.height * t,
    p.leanZ * t * t,
  );
}

function makeTrunk(p) {
  const rings = 36;
  const sides = 12;
  const positions = [];
  const normals = [];
  const uvs = [];
  const indices = [];

  for (let i = 0; i <= rings; i++) {
    const t = i / rings;
    const center = trunkPoint(p, t);
    const tangent = new THREE.Vector3(
      p.leanX * (2.3 * t - 0.45 * t * t),
      p.height,
      2 * p.leanZ * t,
    ).normalize();
    const axisX = new THREE.Vector3(1, 0, 0)
      .addScaledVector(tangent, -tangent.x).normalize();
    const axisZ = new THREE.Vector3().crossVectors(axisX, tangent);
    const radius = THREE.MathUtils.lerp(p.baseRadius * 0.8, p.crownRadius, t)
      + p.baseRadius * 0.2 * Math.exp(-t * 22);

    for (let j = 0; j <= sides; j++) {
      const angle = TAU * (j % sides) / sides;
      const radial = axisX.clone().multiplyScalar(Math.cos(angle))
        .addScaledVector(axisZ, Math.sin(angle));
      const point = center.clone().addScaledVector(radial, radius);
      positions.push(point.x, point.y, point.z);
      normals.push(radial.x, radial.y, radial.z);
      uvs.push(j / sides, t);

      if (i < rings && j < sides) {
        const a = i * (sides + 1) + j;
        const b = a + sides + 1;
        indices.push(a, b, a + 1, a + 1, b, b + 1);
      }
    }
  }

  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geometry.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3));
  geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geometry.setIndex(indices);
  return geometry;
}

function makeFronds(crown, p, mat, rng) {
  const positions = [];
  const uvs = [];
  const colors = [];
  const indices = [];
  const frondCount = 10;

  for (let i = 0; i < frondCount; i++) {
    const upper = i >= 7;
    const angle = p.phase + (upper ? (i - 7) / 3 + 0.075 : i / 7) * TAU
      + (rng() - 0.5) * 0.23;
    const forward = new THREE.Vector3(Math.cos(angle), 0, Math.sin(angle));
    const sideways = new THREE.Vector3(-Math.sin(angle), 0, Math.cos(angle));
    const length = p.frondLength * (upper ? 0.76 : 1) * (0.88 + rng() * 0.24);
    const lift = length * (upper ? 0.95 : 0.72);
    const drop = length * (upper ? 0.68 : 0.99);
    const sweep = (rng() - 0.5) * 0.48;

    const spine = (t) => {
      const point = forward.clone().multiplyScalar(0.09 + length * t);
      point.addScaledVector(sideways, sweep * t * t);
      point.y = (upper ? 0.15 : 0.02) + lift * t - drop * t * t;
      return point;
    };

    const path = new THREE.CatmullRomCurve3(
      Array.from({ length: 9 }, (_, j) => spine(j / 8)),
    );
    crown.add(makeMesh(
      `Wedelrippe_${i + 1}`,
      new THREE.TubeGeometry(path, 12, upper ? 0.014 : 0.019, 5, false),
      mat.rib,
    ));

    for (const side of [-1, 1]) {
      for (let j = 0; j < 13; j++) {
        const t = 0.14 + j * 0.064 + (side > 0 ? 0.012 : 0);
        const envelope = Math.pow(Math.sin(Math.PI * t), 0.85) * (1 - 0.46 * t);
        const spread = p.frondWidth * envelope * (upper ? 0.84 : 1)
          * (0.88 + rng() * 0.24);
        const root = spine(t);
        const tip = spine(Math.min(1, t + 0.08 + 0.10 * t));
        tip.addScaledVector(sideways, side * spread);
        tip.y -= spread * (upper ? 0.32 : 0.57);

        const cross = tip.clone().sub(root);
        const across = new THREE.Vector3(-cross.z, 0, cross.x).normalize();
        const maxWidth = spread * (0.14 + rng() * 0.05);
        const light = (upper ? 1.07 : 0.88) + rng() * 0.14;
        const first = positions.length / 3;
        const steps = 7;

        // Schmale Ansatzkante, gefaltete Mittelrippe, zulaufende Spitze.
        for (let k = 0; k < steps; k++) {
          const s = k / steps;
          const width = maxWidth * Math.pow(Math.sin(Math.PI * s), 0.72)
            + 0.004 * (1 - s);
          const mid = root.clone().lerp(tip, s);
          mid.y += spread * 0.17 * Math.sin(Math.PI * s);

          for (let col = 0; col < 3; col++) {
            const point = mid.clone().addScaledVector(across, (col - 1) * width);
            if (col !== 1) point.y -= width * 0.40;
            positions.push(point.x, point.y, point.z);
            uvs.push(col / 2, s);
            colors.push(light, light, light);
          }

          if (k < steps - 1) {
            const a = first + k * 3;
            for (let col = 0; col < 2; col++) {
              const n = a + col;
              indices.push(n, n + 1, n + 3, n + 1, n + 4, n + 3);
            }
          }
        }

        const tipIndex = positions.length / 3;
        positions.push(tip.x, tip.y, tip.z);
        uvs.push(0.5, 1);
        colors.push(light, light, light);
        const last = first + (steps - 1) * 3;
        indices.push(last, last + 1, tipIndex, last + 1, last + 2, tipIndex);
      }
    }
  }

  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geometry.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  crown.add(makeMesh('Gefiederte_Wedel', geometry, mat.leaf));
}

export function createKokospalme(variant = 'a') {
  const key = variant === 'b' ? 'b' : 'a';
  const p = PROFILE[key];
  const mat = getMaterials();
  const rng = randomFrom(p.seed);

  const palm = new THREE.Group();
  palm.name = `Kokospalme_${key}`;
  palm.add(makeMesh('Gebogener_Stamm', makeTrunk(p), mat.bark));

  const crown = new THREE.Group();
  crown.name = 'Palmenkrone';
  crown.position.copy(trunkPoint(p, 1));
  palm.add(crown);

  const bud = makeMesh('Kronenansatz', mat.nutGeometry, mat.bud);
  bud.position.y = 0.025;
  bud.scale.set(p.crownRadius * 1.52, 0.28, p.crownRadius * 1.46);
  crown.add(bud);

  makeFronds(crown, p, mat, rng);

  const nuts = new THREE.Group();
  nuts.name = 'Kokosnuesse';
  const count = key === 'a' ? 5 : 3;

  for (let i = 0; i < count; i++) {
    const angle = p.phase + i * TAU / count + (rng() - 0.5) * 0.3;
    const radius = p.crownRadius + 0.08 + rng() * 0.05;
    const size = (key === 'a' ? 1 : 0.86) * (0.9 + rng() * 0.2);
    const nut = makeMesh(`Kokosnuss_${i + 1}`, mat.nutGeometry, mat.nut);
    nut.position.set(
      Math.cos(angle) * radius,
      -0.13 - rng() * 0.18,
      Math.sin(angle) * radius,
    );
    nut.scale.set(0.115 * size, 0.165 * size, 0.106 * size);
    nut.rotation.set(Math.sin(angle) * 0.32, angle, -Math.cos(angle) * 0.32);
    nuts.add(nut);
  }

  crown.add(nuts);
  return palm;
}
