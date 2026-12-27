import * as THREE from 'three';

const WIDTH = 1.2;
const HEIGHT = 2.5;
const DEPTH = 5;
const PLINTH_HEIGHT = 0.22;
const CAP_HEIGHT = 0.20;
const JOINT = 0.016;

const PALETTES = {
  a: {
    mortar: 0x55565a,
    plinth: 0x737477,
    cap: 0x97989a,
    stones: [0x828386, 0x77787b, 0x8d8e90, 0x7d7f82, 0x86878a],
  },
  b: {
    mortar: 0x575651,
    plinth: 0x76736d,
    cap: 0x9a978f,
    stones: [0x85827c, 0x7b7973, 0x908d86, 0x817e78, 0x8a8781],
  },
};

const COURSES = [
  [-2.46, -1.26, -0.06, 1.22, 2.46],
  [-2.46, -1.87, -0.65, 0.61, 1.84, 2.46],
  [-2.46, -1.19, 0.08, 1.34, 2.46],
  [-2.46, -1.82, -0.54, 0.73, 1.86, 2.46],
];

function granite(color) {
  return new THREE.MeshStandardMaterial({ color, roughness: 0.96 });
}

// Fase innerhalb der Sollmaße; der lokale Ursprung liegt unten mittig.
function beveledBlock(width, height, depth, bevel) {
  const x = width / 2 - bevel;
  const z = depth / 2 - bevel;
  const outline = new THREE.Shape();
  outline.moveTo(-x, -z);
  outline.lineTo(x, -z);
  outline.lineTo(x, z);
  outline.lineTo(-x, z);
  outline.closePath();

  const geometry = new THREE.ExtrudeGeometry(outline, {
    depth: height - 2 * bevel,
    steps: 1,
    bevelEnabled: true,
    bevelThickness: bevel,
    bevelSize: bevel,
    bevelSegments: 1,
  });
  geometry.translate(0, 0, bevel);
  geometry.rotateX(-Math.PI / 2);
  return geometry;
}

function addMesh(group, name, geometry, material, y = 0, z = 0) {
  const mesh = new THREE.Mesh(geometry, material);
  mesh.name = name;
  mesh.position.set(0, y, z);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  group.add(mesh);
}

/**
 * Einzelne Windmauer in Standardausrichtung, mit Standfläche bei y = 0.
 * Für den Meridianplatz dieselbe Fabrik bei x = ±11 und z = ±7 verwenden.
 * Variante 'a' und 'b' ändern nur die Granitfarbe.
 */
export function createMeridianWindmauer(variant = 'a') {
  const palette = variant === 'b' ? PALETTES.b : PALETTES.a;
  const wall = new THREE.Group();
  wall.name = 'meridian-windmauer';
  wall.userData.collider = {
    type: 'box',
    center: [0, HEIGHT / 2, 0],
    size: [WIDTH, HEIGHT, DEPTH],
  };

  const capY = HEIGHT - CAP_HEIGHT;
  const courseHeight = (capY - PLINTH_HEIGHT) / COURSES.length;
  const stoneMaterials = palette.stones.map(granite);

  // Der durchgehende Kern füllt die Lager- und Stoßfugen blickdicht.
  const coreHeight = HEIGHT - 0.12;
  addMesh(
    wall,
    'mauerkern',
    new THREE.BoxGeometry(1.04, coreHeight, 4.88),
    granite(palette.mortar),
    HEIGHT / 2,
  );

  addMesh(
    wall,
    'sockel',
    beveledBlock(1.18, PLINTH_HEIGHT, 4.98, 0.025),
    granite(palette.plinth),
  );

  COURSES.forEach((edges, row) => {
    for (let col = 0; col < edges.length - 1; col += 1) {
      const start = edges[col];
      const end = edges[col + 1];
      const material = stoneMaterials[(row * 3 + col * 2) % stoneMaterials.length];
      addMesh(
        wall,
        `granit-${row + 1}-${col + 1}`,
        beveledBlock(1.14, courseHeight - JOINT, end - start - JOINT, 0.012),
        material,
        PLINTH_HEIGHT + row * courseHeight + JOINT / 2,
        (start + end) / 2,
      );
    }
  });

  addMesh(
    wall,
    'abdeckplatte',
    beveledBlock(WIDTH, CAP_HEIGHT, DEPTH, 0.035),
    granite(palette.cap),
    capY,
  );

  return wall;
}
