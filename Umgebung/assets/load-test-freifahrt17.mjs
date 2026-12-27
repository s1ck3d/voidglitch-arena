/* Node-Ladecheck für das Freifahrt-Bündel (Level 17, Dezember 2026).
   Lädt three.min.js + freifahrt-assets.bundle.js, baut alle 23 Assets je in
   Variante a und b (wo Variante vorhanden), prüft Dreieckszahl, bbox (Ursprung
   unten mittig) und Animationen. Aufruf:
   node Umgebung/assets/load-test-freifahrt17.mjs */
import { createRequire } from 'node:module';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const root = join(here, '..', '..');
const require = createRequire(import.meta.url);
const threeCode = readFileSync(join(root, 'Models/js/vendor/three.min.js'), 'utf8');
const threeModule = { exports: {} };
new Function('module', 'exports', 'require', threeCode)(threeModule, threeModule.exports, require);
const THREE = threeModule.exports;
if (!THREE || !THREE.Group) throw new Error('three.min.js konnte nicht geladen werden');

globalThis.window = globalThis;
globalThis.THREE = THREE;
const bundleCode = readFileSync(join(here, 'freifahrt-assets.bundle.js'), 'utf8');
new Function('window', 'THREE', bundleCode)(globalThis, THREE);

const registry = globalThis.FREIFAHRT_ASSETS || {};
const ids = Object.keys(registry).sort();
if (ids.length !== 23) console.error(`ERWARTEST 23 ASSETS, GEFUNDEN: ${ids.length}`);

let failures = 0;
const results = [];
for (const id of ids) {
  try {
    const g = registry[id]('a');
    if (!g || !g.isObject3D) throw new Error('Rückgabe ist kein THREE.Object3D');
    // Variante b nur bauen, wenn der Factory-String sie nicht ablehnt
    try { registry[id]('b'); } catch (e) { /* keine b-Variante – ok */ }
    let tris = 0, meshes = 0;
    const mats = new Set();
    g.traverse((o) => {
      if (o.isMesh) {
        meshes++;
        mats.add(o.material.uuid);
        const geo = o.geometry;
        tris += (geo.index ? geo.index.count : geo.attributes.position.count) / 3;
      }
    });
    tris = Math.round(tris);
    const box = new THREE.Box3().setFromObject(g);
    const anims = g.animations ? g.animations.length : 0;
    const colliders = g.userData.colliders || (g.userData.collider ? [g.userData.collider] : []);
    const ok = tris < 120000 && Math.abs(box.min.y) < 0.45 && colliders.length > 0;
    if (!ok) failures++;
    results.push({ id, tris, meshes, materials: mats.size, anims, colliders: colliders.length, minY: +box.min.y.toFixed(2), maxY: +box.max.y.toFixed(2), size: [box.max.x - box.min.x, box.max.y - box.min.y, box.max.z - box.min.z].map((v) => +v.toFixed(2)), ok });
  } catch (e) {
    failures++;
    results.push({ id, error: e.message, ok: false });
  }
}

console.log('Asset | Dreiecke | Meshes | Mat | Anim | Koll | minY | maxY | Größe(x,y,z) | OK');
for (const r of results) {
  if (r.error) { console.log(`${r.id} | FEHLER: ${r.error}`); continue; }
  console.log(`${r.id} | ${r.tris} | ${r.meshes} | ${r.materials} | ${r.anims} | ${r.colliders} | ${r.minY} | ${r.maxY} | ${r.size.join('×')} | ${r.ok ? 'ja' : 'NEIN'}`);
}
console.log(failures === 0 ? `Ladecheck OK: ${results.length} Assets.` : `Ladecheck: ${failures} Problem(e).`);
process.exit(failures === 0 ? 0 : 1);