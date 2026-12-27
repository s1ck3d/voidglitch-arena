import * as THREE from 'three';

export function createSandDrift(variant = 'a') {
  const key = String(variant);
  const group = new THREE.Group();
  group.name = `SandDrift_${key}`;

  // Der Variantenname bestimmt Form und Körnung reproduzierbar.
  let state = 2166136261;
  for (let i = 0; i < key.length; i++) {
    state = Math.imul(state ^ key.charCodeAt(i), 16777619);
  }
  state = (state >>> 0) || 1;

  function random() {
    state ^= state << 13;
    state ^= state >>> 17;
    state ^= state << 5;
    return (state >>> 0) / 4294967296;
  }

  const bend = 0.28 + 0.12 * random();
  const lean = (random() - 0.5) * 0.32;
  const crestShift = 0.27 + 0.12 * random();
  const rippleOffset = 2 * Math.PI * random();
  const sand = new THREE.Color('#C6A171');
  const crest = new THREE.Color('#D9B886');

  // 16 Ringe × 48 Segmente = 1584 Dreiecke (vorher 48 × 112 = 10640): Die
  // Sandwehe ist eine weiche Mulde; 48 Segmente am Umfang (Sehnenfehler < 5 mm)
  // und 16 Ringe tragen Form, Windrippen-Farbton und BumpMap sichtbar gleich.
  const rings = 16;
  const segments = 48;
  const samples = [];
  let minX = Infinity;
  let maxX = -Infinity;
  let minZ = Infinity;
  let maxZ = -Infinity;
  let maxY = 0;

  function sample(u, v, isRim = false) {
    // Aus der Kreisscheibe wird ein gebogener, seitlich auslaufender Umriss.
    const x = u * (1 - 0.12 * v) + 0.07 * v * v;
    const z = v + bend * (u * u - 0.3) + lean * u;
    const halfWidth = Math.sqrt(Math.max(0, 1 - u * u));
    const t = halfWidth > 1e-8 ? v / halfWidth : 0;

    // Der Kamm liegt in Richtung +Z: langer Luvhang, kurzer Leehang.
    const ridge = crestShift - 0.12 * u * u + 0.42 * lean * u;
    const climb = t < ridge
      ? (t + 1) / (ridge + 1)
      : (1 - t) / (1 - ridge);
    const profile = Math.sin(Math.PI * 0.5 * THREE.MathUtils.clamp(climb, 0, 1));
    // Weicherer Hang (Exponenten gesenkt): der Rand läuft flacher aus statt als
    // flach abgeschnittener Pfannkuchen mit hartem Silhouettenkanten (Dez 2026).
    const taper = halfWidth ** 2.5;

    const phase = 2 * Math.PI * (
      5.8 * v + 0.65 * u * u + 0.13 * Math.sin(4 * u) + lean * u
    ) + rippleOffset;
    const ripple = Math.sin(phase) + 0.22 * Math.sin(2 * phase + 0.7);
    const windward = 1 - THREE.MathUtils.smoothstep(t, ridge - 0.08, ridge + 0.13);
    // Randring sinkt leicht unter Bodenniveau (−0,045): die Wehe verschwindet
    // dann sanft in derebene statt mit harter Schnittkante abzuschließen.
    const y = isRim ? -0.045 : taper * profile ** 1.4 * (1 + 0.019 * windward * ripple);

    const crestBlend = isRim
      ? 0
      : Math.exp(-((t - ridge) ** 2) / (0.21 ** 2)) * taper ** 0.45;
    const rippleShade = 1 - 0.025 * windward * profile * (1 - Math.sin(phase));
    samples.push({ x, y, z, crestBlend, rippleShade });

    minX = Math.min(minX, x);
    maxX = Math.max(maxX, x);
    minZ = Math.min(minZ, z);
    maxZ = Math.max(maxZ, z);
    maxY = Math.max(maxY, y);
  }

  sample(0, 0);
  for (let ring = 1; ring <= rings; ring++) {
    // Der Randring wird outward gescaled (1,16): breiter,Sockel, der in den
    // Boden übergeht — der Übergang bleibt weich, die Silhouette unstätischer.
    const r = ring === rings ? 1.16 : ring / rings;
    for (let j = 0; j < segments; j++) {
      const angle = 2 * Math.PI * j / segments;
      sample(r * Math.cos(angle), r * Math.sin(angle), ring === rings);
    }
  }

  const positions = [];
  const colors = [];
  const uvs = [];
  const indices = [];
  const tint = new THREE.Color();

  // X/Z auf die Sollmaße zentrieren, Y vom Boden bis zum höchsten Punkt.
  for (const s of samples) {
    const u = (s.x - minX) / (maxX - minX);
    const v = (s.z - minZ) / (maxZ - minZ);
    positions.push(4 * (u - 0.5), 0.6 * s.y / maxY, 3 * (v - 0.5));
    uvs.push(u, v);
    tint.copy(sand).lerp(crest, s.crestBlend).multiplyScalar(s.rippleShade);
    colors.push(tint.r, tint.g, tint.b);
  }

  // Die Dreiecke sind so gewunden, dass die Oberfläche nach oben zeigt.
  for (let j = 0; j < segments; j++) {
    const next = (j + 1) % segments;
    indices.push(0, 1 + next, 1 + j);
  }
  for (let ring = 1; ring < rings; ring++) {
    const inner = 1 + (ring - 1) * segments;
    const outer = inner + segments;
    for (let j = 0; j < segments; j++) {
      const next = (j + 1) % segments;
      indices.push(
        inner + j, outer + next, outer + j,
        inner + j, inner + next, outer + next,
      );
    }
  }

  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geometry.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  geometry.computeBoundingBox();
  geometry.computeBoundingSphere();

  // Feines Relief aus einer prozeduralen, kachelbaren Graustufentextur.
  const size = 64;
  const pixels = new Uint8Array(size * size * 4);
  for (let i = 0; i < pixels.length; i += 4) {
    const grain = Math.round(104 + 48 * random());
    pixels[i] = pixels[i + 1] = pixels[i + 2] = grain;
    pixels[i + 3] = 255;
  }

  const bumpMap = new THREE.DataTexture(pixels, size, size, THREE.RGBAFormat);
  bumpMap.wrapS = bumpMap.wrapT = THREE.RepeatWrapping;
  bumpMap.repeat.set(8, 6);
  bumpMap.magFilter = THREE.LinearFilter;
  bumpMap.minFilter = THREE.LinearMipmapLinearFilter;
  bumpMap.generateMipmaps = true;
  bumpMap.needsUpdate = true;

  const material = new THREE.MeshStandardMaterial({
    vertexColors: true,
    roughness: 0.96,
    metalness: 0,
    bumpMap,
    bumpScale: 0.004,
  });

  const mesh = new THREE.Mesh(geometry, material);
  mesh.name = 'SandDrift_Surface';
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  group.add(mesh);

  return group;
}
