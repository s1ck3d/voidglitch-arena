// Siegelbank – Level 14, Tresorfolge, URL ?map=siegelbank – Karten-Builder.
//
// Vertrag wie Umgebung/schneekehre.js (window.Schneekehre.build) bzw.
// Umgebung/klanggarten.js (window.Klanggarten.build):
//   window.Siegelbank.build(T, scene, assets) -> {
//     group, items, obstacles, solids, ladders, playerRadius, update,
//     heightAt, bounds, spawns,
//     siegelstationen, sequenzController, erstelleSequenzController,
//     ablauftafeln, setAblauf, getAblauf,
//     tresorfolgeRegeln (alias siegelbankRegeln), tresorfolge,
//     Baustein-Daten: fundament, randwaende, spawnfoyers, spawnpunkte,
//       galerien, treppen, querpassagen, schalterwaende, pfeilerpaare,
//       bankinseln, stempeluhr, messinggitter, zahlentafel,
//     id, mapId, name, title, level, lobbyEntry
//   }
//
// Die Modus-Spiellogik der Tresorfolge (1,25 s Bestätigung, Abbruch bei
// Verlassen oder Schaden, bestätigte Siegel bleiben nach Respawn, dritte
// Bestätigung = 1 Punkt, gleichzeitiger Abschluss = kein Punkt, feste Rotation
// der 6 Folgen, 5 Punkte gewinnen sofort, 8 min Spielzeit, Zeitablauf →
// führendes Team, Gleichstand → nächster Punkt, 5 s Respawn, Spawn-Wahl mit
// größtem Abstand) steckt NICHT in game.js. Der Builder liefert die drei
// Siegelstationen (frisch aus der Fabrik, damit getSide und
// userData.siegelstation erhalten bleiben), den Sequenz-Controller
// (createSequenceController([W, M, O]) → { getState, step }), die zwei
// Ablauftafeln (setSequence bei jedem Folgenwechsel) und das Regelwerk als
// Daten (tresorfolgeRegeln). Die Helfer erstelleSequenzController(),
// setAblauf(folge), getAblauf() schalten nur Controller und Tafeln um; Punkte,
// Zeit und Sieger zählt der Builder nicht selbst.
//
// Achsen: Konzept x → Spiel x, Konzept z → Spiel z, Konzept y → Spiel y.
// Nord = −z, Süd = +z, West = −x, Ost = +x. Kartenvolumen 192 × 144 × 12 m:
// x −96…+96, z −72…+72. Hauptboden durchgehend y = 0 (Fundament mit drei
// Terrazzo-Streifen bei x = −60, 0, +60); beide Seitengalerien laufen auf
// y = 3. Der Grundriss spiegelt sich an z = 0 (x bleibt, z → −z, yaw → −yaw
// bei Boxen) und an x = 0.
//
// Die 14 Bausteine liegen in Models/js/siegelbank/ und kommen über das
// klassische Bündel Umgebung/assets/siegelbank-assets.bundle.js als
// window.SIEGELBANK_ASSETS (Ursprung unten mittig, y = 0 = Modellstandfläche;
// Ausnahmen: Fundament — absolute Koordinaten x −96…96, z −72…72, y −1…0;
// Ablauftafel — Ursprung mittig an der Unterkante, Vorderseite +Z;
// Galerietreppe — lokaler Fuß z = −12 (y = 0), Galerieanschluss z = +12 (y = 3);
// Seitengalerie — lokale Innenseite +X, Laufband x −6,68…−2,36, Treppensockel
// (−1, 3, ∓18); Siegelstation — userData.siegelstation mit getSide und
// createSequenceController; Messinggitter — Sockel-Solid 8 × 0,5 × 1,2 hoch,
// Gitter rein visuell; Zahlentafel — Korpus y 4…6,5, ohne Kollision).
//
// Layout (Konzept/Level14-Siegelbank-Konzept.md):
//   Boden      1 Fundament 192 × 144 × 1 (Oberkante y = 0).
//   Rand      56 Randwandsegmente (12 × 1 × 12): 16 Nord (z = −71,5), 16 Süd
//              (z = +71,5), 12 West (x = −95,5), 12 Ost (x = +95,5). Die
//              Außenkanten bilden das 192 × 144-Rechteck; die Gehrungen der
//              Ecksegmente treffen sich bündig. Innenkanten bei |x| = 95,
//              |z| = 71 → begehbare Fläche 190 × 142 m.
//   Foyers     2 Spawnfoyers (56 × 20 × 5) bei (0, 0, ∓60), Variante a Nord /
//              b Süd (yaw π). Je 6 Wand-Solids; zwei seitliche, abgeknickte
//              Ausgänge |x| 27…28, z ∓56…∓51 (2,5 × 5 m). 8 Spawns.
//              Ablauftafeln (4 × 0,4 × 1,4) bei (0, 0, ∓68,6) vor der
//              Rückwand, ungebacken, rein visuell.
//   Stationen  3 Siegelstationen (3 × 2 × 2,4): W Stempelhalle (−48, 0),
//              M Messingschalter (0, 0), O Zahlengalerie (+48, 0); je eine
//              Bedienseite Nord/Süd, ungebacken. Stempeluhr (4 × 2 × 6) bei
//              (−56,5, 0), zwei Messinggitter (8 × 0,5 × 3,5; Sockel 1,2 hoch)
//              bei (∓11,5, 0), Zahlentafel (7 × 0,5 × 2,5) bei (48, 0, 0)
//              ohne Kollision.
//   Korridor   4 Schalterwände (6 × 2 × 3) versetzt bei (−5,2, −26),
//              (5,2, −15), (5,2, 15), (−5,2, 26).
//   Flügel     4 Pfeilerpaare (10 × 4 × 6, Öffnung 5,2 m) bei (±26, ±18),
//              yaw π/2 → Durchgang in x-Richtung; 8 Bankinseln (5 × 2 × 1,2)
//              bei (±39, ±27) und (±63, ±19).
//   Quergänge  2 Querpassagen (136 × 6 × 4) bei (0, 0, ∓44): 4 Pfeilerpaare je
//              Passage (x = ±66,4, ±26; z = ±44 ± 2,5), Längsträger
//              3,36…4,0 und Querträger 3,58…4,0 als Überkopf-Solids; der
//              Boden bleibt schwellenfrei.
//   Galerien   2 Seitengalerien (14 × 36 × 4,2) bei (∓78, 0, 0), West a yaw 0,
//              Ost b yaw π. Deck-Solid |x| 71…85, |z| ≤ 18, oben y = 3,
//              bottom 2,85 (darunter frei, auch im Sprung). Laufband
//              |x| 80,36…84,68 (4,32 m). 6 Pfeiler (|x| 71,76/84,24; z −12, 0, 12,
//              top 2,62), 8 Geländer-/Brüstungs-Solids je Galerie (bottom 3,0;
//              Abschluss 4,10…4,20), 4 Galerietreppen (10 × 24 × 3) bei
//              (±80, 0, ∓30): Rampen-Solid hx 5, hz 12, y0 1,5, slopeZ 0,125,
//              yaw 0 Nord / π Süd → Fuß bei |z| = 42 (y = 0), oben |z| = 18 (y = 3).
(function (window) {
  'use strict';

  const BOUNDS = { minX: -96, maxX: 96, minZ: -72, maxZ: 72 };
  const MAP_ID = 'siegelbank';
  const LEVEL = 14;
  const PLAYER_RADIUS = 0.45;
  const FLOOR_Y = 0;
  const GALLERY_Y = 3;
  const RAUM_HOEHE = 12;

  // Randwand: 12 × 1 × 12, Außenkanten auf dem 192 × 144-Rechteck (|x| = 96,
  // |z| = 72) → Mittelachsen |x| = 95,5 / |z| = 71,5, Innenkanten 95 / 71.
  const WALL_HX = 6, WALL_HZ = 0.5, WALL_H = 12;
  const WALL_INNER_X = BOUNDS.maxX - 1;   // 95
  const WALL_INNER_Z = BOUNDS.maxZ - 1;   // 71
  const WALL_X = WALL_INNER_X + WALL_HZ;  // 95,5
  const WALL_Z = WALL_INNER_Z + WALL_HZ;  // 71,5
  const NORD_XS = [-90, -78, -66, -54, -42, -30, -18, -6, 6, 18, 30, 42, 54, 66, 78, 90];
  const SEITEN_ZS = [-66, -54, -42, -30, -18, -6, 6, 18, 30, 42, 54, 66];

  // Tresorfolge: 1,25 s Bestätigung, 5 Punkte, 8 min, 6 Folgen, 5 s Respawn.
  const CONFIRM_SECONDS = 1.25;
  const MATCH_SECONDS = 8 * 60;   // 480 s
  const WIN_SCORE = 5;
  const RESPAWN_SECONDS = 5;
  const TEAM_GROESSE = 4;
  const FOLGEN = ['WMO', 'WOM', 'OWM', 'OMW', 'MOW', 'MWO'];

  // Siegelstationen (3 × 2 × 2,4) bei x = −48 / 0 / +48, z = 0.
  const STATION_X = 48;
  const STATION_HX = 1.5, STATION_HZ = 1.0, STATION_TOP = 2.4;
  const STATION_DEFS = [
    { id: 'W', variant: 'a', name: 'Stempelhalle', symbol: 'circle', x: -STATION_X, z: 0 },
    { id: 'M', variant: 'b', name: 'Messingschalter', symbol: 'diamond', x: 0, z: 0 },
    { id: 'O', variant: 'c', name: 'Zahlengalerie', symbol: 'hexagon', x: STATION_X, z: 0 },
  ];

  // Stempeluhr seitlich neben der Weststation (4 × 2 × 6), Messinggitter
  // flankieren die Mittelstation (8 × 0,5 × 3,5; Sockel 1,2 hoch, Deckung),
  // Zahlentafel über der Oststation (Korpus y 4…6,5, ohne Kollision).
  const STEMPELUHR = { x: -56.5, z: 0, hx: 2, hz: 1, top: 6, breite: 4, tiefe: 2, hoehe: 6 };
  const GITTER_DEFS = [
    { id: 'west', variant: 'a', x: -11.5, z: 0 },
    { id: 'ost', variant: 'b', x: 11.5, z: 0 },
  ];
  const GITTER_HX = 4, GITTER_HZ = 0.25, GITTER_TOP = 1.2;   // Sockel-Solid; Gitter oben rein visuell
  const ZAHLENTAFEL = { x: STATION_X, z: 0, variant: 'a', breite: 7, tiefe: 0.5, hoehe: 2.5, unten: 4, oben: 6.5 };

  // Spawnfoyers (56 × 20 × 5) bei (0, 0, ∓60), lokale Rückwand z −9,5…−9,
  // Sichtschutz z 9…9,5, Außenwände x ±(27,5…28) z −5…2, Blenden
  // x ±(18,6…19,8) z 1,2…9. Ausgänge: |x| 27…28, z ±(4…9) lokal.
  const FOYER_Z = 60;
  const FOYER_HOEHE = 5;
  const FOYER_DEFS = [
    { id: 'north', seite: 'nord', variant: 'a', x: 0, z: -FOYER_Z, yaw: 0 },
    { id: 'south', seite: 'sued', variant: 'b', x: 0, z: FOYER_Z, yaw: Math.PI },
  ];
  const FOYER_WALLS = [
    { part: 'rueckwand', lx: 0, lz: -9.5, hx: 28, hz: 0.5 },
    { part: 'sichtschutz', lx: 0, lz: 9.5, hx: 28, hz: 0.5 },
    { part: 'aussenwand', lx: -27.5, lz: -2.5, hx: 0.5, hz: 6.5, seite: 'west' },
    { part: 'aussenwand', lx: 27.5, lz: -2.5, hx: 0.5, hz: 6.5, seite: 'ost' },
    { part: 'blende', lx: -19.2, lz: 5.1, hx: 0.6, hz: 3.9, seite: 'west' },
    { part: 'blende', lx: 19.2, lz: 5.1, hx: 0.6, hz: 3.9, seite: 'ost' },
  ];
  const AUSGANG_BREITE = 2.5, AUSGANG_HOEHE = 5;

  // Ablauftafeln (4 × 0,4 × 1,4) vor der Rückwand beider Foyers.
  const ABLAUFTAFEL_DEFS = [
    { id: 'north', foyer: 'north', variant: 'a', x: 0, z: -68.6, yaw: 0 },
    { id: 'south', foyer: 'south', variant: 'b', x: 0, z: 68.6, yaw: Math.PI },
  ];

  // Spawnpunkte: a–d Nord (z = −60, Blick Süd → yaw 0), e–h Süd (z = +60,
  // Blick Nord → yaw π), jeweils x = −12, −4, +4, +12.
  const SPAWN_XS = [-12, -4, 4, 12];
  const SPAWN_DEFS = [];
  for (const sz of [-1, 1]) {
    const team = sz < 0 ? 'north' : 'south';
    const foyer = sz < 0 ? 'north' : 'south';
    for (let i = 0; i < SPAWN_XS.length; i++) {
      SPAWN_DEFS.push({
        marker: (sz < 0 ? 'a' : 'e'),
        index: i + 1,
        team: team, foyer: foyer,
        x: SPAWN_XS[i], z: sz * FOYER_Z,
        yaw: sz < 0 ? 0 : Math.PI,
        blick: sz < 0 ? 'sued' : 'nord',
      });
    }
  }
  // Marker-Buchstaben a–h fortlaufend (Nord a–d, Süd e–h).
  SPAWN_DEFS.forEach(function (sp, i) { sp.marker = 'abcdefgh'[i]; });

  // Schalterwände (6 × 2 × 3) im mittleren Korridor, versetzt.
  const SCHALTERWAND_HX = 3, SCHALTERWAND_HZ = 1, SCHALTERWAND_TOP = 3;
  const SCHALTERWAND_DEFS = [
    { id: 'nord-west', x: -5.2, z: -26, variant: 'a' },
    { id: 'nord-ost', x: 5.2, z: -15, variant: 'a' },
    { id: 'sued-ost', x: 5.2, z: 15, variant: 'b' },
    { id: 'sued-west', x: -5.2, z: 26, variant: 'b' },
  ];

  // Pfeilerpaare (10 × 4 × 6): Pfeiler lokal x = ±3,8, je 2,4 × 4,0, Öffnung
  // 5,2 m; bei yaw π/2 verläuft der Durchgang in x-Richtung.
  const PAAR_X = 26, PAAR_Z = 18, PAAR_YAW = Math.PI / 2;
  const PAAR_PFEILER_LX = [-3.8, 3.8];
  const PAAR_PFEILER_HX = 1.2, PAAR_PFEILER_HZ = 2.0, PAAR_HOEHE = 6;
  const PFEILERPAAR_DEFS = [];
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      PFEILERPAAR_DEFS.push({
        id: (sx < 0 ? 'west' : 'ost') + '-' + (sz < 0 ? 'nord' : 'sued'),
        x: sx * PAAR_X, z: sz * PAAR_Z, yaw: PAAR_YAW, variant: sx < 0 ? 'a' : 'b',
      });
    }
  }

  // Bankinseln (5 × 2 × 1,2): West a, Ost b; je zwei im Norden und Süden.
  const INSEL_HX = 2.5, INSEL_HZ = 1.0, INSEL_TOP = 1.2;
  const BANKINSEL_DEFS = [];
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      const base = (sx < 0 ? 'west' : 'ost') + '-' + (sz < 0 ? 'nord' : 'sued');
      BANKINSEL_DEFS.push({ id: base + '-innen', x: sx * 39, z: sz * 27, variant: sx < 0 ? 'a' : 'b' });
      BANKINSEL_DEFS.push({ id: base + '-aussen', x: sx * 63, z: sz * 19, variant: sx < 0 ? 'a' : 'b' });
    }
  }

  // Querpassagen (136 × 6 × 4) bei z = ∓44: Pfeiler bei lokalen x = pierXs und
  // z = ±2,5; Längsträger y 3,36…4,0; Querträger y 3,58…4,0.
  const QUER_LEN = 136;
  const QUER_TIEFE = 6;   // Modell-Außenmaß in z (Pfeiler bei ±2,5 mit halber Tiefe 1,0)
  const QUER_PIER_XS = [-66.4, -26, 26, 66.4];
  const QUER_PIER_Z = 2.5;
  const QUER_PIER_HX = 1.6, QUER_PIER_HZ = 1.0, QUER_PIER_TOP = 3.36;
  const QUER_LAENG_HX = 68, QUER_LAENG_HZ = 0.32, QUER_LAENG_BOTTOM = 3.36, QUER_TOP = 4.0;
  const QUER_QUER_HX = 0.59, QUER_QUER_HZ = 2.18, QUER_QUER_BOTTOM = 3.58;
  const QUERPASSAGE_DEFS = [
    { id: 'nord', variant: 'a', z: -44 },
    { id: 'sued', variant: 'b', z: 44 },
  ];

  // Seitengalerien (14 × 36 × 4,2) bei x = ±78, Laufebene y = 3.
  const GALERIE_X = 78;
  const GALERIE_HALF_X = 7, GALERIE_HALF_Z = 18;
  const GALERIE_DECK_BOTTOM = 2.85;   // Unterkante des Deck-Solids (Sprung 1,18 + 1,6 = 2,78 < 2,85)
  const GALERIE_PIER_LOCAL_X = [-6.24, 6.24];
  const GALERIE_PIER_LOCAL_Z = [-12, 0, 12];
  const GALERIE_PIER_HX = 0.76, GALERIE_PIER_HZ = 0.9, GALERIE_PIER_TOP = 2.62;
  const GALERIE_RAIL_TOP = 4.12, GALERIE_BRUESTUNG_TOP = 4.10, GALERIE_ABSCHLUSS_BOTTOM = 4.10, GALERIE_ABSCHLUSS_TOP = 4.20;
  // Geländer-/Brüstungs-Solids je Galerie (lokale x-/z-Werte des Modells).
  const GALERIE_RAILS = [
    { name: 'aussen', lx: -6.84, lz: 0, hx: 0.16, hz: 18, bottom: GALLERY_Y, top: GALERIE_RAIL_TOP },
    { name: 'laufband', lx: -2.20, lz: 0, hx: 0.16, hz: 18, bottom: GALLERY_Y, top: GALERIE_RAIL_TOP },
    { name: 'ruecklauf-nord', lx: 2.32, lz: -17.84, hx: 4.52, hz: 0.08, bottom: GALLERY_Y, top: GALERIE_RAIL_TOP },
    { name: 'ruecklauf-sued', lx: 2.32, lz: 17.84, hx: 4.52, hz: 0.08, bottom: GALLERY_Y, top: GALERIE_RAIL_TOP },
    { name: 'innen-nord', lx: 6.84, lz: -16.5, hx: 0.16, hz: 1.5, bottom: GALLERY_Y, top: GALERIE_RAIL_TOP },
    { name: 'innen-sued', lx: 6.84, lz: 16.5, hx: 0.16, hz: 1.5, bottom: GALLERY_Y, top: GALERIE_RAIL_TOP },
    { name: 'brueatung', lx: 6.64, lz: 0, hx: 0.32, hz: 15, bottom: GALLERY_Y, top: GALERIE_BRUESTUNG_TOP },
    { name: 'brueatung-abschluss', lx: 6.64, lz: 0, hx: 0.36, hz: 15, bottom: GALERIE_ABSCHLUSS_BOTTOM, top: GALERIE_ABSCHLUSS_TOP },
  ];
  // Begehbares Laufband (local x −6,68…−2,36): West |x| 71,32…75,68, Ost gespiegelt.
  const GALERIE_LAUFBAND_LOCAL = [-6.68, -2.36];

  // Galerietreppen (10 × 24 × 3): Fuß lokal z = −12 (y = 0), oben z = +12 (y = 3).
  // Vier Instanzen bei (±80, 0, ∓30): Nord yaw 0 (Fuß z = −42, oben z = −18),
  // Süd yaw π (Fuß z = +42, oben z = +18). Rampe y0 1,5, slopeZ 0,125.
  const TREPPE_X = 80, TREPPE_Z = 30;
  const TREPPE_HX = 5, TREPPE_HZ = 12, TREPPE_Y0 = 1.5, TREPPE_SLOPE = 0.125;
  const TREPPEN_DEFS = [];
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      TREPPEN_DEFS.push({
        id: (sx < 0 ? 'west' : 'ost') + '-' + (sz < 0 ? 'nord' : 'sued'),
        galerie: sx < 0 ? 'west' : 'ost',
        seite: sx < 0 ? 'west' : 'ost',
        variant: sx < 0 ? 'a' : 'b',
        x: sx * TREPPE_X, z: sz * TREPPE_Z, yaw: sz < 0 ? 0 : Math.PI,
        fussZ: sz * (TREPPE_Z + TREPPE_HZ),   // 21
        obenZ: sz * (TREPPE_Z - TREPPE_HZ),   // 9
      });
    }
  }

  // Warme Bankstimmung: Pergamenthimmel, Messing-Rim, gedämpfter Dunst.
  const RIM = { color: 0xf3dcae, intensity: 0.30, power: 3.0 };
  const SKY_COLOR = 0xcdbb9e;
  const FOG_DENSITY = 0.0024;

  // Punktlichter: Stationen West/Mitte/Ost und beide Foyers (Atmen in update).
  const LICHT_DEFS = [
    { name: 'Siegelbank_Licht_West', color: 0xffe0b0, base: 7, amp: 0.7, speed: 1.1, phase: 0.3, distance: 20, x: -STATION_X, y: 4.8, z: 0 },
    { name: 'Siegelbank_Licht_Mitte', color: 0xffe8c4, base: 8, amp: 0.8, speed: 0.95, phase: 1.7, distance: 22, x: 0, y: 5.2, z: 0 },
    { name: 'Siegelbank_Licht_Ost', color: 0xffd9a0, base: 8, amp: 0.8, speed: 1.25, phase: 2.6, distance: 20, x: STATION_X, y: 4.8, z: 0 },
    { name: 'Siegelbank_Licht_Nord', color: 0xffe2b8, base: 6, amp: 0.6, speed: 1.4, phase: 0.9, distance: 18, x: 0, y: 4.4, z: -FOYER_Z },
    { name: 'Siegelbank_Licht_Sued', color: 0xffe2b8, base: 6, amp: 0.6, speed: 1.4, phase: 2.5, distance: 18, x: 0, y: 4.4, z: FOYER_Z },
  ];

  // Lobby-/Menü-Eintrag (Level 14, Tresorfolge).
  const LOBBY_ENTRY = {
    id: MAP_ID,
    param: 'map=' + MAP_ID,
    level: LEVEL,
    title: 'Siegelbank',
    subtitle: 'Stillgelegte Art-déco-Bank mit drei Schalterhallen',
    mode: 'tresorfolge',
    size: '192 × 144 m',
    spawns: SPAWN_DEFS.length,
    teams: 2,
    folgen: FOLGEN.length,
    punkteZumSieg: WIN_SCORE,
    spielzeit: MATCH_SECONDS,
  };

  // Teams: Nord Kobaltblau #3762D9 Dreieck, Süd Bernstein #EBA42B Quadrat.
  const TEAM_DEFS = [
    { id: 'north', name: 'Nord', symbol: 'dreieck', form: 'dreieck', color: '#3762D9', seite: 'nord', spawnZ: -FOYER_Z, blick: 'sued', yaw: 0 },
    { id: 'south', name: 'Süd', symbol: 'quadrat', form: 'quadrat', color: '#EBA42B', seite: 'sued', spawnZ: FOYER_Z, blick: 'nord', yaw: Math.PI },
  ];

  // Regelwerk der Tresorfolge (nur Daten – Controller siehe siegelstation.js).
  const TRESORFOLGE_REGELN = {
    modus: 'tresorfolge',
    titel: 'Tresorfolge',
    teamGroesse: TEAM_GROESSE,              // 4 gegen 4
    spielfeld: { breite: 192, tiefe: 144, hoehe: RAUM_HOEHE, begehbarBreite: 190, begehbarTiefe: 142 },
    stationen: STATION_DEFS.map(function (s) {
      return { id: s.id, name: s.name, symbol: s.symbol, variant: s.variant, x: s.x, z: s.z, hoehe: STATION_TOP, bedienseiten: ['north', 'south'] };
    }),
    stationenAnzahl: STATION_DEFS.length,
    folgen: FOLGEN.slice(),                 // WMO, WOM, OWM, OMW, MOW, MWO
    folgenAnzahl: FOLGEN.length,            // 6
    folgenRotation: 'fest',
    folgenWechsel: 'naechsteFolge',         // auch nach gleichzeitigem Abschluss
    bestaetigungsdauer: CONFIRM_SECONDS,    // 1,25 s
    bestaetigung: {
      dauer: CONFIRM_SECONDS,
      abbruchBeiVerlassen: true,
      abbruchBeiSchaden: true,
      bestaetigteBleibenNachRespawn: true,
      eineLaufendeJeTeam: true,
      bedienseiten: ['north', 'south'],
      hoehenbegrenzung: 'ebenerdig',        // Galerie (y = 3) liegt außerhalb der Bedienbereiche
    },
    punkteProFolge: 1,
    punkteZumSieg: WIN_SCORE,               // 5 Punkte gewinnen sofort
    gleichzeitigerAbschluss: 'keinPunkt',   // dritte Bestätigung beider Teams im selben Schritt
    spielzeit: MATCH_SECONDS,               // 480 s = 8 min
    zeitablauf: 'fuehrendesTeam',           // nach Zeitablauf gewinnt das führende Team
    gleichstand: 'verlaengerung',           // Gleichstand bei 0 → nächster Punkt entscheidet
    verlaengerung: 'naechsterPunkt',
    respawnSekunden: RESPAWN_SECONDS,       // 5 s
    spawnsProTeam: SPAWN_XS.length,         // 4
    spawnWahl: 'groessterAbstand',          // freier Spawn mit größtem Abstand zum nächsten Gegner
    spawnPunkte: SPAWN_DEFS.map(function (sp) { return { marker: sp.marker, team: sp.team, foyer: sp.foyer, x: sp.x, z: sp.z, yaw: sp.yaw }; }),
    teams: TEAM_DEFS.map(function (t) {
      return { id: t.id, name: t.name, symbol: t.symbol, form: t.form, color: t.color, seite: t.seite, spawnZ: t.spawnZ, blick: t.blick };
    }),
  };

  // ---------------------------------------------------------------------------
  // Textur-Nachholung für die Bausteine ohne eigene Textur
  // ---------------------------------------------------------------------------
  // Gemeinsame, nahtlos kachelnde Marmor-/Terrazzo-Korn-DataTexture (128 × 128,
  // Grauwerte 0,84…1,0): periodisches Wert-Rauschen in drei Oktaven plus feine
  // helle und dunkle Mineralkörner. Sie wird als map auf alle nicht leuchtenden
  // MeshStandardMaterialien ohne eigene Textur gelegt (Leuchtflächen mit
  // emissive bleiben unangetastet). Fehlende oder zu grobe UVs werden durch
  // eine Box-Projektion in Metern ersetzt (eine Kachel ≈ 1,25 m).
  const MARMERL_TEXTURE_NAME = 'Siegelbank_Marmerlkorn';
  const MARMERL_UV_SCALE = 0.8;
  let marmerlTextureCache = null;

  function makeMarmerlTexture(T) {
    if (marmerlTextureCache) return marmerlTextureCache;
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
        // Mineralkörner: feine helle/dunkle Sprenkel (2×2-Blöcke)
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
    tex.name = MARMERL_TEXTURE_NAME;
    tex.wrapS = T.RepeatWrapping;
    tex.wrapT = T.RepeatWrapping;
    tex.magFilter = T.LinearFilter;
    tex.minFilter = T.LinearMipmapLinearFilter;
    tex.generateMipmaps = true;
    if (T.SRGBColorSpace && 'colorSpace' in tex) tex.colorSpace = T.SRGBColorSpace;
    tex.needsUpdate = true;
    marmerlTextureCache = tex;
    return tex;
  }

  // Box-Projektion in Metern (ersetzt vorhandene UVs, idempotent je Geometrie).
  function applyMarmerlUV(T, geo) {
    if (!geo || geo.userData.siegelbankMarmerlUv) return;
    const pos = geo.attributes.position, nor = geo.attributes.normal;
    if (!pos || !nor) return;
    const uv = new Float32Array(pos.count * 2);
    for (let i = 0; i < pos.count; i++) {
      const nx = Math.abs(nor.getX(i)), ny = Math.abs(nor.getY(i)), nz = Math.abs(nor.getZ(i));
      let u, v;
      if (ny >= nx && ny >= nz) { u = pos.getX(i); v = pos.getZ(i); }        // oben/unten
      else if (nx >= nz) { u = pos.getZ(i); v = pos.getY(i); }               // +X/−X
      else { u = pos.getX(i); v = pos.getY(i); }                             // +Z/−Z
      uv[i * 2] = u * MARMERL_UV_SCALE;
      uv[i * 2 + 1] = v * MARMERL_UV_SCALE;
    }
    geo.setAttribute('uv', new T.BufferAttribute(uv, 2));
    geo.userData.siegelbankMarmerlUv = true;
  }

  // Legt die Marmor-/Terrazzo-Korn-Textur auf alle passenden Materialien eines
  // Prototyps.
  function applyProtoTextures(T, proto) {
    if (!proto || !proto.traverse) return 0;
    const tex = makeMarmerlTexture(T);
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
        m.userData.sandTexture = MARMERL_TEXTURE_NAME;
        m.needsUpdate = true;
        added++;
        touched = true;
      }
      if (touched) applyMarmerlUV(T, o.geometry);
    });
    return added;
  }

  // ---------------------------------------------------------------------------
  // Statisches Backen (Draw-Call-Reduktion, Bauart wie schneekehre.js)
  // ---------------------------------------------------------------------------
  // Der Builder klont je Variante EINEN Prototyp (Klone teilen Geometrie,
  // Materialien und Texturen) und verschmilzt danach alle statischen Meshes je
  // Material (+ Attribut-/Schatten-Signatur) zu einem Mesh. Nicht gebacken
  // werden Meshes mit userData.noBake – der Builder markiert vorher den ganzen
  // Teilbaum der keepGroups (Siegelstationen, Ablauftafeln, Lichter). Der
  // Sockel ist ebenfalls noBake. Unsichtbare Meshes (Rampenkollision der
  // Galerietreppe) und Meshes mit visible === false werden übersprungen.
  // Meshes mit negativem Matrix-Determinanten bekommen beim Lesen eine
  // umgekehrte Dreiecksreihenfolge. Schlägt das Backen fehl, bleibt der Baum
  // stehen.
  function bakeWorld(T, root) {
    const invRoot = new T.Matrix4().copy(root.matrixWorld).invert();
    const buckets = new Map();
    const v = new T.Vector3();
    const m4 = new T.Matrix4();
    const n3 = new T.Matrix3();
    const instM = new T.Matrix4();
    const tmpM = new T.Matrix4();

    // Materialien, die von einem InstancedMesh mit instanceColor stammen.
    const colorMats = new Set();
    root.traverse(function (o) {
      if (o.isMesh && o.isInstancedMesh && o.instanceColor && o.material && !Array.isArray(o.material)) {
        colorMats.add(o.material);
      }
    });

    function readPart(mesh, matrix, material, start, count, indexed, instRGB) {
      if (!material || !(count > 0)) return;
      const geo = mesh.geometry;
      const pos = geo.attributes.position;
      if (!pos) return;
      const nor = geo.attributes.normal || null;
      const uv = geo.attributes.uv || null;
      const col = geo.attributes.color || null;
      const forceCol = colorMats.has(material) && !col;
      const flip = matrix.determinant() < 0;
      const sig = (nor ? 'n' : '-') + (uv ? 'u' : '-') + ((col || forceCol) ? 'c' : '-');
      const cast = mesh.castShadow ? 1 : 0;
      const recv = mesh.receiveShadow ? 1 : 0;
      const order = mesh.renderOrder || 0;
      const key = material.uuid + '|' + cast + recv + '|' + order + '|' + sig;
      let b = buckets.get(key);
      if (!b) {
        b = { material: material, cast: cast, recv: recv, order: order, nor: !!nor, uv: !!uv, col: !!(col || forceCol), parts: [], total: 0 };
        buckets.set(key, b);
      }
      const P = new Float32Array(count * 3);
      const N = nor ? new Float32Array(count * 3) : null;
      const U = uv ? new Float32Array(count * 2) : null;
      const C = (col || forceCol) ? new Float32Array(count * 3) : null;
      n3.getNormalMatrix(matrix);
      const index = indexed ? geo.index : null;
      const ir = instRGB ? instRGB[0] : 1, ig = instRGB ? instRGB[1] : 1, ib = instRGB ? instRGB[2] : 1;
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
        if (C) {
          if (col) { C[i * 3] = col.getX(vi); C[i * 3 + 1] = col.getY(vi); C[i * 3 + 2] = col.getZ(vi); }
          else { C[i * 3] = ir; C[i * 3 + 1] = ig; C[i * 3 + 2] = ib; }
        }
      }
      b.parts.push({ P: P, N: N, U: U, C: C, count: count });
      b.total += count;
    }

    root.traverse(function (o) {
      if (!o.isMesh) return;
      if (o.visible === false) return;   // unsichtbare Kollisionshilfen (Rampenkollision) nicht backen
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
          readPart(o, m4, mat, gr.start, gr.count, indexed, null);
        }
        return;
      }
      const full = indexed ? geo.index.count : geo.attributes.position.count;
      if (o.isInstancedMesh) {
        const ic = o.instanceColor;
        for (let i = 0; i < o.count; i++) {
          o.getMatrixAt(i, instM);
          tmpM.multiplyMatrices(m4, instM);
          readPart(o, tmpM, o.material, 0, full, indexed, ic ? [ic.getX(i), ic.getY(i), ic.getZ(i)] : null);
        }
        return;
      }
      readPart(o, m4, o.material, 0, full, indexed, null);
    });

    const merged = new T.Group();
    merged.name = 'Siegelbank14_Gebaeude';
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
      if (colorMats.has(b.material) && !b.material.vertexColors) {
        b.material.vertexColors = true;
        b.material.needsUpdate = true;
      }
      const mesh = new T.Mesh(g, b.material);
      mesh.name = 'Siegelbank_' + (b.material.name || (b.material.color ? b.material.color.getHexString() : 'Material'));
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

  // Warme Bankschalter-Stimmung: Standardlichter der Szene (Hemisphäre, Sonne,
  // Fill) auf weiches Messinglicht setzen, bevor die eigenen Lichter dazukommen.
  function tuneLights(scene) {
    scene.traverse(function (o) {
      if (o.isHemisphereLight) {
        o.color.setHex(0xfff1dc);
        o.groundColor.setHex(0x6a5744);
        o.intensity = 0.86;
      } else if (o.isDirectionalLight) {
        if (o.castShadow) { o.color.setHex(0xffe6c2); o.intensity = 1.9; }
        else { o.color.setHex(0xd9c3a0); o.intensity = 0.45; }
      }
    });
  }

  // ---------------------------------------------------------------------------
  // Karten-Builder
  // ---------------------------------------------------------------------------
  function build(T, scene, A) {
    if (!T || !scene) throw new Error('Siegelbank.build: THREE und scene werden benötigt.');
    if (!A || !A.fundament || !A.randwand || !A.spawnfoyer || !A.schalterwand || !A.pfeilerpaar ||
        !A.bankinsel || !A.querpassage || !A.seitengalerie || !A.galerietreppe || !A.siegelstation ||
        !A.stempeluhr || !A.messinggitter || !A.zahlentafel || !A.ablauftafel ||
        !A.tresortuer || !A.marmorbueste || !A.stehleuchte || !A.palmkube || !A.standuhr || !A.schirmstaender) {
      throw new Error('Siegelbank.build: window.SIEGELBANK_ASSETS fehlt oder unvollständig (siegelbank-assets.bundle.js noch nicht geladen?).');
    }

    try { tuneLights(scene); } catch (_) { /* Lichtstimmung ist optional */ }

    const root = new T.Group();
    root.name = 'Siegelbank14_Welt';

    const solids = [];     // Bewegung/Schüsse: shape box/ramp (yaw, top, far, bei Überkopf/Decks bottom)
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
    // Box in lokalen Gruppenkoordinaten.
    function solidLocalBox(cx, cz, yaw, lx, lz, hx, hz, top, opts) {
      const p = localPoint(cx, cz, yaw, lx, lz);
      return solidBox(p.x, p.z, hx, hz, top, Object.assign({ yaw: yaw || 0 }, opts));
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
    function obstacleLocalBox(cx, cz, yaw, lx, lz, hx, hz, kind) {
      const p = localPoint(cx, cz, yaw, lx, lz);
      obstacleBox(p.x, p.z, yaw, hx, hz, kind);
    }

    // --- Platzieren: ein Prototyp je (Baustein, Variante), Klone teilen Materialien
    function getProto(kind, factory, variant) {
      const key = kind + '|' + (variant == null ? '' : variant);
      let proto = protoCache.get(key);
      if (!proto) {
        if (typeof factory !== 'function') throw new Error('Siegelbank.build: Asset fehlt: ' + kind);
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
      if (opts.scale) g.scale.set(opts.scale[0], opts.scale[1], opts.scale[2]);
      root.add(g);
      if (opts.keep) keepGroups.push(g);
      return g;
    }

    // =========================================================================
    // 1 · Fundament (192 × 144 × 1, Oberkante y = 0) mit drei Terrazzo-Streifen
    // =========================================================================
    const fundamentMesh = place(A.fundament, 'fundament', 0, 0, 0, { y: 0, variant: 'a' });
    const fundament = {
      x: 0, y: 0, z: 0, variant: 'a',
      breite: BOUNDS.maxX - BOUNDS.minX, tiefe: BOUNDS.maxZ - BOUNDS.minX, hoehe: 1,
      unten: -1, oben: FLOOR_Y,
      routenX: [-60, 0, 60],
      mesh: fundamentMesh,
    };

    // =========================================================================
    // 2 · Randwände (56 Segmente, 12 × 1 × 12): Außenkanten auf 192 × 144
    // =========================================================================
    // Außenkanten bei |x| = 96 / |z| = 72, Innenkanten bei 95 / 71. Die
    // Gehrungen der Ecksegmente treffen sich am äußeren Eckpunkt:
    //   Nord (z = −71,5, yaw 0):    linkes Ende c, rechtes Ende b
    //   Süd  (z = +71,5, yaw π):    Welt-West-Ende b, Welt-Ost-Ende c
    //   West (x = −95,5, yaw π/2):  Nord-Ende b, Süd-Ende c
    //   Ost  (x = +95,5, yaw −π/2): Nord-Ende c, Süd-Ende b
    const randwaende = [];
    function addRandwand(seite, x, z, yaw, variant) {
      const mesh = place(A.randwand, 'randwand', x, z, yaw, { y: FLOOR_Y, variant: variant });
      solidBox(x, z, WALL_HX, WALL_HZ, WALL_H, {
        yaw: yaw, wall: true, walk: false, randwand: true, seite: seite, variant: variant,
      });
      obstacleBox(x, z, yaw, WALL_HX, WALL_HZ, 'randwand');
      randwaende.push({
        id: seite + '-' + (randwaende.length + 1), seite: seite, x: x, z: z, yaw: yaw, variant: variant,
        hx: WALL_HX, hz: WALL_HZ, hoehe: WALL_H, mesh: mesh,
      });
    }
    for (const x of NORD_XS) addRandwand('nord', x, -WALL_Z, 0, x === -90 ? 'c' : x === 90 ? 'b' : 'a');
    for (const x of NORD_XS) addRandwand('sued', x, WALL_Z, Math.PI, x === -90 ? 'b' : x === 90 ? 'c' : 'a');
    for (const z of SEITEN_ZS) addRandwand('west', -WALL_X, z, Math.PI / 2, z === -66 ? 'b' : z === 66 ? 'c' : 'a');
    for (const z of SEITEN_ZS) addRandwand('ost', WALL_X, z, -Math.PI / 2, z === -66 ? 'c' : z === 66 ? 'b' : 'a');

    // =========================================================================
    // 3 · Spawnfoyers (2) bei (0, 0, ∓60) mit je sechs Wand-Solids
    // =========================================================================
    const spawnfoyers = [];
    for (const def of FOYER_DEFS) {
      const mesh = place(A.spawnfoyer, 'spawnfoyer', def.x, def.z, def.yaw, { y: FLOOR_Y, variant: def.variant, scale: [2, 1, 2] });
      for (const w of FOYER_WALLS) {
        solidLocalBox(def.x, def.z, def.yaw, w.lx, w.lz, w.hx, w.hz, FOYER_HOEHE, {
          wall: true, walk: false, foyer: def.id, foyerPart: w.part, seite: w.seite,
        });
        obstacleLocalBox(def.x, def.z, def.yaw, w.lx, w.lz, w.hx, w.hz, 'foyer-wand');
      }
      const ausgaenge = [];
      for (const ax of [-27.5, 27.5]) {
        const p = localPoint(def.x, def.z, def.yaw, ax, 6.5);   // Mitte des seitlichen Ausgangs
        const zMin = def.id === 'north' ? def.z + 4 : def.z - 9;   // −56…−51 bzw. +51…+56
        const zMax = def.id === 'north' ? def.z + 9 : def.z - 4;
        // Ausgangsflächen in Weltkoordinaten (Süd-Foyer ist um π gedreht: x spiegelt).
        const lxMin = ax < 0 ? -28 : 27, lxMax = ax < 0 ? -27 : 28;
        ausgaenge.push({
          seite: ax < 0 ? 'west' : 'ost', x: p.x, z: p.z,
          breite: AUSGANG_BREITE, hoehe: AUSGANG_HOEHE,
          xMin: def.yaw === 0 ? lxMin : -lxMax, xMax: def.yaw === 0 ? lxMax : -lxMin, zMin: zMin, zMax: zMax,
          abgeknickt: true,
        });
      }
      spawnfoyers.push({
        id: def.id, seite: def.seite, variant: def.variant, x: def.x, y: FLOOR_Y, z: def.z, yaw: def.yaw,
        breite: 56, tiefe: 20, hoehe: FOYER_HOEHE, oben: FOYER_HOEHE,
        rueckwandZ: localPoint(def.x, def.z, def.yaw, 0, -9.5).z,
        sichtschutzZ: localPoint(def.x, def.z, def.yaw, 0, 9.5).z,
        ausgaenge: ausgaenge,
        spawnX: SPAWN_XS.slice(),
        mesh: mesh,
      });
    }

    // Spawnpunkte (a–d Nord, e–h Süd) und Spawnmarken des Foyers.
    const spawns = SPAWN_DEFS.map(function (sp) { return { x: sp.x, z: sp.z, yaw: sp.yaw, team: sp.team }; });
    const spawnpunkte = SPAWN_DEFS.map(function (sp) {
      return {
        marker: sp.marker, index: sp.index, team: sp.team, foyer: sp.foyer, blick: sp.blick,
        x: sp.x, y: FLOOR_Y, z: sp.z, yaw: sp.yaw, spawnYaw: sp.yaw,
      };
    });

    // =========================================================================
    // 4 · Ablauftafeln (2) in den Foyers: ungebacken, rein visuell
    // =========================================================================
    // Frisch aus der Fabrik (nicht geklont): userData.sequence und
    // setSequence sind Funktionen und überstehen kein Object3D.clone(true).
    const ablauftafeln = [];
    for (const def of ABLAUFTAFEL_DEFS) {
      const mesh = A.ablauftafel(def.variant);
      mesh.position.set(def.x, FLOOR_Y, def.z);
      mesh.rotation.y = def.yaw;
      mesh.userData.collidable = false;
      root.add(mesh);
      keepGroups.push(mesh);
      ablauftafeln.push({
        id: def.id, foyer: def.foyer, variant: def.variant, x: def.x, y: FLOOR_Y, z: def.z, yaw: def.yaw,
        breite: 4, tiefe: 0.4, hoehe: 1.4, oben: 1.4, unten: 0,
        seiten: ['Vorderseite', 'Rückseite'],
        setSequence: function (seq) { mesh.setSequence(seq); return mesh; },
        mesh: mesh,
      });
    }
    // Aktive Folge auf beiden Tafeln setzen (wirft bei ungültiger Folge).
    function setAblauf(sequence) {
      if (!Array.isArray(sequence) || sequence.length !== 3 || !['W', 'M', 'O'].every(function (id) { return sequence.indexOf(id) >= 0; })) {
        throw new TypeError('Siegelbank.setAblauf: erwartet eine Folge aus W, M und O.');
      }
      const copy = sequence.slice();
      for (let i = 0; i < ablauftafeln.length; i++) ablauftafeln[i].mesh.setSequence(copy);
      return copy.slice();
    }
    function getAblauf() {
      const s = ablauftafeln[0].mesh.userData.sequence;
      return Array.isArray(s) ? s.slice() : ['W', 'M', 'O'];
    }

    // =========================================================================
    // 5 · Siegelstationen (3): W (−48, 0), M (0, 0), O (+48, 0), ungebacken
    // =========================================================================
    // Frisch aus der Fabrik: userData.siegelstation trägt getSide und
    // createSequenceController (Funktionen). Die Stationen bleiben ungebacken,
    // damit group.worldToLocal in getSide die aktuelle matrixWorld nutzt.
    const stationModels = [];
    const siegelstationen = [];
    for (const def of STATION_DEFS) {
      const mesh = A.siegelstation(def.variant);
      mesh.position.set(def.x, FLOOR_Y, def.z);
      mesh.rotation.y = 0;
      mesh.userData.collidable = true;
      root.add(mesh);
      keepGroups.push(mesh);
      stationModels.push(mesh);
      solidBox(def.x, def.z, STATION_HX, STATION_HZ, STATION_TOP, {
        yaw: 0, wall: true, walk: false, siegelstation: true, stationId: def.id, variant: def.variant, symbol: def.symbol,
      });
      obstacleBox(def.x, def.z, 0, STATION_HX, STATION_HZ, 'siegelstation');
      const st = mesh.userData.siegelstation;
      siegelstationen.push({
        id: def.id, variant: def.variant, name: def.name, symbol: def.symbol,
        x: def.x, y: FLOOR_Y, z: def.z, breite: 3, tiefe: 2, hoehe: STATION_TOP, oben: STATION_TOP,
        confirmationSeconds: st.confirmationSeconds,
        bedienseiten: ['north', 'south'],
        interactionZones: st.interactionZones,
        station: st,
        getSide: function (worldFeet) { return mesh.userData.siegelstation.getSide(worldFeet); },
        mesh: mesh,
      });
    }

    // Sequenz-Controller der Tresorfolge. Jeder step, der die Folge wechselt
    // (sequenceChanged), stellt beide Ablauftafeln auf die neue Folge um.
    function baueController(roh) {
      return {
        getState: function () { return roh.getState(); },
        step: function (dt, players) {
          const res = roh.step(dt, players || []);
          const events = res && res.events ? res.events : [];
          for (let i = 0; i < events.length; i++) {
            if (events[i].type === 'sequenceChanged') setAblauf(events[i].sequence);
          }
          return res;
        },
      };
    }
    function erstelleSequenzController() {
      const roh = stationModels[0].userData.siegelstation.createSequenceController(stationModels);
      return baueController(roh);
    }
    const sequenzController = erstelleSequenzController();

    // =========================================================================
    // 6 · Stempeluhr, Messinggitter, Zahlentafel
    // =========================================================================
    const uhrMesh = place(A.stempeluhr, 'stempeluhr', STEMPELUHR.x, STEMPELUHR.z, 0, { y: FLOOR_Y, variant: 'a' });
    solidBox(STEMPELUHR.x, STEMPELUHR.z, STEMPELUHR.hx, STEMPELUHR.hz, STEMPELUHR.top, {
      yaw: 0, wall: true, walk: false, stempeluhr: true,
    });
    obstacleBox(STEMPELUHR.x, STEMPELUHR.z, 0, STEMPELUHR.hx, STEMPELUHR.hz, 'stempeluhr');
    const stempeluhr = {
      x: STEMPELUHR.x, y: FLOOR_Y, z: STEMPELUHR.z, yaw: 0, variant: 'a',
      breite: STEMPELUHR.breite, tiefe: STEMPELUHR.tiefe, hoehe: STEMPELUHR.hoehe, oben: STEMPELUHR.top,
      zwischenraumZurStation: (STATION_DEFS[0].x - STATION_HX) - (STEMPELUHR.x + STEMPELUHR.hx), // 5,0 m
      mesh: uhrMesh,
    };

    const messinggitter = [];
    for (const def of GITTER_DEFS) {
      const mesh = place(A.messinggitter, 'messinggitter', def.x, def.z, 0, { y: FLOOR_Y, variant: def.variant });
      solidBox(def.x, def.z, GITTER_HX, GITTER_HZ, GITTER_TOP, {
        yaw: 0, messinggitter: true, gitterId: def.id, variant: def.variant, cover: true, lowCover: true,
      });
      obstacleBox(def.x, def.z, 0, GITTER_HX, GITTER_HZ, 'messinggitter');
      messinggitter.push({
        id: def.id, x: def.x, y: FLOOR_Y, z: def.z, yaw: 0, variant: def.variant,
        breite: 2 * GITTER_HX, tiefe: 2 * GITTER_HZ, hoehe: 3.5, oben: 3.5,
        sockelHoehe: GITTER_TOP, deckung: true,
        xMin: def.x - GITTER_HX, xMax: def.x + GITTER_HX,
        mesh: mesh,
      });
    }

    const tafelMesh = place(A.zahlentafel, 'zahlentafel', ZAHLENTAFEL.x, ZAHLENTAFEL.z, 0, { y: FLOOR_Y, variant: ZAHLENTAFEL.variant });
    const zahlentafel = {
      x: ZAHLENTAFEL.x, y: FLOOR_Y, z: ZAHLENTAFEL.z, yaw: 0, variant: ZAHLENTAFEL.variant,
      breite: ZAHLENTAFEL.breite, tiefe: ZAHLENTAFEL.tiefe, hoehe: ZAHLENTAFEL.hoehe,
      unten: ZAHLENTAFEL.unten, oben: ZAHLENTAFEL.oben, kollision: false,
      mesh: tafelMesh,
    };

    // =========================================================================
    // 7 · Schalterwände (4) im mittleren Korridor und Bankinseln (8)
    // =========================================================================
    const schalterwaende = [];
    for (const def of SCHALTERWAND_DEFS) {
      const mesh = place(A.schalterwand, 'schalterwand', def.x, def.z, 0, { y: FLOOR_Y, variant: def.variant });
      solidBox(def.x, def.z, SCHALTERWAND_HX, SCHALTERWAND_HZ, SCHALTERWAND_TOP, {
        yaw: 0, wall: true, walk: false, schalterwand: true, wandId: def.id, variant: def.variant,
      });
      obstacleBox(def.x, def.z, 0, SCHALTERWAND_HX, SCHALTERWAND_HZ, 'schalterwand');
      schalterwaende.push({
        id: def.id, x: def.x, y: FLOOR_Y, z: def.z, yaw: 0, variant: def.variant,
        breite: 2 * SCHALTERWAND_HX, tiefe: 2 * SCHALTERWAND_HZ, hoehe: SCHALTERWAND_TOP, oben: SCHALTERWAND_TOP,
        mesh: mesh,
      });
    }

    const bankinseln = [];
    for (const def of BANKINSEL_DEFS) {
      const mesh = place(A.bankinsel, 'bankinsel', def.x, def.z, 0, { y: FLOOR_Y, variant: def.variant });
      solidBox(def.x, def.z, INSEL_HX, INSEL_HZ, INSEL_TOP, {
        yaw: 0, bankinsel: true, inselId: def.id, variant: def.variant, cover: true, lowCover: true,
      });
      obstacleBox(def.x, def.z, 0, INSEL_HX, INSEL_HZ, 'bankinsel');
      bankinseln.push({
        id: def.id, x: def.x, y: FLOOR_Y, z: def.z, yaw: 0, variant: def.variant,
        laenge: 2 * INSEL_HX, breite: 2 * INSEL_HZ, hoehe: INSEL_TOP, oben: INSEL_TOP, deckung: true,
        mesh: mesh,
      });
    }

    // =========================================================================
    // 8 · Pfeilerpaare (4) bei (±26, ±18): Durchgang in x-Richtung
    // =========================================================================
    const pfeilerpaare = [];
    for (const def of PFEILERPAAR_DEFS) {
      const mesh = place(A.pfeilerpaar, 'pfeilerpaar', def.x, def.z, def.yaw, { y: FLOOR_Y, variant: def.variant, scale: [2, 1, 2] });
      const pfeilerZ = [];
      for (const lx of PAAR_PFEILER_LX) {
        const p = localPoint(def.x, def.z, def.yaw, lx, 0);
        pfeilerZ.push(p.z);
        solidLocalBox(def.x, def.z, def.yaw, lx, 0, PAAR_PFEILER_HX, PAAR_PFEILER_HZ, PAAR_HOEHE, {
          wall: true, walk: false, pfeilerpaar: true, paarId: def.id, variant: def.variant, pfeiler: lx < 0 ? 'links' : 'rechts',
        });
        obstacleBox(p.x, p.z, def.yaw, PAAR_PFEILER_HX, PAAR_PFEILER_HZ, 'pfeilerpaar');
      }
      pfeilerZ.sort(function (a, b) { return a - b; });
      pfeilerpaare.push({
        id: def.id, x: def.x, y: FLOOR_Y, z: def.z, yaw: def.yaw, variant: def.variant,
        breite: 10, tiefe: 4, hoehe: PAAR_HOEHE, oben: PAAR_HOEHE,
        oeffnungBreite: 5.2, oeffnungMitte: { x: def.x, z: def.z },
        pfeilerZ: pfeilerZ,                      // Welt-z der beiden Pfeiler (−21,8 / −14,2 bzw. +14,2 / +21,8)
        durchgang: 'x',                          // Durchgang entlang x
        mesh: mesh,
      });
    }

    // =========================================================================
    // 9 · Querpassagen (2) bei (0, 0, ∓44): Pfeiler + Überkopf-Träger
    // =========================================================================
    // Der Boden bleibt frei: nur Pfeiler (top 3,36) und Träger (bottom 3,36
    // bzw. 3,58) sind Solids. Unter den Trägern läuft man ebenerdig hindurch,
    // auch im Sprung (1,18 + 1,6 = 2,78 < 3,36).
    const querpassagen = [];
    for (const def of QUERPASSAGE_DEFS) {
      const mesh = place(A.querpassage, 'querpassage', 0, def.z, 0, { y: FLOOR_Y, variant: def.variant, scale: [2, 1, 2] });
      const pfeilerZ = [def.z - QUER_PIER_Z, def.z + QUER_PIER_Z];
      for (const pz of pfeilerZ) {
        for (const px of QUER_PIER_XS) {
          solidBox(px, pz, QUER_PIER_HX, QUER_PIER_HZ, QUER_PIER_TOP, {
            yaw: 0, wall: true, walk: false, querpassage: true, passageId: def.id, variant: def.variant, pfeiler: true,
          });
          obstacleBox(px, pz, 0, QUER_PIER_HX, QUER_PIER_HZ, 'querpassage-pfeiler');
        }
        solidBox(0, pz, QUER_LAENG_HX, QUER_LAENG_HZ, QUER_TOP, {
          yaw: 0, wall: true, walk: false, querpassage: true, passageId: def.id, variant: def.variant, traeger: true, laengstraeger: true,
          bottom: QUER_LAENG_BOTTOM,
        });
      }
      for (const px of QUER_PIER_XS) {
        solidBox(px, def.z, QUER_QUER_HX, QUER_QUER_HZ, QUER_TOP, {
          yaw: 0, wall: true, walk: false, querpassage: true, passageId: def.id, variant: def.variant, traeger: true, quertraeger: true,
          bottom: QUER_QUER_BOTTOM,
        });
      }
      querpassagen.push({
        id: def.id, variant: def.variant, x: 0, y: FLOOR_Y, z: def.z, yaw: 0,
        breite: QUER_LEN, tiefe: QUER_TIEFE, hoehe: QUER_TOP, oben: QUER_TOP,
        durchfahrtHoehe: QUER_PIER_TOP, durchfahrtBreite: QUER_LEN,
        pfeilerX: QUER_PIER_XS.slice(), pfeilerZ: pfeilerZ,
        laengstraeger: { bottom: QUER_LAENG_BOTTOM, top: QUER_TOP, z: pfeilerZ },
        quertraeger: { bottom: QUER_QUER_BOTTOM, top: QUER_TOP, x: QUER_PIER_XS.slice(), z: def.z },
        mesh: mesh,
      });
    }

    // =========================================================================
    // 10 · Seitengalerien (2) bei x = ±78 und Galerietreppen (4) bei (±80, 0, ∓30)
    // =========================================================================
    const galerien = [];
    for (const side of [-1, 1]) {
      const cx = side * GALERIE_X;
      const yaw = side < 0 ? 0 : Math.PI;
      const id = side < 0 ? 'west' : 'ost';
      const variant = side < 0 ? 'a' : 'b';
      const mesh = place(A.seitengalerie, 'seitengalerie', cx, 0, yaw, { y: FLOOR_Y, variant: variant, scale: [2, 1, 2] });

      // Deckplatte: oben y = 3, bottom 2,85 → darunter frei (auch im Sprung).
      solidLocalBox(cx, 0, yaw, 0, 0, GALERIE_HALF_X, GALERIE_HALF_Z, GALLERY_Y, {
        gallery: id, galleryDeck: true, bottom: GALERIE_DECK_BOTTOM,
      });
      // 6 Pfeiler unter dem Deck (top 2,62).
      for (const lx of GALERIE_PIER_LOCAL_X) {
        for (const lz of GALERIE_PIER_LOCAL_Z) {
          solidLocalBox(cx, 0, yaw, lx, lz, GALERIE_PIER_HX, GALERIE_PIER_HZ, GALERIE_PIER_TOP, {
            wall: true, walk: false, gallery: id, galleryPier: true,
          });
          obstacleLocalBox(cx, 0, yaw, lx, lz, GALERIE_PIER_HX, GALERIE_PIER_HZ, 'galerie-pfeiler');
        }
      }
      // Geländer und Brüstung: nur auf dem Deck wirksam (bottom 3,0 bzw. 4,10).
      for (const r of GALERIE_RAILS) {
        solidLocalBox(cx, 0, yaw, r.lx, r.lz, r.hx, r.hz, r.top, {
          wall: true, walk: false, gallery: id, galleryRail: true, geländer: r.name, bottom: r.bottom,
        });
      }

      const laufMin = side < 0 ? cx + GALERIE_LAUFBAND_LOCAL[0] : cx - GALERIE_LAUFBAND_LOCAL[1];
      const laufMax = side < 0 ? cx + GALERIE_LAUFBAND_LOCAL[1] : cx - GALERIE_LAUFBAND_LOCAL[0];
      galerien.push({
        id: id, variant: variant, x: cx, y: FLOOR_Y, z: 0, yaw: yaw,
        laenge: 2 * GALERIE_HALF_Z, breite: 2 * GALERIE_HALF_X, hoehe: 4.2,
        laufebene: GALLERY_Y, oben: 4.2, unten: 2.62, unterfuehrung: GALERIE_DECK_BOTTOM,
        laufband: { xMin: Math.min(laufMin, laufMax), xMax: Math.max(laufMin, laufMax), breite: 4.32, mitteX: (laufMin + laufMax) / 2 },
        brueatung: {
          x: side * (GALERIE_X - 6.64), zMin: -15, zMax: 15,
          unten: GALLERY_Y, oben: GALERIE_BRUESTUNG_TOP, blickdicht: true,
        },
        gelaenderOben: GALERIE_RAIL_TOP,
        treppen: [],
        mesh: mesh,
      });
    }

    const treppen = [];
    for (const def of TREPPEN_DEFS) {
      const mesh = place(A.galerietreppe, 'galerietreppe', def.x, def.z, def.yaw, { y: FLOOR_Y, variant: def.variant, scale: [2, 1, 2] });
      solidRamp(def.x, def.z, TREPPE_Y0, def.yaw, 0, TREPPE_SLOPE, TREPPE_HX, TREPPE_HZ, {
        ramp: true, galleryStair: true, stairId: def.id, galerie: def.galerie, seite: def.seite,
      });
      obstacleBox(def.x, def.z, def.yaw, TREPPE_HX, TREPPE_HZ, 'galerie-treppe');
      treppen.push({
        id: def.id, galerie: def.galerie, seite: def.seite, variant: def.variant,
        x: def.x, y: FLOOR_Y, z: def.z, yaw: def.yaw,
        breite: 2 * TREPPE_HX, tiefe: 2 * TREPPE_HZ, hoehe: GALLERY_Y,
        fussX: def.x, fussZ: def.fussZ, fussY: FLOOR_Y,
        obenX: def.x, obenZ: def.obenZ, obenY: GALLERY_Y,
        hx: TREPPE_HX, hz: TREPPE_HZ, y0: TREPPE_Y0, slopeX: 0, slopeZ: TREPPE_SLOPE,
        mesh: mesh,
      });
      const g = galerien[def.galerie === 'west' ? 0 : 1];
      if (g) g.treppen.push(def.id);
    }
    for (const g of galerien) g.treppen.sort();

    // =========================================================================
    // 10b · Set-Dressing: Tresortüren, Marmorbüsten, Stehleuchten,
    //       Palmkübel, Standuhren, Schirmständer + Staub-Motes
    // =========================================================================
    // 70/30-Staffelung: Büsten/Standuhren an den ruhigen Rändern (Rahmen),
    // Stehleuchten/Palmkübel als feine Begleitung der Hauptachse. Die
    // Sichtachsen Foyer→Station (x = 0 bei z ±60…0) und die Galerien bleiben
    // komplett frei. Spiegelbildlich zu beiden Achsen.

    // --- Tresortüren (4×) an Nord-/Südwand: Hero-Buchenden der Tiefenachse --
    const TRESORTUER_DEFS = [
      { x: -78, z: -69.4, yaw: 0, variant: 'a' },
      { x: 78, z: -69.4, yaw: 0, variant: 'b' },
      { x: -78, z: 69.4, yaw: Math.PI, variant: 'b' },
      { x: 78, z: 69.4, yaw: Math.PI, variant: 'a' },
    ];
    const tresortueren = [];
    for (const def of TRESORTUER_DEFS) {
      const g = place(A.tresortuer, 'tresortuer', def.x, def.z, def.yaw, { y: FLOOR_Y, variant: def.variant });
      g.userData.collidable = false;
      solidBox(def.x, def.z, 2.2, 0.35, FLOOR_Y + 5.0, { yaw: 0, wall: true, walk: false, deco: 'tresortuer' });
      obstacleBox(def.x, def.z, 0, 2.2, 0.35, 'deko');
      tresortueren.push({ x: def.x, z: def.z, mesh: g });
    }

    // --- Marmorbüsten (8×): Paare an Querpassagen und Randzonen --------------
    const BUESTE_DEFS = [
      { x: 60, z: 36 }, { x: -60, z: 36 }, { x: 60, z: -36 }, { x: -60, z: -36 },
      { x: 36, z: 52 }, { x: -36, z: 52 }, { x: 36, z: -52 }, { x: -36, z: -52 },
    ];
    const buesten = [];
    for (let i = 0; i < BUESTE_DEFS.length; i++) {
      const d = BUESTE_DEFS[i];
      place(A.marmorbueste, 'marmorbueste', d.x, d.z, i * Math.PI / 8, { y: FLOOR_Y, variant: i % 2 ? 'b' : 'a' });
      solidBox(d.x, d.z, 0.45, 0.45, FLOOR_Y + 1.55, { yaw: 0, wall: true, walk: false, lowCover: true, deco: 'marmorbueste' });
      obstacleBox(d.x, d.z, 0, 0.45, 0.45, 'deko');
      buesten.push({ x: d.x, z: d.z });
    }

    // --- Stehleuchten (8×) entlang der Hauptachse, schlank und frei ----------
    const STEHLEUCHTE_DEFS = [
      { x: 14, z: 9 }, { x: -14, z: 9 }, { x: 14, z: -9 }, { x: -14, z: -9 },
      { x: 14, z: 25 }, { x: -14, z: 25 }, { x: 14, z: -25 }, { x: -14, z: -25 },
    ];
    for (let i = 0; i < STEHLEUCHTE_DEFS.length; i++) {
      const d = STEHLEUCHTE_DEFS[i];
      const g = place(A.stehleuchte, 'stehleuchte', d.x, d.z, i * Math.PI / 12, { y: FLOOR_Y, variant: i % 2 ? 'b' : 'a' });
      g.userData.collidable = false;
    }

    // --- Palmkübel (4×) flankieren die Pfeilerpaare ---------------------------
    const PALM_DEFS = [
      { x: 26, z: 27 }, { x: -26, z: 27 }, { x: 26, z: -27 }, { x: -26, z: -27 },
    ];
    for (let i = 0; i < PALM_DEFS.length; i++) {
      const d = PALM_DEFS[i];
      place(A.palmkube, 'palmkube', d.x, d.z, i * Math.PI / 6, { y: FLOOR_Y, variant: i % 2 ? 'b' : 'a' });
      solidBox(d.x, d.z, 0.55, 0.55, FLOOR_Y + 0.95, { yaw: 0, wall: true, walk: false, lowCover: true, deco: 'palmkube' });
      obstacleBox(d.x, d.z, 0, 0.55, 0.55, 'deko');
    }

    // --- Standuhren (4×) an den ruhigen Randzonen -----------------------------
    const UHR_DEFS = [
      { x: 60, z: 52 }, { x: -60, z: 52 }, { x: 60, z: -52 }, { x: -60, z: -52 },
    ];
    for (let i = 0; i < UHR_DEFS.length; i++) {
      const d = UHR_DEFS[i];
      const yaw = d.z < 0 ? 0 : Math.PI; // Zifferblatt zur Karte
      place(A.standuhr, 'standuhr', d.x, d.z, yaw, { y: FLOOR_Y, variant: i % 2 ? 'b' : 'a' });
      solidBox(d.x, d.z, 0.45, 0.3, FLOOR_Y + 2.55, { yaw: 0, wall: true, walk: false, deco: 'standuhr' });
      obstacleBox(d.x, d.z, 0, 0.45, 0.3, 'deko');
    }

    // --- Schirmständer (4×) in den Randzonen der Halle ------------------------
    const SCHIRM_DEFS = [
      { x: 16, z: 34 }, { x: -16, z: 34 }, { x: 16, z: -34 }, { x: -16, z: -34 },
    ];
    for (let i = 0; i < SCHIRM_DEFS.length; i++) {
      const d = SCHIRM_DEFS[i];
      const g = place(A.schirmstaender, 'schirmstaender', d.x, d.z, i * 0.7, { y: FLOOR_Y, variant: i % 2 ? 'b' : 'a' });
      g.userData.collidable = false;
    }

    // --- Staub-Motes (~140 Punkte, warm, additiv, sehr dezent) ---------------
    // Schwebender Staub in den Lichtsäulen der Halle: Atmosphäre ohne neue
    // Lichter. noBake + keep, damit das Backen sie nicht entfernt.
    const motesGroup = new T.Group();
    motesGroup.name = 'Siegelbank_Staub';
    motesGroup.userData.noBake = true;
    const MOTES_N = 140;
    const motesGeo = new T.BufferGeometry();
    const motesPos = new Float32Array(MOTES_N * 3);
    for (let i = 0; i < MOTES_N; i++) {
      motesPos[i * 3] = (Math.random() - 0.5) * 130;
      motesPos[i * 3 + 1] = 0.6 + Math.random() * 6.5;
      motesPos[i * 3 + 2] = (Math.random() - 0.5) * 95;
    }
    motesGeo.setAttribute('position', new T.BufferAttribute(motesPos, 3));
    const motesCanvas = document.createElement('canvas');
    motesCanvas.width = 32; motesCanvas.height = 32;
    const mctx = motesCanvas.getContext('2d');
    const mgrad = mctx.createRadialGradient(16, 16, 0, 16, 16, 16);
    mgrad.addColorStop(0, 'rgba(255,240,210,1)');
    mgrad.addColorStop(0.4, 'rgba(240,226,192,0.5)');
    mgrad.addColorStop(1, 'rgba(240,226,192,0)');
    mctx.fillStyle = mgrad;
    mctx.fillRect(0, 0, 32, 32);
    const motesTex = new T.CanvasTexture(motesCanvas);
    const motesMat = new T.PointsMaterial({
      color: 0xf0e2c0, size: 0.2, map: motesTex, transparent: true, opacity: 0.4,
      blending: T.AdditiveBlending, depthWrite: false, fog: false, sizeAttenuation: true,
    });
    motesMat.name = 'Siegelbank_Staub';
    const staub = new T.Points(motesGeo, motesMat);
    staub.name = 'Staubmotes';
    motesGroup.add(staub);
    root.add(motesGroup);
    keepGroups.push(motesGroup);

    // =========================================================================
    // 11 · Licht, Sockel, Backen, Himmel/Dunst, Rim
    // =========================================================================
    const lightHolder = new T.Group();
    lightHolder.name = 'Siegelbank14_Lichter';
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

    // Dunkelwarmer Sockel unter dem Fundament (Kulisse, ohne Kollision).
    const baseMat = new T.MeshStandardMaterial({ color: 0x6e5f4d, roughness: 1.0, metalness: 0.0 });
    baseMat.name = 'Siegelbank_Sockel';
    const base = new T.Mesh(new T.PlaneGeometry(320, 320), baseMat);
    base.name = 'Siegelbank14_Sockel';
    base.rotation.x = -Math.PI / 2;
    base.position.y = -1.02;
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
      if (window.console) console.warn('[Siegelbank] Statisches Backen übersprungen:', err);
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

    // Warme, staubige Bankschalterluft.
    try {
      scene.background = new T.Color(SKY_COLOR);
      scene.fog = new T.FogExp2(SKY_COLOR, FOG_DENSITY);
    } catch (_) { /* Hintergrund ist optional */ }

    // Warmer Messing-Rim für alle Standard-Materialien der Szene.
    if (window.GCAtmos) {
      try {
        window.GCAtmos.setRimColor(RIM.color, RIM.intensity, RIM.power, T);
        window.GCAtmos.applyRimToScene(scene);
        window.GCAtmos.autoAttach(scene, 2500);
      } catch (e) { console.warn('[Siegelbank] Rim fehlgeschlagen:', e); }
    }

    // Fundament durchgehend y = 0. Galerien (y = 3) und Treppen liegen als
    // begehbare Solids darüber (supportAt in game.js); heightAt bleibt eben.
    function heightAt(x, z) { return FLOOR_Y; }

    // Ambient-Timer für den Uhrtakt der Bank (siehe update()).
    let taktTimer = 2;

    function update(dt, elapsed) {
      const t = elapsed || 0;
      for (let i = 0; i < lichter.length; i++) {
        const L = lichter[i];
        L.light.intensity = L.base + L.amp * Math.sin(t * L.speed + L.phase);
      }

      // Staub-Motes: langsames Schweben in den Lichtsäulen.
      if (staub && staub.geometry && staub.geometry.attributes.position) {
        const arr = staub.geometry.attributes.position.array;
        for (let i = 0; i < arr.length; i += 3) {
          arr[i] += Math.sin(t * 0.3 + i) * 0.003;
          arr[i + 1] += Math.sin(t * 0.42 + i * 0.6) * 0.0022;
        }
        staub.geometry.attributes.position.needsUpdate = true;
        staub.rotation.y = t * 0.006;
      }

      // Dezenter Ambient: Uhrtakt der Bank (~alle 5 s).
      taktTimer += (dt || 0.016);
      if (taktTimer >= 5) {
        taktTimer = 0;
        try {
          if (window.GC && window.GC.Sound) window.GC.Sound.play('takt', 0.05);
        } catch (_) { /* Ambient ist optional */ }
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
      // Modus Tresorfolge: Stationen, Sequenz-Controller, Ablauftafeln, Regeln.
      siegelstationen: siegelstationen,
      sequenzController: sequenzController,
      tresorfolge: sequenzController,
      erstelleSequenzController: erstelleSequenzController,
      erstelleTresorfolge: erstelleSequenzController,
      ablauftafeln: ablauftafeln,
      setAblauf: setAblauf,
      getAblauf: getAblauf,
      tresorfolgeRegeln: TRESORFOLGE_REGELN,
      siegelbankRegeln: TRESORFOLGE_REGELN,
      // Baustein-Daten für Tests und Übersicht.
      fundament: fundament,
      randwaende: randwaende,
      spawnfoyers: spawnfoyers,
      spawnpunkte: spawnpunkte,
      stempeluhr: stempeluhr,
      messinggitter: messinggitter,
      zahlentafel: zahlentafel,
      schalterwaende: schalterwaende,
      bankinseln: bankinseln,
      pfeilerpaare: pfeilerpaare,
      querpassagen: querpassagen,
      galerien: galerien,
      treppen: treppen,
      tresortueren: tresortueren,
      buesten: buesten,
      // Karten-Kennung für Menü/Lobby (Level 14).
      id: MAP_ID,
      mapId: MAP_ID,
      name: LOBBY_ENTRY.subtitle,
      title: LOBBY_ENTRY.title,
      level: LEVEL,
      lobbyEntry: LOBBY_ENTRY,
    };
  }

  window.Siegelbank = {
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
    STATION_DEFS: STATION_DEFS,
    FOYER_DEFS: FOYER_DEFS,
    ABLAUFTAFEL_DEFS: ABLAUFTAFEL_DEFS,
    GITTER_DEFS: GITTER_DEFS,
    SCHALTERWAND_DEFS: SCHALTERWAND_DEFS,
    PFEILERPAAR_DEFS: PFEILERPAAR_DEFS,
    BANKINSEL_DEFS: BANKINSEL_DEFS,
    QUERPASSAGE_DEFS: QUERPASSAGE_DEFS,
    TREPPEN_DEFS: TREPPEN_DEFS,
    FOLGEN: FOLGEN,
    TRESORFOLGE_REGELN: TRESORFOLGE_REGELN,
    SIEGELBANK_REGELN: TRESORFOLGE_REGELN,
    CONFIRM_SECONDS: CONFIRM_SECONDS,
    MATCH_SECONDS: MATCH_SECONDS,
    WIN_SCORE: WIN_SCORE,
    RESPAWN_SECONDS: RESPAWN_SECONDS,
    GALLERY_Y: GALLERY_Y,
    WALL_X: WALL_X,
    WALL_Z: WALL_Z,
    WALL_INNER_X: WALL_INNER_X,
    WALL_INNER_Z: WALL_INNER_Z,
    GALERIE_X: GALERIE_X,
    RIM: RIM,
    SKY_COLOR: SKY_COLOR,
    FOG_DENSITY: FOG_DENSITY,
  };

  // Rim-Ton dieser Seite auf warmes Messing-Pergament setzen, sobald sie als
  // Siegelbank lädt (?map=siegelbank) – wie schneekehre.js: siegelbank.js wird
  // immer geladen, daher hier die URL-Prüfung; die Szene kommt aus game.js
  // (window.MoonGame.scene) und wird kurz gepollt.
  (function () {
    if (!/([?&])map=siegelbank\b/i.test(location.search)) return;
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
