// tiefbecken-hall-wall.js
import * as THREE from 'three';

export function createTiefbeckenHallWall(variant = 'a') {
  const wall = new THREE.Group();
  wall.name = 'Tiefbecken – Hallenwand';

  // Lokale Kollisionsbox: x = ±2, y = 0…6, z = ±0,3.
  // Die Innenseite zeigt nach +Z. Sockel und Gesims liegen auf der Grenzebene;
  // Fliesen und Relief bleiben innerhalb der nominellen Wandstärke.
  const material = (color, roughness) =>
    new THREE.MeshStandardMaterial({ color, roughness });

  const porcelain = material(0xeee8df, 0.78);
  const petrol = material(0x164747, 0.55);
  const rose = material(0xb78483, 0.72);

  function addMesh(name, geometry, surface, x, y, z) {
    const mesh = new THREE.Mesh(geometry, surface);
    mesh.name = name;
    mesh.position.set(x, y, z);
    mesh.receiveShadow = true;
    wall.add(mesh);
    return mesh;
  }

  function addBox(name, width, height, x, y, back, front, surface) {
    return addMesh(
      name,
      new THREE.BoxGeometry(width, height, front - back),
      surface,
      x,
      y,
      (back + front) / 2,
    );
  }

  // Geschlossener Wandkörper, ohne Öffnungen oder seitliche Überstände.
  const body = addBox('Wandkörper', 4, 6, 0, 3, -0.3, 0.276, porcelain);
  body.castShadow = true;

  addBox('Petrolsockel', 4, 0.54, 0, 0.27, 0.275, 0.3, petrol);
  addBox('Roséfarbene Sockelkante', 4, 0.055, 0, 0.5675, 0.275, 0.294, rose);
  addBox('Gesims', 4, 0.16, 0, 5.92, 0.275, 0.3, porcelain);
  addBox('Gesimsfries', 4, 0.065, 0, 5.8075, 0.275, 0.294, petrol);

  if (String(variant).toLowerCase() === 'b') {
    addBox('Relieffeld', 1.58, 4.12, 0, 3.1, 0.275, 0.283, porcelain);

    for (const x of [-0.7, 0.7]) {
      addBox('Seitliche Reliefrippe', 0.045, 3.8, x, 3.1, 0.282, 0.294, rose);
    }

    // Drei gestaffelte Winkel bilden ein flaches Art-déco-Relief.
    for (const [index, halfWidth] of [0.58, 0.47, 0.36].entries()) {
      const shape = new THREE.Shape();
      shape.moveTo(-halfWidth, 0);
      shape.lineTo(0, 0.38);
      shape.lineTo(halfWidth, 0);
      shape.lineTo(halfWidth, -0.115);
      shape.lineTo(0, 0.265);
      shape.lineTo(-halfWidth, -0.115);
      shape.closePath();

      addMesh(
        'Reliefwinkel',
        new THREE.ExtrudeGeometry(shape, {
          depth: 0.014,
          bevelEnabled: false,
        }),
        index === 1 ? rose : petrol,
        0,
        3.65 - index * 0.39,
        0.282,
      );
    }

    for (const [index, height] of [0.8, 1.02, 0.8].entries()) {
      addBox('Reliefsteg', 0.065, height, (index - 1) * 0.145,
        1.47 + height / 2, 0.282, 0.295, porcelain);
    }
  } else {
    addBox('Fugenbett des Fliesenbands', 1.06, 4.16, 0, 3.1, 0.275, 0.285, petrol);

    const tile = new THREE.BoxGeometry(0.324, 0.297, 0.012);
    const glaze = [
      material(0x286968, 0.31),
      material(0x377c77, 0.34),
      material(0x225d5c, 0.32),
    ];

    for (let row = 0; row < 13; row++) {
      for (let col = 0; col < 3; col++) {
        addMesh(
          'Glasierte Fliese',
          tile,
          glaze[(row * 2 + col) % glaze.length],
          (col - 1) * 0.34,
          3.1 + (row - 6) * 0.31,
          0.29,
        );
      }
    }
  }

  return wall;
}
