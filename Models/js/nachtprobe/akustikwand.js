import * as THREE from 'three';

function createStofftextur() {
  const size = 128;
  const data = new Uint8Array(size * size * 4);
  let seed = 0x5a17c9e3;

  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      seed ^= seed << 13;
      seed ^= seed >>> 17;
      seed ^= seed << 5;

      // Kette und Schuss wechseln sich an den Kreuzungen ab.
      const warpOnTop = ((x >> 2) + (y >> 2)) % 2 === 0;
      const thread = (warpOnTop ? x : y) % 4;
      const ridge = thread === 1 || thread === 2 ? 13 : -7;
      const grain = ((seed >>> 0) % 11) - 5;
      const value = 216 + ridge + grain;
      const i = (y * size + x) * 4;

      data[i] = data[i + 1] = data[i + 2] = value;
      data[i + 3] = 255;
    }
  }

  const texture = new THREE.DataTexture(data, size, size, THREE.RGBAFormat);
  texture.name = 'Nachtprobe_Akustikwand_Stoffgewebe';
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
  texture.repeat.set(2, 6);
  texture.generateMipmaps = true;
  texture.minFilter = THREE.LinearMipmapLinearFilter;
  texture.magFilter = THREE.LinearFilter;
  texture.needsUpdate = true;
  return texture;
}

export function createAkustikwand(variant = 'a') {
  const hasBand = variant === 'b';
  const group = new THREE.Group();
  group.name = `Nachtprobe_Akustikwand_${hasBand ? 'b' : 'a'}`;

  const box = new THREE.BoxGeometry(1, 1, 1);
  const metal = new THREE.MeshStandardMaterial({
    color: 0xb58b55,
    metalness: 0.72,
    roughness: 0.44,
  });
  const matte = (color, roughness = 0.9) =>
    new THREE.MeshStandardMaterial({ color, roughness });

  // QA-Fix „pechschwarze, detaillose Wandplatte“: Träger und Paneel eine
  // Wert-Stufe anheben, Stoff zusätzlich minimal emissiv, damit die Front
  // auch unbeleuchtet noch Struktur zeigt (kein Voll-Schwarz mehr).
  const anthrazit = matte(0x322c38);
  const aubergine = matte(0x433043);
  const stoffMap = createStofftextur();
  const stoff = (color) =>
    new THREE.MeshStandardMaterial({
      color, map: stoffMap, roughness: 0.98,
      emissive: 0x1b131c, emissiveIntensity: 0.55,
    });
  const pflaumensamt = stoff(0x6d4a67);
  const dunklerStoff = stoff(0x514858);

  function block(name, material, w, h, d, x, y, z) {
    const mesh = new THREE.Mesh(box, material);
    mesh.name = name;
    mesh.scale.set(w, h, d);
    mesh.position.set(x, y, z);
    mesh.receiveShadow = true;
    group.add(mesh);
    return mesh;
  }

  // Träger von z = −0,20 bis +0,14; der Sockel reicht bis +0,20.
  const traeger = block('Wandtraeger', anthrazit, 4, 4, 0.34, 0, 2, -0.03);
  traeger.castShadow = true;
  block('Sockel', anthrazit, 4, 0.24, 0.06, 0, 0.12, 0.17);
  block('Oberer_Abschluss', anthrazit, 4, 0.24, 0.044, 0, 3.88, 0.162);

  const strips = [];

  function messingleiste(x1, y1, x2, y2, width = 0.012, z = 0.188, depth = 0.012) {
    const dx = x2 - x1;
    const dy = y2 - y1;
    strips.push({
      x: (x1 + x2) / 2,
      y: (y1 + y2) / 2,
      z,
      length: Math.hypot(dx, dy),
      angle: Math.atan2(dy, dx),
      width,
      depth,
    });
  }

  [-1.5, -0.5, 0.5, 1.5].forEach((x, i) => {
    const inner = i === 1 || i === 2;
    const left = x - 0.39;
    const right = x + 0.39;
    const fabric = inner ? pflaumensamt : dunklerStoff;

    block(`Paneel_${i + 1}`, inner ? aubergine : anthrazit,
      0.94, 3.44, 0.032, x, 2, 0.156);

    // Nur die Vorderseite (+Z) trägt das Gewebe; die Kanten sind dunkel.
    block(`Absorberfeld_${i + 1}`,
      [aubergine, aubergine, aubergine, aubergine, fabric, aubergine],
      0.76, 2.28, 0.026, x, 2, 0.169);

    messingleiste(left, 0.84, right, 0.84);
    messingleiste(left, 3.16, right, 3.16);
    messingleiste(left, 0.84, left, 3.16);
    messingleiste(right, 0.84, right, 3.16);

    // Zwei gestaffelte Winkel bilden die Art-déco-Krone.
    for (const [halfWidth, base, peak] of [
      [0.34, 3.24, 3.56],
      [0.22, 3.23, 3.44],
    ]) {
      messingleiste(x - halfWidth, base, x, peak);
      messingleiste(x, peak, x + halfWidth, base);
    }

    if (!hasBand) messingleiste(x - 0.33, 3.88, x + 0.33, 3.88);
  });

  if (hasBand) {
    messingleiste(-2, 3.88, 2, 3.88, 0.065, 0.192, 0.016);
  }

  // Rückseite (−Z): eigenes Stofffeld je Paneel mit Messingrahmen, damit die
  // Wand von hinten (Basistaschen, Kulissengang) keine schwarze glatte Platte
  // ist, sondern dieselbe Sprache spricht wie die Front (QA-Fix Nachtprobe).
  [-1.5, -0.5, 0.5, 1.5].forEach((x, i) => {
    const inner = i === 1 || i === 2;
    const fabric = inner ? pflaumensamt : dunklerStoff;
    block(`Rueckfeld_${i + 1}`, fabric, 0.94, 3.44, 0.028, x, 2, -0.216);
    const left = x - 0.39;
    const right = x + 0.39;
    messingleiste(left, 0.84, right, 0.84, 0.012, -0.234);
    messingleiste(left, 3.16, right, 3.16, 0.012, -0.234);
    messingleiste(left, 0.84, left, 3.16, 0.012, -0.234);
    messingleiste(right, 0.84, right, 3.16, 0.012, -0.234);
  });

  // Alle Messingleisten teilen sich Geometrie und Draw Call.
  const brasswork = new THREE.InstancedMesh(box, metal, strips.length);
  brasswork.name = hasBand ? 'Messingprofile_mit_Band' : 'Messingprofile';
  brasswork.receiveShadow = true;

  const transform = new THREE.Object3D();
  strips.forEach((strip, i) => {
    transform.position.set(strip.x, strip.y, strip.z);
    transform.rotation.z = strip.angle;
    transform.scale.set(strip.length, strip.width, strip.depth);
    transform.updateMatrix();
    brasswork.setMatrixAt(i, transform.matrix);
  });
  brasswork.instanceMatrix.needsUpdate = true;
  group.add(brasswork);

  const mint = new THREE.Mesh(
    new THREE.CylinderGeometry(0.047, 0.047, 0.014, 24),
    matte(0x91cdb3, 0.62),
  );
  mint.name = 'Mint_Kreis';
  mint.rotation.x = Math.PI / 2;
  mint.position.set(-0.5, 0.58, 0.178);
  group.add(mint);

  const apricot = block('Apricot_Raute', matte(0xe4a383, 0.62),
    0.073, 0.073, 0.014, 0.5, 0.58, 0.178);
  apricot.rotation.z = Math.PI / 4;

  return group;
}
