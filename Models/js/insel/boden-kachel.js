import * as THREE from 'three';
import { createInselUferkontur } from './ufer-eckstueck.js';

const SIZE = 4;
const HALF = SIZE / 2;
const DEPTH = 0.25;
const DRY_GRID = 8;
const GRASS_FADE = 1.25;

const STEPS = 1344;
const WET_WIDTH = 0.45;
const APRON = 0.35;
const OFFSETS = [
  -APRON, -0.26, -0.17, -0.08, 0,
  0.075, 0.15, 0.225, 0.30, 0.375, WET_WIDTH,
  0.65, 0.85, 1.05, 1.25, 1.45, 1.65, 1.85, 2.05, 2.25,
];

// Dieselben Abtastintervalle wie in createUferEckstueck.
const CORNER_SPANS = {
  a: [8 * 48, 11 * 48],
  b: [11 * 48, 14 * 48],
};

// Wert-Stufen (Guide 1.2): Sand als helle begehbare Fläche eine Stufe unter
// Akzent, aber klar über Wasser/Himmel; Gras/Deckung dunkler als Sand.
const DRY = new THREE.Color('#d9ba83');
const WET = new THREE.Color('#ac8557');
const GRASS = new THREE.Color('#6e7a41');
const SUBSOIL = new THREE.Color('#a58b61');
const smooth = THREE.MathUtils.smoothstep;

let islandCache;
let materialCache;

// Punktformat: [x, z, y, nx, ny, nz, r, g, b].
// x/z bleiben bis zur Mesh-Erzeugung in Inselkoordinaten.
function point(x, z, y, nx, ny, nz, color) {
  return [x, z, y, nx, ny, nz, color.r, color.g, color.b];
}

function bounds(points) {
  const box = [Infinity, -Infinity, Infinity, -Infinity];
  for (const [x, z] of points) {
    box[0] = Math.min(box[0], x);
    box[1] = Math.max(box[1], x);
    box[2] = Math.min(box[2], z);
    box[3] = Math.max(box[3], z);
  }
  return box;
}

function overlaps(a, b) {
  return a[0] <= b[1] && a[1] >= b[0] && a[2] <= b[3] && a[3] >= b[2];
}

function clipPlane(poly, axis, edge, keepGreater) {
  if (!poly.length) return poly;

  const result = [];
  const inside = p => keepGreater ? p[axis] >= edge : p[axis] <= edge;
  let a = poly[poly.length - 1];
  let aInside = inside(a);

  for (const b of poly) {
    const bInside = inside(b);
    if (aInside !== bInside) {
      const t = (edge - a[axis]) / (b[axis] - a[axis]);
      const p = a.map((value, i) => value + t * (b[i] - value));
      p[axis] = edge;
      result.push(p);
    }
    if (bInside) result.push(b);
    a = b;
    aInside = bInside;
  }

  return result;
}

function clipRect(poly, [minX, maxX, minZ, maxZ]) {
  poly = clipPlane(poly, 0, minX, true);
  poly = clipPlane(poly, 0, maxX, false);
  poly = clipPlane(poly, 1, minZ, true);
  return clipPlane(poly, 1, maxZ, false);
}

function buildIsland() {
  if (islandCache) return islandCache;

  const curve = createInselUferkontur();
  const localWaterY = DEPTH + curve.getPoint(0).y;
  const rise = DEPTH - localWaterY;
  const waterSlope = 2 * rise / WET_WIDTH;
  const tint = new THREE.Color();
  const rows = [];

  for (let i = 0; i < STEPS; i++) {
    const t = i / STEPS;
    const shore = curve.getPoint(t);
    const tangent = curve.getTangent(t);
    const nx = -tangent.z;
    const nz = tangent.x;

    rows.push(OFFSETS.map(d => {
      const x = shore.x + nx * d;
      const z = shore.z + nz * d;
      let y;
      let slope;

      if (d < 0) {
        const s = 1 + d / APRON;
        y = localWaterY - 0.5 * waterSlope * APRON * (1 - s * s);
        slope = waterSlope * s;
      } else {
        const s = Math.min(d / WET_WIDTH, 1);
        y = d >= WET_WIDTH ? DEPTH : localWaterY + rise * s * (2 - s);
        slope = waterSlope * (1 - s);
      }

      const grassEdge = 0.15 * Math.sin(1.4 * x + 0.7 * z)
        + 0.08 * Math.sin(3.1 * z - 1.1 * x);
      tint.copy(WET)
        .lerp(DRY, smooth(d, 0.12, 0.65))
        .lerp(GRASS, smooth(d + grassEdge, 1.15, 2.0));

      const n = 1 / Math.hypot(1, slope);
      return point(x, z, y, -nx * slope * n, n, -nz * slope * n, tint);
    }));
  }

  const last = OFFSETS.length - 1;
  const inner = rows.map(row => row[last].slice(0, 2));
  const outline = inner.map(([x, z]) => new THREE.Vector2(x, z));
  const land = THREE.ShapeUtils.triangulateShape(outline, []).map(face => {
    const poly = face.map(i => inner[i]);
    return { poly, box: bounds(poly) };
  });

  const bands = rows.map((a, i) => {
    const b = rows[(i + 1) % STEPS];
    return { a, b, box: bounds([...a, ...b]) };
  });

  const innerEdges = inner.map((a, i) => {
    const b = inner[(i + 1) % STEPS];
    return { a, b, box: bounds([a, b]) };
  });

  islandCache = { land, bands, innerEdges };
  return islandCache;
}

function distanceSquaredToEdge(x, z, { a, b }) {
  const dx = b[0] - a[0];
  const dz = b[1] - a[1];
  const len2 = dx * dx + dz * dz;
  const t = len2
    ? THREE.MathUtils.clamp(((x - a[0]) * dx + (z - a[1]) * dz) / len2, 0, 1)
    : 0;
  return (x - a[0] - t * dx) ** 2 + (z - a[1] - t * dz) ** 2;
}

function getMaterial() {
  if (materialCache) return materialCache;

  // Gleiches Mikrorelief und gleicher UV-Maßstab wie am Ufer-Eckstück.
  const size = 128;
  const color = new Uint8Array(size * size * 4);
  const bump = new Uint8Array(color.length);
  let state = 421;

  for (let z = 0; z < size; z++) {
    for (let x = 0; x < size; x++) {
      const i = (z * size + x) * 4;
      state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
      const grain = state / 4294967296 - 0.5;
      const u = 2 * Math.PI * x / size;
      const v = 2 * Math.PI * z / size;
      const mottle = Math.sin(3 * u + 2 * v) * Math.cos(u - 4 * v);

      color.fill(Math.round(236 + 16 * grain + 5 * mottle), i, i + 3);
      bump.fill(Math.round(128 + 100 * grain + 20 * mottle), i, i + 3);
      color[i + 3] = bump[i + 3] = 255;
    }
  }

  function texture(data, colorSpace) {
    const map = new THREE.DataTexture(data, size, size, THREE.RGBAFormat);
    map.colorSpace = colorSpace;
    map.wrapS = map.wrapT = THREE.RepeatWrapping;
    map.magFilter = THREE.LinearFilter;
    map.minFilter = THREE.LinearMipmapLinearFilter;
    map.generateMipmaps = true;
    map.needsUpdate = true;
    return map;
  }

  materialCache = new THREE.MeshStandardMaterial({
    name: 'Boden_Sand_Nasssaum_Gras',
    map: texture(color, THREE.SRGBColorSpace),
    bumpMap: texture(bump, THREE.NoColorSpace),
    vertexColors: true,
    roughness: 0.93,
    bumpScale: 0.018,
  });
  return materialCache;
}

/**
 * x/z: Mittelpunkt der Kachel in Inselkoordinaten.
 * uferEckstuecke: Abschnitte, die durch separat platzierte Uferteile
 * ersetzt werden. Für diese Teile deren userData.placement verwenden.
 */
export function createBodenKachel(
  variant = 'a',
  { x, z, uferEckstuecke = [] } = {},
) {
  if (variant !== 'a' && variant !== 'b') {
    throw new RangeError("createBodenKachel: Variante muss 'a' oder 'b' sein.");
  }

  const island = variant === 'b' ? buildIsland() : null;
  const preview = island?.bands[0].a[4]; // Offset 0: Wasserlinie
  x ??= preview?.[0] ?? 0;
  z ??= preview?.[1] ?? 0;
  if (!Number.isFinite(x) || !Number.isFinite(z)) {
    throw new TypeError('createBodenKachel: x und z müssen endliche Zahlen sein.');
  }

  const group = new THREE.Group();
  group.name = 'BodenKachel';
  group.position.set(x, -DEPTH, z);
  group.userData.variant = variant;
  group.userData.placement = [x, -DEPTH, z];

  const tile = [x - HALF, x + HALF, z - HALF, z + HALF];
  const positions = [];
  const normals = [];
  const colors = [];
  const uvs = [];

  function vertex(p) {
    positions.push(p[0] - x, p[2], p[1] - z);
    const n = Math.hypot(p[3], p[4], p[5]) || 1;
    normals.push(p[3] / n, p[4] / n, p[5] / n);
    colors.push(p[6], p[7], p[8]);
    uvs.push(p[0] / 1.5, p[1] / 1.5);
  }

  function base(p) {
    return point(p[0], p[1], 0, 0, -1, 0, SUBSOIL);
  }

  function surface(poly) {
    const a = poly[0];
    for (let i = 1; i + 1 < poly.length; i++) {
      let b = poly[i];
      let c = poly[i + 1];
      const area2 = (b[0] - a[0]) * (c[1] - a[1])
        - (b[1] - a[1]) * (c[0] - a[0]);
      if (Math.abs(area2) < 1e-12) continue;
      if (area2 > 0) [b, c] = [c, b]; // Oberseite zeigt nach +Y.
      vertex(a); vertex(b); vertex(c);
      vertex(base(a)); vertex(base(c)); vertex(base(b));
    }
  }

  function coastWall(a, b) {
    const dx = b[0] - a[0];
    const dz = b[1] - a[1];
    const len = Math.hypot(dx, dz);
    if (!len) return;

    // Segment auf das Rasterrechteck begrenzen; keine Wände im Kachelstoß.
    let lo = 0;
    let hi = 1;
    for (let axis = 0; axis < 2; axis++) {
      const delta = b[axis] - a[axis];
      const min = tile[axis * 2];
      const max = tile[axis * 2 + 1];
      if (!delta) {
        if (a[axis] < min || a[axis] > max) return;
      } else {
        const t0 = (min - a[axis]) / delta;
        const t1 = (max - a[axis]) / delta;
        lo = Math.max(lo, Math.min(t0, t1));
        hi = Math.min(hi, Math.max(t0, t1));
      }
    }
    if (hi <= lo) return;

    function wallPoint(t, top) {
      return point(
        a[0] + dx * t, a[1] + dz * t,
        top ? a[2] + (b[2] - a[2]) * t : 0,
        dz / len, 0, -dx / len, SUBSOIL,
      );
    }

    const aTop = wallPoint(lo, true);
    const bTop = wallPoint(hi, true);
    const aBase = wallPoint(lo, false);
    const bBase = wallPoint(hi, false);
    vertex(aTop); vertex(bTop); vertex(aBase);
    vertex(bTop); vertex(bBase); vertex(aBase);
  }

  const expanded = [
    tile[0] - GRASS_FADE, tile[1] + GRASS_FADE,
    tile[2] - GRASS_FADE, tile[3] + GRASS_FADE,
  ];
  const edgeCandidates = island?.innerEdges.filter(e => overlaps(e.box, expanded)) ?? [];
  const sandTint = new THREE.Color();
  const groundTint = new THREE.Color();

  function dryPoint([px, pz]) {
    // In Inselkoordinaten ausgewertet: kein Farbwechsel am Rasterstoß.
    const tone = 1 + 0.035 * Math.sin(0.63 * px + 0.41 * pz)
      + 0.022 * Math.cos(1.07 * px - 0.79 * pz);
    sandTint.copy(DRY).multiplyScalar(tone);

    let d2 = GRASS_FADE ** 2;
    for (const edge of edgeCandidates) {
      d2 = Math.min(d2, distanceSquaredToEdge(px, pz, edge));
    }
    const dry = smooth(Math.sqrt(d2), 0, GRASS_FADE);
    groundTint.copy(GRASS).lerp(sandTint, dry);
    return point(px, pz, DEPTH, 0, 1, 0, groundTint);
  }

  if (island) {
    const omitted = uferEckstuecke.map(name => {
      if (!Object.hasOwn(CORNER_SPANS, name)) {
        throw new RangeError(`Unbekanntes Ufer-Eckstück: ${name}`);
      }
      return CORNER_SPANS[name];
    });

    for (let i = 0; i < island.bands.length; i++) {
      const { a, b, box } = island.bands[i];
      if (!overlaps(box, tile)) continue;
      if (omitted.some(([first, last]) => i >= first && i < last)) continue;

      for (let j = 0; j + 1 < a.length; j++) {
        surface(clipRect([a[j], a[j + 1], b[j]], tile));
        surface(clipRect([a[j + 1], b[j + 1], b[j]], tile));
      }
      coastWall(a[0], b[0]);
    }
  }

  // Das trockene Innere wird separat trianguliert. Dadurch funktionieren
  // auch konkave Buchten und mehrere getrennte Teilflächen in einer Kachel.
  const land = island ? island.land.filter(t => overlaps(t.box, tile)) : null;
  const step = SIZE / DRY_GRID;

  for (let iz = 0; iz < DRY_GRID; iz++) {
    for (let ix = 0; ix < DRY_GRID; ix++) {
      const x0 = tile[0] + ix * step;
      const x1 = tile[0] + (ix + 1) * step;
      const z0 = tile[2] + iz * step;
      const z1 = tile[2] + (iz + 1) * step;

      if (!land) {
        surface([[x0, z0], [x1, z0], [x1, z1], [x0, z1]].map(dryPoint));
        continue;
      }

      const cell = [x0, x1, z0, z1];
      for (const triangle of land) {
        if (!overlaps(triangle.box, cell)) continue;
        const poly = clipRect(triangle.poly, cell);
        if (poly.length >= 3) surface(poly.map(dryPoint));
      }
    }
  }

  if (!positions.length) return group;

  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geometry.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3));
  geometry.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geometry.computeBoundingBox();
  geometry.computeBoundingSphere();

  const mesh = new THREE.Mesh(geometry, getMaterial());
  mesh.name = 'BodenKachel_Mesh';
  mesh.receiveShadow = true;
  group.add(mesh);
  return group;
}
