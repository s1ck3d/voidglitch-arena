import * as THREE from 'three';

export function createSitzinsel(variant = 'a') {
  const key = variant === 'b' ? 'b' : 'a';
  const seats = key === 'a' ? 2 : 3;
  const group = new THREE.Group();
  group.name = `L05_B07_Sitzinsel_${key}`;
  group.userData.variant = key;
  group.userData.seatCount = seats;

  function addMesh(parent, name, geometry, material, x, y, z) {
    const mesh = new THREE.Mesh(geometry, material);
    mesh.name = name;
    mesh.position.set(x, y, z);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    parent.add(mesh);
    return mesh;
  }

  function subGroup(parent, name, x, y, z, rotationX = 0) {
    const part = new THREE.Group();
    part.name = name;
    part.position.set(x, y, z);
    part.rotation.x = rotationX;
    parent.add(part);
    return part;
  }

  // Nahtlos kachelbarer Samtflor, ohne Canvas oder externe Bilddateien.
  function velvetTextures() {
    const size = 128;
    const color = new Uint8Array(size * size * 4);
    const bump = new Uint8Array(color.length);
    let seed = 0x53a71f09;

    for (let y = 0; y < size; y++) {
      for (let x = 0; x < size; x++) {
        seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
        const noise = (seed >>> 24) / 255 - 0.5;
        const warp = Math.sin(2 * Math.PI * (33 * x + 5 * y) / size);
        const nap = Math.sin(2 * Math.PI * (8 * x - y) / size);
        const c = Math.round(227 + 21 * noise + 7 * warp + 4 * nap);
        const h = Math.round(128 + 70 * noise + 18 * warp);
        const i = 4 * (y * size + x);
        color[i] = color[i + 1] = color[i + 2] = c;
        bump[i] = bump[i + 1] = bump[i + 2] = h;
        color[i + 3] = bump[i + 3] = 255;
      }
    }

    function texture(data, colorSpace) {
      const tex = new THREE.DataTexture(data, size, size, THREE.RGBAFormat);
      tex.colorSpace = colorSpace;
      tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
      tex.repeat.set(2.5, 2.5);
      tex.magFilter = THREE.LinearFilter;
      tex.minFilter = THREE.LinearMipmapLinearFilter;
      tex.generateMipmaps = true;
      tex.anisotropy = 4;
      tex.needsUpdate = true;
      return tex;
    }

    return {
      map: texture(color, THREE.SRGBColorSpace),
      bumpMap: texture(bump, THREE.NoColorSpace),
    };
  }

  const velvet = new THREE.MeshPhysicalMaterial({
    color: key === 'a' ? 0x613753 : 0x77405d,
    ...velvetTextures(),
    bumpScale: 0.0008,
    roughness: 0.86,
    sheen: 0.9,
    sheenColor: key === 'a' ? 0xb16e94 : 0xcd809c,
    sheenRoughness: 0.78,
  });
  const pipingMaterial = new THREE.MeshStandardMaterial({
    color: key === 'a' ? 0x8c526f : 0xa15c77,
    roughness: 0.85,
  });
  const anthracite = new THREE.MeshStandardMaterial({
    color: 0x29252e, roughness: 0.72, metalness: 0.18,
  });
  const aubergine = new THREE.MeshStandardMaterial({
    color: 0x392538, roughness: 0.65,
  });
  const brass = new THREE.MeshStandardMaterial({
    color: 0xb7955c, roughness: 0.35, metalness: 0.68,
  });
  const satinBrass = new THREE.MeshStandardMaterial({
    color: 0x8f7147, roughness: 0.47, metalness: 0.58,
  });
  const mint = new THREE.MeshStandardMaterial({
    color: 0x9bdbc4, roughness: 0.38,
  });
  const apricot = new THREE.MeshStandardMaterial({
    color: 0xe6aa86, roughness: 0.38,
  });

  function roundedRect(w, h, r) {
    const x = w / 2;
    const y = h / 2;
    const s = new THREE.Shape();
    s.moveTo(-x + r, -y);
    s.lineTo(x - r, -y);
    s.quadraticCurveTo(x, -y, x, -y + r);
    s.lineTo(x, y - r);
    s.quadraticCurveTo(x, y, x - r, y);
    s.lineTo(-x + r, y);
    s.quadraticCurveTo(-x, y, -x, y - r);
    s.lineTo(-x, -y + r);
    s.quadraticCurveTo(-x, -y, -x + r, -y);
    return s;
  }

  // Breite und Höhe liegen in XY, die Dicke in Z.
  const boxCache = new Map();
  function boxGeometry(w, h, d, r, bevel) {
    const id = [w, h, d, r, bevel].join('/');
    if (!boxCache.has(id)) {
      const depth = d - 2 * bevel;
      const geometry = new THREE.ExtrudeGeometry(
        roundedRect(w - 2 * bevel, h - 2 * bevel, r - bevel),
        {
          depth,
          steps: 1,
          curveSegments: 5,
          bevelEnabled: true,
          bevelThickness: bevel,
          bevelSize: bevel,
          bevelSegments: 3,
        },
      );
      geometry.translate(0, 0, -depth / 2);
      boxCache.set(id, geometry);
    }
    return boxCache.get(id);
  }

  function block(parent, name, material, x, y, z, w, h, d, r, bevel) {
    return addMesh(parent, name, boxGeometry(w, h, d, r, bevel), material, x, y, z);
  }

  function pipingGeometry(w, h, r, inset, thickness) {
    const points = roundedRect(w - 2 * inset, h - 2 * inset, r - inset)
      .getPoints(6)
      .map(({ x, y }) => new THREE.Vector3(x, y, 0));
    points.pop(); // Der geschlossene Spline ergänzt den doppelten Endpunkt.
    const curve = new THREE.CatmullRomCurve3(points, true, 'centripetal');
    return new THREE.TubeGeometry(curve, 96, thickness, 6, true);
  }

  function turnedGeometry(profile) {
    return new THREE.LatheGeometry(
      profile.map(([radius, height]) => new THREE.Vector2(radius, height)),
      20,
    );
  }

  const base = subGroup(group, 'Sockel_und_Messinggestell', 0, 0, 0);
  for (const side of [-1, 1]) {
    block(base, `Bodenkufe_${side}`, satinBrass, side * 1.60, 0.055, 0,
      0.20, 0.11, 1.60, 0.047, 0.034);
    block(base, `Kufenauflage_${side}`, anthracite, side * 1.60, 0.118, 0,
      0.16, 0.038, 1.42, 0.016, 0.010);
  }
  block(base, 'Geschlossener_Sockel', anthracite, 0, 0.195, 0,
    3.18, 0.20, 1.36, 0.065, 0.030);
  block(base, 'Sitztraverse', satinBrass, 0, 0.327, 0.020,
    3.16, 0.11, 1.31, 0.046, 0.024);
  block(base, 'Vordere_Zarge', aubergine, 0, 0.236, 0.651,
    3.07, 0.171, 0.124, 0.044, 0.016);

  // Gestufte Messinglinien und zwei kleine, nicht leuchtende Emaillezeichen.
  for (const side of [-1, 1]) {
    block(base, `Zargenlinie_${side}_lang`, brass, side * 0.79, 0.273, 0.711,
      1.25, 0.013, 0.009, 0.005, 0.002);
    block(base, `Zargenlinie_${side}_kurz`, satinBrass, side * 0.91, 0.194, 0.711,
      0.99, 0.010, 0.009, 0.004, 0.002);
  }
  const badgeRim = new THREE.CylinderGeometry(0.050, 0.050, 0.012, 32);
  const badgeFace = new THREE.CylinderGeometry(0.041, 0.041, 0.010, 32);
  addMesh(base, 'Fassung_Kreis', badgeRim, brass, -0.13, 0.233, 0.717)
    .rotation.x = Math.PI / 2;
  addMesh(base, 'Mint_Kreis', badgeFace, mint, -0.13, 0.233, 0.724)
    .rotation.x = Math.PI / 2;
  block(base, 'Fassung_Raute', brass, 0.13, 0.233, 0.717,
    0.073, 0.073, 0.013, 0.008, 0.004).rotation.z = Math.PI / 4;
  block(base, 'Apricot_Raute', apricot, 0.13, 0.233, 0.724,
    0.060, 0.060, 0.011, 0.007, 0.003).rotation.z = Math.PI / 4;

  const back = subGroup(group, 'Geneigte_Rueckenlehne', 0, 0.801, -0.490, -0.14);
  block(back, 'Lehnenschale', aubergine, 0, 0, 0,
    3.14, 0.65, 0.162, 0.088, 0.035);
  block(back, 'Rueckwand_Einsatz', anthracite, 0, -0.026, -0.083,
    2.98, 0.46, 0.043, 0.061, 0.014);
  block(group, 'Messingkrone', brass, 0, 1.125, -0.541,
    3.16, 0.050, 0.154, 0.021, 0.012);

  const span = 3.0;
  const pitch = span / seats;
  const seatW = pitch - 0.135;
  const backW = pitch - 0.088;
  const seatSeam = pipingGeometry(seatW, 1.10, 0.155, 0.075, 0.006);
  const backSeam = pipingGeometry(backW, 0.56, 0.126, 0.061, 0.005);

  for (let i = 0; i < seats; i++) {
    const x = -span / 2 + (i + 0.5) * pitch;
    const n = i + 1;
    const seat = subGroup(group, `Sitzplatz_${n}`, x, 0.452, 0.108, -Math.PI / 2);

    block(seat, `Sitzkissen_${n}`, velvet, 0, 0, 0,
      seatW, 1.10, 0.180, 0.155, 0.060);
    addMesh(seat, `Sitzkeder_${n}`, seatSeam, pipingMaterial, 0, 0, 0.089);

    block(back, `Lehnenpolster_${n}`, velvet, x, -0.027, 0.113,
      backW, 0.56, 0.145, 0.126, 0.048);
    addMesh(back, `Lehnenkeder_${n}`, backSeam, pipingMaterial, x, -0.027, 0.185);

    const motifW = Math.min(0.64, pitch * 0.62);
    for (let step = 0; step < 3; step++) {
      block(back, `Rueckwandlinie_${n}_${step}`, satinBrass,
        x, 0.055 - step * 0.044, -0.105,
        motifW * (1 - step * 0.23), 0.011, 0.008, 0.004, 0.002);
    }
  }

  const post = turnedGeometry([
    [0, 0], [0.072, 0], [0.072, 0.026], [0.059, 0.038],
    [0.043, 0.070], [0.034, 0.099], [0.035, 0.139],
    [0.048, 0.171], [0.051, 0.202], [0.046, 0.228],
    [0.034, 0.259], [0.035, 0.292], [0.054, 0.319],
    [0.057, 0.350], [0, 0.350],
  ]);
  const grip = turnedGeometry([
    [0, -0.432], [0.038, -0.432], [0.054, -0.412],
    [0.056, -0.381], [0.047, -0.351], [0.046, -0.310],
    [0.060, -0.250], [0.066, -0.130], [0.066, 0.130],
    [0.060, 0.250], [0.046, 0.310], [0.047, 0.351],
    [0.056, 0.381], [0.054, 0.412], [0.038, 0.432], [0, 0.432],
  ]);
  const collar = new THREE.CylinderGeometry(0.059, 0.059, 0.021, 20);

  for (let i = 0; i <= seats; i++) {
    const x = -span / 2 + i * pitch;
    const arm = subGroup(group, `Armlehne_${i + 1}`, x, 0, 0);
    for (const end of [-1, 1]) {
      addMesh(arm, `Spindel_${end}`, post, satinBrass, 0, 0.337, end * 0.346);
      addMesh(arm, `Messingring_${end}`, collar, brass, 0, 0.699, end * 0.384)
        .rotation.x = Math.PI / 2;
    }
    addMesh(arm, 'Gedrechselter_Griff', grip, aubergine, 0, 0.699, 0)
      .rotation.x = Math.PI / 2;
  }

  return group;
}
