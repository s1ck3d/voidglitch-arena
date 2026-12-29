// Scherbenhof – Level 11, Capture the Flag (CTF), URL ?map=scherbenhof – Karten-Builder.
//
// Vertrag wie Umgebung/nachtprobe.js / Umgebung/pulsader.js (window.Wueste.build):
//   window.Scherbenhof.build(T, scene, assets) -> {
//     group, items, obstacles, solids, ladders, playerRadius, update,
//     heightAt, bounds, spawns, flags, flagPoints, ctf,
//     felder, felderPunkte, linien, linienRegeln, anzeigetafel, bruecken,
//     mosaikwaende, kachelbaender, laternen,
//     setFeldZustand, setTafelBesitz, getBesitzstaende, resetFelder,
//     id, mapId, name, title, level, lobbyEntry
//   }
//
// Modus: Capture the Flag. Die CTF-Spiellogik (Aufnehmen, Fallenlassen,
// Zurückbringen, Punkt, 15 s Zuschauen, HUD) steckt generisch in game.js und
// aktiviert sich, sobald build() flags/flagPoints/ctf liefert – wie bei
// nachtprobe.js und pulsader.js. Die früheren Linienbruch-Daten (neun
// Spielfliesen als felder/felderPunkte, linien, linienRegeln, anzeigetafel,
// setFeldZustand …) bleiben als Hofausstattung erhalten; eine Linienbruch-
// Spiellogik gibt es in game.js weiterhin nicht. Der Builder schaltet über
//   setFeldZustand(index|id|kennung|richtung, {owner, progress, claimingTeam})
//   setTafelBesitz([9 Besitzstände])   getBesitzstaende()   resetFelder()
// nur die Darstellung (Fliese + zweiseitige Rastertafel) und die Datenfelder um.
//
// CTF: flags/flagPoints = [{ id:'west', team:'west', symbol:'triangle',
//   x:−52, y:0,45, z:0, r:2,2, … }, { id:'east', team:'east', symbol:'square',
//   x:+52, y:0,45, z:0, r:2,2, … }] (y = Standfläche des Flaggenständers auf
//   dem Podest, footY = 0,20 = Fuß des Podests). ctf bündelt denselben Inhalt.
//   Podest (3,4 × 0,25 × 3,4 m, begehbar), Stange, Fahne und Zeichen baut der
//   Builder self-contained aus THREE-Primitiven (keine Bündel-Assets).
//
// Achsen: Konzept x → Spiel x, Konzept z → Spiel z, Konzept y → Spiel y.
// Nord = −z, Süd = +z, West = −x, Ost = +x. Karte 120 × 104 m: x −60…+60,
// z −52…+52 (Vergrößerung ab Level 5: Grundfläche doppelt so groß wie im
// Konzept 60 × 52 m; alle Horizontalmaße ×2, Höhen unverändert). Lauffläche
// durchgehend y = 0,20. Nur die beiden Brücken bei z = ±40 bilden eine zweite
// begehbare Ebene (Decks y = 3,40, Rampen von y = 0,20 bis 3,40). Alle
// Laufwege, Deckungen, Brücken und Spawns sind an beiden Hauptachsen
// gespiegelt und um 180° punktsymmetrisch:
// (x, z, yaw) → (−x, −z, yaw + π).
//
// Die 14 Bausteine liegen in Models/js/scherbenhof/ und kommen über das
// klassische Bündel Umgebung/assets/scherbenhof-assets.bundle.js als
// window.SCHERBENHOF_ASSETS (Ursprung unten mittig, y = 0 = Modellstandfläche;
// Ausnahmen: Hofkachel — Ursprung mittig an der Unterseite, Lauffläche
// y = 0,20; Spielfliese — Oberseite lokal y = 0, 2 cm stark, userData.setState;
// Rastertafel — setzt sich selbst auf y = 4,80, userData.setOwners; Kachelband —
// bei y = 0,19 einsetzen, Oberkante 0,20; Fliesensonne — Rückseite z = 0,
// Bildseite +Z; Wellenrelief — Ursprung mittig in X/Z, bei yaw π Rückseite
// bündig an z = 52; Wandlaterne — Rückseite z = 0, +Z zum Umgang; Spawnblende
// dreht sich selbst um 90°, Breite ×2 → 16 × 2,8 × 0,6).
// Größere Varianten entstehen beim Platzieren auf den Klonen (in der Fläche
// ×2): Hofkachel (8 × 8 m), Spielfliese (Ø 6 m), Rastertafel, Spawnblende
// (Breite ×2), Mosaikwand, Brückendeck, -geländer, -pfeiler, -rampe,
// Kachelband, Fliesensonne und Wellenrelief (Breite ×2). Kleine Module
// (Hofmauern, Wandlaternen) behalten ihr Maß und werden entsprechend häufiger
// gesetzt.
//
// Texturen: Die Bausteine ohne eigene Textur bekommen in getProto eine
// gemeinsame Keramikkorn-DataTexture (Scherbenhof_Keramikkorn) auf alle nicht
// leuchtenden Standardmaterialien; fehlende oder zu grobe UVs werden per
// Box-Projektion ergänzt.
//
// Layout (Konzept/Level11-Scherbenhof-Konzept.md, alle Horizontalmaße ×2):
//   Boden    15 × 13 Hofkacheln à 8 × 8 m (Lauffläche y = 0,20). An den neun
//            Feldmitteln (−24/0/+24)² ist der Boden kreisrund Ø 6 m (plus 3 mm
//            Fuge) ausgespart (eigene Ringplatte mit demselben Kalkstein wie
//            die Hofkachel Variante a); dort sitzen die neun Spielfliesen
//            bündig mit Oberseite y = 0,20. Einzelne Kacheln tragen die
//            Terrakotta-Einlagen (Variante b: i % 4 === 0 && j % 4 === 0).
//   Rand     112 Hofmauern (4 × 6 × 0,6) lückenlos außen: 30 Nord + 30 Süd +
//            26 West + 26 Ost, Innenflächen auf den Kartengrenzen, Standfläche
//            y = 0,20, Oberkante 6,20.
//   Felder   Neun Spielfliesen (Ø 6 m, 2 cm, kollisionsfrei) bei allen
//            Kombinationen x, z ∈ {−24, 0, +24}; Kennungen F01–F09 in
//            Zeilenfolge Nord → Süd, je Zeile West → Ost (dieselbe Reihenfolge
//            wie die Rastertafel). Mitte F05 mit gesprenkeltem Rand (Variante b).
//   Wände    Vier Mosaikwände (8 × 1,8 × 1,6) bei (±12, ±12), um ±45° gedreht:
//            (−12,−12)/(12,12) mit yaw +π/4 und (12,−12)/(−12,12) mit yaw −π/4.
//            Jede steht quer zur Diagonale, die durch ihren Mittelpunkt läuft,
//            und lässt die geraden Reihen und Spalten (|x| bzw. |z| = 0/24)
//            frei. NW/SO Variante a (senkrechte Scherbenbänder), NO/SW b.
//   Brücken  Zwei Brücken bei z = ±40 (Nord a: gerillter Stein + Rundbogen,
//            Süd b: Klinker + Rautenrelief). Je sechs Decks (8 × 0,35 × 8) bei
//            x = −20…+20, Unterkante 3,05, Oberkante 3,40; je zwölf Geländer
//            (8 × 1,10 × 0,24) bei z = ±40 ± 3,88 auf y = 3,40 (Oberkante
//            4,50, bottom 3,40); je zehn Stützen (1,6 × 2,85 × 1,2) bei
//            x = −16/−8/0/8/16 und z = ±40 ± 3,40 (Oberkante 3,05, innerer
//            Durchgang 5,60 m breit, 2,85 m hoch); je zwei Rampen (16 × 4,30 ×
//            8) bei x = ±32: West yaw 0 (Fuß x = −40, oben x = −24, helle
//            Flanken a), Ost yaw π (Fuß x = +40, oben x = +24, Terrakottaflanken
//            b). Die Rampen sind als begehbare Rampen-Solids (y = 1,80 + 0,20 ·
//            x_lokal) angelegt, ihre seitlichen Geländer als hangparallele
//            Wandsegmente (8 Segmente à 2 m je Seite). Decks (bottom 3,05) und
//            Decksgeländer (bottom 3,40) tragen eine Unterkante: game.js lässt
//            Spieler und Schüsse darunter durch (Nord-/Süddurchgänge zwischen
//            den Stützenreihen, 5,60 × 2,85 m).
//   Spawns   Blenden (Breite ×2 → 16 × 2,8 × 0,6) bei x = ±44, z −8…+8 (West a =
//            ultramarines Dreieck, Ost b = korallrotes Quadrat), Modell dreht
//            sich selbst um 90°. Vier Anker je Team bei (|x|, z) = (50, ±3,2)
//            und (54, ±3,2); West = Team west, Ost = Team east. Ausgänge an
//            beiden Enden (|z| > 8) führen direkt nach Nord/Süd.
//   Basen    Zwei CTF-Flaggenpodeste bei (±52, 0) im Spawn-Hof hinter den
//            Blenden: zweistufiges Keramikpodest (unten 3,4 × 0,10 × 3,4,
//            oben 2,9 × 0,15 × 2,9, Standfläche y = 0,45, begehbar), Stange
//            2,70 m mit Knauf, Fahne (1,30 × 0,80 m, weht zur Hofmitte) mit
//            Teamzeichen (West Dreieck, Ost Quadrat) und Leuchtring. West
//            Ultramarin, Ost Koralle; je ein teamfarbenes Punktlicht bei
//            y = 2,4. Die Podeste liegen zwischen den vier Spawn-Ankern
//            (Abstand ≥ 1,5 m zur Podestkante) und außerhalb der Aufnahme-
//            radius-Vorzone der Anker (3,77 m > 2,2 m).
//   Marken   Fliesensonne (Breite ×2 → 12 × 3,2 × 0,45, Variante a) an der
//            Nordwand bei (0, 3,00, −52), Bildseite nach Süden; Wellenrelief
//            (12 × 3,2 × 0,45, Variante b, yaw π) an der Südwand bei (0, 3,00,
//            +51,775). Unterkante 2,80 m über der Lauffläche, Oberkante 6,20 =
//            Wandoberkante – beide kollisionsfrei, ragen in keinen Laufweg.
//   Tafel    Zweiseitige Rastertafel (7,2 × 1,2 × 0,4, heller Keramikrahmen a)
//            über dem Zentralfeld F05 bei (0, 4,80…6,00, 0), kollisionsfrei.
//   Bänder   16 Kachelbänder (8 × 0,01 × 0,80, bei y = 0,19, kollisionsfrei):
//            vier Pfeilbänder (a) vor den Rampenfüßen bei (±44, ±40) – Pfeile
//            zeigen zum Aufstieg – und zwölf Querstrichen-Bänder (b) unter den
//            Decks bei x = −20…+20, z = ±40.
//   Laternen Acht Wandlaternen (0,65 × 0,90 × 0,45, Unterkante y = 2,80,
//            Oberkante 3,70) über der Laufzone an den Außenmauern: Nord/Süd bei
//            x = ±48, West/Ost bei z = ±40; Westhälfte a (salbeigrün), Ost-
//            hälfte b (Terrakotta). Kollisionsfrei.
(function (window) {
  'use strict';

  const BOUNDS = { minX: -60, maxX: 60, minZ: -52, maxZ: 52 };
  const MAP_ID = 'scherbenhof';
  const LEVEL = 11;
  const PLAYER_RADIUS = 0.45;
  const FLOOR_Y = 0.20;          // Lauffläche der Hofkacheln
  const TILE = 8;                // Hofkacheln 8 × 8 m (Modell ×2 in der Fläche)
  const COLS = 15;               // 15 × 8 m = 120 m
  const ROWS = 13;               // 13 × 8 m = 104 m
  const WALL_H = 6;
  const WALL_D = 0.6;
  const WALL_TOP = FLOOR_Y + WALL_H; // 6,20

  const FELD_POS = [-24, 0, 24];
  const FELD_R = 3.0;            // Bedienradius / Fliesenradius Ø 6 m
  const FELD_FUGE = 0.003;       // 3 mm Fuge zwischen Fliese und Bodenaussparung
  const FELD_NAMES = ['NW', 'N', 'NO', 'W', 'M', 'O', 'SW', 'S', 'SO'];
  const FELD_ID_BASIS = 1;       // F01…F09

  const MOSAIK_POS = 12;         // (±12, ±12)
  const MOSAIK_HX = 4;           // 8 m lang
  const MOSAIK_HZ = 0.8;         // 1,6 m tief
  const MOSAIK_H = 1.8;
  const MOSAIK_TOP = FLOOR_Y + MOSAIK_H; // 2,00

  const BRIDGE_Z = 40;           // Brücken bei z = ±40
  const DECK_XS = [-20, -12, -4, 4, 12, 20];
  const DECK_HX = 4;             // 8 m entlang x
  const DECK_HZ = 4;             // 8 m entlang z
  const DECK_H = 0.35;
  const DECK_BOTTOM = 3.05;      // Unterkante = Stützenoberkante
  const DECK_TOP = 3.40;         // Lauffläche des Decks (3,05 + 0,35)
  const RAIL_H = 1.10;
  const RAIL_HZ = 0.12;          // 0,24 m tief
  const RAIL_OFF = DECK_HZ - RAIL_HZ; // 3,88: Geländermitte am Deckrand
  const RAIL_TOP = DECK_TOP + RAIL_H; // 4,50

  const RAMP_CX = 32;            // Rampenmitten bei x = ±32
  const RAMP_HX = 8;             // 16 m lang
  const RAMP_HZ = 4;             // 8 m breit
  const RAMP_RISE = 3.2;
  const RAMP_LEN = 16;
  const RAMP_SLOPE = RAMP_RISE / RAMP_LEN; // 0,20
  const RAMP_Y0 = FLOOR_Y + RAMP_RISE / 2; // 1,80: Rampenhöhe in Rampenmitte
  const RAMP_SEG_HX = 1.0;       // 2-m-Segmente für die Geländer-Solids
  const RAMP_RAIL_LX = [-7, -5, -3, -1, 1, 3, 5, 7];
  const RAMP_RAIL_H = 1.10;

  const PIER_HX = 0.8;           // 1,6 m breit
  const PIER_HZ = 0.6;           // 1,2 m tief
  const PIER_H = 2.85;
  const PIER_TOP = FLOOR_Y + PIER_H; // 3,05 = Deckunterseite
  const PIER_OFF = 3.40;         // Stützenmitte vom Brückenrand: 2 × (3,40 − 0,60) = 5,60 m frei
  const PIER_XS = [-16, -8, 0, 8, 16];

  const SCREEN_X = 44;
  const SCREEN_HX = 0.3;         // 0,6 m dick entlang x
  const SCREEN_HZ = 8;           // 16 m lang entlang z (z −8…+8)
  const SCREEN_H = 2.8;
  const SCREEN_TOP = FLOOR_Y + SCREEN_H; // 3,00

  const LANDMARK_D = 0.45;
  const LANDMARK_B = 12;         // Fliesensonne/Wellenrelief: Breite ×2
  const LANDMARK_Y = 3.00;       // Unterkante 2,80 m über der Lauffläche, Oberkante 6,20 = Wandoberkante
  const SUN_Z = BOUNDS.minZ;     // −52,0: Rückseite bündig an der Nordwand
  const WAVE_Z = BOUNDS.maxZ - LANDMARK_D / 2; // +51,775: Rückseite bündig an der Südwand
  const TAFEL_Y = 4.80;          // Unterkante der Rastertafel
  const TAFEL_TOP = TAFEL_Y + 1.2; // 6,00
  const TAFEL_B = 7.2;           // Rastertafel: Breite ×2
  const TAFEL_T = 0.4;           // Tiefe ×2

  const BAND_Y = 0.19;           // Kachelband: Oberkante bündig bei 0,20
  const BAND_RAMP_X = 44;        // Pfeilbänder vor den Rampenfüßen (x = ±40)
  const BAND_UNDER_XS = DECK_XS; // Querstrichen-Bänder unter den Decks
  const BAND_L = 8;              // Kachelband: Länge ×2
  const BAND_B = 0.8;            // Breite ×2

  const LANTERN_Y = 2.80;        // Unterkante 2,60 m über der Lauffläche, Oberkante 3,70
  const LANTERN_WALL_X = 48;     // Nord/Süd bei x = ±48

  // Lobby-/Menü-Eintrag (Level 11, CTF).
  const LOBBY_ENTRY = {
    id: MAP_ID,
    param: 'map=' + MAP_ID,
    level: LEVEL,
    title: 'Scherbenhof',
    subtitle: 'Innenhof einer Keramikwerkstatt',
    mode: 'ctf',
    size: '120 × 104 m',
    spawns: 8,
    flags: 2,
    felder: 9,
  };

  // Teams: West trägt ultramarinblaue Dreiecke, Ost korallrote Quadrate.
  // Die Zustandswerte der Fliesen und der Rastertafel heißen 'west'/'east'.
  const TEAM_DEFS = [
    { id: 'west', name: 'Ultramarin', symbol: 'dreieck', form: 'dreieck', color: '#253cc7', seite: 'west' },
    { id: 'east', name: 'Koralle', symbol: 'quadrat', form: 'quadrat', color: '#e05249', seite: 'ost' },
  ];

  // CTF-Basen (Fuß des Flaggenpodests): West = Ultramarin (Dreieck), Ost =
  // Koralle (Quadrat), je im Spawn-Hof hinter der Blende bei (±52, 0).
  // symbol nutzt die Werte, die game.js für die Rückenfahne kennt
  // ('triangle' → Dreieck, 'square' → Quadrat). yaw dreht die Fahne zur
  // Hofmitte (lokal +Z → West +x, Ost −x).
  const FLAG_DEFS = [
    { id: 'west', team: 'west', name: 'Ultramarin', symbol: 'triangle', color: '#ff3b30', x: -52, z: 0, yaw: Math.PI / 2 },
    { id: 'east', team: 'east', name: 'Koralle', symbol: 'square', color: '#2f8cff', x: 52, z: 0, yaw: -Math.PI / 2 },
  ];
  const PLINTH_HX = 1.7;            // untere Podeststufe 3,4 × 3,4 m (halbe Kante)
  const PLINTH_TOP_HX = 1.45;       // obere Podeststufe 2,9 × 2,9 m (halbe Kante)
  const PLINTH_STEP_H = 0.10;       // Höhe der unteren Stufe
  const PLINTH_TOP = FLOOR_Y + 0.25; // 0,45: begehbare Standfläche (Stufe 0,25 ≤ STEP_UP 0,5)
  const FLAG_POLE_H = 2.70;         // Stangenhöhe über der Standfläche
  const FLAG_CLOTH_W = 1.30;        // Fahnenlänge (entlang +Z lokal, zur Hofmitte)
  const FLAG_CLOTH_H = 0.80;        // Fahnenhöhe
  const FLAG_CLOTH_PAD = 0.08;      // Abstand Tuchanfang von der Stangenmitte
  const FLAG_RADIUS = 2.2;          // Aufnahme-/Interaktionsradius um das Podest

  // Sanfte Tuchwelle: am Mast (z = FLAG_CLOTH_PAD) fest, zum freien Ende hin
  // wachsend. Wird in update() je Fahne und Zeichen ausgewertet.
  function flagWave(fc, z, t) {
    const w = Math.max(0, Math.min(1, (z - FLAG_CLOTH_PAD) / FLAG_CLOTH_W));
    return fc.amp * w * w * Math.sin(z * 3.4 - t * 3.2 + fc.phase)
      + fc.amp * 0.35 * w * Math.sin(z * 6.1 - t * 5.3 + fc.phase * 1.7);
  }


  // Neun Spielfliesen in Zeilenfolge Nord → Süd, je Zeile West → Ost.
  const FELD_DEFS = [];
  for (let reihe = 0; reihe < 3; reihe++) {
    for (let spalte = 0; spalte < 3; spalte++) {
      const index = reihe * 3 + spalte;
      const kennung = 'F0' + (index + FELD_ID_BASIS);
      FELD_DEFS.push({
        id: kennung,
        kennung: kennung,
        index: index,
        reihe: reihe,          // 0 = Nord, 1 = Mitte, 2 = Süd
        spalte: spalte,        // 0 = West, 1 = Mitte, 2 = Ost
        richtung: FELD_NAMES[index],
        x: FELD_POS[spalte],
        z: FELD_POS[reihe],
      });
    }
  }

  // Die acht Wertungslinien (drei Reihen, drei Spalten, zwei Diagonalen).
  const LINIEN = [
    { id: 'reihe-nord', art: 'reihe', felder: [0, 1, 2], kennungen: ['F01', 'F02', 'F03'] },
    { id: 'reihe-mitte', art: 'reihe', felder: [3, 4, 5], kennungen: ['F04', 'F05', 'F06'] },
    { id: 'reihe-sued', art: 'reihe', felder: [6, 7, 8], kennungen: ['F07', 'F08', 'F09'] },
    { id: 'spalte-west', art: 'spalte', felder: [0, 3, 6], kennungen: ['F01', 'F04', 'F07'] },
    { id: 'spalte-mitte', art: 'spalte', felder: [1, 4, 7], kennungen: ['F02', 'F05', 'F08'] },
    { id: 'spalte-ost', art: 'spalte', felder: [2, 5, 8], kennungen: ['F03', 'F06', 'F09'] },
    { id: 'diagonale-nw-so', art: 'diagonale', felder: [0, 4, 8], kennungen: ['F01', 'F05', 'F09'] },
    { id: 'diagonale-no-sw', art: 'diagonale', felder: [2, 4, 6], kennungen: ['F03', 'F05', 'F07'] },
  ];

  // Regelwerk des Linienbruchs (nur Daten – die Durchsetzung fehlt in game.js).
  const LINIEN_REGELN = {
    modus: 'linienbruch',
    teamGroesse: 4,
    spielfeld: { breite: 120, tiefe: 104 },
    raster: { reihen: 3, spalten: 3, anzahl: 9 },
    feldRadius: FELD_R,
    belegDauer: 2,                  // Sekunden Interaktion innerhalb von 1,5 m
    eigeneFelderNichtNeu: true,     // ein eigenes Feld muss nicht erneut aktiviert werden
    feldBleibtBelegt: true,         // Felder behalten den Besitzstand nach dem Verlassen
    ueberschreibbar: true,          // neutrale/gegnerische Felder lassen sich umstellen
    beideTeamsAufFeld: 'abbruch',   // gleichzeitig beide Teams auf dem Feld → laufende Interaktion bricht ab
    mehrereTeammitglieder: 'keineBeschleunigung',
    pruefung: 'nachJedemSchritt',   // Linienprüfung nach jedem Simulationsschritt
    linienAnzahl: 8,
    punkteProLinie: 1,
    hoechstensEinPunktProSchritt: true, // mehrere Linien im selben Schritt → trotzdem nur ein Punkt
    zeitgleicheLinien: 'beide',     // beide Teams im selben Schritt → beide erhalten einen Punkt
    punkteZumSieg: 4,
    vorsprungNoetig: true,          // Sieg bei vier Punkten und Vorsprung
    siegBedingung: 'punkteUndVorsprung',
    spielzeit: 480,                 // 8 Minuten; danach gewinnt die höhere Punktzahl
    gleichstand: 'verlaengerung',   // neutrale Felder, frischer Spawn, nächste nicht zeitgleich gewertete Linie
    rundenReset: { felderNeutral: true, pause: 3, spawn: 'eigeneAnker' },
    respawnSekunden: 5,             // Ausscheiden → nach 5 s an einen eigenen Spawn-Anker
    spawnAnkerProTeam: 4,
    teams: TEAM_DEFS.map(function (t) {
      return { id: t.id, name: t.name, symbol: t.symbol, form: t.form, color: t.color, seite: t.seite };
    }),
  };

  // Mosaikwände: quer zur Diagonale durch ihren Mittelpunkt.
  const MOSAIK_DEFS = [
    { id: 'nordwest', x: -MOSAIK_POS, z: -MOSAIK_POS, yaw: Math.PI / 4, variant: 'a' },
    { id: 'suedost', x: MOSAIK_POS, z: MOSAIK_POS, yaw: Math.PI / 4, variant: 'a' },
    { id: 'nordost', x: MOSAIK_POS, z: -MOSAIK_POS, yaw: -Math.PI / 4, variant: 'b' },
    { id: 'suedwest', x: -MOSAIK_POS, z: MOSAIK_POS, yaw: -Math.PI / 4, variant: 'b' },
  ];

  // Spawnpunkte: je vier pro Team hinter der Spawn-Blende (x = ±44). West
  // (Ultramarin, Dreieck) blickt nach Osten (+x, yaw +π/2), Ost (Koralle,
  // Quadrat) nach Westen (−x, yaw −π/2).
  const SPAWN_DEFS = [
    { x: -50, z: -3.2, yaw: Math.PI / 2, team: 'west' },
    { x: -54, z: -3.2, yaw: Math.PI / 2, team: 'west' },
    { x: -50, z: 3.2, yaw: Math.PI / 2, team: 'west' },
    { x: -54, z: 3.2, yaw: Math.PI / 2, team: 'west' },
    { x: 50, z: -3.2, yaw: -Math.PI / 2, team: 'east' },
    { x: 54, z: -3.2, yaw: -Math.PI / 2, team: 'east' },
    { x: 50, z: 3.2, yaw: -Math.PI / 2, team: 'east' },
    { x: 54, z: 3.2, yaw: -Math.PI / 2, team: 'east' },
  ];

  // Kachelbänder: vier Pfeilbänder (a) vor den Rampenfüßen (Pfeile lokal +X →
  // zum Aufstieg) und zwölf Querstrichen-Bänder (b) unter den Decks.
  const BAND_DEFS = [];
  for (const side of [-1, 1]) {
    const bz = side * BRIDGE_Z;
    BAND_DEFS.push({ x: -BAND_RAMP_X, z: bz, yaw: 0, variant: 'a', art: 'rampe' });
    BAND_DEFS.push({ x: BAND_RAMP_X, z: bz, yaw: Math.PI, variant: 'a', art: 'rampe' });
    for (const ux of BAND_UNDER_XS) {
      BAND_DEFS.push({ x: ux, z: bz, yaw: 0, variant: 'b', art: 'unterfuehrung' });
    }
  }

  // Wandlaternen an den Außenmauern über der Laufzone: Westhälfte (x < 0)
  // salbeigrün (a), Osthälfte (x > 0) Terrakotta (b).
  const LANTERN_DEFS = [
    { x: -LANTERN_WALL_X, z: BOUNDS.minZ, yaw: 0, variant: 'a', wand: 'nord' },
    { x: LANTERN_WALL_X, z: BOUNDS.minZ, yaw: 0, variant: 'b', wand: 'nord' },
    { x: -LANTERN_WALL_X, z: BOUNDS.maxZ, yaw: Math.PI, variant: 'a', wand: 'sued' },
    { x: LANTERN_WALL_X, z: BOUNDS.maxZ, yaw: Math.PI, variant: 'b', wand: 'sued' },
    { x: BOUNDS.minX, z: -BRIDGE_Z, yaw: Math.PI / 2, variant: 'a', wand: 'west' },
    { x: BOUNDS.minX, z: BRIDGE_Z, yaw: Math.PI / 2, variant: 'a', wand: 'west' },
    { x: BOUNDS.maxX, z: -BRIDGE_Z, yaw: -Math.PI / 2, variant: 'b', wand: 'ost' },
    { x: BOUNDS.maxX, z: BRIDGE_Z, yaw: -Math.PI / 2, variant: 'b', wand: 'ost' },
  ];

  // Kalkweiß, Salbeigrün, Ocker, Terrakotta im Tageslicht: helle, warme
  // Keramikwelt mit weichem Dunst und cremefarbenem Rim.
  const RIM = { color: 0xf6ecd8, intensity: 0.30, power: 3.0 };
  const SKY_COLOR = 0xc7d5d2;
  const FOG_DENSITY = 0.0028;

  // Terrakotta-Einlagen (Hofkachel Variante b) auf einem ruhigen 4er-Raster.
  function isInlayTile(i, j) {
    return i % 4 === 0 && j % 4 === 0;
  }

  // ---------------------------------------------------------------------------
  // Textur-Nachholung für die Bausteine ohne eigene Textur
  // ---------------------------------------------------------------------------
  // Gemeinsame, nahtlos kachelnde Keramikkorn-DataTexture (128 × 128, Grauwerte
  // 0,84…1,0): periodisches Wert-Rauschen in drei Oktaven plus feine helle und
  // dunkle Sprenkel (Scherbenstaub). Sie wird als map auf alle nicht leuchtenden
  // MeshStandardMaterialien ohne eigene Textur gelegt (Leuchtflächen mit
  // emissive bleiben unangetastet). Fehlende oder zu grobe UVs werden durch
  // eine Box-Projektion in Metern ersetzt (eine Kachel ≈ 1,25 m), damit das
  // Korn auf allen Bausteinen gleich groß ist.
  const KERAMIK_TEXTURE_NAME = 'Scherbenhof_Keramikkorn';
  const KERAMIK_UV_SCALE = 0.8;
  let keramikTextureCache = null;

  function makeKeramikTexture(T) {
    if (keramikTextureCache) return keramikTextureCache;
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
        const n = 0.45 * vnoise(u * 8, v * 8, 8) + 0.3 * vnoise(u * 16, v * 16, 16) + 0.25 * vnoise(u * 32, v * 32, 32);
        let val = 0.88 + 0.12 * n;
        // Sprenkel: wenige Pixel mit hellem/dunklem Scherbenstaub (2×2-Blöcke)
        const hx = Math.floor(x / 2), hz = Math.floor(z / 2);
        const speck = hash(hx + 7.3, hz + 13.9);
        if (speck > 0.985) val = Math.min(1, val + 0.08);
        else if (speck < 0.012) val = val * 0.94;
        const c = Math.max(0, Math.min(255, Math.round(val * 255)));
        const i = (z * N + x) * 4;
        data[i] = c; data[i + 1] = c; data[i + 2] = c; data[i + 3] = 255;
      }
    }
    const tex = new T.DataTexture(data, N, N, T.RGBAFormat);
    tex.name = KERAMIK_TEXTURE_NAME;
    tex.wrapS = T.RepeatWrapping;
    tex.wrapT = T.RepeatWrapping;
    tex.magFilter = T.LinearFilter;
    tex.minFilter = T.LinearMipmapLinearFilter;
    tex.generateMipmaps = true;
    if (T.SRGBColorSpace && 'colorSpace' in tex) tex.colorSpace = T.SRGBColorSpace;
    tex.needsUpdate = true;
    keramikTextureCache = tex;
    return tex;
  }

  // Box-Projektion in Metern (ersetzt vorhandene UVs, idempotent je Geometrie).
  function applyKeramikUV(T, geo) {
    if (!geo || geo.userData.scherbenhofKeramikUv) return;
    const pos = geo.attributes.position, nor = geo.attributes.normal;
    if (!pos || !nor) return;
    const uv = new Float32Array(pos.count * 2);
    for (let i = 0; i < pos.count; i++) {
      const nx = Math.abs(nor.getX(i)), ny = Math.abs(nor.getY(i)), nz = Math.abs(nor.getZ(i));
      let u, v;
      if (ny >= nx && ny >= nz) { u = pos.getX(i); v = pos.getZ(i); }        // oben/unten
      else if (nx >= nz) { u = pos.getZ(i); v = pos.getY(i); }               // +X/−X
      else { u = pos.getX(i); v = pos.getY(i); }                             // +Z/−Z
      uv[i * 2] = u * KERAMIK_UV_SCALE;
      uv[i * 2 + 1] = v * KERAMIK_UV_SCALE;
    }
    geo.setAttribute('uv', new T.BufferAttribute(uv, 2));
    geo.userData.scherbenhofKeramikUv = true;
  }

  // Legt die Keramikkorn-Textur auf alle passenden Materialien eines Prototyps.
  function applyProtoTextures(T, proto) {
    if (!proto || !proto.traverse) return 0;
    const tex = makeKeramikTexture(T);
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
        m.userData.keramikTexture = KERAMIK_TEXTURE_NAME;
        m.needsUpdate = true;
        added++;
        touched = true;
      }
      if (touched) applyKeramikUV(T, o.geometry);
    });
    return added;
  }

  // ---------------------------------------------------------------------------
  // Statisches Backen (Draw-Call-Reduktion, Bauart wie lichtspiel.js)
  // ---------------------------------------------------------------------------
  // Der Builder klont je Variante EINEN Prototyp (Klone teilen Geometrie,
  // Materialien und Texturen) und verschmilzt danach alle statischen Meshes je
  // Material (+ Attribut-/Schatten-Signatur) zu einem Mesh. Nicht gebacken
  // werden Meshes mit userData.noBake – der Builder markiert vorher den ganzen
  // Teilbaum der keepGroups (Spielfliesen, Rastertafel, Landmarken, Lichter).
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
    merged.name = 'Scherbenhof11_Gebaeude';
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
      mesh.name = 'Scherbenhof_' + (b.material.name || 'Material');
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

  // Helle Hofstimmung: Standardlichter der Szene (Hemisphäre, Sonne, Fill) auf
  // warmes Tageslicht setzen, bevor die eigenen Lichter dazukommen.
  function tuneLights(scene) {
    scene.traverse(function (o) {
      if (o.isHemisphereLight) {
        o.color.setHex(0xfff8ec);
        o.groundColor.setHex(0x94806b);
        o.intensity = 0.85;
      } else if (o.isDirectionalLight) {
        if (o.castShadow) { o.color.setHex(0xfff1da); o.intensity = 1.85; }
        else { o.color.setHex(0xc3d6d2); o.intensity = 0.45; }
      }
    });
  }

  // Hofkachel mit kreisrunder Aussparung Ø 3 m (+3 mm Fuge) für eine
  // Spielfliese: 4 × 4 × 0,20 m, Oberkante y = 0,20, Kalkstein wie Variante a.
  // Der Boden ist an den neun Feldmitteln ausgespart, damit die Spielfliese
  // bündig mit Oberseite y = 0,20 eingesetzt werden kann (Modellhinweis).
  function createHoleSlab(T) {
    const half = TILE / 2;
    const shape = new T.Shape();
    shape.moveTo(-half, -half);
    shape.lineTo(half, -half);
    shape.lineTo(half, half);
    shape.lineTo(-half, half);
    shape.closePath();
    const hole = new T.Path();
    hole.absarc(0, 0, FELD_R + FELD_FUGE, 0, Math.PI * 2, true);
    shape.holes.push(hole);
    const geo = new T.ExtrudeGeometry(shape, { depth: FLOOR_Y, bevelEnabled: false, curveSegments: 96 });
    // Extrusion läuft entlang +Z; −90° um X drehen → +Z wird +Y (Oberkante y = 0,20).
    geo.rotateX(-Math.PI / 2);
    // QA-Fix Wert-Kollaps: dieselbe dunklere Kalkstein-Stufe wie die Hofkachel
    // (0xc7b295 statt 0xe4ddca), damit Boden/Wand/Himmel nicht gleich hell sind.
    const mat = new T.MeshStandardMaterial({ color: 0xc7b295, roughness: 0.92 });
    mat.name = 'Scherbenhof_HofkachelAussparung';
    const slab = new T.Mesh(geo, mat);
    slab.name = 'Hofkachel-Aussparung';
    slab.receiveShadow = true;
    return slab;
  }

  // ---------------------------------------------------------------------------
  // Karten-Builder
  // ---------------------------------------------------------------------------
  function build(T, scene, A) {
    if (!T || !scene) throw new Error('Scherbenhof.build: THREE und scene werden benötigt.');
    if (!A || !A.hofkachel || !A.hofmauer) {
      throw new Error('Scherbenhof.build: window.SCHERBENHOF_ASSETS fehlt (scherbenhof-assets.bundle.js noch nicht geladen?).');
    }

    try { tuneLights(scene); } catch (_) { /* Lichtstimmung ist optional */ }

    const root = new T.Group();
    root.name = 'Scherbenhof11_Welt';

    const solids = [];     // Bewegung/Schüsse: shape box/ramp (yaw, top, far, bei Decks bottom)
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
        if (typeof factory !== 'function') throw new Error('Scherbenhof.build: Asset fehlt: ' + kind);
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
    // 1 · Unterbau: 15 × 13 Hofkacheln à 8 × 8 m (Lauffläche y = 0,20)
    //     (Modell 4 × 4 m, beim Platzieren in der Fläche ×2 skaliert)
    // =========================================================================
    // An den neun Feldmitteln ist der Boden kreisrund ausgespart (Ringplatte),
    // damit die Spielfliesen bündig bei y = 0,20 eingesetzt werden können.
    const holeIdx = new Set();
    for (const f of FELD_DEFS) {
      const hi = (f.x - BOUNDS.minX - TILE / 2) / TILE;
      const hj = (f.z - BOUNDS.minZ - TILE / 2) / TILE;
      if (!Number.isInteger(hi) || !Number.isInteger(hj) || hi < 0 || hi >= COLS || hj < 0 || hj >= ROWS) {
        throw new Error('Scherbenhof.build: Feld ' + f.id + ' liegt nicht auf einer Hofkachelmitte.');
      }
      holeIdx.add(hi + '|' + hj);
    }
    let hofkacheln = 0;
    let aussparungen = 0;
    for (let i = 0; i < COLS; i++) {
      for (let j = 0; j < ROWS; j++) {
        const tx = BOUNDS.minX + TILE / 2 + i * TILE;
        const tz = BOUNDS.minZ + TILE / 2 + j * TILE;
        if (holeIdx.has(i + '|' + j)) {
          const proto = getProto('hofkachel-aussparung', function () { return createHoleSlab(T); }, null);
          const slab = proto.clone(true);
          slab.position.set(tx, 0, tz);
          root.add(slab);
          aussparungen++;
          continue;
        }
        place(A.hofkachel, 'hofkachel', tx, tz, 0, { y: 0, variant: isInlayTile(i, j) ? 'b' : 'a', scale: [2, 1, 2] });
        hofkacheln++;
      }
    }

    // =========================================================================
    // 2 · Hofmauern: 112 Module à 4 × 6 × 0,6 m lückenlos außen
    //     (kleine Module, Maß unverändert; Innenflächen auf x = ±60, z = ±52)
    // =========================================================================
    // Quader mittig: Innenfläche auf der Kartengrenze → Mitte 0,3 m außerhalb.
    // Nord yaw 0 bei z = −52,3 · Süd π bei z = +52,3 · West +π/2 bei x = −60,3 ·
    // Ost −π/2 bei x = +60,3. Standfläche der Wand ist der Boden (y = 0,20).
    const EDGE_OFF = WALL_D / 2;
    const WALL_L = 4;              // Modullänge der Hofmauer (unverändert)
    for (let i = 0; i < COLS * (TILE / WALL_L); i++) {
      const cx = BOUNDS.minX + WALL_L / 2 + i * WALL_L;
      const variant = i % 2 === 0 ? 'a' : 'b';
      place(A.hofmauer, 'hofmauer', cx, BOUNDS.minZ - EDGE_OFF, 0, { y: FLOOR_Y, variant: variant });
      solidBox(cx, BOUNDS.minZ - EDGE_OFF, WALL_L / 2, EDGE_OFF, WALL_TOP, { yaw: 0, wall: true, walk: false, outerWall: true });
      obstacleBox(cx, BOUNDS.minZ - EDGE_OFF, 0, WALL_L / 2, EDGE_OFF, 'outer-wall');
      place(A.hofmauer, 'hofmauer', cx, BOUNDS.maxZ + EDGE_OFF, Math.PI, { y: FLOOR_Y, variant: variant });
      solidBox(cx, BOUNDS.maxZ + EDGE_OFF, WALL_L / 2, EDGE_OFF, WALL_TOP, { yaw: Math.PI, wall: true, walk: false, outerWall: true });
      obstacleBox(cx, BOUNDS.maxZ + EDGE_OFF, Math.PI, WALL_L / 2, EDGE_OFF, 'outer-wall');
    }
    for (let j = 0; j < ROWS * (TILE / WALL_L); j++) {
      const cz = BOUNDS.minZ + WALL_L / 2 + j * WALL_L;
      const variant = j % 2 === 0 ? 'a' : 'b';
      place(A.hofmauer, 'hofmauer', BOUNDS.minX - EDGE_OFF, cz, Math.PI / 2, { y: FLOOR_Y, variant: variant });
      solidBox(BOUNDS.minX - EDGE_OFF, cz, WALL_L / 2, EDGE_OFF, WALL_TOP, { yaw: Math.PI / 2, wall: true, walk: false, outerWall: true });
      obstacleBox(BOUNDS.minX - EDGE_OFF, cz, Math.PI / 2, WALL_L / 2, EDGE_OFF, 'outer-wall');
      place(A.hofmauer, 'hofmauer', BOUNDS.maxX + EDGE_OFF, cz, -Math.PI / 2, { y: FLOOR_Y, variant: variant });
      solidBox(BOUNDS.maxX + EDGE_OFF, cz, WALL_L / 2, EDGE_OFF, WALL_TOP, { yaw: -Math.PI / 2, wall: true, walk: false, outerWall: true });
      obstacleBox(BOUNDS.maxX + EDGE_OFF, cz, -Math.PI / 2, WALL_L / 2, EDGE_OFF, 'outer-wall');
    }

    // =========================================================================
    // 3 · Mosaikwände (4) bei (±12, ±12): quer zur Diagonale durch ihre Mitte
    //     (8 × 1,8 × 1,6: Modell 4 × 1,8 × 0,8, in der Fläche ×2 skaliert)
    // =========================================================================
    // Lokal +X → welt (cos yaw, −sin yaw). yaw +π/4 zeigt die Längsachse auf
    // (1,−1) und sperrt die Diagonale (1,1) (NW/ SO); yaw −π/4 zeigt auf (1,1)
    // und sperrt die Diagonale (1,−1) (NO/SW). Reihen und Spalten bleiben frei.
    const mosaikwaende = [];
    for (const def of MOSAIK_DEFS) {
      place(A.mosaikwand, 'mosaikwand', def.x, def.z, def.yaw, { y: FLOOR_Y, variant: def.variant, scale: [2, 1, 2] });
      solidBox(def.x, def.z, MOSAIK_HX, MOSAIK_HZ, MOSAIK_TOP, { yaw: def.yaw, wall: true, walk: false, mosaic: true });
      obstacleBox(def.x, def.z, def.yaw, MOSAIK_HX, MOSAIK_HZ, 'mosaic');
      mosaikwaende.push({
        id: def.id, x: def.x, y: FLOOR_Y, z: def.z, yaw: def.yaw, variant: def.variant,
        laenge: MOSAIK_HX * 2, hoehe: MOSAIK_H, tiefe: MOSAIK_HZ * 2, oben: MOSAIK_TOP,
      });
    }

    // =========================================================================
    // 4 · Spawn-Blenden bei x = ±44 (drehen sich selbst um 90°) und Anker
    // =========================================================================
    // Blende 16 × 2,8 × 0,6 (Modell 8 breit, lokal z ×2 skaliert): lokal Breite
    // 8 entlang x → nach der eingebauten Drehung entlang z (z −8…+8), Tiefe
    // 0,6 entlang x. West = Ultramarin (Dreieck, Variante a), Ost = Koralle
    // (Quadrat, Variante b). Beide Enden (|z| > 8) bleiben als Ausgänge frei.
    for (const side of [-1, 1]) {
      const sx = side * SCREEN_X;
      const variant = side < 0 ? 'a' : 'b';
      place(A.spawnblende, 'spawnblende', sx, 0, 0, { y: FLOOR_Y, variant: variant, scale: [1, 1, 2] });
      solidBox(sx, 0, SCREEN_HX, SCREEN_HZ, SCREEN_TOP, { yaw: 0, wall: true, walk: false, spawnScreen: true });
      obstacleBox(sx, 0, 0, SCREEN_HX, SCREEN_HZ, 'spawn-screen');
    }

    const spawns = SPAWN_DEFS.map(function (sp) { return { x: sp.x, z: sp.z, yaw: sp.yaw, team: sp.team }; });

    // =========================================================================
    // 4b · CTF-Basen bei x = ±52, z = 0: Flaggenpodest + Flaggenständer
    //      (self-contained aus THREE-Primitiven; Fuß FLOOR_Y, Standfläche
    //      PLINTH_TOP = 0,45)
    // =========================================================================
    // Die Basen stehen im Spawn-Hof der Teams (hinter den Blenden bei x = ±44)
    // zwischen den vier Ankern (|x| = 50/54, |z| = 3,2): Podestkante 1,5 m von
    // den Ankern entfernt, Anker 3,77 m vom Flaggenmittelpunkt (> FLAG_RADIUS).
    // Die Gruppen bleiben ungebacken (keepGroups): Fahne weht, Leuchtmaterial
    // pulsiert in update(). Die Flaggenstange ist ein reiner Blocker (walk:false),
    // das Podest ein begehbares Solid (Stufe 0,25 m ≤ STEP_UP 0,5).
    const flags = [];        // zwei CTF-Flaggenpunkte (West Ultramarin, Ost Koralle)
    const flagCloths = [];   // { geo, base, amp, phase, symZ, symbols[] } für update()
    const flagGlowMats = []; // leuchtende Team-Materialien (Puls in update())

    function addFlagBase(def) {
      const g = new T.Group();
      g.name = 'Scherbenhof_Flaggenbasis_' + def.team;
      g.position.set(def.x, 0, def.z);
      g.rotation.y = def.yaw;   // lokal +Z (Fahne) zeigt zur Hofmitte
      root.add(g);
      keepGroups.push(g);      // nicht backen: Tuch und Leuchtmaterial bewegen sich

      const teamCol = new T.Color(def.color);
      const stoneMat = new T.MeshStandardMaterial({ color: 0xd9cfb9, roughness: 0.88, metalness: 0.02 });
      stoneMat.name = 'Scherbenhof_Flaggenpodest_' + def.team;
      const stoneFootMat = new T.MeshStandardMaterial({ color: 0xb7a98f, roughness: 0.92, metalness: 0.02 });
      stoneFootMat.name = 'Scherbenhof_FlaggenpodestFuss_' + def.team;
      const metalMat = new T.MeshStandardMaterial({ color: 0xb08a4a, roughness: 0.45, metalness: 0.65 });
      metalMat.name = 'Scherbenhof_Flaggenstange_' + def.team;
      const clothMat = new T.MeshStandardMaterial({
        color: teamCol, emissive: teamCol, emissiveIntensity: 0.38,
        roughness: 0.78, metalness: 0.0, side: T.DoubleSide,
      });
      clothMat.name = 'Scherbenhof_Flaggentuch_' + def.team;
      const trimMat = new T.MeshStandardMaterial({
        color: teamCol, emissive: teamCol, emissiveIntensity: 0.55,
        roughness: 0.5, metalness: 0.0,
      });
      trimMat.name = 'Scherbenhof_Flaggenring_' + def.team;
      const symbolMat = new T.MeshStandardMaterial({
        color: 0x1b1424, roughness: 0.6, metalness: 0.0, side: T.DoubleSide,
      });
      symbolMat.name = 'Scherbenhof_Flaggenzeichen_' + def.team;
      clothMat.userData.baseGlow = 0.38;
      trimMat.userData.baseGlow = 0.55;
      flagGlowMats.push(clothMat, trimMat);

      function addMesh(geo, mat, x, y, z) {
        const m = new T.Mesh(geo, mat);
        m.position.set(x, y, z);
        m.castShadow = mat !== clothMat;
        m.receiveShadow = mat !== clothMat;
        g.add(m);
        return m;
      }

      // a · Zweistufiges Podest: untere Stufe 3,4 × 0,10 × 3,4 (Fuß bei y = 0,20),
      //     obere Stufe 2,9 × 0,15 × 2,9 → Standfläche PLINTH_TOP = 0,45.
      const topH = PLINTH_TOP - FLOOR_Y - PLINTH_STEP_H;
      addMesh(new T.BoxGeometry(PLINTH_HX * 2, PLINTH_STEP_H, PLINTH_HX * 2), stoneFootMat, 0, FLOOR_Y + PLINTH_STEP_H / 2, 0);
      addMesh(new T.BoxGeometry(PLINTH_TOP_HX * 2, topH, PLINTH_TOP_HX * 2), stoneMat, 0, FLOOR_Y + PLINTH_STEP_H + topH / 2, 0);

      // b · Teamfarbenes Einlegequadrat auf der Standfläche (vier Leuchtstreifen).
      for (let k = 0; k < 4; k++) {
        const a = k * Math.PI / 2;
        const strip = addMesh(new T.BoxGeometry(1.9, 0.02, 0.12), trimMat, Math.sin(a) * 0.86, PLINTH_TOP + 0.01, Math.cos(a) * 0.86);
        strip.rotation.y = a;
      }

      // f · Kollision: begehbares Podest + reiner Stangen-Blocker (Laufen,
      //     Schüsse). Rover-Obstacle als Kreis um das Podest.
      solidBox(def.x, def.z, PLINTH_HX, PLINTH_HX, PLINTH_TOP, { yaw: 0, plinth: true, team: def.team });
      obstacleBox(def.x, def.z, 0, PLINTH_HX, PLINTH_HX, 'plinth');
      // g · CTF-Flaggenpunkt (Fuß des Podests = def.x, FLOOR_Y, def.z).
      flags.push({
        id: def.id,
        team: def.team,
        name: def.name,
        symbol: def.symbol,
        color: def.color,
        x: def.x,
        y: PLINTH_TOP,   // Standfläche des Flaggenständers auf dem Podest
        z: def.z,
        footY: FLOOR_Y,  // Fuß des Flaggenpodests
        r: FLAG_RADIUS,
        yaw: def.yaw,
        plinth: { x: def.x, z: def.z, hx: PLINTH_HX, hz: PLINTH_HX, top: PLINTH_TOP },
      });
    }
    for (const def of FLAG_DEFS) addFlagBase(def);

    // =========================================================================
    // 5 · Brücken bei z = ±40: Decks, Geländer, Stützen, Rampen (in der Fläche
    //     ×2 skaliert, Höhen unverändert)
    // =========================================================================
    // Decks 8 × 0,35 × 8: Unterkante 3,05 (y = 3,05), Lauffläche 3,40. Das
    // Solid trägt bottom = 3,05, damit game.js Spieler und Schüsse unter dem
    // Deck hindurchlässt; begehbar bleibt die Oberkante 3,40.
    const bruecken = [];
    for (const side of [-1, 1]) {
      const bz = side * BRIDGE_Z;
      const brueckeId = side < 0 ? 'nord' : 'sued';
      const deckVariant = side < 0 ? 'a' : 'b';
      const railVariant = side < 0 ? 'a' : 'b';

      for (const dx of DECK_XS) {
        place(A.brueckendeck, 'brueckendeck', dx, bz, 0, { y: DECK_BOTTOM, variant: deckVariant, scale: [2, 1, 2] });
        solidBox(dx, bz, DECK_HX, DECK_HZ, DECK_TOP, {
          yaw: 0, bridgeDeck: true, bottom: DECK_BOTTOM, bruecke: brueckeId,
        });
        for (const rs of [-1, 1]) {
          const rz = bz + rs * RAIL_OFF;
          place(A.brueckengelaender, 'brueckengelaender', dx, rz, 0, { y: DECK_TOP, variant: railVariant, scale: [2, 1, 2] });
          // Geländer stehen auf dem Deck (Unterkante 3,40): bottom hält
          // Spieler und Schüsse darunter frei (Durchgänge unter dem Deck).
          solidBox(dx, rz, DECK_HX, RAIL_HZ, RAIL_TOP, {
            yaw: 0, wall: true, walk: false, bridgeRail: true, bottom: DECK_TOP, bruecke: brueckeId,
          });
        }
      }

      // Stützen 1,6 × 2,85 × 1,2: Standfläche y = 0,20, Oberkante 3,05 trägt das
      // Deck. Zwei Reihen bei z = bz ± 3,40; innere Flächen bei bz ± 2,80 →
      // 5,60 m Durchgang, 2,85 m lichte Höhe. x = ±16/0 Variante a, x = ±8 b.
      for (const px of PIER_XS) {
        const pierVariant = Math.abs(px) === 8 ? 'b' : 'a';
        for (const ps of [-1, 1]) {
          const pz = bz + ps * PIER_OFF;
          place(A.brueckenpfeiler, 'brueckenpfeiler', px, pz, 0, { y: FLOOR_Y, variant: pierVariant, scale: [2, 1, 2] });
          solidBox(px, pz, PIER_HX, PIER_HZ, PIER_TOP, { yaw: 0, pier: true, bruecke: brueckeId });
          obstacleBox(px, pz, 0, PIER_HX, PIER_HZ, 'pier');
        }
      }

      // Rampen 16 × 4,30 × 8 (Modell 8 × 4,30 × 4, in der Fläche ×2): lokal
      // steigt die Lauffläche von x = −8 (Hofboden) linear auf x = +8 (3,20
      // über Standfläche → 3,40), Geländer liegen innerhalb der 8 m Breite.
      // West yaw 0 (Fuß x = −40, oben x = −24, helle Flanken a); Ost yaw π
      // (Fuß x = +40, oben x = +24, Terrakotta b).
      const rampDaten = [];
      for (const rs of [-1, 1]) {
        const rampCx = rs * RAMP_CX;
        const yaw = rs < 0 ? 0 : Math.PI;
        const variant = rs < 0 ? 'a' : 'b';
        place(A.brueckenrampe, 'brueckenrampe', rampCx, bz, yaw, { y: FLOOR_Y, variant: variant, scale: [2, 1, 2] });
        solidRamp(rampCx, bz, RAMP_Y0, yaw, RAMP_SLOPE, 0, RAMP_HX, RAMP_HZ, {
          ramp: true, bridgeRamp: true, bruecke: brueckeId,
        });
        obstacleBox(rampCx, bz, 0, RAMP_HX, RAMP_HZ, 'bridge-ramp');
        // Seitliche Geländer der Rampe als hangparallele Wandsegmente: je
        // Seite acht 2-m-Stücke, Oberkante = Rampenhöhe am höheren Segmentende
        // + 1,10 m (am Übergang zum Deck 4,50 = Geländeroberkante des Decks).
        for (const lzSign of [-1, 1]) {
          for (const lx of RAMP_RAIL_LX) {
            const top = FLOOR_Y + (RAMP_RISE / 2 + RAMP_SLOPE * (lx + RAMP_SEG_HX)) + RAMP_RAIL_H;
            solidLocalBox(rampCx, bz, yaw, lx, lzSign * RAIL_OFF, RAMP_SEG_HX, RAIL_HZ, top, {
              wall: true, walk: false, rampRail: true, bruecke: brueckeId,
            });
          }
        }
        rampDaten.push({
          seite: rs < 0 ? 'west' : 'ost', x: rampCx, y: FLOOR_Y, z: bz, yaw: yaw, variant: variant,
          fussX: rs * (RAMP_CX + RAMP_HX), obenX: rs * (RAMP_CX - RAMP_HX),
          laenge: RAMP_LEN, breite: RAMP_HZ * 2, hoeheOben: FLOOR_Y + RAMP_RISE,
          y0: RAMP_Y0, slopeX: RAMP_SLOPE, segmentLaenge: RAMP_SEG_HX * 2,
        });
      }

      bruecken.push({
        id: brueckeId, z: bz, deckVariant: deckVariant, railVariant: railVariant,
        segmenteX: DECK_XS.slice(), deckX: [-24, 24], deckZ: [bz - DECK_HZ, bz + DECK_HZ],
        deckY: DECK_TOP, deckUnterseite: DECK_BOTTOM, deckHoehe: DECK_H,
        gelaenderZ: [bz - RAIL_OFF, bz + RAIL_OFF], gelaenderOben: RAIL_TOP,
        pfeilerX: PIER_XS.slice(), stuetzenZ: [bz - PIER_OFF, bz + PIER_OFF],
        stuetzenOben: PIER_TOP,
        durchgangBreite: 2 * (PIER_OFF - PIER_HZ), // 5,60 m
        durchgangHoehe: DECK_BOTTOM - FLOOR_Y,     // 2,85 m
        rampen: rampDaten,
      });
    }

    // =========================================================================
    // 6 · Neun Spielfliesen (Ø 6 m, 2 cm, kollisionsfrei) + Rastertafel
    // =========================================================================
    // Die zustandsbehafteten Modelle werden direkt (nicht geklont) erzeugt,
    // damit ihre userData-Funktionen (setState, setOwners) erhalten bleiben;
    // sie bleiben ungebacken. Startzustand: alle Felder neutral, kein Fortschritt.
    const BESITZ = ['neutral', 'west', 'east'];
    const felder = [];
    const felderPunkte = [];
    FELD_DEFS.forEach(function (def, index) {
      const variant = index === 4 ? 'b' : 'a'; // Mitte F05 gesprenkelt, äußere einfarbig
      const kachel = A.spielfliese(variant);
      applyProtoTextures(T, kachel);
      kachel.position.set(def.x, FLOOR_Y, def.z); // Oberseite lokal y = 0 → bündig bei 0,20
      kachel.rotation.y = 0;
      kachel.scale.set(2, 1, 2); // Modell Ø 3 m → Ø 6 m (Fläche ×2)
      kachel.userData.interactionRadius = FELD_R;
      kachel.userData.collidable = false;
      kachel.userData.setState({ owner: 'neutral', progress: 0, claimingTeam: null });
      root.add(kachel);
      keepGroups.push(kachel);
      felder.push({
        id: def.id, kennung: def.kennung, index: index,
        reihe: def.reihe, spalte: def.spalte, richtung: def.richtung,
        x: def.x, y: FLOOR_Y, z: def.z, r: FELD_R,
        owner: 'neutral', progress: 0, claimingTeam: null,
        variant: variant, kachel: kachel,
      });
      felderPunkte.push({
        id: def.id, kennung: def.kennung, index: index,
        reihe: def.reihe, spalte: def.spalte, richtung: def.richtung,
        x: def.x, y: FLOOR_Y, z: def.z, r: FELD_R,
      });
    });

    // Zweiseitige Rastertafel 7,2 × 1,2 × 0,4 (Modell 3,6 × 1,2 × 0,2, in der
    // Fläche ×2): Unterkante 4,80, Oberkante 6,00, über dem Zentralfeld F05,
    // kollisionsfrei. Beide Seiten zeigen dasselbe Raster (Norden oben, Westen
    // links) – dieselbe Reihenfolge wie felder.
    const tafel = A.rastertafel('a');
    applyProtoTextures(T, tafel);
    tafel.position.set(0, TAFEL_Y, 0); // Unterkante 4,80 (Modell-Ursprung liegt an der Unterkante)
    tafel.rotation.y = 0;
    tafel.scale.set(2, 1, 2);
    tafel.userData.collidable = false;
    tafel.userData.setOwners(['neutral', 'neutral', 'neutral', 'neutral', 'neutral', 'neutral', 'neutral', 'neutral', 'neutral']);
    root.add(tafel);
    keepGroups.push(tafel);
    const anzeigetafel = {
      x: 0, y: TAFEL_Y, z: 0, yaw: 0,
      breite: TAFEL_B, hoehe: 1.2, tiefe: TAFEL_T, unterkante: TAFEL_Y, oberkante: TAFEL_TOP,
      variant: 'a', besitzer: ['neutral', 'neutral', 'neutral', 'neutral', 'neutral', 'neutral', 'neutral', 'neutral', 'neutral'],
      mesh: tafel,
    };

    function findFeld(indexOrKey) {
      let idx = -1;
      if (typeof indexOrKey === 'number') {
        idx = indexOrKey;
      } else if (typeof indexOrKey === 'string') {
        for (let i = 0; i < felder.length; i++) {
          const f = felder[i];
          if (f.id === indexOrKey || f.kennung === indexOrKey || f.richtung === indexOrKey) { idx = i; break; }
        }
      }
      if (!(idx >= 0 && idx < felder.length) || idx !== Math.floor(idx)) return -1;
      return idx;
    }

    // Besitzstände in Rasterreihenfolge (Nord → Süd, je Zeile West → Ost).
    function getBesitzstaende() {
      return felder.map(function (f) { return f.owner; });
    }

    function syncTafel() {
      const werte = getBesitzstaende();
      if (tafel && tafel.userData && typeof tafel.userData.setOwners === 'function') tafel.userData.setOwners(werte);
      anzeigetafel.besitzer = werte.slice();
      return werte;
    }

    // Zustand einer Spielfliese setzen (nur Darstellung + Datenfeld):
    // owner: 'neutral' | 'west' | 'east' (ohne Angabe bleibt der Besitzstand),
    // progress: 0…1 (laufende Belegung), claimingTeam: 'west' | 'east' | null.
    // Die Rastertafel zeigt danach immer die neun aktuellen Besitzstände.
    function setFeldZustand(indexOrKey, zustand) {
      const idx = findFeld(indexOrKey);
      if (idx < 0) return -1;
      const z = zustand || {};
      const f = felder[idx];
      const owner = BESITZ.indexOf(z.owner) >= 0 ? z.owner : f.owner;
      const claimingTeam = (z.claimingTeam === 'west' || z.claimingTeam === 'east') ? z.claimingTeam : null;
      const progress = Number.isFinite(z.progress) ? Math.min(1, Math.max(0, z.progress)) : 0;
      f.owner = owner;
      f.progress = progress;
      f.claimingTeam = claimingTeam;
      if (f.kachel && typeof f.kachel.userData.setState === 'function') {
        f.kachel.userData.setState({ owner: owner, progress: progress, claimingTeam: claimingTeam });
      }
      syncTafel();
      return idx;
    }

    // Nur die Anzeigetafel bespielen: neun Besitzstände in Rasterreihenfolge
    // ('neutral' | 'west' | 'east'). true bei Erfolg, false bei ungültiger Liste
    // (Tafel und Felder bleiben dann unverändert).
    function setTafelBesitz(werte) {
      if (!Array.isArray(werte) || werte.length !== 9) return false;
      for (let i = 0; i < 9; i++) if (BESITZ.indexOf(werte[i]) < 0) return false;
      if (tafel && tafel.userData && typeof tafel.userData.setOwners === 'function') tafel.userData.setOwners(werte);
      anzeigetafel.besitzer = werte.slice();
      return true;
    }

    // Rundenreset: alle neun Felder neutral, kein Fortschritt, Tafel neutral.
    function resetFelder() {
      for (let i = 0; i < felder.length; i++) {
        felder[i].owner = 'neutral';
        felder[i].progress = 0;
        felder[i].claimingTeam = null;
        if (felder[i].kachel && typeof felder[i].kachel.userData.setState === 'function') {
          felder[i].kachel.userData.setState({ owner: 'neutral', progress: 0, claimingTeam: null });
        }
      }
      syncTafel();
      return felder.length;
    }

    // =========================================================================
    // 7 · Landmarken: Fliesensonne (Nord) und Wellenrelief (Süd), kollisionsfrei
    // =========================================================================
    // Sonne: Bildseite +Z nach Süden (yaw 0), Rückseite bündig an der Nordwand
    // (z = −52). Welle: um π gedreht, Rückseite bündig an der Südwand
    // (Mitte z = +51,775). Beide 12 × 3,2 × 0,45 (Modell 6 breit, lokal x ×2),
    // Unterkante y = 3,00 (2,80 m über der Lauffläche), Oberkante 6,20 =
    // Wandoberkante – oberhalb der Laufzone.
    const sonnenrelief = place(A.sonnenrelief, 'sonnenrelief', 0, SUN_Z, 0, { y: LANDMARK_Y, variant: 'a', keep: true, scale: [2, 1, 1] });
    sonnenrelief.userData.collidable = false;
    const wellenrelief = place(A.wellenrelief, 'wellenrelief', 0, WAVE_Z, Math.PI, { y: LANDMARK_Y, variant: 'b', keep: true, scale: [2, 1, 1] });
    wellenrelief.userData.collidable = false;

    // =========================================================================
    // 8 · Kachelbänder (16) bei y = 0,19: Pfeilbänder an den Rampen (a),
    //     Querstrichen-Bänder unter den Decks (b) – kollisionsfrei
    //     (8 × 0,01 × 0,80: Modell 4 × 0,4, in der Fläche ×2)
    // =========================================================================
    const kachelbaender = [];
    for (const def of BAND_DEFS) {
      const g = place(A.kachelband, 'kachelband', def.x, def.z, def.yaw, { y: BAND_Y, variant: def.variant, scale: [2, 1, 2] });
      g.userData.collidable = false;
      kachelbaender.push({
        x: def.x, y: BAND_Y, z: def.z, yaw: def.yaw, variant: def.variant, art: def.art,
        laenge: BAND_L, breite: BAND_B, oben: BAND_Y + 0.01, mesh: g,
      });
    }

    // =========================================================================
    // 9 · Wandlaternen (8) an den Außenmauern über der Laufzone, kollisionsfrei
    // =========================================================================
    const laternen = [];
    const laternenMats = new Map(); // variant → Opalglas-Material (glimmt in update)
    for (const def of LANTERN_DEFS) {
      if (!laternenMats.has(def.variant)) {
        const proto = getProto('wandlaterne', A.wandlaterne, def.variant);
        let glas = null;
        proto.traverse(function (o) {
          if (!glas && o.isMesh && o.material && o.material.emissive && o.material.emissive.getHex() === 0xffb450) {
            glas = o.material;
            glas.name = 'Laternenlicht'; // gebackenes Mesh heißt Scherbenhof_Laternenlicht
          }
        });
        if (glas) laternenMats.set(def.variant, glas);
      }
      const g = place(A.wandlaterne, 'wandlaterne', def.x, def.z, def.yaw, { y: LANTERN_Y, variant: def.variant });
      g.userData.collidable = false;
      laternen.push({
        x: def.x, y: LANTERN_Y, z: def.z, yaw: def.yaw, variant: def.variant, wand: def.wand,
        breite: 0.65, hoehe: 0.9, tiefe: 0.45, oben: LANTERN_Y + 0.9, mesh: g,
      });
    }

    // =========================================================================
    // 9b · Werkstatt-Deko (rein dekorativ, KOLLISIONSFREI – keine Solids)
    // =========================================================================
    // 70/30-Dichte: Cluster an den Brückenfüßen, Rampenfüßen, Mosaikwänden und
    // Spawn-Ausgängen; die Laufachsen (Reihen/Spalten x/z ∈ {0, ±24}, Diagonalen,
    // Felder) bleiben frei. Alles läuft über place()-Klone (geteilte Materialien)
    // und wird mitgebacken. Fehlende Fabriken werden stillschweigend übersprungen.
    const DECO = [];
    function deco(name, variant, x, z, yaw, y) {
      DECO.push([name, variant, x, z, yaw, y == null ? FLOOR_Y : y]);
    }

    // Brennofen als Wärme-Held je Hofseite (an den Enden der Mosaikwände,
    // abseitig der Diagonalen; Variante b glüht, a steht kalt).
    deco('brennofen', 'b', -8.1, -15.9, 0.6);
    deco('brennofen', 'a', 8.1, 15.9, 0.6 + Math.PI);
    deco('brennofen', 'a', 15.9, -8.1, -0.6);
    deco('brennofen', 'a', -15.9, 8.1, Math.PI + 0.6);

    // Trockengestell-Cluster: an den Mosaikwänden (Werkstatt-Zonen).
    deco('trockengestell', 'a', -18.2, -8.6, 0.8);
    deco('trockengestell', 'b', 18.2, 8.6, Math.PI + 0.8);
    deco('trockengestell', 'a', 18.2, -8.6, -0.8);
    deco('trockengestell', 'b', -18.2, 8.6, Math.PI - 0.8);

    // Fliesenwagen + Fliesenstapel an den Brückenfüßen (Material-Lieferstelle).
    for (const side of [-1, 1]) {
      const bz = side * BRIDGE_Z;
      deco('fliesenwagen', side < 0 ? 'a' : 'b', side < 0 ? -36.5 : 36.5, bz + side * 6.4, side < 0 ? 0.4 : Math.PI - 0.4);
      deco('fliesenstapel', side < 0 ? 'b' : 'a', side < 0 ? -34.6 : 34.6, bz + side * 7.2, 0.2);
      deco('fliesenstapel', side < 0 ? 'a' : 'b', side < 0 ? -33.8 : 33.8, bz + side * 6.2, -0.3);
      // Rampenfüße: Glasurfässer und Tontöpfe als Werkstatt-Rest
      deco('glasurfass', side < 0 ? 'a' : 'b', side < 0 ? -42.5 : 42.5, bz - side * 6.6, 0);
      deco('tontopf', side < 0 ? 'a' : 'b', side < 0 ? -41.6 : 41.6, bz - side * 5.8, 0.5);
      deco('tontopf', side < 0 ? 'b' : 'a', side < 0 ? -43.2 : 43.2, bz - side * 5.6, 1.2);
    }

    // Scherbenhaufen: Arbeitsreste an den Spawn-Ausgängen (|z| > 8 frei).
    deco('scherbenhaufen', 'a', -44, 10.5, 0);
    deco('scherbenhaufen', 'b', 44, -10.5, 0);
    deco('scherbenhaufen', 'b', -46.5, -12.2, 0.4);
    deco('scherbenhaufen', 'a', 46.5, 12.2, -0.4);

    // Scherbenscheiben (dekorative Blickfänger) in den Randstreifen neben den
    // Brücken – kollisionsfrei, abseitig der Laufachsen (Reihen/Spalten frei).
    deco('torscheibe', 'a', -24, -46.2, 0);
    deco('torscheibe', 'b', 24, 46.2, Math.PI);
    deco('torscheibe', 'b', -24, 46.2, 0.7);
    deco('torscheibe', 'a', 24, -46.2, -0.7);

    // Keramikvasen flankieren die Mosaikwände (Nischen der Werkstatt-Winkel).
    deco('keramikvase', 'a', -16.4, -7.6, 0);
    deco('keramikvase', 'b', 16.4, 7.6, 0);
    deco('keramikvase', 'b', 16.4, -7.6, 0.3);
    deco('keramikvase', 'a', -16.4, 7.6, -0.3);
    deco('keramikvase', 'a', -36, -46.5, 0);
    deco('keramikvase', 'b', 36, 46.5, 0);

    // Malerhocker: Werkstatt-Andeutung an zwei Gestellen und am Brennofen.
    deco('palettenhocker', 'a', -16.6, -10.4, 0.5);
    deco('palettenhocker', 'b', 16.6, 10.4, Math.PI + 0.5);
    deco('palettenhocker', 'b', 6.9, -6.9, -0.9);

    for (const [name, variant, x, z, yaw, y] of DECO) {
      const factory = A[name];
      if (typeof factory !== 'function') continue; // Bündel ohne das Asset → überspringen
      const g = place(factory, name, x, z, yaw, { y: y, variant: variant });
      g.userData.collidable = false;
    }

    // =========================================================================
    // 9c · Keramikstaub (Partikeleffekt, sparsam) über den Brennofen
    // =========================================================================
    // 40 leichte Staubflocken über den vier Öfen: langsam aufsteigend, mit
    // sanftem Drall. Points, AdditiveBlending, depthWrite:false. Kein Solid.
    const sootSpots = [[-8.1, -15.9], [8.1, 15.9], [15.9, -8.1], [-15.9, 8.1]];
    const motes = [];
    const MOTE_COUNT = 40;
    const motePos = new Float32Array(MOTE_COUNT * 3);
    for (let i = 0; i < MOTE_COUNT; i++) {
      const sp = sootSpots[i % sootSpots.length];
      motes.push({
        x: sp[0] + (Math.random() - 0.5) * 0.5,
        y: 2.1 + Math.random() * 1.6,
        z: sp[1] + (Math.random() - 0.5) * 0.5,
        vy: 0.08 + Math.random() * 0.08,
        phase: Math.random() * Math.PI * 2,
      });
      motePos[i * 3] = motes[i].x;
      motePos[i * 3 + 1] = motes[i].y;
      motePos[i * 3 + 2] = motes[i].z;
    }
    const moteGeo = new T.BufferGeometry();
    moteGeo.setAttribute('position', new T.BufferAttribute(motePos, 3));
    const moteMat = new T.PointsMaterial({
      color: 0xffe9c8, size: 0.05, transparent: true, opacity: 0.4,
      blending: T.AdditiveBlending, depthWrite: false, sizeAttenuation: true,
    });
    const motePoints = new T.Points(moteGeo, moteMat);
    motePoints.name = 'Scherbenhof_Keramikstaub';
    motePoints.frustumCulled = false;
    motePoints.renderOrder = 19;
    root.add(motePoints);


    // =========================================================================
    // 10 · Licht, Sockel, Backen, Himmel/Dunst, Rim
    // =========================================================================
    const lightHolder = new T.Group();
    lightHolder.name = 'Scherbenhof11_Lichter';
    root.add(lightHolder);
    keepGroups.push(lightHolder);

    function addPoint(name, color, intensity, distance, x, y, z) {
      const light = new T.PointLight(color, intensity, distance, 2);
      light.name = name;
      light.position.set(x, y, z);
      lightHolder.add(light);
      return light;
    }
    // Drei warme Akzente: über der Nordbrücke, über der Südbrücke, über der
    // Hofmitte (Rastertafel). Sie atmen in update() sanft.
    const nordLicht = addPoint('Scherbenhof_Nordbruecke_Licht', 0xffe2b8, 8, 18, 0, 5.2, -BRIDGE_Z);
    const suedLicht = addPoint('Scherbenhof_Suedbruecke_Licht', 0xffe2b8, 8, 18, 0, 5.2, BRIDGE_Z);
    const mitteLicht = addPoint('Scherbenhof_Hofmitte_Licht', 0xfff0d4, 7, 16, 0, 6.4, 0);
    // Teamfarbene Akzentlichter an den beiden CTF-Basen (Flaggenpodeste).
    for (const def of FLAG_DEFS) {
      addPoint('Scherbenhof_Flaggenlicht_' + def.team, def.x < 0 ? 0x6f86ff : 0xff8a7a, 6, 12, def.x, 2.4, def.z);
    }

    // Warme Sockelplatte unter dem Hof (Kulisse, ohne Kollision): gibt der
    // Lobby- und Übersichtskamera einen Grund statt Leere.
    const baseMat = new T.MeshStandardMaterial({ color: 0x8f8674, roughness: 1.0, metalness: 0.0 });
    baseMat.name = 'Scherbenhof_Sockel';
    const base = new T.Mesh(new T.PlaneGeometry(320, 320), baseMat);
    base.name = 'Scherbenhof11_Sockel';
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
      if (window.console) console.warn('[Scherbenhof] Statisches Backen übersprungen:', err);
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

    // Helle, warme Keramikwelt mit weichem Dunst.
    try {
      scene.background = new T.Color(SKY_COLOR);
      scene.fog = new T.FogExp2(SKY_COLOR, FOG_DENSITY);
    } catch (_) { /* Hintergrund ist optional */ }

    // Rim-Light (warmes Elfenbein) für alle Standard-Materialien der Szene.
    if (window.GCAtmos) {
      try {
        window.GCAtmos.setRimColor(RIM.color, RIM.intensity, RIM.power, T);
        window.GCAtmos.applyRimToScene(scene);
        window.GCAtmos.autoAttach(scene, 2500);
      } catch (e) { console.warn('[Scherbenhof] Rim fehlgeschlagen:', e); }
    }

    // Hofboden durchgehend y = 0,20. Decks (3,40) und Rampen liegen als
    // begehbare Solids darüber (supportAt in game.js); heightAt bleibt eben.
    function heightAt(x, z) { return FLOOR_Y; }

    // Ambient-Sound-Zustand (sehr dezent, siehe update).
    let ambientTimer = 5.0;

    function update(dt, elapsed) {
      const t = elapsed || 0;
      nordLicht.intensity = 8 + 1.0 * Math.sin(t * 1.05);
      suedLicht.intensity = 8 + 1.0 * Math.sin(t * 0.9 + 1.9);
      mitteLicht.intensity = 7 + 0.8 * Math.sin(t * 1.3 + 3.1);
      laternenMats.forEach(function (mat, variant) {
        const phase = variant === 'a' ? 0 : 1.4;
        mat.emissiveIntensity = 0.60 + 0.14 * Math.sin(t * 1.7 + phase);
      });
      // CTF-Fahnen: Tuch weht sanft (Mast fest, freies Ende schwingt), die
      // Teamzeichen folgen der Tuchwelle, die Leuchtmaterialien atmen leicht.
      for (let i = 0; i < flagCloths.length; i++) {
        const fc = flagCloths[i];
        const pos = fc.geo.attributes.position;
        for (let k = 0; k < pos.count; k++) {
          pos.setX(k, flagWave(fc, fc.base[k * 3 + 2], t));
        }
        pos.needsUpdate = true;
        fc.geo.computeVertexNormals();
        const symOff = flagWave(fc, fc.symZ, t);
        for (let k = 0; k < fc.symbols.length; k++) {
          const sm = fc.symbols[k];
          sm.position.x = symOff + sm.userData.side * 0.05;
        }
      }
      for (let i = 0; i < flagGlowMats.length; i++) {
        const gm = flagGlowMats[i];
        gm.emissiveIntensity = gm.userData.baseGlow * (1 + 0.18 * Math.sin(t * 1.9 + i * 1.1));
      }
      // Keramikstaub: langsam aufsteigen, oben wieder unten einsetzen.
      if (motePoints) {
        const d = dt || 0.016;
        const pos = moteGeo.attributes.position.array;
        for (let i = 0; i < motes.length; i++) {
          const m = motes[i];
          m.y += m.vy * d;
          if (m.y > 4.3) m.y = 2.05;
          pos[i * 3] = m.x + 0.08 * Math.sin(t * 0.7 + m.phase);
          pos[i * 3 + 1] = m.y;
          pos[i * 3 + 2] = m.z + 0.08 * Math.cos(t * 0.6 + m.phase);
        }
        moteGeo.attributes.position.needsUpdate = true;
      }
      // Ambient-Sound: alle 9–15 s ein sehr leiser Glockenschlag (Werkstatt-
      // läuten, Lautstärke 0,07), dezent im Hintergrund.
      ambientTimer -= (dt || 0.016);
      if (ambientTimer <= 0) {
        try {
          if (window.GC && window.GC.Sound && typeof window.GC.Sound.play === 'function') {
            window.GC.Sound.play('bell', 0.07);
          }
        } catch (_) { /* Sound ist optional */ }
        ambientTimer = 9 + Math.random() * 6;
      }
    }

    const ctf = {
      enabled: true,
      mode: 'ctf',
      teams: ['west', 'east'],
      flags: flags,
      captureRadius: FLAG_RADIUS,
    };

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
      // CTF-Flaggenpunkte (West Ultramarin, Ost Koralle).
      flags: flags,
      flagPoints: flags,
      ctf: ctf,
      // Neun Spielfliesen: felder = Zustand + Modell, felderPunkte = reine Daten,
      // linien = die acht Wertungslinien, linienRegeln = Regelwerk des Linienbruchs.
      felder: felder,
      felderPunkte: felderPunkte,
      linien: LINIEN,
      linienRegeln: LINIEN_REGELN,
      anzeigetafel: anzeigetafel,
      bruecken: bruecken,
      mosaikwaende: mosaikwaende,
      kachelbaender: kachelbaender,
      laternen: laternen,
      sonnenrelief: { x: 0, y: LANDMARK_Y, z: SUN_Z, yaw: 0, variant: 'a', breite: LANDMARK_B, hoehe: 3.2, tiefe: LANDMARK_D, mesh: sonnenrelief },
      wellenrelief: { x: 0, y: LANDMARK_Y, z: WAVE_Z, yaw: Math.PI, variant: 'b', breite: LANDMARK_B, hoehe: 3.2, tiefe: LANDMARK_D, mesh: wellenrelief },
      hofkacheln: hofkacheln,
      aussparungen: aussparungen,
      setFeldZustand: setFeldZustand,
      setTafelBesitz: setTafelBesitz,
      getBesitzstaende: getBesitzstaende,
      resetFelder: resetFelder,
      // Karten-Kennung für Menü/Lobby (Level 11).
      id: MAP_ID,
      mapId: MAP_ID,
      name: LOBBY_ENTRY.subtitle,
      title: LOBBY_ENTRY.title,
      level: LEVEL,
      lobbyEntry: LOBBY_ENTRY,
    };
  }

  window.Scherbenhof = {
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
    FLAG_DEFS: FLAG_DEFS,
    FELD_DEFS: FELD_DEFS,
    LINIEN: LINIEN,
    LINIEN_REGELN: LINIEN_REGELN,
    TEAM_DEFS: TEAM_DEFS,
    MOSAIK_DEFS: MOSAIK_DEFS,
    BAND_DEFS: BAND_DEFS,
    LANTERN_DEFS: LANTERN_DEFS,
    FELD_R: FELD_R,
    RIM: RIM,
  };

  // Rim-Ton dieser Seite auf warmes Elfenbein setzen, sobald sie als
  // Scherbenhof lädt (?map=scherbenhof) – wie lichtspiel.js: scherbenhof.js
  // wird immer geladen, daher hier die URL-Prüfung; die Szene kommt aus game.js
  // (window.MoonGame.scene) und wird kurz gepollt.
  (function () {
    if (!/([?&])map=scherbenhof\b/i.test(location.search)) return;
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
