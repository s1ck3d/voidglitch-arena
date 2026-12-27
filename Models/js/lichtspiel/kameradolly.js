// lichtspiel-kameradolly.js
// Set-Dressing: Stummfilm-Kamera (Objektiv lokal +Z).
// Variante a: 35-mm-Kamera mit zwei runden Filmmagazinen auf einem Dolly
// (Kamera-Wagen mit vier Rädern und Hubkurbel, ca. 2,05 m hoch).
// Variante b: leichtere Kamera mit einem Magazin auf hohem Stativ (ca. 2,0 m).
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

export function createLichtspielCameraDolly(variant = 'a') {
  const kind = variant === 'b' ? 'b' : 'a';
  const g = new THREE.Group();
  g.name = `Lichtspiel_Kameradolly_${kind}`;
  g.userData.collidable = false;

  const wood = mat('Kameradolly_Holz', 0x5a4032, 0.72, 0.05);
  const dark = mat('Kameradolly_Graphit', 0x272324, 0.52, 0.42);
  const iron = mat('Kameradolly_Eisen', 0x1a1818, 0.5, 0.56);
  const brass = mat('Kameradolly_Messing', 0xa67d52, 0.4, 0.62);
  const ivory = mat('Kameradolly_Elfenbein', 0xdfcda9, 0.68, 0);
  const glass = mat('Kameradolly_Glas', 0x1c2130, 0.12, 0.85);

  function magazine(name, radius, y, z) {
    const m = new THREE.Group();
    m.name = name;
    m.position.set(0, y, z);
    g.add(m);
    add(m, name + '_Trommel', new THREE.CylinderGeometry(radius, radius, 0.15, 22), dark, 0, 0, 0).rotation.z = Math.PI / 2;
    for (const sx of [-1, 1]) {
      add(m, name + '_Rand_' + sx, new THREE.CylinderGeometry(radius + 0.012, radius + 0.012, 0.02, 22), brass, sx * 0.075, 0, 0).rotation.z = Math.PI / 2;
      add(m, name + '_Nabe_' + sx, new THREE.CylinderGeometry(radius * 0.3, radius * 0.3, 0.028, 14), brass, sx * 0.09, 0, 0).rotation.z = Math.PI / 2;
    }
    return m;
  }

  if (kind === 'a') {
    // --- Dolly-Plattform mit vier Rollen -------------------------------------
    add(g, 'Dolly_Plattform', new THREE.BoxGeometry(1.05, 0.11, 1.5), dark, 0, 0.33, 0);
    for (const sx of [-1, 1]) {
      add(g, 'Dolly_Seitenholm_' + sx, new THREE.BoxGeometry(0.06, 0.14, 1.54), wood, sx * 0.53, 0.33, 0);
    }
    for (const sz of [-1, 1]) {
      add(g, 'Dolly_Stossstange_' + sz, new THREE.BoxGeometry(1.1, 0.12, 0.07), iron, 0, 0.33, sz * 0.77);
    }
    for (const sx of [-1, 1]) {
      for (const sz of [-1, 1]) {
        const wheel = add(g, 'Dolly_Rolle_' + sx + '_' + sz, new THREE.CylinderGeometry(0.17, 0.17, 0.09, 16), iron, sx * 0.56, 0.17, sz * 0.54);
        wheel.rotation.z = Math.PI / 2;
        const hub = add(g, 'Dolly_Rollennabe_' + sx + '_' + sz, new THREE.CylinderGeometry(0.06, 0.06, 0.11, 10), brass, sx * 0.56, 0.17, sz * 0.54);
        hub.rotation.z = Math.PI / 2;
        add(g, 'Dolly_Achshalter_' + sx + '_' + sz, new THREE.BoxGeometry(0.13, 0.2, 0.06), dark, sx * 0.56, 0.34, sz * 0.54);
      }
    }
    // --- Hubsäule mit Kurbel -------------------------------------------------
    add(g, 'Saeulenplatte', new THREE.BoxGeometry(0.34, 0.05, 0.38), brass, 0, 0.41, 0);
    add(g, 'Hubsaeule', new THREE.CylinderGeometry(0.075, 0.088, 0.72, 12), iron, 0, 0.78, 0);
    add(g, 'Saeulenkragen', new THREE.CylinderGeometry(0.1, 0.1, 0.07, 12), brass, 0, 0.62, 0);
    const crank = add(g, 'Hubkurbel', new THREE.TorusGeometry(0.12, 0.024, 6, 16), brass, 0.17, 0.86, 0.02);
    crank.rotation.y = Math.PI / 2;
    add(g, 'Kurbelspeiche_a', new THREE.BoxGeometry(0.025, 0.22, 0.03), brass, 0.17, 0.86, 0.02);
    add(g, 'Kurbelspeiche_b', new THREE.BoxGeometry(0.03, 0.03, 0.22), brass, 0.17, 0.86, 0.02);
    add(g, 'Kurbelknopf', new THREE.CylinderGeometry(0.03, 0.03, 0.12, 8), ivory, 0.22, 0.97, 0.11).rotation.x = Math.PI / 2;

    // --- Schwenkkopf ---------------------------------------------------------
    add(g, 'Kopfschale', new THREE.CylinderGeometry(0.15, 0.1, 0.11, 14), brass, 0, 1.19, 0);
    const panBar = add(g, 'Schwenkstange', new THREE.CylinderGeometry(0.018, 0.018, 0.58, 8), brass, 0.25, 1.24, 0.2);
    panBar.rotation.set(1.15, 0, -0.5);
    add(g, 'Schwenkgriff', new THREE.SphereGeometry(0.038, 10, 8), ivory, 0.47, 1.3, 0.5);

    // --- Kamerakörper --------------------------------------------------------
    add(g, 'Kamera_Grundplatte', new THREE.BoxGeometry(0.46, 0.05, 0.72), brass, 0, 1.27, 0.02);
    add(g, 'Kamera_Gehaeuse', new THREE.BoxGeometry(0.44, 0.4, 0.62), dark, 0, 1.48, 0.0);
    for (const sx of [-1, 1]) {
      add(g, 'Kamera_Seitenblech_' + sx, new THREE.BoxGeometry(0.03, 0.28, 0.44), ivory, sx * 0.225, 1.47, 0.0);
      add(g, 'Kamera_Seitenschraube_' + sx, new THREE.CylinderGeometry(0.035, 0.035, 0.04, 10), brass, sx * 0.245, 1.47, -0.12).rotation.z = Math.PI / 2;
    }
    add(g, 'Kamera_Rueckwand', new THREE.BoxGeometry(0.38, 0.34, 0.03), iron, 0, 1.48, -0.32);
    add(g, 'Kamera_Frontplatte', new THREE.BoxGeometry(0.42, 0.36, 0.03), iron, 0, 1.48, 0.32);
    add(g, 'Kamera_Sucher', new THREE.BoxGeometry(0.055, 0.055, 0.24), iron, 0.27, 1.62, 0.02);
    add(g, 'Kamera_Suchermuschel', new THREE.CylinderGeometry(0.045, 0.03, 0.05, 10), brass, 0.27, 1.62, -0.12).rotation.x = Math.PI / 2;
    magazine('Magazin_vorn', 0.185, 1.86, 0.19);
    magazine('Magazin_hinten', 0.185, 1.86, -0.17);

    const lens = add(g, 'Objektivtubus', new THREE.CylinderGeometry(0.075, 0.088, 0.26, 14), brass, 0, 1.48, 0.45);
    lens.rotation.x = Math.PI / 2;
    add(g, 'Objektivring', new THREE.TorusGeometry(0.088, 0.02, 6, 16), iron, 0, 1.48, 0.58);
    add(g, 'Objektivglas', new THREE.CircleGeometry(0.068, 16), glass, 0, 1.48, 0.585, false);
    add(g, 'Gegenlichtblende', new THREE.BoxGeometry(0.4, 0.3, 0.12), dark, 0, 1.48, 0.69);
    add(g, 'Blendenschirm_oben', new THREE.BoxGeometry(0.4, 0.02, 0.14), iron, 0, 1.645, 0.76).rotation.x = 0.35;
    add(g, 'Blendenschirm_unten', new THREE.BoxGeometry(0.4, 0.02, 0.14), iron, 0, 1.315, 0.76).rotation.x = -0.35;
    add(g, 'Kamera_Kurbel', new THREE.BoxGeometry(0.04, 0.04, 0.16), brass, 0.26, 1.38, -0.24);
    add(g, 'Kamera_Kurbelgriff', new THREE.CylinderGeometry(0.026, 0.026, 0.1, 8), ivory, 0.3, 1.38, -0.31).rotation.z = Math.PI / 2;
  } else {
    // --- Hohes Stativ --------------------------------------------------------
    for (let k = 0; k < 3; k++) {
      const ang = (k * Math.PI * 2) / 3 + 0.5;
      const pivot = new THREE.Group();
      pivot.position.set(0, 1.12, 0);
      pivot.rotation.y = ang;
      g.add(pivot);
      const leg = add(pivot, 'Stativbein_' + k, new THREE.CylinderGeometry(0.028, 0.022, 1.3, 10), dark, 0.27, -0.58, 0);
      leg.rotation.z = 0.44;
      add(pivot, 'Stativfuss_' + k, new THREE.CylinderGeometry(0.055, 0.055, 0.035, 10), brass, 0.55, -1.14, 0);
      add(pivot, 'Stativklemmung_' + k, new THREE.CylinderGeometry(0.04, 0.04, 0.06, 8), brass, 0.14, 0.02, 0);
    }
    const spreader = add(g, 'Spreizring', new THREE.TorusGeometry(0.3, 0.02, 6, 20), brass, 0, 0.42, 0);
    spreader.rotation.x = Math.PI / 2;
    for (let k = 0; k < 3; k++) {
      const ang = (k * Math.PI * 2) / 3 + 0.5;
      const spoke = add(g, 'Spreizspeiche_' + k, new THREE.BoxGeometry(0.03, 0.03, 0.42), iron, Math.sin(ang) * 0.2, 0.42, Math.cos(ang) * 0.2);
      spoke.rotation.y = ang;
    }
    add(g, 'Stativkopf', new THREE.CylinderGeometry(0.085, 0.06, 0.22, 12), brass, 0, 1.16, 0);
    add(g, 'Stativgriff', new THREE.CylinderGeometry(0.02, 0.02, 0.5, 8), brass, 0.3, 1.14, 0.12).rotation.set(1.2, 0, -0.5);
    add(g, 'Kopfschale', new THREE.CylinderGeometry(0.14, 0.09, 0.09, 14), dark, 0, 1.31, 0);

    // --- Leichtere Kamera mit einem Magazin ---------------------------------
    add(g, 'Kamera_Grundplatte', new THREE.BoxGeometry(0.38, 0.05, 0.58), brass, 0, 1.38, 0.02);
    add(g, 'Kamera_Gehaeuse', new THREE.BoxGeometry(0.34, 0.3, 0.48), dark, 0, 1.55, 0.0);
    add(g, 'Kamera_Seitenblech', new THREE.BoxGeometry(0.03, 0.2, 0.34), ivory, 0.175, 1.55, 0.0);
    add(g, 'Kamera_Seitenblech_b', new THREE.BoxGeometry(0.03, 0.2, 0.34), ivory, -0.175, 1.55, 0.0);
    add(g, 'Kamera_Frontplatte', new THREE.BoxGeometry(0.33, 0.28, 0.03), iron, 0, 1.55, 0.25);
    add(g, 'Kamera_Rueckwand', new THREE.BoxGeometry(0.3, 0.26, 0.03), iron, 0, 1.55, -0.25);
    magazine('Magazin', 0.21, 1.88, -0.02);
    const lens = add(g, 'Objektivtubus', new THREE.CylinderGeometry(0.07, 0.082, 0.28, 14), brass, 0, 1.55, 0.37);
    lens.rotation.x = Math.PI / 2;
    add(g, 'Sonnenblende', new THREE.CylinderGeometry(0.14, 0.085, 0.2, 14, 1, true), iron, 0, 1.55, 0.58);
    add(g, 'Sonnenblende_hinter', new THREE.CylinderGeometry(0.14, 0.085, 0.2, 14, 1, true), iron, 0, 1.55, 0.58).rotation.x = Math.PI;
    add(g, 'Objektivglas', new THREE.CircleGeometry(0.062, 16), glass, 0, 1.55, 0.5, false);
    add(g, 'Kamera_Sucher', new THREE.BoxGeometry(0.05, 0.05, 0.22), iron, 0.2, 1.7, 0.05);
    add(g, 'Kamera_Kurbel', new THREE.BoxGeometry(0.04, 0.04, 0.14), brass, -0.2, 1.48, -0.18);
  }

  return g;
}
