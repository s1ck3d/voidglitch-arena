import * as THREE from 'three';

const WIDTH = 8;
const HEIGHT = 4.5;
const DEPTH = 0.4;
const HALF_WIDTH = WIDTH / 2;
const HALF_DEPTH = DEPTH / 2;
const CORE_FACE = 0.172;

function createSurfaceTexture(name, seed, frosted = false) {
  const size = 64;
  const pixels = new Uint8Array(size * size * 4);
  const tau = 2 * Math.PI;

  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const u = x / size;
      const v = y / size;
      let hash = Math.imul(x + seed, 73856093) ^ Math.imul(y + 1, 19349663);
      hash = Math.imul(hash ^ (hash >>> 13), 1274126177);
      const grain = ((hash ^ (hash >>> 16)) >>> 0) / 0xffffffff - 0.5;
      const cloud =
        Math.sin(tau * (2 * u + v) + 1.4 * Math.sin(tau * v)) * 0.6 +
        Math.cos(tau * (u - 3 * v)) * 0.4;

      const tone = frosted
        ? Math.round(234 + 13 * cloud + 11 * grain)
        : Math.round(246 + 4 * cloud + 6 * grain);

      const i = 4 * (y * size + x);
      pixels[i] = pixels[i + 1] = pixels[i + 2] = tone;
      pixels[i + 3] = 255;
    }
  }

  const texture = new THREE.DataTexture(pixels, size, size, THREE.RGBAFormat);
  texture.name = name;
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.generateMipmaps = true;
  texture.minFilter = THREE.LinearMipmapLinearFilter;
  texture.magFilter = THREE.LinearFilter;
  texture.needsUpdate = true;
  return texture;
}

export function createArchiveBoundary(variant = 'a') {
  if (variant !== 'a' && variant !== 'b') {
    throw new RangeError("createArchiveBoundary: Variante muss 'a' oder 'b' sein.");
  }

  const group = new THREE.Group();
  group.name = `Wolkenarchiv_13_Aussenwand_${variant}`;
  group.userData = { level: 6, part: 13, variant };

  const ceramicMap = createSurfaceTexture('Wolkenarchiv_Porzellanglasur', 13);
  const material = (name, color, roughness, map = null) =>
    new THREE.MeshStandardMaterial({ name, color, roughness, map });

  const grout = material('Irisviolette Fugen', 0x392552, 0.78);
  const trim = material('Irisviolette Einfassung', 0x654881, 0.58);
  const porcelain = material('Porzellanweiss', 0xf5f0fa, 0.38, ceramicMap);
  const lilac = material('Fliederglasur', 0xc6b0dc, 0.43, ceramicMap);
  const paleLilac = material('Blassflieder', 0xe4d7ee, 0.41, ceramicMap);

  // Quader pro Material bündeln, damit das Kachelraster wenig Draw Calls braucht.
  const batches = new Map();

  function block(mat, x0, x1, y0, y1, z0, z1) {
    if (!batches.has(mat)) batches.set(mat, []);
    batches.get(mat).push([x0, x1, y0, y1, z0, z1]);
  }

  function ring(mat, rect, width, z0, z1) {
    const { x0, x1, y0, y1 } = rect;
    const inner = {
      x0: x0 + width,
      x1: x1 - width,
      y0: y0 + width,
      y1: y1 - width,
    };

    block(mat, x0, inner.x0, y0, y1, z0, z1);
    block(mat, inner.x1, x1, y0, y1, z0, z1);
    block(mat, inner.x0, inner.x1, y0, inner.y0, z0, z1);
    block(mat, inner.x0, inner.x1, inner.y1, y1, z0, z1);
    return inner;
  }

  const opening = {
    x0: -1.20,
    x1: 1.20,
    y0: variant === 'a' ? 0.94 : 2.22,
    y1: variant === 'a' ? 3.08 : 3.84,
  };
  const { x0, x1, y0, y1 } = opening;

  // Der violette Kern bleibt in den Fugen sichtbar und reicht bis zur Kachelgrenze.
  block(grout, -HALF_WIDTH, HALF_WIDTH, 0, y0, -CORE_FACE, CORE_FACE);
  block(grout, -HALF_WIDTH, HALF_WIDTH, y1, HEIGHT, -CORE_FACE, CORE_FACE);
  block(grout, -HALF_WIDTH, x0, y0, y1, -CORE_FACE, CORE_FACE);
  block(grout, x1, HALF_WIDTH, y0, y1, -CORE_FACE, CORE_FACE);

  const nicheBackZ = 0.031;
  if (variant === 'a') {
    block(grout, x0, x1, y0, y1, -CORE_FACE, nicheBackZ);
  }

  const grid = [-HALF_WIDTH, -3, -2, x0, 0, x1, 2, 3, HALF_WIDTH];
  const joint = 0.009; // halbe Fugenbreite, auch an beiden Modulenden

  function facade(z0, z1, leaveOpening) {
    for (let i = 0; i < grid.length - 1; i++) {
      const left = grid[i] + joint;
      const right = grid[i + 1] - joint;
      const inOpening = grid[i] >= x0 && grid[i + 1] <= x1;

      block(lilac, left, right, 0.012, 0.254, z0, z1);
      block(paleLilac, left, right, 0.272, 0.360, z0, z1);
      block(porcelain, left, right, 0.378, y0 - joint, z0, z1);

      if (!leaveOpening || !inOpening) {
        const field = i === 1 || i === 6 ? paleLilac : porcelain;
        block(field, left, right, y0 + joint, y1 - joint, z0, z1);
      }

      block(porcelain, left, right, y1 + joint, 4.116, z0, z1);
      block(trim, left, right, 4.134, 4.202, z0, z1);
      block(paleLilac, left, right, 4.220, HEIGHT - 0.012, z0, z1);
    }
  }

  facade(CORE_FACE, HALF_DEPTH, true);
  facade(-HALF_DEPTH, -CORE_FACE, variant === 'b');

  if (variant === 'a') {
    const reveal = ring(lilac, opening, 0.074, nicheBackZ, 0.194);
    const back = ring(trim, reveal, 0.027, nicheBackZ, 0.105);

    // Drei eingelassene Porzellanplatten vor der geschlossenen Rückwand.
    const step = (back.x1 - back.x0) / 3;
    for (let i = 0; i < 3; i++) {
      block(
        i === 1 ? porcelain : paleLilac,
        back.x0 + i * step + joint,
        back.x0 + (i + 1) * step - joint,
        back.y0 + joint,
        back.y1 - joint,
        nicheBackZ,
        0.053
      );
    }
  } else {
    const reveal = ring(lilac, opening, 0.074, -0.194, 0.194);
    const glazing = ring(trim, reveal, 0.028, -0.064, 0.064);
    const frostMap = createSurfaceTexture('Wolkenarchiv_Milchglas', 61, true);
    const glass = new THREE.MeshStandardMaterial({
      name: 'Milchglas, sanft leuchtend',
      color: 0xe9e4f5,
      map: frostMap,
      roughness: 0.72,
      emissive: 0xc9b7ef,
      emissiveMap: frostMap,
      emissiveIntensity: 0.22,
      // Absichtlich blickdicht: diffuse Milchglasoptik ohne Alpha-Sortierung.
    });

    const step = (glazing.x1 - glazing.x0) / 3;
    const halfBar = 0.018;

    for (let i = 0; i < 3; i++) {
      const left = glazing.x0 + i * step;
      const right = glazing.x0 + (i + 1) * step;
      block(
        glass,
        left + (i > 0 ? halfBar : 0),
        right - (i < 2 ? halfBar : 0),
        glazing.y0,
        glazing.y1,
        -0.020,
        0.020
      );

      if (i < 2) {
        block(
          trim, right - halfBar, right + halfBar,
          glazing.y0, glazing.y1, -0.064, 0.064
        );
      }
    }
  }

  const box = new THREE.BoxGeometry(1, 1, 1);
  const matrix = new THREE.Matrix4();

  for (const [mat, parts] of batches) {
    const mesh = new THREE.InstancedMesh(box, mat, parts.length);
    mesh.name = mat.name;
    mesh.castShadow = true;
    mesh.receiveShadow = true;

    parts.forEach(([xa, xb, ya, yb, za, zb], index) => {
      matrix.makeScale(xb - xa, yb - ya, zb - za);
      matrix.setPosition((xa + xb) / 2, (ya + yb) / 2, (za + zb) / 2);
      mesh.setMatrixAt(index, matrix);
    });

    mesh.instanceMatrix.needsUpdate = true;
    mesh.computeBoundingBox();
    mesh.computeBoundingSphere();
    group.add(mesh);
  }

  return group;
}
