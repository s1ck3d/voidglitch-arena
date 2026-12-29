/* ODRA Vantil – Die Klangbrecherin
   Figur, Waffe "Nachhall" (Stimmgabel-Karabiner), IK und Klangstoß-Mechanik aus dem Beispiel
   "Examples/ODRA Vantil" übernommen und um Lauf-, Sprung- und Ausweichbewegung ergänzt.
   Klangstoß: Mündung gun-lokal (0,.048,.66) -> drei additive Torus-Ringe, 9,6 m in 0,75 s (×3 Tempo),
   Deckkraft (1-a)^1.5 (siehe js/effects.js, Typ "sonic"); Rückstoß rec = exp(-t*9).
   Flugtempo ×3: 99 m/s (vorher 33) bei gleicher Lebensdauer 1,0 s -> Reichweite 99 m (vorher 33 m). */
(function () {
  const GC = window.GC;
  GC.register({
    id: 'odra',
    name: 'ODRA Vantil',
    subtitle: 'Die Klangbrecherin',
    desc: 'Odra stimmte einst die Riesenglocken der Orbitalwerft Kaldmoor, bis ein falscher Ton die halbe Station zerriss. Heute trägt sie den gesprungenen Glockenreif auf dem Rücken und sucht in der Arena nach dem, der ihn anschlug.',
    weapon: 'Nachhall · Stimmgabel-Karabiner',
    accent: '#35f0c0',
    accent2: '#e39a68',
    shot: { name: 'Klangstoß', type: 'sonic', color: 0x7dffd6, sound: 'bell', cd: 0.60, life: 1.0, speed: 99, flash: 0.6 },

    build: function (T, parent) {
      const V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z), D = Math.PI / 180;

      /* ---------- Texturen ---------- */
      let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
      function tex(n, draw, rx = 1, ry = 1, color = false) { const c = document.createElement('canvas'); c.width = c.height = n; draw(c.getContext('2d'), n); const t = new T.CanvasTexture(c); t.wrapS = t.wrapT = T.RepeatWrapping; t.repeat.set(rx, ry); t.anisotropy = 8; if (color) t.colorSpace = T.SRGBColorSpace; return t; }
      const weave = tex(64, (g, n) => { for (let y = 0; y < n; y += 8) for (let x = 0; x < n; x += 8) { const a = ((x + y) / 8) % 2; g.fillStyle = a ? '#ccc' : '#555'; g.fillRect(x, y, 8, 8); g.fillStyle = a ? '#fff' : '#888'; a ? g.fillRect(x, y + 2, 8, 3) : g.fillRect(x + 2, y, 3, 8); } }, 14, 14);
      const wear = tex(512, (g, n) => { g.fillStyle = '#b4b4b4'; g.fillRect(0, 0, n, n); for (let i = 0; i < 900; i++) { const v = 140 + rnd() * 90 | 0; g.fillStyle = `rgba(${v},${v},${v},.25)`; g.beginPath(); g.arc(rnd() * n, rnd() * n, rnd() * 22, 0, 7); g.fill(); }
        for (let i = 0; i < 130; i++) { g.strokeStyle = `rgba(255,255,255,${rnd() * .5})`; g.lineWidth = rnd() * 1.4; const x = rnd() * n, y = rnd() * n; g.beginPath(); g.moveTo(x, y); g.lineTo(x + rnd() * 44 - 22, y + rnd() * 30 - 15); g.stroke(); } });

      /* ---------- Materialien ---------- */
      const DS = T.DoubleSide, std = o => new T.MeshStandardMaterial({ side: DS, ...o });
      const M = {
        ivory: new T.MeshPhysicalMaterial({ side: DS, color: 0xd9ccb0, roughness: .62, metalness: .05, roughnessMap: wear, clearcoat: .35, clearcoatRoughness: .35 }),
        plum: new T.MeshPhysicalMaterial({ side: DS, color: 0x57204a, roughness: .5, metalness: .35, roughnessMap: wear, clearcoat: .5, clearcoatRoughness: .25 }),
        copper: std({ color: 0xc4713f, roughness: .42, metalness: 1, roughnessMap: wear }),
        steel: std({ color: 0x4b505c, roughness: .5, metalness: .95, roughnessMap: wear }),
        suit: std({ color: 0x24222d, roughness: .92, bumpMap: weave, bumpScale: .7 }),
        cloth: std({ color: 0x6a2a50, roughness: .95, bumpMap: weave, bumpScale: .9 }),
        rubber: std({ color: 0x17161c, roughness: .8 }),
        visor: new T.MeshPhysicalMaterial({ side: DS, color: 0x0b0a12, roughness: .12, metalness: .4, clearcoat: 1 }),
        glow: std({ color: 0x0c2a22, emissive: 0x1fe6a4, emissiveIntensity: 1.9, roughness: .4 }),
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
      function loft(secs, { seg = 32, sub = 6, fold } = {}) { const S = sampler(secs), nv = (secs.length - 1) * sub + 1; return grid((i, j) => pt(S(j / (nv - 1)), Math.PI + i / seg * 2 * Math.PI, 0, fold), seg + 1, nv, (i, j) => [i / seg, j / (nv - 1)], true, true); }
      /* gewölbte Panzerplatte mit gerundeten Kanten; tipB/tipT ziehen die Mitte zur Spitze, bend biegt das Band */
      function shell(secs, a0, a1, th = .014, { tipB = 0, tipT = 0, bend = 0, skew = 0, nu = 22, nv = 16 } = {}) { const S = sampler(secs);
        const ax = (n, e) => { const r = [[0, 0], [0, .65], [e * .35, .93], [e, 1]]; for (let i = 1; i < n; i++) r.push([e + (1 - 2 * e) * i / n, 1]); r.push([1 - e, 1], [1 - e * .35, .93], [1, .65], [1, 0]); return r; };
        const y0 = S(0)[0], H = S(1)[0] - y0, W = Math.abs(a1 - a0) * D * S(.5)[1], U = ax(nu, Math.min(.2, th * .7 / W)), Q = ax(nv, Math.min(.2, th * .7 / H));
        return grid((i, j) => { const [u, ou] = U[i], [v, ov] = Q[j], c = S(v), q = pt(c, (a0 + (a1 - a0) * u) * D, th * Math.min(ou, ov)), k = 1 - Math.abs(2 * u - 1); q[1] += tipT * k * v - tipB * k * (1 - v) + bend * Math.sin(Math.PI * u) + skew * (u - .5); return q; }, U.length, Q.length, (i, j) => [U[i][0], Q[j][0]]); }
      function extr(shape, d, b = .004, seg = 24) { const g = new T.ExtrudeGeometry(shape, { depth: d - 2 * b, bevelEnabled: true, bevelThickness: b, bevelSize: b, bevelOffset: -b, bevelSegments: 2, curveSegments: seg }); g.translate(0, 0, -d / 2 + b); return g; }
      const side = g => g.rotateY(-Math.PI / 2);
      const poly = a => new T.Shape(a.map(p => new T.Vector2(...p)));
      const spl = a => new T.Shape(new T.SplineCurve([...a, a[0]].map(p => new T.Vector2(...p))).getPoints(a.length * 8).slice(0, -1));
      function arc(R, w, a0, a1, taper = 1, n = 56) { const o = [], q = []; for (let i = 0; i <= n; i++) { const u = i / n, a = (a0 + (a1 - a0) * u) * D, h = w * (1 - taper + taper * Math.sin(Math.PI * (.06 + .88 * u))); o.push([Math.cos(a) * (R + h), Math.sin(a) * (R + h)]); q.unshift([Math.cos(a) * (R - h), Math.sin(a) * (R - h)]); } return poly([...o, ...q]); }
      const tube = (a, r, n = 28) => new T.TubeGeometry(new T.CatmullRomCurve3(a.map(p => V(...p))), n, r, 10);
      function add(par, g, m, p, r, s) { const o = new T.Mesh(g, m); if (p) o.position.set(...p); if (r) o.rotation.set(...r); if (s) o.scale.set(...s); o.castShadow = o.receiveShadow = m !== M.glow; par.add(o); return o; }
      const grp = (par, x = 0, y = 0, z = 0) => { const g = new T.Group(); g.position.set(x, y, z); par.add(g); return g; };
      /* Emblem: gesprungener Ring, durch den ein Schlag fällt */
      function emblem(par, m, s, p, r) { const g = grp(par, ...p); g.rotation.set(...r); g.scale.setScalar(s);
        add(g, extr(arc(1, .2, 75, 380, .75), .24, .05), m); add(g, extr(poly([[.78, 1.22], [1.16, .94], [.52, .36], [.70, .14], [-.38, -.62], [.12, .10], [-.10, .32]]), .24, .05), m); return g; }

      /* ---------- Figur (Ursprung auf dem Boden, Schwerkraft/Springen/Ausweichen übernimmt die Laufzeit) ---------- */
      const fig = grp(parent, 0, 0, 0), hips = grp(fig, 0, .97, 0), torso = grp(hips, 0, .08, 0), head = grp(torso, 0, .535, .012);
      // Becken
      add(hips, loft([[-.12, .05, .06], [-.08, .12, .098], [-.02, .152, .112], [.05, .15, .11], [.11, .138, .102]], { fold: [.012, 60] }), M.suit);
      const beltS = [[.035, .153, .115, 0, 0, 2.3], [.085, .146, .11, 0, 0, 2.3]];
      add(hips, shell(beltS, -180, 180, .014), M.steel);
      add(hips, shell([[-.10, .06, .105], [-.02, .12, .115], [.075, .13, .118]], -34, 34, .02, { tipB: .04 }), M.plum);
      add(hips, shell([[-.02, .12, .137], [.07, .13, .139]], -13, 13, .01, { tipB: .03 }), M.copper);
      for (const s of [-1, 1]) {
        add(hips, shell([[-.15, .195, .13], [-.05, .178, .125], [.06, .155, .115]], s * 90 - 42, s * 90 + 42, .016, { tipB: .045 }), M.ivory);
        add(hips, shell([[-.115, .207, .142], [-.05, .194, .139]], s * 90 - 24, s * 90 + 24, .008, { tipB: .03 }), M.copper);
      }
      for (const a of [-46, 46, -138]) add(hips, loft([[-.035, .026, .018, 0, 0, 4], [-.03, .031, .022, 0, 0, 4], [.03, .031, .022, 0, 0, 4], [.036, .025, .017, 0, 0, 4]], { seg: 28 }), M.rubber, [Math.sin(a * D) * .165, .045, Math.cos(a * D) * .135], [0, a * D, 0]);
      // Stoffbahnen
      const cloths = []; function panel(a0, a1, len, m) { const sec = [[-len, .24, .25, 0, -.02], [-len * .5, .195, .185, 0, -.01], [.05, .152, .114]], g = shell(sec, a0, a1, .006, { tipB: .05, nu: 26, nv: 26 });
        const p = g.attributes.position; for (let i = 0; i < p.count; i++) { const k = Math.max(0, .05 - p.getY(i)) / len, a = Math.atan2(p.getX(i), p.getZ(i)), f = 1 + .05 * k * Math.sin(a * 13); p.setX(i, p.getX(i) * f); p.setZ(i, p.getZ(i) * f); }
        add(hips, g, m).castShadow = true; cloths.push({ g, b: p.array.slice(), len, ph: a0 }); }
      panel(104, 177, .60, M.cloth); panel(183, 250, .44, M.cloth);
      // Rumpf
      const body = [[-.06, .142, .104], [.03, .132, .098], [.13, .15, .11], [.25, .182, .128], [.35, .186, .126], [.42, .15, .108], [.465, .09, .086], [.51, .066, .068], [.60, .06, .062]];
      add(torso, loft(body, { seg: 40 }), M.suit);
      const chest = grp(torso);
      for (let i = 0; i < 3; i++) { const y = .0 + i * .052, w = .137 + i * .009; add(torso, shell([[y, w, .104 + i * .005, 0, 0, 2.3], [y + .047, w + .006, .108 + i * .006, 0, 0, 2.3]], -54 + i * 3, 54 - i * 3, .013, { tipB: .014, tipT: -.014 }), i % 2 ? M.plum : M.steel); }
      for (const s of [-1, 1]) {
        const o = s * 4, e = s * 82, pec = [[.155, .158, .12, 0, 0, 2.4], [.22, .182, .142, 0, 0, 2.4], [.30, .193, .152, 0, 0, 2.4], [.37, .183, .138, 0, 0, 2.4], [.425, .145, .108, 0, 0, 2.3]];
        add(chest, shell(pec, o, e, .022, { skew: .05 }), M.ivory);
        add(chest, shell([[.375, .186, .150], [.408, .166, .134]], s * 12, s * 52, .013, { skew: .016 }), M.copper);
        add(chest, shell([[.20, .186, .142, 0, 0, 2.4], [.212, .19, .146, 0, 0, 2.4]], s * 30, s * 68, .022, { skew: .03, nv: 6 }), M.glow);
        add(chest, shell([[.05, .142, .106], [.13, .158, .118], [.20, .18, .13]], s * 66, s * 112, .012), M.plum);
        add(chest, shell([[.14, .158, .118, 0, 0, 2.3], [.27, .192, .142, 0, 0, 2.3], [.38, .186, .134, 0, 0, 2.3], [.44, .135, .10, 0, 0, 2.3]], s * 94, s * 176, .018), M.ivory);
        add(torso, tube([[s * .07, .17, -.19], [s * .15, .10, -.175], [s * .165, .03, -.10], [s * .145, -.03, -.075]], .012), M.rubber);
      }
      add(chest, shell([[.17, .15, .127], [.30, .185, .153], [.40, .17, .13]], -3.6, 3.6, .012), M.glow);
      emblem(chest, M.plum, .031, [.085, .305, .1655], [-.02, .36, 0]);
      // Kragen
      add(torso, shell([[.425, .135, .108], [.47, .118, .105], [.515, .12, .112]], -180, 180, .014), M.steel);
      add(torso, shell([[.43, .142, .12], [.50, .132, .125], [.565, .142, .14]], 62, 298, .016, { tipT: .03 }), M.plum);
      // Rückenmodul und gesprungener Glockenreif
      add(torso, loft([[.10, .04, .03, 0, -.15, 3], [.13, .075, .05, 0, -.155, 3], [.24, .095, .062, 0, -.165, 3], [.36, .088, .06, 0, -.165, 3], [.43, .06, .045, 0, -.15, 3], [.45, .03, .02, 0, -.14, 3]], { seg: 44 }), M.steel);
      add(torso, shell([[.16, .082, .055, 0, -.155, 3], [.28, .098, .065, 0, -.165, 3], [.40, .075, .055, 0, -.158, 3]], 128, 232, .012, { tipB: .03 }), M.ivory);
      const halo = grp(torso, 0, .50, -.215); halo.rotation.x = -.1;
      add(halo, extr(arc(.262, .034, 78, 382, .75, 90), .034, .007), M.copper);
      add(halo, extr(arc(.262, .009, 92, 368, .6, 90), .044, .003), M.glow);
      for (const a of [232, 308]) { const c = Math.cos(a * D), s = Math.sin(a * D); add(halo, loft([[-.10, .026, .016, 0, 0, 3], [0, .018, .014, 0, 0, 3], [.08, .024, .026, 0, 0, 3]]), M.steel, [c * .19, s * .19, .004], [0, 0, (a + 90) * D]); }
      for (const a of [130, 180, 0]) add(halo, extr(arc(.262, .043, a - 5, a + 5, 0, 8), .048, .006), M.steel);
      emblem(torso, M.copper, .038, [0, .285, -.247], [0, Math.PI, 0]);
      // Helm
      const helm = [[-.035, .05, .055, 0, 0], [-.01, .076, .09, 0, .006], [.045, .09, .112, 0, .012, 2.2], [.11, .099, .122, 0, .008, 2.25], [.17, .099, .124, 0, 0, 2.2], [.22, .082, .106, 0, -.006], [.252, .052, .07, 0, -.014], [.266, .012, .018, 0, -.018]];
      add(head, loft(helm, { seg: 44, sub: 7 }), M.rubber);
      add(head, shell([[.075, .099, .122, 0, .006, 2.2], [.11, .101, .125, 0, .006, 2.25], [.17, .101, .127, 0, 0, 2.2]], -66, 66, .007), M.visor);
      add(head, shell([[.108, .104, .13, 0, .006, 2.25], [.122, .104, .13, 0, .005, 2.25]], -50, 50, .008, { bend: .022, nv: 6 }), M.glow);
      add(head, shell([[.074, .102, .127, 0, .008, 2.2], [.108, .104, .13, 0, .006, 2.2]], 15, 20, .007, { nu: 6 }), M.glow);
      const crown = [[.158, .101, .126, 0, .001, 2.2], [.19, .097, .122, 0, -.002, 2.1], [.225, .082, .105, 0, -.006], [.256, .052, .07, 0, -.014], [.272, .008, .012, 0, -.018]];
      add(head, shell(crown, -180, 180, .012, { nu: 44 }), M.ivory);
      add(head, shell([[.152, .106, .132, 0, .002, 2.2], [.186, .103, .129, 0, -.001, 2.1]], -72, 72, .013, { tipB: -.022, tipT: .016 }), M.plum);
      add(head, shell([[.02, .088, .108, 0, .006, 2.2], [.09, .10, .124, 0, .006, 2.2], [.165, .102, .126, 0, 0, 2.2]], 74, 286, .012, { tipB: .03 }), M.ivory);
      for (const s of [-1, 1]) {
        add(head, shell([[-.025, .07, .085, 0, .012], [.025, .088, .113, 0, .013, 2.2], [.088, .099, .123, 0, .008, 2.2]], s * 5, s * 80, .013, { skew: .035 }), M.ivory);
        add(head, loft([[-.012, .034, .034], [0, .036, .036], [.012, .026, .026], [.016, .012, .012]]), M.copper, [s * .108, .10, -.012], [0, 0, -s * Math.PI / 2]);
        add(head, shell([[0, .083, .106, 0, .0135], [.011, .087, .111, 0, .0135]], s * 16, s * 44, .018, { nv: 5 }), M.steel);
      }
      // Kamm: nach hinten gezogene Klinge, sitzt im Helm
      add(head, side(extr(spl([[.10, .19], [.06, .262], [-.02, .302], [-.13, .31], [-.235, .265], [-.15, .262], [-.105, .215], [-.10, .14], [-.02, .2]]), .02, .006)), M.copper);
      add(head, side(extr(spl([[.05, .262], [-.02, .29], [-.12, .299], [-.19, .277], [-.12, .284], [-.03, .274]]), .026, .003)), M.glow);

      // Schultern
      const shL = V(.232, .385, 0), shR = V(-.232, .385, 0);
      const dome = (k, x = 0) => [[-.10 * k, .10 * k, .105 * k, x], [-.04 * k, .112 * k, .115 * k, x], [.02 * k, .108 * k, .112 * k, x], [.07 * k, .08 * k, .088 * k, x], [.10 * k, .025 * k, .03 * k, x]];
      const padL = grp(torso, .25, .405, 0), padR = grp(torso, -.245, .395, 0);
      padL.rotation.z = .16; padR.rotation.z = -.12;
      add(padL, shell([[-.205, .108, .115], [-.13, .122, .125], [-.06, .112, .118]], 28, 152, .014, { tipB: .05 }), M.plum);
      add(padL, shell([[-.135, .128, .133], [-.06, .134, .138], [.0, .118, .124]], 20, 160, .015, { tipB: .03 }), M.copper);
      add(padL, shell(dome(1.16), -38, 218, .02, { tipB: .02, nu: 34 }), M.ivory);
      add(padL, shell([[.06, .107, .118], [.13, .128, .13], [.20, .165, .14]], 38, 142, .014, { tipT: .045 }), M.ivory);
      add(padL, shell([[.088, .122, .130], [.10, .127, .133]], 48, 132, .009, { nv: 5 }), M.glow);
      emblem(padL, M.plum, .042, [.156, -.03, 0], [0, Math.PI / 2, 0]);
      add(padR, shell(dome(.98), -218, 38, .016, { tipB: .025, nu: 34 }), M.ivory);
      add(padR, shell([[-.15, .105, .108], [-.06, .114, .118]], -150, -30, .012, { tipB: .03 }), M.plum);
      add(padR, shell([[-.045, .125, .13], [-.03, .126, .131]], -140, -40, .009, { nv: 5, tipB: .02, tipT: -.02 }), M.copper);

      // Arme (Ellbogenseite = +Z)
      const A1 = .30, A2 = .285, L1 = .455, L2 = .455;
      function arm(s) { const u = grp(torso), l = grp(u, 0, -A1, 0);
        add(u, loft([[.075, .02, .02], [.055, .055, .055], [0, .068, .07], [-.09, .058, .062], [-.2, .048, .052], [-.28, .046, .047], [-.325, .036, .036], [-.345, .012, .012]], { fold: [.03, 75] }), M.suit);
        add(u, shell([[-.235, .053, .056], [-.17, .058, .063], [-.10, .064, .069]], -85, 85, .012, { tipB: .02 }), M.steel);
        add(l, loft([[.045, .012, .012], [.03, .034, .034], [-.01, .046, .047], [-.08, .05, .052], [-.18, .041, .043], [-.27, .032, .034], [-.295, .028, .03]], { fold: [.02, 80] }), M.suit);
        add(l, shell([[-.055, .047, .052], [.0, .05, .056], [.05, .036, .042]], -75, 75, .014, { tipB: .015, tipT: .012 }), M.copper);
        add(l, shell([[-.255, .040, .042, 0, 0, 2.4], [-.15, .05, .053, 0, 0, 2.4], [-.06, .056, .058, 0, 0, 2.4]], -180, 180, .012, { nu: 32 }), s > 0 ? M.ivory : M.plum);
        add(l, shell([[-.225, .054, .057, 0, 0, 2.4], [-.09, .066, .069, 0, 0, 2.4]], -34, 34, .012, { tipT: .02, tipB: .01 }), s > 0 ? M.plum : M.ivory);
        add(l, shell([[-.21, .064, .068, 0, 0, 2.4], [-.12, .074, .077, 0, 0, 2.4]], -5, 5, .008, { nu: 6 }), M.glow);
        add(l, shell([[-.282, .038, .040], [-.248, .042, .044]], -180, 180, .012, { nu: 30, nv: 6 }), M.copper);
        return { u, l }; }
      const armL = arm(1), armR = arm(-1);

      // Beine
      function leg(s) { const u = grp(hips, s * .098, -.035, 0), l = grp(u, 0, -L1, 0), f = grp(fig);
        add(u, loft([[.05, .04, .045], [.02, .075, .085], [-.06, .09, .1], [-.18, .083, .092], [-.32, .066, .073], [-.43, .056, .062], [-.48, .045, .05], [-.505, .015, .015]], { fold: [.028, 55] }), M.suit);
        add(u, shell([[-.36, .069, .078, 0, 0, 2.3], [-.24, .083, .093, 0, 0, 2.3], [-.11, .093, .104, 0, 0, 2.3]], s * 24 - 72, s * 24 + 72, .015, { tipB: .03, tipT: .02 }), M.ivory);
        add(u, shell([[-.30, .09, .099, 0, 0, 2.3], [-.17, .103, .114, 0, 0, 2.3]], s * 24 - 20, s * 24 + 20, .01, { tipB: .03, tipT: .02 }), M.plum);
        for (const y of [-.35, -.15]) { const c = sampler([[-.4, .062, .069], [-.1, .09, .1]])((y + .4) / .3); add(u, shell([[y - .012, c[1], c[2]], [y + .012, c[1], c[2]]], -180, 180, .007, { nu: 34, nv: 4 }), M.rubber); }
        add(l, loft([[.05, .015, .015], [.03, .045, .045], [-.02, .057, .06], [-.10, .064, .07, 0, -.012], [-.2, .06, .066, 0, -.014], [-.32, .047, .05], [-.43, .042, .046], [-.475, .03, .03]]), M.suit);
        add(l, shell([[-.075, .062, .066], [0, .066, .074], [.075, .056, .066]], -66, 66, .018, { tipB: .03, tipT: .025 }), M.copper);
        add(l, shell([[-.03, .079, .089], [.03, .077, .089]], -22, 22, .012, { tipB: .02, tipT: .02 }), M.steel);
        add(l, shell([[-.42, .052, .058, 0, .004, 2.4], [-.3, .058, .064, 0, .004, 2.4], [-.17, .068, .076, 0, 0, 2.4], [-.07, .066, .074, 0, 0, 2.4]], -92, 92, .016, { tipT: .035, tipB: -.02 }), M.ivory);
        add(l, shell([[-.36, .062, .075, 0, .004, 2.4], [-.14, .074, .09, 0, .002, 2.4]], -7, 7, .010, { nu: 6 }), M.glow);
        add(l, shell([[-.40, .052, .056, 0, -.002], [-.28, .058, .064, 0, -.008], [-.13, .069, .076, 0, -.012]], 104, 256, .012, { tipT: .03 }), M.plum);
        add(l, shell([[-.43, .054, .058], [-.385, .057, .062]], -180, 180, .014, { nu: 32, nv: 6 }), M.steel);
        // Stiefel
        const F = (k = 0) => [[-.10, .03 + k, .03 + k, 0, -.055, 2.6], [-.085, .045 + k, .046 + k, 0, -.062, 2.8], [-.02, .05 + k, .062 + k, 0, -.077, 2.8], [.05, .053 + k, .05 + k, 0, -.066, 2.8], [.12, .057 + k, .036 + k, 0, -.052, 2.8], [.175, .05 + k, .027 + k, 0, -.044, 2.6], [.2, .028 + k, .016 + k, 0, -.036, 2.4]];
        add(f, loft(F(), { seg: 40 }).rotateX(Math.PI / 2), M.rubber);
        add(f, shell(F(.002).slice(4), 98, 262, .012, { tipB: .03 }).rotateX(Math.PI / 2), M.ivory);
        add(f, shell(F(.002).slice(2, 5), 108, 252, .010, { tipT: .01 }).rotateX(Math.PI / 2), M.steel);
        add(f, shell(F(.002).slice(0, 3), 96, 264, .011).rotateX(Math.PI / 2), M.copper);
        add(f, loft([[.05, .05, .056], [.10, .048, .053], [.145, .045, .049], [.165, .03, .03]]), M.suit);
        add(f, extr(spl([[-.045, -.10], [-.055, -.02], [-.062, .11], [-.045, .19], [0, .215], [.045, .19], [.062, .11], [.055, -.02], [.045, -.10], [0, -.115]]), .03, .006).rotateX(Math.PI / 2), M.steel, [0, .015, 0]);
        return { u, l, f }; }
      const legL = leg(1), legR = leg(-1);

      // Waffe „Nachhall“: Stimmgabel-Karabiner, Lauf = +Z
      const gun = grp(torso);
      add(gun, side(extr(poly([[-.13, .02], [-.12, .085], [-.05, .108], [.10, .108], [.19, .085], [.19, .012], [.12, -.008], [.05, .004], [-.06, -.002]]), .054, .009)), M.steel);
      add(gun, side(extr(poly([[-.10, .045], [-.085, .09], [.06, .094], [.15, .072], [.12, .034], [0, .024]]), .07, .007)), M.ivory);
      add(gun, side(extr(poly([[-.12, .075], [-.25, .082], [-.262, .07], [-.255, -.035], [-.235, -.04], [-.222, .012], [-.12, .028]]), .036, .008)), M.plum);
      add(gun, side(extr(poly([[-.25, .092], [-.274, .088], [-.27, -.05], [-.244, -.05]]), .046, .008)), M.rubber);
      add(gun, loft([[-.115, .015, .022, 0, -.022, 3], [-.10, .019, .027, 0, -.019, 3], [-.03, .017, .023, 0, -.004, 3], [.015, .019, .028, 0, 0, 3]]), M.rubber);
      add(gun, side(new T.TubeGeometry(new T.CatmullRomCurve3([V(.02, .005, 0), V(.035, -.042, 0), V(.075, -.042, 0), V(.095, .0, 0)]), 20, .005, 8)), M.copper);
      add(gun, loft([[.16, .028, .034, 0, -.048, 3], [.2, .024, .027, 0, -.048, 2.6], [.34, .024, .027, 0, -.048, 2.6], [.37, .032, .036, 0, -.048, 3], [.40, .03, .034, 0, -.048, 3], [.405, .018, .02, 0, -.048, 3]]).rotateX(Math.PI / 2), M.steel);
      const tine = [[.36, .062], [.40, .10], [.47, .118], [.57, .104], [.665, .082], [.58, .088], [.48, .093], [.425, .078], [.39, .05]];
      add(gun, side(extr(spl(tine), .026, .006)), M.copper); add(gun, side(extr(spl(tine.map(p => [p[0], .096 - p[1]])), .026, .006)), M.copper);
      add(gun, loft([[.39, .012, .012, 0, -.048], [.43, .02, .02, 0, -.048], [.48, .013, .013, 0, -.048], [.56, .004, .004, 0, -.048]]).rotateX(Math.PI / 2), M.glow);
      for (const s of [-1, 1]) add(gun, side(extr(poly([[-.06, .06], [-.05, .072], [.08, .072], [.10, .06]]), .006, .002)), M.glow, [s * .036, 0, 0]);
      add(gun, loft([[-.10, .012, .012], [-.095, .034, .034], [-.03, .036, .036], [-.024, .028, .028]]), M.copper, [0, .025, .13]);
      add(gun, loft([[-.075, .0375, .0375], [-.055, .0375, .0375]], { sub: 1 }), M.glow, [0, .025, .13]);
      add(gun, side(extr(poly([[-.04, .10], [-.03, .135], [.05, .135], [.075, .10]]), .022, .005)), M.rubber);
      add(gun, side(extr(poly([[-.01, .118], [-.01, .13], [.052, .13], [.06, .118]]), .026, .002)), M.glow);
      const muzzle = grp(gun, 0, .048, .66);
      // Hände greifen um die Achse Y
      function hand(s) { const h = Object.assign(grp(gun), { name: 'hand' }), R = .034;
        add(h, loft([[-.115, .02, .022], [-.10, .027, .029], [-.07, .028, .036, -s * .004, 0, 2.5], [-.042, .024, .045, -s * .01, 0, 2.8], [-.022, .016, .04, -s * .014, 0, 2.6]]).rotateX(Math.PI / 2), M.rubber);
        for (let i = 0; i < 4; i++) { const y = .03 - i * .0215, p = []; for (let a = 188; a <= [402, 412, 406, 390][i]; a += 22) p.push([Math.sin(a * D) * (R + (a < 215 ? .003 : 0)) * s, y - (a - 188) * .00001, Math.cos(a * D) * R]);
          add(h, tube(p, .0118, 30), M.suit); const e = p[p.length - 1]; add(h, new T.SphereGeometry(.0118, 12, 8), M.suit, e);
          add(h, loft([[-.0095, .006, .007], [0, .009, .012], [.0095, .006, .007]], { seg: 14 }), i % 2 ? M.steel : M.copper, [-s * (R + .008), y, -.004]); }
        const q = []; for (let a = 176; a >= 48; a -= 16) q.push([Math.sin(a * D) * R * s, .024 + (176 - a) * .00014, Math.cos(a * D) * R]); add(h, tube(q, .013, 24), M.suit); add(h, new T.SphereGeometry(.013, 12, 8), M.suit, q[q.length - 1]);
        add(h, loft([[-.09, .014, .022, -s * .018, 0, 3], [-.06, .016, .032, -s * .02, 0, 3], [-.034, .013, .034, -s * .024, 0, 3]]).rotateX(Math.PI / 2), M.ivory);
        return h; }
      const hR = hand(1), hL = hand(-1); hR.position.set(0, -.045, 0); hR.rotation.x = .12;
      hL.position.set(0, .046, .27); hL.quaternion.setFromRotationMatrix(new T.Matrix4().makeBasis(V(-.8, -.6, 0), V(0, 0, 1), V(-.6, .8, 0)));
      hR.updateMatrix(); hL.updateMatrix(); const wR = V(0, 0, -.10).applyMatrix4(hR.matrix), wL = V(0, 0, -.10).applyMatrix4(hL.matrix);

      /* ---------- Zwei-Knochen-IK ---------- */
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
      const look = (d, roll = 0) => { const z = V(...d).normalize(), x = V(0, 1, 0).cross(z).normalize(), y = z.clone().cross(x); return new T.Quaternion().setFromRotationMatrix(new T.Matrix4().makeBasis(x, y, z)).multiply(new T.Quaternion().setFromAxisAngle(V(0, 0, 1), roll)); };
      const P0 = { g: V(-.15, .045, .265), q: look([.88, -.2, .30], -.1) }, P1 = { g: V(-.135, .335, .255), q: look([.565, .0, .825]) };

      /* ---------- Animation (Klangstoß-Rückstoß + Laufen, Springen, Ausweichen) ---------- */
      let k = 0, kf = 0;
      const mix = (a, b, kk) => a + (b - a) * (kk === undefined ? k : kk), tmp = V(), inv = new T.Matrix4(), _pq = new T.Quaternion(), dir = V();
      // Chicken-Tanz: Flügelhand-Ziel (torso-lokal) – Ellbogen seitlich raus, Hand flattert steil auf und ab
      const _zAxis = V(0, 0, 1), _gd = V(), _tR = V(), _tL = V(), _tl = V();
      function wingTarget(s, sh, fl, o) { return o.set(s * (Math.abs(sh.x) + A1 * .34 + A1 * .16 * Math.max(0, fl)), sh.y + A1 * .18 + A1 * .85 * fl, .10 + A1 * .12); }
      const LOCO = window.NULLSPUR_LOCO; let mv = null; // Laufbewegung (Models/js/locomotion.js)
      function foot(L, s, x0, z0, r0, x1, z1, r1, walk, g, air) {
        const ph = g + (s > 0 ? 0 : Math.PI);
        const strideZ = .19 * Math.sin(ph) * walk, strideY = .085 * Math.max(0, Math.cos(ph)) * walk + .15 * air;
        L.f.position.set(mix(x0, x1, kf), strideY, mix(z0, z1, kf) + strideZ + .05 * air);
        L.f.rotation.y = mix(r0, r1, kf);
        if (mv) LOCO.foot(L.f, s, mv);
        const an = V(0, .105, 0).applyQuaternion(L.f.quaternion).add(L.f.position).applyMatrix4(inv);
        const pole = V(Math.sin(L.f.rotation.y), 0, Math.cos(L.f.rotation.y)).applyQuaternion(hips.quaternion.clone().invert());
        ik(L, V(s * .098, -.035, 0), an, pole, L1, L2);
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
        const dir = st.dir < 0 ? -1 : 1; // +1 vorwärts, -1 rückwärts (Gang läuft dann rückwärts)
        const br = Math.sin(t * 1.65), sw = Math.sin(t * .55), calm = 1 - k * .75;
        hips.position.set(sw * .028 * calm + Math.sin(g) * .012 * walk + dS * .085, mix(.995, .885) + br * .002 - Math.abs(sw) * .006 * calm - Math.abs(Math.cos(g)) * .022 * walk - .11 * st.crouch - .07 * st.land - .02 * air + dn * (-.042 + .05 * Math.abs(Math.cos(dg))), mix(0, -.015) - rec * .02 + dS * .02);
        hips.rotation.set(mix(0, .06) + .05 * walk * dir + dn * .06, mix(-.06, -.28) + sw * .03 * calm + Math.sin(g) * .06 * walk + dS * .42, sw * .03 * calm + Math.sin(g) * .035 * walk + dS * .20);
        torso.rotation.set(mix(.015, .1) + br * .008 - rec * .07 + .06 * walk * dir + .10 * st.crouch + dn * .03 + d2 * .04, mix(.04, -.32) - sw * .03 * calm - Math.sin(g) * .09 * walk - dS * .5, -sw * .038 * calm - dS * .24);
        chest.scale.set(1 + br * .006, 1 + br * .003, 1 + br * .013);
        head.rotation.set(mix(.03, -.06) - br * .006 + .03 * walk * dir + dn * .05 + d2 * .17, mix(Math.sin(t * .37) * .22, .55) + dS * .20, mix(0, -.07) - dS * .14);
        if (mv) LOCO.body(mv, k, hips, torso, head);
        padL.position.y = .405 + br * .004; padR.position.y = .395 + br * .004;
        if (dn > 0) {
          // Chicken-Tanz: Flügel-Arme – rechte Hand schwingt die Waffe als Flügelspitze steil auf und ab,
          // linke Hand flattert frei mit; beide Ellbogen stehen seitlich ab.
          const flR = Math.sin(dg * 2), flL = Math.sin(dg * 2 + .3);
          wingTarget(-1, shR, flR, _tR); wingTarget(1, shL, flL, _tL);
          ik(armR, shR, _tR, V(-1, .35, -.15), A1, A2);
          gun.quaternion.setFromUnitVectors(_zAxis, _gd.set(-.72, .38 + .9 * flR, .42).normalize());
          gun.position.copy(_tR).sub(_tl.copy(wR).applyQuaternion(gun.quaternion));
          hL.visible = false;
          ik(armL, shL, _tL, V(1, .35, -.15), A1, A2);
        } else {
          hL.visible = true;
          gun.position.lerpVectors(P0.g, P1.g, k); if (mv) LOCO.gun(gun.position, mv, k); gun.quaternion.slerpQuaternions(P0.q, P1.q, k);
          // Mit Ziel (state.aim) zeigt der Lauf in Weltrichtung dorthin, sonst gilt die Pose
          if (st.aim) { torso.updateWorldMatrix(true, false); torso.getWorldQuaternion(_pq); _pq.invert().multiply(st.aim); gun.quaternion.slerp(_pq, k); } gun.position.y += br * .004 * calm + d2 * .11; gun.position.z += Math.sin(Math.PI * k) * .03 + dn * .02; gun.position.x += dS * .09;
          if (rec) { gun.position.addScaledVector(V(0, 0, 1).applyQuaternion(gun.quaternion), -rec * .045); gun.rotateX(-rec * .09); }
          ik(armR, shR, wR.clone().applyQuaternion(gun.quaternion).add(gun.position), V(mix(-.75, -.7), -.55, mix(-.7, -.35)), A1, A2);
          ik(armL, shL, wL.clone().applyQuaternion(gun.quaternion).add(gun.position), V(mix(.8, .45), -.7, mix(-.55, -.1)), A1, A2);
        }
        hips.updateMatrix(); inv.copy(hips.matrix).invert();
        foot(legL, 1, .175, .045, .30, .17, .27, .08, walk, g, air); foot(legR, -1, -.175, -.035, -.38, -.19, -.25, -.75, walk, g, air);
        for (const c of cloths) { const p = c.g.attributes.position, b = c.b; for (let i = 0; i < p.count; i++) { const j = i * 3, q = Math.max(0, .05 - b[j + 1]) / c.len, w = Math.sin(t * 1.5 - q * 3 + c.ph + b[j] * 9) * .013 * q; p.array[j] = b[j] * (1 + .12 * q * k) + w * .6 - sw * .02 * q * calm; p.array[j + 2] = b[j + 2] + w - q * q * k * .17 + q * .05 * walk * dir; p.array[j + 1] = b[j + 1] + q * q * k * .05; } p.needsUpdate = true; c.g.computeVertexNormals(); }
        M.glow.emissiveIntensity = 1.25 + .2 * Math.sin(t * 1.65) + rec * 3.5;
      }

      parent.traverse(o => { if (o.isMesh) { o.castShadow = o.castShadow; } });
      return { height: 1.98, centerY: 1.06, muzzle: muzzle, update: update };
    }
  });
})();
