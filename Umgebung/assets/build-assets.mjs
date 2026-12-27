// Erzeugt die klassischen Asset-Bündel für Glutwerk 04, Desert Wasteland,
// Insel-Dschungel (Level 4), Nachtprobe (Level 5), Wolkenarchiv (Level 6),
// Pulsader (Level 7), Faltbuch (Level 8), Tiefbecken (Level 9),
// Lichtspiel (Level 10), Scherbenhof (Level 11), Klanggarten (Level 12),
// Schneekehre (Level 13), Siegelbank (Level 14), Fernmaß – Das Meridianfeld
// (Level 15), Rücklauf – Die Gepäckhalle (Level 16), Freifahrt – Der Jahrmarkt
// (Level 17) und Pegelwerk – Die Schleusenhalle (Level 18).
//
// Warum: Die Modelle in Models/js/industrie und Models/js/wueste sind ES-Module
// (`import * as THREE from 'three'`). ES-Module laden unter file:/// nicht
// (CORS blockiert <script type="module">), dadurch fielen die Karten auf die
// Mondlandschaft zurück. Die Bündel hier sind klassische Skripte, die dieselben
// Modelle in IIFEs einwickeln und window.GLUTWERK_ASSETS / window.WUESTE_ASSETS
// setzen – sie laufen unter http://localhost und unter file:///.
//
// Die ES-Module selbst bleiben unverändert (für Models/index.html, Tests usw.).
// Nach Änderungen an den Modellen neu erzeugen:
//   node Umgebung/assets/build-assets.mjs
// Optional nur bestimmte Bündel (Teilstring des Dateinamens), z. B.:
//   node Umgebung/assets/build-assets.mjs nachtprobe
// So lassen sich einzelne Karten bauen, ohne die Bündel anderer Karten
// anzufassen (wichtig, wenn dort parallel gearbeitet wird).

import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const root = join(here, '..', '..');
const models = join(root, 'Models', 'js');
// Nur-Bündel-Filter (leer = alle Bündel wie bisher).
const ONLY = process.argv[2] || '';

function loadModule(id, relDir, file, registry, exportName) {
  const src = readFileSync(join(models, relDir, file), 'utf8');
  const lines = src.split('\n');
  // Führende Kommentar-/Leerzeilen (z. B. „// pulsader-depot-gate.js“) vor dem
  // three-Import überspringen; sie landen nicht im Bündel (die IIFE setzt ihren
  // eigenen Dateikopf).
  let head = 0;
  while (head < lines.length && /^\s*(\/\/.*)?$/.test(lines[head])) head++;
  if (!/^import\s+\*\s+as\s+THREE\s+from\s+['"]three['"];?\s*$/.test(lines[head])) {
    throw new Error(`${relDir}/${file}: unerwartete erste Zeile: ${lines[head]}`);
  }
  let body = lines.slice(head + 1).join('\n');
  // Relative In-Modul-Importe (z. B. './ufer-eckstueck.js') werden auf die
  // Registry-Global umgebogen (window.INSEL_UFER). Das Bündel führt die Module
  // in Listenreihenfolge aus: das importierende Modul muss nach dem importierten
  // in der Liste stehen, dann ist die Registry gefüllt.
  body = body.replace(
    /^import\s+\*\s+as\s+(\w+)\s+from\s+['"]\.\/[^'"]+['"];?\s*$/gm,
    `const $1 = window.${registry};`,
  );
  body = body.replace(
    /^import\s+\{([^}]+)\}\s+from\s+['"]\.\/[^'"]+['"];?\s*$/gm,
    `const {$1} = window.${registry};`,
  );
  const exports = [...body.matchAll(/^export\s+function\s+(\w+)/gm)].map((m) => m[1]);
  if (exports.length < 1) throw new Error(`${relDir}/${file}: kein Export gefunden`);
  // `export function name` → `function name` im Funktions-Scope der IIFE.
  const local = body.replace(/^export\s+function\s+(\w+)/gm, 'function $1');
  if (/^\s*(import|export)\s/m.test(local)) throw new Error(`${relDir}/${file}: weiterer import/export`);
  const name = exportName || (exports.length === 1 ? exports[0] : null);
  if (!name) throw new Error(`${relDir}/${file}: ${exports.length} Exporte [${exports.join(', ')}] – Exportname im Bündel angeben`);
  if (!exports.includes(name)) throw new Error(`${relDir}/${file}: Export ${name} nicht gefunden`);
  return { id, file, name, names: exports, local };
}

function wrap(mod, globalName, registry) {
  const registryLine = registry
    ? `\nwindow.${registry} = window.${registry} || {}; Object.assign(window.${registry}, { ${mod.names.map((n) => `${n}: ${n}`).join(', ')} });`
    : '';
  return `// ---- ${mod.file} (${mod.name}) ----
(function () {
'use strict';
const THREE = window.THREE;
${mod.local.trim()}
${globalName}.${mod.id} = ${mod.name};${registryLine}
})();
`;
}

function build({ relDir, list, globalName, eventName, extra, outFile, replace, registry }) {
  if (ONLY && !outFile.includes(ONLY)) return false;
  // Jedes Bündel einzeln bauen: Ein noch nicht bündelbares Modul einer Karte
  // (z. B. während einer Modell-Überarbeitung) darf die übrigen Bündel nicht
  // blockieren. Ein vorhandenes Bündel bleibt in dem Fall unverändert liegen.
  let mods;
  try {
    mods = list.map(([id, file, exportName]) => loadModule(id, relDir, file, registry || 'INSEL_UFER', exportName));
  } catch (err) {
    if (!existsSync(join(here, outFile))) throw err;
    console.warn(`[build-assets] ÜBERSPRUNGEN ${outFile}: ${err.message} – vorhandenes Bündel bleibt unverändert.`);
    return false;
  }
  if (replace) for (const m of mods) for (const [from, to] of replace) m.local = m.local.split(from).join(to);
  const out = `// AUTO-GENERIERT von Umgebung/assets/build-assets.mjs – nicht von Hand ändern.
// Klassisches Skript (kein ES-Modul): läuft unter http:// und file:///.
// Quelle: Models/js/${relDir}/*.js (dort bleibt die Modul-Fassung bestehen).
(function (window) {
'use strict';
if (!window.THREE) { console.error('[Assets] THREE fehlt – three.min.js muss vorher geladen sein.'); return; }
window.${globalName} = {};
${mods.map((m) => wrap(m, `window.${globalName}`, registry)).join('\n')}
${extra}
try { window.dispatchEvent(new Event('${eventName}')); } catch (_) {}
})(window);
`;
  writeFileSync(join(here, outFile), out);
  console.log(`${outFile}: ${mods.length} Module, ${out.length} Bytes`);
  return true;
}

build({
  relDir: 'industrie',
  globalName: 'GLUTWERK_ASSETS',
  eventName: 'glutwerk-assets-ready',
  outFile: 'glutwerk-assets.bundle.js',
  extra: 'window.GLUTWERK_READY = true;',
  list: [
    ['floorTile', 'floor-tile.js'],
    ['wallPanel', 'wall-panel.js'],
    ['coverBlock', 'cover-block.js'],
    ['catwalk', 'catwalk.js'],
    ['jumpPad', 'jump-pad.js'],
    ['glowTrench', 'glow-trench.js'],
    ['pipeRun', 'pipe-run.js'],
    ['floorMarker', 'floor-marker.js'],
    ['radarConsole', 'radar-console.js'],
    ['laserEmitter', 'laser-emitter.js'],
    ['container', 'container.js'],
    ['tank', 'tank.js'],
    ['smokestack', 'smokestack.js'],
    ['gantryCrane', 'gantry-crane.js'],
    ['barrel', 'barrel.js'],
    ['cableDrum', 'cable-drum.js'],
    ['crateStack', 'crate-stack.js'],
    ['emberBasket', 'ember-basket.js'],
    ['fanUnit', 'fan-unit.js'],
    ['safetyPylon', 'safety-pylon.js'],
    ['toolBench', 'tool-bench.js'],
    ['valveNode', 'valve-node.js'],
    ['wallShelf', 'wall-shelf.js'],
    ['meltCrucible', 'melt-crucible.js'],
    ['meshGrate', 'mesh-grate.js'],
    ['slagHeap', 'slag-heap.js'],
    ['moltenChannel', 'molten-channel.js'],
    ['moldRack', 'mold-rack.js'],
  ],
});

build({
  relDir: 'wueste',
  globalName: 'WUESTE_ASSETS',
  eventName: 'wueste-assets-ready',
  outFile: 'wueste-assets.bundle.js',
  extra: 'window.WUESTE_READY = true;',
  list: [
    ['groundTile', 'ground-tile.js'],
    ['sandDrift', 'sand-drift.js'],
    ['rockSlab', 'rock-slab.js'],
    ['concreteBlock', 'concrete-block.js'],
    ['concreteWall', 'concrete-wall.js'],
    ['pipeSegment', 'pipe-segment.js'],
    ['pipeBend', 'pipe-bend.js'],
    ['pumpUnit', 'pump-unit.js'],
    ['sedimentTank', 'sediment-tank.js'],
    ['maintenanceRamp', 'maintenance-ramp.js'],
    ['catwalkModule', 'catwalk-module.js'],
    ['catwalkRailing', 'catwalk-railing.js'],
    ['pumpTower', 'pump-tower.js'],
    ['scrapPile', 'scrap-pile.js'],
    ['ladder', 'ladder.js'],
    // Dressing-Erweiterung (Dezember 2026): Set-Dressing-Cluster und Landmarken.
    ['deadTree', 'dead-tree.js'],
    ['cactus', 'cactus.js'],
    ['telegraphPole', 'telegraph-pole.js'],
    ['waterTower', 'water-tower.js'],
    ['barrelCluster', 'barrel-cluster.js'],
    ['signpost', 'signpost.js'],
    ['solarArray', 'solar-array.js'],
    ['ventStack', 'vent-stack.js'],
  ],
});

build({
  relDir: 'insel',
  globalName: 'INSEL_ASSETS',
  eventName: 'insel-assets-ready',
  outFile: 'insel-assets.bundle.js',
  extra: 'window.INSEL_READY = true;',
  // Das gebundelte three ist r152: dort heißt der Chunk <encodings_fragment>,
  // nicht <colorspace_fragment> (neuere three-Versionen). Nur im Bundle umbiegen,
  // die ES-Module in Models/js/insel bleiben unverändert.
  replace: [['#include <colorspace_fragment>', '#include <encodings_fragment>']],
  // Relative In-Modul-Importe (boden-kachel, schaumstreifen → ufer-eckstueck)
  // laufen über die Registry-Global window.INSEL_UFER; deshalb steht
  // ufer-eckstueck.js vor den importierenden Modulen.
  registry: 'INSEL_UFER',
  list: [
    ['uferkontur', 'ufer-eckstueck.js', 'createInselUferkontur'],
    ['shoreCorner', 'ufer-eckstueck.js', 'createUferEckstueck'],
    ['sandTile', 'boden-kachel.js'],
    ['jungleFloor', 'dschungelboden.js'],
    ['pathSection', 'pfad-abschnitt.js'],
    ['waterSurface', 'wasserflaeche.js'],
    ['foamStrip', 'schaumstreifen.js'],
    ['palm', 'kokospalme.js'],
    ['jungleTree', 'dschungelbaum.js'],
    ['fern', 'farnbueschel.js'],
    ['bush', 'buschgruppe.js'],
    ['basaltRock', 'basalt-felsgruppe.js'],
    ['driftwood', 'treibholzstamm.js'],
    ['stoneArch', 'steinbogen.js'],
    ['ruinWall', 'ruinenmauer.js'],
    // --- Set-Dressing-Erweiterung (Level 4, Insel) ---
    ['boardwalk', 'lagunensteg.js', 'createLagunensteg'],
    ['firebowl', 'feuerschale.js', 'createFeuerschale'],
    ['shoreRock', 'kuestenfelsen.js', 'createKuestenfelsen'],
    ['flotsam', 'treibgut.js', 'createTreibgut'],
    ['bamboo', 'bambusgruppe.js', 'createBambusgruppe'],
    ['jungleBloom', 'dschungelbluete.js', 'createDschungelbluete'],
    ['ruinDebris', 'ruinenfragment.js', 'createRuinenfragment'],
    ['palmSprout', 'palmenspross.js', 'createPalmenspross'],
    ['netRack', 'netzstaender.js', 'createNetzstaender'],
    ['signpost', 'strandschild.js', 'createStrandschild'],
    ['lagoonSparkle', 'lagunenglitzer.js', 'createLagunenglitzerPunkte'],
  ],
});

build({
  relDir: 'wolkenarchiv',
  globalName: 'WOLKENARCHIV_ASSETS',
  eventName: 'wolkenarchiv-assets-ready',
  outFile: 'wolkenarchiv-assets.bundle.js',
  extra: 'window.WOLKENARCHIV_READY = true;',
  list: [
    ['archivKachel', 'archiv-kachel.js'],
    ['sockelwand', 'sockelwand.js'],
    ['registerwand', 'registerwand.js'],
    ['spawnblende', 'spawnblende.js'],
    ['porzellanpfeiler', 'porzellanpfeiler.js'],
    ['lichtprisma', 'lichtprisma.js'],
    ['galeriedeck', 'galeriedeck.js'],
    ['galerierampe', 'galerierampe.js'],
    ['galeriesichtblende', 'galeriesichtblende.js'],
    ['galeriereling', 'galeriereling.js'],
    ['klangbogen', 'klangbogen.js'],
    ['schaukasten', 'schaukasten.js'],
    ['aussenwand', 'aussenwand.js'],
    ['wegstele', 'wegstele.js'],
    // Neue Set-Dressing-Modelle (Level-Ausbau 26.12.2026).
    ['wetterfahne', 'wetterfahne.js'],
    ['archivbanner', 'archivbanner.js'],
    ['wolkenbecken', 'wolkenbecken.js'],
    ['messsaeule', 'messsaeule.js'],
    ['regenmesser', 'regenmesser.js'],
    ['windrose', 'windrose.js'],
    ['wolkenlaterne', 'wolkenlaterne.js'],
    ['registerstapel', 'registerstapel.js'],
    ['windspielbaum', 'windspielbaum.js'],
    ['wolkenbank', 'wolkenbank.js'],
    ['fliederpflanzkuebel', 'fliederpflanzkuebel.js'],
    ['fernturm', 'fernturm.js'],
    ['wolkenhuegel', 'wolkenhuegel.js'],
    ['keramiksplitter', 'keramiksplitter.js'],
  ],
});

build({
  relDir: 'nachtprobe',
  globalName: 'NACHTPROBE_ASSETS',
  eventName: 'nachtprobe-assets-ready',
  outFile: 'nachtprobe-assets.bundle.js',
  extra: 'window.NACHTPROBE_READY = true;',
  list: [
    ['terrazzoKachel', 'terrazzo-kachel.js', 'createNachtprobeTerrazzoTile'],
    ['flaggenpodest', 'flaggenpodest.js'],
    ['flaggenstaender', 'flaggenstaender.js'],
    ['akustikwand', 'akustikwand.js'],
    ['vorhangportal', 'vorhangportal.js'],
    ['kulissenfluegel', 'kulissenfluegel.js'],
    ['sitzinsel', 'sitzinsel.js'],
    ['konzertfluegel', 'konzertfluegel.js'],
    ['transportkiste', 'transportkiste.js'],
    ['galeriesegment', 'galeriesegment.js'],
    ['bruestung', 'bruestung.js'],
    ['galerierampe', 'galerierampe.js'],
    ['wandnische', 'wandnische.js'],
    ['wandstrahler', 'wandstrahler.js'],
    ['stuhl', 'stuhl.js'],
    ['stimmgeraet', 'stimmgeraet.js'],
    ['teppichzone', 'teppichzone.js'],
    ['leuchtkugel', 'leuchtkugel.js'],
    ['notenstaender', 'notenstaender.js'],
    ['dekovase', 'dekovase.js'],
    ['instrumentkoffer', 'instrumentkoffer.js'],
    ['saalkronleuchter', 'saalkronleuchter.js'],
    ['saalkulisse', 'saalkulisse.js'],
    ['saalfanfare', 'saalfanfare.js'],
  ],
});

build({
  relDir: 'pulsader',
  globalName: 'PULSADER_ASSETS',
  eventName: 'pulsader-assets-ready',
  outFile: 'pulsader-assets.bundle.js',
  extra: 'window.PULSADER_READY = true;',
  list: [
    ['schiefergrund', 'schiefergrund.js'],
    ['rueckenrampe', 'rueckenrampe.js'],
    ['rueckenblock', 'rueckenblock.js'],
    ['felswand', 'felswand.js'],
    ['depottor', 'depottor.js'],
    ['knieblock', 'knieblock.js'],
    ['schieferschirm', 'schieferschirm.js'],
    ['flankenrippe', 'flankenrippe.js'],
    ['querungsstein', 'querungsstein.js'],
    ['spawnblende', 'spawnblende.js'],
    ['flaggensockel', 'flaggensockel.js'],
    ['klangkern', 'klangkern.js'],
    ['flankenresonator', 'flankenresonator.js'],
    ['kantenlicht', 'kantenlicht.js'],
    // Neue Set-Dressing-Modelle (Level-Ausbau 26.12.2026).
    ['grubenlaterne', 'grubenlaterne.js'],
    ['erzkristall', 'erzkristall.js'],
    ['gesteinssaeule', 'gesteinssaeule.js'],
    ['seismograph', 'seismograph.js'],
    ['echohorn', 'echohorn.js'],
    ['pulsstele', 'pulsstele.js'],
    ['erzkarren', 'erzkarren.js'],
    ['resonanztrommel', 'resonanztrommel.js'],
    ['messpflock', 'messpflock.js'],
    ['felszapfen', 'felszapfen.js'],
    ['leuchtmoos', 'leuchtmoos.js'],
    ['geroellhaufen', 'geroellhaufen.js'],
    ['leitader', 'leitader.js'],
    ['fernkamm', 'fernkamm.js'],
  ],
});

build({
  relDir: 'faltbuch',
  globalName: 'FALTBUCH_ASSETS',
  eventName: 'faltbuch-assets-ready',
  outFile: 'faltbuch-assets.bundle.js',
  extra: 'window.FALTBUCH_READY = true;',
  list: [
    ['seitenkachel', 'seitenkachel.js'],
    ['buchkante', 'buchkante.js'],
    ['seitenstapel', 'seitenstapel.js'],
    ['laschenrampe', 'laschenrampe.js'],
    ['falzgelaender', 'falzgelaender.js'],
    ['knickkeil', 'knickkeil.js'],
    ['faltwand', 'faltwand.js'],
    ['lesezeichentor', 'lesezeichentor.js'],
    ['fussnotenmarker', 'fussnotenmarker.js'],
    ['einbandblende', 'einbandblende.js'],
    ['kontrollring', 'kontrollring.js'],
    ['papierkarpfen', 'papierkarpfen.js'],
    ['stehfaecher', 'stehfaecher.js'],
    ['falzstreifen', 'falzstreifen.js'],
    // --- Set-Dressing-Erweiterung (Level 8) ---
    ['regalwand', 'regalwand.js', 'createFaltbuchBookshelf'],
    ['buecherstapel', 'buecherstapel.js', 'createFaltbuchBookStack'],
    ['tintenfass', 'tintenfass.js', 'createFaltbuchInkwell'],
    ['papierlaterne', 'papierlaterne.js', 'createFaltbuchPaperLantern'],
    ['papierbaum', 'papierbaum.js', 'createFaltbuchPopUpTree'],
    ['papierkranich', 'papierkranich.js', 'createFaltbuchPaperCrane'],
    ['papiergras', 'papiergras.js', 'createFaltbuchPaperGrass'],
    ['faltpavillon', 'faltpavillon.js', 'createFaltbuchFoldPavilion'],
    ['lesezeichenfahne', 'lesezeichenfahne.js', 'createFaltbuchBookmarkBanner'],
    ['seitenrolle', 'seitenrolle.js', 'createFaltbuchPageRoll'],
  ],
});

build({
  relDir: 'tiefbecken',
  globalName: 'TIEFBECKEN_ASSETS',
  eventName: 'tiefbecken-assets-ready',
  outFile: 'tiefbecken-assets.bundle.js',
  extra: 'window.TIEFBECKEN_READY = true;',
  list: [
    ['beckenfliese', 'beckenfliese.js', 'createTiefbeckenPoolTile'],
    ['promenadenblock', 'promenadenblock.js', 'createTiefbeckenDeckBlock'],
    ['beckenrampe', 'beckenrampe.js', 'createTiefbeckenPoolRamp'],
    ['beckengelaender', 'beckengelaender.js', 'createTiefbeckenPoolRail'],
    ['hallenwand', 'hallenwand.js', 'createTiefbeckenHallWall'],
    ['spindwand', 'spindwand.js', 'createTiefbeckenLockerScreen'],
    ['startblock', 'startblock.js', 'createTiefbeckenStartBlockCover'],
    ['umkleidebogen', 'umkleidebogen.js', 'createTiefbeckenChangingArch'],
    ['bahnenstreifen', 'bahnenstreifen.js', 'createTiefbeckenLaneStripe'],
    ['wendeuhr', 'wendeuhr.js', 'createTiefbeckenPaceClock'],
    ['oberlicht', 'oberlicht.js', 'createTiefbeckenSkylight'],
    ['wendemarke', 'wendemarke.js', 'createTiefbeckenTurnMark'],
    ['staffelboje', 'staffelboje.js', 'createTiefbeckenRelayBuoy'],
    ['staffelstation', 'staffelstation.js', 'createTiefbeckenRelayStation'],
    // --- Set-Dressing-Erweiterung (Level 9) ---
    ['springbrunnen', 'springbrunnen.js', 'createTiefbeckenFountain'],
    ['kabine', 'kabine.js', 'createTiefbeckenCabin'],
    ['liegestuhl', 'liegestuhl.js', 'createTiefbeckenDeckChair'],
    ['sonnenschirm', 'sonnenschirm.js', 'createTiefbeckenParasol'],
    ['topfpalme', 'topfpalme.js', 'createTiefbeckenPottedPalm'],
    ['anschlagtafel', 'anschlagtafel.js', 'createTiefbeckenNoticeBoard'],
    ['trinkbrunnen', 'trinkbrunnen.js', 'createTiefbeckenDrinkingFountain'],
    ['waeschewagen', 'waeschewagen.js', 'createTiefbeckenLaundryCart'],
    ['schwimmring', 'schwimmring.js', 'createTiefbeckenLifebuoy'],
    ['wandrelief', 'wandrelief.js', 'createTiefbeckenWallRelief'],
    ['mosaikstern', 'mosaikstern.js', 'createTiefbeckenMosaicStar'],
  ],
});

build({
  relDir: 'lichtspiel',
  globalName: 'LICHTSPIEL_ASSETS',
  eventName: 'lichtspiel-assets-ready',
  outFile: 'lichtspiel-assets.bundle.js',
  extra: 'window.LICHTSPIEL_READY = true;',
  list: [
    ['bodenkachel', 'bodenkachel.js', 'createLichtspielFloorTile'],
    ['studiowand', 'studiowand.js', 'createLichtspielStudioWall'],
    ['kulissenwand', 'kulissenwand.js', 'createLichtspielSceneryWall'],
    ['durchgangsrahmen', 'durchgangsrahmen.js', 'createLichtspielPassageFrame'],
    ['spawnblende', 'spawnblende.js', 'createLichtspielSpawnScreen'],
    ['requisitenstapel', 'requisitenstapel.js', 'createLichtspielPropStack'],
    ['regengiebel', 'regengiebel.js', 'createLichtspielRainGables'],
    ['salonfaecher', 'salonfaecher.js', 'createLichtspielSalonFan'],
    ['haengeklappe', 'haengeklappe.js', 'createLichtspielOverheadClapper'],
    ['schienenmarke', 'schienenmarke.js', 'createLichtspielCameraTrackMark'],
    ['atelierleuchte', 'atelierleuchte.js', 'createLichtspielStudioLamp'],
    ['belichtungspult', 'belichtungspult.js', 'createLichtspielExposureConsole'],
    ['belichtungsfeld', 'belichtungsfeld.js', 'createLichtspielExposurePad'],
    ['belichtungsanzeige', 'belichtungsanzeige.js', 'createLichtspielExposureDisplay'],
    // Neue Set-Dressing-Modelle (Level-Ausbau 26.12.2026).
    ['scheinwerferturm', 'scheinwerferturm.js', 'createLichtspielSpotlightTower'],
    ['projektor', 'projektor.js', 'createLichtspielProjector'],
    ['kameradolly', 'kameradolly.js', 'createLichtspielCameraDolly'],
    ['filmrollen', 'filmrollen.js', 'createLichtspielFilmReels'],
    ['regiestuhl', 'regiestuhl.js', 'createLichtspielDirectorChair'],
    ['kabeltrommel', 'kabeltrommel.js', 'createLichtspielCableDrum'],
    ['requisitenkoffer', 'requisitenkoffer.js', 'createLichtspielPropTrunk'],
    ['kleiderstaender', 'kleiderstaender.js', 'createLichtspielWardrobeRack'],
    ['kulissenbaum', 'kulissenbaum.js', 'createLichtspielSceneryTree'],
    ['schminktisch', 'schminktisch.js', 'createLichtspielVanity'],
    ['filmplakat', 'filmplakat.js', 'createLichtspielFilmPoster'],
    ['salonfluegel', 'salonfluegel.js', 'createLichtspielStagePiano'],
    ['buehnenrampe', 'buehnenrampe.js', 'createLichtspielStageRamp'],
    ['teppichlaeufer', 'teppichlaeufer.js', 'createLichtspielCarpet'],
    ['lichttraverse', 'lichttraverse.js', 'createLichtspielLightTruss'],
    ['fernsilhouette', 'fernsilhouette.js', 'createLichtspielFarSilhouette'],
  ],
});

build({
  relDir: 'scherbenhof',
  globalName: 'SCHERBENHOF_ASSETS',
  eventName: 'scherbenhof-assets-ready',
  outFile: 'scherbenhof-assets.bundle.js',
  extra: 'window.SCHERBENHOF_READY = true;',
  list: [
    ['hofkachel', 'hofkachel.js', 'createScherbenhofFloorTile'],
    ['hofmauer', 'hofmauer.js', 'createScherbenhofCourtyardWall'],
    ['spielfliese', 'spielfliese.js', 'createScherbenhofClaimTile'],
    ['rastertafel', 'rastertafel.js', 'createScherbenhofGridDisplay'],
    ['spawnblende', 'spawnblende.js', 'createScherbenhofSpawnScreen'],
    ['mosaikwand', 'mosaikwand.js', 'createScherbenhofMosaicScreen'],
    ['brueckenrampe', 'brueckenrampe.js', 'createScherbenhofBridgeRamp'],
    ['brueckendeck', 'brueckendeck.js', 'createScherbenhofBridgeDeck'],
    ['brueckengelaender', 'brueckengelaender.js', 'createScherbenhofBridgeRail'],
    ['brueckenpfeiler', 'brueckenpfeiler.js', 'createScherbenhofBridgePier'],
    ['sonnenrelief', 'sonnenrelief.js', 'createScherbenhofSunRelief'],
    ['wellenrelief', 'wellenrelief.js', 'createScherbenhofWaveRelief'],
    ['kachelband', 'kachelband.js', 'createScherbenhofWayfindingBand'],
    ['wandlaterne', 'wandlaterne.js', 'createScherbenhofWallLantern'],
    ['tontopf', 'tontopf.js', 'createScherbenhofClayPot'],
    ['scherbenhaufen', 'scherbenhaufen.js', 'createScherbenhofShardPile'],
    ['trockengestell', 'trockengestell.js', 'createScherbenhofDryingRack'],
    ['brennofen', 'brennofen.js', 'createScherbenhofKiln'],
    ['fliesenwagen', 'fliesenwagen.js', 'createScherbenhofTileCart'],
    ['glasurfass', 'glasurfass.js', 'createScherbenhofGlazeBarrel'],
    ['fliesenstapel', 'fliesenstapel.js', 'createScherbenhofTileStack'],
    ['keramikvase', 'keramikvase.js', 'createScherbenhofCeramicVase'],
    ['palettenhocker', 'palettenhocker.js', 'createScherbenhofPainterStool'],
    ['torscheibe', 'torscheibe.js', 'createScherbenhofShardDisc'],
  ],
});

build({
  relDir: 'klanggarten',
  globalName: 'KLANGGARTEN_ASSETS',
  eventName: 'klanggarten-assets-ready',
  outFile: 'klanggarten-assets.bundle.js',
  extra: 'window.KLANGGARTEN_READY = true;',
  list: [
    ['gartenkachel', 'gartenkachel.js', 'createKlanggartenFloorTile'],
    ['gartenmauer', 'gartenmauer.js', 'createKlanggartenGardenWall'],
    ['resonanzring', 'resonanzring.js', 'createKlanggartenResonanceRing'],
    ['resonanzportal', 'resonanzportal.js', 'createKlanggartenResonancePortal'],
    ['taktanzeige', 'taktanzeige.js', 'createKlanggartenRingDisplay'],
    ['schallsegel', 'schallsegel.js', 'createKlanggartenAcousticScreen'],
    ['klangbank', 'klangbank.js', 'createKlanggartenSoundBench'],
    ['spawnblende', 'spawnblende.js', 'createKlanggartenSpawnScreen'],
    ['spawnmarke', 'spawnmarke.js', 'createKlanggartenSpawnMarker'],
    ['faecherharfe', 'faecherharfe.js', 'createKlanggartenFanHarp'],
    ['bronzering', 'bronzering.js', 'createKlanggartenBronzeRing'],
    ['stimmgabel', 'stimmgabel.js', 'createKlanggartenTuningFork'],
    ['leitband', 'leitband.js', 'createKlanggartenWayfindingBand'],
    ['partiturtafel', 'partiturtafel.js', 'createKlanggartenScoreboard'],
    ['metronom', 'metronom.js', 'createKlanggartenMetronome'],
    ['windspiel', 'windspiel.js', 'createKlanggartenWindChime'],
    ['brunnen', 'brunnen.js', 'createKlanggartenBasin'],
    ['gartenlaterne', 'gartenlaterne.js', 'createKlanggartenLantern'],
    ['schilfhalme', 'schilfhalme.js', 'createKlanggartenReeds'],
    ['pauke', 'pauke.js', 'createKlanggartenKettleDrum'],
  ],
});

build({
  relDir: 'schneekehre',
  globalName: 'SCHNEEKEEHRE_ASSETS',
  eventName: 'schneekehre-assets-ready',
  outFile: 'schneekehre-assets.bundle.js',
  extra: 'window.SCHNEEKEEHRE_READY = true;',
  list: [
    ['grundplatte', 'grundplatte.js', 'createSchneekehreGrundplatte'],
    ['randkulisse', 'randkulisse.js', 'createSchneekehreRandkulisse'],
    ['schlittenbahn', 'schlittenbahn.js', 'createSchneekehreSchlittenbahn'],
    ['zugschlitten', 'zugschlitten.js', 'createSchneekehreZugschlitten'],
    ['zielbucht', 'zielbucht.js', 'createSchneekehreZielbucht'],
    ['startchalet', 'startchalet.js', 'createSchneekehreStartchalet'],
    ['spawnmarker', 'spawnmarker.js', 'createSchneekehreSpawnmarker'],
    ['terrasse', 'terrasse.js', 'createSchneekehreTerrasse'],
    ['terrassenrampe', 'terrassenrampe.js', 'createSchneekehreTerrassenrampe'],
    ['laubensteg', 'laubensteg.js', 'createSchneekehreLaubensteg'],
    ['marktstand', 'marktstand.js', 'createSchneekehreMarktstand'],
    ['schneebank', 'schneebank.js', 'createSchneekehreSchneebank'],
    ['dorfuhrbogen', 'dorfuhrbogen.js', 'createSchneekehreDorfuhrbogen'],
    ['ziellaterne', 'ziellaterne.js', 'createSchneekehreZiellaterne'],
    ['tanne', 'tanne.js', 'createSchneekehreTanne'],
    ['schneemann', 'schneemann.js', 'createSchneekehreSnowman'],
    ['holzstapel', 'holzstapel.js', 'createSchneekehreWoodpile'],
    ['dorfbrunnen', 'dorfbrunnen.js', 'createSchneekehreWell'],
    ['wegelaterne', 'wegelaterne.js', 'createSchneekehreStreetLantern'],
    ['rodelschlitten', 'rodelschlitten.js', 'createSchneekehreSledRack'],
  ],
});

build({
  relDir: 'siegelbank',
  globalName: 'SIEGELBANK_ASSETS',
  eventName: 'siegelbank-assets-ready',
  outFile: 'siegelbank-assets.bundle.js',
  extra: 'window.SIEGELBANK_READY = true;',
  list: [
    // Fundament: 96 × 72 × 1 m Terrazzo-Platte (x −48…48, z −36…36, Oberkante y = 0)
    // mit drei markierten Routen-Streifen (x = −30, 0, +30) und Messing-Einlagen.
    ['fundament', 'fundament.js'],
    ['randwand', 'randwand.js'],
    ['spawnfoyer', 'spawnfoyer.js'],
    ['schalterwand', 'schalterwand.js'],
    ['pfeilerpaar', 'pfeilerpaar.js'],
    ['bankinsel', 'bankinsel.js'],
    ['querpassage', 'querpassage.js'],
    ['seitengalerie', 'seitengalerie.js'],
    ['galerietreppe', 'galerietreppe.js'],
    ['siegelstation', 'siegelstation.js'],
    ['stempeluhr', 'stempeluhr.js'],
    ['messinggitter', 'messinggitter.js'],
    ['zahlentafel', 'zahlentafel.js'],
    ['ablauftafel', 'ablauftafel.js'],
    ['tresortuer', 'tresortuer.js', 'createSiegelbankVaultDoor'],
    ['marmorbueste', 'marmorbueste.js', 'createSiegelbankBust'],
    ['stehleuchte', 'stehleuchte.js', 'createSiegelbankFloorLamp'],
    ['palmkube', 'palmkube.js', 'createSiegelbankPlanter'],
    ['standuhr', 'standuhr.js', 'createSiegelbankGrandfatherClock'],
    ['schirmstaender', 'schirmstaender.js', 'createSiegelbankUmbrellaStand'],
  ],
});

build({
  relDir: 'meridian',
  globalName: 'MERIDIAN_ASSETS',
  eventName: 'meridian-assets-ready',
  outFile: 'meridian-assets.bundle.js',
  extra: 'window.MERIDIAN_READY = true;',
  list: [
    // Feldboden: 120 × 88 × 0,8 m, Oberkante y = 0.
    ['feldboden', 'feldboden.js'],
    ['randzaun', 'randzaun.js'],
    ['startlaube', 'starlaube.js'],
    ['spawnblende', 'spawnblende.js'],
    ['peilsockel', 'peilsockel.js'],
    ['peilpult', 'peilpult.js'],
    ['messstele', 'messstele.js'],
    ['randterrasse', 'randterrasse.js'],
    ['terrassenrampe', 'terrassenrampe.js'],
    ['platzbelag', 'platzbelag.js'],
    ['windmauer', 'windmauer.js'],
    ['quertritt', 'quertritt.js'],
    ['reihenanzeiger', 'reihenanzeiger.js'],
    ['deckungsblock', 'deckungsblock.js'],
    // Zweite Etage (Level 15): Hochgerüst 16 × 10 m, Deck y = 12 m, Aufzug, Leiter.
    ['hochgeruest', 'hochgeruest.js'],
    ['leiter', 'leiter.js'],
    ['aufzug', 'aufzug.js'],
    // Dressing-Erweiterung (Dezember 2026): Vermessungs-Set und Hero-Landmarken.
    ['vermessungsstange', 'vermessungsstange.js'],
    ['theodolit', 'theodolit.js'],
    ['windfahne', 'windfahne.js'],
    ['kompassrose', 'kompassrose.js'],
    ['fahnenmast', 'fahnenmast.js'],
    ['steincairn', 'steincairn.js'],
    ['armillarsphaere', 'armillarsphaere.js'],
    ['markenstein', 'markenstein.js'],
  ],
});

build({
  relDir: 'ruecklauf',
  globalName: 'RUECKLAUF_ASSETS',
  eventName: 'ruecklauf-assets-ready',
  outFile: 'ruecklauf-assets.bundle.js',
  extra: 'window.RUECKLAUF_READY = true;',
  list: [
    // Hallenboden: 108 × 84 × 1 m, Oberkante y = 0; Hallenschale: 108 × 12 × 84 m.
    ['hallenboden', 'hallenboden.js'],
    ['hallenschale', 'hallenschale.js'],
    // Datei heißt in Models/js/ruecklauf/ starbucht.js (Fabrik createRuecklaufStartbucht).
    ['startbucht', 'starbucht.js'],
    ['blickblende', 'blickblende.js'],
    ['seitengang', 'seitengang.js'],
    ['quergang', 'quergang.js'],
    ['sortierweiche', 'sortierweiche.js'],
    ['bedienpult', 'bedienpult.js'],
    ['auslaufband', 'auslaufband.js'],
    ['rueckgabemulde', 'rueckgabemulde.js'],
    ['gepaeckstapel', 'gepaeckstapel.js'],
    ['wartungssteg', 'wartungssteg.js'],
    ['stegtreppe', 'stegtreppe.js'],
    ['fundtafel', 'fundtafel.js'],
    // Dressing-Erweiterung (Dezember 2026): Bahnhofsdressing und Sündenuhr.
    ['gepaeckkarren', 'gepaeckkarren.js'],
    ['schildgantry', 'schildgantry.js'],
    ['suenderuhr', 'suenderuhr.js'],
    ['hallenbank', 'hallenbank.js'],
    ['planencluster', 'planencluster.js'],
    ['lichtband', 'lichtband.js'],
    ['stuetzsaeule', 'stuetzsaeule.js'],
    ['signalampel', 'signalampel.js'],
  ],
});

build({
  relDir: 'freifahrt',
  globalName: 'FREIFAHRT_ASSETS',
  eventName: 'freifahrt-assets-ready',
  outFile: 'freifahrt-assets.bundle.js',
  extra: 'window.FREIFAHRT_READY = true;',
  list: [
    // Festplatzboden: 84 × 68 × 0,4 m, Oberkante y = 0.
    ['festplatzboden', 'festplatzboden.js'],
    ['platzabschluss', 'platzabschluss.js'],
    ['startpavillon', 'startpavillon.js'],
    ['ausgangsblende', 'ausgangsblende.js'],
    ['karussellkern', 'karussellkern.js'],
    ['karussellkrone', 'karussellkrone.js'],
    ['ringsegment', 'ringsegment.js'],
    ['fahrkartenknipser', 'fahrkartenknipser.js'],
    ['paaranzeige', 'paaranzeige.js'],
    ['losbude', 'losbude.js'],
    ['seitenpodest', 'seitenpodest.js'],
    // Datei heißt in Models/js/freifahrt/ podestrampe.js (Fabrik createPodestRampe).
    ['podestrampe', 'podestrampe.js'],
    ['festplatzbogen', 'festplatzbogen.js'],
    ['zuckerwagen', 'zuckerwagen.js'],
    // --- Set-Dressing-Erweiterung (Level 17, Dezember 2026) ---
    ['riesenrad', 'riesenrad.js'],
    ['laterne', 'laterne.js'],
    ['ballonstand', 'ballonstand.js'],
    ['schiessstand', 'schiessstand.js'],
    ['bierbank', 'bierbank.js'],
    ['zauer', 'zauer.js'],
    ['kistentrupp', 'kistentrupp.js'],
    ['wimpelkette', 'wimpelkette.js'],
    ['ballonbueschel', 'ballonbueschel.js'],
  ],
});

build({
  relDir: 'pegelwerk',
  globalName: 'PEGELWERK_ASSETS',
  eventName: 'pegelwerk-assets-ready',
  outFile: 'pegelwerk-assets.bundle.js',
  extra: 'window.PEGELWERK_READY = true;',
  list: [
    // Hallenboden: 88 × 64 × 0,4 m, Oberkante y = 0.
    ['hallenBoden', 'hallenBoden.js'],
    ['hallenAbschluss', 'hallenAbschluss.js'],
    ['pumpenHaus', 'pumpenHaus.js'],
    ['ausgangsBlende', 'ausgangsBlende.js'],
    ['kammerWand', 'kammerWand.js'],
    ['laufStreifen', 'laufStreifen.js'],
    ['schleusenPortal', 'schleusenPortal.js'],
    ['druckPult', 'druckPult.js'],
    ['pegelRohr', 'pegelRohr.js'],
    ['rundenAnzeige', 'rundenAnzeige.js'],
    ['querKran', 'querKran.js'],
    ['kranBock', 'kranBock.js'],
    ['wartungsKiste', 'wartungsKiste.js'],
    ['kammerSchild', 'kammerSchild.js'],
    // --- Set-Dressing-Erweiterung (Level 18) ---
    ['ventilrad', 'ventilrad.js'],
    ['druckbehaelter', 'druckbehaelter.js'],
    ['rohrbogen', 'rohrbogen.js'],
    ['kabeltrommel', 'kabeltrommel.js'],
    ['werkzeugwagen', 'werkzeugwagen.js'],
    ['haengeLaterne', 'haengeLaterne.js'],
    ['kistenstapel', 'kistenstapel.js'],
    ['peilLatte', 'peilLatte.js'],
    ['kettenzug', 'kettenzug.js'],
    ['poller', 'poller.js'],
    ['pfuetze', 'pfuetze.js'],
  ],
});
