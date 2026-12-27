import * as THREE from 'three';

export function createSchneekehreStartchalet(variant = 'a') {
  const isEast = variant === 'b';
  const chalet = new THREE.Group();
  chalet.name = `schneekehre-startchalet-${isEast ? 'ost' : 'west'}`;
  chalet.userData.team = isEast ? 'ost' : 'west';
  chalet.userData.placementX = isEast ? 42 : -42;
  chalet.userData.colliders = [];

  // Lokaler Ursprung auf Straßenhöhe; die Levelmontage setzt X auf ±42 m.
  // Die Grundplatte stellt den Boden, Baustein 07 die Spawnmarker.
  const material = (color, roughness = 0.9) =>
    new THREE.MeshStandardMaterial({ color, roughness });

  const wood = material(0x79523a);
  const darkWood = material(0x463025);
  const trim = material(0xab7953);
  const stone = material(0x6c747a);
  const snow = material(0xf1f7ff);
  const teamPaint = material(isEast ? 0xe85b38 : 0x2457c5, 0.75);
  const whitePaint = material(0xffffff, 0.8);
  whitePaint.side = THREE.DoubleSide;

  function mesh(name, geometry, surface, parent = chalet) {
    const object = new THREE.Mesh(geometry, surface);
    object.name = name;
    object.castShadow = true;
    object.receiveShadow = true;
    parent.add(object);
    return object;
  }

  function box(name, surface, size, center, solid = false, parent = chalet) {
    const object = mesh(name, new THREE.BoxGeometry(...size), surface, parent);
    object.position.set(...center);
    if (solid) {
      chalet.userData.colliders.push({ name, center: [...center], size: [...size] });
    }
    return object;
  }

  function polygon(points) {
    const shape = new THREE.Shape();
    points.forEach(([x, y], index) => {
      if (index === 0) shape.moveTo(x, y);
      else shape.lineTo(x, y);
    });
    shape.closePath();
    return shape;
  }

  function extrude(name, points, surface, zMin, zMax) {
    const geometry = new THREE.ExtrudeGeometry(polygon(points), {
      depth: zMax - zMin,
      bevelEnabled: false,
    });
    geometry.translate(0, 0, zMin);
    return mesh(name, geometry, surface);
  }

  function shield(name, x, y, z, angle) {
    const sign = new THREE.Group();
    sign.name = name;
    sign.position.set(x, y, z);
    sign.rotation.y = angle;
    chalet.add(sign);

    box('Holzrahmen', darkWood, [0.98, 0.66, 0.1], [0, 0, 0], false, sign);
    box('Teamfarbe', teamPaint, [0.86, 0.54, 0.03], [0, 0, 0.055], false, sign);

    function symbol(name, points, offsetX = 0) {
      const mark = mesh(name, new THREE.ShapeGeometry(polygon(points)), whitePaint, sign);
      mark.position.set(offsetX, 0, 0.072);
      mark.castShadow = false;
    }

    if (isEast) {
      symbol('Weiße Raute', [[0, 0.19], [-0.23, 0], [0, -0.19], [0.23, 0]]);
    } else {
      const chevron = [
        [-0.13, 0.18], [-0.02, 0.18], [0.15, 0],
        [-0.02, -0.18], [-0.13, -0.18], [0.04, 0],
      ];
      symbol('Weißer Winkel links', chevron, -0.135);
      symbol('Weißer Winkel rechts', chevron, 0.135);
    }
  }

  const wallHeight = 3.48;
  const wallHalfWidth = 5.68;
  const doorHalfWidth = 1.55;
  const doorHeight = 2.6;
  const endWallZ = 6.58;
  const endWallDepth = 0.26;
  const frontX = isEast ? -1 : 1;

  // Beide X-Wände sind durchgehend und blickdicht. Die Bahn liegt bei
  // Variante A in +X-Richtung und bei Variante B in −X-Richtung.
  for (const side of [-1, 1]) {
    const name = side === frontX ? 'Bahnfront' : 'Rückwand';
    box(name, wood, [0.32, wallHeight, 13.42], [side * 5.52, wallHeight / 2, 0], true);
    box(`${name}: Steinsockel`, stone, [0.08, 0.42, 13.42], [side * 5.69, 0.21, 0]);

    for (const y of [0.74, 1.14, 1.54, 1.94, 2.34, 2.74, 3.14]) {
      box(`${name}: Brettfuge`, darkWood, [0.024, 0.025, 13.42], [side * 5.688, y, 0]);
    }
    for (const z of [-6.49, 0, 6.49]) {
      box(`${name}: Ständer`, trim, [0.12, wallHeight - 0.42, 0.19], [
        side * 5.72, (wallHeight + 0.42) / 2, z,
      ]);
    }
  }

  // Die segmentierten Stirnwände lassen je einen bodengleichen
  // Durchgang von 3,10 × 2,60 m nach Norden und Süden frei.
  for (const side of [-1, 1]) {
    const name = side < 0 ? 'Nordausgang' : 'Südausgang';
    const z = side * endWallZ;
    const wingWidth = wallHalfWidth - doorHalfWidth;

    for (const wing of [-1, 1]) {
      const x = wing * (doorHalfWidth + wingWidth / 2);
      box(`${name}: Wandfeld ${wing}`, wood, [wingWidth, wallHeight, endWallDepth], [
        x, wallHeight / 2, z,
      ], true);
      box(`${name}: Steinsockel ${wing}`, stone, [wingWidth, 0.42, 0.08], [
        x, 0.21, side * 6.73,
      ]);
      box(`${name}: Pfosten ${wing}`, trim, [0.18, doorHeight, 0.12], [
        wing * (doorHalfWidth + 0.09), doorHeight / 2, side * 6.73,
      ]);
    }

    const lintelHeight = wallHeight - doorHeight;
    box(`${name}: Sturz`, darkWood, [2 * doorHalfWidth, lintelHeight, endWallDepth], [
      0, doorHeight + lintelHeight / 2, z,
    ], true);
    extrude(`${name}: Giebel`, [
      [-wallHalfWidth, 3.35], [wallHalfWidth, 3.35], [0, 4.76],
    ], wood, z - endWallDepth / 2, z + endWallDepth / 2);

    shield(`${name}: Teamzeichen`, 0, 3.06, side * 6.77, side < 0 ? Math.PI : 0);
  }

  shield('Teamzeichen an der Bahnfront', frontX * 5.84, 2.55, 0, frontX * Math.PI / 2);

  // Satteldach mit Schneedecke: Außenmaß 12 × 5 × 14 m ab Y = 0.
  extrude('Satteldach aus Holz', [
    [-5.96, 3.3], [0, 4.63], [5.96, 3.3],
    [5.96, 3.53], [0, 4.86], [-5.96, 3.53],
  ], darkWood, -6.94, 6.94);
  extrude('Geschlossene Schneedecke', [
    [-6, 3.52], [0, 4.85], [6, 3.52],
    [6, 3.67], [0, 5], [-6, 3.67],
  ], snow, -7, 7);

  return chalet;
}
