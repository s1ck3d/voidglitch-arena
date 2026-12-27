import * as THREE from 'three';

const TAU = Math.PI * 2;
const v3 = (x, y, z) => new THREE.Vector3(x, y, z);

function seededRandom(key) {
  let state = 2166136261;
  for (const char of String(key)) {
    state = Math.imul(state ^ char.codePointAt(0), 16777619);
  }
  return () => {
    state = (state + 0x6D2B79F5) | 0;
    let n = Math.imul(state ^ (state >>> 15), state | 1);
    n ^= n + Math.imul(n ^ (n >>> 7), n | 61);
    return ((n ^ (n >>> 14)) >>> 0) / 4294967296;
  };
}

function makeTexture(width, height, sample, repeat = false) {
  const pixels = new Uint8ClampedArray(width * height * 4);
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const [r, g, b] = sample((x + 0.5) / width, (y + 0.5) / height);
      pixels.set([r, g, b, 255], 4 * (y * width + x));
    }
  }
  const texture = new THREE.DataTexture(
    new Uint8Array(pixels.buffer), width, height, THREE.RGBAFormat
  );
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.magFilter = THREE.LinearFilter;
  texture.minFilter = THREE.LinearMipmapLinearFilter;
  texture.generateMipmaps = true;
  if (repeat) texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
  texture.needsUpdate = true;
  return texture;
}

function makeLeafGeometry() {
  const rows = 8;
  const positions = [], uvs = [], indices = [];
  for (let i = 0; i <= rows; i++) {
    const t = i / rows;
    const arc = i === rows ? 0 : Math.sin(Math.PI * t);
    const width = 0.26 * arc ** 0.85 * (1.15 - 0.35 * t);
    for (const side of [-1, 0, 1]) {
      positions.push(
        side * width,
        0.11 * arc - 0.10 * t * t - 0.28 * width * Math.abs(side),
        t - 0.5
      );
      uvs.push((side + 1) / 2, t);
    }
    if (i === rows) continue;
    for (let j = 0; j < 2; j++) {
      const a = i * 3 + j, b = a + 1, c = a + 3, d = c + 1;
      if (i > 0) indices.push(a, c, b);
      if (i < rows - 1) indices.push(b, c, d);
    }
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  return geometry;
}

export function createDschungelbaum(variant = 'a') {
  const random = seededRandom(variant);
  const phase = random() * TAU;
  const tree = new THREE.Group();
  tree.name = `Dschungelbaum_${variant}`;

  const model = new THREE.Group();
  model.name = 'Baumkörper';
  tree.add(model);

  const bark = new THREE.MeshStandardMaterial({
    roughness: 0.96,
    map: makeTexture(128, 256, (u, v) => {
      const warp = 0.55 * Math.sin(TAU * (2 * v + 3 * u))
        + 0.32 * Math.sin(TAU * (5 * v - 2 * u));
      const groove = (0.5 + 0.5 * Math.sin(TAU * 19 * u + warp)) ** 6;
      const grain = Math.sin(TAU * (43 * u - 2 * v) + 1.4 * warp);
      const mottling = Math.sin(TAU * (7 * u + v)) * Math.cos(TAU * 3 * v);
      const d = -32 * groove + 7 * grain + 9 * mottling;
      return [108 + d, 79 + 0.8 * d, 53 + 0.6 * d];
    }, true)
  });

  const leafMaterial = new THREE.MeshStandardMaterial({
    side: THREE.DoubleSide,
    roughness: 0.86,
    map: makeTexture(96, 128, (u, v) => {
      const edge = Math.abs(u - 0.5);
      const midrib = Math.exp(-125 * edge);
      const veins = (0.5 + 0.5 * Math.cos(TAU * (8 * v - 5 * edge))) ** 12;
      const mottling = Math.sin(TAU * (3 * u + v)) * Math.cos(TAU * 4 * v);
      const d = 17 * midrib + 8 * veins * (1 - edge) + 5 * mottling - 17 * edge;
      return [52 + 0.7 * d, 115 + d, 75 + 0.65 * d]; // Basis: #34734b
    })
  });

  function addWood(name, points, radii, rings = 14, sides = 10, flatBase = false) {
    const curve = new THREE.CatmullRomCurve3(points);
    const { normals, binormals } = curve.computeFrenetFrames(rings, false);
    const positions = [], uvs = [], indices = [];
    const stride = sides + 1;
    const repeat = Math.max(1, curve.getLength() / 2.8);
    const point = v3(0, 0, 0);

    for (let j = 0; j <= rings; j++) {
      const t = j / rings;
      const center = curve.getPointAt(t);
      const f = t * (radii.length - 1);
      const k = Math.min(Math.floor(f), radii.length - 2);
      const radius = THREE.MathUtils.lerp(radii[k], radii[k + 1], f - k);
      for (let i = 0; i <= sides; i++) {
        const a = TAU * (i % sides) / sides;
        const ridge = flatBase ? 0.07 + 0.11 * (1 - t) : 0.07;
        const r = radius * (1 + ridge * Math.sin(5 * a + phase + 2 * t));
        point.copy(center)
          .addScaledVector(normals[j], Math.cos(a) * r)
          .addScaledVector(binormals[j], Math.sin(a) * r);
        positions.push(point.x, flatBase && j === 0 ? 0 : Math.max(0, point.y), point.z);
        uvs.push(i / sides, t * repeat);
        if (j < rings && i < sides) {
          const p = j * stride + i;
          indices.push(p, p + 1, p + stride, p + 1, p + stride + 1, p + stride);
        }
      }
    }

    for (const j of [0, rings]) {
      const center = curve.getPointAt(j / rings);
      const cap = positions.length / 3;
      positions.push(center.x, center.y, center.z);
      uvs.push(0.5, j / rings * repeat);
      for (let i = 0; i < sides; i++) {
        const a = j * stride + i;
        if (j === 0) indices.push(cap, a + 1, a);
        else indices.push(cap, a, a + 1);
      }
    }

    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
    geometry.setIndex(indices);
    geometry.computeVertexNormals();

    // Die Normalen an der UV-Naht zusammenführen.
    const normalsAttr = geometry.getAttribute('normal');
    const other = v3(0, 0, 0);
    for (let j = 0; j <= rings; j++) {
      const first = j * stride, last = first + sides;
      point.fromBufferAttribute(normalsAttr, first)
        .add(other.fromBufferAttribute(normalsAttr, last)).normalize();
      normalsAttr.setXYZ(first, point.x, point.y, point.z);
      normalsAttr.setXYZ(last, point.x, point.y, point.z);
    }

    const mesh = new THREE.Mesh(geometry, bark);
    mesh.name = name;
    mesh.castShadow = mesh.receiveShadow = true;
    model.add(mesh);
    return curve;
  }

  const trunk = addWood('Stamm', [
    v3(0, 0, 0), v3(0.08, 1.1, -0.10), v3(-0.15, 2.5, -0.03),
    v3(0.02, 3.6, 0.13), v3(0.17, 4.6, -0.04), v3(-0.04, 5.84, -0.15)
  ], [0.51, 0.29, 0.23, 0.18, 0.14, 0.09, 0.025], 28, 16, true);

  for (let i = 0; i < 5; i++) {
    const a = phase + i * TAU / 5 + (random() - 0.5) * 0.35;
    const length = 0.95 + random() * 0.36;
    const along = (r, y, turn = 0) => v3(
      Math.cos(a + turn) * r, y, Math.sin(a + turn) * r
    );
    addWood(`Brettwurzel_${i + 1}`, [
      along(0.14, 0.83 + random() * 0.22),
      along(0.40, 0.42),
      along(length * 0.72, 0.12, 0.13),
      along(length, 0.012, 0.22)
    ], [0.30, 0.25, 0.13, 0.012], 12, 10);
  }

  // Mittelpunkt und Halbachsen der überlappenden Kronenpolster.
  const lobes = [
    [-1.57, 5.08,  0.37, 1.00, 0.62, 0.90],
    [ 1.53, 5.18, -0.27, 1.04, 0.70, 0.94],
    [-0.54, 5.35, -1.43, 1.00, 0.71, 0.97],
    [ 0.62, 5.09,  1.40, 1.04, 0.66, 0.96],
    [-1.11, 5.65,  1.02, 0.89, 0.71, 0.84],
    [ 1.12, 5.69, -1.01, 0.96, 0.70, 0.85],
    [-0.93, 6.03, -0.49, 0.99, 0.71, 0.96],
    [ 0.82, 6.02,  0.60, 0.99, 0.75, 0.96],
    [ 0.00, 6.30, -0.04, 1.10, 0.70, 1.06]
  ].map(([x, y, z, rx, ry, rz]) => [
    x + (random() - 0.5) * 0.20,
    y + (random() - 0.5) * 0.14,
    z + (random() - 0.5) * 0.20,
    rx, ry, rz
  ]);

  lobes.forEach(([x, y, z], i) => {
    const start = trunk.getPointAt(0.48 + i * 0.037);
    const radius = 0.17 - i * 0.007;
    const branch = addWood(`Ast_${i + 1}`, [
      start,
      v3(x * 0.52, start.y + (y - start.y) * 0.48, z * 0.52),
      v3(x * 0.94, y - 0.12, z * 0.94)
    ], [radius, radius * 0.58, 0.015]);

    if (i < 6) {
      addWood(`Astgabel_${i + 1}`, [
        branch.getPointAt(0.65),
        v3(x * 0.88 - z * 0.24, y - 0.39, z * 0.88 + x * 0.24),
        v3(x - z * 0.40, y - 0.20, z + x * 0.40)
      ], [radius * 0.37, radius * 0.21, 0.009], 8, 8);
    }
  });

  const crown = new THREE.Group();
  crown.name = 'Breitkrone';
  crown.position.set(0, 4.65, 0);
  model.add(crown);

  const leavesPerLobe = 170;
  const leafGeometry = makeLeafGeometry();
  const foliage = new THREE.InstancedMesh(
    leafGeometry, leafMaterial, lobes.length * leavesPerLobe
  );
  foliage.name = 'Blattwerk';
  foliage.castShadow = foliage.receiveShadow = true;
  crown.add(foliage);

  const leaf = new THREE.Object3D();
  leaf.rotation.order = 'YXZ';
  const tint = new THREE.Color();
  const point = v3(0, 0, 0);
  const bounds = new THREE.Box3();
  const vertices = leafGeometry.getAttribute('position');
  let index = 0;

  for (const [x, y, z, rx, ry, rz] of lobes) {
    for (let i = 0; i < leavesPerLobe; i++) {
      const a = random() * TAU;
      const h = 2 * random() - 1;
      const r = i % 5 === 0 ? 0.72 * Math.cbrt(random()) : 0.70 + 0.30 * random();
      const horizontal = r * Math.sqrt(1 - h * h);
      leaf.position.set(
        x + rx * horizontal * Math.cos(a),
        y + ry * r * h - crown.position.y,
        z + rz * horizontal * Math.sin(a)
      );
      leaf.rotation.set(
        0.23 - 0.28 * h + (random() - 0.5) * 0.76,
        Math.PI / 2 - a + (random() - 0.5) * 1.8,
        (random() - 0.5) * 1.25
      );
      const size = 0.30 + 0.31 * random();
      leaf.scale.set(size * (0.83 + 0.37 * random()), size, size);
      leaf.updateMatrix();

      const light = 0.78 + 0.38 * random() + 0.10 * h;
      tint.setRGB(light * (0.93 + 0.14 * random()), light, light * 0.97);
      foliage.setMatrixAt(index, leaf.matrix);
      foliage.setColorAt(index++, tint);

      // Die tatsächlichen Blattspitzen für die Ruhemaße erfassen.
      for (let j = 0; j < vertices.count; j++) {
        bounds.expandByPoint(point.fromBufferAttribute(vertices, j).applyMatrix4(leaf.matrix));
      }
    }
  }
  foliage.instanceMatrix.needsUpdate = true;
  foliage.instanceColor.needsUpdate = true;
  foliage.boundingBox = bounds;
  foliage.boundingSphere = bounds.getBoundingSphere(new THREE.Sphere());

  const restBox = new THREE.Box3().setFromObject(model, true);
  const size = restBox.getSize(v3(0, 0, 0));
  const center = restBox.getCenter(v3(0, 0, 0));
  model.scale.set(5 / size.x, 7 / size.y, 5 / size.z);
  model.position.set(
    -center.x * model.scale.x,
    -restBox.min.y * model.scale.y,
    -center.z * model.scale.z
  );

  tree.userData.update = (t) => {
    crown.rotation.x = 0.018 * Math.sin(0.73 * t + phase);
    crown.rotation.z = 0.025 * Math.sin(0.51 * t + phase);
  };

  tree.updateMatrixWorld(true);
  return tree;
}
