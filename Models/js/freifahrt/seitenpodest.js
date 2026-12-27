import * as THREE from 'three';

const WIDTH = 8;
const DEPTH = 6;
const HEIGHT = 1.5;

export function createSeitenpodest(variant = 'a') {
  const platform = new THREE.Group();
  platform.name = 'seitenpodest';

  // Variante b ist das um 180° gedrehte Gegenstück.
  // Der Ursprung bleibt für beide Varianten mittig auf Platzniveau.
  const model = new THREE.Group();
  model.rotation.y = variant === 'b' ? Math.PI : 0;
  platform.add(model);

  function material(color, roughness, layer = 0) {
    return new THREE.MeshStandardMaterial({
      color,
      roughness,
      polygonOffset: layer > 0,
      polygonOffsetFactor: -layer,
      polygonOffsetUnits: -layer,
    });
  }

  function inlay(parent, name, width, height, surface, x, y, angle = 0) {
    const mesh = new THREE.Mesh(new THREE.PlaneGeometry(width, height), surface);
    mesh.name = name;
    mesh.position.set(x, y, 0);
    mesh.rotation.z = angle;
    mesh.receiveShadow = true;
    parent.add(mesh);
    return mesh;
  }

  const endWood = material(0x51362d, 0.92);
  const sidePaint = material(0x264e51, 0.84);
  const deckSeams = material(0x42332b, 0.95);
  const underside = material(0x392a24, 0.95);

  const body = new THREE.Mesh(
    new THREE.BoxGeometry(WIDTH, HEIGHT, DEPTH),
    [endWood, endWood, deckSeams, underside, sidePaint, sidePaint],
  );
  body.name = 'seitenpodest-koerper';
  body.position.y = HEIGHT / 2;
  body.castShadow = true;
  body.receiveShadow = true;
  model.add(body);

  // Der Quader ist die Kollisionsform. Alle Zierelemente liegen bündig.
  platform.userData.collider = {
    type: 'box',
    size: [WIDTH, HEIGHT, DEPTH],
    center: [0, HEIGHT / 2, 0],
  };
  platform.userData.walkableTopY = HEIGHT;

  const deck = new THREE.Group();
  deck.name = 'laufflaeche';
  deck.position.y = HEIGHT;
  deck.rotation.x = -Math.PI / 2;
  model.add(deck);

  const plankMaterials = [
    material(0xa5744e, 0.91, 1),
    material(0xb38156, 0.91, 1),
    material(0x996b49, 0.91, 1),
    material(0xad7950, 0.91, 1),
  ];
  const plankCount = 12;
  const plankPitch = DEPTH / plankCount;

  for (let index = 0; index < plankCount; index += 1) {
    inlay(
      deck,
      `bohle-${index + 1}`,
      WIDTH,
      plankPitch - 0.012,
      plankMaterials[(index * 3 + Math.floor(index / 3)) % plankMaterials.length],
      0,
      -DEPTH / 2 + (index + 0.5) * plankPitch,
    );
  }

  const threshold = material(0xe6c68b, 0.88, 2);
  for (const end of [-1, 1]) {
    inlay(deck, 'anschlussmarkierung', 0.12, DEPTH, threshold, end * 3.82, 0);

    // Beide Anschlüsse sind 6 m breit. Lokales +X zeigt vom Podest weg.
    const anchor = new THREE.Object3D();
    anchor.name = end < 0 ? 'rampenanschluss-minus-x' : 'rampenanschluss-plus-x';
    anchor.position.set(end * WIDTH / 2, HEIGHT, 0);
    anchor.rotation.y = end < 0 ? Math.PI : 0;
    anchor.userData.width = DEPTH;
    model.add(anchor);
  }

  const trim = material(0xc99b57, 0.77, 1);
  const panel = material(0x34666a, 0.86, 1);
  const ornament = material(0xf1d29a, 0.79, 2);

  for (const side of [-1, 1]) {
    const fascia = new THREE.Group();
    fascia.name = side < 0 ? 'seitenblende-minus-z' : 'seitenblende-plus-z';
    fascia.position.set(0, 0, side * DEPTH / 2);
    fascia.rotation.y = side < 0 ? Math.PI : 0;
    model.add(fascia);

    inlay(fascia, 'zierleiste-unten', 7.84, 0.07, trim, 0, 0.12);
    inlay(fascia, 'zierleiste-oben', 7.84, 0.07, trim, 0, 1.35);

    for (let index = 0; index < 4; index += 1) {
      const x = (index - 1.5) * 1.9;
      inlay(fascia, 'füllung', 1.73, 0.83, panel, x, 0.74);
      inlay(fascia, 'raute', 0.3, 0.3, ornament, x, 0.74, Math.PI / 4);
    }
  }

  return platform;
}