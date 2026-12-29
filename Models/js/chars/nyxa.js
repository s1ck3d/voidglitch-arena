/* NYXA-7 „KOMET“ – die schlanke Nachtjägerin
   Design-Überarbeitung nach dem Vorbild von ODRA Vantil (Models/js/chars/odra.js):
   prozedurale Loft-/Shell-Panzerung, Zwei-Knochen-IK für Arme und Beine, gespaltene Stoffbahnen.
   Leichter, schneller Kämpfer mit schmalem Rumpf, kleinem stromlinienförmigem Helm und großer
   asymmetrischer Kometenflosse; am Rücken zwei lange Kometen-Schweiffinnen mit Leuchtkante.
   Palette KOMET: Nachtblau (0x1f2f72 / 0x0c1436), Silber (0xd9dee8 / 0xb4c2d4), Cyan
   (0x2fd4ff, Eis-Cyan 0x9fe9ff). Waffe „Funkenschleuder“: Doppeltonne mit Spulen; der Lauf wird
   pro Frame weltseitig nach +Z ausgerichtet (Mündung zeigt auch in der Zielpose nach vorn).
   Schuss „Kometenschuss“: oranger Kern mit cyan-elfenbeinfarbenem Kegelschweif (js/effects.js, "comet"). */
(function () {
  const GC = window.GC;
  GC.register({
    id: 'nyxa',
    name: 'NYXA-7',
    subtitle: 'KOMET',
    desc: 'NYXA-7 „KOMET“ ist ein leichter Arena-Kämpfer aus dem fernen Verfallsring. Ein asymmetrischer Kamm, ein kometenförmiges Brustemblem und die Funkenschleuder machen die Silhouette unverwechselbar.',
    weapon: 'Funkenschleuder · Doppeltonne',
    accent: '#2fd4ff',
    accent2: '#c9d2dc',
    shot: { name: 'Kometenschuss', type: 'comet', color: 0xff8a40, sound: 'comet', cd: 0.34, life: 1.0, speed: 42, flash: 0.55 },

    build: function (T, parent) {
      const V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z), D = Math.PI / 180;

      /* ---------- Texturen ---------- */
      let seed = 43; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
      function tex(n, draw, rx = 1, ry = 1) { const c = document.createElement('canvas'); c.width = c.height = n; draw(c.getContext('2d'), n); const t = new T.CanvasTexture(c); t.wrapS = t.wrapT = T.RepeatWrapping; t.repeat.set(rx, ry); t.anisotropy = 8; return t; }
      const weave = tex(64, (g, n) => { for (let y = 0; y < n; y += 8) for (let x = 0; x < n; x += 8) { const a = ((x + y) / 8) % 2; g.fillStyle = a ? '#ccc' : '#555'; g.fillRect(x, y, 8, 8); g.fillStyle = a ? '#fff' : '#888'; a ? g.fillRect(x, y + 2, 8, 3) : g.fillRect(x + 2, y, 3, 8); } }, 14, 14);
      const wear = tex(512, (g, n) => { g.fillStyle = '#b6b6b6'; g.fillRect(0, 0, n, n); for (let i = 0; i < 800; i++) { const v = 140 + rnd() * 90 | 0; g.fillStyle = `rgba(${v},${v},${v},.22)`; g.beginPath(); g.arc(rnd() * n, rnd() * n, rnd() * 20, 0, 7); g.fill(); }
        for (let i = 0; i < 140; i++) { g.strokeStyle = `rgba(255,255,255,${rnd() * .5})`; g.lineWidth = rnd() * 1.3; const x = rnd() * n, y = rnd() * n; g.beginPath(); g.moveTo(x, y); g.lineTo(x + rnd() * 40 - 20, y + rnd() * 26 - 13); g.stroke(); }
        g.strokeStyle = 'rgba(50,50,50,.5)'; for (let i = 0; i < 20; i++) { g.lineWidth = .6 + rnd(); const x = rnd() * n, y = rnd() * n, a = rnd() * 6.3, l = 16 + rnd() * 40; g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l); g.stroke(); } });

      /* ---------- Materialien ---------- */
      const DS = T.DoubleSide, std = o => new T.MeshStandardMaterial({ side: DS, ...o });
      const M = {
        silver: new T.MeshPhysicalMaterial({ side: DS, color: 0xd9dee8, roughness: .3, metalness: .55, roughnessMap: wear, clearcoat: .5, clearcoatRoughness: .22 }),
        navy: new T.MeshPhysicalMaterial({ side: DS, color: 0x1f2f72, roughness: .38, metalness: .5, roughnessMap: wear, clearcoat: .6, clearcoatRoughness: .2 }),
        deep: new T.MeshPhysicalMaterial({ side: DS, color: 0x0c1436, roughness: .46, metalness: .55, roughnessMap: wear, clearcoat: .4, clearcoatRoughness: .28 }),
        steel: std({ color: 0xb4c2d4, roughness: .26, metalness: 1, roughnessMap: wear }),
        gunmetal: std({ color: 0x1a2136, roughness: .42, metalness: .95, roughnessMap: wear }),
        cyanTrim: std({ color: 0x39c8ef, roughness: .4, metalness: .6, roughnessMap: wear }),
        suit: std({ color: 0x090e20, roughness: .9, bumpMap: weave, bumpScale: .7 }),
        cloth: std({ color: 0x101a44, roughness: .95, bumpMap: weave, bumpScale: .9 }),
        rubber: std({ color: 0x060912, roughness: .82 }),
        visor: new T.MeshPhysicalMaterial({ side: DS, color: 0x030814, roughness: .08, metalness: .45, clearcoat: 1 }),
        glowIce: std({ color: 0x0a2230, emissive: 0x9fe9ff, emissiveIntensity: 2.0, roughness: .36 }),
        glowCyan: std({ color: 0x062a38, emissive: 0x2fd4ff, emissiveIntensity: 1.9, roughness: .36 }),
      };

      /* ---------- Geometrie-Werkzeuge (gleicher Baukasten wie ODRA) ----------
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
      /* Loft entlang +Z (Waffe): Eintrag [z, rx, ry, cx, cy, exp] */
      const zloft = (a, o) => loft(a.map(q => [q[0], q[1], q[2], q[3] || 0, -(q[4] || 0), q[5] || 2]), o).rotateX(Math.PI / 2);
      function shell(secs, a0, a1, th = .014, { tipB = 0, tipT = 0, bend = 0, skew = 0, nu = 10, nv = 7 } = {}) { nu = Math.min(nu, 12); nv = Math.min(nv, 8); const S = sampler(secs);
        const ax = (n, e) => { const r = [[0, 0], [0, .65], [e * .35, .93], [e, 1]]; for (let i = 1; i < n; i++) r.push([e + (1 - 2 * e) * i / n, 1]); r.push([1 - e, 1], [1 - e * .35, .93], [1, .65], [1, 0]); return r; };
        const y0 = S(0)[0], H = S(1)[0] - y0, W = Math.abs(a1 - a0) * D * S(.5)[1], U = ax(nu, Math.min(.2, th * .7 / W)), Q = ax(nv, Math.min(.2, th * .7 / H));
        return grid((i, j) => { const [u, ou] = U[i], [v, ov] = Q[j], c = S(v), q = pt(c, (a0 + (a1 - a0) * u) * D, th * Math.min(ou, ov)), k = 1 - Math.abs(2 * u - 1); q[1] += tipT * k * v - tipB * k * (1 - v) + bend * Math.sin(Math.PI * u) + skew * (u - .5); return q; }, U.length, Q.length, (i, j) => [U[i][0], Q[j][0]]); }
      function extr(shape, d, b = .004, seg = 24) { const g = new T.ExtrudeGeometry(shape, { depth: Math.max(.0001, d - 2 * b), bevelEnabled: b > 0, bevelThickness: b, bevelSize: b, bevelOffset: -b, bevelSegments: 1, curveSegments: Math.min(seg, 8) }); g.translate(0, 0, -d / 2 + b); return g; }
      const side = g => g.rotateY(-Math.PI / 2); // Form in (z,y) -> Platte quer in X
      const poly = a => new T.Shape(a.map(p => new T.Vector2(...p)));
      const spl = a => new T.Shape(new T.SplineCurve([...a, a[0]].map(p => new T.Vector2(...p))).getPoints(a.length * 4).slice(0, -1));
      const tube = (a, r, n = 14) => new T.TubeGeometry(new T.CatmullRomCurve3(a.map(p => V(...p))), Math.min(n, 16), r, 6);
      const torus = (R, r, seg = 16) => new T.TorusGeometry(R, r, 6, seg);
      const ball = (r, s = 8) => new T.SphereGeometry(r, s, Math.max(5, s - 3));
      function add(par, g, m, p, r, s) { const o = new T.Mesh(g, m); o.castShadow = m !== M.glowIce && m !== M.glowCyan; if (p) o.position.set(...p); if (r) o.rotation.set(...r); if (s) o.scale.set(...s); par.add(o); return o; }
      const grp = (par, x = 0, y = 0, z = 0) => { const g = new T.Group(); g.position.set(x, y, z); par.add(g); return g; };
      const pair = (s, a, b) => s > 0 ? [a, b] : [-b, -a];
      function rivet(par, m, p, r = .011) { return add(par, ball(r, 10), m, p); }

      /* ---------- Figur (Ursprung auf dem Boden, Schwerkraft/Springen/Ausweichen übernimmt die Laufzeit) ---------- */
      const fig = grp(parent, 0, 0, 0), hips = grp(fig, 0, 1.03, 0), torso = grp(hips, 0, .07, 0), head = grp(torso, 0, .54, .01);
      torso.scale.set(.94, 1.02, .95); head.scale.setScalar(.92); // KOMET: schmaler Rumpf, kleiner stromlinienförmiger Kopf
      // Becken + Gürtel
      add(hips, loft([[-.13, .05, .06], [-.09, .142, .1], [-.02, .162, .114], [.05, .158, .108], [.11, .144, .1]], { fold: [.01, 60] }), M.suit);
      add(hips, shell([[.03, .162, .114, 0, 0, 2.3], [.082, .154, .11, 0, 0, 2.3]], -180, 180, .015), M.gunmetal);
      add(hips, shell([[.036, .167, .119, 0, 0, 2.3], [.048, .167, .119, 0, 0, 2.3]], -180, 180, .008, { nu: 38, nv: 5 }), M.steel);
      // Gürtel: Ivory-Schnalle mit Kometenkern
      add(hips, side(extr(poly([[-.06, .022], [-.06, .09], [.06, .09], [.06, .022], [.038, .01], [-.038, .01]]), .046, .01)), M.silver, [0, 0, .112]);
      add(hips, ball(.02, 12), M.glowIce, [0, .057, .14]);
      add(hips, side(extr(poly([[-.035, .04], [-.035, .074], [.035, .074], [.035, .04]]), .052, .004)), M.deep, [0, 0, .113]);
      // Schrittplatte + Seitentaschen
      add(hips, shell([[-.14, .06, .1], [-.05, .134, .124], [.045, .152, .122]], -28, 28, .018, { tipB: .05 }), M.navy);
      add(hips, shell([[-.09, .075, .118], [-.02, .125, .132], [.036, .14, .13]], -12, 12, .01, { tipB: .028 }), M.steel);
      for (const s of [-1, 1]) {
        let q = pair(s, 50, 128);
        add(hips, shell([[-.185, .186, .128], [-.08, .186, .13], [.04, .168, .118]], q[0], q[1], .017, { tipB: .05 }), M.navy); // Tassetten
        q = pair(s, 62, 116);
        add(hips, shell([[-.15, .196, .14], [-.095, .197, .141]], q[0], q[1], .009, { tipB: .022 }), M.silver);
        q = pair(s, 84, 94);
        add(hips, shell([[-.17, .193, .137], [-.1, .194, .138]], q[0], q[1], .008, { nu: 6 }), M.glowCyan);
        // Spark-Zellen am hinteren Gürtel
        add(hips, loft([[-.055, .022, .024], [-.03, .028, .03], [.03, .026, .028], [.04, .014, .016]], { seg: 18 }), M.cyanTrim, [s * .12, .055, -.118], [.35, 0, 0]);
        add(hips, ball(.012, 10), M.glowIce, [s * .12, .02, -.142]);
      }
      // Gespaltene Stoffbahnen (vorn offen, Seiten und Rücken)
      const cloths = []; function panel(a0, a1, len, m, flare = 1) { const R = (v) => [v * .235 * flare, v * .245 * flare, v * .2 * flare, v * .19 * flare]; const sec = [[-len, R(1)[0], R(1)[1], 0, -.02], [-len * .5, R(1)[2], R(1)[3], 0, -.01], [.05, .16, .116]], g = shell(sec, a0, a1, .006, { tipB: .055, nu: 26, nv: 26 });
        const p = g.attributes.position; for (let i = 0; i < p.count; i++) { const k = Math.max(0, .05 - p.getY(i)) / len, a = Math.atan2(p.getX(i), p.getZ(i)), f = 1 + .05 * k * Math.sin(a * 13); p.setX(i, p.getX(i) * f); p.setZ(i, p.getZ(i) * f); }
        add(hips, g, m).castShadow = true; cloths.push({ g, b: p.array.slice(), len, ph: a0 }); }
      panel(14, 60, .46, M.cloth); panel(-60, -14, .4, M.cloth); panel(64, 176, .64, M.cloth); panel(-176, -64, .56, M.deep);
      // Rumpf
      const chest = grp(torso);
      const body = [[-.10, .142, .106, 0, 0, 2.3], [0, .136, .1, 0, 0, 2.3], [.09, .15, .108, 0, 0, 2.3], [.2, .18, .128, 0, 0, 2.4], [.32, .206, .149, 0, 0, 2.4], [.42, .2, .142, 0, 0, 2.3], [.49, .16, .12, 0, 0, 2.2], [.55, .104, .09], [.62, .082, .078], [.68, .078, .074]];
      add(torso, loft(body, { seg: 40 }), M.suit);
      // Korsett-/Bauchplatten (schmal, leicht)
      for (let i = 0; i < 3; i++) { const y = -.015 + i * .054, w = .126 + i * .012; add(torso, shell([[y, w, .102 + i * .007, 0, 0, 2.3], [y + .05, w + .01, .108 + i * .008, 0, 0, 2.3]], -34 + i * 2, 34 - i * 2, .013, { tipB: .014, tipT: -.01, nu: 16 }), i % 2 ? M.deep : M.steel); }
      // Brustpanzer
      for (const s of [-1, 1]) {
        let q = pair(s, 8, 82);
        const pec = [[.16, .166, .128, 0, 0, 2.4], [.24, .192, .146, 0, 0, 2.4], [.33, .208, .157, 0, 0, 2.4], [.41, .196, .145, 0, 0, 2.35], [.47, .16, .124, 0, 0, 2.3]];
        add(chest, shell(pec, q[0], q[1], .02, { skew: .04 }), M.silver);
        q = pair(s, 18, 68);
        add(chest, shell([[.185, .18, .141, 0, 0, 2.4], [.205, .19, .148, 0, 0, 2.4]], q[0], q[1], .011, { skew: .016, nv: 6 }), M.cyanTrim);
        q = pair(s, 30, 64);
        add(chest, shell([[.3, .204, .157, 0, 0, 2.4], [.318, .209, .159, 0, 0, 2.4]], q[0], q[1], .013, { skew: .03, nv: 6 }), M.glowCyan);
        q = pair(s, 14, 52);
        add(chest, shell([[.4, .198, .146, 0, 0, 2.35], [.435, .186, .138, 0, 0, 2.3]], q[0], q[1], .012, { skew: .018 }), M.steel);
        q = pair(s, 66, 122);
        add(chest, shell([[.03, .138, .106], [.12, .158, .118], [.2, .184, .134], [.3, .208, .15]], q[0], q[1], .014), M.deep);
        q = pair(s, 96, 177);
        add(chest, shell([[.13, .164, .13, 0, 0, 2.35], [.25, .2, .152, 0, 0, 2.35], [.37, .2, .148, 0, 0, 2.35], [.45, .165, .128, 0, 0, 2.3]], q[0], q[1], .018), M.navy);
        q = pair(s, 116, 164);
        add(chest, shell([[.2, .202, .155, 0, 0, 2.35], [.226, .205, .158, 0, 0, 2.35]], q[0], q[1], .014, { bend: .012, nv: 6 }), M.steel);
        rivet(chest, M.steel, [Math.sin(s * 70 * D) * .196, .44, Math.cos(70 * D) * .14], .011);
      }
      // Brustbeinkamm + Kometen-Emblem (Kern + zwei Schweife)
      add(chest, shell([[.1, .148, .112], [.24, .19, .144], [.36, .208, .158], [.47, .164, .128]], -6, 6, .014), M.steel);
      const em = grp(chest, -.01, .335, .166); em.scale.setScalar(.92);
      add(em, torus(.088, .014, 32), M.steel, [0, 0, .004]);
      add(em, zloft([[-.02, .078, .078, 0, 0, 2.6], [.01, .082, .082, 0, 0, 2.6], [.026, .072, .072, 0, 0, 2.6], [.032, .046, .046, 0, 0, 2.6]], { seg: 32 }), M.deep);
      add(em, torus(.06, .006, 30), M.glowCyan, [0, 0, .033]);
      add(em, extr(spl([[.02, .034], [.09, .078], [.185, .1], [.222, .078], [.135, .038], [.05, .002], [.02, -.004]]), .016, .003), M.cyanTrim, [0, 0, .024]);
      add(em, extr(spl([[.024, -.028], [.08, -.072], [.152, -.098], [.178, -.076], [.11, -.042], [.045, -.006]]), .016, .003), M.glowCyan, [0, 0, .026]);
      add(em, extr(poly([[.004, .064], [.042, .004], [.004, -.058], [-.036, .004]]), .024, .004), M.glowIce, [0, 0, .036]);
      add(em, extr(poly([[.004, .026], [.017, .002], [.004, -.022], [-.011, .002]]), .028, .002), M.silver, [0, 0, .038]);
      for (const [x, y] of [[-.07, .052], [-.07, -.052], [.0, .084]]) rivet(em, M.steel, [x, y, .02], .011);
      // Kragen
      add(torso, shell([[.46, .166, .122, 0, 0, 2.3], [.52, .14, .112, 0, 0, 2.3], [.565, .124, .108, 0, -0.004, 2.3]], -180, 180, .014, { nu: 34 }), M.gunmetal);
      add(torso, shell([[.48, .152, .122, 0, -0.004, 2.3], [.56, .146, .122, 0, -0.008, 2.3], [.625, .162, .136, 0, -0.012, 2.3]], 64, 296, .017, { tipT: .042, nu: 32 }), M.navy);
      add(torso, shell([[.612, .168, .143, 0, -0.012, 2.3], [.642, .17, .146, 0, -0.014, 2.3]], 84, 276, .01, { tipT: .01, nu: 28 }), M.cyanTrim);
      // Rückenmodul: Kompaktes Aggregat mit zwei Kometen-Schweiffinnen und Düsen
      add(torso, loft([[.11, .05, .03, 0, -.148, 3], [.16, .082, .048, 0, -.152, 3], [.3, .098, .06, 0, -.158, 3], [.43, .084, .052, 0, -.152, 3], [.49, .04, .025, 0, -.142, 3]], { seg: 40 }), M.gunmetal);
      add(torso, shell([[.18, .078, .048, 0, -.152, 3], [.3, .096, .062, 0, -.158, 3], [.42, .078, .052, 0, -.152, 3]], 130, 230, .012, { tipB: .03 }), M.silver);
      add(torso, shell([[.2, .09, .06, 0, -.158, 3], [.4, .08, .055, 0, -.154, 3]], 176, 184, .008, { nu: 6 }), M.glowIce);
      for (const s of [-1, 1]) {
        // Schweiffinnen (nach hinten/unten geschwungen) – Kometenschweif-Silhouette
        add(torso, side(extr(spl([[-.11, .46], [-.24, .58], [-.48, .56], [-.62, .44], [-.44, .44], [-.3, .4], [-.17, .36]]), .024, .005)), M.silver, [s * .085, 0, 0]);
        add(torso, side(extr(spl([[-.25, .545], [-.47, .535], [-.585, .45], [-.44, .465], [-.3, .47]]), .032, .004)), M.glowCyan, [s * .085, 0, 0]);
        // Düsen (nach hinten unten)
        const nz = grp(torso, s * .052, .15, -.16); nz.rotation.x = -2.05;
        add(nz, loft([[-.03, .03, .03], [0, .042, .042], [.05, .036, .036], [.075, .044, .044], [.085, .034, .034]], { seg: 22 }), M.gunmetal);
        add(nz, loft([[.078, .028, .028], [.088, .024, .024]], { seg: 22, sub: 2 }), M.glowIce);
        add(torso, ball(.018, 10), M.glowCyan, [s * .06, .37, -.215]);
      }
      // Helm
      const helm = [[-.04, .05, .055, 0, 0], [-.005, .078, .09, 0, .004, 2.2], [.04, .095, .112, 0, .008, 2.3], [.1, .107, .126, 0, .006, 2.35], [.17, .11, .128, 0, 0, 2.35], [.24, .1, .118, 0, -.004, 2.25], [.3, .076, .092, 0, -.01, 2.2], [.345, .046, .056, 0, -.015, 2.1], [.365, .014, .018, 0, -.018]];
      add(head, loft(helm, { seg: 44, sub: 7 }), M.rubber);
      // Visierband + Leuchtschlitz + Nasensteg + Braue
      add(head, shell([[.08, .108, .126, 0, .007, 2.35], [.11, .111, .129, 0, .006, 2.35], [.158, .112, .13, 0, .002, 2.35]], -70, 70, .009, { bend: .02 }), M.visor);
      add(head, shell([[.11, .114, .133, 0, .006, 2.35], [.134, .115, .134, 0, .005, 2.35]], -52, 52, .011, { nu: 18 }), M.glowCyan);
      add(head, shell([[.1, .115, .135, 0, .006, 2.35], [.16, .116, .135, 0, .002, 2.35]], -4, 4, .015, { tipB: .026, tipT: .01 }), M.steel);
      add(head, shell([[.155, .112, .13, 0, .004, 2.35], [.186, .109, .127, 0, .002, 2.3], [.212, .098, .116, 0, 0, 2.3]], -72, 72, .015, { tipB: -.022, tipT: .012 }), M.navy);
      // Krone + Koralle-Mittelstreifen
      add(head, shell([[.175, .111, .129, 0, 0, 2.35], [.23, .104, .122, 0, -.003, 2.25], [.29, .084, .1, 0, -.008, 2.2], [.335, .056, .068, 0, -.014, 2.1], [.36, .02, .024, 0, -.018]], -180, 180, .014, { nu: 40 }), M.silver);
      add(head, shell([[.17, .114, .131, 0, 0, 2.35], [.24, .105, .123, 0, -.004, 2.25], [.3, .081, .097, 0, -.01, 2.2], [.345, .05, .06, 0, -.015, 2.1]], -7, 7, .011, { nu: 8 }), M.cyanTrim);
      add(head, ball(.015, 12), M.glowIce, [0, .2, .128]);
      // Wangen, Atemmaske, Ohrkapseln
      for (const s of [-1, 1]) {
        let q = pair(s, 58, 104);
        add(head, shell([[.0, .09, .108, 0, .008, 2.2], [.08, .106, .126, 0, .006, 2.3], [.16, .11, .128, 0, .002, 2.35]], q[0], q[1], .014, { skew: .018 }), M.navy);
        add(head, loft([[-.028, .036, .036], [0, .043, .043], [.03, .038, .038], [.04, .022, .022]], { seg: 22 }), M.gunmetal, [s * .112, .125, -.006], [0, 0, -s * Math.PI / 2]);
        add(head, torus(.026, .006, 22), M.glowCyan, [s * .15, .125, -.006], [0, Math.PI / 2, 0]);
        add(head, ball(.011, 10), M.cyanTrim, [s * .152, .125, -.006]);
      }
      add(head, shell([[-.01, .078, .098, 0, .008, 2.2], [.03, .095, .116, 0, .01, 2.3], [.085, .104, .124, 0, .006, 2.35]], -54, 54, .018, { tipB: .03 }), M.silver);
      add(head, shell([[.018, .098, .12, 0, .01, 2.3], [.062, .108, .13, 0, .007, 2.35]], -17, 17, .012, { tipB: .012 }), M.gunmetal);
      add(head, shell([[.024, .104, .127, 0, .009, 2.35], [.036, .106, .129, 0, .008, 2.35]], -11, 11, .009, { nu: 8, nv: 5 }), M.cyanTrim);
      add(head, shell([[.0, .082, .1, 0, .004, 2.2], [.035, .098, .116, 0, .006, 2.3]], 104, 256, .011), M.steel);
      // Asymmetrischer Kamm: große Klingenflosse links (+X), kleine Gegenflosse rechts (−X)
      add(head, side(extr(spl([[.12, .2], [.17, .30], [.12, .40], [.0, .47], [-.14, .485], [-.30, .42], [-.42, .30], [-.27, .31], [-.13, .36], [-.02, .36], [.06, .32], [.11, .25]]), .028, .006)), M.silver, [.046, 0, 0]);
      add(head, side(extr(spl([[.12, .305], [.072, .39], [-.01, .445], [-.13, .455], [-.27, .40], [-.36, .33], [-.25, .345], [-.13, .38], [-.02, .38], [.06, .34], [.10, .285]]), .036, .004)), M.glowCyan, [.046, 0, 0]);
      add(head, side(extr(spl([[.1, .335], [.03, .40], [-.04, .42], [-.12, .42], [-.2, .39], [-.12, .39], [-.04, .375], [.02, .355], [.07, .31]]), .042, .003)), M.glowIce, [.046, 0, 0]);
      add(head, side(extr(spl([[.06, .318], [-.03, .352], [-.14, .34], [-.26, .286], [-.14, .30], [-.03, .312]]), .022, .005)), M.steel, [-.05, 0, 0]);
      add(head, side(extr(spl([[.01, .33], [-.05, .342], [-.13, .328], [-.215, .296], [-.13, .312], [-.04, .322]]), .03, .003)), M.glowCyan, [-.05, 0, 0]);
      // Nackenschutz
      add(head, shell([[-.035, .056, .062, 0, .0, 2.2], [.0, .082, .094, 0, .004, 2.2], [.05, .098, .114, 0, .006, 2.3]], 118, 242, .012, { tipB: .02 }), M.navy);

      // Schultern (asymmetrisch: links große Flügelspange, rechts kompakte Kappe)
      const shL = V(.25, .465, 0), shR = V(-.25, .465, 0);
      const dome = (k) => [[-.1 * k, .1 * k, .105 * k], [-.04 * k, .112 * k, .115 * k], [.02 * k, .108 * k, .112 * k], [.07 * k, .08 * k, .088 * k], [.1 * k, .025 * k, .03 * k]];
      const padL = grp(torso, .275, .485, 0), padR = grp(torso, -.265, .478, 0);
      padL.rotation.z = .13; padR.rotation.z = -.09;
      // Linke Schulter
      add(padL, shell([[-.215, .108, .114], [-.14, .126, .132], [-.07, .12, .126]], 24, 156, .016, { tipB: .05 }), M.navy);
      add(padL, shell(dome(1.16), -40, 220, .02, { tipB: .022, nu: 34 }), M.silver);
      add(padL, shell([[-.185, .121, .127], [-.158, .126, .132]], 50, 130, .011, { nv: 6 }), M.cyanTrim);
      add(padL, shell([[-.2, .112, .118], [-.182, .118, .124]], 62, 118, .009, { nu: 8, nv: 5 }), M.glowCyan);
      // Flügelspange: schlanke, nach außen oben geschwungene Klinge
      add(padL, side(extr(spl([[.1, .128], [.07, .195], [-.01, .28], [-.185, .31], [-.12, .236], [-.08, .17], [-.045, .128], [.03, .158]]), .022, .005)), M.silver, [.112, 0, 0]);
      add(padL, side(extr(spl([[.06, .19], [-.012, .256], [-.14, .288], [-.09, .232], [-.058, .168]]), .03, .004)), M.cyanTrim, [.112, 0, 0]);
      add(padL, side(extr(spl([[.032, .2], [-.018, .246], [-.085, .26], [-.06, .215]]), .034, .003)), M.glowCyan, [.112, 0, 0]);
      for (const z of [-.045, .045]) add(padL, loft([[-.012, .016, .016], [0, .02, .02], [.014, .012, .012]], { seg: 14 }), M.steel, [.128, .118, z], [0, 0, -Math.PI / 2]); // Nieten der Flügelhalterung
      rivet(padL, M.steel, [.135, -.085, .065], .011); rivet(padL, M.steel, [.135, -.085, -.065], .011);
      // Rechte Schulter (kompakt)
      add(padR, shell([[-.185, .096, .102], [-.13, .112, .118], [-.06, .108, .114]], -150, -30, .015, { tipB: .045 }), M.deep);
      add(padR, shell([[-.07, .116, .122], [-.01, .118, .124], [.03, .104, .11]], -158, -22, .014, { tipB: .026 }), M.steel);
      add(padR, shell(dome(.92), -220, 40, .019, { tipB: .02, nu: 30 }), M.navy);
      add(padR, shell([[-.005, .112, .118], [.022, .105, .112]], -128, -52, .01, { nu: 8, nv: 5 }), M.glowIce);
      add(padR, side(extr(spl([[-.02, .06], [-.05, .14], [-.14, .18], [-.1, .11], [-.085, .04], [-.04, .08]]), .018, .004)), M.silver, [-.07, 0, 0]);
      rivet(padR, M.steel, [-.11, -.07, .06], .01); rivet(padR, M.steel, [-.11, -.07, -.06], .01);

      // Arme (Ellbogenseite = +Z)
      const A1 = .30, A2 = .285, L1 = .49, L2 = .49;
      function arm(s) { const u = grp(torso), l = grp(u, 0, -A1, 0);
        add(u, loft([[.07, .02, .02], [.05, .05, .05], [0, .062, .064], [-.08, .056, .058], [-.18, .048, .05], [-.25, .044, .046], [-.29, .034, .034], [-.31, .012, .012]], { fold: [.026, 75] }), M.suit);
        let q = pair(s, 26, 154);
        add(u, shell([[-.23, .048, .05], [-.16, .055, .058], [-.1, .06, .062]], q[0], q[1], .013, { tipB: .018 }), s > 0 ? M.navy : M.deep);
        add(u, shell([[-.275, .046, .048], [-.245, .05, .052]], -180, 180, .011, { nu: 24, nv: 5 }), M.steel);
        add(l, loft([[.05, .012, .012], [.03, .034, .034], [-.01, .045, .046], [-.08, .049, .051], [-.17, .041, .044], [-.25, .032, .034], [-.285, .026, .028]], { fold: [.018, 80] }), M.suit);
        add(l, shell([[-.245, .042, .045], [-.15, .054, .058], [-.06, .06, .064], [-.01, .046, .05]], -180, 180, .013, { nu: 28 }), M.navy);
        q = pair(s, 32, 148);
        add(l, shell([[-.23, .046, .049], [-.15, .058, .062], [-.07, .064, .068]], q[0], q[1], .014, { tipB: .018, tipT: .012 }), M.silver);
        q = pair(s, 85, 95);
        add(l, shell([[-.2, .052, .056], [-.1, .064, .069]], q[0], q[1], .008, { nu: 6 }), M.glowCyan);
        add(l, shell([[-.275, .036, .038], [-.248, .044, .046]], -180, 180, .011, { nu: 26, nv: 5 }), M.cyanTrim);
        return { u, l }; }
      const armL = arm(1), armR = arm(-1);

      // Beine
      function leg(s) { const u = grp(hips, s * .095, -.03, 0), l = grp(u, 0, -L1, 0), f = grp(fig);
        add(u, loft([[.05, .04, .044], [.02, .072, .08], [-.06, .086, .094], [-.17, .08, .088], [-.30, .066, .073], [-.41, .056, .062], [-.46, .045, .05], [-.495, .016, .016]], { fold: [.026, 55] }), M.suit);
        let q = pair(s, 26 - 58, 26 + 58);
        add(u, shell([[-.39, .058, .065, 0, 0, 2.4], [-.27, .076, .084, 0, 0, 2.4], [-.14, .092, .101, 0, 0, 2.4], [-.05, .086, .094, 0, 0, 2.4]], q[0], q[1], .019, { tipB: .034, tipT: .02 }), M.silver);
        q = pair(s, 26 - 16, 26 + 16);
        add(u, shell([[-.33, .07, .078, 0, 0, 2.4], [-.21, .088, .097, 0, 0, 2.4]], q[0], q[1], .011, { tipB: .03, tipT: .012 }), M.cyanTrim);
        q = pair(s, 84, 96);
        add(u, shell([[-.37, .064, .072, 0, 0, 2.4], [-.2, .086, .095, 0, 0, 2.4]], q[0], q[1], .009, { nu: 6 }), M.glowCyan);
        q = pair(s, 122, 238);
        add(u, shell([[-.43, .056, .064], [-.28, .07, .078], [-.13, .086, .094]], q[0], q[1], .014, { tipT: .018 }), M.navy);
        for (const y of [-.34, -.15]) { const c = sampler([[-.4, .058, .064], [-.1, .086, .094]])((y + .4) / .3); add(u, shell([[y - .013, c[1], c[2]], [y + .013, c[1], c[2]]], -180, 180, .007, { nu: 30, nv: 4 }), M.rubber); }
        // Knie + Schienbein
        add(l, loft([[.05, .015, .015], [.03, .042, .042], [-.02, .056, .06], [-.1, .062, .068, 0, -.01], [-.2, .056, .062, 0, -.012], [-.32, .044, .048], [-.42, .04, .044], [-.465, .028, .028]]), M.suit);
        add(l, shell([[-.43, .046, .052, 0, .004, 2.4], [-.32, .052, .058, 0, .004, 2.4], [-.2, .064, .072, 0, .002, 2.4], [-.085, .062, .07, 0, 0, 2.4]], -92, 92, .019, { tipT: .04, tipB: -.02 }), M.silver);
        add(l, shell([[-.068, .056, .064, 0, 0, 2.4], [0, .064, .072, 0, 0, 2.4], [.072, .054, .062, 0, 0, 2.4]], -66, 66, .02, { tipB: .032, tipT: .018 }), M.steel);
        add(l, shell([[-.026, .07, .08, 0, 0, 2.4], [.026, .07, .08, 0, 0, 2.4]], -12, 12, .01, { nv: 5 }), M.cyanTrim);
        add(l, loft([[-.0, .066, .066], [.028, .068, .068], [.034, .05, .05]], { seg: 20 }), M.steel, [s * .072, 0, 0], [0, 0, -s * Math.PI / 2]);
        add(l, shell([[-.38, .052, .06, 0, .004], [-.14, .064, .074, 0, .002]], -5, 5, .01, { nu: 6 }), M.glowCyan);
        add(l, shell([[-.4, .05, .054, 0, -.002], [-.26, .056, .062, 0, -.008], [-.12, .064, .072, 0, -.012]], 104, 256, .014, { tipT: .026 }), M.navy);
        add(l, shell([[-.435, .048, .052], [-.385, .052, .058]], -180, 180, .014, { nu: 30, nv: 6 }), M.gunmetal);
        add(l, shell([[-.115, .067, .075], [-.08, .071, .079]], -58, 58, .014, { nv: 6, tipT: .018 }), M.cyanTrim);
        // Stiefel
        const F = (k = 0) => [[-.11, .028 + k, .026 + k, 0, -.028, 2.6], [-.09, .046 + k, .044 + k, 0, -.044, 2.8], [-.025, .056 + k, .064 + k, 0, -.066, 3.0], [.045, .06 + k, .062 + k, 0, -.068, 3.0], [.115, .058 + k, .047 + k, 0, -.056, 3.0], [.185, .048 + k, .034 + k, 0, -.042, 2.8], [.235, .032 + k, .02 + k, 0, -.028, 2.6], [.262, .014 + k, .01 + k, 0, -.02, 2.4]];
        add(f, loft(F(), { seg: 40 }).rotateX(Math.PI / 2), M.rubber);
        add(f, shell(F(.002).slice(4), 100, 260, .012, { tipB: .03 }).rotateX(Math.PI / 2), M.silver);
        add(f, shell(F(.002).slice(2, 5), 108, 252, .011, { tipT: .008 }).rotateX(Math.PI / 2), M.navy);
        add(f, shell(F(.002).slice(0, 3), 98, 262, .012).rotateX(Math.PI / 2), M.cyanTrim);
        add(f, shell(F(.003).slice(2, 5), 174, 186, .008, { nu: 6 }).rotateX(Math.PI / 2), M.glowCyan);
        add(f, loft([[.04, .06, .066], [.09, .06, .066], [.13, .052, .058], [.15, .038, .04]]), M.suit);
        add(f, shell([[.085, .066, .073], [.125, .06, .066], [.14, .05, .056]], -180, 180, .013, { nu: 28, nv: 6 }), M.gunmetal);
        add(f, side(extr(spl([[-.085, .155], [-.155, .185], [-.12, .07], [-.1, .02]]), .02, .005)), M.steel, [0, 0, 0]); // Fersensporn
        add(f, extr(spl([[-.06, -.12], [-.074, -.02], [-.08, .12], [-.06, .2], [0, .232], [.06, .2], [.08, .12], [.074, -.02], [.06, -.12], [0, -.14]]), .024, .005).rotateX(Math.PI / 2), M.steel, [0, .01, 0]);
        return { u, l, f }; }
      const legL = leg(1), legR = leg(-1);

      // Waffe „Funkenschleuder“: Doppeltonne, Lauf = +Z
      const gun = grp(torso);
      // Gehäuse
      add(gun, zloft([[-.2, .035, .055, 0, .045, 3], [-.16, .05, .07, 0, .05, 3.2], [-.06, .06, .08, 0, .058, 3.4], [.06, .06, .08, 0, .06, 3.4], [.14, .05, .066, 0, .06, 3.2], [.18, .036, .05, 0, .06, 3]], { seg: 28 }), M.gunmetal);
      // Rückenkamm Ivory + Koralle-Rennstreifen
      add(gun, side(extr(poly([[-.15, .1], [-.09, .14], [.05, .148], [.14, .105], [.16, .085], [.04, .095], [-.09, .088]]), .118, .008)), M.silver);
      add(gun, side(extr(poly([[-.07, .138], [-.01, .143], [.06, .128], [.06, .118], [0, .133], [-.07, .128]]), .122, .004)), M.cyanTrim);
      // Seitenwangen mit Leuchtfenstern
      for (const s of [-1, 1]) {
        add(gun, side(extr(poly([[-.1, .02], [.08, 0], [.13, .05], [.1, .11], [-.06, .12], [-.12, .075]]), .018, .005)), M.navy, [s * .06, 0, 0]);
        add(gun, side(extr(poly([[-.02, .07], [.06, .065], [.075, .085], [-.02, .09]]), .012, .003)), M.glowCyan, [s * .068, 0, 0]);
        add(gun, side(extr(poly([[-.09, .045], [-.03, .035], [-.03, .075], [-.09, .08]]), .014, .004)), M.glowIce, [s * .067, 0, 0]);
        rivet(gun, M.steel, [s * .072, .105, .04], .009);
      }
      // Energiezelle hinten + Koralle-Band
      add(gun, zloft([[-.28, .034, .04, 0, .05, 3], [-.25, .054, .062, 0, .05, 3], [-.17, .046, .056, 0, .05, 3]], { seg: 24 }), M.navy);
      add(gun, zloft([[-.262, .03, .03, 0, .1, 2.4], [-.24, .037, .037, 0, .1, 2.4], [-.185, .03, .03, 0, .1, 2.4]], { seg: 22 }), M.glowIce);
      add(gun, zloft([[-.15, .052, .064, 0, .052, 3.3], [-.125, .054, .066, 0, .054, 3.3]], { seg: 24, sub: 3 }), M.cyanTrim);
      // Doppeltonne: zwei Läufe nebeneinander
      for (const s of [-1, 1]) {
        const cx = s * .042;
        add(gun, zloft([[.16, .032, .032, cx, .06, 2.6], [.2, .038, .038, cx, .06, 2.6], [.36, .03, .03, cx, .06, 2.6], [.4, .04, .04, cx, .06, 3], [.44, .04, .04, cx, .06, 3], [.448, .03, .03, cx, .06, 3]], { seg: 24 }), M.steel);
        for (const z of [.235, .315]) add(gun, torus(.047, .013, 22), M.gunmetal, [cx, .06, z]);
        for (const z of [.275, .355]) add(gun, torus(.04, .009, 22), M.glowIce, [cx, .06, z]);
        add(gun, torus(.04, .011, 22), M.cyanTrim, [cx, .06, .42]);
        add(gun, zloft([[.446, .028, .028, cx, .06, 2.6], [.452, .022, .022, cx, .06, 2.6]], { seg: 20, sub: 2 }), M.glowIce);
      }
      // Laufklemme (verbindet die zwei Tonnen)
      add(gun, side(extr(poly([[.238, .018], [.272, .018], [.29, .06], [.272, .102], [.238, .102]]), .15, .006)), M.navy);
      add(gun, side(extr(poly([[.25, .05], [.28, .05], [.286, .06], [.28, .07], [.25, .07], [.244, .06]]), .156, .004)), M.cyanTrim);
      // Abzugsbügel + Vordergriff
      add(gun, tube([[0, -.05, .05], [0, -.12, .06], [0, -.145, .105], [0, -.11, .145], [0, -.07, .15]], .011), M.steel);
      add(gun, loft([[-.095, .014, .018], [-.04, .019, .023], [.02, .019, .023], [.03, .013, .015]], { seg: 16 }), M.rubber, [0, -.02, .2]);
      // Zielschiene
      add(gun, side(extr(poly([[-.055, .15], [-.046, .19], [.028, .19], [.046, .15]]), .04, .005)), M.gunmetal);
      add(gun, side(extr(poly([[-.026, .176], [-.026, .185], [.018, .185], [.024, .176]]), .046, .002)), M.glowCyan);
      const muzzle = grp(gun, 0, .06, .458);

      // Hände (Griff um Y-Achse am lokalen Ursprung, Handrücken bei −Z)
      function hand(s) { const h = Object.assign(grp(gun), { name: 'hand' }), R = .034;
        add(h, loft([[-.115, .02, .022], [-.1, .027, .029], [-.07, .028, .036, -s * .004, 0, 2.5], [-.042, .024, .045, -s * .01, 0, 2.8], [-.022, .016, .04, -s * .014, 0, 2.6]]).rotateX(Math.PI / 2), M.rubber);
        for (let i = 0; i < 4; i++) { const y = .03 - i * .0215, p = []; for (let a = 188; a <= [402, 412, 406, 390][i]; a += 22) p.push([Math.sin(a * D) * (R + (a < 215 ? .003 : 0)) * s, y, Math.cos(a * D) * R]);
          add(h, tube(p, .0118, 30), M.suit); const e = p[p.length - 1]; add(h, ball(.0118, 12), M.suit, e);
          add(h, loft([[-.0095, .006, .007], [0, .009, .012], [.0095, .006, .007]], { seg: 14 }), i % 2 ? M.steel : M.cyanTrim, [-s * (R + .008), y, -.004]); }
        const q = []; for (let a = 176; a >= 48; a -= 16) q.push([Math.sin(a * D) * R * s, .024 + (176 - a) * .00014, Math.cos(a * D) * R]); add(h, tube(q, .013, 24), M.suit); add(h, ball(.013, 12), M.suit, q[q.length - 1]);
        add(h, loft([[-.09, .014, .022, -s * .018, 0, 3], [-.06, .016, .032, -s * .02, 0, 3], [-.034, .013, .034, -s * .024, 0, 3]]).rotateX(Math.PI / 2), M.silver);
        return h; }
      const hR = hand(1); hR.position.set(0, -.03, 0); hR.rotation.x = .12;
      const hL = hand(-1); hL.position.set(0, -.02, .2); hL.rotation.x = .12;
      hR.updateMatrix(); hL.updateMatrix(); const wR = V(0, 0, -.1).applyMatrix4(hR.matrix), wL = V(0, 0, -.1).applyMatrix4(hL.matrix);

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
      // Posen (torso-lokal): lässig (0) -> Kampfpose (1). P1 gleicht Körperdrehung (−.14 −.22) und Neigung (+.085) aus → Lauf zeigt in Welt nach +Z.
      const P0 = { g: V(-.13, .05, .2) }, P1 = { g: V(-.07, .31, .2) }; // nur Positionen; Ausrichtung in update() weltseitig
      const restL = V(.275, -.02, .14); // linke Hand ruht in der Kampfpose-losen Haltung neben der Hüfte

      /* ---------- Animation (Kometenschuss-Rückstoß + Laufen, Springen, Ausweichen) ---------- */
      let k = 0, kf = 0;
      const mix = (a, b, kk) => a + (b - a) * (kk === undefined ? k : kk), inv = new T.Matrix4(), tmp = V(), _pq = new T.Quaternion(), _wq = new T.Quaternion(), _eu = new T.Euler();
      // Chicken-Tanz: Flügelhand-Ziel (torso-lokal) – Ellbogen seitlich raus, Hand flattert steil auf und ab
      const _zAxis = V(0, 0, 1), _gd = V(), _tR = V(), _tL = V(), _tl = V();
      function wingTarget(s, sh, fl, o) { return o.set(s * (Math.abs(sh.x) + A1 * .34 + A1 * .16 * Math.max(0, fl)), sh.y + A1 * .18 + A1 * .85 * fl, .10 + A1 * .12); }
      const LOCO = window.NULLSPUR_LOCO; let mv = null; // Laufbewegung (Models/js/locomotion.js)
      function foot(L, s, x0, z0, r0, x1, z1, r1, walk, g, air) {
        const ph = g + (s > 0 ? 0 : Math.PI);
        const strideZ = .22 * Math.sin(ph) * walk, strideY = .1 * Math.max(0, Math.cos(ph)) * walk + .16 * air;
        L.f.position.set(mix(x0, x1, kf), strideY, mix(z0, z1, kf) + strideZ + .05 * air);
        L.f.rotation.y = mix(r0, r1, kf);
        if (mv) LOCO.foot(L.f, s, mv);
        const an = V(0, .11, 0).applyQuaternion(L.f.quaternion).add(L.f.position).applyMatrix4(inv);
        const pole = V(Math.sin(L.f.rotation.y), 0, Math.cos(L.f.rotation.y)).applyQuaternion(hips.quaternion.clone().invert());
        ik(L, V(s * .095, -.03, 0), an, pole, L1, L2);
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
        const dir = st.dir < 0 ? -1 : 1; // +1 vorwärts, −1 rückwärts
        const br = Math.sin(t * 1.75), sw = Math.sin(t * .6), calm = 1 - k * .75;
        hips.position.set(sw * .024 * calm + Math.sin(g) * .012 * walk + dS * .085, mix(1.04, .975) + br * .0025 - Math.abs(sw) * .006 * calm - Math.abs(Math.cos(g)) * .024 * walk - .11 * st.crouch - .06 * st.land - .02 * air + dn * (-.042 + .05 * Math.abs(Math.cos(dg))), mix(0, -.02) - rec * .022 + dS * .02);
        hips.rotation.set(mix(0, .05) + .05 * walk * dir + dn * .06, mix(-.05, -.14) + sw * .03 * calm + Math.sin(g) * .07 * walk + dS * .42, sw * .03 * calm + Math.sin(g) * .035 * walk + dS * .20);
        torso.rotation.set(mix(.015, .085) + br * .007 - rec * .06 + .065 * walk * dir + .1 * st.crouch + dn * .03 + d2 * .04, mix(.035, -.22) - sw * .03 * calm - Math.sin(g) * .1 * walk - dS * .5, -sw * .035 * calm - dS * .24);
        chest.scale.set(1 + br * .006, 1 + br * .003, 1 + br * .012);
        head.rotation.set(mix(.02, -.055) - br * .006 + .03 * walk * dir + dn * .05 + d2 * .17, mix(Math.sin(t * .37) * .22, .36) + dS * .20, mix(0, -.06) - dS * .14);
        if (mv) LOCO.body(mv, k, hips, torso, head);
        padL.position.y = .485 + br * .004; padR.position.y = .478 + br * .004;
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
          // Waffe
          gun.position.lerpVectors(P0.g, P1.g, k); if (mv) LOCO.gun(gun.position, mv, k); gun.position.y += br * .004 * calm + d2 * .11; gun.position.z += Math.sin(Math.PI * k) * .03; gun.position.x += dS * .09;
          // Ausrichtung weltseitig: lässig schräg nach unten (k = 0) -> waagerecht nach +Z (k = 1)
          torso.updateWorldMatrix(true, false); torso.getWorldQuaternion(_pq);
          _eu.set(-rec * .10 + mix(.36, -.012, k) + Math.sin(t * 1.75) * .006 * calm + .06 * st.crouch - .05 * air - d2 * .2, mix(-.34, 0, k) + Math.sin(t * .8) * .012 * calm + dS * .3, mix(.10, 0, k) + sw * .03 * calm + Math.sin(g) * .05 * walk + dS * .5);
          _wq.setFromEuler(_eu); if (st.aim) _wq.premultiply(st.aim); gun.quaternion.copy(_pq.invert().multiply(_wq));
          if (rec) { gun.position.addScaledVector(V(0, 0, 1).applyQuaternion(gun.quaternion), -rec * .035); }
          // Rechte Hand am Griff, linke Hand: ruht an der Hüfte (0) und greift an den Vordergriff (1)
          ik(armR, shR, wR.clone().applyQuaternion(gun.quaternion).add(gun.position), V(mix(-.78, -.85), -.5, mix(-.7, -.35)), A1, A2);
          tmp.copy(wL).applyQuaternion(gun.quaternion).add(gun.position); tmp.lerpVectors(restL, tmp, Math.min(1, Math.max(0, k * 1.15)));
          ik(armL, shL, tmp, V(mix(.85, .6), -.6, mix(-.45, -.05)), A1, A2);
        }
        hips.updateMatrix(); inv.copy(hips.matrix).invert();
        foot(legL, 1, .14, .035, .16, .155, .2, .08, walk, g, air); foot(legR, -1, -.145, -.03, -.5, -.16, -.24, -.72, walk, g, air);
        for (const c of cloths) { const p = c.g.attributes.position, b = c.b; for (let i = 0; i < p.count; i++) { const j = i * 3, q = Math.max(0, .05 - b[j + 1]) / c.len, w = Math.sin(t * 1.7 - q * 3.2 + c.ph + b[j] * 9) * .016 * q; p.array[j] = b[j] * (1 + .12 * q * k) + w * .6 - sw * .022 * q * calm; p.array[j + 2] = b[j + 2] + w - q * q * k * .17 + q * .06 * walk * dir; p.array[j + 1] = b[j + 1] + q * q * k * .05; } p.needsUpdate = true; c.g.computeVertexNormals(); }
        M.glowCyan.emissiveIntensity = 1.7 + .25 * Math.sin(t * 2.3) + rec * 3.0 + k * .35;
        M.glowIce.emissiveIntensity = 1.85 + .3 * Math.sin(t * 1.8 + 1) + rec * 3.8 + k * .3;
      }

      return { height: 1.99, centerY: 1.0, muzzle: muzzle, update: update };
    }
  });
})();
