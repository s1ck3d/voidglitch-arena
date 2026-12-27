/* NULLSPUR · Figuren-Registrierung (früher LOD, jetzt ohne Proxy)
   Die Kapsel-Proxys sind entfernt: Die prozeduralen Charaktere sind nach
   GCOptimize-Merge deutlich leichter (~85–100k statt 200k+ Dreiecke je Figur),
   und auf der Ziel-GPU laufen alle Gefechts-Figuren gleichzeitig als volles
   Modell weiterhin flüssig (~120 fps Median, Welle 5 mit 6 Bots + Spieler).
   Sichtbare „fremde“ Kapseln tauchen daher im normalen Spiel nicht mehr auf:
   Jede lebende Figur wird IMMER als volles Modell (holder) gerendert.
   Fighter melden sich weiterhin bei GCLod.add()/remove() an (fighter.js,
   bots.js); die Spielschleife ruft GCLod.update(camera, dt) einmal pro Frame.
   Die Schnittstelle bleibt zu Mess-/Testskripten kompatibel (count, fullCount,
   switches, enabled, snapshot, setEnabled). Klassisches Skript: window.GCLod */
(function () {
  'use strict';

  // { f, dist }
  const entries = [];
  let time = 0;

  function add(fighter) {
    if (!fighter) return;
    for (let i = 0; i < entries.length; i++) {
      if (entries[i].f === fighter) return; // bereits registriert
    }
    entries.push({ f: fighter, dist: 0 });
  }

  function remove(fighter) {
    for (let i = entries.length - 1; i >= 0; i--) {
      if (entries[i].f === fighter) entries.splice(i, 1);
    }
  }

  // Einmal pro Frame aus der Spiel-Schleife (nach Kamera-Update, vor renderer.render)
  function update(camera, dt) {
    time += (dt > 0 && dt < 0.5) ? dt : 0.016;
    for (let i = 0; i < entries.length; i++) {
      const e = entries[i];
      const f = e.f;
      // Lebende Figuren hängen immer am vollen Modell; tote bleiben ausgeblendet
      // (takeDamage blendet den Holder aus, spawnAt blendet ihn wieder ein).
      if (f.alive && f.holder && !f.holder.visible) f.holder.visible = true;
      if (camera) {
        const fp = (f.holder && f.holder.position) || f.pos;
        if (fp) {
          const dx = fp.x - camera.position.x;
          const dy = fp.y - camera.position.y;
          const dz = fp.z - camera.position.z;
          e.dist = Math.sqrt(dx * dx + dy * dy + dz * dz);
        }
      }
    }
  }

  // Kompatibilität für Messskripte: Proxys sind dauerhaft entfernt, es gibt
  // nichts mehr umzuschalten. Alle Figuren bleiben auf dem vollen Modell.
  function setEnabled() { /* no-op */ }

  window.GCLod = {
    add: add,
    remove: remove,
    update: update,
    setEnabled: setEnabled,
    // false = keine Proxy-Umschaltung mehr aktiv (alle Figuren voll gerendert)
    get enabled() { return false; },
    get count() { return entries.length; },
    // Anzahl der Figuren, die gerade als volles Modell sichtbar sind (lebende)
    get fullCount() {
      let n = 0;
      for (const e of entries) {
        if (e.f.alive && e.f.holder && e.f.holder.visible) n++;
      }
      return n;
    },
    get switches() { return 0; },
    // Für Tests: Momentaufnahme aller Einträge (nur lesend); full immer true,
    // proxyVisible immer false (keine Proxys mehr vorhanden).
    snapshot: function () {
      return entries.map(function (e) {
        return {
          f: e.f, full: true, dist: e.dist,
          holderVisible: !!(e.f.holder && e.f.holder.visible),
          proxyVisible: false,
          proxyInHolderScene: false
        };
      });
    }
  };
})();
