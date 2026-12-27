// tiefbecken-lifebuoy.js
import * as THREE from 'three';

// Rettungsring auf Messingwandhalter für Level 9 „Tiefbecken“ (Wandmontage):
// Porzellanring mit vier Petrol- bzw. Rosésegmenten, Leine und Haltehaken.
// Außenmaß ≈ 0,78 × 0,82 × 0,2 m. Ursprung: Mitte der Rückwand (z = 0),
// Ringmitte bei y = 0, Vorderseite +Z. Variante a: petrolfarbene Segmente,
// Variante b: roséfarbene Segmente.
export function createTiefbeckenLifebuoy(variant = 'a') {
  const isB = variant === 'b';
  const buoy = new THREE.Group();
  buoy.name = `Tiefbecken-Rettungsring-${isB ? 'b' : 'a'}`;

  const std = (color, roughness, metalness = 0) =>
    new THREE.MeshStandardMaterial({ color, roughness, metalness });
  const porcelain = std(0xf1ece2, 0.5);
  const accent = std(isB ? 0xc47a76 : 0x1f555b, 0.6);
  const brass = std(0xc9a468, 0.36, 0.55);
  const rope = std(0xd9c9a8, 0.95);
  const wall = std(0x17474c, 0.45);

  function add(mesh) {
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    buoy.add(mesh);
    return mesh;
  }

  // Wandplatte + Haken
  const plate = add(new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.62, 0.04), wall));
  plate.position.set(0, 0.02, 0.02);
  const plateTrim = add(new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.05, 0.055), brass));
  plateTrim.position.set(0, 0.33, 0.03);
  const plateTrim2 = add(new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.05, 0.055), brass));
  plateTrim2.position.set(0, -0.29, 0.03);
  const hook = add(new THREE.Mesh(new THREE.TorusGeometry(0.05, 0.016, 6, 10, Math.PI * 1.3), brass));
  hook.position.set(0, 0.26, 0.08);
  hook.rotation.y = Math.PI / 2;

  // Ring (Torus in der XY-Ebene, liegt vor der Wand)
  const R = 0.31, r = 0.085;
  const ring = add(new THREE.Mesh(new THREE.TorusGeometry(R, r, 12, 32), porcelain));
  ring.position.set(0, -0.03, 0.15);

  // Vier Farbsegmente
  for (let i = 0; i < 4; i++) {
    const seg = new THREE.Mesh(new THREE.TorusGeometry(R, r + 0.004, 10, 8, Math.PI / 3.2), accent);
    seg.rotation.z = i * Math.PI / 2 + Math.PI / 4 - Math.PI / 6.4;
    seg.position.set(0, -0.03, 0.15);
    seg.castShadow = true;
    buoy.add(seg);
  }

  // Leine außen um den Ring (4 Abschnitte mit leichter Wölbung)
  const ropeR = R + r + 0.02;
  for (let i = 0; i < 4; i++) {
    const a0 = i * Math.PI / 2 + Math.PI / 4 - 0.28;
    const line = new THREE.Mesh(new THREE.TorusGeometry(ropeR, 0.014, 5, 6, 0.56), rope);
    line.rotation.z = a0;
    line.position.set(0, -0.03, 0.15);
    buoy.add(line);
  }
  // Knoten
  for (let i = 0; i < 4; i++) {
    const a = i * Math.PI / 2 + Math.PI / 4;
    const knot = add(new THREE.Mesh(new THREE.SphereGeometry(0.03, 6, 5), rope));
    knot.position.set(Math.cos(a) * ropeR, -0.03 + Math.sin(a) * ropeR, 0.15);
  }

  // Namensschild-Plakette
  const tag = add(new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.08, 0.02), brass));
  tag.position.set(0, 0.36, 0.055);
  const tagIn = add(new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.03, 0.022), wall));
  tagIn.position.set(0, 0.36, 0.058);

  return buoy;
}
