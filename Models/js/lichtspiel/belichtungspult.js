// lichtspiel-exposure-console.js
import * as THREE from 'three';

// Maße: 1,20 × 1,15 × 0,60 m. Der Sockel steht bei y = 0.
// Die Bedienseite zeigt nach +Z. Das Level platziert das Pult neben der Bedienmarke.
export function createLichtspielExposureConsole(variant = 'a') {
  const consoleGroup = new THREE.Group();
  consoleGroup.name = 'LichtspielExposureConsole';

  const material = (color, roughness, metalness = 0) =>
    new THREE.MeshStandardMaterial({ color, roughness, metalness });

  const graphite = material(0x29282a, 0.82);
  const enamel = material(0x484140, 0.63);
  const brass = material(0x98734e, 0.48, 0.45);
  const ivory = material(0xe8d7b4, 0.74);
  const sepia = material(0x3e2c24, 0.65);
  const burgundy = material(0x662d3a, 0.7);

  function mesh(parent, geometry, surface, x, y, z) {
    const object = new THREE.Mesh(geometry, surface);
    object.position.set(x, y, z);
    object.castShadow = true;
    object.receiveShadow = true;
    parent.add(object);
    return object;
  }

  function box(parent, surface, w, h, d, x, y, z) {
    return mesh(parent, new THREE.BoxGeometry(w, h, d), surface, x, y, z);
  }

  function disc(parent, surface, radius, height, x, y, z, segments = 32) {
    return mesh(
      parent,
      new THREE.CylinderGeometry(radius, radius, height, segments),
      surface, x, y, z
    );
  }

  box(consoleGroup, graphite, 1.16, 0.09, 0.56, 0, 0.045, 0);
  box(consoleGroup, enamel, 1.08, 0.76, 0.49, 0, 0.46, 0);
  box(consoleGroup, graphite, 0.86, 0.49, 0.024, 0, 0.44, 0.246);
  box(consoleGroup, brass, 0.77, 0.025, 0.012, 0, 0.62, 0.261);

  const profile = new THREE.Shape();
  profile.moveTo(-0.30, 0.81);
  profile.lineTo(0.30, 0.81);
  profile.lineTo(0.30, 0.96);
  profile.lineTo(-0.30, 1.15);
  profile.closePath();

  const housing = new THREE.ExtrudeGeometry(profile, {
    depth: 1.20,
    bevelEnabled: false
  });
  housing.rotateY(-Math.PI / 2);
  housing.translate(0.60, 0, 0);
  mesh(consoleGroup, housing, enamel, 0, 0, 0);

  const panel = new THREE.Group();
  panel.position.y = 1.055;
  panel.rotation.x = Math.atan2(0.19, 0.60);
  consoleGroup.add(panel);

  for (const [index, x] of [-0.29, 0.29].entries()) {
    const z = -0.09;

    if (variant === 'b') {
      box(panel, brass, 0.25, 0.020, 0.20, x, 0.009, z);
      box(panel, sepia, 0.218, 0.010, 0.165, x, 0.020, z);
      for (let i = 0; i < 5; i++) {
        const height = 0.031 + i * 0.016;
        box(
          panel, i <= 1 + index ? ivory : brass, 0.020, 0.004, height,
          x + (i - 2) * 0.035, 0.027, z + 0.052 - height / 2
        );
      }
    } else {
      disc(panel, brass, 0.116, 0.020, x, 0.009, z);
      disc(panel, ivory, 0.101, 0.010, x, 0.020, z);
      for (let i = 0; i < 5; i++) {
        const angle = (i - 2) * Math.PI / 6;
        const tick = box(
          panel, sepia, 0.007, 0.004, 0.015,
          x + Math.sin(angle) * 0.077, 0.027, z - Math.cos(angle) * 0.077
        );
        tick.rotation.y = -angle;
      }
      const angle = index === 0 ? -0.34 : 0.48;
      const needle = box(
        panel, burgundy, 0.008, 0.004, 0.062,
        x + Math.sin(angle) * 0.031, 0.029, z - Math.cos(angle) * 0.031
      );
      needle.rotation.y = -angle;
      disc(panel, sepia, 0.012, 0.008, x, 0.030, z, 16);
    }

    disc(panel, brass, 0.043, 0.014, x, 0.006, 0.147, 24);
    disc(panel, burgundy, 0.032, 0.011, x, 0.016, 0.147, 24);
  }

  for (const x of [-0.52, 0.52]) {
    for (const z of [-0.23, 0.23]) {
      disc(panel, brass, 0.014, 0.007, x, 0.003, z, 12);
      box(panel, sepia, 0.014, 0.002, 0.003, x, 0.007, z);
    }
  }

  const badgeZ = 0.147;
  box(panel, brass, 0.23, 0.012, 0.098, 0, 0.005, badgeZ);
  box(panel, graphite, 0.214, 0.006, 0.082, 0, 0.012, badgeZ);

  const glyphs = {
    P: '110101110100100',
    0: '111101101101111',
    1: '010110010010111',
    2: '111001111100111',
    3: '111001111001111',
    4: '101101111001001',
    5: '111100111001111',
    6: '111100111101111',
    7: '111001010010010',
    8: '111101111101111',
    9: '111101111001111'
  };
  const pixels = new THREE.InstancedMesh(
    new THREE.BoxGeometry(0.011, 0.002, 0.011), ivory, 45
  );
  panel.add(pixels);
  const pixelTransform = new THREE.Matrix4();

  // Für die vier Standorte kann das Level die Kennungen P01 bis P04 vergeben.
  consoleGroup.userData.setConsoleId = (id) => {
    if (!Number.isInteger(id) || id < 1 || id > 99) {
      throw new RangeError('Die Pultnummer muss zwischen 1 und 99 liegen.');
    }

    const label = `P${String(id).padStart(2, '0')}`;
    let count = 0;
    for (let char = 0; char < label.length; char++) {
      const glyph = glyphs[label[char]];
      for (let cell = 0; cell < 15; cell++) {
        if (glyph[cell] !== '1') continue;
        pixelTransform.makeTranslation(
          (char - 1) * 0.052 + (cell % 3 - 1) * 0.013,
          0.017,
          badgeZ + (Math.floor(cell / 3) - 2) * 0.013
        );
        pixels.setMatrixAt(count++, pixelTransform);
      }
    }
    pixels.count = count;
    pixels.instanceMatrix.needsUpdate = true;
    pixels.computeBoundingSphere();
    consoleGroup.userData.consoleId = label;
  };

  consoleGroup.userData.setConsoleId(1);
  return consoleGroup;
}

