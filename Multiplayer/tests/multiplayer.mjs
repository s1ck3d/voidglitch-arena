// Der Node-Teil am Ende braucht das globale WebSocket (Node 20 nur mit Flag).
// Ohne Flag selbst neu starten, damit `node Multiplayer/tests/multiplayer.mjs` direkt läuft.
if (typeof WebSocket === 'undefined') {
  const { spawnSync } = await import('node:child_process');
  const result = spawnSync(process.execPath, ['--experimental-websocket', ...process.argv.slice(1)], { stdio: 'inherit' });
  process.exit(result.status === null ? 1 : result.status);
}

import { chromium } from '/Users/djcm/Desktop/ai-workspace2/projects/Jarvis/.jarvis/node/node_modules/playwright/index.mjs';
const EXE = '/Users/djcm/Library/Caches/ms-playwright/chromium_headless_shell-1234/chrome-headless-shell-mac-arm64/chrome-headless-shell';
const BASE = process.env.BASE || 'http://127.0.0.1:8765/';
const browser = await chromium.launch({ headless: true, args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--no-sandbox'], executablePath: EXE });
const context = await browser.newContext({ viewport: { width: 1100, height: 720 } });
const logs = [];
function watch(page, label) {
  page.on('console', m => { if (m.type() === 'error') logs.push(label + ' console: ' + m.text()); });
  page.on('pageerror', e => logs.push(label + ' pageerror: ' + e.message));
}
const a = await context.newPage(); watch(a, 'A');
// 'commit' statt 'domcontentloaded': unter CPU-Last (mehrere 3D-Tabs, SwiftShader)
// kann das vollständige Laden sehr lange dauern; die eigentlichen Bereitseins-
// wartungen erfolgen ohnehin über waitForFunction unten.
await a.goto(BASE + 'index.html', { waitUntil: 'commit', timeout: 180000 });
await a.waitForFunction(() => window.MultiplayerMenu && window.GameUI, null, { timeout: 180000 });
for (let i = 0; i < 10; i++) {
  const clicked = await a.evaluate(() => {
    const btn = document.querySelector('[data-action="multiplayer"]');
    if (!btn) return false;
    btn.click();
    return true;
  });
  if (clicked) break;
  await a.waitForTimeout(500);
}
await a.waitForFunction(() => window.MultiplayerMenu?.network.status === 'connected', null, { timeout: 180000 });
await a.fill('#mpLobbyName', 'Testlobby');
await a.click('#btnCreateLobby', { timeout: 180000 });
// Auto-Beitritt: Nach dem Erstellen wechselt A direkt in die eigene Welt.
await a.waitForURL(/Umgebung\/index\.html\?lobby=/, { waitUntil: 'commit', timeout: 180000 });
const code = decodeURIComponent(new URL(a.url()).searchParams.get('lobby') || '');

const b = await context.newPage(); watch(b, 'B');
await b.goto(BASE + 'index.html', { waitUntil: 'commit', timeout: 180000 });
// B hat einen frischen Cache und teilt sich die CPU mit A: erst auf das
// bereite Menü warten, dann per JS klicken (Actionability-Klicks hängen unter Last).
await b.waitForFunction(() => window.MultiplayerMenu && window.GameUI, null, { timeout: 180000 });
for (let i = 0; i < 10; i++) {
  const clicked = await b.evaluate(() => {
    const btn = document.querySelector('[data-action="multiplayer"]');
    if (!btn) return false;
    btn.click();
    return true;
  });
  if (clicked) break;
  await b.waitForTimeout(500);
}
await b.waitForFunction(() => window.MultiplayerMenu?.network.status === 'connected', null, { timeout: 180000 });
await b.waitForFunction((code) => window.MultiplayerMenu?.lobby.publicLobbies().some(l => l.code === code), code, { timeout: 180000 });
const secondSeesLobby = await b.evaluate((code) => window.MultiplayerMenu.lobby.publicLobbies().find(l => l.code === code), code);
await b.fill('#mpJoinCode', code);
await b.click('#btnJoinCode');
await b.waitForURL(/Umgebung\/index.html/, { waitUntil: 'commit', timeout: 180000 });
await b.waitForFunction(() => window.MoonGame?.network.status === 'connected', null, { timeout: 180000 });
// A ist durch den Auto-Beitritt bereits in der eigenen Welt; nur noch auf die Verbindung warten.
await a.waitForFunction(() => window.MoonGame?.network.status === 'connected', null, { timeout: 180000 });
// Neuer Ablauf: Nach dem Splash (min. 2 s) wird die Welt automatisch betreten;
// es gibt kein klickbares Zwischenfenster mehr.
await Promise.all([
  a.waitForFunction(() => window.MoonGame && MoonGame.state === 'playing', null, { timeout: 180000 }),
  b.waitForFunction(() => window.MoonGame && MoonGame.state === 'playing', null, { timeout: 180000 })
]);
await a.waitForFunction(() => window.MoonGame.remotes.size >= 1, null, { timeout: 180000 });
await b.waitForFunction(() => window.MoonGame.remotes.size >= 1, null, { timeout: 180000 });
const checks = {};
checks.playerCount2 = await a.evaluate(() => Object.keys(MoonGame.lobby.current.players).length);
checks.remotesA = await a.evaluate(() => MoonGame.remotes.size);
checks.remotesB = await b.evaluate(() => MoonGame.remotes.size);
await a.waitForTimeout(1200);
const before = await a.evaluate(() => ({ x: MoonGame.player.pos.x, z: MoonGame.player.pos.z, remotes: MoonGame.remotes.size, players: Object.keys(MoonGame.lobby.current.players).length }));
await a.keyboard.down('KeyW'); await a.waitForTimeout(700); await a.keyboard.up('KeyW');
await a.waitForTimeout(800);
const after = await a.evaluate(() => ({ x: MoonGame.player.pos.x, z: MoonGame.player.pos.z, remotes: MoonGame.remotes.size }));
const remoteSeen = await b.evaluate(() => Array.from(MoonGame.remotes.values()).map(r => ({ x: r.pos.x, z: r.pos.z, targetX: r.targetPos.x, targetZ: r.targetPos.z })));
await a.evaluate(() => { MoonGame.player.pos.set(0, 0, 4); MoonGame.player.invuln = 0; MoonGame.fire(); });
await a.waitForTimeout(700);
const shots = await b.evaluate(() => ({ remoteShots: MoonGame.remoteShots.length, projectiles: MoonGame.projectiles.length }));
// Direkter, kontrollierter Treffer über dasselbe Event wie ein Projekttreffer.
const damage = await a.evaluate((otherId) => {
  const remote = MoonGame.remotes.get(otherId);
  if (!remote) return { error: 'remote missing' };
  const beforeHealth = remote.health + remote.shield;
  MoonGame.lobby.sendEvent({ kind: 'hit', targetId: otherId, attackerId: MoonGame.network.clientId, damage: 12 });
  return { beforeHealth, otherId };
}, await b.evaluate(() => MoonGame.network.clientId));
await b.waitForTimeout(700);
const damageAfter = await b.evaluate(() => ({ health: MoonGame.player.health, shield: MoonGame.player.shield, alive: MoonGame.player.alive }));
const pingSamples = [];
for (let i = 0; i < 4; i++) { await a.waitForTimeout(2100); pingSamples.push(await a.evaluate(() => MoonGame.network.ping)); }
checks.pingA = pingSamples.filter(p => p != null).length;
// Esc in der Welt öffnet das Lobby-Overlay (wirft nicht in die Arena).
await a.keyboard.press('Escape');
await a.waitForTimeout(400);
checks.escShowsLobby = await a.evaluate(() => !document.getElementById('mpOverlay').classList.contains('hidden'));
checks.escStaysOnPage = a.url().includes('Umgebung/index.html');
await a.click('#btnEnterWorld');
await a.waitForTimeout(400);
// B verlässt die Lobby → A entfernt den Eintrag, Registry wird aktualisiert.
await b.keyboard.press('Escape');
await b.waitForTimeout(400);
await b.click('#btnLeaveLobby');
await b.waitForURL(/index\.html$/, { timeout: 180000 });
await a.waitForFunction(() => Object.keys(MoonGame.lobby.current?.players || {}).length <= 1, null, { timeout: 180000 });
checks.leaveRemovesPlayer = await a.evaluate(() => Object.keys(MoonGame.lobby.current.players).length);
// A verlässt ebenfalls → Registry-Eintrag muss verschwinden (leere retained Nachricht).
await a.keyboard.press('Escape');
await a.waitForTimeout(400);
await a.click('#btnLeaveLobby');
await a.waitForURL(/index\.html$/, { timeout: 180000 });
await a.waitForTimeout(2500);
await a.screenshot({ path: '/Users/djcm/Desktop/ai-workspace2/projects/Jarvis/workspace/Game/Multiplayer/tests/multiplayer-a.png' });
await b.screenshot({ path: '/Users/djcm/Desktop/ai-workspace2/projects/Jarvis/workspace/Game/Multiplayer/tests/multiplayer-b.png' });
console.log(JSON.stringify({ code, secondSeesLobby, before, after, remoteSeen, shots, damage, damageAfter, pingSamples, checks, logs }, null, 2));
await browser.close();

// Registry-Check ohne dritten schweren Browser-Tab: leichter Node-Client gegen den Broker.
const { connectClient: nodeConnect, waitStatus: nodeWait, sleep: nodeSleep } = await import('./node-harness.mjs');
const N = nodeConnect('test-registry-check-' + Date.now().toString(16));
await nodeWait(N.network, 'connected');
let sawRegistry = false;
N.network.on('message', (m) => { if (m.topic === 'nullspur/v1/lobby-registry/' + code && m.data) sawRegistry = true; });
await nodeSleep(6000);
console.log(JSON.stringify({ code, registryClean: !sawRegistry }, null, 2));
N.network.disconnect();
process.exit(sawRegistry ? 1 : 0);
