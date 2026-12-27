// tiefbecken-pool-ramp.js
import * as THREE from 'three';

const WIDTH = 4;
const HEIGHT = 1.2;
const DEPTH = 4;

/**
 * Beckenrampe – 4 × 1,2 × 4 m (Breite × Höhe × Tiefe).
 * A: dunkle Randstreifen. B: kurze Querstriche.
 * Ursprung mittig in X/Z: Das tiefe Ende liegt bei +Z auf y = 0,
 * das hohe Ende bei −Z auf y = 1,2. Auf y = 0,25 platziert,
 * schließt die Rampe bündig an Beckenboden und Promenade an.
 *
 * @param {'a' | 'b' | 'A' | 'B'} [variant='a']
 * @returns {THREE.Mesh}
 */
export function createTiefbeckenPoolRamp(variant = 'a') {
  const style = String(variant).toLowerCase();
  if (style !== 'a' && style !== 'b') {
    throw new RangeError('Beckenrampe: Variante a oder b erwartet.');
  }

  const halfWidth = WIDTH / 2;
  const halfDepth = DEPTH / 2;
  const positionsByMaterial = [[], [], []];
  const [surface, marking, body] = positionsByMaterial;

  const top = (x, z) => [x, HEIGHT * (halfDepth - z) / DEPTH, z];

  function triangle(buffer, a, b, c) {
    buffer.push(...a, ...b, ...c);
  }

  function quad(buffer, a, b, c, d) {
    triangle(buffer, a, b, c);
    triangle(buffer, a, c, d);
  }

  // Beide Varianten verwenden dieselben Flächen; nur das Material wechselt.
  const xs = [-halfWidth, -1.88, -1.72, -1.22, 1.22, 1.72, 1.88, halfWidth];
  const zs = [-halfDepth, -1.18, -1.02, -0.08, 0.08, 1.02, 1.18, halfDepth];

  for (let i = 0; i < xs.length - 1; i++) {
    for (let j = 0; j < zs.length - 1; j++) {
      const marked = style === 'a'
        ? i === 0 || i === xs.length - 2
        : (i === 2 || i === 4) && j % 2 === 1;

      quad(
        marked ? marking : surface,
        top(xs[i], zs[j]),
        top(xs[i], zs[j + 1]),
        top(xs[i + 1], zs[j + 1]),
        top(xs[i + 1], zs[j]),
      );
    }
  }

  const lowLeft = [-halfWidth, 0, halfDepth];
  const lowRight = [halfWidth, 0, halfDepth];
  const baseLeft = [-halfWidth, 0, -halfDepth];
  const baseRight = [halfWidth, 0, -halfDepth];
  const highLeft = top(-halfWidth, -halfDepth);
  const highRight = top(halfWidth, -halfDepth);

  quad(body, baseLeft, baseRight, lowRight, lowLeft);
  quad(body, baseLeft, highLeft, highRight, baseRight);
  triangle(body, baseLeft, lowLeft, highLeft);
  triangle(body, baseRight, highRight, lowRight);

  const geometry = new THREE.BufferGeometry();
  const positions = new Float32Array(
    positionsByMaterial.reduce((length, buffer) => length + buffer.length, 0),
  );

  let offset = 0;
  positionsByMaterial.forEach((buffer, materialIndex) => {
    positions.set(buffer, offset);
    geometry.addGroup(offset / 3, buffer.length / 3, materialIndex);
    offset += buffer.length;
  });

  geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geometry.computeVertexNormals();
  geometry.computeBoundingBox();

  const mesh = new THREE.Mesh(geometry, [
    new THREE.MeshStandardMaterial({ color: 0xd7c5bd, roughness: 0.86 }),
    new THREE.MeshStandardMaterial({ color: 0x203034, roughness: 0.88 }),
    new THREE.MeshStandardMaterial({ color: 0x769394, roughness: 0.84 }),
  ]);
  mesh.name = 'Beckenrampe';
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  return mesh;
}
