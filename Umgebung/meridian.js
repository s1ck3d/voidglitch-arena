// Fernmaß – Das Meridianfeld – Level 15, Doppelpeilung, URL ?map=meridian –
// Karten-Builder.
//
// Vertrag wie Umgebung/siegelbank.js (window.Siegelbank.build) bzw.
// Umgebung/schneekehre.js (window.Schneekehre.build):
//   window.Meridian.build(T, scene, assets) -> {
//     group, items, obstacles, solids, ladders, playerRadius, update,
//     heightAt, bounds, spawns,
//     peilpulte, peilsockel, messstelen, reihenanzeiger,
//     doppelpeilungController (alias peilController, doppelpeilung),
//     erstelleDoppelpeilungController, setAnzeige, getAnzeige,
//     meridianRegeln (alias doppelpeilungRegeln, fernmassRegeln),
//     Baustein-Daten: feldboden, randzaeune, startlauben, spawnblenden,
//       terrassen, terrassenrampen, platzbelag, windmauern, quertritte,
//       deckungsbloecke, spawnpunkte,
//     id, mapId, name, title, level, lobbyEntry
//   }
//
// Die Modus-Spiellogik der Doppelpeilung (0,6 s ununterbrochene Interaktion,
// zwei verschiedene Teammitglieder an den beiden Pulten einer Reihe, 5 s
// Zeitfenster ab der ersten Bestätigung, 5 s Umschaltpause, Folge
// Nord → Süd → Mitte → Nord, 6 Punkte, 8 min Spielzeit, Gleichstand →
// Verlängerung max. 60 s, gleichzeitiger Abschluss = kein Punkt) steckt NICHT
// in game.js. Der Builder liefert die sechs Peilpulte (frisch aus der Fabrik,
// damit setState und userData.interaction erhalten bleiben), die drei
// Messstelen (setActive), die zwei Reihenanzeiger (userData.setState), den
// Controller (step(dt, players) → { state, events }), die Anzeige-Helfer
// setAnzeige/getAnzeige und das Regelwerk als Daten (meridianRegeln). Punkte,
// Zeit und Sieger zählt der Controller nur für seinen eigenen Zustand; die
// Szene (Stelen, Anzeiger, Pulte) stellt er dabei passend.
//
// Achsen: Konzept x → Spiel x, Konzept z → Spiel z, Konzept y → Spiel y.
// Nord = −z, Süd = +z, West = −x, Ost = +x. Spielfläche 120 × 88 m:
// x −60…+60, z −44…+44. Grundboden durchgehend y = 0 (Feldboden 120 × 0,8 × 88,
// Oberkante y = 0); begehbare Höhen 0 bis +2,4 (Randterrassen + Rampen) und
// zweite Etage bei y = +12 (zwei Hochgerüste, Deck 16 × 10 m), höchste Landmarke
// 15,4 m (Vermessungsmast). Die Geometrie spiegelt sich an x = 0.
//
// Die 17 Bausteine liegen in Models/js/meridian/ und kommen über das klassische
// Bündel Umgebung/assets/meridian-assets.bundle.js als window.MERIDIAN_ASSETS
// (Ursprung unten mittig, y = 0 = Modellstandfläche; Ausnahmen: Feldboden —
// Oberkante y = 0, Unterkante y = −0,8; Platzbelag/Quertritt — bündig, Oberkante
// y = 0, rein visuell; Terrassenrampe — Variante a steigt nach +X, b nach −X;
// Randterrasse — a Nord (Dreiecke), b Süd (Kreise); Messstele — a Nord, b Mitte,
// c Süd; Peilpult — Ursprung unten mittig, wird auf y = 0,35 gesetzt;
// Reihenanzeiger — Startzustand Nord aktiv, userData.setState; Randzaun —
// userData.colliders; Startlaube — userData.colliders + exits; Hochgerüst —
// Deck y = 12, Leiterlücke a rechts (x = +4,6) / b links (x = −4,6);
// Leiter — Gruppenursprung Leiterachse auf Höhe der Gerüstmitte (Weltposition
// = Gerüstmitte + mx · 4,6), userData.climb; Aufzug — Ursprung
// mittig auf der Bodenoberseite, fährt im update zwischen 0,04 und 12).
//
// Layout (Konzept/Level15-Fernmaß-Das-Meridianfeld-Konzept.md):
//   Boden      1 Feldboden 120 × 0,8 × 88 (Oberkante y = 0), rein visuell.
//   Rand       52 Randzaunsegmente (8 × 3 × 0,6): 15 Nord (z = −44), 15 Süd
//              (z = +44), 11 West (x = −60), 11 Ost (x = +60) im 8-m-Raster;
//              die Mittelachsen liegen auf dem 120 × 88-Rechteck, an den Ecken
//              überlappen die Quader 0,3 × 0,3 m → lückenloser Ring.
//   Lauben     2 Startlauben (12 × 4,2 × 39) bei (∓52, 0), Variante a West
//              (Azimut, Kobalt, Raute), b Ost (Zenit, Bernstein, Quadrat); je 11
//              Modul-Collider (Dach nicht begehbar, bottom 3,88; Stürze bottom
//              2,85; Ausgänge Nord/Süd bei |z| 12,5…16, feldseitig x = ∓46).
//              8 Spawns a–d West / e–h Ost bei x = ∓52, z = −16, −6, +6, +16.
//   Blenden    4 Spawnblenden (1,2 × 2,8 × 8) bei (±43, ±10), Variante a West,
//              b Ost.
//   Reihen     Reihen N/M/S bei z = −25 / 0 / +25. Je 2 Peilsockel (5 × 0,35 × 5,
//              Variante a/b/c nach Reihe) mit 1 Plateau-Box + 4 Rampen-Solids
//              (Kanten 0,85 m, ohne Sprung begehbar) und je 1 Peilpult
//              (1,3 × 1,25 × 0,8, auf y = 0,35) bei x = −24 (Variante a) und
//              x = +24 (Variante b). Pult-Abstand 48 m.
//   Stelen     3 Messstelen (1,8 × 5 × 1,8) bei (0, −25), (0, 0), (0, +25),
//              Varianten a/b/c = N/M/S, nur die aktive (bzw. angekündigte) leuchtet.
//   Terrassen  2 Randterrassen (22 × 2,4 × 8) bei (0, ∓34), Oberkante y = 2,4;
//              4 Terrassenrampen (9 × 2,4 × 5) bei (±15,5, ±34), West a (steigt
//              nach +X), Ost b (steigt nach −X) — Fuß bei |x| = 20, oben |x| = 11.
//   Mitte      1 Platzbelag (21 × 0,08 × 12) bündig bei (0, 0) mit Meridianlinie;
//              4 Windmauern (1,2 × 2,5 × 5) bei (±11, ±7), West a, Ost b.
//   Wechsel    4 Quertritte (5 × 0,08 × 16) bündig bei (±30, ±13), rein visuell;
//              2 Reihenanzeiger (0,9 × 3,2 × 0,9) bei (∓37, 0), West a, Ost b.
//   Deckung    4 Deckungsblöcke (3,2 × 1,35 × 1,7) bei (±34, ±26), West a, Ost b.
(function (window) {
  'use strict';

  const BOUNDS = { minX: -60, maxX: 60, minZ: -44, maxZ: 44 };
  const MAP_ID = 'meridian';
  const LEVEL = 15;
  const PLAYER_RADIUS = 0.45;
  const FLOOR_Y = 0;
  const TERRASSE_Y = 2.4;
  const SOCKEL_Y = 0.35;
  const RAUM_HOEHE = 6;

  // Reihen und Doppelpeilung: 0,6 s Halten, 5 s Fenster, 5 s Umschaltpause,
  // Folge N → S → M, 6 Punkte, 8 min, Verlängerung 60 s, 5 s Respawn.
  const REIHEN = ['N', 'M', 'S'];
  const REIHEN_FOLGE = ['N', 'S', 'M'];
  const REIHEN_Z = { N: -25, M: 0, S: 25 };
  const REIHEN_NAMEN = { N: 'Nord', M: 'Mitte', S: 'Süd' };
  const REIHEN_VARIANTEN = { N: 'a', M: 'b', S: 'c' };
  const CONFIRM_SECONDS = 0.6;
  const WINDOW_SECONDS = 5;
  const SWITCH_SECONDS = 5;
  const MATCH_SECONDS = 8 * 60;   // 480 s
  const WIN_SCORE = 6;
  const OVERTIME_SECONDS = 60;
  const RESPAWN_SECONDS = 5;
  const TEAM_GROESSE = 4;
  const EPS = 1e-6;

  // Peilpulte bei x = ∓24, je Reihe West und Ost (Abstand 48 m).
  const PULT_X = 24;
  const PULT_HX = 0.65, PULT_HZ = 0.40, PULT_HOEHE = 1.25;
  const PULT_TOP = SOCKEL_Y + PULT_HOEHE;   // 1,6
  // Bedienbereich auf dem Peilsockel (relativ zum Pultursprung bei y = 0,35).
  const PULT_ZONE = { hx: 1.55, hz: 1.6, minDy: -0.2, maxDy: 0.4 };

  // Peilsockel: 5 × 0,35 × 5; Plateau 3,3 × 3,3, abgeschrägte Kanten 0,85 m.
  const SOCKEL_HALF = 2.5, SOCKEL_PLATEAU_HALF = 1.65, SOCKEL_BEVEL = 0.85;
  const SOCKEL_SLOPE = SOCKEL_Y / SOCKEL_BEVEL;   // 0,4118
  const SOCKEL_RAMP_MID = (SOCKEL_HALF + SOCKEL_PLATEAU_HALF) / 2;   // 2,075
  const SOCKEL_RAMP_HALF = SOCKEL_BEVEL / 2;                           // 0,425

  // Randzaun: 8 × 3 × 0,6; 15 Nord/Süd, 11 West/Ost auf dem 120 × 88-Rechteck.
  const ZAUN_HX = 4, ZAUN_HZ = 0.3, ZAUN_HOEHE = 3;
  const ZAUN_NORD_XS = [];
  for (let x = BOUNDS.minX + ZAUN_HX; x <= BOUNDS.maxX - ZAUN_HX + 1e-6; x += 8) ZAUN_NORD_XS.push(x);
  const ZAUN_SEITEN_ZS = [];
  for (let z = BOUNDS.minZ + ZAUN_HX; z <= BOUNDS.maxZ - ZAUN_HX + 1e-6; z += 8) ZAUN_SEITEN_ZS.push(z);

  // Startlauben: 12 × 4,2 × 39 bei (∓52, 0).
  const LAUBE_X = 52;
  const LAUBE_SPAWN_ZS = [-16, -6, 6, 16];
  const LAUBE_DEFS = [
    { id: 'west', variant: 'a', team: 'west', name: 'Azimut', x: -LAUBE_X, z: 0, yaw: 0 },
    { id: 'ost', variant: 'b', team: 'ost', name: 'Zenit', x: LAUBE_X, z: 0, yaw: 0 },
  ];

  // Spawnblenden: 1,2 × 2,8 × 8 bei (±43, ±26). Die Blenden standen vorher
  // auf z = ±10 und verdeckten mitten im Feld den Blick auf die Laube-Spawns;
  // weiter außen (Dez 2026) rahmen sie die Spawn-Achsen frei.
  const BLENDE_HX = 0.6, BLENDE_HZ = 4, BLENDE_TOP = 2.8;
  const BLENDE_DEFS = [];
  for (const sz of [-1, 1]) {
    for (const sx of [-1, 1]) {
      BLENDE_DEFS.push({
        id: (sx < 0 ? 'west' : 'ost') + '-' + (sz < 0 ? 'nord' : 'sued'),
        x: sx * 43, z: sz * 26, yaw: 0, variant: sx < 0 ? 'a' : 'b',
      });
    }
  }

  // Messstelen: 1,8 × 5 × 1,8 bei (0, Reihen-Z), Varianten a/b/c = N/M/S.
  const STELE_HX = 0.9, STELE_HOEHE = 5;
  const STELEN_DEFS = REIHEN.map(function (row) {
    return { id: row, row: row, label: row, name: REIHEN_NAMEN[row], variant: REIHEN_VARIANTEN[row], x: 0, z: REIHEN_Z[row] };
  });

  // Peilsockel + Peilpulte: 6 Positionen (Reihe × Seite).
  const SOCKEL_DEFS = [];
  const PULT_DEFS = [];
  for (const row of REIHEN) {
    for (const side of ['west', 'ost']) {
      const x = side === 'west' ? -PULT_X : PULT_X;
      const z = REIHEN_Z[row];
      const id = row + '-' + side;
      SOCKEL_DEFS.push({ id: id, row: row, side: side, variant: REIHEN_VARIANTEN[row], x: x, z: z });
      PULT_DEFS.push({ id: id, row: row, side: side, variant: side === 'west' ? 'a' : 'b', x: x, z: z, y: SOCKEL_Y, yaw: 0 });
    }
  }

  // Randterrassen (22 × 2,4 × 8) bei (0, ∓34) und Rampen (9 × 2,4 × 5) bei (±15,5, ±34).
  const TERRASSE_HX = 11, TERRASSE_HZ = 4, TERRASSE_Z = 34;
  const TERRASSEN_DEFS = [
    { id: 'nord', seite: 'nord', variant: 'a', x: 0, z: -TERRASSE_Z },
    { id: 'sued', seite: 'sued', variant: 'b', x: 0, z: TERRASSE_Z },
  ];
  const RAMPE_X = 15.5, RAMPE_HX = 4.5, RAMPE_HZ = 2.5;
  const RAMPE_SLOPE = TERRASSE_Y / (2 * RAMPE_HX);   // 0,26667
  const RAMPEN_DEFS = [];
  for (const sz of [-1, 1]) {
    for (const sx of [-1, 1]) {
      const west = sx < 0;
      RAMPEN_DEFS.push({
        id: (west ? 'west' : 'ost') + '-' + (sz < 0 ? 'nord' : 'sued'),
        terrasse: sz < 0 ? 'nord' : 'sued',
        seite: west ? 'west' : 'ost',
        variant: west ? 'a' : 'b',
        x: sx * RAMPE_X, z: sz * TERRASSE_Z, yaw: 0,
        slopeX: west ? RAMPE_SLOPE : -RAMPE_SLOPE,   // West steigt nach +X, Ost nach −X
        fussX: sx * (RAMPE_X + RAMPE_HX),            // ±20 (y = 0)
        obenX: sx * (RAMPE_X - RAMPE_HX),            // ±11 (y = 2,4, Terrassenkante)
      });
    }
  }

  // Windmauern (1,2 × 2,5 × 5) bei (±11, ±7).
  const WINDMAUER_HX = 0.6, WINDMAUER_HZ = 2.5, WINDMAUER_TOP = 2.5;
  const WINDMAUER_DEFS = [];
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      WINDMAUER_DEFS.push({
        id: (sx < 0 ? 'west' : 'ost') + '-' + (sz < 0 ? 'nord' : 'sued'),
        x: sx * 11, z: sz * 7, yaw: 0, variant: sx < 0 ? 'a' : 'b',
      });
    }
  }

  // Quertritte (5 × 0,08 × 16) bündig bei (±30, ±13), rein visuell.
  const QUERTRITT_DEFS = [];
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      QUERTRITT_DEFS.push({
        id: (sx < 0 ? 'west' : 'ost') + '-' + (sz < 0 ? 'nord' : 'sued'),
        x: sx * 30, z: sz * 13, yaw: 0, variant: sx < 0 ? 'a' : 'b',
      });
    }
  }

  // Reihenanzeiger (0,9 × 3,2 × 0,9) bei (∓37, 0), Schauseiten ±X.
  const ANZEIGER_HALF = 0.45, ANZEIGER_TOP = 3.2, ANZEIGER_X = 37;
  const ANZEIGER_DEFS = [
    { id: 'west', x: -ANZEIGER_X, z: 0, yaw: 0, variant: 'a' },
    { id: 'ost', x: ANZEIGER_X, z: 0, yaw: 0, variant: 'b' },
  ];

  // Deckungsblöcke (3,2 × 1,35 × 1,7) bei (±34, ±26).
  const DECKUNG_HX = 1.6, DECKUNG_HZ = 0.85, DECKUNG_TOP = 1.35;
  const DECKUNGSBLOCK_DEFS = [];
  for (const sz of [-1, 1]) {
    for (const sx of [-1, 1]) {
      DECKUNGSBLOCK_DEFS.push({
        id: (sx < 0 ? 'west' : 'ost') + '-' + (sz < 0 ? 'nord' : 'sued'),
        x: sx * 34, z: sz * 26, yaw: 0, variant: sx < 0 ? 'a' : 'b',
      });
    }
  }

  // ---------------------------------------------------------------------------
  // Zweite Etage: zwei gespiegelte Hochgerüste bei (∓42, −36), Deck y = 12 m
  // ---------------------------------------------------------------------------
  // Die Grundfläche bleibt 120 × 88 m. Die Gerüste stehen am nördlichen Rand
  // der Laufwege (Deck x |34…50|, z −41…−31; Stützen und Aufzugsschacht
  // |x| 34…43,3, z −41…−28,4) und überragen die alte Landmarke (Stele 5 m).
  // Deck, Stützen, Geländer, Schachtführung und die mitfahrenden Aufzugs-Solids
  // sind Solids (supportAt in game.js trägt Deck und Aufzug; s.bottom hält die
  // Wege darunter frei). Leitern stehen als Einträge in ladders (game.js:
  // tryStartClimb/updateClimb). Aufzüge fahren automatisch im update zwischen
  // y = 0,04 und y = 12; wer auf der Plattform steht, wird über supportAt
  // mitgenommen (game.js setzt pos.y = supportAt(...)).
  const DECK_TOP = 12;
  const DECK_DICKE = 0.35;
  const DECK_UNTEN = DECK_TOP - DECK_DICKE;     // 11,65
  const DECK_HX = 8, DECK_HZ = 5;               // Deck 16 × 10 m
  const GELAENDER_HOEHE = 1.1;
  const GELAENDER_TOP = DECK_TOP + GELAENDER_HOEHE;   // 13,1
  const GELAENDER_HALB = 0.08;
  const STUETZE_HALB = 0.225;                   // Stützen 0,45 × 0,45 m
  const GERUEST_HOEHE = 15.4;                   // Mastspitze (höchste Landmarke)
  const SCHACHT_HX = 1.3, SCHACHT_HZ = 1.3;     // Aufzug 2,6 × 2,6 m
  const SCHACHT_LZ = 6.3;                       // Schachtmitte lokal z (z 5,0…7,6)
  const SCHACHT_SCHIENE_X = 1.34, SCHACHT_SCHIENE_HALB = 0.05;
  const AUFZUG_BODEN = 0.25;                    // Bodenplatte 0,25 m dick
  const AUFZUG_RUHE = 0.04;                     // Ruhehöhe unten (Oberkante)
  const AUFZUG_SPEED = 2.8;                     // m/s (bei dt ≤ 0,1 → 0,28 < STEP_DOWN 0,35)
  const AUFZUG_WARTEN_UNTEN = 4.0;              // s Halt unten
  const AUFZUG_WARTEN_OBEN = 3.5;               // s Halt oben
  const AUFZUG_GELAENDER_X = 1.24;              // Seitengeländer lokal x = ±1,24
  const AUFZUG_GELAENDER_HALB = 0.06;
  const LEITER_LX = 4.6, LEITER_LZ = 5.14;      // Leiter vor der Südkante
  const LEITER_DECK_LZ = 4.1;                   // Landepunkt auf dem Deck
  const LEITER_ZONE_X = 0.6;
  const LEITER_ZONE_ZMIN = 5.45, LEITER_ZONE_ZMAX = 7.5;
  const STUETZEN_LOKAL = [
    [-7.5, -4.5], [-2.5, -4.5], [2.5, -4.5], [7.5, -4.5],
    [-7.5, 4.5], [-3.0, 4.5], [3.0, 4.5], [7.5, 4.5],
  ];
  const HOCHGERUEST_DEFS = [
    { id: 'west', variant: 'a', mx: 1, x: -42, z: -36, yaw: 0 },
    { id: 'ost', variant: 'b', mx: -1, x: 42, z: -36, yaw: 0 },
  ];
  // Südliche Geländerabschnitte (lokale x-Intervalle): Lücke für den Aufzug
  // (x −1,35…+1,35) und für die Leiter (mx · 4,6 ± 0,9; Spielerradius 0,45
  // plus etwas Spiel, damit man die Leiterlücke gerade hinunterlaufen kann).
  function suedGelaenderSegmente(mx) {
    const lx = mx * LEITER_LX;
    const luecken = [[-SCHACHT_HX - 0.05, SCHACHT_HX + 0.05], [lx - 0.9, lx + 0.9]];
    luecken.sort(function (a, b) { return a[0] - b[0]; });
    const segs = [];
    let cursor = -DECK_HX;
    for (let i = 0; i < luecken.length; i++) {
      if (luecken[i][0] - cursor > 0.2) segs.push([cursor, luecken[i][0]]);
      cursor = Math.max(cursor, luecken[i][1]);
    }
    if (DECK_HX - cursor > 0.2) segs.push([cursor, DECK_HX]);
    return segs;
  }

  // Spawnpunkte: a–d West (Blick Ost, yaw +π/2), e–h Ost (Blick West, yaw −π/2).
  const SPAWN_DEFS = [];
  for (const laube of LAUBE_DEFS) {
    const yaw = laube.id === 'west' ? Math.PI / 2 : -Math.PI / 2;
    for (let i = 0; i < LAUBE_SPAWN_ZS.length; i++) {
      SPAWN_DEFS.push({
        marker: String.fromCharCode(97 + SPAWN_DEFS.length),   // a…h
        index: i + 1,
        team: laube.team,
        laube: laube.id,
        x: laube.x, z: LAUBE_SPAWN_ZS[i], yaw: yaw,
        blick: laube.id === 'west' ? 'ost' : 'west',
      });
    }
  }

  // Offenes Hochebenen-Tageslicht: klarer Blauhimmel mit mehr Sättigung gegen
  // den helleren Feldboden (Dez 2026: vorher 0xb8cddd — Himmel/Boden fast
  // gleichhell,Kontrastarmut war ein QA-Befund).
  const RIM = { color: 0xe6f2ff, intensity: 0.28, power: 3.0 };
  const SKY_COLOR = 0x86b3d9;
  const FOG_DENSITY = 0.0019;

  // Punktlichter: drei Messstelen und beide Reihenanzeiger (Atmen in update).
  const LICHT_DEFS = [
    { name: 'Meridian_Licht_Nord', color: 0xf2f7ff, base: 6, amp: 0.6, speed: 1.1, phase: 0.2, distance: 18, x: 0, y: 4.6, z: REIHEN_Z.N },
    { name: 'Meridian_Licht_Mitte', color: 0xf6faff, base: 8, amp: 0.8, speed: 0.9, phase: 1.4, distance: 22, x: 0, y: 4.8, z: REIHEN_Z.M },
    { name: 'Meridian_Licht_Sued', color: 0xf2f7ff, base: 6, amp: 0.6, speed: 1.2, phase: 2.6, distance: 18, x: 0, y: 4.6, z: REIHEN_Z.S },
    { name: 'Meridian_Licht_Anzeiger_West', color: 0xeaf3ff, base: 4, amp: 0.5, speed: 1.3, phase: 0.7, distance: 14, x: -ANZEIGER_X, y: 3.6, z: 0 },
    { name: 'Meridian_Licht_Anzeiger_Ost', color: 0xeaf3ff, base: 4, amp: 0.5, speed: 1.3, phase: 2.1, distance: 14, x: ANZEIGER_X, y: 3.6, z: 0 },
    // Dressing-Erweiterung (Dezember 2026): warmer Akzent für die Armillarsphäre.
    { name: 'Meridian_Licht_Armillarsphaere', color: 0xffe6b8, base: 4, amp: 0.4, speed: 0.8, phase: 1.0, distance: 20, x: 8, y: 3.2, z: 5 },
  ];

  // Teams: West – Azimut Kobaltblau #3065DF Raute, Ost – Zenit Bernstein #FFB52E Quadrat.
  const TEAM_DEFS = [
    { id: 'west', name: 'Azimut', symbol: 'raute', form: 'raute', color: '#3065DF', seite: 'west', spawnX: -LAUBE_X, blick: 'ost', yaw: Math.PI / 2 },
    { id: 'ost', name: 'Zenit', symbol: 'quadrat', form: 'quadrat', color: '#FFB52E', seite: 'ost', spawnX: LAUBE_X, blick: 'west', yaw: -Math.PI / 2 },
  ];

  // Lobby-/Menü-Eintrag (Level 15, Doppelpeilung).
  const LOBBY_ENTRY = {
    id: MAP_ID,
    param: 'map=' + MAP_ID,
    level: LEVEL,
    title: 'Fernmaß',
    subtitle: 'Das Meridianfeld – Freiluft-Vermessungsfeld auf einer Hochebene',
    mode: 'doppelpeilung',
    size: '120 × 88 m',
    spawns: SPAWN_DEFS.length,
    teams: 2,
    reihen: REIHEN.length,
    punkteZumSieg: WIN_SCORE,
    spielzeit: MATCH_SECONDS,
    bestaetigung: CONFIRM_SECONDS,
    zeitfenster: WINDOW_SECONDS,
    umschaltpause: SWITCH_SECONDS,
  };

  // Regelwerk der Doppelpeilung (nur Daten – der Controller setzt sie um).
  const MERIDIAN_REGELN = {
    modus: 'doppelpeilung',
    titel: 'Doppelpeilung',
    teamGroesse: TEAM_GROESSE,              // 4 gegen 4
    spielfeld: {
      breite: BOUNDS.maxX - BOUNDS.minX,    // 120
      tiefe: BOUNDS.maxZ - BOUNDS.minZ,     // 88
      hoehe: 18,                            // Raumhöhe inkl. zweiter Etage (Gerüst bis 15,4 m)
      begehbarBreite: BOUNDS.maxX - BOUNDS.minX - 2 * ZAUN_HZ,   // 119,4
      begehbarTiefe: BOUNDS.maxZ - BOUNDS.minZ - 2 * ZAUN_HZ,    // 87,4
      hoehen: [0, TERRASSE_Y, DECK_TOP],    // begehbare Höhen 0, 2,4 und 12 m (zweite Etage)
      hoechsteLandmarke: GERUEST_HOEHE,     // 15,4 m (Vermessungsmast auf dem Hochgerüst)
      zweiteEtage: DECK_TOP,                // Deckhöhe 12 m
    },
    etage: {
      hoehe: DECK_TOP,
      gerueste: HOCHGERUEST_DEFS.length,    // 2 (West/Ost gespiegelt)
      aufzuege: HOCHGERUEST_DEFS.length,    // 2 (je Gerüst einer)
      leitern: HOCHGERUEST_DEFS.length,     // 2 (je Gerüst eine)
      deckBreite: 2 * DECK_HX,              // 16
      deckTiefe: 2 * DECK_HZ,               // 10
      aufzugFahrt: AUFZUG_SPEED,            // m/s
    },
    reihen: REIHEN.slice(),                 // N, M, S
    reihenNamen: { N: 'Nord', M: 'Mitte', S: 'Süd' },
    reihenFolge: REIHEN_FOLGE.slice(),      // Nord → Süd → Mitte → Nord
    reihenZ: { N: REIHEN_Z.N, M: REIHEN_Z.M, S: REIHEN_Z.S },   // −25, 0, +25
    reihenAnzahl: REIHEN.length,            // 3
    pultX: PULT_X,                          // 24
    pultAbstand: 2 * PULT_X,                // 48 m
    pultAnzahl: PULT_DEFS.length,           // 6
    pulteProReihe: 2,
    pultPunkte: PULT_DEFS.map(function (p) {
      return { id: p.id, row: p.row, side: p.side, x: p.x, z: p.z, sockelY: SOCKEL_Y };
    }),
    messstelen: STELEN_DEFS.map(function (s) {
      return { row: s.row, name: s.name, x: s.x, z: s.z, hoehe: STELE_HOEHE };
    }),
    bestaetigungsdauer: CONFIRM_SECONDS,    // 0,6 s
    bestaetigung: {
      dauer: CONFIRM_SECONDS,
      ununterbrochen: true,                 // Abbruch bei Verlassen oder Loslassen
      reihenfolge: 'frei',                  // West-/Ostpult in beliebiger Reihenfolge
      zweiVerschiedeneMitglieder: true,     // dasselbe Mitglied zählt nicht doppelt
      gleichesPultVerlaengertNicht: true,
      anwesenheitZaehltNicht: true,
      pulteNichtBesitzbar: true,
    },
    zeitfenster: WINDOW_SECONDS,            // 5 s ab der ersten Bestätigung
    fensterBeginn: 'ersteBestaetigung',
    fensterJeTeam: 'getrennt',
    umschaltpause: SWITCH_SECONDS,          // 5 s, nächste Reihe wird angezeigt
    naechsteReiheWaehrendPause: true,
    punkteProAbschluss: 1,
    punkteZumSieg: WIN_SCORE,               // 6
    gleichzeitigerAbschluss: 'keinPunkt',   // beide Teams im selben Tick
    gleichzeitigNaechsteReihe: 'gleicheReihe',   // dieselbe Reihe neu nach der Pause
    spielzeit: MATCH_SECONDS,               // 480 s = 8 min
    zeitablauf: 'fuehrendesTeam',
    gleichstand: 'verlaengerung',           // bei Gleichstand nächster Punkt
    verlaengerung: OVERTIME_SECONDS,        // max. 60 s
    verlaengerungEnde: 'unentschieden',
    respawnSekunden: RESPAWN_SECONDS,       // 5 s
    spawnsProTeam: LAUBE_SPAWN_ZS.length,   // 4
    spawnWahl: 'groessterAbstand',          // bevorzugt ohne gegnerische Sichtlinie
    spawnPunkte: SPAWN_DEFS.map(function (sp) {
      return { marker: sp.marker, team: sp.team, laube: sp.laube, x: sp.x, z: sp.z, yaw: sp.yaw };
    }),
    teams: TEAM_DEFS.map(function (t) {
      return { id: t.id, name: t.name, symbol: t.symbol, form: t.form, color: t.color, seite: t.seite, spawnX: t.spawnX, blick: t.blick };
    }),
  };

  // ---------------------------------------------------------------------------
  // Statisches Backen (Draw-Call-Reduktion, Bauart wie siegelbank.js)
  // ---------------------------------------------------------------------------
  // Der Builder klont je Variante EINEN Prototyp (Klone teilen Geometrie,
  // Materialien und Texturen) und verschmilzt danach alle statischen Meshes je
  // Material (+ Attribut-/Schatten-Signatur) zu einem Mesh. Nicht gebacken
  // werden Meshes mit userData.noBake – der Builder markiert vorher den ganzen
  // Teilbaum der keepGroups (Peilpulte, Messstelen, Reihenanzeiger, Lichter).
  // Unsichtbare Meshes und Meshes mit visible === false werden übersprungen.
  // Schlägt das Backen fehl, bleibt der Baum stehen.
  function bakeWorld(T, root) {
    const invRoot = new T.Matrix4().copy(root.matrixWorld).invert();
    const buckets = new Map();
    const v = new T.Vector3();
    const m4 = new T.Matrix4();
    const n3 = new T.Matrix3();

    function readPart(mesh, matrix, material, start, count, indexed) {
      if (!material || !(count > 0)) return;
      const geo = mesh.geometry;
      const pos = geo.attributes.position;
      if (!pos) return;
      const nor = geo.attributes.normal || null;
      const uv = geo.attributes.uv || null;
      const forceCol = false;
      const flip = matrix.determinant() < 0;
      const sig = (nor ? 'n' : '-') + (uv ? 'u' : '-');
      const cast = mesh.castShadow ? 1 : 0;
      const recv = mesh.receiveShadow ? 1 : 0;
      const order = mesh.renderOrder || 0;
      const key = material.uuid + '|' + cast + recv + '|' + order + '|' + sig;
      let b = buckets.get(key);
      if (!b) {
        b = { material: material, cast: cast, recv: recv, order: order, nor: !!nor, uv: !!uv, parts: [], total: 0 };
        buckets.set(key, b);
      }
      const P = new Float32Array(count * 3);
      const N = nor ? new Float32Array(count * 3) : null;
      const U = uv ? new Float32Array(count * 2) : null;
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
      }
      b.parts.push({ P: P, N: N, U: U, count: count });
      b.total += count;
      void forceCol;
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
      readPart(o, m4, o.material, 0, full, indexed);
    });

    const merged = new T.Group();
    merged.name = 'Meridian15_Gebaeude';
    buckets.forEach(function (b) {
      const total = b.total;
      if (!total) return;
      const P = new Float32Array(total * 3);
      const N = b.nor ? new Float32Array(total * 3) : null;
      const U = b.uv ? new Float32Array(total * 2) : null;
      let o = 0;
      for (let i = 0; i < b.parts.length; i++) {
        const p = b.parts[i];
        P.set(p.P, o * 3);
        if (N) N.set(p.N, o * 3);
        if (U) U.set(p.U, o * 2);
        o += p.count;
      }
      const g = new T.BufferGeometry();
      g.setAttribute('position', new T.BufferAttribute(P, 3));
      if (N) g.setAttribute('normal', new T.BufferAttribute(N, 3));
      if (U) g.setAttribute('uv', new T.BufferAttribute(U, 2));
      g.computeBoundingBox();
      g.computeBoundingSphere();
      const mesh = new T.Mesh(g, b.material);
      mesh.name = 'Meridian_' + (b.material.name || (b.material.color ? b.material.color.getHexString() : 'Material'));
      mesh.castShadow = !!b.cast;
      mesh.receiveShadow = !!b.receiveShadow;
      mesh.renderOrder = b.order;
      merged.add(mesh);
    });
    return merged;
  }

  function markNoBake(obj) {
    obj.traverse(function (o) { o.userData.noBake = true; });
  }

  // ---------------------------------------------------------------------------
  // Draw-Calls senken (Dezember 2026): Die Frisch-Module (Peilpulte, Messstelen,
  // Reihenanzeiger) laufen als Keep-Groups durchs Backen und bestehen aus vielen
  // kleinen Meshes. Pro Modul werden alle statischen Meshes — also solche, die
  // unter den Steuerfunktionen weder Sichtbarkeit, Material noch Weltposition
  // ändern — zu einer Geometrie je Material verschmolzen. Umschaltbare Teile
  // (Leuchtbänder, Anzeigen, Fortschrittsbalken) bleiben einzeln, damit
  // setState/setActive/update unverändert laufen.
  // ---------------------------------------------------------------------------
  function mergeStaticModule(T, modRoot, variant) {
    if (!modRoot || !modRoot.isObject3D) return 0;
    modRoot.updateMatrixWorld(true);
    const meshes = [];
    modRoot.traverse(function (o) {
      if (o.isMesh && !Array.isArray(o.material)) meshes.push(o);
    });
    if (meshes.length < 6) return 0;
    const ud = modRoot.userData || {};

    function snap() {
      return meshes.map(function (m) {
        const e = m.matrixWorld.elements;
        return (m.visible ? 1 : 0) + ':' + (m.material ? m.material.uuid : '') + ':' +
          e[0] + ',' + e[1] + ',' + e[2] + ',' + e[4] + ',' + e[5] + ',' + e[6] + ',' +
          e[8] + ',' + e[9] + ',' + e[10];
      });
    }
    const base = snap();
    const dyn = meshes.map(function () { return false; });
    function probe(fn) {
      try { fn(); } catch (_) { return; }
      modRoot.updateMatrixWorld(true);
      const s = snap();
      for (let i = 0; i < meshes.length; i++) {
        if (s[i] !== base[i]) dyn[i] = true;
      }
    }
    const noop = function () {};
    probe(function () { (ud.setActive || noop)(true); });
    probe(function () { (ud.setActive || noop)(false); });
    probe(function () { (ud.setState || noop)({ row: 'N', phase: 'active', remainingSeconds: 0 }); });
    probe(function () { (ud.setState || noop)({ row: 'S', phase: 'next', remainingSeconds: 3 }); });
    probe(function () { (ud.setState || noop)({ row: 'M', active: true, holdSeconds: 2, confirmed: true }); });
    probe(function () { for (let i = 0; i < 10; i++) (ud.update || noop)(0.05); });
    probe(function () { (ud.pulse || noop)(); });

    // Statische Teile je Material bündeln.
    const groups = new Map();
    for (let i = 0; i < meshes.length; i++) {
      if (dyn[i]) continue;
      const m = meshes[i];
      const key = m.material.uuid + '|' + (m.castShadow ? 1 : 0) + (m.receiveShadow ? 1 : 0) + '|' + (m.renderOrder || 0);
      let g = groups.get(key);
      if (!g) { g = []; groups.set(key, g); }
      g.push(m);
    }

    const invRoot = new T.Matrix4().copy(modRoot.matrixWorld).invert();
    const m4 = new T.Matrix4();
    let mergedCount = 0;
    groups.forEach(function (parts) {
      if (parts.length < 2) return;
      const geos = parts.map(function (mesh) {
        const g = mesh.geometry.index ? mesh.geometry.toNonIndexed() : mesh.geometry.clone();
        m4.multiplyMatrices(invRoot, mesh.matrixWorld);
        g.applyMatrix4(m4);
        return g;
      });
      const hasUv = geos.some(function (g) { return !!g.attributes.uv; });
      const hasCol = geos.some(function (g) { return !!g.attributes.color; });
      let total = 0;
      for (const g of geos) total += g.attributes.position.count;
      const pos = new Float32Array(total * 3);
      const nrm = new Float32Array(total * 3);
      const uv = hasUv ? new Float32Array(total * 2) : null;
      const col = hasCol ? new Float32Array(total * 3) : null;
      let o = 0;
      for (const g of geos) {
        const c = g.attributes.position.count;
        pos.set(g.attributes.position.array, o * 3);
        if (g.attributes.normal) nrm.set(g.attributes.normal.array, o * 3);
        if (hasUv && g.attributes.uv) uv.set(g.attributes.uv.array, o * 2);
        if (hasCol && g.attributes.color) col.set(g.attributes.color.array, o * 3);
        o += c;
        g.dispose();
      }
      const out = new T.BufferGeometry();
      out.setAttribute('position', new T.BufferAttribute(pos, 3));
      out.setAttribute('normal', new T.BufferAttribute(nrm, 3));
      if (uv) out.setAttribute('uv', new T.BufferAttribute(uv, 2));
      if (col) out.setAttribute('color', new T.BufferAttribute(col, 3));
      out.computeBoundingSphere();
      const first = parts[0];
      const mesh = new T.Mesh(out, first.material);
      mesh.name = (first.name || 'Modul') + '_statisch';
      mesh.castShadow = !!first.castShadow;
      mesh.receiveShadow = !!first.receiveShadow;
      mesh.renderOrder = first.renderOrder || 0;
      modRoot.add(mesh);
      for (const p of parts) if (p.parent) p.parent.remove(p);
      mergedCount += parts.length - 1;
    });

    // Ausgangszustand wiederherstellen (Probe hat Row/Phase verstellt).
    modRoot.updateMatrixWorld(true);
    try { (ud.setActive || noop)(false); } catch (_) {}
    try { (ud.setState || noop)({ row: 'N', phase: 'active', remainingSeconds: 0 }); } catch (_) {}
    modRoot.updateMatrixWorld(true);
    return mergedCount;
  }

  // Helle Hochebenen-Stimmung: Standardlichter der Szene (Hemisphäre, Sonne,
  // Fill) auf klares Tageslicht setzen, bevor die eigenen Lichter dazukommen.
  function tuneLights(scene) {
    scene.traverse(function (o) {
      if (o.isHemisphereLight) {
        o.color.setHex(0xeaf4ff);
        o.groundColor.setHex(0x8a8574);
        o.intensity = 0.95;
      } else if (o.isDirectionalLight) {
        if (o.castShadow) { o.color.setHex(0xfff4e2); o.intensity = 2.0; }
        else { o.color.setHex(0xc3d6ea); o.intensity = 0.5; }
      }
    });
  }

  // ---------------------------------------------------------------------------
  // Karten-Builder
  // ---------------------------------------------------------------------------
  function build(T, scene, A) {
    if (!T || !scene) throw new Error('Meridian.build: THREE und scene werden benötigt.');
    if (!A || !A.feldboden || !A.randzaun || !A.startlaube || !A.spawnblende || !A.peilsockel ||
        !A.peilpult || !A.messstele || !A.randterrasse || !A.terrassenrampe || !A.platzbelag ||
        !A.windmauer || !A.quertritt || !A.reihenanzeiger || !A.deckungsblock ||
        !A.hochgeruest || !A.leiter || !A.aufzug) {
      throw new Error('Meridian.build: window.MERIDIAN_ASSETS fehlt oder unvollständig (meridian-assets.bundle.js noch nicht geladen?).');
    }

    try { tuneLights(scene); } catch (_) { /* Lichtstimmung ist optional */ }

    const root = new T.Group();
    root.name = 'Meridian15_Welt';

    const solids = [];     // Bewegung/Schüsse: shape box/ramp (yaw, top, far, bei Überkopf bottom)
    const obstacles = [];  // Fahrzeug-/Rover-Kollision: { x, z, r, kind }
    const items = [];      // keine interaktiven Module unter den 14 Bausteinen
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
      return { x: cx + lx * c + lz * sn, z: cz - lx * sn + lz * c };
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
        if (typeof factory !== 'function') throw new Error('Meridian.build: Asset fehlt: ' + kind);
        proto = variant == null ? factory() : factory(variant);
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

    // =========================================================================
    // 1 · Feldboden (120 × 0,8 × 88, Oberkante y = 0), rein visuell
    // =========================================================================
    const feldbodenMesh = place(A.feldboden, 'feldboden', 0, 0, 0, { y: FLOOR_Y, variant: 'a' });
    const feldboden = {
      x: 0, y: FLOOR_Y, z: 0, variant: 'a',
      breite: BOUNDS.maxX - BOUNDS.minX, tiefe: BOUNDS.maxZ - BOUNDS.minZ, hoehe: 0.8,
      unten: -0.8, oben: FLOOR_Y,
      mesh: feldbodenMesh,
    };

    // =========================================================================
    // 2 · Randzaun (52 Segmente, 8 × 3 × 0,6): Mittelachsen auf 120 × 88
    // =========================================================================
    const randzaeune = [];
    function addRandzaun(seite, x, z, yaw, variant, index) {
      const mesh = place(A.randzaun, 'randzaun', x, z, yaw, { y: FLOOR_Y, variant: variant });
      const col = mesh.userData && mesh.userData.colliders && mesh.userData.colliders[0];
      const hx = col ? col.size[0] / 2 : ZAUN_HX;
      const hz = col ? col.size[2] / 2 : ZAUN_HZ;
      const top = col ? col.center[1] + col.size[1] / 2 : ZAUN_HOEHE;
      solidBox(x, z, hx, hz, top, {
        yaw: yaw, wall: true, walk: false, randzaun: true, seite: seite, variant: variant,
      });
      obstacleBox(x, z, yaw, hx, hz, 'randzaun');
      randzaeune.push({
        id: seite + '-' + (index + 1), seite: seite, x: x, z: z, yaw: yaw, variant: variant,
        hx: hx, hz: hz, hoehe: top, mesh: mesh,
      });
    }
    ZAUN_NORD_XS.forEach(function (x, i) {
      addRandzaun('nord', x, BOUNDS.minZ, 0, i % 2 ? 'b' : 'a', i);
    });
    ZAUN_NORD_XS.forEach(function (x, i) {
      addRandzaun('sued', x, BOUNDS.maxZ, 0, i % 2 ? 'b' : 'a', i);
    });
    ZAUN_SEITEN_ZS.forEach(function (z, i) {
      addRandzaun('west', BOUNDS.minX, z, Math.PI / 2, i % 2 ? 'b' : 'a', i);
    });
    ZAUN_SEITEN_ZS.forEach(function (z, i) {
      addRandzaun('ost', BOUNDS.maxX, z, Math.PI / 2, i % 2 ? 'b' : 'a', i);
    });

    // =========================================================================
    // 3 · Startlauben (2) bei (∓52, 0): 11 Modul-Collider je Laube, 8 Spawns
    // =========================================================================
    // Das Laubendach (y 3,88…4,2) und die Türstürze (y 2,85…3,88) sind
    // Überkopf-Solids mit bottom: darunter bleibt der Weg frei; das Dach ist
    // nicht begehbar (walk: false).
    const startlauben = [];
    for (const def of LAUBE_DEFS) {
      const mesh = place(A.startlaube, 'startlaube', def.x, def.z, def.yaw, { y: FLOOR_Y, variant: def.variant });
      const teile = [];
      for (const c of (mesh.userData.colliders || [])) {
        const cx = def.x + c.center[0];
        const cy = c.center[1];
        const cz = def.z + c.center[2];
        const bottom = cy - c.size[1] / 2;
        const top = cy + c.size[1] / 2;
        const hx = c.size[0] / 2, hz = c.size[2] / 2;
        const opts = {
          yaw: def.yaw, wall: true, walk: c.walkable === false ? false : (c.walkable === true),
          startlaube: true, laubeId: def.id, laubePart: c.name,
        };
        if (bottom > 0.05) opts.bottom = bottom;
        solidBox(cx, cz, hx, hz, top, opts);
        if (bottom <= 0.05) obstacleBox(cx, cz, def.yaw, hx, hz, 'startlaube');
        teile.push({
          name: c.name, x: cx, y: cy, z: cz, hx: hx, hz: hz, bottom: bottom, top: top,
        });
      }
      const exits = (mesh.userData.exits || []).map(function (ex) {
        return {
          name: ex.name,
          x: def.x + ex.position[0], y: ex.position[1], z: def.z + ex.position[2],
          direction: ex.direction.slice(),
          clearWidth: ex.clearWidth, clearHeight: ex.clearHeight,
        };
      });
      const spawnZ = (mesh.userData.spawnPoints || []).map(function (p) { return def.z + p[2]; });
      startlauben.push({
        id: def.id, variant: def.variant, team: def.team, name: def.name,
        x: def.x, y: FLOOR_Y, z: def.z, yaw: def.yaw,
        breite: 12, tiefe: 39, hoehe: 4.2, oben: 4.2,
        spawnZ: spawnZ, spawnX: def.x,
        ausgaenge: exits,
        symbol: mesh.userData.symbol,
        roofWalkable: false,
        teile: teile,
        mesh: mesh,
      });
    }

    // Spawnpunkte (a–d West, e–h Ost) und Datenliste.
    const spawns = SPAWN_DEFS.map(function (sp) {
      return { x: sp.x, z: sp.z, yaw: sp.yaw, team: sp.team };
    });
    const spawnpunkte = SPAWN_DEFS.map(function (sp) {
      return {
        marker: sp.marker, index: sp.index, team: sp.team, laube: sp.laube, blick: sp.blick,
        x: sp.x, y: FLOOR_Y, z: sp.z, yaw: sp.yaw, spawnYaw: sp.yaw,
      };
    });

    // =========================================================================
    // 4 · Spawnblenden (4) bei (±43, ±10): 1,2 × 2,8 × 8, blockieren Einblick
    // =========================================================================
    const spawnblenden = [];
    for (const def of BLENDE_DEFS) {
      const mesh = place(A.spawnblende, 'spawnblende', def.x, def.z, def.yaw, { y: FLOOR_Y, variant: def.variant });
      solidBox(def.x, def.z, BLENDE_HX, BLENDE_HZ, BLENDE_TOP, {
        yaw: def.yaw, wall: true, walk: false, spawnblende: true, blendeId: def.id, variant: def.variant,
      });
      obstacleBox(def.x, def.z, def.yaw, BLENDE_HX, BLENDE_HZ, 'spawnblende');
      spawnblenden.push({
        id: def.id, x: def.x, y: FLOOR_Y, z: def.z, yaw: def.yaw, variant: def.variant,
        breite: 2 * BLENDE_HX, tiefe: 2 * BLENDE_HZ, hoehe: BLENDE_TOP, oben: BLENDE_TOP,
        xMin: def.x - BLENDE_HX, xMax: def.x + BLENDE_HX,
        zMin: def.z - BLENDE_HZ, zMax: def.z + BLENDE_HZ,
        mesh: mesh,
      });
    }

    // =========================================================================
    // 5 · Peilsockel (6) bei (±24, Reihen-Z): 5 × 0,35 × 5, ohne Sprung begehbar
    // =========================================================================
    // Plateau-Box (3,3 × 3,3, top 0,35 → liegt unter STEP_UP 0,5) plus vier
    // Rampen-Solids für die 0,85 m breiten abgeschrägten Kanten.
    const peilsockel = [];
    for (const def of SOCKEL_DEFS) {
      const mesh = place(A.peilsockel, 'peilsockel', def.x, def.z, 0, { y: FLOOR_Y, variant: def.variant });
      solidBox(def.x, def.z, SOCKEL_PLATEAU_HALF, SOCKEL_PLATEAU_HALF, SOCKEL_Y, {
        yaw: 0, peilsockel: true, sockelId: def.id, row: def.row, side: def.side, platte: true,
      });
      // Vier Kantenrampen: y0 0,175 in der Kantenmitte, Steigung ±0,4118.
      solidRamp(def.x + SOCKEL_RAMP_MID, def.z, SOCKEL_Y / 2, 0, -SOCKEL_SLOPE, 0, SOCKEL_RAMP_HALF, SOCKEL_PLATEAU_HALF, {
        ramp: true, peilsockel: true, sockelId: def.id, row: def.row, side: def.side, kante: 'ost',
      });
      solidRamp(def.x - SOCKEL_RAMP_MID, def.z, SOCKEL_Y / 2, 0, SOCKEL_SLOPE, 0, SOCKEL_RAMP_HALF, SOCKEL_PLATEAU_HALF, {
        ramp: true, peilsockel: true, sockelId: def.id, row: def.row, side: def.side, kante: 'west',
      });
      solidRamp(def.x, def.z + SOCKEL_RAMP_MID, SOCKEL_Y / 2, 0, 0, -SOCKEL_SLOPE, SOCKEL_PLATEAU_HALF, SOCKEL_RAMP_HALF, {
        ramp: true, peilsockel: true, sockelId: def.id, row: def.row, side: def.side, kante: 'sued',
      });
      solidRamp(def.x, def.z - SOCKEL_RAMP_MID, SOCKEL_Y / 2, 0, 0, SOCKEL_SLOPE, SOCKEL_PLATEAU_HALF, SOCKEL_RAMP_HALF, {
        ramp: true, peilsockel: true, sockelId: def.id, row: def.row, side: def.side, kante: 'nord',
      });
      peilsockel.push({
        id: def.id, row: def.row, side: def.side, variant: def.variant,
        x: def.x, y: FLOOR_Y, z: def.z, yaw: 0,
        breite: 2 * SOCKEL_HALF, tiefe: 2 * SOCKEL_HALF, hoehe: SOCKEL_Y, oben: SOCKEL_Y,
        plateauBreite: 2 * SOCKEL_PLATEAU_HALF, kantenBreite: SOCKEL_BEVEL,
        mesh: mesh,
      });
    }

    // =========================================================================
    // 6 · Peilpulte (6): 1,3 × 1,25 × 0,8, auf y = 0,35; frisch aus der Fabrik
    // =========================================================================
    // userData.interaction (0,6 s Halten) und setState sind Funktionen und
    // überstehen kein Object3D.clone(true) – je Pult eine frische Instanz.
    // Die Anzeigeflächen zeigen nach ±Z (Nord-/Südseite); bedient wird vom
    // Plateau des Peilsockels aus.
    const peilpulte = [];
    for (const def of PULT_DEFS) {
      const mesh = A.peilpult(def.variant);
      mesh.position.set(def.x, def.y, def.z);
      mesh.rotation.y = def.yaw;
      mesh.userData.collidable = true;
      root.add(mesh);
      keepGroups.push(mesh);

      solidBox(def.x, def.z, PULT_HX, PULT_HZ, PULT_TOP, {
        yaw: def.yaw, wall: true, walk: false, peilpult: true, pultId: def.id, row: def.row, side: def.side,
      });
      obstacleBox(def.x, def.z, def.yaw, PULT_HX, PULT_HZ, 'peilpult');

      const interaction = mesh.userData.interaction || { type: 'peilbestaetigung', holdSeconds: CONFIRM_SECONDS, anchor: [0, 1.06, 0] };
      const zustand = { row: def.row, active: true, holdSeconds: 0, confirmed: false };
      const eintrag = {
        id: def.id, row: def.row, side: def.side, variant: def.variant,
        x: def.x, y: def.y, z: def.z, yaw: def.yaw,
        breite: 2 * PULT_HX, tiefe: 2 * PULT_HZ, hoehe: PULT_HOEHE, oben: PULT_TOP,
        sockelHoehe: SOCKEL_Y,
        holdSeconds: interaction.holdSeconds,
        interaction: interaction,
        interactionZone: {
          minX: -PULT_ZONE.hx, maxX: PULT_ZONE.hx,
          minY: PULT_ZONE.minDy, maxY: PULT_ZONE.maxDy,
          minZ: -PULT_ZONE.hz, maxZ: PULT_ZONE.hz,
        },
        // Liefert die Pult-ID, wenn die Fußposition im Bedienbereich dieses
        // Pults auf dem Peilsockel liegt, sonst null.
        getPult: function (worldFeet) {
          if (!worldFeet) return null;
          const dx = worldFeet.x - def.x;
          const dz = worldFeet.z - def.z;
          const dy = (worldFeet.y == null ? SOCKEL_Y : worldFeet.y) - def.y;
          if (Math.abs(dx) > PULT_ZONE.hx || Math.abs(dz) > PULT_ZONE.hz) return null;
          if (dy < PULT_ZONE.minDy || dy > PULT_ZONE.maxDy) return null;
          return def.id;
        },
        setState: function (s) {
          s = s || {};
          if (s.row !== undefined) zustand.row = s.row;
          if (s.active !== undefined) zustand.active = Boolean(s.active);
          zustand.holdSeconds = s.holdSeconds === undefined ? 0 : s.holdSeconds;
          zustand.confirmed = s.confirmed === undefined ? false : Boolean(s.confirmed);
          mesh.setState({
            row: zustand.row, active: zustand.active,
            holdSeconds: zustand.holdSeconds, confirmed: zustand.confirmed,
          });
          return { row: zustand.row, active: zustand.active, holdSeconds: zustand.holdSeconds, confirmed: zustand.confirmed };
        },
        getState: function () {
          return { row: zustand.row, active: zustand.active, holdSeconds: zustand.holdSeconds, confirmed: zustand.confirmed };
        },
        mesh: mesh,
      };
      mesh.setState({ row: def.row, active: true, holdSeconds: 0, confirmed: false });
      peilpulte.push(eintrag);
    }

    // =========================================================================
    // 7 · Messstelen (3) bei (0, −25), (0, 0), (0, +25): 1,8 × 5 × 1,8
    // =========================================================================
    // Je Stele eine frische Instanz (setActive ist eine Funktion der Gruppe,
    // kein Clone). Kollision bleibt fest, unabhängig von der aktiven Reihe.
    const messstelen = [];
    for (const def of STELEN_DEFS) {
      const mesh = A.messstele(def.variant);
      mesh.position.set(def.x, FLOOR_Y, def.z);
      mesh.rotation.y = 0;
      mesh.userData.collidable = true;
      root.add(mesh);
      keepGroups.push(mesh);
      solidBox(def.x, def.z, STELE_HX, STELE_HX, STELE_HOEHE, {
        yaw: 0, wall: true, walk: false, messstele: true, row: def.row, variant: def.variant,
      });
      obstacleBox(def.x, def.z, 0, STELE_HX, STELE_HX, 'messstele');
      const eintrag = {
        id: def.id, row: def.row, label: def.label, name: def.name, variant: def.variant,
        x: def.x, y: FLOOR_Y, z: def.z, yaw: 0,
        breite: 2 * STELE_HX, tiefe: 2 * STELE_HX, hoehe: STELE_HOEHE, oben: STELE_HOEHE,
        active: false,
        setActive: function (active) {
          mesh.setActive(active);
          eintrag.active = Boolean(active);
          return eintrag.active;
        },
        mesh: mesh,
      };
      messstelen.push(eintrag);
    }

    // =========================================================================
    // 8 · Randterrassen (2) bei (0, ∓34) und Terrassenrampen (4) bei (±15,5, ±34)
    // =========================================================================
    const terrassen = [];
    for (const def of TERRASSEN_DEFS) {
      const mesh = place(A.randterrasse, 'randterrasse', def.x, def.z, 0, { y: FLOOR_Y, variant: def.variant });
      solidBox(def.x, def.z, TERRASSE_HX, TERRASSE_HZ, TERRASSE_Y, {
        yaw: 0, randterrasse: true, terrasseId: def.id, seite: def.seite, variant: def.variant,
      });
      terrassen.push({
        id: def.id, seite: def.seite, variant: def.variant,
        x: def.x, y: FLOOR_Y, z: def.z, yaw: 0,
        breite: 2 * TERRASSE_HX, tiefe: 2 * TERRASSE_HZ, hoehe: TERRASSE_Y, oben: TERRASSE_Y,
        marken: def.seite === 'nord' ? 'dreiecke' : 'kreise',
        xMin: def.x - TERRASSE_HX, xMax: def.x + TERRASSE_HX,
        zMin: def.z - TERRASSE_HZ, zMax: def.z + TERRASSE_HZ,
        rampen: [],
        mesh: mesh,
      });
    }

    const terrassenrampen = [];
    for (const def of RAMPEN_DEFS) {
      const mesh = place(A.terrassenrampe, 'terrassenrampe', def.x, def.z, def.yaw, { y: FLOOR_Y, variant: def.variant });
      solidRamp(def.x, def.z, TERRASSE_Y / 2, def.yaw, def.slopeX, 0, RAMPE_HX, RAMPE_HZ, {
        ramp: true, terrassenrampe: true, rampeId: def.id, terrasse: def.terrasse, seite: def.seite, variant: def.variant,
      });
      terrassenrampen.push({
        id: def.id, terrasse: def.terrasse, seite: def.seite, variant: def.variant,
        x: def.x, y: FLOOR_Y, z: def.z, yaw: def.yaw,
        breite: 2 * RAMPE_HX, tiefe: 2 * RAMPE_HZ, hoehe: TERRASSE_Y,
        hx: RAMPE_HX, hz: RAMPE_HZ, y0: TERRASSE_Y / 2, slopeX: def.slopeX, slopeZ: 0,
        fussX: def.fussX, fussZ: def.z, fussY: FLOOR_Y,
        obenX: def.obenX, obenZ: def.z, obenY: TERRASSE_Y,
        mesh: mesh,
      });
      const t = terrassen[def.terrasse === 'nord' ? 0 : 1];
      if (t) t.rampen.push(def.id);
    }
    for (const t of terrassen) t.rampen.sort();

    // =========================================================================
    // 9 · Platzbelag (1) bei (0, 0), Windmauern (4), Quertritte (4)
    // =========================================================================
    const platzbelagMesh = place(A.platzbelag, 'platzbelag', 0, 0, 0, { y: FLOOR_Y, variant: 'a' });
    const platzbelag = {
      x: 0, y: FLOOR_Y, z: 0, yaw: 0, variant: 'a',
      breite: 21, tiefe: 12, hoehe: 0.08, oben: FLOOR_Y, unten: -0.08,
      meridianlinie: true, kollision: false,
      mesh: platzbelagMesh,
    };

    const windmauern = [];
    for (const def of WINDMAUER_DEFS) {
      const mesh = place(A.windmauer, 'windmauer', def.x, def.z, def.yaw, { y: FLOOR_Y, variant: def.variant });
      const col = mesh.userData && mesh.userData.collider;
      const hx = col ? col.size[0] / 2 : WINDMAUER_HX;
      const hz = col ? col.size[2] / 2 : WINDMAUER_HZ;
      const top = col ? col.center[1] + col.size[1] / 2 : WINDMAUER_TOP;
      solidBox(def.x, def.z, hx, hz, top, {
        yaw: def.yaw, wall: true, walk: false, windmauer: true, wandId: def.id, variant: def.variant,
      });
      obstacleBox(def.x, def.z, def.yaw, hx, hz, 'windmauer');
      windmauern.push({
        id: def.id, x: def.x, y: FLOOR_Y, z: def.z, yaw: def.yaw, variant: def.variant,
        breite: 2 * hx, tiefe: 2 * hz, hoehe: top, oben: top,
        mesh: mesh,
      });
    }

    const quertritte = [];
    for (const def of QUERTRITT_DEFS) {
      const mesh = place(A.quertritt, 'quertritt', def.x, def.z, def.yaw, { y: FLOOR_Y, variant: def.variant });
      quertritte.push({
        id: def.id, x: def.x, y: FLOOR_Y, z: def.z, yaw: def.yaw, variant: def.variant,
        breite: 5, tiefe: 16, hoehe: 0.08, oben: FLOOR_Y,
        begehbar: true, kollision: false,
        xMin: def.x - 2.5, xMax: def.x + 2.5,
        zMin: def.z - 8, zMax: def.z + 8,
        mesh: mesh,
      });
    }

    // =========================================================================
    // 10 · Reihenanzeiger (2) bei (∓37, 0): 0,9 × 3,2 × 0,9; frisch aus der Fabrik
    // =========================================================================
    const reihenanzeiger = [];
    for (const def of ANZEIGER_DEFS) {
      const mesh = A.reihenanzeiger(def.variant);
      mesh.position.set(def.x, FLOOR_Y, def.z);
      mesh.rotation.y = def.yaw;
      mesh.userData.collidable = true;
      root.add(mesh);
      keepGroups.push(mesh);
      solidBox(def.x, def.z, ANZEIGER_HALF, ANZEIGER_HALF, ANZEIGER_TOP, {
        yaw: def.yaw, wall: true, walk: false, reihenanzeiger: true, anzeigerId: def.id, variant: def.variant,
      });
      obstacleBox(def.x, def.z, def.yaw, ANZEIGER_HALF, ANZEIGER_HALF, 'reihenanzeiger');
      const zustand = { row: 'N', phase: 'active', remainingSeconds: 0 };
      const eintrag = {
        id: def.id, x: def.x, y: FLOOR_Y, z: def.z, yaw: def.yaw, variant: def.variant,
        breite: 2 * ANZEIGER_HALF, tiefe: 2 * ANZEIGER_HALF, hoehe: ANZEIGER_TOP, oben: ANZEIGER_TOP,
        schauseiten: ['west', 'ost'],
        setState: function (s) {
          s = s || {};
          const row = s.row === undefined ? zustand.row : s.row;
          const phase = s.phase === undefined ? 'active' : s.phase;
          const rem = phase === 'next'
            ? (s.remainingSeconds == null ? SWITCH_SECONDS : s.remainingSeconds)
            : 0;
          mesh.userData.setState({ row: row, phase: phase, remainingSeconds: rem });
          zustand.row = row;
          zustand.phase = phase;
          zustand.remainingSeconds = phase === 'next' ? Math.min(SWITCH_SECONDS, Math.max(0, rem)) : 0;
          return { row: zustand.row, phase: zustand.phase, remainingSeconds: zustand.remainingSeconds };
        },
        getState: function () {
          return { row: zustand.row, phase: zustand.phase, remainingSeconds: zustand.remainingSeconds };
        },
        mesh: mesh,
      };
      mesh.userData.setState({ row: 'N', phase: 'active' });
      reihenanzeiger.push(eintrag);
    }

    // =========================================================================
    // 11 · Deckungsblöcke (4) bei (±34, ±26): 3,2 × 1,35 × 1,7, niedrige Deckung
    // =========================================================================
    const deckungsbloecke = [];
    for (const def of DECKUNGSBLOCK_DEFS) {
      const mesh = place(A.deckungsblock, 'deckungsblock', def.x, def.z, def.yaw, { y: FLOOR_Y, variant: def.variant });
      solidBox(def.x, def.z, DECKUNG_HX, DECKUNG_HZ, DECKUNG_TOP, {
        yaw: def.yaw, deckungsblock: true, blockId: def.id, variant: def.variant, cover: true, lowCover: true,
      });
      obstacleBox(def.x, def.z, def.yaw, DECKUNG_HX, DECKUNG_HZ, 'deckungsblock');
      deckungsbloecke.push({
        id: def.id, x: def.x, y: FLOOR_Y, z: def.z, yaw: def.yaw, variant: def.variant,
        breite: 2 * DECKUNG_HX, tiefe: 2 * DECKUNG_HZ, hoehe: DECKUNG_TOP, oben: DECKUNG_TOP,
        deckung: true,
        mesh: mesh,
      });
    }

    // =========================================================================
    // 11b · Zweite Etage: Hochgerüste, Aufzüge und Leitern
    // =========================================================================
    // Zwei gespiegelte Gerüste (West a bei x = −42, Ost b bei x = +42, z = −36).
    // Statische Gerüst-Meshes werden gebacken; Leiter- und Aufzugsgruppen bleiben
    // live (keepGroups → noBake), damit die Leiter die Kletterdaten trägt und
    // der Aufzug im update sichtbar mitfährt.
    const hochgerueste = [];
    const aufzuege = [];
    const leitern = [];

    for (const def of HOCHGERUEST_DEFS) {
      const gid = def.id;
      const towerMesh = place(A.hochgeruest, 'hochgeruest', def.x, def.z, def.yaw, { y: FLOOR_Y, variant: def.variant });

      // --- Deck 16 × 10, top 12 (begehbar), bottom 11,65 (darunter frei) ----
      const deckSolid = solidBox(def.x, def.z, DECK_HX, DECK_HZ, DECK_TOP, {
        yaw: 0, bottom: DECK_UNTEN, hochgeruest: true, deck: true, etage: true, geruestId: gid, variant: def.variant,
      });

      // --- Stützen (8): 0,45 × 0,45, volle Höhe bis zum Deck ---------------
      const stuetzen = [];
      for (const [lx, lz] of STUETZEN_LOKAL) {
        const wx = def.x + def.mx * lx, wz = def.z + lz;
        solidBox(wx, wz, STUETZE_HALB, STUETZE_HALB, DECK_TOP, {
          yaw: 0, wall: true, walk: false, hochgeruest: true, stuetze: true, geruestId: gid,
        });
        stuetzen.push({ x: wx, y: FLOOR_Y, z: wz, hx: STUETZE_HALB, hz: STUETZE_HALB, top: DECK_TOP });
      }

      // --- Geländer (1,1 m über Deck, bottom 12 → darunter frei) ------------
      const gelaender = [];
      const railOpts = {
        yaw: 0, wall: true, walk: false, bottom: DECK_TOP, hochgeruest: true, gelaender: true, geruestId: gid,
      };
      const railZ = DECK_HZ - 0.05;   // 4,95 (Modell)
      const railX = DECK_HX - 0.05;   // 7,95
      // localX/localZ sind bereits lokale Koordinaten der jeweiligen Variante
      // (suedGelaenderSegmente(def.mx) spiegelt die Lücken schon).
      function addGelaenderSolid(name, localX, localZ, hx, hz) {
        solidBox(def.x + localX, def.z + localZ, hx, hz, GELAENDER_TOP, railOpts);
        gelaender.push({ name: name, x: def.x + localX, z: def.z + localZ, hx: hx, hz: hz, top: GELAENDER_TOP });
      }
      addGelaenderSolid('nord', 0, -railZ, DECK_HX, GELAENDER_HALB);
      addGelaenderSolid('west', -railX, 0, GELAENDER_HALB, DECK_HZ);
      addGelaenderSolid('ost', railX, 0, GELAENDER_HALB, DECK_HZ);
      const segs = suedGelaenderSegmente(def.mx);
      for (let i = 0; i < segs.length; i++) {
        addGelaenderSolid('sued-' + (i + 1), (segs[i][0] + segs[i][1]) / 2, railZ, (segs[i][1] - segs[i][0]) / 2, GELAENDER_HALB);
      }

      // --- Aufzugsschacht-Führungen (2 Schienen, lokal x = ±1,34) -----------
      for (const s of [-1, 1]) {
        solidBox(def.x + s * SCHACHT_SCHIENE_X, def.z + SCHACHT_LZ, SCHACHT_SCHIENE_HALB, SCHACHT_HZ, 13.2, {
          yaw: 0, wall: true, walk: false, hochgeruest: true, schacht: true, geruestId: gid,
        });
      }

      // --- Leiter (live, noBake): Kletterdaten für game.js ladders -----------
      // Gruppenursprung = Leiterachse (Weltposition Gerüstmitte + mx · 4,6, z = Gerüstmitte).
      // game.js tryStartClimb prüft die Zone relativ zum Gruppenursprung
      // (|localX| ≤ zoneX, localZ in [zoneZMin, zoneZMax]) – deshalb liegt die
      // Leiter selbst bei localX = 0 und die Zone mittig um die Leiterachse.
      const leiterMesh = A.leiter(def.variant);
      leiterMesh.position.set(def.x + def.mx * LEITER_LX, FLOOR_Y, def.z);
      leiterMesh.rotation.y = 0;
      leiterMesh.userData.collidable = false;
      root.add(leiterMesh);
      keepGroups.push(leiterMesh);
      const ladderEntry = {
        group: leiterMesh, kind: 'meridian-hochgeruest', id: 'leiter-' + gid, geruestId: gid, variant: def.variant,
        localX: 0, localZ: LEITER_LZ,
        deckLocalX: 0, deckLocalZ: LEITER_DECK_LZ,
        deckTop: DECK_TOP, deckTopY: leiterMesh.position.y + DECK_TOP,
        zoneX: LEITER_ZONE_X, zoneZMin: LEITER_ZONE_ZMIN, zoneZMax: LEITER_ZONE_ZMAX,
      };
      ladders.push(ladderEntry);
      leitern.push(ladderEntry);

      // --- Aufzug (live, noBake): fährt automatisch zwischen Boden und Deck --
      const liftX = def.x;
      const liftZ = def.z + SCHACHT_LZ;
      const liftMesh = A.aufzug(def.variant);
      liftMesh.position.set(liftX, AUFZUG_RUHE, liftZ);
      liftMesh.rotation.y = 0;
      liftMesh.userData.collidable = false;
      root.add(liftMesh);
      keepGroups.push(liftMesh);

      const solidBoden = solidBox(liftX, liftZ, SCHACHT_HX, SCHACHT_HZ, AUFZUG_RUHE, {
        yaw: 0, bottom: AUFZUG_RUHE - AUFZUG_BODEN,
        aufzug: true, aufzugId: gid, aufzugBoden: true, geruestId: gid,
      });
      const solidGelaender = [];
      for (const s of [-1, 1]) {
        solidGelaender.push(solidBox(liftX + s * AUFZUG_GELAENDER_X, liftZ, AUFZUG_GELAENDER_HALB, SCHACHT_HZ, AUFZUG_RUHE + 1.0, {
          yaw: 0, bottom: AUFZUG_RUHE, wall: true, walk: false,
          aufzug: true, aufzugId: gid, aufzugGelaender: true, geruestId: gid,
        }));
      }
      const liftEntry = {
        id: gid, geruestId: gid, variant: def.variant,
        x: liftX, y: AUFZUG_RUHE, z: liftZ, yaw: 0,
        breite: 2 * SCHACHT_HX, tiefe: 2 * SCHACHT_HZ, hx: SCHACHT_HX, hz: SCHACHT_HZ,
        bodenDicke: AUFZUG_BODEN, gelaenderHoehe: 1.0,
        unten: AUFZUG_RUHE, oben: DECK_TOP, geschwindigkeit: AUFZUG_SPEED,
        warteUnten: AUFZUG_WARTEN_UNTEN, warteOben: AUFZUG_WARTEN_OBEN,
        phase: 'unten', timer: AUFZUG_WARTEN_UNTEN,
        solidBoden: solidBoden, solidGelaender: solidGelaender, solids: [solidBoden].concat(solidGelaender),
        mesh: liftMesh,
        getState: function () {
          return {
            id: gid, phase: liftEntry.phase, y: liftEntry.y, top: liftEntry.y, timer: liftEntry.timer,
            unten: AUFZUG_RUHE, oben: DECK_TOP,
          };
        },
        getY: function () { return liftEntry.y; },
        isAtTop: function () { return liftEntry.phase === 'oben' && liftEntry.y >= DECK_TOP; },
        isAtBottom: function () { return liftEntry.phase === 'unten' && liftEntry.y <= AUFZUG_RUHE; },
      };
      aufzuege.push(liftEntry);

      hochgerueste.push({
        id: gid, variant: def.variant, mx: def.mx,
        x: def.x, y: FLOOR_Y, z: def.z, yaw: def.yaw,
        breite: 2 * DECK_HX, tiefe: 2 * DECK_HZ, hoehe: DECK_TOP, oben: DECK_TOP,
        deckDicke: DECK_DICKE, deckUnten: DECK_UNTEN,
        xMin: def.x - DECK_HX, xMax: def.x + DECK_HX,
        zMin: def.z - DECK_HZ, zMax: def.z + DECK_HZ,
        gelaenderHoehe: GELAENDER_HOEHE, gelaenderTop: GELAENDER_TOP,
        hoeheGesamt: GERUEST_HOEHE,
        stuetzen: stuetzen,
        gelaender: gelaender,
        deckSolid: deckSolid,
        leiter: ladderEntry,
        aufzug: liftEntry,
        mesh: towerMesh,
      });
    }

    // =========================================================================
    // 11c · Dressing-Erweiterung (Dezember 2026): Armillarsphäre (Hero),
    //       Theodoliten, Vermessungsstangen, Windfahnen, Kompassrosen,
    //       Fahnenmasten, Steincairns, Marksteine.
    // =========================================================================
    function addArmilla(x, z, variant) {
      place(A.armillarsphaere, 'armillarsphaere', x, z, 0, { variant: variant || 'a' });
      solidBox(x, z, 0.8, 0.8, 2.5, { wall: true, walk: false, armillarsphaere: true });
      obstacleBox(x, z, 0, 0.8, 0.8, 'armillarsphaere');
    }
    function addTheodolit(x, z, variant) {
      place(A.theodolit, 'theodolit', x, z, 0, { variant: variant || 'a' });
      solidBox(x, z, 0.5, 0.5, 1.5, { wall: true, walk: false, theodolit: true });
      obstacleBox(x, z, 0, 0.5, 0.5, 'theodolit');
    }
    function addStange(x, z, variant) {
      place(A.vermessungsstange, 'vermessungsstange', x, z, 0, { variant: variant || 'a' });
      solidBox(x, z, 0.15, 0.15, 2.4, { wall: true, walk: false, stange: true });
      obstacleBox(x, z, 0, 0.15, 0.15, 'vermessungsstange');
    }
    function addWindfahne(x, z, variant) {
      place(A.windfahne, 'windfahne', x, z, 0, { variant: variant || 'a' });
      solidBox(x, z, 0.3, 0.3, 8.0, { wall: true, walk: false, windfahne: true });
      obstacleBox(x, z, 0, 0.3, 0.3, 'windfahne');
    }
    function addKompass(x, z, variant) {
      // Flache Rosette (Platte 0,6 hoch): begehbar, ohne Solid.
      place(A.kompassrose, 'kompassrose', x, z, 0, { variant: variant || 'a' });
    }
    function addFahne(x, z, variant) {
      place(A.fahnenmast, 'fahnenmast', x, z, 0, { variant: variant || 'a' });
      solidBox(x, z, 0.25, 0.25, 6.0, { wall: true, walk: false, fahnenmast: true });
      obstacleBox(x, z, 0, 0.25, 0.25, 'fahnenmast');
    }
    function addCairn(x, z, variant) {
      place(A.steincairn, 'steincairn', x, z, 0, { variant: variant || 'a' });
      solidBox(x, z, 0.4, 0.4, 0.9, { walk: true, cover: true, cairn: true });
      obstacleBox(x, z, 0, 0.4, 0.4, 'steincairn');
    }
    function addMarker(x, z, variant) {
      place(A.markenstein, 'markenstein', x, z, 0, { variant: variant || 'a' });
      const top = variant === 'c' ? 0.55 : (variant === 'b' ? 1.0 : 1.1);
      solidBox(x, z, 0.4, 0.4, top, { walk: variant === 'c', marker: true });
      obstacleBox(x, z, 0, 0.4, 0.4, 'markenstein');
    }

    // Armillarsphäre als Hero-Landmarke östlich der Mittelachse (Sichtachse
    // vom West-Spawn über die Mitte).
    addArmilla(8, 5, 'a');

    // Theodoliten an den äußeren Reihen als Peil-Akkente.
    addTheodolit(3.5, REIHEN_Z.N, 'a');
    addTheodolit(-3.5, REIHEN_Z.S, 'b');

    // Vermessungsstangen gestaffelt an den drei Reihen.
    addStange(-12, REIHEN_Z.N, 'a');
    addStange(12, REIHEN_Z.M, 'b');
    addStange(-12, REIHEN_Z.S, 'c');

    // Windfahnen außerhalb der Startlauben (Nordwest / Südost, rotierend).
    addWindfahne(-56, 24, 'a');
    addWindfahne(56, -24, 'b');

    // Kompassrosen flankieren die Mitte auf den Hauptachsen.
    addKompass(-31, 0, 'a');
    addKompass(31, 0, 'b');

    // Fahnenmasten an den Feldrändern (Teamfarben gemischt).
    addFahne(-46, 22, 'a');
    addFahne(46, -22, 'b');
    addFahne(-24, -38, 'c');
    addFahne(24, 38, 'a');

    // Steincairns als Wegmarken in den Ecken und an den Terrassen.
    addCairn(-40, -16, 'a');
    addCairn(40, 16, 'b');
    addCairn(-8, 40, 'c');
    addCairn(8, -40, 'a');

    // Marksteine an den Quertritten.
    addMarker(-28, -12, 'a');
    addMarker(28, 12, 'b');
    addMarker(-28, 12, 'c');
    addMarker(28, -12, 'a');

    // =========================================================================
    // 12 · Anzeige-Helfer (Stelen, Reihenanzeiger, Pulte gemeinsam stellen)
    // =========================================================================
    let anzeigeStand = { row: 'N', phase: 'active', remainingSeconds: 0 };

    function setAnzeige(opts) {
      if (!opts || REIHEN.indexOf(opts.row) < 0) {
        throw new RangeError('Meridian.setAnzeige: row muss N, M oder S sein.');
      }
      const phase = opts.phase == null ? 'active' : opts.phase;
      if (phase !== 'active' && phase !== 'next') {
        throw new RangeError('Meridian.setAnzeige: phase muss active oder next sein.');
      }
      let remaining = 0;
      if (phase === 'next') {
        remaining = opts.remainingSeconds == null ? SWITCH_SECONDS : opts.remainingSeconds;
        if (!Number.isFinite(remaining)) {
          throw new TypeError('Meridian.setAnzeige: remainingSeconds muss eine endliche Zahl sein.');
        }
        remaining = Math.min(SWITCH_SECONDS, Math.max(0, remaining));
      }
      for (let i = 0; i < reihenanzeiger.length; i++) {
        reihenanzeiger[i].setState({ row: opts.row, phase: phase, remainingSeconds: remaining });
      }
      for (let i = 0; i < messstelen.length; i++) {
        messstelen[i].setActive(messstelen[i].row === opts.row);
      }
      for (let i = 0; i < peilpulte.length; i++) {
        peilpulte[i].setState({ row: opts.row, active: phase === 'active', holdSeconds: 0, confirmed: false });
      }
      anzeigeStand = { row: opts.row, phase: phase, remainingSeconds: remaining };
      return { row: anzeigeStand.row, phase: anzeigeStand.phase, remainingSeconds: anzeigeStand.remainingSeconds };
    }
    function getAnzeige() {
      return { row: anzeigeStand.row, phase: anzeigeStand.phase, remainingSeconds: anzeigeStand.remainingSeconds };
    }

    // =========================================================================
    // 13 · Doppelpeilung-Controller (Regeln + Anzeige, ohne Schaden/Respawn)
    // =========================================================================
    // step(dt, players): players = [{ id, team: 'west'|'ost', feet: {x,y,z},
    // interacting, alive }]. Liefert { state, events }. Die Teams heißen im
    // Regelwerk west (Azimut) und ost (Zenit).
    function erstelleDoppelpeilungController() {
      const TEAMS = ['west', 'ost'];
      const pultByKey = new Map();
      for (let i = 0; i < peilpulte.length; i++) {
        pultByKey.set(peilpulte[i].id, peilpulte[i]);   // ids wie 'N-west', 'N-ost', …
      }

      function neuesTeam() {
        return { score: 0, window: null, attempts: {}, confirmed: {} };
      }
      const teams = { west: neuesTeam(), ost: neuesTeam() };

      let rowIndex = 0;                                   // Index in REIHEN_FOLGE
      let phase = 'active';                               // 'active' | 'switch'
      let activeRow = REIHEN_FOLGE[0];                    // 'N'
      let announcedRow = activeRow;
      let switchRemaining = 0;
      let timeRemaining = MATCH_SECONDS;
      let overtime = false;
      let overtimeRemaining = 0;
      let winner = null;
      let draw = false;
      let ended = false;

      function teamState(team) {
        const tm = teams[team];
        let attempt = null;
        if (phase === 'active') {
          for (const pid in tm.attempts) {
            const a = tm.attempts[pid];
            if (!attempt || a.elapsed > attempt.elapsed) {
              attempt = {
                playerId: a.playerId, pultId: pid, elapsed: a.elapsed,
                progress: Math.min(1, a.elapsed / CONFIRM_SECONDS),
              };
            }
          }
        }
        return {
          score: tm.score,
          confirmedPults: Object.keys(tm.confirmed),
          window: tm.window ? {
            firstPultId: tm.window.firstPultId,
            firstSide: tm.window.firstSide,
            firstPlayerId: tm.window.firstPlayerId,
            remaining: Math.max(0, tm.window.remaining),
            progress: Math.max(0, Math.min(1, tm.window.remaining / WINDOW_SECONDS)),
          } : null,
          attempt: attempt,
        };
      }

      function getState() {
        return {
          modus: 'doppelpeilung',
          row: announcedRow,
          activeRow: activeRow,
          announcedRow: announcedRow,
          phase: phase,
          rowIndex: rowIndex,
          order: REIHEN_FOLGE.slice(),
          switchRemaining: Math.max(0, switchRemaining),
          timeRemaining: timeRemaining,
          overtime: overtime,
          overtimeRemaining: Math.max(0, overtimeRemaining),
          winner: winner,
          draw: draw,
          ended: ended,
          teams: { west: teamState('west'), ost: teamState('ost') },
        };
      }

      // Szene (Stelen, Anzeiger, Pulte) auf den aktuellen Stand stellen.
      function syncVisuals() {
        const anzeigePhase = phase === 'active' ? 'active' : 'next';
        const anzeigeRest = phase === 'switch' ? Math.max(0, switchRemaining) : 0;
        for (let i = 0; i < reihenanzeiger.length; i++) {
          reihenanzeiger[i].setState({ row: announcedRow, phase: anzeigePhase, remainingSeconds: anzeigeRest });
        }
        for (let i = 0; i < messstelen.length; i++) {
          messstelen[i].setActive(messstelen[i].row === announcedRow);
        }
        for (let i = 0; i < peilpulte.length; i++) {
          const p = peilpulte[i];
          const active = phase === 'active' && !ended && p.row === activeRow;
          let hold = 0;
          let confirmed = false;
          if (active) {
            for (let t = 0; t < TEAMS.length; t++) {
              const tm = teams[TEAMS[t]];
              if (tm.confirmed[p.id]) confirmed = true;
              const a = tm.attempts[p.id];
              if (a && a.elapsed > hold) hold = a.elapsed;
            }
          }
          p.setState({ row: announcedRow, active: active, holdSeconds: hold, confirmed: confirmed });
        }
        anzeigeStand = { row: announcedRow, phase: anzeigePhase, remainingSeconds: anzeigeRest };
      }

      function step(dt, players) {
        if (!Number.isFinite(dt) || dt < 0) {
          throw new RangeError('Meridian.step: dt muss eine endliche, nichtnegative Sekundenangabe sein.');
        }
        const events = [];
        if (ended || dt === 0) {
          syncVisuals();
          return { state: getState(), events: events };
        }
        const list = Array.isArray(players) ? players : [];

        // 1) Umschaltpause: währenddessen sind die Pulte nicht nutzbar.
        if (phase === 'switch') {
          switchRemaining -= dt;
          if (switchRemaining <= EPS) {
            switchRemaining = 0;
            phase = 'active';
            activeRow = announcedRow;
            events.push({ type: 'rowActive', row: activeRow });
          }
        }

        // 2) Bestätigungen nur bei aktiver Reihe.
        const finishers = [];
        if (phase === 'active') {
          for (let t = 0; t < TEAMS.length; t++) {
            const tm = teams[TEAMS[t]];
            if (tm.window) tm.window.remaining -= dt;
          }
          for (let s = 0; s < 2; s++) {
            const side = s === 0 ? 'west' : 'ost';
            const pid = activeRow + '-' + side;
            const pult = pultByKey.get(pid);
            if (!pult) continue;
            for (let ti = 0; ti < TEAMS.length; ti++) {
              const team = TEAMS[ti];
              const tm = teams[team];
              const prev = tm.attempts[pid];
              let candidate = null;
              for (let pi = 0; pi < list.length; pi++) {
                const pl = list[pi];
                if (!pl || pl.team !== team || typeof pl.id !== 'string') continue;
                if (pl.alive === false || !pl.interacting || !pl.feet) continue;
                if (pult.getPult(pl.feet) !== pid) continue;
                // Laufende Bestätigung hat Vorrang, sonst entscheidet die stabile ID.
                if (prev && prev.playerId === pl.id) {
                  candidate = { playerId: pl.id, elapsed: prev.elapsed };
                  break;
                }
                if (!candidate || pl.id < candidate.playerId) {
                  candidate = { playerId: pl.id, elapsed: 0 };
                }
              }
              if (!candidate) {
                delete tm.attempts[pid];
                continue;
              }
              candidate.elapsed += dt;
              tm.attempts[pid] = candidate;
              if (candidate.elapsed + EPS < CONFIRM_SECONDS) continue;

              // Bestätigung abgeschlossen (0,6 s ununterbrochen).
              delete tm.attempts[pid];
              events.push({
                type: 'confirmed', team: team, row: activeRow, pultId: pid, side: side,
                playerId: candidate.playerId,
              });
              if (tm.confirmed[pid]) {
                // Dasselbe Pult erneut: verlängert das Fenster nicht.
                events.push({ type: 'reconfirmed', team: team, row: activeRow, pultId: pid, playerId: candidate.playerId });
                continue;
              }
              tm.confirmed[pid] = true;
              if (!tm.window) {
                tm.window = {
                  firstPultId: pid, firstSide: side, firstPlayerId: candidate.playerId,
                  remaining: WINDOW_SECONDS,
                };
                events.push({
                  type: 'windowOpened', team: team, row: activeRow, pultId: pid,
                  playerId: candidate.playerId, seconds: WINDOW_SECONDS,
                });
              } else if (tm.window.firstSide !== side && candidate.playerId !== tm.window.firstPlayerId) {
                // Zweites Pult + anderes Teammitglied innerhalb des Fensters → Punkt.
                finishers.push({ team: team, pultId: pid, playerId: candidate.playerId });
              } else {
                events.push({
                  type: 'notCounted', team: team, row: activeRow, pultId: pid, playerId: candidate.playerId,
                  reason: tm.window.firstSide === side ? 'gleichesPult' : 'gleicherSpieler',
                });
              }
            }
          }
        }

        // 3) Abschlüsse des Ticks auflösen.
        if (finishers.length > 0) {
          const scoring = finishers.length === 1 ? finishers[0].team : null;
          for (let t = 0; t < TEAMS.length; t++) {
            const tm = teams[TEAMS[t]];
            tm.window = null;
            tm.attempts = {};
            tm.confirmed = {};
          }
          if (scoring) {
            teams[scoring].score += 1;
            events.push({ type: 'point', team: scoring, row: activeRow, score: teams[scoring].score });
          } else {
            events.push({ type: 'simultaneousFinish', row: activeRow });
          }
          if (scoring && (overtime || teams[scoring].score >= WIN_SCORE)) {
            winner = scoring;
            ended = true;
            events.push({ type: 'win', team: scoring, reason: overtime ? 'verlaengerung' : 'punkte' });
          } else {
            // Nach einem Punkt die nächste Reihe, nach Gleichzeitigkeit dieselbe Reihe.
            if (scoring) rowIndex = (rowIndex + 1) % REIHEN_FOLGE.length;
            announcedRow = REIHEN_FOLGE[rowIndex];
            phase = 'switch';
            switchRemaining = SWITCH_SECONDS;
            events.push({ type: 'switchStarted', row: announcedRow, sameRow: !scoring, seconds: SWITCH_SECONDS });
            events.push({ type: 'rowAnnounced', row: announcedRow, phase: 'next' });
          }
        } else if (phase === 'active') {
          for (let t = 0; t < TEAMS.length; t++) {
            const team = TEAMS[t];
            const tm = teams[team];
            if (tm.window && tm.window.remaining <= EPS) {
              events.push({ type: 'windowExpired', team: team, row: activeRow });
              tm.window = null;
              tm.confirmed = {};
            }
          }
        }

        // 4) Spielzeit, Zeitablauf, Verlängerung.
        if (!ended) {
          timeRemaining = Math.max(0, timeRemaining - dt);
          if (timeRemaining <= EPS) timeRemaining = 0;
          if (overtime) {
            overtimeRemaining = Math.max(0, overtimeRemaining - dt);
            if (overtimeRemaining <= EPS && !winner) {
              overtimeRemaining = 0;
              ended = true;
              draw = true;
              events.push({ type: 'draw' });
            }
          } else if (timeRemaining === 0) {
            const diff = teams.west.score - teams.ost.score;
            if (diff === 0) {
              overtime = true;
              overtimeRemaining = OVERTIME_SECONDS;
              events.push({ type: 'overtime', seconds: OVERTIME_SECONDS });
            } else {
              winner = diff > 0 ? 'west' : 'ost';
              ended = true;
              events.push({ type: 'win', team: winner, reason: 'zeit' });
            }
          }
        }
        if (ended) {
          for (let t = 0; t < TEAMS.length; t++) {
            const tm = teams[TEAMS[t]];
            tm.window = null;
            tm.attempts = {};
          }
        }
        syncVisuals();
        return { state: getState(), events: events };
      }

      syncVisuals();
      return { getState: getState, step: step };
    }

    const doppelpeilungController = erstelleDoppelpeilungController();
    // Anfangszustand: Reihe Nord aktiv, Nord-Stele leuchtet, Nord-Pulte bereit.
    anzeigeStand = { row: 'N', phase: 'active', remainingSeconds: 0 };

    // =========================================================================
    // 14 · Licht, Sockel, Backen, Himmel/Dunst, Rim
    // =========================================================================
    const lightHolder = new T.Group();
    lightHolder.name = 'Meridian15_Lichter';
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

    // Kühler Steinboden-Sockel unter dem Feldboden (Kulisse, ohne Kollision).
    const baseMat = new T.MeshStandardMaterial({ color: 0x7d7f7a, roughness: 1.0, metalness: 0.0 });
    baseMat.name = 'Meridian_Sockel';
    const base = new T.Mesh(new T.PlaneGeometry(320, 320), baseMat);
    base.name = 'Meridian15_Sockel';
    base.rotation.x = -Math.PI / 2;
    base.position.y = -0.82;
    base.receiveShadow = true;
    base.userData.noBake = true;
    root.add(base);

    scene.add(root);
    root.updateMatrixWorld(true);

    // Draw-Calls senken: statische Teile der Frisch-Module verschmelzen
    // (Dez 2026), bevor sie als Keep-Groups aus dem Backen ausgenommen werden.
    for (const p of peilpulte) mergeStaticModule(T, p.mesh, p.variant);
    for (const s of messstelen) mergeStaticModule(T, s.mesh, s.variant);
    for (const a of reihenanzeiger) mergeStaticModule(T, a.mesh, a.variant);

    // Animierte / umschaltbare Gruppen vor dem Backen ausnehmen.
    for (let i = 0; i < keepGroups.length; i++) markNoBake(keepGroups[i]);

    let baked = null;
    try {
      root.updateMatrixWorld(true);
      baked = bakeWorld(T, root);
    } catch (err) {
      baked = null;
      if (window.console) console.warn('[Meridian] Statisches Backen übersprungen:', err);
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

    // Helle, leicht dunstige Hochebenenluft.
    try {
      scene.background = new T.Color(SKY_COLOR);
      scene.fog = new T.FogExp2(SKY_COLOR, FOG_DENSITY);
    } catch (_) { /* Hintergrund ist optional */ }

    // Kühler Weiß-Rim für alle Standard-Materialien der Szene.
    if (window.GCAtmos) {
      try {
        window.GCAtmos.setRimColor(RIM.color, RIM.intensity, RIM.power, T);
        window.GCAtmos.applyRimToScene(scene);
        window.GCAtmos.autoAttach(scene, 2500);
      } catch (e) { console.warn('[Meridian] Rim fehlgeschlagen:', e); }
    }

    // --- Dressing-Atmosphäre (nach dem Backen, damit sie im Root bleibt) ---
    // Flacher Bodennebel in kühlem Hellblau über dem Feld.
    let fogCtl = null;
    if (window.GCAtmos && window.GCAtmos.makeGroundFog) {
      try {
        fogCtl = window.GCAtmos.makeGroundFog(T, {
          size: 130, color: 0xcfe0ea, density: 0.4, layers: 3, yBase: 0.2, heightSpread: 0.7,
        });
        root.add(fogCtl.group);
      } catch (e) { if (window.console) console.warn('[Meridian] Bodennebel fehlgeschlagen:', e); }
    }

    // Lichtstaub: 350 Points, treiben langsam über dem Feld (Wrap an den Rändern).
    const DUST_N = 350;
    const dustPos = new Float32Array(DUST_N * 3);
    for (let i = 0; i < DUST_N; i++) {
      dustPos[i * 3] = -60 + Math.random() * 120;
      dustPos[i * 3 + 1] = 0.3 + Math.random() * 5.2;
      dustPos[i * 3 + 2] = -44 + Math.random() * 88;
    }
    const dustGeo = new T.BufferGeometry();
    dustGeo.setAttribute('position', new T.BufferAttribute(dustPos, 3));
    const dustMat = new T.PointsMaterial({
      color: 0xeaf2ff, size: 0.08, transparent: true, opacity: 0.45,
      depthWrite: false, sizeAttenuation: true,
    });
    const dust = new T.Points(dustGeo, dustMat);
    dust.name = 'Meridian_Lichtstaub';
    dust.frustumCulled = false;
    root.add(dust);

    // Ambient-Sound-Timer (dezente Einmal-Klänge über GC.Sound, wenn vorhanden).
    let sndBell = 15 + Math.random() * 20;
    let sndArc = 40 + Math.random() * 30;

    // Feldboden durchgehend y = 0. Randterrassen (y = 2,4), Rampen und
    // Peilsockel (y = 0,35) liegen als begehbare Solids darüber (supportAt in
    // game.js); heightAt bleibt eben.
    function heightAt(x, z) { return FLOOR_Y; }

    function update(dt, elapsed) {
      const t = elapsed || 0;
      for (let i = 0; i < lichter.length; i++) {
        const L = lichter[i];
        L.light.intensity = L.base + L.amp * Math.sin(t * L.speed + L.phase);
      }
      // Aufzüge (zweite Etage): automatische Fahrt unten → oben → unten.
      // Die Solids (Boden + Seitengeländer) wandern mit; game.js liest top/bottom
      // live in supportAt/hitSolid/segmentHitsWorld und trägt den Spieler auf der
      // Plattform mit (supportAt liefert den neuen top, pos.y folgt).
      const step = (Number.isFinite(dt) && dt > 0) ? dt : 0;
      for (let i = 0; i < aufzuege.length; i++) {
        const a = aufzuege[i];
        if (step > 0) {
          if (a.phase === 'unten') {
            a.timer -= step;
            if (a.timer <= 0) { a.timer = 0; a.phase = 'steigt'; }
          } else if (a.phase === 'steigt') {
            a.y = Math.min(a.oben, a.y + a.geschwindigkeit * step);
            if (a.y >= a.oben - 1e-9) { a.y = a.oben; a.phase = 'oben'; a.timer = a.warteOben; }
          } else if (a.phase === 'oben') {
            a.timer -= step;
            if (a.timer <= 0) { a.timer = 0; a.phase = 'sinkt'; }
          } else if (a.phase === 'sinkt') {
            a.y = Math.max(a.unten, a.y - a.geschwindigkeit * step);
            if (a.y <= a.unten + 1e-9) { a.y = a.unten; a.phase = 'unten'; a.timer = a.warteUnten; }
          }
        }
        if (a.timer < 0) a.timer = 0;
        a.mesh.position.y = a.y;
        a.solidBoden.top = a.y;
        a.solidBoden.bottom = a.y - AUFZUG_BODEN;
        for (let k = 0; k < a.solidGelaender.length; k++) {
          a.solidGelaender[k].top = a.y + 1.0;
          a.solidGelaender[k].bottom = a.y;
        }
      }
      // Dressing-Atmosphäre: Nebel, Lichtstaub, Ambient-Sound.
      if (fogCtl) fogCtl.update(step, t);
      const dp = dustGeo.attributes.position;
      const arr = dp.array;
      for (let i = 0; i < DUST_N; i++) {
        let x = arr[i * 3] + (0.1 + (i % 5) * 0.03) * step;
        if (x > 60) x -= 120;
        arr[i * 3] = x;
        arr[i * 3 + 1] += Math.sin(t * 0.5 + i) * 0.0012;
      }
      dp.needsUpdate = true;
      if (window.GC && window.GC.Sound) {
        sndBell -= step;
        if (sndBell <= 0) {
          window.GC.Sound.play('bell', 0.06);
          sndBell = 25 + Math.random() * 25;
        }
        sndArc -= step;
        if (sndArc <= 0) {
          window.GC.Sound.play('arc', 0.04);
          sndArc = 60 + Math.random() * 40;
        }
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
      // Modus Doppelpeilung: Pulte, Sockel, Stelen, Anzeiger, Controller, Regeln.
      peilpulte: peilpulte,
      peilsockel: peilsockel,
      messstelen: messstelen,
      reihenanzeiger: reihenanzeiger,
      doppelpeilungController: doppelpeilungController,
      peilController: doppelpeilungController,
      doppelpeilung: doppelpeilungController,
      erstelleDoppelpeilungController: erstelleDoppelpeilungController,
      setAnzeige: setAnzeige,
      getAnzeige: getAnzeige,
      meridianRegeln: MERIDIAN_REGELN,
      doppelpeilungRegeln: MERIDIAN_REGELN,
      fernmassRegeln: MERIDIAN_REGELN,
      // Baustein-Daten für Tests und Übersicht.
      feldboden: feldboden,
      randzaeune: randzaeune,
      startlauben: startlauben,
      spawnblenden: spawnblenden,
      terrassen: terrassen,
      terrassenrampen: terrassenrampen,
      platzbelag: platzbelag,
      windmauern: windmauern,
      quertritte: quertritte,
      deckungsbloecke: deckungsbloecke,
      spawnpunkte: spawnpunkte,
      // Zweite Etage: Hochgerüste, Aufzüge, Leitern (Etage bei y = 12 m).
      hochgerueste: hochgerueste,
      aufzuege: aufzuege,
      leitern: leitern,
      etage: {
        hoehe: DECK_TOP, deckBreite: 2 * DECK_HX, deckTiefe: 2 * DECK_HZ,
        deckDicke: DECK_DICKE, gelaenderHoehe: GELAENDER_HOEHE, hoeheGesamt: GERUEST_HOEHE,
        aufzuege: aufzuege.length, leitern: leitern.length,
      },
      // Karten-Kennung für Menü/Lobby (Level 15).
      id: MAP_ID,
      mapId: MAP_ID,
      name: LOBBY_ENTRY.subtitle,
      title: LOBBY_ENTRY.title,
      level: LEVEL,
      lobbyEntry: LOBBY_ENTRY,
    };
  }

  window.Meridian = {
    build: build,
    BOUNDS: BOUNDS,
    id: MAP_ID,
    MAP_ID: MAP_ID,
    LEVEL: LEVEL,
    title: LOBBY_ENTRY.title,
    name: LOBBY_ENTRY.subtitle,
    lobbyEntry: LOBBY_ENTRY,
    LOBBY_ENTRY: LOBBY_ENTRY,
    SPAWN_DEFS: SPAWN_DEFS,
    TEAM_DEFS: TEAM_DEFS,
    REIHEN: REIHEN,
    REIHEN_FOLGE: REIHEN_FOLGE,
    REIHEN_Z: REIHEN_Z,
    PULT_X: PULT_X,
    SOCKEL_DEFS: SOCKEL_DEFS,
    PULT_DEFS: PULT_DEFS,
    STELEN_DEFS: STELEN_DEFS,
    TERRASSEN_DEFS: TERRASSEN_DEFS,
    RAMPEN_DEFS: RAMPEN_DEFS,
    WINDMAUER_DEFS: WINDMAUER_DEFS,
    QUERTRITT_DEFS: QUERTRITT_DEFS,
    ANZEIGER_DEFS: ANZEIGER_DEFS,
    DECKUNGSBLOCK_DEFS: DECKUNGSBLOCK_DEFS,
    BLENDE_DEFS: BLENDE_DEFS,
    LAUBE_DEFS: LAUBE_DEFS,
    MERIDIAN_REGELN: MERIDIAN_REGELN,
    DOPPELPEILUNG_REGELN: MERIDIAN_REGELN,
    CONFIRM_SECONDS: CONFIRM_SECONDS,
    WINDOW_SECONDS: WINDOW_SECONDS,
    SWITCH_SECONDS: SWITCH_SECONDS,
    MATCH_SECONDS: MATCH_SECONDS,
    WIN_SCORE: WIN_SCORE,
    OVERTIME_SECONDS: OVERTIME_SECONDS,
    RESPAWN_SECONDS: RESPAWN_SECONDS,
    SOCKEL_Y: SOCKEL_Y,
    TERRASSE_Y: TERRASSE_Y,
    HOCHGERUEST_DEFS: HOCHGERUEST_DEFS,
    DECK_TOP: DECK_TOP,
    DECK_UNTEN: DECK_UNTEN,
    GELAENDER_HOEHE: GELAENDER_HOEHE,
    GERUEST_HOEHE: GERUEST_HOEHE,
    AUFZUG: {
      boden: AUFZUG_BODEN, ruhe: AUFZUG_RUHE, speed: AUFZUG_SPEED,
      warteUnten: AUFZUG_WARTEN_UNTEN, warteOben: AUFZUG_WARTEN_OBEN,
      schachtHx: SCHACHT_HX, schachtHz: SCHACHT_HZ, schachtLz: SCHACHT_LZ,
    },
    LEITER: {
      lx: LEITER_LX, lz: LEITER_LZ, deckLz: LEITER_DECK_LZ,
      zoneX: LEITER_ZONE_X, zoneZMin: LEITER_ZONE_ZMIN, zoneZMax: LEITER_ZONE_ZMAX,
    },
    LICHT_DEFS: LICHT_DEFS,
    RIM: RIM,
    SKY_COLOR: SKY_COLOR,
    FOG_DENSITY: FOG_DENSITY,
  };

  // Rim-Ton dieser Seite auf kühles Hochebenen-Weiß setzen, sobald sie als
  // Meridian lädt (?map=meridian) – wie siegelbank.js: meridian.js wird immer
  // geladen, daher hier die URL-Prüfung; die Szene kommt aus game.js
  // (window.MoonGame.scene) und wird kurz gepollt.
  (function () {
    if (!/([?&])map=meridian\b/i.test(location.search)) return;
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
