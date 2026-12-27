import * as THREE from 'three';

const floorBox = new THREE.BoxGeometry(1, 1, 1);
const floorBolt = new THREE.CylinderGeometry(0.5, 0.5, 1, 8, 1);

function makeConcreteTexture() {
  const size = 128;
  const pixels = new Uint8Array(size * size * 4);

  function hash(x, y) {
    let h = Math.imul(x + 1, 374761393) ^ Math.imul(y + 1, 668265263);
    h = Math.imul(h ^ (h >>> 13), 1274126177);
    return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
  }

  function noise(x, y) {
    const ix = Math.floor(x);
    const iy = Math.floor(y);
    const fx = x - ix;
    const fy = y - iy;
    const u = fx * fx * (3 - 2 * fx);
    const v = fy * fy * (3 - 2 * fy);
    const a = THREE.MathUtils.lerp(hash(ix, iy), hash(ix + 1, iy), u);
    const b = THREE.MathUtils.lerp(hash(ix, iy + 1), hash(ix + 1, iy + 1), u);
    return THREE.MathUtils.lerp(a, b, v);
  }

  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const grain = hash(x + 271, y + 503);
      const pores = grain < 0.04 ? 28 : 0;
      const value = 174 + 35 * noise(x / 19, y / 19)
        + 20 * noise(x / 5 + 37, y / 5) + 18 * grain - pores;
      const i = (y * size + x) * 4;
      pixels[i] = pixels[i + 1] = pixels[i + 2] = value;
      pixels[i + 3] = 255;
    }
  }

  const texture = new THREE.DataTexture(pixels, size, size, THREE.RGBAFormat);
  texture.generateMipmaps = true;
  texture.minFilter = THREE.LinearMipmapLinearFilter;
  texture.magFilter = THREE.LinearFilter;
  texture.needsUpdate = true;
  return texture;
}

const concreteTexture = makeConcreteTexture();
const concreteMaterial = new THREE.MeshStandardMaterial({
  map: concreteTexture,
  bumpMap: concreteTexture,
  bumpScale: 0.009,
  roughness: 0.96,
});
const edgeMaterial = new THREE.MeshStandardMaterial({ roughness: 0.93 });
const boltMaterial = new THREE.MeshStandardMaterial({
  roughness: 0.68,
  metalness: 0.45,
});

function addFloorBatch(group, name, geometry, material, parts) {
  const mesh = new THREE.InstancedMesh(geometry, material, parts.length);
  const matrix = new THREE.Matrix4();
  const color = new THREE.Color();

  parts.forEach(([x, y, z, width, height, depth, tint], i) => {
    matrix.makeScale(width, height, depth).setPosition(x, y, z);
    mesh.setMatrixAt(i, matrix);
    mesh.setColorAt(i, color.setHex(tint));
  });

  mesh.name = name;
  mesh.instanceMatrix.needsUpdate = true;
  mesh.instanceColor.needsUpdate = true;
  mesh.receiveShadow = true;
  group.add(mesh);
}

export function createFloorTile(variant = 'a') {
  const staggered = variant === 'b';
  const group = new THREE.Group();
  group.name = `Hallenboden-Modul ${staggered ? 'b' : 'a'}`;

  const half = 2;
  const rim = 0.15;
  const rimInset = half - rim;
  const field = rimInset - 0.02;
  const halfJoint = 0.009;
  const bottom = -0.30;
  const jointBed = -0.026;
  const rimTop = -0.012;

  const shell = [];
  const panels = [];
  const bolts = [];

  function box(parts, x0, x1, z0, z1, y0, y1, tint) {
    parts.push([
      (x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2,
      x1 - x0, y1 - y0, z1 - z0, tint,
    ]);
  }

  // The recessed core shows through the joints; only the panels reach y = 0.
  box(shell, -half, half, -half, half, bottom, jointBed, 0x1b252a);
  box(shell, -half, half, -half, -rimInset, jointBed, rimTop, 0x303b40);
  box(shell, -half, half, rimInset, half, jointBed, rimTop, 0x303b40);
  box(shell, -half, -rimInset, -rimInset, rimInset, jointBed, rimTop, 0x2c373c);
  box(shell, rimInset, half, -rimInset, rimInset, jointBed, rimTop, 0x2c373c);

  function panelRow(z0, z1, splitX, leftTint, rightTint) {
    box(panels, -field, splitX - halfJoint, z0, z1, jointBed, 0, leftTint);
    box(panels, splitX + halfJoint, field, z0, z1, jointBed, 0, rightTint);
  }

  const splitZ = staggered ? 0.24 : 0;
  panelRow(-field, splitZ - halfJoint, staggered ? -0.46 : 0, 0x394449, 0x354146);
  panelRow(splitZ + halfJoint, field, staggered ? 0.38 : 0, 0x374347, 0x3b464b);

  if (staggered) {
    // Short, weathered edge marking; the plain variant has no paint.
    box(shell, 0.69, 0.95, -1.943, -1.911, rimTop - 0.001, rimTop + 0.001, 0xc7c2b5);
    box(shell, 0.98, 1.06, -1.943, -1.911, rimTop - 0.001, rimTop + 0.001, 0xbd5438);
  }

  const boltOffset = half - rim / 2;
  for (const x of [-boltOffset, boltOffset]) {
    for (const z of [-boltOffset, boltOffset]) {
      bolts.push([x, -0.010, z, 0.104, 0.008, 0.104, 0x202b30]);
      bolts.push([x, -0.005, z, 0.058, 0.006, 0.058, 0x798892]);
    }
  }

  addFloorBatch(group, 'Grundkörper, Rand und Markierung', floorBox, edgeMaterial, shell);
  addFloorBatch(group, 'Betonfelder', floorBox, concreteMaterial, panels);
  addFloorBatch(group, 'Eckbolzen und Unterlegscheiben', floorBolt, boltMaterial, bolts);
  return group;
}
