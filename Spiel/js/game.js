/* NULLSPUR · Haupt-Game-Loop
   Initialisiert Renderer, Szene, Arena, Spieler, Bots und Match.
   Klassisches Skript: window.Game */
(function () {
  const T = window.THREE;
  const CFG = window.SPECONFIG;

  // Renderer
  const canvas = document.getElementById('stage');
  const renderer = new T.WebGLRenderer({ canvas: canvas, antialias: false });
  renderer.setPixelRatio(1);
  // Weiche gerichtete Schatten (vorher aus): VSM mit Blur, ?shadow=pcf für PCFSoft,
  // ?shadow=0 schaltet komplett aus.
  const shadowMode = (function () {
    const m = /[?&]shadow=([^&]*)/.exec(location.search);
    return m ? m[1] : 'vsm';
  })();
  renderer.shadowMap.enabled = shadowMode !== '0';
  renderer.shadowMap.type = shadowMode === 'pcf' ? T.PCFSoftShadowMap : T.VSMShadowMap;
  // Adaptive Render-Skala: bei dauerhaft langsamen Frames (Füllrate/GPU) wird die
  // Auflösung gesenkt (Mindestwert 0.5), bei schnellen Frames schrittweise zurück
  // auf 1.0. Schützt die Bildrate auf schwacher Hardware, ändert sonst nichts.
  const BASE_PIXEL_RATIO = 1;
  let renderScale = 1;
  let frameEma = 16;
  let slowRun = 0, fastRun = 0;

  function applyRenderScale() {
    renderer.setPixelRatio(BASE_PIXEL_RATIO * renderScale);
    renderer.setSize(window.innerWidth, window.innerHeight);
  }
  if ('outputColorSpace' in renderer) renderer.outputColorSpace = T.SRGBColorSpace;
  if ('useLegacyLights' in renderer) renderer.useLegacyLights = false;
  // Tone Mapping wie in Viewer/Mondlandschaft: vorher fehlte es komplett (NoToneMapping),
  // dazu niedrige Lichtstärken -> alles wirkte dumpf.
  renderer.toneMapping = T.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.3;
  // Emissiver Bloom (eigener Post-Pass, siehe bloom.js): übernimmt Tone-Mapping
  // + sRGB im Composite; auf Software-Renderern automatisch aus (Direkt-Render).
  if (window.GCBloom) window.GCBloom.init(renderer);
  // Ambient Occlusion (eigener SSAO-Pass, siehe Models/js/ao.js); wird mit dem
  // Bloom zu Szene*AO -> Bloom -> sRGB gekettet.
  if (window.GCAO) window.GCAO.init(renderer);

  // Szene
  const scene = new T.Scene();
  scene.background = new T.Color(0x0e222c); // vorher CFG.arena.colors.ink (0x07141a, fast schwarz)
  scene.fog = new T.Fog(0x0e222c, 22, 62);

  // Kamera (Third-Person)
  const camera = new T.PerspectiveCamera(60, 1, 0.1, 200);

  // Licht: Helligkeit spürbar angehoben (Hemi 0.7->1.3, Key 2.0->2.8, Fill 0.5->1.0).
  const hemi = new T.HemisphereLight(0xcfe8ff, 0x2a3d46, 1.3);
  scene.add(hemi);
  const key = new T.DirectionalLight(0xfff1de, 2.8);
  key.position.set(10, 20, 10);
  // Schatten-Frustum knapp um die Arena (Radius 16, Säulen 4.2 hoch) für scharfe Kanten
  key.castShadow = renderer.shadowMap.enabled;
  key.shadow.mapSize.set(2048, 2048);
  key.shadow.camera.left = key.shadow.camera.bottom = -19;
  key.shadow.camera.right = key.shadow.camera.top = 19;
  key.shadow.camera.near = 1; key.shadow.camera.far = 50;
  key.shadow.radius = shadowMode === 'vsm' ? 5 : 1;
  key.shadow.blurSamples = 12;
  key.shadow.bias = shadowMode === 'vsm' ? 0 : -0.0006;
  key.shadow.normalBias = shadowMode === 'vsm' ? 0.03 : 0.04;
  scene.add(key);
  const fill = new T.DirectionalLight(0x7ad7ff, 1.0); // kaltes Fülllicht von der Gegenseite
  fill.position.set(-10, 10, -10);
  scene.add(fill);
  // EnvMap (prozedural): Metall-Materialien erhalten Reflexe statt schwarzer Silhouette.
  if (window.GCNoise) { try { scene.environment = GCNoise.makeEnv(T, renderer); } catch (e) { console.warn('[Light] EnvMap fehlgeschlagen:', e); } }

  // Neue Grafik-Engine (js/gfx.js); ohne WebGL 2 oder mit ?gfx=0 bleibt AO + Bloom aktiv.
  const GFX = window.ArenaGfx && window.ArenaGfx.supported ? window.ArenaGfx.init({
    renderer: renderer, scene: scene, camera: camera, sun: key, hemi: hemi, fill: fill, map: 'arena'
  }) : null;

  // FX initialisieren
  if (window.GC && GC.FX) GC.FX.init(T, scene);

  // Arena
  const arena = window.Arena.init(T, scene);

  if (GFX) GFX.prepare({ radius: CFG.arena.radius || 16 });

  // Atmos: Fresnel-Rim-Light auf allen Standard-Materialien + volumetrischer
  // Bodennebel (drei driftende Gradient-Karten, keine Post-Passes). attach()
  // richtet zusätzlich Nach-Patching alle 2,5 s ein: neu spawnende Bots und
  // Heldewechsel bauen eigene Materialien und werden so automatisch erfasst.
  let atmosFog = null;
  if (window.GCAtmos) {
    try {
      atmosFog = GCAtmos.attach(scene, T, {
        size: (CFG.arena.radius || 16) * 2.2, color: 0x8fb8c8, density: 1,
        yBase: 0.3, heightSpread: 1.1
      }).fog;
    } catch (e) { console.warn('[Atmos] fehlgeschlagen:', e); }
  }

  // Effekt-Pool und feste Lichtkonfiguration vor dem ersten Gefechts-Frame
  // kompilieren. FX.warm blendet die vor gebauten Objekte danach wieder aus.
  if (window.GC && GC.FX && GC.FX.warm) {
    try { GC.FX.warm(renderer, camera); } catch (e) { console.warn('[Render] Vorwärmen fehlgeschlagen:', e); }
  } else {
    try { scene.updateMatrixWorld(true); renderer.compile(scene, camera); }
    catch (e) { console.warn('[Render] Vorwärmen fehlgeschlagen:', e); }
  }

  // HUD
  const hud = new window.HUD();

  // Input
  const input = new window.InputManager(canvas);

  let player = null;
  // Schüsse, Treffer, Schulterkamera und Kampf-HUD (js/combat.js)
  const projectiles = new window.ProjectileManager({
    T: T, scene: scene, camera: camera, arena: arena, input: input, hudRoot: document.getElementById('hud'),
    dust: GFX && GFX.theme ? GFX.theme.dust : undefined,
    getPlayer: function () { return player; },
    onWeapon: function (name) {
      if (player) player.setWeapon(name);
      try { localStorage.setItem('nullspur-weapon', name); } catch (_) { /* optional */ }
    },
    onAmmo: function (L) { if (player) { player.mag = L.mag; player.magSize = L.stats.mag; player.reloading = L.reloading; } },
    onHit: function (owner, victim, damage, result, info, first) {
      // Treffer-Punkte sind schon auf owner.score gebucht; hier ins Match spiegeln,
      // damit Top-HUD und Endscreen (playerScore) dazu passen.
      if (owner && owner.isPlayer && match && first) match.playerScore += window.ProjectileManager.hitPoints || 0;
      if (victim.isPlayer) {
        combat.hurt(damage);
        if (hud.ui && owner) hud.ui.damage(damage, (input.yaw - Math.atan2(owner.pos.x - victim.pos.x, owner.pos.z - victim.pos.z)) * 180 / Math.PI);
      }
      if (result === 'killed') {
        combat.death(victim.pos, window.NULLSPUR_WEAPONS.visualOf(victim.weapon).shot.color);
        // handleDeath statt registerKill direkt: takeDamage hat onKilled synchron
        // gefeuert (siehe noteDeath); handleDeath verhindert die Doppel-Registrierung.
        handleDeath(owner, victim);
      }
    }
  });
  const combat = projectiles.combat;
  input.invert = combat.invert;

  // Spiel-Zustand
  let botManager = null;
  let match = null;
  let gameState = 'menu'; // menu | playing | paused | gameover
  let lastTime = performance.now();
  let elapsed = 0;

  // URL-Parameter auslesen (char + weapon aus dem Hauptmenü)
  const params = new URLSearchParams(window.location.search);
  const urlChar = params.get('char');
  const urlWeapon = params.get('weapon');
  const validChars = ['kipp', 'odra', 'vesper', 'nyxa', 'korvax', 'vanta'];
  const validWeapons = ['Wespenstich', 'Drossel', 'Langeder Atempause', 'Donnerkeil'];
  const startChar = (urlChar && validChars.indexOf(urlChar) >= 0) ? urlChar : null;
  const startWeapon = (urlWeapon && validWeapons.indexOf(urlWeapon) >= 0) ? urlWeapon : null;

  function resize() {
    const w = window.innerWidth, h = window.innerHeight;
    if (!GFX) renderer.setPixelRatio(BASE_PIXEL_RATIO * renderScale);
    renderer.setSize(w, h);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
  }
  window.addEventListener('resize', resize);
  resize();

  // --- Tod-Registrierung (Dedupe) ------------------------------------------
  // takeDamage feuert onKilled synchron, danach ruft projectiles.js im selben
  // Tick onHit auf. Würden beide Pfade match.registerKill aufrufen, würden
  // playerDeaths doppelt zählen und der Täter beim ersten Aufruf fehlen.
  // Lösung: onKilled markiert den Tod nur als ausstehend; handleDeath zählt
  // ihn genau einmal – mit Täter (falls onHit kommt) oder ohne (Fallback).

  function noteDeath(victim) {
    if (!victim || victim._deathHandled) return;
    victim._deathPending = elapsed;
  }

  function handleDeath(killer, victim) {
    if (!victim || !match || victim._deathHandled) return;
    victim._deathHandled = true;
    victim._deathPending = null;
    match.registerKill(killer, victim);
  }

  // Sicherheitsnetz: Wenn ein Tod nur vorgemerkt wurde (onKilled), onHit aber
  // nie eintrifft (z. B. Schaden über einen anderen Pfad), wird er nach 0.5 s
  // ohne Täter registriert.
  function fallbackDeaths() {
    if (!player) return;
    if (player._deathPending != null && !player._deathHandled &&
        elapsed - player._deathPending > 0.5) {
      handleDeath(null, player);
    }
    if (!botManager) return;
    for (const b of botManager.bots) {
      const f = b.fighter;
      if (f && f._deathPending != null && !f._deathHandled &&
          elapsed - f._deathPending > 0.5) {
        handleDeath(null, f);
      }
    }
  }

  let respawnPlayer = null;
  function playerAim() { const p = combat.rig.aimPoint(player.uid, null); return window.NULLSPUR_LOCO.aimAt(player, p.x, p.y, p.z, {}); }
  function startGame(charId, weaponName) {
    if (window.ArenaMusic) window.ArenaMusic.play('arena');
    const pauseOverlay = document.getElementById('pauseOverlay');
    if (pauseOverlay) pauseOverlay.style.display = 'none';
    mouseLook.release();
    // Heldauswahl beenden: Vorschau-Renderer freigeben, bevor die Arena übernimmt
    if (window.HeroSelect && window.HeroSelect.isOpen && window.HeroSelect.isOpen()) window.HeroSelect.close();
    if (window.HeroViewer && window.HeroViewer.destroy) { try { window.HeroViewer.destroy(); } catch (_) { /* egal */ } }
    // Alten Spieler entfernen
    if (player) { player.dispose(); player = null; }
    if (botManager) botManager.retireBots(); // Bots in den Modell-Pool (kein Dispose – Wiederverwendung)
    projectiles.clear();
    // Nach clear() die Pool-Objekte erneut bauen und deren Shader vorwärmen.
    if (window.GC && GC.FX && GC.FX.warm) {
      try { GC.FX.warm(renderer, camera); } catch (e) { console.warn('[Render] Neustart-Vorwärmen fehlgeschlagen:', e); }
    }

    // Neuen Spieler erstellen (mit gewählter Waffe aus dem Hauptmenü)
    const spawn = arena.randomSpawn(6);
    player = new window.Fighter({
      T: T, scene: scene, arena: arena,
      charId: charId, weapon: weaponName || startWeapon, isPlayer: true, team: 0, name: 'DU'
    });
    player.spawnAt(spawn.x, spawn.z, 0);
    player.onKilled = function (victim) {
      // Tod nur vormerken: registerKill läuft ausschließlich über handleDeath
      // (game.js), damit der Täter nicht doppelt/verloren gezählt wird.
      noteDeath(victim);
    };

    // Nach dem Countdown weiter in derselben Welle, möglichst weit weg von den Gegnern
    respawnPlayer = function () {
      let best = null, far = -1;
      for (let i = 0; i < 8; i++) {
        const s = arena.randomSpawn(6); let d = 99;
        for (const b of botManager.bots) if (b.fighter.alive) d = Math.min(d, Math.hypot(b.fighter.pos.x - s.x, b.fighter.pos.z - s.z));
        if (d > far) { far = d; best = s; }
      }
      const yaw = Math.atan2(-best.x, -best.z);
      player.spawnAt(best.x, best.z, yaw); player.invulnTimer = 2; input.yaw = yaw; input.pitch = 0.12;
      combat.load.refill(); combat.rig.reset();
    };

    // Bot-Manager
    botManager = new window.BotManager({
      T: T, scene: scene, arena: arena, trace: function (x, y, z, dx, dy, dz, max) { return projectiles.trace(x, y, z, dx, dy, dz, max); },
      onBotFired: function (fighter, origin, dir) {
        const st = window.NULLSPUR_WEAPONS.statsOf(fighter.weapon);
        fighter.kickAt = elapsed;
        combat.fire({ weapon: fighter.weapon, owner: fighter.uid, team: 'bots', from: origin, eye: new T.Vector3(fighter.pos.x, fighter.pos.y + 1.45, fighter.pos.z), dir: dir, spread: st.spread * 0.7, mul: CFG.bots.damageMul + CFG.bots.damageMulWave * (match ? match.wave : 1) });
      }
    });

    // Match
    match = new window.Match({
      onWaveStart: function (wave, count) {
        botManager.spawnWave(count, [charId], wave, player);
        botManager.setTargets([player]);
        projectiles.setFighters([player].concat(botManager.bots.map(b => b.fighter)));
        match.setAliveBotCount(count);
      },
      onWaveEnd: function (wave) {
        // Atempause: alle Magazine voll, halbes Leben und volles Schild zurück
        combat.load.refill();
        if (player.alive) { player.health = Math.min(player.maxHealth, player.health + player.maxHealth * 0.5); player.shield = player.maxShield; }
      },
      onMatchEnd: function (result, stats) {
        gameState = 'gameover';
        input.setEnabled(false);
        projectiles.clear(); // aktive Schuss-/Blitzlichter und Blutwolken sofort dunkel
        const pauseOverlay = document.getElementById('pauseOverlay');
        if (pauseOverlay) pauseOverlay.style.display = 'none';
        hud.showEndscreen(result, stats);
        mouseLook.release();
      },
      onPlayerKilled: function (p) {
        combat.death(p.pos, window.NULLSPUR_WEAPONS.visualOf(p.weapon).shot.color);
      },
      onBotKilled: function (killer, victim) {
        // Bot gestorben -> Alive-Count aktualisieren
        if (botManager) {
          match.setAliveBotCount(botManager.getAliveCount());
          botManager.setTargets([player]);
          projectiles.setFighters([player].concat(botManager.bots.map(b => b.fighter)));
        }
      },
      onScore: function (score) { /* HUD aktualisiert sich im Loop */ }
    });

    match.start();
    gameState = 'playing';
    input.setEnabled(true); mouseLook.request();
    hud.showGame();

    // Input-Callbacks
    // Ein Schussversuch: Feuerrate, Magazin und Nachladen prüft combat.playerFire.
    function playerShoot(held) {
      if (gameState !== 'playing' || !player || !player.alive || match.state === 'countdown') return;
      player.cancelTaunt(); // Schuss bricht einen laufenden Taunt-Tanz sofort ab
      if (!combat.load.canFire()) { if (combat.load.mag <= 0) combat.playerFire({}); return; }
      if (held && !combat.load.stats.auto && combat.load.cd > 0) return;
      // Figur sofort in Schussrichtung drehen, damit Mündung und Spur zusammenpassen
      player.aimHold = 1.1; player.yaw = input.yaw; player.holder.rotation.y = input.yaw;
      if (player.ready < 0.95) player.snapAim(playerAim()); // aus dem Lauf: sofort in den Anschlag
      const move = input.getMoveInput();
      const res = combat.playerFire({ owner: player.uid, muzzle: player.getMuzzle().origin, eye: new T.Vector3(player.pos.x, player.pos.y + 1.45, player.pos.z), moving: !!(move.moveX || move.moveZ), air: !player.onGround });
      if (res) { player.kickAt = elapsed; player.invulnTimer = 0; }
    }
    input.onShoot = function () { playerShoot(false); };
    input.onShootHeld = function () { playerShoot(true); }; // Dauerfeuer im Simulationsschritt (siehe frame)
    input.onReload = function () { if (gameState === 'playing' && player && player.alive) combat.load.reload(); };
    input.onWeapon = function (i) { if (gameState === 'playing' && player && player.alive) combat.load.select(window.NULLSPUR_WEAPONS.order[i]); };
    input.onWeaponCycle = function (d) { if (gameState === 'playing' && player && player.alive) combat.load.cycle(d); };
    input.onDodge = function (dir) {
      if (gameState !== 'playing' || !player || !player.alive) return;
      player.cancelTaunt(); // Dodge ist eine Bewegungs-Eingabe -> Taunt-Tanz sofort abbrechen
      // Dodge rein seitlich aus Sicht der Third-Person-Kamera: links (dir = +1) bzw. rechts (dir = -1).
      // Die Kamera blickt entlang (sin yaw, 0, cos yaw); Bildschirm-rechts ist (-cos yaw, 0, sin yaw).
      // Bildschirm-links ist also (cos yaw, 0, -sin yaw) -> wx = dir * cos, wz = -dir * sin.
      const yaw = input.yaw;
      const cos = Math.cos(yaw), sin = Math.sin(yaw);
      const wx = dir * cos;
      const wz = -dir * sin;
      player.tryDodge(wx, wz);
    };
    input.onJump = function () {
      if (gameState !== 'playing' || !player || !player.alive) return;
      player.cancelTaunt(); // Sprung ist eine Bewegungs-Eingabe -> Taunt-Tanz sofort abbrechen
      // Normaler Sprung am Boden; zweiter Druck in der Luft (Doppeldruck) => Boost.
      player.tryJump(performance.now());
    };
    // F = Taunt-Tanz: 3 Sekunden tanzen, Bewegung bricht sofort ab (siehe Fixed-Step-Loop).
    // F ist in der Arena sonst nicht belegt (Schießen liegt auf Maus 1) – keine bestehende
    // Belegung wird überschrieben. Läuft nur im laufenden Match (nicht im Countdown/Pause).
    input.onTaunt = function () {
      if (gameState !== 'playing' || !player || !player.alive) return;
      if (!match || match.state !== 'playing') return;
      if (!player.startTaunt()) return;
      // Kleines Tanz-Riff (WebAudio-Synthese, GC.Sound-Kind 'taunt'); Audio ist optional.
      if (window.GC && GC.Sound && GC.Sound.play) {
        try { GC.Sound.play('taunt', 0.7); } catch (_) { /* Audio ist optional */ }
      }
    };

    // Spieler als Target für Bots
    botManager.setTargets([player]);
    projectiles.setFighters([player]);
    combat.load.select(player.weapon, true); combat.load.refill(); combat.rig.reset();
    input.yaw = Math.atan2(-spawn.x, -spawn.z); input.pitch = 0.04; // Blick zur Arenamitte
    player.yaw = player.prevYaw = input.yaw;
  }

  function returnToMenu() {
    // Das Hauptmenü gehört zur Root-index.html. Die Arena besitzt kein Menü;
    // showMenu() allein würde daher nur auf der dunklen Arena-Oberfläche bleiben.
    gameState = 'menu';
    input.setEnabled(false);
    mouseLook.release();
    if (player) { player.dispose(); player = null; }
    if (botManager) botManager.retireBots(); // Bots in den Modell-Pool (kein Dispose – Wiederverwendung)
    projectiles.clear();
    window.location.href = window.parent !== window ? '../menu.html' : '../index.html';
  }

  let ignoreEscapeUntil = 0;

  function setPaused(paused) {
    const overlay = document.getElementById('pauseOverlay');
    if (paused) {
      if (gameState !== 'playing') return;
      gameState = 'paused';
      input.setEnabled(false);
      hud.hideScoreboard();
      // Beim Verlassen des Pointer Locks erzeugt Chrome zusätzlich ein Esc-Event.
      // Es darf die gerade geöffnete Pause nicht sofort wieder schließen.
      ignoreEscapeUntil = performance.now() + 250;
      mouseLook.release();
      if (overlay) overlay.style.display = 'flex';
      const resumeButton = document.getElementById('btn-pause-resume');
      if (resumeButton) resumeButton.focus({ preventScroll: true });
    } else {
      if (gameState !== 'paused') return;
      gameState = 'playing';
      input.setEnabled(true);
      if (overlay) overlay.style.display = 'none';
      lastTime = performance.now();
      accumulator = 0;
    }
  }

  hud.onStart = function (charId) { startGame(charId, startWeapon); };
  // Rematch: Arena mit demselben Helden und derselben Waffe neu laden – über
  // dieselbe URL wie beim Start aus dem Hauptmenü (?char=…&chosen=1&weapon=…),
  // damit der direkte Startpfad (startChar + chosen) greift und der alte
  // Match-/HUD-Zustand vollständig verworfen wird. Kein Weg mehr in Models/.
  hud.onRematch = function () {
    const charId = (player && player.charId) || startChar || 'kipp';
    const weapon = (player && player.weapon) || startWeapon || '';
    let qs = '?char=' + encodeURIComponent(charId) + '&chosen=1';
    if (weapon) qs += '&weapon=' + encodeURIComponent(weapon);
    window.location.href = 'index.html' + qs;
  };
  hud.onMenu = returnToMenu;

  const btnPauseResume = document.getElementById('btn-pause-resume');
  if (btnPauseResume) btnPauseResume.addEventListener('click', function () { setPaused(false); });
  const btnPauseMenu = document.getElementById('btn-pause-menu');
  if (btnPauseMenu) btnPauseMenu.addEventListener('click', returnToMenu);

  window.addEventListener('keydown', function (e) {
    // F1 hat dieselbe Funktion wie Esc (Pause auf/zu). Mit Strg/Cmd/Alt keine Spiel-Taste.
    const isF1 = !e.ctrlKey && !e.metaKey && !e.altKey && (e.key === 'F1' || e.code === 'F1' || e.keyCode === 112);
    if (e.code !== 'Escape' && e.code !== 'KeyP' && !isF1) return;
    // Browser-Hilfe auf F1 immer unterdrücken – auch imignore-Fenster nach dem Pause-Öffnen.
    if (isF1) e.preventDefault();
    if (e.repeat || performance.now() < ignoreEscapeUntil) return;
    if (gameState === 'playing' || gameState === 'paused') {
      e.preventDefault();
      e.stopImmediatePropagation();
      setPaused(gameState === 'playing');
    }
  }, true);

  // Umschauen und Mausfang: js/mouse-look.js. Esc beendet zuerst den Mausfang des Browsers;
  // geht er im laufenden Spiel verloren, wird pausiert.
  const mouseLook = window.ArenaMouse.attach({
    canvas: canvas,
    active: function () { return gameState === 'playing' && input.enabled; },
    look: function (dx, dy) { input.look(dx, dy); },
    lost: function () { setPaused(true); }
  });

  // Tab für Scoreboard
  window.addEventListener('keydown', function (e) {
    if (e.key === 'Tab' && gameState === 'playing') {
      e.preventDefault();
      if (botManager && player) hud.showScoreboard(player, botManager.bots);
    }
  });
  window.addEventListener('keyup', function (e) {
    if (e.key === 'Tab' && gameState === 'playing') {
      hud.hideScoreboard();
    }
  });

  // Haupt-Loop mit fester Zeitstep für stabile Simulation
  const FIXED_DT = 1 / 60;
  let accumulator = 0;
  // Wiederverwendete Liste für die Figuren-Separation (keine Allokation/Frame)
  const _sepFighters = [];

  // Render-Interpolation einer Figur zwischen prevPos/prevYaw und pos/yaw
  function interpFighter(f, alpha) {
    if (!f || !f.holder || !f.prevPos) return;
    const h = f.holder;
    h.position.set(
      f.prevPos.x + (f.pos.x - f.prevPos.x) * alpha,
      f.prevPos.y + (f.pos.y - f.prevPos.y) * alpha,
      f.prevPos.z + (f.pos.z - f.prevPos.z) * alpha
    );
    let dy = f.yaw - f.prevYaw;
    dy = Math.atan2(Math.sin(dy), Math.cos(dy));
    h.rotation.y = f.prevYaw + dy * alpha;
  }

  let veil = document.getElementById('gfxVeil');
  function hideLoading() {
    if (!veil) return; const v = veil; veil = null; v.classList.add('out'); setTimeout(function () { v.remove(); }, 700);
  }

  function frame(now) {
    requestAnimationFrame(frame);
    // Während der Heldauswahl zeichnet die 3D-Vorschau (HeroViewer) – die Arena bleibt so lange dunkel.
    if (gameState === 'menu' && window.HeroSelect && window.HeroSelect.isOpen && window.HeroSelect.isOpen()) { lastTime = now; return; }
    // Texturen und Himmel laden noch: Spielzeit anhalten, Ladebild zeigen.
    if (GFX && !GFX.ready) { lastTime = now; return; }
    hideLoading();
    let dt = (now - lastTime) / 1000;
    lastTime = now;
    if (dt > 0.25) dt = 0.25;
    accumulator += dt;

    // Adaptive Render-Skala: Framezeit als EMA beobachten; <42 fps dauerhaft ->
    // Auflösung senken, >57 fps dauerhaft -> zurück auf 1.0. Reine Rendering-
    // Optimization, ändert Simulation und Eingabe nicht.
    frameEma += (dt * 1000 - frameEma) * 0.05;
    if (frameEma > 24) { slowRun++; fastRun = 0; }
    else if (frameEma < 17.5) { fastRun++; slowRun = 0; }
    else { slowRun = 0; fastRun = 0; }
    if (GFX) { /* js/gfx.js regelt die Auflösung selbst */ } else if (slowRun >= 30 && renderScale > 0.5) {
      renderScale = Math.max(0.5, renderScale - 0.15);
      applyRenderScale();
      slowRun = 0;
    } else if (fastRun >= 240 && renderScale < 1) {
      renderScale = Math.min(1, renderScale + 0.1);
      applyRenderScale();
      fastRun = 0;
    }

    // Feste Updates mit maximal 4 Steps pro Frame
    let steps = 0;
    while (accumulator >= FIXED_DT && steps < 4) {
      accumulator -= FIXED_DT;
      steps++;
      // Auch die Animationszeit pausiert; Rendering und LOD laufen weiter.
      if (gameState !== 'paused') elapsed += FIXED_DT;

      if (gameState === 'playing' && player && match) {
        match.update(FIXED_DT);

        // Ausgangszustand dieses Simulationsschritts merken (Render-Interpolation)
        player.prevPos.copy(player.pos); player.prevYaw = player.yaw;
        if (botManager) for (const b of botManager.bots) {
          const bf = b.fighter;
          if (bf.prevPos) { bf.prevPos.copy(bf.pos); bf.prevYaw = bf.yaw; }
        }

        // Dauerfeuer: Solange die linke Maustaste gedrückt bleibt (input.mouse.down),
        // läuft pro Simulationsschritt ein Schussversuch. player.onFired() setzt den
        // Feuerraten-Cooldown der Waffe; canFire() blockt während Cooldown, Nachladen
        // und leerem Magazin. Beim Loslassen (mouseup) wird mouse.down false.
        if (input.enabled && input.mouse.down && input.onShootHeld) {
          input.onShootHeld();
        }

        if (player.alive && match.state !== 'countdown') { // auch in der Atempause frei bewegen
          const move = input.getMoveInput();
          // Taunt-Tanz: Sobald eine Bewegungs-Eingabe anliegt (WASD/Pfeiltasten), bricht
          // der Tanz sofort ab und die normale Steuerung übernimmt noch in diesem
          // Simulationsschritt. Ohne Bewegung ruht die Figur während des Tanzes.
          if (player.isTaunting() && (move.moveX || move.moveZ)) player.cancelTaunt();
          const taunting = player.isTaunting();
          const yaw = input.yaw;
          // Laufrichtung relativ zur Third-Person-Kamera:
          // Die Kamera blickt entlang (sin yaw, 0, cos yaw); Bildschirm-rechts ist (-cos yaw, 0, sin yaw).
          // W (moveZ = +1) = vorwärts, S = rückwärts, D (moveX = +1) = Bildschirm-rechts, A = Bildschirm-links.
          const cos = Math.cos(yaw), sin = Math.sin(yaw);
          const wx = move.moveZ * sin - move.moveX * cos;
          const wz = move.moveZ * cos + move.moveX * sin;
          // Beim Zielen und Schießen blickt die Figur zum Fadenkreuz, sonst in Laufrichtung.
          player.aimHold = Math.max(0, (player.aimHold || 0) - FIXED_DT);
          const engaged = input.aiming || player.aimHold > 0, still = !move.moveX && !move.moveZ;
          const L = combat.load; player.reloadPhase = L.reloading ? 1 - L.reloadT / L.reloadMax : 0;
          if (taunting) player.update(FIXED_DT, elapsed, null); // tanzt an Ort und Stelle
          else { const aimTo = playerAim(); player.update(FIXED_DT, elapsed, { moveX: wx, moveZ: wz, sprint: move.sprint && !input.aiming, jump: false, ready: engaged, face: engaged || still ? yaw : undefined, aimYaw: aimTo.aimYaw, aimPitch: aimTo.aimPitch }); }
        } else {
          player.update(FIXED_DT, elapsed, { moveX: 0, moveZ: 0, face: input.yaw });
          if (!player.alive && player.respawnTimer <= 0) respawnPlayer();
        }

        if (botManager) botManager.update(FIXED_DT, elapsed);
        // Figuren-Separation: nach allen Bewegungen weiche Abstoßung
        // übereinander liegender Figuren (Spieler<->Bots, Bot<->Bot).
        // Wände/Säulen/Kern werden über arena.clamp eingehalten, sodass
        // niemand durch ein Hindernis gedrückt wird.
        if (player && window.Fighter && window.Fighter.separate) {
          _sepFighters.length = 0;
          _sepFighters.push(player);
          if (botManager) for (const b of botManager.bots) _sepFighters.push(b.fighter);
          window.Fighter.separate(_sepFighters, arena);
        }
        projectiles.update(FIXED_DT, elapsed);
        if (botManager) match.setAliveBotCount(botManager.getAliveCount());
        fallbackDeaths(); // Sicherheitsnetz für nicht gemeldete Tode
        arena.update(FIXED_DT, elapsed);
        if (window.GC && GC.FX) GC.FX.update(FIXED_DT);
      } else if (gameState === 'menu' || gameState === 'gameover') {
        arena.update(FIXED_DT, elapsed);
        if (gameState === 'gameover') projectiles.update(FIXED_DT, elapsed); // Effekte ausklingen lassen
        if (window.GC && GC.FX) GC.FX.update(FIXED_DT);
      }
    }

    // Render-Interpolation: Position/Blickrichtung zwischen dem letzten und dem
    // aktuellen festen Simulationsschritt glätten (gleiche Bildrate-unabhängige
    // Bewegung wie in der Mondlandschaft; verhindert Ruckeln/Zittern beim Laufen).
    if (gameState === 'playing' && player && match) {
      const alpha = Math.max(0, Math.min(1, accumulator / FIXED_DT));
      interpFighter(player, alpha);
      if (botManager) for (const b of botManager.bots) interpFighter(b.fighter, alpha);
    }

    // HUD und Kamera nur einmal pro Frame
    if (gameState === 'playing' && player && match) {
      const hudData = match.getHudData();
      if (hudData.state === 'countdown') hud.showCountdown(hudData.countdown);
      else hud.hideCountdown();
      hud.update(player, match, botManager ? botManager.bots : []);

      if (player) {
        // Schulterkamera mit Hinderniskollision (js/combat.js)
        const mv = input.getMoveInput();
        combat.rig.update(Math.min(dt, 0.1), { dt: dt, pos: player.holder.position, yaw: input.yaw, pitch: input.pitch, aiming: input.aiming && player.alive, sprint: mv.sprint, moving: !!(mv.moveX || mv.moveZ), strafe: mv.moveX, air: !player.onGround, move: player.move });
        player.holder.visible = player.alive && !combat.rig.near;
        input.sens = combat.rig.sens;
      }
    } else if (gameState === 'menu') {
      const t = elapsed * 0.1;
      camera.position.set(Math.sin(t) * 20, 12, Math.cos(t) * 20);
      camera.lookAt(0, 2, 0);
    }

    // Vorab-Bau fehlender Bot-Modelle (höchstens 1 pro Frame) während Countdown
    // und Wave-Break – so baut ein Wellenstart keine Modelle mehr synchron neu
    // (Modell-Pool in bots.js). Läuft nur in Phasen ohne laufenden Kampf und
    // verändert Simulation/Wellenzahlen nicht.
    if (gameState === 'playing' && botManager && match &&
        (match.state === 'countdown' || match.state === 'waveBreak')) {
      botManager.prewarmTick(player ? [player.charId] : null);
    }

    // Figuren-Registrierung: alle lebenden Figuren laufen als volles Modell
    // (Proxys entfernt, siehe lod.js).
    if (window.GCLod) window.GCLod.update(camera, dt);

    // Nebelkarten langsam driften lassen
    if (atmosFog) atmosFog.update(dt, elapsed);

    // Tod-Anzeige nur im laufenden Spiel; hinter Pause und Endstand bleibt das Bild klar.
    const dead = gameState === 'playing' && player && !player.alive;
    ArenaDeath.update(dead ? { left: player.respawnTimer, total: CFG.player.respawnTime, by: player.killedBy, note: window.I18N ? window.I18N.t(match.lives === 1 ? 'death.lastLife' : 'death.lives', { n: match.lives }, 'Noch ' + match.lives + ' Leben') : '' } : null);

    // Zeichnen: AO und Bloom ketten (Szene*AO -> Bloom -> sRGB); beide aus
    // (Software-Renderer/aus) => Direkt-Render wie bisher.
    if (GFX) {
      GFX.render();
    } else if (window.GCAO && window.GCAO.active) {
      if (window.GCBloom && window.GCBloom.active) {
        window.GCBloom.render(renderer, scene, camera, window.GCAO.renderToTexture(renderer, scene, camera));
      } else {
        window.GCAO.render(renderer, scene, camera);
      }
    } else if (window.GCBloom && window.GCBloom.active) {
      window.GCBloom.render(renderer, scene, camera);
    } else {
      renderer.render(scene, camera);
    }
  }

  // Start: Heldauswahl vor Betreten der Arena.
  // - ?char=<id>&chosen=1&weapon=<name>: Figur + Waffe wurden bereits im Hauptmenü bestätigt -> direkt starten.
  // - sonst: Auswahlbildschirm mit 3D-Vorschau (15-s-Timer, Bestätigen jederzeit möglich,
  //   rechts das Waffenauswahl-Fenster für die Startwaffe); ?char=<id> ist dort nur vorausgewählt.
  const chosenParam = params.get('chosen') === '1';
  if (startChar && chosenParam) {
    startGame(startChar, startWeapon);
  } else if (window.HeroSelect) {
    let stored = null, storedWeapon = null;
    try {
      stored = localStorage.getItem('nullspur-character-id') || localStorage.getItem('nullspur-character');
      storedWeapon = localStorage.getItem('nullspur-weapon');
    } catch (_) { /* optional */ }
    const initial = startChar || (stored && validChars.indexOf(stored) >= 0 ? stored : null) || 'vanta';
    const initialWeapon = startWeapon || (storedWeapon && validWeapons.indexOf(storedWeapon) >= 0 ? storedWeapon : null);
    hud.showMenu();
    window.HeroSelect.open({
      initial: initial,
      weapon: initialWeapon,
      onStart: function (id, info) { startGame(id, (info && info.weapon) || initialWeapon); }
    });
  } else if (startChar) {
    // Fallback ohne Heldauswahl-Skript: Figur + Waffe aus URL
    startGame(startChar, startWeapon);
  } else {
    hud.showMenu();
  }
  requestAnimationFrame(frame);

  // Für Tests verfügbar machen
  window.Game = {
    get player() { return player; },
    get bots() { return botManager ? botManager.bots : []; },
    get botManager() { return botManager; },
    get hud() { return hud; },
    get match() { return match; },
    get state() { return gameState; },
    get elapsed() { return elapsed; },
    start: startGame,
    noteDeath: noteDeath,
    arena: arena,
    projectiles: projectiles, combat: combat,
    input: input,
    renderer: renderer,
    scene: scene,
    camera: camera,
    // Für Tests/Messungen: adaptive Render-Skala festsetzen und Zähler zurücksetzen
    setRenderScale: function (v) {
      renderScale = Math.min(1, Math.max(0.5, Number(v) || 1));
      applyRenderScale();
      slowRun = 0;
      fastRun = 0;
      frameEma = 16;
    }
  };
})();
