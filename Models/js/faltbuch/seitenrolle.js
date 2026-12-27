// faltbuch-page-roll.js
import * as THREE from 'three';

// Gerollte Riesenseite für Level 8 „Faltbuch“: liegende Papierrolle mit Holzstab,
// Schleifenband und halb ausgerolltem Blatt. Außenmaß ≈ 1,75 × 0,86 × 1,15 m.
// Ursprung: unten mittig. Variante a: Korallband, Variante b: Salbeiband.
export function createFaltbuchPageRoll(variant = 'a') {
  const isB = variant === 'b';
  const roll = new THREE.Group();
  roll.name = `Faltbuch-Seitenrolle-${isB ? 'b' : 'a'}`;

  const std = (color, roughness, metalness = 0, side = false) => {
    const m = new THREE.MeshStandardMaterial({ color, roughness, metalness });
    if (side) m.side = THREE.DoubleSide;
    return m;
  };
  const paper = std(0xf1e6cf, 0.92);
  const paperEdge = std(0xdccdb0, 0.94, 0, true);
  const inner = std(0xcbb894, 0.94);
  const rib = std(isB ? 0x86a08a : 0xd9796d, 0.84);
  const wood = std(0x7a5c46, 0.85);
  const brass = std(0xc59a55, 0.38, 0.6);
  const ink = std(0x4a3a35, 0.86);

  function add(mesh, x, y, z) {
    mesh.position.set(x, y, z);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    roll.add(mesh);
    return mesh;
  }

  const R = 0.4;
  // Rolle (Achse entlang X)
  const body = add(new THREE.Mesh(new THREE.CylinderGeometry(R, R, 1.48, 18), paper), 0, R, 0);
  body.rotation.z = Math.PI / 2;
  // Innenwicklung an beiden Enden
  for (const s of [-1, 1]) {
    const disc = add(new THREE.Mesh(new THREE.CircleGeometry(R * 0.72, 18), inner), s * 0.745, R, 0);
    disc.rotation.y = s * Math.PI / 2;
    disc.castShadow = false;
    const core = add(new THREE.Mesh(new THREE.CircleGeometry(R * 0.24, 12), ink), s * 0.748, R, 0);
    core.rotation.y = s * Math.PI / 2;
    core.castShadow = false;
  }
  // Lose äußere Lage (angedeutete abstehende Papierkante)
  const flap = add(new THREE.Mesh(new THREE.CylinderGeometry(R + 0.014, R + 0.014, 1.44, 5, 1, true, 0.35, 1.15), paperEdge), 0, R, 0);
  flap.rotation.z = Math.PI / 2;
  flap.rotation.x = 0.2;
  flap.castShadow = false;

  // Schleifenband (zwei Ringe) + Schleife
  for (const s of [-1, 1]) {
    const band = add(new THREE.Mesh(new THREE.TorusGeometry(R + 0.012, 0.028, 8, 22), rib), s * 0.36, R, 0);
    band.rotation.y = Math.PI / 2;
  }
  const knot = add(new THREE.Mesh(new THREE.OctahedronGeometry(0.085, 0), rib), -0.36, R + R + 0.03, 0);
  knot.scale.set(1.2, 0.7, 1);
  for (const s of [-1, 1]) {
    const tail = add(new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.015, 0.3), rib), -0.36, R + R + 0.05, s * 0.17);
    tail.rotation.x = s * 0.35;
  }

  // Holzstab mit Messingknäufen
  const rod = add(new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 1.76, 10), wood), 0, R, 0);
  rod.rotation.z = Math.PI / 2;
  for (const s of [-1, 1]) {
    add(new THREE.Mesh(new THREE.SphereGeometry(0.07, 10, 8), brass), s * 0.9, R, 0);
  }

  // Halb ausgerolltes Blatt vor der Rolle (mit angedeuteten Zeilen)
  const flat = add(new THREE.Mesh(new THREE.BoxGeometry(1.36, 0.014, 0.62), paperEdge), 0.05, 0.012, R + 0.44);
  flat.rotation.y = 0.06;
  for (let i = 0; i < 3; i++) {
    const line = add(new THREE.Mesh(new THREE.BoxGeometry(0.96 - i * 0.14, 0.006, 0.03), ink), 0.02 - i * 0.02, 0.022, R + 0.3 + i * 0.13);
    line.rotation.y = 0.06;
    line.castShadow = false;
  }

  return roll;
}
