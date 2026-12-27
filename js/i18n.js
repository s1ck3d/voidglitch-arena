/* NULLSPUR · Internationalisierung (i18n) — klassisches Skript, kein Build-Schritt.
   Stellt window.I18N bereit:
     I18N.t(key, vars?, fallback?)  Text nachschlagen, {name}-Platzhalter ersetzen.
                                     Reihenfolge: gewählte Sprache -> Englisch -> fallback -> key.
     I18N.setLanguage('en'|'de'|'es')  Sprache sofort wechseln (ohne Neuladen), in localStorage merken.
     I18N.getLanguage()             aktuelle Sprache ('en' Standard).
     I18N.applyStatic(root?)        alle [data-i18n], [data-i18n-aria-label], [data-i18n-title],
                                     [data-i18n-placeholder], [data-i18n-alt] im DOM aktualisieren.
     I18N.onChange(fn) / offChange(fn)  Listener für Sprachwechsel (dynamische Texte neu zeichnen).
     I18N.ready                     Promise, das nach dem Laden der Sprachdateien erfüllt ist.
   Sprachdateien liegen unter Spiel/i18n/<code>.json (relativ zu dieser Datei: js/ -> ../Spiel/i18n/).
   Bei file:// (fetch blockiert) werden die Script-Fallbacks Spiel/i18n/<code>.json.js geladen. */
(function () {
  'use strict';

  var SUPPORTED = ['en', 'de', 'es'];
  var DEFAULT_LANG = 'en';
  var STORAGE_KEY = 'nullspur-language';

  // Basis-URL der Sprachdateien relativ zum eigenen <script>-Tag ermitteln, damit
  // dieselbe Datei aus Game/index.html (js/i18n.js) und Spiel/index.html (../js/i18n.js) lädt.
  var script = document.currentScript;
  var baseUrl;
  try {
    baseUrl = new URL('../Spiel/i18n/', (script && script.src) || location.href).href;
  } catch (_) {
    baseUrl = 'Spiel/i18n/';
  }

  var dicts = {};        // code -> { key: text }
  var loaded = false;
  var listeners = [];
  var lang = DEFAULT_LANG;

  function normalize(code) {
    var c = String(code || '').toLowerCase().slice(0, 2);
    return SUPPORTED.indexOf(c) >= 0 ? c : DEFAULT_LANG;
  }

  try {
    var saved = localStorage.getItem(STORAGE_KEY);
    if (saved) lang = normalize(saved);
  } catch (_) { /* localStorage nicht verfügbar -> Standardsprache */ }

  function has(obj, key) {
    return !!(obj && Object.prototype.hasOwnProperty.call(obj, key));
  }

  // Roher Nachschlag ohne Fallback auf den Schlüssel: undefined, wenn keine Sprache den Key kennt.
  function lookup(key) {
    if (key == null) return undefined;
    var cur = dicts[lang];
    if (has(cur, key)) return cur[key];
    var en = dicts[DEFAULT_LANG];
    if (has(en, key)) return en[key];
    return undefined;
  }

  function format(str, vars) {
    if (!vars || typeof str !== 'string') return str;
    return str.replace(/\{(\w+)\}/g, function (m, name) {
      return vars[name] != null ? String(vars[name]) : m;
    });
  }

  function t(key, vars, fallback) {
    var s = lookup(key);
    if (s === undefined) s = fallback != null ? fallback : key;
    return format(s, vars);
  }

  function storeDict(code, data) {
    dicts[code] = (data && typeof data === 'object') ? data : {};
    return dicts[code];
  }

  function fetchDict(code) {
    return fetch(baseUrl + encodeURIComponent(code) + '.json', { cache: 'no-cache' })
      .then(function (res) {
        if (!res.ok) throw new Error('HTTP ' + res.status);
        return res.json();
      })
      .then(function (data) { return storeDict(code, data); });
  }

  // Fallback für file:// (und Umgebungen ohne nutzbares fetch): Bei file:// blockiert
  // Chrome fetch() auf lokale Dateien ("URL scheme file is not supported"). Ein
  // klassisches <script src> lädt dort aber problemlos; die gleichnamige Datei
  // <code>.json.js (aus <code>.json erzeugt, Generator .i18n-build-script-dicts.mjs)
  // legt die Daten unter window.__I18N_SCRIPT_DICTS__[code] ab.
  function loadScriptDict(code) {
    return new Promise(function (resolve, reject) {
      var url = baseUrl + encodeURIComponent(code) + '.json.js';
      var s = document.createElement('script');
      var done = false;
      function finish(ok, err) {
        if (done) return;
        done = true;
        s.onload = s.onerror = null;
        if (s.parentNode) s.parentNode.removeChild(s);
        if (ok) resolve(); else reject(err || new Error('Script ' + url + ' nicht ladbar'));
      }
      s.async = true;
      s.src = url;
      s.onload = function () {
        var reg = window.__I18N_SCRIPT_DICTS__;
        if (reg && reg[code] && typeof reg[code] === 'object') {
          storeDict(code, reg[code]);
          finish(true);
        } else {
          finish(false, new Error('keine Daten in ' + url));
        }
      };
      s.onerror = function () { finish(false, new Error('Script ' + url + ' nicht ladbar')); };
      (document.head || document.documentElement).appendChild(s);
    });
  }

  // Unter http(s) zuerst fetch (wie bisher); schlägt das fehl oder läuft die Seite
  // unter file://, wird das Script-Paket geladen.
  function loadDict(code) {
    if (location.protocol === 'file:') return loadScriptDict(code);
    return fetchDict(code).catch(function () { return loadScriptDict(code); });
  }

  /* ---------------- DOM-Anwendung ---------------- */
  var ATTRS = [
    ['data-i18n-aria-label', 'aria-label'],
    ['data-i18n-title', 'title'],
    ['data-i18n-placeholder', 'placeholder'],
    ['data-i18n-alt', 'alt'],
    // CSS-Pseudo-Elemente: CSS liest content: attr(data-css); das Attribut
    // data-i18n-css liefert den lokalisierten Text dafür (inkl. Leerzeichen am
    // Ende, z. B. "PING", falls das Pseudo-Element einen Abstand braucht).
    ['data-i18n-css', 'data-css']
  ];

  function applyStatic(root) {
    var scope = root && root.querySelectorAll ? root : document;
    var nodes = scope.querySelectorAll('[data-i18n]');
    for (var i = 0; i < nodes.length; i++) {
      var v = lookup(nodes[i].getAttribute('data-i18n'));
      if (v !== undefined) nodes[i].textContent = v;
    }
    for (var a = 0; a < ATTRS.length; a++) {
      var sel = '[' + ATTRS[a][0] + ']';
      var list = scope.querySelectorAll(sel);
      for (var j = 0; j < list.length; j++) {
        var val = lookup(list[j].getAttribute(ATTRS[a][0]));
        if (val !== undefined) list[j].setAttribute(ATTRS[a][1], val);
      }
    }
  }

  function emit(reason) {
    var snapshot = listeners.slice();
    for (var i = 0; i < snapshot.length; i++) {
      try { snapshot[i]({ lang: lang, reason: reason }); }
      catch (err) { console.error('[i18n] Listener-Fehler:', err); }
    }
  }

  function setLanguage(next, opts) {
    opts = opts || {};
    next = normalize(next);
    var changed = next !== lang;
    lang = next;
    if (opts.persist !== false) {
      try { localStorage.setItem(STORAGE_KEY, lang); } catch (_) { /* optional */ }
    }
    var wait = dicts[lang] ? Promise.resolve() : loadDict(lang).catch(function (err) {
      console.warn('[i18n] Sprachdatei konnte nicht geladen werden:', lang, err && err.message);
      dicts[lang] = dicts[lang] || {};
    });
    return wait.then(function () {
      document.documentElement.lang = lang;
      if (opts.apply !== false) applyStatic(document);
      emit(changed ? 'change' : 'same');
      return lang;
    });
  }

  function onChange(fn) {
    if (typeof fn === 'function' && listeners.indexOf(fn) < 0) listeners.push(fn);
    return fn;
  }
  function offChange(fn) {
    var i = listeners.indexOf(fn);
    if (i >= 0) listeners.splice(i, 1);
  }

  function load() {
    var jobs = SUPPORTED.map(function (code) {
      return loadDict(code).catch(function (err) {
        console.warn('[i18n] Sprachdatei konnte nicht geladen werden:', code, err && err.message);
        dicts[code] = dicts[code] || {};
      });
    });
    return Promise.all(jobs).then(function () {
      loaded = true;
      document.documentElement.lang = lang;
      applyStatic(document);
      emit('init');
      return lang;
    });
  }

  window.I18N = {
    t: t,
    lookup: lookup,
    setLanguage: setLanguage,
    getLanguage: function () { return lang; },
    supported: SUPPORTED.slice(),
    storageKey: STORAGE_KEY,
    baseUrl: baseUrl,
    applyStatic: applyStatic,
    onChange: onChange,
    offChange: offChange,
    isLoaded: function () { return loaded; },
    ready: load()
  };
})();
