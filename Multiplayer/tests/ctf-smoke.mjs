// CTF-Smoke-Test: prüft die CTF-Regeln auf beiden CTF-Karten (Nachtprobe, Pulsader):
//  1) Flagge aufnehmen (Träger-Status) — lokaler Spieler nahe gegnerischer Flagge.
//  2) Dieb abschießen — Flagge bleibt am Treffpunkt liegen (Drop).
//  3) Flagge einsammeln — eigene Flagge kommt automatisch zurück in die Basis.
//  4) Punkt — eigene Flagge in Basis + gegnerische Flagge an eigener Basis.
//  5) 60 s Zuschauen — Spectator-Zustand nach dem Tod.
// Zusätzlich: Regression aller anderen Karten (state 'playing' + keine Pageerrors).
import { chromium } from '/Users/djcm/Desktop/ai-workspace2/projects/Jarvis/.jarvis/node/node_modules/playwright/index.mjs';
const EXE = '/Users/djcm/Library/Caches/ms-playwright/chromium_headless_shell-1234/chrome-headless-shell-mac-arm64/chrome-headless-shell';
const BASE = process.env.BASE || 'http://127.0.0.1:8765/';
const browser = await chromium.launch({ headless: true, args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--no-sandbox'], executablePath: EXE });

const results = { maps: {}, regressions: [], logs: [] };
const page = await browser.newPage({ viewport: { width: 1280, height: 800 } });
page.on('console', m => { if (m.type() === 'error') results.logs.push('console: ' + m.text()); });
page.on('pageerror', e => results.logs.push('pageerror: ' + e.message));

async function enter(map) {
  await page.goto(BASE + 'Umgebung/index.html?map=' + map + '&char=vanta', { waitUntil: 'load', timeout: 30000 });
  await page.waitForFunction(() => window.MoonGame && window.MoonGame.state === 'playing', null, { timeout: 20000 });
  await page.waitForFunction(() => window.MoonGame && window.MoonGame.network.status === 'connected', null, { timeout: 20000 });
  await page.waitForTimeout(1500);
}

// --- CTF-Logik-Test auf einer Karte ---
async function testCtf(map) {
  await enter(map);
  const r = { map, ctfActive: false, take: null, drop: null, return: null, point: null, spectate: null, hud: null };

  r.ctfActive = await page.evaluate(() => !!(window.MoonGame && MoonGame.ctf && MoonGame.ctf.active));
  if (!r.ctfActive) return r;

  // 1) Flagge aufnehmen: Spieler an die gegnerische Flagge stellen und updateCtf.
  r.take = await page.evaluate(() => {
    const G = window.MoonGame;
    const teams = G.ctfTeams;
    const own = G.ctfFlag(teams[0]), foe = G.ctfFlag(teams[1]);
    if (!own || !foe) return { ok: false, why: 'keine Flags' };
    // Gegnerische Flagge aufnehmen (Position des Spielers dorthin setzen).
    MoonGame.player.pos.set(foe.x, foe.y, foe.z);
    MoonGame.updateCtf(0.016);
    const f = MoonGame.ctfFlag(teams[1]);
    return { ok: f.state === 'carried' && f.carrierId === MoonGame.player.id, state: f.state, carrier: f.carrierId };
  });

  // 2) Dieb abschießen: Flagge liegt am Treffpunkt (Drop). takeDamage des Trägers.
  //    WICHTIG: takeDamage hat eine Spawn-Schutz-Sperre (invuln > 0) — die muss
  //    vorher weg, sonst bleibt die Flagge 'carried' (wie im echten Spiel nach
  //    Ablauf der Sperre beim ersten Treffer).
  r.drop = await page.evaluate(() => {
    const G = window.MoonGame;
    const own = G.ctfFlag(G.ctfTeams[0]);
    // Träger an eine Position stellen (nicht Basis), dann töten -> Drop dort.
    MoonGame.player.pos.set(10, 0.3, 10);
    MoonGame.player.invuln = 0;          // Spawn-Schutz aufheben (echtes Spiel: nach 1 s)
    MoonGame.player.health = 1;
    MoonGame.player.takeDamage(9999, 'bot-trainer');
    const f = G.ctfFlag(G.ctfTeams[1]);
    return { ok: f.state === 'dropped' && f.carrierId === null && Math.abs(f.x - 10) < 0.01 && Math.abs(f.z - 10) < 0.01, state: f.state, x: f.x, z: f.z, alive: MoonGame.player.alive };
  });

  // 3) Flagge einsammeln: eigene Flagge (nach Drop) zurück in die Basis.
  r.return = await page.evaluate(() => {
    const G = window.MoonGame;
    // Eigene Flagge wieder aufhebbar machen: Spieler an die eigene Basis stellen,
    // updateCtf -> take (base -> carried), dann return-Check -> base.
    const own = G.ctfFlag(G.ctfTeams[0]);
    MoonGame.player.pos.set(own.baseX, own.baseY, own.baseZ);
    MoonGame.updateCtf(0.016);           // take own (base -> carried)
    const afterTake = MoonGame.ctfFlag(G.ctfTeams[0]).state;
    MoonGame.updateCtf(0.016);           // return-Check -> base (Spieler steht in Basis)
    const f = MoonGame.ctfFlag(G.ctfTeams[0]);
    return { ok: f.state === 'base' && f.carrierId === null && Math.abs(f.x - own.baseX) < 0.01, afterTake, state: f.state };
  });

  // 4) Punkt: gegnerische Flagge an EIGENE Basis bringen (eigene Flagge in Basis).
  //    Der Punkt-Check (Block 3 in updateCtf) verlangt: eigene Flagge 'base' UND
  //    gegnerische Flagge an der eigenen Basis (getragen ODER dort liegend). Der
  //    lokale Spieler läuft im Frame-Loop; der Test stellt den Zustand her und
  //    lässt ein paar Frames laufen, damit der Frame-Loop den Punkt setzen kann.
  r.point = await page.evaluate(() => {
    const G = window.MoonGame;
    const own = G.ctfFlag(G.ctfTeams[0]), foe = G.ctfFlag(G.ctfTeams[1]);
    const before = G.ctf.points[G.ctfTeams[0]] || 0;
    // Nach dem Drop-Test ist der lokale Spieler tot — wiederbeleben.
    MoonGame.player.alive = true;
    // Eigene Flagge zurück in die Basis (Sollzustand nach Schritt 3), gegnerische
    // Flagge an die eigene Basis bringen (getragen + dort abgestellt).
    MoonGame.updateCtf(0.016);           // Frame 1: take own (base -> carried) + return-Check
    MoonGame.updateCtf(0.016);           // Frame 2: return-Check -> own wieder base
    const f = MoonGame.ctfFlag(G.ctfTeams[1]);
    f.state = 'carried';
    f.carrierId = MoonGame.player.id;
    f.x = own.baseX; f.y = own.baseY; f.z = own.baseZ;
    MoonGame.player.pos.set(own.baseX, own.baseY, own.baseZ);
    // Mehrere Frames laufen lassen: der Frame-Loop prüft den Punkt; zusätzlich
    // manuelle Aufrufe, damit der Test deterministisch ist.
    for (let i = 0; i < 3; i++) MoonGame.updateCtf(0.016);
    const pts = G.ctf.points[G.ctfTeams[0]];
    return { ok: pts > before, before, after: pts, last: G.ctf.last, ownState: MoonGame.ctfFlag(G.ctfTeams[0]).state, foeState: MoonGame.ctfFlag(G.ctfTeams[1]).state, pos: { x: own.baseX, z: own.baseZ } };
  });

  // 5) 60 s Spectator: Tod setzt spectateUntil auf +60 s; Respawn erst danach.
  r.spectate = await page.evaluate(() => {
    const G = window.MoonGame;
    const p = MoonGame.player;
    p.health = 1; p.shield = 0; p.invuln = 0;
    p.takeDamage(9999, 'bot-trainer');
    const spectateUntil = G.ctf.spectateUntil;
    return { ok: !p.alive && spectateUntil > 0 && G.ctfConfig.spectateSeconds === 60, alive: p.alive, spectateUntil, cfg: G.ctfConfig.spectateSeconds };
  });

  // HUD-Text prüfen (Träger/Flagge unterwegs/Flagge liegt).
  r.hud = await page.evaluate(() => window.MoonGame.ctfHudText());

  return r;
}

// --- Regression: alle anderen Karten betreten ---
const ALL_MAPS = [
  'nachtprobe', 'pulsader', 'glutwerk', 'wueste', 'insel', 'wolkenarchiv', 'faltbuch', 'tiefbecken',
  'lichtspiel', 'scherbenhof', 'klanggarten', 'schneekehre', 'siegelbank', 'meridian', 'freifahrt', 'ruecklauf',
];

for (const map of ALL_MAPS) {
  try {
    await enter(map);
    const info = await page.evaluate(() => ({ state: MoonGame.state, mapName: MoonGame.mapName, ctfActive: MoonGame.ctf.active, flags: MoonGame.world.flags ? MoonGame.world.flags.length : 0 }));
    results.maps[map] = info;
    results.regressions.push({ map, ok: info.state === 'playing', mapName: info.mapName, ctfActive: info.ctfActive, flags: info.flags });
  } catch (e) {
    results.regressions.push({ map, ok: false, error: String(e).slice(0, 200) });
  }
}

// CTF-Details auf beiden CTF-Karten testen (Nachtprobe + Pulsader).
for (const map of ['nachtprobe', 'pulsader']) {
  try {
    results['ctf_' + map] = await testCtf(map);
  } catch (e) {
    results['ctf_' + map] = { map, error: String(e).slice(0, 200) };
  }
}

await page.screenshot({ path: '/Users/djcm/Desktop/ai-workspace2/projects/Jarvis/workspace/Game/Multiplayer/tests/ctf-smoke.png' });
console.log(JSON.stringify(results, null, 2));
await browser.close();