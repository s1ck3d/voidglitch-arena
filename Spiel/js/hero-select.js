/* NULLSPUR · Heldauswahl vor Betreten der Arena
   Gemeinsame Auswahl-Logik für das Hauptmenü (index.html, 3D-Vorschau über
   window.Viewer auf der Bühne) und die Arena (Spiel/index.html, 3D-Vorschau
   über window.HeroViewer auf #heroCanvas).

   Ablauf: Auswahlbildschirm mit 3D-Vorschau der sechs Figuren und 15-Sekunden-
   Timer. Der Spieler kann jederzeit bestätigen (Button / Enter / Leertaste);
   läuft der Timer ab, wird die aktuell markierte Figur automatisch genommen
   und der Start-Callback (onStart(id, { auto, weapon })) ausgelöst.
   Rechts steht ein kleines Waffenauswahl-Fenster mit den drei Waffen der
   Übungsarena; die Wahl bestimmt die Startwaffe (onWeaponPick(name)).
   Klassisches Skript: window.HeroSelect */
(function () {
  'use strict';

  const DURATION_MS = 15000;
  const WANTED = ['kipp', 'odra', 'vesper', 'nyxa', 'korvax', 'vanta']; // Reihenfolge wie Viewer-Chips
  // Die Waffen der Übungsarena (Namen wie in js/weapons.js / Spiel/js/game.js)
  const WEAPONS = ['Wespenstich', 'Drossel', 'Langeder Atempause', 'Donnerkeil'];
  const WEAPON_INFO = {
    'Wespenstich': { sub: 'Koil-Karabiner', stat: 'Schaden 17 · Dauerfeuer', key: 'wespenstich' },
    'Drossel': { sub: 'Schrotlauncher', stat: 'Schaden 12×10 · Nahkampf', key: 'drossel' },
    'Langeder Atempause': { sub: 'Markscheidgewehr', stat: 'Schaden 95 · Zielfernrohr', key: 'langeder' },
    'Donnerkeil': { sub: 'Raketenwerfer', stat: 'Flächenschaden 125 · Mauerbrecher', key: 'donnerkeil' }
  };

  /* i18n: Texte über window.I18N (js/i18n.js). Fehlt es (z. B. Arena-Seite ohne i18n),
     gilt der bisherige deutsche Text als Fallback. */
  function t(key, vars, fallback) {
    if (window.I18N && window.I18N.t) return window.I18N.t(key, vars, fallback);
    return String(fallback != null ? fallback : key).replace(/\{(\w+)\}/g, function (m, n) {
      return vars && vars[n] != null ? String(vars[n]) : m;
    });
  }
  function escHtml(s) {
    return String(s).replace(/[&<>"']/g, function (c) { return ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]; });
  }
  // Charaktertexte (Untertitel, Beschreibung, Waffe, Schuss) aus chars.<id>.<feld>, sonst Original.
  function charText(id, field, fallback) {
    return t('chars.' + id + '.' + field, null, fallback || '');
  }

  const el = {
    root: document.getElementById('heroSelect'),
    cards: document.getElementById('heroCards'),
    timeLeft: document.getElementById('heroTimeLeft'),
    timerBar: document.getElementById('heroTimerBar'),
    timer: document.getElementById('heroTimer'),
    name: document.getElementById('heroName'),
    sub: document.getElementById('heroSub'),
    desc: document.getElementById('heroDesc'),
    weapon: document.getElementById('heroWeapon'),
    shot: document.getElementById('heroShot'),
    startBtn: document.getElementById('heroStartBtn'),
    weaponWin: document.getElementById('hsWeaponWin'),
    weaponList: document.getElementById('hsWeaponList'),
    canvas: document.getElementById('heroCanvas') || document.getElementById('stage')
  };
  if (!el.root) return;

  function preview() {
    return window.HeroPreview || window.HeroViewer || window.Viewer || null;
  }
  function weaponNames() {
    const v = window.NULLSPUR_WEAPONS && window.NULLSPUR_WEAPONS.visuals;
    if (v) {
      const ks = WEAPONS.filter(function (k) { return !!v[k]; });
      if (ks.length) return ks;
    }
    return WEAPONS.slice();
  }
  function weaponMeta(name) {
    const W = window.NULLSPUR_WEAPONS;
    const v = (W && W.visualOf) ? W.visualOf(name) : null;
    const fb = WEAPON_INFO[name] || { sub: '', stat: '' };
    const mag = (W && W.magSize) ? W.magSize(name) : null;
    let color = '#5ff5e1';
    if (v && v.colors && v.colors.primary != null) {
      try { color = '#' + ('000000' + Number(v.colors.primary).toString(16)).slice(-6); } catch (_) { /* egal */ }
    }
    const label = t('weapon.' + fb.key + '.label', null, fb.sub || (v && v.label) || '');
    const stat = t('weapon.' + fb.key + '.stat', null, fb.stat);
    return { label: label, stat: stat, mag: mag, color: color };
  }
  function defOf(id) {
    return (window.GC && GC.chars && GC.chars[id]) || null;
  }
  function order() {
    const p = preview();
    let ids = (p && p.charIds && p.charIds.length) ? p.charIds.slice() : ((window.GC && GC.order) ? GC.order.slice() : []);
    ids.sort(function (a, b) { const ia = WANTED.indexOf(a), ib = WANTED.indexOf(b); return (ia < 0 ? 99 : ia) - (ib < 0 ? 99 : ib); });
    return ids;
  }
  function valid(id) { return !!id && order().indexOf(id) >= 0; }

  const state = {
    open: false, selected: null, weapon: null, deadline: 0, openedAt: 0, raf: 0, timeoutId: 0,
    timed: true,
    onStart: null, onCancel: null, onWeaponPick: null, onSelect: null, auto: false, lastAuto: false
  };

  /* ---------------- Waffenauswahl-Fenster (rechts) ---------------- */
  function buildWeaponButtons() {
    if (!el.weaponList) return;
    el.weaponList.innerHTML = '';
    weaponNames().forEach(function (name) {
      const m = weaponMeta(name);
      const b = document.createElement('button');
      b.type = 'button'; b.className = 'hsWeapon'; b.dataset.weapon = name;
      b.setAttribute('role', 'radio'); b.setAttribute('aria-checked', 'false');
      b.style.setProperty('--c', m.color);
      const text = document.createElement('span'); text.className = 'hsWeaponText';
      const nm = document.createElement('b'); nm.textContent = name;
      const sub = document.createElement('small'); sub.textContent = m.label + (m.mag ? ' · ' + t('hero.weaponShots', { n: m.mag }, '{n} Schuss') : '');
      text.appendChild(nm); text.appendChild(sub);
      if (m.stat) { const em = document.createElement('em'); em.textContent = m.stat; text.appendChild(em); }
      const dot = document.createElement('span'); dot.className = 'hsWeaponDot';
      const chk = document.createElement('span'); chk.className = 'hsWeaponCheck'; chk.setAttribute('aria-hidden', 'true'); chk.textContent = '✓';
      b.appendChild(dot); b.appendChild(text); b.appendChild(chk);
      b.addEventListener('click', function () { selectWeapon(name); });
      el.weaponList.appendChild(b);
    });
  }

  function renderWeapon() {
    if (!el.weaponList) return;
    Array.from(el.weaponList.querySelectorAll('.hsWeapon')).forEach(function (b) {
      const on = b.dataset.weapon === state.weapon;
      b.classList.toggle('selected', on);
      b.setAttribute('aria-checked', String(on));
    });
    if (el.weaponWin) el.weaponWin.dataset.weapon = state.weapon || '';
  }

  function selectWeapon(name) {
    if (weaponNames().indexOf(name) < 0) return false;
    const changed = state.weapon !== name;
    state.weapon = name;
    renderWeapon();
    try { localStorage.setItem('nullspur-weapon', name); } catch (_) { /* optional */ }
    // Vorschau sofort updaten: der Held zieht die gewählte Waffe sichtbar an,
    // ohne dass die Arena gestartet werden muss (Arena- und Hauptmenü-Viewer
    // haben beide setWeapon(name); Models/js/viewer.js und Spiel/js/hero-viewer.js).
    if (changed || state.open) {
      const p = preview();
      if (p && p.setWeapon) {
        try { p.setWeapon(name); } catch (err) { console.error('[HeroSelect] Vorschau-Waffen-Fehler:', err); }
      }
    }
    if (changed && typeof state.onWeaponPick === 'function') {
      try { state.onWeaponPick(name); } catch (err) { console.error('[HeroSelect] Waffen-Hook-Fehler:', err); }
    }
    return true;
  }

  function cycleWeapon(step) {
    const list = weaponNames();
    let i = list.indexOf(state.weapon);
    if (i < 0) i = 0; else i = (i + step + list.length) % list.length;
    selectWeapon(list[i]);
  }

  /* ---------------- Karten ---------------- */
  function buildCards() {
    if (!el.cards) return;
    el.cards.innerHTML = '';
    order().forEach(function (id, i) {
      const d = defOf(id) || {};
      const b = document.createElement('button');
      b.type = 'button'; b.className = 'hsCard'; b.dataset.id = id; b.dataset.charId = id;
      b.setAttribute('role', 'radio'); b.setAttribute('aria-checked', 'false');
      b.style.setProperty('--c', d.accent || '#5ff5e1');
      b.innerHTML = '<span class="hsCardKey">' + (i + 1) + '</span>' +
        '<span class="hsCardDot"></span>' +
        '<span class="hsCardText"><b>' + escHtml(d.name || id.toUpperCase()) + '</b><small>' + escHtml(charText(id, 'subtitle', d.subtitle)) + '</small></span>';
      b.addEventListener('click', function () { select(id); });
      el.cards.appendChild(b);
    });
  }

  function renderInfo(id) {
    const d = defOf(id);
    if (!d) return;
    el.root.style.setProperty('--hs-accent', d.accent || '#5ff5e1');
    el.root.style.setProperty('--hs-accent2', d.accent2 || '#ff8a4a');
    // Textfelder zuerst (nicht von der Karten-Schleife abhängig); bei jedem Sprachwechsel neu.
    if (el.name) el.name.textContent = d.name || id;
    if (el.sub) el.sub.textContent = charText(id, 'subtitle', d.subtitle);
    if (el.desc) el.desc.textContent = charText(id, 'desc', d.desc);
    if (el.weapon) el.weapon.textContent = charText(id, 'weapon', d.weapon) || '–';
    if (el.shot) el.shot.textContent = charText(id, 'shot', d.shot && d.shot.name) || '–';
    if (el.cards) Array.from(el.cards.querySelectorAll('.hsCard')).forEach(function (c) {
      const on = c.dataset.id === id;
      c.classList.toggle('selected', on);
      c.setAttribute('aria-checked', String(on));
    });
    if (el.startBtn) {
      el.startBtn.dataset.char = id;
      // Ohne Countdown („Waffen & Charakter“/Loadout) ist der Button der Weg zurück ins
      // Hauptmenü; mit Countdown (Übungsarena) startet er weiterhin die Arena.
      if (state.timed) el.startBtn.innerHTML = t('hero.start', { name: escHtml(d.name || id.toUpperCase()) }, 'Arena starten · {name} ▶');
      else el.startBtn.textContent = t('hero.mainMenu', null, 'Hauptmenü');
    }
  }

  function select(id) {
    if (!valid(id)) return false;
    state.selected = id;
    // Auswahl sofort speichern: Ohne Countdown („Waffen & Charakter“) ist der
    // Bestätigungs-Button „Hauptmenü“ (cancel) – ohne Persistenz wäre die Wahl
    // verloren und der nächste normale Lauf (Übungsarena) würde den alten Helden laden.
    // Keys identisch zu go() in der Hauptmenü-glue (game.js): Viewer-ID in beide Keys.
    try { localStorage.setItem('nullspur-character-id', id); } catch (_) { /* optional */ }
    try { localStorage.setItem('nullspur-character', id); } catch (_) { /* optional */ }
    const p = preview();
    if (p && p.select) {
      try { p.select(id); } catch (err) { console.error('[HeroSelect] Vorschau-Fehler:', err); }
    }
    renderInfo(id);
    if (typeof state.onSelect === 'function') {
      try { state.onSelect(id); } catch (err) { console.error('[HeroSelect] onSelect-Hook-Fehler:', err); }
    }
    return true;
  }

  /* ---------------- Timer ---------------- */
  function renderTimer(remainingMs) {
    const rem = Math.max(0, remainingMs);
    if (el.timeLeft) el.timeLeft.textContent = String(Math.ceil(rem / 1000));
    if (el.timerBar) el.timerBar.style.transform = 'scaleX(' + Math.max(0, Math.min(1, rem / DURATION_MS)) + ')';
    if (el.timer) el.timer.classList.toggle('urgent', rem <= 3000);
  }

  // Sanftes Schwenken der Viewer-Kamera im Hauptmenü (nur window.Viewer, nicht beim Ziehen)
  let dragUntil = 0;
  const rootStage = (window.Viewer && el.canvas && el.canvas !== document.getElementById('heroCanvas')) ? el.canvas : null;
  if (rootStage) {
    rootStage.addEventListener('pointerdown', function () { dragUntil = performance.now() + 5000; });
  }

  // Auf Software-GL (z. B. SwiftShader im Headless-Browser) ist die Viewer-Bühne sehr träge.
  // Dann rendert die Vorschau im Hauptmenü während der Auswahl kleiner und mit selteneren
  // Schatten-Updates, damit Timer und Tasten flüssig bleiben. Auf echter GPU bleibt der
  // Viewer unverändert; Models/js/viewer.js selbst wird nicht angefasst.
  function isSoftwareGL() {
    try {
      const c = document.createElement('canvas');
      const gl = c.getContext('webgl2') || c.getContext('webgl');
      if (!gl) return false;
      const ext = gl.getExtension('WEBGL_debug_renderer_info');
      const name = String((ext && gl.getParameter(ext.UNMASKED_RENDERER_WEBGL)) || gl.getParameter(gl.RENDERER) || '');
      const lose = gl.getExtension('WEBGL_lose_context'); if (lose) lose.loseContext();
      return /swiftshader|llvmpipe|softpipe|software/i.test(name);
    } catch (_) { return false; }
  }
  let softSaved = null, lastShadowTick = 0;
  function tuneViewer(p) {
    if (!p || p !== window.Viewer || !p.renderer || softSaved) return;
    if (!isSoftwareGL()) return;
    const r = p.renderer;
    softSaved = { pr: r.getPixelRatio(), shadowAuto: r.shadowMap.autoUpdate };
    try { r.setPixelRatio(0.5); r.shadowMap.autoUpdate = false; r.shadowMap.needsUpdate = true; } catch (_) { /* egal */ }
  }
  function restoreViewer() {
    if (!softSaved) return;
    const r = window.Viewer && window.Viewer.renderer;
    try {
      if (r) { r.setPixelRatio(softSaved.pr); r.shadowMap.autoUpdate = softSaved.shadowAuto; r.shadowMap.needsUpdate = true; }
    } catch (_) { /* egal */ }
    softSaved = null;
  }

  /* ---------------- Zusatzlicht nur für den Helden ----------------
     Die Figuren wirken in der Auswahl zu dunkel (dunkle Rüstungs-/Stoffteile und im
     Hauptmenü der dunkle Schleier über der 3D-Bühne). Ein Spotlicht vom Kamera-
     Standpunkt auf die Figur hebt gezielt den Helden an; Boden und Menüflächen
     (DOM) werden nicht aufgehellt. Nur während die Auswahl offen ist. */
  // Im Hauptmenü liegt der dunkle Schleier von #heroSelect über der Viewer-Bühne –
  // dort muss das Licht stärker sein als in der Arena, wo die Figur frei steht.
  const HERO_SPOT = { color: 0xfff6ea, intensity: 110, angle: 0.44, penumbra: 0.9, decay: 2, distance: 22, refDist: 5.6, veilBoost: 2.4 };
  let rig = null;
  function removeRig() {
    if (!rig) return;
    try {
      if (rig.spot.parent) rig.spot.parent.remove(rig.spot);
      if (rig.target.parent) rig.target.parent.remove(rig.target);
    } catch (_) { /* egal */ }
    rig = null;
  }
  function updateRig(p) {
    const T = window.THREE;
    if (!T || !p || !p.scene || !p.camera) return;
    if (!rig || rig.scene !== p.scene) {
      removeRig();
      const spot = new T.SpotLight(HERO_SPOT.color, HERO_SPOT.intensity, HERO_SPOT.distance, HERO_SPOT.angle, HERO_SPOT.penumbra, HERO_SPOT.decay);
      spot.name = 'heroSelectFill'; spot.castShadow = false;
      const target = new T.Object3D(); target.name = 'heroSelectFillTarget';
      p.scene.add(spot); p.scene.add(target);
      spot.target = target;
      rig = { scene: p.scene, spot: spot, target: target };
    }
    const st = p.state || {};
    const cy = (p.model && p.model.centerY) ? p.model.centerY : 1.0;
    const tx = st.x || 0, ty = (st.y || 0) + cy, tz = st.z || 0;
    const cam = p.camera;
    try { cam.updateMatrixWorld(); } catch (_) { /* egal */ }
    rig.spot.position.setFromMatrixPosition(cam.matrixWorld);
    rig.spot.position.y += 0.45;
    rig.target.position.set(tx, ty, tz);
    rig.target.updateMatrixWorld();
    const dx = rig.spot.position.x - tx, dy = rig.spot.position.y - ty, dz = rig.spot.position.z - tz;
    const d = Math.sqrt(dx * dx + dy * dy + dz * dz) || HERO_SPOT.refDist;
    const k = Math.max(0.25, Math.min(1.8, (d / HERO_SPOT.refDist) * (d / HERO_SPOT.refDist)));
    rig.spot.intensity = HERO_SPOT.intensity * k * (p === window.Viewer ? HERO_SPOT.veilBoost : 1);
  }

  function idleSway() {
    if (softSaved) {
      const now = performance.now();
      if (now - lastShadowTick > 220) { lastShadowTick = now; const r = window.Viewer && window.Viewer.renderer; if (r) r.shadowMap.needsUpdate = true; }
    }
    const v = window.Viewer;
    if (!v || !v.cam || window.HeroPreview === v) return;
    if (performance.now() < dragUntil) return;
    const t = (performance.now() - state.openedAt) / 1000;
    v.cam.tAz = -0.42 + Math.sin(t * 0.55) * 0.55;
  }

  // Zeitgeber zusätzlich zu rAF: startet auch dann pünktlich, wenn ein Frame (z. B. bei
  // langsamer Software-GL) deutlich länger als 16 ms braucht.
  function armTimeout() {
    if (state.timeoutId) clearTimeout(state.timeoutId);
    if (!state.open || !state.deadline) return;
    const rem = state.deadline - performance.now();
    if (rem <= 0) { finish(true); return; }
    state.timeoutId = setTimeout(function () {
      state.timeoutId = 0;
      if (!state.open) return;
      if (performance.now() >= state.deadline) finish(true);
      else armTimeout();
    }, Math.ceil(rem) + 4);
  }

  function tick() {
    if (!state.open) return;
    idleSway();
    updateRig(preview());
    if (!state.timed) { // ohne Countdown: kein Zeittext, kein Balken, kein Auto-Start
      state.raf = requestAnimationFrame(tick);
      return;
    }
    // Die 15 Sekunden beginnen mit dem ersten gezeichneten Frame des Auswahlbildschirms.
    if (!state.deadline) { state.deadline = performance.now() + DURATION_MS; armTimeout(); }
    const rem = state.deadline - performance.now();
    renderTimer(rem);
    if (rem <= 0) { finish(true); return; }
    state.raf = requestAnimationFrame(tick);
  }

  /* ---------------- Öffnen / Schließen ---------------- */
  function open(opts) {
    opts = opts || {};
    if (state.open) return;
    buildCards();
    // Countdown/automatischer Start: Standard an (Übungsarena), per Option abschaltbar.
    state.timed = opts.heroSelectTimed !== false;
    // Alte Timer-Reste eines vorherigen Öffnens entfernen (kein Auto-Start aus der
    // zeitgesteuerten Auswahl in die neue, timerlose Auswahl hinein).
    state.deadline = 0;
    if (state.timeoutId) { clearTimeout(state.timeoutId); state.timeoutId = 0; }
    if (state.raf) { cancelAnimationFrame(state.raf); state.raf = 0; }
    state.onStart = typeof opts.onStart === 'function' ? opts.onStart : null;
    state.onCancel = typeof opts.onCancel === 'function' ? opts.onCancel : null;
    state.onWeaponPick = typeof opts.onWeaponPick === 'function' ? opts.onWeaponPick : null;
    state.onSelect = typeof opts.onSelect === 'function' ? opts.onSelect : null;
    state.auto = false;
    // Startwaffe: Vorgabe des Aufrufers, sonst zuletzt gewählte Waffe, sonst Wespenstich
    let w = opts.weapon;
    if (!w || weaponNames().indexOf(w) < 0) {
      try { const sw = localStorage.getItem('nullspur-weapon'); if (sw && weaponNames().indexOf(sw) >= 0) w = sw; } catch (_) { /* optional */ }
    }
    if (!w || weaponNames().indexOf(w) < 0) w = weaponNames()[0];
    state.weapon = w;
    // Startwaffe in der Vorschau setzen, bevor die erste Figur gebaut wird:
    // der Held steht ab dem ersten Frame mit der gewählten Waffe da.
    const pv = preview();
    if (pv && pv.setWeapon) { try { pv.setWeapon(w); } catch (err) { console.error('[HeroSelect] Vorschau-Startwaffe:', err); } }
    buildWeaponButtons();
    renderWeapon();
    let initial = opts.initial;
    if (!valid(initial)) {
      try { const s = localStorage.getItem('nullspur-character'); if (valid(s)) initial = s; } catch (_) { /* optional */ }
    }
    if (!valid(initial)) initial = valid('odra') ? 'odra' : order()[0];
    if (!initial) return; // keine Charaktere geladen

    state.open = true;
    state.openedAt = performance.now();
    el.root.classList.add('open');
    el.root.setAttribute('aria-hidden', 'false');
    document.body.classList.add('hero-open');
    const p = preview();
    tuneViewer(p);
    select(initial); // erst Figur bauen/setzen, dann Vorschau einblenden (kein doppelter Modellbau)
    if (p && p.setVisible) { try { p.setVisible(true); } catch (_) { /* egal */ } }
    updateRig(p);

    state.deadline = 0; // wird im ersten Tick gesetzt (Timer startet, wenn der Bildschirm steht)
    // .hsTimer-Block (Zeittext, Balken, „Automatischer Start") nur bei aktivem Countdown zeigen
    if (el.timer) el.timer.style.display = state.timed ? '' : 'none';
    if (state.timed) renderTimer(DURATION_MS);
    if (state.raf) cancelAnimationFrame(state.raf);
    state.raf = requestAnimationFrame(tick);
  }

  function close() {
    state.open = false;
    if (state.timeoutId) { clearTimeout(state.timeoutId); state.timeoutId = 0; }
    if (state.raf) { cancelAnimationFrame(state.raf); state.raf = 0; }
    removeRig();
    el.root.classList.remove('open');
    el.root.setAttribute('aria-hidden', 'true');
    document.body.classList.remove('hero-open');
    restoreViewer();
    const p = preview();
    if (p && p.setVisible) { try { p.setVisible(false); } catch (_) { /* egal */ } }
  }

  function finish(auto) {
    if (!state.open) return;
    const id = state.selected;
    const pickedWeapon = state.weapon;
    const cb = state.onStart;
    state.auto = !!auto;
    state.lastAuto = !!auto;
    close();
    if (cb) cb(id, { auto: !!auto, weapon: pickedWeapon });
    try { window.dispatchEvent(new CustomEvent('heroselect:start', { detail: { id: id, auto: !!auto, weapon: pickedWeapon } })); } catch (_) { /* egal */ }
  }

  function confirm() { finish(false); }

  // Abbruch wie Esc/F1: Auswahl schließen und onCancel auslösen (führt ins Hauptmenü).
  function cancel() {
    if (!state.open) return;
    const c = state.onCancel;
    close();
    if (c) c();
  }

  function cycle(step) {
    const ids = order();
    let i = ids.indexOf(state.selected);
    if (i < 0) i = 0; else i = (i + step + ids.length) % ids.length;
    select(ids[i]);
  }

  // Tastatur, solange die Auswahl offen ist (Capture-Phase: Spiel & Viewer bekommen nichts davon)
  window.addEventListener('keydown', function (e) {
    if (!state.open) return;
    if (e.metaKey || e.ctrlKey || e.altKey) return;
    e.stopImmediatePropagation();
    if (e.repeat) { e.preventDefault(); return; }
    const ids = order();
    // F1 wirkt wie Esc (Auswahl abbrechen, onCancel).
    if (e.code === 'Escape' || e.key === 'F1' || e.code === 'F1' || e.keyCode === 112) {
      e.preventDefault();
      cancel();
      return;
    }
    // Enter/Space bestätigt nur bei Countdown (Übungsarena). Ohne Countdown
    // („Waffen & Charakter") wirkt Enter wie Esc/F1: zurück ins Hauptmenü.
    if (e.code === 'Enter' || e.code === 'NumpadEnter' || e.code === 'Space') {
      e.preventDefault();
      if (state.timed) confirm(); else cancel();
      return;
    }
    if (e.code === 'ArrowLeft' || e.code === 'KeyA') { e.preventDefault(); cycle(-1); return; }
    if (e.code === 'ArrowRight' || e.code === 'KeyD') { e.preventDefault(); cycle(1); return; }
    if (e.code === 'ArrowUp') { e.preventDefault(); cycleWeapon(-1); return; }
    if (e.code === 'ArrowDown') { e.preventDefault(); cycleWeapon(1); return; }
    if (e.code.indexOf('Digit') === 0) {
      const n = +e.code.slice(5);
      if (n >= 1 && n <= ids.length) { e.preventDefault(); select(ids[n - 1]); }
      return;
    }
    if (e.code.indexOf('Numpad') === 0) {
      const n = +e.code.slice(6);
      if (n >= 1 && n <= ids.length) { e.preventDefault(); select(ids[n - 1]); }
      return;
    }
    e.preventDefault();
  }, true);

  if (el.startBtn) el.startBtn.addEventListener('click', function () {
    // „Hauptmenü“ im Loadout-Screen (ohne Countdown): zurück ins Hauptmenü statt Arena-Start.
    if (!state.timed) { cancel(); return; }
    confirm();
  });

  // Öffnet sich das Hauptmenü (z. B. Esc), schließt die Auswahl
  if (window.GameUI && window.GameUI.on) {
    window.GameUI.on('menu:open', function () { if (state.open) close(); });
  }

  // Sprachwechsel (Optionen): Karten, Waffenauswahl und Infobereich sofort neu beschriften.
  // Die statischen Texte des Overlays aktualisiert js/i18n.js selbst (data-i18n).
  if (window.I18N && window.I18N.onChange) {
    window.I18N.onChange(function () {
      buildCards();
      buildWeaponButtons();
      renderWeapon();
      if (state.selected) renderInfo(state.selected);
    });
  }

  window.HeroSelect = {
    duration: DURATION_MS / 1000,
    open: open,
    close: close,
    confirm: confirm,
    select: select,
    cycle: cycle,
    order: order,
    weapons: weaponNames,
    selectWeapon: selectWeapon,
    cycleWeapon: cycleWeapon,
    isOpen: function () { return state.open; },
    get selectedId() { return state.selected; },
    get weapon() { return state.weapon; },
    get wasAuto() { return state.lastAuto; },
    get openedAt() { return state.openedAt; },
    get deadline() { return state.deadline; },
    timeLeft: function () { return (state.open && state.deadline) ? Math.max(0, (state.deadline - performance.now()) / 1000) : (state.open ? DURATION_MS / 1000 : 0); }
  };
})();
