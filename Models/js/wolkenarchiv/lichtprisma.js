import * as THREE from 'three';

const TAU = 2 * Math.PI;
const RESOLUTION = 128;
const HX = 1.94;
const HZ = 1.25;
const CHAMFER = 0.56;

// Achteckiger Querschnitt mit langen Hauptflächen und schmalen Eckfacetten.
const OUTLINE = [
  [-HX + CHAMFER, -HZ],
  [ HX - CHAMFER, -HZ],
  [ HX, -HZ + CHAMFER],
  [ HX,  HZ - CHAMFER],
  [ HX - CHAMFER,  HZ],
  [-HX + CHAMFER,  HZ],
  [-HX,  HZ - CHAMFER],
  [-HX, -HZ + CHAMFER],
];

let sharedTextures;

function makeTexture(name, colorSpace, sample) {
  const pixels = new Uint8Array(RESOLUTION * RESOLUTION * 4);
  let seed = 0x6ba2f431;

  for (let y = 0; y < RESOLUTION; y++) {
    const v = (y + 0.5) / RESOLUTION;
    for (let x = 0; x < RESOLUTION; x++) {
      const u = (x + 0.5) / RESOLUTION;
      seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
      const grain = seed / 0x100000000 - 0.5;
      const value = Math.round(
        255 * THREE.MathUtils.clamp(sample(u, v, grain), 0, 1),
      );
      const i = 4 * (y * RESOLUTION + x);
      pixels[i] = pixels[i + 1] = pixels[i + 2] = value;
      pixels[i + 3] = 255;
    }
  }

  const texture = new THREE.DataTexture(
    pixels, RESOLUTION, RESOLUTION, THREE.RGBAFormat, THREE.UnsignedByteType,
  );
  texture.name = name;
  texture.colorSpace = colorSpace;
  texture.magFilter = THREE.LinearFilter;
  texture.minFilter = THREE.LinearMipmapLinearFilter;
  texture.generateMipmaps = true;
  texture.needsUpdate = true;
  return texture;
}

function getTextures() {
  if (sharedTextures) return sharedTextures;

  const glaze = makeTexture(
    'Wolkenarchiv_Lichtprisma_Porzellanglasur',
    THREE.SRGBColorSpace,
    (u, v, grain) => 0.974
      + 0.009 * Math.sin(TAU * (2 * u + v))
      + 0.006 * Math.cos(TAU * (u - 3 * v))
      + 0.010 * grain,
  );

  const glow = makeTexture(
    'Wolkenarchiv_Lichtprisma_Lichtmaske',
    THREE.NoColorSpace,
    (u, v) => {
      const edge = Math.min(u, 1 - u, v, 1 - v);
      const rim = 1 - THREE.MathUtils.smoothstep(edge, 0.01, 0.06);
      const distance = Math.abs(u - (0.28 + 0.44 * v));
      const streak = 1 - THREE.MathUtils.smoothstep(distance, 0.025, 0.22);
      return 0.20 + 0.20 * rim
        + 0.44 * streak * Math.sin(Math.PI * v);
    },
  );

  sharedTextures = { glaze, glow };
  return sharedTextures;
}

// Wie bei der Sockelwand liegt die Fase innerhalb der angegebenen Außenmaße.
function beveledBlock(width, height, depth, bevel) {
  const x = width / 2 - bevel;
  const y = height / 2 - bevel;
  const shape = new THREE.Shape();
  shape.moveTo(-x, -y);
  shape.lineTo(-x, y);
  shape.lineTo(x, y);
  shape.lineTo(x, -y);
  shape.closePath();

  const geometry = new THREE.ExtrudeGeometry(shape, {
    depth: depth - 2 * bevel,
    steps: 1,
    bevelEnabled: true,
    bevelThickness: bevel,
    bevelSize: bevel,
    bevelSegments: 2,
  });
  geometry.translate(0, 0, -depth / 2 + bevel);
  return geometry;
}

// Geschlossene Hülle; getrennte Vertices halten Facettenkanten scharf.
function facetedCrystal(rings) {
  const positions = [];
  const uvs = [];
  const colors = [];
  const vertices = rings.map(([y, scale]) =>
    OUTLINE.map(([x, z]) => [x * scale, y, z * scale]),
  );

  function put([x, y, z], [u, v], shade) {
    positions.push(x, y, z);
    uvs.push(u, v);
    colors.push(shade, shade, shade);
  }

  function triangle(a, b, c, uvA, uvB, uvC, shade) {
    put(a, uvA, shade);
    put(b, uvB, shade);
    put(c, uvC, shade);
  }

  const sw = [0, 0];
  const se = [1, 0];
  const nw = [0, 1];
  const ne = [1, 1];
  const facetTones = [1.0, 0.88, 0.96, 0.91, 0.98, 0.86, 0.95, 0.90];

  for (let band = 0; band < vertices.length - 1; band++) {
    const lower = vertices[band];
    const upper = vertices[band + 1];
    for (let i = 0; i < OUTLINE.length; i++) {
      const j = (i + 1) % OUTLINE.length;
      const shade = facetTones[i];
      triangle(lower[i], upper[i], upper[j], sw, nw, ne, shade);
      triangle(lower[i], upper[j], lower[j], sw, ne, se, shade);
    }
  }

  const last = vertices.length - 1;
  for (const end of [0, last]) {
    const [y, scale] = rings[end];
    const center = [0, y, 0];
    const uv = ([x, , z]) => [
      0.5 + x / (2 * HX * scale),
      0.5 + z / (2 * HZ * scale),
    ];
    for (let i = 0; i < OUTLINE.length; i++) {
      const j = (i + 1) % OUTLINE.length;
      const a = vertices[end][end === 0 ? i : j];
      const b = vertices[end][end === 0 ? j : i];
      triangle(center, a, b, uv(center), uv(a), uv(b), 1);
    }
  }

  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geometry.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  geometry.computeVertexNormals();
  return geometry;
}

export function createLightPrism(variant = 'a') {
  if (variant !== 'a' && variant !== 'b') {
    throw new RangeError('createLightPrism: Variante muss "a" oder "b" sein.');
  }

  const milk = variant === 'b';
  const { glaze, glow } = getTextures();
  const group = new THREE.Group();
  group.name = `Wolkenarchiv_B06_Lichtprisma_${variant}`;

  const porcelain = new THREE.MeshStandardMaterial({
    color: 0xf8f4fb, map: glaze, roughness: 0.46,
  });
  const lilac = new THREE.MeshStandardMaterial({
    color: 0xdcd0ed, map: glaze, roughness: 0.54,
  });
  const iris = new THREE.MeshStandardMaterial({
    color: 0x483064, roughness: 0.76,
  });

  function addMesh(name, geometry, material, shadows = true) {
    const mesh = new THREE.Mesh(geometry, material);
    mesh.name = name;
    mesh.castShadow = shadows;
    mesh.receiveShadow = shadows;
    group.add(mesh);
    return mesh;
  }

  function addCourse(name, width, bottom, top, depth, bevel, material) {
    const mesh = addMesh(
      name, beveledBlock(width, top - bottom, depth, bevel), material,
    );
    mesh.position.y = (bottom + top) / 2;
  }

  addCourse('Sockelfuss',       6.00, 0.00, 0.20, 4.00, 0.045, porcelain);
  addCourse('SchattenfugeUnten', 5.76, 0.20, 0.27, 3.76, 0.014, iris);
  addCourse('Massivsockel',     5.68, 0.27, 2.06, 3.68, 0.045, iris);
  addCourse('SchattenfugeOben',  5.78, 2.06, 2.12, 3.78, 0.012, iris);
  addCourse('Deckplatte',      5.92, 2.12, 2.30, 3.92, 0.045, porcelain);
  addCourse('Prismafassung',   3.40, 2.30, 2.45, 2.42, 0.035, iris);

  function addPanels(name, count, span, offset, rotationY) {
    const gap = 0.035;
    const width = (span - (count - 1) * gap) / count;
    const geometry = beveledBlock(width, 1.60, 0.08, 0.012);
    const sin = Math.sin(rotationY);
    const cos = Math.cos(rotationY);

    for (let i = 0; i < count; i++) {
      const u = -span / 2 + width / 2 + i * (width + gap);
      const material = count === 3 && i === 1 ? lilac : porcelain;
      const mesh = addMesh(`${name}_${i + 1}`, geometry, material);
      mesh.position.set(u * cos + offset * sin, 1.165, -u * sin + offset * cos);
      mesh.rotation.y = rotationY;
    }
  }

  addPanels('Porzellan_Sued', 3, 5.46, 1.85, 0);
  addPanels('Porzellan_Nord', 3, 5.46, 1.85, Math.PI);
  addPanels('Porzellan_Ost',  2, 3.48, 2.85, Math.PI / 2);
  addPanels('Porzellan_West', 2, 3.48, 2.85, -Math.PI / 2);

  const coreMaterial = new THREE.MeshStandardMaterial({
    color: milk ? 0xe5dbf7 : 0x543183,
    roughness: 0.36,
    emissive: milk ? 0xe9dcff : 0x8845e5,
    emissiveMap: glow,
    vertexColors: true,
  });

  addMesh(
    milk ? 'Lichtspeicher' : 'Violettkern',
    facetedCrystal([[2.46, 0.27], [3.18, 0.50], [3.87, 0.37], [4.26, 0.10]]),
    coreMaterial,
    false,
  );

  const crownMaterial = new THREE.MeshPhysicalMaterial({
    color: milk ? 0xf6efff : 0xd9bcff,
    roughness: milk ? 0.43 : 0.13,
    transmission: milk ? 0.43 : 0.87,
    thickness: milk ? 0.65 : 0.42,
    ior: 1.46,
    attenuationColor: milk ? 0xe8dafe : 0xab79e6,
    attenuationDistance: milk ? 2.2 : 1.8,
    emissive: milk ? 0xf0e4ff : 0xb984ff,
    emissiveMap: glow,
    vertexColors: true,
  });

  addMesh(
    milk ? 'Milchglaskrone' : 'KlarePrismafacetten',
    facetedCrystal(milk
      ? [[2.43, 0.76], [3.02, 1.00], [4.10, 0.87], [4.80, 0.43]]
      : [[2.43, 0.76], [3.02, 1.00], [4.24, 0.79], [4.80, 0.25]]),
    crownMaterial,
    false,
  );

  // Optional aus dem Renderloop aufrufen; t ist die verstrichene Zeit in Sekunden.
  group.userData.update = (t) => {
    const pulse = Math.sin(TAU * t / 7.5);
    coreMaterial.emissiveIntensity = milk ? 0.63 + 0.06 * pulse : 1.30 + 0.13 * pulse;
    crownMaterial.emissiveIntensity = milk ? 0.50 + 0.06 * pulse : 0.34 + 0.04 * pulse;
  };
  group.userData.update(0);

  return group;
}
