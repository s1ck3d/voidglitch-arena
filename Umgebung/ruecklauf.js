// Rücklauf – Die Gepäckhalle – Level 16, Weichenduell, URL ?map=ruecklauf –
// Karten-Builder.
//
// Vertrag wie Umgebung/freifahrt.js (window.Freifahrt.build) bzw.
// Umgebung/meridian.js (window.Meridian.build):
//   window.Ruecklauf.build(T, scene, assets) -> {
//     group, items, obstacles, solids, ladders, playerRadius, update,
//     heightAt, bounds, spawns,
//     sortierweichen, bedienpulte, auslaufbaender, rueckgabemulden,
//     fundtafel, mulden, pulte, weichen,
//     setWeiche, getWeichen, setPult, getPulte, pulsMulde,
//     setFundtafel, getFundtafel, ruecklaufRegeln (alias weichenduellRegeln),
//     Baustein-Daten: hallenboden, hallenschale, startbuchten, blickblenden,
//       seitengaenge, quergaenge, sortierweichen, bedienpulte, auslaufbaender,
//       rueckgabemulden, gepaeckstapel, wartungssteg, stegtreppen, fundtafel,
//       spawnpunkte, teams, lichter,
//     id, mapId, name, title, level, lobbyEntry
//   }
//
// Die Modus-Spiellogik des Weichenduells (Takt 16 s, Pulte öffnen 6 s vorher,
// 2 s ununterbrochene Bedienung verriegelt die Weiche, Konflikt = beide Pulte
// gleichzeitig → keine Haltezeit, 3 Punkte je Takt, Sieg ab 31 Punkten mit
// Führung, sonst nach 6 min höherer Stand, Verlängerung bei Gleichstand, 5 s
// Respawn in der eigenen Startbucht) steckt NICHT in game.js. Der Builder
// liefert die drei Sortierweichen (frisch aus der Fabrik: setRoute/getRoute/
// setLandmark/getLandmark/getRoutePath/placeLuggage), die sechs Bedienpulte
// (frisch: setState), die sechs Auslaufbänder (frisch: setBeltTravel/
// getCargoPosition), die sechs Rückgabemulden (frisch: pulse/update), die
// Fundtafel (frisch: setDisplay/dispose), das Regelwerk als reine Daten
// (ruecklaufRegeln) und die vorhandenen Steuerfunktionen als Helfer:
// setWeiche/getWeichen, setPult/getPulte, pulsMulde, setFundtafel/getFundtafel.
//
// Achsen: Konzept x → Spiel x, Konzept z → Spiel z, Konzept y → Spiel y.
// Nord = −z, Süd = +z, West = −x, Ost = +x. Halle 216 × 12 × 168 m (auf dem
// doppelten Grundriss von 108 × 84 m: alle horizontalen Maße ×2, Höhen
// unverändert): x −108…+108, z −84…+84; Innenmaße 215 × 167 m (Wandstärke
// 0,5, Dach 0,45), Hallenboden durchgehend y = 0 (Oberkante 0, Unterkante
// −1). Begehbare Höhen 0 (Boden), 0,4…4,0 (Stegtreppen, stufenlose
// Kollisionsrampe) und 4,0 (Wartungssteg). Höchste Landmarke 12 m
// (Hallenschale). Die Geometrie ist spiegelsymmetrisch zu x = 0: (x, z) → (−x, z).
//
// Die 14 Bausteine liegen in Models/js/ruecklauf/ und kommen über das klassische
// Bündel Umgebung/assets/ruecklauf-assets.bundle.js als window.RUECKLAUF_ASSETS
// (Ursprung unten mittig, y = 0 = Modellstandfläche; Ausnahmen: Hallenschale —
// Halle um (0, 0), Innenfläche x ±53,5 / z ±41,5, Decke y = 11,55 (Modulmaß
// 108 × 84, hier als Gruppe [2, 1, 2] skaliert); Seitengang — setzt seine
// Position (±60, 0, 0) selbst; Stegtreppe — Variante b dreht das Modell um
// 180° (Aufstieg nach −Z); Fundtafel — Ursprung in Gehäusemitte,
// Standardposition (0, 8, 0), Leseseiten Nord/Süd; Bedienpult — Variante a
// Bedienseite −X, Variante b +X; Auslaufband — Variante a Richtung −X,
// Variante b +X; Rückgabemulde — Variante a Einlauf +X, Variante b −X).
// Alle Module werden als Gruppe horizontal verdoppelt ([2, 1, 2]); die
// Bausteindaten im Builder rechnen die Modul-Positionen und -Maße selbst auf
// die doppelte Weltgröße um.
//
// Layout (Konzept/Level16-Rücklauf-Die-Gepäckhalle-Konzept.md):
//   Halle      1 Hallenboden 216 × 168 × 1 (Oberkante y = 0), 1 Hallenschale
//              216 × 12 × 168 (Wände 0,5 m, Dach 0,45 m, Oberlichter), rein
//              visuell; 4 Rand-Solids an den Innenflächen (x = ±107,5,
//              z = ±83,5, top 11,55).
//   Buchten    2 Startbuchten 24 × 3,5 × 64 bei (∓96, 0, 0), Varianten a West/
//              Saphir #3562FF Raute, b Ost/Safran #FFBD38 Dreieck; je 10
//              Modul-Collider (8 Wände + 2 Stürze als Überkopf-Solid bottom
//              2,9, top 3,5); 6 Spawn-Anker je Bucht (x = ∓98, z = −24, −14,
//              −4, +4, +14, +24) → 12 Spawns a–f West / g–l Ost; zwei versetzte
//              Ausgänge Nord (z = −18, x = ∓84,4) und Süd (z = +16, x = ∓86,4)
//              mit 8 m lichter Breite und 2,9 m lichter Höhe in den eigenen
//              Seitengang; Blick in die Halle (yaw ±90°).
//   Blenden    2 Blickblenden 6 × 3 × 32 bei (∓81, 0, −1), yaw 0,
//              zwischen den beiden Ausgängen (Mitte zwischen z = −18 und +16),
//              direkt vor der Buchtfront (x = ∓84…∓78); schirmen die Spawns
//              gegen Sichtachsen aus den Quergängen ab (Süd-Ausgang bleibt
//              5 m frei, Nord-Ausgang 5 m frei).
//   Gänge      2 Seitengänge 20 × 0,15 × 136 bei X = ∓60, Z = 0 (rein visuell);
//              4 Quergänge 120 × 0,15 × 12 bei Z = −72, −24, +24, +72 (Varianten
//              a–d, rein visuell, ≥ 4 m freie Laufbreite).
//   Stationen  3 Sortierweichen 28 × 2,4 × 20 bei (0, 0, −48 | 0 | +48),
//              Varianten a Nord (Kompassrose), b Mitte (Rollbanduhr), c Süd
//              (Kofferanhänger). Solids je Station: Querarm x ±14, z ±2,4 (top
//              1,05), Längsarm x ±2,4, z −10…+10 (top 1,05), Rücklaufportal
//              z +9,28 (top 1,815), Landmarkenträger (6,96, −5,12) 3,06 × 1,42
//              (top 2,4), Signalpfosten (−6,96, −5,12) 1,40 × 1,14 (top 2,1).
//              Je Station: 1 Auslaufband West (a, x = −24) und Ost (b, x = +24),
//              20 × 1 × 4,8, top 1,0 (bewegen keine Spielfiguren); 1 Rückgabe-
//              mulde West (a, x = −38) und Ost (b, x = +38), 8 × 2 × 6, top 2,0;
//              2 Bedienpulte 4 × 1,2 × 3,2 auf der Südseite bei (∓6,4, 0,
//              z + 12,4), West a (Bedienseite −X), Ost b (+X), top 1,2;
//              4 Gepäckstapel 6 × 1,6 × 4,4 an den Stationszugängen bei
//              (∓27, 0, z ∓ 9,5), West a / Ost b (gespiegelt), top 1,6,
//              begehbar (walk:true; Boost-Sprung vom Boden reicht hinauf).
//   Steg       1 Wartungssteg 8 × 0,6 × 116 über der Mittelachse (0, 0, 0),
//              Lauffläche y = +4, Unterkante 3,4 (Überkopf-Solid), 8 Stützen
//              bei (±3,24, z ∈ {−34, −14, +14, +34}), außerhalb der Stations-
//              durchgänge (Kollisionsboxen aus dem Modul: Lauffläche + je
//              Stützenfuß/Stütze/Kopf); 2 Stegtreppen 8 × 4 × 20 bei (0, 0, −68) [a, Aufstieg
//              nach +Z] und (0, 0, +68) [b, Aufstieg nach −Z], Kollisionsrampe
//              y 0 → 4 (Steigung ±0,2 entlang Z, hx 4, hz 10).
//   Tafel      1 Fundtafel 16 × 2,5 × 1 doppelseitig bei (0, 8, 0) über
//              Station Mitte, Anzeigen nach Norden und Süden.
(function (window) {
  'use strict';

  const BOUNDS = { minX: -108, maxX: 108, minZ: -84, maxZ: 84 };
  const MAP_ID = 'ruecklauf';
  const LEVEL = 16;
  const PLAYER_RADIUS = 0.45;
  const FLOOR_Y = 0;
  const HPI = Math.PI / 2;

  // Halle: Außenmaß 216 × 12 × 168, Wände 0,5, Dach 0,45.
  const RAUM_BREITE = 216, RAUM_HOEHE = 12, RAUM_TIEFE = 168;
  const WAND_DICKE = 0.5, DACH_DICKE = 0.45;
  const HALB_X = RAUM_BREITE / 2, HALB_Z = RAUM_TIEFE / 2;      // 108 / 84
  const INNEN_X = HALB_X - WAND_DICKE, INNEN_Z = HALB_Z - WAND_DICKE; // 107,5 / 83,5
  const DECKE_Y = RAUM_HOEHE - DACH_DICKE;                      // 11,55

  // Weichenduell: Takt 16 s, Vorlauf 6 s, 2 s Haltezeit, 6 min, Sieg ab 31.
  const TAKT_SECONDS = 16;
  const VORLAUF_SECONDS = 6;
  const HALTE_SECONDS = 2;
  const SPIELZEIT_SECONDS = 360;
  const PUNKTE_ZUM_SIEG = 31;
  const PUNKTE_PRO_TAKT = 3;
  const RESPAWN_SECONDS = 5;
  const TEAM_MIN = 4, TEAM_MAX = 6;
  const SPAWNS_PRO_TEAM = 6;

  // Stationen: Nord a Kompassrose, Mitte b Rollbanduhr, Süd c Kofferanhänger.
  // Schlüssel wie im Modul (LANDMARK_NAMES: a/b/c) und Klartext-Bezeichnung.
  const STATION_Z = [-48, 0, 48];
  const STATION_DEFS = [
    { id: 'nord', index: 0, variant: 'a', landmark: 'kompassrose', landmarkName: 'Kompassrose', landmarkLabel: 'Nord – Kompassrose', z: STATION_Z[0] },
    { id: 'mitte', index: 1, variant: 'b', landmark: 'rollbanduhr', landmarkName: 'Rollbanduhr', landmarkLabel: 'Mitte – Rollbanduhr', z: STATION_Z[1] },
    { id: 'sued', index: 2, variant: 'c', landmark: 'kofferanhaenger', landmarkName: 'Kofferanhänger', landmarkLabel: 'Süd – Kofferanhänger', z: STATION_Z[2] },
  ];

  // Sortierweiche 28 × 2,4 × 20: Querarm (Ausläufe West/Ost) und Längsarm
  // (Zuführung bei z = −10, Neutralrücklauf bei z = +10), lokaler Ursprung.
  const WEICHE_BREITE = 28, WEICHE_TIEFE = 20, WEICHE_HOEHE = 2.4;
  const WEICHE_ARM_HX = 14, WEICHE_ARM_HZ = 2.4;     // Querarm x −14…14, z ±2,4
  const WEICHE_LANG_HX = 2.4, WEICHE_LANG_HZ = 10;   // Längsarm x ±2,4, z −10…10
  const WEICHE_TOP = 1.05;                           // Förderrollen + Führung
  const PORTAL_Z = 9.28, PORTAL_HZ = 0.72, PORTAL_TOP = 1.815;
  const LANDMARK_X = 6.96, LANDMARK_Z = -5.12, LANDMARK_HX = 1.53, LANDMARK_HZ = 0.71, LANDMARK_TOP = 2.4;
  const SIGNAL_X = -6.96, SIGNAL_HX = 0.7, SIGNAL_HZ = 0.57, SIGNAL_TOP = 2.1;

  // Auslaufbänder 20 × 1 × 4,8: West a bei x = −24 (Richtung −X), Ost b +24.
  const BELT_X = 24, BELT_BREITE = 20, BELT_TIEFE = 4.8, BELT_HOEHE = 1;
  const BELT_HX = BELT_BREITE / 2, BELT_HZ = BELT_TIEFE / 2, BELT_TOP = 1.0;
  const BELT_SPEED = 1.2;                            // m/s, nur Bandstreifen-Optik
  // Rückgabemulden 8 × 2 × 6: West a bei x = −38 (Einlauf +X), Ost b +38.
  const MULDE_X = 38, MULDE_BREITE = 8, MULDE_HOEHE = 2, MULDE_TIEFE = 6;
  const MULDE_HX = MULDE_BREITE / 2, MULDE_HZ = MULDE_TIEFE / 2, MULDE_TOP = 2.0;
  // Bedienpulte 4 × 1,2 × 3,2 auf der Südseite der Weiche (z + 12,4).
  const PULT_BREITE = 4, PULT_HOEHE = 1.2, PULT_TIEFE = 3.2;
  const PULT_X = 6.4, PULT_Z_OFFSET = 12.4;
  const PULT_HX = PULT_BREITE / 2, PULT_HZ = PULT_TIEFE / 2, PULT_TOP = 1.2;
  // Gepäckstapel 6 × 1,6 × 4,4, gespiegelt an den Stationszugängen.
  const STAPEL_BREITE = 6, STAPEL_HOEHE = 1.6, STAPEL_TIEFE = 4.4;
  const STAPEL_X = 27, STAPEL_Z_OFFSET = 9.5;
  const STAPEL_HX = STAPEL_BREITE / 2, STAPEL_HZ = STAPEL_TIEFE / 2, STAPEL_TOP = STAPEL_HOEHE;

  // Startbuchten 24 × 3,5 × 64 bei (∓96, 0, 0), Spiegelung an x = 0.
  const BUCHT_X = 96, BUCHT_BREITE = 24, BUCHT_HOEHE = 3.5, BUCHT_TIEFE = 64;
  const BUCHT_DEFS = [
    { id: 'west', variant: 'a', seite: 'west', team: 'saphir', teamName: 'Saphir', symbol: 'diamond', color: '#3562FF', x: -BUCHT_X, z: 0 },
    { id: 'ost', variant: 'b', seite: 'ost', team: 'safran', teamName: 'Safran', symbol: 'triangle', color: '#FFBD38', x: BUCHT_X, z: 0 },
  ];
  const SPAWN_MARKER = ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h', 'i', 'j', 'k', 'l'];
  const SPAWN_Z = [-24, -14, -4, 4, 14, 24];

  // Blickblenden 6 × 3 × 32: Mitte der beiden Ausgänge (z = −18 und +16 → −1),
  // direkt vor der Buchtfront (x = ∓84…∓78).
  const BLENDE_BREITE = 6, BLENDE_TIEFE = 32, BLENDE_HOEHE = 3;
  const BLENDE_X = 81, BLENDE_Z = -1;
  const BLENDE_HX = BLENDE_BREITE / 2, BLENDE_HZ = BLENDE_TIEFE / 2, BLENDE_TOP = 3.0;
  const BLENDE_DEFS = [
    { id: 'west', seite: 'west', variant: 'a', x: -BLENDE_X, z: BLENDE_Z },
    { id: 'ost', seite: 'ost', variant: 'b', x: BLENDE_X, z: BLENDE_Z },
  ];

  // Seitengänge 20 × 0,15 × 136 bei X = ∓60; Quergänge 120 × 0,15 × 12 bei Z = ∓72/±24.
  const SEITENGANG_X = 60, SEITENGANG_BREITE = 20, SEITENGANG_TIEFE = 136;
  const SEITENGANG_DEFS = [
    { id: 'west', seite: 'west', variant: 'a', x: -SEITENGANG_X, z: 0 },
    { id: 'ost', seite: 'ost', variant: 'b', x: SEITENGANG_X, z: 0 },
  ];
  const QUERGANG_BREITE = 120, QUERGANG_TIEFE = 12;
  const QUERGANG_Z = [-72, -24, 24, 72];
  const QUERGANG_DEFS = QUERGANG_Z.map(function (z, i) {
    return { id: 'quer-' + (i + 1), index: i, variant: 'abcd'[i], x: 0, z: z };
  });

  // Wartungssteg 8 × 0,6 × 116 (Lauffläche y = +4, Unterkante 3,4), 8 Stützen (4 Z-Paare).
  const STEG_BREITE = 8, STEG_HOEHE = 0.6, STEG_LAENGE = 116;
  const STEG_Y = 4, STEG_BOTTOM = 3.4;
  const STEG_HX = STEG_BREITE / 2, STEG_HZ = STEG_LAENGE / 2;
  const STUETZEN_X = 3.24, STUETZEN_Z = [-34, -14, 14, 34];
  const STUETZE_HX = 0.56, STUETZE_HZ = 0.56;
  // Stegtreppen 8 × 4 × 20: Nord bei Z = −68 (a, Aufstieg +Z), Süd bei +68 (b, −Z).
  const TREPPE_BREITE = 8, TREPPE_HOEHE = 4, TREPPE_LAENGE = 20;
  const TREPPE_HX = TREPPE_BREITE / 2, TREPPE_HZ = TREPPE_LAENGE / 2;
  const TREPPE_SLOPE = TREPPE_HOEHE / TREPPE_LAENGE;          // 0,2
  const TREPPE_Y0 = TREPPE_HOEHE / 2;                         // 2,0
  const TREPPE_DEFS = [
    { id: 'nord', variant: 'a', seite: 'nord', x: 0, z: -68, yaw: 0, slopeZ: TREPPE_SLOPE, fussZ: -78, kroneZ: -58 },
    { id: 'sued', variant: 'b', seite: 'sued', x: 0, z: 68, yaw: 0, slopeZ: -TREPPE_SLOPE, fussZ: 78, kroneZ: 58 },
  ];

  // Fundtafel 16 × 2,5 × 1, doppelseitig über Station Mitte.
  const TAFEL_BREITE = 16, TAFEL_HOEHE = 2.5, TAFEL_TIEFE = 1;
  const TAFEL_X = 0, TAFEL_Y = 8, TAFEL_Z = 0;

  // Hallenlicht: kühles Tageslicht durch die Oberlichter, warmer Boden.
  const RIM = { color: 0xcfe9f0, intensity: 0.26, power: 3.0 };
  const SKY_COLOR = 0x14222a;
  const FOG_DENSITY = 0.0030;

  // Punktlichter: drei Stationen, Fundtafel, zwei Startbuchten, zwei Seitengänge
  // (Atmen in update); Positionen und Reichweiten auf dem doppelten Grundriss.
  const LICHT_DEFS = [
    { name: 'Ruecklauf_Licht_Station_Nord', color: 0xd9eef2, base: 9, amp: 0.7, speed: 1.0, phase: 0.2, distance: 44, x: 0, y: 6.4, z: -48 },
    { name: 'Ruecklauf_Licht_Station_Mitte', color: 0xd9eef2, base: 9, amp: 0.7, speed: 1.0, phase: 1.4, distance: 44, x: 0, y: 5.0, z: 0 },
    { name: 'Ruecklauf_Licht_Station_Sued', color: 0xd9eef2, base: 9, amp: 0.7, speed: 1.0, phase: 2.6, distance: 44, x: 0, y: 6.4, z: 48 },
    { name: 'Ruecklauf_Licht_Fundtafel', color: 0xeaf4ff, base: 6, amp: 0.5, speed: 1.2, phase: 0.8, distance: 32, x: 0, y: 10.0, z: 0 },
    { name: 'Ruecklauf_Licht_Startbucht_West', color: 0x7d9bff, base: 5, amp: 0.5, speed: 0.8, phase: 0.5, distance: 40, x: -92, y: 4.6, z: 0 },
    { name: 'Ruecklauf_Licht_Startbucht_Ost', color: 0xffc65a, base: 5, amp: 0.5, speed: 0.8, phase: 1.9, distance: 40, x: 92, y: 4.6, z: 0 },
    { name: 'Ruecklauf_Licht_Seitengang_West', color: 0xbfe0ea, base: 6, amp: 0.6, speed: 0.9, phase: 1.1, distance: 48, x: -60, y: 7.5, z: 0 },
    { name: 'Ruecklauf_Licht_Seitengang_Ost', color: 0xbfe0ea, base: 6, amp: 0.6, speed: 0.9, phase: 2.4, distance: 48, x: 60, y: 7.5, z: 0 },
    // Dressing-Erweiterung (Dezember 2026): zwei dezente Uhr-Akzentlichter.
    { name: 'Ruecklauf_Licht_Uhr_West', color: 0x7d9bff, base: 4, amp: 0.4, speed: 0.9, phase: 0.6, distance: 30, x: -24, y: 4.2, z: 70 },
    { name: 'Ruecklauf_Licht_Uhr_Ost', color: 0xffc65a, base: 4, amp: 0.4, speed: 0.9, phase: 2.0, distance: 30, x: 24, y: 4.2, z: -70 },
  ];

  // Lobby-/Menü-Eintrag (Level 16, Weichenduell).
  const LOBBY_ENTRY = {
    id: MAP_ID,
    param: 'map=' + MAP_ID,
    level: LEVEL,
    title: 'Rücklauf',
    subtitle: 'Die Gepäckhalle – Weichenduell an den drei Sortierstationen',
    mode: 'weichenduell',
    size: '216 × 168 m',
    spawns: 12,
    teams: 2,
    stationen: 3,
    pulte: 6,
    takt: TAKT_SECONDS,
    vorlauf: VORLAUF_SECONDS,
    haltedauer: HALTE_SECONDS,
    punkteZumSieg: PUNKTE_ZUM_SIEG,
    spielzeit: SPIELZEIT_SECONDS,
    respawn: RESPAWN_SECONDS,
  };

  // Teams: West – Saphir #3562FF Raute (Spawns a–f), Ost – Safran #FFBD38 Dreieck (g–l).
  const TEAM_DEFS = [
    { id: 'saphir', name: 'Saphir', symbol: 'diamond', form: 'raute', color: '#3562FF', seite: 'west', bucht: 'west', spawnMarker: ['a', 'b', 'c', 'd', 'e', 'f'] },
    { id: 'safran', name: 'Safran', symbol: 'triangle', form: 'dreieck', color: '#FFBD38', seite: 'ost', bucht: 'ost', spawnMarker: ['g', 'h', 'i', 'j', 'k', 'l'] },
  ];

  // Regelwerk des Weichenduells (nur Daten – die Spielsteuerung setzt sie um).
  const RUECKLAUF_REGELN = {
    modus: 'weichenduell',
    titel: 'Weichenduell',
    teamGroesse: { min: TEAM_MIN, max: TEAM_MAX },   // 4 gegen 4 bis 6 gegen 6
    spawnsProTeam: SPAWNS_PRO_TEAM,                  // 6
    teams: TEAM_DEFS.map(function (t) {
      return { id: t.id, name: t.name, farbe: t.color, symbol: t.symbol, form: t.form, seite: t.seite, bucht: t.bucht, spawnMarker: t.spawnMarker.slice() };
    }),
    spielfeld: {
      breite: RAUM_BREITE,                           // 216
      tiefe: RAUM_TIEFE,                             // 168
      hoehe: RAUM_HOEHE,                             // 12
      innenBreite: INNEN_X * 2,                      // 215
      innenTiefe: INNEN_Z * 2,                       // 167
      hoehen: [FLOOR_Y, STEG_Y],                     // begehbare Höhen 0 / 4 m (Treppen dazwischen)
      hoechsteBegehbare: STEG_Y,                     // 4 m
      hoechsteLandmarke: RAUM_HOEHE,                 // 12 m
      spiegelsymmetrie: 'x = 0: (x, z) → (−x, z)',
    },
    stationen: STATION_DEFS.map(function (s) {
      return { id: s.id, index: s.index, x: 0, z: s.z, landmark: s.landmark, landmarkName: s.landmarkName, landmarkKey: s.variant, landmarkLabel: s.landmarkLabel };
    }),
    taktSekunden: TAKT_SECONDS,                      // 16
    vorlaufSekunden: VORLAUF_SECONDS,                // 6 (Pulte öffnen vor der Freigabe)
    halteSekunden: HALTE_SECONDS,                    // 2 s ununterbrochene Bedienung
    konflikt: 'Solange beide Pulte gleichzeitig bedient werden, zählt keine Haltezeit; danach neue ununterbrochene Eingabe',
    punkteProStationUndTakt: 1,
    punkteProTakt: PUNKTE_PRO_TAKT,                  // 3 Stationen, gemeinsam verbucht
    verbuchung: 'Die drei Punkte eines Takts werden gemeinsam verbucht; danach sind alle Weichen wieder neutral',
    sieg: {
      punkteZumSieg: PUNKTE_ZUM_SIEG,                // 31
      fuehrungNoetig: true,
      pruefung: 'nach der gemeinsamen Verbuchung eines Takts: mindestens 31 Punkte und führt',
    },
    spielzeitSekunden: SPIELZEIT_SECONDS,            // 360 s = 6 min
    gleichstand: 'Bei Gleichstand nach sechs Minuten läuft das Spiel bis zum ersten Takt mit ungleichem Gesamtstand weiter',
    respawnSekunden: RESPAWN_SECONDS,                // 5 s
    respawnOrt: 'freier Spawnpunkt der eigenen Startbucht',
    weichenwege: ['neutral', 'west', 'east'],
    weichenwegeLabel: { neutral: 'Neutralrücklauf', west: 'Saphir (West)', east: 'Safran (Ost)' },
    pultPhasen: ['closed', 'open', 'contested', 'locked'],
    fundtafelWeichenzustaende: ['neutral', 'open', 'contested', 'west', 'east'],
  };

  // ---------------------------------------------------------------------------
  // Textur-Nachholung für die Bausteine ohne eigene Textur
  // ---------------------------------------------------------------------------
  // Gemeinsame, nahtlos kachelnde Gepäckhallen-Korn-DataTexture (128 × 128,
  // Grauwerte 0,86…1,0): periodisches Wert-Rauschen in drei Oktaven plus feine
  // helle und dunkle Korner (Beton-/Stahlkörner der Halle). Sie wird als map
  // auf alle nicht leuchtenden MeshStandardMaterialien ohne eigene Textur
  // gelegt (Leuchtflächen mit emissive bleiben unangetastet). Fehlende oder
  // zu grobe UVs werden durch eine Box-Projektion in Metern ersetzt (eine
  // Kachel ≈ 1,25 m).
  const KORN_TEXTURE_NAME = 'Ruecklauf_Gepaeckhallenkorn';
  const KORN_UV_SCALE = 0.8;
  let kornTextureCache = null;

  function makeKornTexture(T) {
    if (kornTextureCache) return kornTextureCache;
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
        let val = 0.86 + 0.14 * n;
        // Stahl-/Betonkörner: feine helle/dunkle Sprenkel (2×2-Blöcke)
        const hx = Math.floor(x / 2), hz = Math.floor(z / 2);
        const speck = hash(hx + 5.3, hz + 23.1);
        if (speck > 0.975) val = Math.min(1, val + 0.08);
        else if (speck < 0.02) val = val * 0.92;
        const c = Math.max(0, Math.min(255, Math.round(val * 255)));
        const i = (z * N + x) * 4;
        data[i] = c; data[i + 1] = c; data[i + 2] = c; data[i + 3] = 255;
      }
    }
    const tex = new T.DataTexture(data, N, N, T.RGBAFormat);
    tex.name = KORN_TEXTURE_NAME;
    tex.wrapS = T.RepeatWrapping;
    tex.wrapT = T.RepeatWrapping;
    tex.magFilter = T.LinearFilter;
    tex.minFilter = T.LinearMipmapLinearFilter;
    tex.generateMipmaps = true;
    if (T.SRGBColorSpace && 'colorSpace' in tex) tex.colorSpace = T.SRGBColorSpace;
    tex.needsUpdate = true;
    kornTextureCache = tex;
    return tex;
  }

  // Box-Projektion in Metern (ersetzt vorhandene UVs, idempotent je Geometrie).
  function applyKornUV(T, geo) {
    if (!geo || geo.userData.ruecklaufKornUv) return;
    const pos = geo.attributes.position, nor = geo.attributes.normal;
    if (!pos || !nor) return;
    const uv = new Float32Array(pos.count * 2);
    for (let i = 0; i < pos.count; i++) {
      const nx = Math.abs(nor.getX(i)), ny = Math.abs(nor.getY(i)), nz = Math.abs(nor.getZ(i));
      let u, v;
      if (ny >= nx && ny >= nz) { u = pos.getX(i); v = pos.getZ(i); }        // oben/unten
      else if (nx >= nz) { u = pos.getZ(i); v = pos.getY(i); }               // +X/−X
      else { u = pos.getX(i); v = pos.getY(i); }                             // +Z/−Z
      uv[i * 2] = u * KORN_UV_SCALE;
      uv[i * 2 + 1] = v * KORN_UV_SCALE;
    }
    geo.setAttribute('uv', new T.BufferAttribute(uv, 2));
    geo.userData.ruecklaufKornUv = true;
  }

  // Legt die Hallenkorn-Textur auf alle passenden Materialien eines Prototyps.
  function applyProtoTextures(T, proto) {
    if (!proto || !proto.traverse) return 0;
    const tex = makeKornTexture(T);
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
        m.userData.kornTexture = KORN_TEXTURE_NAME;
        m.needsUpdate = true;
        added++;
        touched = true;
      }
      if (touched) applyKornUV(T, o.geometry);
    });
    return added;
  }

  // ---------------------------------------------------------------------------
  // Statisches Backen (wie freifahrt.js): je Material bündeln, Vertexfarben und
  // UVs bleiben erhalten, InstancedMesh (Hallenschale) wird aufgelöst. Nicht
  // gebacken werden Meshes mit userData.noBake – der Builder markiert vorher
  // den ganzen Teilbaum der keepGroups (Sortierweichen, Bedienpulte,
  // Auslaufbänder, Rückgabemulden, Fundtafel, Lichter). Unsichtbare Meshes
  // werden übersprungen. Schlägt das Backen fehl, bleibt der Baum stehen.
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
      if (material.visible === false) return;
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
    merged.name = 'Ruecklauf16_Gebaeude';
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
      mesh.name = 'Ruecklauf_' + (b.material.name || (b.material.color ? b.material.color.getHexString() : 'Material'));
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
  // Draw-Calls senken (Dezember 2026): Die Frisch-Module (Sortierweichen,
  // Bedienpulte, Auslaufbänder, Rückgabemulden, Fundtafel) bestehen aus vielen
  // kleinen Meshes. Pro Modul werden alle statischen Meshes — also solche, die
  // unter den Steuerfunktionen weder Sichtbarkeit, Material noch Weltposition
  // ändern — zu einer Geometrie je Material verschmolzen. Umschaltbare/animierte
  // Teile bleiben einzeln, damit setRoute/setLandmark/setState/setBeltTravel/
  // pulse/update unverändert laufen. Mehrmaterial-Meshes bleiben ebenfalls
  // einzeln, ihre Gruppen würden beim Verschmelzen zerfallen.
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
    probe(function () { (ud.setRoute || noop)('west'); });
    probe(function () { (ud.setRoute || noop)('east'); });
    probe(function () { (ud.setRoute || noop)('neutral'); });
    probe(function () { for (const k of ['a', 'b', 'c']) { try { (ud.setLandmark || noop)(k); } catch (_) {} } });
    probe(function () { (ud.setBeltTravel || noop)(2.5); });
    probe(function () { (ud.setBeltTravel || noop)(0); });
    probe(function () { for (let i = 0; i < 10; i++) (ud.update || noop)(0.05); });
    probe(function () { (ud.pulse || noop)(); });
    probe(function () { (ud.setState || noop)({ phase: 'open', holdSeconds: 4, lockedBy: null }); });
    probe(function () { (ud.setState || noop)({ phase: 'closed', holdSeconds: 0, lockedBy: null }); });
    probe(function () { (ud.setDisplay || noop)({ secondsToTick: 9 }); });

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

    // Ausgangszustand der Module wiederherstellen (Probe hat variant/Route
    // verstellt); das Spiel setzt den Zustand ohnehin pro Modus neu.
    modRoot.updateMatrixWorld(true);
    try { (ud.setRoute || noop)('neutral'); } catch (_) {}
    try { (ud.setLandmark || noop)(variant || 'a'); } catch (_) {}
    try { (ud.setBeltTravel || noop)(0); } catch (_) {}
    try { (ud.setState || noop)(); } catch (_) {}
    modRoot.updateMatrixWorld(true);
    return mergedCount;
  }

  // Hallenlicht: Standardlichter der Szene auf kühles Tageslicht aus den
  // Oberlichtern setzen, bevor die eigenen Punktlichter dazukommen.
  function tuneLights(scene) {
    scene.traverse(function (o) {
      if (o.isHemisphereLight) {
        o.color.setHex(0xd6e9f2);
        o.groundColor.setHex(0x3d474e);
        o.intensity = 1.05;
      } else if (o.isDirectionalLight) {
        if (o.castShadow) { o.color.setHex(0xfff1dc); o.intensity = 2.2; }
        else { o.color.setHex(0x9fc6d6); o.intensity = 0.5; }
      }
    });
  }

  function r6(v) { return Math.round(v * 1e6) / 1e6; }
  function normYaw(a) { return Math.atan2(Math.sin(a), Math.cos(a)); }

  // ---------------------------------------------------------------------------
  // Karten-Builder
  // ---------------------------------------------------------------------------
  function build(T, scene, A) {
    if (!T || !scene) throw new Error('Ruecklauf.build: THREE und scene werden benötigt.');
    if (!A || !A.hallenboden || !A.hallenschale || !A.startbucht || !A.blickblende ||
        !A.seitengang || !A.quergang || !A.sortierweiche || !A.bedienpult ||
        !A.auslaufband || !A.rueckgabemulde || !A.gepaeckstapel || !A.wartungssteg ||
        !A.stegtreppe || !A.fundtafel) {
      throw new Error('Ruecklauf.build: window.RUECKLAUF_ASSETS fehlt oder unvollständig (ruecklauf-assets.bundle.js noch nicht geladen?).');
    }

    try { tuneLights(scene); } catch (_) { /* Lichtstimmung ist optional */ }

    const root = new T.Group();
    root.name = 'Ruecklauf16_Welt';

    const solids = [];     // Bewegung/Schüsse: shape box/ramp/cyl (yaw, top, far, bei Überkopf bottom)
    const obstacles = [];  // Fahrzeug-/Rover-Kollision: { x, z, r, kind }
    const items = [];      // keine enterPoints-Items; Steuerung über weichen/pulte/mulden/fundtafel
    const ladders = [];
    const protoCache = new Map();
    const keepGroups = [];

    // --- Solid-/Obstacle-Helfer -----------------------------------------------
    // far ist Pflicht: game.js filtert Solids vorab über die Distanz zum
    // Mittelpunkt (firstHit/supportAt nutzen s.far, sonst s.r).
    function solidBox(cx, cz, hx, hz, top, opts) {
      const s = Object.assign({
        shape: 'box', x: r6(cx), z: r6(cz), yaw: 0, hx: r6(hx), hz: r6(hz), top: r6(top),
        far: Math.hypot(r6(hx), r6(hz)),
      }, opts || {});
      solids.push(s);
      return s;
    }
    // Rampe: Höhe = y0 + slopeX·lx + slopeZ·lz in lokalen Koordinaten (Drehung yaw).
    function solidRamp(cx, cz, y0, yaw, slopeX, slopeZ, hx, hz, opts) {
      const s = Object.assign({
        shape: 'ramp', x: r6(cx), z: r6(cz), yaw: yaw || 0, y0: r6(y0), slopeX: slopeX || 0, slopeZ: slopeZ || 0,
        hx: r6(hx), hz: r6(hz), far: Math.hypot(r6(hx), r6(hz)),
      }, opts || {});
      solids.push(s);
      return s;
    }
    // Punkt in lokalen Gruppenkoordinaten (Drehung yaw, wie THREE.rotation.y).
    function localPoint(cx, cz, yaw, lx, lz) {
      const c = Math.cos(yaw || 0), sn = Math.sin(yaw || 0);
      const x = cx + lx * c + lz * sn, z = cz - lx * sn + lz * c;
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
        obstacles.push({
          x: r6(cx + lx * c + lz * s), z: r6(cz - lx * s + lz * c), r: r6(r), kind: kind,
        });
      }
    }

    // --- Platzieren: ein Prototyp je (Baustein, Variante), Klone teilen Materialien
    function getProto(kind, factory, variant) {
      const key = kind + '|' + (variant == null ? '' : variant);
      let proto = protoCache.get(key);
      if (!proto) {
        if (typeof factory !== 'function') throw new Error('Ruecklauf.build: Asset fehlt: ' + kind);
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
    // Frische Instanz aus der Fabrik (nie geklont) für Gruppen mit eigenen
    // Funktionen oder Texturen: Sortierweichen, Bedienpulte, Auslaufbänder,
    // Rückgabemulden, Fundtafel.
    function fresh(factory, kind, x, z, yaw, opts) {
      opts = opts || {};
      if (typeof factory !== 'function') throw new Error('Ruecklauf.build: Asset fehlt: ' + kind);
      const g = factory(opts.variant);
      applyProtoTextures(T, g);
      g.position.set(x, opts.y != null ? opts.y : FLOOR_Y, z);
      g.rotation.y = yaw || 0;
      if (opts.scale) g.scale.set(opts.scale[0], opts.scale[1], opts.scale[2]);
      root.add(g);
      keepGroups.push(g);
      return g;
    }
    // Skalenfaktor horizontal (alle Bausteine werden auf dem doppelten
    // Grundriss gesetzt: x/z ×2, Höhen unverändert).
    const WORLD_SCALE = [2, 1, 2];

    // =========================================================================
    // 1 · Hallenboden (216 × 1 × 168, Oberkante y = 0), rein visuell
    // =========================================================================
    const bodenMesh = place(A.hallenboden, 'hallenboden', 0, 0, 0, { y: FLOOR_Y, variant: 'a', scale: WORLD_SCALE });
    const hallenboden = {
      x: 0, y: FLOOR_Y, z: 0, variant: 'a',
      breite: RAUM_BREITE, tiefe: RAUM_TIEFE, hoehe: 1,
      unten: FLOOR_Y - 1, oben: FLOOR_Y,
      mesh: bodenMesh,
    };

    // =========================================================================
    // 2 · Hallenschale (216 × 12 × 168, geschlossene Außenhülle mit
    //     Oberlichtern) + 4 Rand-Solids an den Innenflächen (x = ±107,5,
    //     z = ±83,5)
    // =========================================================================
    const schaleMesh = place(A.hallenschale, 'hallenschale', 0, 0, 0, { y: FLOOR_Y, variant: 'a', scale: WORLD_SCALE });
    const hallenschale = {
      x: 0, y: FLOOR_Y, z: 0, variant: 'a',
      breite: RAUM_BREITE, hoehe: RAUM_HOEHE, tiefe: RAUM_TIEFE,
      wandDicke: WAND_DICKE, dachDicke: DACH_DICKE,
      innenBreite: INNEN_X * 2, innenTiefe: INNEN_Z * 2, innenX: INNEN_X, innenZ: INNEN_Z,
      deckeY: DECKE_Y, oben: RAUM_HOEHE,
      kollisionsflaechen: (schaleMesh.userData && schaleMesh.userData.collisionSurfaces)
        ? schaleMesh.userData.collisionSurfaces.length : 0,
      mesh: schaleMesh,
    };
    const halleWaende = [
      { seite: 'west', x: -(INNEN_X + WAND_DICKE / 2), z: 0, hx: WAND_DICKE / 2, hz: HALB_Z, top: DECKE_Y },
      { seite: 'ost', x: INNEN_X + WAND_DICKE / 2, z: 0, hx: WAND_DICKE / 2, hz: HALB_Z, top: DECKE_Y },
      { seite: 'nord', x: 0, z: -(INNEN_Z + WAND_DICKE / 2), hx: HALB_X, hz: WAND_DICKE / 2, top: DECKE_Y },
      { seite: 'sued', x: 0, z: INNEN_Z + WAND_DICKE / 2, hx: HALB_X, hz: WAND_DICKE / 2, top: DECKE_Y },
    ];
    for (const wdef of halleWaende) {
      solidBox(wdef.x, wdef.z, wdef.hx, wdef.hz, wdef.top, {
        wall: true, walk: false, halle: true, halleSeite: wdef.seite,
      });
    }

    // =========================================================================
    // 3 · Startbuchten (2) bei (∓96, 0, 0): 10 Modul-Collider (8 Wände + 2
    //     Stürze als Überkopf-Solids), 6 Spawn-Anker je Bucht → 12 Spawns.
    //     Modulmaße (12 × 3,5 × 32) werden hier auf die doppelte Weltgröße
    //     gerechnet: zentren x/z ×2, Kantenlängen x/z ×2 (Höhen unverändert).
    // =========================================================================
    const startbuchten = [];
    const spawnpunkte = [];
    for (const def of BUCHT_DEFS) {
      const mesh = place(A.startbucht, 'startbucht', def.x, def.z, 0, { y: FLOOR_Y, variant: def.variant, scale: WORLD_SCALE });
      const ud = mesh.userData || {};
      const teile = [];
      for (const c of (ud.colliders || [])) {
        const p = localPoint(def.x, def.z, 0, c.center[0] * 2, c.center[2] * 2);
        const cy = FLOOR_Y + c.center[1];
        const bottom = cy - c.size[1] / 2;
        const top = cy + c.size[1] / 2;
        const hx = c.size[0], hz = c.size[2];
        const opts = {
          yaw: 0, wall: true, walk: false,
          startbucht: true, buchtId: def.id, buchtTeil: c.name,
        };
        // Die Stürze (y 2,9…3,5) sind Überkopf-Solids: darunter bleibt frei.
        if (bottom > 0.05) opts.bottom = r6(bottom);
        solidBox(p.x, p.z, hx, hz, top, opts);
        teile.push({ name: c.name, x: r6(p.x), y: r6(cy), z: r6(p.z), hx: r6(hx), hz: r6(hz), bottom: r6(bottom), top: r6(top) });
      }
      const exits = (ud.exits || []).map(function (ex) {
        const p = localPoint(def.x, def.z, 0, ex.position[0] * 2, ex.position[2] * 2);
        return {
          name: ex.name, direction: ex.direction.slice(),
          x: r6(p.x), y: FLOOR_Y + ex.position[1], z: r6(p.z),
          breite: ex.width * 2, hoehe: ex.clearHeight,
          clearWidth: ex.width * 2, clearHeight: ex.clearHeight,
        };
      });
      const spawnBasis = spawnpunkte.length; // West 0 (a–f), Ost 6 (g–l)
      const spawnAnker = (ud.spawnPoints || []).map(function (sp, i) {
        const p = localPoint(def.x, def.z, 0, sp.position[0] * 2, sp.position[2] * 2);
        // Modul: Vorwärtsachse −Z; game.js: Vorwärts = (sin yaw, cos yaw) →
        // yaw + π dreht den Blick in die Halle (West +X, Ost −X).
        const yaw = normYaw(sp.yaw + Math.PI);
        const gIndex = spawnBasis + i;
        return {
          name: sp.name,
          marker: SPAWN_MARKER[gIndex] || String.fromCharCode(97 + gIndex),
          index: i, team: def.team, bucht: def.id,
          x: r6(p.x), y: FLOOR_Y + sp.position[1], z: r6(p.z), yaw: yaw, spawnYaw: yaw,
        };
      });
      startbuchten.push({
        id: def.id, variant: def.variant, seite: def.seite, team: def.team, teamName: def.teamName,
        symbol: def.symbol, color: def.color,
        moduleColor: ud.color, moduleSymbol: ud.symbol,
        x: def.x, y: FLOOR_Y, z: def.z, yaw: 0,
        breite: BUCHT_BREITE, tiefe: BUCHT_TIEFE, hoehe: BUCHT_HOEHE, oben: BUCHT_HOEHE,
        spawnAnker: spawnAnker,
        spawnMarker: spawnAnker.map(function (a) { return a.marker; }),
        ausgaenge: exits,
        exitNames: exits.map(function (e) { return e.name; }),
        teile: teile,
        mesh: mesh,
      });
      for (const a of spawnAnker) {
        spawnpunkte.push({
          marker: a.marker, index: spawnpunkte.length, team: a.team, bucht: def.id, name: a.name,
          x: a.x, y: a.y, z: a.z, yaw: a.yaw, spawnYaw: a.spawnYaw,
        });
      }
    }
    // Spawnpunkte für game.js: a–f West (Saphir), g–l Ost (Safran).
    const spawns = spawnpunkte.map(function (s) { return { x: s.x, z: s.z, yaw: s.yaw, team: s.team }; });
    const teams = TEAM_DEFS.map(function (t) {
      const bucht = startbuchten.find(function (b) { return b.id === t.bucht; });
      const marker = spawnpunkte.filter(function (s) { return s.team === t.id; }).map(function (s) { return s.marker; });
      return {
        id: t.id, name: t.name, symbol: t.symbol, form: t.form, color: t.color, seite: t.seite,
        bucht: t.bucht, buchtX: bucht ? bucht.x : 0, spawnMarker: marker,
        spawnYaw: bucht && bucht.spawnAnker[0] ? bucht.spawnAnker[0].yaw : 0,
      };
    });

    // =========================================================================
    // 4 · Blickblenden (2): 6 × 3 × 32, zwischen den beiden Ausgängen
    //     (Mitte z = −1), direkt vor der Buchtfront (x = ∓84…∓78)
    // =========================================================================
    const blickblenden = [];
    for (const def of BLENDE_DEFS) {
      const mesh = place(A.blickblende, 'blickblende', def.x, def.z, 0, { y: FLOOR_Y, variant: def.variant, scale: WORLD_SCALE });
      solidBox(def.x, def.z, BLENDE_HX, BLENDE_HZ, BLENDE_TOP, {
        wall: true, walk: false, blickblende: true, blendeId: def.id, seite: def.seite, variant: def.variant,
      });
      obstacleBox(def.x, def.z, 0, BLENDE_HX, BLENDE_HZ, 'blickblende');
      blickblenden.push({
        id: def.id, seite: def.seite, x: def.x, y: FLOOR_Y, z: def.z, yaw: 0, variant: def.variant,
        breite: BLENDE_BREITE, tiefe: BLENDE_TIEFE, hoehe: BLENDE_HOEHE, oben: BLENDE_TOP,
        xMin: r6(def.x - BLENDE_HX), xMax: r6(def.x + BLENDE_HX),
        zMin: r6(def.z - BLENDE_HZ), zMax: r6(def.z + BLENDE_HZ),
        mesh: mesh,
      });
    }

    // =========================================================================
    // 5 · Seitengänge (2) bei X = ∓60, Z = 0 und Quergänge (4) bei Z = −72,
    //     −24, +24, +72: bodenbündige Markierungen, rein visuell
    // =========================================================================
    const seitengaenge = [];
    for (const def of SEITENGANG_DEFS) {
      const mesh = place(A.seitengang, 'seitengang', def.x, def.z, 0, { y: FLOOR_Y, variant: def.variant, scale: WORLD_SCALE });
      seitengaenge.push({
        id: def.id, seite: def.seite, x: def.x, y: FLOOR_Y, z: def.z, yaw: 0, variant: def.variant,
        breite: SEITENGANG_BREITE, tiefe: SEITENGANG_TIEFE, laenge: SEITENGANG_TIEFE, hoehe: 0.15, oben: FLOOR_Y,
        xMin: r6(def.x - SEITENGANG_BREITE / 2), xMax: r6(def.x + SEITENGANG_BREITE / 2),
        zMin: -SEITENGANG_TIEFE / 2, zMax: SEITENGANG_TIEFE / 2,
        kollision: false, mesh: mesh,
      });
    }
    const quergaenge = [];
    for (const def of QUERGANG_DEFS) {
      const mesh = place(A.quergang, 'quergang', def.x, def.z, 0, { y: FLOOR_Y, variant: def.variant, scale: WORLD_SCALE });
      quergaenge.push({
        id: def.id, index: def.index, x: def.x, y: FLOOR_Y, z: def.z, yaw: 0, variant: def.variant,
        breite: QUERGANG_BREITE, tiefe: QUERGANG_TIEFE, laenge: QUERGANG_BREITE, hoehe: 0.15, oben: FLOOR_Y,
        xMin: -QUERGANG_BREITE / 2, xMax: QUERGANG_BREITE / 2,
        zMin: r6(def.z - QUERGANG_TIEFE / 2), zMax: r6(def.z + QUERGANG_TIEFE / 2),
        kollision: false, mesh: mesh,
      });
    }

    // =========================================================================
    // 6 · Drei Stationen (Nord, Mitte, Süd) bei X = 0 und Z = −48, 0, +48:
    //     Sortierweiche (frisch), 2 Auslaufbänder, 2 Rückgabemulden,
    //     2 Bedienpulte, 4 Gepäckstapel
    // =========================================================================
    const sortierweichen = [];
    const bedienpulte = [];
    const auslaufbaender = [];
    const rueckgabemulden = [];
    const gepaeckstapel = [];
    const weicheById = {};
    const pultById = {};
    const muldeById = {};

    // Großes Gepäckband als liegende Acht: unten 0,7 m hoch (aufspringen, mitfahren), in der Mitte
    // steigt ein Strang auf Steghöhe und kreuzt über den anderen und über den Wartungssteg.
    const acht = window.ArenaBelt.create(T, {
      width: 3.4, speed: 2.6,
      path: function (u) {
        const a = u * Math.PI * 2, d = Math.abs(a - Math.PI / 2) * 72, k = Math.max(0, Math.min(1, (d - 7) / 24)), s = 1 - k * k * (3 - 2 * k);
        return { x: 52 * Math.cos(a), y: 0.7 + (STEG_Y + 0.05 - 0.7) * s, z: 27 * Math.sin(2 * a) };
      },
      keepFree: function (x, z, y) { return Math.abs(x) < 5.5 && y > 3.5; },
    });
    root.add(acht.group); markNoBake(acht.group);
    acht.solids.forEach(function (s) { solids.push(s); });

    for (const st of STATION_DEFS) {
      if (st.id === 'mitte') continue; // hier kreuzt sich die Acht
      const z0 = st.z;

      // --- Sortierweiche (frisch: setRoute/getRoute/setLandmark/placeLuggage) ---
      const wg = fresh(A.sortierweiche, 'sortierweiche', 0, z0, 0, { variant: st.variant, scale: WORLD_SCALE });
      const wud = wg.userData || {};
      // Solids: Querarm, Längsarm, Rücklaufportal, Landmarkenträger, Signalpfosten.
      solidBox(0, z0, WEICHE_ARM_HX, WEICHE_ARM_HZ, WEICHE_TOP, {
        wall: true, walk: false, sortierweiche: true, weicheId: st.id, weicheTeil: 'querarm', variant: st.variant,
      });
      obstacleBox(0, z0, 0, WEICHE_ARM_HX, WEICHE_ARM_HZ, 'sortierweiche');
      solidBox(0, z0, WEICHE_LANG_HX, WEICHE_LANG_HZ, WEICHE_TOP, {
        wall: true, walk: false, sortierweiche: true, weicheId: st.id, weicheTeil: 'laengsarm', variant: st.variant,
      });
      obstacleBox(0, z0, 0, WEICHE_LANG_HX, WEICHE_LANG_HZ, 'sortierweiche');
      solidBox(0, z0 + PORTAL_Z, WEICHE_LANG_HX, PORTAL_HZ, PORTAL_TOP, {
        wall: true, walk: false, sortierweiche: true, weicheId: st.id, weicheTeil: 'ruecklaufportal', variant: st.variant,
      });
      obstacleBox(0, z0 + PORTAL_Z, 0, WEICHE_LANG_HX, PORTAL_HZ, 'sortierweiche');
      const lmSolid = solidBox(LANDMARK_X, z0 + LANDMARK_Z, LANDMARK_HX, LANDMARK_HZ, LANDMARK_TOP, {
        wall: true, walk: false, sortierweiche: true, weicheId: st.id, weicheTeil: 'landmarkentraeger', variant: st.variant,
      });
      obstacleBox(LANDMARK_X, z0 + LANDMARK_Z, 0, LANDMARK_HX, LANDMARK_HZ, 'sortierweiche');
      const sgSolid = solidBox(SIGNAL_X, z0 + LANDMARK_Z, SIGNAL_HX, SIGNAL_HZ, SIGNAL_TOP, {
        wall: true, walk: false, sortierweiche: true, weicheId: st.id, weicheTeil: 'signalpfosten', variant: st.variant,
      });
      obstacleBox(SIGNAL_X, z0 + LANDMARK_Z, 0, SIGNAL_HX, SIGNAL_HZ, 'sortierweiche');
      const weicheEntry = {
        id: st.id, station: st.id, index: st.index, variant: st.variant,
        landmark: st.landmark, landmarkName: st.landmarkName, landmarkKey: st.variant, landmarkLabel: st.landmarkLabel,
        name: wg.name, x: 0, y: FLOOR_Y, z: z0, yaw: 0,
        breite: WEICHE_BREITE, tiefe: WEICHE_TIEFE, hoehe: WEICHE_HOEHE, oben: WEICHE_HOEHE,
        zufuehrung: { x: 0, y: 1, z: z0 - 10 },
        uebergaben: {
          west: { x: -14, y: 1, z: z0 }, ost: { x: 14, y: 1, z: z0 }, neutral: { x: 0, y: 1, z: z0 + 10 },
        },
        solids: [lmSolid, sgSolid],
        mesh: wg,
        // Vorhandene Steuerfunktionen des Moduls.
        setRoute: function (route) { wud.setRoute(route); return wud.getRoute(); },
        getRoute: function () { return wud.getRoute(); },
        setLandmark: function (key) { wud.setLandmark(key); return wud.getLandmark(); },
        getLandmark: function () { return wud.getLandmark(); },
        getRoutePath: function (route) { return wud.getRoutePath(route); },
        placeLuggage: function (luggage, progress, route) { return wud.placeLuggage(luggage, progress, route); },
      };
      sortierweichen.push(weicheEntry);
      weicheById[st.id] = weicheEntry;

      for (const seite of ['west', 'ost']) {
        const istWest = seite === 'west';
        const variant = istWest ? 'a' : 'b';
        const team = istWest ? 'saphir' : 'safran';
        const sx = istWest ? -1 : 1;
        const id = st.id + '-' + seite;

        // --- Auslaufband 20 × 1 × 4,8 (frisch: setBeltTravel/getCargoPosition) ---
        const bg = fresh(A.auslaufband, 'auslaufband', sx * BELT_X, z0, 0, { variant: variant, scale: WORLD_SCALE });
        solidBox(sx * BELT_X, z0, BELT_HX, BELT_HZ, BELT_TOP, {
          auslaufband: true, belt: { vx: sx * BELT_SPEED, vz: 0 }, bandId: id, station: st.id, seite: seite, variant: variant,
        });
        obstacleBox(sx * BELT_X, z0, 0, BELT_HX, BELT_HZ, 'auslaufband');
        const bud = bg.userData || {};
        // Das 108×84-Modul meldet 10 × 2,4; in der doppelten Welt sind es
        // 20 × 4,8 (BELT_BREITE × BELT_TIEFE). userData auf das Doppelte setzen.
        if (bud) bud.dimensions = { x: BELT_BREITE, y: BELT_HOEHE, z: BELT_TIEFE };
        auslaufbaender.push({
          id: id, station: st.id, seite: seite, variant: variant, team: team,
          name: bg.name, x: sx * BELT_X, y: FLOOR_Y, z: z0, yaw: 0,
          breite: BELT_BREITE, tiefe: BELT_TIEFE, hoehe: BELT_HOEHE, oben: BELT_TOP,
          richtung: [sx, 0, 0], cargoDirection: bud.cargoDirection || { x: sx, y: 0, z: 0 },
          bandOberflaecheY: bud.beltSurfaceY != null ? bud.beltSurfaceY : 0.82,
          bewegtSpieler: true, movesPlayers: true,
          start: { x: r6(sx * 14), y: 1, z: z0 }, ziel: { x: r6(sx * 34), y: 1, z: z0 },
          mesh: bg,
          setBeltTravel: function (distance) { bg.setBeltTravel(distance); return distance; },
          getCargoPosition: function (progress, target) { return bg.getCargoPosition(progress, target); },
        });

        // --- Rückgabemulde 8 × 2 × 6 (frisch: pulse/update) ---
        const mg = fresh(A.rueckgabemulde, 'rueckgabemulde', sx * MULDE_X, z0, 0, { variant: variant, scale: WORLD_SCALE });
        solidBox(sx * MULDE_X, z0, MULDE_HX, MULDE_HZ, MULDE_TOP, {
          wall: true, walk: false, rueckgabemulde: true, muldeId: id, station: st.id, seite: seite, team: team, variant: variant,
        });
        obstacleBox(sx * MULDE_X, z0, 0, MULDE_HX, MULDE_HZ, 'rueckgabemulde');
        const mud = mg.userData || {};
        const muldeEntry = {
          id: id, station: st.id, seite: seite, team: team, variant: variant, symbol: istWest ? 'diamond' : 'triangle',
          color: istWest ? '#3562FF' : '#FFBD38',
          name: mg.name, x: sx * MULDE_X, y: FLOOR_Y, z: z0, yaw: 0,
          breite: MULDE_BREITE, tiefe: MULDE_TIEFE, hoehe: MULDE_HOEHE, oben: MULDE_TOP,
          einlauf: { x: r6(sx * 34), y: 0.91, z: z0 },
          modulTeam: mud.team,
          mesh: mg,
          // Vorhandene Steuerfunktionen des Moduls (Impuls in Teamfarbe, keine Wertung).
          pulse: function () { mud.pulse(); return muldeEntry.id; },
          update: function (dt) { mud.update(dt); },
        };
        rueckgabemulden.push(muldeEntry);
        muldeById[id] = muldeEntry;

        // --- Bedienpult 4 × 1,2 × 3,2 auf der Südseite bei (∓6,4, 0, z + 12,4) ---
        const px = sx * PULT_X, pz = z0 + PULT_Z_OFFSET;
        const pg = fresh(A.bedienpult, 'bedienpult', px, pz, 0, { variant: variant, scale: WORLD_SCALE });
        const pud = pg.userData || {};
        solidBox(px, pz, PULT_HX, PULT_HZ, PULT_TOP, {
          wall: true, walk: false, bedienpult: true, pultId: id, station: st.id, seite: seite, team: team, variant: variant,
        });
        obstacleBox(px, pz, 0, PULT_HX, PULT_HZ, 'bedienpult');
        pg.updateMatrixWorld(true);
        const iPunkt = pg.getObjectByName('Interaktionspunkt');
        const iPWelt = iPunkt ? iPunkt.getWorldPosition(new T.Vector3()) : null;
        // Zuletzt an das Modul gegebenem Zustand (das Modul validiert selbst).
        const pultStand = { phase: 'closed', holdSeconds: 0, lockedBy: null };
        const pultEntry = {
          id: id, station: st.id, seite: seite, team: team, variant: variant, symbol: istWest ? 'diamond' : 'triangle',
          name: pg.name, x: px, y: FLOOR_Y, z: pz, yaw: 0,
          breite: PULT_BREITE, tiefe: PULT_TIEFE, hoehe: PULT_HOEHE, oben: PULT_TOP,
          bedienSeite: istWest ? '-X' : '+X', teamSide: pud.teamSide || seite,
          interaktionspunkt: iPWelt ? [r6(iPWelt.x), r6(iPWelt.y), r6(iPWelt.z)] : null,
          mesh: pg,
          // Vorhandene Steuerfunktion des Moduls (setState: closed/open/contested/locked).
          setState: function (s) {
            pg.setState(s || {});
            const o = s || {};
            const phase = o.phase == null ? 'closed' : o.phase;
            pultStand.phase = phase;
            pultStand.holdSeconds = Number.isFinite(o.holdSeconds) ? o.holdSeconds : 0;
            pultStand.lockedBy = phase === 'locked' && (o.lockedBy === 'a' || o.lockedBy === 'b') ? o.lockedBy : null;
            return pultEntry.getState();
          },
          getState: function () {
            return { phase: pultStand.phase, holdSeconds: pultStand.holdSeconds, lockedBy: pultStand.lockedBy };
          },
        };
        bedienpulte.push(pultEntry);
        pultById[id] = pultEntry;

        // --- Gepäckstapel 6 × 1,6 × 4,4 an den Stationszugängen ---
        for (const lage of ['nord', 'sued']) {
          const sz = z0 + (lage === 'nord' ? -STAPEL_Z_OFFSET : STAPEL_Z_OFFSET);
          // West a, Ost b (gespiegelt): (x, z) → (−x, z).
          const stapelVariant = istWest ? 'a' : 'b';
          const stapelId = id + '-' + lage;
          const stg = place(A.gepaeckstapel, 'gepaeckstapel', sx * STAPEL_X, sz, 0, { y: FLOOR_Y, variant: stapelVariant, scale: WORLD_SCALE });
          solidBox(sx * STAPEL_X, sz, STAPEL_HX, STAPEL_HZ, STAPEL_TOP, {
            wall: true, walk: true, gepaeckstapel: true, stapelId: stapelId, station: st.id, seite: seite, lage: lage,
            variant: stapelVariant, deckung: 'kurz',
          });
          obstacleBox(sx * STAPEL_X, sz, 0, STAPEL_HX, STAPEL_HZ, 'gepaeckstapel');
          gepaeckstapel.push({
            id: stapelId, station: st.id, seite: seite, lage: lage, variant: stapelVariant,
            x: sx * STAPEL_X, y: FLOOR_Y, z: sz, yaw: 0,
            breite: STAPEL_BREITE, tiefe: STAPEL_TIEFE, hoehe: STAPEL_HOEHE, oben: STAPEL_TOP,
            deckung: 'kurz', art: 'kurze Deckung', mesh: stg,
          });
        }
      }
    }

    // =========================================================================
    // 7 · Wartungssteg (8 × 0,6 × 116) über der Mittelachse: Lauffläche y = +4,
    //     Unterkante 3,4 (Überkopf-Solid), 8 Stützen außerhalb der Stationen
    // =========================================================================
    const stegMesh = place(A.wartungssteg, 'wartungssteg', 0, 0, 0, { y: FLOOR_Y, variant: 'a', scale: WORLD_SCALE });
    // Die Kollisionsboxen kommen direkt aus dem Modul (userData.colliders):
    // [0] Lauffläche 8 × 0,6 × 116 (y 3,4…4,0, begehbar), danach je Stütze
    // Stützenfuß, Stütze und Stützenkopf (nicht begehbar). Der Steg steht bei
    // (0, 0, 0) mit yaw 0; die Modul-Collider werden hier auf die doppelte
    // Weltgröße umgerechnet (zentren x/z ×2, Kantenlängen x/z ×2, Höhen
    // unverändert) – lokale Zentren bleiben zugleich Weltkoordinaten.
    const stegColliders = (stegMesh.userData && stegMesh.userData.colliders) || [];
    let stegDeck = null;
    const stuetzen = [];
    for (const c of stegColliders) {
      const cx = c.center[0] * 2, cy = c.center[1], cz = c.center[2] * 2;
      // Die Laufflächen-Collider des Moduls tragen bereits Halbe Ausdehnung
      // (width 4, length 58 → doppelte Welt 8 × 116), die Stützen-Collider
      // volle Kantenlängen (hier halbiert: Schaft 0,14 × 0,14 etc.).
      const hx = c.walkable ? c.size[0] : c.size[0] / 2;
      const hz = c.walkable ? c.size[2] : c.size[2] / 2;
      const top = cy + c.size[1] / 2, bottom = cy - c.size[1] / 2;
      if (c.walkable) {
        stegDeck = solidBox(cx, cz, hx, hz, top, {
          bottom: r6(bottom), wartungssteg: true, begehbar: true, teil: 'laufflaeche',
        });
      } else {
        solidBox(cx, cz, hx, hz, top, {
          wall: true, walk: false, wartungssteg: true, teil: 'stuetze', stuetze: true,
        });
      }
      // Der Stützenschaft (0,56 × 3,18 × 0,56, y 0,12…3,3) trägt den Rover-Blocker.
      if (!c.walkable && Math.abs(c.size[1] - 3.18) < 1e-6) {
        obstacleBox(cx, cz, 0, hx, hz, 'wartungssteg');
        stuetzen.push({ x: r6(cx), z: r6(cz), hx: r6(hx), hz: r6(hz), top: r6(top) });
      }
    }
    const wartungssteg = {
      id: 'wartungssteg', x: 0, y: FLOOR_Y, z: 0, yaw: 0, variant: 'a',
      breite: STEG_BREITE, hoehe: STEG_HOEHE, laenge: STEG_LAENGE,
      laufflaecheY: STEG_Y, unterkante: STEG_BOTTOM, oben: STEG_Y,
      xMin: -STEG_HX, xMax: STEG_HX, zMin: -STEG_HZ, zMax: STEG_HZ,
      begehbar: true, kollision: { laufflaeche: stegDeck, stuetzen: stuetzen },
      stuetzen: stuetzen, colliderAnzahl: stegColliders.length, mesh: stegMesh,
    };

    // =========================================================================
    // 8 · Stegtreppen (2): 8 × 4 × 20 bei (0, 0, −68) [a, Aufstieg +Z] und
    //     (0, 0, +68) [b, Aufstieg −Z]; stufenlose Kollisionsrampe 0 → 4
    // =========================================================================
    const stegtreppen = [];
    for (const def of TREPPE_DEFS) {
      const mesh = place(A.stegtreppe, 'stegtreppe', def.x, def.z, def.yaw, { y: FLOOR_Y, variant: def.variant, scale: WORLD_SCALE });
      // Variante b dreht das Modell intern um 180° (Aufstieg nach −Z); place()
      // setzt rotation.y = yaw (0) – die Drehung wird hier wiederhergestellt.
      if (def.variant === 'b') mesh.rotation.y = Math.PI;
      const solid = solidRamp(def.x, def.z, TREPPE_Y0, def.yaw, 0, def.slopeZ, TREPPE_HX, TREPPE_HZ, {
        ramp: true, stegtreppe: true, treppeId: def.id, seite: def.seite, variant: def.variant,
      });
      stegtreppen.push({
        id: def.id, variant: def.variant, seite: def.seite,
        name: mesh.name, x: def.x, y: FLOOR_Y, z: def.z, yaw: def.yaw,
        breite: TREPPE_BREITE, tiefe: TREPPE_LAENGE, hoehe: TREPPE_HOEHE, oben: TREPPE_HOEHE,
        y0: TREPPE_Y0, slopeX: 0, slopeZ: def.slopeZ, hx: TREPPE_HX, hz: TREPPE_HZ,
        fuss: { x: def.x, y: FLOOR_Y, z: def.fussZ },
        krone: { x: def.x, y: TREPPE_HOEHE, z: def.kroneZ },
        kollisionsrampe: mesh.userData && mesh.userData.colliderName ? mesh.userData.colliderName : null,
        solid: solid, mesh: mesh,
      });
    }

    // =========================================================================
    // 9 · Fundtafel (16 × 2,5 × 1, doppelseitig) bei (0, 8, 0) über Station Mitte
    // =========================================================================
    const tafelMesh = fresh(A.fundtafel, 'fundtafel', TAFEL_X, TAFEL_Z, 0, { y: TAFEL_Y, variant: 'a', scale: WORLD_SCALE });
    let fundtafelStand = {
      secondsToTick: null,
      scores: { west: 0, east: 0 },
      switches: { north: 'neutral', middle: 'neutral', south: 'neutral' },
    };
    function setFundtafel(opts) {
      opts = opts || {};
      // Modul setDisplay validiert und wirft bei ungültigen Werten.
      tafelMesh.userData.setDisplay(opts);
      if (Object.prototype.hasOwnProperty.call(opts, 'secondsToTick')) {
        fundtafelStand.secondsToTick = opts.secondsToTick === null ? null : Math.ceil(opts.secondsToTick);
      }
      if (opts.scores) {
        if (opts.scores.west != null) fundtafelStand.scores.west = opts.scores.west;
        if (opts.scores.east != null) fundtafelStand.scores.east = opts.scores.east;
      }
      if (opts.switches) {
        if (opts.switches.north != null) fundtafelStand.switches.north = opts.switches.north;
        if (opts.switches.middle != null) fundtafelStand.switches.middle = opts.switches.middle;
        if (opts.switches.south != null) fundtafelStand.switches.south = opts.switches.south;
      }
      return getFundtafel();
    }
    function getFundtafel() {
      return {
        secondsToTick: fundtafelStand.secondsToTick,
        scores: { west: fundtafelStand.scores.west, east: fundtafelStand.scores.east },
        switches: {
          north: fundtafelStand.switches.north,
          middle: fundtafelStand.switches.middle,
          south: fundtafelStand.switches.south,
        },
      };
    }
    const fundtafel = {
      id: 'fundtafel', variant: 'a', name: tafelMesh.name,
      x: TAFEL_X, y: TAFEL_Y, z: TAFEL_Z, yaw: 0,
      breite: TAFEL_BREITE, hoehe: TAFEL_HOEHE, tiefe: TAFEL_TIEFE,
      unten: TAFEL_Y - TAFEL_HOEHE / 2, oben: TAFEL_Y + TAFEL_HOEHE / 2,
      leseseiten: ['nord', 'sued'], station: 'mitte',
      mesh: tafelMesh,
      setDisplay: setFundtafel,
      getDisplay: getFundtafel,
      dispose: function () { tafelMesh.userData.dispose(); },
    };

    // --- Steuerhelfer um die vorhandenen Modulfunktionen ----------------------
    function setWeiche(stationId, route) {
      const w = weicheById[stationId];
      if (!w) throw new RangeError('Ruecklauf.setWeiche: unbekannte Station: ' + stationId);
      return w.setRoute(route);
    }
    function getWeichen() {
      const out = {};
      for (const w of sortierweichen) out[w.id] = w.getRoute();
      return out;
    }
    function setPult(pultId, state) {
      const p = pultById[pultId];
      if (!p) throw new RangeError('Ruecklauf.setPult: unbekanntes Bedienpult: ' + pultId);
      return p.setState(state);
    }
    function getPulte() {
      const out = {};
      for (const p of bedienpulte) out[p.id] = p.getState();
      return out;
    }
    function pulsMulde(muldeId) {
      const m = muldeById[muldeId];
      if (!m) throw new RangeError('Ruecklauf.pulsMulde: unbekannte Rückgabemulde: ' + muldeId);
      return m.pulse();
    }

    // =========================================================================
    // 9b · Dressing-Erweiterung (Dezember 2026): Gepäckkarren, Schildgalgen,
    //      Sünderuhren (Hero), Hallenbänke, Planencluster, Lichtbänder,
    //      Stützsäulen, Signalampeln.
    // =========================================================================
    function addKarren(x, z, yaw, variant) {
      place(A.gepaeckkarren, 'gepaeckkarren', x, z, yaw, { variant: variant || 'a' });
      solidBox(x, z, 0.9, 0.45, 0.95, { yaw: yaw || 0, walk: true, cover: true, karren: true });
      obstacleBox(x, z, yaw || 0, 0.9, 0.45, 'gepaeckkarren');
    }
    function addGantry(x, z, yaw, variant) {
      place(A.schildgantry, 'schildgantry', x, z, yaw, { variant: variant || 'a' });
      // Pfosten bei lokalen x = ±3 (SPAN 6), Querträger darüber.
      const c = Math.cos(yaw || 0), s = Math.sin(yaw || 0);
      for (const lx of [-3, 3]) {
        const p = { x: x + lx * c, z: z - lx * s };
        solidBox(p.x, p.z, 0.2, 0.2, 3.4, { wall: true, walk: false, gantry: true });
        obstacleBox(p.x, p.z, 0, 0.2, 0.2, 'schildgantry');
      }
      // Überkopf-Solid für den Querträger (unten frei).
      const along = Math.abs(c) > 0.5;
      solidBox(x, z, along ? 3.0 : 0.25, along ? 0.25 : 3.0, 3.55, {
        bottom: 3.25, wall: true, walk: false, gantry: true, teil: 'traeger',
      });
    }
    function addUhr(x, z, variant) {
      place(A.suenderuhr, 'suenderuhr', x, z, 0, { variant: variant || 'a' });
      solidBox(x, z, 0.55, 0.55, 3.2, { wall: true, walk: false, suenderuhr: true });
      obstacleBox(x, z, 0, 0.55, 0.55, 'suenderuhr');
    }
    function addBank(x, z, yaw, variant) {
      place(A.hallenbank, 'hallenbank', x, z, yaw, { variant: variant || 'a' });
      const along = Math.abs(Math.sin(yaw || 0)) > 0.5; // Länge in z-Richtung
      solidBox(x, z, along ? 0.45 : 1.2, along ? 1.2 : 0.45, 0.45, { walk: true, bank: true });
    }
    function addPlane(x, z, yaw, variant) {
      place(A.planencluster, 'planencluster', x, z, yaw, { variant: variant || 'a' });
      const rot = Math.abs(Math.sin(yaw || 0)) > 0.5;
      const hx = rot ? 0.9 : 1.3, hz = rot ? 1.3 : 0.9;
      solidBox(x, z, hx, hz, 1.1, { walk: true, cover: true, plane: true });
      obstacleBox(x, z, yaw || 0, hx, hz, 'planencluster');
    }
    function addBand(x, y, z, yaw, variant) {
      place(A.lichtband, 'lichtband', x, z, yaw, { y: y, variant: variant || 'a' });
    }
    function addSaeule(x, z, variant) {
      place(A.stuetzsaeule, 'stuetzsaeule', x, z, 0, { variant: variant || 'a' });
      solidBox(x, z, 0.3, 0.3, DECKE_Y, { wall: true, walk: false, saeule: true });
      obstacleBox(x, z, 0, 0.3, 0.3, 'stuetzsaeule');
    }
    function addAmpel(x, z, variant) {
      place(A.signalampel, 'signalampel', x, z, 0, { variant: variant || 'a' });
      solidBox(x, z, 0.2, 0.2, 2.6, { wall: true, walk: false, ampel: true });
      obstacleBox(x, z, 0, 0.2, 0.2, 'signalampel');
    }

    // Sünderuhren als Hero-Landmarken an den diagonalen Ecken (Sichtachsen
    // über die Quergänge), je eine Teamvariante.
    addUhr(-24, 70, 'a');
    addUhr(24, -70, 'b');

    // Schildgalgen über den Seitengängen bei (∓60, 0), Spannweite in z.
    addGantry(-60, 0, HPI, 'a');
    addGantry(60, 0, HPI, 'b');

    // Gepäckkarren an den Stationszugängen (west/ost gespiegelt).
    for (const st of STATION_DEFS) {
      addKarren(-44, st.z + 7, HPI, 'a');
      addKarren(44, st.z + 7, -HPI, 'b');
      addAmpel(-16.8, st.z - 7, 'a');
      addAmpel(16.8, st.z + 7, 'b');
    }

    // Hallenbänke in den Seitengängen (Reihe an der Wand, Blick zur Mitte).
    const bankZ = [-40, -14, 14, 40];
    for (const bx of [-57, 57]) {
      for (let i = 0; i < bankZ.length; i++) {
        addBank(bx, bankZ[i], bx < 0 ? -HPI : HPI, ['a', 'b', 'c', 'a'][i]);
      }
    }

    // Stützsäulen frei im Feld (Struktur-Akzente zwischen den Stationen).
    const saeulenSpots = [[-48, -24, 'a'], [48, -24, 'b'], [-48, 24, 'c'], [48, 24, 'a']];
    for (const [sx, sz, sv] of saeulenSpots) addSaeule(sx, sz, sv);

    // Planencluster in den Ecken und am Südbogen.
    addPlane(-96, -68, 0.4, 'a');
    addPlane(96, 68, -0.4, 'b');
    addPlane(-96, 68, -0.3, 'c');
    addPlane(96, -68, 0.3, 'a');
    addPlane(-30, 78, 0, 'b');
    addPlane(30, 78, 0, 'c');

    // Lichtbänder als Halle-decke: zwei Reihen (x = ∓30), 7 Stück je Reihe.
    for (const lx of [-30, 30]) {
      for (let i = 0; i < 7; i++) {
        const lz = -72 + i * 24;
        addBand(lx, 9.5, lz, 0, i % 3 === 0 ? 'a' : (i % 3 === 1 ? 'b' : 'c'));
      }
    }

    // =========================================================================
    // 10 · Licht, Backen, Himmel/Dunst, Rim
    // =========================================================================
    const lightHolder = new T.Group();
    lightHolder.name = 'Ruecklauf16_Lichter';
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

    // Ecke (±80, 60) als Set-Dressing besetzen: Südbogen war eine große leere
    // Rückwand. Uhr + Bänke + Karren + Ampel + Säule + Lichtband, gespiegelt zu
    // x = 0 (Dezember 2026).
    for (const sx of [-1, 1]) {
      addUhr(sx * 80, 60, sx < 0 ? 'a' : 'b');
      addBank(sx * 74, 56, HPI, 'a');
      addBank(sx * 86, 56, HPI, 'b');
      addKarren(sx * 80, 66, sx < 0 ? 0 : Math.PI, 'b');
      addAmpel(sx * 72, 66, 'a');
      addSaeule(sx * 88, 52, 'c');
      addBand(sx * 80, 9.5, 60, 0, 'b');
    }

    scene.add(root);
    root.updateMatrixWorld(true);

    // Frisch-Module: statische Teile verschmelzen (Draw-Calls senken), dann
    // Backen.
    const mergeTargets = [];
    for (const w of sortierweichen) mergeTargets.push({ root: w.mesh, variant: w.variant });
    for (const b of auslaufbaender) mergeTargets.push({ root: b.mesh, variant: b.variant });
    for (const m of rueckgabemulden) mergeTargets.push({ root: m.mesh, variant: m.variant });
    for (const p of bedienpulte) mergeTargets.push({ root: p.mesh, variant: p.variant });
    mergeTargets.push({ root: tafelMesh, variant: 'a' });
    for (const t of mergeTargets) mergeStaticModule(T, t.root, t.variant);

    // Animierte / umschaltbare Gruppen vor dem Backen ausnehmen.
    for (let i = 0; i < keepGroups.length; i++) markNoBake(keepGroups[i]);

    let baked = null;
    try {
      root.updateMatrixWorld(true);
      baked = bakeWorld(T, root);
    } catch (err) {
      baked = null;
      if (window.console) console.warn('[Ruecklauf] Statisches Backen übersprungen:', err);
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

    // Gedämpfter Hallenhorizont (von innen nur an den Oberlichtern sichtbar).
    try {
      scene.background = new T.Color(SKY_COLOR);
      scene.fog = new T.FogExp2(SKY_COLOR, FOG_DENSITY);
    } catch (_) { /* Hintergrund ist optional */ }

    // Kühler Oberlicht-Rim für alle Standard-Materialien der Szene.
    if (window.GCAtmos) {
      try {
        window.GCAtmos.setRimColor(RIM.color, RIM.intensity, RIM.power, T);
        window.GCAtmos.applyRimToScene(scene);
        window.GCAtmos.autoAttach(scene, 2500);
      } catch (e) { console.warn('[Ruecklauf] Rim fehlgeschlagen:', e); }
    }

    // --- Dressing-Atmosphäre (nach dem Backen, damit sie im Root bleibt) ---
    // Bodennebel in kühlem Hallagrau über dem Hallenboden.
    let fogCtl = null;
    if (window.GCAtmos && window.GCAtmos.makeGroundFog) {
      try {
        fogCtl = window.GCAtmos.makeGroundFog(T, {
          size: 120, color: 0x8fa8b8, density: 0.5, layers: 3, yBase: 0.25, heightSpread: 0.8,
        });
        root.add(fogCtl.group);
      } catch (e) { if (window.console) console.warn('[Ruecklauf] Bodennebel fehlgeschlagen:', e); }
    }

    // Hallenstaub: 400 Points, treiben langsam in der Hallenluft (Wrap an den
    // Rändern, sanftes Auf und Ab).
    const DUST_N = 400;
    const dustPos = new Float32Array(DUST_N * 3);
    for (let i = 0; i < DUST_N; i++) {
      dustPos[i * 3] = -100 + Math.random() * 200;
      dustPos[i * 3 + 1] = 0.5 + Math.random() * 10.5;
      dustPos[i * 3 + 2] = -80 + Math.random() * 160;
    }
    const dustGeo = new T.BufferGeometry();
    dustGeo.setAttribute('position', new T.BufferAttribute(dustPos, 3));
    const dustMat = new T.PointsMaterial({
      color: 0xcfe0e8, size: 0.09, transparent: true, opacity: 0.4,
      depthWrite: false, sizeAttenuation: true,
    });
    const dust = new T.Points(dustGeo, dustMat);
    dust.name = 'Ruecklauf_Hallenstaub';
    dust.frustumCulled = false;
    root.add(dust);

    // Ambient-Sound-Timer (dezente Einmal-Klänge über GC.Sound, wenn vorhanden).
    let sndTakt = 2;
    let sndBell = 25 + Math.random() * 25;

    // Hallenboden durchgehend y = 0. Der Wartungssteg (y = 4) und die beiden
    // Stegtreppen (0 → 4) liegen als begehbare Solids darüber (supportAt in
    // game.js); heightAt bleibt eben.
    function heightAt(x, z) { return FLOOR_Y; }

    let beltTravel = 0;
    function update(dt, elapsed) {
      const t = elapsed || 0;
      const d = Number.isFinite(dt) && dt > 0 ? dt : 0;
      for (let i = 0; i < lichter.length; i++) {
        const L = lichter[i];
        L.light.intensity = L.base + L.amp * Math.sin(t * L.speed + L.phase);
      }
      acht.update(d);
      beltTravel += d * BELT_SPEED;
      for (let i = 0; i < auslaufbaender.length; i++) {
        if (auslaufbaender[i].mesh.setBeltTravel) auslaufbaender[i].mesh.setBeltTravel(beltTravel);
      }
      for (let i = 0; i < rueckgabemulden.length; i++) {
        if (rueckgabemulden[i].mesh.userData.update) rueckgabemulden[i].mesh.userData.update(d);
      }
      // Dressing-Atmosphäre: Nebel, Hallenstaub, Ambient-Sound.
      if (fogCtl) fogCtl.update(d, t);
      const dp = dustGeo.attributes.position;
      const arr = dp.array;
      for (let i = 0; i < DUST_N; i++) {
        let x = arr[i * 3] + (0.12 + (i % 5) * 0.03) * d;
        if (x > 100) x -= 200;
        arr[i * 3] = x;
        arr[i * 3 + 1] += Math.sin(t * 0.4 + i) * 0.0015;
      }
      dp.needsUpdate = true;
      if (window.GC && window.GC.Sound) {
        sndTakt -= d;
        if (sndTakt <= 0) {
          window.GC.Sound.play('takt', 0.04);
          sndTakt = 4;
        }
        sndBell -= d;
        if (sndBell <= 0) {
          window.GC.Sound.play('bell', 0.05);
          sndBell = 40 + Math.random() * 30;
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
      // Weichenduell: Weichen, Pulte, Bänder, Mulden, Fundtafel + Steuerhelfer + Regeln.
      sortierweichen: sortierweichen,
      weichen: sortierweichen,
      bedienpulte: bedienpulte,
      pulte: bedienpulte,
      auslaufbaender: auslaufbaender,
      rueckgabemulden: rueckgabemulden,
      mulden: rueckgabemulden,
      fundtafel: fundtafel,
      setWeiche: setWeiche,
      getWeichen: getWeichen,
      setPult: setPult,
      getPulte: getPulte,
      pulsMulde: pulsMulde,
      setFundtafel: setFundtafel,
      getFundtafel: getFundtafel,
      ruecklaufRegeln: RUECKLAUF_REGELN,
      weichenduellRegeln: RUECKLAUF_REGELN,
      // Baustein-Daten für Tests und Übersicht.
      hallenboden: hallenboden,
      hallenschale: hallenschale,
      startbuchten: startbuchten,
      blickblenden: blickblenden,
      seitengaenge: seitengaenge,
      quergaenge: quergaenge,
      gepaeckstapel: gepaeckstapel,
      wartungssteg: wartungssteg,
      stegtreppen: stegtreppen,
      spawnpunkte: spawnpunkte,
      teams: teams,
      lichter: lichter.map(function (L) { return L.light; }),
      // Karten-Kennung für Menü/Lobby (Level 16).
      id: MAP_ID,
      mapId: MAP_ID,
      name: LOBBY_ENTRY.subtitle,
      title: LOBBY_ENTRY.title,
      level: LEVEL,
      lobbyEntry: LOBBY_ENTRY,
    };
  }

  window.Ruecklauf = {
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
    STATION_DEFS: STATION_DEFS,
    BUCHT_DEFS: BUCHT_DEFS,
    BLENDE_DEFS: BLENDE_DEFS,
    SEITENGANG_DEFS: SEITENGANG_DEFS,
    QUERGANG_DEFS: QUERGANG_DEFS,
    TREPPE_DEFS: TREPPE_DEFS,
    SPAWN_Z: SPAWN_Z,
    SPAWN_MARKER: SPAWN_MARKER,
    STATION_Z: STATION_Z,
    RUECKLAUF_REGELN: RUECKLAUF_REGELN,
    WEICHENDUEL_REGELN: RUECKLAUF_REGELN,
    TAKT_SECONDS: TAKT_SECONDS,
    VORLAUF_SECONDS: VORLAUF_SECONDS,
    HALTE_SECONDS: HALTE_SECONDS,
    SPIELZEIT_SECONDS: SPIELZEIT_SECONDS,
    PUNKTE_ZUM_SIEG: PUNKTE_ZUM_SIEG,
    RESPAWN_SECONDS: RESPAWN_SECONDS,
    TEAM_MIN: TEAM_MIN,
    TEAM_MAX: TEAM_MAX,
    SPAWNS_PRO_TEAM: SPAWNS_PRO_TEAM,
    STEG_Y: STEG_Y,
    STEG_BOTTOM: STEG_BOTTOM,
    TAFEL_Y: TAFEL_Y,
    LICHT_DEFS: LICHT_DEFS,
    RIM: RIM,
    SKY_COLOR: SKY_COLOR,
    FOG_DENSITY: FOG_DENSITY,
  };

  // Rim-Ton dieser Seite auf kühles Oberlicht-Weiß setzen, sobald sie als
  // Rücklauf lädt (?map=ruecklauf) – wie freifahrt.js: ruecklauf.js wird immer
  // geladen, daher hier die URL-Prüfung; die Szene kommt aus game.js
  // (window.MoonGame.scene) und wird kurz gepollt.
  (function () {
    if (!/([?&])map=ruecklauf\b/i.test(location.search)) return;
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
