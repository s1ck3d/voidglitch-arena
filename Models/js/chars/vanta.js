/* VANTA-7 · Sturmfalke – Gepanzerte Sturmjägerin der Küstenwache von Port Halcyon
   Neu aufgebaut im ODRA-Stil (prozedurale Loft-/Shell-Panzerplatten, Zwei-Knochen-IK für Arme und
   Beine, animierte Stoffbahnen). Große, schlanke Sturmrüstung in Schiefer (0x3d444f / 0x22262e)
   mit hellen Lilag-Violettplatten (0xcfc4e0), violetten Kanten (0x6a3fa6) und Giftgelb-Leuchtakzenten
   (0xd8f22a / 0xe9ff3a). Falkenhelm mit Schnabelvisier und langem Federkamm; Flügelpack mit zwei
   Kaltgastriebwerken, großen schwingenden Flügelklingen (Giftgelb-Spitzen) und zwei langen
   Schwanzfedern. Waffe "Wespenstich": Rail-Karabiner mit Doppelschiene, Leuchtkanal, Zielfernrohr
   und Wespenstachel-Mündung (Lauf = +Z, wird pro Frame weltseitig nach +Z ausgerichtet).
   Schuss "Wespenstich": Kapsel-Bolzen mit Halo (effects.js, "bolt"). */
(function () {
  const GC = window.GC;
  GC.register({
    id: 'vanta',
    name: 'VANTA-7',
    subtitle: 'Sturmfalke',
    desc: 'VANTA-7 ist die gepanzerte Sturmjägerin der Küstenwache von Port Halcyon. Ihr Falkenhelm und das Flügelpack mit den beiden Kaltgastriebwerken machen sie zur schnellsten Jägerin der Küste. Aus ihrer Rail-Karabiner Wespenstich schlägt sie blitzende Kapselbolzen, die jede Deckung durchschlagen.',
    weapon: 'Wespenstich · Rail-Karabiner',
    accent: '#d8f22a',
    accent2: '#8a5fd0',
    shot: { name: 'Wespenstich', type: 'bolt', color: 0x7ffcf0, sound: 'bolt', cd: 0.28, life: 0.9, speed: 54, flash: 0.5 },

    build: function (T, parent) {
      const V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z), D = Math.PI / 180;

      /* ---------- Texturen (prozedural, offline) ---------- */
      let seed = 43; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
      function tex(n, draw, rx = 1, ry = 1, color = false) { const c = document.createElement('canvas'); c.width = c.height = n; draw(c.getContext('2d'), n); const t = new T.CanvasTexture(c); t.wrapS = t.wrapT = T.RepeatWrapping; t.repeat.set(rx, ry); t.anisotropy = 8; if (color) t.colorSpace = T.SRGBColorSpace; return t; }
      const weave = tex(64, (g, n) => { for (let y = 0; y < n; y += 8) for (let x = 0; x < n; x += 8) { const a = ((x + y) / 8) % 2; g.fillStyle = a ? '#ccc' : '#555'; g.fillRect(x, y, 8, 8); g.fillStyle = a ? '#fff' : '#888'; a ? g.fillRect(x, y + 2, 8, 3) : g.fillRect(x + 2, y, 3, 8); } }, 14, 14);
      const wear = tex(512, (g, n) => { g.fillStyle = '#b0b0b0'; g.fillRect(0, 0, n, n); for (let i = 0; i < 900; i++) { const v = 135 + rnd() * 90 | 0; g.fillStyle = `rgba(${v},${v},${v},.25)`; g.beginPath(); g.arc(rnd() * n, rnd() * n, rnd() * 22, 0, 7); g.fill(); }
        for (let i = 0; i < 170; i++) { g.strokeStyle = `rgba(255,255,255,${rnd() * .5})`; g.lineWidth = rnd() * 1.4; const x = rnd() * n, y = rnd() * n; g.beginPath(); g.moveTo(x, y); g.lineTo(x + rnd() * 46 - 23, y + rnd() * 30 - 15); g.stroke(); }
        // Salz-/Korrosionsspritzer der Küstenwache
        for (let i = 0; i < 50; i++) { g.fillStyle = `rgba(210,225,225,${.05 + rnd() * .10})`; g.beginPath(); g.arc(rnd() * n, rnd() * n, 10 + rnd() * 34, 0, 7); g.fill(); } });

      /* ---------- Materialien (Petrol-Stahl, Elfenbein-Keramik, Koralle, Cyan-Glut) ---------- */
      const DS = T.DoubleSide, std = o => new T.MeshStandardMaterial({ side: DS, ...o });
      const M = {
        slate: std({ color: 0x3d444f, roughness: .38, metalness: .78, roughnessMap: wear }),
        darkSlate: std({ color: 0x22262e, roughness: .46, metalness: .8, roughnessMap: wear }),
        steel: std({ color: 0x808a96, roughness: .3, metalness: .95, roughnessMap: wear }),
        lilac: new T.MeshPhysicalMaterial({ side: DS, color: 0xcfc4e0, roughness: .42, metalness: .25, roughnessMap: wear, clearcoat: .35, clearcoatRoughness: .3 }),
        violet: std({ color: 0x6a3fa6, roughness: .4, metalness: .65, roughnessMap: wear }),
        cloth: std({ color: 0x241d33, roughness: .93, bumpMap: weave, bumpScale: .85 }),
        rubber: std({ color: 0x111018, roughness: .84 }),
        visor: new T.MeshPhysicalMaterial({ side: DS, color: 0x080614, roughness: .10, metalness: .5, clearcoat: 1 }),
        glow: std({ color: 0x2a2e06, emissive: 0xd8f22a, emissiveIntensity: 1.3, roughness: .3 }),
        glowDim: std({ color: 0x22260a, emissive: 0xb6d61e, emissiveIntensity: .66, roughness: .38 }),
        toxic: std({ color: 0x2e3006, emissive: 0xe9ff3a, emissiveIntensity: 2.0, roughness: .4 }),
        thrust: std({ color: 0x2a2e06, emissive: 0xd8f22a, emissiveIntensity: 1.8, roughness: .3 }),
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
      function add(par, g, m, p, r, s) { const o = new T.Mesh(g, m); if (p) o.position.set(...p); if (r) o.rotation.set(...r); if (s) o.scale.set(...s); o.castShadow = o.receiveShadow = m !== M.glow && m !== M.glowDim && m !== M.toxic && m !== M.thrust; par.add(o); return o; }
      const grp = (par, x = 0, y = 0, z = 0) => { const g = new T.Group(); g.position.set(x, y, z); par.add(g); return g; };
      const sph = (r, ws = 16, hs = 12) => new T.SphereGeometry(r, ws, hs);
      /* Falken-Sigil der Küstenwache: Doppel-Chevron (Schwinge) mit Korallenkern und Cyan-Punkt */
      function sigil(par, s, p, r) { const g = grp(par, ...p); g.rotation.set(...r); g.scale.setScalar(s);
        add(g, extr(poly([[-.95, .22], [0, -.55], [.95, .22], [.62, .34], [0, -.12], [-.62, .34]]), .16, .04, 4), M.darkSlate);
        add(g, extr(poly([[-.74, .40], [0, -.02], [.74, .40], [.54, .50], [0, .20], [-.54, .50]]), .27, .032, 4), M.lilac, [0, 0, .035]);
        add(g, extr(poly([[-.34, .46], [0, .26], [.34, .46], [0, .36]]), .34, .02, 4), M.toxic, [0, 0, .07]);
        add(g, extr(poly([[-.14, .16], [0, .02], [.14, .16], [0, .10]]), .34, .02, 4), M.glow, [0, 0, .07]);
        return g; }
      /* wehendes Stoffstück (Basis-Positionen merken, update verformt nach) */
      const cloths = [];
      function clothStrip(par, secs, a0, a1, m, { tipB = .05, ripple = .05, nu = 24, nv = 22 } = {}) { const g = shell(secs, a0, a1, .006, { tipB, nu, nv });
        const ys = secs.map(s => s[0]), y0 = Math.max(...ys), len = y0 - Math.min(...ys), p = g.attributes.position;
        for (let i = 0; i < p.count; i++) { const k = Math.max(0, y0 - p.getY(i)) / len, a = Math.atan2(p.getX(i), p.getZ(i)), f = 1 + ripple * k * Math.sin(a * 13); p.setX(i, p.getX(i) * f); p.setZ(i, p.getZ(i) * f); }
        add(par, g, m).castShadow = true; cloths.push({ g, b: p.array.slice(), len, ph: a0, y0 }); return g; }

      /* ---------- Figur (Ursprung auf dem Boden, blickt nach +Z) ---------- */
      const fig = grp(parent, 0, 0, 0), hips = grp(fig, 0, 1.085, 0), torso = grp(hips, 0, .085, 0), head = grp(torso, 0, .53, .012);
      torso.scale.set(.97, 1.02, .97); // Sturmfalke: schlank und hoch

      /* ---- Becken / Gürtel / Faltenrock (Tassets) ---- */
      add(hips, loft([[-.13, .056, .068], [-.085, .142, .112], [-.02, .178, .13], [.055, .174, .126], [.115, .158, .114]], { fold: [.012, 60] }), M.cloth);
      add(hips, shell([[.03, .176, .130, 0, 0, 2.35], [.095, .166, .122, 0, 0, 2.35]], -180, 180, .016), M.steel);
      add(hips, shell([[-.06, .092, .122], [-.012, .15, .138], [.08, .158, .14]], -30, 30, .022, { tipB: .05 }), M.lilac);
      add(hips, shell([[-.105, .075, .114], [-.02, .134, .134], [.075, .146, .14]], -13, 13, .012, { tipB: .035 }), M.violet);
      sigil(hips, .034, [0, .028, .168], [-.05, 0, 0]);
      for (const s of [-1, 1]) {
        // Seitliche Tassets (dreilagig: Platte, Petrol, Elfenbein-Kante) + Korallenschlitz + Cyan-Spalt
        add(hips, shell([[-.27, .236, .168], [-.10, .214, .156], [.07, .18, .134]], s * 90 - 50, s * 90 + 50, .013, { tipB: .045 }), M.darkSlate);
        add(hips, shell([[-.245, .23, .165], [-.09, .208, .153], [.065, .178, .132]], s * 90 - 40, s * 90 + 40, .020, { tipB: .05 }), M.slate);
        add(hips, shell([[-.225, .238, .172], [-.145, .228, .166]], s * 90 - 34, s * 90 + 34, .011, { tipB: .04 }), M.lilac);
        add(hips, shell([[-.20, .246, .18], [-.18, .248, .182]], s * 90 - 20, s * 90 + 20, .010, { nv: 5 }), M.glow);
        add(hips, shell([[-.15, .244, .178], [-.045, .228, .168]], s * 90 - 5, s * 90 + 5, .026, { nv: 6, tipB: .01 }), M.toxic);
        add(hips, shell([[-.13, .242, .176], [-.06, .23, .17]], s * 90 + 16, s * 90 + 22, .026, { nu: 6 }), M.violet);
        // Frontschöße (zweigeteilt)
        add(hips, shell([[-.235, .196, .152, 0, 0, 2.3], [-.08, .186, .148, 0, 0, 2.3], [.07, .172, .132, 0, 0, 2.3]], s * 2.5, s * 38, .021, { tipB: .05 }), M.slate);
        add(hips, shell([[-.20, .206, .162, 0, 0, 2.3], [-.12, .198, .156, 0, 0, 2.3]], s * 5, s * 34, .011, { tipB: .035 }), M.lilac);
        add(hips, shell([[-.105, .196, .154, 0, 0, 2.3], [-.02, .18, .14, 0, 0, 2.3]], s * 14, s * 20, .030, { nu: 6 }), M.violet);
        // Rückenschöße
        add(hips, shell([[-.24, .21, .16, 0, -.01], [-.09, .195, .15, 0, -.01], [.065, .172, .13, 0, 0]], s * 100 + 180, s * 148 + 180, .019, { tipB: .045 }), M.slate);
        add(hips, shell([[-.205, .218, .168, 0, -.01], [-.14, .208, .16, 0, -.01]], s * 104 + 180, s * 142 + 180, .010, { tipB: .03 }), M.lilac);
        // Energiezellen am Gürtel
        const cell = grp(hips, s * .115, .045, -.145); cell.rotation.set(-.16, 0, s * .13);
        add(cell, loft([[-.085, .026, .026, 0, 0, 2.4], [-.07, .04, .04, 0, 0, 2.4], [.045, .04, .04, 0, 0, 2.4], [.062, .026, .026, 0, 0, 2.4]]), M.darkSlate);
        add(cell, loft([[-.012, .042, .042], [.014, .042, .042]], { sub: 1, seg: 22 }), M.glowDim);
        add(cell, loft([[.03, .042, .042], [.042, .042, .042]], { sub: 1, seg: 22 }), M.violet);
      }
      // Stoffstreifen unter dem Panzerrock (flattert)
      clothStrip(hips, [[-.40, .12, .025, 0, .118], [-.2, .14, .03, 0, .118], [.05, .16, .035, 0, .10]], -20, 20, M.cloth, { tipB: .04, ripple: .08, nu: 16 });
      clothStrip(hips, [[-.42, .185, .155, 0, -.055], [-.2, .196, .152, 0, -.03], [.05, .164, .12, 0, 0]], 150, 210, M.cloth, { tipB: .05, ripple: .06 });

      /* ---- Rumpf: Kern, Bauchlamellen, Petrol-Kürass mit Elfenbein-Chevron, Leuchtleisten, Rücken ---- */
      const body = [[-.07, .16, .115], [.03, .148, .108], [.13, .162, .12], [.25, .195, .142], [.35, .205, .15], [.43, .175, .125], [.48, .11, .096], [.53, .08, .076], [.60, .07, .07], [.64, .066, .066]];
      add(torso, loft(body, { seg: 40 }), M.cloth);
      const chest = grp(torso);
      for (let i = 0; i < 3; i++) { const y = -.025 + i * .054, w = .158 + i * .010; add(chest, shell([[y, w, .114 + i * .005, 0, 0, 2.3], [y + .05, w + .006, .118 + i * .006, 0, 0, 2.3]], -54 + i * 3, 54 - i * 3, .014, { tipB: .014, tipT: -.014 }), i % 2 ? M.darkSlate : M.steel); }
      for (const s of [-1, 1]) {
        const o = s * 4.5, e = s * 82, pec = [[.165, .172, .136, 0, 0, 2.4], [.235, .198, .158, 0, 0, 2.4], [.32, .208, .168, 0, 0, 2.4], [.39, .196, .154, 0, 0, 2.4], [.45, .156, .12, 0, 0, 2.3]];
        add(chest, shell(pec, o, e, .024, { skew: .05 }), M.slate);
        // Elfenbein-Chevron (Schwinge) + Korallen-Unterstrich
        add(chest, shell([[.215, .206, .166, 0, 0, 2.4], [.285, .213, .173, 0, 0, 2.4], [.345, .208, .166, 0, 0, 2.4]], s * 6, s * 52, .033, { skew: s * -.016 + .066, tipB: .012, tipT: -.012 }), M.lilac);
        add(chest, shell([[.158, .196, .156, 0, 0, 2.4], [.198, .204, .164, 0, 0, 2.4]], s * 7, s * 50, .029, { skew: .058, tipB: .006, tipT: -.006 }), M.violet);
        add(chest, shell([[.352, .20, .158, 0, 0, 2.4], [.392, .196, .154, 0, 0, 2.4]], s * 10, s * 56, .029, { skew: .036 }), M.steel);
        add(chest, shell([[.235, .212, .172, 0, 0, 2.4], [.248, .215, .175, 0, 0, 2.4]], s * 56, s * 78, .031, { skew: .02, nv: 6 }), M.glow);
        add(chest, shell([[.05, .158, .118], [.14, .174, .13], [.22, .196, .148]], s * 64, s * 114, .013), M.darkSlate);
        add(chest, shell([[.14, .172, .128, 0, 0, 2.3], [.28, .206, .16, 0, 0, 2.3], [.39, .198, .15, 0, 0, 2.3], [.45, .146, .112, 0, 0, 2.3]], s * 94, s * 176, .019), M.slate);
        add(chest, shell([[.20, .20, .156, 0, 0, 2.3], [.29, .21, .166, 0, 0, 2.3]], s * 104, s * 150, .012, { skew: .04 }), M.lilac);
        add(chest, shell([[.40, .17, .13, 0, 0, 2.3], [.44, .15, .116, 0, 0, 2.3]], s * 100, s * 166, .030, { skew: .02 }), M.violet);
        add(torso, tube([[s * .085, .2, -.215], [s * .17, .12, -.195], [s * .185, .04, -.11], [s * .165, -.025, -.08]], .013), M.rubber);
      }
      // Brustbein: Stahlspine mit drei Leuchtbalken
      add(chest, shell([[.15, .162, .13, 0, 0, 2.3], [.26, .202, .164, 0, 0, 2.3], [.39, .198, .156, 0, 0, 2.3], [.46, .152, .12, 0, 0, 2.3]], -5.5, 5.5, .026), M.steel);
      for (const [y, m, w] of [[.225, M.glow, 1], [.272, M.toxic, .8], [.318, M.glow, 1]]) add(chest, shell([[y, .174 + (y - .15) * .19, .143 + (y - .15) * .18, 0, 0, 2.3], [y + .018, .176 + (y - .13) * .19, .145 + (y - .13) * .18, 0, 0, 2.3]], -3.6 * w, 3.6 * w, .031, { nv: 5 }), m);
      sigil(chest, .036, [-.122, .335, .192], [-.05, -.46, 0]);
      /* ---- Kragen / Halsberge ---- */
      add(torso, shell([[.465, .128, .108], [.515, .11, .104], [.565, .112, .11]], -180, 180, .015), M.steel);
      add(torso, shell([[.47, .146, .126], [.545, .142, .134], [.62, .154, .148]], 52, 308, .019, { tipT: .05 }), M.slate);
      add(torso, shell([[.465, .144, .132], [.54, .134, .14], [.60, .124, .148]], -46, 46, .017, { tipT: .024 }), M.lilac);
      add(torso, shell([[.495, .152, .142], [.54, .146, .148]], -26, 26, .012, { nv: 5, tipB: .014, tipT: -.01 }), M.violet);
      for (const s of [-1, 1]) add(torso, new T.BoxGeometry(.012, .036, .014), M.glow, [s * .05, .535, .142], [.12, s * .2, 0]);

      /* ---- Flügelpack mit zwei Kaltgastriebwerken + Flügelklingen ---- */
      add(torso, loft([[.12, .06, .04, 0, -.155, 3], [.16, .112, .062, 0, -.168, 3], [.30, .128, .078, 0, -.178, 3], [.42, .104, .064, 0, -.172, 3], [.48, .052, .032, 0, -.158, 3]], { seg: 44 }), M.slate);
      add(torso, shell([[.16, .108, .064, 0, -.164, 3], [.29, .126, .08, 0, -.18, 3], [.43, .096, .064, 0, -.172, 3]], 146, 214, .015, { tipB: .03 }), M.lilac);
      for (const y of [.20, .25, .30]) add(torso, shell([[y, .118, .072, 0, -.172, 3], [y + .022, .122, .076, 0, -.176, 3]], 164, 196, .021, { nv: 5 }), M.glowDim);
      sigil(torso, .036, [0, .385, -.254], [0, Math.PI, 0]);
      const engines = []; const vanes = [];
      for (const s of [-1, 1]) {
        const pod = grp(torso, s * .158, .305, -.245); pod.rotation.set(-.20, s * .07, s * .05);
        add(pod, loft([[.105, .064, .064], [.085, .078, .078], [.02, .08, .08], [-.04, .074, .074], [-.10, .064, .064], [-.13, .058, .058], [-.17, .064, .064], [-.212, .074, .074]], { seg: 28, sub: 2 }).rotateX(Math.PI / 2), M.steel);
        add(pod, shell([[.09, .078, .078], [0, .083, .083], [-.085, .072, .072]], -180, 180, .010, { nu: 28 }), M.slate);
        add(pod, new T.TorusGeometry(.066, .011, 6, 16), M.lilac, [0, 0, .102]);
        add(pod, loft([[-.004, .06, .06], [.004, .06, .06]], { sub: 1, seg: 26 }).rotateX(Math.PI / 2), M.rubber, [0, 0, .088]);
        add(pod, new T.TorusGeometry(.034, .008, 6, 16), M.glow, [0, 0, .094]);
        add(pod, loft([[0, .026, .026], [.05, .005, .005]], { seg: 18, sub: 2 }).rotateX(Math.PI / 2), M.steel, [0, 0, .09]);
        add(pod, new T.TorusGeometry(.062, .009, 6, 16), M.violet, [0, 0, -.205]);
        const th = add(pod, loft([[-.014, .056, .056], [.0, .048, .048], [.014, .03, .03]], { seg: 22 }).rotateX(Math.PI / 2), M.thrust, [0, 0, -.215]); th.castShadow = false;
        add(pod, new T.TorusGeometry(.036, .006, 6, 16), M.glow, [0, 0, -.212]);
        for (const s2 of [-1, 1]) add(pod, side(extr(poly([[-.13, .04], [-.17, .092], [-.05, .092], [.06, .062], [.05, .04]]), .016, .004)), s2 > 0 ? M.violet : M.slate, [s2 * .078, 0, 0]);
        // Kein eigenes PointLight: zwei Triebwerkslichter würden beim Figurwechsel
        // die Zahl sichtbarer Punktlichter und damit die Shader-Programme ändern.
        // Das emissive Triebwerk bleibt die sichtbare Glut; die Animation läuft weiter.
        engines.push({ glow: th, side: s });
        // angelegte Flügelklingen (zwei je Seite), schwingen bei Sprung/Rückstoß auf
        const vane = grp(torso, s * .085, .43, -.22);
        add(vane, side(extr(spl([[.07, .0], [-.02, .19], [-.14, .38], [-.31, .58], [-.40, .68], [-.335, .55], [-.235, .38], [-.145, .18], [-.10, .0]]), .024, .005)), M.lilac, [s * .085, 0, 0], [0, 0, -s * .30]);
        add(vane, side(extr(spl([[.02, .03], [-.08, .15], [-.21, .29], [-.34, .46], [-.28, .345], [-.18, .21], [-.11, .04]]), .02, .004)), M.slate, [s * .11, -.012, 0], [0, 0, -s * .44]);
        add(vane, side(extr(spl([[-.30, .555], [-.40, .68], [-.355, .565], [-.32, .53]]), .03, .004)), M.glow, [s * .085, 0, 0], [0, 0, -s * .30]);
        add(vane, side(extr(spl([[-.16, .41], [-.31, .58], [-.40, .66], [-.34, .555], [-.24, .43]]), .028, .004)), M.violet, [s * .088, 0, 0], [0, 0, -s * .30]);
        vane.userData = { side: s }; vanes.push(vane);
      }

      // Zwei lange Falken-Schwanzfedern (Schiefer, Violett, Giftgelb-Spitze) für die Flug-Silhouette
      for (const s of [-1, 1]) {
        add(torso, side(extr(spl([[-.10, .16], [-.26, .08], [-.46, -.06], [-.60, -.26], [-.64, -.42], [-.52, -.26], [-.36, -.12], [-.16, .04]]), .026, .005)), M.slate, [s * .07, 0, 0], [0, 0, s * .08]);
        add(torso, side(extr(spl([[-.52, -.18], [-.60, -.28], [-.64, -.42], [-.56, -.30], [-.48, -.22]]), .032, .004)), M.glowDim, [s * .07, 0, 0], [0, 0, s * .08]);
        add(torso, side(extr(spl([[-.22, .09], [-.40, -.04], [-.56, -.22], [-.45, -.12], [-.29, .0]]), .032, .004)), M.violet, [s * .07, 0, 0], [0, 0, s * .08]);
      }

      /* ---- Falkenhelm: Visierband mit Giftgelb-Augenschlitzen, Lilag-Schnabel, Federkamm ---- */
      add(head, loft([[-.03, .066, .07], [.02, .088, .092], [.10, .102, .112], [.19, .106, .12], [.255, .096, .11], [.30, .07, .082], [.33, .034, .04]], { seg: 36 }), M.darkSlate);
      add(head, shell([[.085, .102, .116], [.15, .111, .127], [.215, .104, .12]], -68, 68, .016), M.visor);
      for (const s of [-1, 1]) {
        add(head, shell([[.150, .108, .128], [.181, .108, .131]], s * 12, s * 50, .022, { bend: .014, nv: 8 }), M.glow);
        add(head, shell([[.118, .11, .127], [.13, .112, .129]], s * 52, s * 64, .020, { nu: 8, nv: 5 }), M.glowDim);
        add(head, shell([[.014, .094, .10], [.10, .11, .12], [.19, .11, .126]], s * 14, s * 86, .018, { skew: s * .03 }), M.slate);
        add(head, shell([[.055, .106, .12], [.14, .112, .13]], s * 30, s * 74, .026, { skew: s * .02, nu: 12 }), M.violet);
        const td = grp(head, s * .111, .128, .012); td.rotation.y = s * Math.PI / 2;
        add(td, new T.CylinderGeometry(.032, .034, .018, 20).rotateX(Math.PI / 2), M.steel);
        add(td, new T.TorusGeometry(.017, .005, 6, 16), M.glow, [0, 0, .01]);
        add(td, new T.TorusGeometry(.031, .005, 6, 16), M.lilac, [0, 0, .006]);
        add(head, side(extr(poly([[s * .02, .064], [s * .078, .052], [s * .092, .02], [s * .04, .014]]), .014, .004)), M.darkSlate, [0, 0, .088]);
        add(head, new T.BoxGeometry(.034, .012, .012), M.glow, [s * .042, .03, .108], [.25, s * .2, 0]);
      }
      // Schnabelvisier (Elfenbein) + Stahlunterseite + Korallenspitze
      const beak = grp(head, 0, .012, 0);
      add(beak, side(extr(spl([[.075, .155], [.135, .128], [.19, .082], [.228, .04], [.212, .012], [.165, -.002], [.11, -.018], [.075, .02], [.082, .095]]), .078, .014)), M.lilac);
      add(beak, side(extr(spl([[.10, -.008], [.17, .0], [.214, .014], [.20, -.012], [.16, -.03], [.10, -.03]]), .05, .008)), M.steel, [0, -.004, 0]);
      add(beak, side(extr(spl([[.19, .07], [.232, .04], [.214, .008], [.195, .03]]), .058, .008)), M.violet, [0, .002, 0]);
      add(beak, new T.BoxGeometry(.02, .012, .03), M.toxic, [0, .076, .112], [.5, 0, 0]);
      // Braue + Krone + Korallenstreifen + Nackenplatte
      add(head, shell([[.202, .113, .126], [.237, .109, .124], [.265, .096, .112]], -76, 76, .020, { tipB: -.020, tipT: .018, bend: .01 }), M.lilac);
      add(head, shell([[.205, .112, .127], [.268, .106, .12], [.318, .08, .096], [.338, .04, .054]], 70, 290, .015), M.slate);
      add(head, shell([[.252, .102, .118], [.305, .078, .096], [.334, .042, .058]], -10, 10, .013, { tipT: .006 }), M.violet);
      add(head, shell([[.0, .092, .097], [.12, .11, .122], [.22, .108, .12]], 94, 266, .016), M.slate);
      add(head, shell([[.03, .102, .108], [.13, .116, .128], [.19, .114, .126]], 150, 210, .012, { skew: .05 }), M.lilac);
      add(head, shell([[.07, .116, .128], [.085, .118, .13]], 168, 192, .022, { nv: 5 }), M.glow);
      add(head, shell([[.16, .122, .134], [.178, .124, .136]], 168, 192, .022, { nv: 5 }), M.glow);
      // Federkamm (zwei Klingen + Korallenkiel), neigt sich leicht bei Bewegung
      const crest = grp(head, 0, .0, 0);
      add(crest, side(extr(spl([[.10, .295], [.16, .33], [.06, .35], [-.11, .38], [-.32, .45], [-.23, .38], [-.10, .34], [-.02, .30]]), .026, .006)), M.lilac);
      add(crest, side(extr(spl([[-.03, .29], [-.10, .307], [-.26, .327], [-.17, .302], [-.09, .289]]), .036, .006)), M.slate);
      add(crest, side(extr(spl([[-.09, .36], [-.31, .44], [-.26, .40], [-.14, .36]]), .032, .004)), M.glow);
      for (const s of [-1, 1]) add(crest, side(extr(spl([[-.02, .273], [-.08, .296], [-.19, .315], [-.12, .291], [-.06, .273]]), .014, .004)), M.steel, [s * .034, 0, 0], [0, s * .14, 0]);

      /* ---- Schultern: links große Falkenflügel-Schulter, rechts schlanke Platte ---- */
      const padL = grp(torso, .285, .445, 0); padL.rotation.z = .18;
      add(padL, shell([[-.055, .09, .098], [0, .128, .132], [.06, .138, .142], [.115, .116, .122], [.155, .07, .078], [.18, .03, .036]], -180, 180, .022, { tipB: -.03, tipT: .03, nu: 34 }), M.darkSlate);
      add(padL, shell([[-.06, .094, .102], [-.01, .13, .136], [.05, .14, .146], [.105, .12, .126], [.148, .074, .082], [.175, .032, .04]], -180, 180, .022, { tipT: .03, nu: 34, nv: 18 }), M.slate);
      add(padL, shell([[-.068, .098, .106], [-.02, .136, .142], [.012, .142, .148]], -180, 180, .016, { nu: 34, nv: 8 }), M.violet);
      add(padL, shell([[.10, .124, .13], [.15, .078, .086], [.182, .03, .04]], -180, 180, .014, { tipT: .034, nu: 30 }), M.steel);
      add(padL, shell([[-.03, .138, .146], [.07, .146, .154]], 100, 262, .014, { nu: 26, nv: 8 }), M.lilac);
      add(padL, shell([[.02, .148, .156], [.04, .15, .158]], 200, 250, .014, { nu: 20, nv: 5 }), M.glow);
      sigil(padL, .05, [.012, .07, .16], [-.12, .06, 0]);
      // Flügelklingen der Schulter
      add(padL, side(extr(spl([[.085, .11], [.04, .23], [-.04, .33], [-.15, .41], [-.09, .31], [-.055, .22], [-.03, .12]]), .022, .005)), M.lilac, [.08, 0, 0], [0, 0, -.06]);
      add(padL, side(extr(spl([[.02, .13], [-.03, .24], [-.13, .34], [-.26, .43], [-.18, .33], [-.11, .23], [-.08, .11]]), .020, .005)), M.lilac, [.135, -.008, 0], [0, 0, .10]);
      add(padL, side(extr(spl([[-.05, .09], [-.12, .19], [-.25, .28], [-.34, .33], [-.25, .25], [-.19, .17], [-.15, .07]]), .022, .005)), M.slate, [.105, -.01, 0], [0, 0, .24]);
      add(padL, side(extr(spl([[-.25, .28], [-.34, .33], [-.29, .27], [-.24, .25]]), .026, .004)), M.violet, [.105, -.01, 0], [0, 0, .24]);
      add(padL, side(extr(spl([[-.15, .41], [-.09, .31], [-.085, .28], [-.11, .33]]), .026, .004)), M.violet, [.08, 0, 0], [0, 0, -.06]);

      const padR = grp(torso, -.275, .435, 0); padR.rotation.z = -.13;
      add(padR, shell([[-.05, .086, .094], [0, .112, .118], [.055, .12, .126], [.105, .10, .108], [.14, .06, .068], [.16, .028, .034]], -180, 180, .020, { tipB: -.026, tipT: .026, nu: 32 }), M.darkSlate);
      add(padR, shell([[-.054, .09, .098], [-.008, .114, .12], [.05, .122, .128], [.098, .104, .112], [.134, .064, .072], [.156, .03, .036]], -180, 180, .020, { tipT: .026, nu: 32, nv: 18 }), M.slate);
      add(padR, shell([[-.06, .092, .1], [-.015, .118, .124], [.014, .124, .13]], -180, 180, .014, { nu: 32, nv: 8 }), M.violet);
      add(padR, shell([[.092, .108, .116], [.134, .068, .076], [.158, .03, .036]], -180, 180, .013, { tipT: .03, nu: 28 }), M.steel);
      add(padR, shell([[-.02, .12, .128], [.06, .128, .134]], 110, 250, .013, { nu: 24, nv: 8 }), M.lilac);
      add(padR, shell([[.03, .13, .137], [.048, .132, .139]], 200, 245, .013, { nu: 18, nv: 5 }), M.glow);
      sigil(padR, .04, [-.01, .062, .14], [-.12, -.05, 0]);

      /* ---- Arme (A1 .33, A2 .31) ---- */
      const A1 = .33, A2 = .31;
      function hand(par, s) { const h = Object.assign(grp(par, 0, 0, 0), { name: 'hand' });
        add(h, loft([[-.082, .028, .034], [-.05, .036, .042], [.02, .04, .046], [.045, .03, .036], [.05, .014, .018]], { seg: 16 }), s > 0 ? M.slate : M.darkSlate);
        add(h, shell([[-.07, .038, .044], [-.02, .042, .048], [.03, .032, .04]], s * 120 - 70, s * 120 + 70, .008, { nu: 14, nv: 10 }), M.lilac);
        add(h, new T.BoxGeometry(.064, .012, .024), M.rubber, [0, .002, .006]);
        for (let i = 0; i < 4; i++) { const z = -.03 + i * .019, a = .07 + i * .012, f = grp(h, -s * .036, -.004, z); f.rotation.z = s * .4;
          add(f, new T.CapsuleGeometry(.0092, .030, 2, 5), M.rubber, [0, -.02, 0], [0, 0, 0]);
          add(f, new T.CapsuleGeometry(.0092, .026, 2, 5), M.slate, [s * a, -.05, 0], [0, 0, s * .9]);
          add(f, new T.CapsuleGeometry(.0088, .018, 2, 5), M.steel, [s * a * 1.5, -.072, 0], [0, 0, s * 1.9]); }
        add(h, new T.CapsuleGeometry(.011, .03, 2, 5), M.rubber, [s * .03, -.03, .034], [.9, 0, s * .5]);
        return h; }

      function arm(s) { const u = grp(torso), l = grp(u, 0, -A1, 0);
        add(u, loft([[.03, .05, .054], [-.04, .062, .066], [-.14, .056, .06], [-.24, .048, .052], [-.33, .044, .046]], { seg: 22 }), M.cloth);
        add(u, shell([[-.05, .066, .07], [-.14, .062, .066], [-.25, .052, .056], [-.30, .046, .05]], s * 90 - 108, s * 90 + 108, .015, { tipB: .026, tipT: .012 }), M.slate);
        add(u, shell([[-.07, .072, .076], [-.10, .072, .076]], s * 90 - 100, s * 90 + 100, .011, { nu: 22, nv: 6 }), M.violet);
        add(u, shell([[-.14, .066, .07], [-.26, .054, .058]], s * 90 - 34, s * 90 + 34, .018, { tipB: .03 }), s > 0 ? M.lilac : M.darkSlate);
        add(u, shell([[-.23, .058, .062], [-.27, .054, .058]], s * 90 - 20, s * 90 + 20, .022, { nu: 12, nv: 5 }), M.glowDim);
        add(u, tube([[s * .045, -.20, -.055], [s * .04, -.28, -.05], [s * .035, -.31, -.03]], .012), M.rubber);
        add(l, loft([[.03, .03, .032], [0, .046, .048], [-.08, .048, .05], [-.18, .04, .042], [-.29, .034, .036], [-.325, .036, .038]], { seg: 20 }), M.cloth);
        add(l, new T.SphereGeometry(.05, 10, 8), M.darkSlate, [0, .0, -.014], null, [1, 1.05, 1.05]);
        add(l, shell([[.03, .044, .05], [-.02, .054, .058]], s * 90 - 78, s * 90 + 78, .016, { tipT: .03 }), M.violet);
        add(l, shell([[-.045, .05, .052], [-.14, .046, .048], [-.24, .04, .044], [-.305, .04, .044]], s * 90 - 122, s * 90 + 122, .015, { tipB: .03 }), M.slate);
        add(l, shell([[-.07, .055, .057], [-.16, .05, .053], [-.25, .045, .048]], s * 90 - 44, s * 90 + 44, .018, { skew: .02 }), s > 0 ? M.slate : M.lilac);
        add(l, shell([[-.13, .054, .056], [-.22, .049, .052]], s * 90 - 6, s * 90 + 6, .022, { nv: 10 }), M.toxic);
        add(l, shell([[-.04, .052, .054], [-.10, .05, .052]], s * 90 + 70, s * 90 + 86, .022, { nu: 6, nv: 6 }), M.glowDim);
        add(l, shell([[-.275, .046, .05], [-.33, .05, .054]], -180, 180, .013, { nu: 22 }), M.violet);
        add(l, shell([[.0, .056, .058], [-.055, .058, .06]], s * 90 - 100, s * 90 + 100, .014, { tipB: .018 }), M.violet);
        return { u, l }; }
      const armL = arm(1), armR = arm(-1);

      /* ---- Beine (L1 = L2 = .50) und Stiefel ---- */
      const L1 = .50, L2 = .50, ankleY = .115;
      function leg(s) { const u = grp(hips), l = grp(u, 0, -L1, 0);
        add(u, loft([[.05, .07, .074, 0, -.005], [-.05, .084, .088, 0, -.005], [-.2, .078, .084], [-.35, .062, .066], [-.5, .052, .054]], { seg: 22 }), M.cloth);
        add(u, shell([[-.06, .09, .096], [-.2, .086, .09], [-.34, .068, .072], [-.42, .06, .062]], s * 90 - 112, s * 90 + 112, .018, { tipB: .03, tipT: .02 }), M.slate);
        add(u, shell([[-.09, .096, .102], [-.22, .092, .096]], s * 90 - 42, s * 90 + 42, .020, { skew: s * .02, tipB: .02 }), M.lilac);
        add(u, shell([[-.27, .08, .084], [-.34, .072, .076]], s * 90 - 34, s * 90 + 34, .024, { tipB: .012 }), M.violet);
        add(u, shell([[-.30, .072, .076], [-.385, .066, .068]], s * 90 + 62, s * 90 + 96, .020, { nu: 10, nv: 10, skew: s * .03 }), M.violet);
        for (const y of [-.17, -.29]) add(u, loft([[y, .088, .09, 0, 0, 2.4], [y + .022, .086, .088, 0, 0, 2.4]], { sub: 1, seg: 22 }), M.rubber);
        add(l, loft([[.05, .046, .048], [0, .06, .064], [-.12, .058, .062], [-.3, .048, .05], [-.46, .04, .042], [-.5, .04, .042]], { seg: 20 }), M.cloth);
        add(l, new T.SphereGeometry(.062, 10, 8), M.darkSlate, [0, .0, .012], null, [1, 1.1, .9]);
        add(l, side(extr(spl([[.06, .05], [.085, -.0], [.07, -.07], [.02, -.09], [-.01, -.04], [.0, .02]]), .06, .012)), M.lilac, [0, .012, 0]);
        add(l, side(extr(spl([[.085, -.0], [.115, -.035], [.07, -.07], [.062, -.03]]), .036, .008)), M.violet, [0, .012, 0]);
        add(l, shell([[-.07, .066, .07], [-.2, .064, .068], [-.36, .054, .056], [-.47, .044, .046]], s * 90 - 112, s * 90 + 112, .017, { tipB: .032, tipT: .02 }), M.slate);
        add(l, shell([[-.075, .07, .074], [-.22, .068, .072], [-.34, .06, .062]], s * 90 - 32, s * 90 + 32, .022, { tipB: .04, skew: .0 }), M.lilac);
        add(l, shell([[-.11, .078, .08], [-.3, .068, .07]], s * 90 - 5, s * 90 + 5, .026, { nv: 12, tipB: .03 }), M.glowDim);
        add(l, shell([[-.22, .07, .074], [-.44, .054, .056]], s * 90 + 108, s * 90 + 250, .018, { tipB: .03 }), M.darkSlate);
        add(l, shell([[-.30, .07, .072], [-.45, .056, .058]], s * 90 + 126, s * 90 + 234, .022, { tipB: .03 }), M.slate);
        add(l, shell([[-.07, .072, .076], [-.11, .072, .076]], -180, 180, .014, { nu: 26, nv: 6 }), M.violet);
        add(l, shell([[-.43, .054, .056], [-.49, .058, .06]], -180, 180, .015, { nu: 24, nv: 6 }), M.steel);
        return { u, l }; }

      /* ---- Stiefel (Fußraum: Ferse z<0, Spitze z>0, Sohle auf y=0) ---- */
      function bootF(k, s) { const g = new T.Group(), R = x => x.rotateX(Math.PI / 2), h = k;
        add(g, R(loft([[-.112, .04 + h, .028 + h, 0, -.028 - h, 3], [-.07, .056 + h, .03 + h, 0, -.03 - h, 3], [-.01, .064 + h, .03 + h, 0, -.03 - h, 3], [.06, .066 + h, .03 + h, 0, -.03 - h, 3], [.14, .064 + h, .026 + h, 0, -.026 - h, 3], [.2, .054 + h, .02 + h, 0, -.02 - h, 3], [.24, .022 + h, .012 + h, 0, -.012 - h, 3]], { seg: 26, sub: 3 })), M.darkSlate);
        add(g, R(loft([[-.105, .042 + h, .036 + h, 0, -.042 - h, 2.6], [-.095, .052 + h, .05 + h, 0, -.05 - h, 2.8], [-.03, .058 + h, .074 + h, 0, -.074 - h, 2.8], [.05, .06 + h, .06 + h, 0, -.06 - h, 2.8], [.13, .06 + h, .046 + h, 0, -.046 - h, 2.8], [.195, .052 + h, .03 + h, 0, -.03 - h, 2.6], [.236, .02 + h, .012 + h, 0, -.012 - h, 2.4]], { seg: 26, sub: 3 })), M.rubber);
        add(g, R(shell([[-.08, .056 + h, .056 + h, 0, -.056 - h, 2.8], [-.02, .062 + h, .078 + h, 0, -.078 - h, 2.8], [.06, .064 + h, .064 + h, 0, -.064 - h, 2.8], [.14, .064 + h, .05 + h, 0, -.05 - h, 2.8]], 98, 262, .014, { tipB: .022 })), M.slate);
        add(g, R(shell([[.085, .064 + h, .05 + h, 0, -.05 - h, 2.8], [.145, .066 + h, .052 + h, 0, -.052 - h, 2.8], [.2, .056 + h, .034 + h, 0, -.034 - h, 2.6], [.24, .024 + h, .014 + h, 0, -.014 - h, 2.4]], 104, 256, .014, { tipB: .034 })), M.lilac);
        add(g, R(shell([[-.115, .03 + h, .024 + h, 0, -.024 - h, 2.2], [-.098, .054 + h, .052 + h, 0, -.052 - h, 2.8], [-.05, .062 + h, .076 + h, 0, -.076 - h, 2.8]], 66, 294, .014, { tipB: .03 })), M.violet);
        add(g, R(shell([[.2, .054 + h, .032 + h, 0, -.032 - h, 2.6], [.24, .022 + h, .013 + h, 0, -.013 - h, 2.4]], 116, 244, .014, { tipB: .03 })), M.toxic);
        add(g, loft([[.03, .048, .052, 0, -.004], [.08, .058, .064, 0, -.008], [.14, .054, .058, 0, -.006], [.175, .05, .054, 0, -.004]], { seg: 20 }), M.cloth);
        add(g, shell([[.03, .06, .068, 0, -.006], [.10, .064, .07, 0, -.004], [.16, .056, .06, 0, 0]], s * 90 - 52, s * 90 + 52, .014, { skew: s * .02 }), M.lilac);
        add(g, shell([[.10, .066, .072, 0, -.004], [.125, .064, .07, 0, -.004]], s * 90 - 40, s * 90 + 40, .017, { nu: 12, nv: 5 }), M.violet);
        add(g, new T.BoxGeometry(.012, .026, .014), M.glow, [0, .09, -.062]);
        add(g, new T.BoxGeometry(.05, .012, .014), M.violet, [0, .135, .052], [.25, 0, 0]);
        return g; }
      const legL = leg(1), legR = leg(-1);
      legL.f = bootF(0, 1); fig.add(legL.f); legR.f = bootF(0, -1); fig.add(legR.f);
      /* Schienbeinschutz vorn am Stiefel (Knie -> Spann) bleibt Teil des Beins */

      /* ---- Waffe "Wespenstich": Rail-Karabiner, Lauf +Z, Ursprung an der Schulterstütze ---- */
      const gun = grp(torso, 0, 0, 0);
      add(gun, side(extr(poly([[-.22, .005], [-.21, .085], [-.11, .115], [.13, .115], [.26, .09], [.28, .03], [.23, -.025], [.06, -.03], [-.07, -.035], [-.16, -.022]]), .058, .010)), M.darkSlate);
      add(gun, side(extr(poly([[-.195, .022], [-.18, .078], [-.09, .104], [.10, .104], [.21, .086], [.238, .04], [.19, .004], [.05, .0]]), .064, .008)), M.slate);
      add(gun, side(extr(poly([[-.12, .062], [.02, .094], [.17, .08], [.17, .066], [.02, .08], [-.12, .048]]), .072, .006)), M.lilac);
      add(gun, side(extr(poly([[-.10, .048], [.03, .074], [.165, .062], [.165, .055], [.03, .066], [-.10, .04]]), .077, .004)), M.violet);
      sigil(gun, .06, [.037, .052, .10], [0, Math.PI / 2, 0]);
      sigil(gun, .06, [-.037, .052, .10], [0, -Math.PI / 2, 0]);
      // Klappschaft
      add(gun, side(extr(poly([[-.34, .016], [-.36, .086], [-.25, .10], [-.21, .08], [-.22, .04], [-.30, .028]]), .036, .008)), M.steel);
      add(gun, side(extr(poly([[-.405, -.012], [-.44, -.008], [-.442, .098], [-.40, .105], [-.385, .06]]), .052, .010)), M.rubber);
      add(gun, side(extr(poly([[-.35, .092], [-.23, .108], [-.23, .094], [-.35, .076]]), .046, .006)), M.lilac);
      add(gun, new T.BoxGeometry(.024, .014, .11), M.glowDim, [0, .066, -.27]);
      for (const s of [-1, 1]) add(gun, new T.CylinderGeometry(.008, .008, .15, 10).rotateX(Math.PI / 2), M.steel, [s * .03, .045, -.27]);
      // Griff + Abzug + Zellmagazin
      add(gun, loft([[0, .02, .026, 0, 0, 2.6], [-.02, .022, .03, 0, 0, 2.6], [-.085, .026, .034, 0, 0, 2.6], [-.105, .02, .026, 0, 0, 2.6]], { seg: 16 }), M.rubber, [0, -.03, -.035], [.2, 0, 0]);
      add(gun, new T.BoxGeometry(.034, .016, .046), M.violet, [0, -.128, -.022], [.2, 0, 0]);
      add(gun, tube([[0, -.035, .0], [0, -.075, .02], [0, -.095, .055], [0, -.08, .085]], .006), M.steel);
      add(gun, side(extr(poly([[.04, -.01], [.15, -.01], [.135, -.12], [.06, -.11]]), .042, .008)), M.darkSlate);
      add(gun, new T.BoxGeometry(.046, .02, .05), M.glow, [0, -.062, .112]);
      add(gun, new T.BoxGeometry(.048, .012, .03), M.violet, [0, -.1, .105], [.1, 0, 0]);
      add(gun, tube([[0, -.02, .14], [0, -.06, .17], [0, -.06, .2]], .012), M.rubber);
      // Doppelschiene + Leuchtkanal + Klemmen
      for (const s of [-1, 1]) { add(gun, new T.CylinderGeometry(.009, .009, .35, 12).rotateX(Math.PI / 2), M.steel, [s * .026, .064, .42]); add(gun, new T.BoxGeometry(.014, .016, .34), M.lilac, [s * .04, .058, .42]); }
      add(gun, new T.BoxGeometry(.026, .018, .34), M.glowDim, [0, .064, .42]);
      add(gun, new T.BoxGeometry(.03, .012, .34), M.darkSlate, [0, .094, .42]);
      add(gun, new T.BoxGeometry(.024, .01, .3), M.steel, [0, .034, .42]);
      add(gun, loft([[.21, .054, .042, 0, -.06, 2.6], [.26, .052, .04, 0, -.06, 2.6], [.35, .044, .03, 0, -.062, 2.6], [.39, .04, .028, 0, -.062, 2.6]], { seg: 22 }).rotateX(Math.PI / 2), M.slate);
      for (const z of [.30, .40, .50]) { add(gun, new T.BoxGeometry(.076, .034, .022), M.violet, [0, .064, z]); add(gun, new T.BoxGeometry(.078, .008, .01), M.glow, [0, .064, z + .012]); }
      add(gun, new T.BoxGeometry(.05, .012, .03), M.steel, [0, .108, .40]);
      // Zielfernrohr
      add(gun, loft([[-.10, .022, .022, 0, -.152, 2.2], [-.06, .032, .032, 0, -.152, 2.2], [.08, .032, .032, 0, -.152, 2.2], [.14, .034, .034, 0, -.152, 2.2], [.17, .03, .03, 0, -.152, 2.2]], { seg: 24 }).rotateX(Math.PI / 2), M.darkSlate);
      add(gun, new T.CylinderGeometry(.026, .026, .008, 22).rotateX(Math.PI / 2), M.glow, [0, .152, .171]);
      add(gun, new T.CylinderGeometry(.022, .022, .008, 22).rotateX(Math.PI / 2), M.glowDim, [0, .152, -.101]);
      add(gun, new T.TorusGeometry(.035, .006, 6, 16), M.lilac, [0, .152, .13]);
      add(gun, new T.TorusGeometry(.035, .006, 6, 16), M.violet, [0, .152, -.055]);
      add(gun, new T.BoxGeometry(.026, .05, .022), M.steel, [0, .126, .02]);
      add(gun, new T.BoxGeometry(.026, .05, .022), M.steel, [0, .126, .09]);
      add(gun, new T.BoxGeometry(.02, .012, .03), M.rubber, [0, .114, -.02]);
      add(gun, new T.BoxGeometry(.03, .016, .026), M.darkSlate, [0, .13, -.085]);
      // Vorderer Handgriff
      add(gun, loft([[0, .022, .03, 0, 0, 2.6], [-.03, .024, .032, 0, .004, 2.6], [-.085, .028, .036, 0, .012, 2.6], [-.108, .02, .026, 0, .016, 2.6]], { seg: 16 }), M.rubber, [0, .012, .205], [-.12, 0, 0]);
      add(gun, new T.BoxGeometry(.036, .016, .05), M.violet, [0, -.103, .215], [-.12, 0, 0]);
      add(gun, side(extr(spl([[.15, .08], [.225, .112], [.225, .046], [.19, .05], [.15, .04]]), .022, .005)), M.steel, [0, 0, 0]);
      add(gun, side(extr(spl([[.165, .07], [.22, .096], [.22, .06], [.185, .058]]), .028, .004)), M.glowDim, [0, 0, 0]);
      // Wespenstachel-Mündung: Elfenbeinring, Cyan-Glut, Korallenbarben, Stachel
      add(gun, new T.TorusGeometry(.042, .012, 6, 16), M.lilac, [0, .063, .575]);
      add(gun, new T.TorusGeometry(.034, .008, 6, 16), M.glow, [0, .063, .59]);
      add(gun, loft([[.565, .04, .038, 0, -.063, 2.4], [.60, .034, .032, 0, -.063, 2.4], [.64, .024, .022, 0, -.064, 2.4], [.675, .014, .013, 0, -.064, 2.4], [.715, .003, .003, 0, -.064, 2.2]], { seg: 22, sub: 3 }).rotateX(Math.PI / 2), M.steel);
      add(gun, new T.TorusGeometry(.03, .007, 6, 16), M.violet, [0, .063, .612]);
      add(gun, new T.TorusGeometry(.018, .005, 6, 16), M.toxic, [0, .063, .652]);
      for (const s of [-1, 1]) add(gun, side(extr(spl([[.585, .04], [.63, .075], [.695, .105], [.655, .065], [.615, .042]]), .012, .004)), M.violet, [s * .036, 0, 0]);
      const muzzle = grp(gun, 0, .063, .722); muzzle.visible = false;

      /* ---- Hände am Griff (Finger umschließen lokale Y-Achse) ---- */
      const hR = hand(gun, 1); hR.position.set(0, -.052, -.022); hR.rotation.x = .2;
      const hL = hand(gun, -1); hL.position.set(0, -.062, .205); hL.rotation.x = -.12;
      hR.updateMatrix(); hL.updateMatrix();
      const wR = V(0, 0, -.10).applyMatrix4(hR.matrix), wL = V(0, 0, -.10).applyMatrix4(hL.matrix);

      /* ---------- Zwei-Knochen-IK ---------- */
      const qU = new T.Quaternion(), qL = new T.Quaternion(), mB = new T.Matrix4(), shL = V(.265, .42, 0), shR = V(-.265, .42, 0);
      function ik(o, root, target, pole, a, b) { const d = target.clone().sub(root), len = Math.min(Math.max(d.length(), Math.abs(a - b) + .02), a + b - .0015); d.normalize();
        if (!(len > 0) || !isFinite(d.x + d.y + d.z)) return;
        let p = pole.clone().addScaledVector(d, -pole.dot(d));
        if (p.lengthSq() < 1e-6) { p = V(1, 0, 0).addScaledVector(d, -d.x); if (p.lengthSq() < 1e-6) p = V(0, 0, 1).addScaledVector(d, -d.z); }
        p.normalize(); const c = (a * a + len * len - b * b) / (2 * len), h = Math.sqrt(Math.max(0, a * a - c * c));
        const el = d.clone().multiplyScalar(c).addScaledVector(p, h), X = p.clone().cross(d); if (X.lengthSq() < 1e-8) X.set(1, 0, 0).cross(d); X.normalize();
        const Y = el.clone().normalize().negate(); qU.setFromRotationMatrix(mB.makeBasis(X, Y, X.clone().cross(Y)));
        Y.copy(d).multiplyScalar(len).sub(el).normalize().negate(); qL.setFromRotationMatrix(mB.makeBasis(X, Y, X.clone().cross(Y)));
        o.u.position.copy(root); o.u.quaternion.copy(qU); o.l.quaternion.copy(qU).invert().multiply(qL); }

      /* ---------- Posen: tiefe Bereitschaft (P0) -> Schulteranschlag (P1), Lauf weltseitig nach +Z ---------- */
      const P0 = { g: V(-.14, .10, .14) }, P1 = { g: V(-.15, .33, .20) };
      let k = 0, spin = 0, kf = 0;
      const mix = (a, b, kk) => a + (b - a) * (kk === undefined ? k : kk), inv = new T.Matrix4(), _pq = new T.Quaternion(), _wq = new T.Quaternion(), _eu = new T.Euler();
      // Chicken-Tanz: Flügelhand-Ziel (torso-lokal) – Ellbogen seitlich raus, Hand flattert steil auf und ab
      const _zAxis = V(0, 0, 1), _gd = V(), _tR = V(), _tL = V(), _tl = V();
      function wingTarget(s, sh, fl, o) { return o.set(s * (Math.abs(sh.x) + A1 * .34 + A1 * .16 * Math.max(0, fl)), sh.y + A1 * .18 + A1 * .85 * fl, .10 + A1 * .12); }
      const strideZ = .21, liftY = .09, airY = .15;
      const LOCO = window.NULLSPUR_LOCO; let mv = null; // Laufbewegung (Models/js/locomotion.js)
      function foot(L, s, x0, z0, r0, x1, z1, r1, walk, g, air) {
        const ph = g + (s > 0 ? 0 : Math.PI);
        const sz = strideZ * Math.sin(ph) * walk, sy = liftY * Math.max(0, Math.cos(ph)) * walk + airY * air;
        L.f.position.set(mix(x0, x1, kf), sy, mix(z0, z1, kf) + sz + .05 * air);
        L.f.rotation.y = mix(r0, r1, kf); L.f.rotation.x = -.12 * Math.max(0, Math.cos(ph)) * walk - .28 * air;
        if (mv) LOCO.foot(L.f, s, mv);
        const an = V(0, ankleY, 0).applyQuaternion(L.f.quaternion).add(L.f.position).applyMatrix4(inv);
        const pole = V(Math.sin(L.f.rotation.y), 0, Math.cos(L.f.rotation.y)).applyQuaternion(hips.quaternion.clone().invert());
        ik(L, V(s * .105, -.035, 0), an, pole, L1, L2);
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
        const br = Math.sin(t * 1.6), sw = Math.sin(t * .5), calm = 1 - k * .72;
        hips.position.set(sw * .026 * calm + Math.sin(g) * .012 * walk + dS * .085, mix(1.085, .975) + br * .002 - Math.abs(sw) * .006 * calm - Math.abs(Math.cos(g)) * .026 * walk - .13 * st.crouch - .08 * st.land - .025 * air + dn * (-.042 + .05 * Math.abs(Math.cos(dg))), mix(0, -.02) - rec * .022 + dS * .02);
        hips.rotation.set(mix(0, .05) + .05 * walk * dir + dn * .06, mix(-.05, -.24) + sw * .03 * calm + Math.sin(g) * .06 * walk + dS * .42, sw * .03 * calm + Math.sin(g) * .035 * walk + dS * .20);
        torso.rotation.set(mix(.015, .09) + br * .008 - rec * .035 + .06 * walk * dir + .10 * st.crouch + .05 * air + dn * .03 + d2 * .04, mix(.03, -.24) - sw * .03 * calm - Math.sin(g) * .09 * walk - dS * .5, -sw * .035 * calm - dS * .24);
        chest.scale.set(1 + br * .006, 1 + br * .003, 1 + br * .012);
        head.rotation.set(mix(.03, -.06) - br * .006 + .03 * walk * dir + .04 * st.crouch + dn * .05 + d2 * .17, mix(Math.sin(t * .37) * .22, .36) + dS * .20, mix(0, -.05) - dS * .14);
        if (mv) LOCO.body(mv, k, hips, torso, head);
        padL.position.y = .445 + br * .004; padR.position.y = .435 + br * .004;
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
          gun.position.y += br * .004 * calm + Math.sin(g * 2) * .007 * walk - st.crouch * .025 + d2 * .11;
          gun.position.z += mix(.0, .015, k) - rec * .06 + .055 * dir * walk - .03 * st.crouch + .02 * air + dn * .02;
          torso.updateWorldMatrix(true, false);
          torso.getWorldQuaternion(_pq);
          _eu.set(-rec * .15 + mix(.09, -.012, k) + Math.sin(t * 1.6) * .006 * calm + .06 * st.crouch - .05 * air - d2 * .2, mix(-.03, 0, k) + Math.sin(t * .8) * .012 * calm + dS * .3, mix(.12, 0, k) + sw * .025 * calm + Math.sin(g) * .045 * walk + dS * .5);
          _wq.setFromEuler(_eu); if (st.aim) _wq.premultiply(st.aim);
          gun.quaternion.copy(_pq.invert().multiply(_wq));
          ik(armR, shR, wR.clone().applyQuaternion(gun.quaternion).add(gun.position), V(mix(-.78, -.72), -.55, mix(-.72, -.36)), A1, A2);
          ik(armL, shL, wL.clone().applyQuaternion(gun.quaternion).add(gun.position), V(mix(.80, .50), mix(-.6, -.66, k), mix(-.55, -.12, k)), A1, A2);
        }
        hips.updateMatrix(); inv.copy(hips.matrix).invert();
        foot(legL, 1, .155, .045, .28, .15, .25, .06, walk, g, air); foot(legR, -1, -.155, -.045, -.36, -.17, -.24, -.72, walk, g, air);
        // Stoffstreifen wehen
        for (const c of cloths) { const p = c.g.attributes.position, b = c.b; for (let i = 0; i < p.count; i++) { const j = i * 3, q = Math.max(0, .05 - b[j + 1]) / c.len, w = Math.sin(t * 1.6 - q * 3 + c.ph + b[j] * 9) * .014 * q; p.array[j] = b[j] * (1 + .10 * q * k) + w * .6 - sw * .024 * q * calm; p.array[j + 2] = b[j + 2] + w - q * q * k * .15 + q * .05 * walk * dir + q * .06 * air + q * .05 * (dir < 0 ? -1 : 0) * 0; p.array[j + 1] = b[j + 1] + q * q * k * .05 + q * q * air * .10; } p.needsUpdate = true; c.g.computeVertexNormals(); }
        // Kaltgastriebwerke: Schub bei Sprung und Rückstoß, leichtes Pulsieren im Stand
        const th = .80 + .16 * Math.sin(t * 2.4) + air * 2.8 + rec * 3.4 + k * .5 + walk * .3;
        M.thrust.emissiveIntensity = th;
        for (const e of engines) e.glow.scale.setScalar(1 + .08 * Math.sin(t * 2.4 + e.side) + air * .35 + rec * .25);
        // Flügelklingen: im Anschlag/Rückstoß/Sprung aufschwingen, flattern beim Laufen
        const beat = Math.sin(t * 2.1 + air * 1.5), dbeat = Math.sin(dg * 2 + .2) * dn; // Chicken-Tanz: Flügelklingen schlagen mit
        const spread = .05 + air * .46 + rec * .30 + walk * .07 + k * .08 + .03 * beat * (.4 + air + rec) + dn * (.34 + .28 * dbeat);
        for (const v of vanes) { const s = v.userData.side; v.rotation.z = -s * spread; v.rotation.y = s * (.04 + .18 * air + .10 * rec) + s * .03 * beat * (air + rec + .2); v.rotation.x = -.05 - .12 * air - .08 * rec + .04 * beat * air; }
        crest.rotation.x = -.02 + .03 * beat * (.3 + walk + air) - .05 * k + .05 * air + .12 * dbeat;
        spin += dt;
        M.glow.emissiveIntensity = 1.15 + .18 * Math.sin(t * 2.6) + k * .35 + rec * 3.4 + air * .5;
        M.glowDim.emissiveIntensity = .55 + .12 * Math.sin(t * 1.4 + .8) + k * .3 + rec * 2.4 + air * .4;
        M.toxic.emissiveIntensity = 1.7 + .3 * Math.sin(t * 2.0 + .5) + k * .4 + rec * 3.0;
      }

      return { height: 2.05, centerY: 1.08, muzzle: muzzle, update: update };
    }
  });
})();
