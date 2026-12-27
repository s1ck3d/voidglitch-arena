// lichtspiel-regiestuhl.js
// Set-Dressing: Stuhl (Blickrichtung lokal +Z).
// Variante a: Regiestuhl mit Segeltuch-Sitz, weinroten Zierstreifen und
// gekreuzten Klappbeinen. Variante b: Salonstuhl mit weinrotem Samtpolster,
// dunklem Holzrahmen, Messingnägeln und Messingfüßen.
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

export function createLichtspielDirectorChair(variant = 'a') {
  const kind = variant === 'b' ? 'b' : 'a';
  const g = new THREE.Group();
  g.name = `Lichtspiel_Regiestuhl_${kind}`;
  g.userData.collidable = false;

  const wood = mat('Regiestuhl_Holz', 0x5c4334, 0.74, 0.05);
  const canvas = mat('Regiestuhl_Segeltuch', 0xe0cda6, 0.88, 0);
  const burgundy = mat('Regiestuhl_Samt', 0x74263a, 0.78, 0);
  const wineDark = mat('Regiestuhl_Samt_tief', 0x521a2a, 0.8, 0);
  const brass = mat('Regiestuhl_Messing', 0xa67d52, 0.4, 0.62);
  const dark = mat('Regiestuhl_Graphit', 0x262324, 0.55, 0.42);

  if (kind === 'a') {
    // Sitzfläche mit Rahmen
    add(g, 'Sitz', new THREE.BoxGeometry(0.52, 0.045, 0.44), canvas, 0, 0.465, 0);
    for (const sx of [-1, 1]) {
      const rail = add(g, 'Sitzholm_' + sx, new THREE.BoxGeometry(0.035, 0.045, 0.5), wood, sx * 0.275, 0.43, 0);
      rail.rotation.x = 0;
    }
    for (const sz of [-1, 1]) {
      add(g, 'Sitzquerholz_' + sz, new THREE.BoxGeometry(0.55, 0.045, 0.03), wood, 0, 0.43, sz * 0.245);
    }
    // Gekreuzte Klappbeine je Seite (X in der YZ-Ebene)
    for (const sx of [-1, 1]) {
      const legA = add(g, 'Klappbein_a_' + sx, new THREE.BoxGeometry(0.036, 0.84, 0.045), wood, sx * 0.285, 0.36, 0.0);
      legA.rotation.x = 0.42;
      const legB = add(g, 'Klappbein_b_' + sx, new THREE.BoxGeometry(0.036, 0.84, 0.045), wood, sx * 0.305, 0.36, 0.0);
      legB.rotation.x = -0.42;
      add(g, 'Niet_' + sx, new THREE.CylinderGeometry(0.026, 0.026, 0.012, 10), brass, sx * 0.33, 0.37, 0.0).rotation.z = Math.PI / 2;
      // Armlehne
      add(g, 'Armlehne_' + sx, new THREE.BoxGeometry(0.06, 0.035, 0.58), wood, sx * 0.3, 0.73, -0.01);
      add(g, 'Armstuetze_' + sx, new THREE.BoxGeometry(0.035, 0.2, 0.04), wood, sx * 0.3, 0.62, 0.24);
      // Rückenpfosten
      const post = add(g, 'Rueckenpfosten_' + sx, new THREE.BoxGeometry(0.036, 0.5, 0.042), wood, sx * 0.285, 0.95, -0.26);
      post.rotation.x = -0.1;
    }
    // Segeltuch-Rücken mit weinroten Streifen
    const back = new THREE.Group();
    back.name = 'Rueckentuch';
    back.position.set(0, 0.93, -0.25);
    back.rotation.x = -0.1;
    g.add(back);
    add(back, 'Rueckenflaeche', new THREE.BoxGeometry(0.52, 0.36, 0.035), canvas, 0, 0, 0);
    add(back, 'Zierstreifen_oben', new THREE.BoxGeometry(0.52, 0.05, 0.012), burgundy, 0, 0.085, 0.022);
    add(back, 'Zierstreifen_unten', new THREE.BoxGeometry(0.52, 0.05, 0.012), burgundy, 0, -0.085, 0.022);
    add(back, 'Rueckenholm_oben', new THREE.BoxGeometry(0.56, 0.04, 0.045), wood, 0, 0.19, -0.01);
  } else {
    // Salonstuhl: gedrechselte Beine, Samtpolster, Messingfußkappen
    for (const sx of [-1, 1]) {
      for (const sz of [-1, 1]) {
        add(g, 'Bein_' + sx + '_' + sz, new THREE.CylinderGeometry(0.036, 0.022, 0.45, 10), wood, sx * 0.225, 0.235, sz * 0.215);
        add(g, 'Fusskappe_' + sx + '_' + sz, new THREE.CylinderGeometry(0.027, 0.024, 0.05, 10), brass, sx * 0.225, 0.025, sz * 0.215);
      }
    }
    add(g, 'Sitzrahmen', new THREE.BoxGeometry(0.54, 0.07, 0.5), wood, 0, 0.48, 0);
    add(g, 'Sitzkissen', new THREE.BoxGeometry(0.49, 0.12, 0.46), burgundy, 0, 0.57, 0.0);
    add(g, 'Sitzkante', new THREE.BoxGeometry(0.5, 0.03, 0.475), wineDark, 0, 0.52, 0.0);
    for (const sx of [-1, 1]) {
      const stile = add(g, 'Rueckenholm_' + sx, new THREE.BoxGeometry(0.042, 0.66, 0.042), wood, sx * 0.235, 0.86, -0.24);
      stile.rotation.x = -0.1;
    }
    const back = new THREE.Group();
    back.name = 'Rueckenpolster';
    back.position.set(0, 0.92, -0.245);
    back.rotation.x = -0.1;
    g.add(back);
    add(back, 'Polster', new THREE.BoxGeometry(0.44, 0.5, 0.09), burgundy, 0, 0.0, 0.02);
    add(back, 'Polsterkante', new THREE.BoxGeometry(0.46, 0.52, 0.04), wineDark, 0, 0.0, -0.02);
    add(back, 'Rueckenleiste', new THREE.BoxGeometry(0.56, 0.075, 0.055), wood, 0, 0.3, -0.01);
    add(back, 'Nagelleiste', new THREE.BoxGeometry(0.46, 0.022, 0.014), brass, 0, 0.245, 0.062);
    add(back, 'Nagelleiste_unten', new THREE.BoxGeometry(0.46, 0.022, 0.014), brass, 0, -0.245, 0.062);
    add(g, 'Zierknopf', new THREE.SphereGeometry(0.035, 10, 8), brass, 0, 1.2, -0.275);
  }

  return g;
}
