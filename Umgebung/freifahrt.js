// Freifahrt – Der Jahrmarkt – Level 17, Stempelpaar, URL ?map=freifahrt –
// Karten-Builder.
//
// Vertrag wie Umgebung/meridian.js (window.Meridian.build) bzw.
// Umgebung/klanggarten.js (window.Klanggarten.build):
//   window.Freifahrt.build(T, scene, assets) -> {
//     group, items, obstacles, solids, ladders, playerRadius, update,
//     heightAt, bounds, spawns,
//     fahrkartenknipser (alias knipser), paaranzeigen, setAnzeige, getAnzeige,
//     aktivesPaar, knipserAktivieren, setAktiv, setStempel, setStempelPaar,
//     getKnipser, freifahrtRegeln (alias stempelpaarRegeln),
//     Baustein-Daten: feldboden, platzabschluesse, startpavillons,
//       ausgangsblenden, karussellkern, karussellkrone, ringsegmente,
//       losbuden, seitenpodeste, podestrampen, festplatzboegen, zuckerwagen,
//       riesenrad, laternen, ballonstaende, schiessstaende, bierbaenke,
//       zaeune, kistentrupps, wimpelketten, ballonbueschel,
//       spawnpunkte, teams,
//     id, mapId, name, title, level, lobbyEntry
//   }
//
// Die Modus-Spiellogik des Stempelpaars (Phasen 0–11 à 30 s, Warnung 3 s vor
// dem Wechsel, 1 s Bedienung je Fahrkartenknipser, höchstens 4 s zwischen den
// Stempeln zweier Teamkameraden, 12 Phasen = 6 min, Gleichstand = Unentschieden,
// 5 s Respawn im eigenen Pavillon, 1 Punkt je Team und Phase) steckt NICHT in
// game.js. Der Builder liefert die vier Fahrkartenknipser (frisch aus der
// Fabrik, damit setActive/setStamped/resetStamps/getState erhalten bleiben),
// die zwei Paaranzeigen (frisch, setState/dispose), die Zuordnung „Phase →
// aktives Paar" als reine Daten (aktivesPaar, freifahrtRegeln) und die
// vorhandenen Steuerfunktionen als Helfer: setAnzeige/getAnzeige,
// knipserAktivieren, setAktiv, setStempel, setStempelPaar.
//
// Achsen: Konzept x → Spiel x, Konzept z → Spiel z, Konzept y → Spiel y.
// Nord = −z, Süd = +z, West = −x, Ost = +x. Spielfläche 168 × 136 m:
// x −84…+84, z −68…+68 (die erste Fassung war 84 × 68 m und wurde um das
// Doppelte vergrößert: alle Abstände verdoppelt, Modulgrößen unverändert).
// Festplatzboden durchgehend y = 0 (Oberkante y = 0,
// Unterkante −0,4); begehbare Höhen 0 / 0,75 (Rampen) / 1,5 (Seitenpodeste),
// höchste Landmarke 17,9 m (Riesenrad), Festplatzbögen 12 m,
// Karussellkrone bis y = 10,0.
// Die Geometrie ist um 180° rotationssymmetrisch: (x, z) → (−x, −z).
//
// Die 23 Bausteine (14 Stammbausteine + 9 Dressing-Bausteine, Dezember 2026)
// liegen in Models/js/freifahrt/ und kommen über das klassische
// Bündel Umgebung/assets/freifahrt-assets.bundle.js als window.FREIFAHRT_ASSETS
// (Ursprung unten mittig, y = 0 = Modellstandfläche; Ausnahmen: Festplatzboden —
// Oberkante y = 0, Unterkante y = −0,4; Ringsegment — Oberseite bündig y = 0,
// Dicke darunter; Karussellkrone — Fuß y = 0, wird auf den Kern bei y = 3,2
// gesetzt, rein dekorativ mit AnimationClip; Paaranzeige — Ursprung unten mittig,
// Leseseite +Z, wird auf y = 3,16 gesetzt; Fahrkartenknipser — Ursprung mittig
// am Boden, userData.interactionRadius 1,5).
//
// Layout (Konzept/Level17-Freifahrt-Der-Jahrmarkt-Konzept.md):
//   Boden      1 Festplatzboden 168 × 0,4 × 136 (Oberkante y = 0), rein visuell;
//              markiert Karussellring (r 7…12), Mittelzuläufe und Außenwege.
//   Rand       152 Platzabschluss-Segmente (4 × 4 × 0,35): 42 Nord (z = −68),
//              42 Süd (z = +68), 34 West (x = −84), 34 Ost (x = +84) im 4-m-Raster.
//   Karussell  1 Karussellkern (r = 7, y 0…3,2) bei (0, 0), Vollzylinder-Solid
//              (walk: false, Block in jeder Höhe); 1 Karussellkrone bei y = 3,2
//              (bis y = 10,0), dekorativ, ohne Kollision, dreht per AnimationMixer
//              (Clip „Kronenkarussell_Umlauf", 48 s); 8 Ringsegmente bei (0, 0)
//              mit rotation.y = i · 45°, rein visuell.
//   Knipser    4 Fahrkartenknipser (1,2 × 1,4 × 0,8) bei West (−36, 0),
//              Ost (+36, 0), Nord (0, −32), Süd (0, +32); Module a/b/c/d =
//              WESTEN/OSTEN/NORDEN/SÜDEN; Start aktiv: West und Ost.
//   Anzeigen   2 Paaranzeigen (2,4 × 1,2 × 0,25) über dem Ausgangsbereich der
//              Pavillons, an der feldzugewandten Traufe auf Höhe y = 3,16:
//              West (−63,8, 0) Leseseite nach Osten (+X), Ost (+63,8, 0)
//              Leseseite nach Westen (−X).
//   Pavillons  2 Startpavillons (12 × 4 × 10) bei (∓70, 0): a West (Pflaume
//              #713EC4, Raute), b Ost (Aprikose #FFB34D, Kreis); 7 Modul-
//              Collider je Pavillon (6 Wände + Dachunterkante bottom 2,72),
//              Ausgänge Nord/Süd mit 4 m lichter Breite, 4 Spawn-Anker je
//              Pavillon knapp außerhalb der Ausgänge → 8 Spawns a–d West /
//              e–h Ost; Blick je Pavillon auf ein Ziel (Ost → Riesenrad,
//              West → Karussellkrone, 5 m nach Norden versetzt), damit die
//              Third-Person-Kamera (4,8 m hinter,
//              ~3,0 m über der Figur) außerhalb der Dachzone bleibt.
//   Blenden    4 Ausgangsblenden (3 × 2,6 × 0,5, senkrecht zur Pavillonwand)
//              neben den Ausgängen auf der Feldseite: 0,5 m außerhalb der
//              4-m-Öffnung (Mitte 2,75 m von der Pavillonmitte entfernt),
//              |z| 5,1…8,1 → Mitte (∓67,25, ±6,6), yaw 90°.
//   Losbuden   8 Losbuden (3,2 × 2,8 × 2,4), hohe Deckung an den Ring-
//              übergängen: 4 am Nord-/Südzulauf (±8,8, ∓26) mit Schauseite zur
//              Mitte, 4 am Ost-/Westzulauf (∓26,8, ±8,8) mit Schauseite zur
//              Mitte; 1,4 m Abstand zu den Knipser-Interaktionskreisen (r 1,5).
//   Podeste    2 Seitenpodeste (8 × 1,5 × 6, begehbar) bei (−34, −48) [a] und
//              (+34, +48) [b]; 4 Podestrampen (3 × 1,5 × 6) an den ±X-Enden:
//              Fuß 7 m, Krone 4 m von der Podestmitte entfernt (Fuß y = 0,
//              Krone y = 1,5; Solids y0 0,75, slopeZ −0,25).
//   Bögen      2 Festplatzbögen (9 × 12 × 2) bei (0, ∓50), um 90° gedreht (Öffnung
//              entlang Z): Nord a = Sterne, Süd b = Streifen; lichte Breite 6,3 m
//              (|z ∓ 50| ≤ 3,15), lichte Höhe 7,05 m; je 2 Pfeiler-Solids und
//              1 Überkopf-Solid „Krone" (bottom 7,05, top 12).
//   Wagen      8 Zuckerwagen (2,8 × 1,1 × 1,4), niedrige Deckung an den
//              Außenwegen, paarweise 180°-gespiegelt (a/b): Paar A innen am
//              Scheitel (±17,23, ±33,40), Paar B außen kurz vor dem Pavillon
//              (±76,50, ±17,25); 3,1 m neben der Routenmittellinie.
(function (window) {
  'use strict';

  const BOUNDS = { minX: -84, maxX: 84, minZ: -68, maxZ: 68 };
  const MAP_ID = 'freifahrt';
  const LEVEL = 17;
  const PLAYER_RADIUS = 0.45;
  const FLOOR_Y = 0;
  const HPI = Math.PI / 2;

  // Karussell: Kern r = 7, y 0…3,2; Krone darüber bis y = 10,0; Ring r 7…12.
  const KERN_RADIUS = 7;
  const KERN_HOEHE = 3.2;
  const KRONE_Y = KERN_HOEHE;
  const KRONE_HOEHE = 6.8;
  const KRONE_OBEN = KERN_HOEHE + KRONE_HOEHE;   // 10,0
  const RING_INNEN = 7, RING_AUSSEN = 12, RING_BREITE = 5;
  const RING_SEGMENTE = 8, RING_SWEEP = Math.PI / 4;
  const RAUM_HOEHE = 12;

  // Stempelpaar: 12 Phasen à 30 s = 6 min; Warnung 3 s vor dem Wechsel;
  // 1 s Bedienung; 4 s Zeitfenster; 5 s Respawn; 1 Punkt je Team und Phase.
  const PHASEN = 12;
  const PHASE_SECONDS = 30;
  const WARNUNG_SECONDS = 3;
  const MATCH_SECONDS = PHASEN * PHASE_SECONDS;   // 360 s
  const PAAR_FOLGE = ['west-ost', 'nord-sued'];
  const PAAR_KNIPSER = { 'west-ost': ['west', 'ost'], 'nord-sued': ['nord', 'sued'] };
  const PAAR_LABEL = { 'west-ost': 'WEST / OST', 'nord-sued': 'NORD / SÜD' };
  const KNIPSER_SECONDS = 1;
  const WINDOW_SECONDS = 4;
  const RESPAWN_SECONDS = 5;
  const TEAM_GROESSE = 4;
  const PUNKTE_PRO_PHASE = 1;

  // Fahrkartenknipser: 1,2 × 1,4 × 0,8, Interaktionsradius 1,5.
  const KNIPSER_HX = 0.6, KNIPSER_HZ = 0.4, KNIPSER_HOEHE = 1.4;
  const KNIPSER_RADIUS = 1.5;
  const KNIPSER_DEFS = [
    { id: 'west', variant: 'a', richtung: 'westen', schild: 'WESTEN', x: -36, z: 0 },
    { id: 'ost', variant: 'b', richtung: 'osten', schild: 'OSTEN', x: 36, z: 0 },
    { id: 'nord', variant: 'c', richtung: 'norden', schild: 'NORDEN', x: 0, z: -32 },
    { id: 'sued', variant: 'd', richtung: 'sueden', schild: 'SÜDEN', x: 0, z: 32 },
  ];

  // Paaranzeigen: 2,4 × 1,2 × 0,25, über dem Ausgangsbereich der Pavillons
  // an der feldzugewandten Traufe (0,1 m über der Traufe, 0,07 m davor).
  // Die Traufe liegt modulbedingt 6,0 m neben der Pavillonmitte (Traufe ±5,78
  // + 0,14 = 5,92; Rückseite der 0,25 m tiefen Anzeige 0,125 dahinter →
  // 6,0 + 0,07 + 0,125 = 6,195 ≈ 6,2). Bei den um das Doppelte versetzten
  // Pavillons (∓70, 0) bleibt dieser Modulabstand unverändert:
  // ANZEIGE_X = 70 − 6,2 = 63,8 (nicht 2 · 28,8 = 57,6 – sonst schwebt die
  // Anzeige 6,4 m vor der Traufe).
  const ANZEIGE_BREITE = 2.4, ANZEIGE_HOEHE = 1.2, ANZEIGE_TIEFE = 0.25;
  const ANZEIGE_ASTAND = 6.2;                         // Pavillonmitte → Anzeige
  const ANZEIGE_X = 70 - ANZEIGE_ASTAND, ANZEIGE_Y = 3.16;   // 63,8
  const ANZEIGE_Z_VERSATZ = 0;
  const ANZEIGE_DEFS = [
    { id: 'west', variant: 'a', pavillon: 'west', x: -ANZEIGE_X, y: ANZEIGE_Y, z: ANZEIGE_Z_VERSATZ, yaw: HPI },
    { id: 'ost', variant: 'b', pavillon: 'ost', x: ANZEIGE_X, y: ANZEIGE_Y, z: -ANZEIGE_Z_VERSATZ, yaw: -HPI },
  ];

  // Startpavillons: 12 × 4 × 10 bei (∓70, 0); Ausgänge Nord/Süd 4 m lichte Breite.
  const PAVILLON_X = 70;
  const PAVILLON_DEFS = [
    { id: 'west', variant: 'a', team: 'pflaume', teamName: 'Pflaume', symbol: 'raute', color: '#713EC4', x: -PAVILLON_X, z: 0, yaw: 0 },
    { id: 'ost', variant: 'b', team: 'aprikose', teamName: 'Aprikose', symbol: 'kreis', color: '#FFB34D', x: PAVILLON_X, z: 0, yaw: 0 },
  ];
  const SPAWN_MARKER = ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h'];

  // Ausgangsblenden: senkrecht zur Pavillonwand, auf der Feldseite 0,5 m neben
  // der 4-m-Öffnung (Öffnung |x − px| ≤ 2,0; Blende |x − px| 2,5…3,0).
  const BLENDE_HX = 1.5, BLENDE_HZ = 0.25, BLENDE_TOP = 2.6;
  const BLENDE_ABSTAND = 2.75;
  const BLENDE_Z = 6.6;
  const BLENDE_DEFS = [];
  for (const p of PAVILLON_DEFS) {
    const seite = p.x < 0 ? -1 : 1;
    for (const sz of [-1, 1]) {
      BLENDE_DEFS.push({
        id: p.id + '-' + (sz < 0 ? 'nord' : 'sued'),
        pavillon: p.id,
        ausgang: sz < 0 ? 'nord' : 'sued',
        x: p.x - seite * BLENDE_ABSTAND,
        z: sz * BLENDE_Z,
        yaw: HPI,
        variant: p.variant,
      });
    }
  }

  // Losbuden: 3,2 × 2,8 × 2,4, Schauseite (+Z des Moduls) zur Platzmitte.
  const LOSBUDE_HX = 1.6, LOSBUDE_HZ = 1.2, LOSBUDE_TOP = 2.8;
  const LOSBUDEN_DEFS = [
    { id: 'nord-west', x: -8.8, z: -26, yaw: 0, variant: 'a', lage: 'nordzulauf' },
    { id: 'nord-ost', x: 8.8, z: -26, yaw: 0, variant: 'b', lage: 'nordzulauf' },
    { id: 'sued-west', x: -8.8, z: 26, yaw: Math.PI, variant: 'b', lage: 'suedzulauf' },
    { id: 'sued-ost', x: 8.8, z: 26, yaw: Math.PI, variant: 'a', lage: 'suedzulauf' },
    { id: 'ring-ost-nord', x: 26.8, z: -8.8, yaw: -HPI, variant: 'a', lage: 'ring-ost' },
    { id: 'ring-ost-sued', x: 26.8, z: 8.8, yaw: -HPI, variant: 'b', lage: 'ring-ost' },
    { id: 'ring-west-nord', x: -26.8, z: -8.8, yaw: HPI, variant: 'b', lage: 'ring-west' },
    { id: 'ring-west-sued', x: -26.8, z: 8.8, yaw: HPI, variant: 'a', lage: 'ring-west' },
  ];

  // Seitenpodeste: 8 × 1,5 × 6 bei (−34, −48) [a] und (+34, +48) [b]; die
  // Podestrampen (3 × 1,5 × 6) sitzen an den ±X-Enden (Fuß außen, Krone am Podest).
  const PODEST_BREITE = 8, PODEST_TIEFE = 6, PODEST_HOEHE = 1.5;
  const PODEST_HX = 4, PODEST_HZ = 3;
  const PODEST_DEFS = [
    { id: 'nordwest', x: -34, z: -48, variant: 'a' },
    { id: 'suedost', x: 34, z: 48, variant: 'b' },
  ];
  const RAMPE_HX = 1.5, RAMPE_HZ = 3, RAMPE_HOEHE = 1.5;
  const RAMPE_SLOPE = RAMPE_HOEHE / (2 * RAMPE_HZ);   // 0,25
  const RAMPEN_DEFS = [];
  for (const p of PODEST_DEFS) {
    for (const dir of [-1, 1]) {
      RAMPEN_DEFS.push({
        id: p.id + '-' + (dir < 0 ? 'west' : 'ost'),
        podest: p.id,
        ende: dir < 0 ? 'west' : 'ost',
        variant: p.variant,
        x: p.x + dir * (PODEST_HX + RAMPE_HZ),
        z: p.z,
        yaw: dir > 0 ? HPI : -HPI,
        fussX: p.x + dir * (PODEST_HX + 2 * RAMPE_HZ),
        kroneX: p.x + dir * PODEST_HX,
      });
    }
  }

  // Festplatzbögen: 9 × 12 × 2 bei (0, ∓50), yaw 90° (Öffnung entlang Z).
  const BOGEN_BREITE = 9, BOGEN_TIEFE = 2, BOGEN_HOEHE = 12;
  const BOGEN_LICHTE_BREITE = 6.3, BOGEN_SPRING_Y = 7.05;
  const BOGEN_PFEILER_HX = 0.675, BOGEN_PFEILER_HZ = 1.0, BOGEN_PFEILER_ABSTAND = 3.825;
  const BOGEN_YAW = HPI;
  const BOGEN_DEFS = [
    { id: 'nord', variant: 'a', dekor: 'sterne', z: -50 },
    { id: 'sued', variant: 'b', dekor: 'streifen', z: 50 },
  ];

  // Zuckerwagen: 2,8 × 1,1 × 1,4; 4 Paare a/b, je Paar 180°-Partner.
  // Paar A: innere Seite des Außenwegs am Scheitel (17,23, 33,40) yaw 0,519 rad.
  // Paar B: äußere Seite kurz vor dem Pavillon (76,50, 17,25) yaw 1,406 rad.
  const WAGEN_HX = 1.4, WAGEN_HZ = 0.7, WAGEN_TOP = 1.1;
  const WAGEN_WINKEL_A = Math.atan2(4, 7);          // 0,51915 rad
  const WAGEN_WINKEL_B = Math.atan2(6, 1);          // 1,40565 rad
  const WAGEN_DEFS = [
    { id: 'se-a', paar: 'a', x: 17.2294, z: 33.4014, yaw: WAGEN_WINKEL_A, variant: 'a' },
    { id: 'nw-a', paar: 'a', x: -17.2294, z: -33.4014, yaw: WAGEN_WINKEL_A, variant: 'b' },
    { id: 'ne-a', paar: 'a', x: -17.2294, z: 33.4014, yaw: Math.PI - WAGEN_WINKEL_A, variant: 'a' },
    { id: 'sw-a', paar: 'a', x: 17.2294, z: -33.4014, yaw: Math.PI - WAGEN_WINKEL_A, variant: 'b' },
    { id: 'se-b', paar: 'b', x: 76.4966, z: 17.2494, yaw: WAGEN_WINKEL_B, variant: 'a' },
    { id: 'nw-b', paar: 'b', x: -76.4966, z: -17.2494, yaw: WAGEN_WINKEL_B, variant: 'b' },
    { id: 'ne-b', paar: 'b', x: -76.4966, z: 17.2494, yaw: Math.PI - WAGEN_WINKEL_B, variant: 'a' },
    { id: 'sw-b', paar: 'b', x: 76.4966, z: -17.2494, yaw: Math.PI - WAGEN_WINKEL_B, variant: 'b' },
  ];

  // --- Dressing-Erweiterung (Dezember 2026) -----------------------------------
  // Hero-Landmarke, Lichtsetzung und Set-Dressing; alle Positionen paarweise
  // 180°-rotationssymmetrisch ((x, z) → (−x, −z)), Varianten wechseln a/b.

  // Riesenrad (Hero-Landmarke, r 8,2, bis y ≈ 17,9): Nordwest-Kante, durch-
  // bricht die Skyline hinter dem Nord-Bogen und ist vom Zentrum wie vom
  // West-Pavillon aus sichtbar.
  const RIESENRAD_DEFS = [
    { id: 'nordwest', x: -26, z: -63, yaw: 0, variant: 'a' },
  ];

  // Laternenpfähle: 4 am Karussellring (r ≈ 15, zwischen Ring und Losbuden),
  // 2 an den Pavillon-Zuläufen.
  const LATERNEN_DEFS = [
    { id: 'ring-nordwest', x: -10.6, z: -10.6, variant: 'a' },
    { id: 'ring-nordost', x: 10.6, z: -10.6, variant: 'a' },
    { id: 'ring-suedwest', x: -10.6, z: 10.6, variant: 'b' },
    { id: 'ring-suedost', x: 10.6, z: 10.6, variant: 'b' },
    { id: 'pavillon-west', x: -56, z: -11, variant: 'a' },
    { id: 'pavillon-ost', x: 56, z: 11, variant: 'b' },
  ];

  // Ballonstände (3,0 × 1,1 × 2,2, tiefe Deckung) zwischen Pavillon und Ring,
  // Schauseite zur Platzmitte.
  const BALLONSTAND_DEFS = [
    { id: 'nordwest', x: -46, z: -20, variant: 'a' },
    { id: 'nordost', x: 46, z: -20, variant: 'a' },
    { id: 'suedwest', x: -46, z: 20, variant: 'b' },
    { id: 'suedost', x: 46, z: 20, variant: 'b' },
  ].map(function (d) { return Object.assign(d, { yaw: Math.atan2(-d.x, -d.z) }); });

  // Schiessstände (3,4 × 2,5 × 2,2, hohe Deckung) auf den Diagonalen zwischen
  // Ring und Außenweg, Schauseite zur Platzmitte.
  const SCHIESSSTAND_DEFS = [
    { id: 'nordwest', x: -19, z: -13.5, variant: 'a' },
    { id: 'nordost', x: 19, z: -13.5, variant: 'a' },
    { id: 'suedwest', x: -19, z: 13.5, variant: 'b' },
    { id: 'suedost', x: 19, z: 13.5, variant: 'b' },
  ].map(function (d) { return Object.assign(d, { yaw: Math.atan2(-d.x, -d.z) }); });

  // Bierbänke (Bänke begehbar, top 0,45; Tisch top 0,75) an den Außenwegen.
  const BIERBANK_DEFS = [
    { id: 'suedost-innen', x: 16, z: 30.5, yaw: 0.2, variant: 'b' },
    { id: 'nordwest-innen', x: -16, z: -30.5, yaw: 0.2, variant: 'a' },
    { id: 'nordwest-aussen', x: -27, z: -43, yaw: -0.35, variant: 'b' },
    { id: 'suedost-aussen', x: 27, z: 43, yaw: -0.35, variant: 'a' },
  ];

  // Zäune (4,0 × 1,25, mittlere Deckung) an den Außenrändern.
  const ZAUER_DEFS = [
    { id: 'nord-west', x: -16, z: -60, yaw: 0, variant: 'a' },
    { id: 'nord-ost', x: 16, z: -60, yaw: 0, variant: 'b' },
    { id: 'sued-west', x: -16, z: 60, yaw: 0, variant: 'b' },
    { id: 'sued-ost', x: 16, z: 60, yaw: 0, variant: 'a' },
    { id: 'west-nord', x: -78, z: -24, yaw: HPI, variant: 'a' },
    { id: 'west-sued', x: -78, z: 24, yaw: HPI, variant: 'b' },
    { id: 'ost-nord', x: 78, z: -24, yaw: HPI, variant: 'b' },
    { id: 'ost-sued', x: 78, z: 24, yaw: HPI, variant: 'a' },
  ];

  // Kistentrupps (niedrige bis mittlere Deckung, drei Anordnungen).
  const KISTENTRUPP_DEFS = [
    { id: 'losbude-nordwest', x: -13, z: -29.5, yaw: 0.3, variant: 'a' },
    { id: 'losbude-suedost', x: 13, z: 29.5, yaw: 0.3, variant: 'b' },
    { id: 'pavillon-west', x: -61, z: -10, yaw: 0, variant: 'c' },
    { id: 'pavillon-ost', x: 61, z: 10, yaw: Math.PI, variant: 'c' },
    { id: 'bogen-nord', x: 5, z: -57, yaw: -0.4, variant: 'a' },
  ];

  // Wimpelketten (8,4 m Spannweite) kreuzen die vier Ring-Zuläufe.
  const WIMPELKETTE_DEFS = [
    { id: 'nord', x: 0, z: -18, yaw: 0, variant: 'a' },
    { id: 'sued', x: 0, z: 18, yaw: 0, variant: 'b' },
    { id: 'west', x: -18, z: 0, yaw: HPI, variant: 'b' },
    { id: 'ost', x: 18, z: 0, yaw: HPI, variant: 'a' },
  ];

  // Ballon-Buschel (vertikale Akzente, nur die Gewichtsbox kollidiert).
  const BALLONBUESCHEL_DEFS = [
    { id: 'pavillon-west', x: -62.5, z: 7.5, variant: 'a' },
    { id: 'pavillon-ost', x: 62.5, z: -7.5, variant: 'b' },
    { id: 'bogen-nord', x: -7, z: -44, variant: 'a' },
    { id: 'bogen-sued', x: 7, z: 44, variant: 'b' },
    { id: 'ring-suedwest', x: -15, z: 19, variant: 'b' },
    { id: 'ring-nordost', x: 15, z: -19, variant: 'a' },
  ];

  // Platzabschluss: 4 × 4 × 0,35; 42 Nord/Süd, 34 West/Ost auf dem 168 × 136-Rechteck.
  const ABSCHLUSS_HX = 2, ABSCHLUSS_HZ = 0.175, ABSCHLUSS_HOEHE = 4;
  const ABSCHLUSS_DEFS = [];
  (function () {
    let i = 0;
    for (let x = BOUNDS.minX + ABSCHLUSS_HX; x <= BOUNDS.maxX - ABSCHLUSS_HX + 1e-6; x += 4) {
      ABSCHLUSS_DEFS.push({ id: 'nord-' + (i + 1), seite: 'nord', abschnitt: i, x: x, z: BOUNDS.minZ, yaw: 0, variant: i % 2 ? 'b' : 'a' });
      i++;
    }
    i = 0;
    for (let x = BOUNDS.minX + ABSCHLUSS_HX; x <= BOUNDS.maxX - ABSCHLUSS_HX + 1e-6; x += 4) {
      ABSCHLUSS_DEFS.push({ id: 'sued-' + (i + 1), seite: 'sued', abschnitt: i, x: x, z: BOUNDS.maxZ, yaw: 0, variant: i % 2 ? 'b' : 'a' });
      i++;
    }
    i = 0;
    for (let z = BOUNDS.minZ + ABSCHLUSS_HX; z <= BOUNDS.maxZ - ABSCHLUSS_HX + 1e-6; z += 4) {
      ABSCHLUSS_DEFS.push({ id: 'west-' + (i + 1), seite: 'west', abschnitt: i, x: BOUNDS.minX, z: z, yaw: HPI, variant: i % 2 ? 'b' : 'a' });
      i++;
    }
    i = 0;
    for (let z = BOUNDS.minZ + ABSCHLUSS_HX; z <= BOUNDS.maxZ - ABSCHLUSS_HX + 1e-6; z += 4) {
      ABSCHLUSS_DEFS.push({ id: 'ost-' + (i + 1), seite: 'ost', abschnitt: i, x: BOUNDS.maxX, z: z, yaw: HPI, variant: i % 2 ? 'b' : 'a' });
      i++;
    }
  })();

  // Abenddämmerung auf dem Jahrmarkt: indigo-blauer Himmel, warmes Kunstlicht,
  // goldener Rim.
  const RIM = { color: 0xffca8a, intensity: 0.30, power: 3.0 };
  const SKY_COLOR = 0x2f3757;
  const FOG_DENSITY = 0.0024;

  // Punktlichter: beide Paaranzeigen, beide Festplatzbögen, Karussellkrone
  // (Atmen in update).
  const LICHT_DEFS = [
    { name: 'Freifahrt_Licht_Paaranzeige_West', color: 0xfff0d0, base: 5, amp: 0.5, speed: 1.2, phase: 0.3, distance: 14, x: -ANZEIGE_X + 0.8, y: 4.5, z: ANZEIGE_Z_VERSATZ },
    { name: 'Freifahrt_Licht_Paaranzeige_Ost', color: 0xfff0d0, base: 5, amp: 0.5, speed: 1.2, phase: 1.7, distance: 14, x: ANZEIGE_X - 0.8, y: 4.5, z: -ANZEIGE_Z_VERSATZ },
    { name: 'Freifahrt_Licht_Bogen_Nord', color: 0xcff7ea, base: 7, amp: 0.8, speed: 0.9, phase: 0.6, distance: 20, x: 0, y: 9.0, z: -50 },
    { name: 'Freifahrt_Licht_Bogen_Sued', color: 0xffd7b0, base: 7, amp: 0.8, speed: 0.9, phase: 2.2, distance: 20, x: 0, y: 9.0, z: 50 },
    { name: 'Freifahrt_Licht_Karussell', color: 0xffe2a6, base: 8, amp: 0.9, speed: 1.0, phase: 1.1, distance: 24, x: 0, y: 6.2, z: 0 },
    // Riesenrad-Nabe (Dressing-Erweiterung Dezember 2026): warmes Leuchten,
    // weit genug für den Nordwest-Teil des Platzes.
    { name: 'Freifahrt_Licht_Riesenrad', color: 0xffca7a, base: 6, amp: 0.8, speed: 0.7, phase: 2.8, distance: 34, x: -26, y: 9.2, z: -63 },
  ];

  // Lobby-/Menü-Eintrag (Level 17, Stempelpaar).
  const LOBBY_ENTRY = {
    id: MAP_ID,
    param: 'map=' + MAP_ID,
    level: LEVEL,
    title: 'Freifahrt',
    subtitle: 'Der Jahrmarkt – Stempelpaar zwischen Karussellring und Festplatzbögen',
    mode: 'stempelpaar',
    size: '168 × 136 m',
    spawns: 8,
    teams: 2,
    knipser: KNIPSER_DEFS.length,
    paare: PAAR_FOLGE.length,
    phasen: PHASEN,
    phasendauer: PHASE_SECONDS,
    warnung: WARNUNG_SECONDS,
    spielzeit: MATCH_SECONDS,
    stempeldauer: KNIPSER_SECONDS,
    zeitfenster: WINDOW_SECONDS,
    respawn: RESPAWN_SECONDS,
  };

  // Teams: West – Pflaume #713EC4 Raute, Ost – Aprikose #FFB34D Kreis.
  const TEAM_DEFS = [
    { id: 'pflaume', name: 'Pflaume', symbol: 'raute', form: 'raute', color: '#713EC4', seite: 'west', pavillon: 'west', spawnMarker: ['a', 'b', 'c', 'd'] },
    { id: 'aprikose', name: 'Aprikose', symbol: 'kreis', form: 'kreis', color: '#FFB34D', seite: 'ost', pavillon: 'ost', spawnMarker: ['e', 'f', 'g', 'h'] },
  ];

  // Regelwerk des Stempelpaars (nur Daten – die Spielsteuerung setzt sie um).
  const FREIFAHRT_REGELN = {
    modus: 'stempelpaar',
    titel: 'Stempelpaar',
    teamGroesse: TEAM_GROESSE,              // 4 gegen 4
    teams: TEAM_DEFS.map(function (t) {
      return { id: t.id, name: t.name, farbe: t.color, symbol: t.symbol, form: t.form, seite: t.seite, pavillon: t.pavillon, spawnMarker: t.spawnMarker.slice() };
    }),
    spielfeld: {
      breite: BOUNDS.maxX - BOUNDS.minX,    // 168
      tiefe: BOUNDS.maxZ - BOUNDS.minZ,     // 136
      hoehe: RAUM_HOEHE,                    // 12
      begehbarBreite: BOUNDS.maxX - BOUNDS.minX - 2 * ABSCHLUSS_HZ,   // 167,65
      begehbarTiefe: BOUNDS.maxZ - BOUNDS.minZ - 2 * ABSCHLUSS_HZ,    // 135,65
      hoehen: [0, RAMPE_HOEHE / 2, PODEST_HOEHE],   // begehbare Höhen 0 / 0,75 / 1,5 m
      hoechsteBegehbare: PODEST_HOEHE,      // 1,5 m
      hoechsteLandmarke: 17.9,              // Riesenrad (Festplatzbögen: 12 m)
      rotationssymmetrie: '180° um (0, 0): (x, z) → (−x, −z)',
    },
    karussell: { radius: KERN_RADIUS, kernHoehe: KERN_HOEHE, kroneOben: KRONE_OBEN, ringInnen: RING_INNEN, ringAussen: RING_AUSSEN },
    phasen: PHASEN,                         // 12
    phasenSekunden: PHASE_SECONDS,          // 30
    warnungSekunden: WARNUNG_SECONDS,       // 3 (vor jedem Wechsel)
    spielzeit: MATCH_SECONDS,               // 360 s = 6 min
    paarFolge: PAAR_FOLGE.slice(),          // West/Ost → Nord/Süd → …
    paarWechsel: 'zu Beginn jeder Phase',
    startPaar: PAAR_FOLGE[0],
    paare: {
      'west-ost': PAAR_KNIPSER['west-ost'].slice(),
      'nord-sued': PAAR_KNIPSER['nord-sued'].slice(),
    },
    phasenZuordnung: 'gerade Phase (0, 2, …) → WEST/OST, ungerade Phase (1, 3, …) → NORD/SÜD; Phase 12 = Spielende, kein Paar aktiv',
    stempelSekunden: KNIPSER_SECONDS,       // 1 s Bedienung je Knipser
    zeitfensterSekunden: WINDOW_SECONDS,    // höchstens 4 s zwischen zwei Teamkameraden
    punkteProPhase: PUNKTE_PRO_PHASE,       // 1 Punkt je Team und Phase
    punkteZumSieg: PHASEN,                  // 12
    gleichstand: 'unentschieden',
    respawnSekunden: RESPAWN_SECONDS,       // 5 s
    respawnOrt: 'eigener Startpavillon',
    knipser: KNIPSER_DEFS.map(function (k) {
      return {
        id: k.id, x: k.x, z: k.z, richtung: k.richtung, schild: k.schild, variant: k.variant,
        interaktionsradius: KNIPSER_RADIUS, bedienSekunden: KNIPSER_SECONDS,
        aktivStart: k.id === 'west' || k.id === 'ost',
      };
    }),
  };

  // Phase → aktive Knipser (reine Zuordnung, passend zu paaranzeige.js:
  // WEST/OST bei geradem Index, NORD/SÜD bei ungeradem, Index 12 = Ende).
  function aktivesPaar(phaseIndex) {
    if (typeof phaseIndex !== 'number' || !Number.isInteger(phaseIndex)) return [];
    if (phaseIndex < 0 || phaseIndex > PHASEN) return [];
    if (phaseIndex === PHASEN) return [];
    return PAAR_KNIPSER[PAAR_FOLGE[phaseIndex % 2]].slice();
  }

  function normalisierePhase(phaseIndex) {
    if (!Number.isInteger(phaseIndex) || phaseIndex < 0 || phaseIndex > PHASEN) {
      throw new RangeError('Freifahrt: phaseIndex muss ganzzahlig zwischen 0 und ' + PHASEN + ' liegen.');
    }
    return phaseIndex;
  }

  // ---------------------------------------------------------------------------
  // Statisches Backen (wie klanggarten.js): je Material bündeln, Vertexfarben
  // (Festplatzboden, Karussellkern) und InstancedMesh (Losbuden-Schrift)
  // bleiben erhalten. Nicht gebacken werden Meshes mit userData.noBake – der
  // Builder markiert vorher den ganzen Teilbaum der keepGroups (Fahrkarten-
  // knipser, Paaranzeigen, Karussellkrone, Lichter). Unsichtbare Meshes werden
  // übersprungen. Schlägt das Backen fehl, bleibt der Baum stehen.
  // ---------------------------------------------------------------------------
  function bakeWorld(T, root) {
    const invRoot = new T.Matrix4().copy(root.matrixWorld).invert();
    const buckets = new Map();
    const v = new T.Vector3();
    const m4 = new T.Matrix4();
    const n3 = new T.Matrix3();
    const instM = new T.Matrix4();
    const tmpM = new T.Matrix4();

    function readPart(mesh, matrix, material, start, count, indexed) {
      if (!material || !(count > 0)) return;
      const geo = mesh.geometry;
      const pos = geo.attributes.position;
      if (!pos) return;
      const nor = geo.attributes.normal || null;
      const uv = geo.attributes.uv || null;
      const col = geo.attributes.color || null;
      const flip = matrix.determinant() < 0;
      const sig = (nor ? 'n' : '-') + (uv ? 'u' : '-') + (col ? 'c' : '-');
      const cast = mesh.castShadow ? 1 : 0;
      const recv = mesh.receiveShadow ? 1 : 0;
      const order = mesh.renderOrder || 0;
      const key = material.uuid + '|' + cast + recv + '|' + order + '|' + sig;
      let b = buckets.get(key);
      if (!b) {
        b = { material: material, cast: cast, recv: recv, order: order, nor: !!nor, uv: !!uv, col: !!col, parts: [], total: 0 };
        buckets.set(key, b);
      }
      const P = new Float32Array(count * 3);
      const N = nor ? new Float32Array(count * 3) : null;
      const U = uv ? new Float32Array(count * 2) : null;
      const C = col ? new Float32Array(count * 3) : null;
      n3.getNormalMatrix(matrix);
      const index = indexed ? geo.index : null;
      for (let i = 0; i < count; i++) {
        let o = i;
        if (flip) {
          const base = i - (i % 3);
          const r = i % 3;
          o = base + (r === 0 ? 2 : r === 1 ? 1 : 0);
        }
        const vi = index ? index.getX(start + o) : (start + o);
        v.fromBufferAttribute(pos, vi).applyMatrix4(matrix);
        P[i * 3] = v.x; P[i * 3 + 1] = v.y; P[i * 3 + 2] = v.z;
        if (N) {
          v.fromBufferAttribute(nor, vi).applyMatrix3(n3).normalize();
          N[i * 3] = v.x; N[i * 3 + 1] = v.y; N[i * 3 + 2] = v.z;
        }
        if (U) { U[i * 2] = uv.getX(vi); U[i * 2 + 1] = uv.getY(vi); }
        if (C) { C[i * 3] = col.getX(vi); C[i * 3 + 1] = col.getY(vi); C[i * 3 + 2] = col.getZ(vi); }
      }
      b.parts.push({ P: P, N: N, U: U, C: C, count: count });
      b.total += count;
    }

    root.traverse(function (o) {
      if (!o.isMesh) return;
      if (o.visible === false) return;
      if (o.userData && o.userData.noBake) return;
      const geo = o.geometry;
      if (!geo || !geo.attributes || !geo.attributes.position) return;
      m4.multiplyMatrices(invRoot, o.matrixWorld);
      const indexed = !!geo.index;
      if (Array.isArray(o.material)) {
        const groups = (geo.groups && geo.groups.length)
          ? geo.groups
          : [{ start: 0, count: indexed ? geo.index.count : geo.attributes.position.count, materialIndex: 0 }];
        for (let gi = 0; gi < groups.length; gi++) {
          const gr = groups[gi];
          const mat = o.material[gr.materialIndex == null ? 0 : gr.materialIndex];
          readPart(o, m4, mat, gr.start, gr.count, indexed);
        }
        return;
      }
      const full = indexed ? geo.index.count : geo.attributes.position.count;
      if (o.isInstancedMesh) {
        for (let i = 0; i < o.count; i++) {
          o.getMatrixAt(i, instM);
          tmpM.multiplyMatrices(m4, instM);
          readPart(o, tmpM, o.material, 0, full, indexed);
        }
        return;
      }
      readPart(o, m4, o.material, 0, full, indexed);
    });

    const merged = new T.Group();
    merged.name = 'Freifahrt17_Gebaeude';
    buckets.forEach(function (b) {
      const total = b.total;
      if (!total) return;
      const P = new Float32Array(total * 3);
      const N = b.nor ? new Float32Array(total * 3) : null;
      const U = b.uv ? new Float32Array(total * 2) : null;
      const C = b.col ? new Float32Array(total * 3) : null;
      let o = 0;
      for (let i = 0; i < b.parts.length; i++) {
        const p = b.parts[i];
        P.set(p.P, o * 3);
        if (N) N.set(p.N, o * 3);
        if (U) U.set(p.U, o * 2);
        if (C) C.set(p.C, o * 3);
        o += p.count;
      }
      const g = new T.BufferGeometry();
      g.setAttribute('position', new T.BufferAttribute(P, 3));
      if (N) g.setAttribute('normal', new T.BufferAttribute(N, 3));
      if (U) g.setAttribute('uv', new T.BufferAttribute(U, 2));
      if (C) g.setAttribute('color', new T.BufferAttribute(C, 3));
      g.computeBoundingBox();
      g.computeBoundingSphere();
      const mesh = new T.Mesh(g, b.material);
      mesh.name = 'Freifahrt_' + (b.material.name || (b.material.color ? b.material.color.getHexString() : 'Material'));
      mesh.castShadow = !!b.cast;
      mesh.receiveShadow = !!b.recv;
      mesh.renderOrder = b.order;
      merged.add(mesh);
    });
    return merged;
  }

  function markNoBake(obj) {
    obj.traverse(function (o) { o.userData.noBake = true; });
  }

  // ---------------------------------------------------------------------------
  // Textur-Nachholung für die Bausteine ohne eigene Textur (Muster wie
  // klanggarten.js)
  // ---------------------------------------------------------------------------
  // Gemeinsame, nahtlos kachelnde Kies-DataTexture (128 × 128, Grauwerte
  // 0,84…1,0): periodisches Wert-Rauschen in drei Oktaven plus feine helle und
  // dunkle Sprenkel (Jahrmarkt-Kies unter dem Abendlicht). Sie wird als map auf
  // alle nicht leuchtenden MeshStandardMaterialien ohne eigene Textur gelegt
  // (Leuchtflächen mit emissive bleiben unangetastet). Fehlende oder zu grobe
  // UVs werden durch eine Box-Projektion in Metern ersetzt (eine Kachel ≈ 1,25 m).
  const FREIFAHRT_TEXTURE_NAME = 'Freifahrt_Kieskorn';
  const FREIFAHRT_UV_SCALE = 0.8;
  let kiesTextureCache = null;

  function makeKiesTexture(T) {
    if (kiesTextureCache) return kiesTextureCache;
    const N = 128;
    const data = new Uint8Array(N * N * 4);
    function hash(ix, iz) {
      const s = Math.sin(ix * 127.1 + iz * 311.7 + 0.53) * 43758.5453;
      return s - Math.floor(s);
    }
    function vnoise(x, z, period) {
      const xi = Math.floor(x), zi = Math.floor(z);
      const xf = x - xi, zf = z - zi;
      const sx = xf * xf * (3 - 2 * xf), sz = zf * zf * (3 - 2 * zf);
      const x0 = ((xi % period) + period) % period, x1 = (x0 + 1) % period;
      const z0 = ((zi % period) + period) % period, z1 = (z0 + 1) % period;
      const a = hash(x0, z0), b = hash(x1, z0), c = hash(x0, z1), d = hash(x1, z1);
      return a + (b - a) * sx + (c - a) * sz + (a - b - c + d) * sx * sz;
    }
    for (let z = 0; z < N; z++) {
      for (let x = 0; x < N; x++) {
        const u = x / N, v = z / N;
        const n = 0.45 * vnoise(u * 8, v * 8, 8) + 0.3 * vnoise(u * 16, v * 16, 16) + 0.25 * vnoise(u * 32, v * 32, 32);
        let val = 0.88 + 0.12 * n;
        // Kies-Sprenkel: feine helle/dunkle Körner (2×2-Blöcke)
        const hx = Math.floor(x / 2), hz = Math.floor(z / 2);
        const speck = hash(hx + 3.1, hz + 17.7);
        if (speck > 0.98) val = Math.min(1, val + 0.09);
        else if (speck < 0.015) val = val * 0.93;
        const c = Math.max(0, Math.min(255, Math.round(val * 255)));
        const i = (z * N + x) * 4;
        data[i] = c; data[i + 1] = c; data[i + 2] = c; data[i + 3] = 255;
      }
    }
    const tex = new T.DataTexture(data, N, N, T.RGBAFormat);
    tex.name = FREIFAHRT_TEXTURE_NAME;
    tex.wrapS = T.RepeatWrapping;
    tex.wrapT = T.RepeatWrapping;
    tex.magFilter = T.LinearFilter;
    tex.minFilter = T.LinearMipmapLinearFilter;
    tex.generateMipmaps = true;
    if (T.SRGBColorSpace && 'colorSpace' in tex) tex.colorSpace = T.SRGBColorSpace;
    tex.needsUpdate = true;
    kiesTextureCache = tex;
    return tex;
  }

  // Box-Projektion in Metern (ersetzt vorhandene UVs, idempotent je Geometrie).
  function applyKiesUV(T, geo) {
    if (!geo || geo.userData.freifahrtKiesUv) return;
    const pos = geo.attributes.position, nor = geo.attributes.normal;
    if (!pos || !nor) return;
    const uv = new Float32Array(pos.count * 2);
    for (let i = 0; i < pos.count; i++) {
      const nx = Math.abs(nor.getX(i)), ny = Math.abs(nor.getY(i)), nz = Math.abs(nor.getZ(i));
      let u, v;
      if (ny >= nx && ny >= nz) { u = pos.getX(i); v = pos.getZ(i); }        // oben/unten
      else if (nx >= nz) { u = pos.getZ(i); v = pos.getY(i); }               // +X/−X
      else { u = pos.getX(i); v = pos.getY(i); }                             // +Z/−Z
      uv[i * 2] = u * FREIFAHRT_UV_SCALE;
      uv[i * 2 + 1] = v * FREIFAHRT_UV_SCALE;
    }
    geo.setAttribute('uv', new T.BufferAttribute(uv, 2));
    geo.userData.freifahrtKiesUv = true;
  }

  // Legt die Kieskorn-Textur auf alle passenden Materialien eines Prototyps.
  function applyProtoTextures(T, proto) {
    if (!proto || !proto.traverse) return 0;
    const tex = makeKiesTexture(T);
    let added = 0;
    proto.traverse(function (o) {
      if (!o.isMesh || !o.geometry) return;
      const mats = Array.isArray(o.material) ? o.material : [o.material];
      let touched = false;
      for (let k = 0; k < mats.length; k++) {
        const m = mats[k];
        if (!m || !m.isMeshStandardMaterial || m.map) continue;
        if (m.transparent || (m.opacity != null && m.opacity < 1)) continue;
        const e = m.emissive;
        const eInt = m.emissiveIntensity != null ? m.emissiveIntensity : 1;
        if (e && (e.r + e.g + e.b) * eInt > 0.12) continue; // Leuchtmaterial
        if (!e || (e.r + e.g + e.b) > 0.12) continue;
        m.map = tex;
        m.userData = m.userData || {};
        m.userData.kiesTexture = FREIFAHRT_TEXTURE_NAME;
        m.needsUpdate = true;
        added++;
        touched = true;
      }
      if (touched) applyKiesUV(T, o.geometry);
    });
    return added;
  }

  // Abendliche Jahrmarktstimmung: Standardlichter der Szene (Hemisphäre,
  // Sonne, Fill) auf warmes Dämmerlicht setzen, bevor die eigenen Lichter
  // dazukommen.
  function tuneLights(scene) {
    scene.traverse(function (o) {
      if (o.isHemisphereLight) {
        o.color.setHex(0x9aa6d6);
        o.groundColor.setHex(0x51453f);
        o.intensity = 0.78;
      } else if (o.isDirectionalLight) {
        if (o.castShadow) { o.color.setHex(0xffd7a8); o.intensity = 1.7; }
        else { o.color.setHex(0x8ea2dc); o.intensity = 0.42; }
      }
    });
  }

  // ---------------------------------------------------------------------------
  // Karten-Builder
  // ---------------------------------------------------------------------------
  function build(T, scene, A) {
    if (!T || !scene) throw new Error('Freifahrt.build: THREE und scene werden benötigt.');
    if (!A || !A.festplatzboden || !A.platzabschluss || !A.startpavillon || !A.ausgangsblende ||
        !A.karussellkern || !A.karussellkrone || !A.ringsegment || !A.fahrkartenknipser ||
        !A.paaranzeige || !A.losbude || !A.seitenpodest || !A.podestrampe ||
        !A.festplatzbogen || !A.zuckerwagen) {
      throw new Error('Freifahrt.build: window.FREIFAHRT_ASSETS fehlt oder unvollständig (freifahrt-assets.bundle.js noch nicht geladen?).');
    }

    try { tuneLights(scene); } catch (_) { /* Lichtstimmung ist optional */ }

    const root = new T.Group();
    root.name = 'Freifahrt17_Welt';

    const solids = [];     // Bewegung/Schüsse: shape box/ramp/cyl (yaw, top, far, bei Überkopf bottom)
    const obstacles = [];  // Fahrzeug-/Rover-Kollision: { x, z, r, kind }
    const items = [];      // keine enterPoints-Items; Steuerung über fahrkartenknipser/paaranzeigen
    const ladders = [];
    const protoCache = new Map();
    const keepGroups = [];

    // --- Solid-/Obstacle-Helfer -----------------------------------------------
    // far ist Pflicht: game.js filtert Solids vorab über die Distanz zum
    // Mittelpunkt (firstHit/supportAt nutzen s.far, sonst s.r).
    function solidBox(cx, cz, hx, hz, top, opts) {
      const s = Object.assign({
        shape: 'box', x: cx, z: cz, yaw: 0, hx: hx, hz: hz, top: top,
        far: Math.hypot(hx, hz),
      }, opts || {});
      solids.push(s);
      return s;
    }
    // Rampe: Höhe = y0 + slopeX·lx + slopeZ·lz in lokalen Koordinaten (Drehung yaw).
    function solidRamp(cx, cz, y0, yaw, slopeX, slopeZ, hx, hz, opts) {
      const s = Object.assign({
        shape: 'ramp', x: cx, z: cz, yaw: yaw || 0, y0: y0, slopeX: slopeX, slopeZ: slopeZ,
        hx: hx, hz: hz, far: Math.hypot(hx, hz),
      }, opts || {});
      solids.push(s);
      return s;
    }
    // Punkt in lokalen Gruppenkoordinaten (Drehung yaw, wie THREE.rotation.y).
    function localPoint(cx, cz, yaw, lx, lz) {
      const c = Math.cos(yaw || 0), sn = Math.sin(yaw || 0);
      const x = cx + lx * c + lz * sn, z = cz - lx * sn + lz * c;
      // Rundungsreste (z. B. 2,3e−16 bei 90°) auf glatte Null ziehen.
      return { x: Math.abs(x) < 1e-9 ? 0 : x, z: Math.abs(z) < 1e-9 ? 0 : z };
    }
    // Rechteckigen Blocker für den Rover mit Kreisen belegen.
    function obstacleBox(cx, cz, yaw, hx, hz, kind) {
      const along = hx >= hz;
      const halfLen = along ? hx : hz;
      const halfWid = along ? hz : hx;
      const r = Math.max(0.6, halfWid + 0.08);
      const offset = Math.max(0, halfLen - r);
      const n = offset > 0 ? Math.max(2, Math.ceil((2 * offset) / (r * 1.2)) + 1) : 1;
      const c = Math.cos(yaw || 0), s = Math.sin(yaw || 0);
      for (let i = 0; i < n; i++) {
        const t = n === 1 ? 0 : (-1 + (2 * i) / (n - 1)) * offset;
        const lx = along ? t : 0, lz = along ? 0 : t;
        obstacles.push({ x: cx + lx * c + lz * s, z: cz - lx * s + lz * c, r: r, kind: kind });
      }
    }

    // --- Platzieren: ein Prototyp je (Baustein, Variante), Klone teilen Materialien
    function getProto(kind, factory, variant) {
      const key = kind + '|' + (variant == null ? '' : variant);
      let proto = protoCache.get(key);
      if (!proto) {
        if (typeof factory !== 'function') throw new Error('Freifahrt.build: Asset fehlt: ' + kind);
        proto = variant == null ? factory() : factory(variant);
        applyProtoTextures(T, proto);
        protoCache.set(key, proto);
      }
      return proto;
    }
    function place(factory, kind, x, z, yaw, opts) {
      opts = opts || {};
      const proto = getProto(kind, factory, opts.variant);
      const g = proto.clone(true);
      g.position.set(x, opts.y != null ? opts.y : 0, z);
      g.rotation.y = yaw || 0;
      root.add(g);
      if (opts.keep) keepGroups.push(g);
      return g;
    }
    // Frische Instanz aus der Fabrik (nie geklont) für Gruppen mit eigenen
    // Funktionen, Animationen oder Texturen: Fahrkartenknipser, Paaranzeigen,
    // Karussellkrone.
    function fresh(factory, kind, x, z, yaw, opts) {
      opts = opts || {};
      if (typeof factory !== 'function') throw new Error('Freifahrt.build: Asset fehlt: ' + kind);
      const g = factory(opts.variant);
      g.position.set(x, opts.y != null ? opts.y : 0, z);
      g.rotation.y = yaw || 0;
      root.add(g);
      keepGroups.push(g);
      return g;
    }

    // =========================================================================
    // 1 · Festplatzboden (168 × 0,4 × 136, Oberkante y = 0), rein visuell
    // =========================================================================
    const feldbodenMesh = place(A.festplatzboden, 'festplatzboden', 0, 0, 0, { y: FLOOR_Y, variant: 'a' });
    const feldboden = {
      x: 0, y: FLOOR_Y, z: 0, variant: 'a',
      breite: BOUNDS.maxX - BOUNDS.minX, tiefe: BOUNDS.maxZ - BOUNDS.minZ, hoehe: 0.4,
      unten: -0.4, oben: FLOOR_Y,
      ring: { innenradius: RING_INNEN, aussenradius: RING_AUSSEN, breite: RING_BREITE },
      mesh: feldbodenMesh,
    };

    // =========================================================================
    // 2 · Platzabschluss (152 Segmente, 4 × 4 × 0,35) auf dem 168 × 136-Rechteck
    // =========================================================================
    const platzabschluesse = [];
    for (const def of ABSCHLUSS_DEFS) {
      const mesh = place(A.platzabschluss, 'platzabschluss', def.x, def.z, def.yaw, { y: FLOOR_Y, variant: def.variant });
      const col = mesh.userData && mesh.userData.colliders && mesh.userData.colliders[0];
      const hx = col ? col.size[0] / 2 : ABSCHLUSS_HX;
      const hz = col ? col.size[2] / 2 : ABSCHLUSS_HZ;
      const top = col ? col.center[1] + col.size[1] / 2 : ABSCHLUSS_HOEHE;
      solidBox(def.x, def.z, hx, hz, top, {
        yaw: def.yaw, wall: true, walk: false, platzabschluss: true, seite: def.seite, abschnitt: def.abschnitt, variant: def.variant,
      });
      obstacleBox(def.x, def.z, def.yaw, hx, hz, 'platzabschluss');
      platzabschluesse.push({
        id: def.id, seite: def.seite, index: def.abschnitt, x: def.x, y: FLOOR_Y, z: def.z, yaw: def.yaw, variant: def.variant,
        hx: hx, hz: hz, hoehe: top, oben: top, mesh: mesh,
      });
    }

    // =========================================================================
    // 3 · Karussellkern (r = 7, y 0…3,2) mit Vollzylinder-Kollision, bei (0, 0)
    // =========================================================================
    const kernMesh = place(A.karussellkern, 'karussellkern', 0, 0, 0, { y: FLOOR_Y, variant: 'a' });
    const kernCol = (kernMesh.userData && kernMesh.userData.collider) || {};
    const kernRadius = kernCol.radius || KERN_RADIUS;
    const kernHoehe = kernCol.height || KERN_HOEHE;
    const kernSolid = {
      shape: 'cyl', x: 0, z: 0, r: kernRadius, top: kernHoehe, walk: false, wall: true,
      far: kernRadius, karussellkern: true, variant: 'a',
    };
    solids.push(kernSolid);
    obstacles.push({ x: 0, z: 0, r: kernRadius, kind: 'karussellkern' });
    const karussellkern = {
      id: 'karussellkern', x: 0, y: FLOOR_Y, z: 0, yaw: 0, variant: 'a',
      radius: kernRadius, durchmesser: 2 * kernRadius, hoehe: kernHoehe, oben: kernHoehe,
      begehbar: false, dekorativ: false,
      kollision: { type: 'cylinder', radius: kernRadius, height: kernHoehe, walkable: false, static: true },
      solid: kernSolid,
      mesh: kernMesh,
    };

    // =========================================================================
    // 4 · Karussellkrone bei y = 3,2 (bis y = 10,0): dekorativ, ohne Kollision,
    //     dreht per AnimationMixer (Clip „Kronenkarussell_Umlauf", 48 s)
    // =========================================================================
    const kroneMesh = fresh(A.karussellkrone, 'karussellkrone', 0, 0, 0, { y: KRONE_Y, variant: 'a' });
    const kroneClip = (kroneMesh.animations && kroneMesh.animations[0]) || null;
    let kroneMixer = null;
    if (kroneClip) {
      kroneMixer = new T.AnimationMixer(kroneMesh);
      kroneMixer.clipAction(kroneClip).play();
    }
    const karussellkrone = {
      id: 'karussellkrone', x: 0, y: KRONE_Y, z: 0, yaw: 0, variant: 'a',
      durchmesser: 2 * kernRadius, hoehe: KRONE_HOEHE, oben: KRONE_OBEN,
      dekorativ: true, kollision: false,
      clipName: kroneClip ? kroneClip.name : null,
      clipDauer: kroneClip ? kroneClip.duration : 0,
      mixer: kroneMixer,
      mesh: kroneMesh,
    };

    // =========================================================================
    // 5 · Ringsegmente (8) bei (0, 0), rotation.y = i · 45°, rein visuell
    // =========================================================================
    const ringsegmente = [];
    for (let i = 0; i < RING_SEGMENTE; i++) {
      const variant = i % 2 === 0 ? 'a' : 'b';
      const yaw = i * RING_SWEEP;
      const mesh = place(A.ringsegment, 'ringsegment', 0, 0, yaw, { y: FLOOR_Y, variant: variant });
      ringsegmente.push({
        id: 'ring-' + (i + 1), index: i, winkelGrad: i * 45, rotationY: yaw,
        x: 0, y: FLOOR_Y, z: 0, variant: variant,
        innenradius: RING_INNEN, aussenradius: RING_AUSSEN, breite: RING_BREITE,
        segmentWinkel: 45, hoehe: 0.08, oben: FLOOR_Y, kollision: false,
        mesh: mesh,
      });
    }

    // =========================================================================
    // 6 · Fahrkartenknipser (4), frisch aus der Fabrik: WESTEN/OSTEN/NORDEN/SÜDEN
    // =========================================================================
    const fahrkartenknipser = [];
    const knipserById = {};
    for (const def of KNIPSER_DEFS) {
      const g = fresh(A.fahrkartenknipser, 'fahrkartenknipser', def.x, def.z, 0, { y: FLOOR_Y, variant: def.variant });
      const ud = g.userData || {};
      const dim = ud.dimensions || { width: 1.2, depth: 0.8, height: 1.4 };
      const hx = dim.width / 2, hz = dim.depth / 2, top = dim.height;
      const radius = ud.interactionRadius || KNIPSER_RADIUS;
      const solid = solidBox(def.x, def.z, hx, hz, top, {
        yaw: 0, wall: true, walk: false, knipser: true, knipserId: def.id, variant: def.variant,
      });
      obstacleBox(def.x, def.z, 0, hx, hz, 'fahrkartenknipser');
      const entry = {
        id: def.id, variant: def.variant, richtung: def.richtung, schild: def.schild,
        name: g.name, x: def.x, y: FLOOR_Y, z: def.z, yaw: 0,
        breite: dim.width, tiefe: dim.depth, hoehe: dim.height, oben: top,
        interactionRadius: radius, interaktionsradius: radius,
        interactionDuration: ud.interactionDuration || KNIPSER_SECONDS,
        bedienSekunden: ud.interactionDuration || KNIPSER_SECONDS,
        interactionAnchor: (ud.interactionAnchor || [0, 0, 0]).slice(),
        solid: solid,
        kollision: { shape: 'box', hx: hx, hz: hz, top: top },
        mesh: g,
        // Vorhandene Steuerfunktionen des Moduls (setActive, setStamped, resetStamps, getState).
        setActive: function (wert) { g.setActive(wert); return entry.getState(); },
        setStamped: function (team, wert) { g.setStamped(team, wert === undefined ? true : wert); return entry.getState(); },
        resetStamps: function () { g.resetStamps(); return entry.getState(); },
        getState: function () { return g.getState(); },
      };
      fahrkartenknipser.push(entry);
      knipserById[def.id] = entry;
    }
    const knipser = fahrkartenknipser;

    // =========================================================================
    // 7 · Paaranzeigen (2), frisch aus der Fabrik, über dem Ausgangsbereich
    //     der Pavillons an der feldzugewandten Traufe (y = 3,16)
    // =========================================================================
    const paaranzeigen = [];
    let anzeigeStand = { phaseIndex: 0, remainingSeconds: PHASE_SECONDS, scores: { pflaume: 0, aprikose: 0 } };
    for (const def of ANZEIGE_DEFS) {
      const g = fresh(A.paaranzeige, 'paaranzeige', def.x, def.z, def.yaw, { y: def.y, variant: def.variant });
      const entry = {
        id: def.id, variant: def.variant, pavillon: def.pavillon,
        name: g.name, x: def.x, y: def.y, z: def.z, yaw: def.yaw,
        breite: ANZEIGE_BREITE, hoehe: ANZEIGE_HOEHE, tiefe: ANZEIGE_TIEFE, oben: def.y + ANZEIGE_HOEHE,
        leseseite: def.id === 'west' ? 'ost' : 'west',
        mesh: g,
        // Vorhandene Steuerfunktionen des Moduls (setState, dispose).
        setState: function (s) { g.setState(s || {}); return entry; },
        dispose: function () { g.dispose(); },
      };
      paaranzeigen.push(entry);
    }

    // --- Steuerhelfer um die vorhandenen Modulfunktionen ----------------------
    function knipserAktivieren(phaseIndex) {
      const p = normalisierePhase(phaseIndex);
      const aktiv = aktivesPaar(p);
      for (const k of fahrkartenknipser) k.setActive(aktiv.indexOf(k.id) >= 0);
      return aktiv;
    }
    function setAnzeige(opts) {
      opts = opts || {};
      const hatPhase = opts.phaseIndex != null;
      if (hatPhase) normalisierePhase(opts.phaseIndex);
      if (opts.remainingSeconds != null && !Number.isFinite(opts.remainingSeconds)) {
        throw new TypeError('Freifahrt.setAnzeige: remainingSeconds muss eine endliche Zahl sein.');
      }
      if (opts.scores != null) {
        if (typeof opts.scores !== 'object') throw new TypeError('Freifahrt.setAnzeige: scores muss ein Objekt sein.');
        for (const teamId of Object.keys(opts.scores)) {
          if (teamId !== 'pflaume' && teamId !== 'aprikose') {
            throw new RangeError('Freifahrt.setAnzeige: unbekanntes Team in scores: ' + teamId);
          }
        }
      }
      // Modul setState auf beide Anzeigen (Teilupdates erlaubt, wirft bei ungültigen Werten).
      for (const a of paaranzeigen) a.mesh.setState(opts);
      const vorher = anzeigeStand.phaseIndex;
      const phaseIndex = hatPhase ? opts.phaseIndex : vorher;
      const phaseWechsel = hatPhase && phaseIndex !== vorher;
      let remainingSeconds;
      if (phaseIndex === PHASEN) remainingSeconds = 0;
      else if (opts.remainingSeconds != null) remainingSeconds = Math.max(0, Math.min(PHASE_SECONDS, opts.remainingSeconds));
      else if (phaseWechsel) remainingSeconds = PHASE_SECONDS;
      else remainingSeconds = anzeigeStand.remainingSeconds;
      const scores = opts.scores
        ? {
          pflaume: opts.scores.pflaume != null ? opts.scores.pflaume : anzeigeStand.scores.pflaume,
          aprikose: opts.scores.aprikose != null ? opts.scores.aprikose : anzeigeStand.scores.aprikose,
        }
        : { pflaume: anzeigeStand.scores.pflaume, aprikose: anzeigeStand.scores.aprikose };
      anzeigeStand = { phaseIndex: phaseIndex, remainingSeconds: remainingSeconds, scores: scores };
      if (hatPhase) knipserAktivieren(phaseIndex);
      return getAnzeige();
    }
    function getAnzeige() {
      const aktiv = aktivesPaar(anzeigeStand.phaseIndex);
      const p = anzeigeStand.phaseIndex;
      return {
        phaseIndex: p,
        remainingSeconds: anzeigeStand.remainingSeconds,
        scores: { pflaume: anzeigeStand.scores.pflaume, aprikose: anzeigeStand.scores.aprikose },
        aktivesPaar: aktiv,
        paarId: aktiv.length ? PAAR_FOLGE[p % 2] : null,
        paarLabel: aktiv.length ? PAAR_LABEL[PAAR_FOLGE[p % 2]] : null,
        warnung: p < PHASEN - 1 && anzeigeStand.remainingSeconds > 0 && anzeigeStand.remainingSeconds <= WARNUNG_SECONDS,
        beendet: p === PHASEN,
      };
    }
    function setAktiv(id, wert) {
      const k = knipserById[id];
      if (!k) throw new RangeError('Freifahrt.setAktiv: unbekannter Fahrkartenknipser: ' + id);
      return k.setActive(wert);
    }
    function setStempel(id, team, wert) {
      const k = knipserById[id];
      if (!k) throw new RangeError('Freifahrt.setStempel: unbekannter Fahrkartenknipser: ' + id);
      return k.setStamped(team, wert === undefined ? true : wert);
    }
    function setStempelPaar(paarId, team, wert) {
      const ids = PAAR_KNIPSER[paarId];
      if (!ids) throw new RangeError('Freifahrt.setStempelPaar: unbekanntes Paar: ' + paarId);
      const out = {};
      for (const id of ids) out[id] = knipserById[id].setStamped(team, wert === undefined ? true : wert);
      return out;
    }
    function getKnipser() {
      const out = {};
      for (const k of fahrkartenknipser) out[k.id] = k.getState();
      return out;
    }
    function knipserZuruecksetzen(id) {
      if (id != null) {
        const k = knipserById[id];
        if (!k) throw new RangeError('Freifahrt.knipserZuruecksetzen: unbekannter Fahrkartenknipser: ' + id);
        k.resetStamps();
        return getKnipser();
      }
      for (const k of fahrkartenknipser) k.resetStamps();
      return getKnipser();
    }

    // =========================================================================
    // 8 · Startpavillons (2) bei (∓70, 0): 7 Modul-Collider, 4 Spawn-Anker,
    //     Ausgänge Nord/Süd (4 m lichte Breite) → 8 Spawns
    // =========================================================================
    const startpavillons = [];
    for (const def of PAVILLON_DEFS) {
      const mesh = place(A.startpavillon, 'startpavillon', def.x, def.z, def.yaw, { y: FLOOR_Y, variant: def.variant });
      const ud = mesh.userData || {};
      const teile = [];
      for (const c of (ud.colliders || [])) {
        const p = localPoint(def.x, def.z, def.yaw, c.center[0], c.center[2]);
        const cy = FLOOR_Y + c.center[1];
        const bottom = cy - c.size[1] / 2;
        const top = cy + c.size[1] / 2;
        const hx = c.size[0] / 2, hz = c.size[2] / 2;
        const opts = {
          yaw: def.yaw, wall: true, walk: false,
          startpavillon: true, pavillonId: def.id, pavillonTeil: c.name,
        };
        // Die Dachunterkante (y 2,72…2,84) ist ein Überkopf-Solid: darunter bleibt frei.
        if (bottom > 0.05) opts.bottom = bottom;
        solidBox(p.x, p.z, hx, hz, top, opts);
        if (bottom <= 0.05) obstacleBox(p.x, p.z, def.yaw, hx, hz, 'startpavillon');
        teile.push({ name: c.name, x: p.x, y: cy, z: p.z, hx: hx, hz: hz, bottom: bottom, top: top });
      }
      const ausgaenge = (ud.exits || []).map(function (ex) {
        const p = localPoint(def.x, def.z, def.yaw, ex.position[0], ex.position[2]);
        return {
          name: ex.name, direction: ex.direction.slice(),
          x: p.x, y: FLOOR_Y + ex.position[1], z: p.z, yaw: (ex.yaw || 0) + def.yaw,
          clearWidth: ex.clearWidth, clearHeight: ex.clearHeight,
          breite: ex.clearWidth, hoehe: ex.clearHeight,
        };
      });
      const spawnAnchors = (ud.spawnAnchors || []).map(function (a, i) {
        const p = localPoint(def.x, def.z, def.yaw, a.position[0], a.position[2]);
        // QA-Fix (Bericht 3, Dezember 2026): Die Anker sitzen knapp außerhalb
        // der Pavillon-Ausgänge (Modell startpavillon.js) — im Pavilloninneren
        // stand die Third-Person-Kamera (4,8 m hinter der Figur, ca. 3,0 m über
        // deren Füßen) über der Decke (2,72–2,84 m) in der Dachzone, und der
        // erste Frame war nur der graue Kasten. Der Blick geht je Pavillon auf
        // ein festes Blickziel: Ost → Riesenrad (Hero-Landmarke), West →
        // Karussellkrone, 5 m nach Norden versetzt (Jahrmarktmotiv, beide
        // Festplatzbögen im Rahmen; der Versatz hält die Blicklinie der
        // Süd-Anker frei am Ballonbüschel pavillon-west (−62,5 | 7,5) vorbei).
        // Die Kamera bleibt so außerhalb des Pavillons unter freiem
        // Himmel, der Yaw wird danach von nichts überschrieben (game.js setzt
        // input.yaw beim Spawn auf den Anker-Yaw). Die Ankerpositionen sind
        // 180°-rotationssymmetrisch ((x, z) → (−x, −z)); nur die Blickziele
        // sind wie die Landmarken selbst unsymmetrisch (ein Riesenrad,
        // Nordwest).
        const ziel = def.id === 'ost'
          ? { x: RIESENRAD_DEFS[0].x, z: RIESENRAD_DEFS[0].z }
          : { x: 0, z: -5 };
        const yaw = Math.atan2(ziel.x - p.x, ziel.z - p.z);
        return {
          name: a.name, marker: SPAWN_MARKER[startpavillons.length * TEAM_GROESSE + i] || String.fromCharCode(97 + startpavillons.length * TEAM_GROESSE + i),
          index: i, team: def.team, pavillon: def.id,
          x: p.x, y: FLOOR_Y + a.position[1], z: p.z, yaw: yaw,
        };
      });
      const dim = ud.dimensions || { width: 12, depth: 10, height: 4 };
      startpavillons.push({
        id: def.id, variant: def.variant, team: def.team, teamName: def.teamName,
        symbol: def.symbol, color: def.color,
        moduleTeam: ud.team, moduleSymbol: ud.teamSymbol, moduleColor: ud.teamColor,
        x: def.x, y: FLOOR_Y, z: def.z, yaw: def.yaw,
        breite: dim.width, tiefe: dim.depth, hoehe: dim.height, oben: dim.height,
        spawnAnchors: spawnAnchors,
        spawnMarker: spawnAnchors.map(function (a) { return a.marker; }),
        ausgaenge: ausgaenge,
        exitNames: ausgaenge.map(function (e) { return e.name; }),
        roofWalkable: false,
        teile: teile,
        mesh: mesh,
      });
    }

    // Spawnpunkte (a–d West, e–h Ost) aus den Spawn-Ankern der Pavillons.
    const spawns = [];
    const spawnpunkte = [];
    for (const pv of startpavillons) {
      for (const a of pv.spawnAnchors) {
        spawns.push({ x: a.x, z: a.z, yaw: a.yaw, team: a.team });
        spawnpunkte.push({
          marker: a.marker, index: spawnpunkte.length, team: a.team, pavillon: pv.id, name: a.name,
          x: a.x, y: a.y, z: a.z, yaw: a.yaw, spawnYaw: a.yaw,
        });
      }
    }
    const teams = TEAM_DEFS.map(function (t) {
      const pv = startpavillons.find(function (p) { return p.id === t.pavillon; });
      const marker = spawnpunkte.filter(function (s) { return s.team === t.id; }).map(function (s) { return s.marker; });
      return {
        id: t.id, name: t.name, symbol: t.symbol, form: t.form, color: t.color, seite: t.seite,
        pavillon: t.pavillon, pavillonX: pv ? pv.x : 0, spawnMarker: marker,
        spawnYaw: pv && pv.spawnAnchors[0] ? pv.spawnAnchors[0].yaw : 0,
      };
    });

    // =========================================================================
    // 9 · Ausgangsblenden (4): 3 × 2,6 × 0,5, senkrecht zur Pavillonwand,
    //     0,5 m außerhalb der 4-m-Öffnung auf der Feldseite (|z| 5,1…8,1)
    // =========================================================================
    const ausgangsblenden = [];
    for (const def of BLENDE_DEFS) {
      const mesh = place(A.ausgangsblende, 'ausgangsblende', def.x, def.z, def.yaw, { y: FLOOR_Y, variant: def.variant });
      const col = mesh.userData && mesh.userData.collider;
      const hx = col ? col.size[0] / 2 : BLENDE_HX;
      const hz = col ? col.size[2] / 2 : BLENDE_HZ;
      const top = col ? col.center[1] + col.size[1] / 2 : BLENDE_TOP;
      solidBox(def.x, def.z, hx, hz, top, {
        yaw: def.yaw, wall: true, walk: false, ausgangsblende: true, blendeId: def.id,
        pavillonId: def.pavillon, ausgang: def.ausgang, variant: def.variant,
      });
      obstacleBox(def.x, def.z, def.yaw, hx, hz, 'ausgangsblende');
      ausgangsblenden.push({
        id: def.id, pavillon: def.pavillon, ausgang: def.ausgang,
        x: def.x, y: FLOOR_Y, z: def.z, yaw: def.yaw, variant: def.variant,
        breite: 2 * hx, tiefe: 2 * hz, hoehe: top, oben: top,
        xMin: def.x - hz, xMax: def.x + hz, zMin: def.z - hx, zMax: def.z + hx,
        mesh: mesh,
      });
    }

    // =========================================================================
    // 10 · Losbuden (8): 3,2 × 2,8 × 2,4, hohe Deckung an den Ringübergängen
    // =========================================================================
    const losbuden = [];
    for (const def of LOSBUDEN_DEFS) {
      const mesh = place(A.losbude, 'losbude', def.x, def.z, def.yaw, { y: FLOOR_Y, variant: def.variant });
      const col = mesh.userData && mesh.userData.collider;
      const hx = col ? col.size[0] / 2 : LOSBUDE_HX;
      const hz = col ? col.size[2] / 2 : LOSBUDE_HZ;
      const top = col ? col.center[1] + col.size[1] / 2 : LOSBUDE_TOP;
      solidBox(def.x, def.z, hx, hz, top, {
        yaw: def.yaw, wall: true, walk: false, losbude: true, losbudenId: def.id,
        variant: def.variant, deckung: 'hoch',
      });
      obstacleBox(def.x, def.z, def.yaw, hx, hz, 'losbude');
      losbuden.push({
        id: def.id, lage: def.lage, x: def.x, y: FLOOR_Y, z: def.z, yaw: def.yaw, variant: def.variant,
        breite: 2 * hx, tiefe: 2 * hz, hoehe: top, oben: top,
        deckung: 'hoch', art: 'hohe Deckung', schauseite: 'zur Platzmitte', mesh: mesh,
      });
    }

    // =========================================================================
    // 11 · Seitenpodeste (2) bei (−17, −24) und (+17, +24), 8 × 1,5 × 6,
    //      begehbar (top 1,5) — keine Voraussetzung zum Stempeln
    // =========================================================================
    const seitenpodeste = [];
    const podestById = {};
    for (const def of PODEST_DEFS) {
      const mesh = place(A.seitenpodest, 'seitenpodest', def.x, def.z, 0, { y: FLOOR_Y, variant: def.variant });
      const top = (mesh.userData && mesh.userData.walkableTopY != null) ? mesh.userData.walkableTopY : PODEST_HOEHE;
      solidBox(def.x, def.z, PODEST_HX, PODEST_HZ, top, {
        yaw: 0, seitenpodest: true, podestId: def.id, variant: def.variant, begehbar: true,
      });
      // Variante b dreht das Modell um 180°: die Anker ±x tauschen die Weltseite.
      const flip = def.variant === 'b' ? -1 : 1;
      const entry = {
        id: def.id, x: def.x, y: FLOOR_Y, z: def.z, yaw: 0, variant: def.variant,
        breite: PODEST_BREITE, tiefe: PODEST_TIEFE, hoehe: top, oben: top,
        xMin: def.x - PODEST_HX, xMax: def.x + PODEST_HX,
        zMin: def.z - PODEST_HZ, zMax: def.z + PODEST_HZ,
        begehbar: true,
        anschluss: {
          minusX: { anchor: 'rampenanschluss-minus-x', x: def.x - flip * PODEST_HX, y: top, z: def.z },
          plusX: { anchor: 'rampenanschluss-plus-x', x: def.x + flip * PODEST_HX, y: top, z: def.z },
        },
        rampen: [],
        mesh: mesh,
      };
      seitenpodeste.push(entry);
      podestById[def.id] = entry;
    }

    // =========================================================================
    // 12 · Podestrampen (4): 3 × 1,5 × 6, Fuß außen (y = 0), Krone am Podest (y = 1,5)
    // =========================================================================
    const podestrampen = [];
    for (const def of RAMPEN_DEFS) {
      const mesh = place(A.podestrampe, 'podestrampe', def.x, def.z, def.yaw, { y: FLOOR_Y, variant: def.variant });
      const slopeZ = -RAMPE_SLOPE;
      const solid = solidRamp(def.x, def.z, RAMPE_HOEHE / 2, def.yaw, 0, slopeZ, RAMPE_HX, RAMPE_HZ, {
        ramp: true, podestrampe: true, rampeId: def.id, podestId: def.podest, ende: def.ende, variant: def.variant,
      });
      const entry = {
        id: def.id, podest: def.podest, ende: def.ende, variant: def.variant,
        x: def.x, y: FLOOR_Y, z: def.z, yaw: def.yaw,
        breite: 2 * RAMPE_HX, tiefe: 2 * RAMPE_HZ, hoehe: RAMPE_HOEHE, oben: RAMPE_HOEHE,
        y0: RAMPE_HOEHE / 2, slopeX: 0, slopeZ: slopeZ, hx: RAMPE_HX, hz: RAMPE_HZ,
        fuss: { x: def.fussX, y: FLOOR_Y, z: def.z },
        krone: { x: def.kroneX, y: RAMPE_HOEHE, z: def.z },
        solid: solid,
        mesh: mesh,
      };
      podestrampen.push(entry);
      if (podestById[def.podest]) podestById[def.podest].rampen.push(entry.id);
    }

    // =========================================================================
    // 13 · Festplatzbögen (2) bei (0, ∓50), yaw 90°: Nord a = Sterne, Süd b =
    //      Streifen; lichte Breite 6,3 m, lichte Höhe 7,05 m; 2 Pfeiler + Krone (Überkopf)
    // =========================================================================
    const festplatzboegen = [];
    for (const def of BOGEN_DEFS) {
      const mesh = place(A.festplatzbogen, 'festplatzbogen', 0, def.z, BOGEN_YAW, { y: FLOOR_Y, variant: def.variant });
      const pfeiler = [];
      for (const s of [-1, 1]) {
        const p = localPoint(0, def.z, BOGEN_YAW, s * BOGEN_PFEILER_ABSTAND, 0);
        solidBox(p.x, p.z, BOGEN_PFEILER_HX, BOGEN_PFEILER_HZ, BOGEN_SPRING_Y, {
          yaw: BOGEN_YAW, wall: true, walk: false, festplatzbogen: true, bogenId: def.id,
          bogenTeil: s < 0 ? 'pfeiler-a' : 'pfeiler-b', variant: def.variant,
        });
        obstacleBox(p.x, p.z, BOGEN_YAW, BOGEN_PFEILER_HX, BOGEN_PFEILER_HZ, 'festplatzbogen');
        pfeiler.push({
          name: s < 0 ? 'pfeiler-a' : 'pfeiler-b', seite: s < 0 ? 'a' : 'b',
          x: p.x, z: p.z, halbX: BOGEN_PFEILER_HZ, halbZ: BOGEN_PFEILER_HX,
          hoehe: BOGEN_SPRING_Y, oben: BOGEN_SPRING_Y,
        });
      }
      const kroneSolid = solidBox(0, def.z, BOGEN_BREITE / 2, BOGEN_TIEFE / 2, BOGEN_HOEHE, {
        yaw: BOGEN_YAW, wall: true, walk: false, bottom: BOGEN_SPRING_Y,
        festplatzbogen: true, bogenId: def.id, bogenTeil: 'krone', variant: def.variant,
      });
      festplatzboegen.push({
        id: def.id, variant: def.variant, dekor: def.dekor, blick: def.id === 'nord' ? 'nord' : 'sued',
        x: 0, y: FLOOR_Y, z: def.z, yaw: BOGEN_YAW,
        breite: BOGEN_BREITE, tiefe: BOGEN_TIEFE, hoehe: BOGEN_HOEHE, oben: BOGEN_HOEHE,
        lichteBreite: BOGEN_LICHTE_BREITE, lichteHoehe: BOGEN_SPRING_Y, springY: BOGEN_SPRING_Y,
        pfeiler: pfeiler,
        krone: { x: 0, y: BOGEN_SPRING_Y, z: def.z, oben: BOGEN_HOEHE, halbX: BOGEN_TIEFE / 2, halbZ: BOGEN_BREITE / 2, solid: kroneSolid },
        durchgang: {
          xMin: -BOGEN_TIEFE / 2, xMax: BOGEN_TIEFE / 2,
          zMin: def.z - BOGEN_LICHTE_BREITE / 2, zMax: def.z + BOGEN_LICHTE_BREITE / 2,
          hoehe: BOGEN_SPRING_Y,
        },
        mesh: mesh,
      });
    }

    // =========================================================================
    // 14 · Zuckerwagen (8): 2,8 × 1,1 × 1,4, niedrige Deckung an den Außenwegen,
    //      4 Paare a/b mit je einem 180°-Partner, 3,1 m neben der Routenlinie
    // =========================================================================
    const zuckerwagen = [];
    for (const def of WAGEN_DEFS) {
      const mesh = place(A.zuckerwagen, 'zuckerwagen', def.x, def.z, def.yaw, { y: FLOOR_Y, variant: def.variant });
      const col = mesh.userData && mesh.userData.colliders && mesh.userData.colliders[0];
      const hx = col ? col.size[0] / 2 : WAGEN_HX;
      const hz = col ? col.size[2] / 2 : WAGEN_HZ;
      const top = col ? col.center[1] + col.size[1] / 2 : WAGEN_TOP;
      solidBox(def.x, def.z, hx, hz, top, {
        yaw: def.yaw, wall: true, walk: false, zuckerwagen: true, wagenId: def.id,
        paar: def.paar, variant: def.variant, deckung: 'niedrig',
      });
      obstacleBox(def.x, def.z, def.yaw, hx, hz, 'zuckerwagen');
      zuckerwagen.push({
        id: def.id, paar: def.paar, x: def.x, y: FLOOR_Y, z: def.z, yaw: def.yaw, variant: def.variant,
        breite: 2 * hx, tiefe: 2 * hz, hoehe: top, oben: top,
        deckung: 'niedrig', art: 'niedrige Deckung', mesh: mesh,
      });
    }

    // =========================================================================
    // 14b · Dressing-Erweiterung (Dezember 2026): Riesenrad, Laternen,
    //      Ballonstände, Schiessstände, Bierbänke, Zäune, Kistentrupps,
    //      Wimpelketten, Ballon-Buschel — alle 180°-rotationssymmetrisch.
    // =========================================================================

    // --- Riesenrad (Hero-Landmarke, frische Instanz wegen AnimationMixer) -----
    const RD = RIESENRAD_DEFS[0];
    const riesenradMesh = fresh(A.riesenrad, 'riesenrad', RD.x, RD.z, RD.yaw, { y: FLOOR_Y, variant: RD.variant });
    const riesenradClip = (riesenradMesh.animations && riesenradMesh.animations[0]) || null;
    let riesenradMixer = null;
    if (riesenradClip) {
      riesenradMixer = new T.AnimationMixer(riesenradMesh);
      riesenradMixer.clipAction(riesenradClip).play();
    }
    for (const c of (riesenradMesh.userData.colliders || [])) {
      const p = localPoint(RD.x, RD.z, RD.yaw, c.center[0], c.center[2]);
      solidBox(p.x, p.z, c.size[0] / 2, c.size[2] / 2, c.center[1] + c.size[1] / 2, {
        yaw: RD.yaw, wall: true, walk: false, riesenrad: true, riesenradId: RD.id, variant: RD.variant,
      });
      obstacleBox(p.x, p.z, RD.yaw, c.size[0] / 2, c.size[2] / 2, 'riesenrad');
    }
    const riesenrad = {
      id: RD.id, x: RD.x, y: FLOOR_Y, z: RD.z, yaw: RD.yaw, variant: RD.variant,
      role: 'hero-landmarke', blick: 'sueden/zentrum',
      radius: RD.variant === 'b' ? 8.2 : 8.2, oben: 17.9,
      clipName: riesenradClip ? riesenradClip.name : null,
      clipDauer: riesenradClip ? riesenradClip.duration : 0,
      mixer: riesenradMixer,
      mesh: riesenradMesh,
    };

    // --- Laternen -------------------------------------------------------------
    const laternen = [];
    for (const def of LATERNEN_DEFS) {
      const mesh = place(A.laterne, 'laterne', def.x, def.z, 0, { y: FLOOR_Y, variant: def.variant });
      const col = mesh.userData && mesh.userData.collider;
      const hx = col ? col.size[0] / 2 : 0.14;
      const hz = col ? col.size[2] / 2 : 0.14;
      const top = col ? col.center[1] + col.size[1] / 2 : 3.4;
      solidBox(def.x, def.z, hx, hz, top, {
        yaw: 0, wall: true, walk: false, laterne: true, laterneId: def.id, variant: def.variant,
      });
      obstacleBox(def.x, def.z, 0, hx, hz, 'laterne');
      laternen.push({
        id: def.id, x: def.x, y: FLOOR_Y, z: def.z, yaw: 0, variant: def.variant,
        hoehe: top, oben: top, role: 'lichtsetzung', mesh: mesh,
      });
    }

    // --- Ballonstände ----------------------------------------------------------
    const ballonstaende = [];
    for (const def of BALLONSTAND_DEFS) {
      const mesh = place(A.ballonstand, 'ballonstand', def.x, def.z, def.yaw, { y: FLOOR_Y, variant: def.variant });
      const col = mesh.userData && mesh.userData.collider;
      const hx = col ? col.size[0] / 2 : 1.5;
      const hz = col ? col.size[2] / 2 : 0.6;
      const top = col ? col.center[1] + col.size[1] / 2 : 1.1;
      solidBox(def.x, def.z, hx, hz, top, {
        yaw: def.yaw, wall: true, walk: false, ballonstand: true, ballonstandId: def.id,
        variant: def.variant, deckung: 'tief',
      });
      obstacleBox(def.x, def.z, def.yaw, hx, hz, 'ballonstand');
      ballonstaende.push({
        id: def.id, x: def.x, y: FLOOR_Y, z: def.z, yaw: def.yaw, variant: def.variant,
        breite: 2 * hx, tiefe: 2 * hz, hoehe: top, oben: top,
        deckung: 'tief', art: 'niedrige Deckung mit Ballon-Akzent', mesh: mesh,
      });
    }

    // --- Schiessstände ----------------------------------------------------------
    const schiessstaende = [];
    for (const def of SCHIESSSTAND_DEFS) {
      const mesh = place(A.schiessstand, 'schiessstand', def.x, def.z, def.yaw, { y: FLOOR_Y, variant: def.variant });
      const col = mesh.userData && mesh.userData.collider;
      const hx = col ? col.size[0] / 2 : 1.7;
      const hz = col ? col.size[2] / 2 : 1.1;
      const top = col ? col.center[1] + col.size[1] / 2 : 2.5;
      solidBox(def.x, def.z, hx, hz, top, {
        yaw: def.yaw, wall: true, walk: false, schiessstand: true, schiessstandId: def.id,
        variant: def.variant, deckung: 'hoch',
      });
      obstacleBox(def.x, def.z, def.yaw, hx, hz, 'schiessstand');
      schiessstaende.push({
        id: def.id, x: def.x, y: FLOOR_Y, z: def.z, yaw: def.yaw, variant: def.variant,
        breite: 2 * hx, tiefe: 2 * hz, hoehe: top, oben: top,
        deckung: 'hoch', art: 'hohe Deckung an den Diagonalen', mesh: mesh,
      });
    }

    // --- Bierbänke (Bänke begehbar) ---------------------------------------------
    const bierbaenke = [];
    for (const def of BIERBANK_DEFS) {
      const mesh = place(A.bierbank, 'bierbank', def.x, def.z, def.yaw, { y: FLOOR_Y, variant: def.variant });
      const teile = [];
      for (const c of (mesh.userData && mesh.userData.colliders) || []) {
        const p = localPoint(def.x, def.z, def.yaw, c.center[0], c.center[2]);
        const top = c.center[1] + c.size[1] / 2;
        solidBox(p.x, p.z, c.size[0] / 2, c.size[2] / 2, top, {
          yaw: def.yaw, wall: !c.walkable, walk: !!c.walkable, bierbank: true, bierbankId: def.id,
          bierbankTeil: c.name, begehbar: !!c.walkable, variant: def.variant,
        });
        if (!c.walkable) obstacleBox(p.x, p.z, def.yaw, c.size[0] / 2, c.size[2] / 2, 'bierbank');
        teile.push({ name: c.name, x: p.x, z: p.z, top: top, begehbar: !!c.walkable });
      }
      bierbaenke.push({
        id: def.id, x: def.x, y: FLOOR_Y, z: def.z, yaw: def.yaw, variant: def.variant,
        role: 'rastplatz', teile: teile, mesh: mesh,
      });
    }

    // --- Zäune -------------------------------------------------------------------
    const zaeune = [];
    for (const def of ZAUER_DEFS) {
      const mesh = place(A.zauer, 'zauer', def.x, def.z, def.yaw, { y: FLOOR_Y, variant: def.variant });
      const col = mesh.userData && mesh.userData.collider;
      const hx = col ? col.size[0] / 2 : 2.0;
      const hz = col ? col.size[2] / 2 : 0.09;
      const top = col ? col.center[1] + col.size[1] / 2 : 1.25;
      solidBox(def.x, def.z, hx, hz, top, {
        yaw: def.yaw, wall: true, walk: false, zauer: true, zauerId: def.id,
        variant: def.variant, deckung: 'mittel',
      });
      obstacleBox(def.x, def.z, def.yaw, hx, hz, 'zauer');
      zaeune.push({
        id: def.id, x: def.x, y: FLOOR_Y, z: def.z, yaw: def.yaw, variant: def.variant,
        breite: 2 * hx, tiefe: 2 * hz, hoehe: top, oben: top,
        deckung: 'mittel', art: 'mittlere Deckung am Außenrand', mesh: mesh,
      });
    }

    // --- Kistentrupps --------------------------------------------------------------
    const kistentrupps = [];
    for (const def of KISTENTRUPP_DEFS) {
      const mesh = place(A.kistentrupp, 'kistentrupp', def.x, def.z, def.yaw, { y: FLOOR_Y, variant: def.variant });
      const col = mesh.userData && mesh.userData.collider;
      const hx = col ? col.size[0] / 2 : 1.1;
      const hz = col ? col.size[2] / 2 : 0.8;
      const top = col ? col.center[1] + col.size[1] / 2 : 0.9;
      solidBox(def.x, def.z, hx, hz, top, {
        yaw: def.yaw, wall: true, walk: false, kistentrupp: true, kistentruppId: def.id,
        variant: def.variant, deckung: col && col.size[1] > 1.2 ? 'mittel' : 'niedrig',
      });
      obstacleBox(def.x, def.z, def.yaw, hx, hz, 'kistentrupp');
      kistentrupps.push({
        id: def.id, x: def.x, y: FLOOR_Y, z: def.z, yaw: def.yaw, variant: def.variant,
        breite: 2 * hx, tiefe: 2 * hz, hoehe: top, oben: top,
        deckung: col && col.size[1] > 1.2 ? 'mittel' : 'niedrig', art: 'Crate-/Fass-Deckung', mesh: mesh,
      });
    }

    // --- Wimpelketten ---------------------------------------------------------------
    const wimpelketten = [];
    for (const def of WIMPELKETTE_DEFS) {
      const mesh = place(A.wimpelkette, 'wimpelkette', def.x, def.z, def.yaw, { y: FLOOR_Y, variant: def.variant });
      for (const c of (mesh.userData && mesh.userData.colliders) || []) {
        const p = localPoint(def.x, def.z, def.yaw, c.center[0], c.center[2]);
        solidBox(p.x, p.z, c.size[0] / 2, c.size[2] / 2, c.center[1] + c.size[1] / 2, {
          yaw: def.yaw, wall: true, walk: false, wimpelkette: true, wimpelketteId: def.id, variant: def.variant,
        });
        obstacleBox(p.x, p.z, def.yaw, c.size[0] / 2, c.size[2] / 2, 'wimpelkette');
      }
      wimpelketten.push({
        id: def.id, x: def.x, y: FLOOR_Y, z: def.z, yaw: def.yaw, variant: def.variant,
        role: 'blickachse', mesh: mesh,
      });
    }

    // --- Ballon-Buschel ----------------------------------------------------------------
    const ballonbueschel = [];
    for (const def of BALLONBUESCHEL_DEFS) {
      const mesh = place(A.ballonbueschel, 'ballonbueschel', def.x, def.z, 0, { y: FLOOR_Y, variant: def.variant });
      const col = mesh.userData && mesh.userData.collider;
      const hx = col ? col.size[0] / 2 : 0.18;
      const hz = col ? col.size[2] / 2 : 0.18;
      const top = col ? col.center[1] + col.size[1] / 2 : 0.3;
      solidBox(def.x, def.z, hx, hz, top, {
        yaw: 0, wall: false, walk: false, ballonbueschel: true, ballonbueschelId: def.id, variant: def.variant,
      });
      obstacleBox(def.x, def.z, 0, hx, hz, 'ballonbueschel');
      ballonbueschel.push({
        id: def.id, x: def.x, y: FLOOR_Y, z: def.z, yaw: 0, variant: def.variant,
        role: 'vertikal-akzent', mesh: mesh,
      });
    }

    // =========================================================================
    // 15 · Licht, Sockel, Backen, Himmel/Dunst, Rim
    // =========================================================================
    const lightHolder = new T.Group();
    lightHolder.name = 'Freifahrt17_Lichter';
    root.add(lightHolder);
    keepGroups.push(lightHolder);

    function addPoint(name, color, intensity, distance, x, y, z) {
      const light = new T.PointLight(color, intensity, distance, 2);
      light.name = name;
      light.position.set(x, y, z);
      lightHolder.add(light);
      return light;
    }
    const lichter = LICHT_DEFS.map(function (d) {
      const light = addPoint(d.name, d.color, d.base, d.distance, d.x, d.y, d.z);
      return { light: light, base: d.base, amp: d.amp, speed: d.speed, phase: d.phase };
    });

    // Dunkler Kopfstein-Sockel unter dem Festplatzboden (Kulisse, ohne Kollision).
    const baseMat = new T.MeshStandardMaterial({ color: 0x3a3039, roughness: 1.0, metalness: 0.0 });
    baseMat.name = 'Freifahrt_Sockel';
    const base = new T.Mesh(new T.PlaneGeometry(320, 320), baseMat);
    base.name = 'Freifahrt17_Sockel';
    base.rotation.x = -Math.PI / 2;
    base.position.y = -0.42;
    base.receiveShadow = true;
    base.userData.noBake = true;
    root.add(base);

    scene.add(root);
    root.updateMatrixWorld(true);

    // Animierte / umschaltbare Gruppen vor dem Backen ausnehmen.
    for (let i = 0; i < keepGroups.length; i++) markNoBake(keepGroups[i]);

    let baked = null;
    try {
      root.updateMatrixWorld(true);
      baked = bakeWorld(T, root);
    } catch (err) {
      baked = null;
      if (window.console) console.warn('[Freifahrt] Statisches Backen übersprungen:', err);
    }
    if (baked) {
      for (let i = root.children.length - 1; i >= 0; i--) {
        const c = root.children[i];
        if (keepGroups.indexOf(c) >= 0) continue;
        if (c.userData && c.userData.noBake) continue;
        root.remove(c);
      }
      root.add(baked);
    }
    root.updateMatrixWorld(true);

    // Abenddämmerung: indigo-blauer Himmel mit warmem Dunst.
    try {
      scene.background = new T.Color(SKY_COLOR);
      scene.fog = new T.FogExp2(SKY_COLOR, FOG_DENSITY);
    } catch (_) { /* Hintergrund ist optional */ }

    // Dämmerungs-Verlaufshimmel (unverfogte Kuppel, nach dem Backen):
    // tiefes Indigo im Zenit, warmer Abendschein knapp über dem Horizont,
    // am Horizont exakt die Nebel-/SKY_COLOR-Farbe, darunter dunkler.
    try {
      if (typeof document !== 'undefined') {
        const cv = document.createElement('canvas'); cv.width = 4; cv.height = 128;
        const ctx = cv.getContext('2d');
        const grd = ctx.createLinearGradient(0, 0, 0, 128);
        grd.addColorStop(0.0, '#1b2342');   // Zenit: tiefes Indigo
        grd.addColorStop(0.36, '#343c62');  // Aufhellung Richtung Horizont
        grd.addColorStop(0.46, '#c96f49');  // warmer Abendschein knapp über dem Horizont
        grd.addColorStop(0.50, '#2f3757');  // Horizont: exakt Nebel-/SKY_COLOR
        grd.addColorStop(0.60, '#202640');  // unter dem Horizont dunkler
        grd.addColorStop(1.0, '#161b2e');   // Tiefpunkt
        ctx.fillStyle = grd; ctx.fillRect(0, 0, 4, 128);
        const tex = new T.CanvasTexture(cv);
        if (T.SRGBColorSpace !== undefined) tex.colorSpace = T.SRGBColorSpace;
        else if (T.sRGBEncoding !== undefined) tex.encoding = T.sRGBEncoding;
        const domeMat = new T.MeshBasicMaterial({ map: tex, side: T.BackSide, fog: false, depthWrite: false, toneMapped: false });
        domeMat.name = 'Freifahrt_Himmel';
        const dome = new T.Mesh(new T.SphereGeometry(150, 24, 12), domeMat);
        dome.name = 'Freifahrt_Himmel';
        dome.renderOrder = -10;
        dome.frustumCulled = false;
        dome.userData.noBake = true;
        root.add(dome);
      }
    } catch (_) { /* Himmel ist optional */ }

    // Goldener Abend-Rim für alle Standard-Materialien der Szene.
    if (window.GCAtmos) {
      try {
        window.GCAtmos.setRimColor(RIM.color, RIM.intensity, RIM.power, T);
        window.GCAtmos.applyRimToScene(scene);
        window.GCAtmos.autoAttach(scene, 2500);
      } catch (e) { console.warn('[Freifahrt] Rim fehlgeschlagen:', e); }
    }

    // --- Atmosphäre (Dressing-Erweiterung Dezember 2026) ------------------------
    // Boden-Nebelschicht (GCAtmos, wie BERICHT_wueste) + warme Jahrmarkt-
    // Glühwürmchen als Punkte-Partikel mit langsamem Auftrieb und Drift.
    let nebelCtl = null;
    try {
      if (window.GCAtmos && window.GCAtmos.makeGroundFog) {
        nebelCtl = window.GCAtmos.makeGroundFog(T, {
          size: 150, color: 0x6a6486, density: 0.5, layers: 3, yBase: 0.35, heightSpread: 1.1,
        });
        root.add(nebelCtl.group);
      }
    } catch (e) { if (window.console) console.warn('[Freifahrt] Bodennebel fehlgeschlagen:', e); }

    const GLUEHWUERMCHEN = 320;
    const gluehPos = new Float32Array(GLUEHWUERMCHEN * 3);
    const gluehPhase = new Float32Array(GLUEHWUERMCHEN);
    for (let i = 0; i < GLUEHWUERMCHEN; i++) {
      gluehPos[i * 3] = -82 + Math.random() * 164;
      gluehPos[i * 3 + 1] = 0.3 + Math.random() * 4.9;
      gluehPos[i * 3 + 2] = -66 + Math.random() * 132;
      gluehPhase[i] = Math.random() * Math.PI * 2;
    }
    const gluehGeo = new T.BufferGeometry();
    gluehGeo.setAttribute('position', new T.BufferAttribute(gluehPos, 3));
    let gluehMat;
    if (typeof document !== 'undefined') {
      const cv = document.createElement('canvas');
      cv.width = cv.height = 64;
      const ctx = cv.getContext('2d');
      const grad = ctx.createRadialGradient(32, 32, 0, 32, 32, 32);
      grad.addColorStop(0, 'rgba(255,224,158,1)');
      grad.addColorStop(0.4, 'rgba(255,204,122,0.55)');
      grad.addColorStop(1, 'rgba(255,204,122,0)');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, 64, 64);
      gluehMat = new T.PointsMaterial({
        color: 0xffd27a, size: 0.17, map: new T.CanvasTexture(cv),
        transparent: true, opacity: 0.65, depthWrite: false, blending: T.AdditiveBlending,
      });
    } else {
      gluehMat = new T.PointsMaterial({
        color: 0xffd27a, size: 0.15, transparent: true, opacity: 0.55,
        depthWrite: false, blending: T.AdditiveBlending,
      });
    }
    const gluehwuermchen = new T.Points(gluehGeo, gluehMat);
    gluehwuermchen.name = 'Freifahrt17_Gluehwuermchen';
    root.add(gluehwuermchen);

    // Dezenter Ambient-Sound: ferne Jahrmarkt-Glocke und ein vereinzeltes
    // „Takt"-Tick (GC.Sound, wenn vorhanden).
    let soundBellIn = 16 + Math.random() * 22;
    let soundTaktIn = 40 + Math.random() * 40;

    // Festplatzboden durchgehend y = 0. Die Seitenpodeste (y = 1,5) und
    // Podestrampen (0 → 1,5) liegen als begehbare Solids darüber (supportAt in
    // game.js); heightAt bleibt eben.
    function heightAt(x, z) { return FLOOR_Y; }

    function update(dt, elapsed) {
      const step = dt || 0;
      const t = elapsed || 0;
      for (let i = 0; i < lichter.length; i++) {
        const L = lichter[i];
        L.light.intensity = L.base + L.amp * Math.sin(t * L.speed + L.phase);
      }
      if (kroneMixer) kroneMixer.update(step);
      if (riesenradMixer) riesenradMixer.update(step);
      // Bodennebel atmen lassen (GCAtmos).
      if (nebelCtl && nebelCtl.update) {
        try { nebelCtl.update(step, t); } catch (_) { /* optional */ }
      }
      // Glühwürmchen: sanfter Auftrieb mit Wrap, seitliche Drift in +X.
      const pos = gluehGeo.attributes.position;
      for (let i = 0; i < GLUEHWUERMCHEN; i++) {
        const ph = gluehPhase[i];
        let y = pos.getY(i) + (0.10 + 0.07 * Math.sin(t * 0.7 + ph)) * step;
        if (y > 5.6) y = 0.25;
        let x = pos.getX(i) + (0.22 + 0.18 * Math.sin(t * 0.5 + ph)) * step;
        if (x > 84) x = -84;
        pos.setY(i, y);
        pos.setX(i, x);
      }
      pos.needsUpdate = true;
      // Ambient-Sound-Timer (dezente Einmal-Klänge).
      soundBellIn -= step;
      if (soundBellIn <= 0) {
        try { if (window.GC && window.GC.Sound) window.GC.Sound.play('bell', 0.05); } catch (_) { /* optional */ }
        soundBellIn = 24 + Math.random() * 20;
      }
      soundTaktIn -= step;
      if (soundTaktIn <= 0) {
        try { if (window.GC && window.GC.Sound) window.GC.Sound.play('takt', 0.035); } catch (_) { /* optional */ }
        soundTaktIn = 55 + Math.random() * 45;
      }
    }

    return {
      group: root,
      items: items,
      obstacles: obstacles,
      solids: solids,
      ladders: ladders,
      playerRadius: PLAYER_RADIUS,
      update: update,
      heightAt: heightAt,
      bounds: BOUNDS,
      spawns: spawns,
      // Stempelpaar: Knipser, Anzeigen, vorhandene Steuerfunktionen, Regeln.
      fahrkartenknipser: fahrkartenknipser,
      knipser: fahrkartenknipser,
      paaranzeigen: paaranzeigen,
      setAnzeige: setAnzeige,
      getAnzeige: getAnzeige,
      aktivesPaar: aktivesPaar,
      knipserAktivieren: knipserAktivieren,
      setAktiv: setAktiv,
      setStempel: setStempel,
      setStempelPaar: setStempelPaar,
      getKnipser: getKnipser,
      knipserZuruecksetzen: knipserZuruecksetzen,
      freifahrtRegeln: FREIFAHRT_REGELN,
      stempelpaarRegeln: FREIFAHRT_REGELN,
      // Baustein-Daten für Tests und Übersicht.
      feldboden: feldboden,
      platzabschluesse: platzabschluesse,
      startpavillons: startpavillons,
      ausgangsblenden: ausgangsblenden,
      karussellkern: karussellkern,
      karussellkrone: karussellkrone,
      ringsegmente: ringsegmente,
      losbuden: losbuden,
      seitenpodeste: seitenpodeste,
      podestrampen: podestrampen,
      festplatzboegen: festplatzboegen,
      zuckerwagen: zuckerwagen,
      // Dressing-Erweiterung (Dezember 2026):
      riesenrad: riesenrad,
      laternen: laternen,
      ballonstaende: ballonstaende,
      schiessstaende: schiessstaende,
      bierbaenke: bierbaenke,
      zaeune: zaeune,
      kistentrupps: kistentrupps,
      wimpelketten: wimpelketten,
      ballonbueschel: ballonbueschel,
      nebel: nebelCtl,
      gluehwuermchen: gluehwuermchen,
      spawnpunkte: spawnpunkte,
      teams: teams,
      lichter: lichter.map(function (L) { return L.light; }),
      // Karten-Kennung für Menü/Lobby (Level 17).
      id: MAP_ID,
      mapId: MAP_ID,
      name: LOBBY_ENTRY.subtitle,
      title: LOBBY_ENTRY.title,
      level: LEVEL,
      lobbyEntry: LOBBY_ENTRY,
    };
  }

  window.Freifahrt = {
    build: build,
    BOUNDS: BOUNDS,
    id: MAP_ID,
    MAP_ID: MAP_ID,
    LEVEL: LEVEL,
    title: LOBBY_ENTRY.title,
    name: LOBBY_ENTRY.subtitle,
    lobbyEntry: LOBBY_ENTRY,
    LOBBY_ENTRY: LOBBY_ENTRY,
    TEAM_DEFS: TEAM_DEFS,
    KNIPSER_DEFS: KNIPSER_DEFS,
    ANZEIGE_DEFS: ANZEIGE_DEFS,
    PAVILLON_DEFS: PAVILLON_DEFS,
    BLENDE_DEFS: BLENDE_DEFS,
    LOSBUDEN_DEFS: LOSBUDEN_DEFS,
    PODEST_DEFS: PODEST_DEFS,
    RAMPEN_DEFS: RAMPEN_DEFS,
    BOGEN_DEFS: BOGEN_DEFS,
    WAGEN_DEFS: WAGEN_DEFS,
    ABSCHLUSS_DEFS: ABSCHLUSS_DEFS,
    RIESENRAD_DEFS: RIESENRAD_DEFS,
    LATERNEN_DEFS: LATERNEN_DEFS,
    BALLONSTAND_DEFS: BALLONSTAND_DEFS,
    SCHIESSSTAND_DEFS: SCHIESSSTAND_DEFS,
    BIERBANK_DEFS: BIERBANK_DEFS,
    ZAUER_DEFS: ZAUER_DEFS,
    KISTENTRUPP_DEFS: KISTENTRUPP_DEFS,
    WIMPELKETTE_DEFS: WIMPELKETTE_DEFS,
    BALLONBUESCHEL_DEFS: BALLONBUESCHEL_DEFS,
    FREIFAHRT_REGELN: FREIFAHRT_REGELN,
    STEMPELPAAR_REGELN: FREIFAHRT_REGELN,
    PAAR_FOLGE: PAAR_FOLGE,
    PAAR_KNIPSER: PAAR_KNIPSER,
    aktivesPaar: aktivesPaar,
    PHASEN: PHASEN,
    PHASE_SECONDS: PHASE_SECONDS,
    WARNUNG_SECONDS: WARNUNG_SECONDS,
    MATCH_SECONDS: MATCH_SECONDS,
    KNIPSER_SECONDS: KNIPSER_SECONDS,
    WINDOW_SECONDS: WINDOW_SECONDS,
    RESPAWN_SECONDS: RESPAWN_SECONDS,
    TEAM_GROESSE: TEAM_GROESSE,
    KERN_RADIUS: KERN_RADIUS,
    KERN_HOEHE: KERN_HOEHE,
    KRONE_Y: KRONE_Y,
    KRONE_HOEHE: KRONE_HOEHE,
    KRONE_OBEN: KRONE_OBEN,
    RING_INNEN: RING_INNEN,
    RING_AUSSEN: RING_AUSSEN,
    PODEST_HOEHE: PODEST_HOEHE,
    BOGEN_SPRING_Y: BOGEN_SPRING_Y,
    BOGEN_LICHTE_BREITE: BOGEN_LICHTE_BREITE,
    LICHT_DEFS: LICHT_DEFS,
    RIM: RIM,
    SKY_COLOR: SKY_COLOR,
    FOG_DENSITY: FOG_DENSITY,
  };

  // Rim-Ton dieser Seite auf warmes Abendgold setzen, sobald sie als Freifahrt
  // lädt (?map=freifahrt) – wie meridian.js: freifahrt.js wird immer geladen,
  // daher hier die URL-Prüfung; die Szene kommt aus game.js
  // (window.MoonGame.scene) und wird kurz gepollt.
  (function () {
    if (!/([?&])map=freifahrt\b/i.test(location.search)) return;
    function apply() {
      if (!window.GCAtmos) return false;
      window.GCAtmos.setRimColor(RIM.color, RIM.intensity, RIM.power);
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
