import * as THREE from 'three';

// Deko: aufgeschichtete Rodelschlitten (Parkerie neben der Bahn), drei
// schräg aneinander gelehnte Rodeln mit Kufen und Sitzfläche. Ca. 1,1 m
// hoch, 1,3 m breit. Komplett kollisionsfrei (nur Deko am Wegesrand).
// Variante a = drei Rodeln, b = zwei Rodeln + Snowboard.
export function createSchneekehreSledRack(variant = 'a') {
  const m = new THREE.Group();
  m.name = 'Schneekehre-Rodelschlitten';

  const runner = new THREE.MeshStandardMaterial({ color: 0x8a6a3f, roughness: 0.7 });
  runner.name = 'Rodel_Kufen';
  const slat = new THREE.MeshStandardMaterial({ color: 0xb5884e, roughness: 0.75 });
  slat.name = 'Rodel_Latten';
  const paint = new THREE.MeshStandardMaterial({ color: 0x9c4a3a, roughness: 0.6 });
  paint.name = 'Rodel_Lack';
  const board = new THREE.MeshStandardMaterial({ color: 0x556b7a, roughness: 0.5 });
  board.name = 'Snowboard_Belag';

  function mesh(name, geometry, surface, parent, x, y, z) {
    const part = new THREE.Mesh(geometry, surface);
    part.name = name;
    part.position.set(x, y, z);
    part.castShadow = true;
    part.receiveShadow = true;
    (parent || m).add(part);
    return part;
  }

  // Eine einzelne Rodel (Ursprung am unteren Kufenende) bauen und als
  // Untergruppe mehrfach anlehnen.
  function rodel() {
    const g = new THREE.Group();
    g.name = 'Rodel';
    // Zwei Kufen (leicht gebogen angedeutet: Boden + Steigung).
    mesh('Kufe', new THREE.BoxGeometry(0.05, 0.06, 1.05), runner, g, -0.18, 0.05, 0);
    mesh('Kufe', new THREE.BoxGeometry(0.05, 0.06, 1.05), runner, g, 0.18, 0.05, 0);
    mesh('Kufenspitze', new THREE.BoxGeometry(0.05, 0.05, 0.18), runner, g, -0.18, 0.1, -0.58).rotation.x = -0.6;
    mesh('Kufenspitze', new THREE.BoxGeometry(0.05, 0.05, 0.18), runner, g, 0.18, 0.1, -0.58).rotation.x = -0.6;
    // Sitzfläche aus Latten.
    mesh('Sitzlatte', new THREE.BoxGeometry(0.09, 0.03, 0.85), slat, g, -0.12, 0.12, 0.03);
    mesh('Sitzlatte', new THREE.BoxGeometry(0.09, 0.03, 0.85), slat, g, 0, 0.12, 0.03);
    mesh('Sitzlatte', new THREE.BoxGeometry(0.09, 0.03, 0.85), slat, g, 0.12, 0.12, 0.03);
    // Sitzkante.
    mesh('Lehne', new THREE.BoxGeometry(0.42, 0.2, 0.04), paint, g, 0, 0.22, 0.45);
    return g;
  }

  // Drei Rodeln schräg aneinandergeneigt (Lehnwinkel ~20°).
  const count = variant === 'b' ? 2 : 3;
  for (let i = 0; i < count; i++) {
    const r = rodel();
    r.position.set((i - (count - 1) / 2) * 0.44, 0, 0);
    r.rotation.x = -0.35 - i * 0.03;
    m.add(r);
  }
  if (variant === 'b') {
    // Snowboard schräg daneben.
    mesh('Snowboard', new THREE.BoxGeometry(0.24, 1.35, 0.04), board, null, 0.75, 0.68, 0.05);
    m.children[m.children.length - 1].rotation.x = -0.42;
  }

  return m;
}
