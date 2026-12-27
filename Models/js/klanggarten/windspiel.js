import * as THREE from 'three';

// Deko: freistehendes Windspiel (Röhrenglocken) an einem Sandstein-Galgen,
// 2,8 m hoch, 2,4 m breit. Zwei A-Scheren bei lokal x = ±1,1 (Beine in z
// gespreizt) tragen den Firstbalken (entlang x); darunter hängt am
// Querbalken (entlang z) die Gruppe 'Klaenge' mit fünf Messingröhren –
// der Builder lässt sie sanft schaukeln (keep:true, update() rotiert
// klaenge.rotation.x/z minimal).
// Variante a = Sandstein + Messing, b = Lavendelgrau + dunklere Röhren.
export function createKlanggartenWindChime(variant = 'a') {
  const m = new THREE.Group();
  m.name = 'Klanggarten-Windspiel';

  const sand = new THREE.MeshStandardMaterial({ color: variant === 'b' ? 0x9d97a8 : 0xd8cdb8, roughness: 0.9 });
  sand.name = 'Windspiel_Sandstein';
  const stone = new THREE.MeshStandardMaterial({ color: variant === 'b' ? 0x6e6878 : 0xc4b7a2, roughness: 0.85 });
  stone.name = 'Windspiel_Stein';
  const brass = new THREE.MeshStandardMaterial({ color: variant === 'b' ? 0x93703f : 0xb08d57, roughness: 0.32, metalness: 0.85 });
  brass.name = 'Windspiel_Messing';
  const brassDark = new THREE.MeshStandardMaterial({ color: 0x7d5f38, roughness: 0.4, metalness: 0.8 });
  brassDark.name = 'Windspiel_Bronze';
  const draht = new THREE.MeshStandardMaterial({ color: 0x5a5248, roughness: 0.6, metalness: 0.5 });
  draht.name = 'Windspiel_Draht';

  function mesh(name, geometry, surface, parent, x, y, z) {
    const part = new THREE.Mesh(geometry, surface);
    part.name = name;
    part.position.set(x, y, z);
    part.castShadow = true;
    part.receiveShadow = true;
    (parent || m).add(part);
    return part;
  }

  // Zwei A-Scheren bei lokal x = ±1,1: Beine bei z = ±0,55, First bei
  // (±1,1 | 2,6 | 0). Beinlänge ≈ √(0,55² + 2,6²) ≈ 2,66.
  const FIRST_Y = 2.6;
  const SPREAD_Z = 0.55;
  const LEG_LEN = Math.hypot(SPREAD_Z, FIRST_Y);
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      const leg = mesh('Galgenbein', new THREE.BoxGeometry(0.12, LEG_LEN, 0.12), sand, null, sx * 1.1, LEG_LEN / 2, sz * SPREAD_Z);
      // Bein neigt sich zur Firstspitze (sz → 0): Rotation um x.
      leg.rotation.x = -sz * Math.atan2(SPREAD_Z, FIRST_Y);
    }
    // Querriegel der Schere knapp über dem Boden.
    mesh('Scherenriegel', new THREE.BoxGeometry(0.1, 0.08, SPREAD_Z * 2 - 0.1), stone, null, sx * 1.1, 0.35, 0);
  }

  // Firstbalken entlang x zwischen den beiden Scherenspitzen.
  mesh('Firstbalken', new THREE.BoxGeometry(2.5, 0.14, 0.16), stone, null, 0, FIRST_Y + 0.07, 0);
  // Abschlusskugeln an den Balkenenden.
  mesh('Balkenkugel', new THREE.SphereGeometry(0.09, 10, 8), brass, null, -1.22, FIRST_Y + 0.16, 0);
  mesh('Balkenkugel', new THREE.SphereGeometry(0.09, 10, 8), brass, null, 1.22, FIRST_Y + 0.16, 0);

  // Querbalken (entlang z) unter der Firstmitte, daran die Röhren.
  mesh('Querbalken', new THREE.BoxGeometry(0.12, 0.1, 1.5), brassDark, null, 0, FIRST_Y - 0.16, 0);

  // Hängende Röhren (5 Stück, absteigende Längen) in der Gruppe 'Klaenge'
  // mit Drehpunkt am Querbalken.
  const klaenge = new THREE.Group();
  klaenge.name = 'Klaenge';
  klaenge.position.set(0, FIRST_Y - 0.16, 0);
  m.add(klaenge);
  const lens = [1.35, 1.15, 0.95, 0.78, 0.62];
  const zs = [-0.55, -0.275, 0, 0.275, 0.55];
  for (let i = 0; i < lens.length; i++) {
    const L = lens[i];
    // Aufhängedraht vom Balken zur Röhre.
    mesh('Draht', new THREE.BoxGeometry(0.02, 0.14, 0.02), draht, klaenge, 0, -0.07, zs[i]);
    // Röhre (offen unten), Ursprung an der Oberkante.
    mesh('Klangroehre', new THREE.CylinderGeometry(0.075, 0.075, L, 12, 1, true), brass, klaenge, 0, -0.14 - L / 2, zs[i]);
    // Deckel oben und Klöppelplatte unten.
    mesh('Roehrendeckel', new THREE.CylinderGeometry(0.078, 0.078, 0.04, 12), brassDark, klaenge, 0, -0.13, zs[i]);
    mesh('Kloepelplatte', new THREE.CylinderGeometry(0.05, 0.05, 0.03, 10), brassDark, klaenge, 0, -0.14 - L - 0.02, zs[i]);
  }

  // Schwere Grundplatte, damit der Galgen standsicher wirkt.
  mesh('Standplatte', new THREE.BoxGeometry(2.7, 0.14, 1.1), stone, null, 0, 0.07, 0);

  return m;
}
