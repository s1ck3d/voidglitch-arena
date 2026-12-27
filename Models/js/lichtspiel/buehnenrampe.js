// lichtspiel-buehnenrampe.js
// Set-Dressing: Bühnenrampe (4,6 m lang, kollisionsfrei, Ursprung mittig auf
// dem Boden). Die Leuchtkörper zeigen lokal nach +Z (Blickrichtung Publikum).
// Variante a: sechs dunkle Blechblenden mit warmem Rampenlicht (Fußlichter).
// Variante b: fünf Messing-Standleuchten mit Milchglasgloben auf einer
// durchgehenden Sockelleiste.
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

export function createLichtspielStageRamp(variant = 'a') {
  const kind = variant === 'b' ? 'b' : 'a';
  const g = new THREE.Group();
  g.name = `Lichtspiel_Buehnenrampe_${kind}`;
  g.userData.collidable = false;

  const iron = mat('Buehnenrampe_Blech', 0x27262b, 0.62, 0.55);
  const ironDark = mat('Buehnenrampe_Blech_tief', 0x1a191d, 0.7, 0.5);
  const brass = mat('Buehnenrampe_Messing', 0xa8804f, 0.36, 0.68);
  const wood = mat('Buehnenrampe_Holz', 0x35251e, 0.7, 0.05);
  const glass = mat('Buehnenrampe_Milchglas', 0xe9dcc0, 0.35, 0.0);
  glass.emissive.setHex(0xffb45e);
  glass.emissiveIntensity = 0.45;

  const glow = new THREE.MeshStandardMaterial({
    color: 0xfff2d2, emissive: 0xffab4c, emissiveIntensity: 1.25, roughness: 0.3,
  });
  glow.name = 'Buehnenrampe_Licht';
  const pulses = [{ mat: glow, base: 1.25, amp: 0.12, speed: 1.6, phase: 0 }];
  if (kind === 'b') pulses.push({ mat: glass, base: 0.45, amp: 0.06, speed: 1.1, phase: 1.2 });

  if (kind === 'a') {
    add(g, 'Rampe_Sockel', new THREE.BoxGeometry(4.6, 0.12, 0.3), wood, 0, 0.06, 0);
    add(g, 'Rampe_Blendleiste', new THREE.BoxGeometry(4.6, 0.035, 0.05), brass, 0, 0.12, 0.15);
    for (let i = 0; i < 6; i++) {
      const x = -1.95 + i * 0.78;
      const h = new THREE.Group();
      h.name = 'Fusslicht_' + i;
      h.position.set(x, 0.12, 0.02);
      g.add(h);
      add(h, 'Gehaeuse', new THREE.BoxGeometry(0.42, 0.1, 0.24), ironDark, 0, 0.05, 0);
      add(h, 'Blende', new THREE.BoxGeometry(0.44, 0.045, 0.2), iron, 0, 0.21, 0.05).rotation.x = 0.62;
      add(h, 'Blendenzaun', new THREE.BoxGeometry(0.44, 0.06, 0.025), iron, 0, 0.25, 0.134);
      add(h, 'Lichtsaum', new THREE.BoxGeometry(0.38, 0.06, 0.02), glow, 0, 0.13, 0.118, false);
      add(h, 'Scharnier_a', new THREE.CylinderGeometry(0.016, 0.016, 0.05, 6), brass, -0.18, 0.15, -0.06).rotation.z = Math.PI / 2;
      add(h, 'Scharnier_b', new THREE.CylinderGeometry(0.016, 0.016, 0.05, 6), brass, 0.18, 0.15, -0.06).rotation.z = Math.PI / 2;
    }
  } else {
    add(g, 'Rampe_Sockel', new THREE.BoxGeometry(4.6, 0.16, 0.26), wood, 0, 0.08, 0);
    add(g, 'Rampe_Sockelprofil', new THREE.BoxGeometry(4.62, 0.04, 0.3), brass, 0, 0.17, 0);
    add(g, 'Rampe_Stange', new THREE.CylinderGeometry(0.022, 0.022, 4.3, 8), brass, 0, 0.36, 0).rotation.z = Math.PI / 2;
    for (let i = 0; i < 5; i++) {
      const x = -1.8 + i * 0.9;
      const l = new THREE.Group();
      l.name = 'Kugelleuchte_' + i;
      l.position.set(x, 0.16, 0);
      g.add(l);
      add(l, 'Staenderfuss', new THREE.CylinderGeometry(0.09, 0.12, 0.04, 12), brass, 0, 0.02, 0);
      add(l, 'Staender', new THREE.CylinderGeometry(0.03, 0.045, 0.34, 10), brass, 0, 0.21, 0);
      add(l, 'Kelch', new THREE.CylinderGeometry(0.085, 0.045, 0.07, 12), brass, 0, 0.4, 0);
      add(l, 'Globus', new THREE.SphereGeometry(0.13, 14, 10), glass, 0, 0.55, 0);
      add(l, 'Globusring', new THREE.TorusGeometry(0.132, 0.014, 6, 18), brass, 0, 0.55, 0, false).rotation.x = Math.PI / 2;
      add(l, 'Glutkern', new THREE.SphereGeometry(0.06, 8, 8), glow, 0, 0.55, 0, false);
    }
  }

  g.userData.pulse = pulses;
  return g;
}
