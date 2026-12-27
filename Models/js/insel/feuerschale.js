import * as THREE from 'three';

// Feuerschale am Strand: Dreifuß aus dunklem Metall, Schale mit glühender
// Holzkohle (emissive). Das Level ergänzt Partikel und Licht.
let materials;

function getMaterials() {
  if (materials) return materials;
  materials = {
    metall: new THREE.MeshStandardMaterial({
      color: 0x3a3236, roughness: 0.62, metalness: 0.55,
    }),
    rost: new THREE.MeshStandardMaterial({
      color: 0x54413a, roughness: 0.85, metalness: 0.2,
    }),
    holle: new THREE.MeshStandardMaterial({
      color: 0x241d1a, roughness: 0.96,
    }),
    glut: new THREE.MeshStandardMaterial({
      color: 0x1a0d08, emissive: new THREE.Color(0xff7a2a),
      emissiveIntensity: 1.6, roughness: 0.9,
    }),
  };
  return materials;
}

function mesh(name, geo, mat) {
  const m = new THREE.Mesh(geo, mat);
  m.name = name;
  m.castShadow = true;
  m.receiveShadow = true;
  return m;
}

export function createFeuerschale(variant = 'a') {
  const key = variant === 'b' ? 'b' : 'a';
  const mat = getMaterials();

  const schale = new THREE.Group();
  schale.name = `Feuerschale_${key}`;
  const gross = key === 'a';

  // --- Dreifuß: drei schräge Beine mit Ringhalterung -------------------------
  const beinGeo = new THREE.CylinderGeometry(0.035, 0.05, 1, 7);
  const beinLaenge = gross ? 0.85 : 0.68;
  for (let i = 0; i < 3; i++) {
    const winkel = i * (Math.PI * 2 / 3) + (gross ? 0.2 : 0.9);
    const bein = mesh(`Dreifussbein_${i + 1}`, beinGeo, mat.metall);
    bein.scale.y = beinLaenge;
    bein.position.set(
      Math.cos(winkel) * 0.2,
      beinLaenge / 2,
      Math.sin(winkel) * 0.2,
    );
    bein.rotation.set(
      Math.sin(winkel) * 0.32,
      0,
      -Math.cos(winkel) * 0.32,
    );
    schale.add(bein);
  }

  // Halterungsring für die Beine.
  const ring = mesh('Dreifussring', new THREE.TorusGeometry(0.27, 0.022, 6, 18), mat.metall);
  ring.position.y = beinLaenge * 0.52;
  ring.rotation.x = Math.PI / 2;
  schale.add(ring);

  // --- Schale: Halbkugel-Schale auf kurzem Hals ------------------------------
  const radius = gross ? 0.42 : 0.33;
  const halb = mesh('Feuerschale_Korpus', new THREE.SphereGeometry(radius, 18, 10, 0, Math.PI * 2, 0, Math.PI * 0.55), mat.metall);
  halb.position.y = beinLaenge + 0.06;
  schale.add(halb);

  const hals = mesh('Feuerschale_Hals', new THREE.CylinderGeometry(0.045, 0.06, 0.14, 8), mat.metall);
  hals.position.y = beinLaenge - 0.02;
  schale.add(hals);

  // --- Inhalt: Kohlebett mit glühenden Herzstücken ---------------------------
  const koehle = new THREE.Group();
  koehle.name = 'Kohlebett';
  const kugel = new THREE.SphereGeometry(1, 7, 5);
  const rand = (i) => {
    let s = (key === 'a' ? 911 : 379) + i * 37;
    return () => {
      s = (Math.imul(1664525, s) + 1013904223) >>> 0;
      return s / 4294967296;
    };
  };

  const dunkel = 9;
  for (let i = 0; i < dunkel; i++) {
    const r = rand(i);
    const stueck = mesh(`Kohle_${i + 1}`, kugel, i % 3 === 0 ? mat.glut : mat.holle);
    const winkel = r() * Math.PI * 2;
    const abstand = r() * radius * 0.62;
    stueck.position.set(
      Math.cos(winkel) * abstand,
      beinLaenge + radius * 0.62 + r() * 0.06,
      Math.sin(winkel) * abstand,
    );
    stueck.scale.set(0.07 + r() * 0.06, 0.05 + r() * 0.045, 0.07 + r() * 0.055);
    stueck.rotation.set(r() * Math.PI, r() * Math.PI, r() * Math.PI);
    koehle.add(stueck);
  }
  schale.add(koehle);

  // Rosteinsatz über der Schale (Seitenansicht: schräge Stäbe).
  const stabGeo = new THREE.CylinderGeometry(0.014, 0.014, radius * 1.7, 5);
  for (let i = 0; i < 5; i++) {
    const stab = mesh(`Roststab_${i + 1}`, stabGeo, mat.rost);
    stab.position.set(0, beinLaenge + radius * 0.86, 0);
    stab.rotation.z = Math.PI / 2;
    stab.rotation.y = i * (Math.PI / 5);
    schale.add(stab);
  }

  return schale;
}
