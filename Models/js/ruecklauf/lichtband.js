import * as THREE from 'three';

// Lichtband – Set-Dressing für Rücklauf. 4-m-Deckenleuchte aus der
// Hallenschale (Einbauhöhe y 9.5): Stahlgehäuse, zwei Leuchtstoffröhren
// (emissive), Hängestreben. Variante a: zwei Röhren; b: drei Röhren +
// Reflektorkappe; c: einzelne Röhre mit Kästchen-Gitter. Top ~0.45 unter
// der Einbauhöhe.
export function createLichtband(variant = 'a') {
  const key = String(variant);
  const group = new THREE.Group();
  group.name = 'Lichtband_' + key;

  const L = 4.0;

  const housingMat = new THREE.MeshStandardMaterial({
    name: 'Lichtband_Gehaeuse', color: 0x4a525a, roughness: 0.6, metalness: 0.55,
  });
  const tubeMat = new THREE.MeshStandardMaterial({
    name: 'Lichtband_roehre', color: 0xeef2e8, roughness: 0.4, metalness: 0,
    emissive: 0xdfe8c8, emissiveIntensity: 1.4,
  });
  const reflectorMat = new THREE.MeshStandardMaterial({
    name: 'Lichtband_Reflektor', color: 0xc9cfc9, roughness: 0.35, metalness: 0.6,
    emissive: 0x39423a, emissiveIntensity: 0.4,
  });
  const rodMat = new THREE.MeshStandardMaterial({
    name: 'Lichtband_Gewaenderde', color: 0x6a7076, roughness: 0.5, metalness: 0.7,
  });

  function mesh(name, geo, m) {
    const o = new THREE.Mesh(geo, m);
    o.name = name;
    o.castShadow = true;
    o.receiveShadow = false; // Deckenleuchte wirft keinen Schatten nach unten
    group.add(o);
    return o;
  }

  // Gehäuse: offene Rinnenform (Boden + zwei Wangen)
  const body = mesh('Gehaeuse', new THREE.BoxGeometry(L, 0.1, 0.5), housingMat);
  body.position.y = 0;
  for (const sz of [-0.25, 0.25]) {
    const wall = mesh('Wange', new THREE.BoxGeometry(L, 0.22, 0.04), housingMat);
    wall.position.set(0, 0.08, sz);
  }
  for (const sx of [-L / 2, L / 2]) {
    const endCap = mesh('Stirnplatte', new THREE.BoxGeometry(0.05, 0.26, 0.54), housingMat);
    endCap.position.set(sx, 0.06, 0);
  }

  const tubeGeo = new THREE.CylinderGeometry(0.045, 0.045, L - 0.3, 8);
  function tube(x, y) {
    const t = mesh('Rohre', tubeGeo, tubeMat);
    t.rotation.z = Math.PI / 2;
    t.position.set(x, y, 0);
    t.castShadow = false;
  }

  if (key === 'a') {
    tube(-0.12, 0.1);
    tube(0.12, 0.1);
    // Hängegewinde an beiden Enden
    for (const sx of [-L / 2 + 0.4, L / 2 - 0.4]) {
      const rod = mesh('Haengestab', new THREE.CylinderGeometry(0.02, 0.02, 0.7, 5), rodMat);
      rod.position.set(sx, 0.45, 0);
      rod.castShadow = false;
    }
  } else if (key === 'b') {
    tube(-0.16, 0.1);
    tube(0, 0.1);
    tube(0.16, 0.1);
    // Reflektorrinne darunter
    const refl = mesh('Reflektor', new THREE.BoxGeometry(L - 0.2, 0.04, 0.4), reflectorMat);
    refl.position.set(0, -0.08, 0);
    for (const sx of [-L / 2 + 0.4, 0, L / 2 - 0.4]) {
      const rod = mesh('Haengestab', new THREE.CylinderGeometry(0.02, 0.02, 0.7, 5), rodMat);
      rod.position.set(sx, 0.45, 0);
      rod.castShadow = false;
    }
  } else {
    tube(0, 0.1);
    // Schutzgitter: Längs- und Querdrähte
    for (let i = 0; i < 5; i++) {
      const bar = mesh('Gitterstab', new THREE.BoxGeometry(L - 0.2, 0.02, 0.02), rodMat);
      bar.position.set(0, -0.02, -0.18 + i * 0.09);
      bar.castShadow = false;
    }
    for (const sx of [-L / 2 + 0.5, 0, L / 2 - 0.5]) {
      const rod = mesh('Haengestab', new THREE.CylinderGeometry(0.02, 0.02, 0.7, 5), rodMat);
      rod.position.set(sx, 0.45, 0);
      rod.castShadow = false;
    }
  }

  group.updateMatrixWorld(true);
  return group;
}