import * as THREE from 'three';

function createGlazeTexture() {
  const size = 128;
  const pixels = new Uint8Array(size * size * 4);
  const tau = Math.PI * 2;
  let seed = 0x194c6a3d;

  function random() {
    seed ^= seed << 13;
    seed ^= seed >>> 17;
    seed ^= seed << 5;
    return (seed >>> 0) / 4294967296;
  }

  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const u = x / size;
      const v = y / size;
      const cloud =
        2.8 * Math.sin(tau * (u + 2 * v)) +
        1.7 * Math.cos(tau * (3 * u - v)) +
        1.2 * Math.sin(tau * (5 * u + 4 * v));
      const shade = Math.round(247 + cloud + (random() - 0.5) * 3);
      const i = (y * size + x) * 4;

      pixels[i] = shade;
      pixels[i + 1] = shade - 1;
      pixels[i + 2] = Math.min(255, shade + 2);
      pixels[i + 3] = 255;
    }
  }

  const texture = new THREE.DataTexture(
    pixels, size, size, THREE.RGBAFormat, THREE.UnsignedByteType
  );
  texture.name = 'Klangbogen_Glasur';
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
  texture.magFilter = THREE.LinearFilter;
  texture.minFilter = THREE.LinearMipmapLinearFilter;
  texture.generateMipmaps = true;
  texture.needsUpdate = true;
  return texture;
}

export function createResonanceArch(variant = 'a') {
  const doubleContour = variant === 'b';
  const group = new THREE.Group();
  group.name = `Klangbogen_${doubleContour ? 'b' : 'a'}`;

  const glaze = createGlazeTexture();
  const porcelain = new THREE.MeshStandardMaterial({
    color: 0xf7f3ef, map: glaze, roughness: 0.31,
  });
  const lilac = new THREE.MeshStandardMaterial({
    color: 0xd8c8e8, map: glaze, roughness: 0.36,
  });
  const iris = new THREE.MeshStandardMaterial({
    color: 0x302046, roughness: 0.58,
  });
  const brass = new THREE.MeshStandardMaterial({
    color: 0xbf9858, metalness: 0.68, roughness: 0.34,
  });

  // XY: Bogenprofil. Z: Tiefe des Durchgangs.
  // Außen- und Innenprofil haben einander entsprechende Eckpunkte.
  const outer = [
    [-2.00, 0], [-2.00, 2.81], [-1.78, 3.19], [-1.36, 3.47],
    [-0.85, 3.60], [0.85, 3.60], [1.36, 3.47], [1.78, 3.19],
    [2.00, 2.81], [2.00, 0],
  ].map(([x, y]) => new THREE.Vector2(x, y));

  const inner = [
    [-1.40, 0], [-1.40, 2.68], [-1.17, 2.95], [-0.87, 3.10],
    [-0.54, 3.18], [0.54, 3.18], [0.87, 3.10], [1.17, 2.95],
    [1.40, 2.68], [1.40, 0],
  ].map(([x, y]) => new THREE.Vector2(x, y));

  // Fugen werden entlang der Mittellinie in Metern bemessen.
  const middle = inner.map((p, i) => p.clone().lerp(outer[i], 0.5));
  const distance = [0];
  const last = middle.length - 1;
  for (let i = 1; i <= last; i++) {
    distance.push(distance[i - 1] + middle[i].distanceTo(middle[i - 1]));
  }
  const total = distance[last];

  function distanceAt(index) {
    if (index >= last) return total;
    const i = Math.floor(index);
    return THREE.MathUtils.lerp(distance[i], distance[i + 1], index - i);
  }

  function profileVertex(i, across) {
    return inner[i].clone().lerp(outer[i], across);
  }

  function pointAt(d, across) {
    let i = 0;
    while (i < last - 1 && d > distance[i + 1]) i++;
    const t = (d - distance[i]) / (distance[i + 1] - distance[i]);
    return profileVertex(i, across).lerp(profileVertex(i + 1, across), t);
  }

  function profileSection(start, end, across) {
    const points = [pointAt(start, across)];
    for (let i = 1; i < last; i++) {
      if (distance[i] > start && distance[i] < end) {
        points.push(profileVertex(i, across));
      }
    }
    points.push(pointAt(end, across));
    return points;
  }

  function closedShape(points) {
    const shape = new THREE.Shape(points);
    shape.closePath();
    return shape;
  }

  function ribbon(start, end, from, to) {
    return closedShape([
      ...profileSection(start, end, to),
      ...profileSection(start, end, from).reverse(),
    ]);
  }

  function extrude(shapes, depth) {
    return new THREE.ExtrudeGeometry(shapes, {
      depth, steps: 1, bevelEnabled: false,
    });
  }

  const halfCore = 0.36;
  // Die Fugen sind der sichtbare Iriskern hinter den Keramikplatten.
  const core = new THREE.Mesh(
    extrude(ribbon(0, total, 0, 1), 2 * halfCore),
    [iris, lilac]
  );
  core.name = 'Kern_und_Laibung';
  core.position.z = -halfCore;
  group.add(core);

  function addFacePair(name, shapes, material, depth, startZ = halfCore) {
    if (shapes.length === 0) return;
    const geometry = extrude(shapes, depth);

    const front = new THREE.Mesh(geometry, material);
    front.name = `${name}_Vorderseite`;
    front.position.z = startZ;

    const rear = new THREE.Mesh(geometry, material);
    rear.name = `${name}_Rueckseite`;
    rear.position.z = -startZ;
    rear.rotation.y = Math.PI;

    group.add(front, rear);
  }

  const cuts = [
    0, 0.12, 0.37, 0.65, 0.86, 1, 2, 3, 4,
    5, 6, 7, 8, 8.14, 8.35, 8.63, 8.88, 9,
  ].map(distanceAt);

  const halfJoint = 0.006;
  const porcelainTiles = [];
  const lilacTiles = [];
  const plinths = [];
  const panelBands = doubleContour
    ? [[0, 0.207], [0.302, 0.630], [0.740, 1]]
    : [[0, 0.207], [0.302, 1]];

  for (let i = 0; i < cuts.length - 1; i++) {
    const first = i === 0;
    const final = i === cuts.length - 2;
    const start = cuts[i] + (first ? 0 : halfJoint);
    const end = cuts[i + 1] - (final ? 0 : halfJoint);

    if (first || final) {
      plinths.push(ribbon(start, end, 0, 1));
      continue;
    }

    const mirroredIndex = Math.min(i, cuts.length - 2 - i);
    panelBands.forEach(([from, to], band) => {
      const isLilac = band === 0 || mirroredIndex === 2 || mirroredIndex === 6;
      (isLilac ? lilacTiles : porcelainTiles).push(ribbon(start, end, from, to));
    });
  }

  addFacePair('Porzellanregister', porcelainTiles, porcelain, 0.033);
  addFacePair('Fliederregister', lilacTiles, lilac, 0.033);
  addFacePair('Sockelplatten', plinths, lilac, 0.040);

  const contourStart = cuts[1] + halfJoint;
  const contourEnd = cuts[cuts.length - 2] - halfJoint;
  const contours = [ribbon(contourStart, contourEnd, 0.237, 0.271)];
  if (doubleContour) {
    contours.push(ribbon(contourStart, contourEnd, 0.665, 0.705));
  }
  addFacePair('Messingkontur', contours, brass, 0.037);

  // Kleine Raute im Scheitelregister, innerhalb der maximalen Tiefe.
  const diamond = closedShape([
    new THREE.Vector2(-0.10, 3.386),
    new THREE.Vector2(0, 3.434),
    new THREE.Vector2(0.10, 3.386),
    new THREE.Vector2(0, 3.338),
  ]);
  addFacePair('Scheitelraute', [diamond], brass, 0.007, 0.393);

  return group;
}