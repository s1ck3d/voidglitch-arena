import * as THREE from 'three';

export function createSchneekehreZiellaterne(variant = 'a') {
  // a: West, Kobaltblau mit Doppelwinkel. b: Ost, Korallorange mit Raute.
  const east = variant === 'b';
  const team = east ? 'ost' : 'west';
  const color = east ? '#E85B38' : '#2457C5';

  const lantern = new THREE.Group();
  lantern.name = `Schneekehre-Ziellaterne-${team}`;
  lantern.position.set(east ? 32 : -32, 0, east ? 5 : -5);
  lantern.userData.team = team;
  lantern.userData.symbol = east ? 'raute' : 'doppelwinkel';

  const stone = new THREE.MeshStandardMaterial({
    color: '#78848E',
    roughness: 0.94,
  });
  const iron = new THREE.MeshStandardMaterial({
    color: '#24303A',
    roughness: 0.58,
    metalness: 0.42,
  });
  const trim = new THREE.MeshStandardMaterial({
    color,
    roughness: 0.62,
  });
  const snow = new THREE.MeshStandardMaterial({
    color: '#F0F6FB',
    roughness: 0.95,
  });
  const glass = new THREE.MeshStandardMaterial({
    color,
    emissive: color,
    emissiveIntensity: 0.45,
    roughness: 0.38,
  });
  const emblem = new THREE.MeshBasicMaterial({
    color: '#FFFFFF',
    toneMapped: false,
  });

  function addMesh(geometry, material, x, y, z, castsShadow = true) {
    const mesh = new THREE.Mesh(geometry, material);
    mesh.position.set(x, y, z);
    mesh.castShadow = castsShadow;
    mesh.receiveShadow = castsShadow;
    lantern.add(mesh);
    return mesh;
  }

  function box(width, height, depth, y, material, x = 0, z = 0) {
    return addMesh(new THREE.BoxGeometry(width, height, depth), material, x, y, z);
  }

  function squareFrustum(topWidth, bottomWidth, height, y, material) {
    const geometry = new THREE.CylinderGeometry(
      topWidth * Math.SQRT1_2,
      bottomWidth * Math.SQRT1_2,
      height,
      4,
    );
    geometry.rotateY(Math.PI / 4);
    return addMesh(geometry, material, 0, y, 0);
  }

  function collar(radius, height, y, material) {
    return addMesh(
      new THREE.CylinderGeometry(radius, radius, height, 16),
      material,
      0, y, 0,
    );
  }

  // Der Sockel steht auf Straßenhöhe; die Schneekappe und Spitze bleiben
  // innerhalb des Instanzmaßes von 0,8 × 4,5 × 0,8 m.
  box(0.8, 0.16, 0.8, 0.08, stone);
  squareFrustum(0.58, 0.8, 0.14, 0.23, stone);
  squareFrustum(0.32, 0.42, 0.2, 0.4, iron);

  addMesh(
    new THREE.CylinderGeometry(0.105, 0.14, 2.83, 16),
    iron,
    0, 1.875, 0,
  );
  collar(0.165, 0.09, 0.54, iron);
  collar(0.147, 0.18, 0.69, trim);
  collar(0.135, 0.1, 3.03, trim);

  squareFrustum(0.56, 0.27, 0.2, 3.25, iron);
  box(0.64, 0.08, 0.64, 3.38, iron);
  box(0.56, 0.62, 0.56, 3.73, glass);
  for (const x of [-0.28, 0.28]) {
    for (const z of [-0.28, 0.28]) {
      box(0.055, 0.62, 0.055, 3.73, iron, x, z);
    }
  }
  box(0.64, 0.08, 0.64, 4.08, iron);
  squareFrustum(0.62, 0.62, 0.025, 4.123, trim);
  squareFrustum(0.23, 0.76, 0.24, 4.24, iron);
  squareFrustum(0.13, 0.25, 0.045, 4.376, snow);
  addMesh(new THREE.SphereGeometry(0.055, 16, 12), trim, 0, 4.445, 0);

  function polygon(points, offsetX = 0) {
    const shape = new THREE.Shape();
    shape.moveTo(points[0][0] + offsetX, points[0][1]);
    for (const [x, y] of points.slice(1)) {
      shape.lineTo(x + offsetX, y);
    }
    shape.closePath();
    return shape;
  }

  const chevron = [
    [0.045, 0.16],
    [0.11, 0.16],
    [-0.015, 0],
    [0.11, -0.16],
    [0.045, -0.16],
    [-0.09, 0],
  ];
  const symbolShapes = east
    ? [polygon([[0, 0.18], [0.16, 0], [0, -0.18], [-0.16, 0]])]
    : [polygon(chevron, -0.105), polygon(chevron, 0.105)];
  const symbolGeometry = new THREE.ShapeGeometry(symbolShapes);

  // Das Symbol ist von der Bahn und aus beiden Seitengassen lesbar.
  const faceOffset = 0.282;
  for (let face = 0; face < 4; face += 1) {
    const angle = face * Math.PI / 2;
    const sign = addMesh(
      symbolGeometry,
      emblem,
      Math.sin(angle) * faceOffset,
      3.73,
      Math.cos(angle) * faceOffset,
      false,
    );
    sign.rotation.y = angle;
  }

  return lantern;
}
