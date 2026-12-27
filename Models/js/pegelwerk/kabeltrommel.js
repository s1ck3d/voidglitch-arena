import * as THREE from 'three';

// Kabeltrommel für Level 18 „Pegelwerk“: Stahltrommel mit aufgerolltem Starkstromkabel,
// Steckdosenleiste und Kabelende. Außenmaß ≈ 1,0 × 1,1 × 0,86 m, Ursprung unten mittig.
// Variante a: gelbes Kabel, Variante b: petrolfarbenes Kabel.
export function createKabeltrommel(variant = 'a') {
  const isB = variant === 'b';
  const trommel = new THREE.Group();
  trommel.name = `Kabeltrommel_${variant}`;

  const scheibe = new THREE.MeshStandardMaterial({ color: 0x3a484e, roughness: 0.7, metalness: 0.4 });
  const kranz = new THREE.MeshStandardMaterial({ color: 0xd3a64a, roughness: 0.72, metalness: 0.2 });
  const kabel = new THREE.MeshStandardMaterial({ color: isB ? 0x1f6a70 : 0x2a2f33, roughness: 0.85 });
  const kabelMark = new THREE.MeshStandardMaterial({ color: isB ? 0xd3a64a : 0xd3a64a, roughness: 0.8 });
  const stahl = new THREE.MeshStandardMaterial({ color: 0x8b9aa0, roughness: 0.45, metalness: 0.7 });
  const leiste = new THREE.MeshStandardMaterial({ color: 0xb8502f, roughness: 0.7 });

  function add(geo, mat, x, y, z) {
    const m = new THREE.Mesh(geo, mat);
    m.position.set(x, y, z);
    m.castShadow = true;
    m.receiveShadow = true;
    trommel.add(m);
    return m;
  }

  // Trommel liegt auf der Kante: Achse entlang X, Scheiben in der YZ-Ebene
  const R = 0.5, w = 0.62, x0 = w / 2;
  // Achse (Standrohr) am Boden
  add(new THREE.CylinderGeometry(0.06, 0.06, w + 0.3, 8), stahl, 0, R, 0).rotation.z = Math.PI / 2;
  // Scheiben
  for (let s = -1; s <= 1; s += 2) {
    const disc = add(new THREE.CylinderGeometry(R, R, 0.06, 20), scheibe, s * x0, R, 0);
    disc.rotation.z = Math.PI / 2;
    // Außenkranz
    const rim = add(new THREE.TorusGeometry(R - 0.035, 0.035, 6, 22), kranz, s * x0, R, 0);
    rim.rotation.y = Math.PI / 2;
    // Speichen
    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * Math.PI * 2 + Math.PI / 4;
      const sp = add(new THREE.BoxGeometry(0.045, R - 0.12, 0.07), scheibe, s * (x0 + 0.035), R + Math.sin(a) * (R / 2 - 0.08), Math.cos(a) * (R / 2 - 0.08));
      sp.rotation.x = a;
      // Handgriff-Loch-Andeutung
    }
    add(new THREE.CylinderGeometry(0.1, 0.1, 0.1, 10), stahl, s * (x0 + 0.03), R, 0).rotation.z = Math.PI / 2;
  }

  // Kabelwicklung: 4 Ringe aus Torus + Füllzylinder
  const kern = add(new THREE.CylinderGeometry(0.34, 0.34, w - 0.08, 16), kabel, 0, R, 0);
  kern.rotation.z = Math.PI / 2;
  for (let i = 0; i < 4; i++) {
    const coil = add(new THREE.TorusGeometry(0.3 + (i % 2) * 0.03, 0.05, 7, 18), kabel, -0.2 + i * 0.135, R, 0);
    coil.rotation.y = Math.PI / 2;
    if (i % 2 === 0) {
      const mark = add(new THREE.TorusGeometry(0.3 + (i % 2) * 0.03, 0.052, 5, 5, 0.4), kabelMark, -0.2 + i * 0.135, R, 0);
      mark.rotation.y = Math.PI / 2;
      mark.rotation.x = 0.9;
    }
  }

  // Kabelende, das zu Boden läuft + Stecker
  const ende = add(new THREE.TorusGeometry(0.28, 0.045, 6, 10, Math.PI * 0.5), kabel, 0.42, 0.28, 0.3);
  ende.rotation.x = Math.PI / 2;
  add(new THREE.BoxGeometry(0.3, 0.1, 0.16), leiste, 0.62, 0.05, 0.44).rotation.y = 0.5;
  add(new THREE.BoxGeometry(0.2, 0.02, 0.1), stahl, 0.62, 0.105, 0.44).rotation.y = 0.5;
  for (let p = 0; p < 2; p++) {
    add(new THREE.CylinderGeometry(0.018, 0.018, 0.05, 6), kabelMark, 0.56 + p * 0.06, 0.12, 0.51).rotation.x = 0.4;
  }

  // Steckdosenleiste an der vorderen Scheibe
  add(new THREE.BoxGeometry(0.1, 0.24, 0.34), leiste, x0 + 0.09, R - 0.04, 0.05);
  for (let p = 0; p < 3; p++) {
    add(new THREE.CylinderGeometry(0.03, 0.03, 0.02, 8), stahl, x0 + 0.145, R - 0.04, -0.07 + p * 0.12).rotation.z = Math.PI / 2;
  }

  // Kabelbinder + Etikett
  add(new THREE.TorusGeometry(0.385, 0.018, 4, 14), kranz, -0.1, R, 0).rotation.y = Math.PI / 2;
  add(new THREE.BoxGeometry(0.02, 0.12, 0.08), kabelMark, x0 + 0.04, R + 0.25, -0.22);

  return trommel;
}
