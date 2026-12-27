import { chromium } from '/Users/djcm/Desktop/ai-workspace2/projects/Jarvis/.jarvis/node/node_modules/playwright/index.mjs';

const URL = 'http://127.0.0.1:8142/Spiel/index.html';
const logs = [];

const browser = await chromium.launch({
  headless: true,
  args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'],
  executablePath: '/Users/djcm/Library/Caches/ms-playwright/chromium_headless_shell-1234/chrome-headless-shell-mac-arm64/chrome-headless-shell'
});
const page = await browser.newPage({ viewport: { width: 1280, height: 800 } });
page.on('console', m => { if (m.type() === 'error') logs.push(`[error] ${m.text()}`); });
page.on('pageerror', e => logs.push(`[pageerror] ${e.message}`));
page.on('requestfailed', r => logs.push(`[reqfail] ${r.url()} ${r.failure()?.errorText}`));

await page.goto(URL, { waitUntil: 'load', timeout: 30000 });
await page.waitForTimeout(1500);

// 1. Seite geladen? (Holdout: #heroSelect statt #menu; Hero-Karten = .hsCard)
const init = await page.evaluate(() => ({
  three: !!window.THREE,
  chars: window.GC ? Object.keys(GC.chars).length : 0,
  game: !!window.Game,
  heroSelectOpen: !!document.querySelector('#heroSelect.open'),
  heroCards: document.querySelectorAll('#heroCards .hsCard').length,
  pauseOverlayHidden: getComputedStyle(document.getElementById('pauseOverlay')).display === 'none'
}));
console.log('INIT:', JSON.stringify(init));

// 2a. HeroSelect interaktiv: Karte anklicken und Auswahl prüfen
await page.click('#heroCards .hsCard[data-id="kipp"]');
await page.waitForTimeout(250);
const pick = await page.evaluate(() => ({ selectedId: window.HeroSelect.selectedId, heroSelectOpen: !!document.querySelector('#heroSelect.open') }));
console.log('HERO PICK:', JSON.stringify(pick));

// 2b. Bestätigen: HeroSelect schließt, Spiel startet im Arena-Modus
await page.click('#heroStartBtn');
await page.waitForTimeout(400);
const started = await page.evaluate(() => ({
  state: window.Game.state,
  hasPlayer: !!window.Game.player,
  playerAlive: window.Game.player?.alive,
  matchState: window.Game.match?.state,
  heroSelectOpen: !!document.querySelector('#heroSelect.open')
}));
console.log('STARTED:', JSON.stringify(started));

// 3. Countdown abwarten - direkt auf playing setzen für Test
await page.evaluate(() => {
  const m = window.Game.match;
  m.countdownTimer = 0.001;
});
// Warte bis State 'playing' ist (max 3s)
await page.waitForFunction(() => window.Game.match.state === 'playing', { timeout: 5000 });
const afterCountdown = await page.evaluate(() => ({
  matchState: window.Game.match?.state,
  wave: window.Game.match?.wave,
  botCount: window.Game.bots.length
}));
console.log('AFTER COUNTDOWN:', JSON.stringify(afterCountdown));

// 4. Schuss testen - Bot treffen
const shotResult = await page.evaluate(async () => {
  const g = window.Game;
  if (!g.player || !g.bots.length) return { error: 'no player or bots', bots: g.bots.length };
  const bot = g.bots[0].fighter;
  bot.invulnTimer = 0;
  const before = bot.health + bot.shield;
  // Spieler direkt neben Bot positionieren (2 Einheiten)
  g.player.pos.set(bot.pos.x, 0, bot.pos.z - 2);
  g.player.yaw = 0;
  const m = g.player.getMuzzle();
  const targetPos = bot.pos.clone();
  targetPos.y += 1.0;
  const dir = targetPos.sub(m.origin).normalize();
  g.projectiles.fire(g.player, g.player.def.shot, m.origin, dir);
  // Manuell 60 Updates simulieren (1 Sekunde bei 60 FPS)
  for (let i = 0; i < 60; i++) {
    g.projectiles.update(1/60, i/60);
  }
  const after = bot.health + bot.shield;
  return { before, after, damaged: after < before, botAlive: bot.alive, dist: m.origin.distanceTo(targetPos).toFixed(2) };
});
console.log('SHOT TEST:', JSON.stringify(shotResult));

// 5. Bot-Kill über Projektil und Respawn testen
const killResult = await page.evaluate(async () => {
  const g = window.Game;
  if (!g.bots.length) return { error: 'no bots' };
  const bot = g.bots[0].fighter;
  bot.invulnTimer = 0;
  const before = { alive: bot.alive, health: bot.health + bot.shield };
  // Spieler positionieren und mit hoher Schaden schießen
  g.player.pos.set(bot.pos.x, 0, bot.pos.z - 2);
  g.player.yaw = 0;
  g.player.damage = 9999; // High damage für Kill
  const m = g.player.getMuzzle();
  const targetPos = bot.pos.clone();
  targetPos.y += 1.0;
  const dir = targetPos.sub(m.origin).normalize();
  g.projectiles.fire(g.player, g.player.def.shot, m.origin, dir);
  // Manuell updaten bis Treffer
  for (let i = 0; i < 60; i++) {
    g.projectiles.update(1/60, i/60);
  }
  const afterKill = { alive: bot.alive, respawnTimer: +bot.respawnTimer.toFixed(2) };
  // Respawn-Timer direkt auf 0 setzen
  bot.respawnTimer = 0.001;
  await new Promise(r => setTimeout(r, 500));
  const respawned = { alive: bot.alive, health: bot.health + bot.shield };
  return { before, afterKill, respawned };
});
console.log('KILL/RESPAWN:', JSON.stringify(killResult));

// 6. Punkte testen
const scoreResult = await page.evaluate(() => ({
  score: window.Game.match?.playerScore,
  kills: window.Game.match?.playerKills,
  wave: window.Game.match?.wave,
  matchState: window.Game.match?.state
}));
console.log('SCORE:', JSON.stringify(scoreResult));

// 7. Screenshot
await page.screenshot({ path: '/Users/djcm/Desktop/ai-workspace2/projects/Jarvis/workspace/Game/Spiel/.test-game.png' });
console.log('Screenshot gespeichert');

console.log('--- Fehler ---');
console.log(logs.length ? logs.join('\n') : '(keine)');

await browser.close();
