// Pegelwerk – Die Schleusenhalle – Level 18, Capture the Flag (CTF), URL
// ?map=pegelwerk – Karten-Builder.
//
// Vertrag wie Umgebung/freifahrt.js (window.Freifahrt.build) bzw.
// Umgebung/ruecklauf.js (window.Ruecklauf.build) und den CTF-Karten
// Umgebung/nachtprobe.js / Umgebung/pulsader.js:
//   window.Pegelwerk.build(T, scene, assets) -> {
//     group, items, obstacles, solids, ladders, playerRadius, update,
//     heightAt, bounds, spawns,
//     flags, flagPoints, ctf,                     (CTF: Petrol West, Koralle Ost)
//     druckpulte (alias pulte), pegelrohre (alias rohre),
//     rundenanzeigen (alias anzeigen),
//     setAnzeige, getAnzeige, setPegel, pegelAuswerten, pegelZuruecksetzen,
//     getPegel, disposeAnzeigen,
//     pegelwerkRegeln (alias wassergebotRegeln),
//     Baustein-Daten: hallenboden, hallenabschluesse, pumpenhaeuser,
//       ausgangsblenden, kammerwaende, laufstreifen, schleusenportale,
//       druckpulte, pegelrohre, rundenanzeigen, querkran, kranboecke,
//       wartungskisten, kammerschilde, kammern, spawnpunkte, teams, lichter,
//       flaggenstaende,
//     id, mapId, name, title, level, lobbyEntry
//   }
//
// CTF: Der Kampfmodus (Aufnehmen, Fallenlassen, Zurücktragen, Punkte, 15 s
// Zuschauen) steckt generisch in Umgebung/game.js und aktiviert sich, sobald
// build() flags/flagPoints/ctf liefert und die Spawns ein team-Feld tragen
// (die 8 Spawns in den Pumpenhäusern haben es). flags = flagPoints =
//   [{ id:'petrol', team:'petrol', name:'Petrol', symbol:'triangle',
//      color:'#007F86', x:−36, y:0, z:0, footY:0, r:2,2, yaw:+π/2,
//      plinth/podest { x:−36, z:0, hx:1,05, hz:1,05, top:0,18 } },
//    { id:'koralle', team:'koralle', name:'Koralle', symbol:'square',
//      color:'#FF795E', x:+36, y:0, z:0, footY:0, r:2,2, yaw:−π/2, … }]
// – die Basen liegen in den beiden Pumpenhäusern bei (∓36, 0), y = FLOOR_Y (0).
// ctf = { enabled:true, mode:'ctf', teams:['petrol','koralle'], flags,
// captureRadius:2,2 }. Die Flaggenständer (runder Sockel, Stange, wehendes
// Tuch, Teamlicht) baut der Builder selbst aus THREE-Grundkörpern (kein
// Asset-Baustein); sie liegen in der keepGroup Pegelwerk18_Flaggen und werden
// nicht gebacken, damit die Tücher in update() wehen können.
//
// Die Modus-Spiellogik des Wassergebots (8 Runden à 30 s Spielzeit + 5 s
// Auswertung = 4:40, 6 Druckmarken je Team, 0–4 Marken je Kammer und Team,
// Mehrheit in einer Kammer = 1 Punkt, Gleichstand in einer Kammer = kein
// Punkt, gegnerische Gebote erst in der Auswertung, 5 s Wiedereinstieg im
// eigenen Pumpenhaus, Gleichstand nach 8 Runden = unentschieden) steckt NICHT
// in game.js. Der Builder liefert die sechs Druckpulte (frisch aus der Fabrik,
// Moduldaten: Team, Seite, interactionRadius 1,6, bounds, Aktionen addMark /
// removeMark), die sechs Pegelrohre (frisch: showResult/clearResult als
// userData, Anzeige nur während der Auswertung), die zwei Rundenanzeigen
// (frisch: setState/dispose als userData), das Regelwerk als reine Daten
// (pegelwerkRegeln) und die vorhandenen Steuerfunktionen als Helfer:
// setAnzeige/getAnzeige, setPegel, pegelAuswerten, pegelZuruecksetzen,
// getPegel, disposeAnzeigen.
//
// Achsen: Konzept x → Spiel x, Konzept z → Spiel z, Konzept y → Spiel y.
// Nord = −z, Süd = +z, West = −x, Ost = +x. Halle 88 × 64 m:
// x −44…+44, z −32…+32, Szenenhöhe 10 m. Hallenboden durchgehend y = 0
// (Oberkante 0, Unterkante −0,4); keine Stufen, keine zweite Ebene.
// Höchste Landmarke: Querkran-Oberkante y = 9,0 (Unterkante 6,6).
// Die Geometrie ist an der Nord–Süd-Mittellinie x = 0 gespiegelt:
// (x, z) → (−x, z).
//
// Die 14 Bausteine liegen in Models/js/pegelwerk/ und kommen über das klassische
// Bündel Umgebung/assets/pegelwerk-assets.bundle.js als window.PEGELWERK_ASSETS
// (Ursprung unten mittig, y = 0 = Modellstandfläche; Ausnahmen: Hallenboden —
// Oberkante y = 0, Unterkante −0,4; Laufstreifen — Oberseite bündig y = 0,
// Dicke darunter; Rundenanzeige — Unterkante mittig, Fabrik dreht die Gruppe
// selbst um ∓90° (Leseseiten ±X); Pegelrohr — Anzeigen aus beiden Richtungen
// entlang der lokalen X-Achse lesbar; KammerSchild — mittig geankert,
// Leseflächen lokal ±Z, am Portal um 90° gedreht; Querkran — rein dekorativ,
// collidable false; Druckpult — Bedienseite lokal +Z, interactionRadius 1,6).
//
// Layout (Konzept/Level18-Pegelwerk-Die-Schleusenhalle-Konzept.md):
//   Boden      1 Hallenboden 88 × 0,4 × 64 (Oberkante y = 0), rein visuell.
//   Rand       76 Hallenabschluss-Felder (4 × 0,4 × 4): 22 Nord (z = −32),
//              22 Süd (z = +32), 16 West (x = −44), 16 Ost (x = +44).
//   Häuser     2 Pumpenhäuser 12 × 12 × 5 bei (∓36, 0): a West Petrol
//              #007F86 Dreieck, b Ost Koralle #FF795E Quadrat; 9 Modul-
//              Collider je Haus (2 Seitenwände, 4 Nord/Süd-Flanken, 2 Stürze
//              als Überkopf-Solids bottom 3,2 top 4,6, Dach bottom 4,6 top 5,0,
//              Dach begehbar/walk:true, Wand- und Sturz-Solids walk:false);
//              Ausgänge Nord/Süd bei z = ∓6 mit 4 m lichter Breite und 3,2 m
//              lichter Höhe; 4 Spawn-Anker je Haus → 8 Spawns a–d West /
//              e–h Ost: (∓38, ∓2), (∓38, ±2), (∓35, ∓2), (∓35, ±2).
//   Flaggen    2 CTF-Flaggenständer mittig in den Pumpenhäusern bei (∓36, 0),
//              y = 0: runder Sockel r 1,05 × 0,18 (begehbar, Solid), Stange
//              2,5 m + Knauf, Tuch 1,3 × 0,8 m in Teamfarbe mit Symbol
//              (West Petrol Dreieck, Ost Koralle Quadrat), Aufnahmeradius
//              2,2 m; Tuch weht in update(), Teamlicht über der Flagge.
//   Blenden    4 Ausgangsblenden 8 × 0,5 × 2,8 ohne Drehung bei (∓36, ±10,5);
//              seitlich umlaufbar (|x ∓ 36| > 4,45).
//   Wände      16 Kammerwand-Segmente 5,5 × 12 × 3,6 bei z = ±11, je 8 pro
//              Wandabschnitt: x = ±6,75, ±12,25, ±17,75, ±23,25. Der Quergang
//              x = −4…+4 bleibt frei (8 m), außerhalb der Wände x ±26.
//   Streifen  18 Laufstreifen 4 × 0,7 × 0,04 bündig y = 0 auf den drei
//              Routenachsen z = −22 / 0 / +22 bei x = ±28, ±21,5, ±11,5,
//              Varianten a Welle / b Ring / c Zahn; rein visuell.
//   Portale    6 Schleusenportale 1,4 × 11,2 × 5,5 bei (∓16, z) mit
//              z = −22 [a Welle], 0 [b Ring], +22 [c Zahn]; 10 m lichte
//              Durchgangsbreite (|z − z0| ≤ 5), Füße bei |z − z0| 5,0…5,6,
//              Balken unten 4,33 oben 5,5 (Überkopf-Solid); je 2 Fuß-Solids
//              (top 4,48) + 1 Balken-Solid.
//   Pulte      6 Druckpulte 1,6 × 1,2 × 1,45 bei (∓7, −22 | 0 | +22), West a
//              Petrol / Ost b Koralle, Bedienseite +Z, Bedienradius 1,6; auf
//              beiden Seiten des Pults bleiben (10 − 1,2) / 2 = 4,4 m frei.
//   Rohre      6 Pegelrohre 0,6 × 0,6 × 3,5 an der Außenseite der Portale
//              (x = ∓17,0 = Portalaußenfläche ∓16,7 + 0,3) bei z = z0 + 4,7
//              (Laufspurkante, neben dem Portalpfosten), a West/Petrol,
//              b Ost/Koralle; neutral bis zur Auswertung.
//   Anzeigen   2 Rundenanzeigen 4,2 × 0,25 × 1,4 über den Vorplätzen an der
//              Dachkante der Pumpenhäuser: (∓29,88, 5,05, 0), Leseseiten ±X.
//   Kran       1 Querkran 4 × 62 × 2,4 bei (0, 0, 0): Traverse entlang Z,
//              Unterkante 6,6, Oberkante 9,0, rein dekorativ (kein Solid);
//              2 Kranböcke 2,4 × 2,4 × 6,6 bei (0, ∓30), außerhalb aller
//              Laufwege (Laufbereiche z −27…−17 / −5…+5 / 17…27).
//   Kisten    12 Wartungskisten 2,8 × 1,4 × 1,2 bei x = ±11, je Kammer
//              3,8 m beidseits der Routenachse (z = z0 ± 3,8) → mittig bleiben
//              6,2 m frei; niedrige Deckung (top 1,2), begehbar (walk:true):
//              normaler Sprung auf die Kiste, von dort Boost-Sprung auf die
//              Kammerwand-Dächer (top 3,6, walk:true) bzw. weiter über die
//              Ausgangsblenden (top 2,8, walk:true) aufs Pumpenhaus-Dach (top 5,0).
//   Schilder   6 Kammer-Schilder 2,8 × 0,18 × 0,9 auf den Portalbalken
//              (y = 5,95 = 5,5 + 0,45), yaw 90°, Varianten a/b/c, aus beiden
//              Laufrichtungen (±X) lesbar; rein visuell.
(function (window) {
  'use strict';

  const BOUNDS = { minX: -44, maxX: 44, minZ: -32, maxZ: 32 };
  const MAP_ID = 'pegelwerk';
  const LEVEL = 18;
  const PLAYER_RADIUS = 0.45;
  const FLOOR_Y = 0;
  const HPI = Math.PI / 2;

  // Halle: 88 × 64 m Grundfläche, 10 m Szenenhöhe.
  const RAUM_BREITE = 88, RAUM_TIEFE = 64, RAUM_HOEHE = 10;

  // Wassergebot: 8 Runden à 30 s + 5 s Auswertung = 280 s (4:40); 6 Marken je
  // Team, 0 bis 4 Marken je Kammer und Team; 5 s Wiedereinstieg.
  const RUNDEN = 8;
  const RUNDE_SECONDS = 30;
  const AUSWERTUNG_SECONDS = 5;
  const MATCH_SECONDS = RUNDEN * (RUNDE_SECONDS + AUSWERTUNG_SECONDS);   // 280 s
  const MARKEN_PRO_TEAM = 6;
  const MARKEN_MIN = 0, MARKEN_MAX = 4;
  const TEAM_GROESSE = 4;
  const RESPAWN_SECONDS = 5;
  const PULT_RADIUS = 1.6;
  const PUNKTE_PRO_KAMMER = 1;

  // Drei Kammern: Welle (Norden, z = −22) a, Ring (Mitte, z = 0) b,
  // Zahn (Süden, z = +22) c; Laufbereich je 10 m breit (Achse ± 5 m).
  const BAHN_BREITE = 10, BAHN_HALB = 5;
  const KAMMER_DEFS = [
    { id: 'welle', name: 'Welle', label: 'WELLE', variant: 'a', index: 0, richtung: 'nord', z: -22 },
    { id: 'ring', name: 'Ring', label: 'RING', variant: 'b', index: 1, richtung: 'mitte', z: 0 },
    { id: 'zahn', name: 'Zahn', label: 'ZAHN', variant: 'c', index: 2, richtung: 'sued', z: 22 },
  ];

  // Pumpenhäuser 12 × 12 × 5 bei (∓36, 0), Varianten a West (Petrol) / b Ost (Koralle).
  const PUMPENHAUS_X = 36;
  const PUMPENHAUS_BREITE = 12, PUMPENHAUS_TIEFE = 12, PUMPENHAUS_HOEHE = 5;
  const PUMPENHAUS_DEFS = [
    { id: 'west', variant: 'a', team: 'petrol', teamName: 'Petrol', symbol: 'dreieck', color: '#007F86', x: -PUMPENHAUS_X, z: 0, yaw: 0 },
    { id: 'ost', variant: 'b', team: 'koralle', teamName: 'Koralle', symbol: 'quadrat', color: '#FF795E', x: PUMPENHAUS_X, z: 0, yaw: 0 },
  ];
  const SPAWN_MARKER = ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h'];

  // CTF: Flaggenständer mittig in den Pumpenhäusern (∓36, 0). Der Sockel ist
  // ein begehbarer runder Zylinder (r 1,05, 0,18 m hoch); das Tuch weht in der
  // x/y-Ebene (Schauseite ±Z) und ist aus beiden Ausgängen (Nord/Süd) lesbar.
  const FLAG_RADIUS = 2.2;                               // Aufnahme-/Interaktionsradius um den Sockel
  const FLAG_SOCKEL_R = 1.05, FLAG_SOCKEL_H = 0.18;      // Sockelradius, Sockelhöhe
  const FLAG_SOCKEL_TOP = FLOOR_Y + FLAG_SOCKEL_H;       // 0,18 = Sockeloberkante
  const FLAG_STANGE_H = 2.5;                             // Stangenhöhe über Sockeloberkante (top 2,68 < Dach 4,6)
  const FLAG_TUCH_B = 1.3, FLAG_TUCH_H = 0.8;            // Tuchbreite × Tuchhöhe
  // Feste CTF-Basen (Fuß des Flaggensockels): West = Petrol, Ost = Koralle.
  const FLAG_DEFS = [
    { id: 'petrol', team: 'petrol', name: 'Petrol', symbol: 'triangle', color: '#ff3b30', x: -PUMPENHAUS_X, z: 0, yaw: HPI },
    { id: 'koralle', team: 'koralle', name: 'Koralle', symbol: 'square', color: '#2f8cff', x: PUMPENHAUS_X, z: 0, yaw: -HPI },
  ];

  // Ausgangsblenden 8 × 0,5 × 2,8 ohne Drehung bei (∓36, ±10,5).
  const BLENDE_BREITE = 8, BLENDE_TIEFE = 0.5, BLENDE_HOEHE = 2.8;
  const BLENDE_HX = BLENDE_BREITE / 2, BLENDE_HZ = BLENDE_TIEFE / 2, BLENDE_Z = 10.5;
  const BLENDE_DEFS = [];
  for (const p of PUMPENHAUS_DEFS) {
    for (const sz of [-1, 1]) {
      BLENDE_DEFS.push({
        id: 'blende-' + p.id + '-' + (sz < 0 ? 'nord' : 'sued'),
        pumphaus: p.id, ausgang: sz < 0 ? 'nord' : 'sued',
        x: p.x, z: sz * BLENDE_Z, yaw: 0, variant: p.variant,
      });
    }
  }

  // Kammerwände 5,5 × 12 × 3,6 bei z = ±11: je 8 Segmente pro Wandabschnitt
  // (x = ±6,75, ±12,25, ±17,75, ±23,25); Quergang x = −4…+4 bleibt frei.
  const WAND_BREITE = 5.5, WAND_TIEFE = 12, WAND_HOEHE = 3.6;
  const WAND_HALB_X = WAND_BREITE / 2;                                  // 2,75
  const WAND_HALB_Z = WAND_TIEFE / 2;                                   // 6
  const WAND_Z = [-11, 11];
  const WAND_ABSCHNITTE = [-23.25, -17.75, -12.25, -6.75, 6.75, 12.25, 17.75, 23.25];
  const QUERGANG_X = [-4, 4];
  const KAMMERWAND_DEFS = [];
  WAND_Z.forEach(function (z0, wi) {
    const abschnitt = wi === 0 ? 'nord' : 'sued';
    WAND_ABSCHNITTE.forEach(function (x, i) {
      KAMMERWAND_DEFS.push({
        id: 'wand-' + abschnitt + '-' + (i + 1), abschnitt: abschnitt, index: i,
        seite: x < 0 ? 'west' : 'ost', x: x, z: z0, yaw: 0, variant: i % 2 ? 'b' : 'a',
      });
    });
  });

  // Laufstreifen 4 × 0,7 × 0,04, bündig y = 0, auf den Routenachsen bei
  // x = ±28 (Vorplatz), ±21,5 (Mitte) und ±11,5 (vor dem Portal zum Pult).
  const STREIFEN_BREITE = 4, STREIFEN_TIEFE = 0.7, STREIFEN_HOEHE = 0.04;
  const STREIFEN_X = [28, 21.5, 11.5];
  const LAUFSTREIFEN_DEFS = [];
  for (const k of KAMMER_DEFS) {
    for (const sx of [-1, 1]) {
      STREIFEN_X.forEach(function (ax, i) {
        LAUFSTREIFEN_DEFS.push({
          id: 'streifen-' + k.id + '-' + (sx < 0 ? 'west' : 'ost') + '-' + (i + 1),
          kammer: k.id, seite: sx < 0 ? 'west' : 'ost', index: i,
          x: sx * ax, z: k.z, yaw: 0, variant: k.variant,
        });
      });
    }
  }

  // Schleusenportale 1,4 × 11,2 × 5,5 bei (∓16, z der Kammer): Durchgang
  // entlang X, Füße bei |z lokal| 5,0…5,6, Balken unten 4,33 oben 5,5.
  const PORTAL_X = 16;
  const PORTAL_BREITE = 1.4, PORTAL_TIEFE = 11.2, PORTAL_HOEHE = 5.5;
  const PORTAL_FUSS_ABSTAND = 5.3, PORTAL_FUSS_HX = 0.7, PORTAL_FUSS_HZ = 0.3, PORTAL_FUSS_TOP = 4.48;
  const PORTAL_BALKEN_HX = 0.61, PORTAL_BALKEN_HZ = 5.6, PORTAL_BALKEN_UNTEN = 4.33, PORTAL_BALKEN_TOP = 5.5;
  const PORTAL_LICHTE_BREITE = 10, PORTAL_LICHTE_HOEHE = 4.33;
  const PORTAL_DEFS = [];
  for (const k of KAMMER_DEFS) {
    for (const sx of [-1, 1]) {
      PORTAL_DEFS.push({
        id: 'portal-' + k.id + '-' + (sx < 0 ? 'west' : 'ost'),
        kammer: k.id, kammerName: k.name, seite: sx < 0 ? 'west' : 'ost',
        x: sx * PORTAL_X, z: k.z, yaw: 0, variant: k.variant,
      });
    }
  }

  // Druckpulte 1,6 × 1,2 × 1,45 bei (∓7, z der Kammer), Bedienseite +Z
  // (unverschwenkt, 4,4 m frei auf beiden Seiten im 10-m-Laufbereich).
  const PULT_X = 7;
  const PULT_BREITE = 1.6, PULT_TIEFE = 1.2, PULT_HOEHE = 1.45;
  const PULT_HX = PULT_BREITE / 2, PULT_HZ = PULT_TIEFE / 2;
  const PULT_DEFS = [];
  for (const k of KAMMER_DEFS) {
    PULT_DEFS.push({ id: 'pult-' + k.id + '-west', kammer: k.id, kammerName: k.name, team: 'petrol', seite: 'west', x: -PULT_X, z: k.z, yaw: 0, variant: 'a' });
    PULT_DEFS.push({ id: 'pult-' + k.id + '-ost', kammer: k.id, kammerName: k.name, team: 'koralle', seite: 'ost', x: PULT_X, z: k.z, yaw: 0, variant: 'b' });
  }
  const PULT_FREI_SEITLICH = (BAHN_BREITE - PULT_TIEFE) / 2;            // 4,4 m

  // Pegelrohre 0,6 × 0,6 × 3,5 an der Außenseite der Portale: x = ∓17,0,
  // z = Kammerachse + 4,7 (Laufspurkante, neben dem +Z-Pfosten des Portals).
  const ROHR_BREITE = 0.6, ROHR_TIEFE = 0.6, ROHR_HOEHE = 3.5;
  const ROHR_HX = ROHR_BREITE / 2, ROHR_HZ = ROHR_TIEFE / 2;
  const ROHR_X = 17.0, ROHR_Z_OFFSET = 4.7;
  const ROHR_DEFS = [];
  for (const k of KAMMER_DEFS) {
    ROHR_DEFS.push({ id: 'rohr-' + k.id + '-west', kammer: k.id, team: 'petrol', seite: 'west', x: -ROHR_X, z: k.z + ROHR_Z_OFFSET, yaw: 0, variant: 'a' });
    ROHR_DEFS.push({ id: 'rohr-' + k.id + '-ost', kammer: k.id, team: 'koralle', seite: 'ost', x: ROHR_X, z: k.z + ROHR_Z_OFFSET, yaw: 0, variant: 'b' });
  }

  // Rundenanzeigen 4,2 × 0,25 × 1,4 über den Vorplätzen an der Dachkante der
  // Pumpenhäuser (x = ∓29,88, y = 5,05 = 0,05 über Dachoberkante 5,0).
  const ANZEIGE_BREITE = 4.2, ANZEIGE_TIEFE = 0.25, ANZEIGE_HOEHE = 1.4;
  const ANZEIGE_X = 29.88, ANZEIGE_Y = 5.05;
  const ANZEIGE_DEFS = [
    { id: 'anzeige-west', variant: 'a', seite: 'west', x: -ANZEIGE_X, y: ANZEIGE_Y, z: 0, yaw: -HPI },
    { id: 'anzeige-ost', variant: 'b', seite: 'ost', x: ANZEIGE_X, y: ANZEIGE_Y, z: 0, yaw: HPI },
  ];

  // Querkran 4 × 62 × 2,4 bei (0, 0, 0): Unterkante 6,6, Oberkante 9,0,
  // rein dekorativ. Zwei Kranböcke 2,4 × 2,4 × 6,6 bei (0, ∓30).
  const KRAN_BREITE = 4, KRAN_LAENGE = 62, KRAN_HOEHE = 2.4;
  const KRAN_UNTEN = 6.6, KRAN_OBEN = 9.0;
  const KRANBOCK_BREITE = 2.4, KRANBOCK_TIEFE = 2.4, KRANBOCK_HOEHE = 6.6;
  const KRANBOCK_HX = KRANBOCK_BREITE / 2, KRANBOCK_HZ = KRANBOCK_TIEFE / 2;
  const KRANBOCK_DEFS = [
    { id: 'kranbock-nord', seite: 'nord', x: 0, z: -30, yaw: 0, variant: 'a' },
    { id: 'kranbock-sued', seite: 'sued', x: 0, z: 30, yaw: 0, variant: 'b' },
  ];

  // Wartungskisten 2,8 × 1,4 × 1,2 bei x = ±11, z = Kammerachse ± 3,8
  // (mittig bleiben 2 · (3,8 − 0,7) = 6,2 m frei).
  const KISTE_BREITE = 2.8, KISTE_TIEFE = 1.4, KISTE_HOEHE = 1.2;
  const KISTE_HX = KISTE_BREITE / 2, KISTE_HZ = KISTE_TIEFE / 2;
  const KISTE_X = 11, KISTE_Z_OFFSET = 3.8;
  const KISTE_MITTE_FREI = 2 * (KISTE_Z_OFFSET - KISTE_HZ);             // 6,2 m
  const WARTUNGSKISTEN_DEFS = [];
  for (const k of KAMMER_DEFS) {
    for (const sx of [-1, 1]) {
      for (const sz of [-1, 1]) {
        WARTUNGSKISTEN_DEFS.push({
          id: 'kiste-' + k.id + '-' + (sx < 0 ? 'west' : 'ost') + '-' + (sz < 0 ? 'nord' : 'sued'),
          kammer: k.id, seite: sx < 0 ? 'west' : 'ost', richtung: sz < 0 ? 'nord' : 'sued',
          x: sx * KISTE_X, z: k.z + sz * KISTE_Z_OFFSET, yaw: 0, variant: sx < 0 ? 'a' : 'b',
        });
      }
    }
  }

  // Kammer-Schilder 2,8 × 0,18 × 0,9 auf den Portalbalken (y = 5,95),
  // um 90° gedreht → Leseflächen ±X (beide Laufrichtungen).
  const SCHILD_BREITE = 2.8, SCHILD_TIEFE = 0.18, SCHILD_HOEHE = 0.9;
  const SCHILD_X = 16, SCHILD_Y = PORTAL_BALKEN_TOP + SCHILD_HOEHE / 2;   // 5,95
  const SCHILD_DEFS = [];
  for (const k of KAMMER_DEFS) {
    for (const sx of [-1, 1]) {
      SCHILD_DEFS.push({
        id: 'schild-' + k.id + '-' + (sx < 0 ? 'west' : 'ost'),
        kammer: k.id, kammerName: k.name, seite: sx < 0 ? 'west' : 'ost',
        x: sx * SCHILD_X, y: SCHILD_Y, z: k.z, yaw: HPI, variant: k.variant,
      });
    }
  }

  // Hallenabschluss: 4 × 4 × 0,4 im 4-m-Raster auf dem 88 × 64-Rechteck:
  // 22 Nord/Süd, 16 West/Ost.
  const ABSCHLUSS_BREITE = 4, ABSCHLUSS_TIEFE = 0.4, ABSCHLUSS_HOEHE = 4;
  const ABSCHLUSS_HX = ABSCHLUSS_BREITE / 2, ABSCHLUSS_HZ = ABSCHLUSS_TIEFE / 2;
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

  // Hallenlicht der Schleusenhalle: kühles Nasslicht, warme Kranlaterne.
  const RIM = { color: 0xd6eef2, intensity: 0.28, power: 3.0 };
  const SKY_COLOR = 0x16272e;
  const FOG_DENSITY = 0.0026;

  // Punktlichter: beide Rundenanzeigen, Querkran, drei Kammern (Quergang),
  // beide Pumpenhäuser (Atmen in update).
  const LICHT_DEFS = [
    { name: 'Pegelwerk_Licht_Anzeige_West', color: 0xd9f3f0, base: 5, amp: 0.5, speed: 1.2, phase: 0.3, distance: 14, x: -28.6, y: 6.2, z: 0 },
    { name: 'Pegelwerk_Licht_Anzeige_Ost', color: 0xd9f3f0, base: 5, amp: 0.5, speed: 1.2, phase: 1.7, distance: 14, x: 28.6, y: 6.2, z: 0 },
    { name: 'Pegelwerk_Licht_Querkran', color: 0xffdd8c, base: 7, amp: 0.7, speed: 0.9, phase: 0.6, distance: 24, x: 0, y: 8.2, z: 0 },
    { name: 'Pegelwerk_Licht_Kammer_Welle', color: 0xc4ecf2, base: 6, amp: 0.5, speed: 1.0, phase: 0.9, distance: 20, x: 0, y: 5.2, z: -22 },
    { name: 'Pegelwerk_Licht_Kammer_Ring', color: 0xc4ecf2, base: 6, amp: 0.5, speed: 1.0, phase: 1.9, distance: 20, x: 0, y: 5.2, z: 0 },
    { name: 'Pegelwerk_Licht_Kammer_Zahn', color: 0xc4ecf2, base: 6, amp: 0.5, speed: 1.0, phase: 2.9, distance: 20, x: 0, y: 5.2, z: 22 },
    { name: 'Pegelwerk_Licht_Pumpenhaus_West', color: 0x7fe0e6, base: 5, amp: 0.5, speed: 0.8, phase: 0.4, distance: 18, x: -36, y: 3.6, z: 0 },
    { name: 'Pegelwerk_Licht_Pumpenhaus_Ost', color: 0xffb5a3, base: 5, amp: 0.5, speed: 0.8, phase: 2.2, distance: 18, x: 36, y: 3.6, z: 0 },
  ];

  // Lobby-/Menü-Eintrag (Level 18, Capture the Flag).
  const LOBBY_ENTRY = {
    id: MAP_ID,
    param: 'map=' + MAP_ID,
    level: LEVEL,
    title: 'Pegelwerk',
    subtitle: 'Die Schleusenhalle – Capture the Flag',
    mode: 'ctf',
    size: '88 × 64 m',
    spawns: 8,
    teams: 2,
    flags: 2,
    kammern: KAMMER_DEFS.length,
    pulte: PULT_DEFS.length,
    rohre: ROHR_DEFS.length,
    runden: RUNDEN,
    rundendauer: RUNDE_SECONDS,
    auswertung: AUSWERTUNG_SECONDS,
    spielzeit: MATCH_SECONDS,
    marken: MARKEN_PRO_TEAM,
    respawn: RESPAWN_SECONDS,
  };

  // Teams: West – Petrol #007F86 Dreieck (Spawns a–d), Ost – Koralle #FF795E Quadrat (e–h).
  const TEAM_DEFS = [
    { id: 'petrol', name: 'Petrol', symbol: 'dreieck', form: 'dreieck', color: '#007F86', seite: 'west', pumphaus: 'west', spawnMarker: ['a', 'b', 'c', 'd'] },
    { id: 'koralle', name: 'Koralle', symbol: 'quadrat', form: 'quadrat', color: '#FF795E', seite: 'ost', pumphaus: 'ost', spawnMarker: ['e', 'f', 'g', 'h'] },
  ];

  // Regelwerk des Wassergebots (nur Daten – die Spielsteuerung setzt sie um).
  const PEGELWERK_REGELN = {
    modus: 'wassergebot',
    titel: 'Wassergebot',
    teamGroesse: TEAM_GROESSE,                       // 4 gegen 4
    teams: TEAM_DEFS.map(function (t) {
      return { id: t.id, name: t.name, farbe: t.color, symbol: t.symbol, form: t.form, seite: t.seite, pumphaus: t.pumphaus, spawnMarker: t.spawnMarker.slice() };
    }),
    spielfeld: {
      breite: RAUM_BREITE,                           // 88
      tiefe: RAUM_TIEFE,                             // 64
      hoehe: RAUM_HOEHE,                             // 10 m Szenenhöhe
      hoehen: [FLOOR_Y],                             // begehbare Höhe 0 (alles ebenerdig)
      hoechsteBegehbare: FLOOR_Y,                    // 0
      hoechsteLandmarke: KRAN_OBEN,                  // 9,0 m (Querkran-Oberkante)
      spiegelsymmetrie: 'x = 0: (x, z) → (−x, z)',
    },
    kammern: KAMMER_DEFS.map(function (k) {
      return {
        id: k.id, name: k.name, label: k.label, variant: k.variant, index: k.index, richtung: k.richtung, z: k.z,
        laufbereich: { zMin: k.z - BAHN_HALB, zMax: k.z + BAHN_HALB },
        pultWest: { x: -PULT_X, z: k.z, team: 'petrol' }, pultOst: { x: PULT_X, z: k.z, team: 'koralle' },
      };
    }),
    runden: RUNDEN,                                  // 8
    rundenSekunden: RUNDE_SECONDS,                   // 30 s Spielzeit
    auswertungSekunden: AUSWERTUNG_SECONDS,          // 5 s Auswertung
    spielzeitSekunden: MATCH_SECONDS,                // 280 s = 4:40 min
    markenProTeam: MARKEN_PRO_TEAM,                  // 6
    markenProKammer: { min: MARKEN_MIN, max: MARKEN_MAX },   // 0 bis 4 je Kammer und Team
    markenZurueck: 'Zurückgenommene Marken stehen sofort wieder für die anderen Kammern zur Verfügung',
    markenBleiben: 'Gesetzte Marken bleiben bis zur Auswertung erhalten, auch wenn der Spieler ausscheidet',
    gegnerGebote: 'Die gegnerische Verteilung wird erst bei der Auswertung aufgedeckt',
    punkteProKammergewinn: PUNKTE_PRO_KAMMER,        // 1 Punkt je Kammer
    kammerGleichstand: 'kein Punkt',
    auswertung: 'Wer in einer Kammer mehr Marken setzt als das andere Team, bekommt einen Punkt; bei Gleichstand erhält dort niemand einen Punkt',
    spielende: 'Nach acht Runden gewinnt das Team mit mehr Punkten; bei Gleichstand endet das Match unentschieden',
    gleichstand: 'unentschieden',
    respawnSekunden: RESPAWN_SECONDS,                // 5 s
    respawnOrt: 'eigenes Pumpenhaus',
    pultBedienradius: PULT_RADIUS,                   // 1,6 m
    quergang: { xMin: QUERGANG_X[0], xMax: QUERGANG_X[1], breite: QUERGANG_X[1] - QUERGANG_X[0] },   // −4…+4, 8 m
    pults: PULT_DEFS.map(function (p) {
      return { id: p.id, kammer: p.kammer, team: p.team, seite: p.seite, x: p.x, z: p.z, variant: p.variant, bedienradius: PULT_RADIUS };
    }),
    rohre: ROHR_DEFS.map(function (r) {
      return { id: r.id, kammer: r.kammer, team: r.team, seite: r.seite, x: r.x, z: r.z, variant: r.variant };
    }),
  };

  // ---------------------------------------------------------------------------
  // Statisches Backen (wie freifahrt.js): je Material bündeln, Vertexfarben
  // und UVs bleiben erhalten, InstancedMesh bleibt erhalten. Nicht gebacken
  // werden Meshes mit userData.noBake – der Builder markiert vorher den ganzen
  // Teilbaum der keepGroups (Druckpulte, Pegelrohre, Rundenanzeigen, Lichter).
  // Unsichtbare Meshes werden übersprungen. Schlägt das Backen fehl, bleibt
  // der Baum stehen.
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
    merged.name = 'Pegelwerk18_Gebaeude';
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
      mesh.name = 'Pegelwerk_' + (b.material.name || (b.material.color ? b.material.color.getHexString() : 'Material'));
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

  // Hallenstimmung: kühles Nasslicht von oben, dunkler Boden, warme Füllung.
  function tuneLights(scene) {
    scene.traverse(function (o) {
      if (o.isHemisphereLight) {
        o.color.setHex(0x9fc4cf);
        o.groundColor.setHex(0x3d474b);
        o.intensity = 0.80;
      } else if (o.isDirectionalLight) {
        if (o.castShadow) { o.color.setHex(0xe6f4f7); o.intensity = 1.55; }
        else { o.color.setHex(0x7fa6bd); o.intensity = 0.40; }
      }
    });
  }

  // ---------------------------------------------------------------------------
  // Karten-Builder
  // ---------------------------------------------------------------------------
  function build(T, scene, A) {
    if (!T || !scene) throw new Error('Pegelwerk.build: THREE und scene werden benötigt.');
    if (!A || !A.hallenBoden || !A.hallenAbschluss || !A.pumpenHaus || !A.ausgangsBlende ||
        !A.kammerWand || !A.laufStreifen || !A.schleusenPortal || !A.druckPult ||
        !A.pegelRohr || !A.rundenAnzeige || !A.querKran || !A.kranBock ||
        !A.wartungsKiste || !A.kammerSchild) {
      throw new Error('Pegelwerk.build: window.PEGELWERK_ASSETS fehlt oder unvollständig (pegelwerk-assets.bundle.js noch nicht geladen?).');
    }

    try { tuneLights(scene); } catch (_) { /* Lichtstimmung ist optional */ }

    const root = new T.Group();
    root.name = 'Pegelwerk18_Welt';

    const solids = [];     // Bewegung/Schüsse: shape box/cyl (yaw, top, far, bei Überkopf bottom)
    const obstacles = [];  // Rover-Kollision: { x, z, r, kind }
    const items = [];      // keine enterPoints-Items; Steuerung über druckpulte/pegelrohre/rundenanzeigen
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
    // Runder Blocker/Standfläche (wie nachtprobe.js/pulsader.js): walk:false
    // blockiert in jeder Höhe, sonst begehbar bis s.top (walkR = r).
    function solidCyl(cx, cz, r, top, opts) {
      const s = Object.assign({ shape: 'cyl', x: cx, z: cz, r: r, walkR: r, top: top, far: r }, opts || {});
      if (s.walkR > s.far) s.far = s.walkR;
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
        if (typeof factory !== 'function') throw new Error('Pegelwerk.build: Asset fehlt: ' + kind);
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
      return g;
    }
    // Frische Instanz aus der Fabrik (nie geklont) für Gruppen mit eigenen
    // Funktionen oder Texturen: Druckpulte, Pegelrohre, Rundenanzeigen.
    function fresh(factory, kind, x, z, yaw, opts) {
      opts = opts || {};
      if (typeof factory !== 'function') throw new Error('Pegelwerk.build: Asset fehlt: ' + kind);
      const g = factory(opts.variant);
      g.position.set(x, opts.y != null ? opts.y : 0, z);
      g.rotation.y = yaw || 0;
      root.add(g);
      keepGroups.push(g);
      return g;
    }

    // =========================================================================
    // 1 · Hallenboden (88 × 0,4 × 64, Oberkante y = 0), rein visuell
    // =========================================================================
    const bodenMesh = place(A.hallenBoden, 'hallenBoden', 0, 0, 0, { y: FLOOR_Y, variant: 'a' });
    const hallenboden = {
      id: 'hallenboden', x: 0, y: FLOOR_Y, z: 0, variant: 'a',
      breite: BOUNDS.maxX - BOUNDS.minX, tiefe: BOUNDS.maxZ - BOUNDS.minZ, hoehe: 0.4,
      unten: -0.4, oben: FLOOR_Y,
      mesh: bodenMesh,
    };

    // =========================================================================
    // 2 · Hallenabschluss (76 Felder, 4 × 0,4 × 4) auf dem 88 × 64-Rechteck
    // =========================================================================
    const hallenabschluesse = [];
    for (const def of ABSCHLUSS_DEFS) {
      const mesh = place(A.hallenAbschluss, 'hallenAbschluss', def.x, def.z, def.yaw, { y: FLOOR_Y, variant: def.variant });
      const col = mesh.userData && mesh.userData.collider;
      const hx = col ? col.size[0] / 2 : ABSCHLUSS_HX;
      const hz = col ? col.size[2] / 2 : ABSCHLUSS_HZ;
      const top = col ? col.center[1] + col.size[1] / 2 : ABSCHLUSS_HOEHE;
      solidBox(def.x, def.z, hx, hz, top, {
        yaw: def.yaw, wall: true, walk: false, hallenabschluss: true, seite: def.seite, abschnitt: def.abschnitt, variant: def.variant,
      });
      obstacleBox(def.x, def.z, def.yaw, hx, hz, 'hallenabschluss');
      hallenabschluesse.push({
        id: def.id, seite: def.seite, index: def.abschnitt, x: def.x, y: FLOOR_Y, z: def.z, yaw: def.yaw, variant: def.variant,
        hx: hx, hz: hz, hoehe: top, oben: top, mesh: mesh,
      });
    }

    // =========================================================================
    // 3 · Pumpenhäuser (2) bei (∓36, 0): 9 Modul-Collider, Ausgänge Nord/Süd
    //     (4 m lichte Breite, 3,2 m lichte Höhe), 4 Spawn-Anker → 8 Spawns
    // =========================================================================
    const pumpenhaeuser = [];
    const spawnpunkte = [];
    for (const def of PUMPENHAUS_DEFS) {
      const mesh = place(A.pumpenHaus, 'pumpenHaus', def.x, def.z, def.yaw, { y: FLOOR_Y, variant: def.variant });
      const ud = mesh.userData || {};
      const teile = [];
      // Kollisionsquader aus den als solid markierten Modul-Meshes (userData.collider === true).
      mesh.traverse(function (o) {
        if (!o.isMesh || !o.userData || o.userData.collider !== true) return;
        const p = o.geometry && o.geometry.parameters;
        if (!p || p.width == null || p.height == null || p.depth == null) return;
        const cx = def.x + o.position.x, cz = def.z + o.position.z;
        const cy = FLOOR_Y + o.position.y;
        const bottom = cy - p.height / 2, top = cy + p.height / 2;
        const hx = p.width / 2, hz = p.depth / 2;
        const ueberkopf = bottom > 0.05;
        // Das Dach (bottom 4,6 / top 5,0) ist als Flachdach begehbar (supportAt);
        // Wände und Türstürze bleiben als Blocker nicht begehbar.
        const istDach = ueberkopf && /^dach$/i.test(o.name || '');
        const opts = {
          yaw: def.yaw, wall: true, walk: istDach,
          pumphaus: true, pumphausId: def.id, pumphausTeil: o.name,
        };
        if (ueberkopf) { opts.bottom = bottom; opts.ueberkopf = true; }
        solidBox(cx, cz, hx, hz, top, opts);
        if (!ueberkopf) obstacleBox(cx, cz, def.yaw, hx, hz, 'pumphaus');
        teile.push({ name: o.name, x: cx, y: cy, z: cz, hx: hx, hz: hz, bottom: bottom, top: top, ueberkopf: ueberkopf });
      });
      const ausgaenge = (ud.exitAnchors || []).map(function (name) {
        const o = mesh.getObjectByName(name);
        const nord = /nord/i.test(name);
        return {
          name: name, direction: nord ? 'Nord' : 'Sued',
          x: def.x + (o ? o.position.x : 0), y: FLOOR_Y + (o ? o.position.y : 0), z: def.z + (o ? o.position.z : 0),
          yaw: o ? o.rotation.y : (nord ? Math.PI : 0),
          clearWidth: o && o.userData ? o.userData.clearWidth : 4,
          clearHeight: o && o.userData ? o.userData.clearHeight : 3.2,
          breite: o && o.userData ? o.userData.clearWidth : 4,
          hoehe: o && o.userData ? o.userData.clearHeight : 3.2,
        };
      });
      const spawnAnchors = (ud.spawnAnchors || []).map(function (name, i) {
        const o = mesh.getObjectByName(name);
        const marker = SPAWN_MARKER[spawnpunkte.length] || String.fromCharCode(97 + spawnpunkte.length);
        const a = {
          name: name, marker: marker, index: i, team: def.team, pumphaus: def.id,
          x: def.x + (o ? o.position.x : 0), y: FLOOR_Y + (o ? o.position.y : 0), z: def.z + (o ? o.position.z : 0),
          yaw: o ? o.rotation.y : (def.id === 'west' ? HPI : -HPI),
        };
        spawnpunkte.push({
          marker: a.marker, index: spawnpunkte.length, team: a.team, pumphaus: a.pumphaus, name: a.name,
          x: a.x, y: a.y, z: a.z, yaw: a.yaw, spawnYaw: a.yaw,
        });
        return a;
      });
      const modulTeam = ud.team || {};
      pumpenhaeuser.push({
        id: def.id, variant: def.variant, team: def.team, teamName: def.teamName,
        symbol: def.symbol, color: def.color,
        moduleTeam: modulTeam.name || null, moduleSymbol: modulTeam.symbol || null, moduleColor: modulTeam.color || null,
        x: def.x, y: FLOOR_Y, z: def.z, yaw: def.yaw,
        breite: PUMPENHAUS_BREITE, tiefe: PUMPENHAUS_TIEFE, hoehe: PUMPENHAUS_HOEHE, oben: PUMPENHAUS_HOEHE,
        spawnAnchors: spawnAnchors,
        spawnMarker: spawnAnchors.map(function (a) { return a.marker; }),
        ausgaenge: ausgaenge,
        exitNames: ausgaenge.map(function (e) { return e.name; }),
        roofWalkable: true,
        teile: teile,
        mesh: mesh,
      });
    }

    // Spawnpunkte (a–d West/Petrol, e–h Ost/Koralle) aus den Spawn-Ankern.
    const spawns = spawnpunkte.map(function (s) { return { x: s.x, z: s.z, yaw: s.yaw, team: s.team }; });
    const teams = TEAM_DEFS.map(function (t) {
      const ph = pumpenhaeuser.find(function (p) { return p.id === t.pumphaus; });
      const marker = spawnpunkte.filter(function (s) { return s.team === t.id; }).map(function (s) { return s.marker; });
      return {
        id: t.id, name: t.name, symbol: t.symbol, form: t.form, color: t.color, seite: t.seite,
        pumphaus: t.pumphaus, pumphausX: ph ? ph.x : 0, spawnMarker: marker,
        spawnYaw: ph && ph.spawnAnchors[0] ? ph.spawnAnchors[0].yaw : 0,
      };
    });

    // =========================================================================
    // 3b · CTF-Flaggen (2): Sockel + Flaggenständer mittig in den Pumpenhäusern
    //      (∓36, 0). West Petrol (Dreieck #007F86), Ost Koralle (Quadrat
    //      #FF795E); Basisanker y = FLOOR_Y (0). Die Pumpenhäuser sind innen
    //      frei (x ±5,55, z ±5,55, lichte Höhe 4,6): Sockel r 1,05 und Stange
    //      (top 2,68) kollidieren weder mit den 9 Modul-Collidern noch mit den
    //      4 Spawn-Ankern (nächster Spawn 2,24 m > Aufnahmeradius 2,2 m).
    //      Selbstgebaut aus THREE-Grundkörpern (kein Asset-Baustein) und als
    //      keepGroup nicht gebacken, damit die Tücher in update() wehen.
    // =========================================================================
    const flags = [];              // zwei CTF-Flaggenpunkte (Petrol West, Koralle Ost)
    const flaggenstaende = [];     // Daten der beiden Flaggenständer (Test/Übersicht)
    const flagHolder = new T.Group();
    flagHolder.name = 'Pegelwerk18_Flaggen';
    root.add(flagHolder);
    keepGroups.push(flagHolder);

    function addFlag(def) {
      const dir = def.x < 0 ? 1 : -1;       // Tuch weht zur Hallenmitte (x = 0)
      const farbe = new T.Color(def.color);
      const g = new T.Group();
      g.name = 'Pegelwerk_Flagge_' + def.id;
      g.position.set(def.x, FLOOR_Y, def.z);
      flagHolder.add(g);

      // Sockel: runde Stahlplatte (r 1,05, 0,18 m hoch, begehbar: Stufe < 0,5).
      const sockelMat = new T.MeshStandardMaterial({ color: 0x33454c, roughness: 0.62, metalness: 0.45 });
      sockelMat.name = 'Pegelwerk_FlaggenSockel';
      const sockel = new T.Mesh(new T.CylinderGeometry(FLAG_SOCKEL_R, FLAG_SOCKEL_R + 0.08, FLAG_SOCKEL_H, 28), sockelMat);
      sockel.name = 'Sockel_' + def.id;
      sockel.position.y = FLAG_SOCKEL_H / 2;
      sockel.castShadow = true;
      sockel.receiveShadow = true;
      g.add(sockel);

      // Leuchtband in Teamfarbe um den Sockelrand (markiert die Basis).
      const bandMat = new T.MeshStandardMaterial({ color: farbe, emissive: farbe, emissiveIntensity: 0.55, roughness: 0.5, metalness: 0.1 });
      bandMat.name = 'Pegelwerk_FlaggenBand';
      const band = new T.Mesh(new T.CylinderGeometry(FLAG_SOCKEL_R + 0.05, FLAG_SOCKEL_R + 0.065, 0.06, 28), bandMat);
      band.name = 'Band_' + def.id;
      band.position.y = 0.11;
      g.add(band);

      // Dezentes Teamlicht über der Flagge (Grundlicht der Pumpenhäuser bleibt).
      const flagLight = new T.PointLight(farbe, 4, 8, 2);
      flagLight.name = 'Pegelwerk_Flaggenlicht_' + def.id;
      flagLight.position.set(def.x + dir * 1.3, 2.5, 0);
      flagHolder.add(flagLight);

      // Kollision: begehbarer Sockel (Zylinder, top 0,18) + Stange als Blocker
      // (walk:false, blockiert in jeder Höhe wie in nachtprobe.js).
      solidCyl(def.x, def.z, FLAG_SOCKEL_R, FLAG_SOCKEL_TOP, { plinth: true, team: def.team, walk: true });
      obstacles.push({ x: def.x, z: def.z, r: FLAG_SOCKEL_R, kind: 'plinth' });

      // CTF-Flaggenpunkt (Fuß des Sockels = def.x, FLOOR_Y, def.z).
      const sockelInfo = { x: def.x, z: def.z, hx: FLAG_SOCKEL_R, hz: FLAG_SOCKEL_R, top: FLAG_SOCKEL_TOP, r: FLAG_SOCKEL_R };
      flags.push({
        id: def.id,
        team: def.team,
        name: def.name,
        symbol: def.symbol,
        color: def.color,
        x: def.x,
        y: FLOOR_Y,      // Basisanker am Boden (Karten-Vorgabe); Sockeloberkante = plinth.top (0,18)
        z: def.z,
        footY: FLOOR_Y,  // Fuß des Flaggensockels
        r: FLAG_RADIUS,
        yaw: def.yaw,
        plinth: Object.assign({}, sockelInfo),
        podest: Object.assign({}, sockelInfo),
      });

      flaggenstaende.push({
        id: def.id, team: def.team, x: def.x, y: FLOOR_Y, z: def.z, yaw: def.yaw,
        sockelR: FLAG_SOCKEL_R, sockelH: FLAG_SOCKEL_H, sockelTop: FLAG_SOCKEL_TOP,
        group: g, licht: flagLight,
      });
    }
    addFlag(FLAG_DEFS[0]);
    addFlag(FLAG_DEFS[1]);

    // =========================================================================
    // 4 · Ausgangsblenden (4): 8 × 0,5 × 2,8 bei (∓36, ±10,5), ohne Drehung
    // =========================================================================
    const ausgangsblenden = [];
    for (const def of BLENDE_DEFS) {
      const mesh = place(A.ausgangsBlende, 'ausgangsBlende', def.x, def.z, def.yaw, { y: FLOOR_Y, variant: def.variant });
      solidBox(def.x, def.z, BLENDE_HX, BLENDE_HZ, BLENDE_HOEHE, {
        yaw: def.yaw, wall: true, walk: true, ausgangsblende: true, blendeId: def.id,
        pumphausId: def.pumphaus, ausgang: def.ausgang, variant: def.variant,
      });
      obstacleBox(def.x, def.z, def.yaw, BLENDE_HX, BLENDE_HZ, 'ausgangsblende');
      ausgangsblenden.push({
        id: def.id, pumphaus: def.pumphaus, ausgang: def.ausgang,
        x: def.x, y: FLOOR_Y, z: def.z, yaw: def.yaw, variant: def.variant,
        breite: BLENDE_BREITE, tiefe: BLENDE_TIEFE, hoehe: BLENDE_HOEHE, oben: BLENDE_HOEHE,
        xMin: def.x - BLENDE_HX, xMax: def.x + BLENDE_HX, zMin: def.z - BLENDE_HZ, zMax: def.z + BLENDE_HZ,
        mesh: mesh,
      });
    }

    // =========================================================================
    // 5 · Kammerwände (16): 5,5 × 12 × 3,6 bei z = ±11, je 8 Segmente pro
    //     Wandabschnitt, Quergang x = −4…+4 bleibt frei
    // =========================================================================
    const kammerwaende = [];
    for (const def of KAMMERWAND_DEFS) {
      const mesh = place(A.kammerWand, 'kammerWand', def.x, def.z, def.yaw, { y: FLOOR_Y, variant: def.variant });
      // Begehbare Wandoberseite (Dachfläche, y = 3,6): von der Nachbarkiste
      // aus per Doppelsprung (Boost) erreichbar – siehe Wartungskisten.
      solidBox(def.x, def.z, WAND_HALB_X, WAND_HALB_Z, WAND_HOEHE, {
        yaw: def.yaw, wall: true, walk: true, kammerwand: true, wandId: def.id,
        abschnitt: def.abschnitt, seite: def.seite, variant: def.variant,
      });
      obstacleBox(def.x, def.z, def.yaw, WAND_HALB_X, WAND_HALB_Z, 'kammerwand');
      kammerwaende.push({
        id: def.id, abschnitt: def.abschnitt, index: def.index, seite: def.seite,
        x: def.x, y: FLOOR_Y, z: def.z, yaw: def.yaw, variant: def.variant,
        breite: WAND_BREITE, tiefe: WAND_TIEFE, hoehe: WAND_HOEHE, oben: WAND_HOEHE,
        xMin: def.x - WAND_HALB_X, xMax: def.x + WAND_HALB_X, zMin: def.z - WAND_HALB_Z, zMax: def.z + WAND_HALB_Z,
        mesh: mesh,
      });
    }

    // =========================================================================
    // 6 · Laufstreifen (18): 4 × 0,7 × 0,04 bündig y = 0 auf den Routenachsen,
    //     Varianten a Welle / b Ring / c Zahn; rein visuell
    // =========================================================================
    const laufstreifen = [];
    for (const def of LAUFSTREIFEN_DEFS) {
      const mesh = place(A.laufStreifen, 'laufStreifen', def.x, def.z, def.yaw, { y: FLOOR_Y, variant: def.variant });
      laufstreifen.push({
        id: def.id, kammer: def.kammer, seite: def.seite, index: def.index,
        x: def.x, y: FLOOR_Y, z: def.z, yaw: def.yaw, variant: def.variant,
        breite: STREIFEN_BREITE, tiefe: STREIFEN_TIEFE, hoehe: STREIFEN_HOEHE, oben: FLOOR_Y, unten: -STREIFEN_HOEHE,
        name: mesh.name, kollision: false, mesh: mesh,
      });
    }

    // =========================================================================
    // 7 · Schleusenportale (6): 1,4 × 11,2 × 5,5 bei (∓16, −22 | 0 | +22),
    //     10 m lichte Breite, je 2 Fuß-Solids + 1 Balken-Solid (Überkopf)
    // =========================================================================
    const schleusenportale = [];
    for (const def of PORTAL_DEFS) {
      const mesh = place(A.schleusenPortal, 'schleusenPortal', def.x, def.z, def.yaw, { y: FLOOR_Y, variant: def.variant });
      const fusse = [];
      for (const s of [-1, 1]) {
        const p = localPoint(def.x, def.z, def.yaw, 0, s * PORTAL_FUSS_ABSTAND);
        const solid = solidBox(p.x, p.z, PORTAL_FUSS_HX, PORTAL_FUSS_HZ, PORTAL_FUSS_TOP, {
          yaw: def.yaw, wall: true, walk: false, portal: true, portalId: def.id,
          portalTeil: s < 0 ? 'fuss-a' : 'fuss-b', variant: def.variant,
        });
        obstacleBox(p.x, p.z, def.yaw, PORTAL_FUSS_HX, PORTAL_FUSS_HZ, 'portal');
        fusse.push({
          name: s < 0 ? 'fuss-a' : 'fuss-b', seite: s < 0 ? 'a' : 'b',
          x: p.x, z: p.z, halbX: PORTAL_FUSS_HX, halbZ: PORTAL_FUSS_HZ,
          oben: PORTAL_FUSS_TOP, solid: solid,
        });
      }
      const balkenSolid = solidBox(def.x, def.z, PORTAL_BALKEN_HX, PORTAL_BALKEN_HZ, PORTAL_BALKEN_TOP, {
        yaw: def.yaw, wall: true, walk: false, bottom: PORTAL_BALKEN_UNTEN,
        portal: true, portalId: def.id, portalTeil: 'balken', variant: def.variant,
      });
      schleusenportale.push({
        id: def.id, kammer: def.kammer, kammerName: def.kammerName, seite: def.seite,
        chamber: (mesh.userData && mesh.userData.chamber) || def.kammerName,
        variant: def.variant, x: def.x, y: FLOOR_Y, z: def.z, yaw: def.yaw,
        breite: PORTAL_BREITE, tiefe: PORTAL_TIEFE, hoehe: PORTAL_HOEHE, oben: PORTAL_HOEHE,
        lichteBreite: PORTAL_LICHTE_BREITE, lichteHoehe: PORTAL_LICHTE_HOEHE,
        fusse: fusse,
        balken: {
          x: def.x, y: PORTAL_BALKEN_UNTEN, z: def.z, unten: PORTAL_BALKEN_UNTEN, oben: PORTAL_BALKEN_TOP,
          halbX: PORTAL_BALKEN_HX, halbZ: PORTAL_BALKEN_HZ, solid: balkenSolid,
        },
        durchgang: {
          xMin: def.x - PORTAL_BALKEN_HX, xMax: def.x + PORTAL_BALKEN_HX,
          zMin: def.z - PORTAL_LICHTE_BREITE / 2, zMax: def.z + PORTAL_LICHTE_BREITE / 2,
          hoehe: PORTAL_LICHTE_HOEHE, breite: PORTAL_LICHTE_BREITE,
        },
        mesh: mesh,
      });
    }

    // =========================================================================
    // 8 · Druckpulte (6): 1,6 × 1,2 × 1,45 bei (∓7, −22 | 0 | +22), frisch aus
    //     der Fabrik: West a Petrol / Ost b Koralle, Bedienseite +Z, Radius 1,6
    // =========================================================================
    const druckpulte = [];
    const pultById = {};
    for (const def of PULT_DEFS) {
      const g = fresh(A.druckPult, 'druckPult', def.x, def.z, def.yaw, { y: FLOOR_Y, variant: def.variant });
      const ud = g.userData || {};
      const dim = ud.bounds || { width: PULT_BREITE, depth: PULT_TIEFE, height: PULT_HOEHE };
      const hx = dim.width / 2, hz = dim.depth / 2, top = dim.height;
      const radius = ud.interactionRadius || PULT_RADIUS;
      const solid = solidBox(def.x, def.z, hx, hz, top, {
        yaw: def.yaw, wall: true, walk: false, druckpult: true, pultId: def.id, kammer: def.kammer, variant: def.variant,
      });
      obstacleBox(def.x, def.z, def.yaw, hx, hz, 'druckpult');
      const aktionen = [];
      g.traverse(function (o) { if (o.userData && typeof o.userData.action === 'string' && aktionen.indexOf(o.userData.action) < 0) aktionen.push(o.userData.action); });
      const entry = {
        id: def.id, kammer: def.kammer, kammerName: def.kammerName, team: ud.team || def.team, seite: ud.side || def.seite,
        variant: ud.variant || def.variant, name: g.name,
        x: def.x, y: FLOOR_Y, z: def.z, yaw: def.yaw,
        breite: dim.width, tiefe: dim.depth, hoehe: dim.height, oben: top,
        interactionRadius: radius, interaktionsradius: radius, bedienRadius: radius,
        bedienseite: '+Z', aktionen: aktionen,
        solid: solid,
        kollision: { shape: 'box', hx: hx, hz: hz, top: top },
        mesh: g,
      };
      druckpulte.push(entry);
      pultById[def.id] = entry;
    }

    // =========================================================================
    // 9 · Pegelrohre (6): 0,6 × 0,6 × 3,5 an der Portalaußenseite (x = ∓17,0,
    //     z = Kammerachse + 4,7), frisch: neutral bis zur Auswertung
    // =========================================================================
    const pegelrohre = [];
    const rohrById = {};
    for (const def of ROHR_DEFS) {
      const g = fresh(A.pegelRohr, 'pegelRohr', def.x, def.z, def.yaw, { y: FLOOR_Y, variant: def.variant });
      const ud = g.userData || {};
      const solid = solidBox(def.x, def.z, ROHR_HX, ROHR_HZ, ROHR_HOEHE, {
        yaw: def.yaw, wall: true, walk: false, pegelrohr: true, rohrId: def.id, kammer: def.kammer, variant: def.variant,
      });
      obstacleBox(def.x, def.z, def.yaw, ROHR_HX, ROHR_HZ, 'pegelrohr');
      const entry = {
        id: def.id, kammer: def.kammer, team: ud.team || def.team, seite: def.seite, variant: def.variant, name: g.name,
        x: def.x, y: FLOOR_Y, z: def.z, yaw: def.yaw,
        breite: ROHR_BREITE, tiefe: ROHR_TIEFE, hoehe: ROHR_HOEHE, oben: ROHR_HOEHE,
        leserichtung: '±X', neutral: true,
        solid: solid,
        mesh: g,
        // Vorhandene Steuerfunktionen des Moduls (userData.showResult / clearResult).
        showResult: function (petrolBid, koralleBid) { g.userData.showResult(petrolBid, koralleBid); entry.neutral = false; return [petrolBid, koralleBid]; },
        clearResult: function () { g.userData.clearResult(); entry.neutral = true; },
      };
      pegelrohre.push(entry);
      rohrById[def.id] = entry;
    }

    // =========================================================================
    // 10 · Rundenanzeigen (2): 4,2 × 0,25 × 1,4 über den Vorplätzen an der
    //      Dachkante der Pumpenhäuser (∓29,88, 5,05, 0), Leseseiten ±X
    // =========================================================================
    const rundenanzeigen = [];
    for (const def of ANZEIGE_DEFS) {
      // Die Fabrik dreht die Gruppe selbst (West −90°, Ost +90°) – yaw gibt
      // dieselbe Drehung weiter, damit fresh() sie nicht überschreibt.
      const g = fresh(A.rundenAnzeige, 'rundenAnzeige', def.x, def.z, def.yaw, { y: def.y, variant: def.variant });
      const entry = {
        id: def.id, variant: def.variant, seite: def.seite, name: g.name,
        x: def.x, y: def.y, z: def.z, yaw: g.rotation.y,
        breite: ANZEIGE_BREITE, hoehe: ANZEIGE_HOEHE, tiefe: ANZEIGE_TIEFE,
        unten: def.y, oben: def.y + ANZEIGE_HOEHE, leseseite: 'beide (±X)',
        mesh: g,
        // Vorhandene Steuerfunktionen des Moduls (userData.setState / dispose).
        setState: function (snapshot) { g.userData.setState(snapshot || {}); return entry; },
        dispose: function () { g.userData.dispose(); },
      };
      rundenanzeigen.push(entry);
    }

    // --- Steuerhelfer um die vorhandenen Modulfunktionen ----------------------
    // Rundenanzeige: Snapshot wie createRundenAnzeige (phase 'play'|'evaluation',
    // round 1–8, secondsLeft, scores {petrol, koralle}, bids {welle, ring, zahn}
    // nur in der Auswertung). Teil-Updates ergänzen den letzten Stand.
    let anzeigeStand = {
      phase: 'play', round: 1, secondsLeft: RUNDE_SECONDS,
      scores: { petrol: 0, koralle: 0 }, bids: null,
    };
    function kopiereBids(bids) {
      if (bids == null) return null;
      const out = {};
      for (const k of KAMMER_DEFS) {
        const b = bids[k.id];
        if (b && typeof b === 'object') out[k.id] = { petrol: b.petrol, koralle: b.koralle };
      }
      return out;
    }
    function setAnzeige(opts) {
      opts = opts || {};
      if (opts.scores != null && typeof opts.scores !== 'object') {
        throw new TypeError('Pegelwerk.setAnzeige: scores muss ein Objekt sein.');
      }
      if (opts.phase != null && opts.phase !== 'play' && opts.phase !== 'evaluation') {
        throw new RangeError("Pegelwerk.setAnzeige: phase muss 'play' oder 'evaluation' sein.");
      }
      const next = {
        phase: opts.phase != null ? opts.phase : anzeigeStand.phase,
        round: opts.round != null ? opts.round : anzeigeStand.round,
        secondsLeft: opts.secondsLeft != null ? opts.secondsLeft : anzeigeStand.secondsLeft,
        scores: {
          petrol: opts.scores && opts.scores.petrol != null ? opts.scores.petrol : anzeigeStand.scores.petrol,
          koralle: opts.scores && opts.scores.koralle != null ? opts.scores.koralle : anzeigeStand.scores.koralle,
        },
        bids: opts.bids !== undefined ? kopiereBids(opts.bids) : anzeigeStand.bids,
      };
      for (const a of rundenanzeigen) a.mesh.userData.setState(next);
      anzeigeStand = next;
      return getAnzeige();
    }
    function getAnzeige() {
      return { phase: anzeigeStand.phase, round: anzeigeStand.round, secondsLeft: anzeigeStand.secondsLeft, scores: { petrol: anzeigeStand.scores.petrol, koralle: anzeigeStand.scores.koralle }, bids: kopiereBids(anzeigeStand.bids) };
    }
    function disposeAnzeigen() {
      for (const a of rundenanzeigen) a.mesh.userData.dispose();
    }

    // Pegelrohre: je Kammer zeigen beide Rohre (West = Petrol, Ost = Koralle)
    // das Gebot der eigenen Hallenseite und den Kammergewinner; neutral außerhalb
    // der Auswertung. pegelStand[kammer] = { petrol, koralle } oder null.
    const pegelStand = { welle: null, ring: null, zahn: null };
    function setPegel(kammerId, petrolBid, koralleBid) {
      const k = KAMMER_DEFS.find(function (c) { return c.id === kammerId; });
      if (!k) throw new RangeError('Pegelwerk.setPegel: unbekannte Kammer: ' + kammerId);
      // showResult prüft beide Gebote (Ganzzahlen 0…4) und wirft RangeError.
      for (const r of pegelrohre) if (r.kammer === kammerId) r.mesh.userData.showResult(petrolBid, koralleBid);
      pegelStand[kammerId] = { petrol: petrolBid, koralle: koralleBid };
      return getPegel();
    }
    function pegelZuruecksetzen(kammerId) {
      if (kammerId != null && !KAMMER_DEFS.some(function (c) { return c.id === kammerId; })) {
        throw new RangeError('Pegelwerk.pegelZuruecksetzen: unbekannte Kammer: ' + kammerId);
      }
      for (const r of pegelrohre) {
        if (kammerId != null && r.kammer !== kammerId) continue;
        r.mesh.userData.clearResult();
        r.neutral = true;
        pegelStand[r.kammer] = null;
      }
      return getPegel();
    }
    function pegelAuswerten(bids) {
      bids = bids || {};
      for (const k of KAMMER_DEFS) {
        const b = bids[k.id];
        if (b && b.petrol != null && b.koralle != null) setPegel(k.id, b.petrol, b.koralle);
        else pegelZuruecksetzen(k.id);
      }
      return getPegel();
    }
    function getPegel() {
      const out = {};
      for (const k of KAMMER_DEFS) {
        const s = pegelStand[k.id];
        let gewinner = null;
        if (s) gewinner = s.petrol > s.koralle ? 'petrol' : s.koralle > s.petrol ? 'koralle' : 'gleichstand';
        out[k.id] = { petrol: s ? s.petrol : null, koralle: s ? s.koralle : null, gewinner: gewinner, auswertung: !!s };
      }
      return out;
    }

    // =========================================================================
    // 11 · Querkran (1): 4 × 62 × 2,4 bei (0, 0, 0), Unterkante 6,6, Oberkante
    //      9,0 – rein dekorativ, kein Solid, nicht begehbar
    // =========================================================================
    const kranMesh = place(A.querKran, 'querKran', 0, 0, 0, { y: FLOOR_Y, variant: 'a' });
    const querkran = {
      id: 'querkran', x: 0, y: FLOOR_Y, z: 0, yaw: 0, variant: 'a',
      breite: KRAN_BREITE, laenge: KRAN_LAENGE, tiefe: KRAN_LAENGE, hoehe: KRAN_HOEHE,
      unten: KRAN_UNTEN, oben: KRAN_OBEN,
      dekorativ: true, kollision: false, begehbar: false,
      mesh: kranMesh,
    };

    // =========================================================================
    // 12 · Kranböcke (2): 2,4 × 2,4 × 6,6 bei (0, ∓30), außerhalb der Laufwege
    // =========================================================================
    const kranboecke = [];
    for (const def of KRANBOCK_DEFS) {
      const mesh = place(A.kranBock, 'kranBock', def.x, def.z, def.yaw, { y: FLOOR_Y, variant: def.variant });
      const solid = solidBox(def.x, def.z, KRANBOCK_HX, KRANBOCK_HZ, KRANBOCK_HOEHE, {
        yaw: def.yaw, wall: true, walk: false, kranbock: true, kranbockId: def.id, seite: def.seite, variant: def.variant,
      });
      obstacleBox(def.x, def.z, def.yaw, KRANBOCK_HX, KRANBOCK_HZ, 'kranbock');
      kranboecke.push({
        id: def.id, seite: def.seite, x: def.x, y: FLOOR_Y, z: def.z, yaw: def.yaw, variant: def.variant,
        breite: KRANBOCK_BREITE, tiefe: KRANBOCK_TIEFE, hoehe: KRANBOCK_HOEHE, oben: KRANBOCK_HOEHE,
        solid: solid, mesh: mesh,
      });
    }

    // =========================================================================
    // 13 · Wartungskisten (12): 2,8 × 1,4 × 1,2 bei x = ±11, z = Achse ± 3,8;
    //      niedrige Deckung, mittig bleiben 6,2 m frei
    // =========================================================================
    const wartungskisten = [];
    for (const def of WARTUNGSKISTEN_DEFS) {
      const mesh = place(A.wartungsKiste, 'wartungsKiste', def.x, def.z, def.yaw, { y: FLOOR_Y, variant: def.variant });
      // Begehbare Kiste (Deckel y = 1,2): normaler Sprung (Scheitel ≈ 1,12 m,
      // Landetoleranz 0,25 m) reicht zum Hochspringen; von hier per Boost auf
      // die Kammerwand-Dächer (y = 3,6).
      solidBox(def.x, def.z, KISTE_HX, KISTE_HZ, KISTE_HOEHE, {
        yaw: def.yaw, wall: true, walk: true, wartungskiste: true, kisteId: def.id,
        kammer: def.kammer, seite: def.seite, deckung: 'niedrig', variant: def.variant,
      });
      obstacleBox(def.x, def.z, def.yaw, KISTE_HX, KISTE_HZ, 'wartungskiste');
      wartungskisten.push({
        id: def.id, kammer: def.kammer, seite: def.seite, richtung: def.richtung,
        x: def.x, y: FLOOR_Y, z: def.z, yaw: def.yaw, variant: def.variant,
        breite: KISTE_BREITE, tiefe: KISTE_TIEFE, hoehe: KISTE_HOEHE, oben: KISTE_HOEHE,
        deckung: 'niedrig', art: 'niedrige Deckung', mesh: mesh,
      });
    }

    // =========================================================================
    // 14 · Kammer-Schilder (6): 2,8 × 0,18 × 0,9 auf den Portalbalken bei
    //      y = 5,95, yaw 90° → aus beiden Laufrichtungen (±X) lesbar
    // =========================================================================
    const kammerschilde = [];
    for (const def of SCHILD_DEFS) {
      const mesh = place(A.kammerSchild, 'kammerSchild', def.x, def.z, def.yaw, { y: def.y, variant: def.variant });
      kammerschilde.push({
        id: def.id, kammer: def.kammer, kammerName: def.kammerName, seite: def.seite, variant: def.variant,
        name: mesh.name, x: def.x, y: def.y, z: def.z, yaw: def.yaw,
        breite: SCHILD_BREITE, tiefe: SCHILD_TIEFE, hoehe: SCHILD_HOEHE,
        unten: def.y - SCHILD_HOEHE / 2, oben: def.y + SCHILD_HOEHE / 2,
        lesbar: 'beide (±X)', kollision: false, mesh: mesh,
      });
    }

    // =========================================================================
    // 14b · Set-Dressing (kollisionsfrei, x-spiegelsymmetrisch, Wege frei)
    // =========================================================================
    // Neue Deko-Assets aus pegelwerk-assets.bundle.js: Werkstatt-Cluster an den
    // Pumpenhäusern (Ventilräder, Druckkessel, Kabeltrommeln, Werkzeugwagen,
    // Poller), Kisten-/Kessel-Ecken auf den Vorplätzen, Rohrbögen, Pegellatten
    // an den Hallenwänden, Hängeleuchten (emissiv, keine neuen Lichter),
    // Kettenzüge unter dem Querkran (schwingend), Pfützen (InstancedMesh),
    // fallende Tropfen (Points) und niedriger Bodennebel. Keine neuen Solids,
    // Obstacles, PointLights oder Spawns; alles bleibt innerhalb der Halle
    // (|x| ≤ 43,8, |z| ≤ 31,8, y ≤ 9,0).
    function dekoSwap(v) { return v === 'a' ? 'b' : 'a'; }
    // Eintrag [x, z, yaw, variant, optionalY]; Partner ist die Spiegelung an
    // x = 0 (−x, z, −yaw, Variante getauscht).
    function dekoMir(list, factory, kind, opts) {
      if (typeof factory !== 'function') return;
      for (let i = 0; i < list.length; i++) {
        const e = list[i];
        const baseY = e[4] != null ? e[4] : (opts && opts.y != null ? opts.y : FLOOR_Y);
        place(factory, kind, e[0], e[1], e[2], { y: baseY, variant: e[3] });
        place(factory, kind, -e[0], e[1], -e[2], { y: baseY, variant: (opts && opts.sameVariant) ? e[3] : dekoSwap(e[3]) });
      }
    }
    function dekoRng(seed) {
      let s = seed >>> 0;
      return function () { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
    }

    // Ventilräder: Werkstatt-Ecken an den Pumpenhäusern und auf den Vorplätzen.
    const DEKO_VALVES = [
      [33.2, 8.4, 0, 'a'], [38.4, -8.5, 0, 'b'],
      [41.4, -19.4, 0, 'a'], [35.6, -27.6, 0, 'b'],
      [41.3, 19.4, 0, 'b'], [35.4, 27.4, 0, 'a'],
    ];
    dekoMir(DEKO_VALVES, A.ventilrad, 'ventilrad', { y: FLOOR_Y });

    // Druckkessel: an den Pumpenhaus-Ecken und in den Vorplatz-Clustern.
    const DEKO_TANKS = [
      [41.6, 8.6, 0, 'a'], [41.5, -8.5, 0, 'b'],
      [33.6, -19.8, 0.4, 'a'], [36.6, -24.2, 0, 'a'],
      [33.4, 19.8, 0.3, 'b'], [36.5, 24.4, 0, 'b'],
    ];
    dekoMir(DEKO_TANKS, A.druckbehaelter, 'druckbehaelter', { y: FLOOR_Y });

    // Rohrbögen (liegende Knie) auf den Vorplätzen.
    const DEKO_BENDS = [
      [41.0, -22.8, 0.5, 'a'], [41.0, 22.9, -0.6, 'a'],
    ];
    dekoMir(DEKO_BENDS, A.rohrbogen, 'rohrbogen', { y: FLOOR_Y, sameVariant: true });

    // Kabeltrommeln.
    const DEKO_DRUMS = [
      [38.6, 9.05, 0.25, 'b'], [32.6, -9.0, -0.3, 'a'],
      [36.4, -19.2, 0.2, 'b'], [42.0, -26.4, -0.4, 'a'],
      [36.2, 19.2, 0.15, 'a'], [41.9, 26.2, 0.3, 'b'],
    ];
    dekoMir(DEKO_DRUMS, A.kabeltrommel, 'kabeltrommel', { y: FLOOR_Y });

    // Werkzeugwagen.
    const DEKO_CARTS = [
      [35.9, 9.0, 0.12, 'a'], [35.4, -8.9, -3.0, 'b'],
      [38.8, -19.6, -0.35, 'b'], [38.6, 19.5, 0.3, 'a'],
    ];
    dekoMir(DEKO_CARTS, A.werkzeugwagen, 'werkzeugwagen', { y: FLOOR_Y });

    // Kistenstapel in den Vorplatz-Ecken.
    const DEKO_STACKS = [
      [39.6, -29.6, 0.08, 'a'], [32.6, -26.0, -0.2, 'a'],
      [39.5, 29.7, -0.06, 'a'], [32.4, 25.8, 0.15, 'a'],
    ];
    dekoMir(DEKO_STACKS, A.kistenstapel, 'kistenstapel', { y: FLOOR_Y, sameVariant: true });

    // Festmachpoller an Pumpenhäusern, Clustern und Nord-/Südwand.
    const DEKO_POLLERS = [
      [31.3, 7.1, 0, 'a'], [31.3, -7.1, 0, 'b'],
      [37.4, -21.6, 0, 'b'], [37.4, 21.6, 0, 'a'],
      [10.0, -30.9, 0, 'a'], [23.0, -30.9, 0, 'b'], [3.4, -30.4, 0, 'a'],
      [10.0, 30.9, 0, 'b'], [23.0, 30.9, 0, 'a'], [3.4, 30.4, 0, 'b'],
    ];
    dekoMir(DEKO_POLLERS, A.poller, 'poller', { y: FLOOR_Y, sameVariant: true });

    // Pegellatten an Nord-, Süd-, West- und Ostwand.
    const DEKO_GAUGES = [
      [6.5, -31.66, 0, 'a'], [13.5, -31.66, 0, 'b'], [20.5, -31.66, 0, 'a'], [26.5, -31.66, 0, 'b'],
      [6.5, 31.66, Math.PI, 'b'], [13.5, 31.66, Math.PI, 'a'], [20.5, 31.66, Math.PI, 'b'], [26.5, 31.66, Math.PI, 'a'],
      [-43.66, -20.0, Math.PI / 2, 'a'], [-43.66, 20.0, Math.PI / 2, 'b'],
    ];
    dekoMir(DEKO_GAUGES, A.peilLatte, 'peilLatte', { y: FLOOR_Y });

    // Hängeleuchten (nur emissive Leuchtmittel, Aufhängung y = 8,95 ≤ 9,0).
    const DEKO_LAMPS = [
      [3.3, -22, 0, 'a', 8.95], [3.3, -11, 0, 'b', 8.95], [3.3, 0, 0, 'a', 8.95],
      [3.3, 11, 0, 'b', 8.95], [3.3, 22, 0, 'a', 8.95],
      [11.0, -22, 0, 'b', 8.95], [11.0, 22, 0, 'b', 8.95],
      [21.5, -22, 0, 'a', 8.95], [21.5, 22, 0, 'a', 8.95],
      [33.0, -22, 0, 'b', 8.95], [33.0, 22, 0, 'a', 8.95],
    ];
    dekoMir(DEKO_LAMPS, A.haengeLaterne, 'haengeLaterne', { y: 8.95 });

    // --- Dynamische / instanziierte Deko: eigene Gruppe bleibt ungebacken ---------
    const deko = new T.Group();
    deko.name = 'Pegelwerk18_Deko';
    root.add(deko);
    keepGroups.push(deko);

    // Kettenzüge unter dem Querkran (x = 0, Unterkante 6,6): schwingen sanft.
    const kettenzuege = [];
    if (typeof A.kettenzug === 'function') {
      const KZ = [[0, -22, 'a'], [0, 22, 'a']];
      for (let i = 0; i < KZ.length; i++) {
        const kz = A.kettenzug(KZ[i][2]);
        kz.position.set(KZ[i][0], KRAN_UNTEN, KZ[i][1]);
        deko.add(kz);
        kettenzuege.push(kz);
      }
    }

    // Pfützen als InstancedMesh auf dem Hallenboden (y = 0,006), x-gespiegelt.
    let pfuetzenInst = null;
    if (typeof A.pfuetze === 'function' && T.InstancedMesh) {
      const rand = dekoRng(0x9F17);
      const PUDDLES = [
        [32.0, 9.6, 0.95], [40.4, 7.2, 0.8], [36.8, -9.8, 1.1], [31.6, -7.6, 0.75],
        [34.8, 22.2, 0.9], [40.2, 25.0, 1.0], [37.0, -21.6, 1.15], [33.0, -25.4, 0.8], [40.6, -21.0, 0.85],
        [16.0, 18.2, 0.9], [16.4, 26.0, 1.0], [24.8, 21.4, 0.8], [8.4, 20.8, 0.7], [11.6, 23.1, 0.6],
        [42.4, 30.8, 0.9], [28.8, 30.6, 0.7], [42.0, -30.6, 1.0], [12.6, -17.4, 0.65], [19.4, -17.0, 0.7],
      ];
      const spots = [];
      for (let i = 0; i < PUDDLES.length; i++) {
        const p = PUDDLES[i];
        const rot = rand() * Math.PI * 2;
        const sq = 0.85 + rand() * 0.3;
        spots.push([p[0], p[1], rot, p[2], sq, Math.floor(rand() * 3)]);
        spots.push([-p[0], p[1], Math.PI - rot, p[2], sq, Math.floor(rand() * 3)]);
      }
      const pm = A.pfuetze('a');
      const pMat = pm.material;
      pMat.name = pMat.name || 'Pegelwerk_Pfuetze';
      pfuetzenInst = new T.InstancedMesh(pm.geometry, pMat, spots.length);
      pfuetzenInst.name = 'Pegelwerk18_Pfuetzen';
      const dummy = new T.Object3D();
      const tint = new T.Color();
      const TINTS = [[1.0, 1.0, 1.0], [0.88, 0.96, 1.0], [1.06, 0.98, 0.9]];
      for (let i = 0; i < spots.length; i++) {
        const s = spots[i];
        dummy.position.set(s[0], 0.006, s[1]);
        dummy.rotation.set(0, s[2], 0);
        dummy.scale.set(s[3], 1, s[3] * s[4]);
        dummy.updateMatrix();
        pfuetzenInst.setMatrixAt(i, dummy.matrix);
        const tc = TINTS[s[5] % TINTS.length];
        tint.setRGB(tc[0], tc[1], tc[2]);
        pfuetzenInst.setColorAt(i, tint);
      }
      pfuetzenInst.instanceMatrix.needsUpdate = true;
      if (pfuetzenInst.instanceColor) pfuetzenInst.instanceColor.needsUpdate = true;
      pfuetzenInst.castShadow = false;
      pfuetzenInst.receiveShadow = true;
      pfuetzenInst.frustumCulled = false;
      pfuetzenInst.renderOrder = 1;
      pfuetzenInst.userData.noBake = true;
      deko.add(pfuetzenInst);
    }

    // Fallende Wassertropfen aus dem Hallendunkel (ein sparsamer Points-Effekt).
    let tropfen = null;
    try {
      const N = 64;
      const rnd = dekoRng(0x7A0F);
      const pPos = new Float32Array(N * 3);
      const pBase = new Float32Array(N * 3);
      const pPhase = new Float32Array(N);
      const TOP = 8.4;
      for (let i = 0; i < N; i++) {
        pBase[i * 3] = -42 + rnd() * 84;
        pBase[i * 3 + 1] = rnd() * TOP;
        pBase[i * 3 + 2] = -30 + rnd() * 60;
        pPos[i * 3] = pBase[i * 3]; pPos[i * 3 + 1] = pBase[i * 3 + 1]; pPos[i * 3 + 2] = pBase[i * 3 + 2];
        pPhase[i] = rnd() * TOP;
      }
      const geo = new T.BufferGeometry();
      geo.setAttribute('position', new T.BufferAttribute(pPos, 3));
      let tex = null;
      try {
        if (typeof document !== 'undefined') {
          const cv = document.createElement('canvas'); cv.width = cv.height = 64;
          const ctx = cv.getContext('2d');
          const grd = ctx.createRadialGradient(32, 32, 0, 32, 32, 32);
          grd.addColorStop(0, 'rgba(235,252,255,1)');
          grd.addColorStop(0.35, 'rgba(190,235,245,0.65)');
          grd.addColorStop(1, 'rgba(170,220,235,0)');
          ctx.fillStyle = grd; ctx.fillRect(0, 0, 64, 64);
          tex = new T.CanvasTexture(cv);
        }
      } catch (_) { tex = null; }
      const tMat = new T.PointsMaterial({
        color: 0xbfe6ee, size: 0.1, map: tex, transparent: true, opacity: 0.55,
        depthWrite: false, blending: T.AdditiveBlending, sizeAttenuation: true,
      });
      tMat.name = 'Pegelwerk_Tropfen';
      tropfen = new T.Points(geo, tMat);
      tropfen.name = 'Pegelwerk18_Tropfen';
      tropfen.frustumCulled = false;
      tropfen.userData.noBake = true;
      tropfen.userData.base = pBase;
      tropfen.userData.phase = pPhase;
      tropfen.userData.top = TOP;
      deko.add(tropfen);
    } catch (_) { tropfen = null; }

    // Niedriger Bodennebel über der Hallenfläche (GCAtmos.makeGroundFog, optional).
    let dekoNebel = null;
    if (window.GCAtmos && typeof window.GCAtmos.makeGroundFog === 'function') {
      try {
        dekoNebel = window.GCAtmos.makeGroundFog(T, {
          size: 44, color: 0x6fa3ad, density: 0.55, layers: 2, yBase: 0.12, heightSpread: 0.5,
        });
        if (dekoNebel && dekoNebel.group) {
          dekoNebel.group.name = 'Pegelwerk18_Bodennebel';
          deko.add(dekoNebel.group);
        }
      } catch (_) { dekoNebel = null; }
    }

    // Dunkle Hallenkuppel mit sanftem Verlauf (unverfoggt): Zenit fast schwarz,
    // Horizont in Dunstfarbe – gibt der Halle Tiefe hinter Wand und Kran.
    try {
      if (typeof document !== 'undefined') {
        const cv = document.createElement('canvas'); cv.width = 4; cv.height = 128;
        const ctx = cv.getContext('2d');
        const grd = ctx.createLinearGradient(0, 0, 0, 128);
        grd.addColorStop(0.0, '#0c181d');
        grd.addColorStop(0.45, '#132228');
        grd.addColorStop(0.62, '#16272e');
        grd.addColorStop(1.0, '#0f1c22');
        ctx.fillStyle = grd; ctx.fillRect(0, 0, 4, 128);
        const tex = new T.CanvasTexture(cv);
        if (T.SRGBColorSpace !== undefined) tex.colorSpace = T.SRGBColorSpace;
        else if (T.sRGBEncoding !== undefined) tex.encoding = T.sRGBEncoding;
        const domeMat = new T.MeshBasicMaterial({ map: tex, side: T.BackSide, fog: false, depthWrite: false, toneMapped: false });
        domeMat.name = 'Pegelwerk_Himmel';
        const dome = new T.Mesh(new T.SphereGeometry(150, 24, 12), domeMat);
        dome.name = 'Pegelwerk18_Himmel';
        dome.renderOrder = -10;
        dome.frustumCulled = false;
        dome.userData.noBake = true;
        deko.add(dome);
      }
    } catch (_) { /* Himmel ist optional */ }

    // Ambientsound: selten, leise, über GC.Sound (geplant in update).
    let dekoSoundTimer = 9.0;
    let dekoSoundStep = 0;

    // Kammer-Übersicht als reine Daten (Verweise auf die Baustein-IDs).
    const kammern = KAMMER_DEFS.map(function (k) {
      const ids = function (arr, feld) { return arr.filter(function (e) { return e[feld] === k.id; }).map(function (e) { return e.id; }); };
      return {
        id: k.id, name: k.name, label: k.label, variant: k.variant, index: k.index, richtung: k.richtung,
        z: k.z, y: FLOOR_Y, laufbereich: { zMin: k.z - BAHN_HALB, zMax: k.z + BAHN_HALB }, breite: BAHN_BREITE,
        pultWest: 'pult-' + k.id + '-west', pultOst: 'pult-' + k.id + '-ost',
        rohrWest: 'rohr-' + k.id + '-west', rohrOst: 'rohr-' + k.id + '-ost',
        portale: ids(schleusenportale, 'kammer'),
        pulte: ids(druckpulte, 'kammer'),
        rohre: ids(pegelrohre, 'kammer'),
        kisten: ids(wartungskisten, 'kammer'),
        laufstreifen: ids(laufstreifen, 'kammer'),
        schilder: ids(kammerschilde, 'kammer'),
      };
    });

    // =========================================================================
    // 15 · Licht, Sockel, Backen, Himmel/Dunst, Rim
    // =========================================================================
    const lightHolder = new T.Group();
    lightHolder.name = 'Pegelwerk18_Lichter';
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

    // Dunkler Sockel unter dem Hallenboden (Kulisse, ohne Kollision).
    const baseMat = new T.MeshStandardMaterial({ color: 0x26323a, roughness: 1.0, metalness: 0.0 });
    baseMat.name = 'Pegelwerk_Sockel';
    const base = new T.Mesh(new T.PlaneGeometry(320, 320), baseMat);
    base.name = 'Pegelwerk18_Sockel';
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
      if (window.console) console.warn('[Pegelwerk] Statisches Backen übersprungen:', err);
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

    // Hallenabend: kühles Blaugrün mit Dunst.
    try {
      scene.background = new T.Color(SKY_COLOR);
      scene.fog = new T.FogExp2(SKY_COLOR, FOG_DENSITY);
    } catch (_) { /* Hintergrund ist optional */ }

    // Kühler Nasslicht-Rim für alle Standard-Materialien der Szene.
    if (window.GCAtmos) {
      try {
        window.GCAtmos.setRimColor(RIM.color, RIM.intensity, RIM.power, T);
        window.GCAtmos.applyRimToScene(scene);
        window.GCAtmos.autoAttach(scene, 2500);
      } catch (e) { console.warn('[Pegelwerk] Rim fehlgeschlagen:', e); }
    }

    // Durchgehend ebenerdige Halle: y = 0 überall.
    function heightAt(x, z) { return FLOOR_Y; }

    function update(dt, elapsed) {
      const t = elapsed || 0;
      for (let i = 0; i < lichter.length; i++) {
        const L = lichter[i];
        L.light.intensity = L.base + L.amp * Math.sin(t * L.speed + L.phase);
      }
      // Kettenzüge pendeln sanft unter dem Querkran.
      for (let i = 0; i < kettenzuege.length; i++) {
        const kz = kettenzuege[i];
        if (kz.userData && typeof kz.userData.update === 'function') kz.userData.update(t);
      }
      // Fallende Tropfen: sinken langsam und starten oben neu.
      if (tropfen) {
        const arr = tropfen.geometry.attributes.position.array;
        const base = tropfen.userData.base;
        const ph = tropfen.userData.phase;
        const top = tropfen.userData.top;
        for (let i = 0; i < ph.length; i++) {
          const y = top - ((t * 1.15 + ph[i]) % top);
          arr[i * 3] = base[i * 3] + Math.sin(t * 0.4 + ph[i]) * 0.06;
          arr[i * 3 + 1] = y;
          arr[i * 3 + 2] = base[i * 3 + 2];
        }
        tropfen.geometry.attributes.position.needsUpdate = true;
        tropfen.material.opacity = 0.5 + 0.08 * Math.sin(t * 0.7);
      }
      // Bodennebel langsam drehen/atmen.
      if (dekoNebel && typeof dekoNebel.update === 'function') dekoNebel.update(dt || 0.016, t);
      // Ambientsound: alle ~12–18 s ein leiser Hallenton (Takt / Glut).
      dekoSoundTimer -= dt || 0;
      if (dekoSoundTimer <= 0) {
        dekoSoundStep++;
        dekoSoundTimer = 12 + ((dekoSoundStep * 5) % 7) * 0.9;
        try {
          if (window.GC && window.GC.Sound && typeof window.GC.Sound.play === 'function' &&
              !(window.GC.Sound.isMuted && window.GC.Sound.isMuted())) {
            window.GC.Sound.play(dekoSoundStep % 3 === 0 ? 'ember' : 'takt', 0.04);
          }
        } catch (_) { /* Audio ist optional */ }
      }
    }

    // CTF: zwei Flaggen (Petrol West, Koralle Ost), Aufnahmeradius 2,2 m.
    const ctf = {
      enabled: true,
      mode: 'ctf',
      teams: ['petrol', 'koralle'],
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
      // CTF-Flaggenpunkte (Petrol West, Koralle Ost) für die generische CTF-Logik in game.js.
      flags: flags,
      flagPoints: flags,
      ctf: ctf,
      // Wassergebot: Pulte, Pegelrohre, Rundenanzeigen, vorhandene Steuerfunktionen, Regeln.
      druckpulte: druckpulte,
      pulte: druckpulte,
      pegelrohre: pegelrohre,
      rohre: pegelrohre,
      rundenanzeigen: rundenanzeigen,
      anzeigen: rundenanzeigen,
      setAnzeige: setAnzeige,
      getAnzeige: getAnzeige,
      disposeAnzeigen: disposeAnzeigen,
      setPegel: setPegel,
      pegelAuswerten: pegelAuswerten,
      pegelZuruecksetzen: pegelZuruecksetzen,
      getPegel: getPegel,
      pegelwerkRegeln: PEGELWERK_REGELN,
      wassergebotRegeln: PEGELWERK_REGELN,
      // Baustein-Daten für Tests und Übersicht.
      hallenboden: hallenboden,
      hallenabschluesse: hallenabschluesse,
      pumpenhaeuser: pumpenhaeuser,
      ausgangsblenden: ausgangsblenden,
      kammerwaende: kammerwaende,
      laufstreifen: laufstreifen,
      schleusenportale: schleusenportale,
      querkran: querkran,
      kranboecke: kranboecke,
      wartungskisten: wartungskisten,
      kammerschilde: kammerschilde,
      kammern: kammern,
      spawnpunkte: spawnpunkte,
      teams: teams,
      lichter: lichter.map(function (L) { return L.light; }),
      flaggenstaende: flaggenstaende,
      // Karten-Kennung für Menü/Lobby (Level 18).
      id: MAP_ID,
      mapId: MAP_ID,
      name: LOBBY_ENTRY.subtitle,
      title: LOBBY_ENTRY.title,
      level: LEVEL,
      lobbyEntry: LOBBY_ENTRY,
    };
  }

  window.Pegelwerk = {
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
    FLAG_DEFS: FLAG_DEFS,
    FLAG_RADIUS: FLAG_RADIUS,
    FLAG_SOCKEL_R: FLAG_SOCKEL_R,
    FLAG_SOCKEL_H: FLAG_SOCKEL_H,
    FLAG_SOCKEL_TOP: FLAG_SOCKEL_TOP,
    KAMMER_DEFS: KAMMER_DEFS,
    PUMPENHAUS_DEFS: PUMPENHAUS_DEFS,
    BLENDE_DEFS: BLENDE_DEFS,
    KAMMERWAND_DEFS: KAMMERWAND_DEFS,
    LAUFSTREIFEN_DEFS: LAUFSTREIFEN_DEFS,
    PORTAL_DEFS: PORTAL_DEFS,
    PULT_DEFS: PULT_DEFS,
    ROHR_DEFS: ROHR_DEFS,
    ANZEIGE_DEFS: ANZEIGE_DEFS,
    KRANBOCK_DEFS: KRANBOCK_DEFS,
    WARTUNGSKISTEN_DEFS: WARTUNGSKISTEN_DEFS,
    SCHILD_DEFS: SCHILD_DEFS,
    ABSCHLUSS_DEFS: ABSCHLUSS_DEFS,
    PEGELWERK_REGELN: PEGELWERK_REGELN,
    WASSERGEBOT_REGELN: PEGELWERK_REGELN,
    RUNDEN: RUNDEN,
    RUNDE_SECONDS: RUNDE_SECONDS,
    AUSWERTUNG_SECONDS: AUSWERTUNG_SECONDS,
    MATCH_SECONDS: MATCH_SECONDS,
    MARKEN_PRO_TEAM: MARKEN_PRO_TEAM,
    MARKEN_MIN: MARKEN_MIN,
    MARKEN_MAX: MARKEN_MAX,
    RESPAWN_SECONDS: RESPAWN_SECONDS,
    TEAM_GROESSE: TEAM_GROESSE,
    PULT_RADIUS: PULT_RADIUS,
    PULT_FREI_SEITLICH: PULT_FREI_SEITLICH,
    KISTE_MITTE_FREI: KISTE_MITTE_FREI,
    QUERGANG_X: QUERGANG_X,
    PORTAL_LICHTE_BREITE: PORTAL_LICHTE_BREITE,
    PORTAL_LICHTE_HOEHE: PORTAL_LICHTE_HOEHE,
    KRAN_UNTEN: KRAN_UNTEN,
    KRAN_OBEN: KRAN_OBEN,
    LICHT_DEFS: LICHT_DEFS,
    RIM: RIM,
    SKY_COLOR: SKY_COLOR,
    FOG_DENSITY: FOG_DENSITY,
  };

  // Rim-Ton dieser Seite auf kühles Nasslicht setzen, sobald sie als Pegelwerk
  // lädt (?map=pegelwerk) – wie freifahrt.js/ruecklauf.js: pegelwerk.js wird
  // immer geladen, daher hier die URL-Prüfung; die Szene kommt aus game.js
  // (window.MoonGame.scene) und wird kurz gepollt.
  (function () {
    if (!/([?&])map=pegelwerk\b/i.test(location.search)) return;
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
