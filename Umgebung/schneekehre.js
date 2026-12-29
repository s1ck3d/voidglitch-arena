// Schneekehre – Level 13, Schlittenziehen, URL ?map=schneekehre – Karten-Builder.
//
// Vertrag wie Umgebung/klanggarten.js (window.Klanggarten.build) bzw.
// Umgebung/scherbenhof.js (window.Scherbenhof.build):
//   window.Schneekehre.build(T, scene, assets) -> {
//     group, items, obstacles, solids, ladders, playerRadius, update,
//     heightAt, bounds, spawns,
//     zugschlitten, schlitten, zielbuchten, spawnmarken,
//     updateSchlitten, resetSchlitten, getSchlitten, pruefeZiel,
//     schneekehreRegeln,
//     grundplattte-Daten: terrassen, laubenstege, rampen (terrassenrampen),
//     marktstaende, schneebaenke, dorfuhrbogen, ziellaternen, startchalets,
//     id, mapId, name, title, level, lobbyEntry
//   }
//
// Die Modus-Spiellogik des Schlittenziehens (2 m/s, 6 m Radius, Stillstand bei
// leerem oder umkämpftem Kreis, 150 s Rundenzeit, Kartenhälfte bei Zeitablauf,
// höchstens drei Runden, zwei Rundensiege für den vorzeitigen Matchsieg,
// Respawn-Warteschlange) steckt NICHT in game.js. Der Builder liefert die
// bewegliche Szene (zugschlitten = Modell mit update(dt, players) / reset()),
// die zwei Zielbuchten (zielbuchten = Daten + Modell mit
// checkSledCrossing(vorher, nachher)), die acht Spawnmarker (a–h) und das
// Regelwerk als Daten (schneekehreRegeln). Die Helfer updateSchlitten(dt,
// players), resetSchlitten(), getSchlitten() und pruefeZiel(vorher, nachher)
// schalten nur Modell und Datenfelder um; Punkte, Runden und Besitz zählt der
// Builder nicht.
//
// Achsen: Konzept x → Spiel x, Konzept z → Spiel z, Konzept y → Spiel y.
// Nord = −z, Süd = +z, West = −x, Ost = +x. Kartenvolumen 115,2 × 18 × 76,8 m
// (+20 % gegenüber dem Konzept: alle Horizontalmaße ×1,2, Höhen unverändert):
// x −57,6…+57,6, z −38,4…+38,4. Straßenhöhe y = 0; obere begehbare Ebene
// (Terrassen und Laubenstege) y = 4. Die Bausteine werden mit
// scale.set(1.2, 1, 1.2) gesetzt; Models/js/schneekehre/zugschlitten.js und
// zielbucht.js bekommen die Zielweite über options.goalX (38,4). Der Grundriss
// ist um 180° rotationssymmetrisch ((x, z, yaw) → (−x, −z, yaw + π), bei Boxen
// yaw mod π); er ist außerdem an beiden Hauptachsen spiegelsymmetrisch.
//
// Die 14 Bausteine liegen in Models/js/schneekehre/ und kommen über das
// klassische Bündel Umgebung/assets/schneekehre-assets.bundle.js als
// window.SCHNEEKEEHRE_ASSETS. Die Maße unten sind die Modellmaße (Konzept);
// der Builder skaliert horizontal ×1,2 (scale.set(1.2, 1, 1.2)), die
// Weltkoordinaten stehen im Layout-Abschnitt. (Ursprung unten mittig,
// y = 0 = Modellstandfläche; Ausnahmen: Grundplatte — Box 96 × 1 × 64, Mitte
// y = −0,5, Oberkante y = 0; Schlittenbahn — Oberkante lokal y = 0, 5 cm
// stark; Zugschlitten — Ursprung Schlittenmitte auf Straßenhöhe,
// userData.state/direction, update(dt, players), reset(), Zielweite über
// options.goalX (Standard 32, hier 38,4); Zielbucht — setzt position.x selbst
// auf ±32, Oberkante y = 0, checkSledCrossing(vorher, nachher) rechnet über
// matrixWorld (Scale wirkt mit); Startchalet — Ursprung Straßenhöhe mittig,
// Variante a West / b Ost; Spawnmarker — a–d West, e–h Ost, setzt
// Position/Drehung selbst, unsichtbar, lokales −Z ist vorwärts; Terrasse —
// setzt Position (0, 4, ±22) und Drehung selbst (Builder setzt z auf ±26,4),
// lokale Lauffläche y = 0; Terrassenrampe — Ursprung Mitte Grundfläche auf
// Straßenhöhe, Variante a West (a/b) bei x = ∓38, Fuß außen, Anstieg nach
// innen; Laubensteg — Ursprung Mitte Deckfläche (lokal y = 0 = Lauffläche,
// Deck 0,50 m darunter, Aufbau bis +3,50, keine Geometrie unterhalb −0,50 →
// stützenfreie Durchfahrt); Marktstand — Ursprung Straßenhöhe, Verkaufsseite
// −Z (bei z = +13 yaw 0, bei z = −13 yaw π), userData.colliders; Schneebank —
// Ursprung Straßenhöhe mittig, Variante a/b gespiegelt; Dorfuhrbogen —
// Nullpunkt X = Z = 0, Pfeiler bei z = ±7,2, Sockelrand |z| ≥ 6,4;
// Ziellaterne — setzt Position selbst: a West (−32, −5) Blau/Doppelwinkel,
// b Ost (+32, +5) Orange/Raute; der Builder setzt Position ±38,4/±6).
// Texturen: Models/js/schneekehre/ bringt keine mit → Schneekristall-Feinkorn
// (makeSchneeTexture/applySchneeUV/applyProtoTextures, Name
// Schneekehre_Schneekristall) auf allen nicht leuchtenden Materialien ohne map.
//
// Layout (Konzept/Level13-Schneekehre-Konzept.md, vergrößert ×1,2):
//   Boden    1 Grundplatte 115,2 × 1 × 76,8 (Oberkante y = 0) + 1 Randkulisse
//            (Zäune bei z = ±33 und x = ±57,408 → 4 Außen-Solids, 18 hoch).
//   Bahn     1 Schlittenbahn 76,8 × 0,05 × 7,2 auf z = 0, x −38,4…+38,4, bündig.
//   Sled     1 Zugschlitten (3,6 × 1,6 × 2,64) bei (0, 0, 0), kollisionsfrei.
//   Ziele    2 Zielbuchten (4,8 × 0,05 × 9,6) bei x = ±38,4 (a West, b Ost),
//            2 Ziellaternen (0,96 × 4,5 × 0,96) bei (−38,4, −6) und (+38,4, +6).
//   Chalets  2 Startchalets (14,4 × 5 × 16,8) bei x = ±50,4: geschlossene Front zur
//            Bahn (x = ∓43,584), Nord-/Südausgänge 3,72 × 2,60 m bei z = ±7,896.
//            8 Spawnmarker a–h bei (±50,4, z) für z = −6, −2,4, +2,4, +6.
//   Uhr      1 Dorfuhrbogen (3,6 × 7 × 19,2) bei (0, 0): Pfeiler bei z = ±8,64
//            (Sockel |z| 7,68…9,6 → außerhalb 6 m Radius), Durchfahrt 15,36 × 3,18.
//   Stege    2 Laubenstege (6 × 3,5 × 45,6) bei x = ±21,6, Deck y = 4 (unten 3,5),
//            stützenfreie Durchfahrt, Geländer x = ±21,6 ± 2,916.
//   Terrassen 2 Terrassen (76,8 × 0,5 × 7,2) bei z = ±26,4, Lauffläche y = 4 (unten
//            3,5), Innen-Geländer mit zwei 6-m-Öffnungen bei x = ±21,6, nicht
//            begehbare Außen-/Stirngeländer, Stirn-Öffnungen 4,8 m für Rampen.
//   Rampen   4 Terrassenrampen (14,4 × 4 × 4,8) bei (±45,6, ±26,4): Fuß |x| = 52,8,
//            oben |x| = 38,4 (y = 4), Steigung 4/14,4.
//   Gassen   4 Marktstände (6 × 3 × 4,8) bei (±7,2, ±15,6): Rückwand, Verkaufstheke
//            (1,10 hoch, Deckung), Pfosten, Dach; 4 Schneebänke (7,2 × 1,4 × 2,4)
//            bei (±31,2, ±16,8): feste Box-Deckung.
(function (window) {
  'use strict';

  const SCALE = 1.2;             // +20 % in der Grundfläche (Höhen bleiben)
  const BOUNDS = { minX: -57.6, maxX: 57.6, minZ: -38.4, maxZ: 38.4 };
  const MAP_ID = 'schneekehre';
  const LEVEL = 13;
  const PLAYER_RADIUS = 0.45;
  const STREET_Y = 0;
  const DECK_Y = 4;              // begehbare obere Ebene (Terrassen, Stege)
  const DECK_T = 0.5;            // Decks 0,50 m stark
  const DECK_BOTTOM = DECK_Y - DECK_T; // 3,50: Unterkante der Decks
  const RAIL_H = 1.1;
  const RAIL_TOP = DECK_Y + RAIL_H;    // 5,10
  const RAIL_T = 0.096;                // halbe Dicke der Geländer-Solids (0,08 × 1,2)

  // Dorfstraße (Schlittenbahn) und Ziele.
  const TRACK_HALF_X = 38.4;
  const TRACK_HALF_Z = 3.6;
  const TRACK_LEN = 76.8, TRACK_W = 7.2, TRACK_T = 0.05;
  const GOAL_X = 38.4;
  const ZIEL_HALF_X = 2.4;       // 4,8 m tief (entlang x)
  const ZIEL_HALF_Z = 4.8;       // 9,6 m breit (entlang z)
  const ZIEL_T = 0.05;

  // Modus Schlittenziehen: 2 m/s, 6 m Radius, 150 s, höchstens 3 Runden.
  const SCHLITTEN_TEMPO = 2;
  const PUSH_RADIUS = 6;
  const RUNDENZEIT = 150;
  const MAX_RUNDEN = 3;
  const RUNDENSICGE_ZUM_MATCHSIEG = 2;
  const RESPAWN_SEKUNDEN = 6;
  const TEAM_GROESSE = 4;

  // Außenkulisse: Zäune der Randkulisse.
  const FENCE_Z = 33.0, FENCE_X = 57.408, FENCE_T = 0.192, FENCE_H = 18;

  // Startchalets bei x = ±50,4 (14,4 × 5 × 16,8).
  const CHALET_X = 50.4;
  const CHALET_WALL_X = 6.624, CHALET_WALL_HX = 0.192, CHALET_WALL_HZ = 8.052;
  const CHALET_WALL_H = 3.48;
  const CHALET_END_Z = 7.896, CHALET_END_HX = 0.156;
  const CHALET_DOOR_HW = 1.86, CHALET_DOOR_H = 2.6;
  const CHALET_WING_HX = 2.478, CHALET_WING_X = 4.338;
  const CHALET_LINTEL_TOP = 5.0;
  const CHALET_ROOF_BOTTOM = 3.3, CHALET_ROOF_TOP = 5.0, CHALET_ROOF_HX = 7.2, CHALET_ROOF_HZ = 8.4;
  const SPAWN_X = 50.4;
  const SPAWN_ZS = [-6, -2.4, 2.4, 6];

  // Dorfuhrbogen bei (0, 0): Pfeiler bei z = ±8,64.
  const UHR_PIER_Z = 8.64;
  const UHR_PIER_HX = 1.392, UHR_PIER_HZ = 0.96, UHR_PIER_TOP = 3.48;
  const UHR_ARCH_HX = 0.804, UHR_ARCH_HZ = 9.348, UHR_ARCH_BOTTOM = 3.18, UHR_ARCH_TOP = 7.0;

  // Ziellaternen: West (−38,4, −6) a, Ost (+38,4, +6) b.
  const LATERNE_OFF = 6;
  const LATERNE_HALF = 0.48, LATERNE_TOP = 4.5;

  // Terrassen bei z = ±26,4 (76,8 × 0,5 × 7,2) und ihre Geländer.
  const TERRASSE_Z = 26.4;
  const TERRASSE_HALF_X = 38.4, TERRASSE_HALF_Z = 3.6;
  const TERRASSE_RAIL_OFF = 3.516;     // Außen- und Innengeländer (halbe Breite − 0,084)
  const TERRASSE_RAIL_SEG = 6.9;       // Innengeländer-Segment außen: 13,8 m
  const TERRASSE_RAIL_MID = 18.6;      // mittleres Innensegment x −18,6…+18,6
  const TERRASSE_END_RAIL_Z = 2.958, TERRASSE_END_RAIL_HZ = 0.558;

  // Laubenstege bei x = ±21,6 (6 × 3,5 × 45,6), Deck y = 4.
  const STEG_X = 21.6;
  const STEG_HALF_X = 3.0, STEG_HALF_Z = 22.8;
  const STEG_RAIL_X = 2.916;           // Geländer: 3,00 − 0,084
  const STEG_AUFBAU_H = 3.5;           // First/Schnee lokal 3,50 über Deck

  // Terrassenrampen bei (±45,6, ±26,4): 14,4 × 4 × 4,8, Fuß außen (|x| = 52,8), oben |x| = 38,4.
  const RAMP_X = 45.6, RAMP_Z = 26.4;
  const RAMP_HX = 7.2, RAMP_HZ = 2.4;
  const RAMP_Y0 = 2;                   // Mitte: y0 = 2, Steigung ±(4/14,4) → 0 bzw. 4
  const RAMP_SLOPE = DECK_Y / (2 * RAMP_HX); // 4/14,4 = 0,2778

  // Marktstände bei (±7,2, ±15,6): lokale Kollisionsmaße des Bausteins (×1,2).
  const MS_X = 7.2, MS_Z = 15.6;
  const MS_BACK = { lx: 0, lz: 2.088, hx: 2.808, hz: 0.144, top: 2.39 };
  const MS_COUNTER = { lx: 0, lz: -1.56, hx: 2.448, hz: 0.468, top: 1.10 };
  const MS_POSTS = [{ lx: -2.628, lz: -1.992, hx: 0.144, hz: 0.144, top: 2.76 }, { lx: 2.628, lz: -1.992, hx: 0.144, hz: 0.144, top: 2.76 }];
  const MS_ROOF = { lx: 0, lz: 0, hx: 3.0, hz: 2.4, bottom: 2.79, top: 3.0 };

  // Schneebänke bei (±31,2, ±16,8): 7,2 × 1,4 × 2,4.
  const SB_X = 31.2, SB_Z = 16.8;
  const SB_HX = 3.6, SB_HZ = 1.2, SB_TOP = 1.4;

  const CTF_FLAGS = [
    { id: 'rot', x: -26, y: DECK_Y, z: -TERRASSE_Z, yaw: Math.PI / 2 },
    { id: 'blau', x: 26, y: DECK_Y, z: TERRASSE_Z, yaw: -Math.PI / 2 },
  ];

  // Lobby-/Menü-Eintrag (Level 13, Capture the Flag).
  const LOBBY_ENTRY = {
    id: MAP_ID,
    param: 'map=' + MAP_ID,
    level: LEVEL,
    title: 'CTF-Schneekehre',
    subtitle: 'Verschneites Alpendorf mit dem letzten Schlitten',
    mode: 'ctf',
    size: '115,2 × 76,8 m',
    spawns: 8,
    teams: 2,
    runden: MAX_RUNDEN,
  };

  // Teams: West Kobaltblau mit weißem Doppelwinkel, Ost Korallorange mit weißer Raute.
  // Die Zustandswerte des Schlittens heißen 'west'/'east'.
  const TEAM_DEFS = [
    { id: 'west', name: 'Kobalt', symbol: 'doppelwinkel', form: 'doppelwinkel', color: '#2457C5', seite: 'west', chaletX: -CHALET_X, zielX: GOAL_X, schiebtNach: 1 },
    { id: 'east', name: 'Koralle', symbol: 'raute', form: 'raute', color: '#E85B38', seite: 'ost', chaletX: CHALET_X, zielX: -GOAL_X, schiebtNach: -1 },
  ];

  // Regelwerk des Schlittenziehens (nur Daten – die Durchsetzung fehlt in game.js).
  const SCHNEEKEEHRE_REGELN = {
    modus: 'schlittenziehen',
    teamGroesse: TEAM_GROESSE,
    spielfeld: { breite: 115.2, tiefe: 76.8 },
    bahn: { startX: 0, westX: -GOAL_X, ostX: GOAL_X, laenge: TRACK_LEN, breite: TRACK_W, z: 0, hoehe: STREET_Y },
    ziele: {
      west: { x: -GOAL_X, owner: 'west', winner: 'east' },
      ost: { x: GOAL_X, owner: 'east', winner: 'west' },
    },
    schlitten: {
      startX: 0, startZ: 0,
      geschwindigkeit: SCHLITTEN_TEMPO,   // 2 m/s
      schiebeRadius: PUSH_RADIUS,         // 6 m
      strassenHoehe: STREET_Y,
      hoehenToleranz: 0.1,                // obere Ebene (Stege/Terrassen, y = 4) zählt nicht mit
      einTeamImKreis: 'fahrt',            // genau ein Team im Kreis → fährt in dessen Richtung
      beideTeamsImKreis: 'stillstand',
      niemandImKreis: 'stillstand',
      mehrerePersonen: 'keineBeschleunigung',
      obereEbeneZaehltNicht: true,
      richtung: { west: 1, east: -1 },    // West schiebt nach Osten (+x), Ost nach Westen (−x)
      zielX: GOAL_X,
    },
    rundenzeit: RUNDENZEIT,               // 150 s
    zeitablauf: 'kartenhaelfte',          // Team mit Schlitten in gegnerischer Hälfte gewinnt
    zeitablaufMitte: 'unentschieden',     // x === 0 → Runde unentschieden
    maxRunden: MAX_RUNDEN,                // höchstens 3 Runden
    rundensiegeZumMatchsieg: RUNDENSICGE_ZUM_MATCHSIEG, // 2 Rundensiege entscheiden vorzeitig
    gleichstandMatch: 'remis',
    rundenReset: { schlitten: 'mitte', teams: 'spawns', runde: 1 },
    respawnSekunden: RESPAWN_SEKUNDEN,    // 6 s
    spawnsProTeam: TEAM_GROESSE,
    spawnWarteschlange: true,             // sind alle Marker belegt, wartet der Respawn
    spawnmarker: ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h'],
    teams: TEAM_DEFS.map(function (t) {
      return { id: t.id, name: t.name, symbol: t.symbol, form: t.form, color: t.color, seite: t.seite, schiebtNach: t.schiebtNach };
    }),
  };

  // Spawnpunkte: a–d Westchalet (x = −42), e–h Ostchalet (x = +42); jeweils von
  // Nord nach Süd bei z = −5, −2, +2, +5. Marker mit z < 0 blicken nach Norden
  // (Spiel-yaw π: Vorwärts = (sin yaw, cos yaw) = (0, −1)), Marker mit z > 0
  // nach Süden (yaw 0). Die Chalet-Ausgänge liegen an den Z-Seiten.
  const SPAWN_DEFS = [
    { marker: 'a', x: -SPAWN_X, z: SPAWN_ZS[0], yaw: Math.PI, team: 'west', exit: 'nord' },
    { marker: 'b', x: -SPAWN_X, z: SPAWN_ZS[1], yaw: Math.PI, team: 'west', exit: 'nord' },
    { marker: 'c', x: -SPAWN_X, z: SPAWN_ZS[2], yaw: 0, team: 'west', exit: 'sued' },
    { marker: 'd', x: -SPAWN_X, z: SPAWN_ZS[3], yaw: 0, team: 'west', exit: 'sued' },
    { marker: 'e', x: SPAWN_X, z: SPAWN_ZS[0], yaw: Math.PI, team: 'east', exit: 'nord' },
    { marker: 'f', x: SPAWN_X, z: SPAWN_ZS[1], yaw: Math.PI, team: 'east', exit: 'nord' },
    { marker: 'g', x: SPAWN_X, z: SPAWN_ZS[2], yaw: 0, team: 'east', exit: 'sued' },
    { marker: 'h', x: SPAWN_X, z: SPAWN_ZS[3], yaw: 0, team: 'east', exit: 'sued' },
  ];

  // Zielbuchten: a im Westen (gehört West, Sieger Ost), b im Osten (gehört Ost, Sieger West).
  const ZIELBUCHT_DEFS = [
    { id: 'west', variant: 'a', x: -GOAL_X, owner: 'west', winner: 'east', outward: -1 },
    { id: 'east', variant: 'b', x: GOAL_X, owner: 'east', winner: 'west', outward: 1 },
  ];

  // Ziellaternen: a West (Kobaltblau, Doppelwinkel) bei (−32, −5), b Ost (Korallorange, Raute) bei (+32, +5).
  const LATERNE_DEFS = [
    { id: 'west', variant: 'a', team: 'west', x: -GOAL_X, z: -LATERNE_OFF, symbol: 'doppelwinkel', color: '#2457C5' },
    { id: 'east', variant: 'b', team: 'east', x: GOAL_X, z: LATERNE_OFF, symbol: 'raute', color: '#E85B38' },
  ];

  // Marktstände: Verkaufsseite −Z; bei z = +13 yaw 0, bei z = −13 yaw π.
  // Variante a (rot) auf der Diagonalen (x·z > 0), b (grün) auf der anderen.
  const MARKTSTAND_DEFS = [];
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      MARKTSTAND_DEFS.push({
        id: (sx < 0 ? 'west' : 'ost') + '-' + (sz < 0 ? 'nord' : 'sued'),
        x: sx * MS_X, z: sz * MS_Z,
        yaw: sz > 0 ? 0 : Math.PI,
        variant: sx * sz > 0 ? 'a' : 'b',
      });
    }
  }

  // Schneebänke: West (x < 0) Variante a, Ost (x > 0) Variante b.
  const SCHNEEBANK_DEFS = [];
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      SCHNEEBANK_DEFS.push({
        id: (sx < 0 ? 'west' : 'ost') + '-' + (sz < 0 ? 'nord' : 'sued'),
        x: sx * SB_X, z: sz * SB_Z,
        variant: sx < 0 ? 'a' : 'b',
      });
    }
  }

  // Terrassenrampen: West (x = −38) Variante a, Ost (x = +38) Variante b.
  const RAMP_DEFS = [];
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      RAMP_DEFS.push({
        id: (sx < 0 ? 'west' : 'ost') + '-' + (sz < 0 ? 'nord' : 'sued'),
        x: sx * RAMP_X, z: sz * RAMP_Z,
        variant: sx < 0 ? 'a' : 'b',
        yaw: sx < 0 ? 0 : Math.PI,
        seite: sx < 0 ? 'west' : 'ost',
      });
    }
  }

  // Alpine Winterstimmung: kalter blauer Himmel, warme Sonne, Schnee-Rim.
  const RIM = { color: 0xdcecff, intensity: 0.30, power: 3.0 };
  const SKY_COLOR = 0xb9d4ec;
  const FOG_DENSITY = 0.0021;

  // ---------------------------------------------------------------------------
  // Statisches Backen (Draw-Call-Reduktion, Bauart wie klanggarten.js)
  // ---------------------------------------------------------------------------
  // Der Builder klont je Variante EINEN Prototyp (Klone teilen Geometrie,
  // Materialien und Texturen) und verschmilzt danach alle statischen Meshes je
  // Material (+ Attribut-/Schatten-Signatur) zu einem Mesh. Nicht gebacken
  // werden Meshes mit userData.noBake – der Builder markiert vorher den ganzen
  // Teilbaum der keepGroups (Zugschlitten, Zielbuchten, Spawnmarker,
  // Ziellaternen, Lichter). Meshes mit negativem Matrix-Determinanten bekommen
  // beim Lesen eine umgekehrte Dreiecksreihenfolge. InstancedMesh mit
  // instanceColor (Dielen der Terrassen und Laubenstege) wird in eine
  // Vertex-Farb-Attribut umgerechnet (Material erhält vertexColors). Schlägt
  // das Backen fehl, bleibt der Baum stehen.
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
    merged.name = 'Schneekehre13_Gebaeude';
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
      mesh.name = 'Schneekehre_' + (b.material.name || 'Material');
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
  // Schneekristall-Textur (Feinkorn für alle Bausteine ohne eigene Textur)
  // ---------------------------------------------------------------------------
  // Die Bausteine in Models/js/schneekehre/ bringen keine Texturen mit; ohne
  // Karte wirken die großen Flächen (Schnee, Dächer, Dielen) flach. Diese
  // 128×128-Rauschtextur (Grau 0,84–1,0, Name Schneekehre_Schneekristall) wird
  // auf alle nicht leuchtenden MeshStandardMaterialien ohne map gelegt, mit
  // Box-Projektion in Metern (0,8 Kacheln je Meter), damit das Korn auf allen
  // Bausteinen gleich groß ist.
  const SCHNEE_TEXTURE_NAME = 'Schneekehre_Schneekristall';
  const SCHNEE_UV_SCALE = 0.8;
  let schneeTextureCache = null;

  function makeSchneeTexture(T) {
    if (schneeTextureCache) return schneeTextureCache;
    const N = 128;
    const data = new Uint8Array(N * N * 4);
    function hash(ix, iz) {
      const s = Math.sin(ix * 127.1 + iz * 311.7 + 0.41) * 43758.5453;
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
        const n = 0.5 * vnoise(u * 8, v * 8, 8) + 0.3 * vnoise(u * 16, v * 16, 16) + 0.2 * vnoise(u * 32, v * 32, 32);
        let val = 0.88 + 0.12 * n;
        // Eiskristalle: wenige helle/tiefe 2×2-Sprenkel
        const hx = Math.floor(x / 2), hz = Math.floor(z / 2);
        const speck = hash(hx + 7.3, hz + 13.9);
        if (speck > 0.986) val = Math.min(1, val + 0.07);
        else if (speck < 0.014) val = val * 0.95;
        const c = Math.max(0, Math.min(255, Math.round(val * 255)));
        const i = (z * N + x) * 4;
        data[i] = c; data[i + 1] = c; data[i + 2] = c; data[i + 3] = 255;
      }
    }
    const tex = new T.DataTexture(data, N, N, T.RGBAFormat);
    tex.name = SCHNEE_TEXTURE_NAME;
    tex.wrapS = T.RepeatWrapping;
    tex.wrapT = T.RepeatWrapping;
    tex.magFilter = T.LinearFilter;
    tex.minFilter = T.LinearMipmapLinearFilter;
    tex.generateMipmaps = true;
    if (T.SRGBColorSpace && 'colorSpace' in tex) tex.colorSpace = T.SRGBColorSpace;
    tex.needsUpdate = true;
    schneeTextureCache = tex;
    return tex;
  }

  // Box-Projektion in Metern (ersetzt vorhandene UVs, idempotent je Geometrie).
  function applySchneeUV(T, geo) {
    if (!geo || geo.userData.schneekehreSchneeUv) return;
    const pos = geo.attributes.position, nor = geo.attributes.normal;
    if (!pos || !nor) return;
    const uv = new Float32Array(pos.count * 2);
    for (let i = 0; i < pos.count; i++) {
      const nx = Math.abs(nor.getX(i)), ny = Math.abs(nor.getY(i)), nz = Math.abs(nor.getZ(i));
      let u, v;
      if (ny >= nx && ny >= nz) { u = pos.getX(i); v = pos.getZ(i); }        // oben/unten
      else if (nx >= nz) { u = pos.getZ(i); v = pos.getY(i); }               // +X/−X
      else { u = pos.getX(i); v = pos.getY(i); }                             // +Z/−Z
      uv[i * 2] = u * SCHNEE_UV_SCALE;
      uv[i * 2 + 1] = v * SCHNEE_UV_SCALE;
    }
    geo.setAttribute('uv', new T.BufferAttribute(uv, 2));
    geo.userData.schneekehreSchneeUv = true;
  }

  // Legt die Schneekristall-Textur auf alle passenden Materialien eines Prototyps.
  function applyProtoTextures(T, proto) {
    if (!proto || !proto.traverse) return 0;
    const tex = makeSchneeTexture(T);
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
        if (!e || (e.r + e.g + e.b) * eInt > 0.12) continue; // Leuchtmaterial
        m.map = tex;
        m.userData = m.userData || {};
        m.userData.schneeTexture = SCHNEE_TEXTURE_NAME;
        m.needsUpdate = true;
        added++;
        touched = true;
      }
      if (touched) applySchneeUV(T, o.geometry);
    });
    return added;
  }

  // Helle Winterstimmung: Standardlichter der Szene (Hemisphäre, Sonne, Fill)
  // auf kaltes, klares Tageslicht setzen, bevor die eigenen Lichter dazukommen.
  function tuneLights(scene) {
    scene.traverse(function (o) {
      if (o.isHemisphereLight) {
        o.color.setHex(0xf2f8ff);
        o.groundColor.setHex(0x98aabd);
        o.intensity = 0.92;
      } else if (o.isDirectionalLight) {
        if (o.castShadow) { o.color.setHex(0xfff3e0); o.intensity = 2.0; }
        else { o.color.setHex(0xbcd6f2); o.intensity = 0.5; }
      }
    });
  }

  // ---------------------------------------------------------------------------
  // Karten-Builder
  // ---------------------------------------------------------------------------
  function build(T, scene, A) {
    if (!T || !scene) throw new Error('Schneekehre.build: THREE und scene werden benötigt.');
    if (!A || !A.grundplatte || !A.randkulisse || !A.schlittenbahn || !A.zugschlitten ||
        !A.zielbucht || !A.startchalet || !A.spawnmarker || !A.terrasse ||
        !A.terrassenrampe || !A.laubensteg || !A.marktstand || !A.schneebank ||
        !A.dorfuhrbogen || !A.ziellaterne ||
        !A.tanne || !A.schneemann || !A.holzstapel || !A.dorfbrunnen || !A.wegelaterne || !A.rodelschlitten) {
      throw new Error('Schneekehre.build: window.SCHNEEKEEHRE_ASSETS fehlt oder unvollständig (schneekehre-assets.bundle.js noch nicht geladen?).');
    }

    try { tuneLights(scene); } catch (_) { /* Lichtstimmung ist optional */ }

    const root = new T.Group();
    root.name = 'Schneekehre13_Welt';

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
    // Box in lokalen Gruppenkoordinaten (Drehung yaw, wie THREE.rotation.y).
    function solidLocalBox(cx, cz, yaw, lx, lz, hx, hz, top, opts) {
      const c = Math.cos(yaw || 0), sn = Math.sin(yaw || 0);
      return solidBox(cx + lx * c + lz * sn, cz - lx * sn + lz * c, hx, hz, top, Object.assign({ yaw: yaw || 0 }, opts));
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
        if (typeof factory !== 'function') throw new Error('Schneekehre.build: Asset fehlt: ' + kind);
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
    const HSCALE = [SCALE, 1, SCALE];

    // =========================================================================
    // 1 · Grundplatte (115,2 × 1 × 76,8, Oberkante y = 0) und Schlittenbahn
    // =========================================================================
    place(A.grundplatte, 'grundplatte', 0, 0, 0, { y: 0, variant: 'a', scale: HSCALE });
    place(A.schlittenbahn, 'schlittenbahn', 0, 0, 0, { y: STREET_Y, variant: 'a', scale: HSCALE });

    // =========================================================================
    // 2 · Randkulisse (115,2 × 18 × 76,8) und vier Außen-Solids an den Zäunen
    // =========================================================================
    // Die Zäune stehen bei z = ±33 (0,384 m stark) und x = ±57,408; sie sind
    // 18 m hoch und nicht begehbar. Die Dächer der Kulisse sind reine Silhouette.
    place(A.randkulisse, 'randkulisse', 0, 0, 0, { y: 0, variant: 'a', scale: HSCALE });
    const aussen = [
      { seite: 'nord', x: 0, z: -FENCE_Z, yaw: 0, hx: 57.6, hz: FENCE_T },
      { seite: 'sued', x: 0, z: FENCE_Z, yaw: Math.PI, hx: 57.6, hz: FENCE_T },
      // Längsrichtung ist bei yaw ±π/2 die lokale x-Achse: hx = 33,0 (z ±33), hz = 0,192 (x ±0,192).
      { seite: 'west', x: -FENCE_X, z: 0, yaw: Math.PI / 2, hx: FENCE_Z, hz: FENCE_T },
      { seite: 'ost', x: FENCE_X, z: 0, yaw: -Math.PI / 2, hx: FENCE_Z, hz: FENCE_T },
    ];
    for (const f of aussen) {
      solidBox(f.x, f.z, f.hx, f.hz, FENCE_H, {
        yaw: f.yaw, wall: true, walk: false, outerFence: true, seite: f.seite,
      });
      obstacleBox(f.x, f.z, f.yaw, f.hx, f.hz, 'outer-fence');
    }

    // =========================================================================
    // 3 · Dorfuhrbogen (3,6 × 7 × 19,2) bei (0, 0): Pfeiler außerhalb 6 m Radius
    // =========================================================================
    // Pfeiler-Sockel 2,784 × 1,92 bei z = ±8,64 → Innenkanten bei |z| = 7,68 m,
    // also außerhalb des Schieberadius (6 m). Der Bogen selbst (Unterkante 3,18)
    // ist ein Überkopf-Solid: Spieler (auch im Sprung) und Schüsse darunter frei.
    const uhrbogenMesh = place(A.dorfuhrbogen, 'dorfuhrbogen', 0, 0, 0, { y: STREET_Y, variant: 'a', scale: HSCALE });
    for (const ps of [-1, 1]) {
      const pz = ps * UHR_PIER_Z;
      solidBox(0, pz, UHR_PIER_HX, UHR_PIER_HZ, UHR_PIER_TOP, {
        yaw: 0, wall: true, walk: false, uhrbogen: true, uhrbogenPier: true, seite: ps < 0 ? 'nord' : 'sued',
      });
      obstacleBox(0, pz, 0, UHR_PIER_HX, UHR_PIER_HZ, 'uhrbogen-pier');
    }
    solidBox(0, 0, UHR_ARCH_HX, UHR_ARCH_HZ, UHR_ARCH_TOP, {
      yaw: 0, wall: true, walk: false, uhrbogen: true, uhrbogenArch: true, bottom: UHR_ARCH_BOTTOM,
    });
    const dorfuhrbogen = {
      x: 0, y: STREET_Y, z: 0, yaw: 0, variant: 'a',
      breite: 3.6, hoehe: 7, tiefe: 19.2, oben: UHR_ARCH_TOP,
      pfeilerZ: [-UHR_PIER_Z, UHR_PIER_Z],
      pfeilerAussenZ: UHR_PIER_Z + UHR_PIER_HZ,     // 9,6
      pfeilerInnenZ: UHR_PIER_Z - UHR_PIER_HZ,      // 7,68 (> 6 m Radius)
      durchfahrtBreite: 2 * (UHR_PIER_Z - UHR_PIER_HZ), // 15,36 m
      durchfahrtHoehe: UHR_ARCH_BOTTOM,             // 3,18 m
      schiebeRadius: PUSH_RADIUS,
      mesh: uhrbogenMesh,
    };

    // =========================================================================
    // 4 · Zielbuchten (2) bei x = ±38,4 und Ziellaternen (2) bei (−38,4, −6) / (+38,4, +6)
    // =========================================================================
    // Zielbuchten sind bodengleiche, kollisionsfreie Markierungen (4,8 × 0,05 × 9,6);
    // die Auslösung prüft nur die Schlittenmitte (checkSledCrossing), nicht
    // Spielfiguren. Die Modelle setzen ihre x-Position selbst und bleiben
    // ungebacken, damit checkSledCrossing samt matrixWorld erhalten bleibt; die
    // Skalierung (1,2; 1; 1,2) steckt in matrixWorld, die Kreuzung wird in lokalen
    // Koordinaten geprüft (halbe Breite 4 lokal = 4,8 m Welt).
    const zielbuchten = [];
    for (const def of ZIELBUCHT_DEFS) {
      const mesh = A.zielbucht(def.variant);
      applyProtoTextures(T, mesh);
      mesh.position.set(def.x, STREET_Y, 0);
      mesh.rotation.y = 0;
      mesh.scale.set(SCALE, 1, SCALE);
      mesh.userData.collidable = false;
      root.add(mesh);
      keepGroups.push(mesh);
      zielbuchten.push({
        id: def.id, owner: def.owner, winner: def.winner, variant: def.variant,
        x: def.x, y: STREET_Y, z: 0, lineX: def.x, halfWidth: ZIEL_HALF_Z, outward: def.outward,
        breite: ZIEL_HALF_X * 2, laenge: ZIEL_HALF_Z * 2, hoehe: ZIEL_T,
        trigger: 'sled-center', checkSledCrossing: mesh.checkSledCrossing, mesh: mesh,
      });
    }

    const ziellaternen = [];
    const laternenGlas = { west: [], east: [] };
    for (const def of LATERNE_DEFS) {
      // Das Modell setzt Position und Teamfarbe selbst (a → −32, −5; b → +32, +5).
      const mesh = A.ziellaterne(def.variant);
      applyProtoTextures(T, mesh);
      mesh.position.set(def.x, STREET_Y, def.z);
      mesh.scale.set(SCALE, 1, SCALE);
      mesh.userData.collidable = false;
      root.add(mesh);
      keepGroups.push(mesh);
      mesh.traverse(function (o) {
        if (o.isMesh && o.material && o.material.emissive && o.material.emissive.getHex() !== 0) {
          if (laternenGlas[def.team].indexOf(o.material) < 0) laternenGlas[def.team].push(o.material);
        }
      });
      solidBox(def.x, def.z, LATERNE_HALF, LATERNE_HALF, LATERNE_TOP, {
        yaw: 0, wall: true, walk: false, ziellaterne: true, team: def.team,
      });
      obstacleBox(def.x, def.z, 0, LATERNE_HALF, LATERNE_HALF, 'ziellaterne');
      ziellaternen.push({
        id: def.id, team: def.team, variant: def.variant, symbol: def.symbol, color: def.color,
        x: def.x, y: STREET_Y, z: def.z, breite: 0.96, hoehe: LATERNE_TOP, tiefe: 0.96, oben: LATERNE_TOP,
        mesh: mesh,
      });
    }

    // =========================================================================
    // 5 · Startchalets (2) bei x = ±50,4 und je vier Spawnmarker (a–d / e–h)
    // =========================================================================
    // Variante a = West (Kobalt, Doppelwinkel), b = Ost (Korallorange, Raute).
    // Beide X-Wände sind durchgehend (Front zur Bahn bei |x| = 43,584), die
    // Stirnwände bei z = ±7,896 lassen je einen 3,72 m breiten, 2,60 m hohen
    // Ausgang nach Norden und Süden frei. Die Stürze sind Überkopf-Solids mit
    // bottom = 2,60; das Dach (bottom 3,30) deckt die Chalets ab.
    const startchalets = [];
    for (const side of [-1, 1]) {
      const cx = side * CHALET_X;
      const id = side < 0 ? 'west' : 'east';
      const variant = side < 0 ? 'a' : 'b';
      place(A.startchalet, 'startchalet', cx, 0, 0, { y: STREET_Y, variant: variant, scale: HSCALE });
      const frontS = side < 0 ? 1 : -1; // Westchalet: Front zeigt nach +x (Osten)
      for (const s of [-1, 1]) {
        solidBox(cx + s * CHALET_WALL_X, 0, CHALET_WALL_HX, CHALET_WALL_HZ, CHALET_WALL_H, {
          yaw: 0, wall: true, walk: false, chalet: id, chaletWall: true, front: s === frontS,
        });
        obstacleBox(cx + s * CHALET_WALL_X, 0, 0, CHALET_WALL_HX, CHALET_WALL_HZ, 'chalet-wall');
      }
      for (const e of [-1, 1]) {
        const ez = e * CHALET_END_Z;
        const exit = e < 0 ? 'nord' : 'sued';
        for (const w of [-1, 1]) {
          solidBox(cx + w * CHALET_WING_X, ez, CHALET_WING_HX, CHALET_END_HX, CHALET_WALL_H, {
            yaw: 0, wall: true, walk: false, chalet: id, chaletWing: true, exit: exit,
          });
          obstacleBox(cx + w * CHALET_WING_X, ez, 0, CHALET_WING_HX, CHALET_END_HX, 'chalet-wing');
        }
        solidBox(cx, ez, CHALET_DOOR_HW, CHALET_END_HX, CHALET_LINTEL_TOP, {
          yaw: 0, wall: true, walk: false, chalet: id, chaletLintel: true, exit: exit, bottom: CHALET_DOOR_H,
        });
      }
      solidBox(cx, 0, CHALET_ROOF_HX, CHALET_ROOF_HZ, CHALET_ROOF_TOP, {
        yaw: 0, wall: true, walk: false, chalet: id, chaletRoof: true, bottom: CHALET_ROOF_BOTTOM,
      });
      startchalets.push({
        id: id, team: id, variant: variant, x: cx, y: STREET_Y, z: 0, yaw: 0,
        breite: 14.4, hoehe: 5, tiefe: 16.8, oben: CHALET_ROOF_TOP,
        frontX: cx + frontS * CHALET_WALL_X, frontFlaecheX: cx + frontS * (CHALET_WALL_X + CHALET_WALL_HX),
        ausgaenge: [
          { exit: 'nord', x: cx, z: -CHALET_END_Z, breite: 2 * CHALET_DOOR_HW, hoehe: CHALET_DOOR_H },
          { exit: 'sued', x: cx, z: CHALET_END_Z, breite: 2 * CHALET_DOOR_HW, hoehe: CHALET_DOOR_H },
        ],
        spawnmarker: SPAWN_DEFS.filter(function (sp) { return sp.team === id; }).map(function (sp) { return sp.marker; }),
      });
    }

    const spawns = SPAWN_DEFS.map(function (sp) { return { x: sp.x, z: sp.z, yaw: sp.yaw, team: sp.team }; });

    // Spawnmarker: 1 × 0,02 × 1, unsichtbar, kollisionsfrei, ungebacken. Das
    // Modell setzt Position und Drehung selbst (Norden = 0, Süden = π; lokales
    // −Z ist vorwärts).
    const spawnmarken = [];
    for (const sp of SPAWN_DEFS) {
      const g = A.spawnmarker(sp.marker);
      applyProtoTextures(T, g);
      g.position.set(sp.x, STREET_Y, sp.z);
      g.rotation.y = sp.yaw === Math.PI ? 0 : Math.PI;
      g.scale.set(SCALE, 1, SCALE);
      g.visible = false;
      g.userData.collidable = false;
      root.add(g);
      keepGroups.push(g);
      spawnmarken.push({
        marker: sp.marker, variant: sp.marker, team: sp.team, exit: sp.exit,
        x: sp.x, y: STREET_Y, z: sp.z, yaw: g.rotation.y, spawnYaw: sp.yaw,
        breite: 1.2, hoehe: 0.02, tiefe: 1.2, oben: 0.02,
        visible: g.visible, collidable: false, modelTeam: g.userData.team, moduleTeam: g.userData.team, mesh: g,
      });
    }

    // =========================================================================
    // 6 · Terrassen (2) bei z = ±26,4 mit Geländern, Laubenstege (2) bei x = ±21,6
    // =========================================================================
    // Terrassendeck 76,8 × 0,50 × 7,2: Lauffläche y = 4, Unterkante 3,50 (bottom →
    // darunter frei). Die Module setzen Position (0, 4, ±22) und Drehung selbst;
    // der Builder setzt z auf ±26,4 und skaliert (1,2; 1; 1,2).
    // Geländer stehen auf dem Deck (bottom 4,00, Oberkante 5,10):
    //   Außengeländer z = ±29,916 durchgehend,
    //   Innengeländer z = ±22,884 mit 6-m-Öffnungen bei x = ±21,6 (x 18,6…24,6),
    //   Stirngeländer x = ±38,4 in zwei 1,116-m-Stücken, mittig 4,8 m frei (Rampen).
    const terrassen = [];
    for (const side of [-1, 1]) {
      const tz = side * TERRASSE_Z;
      const id = side < 0 ? 'nord' : 'sued';
      const variant = side < 0 ? 'a' : 'b';
      const mesh = A.terrasse(variant); // setzt Position (0, 4, ±22) und Drehung
      applyProtoTextures(T, mesh);
      mesh.position.set(0, DECK_Y, tz);
      mesh.scale.set(SCALE, 1, SCALE);
      root.add(mesh);

      solidBox(0, tz, TERRASSE_HALF_X, TERRASSE_HALF_Z, DECK_Y, {
        yaw: 0, terrace: true, terraceId: id, bottom: DECK_BOTTOM,
      });

      const aussenZ = tz + side * TERRASSE_RAIL_OFF;
      solidBox(0, aussenZ, TERRASSE_HALF_X, RAIL_T, RAIL_TOP, {
        yaw: 0, wall: true, walk: false, terraceRail: true, terraceId: id, geländer: 'aussen', bottom: DECK_Y,
      });
      const innenZ = tz - side * TERRASSE_RAIL_OFF;
      // Drei Innengeländer-Segmente: außen 13,8 m (x −38,4…−24,6 bzw. 24,6…38,4), Mitte 37,2 m (x −18,6…+18,6).
      const innenSegmente = [[-31.5, TERRASSE_RAIL_SEG], [0, TERRASSE_RAIL_MID], [31.5, TERRASSE_RAIL_SEG]];
      for (const seg of innenSegmente) {
        solidBox(seg[0], innenZ, seg[1], RAIL_T, RAIL_TOP, {
          yaw: 0, wall: true, walk: false, terraceRail: true, terraceId: id, geländer: 'innen', bottom: DECK_Y,
        });
      }
      for (const ex of [-1, 1]) {
        for (const zs of [-1, 1]) {
          solidBox(ex * TERRASSE_HALF_X, tz + zs * TERRASSE_END_RAIL_Z, RAIL_T, TERRASSE_END_RAIL_HZ, RAIL_TOP, {
            yaw: 0, wall: true, walk: false, terraceRail: true, terraceId: id, geländer: 'stirn', bottom: DECK_Y,
          });
        }
      }
      terrassen.push({
        id: id, variant: variant, z: tz, xMin: -TERRASSE_HALF_X, xMax: TERRASSE_HALF_X,
        y: DECK_Y, unten: DECK_BOTTOM, laenge: 2 * TERRASSE_HALF_X, breite: 2 * TERRASSE_HALF_Z,
        geländerOben: RAIL_TOP,
        innenGelaenderZ: innenZ, aussenGelaenderZ: aussenZ,
        stegOeffnungenX: [[-24.6, -18.6], [18.6, 24.6]],
        rampenOeffnungenZ: [[tz - 2.4, tz + 2.4]],
        mesh: mesh,
      });
    }

    // Laubenstege 6 × 3,5 × 45,6 bei x = ±21,6: Deck y = 4 (unten 3,50, bottom →
    // stützenfreie Durchfahrt darunter), Aufbau bis First/Schnee 7,50 (lokal
    // +3,50). Geländer x = ±21,6 ± 2,916, ebenfalls bottom = 4 (nur oben wirksam).
    const laubenstege = [];
    for (const side of [-1, 1]) {
      const sx = side * STEG_X;
      const id = side < 0 ? 'west' : 'ost';
      const variant = side < 0 ? 'a' : 'b';
      const g = place(A.laubensteg, 'laubensteg', sx, 0, 0, { y: DECK_Y, variant: variant, scale: HSCALE });
      solidBox(sx, 0, STEG_HALF_X, STEG_HALF_Z, DECK_Y, {
        yaw: 0, steg: true, stegId: id, bottom: DECK_BOTTOM,
      });
      for (const rs of [-1, 1]) {
        solidBox(sx + rs * STEG_RAIL_X, 0, RAIL_T, STEG_HALF_Z, RAIL_TOP, {
          yaw: 0, wall: true, walk: false, stegRail: true, stegId: id, seite: rs < 0 ? 'west' : 'ost', bottom: DECK_Y,
        });
      }
      laubenstege.push({
        id: id, variant: variant, x: sx, y: DECK_Y, z: 0, yaw: 0,
        breite: 2 * STEG_HALF_X, laenge: 2 * STEG_HALF_Z, hoehe: STEG_AUFBAU_H,
        // (2 * 3,0 − 2 * 0,096) = 5,616 m lichte Breite zwischen den Geländern
        oben: DECK_Y + STEG_AUFBAU_H, unten: DECK_BOTTOM,
        durchfahrtHoehe: DECK_BOTTOM - STREET_Y, durchfahrtBreite: 2 * (STEG_HALF_X - RAIL_T - RAIL_T),
        geländerX: [sx - STEG_RAIL_X, sx + STEG_RAIL_X], geländerOben: RAIL_TOP,
        mesh: g,
      });
    }

    // =========================================================================
    // 7 · Terrassenrampen (4) bei (±45,6, ±26,4): Fuß außen (|x| = 52,8), oben |x| = 38,4
    // =========================================================================
    // Rampe 14,4 × 4 × 4,8: Steigung 4/14,4 = 0,2778, y0 = 2 in der Mitte. West
    // (x = −45,6, Variante a) steigt nach +x an (yaw 0), Ost (x = +45,6,
    // Variante b) nach −x (yaw π). Ohne Sprung begehbar (Steigung unter Stufenhöhe).
    const rampen = [];
    for (const def of RAMP_DEFS) {
      place(A.terrassenrampe, 'terrassenrampe', def.x, def.z, 0, { y: STREET_Y, variant: def.variant, scale: HSCALE });
      solidRamp(def.x, def.z, RAMP_Y0, def.yaw, RAMP_SLOPE, 0, RAMP_HX, RAMP_HZ, {
        ramp: true, terraceRamp: true, rampId: def.id, seite: def.seite,
      });
      obstacleBox(def.x, def.z, 0, RAMP_HX, RAMP_HZ, 'terrace-ramp');
      const dir = def.x < 0 ? -1 : 1;
      rampen.push({
        id: def.id, seite: def.seite, variant: def.variant, x: def.x, y: STREET_Y, z: def.z, yaw: def.yaw,
        laenge: 2 * RAMP_HX, breite: 2 * RAMP_HZ, hoehe: DECK_Y,
        fussX: dir * (RAMP_X + RAMP_HX), obenX: dir * (RAMP_X - RAMP_HX),
        fussY: STREET_Y, obenY: DECK_Y, zMin: def.z - RAMP_HZ, zMax: def.z + RAMP_HZ,
        y0: RAMP_Y0, slopeX: RAMP_SLOPE, slopeZ: 0,
      });
    }

    // =========================================================================
    // 8 · Marktstände (4) bei (±7,2, ±15,6) und Schneebänke (4) bei (±31,2, ±16,8)
    // =========================================================================
    // Marktstand 6 × 3 × 4,8: geschlossene Rückwand (2,39 hoch), Verkaufstheke
    // (1,10 hoch, begehbare Deckung), zwei Vorderpfosten (2,76) und das
    // Pultdach als Überkopf-Solid (Unterkante 2,79). Die Verkaufsseite zeigt
    // zur Straße (−Z bei z = +15,6, +Z bei z = −15,6). Der Gassenkern (z = ±12)
    // bleibt frei: Stand-Tiefe 4,8 m endet bei |z| = 13,2.
    const marktstaende = [];
    for (const def of MARKTSTAND_DEFS) {
      const g = place(A.marktstand, 'marktstand', def.x, def.z, def.yaw, { y: STREET_Y, variant: def.variant, scale: HSCALE });
      solidLocalBox(def.x, def.z, def.yaw, MS_BACK.lx, MS_BACK.lz, MS_BACK.hx, MS_BACK.hz, MS_BACK.top, {
        wall: true, walk: false, marktstand: true, standId: def.id, part: 'rueckwand',
      });
      solidLocalBox(def.x, def.z, def.yaw, MS_COUNTER.lx, MS_COUNTER.lz, MS_COUNTER.hx, MS_COUNTER.hz, MS_COUNTER.top, {
        marktstand: true, standId: def.id, part: 'theke', cover: true, lowCover: true,
      });
      for (const p of MS_POSTS) {
        solidLocalBox(def.x, def.z, def.yaw, p.lx, p.lz, p.hx, p.hz, p.top, {
          wall: true, walk: false, marktstand: true, standId: def.id, part: 'pfosten',
        });
      }
      solidLocalBox(def.x, def.z, def.yaw, MS_ROOF.lx, MS_ROOF.lz, MS_ROOF.hx, MS_ROOF.hz, MS_ROOF.top, {
        wall: true, walk: false, marktstand: true, standId: def.id, part: 'dach', bottom: MS_ROOF.bottom,
      });
      obstacleBox(def.x, def.z, def.yaw, MS_ROOF.hx, MS_ROOF.hz, 'marktstand');
      marktstaende.push({
        id: def.id, x: def.x, y: STREET_Y, z: def.z, yaw: def.yaw, variant: def.variant,
        breite: 6, hoehe: 3, tiefe: 4.8, oben: MS_ROOF.top,
        rueckwandHoehe: MS_BACK.top, thekeHoehe: MS_COUNTER.top, pfostenHoehe: 2.76, dachUnten: MS_ROOF.bottom,
        mesh: g,
      });
    }

    const schneebaenke = [];
    for (const def of SCHNEEBANK_DEFS) {
      place(A.schneebank, 'schneebank', def.x, def.z, 0, { y: STREET_Y, variant: def.variant, scale: HSCALE });
      solidBox(def.x, def.z, SB_HX, SB_HZ, SB_TOP, {
        yaw: 0, schneebank: true, bankId: def.id, cover: true, lowCover: true,
      });
      obstacleBox(def.x, def.z, 0, SB_HX, SB_HZ, 'schneebank');
      schneebaenke.push({
        id: def.id, x: def.x, y: STREET_Y, z: def.z, variant: def.variant,
        laenge: 2 * SB_HX, breite: 2 * SB_HZ, hoehe: SB_TOP, oben: SB_TOP,
      });
    }

    // =========================================================================
    // 9 · Zugschlitten (3,6 × 1,6 × 2,64), Start in der Dorfmitte (0, 0, 0)
    // =========================================================================
    // Das Modell ist das bewegliche Spielziel: kollisionsfrei, ungebacken,
    // update(dt, players) mit 2 m/s, 6 m Radius, Straßenhöhe (|y| ≤ 0,1) und
    // Zuständen idle / moving / contested. Es hängt direkt im Levelraum.
    // Die Zielweite kommt über options.goalX (38,4 = GOAL_X).
    const sled = A.zugschlitten('a', { goalX: GOAL_X });
    applyProtoTextures(T, sled);
    sled.position.set(0, STREET_Y, 0);
    sled.rotation.y = 0;
    sled.scale.set(SCALE, 1, SCALE);
    sled.userData.collidable = false;
    root.add(sled);
    keepGroups.push(sled);

    const schlitten = {
      x: 0, y: STREET_Y, z: 0, startX: 0, goalX: GOAL_X,
      speed: SCHLITTEN_TEMPO, pushRadius: PUSH_RADIUS,
      state: 'idle', direction: 0, modell: sled,
    };
    function syncSchlitten() {
      schlitten.x = sled.position.x; schlitten.y = sled.position.y; schlitten.z = sled.position.z;
      schlitten.state = sled.userData.state; schlitten.direction = sled.userData.direction;
      return { x: schlitten.x, y: schlitten.y, z: schlitten.z, state: schlitten.state, direction: schlitten.direction };
    }
    // Modell einen Schritt bewegen (players wie beim Modell: { team, position }).
    function updateSchlitten(dt, players) {
      sled.update(dt, players || []);
      return syncSchlitten();
    }
    // Schlitten in die Dorfmitte zurückstellen (Rundenbeginn).
    function resetSchlitten() {
      sled.reset();
      return syncSchlitten();
    }
    function getSchlitten() {
      return {
        x: schlitten.x, y: schlitten.y, z: schlitten.z,
        startX: schlitten.startX, goalX: schlitten.goalX,
        speed: schlitten.speed, pushRadius: schlitten.pushRadius,
        state: schlitten.state, direction: schlitten.direction,
      };
    }

    // Ziellinien-Prüfung nur für die Schlittenmitte: vorher/nachher = {x, z}
    // (Weltkoordinaten). Liefert das siegreiche Team ('west' | 'east') oder null.
    const _vorher = new T.Vector3();
    const _nachher = new T.Vector3();
    function pruefeZiel(vorher, nachher) {
      if (!vorher || !nachher) return null;
      _vorher.set(vorher.x, 0, vorher.z);
      _nachher.set(nachher.x, 0, nachher.z);
      for (let i = 0; i < zielbuchten.length; i++) {
        const sieger = zielbuchten[i].mesh.checkSledCrossing(_vorher, _nachher);
        if (sieger === 'west' || sieger === 'east') return sieger;
      }
      return null;
    }
    syncSchlitten();

    // =========================================================================
    // 9b · Set-Dressing: Tannen, Schneemänner, Holzstapel, Brunnen,
    //      Wegelaternen, Rodelschlitten + Schneefall-Partikel
    // =========================================================================
    // 70/30-Staffelung: Brunnen/Rodeln nahe an Wegen (mittel), Laternen als
    // feine Begleitung der Schlittenbahn, Tannen/Holzstapel an den Rändern
    // (Rahmenebene). Alles spiegelbildlich zu beiden Achsen, außerhalb der
    // Bahn (|z| > 3,6) und außerhalb von Terrassen (z 22,8…30) und Stegen
    // (x 19…24). Die Sichtachse der Bahn (z = 0) bleibt komplett frei.

    // --- Tannen (8×): Ränder zwischen Chalets und Terrassen ------------------
    const TANNE_DEFS = [
      { x: 48, z: 18 }, { x: -48, z: 18 }, { x: 48, z: -18 }, { x: -48, z: -18 },
      { x: 14, z: 20 }, { x: -14, z: 20 }, { x: 14, z: -20 }, { x: -14, z: -20 },
    ];
    const tannen = [];
    for (let i = 0; i < TANNE_DEFS.length; i++) {
      const d = TANNE_DEFS[i];
      place(A.tanne, 'tanne', d.x, d.z, i * 0.8, { y: STREET_Y, variant: i % 2 ? 'b' : 'a' });
      // Nur der Stamm blockiert (schlank).
      solidBox(d.x, d.z, 0.35, 0.35, STREET_Y + 1.6, { yaw: 0, wall: true, walk: false, deco: 'tanne' });
      obstacleBox(d.x, d.z, 0, 0.35, 0.35, 'deko');
      tannen.push({ x: d.x, z: d.z });
    }

    // --- Schneemänner (4×) neben den Marktständen -----------------------------
    const SCHNEEMANN_DEFS = [
      { x: 13.5, z: 18.5 }, { x: -13.5, z: 18.5 }, { x: 13.5, z: -18.5 }, { x: -13.5, z: -18.5 },
    ];
    for (let i = 0; i < SCHNEEMANN_DEFS.length; i++) {
      const d = SCHNEEMANN_DEFS[i];
      place(A.schneemann, 'schneemann', d.x, d.z, i * 0.9, { y: STREET_Y, variant: i % 2 ? 'b' : 'a' });
      solidBox(d.x, d.z, 0.55, 0.55, STREET_Y + 1.1, { yaw: 0, wall: true, walk: false, lowCover: true, deco: 'schneemann' });
      obstacleBox(d.x, d.z, 0, 0.55, 0.55, 'deko');
    }

    // --- Holzstapel (4×) an den Chalet-Außenseiten ----------------------------
    const HOLZ_DEFS = [
      { x: 41, z: 11.5, yaw: 0 }, { x: -41, z: 11.5, yaw: 0 },
      { x: 41, z: -11.5, yaw: 0 }, { x: -41, z: -11.5, yaw: 0 },
    ];
    for (let i = 0; i < HOLZ_DEFS.length; i++) {
      const d = HOLZ_DEFS[i];
      place(A.holzstapel, 'holzstapel', d.x, d.z, d.yaw, { y: STREET_Y, variant: i % 2 ? 'b' : 'a' });
      solidBox(d.x, d.z, 0.95, 0.45, STREET_Y + 0.85, { yaw: 0, wall: true, walk: false, lowCover: true, deco: 'holzstapel' });
      obstacleBox(d.x, d.z, 0, 0.95, 0.45, 'deko');
    }

    // --- Dorfunnen (2×) frei vor dem Uhrbogen (Nord-/Südseite) ---------------
    const BRUNNEN_DEFS = [
      { x: 0, z: 14, yaw: 0 }, { x: 0, z: -14, yaw: Math.PI },
    ];
    const brunnen = [];
    for (let i = 0; i < BRUNNEN_DEFS.length; i++) {
      const d = BRUNNEN_DEFS[i];
      place(A.dorfbrunnen, 'dorfbrunnen', d.x, d.z, d.yaw, { y: STREET_Y, variant: i ? 'b' : 'a' });
      solidBox(d.x, d.z, 1.1, 1.1, STREET_Y + 0.95, { yaw: 0, wall: true, walk: false, lowCover: true, deco: 'dorfbrunnen' });
      obstacleBox(d.x, d.z, 0, 1.1, 1.1, 'deko');
      brunnen.push({ x: d.x, z: d.z });
    }

    // --- Wegelaternen (8×) an der Bahnkante, schlank und kollisionsfrei -------
    const WEGELATERNE_DEFS = [
      { x: 10, z: 6 }, { x: -10, z: 6 }, { x: 10, z: -6 }, { x: -10, z: -6 },
      { x: 26, z: 6 }, { x: -26, z: 6 }, { x: 26, z: -6 }, { x: -26, z: -6 },
    ];
    for (let i = 0; i < WEGELATERNE_DEFS.length; i++) {
      const d = WEGELATERNE_DEFS[i];
      const g = place(A.wegelaterne, 'wegelaterne', d.x, d.z, i * 0.6, { y: STREET_Y, variant: i % 2 ? 'b' : 'a' });
      g.userData.collidable = false;
    }

    // --- Rodelschlitten-Park (4×) neben der Bahn ------------------------------
    const RODEL_DEFS = [
      { x: 16, z: 9, yaw: 0.5 }, { x: -16, z: 9, yaw: -0.5 },
      { x: 16, z: -9, yaw: 0.5 }, { x: -16, z: -9, yaw: -0.5 },
    ];
    for (let i = 0; i < RODEL_DEFS.length; i++) {
      const d = RODEL_DEFS[i];
      const g = place(A.rodelschlitten, 'rodelschlitten', d.x, d.z, d.yaw, { y: STREET_Y, variant: i % 2 ? 'b' : 'a' });
      g.userData.collidable = false;
    }

    // --- Schneefall-Partikel (~240 Flocken, weich, additiv) ------------------
    // Sanftes Sinken mit Seitendrift: Atmosphäre ohne zusätzliche Lichter.
    // noBake + keep, damit das Backen sie nicht entfernt.
    const snowGroup = new T.Group();
    snowGroup.name = 'Schneekehre_Schneefall';
    snowGroup.userData.noBake = true;
    const SNOW_N = 240;
    const snowGeo = new T.BufferGeometry();
    const snowPos = new Float32Array(SNOW_N * 3);
    for (let i = 0; i < SNOW_N; i++) {
      snowPos[i * 3] = (Math.random() - 0.5) * 110;
      snowPos[i * 3 + 1] = Math.random() * 12;
      snowPos[i * 3 + 2] = (Math.random() - 0.5) * 74;
    }
    snowGeo.setAttribute('position', new T.BufferAttribute(snowPos, 3));
    const snowCanvas = document.createElement('canvas');
    snowCanvas.width = 32; snowCanvas.height = 32;
    const sctx = snowCanvas.getContext('2d');
    const sgrad = sctx.createRadialGradient(16, 16, 0, 16, 16, 16);
    sgrad.addColorStop(0, 'rgba(255,255,255,1)');
    sgrad.addColorStop(0.5, 'rgba(240,248,255,0.6)');
    sgrad.addColorStop(1, 'rgba(240,248,255,0)');
    sctx.fillStyle = sgrad;
    sctx.fillRect(0, 0, 32, 32);
    const snowTex = new T.CanvasTexture(snowCanvas);
    const snowMat = new T.PointsMaterial({
      color: 0xffffff, size: 0.26, map: snowTex, transparent: true, opacity: 0.65,
      blending: T.AdditiveBlending, depthWrite: false, fog: false, sizeAttenuation: true,
    });
    snowMat.name = 'Schneekehre_Schneefall';
    const schneefall = new T.Points(snowGeo, snowMat);
    schneefall.name = 'Schneefall';
    snowGroup.add(schneefall);
    root.add(snowGroup);
    keepGroups.push(snowGroup);

    // =========================================================================
    // 10 · Licht, Sockel, Backen, Himmel/Dunst, Rim
    // =========================================================================
    const lightHolder = new T.Group();
    lightHolder.name = 'Schneekehre13_Lichter';
    root.add(lightHolder);
    keepGroups.push(lightHolder);

    function addPoint(name, color, intensity, distance, x, y, z) {
      const light = new T.PointLight(color, intensity, distance, 2);
      light.name = name;
      light.position.set(x, y, z);
      lightHolder.add(light);
      return light;
    }
    // Laternenlicht West/Ost in Teamfarben-Ton, warmes Uhrenlicht über der
    // Dorfmitte, je ein warmes Licht unter den Dächern der Laubenstege.
    const laterneWestLicht = addPoint('Schneekehre_Laterne_West', 0x8fb0ff, 6, 14, -GOAL_X, 4.0, -LATERNE_OFF);
    const laterneOstLicht = addPoint('Schneekehre_Laterne_Ost', 0xffa37d, 6, 14, GOAL_X, 4.0, LATERNE_OFF);
    const uhrLicht = addPoint('Schneekehre_Uhr_Licht', 0xffe2b8, 9, 20, 0, 5.6, 0);
    const stegWestLicht = addPoint('Schneekehre_Steg_West', 0xffe8c4, 8, 18, -STEG_X, 7.0, 0);
    const stegOstLicht = addPoint('Schneekehre_Steg_Ost', 0xffe8c4, 8, 18, STEG_X, 7.0, 0);

    // Schneeweiße Sockelplatte unter der Grundplatte (Kulisse, ohne Kollision).
    const baseMat = new T.MeshStandardMaterial({ color: 0xc7d6e4, roughness: 1.0, metalness: 0.0 });
    baseMat.name = 'Schneekehre_Sockel';
    const base = new T.Mesh(new T.PlaneGeometry(320, 320), baseMat);
    base.name = 'Schneekehre13_Sockel';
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
      if (window.console) console.warn('[Schneekehre] Statisches Backen übersprungen:', err);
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

    // Kalte, klare Alpenluft mit hellem Blaustich.
    try {
      scene.background = new T.Color(SKY_COLOR);
      scene.fog = new T.FogExp2(SKY_COLOR, FOG_DENSITY);
    } catch (_) { /* Hintergrund ist optional */ }

    // Schnee-Rim (kaltes Weißblau) für alle Standard-Materialien der Szene.
    if (window.GCAtmos) {
      try {
        window.GCAtmos.setRimColor(RIM.color, RIM.intensity, RIM.power, T);
        window.GCAtmos.applyRimToScene(scene);
        window.GCAtmos.autoAttach(scene, 2500);
      } catch (e) { console.warn('[Schneekehre] Rim fehlgeschlagen:', e); }
    }

    // Dorfstraße durchgehend y = 0. Terrassen, Laubenstege und Rampen liegen als
    // begehbare Solids darüber (supportAt in game.js); heightAt bleibt eben.
    function heightAt(x, z) { return STREET_Y; }

    // Ambient-Timer für die Dorfuhr (siehe update()).
    let bellTimer = 4;

    function update(dt, elapsed) {
      const t = elapsed || 0;
      laterneWestLicht.intensity = 6 + 0.7 * Math.sin(t * 1.6);
      laterneOstLicht.intensity = 6 + 0.7 * Math.sin(t * 1.6 + 2.0);
      uhrLicht.intensity = 9 + 0.9 * Math.sin(t * 1.1 + 0.6);
      stegWestLicht.intensity = 8 + 0.7 * Math.sin(t * 0.9 + 1.2);
      stegOstLicht.intensity = 8 + 0.7 * Math.sin(t * 0.9 + 2.9);
      const gW = laternenGlas.west, gO = laternenGlas.east;
      for (let i = 0; i < gW.length; i++) gW[i].emissiveIntensity = 0.5 + 0.18 * Math.sin(t * 1.6);
      for (let i = 0; i < gO.length; i++) gO[i].emissiveIntensity = 0.5 + 0.18 * Math.sin(t * 1.6 + 2.0);

      // Schneefall: langsames Sinken mit leichter Seitendrift (Wrap am Boden).
      if (schneefall && schneefall.geometry && schneefall.geometry.attributes.position) {
        const arr = schneefall.geometry.attributes.position.array;
        const step = Math.min(dt || 0.016, 0.1);
        for (let i = 0; i < arr.length; i += 3) {
          arr[i] += Math.sin(t * 0.6 + i * 0.13) * 0.006;
          arr[i + 1] -= step * 0.55;
          if (arr[i + 1] < 0.1) {
            arr[i + 1] = 11.5 + Math.random() * 0.5;
            arr[i] = (Math.random() - 0.5) * 110;
            arr[i + 2] = (Math.random() - 0.5) * 74;
          }
        }
        schneefall.geometry.attributes.position.needsUpdate = true;
      }

      // Dezenter Ambient: Dorfuhr schlägt (~alle 14 s).
      bellTimer += (dt || 0.016);
      if (bellTimer >= 14) {
        bellTimer = 0;
        try {
          if (window.GC && window.GC.Sound) window.GC.Sound.play('bell', 0.05);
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
      // Capture the Flag (Umgebung/ctf.js): Flaggen oben auf den gegenüberliegenden Terrassen,
      // Zugang über die Rampen; Rot im Westen, Blau im Osten.
      flags: CTF_FLAGS.map(function (f) { return Object.assign({}, f); }),
      ctf: { enabled: true, mode: 'ctf', captureRadius: 2.2 },
      // Modus Schlittenziehen: bewegliches Ziel, Zielbuchten, Spawnmarker a–h
      // und Regelwerk (2 m/s, 6 m Radius, 150 s, 3 Runden, 2 Rundensiege).
      zugschlitten: sled,
      schlitten: schlitten,
      zielbuchten: zielbuchten,
      spawnmarken: spawnmarken,
      schneekehreRegeln: SCHNEEKEEHRE_REGELN,
      updateSchlitten: updateSchlitten,
      resetSchlitten: resetSchlitten,
      getSchlitten: getSchlitten,
      pruefeZiel: pruefeZiel,
      tannen: tannen,
      brunnen: brunnen,
      // Baustein-Daten für Tests und Übersicht.
      dorfuhrbogen: dorfuhrbogen,
      startchalets: startchalets,
      terrassen: terrassen,
      laubenstege: laubenstege,
      rampen: rampen,
      terrassenrampen: rampen,
      marktstaende: marktstaende,
      schneebaenke: schneebaenke,
      ziellaternen: ziellaternen,
      // Karten-Kennung für Menü/Lobby (Level 13).
      id: MAP_ID,
      mapId: MAP_ID,
      name: LOBBY_ENTRY.subtitle,
      title: LOBBY_ENTRY.title,
      level: LEVEL,
      lobbyEntry: LOBBY_ENTRY,
    };
  }

  window.Schneekehre = {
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
    ZIELBUCHT_DEFS: ZIELBUCHT_DEFS,
    LATERNE_DEFS: LATERNE_DEFS,
    MARKTSTAND_DEFS: MARKTSTAND_DEFS,
    SCHNEEBANK_DEFS: SCHNEEBANK_DEFS,
    RAMP_DEFS: RAMP_DEFS,
    SCHNEEKEEHRE_REGELN: SCHNEEKEEHRE_REGELN,
    SCHLITTEN_TEMPO: SCHLITTEN_TEMPO,
    PUSH_RADIUS: PUSH_RADIUS,
    RUNDENZEIT: RUNDENZEIT,
    MAX_RUNDEN: MAX_RUNDEN,
    RUNDENSICGE_ZUM_MATCHSIEG: RUNDENSICGE_ZUM_MATCHSIEG,
    GOAL_X: GOAL_X,
    DECK_Y: DECK_Y,
    RIM: RIM,
  };

  // Rim-Ton dieser Seite auf kaltes Schnee-Weißblau setzen, sobald sie als
  // Schneekehre lädt (?map=schneekehre) – wie klanggarten.js: schneekehre.js
  // wird immer geladen, daher hier die URL-Prüfung; die Szene kommt aus game.js
  // (window.MoonGame.scene) und wird kurz gepollt.
  (function () {
    if (!/([?&])map=schneekehre\b/i.test(location.search)) return;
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
