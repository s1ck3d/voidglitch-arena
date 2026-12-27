// lichtspiel-rain-gables.js
import * as THREE from 'three';

export function createLichtspielRainGables(variant = 'a') {
  const group = new THREE.Group();
  group.name = 'Lichtspiel – Regengiebel';

  // Wandrelief: 8 × 4,6 × 0,55 m. Ursprung unten mittig,
  // Rückseite bei z = -0,275, bemalte Seite zur Bühne (+Z).
  const darkWindows = variant === 'b';
  const backing = new THREE.MeshBasicMaterial({ color: 0x59504a });
  const frame = new THREE.MeshBasicMaterial({ color: 0x302a29 });

  function box(name, width, height, depth, x, y, z, material) {
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(width, height, depth), material);
    mesh.name = name;
    mesh.position.set(x, y, z);
    group.add(mesh);
  }

  box('Kulissenträger', 8, 4.6, 0.5, 0, 2.3, -0.025, backing);
  box('Rahmen unten', 8, 0.08, 0.05, 0, 0.04, 0.25, frame);
  box('Rahmen oben', 8, 0.08, 0.05, 0, 4.56, 0.25, frame);
  for (const x of [-3.96, 3.96]) {
    box('Rahmen seitlich', 0.08, 4.44, 0.05, x, 2.3, 0.25, frame);
  }

  // Die Malerei liegt in dünnen Schichten auf dem Träger.
  const layers = new Map();

  function paint(points, color, z) {
    const key = `${z}:${color}`;
    if (!layers.has(key)) layers.set(key, { color, z, shapes: [] });

    const shape = new THREE.Shape();
    shape.moveTo(...points[0]);
    for (let i = 1; i < points.length; i++) shape.lineTo(...points[i]);
    shape.closePath();
    layers.get(key).shapes.push(shape);
  }

  function rect(x, y, w, h, color, z) {
    paint([[x, y], [x + w, y], [x + w, y + h], [x, y + h]], color, z);
  }

  const glass = darkWindows ? 0x302c2c : 0xf4d38f;
  const muntin = darkWindows ? 0x5c5047 : 0x886c52;

  function window(x, y, w, h) {
    const arch = (left, bottom, width, height) => [
      [left, bottom], [left + width, bottom],
      [left + width, bottom + height * 0.72],
      [left + width * 0.82, bottom + height * 0.91],
      [left + width * 0.5, bottom + height],
      [left + width * 0.18, bottom + height * 0.91],
      [left, bottom + height * 0.72],
    ];

    paint(arch(x, y, w, h), 0x382f2c, 0.251);
    paint(arch(x + 0.035, y + 0.045, w - 0.07, h - 0.085), glass, 0.253);
    rect(x + w / 2 - 0.012, y + 0.045, 0.024, h - 0.085, muntin, 0.255);
    rect(x + 0.035, y + h * 0.48, w - 0.07, 0.022, muntin, 0.255);
    rect(x - 0.035, y - 0.04, w + 0.07, 0.04, 0xa38b70, 0.253);
  }

  const houses = [
    { left: -3.80, right: -2.06, eave: 2.93, peak: 3.83, color: 0x8d7662 },
    { left: -1.99, right: -0.25, eave: 3.15, peak: 4.38, color: 0xa0886c },
    { left: -0.18, right: 1.74, eave: 2.77, peak: 3.67, color: 0x796351 },
    { left: 1.81, right: 3.80, eave: 3.03, peak: 4.12, color: 0x937861 },
  ];

  for (const { left, right, eave, peak, color } of houses) {
    const center = (left + right) / 2;
    const width = right - left;
    paint([
      [left, 0.45], [right, 0.45], [right, eave],
      [center, peak], [left, eave],
    ], color, 0.237);
    paint([
      [left - 0.055, eave - 0.03], [center, peak + 0.045],
      [right + 0.055, eave - 0.03], [right - 0.07, eave - 0.07],
      [center, peak - 0.095], [left + 0.07, eave - 0.07],
    ], 0x403430, 0.245);

    rect(left, eave - 0.13, width, 0.055, 0xb0977a, 0.243);
    rect(left, 1.57, width, 0.045, 0xb0977a, 0.243);
    rect(left, 0.45, width, 0.17, 0x55453c, 0.243);

    for (const fraction of [0.28, 0.72]) {
      const x = left + width * fraction - 0.19;
      window(x, 0.84, 0.38, 0.55);
      window(x, 1.82, 0.38, 0.64);
    }
    window(center - 0.14, eave + 0.08, 0.28, 0.33);
  }

  rect(-3.91, 0.09, 7.82, 0.36, 0x49403d, 0.239);
  for (let i = 0; i < 17; i++) {
    const x = -3.80 + i * 0.445;
    const y = 0.15 + (i % 4) * 0.067;
    const length = 0.22 + (i % 3) * 0.10;
    paint([[x, y], [x + length, y + 0.012], [x + 0.06, y + 0.03]],
      i % 3 === 0 ? 0x8a7562 : 0x655850, 0.243);
  }

  for (const { color, z, shapes } of layers.values()) {
    const mesh = new THREE.Mesh(
      new THREE.ShapeGeometry(shapes),
      new THREE.MeshBasicMaterial({ color }),
    );
    mesh.position.z = z;
    group.add(mesh);
  }

  // 3D-Relief über der Malerei: vier Schornsteine mit Kappen ragen über die
  // Dächer und brechen die Silhouette der Giebelzeile (nur Grundfarben, damit
  // die Landmarke wie die Malerei unbeleuchtet bleibt).
  const stackMat = new THREE.MeshBasicMaterial({ color: 0x3a3231 });
  const capMat = new THREE.MeshBasicMaterial({ color: 0x6c5c52 });
  const stacks = [
    { x: 0.62, peak: 3.67, top: 4.34, w: 0.3 },
    { x: -3.08, peak: 3.83, top: 4.48, w: 0.32 },
    { x: -0.98, peak: 4.38, top: 5.02, w: 0.28 },
    { x: 2.9, peak: 4.12, top: 4.78, w: 0.32 },
  ];
  for (const s of stacks) {
    const bottom = s.peak - 0.35;
    const h = s.top - bottom;
    const stack = new THREE.Mesh(new THREE.BoxGeometry(s.w, h, 0.26), stackMat);
    stack.name = 'Schornstein';
    stack.position.set(s.x, bottom + h / 2, 0.14);
    group.add(stack);
    const cap = new THREE.Mesh(new THREE.BoxGeometry(s.w + 0.09, 0.07, 0.3), capMat);
    cap.name = 'Schornsteinkappe';
    cap.position.set(s.x, s.top + 0.035, 0.14);
    group.add(cap);
  }

  // Feste Pinselstriche: ein einziges Mesh, keine Partikel oder Animation.
  let seed = 0x4c494348;
  function random() {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 0x100000000;
  }

  const strokes = [];
  for (let i = 0; i < 155; i++) {
    const x = -3.87 + random() * 7.60;
    const y = 0.38 + random() * 4.08;
    const length = 0.10 + random() * 0.19;
    const dx = length * 0.42;
    const width = 0.006 + random() * 0.006;
    const stroke = new THREE.Shape();
    stroke.moveTo(x, y);
    stroke.lineTo(x + dx, y - length);
    stroke.lineTo(x + dx + width, y - length);
    stroke.lineTo(x + width, y);
    stroke.closePath();
    strokes.push(stroke);
  }

  const rain = new THREE.Mesh(
    new THREE.ShapeGeometry(strokes),
    new THREE.MeshBasicMaterial({
      color: 0xd2c5b5,
      transparent: true,
      opacity: 0.32,
      depthWrite: false,
    }),
  );
  rain.name = 'Gemalter Regen';
  rain.position.z = 0.265;
  group.add(rain);

  return group;
}
