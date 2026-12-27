import * as THREE from 'three';

// Wasserturm „Pumpstation 03" – Hero-Landmarke für Desert Wasteland.
// Grundfläche ~5 × 5 m, Gesamthöhe ~12,6 m: vier Stahlbeine bis 7,6 m,
// Kasten-Ausschießung, Wassertank (Radius 2,5 m, Höher 3,4 m) mit Kegel-
// dach, seitliche Leiter und bemaltem Band.
export function createWaterTower() {
  const group = new THREE.Group();
  group.name = 'WaterTower';

  let seed = 31337;
  function hash(n) {
    n = Math.imul(n ^ (n >>> 16), 0x7feb352d);
    n = Math.imul(n ^ (n >>> 15), 0x846ca68b);
    return ((n ^ (n >>> 16)) >>> 0) / 4294967296;
  }
  let idx = 0;
  const rnd = () => hash(seed + ++idx);
  const range = (a, b) => a + (b - a) * rnd();

  const size = 128;
  function matTex(name, color, stain, roughness, metalness, opts) {
    opts = opts || {};
    const px = new Uint8Array(size * size * 4);
    const base = new THREE.Color(color);
    const st = new THREE.Color(stain);
    for (let y = 0; y < size; y++) {
      for (let x = 0; x < size; x++) {
        const u = x / size, v = y / size;
        const grain = hash(seed ^ 41 ^ (Math.floor(v * (opts.grainRows || 26)) * size + Math.floor(u * (opts.grainCols || 6))));
        const blotch = hash(seed ^ 83 ^ (Math.floor(v * 7) * size + Math.floor(u * 7)));
        let wear = Math.min(1, Math.max(0, grain * 0.6 + blotch * 0.45 - 0.4));
        const c = base.clone().lerp(st, wear);
        if (opts.band && v > opts.band[0] && v < opts.band[1]) {
          const stripe = opts.band[2] || 0xffffff;
          c.lerp(new THREE.Color(stripe), 0.75 - Math.abs(v - (opts.band[0] + opts.band[1]) / 2) * 2);
        }
        c.convertLinearToSRGB();
        const i = (y * size + x) * 4;
        px[i] = Math.round(c.r * 255); px[i + 1] = Math.round(c.g * 255);
        px[i + 2] = Math.round(c.b * 255); px[i + 3] = 255;
      }
    }
    const tex = new THREE.DataTexture(px, size, size);
    tex.name = name;
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
    tex.magFilter = THREE.LinearFilter;
    tex.minFilter = THREE.LinearMipmapLinearFilter;
    tex.generateMipmaps = true;
    tex.needsUpdate = true;
    return new THREE.MeshStandardMaterial({ name, map: tex, roughness, metalness });
  }

  const steel = matTex('Turm_Stahl', 0x6a7076, 0x7c4a2e, 0.68, 0.55, { grainRows: 40, grainCols: 4 });
  const tank = matTex('Tank_Blech', 0x9a8f78, 0x6e4630, 0.8, 0.3, { grainRows: 10, grainCols: 30, band: [0.42, 0.58, 0xc4574a] });
  const roof = matTex(' Dach_Rost', 0x8a5236, 0x4c2c20, 0.85, 0.3, { grainRows: 16, grainCols: 16 });
  const concrete = matTex('Fundament_Beton', 0xa7a190, 0x66625a, 0.95, 0);
  const ladderMat = matTex('Leiter_Stahl', 0x59636b, 0x6e4a33, 0.7, 0.5);

  function mesh(name, geo, m) {
    const o = new THREE.Mesh(geo, m);
    o.name = name;
    o.castShadow = true;
    o.receiveShadow = true;
    group.add(o);
    return o;
  }
  const up = new THREE.Vector3(0, 1, 0);
  const rodGeo = new THREE.CylinderGeometry(1, 1, 1, 6);
  function rod(a, b, r, m) {
    const s = new THREE.Vector3(...a), e = new THREE.Vector3(...b);
    const d = new THREE.Vector3().subVectors(e, s);
    const len = d.length();
    const o = mesh('Strebe', rodGeo, m);
    o.position.copy(s).lerp(e, 0.5);
    o.scale.set(r, len, r);
    o.quaternion.setFromUnitVectors(up, d.divideScalar(len));
    return o;
  }

  const LEG_H = 7.6;
  const LEG_TOP = 2.05; // Abstand der Beine zur Mitte oben
  //vier Betonfundamente + Stahlbeine, nach innen konisch.
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      const foot = mesh('Fundament', new THREE.BoxGeometry(0.8, 0.35, 0.8), concrete);
      foot.position.set(sx * 2.3, 0.17, sz * 2.3);
      rod([sx * 2.3, 0.3, sz * 2.3], [sx * LEG_TOP, LEG_H, sz * LEG_TOP], 0.13, steel);
    }
  }
  // Horizontal- und Diagonalstreben (alle vier Seiten, zwei Rasterhöhen).
  for (const y of [2.6, 5.2]) {
    const w = 2.3 - (2.3 - LEG_TOP) * (y / LEG_H);
    for (const side of [-1, 1]) {
      rod([-w, y, side * w], [w, y, side * w], 0.05, steel);
      rod([side * w, y, -w], [side * w, y, w], 0.05, steel);
    }
  }
  for (const side of [-1, 1]) {
    rod([-2.2, 0.4, side * 2.2], [2.0, 5.1, side * 2.1], 0.04, steel);
    rod([2.2, 0.4, side * 2.2], [-2.0, 5.1, side * 2.1], 0.04, steel);
    rod([side * 2.2, 0.4, -2.2], [side * 2.1, 5.1, 2.0], 0.04, steel);
    rod([side * 2.2, 0.4, 2.2], [side * 2.1, 5.1, -2.0], 0.04, steel);
  }
  // Tanktragring + Plattform.
  const ring = mesh('Tragring', new THREE.TorusGeometry(2.15, 0.09, 6, 20), steel);
  ring.rotation.x = Math.PI / 2;
  ring.position.y = LEG_H;
  const platform = mesh('Plattform', new THREE.CylinderGeometry(2.7, 2.7, 0.1, 18), ladderMat);
  platform.position.y = LEG_H + 0.1;
  // Geländer um die Plattform.
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    rod([Math.cos(a) * 2.6, LEG_H + 0.15, Math.sin(a) * 2.6],
        [Math.cos(a) * 2.6, LEG_H + 1.05, Math.sin(a) * 2.6], 0.025, steel);
  }
  const rail = mesh('Geländerring', new THREE.TorusGeometry(2.6, 0.03, 5, 24), steel);
  rail.rotation.x = Math.PI / 2;
  rail.position.y = LEG_H + 1.05;

  // Wassertank + Kegeldach.
  const TANK_H = 3.4;
  const body = mesh('Wassertank', new THREE.CylinderGeometry(2.45, 2.45, TANK_H, 20, 1, true), tank);
  body.position.y = LEG_H + 0.15 + TANK_H / 2;
  const bottom = mesh('Tankboden', new THREE.CylinderGeometry(2.45, 2.2, 0.3, 20), tank);
  bottom.position.y = LEG_H + 0.2;
  const cone = mesh('Kegeldach', new THREE.ConeGeometry(2.7, 1.35, 20), roof);
  cone.position.y = LEG_H + 0.15 + TANK_H + 0.62;
  const finial = mesh('Spitze', new THREE.CylinderGeometry(0.04, 0.04, 0.7, 6), steel);
  finial.position.y = LEG_H + 0.15 + TANK_H + 1.55;
  // Banner-Band am Tank (korallroter Akzent über der Mitte).
  const band = mesh('Band', new THREE.CylinderGeometry(2.48, 2.48, 0.5, 20, 1, true),
    new THREE.MeshStandardMaterial({ name: 'Band', color: 0xc4574a, roughness: 0.85, side: THREE.DoubleSide }));
  band.position.y = LEG_H + 1.6;

  // Seitliche Leiter von Plattform bis Boden (+Z-Seite).
  for (const side of [-1, 1]) {
    rod([side * 0.28, 0.1, 2.42], [side * 0.28, LEG_H + 0.4, 2.2], 0.03, ladderMat);
  }
  const rungGeo = new THREE.CylinderGeometry(0.02, 0.02, 0.56, 5);
  for (let y = 0.4; y < LEG_H; y += 0.42) {
    const r = mesh('Sprosse', rungGeo, ladderMat);
    r.rotation.z = Math.PI / 2;
    r.position.set(0, y, 2.42 - (y / LEG_H) * 0.22);
  }

  group.updateMatrixWorld(true);
  return group;
}