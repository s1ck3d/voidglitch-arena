// Headless-Test für den Jolt-Physik-Prototyp (NULLSPUR: Triton-Arena).
// Nutzung: node .test.mjs [port]   (ohne Port: ephemerer freier Port, eigener Server)
//
// Nachweis-Barriere:
//  - Seite lädt, window.__test antwortet, WebGL via SwiftShader verfügbar
//  - Kapsel fällt auf den Boden (ground, y ≈ 0.9)
//  - WASD bewegt die Kapsel
//  - Wand blockt (Ostwand bei x=15)
//  - Treppe/Kisten kollidieren (Bewegung gestoppt / Kisten verschoben)
//  - Raycast-Schuss trifft (lastHit gesetzt, fraction < 1)
//  - Heap wächst über 5 s Laufen nicht über 4 MB (Leck-Check, mit --expose-gc)
//  - keine Konsolenfehler / pageerrors
import { createServer } from 'node:http';
import { readFile, writeFile } from 'node:fs/promises';
import { existsSync, readdirSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { homedir } from 'node:os';

const dir = path.dirname(fileURLToPath(import.meta.url));
const port = Number(process.argv[2]) || 0; // 0 = freier Port

// ---------- lokaler statischer Server (unabhängig von alten Python-Servern) ----------
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.wasm': 'application/wasm', '.png': 'image/png', '.json': 'application/json' };
const server = createServer(async (req, res) => {
  try {
    const urlPath = decodeURIComponent(new URL(req.url, 'http://localhost').pathname);
    const file = path.normalize(path.join(dir, urlPath === '/' ? 'index.html' : urlPath));
    if (!file.startsWith(dir)) { res.writeHead(403); res.end('forbidden'); return; }
    const buf = await readFile(file);
    res.writeHead(200, { 'Content-Type': MIME[path.extname(file)] || 'application/octet-stream', 'Cache-Control': 'no-store' });
    res.end(buf);
  } catch { res.writeHead(404); res.end('not found'); }
});
await new Promise((res, rej) => server.once('error', rej).listen(port, '127.0.0.1', res));
const actualPort = server.address().port;

// ---------- Chromium headless + SwiftShader (wie Models/.test-viewer.mjs) ----------
const { chromium } = await import('/Users/djcm/Desktop/ai-workspace2/projects/Jarvis/.jarvis/node/node_modules/playwright/index.mjs');
let exe = null;
const cacheDir = path.join(homedir(), 'Library/Caches/ms-playwright');
if (existsSync(cacheDir)) {
  for (const d of readdirSync(cacheDir).sort().reverse()) {
    const cand = path.join(cacheDir, d, 'chrome-headless-shell-mac-arm64/chrome-headless-shell');
    if (existsSync(cand)) { exe = cand; break; }
  }
}
if (!exe) {
  console.error('FAIL: kein chrome-headless-shell unter', cacheDir, '(ms-playwright Cache vorhanden?', existsSync(cacheDir) + ')');
  process.exit(2);
}

const browser = await chromium.launch({
  headless: true,
  executablePath: exe,
  args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--no-sandbox', '--js-flags=--expose-gc'],
});
const page = await browser.newPage({ viewport: { width: 1280, height: 800 } });
const consoleMsgs = [], pageErrors = [];
page.on('console', m => consoleMsgs.push(`[${m.type()}] ${m.text()}`));
page.on('pageerror', e => pageErrors.push(String(e)));
page.on('requestfailed', r => consoleMsgs.push(`[reqfail] ${r.url()} ${r.failure()?.errorText || ''}`));

await page.goto(`http://127.0.0.1:${actualPort}/index.html`, { waitUntil: 'load', timeout: 30000 });
try {
  await page.waitForFunction(() => window.__test && window.__test.ready, null, { timeout: 20000 });
} catch {
  console.log('FAIL: ready-Timeout. __test =', JSON.stringify(await page.evaluate(() => window.__test && { ...window.__test, shoot: !!window.__test.shoot })));
  console.log('console:', consoleMsgs.join('\n'));
  console.log('pageerrors:', pageErrors.join('\n'));
  await browser.close(); server.close(); process.exit(1);
}

const results = [];
const check = (name, ok, detail = '') => results.push({ name, ok: !!ok, detail });
const ev = fn => page.evaluate(fn);

// 1) Grundzustand
const init = await ev(() => ({ webgl: window.__test.webgl, errors: window.__test.errors, joltVersion: window.__test.joltVersion, pos: window.__test.charPos }));
check('WebGL (SwiftShader) verfügbar', init.webgl === true);
check('window.__test antwortet + Jolt-Version', init.joltVersion !== null && init.joltVersion !== undefined, String(init.joltVersion));
check('keine Init-Fehler', init.errors.length === 0, JSON.stringify(init.errors));

// 2) Kapsel fällt auf den Boden
await page.waitForTimeout(2500);
const afterFall = await ev(() => ({ pos: window.__test.charPos, ground: window.__test.groundState, steps: window.__test.steps }));
check('Kapsel fällt auf Boden (ground, y≈0.9)', afterFall.ground === 'ground' && afterFall.pos && Math.abs(afterFall.pos.y - 0.9) < 0.2, JSON.stringify(afterFall));
check('Physik läuft (Steps zählen)', afterFall.steps > 60, 'steps=' + afterFall.steps);

// 3) WASD: W für 1 s -> Bewegung in -Z (Kamera schaut bei yaw=0 nach -Z)
await ev(() => { window.__test.setYaw(0); window.__test.key('KeyW', true); });
await page.waitForTimeout(1000);
await ev(() => window.__test.key('KeyW', false));
const afterWalk = await ev(() => window.__test.charPos);
check('WASD bewegt Kapsel (W -> -Z)', afterWalk.z < afterFall.pos.z - 3, `z: ${afterFall.pos.z.toFixed(2)} -> ${afterWalk.z.toFixed(2)}`);
await ev(() => { window.__test.key('KeyD', true); });
await page.waitForTimeout(500);
await ev(() => { window.__test.key('KeyD', false); });
const afterStrafe = await ev(() => window.__test.charPos);
check('Seitentaste bewegt (D -> +X)', afterStrafe.x > afterWalk.x + 1, `x: ${afterWalk.x.toFixed(2)} -> ${afterStrafe.x.toFixed(2)}`);

// 4) Sprung: y steigt, landet wieder
await ev(() => window.__test.key('Space', true));
await page.waitForTimeout(200);
const jumpPeak = await ev(() => window.__test.charPos);
await ev(() => window.__test.key('Space', false));
await page.waitForTimeout(1300);
const afterJump = await ev(() => ({ pos: window.__test.charPos, ground: window.__test.groundState }));
check('Sprung: y steigt', jumpPeak.y > afterJump.pos.y + 0.3, `peak y=${jumpPeak.y.toFixed(2)}`);
check('Landung nach Sprung (ground)', afterJump.ground === 'ground', afterJump.ground);

// 5) Wand-Kollision: Ostwand (x=14.5 Außenseite, Kapsel stoppt ~14.15)
await ev(() => { window.__test.setYaw(-Math.PI / 2); window.__test.key('KeyW', true); }); // Richtung +X
await page.waitForTimeout(3500);
await ev(() => window.__test.key('KeyW', false));
const atWall = await ev(() => window.__test.charPos);
check('Wand blockt (x stoppt vor 15, >13)', atWall.x > 13 && atWall.x < 14.6, 'x=' + atWall.x.toFixed(2));

// 6) Treppe-Kollision: von der Ostwand Richtung Treppe (x 7..15, z=-12) laufen
const stairStart = await ev(() => window.__test.charPos);
await ev(() => { window.__test.setYaw(Math.atan2(3.15, 6)); window.__test.key('KeyW', true); }); // Ziel (11,-12) aus (14,~-6)
await page.waitForTimeout(1800);
await ev(() => window.__test.key('KeyW', false));
const atStairs = await ev(() => ({ pos: window.__test.charPos, ground: window.__test.groundState }));
const stairMoved = Math.hypot(atStairs.pos.x - stairStart.x, atStairs.pos.z - stairStart.z);
check('Treppe erreicht + Kollision (nicht durchgerast, Bewegung stattgefunden)',
  atStairs.pos.z < stairStart.z - 2 && atStairs.pos.z > -14.5 && stairMoved > 3,
  `Moved=${stairMoved.toFixed(2)} pos=${atStairs.pos.x.toFixed(2)},${atStairs.pos.y.toFixed(2)},${atStairs.pos.z.toFixed(2)}`);

// 7) Kisten-Kollision: Kistenstellung vor/runter speichern, dann durch die Kisten laufen
const cratesBefore = await ev(() => window.__test.crates());
// Vorwärts-Konvention im Spiel: forward = (-sin(yaw), -cos(yaw)).
// Von der Treppe (~9.11,-10.13) Richtung Kistenstapel (~-3,6): Richtung (-0.6,0.8)
// => sin(yaw)=0.6, cos(yaw)=-0.8. Der alte atan2(17,-16.5) lief ~9° daneben
// und streifte nur die Westkante der Kistenreihe (disp≈0.03).
await ev(() => { window.__test.setYaw(Math.atan2(0.6, -0.8)); window.__test.key('KeyW', true); });
await page.waitForTimeout(4000);
await ev(() => window.__test.key('KeyW', false));
const cratesAfter = await ev(() => window.__test.crates());
const crateDisp = Math.max(...cratesAfter.map((c, i) => Math.hypot(c.x - cratesBefore[i].x, c.y - cratesBefore[i].y, c.z - cratesBefore[i].z)));
const afterCrates = await ev(() => window.__test.charPos);
check('Kisten kollidieren/werden verschoben (max. Verschiebung > 0.2)', crateDisp > 0.2, 'disp=' + crateDisp.toFixed(2));
check('Charakter kam bei den Kisten an (x stark gesunken)', afterCrates.x < stairStart.x - 5, `x=${afterCrates.x.toFixed(2)}`);

// 8) Raycast-Schuss: nach unten gerichtet muss etwas getroffen werden
await ev(() => { window.__test.setYaw(0); window.__test.setPitch(-0.4); });
await page.waitForTimeout(100);
const shotsBefore = await ev(() => window.__test.shots);
await ev(() => window.__test.shoot());
await page.waitForTimeout(150);
const shotDown = await ev(() => ({ shots: window.__test.shots, lastHit: window.__test.lastHit }));
check('Schuss: shots zählt', shotDown.shots === shotsBefore + 1, `${shotsBefore} -> ${shotDown.shots}`);
check('Raycast-Schuss trifft (lastHit gesetzt, fraction<1)', shotDown.lastHit !== null && shotDown.lastHit.fraction < 1 && shotDown.lastHit.fraction > 0, JSON.stringify(shotDown.lastHit));
// Schuss senkrecht nach oben: darf verfehlen (kein Treffer ok), kein Fehler
await ev(() => window.__test.setPitch(1.4));
await ev(() => window.__test.shoot());
await page.waitForTimeout(100);
const shotUp = await ev(() => window.__test.lastHit);
check('Schuss nach oben: kein Treffer oder Treffer dokumentiert (kein Fehler)', shotUp === null || shotUp.fraction < 1, JSON.stringify(shotUp));

// 9) Speicherleck-Check: Heap nach 5 s Laufen (+ gc falls verfügbar) wächst < 4 MB
const mem = await ev(() => { if (window.gc) window.gc(); return performance.memory ? performance.memory.usedJSHeapSize : null; });
await ev(() => { window.__test.setYaw(0); window.__test.key('KeyW', true); });
await page.waitForTimeout(5000);
await ev(() => window.__test.key('KeyW', false));
await page.waitForTimeout(300);
const memAfter = await ev(() => { if (window.gc) window.gc(); return performance.memory ? performance.memory.usedJSHeapSize : null; });
const stepsEnd = await ev(() => window.__test.steps);
if (mem !== null && memAfter !== null) {
  const deltaMB = (memAfter - mem) / 1048576;
  check('Heap stabil über 5 s (+400 Steps, < 4 MB Wachstum)', deltaMB < 4, `Δ=${deltaMB.toFixed(2)} MB, steps=${stepsEnd}`);
} else {
  check('Heap-Messung möglich (performance.memory)', false, 'performance.memory fehlt');
}
check('Steps laufen bis Ende', stepsEnd > afterFall.steps, `steps=${stepsEnd}`);

// 10) Konsolenfehler
const realErrors = consoleMsgs.filter(m => m.startsWith('[error]'));
check('keine Konsolenfehler', realErrors.length === 0 && pageErrors.length === 0, (realErrors.concat(pageErrors)).join(' | ').slice(0, 300));

// Screenshot als visueller Beleg
await page.screenshot({ path: path.join(dir, '.shot-jolt.png') });

console.log(JSON.stringify({ port: actualPort, results }, null, 2));
console.log('--- console (max 20) ---'); console.log(consoleMsgs.slice(0, 20).join('\n') || '(leer)');
console.log('--- pageerrors ---'); console.log(pageErrors.join('\n') || '(keine)');

const failed = results.filter(r => !r.ok);
console.log(failed.length ? `ERGEBNIS: FAIL (${results.length - failed.length}/${results.length})` : `ERGEBNIS: PASS (${results.length}/${results.length})`);
await browser.close();
server.close();
process.exit(failed.length ? 1 : 0);