// scherbenhof-bridge-rail.js
import * as THREE from 'three';

export function createScherbenhofBridgeRail(variant = 'a') {
  const rail = new THREE.Group();
  rail.name = 'Scherbenhof-Brückengeländer';

  // 4 × 1,10 × 0,12 m; der Ursprung liegt mittig auf dem Deck.
  const width = 4;
  const height = 1.10;
  const depth = 0.12;
  const bodyDepth = 0.10;
  const plinthHeight = 0.13;
  const copingHeight = 0.09;
  const isDiamond = variant === 'b';

  const limestone = new THREE.MeshStandardMaterial({
    color: 0xe6ddc8,
    roughness: 0.86,
  });
  const terracotta = new THREE.MeshStandardMaterial({
    color: 0xad674e,
    roughness: 0.91,
  });
  const glaze = new THREE.MeshStandardMaterial({
    color: isDiamond ? 0xbc893c : 0x809373,
    roughness: 0.48,
  });

  function addBox(name, boxHeight, boxDepth, bottom, material) {
    const mesh = new THREE.Mesh(
      new THREE.BoxGeometry(width, boxHeight, boxDepth),
      material,
    );
    mesh.name = name;
    mesh.position.y = bottom + boxHeight / 2;
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    rail.add(mesh);
  }

  // Der geschlossene Grundkörper bleibt in beiden Varianten gleich.
  addBox('Sockel', plinthHeight, depth, 0, terracotta);
  addBox(
    'Geschlossene Brüstung',
    height - plinthHeight - copingHeight,
    bodyDepth,
    plinthHeight,
    limestone,
  );
  addBox('Handlauf', copingHeight, depth, height - copingHeight, limestone);

  function archRelief() {
    const arch = new THREE.Shape();
    const bottom = 0.24;
    const spring = 0.54;
    const outer = 0.32;
    const inner = 0.26;

    arch.moveTo(outer, bottom);
    arch.lineTo(outer, spring);
    arch.absarc(0, spring, outer, 0, Math.PI, false);
    arch.lineTo(-outer, bottom);
    arch.lineTo(-inner, bottom);
    arch.lineTo(-inner, spring);
    arch.absarc(0, spring, inner, Math.PI, 0, true);
    arch.lineTo(inner, bottom);
    arch.closePath();
    return arch;
  }

  function diamondRelief() {
    const diamond = new THREE.Shape();
    diamond.moveTo(0, 0.88);
    diamond.lineTo(0.34, 0.55);
    diamond.lineTo(0, 0.22);
    diamond.lineTo(-0.34, 0.55);
    diamond.closePath();

    // Die Aussparung betrifft nur das Relief, nicht die Brüstung.
    const inset = new THREE.Path();
    inset.moveTo(0, 0.79);
    inset.lineTo(-0.25, 0.55);
    inset.lineTo(0, 0.31);
    inset.lineTo(0.25, 0.55);
    inset.closePath();
    diamond.holes.push(inset);
    return diamond;
  }

  const reliefGeometry = new THREE.ExtrudeGeometry(
    isDiamond ? diamondRelief() : archRelief(),
    { depth: 0.008, bevelEnabled: false, curveSegments: 20 },
  );

  // Beidseitiges Relief, leicht in die Fläche eingelassen.
  // Es bleibt innerhalb der Tiefe von Sockel und Handlauf.
  for (const side of [-1, 1]) {
    for (const x of [-1.5, -0.5, 0.5, 1.5]) {
      const relief = new THREE.Mesh(reliefGeometry, glaze);
      relief.name = isDiamond ? 'Rautenrelief' : 'Rundbogenrelief';
      relief.position.set(x, 0, side * (bodyDepth / 2 - 0.001));
      relief.rotation.y = side === -1 ? Math.PI : 0;
      relief.receiveShadow = true;
      rail.add(relief);
    }
  }

  return rail;
}
