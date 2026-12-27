import * as THREE from 'three';

function ceramicTexture() {
  const size = 64;
  const pixels = new Uint8Array(size * size * 4);
  const tau = 2 * Math.PI;

  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const u = x / size;
      const v = y / size;
      const hash = Math.imul(1 + x + y * size, 0x9e3779b1);
      const grain = ((hash ^ (hash >>> 16)) & 255) / 255 - 0.5;
      const glaze =
        3 * Math.sin(tau * (2 * u + v)) +
        2 * Math.cos(tau * (u - 3 * v));
      const value = Math.round(248 + glaze + 4 * grain);
      const i = 4 * (x + y * size);
      pixels[i] = pixels[i + 1] = pixels[i + 2] = value;
      pixels[i + 3] = 255;
    }
  }

  const texture = new THREE.DataTexture(pixels, size, size, THREE.RGBAFormat);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
  texture.magFilter = THREE.LinearFilter;
  texture.minFilter = THREE.LinearMipmapLinearFilter;
  texture.generateMipmaps = true;
  texture.needsUpdate = true;
  return texture;
}

function roundedRect(width, height) {
  const x = width / 2;
  const y = height / 2;
  const r = Math.min(width, height) * 0.14;
  const shape = new THREE.Shape();

  shape.moveTo(-x + r, -y);
  shape.lineTo(x - r, -y);
  shape.quadraticCurveTo(x, -y, x, -y + r);
  shape.lineTo(x, y - r);
  shape.quadraticCurveTo(x, y, x - r, y);
  shape.lineTo(-x + r, y);
  shape.quadraticCurveTo(-x, y, -x, y - r);
  shape.lineTo(-x, -y + r);
  shape.quadraticCurveTo(-x, -y, -x + r, -y);
  shape.closePath();
  return shape;
}

function polygon(points) {
  const shape = new THREE.Shape();
  shape.moveTo(...points[0]);
  for (let i = 1; i < points.length; i++) shape.lineTo(...points[i]);
  shape.closePath();
  return shape;
}

function extrude(shape, depth, bevel) {
  return new THREE.ExtrudeGeometry(shape, {
    depth,
    steps: 1,
    curveSegments: 5,
    bevelEnabled: true,
    bevelSize: bevel,
    bevelThickness: bevel,
    bevelSegments: 2,
  });
}

function addMesh(parent, name, geometry, material, x, y, z) {
  const mesh = new THREE.Mesh(geometry, material);
  mesh.name = name;
  mesh.position.set(x, y, z);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  parent.add(mesh);
  return mesh;
}

function slab(parent, name, material, width, height, depth, x, y, z) {
  const bevel = Math.min(width, height, depth) * 0.17;
  const geometry = extrude(
    roundedRect(width, height),
    depth - 2 * bevel,
    bevel,
  );

  // Auch mit Fase gelten die angegebenen Außenmaße.
  geometry.computeBoundingBox();
  const size = geometry.boundingBox.getSize(new THREE.Vector3());
  geometry.center();
  geometry.scale(width / size.x, height / size.y, depth / size.z);
  return addMesh(parent, name, geometry, material, x, y, z);
}

function insetPolygon(points, factor) {
  let cx = 0;
  let cy = 0;
  for (const [x, y] of points) {
    cx += x;
    cy += y;
  }
  cx /= points.length;
  cy /= points.length;
  return points.map(([x, y]) => [
    cx + (x - cx) * factor,
    cy + (y - cy) * factor,
  ]);
}

export function createRouteStele(variant = 'a') {
  const kind = variant === 'b' ? 'b' : 'a';
  const stele = new THREE.Group();
  stele.name = `L06_Wolkenarchiv_Wegstele_${kind}`;
  stele.userData.variant = kind;
  stele.userData.destination = kind === 'a' ? 'Galerie' : 'Prismensaal';

  const glaze = ceramicTexture();
  const ceramic = (color, roughness = 0.34) =>
    new THREE.MeshStandardMaterial({ color, map: glaze, roughness });
  const porcelain = ceramic(0xf5f0ea);
  const lilac = ceramic(0xc2addf);
  const signField = ceramic(0x876da8);
  const iris = new THREE.MeshStandardMaterial({
    color: 0x37234f,
    roughness: 0.57,
  });
  const brass = new THREE.MeshStandardMaterial({
    color: 0xdfb264,
    metalness: 0.58,
    roughness: 0.33,
  });
  const enamelLight = ceramic(0xe0cff3, 0.24);
  const enamelDark = ceramic(0x593977, 0.27);

  slab(stele, 'Porzellansockel', porcelain, 1.000, 0.140, 0.450, 0, 0.070, 0);
  slab(stele, 'Sockelfuge', iris,            0.932, 0.022, 0.397, 0, 0.151, 0);
  slab(stele, 'Porzellanschaft', porcelain,  0.900, 1.698, 0.354, 0, 1.011, 0);
  slab(stele, 'Kopffuge', iris,              0.920, 0.024, 0.375, 0, 1.872, 0);
  slab(stele, 'Fliederkrone', lilac,         0.965, 0.116, 0.416, 0, 1.942, 0);

  for (const side of [1, -1]) {
    const face = new THREE.Group();
    face.name = side === 1 ? 'Vorderseite' : 'Rückseite';
    face.position.z = side * 0.177;
    if (side === -1) face.rotation.y = Math.PI;
    stele.add(face);

    slab(face, 'Relieffuge', iris,        0.724, 0.750, 0.022, 0, 1.340, 0.007);
    slab(face, 'Relieftafel', signField,  0.675, 0.701, 0.012, 0, 1.340, 0.019);
    slab(face, 'Unterfeldfuge', iris,     0.676, 0.572, 0.010, 0, 0.525, 0.001);
    slab(face, 'Fliederfüllung', lilac,   0.650, 0.546, 0.010, 0, 0.525, 0.006);
    slab(face, 'Messingstrich', brass,    0.230, 0.014, 0.009, 0, 0.873, 0.004);

    if (kind === 'a') {
      const stairs = [
        [-0.249, -0.168], [0.249, -0.168], [0.249, 0.180],
        [ 0.083,  0.180], [0.083,  0.064], [-0.083, 0.064],
        [-0.083, -0.052], [-0.249, -0.052],
      ];
      addMesh(
        face, 'Treppenrelief',
        extrude(polygon(stairs), 0.019, 0.0025),
        brass, 0, 1.340, 0.024,
      );
    } else {
      const a = [-0.248, -0.190];
      const b = [-0.082,  0.160];
      const c = [ 0.096, -0.190];
      const bBack = [0.073,  0.238];
      const cBack = [0.251, -0.112];

      addMesh(
        face, 'Prisma-Messingfassung',
        extrude(polygon([a, b, bBack, cBack, c]), 0.018, 0.0025),
        brass, 0, 1.340, 0.024,
      );

      for (const [name, points, material] of [
        ['Prisma-Stirnfläche', [a, b, c], enamelLight],
        ['Prisma-Seitenfläche', [b, bBack, cBack, c], enamelDark],
      ]) {
        addMesh(
          face, name,
          extrude(polygon(insetPolygon(points, 0.90)), 0.002, 0.0006),
          material, 0, 1.340, 0.0418,
        );
      }
    }
  }

  return stele;
}
