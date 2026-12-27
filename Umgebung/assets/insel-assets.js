// Bindet die 15 ES-Modul-Exporte aus Models/js/insel an die Seite (Level 4 · Insel-Dschungel).
// Gleiches Muster wie glutwerk-assets.js / wueste-assets.js: Die Module importieren
// 'three'; der Import-Map-Eintrag zeigt auf ./glutwerk-three-shim.js (re-exportiert
// window.THREE).
//
// Hinweis zur Ladereihenfolge: Dies ist ein ES-Modul und läuft daher erst NACH den
// klassischen <script>-Tags (und unter file:/// gar nicht – dort blockiert CORS).
// Für Umgebung/index.html wird deshalb das klassische Bündel
// insel-assets.bundle.js geladen (erzeugt von build-assets.mjs). Wer diese Datei
// per importmap einbindet, muss warten, bis window.INSEL_ASSETS gesetzt und das
// Ereignis 'insel-assets-ready' ausgelöst ist (zusätzlich window.INSEL_READY).
import { createInselBodenKachel } from '../../Models/js/insel/boden-kachel.js';
import { createInselUferkontur, createUferEckstueck } from '../../Models/js/insel/ufer-eckstueck.js';
import { createDschungelboden } from '../../Models/js/insel/dschungelboden.js';
import { createPfadAbschnitt } from '../../Models/js/insel/pfad-abschnitt.js';
import { createWasserflaeche } from '../../Models/js/insel/wasserflaeche.js';
import { createSchaumstreifen } from '../../Models/js/insel/schaumstreifen.js';
import { createKokospalme } from '../../Models/js/insel/kokospalme.js';
import { createDschungelbaum } from '../../Models/js/insel/dschungelbaum.js';
import { createFarnbueschel } from '../../Models/js/insel/farnbueschel.js';
import { createBuschgruppe } from '../../Models/js/insel/buschgruppe.js';
import { createBasaltFelsgruppe } from '../../Models/js/insel/basalt-felsgruppe.js';
import { createTreibholzstamm } from '../../Models/js/insel/treibholzstamm.js';
import { createSteinbogen } from '../../Models/js/insel/steinbogen.js';
import { createRuinenmauer } from '../../Models/js/insel/ruinenmauer.js';

window.INSEL_ASSETS = {
  uferkontur: createInselUferkontur,     // 0  Inselkontur (Kurve)          geschlossene Catmull-Rom-Wasserlinie, Fläche 2.560 m²
  sandTile: createInselBodenKachel,      // 1  Boden-Kachel                 4 × 0,25 × 4   Oberkante y = 0; 'b' folgt der Inselkontur
  shoreCorner: createUferEckstueck,      // 2  Ufer-Eckstück                Küstenband über Kontur-Abschnitten, Selbstplatzierung userData.placement
  jungleFloor: createDschungelboden,     // 3  Dschungelboden               4 × 0,25 × 4   Oberkante y = 0
  pathSection: createPfadAbschnitt,      // 4  Pfadabschnitt                Küstenrunde 2,3 m / Dschungelpfad 1,7 m, Planmodus möglich
  waterSurface: createWasserflaeche,     // 5  Wasserfläche                 128 × 0 × 128  y = −0,12, update(t), setKuestenkontur
  foamStrip: createSchaumstreifen,       // 6  Schaumstreifen               Schaumbänder an der Kontur, update(t)
  palm: createKokospalme,                // 7  Kokospalme                   3,5 × 5,5 × 3,5  Varianten a/b, statisch
  jungleTree: createDschungelbaum,       // 8  Dschungelbaum                5 × 7 × 5      Varianten a…, update(t)
  fern: createFarnbueschel,              // 9  Farnbüschel                  1,4 × 0,8 × 1,4  Varianten a…, update(t)
  bush: createBuschgruppe,               // 10 Buschgruppe                  2,2 × 1,6 × 1,5  Varianten a/b, footprintRadius
  basaltRock: createBasaltFelsgruppe,    // 11 Basalt-Felsgruppe            a flach / b Kap (bis 3,05 hoch), statisch
  driftwood: createTreibholzstamm,       // 12 Treibholzstamm               2,5 × 0,4 × 0,65 entlang X, Varianten a…, statisch
  stoneArch: createSteinbogen,           // 13 Steinbogen                   3,5 × 3 × 0,9  Bogen entlang X, update(t)
  ruinWall: createRuinenmauer,           // 14 Ruinenmauer                  3 × 1,1 × 0,65 entlang X, Varianten a/b, statisch
};

window.INSEL_READY = true;
try {
  window.dispatchEvent(new Event('insel-assets-ready'));
} catch (_) { /* Ereignis ist optional (alte Umgebungen). */ }