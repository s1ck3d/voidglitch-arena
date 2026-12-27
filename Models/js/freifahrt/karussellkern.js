import * as THREE from 'three';

const RADIUS = 7;
const HEIGHT = 3.2;
const RADIAL_SEGMENTS = 96;
const HEIGHT_SEGMENTS = 16;
const FULL_TURN = Math.PI * 2;

const PALETTES = {
  a: {
    panel: 0x793b35,
    alternate: 0x89443b,
    seam: 0x572b29,
    base: 0x453634,
    trim: 0xb79251,
    cap: 0x59413b,
  },
  b: {
    panel: 0x285754,
    alternate: 0x326662,
    seam: 0x204441,
    base: 0x303e3e,
    trim: 0xb7ad88,
    cap: 0x40514f,
  },
};

function createCoreGeometry(palette) {
  const cylinder = new THREE.CylinderGeometry(
    RADIUS,
    RADIUS,
    HEIGHT,
    RADIAL_SEGMENTS,
    HEIGHT_SEGMENTS,
    false,
  );
  const geometry = cylinder.toNonIndexed();
  cylinder.dispose();

  const positions = geometry.getAttribute('position');
  const normals = geometry.getAttribute('normal');
  const colors = new Float32Array(positions.count * 3);
  const color = new THREE.Color();

  // Die Farben liegen direkt auf dem geschlossenen Mantel. Keine Leiste
  // ragt über den Durchmesser hinaus oder bildet eine begehbare Stufe.
  for (let i = 0; i < positions.count; i += 3) {
    const normalY = normals.getY(i);
    let shade;

    if (normalY > 0.5) {
      shade = palette.cap;
    } else if (normalY < -0.5) {
      shade = palette.base;
    } else {
      const x = (positions.getX(i) + positions.getX(i + 1) + positions.getX(i + 2)) / 3;
      const y = (positions.getY(i) + positions.getY(i + 1) + positions.getY(i + 2)) / 3;
      const z = (positions.getZ(i) + positions.getZ(i + 1) + positions.getZ(i + 2)) / 3;
      const row = Math.floor(((y + HEIGHT / 2) / HEIGHT) * HEIGHT_SEGMENTS);

      if (row < 2) {
        shade = palette.base;
      } else if (row === 2 || row === HEIGHT_SEGMENTS - 2) {
        shade = palette.trim;
      } else if (row === HEIGHT_SEGMENTS - 1) {
        shade = palette.cap;
      } else {
        const angle = (Math.atan2(x, z) + FULL_TURN) % FULL_TURN;
        const sector = Math.floor((angle / FULL_TURN) * RADIAL_SEGMENTS);
        const panel = Math.floor(sector / 8);
        shade = sector % 8 === 0
          ? palette.seam
          : panel % 2 === 0 ? palette.panel : palette.alternate;
      }
    }

    color.setHex(shade);
    for (let vertex = i; vertex < i + 3; vertex += 1) {
      colors[vertex * 3] = color.r;
      colors[vertex * 3 + 1] = color.g;
      colors[vertex * 3 + 2] = color.b;
    }
  }

  geometry.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  return geometry;
}

export function createKarussellkern(variant = 'a') {
  const key = variant === 'b' ? 'b' : 'a';
  const core = new THREE.Group();
  core.name = 'Karussellkern';
  core.userData.variant = key;

  // Lokale Kollisionsdaten: ein fester Vollzylinder, keine Lauffläche.
  core.userData.collider = {
    type: 'cylinder',
    center: [0, HEIGHT / 2, 0],
    radius: RADIUS,
    height: HEIGHT,
    static: true,
    walkable: false,
  };

  const shell = new THREE.Mesh(
    createCoreGeometry(PALETTES[key]),
    new THREE.MeshStandardMaterial({
      vertexColors: true,
      roughness: 0.78,
      metalness: 0.08,
    }),
  );
  shell.name = 'Geschlossener Karussellmantel';
  shell.position.y = HEIGHT / 2;
  shell.castShadow = true;
  shell.receiveShadow = true;
  core.add(shell);

  return core;
}
