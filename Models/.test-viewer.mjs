import { chromium } from '/Users/djcm/Desktop/ai-workspace2/projects/Jarvis/.jarvis/node/node_modules/playwright/index.mjs';

const URL = process.env.VIEWER_URL || 'http://127.0.0.1:8137/index.html';
const outDir = '/Users/djcm/Desktop/ai-workspace2/projects/Jarvis/workspace/Game/Models';

const browser = await chromium.launch({
  headless: true,
  args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'],
  executablePath: '/Users/djcm/Library/Caches/ms-playwright/chromium_headless_shell-1234/chrome-headless-shell-mac-arm64/chrome-headless-shell'
});
const page = await browser.newPage({ viewport: { width: 1280, height: 800 } });
const logs = [];
page.on('console', m => { if (m.type() !== 'warning' || /error|fail/i.test(m.text())) logs.push(`[${m.type()}] ${m.text()}`); });
page.on('pageerror', e => logs.push(`[pageerror] ${e.message}`));
page.on('requestfailed', r => logs.push(`[reqfail] ${r.url()} ${r.failure()?.errorText}`));

await page.goto(URL, { waitUntil: 'load', timeout: 30000 });
await page.waitForTimeout(1200);

const init = await page.evaluate(() => ({
  three: !!window.THREE, rev: window.THREE && window.THREE.REVISION,
  viewer: !!window.Viewer, ids: window.Viewer && window.Viewer.charIds, chips: document.querySelectorAll('.chip').length,
  fx: !!(window.GC && GC.FX), cur: window.Viewer && window.Viewer.def && window.Viewer.def.id
}));
console.log('Init:', JSON.stringify(init));

for (const id of init.ids) {
  const r = await page.evaluate(async (id) => {
    Viewer.select(id);
    await new Promise(r => setTimeout(r, 350));
    const m = Viewer.computeMuzzle();
    const f = { x: 0, y: 0, z: 1 };
    const dot = m.dir.x * f.x + m.dir.y * f.y + m.dir.z * f.z;
    const before = GC.FX.count();
    Viewer.fire();
    await new Promise(r => setTimeout(r, 120));
    const after = GC.FX.count();
    return { id, origin: [+m.origin.x.toFixed(2), +m.origin.y.toFixed(2), +m.origin.z.toFixed(2)], dir: [+m.dir.x.toFixed(2), +m.dir.y.toFixed(2), +m.dir.z.toFixed(2)], dot: +dot.toFixed(2), fxBefore: before, fxAfter: after, shot: Viewer.def.shot.name, type: Viewer.def.shot.type };
  }, id);
  console.log('Char:', JSON.stringify(r));
  if (process.env.SHOTS !== '0') await page.screenshot({ path: `${outDir}/.shot-${id}.png` });
}

// Bewegungstest mit odra
await page.evaluate(() => { Viewer.select('odra'); });
await page.waitForTimeout(300);
const p0 = await page.evaluate(() => ({ ...Viewer.state }));
await page.keyboard.down('d'); await page.waitForTimeout(500); await page.keyboard.up('d');
const p1 = await page.evaluate(() => ({ x: Viewer.state.x, walk: Viewer.state.walk, gait: Viewer.state.gait }));
await page.keyboard.down('Shift'); await page.keyboard.down('a'); await page.waitForTimeout(500); await page.keyboard.up('a'); await page.keyboard.up('Shift');
const p2 = await page.evaluate(() => ({ x: Viewer.state.x, sprint: Viewer.state.sprint }));
await page.keyboard.press('Space'); await page.waitForTimeout(220);
const p3 = await page.evaluate(() => ({ y: Viewer.state.y, onGround: Viewer.state.onGround, air: Viewer.state.air }));
await page.screenshot({ path: `${outDir}/.shot-jump.png` });
await page.waitForTimeout(900);
const p4 = await page.evaluate(() => ({ y: Viewer.state.y, onGround: Viewer.state.onGround, land: Viewer.state.land }));
// Dodge wird nur noch per Button ⇤/⇥ ausgelöst (data-act="dl"/"dr"), Q/E lösen nichts aus.
await page.click('[data-act="dl"]'); await page.waitForTimeout(140);
const p5 = await page.evaluate(() => ({ x: Viewer.state.x, dodge: Viewer.state.dodge, dir: Viewer.state.dodgeDir, tilt: Viewer.state.tilt }));
await page.screenshot({ path: `${outDir}/.shot-dodge.png` });
await page.waitForTimeout(700); // Dodge-Dauer 0.30s + Cooldown 0.62s abwarten
await page.click('[data-act="dr"]'); await page.waitForTimeout(150);
const p6 = await page.evaluate(() => ({ x: Viewer.state.x }));
console.log('Move:', JSON.stringify({ p0x: p0.x, p1, p2, p3, p4, p5, p6 }));

// Schuss über echte Taste + Klick
await page.keyboard.press('f'); await page.waitForTimeout(150);
const shotKey = await page.evaluate(() => ({ fx: GC.FX.count(), state: document.getElementById('st-state').textContent }));
await page.mouse.click(640, 300); await page.waitForTimeout(150);
const shotClick = await page.evaluate(() => ({ fx: GC.FX.count() }));
// Drehen + Zoomen
const d0 = await page.evaluate(() => ({ ...Viewer.cam }));
await page.mouse.move(640, 400); await page.mouse.down(); await page.mouse.move(820, 360, { steps: 8 }); await page.mouse.up();
await page.mouse.wheel(0, -300);
await page.waitForTimeout(400);
const d1 = await page.evaluate(() => ({ az: +Viewer.cam.tAz.toFixed(2), pol: +Viewer.cam.tPol.toFixed(2), dist: +Viewer.cam.tDist.toFixed(2) }));
await page.screenshot({ path: `${outDir}/.shot-rot.png` });
console.log('Shots:', JSON.stringify({ shotKey, shotClick, d0: { az: +d0.tAz.toFixed(2), dist: +d0.tDist.toFixed(2) }, d1 }));

// Zurück auf Startansicht und KIPP/VANTA Nahaufnahme.
// Reset-Klick mit Diagnose: Layout des Buttons prüfen, isVisible() als Primary-Weg,
// sonst evaluate-Fallback. Danach Camera-Reset verifizieren.
const resetDiag = await page.evaluate(() => {
  const b = document.getElementById('btn-reset');
  if (!b) return { exists: false };
  const r = b.getBoundingClientRect();
  const cs = getComputedStyle(b);
  const hdr = document.getElementById('top');
  const hcs = hdr ? getComputedStyle(hdr) : null;
  return {
    exists: true,
    rect: { x: Math.round(r.x), y: Math.round(r.y), w: Math.round(r.width), h: Math.round(r.height) },
    display: cs.display, visibility: cs.visibility, opacity: cs.opacity, pe: cs.pointerEvents,
    header: hcs ? { display: hcs.display, visibility: hcs.visibility, pe: hcs.pointerEvents } : null
  };
});
console.log('RESET-DIAG:', JSON.stringify(resetDiag));
const resetVisible = await page.locator('#btn-reset').isVisible().catch(() => false);
console.log('RESET isVisible:', resetVisible);
if (resetVisible) {
  await page.click('#btn-reset');
} else {
  await page.evaluate(() => document.getElementById('btn-reset').click());
}
await page.waitForTimeout(400);
const resetCam = await page.evaluate(() => ({ tAz: +Viewer.cam.tAz.toFixed(3), tPol: +Viewer.cam.tPol.toFixed(3), x: +Viewer.state.x.toFixed(2), walk: Viewer.state.walk }));
console.log('RESET-CAM:', JSON.stringify(resetCam));
await page.evaluate(() => { Viewer.select('kipp'); });
await page.waitForTimeout(500);
await page.screenshot({ path: `${outDir}/.shot-kipp-aim.png` });
await page.keyboard.down('r'); await page.waitForTimeout(700); await page.keyboard.press('f'); await page.waitForTimeout(120);
await page.screenshot({ path: `${outDir}/.shot-kipp-fire.png` });
await page.keyboard.up('r');
await page.evaluate(() => { Viewer.select('vanta'); });
await page.waitForTimeout(500);
await page.keyboard.down('r'); await page.waitForTimeout(700); await page.keyboard.press('f'); await page.waitForTimeout(120);
await page.screenshot({ path: `${outDir}/.shot-vanta-fire.png` });
await page.keyboard.up('r');

console.log('--- Konsolenausgaben ---');
console.log(logs.length ? logs.join('\n') : '(keine Fehler)');
await browser.close();
