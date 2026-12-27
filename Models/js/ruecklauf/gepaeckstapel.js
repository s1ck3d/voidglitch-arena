import * as THREE from 'three';

function roundedBox(width, height, depth, radius) {
  const segments = 5;
  const geometry = new THREE.BoxGeometry(1, 1, 1, segments, segments, segments);
  const positions = geometry.attributes.position;
  const normals = geometry.attributes.normal;
  const halfCell = 0.5 / segments;
  const r = Math.min(radius, width / 2, height / 2, depth / 2);
  const normal = new THREE.Vector3();

  for (let i = 0; i < positions.count; i += 1) {
    const x = positions.getX(i);
    const y = positions.getY(i);
    const z = positions.getZ(i);
    const sx = Math.sign(x);
    const sy = Math.sign(y);
    const sz = Math.sign(z);

    normal.set(x - sx * halfCell, y - sy * halfCell, z - sz * halfCell).normalize();
    positions.setXYZ(
      i,
      sx * (width / 2 - r) + normal.x * r,
      sy * (height / 2 - r) + normal.y * r,
      sz * (depth / 2 - r) + normal.z * r,
    );
    normals.setXYZ(i, normal.x, normal.y, normal.z);
  }

  positions.needsUpdate = true;
  normals.needsUpdate = true;
  geometry.computeBoundingBox();
  geometry.computeBoundingSphere();
  return geometry;
}

export function createRuecklaufGepaeckstapel(variant = 'a') {
  const mirrored = variant === 'b';
  const root = new THREE.Group();
  root.name = 'Ruecklauf_Gepaeckstapel';
  root.userData.variant = mirrored ? 'b' : 'a';
  root.userData.colliders = [];

  // Ursprung: Mitte der Grundfläche, Y = 0. Das Level platziert je ein
  // a/b-Paar an den Stationszugängen außerhalb der Lauf- und Bedienflächen.
  const pile = new THREE.Group();
  pile.name = 'Kofferstapel';
  pile.scale.x = mirrored ? -1 : 1;
  root.add(pile);

  const material = (color, roughness, metalness = 0) =>
    new THREE.MeshStandardMaterial({ color, roughness, metalness });

  const trim = material(0x24292c, 0.86);
  const hardware = material(0x92999a, 0.46, 0.45);
  const paper = material(0xd7cfb0, 0.95);
  const ink = material(0x353936, 0.95);

  function part(parent, name, width, height, depth, radius, surface, x, y, z) {
    const mesh = new THREE.Mesh(roundedBox(width, height, depth, radius), surface);
    mesh.name = name;
    mesh.position.set(x, y, z);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    parent.add(mesh);
    return mesh;
  }

  function suitcase({ name, x, y, z, w, h, d, color, face }) {
    const item = new THREE.Group();
    item.name = name;
    item.position.set(x, y, z);
    pile.add(item);

    const shell = material(color, 0.67);
    const lip = 0.034;
    const lower = h * 0.49 - lip / 2;
    const upper = h - lower - lip;

    part(item, 'Unterschale', w, lower, d, 0.064, shell, 0, lower / 2, 0);
    part(item, 'Kofferrand', w - 0.018, lip, d - 0.018, 0.015, trim, 0, lower + lip / 2, 0);
    part(item, 'Oberschale', w, upper, d, 0.064, shell, 0, h - upper / 2, 0);

    const panel = d / 2;
    const gripWidth = Math.min(w * 0.36, 0.32);
    const gripY = h * 0.73;

    for (const side of [-1, 1]) {
      part(item, 'Griffhalter', 0.046, 0.056, 0.034, 0.008, hardware,
        side * (gripWidth / 2 - 0.024), gripY, face * (panel + 0.005));
      part(item, 'Stoßschutz', 0.104, 0.075, 0.026, 0.012, trim,
        side * (w / 2 - 0.105), h * 0.24, face * (panel + 0.003));
    }

    part(item, 'Tragegriff', gripWidth, 0.036, 0.024, 0.010, trim,
      0, gripY, face * (panel + 0.021));

    const labelX = -w * 0.29;
    const labelY = h * 0.75;
    part(item, 'Gepäckaufkleber', 0.124, 0.071, 0.006, 0.003, paper,
      labelX, labelY, face * (panel + 0.003));
    part(item, 'Aufkleberzeile', 0.076, 0.007, 0.003, 0.001, ink,
      labelX, labelY + 0.013, face * (panel + 0.007));

    // Lokale AABBs der tragenden Koffer; Griffe und Aufkleber sind Dekor.
    root.userData.colliders.push({
      center: [mirrored ? -x : x, y + h / 2, z],
      size: [w, h, d],
    });
  }

  // Außenmaß der Gruppe: 3,00 × 1,60 × 2,20 m.
  suitcase({ name: 'Graphitkoffer', x: -0.76, y: 0, z: 0.02,
    w: 1.48, h: 0.62, d: 2.16, color: 0x40474b, face: -1 });
  suitcase({ name: 'Petrolkoffer', x: 0.76, y: 0, z: -0.04,
    w: 1.48, h: 0.62, d: 2.12, color: 0x42686a, face: 1 });
  suitcase({ name: 'Reisekoffer', x: -0.31, y: 0.62, z: 0.1,
    w: 1.92, h: 0.53, d: 1.63, color: 0x825444, face: 1 });
  suitcase({ name: 'Schmalkoffer', x: 1.04, y: 0.62, z: -0.17,
    w: 0.72, h: 0.41, d: 1.34, color: 0x595c50, face: 1 });
  suitcase({ name: 'Handgepäck', x: -0.39, y: 1.15, z: 0.03,
    w: 1.12, h: 0.45, d: 0.96, color: 0x63737c, face: -1 });

  return root;
}
