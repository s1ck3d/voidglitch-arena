import * as THREE from 'three';

export function createVorhangportal(variant = 'a') {
  const mode = variant === 'b' ? 'b' : 'a';
  const halfClosed = mode === 'b';
  const root = new THREE.Group();
  root.name = `Vorhangportal_${mode}`;

  const group = (name) => {
    const node = new THREE.Group();
    node.name = name;
    root.add(node);
    return node;
  };

  const frame = group('Art-déco-Rahmen');
  const hardware = group('Messingstange und Ringe');
  const drapery = group('Pflaumensamt und Quasten');

  const standard = (color, metalness = 0, roughness = 0.65) =>
    new THREE.MeshStandardMaterial({ color, metalness, roughness });

  const charcoal = standard(0x26232a, 0.18, 0.59);
  const aubergine = standard(0x342138, 0.12, 0.54);
  const recess = standard(0x1d1721, 0.08, 0.76);
  const brass = standard(0xb18a4b, 0.76, 0.33);
  const darkBrass = standard(0x76552d, 0.64, 0.46);
  const braid = standard(0x8f693c, 0.29, 0.58);
  const braidLight = standard(0xc29c60, 0.35, 0.52);
  const stitch = standard(0x49243e, 0, 0.84);

  function mesh(parent, geometry, material, x = 0, y = 0, z = 0) {
    const node = new THREE.Mesh(geometry, material);
    node.position.set(x, y, z);
    node.castShadow = true;
    node.receiveShadow = true;
    parent.add(node);
    return node;
  }

  function box(parent, material, x, y, z, w, h, d) {
    return mesh(parent, new THREE.BoxGeometry(w, h, d), material, x, y, z);
  }

  function bar(material, x1, y1, x2, y2, z, thickness) {
    const dx = x2 - x1;
    const dy = y2 - y1;
    const node = box(frame, material, (x1 + x2) / 2, (y1 + y2) / 2, z,
      Math.hypot(dx, dy), thickness, 0.012);
    node.rotation.z = Math.atan2(dy, dx);
  }

  function tube(parent, points, radius, material, segments = 40, sides = 6) {
    const curve = new THREE.CatmullRomCurve3(points);
    return mesh(parent, new THREE.TubeGeometry(curve, segments, radius, sides, false), material);
  }

  const point = (x, y, z) => new THREE.Vector3(x, y, z);
  const lerp = THREE.MathUtils.lerp;
  const smooth = (t) => t * t * (3 - 2 * t);

  // Die beiden Sockel bilden die Außenkanten und setzen die Gesamttiefe.
  for (const side of [-1, 1]) {
    const x = side * 1.83;
    box(frame, charcoal, x, 0.075, 0, 0.34, 0.15, 0.70);
    box(frame, darkBrass, x, 0.168, 0, 0.32, 0.036, 0.58);
    box(frame, aubergine, x, 1.915, -0.035, 0.28, 3.46, 0.47);
    box(frame, recess, x, 1.90, 0.207, 0.15, 3.25, 0.024);
    box(frame, charcoal, x, 3.60, -0.005, 0.32, 0.12, 0.55);

    for (const offset of [-0.083, 0.083]) {
      box(frame, brass, x + offset, 1.89, 0.226, 0.014, 3.19, 0.016);
    }

    for (const y of [0.33, 3.43]) {
      box(frame, darkBrass, x, y, 0.230, 0.12, 0.022, 0.016);
    }

    if (halfClosed) {
      const y = 2.82;
      if (side < 0) {
        const disk = (material, radius, depth, z) => {
          const node = mesh(frame,
            new THREE.CylinderGeometry(radius, radius, depth, 32), material, x, y, z);
          node.rotation.x = Math.PI / 2;
        };
        disk(brass, 0.055, 0.018, 0.232);
        disk(standard(0x8be0c5, 0.10, 0.36), 0.044, 0.012, 0.245);
      } else {
        box(frame, brass, x, y, 0.232, 0.084, 0.084, 0.018).rotation.z = Math.PI / 4;
        box(frame, standard(0xf0aa83, 0.10, 0.36),
          x, y, 0.245, 0.066, 0.066, 0.012).rotation.z = Math.PI / 4;
      }
    }
  }

  // Gestufter Sturz mit symmetrischem Messingfächer.
  box(frame, charcoal, 0, 3.77, -0.012, 4.00, 0.24, 0.54);
  box(frame, aubergine, 0, 3.88, -0.012, 3.90, 0.10, 0.58);
  box(frame, charcoal, 0, 3.95, -0.012, 3.78, 0.10, 0.52);
  box(frame, brass, 0, 3.909, 0.282, 3.90, 0.018, 0.025);
  box(frame, darkBrass, 0, 3.676, 0.260, 3.98, 0.018, 0.023);

  for (const side of [-1, 1]) {
    for (let i = 0; i < 3; i++) {
      const y = 3.72 + i * 0.044;
      bar(darkBrass, side * (0.40 + i * 0.15), y, side * 1.75, y, 0.265, 0.010);
    }
    for (let i = 1; i <= 3; i++) {
      bar(brass, 0, 3.697, side * i * 0.102, 3.857 - i * 0.016, 0.271, 0.010);
    }
  }
  bar(brass, 0, 3.697, 0, 3.875, 0.271, 0.012);

  const rodY = 3.575;
  const rodZ = 0.142;
  mesh(hardware, new THREE.CylinderGeometry(0.025, 0.025, 3.60, 24),
    brass, 0, rodY, rodZ).rotation.z = Math.PI / 2;

  const finial = new THREE.LatheGeometry([
    [0.000, 0.000], [0.040, 0.000], [0.043, 0.012], [0.032, 0.024],
    [0.033, 0.035], [0.050, 0.052], [0.046, 0.071], [0.026, 0.087],
    [0.000, 0.097],
  ].map(([r, y]) => new THREE.Vector2(r, y)), 24);

  for (const side of [-1, 1]) {
    mesh(hardware, finial, brass, side * 1.80, rodY, rodZ).rotation.z =
      -side * Math.PI / 2;
  }

  // Wiederholbares Fadenrelief, ohne Bilddatei, Canvas oder DOM.
  const texSize = 32;
  const pixels = new Uint8Array(texSize * texSize * 4);
  for (let y = 0; y < texSize; y++) {
    for (let x = 0; x < texSize; x++) {
      const warp = Math.cos(2 * Math.PI * x / 4);
      const weft = Math.cos(2 * Math.PI * y / 4);
      const offset = (y * texSize + x) * 4;
      const value = Math.round(128 + 24 * warp + 11 * weft + 8 * warp * weft);
      pixels[offset] = pixels[offset + 1] = pixels[offset + 2] = value;
      pixels[offset + 3] = 255;
    }
  }

  const weave = new THREE.DataTexture(pixels, texSize, texSize, THREE.RGBAFormat);
  weave.wrapS = weave.wrapT = THREE.RepeatWrapping;
  weave.repeat.set(4, 16);
  weave.magFilter = THREE.LinearFilter;
  weave.minFilter = THREE.LinearMipmapLinearFilter;
  weave.generateMipmaps = true;
  weave.needsUpdate = true;

  const velvet = new THREE.MeshPhysicalMaterial({
    color: 0xffffff,
    vertexColors: true,
    side: THREE.DoubleSide,
    roughness: 0.87,
    sheen: 0.85,
    sheenColor: 0x9d5d8d,
    sheenRoughness: 0.82,
    bumpMap: weave,
    bumpScale: 0.0012,
  });

  const tieT = 0.60;
  const outer = 1.73;
  const panels = halfClosed ? [0.47, 0.87, 0.78] : [0.89, 1.40, 1.19];

  function innerAt(t) {
    return t <= tieT
      ? lerp(panels[0], panels[1], smooth(t / tieT))
      : lerp(panels[1], panels[2], smooth((t - tieT) / (1 - tieT)));
  }

  function foldPhase(s, t) {
    return 2 * Math.PI * (7 * s + 0.18 * Math.sin(7 * s + 3 * t)) +
      0.53 * Math.sin(Math.PI * t);
  }

  function clothPoint(side, s, t) {
    const phase = foldPhase(s, t);
    const gather = Math.exp(-((t - tieT) ** 2) / 0.019);
    const amplitude = (0.054 + 0.024 * t - 0.034 * gather) *
      lerp(0.46, 1, Math.min(1, t * 12));
    const x = lerp(outer, innerAt(t), s) +
      0.010 * Math.sin(Math.PI * s) * Math.sin(phase);
    const y = 3.525 - 3.455 * t +
      0.021 * t ** 9 * (0.5 + 0.5 * Math.cos(phase));
    const z = 0.112 + 0.030 * Math.exp(-16 * t) +
      amplitude * (Math.cos(phase) + 0.22 * Math.cos(2 * phase));
    return point(side * x, y, z);
  }

  const basePlum = new THREE.Color(0x582c50);
  const color = new THREE.Color();
  const ring = new THREE.TorusGeometry(0.034, 0.0055, 8, 24);
  const strap = new THREE.BoxGeometry(0.016, 0.035, 0.012);

  function makePanel(side) {
    const columns = 84;
    const rows = 64;
    const stride = columns + 1;
    const positions = [];
    const uvs = [];
    const colors = [];
    const indices = [];

    for (let j = 0; j <= rows; j++) {
      const t = j / rows;
      for (let i = 0; i <= columns; i++) {
        const s = i / columns;
        const p = clothPoint(side, s, t);
        positions.push(p.x, p.y, p.z);
        uvs.push(s, 1 - t);
        const fold = 0.5 + 0.5 * Math.cos(foldPhase(s, t));
        const hem = t > 0.978 ? 0.79 : 1;
        color.copy(basePlum).multiplyScalar((0.74 + fold * 0.34) * hem);
        colors.push(color.r, color.g, color.b);
      }
    }

    for (let j = 0; j < rows; j++) {
      for (let i = 0; i < columns; i++) {
        const a = j * stride + i;
        const b = a + 1;
        const c = a + stride;
        const d = c + 1;
        if (side > 0) indices.push(a, b, c, b, d, c);
        else indices.push(a, c, b, b, c, d);
      }
    }

    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
    geometry.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
    geometry.setIndex(indices);
    geometry.computeVertexNormals();

    const panel = mesh(drapery, geometry, velvet);
    panel.name = side < 0 ? 'Samtbahn links' : 'Samtbahn rechts';

    tube(drapery, Array.from({ length: 41 }, (_, i) => clothPoint(side, 1, i / 40)),
      0.008, stitch, 64);
    tube(drapery, Array.from({ length: 85 }, (_, i) => clothPoint(side, i / 84, 1)),
      0.007, stitch, 96);

    for (let i = 0; i < 8; i++) {
      const p = clothPoint(side, (i + 0.5) / 8, 0);
      mesh(hardware, ring, brass, p.x, rodY, rodZ).rotation.y = Math.PI / 2;
      mesh(drapery, strap, stitch, p.x, 3.534, p.z);
    }
  }

  function twistedCord(points, turns, radius) {
    const guide = new THREE.CatmullRomCurve3(points);
    const segments = Math.max(24, turns * 12);
    const frames = guide.computeFrenetFrames(segments, false);

    for (let strand = 0; strand < 2; strand++) {
      const samples = [];
      for (let i = 0; i <= segments; i++) {
        const t = i / segments;
        const angle = 2 * Math.PI * turns * t + Math.PI * strand;
        samples.push(guide.getPointAt(t)
          .addScaledVector(frames.normals[i], radius * Math.cos(angle))
          .addScaledVector(frames.binormals[i], radius * Math.sin(angle)));
      }
      tube(drapery, samples, radius * 1.08, strand ? braidLight : braid, segments);
    }
  }

  const tasselCap = new THREE.LatheGeometry([
    [0.000, 0.000], [0.028, 0.000], [0.032, 0.015], [0.024, 0.030],
    [0.020, 0.044], [0.026, 0.052], [0.017, 0.064], [0.000, 0.067],
  ].map(([r, y]) => new THREE.Vector2(r, y)), 24);

  const tasselCore = new THREE.CylinderGeometry(0.019, 0.036, 0.129, 20);

  function makeTieback(side) {
    const y = clothPoint(side, 1, tieT).y;
    const inner = innerAt(tieT);
    const knot = point(side * (inner - 0.018), y - 0.031, 0.205);

    twistedCord([
      point(side * 1.79, y + 0.096, 0.193),
      point(side * 1.70, y + 0.017, 0.192),
      point(side * lerp(outer, inner, 0.50), y - 0.042, 0.213),
      knot,
    ], 16, 0.007);

    mesh(drapery, new THREE.SphereGeometry(0.020, 14, 10), braidLight,
      knot.x, knot.y, knot.z);

    const x = knot.x - side * 0.043;
    const top = knot.y - 0.152;
    const z = 0.221;
    twistedCord([
      knot,
      point(knot.x - side * 0.045, knot.y - 0.050, 0.229),
      point(x, top + 0.060, z),
    ], 5, 0.005);

    mesh(drapery, tasselCap, brass, x, top, z);
    mesh(drapery, tasselCore, braid, x, top - 0.060, z);

    for (let i = 0; i < 18; i++) {
      const samples = [];
      for (let j = 0; j <= 8; j++) {
        const t = j / 8;
        const angle = 2 * Math.PI * i / 18 + 0.72 * t;
        const r = lerp(0.021, 0.041, t ** 0.8);
        const length = 0.140 + 0.006 * Math.sin(i * 2.4);
        samples.push(point(x + r * Math.cos(angle), top - length * t,
          z + r * Math.sin(angle)));
      }
      tube(drapery, samples, 0.0031, i % 3 === 0 ? braidLight : braid, 10, 5);
    }
  }

  for (const side of [-1, 1]) {
    makePanel(side);
    makeTieback(side);
  }

  return root;
}
