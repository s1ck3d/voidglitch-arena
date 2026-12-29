/* Laufen, Zielen und Waffenwippen für alle Figuren (Models/js/chars/*.js).
   step()  misst die echte Geschwindigkeit einer Figur und treibt daraus die Schrittphase: Der Fuß am
           Boden wandert genau so schnell nach hinten, wie die Figur läuft, er rutscht also nicht.
   foot()/body()/gun() legen Beinarbeit, Körper- und Waffenbewegung über die Grundpose.
   aim()   liefert die Zielrichtung in Weltkoordinaten (state.aim); der Lauf zeigt immer dorthin. */
(function () {
  'use strict';
  const TAU = Math.PI * 2, clamp = function (v, a, b) { return Math.max(a, Math.min(b, v)); };

  // f: Figur mit pos, yaw. Rückgabe: Bewegungszustand für model.update({ move })
  function step(f, dt, air) {
    const m = f.move || (f.move = { x: f.pos.x, z: f.pos.z, v: 0, vx: 0, vz: 0, amp: 0, dx: 0, dz: 1, g: 0, half: 0, stance: 0.5, air: 0, foot: false });
    if (dt > 0) {
      let vx = (f.pos.x - m.x) / dt - (f.carryX || 0), vz = (f.pos.z - m.z) / dt - (f.carryZ || 0), v = Math.hypot(vx, vz);
      if (v > 40) { v = 0; vx = vz = 0; } // Respawn/Teleport
      m.vx += (vx - m.vx) * Math.min(1, dt * 10); m.vz += (vz - m.vz) * Math.min(1, dt * 10);
      const q = 1 - Math.exp(-dt * 14); m.v += (v - m.v) * q; m.air += ((air ? 1 : 0) - m.air) * (1 - Math.exp(-dt * 12));
      if (v > 0.4) {
        const s = Math.sin(f.yaw), c = Math.cos(f.yaw), r = 1 - Math.exp(-dt * 12);
        m.dz += ((vx * s + vz * c) / v - m.dz) * r; m.dx += ((vx * c - vz * s) / v - m.dx) * r;
      }
      const cycle = 1.35 + m.v * 0.29, amp = clamp(m.v * 0.075, 0, 0.56); // Meter je Doppelschritt, halbe Standweite
      m.amp += ((m.v > 0.35 ? 1 : 0) - m.amp) * (1 - Math.exp(-dt * 11)); m.half = amp; m.stance = clamp(2 * amp / cycle, 0.2, 0.62);
      const old = Math.floor(m.g / Math.PI); m.g += m.v / cycle * TAU * dt; m.foot = !air && m.amp > 0.4 && Math.floor(m.g / Math.PI) !== old;
    }
    m.x = f.pos.x; m.z = f.pos.z; f.gait = m.g; return m;
  }
  // Fuß im Lauf: s = +1 links, -1 rechts; F = Fußgruppe mit Grundpose
  function foot(F, s, m) {
    const w = m.amp * (1 - m.air); if (w < 0.002) return;
    let u = m.g / TAU + (s > 0 ? 0 : 0.5); u -= Math.floor(u);
    const run = clamp((m.v - 3) / 6, 0, 1); let p, y = 0, pitch = 0;
    if (u < m.stance) { const q = u / m.stance; p = 1 - 2 * q; pitch = q > 0.6 ? (q - 0.6) * 1.1 * run : -0.22 * (1 - q / 0.6) * run; y = q > 0.6 ? (q - 0.6) * 0.09 : 0; }
    else {
      const q = (u - m.stance) / (1 - m.stance); p = -Math.cos(Math.PI * q) * (1 + 0.12 * Math.sin(Math.PI * q));
      y = Math.sin(Math.PI * Math.pow(q, 0.8)) * (0.1 + 0.3 * run) + 0.036 * (1 - q); pitch = (0.44 + 0.75 * Math.sin(Math.PI * Math.min(1, q * 1.5))) * (1 - q) * run - 0.22 * q * run;
    }
    const d = p * m.half, X = s * 0.085 + m.dx * d, Z = m.dz * d; const P = F.position;
    P.x += (X - P.x) * w; P.z += (Z - P.z) * w; P.y += y * w;
    F.rotation.y *= 1 - 0.85 * w; F.rotation.x += pitch * w * (m.dz < -0.3 ? -0.5 : Math.max(0.35, m.dz));
  }
  // Körper: Auf und Ab, Gewichtsverlagerung, Vorlage in Laufrichtung, Gegenschwung der Schultern
  function body(m, k, hips, torso, head) {
    const w = m.amp * (1 - m.air); if (w < 0.002) return; const g = m.g, run = clamp((m.v - 2) / 8, 0, 1), beat = Math.cos(2 * g - TAU * m.stance);
    hips.position.y += w * (-0.02 - 0.035 * run - (0.022 + 0.03 * run) * beat); hips.position.x += w * 0.024 * Math.cos(g - Math.PI * m.stance);
    const lean = (0.07 + 0.15 * run) * w; hips.rotation.x += lean * 0.55 * m.dz; hips.rotation.z -= lean * 0.5 * m.dx;
    hips.rotation.y += w * 0.16 * Math.cos(g) * m.dz; hips.rotation.z += w * 0.05 * Math.cos(g - Math.PI * m.stance);
    torso.rotation.x += lean * 0.6 * m.dz * (1 - 0.6 * k); torso.rotation.y -= w * (0.26 - 0.08 * k) * Math.cos(g) * m.dz; torso.rotation.z -= w * 0.05 * Math.cos(g - Math.PI * m.stance);
    head.rotation.x -= lean * 0.9 * m.dz; head.rotation.y += w * 0.1 * Math.cos(g) * m.dz;
  }
  // Waffe wippt als liegende Acht, im Anschlag deutlich ruhiger
  function gun(p, m, k) {
    const w = m.amp * (1 - m.air) * (1 - 0.62 * k), run = 0.6 + 0.4 * clamp((m.v - 2) / 8, 0, 1);
    p.x += w * run * 0.042 * Math.sin(m.g); p.y += w * run * (0.026 * Math.sin(2 * m.g + 0.6) - 0.012); p.z += w * run * 0.03 * Math.cos(m.g);
  }
  function aim(T, f, yaw, pitch) {
    const a = f.aimQ || (f.aimQ = new T.Quaternion()), e = f.aimE || (f.aimE = new T.Euler(0, 0, 0, 'YXZ')); e.set(pitch, yaw, 0); return a.setFromEuler(e);
  }
  // Zielwinkel von der Schulter einer Figur zu einem Punkt
  function aimAt(f, x, y, z, out) { const dx = x - f.pos.x, dz = z - f.pos.z; out.aimYaw = Math.atan2(dx, dz); out.aimPitch = -Math.atan2(y - f.pos.y - 1.35, Math.hypot(dx, dz)); return out; }
  window.NULLSPUR_LOCO = { aimAt: aimAt, step: step, foot: foot, body: body, gun: gun, aim: aim };
})();
