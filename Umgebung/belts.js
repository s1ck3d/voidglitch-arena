/* Förderband entlang einer geschlossenen Bahn: laufender Gurt, Rahmen, Stützen, Koffer.
   ArenaBelt.create(T, { path(u) → {x, y, z} für u 0…1, width, speed, bags })
   → { group, solids, update(dt), length }. Jedes Solid trägt belt = {vx, vz}; game.js bewegt
   Figuren, die darauf stehen, mit dem Band mit (beltUnder). */
(function () {
  'use strict';
  window.ArenaBelt = { create: function (T, o) {
    const W = o.width / 2, SPEED = o.speed, FINE = 1200, raw = [], len = [0];
    for (let i = 0; i <= FINE; i++) { raw.push(o.path(i / FINE % 1)); if (i) len.push(len[i - 1] + Math.hypot(raw[i].x - raw[i - 1].x, raw[i].y - raw[i - 1].y, raw[i].z - raw[i - 1].z)); }
    const L = len[FINE], N = Math.round(L / 2.4), P = [];
    // gleichmäßige Stützpunkte nach Bogenlänge
    function at(s, out) { s = ((s % L) + L) % L; let a = 0, b = FINE; while (b - a > 1) { const m = (a + b) >> 1; if (len[m] <= s) a = m; else b = m; } const k = (s - len[a]) / (len[b] - len[a] || 1), p = raw[a], q = raw[b]; out.x = p.x + (q.x - p.x) * k; out.y = p.y + (q.y - p.y) * k; out.z = p.z + (q.z - p.z) * k; const l = Math.hypot(q.x - p.x, q.z - p.z) || 1; out.tx = (q.x - p.x) / l; out.tz = (q.z - p.z) / l; out.ty = (q.y - p.y) / l; return out; }
    const M = N * 3; for (let i = 0; i <= M; i++) P.push(at(i / M * L, {}));
    const group = new T.Group(); group.name = 'Foerderband'; const solids = [];
    // Kollision: kurze Rampenstücke; wo das Band hoch genug liegt, bleibt der Weg darunter frei
    for (let i = 0; i < N; i++) {
      const a = P[i * 3], b = P[i * 3 + 3], dx = b.x - a.x, dz = b.z - a.z, l = Math.hypot(dx, dz), yaw = Math.atan2(-dz, dx), low = Math.min(a.y, b.y), s = { shape: 'ramp', x: (a.x + b.x) / 2, z: (a.z + b.z) / 2, yaw: yaw, y0: (a.y + b.y) / 2, slopeX: (b.y - a.y) / l, slopeZ: 0, hx: l / 2 + 0.22, hz: W, far: Math.hypot(l / 2 + 0.3, W), belt: { vx: dx / l * SPEED, vz: dz / l * SPEED } };
      if (low - 0.5 > 1.7) s.bottom = low - 0.5; solids.push(s);
    }
    // Querschnitt entlang der Bahn ausziehen: Liste von [seitlich, hoch]; ground = Punkt reicht bis zum Boden
    function sweep(profile, mat, name, uv) {
      const pos = [], tex = [], idx = [], K = profile.length;
      for (let i = 0; i <= M; i++) { const p = P[i], nx = -p.tz, nz = p.tx, y0 = p.y; for (let k = 0; k < K; k++) { const c = profile[k]; pos.push(p.x + nx * c[0], c[2] ? Math.max(0, y0 - 0.5 > 1.7 ? y0 - 0.5 : 0) : y0 + c[1], p.z + nz * c[0]); tex.push(k / (K - 1), i / M * uv); if (i < M && k < K - 1) { const q = i * K + k; idx.push(q, q + 1, q + K, q + 1, q + K + 1, q + K); } } }
      const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(tex, 2)); g.setIndex(idx); g.computeVertexNormals();
      const m = new T.Mesh(g, mat); m.name = name; m.castShadow = m.receiveShadow = true; m.userData.noBake = true; group.add(m); return m;
    }
    // Gurt: Gummi mit Querrippen und Richtungspfeilen, Muster läuft mit
    const c = document.createElement('canvas'); c.width = 256; c.height = 256; const x = c.getContext('2d'); x.fillStyle = '#23272b'; x.fillRect(0, 0, 256, 256);
    for (let y = 0; y < 256; y += 16) { x.fillStyle = '#15181b'; x.fillRect(0, y, 256, 5); x.fillStyle = '#343a40'; x.fillRect(0, y + 5, 256, 2); }
    for (let k = 0; k < 900; k++) { x.fillStyle = 'rgba(' + (k % 2 ? '160,150,130' : '0,0,0') + ',.10)'; x.fillRect(Math.random() * 256, Math.random() * 256, 2 + Math.random() * 14, 1 + Math.random() * 2); }
    x.strokeStyle = '#e39a2c'; x.lineWidth = 11; x.lineCap = 'butt'; x.beginPath(); x.moveTo(92, 150); x.lineTo(128, 96); x.lineTo(164, 150); x.stroke(); x.fillStyle = '#c9862a'; x.fillRect(6, 0, 6, 256); x.fillRect(244, 0, 6, 256);
    const map = new T.CanvasTexture(c); map.wrapS = map.wrapT = T.RepeatWrapping; map.colorSpace = T.SRGBColorSpace; map.anisotropy = 8; const tiles = Math.round(L / (W * 2));
    sweep([[W - 0.12, 0], [-W + 0.12, 0]], new T.MeshStandardMaterial({ name: 'Foerderband_Gurt', map: map, roughness: 0.62, metalness: 0.05, side: T.DoubleSide }), 'Foerderband_Gurt', tiles);
    const frame = new T.MeshStandardMaterial({ name: 'Foerderband_Rahmen', color: 0x59636b, roughness: 0.42, metalness: 0.7, side: T.DoubleSide }), skirt = new T.MeshStandardMaterial({ name: 'Foerderband_Schuerze', color: 0x2b3238, roughness: 0.6, metalness: 0.4, side: T.DoubleSide }), glow = new T.MeshStandardMaterial({ name: 'Foerderband_Leuchte', color: 0xffa53a, emissive: 0xff8a1e, emissiveIntensity: 1.5, side: T.DoubleSide });
    [1, -1].forEach(function (s) {
      sweep([[s * (W - 0.14), -0.02], [s * (W - 0.14), 0.07], [s * (W + 0.1), 0.07], [s * (W + 0.1), -0.34]], frame, 'Foerderband_Rahmen', 1);
      sweep([[s * (W + 0.11), -0.12], [s * (W + 0.11), -0.18]], glow, 'Foerderband_Leuchte', 1);
      sweep([[s * (W - 0.05), -0.3], [s * (W - 0.05), 0, true]], skirt, 'Foerderband_Schuerze', 1);
    });
    sweep([[W, -0.5], [-W, -0.5]], skirt, 'Foerderband_Unterseite', 1);
    // Stützen unter den hohen Abschnitten
    const legs = []; for (let i = 0; i < M; i += 9) { const p = P[i]; if (p.y < 2.2) continue; [1, -1].forEach(function (s) { const lx = p.x - p.tz * s * (W + 0.2), lz = p.z + p.tx * s * (W + 0.2); if (o.keepFree && o.keepFree(lx, lz, p.y)) return; legs.push([lx, lz, p.y - 0.3]); solids.push({ shape: 'cyl', x: lx, z: lz, r: 0.2, top: p.y - 0.35, far: 0.25 }); }); }
    if (legs.length) { const im = new T.InstancedMesh(new T.CylinderGeometry(0.14, 0.18, 1, 12), frame, legs.length), m = new T.Matrix4(); legs.forEach(function (l, i) { m.makeScale(1, l[2], 1); m.setPosition(l[0], l[2] / 2, l[1]); im.setMatrixAt(i, m); }); im.name = 'Foerderband_Stuetzen'; im.castShadow = im.receiveShadow = true; im.userData.noBake = true; group.add(im); }

    // --- Koffer: vier Bauformen, Farbe je Stück ----------------------------------------------
    function rounded(w, h, d, r) { const s = new T.Shape(), a = w / 2 - r, b = h / 2 - r, e = Math.min(0.05, d / 4); s.moveTo(-a, -h / 2); s.lineTo(a, -h / 2); s.quadraticCurveTo(w / 2, -h / 2, w / 2, -b); s.lineTo(w / 2, b); s.quadraticCurveTo(w / 2, h / 2, a, h / 2); s.lineTo(-a, h / 2); s.quadraticCurveTo(-w / 2, h / 2, -w / 2, b); s.lineTo(-w / 2, -b); s.quadraticCurveTo(-w / 2, -h / 2, -a, -h / 2); const g = new T.ExtrudeGeometry(s, { depth: d - e * 2, bevelEnabled: true, bevelSize: e, bevelThickness: e, bevelSegments: 2, curveSegments: 4 }); g.translate(0, 0, -(d - e * 2) / 2); return g; }
    function join(list) { let n = 0; list = list.map(function (g) { const q = g[0].index ? g[0].toNonIndexed() : g[0]; n += q.attributes.position.count; return [q, g[1]]; }); const p = new Float32Array(n * 3), nr = new Float32Array(n * 3), cl = new Float32Array(n * 3); let k = 0; list.forEach(function (g) { p.set(g[0].attributes.position.array, k * 3); nr.set(g[0].attributes.normal.array, k * 3); for (let i = 0; i < g[0].attributes.position.count; i++) cl.set([g[1], g[1], g[1]], (k + i) * 3); k += g[0].attributes.position.count; }); const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(p, 3)); g.setAttribute('normal', new T.BufferAttribute(nr, 3)); g.setAttribute('color', new T.BufferAttribute(cl, 3)); return g; }
    const box = function (w, h, d, px, py, pz) { const g = new T.BoxGeometry(w, h, d); g.translate(px, py, pz); return g; };
    // liegend: lange Seite in Laufrichtung (x), Höhe y
    const flat = function (g) { g.rotateX(Math.PI / 2); return g; };
    const hard = (function () { const l = [[flat(rounded(1.02, 0.68, 0.36, 0.1)), 1]]; for (let i = -3; i <= 3; i++) l.push([box(0.84, 0.39, 0.035, 0, 0, i * 0.088), 0.8]); l.push([box(1.05, 0.03, 0.71, 0, 0, 0), 0.25], [box(0.05, 0.06, 0.26, 0.55, 0, 0), 0.12]); [-1, 1].forEach(function (s) { l.push([box(0.09, 0.12, 0.09, -0.5, -0.06, s * 0.27), 0.08]); }); return join(l).translate(0, 0.21, 0); })();
    const soft = (function () { const g = new T.CapsuleGeometry(0.26, 0.6, 6, 14); g.rotateZ(Math.PI / 2); g.scale(1, 0.85, 1); const l = [[g, 1]]; [-0.24, 0.24].forEach(function (v) { const t = new T.TorusGeometry(0.265, 0.022, 6, 18); t.rotateY(Math.PI / 2); t.scale(1, 0.85, 1); t.translate(v, 0, 0); l.push([t, 0.2]); }); const h = new T.TorusGeometry(0.16, 0.02, 6, 12, Math.PI); h.translate(0, 0.2, 0); l.push([h, 0.2]); return join(l).translate(0, 0.23, 0); })();
    const upright = (function () { const l = [[rounded(0.52, 0.74, 0.32, 0.08), 1], [box(0.4, 0.28, 0.05, 0, -0.12, 0.17), 0.72], [box(0.4, 0.22, 0.05, 0, 0.2, 0.17), 0.8], [box(0.03, 0.2, 0.03, -0.12, 0.46, -0.08), 0.3], [box(0.03, 0.2, 0.03, 0.12, 0.46, -0.08), 0.3], [box(0.28, 0.04, 0.05, 0, 0.56, -0.08), 0.1]]; return join(l).translate(0, 0.39, 0); })();
    const crate = (function () { const l = [[box(0.86, 0.5, 0.6, 0, 0, 0), 1]]; [-1, 1].forEach(function (s) { l.push([box(0.9, 0.05, 0.05, 0, 0.24, s * 0.29), 0.3], [box(0.9, 0.05, 0.05, 0, -0.24, s * 0.29), 0.3], [box(0.05, 0.54, 0.05, s * 0.42, 0, 0.29), 0.3], [box(0.05, 0.54, 0.05, s * 0.42, 0, -0.29), 0.3]); }); return join(l).translate(0, 0.27, 0); })();
    const COL = [0xb8322a, 0x1f4f8c, 0xd9a321, 0x2f7a57, 0x8f949b, 0x22262b, 0x7a3f8f, 0xc8693a, 0x3a9aa8, 0xb59a78], R = (function () { let s = 7; return function () { s = s * 16807 % 2147483647; return s / 2147483647; }; })();
    const kinds = [hard, soft, upright, crate].map(function (g, k) { return { g: g, list: [], k: k }; }); const count = o.bags || Math.round(L / 4.2);
    for (let i = 0; i < count; i++) { const k = R() < 0.42 ? 0 : R() < 0.45 ? 1 : R() < 0.6 ? 2 : 3; kinds[k].list.push({ s: (i + R() * 0.6) / count * L, off: (R() - 0.5) * (W * 2 - 1.5), yaw: (R() - 0.5) * 0.9 + (R() < 0.5 ? Math.PI : 0), size: 0.95 + R() * 0.3, color: COL[Math.floor(R() * COL.length)] }); }
    kinds.forEach(function (k) { if (!k.list.length) return; const m = new T.InstancedMesh(k.g, new T.MeshStandardMaterial({ name: 'Foerderband_Koffer', vertexColors: true, roughness: k.k === 1 ? 0.9 : 0.38, metalness: 0.08 }), k.list.length), cc = new T.Color(); k.list.forEach(function (b, i) { m.setColorAt(i, cc.set(b.color)); }); m.name = 'Foerderband_Koffer'; m.castShadow = m.receiveShadow = true; m.frustumCulled = false; m.userData.noBake = true; group.add(m); k.mesh = m; });
    let run = 0; const p = {}, mt = new T.Matrix4(), q = new T.Quaternion(), qy = new T.Quaternion(), v = new T.Vector3(), sc = new T.Vector3(), X = new T.Vector3(), Y = new T.Vector3(), Z = new T.Vector3(), UP = new T.Vector3(0, 1, 0);
    function update(dt) {
      run += dt * SPEED; map.offset.y = -(run / L * tiles) % 1;
      kinds.forEach(function (k) { if (!k.mesh) return; k.list.forEach(function (b, i) { at(b.s + run, p); X.set(p.tx, p.ty, p.tz).normalize(); Z.set(-p.tz, 0, p.tx); Y.crossVectors(Z, X); if (Y.y < 0) Y.negate(); Z.crossVectors(X, Y); mt.makeBasis(X, Y, Z); q.setFromRotationMatrix(mt); q.multiply(qy.setFromAxisAngle(UP, b.yaw)); v.set(p.x - p.tz * b.off, p.y + 0.01, p.z + p.tx * b.off); mt.compose(v, q, sc.setScalar(b.size)); k.mesh.setMatrixAt(i, mt); }); k.mesh.instanceMatrix.needsUpdate = true; });
    }
    update(0); return { group: group, solids: solids, update: update, length: L };
  } };
})();
