/* ARENA · Kampfsystem (window.ArenaCombat) – gemeinsam für Umgebung/ und Spiel/.
   Enthält Geschosse, Trefferprüfung, Waffenzustand (Magazin, Nachladen, Wechsel, Streuung),
   Schulterkamera mit Wandkollision, Rückstoß/Kamerawackeln und das Kampf-HUD.
   Die Spiele liefern nur Weltabfragen (trace/ground), Ziele und die Schadensregel (onHit).
   Kampfwerte: js/weapons.js · Effekte: js/combat-fx.js · Klang: js/combat-sound.js */
(function () {
  'use strict';
  const T = window.THREE, WP = window.NULLSPUR_WEAPONS, SND = window.ArenaCombatSound;
  const TYPE = { 'Wespenstich': 'wasp', 'Drossel': 'scatter', 'Langeder Atempause': 'rail', 'Donnerkeil': 'rocket' };
  const KEY = { 'Wespenstich': 'wespenstich', 'Drossel': 'drossel', 'Langeder Atempause': 'langeder', 'Donnerkeil': 'donnerkeil' };
  const TINT = { wasp: 0xffb42e, scatter: 0xff7a28, rail: 0x6fc4ff, rocket: 0xff9040 };
  const HEAD_Y = 1.74, HEAD_R = 0.25, BODY_LO = 0.15, BODY_HI = 1.58, BODY_R = 0.43;
  const clamp = function (x, a, b) { return x < a ? a : x > b ? b : x; };
  const damp = function (r, dt) { return 1 - Math.exp(-r * dt); };
  const rnd = function (a, b) { return a + (b - a) * Math.random(); };
  const V = function () { return new T.Vector3(); };
  const t = function (k, v, f) { return window.I18N && I18N.t ? I18N.t(k, v, f) : f; };

  function options() { try { return JSON.parse(localStorage.getItem('nullspur-options') || '{}') || {}; } catch (_) { return {}; } }

  /* o: { scene, camera, trace(x,y,z,dx,dy,dz,max,out) -> Entfernung | Infinity (out.n Normale, out.ground),
          ground(x,y,z) -> Bodenhöhe, targets() -> [{ id, team, pos, alive, ref }], localId() -> id,
          onHit(ownerId, target, damage, info), input (yaw/pitch), hudRoot } */
  function create(o) {
    const cam = o.camera, fx = window.ArenaCombatFx.create(o.scene, { smokeGain: o.smokeGain, onShell: function (p) { snd('shell', 0.6, p); } });
    const shots = [], hit = { n: V(), ground: false }, tmp = V(), tmp2 = V(), right = V(), up = V(), UP = new T.Vector3(0, 1, 0);
    let now = 0;
    const opt = options(), invert = opt.invertY ? -1 : 1;
    if (window.GC && GC.Sound && GC.Sound.setVolume) GC.Sound.setVolume((opt.optVolume === undefined ? 70 : opt.optVolume) / 100 * (opt.optSfx === undefined ? 85 : opt.optSfx) / 100 * 1.5);
    if (opt.hudScale) document.documentElement.style.fontSize = 16 * (parseFloat(opt.hudScale) || 1) + 'px';

    function rel(p) { tmp.copy(p).sub(cam.position); const d = tmp.length(); tmp2.set(1, 0, 0).applyQuaternion(cam.quaternion); return { dist: d, pan: d > 0.5 ? tmp.dot(tmp2) / d * 0.8 : 0 }; }
    function snd(kind, vol, p, delay) { return SND.play(kind, vol, p ? rel(p) : null, delay); }
    function light(p, c, power, life, dist) { if (window.GC && GC.FX && GC.FX.light) GC.FX.light(p.x, p.y, p.z, c, power, life, dist); }
    function basis(d) { right.crossVectors(d, UP); if (right.lengthSq() < 1e-4) right.set(1, 0, 0); right.normalize(); up.crossVectors(right, d).normalize(); }
    // Blutwolke der alten Fassung: kleine Panzerfunken (Laser, fremde Treffer)
    if (window.GC && GC.FX) GC.FX.blood = function (x, y, z) { if (x && x.isVector3) { z = x.z; y = x.y; x = x.x; } for (let i = 0; i < 5; i++) fx.spark(0, x, y, z, rnd(-3, 3), rnd(0, 3), rnd(-3, 3), 3, 0xffa050, 5, rnd(0.15, 0.35), 0.012, 9); };

    /* ---------------------------------------------------------------- Mündung */
    function muzzle(type, p, d, own, scoped) {
      basis(d); const g = scoped ? 0.25 : 1, c = TINT[type];
      if (type === 'wasp') {
        light(p, c, 16, 0.06, 8); if (!scoped) { fx.spark(2, p.x, p.y, p.z, d.x * 2, d.y * 2, d.z * 2, 0, 0xffc060, 9, 0.045, rnd(0.2, 0.3), 0); fx.spark(1, p.x, p.y, p.z, 0, 0, 0, 0, 0xffa030, 1.6, 0.07, 0.55, 0); }
        for (let i = 0; i < 3; i++) { const s = rnd(9, 20); fx.spark(0, p.x, p.y, p.z, d.x * s + rnd(-2, 2), d.y * s + rnd(-2, 2), d.z * s + rnd(-2, 2), 6, 0xffb050, 8, rnd(0.06, 0.14), 0.008, 0); }
        if (Math.random() < 0.6) fx.puff(p.x, p.y, p.z, d.x * 1.8, d.y * 1.8 + 0.2, d.z * 1.8, 3, 0x9a9590, 0.16 * g, 0.7, 0.05, 0.3);
      } else if (type === 'rocket') {
        light(p, c, 80, 0.2, 14); fx.spark(2, p.x, p.y, p.z, d.x * 2, d.y * 2, d.z * 2, 0, 0xffa050, 10, 0.09, 0.5, 0); const bx = p.x - d.x * 1.15, by = p.y - d.y * 1.15, bz = p.z - d.z * 1.15; fx.spark(1, bx, by, bz, 0, 0, 0, 0, 0xff8030, 4, 0.12, 0.9, 0);
        for (let i = 0; i < 9; i++) { const s = rnd(2, 7); fx.puff(bx, by, bz, -d.x * s + rnd(-0.6, 0.6), -d.y * s + rnd(-0.2, 0.7), -d.z * s + rnd(-0.6, 0.6), 2.6, 0xa8a29a, 0.42, rnd(0.8, 1.7), 0.15, rnd(0.8, 1.5)); }
        for (let i = 0; i < 14; i++) { const s = rnd(6, 16); fx.spark(0, bx, by, bz, -d.x * s + rnd(-2, 2), -d.y * s + rnd(-2, 2), -d.z * s + rnd(-2, 2), 4, 0xffa050, 8, rnd(0.1, 0.35), 0.01, 5); }
      } else if (type === 'scatter') {
        light(p, c, 60, 0.12, 13); if (!scoped) { fx.spark(2, p.x, p.y, p.z, d.x * 3, d.y * 3, d.z * 3, 0, 0xffa040, 11, 0.075, rnd(0.55, 0.7), 0); fx.spark(1, p.x, p.y, p.z, 0, 0, 0, 0, 0xff7a20, 2.6, 0.13, 1.3, 0); fx.spark(3, p.x, p.y, p.z, d.x, d.y, d.z, 0, 0xffb070, 1.2, 0.16, 0.7, 0); }
        for (let i = 0; i < 5; i++) { const s = 3 + i * 2.2; fx.spark(5, p.x + d.x * i * 0.07, p.y + d.y * i * 0.07, p.z + d.z * i * 0.07, d.x * s, d.y * s, d.z * s, 7, 0xffa848, 7, rnd(0.1, 0.2), 0.12 + i * 0.045, 0); }
        for (let i = 0; i < 26; i++) { const s = rnd(8, 30), k = s * 0.16; fx.spark(0, p.x, p.y, p.z, d.x * s + rnd(-k, k), d.y * s + rnd(-k, k), d.z * s + rnd(-k, k), 5, 0xff9a40, 9, rnd(0.12, 0.42), 0.01, 5); }
        for (let i = 0; i < 5; i++) fx.puff(p.x + d.x * 0.15, p.y + d.y * 0.15, p.z + d.z * 0.15, d.x * rnd(1, 5) + rnd(-0.7, 0.7), d.y * rnd(1, 5) + rnd(-0.2, 0.8), d.z * rnd(1, 5) + rnd(-0.7, 0.7), 3.4, 0x8a8580, 0.34 * g, rnd(0.9, 1.7), 0.12, rnd(0.6, 1.0));
      } else {
        light(p, c, 70, 0.22, 16); if (!scoped) { fx.spark(2, p.x, p.y, p.z, 0, 0, 0, 0, 0x9fdcff, 14, 0.09, 0.45, 0); fx.spark(1, p.x, p.y, p.z, 0, 0, 0, 0, 0x4aa8ff, 2, 0.18, 0.8, 0); }
        for (let i = 0; i < 3; i++) fx.spark(3, p.x + d.x * i * 0.5, p.y + d.y * i * 0.5, p.z + d.z * i * 0.5, 0, 0, 0, 0, 0x7cc8ff, 1.8 * g, 0.16 + i * 0.03, 0.3 - i * 0.07, 0);
        for (let i = 0; i < 16; i++) fx.spark(0, p.x, p.y, p.z, d.x * 5 + rnd(-7, 7), d.y * 5 + rnd(-7, 7), d.z * 5 + rnd(-7, 7), 6, 0x8fd2ff, 10, rnd(0.1, 0.3), 0.007, 0);
        fx.puff(p.x, p.y, p.z, d.x * 2, d.y * 2 + 0.3, d.z * 2, 3, 0xa8c4d8, 0.22 * g, 1.3, 0.06, 0.6);
      }
    }

    /* ---------------------------------------------------------------- Einschlag */
    const dust = new T.Color(o.dust === undefined ? 0x8a8078 : o.dust);
    function impact(type, p, n, dx, dy, dz, ground, quiet) {
      const k = dx * n.x + dy * n.y + dz * n.z, rx = dx - 2 * k * n.x, ry = dy - 2 * k * n.y, rz = dz - 2 * k * n.z;
      const c = type === 'rail' ? 0x8fd2ff : 0xffb45a, m = type === 'rail' ? 34 : type === 'scatter' ? 5 : ground ? 5 : 11, big = type === 'rail' ? 1.7 : 1;
      for (let i = 0; i < m; i++) { const s = rnd(2, 11) * big, j = 0.55; fx.spark(0, p.x + n.x * 0.02, p.y + n.y * 0.02, p.z + n.z * 0.02, (rx * 0.5 + n.x * 0.6 + rnd(-j, j)) * s, (ry * 0.5 + n.y * 0.6 + rnd(-j, j)) * s, (rz * 0.5 + n.z * 0.6 + rnd(-j, j)) * s, 2.2, c, 9, rnd(0.16, 0.55), 0.009 * big, 12); }
      fx.spark(1, p.x + n.x * 0.06, p.y + n.y * 0.06, p.z + n.z * 0.06, 0, 0, 0, 0, c, 4, 0.1 * big, 0.28 * big, 0);
      const pf = type === 'rail' ? 4 : ground ? 3 : 2; const h = dust.getHex();
      for (let i = 0; i < pf; i++) fx.puff(p.x, p.y, p.z, n.x * rnd(0.5, 2.4) + rnd(-0.5, 0.5), n.y * rnd(0.5, 2.6) + rnd(-0.2, 0.6), n.z * rnd(0.5, 2.4) + rnd(-0.5, 0.5), 3, h, ground ? 0.42 : 0.3, rnd(0.6, 1.4), 0.05, rnd(0.25, 0.5) * big);
      fx.decal(p, n, type === 'rail' ? 0.3 : type === 'scatter' ? 0.075 : 0.09, type === 'rail' ? 0x59b4ff : 0xff7a22, type === 'rail' ? 9 : 5, type === 'rail');
      if (type === 'rail') { fx.spark(3, p.x + n.x * 0.05, p.y + n.y * 0.05, p.z + n.z * 0.05, 0, 0, 0, 0, 0x7cc8ff, 4, 0.3, 1.1, 0); light(tmp.copy(p).addScaledVector(n, 0.3), 0x6fc4ff, 40, 0.25, 9); snd('boom', 0.35, p); }
      if (!quiet) snd(ground ? 'dirt' : 'impact', type === 'scatter' ? 0.25 : 0.5, p);
    }
    function fleshHit(type, p, dx, dy, dz, shield, head, big) {
      const c = shield ? 0x4fe9ff : 0xff8a3a, m = big ? 22 : 7;
      for (let i = 0; i < m; i++) { const s = rnd(1.5, 8); fx.spark(0, p.x, p.y, p.z, -dx * s * 0.6 + rnd(-0.6, 0.6) * s, -dy * s * 0.4 + rnd(-0.3, 0.8) * s, -dz * s * 0.6 + rnd(-0.6, 0.6) * s, 2.5, c, 9, rnd(0.12, 0.42), 0.01, 10); }
      if (shield) { fx.spark(3, p.x, p.y, p.z, 0, 0, 0, 0, 0x4fe9ff, 2.6, 0.22, big ? 0.75 : 0.42, 0); for (let i = 0; i < 4; i++) fx.spark(4, p.x, p.y, p.z, rnd(-2, 2), rnd(-1, 2), rnd(-2, 2), 2, 0x4fe9ff, 3, rnd(0.2, 0.4), 0.035, 0); }
      else fx.puff(p.x, p.y, p.z, dx * 1.2, 0.3, dz * 1.2, 3, 0x3a2420, 0.4, 0.5, 0.06, 0.3);
      fx.spark(1, p.x, p.y, p.z, 0, 0, 0, 0, head ? 0xffffff : c, head ? 5 : 3, 0.1, head ? 0.5 : 0.3, 0);
    }
    // Auflösung beim Tod: die Figur zerfällt in leuchtende Splitter
    function death(pos, color) {
      const c = color || 0x5ff5e1; light(tmp.set(pos.x, pos.y + 1, pos.z), c, 50, 0.4, 10);
      for (let i = 0; i < 130; i++) { const a = Math.random() * 6.283, r = Math.sqrt(Math.random()) * 0.42, y = Math.random() * 1.85; const x = Math.cos(a) * r, z = Math.sin(a) * r; fx.spark(4, pos.x + x, pos.y + y, pos.z + z, x * rnd(1, 7), rnd(0.2, 3.4), z * rnd(1, 7), 1.8, i % 5 ? c : 0xffffff, rnd(2, 7), rnd(0.4, 1.5), rnd(0.014, 0.05), -0.6); }
      for (let i = 0; i < 26; i++) fx.spark(0, pos.x, pos.y + rnd(0.5, 1.6), pos.z, rnd(-7, 7), rnd(0, 7), rnd(-7, 7), 1.6, 0xffb060, 8, rnd(0.3, 0.9), 0.012, 10);
      for (let i = 0; i < 7; i++) fx.puff(pos.x + rnd(-0.3, 0.3), pos.y + rnd(0.2, 1.6), pos.z + rnd(-0.3, 0.3), rnd(-1, 1), rnd(0.2, 1.2), rnd(-1, 1), 2, 0x30343a, 0.4, rnd(0.8, 1.8), 0.2, rnd(0.7, 1.2));
      fx.spark(3, pos.x, pos.y + 1, pos.z, 0, 0, 0, 0, c, 3, 0.4, 2, 0); snd('dissolve', 0.9, tmp.set(pos.x, pos.y + 1, pos.z).clone());
    }

    // Explosion einer Rakete: Bild, Klang und (nur beim Schützen) Flächenschaden
    function explode(p, direct) {
      const c = 0xffa040, x = p.x, y = p.y, z = p.z, R = p.st.splash[0], at = new T.Vector3(x, y, z), g = o.ground(x, y + 0.4, z), low = y - (isFinite(g) && g !== null ? g : y - 9) < 1.4;
      light(tmp.set(x, y + 0.6, z), c, 240, 0.4, R * 4.2); fx.spark(1, x, y + 0.2, z, 0, 0, 0, 0, 0xffc880, 8, 0.2, R * 0.95, 0); fx.spark(3, x, y + 0.2, z, 0, 0, 0, 0, c, 4, 0.42, R * 1.1, 0);
      for (let i = 0; i < 44; i++) { const a = rnd(0, 6.283), s = rnd(3, 15); fx.spark(0, x, y + 0.1, z, Math.cos(a) * s - p.dx * 3, rnd(-1, 13), Math.sin(a) * s - p.dz * 3, 1.2, 0xffb060, 8, rnd(0.3, 1.1), rnd(0.01, 0.026), 12); }
      for (let i = 0; i < 12; i++) { const a = rnd(0, 6.283), s = rnd(1, 4.5); fx.puff(x + rnd(-0.7, 0.7), y + rnd(0, 1), z + rnd(-0.7, 0.7), Math.cos(a) * s, rnd(0.6, 4), Math.sin(a) * s, 1.7, i % 3 ? 0x2e2a26 : dust.getHex(), 0.7, rnd(1.1, 2.6), 0.5, rnd(1.6, 3)); }
      if (low) fx.decal({ x: x, y: g + 0.02, z: z }, { x: 0, y: 1, z: 0 }, 1.5, 0xff6a20, 5, false);
      snd('boom', 2.6, at); snd('scatter', 0.8, at); const q = cam.position.distanceTo(at); if (q < 24) rig.trauma = Math.min(1, rig.trauma + (1 - q / 24) * 0.55);
      if (!p.real) return; const shotInfo = { head: false, weapon: p.weapon, point: at, dx: p.dx, dz: p.dz, shot: p.shot };
      o.targets().slice().forEach(function (e) { if (!e || !e.alive || e.id === p.owner || (p.team !== undefined && p.team !== null && e.team === p.team)) return; const l = Math.hypot(e.pos.x - x, (e.pos.y + 0.9 - y) * 0.8, e.pos.z - z); if (l > R && e !== direct) return; o.onHit(p.owner, e, p.st.splash[1] * (1 - 0.65 * Math.min(1, l / R)) * p.mul, Object.assign({ shield: e.ref && e.ref.shield > 0 }, shotInfo)); });
      if (o.onBlast) o.onBlast(x, y, z, R, p.st.splash[1], p);
    }

    /* ---------------------------------------------------------------- Geschosse */
    const W0 = V();
    // Nächstes Ziel auf der Strecke; Körper als senkrechter Zylinder, Kopf als Kugel
    function traceTargets(x, y, z, dx, dy, dz, max, ownerId, team, res) {
      let best = max; res.target = null; const list = o.targets();
      for (let i = 0; i < list.length; i++) {
        const g = list[i]; if (!g || !g.alive || g.id === ownerId || (team !== undefined && team !== null && g.team === team)) continue;
        const ox = x - g.pos.x, oy = y - g.pos.y, oz = z - g.pos.z;
        const hy = oy - HEAD_Y, b = ox * dx + hy * dy + oz * dz, c = ox * ox + hy * hy + oz * oz - HEAD_R * HEAD_R, D = b * b - c;
        if (D > 0) { const s = -b - Math.sqrt(D); if (s > -0.3 && s < best) { best = Math.max(0, s); res.target = g; res.head = true; } }
        const a2 = dx * dx + dz * dz, b2 = ox * dx + oz * dz, c2 = ox * ox + oz * oz - BODY_R * BODY_R;
        if (a2 > 1e-6) { const D2 = b2 * b2 - a2 * c2; if (D2 > 0) { const q = Math.sqrt(D2); let s = (-b2 - q) / a2; if (s < 0 && (-b2 + q) / a2 > 0) s = 0; const yy = oy + dy * s; if (s >= 0 && s < best && yy > BODY_LO && yy < BODY_HI) { best = s; res.target = g; res.head = false; } } }
      }
      return best;
    }
    const resT = { target: null, head: false };

    function stepShot(p, dist) {
      const w = o.trace(p.x, p.y, p.z, p.dx, p.dy, p.dz, dist, hit); const lim = w < dist ? w : dist; if (o.onPath) o.onPath(p.x, p.y, p.z, p.dx, p.dy, p.dz, lim, p.st.damage * p.mul, p.real, p.owner);
      const s = traceTargets(p.x, p.y, p.z, p.dx, p.dy, p.dz, lim, p.owner, p.team, resT);
      if (resT.target) {
        const g = resT.target, trav = p.dist + s; p.x += p.dx * s; p.y += p.dy * s; p.z += p.dz * s; W0.set(p.x, p.y, p.z);
        const f = p.st.falloff; let dmg = p.st.damage * p.mul; if (f) dmg *= 1 - (1 - f[2]) * clamp((trav - f[0]) / (f[1] - f[0]), 0, 1); if (resT.head) dmg *= p.st.head;
        const shield = g.ref && g.ref.shield > 0; fleshHit(p.type, W0, p.dx, p.dy, p.dz, shield, resT.head, p.type === 'rail');
        if (p.real) o.onHit(p.owner, g, dmg, { head: resT.head, weapon: p.weapon, point: W0.clone(), shield: shield, dx: p.dx, dz: p.dz, shot: p.shot });
        if (p.st.splash) explode(p, g);
        return true;
      }
      p.x += p.dx * lim; p.y += p.dy * lim; p.z += p.dz * lim; p.dist += lim;
      if (w <= dist) { if (!hit.edge && p.real && hit.solid && o.onSolid) o.onSolid(p.owner, hit.solid, p.x, p.y, p.z, p.st.damage * p.mul, p.dx, p.dz); if (p.st.splash) { p.x -= p.dx * 0.12; p.y -= p.dy * 0.12; p.z -= p.dz * 0.12; explode(p, null); } else if (!hit.edge) impact(p.type, W0.set(p.x, p.y, p.z), hit.n, p.dx, p.dy, p.dz, hit.ground, p.quiet); return true; }
      return false;
    }

    let shotNo = 0;
    /* s: { weapon, owner, team, from (Mündung), dir, spread, local, real, mul, eye, silent } */
    function fire(s) {
      const st = WP.statsOf(s.weapon), type = TYPE[s.weapon] || 'wasp', d = s.dir, c = new T.Color(TINT[type]); const own = !!s.local; shotNo++;
      const p0 = s.from; if (!s.silent) { muzzle(type, p0, d, own, s.scoped); snd(type, own ? 0.9 : 1, own ? null : p0); if (type === 'scatter') snd('pump', 0.5, own ? null : p0, 0.36); if (type === 'rail' && own) snd('recharge', 0.8, null, 0.62); }
      basis(d); const rx = right.x, ry = right.y, rz = right.z, ux = up.x, uy = up.y, uz = up.z, n = st.pellets, turn = Math.random() * 6.283;
      let blocked = false; if (s.eye) { tmp.copy(p0).sub(s.eye); const l = tmp.length(); if (l > 0.05) { tmp.divideScalar(l); blocked = o.trace(s.eye.x, s.eye.y, s.eye.z, tmp.x, tmp.y, tmp.z, l, hit) < l; } }
      const q0 = blocked ? s.eye : p0;
      for (let i = 0; i < n; i++) {
        // Schrot: gleichmäßige Rosette mit etwas Zufall; Einzelschuss: Kreis
        const r = (n > 1 ? Math.sqrt((i + 0.4) / n) * rnd(0.8, 1.12) : Math.sqrt(Math.random())) * s.spread, a = n > 1 ? turn + i * 2.39996 + rnd(-0.3, 0.3) : Math.random() * 6.283, ca = Math.cos(a) * r, sa = Math.sin(a) * r;
        let dx = d.x + rx * ca + ux * sa, dy = d.y + ry * ca + uy * sa, dz = d.z + rz * ca + uz * sa; const l = Math.hypot(dx, dy, dz); dx /= l; dy /= l; dz /= l;
        const p = { x: q0.x, y: q0.y, z: q0.z, dx: dx, dy: dy, dz: dz, owner: s.owner, team: s.team, st: st, type: type, weapon: s.weapon, real: s.real !== false, mul: s.mul === undefined ? 1 : s.mul, dist: 0, age: 0, tr: -1, own: own, quiet: n > 1 && i % 3 > 0, shot: shotNo, sx: q0.x, sy: q0.y, sz: q0.z, whiz: own };
        if (!st.speed) {
          const x0 = p.x, y0 = p.y, z0 = p.z; stepShot(p, 260); const L = Math.hypot(p.x - x0, p.y - y0, p.z - z0);
          fx.beam(p0.x, p0.y, p0.z, p.x, p.y, p.z, 0.16, 0x62bcff, 5, 0.75); fx.beam(p0.x, p0.y, p0.z, p.x, p.y, p.z, 0.035, 0xd8f2ff, 14, 0.16);
          for (let k = 0; k < Math.min(44, L * 1.4); k++) { const f = Math.random(), g = f * f; fx.spark(1, p0.x + (p.x - p0.x) * g, p0.y + (p.y - p0.y) * g, p0.z + (p.z - p0.z) * g, rnd(-0.4, 0.4), rnd(-0.2, 0.5), rnd(-0.4, 0.4), 1, 0x7cc8ff, 5, rnd(0.3, 0.9), 0.03, 0); }
          if (!own) whiz(p, L); continue;
        }
        p.c = c; p.tr = 1; shots.push(p);
      }
    }
    function whiz(p, L) { const ex = cam.position.x - p.sx, ey = cam.position.y - p.sy, ez = cam.position.z - p.sz, k = ex * p.dx + ey * p.dy + ez * p.dz; if (k < 0 || k > L) return; const q = Math.hypot(ex - p.dx * k, ey - p.dy * k, ez - p.dz * k); if (q < 2.6) { p.whiz = true; snd('whiz', 0.8, tmp.set(p.sx + p.dx * k, p.sy + p.dy * k, p.sz + p.dz * k).clone()); } }
    function updateShots(dt) {
      for (let i = shots.length - 1; i >= 0; i--) {
        const p = shots[i]; p.age += dt; const L = p.st.speed * dt; const dead = stepShot(p, L) || p.age > p.st.life;
        if (!p.whiz) whiz(p, p.dist);
        const len = Math.min(p.dist, p.type === 'scatter' ? 3.2 : 6.5), g = p.type === 'scatter' ? 5 : 11;
        if (p.type === 'rocket') { // Rauchspur, Triebwerksglut und Gefechtskopf
          if (dead) { if (p.age > p.st.life) explode(p, null); shots.splice(i, 1); continue; }
          p.puff = (p.puff || 0) + L; while (p.puff > 0.55) { p.puff -= 0.55; fx.puff(p.x - p.dx * p.puff, p.y - p.dy * p.puff, p.z - p.dz * p.puff, rnd(-0.25, 0.25), rnd(0, 0.4), rnd(-0.25, 0.25), 1, 0x9a948c, 0.42, rnd(0.8, 1.5), 0.09, rnd(0.4, 0.7)); }
          if (Math.random() < 0.7) fx.spark(0, p.x - p.dx * 0.4, p.y - p.dy * 0.4, p.z - p.dz * 0.4, -p.dx * 6 + rnd(-2, 2), -p.dy * 6 + rnd(-2, 2), -p.dz * 6 + rnd(-2, 2), 2, 0xffa050, 8, rnd(0.1, 0.3), 0.012, 3);
          let b = fx.tracer(); fx.setTracer(b, p.x - p.dx * 1.5, p.y - p.dy * 1.5, p.z - p.dz * 1.5, p.x - p.dx * 0.35, p.y - p.dy * 0.35, p.z - p.dz * 0.35, 0.09, p.c.r * 12, p.c.g * 12, p.c.b * 12, 1); live.push(b); b = fx.tracer(); fx.setTracer(b, p.x - p.dx * 0.45, p.y - p.dy * 0.45, p.z - p.dz * 0.45, p.x, p.y, p.z, 0.055, 0.5, 0.45, 0.4, 1); live.push(b); continue;
        }
        // Ein Bild lang sichtbare Spur (Dauer 0 = bis zum nächsten Setzen): Platz jedes Mal neu holen
        if (len > 0.4) { const b = fx.tracer(); fx.setTracer(b, p.x - p.dx * len, p.y - p.dy * len, p.z - p.dz * len, p.x, p.y, p.z, p.type === 'scatter' ? 0.018 : 0.026, p.c.r * g, p.c.g * g, p.c.b * g, 1); live.push(b); }
        if (dead) shots.splice(i, 1);
      }
    }
    const live = [];
    function clearTracers() { for (let i = 0; i < live.length; i++) fx.setTracer(live[i], 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0); live.length = 0; }

    /* ---------------------------------------------------------------- Waffenzustand des Spielers */
    const L = { name: WP.order[0], mags: {}, cd: 0, reloading: false, reloadT: 0, reloadMax: 1, draw: 0, bloom: 0, sinceShot: 9, heat: 0, aim: 0, dryAt: 0 };
    WP.order.forEach(function (n) { L.mags[n] = WP.statsOf(n).mag; });
    Object.defineProperty(L, 'mag', { get: function () { return L.mags[L.name]; }, set: function (v) { L.mags[L.name] = v; } });
    Object.defineProperty(L, 'stats', { get: function () { return WP.statsOf(L.name); } });
    Object.defineProperty(L, 'type', { get: function () { return TYPE[L.name]; } });
    L.select = function (name, silent) { if (!WP.stats[name]) name = WP.order[0]; if (name === L.name && !silent) return false; if (!silent && WP.statsOf(name).single && L.mags[name] <= 0) { snd('dry', 0.6); return false; } L.name = name; L.reloading = false; L.draw = silent ? 0 : L.stats.draw; L.bloom = 0; L.cd = 0; if (!silent) snd('draw', 0.7); hud.weapon(); if (o.onWeapon) o.onWeapon(name); return true; };
    L.cycle = function (d) { const n = WP.order.length; let i = WP.order.indexOf(L.name); do i = (i + d + n) % n; while (WP.statsOf(WP.order[i]).single && L.mags[WP.order[i]] <= 0); return L.select(WP.order[i]); };
    L.reload = function () { if (L.reloading || L.stats.single || L.mag >= L.stats.mag || L.draw > 0) return false; L.reloading = true; L.reloadMax = L.reloadT = L.stats.reload; snd('magOut', 0.7); snd('magIn', 0.8, null, L.reloadMax * 0.62); snd('bolt', 0.8, null, L.reloadMax * 0.86); hud.weapon(); return true; };
    L.refill = function () { WP.order.forEach(function (n) { L.mags[n] = WP.statsOf(n).mag; }); L.reloading = false; L.cd = 0; L.draw = 0; L.bloom = 0; hud.weapon(); };
    L.spread = function (moving, air) { const s = L.stats; const b = s.spread + (s.spreadAim - s.spread) * L.aim; return b * (1 + (moving ? 0.55 : 0) * (1 - L.aim * 0.6) + (air ? 0.9 : 0)) + L.bloom * (1 - 0.45 * L.aim); };
    L.update = function (dt) {
      L.cd = Math.max(0, L.cd - dt); L.draw = Math.max(0, L.draw - dt); L.sinceShot += dt; if (L.sinceShot > 0.12) L.bloom *= Math.exp(-dt * 9);
      if (L.reloading) { L.reloadT -= dt; if (L.reloadT <= 0) { L.reloading = false; L.mag = L.stats.mag; hud.weapon(); } }
      else if (L.stats.single) { if (L.mag <= 0 && L.sinceShot > 0.7) L.select(WP.order[0]); } // verschossen: zurück zum Sturmgewehr
      else if (L.mag <= 0 && L.sinceShot > 0.28) L.reload();
    };
    L.canFire = function () { return L.cd <= 0 && L.draw <= 0 && !L.reloading && L.mag > 0; };

    /* Ein Schussversuch des Spielers. s: { owner, team, muzzle, eye, moving, air } -> Schussdaten für das Netzwerk oder null */
    function playerFire(s) {
      if (!L.canFire()) { if (L.mag <= 0 && !L.reloading && now - L.dryAt > 0.3) { L.dryAt = now; snd('dry', 0.6); } return null; }
      const st = L.stats; const aim = rig.aimPoint(s.owner, s.team), from = s.muzzle; const scoped = rig.scoped;
      if (scoped) from.copy(rig.pos).addScaledVector(rig.dir, 0.7).addScaledVector(UP, -0.12);
      const d = aim.clone().sub(from); if (d.lengthSq() < 1.2 || d.dot(rig.dir) < 0) d.copy(rig.dir); d.normalize();
      fire({ weapon: L.name, owner: s.owner, team: s.team, from: from, eye: scoped ? null : s.eye, dir: d, spread: L.spread(s.moving, s.air), local: true, real: true, scoped: scoped });
      L.mag--; L.cd = st.cd; L.sinceShot = 0; L.bloom = Math.min(st.bloomMax, L.bloom + st.bloom); rig.kick(st);
      if (L.type === 'wasp') { basis(d); fx.shell(tmp.copy(from).addScaledVector(d, -0.45), right.clone(), up.clone(), 'wasp', o.ground(from.x, from.y, from.z)); }
      else if (L.type !== 'rocket') { const f = from.clone().addScaledVector(d, -0.4), k = L.type; basis(d); const r = right.clone(), u = up.clone(); setTimeout(function () { fx.shell(f, r, u, k, o.ground(f.x, f.y, f.z)); }, k === 'scatter' ? 420 : 640); }
      hud.weapon(); return { origin: from, dir: d };
    }

    /* ---------------------------------------------------------------- Schulterkamera */
    const rig = { pos: V(), dir: new T.Vector3(0, 0, 1), scoped: false, near: false, fov: cam.fov, base: Math.min(64, cam.fov), recP: 0, recY: 0, vP: 0, vY: 0, trauma: 0, dist: 3, side: 0.6, y: null, bob: 0, sens: 1, first: true, roll: 0 };
    const pv = V(), sh = V(), rr = V(), ct = { n: V(), cam: true };
    rig.kick = function (st) { const k = 1 - 0.3 * L.aim; rig.vP -= st.kick * 26 * k; rig.vY += rnd(-1, 1) * st.kickSide * 26 * k; if (o.input) { o.input.pitch = clamp(o.input.pitch - st.kick * 0.32 * k, -1.48, 1.48); o.input.yaw += rnd(-1, 1) * st.kickSide * 0.3; } rig.trauma = Math.min(1, rig.trauma + st.shake); rig.punch = st.shake; };
    rig.shake = function (a) { rig.trauma = Math.min(1, rig.trauma + a); };
    rig.reset = function () { rig.first = true; };
    /* s: { pos (Füße), yaw, pitch, aiming, sprint, moving, vehicle, crouch } */
    rig.update = function (dt, s) {
      const st = L.stats, wantAim = s.aiming && !s.vehicle && !L.reloading; L.aim += ((wantAim ? 1 : 0) - L.aim) * damp(st.scope ? 13 : 16, dt); if (Math.abs(L.aim - (wantAim ? 1 : 0)) < 0.004) L.aim = wantAim ? 1 : 0;
      // Rückstoß-Feder (kehrt zurück), Rest bleibt über o.input erhalten
      const sub = Math.max(1, Math.ceil(dt / 0.008)), h = dt / sub; for (let i = 0; i < sub; i++) { rig.vP += (-rig.recP * 260 - rig.vP * 24) * h; rig.vY += (-rig.recY * 260 - rig.vY * 24) * h; rig.recP += rig.vP * h; rig.recY += rig.vY * h; }
      const yaw = s.yaw + rig.recY, pitch = clamp(s.pitch + rig.recP, -1.5, 1.5), cp = Math.cos(pitch);
      rig.dir.set(Math.sin(yaw) * cp, -Math.sin(pitch), Math.cos(yaw) * cp); rr.set(-Math.cos(yaw), 0, Math.sin(yaw));
      if (rig.first || rig.y === null || Math.abs(rig.y - s.pos.y) > 3) rig.y = s.pos.y; else rig.y += (s.pos.y - rig.y) * damp(18, dt);
      const scope = st.scope && !s.vehicle ? L.aim : 0; rig.scoped = scope > 0.82;
      const k = L.aim; pv.set(s.pos.x, rig.y + (s.vehicle ? 1.75 : 1.56), s.pos.z);
      const side = s.vehicle ? 0 : (0.62 - 0.1 * k) * (1 - scope), rise = s.vehicle ? 0.9 : 0.2 * (1 - scope) - 0.02 * k;
      let dist = s.vehicle ? 6 : 3.15 + (st.scope ? -3.15 * scope : (st.aimDist - 3.15) * k) + (s.sprint && !k ? 0.35 : 0);
      // Schulterpunkt: nicht durch Wände neben der Figur
      sh.copy(rr).multiplyScalar(side); sh.y += rise; let l = sh.length(); if (l > 0.02) { sh.divideScalar(l); const q = o.trace(pv.x, pv.y, pv.z, sh.x, sh.y, sh.z, l + 0.22, ct); if (q < l + 0.22) l = Math.max(0, q - 0.22); pv.addScaledVector(sh, l); }
      // Abstand: erstes Hindernis hinter der Schulter, mit seitlichen Fühlern
      if (dist > 0.05) {
        let free = dist; const m = 0.24; for (let i = 0; i < 5; i++) { const ax = i === 1 ? 0.2 : i === 2 ? -0.2 : 0, ay = i === 3 ? 0.18 : i === 4 ? -0.18 : 0; const q = o.trace(pv.x + rr.x * ax, pv.y + ay, pv.z + rr.z * ax, -rig.dir.x, -rig.dir.y, -rig.dir.z, dist + m, ct); if (q < free + m) free = Math.max(0, q - m); }
        if (rig.first || free < rig.dist) rig.dist = free; else rig.dist += (free - rig.dist) * damp(7, dt);
      } else rig.dist = dist;
      if (scope > 0) rig.dist = Math.min(rig.dist, dist);
      rig.pos.copy(pv).addScaledVector(rig.dir, -rig.dist); const fl = o.ground(rig.pos.x, rig.y + 0.4, rig.pos.z) + 0.22; if (rig.pos.y < fl) rig.pos.y = fl;
      rig.near = rig.dist < 0.85 || scope > 0.55; rig.first = false;
      cam.position.copy(rig.pos); tmp.copy(rig.pos).addScaledVector(rig.dir, 10); cam.up.set(0, 1, 0); cam.lookAt(tmp);
      // Kamera wippt im Laufrhythmus mit (nur Darstellung), beim Zielen kaum
      const mv = s.move, bw = mv ? mv.amp * (1 - mv.air) * (1 - 0.8 * k) * Math.min(1, 0.4 + mv.v / 14) : 0;
      if (bw > 0.001) { cam.position.y += bw * 0.034 * Math.sin(2 * mv.g); const bx = bw * 0.03 * Math.sin(mv.g); cam.position.x += rr.x * bx; cam.position.z += rr.z * bx; cam.rotateZ(bw * 0.0035 * Math.sin(mv.g)); }
      // Wackeln nur in der Darstellung, nicht im Zielstrahl
      rig.trauma = Math.max(0, rig.trauma - dt * 2.6); const a = rig.trauma * rig.trauma * (1 - 0.75 * scope), n = now * 31; rig.roll += ((s.strafe || 0) * -0.012 - rig.roll) * damp(6, dt);
      cam.rotateZ(rig.roll + a * 0.045 * Math.sin(n * 1.1)); cam.rotateX(a * 0.028 * Math.sin(n * 1.7 + 1)); cam.rotateY(a * 0.028 * Math.sin(n * 1.3 + 2));
      rig.punch = (rig.punch || 0) * Math.exp(-dt * 14); const f = rig.base + (st.aimFov - rig.base) * k + (s.sprint && s.moving ? 5 * (1 - k) : 0) + rig.punch * 5 * (1 - scope);
      rig.fov += (f - rig.fov) * damp(16, dt); if (Math.abs(cam.fov - rig.fov) > 0.01) { cam.fov = rig.fov; cam.updateProjectionMatrix(); }
      rig.sens = Math.tan(cam.fov * Math.PI / 360) / Math.tan(rig.base * Math.PI / 360); cam.updateMatrixWorld();
      hud.frame(s);
    };
    // Punkt unter dem Fadenkreuz: erster Treffer hinter der eigenen Figur
    const ap = V(), rA = { target: null, head: false }, at = { n: V() };
    rig.aimPoint = function (owner, team) {
      const s0 = rig.dist + 0.35, x = rig.pos.x + rig.dir.x * s0, y = rig.pos.y + rig.dir.y * s0, z = rig.pos.z + rig.dir.z * s0; const w = Math.min(180, o.trace(x, y, z, rig.dir.x, rig.dir.y, rig.dir.z, 180, at));
      const s = traceTargets(x, y, z, rig.dir.x, rig.dir.y, rig.dir.z, w, owner, team, rA); rig.target = rA.target; return ap.set(x, y, z).addScaledVector(rig.dir, s);
    };

    /* ---------------------------------------------------------------- HUD */
    const hud = makeHud(o, L, rig, cam);

    const agg = new Map();
    return {
      fx: fx, fire: fire, playerFire: playerFire, load: L, rig: rig, hud: hud, death: death, impact: impact, sound: snd, invert: invert, TYPE: TYPE,
      // Trefferanzeige des Spielers (Schrot wird je Schuss zusammengefasst)
      confirm: function (g, dmg, info, killed) {
        const key = g.id + ':' + info.shot; let a = agg.get(key); if (!a) { a = { sum: 0, el: hud.number(), at: now }; agg.set(key, a); if (agg.size > 40) agg.delete(agg.keys().next().value); snd(info.head ? 'head' : 'hit', info.head ? 0.8 : 0.7); }
        a.sum += dmg; a.head = a.head || info.head; hud.setNumber(a.el, a.sum, a.head, info.shield, g.pos.x, g.pos.y + 1.9, g.pos.z); hud.marker(a.head, killed); if (killed) { snd('kill', 0.9); hud.kill(a.head); }
      },
      hurt: function (amount) { rig.shake(Math.min(0.5, 0.12 + amount / 90)); if (window.ArenaGfx && ArenaGfx.post) ArenaGfx.post.hurt = Math.min(1, ArenaGfx.post.hurt + 0.08 + amount / 110); },
      clear: function () { shots.length = 0; clearTracers(); },
      update: function (dt) { now += dt; clearTracers(); updateShots(dt); L.update(dt); fx.update(dt); }
    };
  }

  /* ==================================================================== Kampf-HUD */
  const ICON = {
    'Wespenstich': '<svg viewBox="0 0 64 24"><path d="M2 9h9l3-3h22l2 3h22v3H40l-3 3h-7l-3 7h-6l2-7h-7l-3 3H6l-4 2z"/></svg>',
    'Drossel': '<svg viewBox="0 0 64 24"><path d="M2 8h12l4-3h40v4H46v5H30v-3h-6l-3 3-2 7h-6l2-8-5 1-8 5z"/><path d="M48 11h10v2H48z"/></svg>',
    'Langeder Atempause': '<svg viewBox="0 0 64 24"><path d="M1 11h12l3-2h8V7h-2V3h16v4h-2v2h27v2H40l-4 3h-8l-2 6h-5l1-6h-6l-4 2-9 4z"/></svg>',
    'Donnerkeil': '<svg viewBox="0 0 64 24"><path d="M2 5l6 2h38v-2h4v2l12 3-12 3v2h-4v-2H34l-2 8h-5l2-8H20l-1 6h-5l1-6H8l-6 2z"/></svg>'
  };
  function makeHud(o, L, rig, cam) {
    const root = document.createElement('div'); root.className = 'cx'; root.setAttribute('aria-hidden', 'true');
    root.innerHTML = '<div class="cxScope"><i class="v"></i><i class="h"></i><b></b><span class="cxRange"></span></div><div class="cxCross"><i class="a"></i><i class="b"></i><i class="c"></i><i class="d"></i><em></em><s></s></div><svg class="cxReload" viewBox="0 0 44 44"><circle cx="22" cy="22" r="19"/><circle cx="22" cy="22" r="19" class="p"/></svg><div class="cxMark"><i></i><i></i><i></i><i></i></div><div class="cxKill"></div><div class="cxNums"></div><div class="cxSlots"></div>';
    (o.hudRoot || document.body).appendChild(root); (o.hudRoot || document.body).classList.add('cxOn');
    const $ = function (c) { return root.querySelector(c); }; const cross = $('.cxCross'), scope = $('.cxScope'), mark = $('.cxMark'), kl = $('.cxKill'), nums = $('.cxNums'), slots = $('.cxSlots'), rel = $('.cxReload'), relP = $('.cxReload .p'), range = $('.cxRange');
    const pool = []; for (let i = 0; i < 18; i++) { const e = document.createElement('span'); nums.appendChild(e); pool.push({ e: e, t: 9, p: new T.Vector3(), dx: 0 }); } let pc = 0;
    WP.order.forEach(function (n, i) { const e = document.createElement('div'); e.className = 'cxSlot'; e.innerHTML = '<kbd>' + (i + 1) + '</kbd>' + ICON[n] + '<span></span>'; slots.appendChild(e); });
    let spread = 10, last = '', moving = false; const pr = new T.Vector3();
    const H = {
      root: root,
      weapon: function () { Array.prototype.forEach.call(slots.children, function (e, i) { const n = WP.order[i]; e.classList.toggle('on', n === L.name); e.classList.toggle('empty', L.mags[n] <= 0); e.lastChild.textContent = L.mags[n]; }); cross.className = 'cxCross ' + TYPE[L.name]; if (o.onAmmo) o.onAmmo(L); },
      number: function () { const s = pool[pc]; pc = (pc + 1) % pool.length; s.t = 0; s.dx = (Math.random() - 0.5) * 34; return s; },
      setNumber: function (s, v, head, shield, x, y, z) { s.t = Math.min(s.t, 0.05); s.p.set(x, y, z); s.e.textContent = Math.round(v); s.e.className = head ? 'head' : shield ? 'shield' : ''; },
      marker: function (head, killed) { mark.className = 'cxMark'; void mark.offsetWidth; mark.className = 'cxMark show' + (head ? ' head' : '') + (killed ? ' kill' : ''); },
      kill: function (head) { kl.innerHTML = ''; const b = document.createElement('b'); b.textContent = head ? t('combat.headshot', null, 'Kopftreffer') : t('combat.kill', null, 'Ausgeschaltet'); kl.appendChild(b); kl.className = 'cxKill'; void kl.offsetWidth; kl.className = 'cxKill show' + (head ? ' head' : ''); },
      frame: function (s) {
        const f = innerHeight / 2 / Math.tan(cam.fov * Math.PI / 360); const target = Math.max(4, Math.tan(L.spread(s.moving, s.air)) * f); spread += (target - spread) * 0.35;
        const op = s.vehicle || rig.scoped ? 0 : 1; const key = spread.toFixed(1) + op; if (key !== last) { last = key; cross.style.setProperty('--s', spread.toFixed(1) + 'px'); cross.style.opacity = op; }
        rig.aimPoint(o.localId(), o.localTeam ? o.localTeam() : null); cross.classList.toggle('hot', !!rig.target); scope.classList.toggle('hot', !!rig.target);
        scope.classList.toggle('on', rig.scoped); if (rig.scoped) range.textContent = Math.round(rig.aimPoint(o.localId(), o.localTeam ? o.localTeam() : null).distanceTo(rig.pos)) + ' m';
        rel.classList.toggle('on', L.reloading); if (L.reloading) relP.style.strokeDashoffset = 119.4 * L.reloadT / L.reloadMax;
        const dt = s.dt || 0.016; for (let i = 0; i < pool.length; i++) { const q = pool[i]; if (q.t > 0.9) { if (q.vis) { q.vis = false; q.e.style.opacity = 0; } continue; } q.t += dt; pr.copy(q.p); pr.y += q.t * 0.9; pr.project(cam); const vis = pr.z < 1; q.vis = true; q.e.style.opacity = vis ? Math.min(1, (0.9 - q.t) * 3) : 0; q.e.style.transform = 'translate(' + ((pr.x * 0.5 + 0.5) * innerWidth + q.dx).toFixed(1) + 'px,' + ((0.5 - pr.y * 0.5) * innerHeight).toFixed(1) + 'px) translate(-50%,-50%) scale(' + (1 + Math.max(0, 0.12 - q.t) * 5).toFixed(2) + ')'; }
      }
    };
    setTimeout(H.weapon, 0); return H;
  }

  window.ArenaCombat = { create: create, TYPE: TYPE, KEY: KEY, options: options };
})();
