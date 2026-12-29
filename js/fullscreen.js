/* NULLSPUR — Vollbild-Button (gemeinsam für Root, Spiel, Umgebung)
   Position: oben rechts, dezent im HUD-Stil. Toggle via Fullscreen API.
   - Verlassen nur per Doppel-Esc (zweites Esc innerhalb von 500 ms); einzelnes Esc behält
     seine normale Funktion in den Spielen. Beendet Esc zuerst den Pointer Lock (Browser
     liefert dafür kein keydown), zählt der Lock-Verlust als erster Esc-Druck.
   - F1 hat überall dieselbe Funktion wie Esc (auch Doppel-F1 verlässt das Vollbild); die
     Browser-Hilfe auf F1 wird dabei immer per preventDefault unterdrückt.
   - Der Wunschzustand wird in localStorage/sessionStorage gemerkt und über Seitenwechsel
     getragen; ohne Nutzer-Geste wird das Vollbild beim ersten Input nachgeholt.
   Hinweis: Dieses Skript muss in den Seiten VOR den Spielskripten geladen werden, damit
   der Capture-Listener vor den Esc-Handlern der Spiele registriert ist. */
(function () {
  'use strict';

  var BTN_ID = 'btn-fullscreen';
  var WISH_KEY = 'nullspur-fullscreen';
  var ESC_WINDOW_MS = 500;     // Doppel-Esc: zweiter Druck innerhalb dieses Fensters
  var SAME_PRESS_MS = 60;      // Esc-Keydown, das direkt nach dem Lock-Verlust noch zur selben Taste gehört
  var SELF_EXIT_MS = 200;      // exitPointerLock() der Seite: Lock-Verlust ist kein Esc des Nutzers
  var CLICK_GUARD_MS = 500;
  var GESTURE_EVENTS = ['pointerdown', 'keydown', 'touchstart'];

  /* ---------------------------------------------------------------- CSS injizieren */
  var css = [
    '#' + BTN_ID + '{',
    '  position:fixed;top:max(14px,env(safe-area-inset-top));right:max(16px,env(safe-area-inset-right));',
    /* Über allen Overlays (Pause/Endscreen/Countdown z100, Heldauswahl z60, Menü z50,
       Lobby z30): sonst ist der Button in der Arena nicht erreichbar, weil der Pause-
       Schirm (und die Heldauswahl) ihn verdecken. */
    '  z-index:200;width:44px;height:44px;padding:0;cursor:pointer;',
    '  display:flex;align-items:center;justify-content:center;',
    /* Outline-Technik wie button.ctl in Interface/style.css: Button-Ebene selbst =
       Outline-Farbe, innere Fläche als ::before (inset 1px, gleiches Polygon,
       z-index:-1) — die Outline läuft so auch über die 45°-Schrägen oben links
       und unten rechts (border würde vom clip-path dort abgeschnitten). */
    '  background:rgba(95,245,225,.28);border:0;isolation:isolate;',
    '  clip-path:polygon(8px 0,100% 0,100% calc(100% - 8px),calc(100% - 8px) 100%,0 100%,0 8px);',
    '  backdrop-filter:blur(8px);-webkit-backdrop-filter:blur(8px);',
    '  transition:background .18s,box-shadow .18s;',
    '  font-family:"Avenir Next","Segoe UI",system-ui,-apple-system,Roboto,sans-serif;',
    '}',
    '#' + BTN_ID + '::before{content:"";position:absolute;inset:1px;z-index:-1;background:rgba(7,20,26,.78);',
    '  clip-path:polygon(8px 0,100% 0,100% calc(100% - 8px),calc(100% - 8px) 100%,0 100%,0 8px);',
    '  pointer-events:none;transition:background .18s;}',
    '#' + BTN_ID + ':hover{background:rgba(95,245,225,.55)}',
    '#' + BTN_ID + ':hover::before{background:rgba(20,56,64,.9)}',
    '#' + BTN_ID + ':active{transform:translateY(1px)}',
    /* outline-offset:2px lag außerhalb des clip-path und war unsichtbar;
       Innenring wie bei button.ctl. */
    '#' + BTN_ID + ':focus-visible{background:#5ff5e1;outline:2px solid #5ff5e1;outline-offset:-3px}',
    '#' + BTN_ID + ' svg{width:20px;height:20px;stroke:#5ff5e1;fill:none;stroke-width:2;stroke-linecap:round;stroke-linejoin:round;transition:stroke .18s}',
    '#' + BTN_ID + '.active svg{stroke:#ff6a3d}',
    '#' + BTN_ID + '.active{background:rgba(255,106,61,.55)}',
    /* Umgebung: unter dem Header (#mpTop) positionieren, um Kollision mit netStatus zu vermeiden */
    'body:has(#mpTop) #' + BTN_ID + '{top:max(74px,calc(env(safe-area-inset-top) + 60px))}',
    '@media(max-width:700px){',
    '  #' + BTN_ID + '{width:40px;height:40px;right:max(12px,env(safe-area-inset-right))}',
    '  body:has(#mpTop) #' + BTN_ID + '{top:max(64px,calc(env(safe-area-inset-top) + 52px))}',
    '}'
  ].join('\n');

  var style = document.createElement('style');
  style.textContent = css;
  document.head.appendChild(style);

  /* ---------------------------------------------------------------- Icons (SVG) */
  var ICON_ENTER = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 3H5a2 2 0 0 0-2 2v3"/><path d="M16 3h3a2 2 0 0 1 2 2v3"/><path d="M8 21H5a2 2 0 0 1-2-2v-3"/><path d="M16 21h3a2 2 0 0 0 2-2v-3"/></svg>';
  var ICON_EXIT  = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 3v3a2 2 0 0 1-2 2H3"/><path d="M16 3v3a2 2 0 0 0 2 2h3"/><path d="M8 21v-3a2 2 0 0 0-2-2H3"/><path d="M16 21v-3a2 2 0 0 1 2-2h3"/></svg>';

  /* i18n: t(key, fallback) über window.I18N (js/i18n.js); ohne i18n gilt der deutsche Text. */
  function t(key, fallback) {
    return (window.I18N && window.I18N.t) ? window.I18N.t(key, null, fallback) : fallback;
  }

  /* ---------------------------------------------------------------- Button erzeugen */
  function createButton() {
    var btn = document.createElement('button');
    btn.id = BTN_ID;
    btn.type = 'button';
    btn.setAttribute('aria-label', t('fullscreen.enter', 'Vollbild'));
    btn.setAttribute('title', t('fullscreen.enter', 'Vollbild'));
    btn.innerHTML = ICON_ENTER;
    document.body.appendChild(btn);
    return btn;
  }

  /* ---------------------------------------------------------------- Wunschzustand (Seitenwechsel) */
  function readWish() {
    var v = null;
    try { v = window.localStorage.getItem(WISH_KEY); } catch (e) { /* blockiert */ }
    if (v === null) {
      try { v = window.sessionStorage.getItem(WISH_KEY); } catch (e2) { /* blockiert */ }
    }
    return v === '1';
  }

  function writeWish(on) {
    var v = on ? '1' : '0';
    try { window.localStorage.setItem(WISH_KEY, v); } catch (e) { /* blockiert */ }
    try { window.sessionStorage.setItem(WISH_KEY, v); } catch (e2) { /* blockiert */ }
  }

  /* ---------------------------------------------------------------- Rahmen (index.html)
     Läuft die Seite im Rahmen, gehört das Vollbild dem Rahmen und übersteht jeden Seitenwechsel.
     Geöffnet ohne Rahmen (z. B. Spiel/index.html direkt) gilt der bisherige Weg. */
  var framed = window.parent !== window;
  var shell = { active: false, escHeld: false, supported: true, known: false };
  var shellFail = null;
  function tellShell(what) { window.parent.postMessage({ type: 'nullspur-fs-' + what }, '*'); }
  if (framed) window.addEventListener('message', function (e) {
    if (e.source !== window.parent || !e.data || e.data.type !== 'nullspur-fs-state') return;
    var was = shell.active, first = !shell.known, wasHeld = shell.escHeld;
    shell = { active: e.data.active, escHeld: e.data.escHeld || (wasHeld && !e.data.active), supported: e.data.supported, known: true };
    if (e.data.failed && shellFail) { var f = shellFail; shellFail = null; f(); }
    if (was !== shell.active) onFullscreenChange(); else syncState();
    if (first) restoreOnLoad();
  });

  /* ---------------------------------------------------------------- Fullscreen-Logik */
  function isFullscreen() {
    if (framed) return shell.active;
    return !!(document.fullscreenElement || document.webkitFullscreenElement ||
              document.mozFullScreenElement || document.msFullscreenElement);
  }

  function requestFullscreen(onFail) {
    if (framed) { shellFail = onFail || null; tellShell('enter'); return; }
    var el = document.documentElement;
    var req = el.requestFullscreen || el.webkitRequestFullscreen ||
              el.mozRequestFullScreen || el.msRequestFullscreen;
    if (!req) {
      if (onFail) onFail();
      return;
    }
    try {
      var p = req.call(el);
      if (p && p.catch) p.catch(function () { if (onFail) onFail(); });
    } catch (e) {
      if (onFail) onFail();
    }
  }

  function exitFullscreen() {
    if (framed) { tellShell('exit'); return; }
    var exit = document.exitFullscreen || document.webkitExitFullscreen ||
               document.mozCancelFullScreen || document.msExitFullscreen;
    if (exit) {
      try {
        var p = exit.call(document);
        if (p && p.catch) p.catch(function () {});
      } catch (e) { /* nichts zu verlassen */ }
    }
  }

  var btn = null;
  var sawFullscreen = false;   // auf dieser Seite schon einmal im Vollbild gewesen
  var pendingEnterAt = 0;      // Zeitpunkt des letzten eigenen Vollbild-Wunsches
  var enterToken = 0;          // invalidiert späte Ablehnungen älterer Versuche
  var gestureArmed = false;    // wartet auf ersten Nutzer-Input zum Nachholen
  var unloading = false;       // Seitenwechsel läuft: Vollbild-Abbau ist kein „Verlassen“

  function syncState() {
    var active = isFullscreen();
    // Root-Optionsmenü (#optFullscreen in Interface/app.js) ist nur ein zweiter Zugang
    // zum selben Zustand und muss immer den echten Vollbild-Zustand zeigen.
    var opt = document.getElementById('optFullscreen');
    if (opt) opt.setAttribute('aria-pressed', String(active));
    if (!btn) return;
    btn.classList.toggle('active', active);
    var label = active ? t('fullscreen.exit', 'Vollbild verlassen') : t('fullscreen.enter', 'Vollbild');
    btn.setAttribute('aria-label', label);
    btn.setAttribute('title', label + ' (F11)');
    btn.innerHTML = active ? ICON_EXIT : ICON_ENTER;
  }

  /* Aus einer Nutzer-Geste heraus Vollbild anfordern (Klick aufs Icon / Nachholen). */
  function requestFromGesture() {
    writeWish(true);
    pendingEnterAt = performance.now();
    var my = ++enterToken;
    requestFullscreen(function () {
      if (my !== enterToken) return;
      pendingEnterAt = 0;
      writeWish(false); // wirklich abgelehnt: Wunsch zurücknehmen, sonst Endlosschleife
      syncState();      // Optionen-Schalter nicht „an“ stehen lassen, wenn der Browser ablehnt
    });
  }

  /* Umschalten durch eine Nutzer-Geste (Button-Klick, F11, Optionen-Schalter). */
  function toggleFromUser() {
    var now = performance.now();
    if (window.NullspurFullscreen) window.NullspurFullscreen.toggledAt = now; // js/mouse-look.js
    // Eigenes Vollbild gerade im Anlauf: kein „Verlassen“.
    if (isFullscreen() && pendingEnterAt && now - pendingEnterAt < CLICK_GUARD_MS) return;
    pendingEnterAt = 0;
    if (isFullscreen()) {
      writeWish(false);
      exitFullscreen();
    } else {
      requestFromGesture();
    }
  }

  /* ---------------------------------------------------------------- Nachholen beim ersten Input */
  function disarmGestureRestore() {
    if (!gestureArmed) return;
    gestureArmed = false;
    GESTURE_EVENTS.forEach(function (ev) {
      window.removeEventListener(ev, onFirstGesture, { capture: true, passive: true });
    });
  }

  function armGestureRestore() {
    if (gestureArmed) return;
    gestureArmed = true;
    GESTURE_EVENTS.forEach(function (ev) {
      window.addEventListener(ev, onFirstGesture, { capture: true, passive: true });
    });
  }

  function onFirstGesture(e) {
    if (e.type === 'keydown') {
      if (e.repeat) return;
      // Esc/F1 holen nicht ungefragt ins Vollbild, sondern bleiben „Verlassen/Abbruch“.
      if (isEscOrF1Key(e)) return;
    }
    disarmGestureRestore();
    if (!readWish() || isFullscreen()) return;
    // Klick auf den eigenen Button: das erledigt dessen click-Handler.
    if (e.type !== 'keydown' && btn && e.target &&
        (e.target === btn || (btn.contains && btn.contains(e.target)))) return;
    requestFromGesture();
  }

  function restoreOnLoad() {
    if (!readWish() || isFullscreen()) return;
    var my = ++enterToken;
    // Ohne Geste versuchen; erlaubt der Browser es nicht, beim ersten Input nachholen.
    requestFullscreen(function () {
      if (my !== enterToken) return;
      if (readWish() && !isFullscreen()) armGestureRestore();
    });
  }

  /* ---------------------------------------------------------------- Doppel-Esc zum Verlassen */
  var lastEscAt = 0;
  var lockHeld = false;        // Pointer Lock war zuletzt aktiv
  var lockLostAt = 0;          // Zeitpunkt, zu dem der Browser den Pointer Lock beendet hat
  var selfExitLockAt = 0;      // Zeitpunkt eines exitPointerLock()-Aufrufs der Seite

  function isEscKey(e) {
    return e.key === 'Escape' || e.key === 'Esc' || e.code === 'Escape';
  }

  /* F1 wirkt wie Esc. Mit Strg/Cmd/Alt bleibt F1 eine System-/Browser-Taste. */
  function isF1Key(e) {
    if (e.ctrlKey || e.metaKey || e.altKey) return false;
    return e.key === 'F1' || e.code === 'F1' || e.keyCode === 112;
  }

  function isEscOrF1Key(e) {
    return isEscKey(e) || isF1Key(e);
  }

  /* Esc beendet zuerst den Pointer Lock (Browser-Taste). Chrome liefert dafür kein
     keydown ans Dokument, sondern nur pointerlockchange. Damit der zweite Druck trotzdem
     als „zweites Esc“ erkannt wird, zählt der Lock-Verlust als erster Esc-Druck. */
  function onPointerLockChange() {
    var locked = !!(document.pointerLockElement || document.webkitPointerLockElement ||
                    document.mozPointerLockElement || document.msPointerLockElement);
    if (locked) { lockHeld = true; return; }
    if (!lockHeld) return;
    lockHeld = false;
    lockLostAt = 0;
    if (unloading || !isFullscreen()) return;
    // Die Seite selbst hat den Lock freigegeben (Menü, Pause-Button, Seitenwechsel): kein Esc.
    if (selfExitLockAt && performance.now() - selfExitLockAt <= SELF_EXIT_MS) { selfExitLockAt = 0; return; }
    // Fokusverlust (Fenster-/Tabwechsel) beendet den Lock ebenfalls, ist aber kein Esc.
    if (document.hasFocus && !document.hasFocus()) return;
    lockLostAt = performance.now();
    lastEscAt = lockLostAt;
  }

  function onKeyDownEsc(e) {
    var esc = isEscKey(e);
    var f1 = !esc && isF1Key(e);
    if (!esc && !f1) return;
    // F1 öffnet sonst die Browser-Hilfe: immer unterdrücken, die Spiele-Handler
    // bekommen das Ereignis trotzdem (kein stopPropagation beim ersten Druck).
    if (f1) e.preventDefault();
    if (e.repeat) return;
    var now = performance.now();
    // Derselbe Tastendruck, der eben den Pointer Lock beendet hat, kommt verspätet als
    // keydown nach: als erster Druck werten, nicht als zweiten.
    if (lockLostAt && now - lockLostAt <= SAME_PRESS_MS) {
      lockLostAt = 0;
      lastEscAt = now;
      return;
    }
    lockLostAt = 0;
    var gap = now - lastEscAt;
    if (lastEscAt && gap >= 0 && gap <= ESC_WINDOW_MS) {
      lastEscAt = 0;
      if (isFullscreen()) {
        // Zweites Esc/F1 schlucken: die Spiele-Handler sehen nur das erste Esc (normale Funktion),
        // das Pause-Menü bleibt also offen bzw. die Pause bestehen.
        e.preventDefault();
        e.stopImmediatePropagation();
        e.stopPropagation();
        writeWish(false);
        exitFullscreen();
      } else { disarmGestureRestore(); writeWish(false); } // Browser hat schon beim ersten Esc beendet
      // Ohne Vollbild: normales Verhalten der Spiele (z. B. Pause auf/zu).
      return;
    }
    lastEscAt = now;
  }

  // Capture auf window und noch vor den Spielskripten registriert (siehe Kopfkommentar).
  window.addEventListener('keydown', onKeyDownEsc, true);

  // Lock-Verlust durch Esc erkennen (nur wenn die Seite den Lock nicht selbst freigibt).
  if (typeof document.exitPointerLock === 'function') {
    var nativeExitPointerLock = document.exitPointerLock;
    document.exitPointerLock = function () {
      selfExitLockAt = performance.now();
      return nativeExitPointerLock.apply(document, arguments);
    };
  }
  ['pointerlockchange', 'webkitpointerlockchange', 'mozpointerlockchange', 'MSLockChange']
    .forEach(function (ev) { document.addEventListener(ev, onPointerLockChange); });

  /* ---------------------------------------------------------------- F11 / Fullscreen-Taste
     Wo der Browser F11 an die Seite durchreicht (z. B. macOS mit Standard-Funktionstasten),
     schaltet die Seite selbst um – inklusive Wunschzustand. Auf Windows/Linux fängt Chrome
     F11 meist vorher ab; dann greift der native Vollbildwechsel und onFullscreenChange. */
  function onKeyDownF11(e) {
    if (e.key !== 'F11' && e.code !== 'F11') return;
    if (e.repeat || e.ctrlKey || e.metaKey || e.altKey) return;
    var t = e.target;
    if (t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.isContentEditable)) return;
    e.preventDefault();
    if (gestureArmed) return; // onFirstGesture holt das gemerkte Vollbild gleich nach
    toggleFromUser();
  }
  window.addEventListener('keydown', onKeyDownF11, true);

  /* ---------------------------------------------------------------- Lebenszyklus */
  function onFullscreenChange() {
    if (unloading) return;
    var active = isFullscreen();
    if (active) {
      sawFullscreen = true;
      pendingEnterAt = 0; // Anlauf beendet: ein sofortiges Verlassen (Button/F11) wird nicht geschluckt
      lastEscAt = 0; lockLostAt = 0; // kein Esc von vor dem Vollbild-Eintritt mitzählen
      disarmGestureRestore();
      // Auch ein nativer Weg (F11/Ctrl+Cmd+F des Browsers) ist ein Vollbild-Wunsch.
      if (readWish() !== true) writeWish(true);
    } else if (sawFullscreen) {
      sawFullscreen = false;
      // Safari beendet das Vollbild schon beim einfachen Esc. Im laufenden Spiel ist das nur die
      // Pause: Wunsch behalten und beim nächsten Klick (z. B. „Weiterspielen“) wiederherstellen.
      if (!shell.escHeld && readWish() && window.ArenaMouse && performance.now() - window.ArenaMouse.activeAt < 1000) {
        lastEscAt = performance.now();
        armGestureRestore(); syncState(); return;
      }
      // Anders als per Doppel-Esc verlassen (z. B. Browser-eigenes Esc-Halten) → Wunsch aus.
      writeWish(false);
    }
    syncState();
  }

  window.addEventListener('pagehide', function () { unloading = true; });
  window.addEventListener('pageshow', function () { unloading = false; });
  window.addEventListener('beforeunload', function () { unloading = true; });

  /* ---------------------------------------------------------------- Initialisierung */
  function init() {
    btn = createButton();

    btn.addEventListener('click', toggleFromUser);

    // Gemeinsame Schnittstelle für das Root-Optionsmenü (Interface/app.js).
    window.NullspurFullscreen = {
      isFullscreen: isFullscreen,
      isSupported: function () {
        if (framed) return shell.supported;
        var el = document.documentElement;
        return !!(el.requestFullscreen || el.webkitRequestFullscreen ||
                  el.mozRequestFullScreen || el.msRequestFullscreen);
      },
      toggle: toggleFromUser,
      sync: syncState
    };

    /* Zustand synchronisieren */
    var events = ['fullscreenchange', 'webkitfullscreenchange',
                  'mozfullscreenchange', 'MSFullscreenChange'];
    events.forEach(function (ev) {
      document.addEventListener(ev, onFullscreenChange);
    });

    syncState();
    if (framed) tellShell('hello'); else restoreOnLoad();
    // Sprachwechsel: Beschriftung des Vollbild-Buttons aktualisieren.
    if (window.I18N && window.I18N.onChange) window.I18N.onChange(function () { syncState(); });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
