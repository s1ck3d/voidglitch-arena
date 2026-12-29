/* ARENA · Hintergrundmusik (window.ArenaMusic). Eigene Kompositionen je Karte, komplett mit WebAudio erzeugt,
   keine fremden Rechte. render() erzeugt ein Stück als Schleife (32 Takte: Aufbau, Thema, volle Besetzung,
   Atempause) und dient nur noch zum Herstellen der Dateien in js/music/. Im Spiel nie aufrufen: Wer das Level
   während des Berechnens verlässt, blockiert den Browser bis zu 30 Sekunden.
   Lautstärke: Optionen → Musik × Gesamtlautstärke ('nullspur-options'). */
(function () {
  'use strict';
  const M = { min: [0, 2, 3, 5, 7, 8, 10], dor: [0, 2, 3, 5, 7, 9, 10], phr: [0, 1, 3, 5, 7, 8, 10], hij: [0, 1, 4, 5, 7, 8, 10], maj: [0, 2, 4, 5, 7, 9, 11], lyd: [0, 2, 4, 6, 7, 9, 11], mix: [0, 2, 4, 5, 7, 9, 10], har: [0, 2, 3, 5, 7, 8, 11] };
  /* Rezept: b = Tempo, r = Grundton (MIDI), s = Skala, c = Akkordstufen je 2 Takte, d = Schlagzeug, ba = Bass,
     ar = Arpeggio, le = Melodieklang, pa = Fläche, a = Atmosphäre, x = Zufallskeim, w = Swing, h = Hall */
  const P = {
    moonbase:     { b: 84,  r: 45, s: 'lyd', c: [0, 1, 5, 4], d: 'puls',   ba: 'sub',   ar: 'sinus',  le: 'glas',    pa: 'weit',  a: 'funk',  x: 11, h: 0.6 },
    glutwerk:     { b: 128, r: 40, s: 'phr', c: [0, 0, 1, 0], d: 'industrie', ba: 'reese', ar: 'saege', le: 'saege',  pa: 'dunkel', a: 'maschine', x: 23, h: 0.25 },
    wueste:       { b: 92,  r: 38, s: 'hij', c: [0, 1, 0, 6], d: 'trommel', ba: 'sub',  ar: '',       le: 'saite',   pa: 'bordun', a: 'wind',  x: 5,  h: 0.4 },
    insel:        { b: 100, r: 43, s: 'dor', c: [0, 3, 0, 4], d: 'dschungel', ba: 'zupf', ar: 'marimba', le: 'floete', pa: 'warm', a: 'wellen', x: 8, h: 0.35 },
    nachtprobe:   { b: 112, r: 42, s: 'min', c: [0, 5, 2, 6], d: 'synth',  ba: 'achtel', ar: 'saege', le: 'synth',   pa: 'warm',  a: 'regen', x: 31, h: 0.35 },
    wolkenarchiv: { b: 76,  r: 48, s: 'maj', c: [0, 4, 5, 3], d: 'weich',  ba: 'sub',   ar: 'glas',   le: 'klavier', pa: 'weit',  a: 'wind',  x: 14, h: 0.65 },
    pulsader:     { b: 134, r: 41, s: 'phr', c: [0, 0, 5, 1], d: 'herz',   ba: 'saeure', ar: '',      le: 'glas',    pa: 'dunkel', a: 'maschine', x: 47, h: 0.3 },
    faltbuch:     { b: 96,  r: 50, s: 'dor', c: [0, 3, 6, 4], d: 'besen',  ba: 'zupf',  ar: 'saite',  le: 'spieluhr', pa: 'warm', a: '',      x: 19, w: 0.16, h: 0.35 },
    tiefbecken:   { b: 88,  r: 44, s: 'lyd', c: [0, 1, 0, 5], d: 'puls',   ba: 'sub',   ar: 'marimba', le: 'sinus',  pa: 'weit',  a: 'wellen', x: 27, h: 0.7 },
    lichtspiel:   { b: 104, r: 45, s: 'har', c: [0, 3, 4, 0], d: 'besen',  ba: 'gang',  ar: '',       le: 'orgel',   pa: 'dunkel', a: 'knistern', x: 33, w: 0.2, h: 0.3 },
    scherbenhof:  { b: 80,  r: 38, s: 'min', c: [0, 5, 3, 4], d: 'krieg',  ba: 'reese', ar: '',       le: 'streicher', pa: 'dunkel', a: 'wind', x: 41, h: 0.5 },
    klanggarten:  { b: 90,  r: 46, s: 'mix', c: [0, 6, 3, 0], d: 'weich',  ba: 'zupf',  ar: 'glas',   le: 'floete',  pa: 'weit',  a: 'wellen', x: 52, h: 0.6 },
    schneekehre:  { b: 94,  r: 40, s: 'min', c: [0, 2, 5, 6], d: 'trommel', ba: 'sub',  ar: 'spieluhr', le: 'streicher', pa: 'weit', a: 'wind', x: 63, h: 0.55 },
    siegelbank:   { b: 116, r: 43, s: 'har', c: [0, 0, 3, 4], d: 'ticken', ba: 'gang',  ar: 'zupf',   le: 'klavier', pa: 'dunkel', a: '',     x: 71, h: 0.35 },
    meridian:     { b: 86,  r: 41, s: 'min', c: [0, 0, 5, 4], d: 'krieg',  ba: 'sub',   ar: '',       le: 'horn',    pa: 'bordun', a: 'funk',  x: 83, h: 0.45 },
    freifahrt:    { b: 120, r: 48, s: 'mix', c: [0, 3, 6, 4], d: 'synth',  ba: 'achtel', ar: 'spieluhr', le: 'orgel', pa: 'warm', a: '',      x: 91, h: 0.3 },
    ruecklauf:    { b: 122, r: 45, s: 'dor', c: [0, 6, 3, 0], d: 'haus',   ba: 'achtel', ar: 'zupf',  le: 'synth',   pa: 'warm',  a: 'maschine', x: 104, h: 0.3 },
    pegelwerk:    { b: 108, r: 39, s: 'dor', c: [0, 5, 3, 6], d: 'industrie', ba: 'reese', ar: 'sinus', le: 'saege', pa: 'dunkel', a: 'wellen', x: 117, h: 0.4 },
    arena:        { b: 126, r: 42, s: 'min', c: [0, 5, 6, 4], d: 'haus',   ba: 'saeure', ar: 'saege', le: 'synth',   pa: 'warm',  a: '',      x: 128, h: 0.3 }
  };
  const D = { // 16tel je Takt: k Bassdrum, s Snare, h Hi-Hat, t Trommel, o offene Hi-Hat / Metall
    puls:      { k: 'x.........x.....', s: '................', h: '....x.......x...', t: '................', o: '' },
    industrie: { k: 'x...x...x...x.x.', s: '....x.......x...', h: 'x.xxx.xxx.xxx.xx', t: '......x...x.....', o: '..x.......x.....' },
    trommel:   { k: 'x.....x...x.....', s: '................', h: 'x.x.x.x.x.x.x.x.', t: 'x..x..x.x..x.xx.', o: '' },
    dschungel: { k: 'x...x...x...x...', s: '............x...', h: 'x.xxx.xxx.xxx.xx', t: '..x..x.x..x..xx.', o: '' },
    synth:     { k: 'x...x...x...x...', s: '....x.......x...', h: '..x...x...x...x.', t: '..............xx', o: '......x.......x.' },
    weich:     { k: 'x.........x.....', s: '........x.......', h: '..x...x...x...x.', t: '', o: '' },
    herz:      { k: 'x.x.....x.x.....', s: '....x.......x...', h: 'xxxxxxxxxxxxxxxx', t: '......x.......x.', o: '' },
    besen:     { k: 'x.......x.x.....', s: '....x.......x..x', h: 'x...x.x.x...x.x.', t: '', o: '' },
    krieg:     { k: 'x.......x.......', s: '....x.xx....xxxx', h: '', t: 'x..x..x.x..x..x.', o: '' },
    ticken:    { k: 'x.......x.......', s: '............x...', h: 'x.x.x.x.x.x.x.x.', t: '..........x...x.', o: '' },
    haus:      { k: 'x...x...x...x...', s: '....x.......x...', h: '..x...x...x...x.', t: '', o: '..x...x...x...x.' }
  };
  const BARS = 32;

  function render(id, rate) {
    const p = P[id], sp = 60 / p.b / 4, bar = sp * 16, len = bar * BARS, tail = 5, SR = rate || 44100, O = window.OfflineAudioContext || window.webkitOfflineAudioContext;
    const c = new O(2, Math.ceil((len + tail) * SR), SR); let seed = p.x * 7919 + 13; const rnd = function () { seed = seed * 16807 % 2147483647; return seed / 2147483647; };
    const hz = function (n) { return 440 * Math.pow(2, (n - 69) / 12); }, sc = M[p.s], deg = function (d, o) { const k = Math.floor(d / 7); return p.r + (o || 0) * 12 + k * 12 + sc[((d % 7) + 7) % 7]; };
    // Mischpult
    const mix = c.createGain(), comp = c.createDynamicsCompressor(); comp.threshold.value = -14; comp.ratio.value = 3; comp.attack.value = 0.01; comp.release.value = 0.2; mix.connect(comp); comp.connect(c.destination);
    const duck = c.createGain(); duck.connect(mix); const rev = c.createGain(), cv = c.createConvolver(), n = Math.floor(SR * 3.2), ir = c.createBuffer(2, n, SR); for (let ch = 0; ch < 2; ch++) { const d = ir.getChannelData(ch); let lp = 0; for (let i = 0; i < n; i++) { const t = i / n; lp += (0.6 - 0.5 * t) * ((rnd() * 2 - 1) - lp); d[i] = lp * Math.pow(1 - t, 2.6) * Math.min(1, i / 500); } } cv.buffer = ir; rev.gain.value = p.h * 1.1; rev.connect(cv); cv.connect(duck);
    const dl = c.createDelay(2), df = c.createGain(), dt = c.createBiquadFilter(), dp = c.createStereoPanner(); dl.delayTime.value = sp * 3; df.gain.value = 0.38; dt.type = 'lowpass'; dt.frequency.value = 2600; dp.pan.value = 0.35; dl.connect(dt); dt.connect(df); df.connect(dl); dt.connect(dp); dp.connect(duck); dp.connect(rev);
    const nb = c.createBuffer(1, SR * 2, SR), nd = nb.getChannelData(0); for (let i = 0; i < nd.length; i++) nd[i] = rnd() * 2 - 1;
    const out = function (vol, pan, r, e, dest) { const g = c.createGain(), q = c.createStereoPanner(); g.gain.value = vol; q.pan.value = pan || 0; g.connect(q); q.connect(dest || duck); if (r) { const s = c.createGain(); s.gain.value = r; q.connect(s); s.connect(rev); } if (e) { const s = c.createGain(); s.gain.value = e; q.connect(s); s.connect(dl); } return g; };
    const env = function (g, t, a, v, d, s, l, r) { g.setValueAtTime(0, t); g.linearRampToValueAtTime(v, t + a); g.setTargetAtTime(v * s, t + a, d / 3); g.setTargetAtTime(0, t + Math.max(a, l), r / 4); };
    const osc = function (type, f, t, e, dest, det) { const o = c.createOscillator(); o.type = type; o.frequency.value = f; if (det) o.detune.value = det; o.connect(dest); o.start(t); o.stop(e); return o; };
    const flt = function (type, f, q, dest) { const b = c.createBiquadFilter(); b.type = type; b.frequency.value = f; b.Q.value = q; b.connect(dest); return b; };
    const noise = function (t, e, dest, rate) { const s = c.createBufferSource(); s.buffer = nb; s.loop = true; s.playbackRate.value = rate || 1; s.connect(dest); s.start(t, rnd()); s.stop(e); return s; };
    const fm = function (t, f, ratio, idx, dec, e, dest) { const m = c.createOscillator(), g = c.createGain(), o = c.createOscillator(); m.frequency.value = f * ratio; g.gain.setValueAtTime(f * idx, t); g.gain.exponentialRampToValueAtTime(f * 0.01, t + dec); m.connect(g); g.connect(o.frequency); o.frequency.value = f; o.connect(dest); m.start(t); o.start(t); m.stop(e); o.stop(e); };
    // gezupfte Saite (Karplus-Strong), je Tonhöhe einmal berechnet
    const strings = {}; const pluck = function (f, bright) { const k = Math.round(f) + '/' + bright; if (strings[k]) return strings[k]; const L = Math.floor(SR * 2.2), b = c.createBuffer(1, L, SR), d = b.getChannelData(0), N = Math.max(2, Math.round(SR / f)); let lp = 0; for (let i = 0; i < N; i++) { lp += bright * ((rnd() * 2 - 1) - lp); d[i] = lp; } for (let i = N; i < L; i++) d[i] = (d[i - N] + d[i - N + 1 > 0 ? i - N + 1 : 0]) * 0.4985; let m = 0; for (let i = 0; i < L; i++) m = Math.max(m, Math.abs(d[i])); for (let i = 0; i < L; i++) d[i] /= m; return (strings[k] = b); };
    // Stimmen: play(name, Zeit, MIDI, Dauer, Lautstärke, Ziel)
    const V = {
      sinus: function (t, f, l, v, o) { const g = c.createGain(); g.connect(o); env(g.gain, t, 0.02, v, 0.5, 0.35, l, 0.8); osc('sine', f, t, t + l + 1, g); osc('sine', f * 2, t, t + l + 1, flt('lowpass', 900, 0.5, g)).detune.value = 4; },
      glas: function (t, f, l, v, o) { const g = c.createGain(); g.connect(o); env(g.gain, t, 0.004, v * 0.8, 1.3, 0.02, l, 1.4); fm(t, f, 3.51, 1.6, 0.9, t + l + 1.8, g); },
      klavier: function (t, f, l, v, o) { const q = flt('lowpass', 3200, 0.3, o), g = c.createGain(); g.connect(q); q.frequency.setValueAtTime(4200, t); q.frequency.exponentialRampToValueAtTime(900, t + 1.4); env(g.gain, t, 0.005, v, 1.5, 0.08, l, 0.6); [1, 2, 3, 4.01].forEach(function (k, i) { const h = c.createGain(); h.gain.value = [0.8, 0.35, 0.16, 0.08][i]; h.connect(g); osc(i ? 'sine' : 'triangle', f * k, t, t + l + 1, h, i * 1.5); }); },
      spieluhr: function (t, f, l, v, o) { const g = c.createGain(); g.connect(o); env(g.gain, t, 0.002, v * 0.7, 0.9, 0.01, l, 0.9); fm(t, f * 2, 2.76, 0.9, 0.25, t + l + 1.2, g); osc('sine', f * 2, t, t + l + 1.2, g); },
      marimba: function (t, f, l, v, o) { const g = c.createGain(); g.connect(o); env(g.gain, t, 0.003, v, 0.28, 0.01, l, 0.3); osc('sine', f, t, t + 0.9, g); const h = c.createGain(); h.connect(o); env(h.gain, t, 0.002, v * 0.35, 0.07, 0, 0.05, 0.1); osc('sine', f * 3.93, t, t + 0.4, h); },
      saite: function (t, f, l, v, o) { const s = c.createBufferSource(), g = c.createGain(); s.buffer = pluck(f, 0.55); s.connect(g); g.connect(flt('highpass', 120, 0.5, o)); g.gain.setValueAtTime(v * 1.3, t); g.gain.setTargetAtTime(0, t + l + 0.5, 0.25); s.start(t); s.stop(t + 2.1); },
      zupf: function (t, f, l, v, o) { const q = flt('lowpass', 800, 5, o), g = c.createGain(); g.connect(q); q.frequency.setValueAtTime(3600, t); q.frequency.exponentialRampToValueAtTime(420, t + 0.16); env(g.gain, t, 0.003, v, 0.18, 0.05, l * 0.6, 0.15); osc('sawtooth', f, t, t + l + 0.4, g); osc('square', f, t, t + l + 0.4, g, 7); },
      saege: function (t, f, l, v, o) { const q = flt('lowpass', 1500, 3, o), g = c.createGain(); g.connect(q); q.frequency.setValueAtTime(700, t); q.frequency.linearRampToValueAtTime(2600, t + 0.05); q.frequency.exponentialRampToValueAtTime(800, t + 0.3); env(g.gain, t, 0.008, v * 0.6, 0.3, 0.5, l, 0.2); [-9, 0, 9].forEach(function (d) { osc('sawtooth', f, t, t + l + 0.4, g, d); }); },
      synth: function (t, f, l, v, o) { const q = flt('lowpass', 2300, 1.5, o), g = c.createGain(); g.connect(q); env(g.gain, t, 0.03, v * 0.55, 0.4, 0.7, l, 0.35); const w = osc('sine', 5.2, t, t + l + 0.6, c.createGain()); const wg = c.createGain(); wg.gain.setValueAtTime(0, t); wg.gain.linearRampToValueAtTime(9, t + 0.5); w.disconnect(); w.connect(wg); [-7, 7].forEach(function (d) { wg.connect(osc('sawtooth', f, t, t + l + 0.6, g, d).detune); }); osc('square', f / 2, t, t + l + 0.6, g); },
      orgel: function (t, f, l, v, o) { const g = c.createGain(); g.connect(o); env(g.gain, t, 0.015, v * 0.5, 0.1, 0.9, l, 0.12); const w = c.createGain(); w.gain.value = 6; osc('sine', 6.4, t, t + l + 0.3, w); [[0.5, 0.5], [1, 0.8], [1.5, 0.3], [2, 0.5], [4, 0.25]].forEach(function (k) { const h = c.createGain(); h.gain.value = k[1]; h.connect(g); w.connect(osc('sine', f * k[0], t, t + l + 0.3, h).detune); }); },
      floete: function (t, f, l, v, o) { const g = c.createGain(); g.connect(o); env(g.gain, t, 0.07, v * 0.9, 0.3, 0.75, l, 0.25); const w = c.createGain(); w.gain.setValueAtTime(0, t); w.gain.linearRampToValueAtTime(14, t + 0.6); osc('sine', 4.8, t, t + l + 0.5, w); w.connect(osc('sine', f * 2, t, t + l + 0.5, g).detune); const h = c.createGain(); h.gain.value = 0.2; h.connect(g); osc('triangle', f * 4, t, t + l + 0.5, h); const a = c.createGain(); a.gain.value = 0.22; a.connect(g); noise(t, t + l + 0.4, flt('bandpass', f * 2, 6, a)); },
      streicher: function (t, f, l, v, o) { const q = flt('lowpass', 1900, 0.6, o), g = c.createGain(); g.connect(q); env(g.gain, t, 0.22, v * 0.5, 0.5, 0.85, l, 0.6); const w = c.createGain(); w.gain.value = 7; osc('sine', 5.4, t, t + l + 0.9, w); [-11, -3, 5, 12].forEach(function (d) { w.connect(osc('sawtooth', f, t, t + l + 0.9, g, d).detune); }); },
      horn: function (t, f, l, v, o) { const q = flt('lowpass', 500, 1, o), g = c.createGain(); g.connect(q); q.frequency.setValueAtTime(300, t); q.frequency.linearRampToValueAtTime(1300, t + 0.18); q.frequency.setTargetAtTime(700, t + 0.2, 0.3); env(g.gain, t, 0.09, v * 0.75, 0.4, 0.75, l, 0.35); [-5, 4].forEach(function (d) { osc('sawtooth', f, t, t + l + 0.6, g, d); }); }
    };
    const drum = {
      k: function (t, v) { const o = out(v, 0, 0.04, 0, mix), g = c.createGain(); g.connect(o); g.gain.setValueAtTime(1, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.34); const s = c.createOscillator(); s.frequency.setValueAtTime(150, t); s.frequency.exponentialRampToValueAtTime(44, t + 0.09); s.connect(g); s.start(t); s.stop(t + 0.36); const q = c.createGain(); q.connect(o); q.gain.setValueAtTime(0.25, t); q.gain.exponentialRampToValueAtTime(0.001, t + 0.012); noise(t, t + 0.02, q);
        duck.gain.setValueAtTime(duckTo, t); duck.gain.linearRampToValueAtTime(1, t + sp * 3.2); },
      s: function (t, v) { const o = out(v, 0.05, 0.3, 0, mix), g = c.createGain(); g.connect(flt('highpass', 900, 0.4, o)); g.gain.setValueAtTime(0.8, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.2); noise(t, t + 0.22, g); const h = c.createGain(); h.connect(o); h.gain.setValueAtTime(0.5, t); h.gain.exponentialRampToValueAtTime(0.001, t + 0.1); osc('triangle', 190, t, t + 0.12, h); },
      h: function (t, v) { const o = out(v, 0.22, 0.05, 0, mix), g = c.createGain(); g.connect(flt('highpass', 7500, 0.6, o)); g.gain.setValueAtTime(0.5, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.05); noise(t, t + 0.06, g); },
      o: function (t, v) { const o = out(v, -0.25, 0.15, 0, mix), g = c.createGain(); g.connect(flt('bandpass', 8800, 0.9, o)); g.gain.setValueAtTime(0.6, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.22); noise(t, t + 0.24, g); },
      t: function (t, v, i) { const f = [92, 118, 74, 140][i % 4], o = out(v, (i % 3 - 1) * 0.4, 0.35, 0, mix), g = c.createGain(); g.connect(o); g.gain.setValueAtTime(0.9, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.4); const s = c.createOscillator(); s.frequency.setValueAtTime(f * 1.6, t); s.frequency.exponentialRampToValueAtTime(f, t + 0.05); s.connect(g); s.start(t); s.stop(t + 0.42); const q = c.createGain(); q.connect(o); q.gain.setValueAtTime(0.18, t); q.gain.exponentialRampToValueAtTime(0.001, t + 0.04); noise(t, t + 0.05, flt('lowpass', 2400, 0.5, q)); }
    };
    const duckTo = /haus|synth|industrie|herz/.test(p.d) ? 0.45 : 0.8, drs = D[p.d], swing = function (i) { return i % 2 ? (p.w || 0) * sp : 0; };
    // Aufbau: Abschnitt 0 ruhig, 1 Thema, 2 voll, 3 Atempause
    const chord = function (b) { return p.c[Math.floor(b / 2) % p.c.length]; };
    const pad = out(/bordun|dunkel/.test(p.pa) ? 0.11 : 0.085, 0, 0.55, 0), padF = flt('lowpass', 900, 0.8, pad); for (let s = 0; s < 4; s++) { const t = s * 8 * bar, f = { weit: 1500, warm: 1200, dunkel: 620, bordun: 520 }[p.pa]; padF.frequency.setValueAtTime(f * 0.7, t); padF.frequency.linearRampToValueAtTime(f * (s === 2 ? 1.7 : 1.15), t + 8 * bar - 0.01); }
    for (let b = 0; b < BARS; b += 2) { const d = chord(b), t = b * bar, l = bar * 2; const notes = p.pa === 'bordun' ? [deg(0, -1), deg(4, -1), deg(0, 0), deg(d, 0)] : p.pa === 'weit' ? [deg(d, 0), deg(d + 4, 0), deg(d + 2, 1), deg(d + 6, 1), deg(d + 8, 1)] : [deg(d, 0), deg(d + 2, 0), deg(d + 4, 0), deg(d, 1)]; notes.forEach(function (m) { [-8, 6].forEach(function (x, i) { const g = c.createGain(), q = c.createStereoPanner(); q.pan.value = i ? 0.55 : -0.55; g.connect(q); q.connect(padF); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.5, t + 0.9); g.gain.setValueAtTime(0.5, t + l - 0.2); g.gain.linearRampToValueAtTime(0, t + l + 1.1); osc(p.pa === 'weit' && i ? 'triangle' : 'sawtooth', hz(m), t, t + l + 1.2, g, x + (rnd() - 0.5) * 5); }); }); }
    // Bass
    const bo = out(0.3, 0, 0.03, 0), sub = out(0.34, 0, 0, 0); const bass = function (t, m, l, v) { const f = hz(m), g = c.createGain();
      if (p.ba === 'sub') { g.connect(sub); env(g.gain, t, 0.03, v, 0.4, 0.8, l, 0.2); osc('sine', f, t, t + l + 0.3, g); const h = c.createGain(); h.gain.value = 0.18; h.connect(g); osc('triangle', f * 2, t, t + l + 0.3, h); return; }
      const q = flt('lowpass', 500, p.ba === 'saeure' ? 13 : 2, bo); g.connect(q); if (p.ba === 'reese') { q.frequency.setValueAtTime(260, t); q.frequency.linearRampToValueAtTime(760, t + l * 0.6); q.frequency.linearRampToValueAtTime(300, t + l); env(g.gain, t, 0.02, v * 0.7, 0.3, 0.9, l, 0.1); [-14, 13].forEach(function (d) { osc('sawtooth', f, t, t + l + 0.2, g, d); }); } else { const hi = p.ba === 'saeure' ? 900 + rnd() * 1700 : p.ba === 'gang' ? 700 : 1300; q.frequency.setValueAtTime(hi, t); q.frequency.exponentialRampToValueAtTime(190, t + 0.18); env(g.gain, t, 0.004, v * 0.8, 0.25, 0.35, l, 0.06); osc(p.ba === 'gang' ? 'triangle' : 'sawtooth', f, t, t + l + 0.2, g); } const s2 = c.createGain(); s2.connect(sub); env(s2.gain, t, 0.006, v * 0.5, 0.3, 0.6, l, 0.08); osc('sine', f, t, t + l + 0.2, s2); };
    const low = function (d) { let m = deg(d, 0); while (m > 43) m -= 12; while (m < 31) m += 12; return m; }; const acid = []; for (let i = 0; i < 16; i++) acid.push([rnd() < 0.7, [0, 0, 0, 12, 7, 10][Math.floor(rnd() * 6)]]);
    for (let b = 0; b < BARS; b++) { const S = Math.floor(b / 8), d = chord(b), m = low(d), t = b * bar; if (S === 0 && b < 4 && p.ba !== 'sub') continue; const v = S === 3 ? 0.7 : 1;
      if (p.ba === 'sub' || S === 3) { if (b % 2 === 0) bass(t, m, bar * 1.9, v); } else if (p.ba === 'reese') { bass(t, m, bar * 0.62, v); bass(t + sp * 10, m, sp * 2.6, v); bass(t + sp * 13, m + (b % 4 === 3 ? 3 : 0), sp * 2.6, v); } else if (p.ba === 'achtel') { for (let i = 0; i < 16; i += 2) bass(t + i * sp, m + (i % 8 === 6 ? 12 : 0), sp * 1.5, i % 4 ? 0.8 : 1); } else if (p.ba === 'saeure') { for (let i = 0; i < 16; i++) if (acid[i][0]) bass(t + i * sp, m + acid[i][1], sp * 0.8, 0.85); } else if (p.ba === 'gang') { [0, 2, 4, 5].forEach(function (k, i) { bass(t + i * 4 * sp, low(d + (b % 2 ? [4, 2, 1, -1][i] : k)), sp * 3.2, 0.95); }); } else { [0, 3, 6, 10, 12].forEach(function (i, k) { bass(t + i * sp, m + [0, 0, 7, 12, 7][k], sp * 2, k ? 0.75 : 1); }); } }
    // Arpeggio
    if (p.ar) { const ao = out(0.12, -0.25, 0.35, 0.45), pat = []; for (let i = 0; i < 16; i++) pat.push([0, 2, 4, 7, 9, 4, 2, 7][Math.floor(rnd() * 8)]); const step = /glas|spieluhr|sinus/.test(p.ar) ? 2 : 1, oc = /spieluhr/.test(p.ar) ? 1 : 2; for (let b = 4; b < BARS; b++) { const S = Math.floor(b / 8); for (let i = 0; i < 16; i += step) { if (S === 3 && i % 4) continue; if (rnd() < 0.12) continue; let m = deg(chord(b) + pat[(i + (b % 2) * 3) % 16], oc - (p.r > 46 ? 1 : 0)); V[p.ar](b * bar + i * sp + swing(i), hz(m), sp * step * 0.9, (i % 4 ? 0.62 : 1) * (S === 0 ? 0.6 : 1), ao); } } }
    // Melodie: zweitaktiges Motiv, Antwort und Variation
    const lo = out(0.17, 0.12, 0.45, 0.3), RH = [[0, 6, 8, 14, 16, 22, 24], [0, 4, 6, 12, 16, 20, 28], [0, 8, 12, 16, 24], [0, 3, 6, 12, 16, 19, 22, 28]], rh = RH[p.x % 4], mot = [2 + Math.floor(rnd() * 3)]; for (let i = 1; i < rh.length; i++) mot.push(Math.max(-1, Math.min(9, mot[i - 1] + [-2, -1, -1, 1, 1, 2, 3][Math.floor(rnd() * 7)])));
    const loc = /floete|spieluhr|glas/.test(p.le) ? 1 : /horn|streicher|saite/.test(p.le) ? (p.r > 42 ? 1 : 2) : 2;
    [8, 10, 12, 14, 16, 18, 20, 22, 26, 30].forEach(function (b, bi) { const va = bi % 4, d = chord(b); rh.forEach(function (st, i) { if (va === 1 && i >= rh.length - 2) return; if (b > 24 && i > 2) return; let k = mot[i] + (va === 3 && i > rh.length / 2 ? 2 : 0); if (st % 8 === 0) k = [0, 2, 4, 7, 9].reduce(function (a, x) { return Math.abs(x - k) < Math.abs(a - k) ? x : a; }, 0); const nx = (i + 1 < rh.length ? rh[i + 1] : 32) - st; V[p.le](b * bar + st * sp + swing(st), hz(deg(d + k, loc - (p.r > 46 ? 1 : 0))), Math.min(nx, 7) * sp * 0.95, st % 8 ? 0.75 : 1, lo); }); });
    // Schlagzeug
    for (let b = 0; b < BARS; b++) { const S = Math.floor(b / 8); if (S === 0 && b < 2) continue; for (let i = 0; i < 16; i++) { const t = b * bar + i * sp + swing(i), hu = 0.85 + rnd() * 0.3, fill = b % 8 === 7 && i >= 10; const on = function (r) { return r && r[i] === 'x'; };
      if (on(drs.k) && (S || b >= 4) && !(S === 3 && i)) drum.k(t, 0.62); if (S === 3 && b < 30) { if (on(drs.h) && i % 4 === 0) drum.h(t, 0.12); continue; } if (on(drs.s) && S) drum.s(t, 0.22 * hu * (p.d === 'krieg' && i % 4 ? 0.5 : 1)); if (on(drs.h)) drum.h(t, (i % 4 ? 0.13 : 0.2) * hu); if (on(drs.o) && S === 2) drum.o(t, 0.13 * hu); if ((on(drs.t) && (S || /trommel|krieg/.test(p.d))) || (fill && S && i % 2 === 0)) drum.t(t, 0.34 * hu, i + b); } }
    // Atmosphäre
    if (p.a) { const ao = out(0.05, 0, 0.3, 0), a = c.createGain(); a.connect(ao); const lfo = function (f, d, target, ba) { target.setValueAtTime(ba, 0); const N = Math.ceil(len + tail); for (let i = 1; i <= N; i++) target.linearRampToValueAtTime(ba + d * Math.sin(i / len * 2 * Math.PI * Math.round(f * len)), i); };
      if (p.a === 'wind' || p.a === 'wellen' || p.a === 'regen') { const q = flt(p.a === 'regen' ? 'highpass' : 'bandpass', 500, 0.8, a); lfo(p.a === 'wellen' ? 0.12 : 0.05, p.a === 'regen' ? 300 : 260, q.frequency, p.a === 'regen' ? 3000 : p.a === 'wellen' ? 650 : 420); lfo(p.a === 'wellen' ? 0.12 : 0.07, 0.4, a.gain, 0.6); noise(0, len + tail, q, 0.6); }
      if (p.a === 'maschine') { const q = flt('lowpass', 180, 3, a); a.gain.value = 1.2; osc('sawtooth', hz(p.r - 12), 0, len + tail, q); osc('sawtooth', hz(p.r - 12), 0, len + tail, q, 9); }
      if (p.a === 'funk') { for (let i = 0; i < 9; i++) { const t = rnd() * (len - 2), g = c.createGain(); g.connect(a); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.7, t + 0.05); g.gain.setValueAtTime(0.7, t + 0.6 + rnd()); g.gain.linearRampToValueAtTime(0, t + 1.7); noise(t, t + 1.8, flt('bandpass', 1700, 5, g)); if (rnd() < 0.6) osc('sine', 1180 + rnd() * 500, t + 0.2, t + 0.32, g); } }
      if (p.a === 'knistern') { for (let i = 0; i < 260; i++) { const t = rnd() * len, g = c.createGain(); g.connect(a); g.gain.setValueAtTime(0.4 + rnd(), t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.012); noise(t, t + 0.015, g); } } }
    return c.startRendering().then(function (b) {
      // Nachklang an den Anfang legen (nahtlose Schleife) und auf gleiche Lautheit bringen
      const L = Math.floor(len * SR), r = c.createBuffer(2, L, SR); let e = 0, pk = 0; for (let ch = 0; ch < 2; ch++) { const s = b.getChannelData(ch), d = r.getChannelData(ch); d.set(s.subarray(0, L)); for (let i = L; i < s.length; i++) d[i - L] += s[i]; for (let i = 0; i < L; i += 7) { e += d[i] * d[i]; pk = Math.max(pk, Math.abs(d[i])); } } const rms = Math.sqrt(e / (2 * L / 7)), k = Math.min(0.115 / rms, 0.96 / pk); for (let ch = 0; ch < 2; ch++) { const d = r.getChannelData(ch); for (let i = 0; i < L; i++) d[i] *= k; } return r;
    });
  }

  let cur = '', src = null, gain = null, ctx = null, lowT = 0;
  function level() { let o = {}; try { o = JSON.parse(localStorage.getItem('nullspur-options') || '{}') || {}; } catch (_) { /* privater Modus */ } const m = o.optMusic === undefined ? 50 : +o.optMusic, v = o.optVolume === undefined ? 80 : +o.optVolume; const S = window.GC && GC.Sound; return S && S.isMuted && S.isMuted() ? 0 : Math.pow(m / 100, 1.4) * (v / 100) * 1.15 * (performance.now() < lowT ? 0.35 : 1); }
  // Fertige Stücke liegen in js/music/<Karte>.js (MP3, Base64). Vor und hinter der Schleife steht je LEAD
  // Sekunden ihr eigenes Ende bzw. ihr Anfang, damit sie trotz MP3-Vorlauf nahtlos läuft.
  const LEAD = 0.25, DIR = document.currentScript.src.replace(/[^/]*$/, 'music/');
  function load(id) {
    return new Promise(function (ok, no) {
      const s = document.createElement('script'); s.async = true; s.src = DIR + id + '.js';
      s.onload = function () { const d = window.ARENA_MUSIC; s.remove(); delete window.ARENA_MUSIC; if (d) ok(d); else no(new Error('leer: ' + id)); };
      s.onerror = function () { s.remove(); no(new Error('fehlt: ' + id)); }; document.head.appendChild(s);
    });
  }
  function play(id) {
    if (!P[id] || cur === id) return; stop(); cur = id;
    load(id).then(function (d) {
      const iv = setInterval(function () {
        if (cur !== id) { clearInterval(iv); return; }
        const S = window.GC && GC.Sound, io = S && S.io ? S.io() : null; if (!io || io.ctx.state !== 'running') return;
        clearInterval(iv); const raw = atob(d.mp3), u = new Uint8Array(raw.length); for (let i = 0; i < u.length; i++) u[i] = raw.charCodeAt(i); d.mp3 = '';
        io.ctx.decodeAudioData(u.buffer, function (b) {
          if (cur !== id) return; ctx = io.ctx; gain = ctx.createGain(); gain.gain.value = 0; gain.connect(ctx.destination);
          src = ctx.createBufferSource(); src.buffer = b; src.loop = true; src.loopStart = LEAD / 2; src.loopEnd = LEAD / 2 + d.len; src.connect(gain); src.start(0, LEAD);
        }, function (e) { console.warn('[Musik]', id, e); });
      }, 300);
    }).catch(function (e) { console.warn('[Musik]', e.message); });
  }
  function stop() { cur = ''; if (src) { try { src.stop(); src.disconnect(); gain.disconnect(); } catch (_) { /* egal */ } src = null; } }
  setInterval(function () { if (src && ctx) gain.gain.setTargetAtTime(document.hidden ? 0 : level(), ctx.currentTime, 0.35); }, 250);
  window.ArenaMusic = { play: play, stop: stop, render: render, duck: function (ms) { lowT = performance.now() + ms; }, get current() { return src ? cur : ''; }, ids: Object.keys(P) };
})();
