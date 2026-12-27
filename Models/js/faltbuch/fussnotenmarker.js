// faltbuch-footnote-marker.js
import * as THREE from 'three';

/**
 * Fußnotenmarker für Level 8 „Faltbuch“.
 * Maße: 0,55 × 0,95 × 0,55 m. Ursprung: unten mittig.
 * Vorderseite: +Z. Variante a zeigt nach +X, Variante b nach ±X.
 */
export function createFaltbuchFootnoteMarker(variant = 'a') {
  const marker = new THREE.Group();
  marker.name = `Faltbuch-Fußnotenmarker-${variant === 'b' ? 'b' : 'a'}`;

  const stone = new THREE.MeshStandardMaterial({
    color: 0x343c40,
    roughness: 0.94,
  });
  const stoneCap = new THREE.MeshStandardMaterial({
    color: 0x535e61,
    roughness: 0.88,
  });
  const binding = new THREE.MeshStandardMaterial({
    color: 0x47362d,
    roughness: 0.82,
  });
  const brass = new THREE.MeshStandardMaterial({
    color: 0xa57943,
    roughness: 0.55,
    metalness: 0.35,
  });
  const paper = new THREE.MeshStandardMaterial({
    color: 0xffecc0,
    emissive: 0xffecc0,
    emissiveIntensity: 0.24,
    roughness: 0.92,
  });
  const fold = new THREE.MeshStandardMaterial({
    color: 0xc29a59,
    emissive: 0xc29a59,
    emissiveIntensity: 0.15,
    roughness: 0.90,
  });
  const ink = new THREE.MeshBasicMaterial({ color: 0x211a16 });
  const accent = new THREE.MeshBasicMaterial({ color: 0x795127 });

  function shapeFrom(points) {
    const shape = new THREE.Shape();
    shape.moveTo(...points[0]);
    for (let i = 1; i < points.length; i++) shape.lineTo(...points[i]);
    shape.closePath();
    return shape;
  }

  function addMesh(parent, geometry, material, name, castsShadow = false) {
    const mesh = new THREE.Mesh(geometry, material);
    mesh.name = name;
    mesh.castShadow = castsShadow;
    mesh.receiveShadow = true;
    parent.add(mesh);
    return mesh;
  }

  function addPlinth(width, chamfer, height, bottom, material, name) {
    const r = width / 2;
    const s = r - chamfer;
    const outline = shapeFrom([
      [-s, -r], [s, -r], [r, -s], [r, s],
      [s, r], [-s, r], [-r, s], [-r, -s],
    ]);
    const mesh = addMesh(
      marker,
      new THREE.ExtrudeGeometry(outline, { depth: height, bevelEnabled: false }),
      material,
      name,
      true,
    );
    mesh.rotation.x = -Math.PI / 2;
    mesh.position.y = bottom;
  }

  function addFaceShape(face, points, material, name, z = 0) {
    const mesh = addMesh(
      face,
      new THREE.ShapeGeometry(shapeFrom(points)),
      material,
      name,
    );
    mesh.position.z = z;
    return mesh;
  }

  function addArrow(face, y, direction, halfHeight) {
    const points = [
      [-0.168, -0.022], [0.041, -0.022], [0.041, -halfHeight],
      [0.168, 0], [0.041, halfHeight], [0.041, 0.022], [-0.168, 0.022],
    ].map(([x, dy]) => [x * direction, y + dy]);
    addFaceShape(face, points, ink, 'Wegpfeil', 0.003);
  }

  addPlinth(0.55, 0.044, 0.077, 0, stone, 'Sockel');
  addPlinth(0.46, 0.038, 0.053, 0.077, stoneCap, 'Sockelstufe');

  const post = addMesh(
    marker,
    new THREE.BoxGeometry(0.126, 0.466, 0.072),
    binding,
    'Pfosten',
    true,
  );
  post.position.y = 0.36;

  const collar = addMesh(
    marker,
    new THREE.BoxGeometry(0.16, 0.027, 0.106),
    brass,
    'Messingmanschette',
    true,
  );
  collar.position.y = 0.157;

  const boardY = 0.73;
  const boardDepth = 0.084;
  const boardOutline = shapeFrom([
    [-0.26, -0.22], [0.26, -0.22], [0.26, 0.143], [0.183, 0.22],
    [-0.183, 0.22], [-0.26, 0.143],
  ]);
  const board = addMesh(
    marker,
    new THREE.ExtrudeGeometry(boardOutline, {
      depth: boardDepth,
      bevelEnabled: false,
    }),
    binding,
    'Schildträger',
    true,
  );
  board.position.set(0, boardY, -boardDepth / 2);

  for (const side of [1, -1]) {
    const face = new THREE.Group();
    face.name = side === 1 ? 'Vorderseite' : 'Rückseite';
    face.position.set(0, boardY, side * (boardDepth / 2 + 0.002));
    if (side === -1) face.rotation.y = Math.PI;
    marker.add(face);

    addFaceShape(face, [
      [-0.236, -0.194], [0.236, -0.194], [0.236, 0.132],
      [0.175, 0.194], [-0.175, 0.194], [-0.236, 0.132],
    ], paper, 'Papierfläche');

    addFaceShape(face, [
      [0.175, 0.194], [0.175, 0.132], [0.236, 0.132],
    ], fold, 'Gefaltete Ecke', 0.002);

    const asterisk = [];
    for (let i = 0; i < 6; i++) {
      const arm = Math.PI / 2 + i * Math.PI / 3;
      for (const [angle, radius] of [
        [arm - 0.17, 0.027],
        [arm + 0.17, 0.027],
        [arm + Math.PI / 6, 0.011],
      ]) {
        asterisk.push([
          -0.15 + Math.cos(angle) * radius,
          0.131 + Math.sin(angle) * radius,
        ]);
      }
    }
    addFaceShape(face, asterisk, accent, 'Fußnotenstern', 0.003);
    addFaceShape(face, [
      [-0.108, 0.128], [0.126, 0.128],
      [0.126, 0.134], [-0.108, 0.134],
    ], accent, 'Fußnotenlinie', 0.003);

    // Pfeile auf der Rückseite spiegeln, damit ihre Weltrichtung gleich bleibt.
    if (variant === 'b') {
      addArrow(face, 0.029, side, 0.057);
      addArrow(face, -0.108, -side, 0.057);
    } else {
      addArrow(face, -0.041, side, 0.079);
    }
  }

  return marker;
}
