/* =========================================================================
   VOIDGL.ITCH.io-PROTOKOLL — Interface-Logik: Menü + HUD + Demo
   Kein Build-Schritt, keine Abhängigkeiten. Öffentliche API: window.GameUI
   ========================================================================= */
(function () {
  'use strict';

  const $ = (sel, root) => (root || document).querySelector(sel);
  const $$ = (sel, root) => Array.from((root || document).querySelectorAll(sel));
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));

  /* ================================================================ i18n-Helfer
     window.I18N kommt aus js/i18n.js. Fehlt es (z. B. Einbindung ohne i18n), gilt der
     deutsche Fallback-Text — die Oberfläche bleibt dann wie zuvor. */
  function t(key, vars, fallback) {
    return (window.I18N && window.I18N.t) ? window.I18N.t(key, vars, fallback) : fallback;
  }
  function escHtml(s) {
    return String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  }
  const WEAPON_KEYS = { 'Wespenstich': 'wespenstich', 'Drossel': 'drossel', 'Langeder Atempause': 'langeder', 'Donnerkeil': 'donnerkeil' };

  /* ================================================================ Status */
  const statusEl = $('#status'), statusText = $('#statusText');
  const statusState = { key: null, fallback: '', vars: null, action: false };
  function renderStatus() {
    if (!statusEl || !statusState.key) return;
    statusText.textContent = t(statusState.key, statusState.vars, statusState.fallback);
    statusEl.classList.toggle('action', statusState.action);
  }
  function setStatus(key, fallback, action, vars) {
    if (!statusEl) return;
    statusState.key = key;
    statusState.fallback = fallback != null ? fallback : key;
    statusState.vars = vars || null;
    statusState.action = !!action;
    renderStatus();
  }

  /* ================================================================ Menü */
  const menu = $('#menu');
  const views = { main: $('#view-main'), multiplayer: $('#view-multiplayer'), options: $('#view-options'), loadout: $('#view-loadout'), controls: $('#view-controls'), quit: $('#view-quit') };
  const viewStack = [];
  let menuOpen = false;

  function showView(name) {
    for (const k in views) if (views[k]) views[k].classList.toggle('on', k === name);
  }

  function syncLoadoutBodyClass() {
    // In der Loadout-Ansicht (#view-loadout) wird die 3D-Bühne (#stage) freigegeben:
    // Das Menü-Overlay wird transparent und die Box wandert nach rechts,
    // damit die gewählte Figur mit Waffe in 3D sichtbar ist.
    const isLoadout = currentViewName() === 'loadout';
    document.body.classList.toggle('menu-loadout', isLoadout && menuOpen);
  }

  function openMenu(view) {
    if (!menu) return;
    menu.classList.add('open');
    menuOpen = true;
    document.body.classList.add('menu-open');
    viewStack.length = 0;
    showView(view || 'main');
    const first = $('button.ctl', $('.view.on', menu)) || $('button.ctl', menu);
    if (first) first.focus({ preventScroll: true });
    // Beim allerersten Öffnen (während des Ladens, vor dem ersten Frame) ist das Overlay
    // noch nicht sichtbar (visibility wechselt erst mit der Transition) und focus() greift
    // nicht. Deshalb über die nächsten Frames nachholen, solange noch nichts im Menü
    // fokussiert ist. So liegt der Fokus im Hauptmenü sofort auf dem ersten Punkt
    // („Multiplayer Arena") und Enter betritt ihn ohne vorheriges Tabben.
    if (first && !menu.contains(document.activeElement)) {
      let tries = 0;
      const retryFocus = () => {
        if (!menuOpen || currentViewName() !== view) return;
        if (menu.contains(document.activeElement)) return;
        const b = $('button.ctl', $('.view.on', menu)) || $('button.ctl', menu);
        if (b) b.focus({ preventScroll: true });
        if (!menu.contains(document.activeElement) && ++tries < 12) requestAnimationFrame(retryFocus);
      };
      requestAnimationFrame(retryFocus);
    }
    setStatus('status.menu', 'Menü');
    syncLoadoutBodyClass();
    api.emit('menu:open', { view: view || 'main' });
  }

  function closeMenu() {
    if (!menu || !menuOpen) return;
    menu.classList.remove('open');
    menuOpen = false;
    document.body.classList.remove('menu-open');
    document.body.classList.remove('menu-loadout');
    api.emit('menu:close', {});
    if (!hudVisible) setStatus('status.game', 'Spiel');
  }

  function currentViewName() {
    for (const k in views) if (views[k] && views[k].classList.contains('on')) return k;
    return 'main';
  }
  function navTo(view) {
    if (!views[view]) return;
    const cur = currentViewName();
    if (cur !== view) viewStack.push(cur);
    showView(view);
    const focusable = $('button.ctl', views[view]);
    if (focusable) focusable.focus({ preventScroll: true });
    syncLoadoutBodyClass();
    api.emit('menu:navigate', { view });
  }
  function goBack() {
    const cur = currentViewName();
    if (cur === 'main') { closeMenu(); return; }
    const prev = viewStack.pop() || 'main';
    showView(prev);
    const focusable = $('button.ctl', $('.view.on', menu));
    if (focusable) focusable.focus({ preventScroll: true });
    syncLoadoutBodyClass();
    api.emit('menu:navigate', { view: prev });
  }

  // Aktions-Delegation
  if (menu) menu.addEventListener('click', (e) => {
    const btn = e.target.closest('[data-action]');
    if (!btn) return;
    const action = btn.dataset.action;
    api.emit('menu:action', { action });
    switch (action) {
      case 'start':
        api.emit('game:start', {});
        closeMenu();
        break;
      case 'multiplayer':
        api.emit('multiplayer:open', {});
        navTo('multiplayer');
        break;
      case 'options': navTo('options'); break;
      case 'loadout':
        // „Waffen & Charakter" öffnet dieselbe Heldauswahl wie „Übungsarena", aber ohne
        // Countdown/automatischen Start: erst die Bestätigung startet die Arena.
        api.emit('game:start', { heroSelectTimed: false });
        closeMenu();
        break;
      case 'controls': navTo('controls'); break;
      case 'quit': navTo('quit'); break;
      case 'back': goBack(); break;
    }
  });

  const btnQuitYes = $('#btnQuitYes');
  if (btnQuitYes) btnQuitYes.addEventListener('click', () => {
    api.emit('game:quit', {});
    closeMenu();
    setStatus('status.quit', 'Beendet', true);
    document.body.innerHTML = '<div style="position:fixed;inset:0;display:flex;align-items:center;justify-content:center;background:#061116;color:#f3efe2;font-family:system-ui,sans-serif;font-size:14px;letter-spacing:.14em;text-transform:uppercase">' + escHtml(t('quit.screenText', null, 'Sitzung beendet — Fenster schließen')) + '</div>';
  });

  // Pfeiltasten-/Enter-Navigation im Menü.
  // Absichtlich am window in der Capture-Phase statt am #menu-Element: Der Fokus kann
  // jederzeit außerhalb des Menüs landen (Klick auf Overlay-Rand oder Kopfzeile, blur(),
  // Browser die per Maus geklickten Buttons keinen Fokus geben). Ein Listener nur an #menu
  // bekam dann keine Tasten mehr — das Menü war per Tastatur tot und nur noch mit der Maus
  // bedienbar. Capture auf window läuft zudem vor dem Enter-/Pfeil-Handler des 3D-Viewers
  // (Models/js/viewer.js, Bubble auf window), der bei Enter sonst schießen würde.
  let lastMenuButton = null; // zuletzt fokussierter/geklickter Menüpunkt

  function menuNavItems() {
    const view = $('.view.on', menu);
    if (!view) return [];
    // Alle sichtbaren Buttons der aktiven Ansicht: Menüpunkte, Karten im Loadout,
    // Segment-Schalter/Toggles in den Optionen, Zurück-Buttons usw.
    return $$('button:not(:disabled)', view).filter(b => b.offsetParent !== null && b.getClientRects().length > 0);
  }

  function isMenuControl(el) {
    return !!(el && el.closest && el.closest('button, input, select, textarea, a, label, [contenteditable="true"], [contenteditable=""]'));
  }

  function refocusMenu() {
    if (!menuOpen || !menu) return;
    const active = document.activeElement; // kann null sein, wenn das Dokument keinen Fokus hat
    if (active && menu.contains(active)) return;
    const items = menuNavItems();
    if (!items.length) return;
    const target = items.indexOf(lastMenuButton) >= 0 ? lastMenuButton : items[0];
    target.focus({ preventScroll: true });
  }

  if (menu) {
    menu.addEventListener('focusin', (e) => {
      const b = e.target && e.target.closest ? e.target.closest('button') : null;
      if (b && menu.contains(b) && b.offsetParent !== null) lastMenuButton = b;
    });
    // Geklickten Button merken (manche Browser fokussieren ihn per Maus nicht) und nach
    // einem Klick auf freie Menüfläche den Fokus im Menü halten, damit die Pfeiltasten
    // sofort weiterfunktionieren.
    menu.addEventListener('click', (e) => {
      const b = e.target && e.target.closest ? e.target.closest('button') : null;
      if (b && menu.contains(b)) {
        if (b.offsetParent !== null) lastMenuButton = b;
        return;
      }
      if (!isMenuControl(e.target)) refocusMenu();
    });
  }

  window.addEventListener('keydown', (e) => {
    if (!menuOpen || !menu) return;
    if (e.metaKey || e.ctrlKey || e.altKey) return;
    const t = e.target;
    // Eingabefelder (Lobby-Name, Beitritts-Code) und Slider behalten ihre native
    // Pfeil-/Enter-Behandlung; die Multiplayer-Felder haben eigene Enter-Handler.
    if (t && t.closest && t.closest('input, textarea, select, [contenteditable="true"], [contenteditable=""]')) return;
    // Liegt der Fokus auf einem Bedienelement außerhalb des Menüs (z. B. Spiel-Dock), nicht eingreifen.
    // (Synthetische Events können als Ziel window statt eines DOM-Knotens tragen.)
    const isNode = !!(t && t.nodeType === 1);
    const outside = isNode && t !== document.body && t !== document.documentElement && !menu.contains(t);
    if (outside && isMenuControl(t)) return;

    // Enter betätigt den fokussierten Menü-Button — genau ein Klick pro Tastendruck.
    // Ist nichts im Menü fokussiert (z. B. <body> nach Klick auf den Rand), wird der
    // zuletzt markierte Punkt betätigt, sonst der erste.
    if (e.key === 'Enter') {
      const btn = t && t.closest ? t.closest('button') : null;
      const items = menuNavItems();
      let target = (btn && menu.contains(btn) && !btn.disabled) ? btn : null;
      if (!target) target = items.indexOf(lastMenuButton) >= 0 ? lastMenuButton : items[0];
      if (!target) return;
      e.preventDefault();
      // stopImmediatePropagation (nicht nur stopPropagation): Der Listener sitzt in der
      // Capture-Phase auf window. Mit stopPropagation würden weitere Capture-Listener auf
      // demselben Ziel (Heldauswahl, die der Klick gerade geöffnet hat) denselben Enter
      // sehen und sofort bestätigen. Und der Viewer-Schuss auf Enter wird unterbunden.
      e.stopImmediatePropagation();
      if (e.repeat) return; // gehaltener Enter löst nur einmal aus (kein Doppelklick nach Ansichtswechsel)
      target.click();
      return;
    }

    const isDown = e.key === 'ArrowDown' || e.key === 'ArrowRight';
    const isUp = e.key === 'ArrowUp' || e.key === 'ArrowLeft';
    if (!isDown && !isUp) return;
    const items = menuNavItems();
    if (!items.length) return;
    e.preventDefault();
    e.stopImmediatePropagation(); // sonst würde der Viewer/Spiel-Handler die Pfeile zusätzlich sehen
    const dir = isDown ? 1 : -1;
    let i = items.indexOf(document.activeElement);
    // In horizontalen Segment-Gruppen (z. B. Grafikqualität) bleibt links/rechts in der Gruppe.
    if (i >= 0 && (e.key === 'ArrowLeft' || e.key === 'ArrowRight')) {
      const grp = items[i].closest('.segGroup');
      if (grp) {
        const g = items.filter(b => grp.contains(b));
        const gi = g.indexOf(items[i]);
        if (g.length > 1) {
          lastMenuButton = g[(gi + dir + g.length) % g.length];
          lastMenuButton.focus();
          return;
        }
      }
    }
    if (i < 0) {
      // Kein Menüpunkt fokussiert: beim zuletzt markierten Punkt weitergehen, sonst
      // vorwärts beim ersten, rückwärts beim letzten beginnen.
      const last = items.indexOf(lastMenuButton);
      i = last >= 0 ? last : (dir > 0 ? -1 : 0);
    }
    const next = items[(i + dir + items.length) % items.length];
    lastMenuButton = next;
    next.focus();
  }, true);

  // Kehrt der Fensterfokus zurück (Tab-Wechsel, Alt-Tab) und nichts im Menü ist fokussiert,
  // den Fokus zurück ins Menü holen.
  window.addEventListener('focus', () => { refocusMenu(); });

  /* ---------------- Optionen-Widgets ----------------
     Alle Werte liegen in localStorage['nullspur-options']; Grafik (js/gfx.js) und
     Kampfsystem (js/combat.js) lesen sie beim Betreten einer Karte. */
  const OPT_KEY = 'nullspur-options';
  let saved = {};
  try { saved = JSON.parse(localStorage.getItem(OPT_KEY) || '{}') || {}; } catch (_) { saved = {}; }
  function saveOption(key, value) {
    saved[key] = value;
    try { localStorage.setItem(OPT_KEY, JSON.stringify(saved)); } catch (_) { /* privater Modus */ }
    api.emit('options:change', { key: key, value: value });
  }
  function bindSlider(inputId, valId, fmt) {
    const input = $(inputId), val = $(valId);
    if (!input || !val) return;
    if (saved[input.id] !== undefined) input.value = saved[input.id];
    const update = () => { val.textContent = fmt ? fmt(input.value) : input.value + '%'; };
    input.addEventListener('input', () => { update(); saveOption(input.id, +input.value); });
    update();
  }
  bindSlider('#optVolume', '#optVolumeVal');
  bindSlider('#optMusic', '#optMusicVal');
  bindSlider('#optSfx', '#optSfxVal');

  function bindSeg(groupSel, attr, evKey) {
    const group = $(groupSel);
    if (!group) return;
    if (saved[evKey] !== undefined) $$('button', group).forEach(b => b.setAttribute('aria-pressed', String(b.dataset[attr] === String(saved[evKey]))));
    group.addEventListener('click', (e) => {
      const btn = e.target.closest('button');
      if (!btn) return;
      $$('button', group).forEach(b => b.setAttribute('aria-pressed', String(b === btn)));
      saveOption(evKey, btn.dataset[attr]);
    });
  }
  bindSeg('#optQuality', 'q', 'quality');
  bindSeg('#optHudScale', 's', 'hudScale');

  function bindToggle(sel, key) {
    const t = $(sel);
    if (!t) return;
    if (key !== 'fullscreen' && saved[key] !== undefined) t.setAttribute('aria-pressed', String(!!saved[key]));
    t.addEventListener('click', () => {
      if (key === 'fullscreen') {
        // Ein einziger Vollbild-Pfad (js/fullscreen.js): merkt den Wunsch über Seitenwechsel,
        // hält Button und diesen Schalter synchron und setzt aria-pressed nach dem Ergebnis.
        const FS = window.NullspurFullscreen;
        if (FS) { FS.toggle(); return; }
        // Fallback ohne fullscreen.js
        const want = t.getAttribute('aria-pressed') !== 'true';
        try {
          if (want && document.documentElement.requestFullscreen) document.documentElement.requestFullscreen();
          else if (!want && document.exitFullscreen) document.exitFullscreen();
        } catch (_) { /* ohne Effekt, wenn der Browser ablehnt */ }
        t.setAttribute('aria-pressed', String(want));
        return;
      }
      const on = t.getAttribute('aria-pressed') !== 'true';
      t.setAttribute('aria-pressed', String(on));
      saveOption(key, on);
    });
  }
  bindToggle('#optInvertY', 'invertY');
  bindToggle('#optFullscreen', 'fullscreen');

  /* Sprache (Optionen): English / Deutsch / Español. Wechselt sofort ohne Neuladen,
     wird von js/i18n.js in localStorage (nullspur-language) gemerkt. */
  function bindLanguage() {
    const group = $('#optLanguage');
    if (!group) return;
    const I = window.I18N;
    const sync = () => {
      const cur = I ? I.getLanguage() : 'en';
      $$('button[data-lang]', group).forEach(b => b.setAttribute('aria-pressed', String(b.dataset.lang === cur)));
    };
    group.addEventListener('click', (e) => {
      const btn = e.target.closest('button[data-lang]');
      if (!btn) return;
      const lang = btn.dataset.lang;
      if (I) I.setLanguage(lang);
      sync();
      api.emit('options:change', { key: 'language', value: lang });
    });
    sync();
    if (I) I.onChange(sync);
  }
  bindLanguage();

  /* ---------------- Loadout-Auswahl ---------------- */
  function bindPickGrid(gridSel, attr) {
    const grid = $(gridSel);
    if (!grid) return;
    grid.addEventListener('click', (e) => {
      const card = e.target.closest('.pickCard');
      if (!card || card.classList.contains('locked')) return;
      $$('.pickCard', grid).forEach(c => {
        const sel = c === card;
        c.classList.toggle('selected', sel);
        c.setAttribute('aria-checked', String(sel));
      });
      const type = gridSel === '#charGrid' ? 'character' : 'weapon';
      // Auswahl sofort in localStorage speichern (bleibt nach Neuladen erhalten)
      try {
        if (type === 'character') localStorage.setItem('nullspur-character', card.dataset[attr]);
        else localStorage.setItem('nullspur-weapon', card.dataset[attr]);
      } catch (_) { /* optional */ }
      api.emit('loadout:change', { type, value: card.dataset[attr] });
      // Kurzer Schuss-Effekt in der 3D-Vorschau zur Bestätigung (nur bei Waffe)
      if (type === 'weapon' && window.Viewer && window.Viewer.fire) {
        try { window.Viewer.fire(); } catch (_) { /* egal */ }
      }
    });
  }
  bindPickGrid('#charGrid', 'char');
  bindPickGrid('#weaponGrid', 'weapon');

  /* ================================================================ HUD */
  const hud = $('#hud');
  const hpFill = $('#hpFill'), hpNum = $('#hpNum'), shFill = $('#shFill'), shNum = $('#shNum');
  const vitals = $('#vitals');
  const crosshair = $('#crosshair'), hitmarker = $('#hitmarker');
  const ammoMag = $('#ammoMag'), ammoReserve = $('#ammoReserve'), weaponName = $('#weaponName');
  const reloadWrap = $('#reloadWrap'), noAmmoHint = $('#noAmmoHint');
  const dmgVignette = $('#dmgVignette'), dmgArc = $('#dmgArc');
  const roundTime = $('#roundTime'), scoreAlly = $('#scoreAlly'), scoreEnemy = $('#scoreEnemy');
  const scoreboard = $('#scoreboard'), killfeed = $('#killfeed');
  const abilities = $$('.ability', document);

  const state = { hp: 100, hpMax: 100, sh: 50, shMax: 100, mag: 24, magSize: 24, reserve: 180, weapon: 'Koil-Karabiner »Wespenstich«', reloading: false };
  let hudVisible = false;
  let spreadTimer = null;

  function setHUDVisible(on) {
    hudVisible = !!on;
    if (hud) {
      hud.classList.toggle('on', hudVisible);
      hud.setAttribute('aria-hidden', String(!hudVisible));
    }
    if (!menuOpen) setStatus(hudVisible ? 'status.game' : 'status.paused', hudVisible ? 'Spiel' : 'Pause');
    api.emit('hud:visibility', { visible: hudVisible });
  }

  function setHealth(hp, max) {
    state.hpMax = max != null ? max : state.hpMax;
    state.hp = clamp(hp, 0, state.hpMax);
    const f = state.hpMax ? state.hp / state.hpMax : 0;
    if (hpFill) {
      hpFill.style.transform = 'scaleX(' + f + ')';
      hpFill.classList.toggle('low', f <= 0.3);
    }
    if (hpNum) {
      hpNum.innerHTML = Math.round(state.hp) + '<small>' + escHtml(t('hud.health', null, 'Leben')) + '</small>';
      hpNum.classList.toggle('low', f <= 0.3);
    }
    if (dmgVignette) dmgVignette.classList.toggle('critical', f > 0 && f <= 0.25);
    if (state.hp <= 0) api.emit('hud:death', {});
  }

  function setShield(sh, max) {
    state.shMax = max != null ? max : state.shMax;
    state.sh = clamp(sh, 0, state.shMax);
    const f = state.shMax ? state.sh / state.shMax : 0;
    if (shFill) shFill.style.transform = 'scaleX(' + f + ')';
    if (shNum) {
      shNum.innerHTML = Math.round(state.sh) + '<small>' + escHtml(t('hud.shield', null, 'Schild')) + '</small>';
      if (vitals) vitals.classList.toggle('exposed', f <= 0);
    }
  }

  function setAmmo(mag, reserve) {
    if (reserve != null) state.reserve = reserve;
    state.mag = clamp(mag, 0, state.magSize);
    if (ammoMag) {
      // Während des Nachladens zeigt die Munitionsanzeige den Text "Nachladen".
      ammoMag.textContent = state.reloading ? t('hud.reloading', null, 'Nachladen') : state.mag;
      ammoMag.classList.toggle('low', state.mag <= Math.ceil(state.magSize * 0.25));
    }
    if (ammoReserve) {
      ammoReserve.textContent = isFinite(state.reserve) ? state.reserve : '∞';
      ammoReserve.style.display = state.reloading ? 'none' : '';
    }
    if (noAmmoHint) noAmmoHint.classList.toggle('on', state.mag <= 0 && !state.reloading);
  }

  // Waffenanzeige: Name = lokalisierte Typ-Bezeichnung (z. B. „Koil-Karabiner“), Modus = Eigenname.
  function setWeapon(name, mode, fallbackName) {
    state.weapon = name;
    state.weaponMode = mode || '';
    state.weaponFallback = fallbackName || name;
    const key = WEAPON_KEYS[mode];
    const label = key ? t('weapon.' + key + '.label', null, state.weaponFallback) : name;
    if (weaponName) weaponName.innerHTML = escHtml(label) + (mode ? ' <span class="mode">»' + escHtml(mode) + '«</span>' : '');
  }

  function setSpread(px) {
    if (!crosshair) return;
    crosshair.style.setProperty('--spread', px + 'px');
    clearTimeout(spreadTimer);
    spreadTimer = setTimeout(() => crosshair.style.setProperty('--spread', '8px'), 140);
  }

  function fireShotFeedback(hit, kill) {
    setSpread(kill ? 22 : hit ? 14 : 18);
    if (hitmarker) {
      hitmarker.classList.remove('show', 'kill');
      void hitmarker.offsetWidth; // Animation neu starten
      hitmarker.classList.add('show');
      if (kill) hitmarker.classList.add('kill');
    }
    api.emit('hud:shot', { hit: !!hit, kill: !!kill });
  }

  function reload(durationMs) {
    if (state.reloading) return;
    state.reloading = true;
    setAmmo(state.mag, state.reserve); // Anzeige sofort auf "Nachladen" umstellen
    if (noAmmoHint) noAmmoHint.classList.remove('on');
    if (reloadWrap) {
      reloadWrap.classList.remove('on');
      void reloadWrap.offsetWidth;
      reloadWrap.classList.add('on');
    }
    setTimeout(() => {
      state.reloading = false;
      if (reloadWrap) reloadWrap.classList.remove('on');
      const need = state.magSize - state.mag;
      // Unendliche Reserve (Infinity): Magazin immer komplett füllen,
      // Reserve bleibt unverändert unendlich.
      const infiniteReserve = !isFinite(state.reserve);
      const take = infiniteReserve ? need : Math.min(need, state.reserve);
      setAmmo(state.mag + take, infiniteReserve ? Infinity : state.reserve - take);
      api.emit('hud:reloaded', {});
    }, durationMs || 2000);
  }

  /* Schaden mit Richtungsindicator: angleDeg = 0 vorne, 90 rechts, 180 hinten */
  function takeDamage(amount, angleDeg) {
    let remaining = amount;
    if (state.sh > 0) {
      const absorbed = Math.min(state.sh, remaining);
      setShield(state.sh - absorbed);
      remaining -= absorbed;
    }
    if (remaining > 0) setHealth(state.hp - remaining);
    if (dmgVignette) {
      dmgVignette.classList.remove('flash');
      void dmgVignette.offsetWidth;
      dmgVignette.classList.add('flash');
    }
    if (dmgArc && angleDeg != null) {
      dmgArc.style.setProperty('--ang', angleDeg + 'deg');
      dmgArc.classList.remove('show');
      void dmgArc.offsetWidth;
      dmgArc.classList.add('show');
    }
    api.emit('hud:damaged', { amount, angle: angleDeg == null ? null : angleDeg });
  }

  function addKillFeedEntry(killer, victim, weapon, killerIsAlly) {
    if (!killfeed) return;
    const item = document.createElement('div');
    item.className = 'kfItem';
    item.innerHTML =
      '<span class="who' + (killerIsAlly ? '' : ' enemy') + '"></span>' +
      '<svg class="skull" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3a7 7 0 0 1 7 7c0 2.4-1.2 4.2-3 5.4V19h-8v-3.6C6.2 14.2 5 12.4 5 10a7 7 0 0 1 7-7zm-2.5 6.2a1.4 1.4 0 1 0 0 2.8 1.4 1.4 0 0 0 0-2.8zm5 0a1.4 1.4 0 1 0 0 2.8 1.4 1.4 0 0 0 0-2.8z"/></svg>' +
      '<span class="who' + (killerIsAlly ? ' enemy' : '') + '"></span>' +
      '<span class="weapon"></span>';
    const whos = item.querySelectorAll('.who');
    whos[0].textContent = killer;
    whos[1].textContent = victim;
    const w = item.querySelector('.weapon');
    if (w) w.textContent = weapon || '';
    killfeed.prepend(item);
    while (killfeed.children.length > 5) killfeed.lastElementChild.remove();
    setTimeout(() => {
      item.classList.add('out');
      setTimeout(() => item.remove(), 320);
    }, 5200);
  }

  let timeLeft = 300;
  function setScore(ally, enemy) {
    if (scoreAlly) scoreAlly.textContent = ally;
    if (scoreEnemy) scoreEnemy.textContent = enemy;
    const me = $('#sbMeScore'), meKills = $('#sbMeKills');
    if (me) me.textContent = ally;
    if (meKills) meKills.textContent = Math.round(ally / 100); // 1 Kill = 100 Punkte in der Demo
  }

  function setTime(seconds) {
    timeLeft = Math.max(0, seconds | 0);
    const m = String(Math.floor(timeLeft / 60)).padStart(2, '0');
    const s = String(timeLeft % 60).padStart(2, '0');
    if (roundTime) {
      roundTime.textContent = m + ':' + s;
      roundTime.classList.toggle('urgent', timeLeft <= 30);
    }
    const sbTime = $('#sbTimeLeft');
    if (sbTime) sbTime.textContent = m + ':' + s;
  }

  let scoreboardOpen = false;
  function setScoreboard(open) {
    scoreboardOpen = !!open;
    if (scoreboard) scoreboard.classList.toggle('on', scoreboardOpen);
  }

  function setAbility(id, cdRatio, ready) {
    const el = abilities.find(a => a.dataset.abil === id);
    if (!el) return;
    const cover = el.querySelector('.cdCover'), txt = el.querySelector('.cdText');
    const r = clamp(cdRatio == null ? 0 : cdRatio, 0, 1);
    el.style.setProperty('--cd', String(r));
    if (cover) cover.style.setProperty('--cd', String(r));
    el.classList.toggle('cooling', r > 0);
    el.classList.toggle('ready', !!ready && r <= 0);
    if (txt) {
      const total = parseFloat(el.dataset.cdTotal) || 10;
      txt.textContent = r > 0 ? Math.ceil(r * total) + 's' : '';
    }
    if (r <= 0 && ready && !el.dataset.wasCooling) {
      el.classList.remove('used'); void el.offsetWidth; el.classList.add('used');
    }
    el.dataset.wasCooling = r > 0 ? '1' : '';
  }

  function triggerAbility(id) {
    const el = abilities.find(a => a.dataset.abil === id);
    if (!el) return;
    el.classList.remove('used'); void el.offsetWidth; el.classList.add('used');
    api.emit('hud:ability', { id });
  }

  /* Scoreboard-Tabs */
  if (scoreboard) scoreboard.addEventListener('click', (e) => {
    const btn = e.target.closest('button[data-pane]');
    if (!btn) return;
    $$('.sbTabs button', scoreboard).forEach(b => b.setAttribute('aria-pressed', String(b === btn)));
    $$('.sbPane', scoreboard).forEach(p => p.classList.toggle('on', p.dataset.pane === btn.dataset.pane));
  });

  /* ================================================================ Öffentliche API */
  const listeners = {};
  const api = {
    version: '1.0.0',
    /* Menü */
    openMenu(view) { openMenu(view); },
    closeMenu() { closeMenu(); },
    isMenuOpen() { return menuOpen; },
    /* HUD */
    showHUD() { setHUDVisible(true); },
    hideHUD() { setHUDVisible(false); },
    isHUDVisible() { return hudVisible; },
    setHealth, setShield, setAmmo, setWeapon, setSpread, setScore, setTime,
    setAbility, triggerAbility,
    fireShotFeedback, reload, takeDamage, addKillFeedEntry, setScoreboard,
    /* Events: on/off */
    on(evt, fn) { (listeners[evt] = listeners[evt] || []).push(fn); return api; },
    off(evt, fn) { if (listeners[evt]) listeners[evt] = listeners[evt].filter(f => f !== fn); return api; },
    emit(evt, data) { (listeners[evt] || []).forEach(fn => { try { fn(data); } catch (err) { console.error('[GameUI] Listener-Fehler bei', evt, err); } }); (listeners['*'] || []).forEach(fn => { try { fn(evt, data); } catch (err) { console.error(err); } }); },
    /* Interner State-Zugriff für Tests/Demo */
    _state: state
  };
  window.GameUI = api;

  /* ================================================================ Demo-Verdrahtung */
  const btnDemoShoot = $('#btnDemoShoot'), btnDemoDamage = $('#btnDemoDamage'),
        btnDemoKill = $('#btnDemoKill'), btnDemoReload = $('#btnDemoReload');

  let demoKills = 0;
  function demoShoot() {
    if (state.mag <= 0) { demoDryFire(); return; }
    setAmmo(state.mag - 1, state.reserve);
    const hit = Math.random() < 0.7, kill = hit && Math.random() < 0.3;
    fireShotFeedback(hit, kill);
    if (kill) {
      demoKills++;
      addKillFeedEntry(t('hud.you', null, 'DU') + ' · VANTA-7', t('hud.enemyName', { n: demoKills % 3 + 1 }, 'Feind {n}'), t('weapon.wespenstich.label', null, 'Koil-Karabiner'), true);
      setScore(state._scoreAlly = (state._scoreAlly || 0) + 100, state._scoreEnemy || 0);
    }
  }
  function demoDryFire() {
    setSpread(30);
    if (noAmmoHint) { noAmmoHint.classList.add('on'); }
  }
  function demoDamage() {
    const ang = Math.random() * 360;
    takeDamage(14 + Math.random() * 18, ang);
    setSpread(26);
  }
  function demoKill() {
    demoKills++;
    addKillFeedEntry(t('hud.you', null, 'DU') + ' · VANTA-7', ['Nyx.exe', 'Sturmbrecher', 'ODESSA-Link'][demoKills % 3], t('weapon.wespenstich.label', null, 'Koil-Karabiner'), true);
    state._scoreAlly = (state._scoreAlly || 0) + 100;
    setScore(state._scoreAlly, state._scoreEnemy || 0);
    fireShotFeedback(true, true);
  }

  if (btnDemoShoot) btnDemoShoot.addEventListener('click', demoShoot);
  if (btnDemoDamage) btnDemoDamage.addEventListener('click', demoDamage);
  if (btnDemoKill) btnDemoKill.addEventListener('click', demoKill);
  if (btnDemoReload) btnDemoReload.addEventListener('click', () => reload(2000));

  /* Tastatur: M=Menü, H=HUD, Tab=Scoreboard, Space=Schuss, Esc/F1=Menü zu */
  window.addEventListener('keydown', (e) => {
    if (e.metaKey || e.ctrlKey || e.altKey) return;
    const tag = (e.target && e.target.tagName) || '';
    const onControl = tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'BUTTON' || tag === 'SELECT';
    // F1 hat dieselbe Funktion wie Esc; die Browser-Hilfe auf F1 wird immer unterdrückt.
    const isF1 = e.key === 'F1' || e.code === 'F1' || e.keyCode === 112;
    if (isF1) e.preventDefault();

    if (e.code === 'Tab') {
      if (menuOpen) return; // Tabnell Navigation im Menü nicht blockieren
      e.preventDefault();
      if (hudVisible) setScoreboard(true);
      return;
    }
    if (e.code === 'KeyM') {
      if (menuOpen) {
        // M im Menü verhält sich wie Esc: im Hauptmenü bleibt es offen
        // (kein closeMenu → kein menu:close → kein Start der Arena),
        // in Unteransichten geht eine Ebene zurück.
        if (currentViewName() !== 'main') goBack();
      } else openMenu('main');
      return;
    }
    if (e.code === 'KeyH' && !menuOpen) { setHUDVisible(!hudVisible); return; }
    if (e.code === 'Escape' || isF1) {
      if (menuOpen) {
        // Esc im Hauptmenü bleibt im Hauptmenü: es wird weder die Heldenauswahl
        // noch die Arena ausgelöst. Vorher rief closeMenu() den menu:close-Listener
        // in game.js auf → startGame() → Heldenauswahl mit 10-s-Timer → Arena-Start.
        // In Unteransichten (Multiplayer/Optionen/Loadout/Steuerung/Beenden) geht
        // Esc eine Ebene zurück (goBack → Hauptmenü).
        if (currentViewName() !== 'main') goBack();
      } else openMenu('main');
      return;
    }
    if ((e.code === 'Space' || e.code === 'Enter') && hudVisible && !menuOpen && !onControl) {
      e.preventDefault(); demoShoot(); return;
    }
    if (e.code === 'KeyR' && hudVisible && !menuOpen) { reload(2000); return; }
    if (e.code === 'KeyQ' && hudVisible && !menuOpen) { setAbility('shield', 0, true); triggerAbility('shield'); demoDamage(); return; }
    if (e.code === 'KeyE' && hudVisible && !menuOpen) { demoShoot(); demoShoot(); return; }
  });
  window.addEventListener('keyup', (e) => {
    if (e.code === 'Tab' && scoreboardOpen) setScoreboard(false);
  });
  window.addEventListener('blur', () => { if (scoreboardOpen) setScoreboard(false); });

  /* Demo-Rundenuhr + Fähigkeiten-Cooldowns laufen lassen */
  let demoTime = 300, demoCd = { shield: 0, salve: 0, dash: 0 };
  setInterval(() => {
    if (!hudVisible) return;
    demoTime = Math.max(0, demoTime - 1);
    setTime(demoTime);
    for (const id in demoCd) {
      if (demoCd[id] > 0) {
        demoCd[id] = Math.max(0, demoCd[id] - 1);
        setAbility(id, demoCd[id] / 12, demoCd[id] === 0);
      }
    }
  }, 1000);
  window.addEventListener('keydown', (e) => {
    if (!hudVisible || menuOpen) return;
    if (e.code === 'KeyQ') { demoCd.shield = 12; setAbility('shield', 1, false); }
    if (e.code === 'KeyE') { demoCd.salve = 8; setAbility('salve', 1, false); }
    if (e.code === 'ShiftLeft' || e.code === 'ShiftRight') { demoCd.dash = 4; setAbility('dash', 1, false); }
  });

  /* Startzustand der Demo: HUD an, Menü zu, Werte_initialisieren */
  setHealth(100, 100);
  setShield(50, 100);
  setAmmo(24, 180);
  setWeapon(t('weapon.wespenstich.label', null, 'Koil-Karabiner'), 'Wespenstich', 'Koil-Karabiner');
  setTime(300);
  setScore(0, 0);
  setHUDVisible(true);
  openMenu('main');

  /* Sprachwechsel: alle dynamisch gesetzten Texte dieser Datei neu zeichnen. */
  if (window.I18N) window.I18N.onChange(() => {
    renderStatus();
    setHealth(state.hp, state.hpMax);
    setShield(state.sh, state.shMax);
    setAmmo(state.mag, state.reserve);
    setWeapon(state.weapon, state.weaponMode, state.weaponFallback);
  });

  /* Debug-Haken für Tests */
  window.__ui = api;
})();