// lichtspiel-salon-fan.js
import * as THREE from 'three';

export function createLichtspielSalonFan(variant = 'a') {
  const fan = new THREE.Group();
  fan.name = 'Lichtspiel – Salonfächer';

  // 8 × 4,6 × 0,55 m, Unterkante bei y = 0.
  // Die Rückseite liegt bei z = +0,275, das Relief zeigt nach −Z zur Bühne.
  const material = (color, roughness = 0.82, metalness = 0) =>
    new THREE.MeshStandardMaterial({ color, roughness, metalness });

  const graphite = material(0x292529);
  const sepia = material(0x45322e);
  const brass = material(0x9d7550, 0.53, 0.28);
  const wineLight = material(0x80293f);
  const wineDark = material(0x581629);
  const ivoryLight = material(0xf0dfbc);
  const ivoryDark = material(0xd7be96);

  function addMesh(geometry, surface, x = 0, y = 0, z = 0) {
    const mesh = new THREE.Mesh(geometry, surface);
    mesh.position.set(x, y, z);
    fan.add(mesh);
    return mesh;
  }

  function addBox(width, height, depth, surface, x, y, z) {
    return addMesh(new THREE.BoxGeometry(width, height, depth), surface, x, y, z);
  }

  addBox(8, 4.6, 0.2, graphite, 0, 2.3, 0.175);
  addBox(7.74, 4.34, 0.05, sepia, 0, 2.3, 0.05);

  for (const x of [-3.86, 3.86]) {
    addBox(0.04, 4.28, 0.025, brass, x, 2.3, 0.023);
  }
  for (const y of [0.14, 4.46]) {
    addBox(7.76, 0.04, 0.025, brass, 0, y, 0.023);
  }

  const pivotY = 0.72;
  const slatCount = 15;
  const subdivisions = 8;
  const halfAngle = THREE.MathUtils.degToRad(77);
  const radii = [0.085, 0.83, 1];
  const faces = [[], [], [], [], []];

  function slatPoint(slat, step, radius) {
    const across = step / subdivisions;
    const angle = -halfAngle + 2 * halfAngle * (slat + across) / slatCount;
    const ridge = 1 - Math.abs(2 * across - 1);

    return [
      3.65 * radius * Math.sin(angle),
      pivotY + 3.5 * radius * Math.cos(angle),
      -0.045 - 0.018 * radius - 0.126 * ridge * (0.55 + 0.45 * radius),
    ];
  }

  function quad(bucket, a, b, c, d) {
    faces[bucket].push(...a, ...b, ...c, ...a, ...c, ...d);
  }

  function closeEdge(a, b) {
    const back = ([x, y]) => [x, y, 0.027];
    quad(4, b, a, back(a), back(b));
  }

  for (let slat = 0; slat < slatCount; slat++) {
    for (let band = 0; band < radii.length - 1; band++) {
      for (let step = 0; step < subdivisions; step++) {
        const a = slatPoint(slat, step, radii[band]);
        const b = slatPoint(slat, step, radii[band + 1]);
        const c = slatPoint(slat, step + 1, radii[band + 1]);
        const d = slatPoint(slat, step + 1, radii[band]);
        const flank = step < subdivisions / 2 ? 0 : 1;

        quad(2 * band + flank, a, b, c, d);
        if (band === radii.length - 2) closeEdge(b, c);
        if (slat === 0 && step === 0) closeEdge(a, b);
        if (slat === slatCount - 1 && step === subdivisions - 1) closeEdge(c, d);
      }
    }
  }

  const geometry = new THREE.BufferGeometry();
  const positions = new Float32Array(faces.reduce((sum, bucket) => sum + bucket.length, 0));
  let offset = 0;
  for (let index = 0; index < faces.length; index++) {
    const bucket = faces[index];
    positions.set(bucket, offset);
    geometry.addGroup(offset / 3, bucket.length / 3, index);
    offset += bucket.length;
  }
  geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geometry.computeVertexNormals();

  const ivoryTips = variant === 'b';
  addMesh(geometry, [
    wineLight,
    wineDark,
    ivoryTips ? ivoryLight : wineLight,
    ivoryTips ? ivoryDark : wineDark,
    wineDark,
  ]);

  const pivot = addMesh(
    new THREE.CylinderGeometry(0.34, 0.34, 0.23, 32),
    brass, 0, pivotY, -0.095,
  );
  pivot.rotation.x = -Math.PI / 2;

  const cap = addMesh(
    new THREE.CylinderGeometry(0.19, 0.22, 0.065, 24),
    wineDark, 0, pivotY, -0.2425,
  );
  cap.rotation.x = -Math.PI / 2;

  // Kranzgesims und zwei Messing-Wandappliken mit warmen Kugeln: brechen das
  // flache Relief zur Bühne hin und geben der Landmarke ein eigenes Licht.
  addBox(8, 0.12, 0.14, graphite, 0, 4.6, -0.02);
  addBox(7.84, 0.05, 0.18, brass, 0, 4.5, -0.04);
  const sconceGlow = new THREE.MeshStandardMaterial({
    color: 0xffe6bf, emissive: 0xffb45e, emissiveIntensity: 1.0, roughness: 0.35,
  });
  sconceGlow.name = 'Salonfaecher_Wandleuchte';
  for (const x of [-3.35, 3.35]) {
    const plate = addMesh(new THREE.CylinderGeometry(0.16, 0.16, 0.045, 16), brass, x, 2.62, -0.005);
    plate.rotation.x = Math.PI / 2;
    plate.name = 'Applikplatte';
    addBox(0.05, 0.05, 0.32, brass, x, 2.62, -0.15).name = 'Applikarm';
    addMesh(new THREE.CylinderGeometry(0.12, 0.05, 0.1, 12), brass, x, 2.7, -0.31).name = 'Appliktasse';
    addMesh(new THREE.SphereGeometry(0.115, 14, 10), sconceGlow, x, 2.86, -0.31).name = 'Applikkugel';
  }
  fan.userData.pulse = [{ mat: sconceGlow, base: 1.0, amp: 0.16, speed: 1.9, phase: 0.4 }];

  return fan;
}
