// lichtspiel-buehnenklavier.js
// Set-Dressing: Klavier für die Bühnen (1,5 × 0,62 m, ca. 1,6 m hoch).
// Variante a: offenes Salon-Pianino aus dunklem Mahagoni mit Elfenbeintasten,
// Messingpedalen, weinrotem Vorhangbrett und zwei Kerzenleuchtern (Flammen
// atmen über userData.pulse).
// Variante b: dasselbe Instrument unter einer staubgrauen Persenning
// („verhülltes Klavier“ für die Regenkulisse).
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

export function createLichtspielStagePiano(variant = 'a') {
  const kind = variant === 'b' ? 'b' : 'a';
  const g = new THREE.Group();
  g.name = `Lichtspiel_Salonfluegel_${kind}`;
  g.userData.collidable = false;

  const wood = mat('Buehnenklavier_Mahagoni', 0x45291f, 0.55, 0.08);
  const woodLight = mat('Buehnenklavier_Mahagoni_hell', 0x5f3a2a, 0.5, 0.1);
  const brass = mat('Buehnenklavier_Messing', 0xa8804f, 0.36, 0.68);
  const ivory = mat('Buehnenklavier_Elfenbein', 0xe6d7b6, 0.5, 0.0);
  const ebony = mat('Buehnenklavier_Ebenholz', 0x171414, 0.45, 0.1);
  const burgundy = mat('Buehnenklavier_Samt', 0x74263a, 0.82, 0);
  const wax = mat('Buehnenklavier_Wachs', 0xf1e2c2, 0.6, 0);
  const tarp = mat('Buehnenklavier_Persenning', 0x8b826c, 0.92, 0);
  const tarpDark = mat('Buehnenklavier_Persenning_tief', 0x6c6452, 0.94, 0);

  // --- Beine / Seitenteile (beide Varianten) ---------------------------------
  for (const s of [-1, 1]) {
    add(g, 'Seitenwange_' + s, new THREE.BoxGeometry(0.075, 0.62, 0.44), wood, s * 0.69, 0.31, -0.02);
    add(g, 'Fussrolle_' + s, new THREE.CylinderGeometry(0.05, 0.05, 0.05, 10), brass, s * 0.69, 0.03, 0.12).rotation.z = Math.PI / 2;
    add(g, 'Fussrolle_hinten_' + s, new THREE.CylinderGeometry(0.05, 0.05, 0.05, 10), brass, s * 0.69, 0.03, -0.16).rotation.z = Math.PI / 2;
  }

  if (kind === 'a') {
    let core;
    // Korpus
    add(g, 'Korpus', new THREE.BoxGeometry(1.46, 1.02, 0.48), wood, 0, 0.74, -0.05);
    add(g, 'Deckel', new THREE.BoxGeometry(1.5, 0.06, 0.54), woodLight, 0, 1.28, -0.04);
    add(g, 'Deckelkante', new THREE.BoxGeometry(1.52, 0.03, 0.05), wood, 0, 1.25, 0.225);
    add(g, 'Oberfront', new THREE.BoxGeometry(1.36, 0.5, 0.04), woodLight, 0, 1.0, 0.2);
    add(g, 'Frontintarsie', new THREE.BoxGeometry(1.1, 0.32, 0.02), wood, 0, 1.0, 0.226);
    add(g, 'Frontleiste', new THREE.BoxGeometry(1.36, 0.035, 0.03), brass, 0, 0.755, 0.225);
    // Tastatur
    add(g, 'Tastenboden', new THREE.BoxGeometry(1.46, 0.09, 0.3), woodLight, 0, 0.66, 0.26);
    add(g, 'Tastenbelag', new THREE.BoxGeometry(1.22, 0.03, 0.16), ivory, 0, 0.72, 0.3);
    add(g, 'Tastaturvorderkante', new THREE.BoxGeometry(1.24, 0.035, 0.025), wood, 0, 0.725, 0.385);
    for (let o = 0; o < 5; o++) {
      const base = -0.55 + o * 0.24;
      for (const off of [0.032, 0.066, 0.138, 0.172, 0.206]) {
        add(g, 'Obertaste_' + o + '_' + off, new THREE.BoxGeometry(0.022, 0.032, 0.095), ebony, base + off, 0.745, 0.275);
      }
    }
    for (const s of [-1, 1]) {
      add(g, 'Tastaturwange_' + s, new THREE.BoxGeometry(0.075, 0.13, 0.31), wood, s * 0.695, 0.79, 0.255);
    }
    // Notenpult mit aufgeschlagenem Notenblatt
    const desk = add(g, 'Notenpult', new THREE.BoxGeometry(0.86, 0.34, 0.025), wood, 0, 1.07, 0.195);
    desk.rotation.x = -0.28;
    const sheet = new THREE.Group();
    sheet.name = 'Notenblatt';
    sheet.position.set(0, 1.06, 0.215);
    sheet.rotation.x = -0.28;
    g.add(sheet);
    add(sheet, 'Notenpapier', new THREE.BoxGeometry(0.5, 0.3, 0.008), ivory, 0, 0, 0);
    for (let i = 0; i < 4; i++) {
      add(sheet, 'Notenzeile_' + i, new THREE.BoxGeometry(0.42, 0.007, 0.004), ebony, 0, 0.09 - i * 0.06, 0.006, false);
    }
    // Unterfront: Weinroter Vorhang + Pedale
    add(g, 'Vorhangbrett', new THREE.BoxGeometry(1.24, 0.32, 0.025), burgundy, 0, 0.4, 0.165);
    add(g, 'Pedalleier_a', new THREE.CylinderGeometry(0.018, 0.018, 0.26, 8), brass, -0.1, 0.2, 0.16);
    add(g, 'Pedalleier_b', new THREE.CylinderGeometry(0.018, 0.018, 0.26, 8), brass, 0.1, 0.2, 0.16);
    for (const s of [-1, 1]) {
      add(g, 'Pedal_' + s, new THREE.BoxGeometry(0.075, 0.025, 0.15), brass, s * 0.1, 0.055, 0.22);
    }
    // Kerzenleuchter auf dem Deckel (2 Flammen je Leuchter)
    const flame = new THREE.MeshStandardMaterial({
      color: 0xfff0c8, emissive: 0xffb14a, emissiveIntensity: 1.15, roughness: 0.3,
    });
    flame.name = 'Buehnenklavier_Kerzenflamme';
    for (const s of [-1, 1]) {
      const holder = new THREE.Group();
      holder.name = 'Kerzenleuchter_' + s;
      holder.position.set(s * 0.46, 1.31, 0.0);
      g.add(holder);
      add(holder, 'Leuchterfuss', new THREE.CylinderGeometry(0.03, 0.065, 0.09, 12), brass, 0, 0.045, 0);
      add(holder, 'Leuchterarm', new THREE.BoxGeometry(0.26, 0.02, 0.025), brass, 0, 0.105, 0);
      for (const a of [-1, 1]) {
        add(holder, 'Leuchtertasse_' + a, new THREE.CylinderGeometry(0.045, 0.028, 0.04, 10), brass, a * 0.11, 0.135, 0);
        add(holder, 'Kerze_' + a, new THREE.CylinderGeometry(0.02, 0.023, 0.14, 8), wax, a * 0.11, 0.215, 0);
        const fl = add(holder, 'Flamme_' + a, new THREE.SphereGeometry(0.027, 8, 8), flame, a * 0.11, 0.305, 0, false);
        fl.scale.set(0.72, 1.5, 0.72);
      }
    }
    g.userData.pulse = [{ mat: flame, base: 1.15, amp: 0.2, speed: 2.6, phase: 0 }];
    core = true;
    if (core) { /* Variante a vollständig */ }
  } else {
    // --- Verhülltes Klavier unter Persenning ----------------------------------
    add(g, 'Persenning_Korpus', new THREE.BoxGeometry(1.52, 1.0, 0.56), tarp, 0, 0.82, -0.02);
    add(g, 'Persenning_Dach', new THREE.BoxGeometry(1.36, 0.12, 0.46), tarp, 0, 1.37, -0.03);
    add(g, 'Persenning_First', new THREE.BoxGeometry(1.1, 0.07, 0.26), tarp, 0, 1.45, -0.03);
    add(g, 'Persenning_Front', new THREE.BoxGeometry(1.4, 0.62, 0.06), tarpDark, 0, 0.92, 0.28);
    add(g, 'Persenning_Front_wulst', new THREE.BoxGeometry(1.44, 0.34, 0.07), tarp, 0, 0.78, 0.295);
    add(g, 'Persenning_Schurz', new THREE.BoxGeometry(1.42, 0.5, 0.05), tarp, 0, 0.5, 0.27).rotation.x = 0.08;
    for (const s of [-1, 1]) {
      add(g, 'Persenning_Seite_' + s, new THREE.BoxGeometry(0.07, 0.96, 0.6), tarpDark, s * 0.76, 0.82, -0.02);
      add(g, 'Persenningzipfel_' + s, new THREE.BoxGeometry(0.12, 0.72, 0.08), tarp, s * 0.7, 0.62, 0.26).rotation.z = s * 0.05;
    }
    for (const x of [-0.38, 0.02, 0.4]) {
      add(g, 'Persenning_Falte_' + x, new THREE.BoxGeometry(0.06, 0.86, 0.022), tarpDark, x, 0.82, 0.318).rotation.z = 0.05;
    }
    add(g, 'Persenning_Schnur', new THREE.BoxGeometry(1.6, 0.045, 0.66), tarpDark, 0, 0.66, -0.02);
    add(g, 'Persenning_Knoten', new THREE.SphereGeometry(0.05, 8, 6), tarpDark, 0.3, 0.66, 0.33);
    add(g, 'Pedal_links', new THREE.BoxGeometry(0.075, 0.025, 0.15), brass, -0.1, 0.055, 0.22);
    add(g, 'Pedal_rechts', new THREE.BoxGeometry(0.075, 0.025, 0.15), brass, 0.1, 0.055, 0.22);
  }

  return g;
}
