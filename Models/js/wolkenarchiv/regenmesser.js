// wolkenarchiv-regenmesser.js
// Set-Dressing: Regenmesser-Station (1,2 m) – Messingtrichter auf
// Porzellanständern um einen Iristisch, mit schräger Fliederscheibe.
// Variante a: drei Trichter in Staffelhöhe; Variante b: großer Trichter auf
// Porzellanfass und drei leuchtende Messgläser in Messinghalterung.
import * as THREE from 'three';

export function createRainGauge(variant = 'a') {
  const kind = variant === 'b' ? 'b' : 'a';
  const g = new THREE.Group();
  g.name = `Wolkenarchiv_Regenmesser_${kind}`;

  const iris = new THREE.MeshStandardMaterial({ color: 0x3a2863, roughness: 0.55, metalness: 0.22 });
  iris.name = 'Regenmesser_Iris';
  const porcelain = new THREE.MeshStandardMaterial({ color: 0xf4f0f8, roughness: 0.36 });
  porcelain.name = 'Regenmesser_Porzellan';
  const lilac = new THREE.MeshStandardMaterial({ color: 0xc5b1dc, roughness: 0.45 });
  lilac.name = 'Regenmesser_Flieder';
  const brass = new THREE.MeshStandardMaterial({ color: 0xdfb264, roughness: 0.33, metalness: 0.66 });
  brass.name = 'Regenmesser_Messing';
  const glass = new THREE.MeshStandardMaterial({
    color: 0xd9c6ff, emissive: 0x9b7cf0, emissiveIntensity: 0.6, roughness: 0.25,
  });
  glass.name = 'Regenmesser_Glas';

  function add(name, geo, mat, x, y, z, parent) {
    const mesh = new THREE.Mesh(geo, mat);
    mesh.name = name;
    mesh.position.set(x, y, z);
    mesh.castShadow = mat !== glass;
    mesh.receiveShadow = mat !== glass;
    (parent || g).add(mesh);
    return mesh;
  }

  const inner = new THREE.MeshStandardMaterial({ color: 0x483064, roughness: 0.5, side: THREE.DoubleSide });
  inner.name = 'Regenmesser_Trichterinneres';

  function funnel(name, x, y, z, r, parent) {
    add(name + '_Kegel', new THREE.CylinderGeometry(r, r * 0.32, r * 1.05, 12, 1, true), inner, x, y, z, parent);
    add(name + '_Rand', new THREE.TorusGeometry(r, r * 0.075, 6, 16), brass, x, y + r * 0.53, z, parent).rotation.x = Math.PI / 2;
    add(name + '_Hals', new THREE.CylinderGeometry(r * 0.34, r * 0.34, r * 0.25, 10), brass, x, y - r * 0.62, z, parent);
  }

  // Iristisch mit Messingfuß.
  add('Tischfuss', new THREE.CylinderGeometry(0.30, 0.36, 0.07, 8), brass, 0, 0.035, 0);
  add('Tisch', new THREE.CylinderGeometry(0.32, 0.28, 0.10, 8), iris, 0, 0.12, 0);
  add('Tischband', new THREE.CylinderGeometry(0.325, 0.325, 0.035, 8), lilac, 0, 0.17, 0);

  if (kind === 'a') {
    const defs = [
      ['Trichter_Nord', 0.00, 0.62, -0.12, 0.15],
      ['Trichter_Ost', 0.15, 0.84, 0.10, 0.125],
      ['Trichter_West', -0.16, 1.04, 0.06, 0.105],
    ];
    for (const [name, x, top, z, r] of defs) {
      add(name + '_Staender', new THREE.CylinderGeometry(0.035, 0.05, top - 0.17, 10), porcelain, x, 0.17 + (top - 0.17) / 2, z);
      funnel(name, x, top, z, r);
      // Messingring am Ständer.
      add(name + '_Ring', new THREE.CylinderGeometry(0.06, 0.06, 0.04, 10), brass, x, 0.17 + (top - 0.17) * 0.45, z);
    }
    // Schräge Fliederscheibe mit Messingrahmen.
    const dial = new THREE.Group();
    dial.name = 'Messscheibe';
    dial.position.set(-0.02, 0.72, 0.30);
    dial.rotation.x = -0.42;
    g.add(dial);
    add('Messscheibe_Feld', new THREE.CylinderGeometry(0.16, 0.16, 0.03, 16), lilac, 0, 0, 0, dial);
    add('Messscheibe_Rahmen', new THREE.TorusGeometry(0.16, 0.022, 6, 18), brass, 0, 0, 0, dial).rotation.x = Math.PI / 2;
    add('Messscheibe_Zeiger', new THREE.BoxGeometry(0.02, 0.025, 0.25), iris, 0, 0.02, 0.04, dial);
    add('Messscheibe_Achse', new THREE.SphereGeometry(0.035, 8, 6), brass, 0, 0.025, 0, dial);
    add('Scheibenhalter', new THREE.BoxGeometry(0.05, 0.32, 0.05), iris, 0, 0.42, 0.23);
  } else {
    // Großer Trichter auf Porzellanfass.
    add('Fass', new THREE.CylinderGeometry(0.17, 0.21, 0.56, 12), porcelain, -0.06, 0.17 + 0.28, -0.04);
    add('Fassband_unten', new THREE.CylinderGeometry(0.215, 0.215, 0.045, 12), lilac, -0.06, 0.24, -0.04);
    add('Fassband_oben', new THREE.CylinderGeometry(0.185, 0.185, 0.045, 12), lilac, -0.06, 0.68, -0.04);
    funnel('GrosserTrichter', -0.06, 0.97, -0.04, 0.245);
    // Drei Messgläser in Messinghalterung.
    add('Glasrahmen_Fuss', new THREE.BoxGeometry(0.36, 0.035, 0.14), brass, 0.02, 0.19, 0.24);
    add('Glasrahmen_Buegel', new THREE.BoxGeometry(0.36, 0.035, 0.05), brass, 0.02, 0.62, 0.28);
    add('Glasrahmen_Pfosten', new THREE.BoxGeometry(0.035, 0.46, 0.035), brass, 0.195, 0.40, 0.28);
    for (let i = 0; i < 3; i++) {
      const gx = -0.10 + i * 0.12;
      const h = 0.30 + (i % 2) * 0.12;
      add('Messglas_' + i, new THREE.CylinderGeometry(0.036, 0.036, h, 10), glass, gx, 0.21 + h / 2, 0.24).castShadow = false;
      add('Messglas_Kappe_' + i, new THREE.CylinderGeometry(0.042, 0.042, 0.03, 10), brass, gx, 0.21 + h + 0.015, 0.24);
    }
  }

  return g;
}
