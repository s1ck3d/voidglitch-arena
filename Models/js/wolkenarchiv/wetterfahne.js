// wolkenarchiv-wetterfahne.js
// Set-Dressing: Wetterfahne (4,4 m) auf Porzellanschaft mit Irisfuß,
// Messing-Anemometer und Pfeilfahne. Variante a: Sonnenscheibe am Fahnenende,
// Variante b: Kometenschweif. userData.update(t) dreht Becher und Fahne –
// nur wirksam, wenn die Gruppe ungebacken (noBake) in der Szene bleibt.
import * as THREE from 'three';

export function createWeatherVane(variant = 'a') {
  const kind = variant === 'b' ? 'b' : 'a';
  const g = new THREE.Group();
  g.name = `Wolkenarchiv_Wetterfahne_${kind}`;

  const iris = new THREE.MeshStandardMaterial({ color: 0x3a2863, roughness: 0.55, metalness: 0.25 });
  iris.name = 'Wetterfahne_Iris';
  const porcelain = new THREE.MeshStandardMaterial({ color: 0xf4f0f8, roughness: 0.36 });
  porcelain.name = 'Wetterfahne_Porzellan';
  const lilac = new THREE.MeshStandardMaterial({ color: 0xc5b1dc, roughness: 0.45 });
  lilac.name = 'Wetterfahne_Flieder';
  const brass = new THREE.MeshStandardMaterial({ color: 0xdfb264, roughness: 0.34, metalness: 0.62 });
  brass.name = 'Wetterfahne_Messing';

  function add(name, geo, mat, x, y, z, parent) {
    const mesh = new THREE.Mesh(geo, mat);
    mesh.name = name;
    mesh.position.set(x, y, z);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    (parent || g).add(mesh);
    return mesh;
  }

  // Fuß, Schaft und Messingzwingen.
  add('Irisfuss', new THREE.CylinderGeometry(0.20, 0.28, 0.22, 8), iris, 0, 0.11, 0);
  add('Fusskranz', new THREE.CylinderGeometry(0.25, 0.25, 0.05, 8), brass, 0, 0.235, 0);
  add('Schaft', new THREE.CylinderGeometry(0.052, 0.075, 3.15, 10), porcelain, 0, 1.82, 0);
  for (const y of [0.62, 2.18]) {
    add('Zwinge_' + y, new THREE.CylinderGeometry(0.095, 0.095, 0.07, 10), brass, 0, y, 0);
  }
  add('Kragen', new THREE.CylinderGeometry(0.12, 0.08, 0.12, 10), lilac, 0, 3.44, 0);

  // Windrose: zwei gekreuzte Arme mit Porzellan-Endplättchen.
  for (let i = 0; i < 2; i++) {
    const arm = add('Windrose_Arm_' + i, new THREE.BoxGeometry(1.26, 0.045, 0.045), brass, 0, 2.62, 0);
    arm.rotation.y = i * Math.PI / 2;
    for (const s of [-1, 1]) {
      const tip = add('Windrose_Platte_' + i + '_' + s, new THREE.BoxGeometry(0.015, 0.17, 0.17), lilac,
        s * 0.555, 0, 0, arm);
      tip.castShadow = false;
      add('Windrose_Kappe_' + i + '_' + s, new THREE.SphereGeometry(0.035, 6, 5), brass, s * 0.655, 0, 0, arm);
    }
  }

  // Anemometer: drei Arme mit Messingbechern (dreht in update()).
  const cups = new THREE.Group();
  cups.name = 'Anemometer';
  cups.position.y = 3.06;
  g.add(cups);
  add('Anemometer_Nabe', new THREE.CylinderGeometry(0.075, 0.075, 0.11, 10), brass, 0, 0, 0, cups);
  for (let i = 0; i < 3; i++) {
    const a = i * Math.PI * 2 / 3;
    const arm = add('Anemometer_Arm_' + i, new THREE.BoxGeometry(0.42, 0.028, 0.028), brass, 0, 0, 0, cups);
    arm.position.set(Math.cos(a) * 0.21, 0, Math.sin(a) * 0.21);
    arm.rotation.y = -a;
    const cup = add('Anemometer_Becher_' + i, new THREE.SphereGeometry(0.085, 8, 6), lilac, 0, 0, 0, cups);
    cup.scale.set(1, 1, 0.62);
    cup.position.set(Math.cos(a) * 0.42, 0, Math.sin(a) * 0.42);
    cup.rotation.y = -a;
  }

  // Pfeilfahne (dreht in update()).
  const vane = new THREE.Group();
  vane.name = 'Fahne';
  vane.position.y = 3.88;
  vane.rotation.y = kind === 'a' ? 0.5 : -0.7;
  g.add(vane);
  add('Fahnenstange', new THREE.BoxGeometry(1.34, 0.038, 0.032), brass, 0, 0, 0, vane);
  const head = add('Pfeilspitze', new THREE.ConeGeometry(0.115, 0.28, 4), brass, 0.72, 0, 0, vane);
  head.rotation.z = -Math.PI / 2;
  head.rotation.x = Math.PI / 4;
  add('Fahnenschwanz', new THREE.BoxGeometry(0.36, 0.24, 0.022), iris, -0.5, 0.05, 0, vane);
  add('Fahnenkiel', new THREE.BoxGeometry(0.52, 0.03, 0.034), brass, -0.56, -0.085, 0, vane);
  if (kind === 'a') {
    // Sonnenscheibe mit acht kurzen Strahlen.
    add('Sonnenscheibe', new THREE.TorusGeometry(0.13, 0.028, 6, 16), brass, -0.17, 0.07, 0, vane);
    for (let i = 0; i < 4; i++) {
      const ray = add('Sonnenstrahl_' + i, new THREE.BoxGeometry(0.10, 0.022, 0.016), brass, -0.17, 0.07, 0, vane);
      ray.rotation.z = i * Math.PI / 4;
      ray.translateX(0.19);
    }
    add('Sonnenkern', new THREE.SphereGeometry(0.05, 8, 6), lilac, -0.17, 0.07, 0, vane);
  } else {
    // Kometenschweif: drei kürzer werdende Fliederstäbe hinter dem Pfeil.
    for (let i = 0; i < 3; i++) {
      const tail = add('Kometenschweif_' + i, new THREE.BoxGeometry(0.34 - i * 0.08, 0.05, 0.02),
        i % 2 ? lilac : brass, -0.20 - i * 0.30, 0.03 - i * 0.035, 0, vane);
      tail.rotation.z = -0.12;
    }
    add('Kometenkern', new THREE.OctahedronGeometry(0.10), lilac, -0.17, 0.07, 0, vane);
  }
  add('Fahnenkugel', new THREE.SphereGeometry(0.065, 8, 6), brass, 0, 0.03, 0, vane);

  // Krone.
  add('Krone_Kugel', new THREE.SphereGeometry(0.07, 8, 6), brass, 0, 4.06, 0);
  add('Krone_Spitze', new THREE.ConeGeometry(0.045, 0.32, 8), porcelain, 0, 4.26, 0);

  const baseVane = vane.rotation.y;
  g.userData.update = (t) => {
    cups.rotation.y = t * 1.9;
    vane.rotation.y = baseVane + 0.22 * Math.sin(t * 0.45) + 0.08 * Math.sin(t * 1.1);
  };
  return g;
}
