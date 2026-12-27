// pulsader-echo-horn.js
// Set-Dressing/Schallmal: Echohorn auf Schieferständer (1,95 m) – ein
// trichterförmiges Resonanzhorn mit glühendem Limettenrand, das schräg nach
// oben weist. Variante a: ein großes Horn; Variante b: zwei gespreizte Hörner.
import * as THREE from 'three';

export function createEchoHorn(variant = 'a') {
  const kind = variant === 'b' ? 'b' : 'a';
  const g = new THREE.Group();
  g.name = `Pulsader_Echohorn_${kind}`;

  const graphite = new THREE.MeshStandardMaterial({ color: 0x2f3038, roughness: 0.74, metalness: 0.2, flatShading: true });
  graphite.name = 'Echohorn_Graphit';
  const slate = new THREE.MeshStandardMaterial({ color: 0x1c1c23, roughness: 0.85, metalness: 0.12, flatShading: true });
  slate.name = 'Echohorn_Schiefer';
  const blackberry = new THREE.MeshStandardMaterial({ color: 0x4a2940, roughness: 0.6, metalness: 0.25, flatShading: true });
  blackberry.name = 'Echohorn_Brombeer';
  const steel = new THREE.MeshStandardMaterial({ color: 0x555b66, roughness: 0.42, metalness: 0.68 });
  steel.name = 'Echohorn_Stahl';
  const rim = new THREE.MeshStandardMaterial({
    color: 0xcff752, emissive: 0xc2ff30, emissiveIntensity: 0.95, roughness: 0.34,
  });
  rim.name = 'Echohorn_Limettensaum';

  function add(name, geo, mat, x, y, z, parent) {
    const mesh = new THREE.Mesh(geo, mat);
    mesh.name = name;
    mesh.position.set(x, y, z);
    mesh.castShadow = mat !== rim;
    mesh.receiveShadow = true;
    (parent || g).add(mesh);
    return mesh;
  }

  // Ständer: Schieferplinthe, sechseckige Säule, Querjoch.
  add('Plinthe', new THREE.CylinderGeometry(0.36, 0.42, 0.16, 6), slate, 0, 0.08, 0);
  add('Saeule', new THREE.CylinderGeometry(0.13, 0.2, 0.92, 6), graphite, 0, 0.62, 0);
  add('Saeulenband', new THREE.CylinderGeometry(0.17, 0.19, 0.07, 6), steel, 0, 0.5, 0);
  add('Joch', new THREE.BoxGeometry(0.46, 0.08, 0.16), slate, 0, 1.12, 0);
  for (const s of [-1, 1]) add('Jochwange_' + s, new THREE.BoxGeometry(0.05, 0.24, 0.14), steel, s * 0.2, 1.22, 0);

  function horn(name, parent, scale, rotX, rotZ, rotY) {
    const grp = new THREE.Group();
    grp.name = name;
    grp.position.set(0, 1.22, 0);
    grp.rotation.set(rotX, rotY || 0, rotZ || 0);
    parent.add(grp);
    // Profil: Hals (unten) → glockige Mündung (oben, lokal +y).
    const pts = [
      [0.055, 0.0], [0.07, 0.18], [0.105, 0.4], [0.18, 0.62], [0.30, 0.82], [0.44, 0.96],
    ].map(([r, y]) => new THREE.Vector2(r * scale, y * scale));
    const hornMat = new THREE.MeshStandardMaterial({
      color: kind === 'b' ? 0x3a2a3c : 0x30313a, roughness: 0.62, metalness: 0.28, side: THREE.DoubleSide, flatShading: true,
    });
    hornMat.name = 'Echohorn_Trichter';
    add(name + '_Trichter', new THREE.LatheGeometry(pts, 14), hornMat, 0, 0, 0, grp);
    add(name + '_Saum', new THREE.TorusGeometry(0.44 * scale, 0.032 * scale, 6, 20), rim, 0, 0.96 * scale, 0, grp).rotation.x = Math.PI / 2;
    add(name + '_Mund', new THREE.CircleGeometry(0.44 * scale, 16), new THREE.MeshStandardMaterial({
      color: 0x121016, roughness: 0.9, side: THREE.DoubleSide,
    }), 0, 0.9 * scale, 0, grp).rotation.x = -Math.PI / 2;
    add(name + '_Kern', new THREE.SphereGeometry(0.07 * scale, 8, 6), rim, 0, 0.46 * scale, 0, grp).castShadow = false;
    add(name + '_Halsring', new THREE.CylinderGeometry(0.085 * scale, 0.085 * scale, 0.07 * scale, 10), steel, 0, 0.06 * scale, 0, grp);
    // Achse im Joch.
    add(name + '_Achse', new THREE.CylinderGeometry(0.035, 0.035, 0.52, 8), steel, 0, 0, 0, grp).rotation.z = Math.PI / 2;
    return grp;
  }

  if (kind === 'a') {
    horn('Horn', g, 1.0, 1.0, 0.0, 0.0);
  } else {
    // Zwei gespreizte kleinere Hörner.
    const left = new THREE.Group(); left.name = 'Horn_Paar'; g.add(left);
    horn('Horn_Links', left, 0.72, 0.95, 0.0, 0.0).position.set(-0.2, 1.22, 0);
    horn('Horn_Rechts', left, 0.72, 1.12, 0.0, 0.0).position.set(0.2, 1.22, 0);
    left.children[1].rotation.z = -0.42;
    left.children[1].rotation.x = 0.9;
    left.children[1].rotation.y = 0.3;
  }

  g.userData.pulse = [{ mat: rim, base: 0.95, amp: 0.28, speed: 1.4, phase: kind === 'a' ? 0.2 : 1.6 }];
  return g;
}
