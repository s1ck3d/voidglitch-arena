import * as THREE from 'three';

export function createTiefbeckenSkylight(variant = 'a') {
  const skylight = new THREE.Group();
  skylight.name = 'TiefbeckenSkylight';
  skylight.userData.collidable = false;

  // 8 × 0,6 × 4 m, in X/Z zentriert. Lokales Y = 0 ist die Unterkante.
  const rose = variant === 'b';
  const enamel = new THREE.MeshStandardMaterial({
    color: 0x164349,
    roughness: 0.42,
    metalness: 0.18,
  });
  const trim = new THREE.MeshStandardMaterial({
    color: 0xb7aa91,
    roughness: 0.36,
    metalness: 0.48,
  });
  const mullion = new THREE.MeshStandardMaterial({
    color: 0x28575c,
    roughness: 0.5,
    metalness: 0.15,
  });
  const glass = new THREE.MeshStandardMaterial({
    color: rose ? 0xf0d0d5 : 0xf1f2e9,
    roughness: 0.52,
    emissive: rose ? 0xeabcc7 : 0xe9eee1,
    emissiveIntensity: 0.28,
  });

  function place(name, geometry, material, x, y, z) {
    const mesh = new THREE.Mesh(geometry, material);
    mesh.name = name;
    mesh.position.set(x, y, z);
    skylight.add(mesh);
  }

  const openingWidth = 7.4;
  const openingDepth = 3.4;

  function frame(name, width, depth, bottom, height, material) {
    const endDepth = (depth - openingDepth) / 2;
    const sideWidth = (width - openingWidth) / 2;
    const end = new THREE.BoxGeometry(width, height, endDepth);
    const side = new THREE.BoxGeometry(sideWidth, height, openingDepth);
    const y = bottom + height / 2;

    for (const sign of [-1, 1]) {
      place(`${name}-end-${sign}`, end, material, 0, y,
        sign * (openingDepth + endDepth) / 2);
      place(`${name}-side-${sign}`, side, material,
        sign * (openingWidth + sideWidth) / 2, y, 0);
    }
  }

  frame('LowerBezel', 7.84, 3.84, 0, 0.09, enamel);
  frame('MetalInlay', 7.92, 3.92, 0.09, 0.05, trim);
  frame('MainFrame', 8, 4, 0.14, 0.40, enamel);
  frame('TopCap', 7.92, 3.92, 0.54, 0.06, trim);

  const columns = 6;
  const rows = 3;
  const bar = 0.07;
  const paneWidth = (openingWidth - (columns - 1) * bar) / columns;
  const paneDepth = (openingDepth - (rows - 1) * bar) / rows;
  const stepX = paneWidth + bar;
  const stepZ = paneDepth + bar;

  const pane = new THREE.BoxGeometry(paneWidth, 0.075, paneDepth);
  const longBar = new THREE.BoxGeometry(openingWidth, 0.18, bar);
  const shortBar = new THREE.BoxGeometry(bar, 0.18, paneDepth);

  for (let row = 0; row < rows; row++) {
    const z = -openingDepth / 2 + paneDepth / 2 + row * stepZ;

    for (let column = 0; column < columns; column++) {
      const x = -openingWidth / 2 + paneWidth / 2 + column * stepX;
      place(`Glass-${row}-${column}`, pane, glass, x, 0.27, z);

      if (column < columns - 1) {
        place(`Crossbar-${row}-${column}`, shortBar, mullion,
          x + stepX / 2, 0.24, z);
      }
    }

    if (row < rows - 1) {
      place(`LongBar-${row}`, longBar, mullion, 0, 0.24, z + stepZ / 2);
    }
  }

  return skylight;
}
