/* NULLSPUR · Kämpfer (Basisklasse für Spieler und Bots)
   Verwaltet Modell, Leben/Schild, Bewegung, Schuss und Respawn.
   Klassisches Skript: window.Fighter */
(function () {
  const CFG = window.SPECONFIG;
  const V3 = window.THREE ? window.THREE.Vector3 : null;
  // Gangphase (rad/s): ×3 gegenüber 8, passend zum verdoppelten Lauftempo.
  // Wird nur mit st.walk multipliziert → bei Stillstand (walk = 0) steht die Beinanimation.

  function Fighter(opts) {
    this.T = opts.T;
    this.scene = opts.scene;
    this.arena = opts.arena;
    this.charId = opts.charId;
    this.weapon = opts.weapon || 'Wespenstich';
    this.def = window.GC.chars[opts.charId];
    this.isPlayer = !!opts.isPlayer;
    this.team = opts.team || 0;
    this.name = opts.name || opts.charId;

    // Gewählte Waffe aus dem Hauptmenü: Überschreibt das Standard-Shot des Charakters.
    // Mapping der Hauptmenü-Waffen auf die Shot-Definitionen der Charaktere.
    // Primärquelle: NULLSPUR_WEAPONS.visuals (js/weapons.js); Fallback hier, falls
    // weapons.js nicht geladen ist.
    if (this.weapon && this.def) {
      const WCFGv = window.NULLSPUR_WEAPONS;
      const WEAPON_SHOTS = {
        'Wespenstich': { name: 'Wespenstich', type: 'wasp', color: 0xffd24a, sound: 'wasp', cd: 0.28, life: 0.85, speed: 54, flash: 0.5 },
        'Drossel': { name: 'Drossel', type: 'scatter', color: 0xffaa44, sound: 'scatter', cd: 0.55, life: 0.55, speed: 40, flash: 0.7 },
        'Langeder Atempause': { name: 'Langeder Atempause', type: 'rail', color: 0x88ccff, sound: 'rail', cd: 0.9, life: 1.2, speed: 80, flash: 0.8 }
      };
      const shot = (WCFGv && WCFGv.visualOf && WCFGv.visualOf(this.weapon) && WCFGv.visualOf(this.weapon).shot)
        || WEAPON_SHOTS[this.weapon];
      if (shot) {
        this.def = Object.assign({}, this.def, { shot: shot });
      }
    }

    const cls = CFG.classes[this.charId] || CFG.classes.kipp;
    const hpMul = this.isPlayer ? 1 : CFG.bots.healthMul;
    const shMul = this.isPlayer ? 1 : CFG.bots.shieldMul;

    this.maxHealth = Math.round(cls.health * hpMul);
    this.maxShield = Math.round(cls.shield * shMul);
    this.health = this.maxHealth;
    this.shield = this.maxShield;
    this.damage = cls.damage;
    this.speedMul = cls.speedMul;
    this.color = cls.color;

    // Kollisions-Radius für die Figuren-Separation (Fighter.separate):
    // Spieler nach Konfiguration (0.45 m), Bots etwas größer (0.5 m).
    this.radius = (opts.radius != null) ? opts.radius
      : (this.isPlayer ? CFG.player.radius : 0.5);

    // Position
    this.pos = new this.T.Vector3(0, 0, 0);
    this.vel = new this.T.Vector3();
    // Letzter Simulationsschritt (für Render-Interpolation in game.js: glatte
    // Bewegung zwischen den festen 60-Hz-Schritten, kein Ruckeln/Zittern auf
    // Displays mit anderer Bildrate)
    this.prevPos = new this.T.Vector3(0, 0, 0);
    this.prevYaw = 0;
    this.yaw = 0;
    this.vy = 0;
    this.onGround = true;
    // Sprungzustand (normaler Sprung + Doppelsprung/Boost, siehe js/jump.js)
    this.jumpState = window.NullspurJump ? window.NullspurJump.createState() : null;
    this.boostJumps = 0;

    // Zustände
    this.alive = true;
    this.respawnTimer = 0;
    this.invulnTimer = 0;
    this.lastHitTime = -99;
    this.dodgeTimer = 0;
    this.dodgeCooldown = 0;
    this.dodgeDir = new this.T.Vector3();
    this.fireCooldown = 0;
    this.tauntTimer = 0;   // >0: Taunt-Tanz läuft noch (Sekunden, nur Spieler)
    this.kills = 0;
    this.deaths = 0;
    this.score = 0;

    // Munition: festes Magazin je Waffe (config.js / js/weapons.js). Leer =>
    // automatisches Nachladen (Reload-Delay); währenddessen kein Schuss möglich.
    const WCFG = CFG.weapons || { reloadMs: 2000, defaultMag: 20, mags: { 'Wespenstich': 20, 'Drossel': 12, 'Langeder Atempause': 12 }, magSize: null };
    this.magSize = WCFG.magSize ? WCFG.magSize(this.weapon) : (WCFG.mags[this.weapon] || WCFG.defaultMag);
    this.mag = this.magSize;
    this.reloading = false;
    this.reloadT = 0;

    // Modell
    this.holder = new this.T.Group();
    this.holder.userData.gxDyn = true;
    this.scene.add(this.holder);
    this.model = null;
    this._buildModel();
    // Figuren-Registrierung (lod.js): alle lebenden Figuren laufen als volles Modell
    if (window.GCLod) window.GCLod.add(this);
  }

  Fighter.prototype._buildModel = function () {
    if (!this.def || !this.def.build) return;
    try {
      this.model = this.def.build(this.T, this.holder);
      if (this.model.muzzle) this.model.muzzle.visible = false;
      if (window.GCOptimize) {
        try {
          const saved = window.GCOptimize.optimizeCharacter(this.T, this.model, this.holder);
          if (saved) console.info('[Opt] Charakter-Draw-Calls gespart:', saved);
        } catch (err) { console.warn('[Opt] Optimierung fehlgeschlagen:', err); }
      }
      // Gewählte Waffe als eigenes 3D-Modell an die Waffengruppe hängen
      if (this.weapon && window.NULLSPUR_WEAPON_MODELS) {
        try {
          // Spieler: alle Waffen vorab bauen, damit der Wechsel im Kampf nicht ruckelt
          if (this.isPlayer) for (const n of window.NULLSPUR_WEAPONS.order) window.NULLSPUR_WEAPON_MODELS.apply(this.T, this.model, n);
          window.NULLSPUR_WEAPON_MODELS.apply(this.T, this.model, this.weapon);
        }
        catch (err) { console.warn('[Waffenmodell] Anhängen fehlgeschlagen:', err); }
      }
    } catch (e) {
      console.error('Modell-Fehler ' + this.charId + ':', e);
      // Fallback: einfacher Kasten
      const box = new this.T.Mesh(
        new this.T.BoxGeometry(0.6, 1.8, 0.4),
        new this.T.MeshStandardMaterial({ color: this.color })
      );
      box.position.y = 0.9;
      this.holder.add(box);
      this.model = { height: 1.8, centerY: 0.9, muzzle: null, update: function () {} };
    }
  };

  Fighter.prototype.spawnAt = function (x, z, yaw) {
    this.pos.set(x, 0, z);
    this.yaw = yaw || 0;
    this.prevPos.copy(this.pos);
    this.prevYaw = this.yaw;
    this.vel.set(0, 0, 0);
    this.vy = 0;
    this.onGround = true;
    if (window.NullspurJump) window.NullspurJump.reset(this.jumpState);
    this.boostJumps = 0;
    this.alive = true;
    this.health = this.maxHealth;
    this.shield = this.maxShield;
    this.respawnTimer = 0;
    this.invulnTimer = 1.0; // kurze Spawn-Unverwundbarkeit
    this.dodgeTimer = 0;
    this.dodgeCooldown = 0;
    this.fireCooldown = 0;
    this.tauntTimer = 0; // Taunt-Tanz endet mit dem Tod/Respawn
    // Munition beim Respawn neu: Magazin voll, kein Nachladen läuft.
    this.mag = this.magSize;
    this.reloading = false;
    this.reloadT = 0;
    // Tod-Registrierung zurücksetzen (einmal pro Tod, siehe game.js handleDeath);
    // kills/score bleiben bei Respawn innerhalb einer Welle erhalten.
    this._deathHandled = false;
    this._deathPending = null;
    this.holder.visible = true;
    this.holder.position.copy(this.pos);
    this.holder.rotation.set(0, this.yaw, 0);
  };

  Fighter.prototype.takeDamage = function (amount, now) {
    if (!this.alive || this.invulnTimer > 0) return false;
    let remaining = amount;
    if (this.shield > 0) {
      const absorbed = Math.min(this.shield, remaining);
      this.shield -= absorbed;
      remaining -= absorbed;
    }
    if (remaining > 0) {
      this.health -= remaining;
    }
    this.lastHitTime = now;
    // Treffer-Feedback: kleine rote Blutwolke an der Brust (lokal, ~500 ms, siehe GC.FX.blood)
    if (window.GC && GC.FX && GC.FX.blood) GC.FX.blood(this.pos.x, this.pos.y + 1.15, this.pos.z);
    // Kill-Event auslösen
    if (this.health <= 0) {
      this.health = 0;
      this.alive = false;
      this.tauntTimer = 0; // Tod beendet einen laufenden Taunt-Tanz sofort
      this.deaths++;
      this.respawnTimer = CFG.player.respawnTime;
      this.holder.visible = false;
      if (this.onKilled) this.onKilled(this);
      return 'killed';
    }
    return 'hit';
  };

  Fighter.prototype.tryDodge = function (dirX, dirZ) {
    if (!this.alive || this.dodgeCooldown > 0 || this.dodgeTimer > 0) return false;
    this.dodgeTimer = CFG.player.dodgeDuration;
    this.dodgeCooldown = CFG.player.dodgeCooldown;
    this.invulnTimer = Math.max(this.invulnTimer, CFG.player.dodgeInvuln);
    this.dodgeDir.set(dirX, 0, dirZ).normalize();
    return true;
  };

  // Sprung per Tastendruck: am Boden der normale Sprung, in der Luft bei
  // Doppeldruck (zweiter Druck innerhalb des Fensters) sofort der Boost-Sprung
  // mit 2,5-facher Höhe. Pro Sprung nur einmal; nach der Landung wieder frei.
  // Gibt 'normal', 'boost' oder null zurück.
  Fighter.prototype.tryJump = function (now) {
    const J = window.NullspurJump;
    const t = now == null ? performance.now() : now;
    if (!J || !this.jumpState) {
      if (!this.onGround) return null;
      this.vy = CFG.player.jumpSpeed;
      this.onGround = false;
      return 'normal';
    }
    const dt = this._lastDt > 0 ? this._lastDt : 1 / 60;
    const res = J.press(this.jumpState, this.onGround, t, this.pos.y, CFG.player.jumpSpeed, CFG.player.gravity);
    if (res === 'normal') {
      this.vy = CFG.player.jumpSpeed;
      this.onGround = false;
    } else if (res === 'boost') {
      this.vy = J.boostVelocity(this.jumpState, this.pos.y, CFG.player.jumpSpeed, CFG.player.gravity, dt);
      this.onGround = false;
      this.boostJumps = (this.boostJumps || 0) + 1;
    }
    return res;
  };

  // Taunt-Tanz (F): startet einen 3-Sekunden-Tanz, solange kein Tanz läuft.
  // Bewegung/Sprung/Dodge/Schuss bricht ihn über cancelTaunt() sofort ab (game.js).
  Fighter.prototype.startTaunt = function (duration) {
    if (!this.alive || this.dodgeTimer > 0 || this.tauntTimer > 0) return false;
    const d = (duration > 0) ? duration : ((CFG.player && CFG.player.tauntDuration) || 3.0);
    this.tauntTimer = d;
    return true;
  };

  Fighter.prototype.cancelTaunt = function () {
    if (this.tauntTimer > 0) { this.tauntTimer = 0; return true; }
    return false;
  };

  Fighter.prototype.isTaunting = function () {
    return this.alive && this.tauntTimer > 0;
  };

  // Waffe im Spiel wechseln (Modell wird je Figur zwischengespeichert)
  Fighter.prototype.setWeapon = function (name) {
    this.weapon = name; this.magSize = window.NULLSPUR_WEAPONS.magSize(name); this.mag = this.magSize; this.reloading = false;
    const v = window.NULLSPUR_WEAPONS.visualOf(name); if (v && this.def) this.def = Object.assign({}, this.def, { shot: v.shot });
    if (this.model && window.NULLSPUR_WEAPON_MODELS && window.NULLSPUR_WEAPON_MODELS.apply(this.T, this.model, name) && window.ArenaGfx && window.ArenaGfx.ready) window.ArenaGfx.patchTree(this.holder, true);
  };

  Fighter.prototype.canFire = function () {
    // Nur Bots; der Spieler schießt über js/combat.js. Kein Schuss während des Nachladens und nicht mit leerem Magazin.
    return this.alive && this.fireCooldown <= 0 && !this.reloading && this.mag > 0;
  };

  Fighter.prototype.onFired = function () {
    const shot = this.def && this.def.shot;
    this.fireCooldown = shot ? shot.cd : 0.3;
    // Magazin leeren -> automatisch nachladen (2 s, siehe config.js).
    this.mag = Math.max(0, this.mag - 1);
    if (this.mag <= 0 && !this.reloading) this.startReload();
  };

  Fighter.prototype.startReload = function () {
    if (this.reloading) return;
    this.reloading = true;
    const cfg = window.SPECONFIG && window.SPECONFIG.weapons;
    this.reloadT = ((cfg && cfg.reloadMs) || 2000) / 1000;
  };

  Fighter.prototype.getMuzzle = function () {
    const origin = new this.T.Vector3();
    const dir = new this.T.Vector3(0, 0, 1);
    // Standard: Mündung in Brusthöhe vor dem Körper
    origin.copy(this.pos).add(new this.T.Vector3(0, 1.3, 0));
    dir.set(Math.sin(this.yaw), 0, Math.cos(this.yaw));
    const gun = this.model && this.model.weapon, tip = (gun && gun.userData.muzzle) || (this.model && this.model.muzzle);
    if (tip) {
      tip.updateWorldMatrix(true, false);
      const p = new this.T.Vector3().setFromMatrixPosition(tip.matrixWorld);
      if (p.distanceTo(this.pos) < 3.2) origin.copy(p);
    }
    return { origin: origin, dir: dir };
  };

  Fighter.prototype.update = function (dt, now, input) {
    if (!this.alive) {
      this.respawnTimer -= dt;
      return;
    }

    // Timer
    if (this.invulnTimer > 0) this.invulnTimer -= dt;
    if (this.dodgeCooldown > 0) this.dodgeCooldown -= dt;
    if (this.fireCooldown > 0) this.fireCooldown -= dt;
    // Taunt-Tanz läuft genau seine Dauer (3 s) und endet dann von selbst.
    if (this.tauntTimer > 0) this.tauntTimer = Math.max(0, this.tauntTimer - dt);
    // Bots: nach Ablauf des Delays ist das Magazin wieder voll (Spieler: js/combat.js).
    if (this.reloading && !this.isPlayer) {
      this.reloadT -= dt;
      if (this.reloadT <= 0) {
        this.reloading = false;
        this.mag = this.magSize;
      }
    }

    // Schild-Regeneration
    if (now - this.lastHitTime > CFG.player.shieldRegenDelay && this.shield < this.maxShield) {
      this.shield = Math.min(this.maxShield, this.shield + CFG.player.shieldRegenRate * dt);
    }

    // Bewegung
    // Bot-Kompensation: CFG.player.* sind Spieler-Werte (Faktor 2). Bots nutzen
    // dieselbe update()-Funktion, daher wird ihr Tempo durch 2 geteilt, damit
    // ihre bisherige Geschwindigkeit (z. B. moveSpeed 1.6 in bots.js) erhalten bleibt.
    // Bei Dodge wird zusätzlich CFG.bots.dodgeSpeedMul (0.5) auf dodgeDir angewendet
    // (bots.js), deshalb nur die yürü-Speed kompensiert, nicht die Dodge-Speed.
    const botSpeedComp = this.isPlayer ? 1 : 0.5;
    let moveX = 0, moveZ = 0;
    if (this.dodgeTimer > 0) {
      this.dodgeTimer -= dt;
      const speed = CFG.player.dodgeSpeed * Math.max(0, this.dodgeTimer / CFG.player.dodgeDuration);
      moveX = this.dodgeDir.x * speed;
      moveZ = this.dodgeDir.z * speed;
    } else if (input) {
      const sprint = input.sprint;
      const speed = (sprint ? CFG.player.sprintSpeed : CFG.player.walkSpeed) * botSpeedComp * this.speedMul;
      moveX = input.moveX * speed;
      moveZ = input.moveZ * speed;
      if (input.moveX || input.moveZ) {
        const targetYaw = Math.atan2(input.moveX, input.moveZ);
        if (input.face === undefined) {
          // Bots drehen sich weich zur Bewegungsrichtung statt jeden Tick zu schnappen
          let dy = targetYaw - this.yaw;
          dy = Math.atan2(Math.sin(dy), Math.cos(dy));
          this.yaw += dy * Math.min(1, dt * 10);
        }
      }
    }

    // Blickrichtung vorgegeben (Zielen/Schießen): weich dorthin drehen, Beine laufen seitlich/rückwärts
    if (input && input.face !== undefined) {
      const df = input.face - this.yaw;
      this.yaw += Math.atan2(Math.sin(df), Math.cos(df)) * Math.min(1, dt * (this.isPlayer ? 26 : 9));
    }

    this.pos.x += moveX * dt;
    this.pos.z += moveZ * dt;
    // Eigener Radius (Spieler 0.45, Bots 0.5) – passt zur Prüfung in Fighter.separate,
    // sonst dürften Bots 5 cm näher an Wand/Säule/Kern als die Separation annimmt.
    this.arena.clamp(this.pos, this.radius != null ? this.radius : CFG.player.radius);

    // Springen
    this._lastDt = dt; this._now = now;
    if (input && input.jump && this.onGround) this.tryJump();
    if (!this.onGround) {
      this.vy -= CFG.player.gravity * dt;
      this.pos.y += this.vy * dt;
      if (this.pos.y <= 0) {
        this.pos.y = 0;
        this.vy = 0;
        this.onGround = true;
        // Landung: Doppelsprung wieder freigeben (pro Sprung nur einmal).
        if (window.NullspurJump) window.NullspurJump.reset(this.jumpState);
      }
    }

    // Modell-Animation
    const since = now - (this.kickAt === undefined ? -9 : this.kickAt), heavy = window.NULLSPUR_WEAPONS.statsOf(this.weapon).cd > 0.5;
    const readyTo = (input && input.ready) || since < 1.2 ? 1 : 0.4;
    this.ready = (this.ready === undefined ? 0.4 : this.ready) + (readyTo - (this.ready || 0.4)) * Math.min(1, dt * 14);
    const LOCO = window.NULLSPUR_LOCO, move = LOCO.step(this, dt, !this.onGround);
    if (input && input.aimYaw !== undefined) { this.aimYaw = input.aimYaw; this.aimPitch = input.aimPitch; }
    const aw = this.aimYaw === undefined ? 0 : Math.max(0, Math.min(1, (this.ready - 0.45) / 0.4)); let ay = (this.aimYaw || 0) - this.yaw; ay = Math.atan2(Math.sin(ay), Math.cos(ay));
    const gun = this.model && this.model.weapon;
    if (gun && gun.userData.anim) gun.userData.anim(Math.exp(-since * 26), this.reloadPhase || 0, since);
    if (this.model && this.model.update) {
      try {
        this.model.update(dt, now, {
          ready: this.ready,
          recoil: heavy ? Math.exp(-since * 7) * 1.5 : Math.exp(-since * 22) * 0.55,
          walk: 0,
          move: move,
          aim: LOCO.aim(this.T, this, this.yaw + ay * aw, (this.aimPitch || 0) * aw),
          gait: this.gait,
          air: this.onGround ? 0 : 1,
          crouch: this.dodgeTimer > 0 ? 0.5 : 0,
          land: 0,
          dir: moveX * Math.sin(this.yaw) + moveZ * Math.cos(this.yaw) < -0.5 ? -1 : 1,
          // Taunt-Tanz: 1 solange der Timer läuft, sonst 0 (Modelle lassen dance=0 unverändert).
          dance: this.tauntTimer > 0 ? 1 : 0
        });
      } catch (e) { /* Animationsfehler ignorieren */ }
    }

    this.holder.position.copy(this.pos);
    this.holder.rotation.y = this.yaw;
  };

  // Waffe sofort in den Anschlag auf die Zielrichtung (erster Schuss aus dem Lauf)
  Fighter.prototype.snapAim = function (a) {
    const LOCO = window.NULLSPUR_LOCO; this.ready = 1; this.aimYaw = a.aimYaw; this.aimPitch = a.aimPitch;
    if (this.model && this.model.update) this.model.update(0, this._now || 0, { ready: 1, snap: true, recoil: 0, walk: 0, gait: 0, move: this.move, aim: LOCO.aim(this.T, this, a.aimYaw, a.aimPitch), air: this.onGround ? 0 : 1, crouch: 0, land: 0, dir: 1 });
  };

  Fighter.prototype.dispose = function () {
    if (window.GCLod) window.GCLod.remove(this);
    this.scene.remove(this.holder);
    this.holder.traverse(function (o) {
      if (o.isMesh) {
        if (o.geometry) o.geometry.dispose();
        const mats = Array.isArray(o.material) ? o.material : [o.material];
        for (const m of mats) { if (m && m.dispose) m.dispose(); }
      }
    });
  };

  // Liegt eine Position in Wand/Säule/Kern (gleiche Prüfung wie arena.clamp)?
  function _separateBlocked(arena, x, z, r) {
    const lim = arena.radius - r - 0.2;
    if (x * x + z * z > lim * lim) return true;
    if (arena.hitsPillar && arena.hitsPillar(x, z, r)) return true;
    if (arena.hitsCore && arena.hitsCore(x, z, r)) return true;
    return false;
  }

  /* ---------------------------------------------------------------------------
     Figuren-Separation (weiche Kollisionsauflösung zwischen Figuren)

     Figuren haben einen Radius (Spieler 0.45 m, Bots 0.5 m) und sollen sich
     nicht überlappen/ineinander festfahren. Nach dem Bewegungsupdate je
     Simulationsschritt ruft game.js diese Methode mit allen lebenden Figuren
     auf (Spieler + Bots). Überlappende Paare werden weich auseinandergeschoben:

     - SLOP: Mini-Überlappungen werden ignoriert (kein Mikroruckeln).
     - SOFTEN: pro Schritt wird nur ein Teil der Überlappung korrigiert –
       weiche Auflösung statt harter Positions-Sprung.
     - Gewichtung: Bot weicht dem Spieler stärker aus (0.6 vs. 0.4), Bot-bot
       korrigiert jeweils zur Hälfte.
     - Wand-Schutz: Würde eine Figur durch die Korrektur in Wand/Säule/Kern
       gedrückt, bleibt sie stehen und die andere Figur absorbiert die volle
       Korrektur – niemand wird durch den Geländerand gedrückt.
     - Zum Schluss sichert arena.clamp die Begrenzung für beide Positionen.

     Tote Figuren blockieren nicht (werden übersprungen). Die Korrektur wird
     direkt in holder.position gespiegelt, damit das Rendering nicht um einen
     Frame hinterherhinkt.
  --------------------------------------------------------------------------- */
  Fighter.separate = function (fighters, arena) {
    if (!fighters || !fighters.length || !arena) return;
    const SLOP = 0.02;
    const SOFTEN = 0.8;
    for (let i = 0; i < fighters.length; i++) {
      const a = fighters[i];
      if (!a || !a.alive) continue;
      for (let j = i + 1; j < fighters.length; j++) {
        const b = fighters[j];
        if (!b || !b.alive) continue;
        const rSum = a.radius + b.radius;
        const dx = b.pos.x - a.pos.x;
        const dz = b.pos.z - a.pos.z;
        const d2 = dx * dx + dz * dz;
        if (d2 >= rSum * rSum) continue;
        let d = Math.sqrt(d2);
        let nx, nz;
        if (d < 0.0001) {
          // exakt deckungsgleich: deterministische Richtung (kein Drehen/Zittern)
          nx = 1; nz = 0; d = 0;
        } else {
          nx = dx / d; nz = dz / d;
        }
        const overlap = rSum - d - SLOP;
        if (overlap <= 0) continue;
        const corr = overlap * SOFTEN;
        // Anteil von a an der Korrektur (b bekommt den Rest; Summe = 1)
        const aIsPlayer = !!a.isPlayer, bIsPlayer = !!b.isPlayer;
        const shareA = (aIsPlayer || bIsPlayer) ? (aIsPlayer ? 0.4 : 0.6) : 0.5;
        let corrA = corr * shareA;
        let corrB = corr * (1 - shareA);
        // Vorschlag: a bewegt sich von b weg (-n), b von a weg (+n)
        let ax = a.pos.x - nx * corrA, az = a.pos.z - nz * corrA;
        let bx = b.pos.x + nx * corrB, bz = b.pos.z + nz * corrB;
        // Wand-Schutz: blockierte Korrektur auf die andere Figur übertragen
        if (_separateBlocked(arena, ax, az, a.radius)) {
          ax = a.pos.x; az = a.pos.z;
          bx = b.pos.x + nx * corr; bz = b.pos.z + nz * corr;
        } else if (_separateBlocked(arena, bx, bz, b.radius)) {
          bx = b.pos.x; bz = b.pos.z;
          ax = a.pos.x - nx * corr; az = a.pos.z - nz * corr;
        }
        a.pos.x = ax; a.pos.z = az;
        b.pos.x = bx; b.pos.z = bz;
        arena.clamp(a.pos, a.radius);
        arena.clamp(b.pos, b.radius);
        a.holder.position.copy(a.pos);
        b.holder.position.copy(b.pos);
      }
    }
  };

  window.Fighter = Fighter;
})();
