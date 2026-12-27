import * as THREE from 'three';

export function createSiegbankZahlentafel(variant = 'a') {
  const board = new THREE.Group();
  board.name = 'siegbank-zahlentafel';
  board.userData.collidable = false;

  const material = (color, roughness, metalness = 0) =>
    new THREE.MeshStandardMaterial({ color, roughness, metalness });

  const casing = material(0x18191c, 0.44, 0.5);
  const enamel = material(0x08090b, 0.76);
  const flap = material(0x202124, 0.65);
  const seam = material(0x0c0d0f, 0.85);
  const brass = material(0x9c7844, 0.38, 0.65);
  const ivory = material(0xe0d7bf, 0.64);
  const badge = new THREE.MeshStandardMaterial({
    color: 0xf1e1b9,
    emissive: 0x8b7041,
    emissiveIntensity: 0.28,
    roughness: 0.54,
  });

  function box(parent, name, mat, width, height, depth, x, y, z) {
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(width, height, depth), mat);
    mesh.name = name;
    mesh.position.set(x, y, z);
    parent.add(mesh);
    return mesh;
  }

  // 7 × 0,5 × 2,5 m: Der Korpus reicht von y = 4 bis y = 6,5.
  // Die Schraubenköpfe schließen bei z = ±0,25 ab. Kein Physikkörper.
  box(board, 'Korpus', casing, 7, 2.5, 0.4, 0, 5.25, 0);

  function hexagon(path, radius, direction) {
    for (let i = 0; i < 6; i += 1) {
      const angle = Math.PI / 2 + direction * i * Math.PI / 3;
      const x = radius * Math.cos(angle);
      const y = radius * Math.sin(angle);
      if (i === 0) path.moveTo(x, y);
      else path.lineTo(x, y);
    }
    path.closePath();
    return path;
  }

  const outline = hexagon(new THREE.Shape(), 0.73, 1);
  outline.holes.push(hexagon(new THREE.Path(), 0.58, -1));
  const hexGeometry = new THREE.ShapeGeometry(outline);
  const screwGeometry = new THREE.CylinderGeometry(0.043, 0.043, 0.02, 12);

  // Segmente: oben, rechts oben, rechts unten, unten, links unten, links oben, Mitte.
  const segments = [
    [0, 0.29, 0.24, 0.044],
    [0.146, 0.145, 0.044, 0.22],
    [0.146, -0.145, 0.044, 0.22],
    [0, -0.29, 0.24, 0.044],
    [-0.146, -0.145, 0.044, 0.22],
    [-0.146, 0.145, 0.044, 0.22],
    [0, 0, 0.24, 0.044],
  ];
  const digitSegments = [
    '012345', '12', '01346', '01236', '1256',
    '02356', '023456', '012', '0123456', '012356',
  ];
  const segmentGeometries = segments.map(([, , width, height]) =>
    new THREE.PlaneGeometry(width, height)
  );
  const numbers = variant === 'b' ? ['07', '14'] : ['04', '14'];

  function addNumber(face, text, centerX) {
    for (let i = 0; i < text.length; i += 1) {
      const digit = text[i];
      const x = centerX + (i - (text.length - 1) / 2) * 0.53;
      box(face, `Klappe ${digit}`, flap, 0.49, 0.89, 0.016, x, 0, 0.023);
      for (const key of digitSegments[Number(digit)]) {
        const index = Number(key);
        const [dx, dy] = segments[index];
        const glyph = new THREE.Mesh(segmentGeometries[index], ivory);
        glyph.position.set(x + dx, dy, 0.033);
        face.add(glyph);
      }
      box(face, 'Klappenspalt', seam, 0.49, 0.012, 0.002, x, 0, 0.035);
    }
  }

  function addFace(name, direction) {
    const face = new THREE.Group();
    face.name = name;
    face.position.set(0, 5.25, direction * 0.2);
    face.rotation.y = direction < 0 ? Math.PI : 0;
    board.add(face);

    box(face, 'Schwarze Emailletafel', enamel, 6.77, 2.27, 0.012, 0, 0, 0.006);
    for (const y of [-1.045, 1.045]) {
      box(face, 'Waagerechte Messingleiste', brass, 6.51, 0.045, 0.018, 0, y, 0.025);
    }
    for (const x of [-3.2325, 3.2325]) {
      box(face, 'Senkrechte Messingleiste', brass, 0.045, 2.045, 0.018, x, 0, 0.025);
    }

    const symbol = new THREE.Mesh(hexGeometry, badge);
    symbol.name = 'Stationszeichen Ost';
    symbol.position.z = 0.038;
    face.add(symbol);

    addNumber(face, numbers[0], -1.9);
    addNumber(face, numbers[1], 1.9);

    for (const x of [-3.09, 3.09]) {
      for (const y of [-0.9, 0.9]) {
        const screw = new THREE.Mesh(screwGeometry, brass);
        screw.name = 'Schraubenkopf';
        screw.rotation.x = Math.PI / 2;
        screw.position.set(x, y, 0.04);
        face.add(screw);
      }
    }
  }

  addFace('Nordseite', -1);
  addFace('Südseite', 1);

  return board;
}
