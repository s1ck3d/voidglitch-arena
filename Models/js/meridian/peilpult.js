import * as THREE from 'three';

const HOLD_SECONDS = 0.6;
const ROWS = ['N', 'M', 'S'];

const VARIANTS = {
  a: { base: 0x4d5458, column: 0x9ea6a8, housing: 0xe6e9e5 },
  b: { base: 0x525451, column: 0xabb0a8, housing: 0xdce0d6 },
};

const STATUS = {
  inactive: 'INAKTIV',
  ready: 'BEREIT',
  holding: 'PEILUNG',
  confirmed: 'BESTÄTIGT',
};

const GLYPHS = {
  A: [14, 17, 17, 31, 17, 17, 17],
  Ä: [10, 0, 14, 17, 31, 17, 17],
  B: [30, 17, 17, 30, 17, 17, 30],
  E: [31, 16, 16, 30, 16, 16, 31],
  G: [14, 17, 16, 23, 17, 17, 15],
  I: [31, 4, 4, 4, 4, 4, 31],
  K: [17, 18, 20, 24, 20, 18, 17],
  L: [16, 16, 16, 16, 16, 16, 31],
  M: [17, 27, 21, 21, 17, 17, 17],
  N: [17, 25, 25, 21, 19, 19, 17],
  P: [30, 17, 17, 30, 16, 16, 16],
  R: [30, 17, 17, 30, 20, 18, 17],
  S: [15, 16, 16, 14, 1, 1, 30],
  T: [31, 4, 4, 4, 4, 4, 4],
  U: [17, 17, 17, 17, 17, 17, 14],
  V: [17, 17, 17, 17, 17, 10, 4],
};

function makeLabelGeometry(text, pixelSize) {
  const positions = [];
  const width = text.length * 6 - 1;

  for (let i = 0; i < text.length; i++) {
    const glyph = GLYPHS[text[i]];

    for (let row = 0; row < 7; row++) {
      for (let col = 0; col < 5; col++) {
        if ((glyph[row] & (1 << (4 - col))) === 0) continue;

        const x0 = (i * 6 + col - width / 2) * pixelSize;
        const y0 = (2.5 - row) * pixelSize;
        const x1 = x0 + pixelSize;
        const y1 = y0 + pixelSize;

        positions.push(
          x0, y0, 0, x1, y0, 0, x1, y1, 0,
          x0, y0, 0, x1, y1, 0, x0, y1, 0,
        );
      }
    }
  }

  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  return geometry;
}

/**
 * Peilpult, 1,30 × 1,25 × 0,80 m. Der Ursprung liegt mittig auf der
 * Unterseite; die Instanz wird mit y = 0,35 auf ihren Peilsockel gesetzt.
 *
 * setState({ row, active, holdSeconds, confirmed }) übernimmt den Zustand
 * für die Anzeige. row und active bleiben beim Weglassen unverändert;
 * holdSeconds und confirmed fallen auf 0 bzw. false zurück.
 * Bei Abbruch der Interaktion holdSeconds auf 0 setzen. Die Spiellogik
 * übernimmt Prüfung, Bestätigung und Wertung; ein voller Balken allein
 * gilt nicht als Bestätigung.
 */
export function createMeridianPeilpult(variant = 'a') {
  const group = new THREE.Group();
  group.name = 'MeridianPeilpult';

  const finish = variant === 'b' ? 'b' : 'a';
  const colors = VARIANTS[finish];
  const geometries = new Set();
  const materials = new Set();

  const ownGeometry = (geometry) => {
    geometries.add(geometry);
    return geometry;
  };

  const ownMaterial = (material) => {
    materials.add(material);
    return material;
  };

  const solid = (color, roughness, metalness = 0) => ownMaterial(
    new THREE.MeshStandardMaterial({ color, roughness, metalness }),
  );

  const flat = (color) => ownMaterial(new THREE.MeshBasicMaterial({ color }));
  const colliderBoxes = [];

  function body(name, size, y, material) {
    const mesh = new THREE.Mesh(ownGeometry(new THREE.BoxGeometry(...size)), material);
    mesh.name = name;
    mesh.position.y = y;
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    group.add(mesh);
    colliderBoxes.push({ center: [0, y, 0], size });
  }

  body('Fußplatte', [1.30, 0.12, 0.80], 0.06, solid(colors.base, 0.91));
  body('Tragsäule', [0.46, 0.75, 0.48], 0.495, solid(colors.column, 0.67, 0.12));
  body('Pultkopf', [1.26, 0.38, 0.76], 1.06, solid(colors.housing, 0.73));

  const panelGeometry = ownGeometry(new THREE.PlaneGeometry(1.14, 0.29));
  const trackGeometry = ownGeometry(new THREE.PlaneGeometry(0.66, 0.034));
  const panelMaterial = flat(0x111a20);
  const trackMaterial = flat(0x45525a);
  const rowMaterial = flat(0xf3f6f7);
  const statusMaterials = {
    inactive: flat(0xaebdc6),
    ready: flat(0xf3f6f7),
    holding: flat(0x82e1fa),
    confirmed: flat(0xc4f69e),
  };

  const rowGeometries = Object.fromEntries(
    ROWS.map((row) => [row, ownGeometry(makeLabelGeometry(row, 0.025))]),
  );

  const statusGeometries = Object.fromEntries(
    Object.entries(STATUS).map(([key, label]) => [
      key,
      ownGeometry(makeLabelGeometry(label, 0.012)),
    ]),
  );

  const displays = [1, -1].map((side) => {
    const display = new THREE.Group();
    display.name = side === 1 ? 'Anzeige Südseite' : 'Anzeige Nordseite';
    display.position.set(0, 1.06, side * 0.381);
    display.rotation.y = side === 1 ? 0 : Math.PI;
    group.add(display);

    function addMesh(name, geometry, material, x, y, z) {
      const mesh = new THREE.Mesh(geometry, material);
      mesh.name = name;
      mesh.position.set(x, y, z);
      display.add(mesh);
      return mesh;
    }

    addMesh('Displayfeld', panelGeometry, panelMaterial, 0, 0, 0);
    const row = addMesh('Reihenkennung', rowGeometries.M, rowMaterial, -0.42, 0, 0.002);
    const status = addMesh(
      'Status', statusGeometries.inactive, statusMaterials.inactive, 0.14, 0.045, 0.002,
    );
    addMesh('Balkenhintergrund', trackGeometry, trackMaterial, 0.14, -0.05, 0.002);
    const progress = addMesh(
      'Bestätigungsfortschritt', trackGeometry, statusMaterials.holding, -0.19, -0.05, 0.003,
    );

    return { row, status, progress };
  });

  group.userData.variant = finish;
  group.userData.colliderBoxes = colliderBoxes;
  group.userData.interaction = {
    type: 'peilbestaetigung',
    holdSeconds: HOLD_SECONDS,
    anchor: [0, 1.06, 0],
  };

  let currentRow = 'M';
  let currentActive = false;

  group.setState = ({
    row = currentRow,
    active = currentActive,
    holdSeconds = 0,
    confirmed = false,
  } = {}) => {
    if (!ROWS.includes(row)) {
      throw new RangeError('Die Reihenkennung muss N, M oder S sein.');
    }

    currentRow = row;
    currentActive = Boolean(active);

    const isConfirmed = currentActive && Boolean(confirmed);
    const elapsed = currentActive && Number.isFinite(holdSeconds) ? holdSeconds : 0;
    const fraction = isConfirmed ? 1 : THREE.MathUtils.clamp(elapsed / HOLD_SECONDS, 0, 1);
    const status = !currentActive ? 'inactive'
      : isConfirmed ? 'confirmed'
        : fraction > 0 ? 'holding' : 'ready';

    for (const display of displays) {
      display.row.geometry = rowGeometries[currentRow];
      display.status.geometry = statusGeometries[status];
      display.status.material = statusMaterials[status];
      display.progress.visible = fraction > 0;
      display.progress.material = isConfirmed ? statusMaterials.confirmed : statusMaterials.holding;
      display.progress.scale.x = fraction;
      display.progress.position.x = -0.19 + 0.33 * fraction;
    }
  };

  group.dispose = () => {
    for (const geometry of geometries) geometry.dispose();
    for (const material of materials) material.dispose();
    geometries.clear();
    materials.clear();
  };

  group.setState();
  return group;
}
