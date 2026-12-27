# Einbau Level 3 – Desert Wasteland („Sandbruch – Pumpstation 03“)

Gelieferte Dateien (getestet, Stand 25.12.2026):

- `Models/js/wueste/*.js` – die 14 Bausteine (unverändert, `node --check` OK)
- `Umgebung/assets/wueste-assets.js` – ES-Modul: importiert die 14 `create…`-Funktionen,
  setzt `window.WUESTE_ASSETS = { groundTile, sandDrift, rockSlab, concreteBlock,
  concreteWall, pipeSegment, pipeBend, pumpUnit, sedimentTank, maintenanceRamp,
  catwalkModule, catwalkRailing, pumpTower, scrapPile }`, danach `window.WUESTE_READY = true`
  und Event `wueste-assets-ready` auf `window`.
- `Umgebung/wueste.js` – klassisches Skript, setzt sofort `window.Wueste`
  (`build`, `BOUNDS`, `id`, `MAP_ID`, `LEVEL`, `title`, `name`, `lobbyEntry`).

`Umgebung/game.js` und `Umgebung/index.html` wurden NICHT angefasst.

## 1 · Einbinden in `Umgebung/index.html`

Die vorhandene importmap (`"three": "./assets/glutwerk-three-shim.js"`) wird mitbenutzt.
Direkt neben den Glutwerk-Zeilen (aktuell Z. 165–166) ergänzen:

```html
<script type="module" src="assets/wueste-assets.js"></script>
<script src="wueste.js"></script>
```

**Ladereihenfolge beachten:** `wueste-assets.js` ist ein ES-Modul und läuft wie alle
Module erst NACH den klassischen Skripten – `game.js` (klassisches IIFE) ist zu dem
Zeitpunkt schon gelaufen, `window.WUESTE_ASSETS` wäre also noch leer. Lösung (empfohlen):
die vier Skripte nach der importmap mit `defer` laden; dann gilt Dokumentreihenfolge,
Module zuerst:

```html
<script type="module" src="assets/glutwerk-assets.js"></script>
<script type="module" src="assets/wueste-assets.js"></script>
<script defer src="glutwerk.js"></script>
<script defer src="wueste.js"></script>
<script defer src="../Spiel/js/hud-interface.js"></script>
<script defer src="game.js"></script>
```

(Alle vier stehen am Ende des `<body>`, das DOM ist dann fertig; die Reihenfolge der
übrigen klassischen Skripte davor bleibt unberührt. `defer` wirkt auch für Glutwerk –
glutwerk-assets.js hat dasselbe Timing-Problem.)

Alternative ohne `defer`: im `?map=wueste`-Zweig von `game.js` prüfen
`if (!(window.Wueste && window.WUESTE_ASSETS))` und den Aufbau in
`window.addEventListener('wueste-assets-ready', …, { once: true })` nachholen – nur
sinnvoll, wenn die gesamte Initialisierung verschoben wird.

## 2 · Kartenwahl in `Umgebung/game.js` (analog `isGlutwerk`)

- `const isWueste = mapParam === 'wueste'; const isBoxMap = isGlutwerk || isWueste;`
- `mapName`: `isGlutwerk ? 'Glutwerk 04' : isWueste ? 'Desert Wasteland' : 'Mondlandschaft'`
- Schattenkamera: wie Glutwerk ±58 (`sc.near = 8`, `sc.far` 110–140 reichen).
- Aufbau (nach dem `isGlutwerk`-Zweig):

```js
} else if (isWueste && window.Wueste && window.WUESTE_ASSETS) {
  const ww = window.Wueste.build(T, scene, window.WUESTE_ASSETS);
  const b = ww.bounds; // { minX:-48, maxX:48, minZ:-32, maxZ:32 }
  terrain = {
    radius: null,                 // rechteckig → Klemmung über world.bounds
    heightAt: ww.heightAt,        // () => 0
    update: ww.update,            // Beacon-Puls am Pumpenturm
    obstacles: ww.obstacles,      // 465 Kreise für den Rover
    solids: [],
    radiusX: (b.maxX - b.minX) / 2,
    radiusZ: (b.maxZ - b.minZ) / 2,
  };
  world = ww;
}
```

- Überall, wo bisher nur `isGlutwerk` steht und „rechteckige Karte“ gemeint ist,
  `isBoxMap` verwenden: `inBounds`, `GCAtmos`-Skip (Z. ~134), Rover-Rand (Z. ~1555),
  `terrain.update`-Skip (Z. ~1792), Lobby-Orbit-Kamera (Z. ~1784).
- `world.update(dt, elapsed)` wird bereits für beide Karten aufgerufen (Z. 1789) –
  das Signallicht des Turms pulsiert damit automatisch.
- `spawnLocal()` nutzt `world.spawns` bereits: 12 Spawns (West −43/−40, Ost +43/+40,
  z −5/0/+5, Blick zur Mitte) – getestet: auf y = 0, kollisionsfrei, 1 m rundum frei.
- Leiter am Turm: `world.ladders[0]` (Deck y = 8,07). `tryStartClimb`/`updateClimb` und
  `onRadarDeck` funktionieren ohne Änderung; auf der Turmdecke feuert E den Orbitallaser
  (falls auf der Wüste unerwünscht: `onRadarDeck` auf `isGlutwerk` beschränken).
- `world.items` ist leer (keiner der 14 Bausteine ist ein interaktives Asset).
- Getter `isWueste` neben `isGlutwerk` ergänzen (Z. ~1818).

## 3 · Multiplayer-Menü / Lobby

`wueste.js` lädt von sich aus nichts (kein Auto-Start). Eintrag:
`window.Wueste.lobbyEntry` = `{ id: 'wueste', param: 'map=wueste', level: 3,
title: 'Desert Wasteland', subtitle: 'Sandbruch – Pumpstation 03',
size: '96 × 64 m', spawns: 12 }`.

- Root-`index.html` (Menü, Z. ~289): `<option value="wueste">Desert Wasteland</option>`
- `Multiplayer/js/lobby.js`: `MAPS = ['moonbase', 'glutwerk', 'wueste']`,
  `MAP_NAMES.wueste = 'Desert Wasteland'` (Lobbyname/Standard)
- `Multiplayer/js/lobby-view.js`: `MAP_NAMES` (Z. 17), `storedMap`-Prüfung (Z. 24),
  `const map = mapSelect.value` (Z. 158, statt der `=== 'glutwerk' ? … : 'moonbase'`-Kette;
  die URL `Umgebung/index.html?lobby=…&map=<map>` entsteht in Z. 105)

## 4 · Hinweise

- **`far` bei Solids:** `game.js` filtert in `firstHit`/`supportAt` mit `s.far`
  (Fallback `s.r || 0`). `wueste.js` setzt `far` bei ALLEN 132 Solids. `glutwerk.js`
  setzt es nicht – Glutwerk-Boxen wirken dadurch nur im 0,45-m-Umkreis um ihren
  Mittelpunkt. Bitte bei Gelegenheit in `glutwerk.js` `far = Math.hypot(hx, hz)`
  nachtragen.
- **Leiterzone:** `tryStartClimb` prüft `|lx| ≤ zoneX` symmetrisch zur Turmmitte.
  Die Leiter sitzt lokal bei x = 1,20…1,85; deshalb `zoneX = 2,0` und `zoneZMax = 2,8`
  (nur dicht vor der Leiter, nicht die ganze Turmfront).
- **Performance:** Boden = ein `InstancedMesh` (384 Kacheln, 4 m), Statik je Material
  gebacken → 91 Draw-Calls (Budget 200). Nach der Optimierung vom 25.12.2026:
  0,83 Mio. Dreiecke (1,26 Mio. Vertices) statt 1,79 Mio. (2,69 Mio.) – davon 0,52 Mio.
  Boden (Kachel 1346 statt 2880 Dreiecke: Oberfläche 24 × 24 unverändert, Unterseite
  ein Quad, Seiten einstufig), 0,05 Mio. Sandwehen (16 × 48 statt 48 × 112 Segmente),
  Rohre/Bögen/Tanks/Felsplatten mit halbierten Umfangssegmenten, Schrottstäbe ohne
  unsichtbare Deckel. Schattenwerfer-Dreiecke (ohne Boden) 0,69 → 0,31 Mio.
  108 Texturen (128–256 px, ca. 22 MiB inkl. Mipmaps) unverändert – kein Engpass.
  Build-Zeit ca. 0,45–0,55 s. Die Turm-Gruppe `PumpTower_a` bleibt als leere
  Live-Gruppe (Leiter-Referenz) neben `DesertWasteland_Boden_24x16` und
  `Wueste04_Gebaeude` stehen.
- **Hinweis Bündel:** `Models/js/wueste/*.js` geändert → `node Umgebung/assets/build-assets.mjs`
  neu ausführen (erzeugt auch `glutwerk-assets.bundle.js` neu).
- **Test:** `.tmp-wueste/wueste-test.html` + `.tmp-wueste/run-wueste-test.mjs`
  (Headless-Chromium, 51 Checks: Vertrag, Solids, Spawns, 5 begehbare Routen inkl.
  Laufsteg/Rampen/Geländer, Korridor-Gassen, Turmleiter, Turmdecke, Beacon, Draw-Calls;
  Screenshots in `.tmp-wueste/shots/`).

## Nachtrag 25.12.2026 (spät): Wartungsleiter am Nord-Laufsteg

- Neu: `Models/js/wueste/ladder.js` (`createLadder`) – begehbare Stahlleiter (Entwurf von
  FH Genie Web, angepasst an Wüsten-Palette und Deckhöhe 1,0 m). Das Modul enthält
  nicht exportierte Voreinstellungen (`PRESETS`) für weitere erhöhte Flächen der Karten
  (`glutwerk` 1,5 · `pumpturm` 8,07 · `radarturm` 7,49 · `lander` 3,1 · `kamin` 8,0 ·
  `sprungpodest` 0,4).
- `Umgebung/assets/build-assets.mjs`: Wüsten-Liste um `['ladder', 'ladder.js']` ergänzt,
  Bündel neu gebaut (15 Module; das Glutwerk-Bündel ist inhaltlich unverändert).
  `Umgebung/assets/wueste-assets.js`: `ladder: createLadder` ergänzt (Konsistenz).
- `Umgebung/wueste.js`, Abschnitt 7: Nord-Laufsteg hat an der Nordkante bei x = 0…4
  (Modul dx = 2) eine Geländerlücke; dort steht die Leiter (Gruppe bei (2, 0, −23,18),
  yaw π) und in `ladders[]` ein Eintrag mit `deckLocalZ: -1.5` (Landung bei (2, 1,0, −21,68),
  damit nicht der „Orbitallaser“-Hinweis erscheint) und `zoneX: 0.34, zoneZMin: 0.04, zoneZMax: 0.62`.
  Dadurch: 131 statt 132 Solids, 2 statt 1 Leiter, 95 Back-Buckets.
- `Umgebung/glutwerk.js` und `Umgebung/game.js` wurden für die Leiter nicht geändert.
