import { chromium } from '/Users/djcm/Desktop/ai-workspace2/projects/Jarvis/.jarvis/node/node_modules/playwright/index.mjs';

const EXE = '/Users/djcm/Library/Caches/ms-playwright/chromium_headless_shell-1234/chrome-headless-shell-mac-arm64/chrome-headless-shell';
const BASE = process.env.BASE || 'http://127.0.0.1:8765/';
const browser = await chromium.launch({
  headless: true,
  args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--no-sandbox'],
  executablePath: EXE
});
const contextA = await browser.newContext({ viewport: { width: 800, height: 500 } });
const contextB = await browser.newContext({ viewport: { width: 800, height: 500 } });
const checks = [];
const logs = [];
function check(name, ok, detail) {
  checks.push({ name, ok: !!ok, detail: detail || '' });
  console.log((ok ? 'PASS' : 'FAIL') + ' · ' + name + (detail ? ' · ' + detail : ''));
}
function watch(page, label) {
  page.on('console', message => {
    if (message.type() === 'error') logs.push(label + ' console: ' + message.text());
  });
  page.on('pageerror', error => logs.push(label + ' pageerror: ' + error.message));
}
async function waitFor(page, fn, arg = null, timeout = 30000) {
  await page.waitForFunction(fn, arg, { timeout, polling: 250 });
}
async function openLobby(page) {
  await page.goto(BASE + 'index.html', { waitUntil: 'commit', timeout: 30000 });
  await waitFor(page, () => window.MultiplayerMenu && window.GameUI);
  await page.click('[data-action="multiplayer"]');
  await waitFor(page, () => window.MultiplayerMenu?.network.status === 'connected');
}
async function closeWorld(page) {
  if (!page || page.isClosed()) return;
  await page.evaluate(() => {
    if (window.MoonGame?.lobby.current) window.MoonGame.lobby.leave();
  }).catch(() => {});
  await page.waitForTimeout(300);
  await page.evaluate(() => window.MoonGame?.network.disconnect()).catch(() => {});
}

let a;
let b;
let code;
try {
  a = await contextA.newPage();
  watch(a, 'A');
  await openLobby(a);

  // Esc im Menü darf keine Arena starten (vor dem Erstellen geprüft, danach
  // verlässt die Seite automatisch die Menü-Ansicht).
  await a.keyboard.press('Escape');
  await a.waitForTimeout(300);
  check('Esc in Lobby startet keine Arena', await a.evaluate(() =>
    location.pathname.endsWith('/index.html') &&
    document.querySelector('#view-main').classList.contains('on') &&
    !location.pathname.startsWith('/Spiel/')
  ));
  await a.click('[data-action="multiplayer"]');
  await waitFor(a, () => window.MultiplayerMenu?.network.status === 'connected');

  // Auto-Beitritt: Nach „Lobby erstellen“ betritt der Ersteller die eigene Lobby
  // sofort – ohne die Liste zu prüfen und ohne „Lobby betreten“ zu klicken.
  await a.fill('#mpLobbyName', 'Browser-Abnahme A');
  await a.click('#btnCreateLobby');
  await a.waitForURL(/Umgebung\/index\.html\?lobby=/, { waitUntil: 'commit', timeout: 30000 });
  code = decodeURIComponent(new URL(a.url()).searchParams.get('lobby') || '');
  check('Ersteller erstellt die Lobby und tritt ihr automatisch bei', /^TRITON-\d{3}$/.test(code), code);
  await waitFor(a, () => window.MoonGame?.network.status === 'connected', null, 45000);
  await waitFor(a, c => window.MoonGame?.lobby.current?.code === c, code, 45000);
  check('Ersteller erreicht die Mondlandschaft', true, code);

  // Der zweite Spieler öffnet die bestätigte Lobby direkt; der schwere Hauptmenü-
  // Viewer muss dafür nicht gleichzeitig neben zwei Welt-Tabs laufen.
  b = await contextB.newPage();
  watch(b, 'B');
  await b.goto(BASE + 'Umgebung/index.html?lobby=' + code + '&char=vanta', { waitUntil: 'commit', timeout: 30000 });
  // Zwei schwere 3D-Tabs unter SwiftShader teilen sich den Hauptprozess und B hat
  // einen frischen Cache: der MQTT-Connect kann sehr lange dauern (gemessen 95 s
  // bis >120 s). Großzügige Frist, damit der dokumentiert instabile Zwei-Tab-Lauf
  // nicht am Timeout scheitert.
  await waitFor(b, () => window.MoonGame?.network.status === 'connected', null, 180000);
  await waitFor(b, code => window.MoonGame?.lobby.current?.code === code, code, 180000);
  check('Zweiter Spieler erreicht dieselbe Mondlandschaft', true, code);

  await a.bringToFront();
  await a.evaluate(() => window.MoonGame.enter());
  await waitFor(a, () => window.MoonGame?.state === 'playing' && window.MoonGame?.player);
  await b.bringToFront();
  await b.evaluate(() => window.MoonGame.enter());
  await waitFor(b, () => window.MoonGame?.state === 'playing' && window.MoonGame?.player);
  await waitFor(a, () => window.MoonGame?.state === 'playing' && window.MoonGame?.player);
  await waitFor(a, () => window.MoonGame?.remotes.size >= 1, null, 45000);
  check('Beide Tabs sehen einen Mitspieler', true);
  check('Lobby enthält zwei Spieler', await a.evaluate(() => Object.keys(MoonGame.lobby.current.players).length) === 2);

  await a.bringToFront();
  const before = await a.evaluate(() => ({ x: MoonGame.player.pos.x, z: MoonGame.player.pos.z }));
  await a.keyboard.down('KeyW');
  await a.waitForFunction(before => {
    const player = window.MoonGame?.player;
    return player && Math.hypot(player.pos.x - before.x, player.pos.z - before.z) > 0.05;
  }, before, { timeout: 15000, polling: 250 });
  await a.keyboard.up('KeyW');
  const moved = await a.evaluate(() => ({ x: MoonGame.player.pos.x, z: MoonGame.player.pos.z }));
  check('Lokale Bewegung ändert die Position', true);
  await b.waitForFunction(moved => {
    const remote = Array.from(window.MoonGame?.remotes.values() || [])[0];
    return remote && Math.hypot(remote.targetPos.x - moved.x, remote.targetPos.z - moved.z) < 0.25;
  }, moved, { timeout: 15000, polling: 250 });
  check('Bewegung wird im anderen Tab synchronisiert', true);

  await waitFor(a, () => Number.isFinite(window.MoonGame?.network.ping), null, 15000);
  const ping = await a.evaluate(() => MoonGame.network.ping);
  const pingText = await a.locator('#pingText').textContent();
  check('Ping zeigt einen Wert', Number.isFinite(ping) && /\d+ ms/.test(pingText), ping + ' ms');

  await a.keyboard.press('Escape');
  await a.waitForTimeout(250);
  check('Esc in der Welt zeigt Lobby-Overlay', await a.evaluate(() =>
    MoonGame.state === 'lobby' && !document.getElementById('mpOverlay').classList.contains('hidden')
  ));

  await b.bringToFront();
  await b.keyboard.press('Escape');
  await b.waitForTimeout(250);
  await b.click('#btnLeaveLobby');
  await b.waitForURL(/index\.html$/, { waitUntil: 'commit', timeout: 30000 });
  await waitFor(a, () => Object.keys(window.MoonGame?.lobby.current?.players || {}).length <= 1, null, 15000);
  check('Leave entfernt den zweiten Spieler', true);
} catch (error) {
  check('Browser-Ablauf ohne Ausnahme', false, error.message);
} finally {
  await closeWorld(a);
  await closeWorld(b);
  await browser.close();
}

console.log(JSON.stringify({ checks, logs }, null, 2));
process.exit(checks.every(item => item.ok) && logs.length === 0 ? 0 : 1);
