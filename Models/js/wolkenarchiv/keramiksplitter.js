// wolkenarchiv-keramiksplitter.js
// Set-Dressing-Streuung: Keramiksplitter und Fliederblütenblätter als
// InstancedMesh-Trupps (2 Draw-Calls je Trupp, werden beim Backen in die
// statische Geometrie übernommen). Je Platzierung drei kleine Cluster im
// Umkreis von ca. 1,6 m. Variante a: Porzellan- und Fliederscherben;
// Variante b: Blütenblätter (hell & fliederfarben), flacher.
import * as THREE from 'three';

function rng(seed) {
  let s = seed >>> 0;
  return () => {
    s = (Math.imul(s, 1664525) + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

export function createCeramicShardField(variant = 'a') {
  const kind = variant === 'b' ? 'b' : 'a';
  const g = new THREE.Group();
  g.name = `Wolkenarchiv_Keramiksplitter_${kind}`;

  const glaze = new THREE.MeshStandardMaterial({ color: 0xf2edf8, roughness: 0.38, metalness: 0.05 });
  glaze.name = 'Splitter_Porzellan';
  const lilacMat = new THREE.MeshStandardMaterial({ color: 0xbfa9dd, roughness: 0.48, metalness: 0.05 });
  lilacMat.name = 'Splitter_Flieder';

  const geoA = kind === 'a'
    ? new THREE.BoxGeometry(0.17, 0.028, 0.11)
    : new THREE.SphereGeometry(0.075, 6, 4).scale(1.25, 0.22, 0.8);
  const geoB = geoA.clone();

  const counts = [22, 14];
  const mats = [glaze, lilacMat];
  const geos = [geoA, geoB];
  const rand = rng(kind === 'a' ? 20261 : 77113);
  const clusters = [[0.55, -0.45, 0.45], [-0.65, 0.35, 0.38], [0.05, 0.85, 0.32]];

  const dummy = new THREE.Object3D();
  for (let m = 0; m < 2; m++) {
    const inst = new THREE.InstancedMesh(geos[m], mats[m], counts[m]);
    inst.name = (m === 0 ? 'Porzellanscherben' : 'Fliederscherben');
    inst.castShadow = false;
    inst.receiveShadow = true;
    for (let i = 0; i < counts[m]; i++) {
      const c = clusters[i % clusters.length];
      const a = rand() * Math.PI * 2;
      const r = Math.sqrt(rand()) * c[2] * 1.5;
      const sc = 0.55 + rand() * 1.0;
      const x = c[0] + Math.cos(a) * r;
      const z = c[1] + Math.sin(a) * r;
      dummy.position.set(x, kind === 'a' ? 0.016 + rand() * 0.03 : 0.012 + rand() * 0.013, z);
      dummy.rotation.set(
        kind === 'a' ? (rand() - 0.5) * 0.5 : (rand() - 0.5) * 0.18,
        rand() * Math.PI * 2,
        kind === 'a' ? (rand() - 0.5) * 0.5 : (rand() - 0.5) * 0.18,
      );
      dummy.scale.setScalar(sc);
      dummy.updateMatrix();
      inst.setMatrixAt(i, dummy.matrix);
    }
    inst.instanceMatrix.needsUpdate = true;
    inst.computeBoundingSphere();
    g.add(inst);
  }

  return g;
}
