import * as THREE from 'three';

// Deko: Brunnenbecken aus Sandstein mit Mittelsäule und Schale – Höhe 1,7 m,
// Durchmesser 3,2 m. Rostfreier Kollisionsspalt (Spieler kann nicht
// hineinlaufen): Builder setzt ein lowCover-Solid (hx/hz 1,7, top 0,55).
// Wasser in Perlmutt (NICHT Petrol, das ist Teamfarbe West) mit ganz
// schwachem warmem Emissive, damit es Licht kontrastreich aufnimmt.
// Variante a = Sandstein, b = blasser Muschelkalk.
export function createKlanggartenBasin(variant = 'a') {
  const m = new THREE.Group();
  m.name = 'Klanggarten-Brunnen';

  const stone = new THREE.MeshStandardMaterial({ color: variant === 'b' ? 0xd3c9b4 : 0xc4b7a2, roughness: 0.85 });
  stone.name = 'Brunnen_Sandstein';
  const stoneDark = new THREE.MeshStandardMaterial({ color: variant === 'b' ? 0xa89d88 : 0x9d9078, roughness: 0.9 });
  stoneDark.name = 'Brunnen_Sockelstein';
  const basinMat = new THREE.MeshStandardMaterial({ color: 0xd9e8e4, roughness: 0.18, metalness: 0.05 });
  basinMat.name = 'Brunnen_Wasser';
  basinMat.emissive = new THREE.Color(0x1c1710);
  const brass = new THREE.MeshStandardMaterial({ color: 0xb08d57, roughness: 0.32, metalness: 0.85 });
  brass.name = 'Brunnen_Messing';

  function mesh(name, geometry, surface, parent, x, y, z) {
    const part = new THREE.Mesh(geometry, surface);
    part.name = name;
    part.position.set(x, y, z);
    part.castShadow = true;
    part.receiveShadow = true;
    (parent || m).add(part);
    return part;
  }

  // Rand des Beckens: Ring aus acht Segmenten (kein Torus, damit die
  // Level-Textur per Box-Projektion sauber greift).
  const SEG = 8;
  for (let i = 0; i < SEG; i++) {
    const a = (i + 0.5) * (Math.PI * 2 / SEG);
    const ring = mesh('Beckenrand', new THREE.BoxGeometry(0.78, 0.55, 0.5), stone, null, Math.cos(a) * 1.36, 0.275, Math.sin(a) * 1.36);
    ring.rotation.y = -a;
  }
  // Bodenring unterm Beckenrand.
  mesh('Sockelring', new THREE.CylinderGeometry(1.55, 1.65, 0.12, 16), stoneDark, null, 0, 0.06, 0);
  // Wasserfläche (leicht versenkt, Fläche emittiert minimales Schimmern).
  mesh('Wasser', new THREE.CylinderGeometry(1.3, 1.3, 0.06, 20), basinMat, null, 0, 0.42, 0);

  // Mittelsäule mit Wandung.
  mesh('Mittelsaeule', new THREE.CylinderGeometry(0.24, 0.3, 0.9, 12), stone, null, 0, 0.9, 0);
  // Kleine Schale (gestapelte Teller) mit Wasserfilm.
  mesh('Schale', new THREE.CylinderGeometry(0.72, 0.5, 0.22, 16), stone, null, 0, 1.4, 0);
  mesh('SchaleWasser', new THREE.CylinderGeometry(0.64, 0.64, 0.05, 16), basinMat, null, 0, 1.5, 0);
  // Bekrönende Messingspitze.
  mesh('Spitze', new THREE.ConeGeometry(0.13, 0.28, 10), brass, null, 0, 1.66, 0);

  return m;
}
