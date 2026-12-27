import * as THREE from 'three';

export function createWandnische(variant = 'a') {
  const id = variant === 'b' ? 'b' : 'a';
  const group = new THREE.Group();
  group.name = `Wandnische_${id}`;

  // Maße in Metern. Außenkanten: x ±0,60; y 0–3,50; z ±1,80.
  const width = 1.20;
  const height = 3.50;
  const depth = 3.60;
  const front = depth / 2;
  const back = -front;
  const recess = front - 0.42;
  const opening = 0.86;
  const sillY = 0.27;
  const lintelY = 3.12;

  function grainTexture(seed, brushed = false) {
    const size = 64;
    const pixels = new Uint8Array(size * size * 4);
    let state = seed >>> 0;
    const random = () => {
      state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
      return state / 4294967296;
    };

    for (let y = 0; y < size; y++) {
      const streak = (random() - 0.5) * 44;
      for (let x = 0; x < size; x++) {
        const i = (y * size + x) * 4;
        const value = brushed
          ? 209 + streak + (random() - 0.5) * 15
          : 230 + (random() - 0.5) * 24 + ((x + y) % 2 ? 5 : -5);
        pixels[i] = pixels[i + 1] = pixels[i + 2] = Math.round(value);
        pixels[i + 3] = 255;
      }
    }

    const texture = new THREE.DataTexture(
      pixels, size, size, THREE.RGBAFormat
    );
    if (!brushed) texture.colorSpace = THREE.SRGBColorSpace;
    texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
    texture.magFilter = THREE.LinearFilter;
    texture.minFilter = THREE.LinearMipmapLinearFilter;
    texture.generateMipmaps = true;
    texture.needsUpdate = true;
    return texture;
  }

  const grain = grainTexture(51);
  const brush = grainTexture(83, true);
  const material = (name, color, options = {}) => {
    const mat = new THREE.MeshStandardMaterial({ color, ...options });
    mat.name = name;
    return mat;
  };

  const anthracite = material('Anthrazit', 0x2c2830, {
    map: grain, roughness: 0.86,
  });
  const dark = material('Schattenfuge', 0x18151d, { roughness: 0.94 });
  const aubergine = material('Aubergine', 0x48263f, {
    map: grain, roughness: 0.59,
  });
  const velvet = material('Pflaumensamt', 0x683956, {
    map: grain, roughness: 0.97,
  });
  const brass = material('Messing gebürstet', 0xcba467, {
    metalness: 0.6, roughness: 0.53, roughnessMap: brush,
  });
  const bronze = material('Messing patiniert', 0x80603e, {
    metalness: 0.45, roughness: 0.68, roughnessMap: brush,
  });
  const glass = material('Warmes Lampenglas', 0xffdfae, {
    emissive: 0xffc983, emissiveIntensity: 0.55, roughness: 0.35,
  });
  const accentColor = id === 'a' ? 0x9be3c8 : 0xffb58a;
  const enamel = material(id === 'a' ? 'Mint-Emaille' : 'Apricot-Emaille', accentColor, {
    emissive: accentColor, emissiveIntensity: 0.12, roughness: 0.33,
  });

  // Quader und Zierleisten je Material bündeln, damit sich das Modul
  // mit wenigen Draw Calls entlang der Saalwand wiederholen lässt.
  const batches = new Map();

  function box(mat, x, y, z, w, h, d, angle = 0) {
    if (!batches.has(mat)) batches.set(mat, []);
    batches.get(mat).push([x, y, z, w, h, d, angle]);
  }

  function line(mat, z, thickness, x1, y1, x2, y2) {
    const dx = x2 - x1;
    const dy = y2 - y1;
    box(mat, (x1 + x2) / 2, (y1 + y2) / 2, z,
      Math.hypot(dx, dy), thickness, 0.010, Math.atan2(dy, dx));
  }

  function relief(name, mat, points, x, y, z, thickness) {
    const shape = new THREE.Shape();
    shape.moveTo(...points[0]);
    for (const point of points.slice(1)) shape.lineTo(...point);
    shape.closePath();
    const mesh = new THREE.Mesh(
      new THREE.ExtrudeGeometry(shape, { depth: thickness, bevelEnabled: false }),
      mat
    );
    mesh.name = name;
    mesh.position.set(x, y, z);
    group.add(mesh);
  }

  // Wandkörper und Laibung: vorne offen, hinten geschlossen.
  box(anthracite, 0, height / 2, (back + recess) / 2,
    width, height, recess - back);

  const faceBase = front - 0.04;
  const returnZ = (recess + faceBase) / 2;
  const returnDepth = faceBase - recess;

  for (const s of [-1, 1]) {
    box(anthracite, s * 0.515, height / 2, returnZ, 0.17, height, returnDepth);
    box(aubergine, s * 0.421, 1.695, returnZ, 0.018, 2.82, returnDepth);
    box(bronze, s * 0.410, 1.695, returnZ, 0.008, 2.72, 0.024);

    // Kannelierte Pilaster mit gestaffelten Sockeln und Kapitellen.
    box(aubergine, s * 0.515, 1.75, front - 0.022, 0.132, 3.40, 0.036);
    for (const dx of [-0.032, 0, 0.032]) {
      box(dx === 0 ? brass : bronze, s * 0.515 + dx, 1.695,
        front - 0.009, 0.009, 2.65, 0.016);
    }
    for (const y of [0.25, 3.15]) {
      box(bronze, s * 0.515, y, front - 0.010, 0.137, 0.060, 0.018);
      box(brass, s * 0.515, y, front - 0.005, 0.104, 0.024, 0.010);
    }
    box(brass, s * 0.431, 1.695, front - 0.005, 0.018, 2.85, 0.010);
  }

  box(anthracite, 0, sillY / 2, returnZ, opening, sillY, returnDepth);
  box(anthracite, 0, (lintelY + height) / 2, returnZ,
    opening, height - lintelY, returnDepth);
  box(dark, 0, sillY + 0.007, returnZ, 0.85, 0.014, returnDepth);
  box(dark, 0, 0.138, front - 0.022, opening, 0.222, 0.036);
  box(aubergine, 0, 3.309, front - 0.022, opening, 0.326, 0.036);

  for (const y of [sillY, lintelY]) {
    box(brass, 0, y, front - 0.005, 0.86, 0.018, 0.010);
  }
  for (const s of [-1, 1]) {
    for (let i = 0; i < 3; i++) {
      const y = 3.245 + i * 0.045;
      line(i === 2 ? brass : bronze, front - 0.006, 0.011,
        s * (0.035 + i * 0.027), y, s * (0.223 + i * 0.065), y);
    }
  }
  box(brass, 0, 3.31, front - 0.005, 0.026, 0.164, 0.010);
  box(bronze, 0, 0.129, front - 0.006, 0.59, 0.010, 0.010);

  // Gestufte, samtbezogene Rückwand im Messingrahmen.
  box(aubergine, 0, 1.695, recess + 0.013, 0.84, 2.83, 0.026);

  const stepped = (w, h) => [
    [-0.59 * w, -h], [0.59 * w, -h],
    [0.59 * w, -0.91 * h], [0.81 * w, -0.91 * h],
    [0.81 * w, -0.80 * h], [w, -0.80 * h],
    [w, 0.80 * h], [0.81 * w, 0.80 * h],
    [0.81 * w, 0.91 * h], [0.59 * w, 0.91 * h],
    [0.59 * w, h], [-0.59 * w, h],
    [-0.59 * w, 0.91 * h], [-0.81 * w, 0.91 * h],
    [-0.81 * w, 0.80 * h], [-w, 0.80 * h],
    [-w, -0.80 * h], [-0.81 * w, -0.80 * h],
    [-0.81 * w, -0.91 * h], [-0.59 * w, -0.91 * h],
  ];
  relief('Vitrinenrahmen', brass, stepped(0.35, 1.02), 0, 1.64, 1.404, 0.026);
  relief('Rahmenfalz', dark, stepped(0.331, 0.984), 0, 1.64, 1.429, 0.012);
  relief('Samtbespannung', velvet, stepped(0.314, 0.955), 0, 1.64, 1.440, 0.010);

  const motifY = 1.98;
  const motifZ = 1.450;

  if (id === 'a') {
    const disc = (name, mat, radius, z, thickness) => {
      const mesh = new THREE.Mesh(
        new THREE.CylinderGeometry(radius, radius, thickness, 48), mat
      );
      mesh.name = name;
      mesh.rotation.x = Math.PI / 2;
      mesh.position.set(0, motifY, z);
      group.add(mesh);
    };

    disc('Kreisfassung', brass, 0.222, motifZ + 0.013, 0.026);
    disc('Kreisgrund', dark, 0.203, motifZ + 0.029, 0.012);
    disc('Mint-Kreis', enamel, 0.116, motifZ + 0.041, 0.016);

    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.157, 0.006, 8, 48), brass);
    ring.name = 'Kreisornament';
    ring.position.set(0, motifY, motifZ + 0.040);
    group.add(ring);

    for (let i = -2; i <= 2; i++) {
      line(i === 0 ? brass : bronze, motifZ + 0.007, 0.012,
        i * 0.024, 1.08, i * 0.102, 1.53 - Math.abs(i) * 0.026);
    }
  } else {
    const diamond = (w, h) => [[0, -h], [w, 0], [0, h], [-w, 0]];

    relief('Rautenfassung', brass, diamond(0.238, 0.296), 0, motifY, motifZ, 0.025);
    relief('Rautengrund', dark, diamond(0.207, 0.258), 0, motifY, motifZ + 0.024, 0.014);
    relief('Apricot-Raute', enamel, diamond(0.133, 0.170), 0, motifY, motifZ + 0.037, 0.016);

    for (let i = 0; i < 3; i++) {
      const y = 1.09 + i * 0.13;
      const span = 0.137 + i * 0.027;
      for (const s of [-1, 1]) {
        line(i === 2 ? brass : bronze, motifZ + 0.007, 0.012,
          0, y, s * span, y + 0.125);
      }
    }
  }

  for (let i = 0; i < 3; i++) {
    box(i === 0 ? brass : bronze, 0, 0.95 - i * 0.063, motifZ + 0.006,
      0.30 - i * 0.058, 0.013, 0.012);
  }

  // Wandlampe mit warmem Leuchtglas; keine dynamische Lichtquelle.
  box(bronze, 0, 2.886, 1.443, 0.47, 0.219, 0.076);
  box(dark, 0, 2.886, 1.496, 0.438, 0.178, 0.058);
  box(glass, 0, 2.886, 1.534, 0.366, 0.083, 0.054);

  for (const s of [-1, 1]) {
    box(brass, s * 0.201, 2.886, 1.542, 0.041, 0.139, 0.066);
    box(brass, 0, 2.886 + s * 0.062, 1.550, 0.401, 0.016, 0.059);
  }
  for (const x of [-0.122, 0, 0.122]) {
    box(bronze, x, 2.886, 1.564, 0.010, 0.086, 0.010);
  }

  const unitBox = new THREE.BoxGeometry(1, 1, 1);
  const transform = new THREE.Object3D();

  for (const [mat, parts] of batches) {
    const mesh = new THREE.InstancedMesh(unitBox, mat, parts.length);
    mesh.name = `Wandnische · ${mat.name}`;
    parts.forEach(([x, y, z, w, h, d, angle], index) => {
      transform.position.set(x, y, z);
      transform.rotation.z = angle;
      transform.scale.set(w, h, d);
      transform.updateMatrix();
      mesh.setMatrixAt(index, transform.matrix);
    });
    mesh.instanceMatrix.needsUpdate = true;
    mesh.computeBoundingBox();
    mesh.computeBoundingSphere();
    group.add(mesh);
  }

  return group;
}
