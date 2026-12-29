/* =========================================================================
   NULLSPUR: VOIDGL.ITCH.io-ARENA — Spiel-Einstieg (Glue-Layer)
   Verbindet Interface/app.js (Menü, HUD, window.GameUI) mit Models/js/viewer.js
   (3D-Bühne, window.Viewer) zu einem spielbaren Zustand:
   menu -> playing -> paused / gameover -> zurück ins Menü oder Neustart.

   Kein Build-Schritt. Läuft nach viewer.js und app.js (siehe index.html).
   Tastatur: im Spielzustand übernimmt dieses Skript alle Tasten im
   Abfang-Phase-Listener (capture) und steuert Viewer.keys selbst.
   ========================================================================= */
(function () {
  'use strict';

  const UI = window.GameUI;
  const V = window.Viewer;
  const T = window.THREE;
  if (!UI) { console.error('[Game] window.GameUI fehlt (Interface/app.js nicht geladen?)'); return; }

  /* ================================================================ Zustand */
  let state = 'menu'; // 'menu' | 'playing' | 'paused' | 'gameover'

  const CHAR_BY_CARD = { 'VANTA-7': 'vanta', 'KORVAX-7': 'korvax', 'NYXA-7': 'nyxa', 'VESPER-9': 'vesper', 'KIPP': 'kipp', 'ODRA': 'odra' };
  const CARD_BY_CHAR = { vanta: 'VANTA-7', korvax: 'KORVAX-7', nyxa: 'NYXA-7', vesper: 'VESPER-9', kipp: 'KIPP', odra: 'ODRA' };
  // Munition: jedes Magazin hat eine feste Größe (js/weapons.js, Standard 12–20).
  // Ist das Magazin leer, wird automatisch nachgeladen (Reload-Delay, siehe
  // RELOAD_MS); während des Nachladens ist kein Schießen möglich. Danach ist
  // das Magazin wieder voll. Die Reserve ist unbegrenzt (Infinity -> HUD zeigt ∞).
  const WCFG = window.NULLSPUR_WEAPONS || { magSize: function () { return 20; }, reloadMs: 2000 };
  const RELOAD_MS = WCFG.reloadMs || 2000;
  // i18n: t(key, vars, fallback) — ohne js/i18n.js greift der deutsche Fallback.
  function t(key, vars, fallback) {
    if (window.I18N && window.I18N.t) return window.I18N.t(key, vars, fallback);
    return String(fallback != null ? fallback : key).replace(/\{(\w+)\}/g, function (m, n) {
      return vars && vars[n] != null ? String(vars[n]) : m;
    });
  }
  // name = deutsche Typ-Bezeichnung (Fallback), i18nKey = Schlüsselpräfix 'weapon.<key>.label'
  const WEAPONS = {
    'Wespenstich':         { name: 'Koil-Karabiner',     i18nKey: 'wespenstich', mode: 'Wespenstich', mag: WCFG.magSize('Wespenstich'), reserve: Infinity, dmg: 24 },
    'Drossel':             { name: 'Schrotlauncher',    i18nKey: 'drossel',     mode: 'Drossel',      mag: WCFG.magSize('Drossel'), reserve: Infinity, dmg: 34 },
    'Langeder Atempause':  { name: 'Markscheidgewehr',  i18nKey: 'langeder',    mode: 'Langeder Atempause', mag: WCFG.magSize('Langeder Atempause'), reserve: Infinity, dmg: 90 },
    'Donnerkeil':          { name: 'Raketenwerfer',     i18nKey: 'donnerkeil',  mode: 'Donnerkeil',   mag: WCFG.magSize('Donnerkeil'), reserve: Infinity, dmg: 125 }
  };
  function weaponLabel(w) {
    if (!w) return t('common.weapon', null, 'Waffe');
    return t('weapon.' + w.i18nKey + '.label', null, w.name);
  }

  const game = {
    hp: 100, hpMax: 100, sh: 50, shMax: 100,
    mag: 20, magSize: 20, reserve: Infinity, weapon: 'Wespenstich',
    reloading: false, reloadTimer: null,
    allyScore: 0, enemyScore: 0, kills: 0, deaths: 0,
    roundTime: 300, elapsed: 0,
    cds: { shield: 0, salve: 0, dash: 0 },
    cdTotals: { shield: 12, salve: 8, dash: 4 },
    lastShotAt: 0, shotCd: 0.3,
    charId: 'vanta'
  };

  // Automatischen Nachladen starten/abschließen. UI.reload zeigt den Balken,
  // game.reloading sperrt das Schießen, nach RELOAD_MS ist das Magazin voll.
  function startReload() {
    if (game.reloading) return;
    game.reloading = true;
    UI.reload(RELOAD_MS);
    if (game.reloadTimer) clearTimeout(game.reloadTimer);
    game.reloadTimer = setTimeout(function () {
      game.reloadTimer = null;
      game.reloading = false;
      game.mag = game.magSize; // Reserve ist unendlich -> Magazin immer voll
      syncAmmoHUD();
    }, RELOAD_MS);
  }
  function cancelReload() {
    if (game.reloadTimer) { clearTimeout(game.reloadTimer); game.reloadTimer = null; }
    game.reloading = false;
  }

  /* ================================================================ Elemente */
  const $ = (s) => document.querySelector(s);
  const pauseOverlay = $('#pauseOverlay'), gameoverOverlay = $('#gameoverOverlay');
  const btnPauseResume = $('#btnPauseResume'), btnPauseMenu = $('#btnPauseMenu'), btnPauseQuit = $('#btnPauseQuit');
  const btnRetry = $('#btnRetry'), btnOverMenu = $('#btnOverMenu');
  const gameoverTitle = $('#gameoverTitle'), gameoverText = $('#gameoverText');
  const overKills = $('#overKills'), overScore = $('#overScore'), overTime = $('#overTime');
  const objDrones = $('#objDrones');

  /* ================================================================ 3D-Drohnen (Spielziele) */
  const drones = [];
  function buildDrones() {
    if (!V || !T) return;
    const spots = [
      { x: -2.4, y: 1.5, z: 2.8 },
      { x: 2.6, y: 1.9, z: 2.2 },
      { x: 0.2, y: 2.3, z: 4.2 }
    ];
    spots.forEach(function (p, i) {
      const g = new T.Group();
      const body = new T.Mesh(
        new T.IcosahedronGeometry(0.26, 1),
        new T.MeshStandardMaterial({ color: 0x22343c, roughness: 0.4, metalness: 0.7, emissive: 0x0a1418 })
      );
      body.castShadow = true;
      const core = new T.Mesh(
        new T.SphereGeometry(0.11, 16, 12),
        new T.MeshBasicMaterial({ color: 0xff6a3d })
      );
      core.position.set(0, 0, 0.2);
      const ring = new T.Mesh(
        new T.TorusGeometry(0.3, 0.03, 8, 32),
        new T.MeshStandardMaterial({ color: 0x5ff5e1, roughness: 0.3, metalness: 0.6, emissive: 0x114440 })
      );
      ring.rotation.x = Math.PI / 2;
      g.add(body); g.add(core); g.add(ring);
      g.position.set(p.x, p.y, p.z);
      V.scene.add(g);
      drones.push({ group: g, core: core, base: new T.Vector3(p.x, p.y, p.z), hp: 60, alive: true, respawn: 0, fireT: 2.5 + i * 1.5, phase: i * 2.1 });
    });
  }

  const raycaster = T ? new T.Raycaster() : null;
  const _ndc = T ? new T.Vector2(0, 0) : null;

  function droneHitScan() {
    if (!raycaster || !V || !V.camera) return null;
    raycaster.setFromCamera(_ndc, V.camera);
    const alive = drones.filter(d => d.alive);
    const meshes = alive.map(d => d.group);
    const hits = raycaster.intersectObjects(meshes, true);
    if (!hits.length) return null;
    // Trefferobjekt zurück zum Drohnen-Gruppen-Objekt
    let o = hits[0].object;
    while (o && !alive.some(d => d.group === o)) o = o.parent;
    if (!o) return null;
    return alive.find(d => d.group === o) || null;
  }

  function updateDrones(dt, t) {
    drones.forEach(function (d, i) {
      // Drohnen sind reine Spielobjekte: im Menü (Hauptmenü, Loadout-Vorschau, Heldauswahl)
      // bleiben sie unsichtbar – sonst ragen sie neben dem Loadout-Panel ins Bild und ihr
      // Schatten liegt auf der Vorschau-Bühne.
      if (!d.alive) {
        d.respawn -= dt;
        if (d.respawn <= 0) {
          d.alive = true; d.hp = 60; d.group.visible = state === 'playing';
          d.group.position.copy(d.base);
          d.fireT = 2 + Math.random() * 3;
        }
        return;
      }
      d.group.visible = state === 'playing';
      // Schweben + Drehen
      d.group.position.y = d.base.y + Math.sin(t * 1.8 + d.phase) * 0.16;
      d.group.rotation.y += dt * 1.2;
      // Drohne schießt zurück (nur im Spiel)
      if (state === 'playing') {
        d.fireT -= dt;
        if (d.fireT <= 0) {
          d.fireT = 3 + Math.random() * 4;
          const px = V.state.x, pz = V.state.z;
          const ang = Math.atan2(d.group.position.x - px, d.group.position.z - pz) * 180 / Math.PI;
          UI.takeDamage(6 + Math.random() * 10, ang);
        }
      }
    });
    if (objDrones) objDrones.textContent = String(drones.filter(d => d.alive).length);
  }

  /* ================================================================ Seitliche Steuerung
     Der Viewer (Models/js/viewer.js, wird parallel von einem anderen Agenten
     geändert) hat aktuell links/rechts vertauscht gemappt (dir = left - right).
     Statt viewer.js anzufassen, misst dieser Layer bei Start, wie D wirkt,
     und spiegelt die Seitentasten entsprechend. */
  let lateralFlip = false;   // true = viewer bewegt x entgegen der Tastenbeschriftung
  let lateralProbed = false;
  let leftHeld = false;      // eigene Dodge-Richtung
  let rightHeld = false;

  function syncLateralFromPhysical() {
    setLateral('left', leftHeld);
    setLateral('right', rightHeld);
  }

  function probeLateral(done) {
    if (!V) { done(); return; }
    const x0 = V.state.x;
    V.keys['d'] = true; V.keys['a'] = false;
    let waited = 0;
    (function step() {
      const dx = V.state.x - x0;
      if (dx !== 0) {
        V.keys['d'] = false; V.keys['a'] = false;
        V.state.x = 0; V.state.walk = 0; V.state.gait = 0;
        lateralFlip = dx < 0;
        lateralProbed = true;
        syncLateralFromPhysical();
        if (done) done();
        return;
      }
      waited += 100;
      if (waited >= 2500) { // Viewer-Loop lief (noch) nicht — Default beibehalten
        V.keys['d'] = false; V.keys['a'] = false;
        syncLateralFromPhysical();
        if (done) done();
        return;
      }
      setTimeout(step, 100);
    })();
  }
  function lateralKeyNames() {
    // Namen, unter denen der Viewer die Seitentasten gerade erwartet
    return lateralFlip ? { right: 'a', left: 'd' } : { right: 'd', left: 'a' };
  }
  function setLateral(side, down) {
    if (!V) return;
    const names = lateralKeyNames();
    V.keys[names[side]] = down;
    V.keys[side === 'left' ? names.right : names.left] = false;
  }

  /* ================================================================ HUD-Sync */
  function syncVitalsHUD() { UI.setHealth(game.hp, game.hpMax); UI.setShield(game.sh, game.shMax); }
  function syncAmmoHUD() {
    UI._state.magSize = game.magSize;
    UI.setAmmo(game.mag, game.reserve);
  }
  function syncWeaponHUD() {
    const w = WEAPONS[game.weapon] || WEAPONS['Wespenstich'];
    UI.setWeapon(weaponLabel(w), w.mode, w.name);
  }
  function syncScoreHUD() { UI.setScore(game.allyScore, game.enemyScore); }
  function syncAbilitiesHUD() {
    for (const id in game.cds) {
      const total = game.cdTotals[id];
      UI.setAbility(id, game.cds[id] / total, game.cds[id] <= 0);
    }
  }
  function charDisplayName(id) {
    const d = window.GC && GC.chars[id];
    return d ? d.name : id.toUpperCase();
  }
  function youLabel() { return t('hud.you', null, 'DU'); }
  function syncCharNameHUD() {
    const el = document.getElementById('sbMeName');
    if (el) el.textContent = youLabel() + ' · ' + charDisplayName(game.charId);
  }

  /* ================================================================ Loadout */
  function selectCharById(id, fromGrid) {
    if (!V || !window.GC || !GC.chars[id]) return;
    game.charId = id;
    // In localStorage merken: CARD_NAME (z. B. "VANTA-7") für die Karten,
    // Viewer-ID (z. B. "vanta") für Arena-Start und Heldauswahl.
    try { localStorage.setItem('nullspur-character', CARD_BY_CHAR[id] || id); } catch (_) { /* optional */ }
    try { localStorage.setItem('nullspur-character-id', id); } catch (_) { /* optional */ }
    V.select(id);
    syncCharNameHUD();
    // Karten-/Chip-Zustand spiegeln
    document.querySelectorAll('#charGrid .pickCard').forEach(function (c) {
      const sel = c.dataset.char === CARD_BY_CHAR[id];
      c.classList.toggle('selected', sel);
      c.setAttribute('aria-checked', String(sel));
    });
    const chips = document.querySelectorAll('#chips .chip');
    chips.forEach(function (c) { c.classList.toggle('active', c.dataset.id === id); });
  }

  // skipPreview: nur Zustand/HUD/LocalStorage übernehmen, ohne die 3D-Vorschau neu zu bauen
  // (z. B. Waffenwechsel im Waffenauswahl-Fenster der Heldauswahl – der komplette Modell-Neuaufbau
  //  würde die Auswahl dort spürbar verzögern).
  function selectWeaponByName(name, skipPreview) {
    const w = WEAPONS[name];
    if (!w) return;
    game.weapon = name;
    game.magSize = w.mag;
    game.mag = w.mag;
    game.reserve = w.reserve;
    cancelReload(); // Waffe gewechselt: Nachladen zurücksetzen, Magazin ist voll
    // In localStorage merken, damit die Wahl nach Neuladen erhalten bleibt
    try { localStorage.setItem('nullspur-weapon', name); } catch (_) { /* optional */ }
    syncWeaponHUD();
    syncAmmoHUD();
    if (skipPreview) return;
    // 3D-Vorschau auf die gewählte Waffe umstellen (Modell + Schuss-Effekt)
    if (V && V.setWeapon) { try { V.setWeapon(name); } catch (_) { /* egal */ } }
    // Kurzer Schuss-Effekt in der 3D-Vorschau zur Bestätigung der Waffe
    if (V && V.fire) { try { V.fire(); } catch (_) { /* egal */ } }
  }

  if (UI) {
    UI.on('loadout:change', function (e) {
      if (e.type === 'character') selectCharById(CHAR_BY_CARD[e.value] || 'vanta', true);
      else selectWeaponByName(e.value);
    });
  }

  /* ================================================================ Schuss */
  function glueShoot() {
    if (state !== 'playing') return;
    const now = performance.now() / 1000;
    if (now - game.lastShotAt < game.shotCd) return;
    if (game.reloading) return; // Während des Nachladens ist kein Schießen möglich
    if (game.mag <= 0) {
      UI.setSpread(30);
      // Auto-Reload: Magazin leer -> nach RELOAD_MS automatisch nachladen.
      startReload();
      UI.setAmmo(0, game.reserve);
      game.lastShotAt = now;
      return;
    }
    game.lastShotAt = now;
    // Cadenz der gewählten Waffe (Visuals-Konfiguration), sonst Charakter-Default
    const wv = WCFG.visualOf && WCFG.visualOf(game.weapon);
    game.shotCd = (wv && wv.shot && wv.shot.cd) || (V && V.def && V.def.shot && V.def.shot.cd) || 0.3;

    V.fire(); // visueller Schuss (Mündungsfeuer, Sound, Rückstoß)
    game.mag--;
    syncAmmoHUD();

    const hit = !!droneHitScan();
    if (hit) {
      const w = WEAPONS[game.weapon];
      hit.hp -= (w && w.dmg) || 24;
      const kill = hit.hp <= 0;
      UI.fireShotFeedback(true, kill);
      if (kill) {
        hit.alive = false; hit.group.visible = false; hit.respawn = 4;
        game.kills++; game.allyScore += 100;
        syncScoreHUD();
        UI.addKillFeedEntry(youLabel() + ' · ' + charDisplayName(game.charId), t('killfeed.drone', { n: drones.indexOf(hit) + 1 }, 'Drohne {n}'), weaponLabel(WEAPONS[game.weapon]), true);
      }
    } else {
      UI.fireShotFeedback(false, false);
    }

    if (game.mag <= 0) startReload(); // Auto-Reload bei leerem Magazin
  }

  /* ================================================================ Fähigkeiten */
  function useShield() {
    if (game.cds.shield > 0) return;
    game.cds.shield = game.cdTotals.shield;
    game.sh = Math.min(game.shMax, game.sh + 30);
    syncVitalsHUD();
    UI.triggerAbility('shield');
    UI.setSpread(12);
  }
  function useSalve() {
    if (game.cds.salve > 0) return;
    game.cds.salve = game.cdTotals.salve;
    UI.triggerAbility('salve');
    // Drei Schüsse in schneller Folge (Cd des Viewers bremst nativ)
    glueShoot();
    setTimeout(glueShoot, 140);
    setTimeout(glueShoot, 280);
  }
  function useDash() {
    if (game.cds.dash > 0 || !V) return;
    game.cds.dash = game.cdTotals.dash;
    const dir = leftHeld ? -1 : 1;
    V.dodge(dir);
    UI.triggerAbility('dash');
  }

  /* ================================================================ Rundenzustand */
  function resetRound() {
    game.hp = 100; game.sh = 50;
    game.allyScore = 0; game.enemyScore = 0; game.kills = 0; game.deaths = 0;
    game.roundTime = 300; game.elapsed = 0;
    game.cds = { shield: 0, salve: 0, dash: 0 };
    const w = WEAPONS[game.weapon] || WEAPONS['Wespenstich'];
    game.magSize = w.mag; game.mag = w.mag; game.reserve = w.reserve;
    cancelReload(); // Neues Rundenzustand: Magazin voll, kein Nachladen läuft
    syncVitalsHUD(); syncAmmoHUD(); syncWeaponHUD(); syncScoreHUD(); syncAbilitiesHUD();
    UI.setTime(300);
    UI.setScoreboard(false);
    drones.forEach(function (d) { d.alive = true; d.hp = 60; d.group.visible = true; d.group.position.copy(d.base); d.fireT = 2 + Math.random() * 3; });
  }

  function startGame(opts) {
    if (state === 'playing') return;
    const go = function (id, info) {
      // Gewählte Figur + Waffe merken und die Arena damit öffnen (chosen=1: Auswahl schon bestätigt).
      // Die Waffe aus dem Waffenauswahl-Fenster der Heldauswahl (info.weapon) geht vor.
      const weapon = (info && info.weapon && WEAPONS[info.weapon]) ? info.weapon : game.weapon;
      if (weapon !== game.weapon) selectWeaponByName(weapon, true);
      try {
        localStorage.setItem('nullspur-character', id);
        localStorage.setItem('nullspur-character-id', id);
        localStorage.setItem('nullspur-weapon', weapon);
      } catch (_) { /* optional */ }
      const params = '?char=' + encodeURIComponent(id) + '&chosen=1&weapon=' + encodeURIComponent(weapon);
      window.location.href = 'Spiel/index.html' + params;
    };
    // Heldauswahl vor Betreten der Arena: 3D-Vorschau auf der Viewer-Bühne, 15-s-Timer,
    // rechts das Waffenauswahl-Fenster (Startwaffe; Wahl aktualisiert Zustand + LocalStorage,
    // die 3D-Vorschau wird dafür nicht neu gebaut).
    // (startGame kann doppelt ankommen: game:start + menu:close – open() ist idempotent.)
    if (window.HeroSelect && window.HeroSelect.isOpen && window.HeroSelect.isOpen()) return;
    if (window.HeroSelect) {
      window.HeroSelect.open({
        initial: game.charId,
        weapon: game.weapon,
        heroSelectTimed: !(opts && opts.heroSelectTimed === false),
        onWeaponPick: function (name) { if (name !== game.weapon) selectWeaponByName(name, true); },
        // Auswahl sofort in game.charId spiegeln: Beim Loadout („Waffen & Charakter“)
        // endet die Auswahl über „Hauptmenü“ (onCancel) – ohne Sync bliebe game.charId
        // veraltet und die nächste Übungsarena würde den alten Helden zeigen.
        onSelect: function (id) { if (id !== game.charId) selectCharById(id, true); },
        onStart: go,
        onCancel: function () { UI.openMenu('main'); }
      });
      return;
    }
    // Fallback ohne Heldauswahl-Skript: direkt mit der zuletzt gewählten Figur starten.
    go(game.charId);
  }

  function pauseGame() {
    if (state !== 'playing') return;
    state = 'paused';
    clearKeys();
    UI.hideHUD();
    UI.setScoreboard(false);
    pauseOverlay.classList.add('open');
    document.body.classList.add('paused');
  }

  function resumeGame() {
    if (state !== 'paused') return;
    state = 'playing';
    pauseOverlay.classList.remove('open');
    document.body.classList.remove('paused');
    UI.showHUD();
  }

  let gameoverReason = null;
  function renderGameoverText() {
    const byTime = gameoverReason === 'time';
    if (gameoverTitle) gameoverTitle.textContent = byTime ? t('gameover.title.time', null, 'Rundenende') : t('gameover.title.death', null, 'Gefallen');
    if (gameoverText) gameoverText.textContent = byTime
      ? t('gameover.text.time', null, 'Die Zeit ist abgelaufen. Die Arena nimmt keine Gefangenen — aber das war eine runde Sitzung.')
      : t('gameover.text.death', null, 'Du bist in der Arena gestorben. Die Drohnen erinnern sich.');
  }

  function gameOver(reason) {
    if (state === 'gameover') return;
    state = 'gameover';
    clearKeys();
    game.deaths++;
    UI.hideHUD();
    UI.setScoreboard(false);
    gameoverReason = reason === 'time' ? 'time' : 'death';
    renderGameoverText();
    if (overKills) overKills.textContent = String(game.kills);
    if (overScore) overScore.textContent = String(game.allyScore);
    if (overTime) {
      const m = String(Math.floor(game.elapsed / 60)).padStart(2, '0');
      const s = String(Math.floor(game.elapsed % 60)).padStart(2, '0');
      overTime.textContent = m + ':' + s;
    }
    gameoverOverlay.classList.add('open');
    document.body.classList.add('gameover');
  }

  function toMenu() {
    state = 'menu';
    clearKeys();
    pauseOverlay.classList.remove('open');
    gameoverOverlay.classList.remove('open');
    document.body.classList.remove('paused', 'gameover');
    UI.openMenu('main');
  }

  /* ================================================================ Events der UI */
  let menuReturnView = 'main';
  UI.on('menu:open', function (event) { menuReturnView = event && event.view ? event.view : 'main'; });
  UI.on('menu:navigate', function (event) { if (event && event.view) menuReturnView = event.view; });
  UI.on('menu:action', function (event) { if (event && event.action === 'multiplayer') menuReturnView = 'multiplayer'; });
  UI.on('game:start', function (event) {
    // Detail kann direkt am Objekt hängen (UI-Bus) oder in event.detail (CustomEvent)
    const untimed = !!event && (event.heroSelectTimed === false ||
      (event.detail && event.detail.heroSelectTimed === false));
    startGame(untimed ? { heroSelectTimed: false } : undefined);
  });
  UI.on('menu:close', function () {
    if (state === 'paused') resumeGame();
    else if (state === 'menu' && menuReturnView === 'main') startGame();
  });
  UI.on('hud:death', function () { if (state === 'playing') gameOver('death'); });

  if (btnPauseResume) btnPauseResume.addEventListener('click', resumeGame);
  if (btnPauseMenu) btnPauseMenu.addEventListener('click', toMenu);
  if (btnPauseQuit) btnPauseQuit.addEventListener('click', function () { UI.openMenu('quit'); });
  if (btnRetry) btnRetry.addEventListener('click', function () { gameoverOverlay.classList.remove('open'); document.body.classList.remove('gameover'); startGame(); });
  if (btnOverMenu) btnOverMenu.addEventListener('click', toMenu);

  /* Dock-Buttons: Demo-Handler aus app.js durch Spiel-Handler ersetzen (Klonen) */
  function rebind(oldId, fn) {
    const old = document.getElementById(oldId);
    if (!old) return;
    const fresh = old.cloneNode(true);
    old.parentNode.replaceChild(fresh, old);
    fresh.addEventListener('click', fn);
  }
  rebind('btnDemoShoot', glueShoot);
  rebind('btnDemoDamage', function () { if (state === 'playing') { UI.takeDamage(14 + Math.random() * 18, Math.random() * 360); UI.setSpread(26); } });
  rebind('btnDemoKill', function () {
    if (state !== 'playing') return;
    game.kills++; game.allyScore += 100;
    syncScoreHUD();
    UI.addKillFeedEntry(youLabel() + ' · ' + charDisplayName(game.charId), ['Nyx.exe', 'Sturmbrecher', 'Drohne 2'][game.kills % 3], weaponLabel(WEAPONS[game.weapon]), true);
    UI.fireShotFeedback(true, true);
  });
  rebind('btnDemoReload', function () { if (state === 'playing') startReload(); });

  /* ================================================================ Tastatur (Capture-Takeover) */
  function clearKeys() {
    if (!V) return;
    for (const k in V.keys) V.keys[k] = false;
    V.state.aimHold = false;
    leftHeld = false; rightHeld = false;
  }

  function onKeyDown(e) {
    if (e.metaKey || e.ctrlKey || e.altKey) return;
    const k = e.key.toLowerCase();
    const code = e.code;
    // F1 wirkt wie Esc (Pause, Menü schließen, zurück ins Menü).
    const isF1 = e.key === 'F1' || code === 'F1' || e.keyCode === 112;

    if (state === 'menu') return; //native Menü-/Viewer-Tasten durchlassen

    // --- Spiel-/Pause-/Game-Over-Zustand: alles abfangen ---
    e.stopImmediatePropagation();

    if (state === 'playing') {
      if (code === 'Tab') { e.preventDefault(); UI.setScoreboard(true); return; }
      if (code === 'KeyM') { pauseGame(); UI.openMenu('main'); return; }
      if (code === 'Escape' || isF1) { if (isF1) e.preventDefault(); pauseGame(); return; }
      if (code === 'KeyH') { toggleHUD(); return; }
      if (code === 'KeyR') { e.preventDefault(); if (!e.repeat) { V.state.aimHold = true; startReload(); } else V.state.aimHold = true; return; }
      if (code === 'Space') { e.preventDefault(); if (!e.repeat) V.jump(); return; }
      if (code === 'KeyF' || code === 'Enter') { e.preventDefault(); if (!e.repeat) glueShoot(); return; }
      if (code === 'KeyQ') { e.preventDefault(); if (!e.repeat) useShield(); return; }
      if (code === 'KeyE') { e.preventDefault(); if (!e.repeat) useSalve(); return; }
      if (code === 'ShiftLeft' || code === 'ShiftRight') { e.preventDefault(); V.keys['shift'] = true; if (!e.repeat) useDash(); return; }
      if (code === 'KeyW' || code === 'ArrowUp') { e.preventDefault(); V.keys['w'] = true; return; }
      if (code === 'KeyS' || code === 'ArrowDown') { e.preventDefault(); V.keys['s'] = true; return; }
      if (code === 'KeyA' || code === 'ArrowLeft') { e.preventDefault(); leftHeld = true; rightHeld = false; syncLateralFromPhysical(); return; }
      if (code === 'KeyD' || code === 'ArrowRight') { e.preventDefault(); rightHeld = true; leftHeld = false; syncLateralFromPhysical(); return; }
      if (code >= 'Digit1' && code <= 'Digit6') {
        const ids = (V && V.charIds) || [];
        const id = ids[+code.slice(5) - 1];
        if (id) selectCharById(id, false);
        return;
      }
      return;
    }

    if (state === 'paused') {
      if (code === 'Escape' || code === 'KeyM' || isF1) { e.preventDefault(); if (UI.isMenuOpen()) UI.closeMenu(); else resumeGame(); return; }
      if (code === 'Enter') { e.preventDefault(); resumeGame(); return; }
      return;
    }

    if (state === 'gameover') {
      if (code === 'Enter') { e.preventDefault(); gameoverOverlay.classList.remove('open'); document.body.classList.remove('gameover'); startGame(); return; }
      if (code === 'Escape' || code === 'KeyM' || isF1) { e.preventDefault(); toMenu(); return; }
      return;
    }
  }

  let hudOn = true;
  function toggleHUD() { hudOn = !hudOn; if (hudOn) UI.showHUD(); else UI.hideHUD(); }

  function onKeyUp(e) {
    if (state === 'menu') return;
    e.stopImmediatePropagation();
    const code = e.code;
    if (code === 'Tab') { UI.setScoreboard(false); return; }
    if (code === 'KeyR' && V) V.state.aimHold = false;
    if (code === 'KeyW' || code === 'ArrowUp') V.keys['w'] = false;
    if (code === 'KeyS' || code === 'ArrowDown') V.keys['s'] = false;
    if (code === 'KeyA' || code === 'ArrowLeft') { leftHeld = false; syncLateralFromPhysical(); }
    if (code === 'KeyD' || code === 'ArrowRight') { rightHeld = false; syncLateralFromPhysical(); }
    if (code === 'ShiftLeft' || code === 'ShiftRight') V.keys['shift'] = false;
  }

  window.addEventListener('keydown', onKeyDown, true);
  window.addEventListener('keyup', onKeyUp, true);
  window.addEventListener('blur', function () {
    clearKeys();
    if (state === 'playing') pauseGame();
  });

  /* ================================================================ Hauptschleife (Spiel-Logik) */
  let last = performance.now();
  let hudAcc = 0;

  function frame(now) {
    requestAnimationFrame(frame);
    let dt = (now - last) / 1000; last = now;
    if (!(dt > 0)) dt = 0.016;
    if (dt > 0.1) dt = 0.1;
    const t = now / 1000;

    if (state === 'playing') {
      game.elapsed += dt;
      game.roundTime -= dt;
      if (game.roundTime <= 0) { game.roundTime = 0; UI.setTime(0); gameOver('time'); }
      else UI.setTime(Math.ceil(game.roundTime));

      for (const id in game.cds) if (game.cds[id] > 0) game.cds[id] = Math.max(0, game.cds[id] - dt);
      syncAbilitiesHUD();
      updateDrones(dt, t);
    } else if (state === 'menu' || state === 'gameover') {
      // Bühne lebt: Drohnen schweben weiter, feuern aber nicht
      updateDrones(dt, t);
    }

    hudAcc += dt;
    if (hudAcc > 0.25) { hudAcc = 0; if (state === 'playing') syncAbilitiesHUD(); }
  }

  /* ================================================================ Ambient-Killfeed */
  const NPC_ALLIES = ['ODESSA-Link', 'Sturmbrecher', 'Korvax-Einheit'];
  const NPC_ENEMIES = ['Nyx.exe', 'Vesper-9', 'Voidgl-Drohne'];
  setInterval(function () {
    if (state !== 'playing') return;
    const killer = NPC_ENEMIES[Math.floor(Math.random() * NPC_ENEMIES.length)];
    const victim = NPC_ALLIES[Math.floor(Math.random() * NPC_ALLIES.length)];
    game.enemyScore += 100;
    syncScoreHUD();
    UI.addKillFeedEntry(killer, victim, ['SEKTOR-Splitter', 'Glutstoß', 'Koil-Karabiner'][Math.floor(Math.random() * 3)], false);
  }, 22000);

  /* ================================================================ Optionen (soweit anschließbar) */
  UI.on('options:change', function (e) {
    if (e.key === 'hudScale') {
      const s = parseFloat(e.value) || 1;
      document.documentElement.style.fontSize = (16 * s) + 'px';
    }
    // Lautstärke: Interface/app.js speichert den Wert, js/combat.js wendet ihn im Spiel an.
    if (e.key === 'optVolume' || e.key === 'optMusic' || e.key === 'optSfx') {
      document.documentElement.style.setProperty('--ui-volume', e.value / 100);
    }
    // key === 'language': Die statischen Texte wendet js/i18n.js selbst an; die dynamischen
    // Texte dieses Skripts werden über I18N.onChange unten neu gezeichnet.
  });

  /* Sprachwechsel: dynamische Texte der Spiel-Ebene neu zeichnen. */
  if (window.I18N) window.I18N.onChange(function () {
    syncWeaponHUD();
    syncCharNameHUD();
    if (gameoverReason) renderGameoverText();
  });

  /* ================================================================ Start */
  // Initial: letzter Charakter + letzte Waffe bleiben erhalten; ohne Speicher gelten Defaults.
  try {
    // Zuerst die Viewer-ID (nullspur-character-id), dann der Karten-Name (nullspur-character)
    let stored = localStorage.getItem('nullspur-character-id');
    if (!stored) {
      const cardName = localStorage.getItem('nullspur-character');
      stored = cardName ? (CHAR_BY_CARD[cardName] || cardName) : null;
    }
    if (stored && window.GC && GC.chars[stored]) selectCharById(stored, true);
    else selectCharById('vanta', true);
  } catch (_) { if (V) selectCharById('vanta', true); }
  try {
    const storedWeapon = localStorage.getItem('nullspur-weapon');
    if (storedWeapon && WEAPONS[storedWeapon]) selectWeaponByName(storedWeapon);
    else selectWeaponByName('Wespenstich');
  } catch (_) { selectWeaponByName('Wespenstich'); }
  syncCharNameHUD();
  syncVitalsHUD();
  syncAmmoHUD();
  UI.setTime(300);
  UI.setScore(0, 0);
  syncAbilitiesHUD();
  buildDrones();
  requestAnimationFrame(function (t) { last = t; frame(t); });

  // Debug-/Testhaken
  window.__game = {
    get state() { return state; },
    get lateralProbed() { return lateralProbed; },
    get lateralFlip() { return lateralFlip; },
    game: game,
    start: startGame, pause: pauseGame, resume: resumeGame, over: gameOver, menu: toMenu,
    shoot: glueShoot, probeLateral: probeLateral, drones: drones
  };
})();