import * as THREE from 'three';


// pulsader-low-cover.js — Level 7 „Pulsader“, Baustein 6: Knieblock.
// 2,40 × 0,95 × 0,80 m (X × Y × Z). Ursprung unten mittig; Stirnseite +Z.

export function createPulsaderLowCover(variant = 'a') {
  if (variant !== 'a' && variant !== 'b') {
    throw new RangeError('Pulsader-Knieblock: Erwartet wird Variante "a" oder "b".');
  }
  if (!THREE) {
    throw new Error('Pulsader-Knieblock: three.js fehlt.');
  }

  const polished = variant === 'b';
  const group = new THREE.Group();
  group.name = `Pulsader_Knieblock_${variant}`;
  group.userData.variant = variant;

  const material = (name, color, roughness, metalness = 0, extra = {}) =>
    new THREE.MeshStandardMaterial({ name, color, roughness, metalness, ...extra });

  const shell = [
    material('Graphit · Sockel', 0x1c1d23, 0.96),
    material('Graphit · Flanken', 0x292a32, 0.88),
    material('Schiefer · Bruchkanten', 0x393740, 0.82),
    material('Graphit · Krone', 0x2f3038, 0.90),
    polished
      ? material('Graphit · polierte Stirn', 0x34303b, 0.25, 0.20)
      : material('Graphit · matte Stirn', 0x2d2c35, 0.96),
  ];

  // Y, halbe Breite, halbe Tiefe, Eckabschrägung.
  const rings = [
    [0.000, 1.110, 0.350, 0.085],
    [0.075, 1.200, 0.400, 0.105],
    [0.155, 1.200, 0.400, 0.105],
    [0.215, 1.145, 0.376, 0.090],
    [0.730, 1.145, 0.376, 0.090],
    [0.820, 1.195, 0.394, 0.120],
    [0.870, 1.160, 0.376, 0.110],
    [0.950, 1.055, 0.300, 0.095],
  ].map(([y, x, z, c]) => [
    [-x + c, y, z], [x - c, y, z],
    [x, y, z - c], [x, y, -z + c],
    [x - c, y, -z], [-x + c, y, -z],
    [-x, y, -z + c], [-x, y, z - c],
  ]);

  // Ein geschlossener Körper; getrennte Dreiecke halten die Fasen kantig.
  const batches = shell.map(() => []);
  const triangle = (slot, a, b, c) => batches[slot].push(...a, ...b, ...c);
  const bandMaterials = [0, 0, 2, 1, 2, 3, 2];

  for (let i = 0; i < rings.length - 1; i++) {
    const lower = rings[i];
    const upper = rings[i + 1];

    for (let j = 0; j < lower.length; j++) {
      const k = (j + 1) % lower.length;
      const slot = i === 3 && j === 0 ? 4 : bandMaterials[i];
      triangle(slot, lower[j], lower[k], upper[k]);
      triangle(slot, lower[j], upper[k], upper[j]);
    }
  }

  const bottom = rings[0];
  const top = rings[rings.length - 1];
  for (let j = 1; j < top.length - 1; j++) {
    triangle(0, bottom[0], bottom[j + 1], bottom[j]);
    triangle(3, top[0], top[j], top[j + 1]);
  }

  const geometry = new THREE.BufferGeometry();
  const positions = [];
  for (let i = 0; i < batches.length; i++) {
    const batch = batches[i];
    geometry.addGroup(positions.length / 3, batch.length / 3, i);
    positions.push(...batch);
  }
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geometry.computeVertexNormals();

  const body = new THREE.Mesh(geometry, shell);
  body.name = 'Schieferkörper';
  body.castShadow = true;
  body.receiveShadow = true;
  group.add(body);

  const seam = material('Brombeer · Aderbett', 0x382638, 0.86);
  const berry = material(
    'Brombeer · Mineralader',
    polished ? 0x69415f : 0x523148,
    polished ? 0.36 : 0.81
  );
  const lime = material('Limette · Mineralspitzen', 0xa6ce4f, 0.62, 0, {
    emissive: 0x6a8e22,
    emissiveIntensity: polished ? 0.20 : 0.12,
  });

  // Die Ader sitzt auf der geraden Stirnfläche (Z = 0,376 m).
  // Variante B spiegelt den Verlauf und lässt mehr Glanz auf der Stirn stehen.
  const mirror = polished ? -1 : 1;
  function inlay(name, points, z, finish) {
    const shape = new THREE.Shape();
    points.forEach(([x, y], i) => {
      if (i === 0) shape.moveTo(x * mirror, y);
      else shape.lineTo(x * mirror, y);
    });
    shape.closePath();

    const mesh = new THREE.Mesh(new THREE.ShapeGeometry(shape), finish);
    mesh.name = name;
    mesh.position.z = z;
    mesh.receiveShadow = true;
    group.add(mesh);
  }

  inlay('Versatzfuge', [
    [-1.02, 0.405], [-0.65, 0.455], [-0.40, 0.430], [-0.15, 0.370],
    [0.18, 0.390], [0.42, 0.345], [1.01, 0.365], [0.44, 0.311],
    [0.16, 0.348], [-0.16, 0.326], [-0.41, 0.389], [-0.66, 0.407],
  ], 0.378, seam);

  inlay('Brombeerader', [
    [-1.00, 0.406], [-0.65, 0.441], [-0.40, 0.420], [-0.15, 0.358],
    [0.17, 0.376], [0.43, 0.332], [0.98, 0.363], [0.43, 0.320],
    [0.17, 0.358], [-0.15, 0.343], [-0.41, 0.402], [-0.66, 0.426],
  ], 0.380, berry);

  inlay('Limettensplitter links', [
    [-0.85, 0.422], [-0.65, 0.439], [-0.55, 0.431], [-0.67, 0.428],
  ], 0.382, lime);

  inlay('Limettensplitter rechts', [
    [0.46, 0.333], [0.62, 0.342], [0.77, 0.347], [0.61, 0.333],
  ], 0.382, lime);

  return group;
}
