
import * as THREE from 'three';

const PALETTES = {
  a: {
    timber: 0x75472d,
    trim: 0xa87246,
    endgrain: 0x523321,
    stone: 0x687176,
    stoneCap: 0x949c9e,
    iron: 0x343331,
    brass: 0xb58c50,
    roof: 0x4b3e35,
    snow: 0xe9f2f6,
    dial: 0xf4e6c6,
    ink: 0x302923,
  },
  b: {
    timber: 0x59473e,
    trim: 0x8c7563,
    endgrain: 0x3c302a,
    stone: 0x606c78,
    stoneCap: 0x929ea8,
    iron: 0x30343a,
    brass: 0xc39b5e,
    roof: 0x3e454e,
    snow: 0xecf4f8,
    dial: 0xf1e7cd,
    ink: 0x292b30,
  },
};

export function createSchneekehreDorfuhrbogen(variant = 'a') {
  const palette = variant === 'b' ? PALETTES.b : PALETTES.a;
  const group = new THREE.Group();
  group.name = 'Schneekehre – Dorfuhrbogen';

  const materials = {};
  for (const [key, color] of Object.entries(palette)) {
    const metal = key === 'iron' || key === 'brass';
    materials[key] = new THREE.MeshStandardMaterial({
      color,
      roughness: metal ? 0.48 : 0.86,
      metalness: metal ? 0.5 : 0,
    });
  }

  function mesh(parent, name, geometry, material, x = 0, y = 0, z = 0) {
    const object = new THREE.Mesh(geometry, materials[material]);
    object.name = name;
    object.position.set(x, y, z);
    object.castShadow = true;
    object.receiveShadow = true;
    parent.add(object);
    return object;
  }

  function box(parent, name, material, width, height, depth, x, y, z) {
    return mesh(
      parent, name, new THREE.BoxGeometry(width, height, depth),
      material, x, y, z,
    );
  }

  // In den Uhrgruppen zeigt die lokale +Z-Achse zur jeweiligen Zielbucht.
  function disc(parent, name, material, radius, thickness, x, y, z, segments = 64) {
    const geometry = new THREE.CylinderGeometry(radius, radius, thickness, segments);
    geometry.rotateX(Math.PI / 2);
    return mesh(parent, name, geometry, material, x, y, z);
  }

  function profileGeometry(shape, depth, segments = 24) {
    const geometry = new THREE.ExtrudeGeometry(shape, {
      depth,
      steps: 1,
      bevelEnabled: false,
      curveSegments: segments,
    });
    geometry.translate(0, 0, -depth / 2);
    return geometry;
  }

  function polygon(points) {
    const shape = new THREE.Shape();
    shape.moveTo(...points[0]);
    for (const point of points.slice(1)) shape.lineTo(...point);
    shape.closePath();
    return shape;
  }

  // Nullpunkt: X = Z = 0, Straßenhöhe: Y = 0.
  // Außenmaß: 3 × 7 × 16 m. Der nächste Sockelrand liegt bei |Z| = 6,4 m.
  for (const side of [-1, 1]) {
    const pier = new THREE.Group();
    pier.name = side < 0 ? 'Nordpfeiler' : 'Südpfeiler';
    pier.position.z = side * 7.2;
    group.add(pier);

    box(pier, 'Sockelfuß', 'stone', 2.32, 0.24, 1.6, 0, 0.12, 0);
    box(pier, 'Sockelkern', 'stone', 2.08, 0.38, 1.46, 0, 0.43, 0);
    box(pier, 'Sockelabdeckung', 'stoneCap', 2.18, 0.12, 1.54, 0, 0.67, 0);
    box(pier, 'Holzpfosten', 'timber', 1.42, 2.86, 1.24, 0, 2.08, 0);
    box(pier, 'Pfostenkopf', 'trim', 1.58, 0.22, 1.38, 0, 3.37, 0);

    for (const y of [0.95, 2.98]) {
      box(pier, 'Eisenband', 'iron', 1.48, 0.12, 1.30, 0, y, 0);
    }
    for (const face of [-1, 1]) {
      for (const z of [-0.44, 0.44]) {
        box(pier, 'Kantenleiste', 'trim', 0.04, 1.78, 0.07, face * 0.72, 1.96, z);
      }
    }
  }

  // Das offene Bogenprofil liegt in der YZ-Ebene; es gibt keine Füllfläche.
  const arch = new THREE.Shape();
  arch.moveTo(-7.79, 3.18);
  arch.bezierCurveTo(-6.66, 5.09, -3.96, 6.56, 0, 6.56);
  arch.bezierCurveTo(3.96, 6.56, 6.66, 5.09, 7.79, 3.18);
  arch.lineTo(6.53, 3.18);
  arch.bezierCurveTo(5.57, 4.47, 3.30, 5.35, 0, 5.35);
  arch.bezierCurveTo(-3.30, 5.35, -5.57, 4.47, -6.53, 3.18);
  arch.closePath();

  const archGeometry = profileGeometry(arch, 1.34);
  archGeometry.rotateY(Math.PI / 2);
  mesh(group, 'Hölzerner Bogenträger', archGeometry, 'timber');

  box(group, 'Dachauflager', 'endgrain', 1.42, 0.34, 2.70, 0, 6.63, 0);

  const roof = polygon([
    [-1.47, 6.51], [0, 6.80], [1.47, 6.51],
    [1.47, 6.61], [0, 6.94], [-1.47, 6.61],
  ]);
  mesh(group, 'Satteldach', profileGeometry(roof, 3.34, 1), 'roof');

  const snow = polygon([
    [-1.5, 6.60], [0, 6.93], [1.5, 6.60],
    [1.5, 6.67], [0, 7], [-1.5, 6.67],
  ]);
  mesh(group, 'Schneehaube', profileGeometry(snow, 3.40, 1), 'snow');

  function stroke(parent, name, material, x1, y1, x2, y2, z, width, depth) {
    const dx = x2 - x1;
    const dy = y2 - y1;
    const object = box(
      parent, name, material, Math.hypot(dx, dy), width, depth,
      (x1 + x2) / 2, (y1 + y2) / 2, z,
    );
    object.rotation.z = Math.atan2(dy, dx);
    return object;
  }

  const romanGlyphs = {
    I: [[0, -1, 0, 1]],
    V: [[-0.5, 1, 0, -1], [0, -1, 0.5, 1]],
    X: [[-0.5, -1, 0.5, 1], [-0.5, 1, 0.5, -1]],
  };

  function romanNumeral(face, text, x, y) {
    const spacing = 0.061;
    for (let i = 0; i < text.length; i++) {
      const cx = x + (i - (text.length - 1) / 2) * spacing;
      for (const [x1, y1, x2, y2] of romanGlyphs[text[i]]) {
        stroke(
          face, text, 'ink',
          cx + x1 * 0.049, y + y1 * 0.061,
          cx + x2 * 0.049, y + y2 * 0.061,
          0.414, 0.016, 0.012,
        );
      }
    }
  }

  function hand(face, name, turns, length, tail, width, z) {
    const angle = turns * Math.PI * 2;
    const dx = Math.sin(angle);
    const dy = Math.cos(angle);
    stroke(
      face, name, 'ink', -dx * tail, -dy * tail, dx * length, dy * length,
      z, width, 0.022,
    );
  }

  for (const side of [-1, 1]) {
    const face = new THREE.Group();
    face.name = side < 0 ? 'Uhrseite West' : 'Uhrseite Ost';
    face.position.set(side * 0.67, 5.56, 0);
    face.rotation.y = side * Math.PI / 2;
    group.add(face);

    disc(face, 'Uhrgehäuse', 'endgrain', 1.04, 0.32, 0, 0, 0.15);
    disc(face, 'Messingfassung', 'brass', 0.975, 0.12, 0, 0, 0.33);
    disc(face, 'Zifferblatt', 'dial', 0.914, 0.034, 0, 0, 0.389);

    for (let i = 0; i < 60; i++) {
      const angle = i * Math.PI / 30;
      const dx = Math.sin(angle);
      const dy = Math.cos(angle);
      const major = i % 5 === 0;
      const inner = major ? 0.778 : 0.849;
      const outer = 0.879;
      stroke(
        face, major ? 'Stundenstrich' : 'Minutenstrich', 'ink',
        dx * inner, dy * inner, dx * outer, dy * outer,
        0.414, major ? 0.027 : 0.011, 0.012,
      );
    }

    romanNumeral(face, 'XII', 0, 0.672);
    romanNumeral(face, 'III', 0.662, 0);
    romanNumeral(face, 'VI', 0, -0.672);
    romanNumeral(face, 'IX', -0.662, 0);

    // Neutrale, feste Landmarkenanzeige: auf beiden Seiten 10:10.
    hand(face, 'Stundenzeiger', (10 + 10 / 60) / 12, 0.47, 0.105, 0.074, 0.439);
    hand(face, 'Minutenzeiger', 10 / 60, 0.745, 0.135, 0.039, 0.469);
    disc(face, 'Zeigerkappe', 'brass', 0.078, 0.032, 0, 0, 0.493, 24);

    for (const z of [-1, 1]) {
      for (const [offset, y] of [[2.85, 5.72], [4.70, 5.24], [6.35, 4.26]]) {
        disc(face, 'Verbindungsbolzen', 'iron', 0.048, 0.024, z * offset, y - 5.56, 0.01, 12);
      }
    }
  }

  return group;
}
