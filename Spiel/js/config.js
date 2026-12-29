/* NULLSPUR · Spiel-Konfiguration
   Zentrale Werte für Arena, Klassen, Bots und Match-Regeln.
   Klassisches Skript: stellt window.SPECONFIG bereit. */
(function () {
  const CFG = {
    arena: {
      radius: 16,            // Arena-Radius in Metern (runde Arena)
      pillarRadius: 1.1,     // Säulen-Radius
      pillarHeight: 4.2,
      pillarCount: 6,        // Säulen im Ring
      pillarRing: 9.5,       // Abstand der Säulen vom Zentrum
      wallHeight: 1.4,
      centerCoreRadius: 1.6, // zentraler Kern (Kernkontrolle)
      colors: {
        ink: 0x07141a,
        petrol: 0x1f6a72,
        teal: 0x5ff5e1,
        coral: 0xff6a3d,
        ivory: 0xf3efe2
      }
    },
    // Waffen-Munition: feste Magazingröße je Waffe (aus js/weapons.js, falls
    // geladen), automatisches Nachladen mit Reload-Delay. Reserve ist unendlich.
    weapons: (function () {
      const W = window.NULLSPUR_WEAPONS || null;
      return {
        reloadMs: W ? W.reloadMs : 2000,
        defaultMag: W ? W.defaultMag : 20,
        mags: W ? W.mags : { 'Wespenstich': 20, 'Drossel': 12, 'Langeder Atempause': 12 },
        magSize: function (weaponName) {
          if (W) return W.magSize(weaponName);
          return (weaponName && this.mags[weaponName] != null) ? this.mags[weaponName] : this.defaultMag;
        }
      };
    })(),
    player: {
      radius: 0.45,
      walkSpeed: 8.4,    // verdoppelt von 4.2 (Spieler-Faktor 2)
      sprintSpeed: 13.6, // verdoppelt von 6.8
      gravity: 22,
      jumpSpeed: 7.2,
      dodgeSpeed: 28,    // verdoppelt von 14
      dodgeDuration: 0.28,
      dodgeCooldown: 0.6,    // halbiert von 1.2
      dodgeInvuln: 0.35,
      respawnTime: 4.0,
      lives: 3,           // Leben je Durchlauf der Übungsarena
      shieldRegenDelay: 4.0,
      shieldRegenRate: 12,
      maxHealth: 100,
      maxShield: 50,
      tauntDuration: 3.0     // Taunt-Tanz (F): Dauer in Sekunden; Bewegung bricht sofort ab
    },
    // Klassen-Werte aus Spielkonzept (G/S/Tempo, Schaden)
    classes: {
      kipp:   { health: 90,  shield: 40, speedMul: 1.15, damage: 3, color: 0x92faca },
      odra:   { health: 100, shield: 60, speedMul: 0.95, damage: 3, color: 0x7dffd6 },
      vesper: { health: 110, shield: 30, speedMul: 0.95, damage: 4, color: 0xff7a20 },
      nyxa:   { health: 80,  shield: 30, speedMul: 1.15, damage: 5, color: 0xff8a40 },
      korvax: { health: 130, shield: 70, speedMul: 0.80, damage: 4, color: 0x38e0ff },
      vanta:  { health: 95,  shield: 50, speedMul: 1.15, damage: 4, color: 0x7ffcf0 }
    },
    bots: {
      count: 5,
      damageMul: 0.13,        // Anteil des Waffenschadens (js/weapons.js), den Bots anrichten …
      damageMulWave: 0.025,   // … und Zuwachs je Welle
      respawnDelay: 3.0,
      fireCdMin: 0.5,
      fireCdMax: 1.4,
      aimError: 0.12,         // Ziel-Fehler in Radiant
      moveSpeed: 1.6,         // Bot-Tempo (halbiert von 3.2)
      dodgeSpeedMul: 0.5,     // Bots weichen mit halber Dodge-Geschwindigkeit aus
      reactTime: 0.4,
      healthMul: 0.8,         // Bots haben 80% Lebenspunkte
      shieldMul: 0.6
    },
    match: {
      // MVP-Modus: Wellen-Arena
      mode: 'waves',
      wavesTotal: 5,          // 5 Wellen zum Gewinnen
      waveDuration: 60,       // max. Sekunden pro Welle
      waveBreak: 5,           // Pause zwischen Wellen
      enemiesPerWave: [2, 3, 4, 5, 6], // Bots pro Welle
      // Alternative: Team Deathmatch
      tdm: {
        killsToWin: 20,
        timeLimit: 300
      }
    },
    scoring: {
      hitPoints: 10,        // Punkte pro Treffer (projectiles.js)
      killBonus: 100,       // Zusatzpunkte pro Kill (projectiles.js, Bots+Spieler)
      killPoints: 100,      // Kill-Punkte im Match (match.js, Spieler) – = killBonus
      waveBonus: 250,
      winBonus: 1000
    }
  };

  window.SPECONFIG = CFG;
})();
