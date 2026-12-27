// wolkenarchiv-messsaeule.js
// Set-Dressing: Wetter-Messsäule (2,72 m) aus Porzellanringen auf Iriskern,
// mit Messing-Teilstrichen und leuchtender Flieder-Messröhre (Emissive statt
// Lichtquelle). Variante a: drei Ringpaare, eine Röhre; Variante b: fünf
// gestaffelte Ringe, Doppelröhre.
import * as THREE from 'three';

export function createGaugeColumn(variant = 'a') {
  const kind = variant === 'b' ? 'b' : 'a';
  const g = new THREE.Group();
  g.name = `Wolkenarchiv_Messsaeule_${kind}`;

  const iris = new THREE.MeshStandardMaterial({ color: 0x3a2863, roughness: 0.55, metalness: 0.2 });
  iris.name = 'Messsaeule_Iris';
  const porcelain = new THREE.MeshStandardMaterial({ color: 0xf4f0f8, roughness: 0.36 });
  porcelain.name = 'Messsaeule_Porzellan';
  const lilac = new THREE.MeshStandardMaterial({ color: 0xc5b1dc, roughness: 0.45 });
  lilac.name = 'Messsaeule_Flieder';
  const brass = new THREE.MeshStandardMaterial({ color: 0xdfb264, roughness: 0.34, metalness: 0.62 });
  brass.name = 'Messsaeule_Messing';
  const tube = new THREE.MeshStandardMaterial({
    color: 0xd9c6ff, emissive: 0x9b7cf0, emissiveIntensity: 0.75, roughness: 0.22, metalness: 0.1,
  });
  tube.name = 'Messsaeule_Roehre';

  function add(name, geo, mat, x, y, z, parent) {
    const mesh = new THREE.Mesh(geo, mat);
    mesh.name = name;
    mesh.position.set(x, y, z);
    mesh.castShadow = mat !== tube;
    mesh.receiveShadow = mat !== tube;
    (parent || g).add(mesh);
    return mesh;
  }

  // Sockel.
  add('Sockel', new THREE.BoxGeometry(0.58, 0.20, 0.58), porcelain, 0, 0.10, 0);
  add('Sockelfuge', new THREE.BoxGeometry(0.50, 0.045, 0.50), iris, 0, 0.222, 0);
  add('Sockelband', new THREE.BoxGeometry(0.62, 0.05, 0.62), lilac, 0, 0.06, 0);

  // Iriskern.
  add('Kern', new THREE.CylinderGeometry(0.17, 0.19, 1.55, 8), iris, 0, 1.02, 0);

  if (kind === 'a') {
    // Drei Ringpaare mit Messing-Teilkreis.
    for (let i = 0; i < 3; i++) {
      const y = 0.52 + i * 0.42;
      add('Porzellanring_' + i, new THREE.CylinderGeometry(0.27, 0.27, 0.20, 16), porcelain, 0, y, 0);
      add('Fliederband_' + i, new THREE.CylinderGeometry(0.276, 0.276, 0.05, 16), lilac, 0, y + 0.06, 0);
      add('Teilkreis_' + i, new THREE.TorusGeometry(0.278, 0.014, 5, 20), brass, 0, y - 0.055, 0).rotation.x = Math.PI / 2;
      const tick = add('Teilstrich_' + i, new THREE.BoxGeometry(0.03, 0.11, 0.03), brass, 0, y, 0.285);
      tick.castShadow = false;
    }
    // Messröhre vorn.
    add('Roehrenfassung_unten', new THREE.CylinderGeometry(0.075, 0.095, 0.14, 10), brass, 0, 1.42, 0.235);
    add('Roehrenfassung_oben', new THREE.CylinderGeometry(0.075, 0.075, 0.10, 10), brass, 0, 2.46, 0.235);
    add('Messroehre', new THREE.CylinderGeometry(0.045, 0.045, 0.98, 10), tube, 0, 1.94, 0.235);
  } else {
    // Fünf gestaffelte Ringe, nach oben schmaler.
    for (let i = 0; i < 5; i++) {
      const y = 0.42 + i * 0.31;
      const r = 0.31 - i * 0.022;
      add('Staffelring_' + i, new THREE.CylinderGeometry(r, r * 0.86, 0.16, 8), i % 2 ? lilac : porcelain, 0, y, 0);
      add('Staffelkreis_' + i, new THREE.TorusGeometry(r, 0.016, 5, 16), brass, 0, y + 0.085, 0).rotation.x = Math.PI / 2;
    }
    // Doppelröhre links und rechts am Kern.
    for (const sx of [-1, 1]) {
      add('Roehrenfassung_' + sx, new THREE.CylinderGeometry(0.06, 0.075, 0.12, 8), brass, sx * 0.235, 1.30, 0.10);
      add('Messroehre_' + sx, new THREE.CylinderGeometry(0.036, 0.036, 0.82 + (sx > 0 ? 0.16 : 0), 8), tube, sx * 0.235, 1.78 + (sx > 0 ? 0.08 : 0), 0.10).castShadow = false;
    }
  }

  // Krone: Messingkappe, Fliederkugel, Porzellanspitze (Gesamthöhe ≈ 3,1 m).
  const crownY = kind === 'a' ? 2.52 : 2.42;
  add('Krone_Kappe', new THREE.CylinderGeometry(0.21, 0.25, 0.14, 12), brass, 0, crownY, 0);
  add('Krone_Hals', new THREE.CylinderGeometry(0.12, 0.2, 0.14, 12), lilac, 0, crownY + 0.17, 0);
  add('Krone_Kugel', new THREE.SphereGeometry(0.105, 12, 8), lilac, 0, crownY + 0.32, 0);
  add('Krone_Spitze', new THREE.ConeGeometry(0.05, 0.24, 8), porcelain, 0, crownY + 0.48, 0);

  return g;
}
