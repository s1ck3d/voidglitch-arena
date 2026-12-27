// tiefbecken-start-block-cover.js
import * as THREE from 'three';

export function createTiefbeckenStartBlockCover(variant = 'a') {
  const group = new THREE.Group();
  group.name = 'Tiefbecken – Doppelstartblock';

  const lanes = variant === 'b' ? [6, 7] : [2, 3];

  const porcelain = new THREE.MeshStandardMaterial({
    color: 0xeeeae1,
    roughness: 0.45,
  });
  const petrol = new THREE.MeshStandardMaterial({
    color: 0x153e43,
    roughness: 0.55,
  });
  const grip = new THREE.MeshStandardMaterial({
    color: 0x212729,
    roughness: 0.92,
  });
  const enamel = new THREE.MeshStandardMaterial({
    color: 0xfff6e4,
    roughness: 0.38,
  });

  function addBox(name, width, height, depth, x, bottom, z, material) {
    const mesh = new THREE.Mesh(
      new THREE.BoxGeometry(width, height, depth),
      material,
    );
    mesh.name = name;
    mesh.position.set(x, bottom + height / 2, z);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    group.add(mesh);
  }

  // Segmentreihenfolge: oben, rechts oben, rechts unten, unten,
  // links unten, links oben, Mitte.
  const segments = [
    [0, 0.54, 0.68, false],
    [0.39, 0.27, 0.43, true],
    [0.39, -0.27, 0.43, true],
    [0, -0.54, 0.68, false],
    [-0.39, -0.27, 0.43, true],
    [-0.39, 0.27, 0.43, true],
    [0, 0, 0.68, false],
  ];
  const digits = {
    2: [0, 1, 3, 4, 6],
    3: [0, 1, 2, 3, 6],
    6: [0, 2, 3, 4, 5, 6],
    7: [0, 1, 2],
  };

  function makeDigitGeometry(lane) {
    const shapes = digits[lane].map((index) => {
      const [cx, cy, length, vertical] = segments[index];
      const half = length / 2;
      const edge = 0.052;
      const shape = new THREE.Shape();
      const points = [
        [-half, 0],
        [-half + edge, -edge],
        [half - edge, -edge],
        [half, 0],
        [half - edge, edge],
        [-half + edge, edge],
      ];

      points.forEach(([u, v], i) => {
        const x = cx + (vertical ? -v : u);
        const y = cy + (vertical ? u : v);
        if (i === 0) shape.moveTo(x, y);
        else shape.lineTo(x, y);
      });
      shape.closePath();
      return shape;
    });
    return new THREE.ShapeGeometry(shapes);
  }

  function addDigit(name, geometry, x, y, z, size, onTop = false) {
    const mesh = new THREE.Mesh(geometry, enamel);
    mesh.name = name;
    mesh.position.set(x, y, z);
    mesh.scale.setScalar(size);
    if (onTop) mesh.rotation.x = -Math.PI / 2;
    mesh.receiveShadow = true;
    group.add(mesh);
  }

  // Lokaler Ursprung auf dem Beckenboden; Außenmaß: 2,4 × 0,95 × 1,2 m.
  addBox('Gemeinsamer Sockel', 2.4, 0.14, 1.2, 0, 0, 0, petrol);
  addBox('Porzellanstufe', 2.32, 0.06, 1.12, 0, 0.14, 0, porcelain);

  lanes.forEach((lane, i) => {
    const x = i === 0 ? -0.6 : 0.6;

    addBox('Blockkörper', 1.02, 0.62, 0.94, x, 0.2, 0, porcelain);
    addBox('Startplatte', 1.12, 0.11, 1.06, x, 0.82, 0, petrol);
    addBox('Rutschfester Belag', 1.02, 0.019, 0.96, x, 0.93, 0, grip);
    addBox('Nummernschild', 0.38, 0.36, 0.024, x, 0.34, 0.482, petrol);

    const digit = makeDigitGeometry(lane);
    addDigit(`Bahn ${lane} – vorne`, digit, x, 0.52, 0.495, 0.24);
    addDigit(`Bahn ${lane} – oben`, digit, x, 0.95, 0, 0.44, true);
  });

  return group;
}
