import * as THREE from 'three';

// a = Petrol / West, b = Koralle / Ost.
// Ursprung: Mitte der Grundfläche auf y = 0. Bedienseite: lokal +Z.
export function createDruckPult(variant = 'a') {
  const isEast = variant === 'b';
  const team = isEast ? 'koralle' : 'petrol';
  const side = isEast ? 'ost' : 'west';
  const root = new THREE.Group();
  root.name = 'Druckpult';
  root.userData = {
    variant: isEast ? 'b' : 'a',
    team,
    side,
    interactionRadius: 1.6,
    bounds: { width: 1.6, depth: 1.2, height: 1.45 },
  };

  const material = (color, roughness, metalness = 0) =>
    new THREE.MeshStandardMaterial({ color, roughness, metalness });

  const frame = material(0x29353a, 0.62, 0.35);
  const steel = material(0x65747c, 0.46, 0.48);
  const inset = material(0x111b20, 0.84);
  const accent = material(isEast ? 0xff795e : 0x007f86, 0.58);
  const buttonFace = material(0x33434b, 0.68);
  const glyph = material(0xf2f7f7, 0.72);

  function mesh(parent, name, geometry, surface, x, y, z) {
    const part = new THREE.Mesh(geometry, surface);
    part.name = name;
    part.position.set(x, y, z);
    parent.add(part);
    return part;
  }

  function box(parent, name, w, h, d, surface, x, y, z) {
    return mesh(parent, name, new THREE.BoxGeometry(w, h, d), surface, x, y, z);
  }

  function disk(parent, name, radius, height, surface, x, y, z) {
    return mesh(
      parent, name, new THREE.CylinderGeometry(radius, radius, height, 32),
      surface, x, y, z,
    );
  }

  function teamBadge(parent, x, y, z, size, onDeck = false) {
    const badge = new THREE.Group();
    badge.name = 'Teamabzeichen';
    badge.position.set(x, y, z);
    if (onDeck) badge.rotation.x = -Math.PI / 2;
    parent.add(badge);

    box(badge, 'Schildrahmen', size, size, 0.018, frame, 0, 0, 0);
    box(badge, 'Teamfarbe', size * 0.86, size * 0.86, 0.008, accent, 0, 0, 0.012);

    const mark = new THREE.Shape();
    if (isEast) {
      const r = size * 0.23;
      mark.moveTo(-r, -r);
      mark.lineTo(r, -r);
      mark.lineTo(r, r);
      mark.lineTo(-r, r);
    } else {
      mark.moveTo(-size * 0.27, -size * 0.19);
      mark.lineTo(size * 0.27, -size * 0.19);
      mark.lineTo(0, size * 0.28);
    }
    mark.closePath();
    mesh(badge, 'Teamzeichen', new THREE.ShapeGeometry(mark), glyph, 0, 0, 0.017);
  }

  box(root, 'Bodenplatte', 1.6, 0.10, 1.2, frame, 0, 0.05, 0);
  box(root, 'Unterbau', 1.32, 0.14, 0.94, steel, 0, 0.17, 0);
  box(root, 'Standsäule', 0.98, 0.96, 0.60, frame, 0, 0.70, -0.035);
  box(root, 'Frontblende', 0.74, 0.68, 0.045, inset, 0, 0.69, 0.276);
  box(root, 'Teamstreifen links', 0.055, 0.62, 0.035, accent, -0.43, 0.70, 0.268);
  box(root, 'Teamstreifen rechts', 0.055, 0.62, 0.035, accent, 0.43, 0.70, 0.268);
  teamBadge(root, 0, 0.76, 0.311, 0.38);

  for (const x of [-0.68, 0.68]) {
    for (const z of [-0.48, 0.48]) {
      disk(root, 'Bodenanker', 0.043, 0.024, steel, x, 0.11, z);
    }
  }

  const angle = Math.PI / 10;
  const deck = new THREE.Group();
  deck.name = 'Bedienfeld';
  deck.rotation.x = angle;
  deck.position.set(0, 1.45 - 0.44 * Math.sin(angle) - 0.075 * Math.cos(angle), -0.035);
  root.add(deck);

  box(deck, 'Pultgehäuse', 1.6, 0.15, 0.88, steel, 0, 0, 0);
  box(deck, 'Bedienfläche', 1.40, 0.024, 0.68, inset, 0, 0.083, 0.025);
  teamBadge(deck, 0, 0.105, -0.12, 0.20, true);

  // Die Spielsteuerung prüft Team und Abstand in der XZ-Ebene und
  // verarbeitet die Aktion. Das Pult speichert oder zeigt keine Gebote.
  function button(x, action, label) {
    const control = new THREE.Group();
    control.name = label;
    control.position.set(x, 0.095, 0.10);
    control.userData.action = action;
    deck.add(control);

    disk(control, 'Tastenfassung', 0.193, 0.026, accent, 0, 0.013, 0);
    const cap = disk(control, 'Taste', 0.155, 0.029, buttonFace, 0, 0.037, 0);
    cap.userData.action = action;

    const horizontal = box(control, 'Querstrich', 0.151, 0.007, 0.033, glyph, 0, 0.053, 0);
    horizontal.userData.action = action;
    if (action === 'addMark') {
      const vertical = box(control, 'Längsstrich', 0.033, 0.007, 0.151, glyph, 0, 0.054, 0);
      vertical.userData.action = action;
    }
  }

  button(-0.40, 'removeMark', 'Marke zurücknehmen');
  button(0.40, 'addMark', 'Marke setzen');

  return root;
}
