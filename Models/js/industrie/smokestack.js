import * as THREE from 'three';

export function createSmokestack(variant = 'a') {
  const group = new THREE.Group();
  group.name = 'Glutwerk 04 – Abgaskamin';

  const sides = 12;
  const steel = new THREE.MeshStandardMaterial({
    color: '#798892', metalness: 0.65, roughness: 0.52,
  });
  const concrete = new THREE.MeshStandardMaterial({
    color: '#798892', roughness: 0.96,
  });
  const petrol = new THREE.MeshStandardMaterial({
    color: '#1F6A72', metalness: 0.45, roughness: 0.64,
  });
  const ink = new THREE.MeshStandardMaterial({
    color: '#07141A', metalness: 0.35, roughness: 0.8, side: THREE.DoubleSide,
  });
  const coral = new THREE.MeshStandardMaterial({
    color: '#FF6A3D', roughness: 0.64,
  });
  const ember = new THREE.MeshStandardMaterial({
    color: '#FFB36B', emissive: '#FF6A3D', emissiveIntensity: 0.7,
  });
  const steam = new THREE.MeshStandardMaterial({
    color: '#F3EFE2', transparent: true, opacity: 0.24,
    depthWrite: false, roughness: 1,
  });

  const box = new THREE.BoxGeometry(1, 1, 1);
  const cylinder = new THREE.CylinderGeometry(1, 1, 1, sides);
  const batches = new Map();
  const pose = new THREE.Object3D();
  const up = new THREE.Vector3(0, 1, 0);
  const delta = new THREE.Vector3();
  const rotation = new THREE.Quaternion();
  const pipeRotation = new THREE.Quaternion().setFromAxisAngle(
    new THREE.Vector3(0, 0, 1), -Math.PI / 2,
  );

  function part(geometry, material, x, y, z, sx, sy, sz, orientation) {
    let byMaterial = batches.get(geometry);
    if (!byMaterial) batches.set(geometry, byMaterial = new Map());
    let matrices = byMaterial.get(material);
    if (!matrices) byMaterial.set(material, matrices = []);

    pose.position.set(x, y, z);
    pose.scale.set(sx, sy, sz);
    if (orientation) pose.quaternion.copy(orientation);
    else pose.quaternion.identity();
    pose.updateMatrix();
    matrices.push(pose.matrix.clone());
  }

  function ring(material, y, radius, height) {
    part(cylinder, material, 0, y, 0, radius, height, radius);
  }

  function beam(material, a, b, width) {
    delta.subVectors(b, a);
    const length = delta.length();
    rotation.setFromUnitVectors(up, delta.multiplyScalar(1 / length));
    part(box, material, (a.x + b.x) / 2, (a.y + b.y) / 2, (a.z + b.z) / 2,
      width, length, width, rotation);
  }

  function shell(material, bottom, top, rBottom, rTop) {
    const mesh = new THREE.Mesh(
      new THREE.CylinderGeometry(rTop, rBottom, top - bottom, sides, 1, true),
      material,
    );
    mesh.position.y = (bottom + top) / 2;
    mesh.castShadow = mesh.receiveShadow = true;
    group.add(mesh);
  }

  const shaftBottom = 1.18;
  const shaftTop = 13.66;
  const radiusAt = (y) => THREE.MathUtils.lerp(
    1.36, 0.90, (y - shaftBottom) / (shaftTop - shaftBottom),
  );

  ring(concrete, 0.59, 1.46, 1.18);
  ring(ink, 0.10, 1.50, 0.20);
  ring(steel, 0.47, 1.50, 0.12);
  ring(steel, 1.13, 1.49, 0.16);

  for (const [lo, hi, material] of [
    [shaftBottom, 6.64, steel],
    [6.64, 6.88, coral],
    [6.88, 7.01, steel],
    [7.01, 7.25, coral],
    [7.25, 13.25, steel],
    [13.25, 13.50, coral],
    [13.50, shaftTop, steel],
  ]) {
    shell(material, lo, hi, radiusAt(lo), radiusAt(hi));
  }
  for (const y of [1.47, 2.80, 5.15, 10.45, 12.65]) {
    ring(petrol, y, radiusAt(y) + 0.065, 0.10);
  }

  // Wartungsbühne: umlaufender Boden, zwei Geländerholme und sechs Streben.
  const deckY = 8.0;
  const railRadius = 1.72;
  const railPoint = (i, y, r = railRadius) => {
    const angle = i * Math.PI * 2 / sides;
    return new THREE.Vector3(Math.sin(angle) * r, y, Math.cos(angle) * r);
  };
  ring(ink, deckY - 0.09, 1.82, 0.18);
  ring(petrol, deckY - 0.025, 1.83, 0.05);
  for (let i = 0; i < sides; i++) {
    const p = railPoint(i, deckY);
    part(box, steel, p.x, deckY + 0.49, p.z, 0.065, 0.98, 0.065);
    for (const height of [0.44, 0.96]) {
      beam(height > 0.5 ? petrol : steel,
        railPoint(i, deckY + height), railPoint(i + 1, deckY + height), 0.055);
    }
    if (i % 2 === 0) {
      beam(steel, railPoint(i, deckY - 0.64, radiusAt(deckY - 0.64) - 0.04),
        railPoint(i, deckY - 0.13, railRadius - 0.04), 0.095);
    }
  }

  // Seitlicher Rohrstutzen mit Flansch und zurückgesetzter dunkler Stirn.
  part(cylinder, petrol, 1.67, 0.76, 0, 0.28, 0.90, 0.28, pipeRotation);
  part(cylinder, steel, 2.09, 0.76, 0, 0.36, 0.13, 0.36, pipeRotation);
  part(cylinder, ink, 2.154, 0.76, 0, 0.235, 0.008, 0.235, pipeRotation);
  for (let i = 0; i < 6; i++) {
    const a = i * Math.PI / 3;
    part(cylinder, ink, 2.17, 0.76 + Math.cos(a) * 0.30, Math.sin(a) * 0.30,
      0.027, 0.025, 0.027, pipeRotation);
  }

  if (variant === 'b') {
    part(box, ink, 0, 0.86, 1.47, 0.73, 0.72, 0.18);
    part(box, petrol, 0, 0.86, 1.575, 0.60, 0.58, 0.065);
    part(box, steel, 0, 1.245, 1.55, 0.89, 0.10, 0.42);
    part(box, coral, 0, 1.245, 1.765, 0.89, 0.075, 0.022);
    part(box, steel, 0.18, 0.86, 1.64, 0.052, 0.20, 0.07);
    for (const y of [0.68, 1.04]) {
      part(cylinder, steel, -0.266, y, 1.625, 0.035, 0.12, 0.035);
    }
  }

  // Offene Mündung mit tieferliegendem Boden und statischen Glutpunkten.
  shell(ink, shaftTop, 13.75, 0.90, 0.95);
  shell(ink, 13.75, 13.94, 0.95, 0.95);
  shell(ink, 13.94, 14.00, 0.95, 0.77);
  shell(ink, 13.49, 14.00, 0.77, 0.77);
  ring(ink, 13.49, 0.78, 0.08);
  for (const [x, y, z, size] of [
    [-0.34, 13.70, 0.22, 0.055],
    [0.27, 13.82, -0.14, 0.042],
    [0.39, 13.64, 0.29, 0.032],
    [-0.07, 13.60, -0.35, 0.038],
  ]) {
    part(box, ember, x, y, z, size, size * 0.65, size);
  }

  const puff = new THREE.CylinderGeometry(0.52, 1, 1, 6);
  for (const [x, y, z, radius, height, tilt] of [
    [-0.16, 13.99, -0.07, 0.18, 0.31, 0.25],
    [-0.29, 14.26, -0.09, 0.14, 0.22, 0.49],
  ]) {
    const mesh = new THREE.Mesh(puff, steam);
    mesh.position.set(x, y, z);
    mesh.scale.set(radius, height, radius);
    mesh.rotation.z = tilt;
    group.add(mesh);
  }

  for (const [geometry, byMaterial] of batches) {
    for (const [material, matrices] of byMaterial) {
      const mesh = new THREE.InstancedMesh(geometry, material, matrices.length);
      matrices.forEach((matrix, i) => mesh.setMatrixAt(i, matrix));
      mesh.instanceMatrix.needsUpdate = true;
      mesh.computeBoundingSphere();
      mesh.castShadow = material !== ember;
      mesh.receiveShadow = material !== ember;
      group.add(mesh);
    }
  }

  return group;
}
