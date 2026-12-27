import * as THREE from 'three';

export function createSchneekehreMarktstand(variant = 'a') {
  const stand = new THREE.Group();
  stand.name = 'Schneekehre-Marktstand';

  // Ursprung auf Straßenhöhe. Die Verkaufsseite zeigt nach −Z.
  // Bei Z = +13 bleibt die Drehung 0; bei Z = −13 um π drehen.
  // Auf beiden Seiten je eine Instanz bei X = −6 und X = +6 platzieren.
  stand.userData.colliders = [];

  const material = (color, roughness = 0.88) =>
    new THREE.MeshStandardMaterial({ color, roughness });

  const beam = material(0x4b3023);
  const boards = [0x79543b, 0x855e42, 0x906548].map((color) => material(color));
  const counter = material(0xa9754e);
  const roofWood = material(0x533b32);
  const snow = material(0xf1f7fc, 0.96);
  const snowEdge = material(0xd3e2ed, 0.96);
  const accent = material(variant === 'b' ? 0x35685c : 0x9c4336);
  const canvas = material(0xe9dbc0, 0.98);

  function mesh(name, geometry, surface, x, y, z) {
    const part = new THREE.Mesh(geometry, surface);
    part.name = name;
    part.position.set(x, y, z);
    part.castShadow = true;
    part.receiveShadow = true;
    stand.add(part);
    return part;
  }

  function box(name, sx, sy, sz, x, y, z, surface) {
    return mesh(name, new THREE.BoxGeometry(sx, sy, sz), surface, x, y, z);
  }

  // Lokale Kollisionen; bei der Registrierung mit der Gruppe transformieren.
  function solidBox(name, sx, sy, sz, x, y, z, surface) {
    box(name, sx, sy, sz, x, y, z, surface);
    stand.userData.colliders.push({
      type: 'box',
      center: [x, y, z],
      size: [sx, sy, sz],
    });
  }

  // Geschlossene Rückwand vom Boden bis zum Dach, ohne Lücken zwischen Brettern.
  solidBox('Rückwand', 4.68, 2.39, 0.24, 0, 1.195, 1.74, beam);
  for (let i = 0; i < 17; i++) {
    const x = (i - 8) * 0.27;
    box('Rückwandbrett außen', 0.258, 2.29, 0.035, x, 1.175, 1.87, boards[i % 3]);
    box('Rückwandbrett innen', 0.258, 2.29, 0.035, x, 1.175, 1.61, boards[(i + 1) % 3]);
  }
  for (const y of [0.28, 1.98]) {
    box('Wandriegel', 4.66, 0.14, 0.085, 0, y, 1.565, beam);
  }

  for (const x of [-2.19, 2.19]) {
    solidBox('Vorderpfosten', 0.24, 2.76, 0.24, x, 1.38, -1.66, beam);
    box('Eckholz hinten', 0.26, 2.39, 0.34, x, 1.195, 1.74, beam);
  }
  box('Oberer Querbalken', 4.66, 0.20, 0.24, 0, 2.66, -1.66, beam);

  solidBox('Geschlossene Verkaufstheke', 3.96, 0.98, 0.64, 0, 0.49, -1.30, beam);
  solidBox('Thekenplatte', 4.08, 0.12, 0.78, 0, 1.04, -1.30, counter);
  for (let i = 0; i < 13; i++) {
    box('Thekenbrett', 0.286, 0.80, 0.05, (i - 6) * 0.30, 0.50, -1.638, boards[i % 3]);
  }
  box('Farbleiste der Theke', 3.96, 0.12, 0.04, 0, 0.84, -1.671, accent);

  // Das Pultdach fällt nach hinten ab. Dach und Schnee begrenzen den Stand
  // auf 5 × 3 × 4 m; die Vorderkante endet bei lokal Z = −2.
  const roofHeight = (z) => 2.94 - (z + 2) * 0.115;

  function roofPanel(name, width, z0, z1, upperOffset, lowerOffset, surface) {
    const profile = new THREE.Shape();
    profile.moveTo(-z0, roofHeight(z0) + lowerOffset);
    profile.lineTo(-z1, roofHeight(z1) + lowerOffset);
    profile.lineTo(-z1, roofHeight(z1) + upperOffset);
    profile.lineTo(-z0, roofHeight(z0) + upperOffset);
    profile.closePath();

    const geometry = new THREE.ExtrudeGeometry(profile, {
      depth: width,
      steps: 1,
      bevelEnabled: false,
    });
    geometry.rotateY(Math.PI / 2);
    geometry.translate(-width / 2, 0, 0);
    mesh(name, geometry, surface, 0, 0, 0);
  }

  roofPanel('Pultdach', 4.94, -1.97, 1.97, 0, -0.15, roofWood);
  roofPanel('Schneesaum', 5.00, -2.00, 2.00, 0.025, -0.03, snowEdge);
  roofPanel('Schneedecke', 4.96, -2.00, 1.98, 0.06, 0.025, snow);

  // Gestreifter Volant unter der straßenseitigen Dachkante.
  for (let i = 0; i < 15; i++) {
    const stripeWidth = 4.68 / 15;
    const x = -2.34 + (i + 0.5) * stripeWidth;
    box('Volantstreifen', stripeWidth, 0.21, 0.065, x, 2.69, -1.91,
      i % 2 === 0 ? accent : canvas);
  }

  for (const x of [-1.28, 1.28]) {
    box('Auslageboden', 0.70, 0.06, 0.42, x, 1.13, -1.27, boards[0]);
    for (const dz of [-0.185, 0.185]) {
      box('Auslagerand längs', 0.70, 0.12, 0.05, x, 1.22, -1.27 + dz, boards[2]);
    }
    for (const dx of [-0.325, 0.325]) {
      box('Auslagerand quer', 0.05, 0.12, 0.32, x + dx, 1.22, -1.27, boards[1]);
    }
  }

  return stand;
}
