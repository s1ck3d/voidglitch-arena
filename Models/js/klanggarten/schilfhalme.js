import * as THREE from 'three';

// Deko: Schilf-/Bambushalm-Cluster (7 Halme, geneigt, mit Kolben), ca. 2,2 m
// hoch, stelle ihn an Mauern und Ecken. Kein Solid – dünn und weich, Spieler
// laufen durch (nur optische Tiefe für die Rahmen-Ebene des Style-Guides).
// Variante a = warmes Bambusgrün, b = ausgetrocknetes Strohgelb.
export function createKlanggartenReeds(variant = 'a') {
  const m = new THREE.Group();
  m.name = 'Klanggarten-Schilf';

  const reed = new THREE.MeshStandardMaterial({ color: variant === 'b' ? 0xc0a86a : 0x7e9455, roughness: 0.8 });
  reed.name = 'Schilf_Halm';
  const cattail = new THREE.MeshStandardMaterial({ color: variant === 'b' ? 0xa8894f : 0x6b5a38, roughness: 0.95 });
  cattail.name = 'Schilf_Kolben';

  function mesh(name, geometry, surface, parent, x, y, z) {
    const part = new THREE.Mesh(geometry, surface);
    part.name = name;
    part.position.set(x, y, z);
    part.castShadow = true;
    part.receiveShadow = true;
    (parent || m).add(part);
    return part;
  }

  // Sieben Halme mit pseudo-zufälliger, aber fester Streuung (deterministisch,
  // damit alle Klone identisch backen).
  const reeds = [
    { x: -0.34, z: 0.10, lean: 0.16, dir: 0.7, h: 2.2, k: 1 },
    { x: -0.18, z: -0.22, lean: 0.10, dir: 2.1, h: 1.8, k: 0 },
    { x: -0.02, z: 0.26, lean: 0.20, dir: 4.0, h: 2.05, k: 1 },
    { x: 0.12, z: -0.08, lean: 0.13, dir: 5.2, h: 1.6, k: 0 },
    { x: 0.26, z: 0.20, lean: 0.22, dir: 1.3, h: 2.15, k: 1 },
    { x: 0.36, z: -0.18, lean: 0.09, dir: 3.4, h: 1.45, k: 0 },
    { x: 0.02, z: 0.02, lean: 0.05, dir: 0.0, h: 1.95, k: 1 }
  ];
  for (const r of reeds) {
    const stem = mesh('Halm', new THREE.CylinderGeometry(0.022, 0.035, r.h, 6), reed, null, r.x, r.h / 2, r.z);
    // Neigung über zwei Achsen aus Richtung + Stärke.
    stem.rotation.z = Math.cos(r.dir) * r.lean;
    stem.rotation.x = Math.sin(r.dir) * r.lean;
    // Halme mit Kolben bekommen oben eine Schilfblüte.
    if (r.k) {
      mesh('Kolben', new THREE.CylinderGeometry(0.055, 0.055, 0.22, 6), cattail, null, r.x + Math.cos(r.dir) * r.lean * r.h, r.h + 0.08, r.z + Math.sin(r.dir) * r.lean * r.h);
    }
  }
  // Bodenreisig, damit der Cluster verwurzelt aussieht.
  mesh('Reisig', new THREE.BoxGeometry(0.9, 0.05, 0.6), cattail, null, 0, 0.025, 0);

  return m;
}
