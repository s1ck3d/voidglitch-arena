import * as THREE from 'three';

const WIDTH = 3.00;
const HEIGHT = 1.00;
const DEPTH = 0.12;

const POST_WIDTH = 0.050;
const POST_X = [-1.44, 0, 1.44];
const ROD_BOTTOM = 0.103;
const ROD_TOP = 0.932;
const RODS_PER_BAY = 12;

function createFinishTexture(name, brushed = false) {
  const size = 64;
  const data = new Uint8Array(size * size * 4);
  const tau = 2 * Math.PI;

  for (let y = 0; y < size; y++) {
    const v = (y + 0.5) / size;

    for (let x = 0; x < size; x++) {
      const u = (x + 0.5) / size;
      const value = Math.round(brushed
        ? 212
          + 15 * Math.sin(tau * 23 * u)
          + 9 * Math.sin(tau * (11 * u + v))
        : 249
          + 2.8 * Math.sin(tau * (2 * u + v))
          + 1.7 * Math.sin(tau * (7 * u - 3 * v)));

      const offset = (y * size + x) * 4;
      data[offset] = value;
      data[offset + 1] = value;
      data[offset + 2] = value;
      data[offset + 3] = 255;
    }
  }

  const texture = new THREE.DataTexture(data, size, size, THREE.RGBAFormat);
  texture.name = name;
  texture.colorSpace = brushed ? THREE.NoColorSpace : THREE.SRGBColorSpace;
  texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
  texture.magFilter = THREE.LinearFilter;
  texture.minFilter = THREE.LinearMipmapLinearFilter;
  texture.generateMipmaps = true;
  texture.needsUpdate = true;
  return texture;
}

function createRailProfile(bottom, top, depth, radius) {
  const left = -depth / 2;
  const right = depth / 2;
  const r = radius;
  const profile = new THREE.Shape();

  profile.moveTo(left + r, bottom);
  profile.lineTo(right - r, bottom);
  profile.quadraticCurveTo(right, bottom, right, bottom + r);
  profile.lineTo(right, top - r);
  profile.quadraticCurveTo(right, top, right - r, top);
  profile.lineTo(left + r, top);
  profile.quadraticCurveTo(left, top, left, top - r);
  profile.lineTo(left, bottom + r);
  profile.quadraticCurveTo(left, bottom, left + r, bottom);
  profile.closePath();

  // Nur den Querschnitt abrunden: Die Stirnflächen bleiben bündig bei ±1,50 m.
  const geometry = new THREE.ExtrudeGeometry(profile, {
    depth: WIDTH,
    bevelEnabled: false,
    curveSegments: 4,
  });
  geometry.translate(0, 0, -WIDTH / 2);
  geometry.rotateY(Math.PI / 2);
  return geometry;
}

export function createGalleryRail(variant = 'a') {
  if (variant !== 'a' && variant !== 'b') {
    throw new RangeError("createGalleryRail: Erwartete Variante 'a' oder 'b'.");
  }

  const group = new THREE.Group();
  group.name = `Wolkenarchiv_Galeriereling_${variant}`;

  const glaze = createFinishTexture('GalleryRail_PorcelainGlaze');
  const porcelain = new THREE.MeshStandardMaterial({
    color: 0xf4f0f8, map: glaze, roughness: 0.42,
  });
  const lilac = new THREE.MeshStandardMaterial({
    color: 0xc5b1dc, map: glaze, roughness: 0.49,
  });
  const iris = new THREE.MeshStandardMaterial({
    color: 0x3a2863, roughness: 0.52, metalness: 0.10,
  });
  const brass = new THREE.MeshStandardMaterial({
    color: 0xb99055,
    roughnessMap: createFinishTexture('GalleryRail_BrassBrushing', true),
    roughness: 0.45,
    metalness: 0.72,
  });

  function addMesh(name, geometry, material, x = 0, y = 0) {
    const mesh = new THREE.Mesh(geometry, material);
    mesh.name = name;
    mesh.position.set(x, y, 0);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    group.add(mesh);
  }

  function addBox(name, width, depth, bottom, top, x, material) {
    addMesh(
      name,
      new THREE.BoxGeometry(width, top - bottom, depth),
      material,
      x, (bottom + top) / 2,
    );
  }

  addMesh('LowerRail_Lilac', createRailProfile(0.081, 0.114, 0.044, 0.006), lilac);
  addMesh('Handrail_IrisCore', createRailProfile(0.919, 0.944, 0.079, 0.005), iris);
  addMesh('Handrail_BrassBand', createRailProfile(0.935, 0.950, 0.092, 0.004), brass);
  addMesh('Handrail_Porcelain', createRailProfile(0.945, HEIGHT, 0.108, 0.012), porcelain);

  for (const [index, x] of POST_X.entries()) {
    const name = `Post_${index + 1}`;
    addBox(`${name}_Foot`, 0.088, DEPTH, 0.000, 0.018, x, iris);
    addBox(`${name}_Plinth`, 0.067, 0.087, 0.015, 0.035, x, lilac);
    addBox(`${name}_Shaft`, POST_WIDTH, 0.058, 0.027, 0.937, x, iris);
    addBox(`${name}_Collar`, 0.061, 0.070, 0.895, 0.911, x, brass);
  }

  const porcelainRods = [];
  const brassRods = [];
  const lean = variant === 'b' ? 0.36 : 0;
  const embed = 0.010;

  for (let bay = 0; bay < POST_X.length - 1; bay++) {
    const left = POST_X[bay] + POST_WIDTH / 2 - embed;
    const right = POST_X[bay + 1] - POST_WIDTH / 2 + embed;
    const pitch = (right - left) / RODS_PER_BAY;
    const first = Math.floor(-lean / pitch);

    for (let i = first; i < RODS_PER_BAY; i++) {
      const x = left + (i + 0.5) * pitch;

      // Diagonalen am Pfosten kürzen; ihre Enden sitzen im Pfostenprofil.
      let t0 = 0;
      let t1 = 1;
      if (lean > 0) {
        t0 = Math.max(0, (left - x) / lean);
        t1 = Math.min(1, (right - x) / lean);
      }
      if (t1 <= t0) continue;

      const rod = [
        x + lean * t0, THREE.MathUtils.lerp(ROD_BOTTOM, ROD_TOP, t0),
        x + lean * t1, THREE.MathUtils.lerp(ROD_BOTTOM, ROD_TOP, t1),
      ];
      (i % 3 === 0 ? brassRods : porcelainRods).push(rod);
    }
  }

  const rodGeometry = new THREE.CylinderGeometry(1, 1, 1, 12);
  const up = new THREE.Vector3(0, 1, 0);
  const direction = new THREE.Vector3();
  const transform = new THREE.Object3D();

  function addRods(name, rods, radius, material) {
    const mesh = new THREE.InstancedMesh(rodGeometry, material, rods.length);
    mesh.name = name;
    mesh.castShadow = true;
    mesh.receiveShadow = true;

    for (const [index, [x0, y0, x1, y1]] of rods.entries()) {
      direction.set(x1 - x0, y1 - y0, 0);
      const length = direction.length();
      transform.position.set((x0 + x1) / 2, (y0 + y1) / 2, 0);
      transform.quaternion.setFromUnitVectors(up, direction.multiplyScalar(1 / length));
      transform.scale.set(radius, length, radius);
      transform.updateMatrix();
      mesh.setMatrixAt(index, transform.matrix);
    }

    mesh.instanceMatrix.needsUpdate = true;
    group.add(mesh);
  }

  addRods('Balusters_Porcelain', porcelainRods, 0.009, porcelain);
  addRods('Balusters_Brass', brassRods, 0.007, brass);

  return group;
}