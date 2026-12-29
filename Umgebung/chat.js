/* Chat im Spiel: Enter öffnet die Eingabe, Enter sendet an alle Spieler auf der Karte, Esc bricht ab.
   o: { root, active(), send(text), t, onOpen(), name(), color() } */
(function () {
  'use strict';
  window.ArenaChat = { create: function (o) {
    const el = document.createElement('div'); el.id = 'chat'; el.innerHTML = '<div class="log" aria-live="polite"></div><form autocomplete="off"><span></span><input type="text" maxlength="160" spellcheck="false"></form>'; o.root.appendChild(el);
    const log = el.firstChild, form = el.lastChild, field = form.lastChild; let open = false, sent = [];
    form.firstChild.textContent = o.t('chat.all', null, 'An alle'); field.placeholder = o.t('chat.placeholder', null, 'Nachricht schreiben, Enter sendet'); field.setAttribute('aria-label', field.placeholder);
    function add(name, text, color, info) {
      const row = document.createElement('p'); if (info) row.className = 'info'; else { const b = document.createElement('b'); b.textContent = name + ':'; if (color) b.style.color = color; row.appendChild(b); }
      row.appendChild(document.createTextNode((info ? '' : ' ') + String(text).slice(0, 160))); log.appendChild(row); while (log.children.length > 8) log.firstChild.remove(); setTimeout(function () { row.classList.add('old'); }, 9000);
    }
    function show(on) { if (open === on) return; open = on; el.classList.toggle('open', on); if (on) { o.onOpen(); field.value = ''; field.focus({ preventScroll: true }); } else field.blur(); }
    form.addEventListener('submit', function (e) {
      e.preventDefault(); const text = field.value.replace(/\s+/g, ' ').trim(); show(false); if (!text) return;
      const n = performance.now(); sent = sent.filter(function (x) { return n - x < 5000; }); if (sent.length >= 5) { add('', o.t('chat.slow', null, 'Kurz warten, das waren viele Nachrichten.'), null, true); return; }
      sent.push(n); add(o.name(), text, o.color()); if (!o.send(text)) add('', o.t('chat.alone', null, 'Du bist gerade allein auf der Karte.'), null, true);
    });
    // Beim Schreiben erreicht keine Taste das Spiel
    ['keydown', 'keyup', 'keypress'].forEach(function (k) { field.addEventListener(k, function (e) { e.stopPropagation(); if (k === 'keydown' && (e.key === 'Escape' || e.key === 'Tab')) { e.preventDefault(); show(false); } }); });
    field.addEventListener('blur', function () { show(false); });
    addEventListener('keydown', function (e) { if (e.key === 'Enter' && !e.repeat && !open && o.active()) { e.preventDefault(); show(true); } });
    return { add: add, close: function () { show(false); }, get open() { return open; } };
  } };
})();
