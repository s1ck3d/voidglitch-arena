import * as THREE from 'three';

// Deko: aufgeschichteter Brennholz-Stapel (drei Lagen Rundhölzer, oben
// Schneedecke), 1,9 m breit, 0,95 m hoch. Rostfreies lowCover-Solid im
// Builder (Deckung dahinter). Variante a = drei Lagen, b = zwei Lagen +
// Schneekante.
export function createSchneekehreWoodpile(variant = 'a') {
  const m = new THREE.Group();
  m.name = 'Schneekehre-Holzstapel';

  const log = new THREE.MeshStandardMaterial({ color: 0x7a5c3d, roughness: 0.9 });
  log.name = 'Holzstapel_Rundholz';
  const cut = new THREE.MeshStandardMaterial({ color: 0xc9b48d, roughness: 0.8 });
  cut.name = 'Holzstapel_Schnittflaeche';
  const snow = new THREE.MeshStandardMaterial({ color: 0xeef3f8, roughness: 0.6 });
  snow.name = 'Holzstapel_Schnee';

  function mesh(name, geometry, surface, parent, x, y, z) {
    const part = new THREE.Mesh(geometry, surface);
    part.name = name;
    part.position.set(x, y, z);
    part.castShadow = true;
    part.receiveShadow = true;
    (parent || m).add(part);
    return part;
  }

  const LOG_R = 0.11;
  const rows = variant === 'b' ? 2 : 3;
  for (let row = 0; row < rows; row++) {
    const n = 5 - row;
    const y = 0.12 + row * (LOG_R * 2 - 0.02);
    for (let i = 0; i < n; i++) {
      const x = (i - (n - 1) / 2) * (LOG_R * 2 + 0.015);
      mesh('Scheit', new THREE.CylinderGeometry(LOG_R, LOG_R, 1.7, 8), log, null, x, y, 0).rotation.z = Math.PI / 2;
      // Stirnseite als heller Deckel.
      mesh('Scheitdeckel', new THREE.CylinderGeometry(LOG_R * 0.99, LOG_R * 0.99, 0.02, 8), cut, null, x, y, 0.86).rotation.z = Math.PI / 2;
    }
  }
  // Schneedecke oben (leichte Wölbung angedeutet).
  mesh('Stapelschnee', new THREE.BoxGeometry(1.55, 0.09, 0.3), snow, null, 0, 0.14 + rows * (LOG_R * 2 - 0.02), 0);
  // Zwei Stützpfosten hinten.
  mesh('Stuetzpfosten', new THREE.BoxGeometry(0.08, 0.7, 0.08), log, null, -0.8, 0.35, -0.2);
  mesh('Stuetzpfosten', new THREE.BoxGeometry(0.08, 0.7, 0.08), log, null, 0.8, 0.35, -0.2);

  return m;
}
