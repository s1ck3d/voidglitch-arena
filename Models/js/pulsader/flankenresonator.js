import * as THREE from 'three';

export function createPulsaderFlankResonator(variant = 'a') {
  const isB = variant === 'b';
  const root = new THREE.Group();
  root.name = `Pulsader-Flankenresonator-${isB ? 'b' : 'a'}`;

  // Meter, Y nach oben. Außenmaß: 2 × 3,5 × 1,2 m.
  // Der Ursprung liegt mittig auf der Standfläche.
  const assembly = new THREE.Group();
  assembly.scale.x = isB ? -1 : 1;
  root.add(assembly);

  const metal = (color, metalness, roughness) =>
    new THREE.MeshStandardMaterial({ color, metalness, roughness });

  const graphite = metal(0x25272e, 0.65, 0.37);
  const edge = metal(0x41434e, 0.72, 0.3);
  const recess = metal(0x14151a, 0.35, 0.64);
  const blackberry = metal(0x53203e, 0.48, 0.35);
  const lacquer = metal(0x743252, 0.42, 0.32);
  const lime = new THREE.MeshStandardMaterial({
    color: 0xb4ed49,
    emissive: 0x9bff28,
    emissiveIntensity: 0.55,
    roughness: 0.32,
  });

  function mesh(parent, geometry, material, x = 0, y = 0, z = 0) {
    const part = new THREE.Mesh(geometry, material);
    part.position.set(x, y, z);
    parent.add(part);
    return part;
  }

  function plate(parent, outline, z, depth, faceMaterial, sideMaterial = faceMaterial) {
    const shape = new THREE.Shape();
    shape.moveTo(...outline[0]);
    for (const point of outline.slice(1)) shape.lineTo(...point);
    shape.closePath();

    return mesh(
      parent,
      new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: false }),
      [faceMaterial, sideMaterial],
      0, 0, z,
    );
  }

  function box(parent, width, height, depth, x, y, z, material) {
    return mesh(parent, new THREE.BoxGeometry(width, height, depth), material, x, y, z);
  }

  box(assembly, 2, 0.12, 1.2, 0, 0.06, 0, recess);
  box(assembly, 1.96, 0.1, 1.16, 0, 0.17, 0, edge);
  box(assembly, 1.86, 0.085, 1.07, 0, 0.2625, 0, graphite);

  plate(assembly, [
    [-0.86, 0.18], [0.78, 0.18], [0.93, 0.45], [0.93, 2.94],
    [0.62, 3.29], [0.18, 3.5], [-0.58, 3.5], [-0.91, 3.18],
    [-0.94, 0.46],
  ], -0.445, 0.89, graphite, edge);

  const pulses = [];
  const slitCount = 7;
  const boltGeometry = new THREE.CylinderGeometry(0.037, 0.037, 0.018, 6);

  function buildFace(side) {
    const face = new THREE.Group();
    face.scale.z = side;
    assembly.add(face);

    plate(face, [
      [-0.75, 0.44], [0.54, 0.44], [0.78, 0.69], [0.78, 2.83],
      [0.46, 3.17], [0.06, 3.34], [-0.51, 3.34], [-0.75, 3.07],
    ], 0.442, 0.035, blackberry, recess);

    // Schräge Trennfuge zwischen Abdeckung und Resonanzschacht.
    plate(face, [
      [-0.68, 0.55], [-0.09, 0.55], [-0.09, 1.21], [-0.32, 1.57],
      [-0.32, 2.47], [-0.12, 2.82], [-0.12, 3.23], [-0.48, 3.23],
      [-0.68, 3.02],
    ], 0.475, 0.028, lacquer, blackberry);

    plate(face, [
      [0.025, 0.65], [0.51, 0.65], [0.70, 0.86], [0.70, 2.73],
      [0.40, 3.06], [0.08, 3.17], [0.08, 2.73], [-0.14, 2.40],
      [-0.14, 1.62], [0.025, 1.29],
    ], 0.475, 0.012, recess);

    for (let i = 0; i < slitCount; i += 1) {
      const y = 0.88 + i * 0.31;
      const inner = i === 0 || i === 6 ? 0.13 : i === 1 ? 0.04 : -0.055;
      const outer = i === 0 || i === 6 ? 0.56 : 0.68;

      plate(face, [
        [inner, y], [outer - 0.075, y], [outer, y + 0.07],
        [outer, y + 0.15], [inner + 0.045, y + 0.15], [inner, y + 0.10],
      ], 0.484, 0.089, side === 1 ? edge : graphite, graphite);

      const material = lime.clone();
      plate(face, [
        [inner + 0.055, y + 0.043], [outer - 0.115, y + 0.043],
        [outer - 0.077, y + 0.080], [inner + 0.055, y + 0.080],
      ], 0.572, 0.01, material);
      pulses.push({ material, index: i, delay: side === 1 ? 0 : 0.10 });
    }

    for (const [x, y] of [[-0.54, 0.71], [-0.55, 2.93], [0.47, 0.54], [0.49, 2.94]]) {
      const bolt = mesh(face, boltGeometry, edge, x, y, 0.507);
      bolt.rotation.x = Math.PI / 2;
    }
  }

  buildFace(1);
  buildFace(-1);

  // Absolute Zeit in Sekunden. Variante A pulsiert aufwärts, B abwärts.
  root.userData.update = (t) => {
    if (!Number.isFinite(t)) return;

    const cycle = t * 0.72;
    for (const { material, index, delay } of pulses) {
      const step = isB ? slitCount - 1 - index : index;
      const phase = cycle - step * 0.095 - delay;
      const crest = 0.5 + 0.5 * Math.cos(2 * Math.PI * phase);
      material.emissiveIntensity = 0.24 + 1.85 * crest ** 7;
    }
  };

  root.userData.update(0);
  return root;
}