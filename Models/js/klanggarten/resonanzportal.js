// klanggarten-resonance-portal.js
import * as THREE from 'three';

export function createKlanggartenResonancePortal(variant = 'a') {
  const portal = new THREE.Group();
  portal.name = 'KlanggartenResonancePortal';

  const sandstone = new THREE.MeshStandardMaterial({
    color: 0xcab99d,
    roughness: 0.86,
  });
  const shadowStone = new THREE.MeshStandardMaterial({
    color: 0xa39787,
    roughness: 0.82,
  });
  const bronze = new THREE.MeshStandardMaterial({
    color: 0x6e5840,
    metalness: 0.55,
    roughness: 0.58,
  });
  const fascia = new THREE.MeshStandardMaterial(
    variant === 'b'
      ? { color: 0x9891a5, metalness: 0.12, roughness: 0.78 }
      : { color: 0xb49653, metalness: 0.62, roughness: 0.49 },
  );

  function box(name, width, height, depth, x, baseY, z, material) {
    const mesh = new THREE.Mesh(
      new THREE.BoxGeometry(width, height, depth),
      material,
    );
    mesh.name = name;
    mesh.position.set(x, baseY + height / 2, z);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    portal.add(mesh);
  }

  // Lokal: 5,80 × 4,40 × 0,70 m, Standfläche bei y = 0.
  // Spannachse ist X; mit rotation.y = Math.PI / 2 verläuft sie in Nord-Süd-Richtung.
  const postWidth = 0.45;
  const clearWidth = 4.90;
  const postOffset = (clearWidth + postWidth) / 2;

  for (const side of [-1, 1]) {
    const x = side * postOffset;
    const label = side < 0 ? 'Left' : 'Right';

    box(`Plinth${label}`, postWidth, 0.20, 0.70, x, 0, 0, shadowStone);
    box(`Post${label}`, postWidth, 3.50, 0.60, x, 0.20, 0, sandstone);
    box(`Capital${label}`, postWidth, 0.20, 0.70, x, 3.70, 0, shadowStone);

    for (const face of [-1, 1]) {
      box('PostInlay', 0.045, 3.06, 0.012, x, 0.42, face * 0.302, bronze);
    }

    // Die Halter flankieren die 2,40 m breite Anzeige mit je 1 cm Spielraum.
    box(`DisplayBracket${label}`, 0.08, 0.09, 0.26, side * 1.25, 3.82, 0, bronze);
  }

  box('Lintel', 5.80, 0.42, 0.62, 0, 3.90, 0, sandstone);
  box('Coping', 5.80, 0.08, 0.70, 0, 4.32, 0, shadowStone);

  for (const face of [-1, 1]) {
    box('Fascia', 5.66, 0.26, 0.04, 0, 4.02, face * 0.32, fascia);
    for (const baseY of [4.04, 4.25]) {
      box('FasciaTrim', 5.52, 0.012, 0.010, 0, baseY, face * 0.342, bronze);
    }
  }

  // Bezugspunkt für die separate Taktanzeige: Mitte ihrer Unterkante.
  // Ihr 0,60 m hohes Gehäuse schließt oben bündig an den Sturz an.
  const displayMount = new THREE.Object3D();
  displayMount.name = 'RingDisplayMount';
  displayMount.position.set(0, 3.30, 0);
  portal.add(displayMount);

  return portal;
}
