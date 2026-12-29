/* NULLSPUR · Schüsse, Treffer und Punkte im Wellenmodus
   Bindet das gemeinsame Kampfsystem (js/combat.js) an die runde Arena an: Strahltest gegen
   Boden, Säulen, Kern und Geländer, Schadensregel und Punktevergabe.
   Klassisches Skript: window.ProjectileManager */
(function () {
  const CFG = window.SPECONFIG, _sc = (CFG && CFG.scoring) || {};
  const SCORES = {
    hit: _sc.hitPoints != null ? _sc.hitPoints : 10,
    kill: _sc.killBonus != null ? _sc.killBonus : (_sc.killPoints != null ? _sc.killPoints : 100)
  };
  let uid = 0;

  /* opts: { T, scene, camera, arena, input, hudRoot, dust, getPlayer(), onHit(owner, victim, damage, result, info), onWeapon(name), onAmmo(load) } */
  function ProjectileManager(opts) {
    const self = this;
    this.T = opts.T; this.arena = opts.arena; this.fighters = []; this.time = 0; this._lastScored = '';
    this.onHit = opts.onHit || function () {};
    this.combat = window.ArenaCombat.create({
      scene: opts.scene, camera: opts.camera, input: opts.input, hudRoot: opts.hudRoot, dust: opts.dust,
      trace: function (x, y, z, dx, dy, dz, max, out) { return self.trace(x, y, z, dx, dy, dz, max, out); },
      ground: function () { return 0; },
      targets: function () { return self.targets(); },
      localId: function () { const p = opts.getPlayer(); return p ? p.uid : null; },
      onHit: function (ownerId, g, damage, info) { self._hit(ownerId, g, damage, info); },
      onWeapon: opts.onWeapon, onAmmo: opts.onAmmo
    });
  }

  ProjectileManager.prototype.setFighters = function (fighters) {
    this.fighters = fighters;
    fighters.forEach(function (f) { if (f.uid == null) f.uid = ++uid; });
  };

  ProjectileManager.prototype.targets = function () {
    const list = this._list || (this._list = []); list.length = 0;
    for (const f of this.fighters) if (f.alive) list.push(f.tg || (f.tg = { id: f.uid, pos: f.pos, ref: f, team: f.isPlayer ? null : 'bots', get alive() { return f.alive; } }));
    return list;
  };

  // Strahl gegen die Arena-Geometrie (analytisch). out.cam: Kamera bleibt innerhalb des Geländers.
  ProjectileManager.prototype.trace = function (x, y, z, dx, dy, dz, max, out) {
    const A = CFG.arena; let best = Infinity, kind = 0, px = 0, pz = 0;
    if (dy < -1e-6) { const t = -y / dy; if (t >= 0 && t <= max) { best = t; kind = 1; } }
    const a = dx * dx + dz * dz;
    if (a > 1e-8) {
      for (const p of this.arena.pillars) {
        const ox = x - p.x, oz = z - p.z, b = ox * dx + oz * dz, c = ox * ox + oz * oz - p.radius * p.radius, D = b * b - a * c;
        if (D <= 0) continue; const t = c < 0 ? 0 : (-b - Math.sqrt(D)) / a, h = y + dy * t;
        if (t >= 0 && t < best && t <= max && h < A.pillarHeight) { best = t; kind = 2; px = p.x; pz = p.z; }
      }
      const R = A.radius - 0.1, b = x * dx + z * dz, c = x * x + z * z - R * R, D = b * b - a * c;
      if (c < 0) { const t = (-b + Math.sqrt(D)) / a; if (t < best && t <= max && (out && out.cam || y + dy * t < A.wallHeight)) { best = t; kind = 3; } }
      else if (x * x + z * z > 3600 || (out && out.cam)) { best = 0; kind = 4; }
    }
    // Schwebender Kern
    const cy = A.centerCoreRadius + 0.5, oy = y - cy, r = A.centerCoreRadius * 0.95, b3 = x * dx + oy * dy + z * dz, c3 = x * x + oy * oy + z * z - r * r, D3 = b3 * b3 - c3;
    if (D3 > 0) { const t = c3 < 0 ? 0 : -b3 - Math.sqrt(D3); if (t >= 0 && t < best && t <= max) { best = t; kind = 5; } }
    if (!kind) return Infinity;
    if (out) {
      const hx = x + dx * best, hy = y + dy * best, hz = z + dz * best; out.ground = kind === 1; out.edge = kind === 4;
      if (kind === 1) out.n.set(0, 1, 0); else if (kind === 2) out.n.set(hx - px, 0, hz - pz).normalize(); else if (kind === 5) out.n.set(hx, hy - cy, hz).normalize(); else out.n.set(-hx, 0, -hz).normalize();
    }
    return best;
  };

  ProjectileManager.prototype._byId = function (id) { for (const f of this.fighters) if (f.uid === id) return f; return null; };
  ProjectileManager.prototype._hit = function (ownerId, g, damage, info) {
    const owner = this._byId(ownerId), victim = g.ref, result = victim.takeDamage(damage, this.time);
    // Punkte je Schuss und Ziel nur einmal (Schrot zählt nicht zehnfach)
    const key = info.shot + ':' + g.id, first = key !== this._lastScored; this._lastScored = key;
    if (result && owner) {
      if (first) owner.score += SCORES.hit;
      if (result === 'killed') { owner.score += SCORES.kill; if (!owner.isPlayer) owner.kills++; }
    }
    if (owner && owner.isPlayer) this.combat.confirm(g, result ? damage : 0, info, result === 'killed');
    if (result) this.onHit(owner, victim, damage, result, info, first);
  };

  ProjectileManager.prototype.update = function (dt, now) { this.time = now; this.combat.update(dt); };
  ProjectileManager.prototype.clear = function () { this.combat.clear(); if (window.GC && GC.FX && GC.FX.clear) GC.FX.clear(); };

  window.ProjectileManager = ProjectileManager;
  ProjectileManager.hitPoints = SCORES.hit;
  ProjectileManager.killBonus = SCORES.kill;
})();
