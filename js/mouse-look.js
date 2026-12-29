/* Umschauen mit der Maus, gemeinsam für Übungsarena und Umgebung.
   - Normalfall ist der Pointer Lock (Mauszeiger gefangen). Er wird bei jeder Eingabe
     (Taste, Klick, „Weiterspielen“) erneuert, solange das Spiel läuft.
   - Browser erlauben ihn erst nach einer Eingabe auf der Seite, manche lehnen ihn ab. Bis dahin
     dreht schon die bloße Mausbewegung den Blick, ohne gedrückte Taste. Im Vollbild dreht der
     Blick am linken/rechten Bildschirmrand weiter, weil der Zeiger dort anstößt.
   - Safari fasst Bewegungen je Bild zusammen und meldet im Ereignis nur die letzte davon. Deshalb
     zählt die Summe der zusammengefassten Einzelbewegungen (getCoalescedEvents).
   - Kommen mit gefangenem Zeiger Bewegungen nur bei gehaltener Taste an (Firefox auf dem Mac), schaltet
     das Spiel auf die freie Mausbewegung um und merkt sich das für diesen Browser.
   attach({ canvas, active(), look(dx, dy), lost() }); lost() = Nutzer hat den Fang per Esc beendet. */
(function () {
  'use strict';
  const EDGE_PX = 3, EDGE_SPEED = 900; // Randzone und Drehtempo (Mauspixel je Sekunde)

  // Hängende Maustaste erkennen: Meldet eine Maus eine Zusatztaste dauerhaft als gedrückt, schickt
  // das System dem Browser nur noch Bewegungen, solange links oder rechts gehalten wird. Das Spiel
  // kann fehlende Bewegungen nicht ersetzen, aber es sagt, woran es liegt. Anzeichen: Die Bewegung
  // reißt beim Loslassen ab, und ohne gehaltene Taste kommt gar nichts an.
  const FREE_KEY = 'nullspur-maus-frei';
  const STUCK_SIGNS = 3, CUT_MS = 80, QUIET_MS = 700;
  function stuckWatch(active, remedy) {
    let held = 0, lastHeld = -1e9, free = 0, signs = 0, box = null, told = false, timer = 0;
    const t = function (k, f) { return window.I18N && window.I18N.t ? window.I18N.t(k, null, f) : f; };
    function hide() { if (box) { box.remove(); box = null; } }
    function show() {
      told = true; box = document.createElement('div'); box.id = 'mouseNote'; box.setAttribute('role', 'status');
      const b = document.createElement('b'), p = document.createElement('p'); b.textContent = t('mouse.stuckTitle', 'Eine Maustaste hängt');
      p.textContent = t('mouse.stuckText', 'Deine Maus meldet dauerhaft eine gedrückte Zusatztaste. Deshalb kommt ihre Bewegung nur an, solange du klickst. Drück die Zusatztasten einmal durch, steck die Maus neu ein oder nimm eine andere Maus. Der Hinweis verschwindet, sobald es klappt.');
      box.appendChild(b); box.appendChild(p); document.body.appendChild(box);
    }
    document.addEventListener('mousemove', function (e) {
      if (!e.movementX && !e.movementY) return;
      if (e.buttons) { held++; lastHeld = performance.now(); return; }
      if (++free > 3) { signs = 0; hide(); }
    }, true);
    document.addEventListener('mouseup', function (e) {
      const cut = !e.buttons && held > 8 && performance.now() - lastHeld < CUT_MS; held = 0; clearTimeout(timer); if (!cut || !active()) return;
      free = 0; timer = setTimeout(function () { if (free || !active() || !document.hasFocus() || remedy()) return; if (++signs >= STUCK_SIGNS && !box && !told) show(); }, QUIET_MS);
    }, true);
    document.addEventListener('mousedown', function () { held = 0; }, true);
  }

  function attach(o) {
    const canvas = o.canvas;
    let free = false, tried = false; try { free = localStorage.getItem(FREE_KEY) === '1'; } catch (_) { /* privater Modus */ }
    function setFree(v) { free = v; try { if (v) localStorage.setItem(FREE_KEY, '1'); else localStorage.removeItem(FREE_KEY); } catch (_) { /* privater Modus */ } }
    // Abgerissene Bewegung: einmal je Seite die jeweils andere Art versuchen
    stuckWatch(o.active, function () {
      if (tried || !(locked() || free)) return false; tried = true;
      if (free) { setFree(false); again(); } else { setFree(true); release(); }
      return true;
    });
    let held = false, selfExit = false, retry = 0, lastX = null, lastY = 0, edge = 0, last = performance.now();
    const locked = function () { return document.pointerLockElement === canvas; };

    function request() {
      if (free || locked() || !o.active() || !canvas.requestPointerLock) return;
      try {
        const p = canvas.requestPointerLock();
        // Nach Esc sperrt der Browser den Fang gut eine Sekunde: einmal nachfassen.
        if (p && p.catch) p.catch(function () { clearTimeout(retry); retry = setTimeout(again, 1400); });
      } catch (_) { /* ohne Fang gilt die freie Mausbewegung */ }
    }
    function again() {
      if (free || locked() || !o.active()) return;
      try { const p = canvas.requestPointerLock(); if (p && p.catch) p.catch(function () {}); } catch (_) { /* siehe oben */ }
    }
    function release() { clearTimeout(retry); if (locked()) { selfExit = true; document.exitPointerLock(); } }

    // Blubber-Phase: Die Klick-Handler der Menüs („Weiterspielen“) haben das Spiel dann schon fortgesetzt.
    ['mousedown', 'click', 'keydown'].forEach(function (type) {
      window.addEventListener(type, function (e) {
        if (type === 'keydown' && (e.repeat || e.key === 'Escape' || e.key === 'F1' || e.metaKey || e.ctrlKey)) return;
        request();
      });
    });

    document.addEventListener('pointerlockchange', function () {
      lastX = null; edge = 0;
      if (locked()) { held = true; selfExit = false; return; }
      if (!held) return;
      held = false;
      if (selfExit) { selfExit = false; return; }
      if (!o.active() || !document.hasFocus()) return;
      // Ein Vollbildwechsel (Knopf, F11) kann den Fang lösen: neu holen statt pausieren.
      const fs = window.NullspurFullscreen;
      if (fs && fs.toggledAt && performance.now() - fs.toggledAt < 1500) { request(); return; }
      if (o.lost) o.lost();
    });

    // Ganze Bewegung eines Ereignisses; ältere Firefox-Versionen melden in den Einzelteilen 0, dann gilt das Ereignis selbst
    function moved(e) {
      let x = 0, y = 0; const l = e.getCoalescedEvents ? e.getCoalescedEvents() : [];
      for (let i = 0; i < l.length; i++) { x += l[i].movementX; y += l[i].movementY; }
      return x || y ? [x, y] : [e.movementX, e.movementY];
    }
    document.addEventListener(window.PointerEvent ? 'pointermove' : 'mousemove', function (e) {
      if (e.pointerType && e.pointerType !== 'mouse') return;
      if (!o.active()) { lastX = null; edge = 0; return; }
      if (locked()) { const m = moved(e); o.look(m[0], m[1]); return; }
      if (lastX !== null) o.look(e.screenX - lastX, e.screenY - lastY);
      lastX = e.screenX; lastY = e.screenY;
      const full = !!window.NullspurFullscreen && window.NullspurFullscreen.isFullscreen();
      edge = full && e.clientX <= EDGE_PX ? -1 : full && e.clientX >= innerWidth - 1 - EDGE_PX ? 1 : 0;
    });
    document.addEventListener('mouseleave', function () { lastX = null; edge = 0; });
    window.addEventListener('blur', function () { lastX = null; edge = 0; });

    requestAnimationFrame(function tick(now) {
      requestAnimationFrame(tick);
      const dt = Math.min(0.05, (now - last) / 1000), on = o.active(); last = now; if (on) window.ArenaMouse.activeAt = performance.now();
      const cursor = on ? 'none' : ''; if (canvas.style.cursor !== cursor) canvas.style.cursor = cursor;
      if (on && edge && !locked()) o.look(edge * EDGE_SPEED * dt, 0);
    });

    return { request: request, release: release };
  }

  window.ArenaMouse = { attach: attach, activeAt: -1e9 }; // activeAt: zuletzt im laufenden Spiel (js/fullscreen.js)
})();
