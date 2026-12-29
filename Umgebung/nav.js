/* Wegfindung der Bots: Raster über der Karte mit zwei Ebenen je Feld (Boden und die höchste
   begehbare Fläche darüber: Rampen, Decks, Dächer). Einmal in Portionen berechnet; jeder Bot
   führt sein eigenes Wegfeld (field) zu seinem Ziel.
   o: { world, support(x, z, y, tol), blocked(x, y, z, r), inBounds(x, z), stepUp } */
(function () {
  'use strict';
  window.ArenaNav = { create: function (o) {
    const b = o.world.radius ? { minX: -o.world.radius, maxX: o.world.radius, minZ: -o.world.radius, maxZ: o.world.radius } : o.world.bounds;
    const W0 = b.maxX - b.minX, D0 = b.maxZ - b.minZ, C = Math.max(0.9, Math.sqrt(W0 * D0 / 14000)), w = Math.ceil(W0 / C), d = Math.ceil(D0 / C), N = w * d, CAP = 12, DOWN = 6;
    const H = new Float32Array(2 * N).fill(NaN), Q = new Int32Array(2 * N); let at = 0, ready = false;
    const cx = function (k) { return b.minX + (k % N % w + 0.5) * C; }, cz = function (k) { return b.minZ + (Math.floor(k % N / w) + 0.5) * C; };
    const free = function (x, y, z) { return !o.blocked(x, y + 0.75, z, 0.4) && !o.blocked(x, y + 1.5, z, 0.4); };
    function scan(budget) {
      if (ready) return true;
      for (const end = Math.min(N, at + budget); at < end; at++) {
        const x = cx(at), z = cz(at); if (!o.inBounds(x, z)) continue;
        const g = o.world.heightAt(x, z), y = o.support(x, z, g, o.stepUp); if (free(x, y, z)) H[at] = y;
        let cap = g + CAP; for (let i = 0; i < 4; i++) { const t = o.support(x, z, cap, 0); if (t <= y + 0.3) break; if (free(x, t, z)) { H[at + N] = t; break; } cap = t - 0.25; }
      }
      return ready = at >= N;
    }
    function cell(p) {
      const px = Math.floor((p.x - b.minX) / C), pz = Math.floor((p.z - b.minZ) / C); let best = -1, bd = 1e9;
      for (let j = -2; j <= 2; j++) for (let i = -2; i <= 2; i++) { const a = px + i, c = pz + j; if (a < 0 || c < 0 || a >= w || c >= d) continue;
        for (let l = 0; l < 2; l++) { const k = c * w + a + l * N; if (H[k] !== H[k]) continue; const e = i * i + j * j + Math.max(0, Math.abs(H[k] - p.y) - 0.6) * 6; if (e < bd) { bd = e; best = k; } } }
      return best;
    }
    // Wegfeld vom Ziel aus: next[k] = nächstes Feld auf dem kürzesten Weg
    function solve(f, goal) {
      if (!ready) return; const nx = f.next || (f.next = new Int32Array(2 * N)); nx.fill(-1); const s = cell(goal); f.ok = s >= 0; if (s < 0) return; let a = 0, e = 0; Q[e++] = s; nx[s] = s;
      while (a < e) {
        const c = Q[a++], c0 = c % N, x = c0 % w;
        for (let k = 0; k < 8; k++) {
          const ix = k < 2 ? (k ? -1 : 1) : k < 4 ? 0 : (k & 1 ? 1 : -1), iz = k < 2 ? 0 : k < 4 ? (k & 1 ? 1 : -1) : (k < 6 ? 1 : -1), x2 = x + ix, n0 = c0 + ix + iz * w; if (x2 < 0 || x2 >= w || n0 < 0 || n0 >= N) continue;
          for (let l = 0; l < 2; l++) { const n = n0 + l * N; if (nx[n] !== -1 || H[n] !== H[n]) continue; const up = H[c] - H[n]; if (up > 0.95 || up < -DOWN) continue;
            if (k > 3) { const p = c0 + ix, r = c0 + iz * w; if ((H[p] !== H[p] && H[p + N] !== H[p + N]) || (H[r] !== H[r] && H[r + N] !== H[r + N])) continue; }
            nx[n] = c; Q[e++] = n; }
        }
      }
    }
    // Richtung zum übernächsten Wegpunkt; up = Stufe, die einen Sprung braucht
    const out = { x: 0, z: 0, up: false };
    function dir(f, p) {
      if (!ready || !f.next || !f.ok) return null; const c = cell(p); if (c < 0 || f.next[c] < 0) return null; const n1 = f.next[c], n2 = f.next[n1], t = n2 < 0 ? n1 : n2, dx = cx(t) - p.x, dz = cz(t) - p.z, l = Math.hypot(dx, dz); if (l < 0.3) return null;
      out.x = dx / l; out.z = dz / l; out.up = H[n1] - H[c] > o.stepUp && H[n1] - H[c] <= 1; return out;
    }
    return { scan: scan, solve: solve, dir: dir, cell: cell, get ready() { return ready; }, H: H, N: N };
  } };
})();
