// pulsader-rubble-field.js
// Set-Dressing-Streuung: Schiefergeröll als InstancedMesh-Trupps (2 Draw-Calls
// je Trupp, werden beim Backen in die statische Geometrie übernommen).
// Je Platzierung drei Geröllnester im Umkreis von ca. 1,9 m aus hellen und
// dunklen Splittern. Variante a: kompakte Nester; Variante b: breitere,
// flachere Streuung mit größeren Brocken.
import * as THREE from 'three';

function rng(seed) {
  let s = seed >>> 0;
  return () => {
    s = (Math.imul(s, 1664525) + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

export function createRubbleField(variant = 'a') {
  const kind = variant === 'b' ? 'b' : 'a';
  const g = new THREE.Group();
  g.name = `Pulsader_Geroellhaufen_${kind}`;

  const stone = new THREE.MeshStandardMaterial({ color: 0x383943, roughness: 0.88, metalness: 0.12, flatShading: true });
  stone.name = 'Geroell_Schiefer';
  const dark = new THREE.MeshStandardMaterial({ color: 0x1f2027, roughness: 0.92, metalness: 0.1, flatShading: true });
  dark.name = 'Geroell_Schieferdunkel';

  const geo = new THREE.IcosahedronGeometry(0.12, 0);
  const counts = [16, 12];
  const mats = [stone, dark];
  const rand = rng(kind === 'a' ? 3089 : 6617);
  const spread = kind === 'a' ? 0.4 : 0.6;
  const scaleUp = kind === 'a' ? 1.0 : 1.3;
  const clusters = [[0.6, -0.55], [-0.75, 0.35], [0.05, 0.95]];

  const dummy = new THREE.Object3D();
  for (let m = 0; m < 2; m++) {
    const inst = new THREE.InstancedMesh(geo, mats[m], counts[m]);
    inst.name = m === 0 ? 'Schieferbrocken' : 'Schieferdunkel';
    inst.castShadow = false;
    inst.receiveShadow = true;
    for (let i = 0; i < counts[m]; i++) {
      const c = clusters[(i + (m ? 2 : 0)) % clusters.length];
      const a = rand() * Math.PI * 2;
      const r = Math.sqrt(rand()) * spread * 1.6;
      const sc = (0.4 + rand() * 1.05) * scaleUp;
      dummy.position.set(c[0] + Math.cos(a) * r, 0.03 + sc * 0.045, c[1] + Math.sin(a) * r);
      dummy.rotation.set(rand() * 2.2, rand() * Math.PI * 2, rand() * 2.2);
      dummy.scale.set(sc, sc * (0.5 + rand() * 0.3), sc * (0.75 + rand() * 0.4));
      dummy.updateMatrix();
      inst.setMatrixAt(i, dummy.matrix);
    }
    inst.instanceMatrix.needsUpdate = true;
    inst.computeBoundingSphere();
    g.add(inst);
  }

  return g;
}
