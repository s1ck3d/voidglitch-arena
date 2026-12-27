import * as THREE from 'three';

// Deko-Fokuspunkt: übergroßer Metronom auf Sandsteinsockel (2,25 m hoch).
// Das Pendel heißt 'Pendel' (Kind-Gruppe, Drehpunkt oben) und wird vom
// Karten-Builder sanft ausschlagen gelassen – dazu das Modell mit keep:true
// platzieren und in update() pendel.rotation.z animieren.
// Variante a = Sandstein + Messing, b = Lavendelgrau + dunkle Bronze.
export function createKlanggartenMetronome(variant = 'a') {
  const m = new THREE.Group();
  m.name = 'Klanggarten-Metronom';

  const sand = new THREE.MeshStandardMaterial({ color: variant === 'b' ? 0x9d97a8 : 0xd8cdb8, roughness: 0.9 });
  sand.name = 'Metronom_Sockel';
  const stone = new THREE.MeshStandardMaterial({ color: variant === 'b' ? 0x6e6878 : 0xc4b7a2, roughness: 0.85 });
  stone.name = 'Metronom_Korpus';
  const brass = new THREE.MeshStandardMaterial({ color: 0xb08d57, roughness: 0.35, metalness: 0.85 });
  brass.name = 'Metronom_Messing';
  const brassDark = new THREE.MeshStandardMaterial({ color: 0x7d5f38, roughness: 0.4, metalness: 0.8 });
  brassDark.name = 'Metronom_Bronze';
  const slate = new THREE.MeshStandardMaterial({ color: 0x3a352e, roughness: 0.6 });
  slate.name = 'Metronom_Schlitz';

  function mesh(name, geometry, surface, x, y, z) {
    const part = new THREE.Mesh(geometry, surface);
    part.name = name;
    part.position.set(x, y, z);
    part.castShadow = true;
    part.receiveShadow = true;
    m.add(part);
    return part;
  }

  // Sockel (1,7 × 0,5 × 1,3) mit Fase.
  mesh('Sockel', new THREE.BoxGeometry(1.7, 0.5, 1.3), sand, 0, 0.25, 0);
  mesh('Sockelplatte', new THREE.BoxGeometry(1.9, 0.1, 1.5), stone, 0, 0.05, 0);
  mesh('Sockelband', new THREE.BoxGeometry(1.74, 0.08, 1.34), brassDark, 0, 0.46, 0);

  // Pyramidenstumpf-Korpus (unten 1,30 × 0,90, oben 0,80 × 0,56), y 0,50…2,25.
  const H = 1.75;
  const profile = new THREE.Shape();
  profile.moveTo(-0.65, 0);
  profile.lineTo(0.65, 0);
  profile.lineTo(0.4, H);
  profile.lineTo(-0.4, H);
  profile.closePath();
  const bodyGeo = new THREE.ExtrudeGeometry(profile, { depth: 0.9, steps: 1, bevelEnabled: false });
  bodyGeo.translate(0, 0, -0.45);
  bodyGeo.translate(0, 0.5, 0);
  // Oben leicht verjüngt in z: Deckel schmaler als Sockelbreite.
  mesh('Korpus', bodyGeo, stone, 0, 0, 0);
  mesh('Deckel', new THREE.BoxGeometry(0.84, 0.09, 0.6), brass, 0, 0.5 + H + 0.045, 0);

  // Frontblende mit Tempo-Skala (Messingpunkte) und Pendelschlitz.
  const frontShape = new THREE.Shape();
  frontShape.moveTo(-0.5, 0);
  frontShape.lineTo(0.5, 0);
  frontShape.lineTo(0.32, H - 0.08);
  frontShape.lineTo(-0.32, H - 0.08);
  frontShape.closePath();
  const frontGeo = new THREE.ExtrudeGeometry(frontShape, { depth: 0.04, steps: 1, bevelEnabled: false });
  frontGeo.translate(0, 0, -0.02);
  mesh('Frontblende', frontGeo, brassDark, 0, 0.52, 0.46);
  for (let i = 0; i < 7; i++) {
    const f = i / 6;
    const y = 0.62 + f * (H - 0.28);
    const x = 0.18 - 0.36 * f;
    mesh('Skalenpunkt', new THREE.BoxGeometry(0.05, 0.05, 0.02), brass, x, y, 0.49);
  }

  // Pendelschlitz (dunkle Einlage vor dem Korpus) – der Schlitz selbst bleibt
  // offen, damit das Pendel sichtbar darin schwingt.
  mesh('Schlitz unten', new THREE.BoxGeometry(0.16, 0.3, 0.05), slate, 0, 0.66, 0.47);

  // Pendel: Drehpunkt (0, 2.0, 0.3), Stab nach unten, Messinggewicht oben.
  const pendel = new THREE.Group();
  pendel.name = 'Pendel';
  pendel.position.set(0, 2.0, 0.3);
  const stab = new THREE.Mesh(new THREE.BoxGeometry(0.07, 1.25, 0.045), brass);
  stab.name = 'Pendelstab';
  stab.position.set(0, -0.62, 0);
  stab.castShadow = true;
  const gewicht = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.16, 0.07), brassDark);
  gewicht.name = 'Pendelgewicht';
  gewicht.position.set(0, -0.38, 0);
  gewicht.castShadow = true;
  pendel.add(stab, gewicht);
  m.add(pendel);

  // Achse des Pendels als kleiner Messingstift von der Seite.
  mesh('Achse', new THREE.BoxGeometry(0.9, 0.06, 0.06), brass, 0, 2.0, 0.3);

  return m;
}
