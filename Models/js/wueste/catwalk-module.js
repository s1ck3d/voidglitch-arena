import * as THREE from 'three';

/**
 * Stählernes Laufstegmodul ohne Geländer, Maße in Metern.
 * X/Z: −2 bis +2 · Unterseite: y = 0 · Lauffläche: y = 1
 */
export function createCatwalkModule(variant = 'a') {
  const label = String(variant);
  const group = new THREE.Group();
  group.name = `CatwalkModule_${label}`;

  let seed = 2166136261;
  for (let i = 0; i < label.length; i++) {
    seed = Math.imul(seed ^ label.charCodeAt(i), 16777619);
  }

  function hash(x, y, salt) {
    let h = seed ^ salt ^ Math.imul(x, 374761393) ^ Math.imul(y, 668265263);
    h = Math.imul(h ^ (h >>> 13), 1274126177);
    return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
  }

  const lerp = (a, b, t) => a + (b - a) * t;
  const smooth = (t) => t * t * (3 - 2 * t);
  const clamp = (t) => Math.max(0, Math.min(1, t));

  function noise(u, v, cells, salt) {
    const x = u * cells;
    const y = v * cells;
    const ix = Math.floor(x);
    const iy = Math.floor(y);
    const nx = (ix + 1) % cells;
    const ny = (iy + 1) % cells;
    const tx = smooth(x - ix);
    const ty = smooth(y - iy);

    return lerp(
      lerp(hash(ix, iy, salt), hash(nx, iy, salt), tx),
      lerp(hash(ix, ny, salt), hash(nx, ny, salt), tx),
      ty,
    );
  }

  const palette = {
    concrete: [139, 135, 123],
    sand: [181, 150, 103],
    rust: [142, 70, 39],
    slate: [65, 77, 85],
    dark: [36, 40, 43],
    yellow: [235, 179, 35],
  };

  const size = 128;
  const steelPixels = new Uint8Array(size * size * 4);
  const paintPixels = new Uint8Array(size * size * 4);
  const roughPixels = new Uint8Array(size * size * 4);

  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const u = (x + 0.5) / size;
      const v = (y + 0.5) / size;
      const i = (y * size + x) * 4;
      const grain = hash(x, y, 71);
      const oxide = 0.68 * noise(u, v, 8, 11) + 0.32 * noise(u, v, 32, 23);
      const rust = smooth(clamp((oxide - 0.56) / 0.24));
      const dust = 0.42 * smooth(clamp((noise(u, v, 8, 37) - 0.28) / 0.56));
      const chips = smooth(clamp((noise(u, v, 32, 53) + 0.30 * grain - 0.80) / 0.22));
      const stripe = ((4 * u + 2 * v) % 1) < 0.55 ? palette.yellow : palette.dark;

      for (let c = 0; c < 3; c++) {
        const powder = lerp(palette.concrete[c], palette.sand[c], 0.60);
        const bare = lerp(palette.slate[c], palette.rust[c], rust);
        const steel = lerp(bare, powder, dust) + (grain - 0.5) * 14;
        const paint = lerp(stripe[c], powder, dust * 0.55) + (grain - 0.5) * 12;
        steelPixels[i + c] = Math.round(clamp(steel / 255) * 255);
        paintPixels[i + c] = Math.round(clamp(lerp(paint, steel, chips) / 255) * 255);
        roughPixels[i + c] = Math.round(255 * clamp(0.56 + rust * 0.29 + dust * 0.22));
      }

      steelPixels[i + 3] = paintPixels[i + 3] = roughPixels[i + 3] = 255;
    }
  }

  function makeTexture(name, pixels, colorSpace) {
    const texture = new THREE.DataTexture(pixels, size, size, THREE.RGBAFormat);
    texture.name = `${group.name}_${name}`;
    texture.colorSpace = colorSpace;
    texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
    texture.magFilter = THREE.LinearFilter;
    texture.minFilter = THREE.LinearMipmapLinearFilter;
    texture.generateMipmaps = true;
    texture.needsUpdate = true;
    return texture;
  }

  const roughnessMap = makeTexture('Roughness', roughPixels, THREE.NoColorSpace);
  const steel = new THREE.MeshStandardMaterial({
    name: 'Verwitterter Schieferstahl',
    map: makeTexture('Steel', steelPixels, THREE.SRGBColorSpace),
    roughnessMap,
    roughness: 1,
    metalness: 0.55,
  });
  const warning = new THREE.MeshStandardMaterial({
    name: 'Abgeriebene Warnmarkierung',
    map: makeTexture('WarningPaint', paintPixels, THREE.SRGBColorSpace),
    roughnessMap,
    roughness: 1,
    metalness: 0.18,
  });

  // BoxGeometry: +X, −X, +Y, −Y, +Z, −Z. Nur die Oberseite ist lackiert.
  const markedTop = [steel, steel, warning, steel, steel, steel];
  const geometries = new Map();

  function boxGeometry(w, h, d) {
    const key = `${w}/${h}/${d}`;
    if (!geometries.has(key)) {
      geometries.set(key, new THREE.BoxGeometry(w, h, d));
    }
    return geometries.get(key);
  }

  function box(name, w, h, d, x, y, z, material = steel) {
    const mesh = new THREE.Mesh(boxGeometry(w, h, d), material);
    mesh.name = name;
    mesh.position.set(x, y, z);
    mesh.castShadow = mesh.receiveShadow = true;
    group.add(mesh);
    return mesh;
  }

  const flange = 0.1875;
  const edge = 2 - flange / 2;
  const inner = 4 - 2 * flange;
  const panel = (inner - flange) / 2;
  const center = (panel + flange) / 2;
  const capHeight = 0.125;
  const capY = 1 - capHeight / 2;
  const web = 0.0625;

  function beam(name, axis, run, x, z, bottom, segmentedTop = false) {
    const part = (suffix, length, height, width, y, offset = 0, material = steel) => {
      return axis === 'x'
        ? box(`${name}_${suffix}`, length, height, width, x + offset, y, z, material)
        : box(`${name}_${suffix}`, width, height, length, x, y, z + offset, material);
    };

    part('Untergurt', run, capHeight, flange, bottom + capHeight / 2);
    const webBottom = bottom + capHeight;
    const webTop = 1 - capHeight;
    part('Steg', run, webTop - webBottom, web, (webTop + webBottom) / 2);

    if (segmentedTop) {
      // Drei bündige Segmente statt aufgesetzter Markierungsbleche.
      part('Obergurt_Mitte', run - 1, capHeight, flange, capY);
      part('Markierung_L', 0.5, capHeight, flange, capY, -run / 2 + 0.25, markedTop);
      part('Markierung_R', 0.5, capHeight, flange, capY, run / 2 - 0.25, markedTop);
    } else {
      part('Obergurt', run, capHeight, flange, capY);
    }
  }

  beam('Stirntraeger_N', 'x', 4, 0, -edge, 0, true);
  beam('Stirntraeger_S', 'x', 4, 0, edge, 0, true);
  beam('Laengstraeger_W', 'z', inner, -edge, 0, 0);
  beam('Laengstraeger_O', 'z', inner, edge, 0, 0);
  beam('Mitteltraeger', 'z', inner, 0, 0, 0.375);
  beam('Quertraeger_W', 'x', panel, -center, 0, 0.375);
  beam('Quertraeger_O', 'x', panel, center, 0, 0.375);

  // Vier offene Rostfelder: Tragstäbe oben bündig, Querstäbe leicht versenkt.
  const barsPerPanel = 21;
  const tiesPerPanel = 7;
  const bars = new THREE.InstancedMesh(
    boxGeometry(0.032, capHeight, panel), steel, 4 * barsPerPanel,
  );
  const ties = new THREE.InstancedMesh(
    boxGeometry(panel, 0.03125, 0.026), steel, 4 * tiesPerPanel,
  );
  bars.name = 'Gitterrost_Tragstaebe';
  ties.name = 'Gitterrost_Querstaebe';

  const matrix = new THREE.Matrix4();
  let barIndex = 0;
  let tieIndex = 0;

  for (const x of [-center, center]) {
    for (const z of [-center, center]) {
      for (let i = 0; i < barsPerPanel; i++) {
        const offset = ((i + 0.5) / barsPerPanel - 0.5) * panel;
        matrix.makeTranslation(x + offset, capY, z);
        bars.setMatrixAt(barIndex++, matrix);
      }

      for (let i = 0; i < tiesPerPanel; i++) {
        const offset = ((i + 0.5) / tiesPerPanel - 0.5) * panel;
        matrix.makeTranslation(x, 0.96875, z + offset);
        ties.setMatrixAt(tieIndex++, matrix);
      }
    }
  }

  for (const mesh of [bars, ties]) {
    mesh.instanceMatrix.needsUpdate = true;
    mesh.computeBoundingBox();
    mesh.computeBoundingSphere();
    mesh.castShadow = mesh.receiveShadow = true;
    group.add(mesh);
  }

  // Diagonalstreben unterhalb des Rosts, an den Stegen der Träger.
  const up = new THREE.Vector3(0, 1, 0);
  function brace(name, from, to) {
    const delta = new THREE.Vector3().subVectors(to, from);
    const length = delta.length();
    const mid = new THREE.Vector3().addVectors(from, to).multiplyScalar(0.5);
    const mesh = box(name, 0.065, length, 0.065, mid.x, mid.y, mid.z);
    mesh.quaternion.setFromUnitVectors(up, delta.divideScalar(length));
  }

  for (const side of [-1, 1]) {
    for (const end of [-1, 1]) {
      brace(
        `Diagonalstrebe_${side}_${end}`,
        new THREE.Vector3(side * (edge - web / 2), 0.29, end * 1.70),
        new THREE.Vector3(side * web / 2, 0.68, end * 0.11),
      );
    }
  }

  return group;
}
