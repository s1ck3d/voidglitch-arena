/* NULLSPUR · Modell-Baukasten (klassisches Skript, keine Abhängigkeit außer Three.js)
   Wird von den Charakter-Modulen (js/chars/*.js) über GC.kit(THREE) genutzt, z. B.:
     const K = GC.kit(T);
     const g = K.loft([[y, rx, rz, cx, cz, exponent], ...], { seg: 32 });   // Körper/Segmente
     const p = K.shell(secs, a0, a1, th, { tipB, tipT, bend, skew });      // gewölbte Panzerplatte
     K.add(group, g, mat, [x, y, z], [rx, ry, rz]);
   Konventionen: Figur blickt nach +Z, +X ist die linke Figurkörperhälfte (Betrachter sieht sie rechts),
   Einheit = Meter, Ursprung auf dem Boden (y = 0).
   Querschnitt eines loft/shell: [y, rx, rz, cx, cz, n]; Winkel 0° = vorn (+Z), 90° = +X, 180° = hinten. */
(function () {
  const GC = window.GC;
  GC.kit = function (T) {
    const V = (x, y, z) => new T.Vector3(x || 0, y || 0, z || 0);
    const D = Math.PI / 180;
    const DS = T.DoubleSide;
    const lerp = (a, b, k) => a + (b - a) * k;
    const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
    const smooth = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
    const ease = x => { x = clamp(x, 0, 1); return x * x * (3 - 2 * x); };

    /* Material mit doppelseitiger Beleuchtung (Platten sind offene Schalen) */
    const std = o => new T.MeshStandardMaterial({ side: DS, ...o });
    const phys = o => new T.MeshPhysicalMaterial({ side: DS, ...o });
    const glow = (color, emissive, intensity, o) => new T.MeshStandardMaterial({ side: DS, color: color, emissive: emissive, emissiveIntensity: intensity == null ? 1.8 : intensity, roughness: 0.4, metalness: 0.2, ...(o || {}) });

    /* Canvas-Textur (prozedural, offline): tex(64, (ctx, n) => {...}, rx, ry, isColor) */
    function tex(n, draw, rx, ry, color) {
      const c = document.createElement('canvas'); c.width = c.height = n; draw(c.getContext('2d'), n);
      const t = new T.CanvasTexture(c); t.wrapS = t.wrapT = T.RepeatWrapping; t.repeat.set(rx || 1, ry || 1); t.anisotropy = 8;
      if (color && 'colorSpace' in t) t.colorSpace = T.SRGBColorSpace;
      return t;
    }
    /* deterministischer Zufall für Texturen */
    function rng(seed) { let s = seed || 1; return () => (s = (s * 16807) % 2147483647) / 2147483647; }

    /* ---------- Querschnitts-Interpolation (Catmull-Rom über alle Kanäle) ---------- */
    const cr = (a, b, c, d, t) => 0.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t * t * t);
    function sampler(secs) {
      const s = secs.map(q => [q[0], q[1], q[2], q[3] || 0, q[4] || 0, q[5] || 2]);
      if (s[0][0] > s[s.length - 1][0]) s.reverse();
      const n = s.length - 1;
      return v => {
        const f = clamp(v, 0, 1) * n, i = Math.min(f | 0, n - 1), t = f - i, p = s[Math.max(i - 1, 0)], q = s[i], r = s[i + 1], w = s[Math.min(i + 2, n)];
        return q.map((_, k) => k === 0 ? q[0] + (r[0] - q[0]) * t : cr(p[k], q[k], r[k], w[k], t));
      };
    }
    /* Punkt auf dem Querschnitt bei Winkel a (rad), Versatz off, Falten/Rippen fold=[amplitude, frequenz] */
    function pt(c, a, off, fold) {
      const sn = Math.sin(a), cs = Math.cos(a), e = 2 / c[5];
      let m = 1;
      if (fold) m += fold[0] * (Math.sin(c[0] * fold[1] + Math.sin(a * 2 + 1) * 1.6) + 0.5 * Math.sin(c[0] * fold[1] * 1.9 + a * 3));
      return [c[3] + Math.sign(sn) * Math.pow(Math.abs(sn), e) * (Math.max(c[1], 0.001) * m + off), c[0], c[4] + Math.sign(cs) * Math.pow(Math.abs(cs), e) * (Math.max(c[2], 0.001) * m + off)];
    }
    /* Freies Gitter -> BufferGeometry; P(i,j) -> [x,y,z], uv(i,j) -> [u,v] */
    function grid(P, nu, nv, uv, wrap, caps) {
      const p = [], t = [], ix = [];
      for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { p.push.apply(p, P(i, j)); t.push.apply(t, uv(i, j)); }
      for (let j = 0; j < nv - 1; j++) for (let i = 0; i < nu - 1; i++) { const a = j * nu + i, b = a + 1, c = a + nu, d = c + 1; ix.push(a, b, c, b, d, c); }
      if (caps) for (let s = 0; s < 2; s++) {
        const j = s ? nv - 1 : 0, b = p.length / 3, q = [0, 0, 0];
        for (let i = 0; i < nu; i++) { const w = P(i, j); p.push.apply(p, w); t.push(0, 0); if (i) for (let k = 0; k < 3; k++) q[k] += w[k] / (nu - 1); }
        p.push.apply(p, q); t.push(0, 0);
        for (let i = 0; i < nu - 1; i++) s ? ix.push(b + i, b + i + 1, b + nu) : ix.push(b + i + 1, b + i, b + nu);
      }
      const g = new T.BufferGeometry();
      g.setAttribute('position', new T.Float32BufferAttribute(p, 3));
      g.setAttribute('uv', new T.Float32BufferAttribute(t, 2));
      g.setIndex(ix); g.computeVertexNormals();
      if (wrap) { // Naht normalen glätten
        const n = g.attributes.normal, a = V(), b = V();
        for (let j = 0; j < nv; j++) { a.fromBufferAttribute(n, j * nu); b.fromBufferAttribute(n, j * nu + nu - 1); a.add(b).normalize(); n.setXYZ(j * nu, a.x, a.y, a.z); n.setXYZ(j * nu + nu - 1, a.x, a.y, a.z); }
      }
      return g;
    }
    /* Rotationskörper entlang y: loft([[y, rx, rz, cx, cz, n], ...], { seg, sub, fold }) */
    function loft(secs, o) {
      o = o || {}; const seg = o.seg || 32, S = sampler(secs), nv = (secs.length - 1) * (o.sub || 6) + 1;
      return grid((i, j) => pt(S(j / (nv - 1)), Math.PI + i / seg * 2 * Math.PI, 0, o.fold), seg + 1, nv, (i, j) => [i / seg, j / (nv - 1)], true, o.caps !== false);
    }
    /* Gewölbte Panzerplatte über dem Querschnitt secs zwischen den Winkeln a0..a1 (Grad), Dicke th */
    function shell(secs, a0, a1, th, o) {
      o = o || {}; th = th == null ? 0.014 : th;
      const tipB = o.tipB || 0, tipT = o.tipT || 0, bend = o.bend || 0, skew = o.skew || 0, nu = o.nu || 22, nv = o.nv || 16, S = sampler(secs);
      const ax = (n, e) => {
        const r = [[0, 0], [0, 0.65], [e * 0.35, 0.93], [e, 1]];
        for (let i = 1; i < n; i++) r.push([e + (1 - 2 * e) * i / n, 1]);
        r.push([1 - e, 1], [1 - e * 0.35, 0.93], [1, 0.65], [1, 0]);
        return r;
      };
      const y0 = S(0)[0], H = Math.abs(S(1)[0] - y0) || 0.1, W = Math.abs(a1 - a0) * D * Math.max(0.02, S(0.5)[1]);
      const U = ax(nu, Math.min(0.2, th * 0.7 / W)), Q = ax(nv, Math.min(0.2, th * 0.7 / H));
      return grid((i, j) => {
        const u = U[i][0], ou = U[i][1], v = Q[j][0], ov = Q[j][1], c = S(v);
        const q = pt(c, (a0 + (a1 - a0) * u) * D, th * Math.min(ou, ov));
        const k = 1 - Math.abs(2 * u - 1);
        q[1] += tipT * k * v - tipB * k * (1 - v) + bend * Math.sin(Math.PI * u) + skew * (u - 0.5);
        return q;
      }, U.length, Q.length, (i, j) => [U[i][0], Q[j][0]]);
    }
    /* Extrudierte Form mit Fase; Shape liegt in XY, Dicke entlang Z, zentriert */
    function extr(shape, d, b, seg) {
      b = b == null ? 0.004 : b;
      const g = new T.ExtrudeGeometry(shape, { depth: Math.max(0.0001, d - 2 * b), bevelEnabled: b > 0, bevelThickness: b, bevelSize: b, bevelOffset: -b, bevelSegments: 2, curveSegments: seg || 20 });
      g.translate(0, 0, -d / 2 + b); return g;
    }
    const side = g => g.rotateY(-Math.PI / 2);              // XY-Form -> ZY-Ebene (Dicke entlang X)
    const poly = a => new T.Shape(a.map(p => new T.Vector2(p[0], p[1])));
    const spl = (a, n) => new T.Shape(new T.SplineCurve(a.concat([a[0]]).map(p => new T.Vector2(p[0], p[1]))).getPoints((n || a.length) * 8).slice(0, -1));
    /* Bogenförmige Platte (Ring-Segment) als Shape: Radius R, halbe Breite w, Winkel a0..a1 (Grad), Verjüngung taper */
    function arc(R, w, a0, a1, taper, n) {
      taper = taper == null ? 1 : taper; n = n || 56;
      const o = [], q = [];
      for (let i = 0; i <= n; i++) {
        const u = i / n, a = (a0 + (a1 - a0) * u) * D, h = w * (1 - taper + taper * Math.sin(Math.PI * (0.06 + 0.88 * u)));
        o.push([Math.cos(a) * (R + h), Math.sin(a) * (R + h)]); q.unshift([Math.cos(a) * (R - h), Math.sin(a) * (R - h)]);
      }
      return poly(o.concat(q));
    }
    /* Schlauch entlang einer Punktliste */
    const tube = (a, r, n, seg) => new T.TubeGeometry(new T.CatmullRomCurve3(a.map(p => V(p[0], p[1], p[2]))), n || 24, r, seg || 10);
    /* Mesh anhängen */
    function add(par, g, m, p, r, s) {
      const o = new T.Mesh(g, m);
      if (p) o.position.set(p[0], p[1], p[2]);
      if (r) o.rotation.set(r[0], r[1], r[2]);
      if (s) { if (typeof s === 'number') o.scale.setScalar(s); else o.scale.set(s[0], s[1], s[2]); }
      o.castShadow = m !== 'glow'; o.receiveShadow = true;
      if (m && m.userData) { o.castShadow = m.userData.glow ? false : true; }
      par.add(o); return o;
    }
    const grp = (par, x, y, z) => { const g = new T.Group(); g.position.set(x || 0, y || 0, z || 0); par.add(g); return g; };
    const markGlow = m => { m.userData.glow = true; return m; };
    /* Standard-Kleinteile */
    const sphere = (r, ws, hs) => new T.SphereGeometry(r, ws || 16, hs || 12);
    const cylG = (rt, rb, h, seg, open) => new T.CylinderGeometry(rt, rb, h, seg || 16, 1, !!open);
    const torusG = (R, r, rs, ts) => new T.TorusGeometry(R, r, rs || 8, ts || 28);
    const boxG = (w, h, d) => new T.BoxGeometry(w, h, d);

    /* Wehende Stoffbahn: ripples(g, baseArray, len, phase, opt) liefert eine Update-Funktion für update(dt,t,st) */
    function cloth(base, len) { return { base: base, len: len }; }

    return {
      T: T, V: V, D: D, DS: DS, lerp: lerp, clamp: clamp, smooth: smooth, ease: ease,
      std: std, phys: phys, glow: glow, tex: tex, rng: rng,
      sampler: sampler, pt: pt, grid: grid, loft: loft, shell: shell, extr: extr, side: side,
      poly: poly, spl: spl, arc: arc, tube: tube, add: add, grp: grp, markGlow: markGlow,
      sphere: sphere, cylG: cylG, torusG: torusG, boxG: boxG, cloth: cloth
    };
  };
})();
