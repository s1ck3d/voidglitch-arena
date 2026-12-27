// lichtspiel-projektor.js
// Set-Dressing/Erzählstück: Stummfilm-Projektor (Lichtrichtung lokal +Z).
// Variante a: Kinoprojektor auf Beistelltisch mit zwei Filmrollen;
// Variante b: Reisekino-Projektor auf Stativ mit einer großen Rolle.
// userData.update(t) dreht die Filmrollen (die Rollen sind als userData.dynamic
// markiert und bleiben ungebacken; der Körper darf gebacken werden); die
// Objektivlinse atmet über userData.pulse.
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

export function createLichtspielProjector(variant = 'a') {
  const kind = variant === 'b' ? 'b' : 'a';
  const g = new THREE.Group();
  g.name = `Lichtspiel_Projektor_${kind}`;
  g.userData.collidable = false;

  const wood = mat('Projektor_Holz', 0x5a4032, 0.72, 0.05);
  const dark = mat('Projektor_Graphit', 0x272324, 0.55, 0.4);
  const iron = mat('Projektor_Eisen', 0x1a1818, 0.5, 0.55);
  const brass = mat('Projektor_Messing', 0xa67d52, 0.4, 0.62);
  const film = mat('Projektor_Film', 0x2b1d19, 0.5, 0.15);
  const ivory = mat('Projektor_Etikett', 0xe2d1ad, 0.8, 0);
  const lens = new THREE.MeshStandardMaterial({
    color: 0xfff0d0, emissive: 0xffbe6e, emissiveIntensity: 0.95, roughness: 0.25,
  });
  lens.name = 'Projektor_Objektivlicht';

  function makeReel(name, radius) {
    const reel = new THREE.Group();
    reel.name = name;
    add(reel, name + '_Nabe', new THREE.CylinderGeometry(0.05, 0.05, 0.08, 10), brass, 0, 0, 0).rotation.x = Math.PI / 2;
    for (let i = 0; i < 3; i++) {
      const spoke = add(reel, name + '_Speiche_' + i, new THREE.BoxGeometry(radius * 1.72, 0.035, 0.022), brass, 0, 0, 0);
      spoke.rotation.z = (i * Math.PI) / 3;
    }
    add(reel, name + '_Kranz', new THREE.TorusGeometry(radius, 0.024, 6, 22), brass, 0, 0, 0);
    const wound = add(reel, name + '_Film', new THREE.CylinderGeometry(radius * 0.84, radius * 0.84, 0.035, 20), film, 0, 0, 0);
    wound.rotation.x = Math.PI / 2;
    add(reel, name + '_Achse', new THREE.CylinderGeometry(0.024, 0.024, 0.14, 8), iron, 0, 0, -0.04).rotation.x = Math.PI / 2;
    return reel;
  }

  let reelA, reelB;

  if (kind === 'a') {
    // --- Beistelltisch -------------------------------------------------------
    add(g, 'Tischplatte', new THREE.BoxGeometry(1.0, 0.06, 0.62), wood, 0, 0.84, 0);
    add(g, 'Tischzarge', new THREE.BoxGeometry(0.9, 0.09, 0.5), wood, 0, 0.77, 0);
    for (const sx of [-1, 1]) {
      for (const sz of [-1, 1]) {
        add(g, 'Tischbein_' + sx + '_' + sz, new THREE.CylinderGeometry(0.034, 0.026, 0.76, 10), wood, sx * 0.44, 0.4, sz * 0.24);
      }
    }
    add(g, 'Tischboden', new THREE.BoxGeometry(0.84, 0.035, 0.46), wood, 0, 0.3, 0);
    add(g, 'Schublade', new THREE.BoxGeometry(0.56, 0.09, 0.025), ivory, 0, 0.75, 0.262);
    add(g, 'Schubladenknopf', new THREE.SphereGeometry(0.028, 10, 8), brass, 0, 0.75, 0.285);
    // Filmdosen im Tischfach
    for (const sx of [-1, 1]) {
      add(g, 'Fachdose_' + sx, new THREE.CylinderGeometry(0.14, 0.14, 0.07, 16), iron, sx * 0.24, 0.355, 0.0);
      add(g, 'Fachdosenetikett_' + sx, new THREE.CylinderGeometry(0.085, 0.085, 0.012, 16), ivory, sx * 0.24, 0.395, 0.0);
    }

    // --- Projektorkörper -----------------------------------------------------
    add(g, 'Grundplatte', new THREE.BoxGeometry(0.52, 0.04, 0.42), brass, 0, 0.89, -0.02);
    const body = add(g, 'Lampenhaus', new THREE.BoxGeometry(0.4, 0.34, 0.38), dark, 0, 1.08, -0.04);
    body.rotation.x = 0;
    for (const sx of [-1, 1]) {
      add(g, 'Lueftungsrippe_' + sx, new THREE.BoxGeometry(0.022, 0.04, 0.26), brass, sx * 0.208, 1.1, -0.06);
      add(g, 'Lueftungsrippe_tief_' + sx, new THREE.BoxGeometry(0.022, 0.04, 0.26), brass, sx * 0.208, 1.01, -0.06);
    }
    add(g, 'Lampentuer', new THREE.BoxGeometry(0.3, 0.26, 0.03), iron, 0, 1.08, -0.245);
    add(g, 'Tuerknopf', new THREE.SphereGeometry(0.022, 8, 6), brass, 0.1, 1.08, -0.27);
    const barrel = add(g, 'Objektivtubus', new THREE.CylinderGeometry(0.055, 0.072, 0.36, 14), brass, 0, 1.1, 0.33);
    barrel.rotation.x = Math.PI / 2;
    add(g, 'Objektivring', new THREE.TorusGeometry(0.07, 0.018, 6, 16), iron, 0, 1.1, 0.51);
    add(g, 'Objektivlinse', new THREE.CircleGeometry(0.05, 16), lens, 0, 1.1, 0.516, false);
    add(g, 'Bildfenster', new THREE.BoxGeometry(0.2, 0.24, 0.06), brass, 0, 1.1, 0.16);
    for (const sx of [-0.1, 0.1]) {
      add(g, 'Filmschiene_' + sx, new THREE.BoxGeometry(0.03, 0.3, 0.04), iron, sx, 1.3, 0.17);
    }

    // --- Filmrollen auf Trägerarmen -----------------------------------------
    add(g, 'Rollentraeger', new THREE.BoxGeometry(0.05, 0.62, 0.08), iron, 0, 1.42, -0.2);
    const armA = add(g, 'Rollentraeger_vorn', new THREE.BoxGeometry(0.045, 0.05, 0.36), iron, 0, 1.72, -0.06);
    armA.rotation.x = -0.14;
    reelA = makeReel('Filmrolle_gross', 0.22);
    reelA.position.set(0, 1.7, 0.08);
    g.add(reelA);
    reelB = makeReel('Filmrolle_klein', 0.17);
    reelB.position.set(0, 1.62, -0.26);
    g.add(reelB);
    const strip = add(g, 'Filmstreifen', new THREE.BoxGeometry(0.034, 0.46, 0.008), film, 0.045, 1.44, 0.15);
    strip.rotation.z = 0.2;
  } else {
    // --- Reisekino: Stativ, Holzkasten, eine große Rolle ---------------------
    for (let k = 0; k < 3; k++) {
      const ang = (k * Math.PI * 2) / 3 + 0.4;
      const pivot = new THREE.Group();
      pivot.position.set(0, 1.02, 0);
      pivot.rotation.y = ang;
      g.add(pivot);
      const leg = add(pivot, 'Stativbein_' + k, new THREE.CylinderGeometry(0.026, 0.02, 1.16, 10), dark, 0.24, -0.52, 0);
      leg.rotation.z = 0.45;
      add(pivot, 'Stativfuss_' + k, new THREE.CylinderGeometry(0.05, 0.05, 0.03, 10), brass, 0.49, -1.02, 0);
      add(pivot, 'Stativstrebe_' + k, new THREE.BoxGeometry(0.04, 0.04, 0.04), iron, 0.28, -0.2, 0);
    }
    add(g, 'Stativkopf', new THREE.CylinderGeometry(0.075, 0.06, 0.16, 12), brass, 0, 1.08, 0);
    add(g, 'Reisetisch', new THREE.BoxGeometry(0.72, 0.06, 0.5), wood, 0, 1.17, 0);
    for (const sx of [-1, 1]) {
      add(g, 'Tischklammer_' + sx, new THREE.BoxGeometry(0.05, 0.1, 0.42), brass, sx * 0.3, 1.1, 0);
    }
    add(g, 'Kofferriemen', new THREE.BoxGeometry(0.74, 0.025, 0.055), film, 0, 1.205, 0.12);
    add(g, 'Kofferriemen_hinten', new THREE.BoxGeometry(0.74, 0.025, 0.055), film, 0, 1.205, -0.12);
    add(g, 'Grundplatte', new THREE.BoxGeometry(0.42, 0.035, 0.36), brass, 0, 1.22, 0.0);
    add(g, 'Lampenhaus', new THREE.BoxGeometry(0.34, 0.3, 0.34), dark, 0, 1.38, -0.03);
    add(g, 'Lampentuer', new THREE.BoxGeometry(0.24, 0.22, 0.03), iron, 0, 1.38, -0.215);
    for (const sy of [-0.06, 0.06]) {
      add(g, 'Lueftungsrippe_' + sy, new THREE.BoxGeometry(0.36, 0.028, 0.2), brass, 0, 1.38 + sy, -0.03);
    }
    const barrel = add(g, 'Objektivtubus', new THREE.CylinderGeometry(0.06, 0.075, 0.32, 14), brass, 0, 1.4, 0.29);
    barrel.rotation.x = Math.PI / 2;
    add(g, 'Objektivring', new THREE.TorusGeometry(0.074, 0.018, 6, 16), iron, 0, 1.4, 0.45);
    add(g, 'Objektivlinse', new THREE.CircleGeometry(0.054, 16), lens, 0, 1.4, 0.456, false);
    add(g, 'Bildfenster', new THREE.BoxGeometry(0.17, 0.21, 0.06), brass, 0, 1.4, 0.14);
    add(g, 'Rollentraeger', new THREE.BoxGeometry(0.05, 0.5, 0.07), iron, 0, 1.66, -0.16);
    const armTop = add(g, 'Rollentraeger_oben', new THREE.BoxGeometry(0.045, 0.05, 0.3), iron, 0, 1.9, -0.07);
    armTop.rotation.x = -0.12;
    reelA = makeReel('Filmrolle_gross', 0.23);
    reelA.position.set(0, 1.94, 0.04);
    g.add(reelA);
    reelB = makeReel('Filmrolle_klein', 0.13);
    reelB.position.set(0.0, 1.56, -0.27);
    g.add(reelB);
    // Dosenkorb am Stativ
    const can = add(g, 'Filmdose_haengend', new THREE.CylinderGeometry(0.13, 0.13, 0.3, 14), iron, 0.33, 0.62, 0.05);
    can.rotation.z = 0.15;
    add(g, 'Filmdosenband', new THREE.CylinderGeometry(0.135, 0.135, 0.05, 14), ivory, 0.33, 0.64, 0.05).rotation.z = 0.15;
  }

  // Bewegte Teile markieren: Der Builder nimmt nur diese Rollen vom statischen
  // Backen aus (eigene kleine Live-Gruppe), der ruhende Projektorkörper wird
  // gebacken und die update-Funktion dreht die Rollen weiter.
  if (reelA) reelA.userData.dynamic = true;
  if (reelB) reelB.userData.dynamic = true;

  // Filmrollen drehen (Sekundenzeit).
  g.userData.update = (t) => {
    if (reelA) reelA.rotation.z = -t * 1.7;
    if (reelB) reelB.rotation.z = -t * (kind === 'b' ? 2.1 : 2.5);
  };
  g.userData.pulse = [{ mat: lens, base: 0.95, amp: 0.1, speed: 2.2, phase: kind === 'b' ? 0.7 : 0 }];
  return g;
}
