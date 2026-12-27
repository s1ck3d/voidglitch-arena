/* Node-Ladecheck: lädt three.min.js + alle Asset-Dateien, baut jedes Asset,
   prüft Dreieckszahl, userData.interaction und update(dt,t). Aufruf:
   node load-test.mjs   (im Ordner Umgebung/assets) */
import { createRequire } from 'node:module';
import { readFileSync, readdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const require = createRequire(import.meta.url);
// three.min.js ist UMD; package.json des Projekts ist "type":"module",
// also direkt per Function-Shim laden statt require().
const threeCode = readFileSync(join(here, '../../Models/js/vendor/three.min.js'), 'utf8');
const threeModule = { exports: {} };
new Function('module', 'exports', 'require', threeCode)(threeModule, threeModule.exports, require);
const THREE = threeModule.exports;
if (!THREE || !THREE.Group) throw new Error('three.min.js konnte nicht geladen werden');

// Minimal-DOM für die IIFE-Skripte (nur window nötig)
globalThis.window = globalThis;

const files = readdirSync(here).filter((f) => f.endsWith('.js') && f !== 'manifest.js');
files.sort();

let failures = 0;
const results = [];
for (const file of files) {
  try {
    const code = readFileSync(join(here, file), 'utf8');
    // Klassisches Skript ohne module-System: eval mit window-Vorbereitung
    new Function('window', 'THREE', code)(globalThis, THREE);
  } catch (e) {
    console.error(`FEHLER beim Laden von ${file}: ${e.message}`);
    failures++;
    continue;
  }
}

const registry = globalThis.MOON_ASSETS || {};
const ids = Object.keys(registry).sort();
if (ids.length === 0) {
  console.error('KEINE Assets registriert (window.MOON_ASSETS leer)');
  process.exit(1);
}

for (const id of ids) {
  try {
    const g = registry[id](THREE, {});
    if (!g || !g.isObject3D) throw new Error('Rückgabe ist kein THREE.Object3D');
    let tris = 0, meshes = 0, mats = new Set();
    g.traverse((o) => {
      if (o.isMesh) {
        meshes++;
        mats.add(o.material.uuid);
        const geo = o.geometry;
        const per = geo.index ? geo.index.count / 3 : geo.attributes.position.count / 3;
        tris += per * (o.isInstancedMesh ? o.count : 1);
      }
    });
    tris = Math.round(tris);
    const inter = g.userData.interaction;
    const hasUpdate = typeof g.userData.update === 'function';
    // update einmal ausführen darf nicht werfen
    if (hasUpdate) g.userData.update(0.016, 1.0);
    // bbox prüfen: Ursprung sollunten-in-Mitte sein
    const box = new THREE.Box3().setFromObject(g);
    const ok = tris < 10000 && inter && inter.kind && Array.isArray(inter.enterPoints) && inter.enterPoints.length > 0;
    if (!ok) failures++;
    results.push({
      id, tris, meshes, materials: mats.size, update: hasUpdate,
      kind: inter ? inter.kind : '-', prompt: inter ? inter.prompt : '-',
      minY: +box.min.y.toFixed(2), size: [box.max.x - box.min.x, box.max.y - box.max.y + (box.max.y - box.min.y), box.max.z - box.min.z].map((v) => +v.toFixed(2)),
      ok
    });
  } catch (e) {
    failures++;
    results.push({ id, error: e.message, ok: false });
  }
}

console.log('Asset | Dreiecke | Meshes | Mat | Update | Art | Prompt | minY | Größe(x,y,z) | OK');
for (const r of results) {
  if (r.error) { console.log(`${r.id} | FEHLER: ${r.error}`); continue; }
  console.log(`${r.id} | ${r.tris} | ${r.meshes} | ${r.materials} | ${r.update} | ${r.kind} | ${r.prompt} | ${r.minY} | ${r.size.join('×')} | ${r.ok ? 'ja' : 'NEIN'}`);
}
console.log(failures === 0 ? `Ladecheck OK: ${results.length} Assets.` : `Ladecheck: ${failures} Problem(e).`);
process.exit(failures === 0 ? 0 : 1);