// lichtspiel-overhead-clapper.js
import * as THREE from 'three';

export function createLichtspielOverheadClapper(variant = 'a') {
  const inverted = variant === 'b';
  const root = new THREE.Group();
  root.name = 'Lichtspiel-Hängeklappe';
  // Kartenmitte; lokales y = 0 ist die Unterkante.
  root.position.set(0, 4.8, 0);
  // Reines Szenenobjekt: nicht in die Laufkollision aufnehmen.
  root.userData.collidable = false;

  const material = (color) =>
    new THREE.MeshStandardMaterial({ color, roughness: 0.8 });

  const graphite = material(0x29282b);
  const ivory = material(0xf1e4c7);
  const board = inverted ? ivory : graphite;
  const clapper = inverted ? graphite : ivory;
  const inset = material(inverted ? 0xdfcfaf : 0x363338);
  const ink = material(inverted ? 0x60513f : 0xc5b89e);
  const brass = material(0xa68154);

  function box(parent, name, width, height, depth, x, y, z, finish) {
    const mesh = new THREE.Mesh(
      new THREE.BoxGeometry(width, height, depth),
      finish,
    );
    mesh.name = name;
    mesh.position.set(x, y, z);
    parent.add(mesh);
    return mesh;
  }

  // Außenmaß: 4 × 2 × 0,4 m. Beide Varianten nutzen dieselbe Geometrie.
  box(root, 'Tafel', 4, 1.47, 0.32, 0, 0.735, 0, board);
  box(root, 'Anschlagleiste', 4, 0.11, 0.4, 0, 1.525, 0, clapper);
  box(root, 'Schlagleiste', 4, 0.38, 0.38, 0, 1.81, 0, clapper);

  const stripe = new THREE.Shape();
  stripe.moveTo(0, 0);
  stripe.lineTo(0.25, 0);
  stripe.lineTo(0.47, 0.38);
  stripe.lineTo(0.22, 0.38);
  stripe.closePath();
  const stripeGeometry = new THREE.ShapeGeometry(stripe);

  // Das Motiv ist von der Nord- und der Südbühne aus zu erkennen.
  for (const rotation of [0, Math.PI]) {
    const face = new THREE.Group();
    face.rotation.y = rotation;
    root.add(face);

    box(face, 'Schreibfeld', 3.72, 1.19, 0.016, 0, 0.735, 0.168, inset);
    for (const y of [0.49, 0.87]) {
      box(face, 'Schreiblinie', 3.36, 0.018, 0.008, 0, y, 0.18, ink);
    }
    for (const x of [-0.62, 0.62]) {
      box(face, 'Feldteiler', 0.018, 0.38, 0.008, x, 0.68, 0.18, ink);
    }

    for (let i = 0; i < 6; i += 1) {
      const mark = new THREE.Mesh(stripeGeometry, board);
      mark.position.set(-1.4 + i * 0.55, 1.62, 0.194);
      face.add(mark);
    }

    box(face, 'Scharnierplatte', 0.25, 0.4, 0.012, -1.77, 1.7, 0.193, board);
    for (const y of [1.56, 1.84]) {
      const pin = new THREE.Mesh(
        new THREE.CircleGeometry(0.045, 16),
        brass,
      );
      pin.position.set(-1.77, y, 0.2);
      face.add(pin);
    }
  }

  return root;
}
