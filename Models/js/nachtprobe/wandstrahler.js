import * as THREE from 'three';

export function createWandstrahler(variant = 'a') {
  const isMint = variant === 'b';
  const group = new THREE.Group();
  group.name = `Wandstrahler_${isMint ? 'b' : 'a'}`;

  // Prozedurale Rauheit für gebürstetes Messing, ohne externe Assets.
  function createBrushedRoughness() {
    const width = 64;
    const height = 128;
    const pixels = new Uint8Array(width * height * 4);
    const grain = new Float32Array(width);
    let seed = 1729;

    function random() {
      seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
      return seed / 4294967296;
    }

    for (let x = 0; x < width; x++) grain[x] = random() - 0.5;

    for (let y = 0; y < height; y++) {
      for (let x = 0; x < width; x++) {
        const value = Math.round(156 + 58 * grain[x] + 15 * (random() - 0.5));
        const index = 4 * (y * width + x);
        pixels[index] = pixels[index + 1] = pixels[index + 2] = value;
        pixels[index + 3] = 255;
      }
    }

    const texture = new THREE.DataTexture(pixels, width, height, THREE.RGBAFormat);
    texture.name = 'Wandstrahler_Messingbuerstung';
    texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
    texture.repeat.set(5, 3);
    texture.magFilter = THREE.LinearFilter;
    texture.minFilter = THREE.LinearMipmapLinearFilter;
    texture.generateMipmaps = true;
    texture.needsUpdate = true;
    return texture;
  }

  const roughnessMap = createBrushedRoughness();
  const brass = new THREE.MeshStandardMaterial({
    color: 0xb4874b,
    metalness: 0.78,
    roughness: 0.73,
    roughnessMap,
  });
  const polishedBrass = new THREE.MeshStandardMaterial({
    color: 0xd6ae70,
    metalness: 0.74,
    roughness: 0.35,
  });
  const plum = new THREE.MeshStandardMaterial({
    color: 0x382638,
    metalness: 0.12,
    roughness: 0.78,
  });
  const charcoal = new THREE.MeshStandardMaterial({
    color: 0x28262c,
    metalness: 0.35,
    roughness: 0.62,
  });
  const glassGlow = 0.46;
  const milkGlass = new THREE.MeshStandardMaterial({
    color: 0xffe9ce,
    emissive: 0xffc077,
    emissiveIntensity: glassGlow,
    roughness: 0.62,
  });
  const badge = new THREE.MeshStandardMaterial({
    color: isMint ? 0x9ae0c7 : 0xd39a55,
    emissive: isMint ? 0x51b79a : 0xa95e21,
    emissiveIntensity: isMint ? 0.28 : 0.10,
    roughness: 0.4,
  });

  function profile(name, points, material, z, depth, bevel = 0) {
    const shape = new THREE.Shape();
    shape.moveTo(...points[0]);
    for (let i = 1; i < points.length; i++) shape.lineTo(...points[i]);
    shape.closePath();

    const mesh = new THREE.Mesh(new THREE.ExtrudeGeometry(shape, {
      depth,
      steps: 1,
      bevelEnabled: bevel > 0,
      bevelThickness: bevel,
      bevelSize: bevel,
      bevelSegments: 2,
    }), material);
    mesh.name = name;
    mesh.position.z = z;
    group.add(mesh);
    return mesh;
  }

  function disc(name, radius, depth, y, z, material) {
    const mesh = new THREE.Mesh(
      new THREE.CylinderGeometry(radius, radius, depth, 32), material,
    );
    mesh.name = name;
    mesh.rotation.x = Math.PI / 2;
    mesh.position.set(0, y, z);
    group.add(mesh);
  }

  const backplate = [
    [-0.075, 0.000], [0.075, 0.000], [0.075, 0.025], [0.102, 0.052],
    [0.102, 0.140], [0.128, 0.166], [0.128, 0.432], [0.094, 0.466],
    [0.094, 0.510], [0.054, 0.550], [-0.054, 0.550], [-0.094, 0.510],
    [-0.094, 0.466], [-0.128, 0.432], [-0.128, 0.166], [-0.102, 0.140],
    [-0.102, 0.052], [-0.075, 0.025],
  ];
  profile('Messing-Wandplatte', backplate, brass, 0, 0.022);
  profile(
    'Pflaumenfarbene Einlage',
    backplate.map(([x, y]) => [x * 0.84, y * 0.91 + 0.024]),
    plum, 0.022, 0.011,
  );

  // Seitenprofil: Nach der Drehung entspricht die erste Koordinate +Z.
  const arm = profile('Ausleger', [
    [0.029, 0.145], [0.095, 0.145], [0.150, 0.184], [0.222, 0.199],
    [0.241, 0.223], [0.241, 0.253], [0.196, 0.251], [0.124, 0.225],
    [0.029, 0.209],
  ], brass, 0, 0.074, 0.003);
  arm.rotation.y = -Math.PI / 2;
  arm.position.x = 0.037;

  const fan = [
    [-0.045, 0.223], [0.045, 0.223], [0.094, 0.276], [0.132, 0.332],
    [0.173, 0.408], [0.173, 0.441], [0.146, 0.470], [0.114, 0.468],
    [0.092, 0.499], [0.057, 0.495], [0.036, 0.523], [-0.036, 0.523],
    [-0.057, 0.495], [-0.092, 0.499], [-0.114, 0.468], [-0.146, 0.470],
    [-0.173, 0.441], [-0.173, 0.408], [-0.132, 0.332], [-0.094, 0.276],
  ];
  profile('Fächerrücken', fan, charcoal, 0.221, 0.022, 0.002);
  profile('Messingfassung', fan, brass, 0.242, 0.014, 0.002);
  profile(
    'Milchglasfächer',
    fan.map(([x, y]) => [x * 0.915, y * 0.94 + 0.0225]),
    milkGlass, 0.257, 0.032, 0.0035,
  );

  const ribGeometry = new THREE.CylinderGeometry(0.00125, 0.0021, 1, 10);
  const up = new THREE.Vector3(0, 1, 0);

  function rib(x0, y0, x1, y1) {
    const direction = new THREE.Vector3(x1 - x0, y1 - y0, 0);
    const mesh = new THREE.Mesh(ribGeometry, polishedBrass);
    mesh.name = 'Messingrippe';
    mesh.position.set((x0 + x1) / 2, (y0 + y1) / 2, 0.2935);
    mesh.scale.y = direction.length();
    mesh.quaternion.setFromUnitVectors(up, direction.normalize());
    group.add(mesh);
  }

  rib(0, 0.248, 0, 0.506);
  for (const side of [-1, 1]) {
    rib(side * 0.008, 0.244, side * 0.040, 0.500);
    rib(side * 0.017, 0.242, side * 0.082, 0.475);
    rib(side * 0.026, 0.242, side * 0.131, 0.446);
  }

  disc('Medaillonfassung', 0.018, 0.009, 0.247, 0.294, polishedBrass);
  disc(isMint ? 'Mint-Kreis' : 'Bernstein-Kreis', 0.012, 0.0032, 0.247, 0.2984, badge);
  disc('Unterer Messingknopf', 0.010, 0.005, 0.065, 0.034, polishedBrass);
  disc('Oberer Messingknopf', 0.005, 0.004, 0.535, 0.023, polishedBrass);

  // Kurzer Lichtwurf nach vorn und leicht nach oben, ohne transparente Kegelfläche.
  const lightLevel = 3.2;
  const spot = new THREE.SpotLight(0xffc386, lightLevel, 1.45, 0.60, 0.78, 2);
  spot.name = 'Warmer Fächerstrahler';
  spot.position.set(0, 0.389, 0.301);
  spot.target.position.set(0, 0.72, 0.97);
  group.add(spot, spot.target);

  group.userData.update = (t) => {
    const flicker = 1
      + 0.013 * Math.sin(t * 3.1)
      + 0.007 * Math.sin(t * 7.7 + 0.8)
      + 0.004 * Math.sin(t * 13.4 + 1.6);
    milkGlass.emissiveIntensity = glassGlow * flicker;
    spot.intensity = lightLevel * flicker;
  };

  return group;
}
