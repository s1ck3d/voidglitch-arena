/* VESPER-9 · Glutsprecher – Ascheflotte
   Neu aufgebaut im ODRA-Stil (prozedurale Loft-/Shell-Panzerplatten, Zwei-Knochen-IK für Arme und
   Beine, animierte Stoffbahnen). Gedrungene Ofen-/Dampf-Charakterin: kurze, kräftige Beine, breiter
   Kessel-Rumpf, großer Glut-Kessel auf dem Rücken mit zwei hohen Schornsteinen über den Helm hinaus,
   Kupfer-Kesselhelm mit zwei glutroten Bullaugen (Augen), Messingbändern und Atemventil.
   Palette: Kupfer (0xb8643a), Messing (0xd9a441), Bronze (0x6e552e), Rußeisen (0x2f2b2a),
   Glutorange (0xff6414 / 0xff8a2a). Hexagramm-Emblem mit schrägem Streifen („geschnittener Funke“)
   auf Brust und Schulter. Waffe "SEKTOR-Splitter" (Glutflammen-Gewehr mit drei leuchtenden
   Spulringen, Lauf = +Z). Der Lauf wird pro Frame weltseitig nach +Z ausgerichtet (Mündung zeigt in
   jeder Pose nach vorn). Schuss "Glutstoß": glühender Kern mit Funkenfahne (js/effects.js, "ember"). */
(function () {
  const GC = window.GC;
  GC.register({
    id: 'vesper',
    name: 'VESPER-9',
    subtitle: 'Glutsprecher',
    desc: 'VESPER-9 ist eine eigenständig gepanzerte Kriegerin der Ascheflotte, gebaut für enge Arenadellen. Ihr Hexagramm-Emblem mit dem schrägen Streifen steht für den „geschnittenen Funken“. In ihrer Hand hält sie den SEKTOR-Splitter, einen magnetischen Repetitions-Flammer mit drei leuchtenden Spulringen.',
    weapon: 'SEKTOR-Splitter · Glutflammen-Gewehr',
    accent: '#ff7a2a',
    accent2: '#e4b04a',
    shot: { name: 'Glutstoß', type: 'ember', color: 0xff7a20, sound: 'ember', cd: 0.42, life: 1.05, speed: 33, flash: 0.6 },

    build: function (T, parent) {
      const V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z), D = Math.PI / 180;

      /* ---------- Texturen (prozedural, offline) ---------- */
      let seed = 19; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
      function tex(n, draw, rx = 1, ry = 1, color = false) { const c = document.createElement('canvas'); c.width = c.height = n; draw(c.getContext('2d'), n); const t = new T.CanvasTexture(c); t.wrapS = t.wrapT = T.RepeatWrapping; t.repeat.set(rx, ry); t.anisotropy = 8; if (color) t.colorSpace = T.SRGBColorSpace; return t; }
      const weave = tex(64, (g, n) => { for (let y = 0; y < n; y += 8) for (let x = 0; x < n; x += 8) { const a = ((x + y) / 8) % 2; g.fillStyle = a ? '#ccc' : '#555'; g.fillRect(x, y, 8, 8); g.fillStyle = a ? '#fff' : '#888'; a ? g.fillRect(x, y + 2, 8, 3) : g.fillRect(x + 2, y, 3, 8); } }, 14, 14);
      const wear = tex(512, (g, n) => { g.fillStyle = '#b4b4b4'; g.fillRect(0, 0, n, n); for (let i = 0; i < 900; i++) { const v = 140 + rnd() * 90 | 0; g.fillStyle = `rgba(${v},${v},${v},.25)`; g.beginPath(); g.arc(rnd() * n, rnd() * n, rnd() * 22, 0, 7); g.fill(); }
        for (let i = 0; i < 150; i++) { g.strokeStyle = `rgba(255,255,255,${rnd() * .5})`; g.lineWidth = rnd() * 1.4; const x = rnd() * n, y = rnd() * n; g.beginPath(); g.moveTo(x, y); g.lineTo(x + rnd() * 44 - 22, y + rnd() * 30 - 15); g.stroke(); }
        for (let i = 0; i < 40; i++) { g.fillStyle = `rgba(40,30,25,${.08 + rnd() * .12})`; g.beginPath(); g.arc(rnd() * n, rnd() * n, 16 + rnd() * 40, 0, 7); g.fill(); } });

      /* ---------- Materialien (Metall/Rauheit-Kontrast: Keramik, Stahl, Rußstoff, Glut) ---------- */
      const DS = T.DoubleSide, std = o => new T.MeshStandardMaterial({ side: DS, ...o });
      const M = {
        copper: new T.MeshPhysicalMaterial({ side: DS, color: 0xc87446, roughness: .42, metalness: .55, roughnessMap: wear, clearcoat: .35, clearcoatRoughness: .3 }),
        brass: std({ color: 0xe4b04a, roughness: .32, metalness: .85, roughnessMap: wear }),
        bronze: std({ color: 0x8a6a38, roughness: .44, metalness: .7, roughnessMap: wear }),
        iron: std({ color: 0x4a4440, roughness: .55, metalness: .65, roughnessMap: wear }),
        suit: std({ color: 0x33291f, roughness: .93, bumpMap: weave, bumpScale: .7 }),
        tabard: std({ color: 0x7a4626, roughness: .95, bumpMap: weave, bumpScale: .9 }),
        rubber: std({ color: 0x151210, roughness: .82 }),
        visor: new T.MeshPhysicalMaterial({ side: DS, color: 0x140904, roughness: .12, metalness: .4, clearcoat: 1 }),
        glow: std({ color: 0x2a0e02, emissive: 0xff6414, emissiveIntensity: 2.0, roughness: .4 }),
        glowDim: std({ color: 0x1c0c03, emissive: 0xff8a2a, emissiveIntensity: .8, roughness: .5 }),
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
      function arc(R, w, a0, a1, taper = 1, n = 56) { const o = [], q = []; for (let i = 0; i <= n; i++) { const u = i / n, a = (a0 + (a1 - a0) * u) * D, h = w * (1 - taper + taper * Math.sin(Math.PI * (.06 + .88 * u))); o.push([Math.cos(a) * (R + h), Math.sin(a) * (R + h)]); q.unshift([Math.cos(a) * (R - h), Math.sin(a) * (R - h)]); } return poly([...o, ...q]); }
      const tube = (a, r, n = 14) => new T.TubeGeometry(new T.CatmullRomCurve3(a.map(p => V(...p))), Math.min(n, 16), r, 6);
      const torus = (R, r, seg = 16) => new T.TorusGeometry(R, r, 6, seg);
      const ball = (r, s = 8) => new T.SphereGeometry(r, s, Math.max(5, s - 3));
      function add(par, g, m, p, r, s) { const o = new T.Mesh(g, m); if (p) o.position.set(...p); if (r) o.rotation.set(...r); if (s) o.scale.set(...s); o.castShadow = o.receiveShadow = m !== M.glow && m !== M.glowDim; par.add(o); return o; }
      const grp = (par, x = 0, y = 0, z = 0) => { const g = new T.Group(); g.position.set(x, y, z); par.add(g); return g; };
      const sph = (r, ws = 16, hs = 12) => new T.SphereGeometry(r, ws, hs);
      /* Hexagramm-Emblem „geschnittener Funke“: dunkle Hex-Platte, zwei Dreiecke (Stern), schräger Glut-Streifen */
      function emblem(par, s, p, r) { const g = grp(par, ...p); g.rotation.set(...r); g.scale.setScalar(s);
        const hex = []; for (let i = 0; i < 6; i++) { const a = (i * 60 + 30) * D; hex.push([Math.cos(a) * 1.1, Math.sin(a) * 1.1]); }
        add(g, extr(poly(hex), .16, .05, 6), M.iron);
        const tri = o => [0, 1, 2].map(i => { const a = (o + i * 120) * D; return [Math.cos(a) * .98, Math.sin(a) * .98]; });
        add(g, extr(poly(tri(-90)), .26, .035, 3), M.copper, [0, 0, .035]);
        add(g, extr(poly(tri(90)), .26, .035, 3), M.copper, [0, 0, .035]);
        for (const sg of [-1, 1]) add(g, extr(poly([[-.085, 1.18], [.085, 1.18], [.085, .16], [-.085, .16]]), .34, .022, 4), M.glow, [0, 0, .075], [0, 0, sg * -.62]);
        add(g, loft([[-.10, .12, .12], [0, .16, .16], [.10, .12, .12]], { seg: 12 }), M.glow, [0, 0, .10], [Math.PI / 2, 0, 0]);
        return g; }

      /* ---------- Figur (Ursprung auf dem Boden, blickt nach +Z) ---------- */
      const fig = grp(parent, 0, 0, 0), hips = grp(fig, 0, .895, 0), torso = grp(hips, 0, .075, 0), head = grp(torso, 0, .49, .012);
      torso.scale.set(1.15, 1.0, 1.13); // VESPER: gedrungener, breiter Kessel-Rumpf (Kopf wird mit breiter)

      /* ---- Becken / Gürtel / Tassets ---- */
      add(hips, loft([[-.12, .052, .062], [-.08, .128, .102], [-.02, .162, .118], [.05, .16, .116], [.11, .146, .106]], { fold: [.012, 60] }), M.suit);
      add(hips, shell([[.03, .163, .121, 0, 0, 2.3], [.09, .152, .113, 0, 0, 2.3]], -180, 180, .015), M.brass);
      add(hips, shell([[-.055, .085, .112], [-.01, .138, .126], [.075, .146, .128]], -30, 30, .022, { tipB: .05 }), M.copper);
      add(hips, shell([[-.10, .07, .106], [-.02, .122, .124], [.07, .135, .128]], -12, 12, .012, { tipB: .035 }), M.bronze);
      emblem(hips, .028, [0, .028, .152], [-.06, 0, 0]);
      for (const s of [-1, 1]) {
        add(hips, shell([[-.205, .204, .140], [-.06, .188, .132], [.07, .164, .122]], s * 90 - 54, s * 90 + 54, .012, { tipB: .034 }), M.iron);
        add(hips, shell([[-.175, .212, .145], [-.05, .19, .137], [.06, .164, .123]], s * 90 - 44, s * 90 + 44, .018, { tipB: .05 }), M.copper);
        add(hips, shell([[-.13, .222, .156], [-.055, .205, .148]], s * 90 - 26, s * 90 + 26, .010, { tipB: .03 }), M.brass);
        add(hips, shell([[-.15, .226, .158], [-.132, .228, .160]], s * 90 - 16, s * 90 + 16, .009, { nv: 5 }), M.glow);
        // Farbzellen / Treibstoffflaschen hinten am Gürtel
        const cell = grp(hips, s * .10, .04, -.138); cell.rotation.set(-.16, 0, s * .12);
        add(cell, loft([[-.10, .028, .028, 0, 0, 2.4], [-.085, .044, .044, 0, 0, 2.4], [.045, .044, .044, 0, 0, 2.4], [.065, .028, .028, 0, 0, 2.4]]), M.bronze);
        add(cell, loft([[-.115, .018, .018], [-.098, .032, .032], [-.088, .032, .032]], { sub: 2 }), M.brass);
        add(cell, loft([[-.012, .046, .046], [.012, .046, .046]], { sub: 1, seg: 24 }), M.glowDim);
        add(cell, loft([[.03, .046, .046], [.042, .046, .046]], { sub: 1, seg: 24 }), M.copper);
      }
      // Stoffbahnen (Rußstoff, wehen mit)
      const cloths = [];
      function panel(a0, a1, len, m, rib) { const sec = [[-len, .238, .245, 0, -.025], [-len * .5, .198, .185, 0, -.012], [.05, .158, .118]], g = shell(sec, a0, a1, .006, { tipB: .05, nu: 26, nv: 26 });
        const p = g.attributes.position; for (let i = 0; i < p.count; i++) { const k = Math.max(0, .05 - p.getY(i)) / len, a = Math.atan2(p.getX(i), p.getZ(i)), f = 1 + .05 * k * Math.sin(a * 13); p.setX(i, p.getX(i) * f); p.setZ(i, p.getZ(i) * f); }
        add(hips, g, m).castShadow = true; cloths.push({ g, b: p.array.slice(), len, ph: a0 }); return g; }
      panel(-24, 24, .58, M.suit); panel(96, 166, .44, M.tabard); panel(180, 250, .56, M.tabard); panel(-160, -100, .38, M.tabard);

      /* ---- Rumpf: Kern, Bauchlamellen, Brustpanzer, Glut-Ofen, Rückenofen ---- */
      const body = [[-.06, .150, .108], [.03, .138, .100], [.12, .152, .112], [.24, .188, .135], [.34, .196, .140], [.42, .160, .116], [.47, .098, .090], [.515, .072, .072], [.57, .066, .066]];
      add(torso, loft(body, { seg: 40 }), M.suit);
      const chest = grp(torso);
      for (let i = 0; i < 3; i++) { const y = -.015 + i * .05, w = .145 + i * .009; add(chest, shell([[y, w, .106 + i * .005, 0, 0, 2.3], [y + .046, w + .006, .110 + i * .006, 0, 0, 2.3]], -54 + i * 3, 54 - i * 3, .013, { tipB: .014, tipT: -.014 }), i % 2 ? M.iron : M.bronze); }
      for (const s of [-1, 1]) {
        const o = s * 9, e = s * 83, pec = [[.150, .166, .130, 0, 0, 2.4], [.215, .190, .150, 0, 0, 2.4], [.30, .200, .160, 0, 0, 2.4], [.37, .188, .146, 0, 0, 2.4], [.43, .150, .114, 0, 0, 2.3]];
        add(chest, shell(pec, o, e, .024, { skew: .05 }), M.copper);
        add(chest, shell([[.372, .192, .158], [.412, .170, .138]], s * 13, s * 56, .015, { skew: .018 }), M.brass);
        add(chest, shell([[.205, .192, .150, 0, 0, 2.4], [.217, .196, .154, 0, 0, 2.4]], s * 32, s * 70, .024, { skew: .03, nv: 6 }), M.glow);
        add(chest, shell([[.05, .146, .108], [.13, .162, .120], [.20, .184, .134]], s * 66, s * 114, .012), M.iron);
        add(chest, shell([[.14, .162, .120, 0, 0, 2.3], [.27, .196, .148, 0, 0, 2.3], [.38, .190, .140, 0, 0, 2.3], [.44, .138, .104, 0, 0, 2.3]], s * 94, s * 176, .019), M.bronze);
        // Schläuche seitlich vom Ofen zum Rücken
        add(torso, tube([[s * .075, .17, -.19], [s * .155, .105, -.175], [s * .17, .035, -.10], [s * .15, -.025, -.075]], .012), M.rubber);
        add(torso, tube([[s * .10, .255, -.205], [s * .165, .14, -.165], [s * .175, .06, -.08]], .008), M.brass);
      }
      // Brustbein-Platte mit Glut-Schlitzen (Ofen)
      add(chest, shell([[.160, .156, .130, 0, 0, 2.3], [.27, .194, .156, 0, 0, 2.3], [.38, .190, .148, 0, 0, 2.3], [.445, .146, .114, 0, 0, 2.3]], -9, 9, .020), M.bronze);
      for (const [y, w] of [[.215, .72], [.268, 1], [.321, 1], [.374, .8]]) add(chest, shell([[y, .174 + (y - .16) * .16, .137 + (y - .16) * .17, 0, 0, 2.3], [y + .02, .176 + (y - .14) * .16, .139 + (y - .14) * .17, 0, 0, 2.3]], -5.5 * w, 5.5 * w, .026, { nv: 5 }), M.glow);
      emblem(chest, .033, [.092, .305, .190], [-.04, .40, 0]);
      /* ---- Kragen / Halsberge ---- */
      add(torso, shell([[.425, .140, .112], [.47, .124, .108], [.525, .126, .116]], -180, 180, .014), M.iron);
      add(torso, shell([[.43, .152, .126], [.50, .150, .134], [.58, .162, .150]], 56, 304, .018, { tipT: .045 }), M.bronze);
      add(torso, shell([[.425, .150, .130], [.50, .140, .138], [.556, .130, .146]], -44, 44, .016, { tipT: .022 }), M.copper);
      add(torso, shell([[.452, .158, .140], [.496, .152, .146]], -26, 26, .011, { nv: 5, tipB: .012, tipT: -.008 }), M.brass);
      /* ---- Rückenmodul: großer Glut-Kessel mit zwei hohen Schornsteinen (Ofen-/Dampf-Silhouette) ---- */
      add(torso, loft([[.08, .055, .04, 0, -.165, 3], [.13, .115, .08, 0, -.19, 3], [.25, .155, .105, 0, -.205, 3], [.37, .145, .1, 0, -.2, 3], [.45, .095, .065, 0, -.18, 3], [.49, .045, .035, 0, -.165, 3]], { seg: 30 }), M.bronze);
      add(torso, shell([[.15, .132, .088, 0, -.19, 3], [.25, .16, .11, 0, -.206, 3], [.37, .148, .102, 0, -.2, 3]], 122, 238, .016, { tipB: .03 }), M.copper);
      for (const y of [.20, .25, .30, .35]) add(torso, shell([[y, .146, .094, 0, -.196, 3], [y + .02, .15, .098, 0, -.2, 3]], 150, 210, .018, { nv: 5 }), M.glow);
      for (const s of [-1, 1]) {
        // Schornsteine bis über den Helm geführt: Eisenrohr, Messingringe, glühende Mündung
        const ch = grp(torso, s * .108, .43, -.21); ch.rotation.set(-.06, 0, -s * .07);
        add(ch, loft([[-.10, .048, .045, 0, 0, 2.4], [-.06, .064, .058, 0, 0, 2.4], [.05, .05, .05, 0, 0, 2.4], [.22, .046, .046, 0, 0, 2.4], [.30, .058, .058, 0, 0, 2.4], [.33, .068, .068, 0, 0, 2.4], [.40, .064, .064, 0, 0, 2.4], [.435, .058, .058, 0, 0, 2.4], [.445, .046, .046, 0, 0, 2.6]], { seg: 18 }), M.iron);
        for (const y of [.0, .16, .27, .395]) add(ch, loft([[y, .053, .053], [y + .024, .053, .053]], { seg: 18, sub: 1 }), M.brass);
        add(ch, loft([[.437, .05, .05], [.45, .042, .042]], { seg: 16, sub: 1 }), M.glow);
        // Dampfrohr hinten am Kessel
        add(torso, tube([[s * .06, .2, -.295], [s * .11, .16, -.27], [s * .145, .1, -.2]], .018, 12), M.brass);
      }
      emblem(torso, .04, [0, .285, -.318], [0, Math.PI, 0]);

      /* ---- Helm: Kupfer-Kesselhelm mit zwei glutroten Bullaugen, Messingbändern und Atemventil ---- */
      const helm = [[-.035, .054, .06, 0, 0], [-.01, .084, .098, 0, .006, 2.3], [.05, .10, .124, 0, .01, 2.4], [.12, .112, .138, 0, .006, 2.4], [.20, .114, .14, 0, 0, 2.4], [.26, .104, .126, 0, -.004, 2.3], [.31, .078, .096, 0, -.01, 2.2], [.342, .044, .054, 0, -.014], [.352, .014, .018, 0, -.014]];
      add(head, loft(helm, { seg: 30, sub: 4 }), M.copper);
      // Messingbänder um den Kesselhelm
      add(head, shell([[.068, .108, .132, 0, .008, 2.4], [.10, .111, .136, 0, .007, 2.4]], -180, 180, .012, { nu: 30, nv: 3 }), M.brass);
      add(head, shell([[.165, .116, .142, 0, .002, 2.4], [.197, .116, .142, 0, 0, 2.4]], -180, 180, .012, { nu: 30, nv: 3 }), M.brass);
      add(head, shell([[.292, .09, .11, 0, -.008, 2.2], [.318, .076, .094, 0, -.01, 2.2]], -180, 180, .012, { nu: 26, nv: 3 }), M.brass);
      // Braue + Kesseldeckel
      add(head, shell([[.198, .114, .14, 0, .002, 2.4], [.23, .112, .136, 0, 0, 2.3], [.255, .102, .124, 0, -.004, 2.3]], -72, 72, .016, { tipB: -.02, tipT: .014 }), M.bronze);
      add(head, loft([[.33, .05, .05], [.36, .07, .07], [.385, .066, .066], [.40, .036, .036], [.405, .012, .012]], { seg: 22 }), M.brass, [0, 0, -.008]);
      add(head, loft([[-.025, .02, .02], [0, .028, .028], [.035, .024, .024], [.045, .012, .012]], { seg: 14 }), M.iron, [.045, .355, -.02], [.2, 0, .3]);
      // Zwei glutrote Bullaugen (Augen) mit Messingfassung
      for (const s of [-1, 1]) {
        add(head, shell([[.095, .113, .139, 0, .006, 2.4], [.135, .116, .142, 0, .004, 2.4], [.175, .114, .14, 0, .003, 2.4]], s * 12, s * 52, .014, { skew: .02 }), M.bronze);
        add(head, torus(.038, .011, 18), M.brass, [s * .056, .138, .155]);
        add(head, sph(.032, 12), M.glow, [s * .056, .138, .15], null, [1, 1, .62]);
        add(head, torus(.022, .005, 14), M.bronze, [s * .056, .138, .172]);
      }
      // Atemventil / Mundgitter
      add(head, shell([[-.01, .088, .118, 0, .02, 2.3], [.03, .104, .128, 0, .014, 2.4], [.07, .108, .132, 0, .01, 2.4]], -28, 28, .016, { tipB: .02 }), M.bronze);
      for (const y of [.006, .03, .054]) add(head, shell([[y, .1, .13, 0, .012, 2.4], [y + .012, .104, .134, 0, .01, 2.4]], -18, 18, .012, { nv: 3 }), M.glowDim);
      // Seitliche Dampfventile + Nackenschutz
      for (const s of [-1, 1]) {
        add(head, loft([[-.03, .046, .046], [0, .054, .054], [.034, .046, .046], [.044, .026, .026]], { seg: 18 }), M.bronze, [s * .116, .13, -.004], [0, 0, -s * Math.PI / 2]);
        add(head, torus(.032, .008, 16), M.brass, [s * .16, .13, -.004], [0, Math.PI / 2, 0]);
        add(head, loft([[-.004, .016, .016], [.004, .018, .018]], { seg: 12 }), M.glowDim, [s * .164, .13, -.004], [0, 0, -s * Math.PI / 2]);
      }
      add(head, shell([[-.03, .07, .08, 0, .004, 2.3], [.02, .088, .102, 0, .006, 2.3], [.07, .1, .118, 0, .004, 2.3]], 106, 254, .013, { tipB: .02 }), M.iron);

      /* ---- Schultern (asymmetrisch: links große Ofen-Schulter mit Emblem, rechts kompakter) ---- */
      const shL = V(.255, .40, 0), shR = V(-.255, .40, 0);
      const dome = (k, x = 0) => [[-.10 * k, .10 * k, .105 * k, x], [-.04 * k, .112 * k, .115 * k, x], [.02 * k, .108 * k, .112 * k, x], [.07 * k, .08 * k, .088 * k, x], [.10 * k, .025 * k, .03 * k, x]];
      const padL = grp(torso, .275, .42, 0), padR = grp(torso, -.27, .412, 0);
      padL.rotation.z = .16; padR.rotation.z = -.12;
      add(padL, shell([[-.235, .13, .14], [-.14, .148, .15], [-.06, .136, .14]], 28, 152, .016, { tipB: .055 }), M.iron);
      add(padL, shell([[-.14, .152, .158], [-.06, .158, .164]], 20, 160, .018, { tipB: .032 }), M.brass);
      add(padL, shell(dome(1.4), -38, 218, .024, { tipB: .022, nu: 34 }), M.copper);
      add(padL, shell([[.06, .13, .142], [.14, .156, .16], [.215, .2, .175]], 38, 142, .016, { tipT: .055 }), M.bronze);
      add(padL, shell([[.088, .148, .158], [.106, .154, .164]], 48, 132, .011, { nv: 5 }), M.glow);
      emblem(padL, .05, [.192, -.036, 0], [0, Math.PI / 2, 0]);
      add(padR, shell(dome(1.24), -218, 38, .02, { tipB: .028, nu: 34 }), M.copper);
      add(padR, shell([[-.17, .124, .13], [-.06, .136, .14]], -150, -30, .014, { tipB: .032 }), M.iron);
      add(padR, shell([[-.05, .146, .152], [-.03, .148, .154]], -140, -40, .011, { nv: 5, tipB: .022, tipT: -.022 }), M.brass);
      add(padR, shell([[.05, .12, .132], [.135, .146, .152]], -138, -42, .015, { tipT: .045 }), M.bronze);
      add(padR, shell([[.085, .14, .15], [.098, .144, .154]], -128, -52, .01, { nv: 5 }), M.glowDim);
      emblem(padR, .038, [-.16, -.026, 0], [0, -Math.PI / 2, 0]);

      /* ---- Arme (Zwei-Knochen-IK, Ellbogenseite = +Z) ---- */
      const A1 = .295, A2 = .28, L1 = .405, L2 = .405;
      function arm(s) { const u = grp(torso), l = grp(u, 0, -A1, 0);
        add(u, loft([[.075, .02, .02], [.055, .057, .057], [0, .070, .072], [-.09, .060, .064], [-.2, .050, .054], [-.28, .047, .048], [-.325, .036, .036], [-.345, .012, .012]], { fold: [.03, 75] }), M.suit);
        add(u, shell([[-.235, .055, .058], [-.17, .060, .065], [-.10, .066, .071]], -85, 85, .013, { tipB: .02 }), M.bronze);
        add(u, shell([[-.20, .056, .060], [-.185, .058, .062]], -70, 70, .016, { nv: 5 }), M.brass);
        add(l, loft([[.045, .012, .012], [.03, .036, .036], [-.01, .048, .049], [-.08, .052, .054], [-.18, .043, .045], [-.27, .034, .036], [-.295, .028, .03]], { fold: [.02, 80] }), M.suit);
        add(l, shell([[-.055, .049, .055], [.0, .052, .058], [.05, .038, .044]], -75, 75, .015, { tipB: .015, tipT: .012 }), M.iron);
        add(l, shell([[-.255, .042, .044, 0, 0, 2.4], [-.15, .052, .055, 0, 0, 2.4], [-.06, .059, .061, 0, 0, 2.4]], -180, 180, .013, { nu: 32 }), s > 0 ? M.copper : M.bronze);
        add(l, shell([[-.225, .058, .061, 0, 0, 2.4], [-.09, .070, .073, 0, 0, 2.4]], -34, 34, .013, { tipT: .02, tipB: .01 }), s > 0 ? M.brass : M.copper);
        add(l, shell([[-.21, .068, .072, 0, 0, 2.4], [-.12, .078, .081, 0, 0, 2.4]], -5, 5, .008, { nu: 6 }), M.glow);
        add(l, shell([[-.282, .040, .042], [-.248, .044, .046]], -180, 180, .013, { nu: 30, nv: 6 }), M.brass);
        return { u, l }; }
      const armL = arm(1), armR = arm(-1);

      /* ---- Beine (Zwei-Knochen-IK, Füße stehen auf dem Boden) ---- */
      function leg(s) { const u = grp(hips, s * .12, -.03, 0), l = grp(u, 0, -L1, 0), f = grp(fig);
        add(u, loft([[.05, .042, .047], [.02, .08, .088], [-.06, .095, .104], [-.18, .088, .096], [-.32, .070, .076], [-.43, .058, .064], [-.48, .046, .05], [-.505, .015, .015]], { fold: [.028, 55] }), M.suit);
        add(u, shell([[-.36, .072, .080, 0, 0, 2.3], [-.24, .088, .097, 0, 0, 2.3], [-.11, .098, .108, 0, 0, 2.3]], s * 24 - 72, s * 24 + 72, .016, { tipB: .03, tipT: .02 }), M.copper);
        add(u, shell([[-.30, .094, .102, 0, 0, 2.3], [-.17, .107, .117, 0, 0, 2.3]], s * 24 - 20, s * 24 + 20, .010, { tipB: .03, tipT: .02 }), M.brass);
        for (const y of [-.355, -.155]) { const c = sampler([[-.4, .066, .072], [-.1, .094, .103]])((y + .4) / .3); add(u, shell([[y - .012, c[1], c[2]], [y + .012, c[1], c[2]]], -180, 180, .007, { nu: 34, nv: 4 }), M.rubber); }
        add(l, loft([[.05, .015, .015], [.03, .047, .047], [-.02, .060, .063], [-.10, .067, .073, 0, -.012], [-.2, .063, .069, 0, -.014], [-.32, .050, .053], [-.43, .044, .048], [-.475, .03, .03]]), M.suit);
        add(l, shell([[-.075, .064, .068], [0, .070, .078], [.075, .058, .068]], -66, 66, .020, { tipB: .03, tipT: .025 }), M.iron);
        add(l, shell([[-.035, .073, .082], [.03, .071, .082]], -22, 22, .013, { tipB: .02, tipT: .02 }), M.copper);
        add(l, shell([[-.42, .054, .060, 0, .004, 2.4], [-.3, .060, .066, 0, .004, 2.4], [-.17, .070, .079, 0, 0, 2.4], [-.07, .068, .077, 0, 0, 2.4]], -92, 92, .017, { tipT: .035, tipB: -.02 }), M.copper);
        add(l, shell([[-.36, .064, .078, 0, .004, 2.4], [-.14, .077, .093, 0, .002, 2.4]], -6, 6, .010, { nu: 6 }), M.glow);
        add(l, shell([[-.40, .054, .058, 0, -.002], [-.28, .060, .066, 0, -.008], [-.13, .072, .079, 0, -.012]], 104, 256, .012, { tipT: .03 }), M.bronze);
        add(l, shell([[-.43, .056, .060], [-.385, .059, .064]], -180, 180, .014, { nu: 32, nv: 6 }), M.brass);
        add(l, new T.BoxGeometry(.03, .09, .022), M.iron, [s * .045, -.20, -.055], [0, 0, s * .1]);
        // Stiefel
        const F = (k = 0) => [[-.105, .034 + k, .034 + k, 0, -.058, 2.6], [-.09, .05 + k, .052 + k, 0, -.068, 2.8], [-.02, .056 + k, .07 + k, 0, -.086, 2.8], [.05, .06 + k, .056 + k, 0, -.072, 2.8], [.12, .063 + k, .04 + k, 0, -.056, 2.8], [.18, .055 + k, .03 + k, 0, -.046, 2.6], [.205, .03 + k, .017 + k, 0, -.038, 2.4]];
        add(f, loft(F(), { seg: 40 }).rotateX(Math.PI / 2), M.rubber);
        add(f, shell(F(.002).slice(4), 98, 262, .012, { tipB: .03 }).rotateX(Math.PI / 2), M.copper);
        add(f, shell(F(.002).slice(2, 5), 108, 252, .010, { tipT: .01 }).rotateX(Math.PI / 2), M.iron);
        add(f, shell(F(.002).slice(0, 3), 96, 264, .011).rotateX(Math.PI / 2), M.brass);
        add(f, loft([[.05, .054, .060], [.10, .052, .057], [.145, .048, .052], [.165, .032, .032]]), M.suit);
        add(f, extr(spl([[-.05, -.10], [-.06, -.02], [-.068, .11], [-.05, .19], [0, .215], [.05, .19], [.068, .11], [.06, -.02], [.05, -.10], [0, -.115]]), .032, .006).rotateX(Math.PI / 2), M.bronze, [0, .015, 0]);
        add(f, loft([[-.085, .012, .014, 0, 0, 3], [.0, .016, .018, 0, 0, 3], [.07, .010, .012, 0, 0, 3]], { sub: 3 }), M.glow, [0, .085, -.095]);
        return { u, l, f }; }
      const legL = leg(1), legR = leg(-1);

      /* ---- Waffe: SEKTOR-Splitter (Glutflammen-Gewehr, Lauf = +Z) ---- */
      const gun = grp(torso);
      {
        // Gehäuse (dunkler Stahl) + Knochen-Wangen + Glut-Ätzlinien
        add(gun, side(extr(poly([[-.20, .005], [-.19, .075], [-.10, .105], [.12, .105], [.24, .085], [.26, .03], [.22, -.02], [.06, -.025], [-.06, -.03], [-.14, -.02]]), .060, .010)), M.iron);
        for (const s of [-1, 1]) {
          add(gun, side(extr(poly([[-.15, .03], [-.13, .085], [.02, .092], [.16, .078], [.19, .045], [.12, .028], [-.02, .022]]), .012, .004)), M.copper, [s * .032, 0, 0]);
          add(gun, side(extr(poly([[-.10, .070], [-.02, .074], [.10, .064], [.10, .056], [-.02, .063], [-.10, .060]]), .016, .002)), M.glow, [s * .034, 0, 0]);
          add(gun, new T.CylinderGeometry(.011, .011, .012, 10), M.bronze, [s * .040, .045, .10], [0, 0, Math.PI / 2]);
          add(gun, new T.CylinderGeometry(.011, .011, .012, 10), M.bronze, [s * .040, .045, -.085], [0, 0, Math.PI / 2]);
        }
        emblem(gun, .026, [.040, .030, -.02], [0, Math.PI / 2, 0]);
        // Schulterstütze + Schaftkappe + Wangenauflage
        add(gun, side(extr(poly([[-.19, .07], [-.34, .085], [-.355, .07], [-.35, -.03], [-.33, -.04], [-.31, .01], [-.19, .005]]), .042, .008)), M.bronze);
        add(gun, side(extr(poly([[-.34, .098], [-.368, .092], [-.364, -.052], [-.336, -.052]]), .054, .008)), M.rubber);
        add(gun, side(extr(poly([[-.21, .080], [-.325, .092], [-.33, .072], [-.21, .058]]), .052, .006)), M.copper);
        add(gun, side(extr(poly([[-.26, .020], [-.30, .024], [-.30, .040], [-.26, .036]]), .046, .002)), M.brass);
        // Griff + Abzug + Abzugsbügel + Glut-Zelle vor dem Griff
        add(gun, loft([[-.125, .016, .024, 0, -.030, 3], [-.11, .020, .030, 0, -.024, 3], [-.03, .018, .026, 0, -.006, 3], [.02, .020, .030, 0, 0, 3]]), M.rubber);
        add(gun, side(new T.TubeGeometry(new T.CatmullRomCurve3([V(.03, .0, 0), V(.045, -.05, 0), V(.09, -.05, 0), V(.11, -.005, 0)]), 20, .006, 8)), M.bronze);
        add(gun, side(extr(poly([[.036, .045], [.05, .085], [.13, .085], [.145, .04], [.12, .06], [.058, .06]]), .022, .004)), M.brass);
        add(gun, side(extr(poly([[.07, .048], [.112, .048], [.112, .072], [.07, .072]]), .028, .002)), M.glow);
        // Laufmantel mit drei Spulenringen
        add(gun, loft([[.24, .046, .046, 0, 0, 3], [.265, .060, .060, 0, 0, 3], [.295, .054, .054, 0, 0, 3], [.315, .064, .064, 0, 0, 3], [.335, .064, .064, 0, 0, 3], [.345, .050, .050, 0, 0, 3], [.385, .050, .050, 0, 0, 3], [.395, .064, .064, 0, 0, 3], [.415, .064, .064, 0, 0, 3], [.425, .050, .050, 0, 0, 3], [.465, .050, .050, 0, 0, 3], [.475, .064, .064, 0, 0, 3], [.495, .064, .064, 0, 0, 3], [.505, .052, .052, 0, 0, 3], [.53, .048, .048, 0, 0, 3]], { seg: 28, sub: 3 }).rotateX(Math.PI / 2), M.iron);
        for (const z of [.325, .405, .485]) { const coil = add(gun, new T.TorusGeometry(.070, .013, 10, 28), z === .405 ? M.glow : M.glowDim, [0, 0, z]); coil.castShadow = false;
          add(gun, new T.TorusGeometry(.078, .005, 6, 28), M.bronze, [0, 0, z + .024]); add(gun, new T.TorusGeometry(.078, .005, 6, 28), M.bronze, [0, 0, z - .024]); }
        // Mündungsbremse (Sechskant, Knochen) mit Glutkranz
        const brake = add(gun, new T.CylinderGeometry(.058, .064, .088, 6), M.copper, [0, 0, .575], [Math.PI / 2, 0, 0]);
        add(gun, new T.TorusGeometry(.040, .011, 8, 22), M.glow, [0, 0, .622]);
        add(gun, loft([[-.006, .034, .034], [.004, .030, .030], [.012, .016, .016]], { seg: 18 }).rotateX(Math.PI / 2), M.glow, [0, 0, .615]);
        add(gun, new T.BoxGeometry(.012, .012, .05), M.iron, [0, .050, .552]);
        // Unterlauf-Treibstoffkanister mit Knochen-Bändern und Schauglas
        add(gun, loft([[.06, .026, .03, 0, -.085, 2.6], [.075, .037, .037, 0, -.085, 2.6], [.09, .037, .037, 0, -.085, 2.6], [.105, .037, .037, 0, -.085, 2.6], [.12, .037, .037, 0, -.085, 2.6], [.25, .037, .037, 0, -.085, 2.6], [.265, .037, .037, 0, -.085, 2.6], [.28, .037, .037, 0, -.085, 2.6], [.295, .037, .037, 0, -.085, 2.6], [.31, .024, .024, 0, -.088, 2.6], [.32, .016, .016, 0, -.09, 2.6]], { sub: 2 }).rotateX(Math.PI / 2), M.bronze);
        for (const z of [.085, .115, .245, .275]) add(gun, loft([[-.01, .040, .040], [.01, .040, .040]], { sub: 1, seg: 22 }).rotateX(Math.PI / 2), M.copper, [0, -.085, z]);
        add(gun, new T.BoxGeometry(.010, .018, .11), M.glow, [0, -.120, .18]);
        add(gun, side(extr(poly([[-.24, .112], [-.21, .150], [-.06, .150], [-.03, .112]]), .024, .005)), M.bronze);   // Schienenbügel
        add(gun, side(extr(poly([[-.16, .104], [-.15, .138], [-.11, .138], [-.10, .104]]), .022, .004)), M.iron);      // Kimme
        add(gun, side(extr(poly([[.215, .10], [.205, .150], [.225, .156], [.248, .10]]), .020, .004)), M.iron);       // Korn
        add(gun, new T.SphereGeometry(.009, 10, 8), M.glow, [0, .152, .221]);
        // Schlauch vom Kanister zum Gehäuse
        add(gun, tube([[0, -.08, .07], [-.01, -.105, .03], [-.01, -.10, -.04], [0, -.045, -.11], [0, -.01, -.15]], .013, 22), M.rubber);
        add(gun, new T.SphereGeometry(.02, 12, 10), M.brass, [0, -.08, .07]);
        const mz = grp(gun, 0, 0, .628);   // Mündung (Lauf = +Z)
        // Hände greifen um die Achse Y (rechts) bzw. Z (links, Kanister)
        function hand(s) { const h = Object.assign(grp(gun), { name: 'hand' }), R = .034;
          add(h, loft([[-.115, .02, .022], [-.10, .027, .029], [-.07, .028, .036, -s * .004, 0, 2.5], [-.042, .024, .045, -s * .01, 0, 2.8], [-.022, .016, .04, -s * .014, 0, 2.6]]).rotateX(Math.PI / 2), M.rubber);
          for (let i = 0; i < 4; i++) { const y = .03 - i * .0215, p = []; for (let a = 188; a <= [402, 412, 406, 390][i]; a += 22) p.push([Math.sin(a * D) * (R + (a < 215 ? .003 : 0)) * s, y - (a - 188) * .00001, Math.cos(a * D) * R]);
            add(h, tube(p, .0118, 30), M.suit); const e = p[p.length - 1]; add(h, new T.SphereGeometry(.0118, 12, 8), M.suit, e);
            add(h, loft([[-.0095, .006, .007], [0, .009, .012], [.0095, .006, .007]], { seg: 14 }), i % 2 ? M.iron : M.copper, [-s * (R + .008), y, -.004]); }
          const q = []; for (let a = 176; a >= 48; a -= 16) q.push([Math.sin(a * D) * R * s, .024 + (176 - a) * .00014, Math.cos(a * D) * R]); add(h, tube(q, .013, 24), M.suit); add(h, new T.SphereGeometry(.013, 12, 8), M.suit, q[q.length - 1]);
          add(h, loft([[-.09, .014, .022, -s * .018, 0, 3], [-.06, .016, .032, -s * .02, 0, 3], [-.034, .013, .034, -s * .024, 0, 3]]).rotateX(Math.PI / 2), M.brass);
          return h; }
        var hR = hand(1), hL = hand(-1); hR.position.set(0, -.048, -.008); hR.rotation.x = .12;
        hL.position.set(0, -.085, .165); hL.quaternion.setFromRotationMatrix(new T.Matrix4().makeBasis(V(-.8, -.6, 0), V(0, 0, 1), V(-.6, .8, 0)));
        hR.updateMatrix(); hL.updateMatrix(); var wR = V(0, 0, -.10).applyMatrix4(hR.matrix), wL = V(0, 0, -.10).applyMatrix4(hL.matrix);
        var muzzle = mz;
      }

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

      /* ---------- Posen: Bauchlage (P0) -> Schulteranschlag (P1), Lauf wird weltseitig nach +Z gehalten ---------- */
      const P0 = { g: V(-.08, .125, .135) }, P1 = { g: V(-.10, .30, .18) };
      let k = 0, kf = 0;
      const mix = (a, b, kk) => a + (b - a) * (kk === undefined ? k : kk), inv = new T.Matrix4(), _pq = new T.Quaternion(), _wq = new T.Quaternion(), _eu = new T.Euler();
      // Chicken-Tanz: Flügelhand-Ziel (torso-lokal) – Ellbogen seitlich raus, Hand flattert steil auf und ab
      const _zAxis = V(0, 0, 1), _gd = V(), _tR = V(), _tL = V(), _tl = V();
      function wingTarget(s, sh, fl, o) { return o.set(s * (Math.abs(sh.x) + A1 * .34 + A1 * .16 * Math.max(0, fl)), sh.y + A1 * .18 + A1 * .85 * fl, .10 + A1 * .12); }
      const LOCO = window.NULLSPUR_LOCO; let mv = null; // Laufbewegung (Models/js/locomotion.js)
      function foot(L, s, x0, z0, r0, x1, z1, r1, walk, g, air) {
        const ph = g + (s > 0 ? 0 : Math.PI);
        const strideZ = .185 * Math.sin(ph) * walk, strideY = .085 * Math.max(0, Math.cos(ph)) * walk + .14 * air;
        L.f.position.set(mix(x0, x1, kf), strideY, mix(z0, z1, kf) + strideZ + .04 * air);
        L.f.rotation.y = mix(r0, r1, kf); L.f.rotation.x = -.12 * Math.max(0, Math.cos(ph)) * walk - .28 * air;
        if (mv) LOCO.foot(L.f, s, mv);
        const an = V(0, .105, 0).applyQuaternion(L.f.quaternion).add(L.f.position).applyMatrix4(inv);
        const pole = V(Math.sin(L.f.rotation.y), 0, Math.cos(L.f.rotation.y)).applyQuaternion(hips.quaternion.clone().invert());
        ik(L, V(s * .12, -.03, 0), an, pole, L1, L2);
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
        const br = Math.sin(t * 1.7), sw = Math.sin(t * .55), calm = 1 - k * .75;
        hips.position.set(sw * .026 * calm + Math.sin(g) * .012 * walk + dS * .085, mix(.895, .835) + br * .002 - Math.abs(sw) * .006 * calm - Math.abs(Math.cos(g)) * .022 * walk - .11 * st.crouch - .07 * st.land - .02 * air + dn * (-.042 + .05 * Math.abs(Math.cos(dg))), mix(0, -.015) - rec * .022 + dS * .02);
        hips.rotation.set(mix(0, .05) + .05 * walk * dir + dn * .06, mix(-.05, -.24) + sw * .03 * calm + Math.sin(g) * .06 * walk + dS * .42, sw * .03 * calm + Math.sin(g) * .035 * walk + dS * .20);
        torso.rotation.set(mix(.015, .09) + br * .008 - rec * .035 + .06 * walk * dir + .10 * st.crouch + .05 * air + dn * .03 + d2 * .04, mix(.035, -.26) - sw * .03 * calm - Math.sin(g) * .09 * walk - dS * .5, -sw * .035 * calm - dS * .24);
        chest.scale.set(1 + br * .006, 1 + br * .003, 1 + br * .012);
        head.rotation.set(mix(.03, -.05) - br * .006 + .03 * walk * dir + .04 * st.crouch + dn * .05 + d2 * .17, mix(Math.sin(t * .37) * .22, .40) + dS * .20, mix(0, -.06) - dS * .14);
        if (mv) LOCO.body(mv, k, hips, torso, head);
        padL.position.y = .42 + br * .004; padR.position.y = .412 + br * .004;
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
          // Waffe: Pose weich mischen, Lauf pro Frame waagerecht nach +Z (Welt) ausrichten
          gun.position.lerpVectors(P0.g, P1.g, k); if (mv) LOCO.gun(gun.position, mv, k);
          gun.position.x += Math.sin(g) * .012 * walk + dS * .09;
          gun.position.y += br * .004 * calm + Math.sin(g * 2) * .007 * walk - st.crouch * .02 + d2 * .11;
          gun.position.z += mix(.0, .015, k) - rec * .055 + .055 * dir * walk - .03 * st.crouch + .02 * air + dn * .02;
          torso.updateWorldMatrix(true, false);
          torso.getWorldQuaternion(_pq);
          _eu.set(-rec * .15 + mix(.10, -.012, k) + Math.sin(t * 1.7) * .006 * calm + .06 * st.crouch - .05 * air - d2 * .2, mix(.05, 0, k) + Math.sin(t * .8) * .012 * calm + dS * .3, mix(.15, 0, k) + sw * .03 * calm + Math.sin(g) * .05 * walk + dS * .5);
          _wq.setFromEuler(_eu); if (st.aim) _wq.premultiply(st.aim);
          gun.quaternion.copy(_pq.invert().multiply(_wq));
          ik(armR, shR, wR.clone().applyQuaternion(gun.quaternion).add(gun.position), V(mix(-.78, -.72), -.55, mix(-.72, -.36)), A1, A2);
          ik(armL, shL, wL.clone().applyQuaternion(gun.quaternion).add(gun.position), V(mix(.82, .48), -.72, mix(-.58, -.12)), A1, A2);
        }
        hips.updateMatrix(); inv.copy(hips.matrix).invert();
        foot(legL, 1, .185, .045, .28, .18, .25, .06, walk, g, air); foot(legR, -1, -.185, -.035, -.36, -.2, -.24, -.72, walk, g, air);
        for (const c of cloths) { const p = c.g.attributes.position, b = c.b; for (let i = 0; i < p.count; i++) { const j = i * 3, q = Math.max(0, .05 - b[j + 1]) / c.len, w = Math.sin(t * 1.5 - q * 3 + c.ph + b[j] * 9) * .012 * q; p.array[j] = b[j] * (1 + .10 * q * k) + w * .6 - sw * .02 * q * calm; p.array[j + 2] = b[j + 2] + w - q * q * k * .15 + q * .05 * walk * dir + q * .05 * air; p.array[j + 1] = b[j + 1] + q * q * k * .05 + q * q * air * .10; } p.needsUpdate = true; c.g.computeVertexNormals(); }
        M.glow.emissiveIntensity = 1.45 + .22 * Math.sin(t * 2.3) + k * .55 + rec * 3.6;
        M.glowDim.emissiveIntensity = .70 + .20 * Math.sin(t * 1.3 + 1) + k * .5 + rec * 2.4;
      }

      return { height: 1.74, centerY: .98, muzzle: muzzle, update: update };
    }
  });
})();
