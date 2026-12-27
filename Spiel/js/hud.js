/* NULLSPUR · HUD & UI
   Verwaltung der Spieloberfläche: Menü, HUD, Scoreboard, Endscreen.
   Das HUD nutzt das Interface-Design (siehe hud-interface.css und
   hud-interface.js – Komponenten übernommen aus Interface/).
   Öffentliche API unverändert: new window.HUD() mit showMenu/showGame/
   showCountdown/hideCountdown/update/showScoreboard/hideScoreboard/
   showEndscreen/hideEndscreen/setCrosshairAiming/setCrosshairTarget/showHitmarker.
   Klassisches Skript: window.HUD */
(function () {
  const CFG = window.SPECONFIG;
  const HI = window.HudInterface;
  const formatTime = HI.formatTime;

  /* i18n: Texte über window.I18N (js/i18n.js). Fehlt es, gilt der bisherige
     deutsche Text als Fallback. */
  function t(key, vars, fallback) {
    if (window.I18N && window.I18N.t) return window.I18N.t(key, vars, fallback);
    return String(fallback != null ? fallback : key).replace(/\{(\w+)\}/g, function (m, n) {
      return vars && vars[n] != null ? String(vars[n]) : m;
    });
  }

  // Match.registerKill meldet Kills an das aktive HUD (Killfeed + Kill-Hitmarker).
  // Wird hier einmalig umhüllt, damit match.js/game.js unverändert bleiben.
  let killHookInstalled = false;
  function installKillHook() {
    if (killHookInstalled || !window.Match || !window.Match.prototype) return;
    killHookInstalled = true;
    const orig = window.Match.prototype.registerKill;
    window.Match.prototype.registerKill = function (killer, victim) {
      const res = orig.apply(this, arguments);
      const active = HUD._active;
      if (active && killer && victim) {
        try { active.handleKill(killer, victim); } catch (_) { /* HUD darf das Spiel nie stören */ }
      }
      return res;
    };
  }

  function num(v) { const n = Number(v); return isFinite(n) ? n : 0; }

  function HUD() {
    const self = this;
    this.el = {
      menu: document.getElementById('menu'),
      hud: document.getElementById('hud'),
      scoreboard: document.getElementById('scoreboard'),
      endscreen: document.getElementById('endscreen'),
      countdown: document.getElementById('countdown'),
      crosshair: document.getElementById('crosshair'),
      hitmarker: document.getElementById('hitmarker'),
      // Scoreboard
      sbRows: document.getElementById('sb-rows'),
      // Endscreen
      esTitle: document.getElementById('es-title'),
      esStats: document.getElementById('es-stats'),
      // Menü
      classList: document.getElementById('class-list'),
      btnStart: document.getElementById('btn-start')
    };
    this.selectedClass = 'kipp';
    // Interface-HUD: alle Komponenten (Vitalität, Fadenkreuz, Killfeed, Scoreboard ...)
    this.ui = new HI();
    this._cache = Object.create(null);
    this._prevPlayer = null;
    this._prevHp = 0;
    this._prevSh = 0;
    this._match = null;
    this._scoreboardOpen = false;
    installKillHook();
    HUD._active = this;
    this._buildClassList();
    this._bindButtons();
    // Sprachwechsel: Text-Caches des Interface-HUD verwerfen, damit alle
    // dynamischen Texte (Welle, Ziel, Scoreboard, Endscreen) neu gezeichnet werden.
    if (window.I18N && window.I18N.onChange) {
      window.I18N.onChange(function () {
        try { self.ui.onLanguageChange(); } catch (_) { /* i18n darf das Spiel nie stören */ }
      });
    }
  }

  HUD.prototype._buildClassList = function () {
    // Das alte Klassen-Menü wurde durch die Heldauswahl (hero-select.js) ersetzt.
    if (!this.el.classList) return;
    const ids = ['kipp', 'odra', 'vesper', 'nyxa', 'korvax', 'vanta'];
    this.el.classList.innerHTML = '';
    ids.forEach(function (id) {
      const def = window.GC.chars[id];
      if (!def) return;
      const cls = CFG.classes[id];
      const btn = document.createElement('button');
      btn.className = 'class-card' + (id === 'kipp' ? ' selected' : '');
      btn.dataset.id = id;
      btn.style.setProperty('--accent', def.accent || '#5ff5e1');
      btn.innerHTML =
        '<span class="cc-name">' + (def.name || id) + '</span>' +
        '<span class="cc-sub">' + (def.subtitle || '') + '</span>' +
        '<span class="cc-stats">' + t('hud.classStats', { hp: cls.health, sh: cls.shield, dmg: cls.damage }, 'G:' + cls.health + ' S:' + cls.shield + ' Dmg:' + cls.damage) + '</span>';
      btn.addEventListener('click', function () {
        document.querySelectorAll('.class-card').forEach(c => c.classList.remove('selected'));
        btn.classList.add('selected');
        this.selectedClass = id;
      }.bind(this));
      this.el.classList.appendChild(btn);
    }, this);
  };

  HUD.prototype._bindButtons = function () {
    const self = this;
    if (this.el.btnStart) {
      this.el.btnStart.addEventListener('click', function () {
        if (self.onStart) self.onStart(self.selectedClass);
      });
    }
    const btnRematch = document.getElementById('btn-rematch');
    if (btnRematch) btnRematch.addEventListener('click', function () {
      if (self.onRematch) self.onRematch();
    });
    const btnMenu = document.getElementById('btn-menu');
    if (btnMenu) btnMenu.addEventListener('click', function () {
      if (self.onMenu) self.onMenu();
    });
    // Kein Sprung mehr in den Charakter-Viewer (Models/index.html) aus dem
    // Arena-Ablauf: Nach Match-Ende geht es nur noch per Rematch (gleicher
    // Held/Waffe) oder Hauptmenü (Root-index.html) weiter.
  };

  HUD.prototype.showMenu = function () {
    if (this.el.menu) this.el.menu.style.display = 'flex';
    if (this.el.hud) {
      this.el.hud.style.display = 'none';
      this.el.hud.classList.remove('on');
      this.el.hud.setAttribute('aria-hidden', 'true');
    }
    if (this.el.endscreen) this.el.endscreen.style.display = 'none';
    this._scoreboardOpen = false;
    this.ui.showScoreboard(false);
    this.ui.hideCountdown();
    if (this.el.crosshair) this.el.crosshair.style.display = 'none';
  };

  HUD.prototype.showGame = function () {
    if (this.el.menu) this.el.menu.style.display = 'none';
    if (this.el.hud) {
      this.el.hud.style.display = 'block';
      this.el.hud.classList.add('on');
      this.el.hud.setAttribute('aria-hidden', 'false');
    }
    if (this.el.endscreen) this.el.endscreen.style.display = 'none';
    this._scoreboardOpen = false;
    this.ui.showScoreboard(false);
    this.ui.reset();
    this.ui.hideCountdown();
    this._cache = Object.create(null);
    this._prevPlayer = null;
    this._prevHp = 0;
    this._prevSh = 0;
    if (this.el.crosshair) this.el.crosshair.style.display = '';
  };

  HUD.prototype.showCountdown = function (n) {
    this.ui.showCountdown(n);
  };

  HUD.prototype.hideCountdown = function () {
    this.ui.hideCountdown();
  };

  // Nächster lebender Gegner relativ zur Spieler-Blickrichtung (0° vorne, 90° rechts).
  // Das Spiel meldet dem HUD keinen Angreifer; die Richtung ist daher eine Näherung.
  function nearestEnemyAngle(player, bots) {
    if (!player || !player.pos || !bots || !bots.length) return null;
    let best = null, bestD = Infinity;
    for (let i = 0; i < bots.length; i++) {
      const f = bots[i] && (bots[i].fighter || bots[i]);
      if (!f || f === player || !f.alive || !f.pos) continue;
      const dx = f.pos.x - player.pos.x, dz = f.pos.z - player.pos.z;
      const d = dx * dx + dz * dz;
      if (d < bestD) { bestD = d; best = { dx: dx, dz: dz }; }
    }
    if (!best) return null;
    const yaw = player.yaw || 0;
    // Vorwärts = (sin yaw, cos yaw), Bildschirm-rechts = (-cos yaw, sin yaw) – wie in game.js.
    const forward = best.dx * Math.sin(yaw) + best.dz * Math.cos(yaw);
    const right = best.dx * -Math.cos(yaw) + best.dz * Math.sin(yaw);
    return Math.atan2(right, forward) * 180 / Math.PI;
  }

  HUD.prototype.update = function (player, match, bots) {
    if (!player || !match) return;
    const ui = this.ui;
    this._match = match;

    // Neuer Spieler (Rematch): Schadens-Tracking und Killfeed zurücksetzen
    if (this._prevPlayer !== player) {
      this._prevPlayer = player;
      this._prevHp = player.health;
      this._prevSh = player.shield;
      ui.clearKillFeed();
    }

    const hp = Math.max(0, Math.round(player.health));
    const sh = Math.max(0, Math.round(player.shield));
    ui.setHealth(player.health, player.maxHealth, hp + ' / ' + player.maxHealth);
    ui.setShield(player.shield, player.maxShield, sh + ' / ' + player.maxShield);

    // Schaden erkannt (Leben oder Schild gesunken): Vignette + Richtungsbogen
    const before = this._prevHp + this._prevSh;
    const now = player.health + player.shield;
    if (now < before - 0.5) ui.damage(before - now, nearestEnemyAngle(player, bots));
    this._prevHp = player.health;
    this._prevSh = player.shield;

    const hud = match.getHudData();
    ui.setWave(t('hud.wave', { wave: hud.wave, total: hud.wavesTotal }, 'Welle ' + hud.wave + ' / ' + hud.wavesTotal));
    ui.setTime(formatTime(hud.waveTimer), hud.state === 'playing' && hud.waveTimer <= 10);
    // Punkte: local füllt fighter.score; match.playerScore dient als Fallback,
    // falls player.score (noch) nicht mitgeschrieben wird.
    ui.setScore(String(Math.max(num(hud.score), num(player.score))));
    ui.setKills(String(Math.max(num(hud.kills), num(player.kills))));
    ui.setBots(t('hud.bots', { n: hud.aliveBots }, hud.aliveBots + ' Bots'));
    // Waffe + Munition: festes Magazin (js/weapons.js), Nachladen sichtbar.
    if (player.def && player.def.shot) ui.setWeapon(player.def.shot.name);
    ui.setAmmo(player.mag, player.magSize, player.reloading);

    // Zielanzeige oben links
    let detail;
    if (hud.state === 'countdown') detail = t('hud.state.countdown', null, 'Bereit machen …');
    else if (hud.state === 'waveBreak') detail = t('hud.state.break', { n: Math.ceil(hud.breakTimer) }, 'Wellenpause · nächste Welle in ' + Math.ceil(hud.breakTimer) + ' s');
    else if (hud.state === 'gameover') detail = t('hud.state.gameover', null, 'Einsatz beendet');
    else detail = t('hud.state.playing', { wave: hud.wave, total: hud.wavesTotal, n: hud.aliveBots }, 'Welle ' + hud.wave + ' / ' + hud.wavesTotal + ' · ' + hud.aliveBots + ' Gegner übrig');
    ui.setObjective(t('hud.objective.title', null, 'Hauptziel'), detail);

    // Dodge-Chips (Q/E) wurden aus dem HUD entfernt – keine setAbility-Aufrufe mehr.

    // Scoreboard live aktualisieren, solange es offen ist
    if (this._scoreboardOpen) this._renderScoreboard(player, match, bots || []);
  };

  HUD.prototype._renderScoreboard = function (player, match, bots) {
    if (!player) return;
    const rows = [];
    const mKills = match ? num(match.playerKills) : 0;
    const mDeaths = match ? num(match.playerDeaths) : 0;
    // Spieler: fighter.score (local) – Fallback match.playerScore, falls nicht gespiegelt
    const pScore = Math.max(num(player.score), match ? num(match.playerScore) : 0);
    rows.push({
      name: player.name || t('hud.you', null, 'DU'),
      kills: Math.max(num(player.kills), mKills),
      deaths: Math.max(num(player.deaths), mDeaths),
      score: pScore,
      me: true
    });
    for (let i = 0; i < bots.length; i++) {
      const b = bots[i];
      const f = b && (b.fighter || b);
      if (!f) continue;
      // Bestehendes Datenfeld pro Kämpfer: fighter.score / kills / deaths (wie bisher in hud.js).
      rows.push({
        name: f.name || t('hud.botName', { n: i + 1 }, 'BOT-' + (i + 1)),
        kills: num(f.kills),
        deaths: num(f.deaths),
        score: num(f.score != null ? f.score : b.score),
        me: false,
        enemy: true
      });
    }
    rows.sort(function (a, b) { return (b.score - a.score) || (b.kills - a.kills) || a.name.localeCompare(b.name); });

    let title = 'Arena';
    const timeRows = [];
    if (match && match.getHudData) {
      const hud = match.getHudData();
      title = t('sb.title.arena', { wave: hud.wave, total: hud.wavesTotal }, 'Arena · Welle ' + hud.wave + ' / ' + hud.wavesTotal);
      timeRows.push({ name: t('sb.time.waveTime', null, 'Wellenzeit'), value: formatTime(hud.waveTimer), status: hud.state === 'playing' ? t('sb.time.running', null, 'läuft') : (hud.state === 'waveBreak' ? t('sb.time.paused', null, 'Pause') : '—'), me: true });
      timeRows.push({ name: t('sb.time.wave', null, 'Welle'), value: hud.wave + ' / ' + hud.wavesTotal, status: hud.state === 'playing' ? t('sb.time.active', null, 'aktiv') : hud.state });
      timeRows.push({ name: t('sb.time.waveBreak', null, 'Wellenpause'), value: formatTime(hud.breakTimer), status: hud.state === 'waveBreak' ? t('sb.time.running', null, 'läuft') : '—' });
      timeRows.push({ name: t('sb.time.enemiesLeft', null, 'Gegner übrig'), value: String(hud.aliveBots), status: '—' });
    }
    this.ui.renderScoreboard({ title: title, rows: rows, timeRows: timeRows });
  };

  HUD.prototype.showScoreboard = function (player, bots, match) {
    const m = match || this._match || (window.Game && window.Game.match);
    this._scoreboardOpen = true;
    this._renderScoreboard(player, m, bots || []);
    this.ui.showScoreboard(true);
  };

  HUD.prototype.hideScoreboard = function () {
    this._scoreboardOpen = false;
    this.ui.showScoreboard(false);
  };

  HUD.prototype.showEndscreen = function (result, stats) {
    this.ui.hideCountdown();
    this.hideScoreboard();
    if (this.el.crosshair) this.el.crosshair.style.display = 'none';
    this.ui.showEndscreen(result, stats);
  };

  HUD.prototype.hideEndscreen = function () {
    this.ui.hideEndscreen();
    if (this.el.crosshair) this.el.crosshair.style.display = '';
  };

  // Crosshair-Zustände setzen
  HUD.prototype.setCrosshairAiming = function (aiming) {
    this.ui.setCrosshairAiming(aiming);
  };

  HUD.prototype.setCrosshairTarget = function (hasTarget) {
    this.ui.setCrosshairTarget(hasTarget);
  };

  HUD.prototype.showHitmarker = function () {
    this.ui.showHitmarker(false);
  };

  // Von installKillHook aufgerufen, wenn Match.registerKill einen Killer meldet
  HUD.prototype.handleKill = function (killer, victim) {
    if (!killer || !victim) return;
    const shot = killer.def && killer.def.shot;
    this.ui.addKillFeedEntry(
      killer.name || '?',
      victim.name || '?',
      shot ? shot.name : '',
      !!killer.isPlayer
    );
    if (killer.isPlayer) this.ui.showHitmarker(true);
  };

  window.HUD = HUD;
})();
