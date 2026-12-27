// pulsader-resonance-drum.js
// Set-Dressing/Klangmal: Resonanztrommel in Schieferwiege (0,9 m hoch) mit
// gespannter Membran (prozedurale Kreis-/Speichenzeichnung, Limettenkern).
// Variante a: eine große Trommel; Variante b: zwei kleinere Trommeln.
import * as THREE from 'three';

function makeMembraneTexture(seed) {
  const N = 128;
  const data = new Uint8Array(N * N * 4);
  let s = seed >>> 0;
  const rand = () => { s = (Math.imul(s, 1664525) + 1013904223) >>> 0; return s / 4294967296; };
  for (let y = 0; y < N; y++) {
    for (let x = 0; x < N; x++) {
      const dx = (x + 0.5) / N - 0.5, dy = (y + 0.5) / N - 0.5;
      const r = Math.hypot(dx, dy) * 2;
      const th = Math.atan2(dy, dx);
      let c = [36, 30, 48];
      if (r < 0.13) c = [200, 246, 74];
      else if (r > 0.12 && r < 0.17) c = [110, 80, 140];
      else if (Math.abs(r - 0.44) < 0.035) c = [170, 130, 210];
      else if (Math.abs(r - 0.74) < 0.04) c = [150, 214, 52];
      else {
        // Speichen und Zickzack-Wellen.
        const spoke = Math.abs(Math.sin(th * 6));
        if (spoke < 0.10 && r > 0.18 && r < 0.95) c = [120, 96, 160];
        if (Math.abs(r - (0.56 + 0.05 * Math.sin(th * 8))) < 0.022) c = [186, 160, 220];
      }
      const n = (rand() - 0.5) * 14;
      const i = (y * N + x) * 4;
      data[i] = Math.max(0, Math.min(255, Math.round(c[0] + n)));
      data[i + 1] = Math.max(0, Math.min(255, Math.round(c[1] + n)));
      data[i + 2] = Math.max(0, Math.min(255, Math.round(c[2] + n)));
      data[i + 3] = 255;
    }
  }
  const tex = new THREE.DataTexture(data, N, N, THREE.RGBAFormat);
  tex.name = 'Resonanztrommel_Fell_' + seed;
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.magFilter = THREE.LinearFilter;
  tex.minFilter = THREE.LinearMipmapLinearFilter;
  tex.generateMipmaps = true;
  tex.needsUpdate = true;
  return tex;
}

export function createResonanceDrum(variant = 'a') {
  const kind = variant === 'b' ? 'b' : 'a';
  const g = new THREE.Group();
  g.name = `Pulsader_Resonanztrommel_${kind}`;

  const graphite = new THREE.MeshStandardMaterial({ color: 0x32333c, roughness: 0.7, metalness: 0.25 });
  graphite.name = 'Resonanztrommel_Graphit';
  const slate = new THREE.MeshStandardMaterial({ color: 0x1b1b22, roughness: 0.86, metalness: 0.15, flatShading: true });
  slate.name = 'Resonanztrommel_Schiefer';
  const blackberry = new THREE.MeshStandardMaterial({ color: 0x4a2940, roughness: 0.62, metalness: 0.22 });
  blackberry.name = 'Resonanztrommel_Brombeer';
  const steel = new THREE.MeshStandardMaterial({ color: 0x565c67, roughness: 0.4, metalness: 0.7 });
  steel.name = 'Resonanztrommel_Stahl';
  const lime = new THREE.MeshStandardMaterial({
    color: 0xcdf550, emissive: 0xc0ff2e, emissiveIntensity: 0.8, roughness: 0.36,
  });
  lime.name = 'Resonanztrommel_Limette';

  function add(name, geo, mat, x, y, z, parent) {
    const mesh = new THREE.Mesh(geo, mat);
    mesh.name = name;
    mesh.position.set(x, y, z);
    mesh.castShadow = mat !== lime;
    mesh.receiveShadow = true;
    (parent || g).add(mesh);
    return mesh;
  }

  // Schieferwiege: Grundbalken + zwei Wangen.
  add('Wiegenbalken', new THREE.BoxGeometry(kind === 'a' ? 1.24 : 1.38, 0.09, 0.92), slate, 0, 0.045, 0);
  const cradleX = kind === 'a' ? 0.40 : 0.52;
  for (const s of [-1, 1]) {
    const w = add('Wange_' + s, new THREE.BoxGeometry(0.16, 0.34, 0.86), graphite, s * cradleX, 0.24, 0);
    w.rotation.z = -s * 0.22;
    add('Wangenkappe_' + s, new THREE.BoxGeometry(0.18, 0.05, 0.9), steel, s * cradleX, 0.415, 0).rotation.z = -s * 0.22;
  }

  function drum(name, x, z, r, h, seed, baseY) {
    add(name + '_Kessel', new THREE.CylinderGeometry(r, r * 0.9, h, 16), graphite, x, baseY + h / 2, z);
    add(name + '_Fuss', new THREE.CylinderGeometry(r * 0.9, r * 0.82, 0.09, 16), slate, x, baseY + 0.045, z);
    add(name + '_Band_unten', new THREE.TorusGeometry(r + 0.008, 0.032, 6, 22), blackberry, x, baseY + h * 0.3, z).rotation.x = Math.PI / 2;
    add(name + '_Band_oben', new THREE.TorusGeometry(r + 0.008, 0.036, 6, 22), blackberry, x, baseY + h * 0.84, z).rotation.x = Math.PI / 2;
    add(name + '_Ring', new THREE.TorusGeometry(r, 0.04, 6, 22), steel, x, baseY + h + 0.01, z).rotation.x = Math.PI / 2;
    const skin = new THREE.MeshStandardMaterial({ map: makeMembraneTexture(seed), roughness: 0.55, metalness: 0.1 });
    skin.name = 'Resonanztrommel_Fell';
    const fell = add(name + '_Fell', new THREE.CircleGeometry(r * 0.93, 20), skin, x, baseY + h + 0.035, z);
    fell.rotation.x = -Math.PI / 2;
    fell.castShadow = false;
    // Limettenkern als kleine Kuppel.
    const boss = add(name + '_Kern', new THREE.SphereGeometry(r * 0.14, 10, 6, 0, Math.PI * 2, 0, Math.PI / 2), lime, x, baseY + h + 0.035, z);
    boss.castShadow = false;
    // Messingspannhaken rundum.
    for (let i = 0; i < 8; i++) {
      const a = i * Math.PI / 4 + 0.2;
      add(name + '_Haken_' + i, new THREE.BoxGeometry(0.03, 0.07, 0.03), steel, x + Math.cos(a) * (r + 0.03), baseY + h - 0.03, z + Math.sin(a) * (r + 0.03));
    }
    return fell;
  }

  if (kind === 'a') {
    drum('Trommel', 0, 0, 0.46, 0.62, 501, 0.09);
  } else {
    drum('Trommel_gross', -0.18, 0.05, 0.33, 0.52, 733, 0.09);
    drum('Trommel_klein', 0.42, -0.05, 0.26, 0.44, 887, 0.09);
  }

  g.userData.pulse = [{ mat: lime, base: 0.8, amp: 0.3, speed: 1.3, phase: kind === 'a' ? 0.3 : 1.9 }];
  return g;
}
