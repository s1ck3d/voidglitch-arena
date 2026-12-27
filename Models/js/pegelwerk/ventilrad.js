import * as THREE from 'three';

// Absperrventil mit großem Handrad für Level 18 „Pegelwerk“.
// Außenmaß ≈ 0,92 × 1,95 × 0,92 m, Ursprung unten mittig.
// Variante a: bernsteinfarbenes Rad (Süßwasser), Variante b: oxidrotes Rad (Salzwasser).
export function createVentilRad(variant = 'a') {
  const isB = variant === 'b';
  const ventil = new THREE.Group();
  ventil.name = `Ventilrad_${variant}`;

  const guss = new THREE.MeshStandardMaterial({ color: 0x3c4b52, roughness: 0.82, metalness: 0.38 });
  const rohr = new THREE.MeshStandardMaterial({ color: 0x52666e, roughness: 0.6, metalness: 0.55 });
  const flansch = new THREE.MeshStandardMaterial({ color: 0x2b363c, roughness: 0.7, metalness: 0.5 });
  const stahl = new THREE.MeshStandardMaterial({ color: 0x8b9aa0, roughness: 0.45, metalness: 0.7 });
  const rad = new THREE.MeshStandardMaterial({ color: isB ? 0x9a4030 : 0xd3a64a, roughness: 0.62, metalness: 0.25 });
  const markierung = new THREE.MeshStandardMaterial({ color: 0xe8dcc0, roughness: 0.85 });

  function add(geo, mat, x, y, z) {
    const m = new THREE.Mesh(geo, mat);
    m.position.set(x, y, z);
    m.castShadow = true;
    m.receiveShadow = true;
    ventil.add(m);
    return m;
  }

  // Bodenflansch + Grundrohr
  add(new THREE.CylinderGeometry(0.42, 0.46, 0.1, 12), flansch, 0, 0.05, 0);
  add(new THREE.CylinderGeometry(0.3, 0.34, 0.08, 12), guss, 0, 0.14, 0);
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    add(new THREE.CylinderGeometry(0.035, 0.035, 0.05, 6), stahl, Math.cos(a) * 0.36, 0.12, Math.sin(a) * 0.36);
  }
  add(new THREE.CylinderGeometry(0.17, 0.17, 0.62, 12), rohr, 0, 0.48, 0);
  add(new THREE.CylinderGeometry(0.23, 0.23, 0.08, 12), flansch, 0, 0.82, 0);

  // Ventilkörper (Kugelform mit seitlichem Stutzen)
  const koerper = add(new THREE.SphereGeometry(0.24, 12, 10), guss, 0, 1.0, 0);
  koerper.scale.set(1, 0.92, 1);
  add(new THREE.CylinderGeometry(0.15, 0.15, 0.26, 10), guss, 0.34, 1.0, 0).rotation.z = Math.PI / 2;
  add(new THREE.CylinderGeometry(0.2, 0.2, 0.05, 10), flansch, 0.48, 1.0, 0).rotation.z = Math.PI / 2;
  add(new THREE.CylinderGeometry(0.2, 0.2, 0.05, 10), flansch, 0.2, 1.0, 0).rotation.z = Math.PI / 2;

  // Spindel + Stopfbuchse
  add(new THREE.CylinderGeometry(0.11, 0.14, 0.16, 8), guss, 0, 1.24, 0);
  add(new THREE.CylinderGeometry(0.045, 0.045, 0.44, 8), stahl, 0, 1.46, 0);

  // Handrad (Torus + 4 Speichen + Nabe), waagerecht bei y ≈ 1.72
  const radY = 1.72;
  const kranz = add(new THREE.TorusGeometry(0.42, 0.04, 8, 22), rad, 0, radY, 0);
  kranz.rotation.x = Math.PI / 2;
  const innen = add(new THREE.TorusGeometry(0.3, 0.022, 6, 18), rad, 0, radY, 0);
  innen.rotation.x = Math.PI / 2;
  add(new THREE.CylinderGeometry(0.08, 0.08, 0.1, 8), rad, 0, radY, 0);
  add(new THREE.CylinderGeometry(0.03, 0.03, 0.05, 6), stahl, 0, radY + 0.07, 0);
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2 + Math.PI / 4;
    const sp = add(new THREE.BoxGeometry(0.38, 0.035, 0.05), rad, Math.cos(a) * 0.21, radY, Math.sin(a) * 0.21);
    sp.rotation.y = -a;
  }
  // Griffknauf am Kranz
  add(new THREE.CylinderGeometry(0.032, 0.032, 0.16, 8), rad, 0.42, radY + 0.09, 0);

  // Richtungspfeil + Typenschild am Hals
  add(new THREE.BoxGeometry(0.3, 0.16, 0.03), markierung, 0, 0.48, 0.18);
  add(new THREE.BoxGeometry(0.2, 0.05, 0.035), rad, 0, 0.51, 0.19);
  add(new THREE.BoxGeometry(0.12, 0.04, 0.035), guss, -0.04, 0.44, 0.19);
  // Kleines Handrad-Anschlagblech
  add(new THREE.BoxGeometry(0.06, 0.1, 0.06), guss, 0.16, 1.47, 0.1);

  return ventil;
}
