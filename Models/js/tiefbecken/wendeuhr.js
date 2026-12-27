// tiefbecken-pace-clock.js
import * as THREE from 'three';

export function createTiefbeckenPaceClock(variant = 'a') {
  const clock = new THREE.Group();
  clock.name = 'Tiefbecken – Wendeuhr';

  // 4,2 × 4,5 × 0,8 m. Standfläche bei y = 0,
  // Rückseite bündig zur Hallenwand bei z = −0,4, Zifferblatt nach +Z.
  const material = (color, roughness, metalness = 0) =>
    new THREE.MeshStandardMaterial({ color, roughness, metalness });

  const petrol = material(0x17474c, 0.42);
  const darkPetrol = material(0x102e32, 0.45);
  const porcelain = material(0xf3ece2, 0.52);
  const terrazzo = material(0xb98280, 0.76);
  const trim = material(0xcfa7a0, 0.36, 0.2);
  const ink = material(0x173237, 0.65);
  const handMaterial = material(0x963f47, 0.42);

  function mesh(geometry, finish, x, y, z, structural = false) {
    const part = new THREE.Mesh(geometry, finish);
    part.position.set(x, y, z);
    part.castShadow = structural;
    part.receiveShadow = structural;
    clock.add(part);
    return part;
  }

  function box(width, height, depth, x, y, z, finish, structural = false) {
    return mesh(
      new THREE.BoxGeometry(width, height, depth),
      finish, x, y, z, structural,
    );
  }

  function casing(width, bottom, top, front, finish) {
    const back = -0.4;
    return box(
      width, top - bottom, front - back,
      0, (bottom + top) / 2, (back + front) / 2, finish, true,
    );
  }

  casing(4.2, 0, 0.18, 0.4, darkPetrol);
  casing(4.02, 0.18, 0.35, 0.34, terrazzo);
  casing(3.84, 0.35, 0.49, 0.28, trim);
  casing(3.68, 0.49, 4.08, 0.17, petrol);
  casing(3.28, 4.08, 4.22, 0.15, darkPetrol);
  casing(2.8, 4.22, 4.36, 0.13, petrol);
  casing(2.24, 4.36, 4.5, 0.11, trim);

  for (const side of [-1, 1]) {
    box(0.065, 2.88, 0.034, side * 1.64, 2.36, 0.181, trim);
    box(0.035, 2.56, 0.024, side * 1.75, 2.36, 0.177, trim);
  }
  box(1.48, 0.048, 0.034, 0, 0.88, 0.181, trim);
  box(1.08, 0.034, 0.034, 0, 0.76, 0.181, trim);

  const dialY = 2.55;

  function disc(radius, back, front, finish, structural = false) {
    const part = mesh(
      new THREE.CylinderGeometry(radius, radius, front - back, 96),
      finish, 0, dialY, (back + front) / 2, structural,
    );
    part.rotation.x = Math.PI / 2;
    return part;
  }

  disc(1.51, 0.16, 0.27, darkPetrol, true);
  disc(1.44, 0.26, 0.304, trim, true);
  disc(1.375, 0.295, 0.33, porcelain, true);

  function tick(angle, radius, width, length) {
    const mark = box(
      width, length, 0.006,
      Math.sin(angle) * radius,
      dialY + Math.cos(angle) * radius,
      0.332, ink,
    );
    mark.rotation.z = -angle;
  }

  if (String(variant).toLowerCase() === 'b') {
    // B: 60 Teilstriche, jede fünfte Markierung ist länger.
    for (let i = 0; i < 60; i++) {
      const major = i % 5 === 0;
      const length = major ? 0.22 : 0.09;
      tick(i * Math.PI / 30, 1.29 - length / 2, major ? 0.048 : 0.019, length);
    }
  } else {
    // A: aufrechte Schwimmbadskala mit Ziffern von 5 bis 60.
    const digits = [
      'abcdef', 'bc', 'abdeg', 'abcdg', 'bcfg',
      'acdfg', 'acdefg', 'abc', 'abcdefg', 'abcdfg',
    ];
    const segments = {
      a: [0, 0.085, 0.076, 0.016],
      b: [0.047, 0.044, 0.016, 0.064],
      c: [0.047, -0.044, 0.016, 0.064],
      d: [0, -0.085, 0.076, 0.016],
      e: [-0.047, -0.044, 0.016, 0.064],
      f: [-0.047, 0.044, 0.016, 0.064],
      g: [0, 0, 0.076, 0.016],
    };

    for (let i = 0; i < 12; i++) {
      const angle = i * Math.PI / 6;
      const label = String(i === 0 ? 60 : i * 5);
      const x = Math.sin(angle) * 1.12;
      const y = dialY + Math.cos(angle) * 1.12;
      tick(angle, 1.29, 0.027, 0.065);

      for (let j = 0; j < label.length; j++) {
        const digitX = x + (j - (label.length - 1) / 2) * 0.128;
        for (const segment of digits[Number(label[j])]) {
          const [dx, dy, width, height] = segments[segment];
          box(width, height, 0.006, digitX + dx, y + dy, 0.332, ink);
        }
      }
    }
  }

  // Der feststehende Zeiger gehört zur Kulisse, nicht zur Matchzeit.
  const pointer = new THREE.Shape();
  pointer.moveTo(-0.055, -0.24);
  pointer.lineTo(0.055, -0.24);
  pointer.lineTo(0.033, 0.79);
  pointer.lineTo(0, 1.01);
  pointer.lineTo(-0.033, 0.79);
  pointer.closePath();

  const hand = mesh(
    new THREE.ExtrudeGeometry(pointer, { depth: 0.025, bevelEnabled: false }),
    handMaterial, 0, dialY, 0.345,
  );
  hand.rotation.z = -Math.PI * 0.71;
  disc(0.093, 0.364, 0.4, darkPetrol);

  return clock;
}
