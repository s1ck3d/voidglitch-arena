import * as THREE from 'three';

export function createPulsaderFlankRib(variant = 'a') {
  const rib = new THREE.Group();
  const mirrored = variant === 'b';
  const hand = mirrored ? -1 : 1;
  rib.name = `pulsader-flank-rib-${mirrored ? 'b' : 'a'}`;

  // X: 4 m, Y: 1,55 m, Z: 1,2 m. Standfläche bei Y = 0,
  // Ursprung unten mittig, Stirnseite in Richtung +Z.
  const materials = {
    graphite: new THREE.MeshStandardMaterial({
      color: 0x25262e, roughness: 0.72, metalness: 0.40,
    }),
    armor: new THREE.MeshStandardMaterial({
      color: 0x3c3e49, roughness: 0.60, metalness: 0.48,
    }),
    blackberry: new THREE.MeshStandardMaterial({
      color: 0x582543, roughness: 0.63, metalness: 0.32,
    }),
    recess: new THREE.MeshStandardMaterial({
      color: 0x16171e, roughness: 0.87, metalness: 0.15,
    }),
    fastener: new THREE.MeshStandardMaterial({
      color: 0x686976, roughness: 0.46, metalness: 0.62,
    }),
    lime: new THREE.MeshStandardMaterial({
      color: 0xc8f34c,
      emissive: 0x8bc623,
      emissiveIntensity: 0.28,
      roughness: 0.43,
      metalness: 0.16,
    }),
  };

  function addMesh(name, geometry, material, x = 0, y = 0, z = 0) {
    const mesh = new THREE.Mesh(geometry, material);
    mesh.name = name;
    mesh.position.set(x, y, z);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    rib.add(mesh);
    return mesh;
  }

  function plate(name, outline, zStart, zEnd, material) {
    const shape = new THREE.Shape();
    outline.forEach(([x, y], index) => {
      if (index === 0) shape.moveTo(x * hand, y);
      else shape.lineTo(x * hand, y);
    });
    shape.closePath();

    const geometry = new THREE.ExtrudeGeometry(shape, {
      depth: Math.abs(zEnd - zStart),
      bevelEnabled: false,
    });
    return addMesh(name, geometry, material, 0, 0, Math.min(zStart, zEnd));
  }

  function strip(name, x1, y1, x2, y2, width, zStart, zEnd, material) {
    const length = Math.hypot(x2 - x1, y2 - y1);
    const mesh = addMesh(
      name,
      new THREE.BoxGeometry(length, width, Math.abs(zEnd - zStart)),
      material,
      hand * (x1 + x2) / 2,
      (y1 + y2) / 2,
      (zStart + zEnd) / 2,
    );
    mesh.rotation.z = Math.atan2(y2 - y1, hand * (x2 - x1));
    return mesh;
  }

  const silhouette = [
    [-2.00, 0.00], [2.00, 0.00], [2.00, 0.27], [1.62, 0.48],
    [0.91, 1.24], [0.45, 1.55], [-0.23, 1.55], [-0.57, 1.24],
    [-1.24, 0.64], [-2.00, 0.29],
  ];
  plate('Tragkörper', silhouette, -0.46, 0.46, materials.graphite);

  const armorOutline = [
    [-1.84, 0.09], [1.82, 0.09], [1.82, 0.27], [1.49, 0.38],
    [0.79, 1.12], [0.38, 1.42], [-0.17, 1.42], [-0.48, 1.13],
    [-1.16, 0.52], [-1.84, 0.22],
  ];
  const spineOutline = [
    [-1.39, 0.30], [-0.95, 0.46], [-0.32, 1.03], [-0.07, 1.29],
    [0.32, 1.29], [0.60, 1.09], [0.75, 0.92], [0.42, 0.91],
    [0.19, 1.08], [0.02, 1.08], [-0.26, 0.82], [-0.87, 0.30],
  ];
  const ventOutline = [
    [0.20, 0.25], [1.41, 0.25], [1.15, 0.54], [0.50, 0.54],
  ];

  for (const face of [1, -1]) {
    const side = face === 1 ? 'Stirnseite' : 'Rückseite';
    const z = (depth) => face * depth;

    plate(`${side} / Panzerplatte`, armorOutline, z(0.459), z(0.52), materials.armor);
    plate(`${side} / Flankenstrebe`, spineOutline, z(0.519), z(0.555), materials.blackberry);

    const signalSegments = face === 1
      ? [
          [-1.06, 0.358, -0.88, 0.505],
          [-0.84, 0.538, -0.65, 0.694],
          [-0.61, 0.727, -0.39, 0.907],
        ]
      : [[-0.61, 0.727, -0.39, 0.907]];

    signalSegments.forEach(([x1, y1, x2, y2], index) => {
      strip(
        `${side} / Lichtsegment ${index + 1}`,
        x1, y1, x2, y2, 0.026, z(0.554), z(0.565), materials.lime,
      );
    });

    if (face === 1) {
      plate('Stirnseite / Lüfterfeld', ventOutline, z(0.519), z(0.533), materials.recess);
      const louvers = [
        [0.40, 0.31, 1.24],
        [0.47, 0.39, 1.17],
        [0.54, 0.47, 1.10],
      ];
      louvers.forEach(([x1, y, x2], index) => {
        strip(
          `Stirnseite / Lamelle ${index + 1}`,
          x1, y, x2, y, 0.027, z(0.532), z(0.55), materials.armor,
        );
      });
    }

    for (const end of [-1, 1]) {
      const shoe = [
        [1.43, 0.00], [2.00, 0.00], [2.00, 0.19],
        [1.87, 0.24], [1.55, 0.24], [1.43, 0.15],
      ].map(([x, y]) => [x * end, y]);
      plate(`${side} / Fußplatte ${end}`, shoe, z(0.459), z(0.58), materials.armor);

      for (const x of [1.60, 1.86]) {
        const bolt = addMesh(
          `${side} / Sechskant`,
          new THREE.CylinderGeometry(0.031, 0.031, 0.022, 6),
          materials.fastener,
          x * end * hand,
          0.117,
          z(0.589),
        );
        bolt.rotation.x = Math.PI / 2;
      }
    }
  }

  return rib;
}
