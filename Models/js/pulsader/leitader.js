// pulsader-guide-vein.js
// Set-Dressing/Leading Line: Leitader – flache, unterbrochene Limettenlinie
// in einem Schieferkanal (3,6 m × 0,24 m, 2 cm hoch, begehbar, kollisionsfrei).
// Sie zeigt von den Spawns und Toren zur Mitte (Rücken/Klangkern).
// Variante a: gerade, drei Segmente + Knoten; Variante b: gegabelt mit
// Seitenast nach +z.
import * as THREE from 'three';

export function createGuideVein(variant = 'a') {
  const kind = variant === 'b' ? 'b' : 'a';
  const g = new THREE.Group();
  g.name = `Pulsader_Leitader_${kind}`;

  const channel = new THREE.MeshStandardMaterial({ color: 0x121218, roughness: 0.9, metalness: 0.1 });
  channel.name = 'Leitader_Kanal';
  const glow = new THREE.MeshStandardMaterial({
    color: 0xa8dc36, emissive: 0xc0ff2e, emissiveIntensity: 0.8, roughness: 0.4, metalness: 0.05,
  });
  glow.name = 'Leitader_Limette';
  const node = new THREE.MeshStandardMaterial({
    color: 0xd6ff5a, emissive: 0xd2ff40, emissiveIntensity: 1.1, roughness: 0.32,
  });
  node.name = 'Leitader_Knoten';

  function add(name, geo, mat, x, y, z, parent) {
    const mesh = new THREE.Mesh(geo, mat);
    mesh.name = name;
    mesh.position.set(x, y, z);
    mesh.castShadow = false;
    mesh.receiveShadow = true;
    (parent || g).add(mesh);
    return mesh;
  }

  // Schieferkanal (Bodenplatte).
  add('Kanal', new THREE.BoxGeometry(3.7, 0.012, 0.26), channel, 0, 0.006, 0);
  // Randstege aus dunklem Metall.
  for (const s of [-1, 1]) add('Kanalrand_' + s, new THREE.BoxGeometry(3.72, 0.022, 0.03), channel, 0, 0.011, s * 0.145);

  function segment(name, x, len, w, z, ry, mat, parent) {
    const m = add(name, new THREE.BoxGeometry(len, 0.026, w || 0.075), mat || glow, x, 0.022, z || 0, parent);
    if (ry) m.rotation.y = ry;
    return m;
  }
  function diamond(name, x, z, s, ry, parent) {
    const m = add(name, new THREE.OctahedronGeometry(0.085), node, x, 0.026, z, parent);
    m.scale.set(s * 1.5, 0.22, s * 0.85);
    if (ry) m.rotation.y = ry;
    return m;
  }

  if (kind === 'a') {
    // Gerade Leiter: drei Segmente mit Fugen, ein Knoten.
    segment('Segment_1', -1.42, 0.78, 0.075);
    segment('Segment_2', -0.42, 1.02, 0.075);
    diamond('Knoten_1', 0.28, 0, 0.8);
    segment('Segment_3', 0.98, 0.82, 0.075);
    segment('Segment_4', 1.62, 0.30, 0.05);
  } else {
    // Gegabelt: Hauptlinie nach +x, Seitenast nach +x/+z.
    segment('Segment_1', -1.46, 0.62, 0.075);
    segment('Segment_2', -0.66, 0.82, 0.075);
    diamond('Knoten_1', 0.0, 0.0, 0.95);
    segment('Segment_3', 0.66, 0.62, 0.075);
    segment('Segment_4', 1.46, 0.44, 0.06);
    // Seitenast (Richtung +x,+z unter 40°).
    const ang = -0.7;
    const branch = new THREE.Group();
    branch.name = 'Seitenast';
    branch.position.set(0.02, 0, 0.0);
    branch.rotation.y = ang;
    g.add(branch);
    add('Ast_Kanal', new THREE.BoxGeometry(1.5, 0.012, 0.22), channel, 0.78, 0.006, 0, branch);
    segment('Ast_Segment_1', 0.46, 0.66, 0.07, 0, 0, glow, branch);
    segment('Ast_Segment_2', 1.16, 0.48, 0.06, 0, 0, glow, branch);
    diamond('Ast_Knoten', 1.48, 0, 0.62, 0, branch);
  }

  g.userData.pulse = [
    { mat: glow, base: 0.8, amp: 0.28, speed: 2.0, phase: 0 },
    { mat: node, base: 1.1, amp: 0.4, speed: 2.0, phase: 1.0 },
  ];
  return g;
}
