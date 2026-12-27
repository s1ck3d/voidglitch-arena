import * as THREE from 'three';

const WIDTH = 4.80;
const HEIGHT = 2.80;
const DEPTH = 0.55;
const BACK = 0.12;
const NOTCH_COUNT = 40;
const STEPS_PER_NOTCH = 12;
const NOTCH_DEPTH = 0.028;

// Profilpunkt: Radiusfaktor, Tiefe, Kerbentiefe als Anteil, Material bis zum nächsten Punkt.
// Materialien: 0 = dunkle Bronze, 1 = polierte Kante, 2 = Patina.
const OUTER_PROFILE = [
  [0.970, BACK, 0, 2],
  [0.991, 0.147, 0, 1],
  [1.000, 0.183],
  [1.000, 0.483],
  [0.993, 0.519, 0, 1],
  [0.977, 0.542, 0, 1],
  [0.958, DEPTH],
];

const GROOVED_FACE = [
  [0.937, DEPTH, 0, 1],
  [0.929, 0.537, 0, 2],
  [0.917, 0.537, 0, 1],
  [0.909, DEPTH],
  [0.866, DEPTH, 0, 1],
  [0.858, 0.534, 0, 2],
  [0.844, 0.534, 0, 1],
  [0.836, DEPTH],
  [0.792, DEPTH, 0, 1],
  [0.784, 0.537, 0, 2],
  [0.772, 0.537, 0, 1],
  [0.764, DEPTH],
];

const NOTCHED_FACE = [
  [0.940, DEPTH],
  [0.919, DEPTH, 0.5],
  [0.897, DEPTH, 1],
  [0.766, DEPTH, 1],
  [0.744, DEPTH, 0.5],
  [0.724, DEPTH],
];

const INNER_PROFILE = [
  [0.713, DEPTH, 0, 1],
  [0.695, 0.536, 0, 1],
  [0.681, 0.509],
  [0.675, 0.474],
  [0.675, 0.181, 0, 2],
  [0.686, 0.147, 0, 2],
  [0.707, BACK, 0, 2],
];

function notchWeight(step) {
  const phase = step % STEPS_PER_NOTCH;
  const distance = Math.min(phase, STEPS_PER_NOTCH - phase);
  const t = THREE.MathUtils.clamp((distance - 1) / 3, 0, 1);
  return 1 - t * t * (3 - 2 * t);
}

function createRingGeometry(notched) {
  const profile = [
    ...OUTER_PROFILE,
    ...(notched ? NOTCHED_FACE : GROOVED_FACE),
    ...INNER_PROFILE,
  ];
  const segments = notched ? NOTCH_COUNT * STEPS_PER_NOTCH : 160;
  const rx = WIDTH / 2;
  const ry = HEIGHT / 2;
  const positions = [];
  const indices = [];
  const geometry = new THREE.BufferGeometry();
  const angles = Array.from({ length: segments }, (_, step) => {
    const angle = (step / segments) * Math.PI * 2;
    return [
      Math.cos(angle),
      Math.sin(angle),
      notched ? notchWeight(step) * NOTCH_DEPTH : 0,
    ];
  });

  function appendLoop([radius, depth, notch = 0]) {
    for (const [cos, sin, recess] of angles) {
      positions.push(rx * radius * cos, ry + ry * radius * sin, depth - notch * recess);
    }
  }

  for (let strip = 0; strip < profile.length; strip += 1) {
    const current = profile[strip];
    const next = profile[(strip + 1) % profile.length];
    const materialIndex = current[3] ?? 0;
    const vertexStart = positions.length / 3;
    const indexStart = indices.length;

    // Getrennte Streifen halten die Profilkanten scharf; der Umfang bleibt glatt.
    appendLoop(current);
    appendLoop(next);

    for (let step = 0; step < segments; step += 1) {
      const a = vertexStart + step;
      const b = vertexStart + ((step + 1) % segments);
      const c = b + segments;
      const d = a + segments;
      indices.push(a, b, c, a, c, d);
    }

    const count = indices.length - indexStart;
    const previousGroup = geometry.groups[geometry.groups.length - 1];
    if (previousGroup?.materialIndex === materialIndex) {
      previousGroup.count += count;
    } else {
      geometry.addGroup(indexStart, count, materialIndex);
    }
  }

  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  geometry.computeBoundingBox();
  geometry.computeBoundingSphere();
  return geometry;
}

/**
 * Südlandmarke mit Unterkante bei lokal y = 0, Wandfläche bei z = 0
 * und Sichtseite in Richtung +Z. Für die Südwand um Y um π drehen
 * und die Gruppe 2,80 m über der Lauffläche platzieren.
 */
export function createKlanggartenBronzeRing(variant = 'a') {
  const notched = variant === 'b' || variant === 'B';
  const group = new THREE.Group();
  group.name = 'Klanggarten – Bronzering';

  const bronze = new THREE.MeshStandardMaterial({
    color: 0x674333,
    metalness: 0.65,
    roughness: 0.46,
  });
  const polishedBronze = new THREE.MeshStandardMaterial({
    color: 0x916647,
    metalness: 0.72,
    roughness: 0.34,
  });
  const patina = new THREE.MeshStandardMaterial({
    color: 0x382e28,
    metalness: 0.48,
    roughness: 0.69,
  });

  const ring = new THREE.Mesh(
    createRingGeometry(notched),
    [bronze, polishedBronze, patina],
  );
  ring.name = notched ? 'Bronzering – radiale Kerben' : 'Bronzering – konzentrische Rillen';
  ring.castShadow = true;
  ring.receiveShadow = true;
  group.add(ring);

  const mountDepth = BACK + 0.025;
  const mountGeometry = new THREE.BoxGeometry(0.28, 0.18, mountDepth);
  for (const x of [-1.46, 1.46]) {
    for (const y of [-0.72, 0.72]) {
      const mount = new THREE.Mesh(mountGeometry, patina);
      mount.name = 'Wandhalterung';
      mount.position.set(x, HEIGHT / 2 + y, mountDepth / 2);
      mount.castShadow = true;
      mount.receiveShadow = true;
      group.add(mount);
    }
  }

  return group;
}
