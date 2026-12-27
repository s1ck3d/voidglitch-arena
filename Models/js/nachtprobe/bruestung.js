import * as THREE from 'three';

const WIDTH = 4;
const HEIGHT = 1.10;
const DEPTH = 0.18;

let sharedMaterials;

function makeFinishTexture(brushed) {
  const size = 64;
  const pixels = new Uint8Array(size * size * 4);
  let seed = brushed ? 571 : 1105;

  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
      const grain = (seed >>> 24) / 255 - 0.5;
      const u = (x / size) * Math.PI * 2;
      const v = (y / size) * Math.PI * 2;
      const pattern = brushed
        ? 5 * Math.sin(17 * v + 0.25 * Math.sin(2 * u))
        : 4 * Math.sin(16 * u) * Math.cos(16 * v)
          + 2 * Math.sin(3 * u + 2 * v);

      const value = Math.round(238 + pattern + 8 * grain);
      const i = (y * size + x) * 4;
      pixels[i] = pixels[i + 1] = pixels[i + 2] = value;
      pixels[i + 3] = 255;
    }
  }

  const texture = new THREE.DataTexture(pixels, size, size, THREE.RGBAFormat);
  texture.name = brushed ? 'Messing · Bürstung' : 'Pflaumensamt · Gewebe';
  texture.colorSpace = THREE.NoColorSpace;
  texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
  texture.magFilter = THREE.LinearFilter;
  texture.minFilter = THREE.LinearMipmapLinearFilter;
  texture.generateMipmaps = true;
  texture.needsUpdate = true;
  return texture;
}

function getMaterials() {
  if (sharedMaterials) return sharedMaterials;

  const metal = makeFinishTexture(true);
  const cloth = makeFinishTexture(false);

  const finish = (color, roughness, metalness = 0, map = null) =>
    new THREE.MeshStandardMaterial({ color, roughness, metalness, map });

  sharedMaterials = {
    anthracite: finish(0x28252d, 0.67, 0.12),
    aubergine: finish(0x382238, 0.80),
    plum: finish(0x58324f, 0.92, 0, cloth),
    brass: finish(0xc5a26b, 0.37, 0.76, metal),
    darkBrass: finish(0x8a6b49, 0.49, 0.60, metal),
    mint: finish(0xa6dbc5, 0.54),
    apricot: finish(0xf1ad83, 0.54),
  };

  return sharedMaterials;
}

function addMesh(parent, name, geometry, material, x = 0, y = 0, z = 0) {
  const mesh = new THREE.Mesh(geometry, material);
  mesh.name = name;
  mesh.position.set(x, y, z);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  parent.add(mesh);
  return mesh;
}

function box(parent, name, material, w, h, d, x, y, z) {
  return addMesh(parent, name, new THREE.BoxGeometry(w, h, d), material, x, y, z);
}

function handrail(parent, material) {
  const halfDepth = DEPTH / 2;
  const profile = new THREE.Shape();

  // Profilkoordinaten: Tiefe und Höhe. Extrusion anschließend auf X drehen.
  profile.moveTo(-0.070, 1.010);
  profile.lineTo( 0.070, 1.010);
  profile.lineTo( halfDepth, 1.030);
  profile.lineTo( halfDepth, 1.078);
  profile.lineTo( 0.068, HEIGHT);
  profile.lineTo(-0.068, HEIGHT);
  profile.lineTo(-halfDepth, 1.078);
  profile.lineTo(-halfDepth, 1.030);
  profile.closePath();

  const geometry = new THREE.ExtrudeGeometry(profile, {
    depth: WIDTH,
    bevelEnabled: false,
  });
  geometry.translate(0, 0, -WIDTH / 2);
  geometry.rotateY(Math.PI / 2);

  addMesh(parent, 'Messinghandlauf', geometry, material);
}

function disc(parent, name, material, radius, depth, x, y, z) {
  const geometry = new THREE.CylinderGeometry(radius, radius, depth, 24);
  geometry.rotateX(Math.PI / 2);
  return addMesh(parent, name, geometry, material, x, y, z);
}

function diamond(parent, name, material, size, depth, x, y, z) {
  const mesh = box(parent, name, material, size, size, depth, x, y, z);
  mesh.rotation.z = Math.PI / 4;
  return mesh;
}

export function createBruestung(variant = 'a') {
  if (variant !== 'a' && variant !== 'b') {
    throw new RangeError("createBruestung: Variante muss 'a' oder 'b' sein.");
  }

  const b = variant === 'b';
  const m = getMaterials();
  const group = new THREE.Group();
  group.name = `Bruestung_Nachtprobe_${variant}`;

  box(group, 'Sockel', m.anthracite, WIDTH, 0.125, 0.160, 0, 0.0625, 0);
  box(group, 'Sockelkante', m.darkBrass, WIDTH, 0.014, 0.166, 0, 0.119, 0);
  box(group, 'Geschlossene Füllung', m.aubergine, WIDTH, 0.886, 0.094, 0, 0.555, 0);
  box(group, 'Obergurt', m.anthracite, WIDTH, 0.066, 0.146, 0, 0.978, 0);

  // Halbe Endpfosten bleiben innerhalb der Modulgrenzen bei X = ±2.
  for (let i = 0; i <= 4; i++) {
    const end = i === 0 || i === 4;
    const center = i === 2 && b;
    const width = end ? 0.038 : center ? 0.150 : 0.076;
    const x = i - 2 + (i === 0 ? width / 2 : i === 4 ? -width / 2 : 0);
    box(group, `Pfosten ${i + 1}`, m.anthracite, width, 0.880, 0.146, x, 0.563, 0);
  }

  for (const side of [-1, 1]) {
    const face = new THREE.Group();
    face.name = side === 1 ? 'Sichtseite +Z' : 'Sichtseite -Z';
    group.add(face);

    for (let i = 0; i < 4; i++) {
      const x = i - 1.5;
      const bay = new THREE.Group();
      bay.name = `Dekorfeld ${i + 1}`;
      bay.position.x = x;
      face.add(bay);

      box(bay, 'Pflaumensamt', m.plum, 0.880, 0.738, 0.012, 0, 0.540, side * 0.052);
      for (const y of [0.194, 0.888]) {
        box(bay, 'Messingrahmen', m.darkBrass, 0.810, 0.010, 0.010, 0, y, side * 0.062);
      }

      // Sieben Stäbe; die Höhen steigen zur Mitte in drei Stufen an.
      for (let j = -3; j <= 3; j++) {
        const h = [0.523, 0.445, 0.358, 0.265][Math.abs(j)];
        const material = Math.abs(j) % 2 === 0 ? m.brass : m.darkBrass;
        box(bay, `Déco-Stab ${j + 4}`, material,
          j === 0 ? 0.024 : 0.017, h, 0.014, j * 0.081, 0.225 + h / 2, side * 0.064);
      }

      if (!b && i === 1) {
        disc(bay, 'Mint-Kreis', m.mint, 0.027, 0.010, 0, 0.820, side * 0.064);
      }
      if (!b && i === 2) {
        diamond(bay, 'Apricot-Raute', m.apricot, 0.041, 0.010, 0, 0.820, side * 0.064);
      }
    }

    if (b) {
      box(face, 'Durchlaufende Messinglinie', m.brass,
        WIDTH, 0.008, 0.010, 0, 0.152, side * 0.076);
      box(face, 'Mittlere Messingader', m.darkBrass,
        0.014, 0.590, 0.008, 0, 0.540, side * 0.076);
      diamond(face, 'Rautenfassung', m.brass, 0.078, 0.008, 0, 0.582, side * 0.080);
      diamond(face, 'Apricot-Raute', m.apricot, 0.057, 0.006, 0, 0.582, side * 0.086);
      disc(face, 'Mint-Kreis', m.mint, 0.025, 0.009, 0, 0.758, side * 0.082);
    }
  }

  handrail(group, m.brass);
  return group;
}
