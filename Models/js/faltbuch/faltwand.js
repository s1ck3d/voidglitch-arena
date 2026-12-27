import * as THREE from 'three';

export function createFaltbuchFoldScreen(variant = 'a') {
  const width = 2.8;
  const height = 2.5;
  const depth = 0.9;
  const thickness = 0.045;
  const panelCount = 4;
  const diagonal = variant === 'b';

  // Der Druck sitzt auf der +Z-Seite und läuft über die Falze hinweg.
  const size = 256;
  const pixels = new Uint8Array(size * size * 4);
  const paper = [235, 223, 199];
  const ink = [155, 48, 39];
  const slope = diagonal ? 0.8 : 0;
  const bandHalfWidth = 0.145 * Math.hypot(1, slope);
  const pixelWidth = width / size;

  for (let row = 0; row < size; row++) {
    const y = ((row + 0.5) / size) * height;
    const center = diagonal ? slope * (y - height / 2) : -0.72;

    for (let col = 0; col < size; col++) {
      const x = ((col + 0.5) / size - 0.5) * width;
      const coverage = THREE.MathUtils.clamp(
        0.5 + (bandHalfWidth - Math.abs(x - center)) / pixelWidth,
        0,
        1
      );
      const offset = (row * size + col) * 4;

      for (let channel = 0; channel < 3; channel++) {
        pixels[offset + channel] = Math.round(
          THREE.MathUtils.lerp(paper[channel], ink[channel], coverage)
        );
      }
      pixels[offset + 3] = 255;
    }
  }

  const print = new THREE.DataTexture(pixels, size, size, THREE.RGBAFormat);
  print.colorSpace = THREE.SRGBColorSpace;
  print.magFilter = THREE.LinearFilter;
  print.minFilter = THREE.LinearMipmapLinearFilter;
  print.generateMipmaps = true;
  print.needsUpdate = true;

  // Vier gefaltete Paneele; der Ursprung liegt unten in der Mitte.
  const folds = Array.from({ length: panelCount + 1 }, (_, i) => {
    const x = (i / panelCount - 0.5) * width;
    const z = (i % 2 === 0 ? 1 : -1) * (depth - thickness) / 2;
    const front = z + thickness / 2;
    const back = z - thickness / 2;

    return {
      fb: [x, 0, front],
      ft: [x, height, front],
      bb: [x, 0, back],
      bt: [x, height, back],
    };
  });

  const geometry = new THREE.BufferGeometry();
  const positions = [];
  const uvs = [];

  function quad(a, b, c, d, u0 = 0, u1 = 1) {
    positions.push(...a, ...b, ...c, ...a, ...c, ...d);
    uvs.push(u0, 0, u1, 0, u1, 1, u0, 0, u1, 1, u0, 1);
  }

  for (let i = 0; i < panelCount; i++) {
    const a = folds[i];
    const b = folds[i + 1];
    quad(a.fb, b.fb, b.ft, a.ft, i / panelCount, (i + 1) / panelCount);
  }
  geometry.addGroup(0, positions.length / 3, 0);

  const backStart = positions.length / 3;
  for (let i = 0; i < panelCount; i++) {
    const a = folds[i];
    const b = folds[i + 1];
    quad(b.bb, a.bb, a.bt, b.bt);
  }
  geometry.addGroup(backStart, positions.length / 3 - backStart, 1);

  const edgeStart = positions.length / 3;
  for (let i = 0; i < panelCount; i++) {
    const a = folds[i];
    const b = folds[i + 1];
    quad(a.ft, b.ft, b.bt, a.bt);
    quad(a.bb, b.bb, b.fb, a.fb);
  }
  const left = folds[0];
  const right = folds[panelCount];
  quad(left.fb, left.ft, left.bt, left.bb);
  quad(right.bb, right.bt, right.ft, right.fb);
  geometry.addGroup(edgeStart, positions.length / 3 - edgeStart, 2);

  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geometry.computeVertexNormals();

  const screen = new THREE.Mesh(geometry, [
    new THREE.MeshStandardMaterial({ map: print, roughness: 0.88 }),
    new THREE.MeshStandardMaterial({ color: 0xd4c3a6, roughness: 0.9 }),
    new THREE.MeshStandardMaterial({ color: 0xa68e6d, roughness: 0.92 }),
  ]);

  screen.name = `Faltbuch_Faltwand_${diagonal ? 'b' : 'a'}`;
  screen.castShadow = true;
  screen.receiveShadow = true;
  return screen;
}
