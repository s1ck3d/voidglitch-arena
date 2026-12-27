import * as THREE from 'three';

export function createKarussellkrone(variant = 'a') {
  const TAU = Math.PI * 2;
  const root = new THREE.Group();
  root.name = 'Karussellkrone';

  // Lokaler Fuß bei y = 0. Auf dem Karussellkern bei y = 3,2 platzieren.
  // Die gesamte Krone ist Dekoration und gehört nicht in die Kollisionsgeometrie.
  root.userData.decorative = true;
  root.userData.collidable = false;

  const rotor = new THREE.Group();
  rotor.name = 'Kronenrotor';
  root.add(rotor);

  const alternate = variant === 'b';
  const material = (color, roughness = 0.6, metalness = 0) =>
    new THREE.MeshStandardMaterial({ color, roughness, metalness });

  const gold = material(0xe6b553, 0.36, 0.48);
  const dark = material(alternate ? 0x203b40 : 0x3c1c29);
  const lacquer = material(alternate ? 0x216c73 : 0xa53441, 0.4);
  const ivory = material(0xffe9bb);
  const wood = material(0x77503b);
  const hoof = material(0x332629);
  const eye = material(0x1d1519, 0.32);
  const coats = [ivory, material(0xbb7143), material(0x69516d), material(0xd8b881)];
  const manes = [material(0x805139), hoof, ivory, material(0x503234)];
  const bulbs = new THREE.MeshStandardMaterial({
    color: 0xffedb2,
    emissive: 0xffbc57,
    emissiveIntensity: 0.85,
    roughness: 0.42,
  });

  const sphere = new THREE.SphereGeometry(1, 16, 12);
  const unitRod = new THREE.CylinderGeometry(1, 1, 1, 12);
  const up = new THREE.Vector3(0, 1, 0);

  function mesh(parent, geometry, surface, x = 0, y = 0, z = 0) {
    const object = new THREE.Mesh(geometry, surface);
    object.position.set(x, y, z);
    parent.add(object);
    return object;
  }

  function cylinder(parent, top, bottom, height, y, surface, segments = 96) {
    return mesh(parent, new THREE.CylinderGeometry(top, bottom, height, segments), surface, 0, y);
  }

  function ring(parent, radius, tube, y, surface) {
    const object = mesh(parent, new THREE.TorusGeometry(radius, tube, 8, 96), surface, 0, y);
    object.rotation.x = Math.PI / 2;
    return object;
  }

  function oval(parent, surface, x, y, z, sx, sy, sz, tilt = 0) {
    const object = mesh(parent, sphere, surface, x, y, z);
    object.scale.set(sx, sy, sz);
    object.rotation.z = tilt;
    return object;
  }

  function rod(parent, surface, start, end, radius) {
    const a = new THREE.Vector3(...start);
    const b = new THREE.Vector3(...end);
    const axis = new THREE.Vector3().subVectors(b, a);
    const object = mesh(parent, unitRod, surface);
    object.position.copy(a).addScaledVector(axis, 0.5);
    object.quaternion.setFromUnitVectors(up, axis.clone().normalize());
    object.scale.set(radius, axis.length(), radius);
    return object;
  }

  // Fester Sockel, darüber Drehscheibe und zentraler Schaft.
  cylinder(root, 6.88, 6.88, 0.26, 0.13, dark);
  ring(root, 6.90, 0.10, 0.16, gold);
  cylinder(rotor, 6.76, 6.82, 0.16, 0.34, lacquer);
  cylinder(rotor, 6.69, 6.69, 0.05, 0.445, wood);
  ring(rotor, 6.73, 0.045, 0.43, gold);
  cylinder(rotor, 0.65, 0.84, 3.60, 2.25, dark, 32);
  for (const y of [0.62, 1.22, 3.62, 3.94]) {
    ring(rotor, 0.86 - (y - 0.45) * 0.05, 0.055, y, gold);
  }

  // Geschlossene Dachunterseite und gestreifte, geschwungene Dachhaut.
  cylinder(rotor, 6.94, 6.84, 0.26, 4.14, lacquer);
  ring(rotor, 6.81, 0.055, 4.02, gold);
  ring(rotor, 6.92, 0.08, 4.26, gold);
  const profile = [
    [7.00, 4.26],
    [6.88, 4.39],
    [6.45, 4.51],
    [5.62, 4.66],
    [4.54, 4.91],
    [3.44, 5.26],
    [2.30, 5.66],
    [1.22, 5.98],
    [0.52, 6.11],
    [0.00, 6.13],
  ].map(([radius, y]) => new THREE.Vector2(radius, y));
  const sectorCount = 16;
  const sectorAngle = TAU / sectorCount;
  const roofSector = new THREE.LatheGeometry(profile, 6, 0, sectorAngle);

  for (let i = 0; i < sectorCount; i += 1) {
    const panel = mesh(rotor, roofSector, i % 2 === 0 ? lacquer : ivory);
    panel.rotation.y = i * sectorAngle;
    panel.castShadow = true;
  }

  for (let i = 0; i < 48; i += 1) {
    const angle = TAU * i / 48;
    oval(rotor, bulbs, 6.86 * Math.cos(angle), 4.12, 6.86 * Math.sin(angle), 0.075, 0.075, 0.075);
  }

  // Vergoldeter Kronenabschluss; Oberkante bei lokal y = 6,8.
  cylinder(rotor, 0.44, 0.52, 0.14, 6.16, gold, 48);
  ring(rotor, 0.42, 0.048, 6.24, gold);
  for (let i = 0; i < 6; i += 1) {
    const angle = TAU * i / 6;
    const x = Math.cos(angle);
    const z = Math.sin(angle);
    rod(rotor, gold, [0.39 * x, 6.21, 0.39 * z], [0.51 * x, 6.60, 0.51 * z], 0.05);
    oval(rotor, gold, 0.51 * x, 6.62, 0.51 * z, 0.073, 0.073, 0.073);
  }
  rod(rotor, gold, [0, 6.20, 0], [0, 6.70, 0], 0.065);
  oval(rotor, gold, 0, 6.725, 0, 0.075, 0.075, 0.075);

  function addHorse(parent, index) {
    const horse = new THREE.Group();
    horse.name = `Karussellpferd_${index + 1}`;
    horse.position.y = 1.90 + (index % 2 === 0 ? 0.20 : -0.18);
    parent.add(horse);

    const coat = coats[index % coats.length];
    const mane = manes[index % manes.length];
    oval(horse, coat, -0.05, 0, 0, 0.79, 0.32, 0.27);
    oval(horse, coat, 0.45, 0.04, 0, 0.33, 0.34, 0.26);
    oval(horse, coat, 0.59, 0.34, 0, 0.49, 0.20, 0.19, 1.15);
    oval(horse, mane, 0.50, 0.45, 0, 0.37, 0.075, 0.17, 1.14);
    oval(horse, coat, 0.83, 0.68, 0, 0.32, 0.18, 0.16, -0.24);
    oval(horse, coat, 1.05, 0.58, 0, 0.17, 0.115, 0.135, -0.24);
    oval(horse, ivory, 1.15, 0.56, 0, 0.095, 0.085, 0.105);
    oval(horse, mane, 0.82, 0.82, 0, 0.16, 0.055, 0.15, -0.32);

    for (const side of [-1, 1]) {
      oval(horse, coat, 0.69, 0.86, side * 0.09, 0.062, 0.156, 0.062, 0.15);
      oval(horse, eye, 0.91, 0.72, side * 0.145, 0.035, 0.030, 0.018);
      oval(horse, gold, 0.95, 0.57, side * 0.137, 0.025, 0.107, 0.025, 0.30);
    }

    const legs = [
      [[0.46, -0.16, 0.16], [0.79, -0.42, 0.17], [0.70, -0.66, 0.17]],
      [[0.40, -0.16, -0.16], [0.55, -0.51, -0.17], [0.94, -0.59, -0.17]],
      [[-0.54, -0.15, 0.17], [-0.76, -0.48, 0.18], [-1.00, -0.67, 0.18]],
      [[-0.55, -0.14, -0.17], [-0.43, -0.52, -0.18], [-0.69, -0.77, -0.18]],
    ];
    for (const [hip, knee, foot] of legs) {
      rod(horse, coat, hip, knee, 0.097);
      oval(horse, coat, ...knee, 0.091, 0.091, 0.091);
      rod(horse, coat, knee, foot, 0.065);
      oval(horse, hoof, ...foot, 0.115, 0.082, 0.090, -0.15);
    }

    const tail = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-0.67, 0.11, 0),
      new THREE.Vector3(-0.99, 0.03, 0.04),
      new THREE.Vector3(-1.22, -0.25, 0.09),
      new THREE.Vector3(-1.39, -0.39, 0.14),
    ]);
    mesh(horse, new THREE.TubeGeometry(tail, 12, 0.071, 8, false), mane);
    oval(horse, gold, -0.15, 0.22, 0, 0.39, 0.13, 0.30);
    oval(horse, lacquer, -0.17, 0.29, 0, 0.33, 0.12, 0.26);
  }

  for (let i = 0; i < 8; i += 1) {
    const angle = TAU * i / 8;
    const mount = new THREE.Group();
    mount.position.set(4.75 * Math.cos(angle), 0, 4.75 * Math.sin(angle));
    mount.rotation.y = Math.PI / 2 - angle;
    rotor.add(mount);

    rod(mount, gold, [-0.14, 0.47, 0], [-0.14, 4.06, 0], 0.055);
    oval(mount, gold, -0.14, 0.53, 0, 0.11, 0.07, 0.11);
    oval(mount, gold, -0.14, 4.00, 0, 0.11, 0.07, 0.11);
    addHorse(mount, i);
  }

  // Pro Instanz mit einem THREE.AnimationMixer für root abspielen.
  // Der Clip läuft mit der Standardaktion von Three.js in Endlosschleife.
  const duration = 48;
  root.animations.push(new THREE.AnimationClip('Kronenkarussell_Umlauf', duration, [
    new THREE.NumberKeyframeTrack('Kronenrotor.rotation[y]', [0, duration], [0, TAU]),
  ]));

  return root;
}
