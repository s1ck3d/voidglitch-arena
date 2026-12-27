import * as THREE from 'three';

export function createFestplatzbogen(variant = 'a') {
  // Lokaler Ursprung: Bodenmitte. X = Breite, Y = Höhe, Z = Tiefe.
  // Variante A: Sterne am Nordbogen. Variante B: Streifen am Südbogen.
  const stripes = variant === 'b';
  const group = new THREE.Group();
  group.name = stripes ? 'Festplatzbogen-Sued' : 'Festplatzbogen-Nord';

  const width = 9;
  const depth = 2;
  const height = 12;
  const clearWidth = 6.3;
  const springY = 7.05;
  const pillarWidth = (width - clearWidth) / 2;
  const pillarX = clearWidth / 2 + pillarWidth / 2;
  const bodyDepth = 1.64;

  const palette = stripes
    ? { body: 0x942c28, panel: 0x631c23, accent: 0xe35d36, light: 0xffe3af }
    : { body: 0x17656a, panel: 0x103e49, accent: 0x47a99d, light: 0xffdb78 };

  const finish = (color) => new THREE.MeshStandardMaterial({
    color,
    roughness: 0.68,
  });
  const paint = (color) => new THREE.MeshStandardMaterial({
    color,
    roughness: 0.57,
    side: THREE.DoubleSide,
  });

  const body = finish(palette.body);
  const base = finish(palette.panel);
  const molding = finish(palette.accent);
  const lightPaint = paint(palette.light);
  const accentPaint = paint(palette.accent);

  function box(name, w, h, d, x, y, z, material) {
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), material);
    mesh.name = name;
    mesh.position.set(x, y, z);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    group.add(mesh);
  }

  function facePair(name, shape, x, y, z, material) {
    const geometry = new THREE.ShapeGeometry(shape, 48);
    for (const side of [-1, 1]) {
      const mesh = new THREE.Mesh(geometry, material);
      mesh.name = `${name}-${side === 1 ? 'Vorn' : 'Hinten'}`;
      mesh.position.set(x, y, side * z);
      mesh.receiveShadow = true;
      group.add(mesh);
    }
  }

  function pointOnArch(angle, bandPosition) {
    const rx = clearWidth / 2 + pillarWidth * bandPosition;
    const ry = 3.65 + (height - springY - 3.65) * bandPosition;
    return [rx * Math.cos(angle), ry * Math.sin(angle)];
  }

  function archBand(start, end, inner, outer) {
    const shape = new THREE.Shape();
    const steps = Math.max(4, Math.ceil(96 * (end - start) / Math.PI));

    shape.moveTo(...pointOnArch(start, outer));
    for (let i = 1; i <= steps; i++) {
      shape.lineTo(...pointOnArch(start + (end - start) * i / steps, outer));
    }
    for (let i = steps; i >= 0; i--) {
      shape.lineTo(...pointOnArch(start + (end - start) * i / steps, inner));
    }
    shape.closePath();
    return shape;
  }

  function star(radius) {
    const shape = new THREE.Shape();
    for (let i = 0; i < 10; i++) {
      const angle = Math.PI / 2 + i * Math.PI / 5;
      const r = i % 2 === 0 ? radius : radius * 0.43;
      const x = Math.cos(angle) * r;
      const y = Math.sin(angle) * r;
      if (i === 0) shape.moveTo(x, y);
      else shape.lineTo(x, y);
    }
    shape.closePath();
    return shape;
  }

  function pillarStripe() {
    const shape = new THREE.Shape();
    shape.moveTo(-0.46, -0.27);
    shape.lineTo(0.46, 0.01);
    shape.lineTo(0.46, 0.28);
    shape.lineTo(-0.46, 0);
    shape.closePath();
    return shape;
  }

  for (const side of [-1, 1]) {
    const x = side * pillarX;
    const name = side < 0 ? 'Linker-Pfeiler' : 'Rechter-Pfeiler';
    box(`${name}-Sockel`, pillarWidth, 0.28, depth, x, 0.14, 0, base);
    box(`${name}-Sockelgesims`, pillarWidth, 0.22, 1.86, x, 0.39, 0, molding);
    box(`${name}-Schaft`, pillarWidth, 6.28, bodyDepth, x, 3.64, 0, body);
    box(`${name}-Kapitell`, pillarWidth, springY - 6.78, 1.86,
      x, (springY + 6.78) / 2, 0, molding);

    for (const front of [-1, 1]) {
      box(`${name}-Zierfeld`, 1.08, 5.6, 0.06,
        x, 3.64, front * 0.835, base);
    }

    if (stripes) {
      for (let i = 0; i < 11; i++) {
        facePair(`${name}-Streifen-${i + 1}`, pillarStripe(),
          x, 1.24 + i * 0.48, 0.868, i % 2 === 0 ? lightPaint : accentPaint);
      }
    } else {
      for (const [i, y] of [1.63, 3.64, 5.65].entries()) {
        facePair(`${name}-Stern-${i + 1}`, star(i === 1 ? 0.44 : 0.34),
          x, y, 0.868, lightPaint);
      }
    }
  }

  const archGeometry = new THREE.ExtrudeGeometry(archBand(0, Math.PI, 0, 1), {
    depth: bodyDepth,
    bevelEnabled: false,
  });
  const arch = new THREE.Mesh(archGeometry, body);
  arch.name = 'Bogenkoerper';
  arch.position.set(0, springY, -bodyDepth / 2);
  arch.castShadow = true;
  arch.receiveShadow = true;
  group.add(arch);

  const faceZ = bodyDepth / 2 + 0.003;
  facePair('Innenkontur', archBand(0, Math.PI, 0.055, 0.115),
    0, springY, faceZ, accentPaint);
  facePair('Aussenkontur', archBand(0, Math.PI, 0.885, 0.95),
    0, springY, faceZ, lightPaint);

  if (stripes) {
    const count = 17;
    const step = Math.PI / count;
    for (let i = 0; i < count; i++) {
      const start = (i + 0.17) * step;
      const end = (i + 0.83) * step;
      facePair(`Bogenstreifen-${i + 1}`, archBand(start, end, 0.19, 0.81),
        0, springY, faceZ, i % 2 === 0 ? lightPaint : accentPaint);
    }
  } else {
    const count = 9;
    for (let i = 0; i < count; i++) {
      const angle = Math.PI * (i + 0.65) / (count + 0.3);
      const [x, y] = pointOnArch(angle, 0.5);
      facePair(`Bogenstern-${i + 1}`, star(i === 4 ? 0.44 : 0.34),
        x, springY + y, faceZ, lightPaint);
    }
  }

  return group;
}
