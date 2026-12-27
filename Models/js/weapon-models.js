/* NULLSPUR · Waffenmodelle: drei klar unterscheidbare Silhouetten.
   - Wespenstich (wasp):    kompakter gelb-schwarzer Koil-Karabiner
   - Drossel (scatter):     breiter orangefarbener Plasmalauncher
   - Langeder Atempause (rail): schlanke eisblaue Präzisionswaffe
   Klassisches Skript: window.NULLSPUR_WEAPON_MODELS.
   build(T, name) gibt eine THREE.Group zurück (Laufachse +Z, Mündung bei z≈+0.55,
   Kolben bei z≈-0.35, Breite ≈0.1 – passend zu den Charakter-Waffengruppen).
   apply(T, model, weaponName) hängt das Modell an die Waffengruppe einer
   gebauten Charakter-Figur (model.muzzle.parent) und blendet die Original-
   Meshes der Charakter-Waffe aus. */
(function () {
  'use strict';

  function std(T, color, opts) {
    opts = opts || {};
    return new T.MeshStandardMaterial({
      color: color,
      roughness: opts.roughness != null ? opts.roughness : 0.45,
      metalness: opts.metalness != null ? opts.metalness : 0.55,
      emissive: opts.emissive != null ? opts.emissive : 0x000000,
      emissiveIntensity: opts.emissiveIntensity != null ? opts.emissiveIntensity : 1
    });
  }

  function box(T, w, h, d, mat, x, y, z) {
    const m = new T.Mesh(new T.BoxGeometry(w, h, d), mat);
    m.position.set(x || 0, y || 0, z || 0);
    return m;
  }
  function cylZ(T, r1, r2, len, mat, x, y, z, seg) {
    const g = new T.CylinderGeometry(r1, r2, len, seg || 14);
    g.rotateX(Math.PI / 2);
    const m = new T.Mesh(g, mat);
    m.position.set(x || 0, y || 0, z || 0);
    return m;
  }
  function torus(T, r, tube, mat, x, y, z) {
    const m = new T.Mesh(new T.TorusGeometry(r, tube, 10, 28), mat);
    m.position.set(x || 0, y || 0, z || 0);
    return m;
  }

  /* ---- Wespenstich: kompakter gelb-schwarzer Karabiner ---- */
  function buildWasp(T) {
    const g = new T.Group();
    const yellow = std(T, 0xffd21e, { roughness: 0.35, metalness: 0.35 });
    const black = std(T, 0x17170f, { roughness: 0.6, metalness: 0.3 });
    const glow = std(T, 0xffe066, { emissive: 0xffc820, emissiveIntensity: 1.6, roughness: 0.3, metalness: 0.1 });
    const steel = std(T, 0x3a3a30, { roughness: 0.4, metalness: 0.8 });
    // Empfänger: gelber Kasten mit schwarzen Streifen
    g.add(box(T, 0.085, 0.10, 0.30, yellow, 0, 0, 0.02));
    g.add(box(T, 0.09, 0.028, 0.30, black, 0, 0.036, 0.02));
    g.add(box(T, 0.09, 0.022, 0.10, black, 0, -0.012, 0.10));
    // Kurzer Lauf + Mündung
    g.add(cylZ(T, 0.020, 0.024, 0.24, steel, 0, 0.012, 0.30));
    g.add(cylZ(T, 0.030, 0.026, 0.05, black, 0, 0.012, 0.44));
    g.add(torus(T, 0.026, 0.007, glow, 0, 0.012, 0.465));
    // Energiezelle (leuchtend) seitlich
    g.add(box(T, 0.016, 0.05, 0.09, glow, 0.05, 0.01, 0.02));
    g.add(box(T, 0.016, 0.05, 0.09, glow, -0.05, 0.01, 0.02));
    // Griff + kompakter Kolben
    const grip = box(T, 0.032, 0.10, 0.045, black, 0, -0.085, -0.06);
    grip.rotation.x = 0.28; g.add(grip);
    g.add(box(T, 0.05, 0.075, 0.16, black, 0, -0.005, -0.22));
    g.add(box(T, 0.055, 0.03, 0.05, yellow, 0, 0.02, -0.28));
    // Visier-Paneel
    g.add(box(T, 0.02, 0.014, 0.10, glow, 0, 0.062, 0.14));
    return g;
  }

  /* ---- Drossel: breiter orangefarbener Plasmalauncher ---- */
  function buildScatter(T) {
    const g = new T.Group();
    const orange = std(T, 0xff7a20, { roughness: 0.4, metalness: 0.4 });
    const dark = std(T, 0x241206, { roughness: 0.65, metalness: 0.3 });
    const glow = std(T, 0xffb060, { emissive: 0xff7a20, emissiveIntensity: 1.8, roughness: 0.3, metalness: 0.1 });
    const steel = std(T, 0x4a3020, { roughness: 0.45, metalness: 0.75 });
    // Breiter Zylinder-Körper
    g.add(cylZ(T, 0.062, 0.068, 0.30, orange, 0, 0.005, 0.06, 18));
    g.add(cylZ(T, 0.070, 0.062, 0.06, dark, 0, 0.005, -0.12, 18));
    // Große Mündungs-Ringe
    g.add(cylZ(T, 0.075, 0.055, 0.09, dark, 0, 0.005, 0.28, 18));
    g.add(torus(T, 0.062, 0.011, glow, 0, 0.005, 0.325));
    g.add(torus(T, 0.050, 0.008, steel, 0, 0.005, 0.30));
    // Plasma-Spulen (leuchtende Ringe um den Lauf)
    for (let i = 0; i < 3; i++) g.add(torus(T, 0.072, 0.007, glow, 0, 0.005, 0.0 + i * 0.085));
    // Seitlicher Trommel-Magazin-Zylinder
    const drum = cylZ(T, 0.052, 0.052, 0.05, dark, 0.062, -0.02, 0.02, 16);
    drum.rotation.y = Math.PI / 2; g.add(drum);
    // Achtung: g.add(...) gibt die Gruppe g zurück – die Drehung muss am Mesh gesetzt werden.
    const drumCore = cylZ(T, 0.030, 0.030, 0.055, glow, 0.062, -0.02, 0.02, 14);
    drumCore.rotation.y = Math.PI / 2; g.add(drumCore);
    // Breiter Griff + dickes Schaftende
    const grip = box(T, 0.04, 0.11, 0.055, dark, 0, -0.09, -0.05);
    grip.rotation.x = 0.24; g.add(grip);
    g.add(box(T, 0.075, 0.09, 0.14, orange, 0, 0.0, -0.24));
    g.add(box(T, 0.08, 0.035, 0.04, dark, 0, 0.01, -0.30));
    // Keine Drehung: wie Wespenstich und Langeder Atempause liegt die Laufachse auf +Z
    // (Mündung vorn, Kolben hinten). Eine Drehung um Y würde die Waffe quer stellen.
    return g;
  }

  /* ---- Langeder Atempause: schlanke eisblaue Präzisionswaffe ---- */
  function buildRail(T) {
    const g = new T.Group();
    const ice = std(T, 0x88ccff, { roughness: 0.25, metalness: 0.7 });
    const slate = std(T, 0x101c2a, { roughness: 0.5, metalness: 0.55 });
    const glow = std(T, 0xcfeaff, { emissive: 0x88ccff, emissiveIntensity: 2.0, roughness: 0.2, metalness: 0.1 });
    const steel = std(T, 0x2a3a4a, { roughness: 0.35, metalness: 0.85 });
    // Schmaler langer Lauf
    g.add(cylZ(T, 0.013, 0.016, 0.52, ice, 0, 0.012, 0.30, 12));
    g.add(cylZ(T, 0.020, 0.014, 0.05, steel, 0, 0.012, 0.545, 12));
    g.add(torus(T, 0.017, 0.005, glow, 0, 0.012, 0.555));
    // Schlanker Empfänger
    g.add(box(T, 0.045, 0.065, 0.26, slate, 0, 0.0, 0.0));
    g.add(box(T, 0.05, 0.02, 0.26, ice, 0, 0.036, 0.0));
    // Eisbleiche Leuchtlinie entlang des Laufs
    g.add(box(T, 0.008, 0.008, 0.44, glow, 0.026, 0.012, 0.24));
    g.add(box(T, 0.008, 0.008, 0.44, glow, -0.026, 0.012, 0.24));
    // Zielfernrohr: dünner Zylinder + leuchtende Linse
    g.add(cylZ(T, 0.020, 0.020, 0.16, slate, 0, 0.075, 0.06, 12));
    g.add(cylZ(T, 0.022, 0.018, 0.02, steel, 0, 0.075, 0.145, 12));
    g.add(cylZ(T, 0.015, 0.015, 0.006, glow, 0, 0.075, 0.152, 12));
    g.add(box(T, 0.012, 0.03, 0.02, steel, 0, 0.05, 0.02));
    g.add(box(T, 0.012, 0.03, 0.02, steel, 0, 0.05, 0.10));
    // Schlanker Griff + feiner Kolben
    const grip = box(T, 0.026, 0.09, 0.038, slate, 0, -0.075, -0.06);
    grip.rotation.x = 0.22; g.add(grip);
    g.add(box(T, 0.038, 0.055, 0.20, slate, 0, 0.005, -0.22));
    g.add(box(T, 0.042, 0.022, 0.05, ice, 0, 0.02, -0.30));
    return g;
  }

  const BUILDERS = { wasp: buildWasp, scatter: buildScatter, rail: buildRail };
  // Modell-Key aus NULLSPUR_WEAPONS.visuals auflösen, auch Direkt-Namen akzeptieren.
  function builderFor(T, name) {
    const W = window.NULLSPUR_WEAPONS;
    let key = name;
    if (W && W.visualOf && name) {
      const v = W.visualOf(name);
      if (v && v.model) key = v.model;
    }
    return BUILDERS[key] || null;
  }

  window.NULLSPUR_WEAPON_MODELS = {
    build: function (T, name) {
      const b = builderFor(T, name);
      return b ? b(T) : null;
    },
    // Waffe an eine gebaute Charakter-Figur hängen: Original-Meshes der
    // Charakter-Waffengruppe ausblenden, neues Modell anhängen.
    apply: function (T, model, weaponName) {
      if (!model || !T) return false;
      const b = builderFor(T, weaponName);
      if (!b) return false;
      const gun = (model.muzzle && model.muzzle.parent) ? model.muzzle.parent : model.holder || null;
      if (!gun) return false;
      // Original-Waffenmeshes verbergen (Charakter-Default-Waffe)
      for (const child of gun.children) {
        if (child.isMesh) child.visible = false;
        child.traverse && child.traverse(function (o) { if (o.isMesh) o.visible = false; });
      }
      const wm = b(T);
      gun.add(wm);
      return true;
    }
  };
})();