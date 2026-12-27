// scherbenhof-sun-relief.js
import * as THREE from 'three';

export function createScherbenhofSunRelief(variant = 'a') {
  const alternatingRays = String(variant).toLowerCase() === 'b';
  const relief = new THREE.Group();
  relief.name = 'Scherbenhof Fliesensonne';

  // 6 × 3,2 × 0,45 m. Unterkante bei y = 0, Wandanschluss bei z = 0.
  // An der Nordmauer hinter der Brücke oberhalb der Laufzone montieren;
  // die Bildseite zeigt ohne Drehung in den Hof (+z).
  const ceramic = (color, roughness) =>
    new THREE.MeshStandardMaterial({ color, roughness });

  const backing = ceramic(0x96846e, 0.94);
  const frame = ceramic(0xb18c60, 0.82);
  const field = [
    ceramic(0xeee4cc, 0.89),
    ceramic(0xe2d4b8, 0.83),
    ceramic(0xd8c7a8, 0.88),
  ];
  const ochre = [
    ceramic(0xdba23e, 0.53),
    ceramic(0xc6892a, 0.59),
    ceramic(0xe5af4c, 0.48),
  ];
  const rim = ceramic(0x9f621e, 0.66);
  const center = ceramic(0xe7b34c, 0.50);

  function addMesh(geometry, material, x, y, z) {
    const mesh = new THREE.Mesh(geometry, material);
    mesh.position.set(x, y, z);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    relief.add(mesh);
    return mesh;
  }

  function box(width, height, depth, material, x, y, z) {
    return addMesh(new THREE.BoxGeometry(width, height, depth), material, x, y, z);
  }

  box(6, 3.2, 0.30, backing, 0, 1.6, 0.15);

  const border = 0.16;
  const innerWidth = 6 - 2 * border;
  const innerHeight = 3.2 - 2 * border;
  box(6, border, 0.06, frame, 0, border / 2, 0.33);
  box(6, border, 0.06, frame, 0, 3.2 - border / 2, 0.33);
  for (const side of [-1, 1]) {
    box(border, innerHeight, 0.06, frame, side * (3 - border / 2), 1.6, 0.33);
  }

  const columns = 8;
  const rows = 4;
  const pitchX = innerWidth / columns;
  const pitchY = innerHeight / rows;
  const joint = 0.016;
  const tileGeometry = new THREE.BoxGeometry(pitchX - joint, pitchY - joint, 0.04);

  for (let row = 0; row < rows; row++) {
    for (let column = 0; column < columns; column++) {
      addMesh(
        tileGeometry,
        field[(column + 2 * row + Math.floor(column / 3)) % field.length],
        -innerWidth / 2 + (column + 0.5) * pitchX,
        border + (row + 0.5) * pitchY,
        0.32,
      );
    }
  }

  // Der elliptische Strahlenkranz nutzt das breite Format der Wandtafel.
  const rayCount = 16;
  const root = 0.77;
  for (let i = 0; i < rayCount; i++) {
    const angle = (i / rayCount) * Math.PI * 2;
    const dx = Math.cos(angle);
    const dy = Math.sin(angle);
    const longTip = 1 / Math.hypot(dx / 2.61, dy / 1.33);
    const tip = alternatingRays && i % 2 === 1
      ? root + (longTip - root) * 0.55
      : longTip;
    const shoulder = root + (tip - root) * 0.36;

    const shape = new THREE.Shape();
    const point = (distance, offset) => [
      dx * distance - dy * offset,
      dy * distance + dx * offset,
    ];
    shape.moveTo(...point(root, -0.055));
    shape.lineTo(...point(shoulder, -0.11));
    shape.lineTo(...point(tip, 0));
    shape.lineTo(...point(shoulder, 0.11));
    shape.lineTo(...point(root, 0.055));
    shape.closePath();

    addMesh(
      new THREE.ExtrudeGeometry(shape, {
        depth: 0.066,
        bevelEnabled: true,
        bevelThickness: 0.007,
        bevelSize: 0.007,
        bevelSegments: 1,
      }),
      ochre[i % ochre.length],
      0,
      1.6,
      0.348,
    );
  }

  function disc(radius, back, front, material, segments) {
    const mesh = addMesh(
      new THREE.CylinderGeometry(radius, radius, front - back, segments),
      material,
      0,
      1.6,
      (back + front) / 2,
    );
    mesh.rotation.x = Math.PI / 2;
  }

  disc(0.70, 0.34, 0.425, rim, 64);
  disc(0.60, 0.42, 0.45, center, 64);

  return relief;
}
