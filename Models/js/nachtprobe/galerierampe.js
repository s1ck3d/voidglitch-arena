import * as THREE from 'three';

export function createGalerierampe(variant = 'a') {
  const mode = variant === 'b' ? 'b' : 'a';
  const L = 8;
  const H = 2;
  const D = 3;
  const halfD = D / 2;
  const grade = H / L;
  const angle = Math.atan(grade);
  const slopeScale = Math.hypot(1, grade);
  const yAt = x => x * grade;

  const group = new THREE.Group();
  group.name = `Galerierampe_${mode}`;
  group.userData.variant = mode;

  const standard = (color, roughness, metalness = 0) =>
    new THREE.MeshStandardMaterial({ color, roughness, metalness });

  const anthrazit = standard(0x29262d, 0.82);
  const pflaume = standard(0x482c44, 0.88);
  const messing = standard(0xb69053, 0.38, 0.68);
  const altesMessing = standard(0x80643e, 0.54, 0.54);

  // Kachelbares Griffmuster: versetzte Noppen, feine Körnung, matte Oberfläche.
  function makeTreadTexture() {
    const size = 128;
    const data = new Uint8Array(size * size * 4);
    let seed = 0x36a2197d;

    for (let j = 0; j < size; j++) {
      const v = ((j + 0.5) / size) * 8;
      const row = Math.floor(v);
      const dy = v - row - 0.5;

      for (let i = 0; i < size; i++) {
        const u = ((i + 0.5) / size) * 8 + (row % 2) * 0.5;
        const dx = u - Math.floor(u) - 0.5;
        const radius = Math.hypot(dx / 0.25, dy / 0.27);
        const stud = Math.max(0, 1 - radius) * (22 - 20 * (dx + dy));

        seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
        const grain = ((seed >>> 24) / 255 - 0.5) * 14;
        const k = 4 * (j * size + i);
        data[k] = Math.round(52 + grain + stud);
        data[k + 1] = Math.round(39 + grain + stud);
        data[k + 2] = Math.round(49 + grain + stud);
        data[k + 3] = 255;
      }
    }

    const texture = new THREE.DataTexture(data, size, size, THREE.RGBAFormat);
    texture.name = 'Galerierampe_Griffstruktur';
    texture.colorSpace = THREE.SRGBColorSpace;
    texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
    texture.repeat.set(16, 6);
    texture.magFilter = THREE.LinearFilter;
    texture.minFilter = THREE.LinearMipmapLinearFilter;
    texture.generateMipmaps = true;
    texture.needsUpdate = true;
    return texture;
  }

  const tread = new THREE.MeshStandardMaterial({
    map: makeTreadTexture(),
    roughness: 0.96,
    metalness: 0,
  });

  // Jede Fläche erhält eigene Vertices für harte Kanten am Rampenkörper.
  function faceGeometry(faces) {
    const positions = [];
    const uvs = [];
    const indices = [];
    const corners = [[0, 0], [0, 1], [1, 1], [1, 0]];

    for (const face of faces) {
      const base = positions.length / 3;
      face.forEach((point, i) => {
        positions.push(...point);
        uvs.push(...corners[i]);
      });
      indices.push(base, base + 1, base + 2);
      if (face.length === 4) indices.push(base, base + 2, base + 3);
    }

    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
    geometry.setIndex(indices);
    geometry.computeVertexNormals();
    return geometry;
  }

  function add(parent, name, geometry, material, castShadow = false) {
    const mesh = new THREE.Mesh(geometry, material);
    mesh.name = name;
    mesh.castShadow = castShadow;
    mesh.receiveShadow = true;
    parent.add(mesh);
    return mesh;
  }

  const lowN = [0, 0, -halfD];
  const lowP = [0, 0, halfD];
  const highN = [L, H, -halfD];
  const highP = [L, H, halfD];
  const baseN = [L, 0, -halfD];
  const baseP = [L, 0, halfD];

  const walkingSurface = add(
    group, 'Laufsohle',
    faceGeometry([[lowN, lowP, highP, highN]]),
    tread,
  );
  walkingSurface.userData.walkable = true;

  add(group, 'Rampenkörper', faceGeometry([
    [lowN, baseN, baseP, lowP],
    [baseN, highN, highP, baseP],
    [lowN, highN, baseN],
    [lowP, baseP, highP],
  ]), anthrazit, true);

  // Flache Einlagen folgen der Neigung. x und dx bleiben Grundrissmaße.
  const deck = new THREE.Group();
  deck.name = 'Einlagen_Laufsohle';
  deck.rotation.z = angle;
  group.add(deck);

  const flatPlane = new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2);
  function inlay(name, x, dx, z, dz, material, lift = 0.0025) {
    const mesh = add(deck, name, flatPlane, material);
    mesh.position.set(x * slopeScale, lift, z);
    mesh.scale.set(dx * slopeScale, 1, dz);
    return mesh;
  }

  const unitBox = new THREE.BoxGeometry(1, 1, 1);
  function box(parent, name, x, y, z, dx, dy, dz, material) {
    const mesh = add(parent, name, unitBox, material, true);
    mesh.position.set(x, y, z);
    mesh.scale.set(dx, dy, dz);
    return mesh;
  }

  function slopedBox(parent, name, x0, x1, height, z, dy, dz, material) {
    const x = (x0 + x1) / 2;
    const mesh = box(
      parent, name, x, yAt(x) + height, z,
      (x1 - x0) * slopeScale, dy, dz, material,
    );
    mesh.rotation.z = angle;
    return mesh;
  }

  function sideBand(name, side, x0, x1, drop, width, material) {
    const z = side * (halfD + 0.001);
    const y0 = yAt(x0) - drop;
    const y1 = yAt(x1) - drop;
    const points = [
      [x0, y0 - width, z], [x1, y1 - width, z],
      [x1, y1, z], [x0, y0, z],
    ];
    if (side < 0) points.reverse();
    add(group, name, faceGeometry([points]), material);
  }

  for (const side of [-1, 1]) {
    const label = side < 0 ? 'Zminus' : 'Zplus';
    inlay(`Messingkante_${label}`, 4, 7.94, side * 1.475, 0.028, messing);

    // Gestaffelte Enden bilden das Art-déco-Motiv an den Außenseiten.
    sideBand(`Zierstreifen_oben_${label}`, side, 0.50, 7.94, 0.057, 0.028, messing);
    sideBand(`Zierstreifen_mitte_${label}`, side, 1.03, 7.73, 0.156, 0.046, pflaume);
    sideBand(`Zierstreifen_unten_${label}`, side, 1.58, 7.52, 0.254, 0.020, altesMessing);

    const rail = new THREE.Group();
    rail.name = `Seitengeländer_${label}`;
    group.add(rail);
    const z = side * 1.432;

    // Geschlossene untere Brüstung, offenes Feld bis zum oberen Handlauf.
    slopedBox(rail, 'Brüstungsfüllung', 0.16, 7.84, 0.30, z, 0.40, 0.058, pflaume);
    slopedBox(rail, 'Brüstungssockel', 0.14, 7.86, 0.083, z, 0.060, 0.078, anthrazit);
    slopedBox(rail, 'Brüstungsabschluss', 0.14, 7.86, 0.51, z, 0.045, 0.084, messing);
    slopedBox(rail, 'Brüstungsfries', 0.30, 7.70, 0.40, z, 0.020, 0.065, altesMessing);
    slopedBox(rail, 'Handlaufkern', 0.095, 7.905, 1.015, z, 0.061, 0.112, anthrazit);
    slopedBox(rail, 'Handlauf_Messing', 0.095, 7.905, 1.051, z, 0.026, 0.108, messing);

    [0.16, 1.70, 3.23, 4.77, 6.30, 7.84].forEach((x, i) => {
      const y = yAt(x);
      box(rail, `Pfosten_${i + 1}`, x, y + 0.514, z, 0.068, 1.028, 0.078, anthrazit);
      box(rail, `Pfostenband_${i + 1}`, x, y + 0.875, z, 0.075, 0.033, 0.084, messing);
    });
  }

  if (mode === 'b') {
    const mint = standard(0x92dec1, 0.65);
    const apricot = standard(0xf3ad83, 0.65);
    const emblems = [1.90, 4.00, 6.10];

    for (let i = 0; i < 21; i++) {
      const x = 0.40 + i * 0.36;
      if (emblems.some(center => Math.abs(center - x) < 0.27)) continue;
      inlay(`Mittellinie_${i + 1}`, x, 0.19, 0, 0.026, mint);
    }

    const ringGeometry = new THREE.RingGeometry(0.108, 0.145, 40)
      .rotateX(-Math.PI / 2);

    emblems.forEach((x, i) => {
      const ring = add(deck, `Mint_Kreis_${i + 1}`, ringGeometry, mint);
      ring.position.set(x * slopeScale, 0.003, 0);

      const diamond = inlay(
        `Apricot_Raute_${i + 1}`, x, 0.113 / slopeScale, 0, 0.113, apricot, 0.003,
      );
      diamond.rotation.y = Math.PI / 4;
    });
  }

  return group;
}
