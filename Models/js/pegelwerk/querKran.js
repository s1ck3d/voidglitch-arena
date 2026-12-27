import * as THREE from 'three';

export function createQuerKran(variant = 'a') {
  // Ursprung auf Hallenbodenhöhe; die Traverse verläuft entlang der Z-Achse.
  // Außenmaße: 4 × 62 × 2,4 m. Unterkante y = 6,6 m, Oberkante y = 9 m.
  const crane = new THREE.Group();
  crane.name = 'Querkran';
  crane.userData = {
    variant,
    decorative: true,
    collidable: false,
    walkable: false,
  };

  const yellow = new THREE.MeshStandardMaterial({
    color: 0xf4c430,
    roughness: 0.65,
    metalness: 0.28,
  });
  const darkSteel = new THREE.MeshStandardMaterial({
    color: 0x34383b,
    roughness: 0.78,
    metalness: 0.35,
  });

  const unitBox = new THREE.BoxGeometry(1, 1, 1);
  const up = new THREE.Vector3(0, 1, 0);

  function box(name, material, width, height, depth, x, y, z) {
    const mesh = new THREE.Mesh(unitBox, material);
    mesh.name = name;
    mesh.scale.set(width, height, depth);
    mesh.position.set(x, y, z);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    crane.add(mesh);
    return mesh;
  }

  function brace(name, material, from, to, thickness) {
    const start = new THREE.Vector3(...from);
    const axis = new THREE.Vector3(...to).sub(start);
    const length = axis.length();
    const center = start.addScaledVector(axis, 0.5);
    const mesh = box(
      name, material, thickness, length, thickness, center.x, center.y, center.z,
    );
    mesh.quaternion.setFromUnitVectors(up, axis.multiplyScalar(1 / length));
    return mesh;
  }

  const side = 1.81;
  const lower = 6.75;
  const upper = 8.85;
  const endNode = 30.78;
  const bays = 12;
  const nodes = Array.from({ length: bays + 1 }, (_, i) => (
    (i - bays / 2) * (2 * endNode / bays)
  ));

  for (const x of [-side, side]) {
    box('Untergurt', yellow, 0.38, 0.30, 62, x, lower, 0);
    box('Obergurt', yellow, 0.38, 0.30, 62, x, upper, 0);

    nodes.forEach((z, i) => {
      box('Fachwerkpfosten', yellow, 0.30, upper - lower, 0.28,
        x, (lower + upper) / 2, z);

      if (i < bays) {
        const rising = i % 2 === 0;
        brace('Fachwerkdiagonale', yellow,
          [x, rising ? lower : upper, z],
          [x, rising ? upper : lower, nodes[i + 1]],
          0.22);
      }
    });
  }

  nodes.forEach((z, i) => {
    box('Unterer Querträger', yellow, 3.62, 0.24, 0.30, 0, lower, z);
    box('Oberer Querträger', yellow, 3.62, 0.24, 0.30, 0, upper, z);

    if (i < bays) {
      const x = i % 2 === 0 ? -side : side;
      brace('Oberer Windverband', yellow,
        [x, upper, z], [-x, upper, nodes[i + 1]], 0.16);
    }
  });

  // Nur die Auflager der Traverse; die Kranböcke sind ein eigener Baustein.
  for (const z of [-30, 30]) {
    box('Auflagerplatte', darkSteel, 2.30, 0.16, 2, 0, 6.68, z);
    box('Auflagerquerträger', yellow, 3.70, 0.38, 0.78, 0, 6.92, z);
  }

  // Beidseitige Warnmarkierung über der Mitte des Quergangs.
  const stripes = new THREE.Shape();
  for (let i = 0; i < 4; i += 1) {
    const u = -0.78 + i * 0.34;
    stripes.moveTo(u, -0.26);
    stripes.lineTo(u + 0.15, -0.26);
    stripes.lineTo(u + 0.53, 0.26);
    stripes.lineTo(u + 0.38, 0.26);
    stripes.closePath();
  }
  const stripeGeometry = new THREE.ShapeGeometry(stripes);

  for (const sign of [-1, 1]) {
    box('Warnfeld', darkSteel, 0.04, 0.62, 1.82, sign * 1.963, 7.8, 0);

    const marking = new THREE.Mesh(stripeGeometry, yellow);
    marking.name = 'Gelbe Warnstreifen';
    marking.position.set(sign * 1.984, 7.8, 0);
    marking.rotation.y = sign * Math.PI / 2;
    marking.receiveShadow = true;
    crane.add(marking);
  }

  return crane;
}
