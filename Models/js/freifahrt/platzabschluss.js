import * as THREE from 'three';

const WIDTH = 4;
const DEPTH = 0.35;
const HEIGHT = 4;

const PALETTES = {
  a: {
    backing: 0x234744,
    slats: [0x32645e, 0x3b736b],
    trim: 0x193d3a,
    accent: 0xe9bf72,
  },
  b: {
    backing: 0x653738,
    slats: [0x794345, 0x8c4e4d],
    trim: 0x522c30,
    accent: 0xe9bf72,
  },
};

export function createPlatzabschluss(variant = 'a') {
  const palette = variant === 'b' ? PALETTES.b : PALETTES.a;
  const group = new THREE.Group();
  group.name = 'Platzabschluss';

  // Lokaler Ursprung: Feldmitte auf Bodenniveau. Die Stirnseiten liegen
  // bei x = ±2 m; benachbarte Felder schließen dort bündig an.
  // Ein durchgehender Quader blockiert das gesamte Feld, auch zwischen
  // den Zierleisten. Der Collider wird mit der Gruppe transformiert.
  group.userData.colliders = [
    {
      type: 'box',
      center: [0, HEIGHT / 2, 0],
      size: [WIDTH, HEIGHT, DEPTH],
    },
  ];

  const paint = (color) => new THREE.MeshStandardMaterial({
    color,
    roughness: 0.75,
  });

  const backing = paint(palette.backing);
  const slats = palette.slats.map(paint);
  const trim = paint(palette.trim);
  const accent = new THREE.MeshStandardMaterial({
    color: palette.accent,
    roughness: 0.45,
    metalness: 0.25,
  });

  function place(name, geometry, material, x, y, z) {
    const mesh = new THREE.Mesh(geometry, material);
    mesh.name = name;
    mesh.position.set(x, y, z);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    group.add(mesh);
    return mesh;
  }

  place('Geschlossene Füllung', new THREE.BoxGeometry(WIDTH, 3.8, 0.16),
    backing, 0, 1.99, 0);
  place('Sockel', new THREE.BoxGeometry(WIDTH, 0.26, DEPTH),
    trim, 0, 0.13, 0);
  place('Abschlussleiste', new THREE.BoxGeometry(WIDTH, 0.16, DEPTH),
    trim, 0, HEIGHT - 0.08, 0);

  const slatGeometry = new THREE.BoxGeometry(0.452, 3.62, 0.045);
  const railGeometry = new THREE.BoxGeometry(WIDTH, 0.14, 0.07);
  const stripeGeometry = new THREE.BoxGeometry(WIDTH, 0.026, 0.014);
  const diamondGeometry = new THREE.BoxGeometry(0.16, 0.16, 0.022);

  for (const side of [-1, 1]) {
    for (let i = 0; i < 8; i += 1) {
      const x = -WIDTH / 2 + (i + 0.5) * (WIDTH / 8);
      place('Zaunlatte', slatGeometry, slats[i % slats.length],
        x, 2.05, side * 0.094);
    }

    for (const y of [0.62, 2.9]) {
      place('Querriegel', railGeometry, trim, 0, y, side * 0.116);
      place('Zierstreifen', stripeGeometry, accent, 0, y, side * 0.153);
    }

    for (const x of [-1.5, -0.5, 0.5, 1.5]) {
      const diamond = place('Zierraute', diamondGeometry, accent,
        x, 3.38, side * 0.12);
      diamond.rotation.z = Math.PI / 4;
    }
  }

  return group;
}