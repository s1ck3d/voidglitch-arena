// lichtspiel-filmrollen.js
// Set-Dressing: Filmrollen und Filmdosen (niedrig, ca. 0,6–0,7 m).
// Variante a: Stapel aus drei Blech-Filmdosen, eine lehnende und eine
// liegende Filmrolle, Filmstreifen-Ende auf dem Boden.
// Variante b: Lattenkiste mit stehenden Filmrollen, Dosen und Deckel.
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

export function createLichtspielFilmReels(variant = 'a') {
  const kind = variant === 'b' ? 'b' : 'a';
  const g = new THREE.Group();
  g.name = `Lichtspiel_Filmrollen_${kind}`;
  g.userData.collidable = false;

  const tin = mat('Filmrollen_Blech', 0x484446, 0.42, 0.62);
  const dark = mat('Filmrollen_Graphit', 0x262324, 0.55, 0.42);
  const brass = mat('Filmrollen_Messing', 0xa67d52, 0.4, 0.62);
  const label = mat('Filmrollen_Etikett', 0xe2d1ad, 0.85, 0);
  const film = mat('Filmrollen_Film', 0x2b1d19, 0.5, 0.15);
  const wood = mat('Filmrollen_Holz', 0x5c4334, 0.78, 0.04);

  function makeReel(name, radius) {
    const reel = new THREE.Group();
    reel.name = name;
    add(reel, name + '_Nabe', new THREE.CylinderGeometry(radius * 0.22, radius * 0.22, 0.06, 10), brass, 0, 0, 0).rotation.x = Math.PI / 2;
    for (let i = 0; i < 3; i++) {
      const spoke = add(reel, name + '_Speiche_' + i, new THREE.BoxGeometry(radius * 1.72, radius * 0.15, 0.022), dark, 0, 0, 0);
      spoke.rotation.z = (i * Math.PI) / 3;
    }
    add(reel, name + '_Kranz', new THREE.TorusGeometry(radius, 0.022, 6, 22), dark, 0, 0, 0);
    const wound = add(reel, name + '_Film', new THREE.CylinderGeometry(radius * 0.85, radius * 0.85, 0.036, 20), film, 0, 0, 0);
    wound.rotation.x = Math.PI / 2;
    add(reel, name + '_Achse', new THREE.CylinderGeometry(0.022, 0.022, 0.12, 8), brass, 0, 0, 0).rotation.x = Math.PI / 2;
    return reel;
  }

  function makeCan(name, radius, height, x, y, z, yaw) {
    const can = new THREE.Group();
    can.name = name;
    can.position.set(x, y, z);
    can.rotation.y = yaw || 0;
    g.add(can);
    add(can, name + '_Mantel', new THREE.CylinderGeometry(radius, radius, height, 20), tin, 0, 0, 0);
    add(can, name + '_Rand', new THREE.TorusGeometry(radius, 0.012, 6, 22), brass, 0, height / 2 - 0.006, 0).rotation.x = Math.PI / 2;
    add(can, name + '_Deckel', new THREE.CylinderGeometry(radius * 0.58, radius * 0.58, 0.008, 18), label, 0, height / 2 + 0.004, 0);
    add(can, name + '_Deckelring', new THREE.TorusGeometry(radius * 0.58, 0.008, 5, 20), dark, 0, height / 2 + 0.006, 0).rotation.x = Math.PI / 2;
    add(can, name + '_Verschluss', new THREE.BoxGeometry(0.05, height * 0.55, 0.035), brass, radius + 0.005, 0, 0);
    return can;
  }

  if (kind === 'a') {
    makeCan('Filmdose_unten', 0.28, 0.115, 0, 0.058, 0, 0.25);
    makeCan('Filmdose_mitte', 0.28, 0.115, 0.05, 0.174, 0.03, -0.5);
    makeCan('Filmdose_oben', 0.26, 0.105, -0.02, 0.285, -0.01, 0.8);
    const leaning = makeReel('Lehnende_Rolle', 0.25);
    leaning.position.set(0.5, 0.25, 0.02);
    leaning.rotation.set(0.06, 1.05, 0.2);
    g.add(leaning);
    const flat = makeReel('Liegende_Rolle', 0.23);
    flat.position.set(-0.44, 0.03, 0.36);
    flat.rotation.x = -Math.PI / 2;
    g.add(flat);
    // Filmstreifen-Ende, das sich aus der Rolle auf den Boden ringelt.
    const s1 = add(g, 'Filmstreifen_a', new THREE.BoxGeometry(0.044, 0.008, 0.42), film, 0.34, 0.012, 0.34);
    s1.rotation.y = 0.55;
    const s2 = add(g, 'Filmstreifen_b', new THREE.BoxGeometry(0.044, 0.008, 0.34), film, 0.08, 0.012, 0.56);
    s2.rotation.y = -0.3;
    const loop = add(g, 'Filmstreifen_schleife', new THREE.TorusGeometry(0.11, 0.022, 5, 14, Math.PI * 1.3), film, 0.2, 0.026, 0.4);
    loop.rotation.x = -Math.PI / 2;
    loop.rotation.z = 0.6;
    loop.scale.set(1, 1, 0.3);
    add(g, 'Etikett_klein', new THREE.BoxGeometry(0.16, 0.004, 0.1), label, -0.44, 0.03, 0.12).rotation.y = 0.3;
  } else {
    // Lattenkiste
    add(g, 'Kistenboden', new THREE.BoxGeometry(0.96, 0.05, 0.56), wood, 0, 0.045, 0);
    for (const sx of [-1, 1]) {
      for (const sz of [-1, 1]) {
        add(g, 'Kistenpfosten_' + sx + '_' + sz, new THREE.BoxGeometry(0.055, 0.44, 0.055), wood, sx * 0.455, 0.24, sz * 0.255);
      }
    }
    for (const sz of [-1, 1]) {
      for (let k = 0; k < 2; k++) {
        add(g, 'Kistenlatte_' + sz + '_' + k, new THREE.BoxGeometry(0.96, 0.14, 0.03), wood, 0, 0.15 + k * 0.2, sz * 0.265);
      }
    }
    for (const sx of [-1, 1]) {
      for (let k = 0; k < 2; k++) {
        add(g, 'Kistenseite_' + sx + '_' + k, new THREE.BoxGeometry(0.03, 0.14, 0.56), wood, sx * 0.465, 0.15 + k * 0.2, 0);
      }
    }
    for (const sz of [-1, 1]) {
      add(g, 'Kistenband_' + sz, new THREE.BoxGeometry(0.06, 0.45, 0.012), dark, 0.3, 0.24, sz * 0.285);
      add(g, 'Kistengriff_' + sz, new THREE.TorusGeometry(0.06, 0.014, 5, 12, Math.PI), brass, -0.2, 0.33, sz * 0.3).rotation.z = Math.PI;
    }
    const r1 = makeReel('Rolle_stehend_a', 0.2);
    r1.position.set(-0.24, 0.262, 0.02);
    r1.rotation.y = 0.12;
    g.add(r1);
    const r2 = makeReel('Rolle_stehend_b', 0.2);
    r2.position.set(0.08, 0.262, -0.03);
    r2.rotation.y = -0.1;
    g.add(r2);
    const r3 = makeReel('Rolle_angelehnt', 0.18);
    r3.position.set(0.33, 0.28, 0.31);
    r3.rotation.set(-0.45, 0.2, 0.05);
    g.add(r3);
    makeCan('Filmdose_oben', 0.15, 0.1, -0.3, 0.52, -0.05, 0.6);
    makeCan('Filmdose_Boden', 0.13, 0.09, 0.66, 0.047, 0.1, -0.4);
    makeCan('Filmdose_Boden_b', 0.13, 0.09, 0.68, 0.14, 0.04, 0.9);
  }

  return g;
}
