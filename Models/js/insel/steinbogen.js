import * as THREE from 'three';

const TAU = Math.PI * 2;
const SPRING = 1.64;
const WEDGE_COUNT = 11;
const SIZE = { x: 3.5, y: 3, z: 0.9 };

let stoneMaterials;

function seededRandom(value) {
  let state = 2166136261;
  for (const char of String(value)) {
    state = Math.imul(state ^ char.codePointAt(0), 16777619);
  }
  return () => {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
    return state / 4294967296;
  };
}

function smooth(lo, hi, value) {
  const t = THREE.MathUtils.clamp((value - lo) / (hi - lo), 0, 1);
  return t * t * (3 - 2 * t);
}

// Periodisches Werterauschen für nahtlos kachelbare Texturen.
function noise(u, v, period, salt) {
  const x = u * period;
  const y = v * period;
  const ix = Math.floor(x);
  const iy = Math.floor(y);
  const sx = smooth(0, 1, x - ix);
  const sy = smooth(0, 1, y - iy);

  function hash(a, b) {
    a = ((a % period) + period) % period;
    b = ((b % period) + period) % period;
    let h = Math.imul(a + salt, 374761393) ^ Math.imul(b, 668265263);
    h = Math.imul(h ^ (h >>> 13), 1274126177);
    return ((h ^ (h >>> 16)) >>> 0) / 4294967295;
  }

  const mix = THREE.MathUtils.lerp;
  return mix(
    mix(hash(ix, iy), hash(ix + 1, iy), sx),
    mix(hash(ix, iy + 1), hash(ix + 1, iy + 1), sx),
    sy,
  );
}

function getStoneMaterials() {
  if (stoneMaterials) return stoneMaterials;

  const size = 128;
  const levels = [0.66, 0.53, 0.40];
  const albedos = levels.map(() => new Uint8Array(size * size * 4));
  const relief = new Uint8Array(size * size * 4);
  const gray = [119, 126, 114]; // #777e72
  const darkMoss = [49, 76, 41];
  const lightMoss = [116, 143, 77];
  const mix = THREE.MathUtils.lerp;
  const byte = (v) => Math.round(THREE.MathUtils.clamp(v, 0, 255));

  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const u = (x + 0.5) / size;
      const v = (y + 0.5) / size;
      const broad = noise(u, v, 5, 19);
      const patch = noise(u, v, 13, 41);
      const grain = noise(u, v, 37, 53);
      const grit = noise(u, v, 61, 79);
      const p = 4 * (y * size + x);

      const pits = smooth(0.77, 0.96, grit);
      const height = byte(128 + 36 * (patch - 0.5) + 60 * (grain - 0.5) - 35 * pits);
      relief.set([height, height, height, 255], p);

      for (let k = 0; k < levels.length; k++) {
        const moss = smooth(
          levels[k] - 0.095,
          levels[k] + 0.095,
          0.60 * broad + 0.31 * patch + 0.09 * grain,
        );
        for (let c = 0; c < 3; c++) {
          const rock = gray[c] + 32 * (patch - 0.5) + 22 * (grain - 0.5) - 23 * pits;
          const green = mix(darkMoss[c], lightMoss[c], 0.58 * patch + 0.42 * grit);
          albedos[k][p + c] = byte(mix(rock, green, moss));
        }
        albedos[k][p + 3] = 255;
      }
    }
  }

  function texture(data, colorSpace) {
    const map = new THREE.DataTexture(data, size, size, THREE.RGBAFormat);
    map.colorSpace = colorSpace;
    map.wrapS = map.wrapT = THREE.RepeatWrapping;
    map.magFilter = THREE.LinearFilter;
    map.minFilter = THREE.LinearMipmapLinearFilter;
    map.generateMipmaps = true;
    map.needsUpdate = true;
    return map;
  }

  const bumpMap = texture(relief, THREE.NoColorSpace);
  stoneMaterials = albedos.map((data, i) => new THREE.MeshStandardMaterial({
    name: `Ruinenstein – Moosstufe ${i + 1}`,
    map: texture(data, THREE.SRGBColorSpace),
    bumpMap,
    bumpScale: 0.035,
    roughness: 0.96,
  }));
  return stoneMaterials;
}

function archPoint(rx, ry, angle) {
  return [rx * Math.cos(angle), SPRING + ry * Math.sin(angle)];
}

function addStone(group, points, depth, z, material, random, bevel = 0.022) {
  const shape = new THREE.Shape();
  shape.moveTo(...points[0]);
  for (const point of points.slice(1)) shape.lineTo(...point);
  shape.closePath();

  const geometry = new THREE.ExtrudeGeometry(shape, {
    depth,
    bevelEnabled: bevel > 0,
    bevelSize: bevel,
    bevelThickness: bevel,
    bevelSegments: 2,
  });
  geometry.translate(0, 0, z - depth / 2);

  const uv = geometry.getAttribute('uv');
  if (random) {
    const u = random();
    const v = random();
    for (let i = 0; i < uv.count; i++) {
      uv.setXY(i, uv.getX(i) * 0.85 + u, uv.getY(i) * 0.85 + v);
    }
    uv.needsUpdate = true;
  }

  const stone = new THREE.Mesh(geometry, material);
  stone.castShadow = stone.receiveShadow = true;
  group.add(stone);
}

function addVine(group, x, y, side, random, stemMaterial, leafMaterial) {
  const vine = new THREE.Group();
  vine.name = 'Ranke';
  vine.position.set(x, y, side * 0.367);
  group.add(vine);

  const length = 0.49 + random() * 0.57;
  const drift = (random() - 0.5) * 0.25;
  const phase = random() * TAU;
  const points = Array.from({ length: 10 }, (_, i) => {
    const f = i / 9;
    return new THREE.Vector3(
      drift * f + Math.sin(phase + f * TAU * 1.25) * 0.044 * f,
      -length * f,
      side * 0.068 * Math.min(f * 4, 1),
    );
  });
  const curve = new THREE.CatmullRomCurve3(points);
  vine.add(new THREE.Mesh(new THREE.TubeGeometry(curve, 20, 0.006, 5), stemMaterial));

  const positions = [];
  const colors = [];
  const indices = [];
  const palette = [0x456c36, 0x5d803d, 0x719b4a, 0x3c663f];
  const count = 7 + Math.floor(random() * 4);

  for (let i = 0; i < count; i++) {
    const f = (i + 1) / (count + 1);
    const p = curve.getPointAt(0.13 + f * 0.85);
    const flip = i % 2 === 0 ? 1 : -1;
    const angle = -0.33 - random() * 0.52;
    const dx = flip * Math.cos(angle);
    const dy = Math.sin(angle);
    const len = (0.095 + random() * 0.085) * (1 - f * 0.25);
    const width = len * (0.22 + random() * 0.09);
    const color = new THREE.Color(palette[Math.floor(random() * palette.length)]);
    const start = positions.length / 3;

    function vertex(along, across, rise, shade) {
      positions.push(
        p.x + along * dx - across * dy,
        p.y + along * dy + across * dx,
        p.z + side * rise,
      );
      colors.push(color.r * shade, color.g * shade, color.b * shade);
    }

    vertex(0, 0, 0, 0.70);
    vertex(len * 0.43, width, 0.002, 0.90);
    vertex(len, 0, 0.004, 1.03);
    vertex(len * 0.49, -width, 0.002, 0.76);
    vertex(len * 0.48, 0, 0.009, 1.17);
    for (const index of [0, 4, 1, 1, 4, 2, 2, 4, 3, 3, 4, 0]) {
      indices.push(start + index);
    }
  }

  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geometry.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  const leaves = new THREE.Mesh(geometry, leafMaterial);
  leaves.castShadow = leaves.receiveShadow = true;
  vine.add(leaves);

  return { vine, phase, length };
}

export function createSteinbogen(variant = 'a') {
  const root = new THREE.Group();
  root.name = `Steinbogen_${variant}`;

  const random = seededRandom(variant);
  const materials = getStoneMaterials();
  const masonry = new THREE.Group();
  masonry.name = 'Mauerwerk';
  root.add(masonry);

  // Zurückgesetzter Kern: Die Fugen bleiben sichtbar, ohne durchzuschauen.
  const core = [[-1.63, 0.015]];
  for (let i = 0; i <= 32; i++) {
    core.push(archPoint(1.63, 1.22, Math.PI * (1 - i / 32)));
  }
  core.push([1.63, 0.015], [1.10, 0.015]);
  for (let i = 0; i <= 32; i++) {
    core.push(archPoint(1.10, 1.00, Math.PI * i / 32));
  }
  core.push([-1.10, 0.015]);
  addStone(masonry, core, 0.56, 0, new THREE.MeshStandardMaterial({
    name: 'Dunkle Fugen',
    color: 0x4b5246,
    roughness: 1,
  }), null, 0);

  for (const side of [-1, 1]) {
    for (let row = 0; row < 4; row++) {
      const y0 = row === 0 ? 0.022 : row * SPRING / 4 + 0.025;
      const y1 = (row + 1) * SPRING / 4 - (row === 3 ? 0.034 : 0.025);
      const inner = 1.01 + (random() - 0.5) * 0.09;
      const outer = 1.72 + (random() - 0.5) * 0.08;
      const c = 0.035 + random() * 0.044;
      const points = [
        [inner + c, y0], [outer - c, y0],
        [outer, y0 + c], [outer - 0.018, y1 - c],
        [outer - c, y1], [inner + c, y1 - 0.009],
        [inner, y1 - c], [inner - 0.014, y0 + c],
      ].map(([x, y]) => [side * x, y]);
      const material = row === 0 ? materials[2] : materials[Math.floor(random() * 3)];
      addStone(masonry, points, 0.76 + random() * 0.06, (random() - 0.5) * 0.036, material, random);
    }
  }

  const step = Math.PI / WEDGE_COUNT;
  const cuts = Array.from({ length: WEDGE_COUNT + 1 }, (_, i) =>
    i * step + (i === 0 || i === WEDGE_COUNT ? 0 : (random() - 0.5) * 0.048),
  );

  for (let i = 0; i < WEDGE_COUNT; i++) {
    const a = cuts[i] + (i === 0 ? 0 : 0.027);
    const b = cuts[i + 1] - (i === WEDGE_COUNT - 1 ? 0 : 0.027);
    const mid = (a + b) / 2;
    const outer = (angle) => archPoint(1.72, 1.30 + (random() - 0.5) * 0.046, angle);
    const inner = (angle) => archPoint(1.02, 0.94 + (random() - 0.5) * 0.040, angle);
    const material = materials[random() < 0.66 ? 2 : 1];
    addStone(
      masonry,
      [outer(a), outer(mid), outer(b), inner(b), inner(mid), inner(a)],
      0.73 + random() * 0.06,
      (random() - 0.5) * 0.035,
      material,
      random,
      0.018,
    );
  }

  // Einschließlich abgeschrägter Steinkanten exakt einpassen.
  const bounds = new THREE.Box3().setFromObject(masonry, true);
  const span = bounds.getSize(new THREE.Vector3());
  const center = bounds.getCenter(new THREE.Vector3());
  masonry.scale.set(SIZE.x / span.x, SIZE.y / span.y, SIZE.z / span.z);
  masonry.position.set(
    -center.x * masonry.scale.x,
    -bounds.min.y * masonry.scale.y,
    -center.z * masonry.scale.z,
  );

  const vegetation = new THREE.Group();
  vegetation.name = 'Bewuchs';
  root.add(vegetation);
  const stemMaterial = new THREE.MeshStandardMaterial({ color: 0x374f29, roughness: 0.94 });
  const leafMaterial = new THREE.MeshStandardMaterial({
    vertexColors: true,
    side: THREE.DoubleSide,
    roughness: 0.85,
  });

  const vines = [];
  for (const side of [1, -1]) {
    const slots = side === 1 ? [1, 3, 5, 7, 9] : [2, 5, 8];
    for (const slot of slots) {
      const angle = (cuts[slot] + cuts[slot + 1]) / 2;
      const [x, y] = archPoint(1.37, 1.12, angle);
      vines.push(addVine(
        vegetation,
        x * masonry.scale.x + masonry.position.x,
        y * masonry.scale.y + masonry.position.y,
        side, random, stemMaterial, leafMaterial,
      ));
    }
  }

  root.userData.update = (t) => {
    for (const { vine, phase, length } of vines) {
      vine.rotation.z = (0.027 + 0.014 * length) * Math.sin(t * 1.4 + phase);
    }
  };

  return root;
}
