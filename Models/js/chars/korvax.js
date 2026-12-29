/* KORVAX-7 · Sturmstahl – die wandelnde Festung
   Design-Überarbeitung nach dem Vorbild von ODRA Vantil (Models/js/chars/odra.js):
   prozedurale Loft-/Shell-Panzerung, Zwei-Knochen-IK für Arme und Beine, Stoffbahnen mit Schwung.
   Schwerer, breitester Frontkämpfer der Arena: Turmhelm mit hoher Sturmflosse, gewaltige linke
   Turmpauldron, großer Sturmschild am linken Arm, Handgelenk-Kanone "Pulshammer" rechts,
   Sturmrohre am Rücken. Palette Sturmstahl: Stahl (0x93a2b0), Elfenbein (0xe2d9c2), Petrol
   (0x1a6572 / 0x0d3740), Koralle (0xf4602f), Sturmentladungs-Cyan (#38e0ff) und warme
   Reaktorlichter (#ff7a29).
   Waffe "Pulshammer": Handgelenk-Kanone am rechten Arm (Coil-Ringe, Hammerkopf-Prongs),
   "Sturmschild" am linken Arm (Schildstoß im Dodge). Emblem: Doppel-Chevron im Ring.
   Schuss "Sturmentladung": gezackter Lichtbogen mit glühender Spitze (js/effects.js, "arc"). */
(function () {
  const GC = window.GC;
  GC.register({
    id: 'korvax',
    name: 'KORVAX-7',
    subtitle: 'Sturmstahl',
    desc: 'KORVAX-7 wurde als Söldner für die Schwerkraft-Kammern der Arena 9 geklont und überlebte jede Runde. Sein Panzerzorn treibt ihn an, Gegner in einer einzigen Salve Pulshammer-Energie zu zerlegen.',
    weapon: 'Pulshammer · Handgelenk-Kanone',
    accent: '#38e0ff',
    accent2: '#ff7a29',
    shot: { name: 'Sturmentladung', type: 'arc', color: 0x38e0ff, sound: 'arc', cd: 0.38, life: 0.95, speed: 36, flash: 0.6 },

    build: function (T, parent) {
      const V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z), D = Math.PI / 180;

      /* ---------- Texturen ---------- */
      let seed = 19; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
      function tex(n, draw, rx = 1, ry = 1) { const c = document.createElement('canvas'); c.width = c.height = n; draw(c.getContext('2d'), n); const t = new T.CanvasTexture(c); t.wrapS = t.wrapT = T.RepeatWrapping; t.repeat.set(rx, ry); t.anisotropy = 8; return t; }
      const weave = tex(64, (g, n) => { for (let y = 0; y < n; y += 8) for (let x = 0; x < n; x += 8) { const a = ((x + y) / 8) % 2; g.fillStyle = a ? '#ccc' : '#555'; g.fillRect(x, y, 8, 8); g.fillStyle = a ? '#fff' : '#888'; a ? g.fillRect(x, y + 2, 8, 3) : g.fillRect(x + 2, y, 3, 8); } }, 14, 14);
      const wear = tex(512, (g, n) => { g.fillStyle = '#b4b4b4'; g.fillRect(0, 0, n, n); for (let i = 0; i < 900; i++) { const v = 135 + rnd() * 95 | 0; g.fillStyle = `rgba(${v},${v},${v},.25)`; g.beginPath(); g.arc(rnd() * n, rnd() * n, rnd() * 22, 0, 7); g.fill(); }
        for (let i = 0; i < 150; i++) { g.strokeStyle = `rgba(255,255,255,${rnd() * .5})`; g.lineWidth = rnd() * 1.4; const x = rnd() * n, y = rnd() * n; g.beginPath(); g.moveTo(x, y); g.lineTo(x + rnd() * 44 - 22, y + rnd() * 30 - 15); g.stroke(); }
        g.strokeStyle = 'rgba(40,40,40,.55)'; for (let i = 0; i < 26; i++) { g.lineWidth = .6 + rnd(); const x = rnd() * n, y = rnd() * n, a = rnd() * 6.3, l = 18 + rnd() * 46; g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l); g.stroke(); } });

      /* ---------- Materialien: Metall-/Rauheitskontrast ---------- */
      const DS = T.DoubleSide, std = o => new T.MeshStandardMaterial({ side: DS, ...o });
      const M = {
        ivory: new T.MeshPhysicalMaterial({ side: DS, color: 0xe2d9c2, roughness: .56, metalness: .06, roughnessMap: wear, clearcoat: .42, clearcoatRoughness: .3 }),
        petrol: new T.MeshPhysicalMaterial({ side: DS, color: 0x1a6572, roughness: .44, metalness: .48, roughnessMap: wear, clearcoat: .55, clearcoatRoughness: .22 }),
        deep: new T.MeshPhysicalMaterial({ side: DS, color: 0x0d3740, roughness: .5, metalness: .5, roughnessMap: wear, clearcoat: .35, clearcoatRoughness: .3 }),
        steel: std({ color: 0x93a2b0, roughness: .32, metalness: 1, roughnessMap: wear }),
        gunmetal: std({ color: 0x39434d, roughness: .46, metalness: .95, roughnessMap: wear }),
        coral: std({ color: 0xf4602f, roughness: .5, metalness: .35, roughnessMap: wear }),
        suit: std({ color: 0x0d1a21, roughness: .92, bumpMap: weave, bumpScale: .7 }),
        cloth: std({ color: 0x133a44, roughness: .95, bumpMap: weave, bumpScale: .9 }),
        rubber: std({ color: 0x0a1216, roughness: .82 }),
        visor: new T.MeshPhysicalMaterial({ side: DS, color: 0x05131a, roughness: .1, metalness: .45, clearcoat: 1 }),
        glow: std({ color: 0x07323d, emissive: 0x38e0ff, emissiveIntensity: 1.8, roughness: .38 }),
        glowWarm: std({ color: 0x3a1706, emissive: 0xff7a29, emissiveIntensity: 1.6, roughness: .42 }),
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
      /* gewölbte Panzerplatte mit gerundeten Kanten */
      function shell(secs, a0, a1, th = .014, { tipB = 0, tipT = 0, bend = 0, skew = 0, nu = 10, nv = 7 } = {}) { nu = Math.min(nu, 12); nv = Math.min(nv, 8); const S = sampler(secs);
        const ax = (n, e) => { const r = [[0, 0], [0, .65], [e * .35, .93], [e, 1]]; for (let i = 1; i < n; i++) r.push([e + (1 - 2 * e) * i / n, 1]); r.push([1 - e, 1], [1 - e * .35, .93], [1, .65], [1, 0]); return r; };
        const y0 = S(0)[0], H = S(1)[0] - y0, W = Math.abs(a1 - a0) * D * S(.5)[1], U = ax(nu, Math.min(.2, th * .7 / W)), Q = ax(nv, Math.min(.2, th * .7 / H));
        return grid((i, j) => { const [u, ou] = U[i], [v, ov] = Q[j], c = S(v), q = pt(c, (a0 + (a1 - a0) * u) * D, th * Math.min(ou, ov)), k = 1 - Math.abs(2 * u - 1); q[1] += tipT * k * v - tipB * k * (1 - v) + bend * Math.sin(Math.PI * u) + skew * (u - .5); return q; }, U.length, Q.length, (i, j) => [U[i][0], Q[j][0]]); }
      function extr(shape, d, b = .004, seg = 24) { const g = new T.ExtrudeGeometry(shape, { depth: Math.max(.0001, d - 2 * b), bevelEnabled: b > 0, bevelThickness: b, bevelSize: b, bevelOffset: -b, bevelSegments: 1, curveSegments: Math.min(seg, 8) }); g.translate(0, 0, -d / 2 + b); return g; }
      const side = g => g.rotateY(-Math.PI / 2); // Form in (z,y) -> Platte quer in X
      const poly = a => new T.Shape(a.map(p => new T.Vector2(...p)));
      const spl = a => new T.Shape(new T.SplineCurve([...a, a[0]].map(p => new T.Vector2(...p))).getPoints(a.length * 4).slice(0, -1));
      function arc(R, w, a0, a1, taper = 1, n = 56) { const o = [], q = []; for (let i = 0; i <= n; i++) { const u = i / n, a = (a0 + (a1 - a0) * u) * D, h = w * (1 - taper + taper * Math.sin(Math.PI * (.06 + .88 * u))); o.push([Math.cos(a) * (R + h), Math.sin(a) * (R + h)]); q.unshift([Math.cos(a) * (R - h), Math.sin(a) * (R - h)]); } return poly([...o, ...q]); }
      const tube = (a, r, n = 14) => new T.TubeGeometry(new T.CatmullRomCurve3(a.map(p => V(...p))), Math.min(n, 16), r, 6);
      const torus = (R, r, seg = 16) => new T.TorusGeometry(R, r, 6, seg);
      const ball = (r, s = 8) => new T.SphereGeometry(r, s, Math.max(5, s - 3));
      function add(par, g, m, p, r, s) { const o = new T.Mesh(g, m); o.castShadow = m !== M.glow && m !== M.glowWarm; if (p) o.position.set(...p); if (r) o.rotation.set(...r); if (s) o.scale.set(...s); par.add(o); return o; }
      const grp = (par, x = 0, y = 0, z = 0) => { const g = new T.Group(); g.position.set(x, y, z); par.add(g); return g; };
      const pair = (s, a, b) => s > 0 ? [a, b] : [-b, -a]; // Spiegelung von Winkelbereichen für die rechte Seite
      function rivet(par, m, p, r = .012) { return add(par, ball(r, 10), m, p); }
      /* Emblem: Doppel-Chevron (Sturmstahl-Rang) */
      function emblem(par, m, s, p, r) { const g = grp(par, ...p); g.rotation.set(...r); g.scale.setScalar(s);
        add(g, extr(poly([[-.62, -.06], [0, .54], [.62, -.06], [.62, -.40], [0, .20], [-.62, -.40]]), .16, .03), m);
        add(g, extr(poly([[-.40, -.56], [0, -.12], [.40, -.56], [.40, -.80], [0, -.36], [-.40, -.80]]), .16, .03), m); return g; }

      /* ---------- Figur (Ursprung auf dem Boden, Schwerkraft/Springen/Ausweichen übernimmt die Laufzeit) ---------- */
      const fig = grp(parent, 0, 0, 0), hips = grp(fig, 0, 1.035, 0), torso = grp(hips, 0, .075, 0), head = grp(torso, 0, .565, .02);
      torso.scale.set(1.08, 1.02, 1.05); // Sturmstahl: breiterer, wuchtigerer Rumpf
      // Becken
      add(hips, loft([[-.14, .06, .07], [-.10, .165, .115], [-.03, .19, .128], [.05, .185, .122], [.115, .17, .114]], { fold: [.012, 60] }), M.suit);
      const beltS = [[.04, .19, .132, 0, 0, 2.4], [.105, .18, .126, 0, 0, 2.4]];
      add(hips, shell(beltS, -180, 180, .018), M.gunmetal);
      add(hips, shell([[.045, .196, .138, 0, 0, 2.4], [.06, .196, .138, 0, 0, 2.4]], -180, 180, .01, { nu: 40, nv: 5 }), M.steel);
      // Gürtelschnalle mit Emblem
      add(hips, side(extr(poly([[-.085, .028], [-.085, .118], [.085, .118], [.085, .028], [.055, .018], [-.055, .018]]), .06, .012)), M.coral, [0, 0, .132]);
      add(hips, side(extr(poly([[-.062, .04], [-.062, .106], [.062, .106], [.062, .04]]), .072, .008)), M.gunmetal, [0, 0, .134]);
      emblem(hips, M.glowWarm, .048, [.0, .075, .172], [0, 0, 0]);
      // Schrittplatte + Seitentaschen
      add(hips, shell([[-.15, .075, .118], [-.05, .16, .142], [.05, .18, .14]], -32, 32, .022, { tipB: .055 }), M.petrol);
      add(hips, shell([[-.10, .09, .134], [-.02, .15, .15], [.04, .165, .148]], -14, 14, .012, { tipB: .03 }), M.steel);
      for (const s of [-1, 1]) {
        let q = pair(s, 62, 104);
        add(hips, shell([[-.17, .2, .135], [-.08, .21, .142], [.045, .19, .13]], q[0], q[1], .022, { tipB: .05 }), M.deep); // Seitentasche
        q = pair(s, 70, 96);
        add(hips, shell([[-.15, .214, .148], [-.085, .218, .152]], q[0], q[1], .011, { tipB: .02 }), M.coral);
        // Tassetten (Hüftplatten) über den Oberschenkeln
        q = pair(s, 48, 132);
        add(hips, shell([[-.21, .215, .145], [-.09, .215, .145], [.05, .192, .13]], q[0], q[1], .018, { tipB: .055 }), M.petrol);
        q = pair(s, 52, 128);
        add(hips, shell([[-.2, .222, .152], [-.165, .222, .152]], q[0], q[1], .01, { tipB: .03 }), M.ivory);
        q = pair(s, 62, 118);
        add(hips, shell([[-.165, .226, .156], [-.10, .226, .157]], q[0], q[1], .009, { tipB: .025 }), M.steel);
        q = pair(s, 86, 94);
        add(hips, shell([[-.2, .222, .152], [-.11, .222, .153]], q[0], q[1], .008, { nu: 6 }), M.glow);
        rivet(hips, M.steel, [Math.sin((s * 58) * D) * .235, -.03, Math.cos(s * 58 * D) * .162], .013);
        rivet(hips, M.steel, [Math.sin((s * 122) * D) * .235, -.03, Math.cos(s * 122 * D) * .162], .013);
      }
      // Stoffbahnen (schwerer Kittel: Seiten und Rücken)
      const cloths = []; function panel(a0, a1, len, m) { const sec = [[-len, .27, .28, 0, -.025], [-len * .5, .225, .215, 0, -.012], [.05, .186, .134]], g = shell(sec, a0, a1, .007, { tipB: .06, nu: 26, nv: 26 });
        const p = g.attributes.position; for (let i = 0; i < p.count; i++) { const k = Math.max(0, .05 - p.getY(i)) / len, a = Math.atan2(p.getX(i), p.getZ(i)), f = 1 + .05 * k * Math.sin(a * 13); p.setX(i, p.getX(i) * f); p.setZ(i, p.getZ(i) * f); }
        add(hips, g, m).castShadow = true; cloths.push({ g, b: p.array.slice(), len, ph: a0 }); }
      panel(100, 172, .60, M.cloth); panel(176, 248, .68, M.cloth); panel(252, 296, .38, M.deep);
      // Rumpf
      const chest = grp(torso);
      const body = [[-.10, .17, .115, 0, 0, 2.4], [0, .16, .11, 0, 0, 2.4], [.10, .185, .122, 0, 0, 2.4], [.22, .228, .152, 0, 0, 2.5], [.34, .252, .174, 0, 0, 2.5], [.44, .246, .166, 0, 0, 2.4], [.52, .205, .14, 0, 0, 2.3], [.57, .148, .11, 0, 0, 2.2], [.63, .104, .092], [.70, .09, .086]];
      add(torso, loft(body, { seg: 44 }), M.suit);
      // Bauchlamellen
      for (let i = 0; i < 3; i++) { const y = -.015 + i * .058, w = .152 + i * .014; add(torso, shell([[y, w, .108 + i * .008, 0, 0, 2.4], [y + .052, w + .012, .114 + i * .009, 0, 0, 2.4]], -50 + i * 2, 50 - i * 2, .016, { tipB: .016, tipT: -.012 }), i % 2 ? M.petrol : M.steel); }
      // Brustpanzer
      for (const s of [-1, 1]) {
        let q = pair(s, 5, 86);
        const pec = [[.16, .2, .135, 0, 0, 2.5], [.23, .236, .16, 0, 0, 2.5], [.32, .256, .178, 0, 0, 2.5], [.41, .24, .166, 0, 0, 2.4], [.475, .196, .136, 0, 0, 2.3]];
        add(chest, shell(pec, q[0], q[1], .024, { skew: .05 }), M.ivory);
        q = pair(s, 14, 74);
        add(chest, shell([[.175, .214, .148, 0, 0, 2.5], [.20, .228, .16, 0, 0, 2.5]], q[0], q[1], .013, { skew: .02, nv: 6 }), M.coral);
        q = pair(s, 28, 66);
        add(chest, shell([[.265, .246, .172, 0, 0, 2.5], [.282, .252, .176, 0, 0, 2.5]], q[0], q[1], .015, { skew: .03, nv: 6 }), M.glow);
        q = pair(s, 12, 54);
        add(chest, shell([[.385, .242, .166, 0, 0, 2.4], [.425, .228, .156, 0, 0, 2.4]], q[0], q[1], .014, { skew: .02 }), M.steel);
        q = pair(s, 68, 114);
        add(chest, shell([[.04, .162, .12], [.13, .186, .134], [.21, .218, .15]], q[0], q[1], .016), M.deep);
        q = pair(s, 96, 177);
        add(chest, shell([[.14, .19, .14, 0, 0, 2.4], [.27, .238, .166, 0, 0, 2.4], [.38, .236, .162, 0, 0, 2.4], [.455, .19, .133, 0, 0, 2.3]], q[0], q[1], .02), M.petrol);
        // Rückenrippen (Sturmrohre-Auflagen)
        q = pair(s, 116, 164);
        add(chest, shell([[.22, .242, .17, 0, 0, 2.4], [.25, .246, .174, 0, 0, 2.4]], q[0], q[1], .016, { bend: .012, nv: 6 }), M.steel);
        rivet(chest, M.steel, [Math.sin(s * 70 * D) * .21, .44, Math.cos(70 * D) * .155], .012);
      }
      // Brustbeinkamm + Reaktor mit Emblem
      add(chest, shell([[.11, .17, .13], [.24, .226, .166], [.36, .242, .18], [.46, .2, .15]], -8, 8, .018), M.steel);
      add(chest, zloft([[.155, .085, .085, 0, .335, 2.6], [.175, .105, .105, 0, .335, 3], [.2, .102, .102, 0, .335, 3], [.214, .084, .084, 0, .335, 3]]), M.gunmetal);
      add(chest, torus(.079, .015, 30), M.steel, [0, .335, .214]);
      add(chest, torus(.06, .007, 30), M.glow, [0, .335, .222]);
      emblem(chest, M.glowWarm, .066, [0, .348, .225], [0, 0, 0]);
      for (const s of [-1, 1]) { add(chest, ball(.014, 10), M.steel, [s * .092, .4, .2]); add(chest, ball(.014, 10), M.steel, [s * .092, .272, .196]); }
      // Kragen (hoher Gorget)
      add(torso, shell([[.50, .178, .13, 0, 0, 2.4], [.56, .165, .125, 0, 0, 2.4], [.615, .16, .125, 0, -0.004, 2.4], [.655, .15, .118, 0, -0.004, 2.3]], -180, 180, .016, { nu: 36 }), M.gunmetal);
      add(torso, shell([[.52, .168, .132, 0, -0.004, 2.4], [.60, .168, .136, 0, -0.008, 2.4], [.70, .19, .15, 0, -0.014, 2.3]], 46, 314, .022, { tipT: .048, nu: 34 }), M.petrol);
      add(torso, shell([[.685, .196, .158, 0, -0.014, 2.3], [.722, .2, .162, 0, -0.016, 2.3]], 60, 300, .012, { tipT: .012, nu: 30 }), M.ivory);
      add(torso, shell([[.545, .172, .138, 0, 0.0, 2.4], [.57, .174, .14, 0, 0.0, 2.4]], 54, 64, .01, { nu: 6, nv: 5 }), M.coral); add(torso, shell([[.545, .172, .138, 0, 0.0, 2.4], [.57, .174, .14, 0, 0.0, 2.4]], 296, 306, .01, { nu: 6, nv: 5 }), M.coral);
      // Rückenmodul: Reaktorkasten, Sturmrohre, Kühlrippen
      add(torso, loft([[.10, .06, .035, 0, -.185, 3], [.14, .105, .055, 0, -.188, 3], [.26, .132, .072, 0, -.192, 3], [.38, .128, .072, 0, -.192, 3], [.46, .092, .056, 0, -.18, 3], [.50, .04, .03, 0, -.17, 3]], { seg: 44 }), M.gunmetal);
      add(torso, shell([[.135, .108, .058, 0, -.19, 3], [.27, .135, .078, 0, -.194, 3], [.40, .12, .07, 0, -.194, 3]], 132, 228, .014, { tipB: .03 }), M.ivory);
      add(torso, shell([[.16, .118, .07, 0, -.2, 3], [.2, .126, .078, 0, -.2, 3]], 156, 204, .012, { nu: 8, nv: 6 }), M.petrol);
      for (let i = 0; i < 4; i++) add(torso, side(extr(poly([[-.075, .315 - i * 0 + 0], [.075, .315], [.075, .333], [-.075, .333]]), .16, .004)), M.steel, [0, .25 + i * .038 - .0, -.262]);
      add(torso, ball(.02, 10), M.glowWarm, [0, .432, -.262]);
      for (const s of [-1, 1]) {
        // Sturmrohre (Auslassstutzen) schräg nach hinten oben
        const st = grp(torso, s * .172, .43, -.225); st.rotation.set(-.3, 0, -s * .2);
        add(st, loft([[-.05, .042, .042], [0, .058, .058], [.1, .052, .052], [.15, .056, .056], [.19, .064, .064], [.2, .054, .054], [.2, .044, .044]], { seg: 26 }), M.gunmetal);
        add(st, loft([[.125, .06, .06], [.15, .063, .063]], { seg: 26, sub: 3 }), M.coral);
        add(st, loft([[.192, .046, .046], [.202, .04, .04]], { seg: 26, sub: 2 }), M.glow);
        add(st, loft([[.02, .062, .062], [.04, .062, .062]], { seg: 26, sub: 3 }), M.steel);
        add(torso, ball(.022, 10), M.glow, [s * .07, .4, -.262]);
      }
      // Helm
      const helm = [[-.04, .062, .068, 0, 0], [0, .096, .108, 0, .004, 2.4], [.05, .118, .136, 0, .008, 2.5], [.12, .132, .152, 0, .006, 2.6], [.22, .134, .154, 0, 0, 2.6], [.31, .13, .15, 0, -.004, 2.6], [.385, .122, .142, 0, -.008, 2.5], [.425, .108, .126, 0, -.012, 2.4], [.445, .07, .08, 0, -.014, 2.2], [.452, .03, .034, 0, -.014, 2]];
      add(head, loft(helm, { seg: 44, sub: 7 }), M.rubber);
      // Visierband + Augen-Schlitze + Nasensteg
      add(head, shell([[.105, .128, .15, 0, .008, 2.4], [.135, .13, .152, 0, .007, 2.4], [.188, .13, .152, 0, .003, 2.4]], -64, 64, .01, { bend: .02 }), M.visor);
      for (const s of [-1, 1]) { let q = pair(s, 13, 46); add(head, shell([[.128, .133, .157, 0, .007, 2.4], [.158, .135, .159, 0, .005, 2.4]], q[0], q[1], .013, { nu: 8 }), M.glow); }
      add(head, shell([[.1, .132, .156, 0, .006, 2.4], [.19, .134, .158, 0, .002, 2.4]], -5, 5, .016, { tipB: .028, tipT: .012 }), M.steel);
      // Braue + Krone (Ivory) + Schädelgrat
      add(head, shell([[.182, .128, .152, 0, .004, 2.4], [.215, .127, .15, 0, .002, 2.4], [.245, .116, .138, 0, 0, 2.3]], -74, 74, .018, { tipB: -.026, tipT: .014 }), M.petrol);
      add(head, shell([[.30, .134, .155, 0, -.004, 2.6], [.365, .128, .148, 0, -.007, 2.5], [.42, .115, .133, 0, -.011, 2.45], [.452, .088, .1, 0, -.013, 2.3], [.47, .032, .038, 0, -.014]], -180, 180, .018, { nu: 44 }), M.ivory);
      add(head, shell([[.435, .112, .13, 0, -.011, 2.45], [.458, .094, .108, 0, -.013, 2.3]], -180, 180, .014, { nu: 32 }), M.petrol);
      // Wangen- und Kieferschutz
      for (const s of [-1, 1]) {
        let q = pair(s, 56, 106);
        add(head, shell([[.0, .105, .125, 0, .008, 2.3], [.09, .122, .144, 0, .006, 2.4], [.17, .126, .148, 0, .002, 2.4]], q[0], q[1], .016, { skew: .02 }), M.petrol);
        // Ohrkapsel mit Leuchtring
        add(head, loft([[-.03, .05, .05], [0, .057, .057], [.036, .05, .05], [.046, .03, .03]], { seg: 24 }), M.gunmetal, [s * .132, .138, -.004], [0, 0, -s * Math.PI / 2]);
        add(head, torus(.036, .007, 24), M.glow, [s * .176, .138, -.004], [0, Math.PI / 2, 0]);
        add(head, ball(.014, 10), M.coral, [s * .178, .138, -.004]);
        q = pair(s, 20, 44);
        add(head, shell([[.03, .114, .14, 0, .01, 2.4], [.10, .124, .148, 0, .008, 2.4]], q[0], q[1], .017, { tipB: .022 }), M.coral); // Wange Koralle
      }
      // Atemmaske mit zwei Düsen
      add(head, shell([[.0, .092, .122, 0, .012, 2.3], [.045, .112, .14, 0, .012, 2.4], [.102, .12, .142, 0, .008, 2.4]], -56, 56, .022, { tipB: .03 }), M.ivory);
      add(head, shell([[.012, .108, .138, 0, .012, 2.4], [.062, .122, .148, 0, .01, 2.4]], -34, 34, .014, { tipB: .012 }), M.gunmetal);
      for (const s of [-1, 1]) { add(head, loft([[0, .03, .026], [.022, .026, .022], [.034, .016, .014], [.036, .008, .008]], { seg: 22 }), M.steel, [s * .036, .042, .134]); add(head, loft([[.03, .017, .015], [.038, .011, .009]], { seg: 22, sub: 2 }), M.glowWarm, [s * .036, .042, .134]); }
      // Helm-Kamm (Sturmflosse) mit Koralle-Einlage
      add(head, side(extr(spl([[.16, .30], [.13, .40], [.05, .49], [-.07, .535], [-.22, .485], [-.33, .35], [-.21, .37], [-.10, .41], [.02, .39], [.10, .33]]), .032, .007)), M.steel);
      add(head, side(extr(spl([[.12, .39], [.04, .47], [-.06, .51], [-.19, .47], [-.27, .38], [-.17, .41], [-.07, .44], [.03, .41]]), .042, .004)), M.coral);
      add(head, side(extr(spl([[.07, .41], [.0, .46], [-.07, .475], [-.15, .45], [-.07, .455], [-.01, .43], [.04, .395]]), .05, .003)), M.glow);
      // Antenne (rechte Seite) mit Leuchtspitze
      const ant = grp(head, -.106, .25, -.07); ant.rotation.set(-.12, 0, -.2);
      add(ant, loft([[0, .012, .012], [.02, .007, .007], [.11, .005, .005], [.12, .009, .009]], { seg: 10 }), M.gunmetal);
      add(ant, ball(.018, 12), M.glowWarm, [0, .135, 0]);
      add(head, shell([[.0, .094, .108, 0, .004, 2.3], [.04, .11, .13, 0, .006, 2.4]], 100, 260, .012), M.steel); // Nackenschutz

      // Schultern
      const shL = V(.35, .48, 0), shR = V(-.35, .48, 0);
      const dome = (k) => [[-.10 * k, .1 * k, .105 * k], [-.04 * k, .112 * k, .115 * k], [.02 * k, .108 * k, .112 * k], [.07 * k, .08 * k, .088 * k], [.10 * k, .025 * k, .03 * k]];
      const padL = grp(torso, .375, .495, 0), padR = grp(torso, -.365, .49, 0);
      padL.rotation.z = .14; padR.rotation.z = -.1;
      // Linke Schulter: gewaltige Turmpauldron mit hoher Sturmflosse
      add(padL, shell([[-.275, .156, .162], [-.19, .176, .184], [-.09, .17, .178]], 26, 154, .022, { tipB: .07 }), M.petrol);
      add(padL, shell(dome(1.6), -38, 218, .026, { tipB: .028, nu: 36 }), M.ivory);
      add(padL, shell([[-.19, .178, .186], [-.12, .186, .193]], 44, 136, .014, { nv: 6 }), M.coral);
      add(padL, shell([[.01, .15, .16], [.03, .138, .148]], 50, 130, .012, { nu: 10, nv: 6 }), M.glow);
      emblem(padL, M.glowWarm, .058, [.196, -.05, 0], [0, Math.PI / 2, 0]);
      add(padL, side(extr(spl([[.10, .08], [.07, .24], [-.04, .36], [-.22, .42], [-.17, .34], [-.11, .22], [-.08, .05], [0, .12]]), .03, .006)), M.steel, [.082, 0, 0]);
      add(padL, side(extr(spl([[.07, .235], [-.035, .34], [-.19, .40], [-.14, .34], [-.09, .23]]), .04, .004)), M.coral, [.082, 0, 0]);
      add(padL, side(extr(spl([[.04, .27], [-.04, .35], [-.135, .385], [-.09, .32]]), .05, .003)), M.glow, [.082, 0, 0]);
      for (const [x, y, z] of [[.19, -.12, .06], [.19, -.12, -.06], [.135, .085, .105], [.135, .085, -.105]]) rivet(padL, M.steel, [x, y, z], .014);
      // Rechte Schulter: kompakte Schussarmschulter
      add(padR, shell([[-.245, .126, .134], [-.17, .143, .15], [-.08, .14, .147]], -152, -28, .02, { tipB: .055 }), M.petrol);
      add(padR, shell(dome(1.24), -218, 38, .024, { tipB: .028, nu: 34 }), M.ivory);
      add(padR, shell([[-.15, .147, .155], [-.10, .153, .16]], -136, -44, .013, { nv: 6 }), M.coral);
      add(padR, shell([[-.02, .154, .164], [.0, .148, .157]], -130, -50, .012, { nu: 10, nv: 6 }), M.glow);
      for (const [x, y, z] of [[-.145, -.1, .065], [-.145, -.1, -.065], [-.105, .075, .09], [-.105, .075, -.09]]) rivet(padR, M.steel, [x, y, z], .012);

      // Arme (Ellbogenseite = +Z)
      const A1 = .33, A2 = .31, L1 = .50, L2 = .50;
      function arm(s) { const u = grp(torso), l = grp(u, 0, -A1, 0);
        add(u, loft([[.08, .022, .022], [.06, .062, .062], [0, .078, .08], [-.09, .07, .074], [-.2, .06, .064], [-.29, .056, .058], [-.34, .045, .046], [-.36, .016, .016]], { fold: [.03, 75] }), M.suit);
        let q = pair(s, 28, 152);
        add(u, shell([[-.26, .062, .066], [-.18, .07, .076], [-.1, .076, .082]], q[0], q[1], .015, { tipB: .022 }), s > 0 ? M.petrol : M.deep);
        add(u, shell([[-.305, .058, .062], [-.275, .062, .066]], -180, 180, .013, { nu: 26, nv: 5 }), M.gunmetal);
        add(l, loft([[.055, .014, .014], [.035, .04, .04], [-.01, .056, .057], [-.09, .06, .063], [-.19, .05, .053], [-.28, .04, .042], [-.315, .03, .032]], { fold: [.02, 80] }), M.suit);
        add(l, shell([[-.27, .05, .053], [-.16, .061, .065], [-.07, .067, .071], [-.015, .05, .055]], -180, 180, .015, { nu: 30 }), s > 0 ? M.petrol : M.deep);
        q = pair(s, 32, 148);
        add(l, shell([[-.255, .058, .061], [-.15, .072, .076], [-.06, .076, .081]], q[0], q[1], .016, { tipB: .02, tipT: .015 }), M.ivory);
        q = pair(s, 84, 96);
        add(l, shell([[-.22, .068, .072], [-.1, .082, .087]], q[0], q[1], .009, { nu: 6 }), M.glow);
        add(l, shell([[-.3, .045, .048], [-.27, .052, .055]], -180, 180, .013, { nu: 28, nv: 5 }), s > 0 ? M.coral : M.gunmetal);
        return { u, l }; }
      const armL = arm(1), armR = arm(-1);

      // Beine
      function leg(s) { const u = grp(hips, s * .15, -.03, 0), l = grp(u, 0, -L1, 0), f = grp(fig);
        add(u, loft([[.06, .045, .05], [.03, .086, .096], [-.06, .106, .114], [-.18, .1, .108], [-.32, .082, .09], [-.43, .068, .074], [-.48, .055, .06], [-.515, .018, .018]], { fold: [.028, 55] }), M.suit);
        let q = pair(s, 30 - 66, 30 + 66);
        add(u, shell([[-.41, .074, .082, 0, 0, 2.4], [-.28, .096, .106, 0, 0, 2.4], [-.14, .114, .124, 0, 0, 2.4], [-.045, .106, .116, 0, 0, 2.4]], q[0], q[1], .022, { tipB: .04, tipT: .02 }), M.ivory);
        q = pair(s, 30 - 20, 30 + 20);
        add(u, shell([[-.35, .092, .102, 0, 0, 2.4], [-.22, .114, .125, 0, 0, 2.4]], q[0], q[1], .013, { tipB: .035, tipT: .015 }), M.coral);
        q = pair(s, 30 - 7, 30 + 7);
        add(u, shell([[-.39, .078, .086, 0, 0, 2.4], [-.12, .112, .122, 0, 0, 2.4]], q[0], q[1], .01, { nu: 6 }), M.steel);
        for (const y of [-.36, -.16]) { const c = sampler([[-.42, .072, .078], [-.1, .108, .118]])((y + .42) / .32); add(u, shell([[y - .016, c[1], c[2]], [y + .016, c[1], c[2]]], -180, 180, .008, { nu: 32, nv: 4 }), M.rubber); }
        q = [s * 180 - 62, s * 180 + 62];
        add(u, shell([[-.44, .072, .08], [-.3, .09, .1], [-.15, .106, .116]], q[0], q[1], .016, { tipT: .02 }), M.petrol);
        // Knie + Schienbein
        add(l, loft([[.06, .02, .02], [.035, .05, .05], [-.02, .068, .072], [-.1, .076, .082, 0, -.012], [-.2, .072, .078, 0, -.014], [-.33, .058, .062], [-.44, .052, .056], [-.495, .036, .036]]), M.suit);
        add(l, shell([[-.46, .058, .064, 0, .004, 2.4], [-.34, .068, .074, 0, .004, 2.4], [-.2, .082, .09, 0, .002, 2.4], [-.085, .08, .088, 0, 0, 2.4]], -98, 98, .022, { tipT: .045, tipB: -.022 }), M.ivory);
        add(l, shell([[-.07, .07, .08, 0, 0, 2.4], [0, .08, .09, 0, 0, 2.4], [.085, .068, .078, 0, 0, 2.4]], -68, 68, .024, { tipB: .035, tipT: .02 }), M.steel);
        add(l, shell([[-.03, .088, .098, 0, 0, 2.4], [.03, .088, .098, 0, 0, 2.4]], -13, 13, .012, { nv: 5 }), M.glow);
        add(l, loft([[-.0, .078, .078], [.03, .08, .08], [.036, .06, .06]], { seg: 22 }), M.steel, [s * .086, 0, 0], [0, 0, -s * Math.PI / 2]);
        add(l, shell([[-.41, .068, .074, 0, .004, 2.4], [-.14, .084, .092, 0, .002, 2.4]], -8, 8, .013, { nu: 6 }), M.glow);
        add(l, shell([[-.42, .06, .064, 0, -.002], [-.28, .066, .072, 0, -.008], [-.12, .08, .088, 0, -.012]], 104, 256, .016, { tipT: .03 }), M.petrol);
        add(l, shell([[-.455, .06, .064], [-.405, .064, .07]], -180, 180, .016, { nu: 32, nv: 6 }), M.gunmetal);
        add(l, shell([[-.12, .086, .094], [-.085, .09, .098]], -62, 62, .016, { nv: 6, tipT: .02 }), M.coral);
        for (const y of [-.33, -.18]) rivet(l, M.steel, [Math.sin(s * 62 * D) * .072, y, Math.cos(62 * D) * .08], .011);
        // Stiefel
        const F = (k = 0) => [[-.14, .035 + k, .032 + k, 0, -.032, 2.6], [-.12, .058 + k, .054 + k, 0, -.052, 2.8], [-.03, .072 + k, .086 + k, 0, -.084, 3.0], [.05, .076 + k, .086 + k, 0, -.087, 3.0], [.14, .08 + k, .066 + k, 0, -.074, 3.0], [.225, .068 + k, .048 + k, 0, -.056, 2.8], [.28, .044 + k, .03 + k, 0, -.038, 2.6], [.305, .02 + k, .016 + k, 0, -.03, 2.4]];
        add(f, loft(F(), { seg: 40 }).rotateX(Math.PI / 2), M.rubber);
        add(f, shell(F(.002).slice(4), 98, 262, .014, { tipB: .032 }).rotateX(Math.PI / 2), M.ivory);
        add(f, shell(F(.002).slice(2, 5), 106, 254, .012, { tipT: .01 }).rotateX(Math.PI / 2), M.steel);
        add(f, shell(F(.002).slice(0, 3), 96, 264, .013).rotateX(Math.PI / 2), M.coral);
        add(f, shell(F(.004).slice(2, 5), 172, 188, .009, { nu: 6 }).rotateX(Math.PI / 2), M.glow);
        add(f, loft([[.05, .07, .078], [.11, .07, .077], [.155, .064, .071], [.182, .046, .05]]), M.suit);
        add(f, shell([[.1, .076, .083], [.15, .07, .077], [.165, .06, .066]], -180, 180, .016, { nu: 30, nv: 6 }), M.gunmetal);
        add(f, shell([[.115, .082, .089], [.135, .08, .087]], -180, 180, .012, { nu: 30, nv: 5 }), M.steel);
        add(f, extr(spl([[-.07, -.15], [-.085, -.02], [-.092, .14], [-.07, .23], [0, .262], [.07, .23], [.092, .14], [.085, -.02], [.07, -.15], [0, -.168]]), .028, .006).rotateX(Math.PI / 2), M.steel, [0, .012, 0]);
        return { u, l, f }; }
      const legL = leg(1), legR = leg(-1);

      // Waffe „Pulshammer“: Handgelenk-Kanone, Lauf = +Z
      const gun = grp(torso);
      gun.userData.zm = .055; // Laufachse
      // Gehäuse (Receiver) vom Handgelenk bis zur Laufwurzel
      add(gun, zloft([[-.25, .06, .07, 0, -.02, 3], [-.2, .082, .092, 0, -.004, 3.2], [-.13, .09, .1, 0, .022, 3.3], [-.05, .096, .112, 0, .048, 3.4], [.05, .092, .112, 0, .058, 3.4], [.13, .072, .088, 0, .06, 3.2], [.17, .05, .06, 0, .06, 3]], { seg: 30 }), M.gunmetal);
      // Rückenkamm (Ivory) + Koralle-Band + Stahlring
      add(gun, side(extr(poly([[-.16, .1], [-.1, .165], [.06, .175], [.16, .12], [.17, .09], [.05, .105], [-.1, .095]]), .17, .009)), M.ivory);
      add(gun, zloft([[-.225, .09, .1, 0, -.008, 3.2], [-.19, .097, .108, 0, 0, 3.2]], { seg: 30, sub: 3 }), M.coral);
      add(gun, zloft([[-.02, .1, .118, 0, .052, 3.4], [.014, .1, .118, 0, .055, 3.4]], { seg: 30, sub: 3 }), M.steel);
      // Seitenwangen + Leuchtschlitze
      for (const s of [-1, 1]) {
        add(gun, side(extr(poly([[-.11, .02], [.11, -.005], [.15, .06], [.1, .135], [-.06, .145], [-.125, .09]]), .024, .006)), M.petrol, [s * .093, 0, 0]);
        add(gun, side(extr(poly([[-.02, .078], [.07, .072], [.088, .094], [-.02, .1]]), .014, .004)), M.glow, [s * .104, 0, 0]);
        add(gun, side(extr(poly([[-.09, .04], [-.02, .028], [-.02, .046], [-.09, .058]]), .014, .004)), M.coral, [s * .1, 0, 0]);
        rivet(gun, M.steel, [s * .108, .13, .06], .011); rivet(gun, M.steel, [s * .108, .03, -.05], .011);
      }
      // Lauf + Spulen
      add(gun, zloft([[.16, .052, .056, 0, .055, 3], [.2, .06, .064, 0, .055, 3], [.34, .052, .056, 0, .055, 3], [.4, .064, .068, 0, .055, 3], [.435, .064, .068, 0, .055, 3], [.442, .048, .052, 0, .055, 3]], { seg: 28 }), M.steel);
      for (const z of [.22, .39]) add(gun, torus(.073, .017, 26), M.gunmetal, [0, .055, z]);
      for (const z of [.262, .312, .358]) add(gun, torus(.064, .012, 26), M.glow, [0, .055, z]);
      // Hammerkopf: zwei Prongs mit Ivory-Backen und glühendem Kern
      add(gun, poly_cyl(), M.gunmetal);
      function poly_cyl() { return zloft([[.39, .026, .026, 0, .055, 2.6], [.44, .03, .03, 0, .055, 2.6], [.58, .024, .024, 0, .055, 2.6], [.61, .014, .014, 0, .055, 2.6]], { seg: 20 }); }
      for (const s of [-1, 1]) {
        add(gun, side(extr(poly([[.3, .02], [.56, -.005], [.64, .03], [.64, .085], [.57, .112], [.3, .1]]), .034, .007)), M.ivory, [s * .078, 0, 0]);
        add(gun, ball(.016, 10), M.steel, [s * .078, .055, .585]);
        add(gun, side(extr(poly([[.33, .036], [.55, .022], [.56, .036], [.33, .052]]), .042, .004)), M.coral, [s * .078, 0, 0]);
        add(gun, side(extr(poly([[.34, .066], [.56, .082], [.555, .096], [.34, .086]]), .042, .004)), M.glow, [s * .078, 0, 0]);
      }
      add(gun, side(extr(poly([[.455, .115], [.6, .112], [.65, .136], [.63, .18], [.5, .186], [.445, .158]]), .19, .01)), M.ivory);
      add(gun, side(extr(poly([[.49, .16], [.59, .156], [.618, .168], [.57, .172], [.49, .174]]), .19, .004)), M.steel);
      add(gun, side(extr(poly([[.47, .13], [.62, .128], [.632, .142], [.47, .145]]), .2, .004)), M.coral);
      add(gun, side(extr(poly([[.52, .185], [.6, .178], [.6, .196], [.525, .203]]), .07, .005)), M.coral);
      // Unterbau: Koralle-Magazin, Abzugsbügel, Griff
      add(gun, zloft([[-.03, .045, .038, 0, -.05, 3], [.02, .052, .05, 0, -.058, 3], [.17, .04, .036, 0, -.04, 3], [.25, .03, .026, 0, -.024, 3]], { seg: 24 }), M.coral);
      add(gun, zloft([[.0, .058, .055, 0, -.054, 3], [.014, .058, .055, 0, -.054, 3]], { seg: 24, sub: 3 }), M.gunmetal);
      add(gun, tube([[0, -.05, .05], [0, -.13, .07], [0, -.16, .135], [0, -.11, .18], [0, -.06, .18]], .012), M.steel);
      add(gun, loft([[-.17, .018, .022], [-.1, .023, .027], [-.02, .021, .025]], { seg: 16 }), M.rubber);
      // Zielhilfe
      add(gun, side(extr(poly([[-.075, .172], [-.065, .205], [.03, .205], [.052, .172]]), .05, .006)), M.gunmetal);
      add(gun, side(extr(poly([[-.04, .192], [-.04, .202], [.024, .202], [.03, .192]]), .056, .002)), M.glow);
      const muzzle = grp(gun, 0, .055, .655);

      // Rechte Hand am Griff der Kanone
      function hand(s) { const h = Object.assign(grp(gun), { name: 'hand' }), R = .038;
        add(h, loft([[-.115, .02, .022], [-.1, .028, .03], [-.07, .03, .038, -s * .004, 0, 2.5], [-.042, .026, .047, -s * .01, 0, 2.8], [-.022, .017, .042, -s * .014, 0, 2.6]]).rotateX(Math.PI / 2), M.rubber);
        for (let i = 0; i < 4; i++) { const y = .033 - i * .023, p = []; for (let a = 188; a <= [402, 412, 406, 390][i]; a += 22) p.push([Math.sin(a * D) * (R + (a < 215 ? .003 : 0)) * s, y, Math.cos(a * D) * R]);
          add(h, tube(p, .013, 30), M.suit); const e = p[p.length - 1]; add(h, ball(.013, 12), M.suit, e);
          add(h, loft([[-.01, .007, .008], [0, .01, .013], [.01, .007, .008]], { seg: 14 }), i % 2 ? M.steel : M.coral, [-s * (R + .009), y, -.004]); }
        const q = []; for (let a = 176; a >= 48; a -= 16) q.push([Math.sin(a * D) * R * s, .026 + (176 - a) * .00014, Math.cos(a * D) * R]); add(h, tube(q, .014, 24), M.suit); add(h, ball(.014, 12), M.suit, q[q.length - 1]);
        add(h, loft([[-.09, .015, .024, -s * .018, 0, 3], [-.06, .017, .034, -s * .02, 0, 3], [-.034, .014, .036, -s * .024, 0, 3]]).rotateX(Math.PI / 2), M.ivory);
        return h; }
      const hR = hand(1); hR.position.set(0, -.092, 0); hR.rotation.x = .12; hR.updateMatrix();
      const wR = V(0, 0, -.1).applyMatrix4(hR.matrix);

      // „Sturmschild“ am linken Arm (torso-lokal, +Z = Schildfront, Griff im Ursprung)
      const schild = grp(torso);
      const shieldShape = (k) => spl([[0, .34 * k], [.17 * k, .27 * k], [.235 * k, .09 * k], [.21 * k, -.16 * k], [.1 * k, -.31 * k], [0, -.35 * k], [-.1 * k, -.31 * k], [-.21 * k, -.16 * k], [-.235 * k, .09 * k], [-.17 * k, .27 * k]]);
      add(schild, extr(shieldShape(1.24), .03, .01), M.steel, [0, 0, -.006]);
      add(schild, extr(shieldShape(1.15), .036, .012), M.petrol, [0, 0, .008]);
      add(schild, extr(shieldShape(.86), .024, .009), M.ivory, [0, .008, .032]);
      const sb = grp(schild, 0, .01, .026); // Schildbuckel größer
      add(sb, zloft([[.0, .13, .13, 0, 0, 2.6], [.02, .116, .116, 0, 0, 2.6], [.038, .076, .076, 0, 0, 2.6], [.05, .024, .024, 0, 0, 2.6]], { seg: 34, sub: 5 }), M.gunmetal);
      add(sb, torus(.09, .013, 30), M.steel, [0, 0, .05]);
      add(sb, torus(.07, .009, 30), M.glow, [0, 0, .056]);
      emblem(sb, M.glowWarm, .078, [0, .012, .062], [0, 0, 0]);
      for (const s of [-1, 1]) {
        add(schild, extr(poly([[s * .16 - .012, .085], [s * .16 + .012, .085], [s * .16 + .012 * s, -.09], [s * .16 - .012, -.085]]), .016, .004), M.glow, [0, 0, .046]);
        rivet(schild, M.steel, [s * .245, .11, .01], .015); rivet(schild, M.steel, [s * .22, -.15, .015], .015); rivet(schild, M.steel, [0, .36, .02], .015);
      }
      add(schild, extr(poly([[-.1, .28], [0, .345], [.1, .28], [.1, .24], [0, .30], [-.1, .24]]), .016, .005), M.coral, [0, 0, .046]);
      for (const z of [-.115, -.19]) add(schild, torus(.072, .016, 24), M.rubber, [0, 0, z]);
      add(schild, tube([[-.07, .09, -.02], [0, .09, -.03], [.07, .09, -.02]], .016, 12), M.rubber);
      const hS = hand(-1); hS.position.set(0, -.016, 0); hS.rotation.set(0, 0, 0); hS.updateMatrix();
      const wS = V(0, 0, -.1).applyMatrix4(hS.matrix);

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
      // Posen (torso-lokal): lässig (0) -> Kampfpose (1)
      // P1: Körperdrehung (Hüfte −0,22 + Rumpf −0,26) und Rumpfneigung (+0,075) werden vom Zielwinkel ausgeglichen → Lauf zeigt in Welt nach +Z
      // P0/P1 nur Positionen (torso-lokal); die Ausrichtung wird in update() weltseitig gesetzt,
      // damit der Lauf in der Zielpose (k = 1) exakt nach +Z zeigt.
      const P0 = { g: V(-.27, .02, .16) }, P1 = { g: V(-.14, .37, .18) };
      const S0 = { g: V(.4, .09, .07), q: look([.88, -.05, .47], .12) }, S1 = { g: V(.54, .31, .2), q: look([.5, .06, .865], -.18) };

      /* ---------- Animation (Sturmentladung-Rückstoß + Laufen, Springen, Ausweichen) ---------- */
      let k = 0, kf = 0;
      const mix = (a, b, kk) => a + (b - a) * (kk === undefined ? k : kk), inv = new T.Matrix4(), _pq = new T.Quaternion(), _wq = new T.Quaternion(), _eu = new T.Euler();
      // Chicken-Tanz: Flügelhand-Ziel (torso-lokal) – Ellbogen seitlich raus, Hand flattert steil auf und ab
      const _zAxis = V(0, 0, 1), _gd = V(), _tR = V(), _tL = V(), _tl = V();
      function wingTarget(s, sh, fl, o) { return o.set(s * (Math.abs(sh.x) + A1 * .34 + A1 * .16 * Math.max(0, fl)), sh.y + A1 * .18 + A1 * .85 * fl, .10 + A1 * .12); }
      const LOCO = window.NULLSPUR_LOCO; let mv = null; // Laufbewegung (Models/js/locomotion.js)
      function foot(L, s, x0, z0, r0, x1, z1, r1, walk, g, air) {
        const ph = g + (s > 0 ? 0 : Math.PI);
        const strideZ = .21 * Math.sin(ph) * walk, strideY = .09 * Math.max(0, Math.cos(ph)) * walk + .14 * air;
        L.f.position.set(mix(x0, x1, kf), strideY, mix(z0, z1, kf) + strideZ + .05 * air);
        L.f.rotation.y = mix(r0, r1, kf);
        if (mv) LOCO.foot(L.f, s, mv);
        const an = V(0, .125, 0).applyQuaternion(L.f.quaternion).add(L.f.position).applyMatrix4(inv);
        const pole = V(Math.sin(L.f.rotation.y), 0, Math.cos(L.f.rotation.y)).applyQuaternion(hips.quaternion.clone().invert());
        ik(L, V(s * .15, -.03, 0), an, pole, L1, L2);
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
        const dir = st.dir < 0 ? -1 : 1; // +1 vorwärts, -1 rückwärts
        const br = Math.sin(t * 1.55), sw = Math.sin(t * .5), calm = 1 - k * .75;
        hips.position.set(sw * .022 * calm + Math.sin(g) * .014 * walk + dS * .085, mix(1.045, .962) + br * .0025 - Math.abs(sw) * .006 * calm - Math.abs(Math.cos(g)) * .026 * walk - .125 * st.crouch - .075 * st.land - .02 * air + dn * (-.042 + .05 * Math.abs(Math.cos(dg))), mix(0, -.02) - rec * .022 + dS * .02);
        hips.rotation.set(mix(0, .05) + .045 * walk * dir + dn * .06, mix(-.05, -.22) + sw * .025 * calm + Math.sin(g) * .06 * walk + dS * .42, sw * .025 * calm + Math.sin(g) * .032 * walk + dS * .20);
        torso.rotation.set(mix(.015, .075) + br * .006 - rec * .055 + .055 * walk * dir + .09 * st.crouch + dn * .03 + d2 * .04, mix(.035, -.26) - sw * .03 * calm - Math.sin(g) * .085 * walk - dS * .5, -sw * .032 * calm - dS * .24);
        chest.scale.set(1 + br * .005, 1 + br * .003, 1 + br * .011);
        head.rotation.set(mix(.02, -.045) - br * .005 + .03 * walk * dir + dn * .05 + d2 * .17, mix(Math.sin(t * .37) * .2, .44) + dS * .20, mix(0, -.05) - dS * .14);
        if (mv) LOCO.body(mv, k, hips, torso, head);
        padL.position.y = .495 + br * .004; padR.position.y = .49 + br * .004;
        if (dn > 0) {
          // Chicken-Tanz: Flügel-Arme – Kanone (rechts) und Schild (links) schwingen steil auf und ab,
          // beide Ellbogen stehen seitlich ab.
          const flR = Math.sin(dg * 2), flL = Math.sin(dg * 2 + .3);
          wingTarget(-1, shR, flR, _tR); wingTarget(1, shL, flL, _tL);
          ik(armR, shR, _tR, V(-1, .35, -.15), A1, A2);
          gun.quaternion.setFromUnitVectors(_zAxis, _gd.set(-.72, .38 + .9 * flR, .42).normalize());
          gun.position.copy(_tR).sub(_tl.copy(wR).applyQuaternion(gun.quaternion));
          hS.visible = false;
          schild.quaternion.slerpQuaternions(S0.q, S1.q, .8); schild.rotateZ(-flL * .30);
          schild.position.copy(_tL).sub(_tl.copy(wS).applyQuaternion(schild.quaternion));
          ik(armL, shL, _tL, V(1, .35, -.15), A1, A2);
        } else {
          hS.visible = true;
          // Kanone
          gun.position.lerpVectors(P0.g, P1.g, k); if (mv) LOCO.gun(gun.position, mv, k); gun.position.y += br * .004 * calm + d2 * .11; gun.position.z += Math.sin(Math.PI * k) * .025; gun.position.x += dS * .09;
          // Ausrichtung weltseitig: lässig schräg nach unten (k = 0) -> waagerecht nach +Z (k = 1)
          torso.updateWorldMatrix(true, false); torso.getWorldQuaternion(_pq);
          _eu.set(-rec * .13 + mix(.42, -.012, k) + Math.sin(t * 1.55) * .006 * calm + .06 * st.crouch - .05 * air - d2 * .2, mix(-.30, 0, k) + Math.sin(t * .8) * .012 * calm + dS * .3, mix(.12, 0, k) + sw * .025 * calm + Math.sin(g) * .04 * walk + dS * .5);
          _wq.setFromEuler(_eu); if (st.aim) _wq.premultiply(st.aim); gun.quaternion.copy(_pq.invert().multiply(_wq));
          if (rec) { gun.position.addScaledVector(V(0, 0, 1).applyQuaternion(gun.quaternion), -rec * .075); }
          // Schild
          schild.position.lerpVectors(S0.g, S1.g, k); schild.quaternion.slerpQuaternions(S0.q, S1.q, k); schild.position.x += sw * .006 * calm; schild.position.y += br * .004 * calm;
          if (rec) { schild.position.addScaledVector(V(0, 0, 1).applyQuaternion(schild.quaternion), -rec * .02); schild.rotateX(-rec * .05); }
          ik(armR, shR, wR.clone().applyQuaternion(gun.quaternion).add(gun.position), V(mix(-.78, -.88), -.45, mix(-.7, -.35)), A1, A2);
          ik(armL, shL, wS.clone().applyQuaternion(schild.quaternion).add(schild.position), V(mix(.82, .88), -.58, mix(-.55, -.2)), A1, A2);
        }
        hips.updateMatrix(); inv.copy(hips.matrix).invert();
        foot(legL, 1, .225, .035, .14, .235, .2, .06, walk, g, air); foot(legR, -1, -.225, -.035, -.14, -.235, -.22, -.2, walk, g, air);
        for (const c of cloths) { const p = c.g.attributes.position, b = c.b; for (let i = 0; i < p.count; i++) { const j = i * 3, q = Math.max(0, .05 - b[j + 1]) / c.len, w = Math.sin(t * 1.35 - q * 3 + c.ph + b[j] * 9) * .014 * q; p.array[j] = b[j] * (1 + .1 * q * k) + w * .6 - sw * .02 * q * calm; p.array[j + 2] = b[j + 2] + w - q * q * k * .14 + q * .05 * walk * dir; p.array[j + 1] = b[j + 1] + q * q * k * .045; } p.needsUpdate = true; c.g.computeVertexNormals(); }
        M.glow.emissiveIntensity = 1.55 + .25 * Math.sin(t * 2.2) + rec * 3.6 + k * .35;
        M.glowWarm.emissiveIntensity = 1.45 + .2 * Math.sin(t * 2.2 + 1) + rec * 2.6 + k * .3;
      }

      return { height: 2.12, centerY: 1.1, muzzle: muzzle, update: update };
    }
  });
})();
