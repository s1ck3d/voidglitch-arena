import * as THREE from 'three';

/**
 * Geschlossene Spawn-Blende für Level 12 „Klanggarten“.
 * Lokale Maße: 9 × 3 × 0,65 m (X × Y × Z), Ursprung mittig an der Unterkante.
 * Im Level um Y um 90° drehen und bei x = ±24 m, y = 0,20 m, z = 0
 * platzieren. Die Blende reicht dann von z = −4,50 m bis z = +4,50 m.
 */
export function createKlanggartenSpawnScreen(variant = 'a') {
  const isEast = variant === 'b';
  const width = 9;
  const height = 3;
  const depth = 0.65;

  const screen = new THREE.Group();
  screen.name = 'Klanggarten: Spawn-Blende';

  const sandstone = new THREE.MeshStandardMaterial({
    color: 0xd9c6a6,
    roughness: 0.91,
  });
  const lavenderGray = new THREE.MeshStandardMaterial({
    color: 0xa39ba6,
    roughness: 0.88,
  });

  // Ein durchgehender, blickdichter Körper ohne seitliche Anbauten.
  // Reihenfolge der Box-Materialien: +X, −X, +Y, −Y, +Z, −Z.
  const body = new THREE.Mesh(
    new THREE.BoxGeometry(width, height, depth),
    [lavenderGray, lavenderGray, lavenderGray, sandstone, sandstone, sandstone],
  );
  body.name = 'Geschlossener Sichtschutz';
  body.position.y = height / 2;
  body.castShadow = true;
  body.receiveShadow = true;
  screen.add(body);

  // Bündige Einlagen: Der Tiefenversatz verhindert Flimmern, ohne die
  // Geometrie über die Außenflächen der Blende hinausragen zu lassen.
  const inlay = new THREE.MeshStandardMaterial({
    color: isEast ? 0xb82d78 : 0x17636a,
    roughness: 0.76,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -1,
  });

  const markParts = [];
  if (isEast) {
    const diamond = new THREE.Shape();
    diamond.moveTo(0, 0.58);
    diamond.lineTo(-0.58, 0);
    diamond.lineTo(0, -0.58);
    diamond.lineTo(0.58, 0);
    diamond.closePath();
    markParts.push({ geometry: new THREE.ShapeGeometry(diamond), y: 0 });
  } else {
    const stroke = new THREE.PlaneGeometry(1.40, 0.19);
    markParts.push(
      { geometry: stroke, y: 0.23 },
      { geometry: stroke, y: -0.23 },
    );
  }

  for (const side of [1, -1]) {
    const mark = new THREE.Group();
    mark.name = isEast ? 'Magentafarbene Raute' : 'Petrolfarbener Doppelstrich';
    mark.position.set(0, height / 2, side * depth / 2);
    mark.rotation.y = side === 1 ? 0 : Math.PI;

    for (const { geometry, y } of markParts) {
      const part = new THREE.Mesh(geometry, inlay);
      part.position.y = y;
      part.receiveShadow = true;
      mark.add(part);
    }

    screen.add(mark);
  }

  return screen;
}
