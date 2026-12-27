// lichtspiel-requisitenkoffer.js
// Set-Dressing: Requisiten-/Kostümkoffer (ca. 1,0 × 0,6 m, bis 0,9 m hoch).
// Variante a: offener Schrankkoffer mit Stoffstapel, Kerzenleuchter, Drehbuch
// und Perlenkette, Deckel aufgestellt.
// Variante b: gestapeltes Gepäck aus Koffer, Handkoffer und Hutkassette.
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

export function createLichtspielPropTrunk(variant = 'a') {
  const kind = variant === 'b' ? 'b' : 'a';
  const g = new THREE.Group();
  g.name = `Lichtspiel_Requisitenkoffer_${kind}`;
  g.userData.collidable = false;

  const leather = mat('Requisitenkoffer_Leder', 0x5c3b2b, 0.72, 0.05);
  const leatherDark = mat('Requisitenkoffer_Leder_tief', 0x38241c, 0.75, 0.05);
  const brass = mat('Requisitenkoffer_Messing', 0xa8804f, 0.38, 0.65);
  const ivory = mat('Requisitenkoffer_Elfenbein', 0xe2d1ad, 0.8, 0);
  const burgundy = mat('Requisitenkoffer_Weinrot', 0x74263a, 0.8, 0);
  const amber = mat('Requisitenkoffer_Ocker', 0xbf8a4c, 0.82, 0);
  const wax = mat('Requisitenkoffer_Wachs', 0xf1e2c2, 0.6, 0);

  function cornerCaps(cx, halfW, top, halfD) {
    for (const sx of [-1, 1]) {
      for (const sz of [-1, 1]) {
        add(g, 'Eckbeschlag_unten_' + sx + '_' + sz, new THREE.BoxGeometry(0.075, 0.075, 0.075), brass, cx + sx * (halfW - 0.025), 0.04, sz * (halfD - 0.025));
        add(g, 'Eckbeschlag_oben_' + sx + '_' + sz, new THREE.BoxGeometry(0.075, 0.075, 0.075), brass, cx + sx * (halfW - 0.025), top - 0.04, sz * (halfD - 0.025));
      }
    }
  }

  if (kind === 'a') {
    // Kofferkasten
    add(g, 'Kofferkasten', new THREE.BoxGeometry(0.9, 0.4, 0.56), leather, 0, 0.2, 0);
    cornerCaps(0, 0.45, 0.4, 0.28);
    for (const sx of [-1, 1]) {
      add(g, 'Kofferriemen_' + sx, new THREE.BoxGeometry(0.07, 0.41, 0.575), leatherDark, sx * 0.24, 0.2, 0);
      add(g, 'Kofferschnalle_' + sx, new THREE.BoxGeometry(0.1, 0.06, 0.025), brass, sx * 0.24, 0.3, 0.292);
      add(g, 'Kofferschloss_' + sx, new THREE.BoxGeometry(0.07, 0.07, 0.03), brass, sx * 0.055, 0.37, 0.288);
    }
    add(g, 'Kofferraum', new THREE.BoxGeometry(0.84, 0.02, 0.5), leatherDark, 0, 0.405, 0);
    // Innen: Stoffstapel
    add(g, 'Stoff_weinrot', new THREE.BoxGeometry(0.36, 0.08, 0.3), burgundy, -0.2, 0.445, 0.05);
    add(g, 'Stoff_elfenbein', new THREE.BoxGeometry(0.33, 0.055, 0.27), ivory, -0.19, 0.51, 0.03).rotation.y = 0.08;
    add(g, 'Stoff_ocker', new THREE.BoxGeometry(0.28, 0.05, 0.23), amber, -0.17, 0.56, 0.01).rotation.y = -0.1;
    // Perlenkette auf dem Stoff
    for (let i = 0; i < 6; i++) {
      add(g, 'Perle_' + i, new THREE.SphereGeometry(0.026, 8, 6), ivory, -0.34 + i * 0.062, 0.598 + 0.012 * Math.sin(i * 1.3), 0.11 + 0.07 * Math.sin(i * 0.9));
    }
    // Kerzenleuchter
    add(g, 'Leuchterfuss', new THREE.CylinderGeometry(0.06, 0.075, 0.03, 14), brass, 0.3, 0.425, -0.1);
    add(g, 'Leuchterschaft', new THREE.CylinderGeometry(0.024, 0.03, 0.14, 10), brass, 0.3, 0.5, -0.1);
    add(g, 'Leuchtertasse', new THREE.CylinderGeometry(0.06, 0.035, 0.035, 12), brass, 0.3, 0.585, -0.1);
    add(g, 'Kerze', new THREE.CylinderGeometry(0.022, 0.024, 0.14, 10), wax, 0.3, 0.67, -0.1);
    // Drehbuch
    add(g, 'Drehbuchdecke', new THREE.BoxGeometry(0.27, 0.018, 0.33), leatherDark, 0.16, 0.44, 0.14).rotation.y = 0.25;
    add(g, 'Drehbuchseiten', new THREE.BoxGeometry(0.24, 0.04, 0.3), ivory, 0.16, 0.462, 0.14).rotation.y = 0.25;
    // Aufgestellter Deckel
    const lid = new THREE.Group();
    lid.name = 'Kofferdeckel';
    lid.position.set(0, 0.4, -0.28);
    lid.rotation.x = -1.85;
    g.add(lid);
    add(lid, 'Deckel', new THREE.BoxGeometry(0.9, 0.07, 0.4), leather, 0, 0, 0.2);
    add(lid, 'Deckelfutter', new THREE.BoxGeometry(0.82, 0.02, 0.32), ivory, 0, -0.044, 0.2);
    for (const sx of [-1, 1]) {
      add(lid, 'Deckelriemen_' + sx, new THREE.BoxGeometry(0.07, 0.08, 0.405), leatherDark, sx * 0.24, 0, 0.2);
    }
    add(lid, 'Deckelrand', new THREE.BoxGeometry(0.91, 0.03, 0.03), brass, 0, 0, 0.398);
  } else {
    // Gestapeltes Gepäck
    add(g, 'Reisekoffer_unten', new THREE.BoxGeometry(0.88, 0.36, 0.54), leather, 0, 0.18, 0);
    cornerCaps(0, 0.44, 0.36, 0.27);
    for (const sx of [-1, 1]) {
      add(g, 'Kofferriemen_' + sx, new THREE.BoxGeometry(0.065, 0.37, 0.555), leatherDark, sx * 0.25, 0.18, 0);
      add(g, 'Kofferschnalle_' + sx, new THREE.BoxGeometry(0.095, 0.055, 0.025), brass, sx * 0.25, 0.27, 0.282);
    }
    // Handkoffer schräg obendrauf
    const top = new THREE.Group();
    top.name = 'Handkoffer';
    top.position.set(0.02, 0.5, 0.0);
    top.rotation.y = 0.14;
    g.add(top);
    add(top, 'Handkoffer', new THREE.BoxGeometry(0.72, 0.27, 0.45), leatherDark, 0, 0, 0);
    for (const sx of [-1, 1]) {
      add(top, 'Handkofferriemen_' + sx, new THREE.BoxGeometry(0.06, 0.28, 0.465), leather, sx * 0.2, 0, 0);
      add(top, 'Handkofferschnalle_' + sx, new THREE.BoxGeometry(0.085, 0.05, 0.022), brass, sx * 0.2, 0.05, 0.236);
      add(top, 'Handkofferbeschlag_' + sx, new THREE.BoxGeometry(0.07, 0.07, 0.06), brass, sx * 0.33, 0.105, 0.195);
    }
    add(top, 'Tragebuegel', new THREE.TorusGeometry(0.09, 0.02, 6, 14, Math.PI), brass, 0, 0.15, 0).rotation.y = Math.PI / 2;
    // Hutkassette
    const hat = new THREE.Group();
    hat.name = 'Hutkassette';
    hat.position.set(0.02, 0.635, 0.0);
    top.add(hat);
    add(hat, 'Kassette', new THREE.CylinderGeometry(0.23, 0.23, 0.22, 22), ivory, 0, 0.13, 0);
    add(hat, 'Kassettenband', new THREE.CylinderGeometry(0.236, 0.236, 0.06, 22), burgundy, 0, 0.13, 0);
    add(hat, 'Kassettendeckel', new THREE.CylinderGeometry(0.245, 0.245, 0.035, 22), ivory, 0, 0.255, 0);
    add(hat, 'Kassettenschleife', new THREE.TorusGeometry(0.055, 0.022, 6, 12), burgundy, 0.06, 0.285, 0.02).rotation.x = Math.PI / 2;
    add(hat, 'Kassettenschleife_b', new THREE.TorusGeometry(0.055, 0.022, 6, 12), burgundy, -0.05, 0.285, -0.02).rotation.x = Math.PI / 2;
  }

  return g;
}
