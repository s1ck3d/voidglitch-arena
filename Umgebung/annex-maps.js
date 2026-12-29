/* Aufbauten je Karte (Baukasten: annex.js). Maße in Metern, y = Höhe über Boden. */
(function () {
  'use strict';
  const A = window.ArenaAnnex; if (!A) return; const PI = Math.PI;
  const two = function (f) { f(-1); f(1); }, four = function (f) { two(function (a) { two(function (b) { f(a, b); }); }); };

  // Pegelwerk: Sheddächer auf Pumpenhäusern und Kammerblöcken, Treppen, Kisten und Stege dazwischen
  A.define('pegelwerk', ['corr', 'rustplate', 'tread', 'planks'], function (K) {
    const R = ['corr', 0x7c8a90], T = ['rustplate', 0x8a5a3c], G = ['glass', 0xffc27a, 0.9], D = ['tread', 0x8d959a], Y = ['paint', 0xc9962b];
    two(function (s) {
      K.shed(s * 36, 0, 6, 6, 5, R, T, G, { n: 2, rise: 0.9 });
      two(function (t) {
        K.stairs(s * 42.95, t * 15, 0, s * 42.95, t * 5.4, 5, 1.7, D, Y, { open: true });
        K.shed(s * 15, t * 11, 11, 6, 3.6, R, T, G, { n: 4, rise: 0.9 });
        K.ramp(s * 30.2, t * 4.9, 5.02, s * 25.4, t * 7, 3.75, 1.7, D, { thick: 0.18 });
        K.crate(s * 8.7, t * 4.15, 0.6, 0, 0, ['planks', 0x9a7b52], T); K.crate(s * 7.4, t * 4.2, 0.6, 0, 0.1, ['planks', 0x9a7b52], T); K.crate(s * 7.4, t * 4.2, 0.58, 1.2, 0, ['planks', 0x8a6b46], T);
        K.crate(s * 21, t * 18.1, 0.75, 0, 0, ['planks', 0x9a7b52], T); K.crate(s * 22.6, t * 18.2, 1.2, 0, 0, ['paint', 0x42606a], T);
        [-21.5, -9.5].forEach(function (x) { const y = s * x > 0 ? 0 : 0; K.cyl(s * x, t * 14.5, 0.45, 3.6, 6.2 + y, T); K.cyl(s * x, t * 14.5, 0.62, 6.1, 6.3, T, { solid: false }); });
      });
      K.ramp(s * 21.6, -5.3, 4.05, s * 21.6, 5.3, 4.05, 2, D, { thick: 0.18 }); two(function (q) { K.rail(s * 21.6 + q, -5, 4.05, s * 21.6 + q, 5, 4.05, Y); });
    });
    two(function (t) { K.ramp(-4.3, t * 11, 4.55, 4.3, t * 11, 3.75, 2, D, { thick: 0.18 }); two(function (q) { K.rail(-4.2, t * 11 + q, 4.55, 4.2, t * 11 + q, 3.75, Y); }); });
    K.ramp(0, -10.2, 4.1, 0, 10.2, 4.1, 1.8, D, { thick: 0.18 }); two(function (q) { K.rail(q * 0.9, -9.8, 4.1, q * 0.9, 9.8, 4.1, Y); });
  });

  // Wolkenarchiv: Irrgarten aus hohen Aktenregalen, auf deren Oberkante man laufen kann, dazu eine Galerie
  A.define('wolkenarchiv', ['planks', 'panel', 'marble'], function (K) {
    const W = ['planks', 0x6b4a38], T = ['panel', 0xb8a478], F = ['marble', 0xd8d2dc], L = ['glow', 0xb488ff, 1.6];
    const west = ['#.#####.#', '#...#...#', '###.#.#.#', '..#...#..', '#.#####.#', '#...#...#', '###...###'].map(function (r) { return r.replace(/\./g, ' '); });
    const shelf = function (a, b, c, d) { K.run(a, b, c, d, 3.2, 0.7, W, T); const n = Math.round(Math.hypot(c - a, d - b) / 0.75); for (let i = 0; i < n; i++) { const x = a + (c - a) * (i + 0.5) / n, z = b + (d - b) * (i + 0.5) / n; if (!K.free(x, z, 0.45)) continue; const along = Math.abs(c - a) > 0.1; for (let h = 0; h < 4; h++) { const w = 0.1 + K.rnd() * 0.22, col = [0xa3543c, 0x4d6a8a, 0xc9b06a, 0x5c7a5a, 0x7a4a7c][Math.floor(K.rnd() * 5)]; K.box(x, z, along ? w : 0.39, along ? 0.39 : w, 0.42 + h * 0.66, 0.42 + h * 0.66 + 0.4 + K.rnd() * 0.1, ['paint', col], { solid: false }); K.box(x, z, along ? 0.37 : 0.38, along ? 0.38 : 0.37, 0.34 + h * 0.66, 0.39 + h * 0.66, T, { solid: false }); } } };
    two(function (s) {
      K.maze(s < 0 ? west : west.map(function (r) { return r.split('').reverse().join(''); }), 2.7, s * 32, 0, shelf);
      K.deck(s * 32, -13, 6, 1.6, 3.2, F, T, { rails: 'n' }); K.stairs(s * 44.5, -13, 0, s * 38, -13, 3.2, 2.4, F, T);
      K.ramp(s * 26.2, -13.6, 3.2, s * 17.2, -20.4, 2.65, 2, F, { thick: 0.25 });
      K.deck(s * 32, 13, 6, 1.6, 3.2, F, T, { rails: 's' }); K.stairs(s * 19.5, 13, 0, s * 26, 13, 3.2, 2.4, F, T);
      K.ramp(s * 32, -11.5, 3.2, s * 32, 11.5, 3.2, 1.7, F, { thick: 0.22 }); two(function (q) { K.box(s * 32 + q * 0.86, 0, 0.03, 11.4, 3.08, 3.13, L, { solid: false }); });
    });
  });

  // Pulsader: ringförmige Kammern (Irrgarten aus Bögen) nördlich und südlich der Ader, Ringweg obenauf
  A.define('pulsader', ['panel', 'tread', 'darktiles'], function (K) {
    const W = ['darktiles', 0x33424c], T = ['panel', 0x4a5a62], F = ['tread', 0x5a6a70], L = ['glow', 0x9dff4a, 1.7];
    two(function (t) {
      const z = t * 17, o = t < 0 ? 0 : PI; const ring = function (r, gaps, h) { let a = gaps[gaps.length - 1][1] - 2 * PI; gaps.forEach(function (g) { K.arc(0, z, r, a + o, g[0] + o, h, 0.6, W, T); a = g[1]; }); };
      ring(11.2, [[0.35, 0.75], [1.4, 1.75], [2.4, 2.8], [4.5, 4.9]], 3.1); ring(6.9, [[-0.2, 0.3], [2.9, 3.4]], 3.1); ring(3.1, [[1.2, 2.2]], 1.3);
      for (let i = 0; i < 24; i++) { const a = i / 24 * 2 * PI + o, b = (i + 1.04) / 24 * 2 * PI + o, r = 9.05; if (i === 5) continue; const x0 = Math.cos(a) * r, z0 = z + Math.sin(a) * r, x1 = Math.cos(b) * r, z1 = z + Math.sin(b) * r; if (Math.abs(z0) > 29.5 || Math.abs(z1) > 29.5) { continue; } K.ramp(x0, z0, 3.3, x1, z1, 3.3, 2.5, F, { thick: 0.2 }); const e = 1.27; K.ramp(x0 / r * (r + e), z + (z0 - z) / r * (r + e), 3.28, x1 / r * (r + e), z + (z1 - z) / r * (r + e), 3.28, 0.05, L, { thick: 0.05, solid: false }); }
      two(function (s) { K.stairs(s * 18.5, z, 0, s * 10.3, z, 3.3, 2.2, F, T, { open: true }); });
      K.ramp(0, z - t * 8, 3.3, 0, t * 2, 2.6, 2, F, { thick: 0.22 });
      K.cyl(0, z, 1.1, 0, 2.2, T); K.geo(new THREE.SphereGeometry(1.0, 24, 16), 0, 2.6, z, 0, L);
    });
    four(function (s, t) { for (let i = 0; i < 4; i++) K.run(s * (20 + i * 4.2), t * (8 + (i % 2) * 5), s * (20 + i * 4.2), t * (14 + (i % 2) * 6), 2.7, 0.6, W, T); K.run(s * 24, t * 22, s * 34, t * 22, 2.7, 0.6, W, T); });
  });

  // Faltbuch: Bücherdorf mit Giebelhäusern, engen Gassen und Brücken zwischen den Obergeschossen
  A.define('faltbuch', ['plaster', 'roof', 'planks', 'brick'], function (K) {
    const T = ['planks', 0x5a4030], F = ['planks', 0x96744e], P = [0xd9c39a, 0xc78f6a, 0x9fb0a8, 0xcfae8c], R = [['roof', 0x9c4a34], ['roof', 0x4d5f74]];
    let k = 0; const h = function (x, z, a, b, o) { K.house(x, z, a, b, Object.assign({ floors: 2, h: 3.2, wall: ['plaster', P[k % 4]], trim: T, floor: F, roof: 'gable', roofMat: R[k++ % 2], doors: 'nosw' }, o)); };
    two(function (s) {
      h(s * 24, -26, 5, 4, { up: s < 0 ? 'os' : 'ws' }); h(s * 24, 24, 5, 4.4, { up: s < 0 ? 'on' : 'wn' }); h(s * 35, 33, 4, 3.6, { floors: 1, doors: 'nw' });
      K.deck(s * 24, 0, 3.6, 4, 3.2, F, T, { rails: s < 0 ? 'w' : 'o' }); K.ramp(s * 24, -22, 3.2, s * 24, -3.9, 3.2, 1.8, F, { thick: 0.22 }); K.ramp(s * 24, 19.7, 3.2, s * 24, 3.9, 3.2, 1.8, F, { thick: 0.22 }); two(function (q) { K.rail(s * 24 + q * 0.9, -21.8, 3.2, s * 24 + q * 0.9, -4, 3.2, T); K.rail(s * 24 + q * 0.9, 19.5, 3.2, s * 24 + q * 0.9, 4, 3.2, T); });
      K.stairs(s * 14.2, 0, 0, s * 20.4, 0, 3.2, 2.2, F, T);
      K.run(s * 16, 10, s * 16, 17, 2.6, 0.5, ['brick', 0xa06a50], T); K.run(s * 30.5, -14, s * 36, -14, 2.6, 0.5, ['brick', 0xa06a50], T); K.run(s * 30.5, 12, s * 38, 12, 2.6, 0.5, ['brick', 0xa06a50], T); K.run(s * 36, -34, s * 36, -22, 2.6, 0.5, ['brick', 0xa06a50], T);
    });
    h(0, 24, 5.4, 3.6, { up: 'ow', doors: 'ns' }); two(function (s) { K.ramp(s * 5.2, 24, 3.2, s * 19.2, 24, 3.2, 1.8, F, { thick: 0.22 }); two(function (q) { K.rail(s * 5.6, 24 + q * 0.9, 3.2, s * 18.8, 24 + q * 0.9, 3.2, T); }); });
  });

  // Tiefbecken: Kachel-Irrgarten im Becken, Stege darüber und ein Sprungturm mit drei Plattformen
  A.define('tiefbecken', ['whitetiles', 'tiles', 'paint'], function (K) {
    const W = ['whitetiles', 0x8fc4cc], T = ['paint', 0x2c6f86], F = ['tiles', 0xc8d8da], Y = ['paint', 0xe0a040], L = ['glow', 0x46f0ff, 1.6];
    const m = ['#.###...###.#', '#...#.#.#...#', '###...#...###', '....#...#....', '.##.#.#.#.##.', '....#...#....', '###...#...###', '#...#.#.#...#', '#.###...###.#'].map(function (r) { return r.replace(/\./g, ' '); });
    K.maze(m, 3.3, 0, 0, function (a, b, c, d) { K.run(a, b * 0.86, c, d * 0.86, 2.9, 0.5, W, T); });
    two(function (s) {
      K.ramp(s * 10, -16.4, 4.2, s * 10, 16.4, 4.2, 2.2, F, { thick: 0.25 }); two(function (q) { two(function (e) { K.rail(s * 10 + q * 1.1, e * 1.2, 4.2, s * 10 + q * 1.1, e * 16, 4.2, Y, true); }); K.box(s * 10 + q * 1.13, 0, 0.03, 16.2, 4.02, 4.08, L, { solid: false }); });
      two(function (t) { K.stairs(s * 10, t * 23.4, 1.5, s * 10, t * 16.3, 4.2, 2.2, F, T, { base: 1.5 }); });
      K.box(s * 40, 0, 0.01, 0.01, 1.4, 1.5, T, { solid: false });
    });
    K.ramp(-10, 0, 4.2, 10, 0, 4.2, 2, F, { thick: 0.25 });
    // Sprungturm am Nordrand
    two(function (t) { const z = t * 26; K.box(0, z, 1.9, 1.9, 1.5, 1.6, T); four(function (a, b) { K.box(a * 1.75, z + b * 1.75, 0.13, 0.13, 1.5, 9.6, T); }); [4.3, 6.9, 9.4].forEach(function (y, i) { K.box(0, z - t * (0.6 + i * 0.2), 1.9, 2.6 + i * 0.2, y - 0.22, y, F); two(function (q) { K.rail(q * 1.85, z + t * 1.9, y, q * 1.85, z - t * 1.6, y, Y); }); });
      K.stairs(-9.4, z + t * 0.6, 1.5, -1.9, z + t * 0.6, 4.3, 1.8, F, T, { open: true }); K.stairs(8.6, z + t * 1, 4.3, 1.9, z + t * 1, 6.9, 1.6, F, T, { open: true }); K.deck(9.6, z + t * 0.2, 1.3, 1.9, 4.3, F, T, { posts: false }); K.box(9.6, z + t * 0.2, 0.2, 0.2, 1.5, 4, T); K.ramp(1.9, z - t * 0.7, 4.3, 8.4, z - t * 0.7, 4.3, 1.4, F, { thick: 0.2 }); K.stairs(-8, z - t * 0.6, 6.9, -1.9, z - t * 0.6, 9.4, 1.5, F, T, { open: true }); K.deck(-9, z - t * 0.2, 1.2, 1.6, 6.9, F, T, { posts: false }); K.box(-9, z - t * 0.2, 0.2, 0.2, 1.5, 6.6, T); K.ramp(-1.9, z + t * 1.1, 6.9, -7.9, z + t * 1.1, 6.9, 1.2, F, { thick: 0.2 }); });
  });

  // Lichtspiel: Filmkulissen (Westernstraße im Norden, Gasse im Süden) und Beleuchterbrücken unter der Decke
  A.define('lichtspiel', ['planks', 'greyplanks', 'corr', 'brick', 'tread'], function (K) {
    const T = ['planks', 0x4a3526], F = ['planks', 0x8a6a48], S = ['tread', 0x6a7076], Y = ['paint', 0xb88a2a], L = ['glow', 0xffa040, 1.8];
    two(function (t) {
      [-34, -14, 14, 34].forEach(function (x, i) { const west = t < 0, z = t * (i % 2 ? 40 : 28) ; K.house(x, z, 5.4, 4, { floors: 2, h: 3.3, wall: west ? ['greyplanks', [0xa88a6a, 0x8a6f5a, 0xb09a7c, 0x7f8a86][i]] : ['brick', [0xa05a48, 0x7c6a62, 0xb08060, 0x6a5a6a][i]], trim: T, floor: F, roof: 'flat', doors: 'nosw', up: 'ow' + (t < 0 ? 's' : 'n') }); if (west) K.box(x, z + 4.3, 5.6, 0.12, 6.6, 8.6, ['greyplanks', 0x9a7a5a], { solid: false }); });
      [[-28.6, -19.4], [19.4, 28.6]].forEach(function (p) { const za = t * (p[0] < 0 ? 28 : 28), zb = t * 40, a = p[0] < 0 ? za : za; K.ramp(p[0], a + t * 1.5, 3.3, p[1], zb - t * 1.5, 3.3, 1.9, F, { thick: 0.22 }); });
      K.ramp(-8.8, t * 39, 3.3, 8.8, t * 29, 3.3, 1.9, F, { thick: 0.22 }); K.ramp(-28.6, t * 28, 0, -28.6, t * 28, 0.01, 0.1, F, { solid: false });
      two(function (s) { K.stairs(s * 48, t * (s < 0 ? 28 : 40), 0, s * 39.4, t * (s < 0 ? 28 : 40), 3.3, 2, F, T); });
      // Beleuchterbrücke über den Studiowänden
      K.ramp(-48.6, t * 16, 5, 48.6, t * 16, 5, 1.9, S, { thick: 0.2 }); two(function (q) { K.rail(-46, t * 16 + q * 0.95, 5, 46, t * 16 + q * 0.95, 5, Y); }); for (let i = -4; i <= 4; i++) { K.box(i * 10.5, t * 16, 0.13, 0.13, 4, 4.85, Y, { solid: false }); K.box(i * 10.5 + 3, t * 14.7, 0.35, 0.28, 4.2, 4.75, S, { solid: false }); K.box(i * 10.5 + 3, t * 14.38, 0.28, 0.05, 4.26, 4.7, L, { solid: false }); }
      two(function (s) { K.stairs(s * 57.4, t * 16, 0, s * 48.3, t * 16, 5, 2, S, Y, { open: true }); });
    });
    [-30, 0, 30].forEach(function (x) { K.ramp(x, -15.2, 5, x, 15.2, 5, 1.9, S, { thick: 0.2 }); two(function (q) { K.rail(x + q * 0.95, -15, 5, x + q * 0.95, 15, 5, Y); }); });
    four(function (s, t) { K.run(s * 34, t * 4, s * 34, t * 13, 3, 0.4, ['greyplanks', 0x6a5a50], T); K.run(s * 27, t * 10, s * 38, t * 10, 3, 0.4, ['greyplanks', 0x6a5a50], T); K.run(s * 12, t * 5, s * 12, t * 12, 3, 0.4, ['greyplanks', 0x6a5a50], T); });
  });

  // Scherbenhof: zerschossene Häuser mit Obergeschossen, Trümmerrampen und Hofmauern
  A.define('scherbenhof', ['brick', 'plaster', 'rock', 'concold', 'planks'], function (K) {
    const T = ['concold', 0x8a8478], F = ['concold', 0x9a948a], P = [['brick', 0x9a6450], ['plaster', 0xb0a48e], ['brick', 0x86705e], ['plaster', 0x94948c]]; let k = 0;
    const h = function (x, z, a, b, f, up, d) { K.house(x, z, a, b, { floors: f, h: 3.3, wall: P[k++ % 4], trim: T, floor: F, roof: f === 1 ? 'flat' : '', doors: d || 'nosw', up: up, broken: f > 1 ? 0.6 : 0, open: up }); };
    const pile = function (x, z, r, n) { for (let i = 0; i < n; i++) { const a = K.rnd() * 2 * PI, d = Math.sqrt(K.rnd()) * r, s = 0.15 + K.rnd() * 0.42, y = Math.max(0, (1 - d / r) * 0.5); K.box(x + Math.cos(a) * d, z + Math.sin(a) * d, s, s * (0.5 + K.rnd() * 0.5), 0, y + s * 0.7, i % 3 ? T : ['brick', 0x8a5a48], { yaw: a * 3, solid: false }); } };
    two(function (s) { two(function (t) {
      h(s * 29, t * 23, 5.5, 4.6, 3, s < 0 ? 'on' : 'ws'); h(s * 12, t * 25, 4.6, 4, 2, 'nosw'); h(s * 30, t * 8, 4, 3.6, 1, ''); h(s * 46, t * 24, 4.4, 5, 2, s < 0 ? 'o' : 'w');
      K.ramp(s * 23.6, t * 23.6, 3.3, s * 16.5, t * 24.6, 3.3, 1.7, F, { thick: 0.24 }); K.ramp(s * 34.4, t * 23, 3.3, s * 41.7, t * 24, 3.3, 1.7, F, { thick: 0.24 });
      K.ramp(s * 12, t * 13.6, 0, s * 12, t * 21.1, 3.3, 2.4, ['rock', 0x8d8678]); pile(s * 14.4, t * 16, 1.9, 18); pile(s * 9.6, t * 18, 1.7, 14);
      K.ramp(s * 12, t * 28.9, 3.3, s * 12, t * 36.3, 4.5, 1.8, ['planks', 0x7a6248], { thick: 0.12 });
      pile(s * 38, t * 14, 2.2, 22); K.run(s * 22, t * 14, s * 22, t * 5, 2.4, 0.45, P[2], T); K.run(s * 38, t * 34, s * 26, t * 34, 2.4, 0.45, P[1], T); K.run(s * 37.5, t * 18, s * 37.5, t * 10, 2.4, 0.45, P[0], T);
    }); });
    h(0, 0, 4.6, 4.2, 2, 'ns'); two(function (t) { K.ramp(0, t * 12.6, 0, 0, t * 4.1, 3.3, 2.2, ['rock', 0x8d8678]); pile(t * 3, t * 9, 1.8, 16); });
  });

  // Klanggarten: Heckenlabyrinth mit Pavillons und einem Laubengang darüber
  A.define('klanggarten', ['grass', 'cobble', 'planks'], function (K) {
    const H = ['grass', 0x4c7a3c], T = ['cobble', 0x8c8a84], F = ['planks', 0x8a6a4c], M = ['panel', 0x9a86c8], L = ['glow', 0xff6ae0, 1.6];
    const hedge = function (a, b, c, d) { K.run(a, b, c, d, 2.5, 0.9, H, null); K.run(a, b, c, d, 0.24, 1.1, T, null); };
    const m = ['#####.#####', '#...#.....#', '#.#.###.#.#', '#.#.....#.#', '#.###.###.#', '#.........#', '###.#.#.###'].map(function (r) { return r.replace(/\./g, ' '); });
    four(function (s, t) { K.maze(t < 0 ? m : m.slice().reverse(), 3, s * 24, t * 30, function (a, b, c, d) { hedge(a, b, c, d); }); });
    two(function (s) {
      K.maze(['#.###', '#...#', '###.#', '#....', '#.###'].map(function (r) { return r.replace(/\./g, ' '); }), 3.2, s * 33, 0, hedge);
      K.deck(s * 12, 0, 3, 3, 3.2, F, M, { rails: 'ns' }); K.stairs(s * 22, 0, 0, s * 15, 0, 3.2, 2.2, F, M);
      two(function (t) { K.ramp(s * 12, t * 2.9, 3.2, s * 12, t * 21, 3.2, 1.9, F, { thick: 0.22 }); two(function (q) { K.rail(s * 12 + q * 0.95, t * 3, 3.2, s * 12 + q * 0.95, t * 21, 3.2, M); K.box(s * 12 + q * 0.98, t * 12, 0.03, 9, 3.03, 3.08, L, { solid: false }); }); K.deck(s * 12, t * 23.5, 2.6, 2.6, 3.2, F, M, { rails: '' }); K.ramp(s * 9.5, t * 23.5, 3.2, s * 2.4, t * 23.5, 0, 2, F, { thick: 0.25 });
        four(function (a, b) { K.box(s * 12 + a * 2.4, t * 23.5 + b * 2.4, 0.09, 0.09, 3.2, 6, M, { solid: false }); }); K.geo(new THREE.ConeGeometry(4, 1.7, 4, 1), s * 12, 6.85, t * 23.5, PI / 4, M); });
    });
    two(function (s) { K.ramp(s * 9.1, 0, 3.2, s * 1, 0, 4.8, 1.9, F, { thick: 0.22 }); two(function (q) { K.rail(s * 9, q * 0.95, 3.2, s * 1, q * 0.95, 4.8, M); }); }); K.ramp(-1.05, 0, 4.8, 1.05, 0, 4.8, 1.9, F, { thick: 0.16 });
  });

  // Siegelbank: Tresorblöcke mit verwinkelten Gängen, Obergeschoss und Brücken in der Halle
  A.define('siegelbank', ['blocks', 'marble', 'panel', 'tiles'], function (K) {
    const W = ['blocks', 0x9a8f7c], T = ['panel', 0xb08d4a], F = ['marble', 0x6a625a], S = ['panel', 0x7a828a], L = ['glow', 0xffc860, 1.5];
    two(function (s) { two(function (t) {
      K.house(s * 42, t * 13, 8, 7, { floors: 2, h: 3.8, wall: W, trim: T, floor: F, roof: 'flat', doors: 'nosw', up: 'nosw' }); K.house(s * 13.5, t * 34, 6, 4.4, { floors: 2, h: 3.8, wall: W, trim: T, floor: F, roof: 'flat', doors: 'nosw', up: s < 0 ? 'nw' : 'no' });
      K.ramp(s * 33.8, t * 16, 3.8, s * 19.3, t * 34, 3.8, 2.2, F, { thick: 0.25 }); K.ramp(s * 50, t * 12, 3.8, s * 70.8, t * 12, 3.1, 2.4, F, { thick: 0.25 });
      K.stairs(s * 42, t * 30.5, 0, s * 42, t * 20.2, 3.8, 2.6, F, T); // Innenwände (Schließfächer)
      K.run(s * 42, t * 7, s * 42, t * 10.4, 3.4, 0.4, S, T); K.run(s * 38, t * 13, s * 34.4, t * 13, 3.4, 0.4, S, T); K.run(s * 46, t * 14, s * 46, t * 19.6, 3.4, 0.4, S, T); K.box(s * 43, t * 16, 1, 0.5, 3.8, 4.9, S); K.box(s * 38.5, t * 9.5, 0.5, 1.4, 3.8, 4.9, S);
      K.run(s * 14, t * 8, s * 14, t * 24, 3, 0.5, S, T); K.run(s * 14, t * 8, s * 7, t * 8, 3, 0.5, S, T); K.run(s * 20, t * 26, s * 20, t * 12, 3, 0.5, S, T); K.run(s * 9, t * 20, s * 14, t * 20, 3, 0.5, S, T);
      K.run(s * 57, t * 24, s * 57, t * 34, 3, 0.6, W, T); K.run(s * 57, t * 24, s * 50, t * 24, 3, 0.6, W, T); K.run(s * 30, t * 28, s * 30, t * 38, 3, 0.6, W, T);
      for (let i = 0; i < 3; i++) K.box(s * 42 + (i - 1) * 3, t * 5.94, 0.6, 0.02, 2.95, 3.05, L, { solid: false });
    }); K.ramp(s * 42, -6.1, 3.8, s * 42, 6.1, 3.8, 2.4, F, { thick: 0.25 }); two(function (q) { K.rail(s * 42 + q * 1.2, -6, 3.8, s * 42 + q * 1.2, 6, 3.8, T); }); });
    two(function (t) { K.ramp(-7.6, t * 35, 3.8, 7.6, t * 35, 3.8, 0.1, F, { thick: 0.1, solid: false }); });
  });

  // Meridian: Grabensystem aus Erdwällen und Sandsäcken, Bunker mit begehbarer Decke, Wachtürme
  A.define('meridian', ['forest', 'concold', 'planks', 'corr', 'sand'], function (K) {
    const E = ['forest', 0x7a7050], C = ['concold', 0x8c9088], P = ['planks', 0x7a6044], T = ['rustplate', 0x6a5a48], B = ['sand', 0xa8956c];
    const berm = function (x0, z0, x1, z1) { const l = Math.hypot(x1 - x0, z1 - z0), n = Math.max(1, Math.round(l / 1.5)), ux = (x1 - x0) / l, uz = (z1 - z0) / l; let a = -1; for (let i = 0; i <= n; i++) { const c = (i + 0.5) / n * l, ok = i < n && K.free(x0 + ux * c, z0 + uz * c, 1.5); if (ok && a < 0) a = i; if (!ok && a >= 0) { const p = a / n * l, q = i / n * l, mx = x0 + ux * (p + q) / 2, mz = z0 + uz * (p + q) / 2, h = (q - p); if (h > 1.4) { const nx = -uz, nz = ux; K.box(mx, mz, h / 2, 0.5, 0, 2.1, E, { yaw: Math.atan2(-uz, ux) }); K.ramp(mx + nx * 2.7, mz + nz * 2.7, 0, mx + nx * 0.5, mz + nz * 0.5, 2.1, h, E); K.wall(mx - ux * h / 2 - nx * 0.55, mz - uz * h / 2 - nz * 0.55, mx + ux * h / 2 - nx * 0.55, mz + uz * h / 2 - nz * 0.55, 2.02, 0.14, P, null); for (let k = 0; k < h / 0.62; k++) { const u = -h / 2 + 0.31 + k * 0.62; if (u > h / 2 - 0.2) break; K.geo(new THREE.SphereGeometry(0.36, 8, 6).scale(0.95, 0.5, 0.62), mx + ux * u - nx * 0.25, 2.22, mz + uz * u - nz * 0.25, Math.atan2(-uz, ux) + (k % 2) * 0.2, B); } } a = -1; } } };
    two(function (s) {
      berm(s * 38, -14, s * 28, -14); berm(s * 34, 14, s * 24, 14); berm(s * 33, -8, s * 33, 6); berm(s * 16, 18, s * 16, 8); berm(s * 17, -8, s * 17, -19); berm(s * 6, 14, s * -4 , 14 * s + (s < 0 ? 0 : 0)); berm(s * 30, -34, s * 38, -34); berm(s * 30, 33, s * 38, 33);
      // Bunker
      K.house(s * 33, s * 22, 4.4, 3.4, { floors: 1, h: 2.9, wall: C, trim: C, floor: C, roof: 'flat', doors: s < 0 ? 'os' : 'wn', open: s < 0 ? 'o' : 'w' }); K.ramp(s * 21.6, s * 22, 0, s * 28.7, s * 22, 2.9, 2.6, E);
      // Wachturm
      const x = s * 9, z = -s * 24; K.deck(x, z, 2, 2, 5.4, P, T, {}); K.stairs(x + s * 11.5, z, 0, x + s * 1.9, z, 5.4, 1.5, P, T, { open: true }); four(function (a, b) { K.box(x + a * 1.8, z + b * 1.8, 0.07, 0.07, 5.4, 7.8, T, { solid: false }); }); K.shed(x, z, 2.2, 2.2, 7.8, ['corr', 0x6c7468], T, T, { n: 1, rise: 0.5 }); K.wall(x - 2, z + s * 1.95, x + 2, z + s * 1.95, 0.9, 0.12, P, null, { y: 5.4 }); K.wall(x - s * 1.95, z - 2, x - s * 1.95, z + 2, 0.9, 0.12, P, null, { y: 5.4 });
      K.ramp(x - s * 0.4, z - s * 1.8, 5.4, s * 5, s * -31, 2.45, 1.5, P, { thick: 0.14 });
    });
    K.house(0, 0, 0.01, 0.01, { floors: 0, wall: C, trim: C, doors: '' });
  });

  // Freifahrt: Spiegellabyrinth, Budengassen und eine Hochbahn als Laufsteg rund ums Karussell
  A.define('freifahrt', ['planks', 'panel', 'paint', 'corr'], function (K) {
    const F = ['planks', 0x9a744c], T = ['paint', 0xb8423a], W = ['paint', 0xe8dcc4], S = ['panel', 0x8a94a8], M = ['mirror', 0xc4d0e0], L = ['glow', 0xffb85a, 1.8];
    // Hochbahn (Ring r = 38)
    const N = 44, r = 38; for (let i = 0; i < N; i++) { const a = i / N * 2 * PI, b = (i + 1.03) / N * 2 * PI, h = function (q) { return 3.9 + Math.sin(q * 4) * 0.9; }; const x0 = Math.cos(a) * r, z0 = Math.sin(a) * r, x1 = Math.cos(b) * r, z1 = Math.sin(b) * r; K.ramp(x0, z0, h(a), x1, z1, h(b), 2.6, F, { thick: 0.22 }); [-1.3, 1.3].forEach(function (e) { const f = (r + e) / r; K.ramp(x0 * f, z0 * f, h(a) + 0.16, x1 * f, z1 * f, h(b) + 0.16, 0.12, T, { thick: 0.34, solid: false }); K.ramp(x0 * f, z0 * f, h(a) + 1, x1 * f, z1 * f, h(b) + 1, 0.06, W, { thick: 0.06, solid: false }); K.box(x0 * f, z0 * f, 0.04, 0.04, h(a), h(a) + 1, W, { solid: false }); K.box(x0 * f, z0 * f, 0.08, 0.08, h(a) + 1, h(a) + 1.14, L, { solid: false }); }); if (i % 2 === 0) [-1.05, 1.05].forEach(function (e) { const f = (r + e) / r; if (K.free(x0 * f, z0 * f, 0.2)) K.box(x0 * f, z0 * f, 0.13, 0.13, 0, h(a) - 0.2, W, { yaw: -a }); }); }
    [0.2, PI / 2 + 0.55, PI + 0.2, PI * 1.5 + 0.55].forEach(function (a) { const h = 3.9 + Math.sin(a * 4) * 0.9, c = Math.cos(a), s = Math.sin(a); K.stairs(c * 47.5, s * 47.5, 0, c * 39.2, s * 39.2, h, 2.4, F, T); });
    [PI / 4, PI * 1.25].forEach(function (a) { const c = Math.cos(a), s = Math.sin(a), h = 3.9 + Math.sin(a * 4) * 0.9; K.ramp(c * 36.8, s * 36.8, h, c * 6.8, s * 6.8, 3.25, 1.9, F, { thick: 0.22 }); });
    // Spiegellabyrinthe
    const m = ['###.#####', '#...#...#', '#.###.#.#', '#.....#..', '###.###.#', '#...#...#', '#.#...###', '#.#.#...#', '#####.###'].map(function (q) { return q.replace(/\./g, ' '); });
    two(function (s) { K.maze(m, 2.6, s * 52, -s * 38, function (a, b, c, d) { K.run(a, b, c, d, 2.8, 0.22, M, T); }); K.box(s * 52, -s * 38, 7, 1.1, 2.8, 3, F); K.box(s * 52, -s * 38, 1.1, 10.6, 2.8, 3, F); K.stairs(s * 43.6, -s * 38, 0, s * 45.2, -s * 38, 0.05, 0.1, F, T, { rail: false }); K.stairs(s * 60.5, -s * 38, 0, s * 58.9, -s * 38, 0.05, 0.1, F, T, { rail: false }); K.stairs(s * 52, -s * 20.5, 0, s * 52, -s * 27.5, 3, 2, F, T);
      [[0, 0], [7, 3], [14, -1], [3, 9], [11, 10]].forEach(function (p, i) { const x = s * (50 + p[0] * 0.9), z = s * (32 + p[1] * 1.7); if (!K.free(x, z, 2.2)) return; K.house(x, z, 2.1, 1.7, { floors: 1, h: 2.7, wall: ['planks', [0xb8443c, 0x3c7a8a, 0xd09a3a, 0x6a4a8a, 0x4a8a58][i]], trim: W, roof: 'flat', doors: 'sn', floor: F }); });
    });
  });

  A.define('insel', ['planks', 'greyplanks', 'rock', 'paint', 'panel', 'plaster'], function () {}); A.define('nachtprobe', ['planks', 'panel', 'carpet', 'paint'], function () {}); A.define('schneekehre', ['planks', 'rustplate', 'blocks', 'paint', 'panel', 'plaster'], function () {}); A.define('ruecklauf', ['tread', 'panel', 'paint'], function () {});

  /* Superwaffen: Türme [x, z] mit Konsole, bei drei Karten Konsolen auf vorhandenen Hochpunkten.
     (Mond, Glutwerk, Wüste und Meridian haben eigene Leitertürme, siehe SUPER_LADDER in game.js.) */
  const steel = { floor: ['tread', 0x7c858c], frame: ['panel', 0x59636e] }, wood = { floor: ['planks', 0x8a6a48], frame: ['planks', 0x4a3626] }, mk = function (b, t, type, roof, more) { return Object.assign({}, b, { top: t, type: type, roof: roof }, more); };
  const TOWER = {
    insel: [[11, -19, mk(wood, 'zelt', 'rockets', ['greyplanks', 0x8a7a50])]], nachtprobe: [[-1, 7, mk(wood, 'spule', 'lightning', null, { frame: ['panel', 0x6a5a3a] })]], wolkenarchiv: [[0, 9.4, mk({ floor: ['marble', 0xd8d2dc], frame: ['panel', 0xb8a478] }, 'spitze', 'laser', ['panel', 0x7a5aa8])]],
    pulsader: [[-29, -1, mk({ floor: ['tread', 0x5a6a70], frame: ['panel', 0x4a5a62] }, 'spule', 'lightning')], [29, -1, mk({ floor: ['tread', 0x5a6a70], frame: ['panel', 0x4a5a62] }, 'spule', 'lightning')]], faltbuch: [[0, 0, mk(wood, 'spitze', 'lightning', ['roof', 0x9c4a34])]],
    scherbenhof: [[0, -29, mk({ floor: ['planks', 0x7a6248], frame: ['rustplate', 0x7a5a44] }, 'antenne', 'artillery', null, {})], [0, 29, mk({ floor: ['planks', 0x7a6248], frame: ['concold', 0x8a8478] }, 'antenne', 'artillery')]], klanggarten: [[21, -7, mk({ floor: ['planks', 0x8a6a4c], frame: ['panel', 0x9a86c8] }, 'spitze', 'lightning', ['panel', 0x6a4a9a])], [-21, 7, mk({ floor: ['planks', 0x8a6a4c], frame: ['panel', 0x9a86c8] }, 'spitze', 'lightning', ['panel', 0x6a4a9a])]],
    schneekehre: [[-6.4, 0.6, mk(wood, 'zelt', 'rockets', ['planks', 0x6a4a34])]], siegelbank: [[0, -7, mk(steel, 'antenne', 'laser')], [0, 7, mk(steel, 'antenne', 'laser')]], freifahrt: [[-23, -1, mk({ floor: ['planks', 0x9a744c], frame: ['paint', 0xb8423a] }, 'zelt', 'rockets', ['paint', 0xd8b040])], [23, 1, mk({ floor: ['planks', 0x9a744c], frame: ['paint', 0x3a6ab8] }, 'zelt', 'rockets', ['paint', 0xd8b040])]],
    ruecklauf: [[9.4, -19, mk(steel, 'antenne', 'rockets')], [-9.4, 19, mk(steel, 'antenne', 'rockets')]], pegelwerk: [[0, -23, mk({ floor: ['tread', 0x8d959a], frame: ['paint', 0xc9962b] }, 'spule', 'lightning')], [0, 23, mk({ floor: ['tread', 0x8d959a], frame: ['paint', 0xc9962b] }, 'spule', 'lightning')]]
  };
  // Fahrzeuge [x, z, Drehung, Art, Farbe, Zusatz]
  const olive = 0x5c6040, sand = 0xa08c62;
  const CARS = {
    wueste: [[-15, -5, 0.5, 'truck', sand, { tarp: ['plaster', 0x8a7a58] }], [15, 5, 3.6, 'truck', sand, { tarp: ['plaster', 0x8a7a58] }], [26.5, 1, 1.9, 'jeep', olive], [-25, 13, 0.3, 'jeep', olive], [25, 13, 2.4, 'jeep', sand], [-1, -29, 0.1, 'truck', olive], [-1, 29, 3.2, 'jeep', sand]],
    insel: [[-5, -3, 0.7, 'jeep', olive], [13, 5, 2.2, 'jeep', olive], [-7, -15, 1.2, 'truck', olive]], meridian: [[-17, -1, 0.8, 'jeep', 0x9aa2a8], [17, -1, 2.3, 'jeep', 0x9aa2a8], [-1, -15, 0.1, 'truck', 0x7a848c], [11, 15, 1.1, 'jeep', 0xb06a32]],
    glutwerk: [[-15, -5, 1.57, 'truck', 0xb0742a], [15, -5, 1.57, 'truck', 0xb0742a], [-17, 15, 0.4, 'van', 0x8a9096]], schneekehre: [[29.4, 0.6, 1.5, 'truck', 0xb8452a], [-30.6, 0.6, 1.5, 'jeep', 0xd0a030]],
    pegelwerk: [[-21, -25, 0.2, 'van', 0x2f6f8c, { neon: 0x35e0ff }], [21, -25, 2.9, 'car', 0xb03a4a], [-23, 25, 0.3, 'car', 0xd8b23a], [23, 25, 3.3, 'van', 0x3a4048, { neon: 0xff3aa0 }]],
    scherbenhof: [[-9, -1, 0.4, 'jeep', olive], [9, 1, 3.5, 'jeep', olive], [0, -17, 1.2, 'car', 0x7a4038], [0, 17, 4.3, 'car', 0x4a5a6a], [-39, -1, 1.4, 'truck', olive], [39, 1, 1.4, 'truck', olive]],
    lichtspiel: [[-17, -1, 0.3, 'car', 0xc22c34], [17, 1, 3.4, 'car', 0x2c5cc2], [-3, 21, 0.2, 'van', 0xd8d4c8], [3, -21, 3.3, 'van', 0xd8d4c8]], siegelbank: [[-19, -5, 1.5, 'van', 0x30363c, { neon: 0xffc040 }], [19, 5, 1.5, 'van', 0x30363c, { neon: 0xffc040 }], [-3, -19, 0.2, 'car', 0x14181c], [3, 19, 3.3, 'car', 0x14181c]],
    freifahrt: [[9, -19, 0.6, 'car', 0xe0a020], [-9, 19, 3.7, 'car', 0x30a0c0], [-11, -19, 2.5, 'van', 0xd05a8a, { neon: 0xffe060 }], [11, 19, 5.6, 'van', 0x60a050, { neon: 0xffe060 }]], ruecklauf: [[-9, -19, 1.57, 'van', 0xb8862a], [9, 19, 1.57, 'van', 0xb8862a]], nachtprobe: [[11, 13, 0.4, 'car', 0x20242c], [-13, 13, 2.7, 'van', 0x5a2a3a, { neon: 0xff5a30 }]],
    wolkenarchiv: [], moonbase: []
  };
  ['wueste', 'glutwerk'].forEach(function (id) { A.define(id, ['paint', 'panel', 'plaster'], function () {}); });
  A.after = function (id, K) {
    (CARS[id] || []).forEach(function (c) { K.vehicle(c[0], c[1], c[2], c[3], c[4], c[5]); });
    (TOWER[id] || []).forEach(function (t) { K.tower(t[0], t[1], t[2]); });
    if (id === 'tiefbecken') { K.console(0, 9.4, -26.6, 'laser', 0, -0.9); K.console(0, 9.4, 26.6, 'laser', 0, 0.9); }
    if (id === 'lichtspiel') { K.deck(0, 0, 1.8, 1.8, 5, ['tread', 0x6a7076], ['paint', 0xb88a2a], { posts: false }); K.console(0, 5, 0, 'lightning', -1.3, 0); }
  };
})();
