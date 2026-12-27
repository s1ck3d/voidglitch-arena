import * as THREE from 'three';

export function createSiegbankPfeilerpaar(variant = 'a') {
  const group = new THREE.Group();
  group.name = 'siegbank-pfeilerpaar';

  const alternate = variant === 'b';
  const stone = new THREE.MeshStandardMaterial({
    color: alternate ? 0x6b6257 : 0xb4a38b,
    roughness: 0.78,
  });
  const darkStone = new THREE.MeshStandardMaterial({
    color: alternate ? 0x252323 : 0x39332f,
    roughness: 0.66,
  });
  const brass = new THREE.MeshStandardMaterial({
    color: alternate ? 0x987344 : 0xc5a05d,
    metalness: 0.74,
    roughness: 0.36,
  });

  function addBox(parent, name, width, depth, height, x, bottom, z, material) {
    const mesh = new THREE.Mesh(
      new THREE.BoxGeometry(width, height, depth),
      material,
    );
    mesh.name = name;
    mesh.position.set(x, bottom + height / 2, z);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    parent.add(mesh);
  }

  // Außenmaß: 5 × 2 × 6 m. Zwischen den Sockeln bleiben 2,60 m frei.
  // Der Ursprung liegt ebenerdig in der Mitte des Durchgangs.
  for (const side of [-1, 1]) {
    const pillar = new THREE.Group();
    pillar.name = side < 0 ? 'pfeiler-west' : 'pfeiler-ost';
    pillar.position.x = side * 1.9;
    group.add(pillar);

    addBox(pillar, 'sockelplatte', 1.20, 2.00, 0.26, 0, 0.00, 0, darkStone);
    addBox(pillar, 'sockelfuss', 1.12, 1.92, 0.36, 0, 0.26, 0, stone);
    addBox(pillar, 'sockelband', 1.12, 1.92, 0.06, 0, 0.62, 0, brass);
    addBox(pillar, 'sockelabschluss', 1.06, 1.86, 0.12, 0, 0.68, 0, darkStone);
    addBox(pillar, 'schaft', 1.00, 1.80, 4.56, 0, 0.80, 0, stone);
    addBox(pillar, 'kapitellband', 1.06, 1.86, 0.08, 0, 5.36, 0, brass);
    addBox(pillar, 'kapitellstufe', 1.12, 1.92, 0.24, 0, 5.44, 0, stone);
    addBox(pillar, 'deckplatte', 1.20, 2.00, 0.32, 0, 5.68, 0, darkStone);

    // Gleiche Art-déco-Verzierung auf Nord- und Südseite.
    for (const face of [-1, 1]) {
      const label = face < 0 ? 'nord' : 'sued';
      addBox(pillar, `spiegel-${label}`, 0.62, 0.04, 3.76,
        0, 1.20, face * 0.91, darkStone);

      for (const offset of [-1, 0, 1]) {
        const height = offset === 0 ? 3.28 : 2.84;
        addBox(pillar, `messinglinie-${label}-${offset}`, 0.045, 0.025, height,
          offset * 0.16, 3.08 - height / 2, face * 0.936, brass);
      }
    }
  }

  return group;
}
