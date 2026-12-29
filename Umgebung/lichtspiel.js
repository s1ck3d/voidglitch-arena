// Lichtspiel – Level 10, Capture the Flag (CTF), URL ?map=lichtspiel – Karten-Builder.
//
// Vertrag wie Umgebung/tiefbecken.js (window.Tiefbecken.build) bzw.
// Umgebung/faltbuch.js (window.Faltbuch.build):
//   window.Lichtspiel.build(T, scene, assets) -> {
//     group, items, obstacles, solids, ladders, playerRadius, update,
//     heightAt, bounds, spawns, flags, flagPoints, ctf,
//     pulte, pultePunkte, belichtungRegeln,
//     setPultFortschritt, setPultAnzeige,
//     id, mapId, name, title, level, lobbyEntry
//   }
//
// Die Modus-Spiellogik der Doppelbelichtung (1,25 s Bedienung halten, 6-s-
// Fenster, zweite Belichtung durch ein anderes Teammitglied auf der gegen-
// überliegenden Kartenhälfte, 2 s Wiedereröffnung nach Fehlschlag, 5 s Pause
// nach einem Punkt, Paarprüfung, Wertung, Verlängerung, Sieg nach 5 Punkten
// bzw. 7 Minuten) steckt NICHT in game.js. Der Builder liefert die vier Pulte
// als Daten (pultePunkte = reine Daten ohne THREE-Objekte, belichtungRegeln =
// Regelwerk samt erlaubter Pultpaare) und schaltet über
//   setPultFortschritt(index|id|kennung, 0..1)   → Bedienmarke (Ringbogen)
//   setPultAnzeige(index|id|kennung, {kennung, blau, mint}) → Belichtungsanzeige
// nur die Darstellung um. Punkte, Fenster, Paare und Zeiten zählt der Builder
// nicht.
//
// Achsen: Konzept x → Spiel x, Konzept z → Spiel z, Konzept y → Spiel y.
// Nord = −z, Süd = +z, West = −x, Ost = +x. Karte 128 × 96 m: x −64…+64,
// z −48…+48 (Vergrößerung ab Level 5: Grundfläche doppelt so groß wie im
// Konzept 64 × 48 m; alle Horizontalmaße ×2, Höhen unverändert). Alle Wege
// liegen auf einer Ebene (Lauffläche y = 0,20). Laufwege, Deckung, Pulte und
// Spawns sind um 180° punktsymmetrisch: (x, z, yaw) → (−x, −z, yaw + π). Die
// Nordbühne trägt die gemalte Giebelzeile im Regen, die Südbühne den weinroten
// Salonfächer – beide Landmarken sind kollisionsfrei, damit sich Nord und Süd
// nur optisch unterscheiden.
//
// Die 30 Bausteine liegen in Models/js/lichtspiel/ und kommen über das
// klassische Bündel Umgebung/assets/lichtspiel-assets.bundle.js als
// window.LICHTSPIEL_ASSETS (Ursprung unten mittig, y = 0 = Modellstandfläche;
// Ausnahmen: Bodenkachel — Ursprung mittig an der Unterseite, Lauffläche
// y = 0,20; Belichtungsfeld, Belichtungsanzeige, Hängeklappe, Atelierleuchte,
// Belichtungspult, Kameraschienen-Abdruck — eigener Ursprung wie im Modul
// beschrieben; Hängeklappe setzt die Gruppe selbst auf (0, 4.8, 0)).
// 14 Bau-Module (Boden, Studios, Durchgangsrahmen, Spawnblende,
// Requisitenstapel, Regengiebel, Salonfächer, Hängeklappe, Schienenmarke,
// Atelierleuchte, Belichtungspult, Belichtungsfeld, Belichtungsanzeige) und
// 16 Set-Dressing-Module (Scheinwerferturm, Projektor, Kameradolly,
// Filmrollen, Regiestuhl, Kabeltrommel, Requisitenkoffer, Kleiderständer,
// Kulissenbaum, Schminktisch, Filmplakat, Salonflügel, Bühnenrampe,
// Teppichläufer, Lichttraverse, Fernsilhouette) — Abschnitt 8b, Tabelle DEKO.
// Größere Varianten entstehen beim Platzieren auf den Klonen: Durchgangsrahmen,
// Spawnblenden, Requisitenstapel (samt Kollisionsboxen), Lichtpult,
// Belichtungsanzeige, Regengiebel und Salonfächer (Maßstab 2,35 × 1,42 × 1,15),
// Fernsilhouetten (×0,85–1,2). Kleine Module (Bodenkacheln, Studioaußenwände,
// Kulissenwände, Schienenabdruck, Atelierleuchten, Bedienmarken, Hängeklappe,
// Set-Dressing) behalten ihr Maß bzw. den DEKO-Maßstab.
//
// Atmosphäre (Abschnitt 10b, alles noBake): gemalte Dämmerhimmels-Kuppel mit
// Sternen, Abendglut- und Mondsprite, Staubmot- und Nieselregen-Partikel,
// drei Bodennebel-Ebenen über GCAtmos.makeGroundFog; dazu fünf Punktlichter
// (Nord-, Südbühne, Rückwandgasse, Regengiebel, Salonfächer) mit ruhigem
// Atmen und dezenter GC.Sound-Ambient (Takt, Glocke).
//
// Texturen: Die Bausteine ohne eigene Textur bekommen in getProto eine
// gemeinsame Filmgrund-DataTexture (Lichtspiel_Filmgrund) auf alle nicht
// leuchtenden Standardmaterialien; fehlende oder zu grobe UVs werden per
// Box-Projektion ergänzt.
//
// Layout (Konzept/Level10-Lichtspiel-Konzept.md, alle Horizontalmaße ×2):
//   Boden    32 × 24 Bodenkacheln à 4 × 4 m (Lauffläche y = 0,20). Graphit
//            (Variante a) mit Bühnenstaub-Inseln (Variante b): je vier Kacheln
//            hinter den Pulten auf beiden Bühnen (|z| = 34, |x| = 22/26) und
//            ein 8 m breiter Staubstreifen durch die Rückwandgasse (|z| = 2,
//            |x| ≤ 54).
//   Rand     112 Studioaußenwände (4 × 7 × 0,6) lückenlos außen: 32 Nord +
//            32 Süd + 24 West + 24 Ost, Innenflächen auf den Kartengrenzen,
//            Standfläche y = 0,20, Oberkante 7,20.
//   Kulissen Zwei Reihen bei z = −16 (Nord, Straßenfassade Variante a, yaw π,
//            Bühne zeigt nach Norden) und z = +16 (Süd, Salonvertäfelung
//            Variante b, yaw 0, Bühne zeigt nach Süden): je zehn 8-m-Segmente
//            bei x = ±20/28/36/44 (Außenreihen, |x| 16…48), ±4 (Mitte,
//            |x| 0…8). In den Lücken x −16…−8 und +8…+16 stehen vier
//            Durchgangsrahmen als größere Varianten (Breite ×2 → 8 × 3,5 × 0,8,
//            lichtes Maß 6,8 m) bei x = ±12; nur die beiden Pfeiler (0,6 ×
//            0,8 m) blockieren. An den äußeren Enden (|x| = 48…64) führen die
//            Seitengänge um die Kulissen.
//   Pulte    Vier neutrale Lichtpulte: Bedienmarken (Ringradius 1,3 m,
//            kollisionsfrei) bei (±24, −30) Nord und (±24, +30) Süd; das
//            Gehäuse (×2 in der Breite: 2,4 × 1,15 × 0,6) steht jeweils 3,8 m
//            weiter zur äußeren Bühnenwand bei (±24, ∓33,8), Bedienseite zur
//            Marke. Darüber hängt je eine Belichtungsanzeige (×2 in der Breite:
//            3,6 × 0,65 × 0,18) bei y = 4,3, die Vorderseite zur Marke.
//            Kennungen P01 (NW), P02 (NO), P03 (SW), P04 (SO). West-Pulte
//            P01/P03, Ost-Pulte P02/P04; erlaubte Paare: P01–P02 (Nordbühne),
//            P03–P04 (Südbühne), P01–P04 und P02–P03 (diagonal).
//   Deckung  8 Requisitenstapel als größere Varianten (in der Fläche ×2 →
//            4,8 × 1,3 × 2,8, je drei Kollisionsboxen aus userData.colliderBoxes):
//            vier auf den Bühnen abseits der Verbindungslinie (x = ±40,
//            z = ∓23,2, Nord = Kisten Variante a, Süd = verhüllte Möbel
//            Variante b) und vier versetzt in der Rückwandgasse (x = ±22/±19,2,
//            z = ∓6,4/±6,0). Die Linie zwischen den Pulten einer Bühne
//            (z = ±30, x −24…+24) bleibt frei.
//   Spawns   Blenden als größere Varianten (Breite ×2 → 16 × 2,8 × 0,6) bei
//            x = ±50, z −8…+8, um 90° gedreht (West Variante a = kobaltblauer
//            Kreis, Ost Variante b = mintgrüne Raute). Vier Anker je Team bei
//            (|x|, z) = (54, ±3,6) und (58, ±3,6); West = Kobalt (Kreis), Ost =
//            Mint (Raute). Ausgänge an beiden Enden (|z| > 8) führen direkt
//            nach Nord/Süd.
//   Marken   Regengiebel als größere Variante (Breite ×2 → 16 × 4,6 × 0,55)
//            bündig an der Nordwand bei (0, 0,2, −47,725), bemalte Seite nach
//            Süden; Salonfächer (16 × 4,6 × 0,55) bündig an der Südwand bei
//            (0, 0,2, +47,725), Relief nach Norden; Hängeklappe (4 × 2 × 0,4)
//            über der Mitte (0, 4,8…6,8, 0). Alle drei kollisionsfrei.
//   Gasse   32 Kameraschienen-Abdrücke (4 × 0,01 × 0,8, kollisionsfrei) bei
//            z = 0, x = −62…+62 im 4-m-Raster; die beiden Endstücke (Variante
//            b mit Endstrich) schließen bei x = ±63,96 ab. Vier
//            Atelierleuchten (1,6 × 0,65 × 0,8, kollisionsfrei) hängen über
//            den Durchgangsrahmen bei (±12, y = 4,0, ±16).
(function (window) {
  'use strict';

  const BOUNDS = { minX: -64, maxX: 64, minZ: -48, maxZ: 48 };
  const MAP_ID = 'lichtspiel';
  const LEVEL = 10;
  const PLAYER_RADIUS = 0.45;
  const FLOOR_Y = 0.20;    // Lauffläche der Bodenkacheln
  const TILE = 4;
  const COLS = 32;         // 32 × 4 m = 128 m
  const ROWS = 24;         // 24 × 4 m = 96 m
  const WALL_H = 7;        // Studioaußenwand: 7 m hoch
  const WALL_D = 0.6;      // 0,6 m tief, Innenfläche auf der Grenze
  const WALL_TOP = FLOOR_Y + WALL_H; // 7,20
  const SCENERY_Z = 16;    // Kulissenreihen bei z = ±16 (×2)
  const SCENERY_H = 3.8;
  const SCENERY_HX = 4;    // 8 m breit
  const SCENERY_HZ = 0.25; // 0,5 m tief
  const SCENERY_TOP = FLOOR_Y + SCENERY_H; // 4,00
  // Zehn 8-m-Module je Reihe: Außenreihen |x| 16…48 (je vier), Mitte |x| 0…8 (zwei).
  const SCENERY_X = [-44, -36, -28, -20, -4, 4, 20, 28, 36, 44];
  const FRAME_X = [-12, 12];      // Durchgänge in den Lücken x −16…−8 / +8…+16 (×2)
  const FRAME_CLEAR_H = 2.95;     // lichtes Maß unter dem Sturz (3,5 − 0,55)
  const FRAME_POST_LOCAL = 3.7;   // Pfeilermitte lokal (×2; lichte Breite 6,8 m)
  const FRAME_POST_HX = 0.3;      // 0,6 m breiter Pfeiler (×2)
  const FRAME_HZ = 0.4;           // 0,8 m tief
  const FRAME_TOP = FLOOR_Y + FRAME_CLEAR_H; // 3,15
  const SCREEN_X = 50;            // Spawn-Blende bei x = ±50 (×2)
  const SCREEN_HW = 8;            // 16 m lang (×2, entlang z)
  const SCREEN_HD = 0.3;          // 0,6 m tief (entlang x)
  const SCREEN_H = 2.8;
  const SCREEN_TOP = FLOOR_Y + SCREEN_H; // 3,00
  const PAD_X = 24;               // Bedienmarken bei (±24, ±30) (×2)
  const PAD_Z = 30;
  const PAD_R = 1.3;              // Bedienradius / Ringradius
  const CONSOLE_OFFSET = 3.8;     // Gehäuse 3,8 m weiter zur äußeren Bühnenwand (×2)
  const CONSOLE_HX = 1.2;         // 2,4 m breit (×2)
  const CONSOLE_HZ = 0.3;         // 0,6 m tief
  const CONSOLE_H = 1.15;
  const CONSOLE_TOP = FLOOR_Y + CONSOLE_H; // 1,35
  const DISPLAY_Y = 4.3;          // Belichtungsanzeige hoch über dem Pult
  const LAMP_Y = 4.0;             // Atelierleuchte: Unterkante über dem Rahmen
  const LANDMARK_D = 0.55;        // Regengiebel / Salonfächer (Tiefe unverändert)
  const RAIN_Z = -BOUNDS.maxZ + LANDMARK_D / 2; // −47,725 (Rückseite bündig an −48)
  const FAN_Z = BOUNDS.maxZ - LANDMARK_D / 2;   // +47,725 (Rückseite bündig an +48)
  const TRACK_X = (function () {
    const out = [];
    for (let x = -62; x <= 62; x += 4) if (x !== 0) out.push(x);
    return out;
  })(); // 32 Module bei x = ±2, ±6, …, ±62

  // Lobby-/Menü-Eintrag (Level 10, CTF).
  const LOBBY_ENTRY = {
    id: MAP_ID,
    param: 'map=' + MAP_ID,
    level: LEVEL,
    title: 'Lichtspiel',
    subtitle: 'Ehemaliges Stummfilmstudio',
    mode: 'ctf',
    size: '128 × 96 m',
    spawns: 8,
    flags: 2,
  };

  // Teams: West trägt Kobalt/Kreis (a), Ost Mint/Raute (b).
  const TEAM_DEFS = [
    { id: 'kobalt', name: 'Kobalt', symbol: 'kreis', color: '#4b7bff', seite: 'west' },
    { id: 'mint', name: 'Mint', symbol: 'raute', color: '#76e4ba', seite: 'ost' },
  ];

  // Vier ortsfeste Lichtpulte. x/z = Mitte der Bedienmarke; das Gehäuse steht
  // 3,8 m weiter zur äußeren Bühnenwand (Nord −z, Süd +z; ×2 von 1,9 m),
  // Bedienseite (+Z des Modells) zur Marke. Variante a = runde Anzeigen, b = rechteckige Anzeigen.
  const PULTE_DEFS = [
    { id: 'P01', x: -PAD_X, z: -PAD_Z, haelfte: 'west', buehne: 'nord', variante: 'a', anzeigeVariante: 'a' },
    { id: 'P02', x: PAD_X, z: -PAD_Z, haelfte: 'ost', buehne: 'nord', variante: 'a', anzeigeVariante: 'a' },
    { id: 'P03', x: -PAD_X, z: PAD_Z, haelfte: 'west', buehne: 'sued', variante: 'b', anzeigeVariante: 'b' },
    { id: 'P04', x: PAD_X, z: PAD_Z, haelfte: 'ost', buehne: 'sued', variante: 'b', anzeigeVariante: 'b' },
  ];

  // Regelwerk der Doppelbelichtung (nur Daten – die Durchsetzung fehlt in game.js).
  const BELICHTUNG_REGELN = {
    modus: 'doppelbelichtung',
    teamGroesse: 4,
    spielfeld: { breite: 128, tiefe: 96 },
    bedienRadius: PAD_R,
    bedienDauer: 1.25,          // Sekunden, die die erste Person auf der Marke hält
    fensterDauer: 6,            // Sekunden für die zweite Belichtung
    wiedereroeffnen: 2,         // Sekunden Sperre nach gescheiterter Kombination
    pausenDauer: 5,             // Sekunden Pause nach einem Punkt
    punkteZumSieg: 5,
    spielzeit: 420,             // 7 Minuten; danach gewinnt die höhere Punktzahl
    gleichstand: 'verlaengerung', // nächste nicht zeitgleich gewertete Doppelbelichtung
    zweiPulte: true,
    gegenueberliegendeHaelfte: true, // zweites Pult auf der anderen Kartenhälfte (West/Ost)
    anderesTeammitglied: true,       // zweite Belichtung durch ein anderes Teammitglied
    erstesPultBleibtNicht: true,     // die zuerst bedienende Person muss nicht am Pult bleiben
    paarNichtWiederholen: true,      // nächster Punkt nicht mit exakt demselben Pultpaar
    paarReihenfolgeEgal: true,       // Paar gilt unabhängig von der Reihenfolge
    zeitgleicheAbschluesse: 'beide', // zeitgleiche Abschlüsse zählen für beide Teams
    fensterBleibenInVerlaengerung: true,
    pulteNeutral: true,              // fremde Anwesenheit blockiert keine Bedienung
    haelften: { west: ['P01', 'P03'], ost: ['P02', 'P04'] },
    // Erlaubte Pultpaare: je eines aus West und Ost – auf derselben Bühne oder
    // diagonal. Die Reihenfolge im Paar ist frei.
    pultPaare: [
      { id: 'P01-P02', pulte: ['P01', 'P02'], art: 'buehne', buehnen: ['nord', 'nord'] },
      { id: 'P01-P04', pulte: ['P01', 'P04'], art: 'diagonal', buehnen: ['nord', 'sued'] },
      { id: 'P02-P03', pulte: ['P02', 'P03'], art: 'diagonal', buehnen: ['nord', 'sued'] },
      { id: 'P03-P04', pulte: ['P03', 'P04'], art: 'buehne', buehnen: ['sued', 'sued'] },
    ],
    teams: TEAM_DEFS.map(function (t) {
      return { id: t.id, name: t.name, symbol: t.symbol, color: t.color, seite: t.seite };
    }),
  };

  // Dämmerung im Filmgelände (Ausbau 26.12.2026): indigoblauer Nachthimmel
  // über warmem Abendrot am Horizont, kühle Hemisphere als Fülllicht, warme
  // Schlüssel (Sonne, Scheinwerfer, Landmarkenlicht), staubiger Sepia-Dunst
  // und ein bernsteinfarbener Rim.
  const RIM = { color: 0xf2d6b0, intensity: 0.40, power: 3.0 };
  const SKY_COLOR = 0x17141f;    // Rückfallfarbe hinter dem Himmelsdome
  const FOG_COLOR = 0x4c3a38;    // warmer Dunst; Dunstfarbe = Horizontton des Domes
  const FOG_DENSITY = 0.0072;
  const SKY_RADIUS = 170;        // Dome-Radius: 64 + 170 < Kamera-Far (260)
  const LANDMARK_SCALE = [2.35, 1.42, 1.15]; // Regengiebel/Salonfächer: 18,8 × 6,5 m

  // Spawnpunkte: je vier pro Team hinter der Spawn-Blende (x = ±25). West
  // (Kobalt, Kreis) blickt nach Osten (+x, yaw +π/2), Ost (Mint, Raute) nach
  // Westen (−x, yaw −π/2).
  const SPAWN_DEFS = [
    { x: -54, z: -3.6, yaw: Math.PI / 2, team: 'kobalt' },
    { x: -58, z: -3.6, yaw: Math.PI / 2, team: 'kobalt' },
    { x: -54, z: 3.6, yaw: Math.PI / 2, team: 'kobalt' },
    { x: -58, z: 3.6, yaw: Math.PI / 2, team: 'kobalt' },
    { x: 54, z: -3.6, yaw: -Math.PI / 2, team: 'mint' },
    { x: 58, z: -3.6, yaw: -Math.PI / 2, team: 'mint' },
    { x: 54, z: 3.6, yaw: -Math.PI / 2, team: 'mint' },
    { x: 58, z: 3.6, yaw: -Math.PI / 2, team: 'mint' },
  ];

  // CTF-Basen (Level 10 als Capture the Flag): je ein Flaggenpunkt vor der
  // Spawn-Blende (Blende bei x = ±50, 4 m davor im Arenaraum). Sockel 3 m
  // rund, 0,25 m hoch (begehbar, STEP_UP = 0,5 m); Flaggenradius 2,2 m um
  // (∓46, 0). Die Blende steht damit als Kulisse hinter der Flagge und
  // verdeckt sie nicht, wie in nachtprobe/pulsader (Flaggen in offener Fläche
  // vor der Spawn-Zone).
  const CTF_FLAG_X = 46;
  const CTF_PLINTH_H = 0.25;
  const CTF_PLINTH_R = 1.5;
  const CTF_FLAG_RADIUS = 2.2;
  const FLAG_DEFS = TEAM_DEFS.map(function (t) {
    const west = t.seite === 'west';
    return {
      id: t.id, team: t.id, name: t.name, symbol: t.symbol, color: west ? '#ff3b30' : '#2f8cff',
      x: west ? -CTF_FLAG_X : CTF_FLAG_X,
      z: 0,
      yaw: west ? Math.PI / 2 : -Math.PI / 2,
    };
  });

  // Requisitenstapel: 180°-Paare ((x, z, yaw) → (−x, −z, yaw + π)). Nord =
  // Transportkisten (Variante a), Süd = verhüllte Möbel (Variante b).
  const PROP_DEFS = [
    { id: 'nord-west', x: -40, z: -23.2, yaw: 0.35, variant: 'a' },
    { id: 'nord-ost', x: 40, z: -23.2, yaw: -0.35, variant: 'a' },
    { id: 'sued-ost', x: 40, z: 23.2, yaw: 0.35 + Math.PI, variant: 'b' },
    { id: 'sued-west', x: -40, z: 23.2, yaw: Math.PI - 0.35, variant: 'b' },
    { id: 'gasse-west-nord', x: -22.0, z: -6.4, yaw: 0.12, variant: 'a' },
    { id: 'gasse-ost-sued', x: 22.0, z: 6.4, yaw: 0.12 + Math.PI, variant: 'b' },
    { id: 'gasse-west-sued', x: -19.2, z: 6.0, yaw: -0.18, variant: 'a' },
    { id: 'gasse-ost-nord', x: 19.2, z: -6.0, yaw: Math.PI - 0.18, variant: 'b' },
  ];

  // Staubkacheln (Variante b): hinter den Pulten auf beiden Bühnen und ein
  // 8 m breiter Streifen durch die Rückwandgasse. 180°-symmetrisch.
  function isDustTile(tx, tz) {
    const ax = Math.abs(tx), az = Math.abs(tz);
    if (az === 34 && (ax === 22 || ax === 26)) return true;
    if (az === 2 && ax <= 54) return true;
    return false;
  }

  // ---------------------------------------------------------------------------
  // Textur-Nachholung für die Bausteine ohne eigene Textur
  // ---------------------------------------------------------------------------
  // Gemeinsame, nahtlos kachelnde Filmgrund-DataTexture (128 × 128, Grauwerte
  // 0,84…1,0): periodisches Wert-Rauschen in drei Oktaven plus feine, leicht
  // laufende Filmkratzer (dünne helle/dunkle Spuren in y-Richtung). Sie wird
  // als map auf alle nicht leuchtenden MeshStandardMaterialien ohne eigene
  // Textur gelegt (Leuchtflächen mit emissive bleiben unangetastet). Fehlende
  // oder zu grobe UVs werden durch eine Box-Projektion in Metern ersetzt (eine
  // Kachel ≈ 1,3 m), damit das Korn auf allen Bausteinen gleich groß ist.
  const FILM_TEXTURE_NAME = 'Lichtspiel_Filmgrund';
  const FILM_UV_SCALE = 0.8;
  let filmTextureCache = null;

  function makeFilmTexture(T) {
    if (filmTextureCache) return filmTextureCache;
    const N = 128;
    const data = new Uint8Array(N * N * 4);
    function hash(ix, iz) {
      const s = Math.sin(ix * 127.1 + iz * 311.7 + 0.29) * 43758.5453;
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
    // Kratzerspalten: 6 zufällige Spalten mit unterschiedlicher Stärke.
    const scratch = [];
    for (let k = 0; k < 6; k++) {
      scratch.push({ col: Math.floor(hash(k + 11, 3.7) * N), amp: 0.05 + 0.08 * hash(k + 23, 9.1), dark: hash(k + 37, 5.3) > 0.45 });
    }
    for (let z = 0; z < N; z++) {
      for (let x = 0; x < N; x++) {
        const u = x / N, v = z / N;
        const n = 0.45 * vnoise(u * 8, v * 8, 8) + 0.3 * vnoise(u * 16, v * 16, 16) + 0.25 * vnoise(u * 32, v * 32, 32);
        let val = 0.87 + 0.13 * n;
        for (let k = 0; k < scratch.length; k++) {
          const sc = scratch[k];
          // leichte Wellung: Spalte wandert mit dem Rauschen um ±1 Pixel
          const wob = Math.round((vnoise(v * 4, k + 0.5, 4) - 0.5) * 4);
          if (((x - wob) % N + N) % N === sc.col) val = sc.dark ? val * (1 - sc.amp) : Math.min(1, val + sc.amp * 0.5);
        }
        const c = Math.max(0, Math.min(255, Math.round(val * 255)));
        const i = (z * N + x) * 4;
        data[i] = c; data[i + 1] = c; data[i + 2] = c; data[i + 3] = 255;
      }
    }
    const tex = new T.DataTexture(data, N, N, T.RGBAFormat);
    tex.name = FILM_TEXTURE_NAME;
    tex.wrapS = T.RepeatWrapping;
    tex.wrapT = T.RepeatWrapping;
    tex.magFilter = T.LinearFilter;
    tex.minFilter = T.LinearMipmapLinearFilter;
    tex.generateMipmaps = true;
    if (T.SRGBColorSpace && 'colorSpace' in tex) tex.colorSpace = T.SRGBColorSpace;
    tex.needsUpdate = true;
    filmTextureCache = tex;
    return tex;
  }

  // Box-Projektion in Metern (ersetzt vorhandene UVs, idempotent je Geometrie).
  function applyFilmUV(T, geo) {
    if (!geo || geo.userData.lichtspielFilmUv) return;
    const pos = geo.attributes.position, nor = geo.attributes.normal;
    if (!pos || !nor) return;
    const uv = new Float32Array(pos.count * 2);
    for (let i = 0; i < pos.count; i++) {
      const nx = Math.abs(nor.getX(i)), ny = Math.abs(nor.getY(i)), nz = Math.abs(nor.getZ(i));
      let u, v;
      if (ny >= nx && ny >= nz) { u = pos.getX(i); v = pos.getZ(i); }        // oben/unten
      else if (nx >= nz) { u = pos.getZ(i); v = pos.getY(i); }               // +X/−X
      else { u = pos.getX(i); v = pos.getY(i); }                             // +Z/−Z
      uv[i * 2] = u * FILM_UV_SCALE;
      uv[i * 2 + 1] = v * FILM_UV_SCALE;
    }
    geo.setAttribute('uv', new T.BufferAttribute(uv, 2));
    geo.userData.lichtspielFilmUv = true;
  }

  // Legt die Filmgrund-Textur auf alle passenden Materialien eines Prototyps.
  function applyProtoTextures(T, proto) {
    if (!proto || !proto.traverse) return 0;
    const tex = makeFilmTexture(T);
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
        m.userData.filmTexture = FILM_TEXTURE_NAME;
        m.needsUpdate = true;
        added++;
        touched = true;
      }
      if (touched) applyFilmUV(T, o.geometry);
    });
    return added;
  }

  // ---------------------------------------------------------------------------
  // Material-Signaturen (Teilen gleicher Materialien + Farb-Batching)
  // ---------------------------------------------------------------------------
  // Zwei Materialien mit gleicher Signatur sehen im Shader identisch aus und
  // dürfen sich ein Material teilen. Für das Farb-Batching bleibt `color`
  // außen vor: Materialien, die sich NUR in der Farbe unterscheiden, werden
  // über Vertex-Farben (color * Vertexfarbe, wie im Standard-Shader) in EINEM
  // Mesh gebündelt. Name, uuid und userData gehören nicht zur Signatur.
  const MAT_SIG_PROPS = [
    'color', 'roughness', 'metalness', 'emissive', 'emissiveIntensity',
    'opacity', 'transparent', 'alphaTest', 'alphaHash', 'side', 'shadowSide',
    'depthWrite', 'depthTest', 'depthFunc', 'blending', 'blendSrc', 'blendDst', 'blendEquation',
    'premultipliedAlpha', 'vertexColors', 'flatShading', 'fog', 'toneMapped', 'wireframe',
    'polygonOffset', 'polygonOffsetFactor', 'polygonOffsetUnits', 'dithering', 'alphaToCoverage',
    'forceSinglePass', 'envMapIntensity', 'reflectivity', 'refractionRatio', 'combine',
    'clearcoat', 'clearcoatRoughness', 'transmission', 'thickness', 'ior', 'sheen', 'sheenRoughness',
    'specularIntensity', 'iridescence', 'iridescenceIOR', 'iridescenceThicknessRange',
    'anisotropy', 'anisotropyRotation', 'dispersion', 'attenuationDistance', 'attenuationColor',
    'map', 'alphaMap', 'normalMap', 'normalScale', 'normalMapType', 'bumpMap', 'bumpScale',
    'displacementMap', 'displacementScale', 'displacementBias', 'roughnessMap', 'metalnessMap',
    'aoMap', 'aoMapIntensity', 'emissiveMap', 'lightMap', 'lightMapIntensity',
    'envMap', 'specularMap', 'gradientMap', 'clearcoatMap', 'clearcoatRoughnessMap', 'clearcoatNormalMap',
    'clearcoatNormalScale', 'transmissionMap', 'thicknessMap', 'sheenColor', 'sheenColorMap',
    'sheenRoughnessMap', 'specularIntensityMap', 'specularColor', 'specularColorMap',
    'iridescenceMap', 'iridescenceThicknessMap', 'anisotropyMap',
    'clipShadows', 'stencilWrite', 'stencilFunc', 'stencilRef', 'stencilWriteMask', 'stencilFuncMask',
    'stencilFail', 'stencilZFail', 'stencilZPass'
  ];
  const MAT_UV_PROPS = [
    'map', 'alphaMap', 'normalMap', 'bumpMap', 'displacementMap', 'roughnessMap', 'metalnessMap',
    'aoMap', 'emissiveMap', 'lightMap', 'specularMap', 'clearcoatMap', 'clearcoatRoughnessMap',
    'clearcoatNormalMap', 'transmissionMap', 'thicknessMap', 'sheenColorMap', 'sheenRoughnessMap',
    'specularIntensityMap', 'specularColorMap', 'iridescenceMap', 'iridescenceThicknessMap',
    'anisotropyMap', 'gradientMap', 'envMap'
  ];
  // Toleranz nur beim Gebäude-Backen: roughness/metalness werden auf ein
  // Raster gerundet (Materialien im selben Rasterfeld teilen sich ein Bündel,
  // das Bündelmaterial bekommt später den Mittelwert seiner Mitglieder).
  // Andere Bündel-Nutzer (compactKeepGroup) bleiben exakt.
  const MAT_TOL_PROPS = ['roughness', 'metalness'];
  function toleranceValue(v, step) {
    let q = Math.round(v / step) * step;
    if (q > 1) q = 1; else if (q < 0) q = 0;
    return Math.round(q * 1e4) / 1e4;
  }
  function materialSignature(m, skipColor, tolStep) {
    let s = m.type;
    for (let i = 0; i < MAT_SIG_PROPS.length; i++) {
      const k = MAT_SIG_PROPS[i];
      if (skipColor && k === 'color') continue;
      const val = m[k];
      if (val === undefined || val === null) continue;
      if (val.isColor) s += '|' + k + '=' + val.getHex();
      else if (val.isTexture) s += '|' + k + '=' + val.uuid;
      else if (val.isVector2 || val.isVector3 || val.isVector4) s += '|' + k + '=' + val.x + ',' + val.y + (val.z !== undefined ? ',' + val.z : '');
      else if (val.isMatrix3) s += '|' + k + '=' + val.elements.join(',');
      else if (Array.isArray(val)) s += '|' + k + '=' + val.join(',');
      else if (typeof val === 'number') {
        if (tolStep > 0 && MAT_TOL_PROPS.indexOf(k) >= 0) s += '|' + k + '=' + toleranceValue(val, tolStep);
        else s += '|' + k + '=' + (Math.round(val * 1e5) / 1e5);
      }
      else if (typeof val === 'boolean' || typeof val === 'string') s += '|' + k + '=' + val;
    }
    return s;
  }
  function materialNeedsUv(m) {
    for (let i = 0; i < MAT_UV_PROPS.length; i++) if (m[MAT_UV_PROPS[i]]) return true;
    return false;
  }

  // ---------------------------------------------------------------------------
  // Kleine Merge-Helfer für ungebackene Gruppen (Landmarken, Pulte, Live-Rollen)
  // ---------------------------------------------------------------------------
  // Meshes unterhalb von rootObj mit ihrer Lage relativ zu rootObj einsammeln.
  function collectRelativeMeshes(T, rootObj) {
    rootObj.updateMatrixWorld(true);
    const inv = new T.Matrix4().copy(rootObj.matrixWorld).invert();
    const out = [];
    rootObj.traverse(function (o) {
      if (o === rootObj || !o.isMesh) return;
      if (o.visible === false) return;
      if (o.isInstancedMesh || !o.geometry || !o.geometry.attributes || !o.geometry.attributes.position) return;
      if (Array.isArray(o.material) || !o.material) return;
      out.push({ mesh: o, mat: o.material, matrix: new T.Matrix4().multiplyMatrices(inv, o.matrixWorld) });
    });
    return out;
  }

  // Verschmilzt Meshes desselben Materials (Lage relativ zu target) zu einem Mesh.
  // Dreiecksreihenfolge wird bei negativem Matrix-Determinanten umgekehrt.
  function mergeRelativeMeshes(T, target, items, material, name) {
    let total = 0;
    const parts = [];
    const v = new T.Vector3();
    for (let k = 0; k < items.length; k++) {
      const it = items[k];
      const geo = it.mesh.geometry;
      const pos = geo.attributes.position;
      if (!pos) continue;
      const nor = geo.attributes.normal || null;
      const uv = geo.attributes.uv || null;
      const indexed = !!geo.index;
      const count = indexed ? geo.index.count : pos.count;
      if (!(count > 0)) continue;
      const flip = it.matrix.determinant() < 0;
      const P = new Float32Array(count * 3);
      const N = new Float32Array(count * 3);
      const U = new Float32Array(count * 2);
      const n3 = new T.Matrix3().getNormalMatrix(it.matrix);
      const index = indexed ? geo.index : null;
      for (let i = 0; i < count; i++) {
        let o = i;
        if (flip) {
          const base = i - (i % 3);
          const r = i % 3;
          o = base + (r === 0 ? 2 : r === 1 ? 1 : 0);
        }
        const vi = index ? index.getX(o) : o;
        v.fromBufferAttribute(pos, vi).applyMatrix4(it.matrix);
        P[i * 3] = v.x; P[i * 3 + 1] = v.y; P[i * 3 + 2] = v.z;
        if (nor) { v.fromBufferAttribute(nor, vi).applyMatrix3(n3).normalize(); N[i * 3] = v.x; N[i * 3 + 1] = v.y; N[i * 3 + 2] = v.z; }
        else N[i * 3 + 1] = 1;
        if (uv) { U[i * 2] = uv.getX(vi); U[i * 2 + 1] = uv.getY(vi); }
      }
      parts.push({ P: P, N: N, U: U, count: count });
      total += count;
    }
    if (!total) return null;
    const P = new Float32Array(total * 3), N = new Float32Array(total * 3), U = new Float32Array(total * 2);
    let o = 0;
    for (let i = 0; i < parts.length; i++) {
      const p = parts[i];
      P.set(p.P, o * 3); N.set(p.N, o * 3); U.set(p.U, o * 2);
      o += p.count;
    }
    const g = new T.BufferGeometry();
    g.setAttribute('position', new T.BufferAttribute(P, 3));
    g.setAttribute('normal', new T.BufferAttribute(N, 3));
    g.setAttribute('uv', new T.BufferAttribute(U, 2));
    g.computeBoundingBox();
    g.computeBoundingSphere();
    const mesh = new T.Mesh(g, material);
    mesh.name = name || material.name || 'Lichtspiel_Merge';
    mesh.castShadow = false;
    mesh.receiveShadow = true;
    target.add(mesh);
    for (let i = 0; i < items.length; i++) {
      const m = items[i].mesh;
      if (m.parent) m.parent.remove(m);
    }
    return mesh;
  }

  // Ganzen Teilbaum nach Material zusammenfassen (Live-Rollen des Projektors).
  function mergeSubtreeByMaterial(T, rootObj) {
    const list = collectRelativeMeshes(T, rootObj);
    const byMat = new Map();
    for (let i = 0; i < list.length; i++) {
      const k = list[i].mat.uuid;
      if (!byMat.has(k)) byMat.set(k, []);
      byMat.get(k).push(list[i]);
    }
    byMat.forEach(function (items) {
      if (items.length > 1) mergeRelativeMeshes(T, rootObj, items, items[0].mat, items[0].mesh.name);
    });
    // Schattenwurf der kleinen Live-Teile bringt in der Dämmer-Map nichts und
    // kostet je Mesh einen Shadow-Pass-Draw.
    rootObj.traverse(function (o) { if (o.isMesh) o.castShadow = false; });
  }

  // Ungebackene Gruppe (Landmarken, Pulte) kompaktieren: gleiche Materialien
  // teilen, gleiche Materialien zusammenfassen – aber nie unter minMeshes
  // (Test-Mindestzahlen der Originalgruppen bleiben erhalten). Meshes mit
  // ExtrudeGeometry bleiben einzeln (keepExtrude: Pultgehäuse zählt im Test).
  function compactKeepGroup(T, group, opts) {
    if (!group || !group.traverse) return 0;
    opts = opts || {};
    const minMeshes = opts.minMeshes != null ? opts.minMeshes : 0;
    const noShare = opts.noShare || null;
    const keepExtrude = !!opts.keepExtrude;
    const list = collectRelativeMeshes(T, group);
    function locked(it) {
      return keepExtrude && it.mesh.geometry && it.mesh.geometry.type === 'ExtrudeGeometry';
    }
    // 1) Gleiche sichtbare Materialien teilen.
    const canon = new Map();
    for (let i = 0; i < list.length; i++) {
      const it = list[i];
      const mat = it.mat;
      if (locked(it)) continue;
      if (noShare && noShare.has(mat)) continue;
      if (mat.isShaderMaterial || mat.isRawShaderMaterial) continue;
      const sig = materialSignature(mat, false);
      let c = canon.get(sig);
      if (!c) { canon.set(sig, mat); c = mat; }
      if (c !== mat) { it.mesh.material = c; it.mat = c; }
    }
    // 2) Meshes mit gleichem Material zusammenfassen, solange die Mindestzahl bleibt.
    const buckets = new Map();
    for (let i = 0; i < list.length; i++) {
      if (locked(list[i])) continue;
      const k = list[i].mat.uuid;
      if (!buckets.has(k)) buckets.set(k, []);
      buckets.get(k).push(list[i]);
    }
    let total = list.length;
    const groups = [];
    buckets.forEach(function (items) { if (items.length > 1) groups.push(items); });
    groups.sort(function (a, b) { return b.length - a.length; });
    for (let gi = 0; gi < groups.length; gi++) {
      const items = groups[gi];
      const allowed = total - minMeshes;
      if (allowed <= 0) break;
      const save = Math.min(items.length - 1, allowed);
      if (save <= 0) continue;
      const merged = mergeRelativeMeshes(T, group, items.slice(0, save + 1), items[0].mat, items[0].mesh.name);
      if (merged) total -= save;
    }
    if (opts.noShadow !== false) {
      group.traverse(function (o) { if (o.isMesh) o.castShadow = false; });
    }
    return total;
  }

  // ---------------------------------------------------------------------------
  // Statisches Backen (Draw-Call-Reduktion, Bauart wie tiefbecken.js/faltbuch.js)
  // ---------------------------------------------------------------------------
  // Der Builder klont je Variante EINEN Prototyp (Klone teilen Geometrie,
  // Materialien und Texturen) und verschmilzt danach alle statischen Meshes zu
  // einem Mesh je Material-Bündel. Dabei gilt:
  //   · Gleiche Material-Signatur → ein gemeinsames Material (spart Bündel).
  //   · Materialien, die sich nur in der Farbe unterscheiden, werden über
  //     Vertex-Farben gebündelt (Farbe exakt wie material.color, im Shader
  //     dasselbe Ergebnis) – aus vielen Farbtöpfen wird ein Draw-Call.
  //   · Toleranz: roughness/metalness werden für den Bündelschlüssel auf ein
  //     Raster (BAKE_TOL_STEP = 0,08) gerundet; Materialien im selben Raster-
  //     feld teilen sich ein Bündel, dessen Bündelmaterial den Mittelwert
  //     seiner Mitglieder trägt (Abweichung ≤ halbe Rasterweite). Einzelne
  //     Materialien (ein Mitglied) behalten ihr Originalmaterial exakt.
  //   · Pulsierende/animierte Materialien (noShareMats: pulses, Atelierlicht)
  //     bleiben eigenständig, damit ihre emissiveIntensity-Animation erhalten
  //     bleibt.
  //   · UV: Materialien mit Textur bekommen immer UVs (fehlende = 0,0 wie der
  //     WebGL-Standardwert), Materialien ohne Textur verlieren die UVs –
  //     so lassen sich vorher getrennte Bündel zusammenlegen.
  //   · Schatten: gebackene Meshes senden keinen Schatten (castShadow = false,
  //     receiveShadow = true). Der Shadow-Pass der Dämmer-Map ist im
  //     Pixelvergleich nicht sichtbar, kostete aber je Bündel einen Draw.
  // Nicht gebacken werden Meshes mit userData.noBake – die Builder markiert
  // vorher den ganzen Teilbaum der keepGroups. Meshes mit negativem
  // Matrix-Determinanten bekommen beim Lesen eine umgekehrte Dreiecksreihen-
  // folge. Schlägt das Backen fehl, bleibt der Baum stehen.
  // Raster für roughness/metalness beim Gebäude-Backen (Toleranzbündelung).
  const BAKE_TOL_STEP = 0.08;

  function bakeWorld(T, root, noShareMats) {
    const invRoot = new T.Matrix4().copy(root.matrixWorld).invert();
    const buckets = new Map();
    const batches = new Map();
    const v = new T.Vector3();
    const m4 = new T.Matrix4();
    const n3 = new T.Matrix3();
    const instM = new T.Matrix4();
    const tmpM = new T.Matrix4();

    function resolveBatch(material) {
      if (!material) return null;
      if (noShareMats && noShareMats.has(material)) return null;
      if (material.isShaderMaterial || material.isRawShaderMaterial) return null;
      if (material.vertexColors) return null;
      const key = materialSignature(material, true, BAKE_TOL_STEP);
      let info = batches.get(key);
      if (!info) {
        info = { key: key, mat: material, colors: new Set(), mats: new Set(), roughSum: 0, metalSum: 0, tolCount: 0, batchMat: null };
        batches.set(key, info);
      }
      if (!info.mats.has(material)) {
        info.mats.add(material);
        if (material.color) info.colors.add(material.color.getHex());
        if (typeof material.roughness === 'number') {
          info.roughSum += material.roughness;
          info.metalSum += typeof material.metalness === 'number' ? material.metalness : 0;
          info.tolCount++;
        }
      }
      return info;
    }

    function batchMaterial(info) {
      if (!info.batchMat) {
        const bm = info.mat.clone();
        bm.name = info.mat.name || '';
        if (bm.color) bm.color.setRGB(1, 1, 1);
        bm.vertexColors = true;
        // Toleranzbündel: Mittelwert der Mitglieder statt irgendeines ersten
        // Materials – bleibt damit im Rasterfeld (± halbe Rasterweite).
        if (info.tolCount > 0 && typeof bm.roughness === 'number') {
          bm.roughness = Math.min(1, Math.max(0, Math.round((info.roughSum / info.tolCount) * 1e4) / 1e4));
          bm.metalness = Math.min(1, Math.max(0, Math.round((info.metalSum / info.tolCount) * 1e4) / 1e4));
        }
        bm.needsUpdate = true;
        info.batchMat = bm;
      }
      return info.batchMat;
    }

    function readPart(mesh, matrix, material, start, count, indexed) {
      if (!material || !(count > 0)) return;
      const geo = mesh.geometry;
      const pos = geo.attributes.position;
      if (!pos) return;
      const nor = geo.attributes.normal || null;
      const uv = geo.attributes.uv || null;
      const col = geo.attributes.color || null;
      const flip = matrix.determinant() < 0;
      const info = resolveBatch(material);
      const matId = info ? 'B:' + info.key : 'M:' + material.uuid;
      const useU = materialNeedsUv(material);
      const useCol = !!material.vertexColors;
      const sig = (nor ? 'n' : '-') + (useU ? 'u' : '-') + (useCol ? 'c' : '-');
      const order = mesh.renderOrder || 0;
      const key = matId + '|' + order + '|' + sig;
      let b = buckets.get(key);
      if (!b) {
        b = { material: material, info: info, order: order, nor: !!nor, uv: useU, col: useCol, parts: [], total: 0 };
        buckets.set(key, b);
      }
      const P = new Float32Array(count * 3);
      const N = nor ? new Float32Array(count * 3) : null;
      const U = useU ? new Float32Array(count * 2) : null;
      const C = useCol ? new Float32Array(count * 3) : null;
      const tint = info ? (material.color ? [material.color.r, material.color.g, material.color.b] : [1, 1, 1]) : null;
      const Tn = tint ? new Float32Array(count * 3) : null;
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
        if (U) {
          if (uv) { U[i * 2] = uv.getX(vi); U[i * 2 + 1] = uv.getY(vi); }
        }
        if (C) {
          if (col) { C[i * 3] = col.getX(vi); C[i * 3 + 1] = col.getY(vi); C[i * 3 + 2] = col.getZ(vi); }
          else { C[i * 3] = 1; C[i * 3 + 1] = 1; C[i * 3 + 2] = 1; }
        }
        if (Tn) { Tn[i * 3] = tint[0]; Tn[i * 3 + 1] = tint[1]; Tn[i * 3 + 2] = tint[2]; }
      }
      b.parts.push({ P: P, N: N, U: U, C: C, T: Tn, count: count });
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
    merged.name = 'Lichtspiel10_Gebaeude';
    buckets.forEach(function (b) {
      const total = b.total;
      if (!total) return;
      const useTint = !!(b.info && (b.info.colors.size > 1 || b.info.mats.size > 1));
      const material = useTint ? batchMaterial(b.info) : b.material;
      const P = new Float32Array(total * 3);
      const N = b.nor ? new Float32Array(total * 3) : null;
      const U = b.uv ? new Float32Array(total * 2) : null;
      const C = (b.col || useTint) ? new Float32Array(total * 3) : null;
      let o = 0;
      for (let i = 0; i < b.parts.length; i++) {
        const p = b.parts[i];
        P.set(p.P, o * 3);
        if (N && p.N) N.set(p.N, o * 3);
        if (U && p.U) U.set(p.U, o * 2);
        if (C) {
          const src = b.col ? p.C : p.T;
          if (src) C.set(src, o * 3);
          else C.fill(1, o * 3, (o + p.count) * 3);
        }
        o += p.count;
      }
      const g = new T.BufferGeometry();
      g.setAttribute('position', new T.BufferAttribute(P, 3));
      if (N) g.setAttribute('normal', new T.BufferAttribute(N, 3));
      if (U) g.setAttribute('uv', new T.BufferAttribute(U, 2));
      if (C) g.setAttribute('color', new T.BufferAttribute(C, 3));
      g.computeBoundingBox();
      g.computeBoundingSphere();
      const mesh = new T.Mesh(g, material);
      mesh.name = 'Lichtspiel_' + (material.name || 'Material');
      mesh.castShadow = false;
      mesh.receiveShadow = true;
      mesh.renderOrder = b.order;
      merged.add(mesh);
    });
    return merged;
  }

  // Ganzen Teilbaum vor dem Backen ausnehmen (Pulte, Marken, Anzeigen, Klappe, Licht).
  function markNoBake(obj) {
    obj.traverse(function (o) { o.userData.noBake = true; });
  }

  // Dämmerstimmung: kühle Hemisphere als Fülllicht, warme Sonne als Schlüssel,
  // kühler Fill – mehr Hell-Dunkel- und Warm-Kalt-Kontrast als der helle
  // Studiokasten zuvor, ohne die Lesbarkeit der Wege zu verlieren.
  function tuneLights(scene) {
    scene.traverse(function (o) {
      if (o.isHemisphereLight) {
        o.color.setHex(0x9aa6d6);
        o.groundColor.setHex(0x3a2c2b);
        o.intensity = 0.76;
      } else if (o.isDirectionalLight) {
        if (o.castShadow) { o.color.setHex(0xffd7ae); o.intensity = 1.45; }
        // Fülllicht (Gegenseite, kühl): 0,62 statt 0,42 – hebt die nord-
        // gerichteten Rückwände der Südreihe und die Ostwand aus dem Schwarz,
        // ohne die warmen Lichtinseln oder den Boden anzuheben.
        else { o.color.setHex(0x93a0cc); o.intensity = 0.62; }
      }
    });
  }

  // ---------------------------------------------------------------------------
  // Atmosphäre: Himmelsdome, Himmelssprites, Partikel (alle ohne Backen)
  // ---------------------------------------------------------------------------
  // Equirectangular gemalter Dämmerhimmel (1024 × 512). Zeile 0 = Zenit,
  // Zeile 256 = Horizont; u = 0,25 zeigt nach Süden (Abendrot über dem Salon),
  // u = 0,75 nach Norden (kühles Indigo über der Regenbühne). Der Dome wird
  // mit SphereGeometry(…, 0, 2π, 0, π/2 + 0.30) nur bis knapp unter den
  // Horizont abgebildet, also sind die Canvas-Zeilen 0…305 sichtbar.
  function makeSkyTexture(T) {
    const cv = document.createElement('canvas');
    cv.width = 1024;
    cv.height = 512;
    const c = cv.getContext('2d');
    if (!c) return null;
    const g = c.createLinearGradient(0, 0, 0, 512);
    g.addColorStop(0.00, '#0c0d1b');
    g.addColorStop(0.20, '#191830');
    g.addColorStop(0.33, '#2e233f');
    g.addColorStop(0.42, '#4a3249');
    g.addColorStop(0.475, '#6b4548');
    g.addColorStop(0.50, '#7a4e48');
    g.addColorStop(0.52, '#463530');
    g.addColorStop(0.56, '#2a211f');
    g.addColorStop(1.00, '#1a1514');
    c.fillStyle = g;
    c.fillRect(0, 0, 1024, 512);
    function glow(cx, cy, r, stops) {
      for (let k = -1; k <= 1; k++) {
        const x = cx + k * 1024;
        const rg = c.createRadialGradient(x, cy, 0, x, cy, r);
        for (let i = 0; i < stops.length; i++) rg.addColorStop(stops[i][0], stops[i][1]);
        c.fillStyle = rg;
        c.fillRect(x - r, cy - r, r * 2, r * 2);
      }
    }
    // Abendglut im Süden, kühles Nachtblau im Norden.
    glow(250, 262, 190, [[0, 'rgba(255,158,98,0.62)'], [0.4, 'rgba(220,116,80,0.26)'], [1, 'rgba(214,112,80,0)']]);
    glow(770, 262, 200, [[0, 'rgba(86,108,176,0.48)'], [0.45, 'rgba(58,72,134,0.2)'], [1, 'rgba(58,72,134,0)']]);
    let seed = 0x5c1e55;
    function rnd() {
      seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
      return seed / 4294967296;
    }
    // Wolkenbänder: dunkle Schliere über hellem Abendrot, kühle Bänder im Norden.
    for (let i = 0; i < 54; i++) {
      const cx = rnd() * 1024;
      const cy = 46 + rnd() * 180;
      const w = 70 + rnd() * 230;
      const thick = 8 + rnd() * 20;
      const warm = cx > 40 && cx < 470;
      const dark = rnd() > 0.42;
      const rgb = dark ? (warm ? '56,36,52' : '28,26,50') : (warm ? '158,96,92' : '76,74,116');
      const a = 0.07 + rnd() * 0.13;
      for (let k = -1; k <= 1; k++) {
        c.save();
        c.translate(cx + k * 1024, cy);
        c.scale(1, thick / w);
        const eg = c.createRadialGradient(0, 0, 0, 0, 0, w);
        eg.addColorStop(0, 'rgba(' + rgb + ',' + a.toFixed(3) + ')');
        eg.addColorStop(0.55, 'rgba(' + rgb + ',' + (a * 0.5).toFixed(3) + ')');
        eg.addColorStop(1, 'rgba(' + rgb + ',0)');
        c.fillStyle = eg;
        c.beginPath();
        c.arc(0, 0, w, 0, Math.PI * 2);
        c.fill();
        c.restore();
      }
    }
    // Sterne im Zenit (nach oben dichter, nach unten verblassend).
    for (let i = 0; i < 130; i++) {
      const x = rnd() * 1024;
      const y = rnd() * rnd() * 150;
      const r = 0.5 + rnd() * 1.1;
      const a = (0.25 + rnd() * 0.6) * (1 - y / 175);
      c.fillStyle = 'rgba(226,220,255,' + a.toFixed(3) + ')';
      c.beginPath();
      c.arc(x, y, r, 0, Math.PI * 2);
      c.fill();
    }
    const tex = new T.CanvasTexture(cv);
    if (T.SRGBColorSpace !== undefined) tex.colorSpace = T.SRGBColorSpace;
    tex.wrapS = T.RepeatWrapping;
    return tex;
  }

  // Weicher runder Partikelpunkt (32 × 32, weißer Kern mit Alphahof).
  function makeDotTexture(T) {
    const cv = document.createElement('canvas');
    cv.width = 32;
    cv.height = 32;
    const c = cv.getContext('2d');
    if (!c) return null;
    const g = c.createRadialGradient(16, 16, 0, 16, 16, 16);
    g.addColorStop(0, 'rgba(255,255,255,1)');
    g.addColorStop(0.35, 'rgba(255,255,255,0.55)');
    g.addColorStop(1, 'rgba(255,255,255,0)');
    c.fillStyle = g;
    c.fillRect(0, 0, 32, 32);
    const tex = new T.CanvasTexture(cv);
    if (T.SRGBColorSpace !== undefined) tex.colorSpace = T.SRGBColorSpace;
    return tex;
  }

  // ---------------------------------------------------------------------------
  // Karten-Builder
  // ---------------------------------------------------------------------------
  function build(T, scene, A) {
    if (!T || !scene) throw new Error('Lichtspiel.build: THREE und scene werden benötigt.');
    if (!A || !A.bodenkachel || !A.studiowand) {
      throw new Error('Lichtspiel.build: window.LICHTSPIEL_ASSETS fehlt (lichtspiel-assets.bundle.js noch nicht geladen?).');
    }

    // Vor dem Einfügen der eigenen Lichter: Grundstimmung der Szene setzen.
    try { tuneLights(scene); } catch (_) { /* Lichtstimmung ist optional */ }

    const root = new T.Group();
    root.name = 'Lichtspiel10_Welt';

    const solids = [];     // Bewegung/Schüsse: shape box (yaw, top, far)
    const obstacles = [];  // Fahrzeug-/Rover-Kollision: { x, z, r, kind }
    const items = [];      // keine interaktiven Module unter den 14 Bausteinen
    const ladders = [];
    const flags = [];      // zwei CTF-Flaggenpunkte (Kobalt West, Mint Ost)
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
    function localToWorldXZ(cx, cz, yaw, lx, lz) {
      const c = Math.cos(yaw || 0), s = Math.sin(yaw || 0);
      return [cx + lx * c + lz * s, cz - lx * s + lz * c];
    }

    // --- Platzieren: ein Prototyp je (Baustein, Variante), Klone teilen Materialien
    // Pulsierende Leuchtmaterialien (userData.pulse der Modelle) und animierte
    // Live-Gruppen (userData.update, z. B. drehende Filmrollen) sammelt der
    // Builder einmalig ein; update() spielt beides ab.
    const pulses = [];
    const liveUpdates = [];
    const EMPTY_USERDATA = {};

    // Klon ohne userData-Kopie: THREE.Object3D.clone würde userData per
    // JSON.stringify serialisieren und dabei die Material-Referenzen in
    // userData.pulse zerstören. Stattdessen bekommt der Klon dieselbe
    // userData-Referenz wie der Prototyp (Materialien teilen sich Klone ohnehin).
    function cloneProto(proto) {
      const saved = proto.userData;
      proto.userData = EMPTY_USERDATA;
      let g;
      try { g = proto.clone(true); } finally { proto.userData = saved; }
      g.userData = saved;
      return g;
    }
    function collectPulses(obj) {
      if (!obj || !obj.userData || !Array.isArray(obj.userData.pulse)) return;
      for (let i = 0; i < obj.userData.pulse.length; i++) {
        if (obj.userData.pulse[i] && obj.userData.pulse[i].mat) pulses.push(obj.userData.pulse[i]);
      }
    }
    function applyScale(g, scale) {
      if (scale == null) return;
      if (typeof scale === 'number') g.scale.setScalar(scale);
      else g.scale.set(scale[0], scale[1], scale[2]);
    }
    function getProto(kind, factory, variant) {
      const key = kind + '|' + (variant == null ? '' : variant);
      let proto = protoCache.get(key);
      if (!proto) {
        if (typeof factory !== 'function') throw new Error('Lichtspiel.build: Asset fehlt: ' + kind);
        proto = variant == null ? factory() : factory(variant);
        applyProtoTextures(T, proto);
        collectPulses(proto);
        protoCache.set(key, proto);
      }
      return proto;
    }
    function place(factory, kind, x, z, yaw, opts) {
      opts = opts || {};
      const proto = getProto(kind, factory, opts.variant);
      const g = cloneProto(proto);
      g.position.set(x, opts.y != null ? opts.y : 0, z);
      g.rotation.y = yaw || 0;
      applyScale(g, opts.scale);
      root.add(g);
      if (opts.keep) keepGroups.push(g);
      return g;
    }
    // Live-Platzierung: ruft die Fabrik selbst auf (eigene Materialien und
    // eigene userData-Funktionen) und nimmt die Gruppe komplett vom Backen aus.
    function placeLive(factory, kind, x, z, yaw, opts) {
      opts = opts || {};
      if (typeof factory !== 'function') throw new Error('Lichtspiel.build: Asset fehlt: ' + kind);
      const g = opts.variant == null ? factory() : factory(opts.variant);
      applyProtoTextures(T, g);
      g.position.set(x, opts.y != null ? opts.y : 0, z);
      g.rotation.y = yaw || 0;
      applyScale(g, opts.scale);
      root.add(g);
      collectPulses(g);
      if (g.userData && typeof g.userData.update === 'function') liveUpdates.push(g.userData.update);
      // Live-Teile (userData.dynamic, z. B. die Filmrollen des Projektors) vom
      // statischen Rest trennen: Der Rest darf gebacken werden (spart Draw-
      // Calls), die bewegten Teile bleiben als kleine Gruppe mit derselben
      // Weltlage an der Wurzel. Die update-Funktion der Fabrik dreht die
      // Originalknoten weiter; sie hängen jetzt unter dieser Gruppe.
      const dyn = [];
      for (let i = 0; i < g.children.length; i++) {
        if (g.children[i].userData && g.children[i].userData.dynamic) dyn.push(g.children[i]);
      }
      if (dyn.length) {
        g.updateMatrixWorld(true);
        const live = new T.Group();
        live.name = (g.name || kind) + '_Live';
        live.position.copy(g.position);
        live.quaternion.copy(g.quaternion);
        live.scale.copy(g.scale);
        root.add(live);
        for (let i = 0; i < dyn.length; i++) live.add(dyn[i]); // lokale Lage bleibt erhalten
        live.updateMatrixWorld(true);
        mergeSubtreeByMaterial(T, live);
        keepGroups.push(live);
      } else {
        keepGroups.push(g);
      }
      return g;
    }

    // =========================================================================
    // 1 · Unterbau: 32 × 24 Bodenkacheln à 4 × 4 m (Lauffläche y = 0,20)
    // =========================================================================
    for (let i = 0; i < COLS; i++) {
      for (let j = 0; j < ROWS; j++) {
        const tx = -BOUNDS.maxX + TILE / 2 + i * TILE;
        const tz = -BOUNDS.maxZ + TILE / 2 + j * TILE;
        place(A.bodenkachel, 'bodenkachel', tx, tz, 0, { y: 0, variant: isDustTile(tx, tz) ? 'b' : 'a' });
      }
    }

    // =========================================================================
    // 2 · Studioaußenwände: 112 Module à 4 × 7 × 0,6 m lückenlos außen
    // =========================================================================
    // Quader mittig: Innenfläche auf der Kartengrenze → Mitte 0,3 m außerhalb.
    // Nord yaw 0 bei z = −48,3 · Süd π bei z = +48,3 · West +π/2 bei x = −64,3 ·
    // Ost −π/2 bei x = +64,3. Standfläche der Wand ist der Boden (y = 0,20).
    const EDGE_OFF = WALL_D / 2;
    for (let i = 0; i < COLS; i++) {
      const cx = BOUNDS.minX + TILE / 2 + i * TILE;
      place(A.studiowand, 'studiowand', cx, BOUNDS.minZ - EDGE_OFF, 0, { y: FLOOR_Y, variant: i % 2 === 0 ? 'a' : 'b' });
      solidBox(cx, BOUNDS.minZ - EDGE_OFF, 2, EDGE_OFF, WALL_TOP, { yaw: 0, wall: true, walk: false, outerWall: true });
      obstacleBox(cx, BOUNDS.minZ - EDGE_OFF, 0, 2, EDGE_OFF, 'outer-wall');
      place(A.studiowand, 'studiowand', cx, BOUNDS.maxZ + EDGE_OFF, Math.PI, { y: FLOOR_Y, variant: i % 2 === 0 ? 'b' : 'a' });
      solidBox(cx, BOUNDS.maxZ + EDGE_OFF, 2, EDGE_OFF, WALL_TOP, { yaw: Math.PI, wall: true, walk: false, outerWall: true });
      obstacleBox(cx, BOUNDS.maxZ + EDGE_OFF, Math.PI, 2, EDGE_OFF, 'outer-wall');
    }
    for (let j = 0; j < ROWS; j++) {
      const cz = BOUNDS.minZ + TILE / 2 + j * TILE;
      place(A.studiowand, 'studiowand', BOUNDS.minX - EDGE_OFF, cz, Math.PI / 2, { y: FLOOR_Y, variant: j % 2 === 0 ? 'a' : 'b' });
      solidBox(BOUNDS.minX - EDGE_OFF, cz, 2, EDGE_OFF, WALL_TOP, { yaw: Math.PI / 2, wall: true, walk: false, outerWall: true });
      obstacleBox(BOUNDS.minX - EDGE_OFF, cz, Math.PI / 2, 2, EDGE_OFF, 'outer-wall');
      place(A.studiowand, 'studiowand', BOUNDS.maxX + EDGE_OFF, cz, -Math.PI / 2, { y: FLOOR_Y, variant: j % 2 === 0 ? 'b' : 'a' });
      solidBox(BOUNDS.maxX + EDGE_OFF, cz, 2, EDGE_OFF, WALL_TOP, { yaw: -Math.PI / 2, wall: true, walk: false, outerWall: true });
      obstacleBox(BOUNDS.maxX + EDGE_OFF, cz, -Math.PI / 2, 2, EDGE_OFF, 'outer-wall');
    }

    // =========================================================================
    // 3 · Kulissenreihen (20 Segmente) und Durchgangsrahmen (4)
    // =========================================================================
    // Nordreihe z = −16: Bühnenseite (+Z des Modells) zeigt nach Norden (−z) →
    // yaw π; Straßenfassade (Variante a). Südreihe z = +16: Bühnenseite nach
    // Süden (+z) → yaw 0; Salonvertäfelung (Variante b). Die unbemalte
    // Rückseite zeigt jeweils in die Rückwandgasse.
    for (let r = 0; r < 2; r++) {
      const north = r === 0;
      const rz = north ? -SCENERY_Z : SCENERY_Z;
      const yaw = north ? Math.PI : 0;
      const variant = north ? 'a' : 'b';
      for (let k = 0; k < SCENERY_X.length; k++) {
        const sx = SCENERY_X[k];
        place(A.kulissenwand, 'kulissenwand', sx, rz, yaw, { y: FLOOR_Y, variant: variant });
        solidBox(sx, rz, SCENERY_HX, SCENERY_HZ, SCENERY_TOP, { yaw: yaw, wall: true, walk: false, scenery: true });
        obstacleBox(sx, rz, yaw, SCENERY_HX, SCENERY_HZ, 'scenery');
      }
      // Durchgangsrahmen als größere Varianten (Breite ×2 → 8 × 3,5 × 0,8,
      // lichtes Maß 6,8 m) in den Lücken x −16…−8 und +8…+16. Nord = Klappe
      // (Variante a), Süd = Vorhangsaum (b).
      for (let k = 0; k < FRAME_X.length; k++) {
        const fx = FRAME_X[k];
        const frame = place(A.durchgangsrahmen, 'durchgangsrahmen', fx, rz, yaw, { y: FLOOR_Y, variant: variant });
        frame.scale.set(2, 1, 1);
        // Nur die beiden Pfeiler blockieren; die Öffnung (|x_lokal| < 3,4 →
        // 2,95 m je Seite für den Spielerradius) bleibt frei.
        for (const s of [-1, 1]) {
          solidLocalBox(fx, rz, yaw, s * FRAME_POST_LOCAL, 0, FRAME_POST_HX, FRAME_HZ, FRAME_TOP, { wall: true, walk: false, passagePost: true });
          const p = localToWorldXZ(fx, rz, yaw, s * FRAME_POST_LOCAL, 0);
          obstacles.push({ x: p[0], z: p[1], r: 0.85, kind: 'passage-post' });
        }
      }
    }

    // =========================================================================
    // 4 · Spawn-Blenden bei x = ±50 (um 90° gedreht, Breite ×2) und Spawn-Anker
    // =========================================================================
    // Blende als größere Variante (Breite ×2 → 16 × 2,8 × 0,6): lokal Breite 16
    // entlang x → nach Drehung entlang z (z −8…+8), Tiefe 0,6 entlang x. West =
    // Kobalt (Kreis, Variante a), Ost = Mint (Raute, Variante b). Beide Enden
    // (|z| > 8) bleiben als Ausgänge frei.
    for (const side of [-1, 1]) {
      const sx = side * SCREEN_X;
      const variant = side < 0 ? 'a' : 'b';
      const yaw = side < 0 ? Math.PI / 2 : -Math.PI / 2;
      const screen = place(A.spawnblende, 'spawnblende', sx, 0, yaw, { y: FLOOR_Y, variant: variant });
      screen.scale.set(2, 1, 1);
      // Solid in lokalen Achsen: hx = halbe Blendenlänge (16 m → entlang z),
      // hz = halbe Blendendicke (0,6 m → entlang x).
      solidBox(sx, 0, SCREEN_HW, SCREEN_HD, SCREEN_TOP, { yaw: yaw, wall: true, walk: false, spawnScreen: true });
      obstacleBox(sx, 0, yaw, SCREEN_HW, SCREEN_HD, 'spawn-screen');
    }

    const spawns = SPAWN_DEFS.map(function (sp) { return { x: sp.x, z: sp.z, yaw: sp.yaw, team: sp.team }; });

    // =========================================================================
    // 5 · Requisitenstapel (8, in der Fläche ×2): niedrige Deckung mit den
    //     Kollisionsboxen des Modells
    // =========================================================================
    // Jeder Stapel liefert userData.colliderBoxes in lokalen Koordinaten
    // ({ center: [x, y, z], size: [b, h, t] }); daraus werden je drei Solids
    // (Oberkante = Boden + center.y + size.y/2) und Rover-Kreise. Die Klone
    // sind in x/z ×2 skaliert (4,8 × 1,3 × 2,8 m), die Boxen werden mit ×2
    // gerechnet (Höhen unverändert).
    const PROP_SCALE = 2;
    const requisiten = [];
    PROP_DEFS.forEach(function (def) {
      const proto = getProto('requisitenstapel', A.requisitenstapel, def.variant);
      const boxes = (proto.userData && proto.userData.colliderBoxes) || [];
      const g = proto.clone(true);
      g.position.set(def.x, FLOOR_Y, def.z);
      g.rotation.y = def.yaw;
      g.scale.set(PROP_SCALE, 1, PROP_SCALE);
      root.add(g);
      const gemessen = [];
      for (let b = 0; b < boxes.length; b++) {
        const box = boxes[b];
        const lx = box.center[0] * PROP_SCALE, ly = box.center[1], lz = box.center[2] * PROP_SCALE;
        const hx = (box.size[0] / 2) * PROP_SCALE, hy = box.size[1] / 2, hz = (box.size[2] / 2) * PROP_SCALE;
        const p = localToWorldXZ(def.x, def.z, def.yaw, lx, lz);
        const top = FLOOR_Y + ly + hy;
        solidBox(p[0], p[1], hx, hz, top, { yaw: def.yaw, cover: true, lowCover: true, propStack: true });
        obstacleBox(p[0], p[1], def.yaw, hx, hz, 'prop-stack');
        gemessen.push({ x: p[0], z: p[1], hx: hx, hz: hz, top: top });
      }
      requisiten.push({
        id: def.id, x: def.x, y: FLOOR_Y, z: def.z, yaw: def.yaw, variant: def.variant,
        boxen: gemessen, mesh: g,
      });
    });

    // =========================================================================
    // 6 · Landmarken: Regengiebel (Nord), Salonfächer (Süd), Hängeklappe (Mitte)
    // =========================================================================
    // Alle drei sind kollisionsfrei und verengen keine Laufwege. Regengiebel:
    // bemalte Seite +Z nach Süden (yaw 0), Rückseite bündig an der Nordwand
    // (z = −48,0 → Mitte −47,725). Salonfächer: Relief zeigt nach −Z, yaw 0,
    // Rückseite bündig an der Südwand (Mitte +47,725). Hängeklappe: das Modell
    // setzt seine Gruppe selbst auf (0, 4.8, 0); nicht verschieben.
    // Regengiebel und Salonfächer als größere Hero-Landmarken (Maßstab
    // 2,35 × 1,42 × 1,15 → 18,8 × 6,5 × 0,63 m; Rückseite bleibt bündig an der
    // Wand, Oberkante 6,73 unter der 7,20 m hohen Studiowand).
    const regengiebel = place(A.regengiebel, 'regengiebel', 0, RAIN_Z, 0, { y: FLOOR_Y, variant: 'a', keep: true });
    regengiebel.scale.set(LANDMARK_SCALE[0], LANDMARK_SCALE[1], LANDMARK_SCALE[2]);
    const salonfaecher = place(A.salonfaecher, 'salonfaecher', 0, FAN_Z, 0, { y: FLOOR_Y, variant: 'b', keep: true });
    salonfaecher.scale.set(LANDMARK_SCALE[0], LANDMARK_SCALE[1], LANDMARK_SCALE[2]);
    // Beide Modelle setzen selbst kein userData.collidable; als reine Kulisse ohne Laufkollision kennzeichnen.
    regengiebel.userData.collidable = false;
    salonfaecher.userData.collidable = false;
    const haengeklappe = A.haengeklappe('a');
    root.add(haengeklappe);
    keepGroups.push(haengeklappe);

    // =========================================================================
    // 7 · Kameraschienen-Abdrücke (32) entlang der Rückwandgasse, kollisionsfrei
    // =========================================================================
    // z = 0, x = −62…+62 im 4-m-Raster; die Endstücke (Variante b mit Endstrich)
    // sind so gedreht, dass der Endstrich außen bei x = ±63,96 liegt.
    for (let i = 0; i < TRACK_X.length; i++) {
      const mx = TRACK_X[i];
      const westEnd = i === 0, eastEnd = i === TRACK_X.length - 1;
      const variant = (westEnd || eastEnd) ? 'b' : 'a';
      const yaw = westEnd ? Math.PI : 0;
      place(A.schienenmarke, 'schienenmarke', mx, 0, yaw, { y: FLOOR_Y, variant: variant });
    }

    // =========================================================================
    // 8 · Atelierleuchten (4) über den Durchgangsrahmen (x = ±12, z = ±16)
    // =========================================================================
    // Ursprung = Mitte der Unterseite; y = 4,0 liegt 0,3 m über dem Rahmensturz
    // (Oberkante 3,70). Nord = gerippter Schirm (a), Süd = glatter Schirm (b).
    const lampGlowMats = [];
    for (let r = 0; r < 2; r++) {
      const north = r === 0;
      const variant = north ? 'a' : 'b';
      const proto = getProto('atelierleuchte', A.atelierleuchte, variant);
      let glow = null;
      proto.traverse(function (o) {
        if (!glow && o.isMesh && o.material && o.name === 'Elfenbein-Diffusor') {
          glow = o.material;
          glow.name = 'Atelierleuchtmittel';
        }
      });
      if (glow) lampGlowMats.push(glow);
      for (let k = 0; k < FRAME_X.length; k++) {
        place(A.atelierleuchte, 'atelierleuchte', FRAME_X[k], north ? -SCENERY_Z : SCENERY_Z, 0, { y: LAMP_Y, variant: variant });
      }
    }

    // =========================================================================
    // 8b · Set-Dressing (Ausbau 26.12.2026): 16 neue Modelle als 180°-Paare
    // =========================================================================
    // Jeder Aufruf dekoPaar(factory, kind, x, z, yaw, va, vb, s) stellt Variante
    // va bei (x, z, yaw) und Variante vb am punktgespiegelten Ort (−x, −z,
    // yaw + π) auf. Beide Hälften bekommen dieselbe Solid-Box (hx, hz, top über
    // Lauffläche; optional um lx/lz in Modellachsen verschoben – z. B. für die
    // vorstehende Kabelrolle) plus Rover-Kreise; dadurch bleibt die 180°-Punkt-
    // symmetrie auch dann erhalten, wenn die beiden Varianten leicht
    // unterschiedlich groß sind. Die Kollisionsmaße sind an den gemessenen
    // Modellgrenzen (Models/js/lichtspiel/*.js) ausgerichtet.
    const DEKO = {
      turm:    { hx: 0.98, hz: 0.98, top: 4.30 },                    // Scheinwerferturm 1,84 × 1,95 × 4,30
      projA:   { hx: 0.50, hz: 0.46, lz: 0.08, top: 1.95 },          // Projektor Tischgerät
      projB:   { hx: 0.50, hz: 0.46, lz: 0.08, top: 2.20 },          // Projektor Reisekoffer/Stativ
      dollyA:  { hx: 0.63, hz: 0.82, top: 2.05 },                    // Kameradolly
      dollyB:  { hx: 0.56, hz: 0.56, lz: 0.18, top: 2.16 },          // Kamera auf Stativ
      rollen:  { hx: 0.72, hz: 0.62, lz: 0.12, top: 0.64 },          // Filmrollen / Kiste
      stuhl:   { hx: 0.33, hz: 0.33, top: 1.26 },                    // Regiestuhl / Salonstuhl
      trommel: { hx: 0.56, hz: 0.78, lz: 0.24, top: 1.20 },          // Kabeltrommel samt Kabelrolle
      koffer:  { hx: 0.48, hz: 0.40, top: 1.45 },                    // Requisitenkoffer / Gepäckstapel
      kleider: { hx: 1.10, hz: 0.42, top: 2.03 },                    // Kleiderständer
      baum:    { hx: 1.10, hz: 0.32, lz: -0.18, top: 3.05 },         // Kulissenbaum
      schmink: { hx: 0.85, hz: 0.44, lz: 0.12, top: 2.06 },          // Schminktisch / Standspiegel
      plakat:  { hx: 0.55, hz: 0.46, lz: -0.15, top: 1.95 },         // Filmplakat-Staffelei
      klavier: { hx: 0.80, hz: 0.44, lz: 0.10, top: 1.68 },          // Salonflügel / verhülltes Klavier
    };
    function dekoSolidPaar(x, z, yaw, s) {
      const lx = s.lx || 0, lz = s.lz || 0;
      const top = FLOOR_Y + s.top;
      solidLocalBox(x, z, yaw, lx, lz, s.hx, s.hz, top, { decor: true });
      const p = localToWorldXZ(x, z, yaw, lx, lz);
      obstacleBox(p[0], p[1], yaw, s.hx, s.hz, 'decor');
      solidLocalBox(-x, -z, yaw + Math.PI, lx, lz, s.hx, s.hz, top, { decor: true });
      obstacleBox(-p[0], -p[1], yaw + Math.PI, s.hx, s.hz, 'decor');
    }
    function dekoPaar(factory, kind, x, z, yaw, va, vb, s) {
      place(factory, kind, x, z, yaw, { y: FLOOR_Y, variant: va });
      place(factory, kind, -x, -z, yaw + Math.PI, { y: FLOOR_Y, variant: vb });
      if (s) dekoSolidPaar(x, z, yaw, s);
    }
    function dekoLivePaar(factory, kind, x, z, yaw, variant, s) {
      placeLive(factory, kind, x, z, yaw, { y: FLOOR_Y, variant: variant });
      placeLive(factory, kind, -x, -z, yaw + Math.PI, { y: FLOOR_Y, variant: variant });
      if (s) dekoSolidPaar(x, z, yaw, s);
    }

    // A · Hero: Scheinwerfertürme. Vier stehen als Tor um die Hängeklappe und
    // zielen auf die Mitte; vier weitere flankieren die Landmarken (je Bühne
    // ein A-Turm mit geschlossener Klappe und ein B-Turm mit Linsenfeld).
    dekoPaar(A.scheinwerferturm, 'scheinwerferturm', -6.8, -5.6, 0.881, 'a', 'a', DEKO.turm);
    dekoPaar(A.scheinwerferturm, 'scheinwerferturm', 6.8, -5.6, -0.881, 'b', 'b', DEKO.turm);
    dekoPaar(A.scheinwerferturm, 'scheinwerferturm', -14.6, -42.6, 1.908, 'a', 'a', DEKO.turm);
    dekoPaar(A.scheinwerferturm, 'scheinwerferturm', 14.6, -42.6, -1.908, 'b', 'b', DEKO.turm);

    // B · Projektoren: ein Live-Paar (A, drehende Filmrollen) an der Gasse, ein
    // gebackenes B-Paar (Reisekoffer auf Stativ) an der Wand hinter den Pulten.
    dekoLivePaar(A.projektor, 'projektor', -9.4, 11.6, 2.45, 'a', DEKO.projA);
    dekoPaar(A.projektor, 'projektor', -17.8, -46.35, 0.22, 'b', 'b', DEKO.projB);

    // C · Südbühne „Salon & Garderobe“ (Twins an der Nordwand: Kulissenlager)
    dekoPaar(A.schminktisch, 'schminktisch', 15.6, 46.95, Math.PI, 'a', 'b', DEKO.schmink);
    dekoPaar(A.kleiderstaender, 'kleiderstaender', 20.8, 46.86, Math.PI + 0.08, 'a', 'b', DEKO.kleider);
    dekoPaar(A.requisitenkoffer, 'requisitenkoffer', 18.35, 45.05, Math.PI + 0.45, 'a', 'b', DEKO.koffer);
    dekoPaar(A.regiestuhl, 'regiestuhl', 16.9, 44.35, Math.PI - 0.5, 'b', 'a', DEKO.stuhl);
    dekoPaar(A.salonfluegel, 'salonfluegel', 19.5, 42.7, Math.PI + 0.12, 'a', 'b', DEKO.klavier);
    dekoPaar(A.kabeltrommel, 'kabeltrommel', 21.9, 44.0, Math.PI - 0.35, 'a', 'b', DEKO.trommel);

    // D · Werbeecke (Filmplakate, Requisiten, Kabel)
    dekoPaar(A.filmplakat, 'filmplakat', 27.6, 47.05, Math.PI, 'a', 'b', DEKO.plakat);
    dekoPaar(A.filmplakat, 'filmplakat', 34.2, 47.05, Math.PI, 'b', 'a', DEKO.plakat);
    dekoPaar(A.filmrollen, 'filmrollen', 25.8, 46.4, Math.PI + 0.25, 'a', 'b', DEKO.rollen);
    dekoPaar(A.requisitenkoffer, 'requisitenkoffer', 29.6, 45.5, Math.PI + 0.5, 'b', 'a', DEKO.koffer);
    dekoPaar(A.regiestuhl, 'regiestuhl', 31.3, 44.9, Math.PI + 0.9, 'a', 'b', DEKO.stuhl);
    dekoPaar(A.kabeltrommel, 'kabeltrommel', 32.6, 46.5, Math.PI - 0.2, 'b', 'a', DEKO.trommel);

    // E · Kameraecke
    dekoPaar(A.kameradolly, 'kameradolly', 36.6, 45.4, Math.PI - 1.2, 'a', 'b', DEKO.dollyA);
    dekoPaar(A.kameradolly, 'kameradolly', 39.9, 46.55, Math.PI + 0.35, 'b', 'a', DEKO.dollyB);
    dekoPaar(A.filmrollen, 'filmrollen', 39.2, 43.3, Math.PI - 0.6, 'b', 'a', DEKO.rollen);
    dekoPaar(A.regiestuhl, 'regiestuhl', 41.8, 45.6, Math.PI - 0.8, 'a', 'b', DEKO.stuhl);
    dekoPaar(A.kabeltrommel, 'kabeltrommel', 43.6, 46.9, Math.PI + 0.15, 'b', 'a', DEKO.trommel);

    // F · Kulissenecken an den Bühnenwänden
    dekoPaar(A.kulissenbaum, 'kulissenbaum', 49.3, 46.35, Math.PI - 0.2, 'a', 'b', DEKO.baum);
    dekoPaar(A.kulissenbaum, 'kulissenbaum', 51.9, 46.6, Math.PI - 0.05, 'b', 'a', DEKO.baum);
    dekoPaar(A.kulissenbaum, 'kulissenbaum', -47.6, 46.6, Math.PI + 0.3, 'a', 'b', DEKO.baum);

    // G · Kamerastandplätze auf den Bühnen (neben den Pulten, nicht im Weg)
    dekoPaar(A.kameradolly, 'kameradolly', 28.8, 40.4, Math.PI + 0.9, 'a', 'b', DEKO.dollyA);
    dekoPaar(A.regiestuhl, 'regiestuhl', 31.3, 39.2, Math.PI - 0.7, 'a', 'b', DEKO.stuhl);

    // H · Rückwandgasse: Kulissenlager an den Rückseiten der Kulissenreihen
    // (Nordwest-Ecke → Twin Südost, Südwest-Ecke → Twin Nordost)
    dekoPaar(A.kulissenbaum, 'kulissenbaum', -30.5, -14.55, 0.06, 'a', 'b', DEKO.baum);
    dekoPaar(A.kulissenbaum, 'kulissenbaum', -33.3, -14.62, -0.04, 'b', 'a', DEKO.baum);
    dekoPaar(A.kulissenbaum, 'kulissenbaum', -27.7, -14.5, 0.1, 'b', 'a', DEKO.baum);
    dekoPaar(A.kulissenbaum, 'kulissenbaum', -30.5, 14.55, Math.PI + 0.06, 'b', 'a', DEKO.baum);
    dekoPaar(A.kulissenbaum, 'kulissenbaum', -33.3, 14.62, Math.PI - 0.04, 'a', 'b', DEKO.baum);
    dekoPaar(A.kulissenbaum, 'kulissenbaum', -27.7, 14.5, Math.PI + 0.1, 'a', 'b', DEKO.baum);
    // Requisiten vor den Kulissenrückseiten
    dekoPaar(A.regiestuhl, 'regiestuhl', -25.3, 13.7, 0.4, 'a', 'b', DEKO.stuhl);
    dekoPaar(A.kabeltrommel, 'kabeltrommel', -24.1, 12.2, 1.2, 'a', 'b', DEKO.trommel);
    dekoPaar(A.requisitenkoffer, 'requisitenkoffer', -21.9, 12.6, 0.9, 'a', 'b', DEKO.koffer);
    dekoPaar(A.filmrollen, 'filmrollen', -19.6, 13.4, 2.6, 'a', 'b', DEKO.rollen);
    dekoPaar(A.filmrollen, 'filmrollen', -36.4, 14.1, Math.PI - 0.4, 'a', 'b', DEKO.rollen);
    dekoPaar(A.regiestuhl, 'regiestuhl', -34.2, 12.3, Math.PI + 0.7, 'a', 'b', DEKO.stuhl);
    dekoPaar(A.kabeltrommel, 'kabeltrommel', -39.0, 12.9, Math.PI + 0.5, 'a', 'b', DEKO.trommel);
    dekoPaar(A.requisitenkoffer, 'requisitenkoffer', -45.9, 12.4, Math.PI - 0.6, 'a', 'b', DEKO.koffer);
    dekoPaar(A.kulissenbaum, 'kulissenbaum', -42.0, 14.2, Math.PI - 0.25, 'a', 'b', DEKO.baum);
    dekoPaar(A.kulissenbaum, 'kulissenbaum', -44.9, 14.3, Math.PI + 0.08, 'b', 'a', DEKO.baum);
    dekoPaar(A.filmrollen, 'filmrollen', 17.4, 11.9, 0.6, 'a', 'b', DEKO.rollen);
    dekoPaar(A.regiestuhl, 'regiestuhl', 16.1, 10.0, -0.6, 'b', 'a', DEKO.stuhl);
    dekoPaar(A.kabeltrommel, 'kabeltrommel', 18.0, 9.3, -0.3, 'b', 'a', DEKO.trommel);

    // I · Außenwände der Seitengänge (westliche Hälfte mit Süden zuerst, dann
    // die nördliche Hälfte; Twins jeweils an der Ostwand). Abstand zum
    // Seitengang x = ±56 und zu den Spawn-Bereichen bleibt frei.
    dekoPaar(A.kulissenbaum, 'kulissenbaum', -63.2, 13.2, Math.PI / 2, 'a', 'b', DEKO.baum);
    // Kabeltrommel bei z = 15,6 statt 17,4: hält die Wand-Probe bei z = 18,0 frei.
    dekoPaar(A.kabeltrommel, 'kabeltrommel', -62.4, 15.6, Math.PI / 2 + 0.3, 'a', 'b', DEKO.trommel);
    dekoPaar(A.kulissenbaum, 'kulissenbaum', -62.6, 21.4, Math.PI / 2 - 0.1, 'b', 'a', DEKO.baum);
    dekoPaar(A.regiestuhl, 'regiestuhl', -61.9, 25.6, Math.PI / 2 + 0.4, 'b', 'a', DEKO.stuhl);
    // Baum bei z = 27,8 statt 29,8: hält die Pultlinie z = ±30 bis zur Wand frei.
    dekoPaar(A.kulissenbaum, 'kulissenbaum', -62.9, 27.8, Math.PI / 2 + 0.05, 'a', 'b', DEKO.baum);
    dekoPaar(A.requisitenkoffer, 'requisitenkoffer', -62.5, 33.6, Math.PI / 2 - 0.4, 'a', 'b', DEKO.koffer);
    dekoPaar(A.kabeltrommel, 'kabeltrommel', -62.3, 37.8, Math.PI / 2 + 1.1, 'b', 'a', DEKO.trommel);
    dekoPaar(A.kulissenbaum, 'kulissenbaum', -62.5, -11.6, Math.PI / 2, 'a', 'b', DEKO.baum);
    dekoPaar(A.requisitenkoffer, 'requisitenkoffer', -62.3, -19.2, Math.PI / 2 + 0.5, 'b', 'a', DEKO.koffer);
    dekoPaar(A.kabeltrommel, 'kabeltrommel', -62.4, -25.3, Math.PI / 2 - 0.4, 'b', 'a', DEKO.trommel);
    dekoPaar(A.regiestuhl, 'regiestuhl', -62.0, -31.4, Math.PI / 2 + 0.6, 'a', 'b', DEKO.stuhl);
    dekoPaar(A.kulissenbaum, 'kulissenbaum', -62.6, -36.6, Math.PI / 2 + 0.02, 'b', 'a', DEKO.baum);

    // J · Bodenbeläge (flach, kollisionsfrei): Läufer und Oval nur auf der
    // Süd-/Salonbühne; der Norden bleibt die regennasse Außenbühne.
    place(A.teppichlaeufer, 'teppichlaeufer', 0, 37.2, 0, { y: FLOOR_Y, variant: 'a' });
    place(A.teppichlaeufer, 'teppichlaeufer', 0, 44.6, 0, { y: FLOOR_Y, variant: 'b' });

    // K · Bühnenrampen: Süden Kugelleuchten (b), Norden Fußlichter (a)
    place(A.buehnenrampe, 'buehnenrampe', 0, FAN_Z - 0.68, Math.PI, { y: FLOOR_Y, variant: 'b' });
    place(A.buehnenrampe, 'buehnenrampe', 0, RAIN_Z + 0.68, 0, { y: FLOOR_Y, variant: 'a' });

    // L · Lichttraversen an den Bühnenwänden (Hängewerk bei y = 5,75)
    place(A.lichttraverse, 'lichttraverse', 16.5, 46.85, Math.PI, { y: 5.75, variant: 'a' });
    place(A.lichttraverse, 'lichttraverse', -16.5, 46.85, Math.PI, { y: 5.75, variant: 'b' });
    place(A.lichttraverse, 'lichttraverse', -16.5, -46.85, 0, { y: 5.75, variant: 'a' });
    place(A.lichttraverse, 'lichttraverse', 16.5, -46.85, 0, { y: 5.75, variant: 'b' });

    // M · Ferne: Silhouetten des Filmgeländes außerhalb der Mauer, im Dunst
    // [Variante, x, y, z, yaw, Maßstab]
    const FERN = [
      ['a', 0, -3, -118, 0, 1.2],
      ['b', -52, -3, -112, 0.35, 0.95],
      ['b', 58, -3, -110, -0.3, 1.05],
      ['b', 4, -3, 114, Math.PI, 1.15],
      ['a', 66, -3, 108, Math.PI - 0.45, 0.9],
      ['a', -62, -3, 106, Math.PI + 0.4, 0.85],
      ['b', -128, -3, 24, Math.PI / 2, 0.9],
      ['a', 128, -3, -26, -Math.PI / 2, 0.9],
    ];
    for (let i = 0; i < FERN.length; i++) {
      const f = FERN[i];
      place(A.fernsilhouette, 'fernsilhouette', f[1], f[3], f[4], { y: f[2], variant: f[0], scale: f[5] });
    }

    // =========================================================================
    // 9 · Lichtpulte (4): Bedienmarke, Gehäuse, Belichtungsanzeige
    // =========================================================================
    // Die drei zustandsbehafteten Modelle werden direkt (nicht geklont)
    // erzeugt, damit ihre userData-Funktionen (setProgress, setConsoleId,
    // setWert) erhalten bleiben; sie bleiben ungebacken. Die Gehäuse-Solids
    // blockieren (Oberkante 1,35), die Bedienmarken nicht.
    const pulte = [];
    const pultePunkte = [];
    PULTE_DEFS.forEach(function (def, index) {
      const kennung = def.id;
      const nord = def.buehne === 'nord';
      const yaw = nord ? 0 : Math.PI;
      const cx = def.x;
      const cz = def.z + (nord ? -CONSOLE_OFFSET : CONSOLE_OFFSET);

      // Bedienmarke (Ringradius 1,3 m, 2 cm hoch, kollisionsfrei) auf y = 0,20.
      const pad = A.belichtungsfeld(def.variante);
      pad.position.set(def.x, FLOOR_Y, def.z);
      pad.rotation.y = 0;
      root.add(pad);
      keepGroups.push(pad);
      pad.setProgress(0);

      // Lichtpult als größere Variante (Breite ×2 → 2,4 × 1,15 × 0,6),
      // Bedienseite +Z zur Marke, Kennung P01…P04.
      const consoleGroup = A.belichtungspult(def.variante);
      consoleGroup.position.set(cx, FLOOR_Y, cz);
      consoleGroup.rotation.y = yaw;
      consoleGroup.scale.set(2, 1, 1);
      consoleGroup.userData.setConsoleId(index + 1);
      root.add(consoleGroup);
      keepGroups.push(consoleGroup);
      // Pult kompaktieren: gleiche Materialien je Material zu EINEM Mesh
      // zusammenfassen (Gehäuse als ExtrudeGeometry bleibt einzeln, das
      // Pixel-InstancedMesh der Kennung bleibt unangetastet für setConsoleId).
      try { compactKeepGroup(T, consoleGroup, { minMeshes: 0, keepExtrude: true, noShadow: true }); }
      catch (e) { console.warn('[Lichtspiel] Pult-Kompaktierung übersprungen:', e); }
      solidBox(cx, cz, CONSOLE_HX, CONSOLE_HZ, CONSOLE_TOP, { yaw: yaw, wall: true, walk: false, console: true });
      obstacleBox(cx, cz, yaw, CONSOLE_HX, CONSOLE_HZ, 'console');

      // Belichtungsanzeige als größere Variante (Breite ×2 → 3,6 × 0,65 ×
      // 0,18) hoch über dem Pult, Vorderseite +Z zur Bedienmarke. Startzustand:
      // Kennung, kein laufendes Fenster.
      const display = A.belichtungsanzeige(def.anzeigeVariante);
      display.position.set(cx, DISPLAY_Y, cz);
      display.rotation.y = yaw;
      display.scale.set(2, 1, 1);
      display.userData.setWert({ kennung: kennung, blau: 0, mint: 0 });
      root.add(display);
      keepGroups.push(display);

      pulte.push({
        id: def.id, kennung: kennung, index: index,
        x: def.x, y: FLOOR_Y, z: def.z, r: PAD_R,
        haelfte: def.haelfte, buehne: def.buehne,
        pult: { x: cx, y: FLOOR_Y, z: cz, yaw: yaw, h: CONSOLE_H, top: CONSOLE_TOP, kennung: consoleGroup.userData.consoleId },
        anzeige: { x: cx, y: DISPLAY_Y, z: cz, yaw: yaw },
        fortschritt: 0,
        anzeigeWert: { kennung: kennung, blau: 0, mint: 0 },
        marke: pad, pultMesh: consoleGroup, anzeigeMesh: display,
      });
      pultePunkte.push({
        id: def.id, kennung: kennung, index: index,
        x: def.x, y: FLOOR_Y, z: def.z, r: PAD_R,
        haelfte: def.haelfte, buehne: def.buehne,
        pult: { x: cx, y: FLOOR_Y, z: cz, yaw: yaw, breite: CONSOLE_HX * 2, hoehe: CONSOLE_H, tiefe: CONSOLE_HZ * 2, kennung: kennung },
        anzeige: { x: cx, y: DISPLAY_Y, z: cz, yaw: yaw },
      });
    });

    function findPult(indexOrId) {
      let idx = -1;
      if (typeof indexOrId === 'number') idx = indexOrId;
      else {
        for (let i = 0; i < pulte.length; i++) {
          if (pulte[i].id === indexOrId || pulte[i].kennung === indexOrId) { idx = i; break; }
        }
      }
      if (!(idx >= 0 && idx < pulte.length)) return -1;
      return idx;
    }

    // Lokaler Bedienfortschritt der Marke (0…1) – nur Darstellung + Datenfeld.
    function setPultFortschritt(indexOrId, wert) {
      const idx = findPult(indexOrId);
      if (idx < 0) return -1;
      const progress = Number.isFinite(wert) ? Math.min(1, Math.max(0, wert)) : 0;
      pulte[idx].fortschritt = progress;
      if (pulte[idx].marke && typeof pulte[idx].marke.setProgress === 'function') pulte[idx].marke.setProgress(progress);
      return idx;
    }

    // Zustandsbild der Belichtungsanzeige ({kennung, blau, mint} in Restsekunden
    // 0…6) – nur Darstellung + Datenfeld.
    function setPultAnzeige(indexOrId, wert) {
      const idx = findPult(indexOrId);
      if (idx < 0) return -1;
      const w = wert || {};
      const kennung = w.kennung != null ? String(w.kennung) : pulte[idx].kennung;
      const blau = Number.isFinite(w.blau) ? w.blau : 0;
      const mint = Number.isFinite(w.mint) ? w.mint : 0;
      pulte[idx].anzeigeWert = { kennung: kennung, blau: blau, mint: mint };
      const d = pulte[idx].anzeigeMesh;
      if (d && d.userData && typeof d.userData.setWert === 'function') {
        d.userData.setWert({ kennung: kennung, blau: blau, mint: mint });
      }
      return idx;
    }

    // =========================================================================
    // 10 · Licht, Sockel, Backen, Himmel/Dunst, Rim
    // =========================================================================
    const lightHolder = new T.Group();
    lightHolder.name = 'Lichtspiel10_Lichter';
    root.add(lightHolder);
    keepGroups.push(lightHolder);

    // =========================================================================
    // 10a · CTF-Basen (Kobalt West, Mint Ost): Sockel, Flaggenständer, Teamlicht
    // =========================================================================
    // Selbstgebaut (keine Flaggen-Assets in lichtspiel): runder 3-m-Sockel
    // (0,25 m hoch, begehbar, STEP_UP = 0,5 m) + Stange + Tuch in Teamfarbe mit
    // Teamzeichen. Die Basen liegen im offenen Arenaraum 4 m vor der Blende
    // (Blende x = ±50, Flagge x = ±46): Sockelrand ±44,5…±47,5, also 2,5 m Luft
    // zur Blende und gut sichtbar aus dem Spielfeld — wie in nachtprobe/pulsader,
    // wo die Flaggen vor der Spawn-Zone stehen. Abstand zu den Spawn-Ankern
    // |x| = 54/58, z = ±3,6: 8,8 m bzw. 12,6 m > r = 2,2 m (kein Auto-Capture).
    // Die Kameraschienen-Abdrücke liegen im 4-m-Raster (x = ±44, ±48), also
    // nicht auf ±46.
    const flagPoleH = 3.1;
    function addFlagBase(def) {
      const grp = new T.Group();
      grp.name = 'Lichtspiel_Flagge_' + def.team;
      grp.position.set(def.x, FLOOR_Y, def.z);
      grp.rotation.y = def.yaw;
      const teamColor = new T.Color(def.color);

      // Sockel (rund, begehbar)
      const plinthMat = new T.MeshStandardMaterial({ color: 0x241f1c, roughness: 0.9, metalness: 0.1 });
      plinthMat.name = 'Lichtspiel_Flaggensockel_' + def.team;
      const plinth = new T.Mesh(new T.CylinderGeometry(CTF_PLINTH_R, CTF_PLINTH_R + 0.08, CTF_PLINTH_H, 32), plinthMat);
      plinth.position.y = CTF_PLINTH_H / 2;
      plinth.castShadow = true;
      plinth.receiveShadow = true;
      grp.add(plinth);

      // Teamfarbener Ring auf dem Sockelrand
      const ringMat = new T.MeshStandardMaterial({ color: teamColor, roughness: 0.5, metalness: 0.3, emissive: teamColor, emissiveIntensity: 0.35 });
      ringMat.name = 'Lichtspiel_Flaggenring_' + def.team;
      const ring = new T.Mesh(new T.TorusGeometry(CTF_PLINTH_R - 0.22, 0.06, 8, 40), ringMat);
      ring.rotation.x = -Math.PI / 2;
      ring.position.y = CTF_PLINTH_H + 0.01;
      grp.add(ring);

      root.add(grp);
      keepGroups.push(grp);

      // Dezentes Teamlicht markiert die Basis
      const light = new T.PointLight(teamColor, 7, 12, 2);
      light.name = 'Lichtspiel_Basenlicht_' + def.team;
      light.position.set(def.x, FLOOR_Y + 2.3, def.z);
      lightHolder.add(light);

      // Kollision: Sockel begehbar (cyl), Stange blockiert (walk: false)
      solids.push({
        shape: 'cyl', x: def.x, z: def.z, r: CTF_PLINTH_R, walkR: CTF_PLINTH_R,
        top: FLOOR_Y + CTF_PLINTH_H, far: CTF_PLINTH_R, podest: true, team: def.team,
      });
      obstacles.push({ x: def.x, z: def.z, r: CTF_PLINTH_R + 0.1, kind: 'flag-podest' });

      // CTF-Flaggenpunkt (y = Standfläche der Stange auf dem Sockel).
      flags.push({
        id: def.id,
        team: def.team,
        name: def.name,
        symbol: def.symbol,
        color: def.color,
        x: def.x,
        y: FLOOR_Y + CTF_PLINTH_H,
        z: def.z,
        footY: FLOOR_Y,
        r: CTF_FLAG_RADIUS,
        yaw: def.yaw,
        plinth: { x: def.x, z: def.z, hx: CTF_PLINTH_R, hz: CTF_PLINTH_R, top: FLOOR_Y + CTF_PLINTH_H },
      });
    }
    addFlagBase(FLAG_DEFS[0]);
    addFlagBase(FLAG_DEFS[1]);

    function addPoint(name, color, intensity, distance, x, y, z) {
      const light = new T.PointLight(color, intensity, distance, 2);
      light.name = name;
      light.position.set(x, y, z);
      lightHolder.add(light);
      return light;
    }
    // Fünf weiche Scheinwerfer: warmes Elfenbein über der Nordbühne (kühler,
    // weil Regen), weinrot getöntes Licht über der Südbühne, Sepia über der
    // Rückwandgasse und je ein Streiflicht auf die beiden Landmarken.
    const NORD_BASE = 15, SUED_BASE = 15, GASSE_BASE = 11, GIEBEL_BASE = 18, FAN_BASE = 16;
    const nordLight = addPoint('Lichtspiel_Nordbuehne_Licht', 0xffd9a8, NORD_BASE, 34, 0, 5.2, -31.0);
    const suedLight = addPoint('Lichtspiel_Suedbuehne_Licht', 0xffc4a4, SUED_BASE, 34, 0, 5.2, 31.0);
    const gasseLight = addPoint('Lichtspiel_Rueckwandgasse_Licht', 0xffe0b6, GASSE_BASE, 30, 0, 5.0, 0);
    const giebelLight = addPoint('Lichtspiel_Regengiebel_Licht', 0xffb066, GIEBEL_BASE, 22, 0, 4.4, -43.0);
    const fanLight = addPoint('Lichtspiel_Salonfächer_Licht', 0xffa98e, FAN_BASE, 22, 0, 4.4, 43.0);

    // Dunkle Sockelplatte unter dem Studio (Kulisse, ohne Kollision): gibt der
    // Lobby- und Übersichtskamera einen Grund statt Leere.
    const baseMat = new T.MeshStandardMaterial({ color: 0x1f1a19, roughness: 1.0, metalness: 0.0 });
    baseMat.name = 'Lichtspiel_Sockel';
    const base = new T.Mesh(new T.PlaneGeometry(320, 320), baseMat);
    base.name = 'Lichtspiel10_Sockel';
    base.rotation.x = -Math.PI / 2;
    base.position.y = -0.02;
    base.receiveShadow = true;
    base.userData.noBake = true;
    root.add(base);

    // -------------------------------------------------------------------------
    // 10b · Atmosphäre: Himmelsdome, Abendglut/Mond, Partikel, Bodennebel
    // -------------------------------------------------------------------------
    const atmosphere = { motes: null, rain: null, fog: [] };

    // Gemalter Dämmerhimmel als Kuppel (unbeleuchtet, ohne Nebel, ohne Tiefe)
    const skyTex = makeSkyTexture(T);
    if (skyTex) {
      const skyMat = new T.MeshBasicMaterial({ map: skyTex, side: T.BackSide, fog: false, depthWrite: false });
      skyMat.name = 'Lichtspiel_Himmel';
      const sky = new T.Mesh(new T.SphereGeometry(SKY_RADIUS, 48, 28, 0, Math.PI * 2, 0, Math.PI / 2 + 0.30), skyMat);
      sky.name = 'Lichtspiel10_Himmel';
      sky.position.set(0, 0, 0);
      sky.renderOrder = -1000;
      sky.frustumCulled = false;
      sky.castShadow = false;
      sky.receiveShadow = false;
      sky.userData.noBake = true;
      root.add(sky);
    }

    // Weiche Himmelslichter: Abendglut über dem Salon (Süden), blasser Mond im Nordosten
    function makeSkySprite(sx, sy, color, opacity, stops) {
      const cv = document.createElement('canvas');
      cv.width = 64;
      cv.height = 64;
      const c = cv.getContext('2d');
      if (!c) return null;
      const g = c.createRadialGradient(32, 32, 0, 32, 32, 32);
      for (let i = 0; i < stops.length; i++) g.addColorStop(stops[i][0], stops[i][1]);
      c.fillStyle = g;
      c.fillRect(0, 0, 64, 64);
      const tex = new T.CanvasTexture(cv);
      const mat = new T.SpriteMaterial({ map: tex, color: color, transparent: true, opacity: opacity, blending: T.AdditiveBlending, depthWrite: false, fog: false });
      mat.name = 'Lichtspiel_Himmelslicht';
      const sp = new T.Sprite(mat);
      sp.scale.set(sx, sy, 1);
      sp.userData.noBake = true;
      return sp;
    }
    const glutSprite = makeSkySprite(130, 56, 0xff8a55, 0.3, [[0, 'rgba(255,255,255,0.9)'], [0.45, 'rgba(255,255,255,0.35)'], [1, 'rgba(255,255,255,0)']]);
    if (glutSprite) {
      glutSprite.name = 'Lichtspiel10_Abendglut';
      glutSprite.position.set(-46, 20, 146);
      glutSprite.renderOrder = -900;
      root.add(glutSprite);
    }
    const moonSprite = makeSkySprite(12, 12, 0xd8dcf2, 0.6, [[0, 'rgba(255,255,255,1)'], [0.3, 'rgba(255,255,255,0.95)'], [0.36, 'rgba(255,255,255,0.35)'], [1, 'rgba(255,255,255,0)']]);
    if (moonSprite) {
      moonSprite.name = 'Lichtspiel10_Mond';
      moonSprite.position.set(72, 76, -124);
      moonSprite.renderOrder = -900;
      root.add(moonSprite);
    }

    // Partikel
    const dotTex = makeDotTexture(T);
    let pseed = 0x57a0b;
    function prnd() {
      pseed = (Math.imul(pseed, 1664525) + 1013904223) >>> 0;
      return pseed / 4294967296;
    }
    // Staubmot: warme Staubflocken im Atelierlicht, treiben langsam
    const MOTE_N = 160;
    {
      const pos = new Float32Array(MOTE_N * 3);
      const basePos = new Float32Array(MOTE_N * 3);
      const phase = new Float32Array(MOTE_N);
      for (let i = 0; i < MOTE_N; i++) {
        const x = (prnd() * 2 - 1) * 40;
        const y = FLOOR_Y + 0.4 + prnd() * 5.6;
        const z = (prnd() * 2 - 1) * 43;
        basePos[i * 3] = x; basePos[i * 3 + 1] = y; basePos[i * 3 + 2] = z;
        pos[i * 3] = x; pos[i * 3 + 1] = y; pos[i * 3 + 2] = z;
        phase[i] = prnd() * Math.PI * 2;
      }
      const geo = new T.BufferGeometry();
      geo.setAttribute('position', new T.BufferAttribute(pos, 3));
      const mat = new T.PointsMaterial({ map: dotTex, color: 0xffcf96, size: 0.09, sizeAttenuation: true, transparent: true, opacity: 0.42, depthWrite: false, blending: T.AdditiveBlending, fog: false });
      mat.name = 'Lichtspiel_Staubmot';
      const pts = new T.Points(geo, mat);
      pts.name = 'Lichtspiel10_Staubmot';
      pts.frustumCulled = false;
      pts.userData.noBake = true;
      root.add(pts);
      atmosphere.motes = { pts: pts, base: basePos, phase: phase, n: MOTE_N };
    }
    // Nieselregen über der Nordbühne (feine Tropfen, fallen und laufen oben wieder ein)
    const RAIN_N = 260;
    {
      const pos = new Float32Array(RAIN_N * 3);
      const speed = new Float32Array(RAIN_N);
      for (let i = 0; i < RAIN_N; i++) {
        pos[i * 3] = (prnd() * 2 - 1) * 44;
        pos[i * 3 + 1] = FLOOR_Y + prnd() * 6.8;
        pos[i * 3 + 2] = -46.8 + prnd() * 30;
        speed[i] = 5.2 + prnd() * 2.4;
      }
      const geo = new T.BufferGeometry();
      geo.setAttribute('position', new T.BufferAttribute(pos, 3));
      const mat = new T.PointsMaterial({ map: dotTex, color: 0xaeb8cc, size: 0.085, sizeAttenuation: true, transparent: true, opacity: 0.45, depthWrite: false });
      mat.name = 'Lichtspiel_Niesel';
      const pts = new T.Points(geo, mat);
      pts.name = 'Lichtspiel10_Nieselregen';
      pts.frustumCulled = false;
      pts.userData.noBake = true;
      root.add(pts);
      atmosphere.rain = { pts: pts, speed: speed, n: RAIN_N };
    }

    // Bodennebel über Bühnen und Gasse (GCAtmos.makeGroundFog, optional)
    if (window.GCAtmos && typeof window.GCAtmos.makeGroundFog === 'function') {
      try {
        const fogOpts = [
          { x: 0, z: -35, size: 48, color: 0x84685a, density: 0.6, layers: 3, yBase: FLOOR_Y + 0.55, heightSpread: 1.1 },
          { x: 0, z: 35, size: 48, color: 0x8f6d5e, density: 0.55, layers: 3, yBase: FLOOR_Y + 0.55, heightSpread: 1.1 },
          // Gasse: Breite 56 → größte Karte 70 × 70 m, Eckenradius 49,5 m. So
          // bleibt die Ebene von den Spawn-Sichtstrahlen (Kamerahöhe 3,2 m,
          // Kreuzung bei |x| ≈ 54,7) sicher frei, egal wie sie sich dreht.
          { x: 0, z: 0, size: 56, color: 0x77625c, density: 0.22, layers: 2, yBase: FLOOR_Y + 0.4, heightSpread: 0.9 },
        ];
        for (let i = 0; i < fogOpts.length; i++) {
          const fo = fogOpts[i];
          const ctl = window.GCAtmos.makeGroundFog(T, { size: fo.size, color: fo.color, density: fo.density, layers: fo.layers, yBase: fo.yBase, heightSpread: fo.heightSpread });
          ctl.group.name = 'Lichtspiel10_Bodennebel_' + i;
          ctl.group.position.set(fo.x, 0, fo.z);
          ctl.group.traverse(function (o) { o.userData.noBake = true; });
          root.add(ctl.group);
          atmosphere.fog.push(ctl);
        }
      } catch (e) { console.warn('[Lichtspiel] Bodennebel fehlgeschlagen:', e); }
    }

    scene.add(root);
    root.updateMatrixWorld(true);

    // Landmarken kompaktieren (gleiche Materialien teilen/zusammenfassen, nie
    // unter die Test-Mindestzahlen; kollisionsfrei, Kulisse). Hängeklappe:
    // graphite/ivory-Tauschflächen je Variante bleiben als Materialien, die
    // vielen Einzelbretter verschmelzen.
    try { compactKeepGroup(T, regengiebel, { minMeshes: 10 }); } catch (e) { console.warn('[Lichtspiel] Regengiebel-Kompaktierung übersprungen:', e); }
    try { compactKeepGroup(T, salonfaecher, { minMeshes: 6 }); } catch (e) { console.warn('[Lichtspiel] Salonfächer-Kompaktierung übersprungen:', e); }
    try { compactKeepGroup(T, haengeklappe, { minMeshes: 20 }); } catch (e) { console.warn('[Lichtspiel] Hängeklappen-Kompaktierung übersprungen:', e); }
    root.updateMatrixWorld(true);

    // Animierte / umschaltbare Gruppen vor dem Backen ausnehmen.
    for (let i = 0; i < keepGroups.length; i++) markNoBake(keepGroups[i]);

    // Pulsierende/animierte Materialien nie teilen oder in Farb-Batches ziehen
    // (pulses ändern emissiveIntensity, lampGlowMats werden pro Frame getaktet).
    const noShareMats = new Set();
    for (let i = 0; i < pulses.length; i++) if (pulses[i].mat) noShareMats.add(pulses[i].mat);
    for (let i = 0; i < lampGlowMats.length; i++) if (lampGlowMats[i]) noShareMats.add(lampGlowMats[i]);

    let baked = null;
    try {
      root.updateMatrixWorld(true);
      baked = bakeWorld(T, root, noShareMats);
    } catch (err) {
      baked = null;
      if (window.console) console.warn('[Lichtspiel] Statisches Backen übersprungen:', err);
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

    // Dämmerwelt: dunkle Rückfallfarbe hinter dem Dome, warmer Sepia-Dunst.
    try {
      scene.background = new T.Color(SKY_COLOR);
      scene.fog = new T.FogExp2(FOG_COLOR, FOG_DENSITY);
    } catch (_) { /* Hintergrund ist optional */ }

    // Rim-Light (warmes Elfenbein) für alle Standard-Materialien der Szene.
    if (window.GCAtmos) {
      try {
        window.GCAtmos.setRimColor(RIM.color, RIM.intensity, RIM.power, T);
        window.GCAtmos.applyRimToScene(scene);
        window.GCAtmos.autoAttach(scene, 2500);
      } catch (e) { console.warn('[Lichtspiel] Rim fehlgeschlagen:', e); }
    }

    // Alle Wege liegen auf einer Ebene: Lauffläche y = 0,20.
    function heightAt(x, z) { return FLOOR_Y; }

    // =========================================================================
    // 11 · Figuren (Spieler, Bot, Remotes): benennen + Kleinteil-Schatten aus
    // =========================================================================
    // Die Charakter-Halter entstehen in game.js (createFighter) NACH dem
    // Weltaufbau als unbenannte Gruppen direkt in der Szene. Dieser Nachlauf
    // (gedrosselt im update) benennt sie sprechend und schaltet den Schattenwurf
    // winziger Zier-Meshes ab (≤ 300 Dreiecke UND Diagonale ≤ 0,4 m: Knöpfe,
    // Schnallen, Riemen). Große Silhouette-Teile behalten ihren Schatten; die
    // Verschmelzung je Gelenk/Material macht GCOptimize schon beim Bau.
    const FIGUR_KLEIN_TRIS = 300;
    const FIGUR_KLEIN_DIAG = 0.4;
    function pflegeFigur(holder, label) {
      if (!holder) return;
      if (holder.name !== label) holder.name = label;
      holder.traverse(function (o) {
        if (!o.isMesh || o.isInstancedMesh || !o.castShadow) return;
        const geo = o.geometry;
        if (!geo || !geo.attributes || !geo.attributes.position) return;
        const tris = Math.round((geo.index ? geo.index.count : geo.attributes.position.count) / 3);
        if (tris > FIGUR_KLEIN_TRIS) return;
        if (!geo.boundingBox) geo.computeBoundingBox();
        const bb = geo.boundingBox;
        if (!bb) return;
        const e = o.matrixWorld.elements;
        const sc = Math.max(
          Math.hypot(e[0], e[1], e[2]),
          Math.hypot(e[4], e[5], e[6]),
          Math.hypot(e[8], e[9], e[10])
        );
        const diag = Math.hypot(bb.max.x - bb.min.x, bb.max.y - bb.min.y, bb.max.z - bb.min.z) * (sc || 1);
        if (diag > FIGUR_KLEIN_DIAG) return;
        o.castShadow = false;
      });
    }
    function figurenPflegen() {
      const G = window.MoonGame;
      if (!G) return;
      try {
        const p = G.player;
        if (p && p.holder) pflegeFigur(p.holder, 'Figur_Lokal_' + (p.charId || 'Spieler'));
        const b = G.bot;
        if (b && b.holder) pflegeFigur(b.holder, 'Figur_Bot_' + (b.charId || 'Bot'));
        const rem = G.remotes;
        if (rem && typeof rem.forEach === 'function') {
          rem.forEach(function (r, id) {
            if (r && r.holder) pflegeFigur(r.holder, 'Figur_Remote_' + id + '_' + (r.charId || 'Spieler'));
          });
        }
      } catch (e) { /* Figurenpflege ist optional */ }
    }

    let taktTimer = 0.6, bellTimer = 6.5, figurTimer = 0.35;
    function update(dt, elapsed) {
      const t = elapsed || 0;
      const d = dt > 0 && dt < 0.5 ? dt : 0.016;
      // Figuren nachführen (Halter kommen erst nach dem Weltaufbau dazu).
      figurTimer += d;
      if (figurTimer >= 1.0) { figurTimer = 0; figurenPflegen(); }
      // Scheinwerfer atmen sanft (unabhängig vom Pultzustand).
      nordLight.intensity = NORD_BASE + 1.4 * Math.sin(t * 1.15);
      suedLight.intensity = SUED_BASE + 1.4 * Math.sin(t * 0.95 + 1.7);
      gasseLight.intensity = GASSE_BASE + 1.0 * Math.sin(t * 1.35 + 3.2);
      giebelLight.intensity = GIEBEL_BASE + 1.6 * Math.sin(t * 0.8 + 0.6);
      fanLight.intensity = FAN_BASE + 1.4 * Math.sin(t * 0.9 + 2.4);
      // Atelierleuchtmittel glimmen leicht.
      for (let i = 0; i < lampGlowMats.length; i++) {
        lampGlowMats[i].emissiveIntensity = 0.42 + 0.10 * Math.sin(t * 1.6 + i * 1.3);
      }
      // Pulsierende Leuchtmaterialien der Set-Dressing-Modelle (Scheinwerfer,
      // Schminktische, Kerzen, Rampen, Traversen, Projektorlinsen, Appliken).
      for (let i = 0; i < pulses.length; i++) {
        const p = pulses[i];
        p.mat.emissiveIntensity = p.base + p.amp * Math.sin(t * p.speed + p.phase);
      }
      // Live-Gruppen: drehende Filmrollen der Projektoren.
      for (let i = 0; i < liveUpdates.length; i++) liveUpdates[i](t);
      // Staubmot treibt langsam, Niesel fällt und läuft oben wieder ein.
      const m = atmosphere.motes;
      if (m && m.pts.geometry && m.pts.geometry.attributes.position) {
        const arr = m.pts.geometry.attributes.position.array;
        for (let i = 0; i < m.n; i++) {
          const ph = m.phase[i];
          arr[i * 3] = m.base[i * 3] + 0.55 * Math.sin(t * 0.13 + ph * 1.7);
          arr[i * 3 + 1] = m.base[i * 3 + 1] + 0.4 * Math.sin(t * 0.27 + ph);
          arr[i * 3 + 2] = m.base[i * 3 + 2] + 0.45 * Math.cos(t * 0.11 + ph);
        }
        m.pts.geometry.attributes.position.needsUpdate = true;
      }
      const r = atmosphere.rain;
      if (r && r.pts.geometry && r.pts.geometry.attributes.position) {
        const arr = r.pts.geometry.attributes.position.array;
        const lo = FLOOR_Y + 0.05, hi = FLOOR_Y + 6.9, span = hi - lo;
        for (let i = 0; i < r.n; i++) {
          let y = arr[i * 3 + 1] - r.speed[i] * d;
          if (y < lo) y += span;
          arr[i * 3 + 1] = y;
          arr[i * 3] += 0.35 * d; // leichter Wind nach Osten
          if (arr[i * 3] > 44) arr[i * 3] -= 88;
        }
        r.pts.geometry.attributes.position.needsUpdate = true;
      }
      for (let i = 0; i < atmosphere.fog.length; i++) atmosphere.fog[i].update(d, t);
      // Dezenter Ambient: Projektortakt alle ~3,5 s, ferne Studioglocke alle ~18 s.
      taktTimer += d;
      if (taktTimer >= 3.5) {
        taktTimer = 0;
        try {
          if (window.GC && window.GC.Sound && typeof window.GC.Sound.play === 'function') window.GC.Sound.play('takt', 0.018);
        } catch (_) { /* Ambient ist optional */ }
      }
      bellTimer += d;
      if (bellTimer >= 18) {
        bellTimer = 0;
        try {
          if (window.GC && window.GC.Sound && typeof window.GC.Sound.play === 'function') window.GC.Sound.play('bell', 0.026);
        } catch (_) { /* Ambient ist optional */ }
      }
    }

    // CTF-Spielmodus: game.js aktiviert Capture the Flag, sobald die Karte
    // flags/flagPoints/ctf liefert (Punkte, Aufnehmen, Zurücktragen, 15-s-
    // Zuschauen und HUD laufen ohne Karten-Code).
    const ctf = {
      enabled: true,
      mode: 'ctf',
      teams: TEAM_DEFS.map(function (t) { return t.id; }),
      flags: flags,
      captureRadius: CTF_FLAG_RADIUS,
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
      // CTF-Flaggenpunkte (Kobalt West, Mint Ost) + Spielmodus-Anbindung.
      flags: flags,
      flagPoints: flags,
      ctf: ctf,
      // Vier Lichtpulte: pulte = volle Beschreibung mit Modell-Objekten,
      // pultePunkte = reine Daten, belichtungRegeln = Regelwerk der Doppelbelichtung.
      pulte: pulte,
      pultePunkte: pultePunkte,
      belichtungRegeln: BELICHTUNG_REGELN,
      setPultFortschritt: setPultFortschritt,
      setPultAnzeige: setPultAnzeige,
      requisiten: requisiten,
      // Karten-Kennung für Menü/Lobby (Level 10).
      id: MAP_ID,
      mapId: MAP_ID,
      name: LOBBY_ENTRY.subtitle,
      title: LOBBY_ENTRY.title,
      level: LEVEL,
      lobbyEntry: LOBBY_ENTRY,
    };
  }

  window.Lichtspiel = {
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
    PULTE_DEFS: PULTE_DEFS,
    TEAM_DEFS: TEAM_DEFS,
    FLAG_DEFS: FLAG_DEFS,
    CTF_FLAG_RADIUS: CTF_FLAG_RADIUS,
    PROP_DEFS: PROP_DEFS,
    BELICHTUNG_REGELN: BELICHTUNG_REGELN,
    TRACK_X: TRACK_X,
    RIM: RIM,
  };

  // Rim-Ton dieser Seite auf warmes Elfenbein setzen, sobald sie als Lichtspiel
  // lädt (?map=lichtspiel). Analog zu tiefbecken.js/faltbuch.js: lichtspiel.js
  // wird immer geladen, daher hier die URL-Prüfung; die Szene kommt aus game.js
  // (window.MoonGame.scene) und wird kurz gepollt.
  (function () {
    if (!/([?&])map=lichtspiel\b/i.test(location.search)) return;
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
