import * as THREE from 'three';

const LETTERS = {
  A: ['01110', '10001', '10001', '11111', '10001', '10001', '10001'],
  E: ['11111', '10000', '10000', '11110', '10000', '10000', '11111'],
  G: ['01111', '10000', '10000', '10111', '10001', '10001', '01111'],
  H: ['10001', '10001', '10001', '11111', '10001', '10001', '10001'],
  I: ['11111', '00100', '00100', '00100', '00100', '00100', '11111'],
  L: ['10000', '10000', '10000', '10000', '10000', '10000', '11111'],
  N: ['10001', '11001', '10101', '10011', '10001', '10001', '10001'],
  R: ['11110', '10001', '10001', '11110', '10100', '10010', '10001'],
  W: ['10001', '10001', '10001', '10101', '10101', '11011', '10001'],
  Z: ['11111', '00001', '00010', '00100', '01000', '10000', '11111'],
};

function polygon(points) {
  const shape = new THREE.Shape();
  shape.moveTo(points[0][0], points[0][1]);
  for (let i = 1; i < points.length; i += 1) {
    shape.lineTo(points[i][0], points[i][1]);
  }
  shape.closePath();
  return shape;
}

function wordGeometry(word) {
  const cell = 0.084;
  const left = -((word.length * 6 - 1) * cell) / 2;
  const shapes = [];

  for (let i = 0; i < word.length; i += 1) {
    const glyph = LETTERS[word[i]];
    for (let row = 0; row < 7; row += 1) {
      for (let col = 0; col < 5;) {
        if (glyph[row][col] === '0') {
          col += 1;
          continue;
        }
        const start = col;
        while (col < 5 && glyph[row][col] === '1') col += 1;
        const x0 = left + (i * 6 + start) * cell;
        const x1 = left + (i * 6 + col) * cell;
        const y0 = (2.5 - row) * cell;
        const y1 = y0 + cell;
        shapes.push(polygon([[x0, y0], [x1, y0], [x1, y1], [x0, y1]]));
      }
    }
  }

  return new THREE.ShapeGeometry(shapes);
}

function strokeGeometry(points, width) {
  const radius = width / 2;
  const shapes = [];

  for (let i = 1; i < points.length; i += 1) {
    const [x0, y0] = points[i - 1];
    const [x1, y1] = points[i];
    const dx = x1 - x0;
    const dy = y1 - y0;
    const scale = radius / Math.hypot(dx, dy);
    const nx = -dy * scale;
    const ny = dx * scale;
    shapes.push(polygon([
      [x0 - nx, y0 - ny],
      [x1 - nx, y1 - ny],
      [x1 + nx, y1 + ny],
      [x0 + nx, y0 + ny],
    ]));
  }

  for (const [x, y] of points) {
    const cap = new THREE.Shape();
    cap.absarc(x, y, radius, 0, Math.PI * 2, false);
    shapes.push(cap);
  }

  return new THREE.ShapeGeometry(shapes, 8);
}

function profileGeometry(variant) {
  if (variant === 'b') {
    return new THREE.RingGeometry(0.25, 0.36, 48);
  }

  if (variant === 'c') {
    return strokeGeometry([
      [-0.55, -0.24], [-0.36, 0.25], [-0.18, -0.20],
      [0, 0.25], [0.18, -0.20], [0.36, 0.25], [0.55, -0.24],
    ], 0.105);
  }

  const points = Array.from({ length: 33 }, (_, i) => {
    const t = i / 32;
    return [1.10 * (t - 0.5), 0.23 * Math.sin(2 * Math.PI * t)];
  });
  return strokeGeometry(points, 0.105);
}

function box(parent, name, size, position, material) {
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(...size), material);
  mesh.name = name;
  mesh.position.set(...position);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  parent.add(mesh);
  return mesh;
}

export function createSchleusenPortal(variant = 'a') {
  const key = variant === 'b' || variant === 'c' ? variant : 'a';
  const chamber = key === 'b' ? 'Ring' : key === 'c' ? 'Zahn' : 'Welle';

  const portal = new THREE.Group();
  portal.name = `Schleusenportal ${chamber}`;
  portal.userData.variant = key;
  portal.userData.chamber = chamber;

  const steel = new THREE.MeshStandardMaterial({
    color: 0x4c5960,
    metalness: 0.55,
    roughness: 0.56,
  });
  const flange = new THREE.MeshStandardMaterial({
    color: 0x343d42,
    metalness: 0.45,
    roughness: 0.66,
  });
  const hardware = new THREE.MeshStandardMaterial({
    color: 0x93a0a3,
    metalness: 0.65,
    roughness: 0.46,
  });
  const plaque = new THREE.MeshStandardMaterial({
    color: 0x1b2327,
    roughness: 0.84,
  });
  const lettering = new THREE.MeshStandardMaterial({
    color: 0xf0ebda,
    emissive: 0xf0ebda,
    emissiveIntensity: 0.28,
    roughness: 0.68,
  });

  // Lokaler Ursprung auf Bodenniveau; Durchgang entlang X, lichte Weite entlang Z.
  // Die Füße beginnen bei |z| = 5 m. Außenmaße (X × Z × Y): 1,4 × 11,2 × 5,5 m.
  const boltGeometry = new THREE.CylinderGeometry(0.055, 0.055, 0.06, 6);
  boltGeometry.rotateZ(Math.PI / 2);

  for (const side of [-1, 1]) {
    const z = side * 5.3;
    box(portal, 'Fußplatte', [1.40, 0.18, 0.60], [0, 0.09, z], flange);
    box(portal, 'Stütze', [0.96, 4.30, 0.48], [0, 2.33, z], steel);
    box(portal, 'Stützenkopf', [1.18, 0.20, 0.60], [0, 4.28, z], flange);

    for (const face of [-1, 1]) {
      box(portal, 'Fußlasche', [0.16, 0.56, 0.42], [face * 0.50, 0.46, z], flange);

      for (const y of [0.30, 0.62]) {
        const bolt = new THREE.Mesh(boltGeometry, hardware);
        bolt.name = 'Sechskantschraube';
        bolt.position.set(face * 0.60, y, z);
        bolt.castShadow = true;
        portal.add(bolt);
      }
    }
  }

  box(portal, 'Untergurt', [1.22, 0.18, 11.20], [0, 4.42, 0], flange);
  box(portal, 'Trägersteg', [1.00, 0.92, 11.00], [0, 4.96, 0], steel);
  box(portal, 'Obergurt', [1.22, 0.12, 11.20], [0, 5.44, 0], flange);

  const word = wordGeometry(chamber.toUpperCase());
  const profile = profileGeometry(key);

  for (const face of [-1, 1]) {
    const sign = new THREE.Group();
    sign.name = face === -1 ? 'Kammerzeichen West' : 'Kammerzeichen Ost';
    sign.position.set(face * 0.55, 4.95, 0);
    sign.rotation.y = face * Math.PI / 2;
    portal.add(sign);

    box(sign, 'Schildplatte', [5.16, 0.86, 0.08], [0, 0, 0], plaque);
    box(sign, 'Trennsteg', [0.024, 0.57, 0.012], [-0.84, 0, 0.044], hardware);

    const mark = new THREE.Mesh(profile, lettering);
    mark.name = `${chamber}profil`;
    mark.position.set(-1.69, 0, 0.052);
    sign.add(mark);

    const title = new THREE.Mesh(word, lettering);
    title.name = chamber.toUpperCase();
    title.position.set(0.77, 0, 0.052);
    sign.add(title);

    for (const z of [-4.55, 4.55]) {
      box(portal, 'Stegverstärkung', [0.13, 0.63, 0.18], [face * 0.50, 4.96, z], flange);
    }
  }

  return portal;
}
