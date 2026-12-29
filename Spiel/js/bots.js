/* NULLSPUR · Bots
   KI-Gegner, die sich bewegen, zielen und schießen.

   Modell-Pool: Bot-Figuren werden einmal gebaut und über alle Wellen (und
   Neustarts) hinweg wiederverwendet. Zwischen den Wellen ruhen sie im Pool:
   aus Szene und LOD-Registrierung entfernt (GCLod.remove), aber Geometrie/
   Material bleiben bestehen. Beim Wellenstart holt spawnWave die Figuren per
   charId aus dem Pool und setzt nur Zustand zurück (spawnAt + Kill/Score-
  /reset) – kein synchroner Modellbau mehr, kein ~900-ms-Ruckler.
   Pre-Warm: Während des Countdowns und der Wave-Breaks baut prewarmTick()
   pro Frame höchstens EIN fehlendes Modell vorab (in eine nie gerenderte
   Hilfs-Szene), sodass Wellenstarts komplett aus dem Pool bedienen.
   Baureihenfolge orientiert sich an den Wellen (Welle 1 zuerst), damit auch
   auf langsamen Rechnern die ersten Wellen abgedeckt sind.
   Klassisches Skript: window.BotManager */
(function () {
  const CFG = window.SPECONFIG;
  const CHAR_IDS = ['kipp', 'odra', 'vesper', 'nyxa', 'korvax', 'vanta'];
  const POOL_MAX = 8; // Ruhe-Figuren obere Grenze (Safety-Net; real ≤ 6)

  // Bewegungs-Tuning der KI (Zusammenarbeit mit Fighter.separate in fighter.js):
  const CLOSE_DIST = 1.6;     // Unter diesem Abstand wird das Ziel umkreist
                              // statt angelaufen (sonst fährt der Bot fest).
  const AVOID_DIST = 1.8;     // Wahrnehmungs-Radius für Hindernisse im Pfad.
  const AVOID_WEIGHT = 0.9;   // Stärke der tangentialen Ausweich-Komponente
                              // (relativ zum moveSpeed). Harte Überlappungen
                              // löst weiterhin Fighter.separate.

  // Geteilter Pool über alle BotManager-Instenzen hinweg (überlebt Neustarts über
  // returnToMenu/startGame), damit auch das zweite Spiel keine Modelle neu baut.
  const POOL = [];
  let warmScene = null; // Hilfs-Szene für Vorab-Bau (Holder hängt nie an der Haupt-Szene)

  // Für Tests/Messungen: wie oft wurde tatsächlich gebaut vs. aus dem Pool genommen
  const stats = { builds: 0, poolHits: 0, poolMisses: 0, warmed: 0, disposed: 0, buildMsTotal: 0, buildCount: 0 };

  function BotManager(opts) {
    this.T = opts.T;
    this.scene = opts.scene;
    this.arena = opts.arena;
    this.bots = [];
    this.targets = []; // Referenzen auf Spieler/Bots, die Bots angreifen
    this.onBotKilled = opts.onBotKilled || function () {};
    this.trace = opts.trace;
    this.onBotFired = opts.onBotFired || function () {};
    this.time = 0;
  }

  BotManager.prototype.setTargets = function (targets) {
    this.targets = targets;
  };

  // --- Modell-Pool -----------------------------------------------------------

  // Figur aus Szene + Figuren-Registrierung nehmen, aber GPU-Ressourcen behalten
  // (Wiederverwendung). Proxys gibt es nicht mehr (siehe lod.js).
  function retireFighter(f) {
    if (window.GCLod) window.GCLod.remove(f);
    if (f.holder && f.holder.parent) f.holder.parent.remove(f.holder);
    if (f.holder) f.holder.visible = false;
    f.alive = false;
    f.respawnTimer = 0;
    if (POOL.length >= POOL_MAX) {
      const old = POOL.shift();
      if (old) { old.dispose(); stats.disposed++; } // Pool voll: älteste entsorgen
    }
    POOL.push(f);
  }

  // Vorab-Bau in einer separaten, nie gerenderten Szene. Der Fighter-Constructor
  // hängt den Holder an warmScene und meldet bei GCLod an – beides wird sofort
  // wieder entfernt, die Figur ist weder sichtbar noch in der LOD-Registrierung.
  function buildWarm(charId, T, arena) {
    if (!warmScene) warmScene = new T.Scene();
    const t0 = performance.now();
    const f = new window.Fighter({
      T: T, scene: warmScene, arena: arena,
      charId: charId, isPlayer: false, team: 1, name: 'WARM'
    });
    stats.buildMsTotal += performance.now() - t0;
    stats.buildCount++;
    if (window.GCLod) window.GCLod.remove(f); // LOD-Eintrag + Proxy wieder raus
    f.holder.visible = false;
    f.alive = false;
    stats.warmed++;
    if (POOL.length >= POOL_MAX) {
      const old = POOL.shift();
      if (old) { old.dispose(); stats.disposed++; }
    }
    POOL.push(f);
    return f;
  }

  // Figur für den Einsatz holen: Pool-Treffer (charId muss passen) oder, falls
  // der Pool leer ist (z. B. Welle 1 vor Pre-Warm-Abschluss), einmal synchron
  // bauen – wie bisher. Zustand für den Neueinsatz zurücksetzen.
  BotManager.prototype._acquire = function (charId, name) {
    let f = null;
    for (let i = POOL.length - 1; i >= 0; i--) {
      if (POOL[i].charId === charId) { f = POOL.splice(i, 1)[0]; break; }
    }
    if (f) {
      stats.poolHits++;
      // Pool-Figuren wurden in der Vorab-Szene (warmScene) gebaut; jetzt gehört
      // die Figur zur echten Szene.
      f.scene = this.scene;
      this.scene.add(f.holder);
      if (window.GCLod) window.GCLod.add(f);
      // Pose/Material-Status setzt die Modell-Animation beim nächsten update()
      // aus den Pose-Parametern; Leben/Schild/Position/Timer resettet spawnAt().
      f.name = name;
      f.kills = 0; f.deaths = 0; f.score = 0;
      f.lastHitTime = -99;
      f.dodgeDir.set(0, 0, 0);
    } else {
      stats.poolMisses++;
      const t0 = performance.now();
      f = new window.Fighter({
        T: this.T, scene: this.scene, arena: this.arena,
        charId: charId, isPlayer: false, team: 1, name: name
      });
      stats.buildMsTotal += performance.now() - t0;
      stats.buildCount++;
      stats.builds++;
    }
    return f;
  };

  BotManager.prototype.spawnWave = function (count, excludeIds, wave, player) {
    // Waffen je Welle: erst Karabiner, dann Schrot, ab Welle 3 auch Scharfschützen
    const kit = ['Wespenstich', 'Drossel', 'Wespenstich', 'Langeder Atempause', 'Wespenstich', 'Drossel'];
    // Alte Bots in den Pool legen (kein Dispose – Modelle bleiben wiederverwendbar)
    for (const b of this.bots) retireFighter(b.fighter);
    this.bots = [];

    const available = CHAR_IDS.filter(id => !excludeIds || excludeIds.indexOf(id) < 0);
    for (let i = 0; i < count; i++) {
      const charId = available[i % available.length] || CHAR_IDS[i % CHAR_IDS.length];
      let spawn = null, far = -1; // von sechs Plätzen den mit dem größten Abstand zum Spieler
      for (let k = 0; k < 6; k++) { const c = this.arena.randomSpawn(8), d = player ? Math.hypot(c.x - player.pos.x, c.z - player.pos.z) : 1; if (d > far) { far = d; spawn = c; } }
      const fighter = this._acquire(charId, 'BOT-' + (i + 1));
      fighter.spawnAt(spawn.x, spawn.z, Math.random() * Math.PI * 2);
      const weapon = (wave || 1) < 2 ? kit[0] : (wave < 3 ? kit[i % 2] : kit[i % kit.length]);
      if (fighter.weapon !== weapon) fighter.setWeapon(weapon);
      fighter.onKilled = function (victim) {
        // Tod über game.js registrieren: dort entscheidet handleDeath, ob der
        // Kill schon durch den Projektil-Treffer (onHit) gezählt wurde, damit
        // registerKill nicht doppelt und nicht ohne Schuldigen aufgerufen wird.
        if (window.Game && window.Game.noteDeath) {
          window.Game.noteDeath(victim);
        } else if (window.Game && window.Game.match) {
          window.Game.match.registerKill(null, victim);
        }
      };
      const bot = {
        fighter: fighter,
        state: 'chase',       // chase | aim | strafe
        stateTimer: 0,
        target: null,
        strafeDir: Math.random() < 0.5 ? -1 : 1,
        nextFireTime: this.time + 0.5 + Math.random() * 1.0,
        // Persistenter Ziel-Fehler statt Zufall pro Tick (sonst zuckt die Blickrichtung mit 60 Hz)
        aimErr: (Math.random() - 0.5) * CFG.bots.aimError,
        aimErrTimer: 0.6 + Math.random() * 0.8,
        seen: 0, los: false, losIn: Math.random() * 0.2, burst: 0, pause: 1 + Math.random() * 1.5
      };
      this.bots.push(bot);
    }
  };

  // Alle aktiven Bots in den Pool zurücklegen (Neustart/Zurück-ins-Menü):
  // LOD-Abmeldung + raus aus der Szene, Modelle bleiben erhalten.
  BotManager.prototype.retireBots = function () {
    for (const b of this.bots) retireFighter(b.fighter);
    this.bots = [];
  };

  // Vorab-Bau fehlender Modelle – pro Aufruf höchstens EINE Figur (verteilt die
  // Baukosten über viele Frames). Zielbestand: jede verfügbare Figur 1×, plus
  // available[0] 2× (Welle 5 hat 6 Bots bei 5 Figuren – eine dupliziert sich).
  // Baureihenfolge = Wellenreihenfolge (Welle 1 bekommt ihre Figuren zuerst).
  BotManager.prototype.prewarmTick = function (excludeIds) {
    const available = CHAR_IDS.filter(id => !excludeIds || excludeIds.indexOf(id) < 0);
    if (!available.length) return;
    const have = Object.create(null);
    for (const f of POOL) have[f.charId] = (have[f.charId] || 0) + 1;
    for (const b of this.bots) {
      const id = b.fighter.charId;
      have[id] = (have[id] || 0) + 1;
    }
    // Slots in Baureihenfolge: erst alle Figuren 1× (Wellen 1–5 decken ab),
    // dann die Duplikat-Kopie von available[0] (nur für Welle 5 nötig).
    for (let i = 0; i < available.length; i++) {
      if ((have[available[i]] || 0) < 1) { buildWarm(available[i], this.T, this.arena); return; }
    }
    if ((have[available[0]] || 0) < 2) { buildWarm(available[0], this.T, this.arena); return; }
  };

  BotManager.prototype.update = function (dt, now) {
    this.time = now;
    for (const bot of this.bots) {
      const f = bot.fighter;
      if (!f.alive) {
        f.update(dt, now, null);
// Besiegte Gegner bleiben bis zur nächsten Welle weg: die Welle lässt sich räumen.
        continue;
      }

      // Ziel suchen (nächster lebender Spieler oder Bot aus targets)
      let bestTarget = null, bestDist = Infinity;
      for (const t of this.targets) {
        if (!t.alive || t === f) continue;
        const dx = t.pos.x - f.pos.x, dz = t.pos.z - f.pos.z;
        const d = dx * dx + dz * dz;
        if (d < bestDist) { bestDist = d; bestTarget = t; }
      }
      bot.target = bestTarget;

      if (!bestTarget) {
        f.update(dt, now, null);
        continue;
      }

      const dx = bestTarget.pos.x - f.pos.x;
      const dz = bestTarget.pos.z - f.pos.z;
      const dist = Math.sqrt(dx * dx + dz * dz);
      const dirX = dx / (dist || 1);
      const dirZ = dz / (dist || 1);

      // Zustand: chase wenn weit, strafe wenn nah
      bot.stateTimer -= dt;
      if (bot.stateTimer <= 0) {
        bot.state = dist > 10 ? 'chase' : (Math.random() < 0.3 ? 'chase' : 'strafe');
        bot.stateTimer = 1.5 + Math.random() * 2;
        if (bot.state === 'strafe' && Math.random() < 0.5) bot.strafeDir *= -1;
      }

      let moveX = 0, moveZ = 0;
      const perpX = -dirZ * bot.strafeDir;
      const perpZ = dirX * bot.strafeDir;
      if (bot.state === 'chase' && dist < CLOSE_DIST) {
        // Sehr nah am Ziel: nicht weiter auflaufen (das führt zum Festfahren
        // gegen Fighter.separate), sondern umkreisen – nur quer zur Zielrichtung.
        moveX = perpX * CFG.bots.moveSpeed;
        moveZ = perpZ * CFG.bots.moveSpeed;
      } else if (bot.state === 'chase') {
        // Auf Ziel zu bewegen (Scharfschützen halten Abstand)
        moveX = dirX * CFG.bots.moveSpeed;
        moveZ = dirZ * CFG.bots.moveSpeed;
      } else {
        // Seitwärts straffen, dabei auf Abstand halten
        const far = f.weapon === 'Drossel' ? 6 : 12, near = f.weapon === 'Drossel' ? 3 : f.weapon === 'Wespenstich' ? 7 : 12;
        const approach = dist > far ? 1 : (dist < near ? -0.5 : 0);
        moveX = (perpX + dirX * approach) * CFG.bots.moveSpeed;
        moveZ = (perpZ + dirZ * approach) * CFG.bots.moveSpeed;
      }

      // Tangential-Ausweich-Manöver: steht eine Figur oder Säule im Pfad,
      // wird die Bewegung seitlich abgelenkt statt gerade dagegenzulaufen.
      // Der Bot so um das Hindernis herum; harte Überlappungen löst weiterhin
      // Fighter.separate (game.js), diese Komponente verhindert nur das
      // Festfahren an Wänden/Säulen/verbündeten Figuren.
      const mlen = Math.hypot(moveX, moveZ);
      if (mlen > 0.001) {
        const mdx = moveX / mlen, mdz = moveZ / mlen;
        let avoidX = 0, avoidZ = 0;
        const consider = function (ox, oz, orad) {
          const rx = ox - f.pos.x, rz = oz - f.pos.z;
          const hyp = Math.hypot(rx, rz);
          const od = hyp - orad;
          if (od > AVOID_DIST) return;
          // Nur ablenken, wenn das Hindernis vorne liegt (bei exakter
          // Deckung gibt es keine Vorzugsrichtung → dann nicht ausweichen).
          if (hyp < 0.0001) return;
          const fdot = (rx * mdx + rz * mdz) / hyp;
          if (fdot < 0.25) return;
          // Senkrechte wählen, die zur aktuellen Bewegungsrichtung passt,
          // damit der Bot nicht plötzlich die Seite wechselt.
          let px = -rz / hyp, pz = rx / hyp;
          if (px * mdx + pz * mdz < 0) { px = -px; pz = -pz; }
          // näher = stärker; bei bereits überlappenden Figuren (od < 0)
          // volle Stärke, damit der Bot tangential wegrutscht statt festzufahren.
          const w = Math.max(0, Math.min(1, (AVOID_DIST - od) / AVOID_DIST));
          avoidX += px * w; avoidZ += pz * w;
        };
        for (const t of this.targets) {
          if (!t.alive || t === f) continue;
          consider(t.pos.x, t.pos.z, (t.radius || 0.5) + (f.radius || 0.5));
        }
        if (this.arena && this.arena.pillars) {
          for (const p of this.arena.pillars) {
            if (!p) continue;
            consider(p.x, p.z, p.radius);
          }
        }
        const alen = Math.hypot(avoidX, avoidZ);
        if (alen > 0.001) {
          moveX += (avoidX / alen) * AVOID_WEIGHT * CFG.bots.moveSpeed;
          moveZ += (avoidZ / alen) * AVOID_WEIGHT * CFG.bots.moveSpeed;
        }
      }

      // Blickrichtung auf Ziel (mit Fehler). Der Fehler bleibt eine Weile stehen
      // und die Yaw wird weich nachgeführt – kein Zittern mehr (vorher wurde die
      // Yaw jeden Simulationsschritt neu ausgewürfelt).
      bot.aimErrTimer -= dt;
      if (bot.aimErrTimer <= 0) {
        bot.aimErr = (Math.random() - 0.5) * CFG.bots.aimError;
        bot.aimErrTimer = 0.8 + Math.random() * 1.2;
      }
      const aimYaw = Math.atan2(dx, dz) + bot.aimErr;

      // Schießen: nur mit freier Sicht, nach Reaktionszeit und in kurzen Salven.
      // Höchstens drei Gegner feuern gleichzeitig.
      const st = window.NULLSPUR_WEAPONS.statsOf(f.weapon), rail = !st.speed, shot1 = rail || st.pellets > 1;
      bot.losIn -= dt;
      if (bot.losIn <= 0) {
        bot.losIn = 0.2; const lx = dx, ly = bestTarget.pos.y + 1.2 - f.pos.y - 1.45, lz = dz, l = Math.hypot(lx, ly, lz) || 1;
        bot.los = !this.trace || this.trace(f.pos.x, f.pos.y + 1.45, f.pos.z, lx / l, ly / l, lz / l, l) >= l;
      }
      bot.seen = bot.los ? bot.seen + dt : Math.max(0, bot.seen - dt * 0.5);
      if (bot.los && bot.seen > CFG.bots.reactTime && (st.pellets === 1 || dist < 13)) {
        if (bot.burst <= 0) {
          bot.pause -= dt;
          let busy = 0; for (const b of this.bots) if (b !== bot && b.fighter.alive && b.burst > 0) busy++;
          if (bot.pause <= 0 && busy < 3) { bot.burst = shot1 ? 1 : 3 + Math.floor(Math.random() * 4); bot.wind = rail ? 0.7 : 0; }
        } else if (bot.wind > 0) {
          bot.wind -= dt; const m = f.getMuzzle().origin, C = window.Game && window.Game.combat;
          if (C && Math.random() < dt * 30) C.fx.spark(1, m.x, m.y, m.z, 0, 0, 0, 0, 0x7cc8ff, 9 * (1 - bot.wind), 0.09, 0.35, 0); // Ladeblitz warnt vor dem Schuss
        } else if (f.fireCooldown <= 0) {
          const m = f.getMuzzle(), e = CFG.bots.aimError * (rail ? 0.45 : 0.75) * Math.max(0.4, 1.3 - bot.seen * 0.2);
          const aimDir = bestTarget.pos.clone(); aimDir.y += 1.1; aimDir.sub(m.origin).normalize();
          aimDir.x += (Math.random() - 0.5) * e; aimDir.y += (Math.random() - 0.5) * e * 0.6; aimDir.z += (Math.random() - 0.5) * e; aimDir.normalize();
          this.onBotFired(f, m.origin, aimDir);
          f.fireCooldown = st.cd * 1.15;
          if (--bot.burst <= 0) bot.pause = CFG.bots.fireCdMin + Math.random() * (CFG.bots.fireCdMax - CFG.bots.fireCdMin) + (shot1 ? 0.6 : 0);
        }
      } else if (!bot.los) { bot.burst = 0; bot.wind = 0; }

      // Dodge gelegentlich (bei Bots mit halber Geschwindigkeit: dodgeSpeedMul)
      if (Math.random() < dt * 0.3 && f.dodgeCooldown <= 0) {
        if (f.tryDodge(perpX, perpZ)) {
          const dodgeMul = CFG.bots.dodgeSpeedMul != null ? CFG.bots.dodgeSpeedMul : 1;
          f.dodgeDir.multiplyScalar(dodgeMul);
        }
      }

      f.update(dt, now, { moveX: moveX, moveZ: moveZ, sprint: false, jump: false, face: aimYaw, ready: bot.los, aimYaw: aimYaw, aimPitch: bestTarget ? -Math.atan2(bestTarget.pos.y + 1.1 - f.pos.y - 1.35, Math.hypot(bestTarget.pos.x - f.pos.x, bestTarget.pos.z - f.pos.z)) : 0 });
    }
  };

  BotManager.prototype.getAliveCount = function () {
    return this.bots.filter(b => b.fighter.alive).length;
  };

  BotManager.prototype.getTotalCount = function () {
    return this.bots.length;
  };

  // Für Tests/Messungen
  BotManager.poolSize = function () { return POOL.length; };
  BotManager.stats = stats;

  window.BotManager = BotManager;
})();