// Bindet die 15 ES-Module aus Models/js/wueste an die Seite (Level 3 · Desert Wasteland).
// Gleiches Muster wie glutwerk-assets.js: Die Module importieren 'three'; der
// Import-Map-Eintrag zeigt auf ./glutwerk-three-shim.js (re-exportiert window.THREE).
//
// Hinweis zur Ladereihenfolge: Dies ist ein ES-Modul und läuft daher erst NACH den
// klassischen <script>-Tags. Wer die Karte baut, muss warten, bis dieses Modul
// ausgeführt ist: window.WUESTE_ASSETS ist gesetzt und das Ereignis
// 'wueste-assets-ready' wird auf window ausgelöst (zusätzlich window.WUESTE_READY).
import { createDesertGroundTile } from '../../Models/js/wueste/ground-tile.js';
import { createSandDrift } from '../../Models/js/wueste/sand-drift.js';
import { createRockSlab } from '../../Models/js/wueste/rock-slab.js';
import { createConcreteBlock } from '../../Models/js/wueste/concrete-block.js';
import { createConcreteWall } from '../../Models/js/wueste/concrete-wall.js';
import { createPipeSegment } from '../../Models/js/wueste/pipe-segment.js';
import { createPipeBend } from '../../Models/js/wueste/pipe-bend.js';
import { createPumpUnit } from '../../Models/js/wueste/pump-unit.js';
import { createSedimentTank } from '../../Models/js/wueste/sediment-tank.js';
import { createMaintenanceRamp } from '../../Models/js/wueste/maintenance-ramp.js';
import { createCatwalkModule } from '../../Models/js/wueste/catwalk-module.js';
import { createCatwalkRailing } from '../../Models/js/wueste/catwalk-railing.js';
import { createPumpTower } from '../../Models/js/wueste/pump-tower.js';
import { createScrapPile } from '../../Models/js/wueste/scrap-pile.js';
import { createLadder } from '../../Models/js/wueste/ladder.js';

window.WUESTE_ASSETS = {
  groundTile: createDesertGroundTile,   // 1  Wüstenboden-Kachel       4 × 0,1875 × 4   Oberkante y = 0
  sandDrift: createSandDrift,           // 2  Sandwehe                 4 × 0,6 × 3      Kamm Richtung +Z
  rockSlab: createRockSlab,             // 3  Felsplatte               3 × 0,4 × 2      zentriert, y 0…0,4
  concreteBlock: createConcreteBlock,   // 4  Betonblock               2 × 0,9 × 0,8    zentriert, y 0…0,9
  concreteWall: createConcreteWall,     // 5  Betonwand                4 × 2,6 × 0,5    zentriert (x −2…+2), y 0…2,6
  pipeSegment: createPipeSegment,       // 6  Rohrsegment              4 × 1,2 × 1      entlang X, y 0…1,2
  pipeBend: createPipeBend,             // 7  Rohrbogen                2 × 1,2 × 2      Eintritt −X → Austritt +Z, y 0…1,2
  pumpUnit: createPumpUnit,             // 8  Pumpenaggregat           3 × 2 × 1,8      zentriert, Bedienseite +Z
  sedimentTank: createSedimentTank,     // 9  Sedimenttank             6 × 2,5 × 2,5    zentriert, Ablass +Z
  maintenanceRamp: createMaintenanceRamp, // 10 Wartungsrampe          4 × 8 × 1        Einstieg (z +4, y 0) → Anschluss (z −4, y 1)
  catwalkModule: createCatwalkModule,   // 11 Laufstegmodul            4 × 4 × 1        zentriert, Lauffläche y = 1
  catwalkRailing: createCatwalkRailing, // 12 Laufsteggeländer         4 × 0,15 × 1     entlang X, Fuß bei y = 0 (auf Deck y = 1 setzen)
  pumpTower: createPumpTower,           // 13 Pumpenturm               6 × 6 × 11       zentriert, Leiter auf +Z
  scrapPile: createScrapPile,           // 14 Schrottnest              2,5 × 0,8 × 1,8  zentriert, y 0…0,8
  ladder: createLadder,                 // 15 Wartungsleiter           0,6 × 1,5 × 0,2  Fuß y = 0, Einstieg +Z, Deck −Z (Lauffläche y = 1)
};

window.WUESTE_READY = true;
try {
  window.dispatchEvent(new Event('wueste-assets-ready'));
} catch (_) { /* Ereignis ist optional (alte Umgebungen). */ }
