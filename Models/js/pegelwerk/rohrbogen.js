import * as THREE from 'three';

// Rohrknie (90°-Bogen) mit Flanschen für Level 18 „Pegelwerk“, liegend auf einem Sattel.
// Außenmaß ≈ 1,45 × 0,62 × 1,45 m, Ursprung unten mittig. Die beiden Enden zeigen
// nach +X und +Z. Variante a: schiefergrau mit Bernsteinband, Variante b: bronzefarben mit Petrolband.
export function createRohrBogen(variant = 'a') {
  const isB = variant === 'b';
  const bogen = new THREE.Group();
  bogen.name = `Rohrbogen_${variant}`;

  const rohr = new THREE.MeshStandardMaterial({ color: isB ? 0x6b5a44 : 0x52666e, roughness: 0.55, metalness: 0.58 });
  const flansch = new THREE.MeshStandardMaterial({ color: 0x2b363c, roughness: 0.7, metalness: 0.5 });
  const stahl = new THREE.MeshStandardMaterial({ color: 0x8b9aa0, roughness: 0.42, metalness: 0.72 });
  const band = new THREE.MeshStandardMaterial({ color: isB ? 0x0f5a5e : 0xd3a64a, roughness: 0.62, metalness: 0.3 });
  const sattel = new THREE.MeshStandardMaterial({ color: 0x2a3236, roughness: 0.88, metalness: 0.2 });

  function add(geo, mat, x, y, z) {
    const m = new THREE.Mesh(geo, mat);
    m.position.set(x, y, z);
    m.castShadow = true;
    m.receiveShadow = true;
    bogen.add(m);
    return m;
  }

  const R = 0.62, r = 0.19;
  const yC = r + 0.08; // Rohrachse über dem Boden

  // Viertel-Torus in der XZ-Ebene: Bogen von +X nach +Z
  // Torus liegt in XY; rotation.x = PI/2 kippt ihn in die XZ-Ebene.
  const arc = add(new THREE.TorusGeometry(R, r, 12, 18, Math.PI / 2), rohr, 0, yC, 0);
  arc.rotation.x = Math.PI / 2;

  // Gerade Rohrstücke an beiden Enden
  const straight = 0.22;
  add(new THREE.CylinderGeometry(r, r, straight, 12), rohr, R + straight / 2, yC, 0).rotation.z = Math.PI / 2;
  add(new THREE.CylinderGeometry(r, r, straight, 12), rohr, 0, yC, R + straight / 2).rotation.x = Math.PI / 2;

  // Flansche an den Enden
  const fGeo = new THREE.CylinderGeometry(0.32, 0.32, 0.07, 14);
  const fx = add(fGeo, flansch, R + straight, yC, 0);
  fx.rotation.z = Math.PI / 2;
  const fz = add(fGeo.clone(), flansch, 0, yC, R + straight);
  fz.rotation.x = Math.PI / 2;
  // Schraubenköpfe an den Flanschen
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    const s1 = add(new THREE.CylinderGeometry(0.032, 0.032, 0.09, 6), stahl, R + straight + 0.01, yC + Math.sin(a) * 0.25, Math.cos(a) * 0.25);
    s1.rotation.z = Math.PI / 2;
    const s2 = add(new THREE.CylinderGeometry(0.032, 0.032, 0.09, 6), stahl, Math.cos(a) * 0.25, yC + Math.sin(a) * 0.25, R + straight + 0.01);
    s2.rotation.x = Math.PI / 2;
  }

  // Farbring am Bogen
  const ring = add(new THREE.TorusGeometry(R, r + 0.012, 8, 4, 0.35), band, 0, yC, 0);
  ring.rotation.x = Math.PI / 2;
  ring.rotation.z = Math.PI / 4 - 0.17;

  // Sattel unter dem Bogen (zwei Backen + Bodenplatte)
  const diag = Math.SQRT1_2;
  add(new THREE.BoxGeometry(1.16, 0.1, 0.5), sattel, 0, 0.05, 0);
  const sattelA = add(new THREE.BoxGeometry(0.22, yC - 0.12, 0.46), sattel, diag * R, (yC - 0.12) / 2 + 0.08, diag * R);
  sattelA.rotation.y = Math.PI / 4;
  // Haltebügel über dem Rohr
  const buegel = add(new THREE.TorusGeometry(r + 0.03, 0.025, 6, 12, Math.PI), stahl, diag * R, yC, diag * R);
  buegel.rotation.y = Math.PI / 4;

  // Blindkappe am Scheitel (Andeutung eines Abzweigs)
  add(new THREE.CylinderGeometry(0.1, 0.1, 0.16, 8), stahl, diag * (R + 0.02), yC + r + 0.06, diag * (R + 0.02));
  add(new THREE.CylinderGeometry(0.15, 0.15, 0.04, 8), band, diag * (R + 0.02), yC + r + 0.15, diag * (R + 0.02));

  return bogen;
}
