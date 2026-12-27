// Glutwerk 04 – Karten-Builder für die Industrie-Karte (Alternative zur
// Mondlandschaft, URL ?map=glutwerk). Vertrag analog window.MoonBase.build:
// { group, items, obstacles, solids, ladders, playerRadius, update } plus
// heightAt/bounds/spawns für die Kartenlogik in game.js.
//
// Achsen: Konzept x → Spiel x, Konzept y → Spiel z, Konzept z → Spiel y.
// Module (Models/js/industrie, via window.GLUTWERK_ASSETS):
//  floor-tile  4 × 4 m, Oberkante y = 0
//  wall-panel  4 × 5 m, x 0–4 nicht zentriert, Sichtseite +Z; Variante b = Tür
//  catwalk     6 m lang (x 0–6), Deck y 1,5; Variante ramp steigt 0 → 1,5
//  cover-block 2 × 1 m, Höhe 1,5 (a) / 1,0 (b)
// Layout (Konzept/Industrie-Level.md): rechteckige Hülle 96 × 64 m;
// Gießhalle x −12..+12, z −11..+11; Kranbahn Nord z +21; Kühlgang Süd z −21;
// Verteiler x ±28; Startkammern |x| 36–46, z −10..+10; Kontrollpunkt Mitte.
(function (window) {
  'use strict';

  const BOUNDS = { minX: -48, maxX: 48, minZ: -32, maxZ: 32 };

  function build(T, scene, A) {
    const group = new T.Group();
    group.name = 'Glutwerk04_Welt';
    const items = [];
    const obstacles = []; // Rover-Kollision: { x, z, r }
    const solids = [];    // Bewegung: shape cyl/box/ramp (Vertrag aus game.js)
    const ladders = [];
    const animated = [];  // Gruppen mit userData.update(dt, t)
    const playerRadius = 0.45;

    // far ist Pflicht: game.js filtert Solids vorab über die Distanz zum
    // Mittelpunkt (firstHit/supportAt nutzen s.far, sonst s.r oder 0). Ohne far
    // würden große Boxen/Rampen nur im Umkreis der Mitte geprüft (wie wueste.js:
    // halbe Diagonale der Grundfläche).
    function solidBox(cx, cz, hx, hz, top, opts) {
      const s = Object.assign({ shape: 'box', x: cx, z: cz, yaw: 0, hx: hx, hz: hz, top: top, far: Math.hypot(hx, hz) }, opts || {});
      solids.push(s);
      return s;
    }
    function solidCyl(cx, cz, r, top, opts) {
      const s = Object.assign({ shape: 'cyl', x: cx, z: cz, r: r, walkR: r, top: top, far: r }, opts || {});
      if (s.walkR > s.far) s.far = s.walkR;
      solids.push(s);
      return s;
    }
    function solidRamp(cx, cz, y0, slopeX, hx, hz, opts) {
      const s = Object.assign({ shape: 'ramp', x: cx, z: cz, yaw: 0, y0: y0, slopeX: slopeX, slopeZ: 0, hx: hx, hz: hz, far: Math.hypot(hx, hz) }, opts || {});
      solids.push(s);
      return s;
    }

    // Platzierung: builder(opts) liefert die Gruppe; Position = Ursprung des
    // Moduls, yaw dreht um Y (lokal +x = Länge, +z = Breite wie catwalk).
    function place(builder, x, z, yaw, opts) {
      const g = builder(opts || {});
      g.position.set(x, 0, z);
      if (yaw) g.rotation.y = yaw;
      group.add(g);
      return g;
    }

    // Wie place, aber mit Varianten-String ('a'/'b') – für Deko-Module, die
    // keinen options-Parameter haben. Nur x/z werden gesetzt, damit Module
    // mit eigenem y-Versatz (z. B. liegende Kabeltrommel) ihn behalten.
    function placeVariant(builder, variant, x, z, yaw) {
      const g = builder(variant);
      g.position.x = x;
      g.position.z = z;
      if (yaw) g.rotation.y = yaw;
      group.add(g);
      return g;
    }

    // --- Instanz-Merge: statische Massen-Platzierungen batchen ----------------
    // floorTile/wallPanel/catwalk bauen intern InstancedMeshes mit modul-level
    // geteilten Geometrien/Materialien. placeMerged() baut jede Variante einmal
    // als Template, liest dessen Instanzen aus und sammelt alle Platzierungen in
    // gemeinsame InstancedMeshes pro (Geometrie, Material)-Paar. Aus 384 Boden-
    // kacheln (3 × 384 = 1152 Meshes) werden so z. B. 3, aus 80 Wandsegmenten 8.
    // Module mit frischen Geometrien pro Aufruf fallen automatisch auf ihr
    // bisheriges Verhalten zurück (eine Batch pro Platzierung – nie schlechter).
    const mergeBatches = [];
    const mergeTemplates = new Map(); // builder → (argKey → { parts })
    const _mPl = new T.Matrix4(), _mIA = new T.Matrix4(), _mIB = new T.Matrix4();
    const _cTmp = new T.Color();

    function mergeRecord(geometry, material, mesh) {
      for (let i = 0; i < mergeBatches.length; i++) {
        const r = mergeBatches[i];
        if (r.geometry === geometry && r.material === material) return r;
      }
      const r = {
        geometry: geometry, material: material, matrices: [], colors: [],
        hasColor: false, castShadow: mesh.castShadow,
        receiveShadow: mesh.receiveShadow, renderOrder: mesh.renderOrder || 0,
      };
      mergeBatches.push(r);
      return r;
    }

    function placeMerged(builder, arg, x, z, yaw, tint) {
      if (typeof builder !== 'function') return;
      const aKey = arg == null ? '' : String(typeof arg === 'object' ? JSON.stringify(arg) : arg);
      let byArg = mergeTemplates.get(builder);
      if (!byArg) { byArg = new Map(); mergeTemplates.set(builder, byArg); }
      let tpl = byArg.get(aKey);
      if (!tpl) {
        const g = builder(arg);
        g.updateMatrixWorld(true);
        const parts = [];
        g.traverse(function (o) { if (o.isMesh) parts.push(o); });
        tpl = { parts: parts };
        byArg.set(aKey, tpl);
      }
      _mPl.makeRotationY(yaw || 0);
      _mPl.setPosition(x, 0, z);
      for (let p = 0; p < tpl.parts.length; p++) {
        const mesh = tpl.parts[p];
        const rec = mergeRecord(mesh.geometry, mesh.material, mesh);
        const base = mesh.matrixWorld;
        const n = mesh.isInstancedMesh ? mesh.count : 1;
        for (let k = 0; k < n; k++) {
          if (mesh.isInstancedMesh) {
            mesh.getMatrixAt(k, _mIA);
            _mIB.multiplyMatrices(_mPl, base).multiply(_mIA);
          } else {
            _mIB.multiplyMatrices(_mPl, base);
          }
          rec.matrices.push(_mIB.clone());
          let col = null;
          if (mesh.isInstancedMesh && mesh.instanceColor) {
            _cTmp.fromBufferAttribute(mesh.instanceColor, k);
            col = _cTmp.clone();
          }
          if (tint) col = col ? col.multiply(tint) : new T.Color().copy(tint);
          // Farben immer mitschreiben (Index bleibt zu Matrizen deckungsgleich);
          // ohne Farbe Weiß – instanceColor wird nur gesetzt, wenn mindestens
          // eine Instanz (oder ein Tint) eine Farbe beisteuert.
          rec.colors.push(col ? col.r : 1, col ? col.g : 1, col ? col.b : 1);
          if (col) rec.hasColor = true;
        }
      }
    }

    function flushMerged() {
      for (let b = 0; b < mergeBatches.length; b++) {
        const rec = mergeBatches[b];
        const mesh = new T.InstancedMesh(rec.geometry, rec.material, rec.matrices.length);
        for (let i = 0; i < rec.matrices.length; i++) mesh.setMatrixAt(i, rec.matrices[i]);
        if (rec.hasColor) {
          for (let i = 0; i < rec.matrices.length; i++) {
            _cTmp.setRGB(rec.colors[i * 3], rec.colors[i * 3 + 1], rec.colors[i * 3 + 2]);
            mesh.setColorAt(i, _cTmp);
          }
          if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
        }
        mesh.instanceMatrix.needsUpdate = true;
        mesh.castShadow = rec.castShadow;
        mesh.receiveShadow = rec.receiveShadow;
        mesh.renderOrder = rec.renderOrder;
        mesh.frustumCulled = false; // Instanzen über die ganze Karte verteilt
        mesh.name = 'Glutwerk_MergeBatch_' + b;
        group.add(mesh);
      }
      mergeBatches.length = 0;
    }

    // --- Hallenboden: floor-tiles 4 × 4, Oberkante y = 0 -------------------
    // Gesamtboden x −48..+48, z −32..+32 = 24 × 16 Tiles. Variante 'b' (versetzte
    // Fugen, Wetterungsmarkierung) und deterministisch gestreute, leichte
    // Per-Kachel-Tints brechen die monotone Fläche auf – ohne Unruhe zu machen.
    const _floorTint = new T.Color();
    for (let i = 0; i < 24; i++) {
      for (let j = 0; j < 16; j++) {
        const tx = -48 + 2 + i * 4;
        const tz = -32 + 2 + j * 4;
        const h = ((i * 73 + j * 149) % 97) / 97; // deterministisch, stabil
        const variant = h < 0.26 ? 'b' : 'a';
        const bright = 0.93 + 0.12 * ((i * 31 + j * 57) % 11) / 10;
        placeMerged(A.floorTile, variant, tx, tz, 0, _floorTint.setScalar(bright));
      }
    }

    // --- Hallenwände: wall-panel (x 0–4, Y 0–5, Sichtseite +Z) -------------
    // Geschlossener Perimeter ohne Durchgänge: Nord 24 + Süd 24 + Ost 16 +
    // West 16 = 80 Segmente, Variante 'a', plus passgenaue Solids. Die früheren
    // Lücken (Osthälfte der Nord-/Südwand x 0..48, Südhälfte der Ost-/Westwand
    // z 0..32, ausgelassenes Panel bei z −6, Türzonen bei z ±7 ohne Solid) sind
    // damit in Geometrie UND Kollision geschlossen. Die Startkammern-Ausgänge
    // liegen innen (|x| 36–46) und brauchen keine Wandöffnungen mehr.
    // Sichtseiten zeigen in die Arena; die Ecken überlappen senkrecht (kein
    // Z-Fighting, keine offene Kante):
    //   Nord z = −32, yaw 0   → deckt x px..px+4, Sicht +z
    //   Süd  z = +32, yaw π   → deckt x px−4..px, Sicht −z
    //   Ost  x = +48, yaw −π/2 → deckt z pz..pz+4, Sicht −x
    //   West x = −48, yaw +π/2 → deckt z pz−4..pz, Sicht +x
    for (let i = 0; i < 24; i++) {
      const px = -48 + i * 4;
      placeMerged(A.wallPanel, 'a', px, -32, 0);
      solidBox(px + 2, -32, 2, 0.2, 5, { wall: true });
    }
    for (let i = 0; i < 24; i++) {
      const px = -44 + i * 4;
      placeMerged(A.wallPanel, 'a', px, 32, Math.PI);
      solidBox(px - 2, 32, 2, 0.2, 5, { wall: true });
    }
    for (let j = 0; j < 16; j++) {
      const pz = -32 + j * 4;
      placeMerged(A.wallPanel, 'a', 48, pz, -Math.PI / 2);
      solidBox(48, pz + 2, 0.2, 2, 5, { wall: true });
    }
    for (let j = 0; j < 16; j++) {
      const pz = -28 + j * 4;
      placeMerged(A.wallPanel, 'a', -48, pz, Math.PI / 2);
      solidBox(-48, pz - 2, 0.2, 2, 5, { wall: true });
    }

    // --- Gießhalle: Kontrollpunkt (ebener Kreis 6 m, bündig) ---------------
    const ring = new T.Mesh(
      new T.RingGeometry(1.2, 3.0, 28),
      new T.MeshStandardMaterial({ color: 0x2a3d46, roughness: 0.55, metalness: 0.35, side: T.DoubleSide }),
    );
    ring.rotation.x = -Math.PI / 2;
    ring.position.set(0, 0.012, 0);
    ring.receiveShadow = true;
    group.add(ring);
    // Vier Formblöcke: zwei hohe (a) an den Hallenrändern, zwei niedrige (b)
    // näher am Ring; ≥ 2,5 m frei zum Ring (Kantenabstand 3,0 + 2,5).
    for (const [cx, cz, low] of [[-9, -7, false], [9, -7, false], [-6, 6, true], [6, 6, true]]) {
      place(A.coverBlock, cx, cz, 0, { variant: low ? 'b' : 'a' });
      solidBox(cx, cz, 1, 0.5, low ? 1.0 : 1.5, { cover: true });
      obstacles.push({ x: cx, z: cz, r: 1.2, kind: 'cover' });
    }

    // --- Kranbahn Nord (z +21): Deck y 1,5, x −12..+12 voll; Rampen |x| 12–26
    // Rampe steigt 0 → 1,5 (catwalk ramp, x 0–6): Ost rampe x 12→18? Konzept:
    // Rampen bei |x| 12–26 vom Verteiler ansteigend. Deck-Decks x −12..+12.
    for (let i = 0; i < 4; i++) {
      placeMerged(A.catwalk, 'a', -12 + i * 6, 21, 0); // Deck y 1,5, x 0–6 lokal
      solidBox(-12 + i * 6 + 3, 21, 3, 1.25, 1.5, { catwalk: true });
    }
    // Ost-Rampe: steigt von Verteiler (x 24, y 0) zur Deckhöhe (x 18, y 1,5):
    // Modul steigt lokal 0 → 1,5 in +x; rotation π spiegelt → fällt in +x.
    // Rampe an x 12–18 (rotation 0: steigt 0→1,5 von x 12 nach 18).
    // (Mesh bleibt bewusst Variante 'a': die Solid-Rampe darunter ist flächig
    // tiefer gelegt als das Deck – siehe offener Punkt im Bericht.)
    placeMerged(A.catwalk, 'a', 12, 21, 0);
    solidRamp(15, 21, 0, 1.5 / 6, 3, 1.25, { catwalk: true });
    // West-Rampe: steigt von x −24 (y 0) zu x −18 (y 1,5): rotation π.
    placeMerged(A.catwalk, 'a', -18, 21, Math.PI);
    solidRamp(-15, 21, 0, -1.5 / 6, 3, 1.25, { catwalk: true });
    // Deck-Ausläufe bis zu den Rampenfüßen (x 18–24 und −24..−18, y 0): ebene
    // Laufsteg-Decks mit Rampe darunter? Konzept: Rampen |x| 12–26, Deck nur
    // x −12..+12. Zwischen Rampe und Verteiler (x 24–26) bleibt Boden y 0.

    // --- Kühlgang Süd (z −21): Rampen |x| 12–24 fallen zur Mitte -----------
    // Deck-Achse z −21; Rampen bei x 12–18 (Ost) und −18..−12 (West) fallen
    // von 1,5 (Verteilerseite? nein: zur Mitte) → hier: Rampe Ost fällt von
    // x 18 (y 1,5) zu x 12 (y 0)? Konzept: „fallen zur Mitte hin ab", also
    // hoch am Rand (x 24) runter zur Mitte (x 12). Modul rampe steigt lokal
    // 0→1,5; rotation π macht daraus Fallen in +x → position x 12 (Länge bis 18).
    placeMerged(A.catwalk, 'a', 12, -21, Math.PI);
    solidRamp(15, -21, 0, -1.5 / 6, 3, 1.25, { catwalk: true });
    placeMerged(A.catwalk, 'a', -18, -21, 0);
    solidRamp(-15, -21, 0, 1.5 / 6, 3, 1.25, { catwalk: true });
    // Ebener Gang zwischen den Rampen (x −12..+12, z −21, y 0): zwei Decks?
    // Konzept: Kühlgang mittlerer Gang auf z = −2,4 — als tiefer Gang nicht
    // abbildbar ohne Aushub; hier ebener Gang auf y 0 mit Deck-Kante.
    for (let i = 0; i < 4; i++) {
      placeMerged(A.catwalk, 'a', -12 + i * 6, -21, 0);
      solidBox(-12 + i * 6 + 3, -21, 3, 1.25, 1.5, { catwalk: true });
    }

    // --- Verteiler x ±28: 6 m Quergang auf y 0, z −23..+23 ------------------
    // (Boden ist durch floor-tiles abgedeckt; Markierungen + Deckung setzen.)
    for (const side of [1, -1]) {
      place(A.floorMarker, side * 28, 0, 0);
      place(A.floorMarker, side * 28, -14, 0);
      place(A.floorMarker, side * 28, 14, 0);
      // Wandversatz in den Mittelgängen (x ±8 bis Halle): kurze Panels.
      placeMerged(A.wallPanel, 'a', side * 8, -14, 0);
      solidBox(side * 8 + 2, -14, 2, 0.2, 5, { wall: true });
    }

    // --- Startkammern |x| 36–46, z −10..+10: zwei 3-m-Ausgänge bei z ±7 ----
    // (Boden durch Tiles abgedeckt; Container als Kammer-Deko.)
    for (const side of [1, -1]) {
      place(A.container, side * 41, side > 0 ? -9 : 9, 0);
      solidBox(side * 41, side > 0 ? -9 : 9, 5, 1.2, 2.6, { container: true });
      obstacles.push({ x: side * 41, z: side > 0 ? -9 : 9, r: 5.2, kind: 'container' });
    }

    // --- Deko: Tanks, Kamin, Portalkran, Sprungpodeste, Glutrinnen ----------
    for (const side of [1, -1]) {
      const g = place(A.tank, side * 30, side > 0 ? -14 : 14, 0);
      solidCyl(side * 30, side > 0 ? -14 : 14, 2.5, 8.9, { tank: true });
      obstacles.push({ x: side * 30, z: side > 0 ? -14 : 14, r: 2.6, kind: 'tank' });
      // Leiter auf +Z (ladderZ 2,68): Aufstieg zum Tankdach (8,9).
      ladders.push({
        group: g, kind: 'tank',
        localX: 0, localZ: 2.68,
        deckLocalX: 0, deckLocalZ: 0,
        deckTop: 8.9, deckTopY: 8.9,
        zoneX: 1.2, zoneZMin: 1.2, zoneZMax: 3.6,
      });
    }
    // Abgaskamin (Schaft r ≈1,5, Höhe ~14) außerhalb der Laufwege: Nähe Mitte Süd.
    place(A.smokestack, 0, -26, 0);
    solidCyl(0, -26, 1.6, 14, { smokestack: true, walk: false });
    obstacles.push({ x: 0, z: -26, r: 1.7, kind: 'smokestack' });
    // Portalkran (einzige Asset mit userData.colliders): über dem Kühlgang.
    const crane = place(A.gantryCrane, 0, -21, 0);
    for (const c of (crane.userData.colliders || [])) {
      const cx = c.center[0], cy = c.center[1], cz = c.center[2];
      const sx = c.size[0], sy = c.size[1], sz = c.size[2];
      solidBox(cx, cz, sx / 2, sz / 2, cy + sy / 2, { crane: true, walk: !!c.walkable });
    }
    // Sprungpodeste (Standfläche y 0,40): Abkürzung zur oberen Ebene, Nähe Halle.
    for (const side of [1, -1]) {
      place(A.jumpPad, side * 18, 0, 0);
      solidCyl(side * 18, 0, 1.6, 0.4, { jumpPad: true });
    }
    // Glutrinnen (8 × 3 m, Rahmenoberkante y 0,60): tiefe Hallenzone markieren.
    for (const side of [1, -1]) {
      place(A.glowTrench, side * 24, side > 0 ? -9 : 9, 0);
      solidBox(side * 24, side > 0 ? -9 : 9, 4, 1.5, 0.6, { trench: true });
    }

    // --- Interaktion: Radarstation + Lasermodule -----------------------------
    const radar = place(A.radarConsole, 0, 14, 0);
    solidBox(0, 14, 0.7, 0.4, 1.6, { radar: true });
    obstacles.push({ x: 0, z: 14, r: 0.9, kind: 'radar' });
    items.push({
      kind: 'structure', group: radar, label: 'Radarstation',
      prompt: 'E · Radarstation aktivieren (Laser-Fenster öffnen)',
      radius: 2.2,
    });
    // Laser: Sender/Empfänger rahmen den gesperrten Durchgang (x ±24, z 0).
    place(A.laserEmitter, -24, 0, Math.PI / 2); // Strahl lokal +Z → nach Osten
    solidBox(-24, 0, 0.35, 0.35, 2.4, { laser: true });
    place(A.laserEmitter, 24, 0, -Math.PI / 2, { variant: 'b' });
    solidBox(24, 0, 0.35, 0.35, 2.4, { laser: true });

    // --- Laser-Barriere: Sperrlinie zwischen den Sendern (x −24..+24, z 0) ---
    // Optische Achse der Module liegt auf y = 1,6; der Vorhang reicht bis an die
    // Decke (top 5, wie die Hallenwände) — ein normaler Sprung (ca. 1,2 m) und
    // auch der Boost-Sprung (~2,9 m) kommen nicht über den Strahl hinaus.
    // Solide Kollision läuft über game.js (solids = world.solids), die game.js-
    // Seite schaltet das Solid über s.enabled (an/aus).
    const beamSolid = solidBox(0, 0, 24, 0.32, 5, { laserBeam: true });
    const beamGroup = new T.Group();
    beamGroup.name = 'Glutwerk_Laserbarriere';
    const beamCoreMat = new T.MeshBasicMaterial({
      color: 0xfff2d8, transparent: true, opacity: 0.95,
      blending: T.AdditiveBlending, depthWrite: false, fog: false,
    });
    const beamGlowMat = new T.MeshBasicMaterial({
      color: 0xff8a4a, transparent: true, opacity: 0.34,
      blending: T.AdditiveBlending, depthWrite: false, fog: false,
    });
    const beamCore = new T.Mesh(new T.BoxGeometry(48, 0.14, 0.14), beamCoreMat);
    beamCore.position.set(0, 1.6, 0);
    beamCore.renderOrder = 18;
    const beamGlow = new T.Mesh(new T.BoxGeometry(48, 0.44, 0.44), beamGlowMat);
    beamGlow.position.set(0, 1.6, 0);
    beamGlow.renderOrder = 17;
    beamGroup.add(beamCore, beamGlow);
    // Schwebende Teilchen im Strahl (Additive-Punkte, pulsieren).
    const moteCount = 90;
    const motePos = new Float32Array(moteCount * 3);
    for (let i = 0; i < moteCount; i++) {
      motePos[i * 3] = -23.4 + Math.random() * 46.8;
      motePos[i * 3 + 1] = 1.6 + (Math.random() - 0.5) * 0.5;
      motePos[i * 3 + 2] = (Math.random() - 0.5) * 0.5;
    }
    const moteGeo = new T.BufferGeometry();
    moteGeo.setAttribute('position', new T.BufferAttribute(motePos, 3));
    const moteMat = new T.PointsMaterial({
      color: 0xffc98a, size: 0.09, transparent: true, opacity: 0.8,
      blending: T.AdditiveBlending, depthWrite: false, fog: false, sizeAttenuation: true,
    });
    const motes = new T.Points(moteGeo, moteMat);
    motes.renderOrder = 19;
    beamGroup.add(motes);
    group.add(beamGroup);
    animated.push({
      userData: {
        update: function (dt, elapsed) {
          const on = beamSolid.enabled !== false;
          const pulse = 0.5 + 0.5 * Math.sin(elapsed * 2.6);
          const k = on ? 1 : 0; // Ziel-Helligkeit (an/aus), weich über den Zustand
          beamGroup.userData.k = (beamGroup.userData.k == null ? 1 : beamGroup.userData.k);
          beamGroup.userData.k += ((on ? 1 : 0) - beamGroup.userData.k) * Math.min(1, dt * 6);
          const kk = beamGroup.userData.k;
          beamCoreMat.opacity = 0.95 * kk * (0.72 + 0.28 * pulse);
          beamGlowMat.opacity = 0.34 * kk * (0.6 + 0.4 * pulse);
          moteMat.opacity = 0.8 * kk;
          beamCore.scale.set(1, 0.85 + 0.3 * pulse, 0.85 + 0.3 * pulse);
          beamGlow.scale.set(1, 0.8 + 0.45 * pulse, 0.8 + 0.45 * pulse);
          motes.rotation.y = elapsed * 0.06;
          beamGroup.visible = kk > 0.02;
        },
      },
    });

    // --- Wegmarkierungen (keine Kollision) ----------------------------------
    place(A.floorMarker, -20, 0, 0);
    place(A.floorMarker, 20, 0, 0);
    place(A.floorMarker, 0, -14, 0);
    place(A.floorMarker, 0, 14, 0);

    // --- Hero: Gussplatz in der Gießhalle (kollisionsfrei, nur Mitte) --------
    // Gusspfanne auf Rostplatte mit Gussrinne, flankiert von zwei Glutkübeln.
    // Der Rost liegt flach (0,08 m) und stört keine Sprünge; Pfanne/Rinne
    // stehen zwischen den Deckungen, Laufwege zum Kontrollring bleiben frei.
    const hero = new T.Group();
    hero.name = 'Glutwerk_Gussplatz';
    hero.position.set(0, 0, -4.5);
    group.add(hero);
    const grate = A.meshGrate('a');
    grate.position.set(0, 0.012, 0);
    hero.add(grate);
    const crucible = A.meltCrucible('a');
    crucible.position.set(0, 0.08, -0.3);
    hero.add(crucible);
    const channel = A.moltenChannel('a');
    channel.position.set(0, 0.08, 2.2);
    hero.add(channel);
    for (const side of [-1, 1]) {
      const basket = A.emberBasket('a');
      basket.position.set(side * 2.6, 0.08, 1.4);
      basket.rotation.y = side * 0.5;
      hero.add(basket);
    }
    // Leichtes Pulsieren der Schmelze (nur Emissive, kein Licht).
    const crucibleMats = [];
    crucible.traverse((o) => {
      if (o.isMesh && o.material && o.material.emissive && o.material.emissiveIntensity > 1) {
        crucibleMats.push(o.material);
      }
    });
    animated.push({
      userData: {
        update: function (dt, elapsed) {
          const k = 0.9 + 0.18 * Math.sin(elapsed * 2.2) + 0.07 * Math.sin(elapsed * 5.3);
          for (let i = 0; i < crucibleMats.length; i++) {
            crucibleMats[i].emissiveIntensity = 1.15 * k;
          }
        },
      },
    });

    // --- Set-Dressing: geclusterte Versorgungszonen (keine Kollision) --------
    // 70/30-Regel: Cluster an den Wegen (Verteiler x ±28), an den Kammern-
    // Ausgängen und am Kühlgang; die Mitte bleibt dem Gussplatz überlassen.
    const deco = [
      // Werkstatt-Ecke West-Verteiler (Blick von Rampen/Kranbahn)
      ['toolBench', 'a', -27.5, -17.5, Math.PI / 2],
      ['wallShelf', 'a', -31.4, -15, -Math.PI / 2],
      ['barrel', 'a', -26.4, -19.6, 0.3],
      ['barrel', 'b', -25.6, -20.5, -0.2],
      ['crateStack', 'a', -30.5, -19.8, 0.15],
      // Werkstatt-Ecke Ost-Verteiler (Spiegel, andere Varianten)
      ['toolBench', 'b', 27.5, 17.5, -Math.PI / 2],
      ['wallShelf', 'b', 31.4, 15, Math.PI / 2],
      ['valveNode', 'a', 26.6, 19.8, 0],
      ['crateStack', 'b', 30.6, 19.9, -0.1],
      // Kranbahn-Kopf Ost: Wartungsnische an der Rampe
      ['fanUnit', 'a', 25.5, 24.3, -Math.PI / 2],
      ['cableDrum', 'a', 28.2, 23.4, 0.5],
      ['safetyPylon', 'a', 24.2, 22.6, 0],
      // Kranbahn-Kopf West (Variante b, liegende Trommel)
      ['fanUnit', 'b', -25.5, -24.3, Math.PI / 2],
      ['cableDrum', 'b', -28.4, 23.6, -0.4],
      ['safetyPylon', 'b', -24.2, -22.6, 0.6],
      // Kammer-Ausgänge: Kisten und Fässer als „Bereitstellung"
      ['crateStack', 'a', 36.5, 11.8, 0.35],
      ['barrel', 'b', 38.4, 12.4, 0.8],
      ['cableDrum', 'a', -36.6, -11.9, 2.2],
      ['barrel', 'a', -38.6, -12.6, -0.5],
      // Kühlgang-Mitte: Ventil- und Formsand-Zone
      ['valveNode', 'b', 5.5, -24.6, 0],
      ['moldRack', 'a', -6.5, -25.2, 0],
      ['moldRack', 'b', -9.3, -25.2, 0],
      ['barrel', 'a', -3.2, -25.6, 0.9],
      // Nordsaite: Formenregal + Kübel an der Wand (Hintergrund-Deko)
      ['moldRack', 'a', 12.5, 29.6, Math.PI],
      ['wallShelf', 'b', 18.6, 31.4, Math.PI],
      ['emberBasket', 'b', 8.9, 29.9, 0],
      ['wallShelf', 'a', -18.6, 31.4, Math.PI],
      ['emberBasket', 'b', -12.5, 29.8, 0.4],
      ['safetyPylon', 'a', -8.2, 30.2, -0.3],
    ];
    for (const [name, variant, x, z, yaw] of deco) {
      const builder = A[name];
      if (!builder) continue;
      placeVariant(builder, variant, x, z, yaw);
    }
    // Schlackenkegel an Kanten und Gräben (klein, kollisionsfrei, geclustert)
    for (const [x, z, v, s] of [
      [-22.8, -12.4, 'a', 1.0], [-21.4, -13.6, 'b', 0.8], [22.6, 12.6, 'b', 1.05],
      [21.2, 13.8, 'a', 0.75], [-44.6, -26.8, 'a', 1.2], [-43.2, -28.2, 'b', 0.9],
      [44.4, 26.6, 'b', 1.15], [43.0, 28.0, 'a', 0.85], [15.8, -18.2, 'a', 0.7],
      [-15.6, 18.4, 'b', 0.7],
    ]) {
      const heap = placeVariant(A.slagHeap, v, x, z, (x + z) % 1.3);
      heap.scale.setScalar(s);
    }
    // Gitterroste als Abdeckplatten neben den Gräben (flach, begehbar-optisch)
    for (const [x, z, yaw] of [[-19.6, -9, 0.1], [19.6, 9, -0.12], [10.2, 22.4, 0.05], [-10.2, -22.4, 0.2]]) {
      const gr = placeVariant(A.meshGrate, 'b', x, z, yaw);
      gr.position.y = 0.012;
    }

    // --- Glutpartikel: Funken über Gussplatz und Gräben (sparsam) ------------
    const sparkCount = 70;
    const sparkPos = new Float32Array(sparkCount * 3);
    const sparkVel = new Float32Array(sparkCount);
    function resetSpark(i, t) {
      // Quelle: Gusspfanne (0, −4,5) oder Gräben (x ±24, z ±9)
      const fromCrucible = i % 3 !== 2;
      if (fromCrucible) {
        sparkPos[i * 3] = (Math.random() - 0.5) * 1.4;
        sparkPos[i * 3 + 1] = 1.2 + Math.random() * 0.2;
        sparkPos[i * 3 + 2] = -4.5 + (Math.random() - 0.5) * 1.4;
      } else {
        const east = i % 2 === 0;
        sparkPos[i * 3] = (east ? 1 : -1) * 24 + (Math.random() - 0.5) * 7;
        sparkPos[i * 3 + 1] = 0.35 + Math.random() * 0.2;
        sparkPos[i * 3 + 2] = (east ? -9 : 9) + (Math.random() - 0.5) * 2.6;
      }
      sparkVel[i] = t;
    }
    for (let i = 0; i < sparkCount; i++) resetSpark(i, Math.random() * 2.4);
    const sparkGeo = new T.BufferGeometry();
    sparkGeo.setAttribute('position', new T.BufferAttribute(sparkPos, 3));
    const sparkMat = new T.PointsMaterial({
      color: 0xffb36b, size: 0.06, transparent: true, opacity: 0.85,
      blending: T.AdditiveBlending, depthWrite: false, fog: false, sizeAttenuation: true,
    });
    const sparks = new T.Points(sparkGeo, sparkMat);
    sparks.renderOrder = 19;
    sparks.frustumCulled = false;
    group.add(sparks);
    animated.push({
      userData: {
        update: function (dt, elapsed) {
          for (let i = 0; i < sparkCount; i++) {
            sparkVel[i] += dt;
            const age = sparkVel[i];
            if (age > 2.4) { resetSpark(i, 0); continue; }
            // Aufstieg mit leichtem Drift, Fade über drei Phasen
            sparkPos[i * 3 + 1] += dt * (0.9 - age * 0.3);
            sparkPos[i * 3] += Math.sin(elapsed * 1.7 + i) * dt * 0.12;
            sparkPos[i * 3 + 2] += Math.cos(elapsed * 1.3 + i * 0.7) * dt * 0.1;
          }
          sparkGeo.attributes.position.needsUpdate = true;
          sparkMat.opacity = 0.85;
        },
      },
    });

    // --- Ambient: dezentes Glutknistern am Gussplatz --------------------------
    // GC.Sound 'ember' periodisch, sehr leise; nur wenn Audio freigeschaltet
    // ist (unlock passiert durch Spielerinteraktion in game.js).
    let emberTimer = 3.5;
    animated.push({
      userData: {
        update: function (dt) {
          emberTimer -= dt;
          if (emberTimer <= 0) {
            emberTimer = 5.5 + Math.random() * 4.5;
            if (window.GC && window.GC.Sound) {
              try { window.GC.Sound.play('ember', 0.18); } catch (e) { /* optional */ }
            }
          }
        },
      },
    });

    // --- Horizont: warmer Glut-Dunst statt schwarzer Leere -------------------
    // Nebel, Himmel und Fernkulisse laufen in EINER Dunstfarbe zusammen; der
    // Kartenrand löst sich damit nicht mehr scharf gegen das Nichts ab. Die
    // dunkle Boden-Schürze unterhalb y = 0 trägt den Boden über die Kante
    // hinaus, die Silhouetten-Ring im Dunst gibt Ferne ohne neue Lichter.
    const HORIZON = 0x23150f; // warmes Glut-Braun (Dämmerung über der Halle)
    try {
      if (scene.fog && scene.fog.isFogExp2) {
        scene.fog.color.setHex(HORIZON);
        scene.fog.density = 0.0085;
      } else {
        scene.fog = new T.FogExp2(HORIZON, 0.0085);
      }
      scene.background = new T.Color(HORIZON);
    } catch (e) { /* Szene evtl. noch nicht gesetzt */ }

    const skirt = new T.Mesh(
      new T.PlaneGeometry(560, 560),
      new T.MeshStandardMaterial({ color: 0x171310, roughness: 1, metalness: 0 }),
    );
    skirt.rotation.x = -Math.PI / 2;
    skirt.position.y = -0.09; // knapp unter dem Hallenboden (kein Z-Fighting)
    group.add(skirt);

    // Fernkulisse: dunkle Industriesilhouetten im Ring r ≈ 98–150, im Dunst
    // fast aufgelöst; alle 12. Baukörper ein hoher Schornstein-Akzent.
    const skylineN = 48;
    const skyline = new T.InstancedMesh(
      new T.BoxGeometry(1, 1, 1),
      new T.MeshStandardMaterial({ color: 0x0d0a09, roughness: 1, metalness: 0 }),
      skylineN,
    );
    const _skyM = new T.Matrix4();
    for (let i = 0; i < skylineN; i++) {
      const a = (i / skylineN) * Math.PI * 2 + ((i * 29) % 13) * 0.011;
      const r = 98 + ((i * 53) % 51);
      let w = 10 + ((i * 37) % 23);
      let h = 9 + ((i * 71) % 34);
      let d = 8 + ((i * 19) % 15);
      if (i % 12 === 3) { w = 3.5; d = 3.5; h = 36 + ((i * 13) % 17); } // Schornstein
      _skyM.makeScale(w, h, d);
      _skyM.setPosition(Math.cos(a) * r, h / 2 - 0.1, Math.sin(a) * r);
      skyline.setMatrixAt(i, _skyM);
    }
    skyline.instanceMatrix.needsUpdate = true;
    skyline.frustumCulled = false;
    group.add(skyline);

    flushMerged();
    scene.add(group);

    // Rim-Light: Glutwerk 04 bekommt den orange-roten Fresnel-Ton (Preset in
    // Models/js/atmos.js). Bewusst hier verdrahtet und nicht in game.js, damit
    // die Karten-Einstellung unabhängig vom laufenden DGX-Einbau ist.
    // Kein Bodennebel (siehe game.js: Glutwerk hat keinen MoonTerrain-Fog).
    if (window.GCAtmos) {
      try {
        window.GCAtmos.setMapRim('glutwerk');
        window.GCAtmos.applyRimToScene(scene);
        window.GCAtmos.autoAttach(scene, 2500);
      } catch (e) { console.warn('[Glutwerk] Rim fehlgeschlagen:', e); }
    }

    // Spawns nach Konzept: West x −43/−40, Ost +43/+40, je z −5/0/+5, Blick zur Mitte.
    const spawns = [];
    for (const sx of [-43, -40, 43, 40]) {
      for (const sz of [-5, 0, 5]) {
        spawns.push({ x: sx, z: sz, yaw: sx < 0 ? Math.PI / 2 : -Math.PI / 2 });
      }
    }

    function heightAt(x, z) { return 0; } // ebene Karte; Laufstege via solids

    function update(dt, elapsed) {
      for (let i = 0; i < animated.length; i++) animated[i].userData.update(dt, elapsed);
    }

    return {
      group: group, items: items, obstacles: obstacles, solids: solids,
      ladders: ladders, playerRadius: playerRadius, update: update,
      heightAt: heightAt, bounds: BOUNDS, spawns: spawns,
    };
  }

  window.Glutwerk = { build: build, BOUNDS: BOUNDS };

  // Rim-Ton dieser Seite auf Orange-Rot setzen, sobald sie als Glutwerk 04
  // lädt (?map=glutwerk). Läuft beim Script-Load (glutwerk.js wird von
  // index.html immer geladen, auch ohne Glutwerk-Karte — deshalb hier die
  // URL-Prüfung). Die Scene kommt aus game.js (window.MoonGame.scene); da
  // glutwerk.js vor game.js lädt, wird kurz gepollt. Die Mondlandschaft
  // (ohne ?map) bleibt beim teal-Preset und ist nicht betroffen.
  (function () {
    if (!/([?&])map=glutwerk\b/i.test(location.search)) return;
    function apply() {
      if (!window.GCAtmos) return false;
      window.GCAtmos.setMapRim('glutwerk');
      var g = window.MoonGame;
      if (g && g.scene) {
        window.GCAtmos.applyRimToScene(g.scene);
        window.GCAtmos.autoAttach(g.scene, 2500);
        return true;
      }
      return false;
    }
    var tries = 0;
    var timer = setInterval(function () {
      if (apply() || ++tries > 400) clearInterval(timer);
    }, 50);
  })();
})(window);