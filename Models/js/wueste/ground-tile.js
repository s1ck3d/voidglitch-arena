import * as THREE from 'three';

// Fügt indizierte Teil-Geometrien zu einer BufferGeometry zusammen (nur
// position/normal/uv – die Bodenkachel braucht nichts anderes).
function mergeParts(parts) {
  let vertexCount = 0;
  let indexCount = 0;
  for (const g of parts) {
    vertexCount += g.attributes.position.count;
    indexCount += g.index.count;
  }
  const positions = new Float32Array(vertexCount * 3);
  const normals = new Float32Array(vertexCount * 3);
  const uvs = new Float32Array(vertexCount * 2);
  const indices = new Uint16Array(indexCount);
  let vo = 0;
  let io = 0;
  for (const g of parts) {
    const p = g.attributes.position;
    const n = g.attributes.normal;
    const u = g.attributes.uv;
    positions.set(p.array, vo * 3);
    normals.set(n.array, vo * 3);
    if (u) uvs.set(u.array, vo * 2);
    const idx = g.index;
    for (let i = 0; i < idx.count; i++) indices[io + i] = idx.getX(i) + vo;
    vo += p.count;
    io += idx.count;
    g.dispose();
  }
  const out = new THREE.BufferGeometry();
  out.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  out.setAttribute('normal', new THREE.BufferAttribute(normals, 3));
  out.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
  out.setIndex(new THREE.BufferAttribute(indices, 1));
  return out;
}

/**
 * Erstellt eine modulare Wüstenboden-Kachel.
 *
 * X/Z: jeweils -2 bis +2 m
 * Y:   -0,1875 bis 0 m
 *
 * Aufbau: Oberseite mit 24 × 24 Feldern (trägt die Windrippel als Vertexfarben,
 * identisch zur früheren Box), Seiten als einstufiger Rand (Kante der Karte),
 * Unterseite als ein Quad. Die frühere BoxGeometry(4, 0.1875, 4, 24, 3, 24)
 * erzeugte 2880 Dreiecke je Kachel, davon 1728 für unsichtbare Unterseite und
 * zu fein geteilte Seitenwände; sichtbar sind nur 1346.
 *
 * @returns {import('three').Mesh}
 */
export function createDesertGroundTile() {
  const size = 4;
  const halfSize = size / 2;
  const depth = 0.1875;
  const segments = 24;
  const tau = 2 * Math.PI;

  const geometry = mergeParts([
    // Oberseite (+Y) auf y = 0
    new THREE.PlaneGeometry(size, size, segments, segments).rotateX(-Math.PI / 2),
    // Unterseite (-Y) auf y = -depth
    new THREE.PlaneGeometry(size, size, 1, 1).rotateX(Math.PI / 2).translate(0, -depth, 0),
    // Seitenrand (+Z, -Z, +X, -X)
    new THREE.PlaneGeometry(size, depth, segments, 1).translate(0, -depth / 2, halfSize),
    new THREE.PlaneGeometry(size, depth, segments, 1).rotateY(Math.PI).translate(0, -depth / 2, -halfSize),
    new THREE.PlaneGeometry(size, depth, segments, 1).rotateY(Math.PI / 2).translate(halfSize, -depth / 2, 0),
    new THREE.PlaneGeometry(size, depth, segments, 1).rotateY(-Math.PI / 2).translate(-halfSize, -depth / 2, 0),
  ]);

  const positions = geometry.getAttribute('position');
  const normals = geometry.getAttribute('normal');
  const colors = new Float32Array(positions.count * 3);

  const sand = new THREE.Color(0xc6a171);
  const crest = new THREE.Color(0xd9b886);
  const grit = new THREE.Color(0x927354);
  const sediment = new THREE.Color(0x79604c);
  const compactedSand = new THREE.Color(0xb08c62);
  const shade = new THREE.Color();

  for (let i = 0; i < positions.count; i++) {
    const normalY = normals.getY(i);

    if (normalY > 0.5) {
      // Beide gegenüberliegenden Ränder erhalten dieselben Phasen.
      let u = (positions.getX(i) + halfSize) / size;
      let v = (positions.getZ(i) + halfSize) / size;
      u -= Math.floor(u);
      v -= Math.floor(v);

      // Windrippel als weiche Farbbänder, nicht als Höhenversatz.
      const ripplePhase = tau * (u + 4 * v)
        + 0.9 * Math.sin(tau * (2 * u - v));
      const ripple = 0.5 + 0.5 * Math.sin(ripplePhase);

      // Unregelmäßige dunkle Einschlüsse im verdichteten Sand.
      const grainField = 0.5
        + 0.25 * Math.sin(tau * (7 * u + 3 * v))
        + 0.25 * Math.sin(tau * (4 * u - 5 * v));
      const grain = THREE.MathUtils.smoothstep(grainField, 0.53, 0.94);

      shade.copy(sand)
        .lerp(crest, 0.46 * THREE.MathUtils.smoothstep(ripple, 0.45, 1))
        .lerp(grit, 0.28 * grain);
    } else if (normalY < -0.5) {
      shade.copy(sediment);
    } else {
      const height = (positions.getY(i) + depth) / depth;
      const layer = THREE.MathUtils.smoothstep(height, 0.28, 0.92);
      shade.copy(sediment).lerp(compactedSand, layer);
    }

    colors[3 * i] = shade.r;
    colors[3 * i + 1] = shade.g;
    colors[3 * i + 2] = shade.b;
  }

  geometry.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  geometry.computeBoundingBox();
  geometry.computeBoundingSphere();

  const material = new THREE.MeshStandardMaterial({
    vertexColors: true,
    roughness: 0.96,
    metalness: 0,
  });

  const tile = new THREE.Mesh(geometry, material);
  tile.name = 'DesertWasteland_GroundTile_4x4';
  tile.receiveShadow = true;

  return tile;
}
