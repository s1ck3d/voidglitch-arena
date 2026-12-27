// tiefbecken-locker-screen.js
import * as THREE from 'three';

export function createTiefbeckenLockerScreen(variant = 'a') {
  const isB = variant === 'b';
  const screen = new THREE.Group();
  screen.name = 'Tiefbecken Spindwand';

  const material = (color, roughness, metalness = 0) =>
    new THREE.MeshStandardMaterial({ color, roughness, metalness });

  const frame = material(0x173d40, 0.58, 0.25);
  const enamel = material(0x316266, 0.48, 0.18);
  const trim = material(0xe7dfd1, 0.46, 0.12);
  const vents = material(0x102a2c, 0.84);
  const emblem = material(isB ? 0xb6eb3e : 0xf02a9d, 0.45);

  function addBox(parent, width, height, depth, x, y, z, surface, castShadow = true) {
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(width, height, depth), surface);
    mesh.position.set(x, y, z);
    mesh.castShadow = castShadow;
    mesh.receiveShadow = true;
    parent.add(mesh);
    return mesh;
  }

  // Durchgehender Sichtschutz; die beiden Stirnseiten bleiben frei umlaufbar.
  // Lokale Standfläche bei y = 0; Außenmaß: 10 × 2,8 × 0,9 m.
  addBox(screen, 10, 2.8, 0.84, 0, 1.4, 0, frame);

  const symbol = new THREE.Shape();
  if (isB) {
    symbol.moveTo(-0.29, -0.29);
    symbol.lineTo(0.29, -0.29);
    symbol.lineTo(0.29, 0.29);
    symbol.lineTo(-0.29, 0.29);
  } else {
    symbol.moveTo(-0.34, -0.24);
    symbol.lineTo(0.34, -0.24);
    symbol.lineTo(0, 0.35);
  }
  symbol.closePath();
  const symbolGeometry = new THREE.ShapeGeometry(symbol);

  for (const rotation of [0, Math.PI]) {
    const face = new THREE.Group();
    face.rotation.y = rotation;
    screen.add(face);

    addBox(face, 10, 0.16, 0.03, 0, 0.08, 0.435, frame);
    addBox(face, 10, 0.12, 0.03, 0, 2.74, 0.435, trim);
    addBox(face, 1.26, 2.28, 0.02, 0, 1.4, 0.43, enamel);
    addBox(face, 0.92, 0.92, 0.008, 0, 1.76, 0.444, frame);

    const badge = new THREE.Mesh(symbolGeometry, emblem);
    badge.position.set(0, 1.76, 0.449);
    face.add(badge);

    for (const side of [-1, 1]) {
      for (let i = 0; i < 5; i += 1) {
        const x = side * (1.1 + i * 0.83);
        addBox(face, 0.78, 2.28, 0.02, x, 1.4, 0.43, enamel);

        for (let slot = 0; slot < 3; slot += 1) {
          const offset = slot * 0.044;
          addBox(face, 0.34, 0.021, 0.004, x, 2.29 - offset, 0.442, vents, false);
          addBox(face, 0.34, 0.021, 0.004, x, 0.51 + offset, 0.442, vents, false);
        }

        addBox(face, 0.045, 0.19, 0.01, x + 0.24, 1.38, 0.445, trim);
      }
    }
  }

  return screen;
}
