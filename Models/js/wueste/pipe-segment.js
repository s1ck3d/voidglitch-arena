import * as THREE from 'three';

export function createPipeSegment(variant = 'a') {
  const group = new THREE.Group();
  group.name = `PipeSegment_${variant}`;

  function hash(text) {
    let value = 2166136261;
    for (let i = 0; i < text.length; i++) {
      value = Math.imul(value ^ text.charCodeAt(i), 16777619);
    }
    return value >>> 0;
  }

  function seededRandom(seed) {
    let state = seed >>> 0;
    return () => {
      state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
      return state / 4294967296;
    };
  }

  const clamp = (value, min = 0, max = 1) =>
    Math.min(max, Math.max(min, value));
  const mix = (a, b, t) => a + (b - a) * t;
  const smooth = (t) => t * t * (3 - 2 * t);

  // Periodisches Werterauschen: Die Textur lässt sich nahtlos kacheln.
  function noiseField(size, random) {
    const grid = Float32Array.from({ length: size * size }, random);

    return (u, v) => {
      const x = u * size;
      const y = v * size;
      const x0 = Math.floor(x);
      const y0 = Math.floor(y);
      const tx = smooth(x - x0);
      const ty = smooth(y - y0);
      const x1 = (x0 + 1) % size;
      const y1 = (y0 + 1) % size;

      return mix(
        mix(grid[y0 * size + x0], grid[y0 * size + x1], tx),
        mix(grid[y1 * size + x0], grid[y1 * size + x1], tx),
        ty,
      );
    };
  }

  const palette = {
    concrete: [125, 119, 108],
    sand: [172, 147, 108],
    rust: [126, 67, 42],
    slateSteel: [73, 83, 89],
  };

  function makeMaterial(kind, roughness, metalness, bumpScale) {
    const size = 256;
    const random = seededRandom(hash(`${variant}:${kind}`));
    const broad = noiseField(5, random);
    const detail = noiseField(19, random);
    const fine = noiseField(61, random);
    const colorPixels = new Uint8Array(size * size * 4);
    const heightPixels = new Uint8Array(size * size * 4);

    for (let y = 0; y < size; y++) {
      for (let x = 0; x < size; x++) {
        const u = x / size;
        const v = y / size;
        const a = broad(u, v);
        const b = detail(u, v);
        const c = fine(u, v);
        const grain = random();
        const stain = 0.62 * a + 0.28 * b + 0.10 * c;
        const shade = (b - 0.5) * 24 + (c - 0.5) * 16 + (grain - 0.5) * 14;

        let base;
        let deposit;
        let amount;
        let relief;

        if (kind === 'concrete') {
          base = palette.concrete;
          deposit = palette.sand;
          amount = smooth(clamp((stain - 0.30) / 0.46)) * 0.78;
          const pit = grain < 0.045 && c < 0.45 ? 0.22 : 0;
          relief = 0.47 + 0.19 * b + 0.25 * c - pit;
        } else if (kind === 'steel') {
          base = palette.slateSteel;
          deposit = palette.rust;
          amount = smooth(clamp((stain - 0.49) / 0.20));
          relief = 0.48 + 0.09 * c + amount * (0.11 + 0.23 * grain);
        } else {
          base = palette.rust;
          deposit = palette.sand;
          amount = smooth(clamp((stain - 0.48) / 0.34)) * 0.37;
          relief = 0.34 + 0.26 * b + 0.24 * c + 0.12 * grain;
        }

        const i = (y * size + x) * 4;
        const height = Math.round(clamp(relief) * 255);

        for (let channel = 0; channel < 3; channel++) {
          colorPixels[i + channel] = Math.round(
            clamp(mix(base[channel], deposit[channel], amount) + shade, 0, 255),
          );
          heightPixels[i + channel] = height;
        }

        colorPixels[i + 3] = 255;
        heightPixels[i + 3] = 255;
      }
    }

    function makeTexture(pixels, colorSpace) {
      const texture = new THREE.DataTexture(
        pixels, size, size, THREE.RGBAFormat,
      );
      texture.colorSpace = colorSpace;
      texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
      texture.magFilter = THREE.LinearFilter;
      texture.minFilter = THREE.LinearMipmapLinearFilter;
      texture.generateMipmaps = true;
      texture.needsUpdate = true;
      return texture;
    }

    return new THREE.MeshStandardMaterial({
      map: makeTexture(colorPixels, THREE.SRGBColorSpace),
      bumpMap: makeTexture(heightPixels, THREE.NoColorSpace),
      bumpScale,
      roughness,
      metalness,
    });
  }

  const concrete = makeMaterial('concrete', 0.96, 0.0, 0.020);
  const steel = makeMaterial('steel', 0.72, 0.52, 0.012);
  const rust = makeMaterial('rust', 0.91, 0.24, 0.011);
  const bore = rust.clone();
  bore.side = THREE.BackSide;
  bore.color.setHex(0x79716a);

  const axisY = 0.765;
  const barrelRadius = 0.346;
  const boreRadius = 0.288;
  const flangeRadius = 0.435;
  const rimRadius = 0.334;
  // 32 Segmente am Umfang (statt 64) halbieren die Dreiecke; bei 0,35 m Radius
  // bleibt die glatt schattierte Silhouette praktisch identisch (< 2 mm Abweichung).
  const segments = 32;

  function add(parent, name, geometry, material, x, y, z) {
    const mesh = new THREE.Mesh(geometry, material);
    mesh.name = name;
    mesh.position.set(x, y, z);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    parent.add(mesh);
    return mesh;
  }

  function box(parent, name, material, x, y, z, width, height, depth) {
    return add(
      parent, name, new THREE.BoxGeometry(width, height, depth),
      material, x, y, z,
    );
  }

  function axialCylinder(radius, length, sides, open, repeatU = 1, repeatV = 1) {
    const geometry = new THREE.CylinderGeometry(
      radius, radius, length, sides, 1, open,
    );
    geometry.rotateZ(-Math.PI / 2);

    const uv = geometry.getAttribute('uv');
    for (let i = 0; i < uv.count; i++) {
      uv.setXY(i, uv.getX(i) * repeatU, uv.getY(i) * repeatV);
    }
    return geometry;
  }

  function annulus(name, material, x, normalX, inner, outer) {
    const geometry = new THREE.RingGeometry(inner, outer, segments);
    geometry.rotateY(normalX * Math.PI / 2);
    add(group, name, geometry, material, x, axisY, 0);
  }

  // Durchgehender Innenmantel, ohne Deckel.
  add(group, 'Rohrmantel',
    axialCylinder(barrelRadius, 3.70, segments, true, 2, 4),
    steel, 0, axisY, 0);
  add(group, 'Innenwand',
    axialCylinder(boreRadius, 4, segments, true, 2, 4),
    bore, 0, axisY, 0);

  const washerGeometry = axialCylinder(0.022, 0.008, 16, false);
  const boltGeometry = axialCylinder(0.017, 0.017, 6, false);

  for (const direction of [-1, 1]) {
    const end = direction < 0 ? 'Links' : 'Rechts';

    add(group, `Flansch_${end}`,
      axialCylinder(flangeRadius, 0.12, segments, true, 3),
      rust, direction * 1.91, axisY, 0);
    annulus(`Flansch_Rueckseite_${end}`, rust, direction * 1.85,
      -direction, barrelRadius, flangeRadius);
    annulus(`Flansch_Stirnseite_${end}`, steel, direction * 1.97,
      direction, rimRadius, flangeRadius);

    add(group, `Rohrlippe_${end}`,
      axialCylinder(rimRadius, 0.03, segments, true, 2),
      rust, direction * 1.985, axisY, 0);
    annulus(`Schnittkante_${end}`, steel, direction * 2,
      direction, boreRadius, rimRadius);

    for (let i = 0; i < 8; i++) {
      const angle = (i + 0.5) * Math.PI / 4;
      const y = axisY + Math.cos(angle) * 0.384;
      const z = Math.sin(angle) * 0.384;

      add(group, `Scheibe_${end}_${i + 1}`, washerGeometry, rust,
        direction * 1.974, y, z);
      const bolt = add(group, `Schraube_${end}_${i + 1}`, boltGeometry, steel,
        direction * 1.986, y, z);
      bolt.rotation.x = angle;
    }
  }

  for (const direction of [-1, 1]) {
    const support = new THREE.Group();
    support.name = direction < 0 ? 'Sockel_Links' : 'Sockel_Rechts';
    support.position.x = direction * 1.14;
    group.add(support);

    box(support, 'Betonfuss', concrete, 0, 0.0625, 0, 0.67, 0.125, 1);
    box(support, 'Betonblock', concrete, 0, 0.25, 0, 0.49, 0.25, 0.72);
    box(support, 'Auflageplatte', steel, 0, 0.389, 0, 0.43, 0.028, 0.65);

    const collarRadius = 0.377;
    add(support, 'Rohrschelle',
      axialCylinder(collarRadius, 0.17, segments, true, 2),
      steel, 0, axisY, 0);

    for (const side of [-1, 1]) {
      const edge = new THREE.RingGeometry(barrelRadius, collarRadius, segments);
      edge.rotateY(side * Math.PI / 2);
      add(support, 'Schellenkante', edge, rust, side * 0.085, axisY, 0);

      const nut = add(support, 'Ankermutter', boltGeometry, rust,
        0, 0.4115, side * 0.266);
      nut.rotation.z = Math.PI / 2;
    }
  }

  return group;
}
