import * as THREE from 'three';

export function createNachtprobeTerrazzoTile() {
  const size = 4;
  const thickness = 0.2;
  const resolution = 256;
  const albedo = new Uint8Array(resolution * resolution * 4);
  const surface = new Uint8Array(albedo.length);

  // Ein eigener Seed lässt alle Kacheln gleich aussehen.
  let seed = 0x8a31f26d;
  function random() {
    seed ^= seed << 13;
    seed ^= seed >>> 17;
    seed ^= seed << 5;
    return (seed >>> 0) / 4294967296;
  }

  // Dunkler Stein mit feiner Körnung.
  for (let i = 0; i < albedo.length; i += 4) {
    const grain = Math.floor(random() * 11) - 5;
    albedo.set([48 + grain, 43 + grain, 53 + grain, 255], i);
  }

  // Kleine, leicht unregelmäßige Mineraleinschlüsse.
  const chips = [
    [93, 77, 89],    // Pflaume
    [103, 97, 103],  // Kalkgrau
    [72, 75, 86],    // Schiefer
    [117, 101, 87],  // Warmer Stein
  ];

  for (let n = 0; n < 1050; n++) {
    const cx = Math.floor(random() * resolution);
    const cy = Math.floor(random() * resolution);
    const rx = 0.7 + random() * 1.8;
    const ry = 0.6 + random() * 1.4;
    const skew = (random() - 0.5) * 0.9;
    const color = chips[Math.floor(random() * chips.length)];

    for (let dy = -2; dy <= 2; dy++) {
      for (let dx = -4; dx <= 4; dx++) {
        if (((dx + skew * dy) / rx) ** 2 + (dy / ry) ** 2 > 1) continue;
        const x = (cx + dx + resolution) % resolution;
        const y = (cy + dy + resolution) % resolution;
        albedo.set([...color, 255], (y * resolution + x) * 4);
      }
    }
  }

  for (let y = 0; y < resolution; y++) {
    for (let x = 0; x < resolution; x++) {
      const i = (y * resolution + x) * 4;
      const edge = Math.min(x, y, resolution - 1 - x, resolution - 1 - y);
      const seam = edge === 0;
      const brass = edge === 5 || edge === 6;
      const grain = Math.floor(random() * 9) - 4;

      if (seam) albedo.set([29, 26, 32, 255], i);
      if (brass) albedo.set([135 + grain, 103 + grain, 66 + grain, 255], i);

      // MeshStandardMaterial liest Rauheit aus Grün, Metallgrad aus Blau.
      const roughness = brass ? 132 : seam ? 234 : 188 + grain;
      surface.set([255, roughness, brass ? 205 : 0, 255], i);
    }
  }

  function makeTexture(data, name, colorSpace) {
    const texture = new THREE.DataTexture(
      data, resolution, resolution, THREE.RGBAFormat
    );
    texture.name = name;
    texture.colorSpace = colorSpace;
    texture.generateMipmaps = true;
    texture.minFilter = THREE.LinearMipmapLinearFilter;
    texture.magFilter = THREE.LinearFilter;
    texture.needsUpdate = true;
    return texture;
  }

  const colorMap = makeTexture(albedo, 'Nachtprobe_Terrazzo_Farbe', THREE.SRGBColorSpace);
  const surfaceMap = makeTexture(surface, 'Nachtprobe_Terrazzo_Material', THREE.NoColorSpace);

  const top = new THREE.MeshStandardMaterial({
    map: colorMap,
    roughnessMap: surfaceMap,
    metalnessMap: surfaceMap,
    roughness: 1,
    metalness: 1,
  });

  const sides = new THREE.MeshStandardMaterial({
    color: 0x242129,
    roughness: 0.92,
  });

  const group = new THREE.Group();
  group.name = 'Nachtprobe_Terrazzokachel_4x4';

  // Materialreihenfolge der Box: +x, -x, +y, -y, +z, -z.
  const slab = new THREE.Mesh(
    new THREE.BoxGeometry(size, thickness, size),
    [sides, sides, top, sides, sides, sides]
  );
  slab.name = 'Terrazzo_Bodenplatte';
  slab.position.y = -thickness / 2;
  slab.receiveShadow = true;
  group.add(slab);

  return group;
}
