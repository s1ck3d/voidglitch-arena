import * as THREE from 'three';

export function createRuecklaufBlickblende(variant = 'a') {
  const isEast = variant === 'b';
  const accent = isEast ? 0xffbd38 : 0x3562ff;

  // Lokaler Ursprung: Mitte der Grundfläche. Y = 0 liegt auf dem Hallenboden.
  // Je eine Instanz zwischen den beiden Ausgängen der jeweiligen Startbucht.
  const group = new THREE.Group();
  group.name = 'blickblende';

  const base = new THREE.MeshStandardMaterial({
    color: 0x30383e,
    roughness: 0.88,
    metalness: 0.12,
  });
  const frame = new THREE.MeshStandardMaterial({
    color: 0x48545c,
    roughness: 0.62,
    metalness: 0.38,
  });
  const panel = new THREE.MeshStandardMaterial({
    color: 0x75818a,
    roughness: 0.8,
    metalness: 0.14,
  });
  const inset = new THREE.MeshStandardMaterial({
    color: 0x242e35,
    roughness: 0.82,
    metalness: 0.1,
  });
  const team = new THREE.MeshStandardMaterial({
    color: accent,
    roughness: 0.64,
    metalness: 0.08,
  });

  function box(name, width, height, depth, x, y, z, material) {
    const mesh = new THREE.Mesh(
      new THREE.BoxGeometry(width, height, depth),
      material,
    );
    mesh.name = name;
    mesh.position.set(x, y, z);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    group.add(mesh);
  }

  // Sockel und Abschluss setzen das Außenmaß: 3 × 3 × 16 m.
  box('sockel', 3, 0.22, 16, 0, 0.11, 0, base);
  box('abschluss', 3, 0.14, 16, 0, 2.93, 0, frame);

  // Durchgehender, blickdichter Kern hinter allen Paneelfugen.
  box('sichtschutzkern', 2.76, 2.64, 15.76, 0, 1.54, 0, base);

  for (const end of [-1, 1]) {
    box('stirnkappe', 2.88, 2.64, 0.12, 0, 1.54, end * 7.94, frame);
  }

  const emblem = new THREE.Shape();
  if (isEast) {
    emblem.moveTo(0, 0.21);
    emblem.lineTo(-0.23, -0.19);
    emblem.lineTo(0.23, -0.19);
  } else {
    emblem.moveTo(0, 0.24);
    emblem.lineTo(-0.24, 0);
    emblem.lineTo(0, -0.24);
    emblem.lineTo(0.24, 0);
  }
  emblem.closePath();
  const emblemGeometry = new THREE.ShapeGeometry(emblem);

  for (const face of [-1, 1]) {
    for (let bay = 0; bay < 5; bay += 1) {
      const z = (bay - 2) * 3.12;
      box('blechpaneel', 0.06, 2.4, 3.04, face * 1.4, 1.53, z, panel);
      box('stossleiste', 0.055, 0.18, 3.04, face * 1.45, 0.55, z, frame);
      box('farbstreifen', 0.035, 0.09, 3.04, face * 1.443, 2.49, z, team);
    }

    for (let joint = 0; joint < 6; joint += 1) {
      const z = (joint - 2.5) * 3.12;
      box('paneelprofil', 0.08, 2.58, 0.08, face * 1.42, 1.54, z, frame);
    }

    box('schildtraeger', 0.055, 0.68, 0.78, face * 1.45, 1.77, 0, inset);
    const badge = new THREE.Mesh(emblemGeometry, team);
    badge.name = isEast ? 'safran-dreieck' : 'saphir-raute';
    badge.position.set(face * 1.479, 1.77, 0);
    badge.rotation.y = face * Math.PI / 2;
    group.add(badge);
  }

  return group;
}