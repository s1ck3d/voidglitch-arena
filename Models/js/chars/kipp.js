/* KIPP · Falter – Die schnellste Schützin der Nullspur
   Neu aufgebaut im ODRA-Stil (prozedurale Loft-/Shell-Panzerplatten, Zwei-Knochen-IK für Arme und
   Beine, animierte Stoffbahnen). Kleinste, schlanke Figur: große spitze Waldgrün-Kapuze mit
   Bernsteinschal, übergroße Facetten-Augen (Bernstein), zwei Fühlern, Falter-Gewand (geteilte
   Rockschöße) und vier großen Mottenflügeln mit Membran, leuchtenden Adern und Augenflecken.
   Palette: Waldgrün (0x4c8a52 / 0x2f5a38 / 0x1b3323) und Bernstein (0xe0a23a, Glut 0xffb030).
   Waffe "Flattersinn" (Handimpuls-Geber mit Taktspule und Impulskristall, Mündung zeigt nach vorn
   +Z). Schuss "Taktimpuls": mintfarbener Impuls-Kristall mit zwei Taktringen (js/effects.js, "takt"). */
(function () {
  const GC = window.GC;
  GC.register({
    id: 'kipp',
    name: 'KIPP Falter',
    subtitle: 'Die schnelle Schützin',
    desc: 'Kipp wuchs in den Schächten der Nullspur auf, wo man am Lautesten überlebt, wenn man sich am schnellsten bewegt. Ihre Membranflügel tragen sie über jeden Abgrund, und ihr Impulsgeber Flattersinn verschießt den Taktimpuls im Rhythmus ihres eigenen Herzschlags.',
    weapon: 'Flattersinn · Handimpuls-Geber',
    accent: '#ffb347',
    accent2: '#5fae6b',
    shot: { name: 'Taktimpuls', type: 'takt', color: 0x92faca, sound: 'takt', cd: 0.22, life: 0.8, speed: 48, flash: 0.45 },

    build: function (T, parent) {
      const V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z), D = Math.PI / 180;

      /* ---------- Texturen (prozedural, offline) ---------- */
      let seed = 31; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
      function tex(n, draw, rx = 1, ry = 1, color = false) { const c = document.createElement('canvas'); c.width = c.height = n; draw(c.getContext('2d'), n); const t = new T.CanvasTexture(c); t.wrapS = t.wrapT = T.RepeatWrapping; t.repeat.set(rx, ry); t.anisotropy = 8; if (color) t.colorSpace = T.SRGBColorSpace; return t; }
      const weave = tex(64, (g, n) => { for (let y = 0; y < n; y += 8) for (let x = 0; x < n; x += 8) { const a = ((x + y) / 8) % 2; g.fillStyle = a ? '#ccc' : '#555'; g.fillRect(x, y, 8, 8); g.fillStyle = a ? '#fff' : '#888'; a ? g.fillRect(x, y + 2, 8, 3) : g.fillRect(x + 2, y, 3, 8); } }, 14, 14);
      const wear = tex(512, (g, n) => { g.fillStyle = '#b6b6b6'; g.fillRect(0, 0, n, n); for (let i = 0; i < 800; i++) { const v = 150 + rnd() * 80 | 0; g.fillStyle = `rgba(${v},${v},${v},.22)`; g.beginPath(); g.arc(rnd() * n, rnd() * n, rnd() * 20, 0, 7); g.fill(); }
        for (let i = 0; i < 110; i++) { g.strokeStyle = `rgba(255,255,255,${rnd() * .45})`; g.lineWidth = rnd() * 1.3; const x = rnd() * n, y = rnd() * n; g.beginPath(); g.moveTo(x, y); g.lineTo(x + rnd() * 40 - 20, y + rnd() * 28 - 14); g.stroke(); } });
      // Flügelmembran: helle Seide mit Adern, Sprenkeln und Augenfleck
      const wingTex = tex(128, (g, n) => { g.fillStyle = '#e3c27a'; g.fillRect(0, 0, n, n);
        const gr = g.createLinearGradient(0, 0, n, 0); gr.addColorStop(0, 'rgba(46,92,54,.58)'); gr.addColorStop(.45, 'rgba(230,196,120,.05)'); gr.addColorStop(1, 'rgba(120,74,20,.45)'); g.fillStyle = gr; g.fillRect(0, 0, n, n);
        g.strokeStyle = 'rgba(38,74,44,.62)'; g.lineWidth = 2;
        for (let i = 1; i < 6; i++) for (const sg of [-1, 1]) { g.beginPath(); g.moveTo(0, n * .5); g.quadraticCurveTo(n * .5, n * (.5 + sg * .07 * i), n, n * (.5 + sg * .085 * i)); g.stroke(); }
        g.fillStyle = 'rgba(196,120,24,.9)'; g.beginPath(); g.arc(n * .6, n * .47, n * .10, 0, 7); g.fill();
        g.fillStyle = 'rgba(42,30,12,.9)'; g.beginPath(); g.arc(n * .6, n * .47, n * .055, 0, 7); g.fill();
        g.fillStyle = 'rgba(255,222,120,.92)'; g.beginPath(); g.arc(n * .6, n * .47, n * .024, 0, 7); g.fill();
        for (let i = 0; i < 50; i++) { g.fillStyle = `rgba(70,96,48,${.10 + rnd() * .22})`; g.beginPath(); g.arc(rnd() * n, rnd() * n, 1 + rnd() * 3, 0, 7); g.fill(); } }, 1, 1, true);

      /* ---------- Materialien (Chitin-Keramik, dunkles Metall, Stoff, Koralle, Mint-Glut) ---------- */
      const DS = T.DoubleSide, std = o => new T.MeshStandardMaterial({ side: DS, ...o });
      const M = {
        leaf: new T.MeshPhysicalMaterial({ side: DS, color: 0x4c8a52, roughness: .48, metalness: .12, roughnessMap: wear, clearcoat: .5, clearcoatRoughness: .3 }),
        moss: std({ color: 0x2f5a38, roughness: .44, metalness: .6, roughnessMap: wear }),
        bark: std({ color: 0x1f3324, roughness: .46, metalness: .65, roughnessMap: wear }),
        bronze: std({ color: 0x6e5526, roughness: .36, metalness: .9, roughnessMap: wear }),
        amber: std({ color: 0xe0a23a, roughness: .38, metalness: .62, roughnessMap: wear }),
        cloth: std({ color: 0x1b3323, roughness: .94, bumpMap: weave, bumpScale: .85 }),
        amberCloth: std({ color: 0xc78328, roughness: .90, bumpMap: weave, bumpScale: .85 }),
        rubber: std({ color: 0x12160f, roughness: .84 }),
        lens: new T.MeshPhysicalMaterial({ side: DS, color: 0x2a1a04, roughness: .08, metalness: .5, clearcoat: 1, emissive: 0xffb23a, emissiveIntensity: .95 }),
        amberGlow: std({ color: 0x3a2408, emissive: 0xffb030, emissiveIntensity: 2.0, roughness: .35 }),
        amberDim: std({ color: 0x33200a, emissive: 0xffc24d, emissiveIntensity: 1.0, roughness: .4 }),
        wing: new T.MeshPhysicalMaterial({ side: DS, map: wingTex, color: 0xf2dca4, transparent: true, opacity: .66, roughness: .38, metalness: .05, clearcoat: .4, clearcoatRoughness: .3, emissive: 0x5a3608, emissiveIntensity: .45, depthWrite: false }),
      };

      /* ---------- Geometrie-Werkzeuge ----------
         Querschnitt: [y, rx, rz, cx, cz, Superellipsen-Exponent]; Winkel 0 = vorn (+Z), 90 = +X */
      const cr = (a, b, c, d, t) => .5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t * t * t);
      function sampler(secs) { let s = secs.map(q => [q[0], q[1], q[2], q[3] || 0, q[4] || 0, q[5] || 2]); if (s[0][0] > s[s.length - 1][0]) s.reverse(); const n = s.length - 1;
        return v => { const f = Math.min(Math.max(v, 0), 1) * n, i = Math.min(f | 0, n - 1), t = f - i, p = s[Math.max(i - 1, 0)], q = s[i], r = s[i + 1], w = s[Math.min(i + 2, n)]; return q.map((_, k) => k == 0 ? q[0] + (r[0] - q[0]) * t : cr(p[k], q[k], r[k], w[k], t)); }; }
      function pt(c, a, off, fold) { const sn = Math.sin(a), cs = Math.cos(a), e = 2 / c[5]; let m = 1; if (fold) m += fold[0] * (Math.sin(c[0] * fold[1] + Math.sin(a * 2 + 1) * 1.6) + .5 * Math.sin(c[0] * fold[1] * 1.9 + a * 3));
        return [c[3] + Math.sign(sn) * Math.abs(sn) ** e * (Math.max(c[1], .001) * m + off), c[0], c[4] + Math.sign(cs) * Math.abs(cs) ** e * (Math.max(c[2], .001) * m + off)]; }
      function grid(P, nu, nv, uv, wrap, caps) { const p = [], t = [], ix = []; for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { p.push(...P(i, j)); t.push(...uv(i, j)); }
        for (let j = 0; j < nv - 1; j++) for (let i = 0; i < nu - 1; i++) { const a = j * nu + i, b = a + 1, c = a + nu, d = c + 1; ix.push(a, b, c, b, d, c); }
        if (caps) for (const j of [0, nv - 1]) { const b = p.length / 3, q = [0, 0, 0]; for (let i = 0; i < nu; i++) { const w = P(i, j); p.push(...w); t.push(0, 0); if (i) w.forEach((x, k) => q[k] += x / (nu - 1)); } p.push(...q); t.push(0, 0); for (let i = 0; i < nu - 1; i++) j ? ix.push(b + i, b + i + 1, b + nu) : ix.push(b + i + 1, b + i, b + nu); }
        const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(t, 2)); g.setIndex(ix); g.computeVertexNormals();
        if (wrap) { const n = g.attributes.normal, a = V(), b = V(); for (let j = 0; j < nv; j++) { a.fromBufferAttribute(n, j * nu); b.fromBufferAttribute(n, j * nu + nu - 1); a.add(b).normalize(); n.setXYZ(j * nu, a.x, a.y, a.z); n.setXYZ(j * nu + nu - 1, a.x, a.y, a.z); } }
        return g; }
      function loft(secs, { seg = 24, sub = 3, fold } = {}) { seg = Math.min(seg, 26); sub = Math.min(sub, 3); const S = sampler(secs), nv = (secs.length - 1) * sub + 1; return grid((i, j) => pt(S(j / (nv - 1)), Math.PI + i / seg * 2 * Math.PI, 0, fold), seg + 1, nv, (i, j) => [i / seg, j / (nv - 1)], true, true); }
      /* gewölbte Panzerplatte mit gerundeten Kanten; tipB/tipT ziehen die Mitte zur Spitze, bend biegt das Band */
      function shell(secs, a0, a1, th = .014, { tipB = 0, tipT = 0, bend = 0, skew = 0, nu = 10, nv = 7 } = {}) { nu = Math.min(nu, 12); nv = Math.min(nv, 8); const S = sampler(secs);
        const ax = (n, e) => { const r = [[0, 0], [0, .65], [e * .35, .93], [e, 1]]; for (let i = 1; i < n; i++) r.push([e + (1 - 2 * e) * i / n, 1]); r.push([1 - e, 1], [1 - e * .35, .93], [1, .65], [1, 0]); return r; };
        const y0 = S(0)[0], H = S(1)[0] - y0, W = Math.abs(a1 - a0) * D * S(.5)[1], U = ax(nu, Math.min(.2, th * .7 / W)), Q = ax(nv, Math.min(.2, th * .7 / H));
        return grid((i, j) => { const [u, ou] = U[i], [v, ov] = Q[j], c = S(v), q = pt(c, (a0 + (a1 - a0) * u) * D, th * Math.min(ou, ov)), k = 1 - Math.abs(2 * u - 1); q[1] += tipT * k * v - tipB * k * (1 - v) + bend * Math.sin(Math.PI * u) + skew * (u - .5); return q; }, U.length, Q.length, (i, j) => [U[i][0], Q[j][0]]); }
      function extr(shape, d, b = .004, seg = 24) { const g = new T.ExtrudeGeometry(shape, { depth: Math.max(.0001, d - 2 * b), bevelEnabled: b > 0, bevelThickness: b, bevelSize: b, bevelOffset: -b, bevelSegments: 1, curveSegments: Math.min(seg, 8) }); g.translate(0, 0, -d / 2 + b); return g; }
      const side = g => g.rotateY(-Math.PI / 2);                      // XY-Form -> ZY-Ebene (Dicke entlang X, Form-x -> +Z)
      const poly = a => new T.Shape(a.map(p => new T.Vector2(...p)));
      const spl = a => new T.Shape(new T.SplineCurve([...a, a[0]].map(p => new T.Vector2(...p))).getPoints(a.length * 4).slice(0, -1));
      const tube = (a, r, n = 14) => new T.TubeGeometry(new T.CatmullRomCurve3(a.map(p => V(...p))), Math.min(n, 16), r, 6);
      function add(par, g, m, p, r, s) { const o = new T.Mesh(g, m); if (p) o.position.set(...p); if (r) o.rotation.set(...r); if (s) o.scale.set(...s); o.castShadow = o.receiveShadow = m !== M.amberGlow && m !== M.amberDim; par.add(o); return o; }
      const grp = (par, x = 0, y = 0, z = 0) => { const g = new T.Group(); g.position.set(x, y, z); par.add(g); return g; };
      const sph = (r, ws = 16, hs = 12) => new T.SphereGeometry(r, ws, hs);
      /* Falter-Sigil: Rautenflügel mit geteiltem Kern und zwei Fühlerstrichen */
      function sigil(par, s, p, r) { const g = grp(par, ...p); g.rotation.set(...r); g.scale.setScalar(s);
        add(g, extr(poly([[0, 1.05], [.58, .12], [.42, 0], [0, -.9], [-.42, 0], [-.58, .12]]), .16, .045, 4), M.bark);
        add(g, extr(poly([[0, .74], [.34, .1], [0, -.56], [-.34, .1]]), .25, .03, 4), M.leaf, [0, 0, .035]);
        add(g, extr(poly([[0, .36], [.13, .08], [0, -.22], [-.13, .08]]), .33, .02, 4), M.amberGlow, [0, 0, .065]);
        for (const sg of [-1, 1]) add(g, extr(poly([[sg * .10, .86], [sg * .44, 1.16], [sg * .50, 1.02], [sg * .16, .72]]), .28, .02, 4), M.amber, [0, 0, .05]);
        return g; }
      /* wehendes Stoffstück (Basis-Positionen merken, update verformt nach) */
      const cloths = [];
      function clothStrip(par, secs, a0, a1, m, { tipB = .05, ripple = .05, nu = 24, nv = 22 } = {}) { const g = shell(secs, a0, a1, .006, { tipB, nu, nv });
        const ys = secs.map(s => s[0]), y0 = Math.max(...ys), len = y0 - Math.min(...ys), p = g.attributes.position;
        for (let i = 0; i < p.count; i++) { const k = Math.max(0, y0 - p.getY(i)) / len, a = Math.atan2(p.getX(i), p.getZ(i)), f = 1 + ripple * k * Math.sin(a * 13); p.setX(i, p.getX(i) * f); p.setZ(i, p.getZ(i) * f); }
        add(par, g, m).castShadow = true; cloths.push({ g, b: p.array.slice(), len, ph: a0, y0 }); return g; }

      /* ---------- Figur (Ursprung auf dem Boden, blickt nach +Z) ---------- */
      const fig = grp(parent, 0, 0, 0), hips = grp(fig, 0, .885, 0), torso = grp(hips, 0, .065, 0), head = grp(torso, 0, .45, .012);
      torso.scale.set(.97, 1, .97); // KIPP: kleinste, zierlichste Figur

      /* ---- Becken / Gürtel / Falter-Tassets ---- */
      add(hips, loft([[-.10, .045, .052], [-.07, .105, .086], [-.02, .132, .098], [.045, .128, .094], [.095, .116, .086]], { fold: [.012, 60] }), M.cloth);
      add(hips, shell([[.028, .132, .100, 0, 0, 2.3], [.082, .122, .092, 0, 0, 2.3]], -180, 180, .014), M.amber);
      add(hips, shell([[-.045, .065, .092], [-.005, .112, .104], [.07, .12, .106]], -26, 26, .018, { tipB: .04 }), M.leaf);
      add(hips, shell([[-.085, .055, .088], [-.015, .10, .102], [.065, .112, .106]], -11, 11, .011, { tipB: .03 }), M.bark);
      sigil(hips, .026, [0, .025, .124], [-.06, 0, 0]);
      for (const s of [-1, 1]) {
        add(hips, shell([[-.175, .176, .124], [-.05, .158, .116], [.065, .134, .102]], s * 90 - 50, s * 90 + 50, .011, { tipB: .04 }), M.bark);
        add(hips, shell([[-.155, .172, .122], [-.045, .154, .114], [.06, .132, .10]], s * 90 - 40, s * 90 + 40, .017, { tipB: .045 }), M.leaf);
        add(hips, shell([[-.118, .18, .13], [-.05, .166, .122]], s * 90 - 24, s * 90 + 24, .009, { tipB: .028 }), M.amber);
        add(hips, shell([[-.138, .184, .133], [-.122, .186, .135]], s * 90 - 14, s * 90 + 14, .008, { nv: 5 }), M.amberGlow);
        // Taktkapseln am Gürtel hinten
        const cell = grp(hips, s * .085, .035, -.105); cell.rotation.set(-.14, 0, s * .1);
        add(cell, loft([[-.07, .022, .022, 0, 0, 2.4], [-.058, .034, .034, 0, 0, 2.4], [.04, .034, .034, 0, 0, 2.4], [.055, .02, .02, 0, 0, 2.4]]), M.bark);
        add(cell, loft([[-.012, .036, .036], [.012, .036, .036]], { sub: 1, seg: 20 }), M.amberGlow);
        add(cell, loft([[.028, .036, .036], [.038, .036, .036]], { sub: 1, seg: 20 }), M.moss);
      }
      // Falter-Gewand: geteilte, gezackte Rockschöße (außen Petrol, innen Koralle) – flattern mit
      clothStrip(hips, [[-.44, .152, .15, 0, -.075], [-.20, .164, .146, 0, -.045], [.05, .136, .10, 0, -.005]], 122, 178, M.cloth, { tipB: .07, ripple: .06 });
      clothStrip(hips, [[-.44, .152, .15, 0, -.075], [-.20, .164, .146, 0, -.045], [.05, .136, .10, 0, -.005]], 182, 238, M.cloth, { tipB: .07, ripple: .06 });
      clothStrip(hips, [[-.34, .13, .125, 0, -.065], [-.15, .144, .132, 0, -.04], [.04, .128, .095, 0, -.008]], 134, 170, M.amberCloth, { tipB: .05, ripple: .05 });
      clothStrip(hips, [[-.34, .13, .125, 0, -.065], [-.15, .144, .132, 0, -.04], [.04, .128, .095, 0, -.008]], 190, 226, M.amberCloth, { tipB: .05, ripple: .05 });
      clothStrip(hips, [[-.30, .092, .02, 0, .104], [-.12, .10, .02, 0, .102], [.05, .105, .03, 0, .088]], -22, 22, M.amberCloth, { tipB: .04, ripple: .07, nu: 18 });
      clothStrip(hips, [[-.30, .092, .02, 0, .104], [-.12, .10, .02, 0, .102], [.05, .105, .03, 0, .088]], 158, 202, M.cloth, { tipB: .04, ripple: .07, nu: 18 });

      /* ---- Rumpf: schlanker Kern, Chitin-Brustpanzer, Herzschlag-Kristall, Rückenschale ---- */
      const body = [[-.055, .118, .088], [.03, .108, .082], [.12, .120, .092], [.24, .150, .112], [.32, .158, .116], [.39, .128, .098], [.43, .080, .076], [.47, .058, .058], [.52, .052, .052]];
      add(torso, loft(body, { seg: 40 }), M.cloth);
      const chest = grp(torso);
      for (let i = 0; i < 3; i++) { const y = -.02 + i * .046, w = .114 + i * .008; add(chest, shell([[y, w, .086 + i * .004, 0, 0, 2.3], [y + .043, w + .006, .090 + i * .005, 0, 0, 2.3]], -48 + i * 3, 48 - i * 3, .011, { tipB: .012, tipT: -.012 }), i % 2 ? M.bark : M.moss); }
      for (const s of [-1, 1]) {
        const o = s * 7, e = s * 82, pec = [[.165, .136, .110, 0, 0, 2.3], [.225, .158, .124, 0, 0, 2.3], [.295, .164, .126, 0, 0, 2.3], [.355, .142, .110, 0, 0, 2.3], [.402, .106, .090, 0, 0, 2.3]];
        add(chest, shell(pec, o, e, .020, { skew: .045 }), M.leaf);
        add(chest, shell([[.328, .150, .120], [.364, .134, .106]], s * 12, s * 64, .013, { skew: .016 }), M.amber);
        add(chest, shell([[.212, .156, .124, 0, 0, 2.3], [.222, .16, .127, 0, 0, 2.3]], s * 30, s * 66, .020, { skew: .025, nv: 6 }), M.amberDim);
        add(chest, shell([[.05, .116, .092], [.13, .128, .10], [.20, .146, .112]], s * 64, s * 114, .011), M.bark);
        add(chest, shell([[.14, .130, .102, 0, 0, 2.3], [.26, .160, .120, 0, 0, 2.3], [.35, .152, .112, 0, 0, 2.3], [.41, .112, .088, 0, 0, 2.3]], s * 94, s * 176, .016), M.moss);
      }
      // Brustbein mit Herzschlag-Kristall (Taktkern)
      add(chest, shell([[.17, .13, .108, 0, 0, 2.3], [.26, .16, .128, 0, 0, 2.3], [.34, .158, .124, 0, 0, 2.3], [.40, .118, .096, 0, 0, 2.3]], -8.5, 8.5, .018), M.bark);
      add(chest, loft([[.0, .006, .006, 0, 0, 2], [.03, .022, .014, 0, 0, 2], [.058, .030, .018, 0, 0, 2], [.09, .022, .014, 0, 0, 2], [.118, .004, .004, 0, 0, 2]], { seg: 8 }), M.amberGlow, [0, .222, .150], [-.07, 0, 0]);
      for (const s of [-1, 1]) add(chest, shell([[.214, .156, .124, 0, 0, 2.3], [.245, .16, .127, 0, 0, 2.3], [.29, .158, .125, 0, 0, 2.3], [.325, .15, .12, 0, 0, 2.3]], s > 0 ? 8.5 : -15, s > 0 ? 15 : -8.5, .021, { tipB: .01, tipT: .01 }), M.leaf);
      sigil(chest, .026, [.072, .305, .148], [-.05, .42, 0]);
      // Korallenschal um den Hals + wehendes Schalende
      add(torso, shell([[.415, .108, .096, 0, .008, 2.2], [.465, .10, .094, 0, .008, 2.2], [.512, .094, .094, 0, .004, 2.2]], -180, 180, .024, { nu: 36 }), M.amberCloth);
      add(torso, shell([[.428, .118, .108, 0, .006, 2.2], [.47, .11, .104, 0, .006, 2.2]], -60, 60, .014, { nv: 6, tipB: .01, tipT: -.01 }), M.amber);
      clothStrip(torso, [[-.27, .05, .014, .075, .118], [-.12, .056, .016, .07, .124], [.0, .06, .02, .064, .108], [.04, .056, .024, .06, .10]], 0, 180, M.amberCloth, { tipB: .035, ripple: .09, nu: 16, nv: 20 });
      /* ---- Kapuze: hoher Kragen, Kapuze liegt hinter dem Helm ---- */
      const hoodS = [[.385, .146, .124, 0, -.012, 2.2], [.47, .152, .142, 0, -.034, 2.1], [.56, .158, .162, 0, -.056, 2.0], [.65, .152, .164, 0, -.07, 2.0], [.73, .122, .134, 0, -.1, 2.0], [.795, .068, .08, 0, -.142, 2.0], [.835, .016, .024, 0, -.19, 2.0]];
      add(torso, shell(hoodS, 54, 306, .018, { tipT: .05, nu: 38, nv: 24 }), M.cloth);
      add(torso, shell([[.385, .134, .114, 0, -.008, 2.2], [.47, .14, .132, 0, -.03, 2.1], [.56, .146, .152, 0, -.052, 2.0], [.65, .14, .154, 0, -.066, 2.0], [.725, .112, .124, 0, -.096, 2.0], [.785, .06, .072, 0, -.136, 2.0], [.82, .012, .02, 0, -.18, 2.0]], 60, 300, .014, { tipT: .04, nu: 34, nv: 20 }), M.amberCloth);
      { const S = sampler(hoodS), rim = [], rim2 = []; for (let i = 0; i <= 10; i++) { const c = S(.02 + .96 * i / 10); const a = pt(c, 55 * D, .022); rim.push(a); const b = pt(c, -55 * D, .022); rim2.push(b); }
        add(torso, tube(rim, .012, 22), M.amberCloth); add(torso, tube(rim2, .012, 22), M.amberCloth);
        const a0 = rim[rim.length - 1], b0 = rim2[rim2.length - 1]; add(torso, tube([a0, [(a0[0] + b0[0]) / 2, a0[1] + .012, Math.min(a0[2], b0[2]) - .02], b0], .012, 10), M.amberCloth); }
      add(torso, loft([[-.026, .022, .022], [0, .03, .03], [.02, .022, .022]], { sub: 2 }).rotateX(Math.PI / 2), M.amberGlow, [0, .46, .112]);

      /* ---- Flügelpack am Rücken + vier Mottenflügel (Membran, Chitin-Vorderkante, leuchtende Adern) ---- */
      add(torso, loft([[.15, .04, .028, 0, -.118, 3], [.19, .07, .042, 0, -.128, 3], [.30, .082, .05, 0, -.134, 3], [.38, .068, .044, 0, -.128, 3], [.42, .03, .022, 0, -.118, 3]], { seg: 36 }), M.bark);
      add(torso, shell([[.16, .07, .042, 0, -.126, 3], [.27, .086, .054, 0, -.138, 3], [.39, .07, .046, 0, -.13, 3]], 128, 232, .012, { tipB: .025 }), M.moss);
      for (const y of [.215, .258, .301]) add(torso, shell([[y, .076, .047, 0, -.13, 3], [y + .017, .078, .048, 0, -.131, 3]], 152, 208, .013, { nv: 5 }), M.amberDim);
      const wings = [];
      function buildWing(side, upper) {
        const L = upper ? .72 : .48, W = upper ? .25 : .18, sweep = upper ? .16 : -.10, curve = upper ? .12 : .08;
        const w = grp(torso, side * (upper ? .072 : .06), upper ? .36 : .225, upper ? -.152 : -.168);
        const prof = u => Math.pow(Math.sin(Math.PI * Math.pow(Math.max(u, .0001), .74)), .78);
        const P = (u, v) => { const pr = prof(u), h = v < 0 ? .72 : 1; return [side * (L * u - .05 * u * u * (upper ? 1 : .6) + (v < 0 ? .05 * u * u : 0)), sweep * u + W * pr * h * v, -curve * u * u - .06 * u * (1 - v * v)]; };
        const nu = 16, nv = 9;
        const mem = add(w, grid((i, j) => P(i / (nu - 1), j / (nv - 1) * 2 - 1), nu, nv, (i, j) => [i / (nu - 1), j / (nv - 1)]), M.wing); mem.castShadow = false; mem.receiveShadow = false;
        const edge = []; for (let i = 0; i <= 7; i++) { const u = .02 + .975 * i / 7, p = P(u, .985); edge.push([p[0], p[1], p[2] - .006]); }
        add(w, tube(edge, upper ? .0095 : .0075, 20), M.moss);
        for (const [ve, mat, r] of [[.42, M.amberDim, .0056], [.06, M.amberDim, .0052], [-.34, M.amberDim, .0052], [-.72, M.moss, .006], [-1.0, M.moss, .005]]) {
          const pts = []; for (let i = 0; i <= 7; i++) { const u = .05 + .93 * i / 7, p = P(u, ve * (.4 + .6 * i / 7)); pts.push([p[0], p[1], p[2] - .009]); }
          add(w, tube(pts, r, 20), mat);
        }
        const ep = P(.58, .30);
        add(w, new T.TorusGeometry(upper ? .036 : .024, upper ? .008 : .006, 6, 18), M.amber, [ep[0], ep[1], ep[2] + .012], [0, side * -.30, 0]);
        add(w, sph(upper ? .015 : .010, 10, 8), M.amberDim, [ep[0], ep[1], ep[2] + .014]);
        w.userData = { side: side, upper: upper }; wings.push(w); return w;
      }
      buildWing(1, true); buildWing(-1, true); buildWing(1, false); buildWing(-1, false);

      /* ---- Kopf: Fühlerhelm mit großen Facetten-Linsen, Atemmaske, Nackenkamm, zwei Fühlern ---- */
      add(head, loft([[-.03, .048, .053, 0, 0], [-.005, .076, .086, 0, .006], [.05, .09, .104, 0, .012, 2.2], [.12, .095, .108, 0, .008, 2.15], [.19, .088, .10, 0, 0, 2.1], [.235, .066, .08, 0, -.006], [.262, .03, .04, 0, -.01]], { seg: 40, sub: 7 }), M.rubber);
      add(head, shell([[.0, .092, .106, 0, .008, 2.2], [.06, .096, .11, 0, .008, 2.2], [.12, .099, .112, 0, .004, 2.15], [.18, .092, .105, 0, 0, 2.1]], 66, 294, .013, { tipB: .025 }), M.leaf);
      const crownK = [[.155, .099, .112, 0, .004, 2.15], [.19, .093, .105, 0, 0, 2.1], [.225, .078, .09, 0, -.004, 2.05], [.252, .052, .062, 0, -.01], [.274, .018, .024, 0, -.014]];
      add(head, shell(crownK, -180, 180, .014, { nu: 40 }), M.leaf);
      add(head, shell([[.158, .102, .115, 0, .004, 2.15], [.20, .096, .109, 0, 0, 2.1], [.25, .058, .068, 0, -.01], [.276, .016, .022, 0, -.014]], -6, 6, .017, { nu: 6 }), M.amber);
      for (const s of [-1, 1]) {
        // Facetten-Linse mit Chitin-Fassung
        const lz = grp(head, s * .049, .012, .078); lz.rotation.y = s * .30;
        add(lz, new T.TorusGeometry(.047, .009, 8, 26), M.leaf, [0, 0, .018], [0, 0, 0], [1, 1.22, 1]);
        add(lz, sph(.045, 20, 16), M.lens, [0, 0, -.004], [0, 0, 0], [1, 1.2, .55]);
        add(lz, new T.TorusGeometry(.026, .004, 6, 20), M.amberDim, [0, 0, .026], [0, 0, 0], [1, 1.15, 1]);
        // Brauenplatte
        add(head, shell([[.045, .096, .110, 0, .008, 2.15], [.075, .099, .112, 0, .006, 2.15], [.105, .098, .111, 0, .006, 2.15]], s * 6, s * 58, .014, { skew: .022 }), M.leaf);
        // Schläfenscheibe mit Mint-Punkt
        add(head, loft([[-.012, .03, .03], [0, .032, .032], [.011, .022, .022], [.015, .01, .01]]), M.bark, [s * .102, .085, -.012], [0, 0, -s * Math.PI / 2]);
        add(head, loft([[-.004, .016, .016], [0, .018, .018], [.005, .011, .011]], { seg: 14 }), M.amberGlow, [s * .116, .085, -.012], [0, 0, -s * Math.PI / 2]);
        add(head, shell([[0, .084, .10, 0, .012], [.011, .088, .104, 0, .012]], s * 16, s * 44, .018, { nv: 5 }), M.moss);
        // Fühler: geschwungener Schaft, Chitin-Keule, Mint-Spitze
        add(head, tube([[s * .04, .10, .062], [s * .072, .19, .05], [s * .116, .275, -.012], [s * .146, .325, -.105], [s * .152, .345, -.175]], .0075, 22), M.bark);
        add(head, loft([[-.034, .008, .008], [-.02, .018, .018], [0, .024, .024], [.02, .018, .018], [.034, .008, .008]], { seg: 10 }), M.leaf, [s * .143, .327, -.112], [.52, 0, -s * .30]);
        add(head, sph(.016, 12, 10), M.amberGlow, [s * .152, .35, -.182]);
      }
      add(head, shell([[-.04, .06, .075, 0, .01], [-.015, .08, .096, 0, .018, 2.3], [.02, .088, .104, 0, .014, 2.2]], -26, 26, .016, { tipB: .025 }), M.leaf);
      add(head, shell([[-.028, .07, .086, 0, .014], [-.014, .084, .098, 0, .018, 2.3]], -12, 12, .019, { nv: 5 }), M.bark);
      for (const s of [-1, 1]) add(head, new T.BoxGeometry(.012, .02, .012), M.amberGlow, [s * .02, -.014, .10], [.12, 0, s * .12]);
      // Kamm: kurze, nach hinten gezogene Blattklinge in Koralle
      add(head, side(extr(spl([[.09, .15], [.05, .212], [.0, .242], [-.08, .236], [-.165, .198], [-.175, .182], [-.10, .19], [-.07, .16], [-.065, .11], [.0, .16]]), .018, .005)), M.amber);
      add(head, side(extr(spl([[.04, .212], [.0, .232], [-.08, .226], [-.14, .198], [-.08, .212], [.0, .214]]), .022, .003)), M.amberDim);

      /* ---- Schultern (klein und leicht: Chitin-Kuppel, Koralle-Kante, Sigil) ---- */
      const shL = V(.195, .355, 0), shR = V(-.195, .355, 0);
      const dome = (k, x = 0) => [[-.085 * k, .085 * k, .09 * k, x], [-.035 * k, .096 * k, .10 * k, x], [.02 * k, .092 * k, .097 * k, x], [.06 * k, .068 * k, .076 * k, x], [.085 * k, .022 * k, .026 * k, x]];
      const padL = grp(torso, .203, .365, 0), padR = grp(torso, -.20, .36, 0);
      padL.rotation.z = .15; padR.rotation.z = -.11;
      add(padL, shell([[-.18, .092, .099], [-.11, .106, .108], [-.05, .098, .102]], 28, 152, .012, { tipB: .04 }), M.bark);
      add(padL, shell(dome(1.0), -38, 218, .019, { tipB: .02, nu: 32 }), M.leaf);
      add(padL, shell([[.05, .094, .102], [.11, .112, .114], [.175, .145, .126]], 38, 142, .013, { tipT: .045 }), M.moss);
      add(padL, shell([[.076, .106, .112], [.09, .112, .117]], 48, 132, .009, { nv: 5 }), M.amberGlow);
      sigil(padL, .036, [.134, -.028, 0], [0, Math.PI / 2, 0]);
      add(padR, shell(dome(.86), -218, 38, .016, { tipB: .02, nu: 32 }), M.leaf);
      add(padR, shell([[-.13, .09, .094], [-.05, .10, .104]], -150, -30, .011, { tipB: .025 }), M.bark);
      add(padR, shell([[-.04, .108, .114], [-.028, .109, .115]], -140, -40, .009, { nv: 5, tipB: .018, tipT: -.018 }), M.amber);
      add(padR, shell([[.045, .086, .094], [.105, .104, .108]], -138, -42, .012, { tipT: .035 }), M.moss);

      /* ---- Arme (Zwei-Knochen-IK) ---- */
      const A1 = .27, A2 = .255, L1 = .405, L2 = .405;
      function arm(s) { const u = grp(torso), l = grp(u, 0, -A1, 0);
        add(u, loft([[.065, .016, .016], [.05, .046, .046], [0, .058, .06], [-.08, .05, .054], [-.18, .043, .046], [-.25, .04, .042], [-.29, .032, .032], [-.31, .01, .01]], { fold: [.03, 75] }), M.cloth);
        add(u, shell([[-.20, .046, .05], [-.15, .052, .056], [-.09, .058, .064]], -85, 85, .012, { tipB: .02 }), M.leaf);
        add(u, shell([[-.172, .05, .054], [-.158, .052, .056]], -70, 70, .015, { nv: 5 }), M.amber);
        add(l, loft([[.04, .01, .01], [.028, .03, .03], [-.01, .042, .043], [-.07, .045, .047], [-.16, .038, .04], [-.235, .03, .032], [-.265, .025, .027]], { fold: [.02, 80] }), M.cloth);
        add(l, shell([[-.048, .043, .048], [.0, .046, .052], [.045, .034, .038]], -75, 75, .013, { tipB: .014, tipT: .01 }), M.bark);
        add(l, shell([[-.225, .036, .038, 0, 0, 2.4], [-.13, .046, .048, 0, 0, 2.4], [-.05, .052, .054, 0, 0, 2.4]], -180, 180, .012, { nu: 30 }), s > 0 ? M.leaf : M.moss);
        add(l, shell([[-.20, .05, .053, 0, 0, 2.4], [-.08, .062, .065, 0, 0, 2.4]], -34, 34, .012, { tipT: .018, tipB: .01 }), s > 0 ? M.amber : M.leaf);
        add(l, shell([[-.185, .06, .064, 0, 0, 2.4], [-.105, .07, .073, 0, 0, 2.4]], -5, 5, .008, { nu: 6 }), M.amberGlow);
        add(l, shell([[-.252, .036, .038], [-.222, .04, .042]], -180, 180, .012, { nu: 28, nv: 6 }), M.amber);
        return { u, l }; }
      const armL = arm(1), armR = arm(-1);

      /* ---- Beine (Zwei-Knochen-IK, Füße stehen auf dem Boden) ---- */
      function leg(s) { const u = grp(hips, s * .085, -.03, 0), l = grp(u, 0, -L1, 0), f = grp(fig);
        add(u, loft([[.045, .036, .04], [.02, .068, .076], [-.055, .08, .09], [-.16, .074, .082], [-.30, .058, .064], [-.415, .048, .054], [-.465, .038, .042], [-.49, .012, .012]], { fold: [.026, 55] }), M.cloth);
        add(u, shell([[-.345, .06, .068, 0, 0, 2.3], [-.23, .076, .085, 0, 0, 2.3], [-.105, .085, .095, 0, 0, 2.3]], s * 24 - 70, s * 24 + 70, .015, { tipB: .028, tipT: .02 }), M.leaf);
        add(u, shell([[-.285, .082, .09, 0, 0, 2.3], [-.165, .094, .104, 0, 0, 2.3]], s * 24 - 20, s * 24 + 20, .009, { tipB: .028, tipT: .02 }), M.amber);
        for (const y of [-.34, -.15]) { const c = sampler([[-.39, .052, .058], [-.09, .08, .09]])((y + .39) / .30); add(u, shell([[y - .011, c[1], c[2]], [y + .011, c[1], c[2]]], -180, 180, .006, { nu: 32, nv: 4 }), M.rubber); }
        add(l, loft([[.045, .012, .012], [.028, .04, .04], [-.02, .052, .055], [-.10, .058, .063, 0, -.01], [-.2, .054, .06, 0, -.012], [-.31, .042, .045], [-.415, .037, .04], [-.46, .026, .026]]), M.cloth);
        add(l, shell([[-.07, .056, .06], [0, .062, .068], [.07, .05, .06]], -64, 64, .017, { tipB: .028, tipT: .022 }), M.amber);
        add(l, shell([[-.03, .064, .072], [.028, .062, .072]], -20, 20, .012, { tipB: .018, tipT: .018 }), M.leaf);
        add(l, shell([[-.41, .046, .05, 0, .004, 2.4], [-.30, .052, .057, 0, .004, 2.4], [-.17, .062, .07, 0, 0, 2.4], [-.07, .06, .068, 0, 0, 2.4]], -92, 92, .015, { tipT: .03, tipB: -.015 }), M.leaf);
        add(l, shell([[-.35, .056, .068, 0, .004, 2.4], [-.14, .068, .083, 0, .002, 2.4]], -6, 6, .009, { nu: 6 }), M.amberGlow);
        add(l, shell([[-.39, .048, .051, 0, -.002], [-.27, .054, .059, 0, -.006], [-.13, .064, .07, 0, -.01]], 104, 256, .011, { tipT: .028 }), M.moss);
        add(l, shell([[-.42, .048, .052], [-.38, .052, .056]], -180, 180, .013, { nu: 30, nv: 6 }), M.amber);
        const F = (k = 0) => [[-.095, .028 + k, .028 + k, 0, -.024, 2.6], [-.08, .042 + k, .044 + k, 0, -.04, 2.8], [-.02, .048 + k, .06 + k, 0, -.059, 2.8], [.05, .05 + k, .05 + k, 0, -.049, 2.8], [.12, .052 + k, .037 + k, 0, -.036, 2.8], [.175, .044 + k, .026 + k, 0, -.024, 2.6], [.215, .02 + k, .012 + k, 0, -.01, 2.4]];
        add(f, loft(F(), { seg: 36 }).rotateX(Math.PI / 2), M.rubber);
        add(f, shell(F(.002).slice(4), 98, 262, .011, { tipB: .028 }).rotateX(Math.PI / 2), M.leaf);
        add(f, shell(F(.002).slice(2, 5), 108, 252, .009, { tipT: .01 }).rotateX(Math.PI / 2), M.bark);
        add(f, shell(F(.002).slice(0, 3), 96, 264, .010).rotateX(Math.PI / 2), M.amber);
        add(f, loft([[.04, .045, .05], [.09, .043, .048], [.135, .04, .044], [.155, .026, .026]]), M.cloth);
        add(f, extr(spl([[-.035, -.09], [-.045, -.01], [-.05, .10], [-.036, .17], [0, .195], [.036, .17], [.05, .10], [.045, -.01], [.035, -.09], [0, -.10]]), .026, .005).rotateX(Math.PI / 2), M.moss, [0, .012, 0]);
        return { u, l, f }; }
      const legL = leg(1), legR = leg(-1);

      /* ---- Waffe: Flattersinn (Handimpuls-Geber, Lauf = +Z): Taktspule, Impulsring, Taktkristall ---- */
      const gun = grp(torso);
      let crystal, muzzle;
      {
        add(gun, side(extr(poly([[-.105, .005], [-.095, .062], [-.045, .088], [.075, .088], [.135, .066], [.15, .022], [.10, -.022], [.02, -.028], [-.06, -.022]]), .052, .008)), M.bark);
        for (const s of [-1, 1]) {
          add(gun, side(extr(poly([[-.075, .025], [-.062, .072], [.03, .078], [.105, .062], [.12, .036], [.07, .024], [-.01, .02]]), .010, .004)), s > 0 ? M.leaf : M.moss, [s * .028, 0, 0]);
          add(gun, side(extr(poly([[-.05, .060], [-.01, .064], [.07, .054], [.07, .046], [-.01, .055], [-.05, .052]]), .014, .002)), M.amberGlow, [s * .030, 0, 0]);
          add(gun, new T.CylinderGeometry(.009, .009, .010, 10), M.bronze, [s * .033, .04, .085], [0, 0, Math.PI / 2]);
        }
        sigil(gun, .022, [.034, .024, -.032], [0, Math.PI / 2, 0]);
        // Lauf mit Kühlrippen
        add(gun, loft([[.14, .042, .042, 0, 0, 2.6], [.155, .05, .05, 0, 0, 2.6], [.175, .042, .042, 0, 0, 2.6], [.19, .044, .044, 0, 0, 2.6], [.205, .036, .036, 0, 0, 2.6], [.22, .036, .036, 0, 0, 2.6], [.235, .044, .044, 0, 0, 2.6], [.25, .04, .04, 0, 0, 2.6], [.30, .04, .04, 0, 0, 2.6]], { seg: 24, sub: 2 }).rotateX(Math.PI / 2), M.bark);
        for (const z of [.193, .22, .247]) add(gun, new T.TorusGeometry(.038, .007, 6, 20), M.leaf, [0, 0, z]);
        // Taktspule: großer Impulsring + Außenring + drei Klammern
        add(gun, new T.TorusGeometry(.056, .011, 10, 30), M.amberGlow, [0, 0, .318]);
        add(gun, new T.TorusGeometry(.074, .007, 8, 30), M.leaf, [0, 0, .318]);
        for (let i = 0; i < 3; i++) { const a = (i * 120 + 30) * D; add(gun, new T.BoxGeometry(.016, .046, .018), M.moss, [Math.cos(a) * .066, Math.sin(a) * .066, .318], [0, 0, a - Math.PI / 2]); }
        add(gun, loft([[-.012, .03, .03], [.0, .024, .024], [.02, .008, .008]], { seg: 18 }).rotateX(Math.PI / 2), M.amberGlow, [0, 0, .30]);
        // Taktkristall auf dem Gehäuse (dreht sich mit dem Herzschlag)
        crystal = grp(gun, 0, .112, .025);
        const cg = new T.OctahedronGeometry(.030, 0); cg.scale(.8, 1.5, .8); add(crystal, cg, M.amberGlow);
        for (const s of [-1, 1]) add(gun, side(extr(poly([[-.02, .086], [-.012, .112], [.03, .118], [.06, .096], [.04, .084]]), .014, .004)), M.leaf, [s * .018, 0, 0]);
        add(gun, side(extr(poly([[-.10, .086], [-.092, .112], [-.06, .112], [-.052, .086]]), .018, .003)), M.moss);
        add(gun, side(extr(poly([[.10, .086], [.105, .112], [.125, .112], [.13, .086]]), .016, .003)), M.leaf);
        add(gun, sph(.007, 10, 8), M.amberGlow, [0, .116, .13]);
        // Griff, Abzugsbügel, Energiezelle, Kabel
        add(gun, loft([[-.115, .016, .024, 0, -.030, 3], [-.10, .02, .03, 0, -.024, 3], [-.03, .018, .026, 0, -.006, 3], [.02, .02, .03, 0, 0, 3]]), M.rubber);
        add(gun, loft([[-.13, .014, .02, 0, -.03], [-.118, .022, .03, 0, -.026], [-.108, .02, .028, 0, -.022]], { sub: 2 }), M.amber);
        add(gun, side(new T.TubeGeometry(new T.CatmullRomCurve3([V(.03, .0, 0), V(.045, -.05, 0), V(.085, -.05, 0), V(.105, -.008, 0)]), 18, .0055, 8)), M.moss);
        add(gun, side(extr(poly([[.03, .004], [.04, .03], [.10, .03], [.11, .004]]), .04, .004)), M.bark);
        add(gun, side(extr(poly([[.048, .008], [.092, .008], [.092, .024], [.048, .024]]), .044, .002)), M.amberDim);
        add(gun, tube([[0, -.02, -.09], [-.01, -.05, -.12], [0, -.06, -.18], [0, -.02, -.22]], .011, 16), M.rubber);
        muzzle = grp(gun, 0, 0, .36);   // Mündung (Lauf = +Z)
        // Hände (Finger um Achse Y); rechte Hand am Griff, linke Hand frei am Torso (stützt in der Kampfpose)
        function hand(s, par) { const h = Object.assign(grp(par || gun), { name: 'hand' }), R = .034;
          add(h, loft([[-.115, .02, .022], [-.10, .027, .029], [-.07, .028, .036, -s * .004, 0, 2.5], [-.042, .024, .045, -s * .01, 0, 2.8], [-.022, .016, .04, -s * .014, 0, 2.6]]).rotateX(Math.PI / 2), M.rubber);
          for (let i = 0; i < 4; i++) { const y = .03 - i * .0215, p = []; for (let a = 188; a <= [402, 412, 406, 390][i]; a += 22) p.push([Math.sin(a * D) * (R + (a < 215 ? .003 : 0)) * s, y - (a - 188) * .00001, Math.cos(a * D) * R]);
            add(h, tube(p, .0118, 30), M.cloth); const e = p[p.length - 1]; add(h, new T.SphereGeometry(.0118, 12, 8), M.cloth, e);
            add(h, loft([[-.0095, .006, .007], [0, .009, .012], [.0095, .006, .007]], { seg: 14 }), i % 2 ? M.moss : M.leaf, [-s * (R + .008), y, -.004]); }
          const q = []; for (let a = 176; a >= 48; a -= 16) q.push([Math.sin(a * D) * R * s, .024 + (176 - a) * .00014, Math.cos(a * D) * R]); add(h, tube(q, .013, 24), M.cloth); add(h, new T.SphereGeometry(.013, 12, 8), M.cloth, q[q.length - 1]);
          add(h, loft([[-.09, .014, .022, -s * .018, 0, 3], [-.06, .016, .032, -s * .02, 0, 3], [-.034, .013, .034, -s * .024, 0, 3]]).rotateX(Math.PI / 2), M.amber);
          return h; }
        var hR = hand(1); hR.position.set(0, -.048, -.008); hR.rotation.x = .12; hR.updateMatrix();
        var wR = V(0, 0, -.10).applyMatrix4(hR.matrix);
        var handL = hand(-1, torso);
      }
      // Linke Hand: Ruhepose (hängt neben der Hüfte) -> Kampfpose (stützt unter dem Gehäuse)
      const qL0 = new T.Quaternion().setFromRotationMatrix(new T.Matrix4().makeBasis(V(0, 0, -1), V(-1, 0, 0), V(0, 1, 0)));
      const qL1 = new T.Quaternion().setFromRotationMatrix(new T.Matrix4().makeBasis(V(-.8, -.6, 0), V(0, 0, 1), V(-.6, .8, 0)));
      const L0 = V(.25, .01, .07), L1off = V(0, -.05, .04), _wL0 = V(), _wL1 = V(), _gl = V();

      /* ---------- Zwei-Knochen-IK (Arme + Beine) ---------- */
      const mB = new T.Matrix4(), qU = new T.Quaternion(), qL = new T.Quaternion();
      function ik(o, root, target, pole, a, b) { const d = target.clone().sub(root), len = Math.min(Math.max(d.length(), Math.abs(a - b) + .02), a + b - .0015); d.normalize();
        if (!(len > 0) || !isFinite(d.x + d.y + d.z)) return;
        let p = pole.clone().addScaledVector(d, -pole.dot(d));
        if (p.lengthSq() < 1e-6) { p = V(1, 0, 0).addScaledVector(d, -d.x); if (p.lengthSq() < 1e-6) p = V(0, 0, 1).addScaledVector(d, -d.z); }
        p.normalize(); const c = (a * a + len * len - b * b) / (2 * len), h = Math.sqrt(Math.max(0, a * a - c * c));
        const el = d.clone().multiplyScalar(c).addScaledVector(p, h), X = p.clone().cross(d); if (X.lengthSq() < 1e-8) X.set(1, 0, 0).cross(d); X.normalize();
        const Y = el.clone().normalize().negate(); qU.setFromRotationMatrix(mB.makeBasis(X, Y, X.clone().cross(Y)));
        Y.copy(d).multiplyScalar(len).sub(el).normalize().negate(); qL.setFromRotationMatrix(mB.makeBasis(X, Y, X.clone().cross(Y)));
        o.u.position.copy(root); o.u.quaternion.copy(qU); o.l.quaternion.copy(qU).invert().multiply(qL); }

      /* ---------- Posen: tiefe Tragepose (P0) -> Zielpose (P1); Lauf wird weltseitig nach +Z gehalten ---------- */
      const P0 = { g: V(-.235, .02, .12) }, P1 = { g: V(-.15, .28, .31) };
      let k = 0, flutter = 0, spin = 0, kf = 0;
      const lerp = (a, b, kk) => a + (b - a) * kk, mix = (a, b, kk) => a + (b - a) * (kk === undefined ? k : kk), inv = new T.Matrix4(), _pq = new T.Quaternion(), _wq = new T.Quaternion(), _eu = new T.Euler(), _q1 = new T.Quaternion(), _tl = V();
      // Chicken-Tanz: Flügelhand-Ziel (torso-lokal) – Ellbogen seitlich raus, Hand flattert steil auf und ab
      const _zAxis = V(0, 0, 1), _gd = V(), _tR = V(), _tL = V();
      function wingTarget(s, sh, fl, o) { return o.set(s * (Math.abs(sh.x) + A1 * .34 + A1 * .16 * Math.max(0, fl)), sh.y + A1 * .18 + A1 * .85 * fl, .10 + A1 * .12); }
      const LOCO = window.NULLSPUR_LOCO; let mv = null; // Laufbewegung (Models/js/locomotion.js)
      function foot(L, s, x0, z0, r0, x1, z1, r1, walk, g, air) {
        const ph = g + (s > 0 ? 0 : Math.PI);
        const strideZ = .17 * Math.sin(ph) * walk, strideY = .10 * Math.max(0, Math.cos(ph)) * walk + .16 * air;
        L.f.position.set(mix(x0, x1, kf), strideY, mix(z0, z1, kf) + strideZ + .05 * air);
        L.f.rotation.y = mix(r0, r1, kf); L.f.rotation.x = -.14 * Math.max(0, Math.cos(ph)) * walk - .30 * air;
        if (mv) LOCO.foot(L.f, s, mv);
        const an = V(0, .10, 0).applyQuaternion(L.f.quaternion).add(L.f.position).applyMatrix4(inv);
        const pole = V(Math.sin(L.f.rotation.y), 0, Math.cos(L.f.rotation.y)).applyQuaternion(hips.quaternion.clone().invert());
        ik(L, V(s * .085, -.03, 0), an, pole, L1, L2);
      }

      function update(dt, t, st) {
        mv = LOCO && st.move ? st.move : null;
        k += (st.ready - k) * (1 - Math.exp(-dt * (st.ready > k ? 24 : 7))); if (Math.abs(st.ready - k) < .0005) k = st.ready; if (st.snap) k = st.ready;
        const rec = st.recoil, air = st.air; let walk = st.walk, g = st.gait;
        // Chicken-Tanz (st.dance 0..1): Füße bleiben fest auf dem Boden (kein Schrittgang), stattdessen
        // wackelt die Hüfte seitlich, die Knie wippen im Takt, Arme/Flügel flattern seitlich angewinkelt
        // steil auf und ab und der Kopf nickt mit. Ohne st.dance (0/undefined) bleibt alles wie zuvor.
        const dn = Math.max(0, Math.min(1, st.dance || 0)), dg = t * 5.25;
        const dS = Math.sin(dg) * dn, d2 = Math.sin(dg * 2) * dn;   // dS: Hüftschwung, d2: Wippen/Nicken/Flügelschlag
        if (dn > 0) walk *= 1 - dn;                                  // Tanz: Beine stehen still, keine Tanzschritte
        if (dn <= 0) { kf += (k - kf) * (1 - Math.exp(-dt * 7)); if (Math.abs(k - kf) < .0005) kf = k; } // Fußstellung nachführen – beim Tanzen eingefroren
        const dir = st.dir < 0 ? -1 : 1; // +1 vorwärts, -1 rückwärts (Gangphase läuft dann rückwärts)
        const br = Math.sin(t * 1.9), sw = Math.sin(t * .6), calm = 1 - k * .75;
        hips.position.set(sw * .026 * calm + Math.sin(g) * .012 * walk + dS * .085, mix(.885, .825) + br * .002 - Math.abs(sw) * .006 * calm - Math.abs(Math.cos(g)) * .024 * walk - .12 * st.crouch - .075 * st.land - .02 * air + dn * (-.042 + .05 * Math.abs(Math.cos(dg))), mix(0, -.015) - rec * .022 + dS * .02);
        hips.rotation.set(mix(0, .05) + .05 * walk * dir + dn * .06, mix(-.05, -.24) + sw * .03 * calm + Math.sin(g) * .06 * walk + dS * .42, sw * .03 * calm + Math.sin(g) * .035 * walk + dS * .20);
        torso.rotation.set(mix(.02, .09) + br * .008 - rec * .035 + .06 * walk * dir + .10 * st.crouch + .05 * air + dn * .03 + d2 * .04, mix(.03, -.24) - sw * .03 * calm - Math.sin(g) * .09 * walk - dS * .5, -sw * .035 * calm - dS * .24);
        chest.scale.set(1 + br * .006, 1 + br * .003, 1 + br * .012);
        head.rotation.set(mix(.02, -.05) - br * .006 + .03 * walk * dir + .04 * st.crouch + dn * .05 + d2 * .17, mix(Math.sin(t * .37) * .22, .38) + dS * .20, mix(0, -.06) - dS * .14);
        if (mv) LOCO.body(mv, k, hips, torso, head);
        padL.position.y = .365 + br * .004; padR.position.y = .36 + br * .004;
        // Waffe: Pose weich mischen, Lauf pro Frame waagerecht nach +Z (Welt) ausrichten
        gun.position.lerpVectors(P0.g, P1.g, k); if (mv) LOCO.gun(gun.position, mv, k);
        gun.position.x += Math.sin(g) * .010 * walk + k * .02 + dS * .09;
        gun.position.y += br * .004 * calm + Math.sin(g * 2) * .007 * walk - st.crouch * .02 + d2 * .11;
        gun.position.z += mix(0, .012, k) - rec * .05 + .05 * dir * walk - .03 * st.crouch + .02 * air + dn * .02;
        torso.updateWorldMatrix(true, false);
        torso.getWorldQuaternion(_pq);
        _eu.set(-rec * .16 + mix(.06, -.012, k) + Math.sin(t * 1.9) * .006 * calm + .06 * st.crouch - .05 * air - d2 * .2, mix(-.06, .015, k) + Math.sin(t * .8) * .012 * calm + dS * .3, mix(.07, 0, k) + sw * .03 * calm + Math.sin(g) * .04 * walk + dS * .5);
        _wq.setFromEuler(_eu); if (st.aim) _wq.premultiply(st.aim);
        gun.quaternion.copy(_pq.invert().multiply(_wq));
        if (dn > 0) {
          // Chicken-Tanz: Flügel-Arme – rechte Hand schwingt die Waffe als Flügelspitze steil auf und ab,
          // linke Hand flattert frei mit; beide Ellbogen stehen seitlich ab.
          const flR = Math.sin(dg * 2), flL = Math.sin(dg * 2 + .3);
          wingTarget(-1, shR, flR, _tR); wingTarget(1, shL, flL, _tL);
          ik(armR, shR, _tR, V(-1, .35, -.15), A1, A2);
          gun.quaternion.setFromUnitVectors(_zAxis, _gd.set(-.72, .38 + .9 * flR, .42).normalize());
          gun.position.copy(_tR).sub(_tl.copy(wR).applyQuaternion(gun.quaternion));
          handL.quaternion.setFromUnitVectors(_zAxis, _gd.set(.72, .38 + .9 * flL, .42).normalize());
          handL.position.copy(_tL).add(_tl.set(0, 0, .10).applyQuaternion(handL.quaternion));
          _wL1.copy(_tL);
          ik(armL, shL, _wL1, V(1, .35, -.15), A1, A2);
        } else {
          // linke Hand: Ruhepose -> Stütze am Gehäuse
          _gl.copy(L1off).applyQuaternion(gun.quaternion).add(gun.position);
          handL.position.lerpVectors(L0, _gl, k);
          _q1.copy(gun.quaternion).multiply(qL1);
          handL.quaternion.copy(qL0).slerp(_q1, k);
          // Arme
          ik(armR, shR, wR.clone().applyQuaternion(gun.quaternion).add(gun.position), V(mix(-.80, -.72), mix(-.55, -.6), mix(-.70, -.38)), A1, A2);
          _wL1.copy(handL.position).add(_tl.set(0, 0, -.10).applyQuaternion(handL.quaternion));
          ik(armL, shL, _wL1, V(mix(.80, .52), mix(-.25, -.66), mix(-.70, -.25)), A1, A2);
        }
        hips.updateMatrix(); inv.copy(hips.matrix).invert();
        foot(legL, 1, .135, .04, .26, .13, .22, .06, walk, g, air); foot(legR, -1, -.135, -.03, -.34, -.15, -.22, -.70, walk, g, air);
        // Flügel: Flattern im Stand, kräftiger Schlag in der Luft, angelegt in der Hocke
        flutter += dt * (2.4 + 6.0 * air + 3.0 * walk + 16.0 * rec);
        const spread = (1 - .30 * st.crouch) * (1 + .12 * air);
        for (const w of wings) { const s = w.userData.side, up = w.userData.upper;
          const beat = Math.sin(flutter + (up ? 0 : .8));
          const dbeat = Math.sin(dg * 2 + (up ? 0 : .3)) * dn; // Chicken-Tanz: Mottenflügel flattern im Takt mit
          w.rotation.y = s * (lerp(.78, .60, k) * spread * (up ? 1 : .9) + .16 * beat * (.15 + air * 1.3) + .10 * k + .12 * dbeat);
          w.rotation.z = s * ((up ? .27 : -.15) + .40 * beat * (.12 + air * .95 + walk * .28 + rec * .4) + .10 * k + .58 * dbeat);
          w.rotation.x = (up ? -.05 : .05) + .06 * beat * air;
          w.scale.setScalar(up ? 1 : .94);
        }
        // Stoffbahnen (Kapuze bleibt, Schöße und Schal wehen)
        for (const c of cloths) { const p = c.g.attributes.position, b = c.b; for (let i = 0; i < p.count; i++) { const j = i * 3, q = Math.max(0, c.y0 - b[j + 1]) / c.len, w = Math.sin(t * 1.6 - q * 3.2 + c.ph + b[j] * 9) * .014 * q; p.array[j] = b[j] * (1 + .08 * q * k) + w * .6 - sw * .022 * q * calm; p.array[j + 2] = b[j + 2] + w - q * q * k * .12 + q * .05 * walk * dir + q * .10 * air; p.array[j + 1] = b[j + 1] + q * q * k * .05 + q * q * air * .12; } p.needsUpdate = true; c.g.computeVertexNormals(); }
        // Herzschlag-Doppelschlag für alle Mint-Akzente; Taktkristall dreht sich
        const hb = Math.pow(Math.max(0, Math.sin(t * 3.2)), 6) + .55 * Math.pow(Math.max(0, Math.sin(t * 3.2 - .85)), 6);
        M.amberGlow.emissiveIntensity = 1.55 + hb * .55 + k * .5 + rec * 3.4 + air * .3;
        M.amberDim.emissiveIntensity = .85 + hb * .35 + k * .35 + rec * 2.2;
        M.lens.emissiveIntensity = .75 + hb * .2 + k * .45 + rec * 1.6;
        M.wing.emissiveIntensity = .32 + .18 * k + .5 * air + rec * .8 + .08 * Math.sin(t * 2.2);
        spin += dt * (1.4 + k * 3.2 + rec * 22 + air * 5);
        crystal.rotation.y = spin;
      }

      return { height: 1.77, centerY: .93, muzzle: muzzle, update: update };
    }
  });
})();
