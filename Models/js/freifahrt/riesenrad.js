import * as THREE from 'three';

// Riesenrad – Hero-Landmarke des Freifahrts-Abends (Level 17).
// Radius 8,2 m, Nabe bei y = 9,2, Gesamthöhe ≈ 17,9 m. Ursprung unten mittig,
// Radachse entlang Z (Rad steht in der X-Y-Ebene, Blick von Süden frontal).
// Variante a: warmes Bernstein-Licht, strobeerfarbene Kabinen.
// Variante b: kaltes Mondlicht-Blau, türkise Kabinen.
// AnimationClip „Riesenrad_Umlauf" (84 s) treibt den Rotor über rotation[z];
// der Level-Builder hängt einen AnimationMixer an root.animations[0].
export function createRiesenrad(variant = 'a') {
  if (variant !== 'a' && variant !== 'b') {
    throw new RangeError(`Unbekannte Riesenrad-Variante: ${variant}`);
  }
  const warm = variant === 'a';
  const root = new THREE.Group();
  root.name = `Riesenrad_${warm ? 'a' : 'b'}`;

  const R = 8.2;              // Radius der Radfelge
  const NABE_Y = 9.2;         // Nabenhöhe
  const FUSSEN_X = 2.6;       // Stellbreite der Stützen (außen)

  const mat = (color, roughness = 0.75, extra = {}) =>
    new THREE.MeshStandardMaterial({ color, roughness, ...extra });

  const stahl = mat('#3d4449', 0.55, { metalness: 0.35 });
  const stahlHell = mat('#5a6268', 0.5, { metalness: 0.3 });
  const stroh = mat(warm ? '#c04764' : '#2d7375', 0.7);
  const creme = mat('#e8d7b9', 0.8);
  const holz = mat('#372725', 0.85);
  const birne = mat(warm ? '#ffd9a0' : '#cfe8ff', 0.35, {
    emissive: warm ? '#ffbe6e' : '#9fd0ff',
    emissiveIntensity: 1.35,
  });
  const fenster = mat('#ffe7b0', 0.4, {
    emissive: warm ? '#ffd08a' : '#bcd9ff',
    emissiveIntensity: 0.9,
  });

  function box(name, w, h, d, x, y, z, m, parent) {
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m);
    mesh.name = name;
    mesh.position.set(x, y, z);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    parent.add(mesh);
    return mesh;
  }

  // --- Stützgerüst: zwei A-Frames, quer verbunden ----------------------------
  const fuesse = new THREE.Group();
  fuesse.name = 'Stuetzwerk';
  root.add(fuesse);

  const beinLaenge = Math.hypot(FUSSEN_X, NABE_Y) + 0.25;   // ≈ 9,8
  const beinWinkel = Math.atan2(FUSSEN_X, NABE_Y);          // ≈ 0,276 rad
  for (const sz of [-1, 1]) {
    for (const sx of [-1, 1]) {
      const bein = box(
        `Strebe_${sx < 0 ? 'w' : 'o'}_${sz < 0 ? 'n' : 's'}`,
        0.28, beinLaenge, 0.28,
        sx * FUSSEN_X * 0.5, NABE_Y * 0.5, sz * 0.9, stahl, fuesse
      );
      bein.rotation.z = sx * beinWinkel;
    }
    // Fußplatte und Querstrebe je Seite
    box('Fussplatte', 1.5, 0.16, 1.9, 0, 0.08, sz * 0.9, stahlHell, fuesse);
    for (const y of [1.6, 4.6, 7.4]) {
      box('Querstrebe', FUSSEN_X * 2 - 0.3, 0.14, 0.14, 0, y, sz * 0.9, stahlHell, fuesse);
    }
  }
  // Längsverbände zwischen den A-Frames
  for (const y of [2.2, 6.2]) {
    box('Laengsverband', 0.16, 0.16, 2.1, -FUSSEN_X * 0.62, y, 0, stahlHell, fuesse);
    box('Laengsverband', 0.16, 0.16, 2.1, FUSSEN_X * 0.62, y, 0, stahlHell, fuesse);
  }
  // Nabenachse
  const achse = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.34, 2.4, 14), stahlHell);
  achse.name = 'Nabenachse';
  achse.rotation.x = Math.PI / 2;
  achse.position.set(0, NABE_Y, 0);
  achse.castShadow = true;
  fuesse.add(achse);

  // --- Rotor (dreht sich) ----------------------------------------------------
  const rotor = new THREE.Group();
  rotor.name = 'Rotor';
  rotor.position.set(0, NABE_Y, 0);
  root.add(rotor);

  // Nabe + Speiche pro Radseite
  const nabe = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.55, 0.5, 16), stahl);
  nabe.name = 'Nabe';
  nabe.rotation.x = Math.PI / 2;
  nabe.castShadow = true;
  rotor.add(nabe);

  const speichenGeometrie = new THREE.CylinderGeometry(0.07, 0.07, R, 8);
  const felgeGeometrie = new THREE.TorusGeometry(R, 0.14, 10, 48);
  const kabineGehaeuse = new THREE.BoxGeometry(0.85, 0.7, 0.85);
  const kabineDach = new THREE.BoxGeometry(0.97, 0.1, 0.97);
  const kabineFenster = new THREE.BoxGeometry(0.72, 0.26, 0.9);
  const birnenGeometrie = new THREE.SphereGeometry(0.09, 8, 8);

  for (const sz of [-1, 1]) {
    const felge = new THREE.Mesh(felgeGeometrie, stahlHell);
    felge.name = 'Felge';
    felge.position.set(0, 0, sz * 0.55);
    felge.castShadow = true;
    rotor.add(felge);
  }

  const KABINEN = 12;
  for (let i = 0; i < KABINEN; i++) {
    const a = (i / KABINEN) * Math.PI * 2;
    // Speiche in der Mittelebene
    const speiche = new THREE.Mesh(speichenGeometrie, stahl);
    speiche.name = 'Speiche';
    speiche.position.set((R / 2) * Math.cos(a), (R / 2) * Math.sin(a), 0);
    speiche.rotation.z = a - Math.PI / 2;
    speiche.castShadow = true;
    rotor.add(speiche);
    // Querstrebe zwischen den Radseiten am Rand
    const strebe = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.12, 1.24), stahlHell);
    strebe.name = 'Randstrebe';
    strebe.position.set(R * Math.cos(a), R * Math.sin(a), 0);
    strebe.rotation.z = a - Math.PI / 2;
    rotor.add(strebe);
    // Kabine am Speichenende, hängt unter der Felge
    const kabine = new THREE.Group();
    kabine.name = 'Kabine';
    kabine.position.set((R - 0.42) * Math.cos(a), (R - 0.42) * Math.sin(a), 0);
    kabine.rotation.z = a - Math.PI / 2;   // Kabine hängt radial nach außen
    const geh = new THREE.Mesh(kabineGehaeuse, i % 3 === 0 ? stroh : creme);
    geh.name = 'Kabinen Korpus';
    geh.castShadow = true;
    const dach = new THREE.Mesh(kabineDach, stroh);
    dach.name = 'Kabinen Dach';
    dach.position.y = 0.4;
    const fen = new THREE.Mesh(kabineFenster, fenster);
    fen.name = 'Kabinen Fenster';
    rotor.add(kabine);
    kabine.add(geh, dach, fen);
    // Glühbirne am Speichenende
    const birneMesh = new THREE.Mesh(birnenGeometrie, birne);
    birneMesh.name = 'Birne';
    birneMesh.position.set((R + 0.22) * Math.cos(a), (R + 0.22) * Math.sin(a), 0);
    rotor.add(birneMesh);
  }
  // Zweite Birnenreihe zwischen den Kabinen (kalt/warm im Wechsel)
  const birneWechsel = mat(warm ? '#ffca7a' : '#bfe8ff', 0.35, {
    emissive: warm ? '#ff9e4a' : '#8fc5ff',
    emissiveIntensity: 1.2,
  });
  for (let i = 0; i < KABINEN; i++) {
    const a = ((i + 0.5) / KABINEN) * Math.PI * 2;
    const b = new THREE.Mesh(birnenGeometrie, birneWechsel);
    b.name = 'Birne';
    b.position.set((R + 0.22) * Math.cos(a), (R + 0.22) * Math.sin(a), 0);
    rotor.add(b);
  }

  root.userData = {
    variant,
    dimensions: { width: 2 * (R + 0.5), depth: 3.2, height: NABE_Y + R + 0.5 },
    radius: R,
    colliders: [
      { name: 'Stuetze_West', center: [-FUSSEN_X * 0.75, 1.1, 0], size: [1.5, 2.2, 2.4] },
      { name: 'Stuetze_Ost', center: [FUSSEN_X * 0.75, 1.1, 0], size: [1.5, 2.2, 2.4] },
    ],
  };

  const UMLAUF = 84;
  root.animations = [
    new THREE.AnimationClip('Riesenrad_Umlauf', UMLAUF, [
      new THREE.NumberKeyframeTrack('Rotor.rotation[z]', [0, UMLAUF], [0, Math.PI * 2]),
    ]),
  ];
  return root;
}