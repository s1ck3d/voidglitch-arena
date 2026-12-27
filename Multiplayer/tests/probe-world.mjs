/* Kurzer Diagnose-Lauf: öffnen Umgebung/index.html solo, Konsolen-Logs + Zustand ausgeben. */
import { chromium } from '/Users/djcm/Desktop/ai-workspace2/projects/Jarvis/.jarvis/node/node_modules/playwright/index.mjs';
const EXE = '/Users/djcm/Library/Caches/ms-playwright/chromium_headless_shell-1234/chrome-headless-shell-mac-arm64/chrome-headless-shell';
const BASE = 'http://127.0.0.1:8765/';
const browser = await chromium.launch({ headless: true, args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--no-sandbox'], executablePath: EXE });
const page = await browser.newPage();
const logs = [];
page.on('console', m => logs.push(m.type() + ': ' + m.text().slice(0, 300)));
page.on('pageerror', e => logs.push('pageerror: ' + e.message.slice(0, 500)));
await page.goto(BASE + 'Umgebung/index.html', { waitUntil: 'domcontentloaded', timeout: 60000 });
for (let i = 0; i < 12; i++) {
  await page.waitForTimeout(5000);
  const st = await page.evaluate(() => ({
    hasMoonGame: !!window.MoonGame,
    status: window.MoonGame?.network?.status,
    ping: window.MoonGame?.network?.ping,
    gameState: window.MoonGame?.state ?? null,
    overlayHidden: document.getElementById('mpOverlay')?.classList.contains('hidden')
  })).catch(e => ({ err: String(e).slice(0, 200) }));
  console.log(i * 5 + 's', JSON.stringify(st));
  if (st.status === 'connected' || st.err) break;
}
console.log('LOGS:\n' + logs.slice(0, 40).join('\n'));
await browser.close();