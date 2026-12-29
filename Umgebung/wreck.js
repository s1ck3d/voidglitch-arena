/* Blechschäden (window.ArenaWreck): Fahrzeuge, Tanks und Blechkästen zerspringen nicht. Treffer drücken Beulen ein,
   Scheiben und Lampen gehen kaputt, Anbauteile fallen ab. Am Ende bleibt ein ausgebranntes, verzogenes Wrack stehen.
   Beim ersten Treffer werden die Dreiecke des Objekts aus dem Kartenmodell gelöst und als eigene, verformbare Hülle gezeigt. */
(function () {
  'use strict';
  const T = window.THREE, rnd = function (a, b) { return a + (b - a) * Math.random(); };
  const hash = function (x, y, z) { const s = Math.sin(Math.round(x * 50) * 12.9898 + Math.round(y * 50) * 78.233 + Math.round(z * 50) * 37.719) * 43758.5453; return s - Math.floor(s); };

  /* c: { o, scene, harvest(objekt), material(m, dunkel), spawn, addStatic, removeStatic, jolt(), now(), low, kindOf(m) } */
  function create(c) {
    const o = c.o, fx = o.fx, hulls = [], A = new T.Vector3(), B = new T.Vector3(), N0 = new T.Vector3(), N1 = new T.Vector3(), Q = new T.Quaternion();

    /* ---------------------------------------------- Dreiecke in zusammenhängende Teile gliedern und fein unterteilen */
    function components(e) {
      const n = e.p.length / 9, id = new Map(), up = [], root = function (i) { while (up[i] !== i) i = up[i] = up[up[i]]; return i; }, tri = [];
      for (let i = 0; i < n * 3; i++) { const k = Math.round(e.p[i * 3] * 500) + ',' + Math.round(e.p[i * 3 + 1] * 500) + ',' + Math.round(e.p[i * 3 + 2] * 500); let v = id.get(k); if (v === undefined) { v = up.length; up.push(v); id.set(k, v); } tri.push(v); }
      for (let i = 0; i < n; i++) { const a = root(tri[i * 3]); up[root(tri[i * 3 + 1])] = a; up[root(tri[i * 3 + 2])] = a; }
      const by = new Map(); for (let i = 0; i < n; i++) { const r = root(tri[i * 3]); if (!by.has(r)) by.set(r, []); by.get(r).push(i); } return Array.from(by.values());
    }
    // Kanten über lim immer genau in der Mitte teilen: Nachbardreiecke passen dann auch verformt zusammen
    function refine(e, ids, lim) {
      const st = ids.map(function (i) { return [0, 1, 2].map(function (k) { const s = (i * 3 + k) * 3, t = (i * 3 + k) * 2, v = [e.p[s], e.p[s + 1], e.p[s + 2], e.n[s], e.n[s + 1], e.n[s + 2]]; if (e.uv) v.push(e.u[t], e.u[t + 1]); if (e.c) v.push(e.c[s], e.c[s + 1], e.c[s + 2]); return v; }); }), out = []; let guard = 9000;
      while (st.length) { const t = st.pop(); let k = -1, m = lim; for (let i = 0; i < 3; i++) { const a = t[i], b = t[(i + 1) % 3], l = Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]); if (l > m + 1e-4) { m = l; k = i; } } if (k < 0 || guard-- <= 0) { out.push(t); continue; } const a = t[k], b = t[(k + 1) % 3], d = t[(k + 2) % 3], h = a.map(function (v, i) { return (v + b[i]) / 2; }); st.push([a, h, d], [h, b, d]); }
      return out;
    }
    function build(e, sets, dark) {
      let n = 0; sets.forEach(function (s) { n += s.length; }); const p = new Float32Array(n * 18), nn = new Float32Array(n * 18), u = e.uv ? new Float32Array(n * 12) : null, cc = e.c ? new Float32Array(n * 18) : null, comps = []; let q = 0;
      sets.forEach(function (S) { const a = q, box = new T.Box3().makeEmpty(); S.forEach(function (t) { for (let k = 0; k < 6; k++, q++) { const v = t[k < 3 ? k : 5 - k], g = k < 3 ? 1 : -1; for (let i = 0; i < 3; i++) { p[q * 3 + i] = v[i]; nn[q * 3 + i] = v[3 + i] * g; if (cc) cc[q * 3 + i] = v[v.length - 3 + i]; } if (u) { u[q * 2] = v[6]; u[q * 2 + 1] = v[7]; } if (k < 3) box.expandByPoint(A.set(v[0], v[1], v[2])); } }); comps.push({ a: a, b: q, box: box, mid: box.getCenter(new T.Vector3()), size: box.getSize(new T.Vector3()) }); });
      const m = mesh(e, p, nn, u, cc, c.material(e.mat, dark)); return { e: e, mesh: m, p: m.geometry.attributes.position, n: m.geometry.attributes.normal, u: u, c: cc, base: p.slice(), comps: comps };
    }
    function mesh(e, p, n, u, cc, mat) {
      const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(p, 3)); g.setAttribute('normal', new T.BufferAttribute(n, 3)); if (u) g.setAttribute('uv', new T.BufferAttribute(u, 2)); if (cc) g.setAttribute('color', new T.BufferAttribute(cc, 3)); g.computeBoundingSphere(); g.boundingSphere.radius += 0.6;
      let m; if (e.inst) { m = new T.InstancedMesh(g, mat, 1); m.setMatrixAt(0, new T.Matrix4()); if (e.ic) m.setColorAt(0, e.ic); m.frustumCulled = false; } else m = new T.Mesh(g, mat); m.castShadow = e.cast !== false; m.receiveShadow = true; m.matrixAutoUpdate = false; m.userData.bruch = true; return m;
    }

    /* ---------------------------------------------- Hülle anlegen; null, wenn das Objekt nicht aus Blech ist */
    function take(t) {
      if (t.hull) return t.hull; if (t.tin === false || !c.jolt()) return null; const veh = t.kind !== 'thing', w = Math.min(t.b.x1 - t.b.x0, t.b.z1 - t.b.z0), h = t.b.y1 - t.b.y0; if (!veh && (w < 0.55 || h < 0.55)) { t.tin = false; return null; }
      const H = c.harvest(t), no = function () { H.undo.reverse().forEach(function (f) { f(); }); t.tin = false; return null; }; let area = 0, tin = 0, tris = 0;
      H.parts.forEach(function (e, m) { let s = 0; for (let i = 0; i < e.p.length; i += 9) { A.set(e.p[i + 3] - e.p[i], e.p[i + 4] - e.p[i + 1], e.p[i + 5] - e.p[i + 2]); B.set(e.p[i + 6] - e.p[i], e.p[i + 7] - e.p[i + 1], e.p[i + 8] - e.p[i + 2]); s += A.cross(B).length(); } tris += e.p.length / 9; area += s; if (c.kindOf(m) === 'metal') tin += s; }); if (tris < 10 || (!veh && tin < area * 0.5)) return no();
      const g = new T.Group(); g.userData.bruch = true; g.matrixAutoUpdate = false; const L = [], small = [], box = new T.Box3().makeEmpty();
      H.parts.forEach(function (e, m) {
        if (m.transparent && m.opacity < 0.3) return; e.mat = m; const glow = /glow/i.test(m.name) || (m.emissiveIntensity > 0.6 && m.emissive && m.emissive.getHex() > 0), frag = /mirror|glass|glas/i.test(m.name) ? 'glass' : glow ? 'lamp' : '';
        const sets = components(e).map(function (ids) { let big = false; ids.forEach(function (i) { for (let k = 0; k < 3; k++) { const s = i * 9 + k * 3; if (Math.abs(e.p[s] - e.p[ids[0] * 9]) + Math.abs(e.p[s + 1] - e.p[ids[0] * 9 + 1]) + Math.abs(e.p[s + 2] - e.p[ids[0] * 9 + 2]) > 0.8) big = true; } }); return refine(e, ids, big ? (c.low ? 0.5 : 0.24) : 9); });
        (frag ? sets.map(function (s) { return [s]; }) : [sets]).forEach(function (s) { const r = build(e, s, false); r.frag = frag; r.comps.forEach(function (k) { k.r = r; box.union(k.box); if (Math.max(k.size.x, k.size.y, k.size.z) < 1.5) small.push(k); }); g.add(r.mesh); L.push(r); });
      });
      // Räder: flache runde Teile am Boden, samt Felge
      const wheels = []; if (veh) small.forEach(function (k) { const f = Math.min(k.size.x, k.size.z), y = k.size.y; if (y > 0.55 && y < 1.15 && Math.max(k.size.x, k.size.z) < y * 1.25 && k.box.min.y < box.min.y + 0.12 && f < y) { let q = wheels.find(function (x) { return x.mid.distanceTo(k.mid) < 0.35; }); if (!q) wheels.push(q = { mid: k.mid, box: k.box.clone().expandByScalar(0.06), list: [] }); q.list.push(k); k.wheel = true; } });
      small.forEach(function (k) { if (k.wheel) return; const q = wheels.find(function (x) { return x.box.containsPoint(k.mid) && x.mid.distanceTo(k.mid) < 0.2; }); if (q) { q.list.push(k); k.wheel = true; } });
      c.scene.add(g); t.solids.forEach(function (s) { c.removeStatic(s); c.addStatic(Object.assign({}, s), s, 0.3); });
      t.hull = { g: g, L: L, undo: H.undo, box: box, mid: box.getCenter(new T.Vector3()), size: box.getSize(new T.Vector3()), wheels: wheels, trim: veh ? small.filter(function (k) { return !k.wheel && !k.r.frag; }) : [], tilt: 0, veh: veh }; t.tin = true; hulls.push(t); return t.hull;
    }

    /* ---------------------------------------------- Verformen. f(x, y, z, basisIndex, r) schreibt die Verschiebung nach A */
    function warp(h, cap, f, rigid) {
      h.L.forEach(function (r) {
        const p = r.p.array, n = r.n.array, b = r.base; let any = false;
        r.comps.forEach(function (k) {
          if (k.gone || (k.wheel && !rigid)) return;
          for (let i = k.a; i < k.b; i += 6) { // je Dreieck: Vorder- und Rückseite
            let hit = false; const s = i * 3, was = [p[s], p[s + 1], p[s + 2], p[s + 3], p[s + 4], p[s + 5], p[s + 6], p[s + 7], p[s + 8]];
            for (let v = 0; v < 3; v++) { const j = s + v * 3; if (!f(was[v * 3], was[v * 3 + 1], was[v * 3 + 2], b[j], b[j + 1], b[j + 2])) continue; let x = was[v * 3] + A.x - b[j], y = was[v * 3 + 1] + A.y - b[j + 1], z = was[v * 3 + 2] + A.z - b[j + 2]; const l = Math.hypot(x, y, z), q = l > cap ? cap / l : 1; p[j] = b[j] + x * q; p[j + 1] = b[j + 1] + y * q; p[j + 2] = b[j + 2] + z * q; hit = true; }
            if (!hit) continue; any = true; for (let v = 0; v < 3; v++) for (let a = 0; a < 3; a++) p[s + (5 - v) * 3 + a] = p[s + v * 3 + a];
            A.set(was[3] - was[0], was[4] - was[1], was[5] - was[2]); B.set(was[6] - was[0], was[7] - was[1], was[8] - was[2]); N0.crossVectors(A, B).normalize(); A.set(p[s + 3] - p[s], p[s + 4] - p[s + 1], p[s + 5] - p[s + 2]); B.set(p[s + 6] - p[s], p[s + 7] - p[s + 1], p[s + 8] - p[s + 2]); N1.crossVectors(A, B); if (N1.lengthSq() < 1e-12 || N0.lengthSq() < 0.5) continue; Q.setFromUnitVectors(N0, N1.normalize()); for (let v = 0; v < 6; v++) { A.fromArray(n, s + v * 3).applyQuaternion(Q); n[s + v * 3] = A.x; n[s + v * 3 + 1] = A.y; n[s + v * 3 + 2] = A.z; }
          }
        });
        if (any) { r.p.needsUpdate = true; r.n.needsUpdate = true; }
      });
    }
    // Beule: Treffpunkt entlang der Schussbahn auf dem Blech suchen, dann eindrücken
    function dent(t, x, y, z, dx, dz, rad, depth) {
      const h = take(t); if (!h) return; const l = Math.hypot(dx, dz) || 1; dx /= l; dz /= l; let best = 1e9, px = x, py = y, pz = z, near = null;
      h.L.forEach(function (r) { const p = r.p.array; r.comps.forEach(function (k) { if (k.gone) return; for (let i = k.a; i < k.b; i += 6) for (let v = 0; v < 3; v++) { const j = (i + v) * 3, a = p[j] - x, b = p[j + 1] - y, d = p[j + 2] - z, w = a * dx + d * dz, e = a * a + b * b + d * d - w * w; if (w < -0.6 || w > 1.8 || e > 0.16) continue; const s = w + e * 6; if (s < best) { best = s; px = p[j]; py = p[j + 1]; pz = p[j + 2]; near = k; } } }); });
      if (!near) return; const r2 = rad * rad; warp(h, Math.min(0.32, Math.min(h.size.x, h.size.z) * 0.22), function (X, Y, Z, bx, by, bz) { const d = (X - px) * (X - px) + (Y - py) * (Y - py) + (Z - pz) * (Z - pz); if (d > r2) return false; const q = (1 - d / r2) * (1 - d / r2) * depth * (0.6 + 0.8 * hash(bx, by, bz)); A.set(dx * q, -0.25 * q, dz * q); return true; });
      h.L.forEach(function (r) { if (r.frag && !r.off && r.comps[0].box.distanceToPoint(A.set(px, py, pz)) < (r.frag === 'glass' ? 0.1 : 0.16) + rad * 0.3) smash(r); });
      return h;
    }
    const black = new T.Color(0x07080a);
    function smash(r) { // Scheibe oder Lampe zerstören
      r.off = true; const k = r.comps[0], m = c.material(r.e.mat, true); r.mesh.material = m; if (r.frag === 'glass') { m.color.copy(black); m.metalness = 0.1; m.roughness = 0.75; }
      for (let i = 0; i < (r.frag === 'glass' ? 16 : 5); i++) fx.spark(0, rnd(k.box.min.x, k.box.max.x), rnd(k.box.min.y, k.box.max.y), rnd(k.box.min.z, k.box.max.z), rnd(-1.5, 1.5), rnd(-0.5, 1.8), rnd(-1.5, 1.5), 1.2, 0xcfe6f2, 1.6, rnd(0.4, 0.9), 0.012, 11); o.sound('impact', 0.7, k.mid);
    }
    // Teile lösen sich und fallen zu Boden
    function shed(t, list, speed, lift) {
      const h = t.hull, J = c.jolt(); list = list.filter(function (k) { return !k.gone; }); if (!list.length || !J) return; const g = new T.Group(), bb = new T.Box3().makeEmpty();
      list.forEach(function (k) { const r = k.r, p = r.p.array.slice(k.a * 3, k.b * 3), n = r.n.array.slice(k.a * 3, k.b * 3); g.add(mesh(r.e, p, n, r.u && r.u.slice(k.a * 2, k.b * 2), r.c && r.c.slice(k.a * 3, k.b * 3), r.mesh.material)); for (let i = 0; i < p.length; i += 3) bb.expandByPoint(A.set(p[i], p[i + 1], p[i + 2])); k.gone = true; r.p.array.fill(0, k.a * 3, k.b * 3); r.p.needsUpdate = true; });
      const ce = bb.getCenter(new T.Vector3()), s = bb.getSize(new T.Vector3()), v = new J.Vec3(Math.max(0.04, s.x * 0.45), Math.max(0.04, s.y * 0.45), Math.max(0.04, s.z * 0.45)), sh = new J.BoxShape(v, 0.02); J.destroy(v); const out = new T.Vector3(ce.x - h.mid.x, 0, ce.z - h.mid.z).normalize();
      c.spawn(g, sh, ce, new T.Vector3(out.x * speed, lift, out.z * speed), new T.Vector3(out.z * speed * 1.5, rnd(-1, 1), -out.x * speed * 1.5), 90, Math.max(6, s.x * s.y * s.z * 140), Math.max(0.25, s.length() * 0.35));
    }

    /* ---------------------------------------------- Treffer, Totalschaden, Wiederherstellen */
    // k: verbleibender Anteil der Trefferpunkte; hard: Explosion statt Kugel
    function hit(t, x, y, z, dx, dz, k, was, hard) {
      const h = dent(t, x, y, z, dx, dz, hard ? 1.2 : 0.36, hard ? 0.26 : 0.05); if (!h) return !!t.hull;
      if (Math.floor(was * 4) !== Math.floor(k * 4)) { A.set(x, y, z); let b = null, d = 1.6; h.trim.forEach(function (q) { if (q.gone) return; const e = q.box.distanceToPoint(A); if (e < d) { d = e; b = q; } }); if (b) { shed(t, [b], 0.7, 0.4); o.sound('impact', 1, b.mid); } }
      return true;
    }
    function ruin(t, dx, dz, hard) {
      const h = take(t); if (!h) return false; const l = Math.hypot(dx, dz) || 1, m = Math.min(h.size.x, h.size.y, h.size.z), amp = Math.min(hard ? 0.13 : 0.075, m * 0.08), sag = Math.min(hard ? 0.3 : 0.12, h.size.y * 0.12), s1 = rnd(0, 6), s2 = rnd(0, 6), y0 = h.box.min.y, H = h.size.y; dx /= l; dz /= l;
      if (hard) dent(t, h.mid.x - dx * 2, y0 + H * 0.55, h.mid.z - dz * 2, dx, dz, Math.min(1.7, m), Math.min(0.42, m * 0.24)); for (let i = 0; i < (hard ? 3 : 2); i++) { const a = rnd(0, 6.283); dent(t, h.mid.x - Math.cos(a) * 1.4, y0 + H * rnd(0.35, 0.8), h.mid.z - Math.sin(a) * 1.4, Math.cos(a), Math.sin(a), 0.8, 0.14); }
      warp(h, 0.5, function (X, Y, Z, bx, by, bz) { const up = Math.max(0, (by - y0) / H - 0.45) / 0.55, j = hash(bx, by, bz) - 0.5, a = Math.sin(bx * 2.7 + s1 + by) * Math.sin(bz * 3.1 + s2), b = Math.sin(by * 4.3 + s1) * Math.sin((bx + bz) * 2.3 + s2); A.set((a + j * 0.5) * amp, -up * sag * (0.7 + 0.5 * b) + j * amp * 0.5, (b - j * 0.5) * amp); return true; });
      h.L.forEach(function (r) { if (r.frag && !r.off) smash(r); else if (!r.frag && (h.veh || hard)) r.mesh.material = c.material(r.e.mat, true); });
      const T1 = h.trim.filter(function (q) { return !q.gone; }).sort(function () { return Math.random() - 0.5; }).slice(0, hard ? 5 : 2); T1.forEach(function (q) { shed(t, [q], hard ? rnd(1.5, 3) : rnd(0.4, 0.9), hard ? rnd(1.5, 3) : 0.3); }); if (hard) h.wheels.slice().sort(function () { return Math.random() - 0.5; }).slice(0, 1).forEach(function (q) { shed(t, q.list, rnd(1.5, 2.6), rnd(0.8, 1.8)); });
      h.at = c.now(); h.sink = h.veh && t.kind === 'vehicle' ? 0.1 : 0; h.roll = h.sink ? rnd(-0.035, 0.035) : 0; h.pitch = h.sink ? rnd(-0.03, 0.03) : 0; h.burn = h.veh ? 26 : 0; const e = 0.35, b = h.box; if (fx.clearDecals) fx.clearDecals(function (x, y, z) { return x > b.min.x - e && x < b.max.x + e && y > b.min.y + 0.08 && y < b.max.y + e && z > b.min.z - e && z < b.max.z + e; });
      for (let i = 0; i < 18; i++) fx.spark(0, h.mid.x + rnd(-0.6, 0.6), h.mid.y, h.mid.z + rnd(-0.6, 0.6), rnd(-3, 3), rnd(0.5, 4), rnd(-3, 3), 1.4, 0xffb868, 6, rnd(0.3, 0.8), 0.012, 11); o.sound('impact', 1.8, h.mid); if (h.veh) o.sound('dirt', 1.2, h.mid); return true;
    }
    function restore(t) {
      const h = t.hull; if (!h) return; c.scene.remove(h.g); h.L.forEach(function (r) { r.mesh.geometry.dispose(); if (r.mesh.isInstancedMesh) r.mesh.dispose(); }); h.undo.reverse().forEach(function (f) { f(); }); t.hull = null; hulls.splice(hulls.indexOf(t), 1); t.solids.forEach(function (s) { c.removeStatic(s); c.addStatic(s); });
    }
    const E = new T.Euler(), M = new T.Matrix4(), one = new T.Vector3(1, 1, 1);
    function update(dt) {
      for (let i = 0; i < hulls.length; i++) {
        const t = hulls[i], h = t.hull, b = h.box, k = t.hp / t.max, at = function (f) { return [h.mid.x + rnd(-0.32, 0.32) * h.size.x * f, b.min.y + h.size.y * rnd(0.45, 0.85), h.mid.z + rnd(-0.32, 0.32) * h.size.z * f]; };
        if (h.at === undefined) { if (h.veh && k < 0.45 && Math.random() < dt * 7) { const p = at(0.7); fx.puff(p[0], p[1], p[2], rnd(-0.2, 0.2), rnd(0.8, 1.5), rnd(-0.2, 0.2), 0.8, 0x4a4642, 0.4, rnd(1.2, 2), 0.25, rnd(1, 1.7)); } continue; }
        const a = c.now() - h.at; if (h.tilt < 1 && h.sink) { h.tilt = Math.min(1, a / 0.45); const q = 1 - Math.pow(1 - h.tilt, 3), u = Math.sin(a * 26) * 0.02 * (1 - h.tilt); E.set(h.pitch * q + u, 0, h.roll * q); Q.setFromEuler(E); h.g.matrix.compose(A.set(h.mid.x, b.min.y - h.sink * q, h.mid.z), Q, one).multiply(M.makeTranslation(-h.mid.x, -b.min.y, -h.mid.z)); h.g.matrixWorldNeedsUpdate = true; }
        if (a < h.burn) { const s = Math.min(1, a * 2, (h.burn - a) / 6), n = c.low ? 0.5 : 1; if (Math.random() < dt * 34 * s * n) { const p = at(0.9); fx.puff(p[0], p[1], p[2], rnd(-0.3, 0.3), rnd(1.4, 2.8), rnd(-0.3, 0.3), 0.6, Math.random() < 0.5 ? 0xff8a28 : 0xff5a14, 0.8, rnd(0.35, 0.7), rnd(0.3, 0.55), 0.08); } if (Math.random() < dt * 9 * n) { const p = at(0.8); fx.puff(p[0], p[1] + 0.5, p[2], rnd(-0.3, 0.3), rnd(1.2, 2.2), rnd(-0.3, 0.3), 0.35, 0x1c1a18, 0.55, rnd(2, 3.6), 0.4, rnd(1.6, 2.8)); } if (Math.random() < dt * 6) { const p = at(0.8); fx.spark(0, p[0], p[1], p[2], rnd(-0.6, 0.6), rnd(1, 3), rnd(-0.6, 0.6), 0.6, 0xff9a40, 6, rnd(0.5, 1.2), 0.01, -1); } }
        else if (h.burn && a < 80 && Math.random() < dt * 3) { const p = at(0.7); fx.puff(p[0], p[1], p[2], rnd(-0.2, 0.2), rnd(0.7, 1.3), rnd(-0.2, 0.2), 0.5, 0x3a3632, 0.3, rnd(1.6, 2.8), 0.3, rnd(1.2, 2)); }
      }
    }
    return { take: take, hit: hit, ruin: ruin, restore: restore, update: update, hulls: hulls };
  }
  window.ArenaWreck = { create: create };
})();
