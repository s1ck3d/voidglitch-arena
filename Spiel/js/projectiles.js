/* NULLSPUR · Projektile & Treffererkennung
   Verwaltet fliegende Schüsse und prüft Treffer auf Fighter.
   Klassisches Skript: window.ProjectileManager */
(function () {
  // Punktwerte: Aus der Konfiguration lesen (config.js ist fremdbesitzt), mit
  // Rückfallwerten, falls die Felder fehlen. hitPoints wird pro Treffer aufs
  // Fighter-Objekt des Schützen geschrieben (Scoreboard-Feld 'score'),
  // killBonus zusätzlich bei Toden. Die Kill-Punkte des Spielers addiert match.js
  // separat über registerKill (killPoints) – gleiche Quelle, gleiche Werte.
  const _sc = (window.SPECONFIG && window.SPECONFIG.scoring) || {};
  const SCORES = {
    hit: _sc.hitPoints != null ? _sc.hitPoints : 10,
    kill: _sc.killBonus != null ? _sc.killBonus : (_sc.killPoints != null ? _sc.killPoints : 100)
  };

  function ProjectileManager(opts) {
    this.T = opts.T;
    this.scene = opts.scene;
    this.arena = opts.arena;
    this.projectiles = [];
    this.fighters = []; // Liste aller Fighter (für Trefferprüfung)
    this.onHit = opts.onHit || function () {};
    this.time = 0;
  }

  ProjectileManager.prototype.setFighters = function (fighters) {
    this.fighters = fighters;
  };

  ProjectileManager.prototype.fire = function (owner, shotDef, origin, dir) {
    // Nutze GC.FX für die visuelle Effect – mit Budget: jeder Schuss erzeugt
    // Spritzer + Punktlicht; bei Dauerfeuer würde sonst die Füllrate/Draw-Call-
    // Zahl explodieren. Ab 10 gleichzeitigen Effekten nur noch Ton + Logik.
    if (window.GC && GC.FX && GC.FX.fire && (!GC.FX.count || GC.FX.count() < 10)) {
      GC.FX.fire(shotDef, origin, dir);
    }
    if (window.GC && GC.Sound && GC.Sound.play && shotDef.sound) {
      GC.Sound.play(shotDef.sound);
    }

    const speed = shotDef.speed || 48;
    const life = shotDef.life || 1.0;
    this.projectiles.push({
      owner: owner,
      pos: origin.clone(),
      dir: dir.clone().normalize(),
      speed: speed,
      life: life,
      age: 0,
      damage: owner.damage || 3,
      color: shotDef.color || 0xffffff,
      type: shotDef.type || 'bolt'
    });
  };

  ProjectileManager.prototype.update = function (dt, now) {
    this.time = now;
    for (let i = this.projectiles.length - 1; i >= 0; i--) {
      const p = this.projectiles[i];
      p.age += dt;
      const step = p.speed * dt;
      const nextPos = p.pos.clone().addScaledVector(p.dir, step);

      // Arena-Begrenzung prüfen
      const distFromCenter = Math.sqrt(nextPos.x * nextPos.x + nextPos.z * nextPos.z);
      if (distFromCenter > this.arena.radius || nextPos.y < 0 || p.age >= p.life) {
        this.projectiles.splice(i, 1);
        continue;
      }

      // Säulen-Treffer als Segment-Test gegen Zylinder (vermeidet Tunneling).
      let hitPillar = false;
      const sx = nextPos.x - p.pos.x, sz = nextPos.z - p.pos.z;
      const segLenSq = sx * sx + sz * sz;
      for (const pillar of this.arena.pillars) {
        let t = 0;
        if (segLenSq > 0.0001) {
          t = ((pillar.x - p.pos.x) * sx + (pillar.z - p.pos.z) * sz) / segLenSq;
          t = Math.max(0, Math.min(1, t));
        }
        const closestX = p.pos.x + sx * t, closestZ = p.pos.z + sz * t;
        const closestY = p.pos.y + (nextPos.y - p.pos.y) * t;
        const dx = closestX - pillar.x, dz = closestZ - pillar.z;
        if (dx * dx + dz * dz < pillar.radius * pillar.radius && closestY < 4.2) {
          hitPillar = true;
          break;
        }
      }
      if (hitPillar) {
        this.projectiles.splice(i, 1);
        continue;
      }

      // Fighter-Treffer prüfen (Segment-Test für hohe Geschwindigkeiten)
      let hitFighter = null;
      for (const f of this.fighters) {
        if (f === p.owner || !f.alive) continue;
        // Abstand vom Segment (p.pos -> nextPos) zum Fighter-Zentrum
        const fx = f.pos.x, fz = f.pos.z;
        const fy = f.pos.y + 1.0;
        const radius = 0.6;
        // Projektion des Fighters auf das Segment
        const sx = nextPos.x - p.pos.x, sz = nextPos.z - p.pos.z;
        const segLenSq = sx * sx + sz * sz;
        let t = 0;
        if (segLenSq > 0.0001) {
          t = ((fx - p.pos.x) * sx + (fz - p.pos.z) * sz) / segLenSq;
          t = Math.max(0, Math.min(1, t));
        }
        const closestX = p.pos.x + sx * t;
        const closestZ = p.pos.z + sz * t;
        const closestY = p.pos.y + (nextPos.y - p.pos.y) * t;
        const dx = closestX - fx, dz = closestZ - fz, dy = closestY - fy;
        if (dx * dx + dz * dz < radius * radius && Math.abs(dy) < 1.2) {
          hitFighter = f;
          break;
        }
      }

      if (hitFighter) {
        const result = hitFighter.takeDamage(p.damage, now);
        if (result) {
          // Punkte für den Schützen: jeder Treffer gibt hitPoints, der Tod des
          // Ziels killBonus. Geschieht VOR onHit, damit die Werte auch dann
          // gesetzt sind, wenn der Tod (onKilled/registerKill) schon gezählt hat.
          const owner = p.owner;
          if (owner && typeof owner.score === 'number') {
            owner.score += SCORES.hit;
            if (result === 'killed') {
              owner.score += SCORES.kill;
              // Bot-Kills zählt hier (match.registerKill ignoriert Nicht-Spieler
              // als Täter); Spieler-Kills zählt registerKill über killer.kills++.
              if (!owner.isPlayer) owner.kills++;
            }
          }
          this.onHit(p.owner, hitFighter, p.damage, result);
        }
        this.projectiles.splice(i, 1);
        continue;
      }

      p.pos.copy(nextPos);
    }
  };

  ProjectileManager.prototype.clear = function () {
    this.projectiles = [];
    if (window.GC && GC.FX && GC.FX.clear) GC.FX.clear();
  };

  // Für Tests/Anzeige: Punkte pro Treffer (game.js spiegelt sie ins Match).
  window.ProjectileManager = ProjectileManager;
  window.ProjectileManager.hitPoints = SCORES.hit;
  window.ProjectileManager.killBonus = SCORES.kill;
})();
