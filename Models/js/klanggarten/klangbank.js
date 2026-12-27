import * as THREE from 'three';

export function createKlanggartenSoundBench(variant = 'a') {
  const bench = new THREE.Group();
  bench.name = 'Klangbank';

  // Ursprung: Mitte der Standfläche. X = Länge, Y = Höhe, Z = Tiefe.
  // Außenmaß und massiver Deckungskörper sind in beiden Varianten gleich.
  const sandstone = new THREE.MeshStandardMaterial({
    color: 0xd6c3a2,
    roughness: 0.92,
  });
  const lightStone = new THREE.MeshStandardMaterial({
    color: 0xe5d5b9,
    roughness: 0.85,
  });
  const lavenderStone = new THREE.MeshStandardMaterial({
    color: 0x89838e,
    roughness: 0.9,
  });
  const recessStone = new THREE.MeshStandardMaterial({
    color: 0x746755,
    roughness: 0.96,
  });

  function addMesh(parent, geometry, material, x = 0, y = 0, z = 0) {
    const mesh = new THREE.Mesh(geometry, material);
    mesh.position.set(x, y, z);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    parent.add(mesh);
    return mesh;
  }

  function addCourse(width, bottom, top, depth, material) {
    addMesh(
      bench,
      new THREE.BoxGeometry(width, top - bottom, depth),
      material,
      0,
      (bottom + top) / 2,
    );
  }

  addCourse(5.94, 0, 0.16, 1.20, lavenderStone);
  addCourse(5.78, 0.16, 1.39, 1.06, sandstone);
  addCourse(5.90, 1.39, 1.43, 1.14, lavenderStone);
  addCourse(6.00, 1.43, 1.55, 1.20, lightStone);

  const face = new THREE.Group();
  face.position.set(0, 0.82, 0.53);

  const panelWidth = 5.36;
  const panelHeight = 0.66;
  const backingDepth = 0.008;
  const panelDepth = 0.036;
  const halfWidth = panelWidth / 2;
  const halfHeight = panelHeight / 2;

  const panel = new THREE.Shape();
  panel.moveTo(-halfWidth, -halfHeight);
  panel.lineTo(halfWidth, -halfHeight);
  panel.lineTo(halfWidth, halfHeight);
  panel.lineTo(-halfWidth, halfHeight);
  panel.closePath();

  const rows = [-0.17, 0, 0.17];
  const brassInlays = [];

  if (variant === 'b') {
    for (let row = 0; row < rows.length; row += 1) {
      const count = row === 1 ? 10 : 9;

      for (let column = 0; column < count; column += 1) {
        const x = (column - (count - 1) / 2) * 0.48;
        const y = rows[row];

        const bore = new THREE.Path();
        bore.absarc(x, y, 0.052, 0, Math.PI * 2, true);
        bore.closePath();
        panel.holes.push(bore);

        const inlay = new THREE.Shape();
        inlay.absarc(x, y, 0.046, 0, Math.PI * 2, false);
        inlay.closePath();
        brassInlays.push(inlay);
      }
    }
  } else {
    const halfLength = 2.37;
    const halfGrooveWidth = 0.017;
    const segments = 96;

    for (let row = 0; row < rows.length; row += 1) {
      const groove = new THREE.Path();
      const waveY = (t) =>
        rows[row] + 0.045 * Math.sin(6 * Math.PI * t + row * 0.65);

      for (let i = 0; i <= segments; i += 1) {
        const t = i / segments;
        const x = (2 * t - 1) * halfLength;
        const y = waveY(t) + halfGrooveWidth;
        if (i === 0) groove.moveTo(x, y);
        else groove.lineTo(x, y);
      }

      for (let i = segments; i >= 0; i -= 1) {
        const t = i / segments;
        groove.lineTo((2 * t - 1) * halfLength, waveY(t) - halfGrooveWidth);
      }

      groove.closePath();
      panel.holes.push(groove);
    }
  }

  // Die Aussparungen reichen bis zur dunkleren Steinrücklage.
  addMesh(
    face,
    new THREE.BoxGeometry(panelWidth, panelHeight, backingDepth),
    recessStone,
    0,
    0,
    backingDepth / 2,
  );
  addMesh(
    face,
    new THREE.ExtrudeGeometry(panel, {
      depth: panelDepth,
      bevelEnabled: false,
      curveSegments: 12,
    }),
    [lightStone, sandstone],
    0,
    0,
    backingDepth,
  );

  if (brassInlays.length > 0) {
    const brass = new THREE.MeshStandardMaterial({
      color: 0xb5904f,
      metalness: 0.72,
      roughness: 0.49,
    });
    const inlayDepth = 0.018;
    const inset = 0.002;

    addMesh(
      face,
      new THREE.ExtrudeGeometry(brassInlays, {
        depth: inlayDepth,
        bevelEnabled: false,
        curveSegments: 12,
      }),
      brass,
      0,
      0,
      backingDepth + panelDepth - inlayDepth - inset,
    );
  }

  const oppositeFace = face.clone();
  oppositeFace.position.z = -face.position.z;
  oppositeFace.rotation.y = Math.PI;
  bench.add(face, oppositeFace);

  return bench;
}