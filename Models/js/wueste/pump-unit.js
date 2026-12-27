import * as THREE from 'three';

export function createPumpUnit(variant = 'a') {
  const id = String(variant);
  const unit = new THREE.Group();
  unit.name = `PumpUnit_${id}`;

  const palette = {
    concrete: 0x8f8572,
    sand: 0xb6a17c,
    rust: 0x8c4c30,
    steel: 0x46545a,
    yellow: 0xe2b83b,
    dark: 0x292e30,
  };

  let seed = 2166136261;
  for (let i = 0; i < id.length; i++) {
    seed = Math.imul(seed ^ id.charCodeAt(i), 16777619) >>> 0;
  }

  const size = 128;
  const clampByte = n => Math.max(0, Math.min(255, Math.round(n)));
  const mix = (a, b, t) => a + (b - a) * t;
  const smooth = t => t * t * (3 - 2 * t);

  function hash(x, y, salt) {
    let h = seed ^ Math.imul(x + 1, 374761393)
      ^ Math.imul(y + 1, 668265263) ^ salt;
    h = Math.imul(h ^ (h >>> 13), 1274126177);
    return ((h ^ (h >>> 16)) >>> 0) / 4294967295;
  }

  function noise(x, y, cells, salt) {
    const tx = x * cells / size;
    const ty = y * cells / size;
    const ix = Math.floor(tx);
    const iy = Math.floor(ty);
    const nx = (ix + 1) % cells;
    const ny = (iy + 1) % cells;
    const u = smooth(tx - ix);
    const v = smooth(ty - iy);
    return mix(
      mix(hash(ix, iy, salt), hash(nx, iy, salt), u),
      mix(hash(ix, ny, salt), hash(nx, ny, salt), u),
      v,
    );
  }

  function finish(base, wear, roughness, metalness, salt, stripes = false) {
    const pixels = new Uint8Array(size * size * 4);
    for (let y = 0; y < size; y++) {
      for (let x = 0; x < size; x++) {
        const broad = noise(x, y, 4, salt);
        const fine = noise(x, y, 16, salt ^ 0x2cb1);
        const grain = hash(x, y, salt ^ 0x61ae);
        const stain = Math.max(0, (broad * 0.7 + fine * 0.3 - 0.55) * 1.6);
        const chip = grain > 0.985 && fine > 0.45 ? 0.50 : 0;
        const tone = (fine - 0.5) * 17 + (grain - 0.5) * 12;
        const ink = stripes && ((x + y) % 64 < 30) ? palette.dark : base;
        const p = (y * size + x) * 4;

        for (let c = 0; c < 3; c++) {
          const shift = (2 - c) * 8;
          pixels[p + c] = clampByte(
            mix((ink >>> shift) & 255, (wear >>> shift) & 255, stain + chip)
              + tone,
          );
        }
        pixels[p + 3] = 255;
      }
    }

    const map = new THREE.DataTexture(
      pixels, size, size, THREE.RGBAFormat, THREE.UnsignedByteType,
    );
    map.colorSpace = THREE.SRGBColorSpace;
    map.wrapS = map.wrapT = THREE.RepeatWrapping;
    map.magFilter = THREE.LinearFilter;
    map.minFilter = THREE.LinearMipmapLinearFilter;
    map.generateMipmaps = true;
    map.needsUpdate = true;

    return new THREE.MeshStandardMaterial({ map, roughness, metalness });
  }

  const concrete = finish(palette.concrete, palette.sand, 0.98, 0, 11);
  const steel = finish(palette.steel, palette.rust, 0.73, 0.52, 23);
  const rust = finish(palette.rust, palette.sand, 0.87, 0.31, 37);
  const yellow = finish(palette.yellow, palette.rust, 0.69, 0.22, 43);
  const dark = finish(palette.dark, palette.steel, 0.91, 0.08, 59);
  const warning = finish(palette.yellow, palette.sand, 0.76, 0.1, 71, true);

  const v3 = p => new THREE.Vector3(...p);
  const up = new THREE.Vector3(0, 1, 0);

  function group(name) {
    const g = new THREE.Group();
    g.name = name;
    unit.add(g);
    return g;
  }

  function mesh(parent, geometry, material, x = 0, y = 0, z = 0) {
    const obj = new THREE.Mesh(geometry, material);
    obj.position.set(x, y, z);
    obj.castShadow = true;
    obj.receiveShadow = true;
    parent.add(obj);
    return obj;
  }

  function box(parent, mat, x, y, z, w, h, d) {
    return mesh(parent, new THREE.BoxGeometry(w, h, d), mat, x, y, z);
  }

  function axial(parent, geometry, mat, from, to) {
    const start = v3(from);
    const end = v3(to);
    const mid = start.clone().lerp(end, 0.5);
    const obj = mesh(parent, geometry, mat, mid.x, mid.y, mid.z);
    obj.quaternion.setFromUnitVectors(up, end.sub(start).normalize());
    return obj;
  }

  function rod(parent, mat, from, to, radius, segments = 24) {
    const length = v3(from).distanceTo(v3(to));
    return axial(
      parent,
      new THREE.CylinderGeometry(radius, radius, length, segments),
      mat, from, to,
    );
  }

  function ring(parent, mat, from, to, inner, outer) {
    const half = v3(from).distanceTo(v3(to)) / 2;
    const profile = [
      [inner, -half], [outer, -half], [outer, half],
      [inner, half], [inner, -half],
    ].map(([r, y]) => new THREE.Vector2(r, y));
    return axial(parent, new THREE.LatheGeometry(profile, 32), mat, from, to);
  }

  const base = group('Betonfundament und Stahlrahmen');
  box(base, concrete, 0, 0.11, 0, 3, 0.22, 1.8);
  box(base, concrete, 0, 0.24, 0, 2.88, 0.04, 1.68);
  for (const z of [-0.53, 0.53]) {
    box(base, steel, 0, 0.31, z, 2.72, 0.10, 0.12);
    for (const x of [-1.21, 1.21]) {
      rod(base, steel, [x, 0.357, z], [x, 0.369, z], 0.047);
      rod(base, rust, [x, 0.369, z], [x, 0.401, z], 0.034, 6);
    }
  }
  for (const x of [-0.97, -0.60, 0.33, 0.67]) {
    box(base, steel, x, 0.31, 0, 0.13, 0.10, 1.00);
  }

  const yAxis = 0.84;
  const zAxis = 0.05;

  const motor = group('Elektromotor');
  const motorAxis = (x0, x1, r, mat) =>
    rod(motor, mat, [x0, yAxis, zAxis], [x1, yAxis, zAxis], r, 32);

  motorAxis(-1.22, -0.46, 0.275, steel);
  motorAxis(-1.31, -1.17, 0.255, dark);
  motorAxis(-1.20, -1.15, 0.297, steel);
  motorAxis(-0.50, -0.42, 0.292, steel);
  motorAxis(-0.42, -0.34, 0.108, rust);

  for (let i = 0; i < 14; i++) {
    const a = i * Math.PI * 2 / 14;
    const fin = box(
      motor, steel, -0.825,
      yAxis + 0.282 * Math.cos(a), zAxis + 0.282 * Math.sin(a),
      0.59, 0.052, 0.035,
    );
    fin.rotation.x = a;
  }
  for (const x of [-0.97, -0.60]) {
    box(motor, steel, x, 0.449, zAxis, 0.13, 0.178, 0.45);
    box(motor, steel, x, 0.383, zAxis, 0.21, 0.046, 0.53);
  }
  box(motor, steel, -0.83, 1.16, zAxis, 0.29, 0.15, 0.24);
  box(motor, dark, -0.83, 1.24, zAxis, 0.31, 0.032, 0.26);

  const conduit = new THREE.CatmullRomCurve3([
    [-0.84, 1.16, 0.16], [-0.84, 1.15, 0.31],
    [-0.90, 0.96, 0.39], [-0.97, 0.57, 0.44],
    [-1.08, 0.39, 0.53],
  ].map(v3));
  mesh(motor, new THREE.TubeGeometry(conduit, 24, 0.019, 8, false), dark);

  const coupling = group('Kupplung mit Schutzhaube');
  rod(coupling, dark, [-0.39, yAxis, zAxis], [0.16, yAxis, zAxis], 0.074);
  rod(coupling, steel, [-0.29, yAxis, zAxis], [0.01, yAxis, zAxis], 0.133);
  box(coupling, yellow, -0.14, 1.049, zAxis, 0.49, 0.04, 0.43);
  for (const z of [zAxis - 0.20, zAxis + 0.20]) {
    box(coupling, yellow, -0.14, 0.887, z, 0.49, 0.324, 0.030);
    box(coupling, steel, -0.14, 0.550, z, 0.047, 0.37, 0.055);
  }
  mesh(
    coupling, new THREE.PlaneGeometry(0.30, 0.105),
    warning, -0.14, 0.902, zAxis + 0.216,
  );

  const pump = group('Kreiselpumpe und Saugflansch');
  const pumpAxis = (x0, x1, r, mat, y = yAxis, z = zAxis) =>
    rod(pump, mat, [x0, y, z], [x1, y, z], r, 32);

  box(pump, steel, 0.49, 0.425, zAxis, 0.48, 0.13, 0.53);
  box(pump, rust, 0.49, 0.510, zAxis, 0.31, 0.13, 0.25);
  pumpAxis(0.08, 0.24, 0.155, steel);
  pumpAxis(0.20, 0.65, 0.347, steel, yAxis + 0.018, zAxis - 0.027);
  pumpAxis(0.62, 0.72, 0.318, rust);
  pumpAxis(0.70, 0.79, 0.207, steel);

  for (let i = 0; i < 8; i++) {
    const a = i * Math.PI / 4;
    const y = yAxis + Math.cos(a) * 0.272;
    const z = zAxis + Math.sin(a) * 0.272;
    pumpAxis(0.714, 0.723, 0.030, steel, y, z);
    rod(pump, steel, [0.722, y, z], [0.751, y, z], 0.023, 6);
  }

  const suction = x => [x, yAxis, zAxis];
  pumpAxis(0.77, 0.79, 0.126, dark);
  ring(pump, steel, suction(0.78), suction(1.34), 0.113, 0.151);
  ring(pump, rust, suction(1.27), suction(1.40), 0.113, 0.222);
  for (let i = 0; i < 6; i++) {
    const a = i * Math.PI / 3;
    const y = yAxis + Math.cos(a) * 0.184;
    const z = zAxis + Math.sin(a) * 0.184;
    rod(pump, steel, [1.396, y, z], [1.425, y, z], 0.020, 6);
  }

  const discharge = group('Druckleitung und Handventil');
  const pipeX = 0.45;
  const pipeY = 1.57;
  const valveZ = -0.43;
  rod(discharge, steel, [pipeX, 1.08, zAxis], [pipeX, 1.40, zAxis], 0.108);
  rod(discharge, rust, [pipeX, 1.22, zAxis], [pipeX, 1.28, zAxis], 0.157);

  const elbow = new THREE.CubicBezierCurve3(
    v3([pipeX, 1.39, zAxis]),
    v3([pipeX, 1.4894, zAxis]),
    v3([pipeX, pipeY, -0.0306]),
    v3([pipeX, pipeY, -0.13]),
  );
  mesh(discharge, new THREE.TubeGeometry(elbow, 20, 0.108, 24, false), steel);

  const outlet = z => [pipeX, pipeY, z];
  ring(discharge, steel, outlet(-0.125), outlet(-0.77), 0.076, 0.108);
  ring(discharge, rust, outlet(-0.70), outlet(-0.80), 0.076, 0.151);
  rod(discharge, rust, outlet(-0.33), outlet(-0.53), 0.138);
  for (const z of [-0.33, -0.53]) {
    rod(discharge, steel, outlet(z - 0.022), outlet(z + 0.022), 0.151);
  }

  const stem = y => [pipeX, y, valveZ];
  rod(discharge, steel, stem(1.65), stem(1.78), 0.084, 12);
  rod(discharge, rust, stem(1.77), stem(1.975), 0.027, 12);

  const wheelY = 1.975;
  const wheel = mesh(
    discharge,
    new THREE.TorusGeometry(0.151, 0.025, 8, 32),
    yellow, pipeX, wheelY, valveZ,
  );
  wheel.rotation.x = Math.PI / 2;
  for (let i = 0; i < 3; i++) {
    const a = i * Math.PI * 2 / 3;
    rod(discharge, yellow, stem(wheelY), [
      pipeX + Math.cos(a) * 0.145, wheelY, valveZ + Math.sin(a) * 0.145,
    ], 0.014, 8);
  }
  rod(discharge, yellow, stem(1.951), stem(1.999), 0.047, 12);

  return unit;
}
