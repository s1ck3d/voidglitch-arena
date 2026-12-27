import * as THREE from 'three';

const WIDTH = 1.80;
const HEIGHT = 0.95;
const DEPTH = 1.25;
const TAU = Math.PI * 2;

function makeTexture(name, width, height, sample, repeatS = false) {
  const data = new Uint8Array(width * height * 4);

  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const [r, g, b] = sample((x + 0.5) / width, (y + 0.5) / height);
      const i = (y * width + x) * 4;
      data[i] = r;
      data[i + 1] = g;
      data[i + 2] = b;
      data[i + 3] = 255;
    }
  }

  const map = new THREE.DataTexture(data, width, height, THREE.RGBAFormat);
  map.name = name;
  map.colorSpace = THREE.SRGBColorSpace;
  map.wrapS = repeatS ? THREE.RepeatWrapping : THREE.ClampToEdgeWrapping;
  map.magFilter = THREE.LinearFilter;
  map.minFilter = THREE.LinearMipmapLinearFilter;
  map.generateMipmaps = true;
  map.needsUpdate = true;
  return map;
}

function makeGlaze() {
  return makeTexture('SpecimenCase_PorcelainGlaze', 128, 128, (u, v) => {
    const tone = Math.round(
      247 +
      2.8 * Math.sin(TAU * (2 * u + v)) +
      1.6 * Math.sin(TAU * (7 * u - 3 * v)) +
      0.9 * Math.sin(TAU * (29 * u + 23 * v))
    );
    return [tone, tone, tone + 2];
  });
}

function gridDistance(t, count) {
  return Math.abs(t * count - Math.round(t * count)) / count;
}

function makeDrumChart() {
  return makeTexture('SpecimenCase_WeatherChart', 256, 128, (u, v) => {
    if (v < 0.065 || v > 0.935) return [169, 148, 185];
    if (v < 0.08 || v > 0.92) return [111, 83, 136];

    const traceA = 0.61 + 0.095 * Math.sin(TAU * 2 * u)
                        + 0.038 * Math.sin(TAU * (7 * u + 0.2));
    const traceB = 0.34 + 0.066 * Math.sin(TAU * (3 * u + 0.3))
                        + 0.024 * Math.sin(TAU * 11 * u);

    if (Math.abs(v - traceA) < 0.012) return [77, 48, 111];
    if (Math.abs(v - traceB) < 0.010) return [153, 104, 53];
    if (gridDistance(u, 24) < 0.0024 || gridDistance(v, 12) < 0.004) {
      return [213, 198, 222];
    }
    return [246, 239, 228];
  }, true);
}

function makePlateFace() {
  return makeTexture('SpecimenCase_MeasuringPlate', 128, 128, (u, v) => {
    const edge = Math.min(u, 1 - u, v, 1 - v);
    if (edge < 0.035) return [196, 178, 215];
    if (edge < 0.052) return [130, 99, 153];

    const x = u - 0.42;
    const y = v - 0.52;
    const r = Math.hypot(x, y);
    if (Math.abs(r - 0.22) < 0.009 || Math.abs(r - 0.12) < 0.007) {
      return [138, 109, 161];
    }
    if (r < 0.26 && (Math.abs(x) < 0.006 || Math.abs(y) < 0.006)) {
      return [87, 62, 122];
    }
    if (r < 0.030) return [171, 124, 65];

    if (u > 0.75 && u < 0.90 && v > 0.20 && v < 0.80) {
      const tickEnd = gridDistance(v, 5) < 0.011 ? 0.90 : 0.84;
      if (u < 0.771 || (u < tickEnd && gridDistance(v, 20) < 0.008)) {
        return [87, 62, 122];
      }
    }
    return [246, 241, 249];
  });
}

function makePlaque(variant) {
  const glyphs = {
    A: ['010', '101', '111', '101', '101'],
    B: ['110', '101', '110', '101', '110'],
    1: ['010', '110', '010', '010', '111'],
    2: ['110', '001', '010', '100', '111'],
  };
  const label = `${variant.toUpperCase()}12`;

  return makeTexture('SpecimenCase_ArchiveNumber', 128, 32, (u, v) => {
    const x = Math.floor(u * 128);
    const y = Math.floor((1 - v) * 32);
    const edge = Math.min(x, 127 - x, y, 31 - y);
    if (edge === 2) return [169, 128, 75];
    if (x >= 13 && x <= 22 && y >= 9 && y <= 22) {
      return [184, 144, 89];
    }

    const px = x - 48;
    const py = y - 6;
    if (px >= 0 && px < 44 && py >= 0 && py < 20) {
      const ch = label[Math.floor(px / 16)];
      const col = Math.floor((px % 16) / 4);
      const row = Math.floor(py / 4);
      if (ch && col < 3 && glyphs[ch][row][col] === '1') {
        return [243, 228, 199];
      }
    }
    return [55, 38, 80];
  });
}

export function createSpecimenCase(variant = 'a') {
  if (variant !== 'a' && variant !== 'b') {
    throw new RangeError("createSpecimenCase: Erwartete Variante 'a' oder 'b'.");
  }

  const group = new THREE.Group();
  group.name = `Wolkenarchiv_Schaukasten_${variant}`;

  const glaze = makeGlaze();
  const porcelain = new THREE.MeshStandardMaterial({
    color: 0xf4f0f8, map: glaze, roughness: 0.39,
  });
  const lilac = new THREE.MeshStandardMaterial({
    color: 0xc5b1dc, map: glaze, roughness: 0.47,
  });
  const iris = new THREE.MeshStandardMaterial({
    color: 0x3a2863, roughness: 0.54,
  });
  const liner = new THREE.MeshStandardMaterial({
    color: 0x2c1d47, roughness: 0.84,
  });
  const brass = new THREE.MeshStandardMaterial({
    color: 0xb78d52, metalness: 0.68, roughness: 0.36,
  });
  const glass = new THREE.MeshStandardMaterial({
    color: 0xded5f2,
    roughness: 0.22,
    transparent: true,
    opacity: 0.16,
    depthWrite: false,
    side: THREE.FrontSide,
  });

  function mesh(name, geometry, material, x, y, z, parent = group) {
    const object = new THREE.Mesh(geometry, material);
    object.name = name;
    object.position.set(x, y, z);
    object.castShadow = material !== glass;
    object.receiveShadow = material !== glass;
    parent.add(object);
    return object;
  }

  function box(name, w, d, bottom, top, material, x = 0, z = 0, parent = group) {
    return mesh(
      name, new THREE.BoxGeometry(w, top - bottom, d),
      material, x, (bottom + top) / 2, z, parent
    );
  }

  function beveledLayer(name, w, d, bottom, top, bevel, material) {
    const x = w / 2 - bevel;
    const z = d / 2 - bevel;
    const shape = new THREE.Shape();
    shape.moveTo(-x, -z);
    shape.lineTo(x, -z);
    shape.lineTo(x, z);
    shape.lineTo(-x, z);
    shape.closePath();

    const geometry = new THREE.ExtrudeGeometry(shape, {
      depth: top - bottom - 2 * bevel,
      steps: 1,
      bevelEnabled: true,
      bevelSize: bevel,
      bevelThickness: bevel,
      bevelSegments: 1,
    });
    geometry.rotateX(-Math.PI / 2);
    return mesh(name, geometry, material, 0, bottom + bevel, 0);
  }

  function ring(name, w, d, rail, bottom, top, material) {
    const x = (w - rail) / 2;
    const z = (d - rail) / 2;
    box(`${name}_Front`, w, rail, bottom, top, material, 0, z);
    box(`${name}_Rear`, w, rail, bottom, top, material, 0, -z);
    box(`${name}_Left`, rail, d - 2 * rail, bottom, top, material, -x);
    box(`${name}_Right`, rail, d - 2 * rail, bottom, top, material, x);
  }

  // Irisvioletter Sockel, Fliederfuge und offene Porzellaneinfassung.
  beveledLayer('IrisToe', WIDTH, DEPTH, 0, 0.068, 0.012, iris);
  box('RecessedToeJoint', 1.710, 1.160, 0.068, 0.096, liner);
  beveledLayer('IrisPlinth', 1.768, 1.218, 0.096, 0.424, 0.014, iris);
  box('LilacBand', 1.776, 1.226, 0.424, 0.452, lilac);
  box('PorcelainShoulder', WIDTH, DEPTH, 0.452, 0.552, porcelain);

  const rim = 0.110;
  const trayBottom = 0.565;
  ring('PorcelainRim', WIDTH, DEPTH, rim, 0.552, 0.605, porcelain);
  box('RecessedLiner', WIDTH - 2 * rim, DEPTH - 2 * rim,
      0.552, trayBottom, liner);

  box('BrassPlaque', 0.306, 0.013, 0.263, 0.341, brass, 0, 0.614);
  const plaque = new THREE.MeshStandardMaterial({
    map: makePlaque(variant), roughness: 0.56,
  });
  mesh('ArchiveNumber', new THREE.PlaneGeometry(0.280, 0.064),
       plaque, 0, 0.302, 0.621);

  // Messingrahmen und einzelne Scheiben; das Glas wirft keinen Schatten.
  const frameW = 1.716;
  const frameD = 1.166;
  const rail = 0.026;
  const frameBottom = 0.605;
  const paneBottom = 0.629;
  const paneTop = 0.924;
  const postX = (frameW - rail) / 2;
  const postZ = (frameD - rail) / 2;
  const clearW = frameW - 2 * rail;
  const clearD = frameD - 2 * rail;

  ring('BrassSill', frameW, frameD, rail, frameBottom, paneBottom, brass);
  ring('BrassCrown', frameW, frameD, rail, paneTop, HEIGHT, brass);

  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      box(`BrassPost_${sx}_${sz}`, rail, rail, paneBottom, paneTop,
          brass, sx * postX, sz * postZ);
    }
  }

  const paneY = (paneBottom + paneTop) / 2;
  const paneH = paneTop - paneBottom;
  const longPane = new THREE.PlaneGeometry(clearW, paneH);
  const shortPane = new THREE.PlaneGeometry(clearD, paneH);

  mesh('GlassFront', longPane, glass, 0, paneY, postZ);
  mesh('GlassRear', longPane, glass, 0, paneY, -postZ).rotation.y = Math.PI;
  mesh('GlassLeft', shortPane, glass, -postX, paneY, 0).rotation.y = -Math.PI / 2;
  mesh('GlassRight', shortPane, glass, postX, paneY, 0).rotation.y = Math.PI / 2;
  mesh('GlassLid', new THREE.PlaneGeometry(clearW, clearD),
       glass, 0, (paneTop + HEIGHT) / 2, 0).rotation.x = -Math.PI / 2;

  if (variant === 'a') {
    const chart = new THREE.MeshStandardMaterial({
      map: makeDrumChart(), roughness: 0.77,
    });
    const drumGeometry = new THREE.CylinderGeometry(0.105, 0.105, 0.290, 40);
    const axleGeometry = new THREE.CylinderGeometry(0.015, 0.015, 0.380, 16);
    const collarGeometry = new THREE.CylinderGeometry(0.108, 0.108, 0.010, 40);
    const y = 0.750;
    const z = -0.035;

    for (let i = 0; i < 3; i++) {
      const x = (i - 1) * 0.490;
      const name = `WeatherDrum_${i + 1}`;

      for (const side of [-1, 1]) {
        box(`${name}_Bearing_${side}`, 0.045, 0.094, trayBottom, 0.759,
            lilac, x + side * 0.175, z);
        mesh(`${name}_Collar_${side}`, collarGeometry, brass,
             x + side * 0.139, y, z).rotation.z = -Math.PI / 2;
      }

      mesh(`${name}_Axle`, axleGeometry, brass, x, y, z).rotation.z = -Math.PI / 2;
      const drum = mesh(name, drumGeometry, [chart, brass, brass], x, y, z);
      drum.rotation.z = -Math.PI / 2;
      drum.rotateY(i * 0.74);
    }
  } else {
    const plateMap = makePlateFace();
    const plateGeometry = new THREE.BoxGeometry(0.316, 0.024, 0.254);
    const whiteFace = new THREE.MeshStandardMaterial({
      map: plateMap, roughness: 0.42,
    });
    const lilacFace = new THREE.MeshStandardMaterial({
      color: 0xe3d5f0, map: plateMap, roughness: 0.44,
    });

    for (let row = 0; row < 2; row++) {
      for (let col = 0; col < 3; col++) {
        const x = (col - 1) * 0.444;
        const z = (row - 0.5) * 0.446;
        const name = `MeasuringPlate_${row * 3 + col + 1}`;
        const face = (row + col) % 2 === 0 ? whiteFace : lilacFace;

        box(`${name}_Mount`, 0.194, 0.086, trayBottom, 0.640, brass, x, z);
        const plate = mesh(name, plateGeometry,
          [lilac, lilac, face, porcelain, lilac, lilac], x, 0.645, z);
        // Vorderkante tiefer, damit die Skala von +Z aus lesbar bleibt.
        plate.rotation.x = 0.20;
      }
    }
  }

  return group;
}
