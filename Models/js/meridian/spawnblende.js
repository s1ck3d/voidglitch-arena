import * as THREE from 'three';

export function createMeridianSpawnblende(variant = 'a') {
  const blende = new THREE.Group();
  blende.name = 'meridian-spawnblende';

  const farben = variant === 'b'
    ? { sockel: 0x77716a, mauer: 0x9a9388, abdeckung: 0xada69b }
    : { sockel: 0x6c7074, mauer: 0x8c9297, abdeckung: 0xa4a9ad };

  function addGranitteil(name, breite, unterkante, oberkante, laenge, farbe) {
    const teil = new THREE.Mesh(
      new THREE.BoxGeometry(breite, oberkante - unterkante, laenge),
      new THREE.MeshStandardMaterial({
        color: farbe,
        roughness: 0.94,
        metalness: 0,
      }),
    );

    teil.name = name;
    teil.position.y = (unterkante + oberkante) / 2;
    teil.castShadow = true;
    teil.receiveShadow = true;
    blende.add(teil);
  }

  // Lokaler Ursprung: Bodenmitte. Die 8-m-Längsachse verläuft entlang Z.
  // Vier Instanzen stehen bei (x, z) = (±43, ±10).
  addGranitteil('Granitsockel', 1.2, 0, 0.26, 8, farben.sockel);
  addGranitteil('Blickdichte Granitmauer', 1.12, 0.26, 2.62, 7.92, farben.mauer);
  addGranitteil('Granitabdeckung', 1.2, 2.62, 2.8, 8, farben.abdeckung);

  return blende;
}
