/* NULLSPUR · Sprunglogik für Mondlandschaft und Arena (gemeinsam genutzt).
   - Einmal drücken (am Boden): normaler Sprung mit jumpSpeed.
   - Zweimal kurz hintereinander drücken (zweiter Druck in der Luft innerhalb
     von DOUBLE_PRESS_WINDOW ms): sofort der Boost-Sprung. Er hebt den Körper
     insgesamt auf BOOST_FACTOR × normale Sprunghöhe über die Ausgangshöhe des
     ersten Drucks (2,5 × v²/2g). Die Startgeschwindigkeit wird so gewählt,
     dass dieser Scheitel unabhängig vom Zeitpunkt des zweiten Drucks und vom
     Zeitschritt (Bildrate) erreicht wird.
   - Pro Sprung (bis zur nächsten Landung) höchstens ein Boost; nach der
     Landung ist wieder alles frei (reset()).
   Klassisches Skript: window.NullspurJump */
(function () {
  'use strict';
  const BOOST_FACTOR = 2.5;
  const DOUBLE_PRESS_WINDOW = 350; // ms zwischen erstem und zweitem Tastendruck

  function createState(windowMs) {
    return {
      boostUsed: false,   // Boost in diesem Sprung schon verbraucht?
      armed: false,       // erster Druck eines möglichen Doppel-Taps gemerkt?
      lastPressAt: 0,
      originY: 0,         // Ausgangshöhe des ersten Drucks (Bezug für 2,5×)
      windowMs: windowMs || DOUBLE_PRESS_WINDOW
    };
  }

  function reset(state) {
    if (!state) return;
    state.boostUsed = false;
    state.armed = false;
    state.lastPressAt = 0;
  }

  // Entscheidet einen Tastendruck. Gibt 'normal', 'boost' oder null zurück.
  function press(state, onGround, now, feetY, jumpSpeed, gravity) {
    if (onGround) {
      state.boostUsed = false;
      state.armed = true;
      state.lastPressAt = now;
      state.originY = feetY;
      return 'normal';
    }
    const quick = state.armed && (now - state.lastPressAt) <= state.windowMs;
    if (quick && !state.boostUsed) {
      state.boostUsed = true;
      state.armed = false;   // dritter Druck löst nichts mehr aus
      state.lastPressAt = 0;
      return 'boost';
    }
    // Erster Druck in der Luft (z. B. von einer Kante gelaufen): als Ausgangspunkt merken.
    state.armed = true;
    state.lastPressAt = now;
    state.originY = feetY;
    return null;
  }

  function normalHeight(jumpSpeed, gravity) {
    return (jumpSpeed * jumpSpeed) / (2 * gravity);
  }

  // Scheitelhöhe eines Sprungs mit Startgeschwindigkeit vy0 bei der Integration
  // "vy -= g*dt; y += vy*dt" (Semi-Implizit-Euler, wie in Arena und Mondlandschaft).
  function stepApex(vy0, gravity, dt) {
    if (!(vy0 > 0)) return 0;
    if (!(dt > 0)) return normalHeight(vy0, gravity);
    const gdt = gravity * dt;
    const n = Math.floor(vy0 / gdt);
    if (n <= 0) return 0;
    return dt * (n * vy0 - gdt * n * (n + 1) / 2);
  }

  // Startgeschwindigkeit, deren Scheitel (bei Zeitschritt dt) um `rise` über der
  // aktuellen Höhe liegt.
  function velocityForRise(rise, gravity, dt) {
    if (!(rise > 0)) return 0;
    if (!(dt > 0)) return Math.sqrt(2 * gravity * rise);
    const gdt = gravity * dt;
    let v = Math.sqrt(2 * gravity * rise) + gdt / 2;
    for (let i = 0; i < 8; i++) {
      const n = Math.floor(v / gdt);
      if (n <= 0) break;
      const next = (rise / dt + gdt * n * (n + 1) / 2) / n;
      if (!(next > 0)) break;
      if (Math.abs(next - v) < 1e-4) { v = next; break; }
      v = next;
    }
    return v;
  }

  // Startgeschwindigkeit für den Boost: Scheitel = originY + 2,5 × normale Sprunghöhe.
  function boostVelocity(state, feetY, jumpSpeed, gravity, dt) {
    const step = dt > 0 ? dt : 1 / 60;
    const target = state.originY + BOOST_FACTOR * stepApex(jumpSpeed, gravity, step);
    return velocityForRise(target - feetY, gravity, step);
  }

  window.NullspurJump = {
    BOOST_FACTOR: BOOST_FACTOR,
    DOUBLE_PRESS_WINDOW: DOUBLE_PRESS_WINDOW,
    createState: createState,
    reset: reset,
    press: press,
    normalHeight: normalHeight,
    stepApex: stepApex,
    velocityForRise: velocityForRise,
    boostVelocity: boostVelocity
  };
})();
