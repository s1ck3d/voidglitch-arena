// Klanggarten – Level 12, Nachhall, URL ?map=klanggarten – Karten-Builder.
//
// Vertrag wie Umgebung/scherbenhof.js (window.Scherbenhof.build) bzw.
// Umgebung/lichtspiel.js (window.Lichtspiel.build):
//   window.Klanggarten.build(T, scene, assets) -> {
//     group, items, obstacles, solids, ladders, playerRadius, update,
//     heightAt, bounds, spawns,
//     ringe, ringePunkte, nachhallRegeln, partiturtafeln,
//     setRingZustand, setPartitur, setSpielstand, getPartitur,
//     resetRinge, resetPartitur,
//     leitbaender, spawnmarken, faecherharfe, bronzering, stimmgabel,
//     gartenkacheln, mauern,
//     id, mapId, name, title, level, lobbyEntry
//   }
//
// Die Modus-Spiellogik des Nachhalls (1,25 s Interaktion innerhalb 1,80 m,
// 4 s Nachhall, Abbruch bei beiden Teams im Kreis, Überschreiben nur durch das
// allein stehende gegnerische Team, zwei verschiedene Personen desselben Teams
// an zwei verschiedenen Ringen gleichzeitig, ein Punkt, 3 s Pausen mit neutralen
// Ringen, Sieg bei fünf Punkten oder nach sieben Minuten, Verlängerung, 5 s
// Wiederkehr) steckt NICHT in game.js. Der Builder liefert die drei
// Resonanzringe als Daten (ringe = Zustand + Modelle, ringePunkte = reine Daten
// ohne THREE-Objekte, nachhallRegeln = Regelwerk) und schaltet über
//   setRingZustand(index|id|kennung|name, {phase, team, progress,
//                   remainingSeconds, contested, triggeredBy})
//   setPartitur({score, rings})   setSpielstand({west, east})
//   getPartitur()                 resetRinge()   resetPartitur()
// nur die Darstellung (Ring, Taktanzeige über dem Portal, beide
// Partiturtafeln) und die Datenfelder um. Punkte, Zeiten, Überschreiben und
// Besitzwechsel zählt der Builder nicht.
//
// Achsen: Konzept x → Spiel x, Konzept z → Spiel z, Konzept y → Spiel y.
// Nord = −z, Süd = +z, West = −x, Ost = +x. Karte 128 × 96 m: x −64…+64,
// z −48…+48 (Vergrößerung ab Level 5: Grundfläche doppelt so groß wie im
// Konzept 64 × 48 m; alle Horizontalmaße ×2, Höhen unverändert). Lauffläche
// durchgehend y = 0,20; keine zweite begehbare Ebene.
// Alle Laufwege, Deckungen, Portale, Spawns und Marken sind an beiden
// Hauptachsen gespiegelt: (x, z) → (−x, z) und (x, z) → (−x, −z); die Solids
// sind zusätzlich um 180° punktsymmetrisch ((x, z, yaw) → (−x, −z, yaw + π),
// bei Boxen yaw mod π).
//
// Die 14 Bausteine liegen in Models/js/klanggarten/ und kommen über das
// klassische Bündel Umgebung/assets/klanggarten-assets.bundle.js als
// window.KLANGGARTEN_ASSETS (Ursprung unten mittig, y = 0 = Modellstandfläche;
// Ausnahmen: Gartenkachel — Ursprung mittig an der Unterkante, Lauffläche
// y = 0,20; Resonanzring — Ursprung auf der Lauffläche, Einlage lokal
// y −0,02…0, userData.setState({phase, team, fraction}); Resonanzportal — lokal
// 5,80 breit entlang X, mit rotation.y = π/2 Spannachse in Nord-Süd-Richtung,
// Pfosten bei lokal ±2,675; Taktanzeige — setzt sich selbst auf y = 0,20 + 3,30
// = 3,50 und dreht die Sichtflächen nach Ost/West, userData.setState; Schallsegel
// / Klangbank / Spawn-Blende — Ursprung mittig an der Unterkante, Spawn-Blende
// wird um π/2 gedreht; Spawn-Marke — Oberseite lokal y = 0, bündig bei y = 0,20;
// Fächerharfe — Ursprung rückseitig an der Unterkante, Schauseite +Z;
// Bronzering — Wandfläche z = 0, Sichtseite +Z; Stimmgabel — y = 0 auf dem
// Portalscheitel; Leitband — Oberseite lokal y = 0, 1 cm stark, bei y = 0,20
// bündig; Partiturtafel — Ursprung mittig an der Unterkante, Rückseite
// z = −0,10, Anzeige +Z, userData.setState({score, rings}) / dispose).
// Größere Varianten entstehen beim Platzieren auf den Klonen (in der Fläche
// ×2, Höhen unverändert): Resonanzring (Ø 7,2), Resonanzportal (11,6 × 4,4 ×
// 1,4), Taktanzeige (4,8 × 0,6 × 0,36), Schallsegel (16 × 2,6 × 1,3), Klangbank
// (12 × 1,55 × 2,4), Spawn-Blende (Breite ×2 → 18 × 3 × 0,65), Fächerharfe
// (Breite ×2 → 12), Bronzering (9,6), Stimmgabel (4), Partiturtafel (6,8),
// Leitband (8 × 0,7). Kleine Module (Gartenkacheln, Gartenmauern, Spawn-Marken)
// behalten ihr Maß und werden entsprechend häufiger gesetzt.
//
// Texturen: Die Bausteine ohne eigene Textur bekommen in getProto eine
// gemeinsame Sandsteinkorn-DataTexture (Klanggarten_Sandsteinkorn) auf alle
// nicht leuchtenden Standardmaterialien; fehlende oder zu grobe UVs werden per
// Box-Projektion ergänzt.
//
// Layout (Konzept/Level12-Klanggarten-Konzept.md, alle Horizontalmaße ×2):
//   Boden    32 × 24 Gartenkacheln à 4 × 4 m (Lauffläche y = 0,20). Einzelne
//            Kacheln tragen die Quarzlinien (Variante b): an beiden Achsen
//            gespiegelt bei ci % 4 === 1 && cj % 4 === 1 (48 Kacheln).
//   Rand     112 Gartenmauern (4 × 4 × 0,5) lückenlos außen: 32 Nord + 32 Süd +
//            24 West + 24 Ost, Innenflächen auf den Kartengrenzen, Standfläche
//            y = 0,20, Oberkante 4,20. Variante a/b im Wechsel (b = Schilfband).
//   Ringe    Drei Resonanzringe (Ø 7,20, 2 cm, kollisionsfrei) bei (0, −28),
//            (0, 0) und (0, +28), Nord a / Mitte b (fein geriffelt) / Süd a.
//   Portale  Drei Resonanzportale (11,60 × 4,40 × 1,40) über den Ringen, mit
//            rotation.y = π/2 in Nord-Süd-Richtung. Pfosten bei z = Ring ± 5,35
//            (0,45 breit, 1,40 tief) → 9,80 m lichte Breite, stehen außerhalb
//            des Bedienkreises (4,90 > 3,60). Nord/Süd Messingblende (a), Mitte
//            lavendelgrau (b). Sturz (Unterkante 4,10) und Taktanzeige
//            (Unterkante 3,50) sind Überkopf-Solids mit bottom → 3,30 m lichte
//            Höhe unter der Anzeige. Oberkante 4,60.
//   Anzeigen Drei Taktanzeigen (4,80 × 0,60 × 0,36) mittig unter dem Sturz bei
//            y = 3,50 (3,30 m über der Lauffläche), Nord a / Mitte b / Süd a,
//            kollisionsfrei, ungebacken.
//   Segel    Zwei Schallsegel (16 × 2,6 × 1,3) bei (0, ±14) in Ost-West-Richtung,
//            Nord a (senkrecht) / Süd b (waagerecht), Oberkante 2,80.
//   Bänke    Vier Klangbänke (12 × 1,55 × 2,4) bei (±22, ±14), West a (Wellen) /
//            Ost b (Messingpunkte), Oberkante 1,75. Zwischen Segelende (|x| = 8)
//            und Bankende (|x| = 16) bleiben 8 m breite Durchgänge um x = ±12.
//   Spawns   Blenden (18 × 3 × 0,65, um π/2 gedreht) bei x = ±48, z −9…+9,
//            West a (petrolfarbener Doppelstrich), Ost b (magentafarbene Raute).
//            Sechs Anker bei (|x|, z) = (54, −4), (54, +4), (58, 0); West blickt
//            nach Osten, Ost nach Westen. Marken (0,80 × 0,02 × 0,80) bündig.
//            Ausgänge an beiden Enden (|z| > 9).
//   Marken   Fächerharfe (12 × 2,6 × 0,6, Variante a) an der Nordwand bei
//            (0, 3,00, −48), Schauseite +Z (Süden), Rückseite bündig an der Wand.
//            Bronzering (9,6 × 2,8 × 0,55, Variante b) an der Südwand bei
//            (0, 3,00, +48), yaw π. Unterkante 2,80 m über der Lauffläche.
//            Stimmgabel (4 × 2,4 × 0,55, Variante a) auf dem Scheitel des
//            Mittelportals bei (0, 4,60, 0), yaw π/2. Alle kollisionsfrei.
//   Tafeln   Zwei Partiturtafeln (6,80 × 1,20 × 0,20) an den Stirnwänden:
//            West (−63,90, 2,80…4,00, 0) yaw +π/2, Rahmen a (hell); Ost
//            (+63,90, 2,80…4,00, 0) yaw −π/2, Rahmen b (dunkel). Rückseite
//            bündig an der Mauer, Anzeige zur Karte, kollisionsfrei, ungebacken.
//   Bänder   Acht Leitbänder (8 × 0,01 × 0,70) bei y = 0,20 (Oberseite bündig):
//            vier Durchgangs-Bänder (Variante a, parallele Striche) in den
//            8-m-Lücken bei (±12, ±14), yaw 0; vier Spawn-Ausgangs-Bänder
//            (Variante b, gestaffelte Striche) bei (±54, ±13), yaw π/2
//            (z 9…17). Kollisionsfrei.
(function (window) {
  'use strict';

  const BOUNDS = { minX: -64, maxX: 64, minZ: -48, maxZ: 48 };
  const MAP_ID = 'klanggarten';
  const LEVEL = 12;
  const PLAYER_RADIUS = 0.45;
  const FLOOR_Y = 0.20;          // Lauffläche der Gartenkacheln
  const TILE = 4;
  const COLS = 32;               // 32 × 4 m = 128 m
  const ROWS = 24;               // 24 × 4 m = 96 m
  const WALL_H = 4;
  const WALL_D = 0.5;
  const WALL_TOP = FLOOR_Y + WALL_H; // 4,20

  // Resonanzringe + Portale + Taktanzeigen auf der Mittelachse (x = 0).
  const RING_R = 3.6;            // Bedienradius = Ausstellungradius des Rings (Ø 7,2)
  const NACHHALL_DAUER = 4;      // Sekunden aktiver Nachhall (Taktanzeige)
  const RING_DEFS = [
    { id: 'north', kennung: 'R01', name: 'Nord', index: 0, x: 0, z: -28, variant: 'a', portalVariant: 'a', anzeigeVariant: 'a' },
    { id: 'center', kennung: 'R02', name: 'Mitte', index: 1, x: 0, z: 0, variant: 'b', portalVariant: 'b', anzeigeVariant: 'b' },
    { id: 'south', kennung: 'R03', name: 'Süd', index: 2, x: 0, z: 28, variant: 'a', portalVariant: 'a', anzeigeVariant: 'a' },
  ];
  const PORTAL_BREITE = 11.6;
  const PORTAL_HOEHE = 4.4;
  const PORTAL_TIEFE = 1.4;
  const PORTAL_YAW = Math.PI / 2;            // lokale Spannachse X → Welt z
  const PORTAL_POST_OFF = 5.35;              // (9,80 lichte Breite + 0,90 Pfosten) / 2
  const PORTAL_POST_HALF = 0.45;             // 0,90 / 2 (entlang z)
  const PORTAL_DEPTH_HALF = 0.7;             // 1,40 / 2 (entlang x)
  const PORTAL_TOP = FLOOR_Y + PORTAL_HOEHE; // 4,60
  const PORTAL_LICHTE_BREITE = 2 * (PORTAL_POST_OFF - PORTAL_POST_HALF); // 9,80
  const ANZEIGE_Y = FLOOR_Y + 3.30;          // 3,50: Unterkante der Taktanzeige
  const ANZEIGE_B = 4.8;
  const ANZEIGE_H = 0.6;
  const ANZEIGE_T = 0.36;
  const ANZEIGE_TOP = ANZEIGE_Y + ANZEIGE_H; // 4,10
  const PORTAL_LICHTE_HOEHE = ANZEIGE_Y - FLOOR_Y; // 3,30
  const PORTAL_STURZ_BOTTOM = ANZEIGE_TOP;   // 4,10: Unterkante des Sturzes
  const PORTAL_LICHTE_HZ = PORTAL_POST_OFF - PORTAL_POST_HALF; // 4,90 (lichte Halbbreite)

  // Schallsegel + Klangbänke in den Reihen z = ±14 (Ost-West-Richtung).
  const SEGEL_Z = 14;
  const SEGEL_B = 16, SEGEL_H = 2.6, SEGEL_T = 1.3;
  const SEGEL_TOP = FLOOR_Y + SEGEL_H;       // 2,80
  const BANK_X = 22;
  const BANK_B = 12, BANK_H = 1.55, BANK_T = 2.4;
  const BANK_TOP = FLOOR_Y + BANK_H;         // 1,75
  const DURCHGANG_X = 12;                    // Mitte der 8-m-Lücken x ±8…±16

  // Spawn-Blenden bei x = ±48 (18 m lang, z −9…+9) und Anker.
  const SCREEN_X = 48;
  const SCREEN_B = 18, SCREEN_H = 3, SCREEN_T = 0.65;
  const SCREEN_HALF_Z = SCREEN_B / 2;        // 9,00
  const SCREEN_HALF_X = SCREEN_T / 2;        // 0,325
  const SCREEN_TOP = FLOOR_Y + SCREEN_H;     // 3,20
  const ANKER_X = 54, ANKER_RAND_X = 58, ANKER_Z = 4;

  // Landmarken: Fächerharfe (Nord), Bronzering (Süd), Stimmgabel (Mitte).
  const LANDMARK_Y = FLOOR_Y + 2.80;         // 3,00: 2,80 m über der Lauffläche
  const HARFE_B = 12, HARFE_H = 2.6, HARFE_T = 0.6;
  const BRONZE_B = 9.6, BRONZE_H = 2.8, BRONZE_T = 0.55;
  const FORK_B = 4, FORK_H = 2.4, FORK_T = 0.55;
  const HARFE_Z = BOUNDS.minZ;               // −48: Rückseite bündig an der Nordwand
  const BRONZE_Z = BOUNDS.maxZ;              // +48: Wandfläche bündig an der Südwand
  const FORK_Y = PORTAL_TOP;                 // 4,60: Scheitel des Mittelportals

  // Partiturtafeln an den Stirnwänden (West/Ost), Rückseite bündig an der Mauer.
  const TAFEL_B = 6.8, TAFEL_H = 1.2, TAFEL_T = 0.2;
  const TAFEL_Y = 2.80;                      // Unterkante (2,60 m über der Lauffläche)
  const TAFEL_TOP = TAFEL_Y + TAFEL_H;       // 4,00
  const TAFEL_X = BOUNDS.maxX - TAFEL_T / 2; // 63,90

  // Leitbänder: 1 cm stark, Oberseite bündig auf der Lauffläche.
  const BAND_L = 8, BAND_B = 0.7, BAND_T = 0.01;
  const BAND_Y = FLOOR_Y;                    // Oberseite bei 0,20
  const BAND_UNTEN = FLOOR_Y - BAND_T;       // 0,19
  const BAND_AUSGANG_X = 54, BAND_AUSGANG_Z = 13; // z 9…17

  // Lobby-/Menü-Eintrag (Level 12, Nachhall).
  const LOBBY_ENTRY = {
    id: MAP_ID,
    param: 'map=' + MAP_ID,
    level: LEVEL,
    title: 'Klanggarten',
    subtitle: 'Skulpturengarten für übergroße Musikinstrumente',
    mode: 'nachhall',
    size: '128 × 96 m',
    spawns: 6,
    ringe: 3,
  };

  // Teams: West trägt petrolfarbene Doppelstriche, Ost magentafarbene Rauten.
  // Die Zustandswerte der Ringe, Taktanzeigen und Partiturtafeln heißen
  // 'west'/'east'.
  const TEAM_DEFS = [
    { id: 'west', name: 'Petrol', symbol: 'doppelstrich', form: 'doppelstrich', color: '#16787f', seite: 'west' },
    { id: 'east', name: 'Magenta', symbol: 'raute', form: 'raute', color: '#c93482', seite: 'ost' },
  ];

  // Regelwerk des Nachhalls (nur Daten – die Durchsetzung fehlt in game.js).
  const NACHHALL_REGELN = {
    modus: 'nachhall',
    teamGroesse: 3,
    spielfeld: { breite: 128, tiefe: 96 },
    ringAnzahl: 3,
    ringPositionen: RING_DEFS.map(function (r) { return { id: r.id, kennung: r.kennung, x: r.x, z: r.z }; }),
    bedienRadius: RING_R,            // 1,80 m
    bedienDauer: 1.25,               // Sekunden Interaktion im Bedienkreis
    nachhallDauer: NACHHALL_DAUER,   // 4 Sekunden aktiver Nachhall
    nachhallBleibtNachVerlassen: true,   // bleibt aktiv, auch wenn die Person den Ring verlässt oder ausscheidet
    eigeneAktiveNichtAuffrischen: true,  // ein bereits aktiver eigener Ring lässt sich nicht auffrischen
    dieselbePersonErstNachAblauf: true,  // erst nach Ablauf oder Überschreiben des eigenen Nachhalls wieder auslösen
    beideTeamsImKreis: 'abbruch',        // laufende Interaktion bricht ab, Nachhall läuft weiter
    ueberschreiben: 'gegnerNurAllein',   // Überschreiben nur, wenn nur noch das gegnerische Team im Kreis steht
    mehrerePersonen: 'keineBeschleunigung',
    zweiVerschiedenePersonen: true,      // Punkt braucht zwei verschiedene Personen desselben Teams
    zweiVerschiedeneRinge: true,
    gleichzeitigAktiv: true,             // beide Nachhalle gleichzeitig aktiv
    beideTeamsGleichzeitig: 'ausgeschlossen', // ein Ring hält nur einen Nachhall
    punkteProPaar: 1,
    punkteZumSieg: 5,
    spielzeit: 420,                  // 7 Minuten; Pausen nach einem Punkt zählen nicht
    pausenZaehlenNicht: true,
    rundenReset: { ringeNeutral: true, pause: 3, spawn: 'eigeneAnker' },
    pausenDauer: 3,
    gleichstand: 'verlaengerung',    // neutrale Ringe, frische Spawns, nächster Punkt entscheidet
    respawnSekunden: 5,
    spawnAnkerProTeam: 3,
    spawnWarteschlange: true,        // ist kein eigener Anker frei, wartet der Respawn
    teams: TEAM_DEFS.map(function (t) {
      return { id: t.id, name: t.name, symbol: t.symbol, form: t.form, color: t.color, seite: t.seite };
    }),
  };

  // Spawnpunkte: je drei pro Team hinter der Spawn-Blende (x = ±24). West
  // (Petrol, Doppelstrich) blickt nach Osten (+x, yaw +π/2), Ost (Magenta,
  // Raute) nach Westen (−x, yaw −π/2).
  const SPAWN_DEFS = [
    { x: -ANKER_X, z: -ANKER_Z, yaw: Math.PI / 2, team: 'west' },
    { x: -ANKER_X, z: ANKER_Z, yaw: Math.PI / 2, team: 'west' },
    { x: -ANKER_RAND_X, z: 0, yaw: Math.PI / 2, team: 'west' },
    { x: ANKER_X, z: -ANKER_Z, yaw: -Math.PI / 2, team: 'east' },
    { x: ANKER_X, z: ANKER_Z, yaw: -Math.PI / 2, team: 'east' },
    { x: ANKER_RAND_X, z: 0, yaw: -Math.PI / 2, team: 'east' },
  ];

  // Klangbänke: West (x < 0) Variante a (Wellenlinien), Ost (x > 0) b (Messingpunkte).
  const BANK_DEFS = [
    { x: -BANK_X, z: -SEGEL_Z, variant: 'a' },
    { x: -BANK_X, z: SEGEL_Z, variant: 'a' },
    { x: BANK_X, z: -SEGEL_Z, variant: 'b' },
    { x: BANK_X, z: SEGEL_Z, variant: 'b' },
  ];

  // Partiturtafeln: West heller Rahmen (a), Ost dunkler Rahmen (b).
  const TAFEL_DEFS = [
    { id: 'west', wand: 'west', x: -TAFEL_X, yaw: Math.PI / 2, variant: 'a' },
    { id: 'east', wand: 'ost', x: TAFEL_X, yaw: -Math.PI / 2, variant: 'b' },
  ];

  // Leitbänder: vier Durchgangs-Bänder (a) in den 4-m-Lücken bei (±6, ±7) und
  // vier Spawn-Ausgangs-Bänder (b) außerhalb der Blendennden bei (±27, ±6,5).
  const BAND_DEFS = [];
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      BAND_DEFS.push({ x: sx * DURCHGANG_X, z: sz * SEGEL_Z, yaw: 0, variant: 'a', art: 'durchgang' });
    }
  }
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      BAND_DEFS.push({ x: sx * BAND_AUSGANG_X, z: sz * BAND_AUSGANG_Z, yaw: Math.PI / 2, variant: 'b', art: 'spawn-ausgang' });
    }
  }

  // Heller Sandstein, Lavendelgrau, mattes Messing und Schilfgrün im Tageslicht:
  // helle, weiche Gartenwelt mit lavendelgrauem Dunst und warmem Sand-Rim.
  const RIM = { color: 0xf7e9cf, intensity: 0.28, power: 3.0 };
  const SKY_COLOR = 0xd9d2d8;
  const FOG_DENSITY = 0.0026;

  // Quarzlinien-Kacheln (Gartenkachel Variante b), an beiden Hauptachsen
  // gespiegelt: 48 Kacheln auf einem ruhigen Raster.
  function isQuartzTile(i, j) {
    const ci = Math.min(i, COLS - 1 - i);
    const cj = Math.min(j, ROWS - 1 - j);
    return ci % 4 === 1 && cj % 4 === 1;
  }

  // ---------------------------------------------------------------------------
  // Textur-Nachholung für die Bausteine ohne eigene Textur
  // ---------------------------------------------------------------------------
  // Gemeinsame, nahtlos kachelnde Sandsteinkorn-DataTexture (128 × 128,
  // Grauwerte 0,84…1,0): periodisches Wert-Rauschen in drei Oktaven plus feine
  // helle und dunkle Mineralkörner (Quarzsprenkel). Sie wird als map auf alle
  // nicht leuchtenden MeshStandardMaterialien ohne eigene Textur gelegt
  // (Leuchtflächen mit emissive bleiben unangetastet). Fehlende oder zu grobe
  // UVs werden durch eine Box-Projektion in Metern ersetzt (eine Kachel ≈ 1,25 m).
  const SAND_TEXTURE_NAME = 'Klanggarten_Sandsteinkorn';
  const SAND_UV_SCALE = 0.8;
  let sandTextureCache = null;

  function makeSandTexture(T) {
    if (sandTextureCache) return sandTextureCache;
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
    tex.name = SAND_TEXTURE_NAME;
    tex.wrapS = T.RepeatWrapping;
    tex.wrapT = T.RepeatWrapping;
    tex.magFilter = T.LinearFilter;
    tex.minFilter = T.LinearMipmapLinearFilter;
    tex.generateMipmaps = true;
    if (T.SRGBColorSpace && 'colorSpace' in tex) tex.colorSpace = T.SRGBColorSpace;
    tex.needsUpdate = true;
    sandTextureCache = tex;
    return tex;
  }

  // Box-Projektion in Metern (ersetzt vorhandene UVs, idempotent je Geometrie).
  function applySandUV(T, geo) {
    if (!geo || geo.userData.klanggartenSandUv) return;
    const pos = geo.attributes.position, nor = geo.attributes.normal;
    if (!pos || !nor) return;
    const uv = new Float32Array(pos.count * 2);
    for (let i = 0; i < pos.count; i++) {
      const nx = Math.abs(nor.getX(i)), ny = Math.abs(nor.getY(i)), nz = Math.abs(nor.getZ(i));
      let u, v;
      if (ny >= nx && ny >= nz) { u = pos.getX(i); v = pos.getZ(i); }        // oben/unten
      else if (nx >= nz) { u = pos.getZ(i); v = pos.getY(i); }               // +X/−X
      else { u = pos.getX(i); v = pos.getY(i); }                             // +Z/−Z
      uv[i * 2] = u * SAND_UV_SCALE;
      uv[i * 2 + 1] = v * SAND_UV_SCALE;
    }
    geo.setAttribute('uv', new T.BufferAttribute(uv, 2));
    geo.userData.klanggartenSandUv = true;
  }

  // Legt die Sandsteinkorn-Textur auf alle passenden Materialien eines Prototyps.
  function applyProtoTextures(T, proto) {
    if (!proto || !proto.traverse) return 0;
    const tex = makeSandTexture(T);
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
        m.userData.sandTexture = SAND_TEXTURE_NAME;
        m.needsUpdate = true;
        added++;
        touched = true;
      }
      if (touched) applySandUV(T, o.geometry);
    });
    return added;
  }

  // ---------------------------------------------------------------------------
  // Statisches Backen (Draw-Call-Reduktion, Bauart wie scherbenhof.js)
  // ---------------------------------------------------------------------------
  // Der Builder klont je Variante EINEN Prototyp (Klone teilen Geometrie,
  // Materialien und Texturen) und verschmilzt danach alle statischen Meshes je
  // Material (+ Attribut-/Schatten-Signatur) zu einem Mesh. Nicht gebacken
  // werden Meshes mit userData.noBake – der Builder markiert vorher den ganzen
  // Teilbaum der keepGroups (Resonanzringe, Taktanzeigen, Partiturtafeln,
  // Landmarken, Lichter). Meshes mit negativem Matrix-Determinanten bekommen
  // beim Lesen eine umgekehrte Dreiecksreihenfolge. Schlägt das Backen fehl,
  // bleibt der Baum stehen.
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
    merged.name = 'Klanggarten12_Gebaeude';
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
      mesh.name = 'Klanggarten_' + (b.material.name || 'Material');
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

  // Helle Gartenstimmung: Standardlichter der Szene (Hemisphäre, Sonne, Fill)
  // auf warmes Tageslicht setzen, bevor die eigenen Lichter dazukommen.
  function tuneLights(scene) {
    scene.traverse(function (o) {
      if (o.isHemisphereLight) {
        o.color.setHex(0xfdf6ee);
        o.groundColor.setHex(0x9b8f88);
        o.intensity = 0.88;
      } else if (o.isDirectionalLight) {
        if (o.castShadow) { o.color.setHex(0xfff1da); o.intensity = 1.85; }
        else { o.color.setHex(0xc9d3e6); o.intensity = 0.45; }
      }
    });
  }

  // ---------------------------------------------------------------------------
  // Karten-Builder
  // ---------------------------------------------------------------------------
  function build(T, scene, A) {
    if (!T || !scene) throw new Error('Klanggarten.build: THREE und scene werden benötigt.');
    if (!A || !A.gartenkachel || !A.gartenmauer || !A.resonanzring || !A.resonanzportal ||
        !A.taktanzeige || !A.schallsegel || !A.klangbank || !A.spawnblende || !A.spawnmarke ||
        !A.faecherharfe || !A.bronzering || !A.stimmgabel || !A.leitband || !A.partiturtafel ||
        !A.metronom || !A.windspiel || !A.brunnen || !A.gartenlaterne || !A.schilfhalme || !A.pauke) {
      throw new Error('Klanggarten.build: window.KLANGGARTEN_ASSETS fehlt oder unvollständig (klanggarten-assets.bundle.js noch nicht geladen?).');
    }

    try { tuneLights(scene); } catch (_) { /* Lichtstimmung ist optional */ }

    const root = new T.Group();
    root.name = 'Klanggarten12_Welt';

    const solids = [];     // Bewegung/Schüsse: shape box (yaw, top, far, bei Überkopf bottom)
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
        if (typeof factory !== 'function') throw new Error('Klanggarten.build: Asset fehlt: ' + kind);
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
    // 1 · Unterbau: 32 × 24 Gartenkacheln à 4 × 4 m (Lauffläche y = 0,20)
    // =========================================================================
    let gartenkacheln = 0;
    let quarzkacheln = 0;
    for (let i = 0; i < COLS; i++) {
      for (let j = 0; j < ROWS; j++) {
        const tx = BOUNDS.minX + TILE / 2 + i * TILE;
        const tz = BOUNDS.minZ + TILE / 2 + j * TILE;
        const quartz = isQuartzTile(i, j);
        place(A.gartenkachel, 'gartenkachel', tx, tz, 0, { y: 0, variant: quartz ? 'b' : 'a' });
        gartenkacheln++;
        if (quartz) quarzkacheln++;
      }
    }

    // =========================================================================
    // 2 · Gartenmauern: 112 Module à 4 × 4 × 0,5 m lückenlos außen
    //     (kleine Module, Maß unverändert; Innenflächen auf x = ±64, z = ±48)
    // =========================================================================
    // Quader mittig: Innenfläche auf der Kartengrenze → Mitte 0,25 m außerhalb.
    // Nord yaw 0 bei z = −48,25 · Süd π bei z = +48,25 · West +π/2 bei x = −64,25 ·
    // Ost −π/2 bei x = +64,25. Standfläche der Wand ist der Boden (y = 0,20).
    // Variante a/b im Wechsel (b = Putz mit eingelassenem Schilfband).
    const EDGE_OFF = WALL_D / 2;
    const WALL_L = 4;              // Modullänge der Gartenmauer (unverändert)
    let mauern = 0;
    for (let i = 0; i < COLS * (TILE / WALL_L); i++) {
      const cx = BOUNDS.minX + WALL_L / 2 + i * WALL_L;
      const variant = i % 2 === 0 ? 'a' : 'b';
      place(A.gartenmauer, 'gartenmauer', cx, BOUNDS.minZ - EDGE_OFF, 0, { y: FLOOR_Y, variant: variant });
      solidBox(cx, BOUNDS.minZ - EDGE_OFF, WALL_L / 2, EDGE_OFF, WALL_TOP, { yaw: 0, wall: true, walk: false, outerWall: true });
      obstacleBox(cx, BOUNDS.minZ - EDGE_OFF, 0, WALL_L / 2, EDGE_OFF, 'outer-wall');
      mauern++;
      place(A.gartenmauer, 'gartenmauer', cx, BOUNDS.maxZ + EDGE_OFF, Math.PI, { y: FLOOR_Y, variant: variant });
      solidBox(cx, BOUNDS.maxZ + EDGE_OFF, WALL_L / 2, EDGE_OFF, WALL_TOP, { yaw: Math.PI, wall: true, walk: false, outerWall: true });
      obstacleBox(cx, BOUNDS.maxZ + EDGE_OFF, Math.PI, WALL_L / 2, EDGE_OFF, 'outer-wall');
      mauern++;
    }
    for (let j = 0; j < ROWS * (TILE / WALL_L); j++) {
      const cz = BOUNDS.minZ + WALL_L / 2 + j * WALL_L;
      const variant = j % 2 === 0 ? 'a' : 'b';
      place(A.gartenmauer, 'gartenmauer', BOUNDS.minX - EDGE_OFF, cz, Math.PI / 2, { y: FLOOR_Y, variant: variant });
      solidBox(BOUNDS.minX - EDGE_OFF, cz, WALL_L / 2, EDGE_OFF, WALL_TOP, { yaw: Math.PI / 2, wall: true, walk: false, outerWall: true });
      obstacleBox(BOUNDS.minX - EDGE_OFF, cz, Math.PI / 2, WALL_L / 2, EDGE_OFF, 'outer-wall');
      mauern++;
      place(A.gartenmauer, 'gartenmauer', BOUNDS.maxX + EDGE_OFF, cz, -Math.PI / 2, { y: FLOOR_Y, variant: variant });
      solidBox(BOUNDS.maxX + EDGE_OFF, cz, WALL_L / 2, EDGE_OFF, WALL_TOP, { yaw: -Math.PI / 2, wall: true, walk: false, outerWall: true });
      obstacleBox(BOUNDS.maxX + EDGE_OFF, cz, -Math.PI / 2, WALL_L / 2, EDGE_OFF, 'outer-wall');
      mauern++;
    }

    // =========================================================================
    // 3 · Resonanzringe, Resonanzportale, Taktanzeigen (Nord · Mitte · Süd)
    // =========================================================================
    // Portale: 5,80 × 4,40 × 0,70, mit yaw π/2 in Nord-Süd-Richtung. Pfosten bei
    // z = Ring ± 2,675: innere Flächen bei Ring ± 2,45 → 4,90 m lichte Breite,
    // außerhalb des Bedienkreises (1,80 m). Der Sturz (Unterkante 4,10) und die
    // Taktanzeige (Unterkante 3,50, 2,40 × 0,60 × 0,18) sind Überkopf-Solids mit
    // bottom: game.js lässt Spieler und Schüsse darunter durch (3,30 m lichte
    // Höhe unter der Anzeige). Die Ringe sind bündige, kollisionsfreie Einlagen.
    const ringe = [];
    const ringePunkte = [];

    function portalDaten(def) {
      return {
        x: def.x, y: FLOOR_Y, z: def.z, yaw: PORTAL_YAW, variant: def.portalVariant,
        breite: PORTAL_BREITE, hoehe: PORTAL_HOEHE, tiefe: PORTAL_TIEFE, oben: PORTAL_TOP,
        pfostenZ: [def.z - PORTAL_POST_OFF, def.z + PORTAL_POST_OFF],
        lichteBreite: PORTAL_LICHTE_BREITE, lichteHoehe: PORTAL_LICHTE_HOEHE,
        sturzUnterkante: PORTAL_STURZ_BOTTOM,
      };
    }
    function anzeigeDaten(def) {
      return {
        x: def.x, y: ANZEIGE_Y, z: def.z, yaw: PORTAL_YAW, variant: def.anzeigeVariant,
        breite: ANZEIGE_B, hoehe: ANZEIGE_H, tiefe: ANZEIGE_T,
        unterkante: ANZEIGE_Y, oberkante: ANZEIGE_TOP,
      };
    }

    RING_DEFS.forEach(function (def, index) {
      // Portal (gebacken) mit yaw π/2; 11,6 × 4,4 × 1,4 (Modell in der Fläche ×2).
      const portalMesh = place(A.resonanzportal, 'resonanzportal', def.x, def.z, PORTAL_YAW, { y: FLOOR_Y, variant: def.portalVariant, scale: [2, 1, 2] });
      // Pfosten-Solids (außerhalb 3,60 m: Innenkanten bei Ring ± 4,90).
      for (const ps of [-1, 1]) {
        const pz = def.z + ps * PORTAL_POST_OFF;
        solidBox(def.x, pz, PORTAL_DEPTH_HALF, PORTAL_POST_HALF, PORTAL_TOP, {
          yaw: 0, wall: true, walk: false, portalPost: true, portal: def.id,
        });
        obstacleBox(def.x, pz, 0, PORTAL_DEPTH_HALF, PORTAL_POST_HALF, 'portal-post');
      }
      // Sturz zwischen den Pfosten (Unterkante 4,10) und Taktanzeige (Unterkante
      // 3,50) als Überkopf-Solids mit bottom → Durchfahrt 9,80 m × 3,30 m frei.
      solidBox(def.x, def.z, PORTAL_DEPTH_HALF, PORTAL_LICHTE_HZ, PORTAL_TOP, {
        yaw: 0, wall: true, walk: false, portalLintel: true, portal: def.id, bottom: PORTAL_STURZ_BOTTOM,
      });
      solidBox(def.x, def.z, ANZEIGE_T / 2, ANZEIGE_B / 2, ANZEIGE_TOP, {
        yaw: 0, wall: true, walk: false, portalDisplay: true, portal: def.id, bottom: ANZEIGE_Y,
      });

      // Resonanzring: zustandsbehaftetes Modell direkt (nicht geklont), damit
      // userData.setState erhalten bleibt; kollisionsfrei, ungebacken.
      // Ø 7,2 m (Modell Ø 3,6 m, in der Fläche ×2).
      const ring = A.resonanzring(def.variant);
      applyProtoTextures(T, ring);
      ring.position.set(def.x, FLOOR_Y, def.z);
      ring.rotation.y = 0;
      ring.scale.set(2, 1, 2);
      ring.userData.collidable = false;
      ring.userData.setState({ phase: 'neutral', team: null, fraction: 0 });
      root.add(ring);
      keepGroups.push(ring);

      // Taktanzeige: setzt sich selbst auf y = 3,50 (0,20 + 3,30) und dreht die
      // Sichtflächen nach Ost/West; kollisionsfrei, ungebacken. 4,8 × 0,6 × 0,36
      // (Modell in der Fläche ×2).
      const display = A.taktanzeige(def.anzeigeVariant);
      applyProtoTextures(T, display);
      display.position.set(def.x, ANZEIGE_Y, def.z);
      display.scale.set(2, 1, 2);
      display.userData.collidable = false;
      display.userData.setState({ phase: 'neutral' });
      root.add(display);
      keepGroups.push(display);

      ringe.push({
        id: def.id, kennung: def.kennung, name: def.name, index: index,
        x: def.x, y: FLOOR_Y, z: def.z, r: RING_R,
        variant: def.variant,
        portal: portalDaten(def), anzeige: anzeigeDaten(def),
        phase: 'neutral', team: null, progress: 0, remainingSeconds: 0, contested: false, triggeredBy: null,
        modell: ring, portalMesh: portalMesh, anzeigeMesh: display,
      });
      ringePunkte.push({
        id: def.id, kennung: def.kennung, name: def.name, index: index,
        x: def.x, y: FLOOR_Y, z: def.z, r: RING_R,
        variant: def.variant,
        portal: portalDaten(def), anzeige: anzeigeDaten(def),
      });
    });

    // =========================================================================
    // 4 · Schallsegel bei (0, ±14) und Klangbänke bei (±22, ±14)
    // =========================================================================
    // Segel 16 × 2,6 × 1,3 (Ost-West, Modell in der Fläche ×2): Nord a
    // (senkrechtes Lamellenrelief), Süd b (waagerechtes). Bänke 12 × 1,55 × 2,4:
    // West a, Ost b. Zwischen Segelende (|x| = 8) und Bankende (|x| = 16)
    // bleiben die 8-m-Durchgänge.
    const segelDefs = [
      { z: -SEGEL_Z, seite: 'nord', variant: 'a' },
      { z: SEGEL_Z, seite: 'sued', variant: 'b' },
    ];
    const schallsegel = [];
    for (const def of segelDefs) {
      place(A.schallsegel, 'schallsegel', 0, def.z, 0, { y: FLOOR_Y, variant: def.variant, scale: [2, 1, 2] });
      solidBox(0, def.z, SEGEL_B / 2, SEGEL_T / 2, SEGEL_TOP, {
        yaw: 0, wall: true, walk: false, acousticScreen: true, seite: def.seite,
      });
      obstacleBox(0, def.z, 0, SEGEL_B / 2, SEGEL_T / 2, 'acoustic-screen');
      schallsegel.push({
        x: 0, y: FLOOR_Y, z: def.z, yaw: 0, variant: def.variant, seite: def.seite,
        breite: SEGEL_B, hoehe: SEGEL_H, tiefe: SEGEL_T, oben: SEGEL_TOP,
      });
    }
    const klangbaenke = [];
    for (const def of BANK_DEFS) {
      place(A.klangbank, 'klangbank', def.x, def.z, 0, { y: FLOOR_Y, variant: def.variant, scale: [2, 1, 2] });
      solidBox(def.x, def.z, BANK_B / 2, BANK_T / 2, BANK_TOP, {
        yaw: 0, wall: true, walk: false, soundBench: true,
      });
      obstacleBox(def.x, def.z, 0, BANK_B / 2, BANK_T / 2, 'sound-bench');
      klangbaenke.push({
        x: def.x, y: FLOOR_Y, z: def.z, yaw: 0, variant: def.variant,
        breite: BANK_B, hoehe: BANK_H, tiefe: BANK_T, oben: BANK_TOP,
      });
    }

    // =========================================================================
    // 5 · Spawn-Blenden bei x = ±48 (um π/2 gedreht) und sechs Anker
    // =========================================================================
    // Blende 18 × 3 × 0,65 (Modell 9 breit, lokal x ×2): lokal Breite 9 entlang
    // x → nach yaw π/2 entlang z (z −9…+9), Tiefe 0,65 entlang x. West = Petrol
    // (Doppelstrich, Variante a), Ost = Magenta (Raute, Variante b). Beide Enden
    // (|z| > 9) bleiben als Ausgänge frei.
    for (const side of [-1, 1]) {
      const sx = side * SCREEN_X;
      const variant = side < 0 ? 'a' : 'b';
      place(A.spawnblende, 'spawnblende', sx, 0, Math.PI / 2, { y: FLOOR_Y, variant: variant, scale: [2, 1, 1] });
      solidBox(sx, 0, SCREEN_HALF_X, SCREEN_HALF_Z, SCREEN_TOP, {
        yaw: 0, wall: true, walk: false, spawnScreen: true,
      });
      obstacleBox(sx, 0, 0, SCREEN_HALF_X, SCREEN_HALF_Z, 'spawn-screen');
    }

    const spawns = SPAWN_DEFS.map(function (sp) { return { x: sp.x, z: sp.z, yaw: sp.yaw, team: sp.team }; });

    // Spawn-Marken: 0,80 × 0,02 × 0,80, Oberseite bündig bei y = 0,20,
    // kollisionsfrei. West a (Doppelstrich), Ost b (Raute).
    const spawnmarken = [];
    for (const sp of SPAWN_DEFS) {
      const variant = sp.team === 'west' ? 'a' : 'b';
      const g = place(A.spawnmarke, 'spawnmarke', sp.x, sp.z, 0, { y: FLOOR_Y, variant: variant });
      g.userData.collidable = false;
      spawnmarken.push({
        x: sp.x, y: FLOOR_Y, z: sp.z, team: sp.team, variant: variant,
        breite: 0.8, hoehe: 0.02, tiefe: 0.8, oben: FLOOR_Y, mesh: g,
      });
    }

    // =========================================================================
    // 6 · Landmarken: Fächerharfe (Nord), Bronzering (Süd), Stimmgabel (Mitte)
    // =========================================================================
    // Harfe: Ursprung rückseitig an der Unterkante, Schauseite +Z nach Süden,
    // Rückseite bündig an der Nordwand (z = −48), Unterkante y = 3,00. Breite ×2
    // (12 × 2,6 × 0,6).
    const faecherharfeMesh = place(A.faecherharfe, 'faecherharfe', 0, HARFE_Z, 0, { y: LANDMARK_Y, variant: 'a', keep: true, scale: [2, 1, 1] });
    faecherharfeMesh.userData.collidable = false;
    // Bronzering: Wandfläche z = 0, Sichtseite +Z; für die Südwand um π gedreht
    // und an der Südwand (z = +48) platziert, Unterkante y = 3,00. 9,6 × 2,8 × 0,55.
    const bronzeringMesh = place(A.bronzering, 'bronzering', 0, BRONZE_Z, Math.PI, { y: LANDMARK_Y, variant: 'b', keep: true, scale: [2, 1, 1] });
    bronzeringMesh.userData.collidable = false;
    // Stimmgabel: y = 0 auf dem Scheitel des Mittelportals (4,60), yaw π/2
    // (Breite entlang z, wie das Portal). 4 × 2,4 × 0,55.
    const stimmgabelMesh = place(A.stimmgabel, 'stimmgabel', 0, 0, PORTAL_YAW, { y: FORK_Y, variant: 'a', keep: true, scale: [2, 1, 1] });
    stimmgabelMesh.userData.collidable = false;

    // =========================================================================
    // 7 · Partiturtafeln an den Stirnwänden + Partitur-Anbindung
    // =========================================================================
    // Zweiseitig nicht nötig: je eine Tafel pro Stirnwand, Anzeige zur Karte.
    // Beide zeigen denselben Stand (Punktestand West/Ost + Ringe in fester
    // Reihenfolge Nord–Mitte–Süd) über userData.setState({score, rings}).
    const ECHO_SEKUNDEN = NACHHALL_DAUER;
    const PARTITUR_KEYS = ['north', 'center', 'south'];
    const PHASEN = ['neutral', 'activating', 'active'];

    function leererPartiturRing() {
      return { echo: null, activation: null, contested: false };
    }
    function kopiePartiturRing(e) {
      return {
        echo: e && e.echo ? { team: e.echo.team, remainingSeconds: e.echo.remainingSeconds } : null,
        activation: e && e.activation ? { team: e.activation.team, progress: e.activation.progress } : null,
        contested: !!(e && e.contested),
      };
    }

    const partitur = {
      score: { west: 0, east: 0 },
      rings: { north: leererPartiturRing(), center: leererPartiturRing(), south: leererPartiturRing() },
    };

    const partiturtafeln = [];
    for (const def of TAFEL_DEFS) {
      const board = A.partiturtafel(def.variant);
      applyProtoTextures(T, board);
      board.position.set(def.x, TAFEL_Y, 0); // Unterkante 2,80; Rückseite bündig an der Wand
      board.rotation.y = def.yaw;
      board.scale.set(2, 1, 1); // 6,8 × 1,2 × 0,2 (Breite ×2)
      board.userData.collidable = false;
      board.userData.setState({ score: { west: 0, east: 0 }, rings: partitur.rings });
      root.add(board);
      keepGroups.push(board);
      partiturtafeln.push({
        id: def.id, wand: def.wand, x: def.x, y: TAFEL_Y, z: 0, yaw: def.yaw, variant: def.variant,
        breite: TAFEL_B, hoehe: TAFEL_H, tiefe: TAFEL_T,
        unterkante: TAFEL_Y, oberkante: TAFEL_TOP, mesh: board,
      });
    }

    // =========================================================================
    // 8 · Leitbänder (8) bei y = 0,20 (Oberseite bündig), kollisionsfrei
    //     (8 × 0,01 × 0,70: Modell in der Fläche ×2)
    // =========================================================================
    const leitbaender = [];
    for (const def of BAND_DEFS) {
      const g = place(A.leitband, 'leitband', def.x, def.z, def.yaw, { y: BAND_Y, variant: def.variant, scale: [2, 1, 2] });
      g.userData.collidable = false;
      leitbaender.push({
        x: def.x, y: BAND_Y, z: def.z, yaw: def.yaw, variant: def.variant, art: def.art,
        laenge: BAND_L, breite: BAND_B, hoehe: BAND_T, oben: BAND_Y, unten: BAND_UNTEN, mesh: g,
      });
    }

    // =========================================================================
    // 8b · Set-Dressing (symmetrisch zu beiden Hauptachsen): Metronome,
    //      Windspiele, Brunnen, Laternen, Schilf, Pauken + Goldstaub-Partikel
    // =========================================================================
    // 70/30-Staffelung: Pauken/Brunnen nahe an Wegen (mittel), Laternen als
    // feine Wegbegleitung, Schilf/Metronome an Mauern und Ecken (Rahmen).
    // Alles außerhalb der Sichtachsen Spawn→Ring→Landmarke (x = 0 frei).

    // --- Metronome (4×, dekorativer Fokuspunkt in den Quadranten) -------------
    const METRONOM_DEFS = [
      { x: 36, z: 22 }, { x: -36, z: 22 }, { x: 36, z: -22 }, { x: -36, z: -22 },
    ];
    const metronome = [];
    for (let i = 0; i < METRONOM_DEFS.length; i++) {
      const d = METRONOM_DEFS[i];
      const g = place(A.metronom, 'metronom', d.x, d.z, (i % 2) * Math.PI / 2, { y: FLOOR_Y, variant: i % 2 ? 'b' : 'a', keep: true });
      g.userData.collidable = false;
      solidBox(d.x, d.z, 0.95, 0.75, FLOOR_Y + 2.45, { yaw: 0, wall: true, walk: false, deco: 'metronom' });
      obstacleBox(d.x, d.z, 0, 0.95, 0.75, 'deko');
      // Pendel im Klon finden (Name 'Pendel') für die Animation in update().
      let pendel = null;
      g.traverse(function (o) { if (!pendel && o.name === 'Pendel') pendel = o; });
      metronome.push({ x: d.x, z: d.z, mesh: g, pendel: pendel, phase: i * 1.7 });
    }

    // --- Windspiele (4×, freistehende Röhrenglocken) --------------------------
    const WINDSPIEL_DEFS = [
      { x: 44, z: 14 }, { x: -44, z: 14 }, { x: 44, z: -14 }, { x: -44, z: -14 },
    ];
    const windspiele = [];
    for (let i = 0; i < WINDSPIEL_DEFS.length; i++) {
      const d = WINDSPIEL_DEFS[i];
      const g = place(A.windspiel, 'windspiel', d.x, d.z, i % 2 ? Math.PI / 2 : 0, { y: FLOOR_Y, variant: i % 2 ? 'b' : 'a', keep: true });
      g.userData.collidable = false;
      // Nur die Standplatte blockiert (niedrig, schmal): Galgenbeine sind dünn.
      solidBox(d.x, d.z, 1.35, 0.6, FLOOR_Y + 0.35, { yaw: 0, wall: true, walk: false, deco: 'windspiel' });
      obstacleBox(d.x, d.z, 0, 1.35, 0.6, 'deko');
      let klaenge = null;
      g.traverse(function (o) { if (!klaenge && o.name === 'Klaenge') klaenge = o; });
      windspiele.push({ x: d.x, z: d.z, mesh: g, klaenge: klaenge, phase: i * 2.3 });
    }

    // --- Brunnen (4×, Perlmutt-Becken mit Mittelsäule, niedrige Deckung) -----
    const BRUNNEN_DEFS = [
      { x: 28, z: 28 }, { x: -28, z: 28 }, { x: 28, z: -28 }, { x: -28, z: -28 },
    ];
    const brunnen = [];
    for (let i = 0; i < BRUNNEN_DEFS.length; i++) {
      const d = BRUNNEN_DEFS[i];
      const g = place(A.brunnen, 'brunnen', d.x, d.z, i * Math.PI / 4, { y: FLOOR_Y, variant: i % 2 ? 'b' : 'a' });
      g.userData.collidable = false;
      solidBox(d.x, d.z, 1.7, 1.7, FLOOR_Y + 0.8, { yaw: 0, wall: true, walk: false, lowCover: true, deco: 'brunnen' });
      obstacleBox(d.x, d.z, 0, 1.7, 1.7, 'deko');
      brunnen.push({ x: d.x, z: d.z, mesh: g });
    }

    // --- Gartenlaternen (8×, schlank, kollisionsfrei, warme Leuchtscheiben) --
    const LATERNE_DEFS = [
      { x: 6, z: 7 }, { x: -6, z: 7 }, { x: 6, z: -7 }, { x: -6, z: -7 },
      { x: 6, z: 21 }, { x: -6, z: 21 }, { x: 6, z: -21 }, { x: -6, z: -21 },
    ];
    const laternen = [];
    for (let i = 0; i < LATERNE_DEFS.length; i++) {
      const d = LATERNE_DEFS[i];
      const g = place(A.gartenlaterne, 'gartenlaterne', d.x, d.z, i * Math.PI / 16, { y: FLOOR_Y, variant: i % 2 ? 'b' : 'a' });
      g.userData.collidable = false;
      laternen.push({ x: d.x, z: d.z, mesh: g });
    }

    // --- Schilfcluster (8×) an Mauern und Ecken, komplett durchlässig -------
    const SCHILF_DEFS = [
      { x: 57, z: 42 }, { x: -57, z: 42 }, { x: 57, z: -42 }, { x: -57, z: -42 },
      { x: 62, z: 20 }, { x: -62, z: 20 }, { x: 62, z: -20 }, { x: -62, z: -20 },
    ];
    for (let i = 0; i < SCHILF_DEFS.length; i++) {
      const d = SCHILF_DEFS[i];
      const g = place(A.schilfhalme, 'schilfhalme', d.x, d.z, i * 1.3, { y: FLOOR_Y, variant: i % 2 ? 'b' : 'a', scale: [1, 0.8 + (i % 3) * 0.15, 1] });
      g.userData.collidable = false;
    }

    // --- Pauken (4 Standorte, je 2 versetzt: Pauken-Cluster an Wegen) --------
    const PAUKEN_DEFS = [
      { x: 33, z: 13.5 }, { x: -33, z: 13.5 }, { x: 33, z: -13.5 }, { x: -33, z: -13.5 },
    ];
    const pauken = [];
    for (let i = 0; i < PAUKEN_DEFS.length; i++) {
      const d = PAUKEN_DEFS[i];
      const sgn = d.z > 0 ? 1 : -1;
      const defs = [
        { x: d.x, z: d.z, yaw: 0.4 * sgn, scale: 1.0, variant: 'a' },
        { x: d.x + 2.2 * (d.x > 0 ? 1 : -1), z: d.z + 2.6 * sgn, yaw: 1.2 * sgn, scale: 0.85, variant: 'b' },
      ];
      for (const p of defs) {
        place(A.pauke, 'pauke', p.x, p.z, p.yaw, { y: FLOOR_Y, variant: p.variant, scale: [p.scale, p.scale, p.scale] });
        solidBox(p.x, p.z, 0.62, 0.62, FLOOR_Y + 1.1 * p.scale, { yaw: 0, wall: true, walk: false, lowCover: true, deco: 'pauke' });
        obstacleBox(p.x, p.z, 0, 0.62, 0.62, 'deko');
        pauken.push({ x: p.x, z: p.z });
      }
    }

    // --- Goldstaub-Partikel (Motes, ~160 Punkte, additiv, weich) -------------
    // Sanftes Treiben in Bodennähe: gibt der Mittachse Lichtkontrast, ohne
    // zusätzliche Lichter. noBake + keep, damit das Backen sie nicht entfernt.
    const motesGroup = new T.Group();
    motesGroup.name = 'Klanggarten_Goldstaub';
    motesGroup.userData.noBake = true;
    const MOTES_N = 160;
    const motesGeo = new T.BufferGeometry();
    const motesPos = new Float32Array(MOTES_N * 3);
    for (let i = 0; i < MOTES_N; i++) {
      motesPos[i * 3] = (Math.random() - 0.5) * 110;
      motesPos[i * 3 + 1] = 0.5 + Math.random() * 4.5;
      motesPos[i * 3 + 2] = (Math.random() - 0.5) * 78;
    }
    motesGeo.setAttribute('position', new T.BufferAttribute(motesPos, 3));
    const motesCanvas = document.createElement('canvas');
    motesCanvas.width = 32; motesCanvas.height = 32;
    const mctx = motesCanvas.getContext('2d');
    const mgrad = mctx.createRadialGradient(16, 16, 0, 16, 16, 16);
    mgrad.addColorStop(0, 'rgba(255,244,214,1)');
    mgrad.addColorStop(0.4, 'rgba(243,223,174,0.55)');
    mgrad.addColorStop(1, 'rgba(243,223,174,0)');
    mctx.fillStyle = mgrad;
    mctx.fillRect(0, 0, 32, 32);
    const motesTex = new T.CanvasTexture(motesCanvas);
    const motesMat = new T.PointsMaterial({
      color: 0xf3dfae, size: 0.22, map: motesTex, transparent: true, opacity: 0.55,
      blending: T.AdditiveBlending, depthWrite: false, fog: false, sizeAttenuation: true,
    });
    motesMat.name = 'Klanggarten_Goldstaub';
    const motes = new T.Points(motesGeo, motesMat);
    motes.name = 'Goldstaub';
    motesGroup.add(motes);
    root.add(motesGroup);
    keepGroups.push(motesGroup);

    // =========================================================================
    // 9 · Licht, Sockel, Backen, Himmel/Dunst, Rim
    // =========================================================================
    const lightHolder = new T.Group();
    lightHolder.name = 'Klanggarten12_Lichter';
    root.add(lightHolder);
    keepGroups.push(lightHolder);

    function addPoint(name, color, intensity, distance, x, y, z) {
      const light = new T.PointLight(color, intensity, distance, 2);
      light.name = name;
      light.position.set(x, y, z);
      lightHolder.add(light);
      return light;
    }
    // Drei warme Akzente über den Ringen (Nord, Mitte über der Stimmgabel, Süd).
    // Sie atmen in update() sanft.
    const nordLicht = addPoint('Klanggarten_Nordring_Licht', 0xffe2b8, 8, 18, 0, 5.2, RING_DEFS[0].z);
    const mitteLicht = addPoint('Klanggarten_Mittelring_Licht', 0xfff0d4, 9, 18, 0, 7.4, RING_DEFS[1].z);
    const suedLicht = addPoint('Klanggarten_Suedring_Licht', 0xffe2b8, 8, 18, 0, 5.2, RING_DEFS[2].z);

    // Lavendelgraue Sockelplatte unter dem Garten (Kulisse, ohne Kollision):
    // gibt der Lobby- und Übersichtskamera einen Grund statt Leere.
    const baseMat = new T.MeshStandardMaterial({ color: 0x938c84, roughness: 1.0, metalness: 0.0 });
    baseMat.name = 'Klanggarten_Sockel';
    const base = new T.Mesh(new T.PlaneGeometry(320, 320), baseMat);
    base.name = 'Klanggarten12_Sockel';
    base.rotation.x = -Math.PI / 2;
    base.position.y = -0.02;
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
      if (window.console) console.warn('[Klanggarten] Statisches Backen übersprungen:', err);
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

    // Helle Sandstein-/Lavendelwelt mit weichem Dunst.
    try {
      scene.background = new T.Color(SKY_COLOR);
      scene.fog = new T.FogExp2(SKY_COLOR, FOG_DENSITY);
    } catch (_) { /* Hintergrund ist optional */ }

    // Rim-Light (warmes Sand-Elfenbein) für alle Standard-Materialien der Szene.
    if (window.GCAtmos) {
      try {
        window.GCAtmos.setRimColor(RIM.color, RIM.intensity, RIM.power, T);
        window.GCAtmos.applyRimToScene(scene);
        window.GCAtmos.autoAttach(scene, 2500);
      } catch (e) { console.warn('[Klanggarten] Rim fehlgeschlagen:', e); }
    }

    // --- Modus-Darstellung: Ringe, Taktanzeigen, Partiturtafeln --------------
    function clamp01(v) { return Number.isFinite(v) ? Math.min(1, Math.max(0, v)) : 0; }
    function clampEcho(v) { return Number.isFinite(v) ? Math.min(ECHO_SEKUNDEN, Math.max(0, v)) : 0; }

    function findRing(indexOrKey) {
      let idx = -1;
      if (typeof indexOrKey === 'number') {
        idx = indexOrKey;
      } else if (typeof indexOrKey === 'string') {
        const key = indexOrKey.toLowerCase().replace('sued', 'süd').replace('nord', 'north');
        for (let i = 0; i < ringe.length; i++) {
          const r = ringe[i];
          if (r.id === key || r.kennung.toLowerCase() === key || r.name.toLowerCase() === key) { idx = i; break; }
        }
      }
      if (!(idx >= 0 && idx < ringe.length) || idx !== Math.floor(idx)) return -1;
      return idx;
    }

    function ringPartiturEintrag(r) {
      return {
        echo: (r.phase === 'active' && r.team) ? { team: r.team, remainingSeconds: r.remainingSeconds } : null,
        activation: (r.phase === 'activating' && r.team) ? { team: r.team, progress: r.progress } : null,
        contested: r.contested === true,
      };
    }

    function partiturKopie() {
      return {
        score: { west: partitur.score.west, east: partitur.score.east },
        rings: {
          north: kopiePartiturRing(partitur.rings.north),
          center: kopiePartiturRing(partitur.rings.center),
          south: kopiePartiturRing(partitur.rings.south),
        },
      };
    }

    function syncPartitur() {
      const stand = partiturKopie();
      for (let i = 0; i < partiturtafeln.length; i++) {
        const m = partiturtafeln[i].mesh;
        if (m && m.userData && typeof m.userData.setState === 'function') m.userData.setState(stand);
      }
      return stand;
    }

    function applyRingModell(r) {
      const m = r.modell;
      if (!m || !m.userData || typeof m.userData.setState !== 'function') return;
      const fraction = r.phase === 'active' ? r.remainingSeconds / ECHO_SEKUNDEN
        : r.phase === 'activating' ? r.progress : 0;
      m.userData.setState({ phase: r.phase, team: r.team, fraction: fraction });
    }

    function applyAnzeige(r) {
      const d = r.anzeigeMesh;
      if (!d || !d.userData || typeof d.userData.setState !== 'function') return;
      if (r.phase === 'neutral') d.userData.setState({ phase: 'neutral' });
      else d.userData.setState({ phase: r.phase, team: r.team, progress: r.progress, remainingSeconds: r.remainingSeconds });
    }

    // Zustand eines Resonanzrings setzen (nur Darstellung + Datenfelder):
    // phase: 'neutral' | 'activating' | 'active' (fehlend/ungültig → neutral),
    // team: 'west' | 'east' (ohne gültiges Team → neutral),
    // progress: 0…1 (Aktivierung), remainingSeconds: 0…4 (Nachhall),
    // contested: boolean (beide Teams im Bedienkreis), triggeredBy: Kennung der
    // auslösenden Person (nur Information). Ring, Taktanzeige und beide
    // Partiturtafeln zeigen danach immer den aktuellen Stand.
    function setRingZustand(indexOrKey, zustand) {
      const idx = findRing(indexOrKey);
      if (idx < 0) return -1;
      const z = zustand || {};
      const r = ringe[idx];
      let phase = PHASEN.indexOf(z.phase) >= 0 ? z.phase : 'neutral';
      let team = (z.team === 'west' || z.team === 'east') ? z.team : null;
      if (phase === 'neutral' || !team) { phase = 'neutral'; team = null; }
      r.phase = phase;
      r.team = team;
      r.progress = phase === 'activating' ? clamp01(z.progress) : 0;
      r.remainingSeconds = phase === 'active' ? clampEcho(z.remainingSeconds) : 0;
      r.contested = z.contested === true;
      r.triggeredBy = (phase !== 'neutral' && z.triggeredBy != null) ? String(z.triggeredBy) : null;
      applyRingModell(r);
      applyAnzeige(r);
      partitur.rings[r.id] = ringPartiturEintrag(r);
      syncPartitur();
      return idx;
    }

    // Einen Partiturring lesen/validieren. Fehlende Felder (undefined) behalten
    // den alten Wert; echo/activation = null löscht den Eintrag.
    function lesePartiturRing(eintrag, alt) {
      if (eintrag === undefined) return kopiePartiturRing(alt);
      if (!eintrag || typeof eintrag !== 'object') return null;
      const aus = kopiePartiturRing(alt);
      if (eintrag.echo !== undefined) {
        aus.echo = null;
        if (eintrag.echo != null) {
          const e = eintrag.echo;
          if (typeof e !== 'object' || (e.team !== 'west' && e.team !== 'east')) return null;
          if (typeof e.remainingSeconds !== 'number' || !Number.isFinite(e.remainingSeconds)) return null;
          const s = clampEcho(e.remainingSeconds);
          if (s > 0) aus.echo = { team: e.team, remainingSeconds: s };
        }
      }
      if (eintrag.activation !== undefined) {
        aus.activation = null;
        if (eintrag.activation != null) {
          const a = eintrag.activation;
          if (typeof a !== 'object' || (a.team !== 'west' && a.team !== 'east')) return null;
          if (typeof a.progress !== 'number' || !Number.isFinite(a.progress)) return null;
          aus.activation = { team: a.team, progress: clamp01(a.progress) };
        }
      }
      if (eintrag.contested !== undefined) {
        if (typeof eintrag.contested !== 'boolean') return null;
        aus.contested = eintrag.contested;
      }
      return aus;
    }

    // Partiturtafeln bespielen (Anzeige-Daten; score = {west, east},
    // rings = {north, center, south} mit echo = {team, remainingSeconds},
    // activation = {team, progress} und contested – wie userData.setState der
    // Tafel). Fehlende Einträge behalten den bisherigen Stand, ungültige Werte
    // lehnen ab (false; nichts ändert sich). Die Ringe und Taktanzeigen selbst
    // ändern sich nur über setRingZustand / resetRinge / resetPartitur.
    function setPartitur(stand) {
      if (!stand || typeof stand !== 'object') return false;
      const neu = {
        score: { west: partitur.score.west, east: partitur.score.east },
        rings: {
          north: kopiePartiturRing(partitur.rings.north),
          center: kopiePartiturRing(partitur.rings.center),
          south: kopiePartiturRing(partitur.rings.south),
        },
      };
      if (stand.score !== undefined) {
        if (!stand.score || typeof stand.score !== 'object') return false;
        for (const team of ['west', 'east']) {
          if (stand.score[team] === undefined) continue;
          const v = stand.score[team];
          if (!Number.isSafeInteger(v) || v < 0) return false;
          neu.score[team] = v;
        }
      }
      if (stand.rings !== undefined) {
        if (!stand.rings || typeof stand.rings !== 'object') return false;
        for (const key of PARTITUR_KEYS) {
          const r = lesePartiturRing(stand.rings[key], neu.rings[key]);
          if (!r) return false;
          neu.rings[key] = r;
        }
      }
      partitur.score.west = neu.score.west;
      partitur.score.east = neu.score.east;
      partitur.rings = neu.rings;
      syncPartitur();
      return true;
    }

    // Punktestand setzen ({west, east}, nicht-negative ganze Zahlen; fehlende
    // Seite bleibt). true bei Erfolg, false bei ungültigen Werten.
    function setSpielstand(werte) {
      if (!werte || typeof werte !== 'object') return false;
      const w = werte.west !== undefined ? werte.west : partitur.score.west;
      const e = werte.east !== undefined ? werte.east : partitur.score.east;
      if (!Number.isSafeInteger(w) || w < 0 || !Number.isSafeInteger(e) || e < 0) return false;
      partitur.score.west = w;
      partitur.score.east = e;
      syncPartitur();
      return true;
    }

    function getPartitur() { return partiturKopie(); }

    // Rundenreset: alle drei Ringe neutral (Ring, Taktanzeige, Partiturringe),
    // Punktestand bleibt. Liefert die Zahl der zurückgesetzten Ringe (3).
    function resetRinge() {
      for (let i = 0; i < ringe.length; i++) {
        const r = ringe[i];
        r.phase = 'neutral';
        r.team = null;
        r.progress = 0;
        r.remainingSeconds = 0;
        r.contested = false;
        r.triggeredBy = null;
        applyRingModell(r);
        applyAnzeige(r);
        partitur.rings[r.id] = ringPartiturEintrag(r);
      }
      syncPartitur();
      return ringe.length;
    }

    // Vollständiger Reset: Punktestand 0:0 und alle Ringe neutral.
    function resetPartitur() {
      partitur.score.west = 0;
      partitur.score.east = 0;
      return resetRinge();
    }

    // Gartenboden durchgehend y = 0,20; keine zweite begehbare Ebene.
    function heightAt(x, z) { return FLOOR_Y; }

    // Ambient-Timer für die Glockenklänge (siehe update()).
    let bellTimer = 0;

    function update(dt, elapsed) {
      const t = elapsed || 0;
      nordLicht.intensity = 8 + 1.0 * Math.sin(t * 1.05);
      suedLicht.intensity = 8 + 1.0 * Math.sin(t * 0.9 + 1.9);
      mitteLicht.intensity = 9 + 1.1 * Math.sin(t * 1.3 + 3.1);

      // Set-Dressing: Metronom-Pendel, Windspiel-Schaukeln, Goldstaub-Treiben.
      for (let i = 0; i < metronome.length; i++) {
        const mt = metronome[i];
        if (mt.pendel) mt.pendel.rotation.z = 0.42 * Math.sin(t * 2.2 + mt.phase);
      }
      for (let i = 0; i < windspiele.length; i++) {
        const w = windspiele[i];
        if (w.klaenge) {
          w.klaenge.rotation.x = 0.06 * Math.sin(t * 0.9 + w.phase);
          w.klaenge.rotation.z = 0.05 * Math.sin(t * 0.7 + w.phase * 1.3);
        }
      }
      if (motes && motes.geometry && motes.geometry.attributes.position) {
        const arr = motes.geometry.attributes.position.array;
        for (let i = 0; i < arr.length; i += 3) {
          arr[i] += Math.sin(t * 0.35 + i) * 0.0035;
          arr[i + 1] += Math.sin(t * 0.5 + i * 0.7) * 0.002;
        }
        motes.geometry.attributes.position.needsUpdate = true;
        motes.rotation.y = t * 0.008;
      }

      // Dezenter Ambient: Glockenklänge des Gartens (~alle 11 s).
      bellTimer += (dt || 0.016);
      if (bellTimer >= 11) {
        bellTimer = 0;
        try {
          if (window.GC && window.GC.Sound) window.GC.Sound.play('bell', 0.07);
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
      // Drei Resonanzringe: ringe = Zustand + Modelle, ringePunkte = reine
      // Daten, nachhallRegeln = Regelwerk des Nachhalls.
      ringe: ringe,
      ringePunkte: ringePunkte,
      nachhallRegeln: NACHHALL_REGELN,
      partiturtafeln: partiturtafeln,
      setRingZustand: setRingZustand,
      setPartitur: setPartitur,
      setSpielstand: setSpielstand,
      getPartitur: getPartitur,
      resetRinge: resetRinge,
      resetPartitur: resetPartitur,
      schallsegel: schallsegel,
      klangbaenke: klangbaenke,
      leitbaender: leitbaender,
      spawnmarken: spawnmarken,
      metronome: metronome,
      windspiele: windspiele,
      brunnen: brunnen,
      laternen: laternen,
      pauken: pauken,
      faecherharfe: {
        x: 0, y: LANDMARK_Y, z: HARFE_Z, yaw: 0, variant: 'a',
        breite: HARFE_B, hoehe: HARFE_H, tiefe: HARFE_T, oben: LANDMARK_Y + HARFE_H, mesh: faecherharfeMesh,
      },
      bronzering: {
        x: 0, y: LANDMARK_Y, z: BRONZE_Z, yaw: Math.PI, variant: 'b',
        breite: BRONZE_B, hoehe: BRONZE_H, tiefe: BRONZE_T, oben: LANDMARK_Y + BRONZE_H, mesh: bronzeringMesh,
      },
      stimmgabel: {
        x: 0, y: FORK_Y, z: 0, yaw: PORTAL_YAW, variant: 'a',
        breite: FORK_B, hoehe: FORK_H, tiefe: FORK_T, oben: FORK_Y + FORK_H, mesh: stimmgabelMesh,
      },
      gartenkacheln: gartenkacheln,
      quarzkacheln: quarzkacheln,
      mauern: mauern,
      // Karten-Kennung für Menü/Lobby (Level 12).
      id: MAP_ID,
      mapId: MAP_ID,
      name: LOBBY_ENTRY.subtitle,
      title: LOBBY_ENTRY.title,
      level: LEVEL,
      lobbyEntry: LOBBY_ENTRY,
    };
  }

  window.Klanggarten = {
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
    RING_DEFS: RING_DEFS,
    TEAM_DEFS: TEAM_DEFS,
    BANK_DEFS: BANK_DEFS,
    TAFEL_DEFS: TAFEL_DEFS,
    BAND_DEFS: BAND_DEFS,
    NACHHALL_REGELN: NACHHALL_REGELN,
    RING_R: RING_R,
    RIM: RIM,
  };

  // Rim-Ton dieser Seite auf warmes Sand-Elfenbein setzen, sobald sie als
  // Klanggarten lädt (?map=klanggarten) – wie scherbenhof.js: klanggarten.js
  // wird immer geladen, daher hier die URL-Prüfung; die Szene kommt aus game.js
  // (window.MoonGame.scene) und wird kurz gepollt.
  (function () {
    if (!/([?&])map=klanggarten\b/i.test(location.search)) return;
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
