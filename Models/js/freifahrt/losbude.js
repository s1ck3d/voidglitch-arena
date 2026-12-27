import * as THREE from 'three';

export function createLosbude(variant = 'a') {
  const booth = new THREE.Group();
  booth.name = 'Losbude';

  // Lokaler Ursprung: Bodenmitte. Die Schauseite zeigt nach +Z.
  // Der Levelaufbau hält diese Grundfläche außerhalb der Knipser-Interaktionsbereiche.
  booth.userData.collider = {
    type: 'box',
    center: [0, 1.4, 0],
    size: [3.2, 2.8, 2.4],
    solid: true,
    walkable: false,
  };

  const palette = variant === 'b'
    ? { wood: 0x245b60, trim: 0x173e43, stripe: 0x398784, accent: 0xf0b868 }
    : { wood: 0x873c38, trim: 0x58282b, stripe: 0xb74e43, accent: 0xeab060 };

  const painted = (color, roughness = 0.8) =>
    new THREE.MeshStandardMaterial({ color, roughness });

  const wood = painted(palette.wood);
  const trim = painted(palette.trim);
  const stripe = painted(palette.stripe);
  const accent = painted(palette.accent, 0.55);
  const cream = painted(0xffe4b0);
  const backing = painted(0x242129);
  const lettering = new THREE.MeshBasicMaterial({ color: 0xffe8ba });

  function addMesh(name, geometry, material, x, y, z) {
    const mesh = new THREE.Mesh(geometry, material);
    mesh.name = name;
    mesh.position.set(x, y, z);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    booth.add(mesh);
    return mesh;
  }

  function box(name, width, height, depth, x, y, z, material) {
    return addMesh(name, new THREE.BoxGeometry(width, height, depth), material, x, y, z);
  }

  box('Sockel', 3.12, 0.12, 2.22, 0, 0.06, 0, trim);
  box('Geschlossener Budenkörper', 3, 2.34, 2.06, 0, 1.29, 0, wood);

  for (const x of [-1.44, 1.44]) {
    for (const z of [-1.01, 1.01]) {
      box('Eckpfosten', 0.14, 2.3, 0.15, x, 1.27, z, trim);
    }
  }

  for (const x of [-1.507, 1.507]) {
    box('Seitlicher Zierfries', 0.034, 0.11, 1.85, x, 1.95, 0, accent);
    box('Seitliche Sockelleiste', 0.04, 0.13, 1.85, x, 0.28, 0, trim);
  }

  box('Rückwandfries', 2.78, 0.11, 0.04, 0, 1.95, -1.042, accent);
  box('Rückwandleiste', 2.78, 0.13, 0.04, 0, 0.28, -1.042, trim);

  box('Geschlossene Auslage', 2.58, 0.94, 0.06, 0, 1.4, 1.044, backing);
  box('Oberer Auslagenrahmen', 2.72, 0.09, 0.12, 0, 1.9, 1.053, trim);
  for (const x of [-1.32, 1.32]) {
    box('Seitlicher Auslagenrahmen', 0.08, 0.98, 0.12, x, 1.4, 1.053, trim);
  }
  box('Verkaufstheke', 2.88, 0.095, 0.22, 0, 0.93, 1.09, accent);

  for (let i = 0; i < 5; i++) {
    const x = (i - 2) * 0.55;
    box('Frontkassette', 0.45, 0.52, 0.04, x, 0.5, 1.044, trim);
    box('Kassettenfüllung', 0.35, 0.42, 0.03, x, 0.5, 1.073, wood);
  }

  for (const x of [-0.84, -0.42, 0, 0.42, 0.84]) {
    const y = x === 0 ? 1.46 : 1.37;
    const ticket = box('Dekorlos', 0.24, 0.32, 0.025, x, y, 1.087, cream);
    ticket.rotation.z = -x * 0.16;
    const token = addMesh(
      'Losmarke',
      new THREE.CylinderGeometry(0.057, 0.057, 0.018, 16),
      stripe,
      x, y, 1.108,
    );
    token.rotation.x = Math.PI / 2;
  }

  box('Schildrahmen', 2.64, 0.44, 0.12, 0, 2.16, 1.07, accent);
  box('Schildfläche', 2.49, 0.33, 0.035, 0, 2.16, 1.133, trim);

  const glyphs = {
    L: ['10000', '10000', '10000', '10000', '11111'],
    O: ['01110', '10001', '10001', '10001', '01110'],
    S: ['01111', '10000', '01110', '00001', '11110'],
    B: ['11110', '10001', '11110', '10001', '11110'],
    U: ['10001', '10001', '10001', '10001', '01110'],
    D: ['11110', '10001', '10001', '10001', '11110'],
    E: ['11111', '10000', '11110', '10000', '11111'],
  };

  const label = 'LOSBUDE';
  const pitch = 0.047;
  const pixels = [];

  for (let i = 0; i < label.length; i++) {
    const rows = glyphs[label[i]];
    for (let row = 0; row < rows.length; row++) {
      for (let col = 0; col < rows[row].length; col++) {
        if (rows[row][col] === '1') {
          pixels.push([
            (i * 6 + col - (label.length * 6 - 2) / 2) * pitch,
            2.16 + (2 - row) * pitch,
          ]);
        }
      }
    }
  }

  const text = new THREE.InstancedMesh(
    new THREE.BoxGeometry(pitch, pitch, 0.009),
    lettering,
    pixels.length,
  );
  text.name = label;
  const matrix = new THREE.Matrix4();
  pixels.forEach(([x, y], index) => {
    text.setMatrixAt(index, matrix.makeTranslation(x, y, 1.155));
  });
  text.instanceMatrix.needsUpdate = true;
  booth.add(text);

  const roofProfile = new THREE.Shape();
  roofProfile.moveTo(-1.2, 2.42);
  roofProfile.lineTo(1.2, 2.42);
  roofProfile.lineTo(1.2, 2.51);
  roofProfile.lineTo(0, 2.8);
  roofProfile.lineTo(-1.2, 2.51);
  roofProfile.closePath();

  const roofStrip = new THREE.ExtrudeGeometry(roofProfile, {
    depth: 0.32,
    bevelEnabled: false,
  });
  for (let i = 0; i < 10; i++) {
    const roof = addMesh(
      'Dachstreifen',
      roofStrip,
      i % 2 === 0 ? stripe : cream,
      1.6 - i * 0.32, 0, 0,
    );
    roof.rotation.y = -Math.PI / 2;
  }

  return booth;
}
