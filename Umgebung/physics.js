/* Zerstörbare Umgebung (window.ArenaPhysics) mit der Physik-Engine Jolt (js/vendor/jolt-physics.js, MIT).
   Freistehende Objekte der Karte (Kisten, Fässer, Container, Fahrzeuge, Türme) werden beim Start aus den
   Kollisionskörpern erkannt. Holz und Stein zerbrechen: Die Dreiecke werden aus den Kartenmodellen gelöst,
   geteilt und als Starrkörper simuliert. Fahrzeuge und Blech verbeulen nur und bleiben als Wrack stehen (wreck.js). Türme knicken zuerst als Ganzes um.
   Nach REBUILD Sekunden steht das Objekt wieder. Fehlt Jolt, bleibt die Umgebung einfach heil. */
(function () {
  'use strict';
  const T = window.THREE, REBUILD = 120, MAX = 170, rnd = function (a, b) { return a + (b - a) * Math.random(); };
  // Von Hand benannte Objekte: x, z, Halbmesser, Art, Trefferpunkte
  const NAMED = window.ArenaBreakables = {
    moonbase: [{ x: 20, z: -28, r: 2.7, kind: 'tower', hp: 320, node: 'Radarturm' }, { x: 11, z: 18, r: 2.4, kind: 'vehicle', hp: 170, node: 'Mondrover', item: 'rover' }, { x: 26, z: 10, r: 3.6, kind: 'vehicle', hp: 320, node: 'Landefähre', item: 'lander' }],
    wueste: [{ x: 0, z: 0, r: 3.05, h: 11, kind: 'tower', hp: 340 }, { x: 38, z: 24, r: 3.7, h: 13, kind: 'tower', hp: 340 }, { x: 17, z: -11, r: 3.1, kind: 'fuel', hp: 130 }, { x: -17, z: 11, r: 3.1, kind: 'fuel', hp: 130 }, { x: 17, z: 11, r: 3.1, kind: 'fuel', hp: 130 }]
  };
  const isBox = function (s) { return s.hx != null; };
  function local(s, x, z) { const c = Math.cos(s.yaw || 0), n = Math.sin(s.yaw || 0), dx = x - s.x, dz = z - s.z; return [dx * c - dz * n, dx * n + dz * c]; }
  function box(s) { // achsparallele Hülle
    let ex, ez; if (isBox(s)) { const c = Math.abs(Math.cos(s.yaw || 0)), n = Math.abs(Math.sin(s.yaw || 0)); ex = s.hx * c + s.hz * n; ez = s.hx * n + s.hz * c; } else ex = ez = s.r || s.far || 0.5;
    const top = s.shape === 'ramp' ? s.y0 + Math.abs(s.slopeX || 0) * s.hx + Math.abs(s.slopeZ || 0) * s.hz : s.top == null ? 3 : s.top; return { x0: s.x - ex, x1: s.x + ex, z0: s.z - ez, z1: s.z + ez, y0: s.bottom || 0, y1: top };
  }
  const touch = function (a, b, e) { return a.x0 < b.x1 + e && b.x0 < a.x1 + e && a.z0 < b.z1 + e && b.z0 < a.z1 + e && a.y0 < b.y1 + 0.12 && b.y0 < a.y1 + 0.12; };

  /* o: { map, scene, world, fx, sound, light, shake, camera, gfx, people() -> Figuren mit pos, targets(), damage(ziel, wert, name), onBreak(daten), lowerGravity } */
  function create(o) {
    const world = o.world, scene = o.scene, fx = o.fx, list = [], bySolid = new Map(), pieces = [], falls = [], jobs = [], q = [0, 0, 0]; let J = null, jolt, bi, ready = false, statics = new Map(), acc = 0, now = 0;
    const low = !!(o.gfx && o.gfx.Q && !o.gfx.Q.ao);

    /* ------------------------------------------------ zerbrechliche Objekte finden */
    function find() {
      const S = world.solids, B = S.map(box), used = new Set(); const near = function (l, b, d) { return (l || []).some(function (p) { return p.x > b.x0 - d && p.x < b.x1 + d && p.z > b.z0 - d && p.z < b.z1 + d; }); };
      const make = function (ids, kind, hp, more) {
        const b = { x0: 1e9, x1: -1e9, z0: 1e9, z1: -1e9, y0: 1e9, y1: -1e9 }; ids.forEach(function (i) { const a = B[i]; b.x0 = Math.min(b.x0, a.x0); b.x1 = Math.max(b.x1, a.x1); b.z0 = Math.min(b.z0, a.z0); b.z1 = Math.max(b.z1, a.z1); b.y0 = Math.min(b.y0, a.y0); b.y1 = Math.max(b.y1, a.y1); used.add(i); });
        const c = Object.assign({ id: list.length, kind: kind, hp: hp, max: hp, b: b, solids: ids.map(function (i) { return S[i]; }), broken: false, x: (b.x0 + b.x1) / 2, z: (b.z0 + b.z1) / 2 }, more || {}); c.solids.forEach(function (s) { bySolid.set(s, c); }); list.push(c); return c;
      };
      (NAMED[o.map] || []).concat(world.breakables || []).forEach(function (n) {
        const ids = []; S.forEach(function (s, i) { const a = B[i]; if (!used.has(i) && a.x0 > n.x - n.r - 0.3 && a.x1 < n.x + n.r + 0.3 && a.z0 > n.z - n.r - 0.3 && a.z1 < n.z + n.r + 0.3) ids.push(i); }); if (ids.length) { const c = make(ids, n.kind, n.hp, { node: n.node, item: n.item, lattice: n.kind === 'tower' ? n.r * 0.6 : 0 }); c.b.x0 = Math.min(c.b.x0, n.x - n.r); c.b.x1 = Math.max(c.b.x1, n.x + n.r); c.b.z0 = Math.min(c.b.z0, n.z - n.r); c.b.z1 = Math.max(c.b.z1, n.z + n.r); if (n.h) c.b.y1 = n.h; }
      });
      const ok = S.map(function (s, i) { const b = B[i], w = b.x1 - b.x0, d = b.z1 - b.z0; return !used.has(i) && (s.shape === 'box' || s.shape === 'cyl' || (!s.shape && s.top != null)) && s.top != null && s.enabled === undefined && !s.radar && !s.belt && !s.fixed && w < 7 && d < 7 && s.top < 9 && s.top - (s.bottom || 0) > 0.5; });
      for (let i = 0; i < S.length; i++) {
        if (!ok[i] || used.has(i)) continue; const ids = [i], q = [i], seen = new Set(ids); let bad = false;
        while (q.length) { const a = q.pop(); for (let k = 0; k < S.length; k++) { if (seen.has(k) || k === a || !touch(B[a], B[k], 0.06)) continue; const s = S[k]; if (s.shape === 'dome' || s.shape === 'mesh') continue; if (ok[k]) { seen.add(k); ids.push(k); q.push(k); if (ids.length > 16) bad = true; continue; }
          if (used.has(k) || B[k].y1 <= B[a].y0 + 0.2 || B[k].y1 < 0.35) continue; bad = true; } if (bad) break; }
        const b = { x0: 1e9, x1: -1e9, z0: 1e9, z1: -1e9, y0: 1e9, y1: -1e9 }; ids.forEach(function (k) { const a = B[k]; b.x0 = Math.min(b.x0, a.x0); b.x1 = Math.max(b.x1, a.x1); b.z0 = Math.min(b.z0, a.z0); b.z1 = Math.max(b.z1, a.z1); b.y0 = Math.min(b.y0, a.y0); b.y1 = Math.max(b.y1, a.y1); });
        const w = b.x1 - b.x0, d = b.z1 - b.z0, h = b.y1 - b.y0; if (bad || w > 8 || d > 8 || Math.max(w, d) < 0.25 || near(world.flags, b, 1.6) || near(world.supers, b, 0.6)) { ids.forEach(function (k) { used.add(k); }); continue; }
        const vol = w * d * h, tall = h > 4.6 && h > 1.5 * Math.max(w, d); make(ids, tall ? 'tower' : 'thing', Math.round(Math.min(230, 40 + vol * 10)));
      }
      return list;
    }

    /* ------------------------------------------------ Dreiecke eines Objekts aus den Modellen lösen */
    const V = new T.Vector3(), V2 = new T.Vector3(), M = new T.Matrix4(), BX = new T.Box3();
    function inside(c, x, y, z) {
      if (y < c.b.y0 - 0.4) return false; const tower = c.kind !== 'thing'; if (tower) return x > c.b.x0 - 0.35 && x < c.b.x1 + 0.35 && z > c.b.z0 - 0.35 && z < c.b.z1 + 0.35;
      for (let i = 0; i < c.solids.length; i++) { const s = c.solids[i], e = 0.3; if (y > s.top + 0.6 || y < (s.bottom || 0) - 0.35) continue; if (isBox(s)) { const l = local(s, x, z); if (Math.abs(l[0]) < s.hx + e && Math.abs(l[1]) < s.hz + e) return true; } else { const r = (s.r || s.far) + e; if ((x - s.x) * (x - s.x) + (z - s.z) * (z - s.z) < r * r) return true; } } return false;
    }
    // liefert Map Material -> { p, n, u, col, inst, src } in Weltkoordinaten und die Schritte zum Ausblenden
    function harvest(c) {
      const out = new Map(), undo = []; const floor = c.b.y0 + 0.035, root = c.node ? scene.getObjectByName(c.node) : null; BX.min.set(c.b.x0 - 0.35, c.b.y0 - 0.4, c.b.z0 - 0.35); BX.max.set(c.b.x1 + 0.35, c.b.y1 + 9, c.b.z1 + 0.35); const wb = new T.Box3();
      const bucket = function (m, mesh) { let e = out.get(m); if (!e) { e = { p: [], n: [], u: [], c: mesh.geometry.attributes.color ? [] : null, uv: !!mesh.geometry.attributes.uv, inst: !!mesh.isInstancedMesh, ic: mesh.isInstancedMesh && mesh.instanceColor ? new T.Color(1, 1, 1) : null, cast: mesh.castShadow }; out.set(m, e); } return e; };
      const take = function (mesh, mat, e, i0, i1, i2) {
        const g = mesh.geometry.attributes, nm = _n.getNormalMatrix(mat); [i0, i1, i2].forEach(function (i) { V.fromBufferAttribute(g.position, i).applyMatrix4(mat); e.p.push(V.x, V.y, V.z); if (g.normal) V2.fromBufferAttribute(g.normal, i).applyMatrix3(nm).normalize(); else V2.set(0, 1, 0); e.n.push(V2.x, V2.y, V2.z); if (e.uv) { if (g.uv) e.u.push(g.uv.getX(i), g.uv.getY(i)); else e.u.push(0, 0); } if (e.c) { if (g.color) e.c.push(g.color.getX(i), g.color.getY(i), g.color.getZ(i)); else e.c.push(1, 1, 1); } });
      }; const _n = new T.Matrix3();
      const whole = function (mesh, mat, e) { const ix = mesh.geometry.index, n = ix ? ix.count : mesh.geometry.attributes.position.count; for (let i = 0; i + 2 < n; i += 3) take(mesh, mat, e, ix ? ix.getX(i) : i, ix ? ix.getX(i + 1) : i + 1, ix ? ix.getX(i + 2) : i + 2); };
      const visit = function (m) {
        if (m.userData.gxDyn || m.userData.bruch) return; if (m.visible && m.isMesh && !m.userData.gxHidden && !Array.isArray(m.material) && m.geometry.attributes.position) {
          const g = m.geometry; if (!g.boundingBox) g.computeBoundingBox(); const skip = m.userData.gxSkip;
          if (m.isInstancedMesh) {
            if (!skip || root) { const zero = new T.Matrix4().makeScale(0, 0, 0); const ia = m.instanceMatrix.array, me = m.matrixWorld.elements; for (let i = 0; i < m.count; i++) { if (!root) { const j = i * 16, a = ia[j + 12], b = ia[j + 13], d = ia[j + 14], X = me[0] * a + me[4] * b + me[8] * d + me[12], Z = me[2] * a + me[6] * b + me[10] * d + me[14]; if (X < BX.min.x - 3 || X > BX.max.x + 3 || Z < BX.min.z - 3 || Z > BX.max.z + 3) continue; } m.getMatrixAt(i, M); const W = new T.Matrix4().multiplyMatrices(m.matrixWorld, M); wb.copy(g.boundingBox).applyMatrix4(W); wb.getCenter(V); if (Math.abs(M.elements[0]) + Math.abs(M.elements[1]) + Math.abs(M.elements[2]) < 1e-5) continue; if (!root && (!BX.containsPoint(V) || !inside(c, V.x, V.y, V.z) || wb.max.y < floor || wb.max.x - wb.min.x > c.b.x1 - c.b.x0 + 1.4 || wb.max.z - wb.min.z > c.b.z1 - c.b.z0 + 1.4)) continue;
              if (skip) { m.visible = false; undo.push(function () { m.visible = true; }); break; } const e = bucket(m.material, m); if (m.instanceColor) m.getColorAt(i, e.ic); whole(m, W, e); const keep = M.clone(), k = i; m.setMatrixAt(k, zero); m.instanceMatrix.needsUpdate = true; undo.push(function () { m.setMatrixAt(k, keep); m.instanceMatrix.needsUpdate = true; }); } }
          } else {
            wb.copy(g.boundingBox).applyMatrix4(m.matrixWorld); if (root || (wb.intersectsBox(BX) && !skip)) {
              const ce = wb.getCenter(V); const full = root || (BX.containsBox(wb) && inside(c, ce.x, ce.y, ce.z) && wb.max.y > floor);
              if (full) { if (!skip) whole(m, m.matrixWorld, bucket(m.material, m)); m.visible = false; undo.push(function () { m.visible = true; }); }
              else if (g.index || g.attributes.position.count > 36) {
                const P = g.attributes.position, ix = g.index, n = ix ? ix.count : P.count, hit = []; const E = m.matrixWorld.elements, W = new Float32Array(9);
                for (let i = 0; i + 2 < n; i += 3) { let ok = true, up = -1e9; for (let k = 0; k < 3 && ok; k++) { const j = ix ? ix.getX(i + k) : i + k, x = P.getX(j), y = P.getY(j), z = P.getZ(j), X = E[0] * x + E[4] * y + E[8] * z + E[12], Z = E[2] * x + E[6] * y + E[10] * z + E[14]; if (X < BX.min.x || X > BX.max.x || Z < BX.min.z || Z > BX.max.z) { ok = false; break; } const Y = E[1] * x + E[5] * y + E[9] * z + E[13]; up = Math.max(up, Y); W[k * 3] = X; W[k * 3 + 1] = Y; W[k * 3 + 2] = Z; if (!inside(c, X, Y, Z)) ok = false; } if (ok && up > floor) { const same = W[0] === W[3] && W[3] === W[6] && W[1] === W[4] && W[4] === W[7]; if (!same) hit.push(i); } }
                if (hit.length) {
                  const e = bucket(m.material, m); hit.forEach(function (i) { take(m, m.matrixWorld, e, ix ? ix.getX(i) : i, ix ? ix.getX(i + 1) : i + 1, ix ? ix.getX(i + 2) : i + 2); });
                  if (!m.userData.bruchGeo) { m.geometry = g.clone(); m.geometry.boundingBox = g.boundingBox.clone(); m.geometry.boundingSphere = g.boundingSphere ? g.boundingSphere.clone() : null; m.userData.bruchGeo = true; }
                  const G = m.geometry, A = G.index || G.attributes.position, sz = A.itemSize, save = hit.map(function (i) { return A.array.slice(i * sz, (i + 3) * sz); }); hit.forEach(function (i) { const s = i * sz; for (let k = 0; k < 3; k++) for (let d = 0; d < sz; d++) A.array[s + k * sz + d] = A.array[s + d]; }); A.needsUpdate = true;
                  undo.push(function () { hit.forEach(function (i, k) { A.array.set(save[k], i * sz); }); A.needsUpdate = true; });
                }
              }
            }
          }
        }
        for (let i = 0; i < m.children.length; i++) if (m.visible || m === scene) visit(m.children[i]);
      };
      // erst sammeln, dann ausblenden: Kinder unsichtbarer Eltern gehören mit dazu
      if (root) { const L = []; root.traverse(function (m) { if (m.isMesh && m.visible) L.push(m); }); root.updateMatrixWorld(true); L.forEach(function (m) { const ch = m.children; m.children = []; visit(m); m.children = ch; }); } else visit(scene);
      return { parts: out, undo: undo };
    }

    /* ------------------------------------------------ Bruchstücke */
    // Große Dreiecke teilen, damit auch glatte Wände in Stücke zerfallen
    function refine(e, lim) {
      const F = ['p', 'n']; if (e.uv) F.push('u'); if (e.c) F.push('c'); const st = [], out = { p: [], n: [], u: [], c: e.c ? [] : null }; const N = e.p.length / 9; for (let i = 0; i < N; i++) { const t = {}; F.forEach(function (f) { const s = f === 'u' ? 2 : 3; t[f] = [0, 1, 2].map(function (k) { const a = (i * 3 + k) * s; return e[f].slice(a, a + s); }); }); st.push(t); }
      let guard = 6000; while (st.length) { const t = st.pop(), L = [0, 1, 2].map(function (k) { const a = t.p[k], b = t.p[(k + 1) % 3]; return Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]); }), k = L[0] >= L[1] && L[0] >= L[2] ? 0 : L[1] >= L[2] ? 1 : 2; if (L[k] > lim && guard-- > 0) { const a = {}, b = {}, w = rnd(0.38, 0.62); F.forEach(function (f) { const A = t[f][k], B = t[f][(k + 1) % 3], C = t[f][(k + 2) % 3], m = A.map(function (v, i) { return v + (B[i] - v) * w; }); a[f] = [A, m, C]; b[f] = [m, B, C]; }); st.push(a, b); } else F.forEach(function (f) { t[f].forEach(function (v) { for (let i = 0; i < v.length; i++) out[f].push(v[i]); }); }); }
      return Object.assign({}, e, out);
    }
    const cache = new Map(); // Material -> Kopie im Objektraum
    function material(m, dark) { const k = m.uuid + (dark ? 'd' : ''); let c = cache.get(k); if (!c) { c = o.gfx && o.gfx.objClone ? o.gfx.objClone(m) : m.clone(); if (dark && c.color) { c.color.multiplyScalar(0.32); if (c.emissive) c.emissiveIntensity *= 0.1; } cache.set(k, c); } return c; }
    function mesh(e, idx, dark, cx, cy, cz) {
      const n = idx.length, p = new Float32Array(n * 18), nn = new Float32Array(n * 18), u = e.uv ? new Float32Array(n * 12) : null, cc = e.c ? new Float32Array(n * 18) : null; // jedes Dreieck auch von hinten sichtbar
      idx.forEach(function (t, i) { for (let k = 0; k < 6; k++) { const s = t * 3 + (k < 3 ? k : 5 - k), d = i * 6 + k, sg = k < 3 ? 1 : -1; for (let a = 0; a < 3; a++) { p[d * 3 + a] = e.p[s * 3 + a]; nn[d * 3 + a] = e.n[s * 3 + a] * sg; if (cc) cc[d * 3 + a] = e.c[s * 3 + a]; } if (u) { u[d * 2] = e.u[s * 2]; u[d * 2 + 1] = e.u[s * 2 + 1]; } } });
      const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(p, 3)); g.setAttribute('normal', new T.BufferAttribute(nn, 3)); if (u) g.setAttribute('uv', new T.BufferAttribute(u, 2)); if (cc) g.setAttribute('color', new T.BufferAttribute(cc, 3)); g.computeBoundingSphere();
      let m; const mt = material(e.mat, dark); if (e.inst) { m = new T.InstancedMesh(g, mt, 1); m.setMatrixAt(0, new T.Matrix4()); if (e.ic) m.setColorAt(0, e.ic); m.frustumCulled = false; } else m = new T.Mesh(g, mt); m.castShadow = e.cast !== false; m.receiveShadow = true; m.matrixAutoUpdate = false; m.userData.bruch = true; return m;
    }
    function bounds(parts) { const b = new T.Box3(); b.makeEmpty(); parts.forEach(function (x) { for (let i = 0; i < x.idx.length; i++) for (let k = 0; k < 3; k++) { const s = (x.idx[i] * 3 + k) * 3; V.set(x.e.p[s], x.e.p[s + 1], x.e.p[s + 2]); b.expandByPoint(V); } }); return b; }
    // Teile { e, idx } zu einem Körper machen
    function body(parts, shape, center, vel, ang, dark, life, density) {
      const g = new T.Group(); g.userData.bruch = true; g.matrixAutoUpdate = false; parts.forEach(function (x) { if (x.idx.length) g.add(mesh(x.e, x.idx, dark)); }); scene.add(g);
      return spawn(g, shape, center, vel, ang, life, density, 0.5);
    }
    function spawn(g, shape, center, vel, ang, life, density, rad) {
      if (!g.parent) { g.userData.bruch = true; g.matrixAutoUpdate = false; scene.add(g); }
      const cs = new J.BodyCreationSettings(shape, v3r(center.x, center.y, center.z), qi, J.EMotionType_Dynamic, 1); cs.mFriction = 0.75; cs.mRestitution = 0.12; cs.mLinearDamping = 0.08; cs.mAngularDamping = 0.18; cs.mOverrideMassProperties = J.EOverrideMassProperties_CalculateInertia; cs.mMassPropertiesOverride.mMass = density;
      const bd = bi.CreateBody(cs); J.destroy(cs); bi.AddBody(bd.GetID(), J.EActivation_Activate); bd.SetLinearVelocity(v3(vel.x, vel.y, vel.z)); bd.SetAngularVelocity(v3(ang.x, ang.y, ang.z));
      const r = { g: g, bd: bd, c: center.clone(), mass: density, t: now, life: life, rad: rad, p: center.clone(), still: false, hits: 0 }; pieces.push(r); pose(r); return r;
    }
    let tv, tr, qi; const v3 = function (x, y, z) { tv.Set(x, y, z); return tv; }, v3r = function (x, y, z) { tr.Set(x, y, z); return tr; };
    const Q = new T.Quaternion(), one = new T.Vector3(1, 1, 1), M2 = new T.Matrix4();
    function pose(r) { const p = r.bd.GetPosition(), a = p.GetX(), b = p.GetY(), c = p.GetZ(), k = r.bd.GetRotation(); Q.set(k.GetX(), k.GetY(), k.GetZ(), k.GetW()); r.p.set(a, b, c); const s = r.shrink || 1; r.g.matrix.compose(r.p, Q, one.set(s, s, s)).multiply(M2.makeTranslation(-r.c.x, -r.c.y, -r.c.z)); one.set(1, 1, 1); r.g.matrixWorldNeedsUpdate = true; }
    function drop(r) { const i = pieces.indexOf(r); if (i >= 0) pieces.splice(i, 1); scene.remove(r.g); r.g.children.forEach(function (m) { m.geometry.dispose(); if (m.isInstancedMesh) m.dispose(); }); bi.RemoveBody(r.bd.GetID()); bi.DestroyBody(r.bd.GetID()); }
    // Teile in n Stücke zerlegen und wegschleudern. kick(center) liefert die Startgeschwindigkeit
    function shatter(parts, n, kick, dark, life, spin) {
      spin = spin || 1;
      const all = []; parts.forEach(function (x) { for (let i = 0; i < x.idx.length; i++) { const s = x.idx[i] * 9, p = x.e.p; all.push([(p[s] + p[s + 3] + p[s + 6]) / 3, (p[s + 1] + p[s + 4] + p[s + 7]) / 3, (p[s + 2] + p[s + 5] + p[s + 8]) / 3, x, x.idx[i]]); } }); if (!all.length) return;
      const seeds = [all[Math.floor(Math.random() * all.length)]]; while (seeds.length < n) { let b = null, bd = 0; for (let i = 0; i < all.length; i += Math.max(1, all.length >> 9)) { const a = all[i]; let d = 1e9; seeds.forEach(function (s) { d = Math.min(d, (a[0] - s[0]) * (a[0] - s[0]) + (a[1] - s[1]) * (a[1] - s[1]) + (a[2] - s[2]) * (a[2] - s[2])); }); d *= rnd(0.5, 1); if (d > bd) { bd = d; b = a; } } if (!b || bd < 0.03) break; seeds.push(b); }
      const bins = seeds.map(function () { return new Map(); }); all.forEach(function (a) { let k = 0, bd = 1e9; seeds.forEach(function (s, i) { const d = (a[0] - s[0]) * (a[0] - s[0]) + (a[1] - s[1]) * (a[1] - s[1]) + (a[2] - s[2]) * (a[2] - s[2]); if (d < bd) { bd = d; k = i; } }); let e = bins[k].get(a[3].e); if (!e) { e = { e: a[3].e, idx: [] }; bins[k].set(a[3].e, e); } e.idx.push(a[4]); });
      bins.forEach(function (b) { const L = Array.from(b.values()); if (!L.length) return; const bb = bounds(L), c = bb.getCenter(new T.Vector3()), s = bb.getSize(new T.Vector3()); const h = [s.x, s.y, s.z].map(function (v) { return Math.max(0.045, v * 0.4); }), sh = new J.BoxShape(v3(h[0], h[1], h[2]), 0.02); const k = kick(c); const r = body(L, sh, c, k, new T.Vector3(rnd(-4, 4), rnd(-3, 3), rnd(-4, 4)).multiplyScalar(spin), dark, life * rnd(0.75, 1.2), Math.min(900, Math.max(3, s.x * s.y * s.z * 90))); r.rad = Math.max(0.25, s.length() * 0.35); if (s.length() < 0.6) r.g.children.forEach(function (m) { m.castShadow = false; }); });
      trim();
    }
    function trim() { while (pieces.length > MAX) { const r = pieces.find(function (x) { return !x.fall; }); if (!r) break; drop(r); } }

    /* ------------------------------------------------ Jolt */
    function start() {
      if (!window.Jolt || J) return; window.Jolt().then(function (mod) {
        J = mod; const st = new J.JoltSettings(), of = new J.ObjectLayerPairFilterTable(2); of.EnableCollision(0, 1); of.EnableCollision(1, 1); const bp = new J.BroadPhaseLayerInterfaceTable(2, 2); bp.MapObjectToBroadPhaseLayer(0, new J.BroadPhaseLayer(0)); bp.MapObjectToBroadPhaseLayer(1, new J.BroadPhaseLayer(1));
        st.mObjectLayerPairFilter = of; st.mBroadPhaseLayerInterface = bp; st.mObjectVsBroadPhaseLayerFilter = new J.ObjectVsBroadPhaseLayerFilterTable(bp, 2, of, 2); jolt = new J.JoltInterface(st); J.destroy(st);
        tv = new J.Vec3(0, 0, 0); tr = new J.RVec3(0, 0, 0); qi = new J.Quat(0, 0, 0, 1); jolt.GetPhysicsSystem().SetGravity(v3(0, -(o.gravity || 11), 0)); bi = jolt.GetPhysicsSystem().GetBodyInterface(); ground(); world.solids.forEach(function (s) { addStatic(s); }); walkers = []; for (let i = 0; i < 8; i++) { const cs = new J.BodyCreationSettings(new J.CapsuleShape(0.55, 0.42), v3r(0, -50 - i * 3, 0), qi, J.EMotionType_Kinematic, 1); const b = bi.CreateBody(cs); J.destroy(cs); bi.AddBody(b.GetID(), J.EActivation_Activate); walkers.push(b); }
        ready = true; warm(); if (wall) wall.warmUp(); }).catch(function (e) { console.error('[ArenaPhysics]', e); J = null; });
    }
    let walkers = [];
    // Hüllen aller Modelle in kleinen Portionen vorab berechnen, damit das erste Zerbrechen nicht ruckelt
    function warm() { const L = []; scene.traverse(function (m) { if (m.isMesh && !m.geometry.boundingBox && m.geometry.attributes.position) L.push(m.geometry); }); (function go() { const t = performance.now(); while (L.length && performance.now() - t < 2) { const g = L.pop(); if (!g.boundingBox) g.computeBoundingBox(); } if (L.length) setTimeout(go, 30); })(); }
    function fixed(shape, x, y, z, rot) { const cs = new J.BodyCreationSettings(shape, v3r(x, y, z), rot || qi, J.EMotionType_Static, 0); cs.mFriction = 0.8; const b = bi.CreateBody(cs); J.destroy(cs); bi.AddBody(b.GetID(), J.EActivation_DontActivate); return b; }
    function ground() {
      const b = world.bounds || { minX: -(world.radius || 45), maxX: world.radius || 45, minZ: -(world.radius || 45), maxZ: world.radius || 45 }, n = 48, dx = (b.maxX - b.minX + 8) / n, dz = (b.maxZ - b.minZ + 8) / n, H = [], x0 = b.minX - 4, z0 = b.minZ - 4; let lo = 1e9, hi = -1e9;
      for (let i = 0; i <= n; i++) for (let k = 0; k <= n; k++) { let h = world.heightAt ? world.heightAt(x0 + i * dx, z0 + k * dz) : 0; if (!isFinite(h)) h = 0; H.push(h); lo = Math.min(lo, h); hi = Math.max(hi, h); }
      if (hi - lo < 0.03) { fixed(new J.BoxShape(v3((b.maxX - b.minX) / 2 + 8, 1, (b.maxZ - b.minZ) / 2 + 8), 0.02), (b.minX + b.maxX) / 2, lo - 1, (b.minZ + b.maxZ) / 2); return; }
      const L = new J.TriangleList(); L.resize(n * n * 2); let t = 0; const set = function (tri, k, i, j) { const v = tri.get_mV(k); v.x = x0 + i * dx; v.y = H[i * (n + 1) + j]; v.z = z0 + j * dz; };
      for (let i = 0; i < n; i++) for (let k = 0; k < n; k++) { let a = L.at(t++); set(a, 0, i, k); set(a, 1, i, k + 1); set(a, 2, i + 1, k); a = L.at(t++); set(a, 0, i + 1, k); set(a, 1, i, k + 1); set(a, 2, i + 1, k + 1); }
      const ms = new J.MeshShapeSettings(L, new J.PhysicsMaterialList()); fixed(ms.Create().Get(), 0, 0, 0); J.destroy(ms); J.destroy(L);
    }
    // slim: Zellen angebrochener Wände etwas schmaler, damit Brocken nicht darin verklemmen
    function addStatic(s, key, slim) {
      if (slim) { if (statics.has(key)) return; if (s.hx) { s.hx = Math.max(0.05, s.hx - slim); s.hz = Math.max(0.05, s.hz - slim); } statics.set(key, null); addStatic(s); const b = statics.get(s); statics.delete(s); if (b) statics.set(key, b); else statics.delete(key); return; }
      if (statics.has(s) || s.shape === 'rail' || s.shape === 'dome') return; const g = world.heightAt ? world.heightAt(s.x, s.z) : 0; let y1 = s.top, y0 = s.bottom != null ? s.bottom : Math.min(g, 0) - 0.6, sh, rot = null; if (s.shape === 'mesh') { const r = (s.radius || s.blockR || 0) * 0.62; if (r < 0.25) return; y1 = y1 == null ? g + r : y1; sh = null; if (y1 - y0 < 0.1) return; statics.set(s, fixed(new J.CylinderShape((y1 - y0) / 2, r, 0.02), s.x, (y0 + y1) / 2, s.z)); return; }
      const yaw = s.yaw || 0; if (s.shape === 'ramp') { const a = Math.atan(s.slopeX || 0), b = -Math.atan(s.slopeZ || 0); Q.setFromEuler(new T.Euler(b, yaw, a, 'YXZ')); const t = 0.12, L = s.hx / Math.cos(a), N = new T.Vector3(0, -t, 0).applyQuaternion(Q); rot = new J.Quat(Q.x, Q.y, Q.z, Q.w); statics.set(s, fixed(new J.BoxShape(v3(L, t, s.hz / Math.cos(b)), 0.02), s.x + N.x, s.y0 + N.y, s.z + N.z, rot)); J.destroy(rot); return; }
      if (y1 == null) y1 = 6; const h = (y1 - y0) / 2; if (h < 0.02) return; if (isBox(s)) { if (s.hx < 0.021 || s.hz < 0.021) return; Q.setFromAxisAngle(V.set(0, 1, 0), yaw); rot = new J.Quat(Q.x, Q.y, Q.z, Q.w); statics.set(s, fixed(new J.BoxShape(v3(s.hx, h, s.hz), Math.min(0.02, h * 0.5)), s.x, y0 + h, s.z, rot)); J.destroy(rot); } else { const r = s.r || s.far; if (r > 0.03) statics.set(s, fixed(new J.CylinderShape(h, r, Math.min(0.02, h * 0.5)), s.x, y0 + h, s.z)); }
    }
    function removeStatic(s) { const b = statics.get(s); if (!b) return; statics.delete(s); bi.RemoveBody(b.GetID()); bi.DestroyBody(b.GetID()); }

    /* ------------------------------------------------ Zerstören, Umknicken, Wiederaufbau */
    function smoke(c, n, dark) { const w = Math.max(c.b.x1 - c.b.x0, c.b.z1 - c.b.z0) / 2, h = c.b.y1 - c.b.y0; for (let i = 0; i < n; i++) fx.puff(c.x + rnd(-w, w), c.b.y0 + rnd(0.1, Math.min(h, 4)), c.z + rnd(-w, w), rnd(-1.6, 1.6), rnd(0.3, 2), rnd(-1.6, 1.6), 1.8, dark ? 0x2a2622 : o.dust || 0x8a8076, 0.5, rnd(1, 2.6), 0.4, rnd(1.2, 2.6)); }
    // hard: Explosion. Kugeln lassen ein Objekt nur in sich zusammenfallen
    function breakUp(c, dx, dz, live, hard) {
      if (c.broken || !ready) return false; if (c.item && o.itemBusy && o.itemBusy(c.item)) return false;
      if (c.kind !== 'tower' && wreck && wreck.ruin(c, dx, dz, hard || c.kind === 'fuel')) { c.broken = true; c.at = now; if (o.gfx) o.gfx.wantTop = true; if (c.item && o.onState) o.onState(c, true); if (c.kind === 'fuel') o.explode(c.x, c.b.y0, c.z, 5, live ? 90 : 0, 'Explosion', live); if (live && o.onBreak) o.onBreak({ x: c.x, z: c.z, dx: dx, dz: dz, h: hard ? 1 : 0 }); return true; }
      const h = harvest(c); let tri = 0; const parts = []; h.parts.forEach(function (e, m) { if (e.p.length < 9 || m.transparent && m.opacity < 0.3) return; e.mat = m; const r = refine(e, c.kind === 'tower' ? 1.6 : 0.9); tri += r.p.length / 9; parts.push({ e: r, idx: Array.from({ length: r.p.length / 9 }, function (_, i) { return i; }) }); });
      if (tri < 10) { h.undo.reverse().forEach(function (f) { f(); }); c.solids.forEach(function (s) { bySolid.delete(s); }); c.broken = true; c.dead = true; return false; }
      c.broken = true; c.at = now; c.undo = h.undo; c.solids.forEach(function (s) { c.was = c.was || []; s.enabled = false; removeStatic(s); }); if (o.gfx) o.gfx.wantTop = true; if (o.onState) o.onState(c, true);
      if (live && c.kind === 'tower') { const a = rnd(-0.6, 0.6), q = dx; dx = dx * Math.cos(a) - dz * Math.sin(a); dz = q * Math.sin(a) + dz * Math.cos(a); } const L = Math.hypot(dx, dz) || 1; dx /= L; dz /= L; const m = V.set(c.x, (c.b.y0 + c.b.y1) / 2, c.z).clone();
      if (c.kind === 'tower') topple(c, parts, dx, dz, live);
      else {
        const n = low ? 5 : Math.min(hard ? 11 : 8, 4 + Math.round(tri / 50)); shatter(parts, n, function (p) { const a = p.x - c.x, b = p.z - c.z; return hard ? new T.Vector3(a * 1.4 + dx * rnd(0.6, 2.2), rnd(0.4, 1.9), b * 1.4 + dz * rnd(0.6, 2.2)) : new T.Vector3(a * 0.5 + dx * rnd(0.1, 0.6), rnd(-0.2, 0.2), b * 0.5 + dz * rnd(0.1, 0.6)); }, false, 60, hard ? 1 : 0.25);
        smoke(c, hard ? 7 : 4); for (let i = 0; i < (hard ? 22 : 8); i++) fx.spark(0, m.x, m.y, m.z, rnd(-6, 6), rnd(0, 6), rnd(-6, 6), 1.5, 0xffc080, 5, rnd(0.2, 0.7), 0.012, 11); if (hard) o.sound('boom', 0.7, m); o.sound('impact', 1.6, m); o.sound('dirt', 1.4, m);
      }
      if (live && o.onBreak) o.onBreak({ x: c.x, z: c.z, dx: dx, dz: dz, h: hard ? 1 : 0 }); return true;
    }
    function split(parts, y) { const a = [], b = []; parts.forEach(function (x) { const u = { e: x.e, idx: [] }, d = { e: x.e, idx: [] }; x.idx.forEach(function (i) { const p = x.e.p, s = i * 9; ((p[s + 1] + p[s + 4] + p[s + 7]) / 3 > y ? u : d).idx.push(i); }); if (u.idx.length) a.push(u); if (d.idx.length) b.push(d); }); return [a, b]; }
    // Turm: knickt am „Knie“ ein, der obere Teil kippt an einem Scharnier um und zerbricht beim Aufschlag
    function topple(c, parts, dx, dz, live) {
      const h = c.b.y1 - c.b.y0, y = c.b.y0 + h * 0.2, w = Math.min(c.b.x1 - c.b.x0, c.b.z1 - c.b.z0) / 2 * 0.7, s = split(parts, y), up = s[0], lowr = s[1], bb = bounds(up), ce = bb.getCenter(new T.Vector3());
      shatter(lowr, low ? 4 : 8, function (p) { return new T.Vector3((p.x - c.x) * 1.4 - dx * 1.2, rnd(0.2, 2), (p.z - c.z) * 1.4 - dz * 1.2); }, false, 60); smoke(c, 14); o.sound('boom', 1.3, ce); o.sound('impact', 2, ce);
      const cs = new J.StaticCompoundShapeSettings(), top = bb.max.y; const N = 4; for (let i = 0; i < N; i++) { const a = y + (top - y) * i / N, b = y + (top - y) * (i + 1) / N; const sl = split(split(up, a)[0], b)[1]; if (!sl.length) continue; const q = bounds(sl), z = q.getSize(new T.Vector3()), k = q.getCenter(new T.Vector3()); const bs = new J.BoxShapeSettings(v3(Math.max(0.08, z.x * 0.4), Math.max(0.08, (b - a) * 0.46), Math.max(0.08, z.z * 0.4)), 0.02); cs.AddShape(new J.Vec3(k.x - ce.x, (a + b) / 2 - ce.y, k.z - ce.z), qi, bs, 0); }
      const r = body(up, cs.Create().Get(), ce, new T.Vector3(dx * 0.5, 0, dz * 0.5), new T.Vector3(dz * 0.42, 0, -dx * 0.42), false, 999, 1600); r.fall = true;
      const an = fixed(new J.SphereShape(0.05), c.x + dx * w, c.b.y0 - 6, c.z + dz * w), hs = new J.HingeConstraintSettings(); hs.mPoint1 = hs.mPoint2 = v3r(c.x + dx * w, y, c.z + dz * w); hs.mHingeAxis1 = hs.mHingeAxis2 = v3(dz, 0, -dx); hs.mNormalAxis1 = hs.mNormalAxis2 = v3(0, 1, 0); const hc = hs.Create(an, r.bd); jolt.GetPhysicsSystem().AddConstraint(hc);
      falls.push({ c: c, r: r, up: up, ce: ce, hc: hc, an: an, t: 0, dx: dx, dz: dz, y: y, top: top, w: w, live: live, joint: true });
    }
    function crash(f) {
      const r = f.r; pose(r); const mat = r.g.matrix.clone(), rot = new T.Matrix3().setFromMatrix4(mat); const av = r.bd.GetAngularVelocity(), A = new T.Vector3(av.GetX(), av.GetY(), av.GetZ()); const seen = new Set(); f.up.forEach(function (x) { if (seen.has(x.e)) return; seen.add(x.e); const p = x.e.p, n = x.e.n; for (let i = 0; i < p.length; i += 3) { V.set(p[i], p[i + 1], p[i + 2]).applyMatrix4(mat); p[i] = V.x; p[i + 1] = V.y; p[i + 2] = V.z; V.set(n[i], n[i + 1], n[i + 2]).applyMatrix3(rot); n[i] = V.x; n[i + 1] = V.y; n[i + 2] = V.z; } });
      const base = new T.Vector3(f.c.x + f.dx * f.w, f.c.b.y0, f.c.z + f.dz * f.w), tip = new T.Vector3(f.ce.x, f.top, f.ce.z).applyMatrix4(mat); drop(r); if (f.joint) jolt.GetPhysicsSystem().RemoveConstraint(f.hc); bi.RemoveBody(f.an.GetID()); bi.DestroyBody(f.an.GetID());
      shatter(f.up, low ? 9 : 18, function (p) { const a = new T.Vector3().crossVectors(A, V.copy(p).sub(base)); return new T.Vector3(a.x * 0.35 + rnd(-1.6, 1.6), Math.max(0, -a.y * 0.16) + rnd(0.2, 1.8), a.z * 0.35 + rnd(-1.6, 1.6)); }, false, 60);
      for (let i = 0; i < 26; i++) { const k = Math.random(); fx.puff(base.x + (tip.x - base.x) * k + rnd(-1, 1), Math.max(f.c.b.y0, tip.y * k) + 0.2, base.z + (tip.z - base.z) * k + rnd(-1, 1), rnd(-3, 3), rnd(0.4, 2.4), rnd(-3, 3), 1.7, o.dust || 0x8a8076, 0.6, rnd(1.4, 3.4), 0.6, rnd(2, 4)); } for (let i = 0; i < 40; i++) { const k = Math.random(); fx.spark(0, base.x + (tip.x - base.x) * k, 0.5 + f.c.b.y0, base.z + (tip.z - base.z) * k, rnd(-7, 7), rnd(1, 8), rnd(-7, 7), 1.3, 0xffc070, 7, rnd(0.3, 1), 0.014, 12); }
      const mid = base.clone().lerp(tip, 0.6); o.sound('boom', 3, mid); o.sound('scatter', 1.4, mid); o.sound('impact', 3, mid); const d = o.camera.position.distanceTo(mid); if (d < 40) o.shake((1 - d / 40) * 0.8);
      if (f.live) o.targets().forEach(function (g) { const lx = tip.x - base.x, lz = tip.z - base.z, L2 = lx * lx + lz * lz || 1, k = Math.max(0, Math.min(1, ((g.pos.x - base.x) * lx + (g.pos.z - base.z) * lz) / L2)); if (Math.hypot(g.pos.x - base.x - lx * k, g.pos.z - base.z - lz * k) < 2 && g.pos.y < f.c.b.y0 + 3) o.damage(g, 160, 'Trümmer'); });
    }
    function rebuild(c) { if (c.hull) { wreck.restore(c); c.broken = false; c.hp = c.max; if (o.gfx) o.gfx.wantTop = true; if (c.item && o.onState) o.onState(c, false); return; } c.undo.reverse().forEach(function (f) { f(); }); c.undo = null; c.broken = false; c.hp = c.max; c.solids.forEach(function (s) { delete s.enabled; addStatic(s); }); if (o.gfx) o.gfx.wantTop = true; if (o.onState) o.onState(c, false); smoke(c, 6); }

    function hurt(c, dmg, dx, dz, x, y, z, hard) {
      if (c.broken) return; const was = c.hp / c.max; c.hp -= dmg; c.last = now; if (Math.random() < 0.7) { fx.puff(x, y, z, rnd(-0.6, 0.6), rnd(0.2, 1), rnd(-0.6, 0.6), 1.6, o.dust || 0x8a8076, 0.35, rnd(0.6, 1.2), 0.1, rnd(0.4, 0.8)); for (let i = 0; i < 4; i++) fx.spark(0, x, y, z, rnd(-3, 3), rnd(0.5, 4), rnd(-3, 3), 1.4, 0xffb868, 6, rnd(0.2, 0.5), 0.011, 10); } const k = c.hp / c.max; if (c.hp <= 0) { breakUp(c, dx, dz, true, hard); return; }
      if (c.kind !== 'tower' && !c.item && wreck) wreck.hit(c, x, y, z, dx, dz, k, was, hard);
      if (k < 0.55 && Math.random() < 0.35) fx.puff(x, y, z, rnd(-0.4, 0.4), rnd(0.8, 1.8), rnd(-0.4, 0.4), 1.2, 0x3a3632, 0.45, rnd(0.8, 1.8), 0.15, rnd(0.6, 1.1)); if (c.kind !== 'thing' && k < 0.4 && Math.random() < 0.3) { for (let i = 0; i < 6; i++) fx.spark(0, x, y, z, rnd(-4, 4), rnd(1, 6), rnd(-4, 4), 1.4, 0xffb060, 8, rnd(0.3, 0.8), 0.014, 10); }
    }
    find();
    // alles Übrige (Mauern, Häuser, Rampen) bricht stückweise: masonry.js
    const wall = window.ArenaMasonry ? window.ArenaMasonry.create({ o: o, world: world, scene: scene, box: box, local: local, bySolid: bySolid, things: function () { return list; }, spawn: spawn, trim: trim, addStatic: addStatic, removeStatic: removeStatic, jolt: function () { return ready ? J : null; }, now: function () { return now; }, pieces: pieces, low: low }) : null;
    const wreck = window.ArenaWreck ? window.ArenaWreck.create({ o: o, scene: scene, harvest: harvest, material: material, spawn: spawn, addStatic: addStatic, removeStatic: removeStatic, jolt: function () { return ready ? J : null; }, now: function () { return now; }, low: low, kindOf: wall ? wall.kindOf : function () { return ''; } }) : null;
    const api = {
      list: list, pieces: pieces, falls: falls, start: start, get ready() { return ready; }, breakUp: breakUp, bySolid: bySolid,
      // Treffer eines echten Schusses auf einen Kollisionskörper
      hit: function (solid, x, y, z, dmg, dx, dz, bot) { if (!ready) return; const c = bySolid.get(solid); if (c) hurt(c, dmg * (bot ? 0.3 : 1), dx, dz, x, y, z); else if (wall) wall.hit(solid, x, y, z, dmg * (bot ? 0.3 : 1), dx, dz); }, wall: wall, wreck: wreck, breakable: function (s) { return bySolid.has(s) || !!wall && wall.has(s); },
      // Schussbahn stößt lose Trümmer an
      path: function (x, y, z, dx, dy, dz, len, dmg, real, bot) { if (!ready) return;
        // Gittertürme bestehen aus dünnen Streben: ein Schuss durch das Gerüst zählt als Treffer
        const h2 = dx * dx + dz * dz; if (real && h2 > 0.02) for (let i = 0; i < list.length; i++) { const c = list[i]; if (c.broken || !c.lattice) continue; const t = ((c.x - x) * dx + (c.z - z) * dz) / h2; if (t < 0 || t > len) continue; const px = x + dx * t, pz = z + dz * t, py = y + dy * t; if (Math.hypot(px - c.x, pz - c.z) > c.lattice || py < c.b.y0 || py > c.b.y1) continue; for (let k = 0; k < 5; k++) fx.spark(0, px, py, pz, rnd(-5, 5), rnd(-1, 5), rnd(-5, 5), 1.4, 0xffc070, 7, rnd(0.15, 0.5), 0.012, 10); o.sound('impact', 0.4, V.set(px, py, pz).clone()); hurt(c, dmg * (bot ? 0.3 : 1), dx, dz, px, py, pz); }
        for (let i = 0; i < pieces.length; i++) { const r = pieces[i], a = r.p.x - x, b = r.p.y - y, c = r.p.z - z, t = a * dx + b * dy + c * dz; if (t < 0 || t > len || r.fall) continue; const e = a * a + b * b + c * c - t * t; if (e > r.rad * r.rad) continue; const k = Math.min(r.mass * 2.2, dmg * 1.6); bi.ActivateBody(r.bd.GetID()); r.bd.AddImpulse(v3(dx * k, dy * k + k * 0.25, dz * k)); r.still = false; } },
      blast: function (x, y, z, r, dmg) { if (!ready) return; list.forEach(function (c) { if (c.broken) return; const a = Math.max(c.b.x0 - x, 0, x - c.b.x1), b = Math.max(c.b.z0 - z, 0, z - c.b.z1), d = Math.hypot(a, b); if (d < r) jobs.push({ t: now + 0.05 + d * 0.03, f: function () { hurt(c, dmg * (c.kind === 'vehicle' ? 3.6 : 1.8) * (1 - 0.6 * d / r), c.x - x, c.z - z, x, Math.min(Math.max(y, c.b.y0 + 0.4), c.b.y1), z, true); } }); }); if (wall) wall.blast(x, y, z, r, dmg); api.push(x, y, z, r); },
      push: function (x, y, z, r) { if (!ready) return; pieces.forEach(function (p) { V.copy(p.p).sub(V2.set(x, y - 0.6, z)); const d = V.length(); if (d > r * 1.5 || p.fall) return; V.multiplyScalar(p.mass * 7 * (1 - d / (r * 1.5)) / (d || 1)); bi.ActivateBody(p.bd.GetID()); p.bd.AddImpulse(v3(V.x, V.y, V.z)); p.still = false; }); },
      remote: function (d) { if (d.s != null) { if (wall && ready) wall.remote(d); return; } let c = null, b = 0.8; list.forEach(function (x) { const e = Math.hypot(x.x - d.x, x.z - d.z); if (!x.broken && e < b) { b = e; c = x; } }); if (c) breakUp(c, d.dx, d.dz, false, !!d.h); },
      update: function (dt) {
        now += dt; if (!ready) return; for (let i = jobs.length - 1; i >= 0; i--) if (jobs[i].t <= now) jobs.splice(i, 1)[0].f(); if (wall) wall.update(dt, REBUILD); if (wreck) wreck.update(dt);
        if (pieces.length) {
          acc = Math.min(0.1, acc + dt); const P = o.people(); let steps = 0;
          while (acc >= 1 / 60) { acc -= 1 / 60; steps++; for (let i = 0; i < walkers.length; i++) { const g = P[i]; const id = walkers[i].GetID(); if (g && g.alive !== false) bi.MoveKinematic(id, v3r(g.pos.x, g.pos.y + 0.98, g.pos.z), qi, 1 / 60); else bi.SetPosition(id, v3r(0, -60 - i * 3, 0), J.EActivation_DontActivate); } jolt.Step(1 / 60, 1); }
          if (steps) for (let i = pieces.length - 1; i >= 0; i--) { const r = pieces[i]; const act = r.bd.IsActive(); if (act || !r.still || r.shrink) { r.still = !act; pose(r); } if (r.fall) continue; const age = now - r.t; if (r.p.y < -25) { drop(r); continue; } if (age > r.life) { r.shrink = Math.max(0.01, 1 - (age - r.life) / 0.7); if (r.shrink <= 0.011) drop(r); } }
        }
        for (let i = falls.length - 1; i >= 0; i--) { const f = falls[i], r = f.r; f.t += dt; const q = r.bd.GetRotation(); Q.set(q.GetX(), q.GetY(), q.GetZ(), q.GetW()); const up = V.set(0, 1, 0).applyQuaternion(Q).y; if (f.t > 0.3 && f.t < 2.6 && Math.random() < 0.3) fx.spark(0, f.c.x + f.dx * f.w, f.y, f.c.z + f.dz * f.w, rnd(-4, 4), rnd(0, 5), rnd(-4, 4), 1.4, 0xffc070, 8, rnd(0.2, 0.6), 0.014, 10); const a = r.bd.GetAngularVelocity(), w = Math.hypot(a.GetX(), a.GetZ()); f.fast = Math.max(f.fast || 0, w); if (up < 0.1 || (up < 0.75 && w < f.fast * 0.45) || f.t > 6) { falls.splice(i, 1); crash(f); } }
        for (let i = 0; i < list.length; i++) { const c = list[i]; if (c.hull && !c.broken && now - c.last > REBUILD) { rebuild(c); continue; } if (c.broken && !c.dead && now - c.at > REBUILD + (c.kind === 'tower' ? 30 : 0) && !o.people().some(function (g) { return g.pos.x > c.b.x0 - 1.5 && g.pos.x < c.b.x1 + 1.5 && g.pos.z > c.b.z0 - 1.5 && g.pos.z < c.b.z1 + 1.5; })) rebuild(c); }
      },
      rebuild: rebuild
    };
    return api;
  }
  window.ArenaPhysics = { create: create };
})();
