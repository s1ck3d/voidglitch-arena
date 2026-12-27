import * as THREE from 'three';

export function createTreibholzstamm(variant = 'a') {
  const variantName = String(variant);
  const group = new THREE.Group();
  group.name = `Treibholzstamm_${variantName}`;

  let seed = 2166136261;
  for (let i = 0; i < variantName.length; i++) {
    seed = Math.imul(seed ^ variantName.charCodeAt(i), 16777619);
  }

  const TAU = Math.PI * 2;
  const mix = (a, b, t) => a + (b - a) * t;
  const smooth = (a, b, x) => {
    const t = THREE.MathUtils.clamp((x - a) / (b - a), 0, 1);
    return t * t * (3 - 2 * t);
  };

  function hash(x, y) {
    let h = seed ^ Math.imul(x, 374761393) ^ Math.imul(y, 668265263);
    h = Math.imul(h ^ (h >>> 13), 1274126177);
    return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
  }

  // Interpoliertes Rauschen; periodY macht die Manteltextur nahtlos.
  function noise(x, y, periodY = 0) {
    const i = Math.floor(x);
    const j = Math.floor(y);
    const u = smooth(0, 1, x - i);
    const v = smooth(0, 1, y - j);
    const wrap = (k) => periodY ? ((k % periodY) + periodY) % periodY : k;
    return mix(
      mix(hash(i, wrap(j)), hash(i + 1, wrap(j)), u),
      mix(hash(i, wrap(j + 1)), hash(i + 1, wrap(j + 1)), u),
      v,
    );
  }

  function makeTexture(name, width, height, sample, wrapAround = false) {
    const data = new Uint8Array(width * height * 4);
    for (let y = 0; y < height; y++) {
      for (let x = 0; x < width; x++) {
        const [r, g, b] = sample((x + 0.5) / width, (y + 0.5) / height);
        const i = 4 * (y * width + x);
        data[i] = THREE.MathUtils.clamp(Math.round(r), 0, 255);
        data[i + 1] = THREE.MathUtils.clamp(Math.round(g), 0, 255);
        data[i + 2] = THREE.MathUtils.clamp(Math.round(b), 0, 255);
        data[i + 3] = 255;
      }
    }

    const texture = new THREE.DataTexture(data, width, height, THREE.RGBAFormat);
    texture.name = name;
    texture.colorSpace = THREE.SRGBColorSpace;
    texture.wrapT = wrapAround ? THREE.RepeatWrapping : THREE.ClampToEdgeWrapping;
    texture.magFilter = THREE.LinearFilter;
    texture.minFilter = THREE.LinearMipmapLinearFilter;
    texture.generateMipmaps = true;
    texture.needsUpdate = true;
    return texture;
  }

  function woodWithSand(base, grain, sand, flecks) {
    return base.map((channel, i) =>
      mix(channel + grain, [199, 181, 151][i] + flecks, sand),
    );
  }

  const mantleMap = makeTexture(`${group.name}_Maserung`, 512, 256, (u, v) => {
    const drift = 0.8 * (noise(u * 5, v * 12, 12) - 0.5);
    const fibers = noise(u * 8, v * 108 + drift, 108);
    const bands = noise(u * 4 + 20, v * 36 + drift, 36);
    const fine = noise(u * 95, v * 190, 190);
    const split = (1 - smooth(0.06, 0.24, fibers)) * smooth(0.38, 0.7, bands);
    const grain = (fibers - 0.5) * 28 + (bands - 0.5) * 36 + (fine - 0.5) * 14
      - split * 65;

    const underside = -Math.cos(TAU * v);
    const deposits = noise(u * 12 + 50, v * 18, 18);
    const sand = 0.8 * smooth(0.28, 0.85, underside)
      * smooth(0.34, 0.71, deposits + (fine - 0.5) * 0.23);

    return woodWithSand([164, 158, 146], grain, sand, (fine - 0.5) * 48);
  }, true);

  function makeEndMap(end) {
    const offset = 83 + 97 * end;
    const cracks = Array.from({ length: 7 }, (_, i) => ({
      angle: TAU * hash(offset, i),
      start: 0.24 + 0.53 * hash(offset + 1, i),
      width: 0.012 + 0.018 * hash(offset + 2, i),
    }));

    return makeTexture(`${group.name}_Stirnholz_${end}`, 256, 256, (u, v) => {
      // Die horizontale Texturkoordinate entspricht am Stamm der Höhe.
      const x = (u - 0.5) / 0.48;
      const y = (v - 0.5) / 0.48;
      const px = x - 0.16 * (hash(offset + 3, 0) - 0.5);
      const py = y - (end === 0 ? 0.10 : -0.08);
      const radius = Math.hypot(px, py);
      const angle = Math.atan2(py, px);
      const warp = noise(offset + x * 5, y * 5) - 0.5;
      const ring = 0.5 + 0.5 * Math.cos(TAU * (radius * 17 + warp));
      const pores = noise(offset + x * 80, y * 80);
      let split = 0;

      for (const crack of cracks) {
        const delta = angle - crack.angle + 0.05 * warp;
        const distance = Math.abs(Math.atan2(Math.sin(delta), Math.cos(delta)));
        split = Math.max(split, (1 - smooth(0, crack.width, distance))
          * smooth(crack.start, crack.start + 0.12, radius));
      }

      const grain = -26 * ring ** 4 + 25 * warp + 26 * (pores - 0.5) - 76 * split;
      const sand = 0.75 * smooth(0.32, 0.92, -x)
        * smooth(0.34, 0.73, noise(offset + x * 9, y * 9));
      return woodWithSand([177, 167, 150], grain, sand, (pores - 0.5) * 45);
    });
  }

  const lengthSteps = 48;
  const ringSteps = 48;
  const stride = ringSteps + 1;
  const phase = TAU * hash(8, 3);
  const positions = [];
  const uvs = [];
  const indices = [];

  for (let i = 0; i <= lengthSteps; i++) {
    const t = i / lengthSteps;
    const taper = mix(1.06, 0.83, t) + 0.05 * Math.sin(TAU * t + phase);
    const bendY = 0.029 * Math.sin(Math.PI * t);
    const bendZ = 0.055 * Math.sin(Math.PI * t) * Math.cos(phase + 2 * t);

    for (let j = 0; j <= ringSteps; j++) {
      const angle = TAU * (j % ringSteps) / ringSteps;
      const ridge = 1 + 0.078 * Math.sin(3 * angle + phase + 2 * t)
        + 0.041 * Math.cos(7 * angle - 2 * t)
        + 0.022 * Math.sin(13 * angle + phase + 5 * t);
      const leftChip = 0.085 * (0.5 + 0.5 * Math.sin(5 * angle + phase)) ** 3;
      const rightChip = 0.12 * (0.5 + 0.5 * Math.cos(4 * angle - phase)) ** 3;

      positions.push(
        mix(-1.25, 1.25, t) + leftChip * (1 - t) ** 10 - rightChip * t ** 10,
        bendY + 0.20 * taper * ridge * Math.cos(angle),
        bendZ + 0.325 * taper * ridge * Math.sin(angle),
      );
      uvs.push(t, j / ringSteps);

      if (i < lengthSteps && j < ringSteps) {
        const a = i * stride + j;
        const b = a + stride;
        indices.push(a, a + 1, b, a + 1, b + 1, b);
      }
    }
  }

  function makeGeometry(points, texCoords, triangles) {
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.Float32BufferAttribute(points, 3));
    geometry.setAttribute('uv', new THREE.Float32BufferAttribute(texCoords, 2));
    geometry.setIndex(triangles);
    return geometry;
  }

  const mantle = makeGeometry(positions, uvs, indices);

  function makeEndGeometry(end) {
    const first = 3 * (end === 0 ? 0 : lengthSteps * stride);
    const points = [0, 0, 0];
    const texCoords = [0.5, 0.5];
    const triangles = [];

    for (let j = 0; j < ringSteps; j++) {
      const k = first + 3 * j;
      const angle = TAU * j / ringSteps;
      points.push(positions[k], positions[k + 1], positions[k + 2]);
      for (let axis = 0; axis < 3; axis++) {
        points[axis] += positions[k + axis] / ringSteps;
      }
      texCoords.push(0.5 + 0.48 * Math.cos(angle), 0.5 + 0.48 * Math.sin(angle));
      const next = 1 + (j + 1) % ringSteps;
      if (end === 0) triangles.push(0, next, j + 1);
      else triangles.push(0, j + 1, next);
    }

    return makeGeometry(points, texCoords, triangles);
  }

  const leftEnd = makeEndGeometry(0);
  const rightEnd = makeEndGeometry(1);

  // Auf Zielmaße bringen, in X/Z zentrieren und auf y = 0 setzen.
  mantle.computeBoundingBox();
  const { min, max } = mantle.boundingBox;
  const center = mantle.boundingBox.getCenter(new THREE.Vector3());
  const size = mantle.boundingBox.getSize(new THREE.Vector3());
  const floor = min.y;

  for (const geometry of [mantle, leftEnd, rightEnd]) {
    geometry.translate(-center.x, -floor, -center.z);
    geometry.scale(2.5 / size.x, 0.4 / size.y, 0.65 / size.z);
    geometry.computeVertexNormals();
    geometry.computeBoundingBox();
    geometry.computeBoundingSphere();
  }

  // Die UV-Naht benötigt doppelte Vertices, aber identische Normalen.
  const normals = mantle.getAttribute('normal');
  const a = new THREE.Vector3();
  const b = new THREE.Vector3();
  for (let i = 0; i <= lengthSteps; i++) {
    const first = i * stride;
    const last = first + ringSteps;
    a.fromBufferAttribute(normals, first)
      .add(b.fromBufferAttribute(normals, last))
      .normalize();
    normals.setXYZ(first, a.x, a.y, a.z);
    normals.setXYZ(last, a.x, a.y, a.z);
  }
  normals.needsUpdate = true;

  function addPart(name, geometry, map) {
    const material = new THREE.MeshStandardMaterial({
      map,
      roughness: 0.94,
      metalness: 0,
    });
    const mesh = new THREE.Mesh(geometry, material);
    mesh.name = `${group.name}_${name}`;
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    group.add(mesh);
  }

  addPart('Mantel', mantle, mantleMap);
  addPart('Bruchende_links', leftEnd, makeEndMap(0));
  addPart('Bruchende_rechts', rightEnd, makeEndMap(1));

  return group;
}
