/* ARENA · Waffenklang (window.ArenaCombatSound): geschichtete Schüsse, Einschläge, Nachladen.
   Reine WebAudio-Synthese über den Kontext von GC.Sound (Models/js/effects.js), keine Dateien.
   Jeder Schuss besteht aus Knall (Transient), Körper, Bass und Nachhall. */
(function () {
  'use strict';
  let c = null, out = null, dry = null, wet = null, noise = null, crush = null;

  function ready() {
    const S = window.GC && GC.Sound; const io = S && S.io ? S.io() : null; if (!io || S.isMuted()) return false;
    if (c === io.ctx) return c.state === 'running';
    c = io.ctx; out = c.createDynamicsCompressor(); out.threshold.value = -16; out.ratio.value = 5; out.attack.value = 0.002; out.release.value = 0.16; out.connect(io.out);
    dry = c.createGain(); dry.connect(out); wet = c.createGain(); wet.gain.value = 0.5;
    const n = Math.floor(c.sampleRate * 1.9), ir = c.createBuffer(2, n, c.sampleRate);
    for (let ch = 0; ch < 2; ch++) { const d = ir.getChannelData(ch); let lp = 0; for (let i = 0; i < n; i++) { const t = i / n; const e = Math.pow(1 - t, 3.2) * (i < 900 ? 0.25 : 1); const k = 0.55 - 0.47 * t; lp += k * ((Math.random() * 2 - 1) - lp); d[i] = lp * e; } }
    // einzelne frühe Echos wie von Hauswänden
    [0.046, 0.083, 0.137, 0.21].forEach(function (t, i) { for (let ch = 0; ch < 2; ch++) { const d = ir.getChannelData(ch), s = Math.floor((t + ch * 0.007) * c.sampleRate); for (let k = 0; k < 260; k++) d[s + k] += (Math.random() * 2 - 1) * (1 - k / 260) * (0.8 - i * 0.15); } });
    const cv = c.createConvolver(); cv.buffer = ir; wet.connect(cv); cv.connect(out);
    noise = c.createBuffer(1, c.sampleRate, c.sampleRate); const nd = noise.getChannelData(0); for (let i = 0; i < nd.length; i++) nd[i] = Math.random() * 2 - 1;
    crush = new Float32Array(257); for (let i = 0; i < 257; i++) { const x = i / 128 - 1; crush[i] = Math.tanh(x * 3.2); }
    return c.state === 'running';
  }

  // Ausgang eines Klangs: Lautstärke, Richtung, Entfernungsdämpfung, Hallanteil
  function bus(vol, pan, dist, send, drive) {
    const g = c.createGain(); g.gain.value = vol; let n = g;
    if (drive) { const w = c.createWaveShaper(); w.curve = crush; n.connect(w); n = w; }
    if (dist > 6) { const f = c.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = Math.max(700, 15000 * Math.exp(-dist / 28)); n.connect(f); n = f; }
    if (c.createStereoPanner && pan) { const p = c.createStereoPanner(); p.pan.value = Math.max(-0.85, Math.min(0.85, pan)); n.connect(p); n = p; }
    n.connect(dry); const s = c.createGain(); s.gain.value = send; n.connect(s); s.connect(wet);
    setTimeout(function () { try { g.disconnect(); n.disconnect(); s.disconnect(); } catch (_) { /* egal */ } }, 2600);
    return g;
  }
  function env(p, t, a, peak, d) { p.setValueAtTime(0.0001, t); p.linearRampToValueAtTime(peak, t + a); p.exponentialRampToValueAtTime(0.0001, t + a + d); }
  function nz(b, t, type, f0, f1, q, peak, a, d) {
    const s = c.createBufferSource(); s.buffer = noise; s.loop = true; s.playbackRate.value = 0.9 + Math.random() * 0.2; const f = c.createBiquadFilter(); f.type = type; f.Q.value = q; f.frequency.setValueAtTime(f0, t); f.frequency.exponentialRampToValueAtTime(Math.max(30, f1), t + a + d);
    const g = c.createGain(); env(g.gain, t, a, peak, d); s.connect(f); f.connect(g); g.connect(b); s.start(t, Math.random() * 0.8); s.stop(t + a + d + 0.02);
  }
  function os(b, t, type, f0, f1, peak, a, d, fd) {
    const s = c.createOscillator(), g = c.createGain(); s.type = type; s.frequency.setValueAtTime(f0, t); s.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + (fd || a + d)); env(g.gain, t, a, peak, d); s.connect(g); g.connect(b); s.start(t); s.stop(t + a + d + 0.02);
  }
  function click(b, t, f, v) { nz(b, t, 'bandpass', f, f * 0.7, 5, v, 0.001, 0.035); os(b, t, 'square', f * 0.32, f * 0.2, v * 0.16, 0.001, 0.03); }

  const K = {
    // Koil-Karabiner: trockener, heller Knall mit elektrischem Peitschen
    wasp: function (b, t) {
      const j = 0.94 + Math.random() * 0.12;
      nz(b, t, 'highpass', 3600, 1900, 0.4, 0.85, 0.0006, 0.032); nz(b, t, 'lowpass', 6200 * j, 480, 0.8, 0.9, 0.001, 0.11);
      os(b, t, 'triangle', 235 * j, 52, 1.0, 0.001, 0.1, 0.055); os(b, t, 'sawtooth', 2700 * j, 380, 0.12, 0.001, 0.05); click(b, t + 0.045, 3100 * j, 0.16);
    },
    // Schrotlauncher: tiefer Doppelschlag, danach Pumpen
    scatter: function (b, t) {
      os(b, t, 'sine', 128, 29, 1.5, 0.002, 0.42, 0.16); os(b, t, 'triangle', 210, 44, 0.9, 0.001, 0.16, 0.08); nz(b, t, 'lowpass', 7200, 210, 0.7, 1.5, 0.001, 0.34); nz(b, t, 'highpass', 2400, 1500, 0.4, 0.8, 0.0006, 0.06); nz(b, t + 0.03, 'bandpass', 900, 240, 0.8, 0.6, 0.004, 0.3);
    },
    pump: function (b, t) { click(b, t, 1500, 0.55); nz(b, t, 'bandpass', 1100, 2300, 2, 0.22, 0.01, 0.09); click(b, t + 0.15, 1050, 0.7); click(b, t + 0.165, 2600, 0.35); },
    // Raketenwerfer: dumpfer Ausstoß, dann fauchendes Triebwerk
    rocket: function (b, t) { os(b, t, 'sine', 150, 34, 1.4, 0.002, 0.36, 0.14); nz(b, t, 'lowpass', 3800, 260, 0.7, 1.2, 0.001, 0.26); nz(b, t + 0.05, 'bandpass', 900, 2600, 0.8, 0.8, 0.05, 0.75); os(b, t + 0.04, 'sawtooth', 190, 85, 0.16, 0.03, 0.6); },
    // Markscheidgewehr: Peitschenknall, fallender Lichtbogen, langes Ausklingen
    rail: function (b, t) {
      nz(b, t, 'highpass', 6500, 2600, 0.4, 1.4, 0.0005, 0.05); os(b, t, 'sawtooth', 4200, 70, 0.55, 0.001, 0.32, 0.22); os(b, t, 'sine', 96, 25, 1.5, 0.002, 0.65, 0.3); nz(b, t, 'bandpass', 3600, 420, 1.6, 0.8, 0.002, 0.55);
      os(b, t + 0.02, 'sine', 1240, 1180, 0.13, 0.004, 1.3); os(b, t + 0.02, 'sine', 1863, 1770, 0.07, 0.004, 1.0); nz(b, t + 0.05, 'highpass', 5200, 8800, 1, 0.12, 0.02, 0.5);
    },
    recharge: function (b, t) { os(b, t, 'sawtooth', 130, 980, 0.07, 0.32, 0.12, 0.42); os(b, t, 'sine', 520, 2300, 0.08, 0.32, 0.1, 0.42); click(b, t + 0.44, 2300, 0.4); },
    magOut: function (b, t) { click(b, t, 1700, 0.55); nz(b, t + 0.03, 'bandpass', 700, 1500, 1.5, 0.2, 0.01, 0.12); },
    magIn: function (b, t) { nz(b, t, 'bandpass', 1300, 700, 1.5, 0.2, 0.01, 0.07); click(b, t + 0.09, 1200, 0.8); os(b, t + 0.09, 'triangle', 170, 90, 0.35, 0.001, 0.06); },
    bolt: function (b, t) { click(b, t, 2100, 0.5); click(b, t + 0.1, 1500, 0.75); },
    dry: function (b, t) { click(b, t, 2600, 0.4); },
    draw: function (b, t) { nz(b, t, 'bandpass', 500, 1700, 1, 0.16, 0.05, 0.1); click(b, t + 0.13, 1900, 0.35); },
    impact: function (b, t) { nz(b, t, 'bandpass', 2600 + Math.random() * 1800, 600, 1.4, 0.6, 0.0008, 0.06); os(b, t, 'triangle', 320, 90, 0.35, 0.001, 0.05); if (Math.random() < 0.22) os(b, t, 'sine', 2900 + Math.random() * 1500, 900, 0.12, 0.004, 0.28); },
    dirt: function (b, t) { nz(b, t, 'lowpass', 1500, 200, 0.7, 0.7, 0.001, 0.1); },
    boom: function (b, t) { os(b, t, 'sine', 110, 28, 1.1, 0.002, 0.4, 0.2); nz(b, t, 'lowpass', 4200, 160, 0.7, 1.0, 0.001, 0.4); },
    whiz: function (b, t) { nz(b, t, 'bandpass', 3400, 1100, 5, 0.8, 0.03, 0.11); },
    hit: function (b, t) { os(b, t, 'triangle', 1850, 1300, 0.4, 0.001, 0.045); nz(b, t, 'highpass', 5000, 3500, 0.5, 0.16, 0.001, 0.025); },
    head: function (b, t) { os(b, t, 'sine', 2637, 2610, 0.42, 0.001, 0.22); os(b, t, 'sine', 3951, 3900, 0.2, 0.001, 0.15); os(b, t, 'triangle', 1850, 1200, 0.35, 0.001, 0.05); },
    kill: function (b, t) { os(b, t, 'sine', 988, 985, 0.4, 0.002, 0.16); os(b, t + 0.075, 'sine', 1480, 1476, 0.42, 0.002, 0.34); os(b, t, 'sine', 90, 40, 0.8, 0.002, 0.2); },
    dissolve: function (b, t) { nz(b, t, 'bandpass', 900, 5200, 1.6, 0.6, 0.02, 0.5); os(b, t, 'sawtooth', 620, 45, 0.18, 0.002, 0.45); os(b, t, 'sine', 100, 32, 0.9, 0.002, 0.35); },
    shell: function (b, t) { os(b, t, 'sine', 4200 + Math.random() * 1600, 3900, 0.05, 0.001, 0.07); },
    step: function (b, t) { nz(b, t, 'lowpass', 620 + Math.random() * 300, 160, 0.8, 0.5, 0.002, 0.07); nz(b, t, 'bandpass', 2300, 1500, 1, 0.07, 0.001, 0.03); }
  };
  const SEND = { wasp: 0.22, scatter: 0.5, rail: 0.85, rocket: 0.55, boom: 0.5, kill: 0.15, dissolve: 0.45, impact: 0.12, recharge: 0.1 };
  const DRIVE = { wasp: 1, scatter: 1, rail: 1 };

  window.ArenaCombatSound = {
    kinds: K,
    // spielt kind; rel = { pan, dist } relativ zur Kamera (ohne Angabe: eigene Waffe)
    play: function (kind, vol, rel, delay) {
      try {
        if (!K[kind] || !ready()) return false; const d = rel ? rel.dist : 0; const v = (vol === undefined ? 1 : vol) / (1 + d * d / 190); if (v < 0.012) return false;
        K[kind](bus(v, rel ? rel.pan : 0, d, (SEND[kind] || 0.06) * (1 + Math.min(2, d / 25)), DRIVE[kind]), c.currentTime + 0.003 + (delay || 0) + d / 340); return true;
      } catch (_) { return false; }
    }
  };
})();
