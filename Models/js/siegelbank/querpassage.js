import * as THREE from 'three';

export function createSiegbankQuerpassage(variant = 'a') {
  const group = new THREE.Group();
  group.name = 'Siegelbank – Querpassage';

  // Lokale Außenmaße: 68 × 6 × 4 m (x × z × y).
  // Bei x = 0, y = 0 und z = −22 bzw. +22 platzieren.
  // Der Hauptboden bleibt frei: keine Bodenplatte und keine Schwellen.
  const dark = variant === 'b';
  const terrazzo = new THREE.MeshStandardMaterial({
    color: dark ? 0x68615a : 0xb8a995,
    roughness: 0.84,
  });
  const stone = new THREE.MeshStandardMaterial({
    color: dark ? 0x363431 : 0x504942,
    roughness: 0.77,
  });
  const enamel = new THREE.MeshStandardMaterial({
    color: 0x242322,
    roughness: 0.54,
    metalness: 0.16,
  });
  const brass = new THREE.MeshStandardMaterial({
    color: dark ? 0x967440 : 0xb49051,
    roughness: 0.39,
    metalness: 0.65,
  });

  function box(name, width, depth, bottom, top, x, z, material, collidable = true) {
    const mesh = new THREE.Mesh(
      new THREE.BoxGeometry(width, top - bottom, depth),
      material,
    );
    mesh.name = name;
    mesh.position.set(x, (bottom + top) / 2, z);
    mesh.castShadow = collidable;
    mesh.receiveShadow = true;
    mesh.userData.collidable = collidable;
    group.add(mesh);
    return mesh;
  }

  // Vier Pfeilerpaare rahmen auf beiden Längsseiten die Zugänge
  // zu West-, Mittel- und Ostroute. Die Querachse bleibt pfostenfrei.
  const pierXs = [-33.2, -13, 13, 33.2];
  const pierZ = 2.5;
  const beamDepth = 0.64;

  for (const side of [-1, 1]) {
    const z = side * pierZ;
    const name = side < 0 ? 'Nord' : 'Süd';

    box(`${name} – Längsträger`, 68, beamDepth, 3.36, 4, 0, z, enamel);

    for (const face of [-1, 1]) {
      const trimZ = z + face * (beamDepth / 2 + 0.008);
      box(`${name} – unteres Messingband ${face}`, 67.8, 0.016,
        3.43, 3.48, 0, trimZ, brass, false);
      box(`${name} – oberes Messingband ${face}`, 67.8, 0.016,
        3.84, 3.87, 0, trimZ, brass, false);
    }

    for (const [i, x] of pierXs.entries()) {
      const pier = `${name} – Pfeiler ${i + 1}`;

      box(`${pier} – Sockel`, 1.6, 1, 0, 0.26, x, z, stone);
      box(`${pier} – Sockelstufe`, 1.38, 0.88, 0.26, 0.38, x, z, terrazzo);
      box(`${pier} – Schaft`, 1.18, 0.76, 0.38, 3.1, x, z, terrazzo);
      box(`${pier} – Kapitellstufe`, 1.34, 0.86, 3.1, 3.23, x, z, stone);
      box(`${pier} – Kapitell`, 1.52, 0.96, 3.23, 3.36, x, z, stone);

      for (const face of [-1, 1]) {
        for (const [j, offset] of [-0.19, 0, 0.19].entries()) {
          const rise = offset === 0 ? 0.14 : 0;
          box(`${pier} – Messingader ${face}/${j + 1}`, 0.045, 0.014,
            2.28 - rise, 2.97, x + offset, z + face * 0.387, brass, false);
        }
      }
    }
  }

  // Die Querträger verbinden die Pfeilerpaare nur über Kopfhöhe.
  // An den West- und Ostenden bleibt der Durchgang ebenfalls offen.
  const crossbeamDepth = 2 * pierZ - beamDepth;
  for (const [i, x] of pierXs.entries()) {
    box(`Querträger ${i + 1}`, 1.18, crossbeamDepth, 3.58, 4, x, 0, enamel);
    box(`Querträger ${i + 1} – Messingkante West`, 0.025, crossbeamDepth,
      3.65, 3.7, x - 0.6025, 0, brass, false);
    box(`Querträger ${i + 1} – Messingkante Ost`, 0.025, crossbeamDepth,
      3.65, 3.7, x + 0.6025, 0, brass, false);
  }

  return group;
}
