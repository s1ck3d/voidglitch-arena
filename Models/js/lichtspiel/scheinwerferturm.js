// lichtspiel-scheinwerferturm.js
// Hero-Set-Dressing: großer Atelier-Scheinwerfer auf dreirädrigem Fahrgestell
// (ca. 4,2 m hoch, Lichtrichtung lokal +Z). Variante a: Trommelkopfscheinwerfer
// mit Flügeltüren und Fresnel-Linse; Variante b: Großflächen-Scheinwerfer mit
// 2×2-Linsenfeld. Die Linse leuchtet warm und atmet über userData.pulse.
import * as THREE from 'three';

const CACHE = {};
function mat(key, color, roughness, metalness) {
  if (!CACHE[key]) {
    const m = new THREE.MeshStandardMaterial({ color: color, roughness: roughness, metalness: metalness || 0 });
    m.name = key;
    CACHE[key] = m;
  }
  return CACHE[key];
}

function add(parent, name, geo, material, x, y, z, cast) {
  const mesh = new THREE.Mesh(geo, material);
  mesh.name = name;
  mesh.position.set(x || 0, y || 0, z || 0);
  const shadow = cast !== false;
  mesh.castShadow = shadow;
  mesh.receiveShadow = shadow;
  parent.add(mesh);
  return mesh;
}

export function createLichtspielSpotlightTower(variant = 'a') {
  const kind = variant === 'b' ? 'b' : 'a';
  const g = new THREE.Group();
  g.name = `Lichtspiel_Scheinwerferturm_${kind}`;
  g.userData.collidable = false;

  const frame = mat('Scheinwerferturm_Gestell', 0x2a2627, 0.6, 0.38);
  const iron = mat('Scheinwerferturm_Eisen', 0x1b1919, 0.55, 0.55);
  const brass = mat('Scheinwerferturm_Messing', 0xa47b52, 0.4, 0.62);
  const ivory = mat('Scheinwerferturm_Elfenbein', 0xdfcda9, 0.68, 0.0);
  const lens = new THREE.MeshStandardMaterial({
    color: 0xfff0d2, emissive: 0xffb45e, emissiveIntensity: 1.05, roughness: 0.25,
  });
  lens.name = 'Scheinwerferturm_Linse';

  // --- Fahrgestell: Nabe, drei schräge Arme, Rollen --------------------------
  add(g, 'Nabe', new THREE.CylinderGeometry(0.25, 0.31, 0.2, 12), frame, 0, 0.32, 0);
  for (let k = 0; k < 3; k++) {
    const ang = (k * Math.PI * 2) / 3 + Math.PI / 6;
    const arm = add(g, 'Fahrarm_' + k, new THREE.BoxGeometry(0.11, 0.09, 1.0), frame,
      Math.sin(ang) * 0.5, 0.23, Math.cos(ang) * 0.5);
    arm.rotation.y = ang;
    const brace = add(g, 'Fahrstrebe_' + k, new THREE.BoxGeometry(0.06, 0.06, 0.86), iron,
      Math.sin(ang) * 0.42, 0.38, Math.cos(ang) * 0.42);
    brace.rotation.y = ang;
    brace.rotation.x = -0.32;
    const wheelPivot = new THREE.Group();
    wheelPivot.name = 'Rollenhalter_' + k;
    wheelPivot.position.set(Math.sin(ang) * 0.96, 0.14, Math.cos(ang) * 0.96);
    wheelPivot.rotation.y = ang;
    g.add(wheelPivot);
    const wheel = add(wheelPivot, 'Rolle_' + k, new THREE.CylinderGeometry(0.14, 0.14, 0.08, 14), iron, 0, 0, 0);
    wheel.rotation.z = Math.PI / 2;
    const hub = add(wheelPivot, 'Rollemnabe_' + k, new THREE.CylinderGeometry(0.055, 0.055, 0.1, 10), brass, 0, 0, 0);
    hub.rotation.z = Math.PI / 2;
    const fork = add(wheelPivot, 'Rollengabel_' + k, new THREE.BoxGeometry(0.14, 0.2, 0.05), frame, 0, 0.16, 0);
    fork.rotation.y = 0;
  }
  add(g, 'Nabenkappe', new THREE.CylinderGeometry(0.12, 0.15, 0.08, 12), brass, 0, 0.44, 0);

  // --- Säule mit Kurbel und Klemmring ---------------------------------------
  add(g, 'Saeule_unten', new THREE.CylinderGeometry(0.072, 0.086, 1.5, 12), frame, 0, 1.2, 0);
  add(g, 'Klemmring', new THREE.CylinderGeometry(0.105, 0.105, 0.09, 12), brass, 0, 1.97, 0);
  add(g, 'Saeule_oben', new THREE.CylinderGeometry(0.052, 0.062, 1.12, 12), iron, 0, 2.55, 0);
  add(g, 'Kopfring', new THREE.CylinderGeometry(0.086, 0.086, 0.1, 12), brass, 0, 3.08, 0);
  const crankArm = add(g, 'Kurbelarm', new THREE.BoxGeometry(0.3, 0.035, 0.04), brass, 0.17, 2.08, 0.09);
  crankArm.rotation.z = 0.12;
  const crankKnob = add(g, 'Kurbelgriff', new THREE.CylinderGeometry(0.034, 0.034, 0.14, 8), ivory, 0.31, 2.1, 0.16);
  crankKnob.rotation.x = Math.PI / 2;

  // --- Joch (U-Bügel) ---------------------------------------------------------
  const headY = 3.62;
  const yokW = kind === 'b' ? 0.6 : 0.49;
  add(g, 'Joch_Quer', new THREE.BoxGeometry(yokW * 2 + 0.08, 0.08, 0.09), frame, 0, 3.13, 0);
  for (const s of [-1, 1]) {
    add(g, 'Joch_Arm_' + s, new THREE.BoxGeometry(0.075, 0.66, 0.1), frame, s * yokW, headY - 0.2, 0);
    const bolt = add(g, 'Joch_Bolzen_' + s, new THREE.CylinderGeometry(0.085, 0.085, 0.07, 12), brass, s * (yokW + 0.06), headY, 0);
    bolt.rotation.z = Math.PI / 2;
    const knob = add(g, 'Joch_Griff_' + s, new THREE.BoxGeometry(0.05, 0.05, 0.24), brass, s * (yokW + 0.1), headY - 0.16, 0);
    knob.rotation.z = 0.5 * s;
  }

  if (kind === 'a') {
    // --- Trommelkopf mit Flügeltüren und Fresnel-Linse ------------------------
    const drum = add(g, 'Lampentrommel', new THREE.CylinderGeometry(0.42, 0.42, 0.78, 22), frame, 0, headY, 0.02);
    drum.rotation.x = Math.PI / 2;
    const rear = add(g, 'Rueckdeckel', new THREE.CylinderGeometry(0.3, 0.35, 0.16, 18), iron, 0, headY, -0.42);
    rear.rotation.x = Math.PI / 2;
    for (let i = -1; i <= 1; i++) {
      add(g, 'Lueftungsschlitz_' + (i + 1), new THREE.BoxGeometry(0.32, 0.035, 0.03), brass, 0, headY + i * 0.11, -0.505);
    }
    add(g, 'Frontring', new THREE.TorusGeometry(0.42, 0.052, 10, 26), brass, 0, headY, 0.43);
    const glas = add(g, 'Fresnellinse', new THREE.CircleGeometry(0.385, 30), lens, 0, headY, 0.452, false);
    glas.material = lens;
    for (const r of [0.16, 0.27, 0.345]) {
      add(g, 'Fresnelstufe_' + r, new THREE.TorusGeometry(r, 0.014, 6, 26), ivory, 0, headY, 0.463, false);
    }
    // Flügeltüren (aufgeklappt, ca. 32° geöffnet)
    const open = 0.56;
    const topPivot = new THREE.Group();
    topPivot.position.set(0, headY + 0.42, 0.47);
    topPivot.rotation.x = open;
    g.add(topPivot);
    add(topPivot, 'Fluegel_oben', new THREE.BoxGeometry(0.7, 0.3, 0.026), frame, 0, 0.15, 0);
    const botPivot = new THREE.Group();
    botPivot.position.set(0, headY - 0.42, 0.47);
    botPivot.rotation.x = -open;
    g.add(botPivot);
    add(botPivot, 'Fluegel_unten', new THREE.BoxGeometry(0.7, 0.3, 0.026), frame, 0, -0.15, 0);
    for (const s of [-1, 1]) {
      const sidePivot = new THREE.Group();
      sidePivot.position.set(s * 0.42, headY, 0.47);
      sidePivot.rotation.y = -s * open;
      g.add(sidePivot);
      add(sidePivot, 'Fluegel_seite_' + s, new THREE.BoxGeometry(0.3, 0.7, 0.026), frame, s * 0.15, 0, 0);
      const hinge = add(sidePivot, 'Fluegelscharnier_' + s, new THREE.CylinderGeometry(0.022, 0.022, 0.72, 8), brass, 0, 0, 0);
      hinge.rotation.z = Math.PI / 2;
    }
    for (const s of [-1, 1]) {
      const grip = add(g, 'Tragegriff_' + s, new THREE.TorusGeometry(0.085, 0.02, 6, 12), brass, s * 0.46, headY, 0.0);
      grip.rotation.y = Math.PI / 2;
    }
  } else {
    // --- Großflächen-Scheinwerfer: 2×2-Linsenfeld im Kasten ------------------
    add(g, 'Lampenkasten', new THREE.BoxGeometry(1.02, 0.62, 0.5), frame, 0, headY, 0.02);
    add(g, 'Kastenhaube', new THREE.BoxGeometry(1.1, 0.05, 0.32), iron, 0, headY + 0.33, 0.06);
    const back = add(g, 'Kastenruecken', new THREE.BoxGeometry(0.86, 0.46, 0.05), iron, 0, headY, -0.24);
    back.rotation.y = 0;
    for (const sx of [-1, 1]) {
      for (const sy of [-1, 1]) {
        add(g, 'Flutlinse_' + sx + '_' + sy, new THREE.BoxGeometry(0.4, 0.22, 0.035), lens,
          sx * 0.235, headY + sy * 0.145, 0.285, false);
        add(g, 'Linsenrahmen_' + sx + '_' + sy, new THREE.BoxGeometry(0.45, 0.27, 0.02), brass,
          sx * 0.235, headY + sy * 0.145, 0.262);
      }
    }
    add(g, 'Mittelsteg', new THREE.BoxGeometry(0.045, 0.6, 0.04), brass, 0, headY, 0.3);
    const handle = add(g, 'Tragebuegel', new THREE.TorusGeometry(0.13, 0.024, 6, 14), brass, 0, headY + 0.42, 0.0);
    handle.rotation.x = 0.0;
    for (const s of [-1, 1]) {
      const side = add(g, 'Seitenlasche_' + s, new THREE.BoxGeometry(0.045, 0.4, 0.36), iron, s * 0.54, headY, 0.02);
      side.rotation.z = 0;
    }
  }

  // Sanftes Atmen der Linse (gilt auch für gebackene Klone, da Material geteilt).
  g.userData.pulse = [{ mat: lens, base: 1.05, amp: 0.14, speed: 1.05, phase: kind === 'b' ? 1.3 : 0 }];
  // Lokale Lampenmitte (für Lichtkegel-Berechnung im Builder).
  g.userData.lampLocal = [0, headY, 0.5];
  return g;
}
