import * as THREE from 'three';

// schneekehre-laubensteg.js
// Überdachter Laubensteg (5 × 3,5 × 38 m): verbindet die beiden Terrassen quer
// über der Dorfstraße. Ursprung: Mitte der begehbaren Deckfläche (lokal Y = 0
// ist die Lauffläche; in der Karte auf Welt-Y = 4 gesetzt). Lokal: Breite 5
// entlang X (−2,5…+2,5), Länge 38 entlang Z (−19…+19).
// Das Deck ist 0,50 m stark (lokal Y −0,50…0). Pfosten, Dach und Geländer
// stehen auf dem Deck; unterhalb von Y = −0,50 gibt es keine Geometrie, damit
// die Durchfahrt auf Straßenhöhe stützenfrei bleibt. First und Schneedecke
// enden bei lokal Y = 3,50 (Welt-Y = 7,50).
// Variante a: helle Fichtenstämme mit rotem Zierband; Variante b: dunklere
// Stämme mit grünem Zierband.
export function createSchneekehreLaubensteg(variant = 'a') {
  const isB = variant === 'b';
  const group = new THREE.Group();
  group.name = `schneekehre-laubensteg-${isB ? 'b' : 'a'}`;

  const WIDTH = 5;
  const LENGTH = 38;
  const HALF_W = WIDTH / 2;
  const HALF_L = LENGTH / 2;
  const DECK_T = 0.5;
  const RAIL_H = 1.1;
  const POST = 0.14;
  const ROOF_POST = 0.2;
  const ROOF_POST_X = 2.24;
  const ROOF_POST_H = 2.54;
  const RIDGE_MID = 3.375;   // Mitte der Dachfläche am First
  const ROOF_SLOPE = 0.24;   // Gefälle pro Meter
  const ROOF_HALF = 2.47;    // waagerechte Dachhalbbreite (Schnee bis 2,50)
  const ROOF_T = 0.14;
  const SNOW_T = 0.05;

  const material = (color, roughness = 0.92) =>
    new THREE.MeshStandardMaterial({ color, roughness });

  const timber = material(isB ? 0x4f3a31 : 0x5b4335);
  const floor = material(isB ? 0x61493c : 0x6c5344);
  const railing = material(isB ? 0x6d4e39 : 0x7b573f);
  const beam = material(isB ? 0x443028 : 0x4d3428);
  const roofWood = material(isB ? 0x3b4652 : 0x4a3a32);
  const snow = material(0xe6f0f7, 0.96);
  const accent = material(isB ? 0x35685c : 0x9c4336, 0.8);

  const cube = new THREE.BoxGeometry(1, 1, 1);

  function box(parent, name, surface, width, height, depth, x, y, z) {
    const part = new THREE.Mesh(cube, surface);
    part.name = name;
    part.scale.set(width, height, depth);
    part.position.set(x, y, z);
    part.castShadow = true;
    part.receiveShadow = true;
    parent.add(part);
    return part;
  }

  // --- Deck (Oberfläche lokal Y = 0, 0,50 m stark, Unterkante −0,50) ---------
  box(group, 'Laubenstegdeck', [timber, timber, floor, timber, timber, timber],
    WIDTH, DECK_T, LENGTH, 0, -DECK_T / 2, 0);

  // Dielenoptik: 16 Reihen à 0,3125 m, versetzte Fugen, rein visuell.
  const plankGeometry = new THREE.PlaneGeometry(1, 1);
  plankGeometry.rotateX(-Math.PI / 2);
  const plankMaterial = new THREE.MeshStandardMaterial({
    roughness: 0.94,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -1,
  });
  const tones = [0x8a6a52, 0x917057, 0x96765d, 0x82644f, 0x9b7b63]
    .map((color) => new THREE.Color(color));
  const rows = 16;
  const rowWidth = WIDTH / rows;
  const plankLength = 4;
  const seam = 0.012;
  const planks = [];
  for (let row = 0; row < rows; row++) {
    const x = -HALF_W + (row + 0.5) * rowWidth;
    let start = -HALF_L;
    let index = 0;
    let span = row % 2 === 0 ? plankLength : plankLength / 2;
    while (start < HALF_L) {
      const end = Math.min(start + span, HALF_L);
      planks.push({
        x,
        z: (start + end) / 2,
        length: end - start - seam,
        tone: tones[(row * 3 + index * 2) % tones.length],
      });
      start = end;
      span = plankLength;
      index++;
    }
  }
  const boards = new THREE.InstancedMesh(plankGeometry, plankMaterial, planks.length);
  boards.name = 'Laubensteg-Dielenoptik';
  boards.receiveShadow = true;
  const matrix = new THREE.Matrix4();
  planks.forEach(({ x, z, length, tone }, index) => {
    matrix.makeScale(rowWidth - seam, 1, length);
    matrix.setPosition(x, 0.004, z);
    boards.setMatrixAt(index, matrix);
    boards.setColorAt(index, tone);
  });
  boards.instanceMatrix.needsUpdate = true;
  boards.instanceColor.needsUpdate = true;
  group.add(boards);

  // --- Geländer beidseitig (Oberkante 1,10 + Schneeauflage) -----------------
  const railX = HALF_W - POST / 2;
  const postSpan = LENGTH - POST;
  const bays = Math.max(1, Math.ceil(postSpan / 2.4));

  for (const side of [-1, 1]) {
    const rail = new THREE.Group();
    rail.name = side < 0 ? 'Geländer West' : 'Geländer Ost';
    rail.position.x = side * railX;
    group.add(rail);

    for (let i = 0; i <= bays; i++) {
      const z = postSpan * (i / bays - 0.5);
      box(rail, 'Geländerpfosten', timber, POST, RAIL_H, POST, 0, RAIL_H / 2, z);
    }
    box(rail, 'Unterholm', railing, 0.10, 0.12, LENGTH, 0, 0.46, 0);
    box(rail, 'Handlauf', railing, POST, 0.14, LENGTH, 0, RAIL_H - 0.07, 0);
    box(rail, 'Schneeauflage', snow, POST - 0.02, 0.03, LENGTH - 0.04,
      0, RAIL_H + 0.015, 0);
  }

  // --- Dachtragwerk: neun Pfostenpaare auf dem Deck --------------------------
  const roofPostZ = [];
  for (let k = 0; k < 9; k++) roofPostZ.push(-18.8 + k * 4.7);

  for (const side of [-1, 1]) {
    for (const z of roofPostZ) {
      box(group, 'Dachpfosten', timber, ROOF_POST, ROOF_POST_H, ROOF_POST,
        side * ROOF_POST_X, ROOF_POST_H / 2, z);
      box(group, 'Pfosten-Zierband', accent, ROOF_POST + 0.04, 0.2, ROOF_POST + 0.04,
        side * ROOF_POST_X, 0.42, z);
    }
    box(group, 'Fußpfette', beam, 0.18, 0.16, LENGTH, side * ROOF_POST_X, 2.62, 0);
    box(group, 'Zierband der Fußpfette', accent, 0.02, 0.1, LENGTH - 0.02,
      side * (ROOF_POST_X + 0.095), 2.62, 0);
  }

  const angle = Math.atan(ROOF_SLOPE);
  const cos = Math.cos(angle);
  const sin = Math.sin(angle);

  for (const z of roofPostZ) {
    box(group, 'Querbalken', beam, 2 * (ROOF_POST_X + 0.1), 0.14, 0.16, 0, 2.61, z);
    for (const side of [-1, 1]) {
      const rafterHalf = 1.21;
      const rafterLen = Math.hypot(rafterHalf, ROOF_SLOPE * rafterHalf);
      const offset = (ROOF_T / 2 + 0.065) / cos;
      const rafter = box(group, 'Sparren', timber, rafterLen, 0.13, 0.1,
        side * rafterHalf, RIDGE_MID - ROOF_SLOPE * rafterHalf - offset, z);
      rafter.rotation.z = -side * angle;
    }
  }

  box(group, 'Firstbalken', beam, 0.16, 0.16, LENGTH, 0, 3.14, 0);
  for (const side of [-1, 1]) {
    box(group, 'Mittelpfeite', timber, 0.12, 0.14, LENGTH, side * 1.3, 2.92, 0);
  }

  // --- Satteldach mit Schneedecke (First bis lokal Y = 3,50) -----------------
  const roofSlopeLen = Math.hypot(ROOF_HALF, ROOF_SLOPE * ROOF_HALF);
  const roofMidX = ROOF_HALF / 2;
  const roofMidY = RIDGE_MID - ROOF_SLOPE * roofMidX;
  const snowOffset = (ROOF_T / 2 + SNOW_T / 2) / cos;
  for (const side of [-1, 1]) {
    const panel = box(group, 'Dachfläche', roofWood, roofSlopeLen, ROOF_T, LENGTH,
      side * roofMidX, roofMidY, 0);
    panel.rotation.z = -side * angle;
    const cap = box(group, 'Schneedecke', snow, roofSlopeLen + 0.06, SNOW_T, LENGTH,
      side * roofMidX, roofMidY + snowOffset, 0);
    cap.rotation.z = -side * angle;
  }

  // --- Giebel an beiden Stegenden (über Kopfhöhe, Passage bleibt frei) --------
  const gableShape = new THREE.Shape();
  gableShape.moveTo(-2.42, ROOF_POST_H);
  gableShape.lineTo(2.42, ROOF_POST_H);
  gableShape.lineTo(0, 3.30);
  gableShape.closePath();
  const gableGeometry = new THREE.ExtrudeGeometry(gableShape, {
    depth: 0.12,
    bevelEnabled: false,
  });
  gableGeometry.translate(0, 0, -0.06);

  for (const side of [-1, 1]) {
    const gable = new THREE.Mesh(gableGeometry, timber);
    gable.name = side < 0 ? 'Nordgiebel' : 'Südgiebel';
    gable.position.z = side * (HALF_L - 0.08);
    gable.castShadow = true;
    gable.receiveShadow = true;
    group.add(gable);
    box(group, 'Giebel-Zierband', accent, 4.84, 0.12, 0.03, 0, ROOF_POST_H + 0.06,
      side * (HALF_L - 0.008));
  }

  return group;
}
