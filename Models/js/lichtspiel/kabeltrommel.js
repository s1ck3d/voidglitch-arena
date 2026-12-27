// lichtspiel-kabeltrommel.js
// Set-Dressing: schwere Studiokabel-Trommel (Ø 0,96 m, ca. 1,0 m hoch).
// Variante a: Holztrommel mit aufgewickeltem Gummikabel und Stecker auf dem
// Boden. Variante b: kleinere Trommel, obenauf ein Stromverteiler mit
// Steckdosen und Schaltern, Kabelringe hängen an der Seite.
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

export function createLichtspielCableDrum(variant = 'a') {
  const kind = variant === 'b' ? 'b' : 'a';
  const g = new THREE.Group();
  g.name = `Lichtspiel_Kabeltrommel_${kind}`;
  g.userData.collidable = false;

  const wood = mat('Kabeltrommel_Holz', 0x604736, 0.78, 0.04);
  const woodDark = mat('Kabeltrommel_Kern', 0x3e2d24, 0.82, 0.03);
  const rubber = mat('Kabeltrommel_Gummi', 0x1b1a1b, 0.86, 0.05);
  const brass = mat('Kabeltrommel_Messing', 0xa67d52, 0.42, 0.62);
  const ivory = mat('Kabeltrommel_Elfenbein', 0xdfcda9, 0.7, 0);
  const enamel = mat('Kabeltrommel_Gehaeuse', 0x2b2828, 0.55, 0.4);

  function spool(radius, flange, height) {
    for (const y of [flange / 2, height - flange / 2]) {
      add(g, 'Trommelflansch_' + y, new THREE.CylinderGeometry(radius, radius, flange, 24), wood, 0, y, 0);
    }
    add(g, 'Trommelkern', new THREE.CylinderGeometry(radius * 0.56, radius * 0.56, height - flange * 2, 18), woodDark, 0, height / 2, 0);
    // Flanschbohrungen / Muttern
    for (let k = 0; k < 6; k++) {
      const a = (k * Math.PI) / 3;
      add(g, 'Flanschmutter_' + k, new THREE.CylinderGeometry(0.028, 0.028, 0.022, 8), brass,
        Math.sin(a) * radius * 0.82, height + 0.004, Math.cos(a) * radius * 0.82);
    }
    // Flanschbretter (Fugenlinien auf der Oberseite)
    for (const off of [-0.45, 0.0, 0.45]) {
      add(g, 'Flanschbrett_' + off, new THREE.BoxGeometry(radius * 0.1, 0.012, radius * 1.9), woodDark,
        off * radius, height + 0.004, 0).rotation.y = 0.0;
    }
  }

  if (kind === 'a') {
    spool(0.48, 0.055, 0.95);
    for (let i = 0; i < 5; i++) {
      const coil = add(g, 'Kabelwicklung_' + i, new THREE.TorusGeometry(0.325, 0.05, 8, 26), rubber, 0, 0.22 + i * 0.125, 0);
      coil.rotation.x = Math.PI / 2;
      coil.rotation.z = i * 0.4;
    }
    const wrap = add(g, 'Kabelwicklung_kreuz', new THREE.TorusGeometry(0.34, 0.045, 8, 26), rubber, 0, 0.46, 0);
    wrap.rotation.set(Math.PI / 2, 0, 0.35);
    wrap.scale.set(1, 1, 1.04);
    // Kabelende mit Stecker auf dem Boden
    const trailA = add(g, 'Kabelende_a', new THREE.BoxGeometry(0.05, 0.035, 0.36), rubber, 0.36, 0.03, 0.42);
    trailA.rotation.y = 0.5;
    const trailB = add(g, 'Kabelende_b', new THREE.BoxGeometry(0.05, 0.035, 0.3), rubber, 0.22, 0.03, 0.67);
    trailB.rotation.y = -0.35;
    const plug = add(g, 'Stecker', new THREE.BoxGeometry(0.11, 0.07, 0.17), ivory, 0.12, 0.038, 0.86);
    plug.rotation.y = -0.35;
    add(g, 'Steckerstift_a', new THREE.CylinderGeometry(0.012, 0.012, 0.07, 6), brass, 0.1, 0.038, 0.96).rotation.x = Math.PI / 2;
    add(g, 'Steckerstift_b', new THREE.CylinderGeometry(0.012, 0.012, 0.07, 6), brass, 0.16, 0.038, 0.94).rotation.x = Math.PI / 2;
    add(g, 'Trommelgriff', new THREE.TorusGeometry(0.11, 0.022, 6, 14, Math.PI), brass, 0, 0.955, -0.26).rotation.x = 0.25;
  } else {
    spool(0.38, 0.05, 0.8);
    for (let i = 0; i < 3; i++) {
      const coil = add(g, 'Kabelwicklung_' + i, new THREE.TorusGeometry(0.25, 0.042, 8, 24), rubber, 0, 0.22 + i * 0.14, 0);
      coil.rotation.x = Math.PI / 2;
    }
    // Stromverteiler obenauf
    const boxY = 0.8 + 0.13;
    add(g, 'Verteilerkasten', new THREE.BoxGeometry(0.46, 0.26, 0.3), enamel, 0, boxY, 0);
    add(g, 'Verteilerfront', new THREE.BoxGeometry(0.42, 0.2, 0.02), ivory, 0, boxY, 0.155);
    for (const sx of [-1, 1]) {
      for (const sy of [-1, 1]) {
        add(g, 'Steckdose_' + sx + '_' + sy, new THREE.CylinderGeometry(0.046, 0.046, 0.024, 14), enamel,
          sx * 0.105, boxY + sy * 0.045, 0.17).rotation.x = Math.PI / 2;
        add(g, 'Steckdosenkern_' + sx + '_' + sy, new THREE.CylinderGeometry(0.022, 0.022, 0.03, 8), enamel,
          sx * 0.105, boxY + sy * 0.045, 0.178).rotation.x = Math.PI / 2;
      }
    }
    for (const sx of [-1, 1]) {
      add(g, 'Schalter_' + sx, new THREE.BoxGeometry(0.055, 0.03, 0.03), brass, sx * 0.15, boxY + 0.095, 0.16);
      add(g, 'Kontrolllampe_' + sx, new THREE.SphereGeometry(0.018, 8, 6), ivory, sx * 0.05, boxY + 0.095, 0.168);
    }
    add(g, 'Verteilergriff', new THREE.TorusGeometry(0.1, 0.02, 6, 14, Math.PI), brass, 0, boxY + 0.13, 0).rotation.y = Math.PI / 2;
    add(g, 'Verteilerkabel', new THREE.TorusGeometry(0.2, 0.03, 8, 18, Math.PI * 1.15), rubber, 0.3, 0.72, 0.02).rotation.set(0, Math.PI / 2, -0.4);
    const loop = add(g, 'Kabelring', new THREE.TorusGeometry(0.17, 0.03, 8, 20), rubber, -0.41, 0.42, 0.03);
    loop.rotation.y = Math.PI / 2;
    loop.rotation.z = 0.3;
  }

  return g;
}
