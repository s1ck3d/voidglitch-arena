/* NULLSPUR · Mondlandschaft / website multiplayer.
   Eigene Third-Person-Steuerung; die bestehende Spiel/js/input.js und Bot-Speed bleiben unverändert. */
(function () {
  'use strict';

  const T = window.THREE;
  const $ = function (id) { return document.getElementById(id); };
  const params = new URLSearchParams(location.search);
  const CHAR_IDS = ['vanta', 'korvax', 'nyxa', 'vesper', 'kipp', 'odra'];
  // Karten-Namen (z. B. "KORVAX-7" aus dem Hauptmenü-Loadout) -> Viewer-IDs (z. B. "korvax").
  // Root game.js speichert beide Formen: nullspur-character (Karten-Name) und
  // nullspur-character-id (Viewer-ID). Hier wird beides akzeptiert.
  const CHAR_BY_CARD = { 'VANTA-7': 'vanta', 'KORVAX-7': 'korvax', 'NYXA-7': 'nyxa', 'VESPER-9': 'vesper', 'KIPP': 'kipp', 'ODRA': 'odra' };
  // Waffenauswahl im Hauptmenü (Root WEAPONS) -> Schuss-Definition für die Mondlandschaft.
  // Die Charaktere selbst haben eigene shot-Definitionen (GC.chars[id].shot); die gewählte
  // Waffe überschreibt Name und Schuss-Eigenschaften, damit HUD und Projektil passen.
  // Fallback-Mapping, falls js/weapons.js (NULLSPUR_WEAPONS.visuals) nicht geladen ist.
  const WEAPON_SHOTS = {
    'Wespenstich':        { name: 'Koil-Karabiner',   type: 'wasp',    color: 0xffd24a, sound: 'wasp',    cd: 0.28, life: 0.85, speed: 54, flash: 0.5 },
    'Drossel':            { name: 'Schrotlauncher',   type: 'scatter', color: 0xffaa44, sound: 'scatter', cd: 0.55, life: 0.55, speed: 40, flash: 0.7 },
    'Langeder Atempause': { name: 'Markscheidgewehr', type: 'rail',    color: 0x88ccff, sound: 'rail',    cd: 0.90, life: 1.20, speed: 80, flash: 0.8 }
  };
  // Primärquelle: gemeinsame Optik-Konfiguration (js/weapons.js)
  (function () {
    const W = window.NULLSPUR_WEAPONS;
    if (!W || !W.visuals) return;
    for (const key in W.visuals) {
      const v = W.visuals[key];
      if (v && v.shot) WEAPON_SHOTS[key] = v.shot;
    }
  })();
  // i18n: interner Waffen-Key → i18n-Key (gleiche Zuordnung wie Spiel/js/hero-select.js WEAPON_INFO).
  const WEAPON_I18N_KEYS = {
    'Wespenstich': 'wespenstich',
    'Drossel': 'drossel',
    'Langeder Atempause': 'langeder'
  };
  const CLASS_STATS = {
    kipp: { health: 90, shield: 40, speed: 1.15, damage: 12 },
    odra: { health: 100, shield: 60, speed: 0.95, damage: 16 },
    vesper: { health: 110, shield: 30, speed: 0.95, damage: 20 },
    nyxa: { health: 80, shield: 30, speed: 1.15, damage: 22 },
    korvax: { health: 130, shield: 70, speed: 0.8, damage: 24 },
    vanta: { health: 95, shield: 50, speed: 1.15, damage: 18 }
  };

  // --- i18n: sichtbare Texte über window.I18N (js/i18n.js) lokalisieren. ------
  // t(key, vars, fallback) fällt ohne i18n.js auf den deutschen Fallback zurück;
  // Multiplayer-Rundenlogik/Protokoll bleiben unverändert (nur Anzeigetexte).
  function t(key, vars, fallback) {
    return (window.I18N && window.I18N.t) ? window.I18N.t(key, vars, fallback) : fallback;
  }

  const canvas = $('stage');
  const renderer = new T.WebGLRenderer({ canvas: canvas, antialias: true });
  renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 1.25)); // 1.5 war zu teuer für die 250k-Dreiecks-Figuren
  renderer.shadowMap.enabled = true;
  // Weiche gerichtete Schatten: VSM mit Blur (Weichheit über shadow.radius),
  // ?shadow=pcf schaltet auf das alte PCFSoft zurück.
  const useVSM = !/[?&]shadow=pcf/.test(location.search);
  renderer.shadowMap.type = useVSM ? T.VSMShadowMap : T.PCFSoftShadowMap;
  if ('outputColorSpace' in renderer) renderer.outputColorSpace = T.SRGBColorSpace;
  renderer.toneMapping = T.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.3; // vorher 1.05: Szene war zu dunkel
  if ('useLegacyLights' in renderer) renderer.useLegacyLights = false;
  if (window.GCAO) window.GCAO.init(renderer);

  const scene = new T.Scene();
  scene.background = new T.Color(0x0e222c); // vorher 0x07141a: fast schwarzer Himmel
  scene.fog = new T.FogExp2(0x0e222c, 0.0075); // vorher 0.009: weniger Trübung
  const camera = new T.PerspectiveCamera(60, 1, 0.1, 260);
  // Licht angehoben: Helle Seite 1.35 (vorher 0.85), Bodenfarbe heller (0x2a3d46),
  // Sonne 2.9 (vorher 2.1), kaltes Fill von der Gegenseite 1.0 (vorher 0.55).
  scene.add(new T.HemisphereLight(0xcfe8ff, 0x2a3d46, 1.35));
  const sun = new T.DirectionalLight(0xfff1de, 2.9);
  sun.position.set(18, 32, 12);
  sun.castShadow = true;
  // 2048 statt 1024: feinere Schattenkanten über ±30 m Basisfläche (Glutwerk
  // bekommt weiter unten eine größere Schattenkamera für die 96 × 64 m Halle).
  sun.shadow.mapSize.set(2048, 2048);
  sun.shadow.camera.left = sun.shadow.camera.bottom = -30;
  sun.shadow.camera.right = sun.shadow.camera.top = 30;
  sun.shadow.camera.near = 8; sun.shadow.camera.far = 75; // enger um die Lichtposition (~38 m zum Boden)
  // VSM: radius/blurSamples erzeugen die Weichheit, bias muss 0 sein
  sun.shadow.radius = useVSM ? 6 : 1;
  sun.shadow.blurSamples = 12;
  sun.shadow.bias = useVSM ? 0 : -0.0006; // vorher keins → Shadow-Acne auf dem Boden
  sun.shadow.normalBias = useVSM ? 0.03 : 0.04;
  scene.add(sun);
  const fill = new T.DirectionalLight(0x7ad7ff, 1.0); // vorher 0.55
  fill.position.set(-15, 10, -12);
  scene.add(fill);
  // EnvMap (prozedural): Metall-Materialien erhalten Reflexe statt schwarzer Silhouette.
  if (window.GCNoise) { try { scene.environment = GCNoise.makeEnv(T, renderer); } catch (e) { console.warn('[Light] EnvMap fehlgeschlagen:', e); } }
  if (window.GC && GC.FX) GC.FX.init(T, scene);
  // Kartenauswahl: ?map=glutwerk → Glutwerk 04, ?map=wueste → Desert Wasteland
  // („Sandbruch – Pumpstation 03“), ?map=insel → Insel-Dschungel („Korallensaum“),
  // ?map=nachtprobe → Nachtprobe (Level 5, CTF, 96 × 64 m),
  // ?map=wolkenarchiv → Wolkenarchiv (Level 6, 96 × 64 m),
  // ?map=pulsader → Pulsader (Level 7, CTF, 96 × 64 m),
  // ?map=faltbuch → Faltbuch (Level 8, wandernde Kontrollzone, 96 × 80 m),
  // ?map=tiefbecken → Tiefbecken (Level 9, Bojenstaffel, 112 × 80 m),
  // ?map=lichtspiel → Lichtspiel (Level 10, Doppelbelichtung, 128 × 96 m),
  // ?map=scherbenhof → Scherbenhof (Level 11, Linienbruch, 120 × 104 m),
  // ?map=klanggarten → Klanggarten (Level 12, Nachhall, 128 × 96 m),
  // ?map=schneekehre → Schneekehre (Level 13, Schlittenziehen, 115,2 × 76,8 m),
  // ?map=siegelbank → Siegelbank (Level 14, Tresorfolge, 192 × 144 m),
  // ?map=meridian → Fernmaß – Das Meridianfeld (Level 15, Doppelpeilung, 120 × 88 m),
  // ?map=freifahrt → Freifahrt – Der Jahrmarkt (Level 17, Stempelpaar, 168 × 136 m),
  // ?map=ruecklauf → Rücklauf – Die Gepäckhalle (Level 16, Weichenduell, 216 × 168 m),
  // ?map=pegelwerk → Pegelwerk – Die Schleusenhalle (Level 18, Wassergebot, 88 × 64 m),
  // ohne Parameter → Mondlandschaft.
  // Alle Karten liefern dieselbe Welt-Abstraktion (heightAt, bounds, solids,
  // obstacles, items, ladders, playerRadius, update); nur die Grenze ist anders:
  // Mondlandschaft = Kreis (terrain.radius), Glutwerk/Wüste = Rechteck 96 × 64 m,
  // Insel 40 × 32 m, Nachtprobe/Wolkenarchiv/Pulsader 96 × 64 m, Faltbuch 96 × 80 m,
  // Tiefbecken 112 × 80 m, Lichtspiel 128 × 96 m, Scherbenhof 120 × 104 m,
  // Klanggarten 128 × 96 m, Schneekehre 115,2 × 76,8 m, Siegelbank 192 × 144 m,
  // Fernmaß – Das Meridianfeld 120 × 88 m, Freifahrt – Der Jahrmarkt 168 × 136 m,
  // Rücklauf – Die Gepäckhalle 216 × 168 m, Pegelwerk – Die Schleusenhalle 88 × 64 m.
  const mapParam = ((params.get('map') || '') + '').toLowerCase();
  // Karten-Anzeigename: interner Key (mapParam) bleibt unverändert, nur der
  // angezeigte Name kommt aus der i18n (map.<id>, Fallback = bisheriger Name).
  const isGlutwerk = mapParam === 'glutwerk';
  const isWueste = mapParam === 'wueste';
  const isInsel = mapParam === 'insel';
  const isNachtprobe = mapParam === 'nachtprobe';
  const isWolkenarchiv = mapParam === 'wolkenarchiv';
  const isPulsader = mapParam === 'pulsader';
  const isFaltbuch = mapParam === 'faltbuch';
  const isTiefbecken = mapParam === 'tiefbecken';
  const isLichtspiel = mapParam === 'lichtspiel';
  const isScherbenhof = mapParam === 'scherbenhof';
  const isKlanggarten = mapParam === 'klanggarten';
  const isSchneekehre = mapParam === 'schneekehre';
  const isSiegelbank = mapParam === 'siegelbank';
  const isMeridian = mapParam === 'meridian';
  const isFreifahrt = mapParam === 'freifahrt';
  const isRuecklauf = mapParam === 'ruecklauf';
  const isPegelwerk = mapParam === 'pegelwerk';
  const isBoxMap = isGlutwerk || isWueste || isInsel || isNachtprobe || isWolkenarchiv || isPulsader || isFaltbuch || isTiefbecken || isLichtspiel || isScherbenhof || isKlanggarten || isSchneekehre || isSiegelbank || isMeridian || isFreifahrt || isRuecklauf || isPegelwerk; // rechteckige Karten (96 × 64 [Glutwerk/Wüste/Nachtprobe/Wolkenarchiv/Pulsader], 40 × 32 [Insel], 96 × 80 [Faltbuch], 112 × 80 [Tiefbecken], 128 × 96 [Lichtspiel], 120 × 104, 128 × 96, 115,2 × 76,8 [Schneekehre], 192 × 144, 120 × 88, 168 × 136 [Freifahrt] bzw. 216 × 168 m [Rücklauf])
  const mapNameKey = isGlutwerk ? 'map.glutwerk' : isWueste ? 'map.wueste' : isInsel ? 'map.insel' : isNachtprobe ? 'map.nachtprobe' : isWolkenarchiv ? 'map.wolkenarchiv' : isPulsader ? 'map.pulsader' : isFaltbuch ? 'map.faltbuch' : isTiefbecken ? 'map.tiefbecken' : isLichtspiel ? 'map.lichtspiel' : isScherbenhof ? 'map.scherbenhof' : isKlanggarten ? 'map.klanggarten' : isSchneekehre ? 'map.schneekehre' : isSiegelbank ? 'map.siegelbank' : isMeridian ? 'map.meridian' : isFreifahrt ? 'map.freifahrt' : isRuecklauf ? 'map.ruecklauf' : isPegelwerk ? 'map.pegelwerk' : 'map.moonbase';
  const mapNameFallback = isGlutwerk ? 'Glutwerk 04' : isWueste ? 'Desert Wasteland' : isInsel ? 'Insel-Dschungel' : isNachtprobe ? 'CTF-Nachtprobe' : isWolkenarchiv ? 'Wolkenarchiv' : isPulsader ? 'CTF-Pulsader' : isFaltbuch ? 'Faltbuch' : isTiefbecken ? 'Tiefbecken' : isLichtspiel ? 'Lichtspiel' : isScherbenhof ? 'Scherbenhof' : isKlanggarten ? 'Klanggarten' : isSchneekehre ? 'Schneekehre' : isSiegelbank ? 'Siegelbank' : isMeridian ? 'Fernmaß' : isFreifahrt ? 'Freifahrt' : isRuecklauf ? 'Rücklauf' : isPegelwerk ? 'Pegelwerk' : 'Mondlandschaft';
  function mapName() { return t(mapNameKey, null, mapNameFallback); }
  if (isBoxMap) {
    // Größerer Schattenbereich: Halle/Wüste/Schneekehre und die vergrößerten Karten
    // Nachtprobe/Wolkenarchiv/Pulsader sind 96 × 64 m → Kamera ca. ±58 statt ±30;
    // Faltbuch (96 × 80) braucht ±64, Tiefbecken (112 × 80) ±70, Lichtspiel
    // (128 × 96) ±80. Scherbenhof (120 × 104, ×2) ±76, Klanggarten (128 × 96, ×2)
    // ±78, Schneekehre (115,2 × 76,8, ×1,2) ±72, Siegelbank (192 × 144, ×2) ±120.
    // Rücklauf (216 × 168, ×2) braucht ±136; Freifahrt (168 × 136, ×2) ±108;
    // Fernmaß (120 × 88) trägt seit der zweiten Etage zwei Hochgerüste bis y = 15,4 m
    // und bekommt deshalb ±74 und eine weitere Schattenkamera (far 170, near 8).
    const shadowExtent = (isSiegelbank) ? 120 : (isRuecklauf) ? 136 : (isFreifahrt) ? 108 : (isLichtspiel) ? 80 : (isKlanggarten) ? 78 : (isScherbenhof) ? 76 : (isSchneekehre) ? 72 : (isTiefbecken) ? 70 : (isMeridian) ? 74 : (isFaltbuch) ? 64 : (isPegelwerk) ? 48 : 58;
    sun.shadow.camera.left = sun.shadow.camera.bottom = -shadowExtent;
    sun.shadow.camera.right = sun.shadow.camera.top = shadowExtent;
    sun.shadow.camera.near = 8; sun.shadow.camera.far = (isMeridian) ? 170 : (isRuecklauf) ? 300 : (isWueste || isSchneekehre || isSiegelbank || isFreifahrt || isPegelwerk || isNachtprobe || isWolkenarchiv || isPulsader || isFaltbuch || isTiefbecken || isLichtspiel || isScherbenhof || isKlanggarten) ? 150 : 110;
  }
  // --- Multiplayer-Rundenablauf (aktiv nur mit ?lobby=CODE) ---------------------
  // Eine Runde dauert 10 Minuten (600 s Spielzeit; der Timer zählt nur, solange
  // gameState === 'playing' ist, Esc-Pause pausiert ihn also mit). Nach Rundenende:
  // 30 Sekunden Scoreboard, währenddie 3D-Szene eingefroren ist (elapsed, Welt-
  // Animationen, FX, Terrain, Bots, Projektile, CTF stehen; Rendern/UI/Kamera-
  // Anzeige laufen weiter). Danach Navigation zu einem zufälligen ANDEREN Level
  // aus den TritonLobby.MAPS, mit demselben Lobby-Code (?lobby=CODE&map=<neuer>).
  // Der Map-Wechsel ist ein normaler Seiten-Reload: game.js liest ?map= frisch,
  // die Lobby überlebt ihn über die retained Registry. Solo (ohne lobby-Parameter)
  // bleibt unverändert. ?round= / ?intermission= (Sekunden) verkürzen die Zeiten
  // für Headless-Tests.
  const MP_ROUND_S = (function () {
    const v = parseFloat(params.get('round'));
    return isFinite(v) && v > 0 ? v : 600;
  })();
  const MP_INTERMISSION_S = (function () {
    const v = parseFloat(params.get('intermission'));
    return isFinite(v) && v > 0 ? v : 30;
  })();
  const MP_ENABLED = !!(params.get('lobby') || '').trim();
  const MP_HISTORY_KEY = 'nullspur-mp-map-history';
  const mpMatch = {
    enabled: MP_ENABLED,
    phase: 'idle',        // idle | playing | intermission | transition
    timeLeft: MP_ROUND_S,
    intermissionLeft: 0,
    round: 0,
    lastChipAt: 0,         // Dämpfung der HUD-Countdown-Aktualisierung
    lastSbAt: 0            // Dämpfung der Scoreboard-Neudarstellung in der Pause
  };
  function mpLoadHistory() {
    try {
      const h = JSON.parse(sessionStorage.getItem(MP_HISTORY_KEY) || '[]');
      return Array.isArray(h) ? h : [];
    } catch (_) { return []; }
  }
  function mpPushHistory(map) {
    try {
      const h = mpLoadHistory();
      if (h[h.length - 1] !== map) h.push(map);
      while (h.length > 6) h.shift();
      sessionStorage.setItem(MP_HISTORY_KEY, JSON.stringify(h));
    } catch (_) { /* sessionStorage optional */ }
  }
  mpPushHistory(mapParam || 'moonbase');
  function frozenMatch() { return MP_ENABLED && mpMatch.phase === 'intermission'; }
  function mpFormatTime(s) {
    if (window.HudInterface && window.HudInterface.formatTime) return window.HudInterface.formatTime(s);
    s = Math.max(0, Math.ceil(s));
    return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0');
  }
  // Countdown-Chip im vorhandenen roundChip (CSS bereits da: Spiel/css/hud-interface.css
  // .roundChip #timer-text + .urgent). Wird nur im Multiplayer-Modus erzeugt.
  function mpEnsureTimerChip() {
    if (!MP_ENABLED) return null;
    const existing = $('timer-text');
    if (existing) return existing;
    const roundChip = document.querySelector('#hud .roundChip');
    if (!roundChip) return null;
    const sep = document.createElement('span');
    sep.className = 'chipSep';
    const chip = document.createElement('span');
    chip.id = 'timer-text';
    chip.textContent = mpFormatTime(MP_ROUND_S);
    roundChip.appendChild(sep);
    roundChip.appendChild(chip);
    return chip;
  }
  function mpUpdateHudTimer(force) {
    const chip = mpEnsureTimerChip();
    if (!chip) return;
    const now = performance.now();
    if (!force && now - mpMatch.lastChipAt < 500) return;
    mpMatch.lastChipAt = now;
    if (mpMatch.phase === 'intermission') {
      chip.textContent = t('env.round.mapChange', { time: mpFormatTime(Math.max(0, mpMatch.intermissionLeft)) }, 'KARTENWECHSEL ' + mpFormatTime(Math.max(0, mpMatch.intermissionLeft)));
      chip.classList.add('urgent');
    } else {
      chip.textContent = mpFormatTime(Math.max(0, mpMatch.timeLeft));
      chip.classList.toggle('urgent', mpMatch.timeLeft <= 60);
    }
  }
  function mpStartRound() {
    if (!MP_ENABLED || mpMatch.phase !== 'idle') return;
    mpMatch.phase = 'playing';
    mpMatch.timeLeft = MP_ROUND_S;
    mpMatch.round = 1;
    mpEnsureTimerChip();
    mpUpdateHudTimer(true);
    toast(t('env.round.started', { time: mpFormatTime(MP_ROUND_S) }, 'Runde 1 gestartet · ' + mpFormatTime(MP_ROUND_S)));
  }
  function mpEndRound() {
    if (!MP_ENABLED || mpMatch.phase !== 'playing') return;
    mpMatch.phase = 'intermission';
    mpMatch.intermissionLeft = MP_INTERMISSION_S;
    toast(t('env.round.ended', { seconds: Math.round(MP_INTERMISSION_S) }, 'Runde beendet · Scoreboard ' + Math.round(MP_INTERMISSION_S) + ' s · dann Kartenchwechsel'));
    if (hudUI) { renderScoreboardUI(); hudUI.showScoreboard(true); }
    mpUpdateHudTimer(true);
  }
  // Nach der 30-s-Pause: zufälliges anderes Level aus den erlaubten MAPS laden.
  // Ohne direkte Wiederholung des aktuellen und (wenn vorhanden) des Vorgänger-
  // Levels. sessionStorage merkt sich die Map-Historie über die Reloads hinweg.
  function mpNextMap() {
    if (!MP_ENABLED || mpMatch.phase !== 'intermission') return;
    mpMatch.phase = 'transition';
    const MAPS = (window.TritonLobby && window.TritonLobby.MAPS) || ['moonbase'];
    const current = mapParam || 'moonbase';
    let candidates = MAPS.filter(function (m) { return m !== current; });
    const hist = mpLoadHistory();
    const prev = hist.length >= 2 ? hist[hist.length - 2] : null;
    if (prev && prev !== current) {
      const filtered = candidates.filter(function (m) { return m !== prev; });
      if (filtered.length) candidates = filtered;
    }
    const next = candidates[Math.floor(Math.random() * candidates.length)] || current;
    mpPushHistory(current);
    const url = new URL(location.href);
    url.searchParams.set('map', next);
    url.searchParams.set('lobby', (params.get('lobby') || '').toUpperCase());
    location.href = url.toString();
  }
  let terrain, baseAssets, world;
  let solids = [], ladders = [];
  // Laser-Fenster (Glutwerk 04): Zustand hier, weil buildWorld() (unten) das
  // Solid der Barriere daran hängt — die Deklaration darf nicht hinter dem
  // ersten buildWorld-Aufruf liegen (TDZ).
  const laserWindow = {
    active: false,   // Barriere gerade offen (Fenster läuft)
    cooldown: 0,     // Rest-Abklingzeit der Station (0 = bereit)
    beamSolid: null, // Solid der Barriere (in Glutwerk gesetzt, sonst null)
    last: null,      // letzter Auslöser (Tests/Debug)
  };
  // --- CTF (Capture the Flag): Spielzustand für die CTF-Karten (Nachtprobe,
  // Pulsader). Die Karten liefern flags/flagPoints/ctf (world.ctf); hier lebt
  // die Take-/Drop-/Return-/Punkt-Logik plus Spectator-60 s. Reine Logik, kein
  // Szenen-Bau: Flaggen-Status als Text im HUD (Toast/Prompt) und im Scoreboard.
  const CTF_SPECTATE_S = 60;   // s Zuschauen nach dem Tod (Spectator-Modus)
  const ctfState = {
    active: false,             // CTF-Karte? (im buildWorld gesetzt)
    team: null,                // eigenes Team (Local: erst beim ersten Take belegt; Solo = erstes Team)
    flags: {},                 // teamId -> { state: 'base'|'carried'|'dropped', carrierId, x, y, z }
    points: {},                // teamId -> Punkte (Punkte des Teams)
    last: null,                // letztes Ereignis { kind, team, at } (Tests/Debug)
    startedAt: 0,              // Spielzeit beim CTF-Start (Spectator-Referenz)
    spectateUntil: 0,          // Ende der 60-s-Zuschau-Zeit für den lokalen Spieler (0 = keine)
    lastToastAt: 0,            // letzte HUD-Meldung (Duplikate dämpfen)
  };
  // Teams des aktiven CTF: eigene Karte zuerst (Lobby-Anzeige), dann der Rest.
  let ctfTeams = [];
  // Kartenbau als Funktion: glutwerk-assets.js / wueste-assets.js sind ES-Module
  // (deferred) und setzen window.GLUTWERK_ASSETS / window.WUESTE_ASSETS erst NACH
  // dem Parsen von game.js. Ohne Warten fiele der Karten-Zweig hier ins Leere und
  // es würde immer MondBasis gebaut.
  function buildWorld() {
    if (world) return; // nie doppelt bauen (load-Event + *-assets-ready)
    if (isGlutwerk && window.Glutwerk && window.GLUTWERK_ASSETS) {
      // Glutwerk 04: rechteckige Karte 96 × 64 m, kein MoonTerrain/Boden-Fog.
      const gw = window.Glutwerk.build(T, scene, window.GLUTWERK_ASSETS);
      const gwBounds = gw.bounds;
      terrain = {
        radius: null, // rechteckig: Clampung läuft über bounds (world.clampMove)
        heightAt: gw.heightAt,
        update: gw.update,
        obstacles: gw.obstacles,
        solids: [],
        radiusX: (gwBounds.maxX - gwBounds.minX) / 2,
        radiusZ: (gwBounds.maxZ - gwBounds.minZ) / 2,
      };
      world = gw;
      baseAssets = gw; // Glutwerk liefert playerRadius/group; Radarturm-Suche ist abgefangen
    } else if (isWueste && window.Wueste && window.WUESTE_ASSETS) {
      // Desert Wasteland – Sandbruch – Pumpstation 03: rechteckige Karte 96 × 64 m,
      // kein MoonTerrain/Boden-Fog. Rim-Preset 'wueste' (gelb-orange-grau).
      const ww = window.Wueste.build(T, scene, window.WUESTE_ASSETS);
      const b = ww.bounds; // { minX:-48, maxX:48, minZ:-32, maxZ:32 }
      terrain = {
        radius: null, // rechteckig → Klemmung über world.bounds
        heightAt: ww.heightAt, // () => 0
        update: ww.update, // Beacon-Puls am Pumpenturm
        obstacles: ww.obstacles, // 465 Kreise für den Rover
        solids: [],
        radiusX: (b.maxX - b.minX) / 2,
        radiusZ: (b.maxZ - b.minZ) / 2,
      };
      world = ww;
      baseAssets = ww; // liefert playerRadius/group/spawns/ladders
      if (window.GCAtmos) {
        try {
          window.GCAtmos.setMapRim('wueste', T);
          window.GCAtmos.applyRimToScene(scene);
          window.GCAtmos.autoAttach(scene, 2500);
        } catch (e) { console.warn('[Atmos] Rim wueste fehlgeschlagen:', e); }
      }
    } else if (isInsel && window.Insel && window.INSEL_ASSETS) {
      // Insel-Dschungel (Level 4 · Korallensaum): rechteckige Insel 40 × 32 m,
      // ringsum Wasser (96 × 96, y = −0,12). Kein MoonTerrain/Boden-Fog.
      const iw = window.Insel.build(T, scene, window.INSEL_ASSETS);
      const ib = iw.bounds; // { minX:-20, maxX:20, minZ:-16, maxZ:16 }
      terrain = {
        radius: null, // rechteckig → Klemmung über world.bounds
        heightAt: iw.heightAt, // () => 0
        update: iw.update, // Wasser-Shader + Wind-Animationen
        obstacles: iw.obstacles,
        solids: [],
        radiusX: (ib.maxX - ib.minX) / 2,
        radiusZ: (ib.maxZ - ib.minZ) / 2,
      };
      world = iw;
      baseAssets = iw; // liefert playerRadius/group/spawns/ladders
      if (window.GCAtmos) {
        try {
          window.GCAtmos.setMapRim('insel');
          window.GCAtmos.applyRimToScene(scene);
          window.GCAtmos.autoAttach(scene, 2500);
        } catch (e) { console.warn('[Atmos] Rim insel fehlgeschlagen:', e); }
      }
    } else if (isNachtprobe && window.Nachtprobe && window.NACHTPROBE_ASSETS) {
      // Nachtprobe (Level 5, CTF): rechteckige Karte 96 × 64 m, Parkett y = 0,
      // Galerie y = 2,0. Kein MoonTerrain/Boden-Fog. Nachtkulisse, gedimmtes
      // Licht und Messing-Rim setzt der Karten-Builder selbst; die zwei
      // CTF-Flaggenpunkte liefert die Welt als flags/flagPoints/ctf.
      const nw = window.Nachtprobe.build(T, scene, window.NACHTPROBE_ASSETS);
      const nb = nw.bounds; // { minX:-48, maxX:48, minZ:-32, maxZ:32 }
      terrain = {
        radius: null, // rechteckig → Klemmung über world.bounds
        heightAt: nw.heightAt, // () => 0
        update: nw.update, // Flaggenständer-Puls + Wandstrahler-Flackern
        obstacles: nw.obstacles,
        solids: [],
        radiusX: (nb.maxX - nb.minX) / 2,
        radiusZ: (nb.maxZ - nb.minZ) / 2,
      };
      world = nw;
      baseAssets = nw; // liefert playerRadius/group/spawns/ladders/flags
      if (window.GCAtmos) {
        try {
          const rim = window.Nachtprobe.RIM || { color: 0xd9a66a, intensity: 0.5, power: 3.0 };
          window.GCAtmos.setRimColor(rim.color, rim.intensity, rim.power, T);
          window.GCAtmos.applyRimToScene(scene);
          window.GCAtmos.autoAttach(scene, 2500);
        } catch (e) { console.warn('[Atmos] Rim nachtprobe fehlgeschlagen:', e); }
      }
    } else if (isWolkenarchiv && window.Wolkenarchiv && window.WOLKENARCHIV_ASSETS) {
      // Wolkenarchiv (Level 6): rechteckige Karte 96 × 64 m, Bodenoberkante
      // y = 0,20, Galerie y = 2,60. Kein MoonTerrain/Boden-Fog. Himmel, Dunst
      // und Flieder-Rim setzt der Karten-Builder selbst.
      const aw = window.Wolkenarchiv.build(T, scene, window.WOLKENARCHIV_ASSETS);
      const ab = aw.bounds; // { minX:-48, maxX:48, minZ:-32, maxZ:32 }
      terrain = {
        radius: null, // rechteckig → Klemmung über world.bounds
        heightAt: aw.heightAt, // () => 0.20
        update: aw.update, // Lichtprisma-Puls + Wolkendecke
        obstacles: aw.obstacles,
        solids: [],
        radiusX: (ab.maxX - ab.minX) / 2,
        radiusZ: (ab.maxZ - ab.minZ) / 2,
      };
      world = aw;
      baseAssets = aw; // liefert playerRadius/group/spawns/ladders
      if (window.GCAtmos) {
        try {
          const rim = window.Wolkenarchiv.RIM || { color: 0xc3b2f2, intensity: 0.5, power: 3.0 };
          window.GCAtmos.setRimColor(rim.color, rim.intensity, rim.power, T);
          window.GCAtmos.applyRimToScene(scene);
          window.GCAtmos.autoAttach(scene, 2500);
        } catch (e) { console.warn('[Atmos] Rim wolkenarchiv fehlgeschlagen:', e); }
      }
    } else if (isPulsader && window.Pulsader && window.PULSADER_ASSETS) {
      // Pulsader (Level 7, CTF): rechteckige Karte 96 × 64 m, Bodenoberkante
      // y = 0,25, Rückenplateau y = 2,25 (Rampen 0,25 → 2,25). Kein
      // MoonTerrain/Boden-Fog. Lichtstimmung, Himmel, Dunst und Kaltblau-Rim
      // setzt der Karten-Builder selbst; die zwei CTF-Flaggenpunkte liefert die
      // Welt als flags/flagPoints/ctf.
      const pw = window.Pulsader.build(T, scene, window.PULSADER_ASSETS);
      const pb = pw.bounds; // { minX:-48, maxX:48, minZ:-32, maxZ:32 }
      terrain = {
        radius: null, // rechteckig → Klemmung über world.bounds
        heightAt: pw.heightAt, // () => 0.25
        update: pw.update, // Klangkern-Puls + Flankenresonatoren
        obstacles: pw.obstacles,
        solids: [],
        radiusX: (pb.maxX - pb.minX) / 2,
        radiusZ: (pb.maxZ - pb.minZ) / 2,
      };
      world = pw;
      baseAssets = pw; // liefert playerRadius/group/spawns/ladders/flags
      if (window.GCAtmos) {
        try {
          const rim = window.Pulsader.RIM || { color: 0x93a9d6, intensity: 0.24, power: 3.4 };
          window.GCAtmos.setRimColor(rim.color, rim.intensity, rim.power, T);
          window.GCAtmos.applyRimToScene(scene);
          window.GCAtmos.autoAttach(scene, 2500);
        } catch (e) { console.warn('[Atmos] Rim pulsader fehlgeschlagen:', e); }
      }
    } else if (isFaltbuch && window.Faltbuch && window.FALTBUCH_ASSETS) {
      // Faltbuch (Level 8, wandernde Kontrollzone): rechteckige Karte 96 × 80 m
      // (vergrößert, zuvor 48 × 40), Bodenoberkante y = 0,25, Nordterrasse
      // y = 1,45 (Rampen 0,25 → 1,45).
      // Kein MoonTerrain/Boden-Fog. Lichtstimmung, Himmel, Dunst und warmer
      // Elfenbein-Rim setzt der Karten-Builder selbst; die drei Kontrollzonen
      // liefert die Welt als Daten (zonen/zonenPunkte/zonenRegeln). Die
      // Spiel-Logik der wandernden Zone (40-s-Wechsel, Punkte, Sieg) gibt es
      // hier nicht – Ringzustand nur über world.setZonenAktiv.
      const fw = window.Faltbuch.build(T, scene, window.FALTBUCH_ASSETS);
      const fb = fw.bounds; // { minX:-24, maxX:24, minZ:-20, maxZ:20 }
      terrain = {
        radius: null, // rechteckig → Klemmung über world.bounds
        heightAt: fw.heightAt, // () => 0.25
        update: fw.update, // Papierkarpfen + Stehfächer + Zonenlichter
        obstacles: fw.obstacles,
        solids: [],
        radiusX: (fb.maxX - fb.minX) / 2,
        radiusZ: (fb.maxZ - fb.minZ) / 2,
      };
      world = fw;
      baseAssets = fw; // liefert playerRadius/group/spawns/ladders/zonen
      if (window.GCAtmos) {
        try {
          const rim = window.Faltbuch.RIM || { color: 0xffdcb8, intensity: 0.42, power: 3.0 };
          window.GCAtmos.setRimColor(rim.color, rim.intensity, rim.power, T);
          window.GCAtmos.applyRimToScene(scene);
          window.GCAtmos.autoAttach(scene, 2500);
        } catch (e) { console.warn('[Atmos] Rim faltbuch fehlgeschlagen:', e); }
      }
    } else if (isTiefbecken && window.Tiefbecken && window.TIEFBECKEN_ASSETS) {
      // Tiefbecken (Level 9, Bojenstaffel): rechteckige Karte 112 × 80 m
      // (vergrößert, zuvor 56 × 40), Beckenboden y = 0,25, Promenade y = 1,45
      // (Rampen 0,25 → 1,45).
      // Kein MoonTerrain/Boden-Fog. Lichtstimmung, Himmel, Dunst und Perl-
      // Petrol-Rim setzt der Karten-Builder selbst; Wendemarken, Staffel-
      // stationen und Staffelbojen liefert die Welt als Daten (marken/
      // markenPunkte, stationen/stationenPunkte, bojen/bojenPunkte,
      // staffelRegeln). Die Spiel-Logik der Bojenstaffel (Reihenfolge, Übergabe,
      // 5-s-Fallzeit, Punkte, Sieg) gibt es hier nicht – Ringzustand nur über
      // world.setMarkeAktiv, Bojen bleiben an ihren Stationen stehen.
      const tw = window.Tiefbecken.build(T, scene, window.TIEFBECKEN_ASSETS);
      const tb = tw.bounds; // { minX:-28, maxX:28, minZ:-20, maxZ:20 }
      terrain = {
        radius: null, // rechteckig → Klemmung über world.bounds
        heightAt: tw.heightAt, // 0,25 im Becken, 1,45 auf der Promenade
        update: tw.update, // Hallenlichter atmen + Oberlichtglas pulsiert
        obstacles: tw.obstacles,
        solids: [],
        radiusX: (tb.maxX - tb.minX) / 2,
        radiusZ: (tb.maxZ - tb.minZ) / 2,
      };
      world = tw;
      baseAssets = tw; // liefert playerRadius/group/spawns/ladders/marken/stationen/bojen
      if (window.GCAtmos) {
        try {
          const rim = window.Tiefbecken.RIM || { color: 0xcfe9e4, intensity: 0.36, power: 3.1 };
          window.GCAtmos.setRimColor(rim.color, rim.intensity, rim.power, T);
          window.GCAtmos.applyRimToScene(scene);
          window.GCAtmos.autoAttach(scene, 2500);
        } catch (e) { console.warn('[Atmos] Rim tiefbecken fehlgeschlagen:', e); }
      }
    } else if (isLichtspiel && window.Lichtspiel && window.LICHTSPIEL_ASSETS) {
      // Lichtspiel (Level 10, Doppelbelichtung): rechteckige Karte 128 × 96 m
      // (vergrößert, zuvor 64 × 48), alle Wege auf einer Ebene
      // (Lauffläche y = 0,20). Kein MoonTerrain/
      // Boden-Fog. Lichtstimmung, Himmel, Dunst und Elfenbein-Rim setzt der
      // Karten-Builder selbst; die vier Lichtpulte (Bedienmarken, Gehäuse,
      // Belichtungsanzeigen) liefert die Welt als Daten (pulte/pultePunkte,
      // belichtungRegeln). Die Spiel-Logik der Doppelbelichtung (1,25 s Bedienung,
      // 6-s-Fenster, zweite Belichtung auf der anderen Kartenhälfte, 2 s
      // Wiedereröffnung, 5 s Pause, Paarprüfung, Wertung, Verlängerung, Sieg nach
      // 5 Punkten bzw. 7 Minuten) gibt es hier nicht – Darstellung nur über
      // world.setPultFortschritt und world.setPultAnzeige.
      const lw = window.Lichtspiel.build(T, scene, window.LICHTSPIEL_ASSETS);
      const lb = lw.bounds; // { minX:-32, maxX:32, minZ:-24, maxZ:24 }
      terrain = {
        radius: null, // rechteckig → Klemmung über world.bounds
        heightAt: lw.heightAt, // () => 0.20
        update: lw.update, // Scheinwerfer atmen + Atelierleuchtmittel glimmen
        obstacles: lw.obstacles,
        solids: [],
        radiusX: (lb.maxX - lb.minX) / 2,
        radiusZ: (lb.maxZ - lb.minZ) / 2,
      };
      world = lw;
      baseAssets = lw; // liefert playerRadius/group/spawns/ladders/pulte
      if (window.GCAtmos) {
        try {
          const rim = window.Lichtspiel.RIM || { color: 0xf0dcc2, intensity: 0.34, power: 3.1 };
          window.GCAtmos.setRimColor(rim.color, rim.intensity, rim.power, T);
          window.GCAtmos.applyRimToScene(scene);
          window.GCAtmos.autoAttach(scene, 2500);
        } catch (e) { console.warn('[Atmos] Rim lichtspiel fehlgeschlagen:', e); }
      }
    } else if (isScherbenhof && window.Scherbenhof && window.SCHERBENHOF_ASSETS) {
      // Scherbenhof (Level 11, Linienbruch): rechteckige Karte 120 × 104 m
      // (vergrößert, zuvor 60 × 52), Hofboden durchgehend y = 0,20. Zwei
      // Brücken bei z = ±40 bilden die zweite begehbare Ebene: Decks als
      // begehbare Solids (Oberkante 3,40, bottom 3,05 → Nord-/Süddurchgänge
      // frei), Rampen als Rampen-Solids (x = ±32, Fuß bei ±40, oben bei ±24).
      // heightAt bleibt 0,20; Deck und Rampen trägt supportAt. Kein
      // MoonTerrain/Boden-Fog. Lichtstimmung, Himmel, Dunst und Elfenbein-Rim
      // setzt der Karten-Builder selbst; die neun Spielfliesen
      // (felder/felderPunkte), die acht Wertungslinien (linien), die
      // Rastertafel (anzeigetafel) und das Regelwerk (linienRegeln) liefert
      // die Welt als Daten. Die Spiel-Logik des Linienbruchs (2 s Belegung,
      // Überschreiben, Linienprüfung, Punkte, Rundenpause, Verlängerung, Sieg)
      // gibt es hier nicht – Darstellung nur über world.setFeldZustand /
      // world.setTafelBesitz / world.resetFelder.
      const sw = window.Scherbenhof.build(T, scene, window.SCHERBENHOF_ASSETS);
      const sb = sw.bounds; // { minX:-60, maxX:60, minZ:-52, maxZ:52 }
      terrain = {
        radius: null, // rechteckig → Klemmung über world.bounds
        heightAt: sw.heightAt, // () => 0.20
        update: sw.update, // Brückenlichter atmen + Wandlaternen glimmen
        obstacles: sw.obstacles,
        solids: [],
        radiusX: (sb.maxX - sb.minX) / 2,
        radiusZ: (sb.maxZ - sb.minZ) / 2,
      };
      world = sw;
      baseAssets = sw; // liefert playerRadius/group/spawns/ladders/felder/felderPunkte
      if (window.GCAtmos) {
        try {
          const rim = window.Scherbenhof.RIM || { color: 0xf6ecd8, intensity: 0.30, power: 3.0 };
          window.GCAtmos.setRimColor(rim.color, rim.intensity, rim.power, T);
          window.GCAtmos.applyRimToScene(scene);
          window.GCAtmos.autoAttach(scene, 2500);
        } catch (e) { console.warn('[Atmos] Rim scherbenhof fehlgeschlagen:', e); }
      }
    } else if (isKlanggarten && window.Klanggarten && window.KLANGGARTEN_ASSETS) {
      // Klanggarten (Level 12, Nachhall): rechteckige Karte 128 × 96 m
      // (vergrößert, zuvor 64 × 48), Gartenboden durchgehend y = 0,20, keine
      // zweite begehbare Ebene. Kein MoonTerrain/Boden-Fog. Lichtstimmung,
      // Himmel, Dunst und Sand-Rim setzt der Karten-Builder selbst; die drei
      // Resonanzringe (ringe/ringePunkte), das Regelwerk (nachhallRegeln) und
      // die zwei Partiturtafeln (partiturtafeln) liefert die Welt als Daten.
      // Die Spiel-Logik des Nachhalls (1,25 s Bedienung, 4 s Nachhall,
      // Überschreiben, zwei Personen an zwei Ringen, Punkte, Pausen,
      // Verlängerung, Sieg) gibt es hier nicht – Darstellung nur über
      // world.setRingZustand / world.setPartitur / world.setSpielstand /
      // world.resetRinge / world.resetPartitur.
      const kw = window.Klanggarten.build(T, scene, window.KLANGGARTEN_ASSETS);
      const kb = kw.bounds; // { minX:-64, maxX:64, minZ:-48, maxZ:48 }
      terrain = {
        radius: null, // rechteckig → Klemmung über world.bounds
        heightAt: kw.heightAt, // () => 0.20
        update: kw.update, // Ringlichter atmen
        obstacles: kw.obstacles,
        solids: [],
        radiusX: (kb.maxX - kb.minX) / 2,
        radiusZ: (kb.maxZ - kb.minZ) / 2,
      };
      world = kw;
      baseAssets = kw; // liefert playerRadius/group/spawns/ladders/ringe
      if (window.GCAtmos) {
        try {
          const rim = window.Klanggarten.RIM || { color: 0xf7e9cf, intensity: 0.28, power: 3.0 };
          window.GCAtmos.setRimColor(rim.color, rim.intensity, rim.power, T);
          window.GCAtmos.applyRimToScene(scene);
          window.GCAtmos.autoAttach(scene, 2500);
        } catch (e) { console.warn('[Atmos] Rim klanggarten fehlgeschlagen:', e); }
      }
    } else if (isSchneekehre && window.Schneekehre && window.SCHNEEKEEHRE_ASSETS) {
      // Schneekehre (Level 13, Schlittenziehen): rechteckige Karte 115,2 × 76,8 m
      // (vergrößert ×1,2, zuvor 96 × 64), Dorfstraße durchgehend y = 0, keine
      // Mond-Terrain. Terrassen und
      // Laubenstege (Decks y = 4, unten 3,50 → stützenfreie Durchfahrt) sowie
      // die vier Terrassenrampen sind Solids (supportAt); heightAt bleibt 0.
      // Kein MoonTerrain/Boden-Fog. Lichtstimmung, Himmel, Dunst und der kalte
      // Schnee-Rim kommen vom Karten-Builder; Zugschlitten (zugschlitten,
      // schlitten, updateSchlitten, resetSchlitten, getSchlitten), die zwei
      // Zielbuchten (zielbuchten, pruefeZiel), die acht Spawnmarker
      // (spawnmarken) und das Regelwerk (schneekehreRegeln: 2 m/s, 6 m Radius,
      // 150 s, 3 Runden, 2 Rundensiege) liefert die Welt als Daten. Die
      // Spiel-Logik des Schlittenziehens (Punkte, Runden, Besitz) gibt es hier
      // nicht – nur die bewegliche Szene.
      const skw = window.Schneekehre.build(T, scene, window.SCHNEEKEEHRE_ASSETS);
      const skb = skw.bounds; // { minX:-57.6, maxX:57.6, minZ:-38.4, maxZ:38.4 }
      terrain = {
        radius: null, // rechteckig → Klemmung über world.bounds
        heightAt: skw.heightAt, // () => 0
        update: skw.update, // Laternen- und Steglicht atmen, Laternenglas glimmt
        obstacles: skw.obstacles,
        solids: [],
        radiusX: (skb.maxX - skb.minX) / 2,
        radiusZ: (skb.maxZ - skb.minZ) / 2,
      };
      world = skw;
      baseAssets = skw; // liefert playerRadius/group/spawns/ladders/solids
      if (window.GCAtmos) {
        try {
          const rim = window.Schneekehre.RIM || { color: 0xdcecff, intensity: 0.30, power: 3.0 };
          window.GCAtmos.setRimColor(rim.color, rim.intensity, rim.power, T);
          window.GCAtmos.applyRimToScene(scene);
          window.GCAtmos.autoAttach(scene, 2500);
        } catch (e) { console.warn('[Atmos] Rim schneekehre fehlgeschlagen:', e); }
      }
    } else if (isSiegelbank && window.Siegelbank && window.SIEGELBANK_ASSETS) {
      // Siegelbank (Level 14, Tresorfolge): rechteckige Karte 192 × 144 m
      // (x −96…96, z −72…72), Hauptboden durchgehend y = 0 (Fundament mit
      // Terrazzo-Streifen), beide Seitengalerien auf y = 3 (Deck-Solids mit
      // bottom 2,85 → darunter frei), vier Treppenrampen als Solids
      // (supportAt). Kein MoonTerrain/Boden-Fog. Lichtstimmung, Himmel, Dunst
      // und der warme Messing-Rim kommen vom Karten-Builder. Die drei
      // Siegelstationen (siegelstationen: W/M/O mit getSide und
      // userData.siegelstation), der Sequenz-Controller (erstelleSequenzController
      // → { getState, step }), die zwei Ablauftafeln (ablauftafeln,
      // setAblauf/getAblauf), Spawnfoyers, Galerien, Treppen, Querpassagen und
      // das Regelwerk (tresorfolgeRegeln: 1,25 s Bestätigung, 5 Punkte, 8 min,
      // 6 Folgen, 5 s Respawn) liefert die Welt als Daten + Modell-API.
      const sbw = window.Siegelbank.build(T, scene, window.SIEGELBANK_ASSETS);
      const sbb = sbw.bounds; // { minX:-96, maxX:96, minZ:-72, maxZ:72 }
      terrain = {
        radius: null, // rechteckig → Klemmung über world.bounds
        heightAt: sbw.heightAt, // () => 0
        update: sbw.update, // Stations-, Foyer- und Galerielichter atmen
        obstacles: sbw.obstacles,
        solids: [],
        radiusX: (sbb.maxX - sbb.minX) / 2,
        radiusZ: (sbb.maxZ - sbb.minZ) / 2,
      };
      world = sbw;
      baseAssets = sbw; // liefert playerRadius/group/spawns/ladders/solids
      if (window.GCAtmos) {
        try {
          const rim = window.Siegelbank.RIM || { color: 0xf3dcae, intensity: 0.30, power: 3.0 };
          window.GCAtmos.setRimColor(rim.color, rim.intensity, rim.power, T);
          window.GCAtmos.applyRimToScene(scene);
          window.GCAtmos.autoAttach(scene, 2500);
        } catch (e) { console.warn('[Atmos] Rim siegelbank fehlgeschlagen:', e); }
      }
    } else if (isMeridian && window.Meridian && window.MERIDIAN_ASSETS) {
      // Fernmaß – Das Meridianfeld (Level 15, Doppelpeilung): rechteckige Karte
      // 120 × 88 m (x −60…+60, z −44…+44), Feldboden durchgehend y = 0.
      // Randterrassen (y = 2,4), vier Terrassenrampen und sechs Peilsockel
      // (y = 0,35) sind begehbare Solids (supportAt); seit der zweiten Etage
      // liegen zusätzlich zwei Hochgerüste (Deck 16 × 10 m, y = 12, Geländer
      // 13,1), ihre Leiter-Einträge in ladders und zwei automatisch fahrende
      // Aufzüge (Boden-Solid mit top/bottom, im update mitgeführt) in solids.
      // heightAt bleibt 0. Kein
      // MoonTerrain/Boden-Fog. Lichtstimmung, Himmel, Dunst und der kühle
      // Hochebenen-Rim kommen vom Karten-Builder. Die sechs Peilpulte (0,6 s
      // Halten), drei Messstelen, zwei Reihenanzeiger, der Doppelpeilung-
      // Controller (erstelleDoppelpeilungController → { getState, step }),
      // setAnzeige/getAnzeige, Startlauben, Spawnblenden, Windmauern,
      // Quertritte, Deckungsblöcke und das Regelwerk (meridianRegeln: Reihen
      // N/M/S, Folge N → S → M, 5 s Fenster, 5 s Umschaltpause, 6 Punkte,
      // 8 min, Verlängerung 60 s, 5 s Respawn) liefert die Welt als Daten + Modell-API.
      const mw = window.Meridian.build(T, scene, window.MERIDIAN_ASSETS);
      const mb = mw.bounds; // { minX:-60, maxX:60, minZ:-44, maxZ:44 }
      terrain = {
        radius: null, // rechteckig → Klemmung über world.bounds
        heightAt: mw.heightAt, // () => 0
        update: mw.update, // Stelen- und Anzeigerlichter atmen
        obstacles: mw.obstacles,
        solids: [],
        radiusX: (mb.maxX - mb.minX) / 2,
        radiusZ: (mb.maxZ - mb.minZ) / 2,
      };
      world = mw;
      baseAssets = mw; // liefert playerRadius/group/spawns/ladders/solids
      if (window.GCAtmos) {
        try {
          const rim = window.Meridian.RIM || { color: 0xe6f2ff, intensity: 0.28, power: 3.0 };
          window.GCAtmos.setRimColor(rim.color, rim.intensity, rim.power, T);
          window.GCAtmos.applyRimToScene(scene);
          window.GCAtmos.autoAttach(scene, 2500);
        } catch (e) { console.warn('[Atmos] Rim meridian fehlgeschlagen:', e); }
      }
    } else if (isFreifahrt && window.Freifahrt && window.FREIFAHRT_ASSETS) {
      // Freifahrt – Der Jahrmarkt (Level 17, Stempelpaar): rechteckige Karte
      // 168 × 136 m (x −84…+84, z −68…+68), Festplatzboden durchgehend y = 0.
      // Die Seitenpodeste (y = 1,5) und die vier Podestrampen (0 → 1,5) sind
      // begehbare Solids (supportAt); heightAt bleibt 0. Kein MoonTerrain/Boden-
      // Fog. Lichtstimmung, Himmel, Dunst und der goldene Abend-Rim kommen vom
      // Karten-Builder. Die vier Fahrkartenknipser (setActive, setStamped,
      // resetStamps, getState), die zwei Paaranzeigen (setState, dispose), die
      // Helfer setAnzeige/getAnzeige, aktivesPaar, knipserAktivieren, setAktiv,
      // setStempel, setStempelPaar sowie das Regelwerk (freifahrtRegeln:
      // Stempelpaar, 4 gegen 4, 12 Phasen à 30 s, Warnung 3 s, 1 s Bedienung,
      // 4 s Zeitfenster, 5 s Respawn, 1 Punkt je Phase) liefert die Welt als
      // Daten + Modell-API.
      const fw = window.Freifahrt.build(T, scene, window.FREIFAHRT_ASSETS);
      const fb = fw.bounds; // { minX:-84, maxX:84, minZ:-68, maxZ:68 }
      terrain = {
        radius: null, // rechteckig → Klemmung über world.bounds
        heightAt: fw.heightAt, // () => 0
        update: fw.update, // Anzeigen-, Bogen- und Karussellicht atmen, Karussellkrone dreht
        obstacles: fw.obstacles,
        solids: [],
        radiusX: (fb.maxX - fb.minX) / 2,
        radiusZ: (fb.maxZ - fb.minZ) / 2,
      };
      world = fw;
      baseAssets = fw; // liefert playerRadius/group/spawns/ladders/solids
      if (window.GCAtmos) {
        try {
          const rim = window.Freifahrt.RIM || { color: 0xffca8a, intensity: 0.30, power: 3.0 };
          window.GCAtmos.setRimColor(rim.color, rim.intensity, rim.power, T);
          window.GCAtmos.applyRimToScene(scene);
          window.GCAtmos.autoAttach(scene, 2500);
        } catch (e) { console.warn('[Atmos] Rim freifahrt fehlgeschlagen:', e); }
      }
    } else if (isRuecklauf && window.Ruecklauf && window.RUECKLAUF_ASSETS) {
      // Rücklauf – Die Gepäckhalle (Level 16, Weichenduell): rechteckige Karte
      // 216 × 168 m (x −108…+108, z −84…+84), Hallenboden durchgehend y = 0.
      // Der Wartungssteg (Lauffläche y = 4, Unterkante 3,4) und die beiden
      // Stegtreppen (Kollisionsrampen 0 → 4) sind begehbare Solids (supportAt);
      // heightAt bleibt 0. Kein MoonTerrain/Boden-Fog. Lichtstimmung, Himmel,
      // Dunst und der kühle Oberlicht-Rim kommen vom Karten-Builder. Die drei
      // Sortierweichen (setRoute/getRoute/setLandmark/placeLuggage), die sechs
      // Bedienpulte (setState closed/open/contested/locked), die sechs
      // Auslaufbänder (setBeltTravel), die sechs Rückgabemulden (pulse/update),
      // die Fundtafel (setDisplay/dispose), die Helfer setWeiche/getWeichen,
      // setPult/getPulte, pulsMulde, setFundtafel/getFundtafel sowie das
      // Regelwerk (ruecklaufRegeln: Weichenduell, 4 gegen 4 bis 6 gegen 6,
      // 3 Stationen, Takt 16 s, Vorlauf 6 s, 2 s Halten, 3 Punkte je Takt,
      // Sieg ab 31 mit Führung, 6 min, Verlängerung bei Gleichstand,
      // 5 s Respawn) liefert die Welt als Daten + Modell-API.
      const rw = window.Ruecklauf.build(T, scene, window.RUECKLAUF_ASSETS);
      const rb = rw.bounds; // { minX:-108, maxX:108, minZ:-84, maxZ:84 }
      terrain = {
        radius: null, // rechteckig → Klemmung über world.bounds
        heightAt: rw.heightAt, // () => 0
        update: rw.update, // Stations-, Tafel-, Bucht- und Ganglichter atmen; Bänder und Mulden laufen
        obstacles: rw.obstacles,
        solids: [],
        radiusX: (rb.maxX - rb.minX) / 2,
        radiusZ: (rb.maxZ - rb.minZ) / 2,
      };
      world = rw;
      baseAssets = rw; // liefert playerRadius/group/spawns/ladders/solids
      if (window.GCAtmos) {
        try {
          const rim = window.Ruecklauf.RIM || { color: 0xcfe9f0, intensity: 0.26, power: 3.0 };
          window.GCAtmos.setRimColor(rim.color, rim.intensity, rim.power, T);
          window.GCAtmos.applyRimToScene(scene);
          window.GCAtmos.autoAttach(scene, 2500);
        } catch (e) { console.warn('[Atmos] Rim ruecklauf fehlgeschlagen:', e); }
      }
    } else if (isPegelwerk && window.Pegelwerk && window.PEGELWERK_ASSETS) {
      // Pegelwerk – Die Schleusenhalle (Level 18, Wassergebot, 4 gegen 4):
      // rechteckige Karte 88 × 64 m (x −44…+44, z −32…+32), Hallenboden y = 0.
      // Drei Schleusenkammern (Welle z = −22, Ring z = 0, Zahn z = +22), dazwischen
      // Kammerwände (z = ±11) mit freiem Quergang x = −4…+4. Der Querkran
      // (Unterkante 6,6 m) und die beiden Kranböcke sind dekorativ; alle übrigen
      // Bausteine stehen als Solids (box) bereit. Keine neue Spielmodus-Logik:
      // Die Welt liefert Moduldaten (Kammern, Pulte, Rohre, Anzeigen, Regeln) und
      // die vorhandenen Steuerfunktionen setAnzeige/getAnzeige/setPegel/
      // pegelAuswerten/pegelZuruecksetzen/getPegel/disposeAnzeigen.
      const pw = window.Pegelwerk.build(T, scene, window.PEGELWERK_ASSETS);
      const pb = pw.bounds; // { minX:-44, maxX:44, minZ:-32, maxZ:32 }
      terrain = {
        radius: null, // rechteckig → Klemmung über world.bounds
        heightAt: pw.heightAt, // () => 0
        update: pw.update, // Anzeige-, Kammer-, Kran- und Pumpenhauslichter atmen
        obstacles: pw.obstacles,
        solids: [],
        radiusX: (pb.maxX - pb.minX) / 2,
        radiusZ: (pb.maxZ - pb.minZ) / 2,
      };
      world = pw;
      baseAssets = pw; // liefert playerRadius/group/spawns/ladders/solids
      if (window.GCAtmos) {
        try {
          const rim = window.Pegelwerk.RIM || { color: 0xd6eef2, intensity: 0.28, power: 3.0 };
          window.GCAtmos.setRimColor(rim.color, rim.intensity, rim.power, T);
          window.GCAtmos.applyRimToScene(scene);
          window.GCAtmos.autoAttach(scene, 2500);
        } catch (e) { console.warn('[Atmos] Rim pegelwerk fehlgeschlagen:', e); }
      }
    } else if (isBoxMap) {
      // Assets noch nicht geladen: nicht in den Mond-Zweig fallen, sondern warten.
      return;
    } else {
      terrain = window.MoonTerrain.build(T, scene);
      baseAssets = window.MoonBase.build(T, scene, terrain);
      baseAssets.obstacles = (baseAssets.obstacles || []).concat(terrain.obstacles || []);
      baseAssets.solids = (baseAssets.solids || []).concat(terrain.solids || []);
      world = baseAssets;
      world.radius = terrain.radius;
      world.radiusX = terrain.radius;
      world.radiusZ = terrain.radius;
      // MoonBase hat selbst kein heightAt/spawns (vor der Kartenumstellung gab es
      // das auch nicht): heightAt vom Terrain erben, damit spawnLocal/Fighter-
      // spawn world.heightAt(x, z) ohne Sonderfall aufrufen können.
      if (!world.heightAt) world.heightAt = terrain.heightAt;
    }
    solids = world.solids;
    ladders = world.ladders || [];
    // Laser-Fenster (Glutwerk): Solid der Barriere finden und am Zustand hängt.
    if (isGlutwerk && !laserWindow.beamSolid) {
      for (let i = 0; i < solids.length; i++) {
        if (solids[i].laserBeam) { laserWindow.beamSolid = solids[i]; break; }
      }
    }
    // CTF-Zustand (Nachtprobe/Pulsader): wenn die Karte flags/flagPoints/ctf
    // liefert, den CTF-Modus aktivieren und je Team den Startzustand setzen.
    if (world.ctf && world.ctf.enabled && world.flags && world.flags.length) {
      ctfState.active = true;
      ctfState.startedAt = 0; // wird im ersten CTF-Frame auf die Spielzeit gesetzt (TDZ-Sicherheit)
      ctfState.spectateUntil = 0;
      ctfState.last = null;
      ctfState.points = {};
      for (let i = 0; i < world.flags.length; i++) {
        const f = world.flags[i];
        ctfState.flags[f.team] = { state: 'base', carrierId: null, x: f.x, y: f.y, z: f.z };
        ctfState.points[f.team] = 0;
      }
      ctfTeams = world.ctf.teams ? world.ctf.teams.slice() : Object.keys(ctfState.flags);
      // Solo-Spiel: Team des lokalen Spielers festlegen (erste Flagge der Karte).
      if (!ctfState.team && ctfTeams.length) ctfState.team = ctfTeams[0];
    }
    ctfInitBasePositions(); // Basispositionen der Teams aus world.flags setzen
  }
  // Die Asset-Module setzen window.GLUTWERK_ASSETS / window.WUESTE_ASSETS erst
  // NACH dem Parsen von game.js. Mit defer in index.html sind sie rechtzeitig da;
  // ohne defer wird der Bau beim load-Event bzw. beim *-assets-ready nachgeholt.
  // Bis dahin läuft der erste Frame mit leerer Welt (kein Doppelbau).
  const needGlutwerkAssets = isGlutwerk && !(window.Glutwerk && window.GLUTWERK_ASSETS);
  const needWuesteAssets = isWueste && !(window.Wueste && window.WUESTE_ASSETS);
  const needInselAssets = isInsel && !(window.Insel && window.INSEL_ASSETS);
  const needNachtprobeAssets = isNachtprobe && !(window.Nachtprobe && window.NACHTPROBE_ASSETS);
  const needWolkenarchivAssets = isWolkenarchiv && !(window.Wolkenarchiv && window.WOLKENARCHIV_ASSETS);
  const needPulsaderAssets = isPulsader && !(window.Pulsader && window.PULSADER_ASSETS);
  const needFaltbuchAssets = isFaltbuch && !(window.Faltbuch && window.FALTBUCH_ASSETS);
  const needTiefbeckenAssets = isTiefbecken && !(window.Tiefbecken && window.TIEFBECKEN_ASSETS);
  const needLichtspielAssets = isLichtspiel && !(window.Lichtspiel && window.LICHTSPIEL_ASSETS);
  const needScherbenhofAssets = isScherbenhof && !(window.Scherbenhof && window.SCHERBENHOF_ASSETS);
  const needKlanggartenAssets = isKlanggarten && !(window.Klanggarten && window.KLANGGARTEN_ASSETS);
  const needSchneekehreAssets = isSchneekehre && !(window.Schneekehre && window.SCHNEEKEEHRE_ASSETS);
  const needSiegelbankAssets = isSiegelbank && !(window.Siegelbank && window.SIEGELBANK_ASSETS);
  const needMeridianAssets = isMeridian && !(window.Meridian && window.MERIDIAN_ASSETS);
  const needFreifahrtAssets = isFreifahrt && !(window.Freifahrt && window.FREIFAHRT_ASSETS);
  const needRuecklaufAssets = isRuecklauf && !(window.Ruecklauf && window.RUECKLAUF_ASSETS);
  const needPegelwerkAssets = isPegelwerk && !(window.Pegelwerk && window.PEGELWERK_ASSETS);
  if (needGlutwerkAssets || needWuesteAssets || needInselAssets || needNachtprobeAssets || needWolkenarchivAssets || needPulsaderAssets || needFaltbuchAssets || needTiefbeckenAssets || needLichtspielAssets || needScherbenhofAssets || needKlanggartenAssets || needSchneekehreAssets || needSiegelbankAssets || needMeridianAssets || needFreifahrtAssets || needRuecklaufAssets || needPegelwerkAssets) {
    addEventListener('load', buildWorld);
    addEventListener('glutwerk-assets-ready', buildWorld);
    addEventListener('wueste-assets-ready', buildWorld);
    addEventListener('insel-assets-ready', buildWorld);
    addEventListener('nachtprobe-assets-ready', buildWorld);
    addEventListener('wolkenarchiv-assets-ready', buildWorld);
    addEventListener('pulsader-assets-ready', buildWorld);
    addEventListener('faltbuch-assets-ready', buildWorld);
    addEventListener('tiefbecken-assets-ready', buildWorld);
    addEventListener('lichtspiel-assets-ready', buildWorld);
    addEventListener('scherbenhof-assets-ready', buildWorld);
    addEventListener('klanggarten-assets-ready', buildWorld);
    addEventListener('schneekehre-assets-ready', buildWorld);
    addEventListener('siegelbank-assets-ready', buildWorld);
    addEventListener('meridian-assets-ready', buildWorld);
    addEventListener('freifahrt-assets-ready', buildWorld);
    addEventListener('ruecklauf-assets-ready', buildWorld);
    addEventListener('pegelwerk-assets-ready', buildWorld);
  } else {
    buildWorld();
  }
  // Grenze einer Karte an (x,z): true = innerhalb. Kreis (Mond) oder Rechteck (Glutwerk).
  function inBounds(x, z) {
    if (world.radius) return Math.hypot(x, z) <= world.radius;
    const b = world.bounds;
    return x >= b.minX && x <= b.maxX && z >= b.minZ && z <= b.maxZ;
  }
  // Atmos: Fresnel-Rim-Light auf allen Standard-Materialien + volumetrischer
  // Bodennebel. Die Nebelkarten werden hier auf das Terrain gesetzt (heightAt),
  // der existente FogExp2 bleibt unverändert. attach() patcht alle 2,5 s neu
  // (Rover-Fahrt, Joiner spawning neue Materialien).
  let atmosFog = null;
  if (window.GCAtmos && !isBoxMap) {
    try {
      atmosFog = GCAtmos.attach(scene, T, {
        size: 46, color: 0x9fc4d4, density: 1, terrain: terrain, heightSpread: 1.4
      }).fog;
    } catch (e) { console.warn('[Atmos] fehlgeschlagen:', e); }
  }

  // Effekt-Pool und feste Lichtkonfiguration vor dem ersten Frame kompilieren.
  if (window.GC && GC.FX && GC.FX.warm) {
    try { GC.FX.warm(renderer, camera); } catch (e) { console.warn('[Render] Vorwärmen fehlgeschlagen:', e); }
  } else {
    try { scene.updateMatrixWorld(true); renderer.compile(scene, camera); }
    catch (e) { console.warn('[Render] Vorwärmen fehlgeschlagen:', e); }
  }

  // Fahrzeug-/Schiffszustand ist LOKAL: der State-Sync schickt nur die Position
  // des Spielers (im Fahrzeug = Sitz position), nicht den Fahrzeugzustand.
  // Andere Spieler sehen daher den Rover/Lander statisch stehen – gewollt, einfach.
  let vehicle = null;        // { item, kind: 'rover'|'seat', speed }
  let nearItem = null;       // nächstes interaktives Asset in Reichweite
  let lastPromptText = null;

  const network = new window.TritonNetwork();
  const lobby = new window.TritonLobby(network);

  // Gespeicherte Auswahl aus dem Hauptmenü (localStorage) + URL-Parameter (?char=, ?weapon=)
  // auflösen. Priorität: URL-Parameter > nullspur-character-id (Viewer-ID) > nullspur-character
  // (Karten-Name) > Standard 'vanta'. Ohne gespeicherte Auswahl bleibt der Standard unverändert.
  function resolveCharId() {
    let storedId = null, storedCard = null;
    try {
      storedId = localStorage.getItem('nullspur-character-id');
      storedCard = localStorage.getItem('nullspur-character');
    } catch (_) { /* localStorage optional (file:// etc.) */ }
    const requested = params.get('char');
    const candidates = [requested, storedId, storedCard ? (CHAR_BY_CARD[storedCard] || storedCard) : null];
    for (const c of candidates) {
      if (c && CHAR_IDS.indexOf(c) >= 0) return c;
    }
    return 'vanta';
  }

  function resolveWeaponName() {
    let storedWeapon = null;
    try { storedWeapon = localStorage.getItem('nullspur-weapon'); } catch (_) { /* optional */ }
    const requested = params.get('weapon');
    const candidates = [requested, storedWeapon];
    for (const w of candidates) {
      if (w && WEAPON_SHOTS[w]) return w;
    }
    return null; // null = Charakter-Standardwaffe ( shot-Definition des Charakters )
  }

  const initialChar = resolveCharId();
  const selectedWeapon = resolveWeaponName();
  let storedPlayerName = null;
  try { storedPlayerName = localStorage.getItem('nullspur-player-name'); } catch (_) { /* optional */ }
  lobby.setIdentity({ name: storedPlayerName || t('mp.defaultName', null, 'Arena-Läufer'), charId: initialChar, weapon: selectedWeapon });

  const keys = Object.create(null);
  const DODGE_COOLDOWN = 0.6; // halbiert von 1.2; Dauer (0.28 s) und Distanz bleiben unverändert
  const DOUBLE_TAP_WINDOW = 280; // ms für Doppel-Tap A/A bzw. D/D
  let lastTapKey = '';
  let lastTapTime = 0;
  // firing: linke Maustaste ist gedrückt (Dauerfeuer, siehe frame/mousedown).
  // PITCH_LIMIT: Blick-/Zielbereich nach oben und unten (früher ±0,5 rad ≈ ±28,6°,
  // jetzt ±85°, damit man steil nach oben/unten zielen und schießen kann).
  const PITCH_LIMIT = 85 * Math.PI / 180;
  const input = { enabled: false, yaw: 0, pitch: 0.12, aiming: false, firing: false };
  // HUD-Interface wie in der Arena (Spiel/js/hud-interface.js): gleiche Komponenten,
  // gleiche IDs, gleiches Verhalten (scaleX-Balken, „x / y"-Text, Fähigkeiten, Killfeed).
  const hudUI = window.HudInterface ? new window.HudInterface() : null;

  function setHudVisible(on) {
    const hud = $('hud');
    if (!hud) return;
    hud.style.display = on ? 'block' : 'none';
    hud.classList.toggle('on', !!on);
    hud.setAttribute('aria-hidden', on ? 'false' : 'true');
  }
  const raycaster = new T.Raycaster();
  const remotePlayers = new Map();
  const remoteShots = [];
  const projectiles = [];
  let bot = null; // Bot-Spieler: füllt die Lücke, solange weniger als 2 echte Spieler da sind
  let localPlayer = null;
  let gameState = 'lobby';
  let lastFrame = performance.now();
  let elapsed = 0;
  let lastStateSent = 0;
  let lastInput = { x: 0, z: 0, yaw: 0, sprint: false };
  // --- Sound in der Mondlandschaft / im Multiplayer ---------------------------
  // GC.Sound (Models/js/effects.js) ist ein kleiner WebAudio-Synthesizer. Der
  // AudioContext startet gesperrt und braucht eine Nutzergeste -> bei jeder
  // Geste wecken (siehe Listener bei der Eingabe) und vor jedem Klang sicherstellen.
  function sfx(kind, volume) {
    if (!kind || !window.GC || !GC.Sound || !GC.Sound.play) return false;
    try { GC.Sound.play(kind, volume); return true; } catch (_) { return false; }
  }
  function sfxUnlock() {
    if (window.GC && GC.Sound && GC.Sound.unlock) { try { GC.Sound.unlock(); } catch (_) { /* Audio ist optional */ } }
  }
  // Schuss-Soundart einer Schuss-Definition (WEAPON_SHOTS / GC.chars[*].shot).
  const SHOT_SOUND_BY_TYPE = { wasp: 'wasp', scatter: 'scatter', rail: 'rail', bolt: 'bolt', takt: 'takt', arc: 'arc', comet: 'comet', sonic: 'bell', ember: 'ember' };
  function shotSound(shot) {
    if (!shot) return null;
    if (shot.sound) return shot.sound;
    return SHOT_SOUND_BY_TYPE[shot.type] || null;
  }
  // Lautstärke nach Entfernung: nah = voll, weit = leise, ab maxDist unhörbar.
  function shotGain(fromPos, refPos, maxDist, minGain) {
    if (!fromPos || !refPos) return 0.9;
    const d = fromPos.distanceTo(refPos);
    const md = maxDist || 55;
    const k = Math.max(0, 1 - d / md);
    return k <= 0 ? 0 : Math.max(minGain == null ? 0.18 : minGain, k);
  }
  let toastTimer = null;
  let score = 0;
  let kills = 0;
  let deaths = 0;
  // Munition: festes Magazin je Waffe (js/weapons.js, Standard 12–20). Ist das
  // Magazin leer, wird automatisch nachgeladen (Reload-Delay, 2 s); während des
  // Nachladens ist kein Schießen möglich, danach ist das Magazin wieder voll.
  // Die Reserve ist unendlich (HUD zeigt ∞).
  const WCFG = window.NULLSPUR_WEAPONS || { magSize: function () { return 20; }, reloadMs: 2000, defaultMag: 20 };
  let magSize = WCFG.magSize(selectedWeapon);
  let mag = magSize;
  let reloading = false;
  let reloadT = 0;
  let ammo = mag; // wird von Schuss/Update mitgeführt (Debug-Getter unten)

  function startReload() {
    if (reloading) return;
    reloading = true;
    reloadT = (WCFG.reloadMs || 2000) / 1000;
  }

  function toast(text) {
    const el = $('toast');
    el.textContent = text;
    el.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { el.classList.remove('show'); }, 2800);
  }

  function setNetStatus(state) {
    const el = $('netStatus');
    el.classList.toggle('offline', state.status !== 'connected');
    // state.detail stammt aus Multiplayer/js/network.js (Netzwerktexte, dort nicht
    // lokalisiert); der Fallback hier kommt aus der i18n.
    el.querySelector('span').textContent = state.detail || t('mp.status.' + state.status, null, state.status);
    if (state.status === 'error' || state.status === 'reconnecting') toast(state.detail || t('env.net.interrupted', null, 'Verbindung unterbrochen'));
  }

  network.on('status', setNetStatus);
  network.on('ping', function (ping) { $('pingText').textContent = ping + ' ms'; });
  network.on('disconnect', function () { if (gameState === 'playing') toast(t('mp.status.reconnecting', null, 'Verbindung unterbrochen – versuche erneut …')); });
  network.on('error', function (error) { console.warn('[Multiplayer]', error && error.message ? error.message : error); });

  function nameOf(player) { return String(player.name || t('mp.defaultName', null, 'Arena-Läufer')).slice(0, 24); }
  // Anzeige-Name des Charakters (GC.chars); der Schussname wird über chars.<id>.shot lokalisiert.
  function displayChar(player) { return window.GC.chars[player.charId] ? window.GC.chars[player.charId].name : player.charId; }
  function shotName(shot, charId) {
    const key = (charId && CHAR_IDS.indexOf(charId) >= 0) ? charId : null;
    return key ? t('chars.' + key + '.shot', null, shot ? shot.name : '') : (shot ? shot.name : '');
  }

  function createFighter(player, isLocal) {
    const holder = new T.Group();
    scene.add(holder);
    let model = null;
    try { model = window.GC.chars[player.charId].build(T, holder); }
    catch (error) {
      console.error('Charakter konnte nicht gebaut werden:', error);
      const box = new T.Mesh(new T.BoxGeometry(0.6, 1.8, 0.4), new T.MeshStandardMaterial({ color: 0x1f6a72 }));
      box.position.y = 0.9;
      holder.add(box);
      model = { height: 1.8, centerY: 0.9, muzzle: null, update: function () {} };
    }
    if (model.muzzle) model.muzzle.visible = false;
    if (window.GCOptimize) {
      try {
        const saved = window.GCOptimize.optimizeCharacter(T, model, holder);
        if (saved) console.info('[Opt] Charakter-Draw-Calls gespart:', saved);
      } catch (error) { console.warn('[Opt] Optimierung fehlgeschlagen:', error); }
    }
    if (window.GCNoise) { try { GCNoise.applyArmorNormals(T, holder); } catch (error) { console.warn('[Tex] Normal-Maps fehlgeschlagen:', error); } }
    // Gewählte Waffe als eigenes 3D-Modell an die Waffengruppe hängen
    if (window.NULLSPUR_WEAPON_MODELS) {
      const wname = (isLocal && selectedWeapon) ? selectedWeapon : (player.weapon || null);
      if (wname) {
        try { window.NULLSPUR_WEAPON_MODELS.apply(T, model, wname); }
        catch (error) { console.warn('[Waffenmodell] Anhängen fehlgeschlagen:', error); }
      }
    }
    const stats = CLASS_STATS[player.charId] || CLASS_STATS.vanta;
    const fighter = {
      id: player.id, name: player.name, charId: player.charId, holder: holder, model: model,
      isLocal: !!isLocal, pos: new T.Vector3(), targetPos: new T.Vector3(),
      yaw: 0, targetYaw: 0, vy: 0, onGround: true, alive: true,
      jumpState: window.NullspurJump ? window.NullspurJump.createState() : null, boostJumps: 0,
      health: stats.health, maxHealth: stats.health, shield: stats.shield, maxShield: stats.shield,
      speed: stats.speed, damage: stats.damage, fireCooldown: 0, invuln: 1,
      dodgeTimer: 0, dodgeCooldown: 0, dodgeDir: new T.Vector3(), score: 0, kills: 0, deaths: 0,
      lastStateAt: 0, lastMove: 0,
      // Schuss-Definition: gewählte Waffe (Hauptmenü) überschreibt den Charakter-Standard.
      // Remote-Spieler nutzen ihre eigene Auswahl, falls in player.weapon übermittelt.
      weaponName: null,
      get shot() {
        const charDef = window.GC.chars[this.charId];
        const base = (charDef && charDef.shot) || { name: 'Wespenstich', type: 'bolt', color: 0x7ffcf0, cd: 0.3, life: 0.9, speed: 48 };
        if (this.weaponName && WEAPON_SHOTS[this.weaponName]) return WEAPON_SHOTS[this.weaponName];
        return base;
      }
    };
    // Waffe aus der Player-Identität (lobby.current.players[id].weapon)
    // oder aus dem State-Update. Lokaler Spieler: aus dem Menü/loadout.
    if (isLocal && selectedWeapon) fighter.weaponName = selectedWeapon;
    else if (player.weapon && WEAPON_SHOTS[player.weapon]) fighter.weaponName = player.weapon;
    // Name mit Charakter-Info für die Lobby-Anzeige
    fighter.displayName = player.name + ' · ' + displayChar(player);
    fighter.spawn = function (x, z, yaw) {
      fighter.pos.set(x, world.heightAt(x, z), z);
      fighter.targetPos.copy(fighter.pos);
      fighter.yaw = fighter.targetYaw = yaw || 0;
      fighter.vy = 0;
      fighter.onGround = true;
      if (window.NullspurJump) window.NullspurJump.reset(fighter.jumpState);
      fighter.boostJumps = 0;
      fighter.alive = true;
      fighter.health = fighter.maxHealth;
      fighter.shield = fighter.maxShield;
      fighter.invuln = 1;
      fighter.holder.visible = true;
      fighter.holder.position.copy(fighter.pos);
    };
    fighter.takeDamage = function (amount, attackerId) {
      if (!fighter.alive || fighter.invuln > 0 || gameState !== 'playing') return false;
      let remaining = amount;
      if (fighter.shield > 0) {
        const absorbed = Math.min(fighter.shield, remaining);
        fighter.shield -= absorbed;
        remaining -= absorbed;
      }
      fighter.health = Math.max(0, fighter.health - remaining);
      // Treffer-Feedback: kleine rote Blutwolke an der Brust – rein lokal (Schütze beim
      // vorhergesagten Treffer, Getroffener beim 'hit'-Event), kein Sync nötig.
      if (window.GC && GC.FX && GC.FX.blood) GC.FX.blood(fighter.pos.x, fighter.pos.y + 1.15, fighter.pos.z);
      if (fighter.isLocal) {
        updateVitals();
        showHitmarker(true);
        sfx('hurt', 0.9); // eigener Treffer hörbar
        // Schadens-Vignette + Richtungsbogen wie in der Arena (hud-interface.js).
        if (hudUI && localPlayer) {
          let ang = null;
          const attacker = attackerId === localPlayer.id ? localPlayer
            : (attackerId === BOT_ID ? bot : remotePlayers.get(attackerId));
          if (attacker && attacker.pos) {
            // Winkel des Angreifers relativ zur Blickrichtung des lokalen Spielers.
            ang = (Math.atan2(attacker.pos.x - localPlayer.pos.x, attacker.pos.z - localPlayer.pos.z) - localPlayer.yaw) * 180 / Math.PI;
          }
          hudUI.damage(amount, ang);
        }
      }
      if (fighter.health <= 0) {
        fighter.alive = false;
        fighter.deaths++;
        fighter.holder.visible = false;
        // CTF: Wird der Flaggen-Träger abgeschossen, bleibt die Flagge an der
        // Stelle liegen, wo er getroffen wurde (Drop), und ist wieder aufnehmbar.
        if (ctfState.active) dropFlagFor(fighter.id);
        if (fighter.isLocal) {
          deaths++;
          if (ctfState.active) {
            // CTF-Tod: 60 s Zuschauen (Spectator) – die Kamera bleibt am Ort des
            // Todes, danach erst der Respawn. Toast meldet die Wartezeit.
            // Spectator-Start = Spielzeit + 60 s (Referenz startedAt, TDZ-sicher).
            ctfState.spectateUntil = ctfState.startedAt + CTF_SPECTATE_S;
            toast(t('env.death.spectator', null, 'Ausgeschaltet. Spectator 60 s — Respawn danach.'));
            if (hudUI) {
              const attacker = attackerId && attackerId !== localPlayer.id ? (attackerId === BOT_ID ? bot : remotePlayers.get(attackerId)) : null;
              const weapon = attacker ? shotName(attacker.shot, attacker.charId) : shotName(window.GC.chars[fighter.charId] ? window.GC.chars[fighter.charId].shot : null, fighter.charId);
              hudUI.addKillFeedEntry(attacker ? attacker.name : t('env.killfeed.unknown', null, 'Unbekannt'), nameOf(fighter), weapon, false);
            }
            setTimeout(function () {
              if (!fighter.alive && gameState === 'playing' && ctfState.spectateUntil <= elapsed) respawnLocal();
            }, (CTF_SPECTATE_S + 1) * 1000);
          } else {
            toast(t('env.death.respawn4s', null, 'Ausgeschaltet. Respawn in 4 s.'));
            if (hudUI) {
              const attacker = attackerId && attackerId !== localPlayer.id ? (attackerId === BOT_ID ? bot : remotePlayers.get(attackerId)) : null;
              const weapon = attacker ? shotName(attacker.shot, attacker.charId) : shotName(window.GC.chars[fighter.charId] ? window.GC.chars[fighter.charId].shot : null, fighter.charId);
              hudUI.addKillFeedEntry(attacker ? attacker.name : t('env.killfeed.unknown', null, 'Unbekannt'), nameOf(fighter), weapon, false);
            }
            setTimeout(function () {
              if (!fighter.alive && gameState === 'playing') respawnLocal();
            }, 4000);
          }
        }
        if (attackerId && attackerId !== fighter.id) {
          const attacker = attackerId === localPlayer.id ? localPlayer : (attackerId === BOT_ID ? bot : remotePlayers.get(attackerId));
          if (attacker) attacker.kills++;
          if (attackerId === localPlayer.id) {
            kills++;
            score += 100;
            const scoreEl = $('score-text');
            if (scoreEl) scoreEl.textContent = score;
            toast(t('env.killfeed.eliminated', { name: fighter.name }, 'Eliminiert: ' + fighter.name));
            sfx('bell', 0.7); // Bestätigungsklang für den Abschuss
            if (hudUI) {
              hudUI.addKillFeedEntry(nameOf(localPlayer), nameOf(fighter), shotName(localPlayer.shot, localPlayer.charId), true);
            }
          }
        }
      }
      return true;
    };
    return fighter;
  }

  function spawnLocal() {
    if (localPlayer) { scene.remove(localPlayer.holder); localPlayer = null; }
    if (vehicle) { vehicle = null; setPrompt(''); } // Respawn löst das Fahrzeug, der Rover bleibt stehen
    climb = null;
    let x, z, yaw;
    if (world.spawns && world.spawns.length) {
      // Karte-spawns (Glutwerk: Startkammern West/Ost; Mond: Kreis-Listen) wählen.
      const sp = world.spawns[Math.floor(Math.random() * world.spawns.length)];
      x = sp.x; z = sp.z; yaw = sp.yaw || 0;
    } else {
      const angle = Math.random() * Math.PI * 2;
      const radius = 5 + Math.random() * 9;
      x = Math.sin(angle) * radius; z = Math.cos(angle) * radius; yaw = angle + Math.PI;
    }
    localPlayer = createFighter({ id: network.clientId, name: lobby.name, charId: lobby.charId }, true);
    localPlayer.spawn(x, z, yaw);
    input.yaw = localPlayer.yaw;
    input.pitch = 0.12;
    // Respawn: Magazin wieder voll, kein Nachladen läuft.
    mag = magSize;
    ammo = mag;
    reloading = false;
    reloadT = 0;
    updateVitals();
    updateWeapon();
  }

  function respawnLocal() {
    if (!localPlayer) return;
    spawnLocal();
    lobby.sendState(snapshot());
  }

  function updateVitals() {
    if (!localPlayer) return;
    if (hudUI) {
      hudUI.setHealth(localPlayer.health, localPlayer.maxHealth, Math.ceil(localPlayer.health) + ' / ' + localPlayer.maxHealth);
      hudUI.setShield(localPlayer.shield, localPlayer.maxShield, Math.ceil(localPlayer.shield) + ' / ' + localPlayer.maxShield);
    }
  }

  function updateWeapon() {
    if (!localPlayer) return;
    const shot = localPlayer.shot;
    // Waffenname: gleiche Key-Zuordnung wie Spiel/js/hero-select.js (weapon.<key>.label);
    // ohne ausgewählte Waffe gilt der Schussname des Charakters (chars.<id>.shot).
    const wkey = localPlayer.weaponName && WEAPON_I18N_KEYS[localPlayer.weaponName]
      ? WEAPON_I18N_KEYS[localPlayer.weaponName] : null;
    const wname = wkey ? t('weapon.' + wkey + '.label', null, shot.name) : shotName(shot, localPlayer.charId);
    if (hudUI) hudUI.setWeapon(wname);
    else $('weapon-text').textContent = wname;
    // Munitionsanzeige: Magazinstand / unendliche Reserve; Nachladen sichtbar.
    const ammoEl = $('ammoText');
    if (ammoEl) ammoEl.textContent = reloading ? t('hud.reloading', null, 'Nachladen') : (mag + ' / ∞');
  }

  function showHitmarker(hit) {
    if (hudUI) { hudUI.showHitmarker(!!hit); return; }
    const marker = $('hitmarker');
    if (!marker) return;
    marker.style.background = hit ? 'rgba(255,106,61,.12)' : 'transparent';
    marker.classList.remove('show');
    void marker.offsetWidth;
    marker.classList.add('show');
  }

  function updatePlayerList() {
    const players = lobby.current ? Object.values(lobby.current.players) : [];
    const youSuffix = ' (' + t('hud.you', null, 'DU') + ')';
    $('playerList').innerHTML = players.map(function (player) {
      const isSelf = player.id === network.clientId;
      const charName = displayChar(player);
      return '<div class="playerRow' + (isSelf ? ' self' : '') + '">' +
        '<span>' + escapeHtml(player.name) + (isSelf ? youSuffix : '') + '</span>' +
        '<b>' + escapeHtml(charName) + '</b></div>';
    }).join('');
    $('lobbyLabel').textContent = lobby.current ? t('env.lobby.label', { code: lobby.current.code, count: players.length }, 'LOBBY ' + lobby.current.code + ' · ' + players.length + ' SPIELER') : t('env.lobby.solo', null, 'SOLO / ÜBUNG');
    renderOverlayPlayers(players);
  }

  // Scoreboard-Inhalt (Tab halten): Zeilen aus den Lobby-Spielern, eigene Werte
  // (Kills/Tode/Punkte) werden lokal mitgeführt; im Solo gibt es nur die eigene
  // Zeile. renderScoreboard cachept nach Signatur, Mehrfachaufrufe sind billig.
  function renderScoreboardUI() {
    if (!hudUI) return;
    const players = lobby.current ? Object.values(lobby.current.players) : [];
    const youSuffix = ' (' + t('hud.you', null, 'DU') + ')';
    const rows = players.map(function (player) {
      const isSelf = player.id === network.clientId;
      return {
        name: nameOf(player) + (isSelf ? youSuffix : ''),
        kills: isSelf ? kills : 0,
        deaths: isSelf ? deaths : 0,
        score: isSelf ? score : 0,
        me: isSelf
      };
    });
    if (!rows.length && localPlayer) {
      rows.push({ name: nameOf(localPlayer) + youSuffix, kills: kills, deaths: deaths, score: score, me: true });
    }
    const timeRows = [
      { name: t('env.sb.missionTime', null, 'Missionszeit'), value: window.HudInterface.formatTime(elapsed), status: frozenMatch() ? t('sb.time.paused', null, 'pausiert') : t('sb.time.running', null, 'läuft'), me: true },
      { name: t('hud.ammo', null, 'Munition'), value: mag + ' / ∞', status: reloading ? t('hud.reloading', null, 'Nachladen') : t('sb.time.ready', null, 'bereit') }
    ];
    if (MP_ENABLED) {
      if (mpMatch.phase === 'intermission') {
        timeRows.push({ name: t('env.sb.roundOver', { round: mpMatch.round }, 'Runde ' + mpMatch.round + ' beendet'), value: mpFormatTime(MP_INTERMISSION_S - Math.max(0, mpMatch.intermissionLeft)) + ' ' + t('env.sb.pauseShort', null, 'Pause'), status: t('env.sb.scenePaused', null, 'Szene pausiert') });
        timeRows.push({ name: t('env.sb.nextLevel', null, 'Nächstes Level in'), value: mpFormatTime(Math.max(0, mpMatch.intermissionLeft)), status: t('env.sb.thenMapChange', null, 'danach Kartenchwechsel'), me: true });
      } else {
        timeRows.push({ name: t('env.sb.roundN', { round: Math.max(1, mpMatch.round) }, 'Runde ' + Math.max(1, mpMatch.round)), value: mpFormatTime(Math.max(0, mpMatch.timeLeft)), status: mpMatch.phase === 'playing' ? t('sb.time.running', null, 'läuft') : t('env.sb.waitingJoin', null, 'wartet auf Einstieg'), me: true });
      }
    }
    hudUI.renderScoreboard({
      title: 'VOIDGL.ITCH.io · ' + mapName(),
      rows: rows,
      timeRows: timeRows
    });
  }

  function escapeHtml(value) {
    return String(value).replace(/[&<>"']/g, function (char) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[char]; });
  }

  function renderOverlayPlayers(players) {
    const youSuffix = ' (' + t('hud.you', null, 'DU') + ')';
    $('overlayPlayers').innerHTML = players.map(function (player) {
      const isSelf = player.id === network.clientId;
      const charName = displayChar(player);
      return '<div class="overlayPlayer' + (isSelf ? ' self' : '') + '">' +
        '<span>' + escapeHtml(player.name) + (isSelf ? youSuffix : '') + '</span>' +
        '<b>' + escapeHtml(charName) + '</b></div>';
    }).join('');
  }

  lobby.on('change', function () { updatePlayerList(); syncRemotePlayers(); ensureBot(); });
  lobby.on('players', function () { updatePlayerList(); syncRemotePlayers(); ensureBot(); });
  lobby.on('joined', function () {
    updatePlayerList();
    syncRemotePlayers();
    ensureBot();
    if (gameState === 'lobby') showLobby();
    if (lobby.current) toast(t('env.lobby.joined', { code: lobby.current.code }, 'Lobby ' + lobby.current.code + ' beigetreten'));
  });
  lobby.on('notfound', function (info) {
    if (gameState === 'lobby') showLobby();
    toast(t('env.lobby.notFoundSolo', { code: info.code }, 'Lobby ' + info.code + ' nicht gefunden – Solo/Übung.'));
  });
  lobby.on('event', function (event) {
    // Eigene Ereignisse kommen über das Broker-Echo zurück; nicht doppelt anwenden.
    if (!event || event.senderId === network.clientId) return;
    if (event.kind === 'shot') showRemoteShot(event);
    if (event.kind === 'hit') {
      const target = event.targetId === network.clientId ? localPlayer : remotePlayers.get(event.targetId);
      if (target && target.takeDamage) target.takeDamage(event.damage, event.attackerId);
      if (event.attackerId === network.clientId && target && target.isLocal === false) {
        showHitmarker(true);
        target.health = Math.max(0, target.health - event.damage);
      }
    }
    if (event.kind === 'leave') {
      const remote = remotePlayers.get(event.clientId);
      if (remote) { scene.remove(remote.holder); remotePlayers.delete(event.clientId); }
      updatePlayerList();
    }
    // CTF-Ereignisse aus dem Netzwerk anwenden (take/drop/return/point).
    if (event.kind && event.kind.indexOf('ctf-') === 0) applyCtfEvent(event);
  });
  lobby.on('state', function (message) {
    if (message.senderId === network.clientId) return;
    let remote = remotePlayers.get(message.senderId);
    // charId aus der State-Nachricht: wenn sich der Charakter geändert hat,
    // die Remote-Figur neu aufbauen (anderes Modell).
    const stateChar = message.state && message.state.charId;
    if (remote && stateChar && CHAR_IDS.indexOf(stateChar) >= 0 && remote.charId !== stateChar) {
      scene.remove(remote.holder);
      remotePlayers.delete(message.senderId);
      remote = null;
    }
    if (!remote) {
      const player = lobby.current && lobby.current.players[message.senderId];
      if (!player) return;
      // State-charId hat Vorrang vor der Lobby-Registry (frischere Information).
      const charId = (stateChar && CHAR_IDS.indexOf(stateChar) >= 0) ? stateChar : player.charId;
      const playerWithState = Object.assign({}, player, { charId: charId, weapon: message.state && message.state.weapon });
      remote = createFighter(playerWithState, false);
      remote.spawn(message.state.x, message.state.z, message.state.yaw);
      remotePlayers.set(message.senderId, remote);
    }
    remote.targetPos.set(message.state.x, message.state.y, message.state.z);
    remote.targetYaw = message.state.yaw;
    remote.health = message.state.health;
    remote.shield = message.state.shield;
    remote.alive = message.state.alive;
    remote.holder.visible = remote.alive;
    remote.score = message.state.score || 0;
    // CTF: Team + Flaggen-Zustand des Remotes mitnehmen (HUD/Scoreboard/Tests).
    if (message.state.team) remote.team = message.state.team;
    if (message.state.ctf) remote.ctf = message.state.ctf;
    remote.lastStateAt = performance.now();
  });

  function syncRemotePlayers() {
    if (!lobby.current) return;
    const ids = Object.keys(lobby.current.players);
    remotePlayers.forEach(function (remote, id) {
      if (ids.indexOf(id) < 0) { scene.remove(remote.holder); remotePlayers.delete(id); }
    });
    ids.forEach(function (id) {
      if (id === network.clientId || remotePlayers.has(id)) return;
      const player = lobby.current.players[id];
      if (!player) return;
      const remote = createFighter(player, false);
      if (world.spawns && world.spawns.length) {
        const sp = world.spawns[Math.floor(Math.random() * world.spawns.length)];
        remote.spawn(sp.x, sp.z, sp.yaw || 0);
      } else {
        const angle = Math.random() * Math.PI * 2;
        remote.spawn(Math.sin(angle) * 8, Math.cos(angle) * 8, angle);
      }
      remotePlayers.set(id, remote);
    });
  }

  // --- Bot-Spieler (Trainingspartner) ------------------------------------------
  // Solange weniger als 2 ECHTE Spieler im Spiel sind (Solo oder genau 1 Spieler,
  // ob ohne oder mit Lobby), spielt ein Bot mit: läuft herum, schießt auf den
  // lokalen Spieler, hält sich an Karten-Spawns und Kollision. Sobald 2 oder mehr
  // echte Spieler da sind, verschwindet er wieder (removeBot); fallen sie unter 2,
  // kommt er zurück (addBot). Der Bot ist rein lokal (kein Broker-Sync): andere
  // Clients sehen ihn nicht, er ist ein einfacher lokaler Mitspieler.
  const BOT_ID = 'bot-trainer';

  function botCharId() {
    // Neuen Charakter nehmen, damit Bot und lokaler Spieler unterschiedlich aussehen.
    const others = CHAR_IDS.filter(function (id) { return id !== initialChar; });
    return others[Math.floor(Math.random() * others.length)] || CHAR_IDS[0];
  }

  function spawnBot() {
    const charId = botCharId();
    bot = createFighter({ id: BOT_ID, name: t('env.bot.name', null, 'Bot · Trainer'), charId: charId, weapon: null }, false);
    // Karten-Spawns (Glutwerk/Wüste: Startkammern) oder Zufallsring wie spawnLocal.
    let x, z, yaw;
    if (world.spawns && world.spawns.length) {
      const sp = world.spawns[Math.floor(Math.random() * world.spawns.length)];
      x = sp.x; z = sp.z; yaw = sp.yaw || 0;
    } else {
      const angle = Math.random() * Math.PI * 2;
      const radius = 5 + Math.random() * 9;
      x = Math.sin(angle) * radius; z = Math.cos(angle) * radius; yaw = angle + Math.PI;
    }
    bot.spawn(x, z, yaw);
    bot.botState = newBotBrain();
    scene.add(bot.holder);
  }

  function removeBot() {
    if (!bot) return;
    scene.remove(bot.holder);
    bot = null;
  }

  // Echte Spielerzahl (Solo zählt als 0; ein Lobby-Eintrag ist ein echter Spieler).
  function realPlayerCount() {
    if (!lobby.current) return 0;
    return Object.keys(lobby.current.players).length;
  }

  function ensureBot() {
    const shouldHaveBot = realPlayerCount() < 2;
    if (shouldHaveBot && !bot && gameState === 'playing' && localPlayer) spawnBot();
    else if (!shouldHaveBot && bot) removeBot();
  }

  // Bot-Treffer auf den lokalen Spieler (Bot ist kein Broker-Client, kein 'hit'-Event):
  // Schaden direkt an takeDamage, Respawn nach 4 s an einem Karten-Spawn. In CTF
  // gilt für den Bot ebenfalls der 60-s-Spectator (Zuschauen vor dem Wiedereinstieg).
  function botTakeDamage(amount, attackerId) {
    if (!bot || !bot.alive) return;
    bot.takeDamage(amount, attackerId);
    if (!bot.alive && gameState === 'playing') {
      setTimeout(function () {
        if (!bot || bot.alive || gameState !== 'playing') return;
        let x, z, yaw;
        if (world.spawns && world.spawns.length) {
          const sp = world.spawns[Math.floor(Math.random() * world.spawns.length)];
          x = sp.x; z = sp.z; yaw = sp.yaw || 0;
        } else {
          const angle = Math.random() * Math.PI * 2;
          x = Math.sin(angle) * 8; z = Math.cos(angle) * 8; yaw = angle;
        }
        bot.spawn(x, z, yaw);
      }, ctfState.active ? (CTF_SPECTATE_S + 1) * 1000 : 4000);
    }
  }

  // Bot-Bewegung + Schießen: läuft auf den Spieler zu und umkreist ihn dann in
  // ähnlichem Abstand (Zielring ~4–7 m) wild – häufig wechselnde Laufrichtung,
  // wechselnder Radius, Zickzack, Sprünge und Schüsse auf den Gegner. Kollision/
  // Gelände wie updateLocal (resolveMove + supportAt), Kartengrenze und Solids
  // werden über die bestehenden Helfer beachtet.
  function newBotBrain() {
    return {
      orbitDir: Math.random() < 0.5 ? 1 : -1, // +1 / -1 = Richtung um den Spieler
      orbitRadius: 4.2 + Math.random() * 2.4, // Zielabstand 4,2–6,6 m
      flipIn: 0.45 + Math.random() * 0.9,     // Richtungswechsel alle ~0,45–1,35 s
      radiusIn: 0.8 + Math.random() * 1.5,
      jumpIn: 0.3 + Math.random() * 0.9,
      zigSeed: Math.random() * Math.PI * 2,
      stuckT: 0,
      jumps: 0,
      flips: 0,
      orbitTime: 0
    };
  }

  function updateBot(dt) {
    if (!bot || !bot.alive || !localPlayer) return;
    bot.fireCooldown = Math.max(0, bot.fireCooldown - dt);
    bot.invuln = Math.max(0, bot.invuln - dt);
    const bs = bot.botState || (bot.botState = newBotBrain());
    const dx = localPlayer.pos.x - bot.pos.x;
    const dz = localPlayer.pos.z - bot.pos.z;
    const dist = Math.hypot(dx, dz) || 1;
    const nx = dx / dist, nz = dz / dist; // Einheitsvektor Bot -> Spieler
    // Wildes Umkreisen: Laufrichtung und Zielabstand wechseln ständig.
    bs.flipIn -= dt;
    if (bs.flipIn <= 0) {
      bs.orbitDir = -bs.orbitDir;
      bs.flipIn = 0.45 + Math.random() * 0.9;
      bs.flips++;
    }
    bs.radiusIn -= dt;
    if (bs.radiusIn <= 0) {
      bs.orbitRadius = 4.0 + Math.random() * 2.8;
      bs.radiusIn = 0.8 + Math.random() * 1.5;
    }
    const tx = -nz * bs.orbitDir, tz = nx * bs.orbitDir; // Tangente um den Spieler
    // Radial: weit draußen zügig hinlaufen, zu nah zurück, im Ring sanft korrigieren.
    const gap = dist - bs.orbitRadius;
    const radial = gap > 0 ? Math.min(1, gap / 3.5) : Math.max(-1, gap / 2.2);
    // Tangential: im Ring voll um den Gegner herum, beim Anlaufen nur leicht bogenförmig.
    const orbitK = Math.min(1, Math.max(0.15, 1 - Math.max(0, dist - bs.orbitRadius - 2.5) / 8));
    // Zickzack-Schub (wild), wechselt weich mit der Zeit.
    const zig = Math.sin(elapsed * 7.3 + bs.zigSeed) * 0.35;
    let wishX = nx * radial + tx * (orbitK + zig);
    let wishZ = nz * radial + tz * (orbitK + zig);
    const wl = Math.hypot(wishX, wishZ) || 1;
    wishX /= wl; wishZ /= wl;
    const inRing = Math.abs(gap) < 1.5;
    if (inRing) bs.orbitTime += dt;
    const speed = (gap > 4 ? 8.4 : 11.4) * bot.speed; // im Ring flotter als beim Anlaufen
    let moveDX = wishX * speed * dt, moveDZ = wishZ * speed * dt;
    // Kartengrenze wie updateLocal (Kreis radial, Rechteck achsenweise).
    const stepFromX = bot.pos.x, stepFromZ = bot.pos.z;
    const wishXPos = stepFromX + moveDX, wishZPos = stepFromZ + moveDZ;
    if (world.radius) {
      const radialLim = Math.hypot(wishXPos, wishZPos);
      if (radialLim > world.radius) {
        const k = world.radius / radialLim;
        moveDX = wishXPos * k - stepFromX; moveDZ = wishZPos * k - stepFromZ;
      }
    } else {
      const b = world.bounds;
      if (wishXPos < b.minX + 0.5) moveDX = b.minX + 0.5 - stepFromX;
      else if (wishXPos > b.maxX - 0.5) moveDX = b.maxX - 0.5 - stepFromX;
      if (wishZPos < b.minZ + 0.5) moveDZ = b.minZ + 0.5 - stepFromZ;
      else if (wishZPos > b.maxZ - 0.5) moveDZ = b.maxZ - 0.5 - stepFromZ;
    }
    const playerRadius = baseAssets.playerRadius || 0.45;
    const wasGrounded = bot.onGround;
    resolveMove(bot, solids, playerRadius, wasGrounded, moveDX, moveDZ, stepFromX, stepFromZ);
    // Festgefahren (Solid im Weg): sofort Richtung wechseln und abspringen.
    const moved = Math.hypot(bot.pos.x - stepFromX, bot.pos.z - stepFromZ);
    const intended = Math.hypot(moveDX, moveDZ);
    if (intended > 1e-4 && moved < intended * 0.25) {
      bs.stuckT += dt;
      if (bs.stuckT > 0.25) {
        bs.orbitDir = -bs.orbitDir; bs.flipIn = 0.45 + Math.random() * 0.9;
        bs.stuckT = 0; bs.jumpIn = 0; bs.radiusIn = 0;
      }
    } else bs.stuckT = 0;
    // Sprung: im Ring hüpft der Bot immer wieder.
    bs.jumpIn -= dt;
    let wantJump = false;
    if (bs.jumpIn <= 0) {
      bs.jumpIn = 0.5 + Math.random() * 1.2;
      if (wasGrounded && dist < bs.orbitRadius + 10) wantJump = true;
    }
    // Vertikal: Terrain + begehbare Flächen (Stufen/Kante/Landung) wie updateLocal.
    const oldFeet = bot.pos.y;
    if (wasGrounded && wantJump) {
      const support = supportAt(bot.pos.x, bot.pos.z, oldFeet, STEP_UP);
      if (support >= oldFeet - STEP_DOWN) bot.pos.y = support;
      bot.vy = JUMP_SPEED;
      bot.onGround = false;
      if (window.NullspurJump) window.NullspurJump.reset(bot.jumpState);
      bs.jumps++;
    } else if (bot.onGround) {
      const support = supportAt(bot.pos.x, bot.pos.z, oldFeet, STEP_UP);
      if (support >= oldFeet - STEP_DOWN) bot.pos.y = support;
      else { bot.onGround = false; bot.vy = 0; }
    } else {
      const sub = Math.max(1, Math.ceil(dt * 60 - 1e-6));
      const h = dt / sub;
      for (let k = 0; k < sub; k++) {
        const prevY = bot.pos.y;
        bot.vy -= GRAVITY * h;
        bot.pos.y += bot.vy * h;
        if (bot.vy <= 0) {
          const landing = supportAt(bot.pos.x, bot.pos.z, prevY, LEDGE_TOL);
          if (bot.pos.y <= landing) {
            bot.pos.y = landing; bot.vy = 0; bot.onGround = true;
            if (window.NullspurJump) window.NullspurJump.reset(bot.jumpState);
            break;
          }
        }
      }
    }
    // Blick zum Spieler; schießt mit etwas Streuung, wenn er in Reichweite ist.
    bot.targetYaw = Math.atan2(dx, dz);
    bot.yaw = bot.targetYaw;
    bot.holder.position.copy(bot.pos);
    bot.holder.rotation.y = bot.yaw;
    if (bot.model && bot.model.update) {
      try { bot.model.update(dt, elapsed, { ready: bot.fireCooldown > 0 ? 1 : 0.3, recoil: bot.fireCooldown * 2, walk: 0.95, gait: elapsed * 26, air: bot.onGround ? 0 : 1, crouch: 0, land: 0, dir: 1 }); } catch (_) { /* Animation ist optional. */ }
    }
    // Schießen: auf den Spieler (leicht vorgehalten in Laufrichtung), Streuung,
    // nur in ~45 m Reichweite und solange der Spieler lebt.
    if (bot.fireCooldown <= 0 && dist < 45 && localPlayer.alive) {
      const shot = bot.shot;
      bot.fireCooldown = shot.cd * 1.4; // etwas langsamer feuern als der Spieler
      const shotSpeed = shot.speed || 48;
      const lead = Math.min(0.5, dist / Math.max(1, shotSpeed));
      let aimX = localPlayer.pos.x, aimZ = localPlayer.pos.z;
      if (lastInput && (lastInput.x || lastInput.z)) {
        const pSpeed = (lastInput.sprint ? 13.6 : 8.4) * localPlayer.speed;
        aimX += lastInput.x * pSpeed * lead; aimZ += lastInput.z * pSpeed * lead;
      }
      const eye = bot.pos.clone(); eye.y += 1.35;
      const vx = aimX - eye.x, vy = (localPlayer.pos.y + 1.0) - eye.y, vz = aimZ - eye.z;
      const vh = Math.hypot(vx, vz) || 1;
      const vlen = Math.hypot(vx, vy, vz) || 1;
      const spread = 0.06; // leichte Streuung, damit nicht jeder Schuss trifft
      const ang = (Math.random() - 0.5) * spread;
      const c = Math.cos(ang), s = Math.sin(ang);
      const direction = new T.Vector3(
        (vx * c - vz * s) / vh,
        vy / vlen,
        (vx * s + vz * c) / vh
      ).normalize();
      const origin = eye.clone().addScaledVector(direction, 0.65);
      if (window.GC && GC.FX) GC.FX.fire(shot, origin, direction);
      // Bot-Schuss hörbar machen (entfernungsabhängig).
      sfx(shotSound(shot), shotGain(origin, localPlayer.pos, 50, 0.22) * 0.95);
      // Wie beim Spieler: Start am Auge, damit die Mündung nicht durch eine
      // Wand reicht (Schuss quert dann auch die Wand zwischen Bot und Mündung).
      projectiles.push({ ownerId: BOT_ID, pos: eye, from: eye.clone(), dir: direction, speed: shotSpeed, life: shot.life || 1, age: 0, damage: bot.damage });
    }
  }

  function snapshot() {
    if (!localPlayer) return null;
    const snap = {
      x: +localPlayer.pos.x.toFixed(3), y: +localPlayer.pos.y.toFixed(3), z: +localPlayer.pos.z.toFixed(3),
      yaw: +localPlayer.yaw.toFixed(3), health: Math.round(localPlayer.health), shield: Math.round(localPlayer.shield),
      alive: localPlayer.alive, score: score, kills: kills, deaths: deaths,
      charId: localPlayer.charId, weapon: localPlayer.weaponName
    };
    // CTF: Team und Flaggen-Zustand mit dem State-Sync übertragen, damit andere
    // Clients Träger/Flagge-am-Boden-Anzeige konsistent aufbauen können.
    if (ctfState.active) {
      snap.team = ctfState.team;
      snap.ctf = ctfSnapshot();
    }
    return snap;
  }

  // Kompakter CTF-Status für den State-Sync (nur aktive CTF-Karten).
  function ctfSnapshot() {
    const out = { points: {}, flags: {} };
    for (const team in ctfState.flags) {
      const f = ctfState.flags[team];
      out.points[team] = ctfState.points[team] || 0;
      out.flags[team] = { state: f.state, carrierId: f.carrierId, x: f.x, y: f.y, z: f.z };
    }
    return out;
  }

  function fire() {
    if (gameState !== 'playing' || !localPlayer || !localPlayer.alive || localPlayer.fireCooldown > 0) return;
    if (reloading || mag <= 0) return; // Nachladen läuft oder Magazin leer
    if (vehicle) return; // im Fahrzeug/Schiff wird nicht geschossen
    const shot = localPlayer.shot;
    localPlayer.fireCooldown = shot.cd;
    // Schuss verbraucht eine Schuss im Magazin; leer => automatisch nachladen.
    mag--;
    ammo = mag;
    if (mag <= 0) startReload();
    updateWeapon();
    const origin = localPlayer.pos.clone();
    origin.y += 1.35;
    const direction = new T.Vector3(
      Math.sin(input.yaw) * Math.cos(input.pitch),
      -Math.sin(input.pitch),
      Math.cos(input.yaw) * Math.cos(input.pitch)
    ).normalize();
    origin.addScaledVector(direction, 0.65);
    if (window.GC && GC.FX) GC.FX.fire(shot, origin, direction);
    sfx(shotSound(shot), 1); // eigener Schuss: voller Klang (Waffe/Charakter)
    const speed = shot.speed || 48;
    // Projektil startet am Auge (nicht an der Mündung): Der erste Flugabschnitt
    // Auge → vorwärts quert damit auch eine Wand zwischen Spieler und Mündung
    // (dünne Wände < 0,65 m), sonst ginge der Schuss von innen durch die Wand.
    const eye = localPlayer.pos.clone(); eye.y += 1.35;
    projectiles.push({ ownerId: network.clientId, pos: eye, from: eye.clone(), dir: direction, speed: speed, life: shot.life || 1, age: 0, damage: localPlayer.damage });
    lobby.sendEvent({
      kind: 'shot', charId: localPlayer.charId, weapon: localPlayer.weaponName,
      origin: { x: origin.x, y: origin.y, z: origin.z }, dir: { x: direction.x, y: direction.y, z: direction.z }
    });
  }

  function showRemoteShot(event) {
    if (event.senderId === network.clientId || !event.origin || !event.dir) return;
    const def = window.GC.chars[event.charId] || window.GC.chars.vanta;
    const remoteWeapon = event.weapon && WEAPON_SHOTS[event.weapon] ? event.weapon : null;
    const shot = remoteWeapon ? WEAPON_SHOTS[remoteWeapon] : def.shot;
    const origin = new T.Vector3(event.origin.x, event.origin.y, event.origin.z);
    const direction = new T.Vector3(event.dir.x, event.dir.y, event.dir.z).normalize();
    if (window.GC && GC.FX) GC.FX.fire(shot, origin, direction);
    // Schuss des Mitspielers hörbar machen (mit Abstand leiser).
    sfx(shotSound(shot), shotGain(origin, localPlayer && localPlayer.pos, 60, 0.15) * 0.85);
    const speed = shot.speed || 48;
    remoteShots.push({ pos: origin, from: origin.clone(), dir: direction, speed: speed, life: shot.life || 1, age: 0, damage: CLASS_STATS[event.charId] ? CLASS_STATS[event.charId].damage : 18, ownerId: event.senderId });
  }

  // --- Schuss-Kollision: die Solids der Karte als Schusshindernisse -----------
  // Laufen (resolveMove/supportAt) und Schüsse nutzen dieselbe solids-Liste:
  // Wände, Deckungen, Gebäude, Felsen, Kuppeln und Rampen sind dort als Solids
  // hinterlegt (shape box/cyl/ramp/dome/mesh/rail). Die obstacles[]-Kreise sind
  // Rover-Spiegel derselben Objekte und haben keine Höhe — für Schüsse genügen
  // daher die Solids.
  // Schuss-Cache: Typ und Bounding-Radius einmal je Welt berechnen. Solids sind
  // statisch bis auf das Laser-Fenster (enabled) und den Rover (dyn); Position,
  // top und yaw werden deshalb live vom Solid gelesen, der Cache nur statisch.
  const SHOT_BOX = 0, SHOT_CYL = 1, SHOT_RAMP = 2, SHOT_DOME = 3, SHOT_MESH = 4, SHOT_RAIL = 5, SHOT_OTHER = 6;
  let shotSolidCache = { src: null, list: [] };
  function shotSolidList() {
    if (shotSolidCache.src === solids && shotSolidCache.list.length === solids.length) return shotSolidCache.list;
    const list = [];
    for (let i = 0; i < solids.length; i++) {
      const s = solids[i];
      let t = SHOT_OTHER, bound = 0;
      if (s.shape === 'box') { t = SHOT_BOX; bound = Math.hypot(s.hx || 0, s.hz || 0); }
      else if (s.shape === 'cyl') { t = SHOT_CYL; bound = s.r || 0; }
      else if (s.shape === 'ramp') { t = SHOT_RAMP; bound = Math.hypot(s.hx || 0, s.hz || 0); }
      else if (s.shape === 'dome') { t = SHOT_DOME; bound = s.r || 0; }
      else if (s.shape === 'mesh') { t = SHOT_MESH; bound = s.radius != null ? s.radius : (s.blockR || 0); }
      else if (s.shape === 'rail') { t = SHOT_RAIL; bound = s.r || 0; }
      else if (s.hx != null) { t = SHOT_BOX; bound = Math.hypot(s.hx, s.hz || 0); }
      else if (s.r != null) { t = SHOT_CYL; bound = s.r; }
      if (s.far != null && s.far > bound) bound = s.far;
      list.push({ s: s, t: t, bound: bound });
    }
    shotSolidCache = { src: solids, list: list };
    return list;
  }

  // Prüft ein Flugsegment an höchstens 0,5 m langen Abschnitten. So werden
  // auch bei langsamen Frames Gelände und Figuren nicht übersprungen. Schüsse
  // stoppen an allen festen Assets der Karte (Wände, Deckungen, Gebäude, Felsen,
  // Kuppeln, Rampen, Geländer): ein grober Distanzfilter (Bounding-Radius)
  // überspringt ferne Solids, bevor die Detailprüfung läuft. Sprung über eine
  // tiefe Deckung (y über top) fliegt weiter; Schüsse unter der Unterkante
  // (s.bottom, Brückendeck) gehen hindurch.
  function segmentHitsWorld(from, to) {
    const distance = from.distanceTo(to);
    const steps = Math.max(1, Math.ceil(distance / 0.5));
    const list = shotSolidList();
    const meshTopAt = window.MoonTerrain && window.MoonTerrain.meshTopAt;
    for (let step = 1; step <= steps; step++) {
      const t = step / steps;
      const x = from.x + (to.x - from.x) * t;
      const y = from.y + (to.y - from.y) * t;
      const z = from.z + (to.z - from.z) * t;
      // Kartengrenze (Kreis oder Rechteck) und Geländehöhe.
      if (!inBounds(x, z) || y < world.heightAt(x, z) - 0.2) return true;
      for (let i = 0; i < list.length; i++) {
        const e = list[i];
        const s = e.s;
        if (s.enabled === false) continue; // Laser-Fenster: Barriere gerade offen
        const dx = x - s.x, dz = z - s.z;
        const d2 = dx * dx + dz * dz;
        const bnd = e.bound + 0.35; // Kanten-Toleranz (+0.1) plus Schritt-Spiel
        if (d2 > bnd * bnd) continue; // grober Filter: Solid zu weit weg
        switch (e.t) {
          case SHOT_CYL: {
            if (d2 < s.r * s.r && y < (s.top == null ? 1 : s.top) + 0.1) return true;
            break;
          }
          case SHOT_BOX: {
            const c = Math.cos(s.yaw || 0), sn = Math.sin(s.yaw || 0);
            const lx = dx * c - dz * sn, lz = dx * sn + dz * c;
            if (Math.abs(lx) <= s.hx && Math.abs(lz) <= s.hz) {
              // Schüsse unter der Unterkante (Brückendeck) fliegen hindurch.
              if (s.bottom != null && y < s.bottom + 0.1) break;
              if (y < (s.top == null ? Infinity : s.top) + 0.1) return true;
            }
            break;
          }
          case SHOT_RAMP: {
            const c = Math.cos(s.yaw || 0), sn = Math.sin(s.yaw || 0);
            const lx = dx * c - dz * sn, lz = dx * sn + dz * c;
            if (Math.abs(lx) <= s.hx && Math.abs(lz) <= s.hz) {
              if (s.bottom != null && y < s.bottom + 0.1) break;
              const top = s.y0 + (s.slopeX || 0) * lx + (s.slopeZ || 0) * lz;
              if (y < top + 0.1) return true;
            }
            break;
          }
          case SHOT_DOME: {
            if (d2 < s.r * s.r) {
              const surf = s.yc + Math.sqrt(Math.max(0, s.r * s.r - d2));
              if (y < surf + 0.1) return true; // Kuppel schließt den Schuss
            }
            break;
          }
          case SHOT_MESH: {
            // Felsen (Mondlandschaft): echte Facetten-Oberfläche wenn verfügbar,
            // sonst Zylinder-Näherung mit blockR/radius.
            const rr = s.radius != null ? s.radius : (s.blockR || 0);
            const top = meshTopAt ? meshTopAt(s, x, z) : s.top;
            if (d2 < rr * rr && y < (top == null ? Infinity : top) + 0.1) return true;
            break;
          }
          case SHOT_RAIL: {
            if (d2 < s.r * s.r && y >= s.yMin && y <= s.yMax) return true;
            break;
          }
          default: {
            // Unbekanntes/fehlendes shape: nach Feldern raten.
            if (s.hx != null) {
              const c = Math.cos(s.yaw || 0), sn = Math.sin(s.yaw || 0);
              const lx = dx * c - dz * sn, lz = dx * sn + dz * c;
              if (Math.abs(lx) <= s.hx && Math.abs(lz) <= (s.hz || 0)) {
                if (y < (s.top == null ? Infinity : s.top) + 0.1) return true;
              }
            } else if (s.r != null) {
              if (y < (s.top == null ? Infinity : s.top) + 0.1) return true;
            } else if (e.bound > 0 && y < (s.top == null ? Infinity : s.top) + 0.1) {
              return true;
            }
          }
        }
      }
    }
    return false;
  }

  function updateProjectiles(dt) {
    const all = projectiles.concat(remoteShots);
    for (let i = all.length - 1; i >= 0; i--) {
      const shot = all[i];
      shot.age += dt;
      const next = shot.pos.clone().addScaledVector(shot.dir, shot.speed * dt);
      let remove = shot.age >= shot.life || segmentHitsWorld(shot.pos, next);
      const targets = [];
      if (localPlayer && localPlayer.alive) targets.push(localPlayer);
      remotePlayers.forEach(function (remote) { if (remote.alive) targets.push(remote); });
      if (bot && bot.alive) targets.push(bot);
      if (!remove) {
        for (const target of targets) {
          if (target.id === shot.ownerId) continue;
          const center = target.pos.clone(); center.y += 1;
          const segment = next.clone().sub(shot.pos);
          const lengthSq = segment.lengthSq();
          const t = lengthSq ? Math.max(0, Math.min(1, center.clone().sub(shot.pos).dot(segment) / lengthSq)) : 0;
          const closest = shot.pos.clone().addScaledVector(segment, t);
          if (closest.distanceTo(center) < 0.75) {
            // Treffer zählt nur, wenn zwischen Schussstart und Ziel kein Solid
            // liegt (Linie der Sicht): sonst würde durch Wand/Deckung getroffen,
            // obwohl der Projektil-Abschnitt nur knapp daran vorbeikam.
            const losFrom = shot.from || shot.pos;
            if (segmentHitsWorld(losFrom, center)) { remove = true; break; }
            remove = true;
            if (shot.ownerId === BOT_ID) {
              // Bot-Treffer: Der lokale Spieler nimmt Schaden (Bot ist kein Client,
              // also kein Broker-'hit'-Event); andere Ziele trifft der Bot nicht lokal.
              if (target.isLocal) target.takeDamage(shot.damage, BOT_ID);
            } else if (shot.ownerId === network.clientId) {
              if (target === bot) {
                // Spieler-Schuss trifft den Bot: Schaden direkt an den Bot.
                botTakeDamage(shot.damage, localPlayer ? localPlayer.id : network.clientId);
                showHitmarker(true);
                sfx('hit', 0.9);
              } else if (!target.isLocal) {
                // Schütze ist autoritativ: Treffer einmal melden und lokal vormerken.
                lobby.sendEvent({ kind: 'hit', targetId: target.id, attackerId: network.clientId, damage: shot.damage });
                target.takeDamage(shot.damage, shot.ownerId);
                showHitmarker(true);
                sfx('hit', 0.9);
              }
            }
            // Fremde Schüsse richten beim Getroffenen keinen lokalen Schaden an;
            // der Schaden kommt genau einmal über das 'hit'-Event des Schützen an.
            break;
          }
        }
      }
      if (remove) {
        const index = projectiles.indexOf(shot);
        if (index >= 0) projectiles.splice(index, 1);
        const remoteIndex = remoteShots.indexOf(shot);
        if (remoteIndex >= 0) remoteShots.splice(remoteIndex, 1);
      } else shot.pos.copy(next);
    }
  }

  // --- Bewegung zu Fuß: begehbare Objekte, Stufen, Kanten, Doppelsprung, Leiter ---
  // Werte wie in der Arena (SPECONFIG.player): Sprung 7,2 m/s, Schwerkraft 22 m/s².
  const JUMP_SPEED = 7.2;
  const GRAVITY = 22;
  const STEP_UP = 0.5;      // Stufe, die beim Laufen automatisch genommen wird
  const STEP_DOWN = 0.35;   // Absatz, bei dem der Bodenkontakt erhalten bleibt
  const LEDGE_TOL = 0.25;   // Landekante: so knapp unter der Oberkante wird noch gelandet
  // Solids mit optionaler Unterkante (s.bottom, z. B. die Brückendecks im
  // Scherbenhof) blockieren nur, solange der Körper die Unterseite erreicht:
  // Wer mit y + UNDER_CLEARANCE unter s.bottom steht, läuft darunter hindurch.
  // 1,6 m lässt den normalen Sprung (Scheitel 1,18 m) unter einer 2,85 m
  // hohen Unterführung frei; andere Karten setzen kein s.bottom.
  const UNDER_CLEARANCE = 1.6;
  const CLIMB_SPEED = 3.4;  // Leiter-Aufstieg (m/s)
  const PHYS_DT = 1 / 60;   // fester Teilschritt für die Schwerkraft (wie Arena)
  let climb = null;         // aktiver Leiter-Aufstieg: { ladder }

  // Solid in lokale Gruppenkoordinaten (Drehung um Y, wie THREE.rotation.y)
  function solidLocal(s, x, z) {
    const c = Math.cos(s.yaw || 0), sn = Math.sin(s.yaw || 0);
    const dx = x - s.x, dz = z - s.z;
    return [dx * c - dz * sn, dx * sn + dz * c];
  }

  // Oberfläche eines Solids an (x,z) – null, wenn (x,z) nicht auf der begehbaren
  // Fläche liegt. Felsen liefern ihre echte (facettierte) Steinoberfläche.
  function surfaceAt(s, x, z) {
    if (s.walk === false) return null;
    switch (s.shape) {
      case 'cyl': {
        const rr = s.walkR != null ? s.walkR : s.r;
        if (!(rr > 0)) return null;
        const dx = x - s.x, dz = z - s.z;
        return (dx * dx + dz * dz <= rr * rr) ? s.top : null;
      }
      case 'box': {
        const l = solidLocal(s, x, z);
        return (Math.abs(l[0]) <= s.hx && Math.abs(l[1]) <= s.hz) ? s.top : null;
      }
      case 'ramp': {
        const l = solidLocal(s, x, z);
        if (Math.abs(l[0]) > s.hx || Math.abs(l[1]) > s.hz) return null;
        return s.y0 + (s.slopeX || 0) * l[0] + (s.slopeZ || 0) * l[1];
      }
      case 'dome': {
        const dx = x - s.x, dz = z - s.z, d2 = dx * dx + dz * dz;
        if (d2 >= s.r * s.r) return null;
        return s.yc + Math.sqrt(s.r * s.r - d2);
      }
      case 'mesh': {
        const fn = window.MoonTerrain && window.MoonTerrain.meshTopAt;
        return fn ? fn(s, x, z) : null;
      }
      default: return null;
    }
  }

  // Höchste tragende Fläche an (x,z): Terrain plus alle Objektoberflächen, die um
  // höchstens tol über refY liegen (beim Laufen STEP_UP, bei der Landung LEDGE_TOL).
  function supportAt(x, z, refY, tol) {
    let best = world.heightAt(x, z);
    const limit = refY + tol;
    for (let i = 0; i < solids.length; i++) {
      const s = solids[i];
      if (s.walk === false) continue;
      if (s.enabled === false) continue; // Laser-Fenster: Barriere gerade offen
      const dx = x - s.x, dz = z - s.z;
      const far = (s.far != null ? s.far : s.r || 0);
      if (dx * dx + dz * dz > far * far) continue;
      const top = surfaceAt(s, x, z);
      if (top == null) continue;
      if (top <= limit && top > best) best = top;
    }
    return best;
  }

  // --- Horizontale Kollision (Bewegungsauflösung) ------------------------------
  // Ein Solid blockiert nur, solange seine Oberkante über den Füßen (plus Stufen-/
  // Landetoleranz) liegt. Steht der Spieler oben, ist der Weg frei. Geländer (rail)
  // halten den Spieler innen.
  //
  // Früher wurde die Position Solid für Solid mit Minimal-Pushout herausgedrückt.
  // Liegen sich Solids überlappen (Felsgruppen, Fels + Objekt), schob das letzte
  // Solid den Spieler wieder in ein vorheriges zurück – die Position pendelte
  // jeden Frame auf denselben Punkt (WASD wirkungslos, „stunned“). Felsflächen
  // setzten die Position auf den Frame-Start zurück und blockierten auch aus dem
  // Felsinneren heraus jede Richtung; seitliche Fels-Kreise teleportierten den
  // Spieler in Nachbarfelsen. Jetzt werden nur freie Positionen akzeptiert:
  // Teilschritte, Gleiten an Flächen, achsenweises Ausweichen, Herausdrücken nur
  // wenn das Ziel nachweislich frei ist, und eine Ring-Suche als Notausgang.
  //
  // Treffer eines Solids an (x,z) mit Füßen y und Toleranz allow: null = frei.
  // Sonst { depth, px, pz, nx, nz, steep? }: px/pz = Punkt knapp außerhalb,
  // nx/nz = Einheitsnormale zur freien Seite. steep = steile Felsfläche über den
  // Füßen (nicht hineinlaufen; Normale zeigt bergab).
  function meshTopOf(s, x, z) {
    const fn = window.MoonTerrain && window.MoonTerrain.meshTopAt;
    return fn ? fn(s, x, z) : null;
  }

  function hitSolid(s, x, y, z, pr, allow, curX, curZ) {
    const dx = x - s.x, dz = z - s.z;
    if (s.shape === 'cyl') {
      const d = Math.hypot(dx, dz);
      if (s.walk === false) {
        // Reine Blocker (Kern, Marker): in jeder Höhe.
        const minD = s.r + pr;
        if (d >= minD) return null;
        const ux = d > 1e-4 ? dx / d : 1, uz = d > 1e-4 ? dz / d : 0;
        return { depth: minD - d, px: s.x + ux * minD, pz: s.z + uz * minD, nx: ux, nz: uz };
      }
      if (!(s.top > y + allow)) return null;
      const minD = s.r + pr;
      if (d >= minD) return null;
      const ux = d > 1e-4 ? dx / d : 1, uz = d > 1e-4 ? dz / d : 0;
      return { depth: minD - d, px: s.x + ux * minD, pz: s.z + uz * minD, nx: ux, nz: uz };
    }
    if (s.shape === 'box' || s.shape === 'ramp') {
      const l = solidLocal(s, x, z);
      const ex = s.hx + pr, ez = s.hz + pr;
      const pxn = ex - Math.abs(l[0]), pzn = ez - Math.abs(l[1]);
      if (pxn <= 0 || pzn <= 0) return null;
      // Unter der Unterkante (Brückendeck) frei: nicht seitlich wegdrücken.
      if (s.bottom != null && y + UNDER_CLEARANCE < s.bottom) return null;
      if (s.shape === 'ramp') {
        const cx = Math.max(-s.hx, Math.min(s.hx, l[0])), cz = Math.max(-s.hz, Math.min(s.hz, l[1]));
        const tp = s.y0 + (s.slopeX || 0) * cx + (s.slopeZ || 0) * cz;
        if (!(tp > y + allow)) return null;
      } else if (!(s.top > y + allow)) return null;
      // Entlang der Achse mit der kleineren Eindringtiefe herausdrücken.
      let nlx, nlz, depth;
      if (pxn < pzn) { nlx = l[0] >= 0 ? 1 : -1; nlz = 0; depth = pxn; }
      else { nlx = 0; nlz = l[1] >= 0 ? 1 : -1; depth = pzn; }
      const c = Math.cos(s.yaw || 0), sn = Math.sin(s.yaw || 0);
      const nx = nlx * c + nlz * sn, nz = -nlx * sn + nlz * c;
      return { depth: depth, px: x + nx * depth, pz: z + nz * depth, nx: nx, nz: nz };
    }
    if (s.shape === 'dome') {
      const rel = y + allow - s.yc;
      // Über dem Kuppelscheitel (oder darunter): kein seitliches Wegdrücken.
      if (rel >= s.r) return null;
      const rAllow = rel <= 0 ? s.r : Math.sqrt(s.r * s.r - rel * rel);
      const minD = rAllow + pr;
      const d = Math.hypot(dx, dz);
      if (d >= minD) return null;
      const ux = d > 1e-4 ? dx / d : 1, uz = d > 1e-4 ? dz / d : 0;
      return { depth: minD - d, px: s.x + ux * minD, pz: s.z + uz * minD, nx: ux, nz: uz };
    }
    if (s.shape === 'mesh') {
      if (!(s.top > y + allow)) return null;
      const surf = meshTopOf(s, x, z);
      if (surf != null) {
        // Über der Felsfläche: begehbar, solange sie nicht zu steil aufwärts geht.
        if (!(surf > y + allow)) return null;
        const e = 0.12;
        const xp = meshTopOf(s, x + e, z), xm = meshTopOf(s, x - e, z);
        const zp = meshTopOf(s, x, z + e), zm = meshTopOf(s, x, z - e);
        let gx = (xp != null && xm != null) ? (xp - xm) / (2 * e) : 0;
        let gz = (zp != null && zm != null) ? (zp - zm) / (2 * e) : 0;
        const gl = Math.hypot(gx, gz);
        if (gl > 1e-3) { gx /= gl; gz /= gl; }
        else { const d0 = Math.hypot(dx, dz) || 1; gx = dx / d0; gz = dz / d0; }
        // Normale = bergab (waagerechtes Gefälle der Felsfläche).
        return { depth: surf - (y + allow), steep: true, px: x, pz: z, nx: -gx, nz: -gz };
      }
      // Nicht über der Felsoberfläche: seitlich blockiert der Fels als Kreis (blockR).
      if (curX != null) {
        // Wer auf dem Fels steht oder darüber ist, darf über die Kante hinauslaufen
        // (und fällt dann) – kein seitliches Wegdrücken mitten vom Fels herunter.
        const surf0 = meshTopOf(s, curX, curZ);
        if (surf0 != null && y >= surf0 - 0.05) return null;
      }
      const minD = s.blockR + pr;
      const d = Math.hypot(dx, dz);
      if (d >= minD) return null;
      const ux = d > 1e-4 ? dx / d : 1, uz = d > 1e-4 ? dz / d : 0;
      return { depth: minD - d, px: s.x + ux * minD, pz: s.z + uz * minD, nx: ux, nz: uz };
    }
    return null;
  }

  // Tiefster blockierender Treffer an (x,y,z). curX/curZ = aktuelle Spielerposition
  // (für die Fels-Kantenregel), null beim Prüfen/Herausdrücken.
  function firstHit(list, x, y, z, pr, allow, curX, curZ) {
    let worst = null;
    for (let i = 0; i < list.length; i++) {
      const s = list[i];
      if (s.shape === 'rail') continue;
      if (s.enabled === false) continue; // Laser-Fenster: Barriere gerade offen
      const dx = x - s.x, dz = z - s.z;
      const far = (s.far != null ? s.far : s.r || 0) + pr;
      if (dx * dx + dz * dz >= far * far) continue;
      const h = hitSolid(s, x, y, z, pr, allow, curX, curZ);
      if (h && (!worst || h.depth > worst.depth)) { h.s = s; worst = h; }
    }
    return worst;
  }

  const SKIN = 1e-3; // 1 mm Spiel, damit die freigegebene Position sicher außerhalb liegt

  // Steckt der Spieler in einem Solid (Teleport, Landung, Schub): in ein freies
  // Plätzchen in der Nähe drücken. Erst Push-out (konvergiert bei einzelnen Solids),
  // sonst nächster freier Punkt auf Ringen um die Position (nie in ein anderes Solid).
  function depenetrate(p, list, pr, allow) {
    const ox = p.pos.x, oz = p.pos.z, y = p.pos.y;
    if (!firstHit(list, ox, y, oz, pr, allow, null, null)) return true;
    let x = ox, z = oz;
    for (let pass = 0; pass < 6; pass++) {
      const h = firstHit(list, x, y, z, pr, allow, null, null);
      if (!h) break;
      if (h.steep) { x = NaN; break; } // im Felsinneren: keine Push-Richtung, Ring-Suche
      x = h.px + h.nx * SKIN; z = h.pz + h.nz * SKIN;
    }
    if (!isNaN(x) && !firstHit(list, x, y, z, pr, allow, null, null)) { p.pos.x = x; p.pos.z = z; return true; }
    for (let r = 0.1; r <= 5.0 + 1e-9; r += 0.1) {
      const n = Math.max(12, Math.ceil(r * 16));
      for (let k = 0; k < n; k++) {
        const a = k / n * Math.PI * 2;
        const tx = ox + Math.sin(a) * r, tz = oz + Math.cos(a) * r;
        if (!firstHit(list, tx, y, tz, pr, allow, null, null)) { p.pos.x = tx; p.pos.z = tz; return true; }
      }
    }
    return false;
  }

  // Ein Teilschritt (<= 0,2 m): voller Schritt, sonst lokal herausdrücken (gleiten),
  // sonst entlang der Fläche gleiten, sonst achsenweise. Akzeptiert nur freie Positionen.
  function stepSub(p, list, pr, allow, sx, sz) {
    const x0 = p.pos.x, z0 = p.pos.z, y = p.pos.y;
    const h = firstHit(list, x0 + sx, y, z0 + sz, pr, allow, x0, z0);
    if (!h) { p.pos.x = x0 + sx; p.pos.z = z0 + sz; return; }
    if (!h.steep) {
      const px = h.px + h.nx * SKIN, pz = h.pz + h.nz * SKIN;
      if (Math.hypot(px - x0, pz - z0) <= Math.hypot(sx, sz) + 0.05 && !firstHit(list, px, y, pz, pr, allow, x0, z0)) {
        p.pos.x = px; p.pos.z = pz; return;
      }
    }
    const dot = sx * h.nx + sz * h.nz;
    if (dot < 0) {
      const tx = sx - dot * h.nx, tz = sz - dot * h.nz;
      if (!firstHit(list, x0 + tx, y, z0 + tz, pr, allow, x0, z0)) { p.pos.x = x0 + tx; p.pos.z = z0 + tz; return; }
    }
    const okX = sx !== 0 && !firstHit(list, x0 + sx, y, z0, pr, allow, x0, z0);
    const okZ = sz !== 0 && !firstHit(list, x0, y, z0 + sz, pr, allow, x0, z0);
    if (okX && okZ) {
      if (Math.abs(sx) >= Math.abs(sz)) p.pos.x = x0 + sx; else p.pos.z = z0 + sz;
    } else if (okX) p.pos.x = x0 + sx;
    else if (okZ) p.pos.z = z0 + sz;
  }

  // Kann sich der Spieler von hier aus in irgendeine Richtung wenigstens ~0,2 m bewegen?
  function canMoveAnywhere(list, x, y, z, pr, allow) {
    for (let k = 0; k < 8; k++) {
      const a = k / 8 * Math.PI * 2;
      let cx = x, cz = z;
      const sx = Math.sin(a) * 0.16, sz = Math.cos(a) * 0.16;
      for (let i = 0; i < 20; i++) {
        if (firstHit(list, cx + sx, y, cz + sz, pr, allow, cx, cz)) break;
        cx += sx; cz += sz;
      }
      if (Math.hypot(cx - x, cz - z) > 0.22) return true;
    }
    return false;
  }

  // Nächste freie Stelle mit Bewegungsraum (Ring-Suche): befreit aus engen Taschen
  // zwischen überlappenden Fels-Kreisen, in denen kein Schritt mehr möglich ist.
  function wedgeRescue(p, list, pr, allow) {
    const ox = p.pos.x, oz = p.pos.z, y = p.pos.y;
    for (let r = 0.1; r <= 4.5; r += 0.1) {
      const n = Math.max(12, Math.ceil(r * 16));
      for (let k = 0; k < n; k++) {
        const a = k / n * Math.PI * 2;
        const tx = ox + Math.sin(a) * r, tz = oz + Math.cos(a) * r;
        if (firstHit(list, tx, y, tz, pr, allow, null, null)) continue;
        if (canMoveAnywhere(list, tx, y, tz, pr, allow)) { p.pos.x = tx; p.pos.z = tz; return true; }
      }
    }
    return false;
  }

  // Bewegt den Spieler um (moveDX, moveDZ) und löst dabei alle Kollisionen auf.
  // prevX/prevZ = Position vor dem Bewegungsschritt (für Geländer/rails).
  function resolveMove(p, list, pr, grounded, moveDX, moveDZ, prevX, prevZ) {
    const allow = grounded ? STEP_UP : LEDGE_TOL;
    depenetrate(p, list, pr, allow);
    const startX = p.pos.x, startZ = p.pos.z;
    const dist = Math.hypot(moveDX, moveDZ);
    const n = dist > 0 ? Math.max(1, Math.ceil(dist / 0.2)) : 0;
    for (let k = 0; k < n; k++) stepSub(p, list, pr, allow, moveDX / n, moveDZ / n);
    if (n > 0 && Math.hypot(p.pos.x - startX, p.pos.z - startZ) < Math.max(0.02, 0.05 * dist)) {
      // Kaum/gar nicht vom Fleck gekommen: in einer engen Tasche festgeklemmt?
      if (!canMoveAnywhere(list, p.pos.x, p.pos.y, p.pos.z, pr, allow)) wedgeRescue(p, list, pr, allow);
    }
    // Geländer (rail): nur wer schon innen stand, wird innen gehalten (kein Teleport von außen).
    if (prevX != null) {
      for (let i = 0; i < list.length; i++) {
        const s = list[i];
        if (s.shape !== 'rail') continue;
        const maxD = s.r - pr;
        if (!(maxD > 0) || p.pos.y < s.yMin || p.pos.y > s.yMax) continue;
        const insideBefore = Math.hypot(prevX - s.x, prevZ - s.z) <= maxD + 0.2;
        if (!insideBefore) continue;
        const dx = p.pos.x - s.x, dz = p.pos.z - s.z;
        const d = Math.hypot(dx, dz);
        if (d > maxD && d > 1e-4) { p.pos.x = s.x + dx / d * maxD; p.pos.z = s.z + dz / d * maxD; }
      }
    }
  }

  // Sprungtaste: am Boden normaler Sprung; zweiter Druck in der Luft innerhalb des
  // Doppel-Tap-Fensters löst sofort den Boost-Sprung aus (2,5-fache Höhe, js/jump.js).
  function tryJump(now) {
    const p = localPlayer;
    if (!p || !p.alive) return null;
    const J = window.NullspurJump;
    const js = p.jumpState;
    if (!J || !js) {
      if (!p.onGround) return null;
      p.vy = JUMP_SPEED; p.onGround = false; return 'normal';
    }
    const res = J.press(js, p.onGround, now, p.pos.y, JUMP_SPEED, GRAVITY);
    if (res === 'normal') {
      p.vy = JUMP_SPEED;
      p.onGround = false;
    } else if (res === 'boost') {
      // Boost sofort ausführen: Startgeschwindigkeit so, dass der Scheitel bei
      // Ausgangshöhe + 2,5 × normale Sprunghöhe liegt (bei 60-Hz-Teilschritten).
      p.vy = J.boostVelocity(js, p.pos.y, JUMP_SPEED, GRAVITY, PHYS_DT);
      p.onGround = false;
      p.boostJumps = (p.boostJumps || 0) + 1;
    }
    return res;
  }

  // Leiter am Radarturm: steht der Spieler hinter der Leiter (lokale -z-Seite)
  // unterhalb der Plattform und drängt in Richtung Leiter/Turm, beginnt der Aufstieg.
  function tryStartClimb(moveDX, moveDZ) {
    const p = localPlayer;
    if (!p || !p.alive || vehicle) return false;
    const ml = Math.hypot(moveDX, moveDZ);
    if (ml < 1e-3) return false;
    for (let i = 0; i < ladders.length; i++) {
      const lad = ladders[i], g = lad.group;
      if (p.pos.y >= lad.deckTopY - 0.3) continue;                 // schon auf Plattformhöhe
      if (p.pos.y < g.position.y - 0.6) continue;
      const c = Math.cos(g.rotation.y || 0), s = Math.sin(g.rotation.y || 0);
      const dx = p.pos.x - g.position.x, dz = p.pos.z - g.position.z;
      const lx = dx * c - dz * s, lz = dx * s + dz * c;
      if (Math.abs(lx) > lad.zoneX || lz < lad.zoneZMin || lz > lad.zoneZMax) continue;
      // Richtung Spieler -> Leiter (Welt)
      const lwx = g.position.x + lad.localX * c + lad.localZ * s;
      const lwz = g.position.z - lad.localX * s + lad.localZ * c;
      const tx = lwx - p.pos.x, tz = lwz - p.pos.z;
      const tl = Math.hypot(tx, tz);
      if (tl < 1e-3) continue;
      if ((moveDX * tx + moveDZ * tz) / (tl * ml) < 0.3) continue;
      climb = { ladder: lad };
      return true;
    }
    return false;
  }

  // Aktiver Leiter-Aufstieg: an die Leiter ziehen, senkrecht steigen, oben auf die
  // Plattform setzen (innerhalb des Geländers). S (zurück) löst und lässt fallen.
  function updateClimb(dt, moveDX, moveDZ, moving) {
    const lad = climb.ladder, g = lad.group, p = localPlayer;
    const c = Math.cos(g.rotation.y || 0), s = Math.sin(g.rotation.y || 0);
    if (moving) {
      const lwx = g.position.x + lad.localX * c + lad.localZ * s;
      const lwz = g.position.z - lad.localX * s + lad.localZ * c;
      const tx = lwx - p.pos.x, tz = lwz - p.pos.z;
      const tl = Math.hypot(tx, tz), ml = Math.hypot(moveDX, moveDZ);
      if (tl > 1e-3 && ml > 1e-3 && (moveDX * tx + moveDZ * tz) / (tl * ml) < -0.35) {
        climb = null;
        p.onGround = false; p.vy = 0;
        return;
      }
    }
    const dx = p.pos.x - g.position.x, dz = p.pos.z - g.position.z;
    let lx = dx * c - dz * s, lz = dx * s + dz * c;
    lx += (lad.localX - lx) * Math.min(1, 12 * dt);
    lz += (lad.localZ - lz) * Math.min(1, 12 * dt);
    p.pos.x = g.position.x + lx * c + lz * s;
    p.pos.z = g.position.z - lx * s + lz * c;
    p.pos.y += CLIMB_SPEED * dt;
    p.vy = 0; p.onGround = false;
    if (p.pos.y >= lad.deckTopY) {
      p.pos.x = g.position.x + lad.deckLocalX * c + lad.deckLocalZ * s;
      p.pos.z = g.position.z - lad.deckLocalX * s + lad.deckLocalZ * c;
      p.pos.y = lad.deckTopY;
      p.vy = 0; p.onGround = true;
      if (window.NullspurJump) window.NullspurJump.reset(p.jumpState);
      climb = null;
    }
    // Blick zur Turmmitte (Kamera bleibt außerhalb des Turms).
    const cx = g.position.x - p.pos.x, cz = g.position.z - p.pos.z;
    if (Math.hypot(cx, cz) > 0.05) p.yaw = Math.atan2(cx, cz);
    p.holder.position.copy(p.pos);
    p.holder.rotation.y = p.yaw;
    if (p.model && p.model.update) {
      try { p.model.update(dt, elapsed, { ready: 0.3, recoil: 0, walk: 0.7, gait: elapsed * 16, air: 0, crouch: 0, land: 0, dir: 1 }); } catch (_) { /* Animation ist optional. */ }
    }
  }

  function updateLocal(dt) {
    if (!localPlayer) return;
    if (vehicle) { updateVehicle(dt); return; }
    localPlayer.fireCooldown = Math.max(0, localPlayer.fireCooldown - dt);
    localPlayer.invuln = Math.max(0, localPlayer.invuln - dt);
    localPlayer.dodgeCooldown = Math.max(0, localPlayer.dodgeCooldown - dt);
    // Automatisches Nachladen: nach Ablauf des Delays ist das Magazin wieder voll.
    if (reloading) {
      reloadT -= dt;
      if (reloadT <= 0) {
        reloading = false;
        mag = magSize;
        ammo = mag;
        updateWeapon();
      }
    }
    if (!localPlayer.alive) return;
    let moveX = 0, moveZ = 0;
    if (keys.w || keys.arrowup) moveZ += 1;
    if (keys.s || keys.arrowdown) moveZ -= 1;
    if (keys.a || keys.arrowleft) moveX -= 1;
    if (keys.d || keys.arrowright) moveX += 1;
    const length = Math.hypot(moveX, moveZ);
    if (length > 1) { moveX /= length; moveZ /= length; }
    const cos = Math.cos(input.yaw), sin = Math.sin(input.yaw);
    // Vorwärts = (sin yaw, cos yaw), Bildschirms-rechts = (-cos yaw, sin yaw);
    // let, weil die Dodge-Logik worldX/worldZ neu zuweist (const würde werfen).
    let worldX = moveZ * sin - moveX * cos;
    let worldZ = moveX * sin + moveZ * cos;
    const speed = (keys.shift ? 13.6 : 8.4) * localPlayer.speed; // ×2 (vorher 6.8/4.2)
    let moveSpeed = speed;
    if (localPlayer.dodgeTimer > 0) {
      localPlayer.dodgeTimer -= dt;
      moveSpeed = 28 * Math.max(0, localPlayer.dodgeTimer / 0.28); // ×2 (vorher 14)
      worldX = localPlayer.dodgeDir.x;
      worldZ = localPlayer.dodgeDir.z;
    }
    // Leiter (Radarturm): an der Leiter stehen und weiter in Richtung Leiter/Turm
    // gehen -> Aufstieg bis zur Plattform (läuft bis oben, S löst).
    if (!climb && length > 0) tryStartClimb(worldX, worldZ);
    if (climb) {
      updateClimb(dt, worldX, worldZ, length > 0);
      lastInput = { x: 0, z: 0, yaw: localPlayer.yaw, sprint: false };
      return;
    }
    const stepFromX = localPlayer.pos.x, stepFromZ = localPlayer.pos.z;
    let moveDX = worldX * moveSpeed * dt, moveDZ = worldZ * moveSpeed * dt;
    // Geländerand: Zielpunkt auf den Kartengrundriss begrenzen (wie bisher).
    const wishX = stepFromX + moveDX, wishZ = stepFromZ + moveDZ;
    // Kartengrenze: Kreis begrenzt radial, Rechteck (Glutwerk) achsenweise auf
    // die Grenzen ein (world.bounds bzw. world.radiusX/radiusZ).
    if (world.radius) {
      const radial = Math.hypot(wishX, wishZ);
      if (radial > world.radius) {
        const k = world.radius / radial;
        moveDX = wishX * k - stepFromX; moveDZ = wishZ * k - stepFromZ;
      }
    } else {
      const b = world.bounds;
      if (wishX < b.minX + 0.5) moveDX = b.minX + 0.5 - stepFromX;
      else if (wishX > b.maxX - 0.5) moveDX = b.maxX - 0.5 - stepFromX;
      if (wishZ < b.minZ + 0.5) moveDZ = b.minZ + 0.5 - stepFromZ;
      else if (wishZ > b.maxZ - 0.5) moveDZ = b.maxZ - 0.5 - stepFromZ;
    }
    // Alle Objekte als höhenabhängige Solids (Säulen, Felsen, Platten, Habitat,
    // Lander, Rover, Radarturm, Marker, Kern). Sie blockieren nur, solange ihre
    // Oberkante über den Füßen liegt; oben kann gelaufen/gestanden werden.
    const playerRadius = baseAssets.playerRadius || 0.45;
    resolveMove(localPlayer, solids, playerRadius, localPlayer.onGround, moveDX, moveDZ, stepFromX, stepFromZ);
    // Vertikal: Terrain + begehbare Objektoberflächen (Stufen, Kanten, Landung).
    const oldFeet = localPlayer.pos.y;
    if (localPlayer.onGround) {
      const support = supportAt(localPlayer.pos.x, localPlayer.pos.z, oldFeet, STEP_UP);
      if (support >= oldFeet - STEP_DOWN) {
        localPlayer.pos.y = support;            // Stufe hoch/runter bzw. Terrain folgen
      } else {
        localPlayer.onGround = false;           // Kante verlassen -> fallen
        localPlayer.vy = 0;
      }
    } else {
      // Schwerkraft in festen 60-Hz-Teilschritten (wie Arena): Sprunghöhe und
      // Doppelsprung (2,5×) bleiben so unabhängig von der Bildrate.
      const sub = Math.max(1, Math.ceil(dt * 60 - 1e-6));
      const h = dt / sub;
      for (let k = 0; k < sub; k++) {
        const prevY = localPlayer.pos.y;
        localPlayer.vy -= GRAVITY * h;
        localPlayer.pos.y += localPlayer.vy * h;
        if (localPlayer.vy <= 0) {
          // Landung nur auf Flächen, die beim Schritt noch unter den Füßen lagen.
          const landing = supportAt(localPlayer.pos.x, localPlayer.pos.z, prevY, LEDGE_TOL);
          if (localPlayer.pos.y <= landing) {
            localPlayer.pos.y = landing;
            localPlayer.vy = 0;
            localPlayer.onGround = true;
            if (window.NullspurJump) window.NullspurJump.reset(localPlayer.jumpState);
            break;
          }
        }
      }
    }
    if (length > 0 || localPlayer.dodgeTimer > 0) localPlayer.yaw = Math.atan2(worldX, worldZ);
    else localPlayer.yaw = input.yaw;
    localPlayer.holder.position.copy(localPlayer.pos);
    localPlayer.holder.rotation.y = localPlayer.yaw;
    const walk = Math.min(1, Math.hypot(worldX, worldZ) * moveSpeed / 13.6); // Normierung an neues Sprint-Tempo (vorher 6.8)
    if (localPlayer.model && localPlayer.model.update) {
      try { localPlayer.model.update(dt, elapsed, { ready: localPlayer.fireCooldown > 0 ? 1 : 0.3, recoil: localPlayer.fireCooldown * 2, walk: walk, gait: elapsed * 24, air: localPlayer.onGround ? 0 : 1, crouch: localPlayer.dodgeTimer > 0 ? 0.5 : 0, land: 0, dir: 1 }); } catch (_) { /* Animation ist optional. */ }
    }
    lastInput = { x: worldX, z: worldZ, yaw: localPlayer.yaw, sprint: !!keys.shift };
  }

  // --- Mondbasis: Nähe-Erkennung, Ein-/Aussteigen, Rover-Physik (lokal, kein Sync) ---

  function seatWorld(item) {
    if (!item.seat) return null;
    const p = item.seat;
    return item.group.localToWorld(new T.Vector3(p.pos[0], p.pos[1], p.pos[2]));
  }

  function enterRover(item) {
    climb = null;
    if (localPlayer && window.NullspurJump) window.NullspurJump.reset(localPlayer.jumpState);
    vehicle = { item: item, kind: 'rover', speed: 0 };
    item.group.userData.speed = 0;
    const head = item.group.userData.interaction.headlight;
    if (head) head.intensity = 9;
    toast(t('env.rover.entered', null, 'Rover bestiegen · W/S Gas & Bremse · A/D lenken · Leertaste Bremse · E aussteigen'));
  }

  function enterSeat(item, message) {
    climb = null;
    if (localPlayer && window.NullspurJump) window.NullspurJump.reset(localPlayer.jumpState);
    vehicle = { item: item, kind: 'seat', speed: 0 };
    toast(message);
  }

  function exitVehicle() {
    if (!vehicle) return;
    const item = vehicle.item;
    const wasRover = vehicle.kind === 'rover';
    const exit = item.exit ? new T.Vector3(item.exit.pos[0], item.exit.pos[1], item.exit.pos[2]) : new T.Vector3(0, 0, 2);
    const exitWorld = item.group.localToWorld(exit);
    localPlayer.pos.set(exitWorld.x, world.heightAt(exitWorld.x, exitWorld.z), exitWorld.z);
    localPlayer.targetPos.copy(localPlayer.pos);
    localPlayer.vy = 0;
    localPlayer.onGround = true;
    localPlayer.holder.position.copy(localPlayer.pos);
    if (wasRover) {
      item.group.userData.speed = 0;
      const head = item.group.userData.interaction.headlight;
      if (head) head.intensity = 2.5; // geparkt gedimmt
    }
    vehicle = null;
    toast(wasRover ? t('env.vehicle.exitedRover', null, 'Ausgestiegen.') : t('env.vehicle.exitedSeat', null, 'Abgestiegen.'));
  }

  // --- Orbitallaser (Radarstation): E oben auf der Plattform ---
  // Gelber Strahl aus dem Himmel (leicht schräg, von oben) auf einen zufälligen
  // Gegner: -100 Schaden über das bestehende takeDamage (Schild -> Leben -> Tod,
  // Killfeed/Punkte). Ohne Gegner: Strahl auf die Mitte der Karte, kein Schaden.
  const LASER_DAMAGE = 100;
  const LASER_COOLDOWN = 60;    // s zwischen zwei Schüssen
  const LASER_BEAM_TIME = 0.62; // s sichtbarer Strahl
  const LASER_LIFE = 1.0;       // s bis der Effekt abgebaut wird
  const ORBITAL_COLOR = 0xffe04a;
  const orbital = {
    cooldown: 0,
    effects: [],
    count: 0,
    last: null,     // letzter Schuss { hit, targetId, damaged, x, y, z, at } (Tests/Debug)
    geo: null
  };
  let onRadarDeck = false; // steht der lokale Spieler oben auf der Radarplattform?

  // --- Laser-Fenster (Glutwerk 04, Radarstation): E an der Station öffnet für
  // LASER_WINDOW_TIME Sekunden die Laser-Barriere zwischen den Sendern (x ±24,
  // z 0) — das Solid der Barriere wird für die Dauer deaktiviert (enabled = false,
  // game.js-Kollision überspringt es), danach schaltet sie wieder scharf und die
  // Station hat LASER_WINDOW_COOLDOWN Sekunden Abklingzeit. Nur in Glutwerk aktiv.
  // (Der Zustand laserWindow steht oben bei den Spiel-Variablen.)
  const LASER_WINDOW_TIME = 14;     // s offene Barriere
  const LASER_WINDOW_COOLDOWN = 36; // s Wartezeit danach

  function openLaserWindow() {
    if (!laserWindow.beamSolid || laserWindow.active || laserWindow.cooldown > 0) return false;
    laserWindow.active = true;
    laserWindow.cooldown = LASER_WINDOW_TIME; // zählt während des Fensters herunter; <= 0 schließt es
    laserWindow.beamSolid.enabled = false; // Kollision aus (siehe hitSolid/firstHit)
    laserWindow.last = { at: elapsed, opened: true };
    if (window.GC && GC.Sound) { try { GC.Sound.play('comet'); } catch (e) { /* Audio ist optional */ } }
    toast(t('env.laserWindow.opened', { seconds: LASER_WINDOW_TIME }, 'Laser-Fenster geöffnet — Barriere für ' + LASER_WINDOW_TIME + ' s passierbar'));
    return true;
  }

  function updateLaserWindow(dt) {
    if (!laserWindow.beamSolid) return;
    if (laserWindow.active) {
      laserWindow.cooldown = Math.max(0, laserWindow.cooldown - dt);
      if (laserWindow.cooldown <= 0) {
        // Fenster abgelaufen: Barriere wieder scharf + Abklingzeit der Station.
        laserWindow.active = false;
        laserWindow.beamSolid.enabled = true;
        laserWindow.cooldown = LASER_WINDOW_COOLDOWN;
        laserWindow.last = { at: elapsed, opened: false };
        if (window.GC && GC.Sound) { try { GC.Sound.play('takt'); } catch (e) { /* Audio ist optional */ } }
        toast(t('env.laserWindow.closed', null, 'Laser-Fenster geschlossen — Barriere wieder aktiv'));
      }
    } else if (laserWindow.cooldown > 0) {
      laserWindow.cooldown = Math.max(0, laserWindow.cooldown - dt);
    }
  }

  // Gemeinsame Geometrien/Textur des Lasers (einmalig, erst beim ersten Schuss).
  function orbitalAssets() {
    if (orbital.geo) return orbital.geo;
    const core = new T.CylinderGeometry(0.14, 0.30, 1, 12, 1, true);   // oben schmal, unten breit
    const glow = new T.CylinderGeometry(0.45, 0.90, 1, 14, 1, true);
    const ring = new T.RingGeometry(0.72, 1.0, 40);                    // Einheitsring, per scale vergrößert
    const c = document.createElement('canvas');
    c.width = c.height = 128;
    const g2 = c.getContext('2d');
    const grad = g2.createRadialGradient(64, 64, 0, 64, 64, 64);
    grad.addColorStop(0, 'rgba(255,255,235,1)');
    grad.addColorStop(0.22, 'rgba(255,236,120,0.95)');
    grad.addColorStop(0.55, 'rgba(255,200,30,0.45)');
    grad.addColorStop(1, 'rgba(255,180,0,0)');
    g2.fillStyle = grad;
    g2.fillRect(0, 0, 128, 128);
    const tex = new T.CanvasTexture(c);
    orbital.geo = { core: core, glow: glow, ring: ring, tex: tex, up: new T.Vector3(0, 1, 0) };
    return orbital.geo;
  }

  // Gegner der Mondlandschaft: alle lebenden Mitspieler (Remote-Kämpfer), nie der
  // lokale Spieler selbst. Solo gibt es keine -> leere Liste -> Fallback Kartenmitte.
  function laserEnemies() {
    const list = [];
    remotePlayers.forEach(function (r) {
      if (!r || !r.alive || !r.pos) return;
      if (localPlayer && r.id === localPlayer.id) return;
      list.push(r);
    });
    return list;
  }

  // Ein gemeinsamer PointLight für alle Orbitallaser-Effekte: die Szene hat
  // genau dieses eine Laserlicht, egal wie viele Schüsse gleichzeitig aktiv sind.
  // Konstante Lichtanzahl => kein Shader-Recompile pro Schuss und keine 11-fache
  // Punktlicht-Kosten pro Fragment. Optik (Strahl/Blitz/Ringe) unverändert; die
  // dynamische Bodenbeleuchtung kommt aus diesem einen Licht am hellsten
  // Einschlagpunkt. Wird lazy beim ersten Schuss angelegt, danach nie entfernt.
  let orbitalLight = null;
  function orbitalSharedLight() {
    if (!orbitalLight) {
      orbitalLight = new T.PointLight(ORBITAL_COLOR, 0, 28, 2);
      orbitalLight.position.set(0, 1, 0);
      scene.add(orbitalLight);
    }
    return orbitalLight;
  }

  function buildOrbitalFx(x, y, z) {
    const A = orbitalAssets();
    // Strahl: Aufprallpunkt -> Himmel, leicht schräg (~7° aus der Senkrechten).
    const sky = new T.Vector3(x + 8, y + 82, z + 5);
    const impact = new T.Vector3(x, y, z);
    const dir = sky.clone().sub(impact);
    const len = dir.length();
    dir.normalize();
    const mid = impact.clone().add(sky).multiplyScalar(0.5);
    const q = new T.Quaternion().setFromUnitVectors(A.up, dir);

    const coreMat = new T.MeshBasicMaterial({
      color: 0xfff6b0, transparent: true, opacity: 1, blending: T.AdditiveBlending,
      depthWrite: false, side: T.DoubleSide, fog: false
    });
    const core = new T.Mesh(A.core, coreMat);
    core.position.copy(mid); core.quaternion.copy(q); core.scale.set(1, len, 1); core.renderOrder = 20;

    const glowMat = new T.MeshBasicMaterial({
      color: 0xffd21e, transparent: true, opacity: 0.55, blending: T.AdditiveBlending,
      depthWrite: false, side: T.DoubleSide, fog: false
    });
    const glow = new T.Mesh(A.glow, glowMat);
    glow.position.copy(mid); glow.quaternion.copy(q); glow.scale.set(1, len, 1); glow.renderOrder = 19;

    const flashMat = new T.SpriteMaterial({
      map: A.tex, color: ORBITAL_COLOR, transparent: true, opacity: 1,
      blending: T.AdditiveBlending, depthWrite: false, fog: false
    });
    const flash = new T.Sprite(flashMat);
    flash.position.set(x, y + 0.1, z); flash.scale.set(4, 4, 1); flash.renderOrder = 21;

    function mkRing(color, op) {
      const m = new T.MeshBasicMaterial({
        color: color, transparent: true, opacity: op, blending: T.AdditiveBlending,
        depthWrite: false, side: T.DoubleSide, fog: false
      });
      const r = new T.Mesh(A.ring, m);
      r.rotation.x = -Math.PI / 2; r.position.set(x, y + 0.08, z); r.scale.setScalar(0.6); r.renderOrder = 21;
      return r;
    }
    const ring = mkRing(0xffe14a, 0.95);
    const ring2 = mkRing(0xffb81e, 0.7);

    // Gemeinsames Licht: nur EIN PointLight über alle Effects (orbitalSharedLight).
    const light = orbitalSharedLight();
    light.position.set(x, y + 1.4, z);
    light.intensity = 90;

    scene.add(core); scene.add(glow); scene.add(flash); scene.add(ring); scene.add(ring2);
    orbital.effects.push({ age: 0, core: core, glow: glow, flash: flash, ring: ring, ring2: ring2, lightPos: new T.Vector3(x, y + 1.4, z) });
  }

  function updateOrbitalLaser(dt) {
    if (orbital.cooldown > 0) orbital.cooldown = Math.max(0, orbital.cooldown - dt);
    // Das hellste aktive Licht steuert das gemeinsame PointLight (siehe
    // orbitalSharedLight): Konstante Lichtanzahl, kein Recompile pro Schuss.
    let bestLightI = 0, bestLightPos = null;
    for (let i = orbital.effects.length - 1; i >= 0; i--) {
      const e = orbital.effects[i];
      e.age += dt;
      const t = e.age;
      // Strahl: kurzes grelles Aufblitzen, dann schmaler und blasser werden.
      const bk = Math.max(0, 1 - t / LASER_BEAM_TIME);
      e.core.visible = e.glow.visible = bk > 0;
      if (bk > 0) {
        const pulse = 1 + 0.16 * Math.sin(t * 70);
        e.core.material.opacity = Math.min(1, bk * 1.7);
        e.glow.material.opacity = 0.55 * bk;
        e.core.scale.x = e.core.scale.z = (0.75 + 0.6 * bk) * pulse;
        e.glow.scale.x = e.glow.scale.z = (0.8 + 0.7 * bk) * pulse;
      }
      // Aufprall: greller gelber Blitz, zwei Druckringe, kurzes gelbes Licht.
      const f = Math.max(0, 1 - t / 0.55);
      e.flash.visible = f > 0;
      if (f > 0) {
        const s = 3.2 + (1 - f) * 5.5;
        e.flash.scale.set(s, s, 1);
        e.flash.material.opacity = Math.min(1, f * 1.5);
      }
      const r1 = Math.max(0, 1 - t / 0.65);
      e.ring.visible = r1 > 0;
      if (r1 > 0) { e.ring.scale.setScalar(0.5 + (1 - r1) * 4.2); e.ring.material.opacity = 0.95 * r1 * r1; }
      const r2 = Math.max(0, 1 - Math.max(0, t - 0.12) / 0.8);
      e.ring2.visible = r2 > 0;
      if (r2 > 0) { e.ring2.scale.setScalar(0.5 + (1 - r2) * 6.5); e.ring2.material.opacity = 0.7 * r2 * r2; }
      const lk = Math.max(0, 1 - t / 0.7);
      const li = 90 * lk * lk;
      if (li > bestLightI) { bestLightI = li; bestLightPos = e.lightPos; }
      if (t >= LASER_LIFE) {
        scene.remove(e.core); scene.remove(e.glow); scene.remove(e.flash);
        scene.remove(e.ring); scene.remove(e.ring2);
        e.core.material.dispose(); e.glow.material.dispose(); e.flash.material.dispose();
        e.ring.material.dispose(); e.ring2.material.dispose();
        orbital.effects.splice(i, 1);
      }
    }
    if (orbitalLight) {
      // Das gemeinsame Licht bleibt der Szene treu (auch ohne aktive Effects,
      // dann Intensität 0): konstante Lichtanzahl => kein Shader-Recompile
      // beim nächsten Schuss.
      orbitalLight.intensity = bestLightI;
      if (bestLightPos) orbitalLight.position.copy(bestLightPos);
    }
  }

  function fireOrbitalLaser() {
    if (gameState !== 'playing' || !localPlayer || !localPlayer.alive) return null;
    if (orbital.cooldown > 0) { toast(t('env.orbital.stillLoading', null, 'Orbitallaser lädt noch …')); return null; }
    const enemies = laserEnemies();
    let target = null, hit = false, damaged = false;
    let ix, iy, iz;
    if (enemies.length) {
      target = enemies[Math.floor(Math.random() * enemies.length)];
      ix = target.pos.x; iz = target.pos.z; iy = target.pos.y + 1.15; // Brusthöhe
      hit = true;
    } else {
      // Kein Gegner: Mitte der Karte, kein Schaden.
      ix = 0; iz = 0; iy = world.heightAt(0, 0) + 0.06;
    }
    orbital.cooldown = LASER_COOLDOWN;
    orbital.count++;
    buildOrbitalFx(ix, iy, iz);
    if (window.GC && GC.Sound) { try { GC.Sound.play('laser'); } catch (e) { /* Audio ist optional */ } }
    if (target) {
      // Bestehendes Schadens-/Todes-System: Schild zuerst, dann Leben, Tod/Killfeed/Punkte.
      try { damaged = !!target.takeDamage(LASER_DAMAGE, localPlayer.id); } catch (e) { damaged = false; }
      // Mitspieler-Client über denselben 'hit'-Weg informieren (dort läuft takeDamage).
      if (damaged) lobby.sendEvent({ kind: 'hit', targetId: target.id, attackerId: localPlayer.id, damage: LASER_DAMAGE, weapon: 'Orbitallaser' });
      if (damaged && target.alive === false) toast(t('env.orbital.disabled', { name: target.name || t('env.orbital.enemy', null, 'Gegner') }, 'Orbitallaser: ' + (target.name || 'Gegner') + ' ausgeschaltet'));
      else if (!damaged) toast(t('env.orbital.notVulnerable', null, 'Orbitallaser: Ziel war nicht verwundbar'));
    } else {
      toast(t('env.orbital.noEnemy', null, 'Orbitallaser: kein Gegner — Einschlag in der Kartenmitte'));
    }
    orbital.last = { hit: hit, targetId: target ? target.id : null, damaged: damaged, x: ix, y: iy, z: iz, at: elapsed };
    return orbital.last;
  }

  function useInteract(item) {
    if (item.kind === 'vehicle') { enterRover(item); return; }
    if (item.kind === 'ship') { enterSeat(item, t('env.seat.lander', null, 'Kabine betreten · Druck stabil · E verlässt die Fähre.')); return; }
    if (item.kind === 'base') {
      enterSeat(item, t('env.seat.habitat', null, 'Habitat: O₂ 99 % · Solar 84 % · Druck stabil · Besatzung 1'));
      return;
    }
    if (item.kind === 'structure') {
      if (isGlutwerk) {
        // Glutwerk: Radarstation öffnet das Laser-Fenster (Barriere an/aus).
        if (laserWindow.active) { toast(t('env.laserWindow.alreadyOpen', null, 'Laser-Fenster läuft schon — Barriere ist offen')); return; }
        if (laserWindow.cooldown > 0) { toast(t('env.radar.loading', { seconds: Math.ceil(laserWindow.cooldown) }, 'Radarstation lädt … noch ' + Math.ceil(laserWindow.cooldown) + ' s')); return; }
        openLaserWindow();
        const tower = baseAssets && baseAssets.group.getObjectByName('Radarturm');
        if (tower) tower.userData.dishSpin = 1.6; // Scan-Pulse, klingt in game.js wieder ab
        return;
      }
      if (isInsel) {
        // Insel-Dschungel: Ruinenbogen ist das Structure-Item der Karte.
        toast(t('env.ruin.inspect', null, 'Ruine: Überwachsener Steinbogen und Mauerreste — Korallensaum, Level 4.'));
        return;
      }
      toast(t('env.radar.scan', null, 'Radarscan: 3 Signale — Kraterrand Ost · Rover-Telemetrie · Bake-Netz Süd'));
      const tower = baseAssets && baseAssets.group.getObjectByName('Radarturm');
      if (tower) tower.userData.dishSpin = 1.6; // Scan-Pulse, klingt in game.js wieder ab
      return;
    }
    if (item.id === 'marker-fahne') toast(t('env.marker.flagSet', null, 'Fahne gesetzt — Orientierungspunkt der Mondbasis.'));
    else if (item.id === 'marker-bake') toast(t('env.marker.beaconActive', null, 'Bake aktiv: LOT-Position verankert, Signal cyan.'));
    else if (item.id === 'marker-wegweiser') toast(t('env.marker.signpost', null, 'Wegweiser: ← Arena · Mondlandschaft · Mondbasis →'));
  }

  // Prompt eines Interaktions-Items anzeigen. Die Assets (Umgebung/assets/*,
  // glutwerk.js, insel.js) liefern interne deutsche Prompt-Texte; hier wird nur
  // die ANZEIGE über einen Key je Item übersetzt (intere Keys/IDs bleiben unverändert).
  const PROMPT_KEYS = {
    'habitat-dome': ['env.prompt.habitat', 'Habitat betreten'],
    'lander': ['env.prompt.lander', 'Landefähre besteigen'],
    'rover': ['env.prompt.rover', 'Rover besteigen'],
    'radar-tower': ['env.prompt.radarConsole', 'Radarkonsole benutzen'],
    'rocks': ['env.prompt.rocks', 'Felsen erklettern'],
    'markers': ['env.prompt.markers', 'Markierungen setzen'],
    'marker-fahne': ['env.prompt.plantFlag', 'Fahne pflanzen'],
    'marker-bake': ['env.prompt.activateBeacon', 'Bake aktivieren'],
    'marker-wegweiser': ['env.prompt.readSignpost', 'Wegweiser lesen'],
    'Radarstation': ['env.prompt.useRadarstation', 'E · Radarstation aktivieren (Laser-Fenster öffnen)'],
    'Ruinenbogen': ['env.prompt.inspectRuin', 'E · Verwachsene Ruine besichtigen']
  };
  function itemPrompt(item) {
    const entry = item && (PROMPT_KEYS[item.id] || PROMPT_KEYS[item.label]);
    return entry ? t(entry[0], null, entry[1]) : (item && item.prompt ? item.prompt : '');
  }

  function updateProximity() {
    onRadarDeck = false;
    if (!localPlayer || !localPlayer.alive) { nearItem = null; setPrompt(''); return; }
    if (vehicle) { nearItem = null; setPrompt(t('env.prompt.exit', null, 'Aussteigen')); return; }
    // Oben auf der Radar-Plattform: E feuert den Orbitallaser (Hinweis anzeigen),
    // solange man dort steht – auch wenn dort kein Asset-EnterPoint in Reichweite ist.
    // Fernmaß hat eigene Hochgerüst-Leitern (zweite Etage) ohne Radarplattform;
    // dort bleibt der Orbitallaser-Hinweis aus (meridian-bezogen).
    if (!isMeridian && !climb && localPlayer.onGround) {
      for (let i = 0; i < ladders.length; i++) {
        const lad = ladders[i], g = lad.group;
        if (Math.abs(localPlayer.pos.y - lad.deckTopY) > 0.3) continue;
        const dx = localPlayer.pos.x - g.position.x, dz = localPlayer.pos.z - g.position.z;
        if (Math.hypot(dx, dz) > 1.45) continue;
        onRadarDeck = true;
        break;
      }
    }
    // Hinweis mit Rest-Cooldown, solange der Laser lädt (60 s).
    if (onRadarDeck) {
      nearItem = null;
      setPrompt(orbital.cooldown > 0 ? t('env.prompt.orbitalLoading', { seconds: Math.ceil(orbital.cooldown) }, 'Orbitallaser lädt … ' + Math.ceil(orbital.cooldown) + ' s') : t('env.prompt.orbitalFire', null, 'Orbitallaser abfeuern'));
      return;
    }
    let best = null, bestD = 3.0;
    for (let i = 0; i < world.items.length; i++) {
      const item = world.items[i];
      if (item.enterPoints) {
        for (let j = 0; j < item.enterPoints.length; j++) {
          const d = localPlayer.pos.distanceTo(item.enterPoints[j]);
          if (d < bestD) { bestD = d; best = item; }
        }
      } else if (item.kind === 'structure' || item.kind === 'vehicle' || item.kind === 'ship' || item.kind === 'base') {
        // Glutwerk: Structure-Items (Radarstation) ohne enterPoints → Radius-Check.
        const p = item.group.position;
        const d = Math.hypot(localPlayer.pos.x - p.x, localPlayer.pos.z - p.z);
        const reach = item.radius || 2.2;
        if (d < reach && d < bestD) { bestD = d; best = item; }
      }
    }
    nearItem = best;
    // Glutwerk: Hinweis der Radarstation ist zustandsabhängig (Fenster/Cooldown).
    if (isGlutwerk && nearItem && nearItem.label === 'Radarstation') {
      if (laserWindow.active) setPrompt(t('env.prompt.laserWindowOpen', { seconds: Math.ceil(laserWindow.cooldown) }, 'Laser-Fenster: ' + Math.ceil(laserWindow.cooldown) + ' s'));
      else if (laserWindow.cooldown > 0) setPrompt(t('env.prompt.radarLoading', { seconds: Math.ceil(laserWindow.cooldown) }, 'Radarstation lädt … ' + Math.ceil(laserWindow.cooldown) + ' s'));
      else setPrompt(t('env.prompt.laserWindowOpenAction', null, 'Laser-Fenster öffnen'));
      return;
    }
    setPrompt(nearItem ? itemPrompt(nearItem) : '');
  }

  function setPrompt(text) {
    if (text === lastPromptText) return;
    lastPromptText = text;
    const el = $('interactPrompt');
    if (text) { el.innerHTML = '<kbd>E</kbd> ' + escapeHtml(text); el.classList.add('show'); }
    else el.classList.remove('show');
  }

  // =============================================================================
  // CTF (Capture the Flag) — Logik für die CTF-Karten (Nachtprobe, Pulsader).
  // Regeln:
  //  - Jede Karte hat eine Flagge pro Team an der eigenen Basis (flags/ctf).
  //  - Eigene Flagge aufnehmen: wer die gegnerische Flagge in Reichweite bringt.
  //  - Wird der Träger abgeschossen, bleibt die Flagge am Treffpunkt liegen.
  //  - Die eigene Flagge muss vom eigenen Team eingesammelt werden (nur das Team,
  //    dem sie gehört) und steht danach automatisch wieder in der Basis.
  //  - Punkt nur, wenn die eigene Flagge wieder in der Basis steht UND die
  //    gegnerische Flagge an der eigenen Basis ist.
  //  - Tod in CTF: 60 s Spectator (takeDamage setzt spectateUntil).
  // Sync: Events über lobby.sendEvent({ kind:'ctf-…' }), Zustand im State-Sync.
  // HUD: Toast + Prompt + Scoreboard-Zeile (Träger / Flagge unterwegs / liegt).
  // =============================================================================

  // CTF-Flaggenstatus für ein Team: Startzustand + Aufnahme-/Capture-Radius aus
  // der Karte. ctfState wurde in buildWorld befüllt; hier nur Helfer.
  function ctfFlag(team) { return ctfState.flags[team] || null; }

  // Flagge eines Teams aufheben: an die Stelle (x,y,z) des Trägers/Treffers legen.
  // state 'dropped' = liegt am Treffpunkt, aufnehmbar. Nur wenn sie getragen wurde.
  function dropFlagFor(playerId) {
    if (!ctfState.active) return;
    for (const team in ctfState.flags) {
      const f = ctfState.flags[team];
      if (f.state !== 'carried' || f.carrierId !== playerId) continue;
      const p = fighterById(playerId);
      const x = p ? p.pos.x : f.x, y = p ? p.pos.y : f.y, z = p ? p.pos.z : f.z;
      f.state = 'dropped';
      f.carrierId = null;
      f.x = x; f.y = y; f.z = z;
      ctfState.last = { kind: 'drop', team: team, at: elapsed };
      if (p && p.isLocal) toast(t('ctf.dropLocal', { name: nameOf(p), team: team }, nameOf(p) + ' lässt die ' + team + '-Flagge fallen.'));
    }
  }

  // Fighter (lokal, Bot oder Remote) zu einer Id; null wenn unbekannt.
  function fighterById(id) {
    if (!id) return null;
    if (localPlayer && localPlayer.id === id) return localPlayer;
    if (id === BOT_ID && bot) return bot;
    return remotePlayers.get(id) || null;
  }

  // Eigene Flagge eines Teams zurück in die Basis legen (state 'base').
  function returnFlagToBase(team) {
    const f = ctfFlag(team);
    if (!f) return;
    f.state = 'base';
    f.carrierId = null;
    f.x = f.baseX != null ? f.baseX : f.x;
    f.y = f.baseY != null ? f.baseY : f.y;
    f.z = f.baseZ != null ? f.baseZ : f.z;
  }

  // Basisposition eines Teams aus der Karte bestimmen (flags[i] liefert x/y/z
  // der Basis-Flagge). buildWorld hat baseX/baseY/baseZ noch nicht gesetzt.
  function ctfInitBasePositions() {
    if (!ctfState.active || !world.flags) return;
    for (let i = 0; i < world.flags.length; i++) {
      const f = world.flags[i];
      const st = ctfFlag(f.team);
      if (!st) continue;
      st.baseX = f.x; st.baseY = f.y; st.baseZ = f.z;
      // Falls die Flagge schon bewegt wurde: zurück auf die Basis.
      if (st.state === 'base') { st.x = f.x; st.y = f.y; st.z = f.z; }
    }
  }

  // CTF-HUD-Text: eigene Flagge + gegnerische Flagge zusammenfassen (Träger,
  // Flagge unterwegs, Flagge liegt). Für Toast/Prompt/Scoreboard.
  function ctfHudText() {
    if (!ctfState.active) return '';
    const parts = [];
    for (let i = 0; i < ctfTeams.length; i++) {
      const team = ctfTeams[i];
      const f = ctfFlag(team);
      if (!f) continue;
      const own = team === ctfState.team;
      const label = own ? t('ctf.ownFlag', null, 'Deine') : t('ctf.enemyFlag', null, 'Gegner');
      if (f.state === 'carried') {
        const carrier = fighterById(f.carrierId);
        const who = carrier ? nameOf(carrier) : (f.carrierId || '?');
        parts.push(t('ctf.hud.carried', { label: label, who: who }, label + ' Flagge: von ' + who + ' getragen'));
      } else if (f.state === 'dropped') {
        parts.push(t('ctf.hud.dropped', { label: label }, label + ' Flagge: liegt am Treffpunkt'));
      } else {
        parts.push(t('ctf.hud.atBase', { label: label }, label + ' Flagge: in der Basis'));
      }
    }
    return parts.join(' · ');
  }

  // Punkt für team: eigene Flagge muss zurück in der Basis sein, gegnerische an
  // der eigenen Basis. Der Aufrufer (updateCtf Block 3 oder applyCtfEvent) prüft
  // die Position der gegnerischen Flagge; hier wird nur der eigene Zustand und
  // das Highscore-Zählen gesichert. Punkte hochzählen, HUD melden.
  function ctfScoreFor(team) {
    if (!ctfState.active) return false;
    const own = ctfFlag(team);
    if (!own) return false;
    // Punkt nur, wenn die eigene Flagge wieder in der Basis steht (Sonstiges:
    // gegnerische Flagge an eigener Basis — prüfen der Aufrufer).
    if (own.state !== 'base') return false;
    ctfState.points[team] = (ctfState.points[team] || 0) + 1;
    ctfState.last = { kind: 'point', team: team, at: elapsed };
    const scoreEl = $('score-text');
    if (scoreEl) scoreEl.textContent = ctfState.points[team];
    toast(t('ctf.point', { team: team, points: ctfState.points[team] }, 'Punkt für ' + team + '! (' + (ctfState.points[team]) + ')'));
    return true;
  }

  // CTF: Fahne auf dem Rücken des Trägers. Bisher gab es nur HUD-Text; die
  // aufgehobene Fahne war am Spielercharakter nicht zu sehen. Jeder Fighter
  // bekommt bei Bedarf eine Fahnengruppe (Stange + Tuch in Teamfarbe mit
  // Team-Symbol) an seinen holder hinter dem Rücken; sichtbar ist sie nur,
  // solange er eine Flagge trägt (ctfState.flags[team].state === 'carried').
  function makeCarriedFlag(team) {
    let def = null;
    if (world && world.flags) {
      for (let i = 0; i < world.flags.length; i++) {
        if (world.flags[i].team === team) { def = world.flags[i]; break; }
      }
    }
    const farbe = new T.Color((def && def.color) || '#ffd27a');
    const symbol = (def && def.symbol) || 'square';
    const g = new T.Group();
    g.name = 'CTF_Fahne_' + team;
    const stangeMat = new T.MeshStandardMaterial({ color: 0xb08a4a, roughness: 0.45, metalness: 0.65 });
    const stange = new T.Mesh(new T.CylinderGeometry(0.022, 0.026, 1.5, 8), stangeMat);
    stange.name = 'Fahne_Stange';
    stange.position.y = 0.75;
    g.add(stange);
    const knauf = new T.Mesh(new T.SphereGeometry(0.05, 10, 8), stangeMat);
    knauf.name = 'Fahne_Knauf';
    knauf.position.y = 1.52;
    g.add(knauf);
    // Tuch: weht links neben der Stange nach hinten, Schauseite zur Kamera
    // (Third-Person-Kamera steht hinter dem Träger → −Z in holder-Koordinaten).
    const tuchB = 0.66, tuchH = 0.42, tuchX = -tuchB / 2 - 0.01, tuchY = 1.20;
    const tuchMat = new T.MeshStandardMaterial({
      color: farbe, emissive: farbe, emissiveIntensity: 0.22,
      roughness: 0.8, metalness: 0.0, side: T.DoubleSide
    });
    const tuch = new T.Mesh(new T.PlaneGeometry(tuchB, tuchH, 6, 1), tuchMat);
    tuch.name = 'Fahne_Tuch';
    tuch.position.set(tuchX, tuchY, -0.02);
    tuch.rotation.y = Math.PI;
    g.add(tuch);
    const saumMat = new T.MeshStandardMaterial({ color: 0x1b1424, roughness: 0.8, metalness: 0.0, side: T.DoubleSide });
    const saum = new T.Mesh(new T.PlaneGeometry(tuchB, 0.06), saumMat);
    saum.name = 'Fahne_Saum';
    saum.position.set(tuchX, tuchY - tuchH / 2 + 0.03, -0.03);
    saum.rotation.y = Math.PI;
    g.add(saum);
    // Team-Symbol dunkel auf dem hellen Tuch (Kreis/Raute/Dreieck/Doppellinie).
    const symbolMat = new T.MeshStandardMaterial({
      color: 0x241326, roughness: 0.6, metalness: 0.0, side: T.DoubleSide
    });
    if (symbol === 'double-line') {
      for (let i = 0; i < 2; i++) {
        const strich = new T.Mesh(new T.PlaneGeometry(0.17, 0.045), symbolMat);
        strich.name = 'Fahne_Symbol';
        strich.position.set(tuchX, tuchY + (i === 0 ? 0.045 : -0.045), -0.035);
        strich.rotation.y = Math.PI;
        g.add(strich);
      }
    } else {
      let geo;
      if (symbol === 'circle') geo = new T.CircleGeometry(0.105, 24);
      else if (symbol === 'diamond') geo = new T.PlaneGeometry(0.15, 0.15);
      else if (symbol === 'triangle') geo = new T.CircleGeometry(0.115, 3);
      else geo = new T.PlaneGeometry(0.13, 0.13);
      const zeichen = new T.Mesh(geo, symbolMat);
      zeichen.name = 'Fahne_Symbol';
      zeichen.position.set(tuchX, tuchY, -0.035);
      zeichen.rotation.set(0, Math.PI, symbol === 'diamond' ? Math.PI / 4 : 0);
      g.add(zeichen);
    }
    // Sitz auf dem Rücken: leicht schräg, hinter dem Rückenmodul.
    g.position.set(0.20, 0.52, -0.56);
    g.rotation.set(0.10, 0, -0.24);
    g.traverse(function (o) { if (o.isMesh) { o.castShadow = false; o.receiveShadow = false; } });
    g.visible = false;
    return g;
  }

  // Team der Flagge, die dieser Fighter gerade trägt (lokal/Bot: ctfState,
  // Remote: gespiegelter ctf-Zustand aus dem State-Sync), sonst null.
  function ctfCarrierTeam(fighter) {
    if (!ctfState.active || !fighter) return null;
    if (fighter.isLocal || fighter.id === BOT_ID) {
      for (const team in ctfState.flags) {
        const f = ctfState.flags[team];
        if (f.state === 'carried' && f.carrierId === fighter.id) return team;
      }
      return null;
    }
    const ctf = fighter.ctf;
    if (ctf && ctf.flags) {
      for (const team in ctf.flags) {
        const f = ctf.flags[team];
        if (f && f.state === 'carried' && f.carrierId === fighter.id) return team;
      }
    }
    return null;
  }

  // Sichtbarkeit der Rückenfahne für alle Fighter an den CTF-Zustand anpassen.
  function updateCtfCarryVisuals() {
    if (!ctfState.active) return;
    const fighters = [];
    if (localPlayer) fighters.push(localPlayer);
    if (bot) fighters.push(bot);
    remotePlayers.forEach(function (r) { fighters.push(r); });
    for (let i = 0; i < fighters.length; i++) {
      const f = fighters[i];
      if (!f || !f.holder) continue;
      const team = ctfCarrierTeam(f);
      if (f.carryTeam === team) continue;
      if (f.carryGroup) f.carryGroup.visible = false;
      if (team) {
        if (!f.carryFlags) f.carryFlags = {};
        if (!f.carryFlags[team]) {
          const flag = makeCarriedFlag(team);
          f.holder.add(flag);
          f.carryFlags[team] = flag;
        }
        f.carryGroup = f.carryFlags[team];
        f.carryGroup.visible = true;
      } else {
        f.carryGroup = null;
      }
      f.carryTeam = team;
    }
  }

  // CTF-Update im Frame-Loop: Aufnehmen (Träger), Einsammeln der eigenen
  // Flagge, Punkte-Check. Läuft nur bei aktiven CTF-Karten.
  function updateCtf(dt) {
    if (!ctfState.active || !localPlayer) return;
    // Erst Basispositionen setzen (erster Frame nach dem Weltenbau).
    ctfInitBasePositions();
    // Spielzeit-Referenz für den Spectator-Countdown (erster Frame nach dem Bau).
    if (ctfState.startedAt === 0) ctfState.startedAt = elapsed;
    // 1) Aufnehmen: Wer eine Flagge berührt (Radius um sie), nimmt sie auf.
    //    Aufnehmen ist immer erlaubt; der Punkt entsteht erst, wenn die eigene
    //    Flagge wieder in der Basis ist. Getroffen wird auch die eigene Flagge,
    //    wenn sie 'dropped' liegt — dann trägt der Spieler sie zurück zur Basis.
    for (const team in ctfState.flags) {
      const f = ctfState.flags[team];
      if (f.state !== 'base' && f.state !== 'dropped') continue;
      // Wer nimmt auf? Nur der lokale Spieler (Bot/Remote laufen über ihre Events).
      const p = localPlayer;
      if (!p || !p.alive) continue;
      const dx = p.pos.x - f.x, dz = p.pos.z - f.z;
      const capR = (world.ctf && world.ctf.captureRadius) || 2.2;
      if (dx * dx + dz * dz <= capR * capR) {
        f.state = 'carried';
        f.carrierId = p.id;
        ctfState.last = { kind: 'take', team: team, at: elapsed };
        toast(t('ctf.takeLocal', { name: nameOf(p), team: team }, nameOf(p) + ' nimmt die ' + team + '-Flagge mit.'));
        break; // pro Frame nur ein Take
      }
    }
    // 2) Einsammeln: die eigene Flagge (Team des Trägers) muss vom eigenen Team
    //    eingesammelt werden — der Träger trägt sie zurück zur eigenen Basis;
    //    ist er in der Basis seiner Flagge (Base-Radius), steht sie wieder dort.
    if (ctfState.team) {
      const own = ctfFlag(ctfState.team);
      if (own && own.state === 'carried' && own.carrierId === localPlayer.id) {
        const b = world.ctf && world.ctf.captureRadius ? world.ctf.captureRadius : 2.2;
        const dx = localPlayer.pos.x - own.baseX, dz = localPlayer.pos.z - own.baseZ;
        if (dx * dx + dz * dz <= b * b) {
          returnFlagToBase(ctfState.team);
          ctfState.last = { kind: 'return', team: ctfState.team, at: elapsed };
          toast(t('ctf.returnedLocal', null, 'Eigene Flagge ist wieder in der Basis.'));
        }
      }
    }
    // 3) Punkt: die gegnerische Flagge muss an die EIGENE Basis (eigene
    //    Basisposition = Basis der eigenen Flagge) gebracht werden — nur wenn
    //    die eigene Flagge wieder in der Basis steht zählt der Punkt. Der Punkt
    //    wird geprüft, wenn die gegnerische Flagge an der eigenen Basis ist:
    //    getragen vom lokalen Spieler ODER dort liegen geblieben (dropped).
    //    Die eigene Flagge muss dafür 'base' sein — sonst kein Punkt.
    if (ctfState.team) {
      const foe = ctfTeams.find(function (t) { return t !== ctfState.team; });
      const own = ctfFlag(ctfState.team);
      const foeF = foe ? ctfFlag(foe) : null;
      if (own && foeF && (foeF.state === 'carried' || foeF.state === 'dropped')) {
        const b = world.ctf && world.ctf.captureRadius ? world.ctf.captureRadius : 2.2;
        const dx = localPlayer.pos.x - own.baseX, dz = localPlayer.pos.z - own.baseZ;
        // Punkt-Check nur, wenn der lokale Spieler die gegnerische Flagge trägt
        // und an der eigenen Basis steht — oder die gegnerische Flagge dort liegt.
        const carrierHere = foeF.state === 'carried' && foeF.carrierId === localPlayer.id && dx * dx + dz * dz <= b * b;
        const droppedHere = foeF.state === 'dropped' && dx * dx + dz * dz <= b * b;
        if (carrierHere || droppedHere) {
          // Punkt nur, wenn die eigene Flagge wieder in der Basis steht ODER der
          // lokale Spieler sie gerade aufnimmt (Träger steht an der eigenen Basis —
          // die eigene Flagge liegt dort und wird vom Take-Loop gerade getragen).
          const ownAtBase = own.state === 'base' || own.carrierId === localPlayer.id;
          if (ownAtBase && ctfScoreFor(ctfState.team)) {
            // Nach dem Punkt: gegnerische Flagge zurück in ihre Basis.
            returnFlagToBase(foe);
            // Eigene Flagge zurück in die Basis (nach dem Punkt wieder aufstellen).
            returnFlagToBase(ctfState.team);
            ctfState.last = { kind: 'point', team: ctfState.team, at: elapsed };
          }
        }
      }
    }
    // HUD-Prompt: CTF-Status als Hinweis (Träger/Flagge unterwegs/Flagge liegt).
    // Während der 60 s Spectator (lokaler Spieler tot) steht dort die Wartezeit.
    if (ctfState.spectateUntil > 0 && elapsed < ctfState.spectateUntil && !localPlayer.alive) {
      setPrompt(t('ctf.spectatorPrompt', { seconds: Math.max(0, Math.ceil(ctfState.spectateUntil - elapsed)) }, 'Spectator — Respawn in ' + Math.max(0, Math.ceil(ctfState.spectateUntil - elapsed)) + ' s'));
    } else {
      const txt = ctfHudText();
      if (txt) setPrompt(txt);
    }
    // Fahne sichtbar auf dem Rücken des Trägers (alle Fighter).
    updateCtfCarryVisuals();
  }

  // CTF-Event aus dem Netzwerk anwenden (lobby.on('event')). Nur CTF-Events.
  function applyCtfEvent(event) {
    if (!ctfState.active || !event || !event.kind) return;
    if (event.kind === 'ctf-take') {
      const f = ctfFlag(event.team);
      if (f && (f.state === 'base' || f.state === 'dropped')) {
        f.state = 'carried';
        f.carrierId = event.playerId;
        const who = fighterById(event.playerId);
        toast(t('ctf.takeRemote', { name: who ? nameOf(who) : event.playerId, team: event.team }, (who ? nameOf(who) : event.playerId) + ' nimmt die ' + event.team + '-Flagge mit.'));
      }
    } else if (event.kind === 'ctf-drop') {
      const f = ctfFlag(event.team);
      if (f && f.state === 'carried' && f.carrierId === event.playerId) {
        f.state = 'dropped';
        f.carrierId = null;
        f.x = event.x != null ? event.x : f.x;
        f.y = event.y != null ? event.y : f.y;
        f.z = event.z != null ? event.z : f.z;
        toast(t('ctf.droppedRemote', { team: event.team }, 'Die ' + event.team + '-Flagge liegt am Treffpunkt.'));
      }
    } else if (event.kind === 'ctf-return') {
      const f = ctfFlag(event.team);
      if (f && f.state === 'carried' && f.carrierId === event.playerId) {
        returnFlagToBase(event.team);
        toast(t('ctf.returnedRemote', { team: event.team }, 'Die ' + event.team + '-Flagge ist wieder in der Basis.'));
      }
    } else if (event.kind === 'ctf-point') {
      ctfState.points[event.team] = (ctfState.points[event.team] || 0) + 1;
      const scoreEl = $('score-text');
      if (scoreEl) scoreEl.textContent = ctfState.points[event.team];
      toast(t('ctf.point', { team: event.team, points: ctfState.points[event.team] }, 'Punkt für ' + event.team + '! (' + ctfState.points[event.team] + ')'));
    }
  }

  function updateVehicle(dt) {
    const item = vehicle.item;
    const g = item.group;
    const seat = seatWorld(item);
    if (seat) localPlayer.pos.copy(seat);
    localPlayer.holder.position.copy(localPlayer.pos);
    localPlayer.holder.rotation.y = g.rotation.y + (item.seat && item.seat.yaw ? item.seat.yaw : 0);
    localPlayer.onGround = true;
    if (localPlayer.model && localPlayer.model.update) {
      try { localPlayer.model.update(dt, elapsed, { ready: 0.5, recoil: 0, walk: 0, gait: 0, air: 0, crouch: 0, land: 0, dir: 1 }); } catch (_) { /* optional */ }
    }

    if (vehicle.kind !== 'rover') { lastInput = { x: 0, z: 0, yaw: g.rotation.y, sprint: false }; return; }

    // --- Rover-Fahrwerk ---
    const maxSpeed = 9.5, accel = 8;
    let throttle = 0;
    if (keys.w || keys.arrowup) throttle += 1;
    if (keys.s || keys.arrowdown) throttle -= 1;
    if (keys[' ']) vehicle.speed -= vehicle.speed * Math.min(1, 7 * dt); // Bremse
    else {
      vehicle.speed += throttle * accel * dt;
      vehicle.speed -= vehicle.speed * Math.min(1, 1.15 * dt); // Rollreibung
    }
    vehicle.speed = Math.max(-4.5, Math.min(maxSpeed, vehicle.speed));
    if (!throttle && Math.abs(vehicle.speed) < 0.03) vehicle.speed = 0;

    let steer = 0;
    if (keys.a || keys.arrowleft) steer += 1;
    if (keys.d || keys.arrowright) steer -= 1;
    const speedFactor = Math.min(1, Math.abs(vehicle.speed) / 3 + 0.3);
    g.rotation.y += steer * 1.9 * speedFactor * (vehicle.speed < 0 ? -1 : 1) * dt;

    const yaw = g.rotation.y;
    const fx = Math.sin(yaw), fz = Math.cos(yaw);   // Vorwärts
    const rx = -fz, rz = fx;                        // rechts
    let nx = g.position.x + fx * vehicle.speed * dt;
    let nz = g.position.z + fz * vehicle.speed * dt;
    // Kartengrenze: Kreis radial begrenzen (Mondlandschaft), Rechteck achsenweise
    // (Glutwerk: bounds ±48/±32, Rover bleibt 3 m vom Rand entfernt).
    if (world.radius) {
      const maxR = world.radius - 3;
      const radial = Math.hypot(nx, nz);
      if (radial > maxR) { nx *= maxR / radial; nz *= maxR / radial; } // Geländerand
    } else {
      const b = world.bounds;
      if (nx < b.minX + 3) nx = b.minX + 3; else if (nx > b.maxX - 3) nx = b.maxX - 3;
      if (nz < b.minZ + 3) nz = b.minZ + 3; else if (nz > b.maxZ - 3) nz = b.maxZ - 3;
    }
    for (let i = 0; i < world.obstacles.length; i++) {
      const ob = world.obstacles[i];
      if (ob.kind === 'rover') continue; // das eigene Fahrzeug kollidiert nicht mit sich selbst
      const dx = nx - ob.x, dz = nz - ob.z;
      const dist = Math.hypot(dx, dz);
      const minD = ob.r + 1.2;
      if (dist < minD && dist > 1e-4) { nx = ob.x + dx / dist * minD; nz = ob.z + dz / dist * minD; }
    }
    g.position.x = nx; g.position.z = nz;
    g.position.y = world.heightAt(nx, nz); // an die Kartenhöhe koppeln

    // Hüft-/Steigung: Boden unter Front/Heck und links/rechts abtasten.
    const hF = world.heightAt(nx + fx * 1.5, nz + fz * 1.5);
    const hB = world.heightAt(nx - fx * 1.5, nz - fz * 1.5);
    const hR = world.heightAt(nx + rx * 1.0, nz + rz * 1.0);
    const hL = world.heightAt(nx - rx * 1.0, nz - rz * 1.0);
    g.rotation.order = 'YXZ';
    g.rotation.x = Math.atan2(hB - hF, 3.0);
    g.rotation.z = Math.atan2(hL - hR, 2.0);

    g.userData.speed = vehicle.speed / 0.42; // Räder radeln über userData.update
    const head = g.userData.interaction.headlight;
    if (head) head.intensity = 9;
    lastInput = { x: 0, z: 0, yaw: yaw, sprint: false };
  }

  function updateRemotes(dt) {
    remotePlayers.forEach(function (remote) {
      // Schadens-Sperre (direkt nach Spawn/Respawn) auch bei Mitspielern abbauen,
      // sonst bliebe invuln dauerhaft 1 und Treffer (Projektil, Orbitallaser)
      // würden bei ihnen nie über takeDamage ankommen.
      if (remote.invuln > 0) remote.invuln = Math.max(0, remote.invuln - dt);
      const alpha = 1 - Math.pow(0.001, dt);
      remote.pos.lerp(remote.targetPos, Math.min(1, alpha * 1.8));
      let delta = remote.targetYaw - remote.yaw;
      delta = Math.atan2(Math.sin(delta), Math.cos(delta));
      remote.yaw += delta * Math.min(1, alpha * 1.8);
      remote.holder.position.copy(remote.pos);
      remote.holder.rotation.y = remote.yaw;
      if (remote.model && remote.model.update) {
        try { remote.model.update(dt, elapsed, { ready: 0.3, recoil: 0, walk: remote.pos.distanceTo(remote.targetPos) > 0.03 ? 0.65 : 0, gait: elapsed * 24, air: 0, crouch: 0, land: 0, dir: 1 }); } catch (_) { /* optional */ }
      }
    });
  }

  function updateCamera() {
    if (!localPlayer) return;
    // Im Fahrzeug/Schiff: etwas höher und weiter hinter dem Sitz.
    const distance = vehicle ? (input.aiming ? 4.4 : 6.0) : (input.aiming ? 3.2 : 4.8);
    const target = localPlayer.pos.clone(); target.y += vehicle ? 1.75 : 1.35;
    // Blickrichtung (identisch zur Schussrichtung in fire(), inkl. Pitch bis ±85°).
    const dir = new T.Vector3(
      Math.sin(input.yaw) * Math.cos(input.pitch),
      -Math.sin(input.pitch),
      Math.cos(input.yaw) * Math.cos(input.pitch)
    );
    const desired = new T.Vector3(
      target.x - dir.x * distance,
      target.y + 1.1 - dir.y * distance,
      target.z - dir.z * distance
    );
    // Rechteckige Karten (Glutwerk, Wüste, Insel, Wolkenarchiv): Die Verfolger-
    // kamera bleibt innerhalb der Kartenfläche. Ohne das läge sie bei Spawns nah
    // an der Randmauer (z. B. Wolkenarchiv ±21, −14) hinter der Außenwand und
    // der Spieler wäre beim Spawn nicht zu sehen.
    if (world && world.bounds && !world.radius) {
      const cb = world.bounds, cm = 0.6;
      desired.x = Math.max(cb.minX + cm, Math.min(cb.maxX - cm, desired.x));
      desired.z = Math.max(cb.minZ + cm, Math.min(cb.maxZ - cm, desired.z));
    }
    // Steiler Blick nach oben (±85°): Die Kamera würde hinter dem Spieler unter
    // Boden/Plattform sinken (früher begrenzte ±0,5 rad das von selbst). Sie
    // gleitet daher an der Oberfläche unter ihr entlang (mind. 0,35 m darüber).
    if (world && typeof world.heightAt === 'function') {
      const camFloor = Math.max(localPlayer.pos.y, supportAt(desired.x, desired.z, localPlayer.pos.y + 0.05, 0)) + 0.35;
      if (desired.y < camFloor) desired.y = camFloor;
    }
    camera.position.lerp(desired, 0.22);
    // Kamera schaut exakt entlang der Blickrichtung (Yaw + Pitch) – das Fadenkreuz
    // in der Bildmitte stimmt so auch bei steilem Blick mit der Schussrichtung überein.
    const look = camera.position.clone().addScaledVector(dir, 10);
    camera.lookAt(look);
  }

  function resize() {
    const width = innerWidth, height = innerHeight;
    renderer.setSize(width, height);
    camera.aspect = width / height;
    camera.updateProjectionMatrix();
  }
  addEventListener('resize', resize);
  resize();

  // Audio bei der ersten Nutzergeste freischalten (Browser-Autoplay-Regel):
  // Klick/Taste auf der Seite weckt den WebAudio-Kontext (GC.Sound).
  addEventListener('pointerdown', sfxUnlock, true);
  addEventListener('mousedown', sfxUnlock, true);
  addEventListener('keydown', sfxUnlock, true);
  addEventListener('touchstart', sfxUnlock, { capture: true, passive: true });

  addEventListener('keydown', function (event) {
    const key = event.key.toLowerCase();
    // F1 wirkt wie Esc (Lobby/Übersicht öffnen). Die Browser-Hilfe auf F1 wird dabei
    // immer unterdrückt – auch wenn die Eingabe gerade gesperrt ist.
    const isF1 = !event.ctrlKey && !event.metaKey && !event.altKey && (event.key === 'F1' || event.code === 'F1' || event.keyCode === 112);
    if (isF1) event.preventDefault();
    keys[key] = true;
    if (!input.enabled) return;
    if (key === 'tab' || key === ' ') event.preventDefault();
    // Tab halten = Scoreboard anzeigen (wie Arena/Root); keyup blendet es wieder aus.
    if (key === 'tab') { renderScoreboardUI(); if (hudUI) hudUI.showScoreboard(true); }
    if (key === 'f' && !event.repeat) fire();
    // Dodge nur per Doppel-Tap: A/A = Dodge links, D/D = Dodge rechts.
    // event.repeat (Halten) wird ignoriert; ein zweiter keydown ohne repeat setzt keyup dazwischen voraus.
    if ((key === 'a' || key === 'd') && !event.repeat) {
      const now = performance.now();
      if (lastTapKey === key && now - lastTapTime <= DOUBLE_TAP_WINDOW) {
        lastTapKey = '';
        lastTapTime = 0;
        dodge(key === 'a' ? 1 : -1);
      } else {
        lastTapKey = key;
        lastTapTime = now;
      }
    }
    if (key === 'e' && !event.repeat) {
      // E ist Interaktion: Fahrzeug verlassen, oben auf der Radarstation den
      // Orbitallaser feuern oder ein Asset in Reichweite benutzen.
      if (vehicle) exitVehicle();
      else if (onRadarDeck) fireOrbitalLaser();
      else if (nearItem) useInteract(nearItem);
    }
    if (key === ' ' && !event.repeat && !vehicle && localPlayer) {
      // Leertaste: am Boden normaler Sprung; zweiter Druck in der Luft (Doppeldruck)
      // löst sofort den Boost-Sprung aus (2,5-fache Höhe). Auf der Leiter löst der
      // Druck zuerst die Leiter.
      if (climb) { climb = null; localPlayer.onGround = false; localPlayer.vy = 0; }
      tryJump(performance.now());
    }
    if (key === 'r' && !event.repeat) { input.aiming = true; }
    if (key === 'escape' || isF1) showLobby();
  });
  addEventListener('keyup', function (event) {
    keys[event.key.toLowerCase()] = false;
    if (event.key.toLowerCase() === 'r') input.aiming = false;
    // Tab loslassen = Scoreboard wieder ausblenden (wie Arena/Root).
    if (event.key.toLowerCase() === 'tab' && hudUI) hudUI.showScoreboard(false);
  });
  addEventListener('blur', function () { for (const key in keys) keys[key] = false; input.firing = false; lastTapKey = ''; lastTapTime = 0; if (hudUI) hudUI.showScoreboard(false); });
  // Pointer Lock wie in der Arena (Spiel/js/input.js): jeder Klick auf das
  // Canvas lockt die Maus; Esc gibt sie frei (showLobby), nächster Klick lockt wieder.
  function lockPointer() {
    if (document.pointerLockElement === canvas || !canvas.requestPointerLock) return;
    try {
      const req = canvas.requestPointerLock();
      // Chrome: nach Esc-Exit kurz gesperrt -> Promise-ablehnung einfach schlucken.
      if (req && typeof req.catch === 'function') req.catch(function () {});
    } catch (e) { /* ohne Lock bleibt die Steuerung per Tastatur nutzbar */ }
  }
  canvas.addEventListener('mousedown', function (event) {
    if (!input.enabled) return;
    lockPointer();
    if (event.button === 0) { input.firing = true; fire(); }
    if (event.button === 2) input.aiming = true;
  });
  addEventListener('mouseup', function (event) {
    if (event.button === 0) input.firing = false;
    if (event.button === 2) input.aiming = false;
  });
  canvas.addEventListener('contextmenu', function (event) { event.preventDefault(); });
  document.addEventListener('pointerlockchange', function () {
    if (document.pointerLockElement !== canvas) input.aiming = false;
  });
  document.addEventListener('mousemove', function (event) {
    if (document.pointerLockElement !== canvas || !input.enabled) return;
    input.yaw -= event.movementX * 0.0022;
    // Maus nach oben (movementY < 0) senkt pitch -> Blick schaut nach oben (wie in Spiel/js/input.js)
    input.pitch = Math.max(-PITCH_LIMIT, Math.min(PITCH_LIMIT, input.pitch + event.movementY * 0.0022));
  });

  function dodge(direction) {
    if (vehicle || climb) return; // Ausweichen bleibt zu Fuß (nicht auf der Leiter)
    if (!localPlayer || !localPlayer.alive || localPlayer.dodgeCooldown > 0 || localPlayer.dodgeTimer > 0) return;
    const cos = Math.cos(input.yaw), sin = Math.sin(input.yaw);
    localPlayer.dodgeDir.set(direction * cos, 0, -direction * sin).normalize();
    localPlayer.dodgeTimer = 0.28;
    localPlayer.dodgeCooldown = DODGE_COOLDOWN;
    localPlayer.invuln = Math.max(localPlayer.invuln, 0.35);
  }

  // Karte/Level betreten. Gibt false zurück, solange die Welt noch nicht gebaut ist
  // (z. B. Karten-Assets laden noch) – sonst liefe die Frame-Schleife mit leerer Welt
  // und der Übergang Ladebildschirm → Level bliebe hängen. Der Aufrufer (Auto-Einstieg
  // nach dem Splash oder „Karte betreten“) versucht es dann erneut bzw. zeigt einen Hinweis.
  function enterWorld() {
    if (!world) {
      if (gameState !== 'playing') {
        $('overlayTitle').textContent = lobby.current ? t('env.overlay.lobbyTitle', { code: lobby.current.code }, 'Lobby ' + lobby.current.code) : mapName();
        $('overlayText').textContent = t('env.overlay.loadingMap', { map: mapName() }, 'Die Karte ' + mapName() + ' wird noch geladen … Bitte einen Moment warten.');
        $('mpOverlay').classList.remove('hidden');
      }
      return false;
    }
    gameState = 'playing';
    input.enabled = true;
    setHudVisible(true);
    $('mpOverlay').classList.add('hidden');
    spawnLocal();
    syncRemotePlayers();
    ensureBot(); // Bot-Präsenz an die aktuelle Spielerzahl koppeln
    if (lobby.current) {
      lobby.joinPlayer();
      lobby.sendState(snapshot());
      toast(t('env.entered.lobby', { code: lobby.current.code, map: mapName() }, lobby.current.code + ' · ' + mapName() + ' betreten'));
    } else {
      toast(t('env.entered.solo', { map: mapName() }, 'Solo · ' + mapName() + ' betreten'));
    }
    // Rundenablauf (nur Multiplayer mit ?lobby=): 10-Minuten-Timer beim Einstieg starten.
    if (MP_ENABLED) mpStartRound();
    return true;
  }

  function showLobby() {
    gameState = 'lobby';
    input.enabled = false;
    input.firing = false;
    lastTapKey = '';
    lastTapTime = 0;
    setHudVisible(false);
    if (document.pointerLockElement) document.exitPointerLock();
    $('mpOverlay').classList.remove('hidden');
    $('overlayTitle').textContent = lobby.current ? t('env.overlay.lobbyTitle', { code: lobby.current.code }, 'Lobby ' + lobby.current.code) : mapName();
    $('overlayText').textContent = lobby.current ? t('env.overlay.waitSolo', { map: mapName() }, 'Warte auf Mitspieler oder betrete die ' + mapName() + ' allein.') : t('env.overlay.soloPossible', null, 'Solo/Übung ist ohne Mitspieler möglich.');
    updatePlayerList();
  }

  $('btnEnterWorld').addEventListener('click', enterWorld);
  // Erst die Leave-/Lösch-Nachricht abwarten, dann zum Menü wechseln.
  function leaveAndGoHome() {
    let left = false;
    const go = function () { if (left) return; left = true; location.href = '../index.html'; };
    if (lobby.current) { lobby.leave(go); setTimeout(go, 1200); } else go();
  }
  $('btnLeaveLobby').addEventListener('click', leaveAndGoHome);
  addEventListener('beforeunload', function () { if (lobby.current) lobby.leave(); });

  function frame(now) {
    requestAnimationFrame(frame);
    let dt = (now - lastFrame) / 1000;
    lastFrame = now;
    if (!(dt > 0)) dt = 0.016;
    dt = Math.min(dt, 0.1);
    // Runden-Pause (Scoreboard-Phase): zentrale Pause der Spielsimulation.
    // elapsed, Welt-Animationen, FX, Terrain, Bots, Projektile, CTF und der
    // Runden-Timer stehen; gerendert wird weiter und UI/Countdown laufen.
    const frozen = MP_ENABLED && mpMatch.phase === 'intermission';
    if (frozen) {
      mpMatch.intermissionLeft -= dt;
      mpUpdateHudTimer(false);
      const nowMs = performance.now();
      if (hudUI && nowMs - mpMatch.lastSbAt > 1000) {
        mpMatch.lastSbAt = nowMs;
        renderScoreboardUI();
        hudUI.showScoreboard(true);
      }
      if (mpMatch.intermissionLeft <= 0) { mpNextMap(); return; }
    } else {
      elapsed += dt;
      if (MP_ENABLED && mpMatch.phase === 'playing' && gameState === 'playing') {
        mpMatch.timeLeft -= dt;
        mpUpdateHudTimer(false);
        if (mpMatch.timeLeft <= 0) { mpMatch.timeLeft = 0; mpEndRound(); }
      }
    }
    if (gameState === 'playing' && !frozen) {
      updateLocal(dt);
      // Dauerfeuer: Solange die linke Maustaste gedrückt bleibt, läuft nach dem
      // Cooldown-Abbau in updateLocal() jeder Frame ein Schussversuch. fire()
      // prüft selbst Feuerrate (fireCooldown), Nachladen, Magazin, Fahrzeug und Tod.
      if (input.firing && input.enabled) fire();
      updateRemotes(dt);
      ensureBot();       // Bot-Präsenz an die echte Spielerzahl koppeln
      updateBot(dt);     // Bot-Bewegung + Schießen (nur wenn ein Bot existiert)
      updateProjectiles(dt);
      updateOrbitalLaser(dt);
      updateLaserWindow(dt);
      updateCtf(dt);          // CTF: Aufnehmen / Einsammeln / Punkt (nur bei CTF-Karten aktiv)
      updateCamera();
      if (hudUI && localPlayer) {
        // Dodge-Chips (Q/E) wurden aus dem HUD entfernt – nur noch Crosshair-Zustand.
        hudUI.setCrosshairAiming(input.aiming);
        // Radar-Laser: Cooldown-Chip unten Mitte (60 s), Restzeit im Chip-Text.
        hudUI.setAbility('radar', orbital.cooldown / LASER_COOLDOWN, orbital.cooldown <= 0);
        // Laser-Fenster (Glutwerk): Chip zeigt Countdown der offenen Barriere
        // (Fenster läuft) bzw. Rest-Cooldown der Station; sonst bereit.
        // data-cd-total passend setzen, damit der Chip-Text die echten Sekunden zeigt.
        if (isGlutwerk) {
          const lwTotal = laserWindow.active ? LASER_WINDOW_TIME : LASER_WINDOW_COOLDOWN;
          const lwChip = hudUI._abilityEls().find(function (a) { return a.dataset.abil === 'laserWindow'; });
          if (lwChip && lwChip.dataset.cdTotal !== String(lwTotal)) lwChip.dataset.cdTotal = String(lwTotal);
          hudUI.setAbility('laserWindow', laserWindow.cooldown / lwTotal, !laserWindow.active && laserWindow.cooldown <= 0);
        }
      }
      if (now - lastStateSent > 66) { // etwa 15 Hz, Interpolation glättet zwischen Updates.
        lastStateSent = now;
        lobby.sendState(snapshot());
      }
    } else {
      const t = elapsed * 0.08;
      const orbit = isBoxMap ? 46 : 28; // Lobby-Kamera: Halle/Wüste weiter weg
      camera.position.set(Math.sin(t) * orbit, isBoxMap ? 20 : 13, Math.cos(t) * orbit);
      camera.lookAt(0, 1, 0);
    }
    if (gameState === 'playing' && !frozen) updateProximity();
    if (world && !frozen) world.update(dt, elapsed); // Karten-Animation (beide Karten); vor dem Bau noch leer
    const tower = baseAssets && baseAssets.group.getObjectByName('Radarturm');
    if (tower && !frozen && tower.userData.dishSpin > 0.25) tower.userData.dishSpin = Math.max(0.25, tower.userData.dishSpin - dt * 0.9);
    if (!isBoxMap && terrain && !frozen) terrain.update(dt, elapsed); // Geländewellen nur für die Mondlandschaft
    if (window.GC && GC.FX && !frozen) GC.FX.update(dt);
    if (atmosFog && !frozen) atmosFog.update(dt, elapsed);
    // Render mit optionalem AO-Post-Pass (GCAO.render fällt auf Direkt-Render zurück)
    if (window.GCAO) window.GCAO.render(renderer, scene, camera);
    else renderer.render(scene, camera);
  }

  // Direkter Aufruf: Solo mit dem gewählten/letzten Charakter. Lobby-Aufruf: ?lobby=CODE.
  // Solo braucht keinen Broker-Eintrag und erzeugt daher keine Retained-Registry-Lobby.
  const lobbyCode = (params.get('lobby') || '').toUpperCase();
  if (lobbyCode) lobby.joinDirect(lobbyCode);
  network.connect();
  // Frame-Schleife läuft ab dem ersten Frame; die Welt kommt ggf. erst beim
  // load-Event (Glutwerk-Assets, deferred). renderFrame ist eine separate
  // Funktion, damit frame() auch vor dem Bau der Welt nicht kaputtgeht.
  requestAnimationFrame(frame);
  // Kartenname in HTML-Titeln setzen (Overlay + Kopfzeile + Scoreboard-Standard).
  function applyMapTitles() {
    $('mapTitle').textContent = mapName();
    $('overlayTitle').textContent = lobby.current ? t('env.overlay.lobbyTitle', { code: lobby.current.code }, 'Lobby ' + lobby.current.code) : mapName();
    $('btnEnterWorld').textContent = t('env.overlay.enterMapNamed', { map: mapName() }, mapName() + ' betreten');
  }
  applyMapTitles();
  if (window.I18N && window.I18N.onChange) window.I18N.onChange(function () { applyMapTitles(); renderScoreboardUI(); updatePlayerList(); });

  // Neuer Beitritts-Ablauf: Der schwarze Splash (index.html-Head, mindestens 2 s)
  // ersetzt das frühere Zwischenfenster. Sobald der Splash weg ist und die Welt
  // gebaut wurde, wird die Karte direkt betreten ("Beitrittsfenster" = die Welt
  // mit Lobby-/Spielerzustand). Das Lobby-Overlay (#mpOverlay) startet ausgeblendet
  // und bleibt über Esc wie gewohnt erreichbar (showLobby).
  let splashDone = false;
  let autoEntered = false;
  let autoEnterSince = 0;      // wann nach dem Splash auf die Welt gewartet wird
  let autoEnterHintShown = false;
  function showWorldNotReady() {
    // Nicht stumm auf der Lobby-Kamera hängen bleiben: Hinweis mit „Karte betreten“
    // im Overlay, falls die Welt nach dem Splash nicht rechtzeitig fertig wird.
    autoEnterHintShown = true;
    gameState = 'lobby';
    input.enabled = false;
    input.firing = false;
    setHudVisible(false);
    $('mpOverlay').classList.remove('hidden');
    $('overlayTitle').textContent = lobby.current ? t('env.overlay.lobbyTitle', { code: lobby.current.code }, 'Lobby ' + lobby.current.code) : mapName();
    $('overlayText').textContent = t('env.overlay.notReady', { map: mapName(), action: t('env.overlay.enterMapNamed', { map: mapName() }, mapName() + ' betreten') }, 'Die Karte ' + mapName() + ' ist noch nicht fertig geladen. Sobald sie bereit ist, geht es automatisch weiter – oder jetzt auf „' + mapName() + ' betreten“ tippen.');
    updatePlayerList();
  }
  function tryAutoEnter() {
    if (autoEntered || !splashDone) return;
    if (!world) {
      // Welt wird noch gebaut (z. B. Karten-Assets/Bundle noch unterwegs): weiter
      // versuchen; nach 12 s einen sichtbaren Hinweis zeigen statt stumm zu warten.
      if (!autoEnterSince) autoEnterSince = performance.now();
      if (!autoEnterHintShown && performance.now() - autoEnterSince > 12000) showWorldNotReady();
      setTimeout(tryAutoEnter, 200);
      return;
    }
    autoEntered = true;
    let entered = false;
    try {
      entered = enterWorld();
    } catch (error) {
      // Ein Fehler beim Einstieg darf den Übergang nicht endgültig blockieren.
      console.error('[Einstieg] Karte betreten fehlgeschlagen:', error);
    }
    if (!entered) {
      autoEntered = false;
      setTimeout(tryAutoEnter, 400);
    }
  }
  function markSplashDone() { if (splashDone) return; splashDone = true; tryAutoEnter(); }
  addEventListener('nullspur:splash-done', markSplashDone);
  if (window.__nullspurSplashDone) markSplashDone(); // Splash womöglich schon vorbei
  setTimeout(markSplashDone, 4000); // Failsafe: nie länger als 4 s im Lobby-Zustand

  // Test-/Debug-Haken, keine zusätzliche Bibliothek.
  window.MoonGame = {
    get state() { return gameState; }, get player() { return localPlayer; },
    get remotes() { return remotePlayers; }, get lobby() { return lobby; }, get network() { return network; },
    get bot() { return bot; }, get botId() { return BOT_ID; }, realPlayerCount: realPlayerCount, ensureBot: ensureBot,
    get projectiles() { return projectiles; }, get remoteShots() { return remoteShots; },
    get score() { return score; }, get kills() { return kills; }, get deaths() { return deaths; }, get ammo() { return ammo; },
    get baseAssets() { return baseAssets; }, get vehicle() { return vehicle; }, get nearItem() { return nearItem; },
    get world() { return world; }, get mapName() { return mapName(); }, get isGlutwerk() { return isGlutwerk; },
    get isWueste() { return isWueste; }, get isInsel() { return isInsel; },
    get isNachtprobe() { return isNachtprobe; },
    get isWolkenarchiv() { return isWolkenarchiv; }, get isPulsader() { return isPulsader; },
    get isFaltbuch() { return isFaltbuch; },
    get isTiefbecken() { return isTiefbecken; },
    get isLichtspiel() { return isLichtspiel; },
    get isScherbenhof() { return isScherbenhof; },
    get isKlanggarten() { return isKlanggarten; },
    get isSchneekehre() { return isSchneekehre; },
    get isSiegelbank() { return isSiegelbank; },
    get isMeridian() { return isMeridian; },
    get isFreifahrt() { return isFreifahrt; },
    get isRuecklauf() { return isRuecklauf; },
    get isPegelwerk() { return isPegelwerk; },
    get isBoxMap() { return isBoxMap; },
    get input() { return input; }, get keys() { return keys; }, get hudUI() { return hudUI; },
    enter: enterWorld, fire: fire, updateProjectiles: updateProjectiles,
    segmentHitsWorld: segmentHitsWorld, shotSolidList: shotSolidList,
    scene: scene, camera: camera, renderer: renderer,
    dodge: dodge, dodgeCooldown: DODGE_COOLDOWN, doubleTapWindow: DOUBLE_TAP_WINDOW,
    // Bewegung/Sprung/Kollision (Tests): Solids, Leitern, aktiver Aufstieg, Sprung-Haken.
    get solids() { return solids; }, get ladders() { return ladders; }, get climb() { return climb; },
    get pitchLimit() { return PITCH_LIMIT; },
    get jumpConfig() {
      const J = window.NullspurJump;
      return {
        boostFactor: J ? J.BOOST_FACTOR : 2.5,
        doublePressWindow: J ? J.DOUBLE_PRESS_WINDOW : 0,
        jumpSpeed: JUMP_SPEED, gravity: GRAVITY, stepUp: STEP_UP, stepDown: STEP_DOWN,
        ledgeTol: LEDGE_TOL, climbSpeed: CLIMB_SPEED
      };
    },
    tryJump: tryJump, surfaceAt: surfaceAt, supportAt: supportAt,
    // Orbitallaser (Tests/Debug): Zustand, Gegnerliste, Auslöser.
    get onRadarDeck() { return onRadarDeck; }, get orbital() { return orbital; },
    laserEnemies: laserEnemies, fireLaser: fireOrbitalLaser,
    // Laser-Fenster (Glutwerk): Zustand, Solid der Barriere, Auslöser.
    get laserWindow() { return laserWindow; }, openLaserWindow: openLaserWindow,
    laserWindowConfig: { time: LASER_WINDOW_TIME, cooldown: LASER_WINDOW_COOLDOWN },
    // CTF (Tests/Debug): Zustand, Helfer, Test-Auslöser.
    get ctf() { return ctfState; }, get ctfTeams() { return ctfTeams; },
    ctfFlag: ctfFlag, ctfHudText: ctfHudText, dropFlagFor: dropFlagFor,
    updateCtf: updateCtf, applyCtfEvent: applyCtfEvent, ctfScoreFor: ctfScoreFor,
    returnFlagToBase: returnFlagToBase, fighterById: fighterById,
    updateCtfCarryVisuals: updateCtfCarryVisuals, ctfCarrierTeam: ctfCarrierTeam,
    ctfConfig: { spectateSeconds: CTF_SPECTATE_S },
    // Multiplayer-Rundenablauf (Tests/Debug): Zustand, Konfiguration, Auslöser.
    get mpMatch() { return mpMatch; }, get elapsed() { return elapsed; },
    mpConfig: { roundS: MP_ROUND_S, intermissionS: MP_INTERMISSION_S, enabled: MP_ENABLED },
    startRound: mpStartRound, endRound: mpEndRound, nextMap: mpNextMap,
    mpHistory: mpLoadHistory, mpFormatTime: mpFormatTime
  };
})();
