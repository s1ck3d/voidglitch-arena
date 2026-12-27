/* NULLSPUR · HUD-Interface
   Wiederverwendbare HUD-Komponenten im Interface-Design (übernommen aus
   Interface/app.js – HUD-Teil: Vitalität, Fadenkreuz, Treffermarker,
   Schadens-Vignette + Richtungsbogen, Fähigkeiten, Runde/Welle/Zeit,
   Scoreboard mit Tabs, Killfeed, Zielanzeige, Countdown, Endscreen).

   Markup-Vertrag (IDs, alle optional – fehlt ein Element, wird es übersprungen):
     #vitals, #health-fill, #health-text, #health-num, #shield-fill, #shield-text, #shield-num
     #dmgVignette, #dmgArc, #crosshair, #hitmarker
     .ability[data-abil][data-cd-total] mit .cdText
     #wave-text, #timer-text, #score-text, #weapon-text, #kills-text, #bots-text
     #obj-title, #obj-detail
     #scoreboard mit #sb-title, #sb-rows, #sb-time-rows, .sbTabs button[data-pane], .sbPane
     #killfeed, #countdown, #endscreen, #es-title, #es-stats
   Klassisches Skript: window.HudInterface */
(function () {
  'use strict';

  const clamp = function (v, a, b) { return Math.min(b, Math.max(a, v)); };
  const byId = function (id) { return document.getElementById(id); };

  /* i18n: Texte über window.I18N (js/i18n.js). Fehlt es, gilt der bisherige
     deutsche Text als Fallback. */
  function t(key, vars, fallback) {
    if (window.I18N && window.I18N.t) return window.I18N.t(key, vars, fallback);
    return String(fallback != null ? fallback : key).replace(/\{(\w+)\}/g, function (m, n) {
      return vars && vars[n] != null ? String(vars[n]) : m;
    });
  }

  function escapeHtml(value) {
    return String(value == null ? '' : value).replace(/[&<>"']/g, function (ch) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch];
    });
  }

  function formatTime(seconds) {
    let s = Math.max(0, Math.ceil(seconds || 0));
    const m = Math.floor(s / 60);
    const r = s % 60;
    return m + ':' + (r < 10 ? '0' : '') + r;
  }

  function HudInterface(opts) {
    opts = opts || {};
    this.root = opts.root || document;
    this.el = {
      vitals: byId('vitals'),
      hpFill: byId('health-fill'),
      hpText: byId('health-text'),
      hpNum: byId('health-num'),
      shFill: byId('shield-fill'),
      shText: byId('shield-text'),
      shNum: byId('shield-num'),
      dmgVignette: byId('dmgVignette'),
      dmgArc: byId('dmgArc'),
      crosshair: byId('crosshair'),
      hitmarker: byId('hitmarker'),
      killfeed: byId('killfeed'),
      waveText: byId('wave-text'),
      timerText: byId('timer-text'),
      scoreText: byId('score-text'),
      weaponText: byId('weapon-text'),
      ammoText: byId('ammo-text'),
      killsText: byId('kills-text'),
      botsText: byId('bots-text'),
      objTitle: byId('obj-title'),
      objDetail: byId('obj-detail'),
      scoreboard: byId('scoreboard'),
      sbTitle: byId('sb-title'),
      sbRows: byId('sb-rows'),
      sbTimeRows: byId('sb-time-rows'),
      countdown: byId('countdown'),
      endscreen: byId('endscreen'),
      esTitle: byId('es-title'),
      esStats: byId('es-stats')
    };
    this._cache = Object.create(null);
    this._abilities = null;
    this._spreadTimer = null;
    this._lastSb = null;   // zuletzt gerenderte Scoreboard-Daten (für Sprachwechsel)
    this._lastEnd = null;   // zuletzt gerenderte Endscreen-Daten (für Sprachwechsel)
    this._bindTabs();
  }

  /* ---------------------------------------------------------------- Helfer */
  function setText(self, key, el, val) {
    if (!el || self._cache[key] === val) return;
    self._cache[key] = val;
    el.textContent = val;
  }

  /* ---------------------------------------------------------------- Vitalität */
  HudInterface.prototype.setHealth = function (hp, max, text) {
    const el = this.el;
    const h = Number(hp) || 0;
    const m = Number(max) || 1;
    const f = clamp(h / m, 0, 1);
    const key = f.toFixed(3);
    if (el.hpFill && this._cache.hpF !== key) {
      this._cache.hpF = key;
      el.hpFill.style.transform = 'scaleX(' + f + ')';
      const low = f <= 0.3;
      el.hpFill.classList.toggle('low', low);
      if (el.hpNum) el.hpNum.classList.toggle('low', low);
      if (el.dmgVignette) el.dmgVignette.classList.toggle('critical', f > 0 && f <= 0.25);
    }
    if (text != null) setText(this, 'hpT', el.hpText, text);
  };

  HudInterface.prototype.setShield = function (sh, max, text) {
    const el = this.el;
    const s = Number(sh) || 0;
    const m = Number(max) || 1;
    const f = clamp(s / m, 0, 1);
    const key = f.toFixed(3);
    if (el.shFill && this._cache.shF !== key) {
      this._cache.shF = key;
      el.shFill.style.transform = 'scaleX(' + f + ')';
    }
    if (el.vitals) {
      const exposed = f <= 0;
      if (this._cache.exposed !== exposed) {
        this._cache.exposed = exposed;
        el.vitals.classList.toggle('exposed', exposed);
      }
    }
    if (text != null) setText(this, 'shT', el.shText, text);
  };

  /* ---------------------------------------------------------------- Runde / Welle / Zeit / Waffe */
  HudInterface.prototype.setWave = function (text) { setText(this, 'wave', this.el.waveText, String(text)); };

  HudInterface.prototype.setTime = function (text, urgent) {
    const el = this.el.timerText;
    if (!el) return;
    setText(this, 'timer', el, String(text));
    const u = !!urgent;
    if (this._cache.timerU !== u) {
      this._cache.timerU = u;
      el.classList.toggle('urgent', u);
    }
  };

  HudInterface.prototype.setScore = function (text) { setText(this, 'score', this.el.scoreText, String(text)); };
  HudInterface.prototype.setKills = function (text) { setText(this, 'kills', this.el.killsText, String(text)); };
  // Munitionsanzeige: "Aktuell / Magazin", während des Nachladens der Text "Nachladen".
  HudInterface.prototype.setAmmo = function (mag, magSize, reloading) {
    const m = Number(mag) || 0, ms = Number(magSize) || 1;
    const text = reloading ? t('hud.reloading', null, 'Nachladen') : (m + ' / ' + ms);
    setText(this, 'ammo', this.el.ammoText, text);
    if (this.el.ammoText) {
      const low = !reloading && m <= Math.ceil(ms * 0.25);
      this.el.ammoText.classList.toggle('low', low);
    }
  };
  HudInterface.prototype.setBots = function (text) { setText(this, 'bots', this.el.botsText, String(text)); };
  HudInterface.prototype.setWeapon = function (name) { setText(this, 'weapon', this.el.weaponText, String(name || '–')); };

  HudInterface.prototype.setObjective = function (title, detail) {
    setText(this, 'objT', this.el.objTitle, String(title || ''));
    setText(this, 'objD', this.el.objDetail, String(detail || ''));
  };

  /* ---------------------------------------------------------------- Fadenkreuz + Treffermarker */
  HudInterface.prototype.setCrosshairAiming = function (aiming) {
    if (this.el.crosshair) this.el.crosshair.classList.toggle('aiming', !!aiming);
  };

  HudInterface.prototype.setCrosshairTarget = function (hasTarget) {
    if (this.el.crosshair) this.el.crosshair.classList.toggle('target', !!hasTarget);
  };

  HudInterface.prototype.setSpread = function (px) {
    const ch = this.el.crosshair;
    if (!ch) return;
    ch.style.setProperty('--spread', px + 'px');
    clearTimeout(this._spreadTimer);
    this._spreadTimer = setTimeout(function () { ch.style.setProperty('--spread', '8px'); }, 140);
  };

  HudInterface.prototype.showHitmarker = function (kill) {
    const hm = this.el.hitmarker;
    if (!hm) return;
    hm.classList.remove('show', 'kill');
    void hm.offsetWidth; // Animation neu starten
    hm.classList.add('show');
    if (kill) hm.classList.add('kill');
    this.setSpread(kill ? 22 : 14);
  };

  HudInterface.prototype.fireShotFeedback = function (hit, kill) {
    this.showHitmarker(!!kill);
    this.setSpread(kill ? 22 : hit ? 14 : 18);
  };

  /* ---------------------------------------------------------------- Schaden */
  HudInterface.prototype.damage = function (amount, angleDeg) {
    const el = this.el;
    if (el.dmgVignette) {
      el.dmgVignette.classList.remove('flash');
      void el.dmgVignette.offsetWidth;
      el.dmgVignette.classList.add('flash');
    }
    if (el.dmgArc && angleDeg != null && isFinite(angleDeg)) {
      el.dmgArc.style.setProperty('--ang', angleDeg + 'deg');
      el.dmgArc.classList.remove('show');
      void el.dmgArc.offsetWidth;
      el.dmgArc.classList.add('show');
    }
  };

  /* ---------------------------------------------------------------- Fähigkeiten */
  HudInterface.prototype._abilityEls = function () {
    if (!this._abilities) this._abilities = Array.prototype.slice.call(document.querySelectorAll('.hud-if .ability'));
    return this._abilities;
  };

  HudInterface.prototype.setAbility = function (id, cdRatio, ready) {
    const el = this._abilityEls().find(function (a) { return a.dataset.abil === id; });
    if (!el) return;
    const r = clamp(cdRatio == null ? 0 : cdRatio, 0, 1);
    const rKey = r.toFixed(2);
    // cooling/ready müssen auch dann wechseln, wenn r unverändert bleibt, aber
    // der ready-Parameter umschlägt (Cooldown abgelaufen) — sonst hängt der
    // Chip nach dem ersten Durchlauf für immer im cooling-Zustand.
    const cooling = r > 0;
    const isReady = !!ready && r <= 0;
    if (el._cdKey !== rKey || el._isReady !== isReady) {
      el._cdKey = rKey;
      el._isReady = isReady;
      el.style.setProperty('--cd', rKey);
      el.classList.toggle('cooling', cooling);
      el.classList.toggle('ready', isReady);
      const txt = el.querySelector('.cdText');
      if (txt) {
        const total = parseFloat(el.dataset.cdTotal) || 10;
        let s = '';
        if (cooling) s = total < 5 ? (Math.ceil(r * total * 10) / 10).toFixed(1) + 's' : Math.ceil(r * total) + 's';
        if (txt.textContent !== s) txt.textContent = s;
      }
    }
    const wasCooling = el.dataset.wasCooling === '1';
    if (r <= 0 && ready && wasCooling) {
      el.classList.remove('used');
      void el.offsetWidth;
      el.classList.add('used');
    }
    const coolingKey = cooling ? '1' : '';
    if (el.dataset.wasCooling !== coolingKey) el.dataset.wasCooling = coolingKey;
  };

  HudInterface.prototype.triggerAbility = function (id) {
    const el = this._abilityEls().find(function (a) { return a.dataset.abil === id; });
    if (!el) return;
    el.classList.remove('used');
    void el.offsetWidth;
    el.classList.add('used');
  };

  /* ---------------------------------------------------------------- Killfeed */
  HudInterface.prototype.addKillFeedEntry = function (killer, victim, weapon, killerIsAlly) {
    const feed = this.el.killfeed;
    if (!feed) return;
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
    feed.prepend(item);
    while (feed.children.length > 5) feed.lastElementChild.remove();
    setTimeout(function () {
      item.classList.add('out');
      setTimeout(function () { item.remove(); }, 320);
    }, 5200);
  };

  HudInterface.prototype.clearKillFeed = function () {
    if (this.el.killfeed) this.el.killfeed.innerHTML = '';
  };

  /* ---------------------------------------------------------------- Scoreboard */
  HudInterface.prototype._bindTabs = function () {
    const sb = this.el.scoreboard;
    if (!sb || sb._hiTabsBound) return;
    sb._hiTabsBound = true;
    sb.addEventListener('click', function (e) {
      const btn = e.target.closest ? e.target.closest('button[data-pane]') : null;
      if (!btn) return;
      Array.prototype.forEach.call(sb.querySelectorAll('.sbTabs button'), function (b) {
        b.setAttribute('aria-pressed', String(b === btn));
      });
      Array.prototype.forEach.call(sb.querySelectorAll('.sbPane'), function (p) {
        p.classList.toggle('on', p.dataset.pane === btn.dataset.pane);
      });
    });
  };

  // opts: { title, rows: [{name,kills,deaths,score,me,enemy}], timeRows: [{name,value,status,me,enemy}] }
  HudInterface.prototype.renderScoreboard = function (opts) {
    opts = opts || {};
    this._lastSb = opts;
    const el = this.el;
    if (el.sbTitle && opts.title != null) setText(this, 'sbTitle', el.sbTitle, String(opts.title));
    if (el.sbRows && opts.rows) {
      const sig = JSON.stringify(opts.rows);
      if (this._cache.sbSig !== sig) {
        this._cache.sbSig = sig;
        el.sbRows.innerHTML = opts.rows.map(function (r) {
          const cls = 'sb-row' + (r.me ? ' me' : '') + (r.enemy ? ' enemy' : '');
          return '<tr class="' + cls + '"><td class="name">' + escapeHtml(r.name) + '</td>' +
            '<td class="num">' + (Number(r.kills) || 0) + '</td>' +
            '<td class="num">' + (Number(r.deaths) || 0) + '</td>' +
            '<td class="num">' + (Number(r.score) || 0) + '</td></tr>';
        }).join('');
      }
    }
    if (el.sbTimeRows && opts.timeRows) {
      const sigT = JSON.stringify(opts.timeRows);
      if (this._cache.sbTimeSig !== sigT) {
        this._cache.sbTimeSig = sigT;
        el.sbTimeRows.innerHTML = opts.timeRows.map(function (r) {
          const cls = (r.me ? ' me' : '') + (r.enemy ? ' enemy' : '');
          return '<tr class="' + cls.trim() + '"><td class="name">' + escapeHtml(r.name) + '</td>' +
            '<td class="num">' + escapeHtml(r.value) + '</td>' +
            '<td class="num">' + escapeHtml(r.status) + '</td></tr>';
        }).join('');
      }
    }
  };

  HudInterface.prototype.showScoreboard = function (open) {
    const sb = this.el.scoreboard;
    if (!sb) return;
    if (open) {
      sb.style.display = 'block';
      sb.classList.add('on');
    } else {
      sb.classList.remove('on');
      sb.style.display = 'none';
    }
  };

  /* ---------------------------------------------------------------- Countdown / Endscreen */
  HudInterface.prototype.showCountdown = function (n) {
    const el = this.el.countdown;
    if (!el) return;
    const txt = n > 0 ? String(Math.ceil(n)) : t('hud.go', null, 'LOS!');
    setText(this, 'cdText', el, txt);
    if (this._cache.cdDisp !== 'flex') {
      this._cache.cdDisp = 'flex';
      el.style.display = 'flex';
    }
  };

  HudInterface.prototype.hideCountdown = function () {
    const el = this.el.countdown;
    if (!el) return;
    if (this._cache.cdDisp !== 'none') {
      this._cache.cdDisp = 'none';
      el.style.display = 'none';
    }
  };

  HudInterface.prototype.showEndscreen = function (result, stats) {
    const el = this.el;
    if (!el.endscreen) return;
    this._lastEnd = { result: result, stats: stats };
    el.endscreen.style.display = 'flex';
    this._renderEnd(result, stats);
  };

  HudInterface.prototype._renderEnd = function (result, stats) {
    const el = this.el;
    if (el.esTitle) {
      el.esTitle.textContent = result === 'win' ? t('hud.win', null, 'SIEG!') : t('hud.lose', null, 'NIEDERLAGE');
      el.esTitle.className = result === 'win' ? 'win' : 'lose';
    }
    if (el.esStats) {
      const total = (window.SPECONFIG && SPECONFIG.match && SPECONFIG.match.wavesTotal) || 5;
      el.esStats.innerHTML =
        '<div class="es-row"><span>' + escapeHtml(t('arena.end.waves', null, 'Wellen erreicht')) + '</span><b>' + stats.wave + ' / ' + total + '</b></div>' +
        '<div class="es-row"><span>' + escapeHtml(t('arena.end.kills', null, 'Eliminierungen')) + '</span><b>' + stats.kills + '</b></div>' +
        '<div class="es-row"><span>' + escapeHtml(t('arena.end.deaths', null, 'Tode')) + '</span><b>' + stats.deaths + '</b></div>' +
        '<div class="es-row"><span>' + escapeHtml(t('arena.end.score', null, 'Punkte')) + '</span><b>' + stats.score + '</b></div>' +
        '<div class="es-row"><span>' + escapeHtml(t('arena.end.time', null, 'Zeit')) + '</span><b>' + formatTime(stats.time) + '</b></div>';
    }
  };

  HudInterface.prototype.hideEndscreen = function () {
    if (this.el.endscreen) this.el.endscreen.style.display = 'none';
  };

  /* ---------------------------------------------------------------- Sprachwechsel */
  // Text-Caches verwerfen, damit alle dynamischen Texte beim nächsten Update
  // in der neuen Sprache gesetzt werden; sichtbare Panels sofort neu zeichnen.
  HudInterface.prototype.onLanguageChange = function () {
    const keep = { hpF: 1, shF: 1, exposed: 1, timerU: 1, cdDisp: 1 };
    for (const k in this._cache) if (!keep[k]) delete this._cache[k];
    this._abilities = null;
    const sb = this.el.scoreboard;
    if (this._lastSb && sb && sb.style.display !== 'none') this.renderScoreboard(this._lastSb);
    const es = this.el.endscreen;
    if (this._lastEnd && es && es.style.display !== 'none') this._renderEnd(this._lastEnd.result, this._lastEnd.stats);
  };

  /* ---------------------------------------------------------------- Zurücksetzen (Neustart) */
  HudInterface.prototype.reset = function () {
    this._cache = Object.create(null);
    this._abilities = null;
    clearTimeout(this._spreadTimer);
    const el = this.el;
    if (el.hpFill) el.hpFill.classList.remove('low');
    if (el.hpNum) el.hpNum.classList.remove('low');
    if (el.vitals) el.vitals.classList.remove('exposed');
    if (el.dmgVignette) el.dmgVignette.classList.remove('flash', 'critical');
    if (el.dmgArc) el.dmgArc.classList.remove('show');
    if (el.hitmarker) el.hitmarker.classList.remove('show', 'kill');
    if (el.crosshair) {
      el.crosshair.classList.remove('aiming', 'target');
      el.crosshair.style.setProperty('--spread', '8px');
    }
    Array.prototype.forEach.call(document.querySelectorAll('.hud-if .ability'), function (a) {
      a.classList.remove('used', 'cooling');
      a.dataset.wasCooling = '';
      a._cdKey = '';
    });
    this.clearKillFeed();
  };

  HudInterface.formatTime = formatTime;
  window.HudInterface = HudInterface;
})();
