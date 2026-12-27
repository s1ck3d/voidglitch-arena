// pulsader-sound-core.js
import * as THREE from 'three';

export function createPulsaderSoundCore(variant = 'a') {
  const split = variant === 'b';
  const root = new THREE.Group();
  root.name = `Pulsader_Klangkern_${split ? 'b' : 'a'}`;

  // X × Y × Z: 3,2 × 2,6 × 2,8 m. Ursprung mittig an der Unterseite.
  // Die Aufhängung sitzt bei Y = 2,6; die Kartenhöhe setzt der Aufrufer.
  const graphite = new THREE.MeshStandardMaterial({
    color: 0x252830, metalness: 0.64, roughness: 0.38,
  });
  const edge = new THREE.MeshStandardMaterial({
    color: 0x4d525c, metalness: 0.72, roughness: 0.32,
  });
  const blackberry = new THREE.MeshStandardMaterial({
    color: 0x482442, metalness: 0.45, roughness: 0.4,
  });
  const dark = new THREE.MeshStandardMaterial({
    color: 0x151119, metalness: 0.25, roughness: 0.62,
  });
  const pulse = [0, 1, 2].map(() => new THREE.MeshStandardMaterial({
    color: 0xa8d83d, emissive: 0xa8ff27, emissiveIntensity: 1,
    metalness: 0.15, roughness: 0.34,
  }));

  function mesh(geometry, material, parent = root) {
    const object = new THREE.Mesh(geometry, material);
    object.castShadow = true;
    object.receiveShadow = true;
    parent.add(object);
    return object;
  }

  function box(w, h, d, x, y, z, material) {
    const object = mesh(new THREE.BoxGeometry(w, h, d), material);
    object.position.set(x, y, z);
    return object;
  }

  const outline = [
    [-0.76, -1], [0.76, -1], [1, -0.72], [1, 0.72],
    [0.76, 1], [-0.76, 1], [-1, 0.72], [-1, -0.72],
  ];

  // Geschlossene, achteckige Gehäusesegmente; Profil: [Y, halbe Breite, halbe Tiefe].
  function shell(profile, material) {
    const vertices = [];
    const indices = [];
    const sides = outline.length;
    for (const [y, rx, rz] of profile) {
      for (const [x, z] of outline) vertices.push(x * rx, y, z * rz);
    }
    for (let row = 0; row < profile.length - 1; row++) {
      const base = row * sides;
      for (let i = 0; i < sides; i++) {
        const a = base + i;
        const b = base + (i + 1) % sides;
        indices.push(a, a + sides, b + sides, a, b + sides, b);
      }
    }
    const last = (profile.length - 1) * sides;
    for (let i = 1; i < sides - 1; i++) {
      indices.push(0, i, i + 1, last, last + i + 1, last + i);
    }
    const indexed = new THREE.BufferGeometry();
    indexed.setAttribute('position', new THREE.Float32BufferAttribute(vertices, 3));
    indexed.setIndex(indices);
    const geometry = indexed.toNonIndexed();
    indexed.dispose();
    geometry.computeVertexNormals();
    return mesh(geometry, material);
  }

  const up = new THREE.Vector3(0, 1, 0);
  function strut(from, to, radius, material) {
    const start = new THREE.Vector3(...from);
    const end = new THREE.Vector3(...to);
    const direction = end.clone().sub(start);
    const part = mesh(
      new THREE.CylinderGeometry(radius, radius, direction.length(), 6),
      material,
    );
    part.position.copy(start).lerp(end, 0.5);
    part.quaternion.setFromUnitVectors(up, direction.normalize());
  }

  function ring(y, tilt = 0) {
    const pivot = new THREE.Group();
    pivot.position.y = y;
    pivot.rotation.z = tilt;
    root.add(pivot);
    return pivot;
  }

  function arc(parent, radius, tube, start, span, material, lift = 0) {
    const segments = Math.max(8, Math.ceil(48 * span / (2 * Math.PI)));
    const part = mesh(
      new THREE.TorusGeometry(radius, tube, 8, segments, span),
      material,
      parent,
    );
    part.rotation.set(-Math.PI / 2, 0, 0);
    part.rotateZ(start);
    part.position.y = lift;
    if (pulse.includes(material)) part.castShadow = false;
  }

  // Breite Montagekrone, darunter das nach unten offene Schallgehäuse.
  shell([[2.15, 1.60, 1.40], [2.22, 1.48, 1.28], [2.46, 0.85, 0.71]], graphite);
  shell([[2.10, 1.55, 1.36], [2.15, 1.60, 1.40]], edge);
  shell([[1.89, 1.55, 1.36], [2.10, 1.55, 1.36]], graphite);
  shell([[1.67, 1.15, 0.98], [1.89, 1.55, 1.36]], blackberry);
  shell([[1.54, 0.72, 0.62], [1.67, 1.15, 0.98]], dark);
  shell([[2.46, 0.85, 0.71], [2.52, 0.76, 0.65]], blackberry);

  for (const side of [-1, 1]) {
    box(0.31, 0.08, 1.13, side * 0.48, 2.56, 0, edge);
    for (const z of [-0.42, 0.42]) {
      const bolt = mesh(new THREE.CylinderGeometry(0.045, 0.045, 0.022, 6), dark);
      bolt.position.set(side * 0.48, 2.579, z);
    }

    // Aus der Ferne als Pegelanzeige lesbar; je eine auf Vorder- und Rückseite.
    box(1.36, 0.15, 0.018, 0, 1.99, side * 1.365, dark);
    for (let i = -4; i <= 4; i++) {
      const distance = Math.abs(i);
      const active = split ? distance >= 2 : distance <= 2;
      box(0.055, 0.105 - distance * 0.013, 0.014,
        i * 0.14, 1.99, side * 1.378,
        active ? pulse[Math.min(distance, 2)] : blackberry);
    }
  }

  // Unterer Schallauslass und freiliegender, facettierter Klangkern.
  shell([[0, 0.20, 0.17], [0.10, 0.32, 0.27], [0.22, 0.40, 0.33]], graphite);
  shell([[0.22, 0.40, 0.33], [0.30, 0.34, 0.28]], blackberry);
  shell([[0.30, 0.21, 0.18], [0.38, 0.27, 0.23]], pulse[2]);
  const crystal = mesh(new THREE.OctahedronGeometry(0.46), pulse[0]);
  crystal.position.y = 0.88;
  crystal.scale.set(0.92, 1.46, 0.92);
  crystal.castShadow = false;

  if (split) {
    // B: seitliche Doppelstreben, zwei gegeneinander geneigte Resonanzhörner.
    for (const side of [-1, 1]) {
      for (const z of [-0.29, 0.29]) {
        const shoulder = [side * 1.07, 1.73, z];
        const elbow = [side * 1.28, 1.20, z * 1.42];
        const foot = [side * 0.33, 0.22, z * 0.78];
        strut(shoulder, elbow, 0.105, edge);
        strut(elbow, foot, 0.091, blackberry);
      }
      const horn = ring(1.03 + side * 0.14, side * 0.19);
      const start = side > 0 ? -1.43 : Math.PI - 1.43;
      arc(horn, 0.95, 0.088, start, 2.86, graphite);
      arc(horn, 0.98, 0.024, start + 0.13, 2.60, pulse[side > 0 ? 1 : 2], 0.075);
      arc(horn, 0.78, 0.035, start + 0.30, 2.26, blackberry, -0.07);
    }
  } else {
    // A: Vierpunktkäfig mit drei vollständigen, nach unten engeren Ringen.
    for (const x of [-1, 1]) {
      for (const z of [-1, 1]) {
        const shoulder = [x * 0.96, 1.73, z * 0.76];
        const elbow = [x * 1.07, 1.30, z * 0.81];
        const foot = [x * 0.30, 0.24, z * 0.23];
        strut(shoulder, elbow, 0.082, edge);
        strut(elbow, foot, 0.069, blackberry);
      }
    }
    for (const [i, y, radius] of [[0, 1.16, 1.21], [1, 0.89, 0.96], [2, 0.62, 0.71]]) {
      const band = ring(y);
      arc(band, radius, 0.048, 0, 2 * Math.PI, graphite);
      for (let segment = 0; segment < 4; segment++) {
        arc(band, radius + 0.017, 0.017,
          segment * Math.PI / 2 + 0.18, 1.21, pulse[i], 0.043);
      }
    }
  }

  // t in Sekunden; absolute Zeit hält den Puls unabhängig von der Bildrate.
  root.userData.update = (t) => {
    const time = Number.isFinite(t) ? t : 0;
    const phase = time * 2 * Math.PI / (split ? 2.7 : 2.2);
    for (let i = 0; i < pulse.length; i++) {
      const wave = 0.5 + 0.5 * Math.cos(phase - i * 0.83);
      pulse[i].emissiveIntensity = 0.38 + 1.85 * wave ** 2;
    }
    crystal.scale.y = 1.46 + 0.07 * Math.cos(phase);
    crystal.rotation.y = 0.22 * Math.sin(phase * 0.5);
  };
  root.userData.update(0);

  return root;
}
