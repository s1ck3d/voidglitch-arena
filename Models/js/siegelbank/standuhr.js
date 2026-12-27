import * as THREE from 'three';

// Deko: Art-déco-Standuhr (Gehäuse mit Zifferblatt und Pendel-Schlitz),
// 2,6 m hoch, 0,7 m breit. Rostfreies Solid im Builder (top 2,6).
// Variante a = Palisander mit Messing, b = Nussholz dunkler.
export function createSiegelbankGrandfatherClock(variant = 'a') {
  const m = new THREE.Group();
  m.name = 'Siegelbank-Standuhr';

  const wood = new THREE.MeshStandardMaterial({ color: variant === 'b' ? 0x3f2c1e : 0x5b3f28, roughness: 0.6 });
  wood.name = 'Standuhr_Holz';
  const brass = new THREE.MeshStandardMaterial({ color: 0xb08d57, roughness: 0.3, metalness: 0.85 });
  brass.name = 'Standuhr_Messing';
  const face = new THREE.MeshStandardMaterial({ color: 0xf2ead6, roughness: 0.4 });
  face.name = 'Standuhr_Zifferblatt';
  const glass = new THREE.MeshStandardMaterial({ color: 0x2a2c30, roughness: 0.1, metalness: 0.3, transparent: true, opacity: 0.5 });
  glass.name = 'Standuhr_Glas';

  function mesh(name, geometry, surface, parent, x, y, z) {
    const part = new THREE.Mesh(geometry, surface);
    part.name = name;
    part.position.set(x, y, z);
    part.castShadow = true;
    part.receiveShadow = true;
    (parent || m).add(part);
    return part;
  }

  // Gehäuse: Sockel, Korpus, Kapitell.
  mesh('Sockel', new THREE.BoxGeometry(0.78, 0.16, 0.42), wood, null, 0, 0.08, 0);
  mesh('Korpus', new THREE.BoxGeometry(0.6, 1.9, 0.34), wood, null, 0, 1.1, 0);
  mesh('Kapitell', new THREE.BoxGeometry(0.7, 0.2, 0.4), wood, null, 0, 2.14, 0);
  mesh('Kapitellabschluss', new THREE.BoxGeometry(0.5, 0.12, 0.32), wood, null, 0, 2.3, 0);
  // Zinnenartige Art-déco-Aufsätze.
  mesh('Aufsatz', new THREE.BoxGeometry(0.1, 0.16, 0.26), wood, null, -0.18, 2.44, 0);
  mesh('Aufsatz', new THREE.BoxGeometry(0.1, 0.16, 0.26), wood, null, 0.18, 2.44, 0);

  // Zifferblatt mit Messingkranz.
  mesh('Blattrand', new THREE.CylinderGeometry(0.26, 0.26, 0.05, 18), brass, null, 0, 1.98, 0.18).rotation.x = Math.PI / 2;
  mesh('Zifferblatt', new THREE.CylinderGeometry(0.23, 0.23, 0.04, 18), face, null, 0, 1.98, 0.2).rotation.x = Math.PI / 2;
  // Zeiger.
  mesh('Zeiger gross', new THREE.BoxGeometry(0.03, 0.16, 0.015), brass, null, 0, 2.03, 0.225);
  mesh('Zeiger klein', new THREE.BoxGeometry(0.12, 0.025, 0.015), brass, null, 0.045, 1.98, 0.225).rotation.z = 0.5;
  // Uhrschlüssel-Ornament oben.
  mesh('Kranzornament', new THREE.SphereGeometry(0.06, 8, 6), brass, null, 0, 2.38, 0.12);

  // Pendelschlitz: Glasfront + sichtbares Pendel.
  mesh('Pendelfenster', new THREE.BoxGeometry(0.36, 1.3, 0.02), glass, null, 0, 1.1, 0.18);
  mesh('Pendelstange', new THREE.BoxGeometry(0.025, 0.95, 0.02), brass, null, 0, 1.05, 0.12);
  mesh('Pendellinse', new THREE.CylinderGeometry(0.12, 0.12, 0.03, 14), brass, null, 0, 0.62, 0.12).rotation.x = Math.PI / 2;

  return m;
}
