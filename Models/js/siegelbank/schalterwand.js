import * as THREE from 'three';

export function createSiegbankSchalterwand(variant = 'a') {
  const group = new THREE.Group();
  group.name = 'Siegelbank · Schalterwand';

  const finish = variant === 'b' ? 'b' : 'a';
  const palette = finish === 'b'
    ? { stone: 0x25292a, panel: 0x39423e, trim: 0xad8652 }
    : { stone: 0x282421, panel: 0x504039, trim: 0xc49a5d };

  const stone = new THREE.MeshStandardMaterial({
    color: palette.stone,
    roughness: 0.76,
  });
  const panel = new THREE.MeshStandardMaterial({
    color: palette.panel,
    roughness: 0.60,
  });
  const enamel = new THREE.MeshStandardMaterial({
    color: 0x191a19,
    metalness: 0.12,
    roughness: 0.43,
  });
  const brass = new THREE.MeshStandardMaterial({
    color: palette.trim,
    metalness: 0.78,
    roughness: 0.34,
  });

  // Lokaler Ursprung: mittig auf dem Boden. Außenmaße: 6 × 2 × 3 m.
  // Die Karte bestimmt den seitlichen Versatz und die Drehung.
  group.userData.variant = finish;
  group.userData.colliders = [];

  const geometries = new Map();

  function box(name, width, height, depth, x, y, z, material, solid = false) {
    const key = `${width}:${height}:${depth}`;
    let geometry = geometries.get(key);
    if (!geometry) {
      geometry = new THREE.BoxGeometry(width, height, depth);
      geometries.set(key, geometry);
    }

    const mesh = new THREE.Mesh(geometry, material);
    mesh.name = name;
    mesh.position.set(x, y, z);
    mesh.castShadow = solid;
    mesh.receiveShadow = true;
    group.add(mesh);

    // Kollisionsboxen im lokalen Raum; Zierleisten zählen nicht als Deckung.
    if (solid) {
      group.userData.colliders.push({
        type: 'box',
        center: [x, y, z],
        size: [width, height, depth],
      });
    }

    return mesh;
  }

  // Durchgehend massiv: Auch hinter den dunklen Schalterblenden gibt es
  // keine Öffnungen. Sockel, Wandkern und Krone schließen bündig in y an.
  box('Massiver Steinsockel', 6, 0.66, 2, 0, 0.33, 0, stone, true);
  box('Blickdichter Wandkern', 5.92, 2.08, 1.88, 0, 1.70, 0, stone, true);
  box('Gestufter Kronenfuß', 5.96, 0.10, 1.94, 0, 2.79, 0, stone, true);
  box('Massive Abdeckplatte', 6, 0.16, 2, 0, 2.92, 0, stone, true);

  // Beide Anlaufseiten erhalten dieselbe Art-déco-Gliederung.
  for (const side of [-1, 1]) {
    const face = side < 0 ? 'Nord' : 'Süd';
    const detail = (name, width, height, depth, x, y, z, material) =>
      box(`${face} · ${name}`, width, height, depth, x, y, side * z, material);

    detail('Unteres Messingband', 5.80, 0.045, 0.030, 0, 0.77, 0.953, brass);
    detail('Oberes Messingband', 5.80, 0.045, 0.030, 0, 2.62, 0.953, brass);

    for (const x of [-1.78, 0, 1.78]) {
      detail('Steinfeld', 1.66, 1.60, 0.030, x, 1.70, 0.952, panel);
      detail('Geschlossene Schalterblende', 1.44, 0.83, 0.022, x, 1.90, 0.977, enamel);

      for (const dx of [-0.61, 0.61]) {
        detail('Senkrechte Messingintarsie', 0.035, 0.71, 0.010,
          x + dx, 1.90, 0.990, brass);
      }

      detail('Breite Stufenintarsie', 0.70, 0.038, 0.014, x, 1.33, 0.970, brass);
      detail('Schmale Stufenintarsie', 0.40, 0.038, 0.014, x, 1.23, 0.970, brass);
    }

    for (const x of [-2.81, 2.81]) {
      detail('Äußerer Messingpilaster', 0.10, 1.72, 0.050, x, 1.70, 0.960, brass);
    }
  }

  return group;
}
