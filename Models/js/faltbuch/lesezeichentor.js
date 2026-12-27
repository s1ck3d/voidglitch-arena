import * as THREE from 'three';

export function createFaltbuchBookmarkGate(variant = 'a') {
  const gate = new THREE.Group();
  gate.name = `Faltbuch_Lesezeichentor_${variant === 'b' ? 'b' : 'a'}`;

  // Maße in Metern; Ursprung unten mittig, Stirnseite +Z.
  // Pfosteninnenkanten bei x = ±1,70; Unterkante der Überleiste bei y = 2,90.
  const material = (color) => new THREE.MeshStandardMaterial({
    color,
    roughness: 0.86,
  });

  const plum = material(0x49324e);
  const paper = material(0xf4e5bf);
  const paperEdge = material(0xc4a879);
  const teal = material(0x316c61);
  const tealLight = material(0x5a9880);
  const tealDark = material(0x234b46);
  const coral = material(0xaf5147);
  const gold = material(0xe6b052);

  function box(name, width, height, depth, x, y, z, surface) {
    const mesh = new THREE.Mesh(
      new THREE.BoxGeometry(width, height, depth),
      surface,
    );
    mesh.name = name;
    mesh.position.set(x, y, z);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    gate.add(mesh);
    return mesh;
  }

  function cutout(parent, points, z, surface) {
    const shape = new THREE.Shape();
    shape.moveTo(...points[0]);
    for (let i = 1; i < points.length; i += 1) {
      shape.lineTo(...points[i]);
    }
    shape.closePath();

    const mesh = new THREE.Mesh(new THREE.ShapeGeometry(shape), surface);
    mesh.position.z = z;
    parent.add(mesh);
    return mesh;
  }

  // Die Sockel sind 0,65 m tief und ragen nicht in den Durchgang.
  for (const x of [-1.95, 1.95]) {
    const side = x < 0 ? 'Links' : 'Rechts';
    box(`Pfosten_${side}`, 0.50, 2.90, 0.54, x, 1.45, 0, paper);
    box(`Sockel_${side}`, 0.50, 0.16, 0.65, x, 0.08, 0, plum);
    box(`Manschette_${side}`, 0.50, 0.06, 0.60, x, 0.19, 0, paperEdge);

    // Zwei Farbflächen bilden die sichtbare Papierfalte am Pfosten.
    const face = new THREE.Group();
    face.position.set(x, 0, 0.271);
    gate.add(face);
    cutout(face, [
      [-0.205, 0.29], [0.07, 0.29], [0.07, 2.77], [-0.15, 2.86],
      [-0.205, 2.68],
    ], 0, teal);
    cutout(face, [
      [0.07, 0.29], [0.205, 0.45], [0.205, 2.57], [0.07, 2.77],
    ], 0, tealLight);
  }

  // Überleiste: 4,40 m breit, Oberkante bei 3,40 m.
  box('Ueberleiste', 4.40, 0.50, 0.56, 0, 3.15, 0, plum);
  box('Papierkante_unten', 4.40, 0.045, 0.60, 0, 2.9225, 0, paperEdge);
  box('Papierkante_oben', 4.40, 0.055, 0.60, 0, 3.3725, 0, paper);

  const front = new THREE.Group();
  front.name = 'Stirnseite';
  front.position.set(0, 3.1475, 0.281);
  gate.add(front);

  // Gefaltete Bänder flankieren die Blattzeichen.
  for (const side of [-1, 1]) {
    const mirrored = (points) => points.map(([x, y]) => [side * x, y]);
    cutout(front, mirrored([
      [0.51, -0.047], [0.68, 0.035], [1.93, 0.035], [2.12, -0.047],
    ]), 0, teal);
    cutout(front, mirrored([
      [0.68, 0.035], [1.93, 0.035], [2.12, 0.097], [0.80, 0.097],
    ]), 0, tealLight);
  }

  function addBookmark(x, ribbonMaterial) {
    const sign = new THREE.Group();
    sign.name = 'Blattzeichen';
    sign.position.x = x;
    front.add(sign);

    // Lesezeichen mit geknickter Ecke und eingeschnittenem Ende.
    cutout(sign, [
      [-0.137, 0.167], [0.092, 0.167], [0.137, 0.122],
      [0.137, -0.168], [0, -0.107], [-0.137, -0.168],
    ], 0.008, ribbonMaterial);
    cutout(sign, [
      [0.092, 0.167], [0.092, 0.122], [0.137, 0.122],
    ], 0.009, paperEdge);

    const tip = [0.078, 0.100];
    const base = [-0.068, -0.052];

    cutout(sign, [
      base, [-0.076, 0.011], [-0.041, 0.069], tip,
    ], 0.012, paper);
    cutout(sign, [
      base, [0.017, -0.043], [0.066, 0.006], tip,
    ], 0.012, tealDark);
    cutout(sign, [
      [-0.090, -0.081], [-0.097, -0.074],
      [0.050, 0.071], [0.057, 0.064],
    ], 0.013, tealLight);
  }

  if (variant === 'b') {
    addBookmark(-0.18, gold);
    addBookmark(0.18, coral);
  } else {
    addBookmark(0, gold);
  }

  return gate;
}
