import * as THREE from 'three';

function seededRandom(key) {
  let state = 2166136261;
  for (let i = 0; i < key.length; i++) {
    state = Math.imul(state ^ key.charCodeAt(i), 16777619);
  }
  state = (state >>> 0) || 1;

  return () => {
    state ^= state << 13;
    state ^= state >>> 17;
    state ^= state << 5;
    return (state >>> 0) / 4294967296;
  };
}

function createLeafTexture(random) {
  const width = 64;
  const height = 128;
  const pixels = new Uint8Array(width * height * 4);
  const [r, g, b] = [0x34, 0x73, 0x4b];

  for (let y = 0; y < height; y++) {
    const v = y / (height - 1);
    for (let x = 0; x < width; x++) {
      const d = Math.abs(2 * x / (width - 1) - 1);
      const midrib = Math.exp(-((d / 0.065) ** 2));
      const phase = (v - 0.23 * d) * 12;
      const sideVeins =
        Math.exp(-(((phase - Math.round(phase)) * 9) ** 2)) *
        (1 - d) * 0.32;
      const vein = midrib + sideVeins;
      const shade = 0.89 + 0.17 * v - 0.19 * d ** 3 +
        0.07 * (random() - 0.5);
      const i = 4 * (y * width + x);

      pixels[i] = r * shade + 26 * vein;
      pixels[i + 1] = g * shade + 31 * vein;
      pixels[i + 2] = b * shade + 14 * vein;
      pixels[i + 3] = 255;
    }
  }

  const texture = new THREE.DataTexture(pixels, width, height, THREE.RGBAFormat);
  texture.name = 'Farnblatt – prozedurale Adern';
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.generateMipmaps = true;
  texture.minFilter = THREE.LinearMipmapLinearFilter;
  texture.magFilter = THREE.LinearFilter;
  texture.needsUpdate = true;
  return texture;
}

export function createFarnbueschel(variant = 'a') {
  const key = String(variant);
  const random = seededRandom(`farn/form/${key}`);
  const range = (min, max) => min + (max - min) * random();

  const group = new THREE.Group();
  group.name = `Farnbueschel-${key}`;

  const crown = new THREE.Group();
  crown.name = 'Farnkrone';
  group.add(crown);

  const leafMaterial = new THREE.MeshStandardMaterial({
    map: createLeafTexture(seededRandom(`farn/textur/${key}`)),
    vertexColors: true,
    side: THREE.DoubleSide,
    roughness: 0.88,
  });
  const stemMaterial = new THREE.MeshStandardMaterial({
    color: '#487749',
    roughness: 0.9,
  });

  const sideAxis = new THREE.Vector3(1, 0, 0);
  const wind = [];

  function addFrond(angle, reach, rise, arc, pairs, leafletSize) {
    const frond = new THREE.Group();
    frond.name = `Wedel-${wind.length + 1}`;
    frond.rotation.y = angle;
    crown.add(frond);

    const positions = [];
    const uvs = [];
    const colors = [];
    const indices = [];

    const point = (s) => new THREE.Vector3(
      0,
      rise * Math.sin(arc * s),
      reach * s * (0.45 + 0.55 * s),
    );

    const tangent = (s) => new THREE.Vector3(
      0,
      rise * arc * Math.cos(arc * s),
      reach * (0.45 + 1.1 * s),
    ).normalize();

    function addBlade(root, tip, normal, halfWidth, sweep, tint) {
      const first = positions.length / 3;
      const rows = 12;
      const axis = tip.clone().sub(root);
      const length = axis.length();
      const across = new THREE.Vector3().crossVectors(normal, axis).normalize();

      for (let row = 0; row <= rows; row++) {
        const v = row / rows;
        const envelope = Math.sin(Math.PI * v);
        const serration = row % 2 === 0 ? 1 : 0.88;
        const width = halfWidth * Math.max(0.005, envelope ** 0.78) *
          (1.15 - 0.43 * v) * serration;
        const center = root.clone().addScaledVector(axis, v)
          .addScaledVector(across, sweep * length * v * v)
          .addScaledVector(normal, length * (0.10 * envelope - 0.09 * v * v));

        for (let column = 0; column < 3; column++) {
          const side = column - 1;
          const p = center.clone()
            .addScaledVector(across, side * width)
            .addScaledVector(normal, -Math.abs(side) * width * 0.23);
          positions.push(p.x, p.y, p.z);
          uvs.push(column / 2, v);
          colors.push(tint, tint, tint);
        }

        if (row < rows) {
          for (let column = 0; column < 2; column++) {
            const a = first + row * 3 + column;
            indices.push(a, a + 3, a + 1, a + 1, a + 3, a + 4);
          }
        }
      }
    }

    for (let i = 0; i < pairs; i++) {
      const s = 0.16 + 0.73 * i / (pairs - 1);
      const profile = Math.sin(Math.PI * s) ** 0.85 * (1 - 0.24 * s);

      for (const side of [-1, 1]) {
        const u = s + range(-0.014, 0.014);
        const root = point(u);
        const forward = tangent(u);
        const normal = forward.clone().cross(sideAxis).normalize();
        const length = leafletSize * profile * range(0.87, 1.12);
        const tip = root.clone()
          .addScaledVector(sideAxis, side * length * 0.93)
          .addScaledVector(forward, length * (0.40 + 0.40 * u))
          .addScaledVector(normal, length * range(-0.09, 0.12));

        addBlade(root, tip, normal, length * range(0.12, 0.17),
          -side * 0.10, range(0.76, 1.10));
      }
    }

    const tipRoot = point(0.88);
    addBlade(
      tipRoot,
      point(1).addScaledVector(tangent(1), 0.04),
      tangent(0.92).cross(sideAxis).normalize(),
      leafletSize * 0.095,
      0,
      range(0.92, 1.08),
    );

    const leaves = new THREE.BufferGeometry();
    leaves.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    leaves.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
    leaves.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
    leaves.setIndex(indices);
    leaves.computeVertexNormals();

    const stemPath = new THREE.CatmullRomCurve3(
      Array.from({ length: 13 }, (_, i) => point(0.98 * i / 12)),
    );
    const stem = new THREE.TubeGeometry(stemPath, 28, 0.0028, 5, false);

    function makeSwayMesh(geometry, material) {
      const position = geometry.getAttribute('position');
      const offsets = new Float32Array(position.count * 3);
      for (let i = 0; i < position.count; i++) {
        const u = THREE.MathUtils.clamp(
          0.58 * position.getZ(i) / reach + 0.42 * position.getY(i) / rise,
          0, 1,
        );
        const bend = u * u;
        // Nur horizontal biegen: Die Unterseite bleibt auf Bodenhöhe.
        offsets[3 * i] = 0.035 * bend;
        offsets[3 * i + 2] = 0.016 * bend;
      }
      geometry.morphTargetsRelative = true;
      geometry.morphAttributes.position = [
        new THREE.BufferAttribute(offsets, 3),
      ];

      const mesh = new THREE.Mesh(geometry, material);
      frond.add(mesh);
      return mesh;
    }

    wind.push({
      leaves: makeSwayMesh(leaves, leafMaterial),
      stem: makeSwayMesh(stem, stemMaterial),
      phase: angle + range(-0.45, 0.45),
    });
  }

  const startAngle = range(0, Math.PI * 2);
  for (let i = 0; i < 8; i++) {
    addFrond(
      startAngle + i * Math.PI / 4 + range(-0.16, 0.16),
      range(0.53, 0.67), range(0.39, 0.55), range(2.22, 2.62),
      11 + Math.floor(range(0, 3)), range(0.13, 0.17),
    );
  }

  for (let i = 0; i < 5; i++) {
    addFrond(
      startAngle + 0.32 + i * 2 * Math.PI / 5 + range(-0.18, 0.18),
      range(0.25, 0.43), range(0.62, 0.79), range(1.72, 2.17),
      9 + Math.floor(range(0, 3)), range(0.09, 0.13),
    );
  }

  // Ungestellte Geometrie messen und die Ruhemaße exakt einstellen.
  group.updateMatrixWorld(true);
  const bounds = new THREE.Box3().setFromObject(crown, true);
  const size = bounds.getSize(new THREE.Vector3());
  const center = bounds.getCenter(new THREE.Vector3());

  crown.scale.set(1.4 / size.x, 0.8 / size.y, 1.4 / size.z);
  crown.position.set(
    -center.x * crown.scale.x,
    -bounds.min.y * crown.scale.y,
    -center.z * crown.scale.z,
  );
  group.updateMatrixWorld(true);

  group.userData.update = (t) => {
    if (!Number.isFinite(t)) return;

    for (const { leaves, stem, phase } of wind) {
      const sway = 0.75 * Math.sin(1.15 * t + phase) +
        0.25 * Math.sin(0.63 * t + 1.8 * phase);
      leaves.morphTargetInfluences[0] = sway;
      stem.morphTargetInfluences[0] = sway;
    }
  };

  return group;
}
