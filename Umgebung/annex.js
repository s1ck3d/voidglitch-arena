/* Aufbauten der Karten: Häuser, Dächer, Stege, Treppen, Labyrinthe, Container.
   Umgebung/annex-maps.js beschreibt je Karte, was gebaut wird; dieser Baukasten erzeugt daraus
   Geometrie (je Werkstoff ein Mesh) und passende Solids für Bewegung, Schüsse und Wegfindung.
   Werkstoffe: [Textur aus gfx/tex, Farbe, Optionen]. Der Materialname „Annex_<Textur>“ steuert in
   js/gfx.js die Oberfläche. */
(function () {
  'use strict';
  const MAPS = {}, TEX = {};
  // Vor dem Bau bekannte Texturen je Karte (js/gfx.js lädt sie mit)
  function define(id, tex, build) { MAPS[id] = build; TEX[id] = tex; }

  function kit(T, scene, world, id) {
    const parts = new Map(), solids = world.solids, old = solids.slice(), group = new T.Group(); group.name = 'Aufbauten'; let seed = 5;
    const rnd = function () { seed = seed * 16807 % 2147483647; return seed / 2147483647; };
    const m4 = new T.Matrix4(), q = new T.Quaternion(), v = new T.Vector3(), one = new T.Vector3(1, 1, 1), UP = new T.Vector3(0, 1, 0);
    function push(mat, geo, matrix) {
      const g = geo.index ? geo.toNonIndexed() : geo; g.applyMatrix4(matrix); const k = mat.join('|'); let e = parts.get(k); if (!e) { e = { mat: mat, list: [], n: 0 }; parts.set(k, e); } e.list.push(g); e.n += g.attributes.position.count;
    }
    function add(mat, geo, x, y, z, yaw) { push(mat, geo, m4.compose(v.set(x, y, z), q.setFromAxisAngle(UP, yaw || 0), one)); }
    // lokale Koordinaten → Welt (Drehung wie THREE.rotation.y)
    function loc(x, z, yaw, lx, lz) { const c = Math.cos(yaw || 0), s = Math.sin(yaw || 0); return [x + lx * c + lz * s, z - lx * s + lz * c]; }
    // Platz frei? Prüft gegen die ursprünglichen Objekte, Startpunkte und Flaggen der Karte
    function free(x, z, r, y) {
      for (let i = 0; i < old.length; i++) { const s = old[i]; if (s.shape === 'rail' || (s.top != null && s.top <= (y || 0) + 0.12) || (s.bottom != null && s.bottom > (y || 0) + 3.2)) continue; const dx = x - s.x, dz = z - s.z; if (s.hx != null) { const c = Math.cos(s.yaw || 0), n = Math.sin(s.yaw || 0); if (Math.abs(dx * c - dz * n) < s.hx + r && Math.abs(dx * n + dz * c) < s.hz + r) return false; } else if (Math.hypot(dx, dz) < (s.r || 0) + r) return false; }
      const near = function (l, d) { return (l || []).some(function (p) { return Math.hypot(p.x - x, p.z - z) < d + r; }); };
      return !near(world.spawns, 2.6) && !near(world.flags, 3);
    }
    const K = { rnd: rnd, free: free, loc: loc, solids: solids, group: group, world: world,
      // Quader von y0 bis y1; o: yaw, solid (false = nur Optik)
      box: function (x, z, hx, hz, y0, y1, mat, o) {
        o = o || {}; add(mat, new T.BoxGeometry(hx * 2, y1 - y0, hz * 2), x, (y0 + y1) / 2, z, o.yaw);
        if (o.solid !== false) { const s = { shape: 'box', x: x, z: z, yaw: o.yaw || 0, hx: hx, hz: hz, top: y1, far: Math.hypot(hx, hz), annex: true }; if (y0 > 0.3) s.bottom = y0; if (o.walk === false) s.walk = false; solids.push(s); return s; }
      },
      cyl: function (x, z, r, y0, y1, mat, o) { o = o || {}; add(mat, new T.CylinderGeometry(o.r2 || r, r, y1 - y0, o.seg || 20), x, (y0 + y1) / 2, z, o.yaw); if (o.solid !== false) { const s = { shape: 'cyl', x: x, z: z, r: r * (o.seg && o.seg < 9 ? 0.94 : 1), top: y1, far: r, annex: true }; solids.push(s); } },
      geo: function (g, x, y, z, yaw, mat) { add(mat, g, x, y, z, yaw); },
      // Schräge von (x0,z0,y0) nach (x1,z1,y1), Breite w; thick = freitragend, sonst bis zum Boden gefüllt
      ramp: function (x0, z0, y0, x1, z1, y1, w, mat, o) {
        o = o || {}; const dx = x1 - x0, dz = z1 - z0, l = Math.hypot(dx, dz), yaw = Math.atan2(-dz, dx), t = o.thick, g = new T.BufferGeometry(), a = -l / 2, b = l / 2, h = w / 2, base = o.base || 0, A = t ? y0 - t : base, B = t ? y1 - t : base;
        const P = [[a, y0, -h], [b, y1, -h], [b, y1, h], [a, y0, h], [a, A, -h], [b, B, -h], [b, B, h], [a, A, h]], F = [[0, 3, 2, 1], [4, 5, 6, 7], [0, 1, 5, 4], [3, 7, 6, 2], [0, 4, 7, 3], [1, 2, 6, 5]], pos = []; F.forEach(function (f) { [0, 1, 2, 0, 2, 3].forEach(function (k) { pos.push.apply(pos, P[f[k]]); }); });
        g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.computeVertexNormals(); g.setAttribute('uv', new T.Float32BufferAttribute(new Float32Array(pos.length / 3 * 2), 2));
        if (o.show !== false) add(mat, g, (x0 + x1) / 2, 0, (z0 + z1) / 2, yaw);
        const s = { shape: 'ramp', x: (x0 + x1) / 2, z: (z0 + z1) / 2, yaw: yaw, y0: (y0 + y1) / 2, slopeX: (y1 - y0) / l, slopeZ: 0, hx: l / 2, hz: h, far: Math.hypot(l / 2, h), annex: true }; const low = Math.min(A, B); if (low > 1.7) s.bottom = low; if (o.solid !== false) solids.push(s); return s;
      },
      // Treppe: sichtbare Stufen, Lauffläche als Schräge, Wangen und Handlauf
      stairs: function (x0, z0, y0, x1, z1, y1, w, mat, trim, o) {
        o = o || {}; const n = Math.max(2, Math.round(Math.abs(y1 - y0) / 0.19)), l = Math.hypot(x1 - x0, z1 - z0), yaw = Math.atan2(-(z1 - z0), x1 - x0), open = o.open;
        for (let i = 0; i < n; i++) { const k = (i + 0.5) / n, top = y0 + (y1 - y0) * (i + 1) / n; K.box(x0 + (x1 - x0) * k, z0 + (z1 - z0) * k, l / n / 2 + (open ? 0.03 : 0), w / 2 - 0.06, open ? top - 0.07 : (o.base || 0), top, mat, { yaw: yaw, solid: false }); }
        K.ramp(x0, z0, y0, x1, z1, y1, w, mat, { show: false, thick: open ? 0.3 : 0 });
        [-1, 1].forEach(function (s) { const p = loc(x0, z0, yaw, 0, s * w / 2), r = loc(x1, z1, yaw, 0, s * w / 2); K.ramp(p[0], p[1], y0 + 0.24, r[0], r[1], y1 + 0.24, 0.09, trim, { thick: 0.5, solid: false }); if (o.rail !== false) K.rail(p[0], p[1], y0, r[0], r[1], y1, trim); }); },
      // Geländer: Pfosten und zwei Holme; solid = hält Figuren (überspringbar)
      rail: function (x0, z0, y0, x1, z1, y1, mat, solid) {
        const l = Math.hypot(x1 - x0, z1 - z0), n = Math.max(1, Math.round(l / 1.6)); for (let i = 0; i <= n; i++) { const k = i / n; K.box(x0 + (x1 - x0) * k, z0 + (z1 - z0) * k, 0.03, 0.03, y0 + (y1 - y0) * k, y0 + (y1 - y0) * k + 1, mat, { solid: false }); }
        [0.5, 1].forEach(function (h) { K.ramp(x0, z0, y0 + h, x1, z1, y1 + h, 0.06, mat, { thick: 0.06, solid: false }); });
        if (solid) solids.push({ shape: 'box', x: (x0 + x1) / 2, z: (z0 + z1) / 2, yaw: Math.atan2(-(z1 - z0), x1 - x0), hx: l / 2, hz: 0.05, top: Math.max(y0, y1) + 1, bottom: Math.max(0.01, Math.min(y0, y1)), far: l / 2 + 0.05, walk: false, annex: true });
      },
      // Plattform: Deck mit Randprofil, Stützen in den Ecken, Geländer an den genannten Seiten (n, o, s, w)
      deck: function (x, z, hx, hz, y, mat, trim, o) {
        o = o || {}; const t = o.t || 0.3; K.box(x, z, hx, hz, y - t, y, mat); K.box(x, z, hx + 0.06, hz + 0.06, y - t - 0.12, y - 0.07, trim, { solid: false });
        if (o.posts !== false) { const nx = Math.max(1, Math.round(hx / 3.5)), nz = Math.max(1, Math.round(hz / 3.5)); for (let i = 0; i <= nx; i++) for (let k = 0; k <= nz; k++) { if (i > 0 && i < nx && k > 0 && k < nz) continue; const px = x + (hx - 0.25) * (i / nx * 2 - 1), pz = z + (hz - 0.25) * (k / nz * 2 - 1); if (!free(px, pz, 0.2)) continue; K.box(px, pz, 0.14, 0.14, 0, y - t, trim); K.box(px, pz, 0.26, 0.26, 0, 0.16, trim, { solid: false }); } }
        const S = { n: [-hx, -hz, hx, -hz], s: [-hx, hz, hx, hz], w: [-hx, -hz, -hx, hz], o: [hx, -hz, hx, hz] }; (o.rails || '').split('').forEach(function (c) { const e = S[c]; if (e) K.rail(x + e[0], z + e[1], y, x + e[2], z + e[3], y, trim, true); });
      },
      // Wand mit Sockel und Abdeckung; achsparallel oder gedreht
      wall: function (x0, z0, x1, z1, h, th, mat, trim, o) {
        o = o || {}; const yaw = Math.atan2(-(z1 - z0), x1 - x0), l = Math.hypot(x1 - x0, z1 - z0) / 2, x = (x0 + x1) / 2, z = (z0 + z1) / 2, y = o.y || 0; K.box(x, z, l, th / 2, y, y + h, mat, { yaw: yaw });
        if (trim) { K.box(x, z, l + 0.05, th / 2 + 0.05, y, y + 0.22, trim, { yaw: yaw, solid: false }); if (o.cap !== false) K.box(x, z, l + 0.06, th / 2 + 0.06, y + h - 0.13, y + h + 0.01, trim, { yaw: yaw, solid: false }); }
      },
      // Wand mit Öffnungen: list = [Mitte (−1…1), Breite, Unterkante, Oberkante]
      holed: function (x0, z0, x1, z1, y, h, th, mat, trim, list) {
        const l = Math.hypot(x1 - x0, z1 - z0), yaw = Math.atan2(-(z1 - z0), x1 - x0), ux = (x1 - x0) / l, uz = (z1 - z0) / l; const seg = function (a, b, lo, hi, m, w, so) { if (b - a < 0.02 || hi - lo < 0.02) return; const c = (a + b) / 2; K.box(x0 + ux * c, z0 + uz * c, (b - a) / 2, w / 2, lo, hi, m, { yaw: yaw, solid: so }); };
        let at = 0; list.slice().sort(function (a, b) { return a[0] - b[0]; }).forEach(function (o) { const c = (o[0] + 1) / 2 * l, a = c - o[1] / 2, b = c + o[1] / 2; seg(at, a, y, y + h, mat, th); seg(a, b, y, y + o[2], mat, th); seg(a, b, y + o[3], y + h, mat, th);
          if (trim) { seg(a - 0.09, a + 0.03, y + o[2], y + o[3], trim, th + 0.12, false); seg(b - 0.03, b + 0.09, y + o[2], y + o[3], trim, th + 0.12, false); seg(a - 0.16, b + 0.16, y + o[3] - 0.03, y + o[3] + 0.13, trim, th + 0.16, false); if (o[2] > 0.1) seg(a - 0.12, b + 0.12, y + o[2] - 0.1, y + o[2] + 0.02, trim, th + 0.26, false); } at = b; });
        seg(at, l, y, y + h, mat, th); if (trim) seg(-0.05, l + 0.05, y + h - 0.12, y + h + 0.01, trim, th + 0.1, false);
      },
      // Haus: Geschosse mit Türen/Fenstern, Decken, Außentreppe, begehbares Dach
      // o: floors, doors 'nosw' (Erdgeschoss), wall, trim, floor, roof ('flat' | 'gable' | 'shed'), roofMat, stair ('n','o','s','w' oder ''), broken
      house: function (x, z, hx, hz, o) {
        const H = o.h || 3.3, F = o.floors || 1, th = 0.34, W = o.wall, tr = o.trim; const edge = { n: [-hx, -hz, hx, -hz], s: [hx, hz, -hx, hz], w: [-hx, hz, -hx, -hz], o: [hx, -hz, hx, hz] };
        for (let f = 0; f < F; f++) {
          const y = f * H; 'nosw'.split('').forEach(function (c) {
            const e = edge[c], len = Math.hypot(e[2] - e[0], e[3] - e[1]), list = []; if (o.broken && rnd() < o.broken && f === F - 1 && (o.up || '').indexOf(c) < 0) { const k = 1 + rnd() * 1.4; K.wall(x + e[0], z + e[1], x + e[0] + (e[2] - e[0]) * 0.42, z + e[1] + (e[3] - e[1]) * 0.42, k + 0.9, th, W, null, { y: y }); K.wall(x + e[0] + (e[2] - e[0]) * 0.42, z + e[1] + (e[3] - e[1]) * 0.42, x + e[0] + (e[2] - e[0]) * 0.66, z + e[1] + (e[3] - e[1]) * 0.66, k * 0.55, th, W, null, { y: y }); return; }
            const door = f === 0 ? o.doors.indexOf(c) >= 0 : (o.up || '').indexOf(c) >= 0; if (door) list.push([o.doorAt && f === 0 ? o.doorAt : 0, 2.8, 0, 2.6]); const n = Math.floor(len / 4.2); for (let i = 0; i < n; i++) { const p = (i + 0.5) / n * 2 - 1; if (door && Math.abs(p) * len / 2 < 2.6) continue; list.push([p, 1.5, 0.95, 2.35]); }
            K.holed(x + e[0], z + e[1], x + e[2], z + e[3], y, H, th, W, tr, list);
          });
          if (f < F - 1 || o.roof === 'flat') K.box(x, z, hx, hz, y + H - 0.24, y + H, o.floor || W);
        }
        const top = F * H;
        if (o.roof === 'flat') { ['n', 'o', 's', 'w'].forEach(function (c) { if (c === o.open) return; const e = edge[c]; K.wall(x + e[0], z + e[1], x + e[2], z + e[3], 0.55, 0.3, W, tr, { y: top }); }); }
        if (o.roof === 'gable') { const r = o.rise || hz * 0.42, ov = 0.45; K.ramp(x, z - hz - ov, top - ov * r / hz, x, z, top + r, hx * 2 + 0.9, o.roofMat, { thick: 0.22 }); K.ramp(x, z + hz + ov, top - ov * r / hz, x, z, top + r, hx * 2 + 0.9, o.roofMat, { thick: 0.22 }); K.box(x, z, hx + 0.5, 0.14, top + r - 0.1, top + r + 0.08, tr, { solid: false }); [-1, 1].forEach(function (s) { for (let i = 0; i < 8; i++) { const a = i / 8, w = hz * (1 - (i + 0.5) / 8); K.box(x + s * (hx - 0.17), z, 0.17, w, top + r * a - 0.05, top + r * (a + 0.125), W, { solid: false }); } }); }
        if (o.roof === 'shed') K.shed(x, z, hx, hz, top, o.roofMat, tr, o.glass);
      },
      // Industriedach: Sheddach (Sägezahn) mit Lichtbändern; jede Stufe ist mit einem Sprung zu schaffen
      shed: function (x, z, hx, hz, y, mat, trim, glass, o) {
        o = o || {}; const n = o.n || Math.max(2, Math.round(hx * 2 / 5.5)), w = hx * 2 / n, r = o.rise || 0.95; K.box(x, z, hx + 0.12, hz + 0.12, y - 0.2, y + 0.02, trim, { solid: false });
        for (let i = 0; i < n; i++) { const a = x - hx + i * w; K.ramp(a, z, y, a + w - 0.12, z, y + r, hz * 2 + 0.3, mat, { base: y - 0.05 }); K.box(a + w - 0.06, z, 0.05, hz - 0.1, y + 0.06, y + r - 0.1, glass, { solid: false }); K.box(a + w - 0.1, z, 0.12, hz + 0.2, y + r - 0.06, y + r + 0.05, trim, { solid: false }); for (let k = 0; k <= 6; k++) K.box(a + w - 0.02, z - hz + 0.1 + k / 6 * (hz * 2 - 0.2), 0.04, 0.04, y, y + r, trim, { solid: false }); }
      },
      // Labyrinth aus Text: '#' Wand, ' ' frei; waagerechte und senkrechte Läufe werden zusammengefasst
      maze: function (rows, cell, cx, cz, fn) {
        const H = rows.length, W = rows[0].length, X = function (i) { return cx + (i - (W - 1) / 2) * cell; }, Z = function (j) { return cz + (j - (H - 1) / 2) * cell; }, on = function (i, j) { return j >= 0 && j < H && i >= 0 && i < W && rows[j][i] === '#'; };
        for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) { if (!on(i, j)) continue; if (!on(i - 1, j) && on(i + 1, j)) { let e = i; while (on(e + 1, j)) e++; fn(X(i), Z(j), X(e), Z(j)); } if (!on(i, j - 1) && on(i, j + 1)) { let e = j; while (on(i, e + 1)) e++; fn(X(i), Z(j), X(i), Z(e)); } if (!on(i - 1, j) && !on(i + 1, j) && !on(i, j - 1) && !on(i, j + 1)) fn(X(i) - 0.3, Z(j), X(i) + 0.3, Z(j)); }
      },
      // Seecontainer (6,1 × 2,45 × 2,6), level = Stapelhöhe; open = begehbar von beiden Enden
      container: function (x, z, yaw, level, color, open) {
        const y = level * 2.6, L = 3.05, B = 1.22, M = ['corr', color], R = ['paint', color, 'dark'], p = function (lx, lz, hx, hz, a, b, m, so) { const c = loc(x, z, yaw, lx, lz); K.box(c[0], c[1], hx, hz, a, b, m, { yaw: yaw, solid: so }); };
        if (open) { p(0, -B + 0.06, L, 0.06, y, y + 2.6, M); p(0, B - 0.06, L, 0.06, y, y + 2.6, M); p(0, 0, L, B, y + 2.46, y + 2.6, M); p(0, 0, L, B, y + 0.01, y + 0.1, ['planks', 0x8a7050], false); } else { p(0, 0, L - 0.06, B - 0.05, y + 0.1, y + 2.5, M, false); p(0, 0, L, B, y, y + 2.6, R, true); parts.get(R.join('|')).list.pop(); parts.get(R.join('|')).n -= 36; p(0, 0, L - 0.05, B - 0.04, y + 2.5, y + 2.57, R, false); }
        [-1, 1].forEach(function (s) { [-1, 1].forEach(function (u) { p(u * (L - 0.08), s * (B - 0.08), 0.09, 0.09, y, y + 2.6, R, false); }); [0.08, 2.52].forEach(function (h) { p(0, s * (B - 0.05), L, 0.07, y + h - 0.08, y + h + 0.08, R, false); if (!open) p(s * (L - 0.05), 0, 0.07, B, y + h - 0.08, y + h + 0.08, R, false); }); });
        if (!open) [-0.6, -0.2, 0.2, 0.6].forEach(function (u) { p(L + 0.02, u, 0.025, 0.025, y + 0.15, y + 2.45, ['paint', 0xb8bcc0], false); });
      },
      // Wandzug, der belegte Stellen ausspart (Objekte der Karte, Startpunkte, Flaggen)
      run: function (x0, z0, x1, z1, h, th, mat, trim, o) { const l = Math.hypot(x1 - x0, z1 - z0), n = Math.max(1, Math.round(l / 0.75)); let a = -1; for (let i = 0; i <= n; i++) { const ok = i < n && K.free(x0 + (x1 - x0) * (i + 0.5) / n, z0 + (z1 - z0) * (i + 0.5) / n, 0.45); if (ok && a < 0) a = i; if (!ok && a >= 0) { if (i - a > 1) K.wall(x0 + (x1 - x0) * a / n, z0 + (z1 - z0) * a / n, x0 + (x1 - x0) * i / n, z0 + (z1 - z0) * i / n, h, th, mat, trim, o); a = -1; } } },
      // Bogenwand (Kreisabschnitt a0…a1) aus geraden Stücken
      arc: function (x, z, r, a0, a1, h, th, mat, trim, o) { const n = Math.max(2, Math.round(Math.abs(a1 - a0) * r / 1.6)); for (let i = 0; i < n; i++) { const a = a0 + (a1 - a0) * i / n, b = a0 + (a1 - a0) * (i + 1) / n; K.run(x + Math.cos(a) * r, z + Math.sin(a) * r, x + Math.cos(b) * r, z + Math.sin(b) * r, h, th, mat, trim, o); } },
      crates: function (list, mat, trim) { list.forEach(function (c) { if (K.free(c[0], c[1], c[2] * 0.9, c[3] || 0)) K.crate(c[0], c[1], c[2], c[3] || 0, c[4] || 0, mat, trim); }); },
      // Holzkiste / Stapel
      crate: function (x, z, s, y, yaw, mat, trim) { K.box(x, z, s, s, y, y + s * 2, mat, { yaw: yaw }); [-1, 1].forEach(function (a) { [-1, 1].forEach(function (b) { const c = loc(x, z, yaw, a * (s - 0.05), b * (s - 0.05)); K.box(c[0], c[1], 0.08, 0.08, y, y + s * 2 + 0.01, trim, { yaw: yaw, solid: false }); }); const c = loc(x, z, yaw, 0, a * s), d = loc(x, z, yaw, a * s, 0); [0.08, s * 2 - 0.08].forEach(function (h) { K.box(c[0], c[1], s, 0.035, y + h - 0.08, y + h + 0.08, trim, { yaw: yaw, solid: false }); K.box(d[0], d[1], 0.035, s, y + h - 0.08, y + h + 0.08, trim, { yaw: yaw, solid: false }); }); }); },
      // Superwaffen-Konsole mit Hologramm (Auslösung mit E in game.js)
      console: function (x, y, z, type, dx, dz) {
        const C = { laser: 0xffe04a, artillery: 0xff7a30, lightning: 0x6fc4ff, rockets: 0xff4a5a }[type], G = ['glow', C, 2.2], S = ['panel', 0x39424c], px = x + (dx || 0), pz = z + (dz || 0); const sup = { x: x, y: y, z: z, type: type }; (world.supers = world.supers || []).push(sup);
        K.box(px, pz, 0.3, 0.3, y, y + 0.12, S, { solid: false }); K.box(px, pz, 0.17, 0.17, y, y + 0.95, S); K.box(px, pz, 0.36, 0.24, y + 0.95, y + 1.05, S, { solid: false }); K.box(px, pz, 0.31, 0.19, y + 1.05, y + 1.07, G, { solid: false });
        const h = new T.Group(); h.position.set(px, y + 1.75, pz); h.userData.gxSkip = true; const m = new T.MeshBasicMaterial({ color: new T.Color(C).multiplyScalar(1.6), transparent: true, opacity: 0.75, depthWrite: false, side: T.DoubleSide, blending: T.AdditiveBlending }); [0.34, 0.24].forEach(function (q, i) { const e = new T.Mesh(new T.TorusGeometry(q, 0.012, 6, 40), m); e.userData.gxSkip = true; e.rotation.x = i ? 1.1 : 0.5; h.add(e); }); const o = new T.Mesh(new T.OctahedronGeometry(0.11), m); o.userData.gxSkip = true; h.add(o); (world.group || scene).add(h); K.holos.push(h); sup.holo = h;
        if (!K.update) K.update = function (dt) { K.holos.forEach(function (q) { q.rotation.y += dt * 1.4; q.children[0].rotation.z += dt; }); };
      },
      holos: [],
      // Fahrzeuge (zerstörbar, siehe physics.js): car = Limousine, jeep = Geländewagen, truck = Lastwagen, van = Transporter
      vehicle: function (x, z, yaw, type, color, o) {
        o = o || {}; if (!K.free(x, z, type === 'truck' ? 2.6 : 2.1)) return; const P = ['paint', color], D = ['panel', 0x1a1d20], G = ['mirror', 0x1a232c], R = ['panel', 0x0e0f10], C = ['panel', 0x8c949a], up = o.base || 0;
        const ext = function (pts, w, b, mat, y) { const sh = new T.Shape(); pts.forEach(function (p, i) { if (i) sh.lineTo(p[0], p[1]); else sh.moveTo(p[0], p[1]); }); const g = new T.ExtrudeGeometry(sh, { depth: w - 2 * b, bevelEnabled: true, bevelThickness: b, bevelSize: b * 0.7, bevelSegments: 2, curveSegments: 4 }); g.translate(0, 0, -(w - 2 * b) / 2); K.geo(g, x, up + (y || 0), z, yaw, mat); };
        const bx = function (lx, lz, hx, hz, a, b, m, so) { const c = loc(x, z, yaw, lx, lz); return K.box(c[0], c[1], hx, hz, up + a, up + b, m, { yaw: yaw, solid: !!so }); };
        const wheel = function (lx, lz, r, w) { const c = loc(x, z, yaw, lx, lz), t = new T.CylinderGeometry(r, r, w, 22).rotateX(Math.PI / 2), q = new T.TorusGeometry(r * 0.9, r * 0.14, 8, 22), h = new T.CylinderGeometry(r * 0.58, r * 0.58, w + 0.03, 8).rotateX(Math.PI / 2); K.geo(t, c[0], up + r, c[1], yaw, R); K.geo(q.translate(0, 0, Math.sign(lz) * w * 0.4), c[0], up + r, c[1], yaw, R); K.geo(h, c[0], up + r, c[1], yaw, C); };
        const lamps = function (f, b, y, w) { [-1, 1].forEach(function (k) { bx(f, k * w, 0.03, 0.17, y, y + 0.12, ['glow', 0xfff0d0, 1.6]); bx(-b, k * w, 0.03, 0.17, y + 0.06, y + 0.18, ['glow', 0xff2418, 1.5]); }); }; let hx = 2.2, top = 1.5;
        if (type === 'car') {
          ext([[-2.15, 0.34], [2.1, 0.3], [2.2, 0.62], [1.95, 0.8], [0.95, 0.94], [-1.5, 0.98], [-2.2, 0.9]], 1.84, 0.1, P); ext([[-1.55, 0.95], [1.05, 0.92], [0.25, 1.4], [-0.95, 1.42]], 1.5, 0.12, G); ext([[-0.95, 1.4], [0.22, 1.39], [0.1, 1.46], [-0.85, 1.47]], 1.36, 0.05, P); bx(0, 0, 2.0, 0.84, 0.24, 0.42, D); [1.36, -1.36].forEach(function (a) { [-1, 1].forEach(function (k) { wheel(a, k * 0.82, 0.35, 0.24); }); }); lamps(2.2, 2.24, 0.62, 0.66); bx(2.2, 0, 0.05, 0.42, 0.42, 0.56, D); bx(-2.22, 0, 0.03, 0.46, 0.74, 0.77, ['glow', 0xff2418, 1.2]); [-1, 1].forEach(function (k) { bx(0.62, k * 0.98, 0.1, 0.09, 0.96, 1.08, P); bx(-0.35, k * 0.93, 0.005, 0.01, 0.5, 0.95, D); }); bx(0, 0, 2.15, 0.9, 0, 0.94, P, true); bx(-0.35, 0, 0.95, 0.72, 0.9, 1.46, P, true);
          K.solids.slice(-2).forEach(function () { const e = parts.get(P.join('|')); e.n -= e.list.pop().attributes.position.count; });
        } else if (type === 'jeep') {
          ext([[-2.0, 0.55], [2.0, 0.55], [2.05, 1.0], [0.85, 1.12], [-2.0, 1.12]], 1.76, 0.06, P); ext([[-1.95, 1.1], [0.8, 1.1], [0.42, 1.78], [-1.95, 1.8]], 1.62, 0.05, o.open ? D : P); bx(-0.35, 0, 0.62, 0.83, 1.22, 1.68, G); bx(-1.5, 0, 0.32, 0.83, 1.22, 1.68, G); bx(0.6, 0, 0.12, 0.66, 1.2, 1.66, G); bx(0, 0, 1.9, 0.7, 0.4, 0.6, D); bx(2.12, 0, 0.09, 0.86, 0.5, 0.68, D); bx(-2.1, 0, 0.09, 0.86, 0.5, 0.68, D); [1.3, -1.3].forEach(function (a) { [-1, 1].forEach(function (k) { wheel(a, k * 0.84, 0.43, 0.3); bx(a, k * 0.9, 0.56, 0.12, 0.9, 0.97, D); }); }); const sp = loc(x, z, yaw, -2.2, 0); K.geo(new T.CylinderGeometry(0.4, 0.4, 0.24, 20).rotateZ(Math.PI / 2), sp[0], up + 1.15, sp[1], yaw, R); bx(-0.6, 0, 1.1, 0.7, 1.84, 1.88, D); for (let i = 0; i < 5; i++) bx(2.06, -0.32 + i * 0.16, 0.02, 0.035, 0.74, 0.98, D); lamps(2.06, 2.06, 0.82, 0.64);
          bx(0, 0, 2.05, 0.88, 0, 1.1, P, true); bx(-0.6, 0, 1.3, 0.8, 1.05, 1.82, P, true); top = 1.82; K.solids.slice(-2).forEach(function () { const e = parts.get(P.join('|')); e.n -= e.list.pop().attributes.position.count; });
        } else {
          const van = type === 'van'; hx = van ? 2.5 : 3.1; const f = hx;
          if (van) { ext([[-2.5, 0.4], [2.5, 0.4], [2.5, 0.95], [1.75, 1.2], [1.1, 2.1], [-2.5, 2.16]], 1.96, 0.1, P); bx(1.3, 0, 0.14, 0.8, 1.35, 1.9, G); [-1, 1].forEach(function (k) { bx(0.85, k * 0.965, 0.42, 0.03, 1.25, 1.85, G); bx(-0.9, k * 0.97, 1.4, 0.012, 1.02, 1.1, o.neon ? ['glow', o.neon, 1.4] : D); }); }
          else { ext([[1.0, 0.7], [3.1, 0.7], [3.12, 1.5], [2.8, 2.35], [1.0, 2.4]], 2.1, 0.08, P); bx(2.92, 0, 0.09, 0.86, 1.6, 2.2, G); [-1, 1].forEach(function (k) { bx(2.05, k * 1.02, 0.5, 0.05, 1.6, 2.2, G); bx(1.9, k * 1.06, 0.4, 0.04, 0.45, 0.68, D); }); bx(-0.2, 0, 3.2, 0.5, 0.55, 0.85, D); bx(-1.15, 0, 2.05, 1.06, 0.85, 1.0, D); const T2 = o.tarp || ['plaster', 0x5a5c44]; [-1, 1].forEach(function (k) { bx(-1.15, k * 1.03, 2.05, 0.04, 1.0, 1.5, P); }); ext([[-3.15, 1.5], [0.85, 1.5], [0.85, 2.55], [0.6, 2.75], [-2.9, 2.75], [-3.15, 2.55]], 2.08, 0.12, T2); [-2.6, -1.6, -0.6, 0.4].forEach(function (a) { bx(a, 0, 0.04, 1.07, 1.45, 2.72, D); }); }
          (van ? [1.65, -1.6] : [2.2, -1.2, -2.35]).forEach(function (a) { [-1, 1].forEach(function (k) { wheel(a, k * 0.92, van ? 0.38 : 0.5, 0.3); }); }); lamps(f + 0.03, van ? 2.54 : 3.24, 0.8, 0.72); bx(f + 0.02, 0, 0.1, 0.95, 0.42, 0.62, D); top = van ? 2.16 : 2.75; bx(0, 0, hx + 0.05, 1.03, 0, top, P, true); const e = parts.get(P.join('|')); e.n -= e.list.pop().attributes.position.count;
        }
        (world.breakables = world.breakables || []).push({ x: x, z: z, r: hx + 0.25, kind: 'vehicle', hp: type === 'truck' ? 480 : 320 });
      },
      // Turm mit umlaufender Treppe (vier Läufe) und Superwaffe obenauf; Platzbedarf 7 × 7 m
      tower: function (x, z, o) {
        const a = 1.35, w = 1.35, R = a + w, L = o.levels || 4, up = o.rise || 2.1, F = o.floor, Fr = o.frame; const side = [[-a, -(a + w / 2), a, -(a + w / 2)], [a + w / 2, -a, a + w / 2, a], [a, a + w / 2, -a, a + w / 2], [-(a + w / 2), a, -(a + w / 2), -a]], cor = [[a + w / 2, -(a + w / 2)], [a + w / 2, a + w / 2], [-(a + w / 2), a + w / 2], [-(a + w / 2), -(a + w / 2)]], H = L * up;
        for (let i = 0; i < L; i++) { const e = side[i % 4], c = cor[i % 4], y = i * up; K.stairs(x + e[0], z + e[1], y, x + e[2], z + e[3], y + up, w, F, Fr, { open: true, rail: false }); K.box(x + c[0], z + c[1], w / 2, w / 2, y + up - 0.18, y + up, F); const ox = e[0] === e[2] ? Math.sign(e[0]) * w / 2 : 0, oz = e[1] === e[3] ? Math.sign(e[1]) * w / 2 : 0; K.rail(x + e[0] + ox, z + e[1] + oz, y, x + e[2] + ox, z + e[3] + oz, y + up, Fr); }
        [[-1, -1], [1, -1], [1, 1], [-1, 1]].forEach(function (s) { K.box(x + s[0] * (a - 0.1), z + s[1] * (a - 0.1), 0.12, 0.12, 0, H - 0.2, Fr); K.box(x + s[0] * (R - 0.08), z + s[1] * (R - 0.08), 0.08, 0.08, 0, H - (s[0] < 0 && s[1] < 0 ? 0 : up), Fr); K.box(x + s[0] * (a - 0.1), z + s[1] * (a - 0.1), 0.06, 0.06, H, H + 2.7, Fr, { solid: false }); });
        for (let i = 0; i < L; i++) { const y = i * up + up / 2; K.box(x, z - a + 0.1, a, 0.05, y - 0.05, y + 0.05, Fr, { solid: false }); K.box(x, z + a - 0.1, a, 0.05, y - 0.05, y + 0.05, Fr, { solid: false }); K.box(x - a + 0.1, z, 0.05, a, y + up / 2 - 0.05, y + up / 2 + 0.05, Fr, { solid: false }); K.box(x + a - 0.1, z, 0.05, a, y + up / 2 - 0.05, y + up / 2 + 0.05, Fr, { solid: false }); }
        K.box(x, z, a, a, H - 0.22, H, F); [[0.1, -a, a, -a], [0.1, -R, 0.1, -a], [-R, -R, 0.1, -R], [a, -a, a, a], [a, a, -a, a], [-a, a, -a, -a]].forEach(function (e) { K.rail(x + e[0], z + e[1], H, x + e[2], z + e[3], H, Fr); });
        // Übergang vom letzten Podest zur Plattform
        K.box(x + (0.1 - a) / 2, z - a - w / 2, (a + 0.1) / 2, w / 2, H - 0.2, H, F);
        const t = o.top; if (t === 'zelt') K.geo(new T.ConeGeometry(2.5, 1.3, 4, 1), x, H + 3.3, z, Math.PI / 4, o.roof); if (t === 'spitze') { K.geo(new T.ConeGeometry(2.1, 3.4, 8, 1), x, H + 4.4, z, 0, o.roof); } if (t === 'antenne') { K.box(x, z, a, a, H + 2.7, H + 2.8, Fr, { solid: false }); K.cyl(x, z, 0.09, H + 2.8, H + 7, Fr, { solid: false, r2: 0.03 }); [4, 5, 6].forEach(function (q) { K.box(x, z, 0.6 - q * 0.06, 0.03, H + q, H + q + 0.05, Fr, { solid: false }); K.box(x, z, 0.03, 0.6 - q * 0.06, H + q + 0.2, H + q + 0.25, Fr, { solid: false }); }); K.geo(new T.SphereGeometry(0.09, 10, 8), x, H + 7, z, 0, ['glow', 0xff3020, 3]); } if (t === 'spule') { K.box(x, z, a, a, H + 2.7, H + 2.85, Fr, { solid: false }); [0, 1, 2, 3].forEach(function (q) { K.geo(new T.TorusGeometry(0.75 - q * 0.13, 0.07, 8, 28).rotateX(Math.PI / 2), x, H + 3.1 + q * 0.34, z, 0, q % 2 ? ['glow', 0x5fb8ff, 1.8] : Fr); }); K.geo(new T.SphereGeometry(0.34, 18, 12), x, H + 4.7, z, 0, ['glow', 0x9fdcff, 2]); }
        K.console(x, H, z, o.type, 0, 0.8); (world.breakables = world.breakables || []).push({ x: x, z: z, r: R + 0.1, h: H + 6, kind: 'tower', hp: /planks/.test(Fr[0]) ? 380 : 520 });
      },
      finish: function () {
        parts.forEach(function (e) {
          if (!e.n) return; const p = new Float32Array(e.n * 3), n = new Float32Array(e.n * 3), u = new Float32Array(e.n * 2); let k = 0; e.list.forEach(function (g) { p.set(g.attributes.position.array, k * 3); n.set(g.attributes.normal.array, k * 3); if (g.attributes.uv) u.set(g.attributes.uv.array, k * 2); k += g.attributes.position.count; g.dispose(); });
          const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(p, 3)); g.setAttribute('normal', new T.BufferAttribute(n, 3)); g.setAttribute('uv', new T.BufferAttribute(u, 2)); g.computeBoundingSphere();
          const tex = e.mat[0], opt = e.mat[2] || '', c = new T.Color(e.mat[1]); if (opt === 'dark') c.multiplyScalar(0.55);
          const m = new T.MeshStandardMaterial({ name: 'Annex_' + tex, color: c, roughness: /panel|paint|corr|tread|tiles|marble/.test(tex) ? 0.5 : 0.9, metalness: /panel|tread|rust|corr/.test(tex) ? 0.55 : 0.02 });
          if (tex === 'glow') { m.emissive.copy(c); m.emissiveIntensity = +opt || 1.3; } if (tex === 'glass') { m.emissive.copy(c); m.emissiveIntensity = +opt || 0.5; m.roughness = 0.12; m.metalness = 0.3; }
          if (tex === 'mirror') { m.roughness = 0.04; m.metalness = 1; }
          const o = new T.Mesh(g, m); o.name = 'Annex_' + tex; o.castShadow = tex !== 'glow'; o.receiveShadow = true; group.add(o);
        });
        (world.group || scene).add(group); if (world.group && world.group.parent !== scene && !world.group.parent) scene.add(world.group);
      }
    };
    return K;
  }
  window.ArenaAnnex = {
    define: define, textures: function (id) { return TEX[id] || []; },
    apply: function (id, T, scene, world) { const f = MAPS[id]; if (!f) return; const AFTER = window.ArenaAnnex.after; const K = kit(T, scene, world, id); f(K, T, world); if (AFTER) AFTER(id, K); K.finish(); if (K.update) { const u = world.update; world.update = function (dt, t) { if (u) u.call(world, dt, t); K.update(dt, t); }; } }
  };
})();
