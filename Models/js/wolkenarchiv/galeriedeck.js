import * as THREE from 'three';

function createDeckTextures(embossed) {
  const width = 768;
  const height = 512;
  const color = new Uint8Array(width * height * 4);
  const bump = embossed ? new Uint8Array(width * height) : null;

  const porcelain = [242, 239, 247];
  const lilac = [197, 179, 223];
  const { lerp, smoothstep } = THREE.MathUtils;
  const tau = 2 * Math.PI;
  const distanceToGrid = (value, step) =>
    Math.abs(value - step * Math.round(value / step));

  for (let j = 0; j < height; j++) {
    const z = ((j + 0.5) / height - 0.5) * 4;
    const side = Math.abs(z);

    const rim = smoothstep(side, 1.74, 1.77);
    const keyline = 1 - smoothstep(Math.abs(side - 1.715), 0.004, 0.017);
    const groutFade = 1 - smoothstep(side, 1.66, 1.70);
    const groutZ = distanceToGrid(z, 1);

    for (let i = 0; i < width; i++) {
      const x = ((i + 0.5) / width) * 6;
      const texel = j * width + i;
      const offset = texel * 4;

      // Alle X-Muster wiederholen sich nach 6 m, auch über Segmentstöße.
      const groutX = distanceToGrid(x, 1.5);
      const grout =
        groutFade * (1 - smoothstep(Math.min(groutX, groutZ), 0.003, 0.016));
      const glaze =
        1.5 * Math.sin(tau * (7 * x / 6 + 1.3 * z)) +
        0.8 * Math.sin(tau * (29 * x / 6 - 3.7 * z));

      let relief = 0;
      if (bump) {
        const diamond =
          distanceToGrid(x - 0.15, 0.30) / 0.09 +
          Math.abs(side - 1.885) / 0.053;
        relief = 1 - smoothstep(diamond, 0.68, 1);
        bump[texel] = Math.round(128 + 100 * relief);
      }

      for (let channel = 0; channel < 3; channel++) {
        color[offset + channel] = Math.round(
          lerp(porcelain[channel], lilac[channel], rim) +
          glaze - 13 * grout - 17 * keyline + 4 * relief
        );
      }
      color[offset + 3] = 255;
    }
  }

  function makeTexture(data, format, name) {
    const texture = new THREE.DataTexture(data, width, height, format);
    texture.name = name;
    texture.wrapS = THREE.RepeatWrapping;
    texture.magFilter = THREE.LinearFilter;
    texture.minFilter = THREE.LinearMipmapLinearFilter;
    texture.generateMipmaps = true;
    texture.needsUpdate = true;
    return texture;
  }

  const map = makeTexture(color, THREE.RGBAFormat, 'GalleryDeck_Glaze');
  map.colorSpace = THREE.SRGBColorSpace;

  return {
    map,
    bumpMap: bump
      ? makeTexture(bump, THREE.RedFormat, 'GalleryDeck_RimEmboss')
      : null,
  };
}

export function createGalleryDeck(variant = 'a') {
  if (variant !== 'a' && variant !== 'b') {
    throw new RangeError("createGalleryDeck: Erwartete Variante 'a' oder 'b'.");
  }

  const group = new THREE.Group();
  group.name = `Wolkenarchiv_Galeriedeck_${variant}`;

  const { map, bumpMap } = createDeckTextures(variant === 'b');
  const tread = new THREE.MeshStandardMaterial({
    map,
    bumpMap,
    bumpScale: bumpMap ? 0.014 : 0,
    roughness: 0.42,
  });
  const porcelain = new THREE.MeshStandardMaterial({
    color: 0xf2eef7,
    roughness: 0.46,
  });
  const lilac = new THREE.MeshStandardMaterial({
    color: 0xbda9d3,
    roughness: 0.57,
  });
  const iris = new THREE.MeshStandardMaterial({
    color: 0x3a2863,
    roughness: 0.49,
    metalness: 0.18,
  });
  const irisFlange = new THREE.MeshStandardMaterial({
    color: 0x554078,
    roughness: 0.45,
    metalness: 0.22,
  });

  function addBox(name, width, depth, top, bottom, x, z, material) {
    const mesh = new THREE.Mesh(
      new THREE.BoxGeometry(width, top - bottom, depth),
      material
    );
    mesh.name = name;
    mesh.position.set(x, (top + bottom) / 2, z);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    group.add(mesh);
    return mesh;
  }

  // Reihenfolge der Boxflächen: +X, -X, +Y, -Y, +Z, -Z.
  addBox('PorcelainTread', 6, 4, 0, -0.065, 0, 0, [
    porcelain, porcelain, tread, porcelain, porcelain, porcelain,
  ]);
  addBox('LilacBedding', 6, 3.94, -0.065, -0.10, 0, 0, lilac);

  // Durchlaufende Längsträger: Steg und von unten sichtbarer Flansch.
  for (const [side, z] of [['North', -1.80], ['South', 1.80]]) {
    addBox(`${side}_StringerWeb`, 6, 0.12, -0.10, -0.25, 0, z, iris);
    addBox(`${side}_StringerFlange`, 6, 0.24, -0.25, -0.30, 0, z, irisFlange);
  }

  // 1,50-m-Raster, das sich über den Segmentstoß fortsetzt.
  for (const [index, x] of [-2.25, -0.75, 0.75, 2.25].entries()) {
    const name = `CrossBeam_${index + 1}`;
    addBox(`${name}_Web`, 0.12, 3.50, -0.10, -0.21, x, 0, iris);
    addBox(`${name}_Flange`, 0.22, 3.50, -0.21, -0.245, x, 0, irisFlange);
  }

  return group;
}
