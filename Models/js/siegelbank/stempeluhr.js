import * as THREE from 'three';

// siegbank-stempeluhr.js
// Außenmaß: 4 × 2 × 6 m (X × Z × Y). Der Ursprung liegt mittig auf dem Boden.
// Die Schauseiten zeigen nach Nord (−Z) und Süd (+Z).
// Seitlich neben der Weststation platzieren, nicht vor einer Bedienfläche.
// Beispiel: x = −28.25 statt −24 bei z = 0. Zwischen den Gehäusen bleiben
// dann 0.75 m; die Zugänge zur Station müssen bei der Platzierung frei bleiben.

export function createSiegbankStempeluhr(variant = 'a') {
  const group = new THREE.Group();
  group.name = 'Siegelbank – Stempeluhr';

  const darkFinish = variant === 'b';
  const material = (color, metalness, roughness) =>
    new THREE.MeshStandardMaterial({ color, metalness, roughness });

  const stone = material(0x292724, 0.05, 0.8);
  const enamel = material(darkFinish ? 0x32302c : 0x403129, 0.3, 0.48);
  const brass = material(darkFinish ? 0xa88758 : 0xb38a4b, 0.65, 0.4);
  const brightBrass = material(0xe0bc79, 0.5, 0.35);
  const ivory = material(0xeee2c5, 0.05, 0.65);
  const ink = material(0x201d1a, 0.1, 0.56);

  const unitBox = new THREE.BoxGeometry(1, 1, 1);
  const discs = new Map();
  const rings = new Map();

  function mesh(parent, name, geometry, finish, x, y, z) {
    const part = new THREE.Mesh(geometry, finish);
    part.name = name;
    part.position.set(x, y, z);
    parent.add(part);
    return part;
  }

  function box(parent, name, finish, width, height, depth, x, y, z) {
    const part = mesh(parent, name, unitBox, finish, x, y, z);
    part.scale.set(width, height, depth);
    return part;
  }

  function disc(parent, name, finish, radius, depth, x, y, z) {
    const key = `${radius}:${depth}`;
    if (!discs.has(key)) {
      const geometry = new THREE.CylinderGeometry(radius, radius, depth, 64);
      geometry.rotateX(Math.PI / 2);
      discs.set(key, geometry);
    }
    return mesh(parent, name, discs.get(key), finish, x, y, z);
  }

  function ring(parent, name, finish, radius, tube, y, z) {
    const key = `${radius}:${tube}`;
    if (!rings.has(key)) {
      rings.set(key, new THREE.TorusGeometry(radius, tube, 8, 64));
    }
    return mesh(parent, name, rings.get(key), finish, 0, y, z);
  }

  // Gestufter Sockel, schmaler Schrank und eine breite, runde Uhrkrone.
  box(group, 'Steinsockel', stone, 4, 0.24, 2, 0, 0.12, 0);
  box(group, 'Sockelband', brass, 3.76, 0.08, 1.8, 0, 0.28, 0);
  box(group, 'Sockelstufe', enamel, 3.5, 0.2, 1.56, 0, 0.42, 0);
  box(group, 'Uhrschrank', enamel, 2.84, 3.48, 1.16, 0, 2.26, 0);
  box(group, 'Schulterband', brass, 3.22, 0.14, 1.36, 0, 3.18, 0);
  box(group, 'Schulterstufe', enamel, 3.07, 0.25, 1.3, 0, 3.375, 0);

  const dialY = 4.39;
  disc(group, 'Rundes Uhrgehäuse', enamel, 1.51, 1.36, 0, dialY, 0);
  box(group, 'Kronenfuß', enamel, 1.12, 0.15, 0.84, 0, 5.825, 0);
  box(group, 'Kronenabschluss', brass, 0.76, 0.1, 0.68, 0, 5.95, 0);

  function hand(face, name, angle, length, width, z) {
    const pivot = new THREE.Group();
    pivot.name = name;
    pivot.position.set(0, dialY, z);
    pivot.rotation.z = -angle;
    face.add(pivot);

    const tail = 0.12;
    box(pivot, 'Zeigerkörper', ink, width, length + tail, 0.026,
      0, (length - tail) / 2, 0);
  }

  function addFace(name, rotation) {
    const face = new THREE.Group();
    face.name = name;
    face.rotation.y = rotation;
    group.add(face);

    // Gleiche Geometrie auf beiden Seiten, jeweils nach außen gedreht.
    disc(face, 'Messinglünette', brass, 1.4, 0.12, 0, dialY, 0.703);
    disc(face, 'Zifferblatt', ivory, 1.27, 0.06, 0, dialY, 0.761);
    ring(face, 'Lünettenkante', brightBrass, 1.335, 0.026, dialY, 0.768);
    ring(face, 'Minutenkreis', ink, 1.135, 0.012, dialY, 0.793);

    for (let hour = 0; hour < 12; hour += 1) {
      const angle = hour * Math.PI / 6;
      const cardinal = hour % 3 === 0;
      const radius = cardinal ? 0.994 : 1.02;
      const tick = box(
        face, `Stundenmarke ${hour || 12}`, ink,
        cardinal ? 0.087 : 0.048, cardinal ? 0.2 : 0.125, 0.02,
        Math.sin(angle) * radius, dialY + Math.cos(angle) * radius, 0.801
      );
      tick.rotation.z = -angle;
    }

    // Fest auf 10:10 gestellt; die Landmarke braucht keine laufende Animation.
    hand(face, 'Stundenzeiger', (10 + 10 / 60) * Math.PI / 6, 0.62, 0.105, 0.828);
    hand(face, 'Minutenzeiger', 10 * Math.PI / 30, 0.91, 0.068, 0.861);
    disc(face, 'Zeigernabe', brightBrass, 0.12, 0.045, 0, dialY, 0.892);

    for (const side of [-1, 1]) {
      box(face, 'Äußere Messingrippe', brass, 0.14, 2.48, 0.1,
        side * 1.19, 1.8, 0.61);
      box(face, 'Innere Messingrippe', brightBrass, 0.045, 1.92, 0.06,
        side * 1.01, 1.71, 0.615);
    }

    box(face, 'Rahmen des Stempelschlitzes', brass, 1.34, 0.25, 0.16,
      0, 2.74, 0.63);
    box(face, 'Dunkler Stempelschlitz', ink, 1.08, 0.09, 0.03,
      0, 2.75, 0.719);
    box(face, 'Papierauflage', brightBrass, 1.19, 0.045, 0.19,
      0, 2.65, 0.666);

    // Das runde Stationszeichen bleibt auch ohne Farberkennung lesbar.
    const badgeY = 1.64;
    box(face, 'Schildfeld', stone, 1.76, 1.64, 0.1, 0, badgeY, 0.617);
    disc(face, 'Träger des Westzeichens', brass, 0.69, 0.09, 0, badgeY, 0.696);
    disc(face, 'Dunkles Zeichenfeld', ink, 0.615, 0.055, 0, badgeY, 0.746);
    disc(face, 'Rundes Westzeichen', ivory, 0.38, 0.037, 0, badgeY, 0.784);
  }

  addFace('Südseite', 0);
  addFace('Nordseite', Math.PI);

  return group;
}
