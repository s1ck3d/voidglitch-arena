// pulsader-depot-gate.js
import * as THREE from 'three';

export function createPulsaderDepotGate(variant = 'a') {
  if (variant !== 'a' && variant !== 'b') {
    throw new RangeError("Depottor: Variante muss 'a' oder 'b' sein.");
  }

  const group = new THREE.Group();
  group.name = `PULSADER_Depottor_${variant}`;

  const matte = (color, roughness = 0.9, metalness = 0.06) =>
    new THREE.MeshStandardMaterial({ color, roughness, metalness });

  const graphite = matte(0x25262d);
  const armor = matte(0x383941, 0.82, 0.12);
  const slate = matte(0x46434d);
  const shadow = matte(0x17171d);
  const berry = matte(0x49283f);

  const lime = new THREE.MeshStandardMaterial({
    color: 0xa5cb40,
    roughness: 0.78,
    emissive: 0x9ad12f,
    emissiveIntensity: 0.22,
  });

  const teamColor = variant === 'a' ? 0x9bdef7 : 0xf58db7;
  const team = new THREE.MeshStandardMaterial({
    color: teamColor,
    roughness: 0.65,
    emissive: teamColor,
    emissiveIntensity: 0.38,
  });

  function trace(path, points) {
    path.moveTo(...points[0]);
    for (let i = 1; i < points.length; i++) path.lineTo(...points[i]);
    path.closePath();
    return path;
  }

  const shape = points => trace(new THREE.Shape(), points);
  const mirrored = points => [
    shape(points),
    shape(points.map(([x, y]) => [-x, y]).reverse()),
  ];

  function relief(name, profiles, back, front, material, castsShadow = false) {
    const geometry = new THREE.ExtrudeGeometry(profiles, {
      depth: front - back,
      bevelEnabled: false,
    });
    geometry.translate(0, 0, back);

    const mesh = new THREE.Mesh(geometry, material);
    mesh.name = name;
    mesh.castShadow = castsShadow;
    mesh.receiveShadow = true;
    group.add(mesh);
    return mesh;
  }

  // Durchgehender U-Rahmen. Außenmaß: 4 × 3,2 × 0,8 m.
  // Ursprung: Bodenmitte. Lichte Öffnung: 3,2 × 2,66 m.
  relief('Graphit_U_Rahmen', shape([
    [-1.60, 0], [-1.60, 2.66], [1.60, 2.66], [1.60, 0],
    [1.95, 0], [2.00, 0.07], [2.00, 3.06], [1.86, 3.20],
    [-1.86, 3.20], [-2.00, 3.06], [-2.00, 0.07], [-1.95, 0],
  ]), -0.40, 0.30, graphite, true);

  // Sichtseite +Z: gefaste Schieferplatten auf Sturz und Pfosten.
  relief('Sturzblende', shape([
    [-1.92, 2.83], [-1.67, 2.69], [1.67, 2.69], [1.92, 2.83],
    [1.92, 3.02], [1.80, 3.145], [-1.80, 3.145], [-1.92, 3.02],
  ]), 0.298, 0.354, armor);

  relief('Pfostenplatten', mirrored([
    [1.635, 0.25], [1.73, 0.14], [1.91, 0.20], [1.95, 0.33],
    [1.95, 2.59], [1.86, 2.76], [1.635, 2.61],
  ]), 0.298, 0.354, armor);

  relief('Schieferfacetten', mirrored([
    [1.665, 0.34], [1.726, 0.44], [1.726, 2.48], [1.665, 2.57],
  ]), 0.352, 0.365, slate);

  relief('Brombeeradern_Pfosten', mirrored([
    [1.79, 0.40], [1.85, 0.49], [1.84, 1.31], [1.90, 1.53],
    [1.87, 2.46], [1.81, 2.56], [1.84, 1.56], [1.78, 1.34],
  ]), 0.352, 0.360, berry);

  relief('Sockelplatten', mirrored([
    [1.625, 0.045], [1.935, 0.045], [1.970, 0.10],
    [1.970, 0.25], [1.90, 0.30], [1.625, 0.23],
  ]), 0.298, 0.375, shadow);

  relief('Brombeeradern_Sturz', mirrored([
    [0.62, 3.017], [0.66, 2.958], [1.50, 2.958],
    [1.73, 3.069], [1.52, 3.069], [1.39, 3.017],
  ]), 0.352, 0.362, berry);

  relief('Limettensplitter', [
    ...mirrored([
      [1.27, 2.980], [1.45, 2.980], [1.493, 2.999], [1.309, 2.999],
    ]),
    ...mirrored([
      [1.545, 3.024], [1.572, 3.024], [1.644, 3.059], [1.618, 3.059],
    ]),
  ], 0.361, 0.368, lime);

  relief('Emblemfassung', shape([
    [-0.49, 2.86], [-0.405, 2.77], [0.405, 2.77], [0.49, 2.86],
    [0.49, 3.061], [0.423, 3.128], [-0.423, 3.128], [-0.49, 3.061],
  ]), 0.352, 0.379, berry);

  relief('Emblemgrund', shape([
    [-0.45, 2.879], [-0.387, 2.803], [0.387, 2.803], [0.45, 2.879],
    [0.45, 3.044], [0.402, 3.096], [-0.402, 3.096], [-0.45, 3.044],
  ]), 0.377, 0.387, shadow);

  if (variant === 'a') {
    const triangle = shape([[-0.21, 2.834], [0.21, 2.834], [0, 3.077]]);
    triangle.holes.push(trace(new THREE.Path(), [
      [-0.113, 2.878], [0, 3.009], [0.113, 2.878],
    ]));
    relief('Teamzeichen_Eisblaues_Dreieck', triangle, 0.386, 0.40, team);
  } else {
    relief('Teamzeichen_Rosa_Doppelstrich', mirrored([
      [0.040, 2.840], [0.097, 2.840], [0.117, 2.860],
      [0.117, 3.064], [0.060, 3.064], [0.040, 3.044],
    ]), 0.386, 0.40, team);
  }

  return group;
}
