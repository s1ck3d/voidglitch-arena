// pulsader-seismograph.js
// Set-Dressing/Forschungsobjekt: Seismograph auf Schieferdreibein (1,45 m) mit
// Papierwalze (prozedurale Zickzackspur) und Limetten-Schreiber.
// Variante a: eine Walze; Variante b: Doppelwalze mit kleiner Antenne.
import * as THREE from 'three';

function makeTraceTexture(seed, lime) {
  const W = 64, H = 32;
  const data = new Uint8Array(W * H * 4);
  let s = seed >>> 0;
  const rand = () => { s = (Math.imul(s, 1664525) + 1013904223) >>> 0; return s / 4294967296; };
  let amp = 2;
  for (let x = 0; x < W; x++) {
    if (x % 7 === 0) amp = 1.5 + rand() * 7;
    const spike = (x === 22 || x === 43) ? 10 : 0;
    const cy = H / 2 + (rand() - 0.5) * 2 * amp + (rand() > 0.5 ? spike : -spike * 0.6);
    for (let y = 0; y < H; y++) {
      const i = (y * W + x) * 4;
      let c = [238, 232, 220];
      const line = Math.abs(y - cy) < 1.1 || (y % 8 === 4 && x % 2 === 0);
      if (line) c = lime ? [150, 214, 52] : [40, 36, 48];
      if (y === 1 || y === H - 2) c = [180, 168, 190];
      data[i] = c[0]; data[i + 1] = c[1]; data[i + 2] = c[2]; data[i + 3] = 255;
    }
  }
  const tex = new THREE.DataTexture(data, W, H, THREE.RGBAFormat);
  tex.name = 'Seismograph_Spur_' + seed;
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.magFilter = THREE.LinearFilter;
  tex.minFilter = THREE.LinearMipmapLinearFilter;
  tex.generateMipmaps = true;
  tex.needsUpdate = true;
  return tex;
}

function makeDialTexture() {
  const N = 64;
  const data = new Uint8Array(N * N * 4);
  for (let y = 0; y < N; y++) {
    for (let x = 0; x < N; x++) {
      const dx = (x + 0.5) / N - 0.5, dy = (y + 0.5) / N - 0.5;
      const r = Math.hypot(dx, dy) * 2;
      let c = [24, 24, 30];
      if (r > 0.82) c = [205, 168, 96];
      else if (r > 0.34 && r < 0.46 && dy < 0.05) c = [180, 240, 70];
      else if (Math.abs(dx * 0.6 - dy * 0.8) < 0.06 && r < 0.78) c = [214, 255, 74];
      const i = (y * N + x) * 4;
      data[i] = c[0]; data[i + 1] = c[1]; data[i + 2] = c[2]; data[i + 3] = 255;
    }
  }
  const tex = new THREE.DataTexture(data, N, N, THREE.RGBAFormat);
  tex.name = 'Seismograph_Zifferblatt';
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

export function createSeismograph(variant = 'a') {
  const kind = variant === 'b' ? 'b' : 'a';
  const g = new THREE.Group();
  g.name = `Pulsader_Seismograph_${kind}`;

  const graphite = new THREE.MeshStandardMaterial({ color: 0x2e2f37, roughness: 0.62, metalness: 0.45 });
  graphite.name = 'Seismograph_Graphit';
  const dark = new THREE.MeshStandardMaterial({ color: 0x17171d, roughness: 0.8, metalness: 0.3 });
  dark.name = 'Seismograph_Dunkel';
  const steel = new THREE.MeshStandardMaterial({ color: 0x5a606b, roughness: 0.4, metalness: 0.7 });
  steel.name = 'Seismograph_Stahl';
  const brass = new THREE.MeshStandardMaterial({ color: 0xc9a45a, roughness: 0.36, metalness: 0.66 });
  brass.name = 'Seismograph_Messing';
  const lime = new THREE.MeshStandardMaterial({
    color: 0xd0fb55, emissive: 0xc0ff33, emissiveIntensity: 0.95, roughness: 0.3,
  });
  lime.name = 'Seismograph_Schreiber';

  function add(name, geo, mat, x, y, z, parent) {
    const mesh = new THREE.Mesh(geo, mat);
    mesh.name = name;
    mesh.position.set(x, y, z);
    mesh.castShadow = mat !== lime;
    mesh.receiveShadow = mat !== lime;
    (parent || g).add(mesh);
    return mesh;
  }

  const up = new THREE.Vector3(0, 1, 0);
  function strut(name, from, to, r, mat, parent) {
    const a = new THREE.Vector3(...from), b = new THREE.Vector3(...to);
    const d = b.clone().sub(a);
    const part = add(name, new THREE.CylinderGeometry(r, r, d.length(), 6), mat, 0, 0, 0, parent);
    part.position.copy(a).lerp(b, 0.5);
    part.quaternion.setFromUnitVectors(up, d.normalize());
    return part;
  }

  // Dreibein.
  for (let i = 0; i < 3; i++) {
    const a = i * Math.PI * 2 / 3 + 0.5;
    const fx = Math.cos(a) * 0.36, fz = Math.sin(a) * 0.36;
    strut('Bein_' + i, [fx, 0.02, fz], [Math.cos(a) * 0.06, 0.92, Math.sin(a) * 0.06], 0.024, graphite);
    add('Beinfuss_' + i, new THREE.CylinderGeometry(0.05, 0.065, 0.04, 6), dark, fx, 0.02, fz);
  }
  add('Huelse', new THREE.CylinderGeometry(0.075, 0.09, 0.12, 8), brass, 0, 0.93, 0);
  add('Tisch', new THREE.CylinderGeometry(0.27, 0.24, 0.055, 12), graphite, 0, 0.99, 0);
  add('Tischrand', new THREE.TorusGeometry(0.26, 0.018, 5, 18), steel, 0, 1.015, 0).rotation.x = Math.PI / 2;

  function drum(name, x, y, z, seed, len) {
    const paper = new THREE.MeshStandardMaterial({ map: makeTraceTexture(seed, true), roughness: 0.6 });
    paper.name = 'Seismograph_Papier';
    const d = add(name, new THREE.CylinderGeometry(0.10, 0.10, len, 16), [paper, dark, dark], x, y, z);
    d.rotation.z = Math.PI / 2;
    for (const s of [-1, 1]) {
      add(name + '_Flansch_' + s, new THREE.CylinderGeometry(0.115, 0.115, 0.025, 14), brass, x + s * len * 0.5, y, z).rotation.z = Math.PI / 2;
    }
    return d;
  }

  if (kind === 'a') {
    for (const s of [-1, 1]) add('Walzenbock_' + s, new THREE.BoxGeometry(0.03, 0.2, 0.07), dark, s * 0.2, 1.11, 0);
    drum('Papierwalze', 0, 1.12, 0, 991, 0.30);
    add('Schreiberarm', new THREE.BoxGeometry(0.024, 0.26, 0.024), brass, 0.10, 1.13, 0.13).rotation.x = 0.42;
    add('Schreiberspitze', new THREE.SphereGeometry(0.032, 8, 6), lime, 0.10, 1.24, 0.075).castShadow = false;
  } else {
    for (const s of [-1, 1]) add('Walzenbock_' + s, new THREE.BoxGeometry(0.03, 0.26, 0.08), dark, s * 0.2, 1.14, 0);
    drum('Papierwalze_unten', 0, 1.09, 0.055, 377, 0.28);
    drum('Papierwalze_oben', 0, 1.21, -0.07, 613, 0.26);
    add('Schreiberarm', new THREE.BoxGeometry(0.024, 0.30, 0.024), brass, -0.09, 1.2, 0.12).rotation.x = 0.25;
    add('Schreiberspitze', new THREE.SphereGeometry(0.032, 8, 6), lime, -0.09, 1.33, 0.085).castShadow = false;
    add('Antennenstab', new THREE.CylinderGeometry(0.012, 0.018, 0.75, 6), steel, 0.24, 1.39, -0.2);
    add('Antennenkugel', new THREE.SphereGeometry(0.04, 8, 6), lime, 0.24, 1.78, -0.2).castShadow = false;
  }

  // Schräge Zifferblattscheibe vorn.
  const dialMat = new THREE.MeshStandardMaterial({ map: makeDialTexture(), roughness: 0.45 });
  dialMat.name = 'Seismograph_Zifferblatt';
  const dial = add('Zifferblatt', new THREE.CylinderGeometry(0.085, 0.085, 0.03, 16), [brass, dialMat, brass], 0.0, 1.0, 0.275);
  dial.rotation.x = Math.PI / 2 - 0.25;

  g.userData.pulse = [{ mat: lime, base: 0.95, amp: 0.3, speed: 2.4, phase: kind === 'a' ? 0.5 : 1.9 }];
  return g;
}
