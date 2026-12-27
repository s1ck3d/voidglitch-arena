import * as THREE from 'three';

export function createGalleryRamp(variant = 'a') {
  const mode = variant === 'b' ? 'b' : 'a';
  const direction = mode === 'b' ? -1 : 1;
  const length = 8;
  const rise = 2.40;
  const halfDepth = 1.50;
  const yAt = x => x * rise / length;

  const group = new THREE.Group();
  group.name = `Wolkenarchiv_Galerierampe_${mode}`;
  group.userData.variant = mode;

  const standard = (color, roughness, metalness = 0) =>
    new THREE.MeshStandardMaterial({ color, roughness, metalness });

  const iris = standard(0x332350, 0.78);
  const irisSatin = standard(0x51406e, 0.56, 0.18);
  const porcelainRail = standard(0xf3eef8, 0.53);
  const lavenderRail = standard(0xb9a3d8, 0.60);
  const fasciaInlay = new THREE.MeshStandardMaterial({
    color: 0xa991cb,
    roughness: 0.68,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -1,
  });

  // Nahtlos kachelbare Griffnoppen mit versetzten Reihen und feiner Körnung.
  function makeGripTextures() {
    const size = 128;
    const albedo = new Uint8Array(size * size * 4);
    const relief = new Uint8Array(albedo.length);
    let seed = 0x6a1b9f27;

    function writeGray(data, i, value) {
      data[i] = data[i + 1] = data[i + 2] = Math.round(value);
      data[i + 3] = 255;
    }

    for (let j = 0; j < size; j++) {
      const v = (j + 0.5) * 8 / size;
      const row = Math.floor(v);
      const dy = v - row - 0.5;

      for (let i = 0; i < size; i++) {
        const u = (i + 0.5) * 8 / size + (row % 2) * 0.5;
        const dx = u - Math.floor(u) - 0.5;
        const dome = Math.max(0, 1 - (dx / 0.27) ** 2 - (dy / 0.24) ** 2);
        const edge = Math.min(i, j, size - 1 - i, size - 1 - j);
        const seam = Math.max(0, 1 - edge / 2);

        seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
        const grain = (seed >>> 24) / 255 - 0.5;
        const offset = 4 * (j * size + i);
        writeGray(albedo, offset, 247 + 5 * dome + 6 * grain - 18 * seam);
        writeGray(relief, offset, 110 + 64 * dome ** 2 + 10 * grain - 22 * seam);
      }
    }

    function texture(data, name, colorSpace) {
      const result = new THREE.DataTexture(data, size, size, THREE.RGBAFormat);
      result.name = name;
      result.colorSpace = colorSpace;
      result.wrapS = result.wrapT = THREE.RepeatWrapping;
      result.magFilter = THREE.LinearFilter;
      result.minFilter = THREE.LinearMipmapLinearFilter;
      result.generateMipmaps = true;
      result.anisotropy = 4;
      result.needsUpdate = true;
      return result;
    }

    return {
      map: texture(albedo, 'Wolkenarchiv_Griffmuster', THREE.SRGBColorSpace),
      bumpMap: texture(relief, 'Wolkenarchiv_Griffrelief', THREE.NoColorSpace),
    };
  }

  const gripTextures = makeGripTextures();
  const treadMaterial = color => new THREE.MeshStandardMaterial({
    color,
    ...gripTextures,
    bumpScale: 0.012,
    roughness: 0.94,
  });
  const porcelain = treadMaterial(0xf7f3fa);
  const lavender = treadMaterial(0xcebce6);

  function addMesh(parent, name, geometry, material) {
    const mesh = new THREE.Mesh(geometry, material);
    mesh.name = name;
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    parent.add(mesh);
    return mesh;
  }

  // Spiegelung direkt in der Geometrie. Die Dreiecksreihenfolge wird
  // mitgespiegelt, damit die Normalen auch bei Variante b nach außen zeigen.
  function addFaces(parent, name, faces, material, materialIndices) {
    const positions = [];
    const uvs = [];
    const indices = [];
    const geometry = new THREE.BufferGeometry();

    faces.forEach((face, faceIndex) => {
      const base = positions.length / 3;
      const start = indices.length;
      for (const [x, y, z, u = 0, v = 0] of face) {
        positions.push(direction * x, y, z);
        uvs.push(u, v);
      }
      for (let i = 1; i < face.length - 1; i++) {
        if (direction > 0) indices.push(base, base + i, base + i + 1);
        else indices.push(base, base + i + 1, base + i);
      }
      if (materialIndices) {
        geometry.addGroup(start, indices.length - start, materialIndices[faceIndex]);
      }
    });

    geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
    geometry.setIndex(indices);
    geometry.computeVertexNormals();
    return addMesh(parent, name, geometry, material);
  }

  const lowN = [0, 0, -halfDepth];
  const lowP = [0, 0, halfDepth];
  const highN = [length, rise, -halfDepth];
  const highP = [length, rise, halfDepth];
  const baseN = [length, 0, -halfDepth];
  const baseP = [length, 0, halfDepth];

  addFaces(group, 'Unterkonstruktion_Iris', [
    [lowN, baseN, baseP, lowP],
    [lowN, highN, baseN],
    [lowP, baseP, highP],
    [baseN, highN, highP, baseP],
  ], iris);

  // Drei bündige Felder, durchgehende UVs und keine Schwelle am Austritt.
  const treadPoint = (x, z) => [x, yAt(x), z, 16 * x / length, 2 * (z + halfDepth)];
  const treadStrip = (z0, z1) => [
    treadPoint(0, z0), treadPoint(0, z1),
    treadPoint(length, z1), treadPoint(length, z0),
  ];
  const tread = addFaces(group, 'Laufsohle_Porzellan_Flieder', [
    treadStrip(-halfDepth, -1),
    treadStrip(-1, 1),
    treadStrip(1, halfDepth),
  ], [lavender, porcelain], [0, 1, 0]);
  tread.userData.walkable = true;

  // Geneigte Profile mit lotrechten Stirnflächen.
  function beam(parent, name, x0, x1, z, width, lo, hi, material) {
    const point = (x, height, side) => [x, yAt(x) + height, z + side * width / 2];
    const a = point(x0, lo, -1), b = point(x0, lo, 1);
    const c = point(x1, lo, 1), d = point(x1, lo, -1);
    const A = point(x0, hi, -1), B = point(x0, hi, 1);
    const C = point(x1, hi, 1), D = point(x1, hi, -1);

    return addFaces(parent, name, [
      [A, B, C, D], [a, d, c, b],
      [a, A, D, d], [b, c, C, B],
      [a, b, B, A], [d, D, C, c],
    ], material);
  }

  const unitBox = new THREE.BoxGeometry(1, 1, 1);
  function box(parent, name, x, y, z, dx, dy, dz, material) {
    const mesh = addMesh(parent, name, unitBox, material);
    mesh.position.set(direction * x, y, z);
    mesh.scale.set(dx, dy, dz);
    return mesh;
  }

  for (const side of [-1, 1]) {
    const label = side < 0 ? 'Zminus' : 'Zplus';
    const zOuter = side * halfDepth;

    // Bündige Einlagen: Die Gesamtbreite bleibt bei 3 m.
    function sideBand(name, x0, x1, drop, width) {
      const face = [
        [x0, yAt(x0) - drop - width, zOuter],
        [x1, yAt(x1) - drop - width, zOuter],
        [x1, yAt(x1) - drop, zOuter],
        [x0, yAt(x0) - drop, zOuter],
      ];
      if (side < 0) face.reverse();
      addFaces(group, `${name}_${label}`, [face], fasciaInlay).castShadow = false;
    }

    sideBand('Fliederfries_oben', 0.42, 7.94, 0.056, 0.023);
    sideBand('Fliederfries_unten', 0.93, 7.70, 0.156, 0.012);

    const rail = new THREE.Group();
    rail.name = `Seitengelaender_${label}`;
    group.add(rail);
    const z = side * 1.42;

    beam(rail, 'Sockelprofil', 0.12, 7.88, z, 0.096, 0, 0.100, iris);
    beam(rail, 'Fliederleiste', 0.12, 7.88, z, 0.100, 0.100, 0.121, lavenderRail);
    beam(rail, 'Unterholm', 0.15, 7.85, z, 0.044, 0.415, 0.458, irisSatin);
    beam(rail, 'Mittelholm', 0.15, 7.85, z, 0.044, 0.675, 0.718, irisSatin);
    beam(rail, 'Handlaufkern', 0.09, 7.91, z, 0.104, 0.965, 1.020, irisSatin);
    beam(rail, 'Handlauf_Porzellan', 0.09, 7.91, z, 0.112, 1.020, 1.050, porcelainRail);

    [0.15, 1.69, 3.23, 4.77, 6.31, 7.85].forEach((x, i) => {
      box(rail, `Pfosten_${i + 1}`, x, yAt(x) + 0.495, z, 0.070, 1.030, 0.078, iris);
      box(rail, `Pfostenband_${i + 1}`, x, yAt(x) + 0.864, z,
        0.078, 0.030, 0.086, lavenderRail);
    });
  }

  return group;
}
