import { chromium } from '/Users/djcm/Desktop/ai-workspace2/projects/Jarvis/.jarvis/node/node_modules/playwright/index.mjs';
const EXE = '/Users/djcm/Library/Caches/ms-playwright/chromium_headless_shell-1234/chrome-headless-shell-mac-arm64/chrome-headless-shell';
const BASE = process.env.BASE || 'http://127.0.0.1:8765/';
const browser = await chromium.launch({ headless: true, args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--no-sandbox'], executablePath: EXE });
const page = await browser.newPage({ viewport: { width: 1280, height: 800 } });
const logs = [];
page.on('console', m => { if (m.type() === 'error') logs.push('console: ' + m.text()); });
page.on('pageerror', e => logs.push('pageerror: ' + e.message));
await page.goto(BASE + 'Umgebung/index.html?char=vanta', { waitUntil: 'load', timeout: 30000 });
// Neuer Ablauf: Splash (min. 2 s) -> Welt wird automatisch betreten, es gibt
// kein klickbares Zwischenfenster mehr.
await page.waitForFunction(() => window.MoonGame && window.MoonGame.state === 'playing', null, { timeout: 20000 });
await page.waitForFunction(() => window.MoonGame && window.MoonGame.network.status === 'connected', null, { timeout: 20000 });
await page.waitForTimeout(1800);
const result = await page.evaluate(() => ({ state: MoonGame.state, network: MoonGame.network.status, ping: MoonGame.network.ping, player: MoonGame.player && { char: MoonGame.player.charId, health: MoonGame.player.health, shield: MoonGame.player.shield, x: MoonGame.player.pos.x, z: MoonGame.player.pos.z }, remotes: MoonGame.remotes.size, meshes: (() => { let n = 0; MoonGame.scene.traverse(o => { if (o.isMesh) n++; }); return n; })(), terrain: !!window.MoonTerrain, lobby: MoonGame.lobby.current?.code }));
await page.screenshot({ path: '/Users/djcm/Desktop/ai-workspace2/projects/Jarvis/workspace/Game/Multiplayer/tests/world-smoke.png' });
console.log(JSON.stringify({ result, logs }, null, 2));
await browser.close();
