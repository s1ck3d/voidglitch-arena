/* Spawn-Blick-Test für Freifahrt (Level 17) – Node, ohne Browser/Screenshot.
   Prüft den ersten Frame nach dem Spawn rechnerisch (gleiche Kameramathik
   wie Umgebung/game.js updateCamera):
   1. Kameraposition je Spawn (4,8 m hinter, pitch 0,12) liegt in keiner
      Solid-Box (Dachzone/Pavillon) – Ursache des „grauen Kastens“.
   2. Kein Spawn-Punkt steht in einer Kollision (Solid + Spieler-Radius).
   3. Kein Hindernis zwischen Kamera und Blickziel (Raycast gegen die
      gebauten Meshes): Ost-Pavillon → Riesenrad, West-Pavillon → Karussell.
   4. Blickziel steht im Bild (Winkel zur Blickrichtung ≤ 0,7 rad).
   5. Spawn-Positionen sind 180°-rotationssymmetrisch ((x, z) → (−x, −z)).
   Aufruf: node Umgebung/assets/test-spawnblick-freifahrt.mjs */
import { createRequire } from 'node:module';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const root = join(here, '..', '..');
const require = createRequire(import.meta.url);

// --- three.min.js laden (wie load-test-freifahrt17.mjs) --------------------
const threeCode = readFileSync(join(root, 'Models/js/vendor/three.min.js'), 'utf8');
const threeModule = { exports: {} };
new Function('module', 'exports', 'require', threeCode)(threeModule, threeModule.exports, require);
const THREE = threeModule.exports;
if (!THREE || !THREE.Group) throw new Error('three.min.js konnte nicht geladen werden');

// --- Browser-Stubs (paaranzeige/fireflies nutzen 2D-Canvas) ------------------
const ctxStub = new Proxy(function () {}, {
  get(t, k) {
    if (k === 'measureText') return () => ({ width: 0 });
    return () => ctxStub;
  },
  set() { return true; },
});
const makeCanvas = () => ({
  width: 0, height: 0, style: {},
  getContext: () => ctxStub,
  addEventListener() {},
});
globalThis.document = { createElement: () => makeCanvas() };
globalThis.location = { search: '' };      // ohne ?map=freifahrt: Rim-Polling aus
globalThis.window = globalThis;
globalThis.THREE = THREE;

// --- Bündel + Karten-Builder laden -------------------------------------------
const bundleCode = readFileSync(join(here, 'freifahrt-assets.bundle.js'), 'utf8');
new Function('window', 'THREE', bundleCode)(globalThis, THREE);
const A = globalThis.FREIFAHRT_ASSETS;
if (!A || !A.startpavillon) throw new Error('FREIFAHRT_ASSETS fehlt');

const mapCode = readFileSync(join(here, '..', 'freifahrt.js'), 'utf8');
new Function('window', mapCode)(globalThis);
if (!globalThis.Freifahrt || !globalThis.Freifahrt.build) throw new Error('window.Freifahrt.build fehlt');

const scene = new THREE.Scene();
const world = globalThis.Freifahrt.build(THREE, scene, A);
scene.updateMatrixWorld(true);

// --- Kameramathik aus Umgebung/game.js updateCamera --------------------------
const CAM_DIST = 4.8, CAM_PITCH = 0.12, EYE = 1.35, CAM_LIFT = 1.1;
function cameraAt(sp) {
  const feetY = typeof world.heightAt === 'function' ? world.heightAt(sp.x, sp.z) : 0;
  const dx = Math.sin(sp.yaw) * Math.cos(CAM_PITCH);
  const dy = -Math.sin(CAM_PITCH);
  const dz = Math.cos(sp.yaw) * Math.cos(CAM_PITCH);
  return new THREE.Vector3(
    sp.x - dx * CAM_DIST,
    feetY + EYE + CAM_LIFT - dy * CAM_DIST,
    sp.z - dz * CAM_DIST,
  );
}

// --- Solid-Tests (Box mit yaw, ggf. bottom) ----------------------------------
function inSolidBox(s, x, z, pad) {
  if (s.shape !== 'box') return false;
  const c = Math.cos(s.yaw || 0), sn = Math.sin(s.yaw || 0);
  const ddx = x - s.x, ddz = z - s.z;
  const lx = ddx * c - ddz * sn, lz = ddx * sn + ddz * c;
  return Math.abs(lx) <= s.hx + pad && Math.abs(lz) <= s.hz + pad;
}
function solidAt(x, y, z, pad) {
  for (const s of world.solids) {
    if (s.shape !== 'box') continue;
    const bottom = s.bottom != null ? s.bottom : -Infinity;
    if (y < bottom - pad || y > s.top + pad) continue;
    if (inSolidBox(s, x, z, pad)) return s;
  }
  return null;
}

// --- Raycast-Helfer ----------------------------------------------------------
const raycaster = new THREE.Raycaster();
const meshes = [];
world.group.traverse((o) => { if (o.isMesh && o.geometry && o.geometry.attributes && o.geometry.attributes.position) meshes.push(o); });
function rayBlocker(from, to, frei) {
  const dir = new THREE.Vector3().subVectors(to, from);
  const dist = dir.length();
  raycaster.set(from, dir.normalize());
  raycaster.near = 0.05;
  raycaster.far = Math.max(0.1, dist - frei);
  const hits = raycaster.intersectObjects(meshes, false);
  return hits.length ? hits[0] : null;
}

// --- Blickziele ---------------------------------------------------------------
const RIESENRAD_X = -26, RIESENRAD_Z = -63, RIESENRAD_TOP = 18.2; // Rad ≤ 17,9 m
const ZIELE = {
  ost: { name: 'Riesenrad (Radspitze)', p: new THREE.Vector3(RIESENRAD_X, RIESENRAD_TOP, RIESENRAD_Z) },
  west: { name: 'Karussellkrone (Nordkante)', p: new THREE.Vector3(0, 9.6, -5) },
};

let fehler = 0;
const zeilen = [];
const spawns = world.spawns;
if (!spawns || spawns.length !== 8) {
  console.error(`FEHLER: erwartet 8 Spawns, gefunden ${spawns ? spawns.length : 0}`);
  process.exit(1);
}

for (const sp of spawns) {
  const pav = sp.x > 0 ? 'ost' : 'west';
  const ziel = ZIELE[pav];
  const cam = cameraAt(sp);

  // 1 · Kamera in keiner Solid-Box (Dachzone = „grauer Kasten“)
  const camSolid = solidAt(cam.x, cam.y, cam.z, 0.05);
  // 2 · Spawn-Punkt nicht in Kollision (Radius 0,45)
  const feetSolid = solidAt(sp.x, 0.1, sp.z, 0.45);

  // 3 · Hindernis zwischen Kamera und Ziel
  const blocker = rayBlocker(cam, ziel.p, 2.5);

  // 4 · Ziel im Bild (Winkel zur Blickrichtung)
  const view = new THREE.Vector3(
    Math.sin(sp.yaw) * Math.cos(CAM_PITCH),
    -Math.sin(CAM_PITCH),
    Math.cos(sp.yaw) * Math.cos(CAM_PITCH),
  );
  const toZiel = new THREE.Vector3().subVectors(ziel.p, cam).normalize();
  const winkel = view.angleTo(toZiel);

  const ok = !camSolid && !feetSolid && !blocker && winkel <= 0.7;
  if (!ok) fehler++;
  zeilen.push({
    spawn: `(${sp.x.toFixed(1)}, ${sp.z.toFixed(1)})`,
    pav, yaw: sp.yaw.toFixed(3),
    kamera: `(${cam.x.toFixed(2)}, ${cam.y.toFixed(2)}, ${cam.z.toFixed(2)})`,
    kameraBox: camSolid ? (camSolid.pavillonTeil || camSolid.startpavillon ? 'DACHZONE' : 'SOLID') : 'frei',
    spawnKollision: feetSolid ? (feetSolid.pavillonTeil || 'SOLID') : 'frei',
    blocker: blocker ? `${blocker.object.name || blocker.object.parent.name} @ ${blocker.distance.toFixed(1)} m (${blocker.point.x.toFixed(1)}, ${blocker.point.y.toFixed(1)}, ${blocker.point.z.toFixed(1)})` : 'kein',
    zielWinkel: winkel.toFixed(3),
    ok,
  });
}

// 5 · 180°-Rotationssymmetrie der Spawn-Positionen
const sym = spawns.every((s) =>
  spawns.some((t) => Math.abs(t.x + s.x) < 1e-6 && Math.abs(t.z + s.z) < 1e-6));
if (!sym) fehler++;

console.log('Spawn-Blick-Test Freifahrt — Kamera je Spawn (game.js-Mathik, 4,8 m / pitch 0,12):');
for (const z of zeilen) {
  console.log(
    `  ${z.ok ? 'OK ' : 'FEHLER'} Spawn ${z.spawn} [${z.pav}] yaw ${z.yaw} → Kamera ${z.kamera}` +
    ` | Kamera ${z.kameraBox} | Spawn ${z.spawnKollision} | Blickziel ${z.zielWinkel} rad | Blocker: ${z.blocker}`,
  );
}
console.log(`Symmetrie (x,z)→(−x,−z): ${sym ? 'OK' : 'FEHLER'}`);
console.log(fehler === 0
  ? `BESTANDEN: ${spawns.length} Spawns — Kamera frei, kein Hindernis vor dem Blickziel, Symmetrie erhalten.`
  : `DURCHGEFALLEN: ${fehler} Probleme.`);
process.exit(fehler === 0 ? 0 : 1);
