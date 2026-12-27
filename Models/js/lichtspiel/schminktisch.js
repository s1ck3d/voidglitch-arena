// lichtspiel-schminktisch.js
// Set-Dressing: Schminkplatz mit beleuchtetem Spiegel (Bühnenseite +Z).
// Variante a: Hollywood-Schminktisch (1,6 m breit, 2,0 m hoch) mit dreiteiligem
// Spiegel, 13 Glühbirnen, Frisierhocker und Frisierutensilien.
// Variante b: freistehender Schwenkspiegel (Cheval) mit 6 Glühbirnen.
// Die Glühbirnen leuchten warm und atmen über userData.pulse.
import * as THREE from 'three';

const CACHE = {};
function mat(key, color, roughness, metalness, extra) {
  if (!CACHE[key]) {
    const cfg = Object.assign({ color: color, roughness: roughness, metalness: metalness || 0 }, extra || {});
    const m = new THREE.MeshStandardMaterial(cfg);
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

export function createLichtspielVanity(variant = 'a') {
  const kind = variant === 'b' ? 'b' : 'a';
  const g = new THREE.Group();
  g.name = `Lichtspiel_Schminktisch_${kind}`;
  g.userData.collidable = false;

  const wood = mat('Schminktisch_Holz', 0x5c4334, 0.72, 0.05);
  const woodDark = mat('Schminktisch_Holz_tief', 0x3c2b22, 0.78, 0.04);
  const brass = mat('Schminktisch_Messing', 0xa8804f, 0.38, 0.65);
  const ivory = mat('Schminktisch_Elfenbein', 0xe2d1ad, 0.78, 0.0);
  const burgundy = mat('Schminktisch_Samt', 0x74263a, 0.82, 0.0);
  const wineDark = mat('Schminktisch_Samt_tief', 0x521a2a, 0.84, 0.0);
  const mirror = mat('Schminktisch_Spiegel', 0xb9c2cc, 0.12, 0.82, { emissive: 0xffe2bb, emissiveIntensity: 0.24 });
  const bulb = new THREE.MeshStandardMaterial({
    color: 0xfff2d6, emissive: 0xffc67a, emissiveIntensity: 1.05, roughness: 0.3,
  });
  bulb.name = 'Schminktisch_Gluehbirne';

  function bulbAt(parent, name, x, y, z) {
    add(parent, name + '_Fassung', new THREE.CylinderGeometry(0.036, 0.042, 0.055, 10), brass, x, y, z - 0.035).rotation.x = Math.PI / 2;
    add(parent, name, new THREE.SphereGeometry(0.052, 12, 10), bulb, x, y, z, false);
  }

  if (kind === 'a') {
    // --- Tisch ---------------------------------------------------------------
    add(g, 'Tischplatte', new THREE.BoxGeometry(1.5, 0.06, 0.58), wood, 0, 0.83, 0);
    add(g, 'Tischzarge', new THREE.BoxGeometry(1.38, 0.1, 0.5), woodDark, 0, 0.76, 0);
    for (const sx of [-1, 1]) {
      for (const sz of [-1, 1]) {
        add(g, 'Tischbein_' + sx + '_' + sz, new THREE.CylinderGeometry(0.04, 0.028, 0.8, 10), wood, sx * 0.68, 0.4, sz * 0.22);
      }
      add(g, 'Schublade_' + sx, new THREE.BoxGeometry(0.42, 0.08, 0.025), ivory, sx * 0.36, 0.765, 0.256);
      add(g, 'Schubladenknopf_' + sx, new THREE.SphereGeometry(0.026, 8, 6), brass, sx * 0.36, 0.765, 0.276);
    }
    add(g, 'Tischboden', new THREE.BoxGeometry(1.24, 0.03, 0.4), woodDark, 0, 0.25, 0);
    add(g, 'Tischschuerze', new THREE.BoxGeometry(1.2, 0.32, 0.02), burgundy, 0, 0.5, 0.245);

    // --- Dreiteiliger Spiegel -------------------------------------------------
    add(g, 'Spiegelruecken', new THREE.BoxGeometry(1.06, 1.02, 0.05), woodDark, 0, 1.43, -0.21);
    add(g, 'Spiegelflaeche', new THREE.BoxGeometry(0.86, 0.84, 0.03), mirror, 0, 1.43, -0.172);
    for (const sy of [-1, 1]) {
      add(g, 'Spiegelrahmen_quer_' + sy, new THREE.BoxGeometry(0.94, 0.045, 0.055), brass, 0, 1.43 + sy * 0.435, -0.165);
    }
    for (const sx of [-1, 1]) {
      add(g, 'Spiegelrahmen_seit_' + sx, new THREE.BoxGeometry(0.045, 0.92, 0.055), brass, sx * 0.45, 1.43, -0.165);
      add(g, 'Spiegelfluegel_' + sx, new THREE.BoxGeometry(0.3, 0.88, 0.045), woodDark, sx * 0.68, 1.43, -0.13).rotation.y = -sx * 0.45;
      add(g, 'Spiegelfluegelglas_' + sx, new THREE.BoxGeometry(0.21, 0.72, 0.03), mirror, sx * 0.68 + 0.02 * sx, 1.43, -0.1).rotation.y = -sx * 0.45;
    }
    // Glühbirnen am Rahmen
    let bi = 0;
    for (const x of [-0.38, -0.19, 0, 0.19, 0.38]) bulbAt(g, 'Birne_oben_' + (bi++), x, 1.905, -0.115);
    for (const sx of [-1, 1]) {
      for (const y of [1.66, 1.43, 1.2]) bulbAt(g, 'Birne_seite_' + (bi++), sx * 0.5, y, -0.115);
    }
    for (const x of [-0.22, 0.22]) bulbAt(g, 'Birne_unten_' + (bi++), x, 0.975, -0.115);

    // --- Frisierutensilien ----------------------------------------------------
    add(g, 'Puderdose', new THREE.CylinderGeometry(0.085, 0.085, 0.05, 16), ivory, -0.46, 0.885, 0.08);
    add(g, 'Puderdosendeckel', new THREE.CylinderGeometry(0.088, 0.088, 0.016, 16), brass, -0.46, 0.92, 0.08);
    add(g, 'Parfuemflakon', new THREE.CylinderGeometry(0.045, 0.058, 0.13, 10), ivory, -0.06, 0.925, 0.12);
    add(g, 'Parfuemhals', new THREE.CylinderGeometry(0.018, 0.02, 0.035, 8), brass, -0.06, 1.005, 0.12);
    add(g, 'Parfuemstopfen', new THREE.SphereGeometry(0.032, 10, 8), burgundy, -0.06, 1.04, 0.12);
    add(g, 'Parfuemflakon_b', new THREE.CylinderGeometry(0.036, 0.048, 0.1, 10), burgundy, 0.1, 0.91, 0.05);
    add(g, 'Parfuemstopfen_b', new THREE.SphereGeometry(0.026, 10, 8), brass, 0.1, 0.975, 0.05);
    add(g, 'Haarbuerste_Griff', new THREE.CylinderGeometry(0.02, 0.026, 0.2, 8), wood, 0.44, 0.875, 0.06).rotation.z = Math.PI / 2;
    add(g, 'Haarbuerste_Borsten', new THREE.BoxGeometry(0.1, 0.035, 0.09), woodDark, 0.54, 0.87, 0.06);
    add(g, 'Brief', new THREE.BoxGeometry(0.22, 0.012, 0.15), ivory, 0.24, 0.866, 0.16).rotation.y = 0.3;

    // --- Frisierhocker (unter die Tischkante geschoben) -----------------------
    add(g, 'Hockerpolster', new THREE.CylinderGeometry(0.2, 0.22, 0.09, 16), burgundy, 0, 0.52, 0.32);
    add(g, 'Hockerkante', new THREE.CylinderGeometry(0.225, 0.225, 0.03, 16), wineDark, 0, 0.49, 0.32);
    for (let k = 0; k < 3; k++) {
      const a = (k * Math.PI * 2) / 3 + 0.5;
      add(g, 'Hockerbein_' + k, new THREE.CylinderGeometry(0.026, 0.02, 0.46, 8), wood,
        Math.sin(a) * 0.15, 0.24, 0.32 + Math.cos(a) * 0.15);
    }
  } else {
    // --- Schwenkspiegel (Cheval) ---------------------------------------------
    for (const sx of [-1, 1]) {
      add(g, 'Fussholm_' + sx, new THREE.BoxGeometry(0.07, 0.07, 0.62), wood, sx * 0.36, 0.07, 0);
      for (const sz of [-1, 1]) {
        add(g, 'Rolle_' + sx + '_' + sz, new THREE.SphereGeometry(0.05, 10, 8), brass, sx * 0.36, 0.05, sz * 0.27);
      }
      add(g, 'Pfosten_' + sx, new THREE.CylinderGeometry(0.034, 0.038, 1.78, 10), wood, sx * 0.38, 0.98, 0);
      add(g, 'Pfostenkappe_' + sx, new THREE.SphereGeometry(0.052, 10, 8), brass, sx * 0.38, 1.9, 0);
      add(g, 'Schwenkbolzen_' + sx, new THREE.CylinderGeometry(0.05, 0.05, 0.05, 12), brass, sx * 0.4, 1.15, 0).rotation.z = Math.PI / 2;
      add(g, 'Querholm_' + sx, new THREE.CylinderGeometry(0.022, 0.022, 0.5, 8), woodDark, sx * 0.38, 0.75, 0);
    }
    add(g, 'Unterholm', new THREE.CylinderGeometry(0.024, 0.024, 0.76, 8), wood, 0, 0.2, 0).rotation.z = Math.PI / 2;
    const frame = new THREE.Group();
    frame.name = 'Spiegelrahmen';
    frame.position.set(0, 1.15, 0);
    frame.rotation.x = -0.1;
    g.add(frame);
    add(frame, 'Rahmen', new THREE.BoxGeometry(0.68, 1.52, 0.06), woodDark, 0, 1.15 - 1.15, 0);
    add(frame, 'Rahmenglas', new THREE.BoxGeometry(0.56, 1.38, 0.03), mirror, 0, 0, 0.04);
    for (const sy of [-1, 1]) {
      add(frame, 'Rahmenleiste_quer_' + sy, new THREE.BoxGeometry(0.62, 0.045, 0.06), brass, 0, sy * 0.7, 0.05);
    }
    for (const sx of [-1, 1]) {
      add(frame, 'Rahmenleiste_seit_' + sx, new THREE.BoxGeometry(0.045, 1.42, 0.06), brass, sx * 0.29, 0, 0.05);
      add(frame, 'Rahmenbogen_' + sx, new THREE.TorusGeometry(0.16, 0.035, 6, 16, Math.PI), woodDark, sx * 0.14, 0.72, 0);
    }
    let bi = 0;
    for (const x of [-0.2, 0, 0.2]) bulbAt(frame, 'Birne_oben_' + (bi++), x, 0.635, 0.075);
    for (const x of [-0.2, 0, 0.2]) bulbAt(frame, 'Birne_unten_' + (bi++), x, -0.635, 0.075);
    add(frame, 'Spiegelknauf', new THREE.SphereGeometry(0.045, 10, 8), brass, 0, 0.86, 0);
  }

  g.userData.pulse = [{ mat: bulb, base: 1.05, amp: 0.1, speed: 1.4, phase: kind === 'b' ? 1.1 : 0 }];
  return g;
}
