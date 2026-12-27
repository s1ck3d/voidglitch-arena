// lichtspiel-lichttraverse.js
// Set-Dressing: 14 m lange Hänge-Lichttraverse (Fachwerk 0,55 m), Ursprung
// mittig im Träger, Längsachse = X, Aufhängung nach oben. Leuchtet lokal nach
// unten (-Y) und leicht nach +Z. Die Glühkörper atmen über userData.pulse.
// Variante a: drei Emailleschirmlampen (Atelier-Pendelleuchten).
// Variante b: vier schwenkbare PAR-Scheinwerfer mit Blendschutz + Kugellampe.
import * as THREE from 'three';

const CACHE = {};
function mat(key, color, roughness, metalness, side) {
  if (!CACHE[key]) {
    const m = new THREE.MeshStandardMaterial({ color: color, roughness: roughness, metalness: metalness || 0 });
    m.name = key;
    if (side) { m.side = side; m.shadowSide = THREE.DoubleSide; }
    CACHE[key] = m;
  }
  return CACHE[key];
}

function add(parent, name, geo, material, x, y, z, cast) {
  const mesh = new THREE.Mesh(geo, material);
  mesh.name = name;
  mesh.position.set(x || 0, y || 0, z || 0);
  const shadow = cast === true;
  mesh.castShadow = shadow;
  mesh.receiveShadow = shadow;
  parent.add(mesh);
  return mesh;
}

export function createLichtspielLightTruss(variant = 'a') {
  const kind = variant === 'b' ? 'b' : 'a';
  const g = new THREE.Group();
  g.name = `Lichtspiel_Lichttraverse_${kind}`;
  g.userData.collidable = false;

  const iron = mat('Lichttraverse_Stahl', 0x25252a, 0.6, 0.6);
  const ironDark = mat('Lichttraverse_Stahl_tief', 0x161619, 0.7, 0.5);
  const enamel = mat('Lichttraverse_Emailleschirm', 0x2d3a31, 0.45, 0.1);
  const enamelIn = mat('Lichttraverse_Emaille_innen', 0xdfcda9, 0.6, 0.0, THREE.DoubleSide);
  const brass = mat('Lichttraverse_Messing', 0xa8804f, 0.36, 0.68);
  const cream = mat('Lichttraverse_Cremegehaeuse', 0xd6c3a0, 0.5, 0.12);

  const glow = new THREE.MeshStandardMaterial({
    color: 0xfff2d2, emissive: 0xffb45e, emissiveIntensity: 1.1, roughness: 0.3, side: THREE.DoubleSide,
  });
  glow.name = 'Lichttraverse_Glut';
  const pulses = [{ mat: glow, base: 1.1, amp: 0.1, speed: 1.3, phase: 0 }];

  // --- Fachwerkträger, Länge 14 m -------------------------------------------
  const half = 7.0;
  for (const sy of [-1, 1]) {
    for (const sz of [-1, 1]) {
      add(g, `Gurt_${sy}_${sz}`, new THREE.CylinderGeometry(0.028, 0.028, half * 2, 8), iron, 0, sy * 0.255, sz * 0.2).rotation.z = Math.PI / 2;
    }
  }
  const bays = 20;
  const bayLen = (half * 2) / bays;
  for (let i = 0; i <= bays; i++) {
    const x = -half + i * bayLen;
    add(g, 'Querriegel_' + i, new THREE.BoxGeometry(0.03, 0.03, 0.4), ironDark, x, 0.255, 0);
    add(g, 'Querriegel_unten_' + i, new THREE.BoxGeometry(0.03, 0.03, 0.4), ironDark, x, -0.255, 0);
    if (i < bays) {
      const mid = x + bayLen / 2;
      for (const sz of [-1, 1]) {
        add(g, 'Strebe_' + i + '_' + sz, new THREE.BoxGeometry(0.024, 0.024, 0.03), ironDark, mid, 0, sz * 0.2);
        const a = add(g, 'Diagonale_' + i + '_' + sz, new THREE.BoxGeometry(bayLen * 1.06, 0.022, 0.022), iron, mid, 0, sz * 0.2, false);
        a.rotation.z = (i % 2 ? 1 : -1) * Math.atan2(0.51, bayLen);
      }
      add(g, 'Laengsstrebe_' + i, new THREE.BoxGeometry(bayLen * 1.04, 0.022, 0.022), ironDark, mid, 0.255, 0.2);
    }
  }
  // Aufhängung
  for (const x of [-6.6, -2.2, 2.2, 6.6]) {
    add(g, 'Aufhaengung_' + x, new THREE.CylinderGeometry(0.016, 0.016, 0.55, 6), ironDark, x, 0.255 + 0.275, 0);
    add(g, 'Karabiner_' + x, new THREE.TorusGeometry(0.04, 0.012, 6, 10), brass, x, 0.82, 0, false);
  }
  // Kabelkette
  add(g, 'Kabelstrang', new THREE.CylinderGeometry(0.022, 0.022, 13.4, 6), ironDark, 0, 0.3, 0.12).rotation.z = Math.PI / 2;

  function pendant(x, scale) {
    const s = scale || 1;
    const p = new THREE.Group();
    p.name = 'Pendelleuchte_' + x;
    p.position.set(x, -0.34, 0);
    g.add(p);
    add(p, 'Pendelrohr', new THREE.CylinderGeometry(0.018, 0.018, 0.5 * s, 8), brass, 0, -0.25 * s, 0);
    add(p, 'Pendelkappe', new THREE.CylinderGeometry(0.055, 0.075, 0.06, 12), brass, 0, -0.02, 0);
    add(p, 'Schirm', new THREE.CylinderGeometry(0.085 * s, 0.38 * s, 0.32 * s, 18, 1, true), enamelIn, 0, -0.66 * s, 0);
    add(p, 'Schirmrand', new THREE.TorusGeometry(0.38 * s, 0.022 * s, 6, 20), enamel, 0, -0.82 * s, 0, false).rotation.x = Math.PI / 2;
    add(p, 'Schirmkappe', new THREE.CylinderGeometry(0.09 * s, 0.095 * s, 0.09 * s, 12), enamel, 0, -0.51 * s, 0);
    add(p, 'Gluehkolben', new THREE.SphereGeometry(0.115 * s, 12, 10), glow, 0, -0.78 * s, 0);
  }

  if (kind === 'a') {
    pendant(-5.0, 1.0);
    pendant(0, 1.0);
    pendant(5.0, 1.0);
  } else {
    for (const x of [-5.1, -1.7, 1.7, 5.1]) {
      const c = new THREE.Group();
      c.name = 'PAR_Scheinwerfer_' + x;
      c.position.set(x, -0.36, 0);
      c.rotation.x = 0.5;
      g.add(c);
      add(c, 'Buegel', new THREE.BoxGeometry(0.3, 0.03, 0.03), ironDark, 0, -0.02, 0);
      add(c, 'Buegelarm_a', new THREE.BoxGeometry(0.03, 0.26, 0.03), ironDark, -0.14, -0.12, 0);
      add(c, 'Buegelarm_b', new THREE.BoxGeometry(0.03, 0.26, 0.03), ironDark, 0.14, -0.12, 0);
      add(c, 'Gehaeuse', new THREE.CylinderGeometry(0.115, 0.125, 0.34, 16), cream, 0, -0.2, 0).rotation.x = Math.PI / 2;
      add(c, 'Gehaeuseheck', new THREE.CylinderGeometry(0.09, 0.115, 0.08, 16), ironDark, 0, -0.2, -0.2).rotation.x = Math.PI / 2;
      add(c, 'Linsenfassung', new THREE.TorusGeometry(0.105, 0.016, 6, 18), brass, 0, -0.2, 0.172, false);
      add(c, 'Streuscheibe', new THREE.CircleGeometry(0.1, 18), glow, 0, -0.2, 0.176, false);
      for (const a of [-1, 1]) {
        add(c, 'Blendtor_' + a, new THREE.BoxGeometry(0.19, 0.012, 0.1), ironDark, 0, -0.2 + a * 0.145, 0.235, false).rotation.x = a * 0.55;
        add(c, 'Blendfluegel_' + a, new THREE.BoxGeometry(0.012, 0.19, 0.1), ironDark, a * 0.145, -0.2, 0.235, false).rotation.z = a * -0.55;
      }
    }
    pendant(0, 0.8);
  }

  g.userData.pulse = pulses;
  return g;
}
