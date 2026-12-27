// lichtspiel-spawn-screen.js
// Spawn-Blende als Atelier-Eingang (Marquee): geschlossene 8 × 2,8 × 0,6 m
// Sichtwand mit Teamsymbol auf beiden Seiten, davor (Spawn-Seite, lokal −Z)
// Messingleisten und warme Kastenlampen, darüber eine Krone aus Traversen-
// balken, zwei großen Atelier-Scheinwerfern mit leuchtender Fresnel-Linse und
// einem Sonnen-Emblem. Die Krone sitzt oberhalb der 2,8-m-Oberkante (Welt:
// 3,0 m) und ist reine Kulisse – Kollision und Sichtschutz bleiben die
// Wandfläche. Runde Teile liegen in x-gestauchten Gruppen (0,5), weil der
// Builder die Blende in x verdoppelt (8 → 16 m); so bleiben Linsen, Lampen
// und Emblem in der Welt kreisrund.
import * as THREE from 'three';

export function createLichtspielSpawnScreen(variant = 'a') {
  const mintDiamond = variant === 'b';
  const screen = new THREE.Group();
  screen.name = 'Lichtspiel-Spawn-Blende';

  // Lokale Maße: 8 × 2,8 × 0,6 m (im Level x ×2 → 16 m). Der Ursprung liegt
  // mittig an der Unterkante. +Z zeigt zur Arena, −Z zur Spawn-Seite.
  const width = 8;
  const height = 2.8;
  const depth = 0.6;
  const frameWidth = 0.12;
  const panelDepth = 0.56;
  const centerY = height / 2;

  const matte = (color) => new THREE.MeshStandardMaterial({
    color,
    roughness: 0.9,
  });

  const graphite = matte(0x29272a);
  const panel = matte(0x423b36);
  const seam = matte(0x312c2a);
  const ivory = matte(0xe4d5b8);
  const teamColor = matte(mintDiamond ? 0x79dfb6 : 0x2959df);
  // Messing und Eisen bleiben matt (gleiche Rauheit wie die übrigen Matten),
  // damit sie im Backen im selben Werkstoff-Bündel landen.
  const brass = matte(0xb28b57);
  const iron = matte(0x35302e);
  // Leuchtflächen: unbeleuchtetes warmes Grundmaterial (wie die Fenster der
  // Fernsilhouetten) – ruhig hell, ohne eigene Lichtquelle.
  const lensGlow = new THREE.MeshBasicMaterial({ color: 0xffe0b4, fog: true });
  const bulbGlow = new THREE.MeshBasicMaterial({ color: 0xe8b878, fog: true });

  function addMesh(parent, name, geometry, material, x, y, z) {
    const mesh = new THREE.Mesh(geometry, material);
    mesh.name = name;
    mesh.position.set(x || 0, y || 0, z || 0);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    parent.add(mesh);
    return mesh;
  }

  function addBox(parent, name, w, h, d, x, y, z, material) {
    return addMesh(parent, name, new THREE.BoxGeometry(w, h, d), material, x, y, z);
  }

  // --- Geschlossene Sichtwand mit Rahmen (unverändert in Maß und Lage) --------
  const innerWidth = width - 2 * frameWidth;
  const innerHeight = height - 2 * frameWidth;

  addBox(screen, 'Geschlossene Sichtfläche', innerWidth, innerHeight, panelDepth, 0, centerY, 0, panel);
  for (const side of [-1, 1]) {
    addBox(screen, 'Seitlicher Rahmen', frameWidth, height, depth,
      side * (width - frameWidth) / 2, centerY, 0, graphite);
    addBox(screen, 'Waagerechter Rahmen', innerWidth, frameWidth, depth,
      0, centerY + side * (height - frameWidth) / 2, 0, graphite);
  }

  const segments = mintDiamond ? 4 : 64;
  const outline = new THREE.CircleGeometry(mintDiamond ? 0.59 : 0.51, segments);
  const symbol = new THREE.CircleGeometry(mintDiamond ? 0.53 : 0.46, segments);
  const seamGeometry = new THREE.PlaneGeometry(0.018, innerHeight);

  // Das Teamsymbol ist von beiden Seiten sichtbar und bleibt im Maß des Rahmens.
  for (const side of [-1, 1]) {
    function addPaint(name, geometry, material, x, offset) {
      const mesh = new THREE.Mesh(geometry, material);
      mesh.name = name;
      mesh.position.set(x, centerY, side * (panelDepth / 2 + offset));
      mesh.rotation.y = side < 0 ? Math.PI : 0;
      mesh.receiveShadow = true;
      screen.add(mesh);
    }

    for (const x of [-2, 2]) {
      addPaint('Plattenstoß', seamGeometry, seam, x, 0.001);
    }
    addPaint('Elfenbeinkontur', outline, ivory, 0, 0.002);
    addPaint(mintDiamond ? 'Mintgrüne Raute' : 'Kobaltblauer Kreis',
      symbol, teamColor, 0, 0.003);
  }

  // --- Spawn-Seite (−Z): Messingleisten und Kastenlampen ----------------------
  // Gruppe in echten Weltmaßen (x wird vor dem ×2 des Builders halbiert).
  const face = new THREE.Group();
  face.name = 'Blenden-Front';
  face.scale.set(0.5, 1, 1);
  screen.add(face);
  // Weltbreite 16 m → x −8 … +8; Frontebene der Wand bei z = −0.28.
  const FACE_Z = -0.286;
  // Zwei Messingbänder rahmen die Sichtfläche.
  addBox(face, 'Messingband_oben', 15.0, 0.075, 0.024, 0, 2.30, FACE_Z, brass);
  addBox(face, 'Messingband_unten', 15.0, 0.075, 0.024, 0, 0.50, FACE_Z, brass);
  // Seitliche Messing-Pilaster neben den Kastenlampenreihen.
  for (const side of [-1, 1]) {
    addBox(face, 'Messingpilaster', 0.07, 1.72, 0.022, side * 6.86, 1.40, FACE_Z, brass);
  }
  // Kastenlampen-Reihe unter dem oberen Rahmen (11 Lämpchen).
  const bulbGeometry = new THREE.SphereGeometry(0.085, 8, 6);
  for (let i = 0; i < 11; i++) {
    addMesh(face, 'Kastenlampe_oben_' + i, bulbGeometry, bulbGlow, -7.0 + i * 1.4, 2.55, -0.275);
  }
  // Zwei kurze Lämpchen-Säulen an den Rändern (je 4).
  const smallBulb = new THREE.SphereGeometry(0.065, 8, 6);
  for (const side of [-1, 1]) {
    for (let i = 0; i < 4; i++) {
      addMesh(face, 'Kastenlampe_seite_' + side + '_' + i, smallBulb, bulbGlow,
        side * 7.26, 0.82 + i * 0.47, -0.275);
    }
  }

  // --- Krone über der Wand (Welt y 2,83 … 4,45 m): Traverse, Scheinwerfer ----
  const hero = new THREE.Group();
  hero.name = 'Blenden-Krone';
  hero.scale.set(0.5, 1, 1);
  screen.add(hero);

  // Traversenbalken auf der Oberkante (Weltbreite 16 m, 0,30 m hoch).
  addBox(hero, 'Traversenbalken', 15.8, 0.30, 0.44, 0, 2.98, 0, graphite);
  addBox(hero, 'Traversenband', 15.8, 0.05, 0.05, 0, 3.155, -0.285, brass);
  addBox(hero, 'Traversenband', 15.8, 0.05, 0.05, 0, 2.805, -0.285, brass);
  // Fachwerk-Streben auf der Spawn-Seite des Balkens.
  for (let i = 0; i < 12; i++) {
    const bx = -6.6 + i * 1.2;
    const strut = addBox(hero, 'Traversenstrebe_' + i, 0.05, 0.40, 0.03, bx, 2.98, -0.235, brass);
    strut.rotation.z = i % 2 === 0 ? 0.72 : -0.72;
  }
  // Eckpfosten oben (kleine Aufsätze an den Balkenenden).
  for (const side of [-1, 1]) {
    addBox(hero, 'Traversenpfosten', 0.16, 0.34, 0.16, side * 7.82, 3.22, 0, graphite);
    addMesh(hero, 'Traversenknauf', new THREE.SphereGeometry(0.09, 8, 6), brass, side * 7.82, 3.44, 0);
  }

  // Sonnen-Emblem in der Mitte (strahlt wie ein Filmstudio-Zeichen).
  const crest = new THREE.Group();
  crest.name = 'Sonnenemblem';
  crest.position.set(0, 3.74, -0.06);
  hero.add(crest);
  addBox(crest, 'Emblemhalter', 0.10, 0.34, 0.10, 0, -0.30, 0.02, graphite);
  const crestFace = addMesh(crest, 'Emblemring', new THREE.TorusGeometry(0.25, 0.038, 6, 20), brass, 0, 0, 0);
  crestFace.castShadow = false;
  const crestDisc = addMesh(crest, 'Emblemscheibe', new THREE.CircleGeometry(0.21, 20), lensGlow, 0, 0, -0.012);
  crestDisc.rotation.y = Math.PI;
  crestDisc.castShadow = false;
  crestDisc.receiveShadow = false;
  for (let k = 0; k < 8; k++) {
    const ang = (k * Math.PI) / 4;
    const ray = addBox(crest, 'Emblemstrahl_' + k, 0.055, k % 2 === 0 ? 0.26 : 0.20, 0.022,
      Math.sin(ang) * 0.46, Math.cos(ang) * 0.46, -0.02, brass);
    ray.rotation.z = -ang;
    ray.castShadow = false;
  }

  // Zwei große Atelier-Scheinwerfer (Fresnel-Trommel mit Flügeltüren), leicht
  // nach unten zur Spawn-Seite geneigt.
  function addStudioLamp(lx, tilt) {
    const lamp = new THREE.Group();
    lamp.name = 'Atelierscheinwerfer';
    lamp.position.set(lx, 3.78, -0.04);
    lamp.rotation.x = tilt; // negativ → Linse schaut zur Spawn-Seite leicht nach unten
    hero.add(lamp);

    // Fuß und Joch (Y-förmiger Bügel) auf dem Traversenbalken.
    addBox(lamp, 'Lampenfuß', 0.46, 0.10, 0.40, 0, -0.50, 0.06, graphite);
    addBox(lamp, 'Jochquer', 1.10, 0.07, 0.11, 0, -0.36, 0.06, iron);
    for (const s of [-1, 1]) {
      addBox(lamp, 'Jocharm_' + s, 0.065, 0.62, 0.12, s * 0.55, -0.08, 0.06, iron);
      const bolt = addMesh(lamp, 'Jochbolzen_' + s, new THREE.CylinderGeometry(0.075, 0.075, 0.08, 10), brass, s * 0.60, 0, 0.06);
      bolt.rotation.z = Math.PI / 2;
    }
    // Trommel (Achse entlang z), Rückdeckel, Frontring.
    const drum = addMesh(lamp, 'Lampentrommel', new THREE.CylinderGeometry(0.44, 0.44, 0.52, 20), graphite, 0, 0, 0.08);
    drum.rotation.x = Math.PI / 2;
    const rear = addMesh(lamp, 'Lampenruecken', new THREE.CylinderGeometry(0.30, 0.37, 0.14, 16), iron, 0, 0, 0.41);
    rear.rotation.x = Math.PI / 2;
    const ring = addMesh(lamp, 'Frontring', new THREE.TorusGeometry(0.44, 0.05, 6, 20), brass, 0, 0, -0.185);
    ring.castShadow = false;
    // Fresnel-Linse (leuchtet) mit Stufenringen.
    const lens = addMesh(lamp, 'Fresnellinse', new THREE.CircleGeometry(0.395, 24), lensGlow, 0, 0, -0.192);
    lens.rotation.y = Math.PI;
    lens.castShadow = false;
    lens.receiveShadow = false;
    for (const r of [0.16, 0.27, 0.36]) {
      const step = addMesh(lamp, 'Fresnelstufe_' + r, new THREE.TorusGeometry(r, 0.014, 4, 18), ivory, 0, 0, -0.198);
      step.castShadow = false;
    }
    // Flügeltüren (aufgeklappt, ca. 43°).
    const open = 0.75;
    const topPivot = new THREE.Group();
    topPivot.position.set(0, 0.44, -0.20);
    topPivot.rotation.x = -open;
    lamp.add(topPivot);
    addBox(topPivot, 'Fluegel_oben', 0.82, 0.32, 0.026, 0, 0.16, 0, graphite);
    const botPivot = new THREE.Group();
    botPivot.position.set(0, -0.44, -0.20);
    botPivot.rotation.x = open;
    lamp.add(botPivot);
    addBox(botPivot, 'Fluegel_unten', 0.82, 0.32, 0.026, 0, -0.16, 0, graphite);
    for (const s of [-1, 1]) {
      const sidePivot = new THREE.Group();
      sidePivot.position.set(s * 0.44, 0, -0.20);
      sidePivot.rotation.y = s * open;
      lamp.add(sidePivot);
      addBox(sidePivot, 'Fluegel_seite_' + s, 0.32, 0.82, 0.026, s * 0.16, 0, 0, graphite);
    }
    // Tragegriff oben am Gehäuse.
    const handle = addMesh(lamp, 'Tragebuegel', new THREE.TorusGeometry(0.12, 0.022, 5, 12, Math.PI), brass, 0, 0.46, 0.10);
    handle.castShadow = false;
    return lamp;
  }
  addStudioLamp(-2.7, -0.14);
  addStudioLamp(2.7, -0.14);

  return screen;
}
