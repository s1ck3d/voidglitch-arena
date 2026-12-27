import * as THREE from 'three';

// Hängeleuchte (Industrie-Emaillelampenschirm) für Level 18 „Pegelwerk“.
// Ursprung = Aufhängepunkt oben; Kette, Schirm und Leuchtmittel hängen nach unten.
// Gesamthöhe ≈ 1,62 m, Schirmdurchmesser 0,96 m. Variante a: bernsteinfarbenes Licht,
// Variante b: kühleres Licht mit grünlich-grauem Schirm.
export function createHaengeLaterne(variant = 'a') {
  const isB = variant === 'b';
  const lampe = new THREE.Group();
  lampe.name = `HaengeLaterne_${variant}`;

  const kette = new THREE.MeshStandardMaterial({ color: 0x2a3236, roughness: 0.7, metalness: 0.5 });
  const schirmMat = new THREE.MeshStandardMaterial({ color: isB ? 0x3c4a46 : 0x233c40, roughness: 0.5, metalness: 0.4, side: THREE.DoubleSide });
  const schirmInnen = new THREE.MeshStandardMaterial({ color: 0xd9d2bd, roughness: 0.6, metalness: 0.1, side: THREE.DoubleSide });
  const messing = new THREE.MeshStandardMaterial({ color: 0xb08f4f, roughness: 0.5, metalness: 0.55 });
  const leucht = new THREE.MeshStandardMaterial({
    color: 0xfff0d0,
    roughness: 0.4,
    emissive: new THREE.Color(isB ? 0xffe2b0 : 0xffc46a),
    emissiveIntensity: isB ? 1.05 : 1.15,
  });
  const glas = new THREE.MeshStandardMaterial({ color: 0xfff4dc, roughness: 0.15, transparent: true, opacity: 0.34, emissive: 0xffc46a, emissiveIntensity: 0.35, depthWrite: false });

  function add(geo, mat, x, y, z) {
    const m = new THREE.Mesh(geo, mat);
    m.position.set(x, y, z);
    lampe.add(m);
    return m;
  }

  // Deckenrosette
  add(new THREE.CylinderGeometry(0.12, 0.15, 0.08, 10), kette, 0, -0.04, 0);
  // Kette: 7 Glieder + Stange
  for (let i = 0; i < 7; i++) {
    const link = add(new THREE.TorusGeometry(0.045, 0.014, 5, 8), kette, 0, -0.16 - i * 0.1, 0);
    link.rotation.y = i % 2 === 0 ? 0 : Math.PI / 2;
    link.castShadow = true;
  }
  const stange = add(new THREE.CylinderGeometry(0.02, 0.02, 0.26, 8), messing, 0, -0.92, 0);
  stange.castShadow = true;
  // Schirmkappe + Kabel
  add(new THREE.CylinderGeometry(0.07, 0.1, 0.14, 10), schirmMat, 0, -1.04, 0);
  add(new THREE.CylinderGeometry(0.14, 0.16, 0.05, 12), schirmMat, 0, -1.12, 0);

  // Schirm (Lathe-Profil: Glocke)
  const profile = [
    new THREE.Vector2(0.07, 0),
    new THREE.Vector2(0.16, -0.02),
    new THREE.Vector2(0.3, -0.1),
    new THREE.Vector2(0.42, -0.24),
    new THREE.Vector2(0.48, -0.36),
  ];
  const schirm = add(new THREE.LatheGeometry(profile, 18), schirmMat, 0, -1.12, 0);
  schirm.castShadow = true;
  // Innenreflektor (etwas kleiner)
  const innenProfile = [
    new THREE.Vector2(0.1, -0.03),
    new THREE.Vector2(0.28, -0.11),
    new THREE.Vector2(0.46, -0.35),
  ];
  add(new THREE.LatheGeometry(innenProfile, 18), schirmInnen, 0, -1.12, 0);
  // Schirmrand
  const rand = add(new THREE.TorusGeometry(0.48, 0.022, 6, 22), messing, 0, -1.48, 0);
  rand.rotation.x = Math.PI / 2;
  rand.castShadow = true;

  // Lampenfassung + Leuchtmittel
  add(new THREE.CylinderGeometry(0.075, 0.09, 0.16, 10), messing, 0, -1.28, 0);
  const birne = add(new THREE.SphereGeometry(0.13, 12, 10), leucht, 0, -1.44, 0);
  birne.scale.set(1, 1.2, 1);
  // Glashaube
  const haube = add(new THREE.SphereGeometry(0.22, 12, 8, 0, Math.PI * 2, 0, Math.PI / 2), glas, 0, -1.44, 0);
  haube.rotation.x = Math.PI;
  // Korbring gegen Bruch
  const korb = add(new THREE.TorusGeometry(0.2, 0.014, 5, 14), kette, 0, -1.56, 0);
  korb.rotation.x = Math.PI / 2;

  return lampe;
}
