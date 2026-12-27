import * as THREE from 'three';

export function createSchneekehreSchlittenbahn(variant = 'a') {
  const length = 64;
  const width = 6;
  const thickness = 0.05;

  const palette = variant === 'b'
    ? { surface: 0xb9cbd5, sides: 0x9dabb4, grooves: 0x8fabbc, edges: 0xd9e4e9 }
    : { surface: 0xcbd7de, sides: 0xaab9c3, grooves: 0xa1b7c5, edges: 0xe4edf1 };

  const track = new THREE.Group();
  track.name = 'schneekehre-schlittenbahn';
  track.userData.collidable = false;

  const sides = new THREE.MeshStandardMaterial({
    color: palette.sides,
    roughness: 0.95,
  });

  const surface = new THREE.MeshStandardMaterial({
    color: palette.surface,
    roughness: 0.9,
    // Die Oberseite liegt bündig auf Y = 0, auch wenn der Kartenboden durchläuft.
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -2,
  });

  // BoxGeometry verwendet Materialindex 2 für die Oberseite (+Y).
  const base = new THREE.Mesh(
    new THREE.BoxGeometry(length, thickness, width),
    [sides, sides, surface, sides, sides, sides],
  );
  base.name = 'fahrspur';
  base.position.y = -thickness / 2;
  base.receiveShadow = true;
  track.add(base);

  function addMirroredStrips(name, color, stripLength, stripWidth, offsetZ) {
    const geometry = new THREE.PlaneGeometry(stripLength, stripWidth);
    geometry.rotateX(-Math.PI / 2);

    const material = new THREE.MeshStandardMaterial({
      color,
      roughness: 0.9,
      polygonOffset: true,
      polygonOffsetFactor: -2,
      polygonOffsetUnits: -4,
    });

    for (const side of [-1, 1]) {
      const strip = new THREE.Mesh(geometry, material);
      strip.name = `${name}-${side < 0 ? 'nord' : 'sued'}`;
      strip.position.z = side * offsetZ;
      strip.receiveShadow = true;
      track.add(strip);
    }
  }

  // Gleitrillen und Spurränder sind flache Markierungen ohne Kollisionswirkung.
  addMirroredStrips('gleitrille', palette.grooves, 63.6, 0.16, 0.75);
  addMirroredStrips('spurrand', palette.edges, 63.6, 0.08, 2.86);

  return track;
}
