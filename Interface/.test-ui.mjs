import { chromium } from '/Users/djcm/Desktop/ai-workspace2/projects/Jarvis/.jarvis/node/node_modules/playwright/index.mjs';

const URL = 'file:///Users/djcm/Desktop/ai-workspace2/projects/Jarvis/workspace/Game/Interface/index.html';
const outDir = '/Users/djcm/Desktop/ai-workspace2/projects/Jarvis/workspace/Game/Interface';

const browser = await chromium.launch({
  headless: true,
  executablePath: '/Users/djcm/Library/Caches/ms-playwright/chromium_headless_shell-1234/chrome-headless-shell-mac-arm64/chrome-headless-shell'
});
const page = await browser.newPage({ viewport: { width: 1280, height: 800 } });

const logs = [];
page.on('console', m => logs.push(`[${m.type()}] ${m.text()}`));
page.on('pageerror', e => logs.push(`[pageerror] ${e.message}`));

await page.goto(URL, { waitUntil: 'load', timeout: 30000 });
await page.waitForTimeout(800);

// API-Grundzustand
const init = await page.evaluate(() => ({
  ui: !!window.GameUI,
  menuOpen: window.GameUI.isMenuOpen(),
  hud: window.GameUI.isHUDVisible(),
  hp: window.GameUI._state.hp,
  mag: window.GameUI._state.mag
}));
console.log('Init:', JSON.stringify(init));

// Menü-Screenshot
await page.screenshot({ path: `${outDir}/.shot-menu.png` });

// Optionen-View
await page.evaluate(() => window.GameUI.openMenu('options'));
await page.waitForTimeout(400);
await page.screenshot({ path: `${outDir}/.shot-options.png` });

// Loadout
await page.evaluate(() => window.GameUI.openMenu('loadout'));
await page.waitForTimeout(400);
await page.click('[data-weapon="Drossel"]');
await page.waitForTimeout(200);

// Menü schließen -> HUD. KeyM schließt das Hauptmenü bewusst NICHT (wie Esc;
// goBack() führt nur aus Unteransichten zurück). Der Test schließt daher direkt
// über die API, damit die Dock-Buttons (pointer-events: auto) erreichbar sind.
await page.evaluate(() => window.GameUI.closeMenu());
await page.waitForTimeout(500);
const menuClosed = await page.evaluate(() => ({ menuOpen: window.GameUI.isMenuOpen(), hud: window.GameUI.isHUDVisible() }));
console.log('Menü geschlossen:', JSON.stringify(menuClosed));

// Demo-Aktionen
await page.click('#btnDemoShoot');
await page.click('#btnDemoShoot');
await page.click('#btnDemoKill');
await page.click('#btnDemoDamage');
await page.click('#btnDemoShoot');
await page.waitForTimeout(400);
await page.screenshot({ path: `${outDir}/.shot-hud.png` });

// Scoreboard per Tab
await page.keyboard.down('Tab');
await page.waitForTimeout(350);
await page.screenshot({ path: `${outDir}/.shot-scoreboard.png` });
await page.keyboard.up('Tab');

// API direkt: Health runter, Schaden Richtung hinten, Waffe wechseln
const after = await page.evaluate(() => {
  window.GameUI.setHealth(18, 100);
  window.GameUI.takeDamage(30, 180);
  window.GameUI.setWeapon('Schrotlauncher', 'Drossel');
  window.GameUI.setAmmo(2, 90);
  window.GameUI.setTime(24);
  window.GameUI.setScore(1400, 1250);
  window.GameUI.setAbility('salve', 0.5, false);
  return { hp: window.GameUI._state.hp, sh: window.GameUI._state.sh, mag: window.GameUI._state.mag };
});
console.log('Nach API-Änderungen:', JSON.stringify(after));
await page.waitForTimeout(500);
await page.screenshot({ path: `${outDir}/.shot-hud-niedrig.png` });

// Nachladen
await page.evaluate(() => window.GameUI.reload(600));
await page.waitForTimeout(900);
const reloaded = await page.evaluate(() => ({ mag: window.GameUI._state.mag, reserve: window.GameUI._state.reserve }));
console.log('Nach Reload:', JSON.stringify(reloaded));

// Mobile Ansicht
await page.setViewportSize({ width: 375, height: 700 });
await page.waitForTimeout(500);
await page.screenshot({ path: `${outDir}/.shot-mobile.png` });

// HUD aus, Menü auf
await page.keyboard.press('KeyH');
await page.waitForTimeout(300);
await page.keyboard.press('KeyM');
await page.waitForTimeout(400);
const final = await page.evaluate(() => ({ menuOpen: window.GameUI.isMenuOpen(), hud: window.GameUI.isHUDVisible() }));
console.log('Final:', JSON.stringify(final));

console.log('--- Konsole ---');
for (const l of logs) console.log(l);
if (!logs.length) console.log('(keine Konsolennachrichten)');

await browser.close();