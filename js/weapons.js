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
      'Wespenstich': 20,          // Koil-Karabiner (Sturm-/Karabiner)
      'Drossel': 12,              // Schrotlauncher
      'Langeder Atempause': 12    // Markscheidgewehr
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
      }
    }
  };

  window.NULLSPUR_WEAPONS = {
    reloadMs: CFG.reloadMs,
    defaultMag: CFG.defaultMag,
    mags: CFG.mags,
    visuals: CFG.visuals,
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
    reloadSeconds: function () { return CFG.reloadMs / 1000; }
  };
})();