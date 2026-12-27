// pulsader-junction-marker.js
import * as THREE from 'three';

export function createPulsaderJunctionMarker(variant = 'a') {
  const isFork = variant === 'b';
  const marker = new THREE.Group();
  marker.name = `Pulsader_Querungsstein_${isFork ? 'b' : 'a'}`;

  const graphite = new THREE.MeshStandardMaterial({
    color: 0x303139,
    roughness: 0.76,
    metalness: 0.16,
  });
  const dark = new THREE.MeshStandardMaterial({
    color: 0x1b1b22,
    roughness: 0.82,
    metalness: 0.12,
  });
  const blackberry = new THREE.MeshStandardMaterial({
    color: 0x652950,
    roughness: 0.60,
    metalness: 0.14,
  });
  const lime = new THREE.MeshStandardMaterial({
    color: 0xcefa52,
    emissive: 0x9ace24,
    emissiveIntensity: 0.35,
    roughness: 0.48,
  });

  // Meter, Y nach oben. Der Ursprung liegt mittig auf der Standfläche.
  // Je Ring: Höhe, halbe Breite/Tiefe, Eckfase, Material bis zum nächsten Ring.
  const profile = [
    [0.000, 0.274, 0.068, 1],
    [0.026, 0.300, 0.075, 1],
    [0.110, 0.300, 0.075, 0],
    [0.152, 0.244, 0.054, 2],
    [0.190, 0.244, 0.054, 2],
    [0.214, 0.247, 0.057, 0],
    [0.902, 0.247, 0.057, 0],
    [0.946, 0.270, 0.064, 2],
    [1.030, 0.270, 0.064, 2],
    [1.042, 0.262, 0.062, 3],
    [1.070, 0.262, 0.062, 2],
    [1.100, 0.276, 0.070, 0],
    [1.157, 0.276, 0.070, 0],
    [1.200, 0.230, 0.054, 0],
  ];

  const rings = profile.map(([y, h, c]) => [
    [-h + c, y, h], [h - c, y, h],
    [h, y, h - c], [h, y, -h + c],
    [h - c, y, -h], [-h + c, y, -h],
    [-h, y, -h + c], [-h, y, h - c],
  ]);

  const bodyGeometry = new THREE.BufferGeometry();
  const positions = [];
  const triangle = (a, b, c) => positions.push(...a, ...b, ...c);

  for (let i = 0; i < rings.length - 1; i++) {
    const start = positions.length / 3;
    const lower = rings[i];
    const upper = rings[i + 1];

    for (let j = 0; j < 8; j++) {
      const k = (j + 1) % 8;
      triangle(lower[j], lower[k], upper[k]);
      triangle(lower[j], upper[k], upper[j]);
    }

    bodyGeometry.addGroup(start, positions.length / 3 - start, profile[i][3]);
  }

  const capStart = positions.length / 3;
  const top = rings[rings.length - 1];
  for (let j = 0; j < 8; j++) {
    const k = (j + 1) % 8;
    triangle([0, 0, 0], rings[0][k], rings[0][j]);
    triangle([0, 1.2, 0], top[j], top[k]);
  }
  bodyGeometry.addGroup(capStart, positions.length / 3 - capStart, 0);
  bodyGeometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  bodyGeometry.computeVertexNormals();

  const body = new THREE.Mesh(bodyGeometry, [graphite, dark, blackberry, lime]);
  body.castShadow = true;
  body.receiveShadow = true;
  marker.add(body);

  const plaque = new THREE.Group();
  plaque.position.y = 0.656;

  function clippedRectangle(w, h, c) {
    const x = w / 2;
    const y = h / 2;
    return [
      [-x + c, -y], [x - c, -y], [x, -y + c], [x, y - c],
      [x - c, y], [-x + c, y], [-x, y - c], [-x, -y + c],
    ];
  }

  function addRelief(points, depth, material, z, x = 0, y = 0) {
    const shape = new THREE.Shape();
    shape.moveTo(...points[0]);
    for (let i = 1; i < points.length; i++) shape.lineTo(...points[i]);
    shape.closePath();

    const mesh = new THREE.Mesh(
      new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: false }),
      material,
    );
    mesh.position.set(x, y, z);
    plaque.add(mesh);
  }

  addRelief(clippedRectangle(0.352, 0.432, 0.029), 0.009, dark, 0.246);
  addRelief(clippedRectangle(0.322, 0.402, 0.021), 0.006, blackberry, 0.254);

  // a: gerader Pfeil. b: gegabelter Pfeil. Auf allen vier Seiten lesbar.
  const glyph = isFork
    ? [
        [-0.022, -0.104], [0.022, -0.104], [0.022, -0.033],
        [0.080, 0.025], [0.110, -0.005], [0.110, 0.109],
        [0.016, 0.109], [0.043, 0.082], [0, 0.039],
        [-0.043, 0.082], [-0.016, 0.109], [-0.110, 0.109],
        [-0.110, -0.005], [-0.080, 0.025], [-0.022, -0.033],
      ]
    : [
        [-0.025, -0.104], [0.025, -0.104], [0.025, 0.023],
        [0.089, 0.023], [0, 0.113], [-0.089, 0.023], [-0.025, 0.023],
      ];
  addRelief(glyph, 0.006, lime, 0.259, 0, 0.022);

  const stripe = clippedRectangle(isFork ? 0.048 : 0.116, 0.011, 0.003);
  for (const x of isFork ? [-0.034, 0.034] : [0]) {
    addRelief(stripe, 0.003, lime, 0.259, x, -0.147);
  }

  for (let side = 0; side < 4; side++) {
    const face = side === 0 ? plaque : plaque.clone(true);
    face.rotation.y = side * Math.PI / 2;
    marker.add(face);
  }

  return marker;
}
