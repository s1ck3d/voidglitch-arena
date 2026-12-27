/* NULLSPUR · Prozedurale Noise-Texturen (offline, deterministisch, keine Downloads)
   window.GCNoise – Wert-/fBm-Noise auf Canvas, daraus:
   - Farbkarten + Normal-Karten (Sobel/zentrale Differenzen) für Mondboden, Staub,
     Stahlpaneele (Kratzer/Fugen/Nieten), Gewebe.
   - PMREM-EnvMap (prozedurer Horizont-Gradient) für scene.environment:
     Metallische Materialien ohne EnvMap wirken sonst schwarz.
   Alle Texturen: Power-of-two (256), RepeatWrapping, Anisotropie 8, einmal erzeugt
   und gecacht (keine Erzeugung pro Frame). Klassisches Skript. */
(function () {
  'use strict';

  /* ---------- deterministischer Zufall ---------- */
  function mulberry(seed) {
    let s = (seed >>> 0) || 1;
    return function () {
      s |= 0; s = (s + 0x6D2B79F5) | 0;
      let t = Math.imul(s ^ (s >>> 15), 1 | s);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  function latticeHash(x, y, seed) {
    let n = Math.imul(x | 0, 374761393) + Math.imul(y | 0, 668265263) + Math.imul(seed | 0, 1442695);
    n = Math.imul(n ^ (n >>> 13), 1274126177);
    return ((n ^ (n >>> 16)) >>> 0) / 4294967295;
  }
  /* Kachelnder Wert-Noise; period = Gitterperiode für nahtloses Tiling (0 = unbegrenzt). */
  function vnoise(x, y, seed, period) {
    const ix = Math.floor(x), iy = Math.floor(y);
    const fx = x - ix, fy = y - iy;
    const sx = fx * fx * (3 - 2 * fx), sy = fy * fy * (3 - 2 * fy);
    const w = (v) => period ? (((v % period) + period) % period) : v;
    const x0 = w(ix), x1 = w(ix + 1), y0 = w(iy), y1 = w(iy + 1);
    const a = latticeHash(x0, y0, seed), b = latticeHash(x1, y0, seed);
    const c = latticeHash(x0, y1, seed), d = latticeHash(x1, y1, seed);
    const top = a + (b - a) * sx, bot = c + (d - c) * sx;
    return top + (bot - top) * sy;
  }
  function fbm(x, y, seed, octaves, period) {
    let v = 0, amp = 0.5, f = 1;
    for (let i = 0; i < octaves; i++) {
      v += amp * (vnoise(x * f, y * f, seed + i * 101, period ? period * f : 0) - 0.5);
      f *= 2; amp *= 0.5;
    }
    return v; // ca. -0.5..0.5
  }

  /* ---------- Feld- und Canvas-Helfer ---------- */
  function field(size, fn) {
    const f = new Float32Array(size * size);
    for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) f[y * size + x] = fn(x, y);
    return f;
  }
  function canvasFrom(f, size, lo, hi, rgb) {
    const c = document.createElement('canvas'); c.width = c.height = size;
    const g = c.getContext('2d');
    const img = g.createImageData(size, size);
    const d = img.data;
    for (let i = 0; i < size * size; i++) {
      let t = (f[i] - lo) / (hi - lo || 1); t = t < 0 ? 0 : t > 1 ? 1 : t;
      const col = rgb ? rgb(t, i) : [t, t, t];
      d[i * 4] = col[0] * 255; d[i * 4 + 1] = col[1] * 255; d[i * 4 + 2] = col[2] * 255; d[i * 4 + 3] = 255;
    }
    g.putImageData(img, 0, 0);
    return c;
  }
  /* Normal-Karte aus Höhenfeld: zentrale Differenzen, gekachelt.
     R = -dx, G = +dy (kompensiert CanvasTexture flipY), B = 1 – normiert. */
  function normalCanvas(f, size, strength) {
    const c = document.createElement('canvas'); c.width = c.height = size;
    const g = c.getContext('2d');
    const img = g.createImageData(size, size);
    const d = img.data;
    const at = (x, y) => f[((y + size) % size) * size + ((x + size) % size)];
    for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
      const dx = (at(x + 1, y) - at(x - 1, y)) * strength;
      const dy = (at(x, y + 1) - at(x, y - 1)) * strength;
      const nx = -dx, ny = dy, nz = 1;
      const inv = 1 / Math.sqrt(nx * nx + ny * ny + 1);
      const i = (y * size + x) * 4;
      d[i] = (nx * inv * 0.5 + 0.5) * 255;
      d[i + 1] = (ny * inv * 0.5 + 0.5) * 255;
      d[i + 2] = (inv * 0.5 + 0.5) * 255;
      d[i + 3] = 255;
    }
    g.putImageData(img, 0, 0);
    return c;
  }

  /* ---------- Texturen aus Canvas ---------- */
  function texFromCanvas(c, T, repeat, srgb, aniso) {
    const t = new T.CanvasTexture(c);
    t.wrapS = t.wrapT = T.RepeatWrapping;
    if (repeat && repeat !== 1) t.repeat.set(repeat, repeat);
    t.anisotropy = aniso || 8;
    if (srgb && 'colorSpace' in t) t.colorSpace = T.SRGBColorSpace;
    return t;
  }

  /* ---------- Presets (feste Seeds → gleiche Texturen überall) ---------- */

  // Mondboden/Regolith: fBm-Flecken + feines Korn + kleine Kraterchen (dunkle Mulden mit Rand).
  function moonGroundFields(size) {
    const S = size / 256; // Skalierung relativ zu 256er-Design
    const height = field(size, (x, y) => {
      let h = fbm(x * 8 / size, y * 8 / size, 7717, 5, 8);          // grobe Flecken
      h += 0.45 * fbm(x * 48 / size, y * 48 / size, 3391, 3, 48);   // feines Korn
      // Krater: feste, kachelbare Liste
      const craters = [
        [0.18, 0.31, 0.045], [0.62, 0.14, 0.03], [0.83, 0.55, 0.05],
        [0.37, 0.72, 0.035], [0.09, 0.86, 0.025], [0.71, 0.9, 0.02],
        [0.5, 0.45, 0.02], [0.27, 0.08, 0.018], [0.92, 0.24, 0.022], [0.44, 0.95, 0.03]
      ];
      for (const [cx, cy, cr] of craters) {
        const dx = Math.abs(x / size - cx), dy = Math.abs(y / size - cy);
        const d = Math.sqrt(dx * dx + dy * dy) / cr;
        if (d < 1.6) {
          const bowl = d < 1 ? -(1 - d * d) : 0;
          const rim = Math.exp(-Math.pow((d - 1) * 4, 2)) * 0.5;
          h += (bowl * 0.5 + rim * 0.35) * S;
        }
      }
      return h;
    });
    // Farbkarte: helles graublaues Regolith mit dunkleren Mulden.
    const map = canvasFrom(height, size, -0.55, 0.55, (t) => {
      const v = 0.42 + t * 0.5; // 0.42..0.92
      return [v * 0.96, v, v * 1.02]; // leicht kühl
    });
    const normal = normalCanvas(height, size, 2.2 * S);
    return { height, map, normal };
  }

  // Stahlpaneele: Fugenraster, Kratzer, Nieten, feines Noise-Korn.
  function steelPanelFields(size) {
    const cell = size / 4; // 4×4 Paneele pro Kachel
    const rnd = mulberry(9137);
    const scratches = [];
    for (let i = 0; i < 60; i++) scratches.push([rnd() * size, rnd() * size, 6 + rnd() * 30, rnd() * Math.PI]);
    const height = field(size, (x, y) => {
      let h = fbm(x * 32 / size, y * 32 / size, 5501, 4, 32) * 0.5; // Korn
      const px = x % cell, py = y % cell;
      // Fuge: Rinne entlang der Panelkanten
      const seam = Math.min(px, cell - px, py, cell - py);
      if (seam < 2.5) h -= (2.5 - seam) * 0.22;
      // Kratzer: erhabene Ränder entlang fester Linien
      for (const [sx, sy, len, ang] of scratches) {
        const t = Math.max(0, Math.min(1, ((x - sx) * Math.cos(ang) + (y - sy) * Math.sin(ang)) / len));
        const qx = sx + Math.cos(ang) * len * t, qy = sy + Math.sin(ang) * len * t;
        const d = Math.hypot(x - qx, y - qy);
        if (d < 1.4) h += (1 - d / 1.4) * 0.18;
      }
      // Nieten an Panel-Ecken
      const nx = Math.floor(x / cell), ny = Math.floor(y / cell);
      const corners = [[cell * 0.18, cell * 0.18], [cell * 0.82, cell * 0.18], [cell * 0.18, cell * 0.82], [cell * 0.82, cell * 0.82]];
      for (const [ox, oy] of corners) {
        const d = Math.hypot(px - ox, py - oy);
        if (d < 3) h += (1 - d / 3) * 0.5;
      }
      return h;
    });
    const map = canvasFrom(height, size, -0.4, 0.7, (t) => {
      const v = 0.35 + t * 0.55; // 0.35..0.90 Petrol-Stahl
      return [v * 0.82, v * 0.98, v];
    });
    const rough = canvasFrom(height, size, -0.4, 0.7, (t) => {
      const v = 0.75 - t * 0.4; // erhabene Kufen glänzender
      return [v, v, v];
    });
    const normal = normalCanvas(height, size, 2.0);
    return { height, map, rough, normal };
  }

  // Gewebe/Stoff: gekreuztes Webtmuster + Noise.
  function clothFields(size) {
    const height = field(size, (x, y) => {
      const w = 8; // Fadendicke
      const weave = (Math.sin(x / w * Math.PI * 2) * Math.sin(y / w * Math.PI * 2)) * 0.5 + 0.5;
      const thread = ((Math.floor(x / w) + Math.floor(y / w)) % 2) ? weave : 1 - weave;
      return thread * 0.6 + fbm(x * 24 / size, y * 24 / size, 2207, 3, 24) * 0.5;
    });
    const map = canvasFrom(height, size, -0.3, 0.9, (t) => {
      const v = 0.5 + t * 0.4;
      return [v * 0.94, v * 0.96, v];
    });
    const normal = normalCanvas(height, size, 1.6);
    return { map, normal };
  }

  /* ---------- Cache + offene-API ---------- */
  const cache = new Map();
  function cached(key, T, build) {
    if (!cache.has(key)) cache.set(key, build(T));
    return cache.get(key);
  }

  const GCNoise = {
    // Preset-Zugriff (liefert {map, normalMap, ...} mit RepeatWrapping).
    moonGround: (T, repeat) => cached('moon' + (repeat || 1), T, (TT) => {
      const f = moonGroundFields(256);
      return { map: texFromCanvas(f.map, TT, repeat || 24, true), normalMap: texFromCanvas(f.normal, TT, repeat || 24, false) };
    }),
    steelPanel: (T, repeat) => cached('steel' + (repeat || 1), T, (TT) => {
      const f = steelPanelFields(256);
      return {
        map: texFromCanvas(f.map, TT, repeat || 4, true),
        normalMap: texFromCanvas(f.normal, TT, repeat || 4, false),
        roughnessMap: texFromCanvas(f.rough, TT, repeat || 4, false)
      };
    }),
    cloth: (T, repeat) => cached('cloth' + (repeat || 1), T, (TT) => {
      const f = clothFields(256);
      return { map: texFromCanvas(f.map, TT, repeat || 8, true), normalMap: texFromCanvas(f.normal, TT, repeat || 8, false) };
    }),
    // Feines Korn als Normal-Karte für Rüstungsteile (subtil).
    grainNormal: (T) => cached('grain', T, (TT) => {
      const f = field(256, (x, y) => fbm(x * 64 / 256, y * 64 / 256, 8801, 4, 64) * 0.6 + fbm(x * 16 / 256, y * 16 / 256, 4409, 3, 16) * 0.4);
      return texFromCanvas(normalCanvas(f, 256, 1.2), TT, 6, false);
    }),

    /* Prozedurale EnvMap: dunkel-blauer Himmel, hellerer Horizont, warmer Sonnenfleck.
       Gibt eine PMREM-Textur zurück, die als scene.environment gesetzt wird. */
    makeEnv: (T, renderer) => cached('env', T, (TT) => {
      const c = document.createElement('canvas'); c.width = 256; c.height = 128;
      const g = c.getContext('2d');
      const grad = g.createLinearGradient(0, 0, 0, 128);
      grad.addColorStop(0, '#0d1826');
      grad.addColorStop(0.45, '#27505e');
      grad.addColorStop(0.55, '#3a6a74');
      grad.addColorStop(1, '#131c22');
      g.fillStyle = grad; g.fillRect(0, 0, 256, 128);
      // warmer Sonnenfleck
      const sun = g.createRadialGradient(48, 42, 2, 48, 42, 34);
      sun.addColorStop(0, 'rgba(255,236,200,0.95)');
      sun.addColorStop(0.35, 'rgba(255,214,160,0.35)');
      sun.addColorStop(1, 'rgba(255,214,160,0)');
      g.fillStyle = sun; g.fillRect(0, 0, 256, 128);
      // kalter Teal-Gegenglanz am Horizont
      const fill = g.createRadialGradient(190, 62, 2, 190, 62, 46);
      fill.addColorStop(0, 'rgba(120,220,230,0.5)');
      fill.addColorStop(1, 'rgba(120,220,230,0)');
      g.fillStyle = fill; g.fillRect(0, 0, 256, 128);
      const tex = new TT.CanvasTexture(c);
      tex.mapping = TT.EquirectangularReflectionMapping;
      if ('colorSpace' in tex) tex.colorSpace = TT.SRGBColorSpace;
      const pmrem = new TT.PMREMGenerator(renderer);
      const rt = pmrem.fromEquirectangular(tex);
      pmrem.dispose(); tex.dispose();
      return rt.texture;
    }),

    // Charakter-Materialien: gemeinsame Detail-Normal-Maps nachrüsten (ohne Interfaces anzufassen).
    // Setzt normalMap auf alle Standard-/Physical-Materialien ohne eigene Normal-Karte.
    applyArmorNormals: (T, holder) => {
      if (!holder) return;
      const grain = GCNoise.grainNormal(T);
      const seen = new Set();
      holder.traverse((o) => {
        if (!o.isMesh || !o.material) return;
        const mats = Array.isArray(o.material) ? o.material : [o.material];
        for (const m of mats) {
          if (!m || seen.has(m.uuid)) continue;
          seen.add(m.uuid);
          if (!m.isMeshStandardMaterial && !m.isMeshPhysicalMaterial) continue;
          if (m.normalMap) continue;
          if (m.userData && m.userData.noDetail) continue;
          m.normalMap = grain;
          m.normalScale = new T.Vector2(0.45, 0.45);
          m.needsUpdate = true;
        }
      });
    }
  };

  window.GCNoise = GCNoise;
})();