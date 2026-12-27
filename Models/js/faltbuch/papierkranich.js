// faltbuch-paper-crane.js
import * as THREE from 'three';

// Origami-Kranich für Level 8 „Faltbuch“.
// Varianten a/b: Kranich auf Messingstab mit Sechsecksockel (≈ 0,95 × 1,75 × 0,75 m),
// Ursprung unten mittig, Blick nach +X. Variante a: Creme mit Korallflügelspitzen,
// Variante b: Salbei mit Cremespitzen.
// Varianten c/d: Mobil-Variante ohne Sockel (Ursprung in Körpermitte, dünner Faden
// nach oben) – für das schwebende Kranichmobil über dem Fächerplatz.
export function createFaltbuchPaperCrane(variant = 'a') {
  const isMobile = variant === 'c' || variant === 'd';
  const isB = variant === 'b' || variant === 'd';
  const group = new THREE.Group();
  group.name = `Faltbuch-Papierkranich-${variant}`;

  const std = (color, roughness, flat = false, side = false) => {
    const m = new THREE.MeshStandardMaterial({ color, roughness, flatShading: flat });
    if (side) m.side = THREE.DoubleSide;
    return m;
  };
  const bodyMat = std(isB ? 0x9db69a : 0xf3ead6, 0.88, true);
  const wingMat = std(isB ? 0x9db69a : 0xf3ead6, 0.88, true, true);
  const tipMat = std(isB ? 0xf3ead6 : 0xd9796d, 0.86, true, true);
  const brass = std(0xc59a55, 0.38, false);
  brass.metalness = 0.6;
  const stone = std(isB ? 0x86a08a : 0xe9dcc4, 0.9, false, false);
  const thread = std(0xf3ead6, 0.9, false);

  function add(mesh, parent, x, y, z) {
    mesh.position.set(x, y, z);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    parent.add(mesh);
    return mesh;
  }

  // Dreieck aus drei Punkten (nicht-indiziert, flach)
  function triGeo(points) {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(points.flat()), 3));
    g.computeVertexNormals();
    return g;
  }
  function addTri(parent, mat, a, b, c) {
    const mesh = new THREE.Mesh(triGeo([a, b, c]), mat);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    parent.add(mesh);
    return mesh;
  }
  const lerp3 = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];

  const crane = new THREE.Group();
  crane.name = 'Kranich';
  group.add(crane);

  // Körper: gestauchtes Oktaeder (gefalteter Rumpf)
  const body = add(new THREE.Mesh(new THREE.OctahedronGeometry(0.26, 0), bodyMat), crane, 0, 0, 0);
  body.scale.set(1.75, 0.6, 0.82);
  // Brustfalte
  const chest = add(new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.34, 4), bodyMat), crane, 0.26, 0.05, 0);
  chest.rotation.z = -1.9;
  chest.scale.set(1, 1, 0.85);

  // Flügel: zwei große Dreieckssegel mit Akzent-Spitze
  for (const s of [-1, 1]) {
    const A = [0.3, 0.05, s * 0.07];
    const B = [-0.32, 0.05, s * 0.07];
    const C = [-0.06, 0.74, s * 0.56];
    addTri(crane, wingMat, A, B, C);
    // Spitzendreieck (oberes Drittel) in Akzentfarbe, minimal versetzt
    const off = s * 0.006;
    const A2 = lerp3(A, C, 0.6), A2o = [A2[0], A2[1], A2[2] + off];
    const B2 = lerp3(B, C, 0.6), B2o = [B2[0], B2[1], B2[2] + off];
    const Co = [C[0], C[1], C[2] + off];
    addTri(crane, tipMat, A2o, B2o, Co);
    // Untere Faltkante (Rückseite des Flügels)
    const D = [-0.08, 0.02, s * 0.42];
    addTri(crane, wingMat, A, D, C);
  }

  // Hals mit Kopf und Schwanz
  const neck = add(new THREE.Mesh(new THREE.ConeGeometry(0.1, 0.74, 4), bodyMat), crane, 0.46, 0.3, 0);
  neck.rotation.z = -0.82;
  neck.scale.set(1, 1, 0.62);
  const head = add(new THREE.Mesh(new THREE.ConeGeometry(0.07, 0.32, 4), bodyMat), crane, 0.83, 0.52, 0);
  head.rotation.z = -2.05;
  head.scale.set(1, 1, 0.62);
  const tail = add(new THREE.Mesh(new THREE.ConeGeometry(0.1, 0.62, 4), bodyMat), crane, -0.46, 0.28, 0);
  tail.rotation.z = 0.86;
  tail.scale.set(1, 1, 0.55);

  if (isMobile) {
    // Mobil: Ursprung in Körpermitte, Faden nach oben
    crane.position.set(0, 0, 0);
    add(new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.55, 4), thread), group, 0, 0.62, 0);
    return group;
  }

  // Ständer: Sechsecksockel + Messingstab bis unter den Rumpf
  add(new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.34, 0.08, 6), stone), group, 0, 0.04, 0);
  add(new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.24, 0.07, 6), brass), group, 0, 0.115, 0);
  add(new THREE.Mesh(new THREE.CylinderGeometry(0.026, 0.034, 1.02, 8), brass), group, 0, 0.63, 0);
  crane.position.set(0, 1.24, 0);

  return group;
}
