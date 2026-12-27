import * as THREE from 'three';

export function createWartungsKiste(variant = 'a') {
  const kiste = new THREE.Group();
  kiste.name = `Wartungskiste_${variant}`;

  const rumpf = new THREE.MeshStandardMaterial({
    color: 0x52616a,
    roughness: 0.78,
    metalness: 0.32,
  });
  const rahmen = new THREE.MeshStandardMaterial({
    color: 0x303b42,
    roughness: 0.72,
    metalness: 0.48,
  });
  const stahl = new THREE.MeshStandardMaterial({
    color: 0x87959b,
    roughness: 0.48,
    metalness: 0.65,
  });
  const dunkel = new THREE.MeshStandardMaterial({
    color: 0x1f292e,
    roughness: 0.9,
  });
  const markierung = new THREE.MeshStandardMaterial({
    color: 0xd3a64a,
    roughness: 0.82,
  });

  function quader(name, breite, hoehe, tiefe, x, y, z, material) {
    const mesh = new THREE.Mesh(
      new THREE.BoxGeometry(breite, hoehe, tiefe),
      material,
    );
    mesh.name = name;
    mesh.position.set(x, y, z);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    kiste.add(mesh);
    return mesh;
  }

  // Ursprung mittig auf dem Boden; Außenmaß: 2,8 × 1,4 × 1,2 m (X × Z × Y).
  for (const seite of [-1, 1]) {
    quader('Bodenkufe', 2.56, 0.13, 0.27, 0, 0.065, seite * 0.43, rahmen);
  }
  quader('Bodenrahmen', 2.74, 0.12, 1.34, 0, 0.16, 0, rahmen);
  quader('Korpus', 2.70, 0.81, 1.30, 0, 0.605, 0, rumpf);
  quader('Deckelrahmen', 2.80, 0.13, 1.40, 0, 1.075, 0, rahmen);
  quader('Deckelplatte', 2.68, 0.06, 1.28, 0, 1.17, 0, rumpf);

  for (const seite of [-1, 1]) {
    const z = seite;

    for (const x of [-1.24, 1.24]) {
      quader('Eckverstärkung', 0.15, 0.81, 0.06, x, 0.605, z * 0.65, rahmen);

      for (const y of [0.27, 0.92]) {
        quader('Nietkopf', 0.04, 0.04, 0.012, x, y, z * 0.683, stahl);
      }
    }

    quader('Versteifungsrippe', 2.31, 0.09, 0.035, 0, 0.35, z * 0.656, rahmen);

    for (const x of [-0.88, 0.88]) {
      quader('Verschlussplatte', 0.18, 0.17, 0.025, x, 0.925, z * 0.659, dunkel);
      quader('Deckelöse', 0.14, 0.055, 0.025, x, 1.033, z * 0.687, stahl);
      quader('Spannbügel', 0.08, 0.13, 0.032, x, 0.969, z * 0.682, stahl);
    }

    quader('Warnfeld', 0.56, 0.19, 0.016, 0, 0.66, z * 0.654, dunkel);
    for (const x of [-0.16, 0, 0.16]) {
      const streifen = quader(
        'Warnstreifen', 0.052, 0.17, 0.008, x, 0.66, z * 0.664, markierung,
      );
      streifen.rotation.z = -seite * Math.PI / 5;
    }

    const x = seite;
    quader('Griffmulde', 0.02, 0.20, 0.42, x * 1.352, 0.68, 0, dunkel);
    for (const griffZ of [-0.14, 0.14]) {
      quader('Griffhalter', 0.038, 0.09, 0.05, x * 1.368, 0.68, griffZ, rahmen);
    }
    quader('Tragegriff', 0.024, 0.04, 0.32, x * 1.381, 0.68, 0, stahl);
  }

  return kiste;
}
