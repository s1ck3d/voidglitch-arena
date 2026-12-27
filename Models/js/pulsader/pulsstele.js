// pulsader-pulse-stele.js
// Set-Dressing/Wegmarke: Pulsstele (3,1 m) – verjüngter Graphitmonolith auf
// Schieferplinthe mit senkrechten, glimmenden Limettenfurchen auf allen vier
// Seiten. Variante a: eine lange, zwei kurze Furchen; Variante b: drei
// gestaffelte Striche + Leuchtraute an der Spitze.
import * as THREE from 'three';

export function createPulseStele(variant = 'a') {
  const kind = variant === 'b' ? 'b' : 'a';
  const g = new THREE.Group();
  g.name = `Pulsader_Pulsstele_${kind}`;

  const graphite = new THREE.MeshStandardMaterial({ color: 0x2f3038, roughness: 0.78, metalness: 0.16, flatShading: true });
  graphite.name = 'Pulsstele_Graphit';
  const dark = new THREE.MeshStandardMaterial({ color: 0x18181f, roughness: 0.86, metalness: 0.14, flatShading: true });
  dark.name = 'Pulsstele_Dunkel';
  const blackberry = new THREE.MeshStandardMaterial({ color: 0x49263e, roughness: 0.62, metalness: 0.2, flatShading: true });
  blackberry.name = 'Pulsstele_Brombeer';
  const glow = new THREE.MeshStandardMaterial({
    color: 0xcff752, emissive: 0xc2ff30, emissiveIntensity: 0.9, roughness: 0.36,
  });
  glow.name = 'Pulsstele_Limettenglimmen';

  function add(name, geo, mat, x, y, z, parent) {
    const mesh = new THREE.Mesh(geo, mat);
    mesh.name = name;
    mesh.position.set(x, y, z);
    mesh.castShadow = mat !== glow;
    mesh.receiveShadow = true;
    (parent || g).add(mesh);
    return mesh;
  }

  // Plinthe und Sockel.
  add('Plinthe', new THREE.BoxGeometry(0.98, 0.16, 0.98), dark, 0, 0.08, 0);
  add('Sockel', new THREE.BoxGeometry(0.84, 0.16, 0.84), blackberry, 0, 0.24, 0);
  add('Sockelkante', new THREE.BoxGeometry(0.90, 0.05, 0.90), graphite, 0, 0.335, 0);

  // Verjüngter Schaft (4-seitige Pyramidenstumpf-Geometrie, um 45° gedreht).
  const shaftBottom = 0.36, shaftTop = 2.78;
  const rBottom = 0.50, rTop = 0.415;
  const shaft = add('Schaft', new THREE.CylinderGeometry(rTop, rBottom, shaftTop - shaftBottom, 4), graphite, 0, (shaftBottom + shaftTop) / 2, 0);
  shaft.rotation.y = Math.PI / 4;
  add('Schaftfuge', new THREE.BoxGeometry(0.62, 0.05, 0.62), dark, 0, 1.62, 0);
  // Krone: Deckplatte + schräge Bruchspitze.
  add('Krone', new THREE.BoxGeometry(0.66, 0.12, 0.66), dark, 0, 2.84, 0);
  const peak = add('Bruchspitze', new THREE.ConeGeometry(0.30, 0.42, 4), graphite, 0, 3.08, 0);
  peak.rotation.y = Math.PI / 4;
  peak.rotation.z = 0.08;

  // Halbe Breite der Schaftfläche auf Höhe y.
  function faceZ(y) {
    const t = (y - shaftBottom) / (shaftTop - shaftBottom);
    return (rBottom + (rTop - rBottom) * t) / Math.SQRT2;
  }

  // Senkrechte Furchen auf allen vier Seiten.
  const grooves = kind === 'a'
    ? [[1.12, 0.96], [1.98, 0.40], [2.44, 0.34]]
    : [[0.98, 0.56], [1.52, 0.86], [2.22, 0.34]];
  for (let side = 0; side < 4; side++) {
    const grp = new THREE.Group();
    grp.name = 'Furchen_' + side;
    grp.rotation.y = side * Math.PI / 2;
    g.add(grp);
    for (let i = 0; i < grooves.length; i++) {
      const [cy, h] = grooves[i];
      add('Furche_' + side + '_' + i, new THREE.BoxGeometry(i === 0 ? 0.05 : 0.04, h, 0.03), glow, (i === 0 ? 0 : (i === 1 ? -0.085 : 0.085)), cy, faceZ(cy) + 0.004, grp);
    }
    // Leuchtmarke zwischen den Furchen.
    const markY = kind === 'a' ? 2.5 : 2.58;
    const mark = add('Leuchtmarke_' + side, new THREE.OctahedronGeometry(0.085), glow, 0, markY, faceZ(markY) + 0.01, grp);
    mark.scale.set(0.8, 1.1, 0.24);
  }

  g.userData.pulse = [{ mat: glow, base: 0.9, amp: 0.32, speed: 1.9, phase: kind === 'a' ? 0.2 : 1.5 }];
  return g;
}
