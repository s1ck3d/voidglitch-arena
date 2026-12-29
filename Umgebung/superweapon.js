/* Superwaffen der Karten: Konsolen auf den Türmen, ausgelöst mit E (60 s Ladezeit in game.js).
   artillery = Granatsalve auf die dichteste Gegnergruppe, lightning = Kettenblitz über bis zu vier Gegner,
   rockets = sechs zielsuchende Raketen. ('laser' ist der Orbitallaser in game.js.)
   fire() liefert die Daten des Schusses; dieselben Daten zeigen den Effekt bei Mitspielern ohne Schaden. */
(function () {
  'use strict';
  const T = window.THREE, rnd = function (a, b) { return a + (b - a) * Math.random(); };
  function create(o) { // fx, sound, light, shake, ground(x,z,y), targets(), damage(ziel, wert, name), camera
    const jobs = [], tmp = new T.Vector3(), P = function (x, y, z) { return { x: x, y: y, z: z }; }; const fx = o.fx;
    const at = function (t, f) { jobs.push({ t: t, f: f }); }, each = function (life, f) { jobs.push({ t: 0, life: life, age: 0, u: f }); };
    function explode(x, y, z, r, dmg, name, live) {
      const c = 0xffa040; o.light(P(x, y + 1.2, z), c, 260, 0.45, r * 4); fx.spark(1, x, y + 0.8, z, 0, 0, 0, 0, 0xffc070, 7, 0.22, r * 1.2, 0); fx.spark(3, x, y + 0.3, z, 0, 0, 0, 0, c, 4, 0.5, r * 1.5, 0);
      for (let i = 0; i < 46; i++) { const a = rnd(0, 6.28), s = rnd(3, 15); fx.spark(0, x, y + 0.4, z, Math.cos(a) * s, rnd(3, 14), Math.sin(a) * s, 1.1, 0xffb060, 8, rnd(0.4, 1.3), rnd(0.01, 0.03), 12); }
      for (let i = 0; i < 9; i++) { const a = rnd(0, 6.28); fx.puff(x + rnd(-1, 1), y + rnd(0.3, 1.6), z + rnd(-1, 1), Math.cos(a) * rnd(1, 4), rnd(1, 4.5), Math.sin(a) * rnd(1, 4), 1.6, i % 3 ? 0x2c2824 : 0x6a5a48, 0.7, rnd(1.2, 2.8), 0.6, rnd(2, 3.6)); }
      fx.decal(P(x, y + 0.02, z), P(0, 1, 0), r * 0.32, 0xff6a20, 5, false); o.sound('boom', 2.6, tmp.set(x, y + 1, z).clone()); const d = o.camera.position.distanceTo(tmp); if (d < 26) o.shake((1 - d / 26) * 0.6);
      if (live) { o.targets().forEach(function (g) { const e = Math.hypot(g.pos.x - x, (g.pos.y + 0.9 - y) * 0.8, g.pos.z - z); if (e < r) o.damage(g, Math.round(dmg * (1 - 0.6 * e / r)), name); }); if (o.blast) o.blast(x, y, z, r, dmg); }
    }
    const show = {
      artillery: function (d, live) { d.s.forEach(function (q, i) { const t = 0.9 + i * 0.34; at(Math.max(0, t - 0.55), function () { o.sound('whiz', 1.6, tmp.set(q[0], q[1] + 4, q[2]).clone()); });
        at(t - 0.16, function () { fx.beam(q[0] - 9, q[1] + 46, q[2] - 6, q[0], q[1], q[2], 0.16, 0xffc080, 5, 0.22); }); at(t, function () { explode(q[0], q[1], q[2], 5.2, 130, 'Artillerie', live); }); }); },
      lightning: function (d, live) { const p = d.p; o.sound('recharge', 1.4, null); at(0.45, function () { o.sound('rail', 1.8, tmp.set(p[0][0], p[0][1], p[0][2]).clone()); o.shake(0.4); if (live) d.ids.forEach(function (id, i) { const g = o.targets().find(function (x) { return x.id === id; }); if (g) o.damage(g, i ? 130 : 200, 'Kettenblitz'); }); });
        for (let k = 0; k < 7; k++) at(0.45 + k * 0.075, function () { for (let i = 0; i + 1 < p.length; i++) { const a = p[i], b = p[i + 1], L = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]), n = Math.max(4, Math.round(L / 1.6)); let q = a; for (let s = 1; s <= n; s++) { const u = s / n, j = s === n ? 0 : Math.min(1.1, L * 0.05); const e = [a[0] + (b[0] - a[0]) * u + rnd(-j, j), a[1] + (b[1] - a[1]) * u + rnd(-j, j) + Math.sin(u * 3.14) * L * 0.05, a[2] + (b[2] - a[2]) * u + rnd(-j, j)]; fx.beam(q[0], q[1], q[2], e[0], e[1], e[2], k ? 0.07 : 0.16, 0x8fd0ff, 9, 0.12); if (Math.random() < 0.12) fx.beam(e[0], e[1], e[2], e[0] + rnd(-2, 2), e[1] + rnd(-2, 1), e[2] + rnd(-2, 2), 0.03, 0x8fd0ff, 6, 0.1); q = e; }
          o.light(P(b[0], b[1], b[2]), 0x8fd0ff, 120, 0.14, 14); for (let s = 0; s < 8; s++) fx.spark(0, b[0], b[1], b[2], rnd(-6, 6), rnd(-1, 7), rnd(-6, 6), 1.4, 0xa8dcff, 9, rnd(0.2, 0.6), 0.012, 9); } }); },
      rockets: function (d, live) { d.r.forEach(function (r, i) { at(i * 0.16, function () { o.sound('scatter', 0.7, tmp.set(d.o[0], d.o[1], d.o[2]).clone()); const a = r.a, A = d.o, id = r.id; let last = [A[0], A[1] + 1.4, A[2]], to = r.t.slice(); const T0 = 1.7 + i * 0.05; each(T0, function (u) {
          const g = id && o.targets().find(function (x) { return x.id === id; }); if (g && u < 0.86) to = [g.pos.x, g.pos.y + 0.6, g.pos.z]; const k = 1 - u, h = [A[0] + Math.cos(a) * 9, A[1] + 15, A[2] + Math.sin(a) * 9], m = [to[0] + Math.cos(a) * 5, to[1] + 13, to[2] + Math.sin(a) * 5]; const p = [0, 1, 2].map(function (c) { return k * k * k * (A[c] + (c === 1 ? 1.4 : 0)) + 3 * k * k * u * h[c] + 3 * k * u * u * m[c] + u * u * u * to[c]; });
          fx.beam(last[0], last[1], last[2], p[0], p[1], p[2], 0.16, 0xffa050, 6, 0.28); fx.puff(p[0], p[1], p[2], 0, 0.3, 0, 1, 0x8a8580, 0.4, 0.9, 0.12, 0.5); last = p; if (u >= 1) explode(to[0], Math.max(o.ground(to[0], to[2], to[1] + 1), to[1] - 0.6), to[2], 3.6, 110, 'Raketenschwarm', live); }); }); }); }
    };
    return {
      explode: explode,
      fire: function (type, x, y, z) {
        const E = o.targets().filter(function (g) { return g.alive !== false; }); let d = null;
        if (type === 'artillery') { let c = null, best = -1; E.forEach(function (g) { const n = E.filter(function (h) { return Math.hypot(h.pos.x - g.pos.x, h.pos.z - g.pos.z) < 9; }).length + Math.random() * 0.5; if (n > best) { best = n; c = g; } }); const cx = c ? c.pos.x : 0, cz = c ? c.pos.z : 0, s = []; for (let i = 0; i < 9; i++) { const a = rnd(0, 6.28), r = i ? Math.sqrt(Math.random()) * 7.5 : 0.4, px = cx + Math.cos(a) * r, pz = cz + Math.sin(a) * r; s.push([px, o.ground(px, pz, 60), pz]); } d = { s: s }; }
        if (type === 'lightning') { const p = [[x, y + 2.6, z]], ids = []; let l = { x: x, z: z }, R = 1e9; for (let i = 0; i < 4; i++) { let b = null, bd = R; E.forEach(function (g) { if (ids.indexOf(g.id) >= 0) return; const e = Math.hypot(g.pos.x - l.x, g.pos.z - l.z); if (e < bd) { bd = e; b = g; } }); if (!b) break; ids.push(b.id); p.push([b.pos.x, b.pos.y + 1.1, b.pos.z]); l = b.pos; R = 20; } if (!ids.length) p.push([0, o.ground(0, 0, 60), 0]); d = { p: p, ids: ids }; }
        if (type === 'rockets') { const r = []; for (let i = 0; i < 6; i++) { const g = E.length ? E[i % E.length] : null; r.push({ a: i / 6 * 6.28, id: g ? g.id : '', t: g ? [g.pos.x, g.pos.y, g.pos.z] : [rnd(-8, 8), 0, rnd(-8, 8)] }); } d = { o: [x, y, z], r: r }; }
        if (d) show[type](d, true); return d;
      },
      show: function (type, d) { if (show[type] && d) try { show[type](d, false); } catch (_) { /* unvollständige Daten */ } },
      update: function (dt) { for (let i = jobs.length - 1; i >= 0; i--) { const j = jobs[i]; if (j.u) { j.age += dt; const u = Math.min(1, j.age / j.life); if (u >= 1) jobs.splice(i, 1); j.u(u); } else if ((j.t -= dt) <= 0) { jobs.splice(i, 1); j.f(); } } }
    };
  }
  window.ArenaSuper = { create: create };
})();
