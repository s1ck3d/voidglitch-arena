import * as THREE from 'three';

// Theodolit – Set-Dressing für Fernmaß. Messing-Vermessungsinstrument
// auf Holzstativ, Gesamthöhe ~1.5. Variante a: mit Okular und Fernrohr-
// Visier; b: kompakter ohne Visierzapfen; c: mit zusätzlichem Libellen-
// ansatz. Footprint ~0.9.
export function createTheodolit(variant = 'a') {
  const key = String(variant);
  const group = new THREE.Group();
  group.name = 'Theodolit_' + key;

  let seed = 74561;
  for (let i = 0; i < key.length; i++) seed = Math.imul(seed ^ key.charCodeAt(i), 16777619);
  function hash(n) {
    n = Math.imul(n ^ (n >>> 16), 0x7feb352d);
    n = Math.imul(n ^ (n >>> 15), 0x846ca68b);
    return ((n ^ (n >>> 16)) >>> 0) / 4294967296;
  }
  let idx = 0;
  const rnd = () => hash(seed + ++idx);
  const range = (a, b) => a + (b - a) * rnd();

  const brass = new THREE.MeshStandardMaterial({ name: 'Instrument_Messing', color: 0xb08a3e, roughness: 0.4, metalness: 0.75 });
  const brassDark = new THREE.MeshStandardMaterial({ name: 'Instrument_Messing_Dunkel', color: 0x8a6a2e, roughness: 0.5, metalness: 0.7 });
  const wood = new THREE.MeshStandardMaterial({ name: 'Stativ_Holz', color: 0x6e5638, roughness: 0.9, metalness: 0 });
  const woodDark = new THREE.MeshStandardMaterial({ name: 'Stativ_Holz_Dunkel', color: 0x54402a, roughness: 0.92, metalness: 0 });
  const glass = new THREE.MeshStandardMaterial({
    name: 'Linse', color: 0x9fc4d4, roughness: 0.15, metalness: 0.2,
    transparent: true, opacity: 0.55,
  });

  function mesh(name, geo, m) {
    const o = new THREE.Mesh(geo, m);
    o.name = name;
    o.castShadow = true;
    o.receiveShadow = true;
    group.add(o);
    return o;
  }

  // Stativ: drei Beine, weit unten verwachsen
  const headY = 1.05;
  for (let i = 0; i < 3; i++) {
    const a = (i / 3) * Math.PI * 2 + 0.4;
    const leg = new THREE.Group();
    leg.position.set(Math.cos(a) * 0.42, 0, Math.sin(a) * 0.42);
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.04, headY + 0.1, 6), i % 2 ? woodDark : wood);
    pole.position.y = (headY + 0.1) / 2 - 0.05;
    pole.rotation.z = -Math.cos(a) * 0.32;
    pole.rotation.x = Math.sin(a) * 0.32;
    pole.castShadow = true; pole.receiveShadow = true;
    leg.add(pole);
    const shoe = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.03, 0.06, 6), brassDark);
    shoe.position.y = -0.08;
    leg.add(shoe);
    group.add(leg);
  }
  // Stativkopf
  mesh('Stativkopf', new THREE.CylinderGeometry(0.14, 0.17, 0.12, 10), woodDark).position.y = headY;
  mesh('Trittschraube', new THREE.CylinderGeometry(0.02, 0.02, 0.12, 6), brass).position.y = headY - 0.12;
  const knobGeo = new THREE.SphereGeometry(0.035, 6, 5);
  for (let i = 0; i < 3; i++) {
    const a = (i / 3) * Math.PI * 2 + 1.2;
    const knob = mesh('Knebel', knobGeo, brassDark);
    knob.position.set(Math.cos(a) * 0.16, headY - 0.02, Math.sin(a) * 0.16);
  }

  // Instrumentenkasten
  const instY = headY + 0.22;
  mesh('Instrumentenkasten', new THREE.BoxGeometry(0.3, 0.22, 0.3), brass).position.y = instY;
  mesh('Plattendeckel', new THREE.CylinderGeometry(0.19, 0.19, 0.03, 12), brassDark).position.y = instY + 0.13;

  // Fernrohr horizontal, justierbar
  const scopeY = instY + 0.12;
  const scope = mesh('Fernrohr', new THREE.CylinderGeometry(0.055, 0.065, 0.5, 10), brass);
  scope.rotation.z = Math.PI / 2;
  scope.position.y = scopeY;
  scope.rotation.y = range(-0.3, 0.3);
  const objective = mesh('Objektiv', new THREE.CylinderGeometry(0.07, 0.055, 0.06, 10), brassDark);
  objective.rotation.z = Math.PI / 2;
  objective.position.set(0.27, scopeY, 0);
  const lens = mesh('Objektivlinse', new THREE.CylinderGeometry(0.05, 0.05, 0.015, 10), glass);
  lens.rotation.z = Math.PI / 2;
  lens.position.set(0.305, scopeY, 0);
  const eyepiece = mesh('Okular', new THREE.CylinderGeometry(0.035, 0.045, 0.1, 8), brassDark);
  eyepiece.rotation.z = Math.PI / 2;
  eyepiece.position.set(-0.29, scopeY, 0);
  // Fernrohrlager
  for (const sx of [-0.12, 0.12]) {
    const std = mesh('Fernrohrlager', new THREE.BoxGeometry(0.04, 0.14, 0.08), brassDark);
    std.position.set(sx, scopeY - 0.08, 0);
  }

  if (key !== 'b') {
    // Visierlatte auf dem Okular
    const vane = mesh('Visierlatte', new THREE.BoxGeometry(0.02, 0.22, 0.05), wood);
    vane.position.set(-0.38, scopeY + 0.1, 0);
    const sight = mesh('Visierkerbe', new THREE.BoxGeometry(0.03, 0.03, 0.02), brassDark);
    sight.position.set(-0.38, scopeY + 0.18, 0);
  }
  if (key === 'c') {
    // Libelle auf dem Kastendeckel
    const level = mesh('Libellenglas', new THREE.CylinderGeometry(0.045, 0.045, 0.05, 10), glass);
    level.position.set(0.1, instY + 0.16, 0.1);
    const levelRing = mesh('Libellenfassung', new THREE.TorusGeometry(0.045, 0.012, 5, 10), brassDark);
    levelRing.rotation.x = Math.PI / 2;
    levelRing.position.set(0.1, instY + 0.145, 0.1);
    // Zusätzlicher Knebel an der Seite
    const knob = mesh('Feinjustierung', new THREE.CylinderGeometry(0.03, 0.03, 0.06, 8), brass);
    knob.rotation.z = Math.PI / 2;
    knob.position.set(0.18, instY, 0);
  }

  group.updateMatrixWorld(true);
  return group;
}