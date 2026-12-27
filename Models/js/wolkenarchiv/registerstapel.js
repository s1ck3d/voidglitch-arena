// wolkenarchiv-registerstapel.js
// Set-Dressing: Registerstapel – Aktenbände und Wetterkartenrollen.
// Variante a: Iriswagen mit zwei Stapelreihen und Rollen; Variante b: loser
// Stapel auf dem Boden mit Rollenkorb. Erzählt „Archiv im Umzug“ am Rand des
// Registergangs, ohne den Weg zu verstellen.
import * as THREE from 'three';

export function createRegisterStack(variant = 'a') {
  const kind = variant === 'b' ? 'b' : 'a';
  const g = new THREE.Group();
  g.name = `Wolkenarchiv_Registerstapel_${kind}`;

  const iris = new THREE.MeshStandardMaterial({ color: 0x3a2863, roughness: 0.55, metalness: 0.25 });
  iris.name = 'Registerstapel_Iris';
  const porcelain = new THREE.MeshStandardMaterial({ color: 0xf4f0f8, roughness: 0.42 });
  porcelain.name = 'Registerstapel_Porzellan';
  const lilac = new THREE.MeshStandardMaterial({ color: 0xc5b1dc, roughness: 0.5 });
  lilac.name = 'Registerstapel_Flieder';
  const pale = new THREE.MeshStandardMaterial({ color: 0xe6daf4, roughness: 0.5 });
  pale.name = 'Registerstapel_Blassflieder';
  const brass = new THREE.MeshStandardMaterial({ color: 0xdfb264, roughness: 0.34, metalness: 0.62 });
  brass.name = 'Registerstapel_Messing';
  const ink = new THREE.MeshStandardMaterial({ color: 0x2c1d47, roughness: 0.7 });
  ink.name = 'Registerstapel_Ruecken';

  function add(name, geo, mat, x, y, z, parent) {
    const mesh = new THREE.Mesh(geo, mat);
    mesh.name = name;
    mesh.position.set(x, y, z);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    (parent || g).add(mesh);
    return mesh;
  }

  // Aktenband: Buchblock (Material) mit Rückenstreifen (Iris) und Messingschild.
  function folio(name, x, y, z, w, h, d, ry, mat, parent) {
    const grp = new THREE.Group();
    grp.name = name;
    grp.position.set(x, y, z);
    grp.rotation.y = ry || 0;
    (parent || g).add(grp);
    add(name + '_Block', new THREE.BoxGeometry(w, h, d), mat, 0, 0, 0, grp);
    add(name + '_Ruecken', new THREE.BoxGeometry(w + 0.01, h * 0.92, 0.03), iris, 0, 0, d / 2 + 0.012, grp);
    add(name + '_Schild', new THREE.BoxGeometry(w * 0.32, h * 0.4, 0.015), brass, 0, 0, d / 2 + 0.03, grp);
    add(name + '_Deckel', new THREE.BoxGeometry(w * 1.02, 0.02, d * 1.02), mat === porcelain ? lilac : porcelain, 0, h / 2 + 0.01, -0.012, grp);
    return grp;
  }

  function scroll(name, x, y, z, ry, rz, len, r, parent) {
    const s = add(name, new THREE.CylinderGeometry(r, r, len, 10), lilac, x, y, z, parent);
    s.rotation.set(0, ry || 0, Math.PI / 2 + (rz || 0));
    const cap = add(name + '_Band', new THREE.CylinderGeometry(r * 1.06, r * 1.06, 0.035, 10), iris, 0, 0, 0, s);
    cap.castShadow = false;
    const seal = add(name + '_Siegel', new THREE.CylinderGeometry(r * 1.09, r * 1.09, 0.06, 10), brass, 0, len * 0.28, 0, s);
    seal.castShadow = false;
    return s;
  }

  if (kind === 'a') {
    // Iriswagen: Plattform, vier Messingräder, Schiebegriff.
    add('Wagen_Platte', new THREE.BoxGeometry(1.16, 0.07, 0.74), iris, 0, 0.30, 0);
    add('Wagen_Kante', new THREE.BoxGeometry(1.20, 0.035, 0.78), brass, 0, 0.345, 0);
    for (const sx of [-1, 1]) {
      for (const sz of [-1, 1]) {
        const wheel = add('Rad_' + sx + '_' + sz, new THREE.CylinderGeometry(0.115, 0.115, 0.055, 12), brass, sx * 0.44, 0.115, sz * 0.32);
        wheel.rotation.x = Math.PI / 2;
        add('Radnabe_' + sx + '_' + sz, new THREE.CylinderGeometry(0.04, 0.04, 0.07, 8), iris, sx * 0.44, 0.115, sz * 0.32).rotation.x = Math.PI / 2;
      }
    }
    add('Wagen_Achse', new THREE.CylinderGeometry(0.028, 0.028, 0.72, 8), iris, 0, 0.115, 0).rotation.x = Math.PI / 2;
    const bar = add('Wagen_Griff', new THREE.BoxGeometry(1.12, 0.045, 0.045), brass, 0, 0.86, -0.39);
    bar.castShadow = true;
    for (const sx of [-1, 1]) add('Wagen_Griffstange_' + sx, new THREE.CylinderGeometry(0.025, 0.025, 0.52, 8), iris, sx * 0.52, 0.60, -0.39);
    // Stapel links (drei Bände), Stapel rechts (zwei Bände + Rollen).
    folio('Band_1', -0.28, 0.42, 0.02, 0.44, 0.105, 0.58, 0.06, porcelain);
    folio('Band_2', -0.28, 0.53, 0.0, 0.42, 0.095, 0.56, -0.08, lilac);
    folio('Band_3', -0.29, 0.635, 0.03, 0.40, 0.10, 0.54, 0.13, pale);
    folio('Band_4', 0.27, 0.42, -0.05, 0.42, 0.105, 0.54, -0.05, lilac);
    folio('Band_5', 0.28, 0.535, -0.03, 0.40, 0.11, 0.52, 0.10, porcelain);
    for (let i = 0; i < 3; i++) {
      scroll('Rolle_' + i, 0.25 + (i - 1) * 0.075, 0.68 + (i === 1 ? 0.065 : 0), 0.10, 0.12 * (i - 1), 0, 0.62, 0.048);
    }
    add('Wagen_Band', new THREE.BoxGeometry(0.03, 0.07, 0.60), brass, 0.29, 0.68, -0.02);
  } else {
    // Loser Bodenstapel: fünf Bände unregelmäßig, daneben Rollenkorb.
    folio('Band_1', 0.0, 0.055, 0.0, 0.46, 0.11, 0.60, 0.1, porcelain);
    folio('Band_2', 0.03, 0.165, -0.02, 0.44, 0.10, 0.58, -0.16, lilac);
    folio('Band_3', -0.04, 0.272, 0.03, 0.43, 0.11, 0.56, 0.34, pale);
    folio('Band_4', 0.02, 0.382, 0.0, 0.40, 0.10, 0.52, -0.24, porcelain);
    folio('Band_5', -0.01, 0.487, 0.02, 0.36, 0.095, 0.48, 0.55, lilac);
    add('Korb_Fuss', new THREE.CylinderGeometry(0.24, 0.22, 0.05, 12), iris, 0.52, 0.025, 0.08);
    const korb = add('Rollenkorb', new THREE.CylinderGeometry(0.25, 0.20, 0.42, 12, 1, true), new THREE.MeshStandardMaterial({
      color: 0xb9a4d8, roughness: 0.6, side: THREE.DoubleSide,
    }), 0.52, 0.26, 0.08);
    korb.name = 'Korb_Wand';
    add('Korb_Ring_unten', new THREE.TorusGeometry(0.21, 0.02, 6, 14), brass, 0.52, 0.07, 0.08).rotation.x = Math.PI / 2;
    add('Korb_Ring_oben', new THREE.TorusGeometry(0.25, 0.025, 6, 14), brass, 0.52, 0.47, 0.08).rotation.x = Math.PI / 2;
    const dirs = [[0.03, 0.05, 0.3], [-0.05, 0.08, -0.5], [0.0, -0.07, 1.1], [0.05, -0.03, -1.2], [-0.03, -0.05, 0.1]];
    for (let i = 0; i < dirs.length; i++) {
      scroll('Korbrolle_' + i, 0.52 + dirs[i][0], 0.66 + (i === 1 ? 0.08 : 0), 0.08 + dirs[i][1], 0.1 * i, dirs[i][2] * 0.14, 0.70, 0.048);
    }
  }

  return g;
}
