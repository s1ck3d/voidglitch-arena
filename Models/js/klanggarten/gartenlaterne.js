import * as THREE from 'three';

// Deko: schlanke Gartenlaterne, 1,6 m hoch, Pfosten 0,12 × 0,12 – Spieler
// laufen nicht dagegen fest (kein Solid, aber schlank). Warme Leucht-
// scheiben mit Emissive (0xffe9c0) statt zusätzlichem PointLight:
// Lichtkontrast über Material, nicht über Lichterzahl (Style-Guide).
// Variante a = Sandstein, b = gealtertes Lavendelgrau.
export function createKlanggartenLantern(variant = 'a') {
  const m = new THREE.Group();
  m.name = 'Klanggarten-Laterne';

  const stone = new THREE.MeshStandardMaterial({ color: variant === 'b' ? 0x9d97a8 : 0xc4b7a2, roughness: 0.85 });
  stone.name = 'Laterne_Sandstein';
  const stoneDark = new THREE.MeshStandardMaterial({ color: variant === 'b' ? 0x6e6878 : 0x8b8370, roughness: 0.9 });
  stoneDark.name = 'Laterne_Fuss';
  const brass = new THREE.MeshStandardMaterial({ color: 0xb08d57, roughness: 0.35, metalness: 0.85 });
  brass.name = 'Laterne_Messing';
  const glass = new THREE.MeshStandardMaterial({ color: 0xffe9c0, roughness: 0.4, emissive: 0xffe9c0, emissiveIntensity: 0.85, transparent: true, opacity: 0.92 });
  glass.name = 'Laterne_Glas';

  function mesh(name, geometry, surface, parent, x, y, z) {
    const part = new THREE.Mesh(geometry, surface);
    part.name = name;
    part.position.set(x, y, z);
    part.castShadow = true;
    part.receiveShadow = true;
    (parent || m).add(part);
    return part;
  }

  // Fußplatte.
  mesh('Fussplatte', new THREE.BoxGeometry(0.3, 0.08, 0.3), stoneDark, null, 0, 0.04, 0);
  // Pfosten mit Kapitell-Zwischenring.
  mesh('Pfosten', new THREE.BoxGeometry(0.12, 1.2, 0.12), stone, null, 0, 0.68, 0);
  mesh('Zwischenring', new THREE.BoxGeometry(0.17, 0.05, 0.17), brass, null, 0, 1.28, 0);
  // Leuchtkopf: Rahmen + vier warme Glas-Scheiben.
  mesh('Kopfdeckel', new THREE.BoxGeometry(0.26, 0.05, 0.26), brass, null, 0, 1.52, 0);
  mesh('Kopfbasis', new THREE.BoxGeometry(0.24, 0.05, 0.24), stoneDark, null, 0, 1.31, 0);
  const GL = 0.15;
  for (const [dx, dz, ry] of [[0, 0.09, 0], [0, -0.09, 0], [0.09, 0, Math.PI / 2], [-0.09, 0, Math.PI / 2]]) {
    mesh('Leuchtscheibe', new THREE.BoxGeometry(GL, 0.18, 0.015), glass, null, dx, 1.41, dz).rotation.y = ry;
  }
  // Spitze.
  mesh('Kopfspitze', new THREE.ConeGeometry(0.06, 0.16, 8), brass, null, 0, 1.62, 0);

  return m;
}
