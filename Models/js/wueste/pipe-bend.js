import * as THREE from 'three';

export function createPipeBend(variant = 'a') {
  const group = new THREE.Group();
  group.name = `PipeBend_${variant}`;

  const clamp = (value, min = 0, max = 1) =>
    Math.min(max, Math.max(min, value));
  const mix = (a, b, t) => a + (b - a) * t;
  const smooth = (t) => t * t * (3 - 2 * t);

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

  // Periodisches Werterauschen für kachelbare Texturen.
  function noiseField(size, random) {
    const grid = Float32Array.from({ length: size * size }, random);

    return (u, v) => {
      const x = u * size;
      const y = v * size;
      const x0 = Math.floor(x);
      const y0 = Math.floor(y);
      const x1 = (x0 + 1) % size;
      const y1 = (y0 + 1) % size;
      const tx = smooth(x - x0);
      const ty = smooth(y - y0);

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
    const colors = new Uint8Array(size * size * 4);
    const heights = new Uint8Array(size * size * 4);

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
          colors[i + channel] = Math.round(
            clamp(mix(base[channel], deposit[channel], amount) + shade, 0, 255),
          );
          heights[i + channel] = height;
        }

        colors[i + 3] = 255;
        heights[i + 3] = 255;
      }
    }

    function makeTexture(pixels, colorSpace) {
      const texture = new THREE.DataTexture(pixels, size, size, THREE.RGBAFormat);
      texture.colorSpace = colorSpace;
      texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
      texture.magFilter = THREE.LinearFilter;
      texture.minFilter = THREE.LinearMipmapLinearFilter;
      texture.generateMipmaps = true;
      texture.needsUpdate = true;
      return texture;
    }

    return new THREE.MeshStandardMaterial({
      map: makeTexture(colors, THREE.SRGBColorSpace),
      bumpMap: makeTexture(heights, THREE.NoColorSpace),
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
  const rimRadius = 0.334;
  const flangeRadius = 0.435;
  // 32 Segmente am Umfang / 16 im Bogen reichen für einen glatt schattierten
  // Rohrbogen (Radius 0,35 m, Sehnenfehler < 2 mm) und halbieren die Dreiecke.
  const radialSegments = 32;
  const bendSegments = 16;

  const startX = -1;
  const startZ = -1 + flangeRadius;
  const endX = 1 - flangeRadius;
  const endZ = 1;
  const bendRadius = 0.90;
  const centerX = endX - bendRadius;
  const centerZ = startZ + bendRadius;
  const bendStart = centerX - startX;
  const arcLength = bendRadius * Math.PI / 2;
  const bendEnd = bendStart + arcLength;
  const length = bendEnd + (endZ - centerZ);

  // s ist die Strecke entlang der Rohrachse; tx/tz bilden ihre Tangente.
  function frameAt(s) {
    if (s <= bendStart) {
      return { x: startX + s, z: startZ, tx: 1, tz: 0 };
    }
    if (s >= bendEnd) {
      return { x: endX, z: endZ - (length - s), tx: 0, tz: 1 };
    }

    const angle = (s - bendStart) / bendRadius;
    const sin = Math.sin(angle);
    const cos = Math.cos(angle);
    return {
      x: centerX + bendRadius * sin,
      z: centerZ - bendRadius * cos,
      tx: cos,
      tz: sin,
    };
  }

  function add(name, geometry, material) {
    const mesh = new THREE.Mesh(geometry, material);
    mesh.name = name;
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    group.add(mesh);
    return mesh;
  }

  // Offener Mantel mit durchgehenden UVs und Normalen an den Bogenübergängen.
  function shell(name, material, radius, from, to, repeatU = 2, repeatV = to - from) {
    const stations = [from];
    for (let i = 0; i <= bendSegments; i++) {
      const s = bendStart + arcLength * (i / bendSegments);
      if (s > from && s < to) stations.push(s);
    }
    stations.push(to);

    const positions = [];
    const normals = [];
    const uvs = [];
    const indices = [];
    const stride = radialSegments + 1;

    for (let row = 0; row < stations.length; row++) {
      const s = stations[row];
      const { x, z, tx, tz } = frameAt(s);

      for (let j = 0; j <= radialSegments; j++) {
        const u = j / radialSegments;
        const angle = (j % radialSegments) * 2 * Math.PI / radialSegments;
        const sin = Math.sin(angle);
        const nx = -tz * sin;
        const ny = Math.cos(angle);
        const nz = tx * sin;

        positions.push(x + radius * nx, axisY + radius * ny, z + radius * nz);
        normals.push(nx, ny, nz);
        uvs.push(u * repeatU, ((s - from) / (to - from)) * repeatV);

        if (row < stations.length - 1 && j < radialSegments) {
          const a = row * stride + j;
          const b = a + 1;
          const c = a + stride;
          const d = c + 1;
          indices.push(a, b, c, b, d, c);
        }
      }
    }

    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    geometry.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3));
    geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
    geometry.setIndex(indices);
    return add(name, geometry, material);
  }

  function ring(name, material, s, direction, inner, outer) {
    const { x, z, tx, tz } = frameAt(s);
    const geometry = new THREE.RingGeometry(inner, outer, radialSegments);
    const mesh = add(name, geometry, material);
    mesh.position.set(x, axisY, z);
    mesh.rotation.y = Math.atan2(direction * tx, direction * tz);
    return mesh;
  }

  const flangeDepth = 0.15;
  const lipDepth = 0.03;
  shell('Rohrmantel', steel, barrelRadius, flangeDepth, length - flangeDepth);
  shell('Innenwand', bore, boreRadius, 0, length);

  const washerGeometry = new THREE.CylinderGeometry(0.022, 0.022, 0.008, 16);
  const boltGeometry = new THREE.CylinderGeometry(0.017, 0.017, 0.017, 6);
  const up = new THREE.Vector3(0, 1, 0);

  for (const isStart of [true, false]) {
    const end = isStart ? 'Eingang' : 'Ausgang';
    const outward = isStart ? -1 : 1;
    const at = (depth) => isStart ? depth : length - depth;

    function endShell(name, radius, near, far, repeatU) {
      const a = at(near);
      const b = at(far);
      shell(`${name}_${end}`, rust, radius, Math.min(a, b), Math.max(a, b), repeatU, 1);
    }

    endShell('Flansch', flangeRadius, lipDepth, flangeDepth, 3);
    ring(`Flansch_Rueckseite_${end}`, rust, at(flangeDepth),
      -outward, barrelRadius, flangeRadius);
    ring(`Flansch_Stirnseite_${end}`, steel, at(lipDepth),
      outward, rimRadius, flangeRadius);
    endShell('Rohrlippe', rimRadius, 0, lipDepth, 2);
    ring(`Schnittkante_${end}`, steel, at(0), outward, boreRadius, rimRadius);

    function endHardware(name, geometry, material, depth, angle) {
      const { x, z, tx, tz } = frameAt(at(depth));
      const lateral = 0.384 * Math.sin(angle);
      const mesh = add(name, geometry, material);
      mesh.position.set(x - tz * lateral, axisY + 0.384 * Math.cos(angle), z + tx * lateral);
      mesh.quaternion.setFromUnitVectors(
        up, new THREE.Vector3(outward * tx, 0, outward * tz),
      );
      mesh.rotateY(angle);
    }

    for (let i = 0; i < 8; i++) {
      const angle = (i + 0.5) * Math.PI / 4;
      endHardware(`Scheibe_${end}_${i + 1}`, washerGeometry, rust, 0.026, angle);
      endHardware(`Schraube_${end}_${i + 1}`, boltGeometry, steel, 0.014, angle);
    }

    const supportS = at(0.395);
    const { x, z, tx, tz } = frameAt(supportS);

    function supportBox(name, material, bottom, width, height, depth) {
      const mesh = add(`${name}_${end}`, new THREE.BoxGeometry(width, height, depth), material);
      mesh.position.set(x, bottom + height / 2, z);
      mesh.rotation.y = -Math.atan2(tz, tx);
    }

    supportBox('Betonfuss', concrete, 0, 0.46, 0.125, 0.84);
    supportBox('Betonblock', concrete, 0.125, 0.40, 0.25, 0.72);
    supportBox('Auflageplatte', steel, 0.375, 0.36, 0.028, 0.65);

    const collarRadius = 0.377;
    const halfCollar = 0.085;
    shell(`Rohrschelle_${end}`, steel, collarRadius,
      supportS - halfCollar, supportS + halfCollar, 2, 1);

    for (const side of [-1, 1]) {
      ring(`Schellenkante_${end}_${side}`, rust, supportS + side * halfCollar,
        side, barrelRadius, collarRadius);

      const lateral = side * 0.266;
      const nut = add(`Ankermutter_${end}_${side}`, boltGeometry, rust);
      nut.position.set(x - tz * lateral, 0.4115, z + tx * lateral);
    }
  }

  return group;
}
