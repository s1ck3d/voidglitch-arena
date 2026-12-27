import * as THREE from 'three';

const HALF_WIDTH = 6;
const HALF_DEPTH = 0.5;
const HEIGHT = 12;

/**
 * Randwandsegment, 12 × 1 × 12 m (Breite × Tiefe × Höhe).
 * Der Ursprung liegt mittig an der Unterkante; lokal +Z zeigt zur Spielfläche.
 *
 * a: beide Enden gerade
 * b: Gehrung rechts (+X)
 * c: Gehrung links (−X)
 * d: Gehrung an beiden Enden
 *
 * Für eine 90°-Ecke treffen sich die äußeren Gehrungskanten zweier
 * Segmente am Eckpunkt. Beide Segmente zeigen mit +Z nach innen.
 */
export function createSiegbankRandwand(variant = 'a') {
  if (!['a', 'b', 'c', 'd'].includes(variant)) {
    throw new RangeError(`Unbekannte Randwandvariante: ${variant}`);
  }

  const leftMiter = variant === 'c' || variant === 'd';
  const rightMiter = variant === 'b' || variant === 'd';
  const depth = 2 * HALF_DEPTH;
  const footprint = [
    [-HALF_WIDTH, -HALF_DEPTH],
    [HALF_WIDTH, -HALF_DEPTH],
    [HALF_WIDTH - (rightMiter ? depth : 0), HALF_DEPTH],
    [-HALF_WIDTH + (leftMiter ? depth : 0), HALF_DEPTH],
  ];

  const materials = [
    new THREE.MeshStandardMaterial({
      name: 'Schwarzer Steinsockel',
      color: 0x232323,
      roughness: 0.72,
    }),
    new THREE.MeshStandardMaterial({
      name: 'Gebürstetes Messing',
      color: 0xa88343,
      metalness: 0.7,
      roughness: 0.42,
    }),
    new THREE.MeshStandardMaterial({
      name: 'Heller Kalkstein',
      color: 0xbdb4a3,
      roughness: 0.88,
    }),
    new THREE.MeshStandardMaterial({
      name: 'Dunkler Kalkstein',
      color: 0x746d61,
      roughness: 0.85,
    }),
  ];

  // Die Zierbänder wechseln nur das Material. Alle Wandflächen bleiben eben.
  const bands = [
    [0, 0.94, 0],
    [0.94, 1.00, 1],
    [1.00, 10.92, 2],
    [10.92, 11.04, 3],
    [11.04, 11.10, 1],
    [11.10, 11.28, 3],
    [11.28, 11.33, 1],
    [11.33, HEIGHT, 3],
  ];

  const geometry = new THREE.BufferGeometry();
  const positions = [];
  const vertex = (index, y) => {
    const [x, z] = footprint[index];
    return [x, y, z];
  };

  const quad = (a, b, c, d) => {
    positions.push(...a, ...b, ...c, ...a, ...c, ...d);
  };

  for (const [bottom, top, materialIndex] of bands) {
    const start = positions.length / 3;
    for (let i = 0; i < footprint.length; i += 1) {
      const next = (i + 1) % footprint.length;
      quad(vertex(i, bottom), vertex(i, top), vertex(next, top), vertex(next, bottom));
    }
    geometry.addGroup(start, positions.length / 3 - start, materialIndex);
  }

  geometry.addGroup(positions.length / 3, 6, 0);
  quad(vertex(0, 0), vertex(1, 0), vertex(2, 0), vertex(3, 0));

  geometry.addGroup(positions.length / 3, 6, 3);
  quad(vertex(3, HEIGHT), vertex(2, HEIGHT), vertex(1, HEIGHT), vertex(0, HEIGHT));

  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geometry.computeVertexNormals();
  geometry.computeBoundingBox();
  geometry.computeBoundingSphere();

  const wall = new THREE.Mesh(geometry, materials);
  wall.name = `siegbank-randwand-${variant}`;
  wall.castShadow = true;
  wall.receiveShadow = true;

  // Lokale Eckpunkte der massiven Kollisionshülle. Beim Platzieren mit
  // wall.matrixWorld transformieren und beim Physiksystem registrieren.
  wall.userData.collider = {
    type: 'convex',
    vertices: [
      ...footprint.map(([x, z]) => [x, 0, z]),
      ...footprint.map(([x, z]) => [x, HEIGHT, z]),
    ],
  };

  return wall;
}
