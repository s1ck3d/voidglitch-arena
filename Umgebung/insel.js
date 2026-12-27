// Insel-Dschungel (Level 4 · „Korallensaum“) – Karten-Builder, URL ?map=insel.
// Vertrag analog window.Glutwerk.build / window.Wueste.build:
// { group, items, obstacles, solids, ladders, playerRadius, update,
//   heightAt, bounds, spawns }.
//
// Achsen: Konzept X → Spiel x, Konzept Z → Spiel z, Konzept y → Spiel y.
// Module (Models/js/insel, via window.INSEL_ASSETS aus insel-assets.bundle.js):
//  sandTile       BodenKachel('a'|'b', {x, z, uferEckstuecke}) – Kachel 4 × 4,
//                 Oberkante y = 0; Variante 'b' folgt der Inselkontur
//                 (Nasssaum, Gras-/Sandton), 'a' ist eine ebene Sandkachel.
//  shoreCorner    UferEckstueck('a'|'b') – Küstenband über Bogenabschnitten
//                 der Kontur (a: Ostbucht, b: Basaltkap), Selbstplatzierung
//                 über userData.placement [x, −0,25, z].
//  jungleFloor    Dschungelboden('a'|'b') – 4 × 4 Laubstreu, Oberkante y = 0.
//  pathSection    Pfadabschnitt – Planmodus: createPfadAbschnitt({plan: true,
//                 weg: 'kueste'|'dschungel', von, bis, uferkontur}); die Gruppe
//                 positioniert sich selbst auf den Arc-Length-Mittelpunkt.
//  waterSurface   Wasserfläche('a'|'b') – 128 × 128 bei y = −0,12,
//                 userData.update(t), userData.setKuestenkontur([x,z]…).
//  foamStrip      Schaumstreifen('a'|'b') – gebogene Schaumbänder an der
//                 Kontur (a: Nordstrand, b: Ostlagune), Selbstplatzierung.
//  palm           Kokospalme('a'|'b'), statisch, 3,5 × 5,5 × 3,5
//  jungleTree     Dschungelbaum('a'…), userData.update(t), 5 × 7 × 5
//  fern           Farnbüschel('a'…), userData.update(t), 1,4 × 0,8 × 1,4
//  bush           Buschgruppe('a'|'b', userData.footprintRadius)
//  basaltRock     BasaltFelsgruppe('a'|'b'), statisch (a: flach, b: Kap)
//  driftwood      Treibholzstamm('a'…), statisch, 2,5 × 0,4 × 0,65 entlang X
//  stoneArch      Steinbogen('a'…), userData.update(t), Bogen entlang X
//  ruinWall       Ruinenmauer('a'|'b'), statisch, 3 × 1,1 × 0,65 entlang X
//  uferkontur     createInselUferkontur() – geschlossene THREE-Kurve der
//                 Wasserlinie (Fläche 2.560 m²), gemeinsam mit den Bausteinen.
//
// Layout (Konzept/Insel-Dschungel-Nacharbeit.md): organische Insel ca. 64 × 56 m
// (2.560 m², Umriss 28 Stützpunkte), Wasserfläche 128 × 128 bei y = −0,12.
// Zwei geschwungene Pfade: Küstenrunde (2,3 m, Ringschluss) und Dschungelpfad
// (1,7 m, Nordkappe → Ruine → Südrunde). Landmarken/Spawns: Weststrand (−24,7),
// Nordkappe (1,−21), Ostlagune (23,10), Basaltkap (28,17), Dschungelruine (3,3).
(function (window) {
  'use strict';

  const BOUNDS = { minX: -32, maxX: 32, minZ: -28, maxZ: 28 };
  const MAP_ID = 'insel';
  const LEVEL = 4;
  const PLAYER_RADIUS = 0.45;

  const LOBBY_ENTRY = {
    id: MAP_ID,
    param: 'map=' + MAP_ID,
    level: LEVEL,
    title: 'Insel-Dschungel',
    subtitle: 'Korallensaum',
    size: '64 × 56 m',
    spawns: 8,
  };

  // Punkt-in-Polygon (Ray-Casting) für die Kontur in [x, z].
  function pointInPolygon(px, pz, poly) {
    let inside = false;
    for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
      const [ax, az] = poly[j];
      const [bx, bz] = poly[i];
      if ((az > pz) !== (bz > pz) && px < (bx - ax) * (pz - az) / (bz - az) + ax) {
        inside = !inside;
      }
    }
    return inside;
  }

  // Signed distanz: positiv landeinwärts, negativ ins Wasser.
  function signedDistToPolygon(px, pz, poly) {
    let best = Infinity;
    for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
      const [ax, az] = poly[j];
      const [bx, bz] = poly[i];
      const dx = bx - ax;
      const dz = bz - az;
      const q = dx * dx + dz * dz;
      const t = q > 0 ? Math.max(0, Math.min(1, ((px - ax) * dx + (pz - az) * dz) / q)) : 0;
      const ex = px - ax - t * dx;
      const ez = pz - az - t * dz;
      best = Math.min(best, Math.sqrt(ex * ex + ez * ez));
    }
    return pointInPolygon(px, pz, poly) ? best : -best;
  }

  function build(T, scene, A) {
    // Licht: bewusst KEIN tuneLights. Test im Kopf-Browser zeigte, dass das
    // Abstimmen der game.js-Lichter (Hemisphere 0xcfe8ff/0x2a3d46, Sonne 2.9,
    // Fill 1.0 – dort bereits sorgfältig kommentiert) die Baumkronen zu schwarzen
    // Silhouetten machte; die Originalwerte liefern das bessere Tropenlicht.
    // Atmosphäre kommt hier stattdessen aus Himmel + FogExp2 + Bodennebel
    // + Lagunenglitzer + Insekten (siehe unten).

    const group = new T.Group();
    group.name = 'InselDschungel_Welt';
    const items = [];
    const obstacles = []; // Rover-Kollision: { x, z, r }
    const solids = [];    // Bewegung: shape cyl/box/ramp (Vertrag aus game.js)
    const ladders = [];
    const animated = [];  // Gruppen mit userData.update(t)

    // far ist Pflicht (wie glutwerk.js): game.js filtert Solids vorab über die
    // Distanz zum Mittelpunkt (firstHit/supportAt nutzen s.far, sonst s.r oder 0).
    function solidBox(cx, cz, hx, hz, top, opts) {
      const s = Object.assign({ shape: 'box', x: cx, z: cz, yaw: 0, hx: hx, hz: hz, top: top, far: Math.hypot(hx, hz) }, opts || {});
      solids.push(s);
      return s;
    }
    function solidCyl(cx, cz, r, top, opts) {
      const s = Object.assign({ shape: 'cyl', x: cx, z: cz, r: r, walkR: r, top: top, far: r }, opts || {});
      solids.push(s);
      return s;
    }

    // Platzierung: builder(...) liefert die Gruppe; Position = Ursprung des Moduls.
    function place(builder, x, z, yaw, ...args) {
      const g = builder(...args);
      g.position.set(x, 0, z);
      if (yaw) g.rotation.y = yaw;
      group.add(g);
      if (g.userData && g.userData.update) animated.push(g);
      return g;
    }

    // Gemeinsame Inselkontur (Wasserlinie): geschlossene, flächennahe Kurve.
    const konturBuilder = A.uferkontur
      || (window.INSEL_UFER && window.INSEL_UFER.createInselUferkontur);
    if (typeof konturBuilder !== 'function') {
      throw new Error('Insel: createInselUferkontur fehlt (INSEL_ASSETS.uferkontur).');
    }
    const kontur = konturBuilder();
    const konturPunkte = [];
    for (let i = 0; i < 512; i++) {
      const p = kontur.getPoint(i / 512);
      konturPunkte.push([p.x, p.z]);
    }

    // --- Wasserfläche (128 × 128, y = −0,12): Flachwasser folgt der Küste ----
    const water = place(A.waterSurface, 0, 0, 0, 'a');
    water.position.y = 0; // Das Modul setzt die Wassertiefe selbst (y = −0,12).
    if (water.userData.setKuestenkontur) {
      water.userData.setKuestenkontur(konturPunkte);
    }

    // --- Inselboden: 4-m-Raster über die ganze Insel --------------------------
    // Kacheln, deren Fläche die Kontur schneidet, bekommen die konturfolgende
    // Sandkachel (Nasssaum + Gras transition); tieferes Landesinnere wird zum
    // Dschungelboden. Die Ufer-Eckstücke (Ostbucht 'a', Basaltkap 'b') ersetzen
    // die Küstenbänder ihrer Abschnitte; das Innere bleibt über die Kacheln.
    const UFER_ECKSTUECKE = ['a', 'b'];
    let kachelSand = 0;
    let kachelDschungel = 0;
    for (let cx = -32; cx <= 32; cx += 4) {
      for (let cz = -28; cz <= 28; cz += 4) {
        const ecke = pointInPolygon(cx, cz, konturPunkte)
          || pointInPolygon(cx - 2, cz - 2, konturPunkte)
          || pointInPolygon(cx + 2, cz - 2, konturPunkte)
          || pointInPolygon(cx - 2, cz + 2, konturPunkte)
          || pointInPolygon(cx + 2, cz + 2, konturPunkte);
        if (!ecke) continue;

        const dist = signedDistToPolygon(cx, cz, konturPunkte);
        if (dist < 6.5) {
          // Sandkachel: Nasssaum und Gras transition laufen über die Kontur.
          place(A.sandTile, cx, cz, 0, 'b', { x: cx, z: cz, uferEckstuecke: UFER_ECKSTUECKE });
          kachelSand++;
        } else {
          // Vollständige Blattstreu-Decke ('a'): das Innere wird so zu einer
          // geschlossenen, gleichmäßigen Dschungelfläche ohne Schachbrettmuster.
          place(A.jungleFloor, cx, cz, 0, 'a');
          kachelDschungel++;
        }
      }
    }

    // --- Ufer-Eckstücke: Ostbucht und Basaltkap folgen der Kontur -------------
    for (const v of UFER_ECKSTUECKE) {
      const g = A.shoreCorner(v);
      if (g.userData.placement) g.position.fromArray(g.userData.placement);
      group.add(g);
    }

    // --- Schaumstreifen: Nordstrand ('a') und Ostlagune ('b') -----------------
    for (const v of ['a', 'b']) {
      const g = A.foamStrip(v); // Selbstplatzierung an der Kontur (y = −0,12).
      // Die Wasserfläche liegt mit ihrer Mesh-Ebene auf y = 0 und deckt das
      // Schaumband sonst vollständig ab; wenige Zentimeter darüber bleibt es
      // als weiße Kante an der Wasserline sichtbar.
      g.position.y = 0.06;
      // Das Band der Variante ist von oben gesehen fehlgewickelt (Winding nach
      // unten); mit FrontSide unsichtbar. DoubleSide macht es trotzdem sichtbar.
      g.traverse((o) => {
        if (o.isMesh && o.material) {
          o.material.side = THREE.DoubleSide;
          o.material.needsUpdate = true;
          // Die Alphamaske des Schaums liegt naturgemäß dünn (Spitzenwerte um
          // 0,2); ohne Verstärkung ist das Band von oben kaum zu erkennen.
          const u = o.material.uniforms;
          if (u && u.uDeckkraft) u.uDeckkraft.value = 3.4;
        }
      });
      group.add(g);
      if (g.userData.update) animated.push(g);
    }

    // --- Pfade: geschwungene Bänder aus der gemeinsamen Routenkurve -----------
    // Küstenrunde (2,3 m): geschlossener Ring, ein durchgehender Abschnitt.
    // Dschungelpfad (1,7 m): Nordkappe → Ruine → Südrunde, Enden weich auslaufend.
    const PATH_Y = 0.01;
    function planPfad(weg) {
      const g = A.pathSection({ plan: true, weg: weg, von: 0, bis: 1, uferkontur: kontur });
      g.position.y = PATH_Y; // Mitte (x/z) setzt das Modul selbst.
      group.add(g);
      return g;
    }
    const kuestePfad = planPfad('kueste');
    const dschungelPfad = planPfad('dschungel');
    // Konzept verlangt ≥ 2 m Wegrand–Wasserlinie, „möglichst“.
    for (const [name, p] of [['Küstenrunde', kuestePfad], ['Dschungelpfad', dschungelPfad]]) {
      const min = p.userData.uferabstandMin;
      if (min != null && min < 2) {
        console.info('[Insel] ' + name + ': minimaler Uferabstand ' + min.toFixed(2) + ' m (< 2 m).');
      }
    }

    // --- Dschungelruine: Bogen über den Pfad, Mauerreste versetzt daneben -----
    // Pfadrichtung bei (3,3) Richtung (1,9): (−0,316, 0,949). Der Bogen spannt
    // lokal über X, also so drehen, dass der Durchgang pfadparallel bleibt.
    const bogenYaw = Math.atan2(-0.949, -0.316);
    const arch = place(A.stoneArch, 5, 4, bogenYaw, 'a');
    // Beine blockieren, der Bogen selbst ist Durchgang.
    const cosB = Math.cos(bogenYaw);
    const sinB = Math.sin(bogenYaw);
    for (const side of [-1, 1]) {
      const lx = 5 + side * 1.63 * cosB;
      const lz = 4 - side * 1.63 * sinB;
      solidBox(lx, lz, 0.35, 0.45, 3, { ruin: true, yaw: bogenYaw });
      obstacles.push({ x: lx, z: lz, r: 0.6, kind: 'ruin' });
    }
    items.push({
      kind: 'structure', group: arch, label: 'Ruinenbogen',
      prompt: 'E · Verwachsene Ruine besichtigen',
      radius: 2.5,
    });
    const wallA = place(A.ruinWall, 5.5, 6.5, bogenYaw + 0.2, 'a');
    solidBox(5.5, 6.5, 1.5, 0.325, 1.1, { ruin: true, yaw: bogenYaw + 0.2 });
    const wallB = place(A.ruinWall, 0.5, 6, bogenYaw - 0.25, 'b');
    solidBox(0.5, 6, 1.5, 0.325, 1.1, { ruin: true, yaw: bogenYaw - 0.25 });
    obstacles.push({ x: 5.5, z: 6.5, r: 1.7, kind: 'ruin' });
    obstacles.push({ x: 0.5, z: 6, r: 1.7, kind: 'ruin' });
    void wallA; void wallB;

    // --- Kokospalmen: Paar am Westspawn, sonst entlang der Küsten ---------------
    const PALMS = [
      [-20, 8, 'a'], [-21.5, 9.5, 'b'],   // Paar am Weststrand-Spawn
      [14, 20, 'a'], [27, -12, 'b'],      // Südstrand / Nordost-Spunt
      [-16, 14, 'b'], [7, 18, 'a'],       // Südwest-Kurve / Südkappe
    ];
    PALMS.forEach(([px, pz, variant], i) => {
      place(A.palm, px, pz, i * 0.9, variant);
      solidCyl(px, pz, 0.35, 5.5, { palm: true });
      obstacles.push({ x: px, z: pz, r: 0.5, kind: 'palm' });
    });

    // --- Dschungelbäume im Landesinneren (verdecken die Ruine vom Nordweg) ----
    const TREES = [
      [-8, -8, 'a'], [2, -6, 'b'], [-2, 2, 'a'], [6, 8, 'b'],
      [-4, 12, 'a'], [10, 0, 'b'], [-10, 16, 'a'], [12, -8, 'b'],
      [-2, -8, 'a'], [0, -2, 'b'],
    ];
    for (const [tx, tz, variant] of TREES) {
      place(A.jungleTree, tx, tz, (tx + tz) * 0.31, variant);
      solidCyl(tx, tz, 0.5, 7, { tree: true });
      obstacles.push({ x: tx, z: tz, r: 0.7, kind: 'tree' });
    }

    // --- Farnbüschel und Buschgruppen (Deko, keine Kollision) ------------------
    const FERNS = [[0, -4], [-4, -4], [4, 4], [-2, 8], [6, 2], [-8, 10], [0, 14], [8, -4]];
    FERNS.forEach(([fx, fz], i) => place(A.fern, fx, fz, i * 1.3, ['a', 'b', 'c'][i % 3]));
    // Niedrige Form ('b') an Kurveninnenseiten und nahe bei Spawns.
    // QA-Fix Pfadlesbarkeit: die Büsche (1,5) und (-21,4) standen im bzw.
    // direkt am Pfadband und wurden je ~1,5 m vom Wegrand weggerückt.
    const BUSHES = [
      [-20.6, 2.6, 'b'], [3, -19, 'b'], [25, 12, 'b'], [26, 19, 'b'],
      [-1.2, 1.2, 'a'], [-14, 18, 'b'], [20, -14, 'a'], [-25, 10, 'b'],
    ];
    BUSHES.forEach(([bx, bz, variant], i) => place(A.bush, bx, bz, i * 0.8, variant));

    // --- Basalt-Felsgruppen: Kap im Südosten, flache Ufergruppe im Südwesten ---
    const ROCKS = [[26, 21, 0.3, 'b'], [-28, -10, -0.4, 'a']];
    for (const [rx, rz, yaw, variant] of ROCKS) {
      place(A.basaltRock, rx, rz, yaw, variant);
      if (variant === 'b') solidBox(rx, rz, 1.9, 1.2, 3.05, { rock: true });
      else solidBox(rx, rz, 1.6, 1.1, 0.65, { rock: true });
      obstacles.push({ x: rx, z: rz, r: variant === 'b' ? 2.0 : 1.7, kind: 'rock' });
    }

    // --- Treibholz an der Ostlagune, parallel zur lokalen Uferlinie ------------
    // Küstentangente bei (26,10) ≈ (0,655, 0,755) → Yaw −0,856.
    const DRIFTWOOD_YAW = -0.856;
    place(A.driftwood, 26, 10, DRIFTWOOD_YAW, 'a');
    solidBox(26, 10, 1.25, 0.325, 0.4, { driftwood: true, yaw: DRIFTWOOD_YAW });
    obstacles.push({ x: 26, z: 10, r: 1.4, kind: 'driftwood' });

    // --- Set-Dressing: Lagunen-Ensemble (Hero-Blick von Ostlagune-Spawn) -------
    // Der Steg führt vom Strand ins Flachwasser (begehbar: Rampe 0 → 0,55 +
    // Deckplattform), Feuerschale und Netzständer stehen am Ufer dazu.
    const stegYaw = 0; // Deck entlang lokaler X: Landseite (−x) → Wasser (+x)
    place(A.boardwalk, 24, 5, stegYaw, 'a');
    // Rampe: x 21,25–26,75 (hx 2,75), Höhe 0,275 ± 0,1·x → 0 … 0,55.
    solidBox(24, 5, 2.75, 0.85, 0.56, {
      shape: 'ramp', y0: 0.275, slopeX: 0.1, slopeZ: 0, yaw: stegYaw,
      bottom: -0.6, walk: true, kind: 'boardwalk',
    });
    // Deckplattform: x 26,75–28,75, top 0,55 (unten frei, Pfähle im Wasser).
    solidBox(27.75, 5, 1, 0.85, 0.56, {
      bottom: -0.6, walk: true, yaw: stegYaw, kind: 'boardwalk',
    });
    // Hinweis: bewusst kein Structure-Item für den Steg – game.js zeigt bei
    // Insel-Structure-Items pauschal den Ruinen-Toast (game.js ist unverändert).
    place(A.firebowl, 18.6, 2.6, 0.6, 'b');
    solidCyl(18.6, 2.6, 0.42, 0.95, { firebowl: true });
    obstacles.push({ x: 18.6, z: 2.6, r: 0.55, kind: 'firebowl' });
    place(A.netRack, 20.4, 3.7, 0.35, 'a');

    // --- Feuerschale am Weststrand (Abend-Akzent beim Hauptspawn) --------------
    place(A.firebowl, -21.8, 10.2, 2.4, 'a');
    solidCyl(-21.8, 10.2, 0.46, 0.95, { firebowl: true });
    obstacles.push({ x: -21.8, z: 10.2, r: 0.6, kind: 'firebowl' });

    // --- Feuerschalen-Licht: zwei warme Punktlichter mit Glut-Atmen ------------
    const glutLichter = [];
    for (const [lx, lz] of [[18.6, 2.6], [-21.8, 10.2]]) {
      const licht = new T.PointLight(0xff9448, 0.85, 9, 2);
      licht.position.set(lx, 1.35, lz);
      group.add(licht);
      glutLichter.push(licht);
    }
    animated.push({
      userData: {
        update: function (dt, elapsed) {
          const k = 0.82 + 0.14 * Math.sin(elapsed * 2.6) + 0.06 * Math.sin(elapsed * 6.1);
          for (let i = 0; i < glutLichter.length; i++) glutLichter[i].intensity = 0.85 * k;
        },
      },
    });

    // --- Wegweiser-Schilder an den Pfadkreuzen (Richtung wirkt, Deko) ----------
    place(A.signpost, 2.6, -18.4, Math.PI * 0.85, 'a'); // Nordkappe: zur Küstenrunde
    place(A.signpost, -13.6, 15.4, 2.3, 'b');           // Südkurve: zum Dschungelpfad

    // --- Ruinenfragmente: Trümmerfeld um Bogen und Mauern (Cluster) ------------
    place(A.ruinDebris, 7.6, 2.2, 0.5, 'a');
    solidCyl(7.6, 2.2, 0.3, 1, { ruin: true });
    obstacles.push({ x: 7.6, z: 2.2, r: 0.45, kind: 'ruin' });
    place(A.ruinDebris, 0.2, 4.4, -0.3, 'b');
    place(A.ruinDebris, 7.8, 8.4, 1.1, 'c');
    place(A.ruinDebris, 2.4, -0.8, 0.2, 'c');

    // --- Bambusgruppen als Hintergrund-Silhouetten im Inselinneren -------------
    const BAMBUS = [[-12, -4, 'a'], [8, 13, 'b'], [-7, -14, 'a']];
    for (const [bx, bz, variant] of BAMBUS) {
      place(A.bamboo, bx, bz, (bx - bz) * 0.37, variant);
      obstacles.push({ x: bx, z: bz, r: 0.5, kind: 'bamboo' });
    }

    // --- Geclusterte Streu (70/30): Blüten, Sprosse, Küstenfelsen, Treibgut ----
    // Akzentfarbe (10 %): Dschungelblüten in kleinen Gruppen an den Pfadrändern.
    const BLOOMS = [
      [13, -13, 'a'], [18, -15.5, 'b'],           // Südost-Kurve (Paar)
      [-19, -6, 'a'], [-25, -13, 'b'],            // West-Kurve (Paar)
      [24, 13, 'c'], [14, 17, 'a'],               // Ostlagune / Südkappe
      [-2, 19, 'a'], [-11, 1, 'c'],               // Innere (Einzeln)
    ];
    BLOOMS.forEach(([x, z, v], i) => place(A.jungleBloom, x, z, i * 1.7, v));
    // Junge Palmen nahe den adulten Palmen (Verjüngung, Paare/Gruppen).
    const SPROSSE = [
      [-19, 10, 'a'], [-21.8, 11.2, 'b'],         // Weststrand-Gruppe
      [15.2, 21.2, 'a'], [8.2, 16.6, 'b'],        // Südkappe (Paar)
      [25, -10.4, 'a'],                           // Nordost-Spunt
    ];
    SPROSSE.forEach(([x, z, v], i) => place(A.palmSprout, x, z, i * 2.1, v));
    // Küstenfelsen: waschbrettfeste Gruppen (2–5 Steine) nahe der Wasserlinie.
    // QA-Fix Lagunenkante: zusätzliche Waschsteine in der Flachwasserzone der
    // Ostlagune brechen die Uferlinie organisch auf (Deko, ohne Kollision).
    const KUESTER_FELSEN = [
      [20.3, -7.2, 'a'], [18.8, -9, 'c'],         // Südost-Ufer (Gruppe)
      [-26, -16.5, 'a'], [-24.5, -17.5, 'c'],     // West-Ufer (Gruppe)
      [29, 3, 'b'], [17, 12, 'b'], [-28, 14, 'b'], // Lagune/Innere (Einzeln)
      [13, 22, 'a'],
      [23.6, 0.6, 'b'], [25.1, 2.1, 'a'], [27.4, 7.2, 'b'], // Ostlagunen-Rand
    ];
    KUESTER_FELSEN.forEach(([x, z, v], i) => place(A.shoreRock, x, z, i * 1.1, v));
    // Treibgut: Seetang und Muscheln als Ufer-Detail (flach, kollisionsfrei).
    const TREIBGUT = [[22.5, 6.2, 'a'], [12, -12.8, 'b'], [-20, -13, 'a'], [26.5, 13.5, 'b']];
    TREIBGUT.forEach(([x, z, v], i) => place(A.flotsam, x, z, i * 0.9, v));

    scene.add(group);

    // --- Himmel, Nebel, Atmosphäre (nach dem Aufbau, damit sie bleiben) -------
    // Tropentag in einer türkisblauen Farbfamilie (Guide §1.12): Kuppel mit
    // Verlauf von tiefem Zenit zur hellen Horizontfarbe. Himmel, Nebel und
    // Ferne sind eine Einheit – scene.background und FogExp2 tragen exakt die
    // Horizontfarbe, ferne Wasser-/Landflächen faden in denselben Ton aus,
    // statt mit harter See-Kante abzubrechen.
    // Wert-Stufen (Guide 1.2, 60/30/10): dunkelste Gruppe = Tiefe See +
    // Kronen/Deckung, Mittelgruppe = Zenit/Flachwasser, helle begehbare
    // Fläche = Sand; Akzente (Schaum, Glitzer, Glut) am hellsten.
    const HORIZONT = 0x8fc3cd;
    const ZENIT = 0x4a9cb2;
    scene.background = new T.Color(HORIZONT);
    scene.fog = new T.FogExp2(HORIZONT, 0.0095);

    // Himmelskuppel: BackSide-Sphäre innerhalb der Far-Ebene (Kamera far 260).
    // ShaderMaterial ohne Fog/Tonemapping wie beim Wasser; die Ausgabe läuft
    // über denselben Encoding-Chunk wie die übrigen Shader des Levels.
    const himmel = new T.Mesh(
      new T.SphereGeometry(200, 48, 24),
      new T.ShaderMaterial({
        name: 'Insel_Himmelkuppel',
        side: T.BackSide,
        fog: false,
        depthWrite: false,
        toneMapped: false,
        uniforms: {
          uZenit: { value: new T.Color(ZENIT) },
          uHorizont: { value: new T.Color(HORIZONT) },
        },
        vertexShader: [
          'varying vec3 vRichtung;',
          'void main() {',
          '  vRichtung = normalize(position);',
          '  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);',
          '}',
        ].join('\n'),
        fragmentShader: [
          'uniform vec3 uZenit;',
          'uniform vec3 uHorizont;',
          'varying vec3 vRichtung;',
          'void main() {',
          '  float hoehe = clamp(vRichtung.y, 0.0, 1.0);',
          '  vec3 farbe = mix(uHorizont, uZenit, pow(hoehe, 0.65));',
          '  gl_FragColor = vec4(farbe, 1.0);',
          '  #include <encodings_fragment>',
          '}',
        ].join('\n'),
      })
    );
    himmel.name = 'Insel_Himmel';
    himmel.renderOrder = -1000; // zuerst zeichnen, alle Welt-Objekte laufen davor.
    himmel.frustumCulled = false;
    group.add(himmel);

    // Bodennebel über Uferzonen und Lagune (GCAtmos, dezent, 2 Schichten).
    let fogCtl = null;
    if (window.GCAtmos && window.GCAtmos.makeGroundFog) {
      try {
        fogCtl = window.GCAtmos.makeGroundFog(T, {
          size: 90, color: 0xbfe3dc, density: 0.5, layers: 2, yBase: 0.2, heightSpread: 0.9,
        });
        group.add(fogCtl.group);
      } catch (e) { console.warn('[Insel] Bodennebel fehlgeschlagen:', e); }
    }

    // --- Lagunenglitzer: Sonnenreflexe über dem Flachwasser (sparsam) ---------
    // 90 Punkte im Ostbereich der Lagune (um 24, 2, r 9), leicht tanzend.
    const GLITZER_N = 90;
    const glitzerPos = (() => {
      let s = 4711;
      const rand = () => { s = (Math.imul(1664525, s) + 1013904223) >>> 0; return s / 4294967296; };
      const arr = new Float32Array(GLITZER_N * 3);
      for (let i = 0; i < GLITZER_N; i++) {
        const winkel = rand() * Math.PI * 2;
        const abstand = Math.sqrt(rand()) * 9;
        arr[i * 3] = 24 + Math.cos(winkel) * abstand;
        arr[i * 3 + 1] = 0.06 + rand() * 0.14;
        arr[i * 3 + 2] = 2 + Math.sin(winkel) * abstand;
      }
      return arr;
    })();
    const glitzerGeo = new T.BufferGeometry();
    glitzerGeo.setAttribute('position', new T.BufferAttribute(glitzerPos, 3));
    const glitzerMat = new T.PointsMaterial({
      color: 0xfff6d8, size: 0.075, transparent: true, opacity: 0.75,
      blending: T.AdditiveBlending, depthWrite: false, fog: false, sizeAttenuation: true,
    });
    const glitzer = new T.Points(glitzerGeo, glitzerMat);
    glitzer.name = 'Insel_Lagunenglitzer';
    glitzer.renderOrder = 19;
    glitzer.frustumCulled = false;
    group.add(glitzer);
    animated.push({
      userData: {
        update: function (dt, elapsed) {
          const arr = glitzerGeo.attributes.position.array;
          for (let i = 0; i < GLITZER_N; i++) {
            // Tanzende Reflexe: Auf/Ab und seitliches Wabern, kein Drift.
            arr[i * 3 + 1] = 0.1 + Math.sin(elapsed * (1.1 + (i % 5) * 0.23) + i) * 0.05 + (i % 3) * 0.02;
            arr[i * 3] += Math.sin(elapsed * 0.7 + i * 1.3) * dt * 0.05;
          }
          glitzerGeo.attributes.position.needsUpdate = true;
          glitzerMat.opacity = 0.55 + 0.25 * Math.sin(elapsed * 0.9);
        },
      },
    });

    // --- Fliegende Insekten im Dschungelinneren (sparsam, klein) --------------
    const INSEKT_N = 45;
    const insektPos = new Float32Array(INSEKT_N * 3);
    for (let i = 0; i < INSEKT_N; i++) {
      insektPos[i * 3] = -14 + Math.random() * 28;
      insektPos[i * 3 + 1] = 0.6 + Math.random() * 1.8;
      insektPos[i * 3 + 2] = -16 + Math.random() * 30;
    }
    const insektGeo = new T.BufferGeometry();
    insektGeo.setAttribute('position', new T.BufferAttribute(insektPos, 3));
    const insektMat = new T.PointsMaterial({
      color: 0xd8e8a0, size: 0.05, transparent: true, opacity: 0.55,
      depthWrite: false, sizeAttenuation: true,
    });
    const insekten = new T.Points(insektGeo, insektMat);
    insekten.name = 'Insel_Dschungelinsekten';
    insekten.frustumCulled = false;
    group.add(insekten);
    animated.push({
      userData: {
        update: function (dt, elapsed) {
          const arr = insektGeo.attributes.position.array;
          for (let i = 0; i < INSEKT_N; i++) {
            // Wirbelnde Schwärme: Lissajous-artige Kreise um Ankerpunkte.
            const ph = i * 2.7;
            arr[i * 3] += Math.sin(elapsed * 1.4 + ph) * dt * 0.5;
            arr[i * 3 + 1] += Math.cos(elapsed * 2.1 + ph * 1.7) * dt * 0.2;
            arr[i * 3 + 2] += Math.cos(elapsed * 1.1 + ph * 0.6) * dt * 0.45;
          }
          insektGeo.attributes.position.needsUpdate = true;
        },
      },
    });

    // --- Ambient: ferne Brandung (sehr dezente Einmal-Klänge) ------------------
    // GC.Sound hat kein Meeres-Kind; 'comet' klingt weich-wellig und dient als
    // Brandungs-Ersatz, 'bell' als ferne Boje. Nur wenn Audio freigeschaltet ist.
    let sndWelle = 4 + Math.random() * 6;
    let sndBoje = 25 + Math.random() * 20;

    // Rim-Light: Insel bekommt den teal-farbenen Preset (atmos.js 'default',
    // passt zur Lagune). Wie bei Glutwerk hier verdrahtet, nicht in game.js.
    if (window.GCAtmos) {
      try {
        window.GCAtmos.setMapRim('insel');
        window.GCAtmos.applyRimToScene(scene);
        window.GCAtmos.autoAttach(scene, 2500);
      } catch (e) { console.warn('[Insel] Rim fehlgeschlagen:', e); }
    }

    // --- Spawns: fünf Landmarken + drei weitere freie Punkte, Blick jeweils ----
    // ins Landesinnere / auf die nächste Wegkurve. Vorwärts = (sin yaw, cos yaw).
    const spawns = [
      { x: -24, z: 7, yaw: Math.atan2(8, -4) },    // Weststrand (Hauptspawn), Blick zur ersten Kurve
      { x: 1, z: -21, yaw: -Math.PI / 4 },         // Nordkappe, Blick in den Dschungelabzweig
      { x: 23, z: 10, yaw: 2.0 },                  // Ostlagune, Blick über das Wasser
      { x: 28, z: 17, yaw: -2.3 },                 // Basaltkap, Blick landwärts
      { x: 3, z: 3, yaw: -0.32 },                  // Dschungelruine, Blick entlang des Pfads
      { x: 0, z: 23, yaw: Math.PI },               // Südrunde, Blick nordwärts ins Land
      { x: 27, z: -12, yaw: -1.75 },               // Nordost-Spunt, Blick westwärts
      { x: -16, z: 3, yaw: -3.0 },                 // Westbogen, Blick nördwärts entlang der Kurve
    ];

    function heightAt(x, z) { return 0; } // ebene Insel; Solids tragen die Details

    function update(dt, elapsed) {
      for (let i = 0; i < animated.length; i++) animated[i].userData.update(dt, elapsed);
      if (fogCtl) fogCtl.update(dt, elapsed || 0);
      // Ambient-Sound: ferne Brandung und Bojenglocke, sehr dezent.
      if (window.GC && window.GC.Sound) {
        sndWelle -= dt;
        if (sndWelle <= 0) {
          try { window.GC.Sound.play('comet', 0.05); } catch (e) { /* optional */ }
          sndWelle = 7 + Math.random() * 9;
        }
        sndBoje -= dt;
        if (sndBoje <= 0) {
          try { window.GC.Sound.play('bell', 0.04); } catch (e) { /* optional */ }
          sndBoje = 30 + Math.random() * 30;
        }
      }
    }

    return {
      group: group, items: items, obstacles: obstacles, solids: solids,
      ladders: ladders, playerRadius: PLAYER_RADIUS, update: update,
      heightAt: heightAt, bounds: BOUNDS, spawns: spawns,
      // Karten-Kennung für Menü/Lobby (Level 4).
      id: MAP_ID, mapId: MAP_ID, name: LOBBY_ENTRY.subtitle,
      title: LOBBY_ENTRY.title, level: LEVEL, lobbyEntry: LOBBY_ENTRY,
    };
  }

  window.Insel = {
    build: build,
    BOUNDS: BOUNDS,
    id: MAP_ID,
    MAP_ID: MAP_ID,
    LEVEL: LEVEL,
    title: LOBBY_ENTRY.title,
    name: LOBBY_ENTRY.subtitle,
    lobbyEntry: LOBBY_ENTRY,
  };

  // Rim-Ton auf Teal/Lagune setzen, sobald die Insel lädt (?map=insel). Wie bei
  // glutwerk.js: insel.js lädt immer, daher hier die URL-Prüfung; die Scene
  // kommt aus game.js (window.MoonGame.scene) und wird kurz gepollt.
  (function () {
    if (!/([?&])map=insel\b/i.test(location.search)) return;
    function apply() {
      if (!window.GCAtmos) return false;
      window.GCAtmos.setMapRim('insel');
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