/* NULLSPUR · Waffen-Konfiguration (gemeinsam für Root, Spiel/Arena und Umgebung)
   Klassisches Skript: stellt window.NULLSPUR_WEAPONS bereit.
   Primärwaffen haben immer ein Magazin mit fester Größe. Ist es leer, wird
   automatisch nachgeladen (Reload-Delay), während des Nachladens ist kein
   Schießen möglich. Nachladen füllt das Magazin wieder vollständig
   (Reserve ist unendlich). */
(function () {
  'use strict';

  var CFG = {
    // Dauer des automatischen Nachladens in Millisekunden.
    reloadMs: 2000,
    // Magazin für Waffen ohne eigenen Eintrag (z. B. Charakter-Standardwaffe).
    defaultMag: 20,
    // Magazingröße pro Waffe (Passung zur Waffe: Sturmgewehr groß,
    // Schrotlauncher und Markscheidgewehr kleiner).
    mags: {
      'Wespenstich': 32,          // Koil-Karabiner
      'Drossel': 8,              // Schrotlauncher
      'Langeder Atempause': 5,   // Markscheidgewehr
      'Donnerkeil': 5            // Raketenwerfer
    },
    // Optik pro Waffe: Silhouette (Modell-Key), Farben und Schuss-Definition.
    // Wird von Models/js/weapon-models.js (3D-Modelle), Models/js/effects.js
    // (Schuss-/Sound-Typen) und den Viewern/Fightern genutzt.
    visuals: {
      'Wespenstich': {
        model: 'wasp', label: 'Koil-Karabiner',
        colors: { primary: 0xffd21e, secondary: 0x151515, glow: 0xffe066, trace: 0xffc820 },
        shot: { name: 'Wespenstich', type: 'wasp', color: 0xffd24a, sound: 'wasp', cd: 0.28, life: 0.85, speed: 54, flash: 0.5 }
      },
      'Drossel': {
        model: 'scatter', label: 'Schrotlauncher',
        colors: { primary: 0xff7a20, secondary: 0x241206, glow: 0xffaa44, trace: 0xff8a30 },
        shot: { name: 'Drossel', type: 'scatter', color: 0xffaa44, sound: 'scatter', cd: 0.55, life: 0.55, speed: 40, flash: 0.7 }
      },
      'Langeder Atempause': {
        model: 'rail', label: 'Markscheidgewehr',
        colors: { primary: 0x88ccff, secondary: 0x101c2a, glow: 0xa8e8ff, trace: 0x9fd8ff },
        shot: { name: 'Langeder Atempause', type: 'rail', color: 0x88ccff, sound: 'rail', cd: 0.9, life: 1.2, speed: 80, flash: 0.8 }
      },
      'Donnerkeil': {
        model: 'rocket', label: 'Raketenwerfer',
        colors: { primary: 0x5c6a4a, secondary: 0x14170f, glow: 0xff5a30, trace: 0xffa050 },
        shot: { name: 'Donnerkeil', type: 'rocket', color: 0xff7a40, sound: 'scatter', cd: 1.1, life: 3, speed: 46, flash: 0.9 }
      }
    }
  };

  /* Kampfwerte je Waffe – jede spielt sich bewusst anders:
     - Wespenstich: Dauerfeuer, kleine Streuung, wandert bei langen Salven nach oben.
     - Drossel: zehn Schrotkugeln, verheerend unter 10 m, danach kaum Wirkung, schwerer Rückstoß.
     - Langeder: Einzelschuss mit Zielfernrohr, trifft sofort, hoher Kopftreffer-Bonus.
     - Donnerkeil: single = kein Nachladen, der Vorrat gilt für ein Leben.
     spread/spreadAim: halber Öffnungswinkel in Radiant (Hüfte/Visier); bloom: Zuwachs je Schuss.
     falloff: [volle Wirkung bis m, Mindestwirkung ab m, Mindestanteil]. */
  CFG.stats = {
    'Wespenstich': { damage: 17, pellets: 1, cd: 0.092, auto: true, mag: 32, reload: 1.7, spread: 0.017, spreadAim: 0.0035, bloom: 0.0042, bloomMax: 0.028, speed: 230, life: 0.7, falloff: [28, 75, 0.55], head: 1.6, kick: 0.011, kickSide: 0.006, shake: 0.11, aimFov: 40, aimDist: 1.5, draw: 0.35 },
    'Drossel': { damage: 12, pellets: 10, cd: 0.82, auto: false, mag: 8, reload: 2.4, spread: 0.062, spreadAim: 0.040, bloom: 0.012, bloomMax: 0.03, speed: 170, life: 0.4, falloff: [8, 28, 0.12], head: 1.3, kick: 0.060, kickSide: 0.012, shake: 0.55, aimFov: 48, aimDist: 1.6, draw: 0.45 },
    'Langeder Atempause': { damage: 95, pellets: 1, cd: 1.25, auto: false, mag: 5, reload: 2.6, spread: 0.030, spreadAim: 0, bloom: 0, bloomMax: 0, speed: 0, life: 0.2, falloff: null, head: 2, kick: 0.050, kickSide: 0.008, shake: 0.6, aimFov: 14, aimDist: 0, scope: true, draw: 0.55 },
    // splash: [Radius m, Schaden in der Mitte]; demolish: dasselbe für die Umgebung (Umgebung/physics.js)
    'Donnerkeil': { damage: 70, pellets: 1, cd: 1.1, auto: false, mag: 5, single: true, reload: 0, spread: 0.012, spreadAim: 0.002, bloom: 0.01, bloomMax: 0.02, speed: 46, life: 3, falloff: null, head: 1, splash: [4.6, 125], demolish: [3.5, 92], kick: 0.055, kickSide: 0.01, shake: 0.6, aimFov: 44, aimDist: 1.6, draw: 0.6 }
  };
  Object.keys(CFG.stats).forEach(function (k) { CFG.mags[k] = CFG.stats[k].mag; CFG.visuals[k].shot.cd = CFG.stats[k].cd; });

  window.NULLSPUR_WEAPONS = {
    reloadMs: CFG.reloadMs,
    defaultMag: CFG.defaultMag,
    mags: CFG.mags,
    visuals: CFG.visuals,
    stats: CFG.stats,
    order: ['Wespenstich', 'Drossel', 'Langeder Atempause', 'Donnerkeil'],
    statsOf: function (weaponName) { return CFG.stats[weaponName] || CFG.stats['Wespenstich']; },
    // Optik-Angaben einer Waffe; unknown/null -> null.
    visualOf: function (weaponName) {
      return (weaponName && CFG.visuals[weaponName]) || null;
    },
    // Magazingröße einer Waffe (Name wie in WEAPONS/WEAPON_SHOTS); null/unknown -> Default.
    magSize: function (weaponName) {
      if (weaponName && CFG.mags[weaponName] != null) return CFG.mags[weaponName];
      return CFG.defaultMag;
    },
    // Nachladezeit in Sekunden.
    reloadSeconds: function (weaponName) { return weaponName && CFG.stats[weaponName] ? CFG.stats[weaponName].reload : CFG.reloadMs / 1000; }
  };
})();