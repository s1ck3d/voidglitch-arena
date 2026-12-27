import * as THREE from 'three';

const LENGTH = 4;
const DEPTH = 3;
const THICKNESS = 0.25;
const DECK_BOTTOM = -0.18;
const EDGE_WIDTH = 0.05;
const DECK_DEPTH = DEPTH - 2 * EDGE_WIDTH;

function createFloorTexture(accent) {
  const width = 1024;
  const height = 768;
  const canvas = typeof document !== 'undefined'
    ? document.createElement('canvas')
    : new OffscreenCanvas(width, height);

  canvas.width = width;
  canvas.height = height;

  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  const base = ctx.createLinearGradient(0, 0, 0, height);
  base.addColorStop(0, '#27262e');
  base.addColorStop(0.23, '#392a38');
  base.addColorStop(0.50, '#302831');
  base.addColorStop(0.77, '#392a38');
  base.addColorStop(1, '#27262e');
  ctx.fillStyle = base;
  ctx.fillRect(0, 0, width, height);

  // Dezente, reproduzierbare Körnung ohne Bilddatei.
  const pixels = ctx.getImageData(0, 0, width, height);
  let seed = 0x8a5e13d7;
  for (let i = 0; i < pixels.data.length; i += 4) {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    const grain = (seed >>> 29) - 4;
    pixels.data[i] += grain;
    pixels.data[i + 1] += grain;
    pixels.data[i + 2] += grain;
  }
  ctx.putImageData(pixels, 0, 0);

  // Ab hier entsprechen die Zeichenkoordinaten lokalen X/Z-Metern.
  ctx.setTransform(width / LENGTH, 0, 0, height / DECK_DEPTH, width / 2, height / 2);
  ctx.lineJoin = 'miter';
  ctx.lineCap = 'butt';

  function stroke(points, color, lineWidth) {
    ctx.beginPath();
    ctx.moveTo(points[0][0], points[0][1]);
    for (const [x, z] of points.slice(1)) ctx.lineTo(x, z);
    ctx.strokeStyle = color;
    ctx.lineWidth = lineWidth;
    ctx.stroke();
  }

  for (const side of [-1, 1]) {
    for (const z of [1.16, 1.35]) {
      stroke([[-2, side * z], [2, side * z]], '#50404d', 0.009);
    }

    // Acht identische Wiederholungen; das Muster setzt sich an X = ±2 fort.
    for (let i = 0; i < 8; i++) {
      const x = -1.75 + i * 0.5;
      stroke([
        [x - 0.25, side * 1.27],
        [x - 0.09, side * 1.27],
        [x, side * 1.21],
        [x + 0.09, side * 1.27],
        [x + 0.25, side * 1.27],
      ], '#60505b', 0.009);
    }
  }

  if (accent) {
    ctx.fillStyle = '#272831';
    ctx.fillRect(-2, -0.24, 4, 0.48);
    stroke([[-2, 0], [2, 0]], '#a3c9b7', 0.016);

    for (let i = 0; i < 8; i++) {
      const x = -1.75 + i * 0.5;
      for (const side of [-1, 1]) {
        stroke([
          [x - 0.13, side * 0.15],
          [x, side * 0.055],
          [x + 0.13, side * 0.15],
        ], '#a3c9b7', 0.016);
        stroke([
          [x - 0.10, side * 0.21],
          [x, side * 0.14],
          [x + 0.10, side * 0.21],
        ], '#dfaa8d', 0.016);
      }
    }
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.name = `Galerie_Belag_${accent ? 'b' : 'a'}`;
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.wrapS = THREE.RepeatWrapping;
  return texture;
}

export function createGaleriesegment(variant = 'a') {
  const accent = variant === 'b';
  const root = new THREE.Group();
  root.name = `Galeriesegment_${accent ? 'b' : 'a'}`;

  const floor = new THREE.MeshStandardMaterial({
    map: createFloorTexture(accent),
    roughness: 0.72,
  });
  const charcoal = new THREE.MeshStandardMaterial({
    color: '#2e2a32', roughness: 0.78,
  });
  const underside = new THREE.MeshStandardMaterial({
    color: '#3c2b3a', roughness: 0.76,
  });
  const beam = new THREE.MeshStandardMaterial({
    color: '#222129', roughness: 0.65,
  });
  const brass = new THREE.MeshStandardMaterial({
    color: '#b59155', metalness: 0.62, roughness: 0.38,
  });
  const bronze = new THREE.MeshStandardMaterial({
    color: '#795c3d', metalness: 0.48, roughness: 0.52,
  });
  const enamel = new THREE.MeshStandardMaterial({
    color: '#4a3447', roughness: 0.5,
  });

  const unitBox = new THREE.BoxGeometry(1, 1, 1);

  function addMesh(parent, name, geometry, material) {
    const mesh = new THREE.Mesh(geometry, material);
    mesh.name = name;
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    parent.add(mesh);
    return mesh;
  }

  function box(parent, name, x, z, width, depth, top, bottom, material) {
    const mesh = addMesh(parent, name, unitBox, material);
    mesh.position.set(x, (top + bottom) / 2, z);
    mesh.scale.set(width, top - bottom, depth);
    return mesh;
  }

  // BoxGeometry-Materialreihenfolge: +X, -X, +Y, -Y, +Z, -Z.
  box(root, 'Bodenplatte', 0, 0, LENGTH, DECK_DEPTH, 0, DECK_BOTTOM,
    [charcoal, charcoal, floor, underside, charcoal, charcoal]);

  for (const side of [-1, 1]) {
    const z = side * (DEPTH / 2 - EDGE_WIDTH / 2);
    const suffix = side < 0 ? 'Z_minus' : 'Z_plus';
    box(root, `Messingkante_${suffix}`, 0, z,
      LENGTH, EDGE_WIDTH, 0, -0.026, brass);
    box(root, `Laengsblende_${suffix}`, 0, z,
      LENGTH, EDGE_WIDTH, -0.026, -0.223, charcoal);
    box(root, `Messingfalz_${suffix}`, 0, z,
      LENGTH, EDGE_WIDTH, -0.223, -THICKNESS, bronze);
  }

  // Die Endprofile enden bündig an X = ±2, auch an ihrer schmalen Messingsohle.
  for (const x of [-2, -1, 0, 1, 2]) {
    const atEnd = Math.abs(x) === LENGTH / 2;
    const webWidth = atEnd ? 0.065 : 0.13;
    const capWidth = atEnd ? 0.039 : 0.078;
    const webX = atEnd ? x - Math.sign(x) * webWidth / 2 : x;
    const capX = atEnd ? x - Math.sign(x) * capWidth / 2 : x;

    box(root, `Quertraeger_${x}`, webX, 0,
      webWidth, DECK_DEPTH, DECK_BOTTOM, -0.232, beam);
    box(root, `Traegersohle_${x}`, capX, 0,
      capWidth, DECK_DEPTH, -0.232, -THICKNESS, bronze);
  }

  const relief = new THREE.Group();
  const steppedOutline = [
    [-0.13, -1.15], [0.13, -1.15], [0.13, -1.00], [0.25, -1.00],
    [0.25, -0.79], [0.34, -0.79], [0.34, 0.79], [0.25, 0.79],
    [0.25, 1.00], [0.13, 1.00], [0.13, 1.15], [-0.13, 1.15],
    [-0.13, 1.00], [-0.25, 1.00], [-0.25, 0.79], [-0.34, 0.79],
    [-0.34, -0.79], [-0.25, -0.79], [-0.25, -1.00], [-0.13, -1.00],
  ];

  function plaque(name, outline, sx, sz, top, bottom, material) {
    const shape = new THREE.Shape();
    shape.moveTo(outline[0][0] * sx, outline[0][1] * sz);
    for (const [x, z] of outline.slice(1)) shape.lineTo(x * sx, z * sz);
    shape.closePath();

    const geometry = new THREE.ExtrudeGeometry(shape, {
      depth: top - bottom,
      bevelEnabled: false,
      steps: 1,
    });
    const mesh = addMesh(relief, name, geometry, material);
    // Die Kontur liegt in X/Z; die Extrusion zeigt nach unten in den Saal.
    mesh.rotation.x = Math.PI / 2;
    mesh.position.y = top;
  }

  plaque('Stufenrahmen', steppedOutline, 1, 1, -0.179, -0.202, bronze);
  plaque('Aubergine_Innenfeld', steppedOutline, 0.89, 0.965, -0.201, -0.219, enamel);

  const diamond = [[0, -0.25], [0.13, 0], [0, 0.25], [-0.13, 0]];
  plaque('Messingraute', diamond, 1, 1, -0.218, -0.239, brass);
  plaque('Rautenkern', diamond, 0.62, 0.68, -0.238, -0.246, charcoal);

  function rib(name, x1, z1, x2, z2, width, material) {
    const dx = x2 - x1;
    const dz = z2 - z1;
    const mesh = box(relief, name, (x1 + x2) / 2, (z1 + z2) / 2,
      Math.hypot(dx, dz), width, -0.218, -0.235, material);
    mesh.rotation.y = -Math.atan2(dz, dx);
  }

  for (const side of [-1, 1]) {
    rib('Faecher_Mittelrippe', 0, side * 0.30, 0, side * 1.01, 0.026, brass);
    for (const wing of [-1, 1]) {
      rib('Faecher_Innenrippe', wing * 0.038, side * 0.33,
        wing * 0.16, side * 0.86, 0.022, brass);
      rib('Faecher_Aussenrippe', wing * 0.069, side * 0.32,
        wing * 0.24, side * 0.69, 0.023, bronze);
    }
  }

  for (const x of [-1.5, -0.5, 0.5, 1.5]) {
    const panel = relief.clone(true);
    panel.name = `Art_Deco_Relief_${x}`;
    panel.position.x = x;
    root.add(panel);
  }

  return root;
}
