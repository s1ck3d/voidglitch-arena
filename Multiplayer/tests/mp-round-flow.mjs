/* Headless-Test: Multiplayer-Rundenablauf in Umgebung/index.html.
   Ablauf: ?lobby=CODE&map=moonbase&round=4&intermission=2
   1) Runde läuft (Timer zählt von 4 s), 2) Phase 'intermission': Scoreboard
   sichtbar, Szene eingefroren (elapsed + Spielerposition unverändert),
   3) nach ~2 s Navigation zu anderem Map-Key, gleicher Lobby-Code,
   4) Solo-Modus (ohne lobby) unverändert: mpMatch.enabled false, kein Chip.
   Start:  python3 -m http.server 8791 --directory <Game>   (im Hintergrund)
   dann:   node Multiplayer/tests/mp-round-flow.mjs                                  */
import { chromium } from '/Users/djcm/Desktop/ai-workspace2/projects/Jarvis/.jarvis/node/node_modules/playwright/index.mjs';
const EXE = '/Users/djcm/Library/Caches/ms-playwright/chromium_headless_shell-1234/chrome-headless-shell-mac-arm64/chrome-headless-shell';
const BASE = process.env.BASE || 'http://127.0.0.1:8791/';
const browser = await chromium.launch({ headless: true, args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--no-sandbox'], executablePath: EXE });
const context = await browser.newContext({ viewport: { width: 1280, height: 800 } });
const page = await context.newPage();
const errors = [];
page.on('pageerror', e => errors.push('pageerror: ' + e.message));

const results = {};

// --- 1) Multiplayer-Runde ---------------------------------------------------
await page.goto(BASE + 'Umgebung/index.html?lobby=TEST-RUNDE&map=moonbase&round=4&intermission=2', { waitUntil: 'load', timeout: 30000 });
await page.waitForFunction(() => window.MoonGame && window.MoonGame.state === 'playing', null, { timeout: 30000 });
results.mp = await page.evaluate(() => ({
  enabled: window.MoonGame.mpConfig.enabled,
  roundS: window.MoonGame.mpConfig.roundS,
  intermissionS: window.MoonGame.mpConfig.intermissionS,
  phase: window.MoonGame.mpMatch.phase,
  timeLeft: window.MoonGame.mpMatch.timeLeft,
  chip: !!document.getElementById('timer-text')
}));

// Runde muss counting laufen: timeLeft sinkt.
const t0 = await page.evaluate(() => window.MoonGame.mpMatch.timeLeft);
await page.waitForTimeout(1500);
const t1 = await page.evaluate(() => window.MoonGame.mpMatch.timeLeft);
results.timerCountsDown = t1 < t0;

// Auf Rundenende warten (round=4 s Spielzeit; SwiftShader läuft hier mit ~1 fps,
// dt ist auf 0,1 s geklemmt -> plenty Wallzeit einplanen).
await page.waitForFunction(() => window.MoonGame.mpMatch.phase === 'intermission', null, { timeout: 120000 });
results.intermissionReached = true;

// Scoreboard sichtbar + Szene eingefroren.
results.scoreboardShown = await page.evaluate(() => {
  const sb = document.getElementById('scoreboard');
  return !!sb && sb.style.display === 'block';
});
const snap1 = await page.evaluate(() => ({
  elapsed: window.MoonGame.elapsed,
  pos: window.MoonGame.player ? [window.MoonGame.player.pos.x, window.MoonGame.player.pos.y, window.MoonGame.player.pos.z] : null,
  camY: window.MoonGame.camera.position.y
}));
await page.waitForTimeout(1200); // mitten in der 2-s-Pause: nichts darf sich ändern
const snap2 = await page.evaluate(() => ({
  elapsed: window.MoonGame.elapsed,
  pos: window.MoonGame.player ? [window.MoonGame.player.pos.x, window.MoonGame.player.pos.y, window.MoonGame.player.pos.z] : null,
  camY: window.MoonGame.camera.position.y
}));
results.frozenElapsed = snap1.elapsed === snap2.elapsed;
results.frozenPlayerPos = JSON.stringify(snap1.pos) === JSON.stringify(snap2.pos);

// Nach der Pause (intermission=2 s Spielzeit): Navigation zu anderem Map,
// gleicher Lobby-Code.
await page.waitForFunction(() => {
  const p = new URL(location.href).searchParams;
  return p.get('map') && p.get('map') !== 'moonbase' && p.get('lobby') === 'TEST-RUNDE';
}, null, { timeout: 120000 });
results.navigatedToNewMap = true;
await page.waitForFunction(() => window.MoonGame && window.MoonGame.state === 'playing', null, { timeout: 30000 });
results.afterReload = await page.evaluate(() => ({
  url: location.href,
  map: new URL(location.href).searchParams.get('map'),
  lobby: new URL(location.href).searchParams.get('lobby'),
  enabled: window.MoonGame.mpConfig.enabled,
  phase: window.MoonGame.mpMatch.phase,
  mapName: window.MoonGame.mapName
}));

// --- 2) Solo unverändert ----------------------------------------------------
await page.goto(BASE + 'Umgebung/index.html?map=moonbase', { waitUntil: 'load', timeout: 30000 });
await page.waitForFunction(() => window.MoonGame && window.MoonGame.state === 'playing', null, { timeout: 30000 });
results.solo = await page.evaluate(() => ({
  enabled: window.MoonGame.mpConfig.enabled,
  phase: window.MoonGame.mpMatch.phase,
  chip: !!document.getElementById('timer-text'),
  state: window.MoonGame.state
}));

results.errors = errors;
console.log(JSON.stringify(results, null, 2));
await browser.close();
const ok = results.mp.enabled === true && results.mp.roundS === 4 && results.timerCountsDown &&
  results.intermissionReached && results.scoreboardShown && results.frozenElapsed && results.frozenPlayerPos &&
  results.navigatedToNewMap && results.afterReload.map !== 'moonbase' && results.afterReload.lobby === 'TEST-RUNDE' &&
  results.solo.enabled === false && results.solo.phase === 'idle' && results.solo.chip === false &&
  errors.length === 0;
console.log(ok ? 'ROUND-FLOW: OK' : 'ROUND-FLOW: FEHLER');
process.exit(ok ? 0 : 1);