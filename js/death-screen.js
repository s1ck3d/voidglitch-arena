/* Tod-Anzeige, gemeinsam für Übungsarena und Mehrspieler.
   ArenaDeath.update(null) blendet aus; ArenaDeath.update({ left, total, by, note }) zeigt
   „You have been fragged.“ mit Countdown. Wird jeden Frame gerufen, der Zustand kann nicht hängen bleiben. */
(function () {
  'use strict';
  const root = document.getElementById('deathFx'); if (!root) return;
  const TITLE = 'You have been fragged.'; // Wortlaut in allen Sprachen gleich
  const t = function (k, v, f) { return window.I18N && window.I18N.t ? window.I18N.t(k, v, f) : f; };
  root.innerHTML = '<div class="dxBox" role="status"><div class="dxBy"></div><h2></h2><div class="dxBar"><i></i><span class="dxTxt"><em></em><b class="dxNum"></b></span></div><div class="dxNote"></div></div>';
  const $ = function (s) { return root.querySelector(s); }, by = $('.dxBy'), num = $('.dxNum'), bar = $('.dxBar i'), note = $('.dxNote'), label = $('.dxTxt em');
  $('h2').textContent = TITLE; $('h2').dataset.t = TITLE;
  let on = false, last = -1;
  function text(el, s) { if (el.textContent !== s) el.textContent = s; }
  window.ArenaDeath = {
    update: function (s) {
      if (!s) { if (on) { on = false; last = -1; root.classList.remove('on'); root.setAttribute('aria-hidden', 'true'); } return; }
      if (window.ArenaMusic) window.ArenaMusic.duck(400);
      if (!on) { on = true; root.classList.add('on'); root.setAttribute('aria-hidden', 'false'); text(label, t('death.respawnIn', null, 'Respawn in')); }
      text(by, s.by ? t('death.by', { name: s.by }, 'Ausgeschaltet von ' + s.by) : ''); text(note, s.note || '');
      const n = Math.max(1, Math.ceil(s.left)); if (n !== last) { last = n; num.textContent = n + ' s'; }
      bar.style.transform = 'scaleX(' + Math.max(0, Math.min(1, s.left / s.total)).toFixed(3) + ')';
    }
  };
})();
