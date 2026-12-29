/* NULLSPUR · Waffenmodelle: vier klar unterscheidbare Silhouetten.
   - Wespenstich (wasp):    kompakter Koil-Karabiner mit Lochblech-Handschutz und Rotpunktvisier
   - Drossel (scatter):     wuchtiger Doppellauf-Schrotlauncher mit Pumpgriff und Trommel
   - Langeder Atempause (rail): lange Schienenwaffe mit offenen Spulen und großem Zielfernrohr
   - Donnerkeil (rocket):   Schulter-Raketenwerfer mit sichtbarem Gefechtskopf
   Klassisches Skript: window.NULLSPUR_WEAPON_MODELS.
   build(T, name) gibt eine THREE.Group zurück (Laufachse +Z, Griff bei z≈-0.05, Kolben z≈-0.38).
   apply(T, model, weaponName) hängt das Modell an die Waffengruppe einer Figur (model.muzzle.parent),
   blendet die Original-Meshes aus und merkt sich gebaute Waffen (Wechsel ohne Neubau).
   group.userData: muzzle (Object3D an der Mündung), anim(kick 0..1, reload 0..1). */
(function () {
  'use strict';
  const MATS = {};
  function mats(T) {
    if (MATS.steel) return MATS;
    const m = function (name, color, r, me, em, ei) { const x = new T.MeshStandardMaterial({ color: color, roughness: r, metalness: me, emissive: em || 0, emissiveIntensity: ei || 1 }); x.name = 'Waffe_' + name; MATS[name] = x; };
    m('steel', 0x6a7076, 0.32, 0.95); m('gun', 0x23262a, 0.42, 0.85); m('poly', 0x121417, 0.72, 0.15); m('rubber', 0x0a0a0b, 0.9, 0.0); m('lens', 0x3a1408, 0.05, 1.0, 0x401004, 0.6);
    m('yellow', 0xe0a010, 0.42, 0.35); m('waspGlow', 0xffc040, 0.3, 0.1, 0xffa018, 3.2);
    m('orange', 0xc2481a, 0.48, 0.4); m('brass', 0xb08038, 0.3, 0.95); m('scatterGlow', 0xff8a40, 0.3, 0.1, 0xff5a10, 3.4);
    m('ice', 0xb8c8d4, 0.35, 0.65); m('copper', 0xb8623a, 0.28, 1.0); m('railGlow', 0x9fdcff, 0.2, 0.1, 0x3aa8ff, 4.2); m('scopeLens', 0x0a2438, 0.04, 1.0, 0x0c4a80, 0.9);
    m('olive', 0x4c5638, 0.55, 0.35); m('rocketGlow', 0xff8050, 0.3, 0.1, 0xff4a18, 3.4);
    return MATS;
  }

  // Sammelt Geometrien je Material und verschmilzt sie am Ende zu wenigen Meshes
  function Kit(T, parent) {
    const bins = new Map(), M = mats(T), mx = new T.Matrix4(), q = new T.Quaternion(), e = new T.Euler(), one = new T.Vector3(1, 1, 1), p = new T.Vector3();
    function add(g, mat, x, y, z, rx, ry, rz) { const n = g.index ? g.toNonIndexed() : g; n.applyMatrix4(mx.compose(p.set(x || 0, y || 0, z || 0), q.setFromEuler(e.set(rx || 0, ry || 0, rz || 0)), one)); if (!bins.has(mat)) bins.set(mat, []); bins.get(mat).push(n); }
    const K = {
      // Seitenprofil (z nach vorn, y nach oben), gefast, Breite w
      side: function (pts, w, mat, bev, x) {
        const s = new T.Shape(); pts.forEach(function (a, i) { if (i) s.lineTo(a[0], a[1]); else s.moveTo(a[0], a[1]); }); s.closePath(); const b = bev === undefined ? 0.005 : bev;
        const g = new T.ExtrudeGeometry(s, { depth: Math.max(0.001, w - 2 * b), bevelEnabled: b > 0, bevelSize: b, bevelThickness: b, bevelOffset: -b, bevelSegments: 2, steps: 1 }); g.translate(0, 0, -(w - 2 * b) / 2); g.rotateY(-Math.PI / 2); add(g, mat, x || 0);
      },
      box: function (w, h, d, mat, x, y, z, rx, ry, rz) { const b = Math.min(w, h, d) * 0.18; const s = new T.Shape(), a = w / 2 - b, c = h / 2 - b; s.moveTo(-a, -c); s.lineTo(a, -c); s.lineTo(a, c); s.lineTo(-a, c); s.closePath(); const g = new T.ExtrudeGeometry(s, { depth: d - 2 * b, bevelEnabled: true, bevelSize: b, bevelThickness: b, bevelSegments: 1, steps: 1 }); g.translate(0, 0, -(d - 2 * b) / 2); add(g, mat, x, y, z, rx, ry, rz); },
      cyl: function (r1, r2, len, mat, x, y, z, seg, open) { const g = new T.CylinderGeometry(r1, r2, len, seg || 20, 1, !!open); g.rotateX(Math.PI / 2); add(g, mat, x, y, z); },
      cylX: function (r, len, mat, x, y, z, seg) { const g = new T.CylinderGeometry(r, r, len, seg || 16); g.rotateZ(Math.PI / 2); add(g, mat, x, y, z); },
      ring: function (r, tube, mat, x, y, z) { add(new T.TorusGeometry(r, tube, 8, 26), mat, x, y, z); },
      done: function () {
        bins.forEach(function (l, mat) {
          let n = 0; l.forEach(function (g) { n += g.attributes.position.count; }); const pos = new Float32Array(n * 3), nor = new Float32Array(n * 3), uv = new Float32Array(n * 2); let o = 0;
          l.forEach(function (g) { pos.set(g.attributes.position.array, o * 3); nor.set(g.attributes.normal.array, o * 3); uv.set(g.attributes.uv.array, o * 2); o += g.attributes.position.count; g.dispose(); });
          const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(pos, 3)); g.setAttribute('normal', new T.BufferAttribute(nor, 3)); g.setAttribute('uv', new T.BufferAttribute(uv, 2));
          const m = new T.Mesh(g, M[mat]); m.castShadow = true; parent.add(m);
        });
      }
    };
    return K;
  }
  function part(T, g, name) { const p = new T.Group(); p.name = name; g.add(p); return p; }
  function finish(T, g, y, z, anim) { const m = new T.Object3D(); m.position.set(0, y, z); g.add(m); g.userData.muzzle = m; g.userData.anim = anim; return g; }
  function rail(k, z0, z1, y, w) { for (let z = z0; z < z1; z += 0.022) k.box(w || 0.03, 0.009, 0.013, 'gun', 0, y, z); }
  function grip(k, z, y, w) { k.side([[z - 0.032, y], [z + 0.022, y], [z + 0.004, y - 0.055], [z - 0.004, y - 0.118], [z - 0.052, y - 0.112], [z - 0.047, y - 0.05]], w, 'rubber', 0.008); k.side([[z + 0.022, y], [z + 0.082, y], [z + 0.078, y - 0.03], [z + 0.034, y - 0.034]], 0.012, 'gun', 0.002); }

  /* ---- Wespenstich ---- */
  function buildWasp(T) {
    const g = new T.Group(), k = Kit(T, g);
    k.side([[-0.17, -0.012], [-0.17, 0.058], [-0.13, 0.072], [0.2, 0.072], [0.215, 0.05], [0.2, -0.004], [0.1, -0.026], [-0.09, -0.026]], 0.062, 'gun', 0.007);
    k.side([[-0.13, 0.012], [-0.12, 0.052], [0.07, 0.052], [0.1, 0.03], [0.04, 0.01]], 0.07, 'yellow', 0.004);
    k.side([[-0.03, 0.018], [-0.015, 0.046], [0.0, 0.046], [-0.015, 0.018]], 0.073, 'poly', 0.002); k.side([[0.01, 0.018], [0.025, 0.046], [0.04, 0.046], [0.025, 0.018]], 0.073, 'poly', 0.002);
    k.side([[0.2, 0.004], [0.2, 0.066], [0.43, 0.06], [0.45, 0.044], [0.44, 0.008]], 0.054, 'poly', 0.008);
    for (let i = 0; i < 5; i++) [-1, 1].forEach(function (s) { k.box(0.006, 0.014, 0.026, i % 2 ? 'gun' : 'waspGlow', s * 0.027, 0.036, 0.235 + i * 0.043); });
    k.cyl(0.0125, 0.0125, 0.2, 'steel', 0, 0.036, 0.5); k.cyl(0.021, 0.021, 0.07, 'gun', 0, 0.036, 0.6); for (let i = 0; i < 3; i++) k.box(0.046, 0.008, 0.009, 'poly', 0, 0.036, 0.582 + i * 0.018); k.cyl(0.0145, 0.0145, 0.004, 'rubber', 0, 0.036, 0.637);
    rail(k, -0.14, 0.42, 0.077);
    k.box(0.044, 0.03, 0.062, 'gun', 0, 0.093, 0.02); k.cyl(0.026, 0.026, 0.052, 'poly', 0, 0.121, 0.02, 24, true); k.cyl(0.0235, 0.0235, 0.003, 'lens', 0, 0.121, 0.04); k.cyl(0.0235, 0.0235, 0.003, 'lens', 0, 0.121, 0.0); k.ring(0.0255, 0.0032, 'gun', 0, 0.121, 0.046);
    k.side([[-0.17, 0.02], [-0.17, 0.05], [-0.36, 0.05], [-0.36, 0.036], [-0.2, 0.028]], 0.024, 'steel', 0.003); k.side([[-0.29, 0.064], [-0.375, 0.064], [-0.392, 0.05], [-0.388, -0.052], [-0.36, -0.056], [-0.345, -0.012], [-0.29, 0.02]], 0.04, 'poly', 0.007); k.box(0.042, 0.112, 0.014, 'rubber', 0, 0.004, -0.392);
    grip(k, -0.045, -0.022, 0.036); k.side([[0.3, 0.008], [0.35, 0.008], [0.335, -0.075], [0.305, -0.075]], 0.03, 'rubber', 0.006); k.done();
    const mag = part(T, g, 'mag'), a = Kit(T, mag); a.side([[0.052, -0.02], [0.112, -0.02], [0.122, -0.09], [0.152, -0.165], [0.094, -0.182], [0.064, -0.1]], 0.03, 'poly', 0.005); a.side([[0.07, -0.05], [0.082, -0.05], [0.098, -0.12], [0.086, -0.124]], 0.034, 'waspGlow', 0.001); a.done();
    const bolt = part(T, g, 'bolt'), b = Kit(T, bolt); b.box(0.014, 0.014, 0.05, 'steel', -0.036, 0.056, 0.09); b.box(0.026, 0.009, 0.014, 'steel', -0.045, 0.056, 0.11); b.done();
    return finish(T, g, 0.036, 0.655, function (kick, rl) { bolt.position.z = -0.05 * Math.max(kick, rl > 0.84 && rl < 0.95 ? 1 : 0); drop(mag, rl); });
  }
  // Magazin: fällt heraus (0,05–0,3), neues wird eingesetzt (0,45–0,7)
  function drop(m, r) { if (!(r > 0)) { m.visible = true; m.position.set(0, 0, 0); return; } if (r < 0.28) { m.visible = true; const q = r / 0.28; m.position.set(0, -0.55 * q * q, 0); } else if (r < 0.42) m.visible = false; else { m.visible = true; const q = Math.min(1, (r - 0.42) / 0.26); m.position.set(0, -0.26 * (1 - q) * (1 - q), 0); } }

  /* ---- Drossel ---- */
  function buildScatter(T) {
    const g = new T.Group(), k = Kit(T, g);
    k.side([[-0.18, -0.02], [-0.19, 0.055], [-0.12, 0.088], [0.12, 0.088], [0.16, 0.06], [0.16, -0.03], [-0.08, -0.036]], 0.088, 'gun', 0.01); k.side([[-0.15, 0.0], [-0.14, 0.05], [-0.1, 0.07], [0.09, 0.07], [0.12, 0.04], [0.1, 0.0]], 0.098, 'orange', 0.005);
    [-1, 1].forEach(function (s) { k.cyl(0.027, 0.027, 0.42, 'steel', s * 0.029, 0.045, 0.34, 24, true); k.cyl(0.0225, 0.0225, 0.42, 'rubber', s * 0.029, 0.045, 0.339, 18); k.ring(0.028, 0.006, 'gun', s * 0.029, 0.045, 0.548); k.ring(0.0245, 0.003, 'scatterGlow', s * 0.029, 0.045, 0.553); });
    k.side([[0.15, 0.074], [0.15, 0.094], [0.53, 0.088], [0.55, 0.074]], 0.034, 'gun', 0.004); for (let i = 0; i < 9; i++) k.box(0.037, 0.008, 0.018, 'scatterGlow', 0, 0.092, 0.18 + i * 0.037);
    k.box(0.122, 0.07, 0.028, 'gun', 0, 0.045, 0.45); k.box(0.122, 0.07, 0.02, 'gun', 0, 0.045, 0.2); k.cyl(0.018, 0.018, 0.34, 'steel', 0, -0.004, 0.32);
    k.box(0.012, 0.022, 0.012, 'brass', 0, 0.104, 0.53);
    k.side([[-0.17, 0.05], [-0.36, 0.028], [-0.39, 0.03], [-0.392, -0.09], [-0.36, -0.096], [-0.24, -0.02], [-0.17, -0.016]], 0.052, 'poly', 0.012); k.box(0.054, 0.126, 0.02, 'rubber', 0, -0.03, -0.396); k.side([[-0.22, 0.022], [-0.33, 0.008], [-0.33, -0.03], [-0.25, -0.004]], 0.058, 'orange', 0.004);
    for (let i = 0; i < 5; i++) { k.cyl(0.011, 0.011, 0.04, 'orange', 0.054, 0.034, -0.1 + i * 0.027); k.cyl(0.0115, 0.0115, 0.01, 'brass', 0.054, 0.034, -0.12 + i * 0.027); }
    grip(k, -0.045, -0.03, 0.044); k.done();
    const drum = part(T, g, 'drum'), d = Kit(T, drum); d.cylX(0.066, 0.07, 'poly', 0, -0.075, 0.085, 28); d.cylX(0.046, 0.078, 'gun', 0, -0.075, 0.085, 24); d.cylX(0.024, 0.084, 'scatterGlow', 0, -0.075, 0.085, 20); d.done();
    const pump = part(T, g, 'pump'), p = Kit(T, pump); p.side([[0.2, -0.042], [0.2, 0.012], [0.37, 0.012], [0.38, -0.006], [0.37, -0.042]], 0.066, 'poly', 0.01); for (let i = 0; i < 6; i++) p.box(0.071, 0.044, 0.008, 'rubber', 0, -0.016, 0.222 + i * 0.026); p.done();
    return finish(T, g, 0.045, 0.575, function (kick, rl, since) { const s = since - 0.36; pump.position.z = s > 0 && s < 0.32 ? -0.1 * Math.sin(Math.min(1, s / 0.32) * Math.PI) : rl > 0.84 ? -0.1 * Math.sin((rl - 0.84) / 0.16 * Math.PI) : 0; drop(drum, rl); });
  }

  /* ---- Langeder Atempause ---- */
  function buildRail(T) {
    const g = new T.Group(), k = Kit(T, g);
    k.side([[-0.2, -0.018], [-0.2, 0.05], [-0.1, 0.066], [0.2, 0.06], [0.26, 0.036], [0.2, -0.012], [0.05, -0.026]], 0.05, 'gun', 0.008); k.side([[-0.16, 0.004], [-0.15, 0.044], [0.12, 0.05], [0.18, 0.034], [0.1, 0.008]], 0.058, 'ice', 0.004); k.side([[-0.08, 0.022], [0.1, 0.03], [0.1, 0.024], [-0.08, 0.016]], 0.061, 'railGlow', 0.001);
    [0.058, 0.008].forEach(function (y) { k.box(0.024, 0.016, 0.78, 'ice', 0, y, 0.6); }); k.box(0.007, 0.024, 0.74, 'railGlow', 0, 0.033, 0.6);
    for (let i = 0; i < 9; i++) { const z = 0.27 + i * 0.083; k.box(0.05, 0.082, 0.014, 'gun', 0, 0.033, z); if (i < 8) { k.cyl(0.0085, 0.0085, 0.05, 'copper', 0.019, 0.033, z + 0.041, 10); k.cyl(0.0085, 0.0085, 0.05, 'copper', -0.019, 0.033, z + 0.041, 10); } }
    k.side([[0.94, -0.012], [0.94, 0.078], [1.02, 0.07], [1.04, 0.05], [1.0, 0.044], [1.0, 0.022], [1.04, 0.016], [1.02, -0.004]], 0.04, 'gun', 0.005); k.box(0.043, 0.006, 0.05, 'railGlow', 0, 0.062, 0.98); k.box(0.043, 0.006, 0.05, 'railGlow', 0, 0.004, 0.98);
    rail(k, -0.1, 0.2, 0.068, 0.026); [-0.01, 0.12].forEach(function (z) { k.box(0.024, 0.032, 0.02, 'gun', 0, 0.086, z); k.ring(0.0225, 0.0055, 'gun', 0, 0.12, z); });
    k.cyl(0.0185, 0.0185, 0.25, 'poly', 0, 0.12, 0.05, 24); k.cyl(0.031, 0.019, 0.06, 'poly', 0, 0.12, 0.2, 28); k.cyl(0.031, 0.031, 0.05, 'poly', 0, 0.12, 0.254, 28, true); k.cyl(0.0285, 0.0285, 0.003, 'scopeLens', 0, 0.12, 0.262, 28); k.cyl(0.019, 0.026, 0.05, 'poly', 0, 0.12, -0.095, 24); k.cyl(0.0215, 0.0215, 0.003, 'scopeLens', 0, 0.12, -0.121, 24); k.cyl(0.011, 0.011, 0.02, 'gun', 0, 0.143, 0.05); k.cylX(0.011, 0.05, 'gun', 0.012, 0.12, 0.05);
    k.side([[-0.19, 0.045], [-0.4, 0.052], [-0.43, 0.04], [-0.43, -0.078], [-0.4, -0.082], [-0.37, -0.03], [-0.3, -0.022], [-0.29, 0.008], [-0.19, 0.004]], 0.036, 'poly', 0.008); k.side([[-0.24, 0.05], [-0.38, 0.056], [-0.37, 0.078], [-0.26, 0.074]], 0.03, 'ice', 0.006); k.box(0.038, 0.124, 0.016, 'rubber', 0, -0.018, -0.436);
    [-1, 1].forEach(function (s) { k.box(0.009, 0.009, 0.24, 'steel', s * 0.02, -0.022, 0.52, 0, 0, 0); }); k.side([[0.28, -0.008], [0.42, -0.008], [0.4, -0.032], [0.3, -0.032]], 0.044, 'poly', 0.008);
    grip(k, -0.045, -0.02, 0.034); k.done();
    const cell = part(T, g, 'cell'), c = Kit(T, cell); c.box(0.034, 0.08, 0.075, 'gun', 0, -0.055, 0.11); c.box(0.038, 0.012, 0.05, 'railGlow', 0, -0.05, 0.11); c.box(0.038, 0.012, 0.05, 'railGlow', 0, -0.075, 0.11); c.done();
    const bolt = part(T, g, 'bolt'), b = Kit(T, bolt); b.cylX(0.006, 0.05, 'steel', -0.045, 0.04, -0.09); b.cylX(0.011, 0.014, 'steel', -0.072, 0.04, -0.09); b.done();
    return finish(T, g, 0.033, 1.05, function (kick, rl, since) { const s = since - 0.6; const q = s > 0 && s < 0.4 ? Math.sin(s / 0.4 * Math.PI) : rl > 0.84 ? Math.sin((rl - 0.84) / 0.16 * Math.PI) : 0; bolt.position.z = -0.08 * q; drop(cell, rl); });
  }

  /* ---- Donnerkeil: Schulterrohr mit Trichter hinten, Optik links, sichtbarer Gefechtskopf ---- */
  function buildRocket(T) {
    const g = new T.Group(), k = Kit(T, g);
    k.cyl(0.056, 0.056, 0.92, 'olive', 0, 0.075, 0.12, 28, true); k.cyl(0.049, 0.049, 0.9, 'rubber', 0, 0.075, 0.12, 24, true); k.cyl(0.056, 0.082, 0.13, 'gun', 0, 0.075, -0.4, 28, true); k.cyl(0.05, 0.074, 0.12, 'rubber', 0, 0.075, -0.4, 24, true); k.ring(0.08, 0.007, 'gun', 0, 0.075, -0.465);
    [-0.31, -0.12, 0.2, 0.42].forEach(function (z) { k.cyl(0.0615, 0.0615, 0.03, 'gun', 0, 0.075, z, 28); }); k.ring(0.058, 0.01, 'gun', 0, 0.075, 0.575); k.ring(0.0605, 0.003, 'rocketGlow', 0, 0.075, 0.545);
    [0, 1, 2].forEach(function (i) { k.box(0.118, 0.012, 0.03, 'yellow', 0, 0.075, 0.3 + i * 0.036, 0, 0, 0.6); });
    k.side([[-0.1, 0.03], [-0.09, -0.012], [0.14, -0.012], [0.17, 0.03]], 0.05, 'gun', 0.006); k.side([[-0.3, 0.024], [-0.29, -0.012], [-0.16, -0.012], [-0.15, 0.024]], 0.07, 'rubber', 0.01);
    k.box(0.05, 0.075, 0.13, 'poly', -0.088, 0.13, 0.06); k.cyl(0.024, 0.024, 0.05, 'gun', -0.088, 0.136, 0.14, 22, true); k.cyl(0.022, 0.022, 0.004, 'lens', -0.088, 0.136, 0.157, 22); k.box(0.03, 0.03, 0.006, 'rocketGlow', -0.088, 0.136, -0.008); k.box(0.03, 0.014, 0.05, 'gun', -0.052, 0.11, 0.06);
    k.box(0.004, 0.012, 0.16, 'rocketGlow', 0.0585, 0.075, 0.02); grip(k, -0.045, -0.008, 0.036); k.side([[0.27, 0.02], [0.32, 0.02], [0.31, -0.085], [0.275, -0.085]], 0.032, 'rubber', 0.006); k.done();
    const war = part(T, g, 'rakete'), w = Kit(T, war); w.cyl(0.044, 0.044, 0.12, 'steel', 0, 0.075, 0.54, 24); w.cyl(0.008, 0.044, 0.11, 'orange', 0, 0.075, 0.655, 24); w.ring(0.044, 0.004, 'brass', 0, 0.075, 0.598); w.done();
    return finish(T, g, 0.075, 0.6, function (kick, rl, since) { war.visible = since > 0.95 && !(rl > 0 && rl < 0.45); war.position.z = rl >= 0.45 ? 0.32 * (1 - Math.min(1, (rl - 0.45) / 0.3)) : since < 1.2 && since > 0.95 ? -0.1 * (1.2 - since) / 0.25 : 0; });
  }

  const BUILDERS = { wasp: buildWasp, scatter: buildScatter, rail: buildRail, rocket: buildRocket };
  function keyFor(name) { const W = window.NULLSPUR_WEAPONS, v = W && W.visualOf && name ? W.visualOf(name) : null; return v && v.model ? v.model : BUILDERS[name] ? name : null; }

  window.NULLSPUR_WEAPON_MODELS = {
    build: function (T, name) { const k = keyFor(name); return k ? BUILDERS[k](T) : null; },
    // Waffe an eine gebaute Figur hängen bzw. wechseln. Gibt die aktive Gruppe zurück (auch model.weapon).
    apply: function (T, model, weaponName) {
      const k = keyFor(weaponName); if (!model || !T || !k) return false;
      let S = model.weaponSet;
      if (!S) {
        const gun = model.muzzle && model.muzzle.parent ? model.muzzle.parent : model.holder || null; if (!gun) return false;
        (function hide(o) { if (o.name === 'hand') return; if (o.isMesh) o.visible = false; o.children.forEach(hide); })(gun); S = model.weaponSet = { gun: gun, made: {} };
      }
      if (!S.made[k]) { S.made[k] = BUILDERS[k](T); S.gun.add(S.made[k]); }
      for (const n in S.made) S.made[n].visible = n === k;
      model.weapon = S.made[k]; return S.made[k];
    }
  };
})();
