// pulsader-glow-moss.js
// Set-Dressing-Streuung: Leuchtmoos-Flecken als InstancedMesh-Trupps
// (2 Draw-Calls je Trupp, werden beim Backen in die statische Geometrie
// übernommen). Je Platzierung drei Flecken-Gruppen im Umkreis von ca. 1,7 m:
// limettengrünes Leuchtmoos und dunkleres türkisgrünes Moos.
// Variante a: kompakte Trupps; Variante b: weitläufigere, flachere Trupps.
import * as THREE from 'three';

function rng(seed) {
  let s = seed >>> 0;
  return () => {
    s = (Math.imul(s, 1664525) + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

export function createGlowMoss(variant = 'a') {
  const kind = variant === 'b' ? 'b' : 'a';
  const g = new THREE.Group();
  g.name = `Pulsader_Leuchtmoos_${kind}`;

  const lime = new THREE.MeshStandardMaterial({
    color: 0x6d9a2a, emissive: 0x99e028, emissiveIntensity: 0.5, roughness: 0.95, side: THREE.DoubleSide,
  });
  lime.name = 'Leuchtmoos_Limette';
  const teal = new THREE.MeshStandardMaterial({
    color: 0x25564d, emissive: 0x2ba98a, emissiveIntensity: 0.32, roughness: 0.92, side: THREE.DoubleSide,
  });
  teal.name = 'Leuchtmoos_Tuerkis';

  const geo = new THREE.CircleGeometry(0.17, 7);
  geo.rotateX(-Math.PI / 2);

  const counts = [16, 12];
  const mats = [lime, teal];
  const rand = rng(kind === 'a' ? 5519 : 8803);
  const spread = kind === 'a' ? 0.42 : 0.62;
  const clusters = [[0.55, -0.5], [-0.7, 0.3], [0.05, 0.85]];

  const dummy = new THREE.Object3D();
  for (let m = 0; m < 2; m++) {
    const inst = new THREE.InstancedMesh(geo, mats[m], counts[m]);
    inst.name = m === 0 ? 'Leuchtmoos_Flecken' : 'Moos_Flecken';
    inst.castShadow = false;
    inst.receiveShadow = true;
    for (let i = 0; i < counts[m]; i++) {
      const c = clusters[(i + (m ? 1 : 0)) % clusters.length];
      const a = rand() * Math.PI * 2;
      const r = Math.sqrt(rand()) * spread * 1.5;
      const sc = 0.45 + rand() * (kind === 'a' ? 1.05 : 1.35);
      dummy.position.set(c[0] + Math.cos(a) * r, 0.013 + rand() * 0.006, c[1] + Math.sin(a) * r);
      dummy.rotation.set(0, rand() * Math.PI * 2, 0);
      dummy.scale.set(sc * (0.8 + rand() * 0.5), 1, sc * (0.8 + rand() * 0.5));
      dummy.updateMatrix();
      inst.setMatrixAt(i, dummy.matrix);
    }
    inst.instanceMatrix.needsUpdate = true;
    inst.computeBoundingSphere();
    g.add(inst);
  }

  g.userData.pulse = [
    { mat: lime, base: 0.5, amp: 0.16, speed: 1.1, phase: 0.4 },
    { mat: teal, base: 0.32, amp: 0.1, speed: 0.9, phase: 1.8 },
  ];
  return g;
}
