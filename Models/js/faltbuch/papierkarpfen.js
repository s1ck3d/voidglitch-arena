// faltbuch-paper-koi.js
import * as THREE from 'three';

export function createFaltbuchPaperKoi(variant = 'a') {
  const palette = variant === 'b'
    ? {
        paper: [246, 241, 220], wash: [167, 185, 150], ink: [94, 127, 99],
        folds: [0xc5d1ac, 0x9db88f, 0xe5e5c8, 0x6f9273],
        crease: 0x54745c, eye: 0x293b32,
      }
    : {
        paper: [250, 239, 218], wash: [236, 155, 137], ink: [183, 76, 63],
        folds: [0xf2ad92, 0xdb7e6d, 0xf8d8b8, 0xbb5e50],
        crease: 0x9f4e43, eye: 0x482c29,
      };

  // Ruhemaße in Metern (X/Y/Z): 5,2 × 2,1 × 2,4. Der Kopf zeigt nach +X.
  // Den äußeren Anker setzt das Level mittig über die Nordterrasse.
  const root = new THREE.Group();
  root.name = 'Faltbuch · Papierkarpfen';
  root.userData.collidable = false;

  const koi = new THREE.Group();
  koi.name = 'Papierkarpfen · Schwebepivot';
  root.add(koi);

  const lerp = (a, b, t) => a + (b - a) * t;
  const fract = (x) => x - Math.floor(x);
  const smooth = (a, b, x) => {
    const t = THREE.MathUtils.clamp((x - a) / (b - a), 0, 1);
    return t * t * (3 - 2 * t);
  };

  // Gedruckte, versetzte Schuppenbögen. Der Druck läuft an Kopf und Bauch aus.
  // Die Textur wird ohne Canvas, Bilddateien oder Netzabrufe erzeugt.
  function makePrint() {
    const width = 512;
    const height = 256;
    const pixels = new Uint8Array(width * height * 4);
    for (let j = 0; j < height; j++) {
      const v = (j + 0.5) / height;
      const row = v * 6;
      const q = 2 * fract(row) - 1;
      const bow = 0.5 * (1 - Math.sqrt(1 - q * q));
      const stagger = 0.5 * (Math.floor(row) % 2);
      const bellyFade = smooth(0.13, 0.32, v) * (1 - smooth(0.81, 0.94, v));

      for (let i = 0; i < width; i++) {
        const u = (i + 0.5) / width;
        const fade = bellyFade * smooth(0.15, 0.31, u) * (1 - smooth(0.73, 0.82, u));
        const cell = fract(u * 14 - stagger - bow + 0.5) - 0.5;
        const stroke = 1 - smooth(0.025, 0.065, Math.abs(cell));
        const grain = ((((Math.imul(i + 1, 73856093) ^ Math.imul(j + 1, 19349663)) >>> 8) & 255) / 255 - 0.5) * 9;
        const pixel = (j * width + i) * 4;
        for (let c = 0; c < 3; c++) {
          const base = lerp(palette.paper[c], palette.wash[c], fade * (0.47 + 0.20 * cell));
          pixels[pixel + c] = Math.round(THREE.MathUtils.clamp(
            lerp(base, palette.ink[c], fade * stroke * 0.86) + grain, 0, 255,
          ));
        }
        pixels[pixel + 3] = 255;
      }
    }
    const texture = new THREE.DataTexture(pixels, width, height, THREE.RGBAFormat);
    texture.colorSpace = THREE.SRGBColorSpace;
    texture.generateMipmaps = true;
    texture.minFilter = THREE.LinearMipmapLinearFilter;
    texture.magFilter = THREE.LinearFilter;
    texture.needsUpdate = true;
    return texture;
  }

  const paper = { roughness: 0.95, metalness: 0 };
  const bodyMaterial = new THREE.MeshStandardMaterial({ ...paper, map: makePrint() });
  const foldMaterials = palette.folds.map((color) =>
    new THREE.MeshStandardMaterial({ ...paper, color, side: THREE.DoubleSide }),
  );
  const creaseMaterial = new THREE.LineBasicMaterial({
    color: palette.crease, transparent: true, opacity: 0.52,
  });
  const markMaterial = new THREE.LineBasicMaterial({ color: palette.crease });

  function surface(name, positions, material, uvs) {
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    if (uvs) geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
    geometry.computeVertexNormals();
    const mesh = new THREE.Mesh(geometry, material);
    mesh.name = name;
    koi.add(mesh);
    return mesh;
  }

  function line(points, material = creaseMaterial) {
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.Float32BufferAttribute(points.flat(), 3));
    koi.add(new THREE.Line(geometry, material));
  }

  // Achtkantige Querschnitte: X, Mittelhöhe, Rücken-, Bauch- und Seitenradius.
  const profile = [
    [1, 0], [0.60, 0.73], [0, 1], [-0.60, 0.77],
    [-1, 0], [-0.60, -0.77], [0, -1], [0.60, -0.73],
  ];
  const sections = [
    [-1.96, 0.03, 0.15, 0.13, 0.13],
    [-1.40, 0.06, 0.38, 0.33, 0.30],
    [-0.70, 0.05, 0.66, 0.57, 0.56],
    [0.18, 0.05, 0.83, 0.72, 0.74],
    [1.02, 0.05, 0.74, 0.65, 0.69],
    [1.72, 0.08, 0.53, 0.50, 0.53],
    [2.24, 0.07, 0.28, 0.27, 0.30],
    [2.60, 0.045, 0, 0, 0],
  ];
  const rings = sections.map(([x, y, top, bottom, halfWidth]) =>
    profile.map(([ky, kz]) => [x, y + ky * (ky >= 0 ? top : bottom), kz * halfWidth]),
  );

  const bodyPositions = [];
  const bodyUVs = [];
  const flank = [];
  function bodyTriangle(a, b, c, positiveFlank) {
    for (const p of [a, b, c]) {
      bodyPositions.push(...p);
      bodyUVs.push((p[0] + 2.6) / 5.2, (p[1] + 1.05) / 2.1);
    }
    if (positiveFlank) flank.push([a, b, c]);
  }
  for (let i = 0; i < rings.length - 1; i++) {
    for (let j = 0; j < 8; j++) {
      const k = (j + 1) % 8;
      bodyTriangle(rings[i][j], rings[i][k], rings[i + 1][j], j < 4);
      if (i < rings.length - 2) {
        bodyTriangle(rings[i][k], rings[i + 1][k], rings[i + 1][j], j < 4);
      }
    }
  }
  for (let j = 0; j < 8; j++) {
    bodyTriangle([sections[0][0], sections[0][1], 0], rings[0][(j + 1) % 8], rings[0][j], false);
  }
  surface('Körper · bedruckte Papierfacetten', bodyPositions, bodyMaterial, bodyUVs);

  function foldedFin(name, outline, ridge, shades, creases = []) {
    const faces = foldMaterials.map(() => []);
    outline.forEach((p, i) => {
      faces[shades[i]].push(...p, ...outline[(i + 1) % outline.length], ...ridge);
    });
    faces.forEach((positions, i) => {
      if (positions.length) surface(`${name} · Falz ${i + 1}`, positions, foldMaterials[i]);
    });
    for (const i of creases) line([outline[i], ridge]);
  }

  foldedFin('Schwanzflosse oben', [
    [-1.85, 0.04, 0], [-1.97, 0.37, 0.03], [-2.60, 1.05, 0.04],
    [-2.53, 0.43, -0.035], [-2.27, 0.025, 0],
  ], [-2.22, 0.36, 0.14], [1, 0, 2, 1, 3], [2]);
  foldedFin('Schwanzflosse unten', [
    [-1.85, 0.04, 0], [-2.27, 0.025, 0], [-2.51, -0.45, 0.025],
    [-2.60, -1.05, -0.035], [-1.96, -0.30, -0.025],
  ], [-2.22, -0.34, -0.14], [3, 1, 2, 0, 1], [3]);
  foldedFin('Rückenflosse', [
    [0.80, 0.73, 0], [0.48, 1.02, 0.035], [0.06, 1.03, 0.025],
    [-0.74, 0.72, -0.015], [-0.94, 0.60, 0],
  ], [0.01, 0.88, 0.13], [0, 2, 0, 1, 3], [1, 3]);
  foldedFin('Afterflosse', [
    [-0.19, -0.62, 0], [-0.53, -0.87, 0.04],
    [-1.20, -0.54, -0.015], [-1.13, -0.37, 0],
  ], [-0.68, -0.57, -0.10], [0, 2, 1, 3], [1]);

  for (const side of [-1, 1]) {
    const mirror = ([x, y, z]) => [x, y, side * z];
    foldedFin('Brustflosse', [
      [1.13, -0.15, 0.61], [0.52, -0.40, 0.64],
      [-0.39, -0.83, 1.20], [0.29, -0.49, 1.06],
    ].map(mirror), mirror([0.36, -0.45, 0.86]), [3, 1, 2, 0], [2]);
  }

  // Augen und Kiemendruck folgen den Flanken statt auf einer Ebene zu schweben.
  function skinZ(x, y) {
    let z = 0;
    for (const [a, b, c] of flank) {
      const dx1 = b[0] - a[0], dy1 = b[1] - a[1];
      const dx2 = c[0] - a[0], dy2 = c[1] - a[1];
      const det = dx1 * dy2 - dx2 * dy1;
      if (Math.abs(det) < 1e-8) continue;
      const u = ((x - a[0]) * dy2 - (y - a[1]) * dx2) / det;
      const v = (dx1 * (y - a[1]) - dy1 * (x - a[0])) / det;
      if (u >= -1e-6 && v >= -1e-6 && u + v <= 1 + 1e-6) {
        z = Math.max(z, a[2] + u * (b[2] - a[2]) + v * (c[2] - a[2]));
      }
    }
    return z;
  }

  const eyeRim = new THREE.MeshStandardMaterial({ ...paper, color: 0xffedcc, side: THREE.DoubleSide });
  const pupil = new THREE.MeshStandardMaterial({ ...paper, color: palette.eye, side: THREE.DoubleSide });

  for (const side of [-1, 1]) {
    const onSkin = (x, y, offset) => [x, y, side * (skinZ(x, y) + offset)];

    function dot(name, cx, cy, rx, ry, offset, material) {
      const positions = [];
      const segments = 24;
      const rings = 4;
      const point = (r, j) => {
        const a = 2 * Math.PI * j / segments;
        return onSkin(cx + rx * r * Math.cos(a), cy + ry * r * Math.sin(a), offset);
      };
      for (let r = 0; r < rings; r++) {
        for (let j = 0; j < segments; j++) {
          const a = point(r / rings, j);
          const b = point((r + 1) / rings, j);
          const c = point((r + 1) / rings, j + 1);
          positions.push(...a, ...b, ...c);
          if (r > 0) positions.push(...a, ...c, ...point(r / rings, j + 1));
        }
      }
      surface(name, positions, material);
    }

    function stroke(a, b, c) {
      const points = [];
      for (let i = 0; i <= 28; i++) {
        const t = i / 28;
        const x = lerp(lerp(a[0], b[0], t), lerp(b[0], c[0], t), t);
        const y = lerp(lerp(a[1], b[1], t), lerp(b[1], c[1], t), t);
        points.push(onSkin(x, y, 0.012));
      }
      line(points, markMaterial);
    }

    stroke([1.36, 0.47], [0.91, 0.00], [1.41, -0.42]);
    stroke([2.12, -0.088], [2.37, -0.103], [2.54, 0.032]);
    dot('Augenring', 1.81, 0.245, 0.148, 0.127, 0.014, eyeRim);
    dot('Pupille', 1.84, 0.247, 0.091, 0.087, 0.023, pupil);
    dot('Lichtpunkt', 1.866, 0.279, 0.027, 0.024, 0.032, eyeRim);
  }

  // t in Sekunden. Nur der innere Pivot bewegt sich; der Level-Anker bleibt fest.
  root.userData.update = (t) => {
    if (!Number.isFinite(t)) return;
    koi.position.y = 0.09 * Math.sin(t * 0.83);
    koi.rotation.z = 0.028 * Math.sin(t * 0.71);
    koi.rotation.x = 0.037 * Math.sin(t * 0.59);
  };

  return root;
}
