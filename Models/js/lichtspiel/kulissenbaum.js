// lichtspiel-kulissenbaum.js
// Set-Dressing: bemalter Kulissenbaum (Theaterflach mit dunklem Rand und
// hölzernem A-Fuß, ca. 3,0–3,4 m hoch, 1–2 m breit, Bühnenseite +Z).
// Variante a: sommerliche Laubkrone aus drei überlappenden Scheiben.
// Variante b: schmale Zypresse mit zwei Bodengebüschen.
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

// Scheibe in der XY-Ebene (Dicke entlang z), optional oval (ry streckt y).
function disc(parent, name, radius, material, x, y, z, ry, cast) {
  const mesh = add(parent, name, new THREE.CylinderGeometry(radius, radius, 0.05, 22), material, x, y, z, cast);
  mesh.rotation.x = Math.PI / 2;
  if (ry && ry !== 1) mesh.scale.set(1, 1, ry);
  return mesh;
}

export function createLichtspielSceneryTree(variant = 'a') {
  const kind = variant === 'b' ? 'b' : 'a';
  const g = new THREE.Group();
  g.name = `Lichtspiel_Kulissenbaum_${kind}`;
  g.userData.collidable = false;

  const edge = mat('Kulissenbaum_Rand', 0x372c25, 0.9, 0);
  const mossDark = mat('Kulissenbaum_Moos_dunkel', 0x4a5a3f, 0.92, 0);
  const moss = mat('Kulissenbaum_Moos', 0x62734b, 0.92, 0);
  const mossLight = mat('Kulissenbaum_Moos_hell', 0x808f5d, 0.92, 0);
  const trunk = mat('Kulissenbaum_Stamm', 0x6b503a, 0.9, 0);
  const wood = mat('Kulissenbaum_Gestell', 0x352924, 0.82, 0.05);

  // --- Gemeinsames A-Gestell hinter dem Flach --------------------------------
  for (const s of [-1, 1]) {
    const leg = add(g, 'Gestellbein_' + s, new THREE.BoxGeometry(0.065, 1.3, 0.055), wood, s * 0.34, 0.63, -0.12);
    leg.rotation.x = 0.16;
  }
  const strut = add(g, 'Gestellstrebe', new THREE.BoxGeometry(0.06, 0.95, 0.05), wood, 0, 0.47, -0.255);
  strut.rotation.x = -0.3;
  add(g, 'Gestellquerholz', new THREE.BoxGeometry(0.8, 0.05, 0.045), wood, 0, 0.3, -0.16);

  if (kind === 'a') {
    // Dunkler Rand (ausgesägte Kontur)
    disc(g, 'Kontur_Krone', 0.74, edge, 0, 2.24, -0.045);
    disc(g, 'Kontur_links', 0.54, edge, -0.54, 1.86, -0.045);
    disc(g, 'Kontur_rechts', 0.54, edge, 0.54, 1.9, -0.045);
    add(g, 'Kontur_Stamm', new THREE.BoxGeometry(0.34, 1.5, 0.05), edge, 0, 0.78, -0.045);
    for (const s of [-1, 1]) {
      const root = add(g, 'Kontur_Wurzel_' + s, new THREE.BoxGeometry(0.12, 0.42, 0.05), edge, s * 0.2, 0.14, -0.045);
      root.rotation.z = -0.55 * s;
    }
    // Bemalte Krone
    disc(g, 'Krone', 0.66, moss, 0, 2.24, 0.0);
    disc(g, 'Krone_links', 0.46, mossDark, -0.5, 1.88, 0.0);
    disc(g, 'Krone_rechts', 0.46, moss, 0.5, 1.92, 0.0);
    disc(g, 'Krone_Licht', 0.32, mossLight, 0.12, 2.36, 0.02);
    disc(g, 'Krone_Licht_klein', 0.17, mossLight, -0.28, 2.0, 0.02);
    disc(g, 'Krone_Schatten', 0.2, mossDark, 0.46, 1.78, 0.03);
    // Stamm und Äste (bemalt)
    add(g, 'Stamm', new THREE.BoxGeometry(0.26, 1.56, 0.045), trunk, 0, 0.8, 0.0);
    for (const s of [-1, 1]) {
      const branch = add(g, 'Ast_' + s, new THREE.BoxGeometry(0.09, 0.5, 0.04), trunk, s * 0.2, 1.5, 0.005);
      branch.rotation.z = -0.6 * s;
      const root = add(g, 'Wurzel_' + s, new THREE.BoxGeometry(0.09, 0.38, 0.04), trunk, s * 0.18, 0.14, 0.0);
      root.rotation.z = -0.55 * s;
    }
    add(g, 'Stamm_Schatten', new THREE.BoxGeometry(0.07, 1.3, 0.052), wood, 0.07, 0.75, 0.004);
    // Einzelne bemalte Blätterpunkte
    const leaves = [[-0.42, 2.5, 0.09], [0.36, 2.62, 0.08], [-0.7, 1.95, 0.08], [0.72, 2.1, 0.08], [0.04, 1.86, 0.07]];
    for (let i = 0; i < leaves.length; i++) {
      disc(g, 'Blatt_' + i, leaves[i][2], i % 2 ? mossLight : mossDark, leaves[i][0], leaves[i][1], 0.036);
    }
    // Querlatte auf der Rückseite zur Versteifung
    add(g, 'Rueckenlatte', new THREE.BoxGeometry(1.35, 0.07, 0.04), wood, 0, 1.0, -0.06);
  } else {
    // Zypresse (schmale, hohe Kontur)
    disc(g, 'Kontur_Krone', 0.6, edge, 0, 1.92, -0.045, 2.3);
    disc(g, 'Kontur_Busch_links', 0.38, edge, -0.44, 0.42, -0.045);
    disc(g, 'Kontur_Busch_rechts', 0.32, edge, 0.4, 0.34, -0.045);
    add(g, 'Kontur_Stamm', new THREE.BoxGeometry(0.24, 0.62, 0.05), edge, 0, 0.32, -0.045);
    disc(g, 'Krone', 0.52, mossDark, 0, 1.92, 0.0, 2.3);
    disc(g, 'Krone_Licht', 0.27, moss, 0.05, 2.2, 0.02, 2.35);
    disc(g, 'Krone_Spitze', 0.13, mossLight, 0.02, 2.82, 0.036, 2.2);
    disc(g, 'Busch_links', 0.3, moss, -0.44, 0.42, 0.0);
    disc(g, 'Busch_links_Licht', 0.15, mossLight, -0.48, 0.5, 0.022);
    disc(g, 'Busch_rechts', 0.24, mossDark, 0.4, 0.34, 0.0);
    add(g, 'Stamm', new THREE.BoxGeometry(0.2, 0.7, 0.045), trunk, 0, 0.36, 0.0);
    add(g, 'Stamm_Schatten', new THREE.BoxGeometry(0.06, 0.55, 0.052), wood, 0.05, 0.32, 0.004);
    add(g, 'Rueckenlatte', new THREE.BoxGeometry(0.95, 0.07, 0.04), wood, 0, 0.95, -0.06);
    const tips = [[-0.14, 2.45, 0.07], [0.16, 2.62, 0.06], [-0.2, 1.86, 0.07], [0.22, 1.66, 0.06]];
    for (let i = 0; i < tips.length; i++) {
      disc(g, 'Nadelbusch_' + i, tips[i][2], i % 2 ? mossDark : mossLight, tips[i][0], tips[i][1], 0.04);
    }
  }

  return g;
}
