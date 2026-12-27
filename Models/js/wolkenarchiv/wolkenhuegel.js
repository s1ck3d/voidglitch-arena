// wolkenarchiv-wolkenhuegel.js
// Ferne: weiche Cumulus-Bänke, die außerhalb der Karte aus der Wolkendecke
// ragen (keine Kollision, hinter den Außenwänden). Variante a: breite Bank
// aus fünf Ballen; Variante b: hoher Cumulus-Turm aus sechs Ballen.
import * as THREE from 'three';

export function createCloudBank(variant = 'a') {
  const kind = variant === 'b' ? 'b' : 'a';
  const g = new THREE.Group();
  g.name = `Wolkenarchiv_Wolkenhuegel_${kind}`;

  const cream = new THREE.MeshStandardMaterial({
    color: 0xfff6f1, roughness: 1.0, metalness: 0.0, emissive: 0x9a8cc4, emissiveIntensity: 0.22, flatShading: false,
  });
  cream.name = 'Wolkenhuegel_Creme';
  const rose = new THREE.MeshStandardMaterial({
    color: 0xf6e3ea, roughness: 1.0, metalness: 0.0, emissive: 0x9a7fb0, emissiveIntensity: 0.2,
  });
  rose.name = 'Wolkenhuegel_Rosé';

  function puff(name, x, y, z, sx, sy, sz, mat) {
    const m = new THREE.Mesh(new THREE.SphereGeometry(1, 12, 8), mat);
    m.name = name;
    m.position.set(x, y, z);
    m.scale.set(sx, sy, sz);
    m.castShadow = false;
    m.receiveShadow = false;
    g.add(m);
    return m;
  }

  if (kind === 'a') {
    puff('Ballen_1', 0, 0.2, 0, 11, 4.6, 7.5, cream);
    puff('Ballen_2', -10.5, -0.6, 1.5, 7.5, 3.4, 6, rose);
    puff('Ballen_3', 10.8, -0.8, -1.2, 8, 3.2, 6.4, rose);
    puff('Ballen_4', 3.5, 2.6, -1.5, 5.6, 3.6, 4.6, cream);
    puff('Ballen_5', -4.5, 2.0, 1.2, 4.6, 3.0, 4.2, cream);
  } else {
    puff('Ballen_1', 0, 0.0, 0, 9.5, 4.2, 7.5, cream);
    puff('Ballen_2', -6.8, -0.8, 1.0, 6.2, 3.0, 5.6, rose);
    puff('Ballen_3', 7.0, -0.6, -0.8, 6.4, 3.0, 5.8, rose);
    puff('Ballen_4', 1.6, 4.4, -0.6, 6.0, 3.8, 5.0, cream);
    puff('Ballen_5', -1.8, 7.6, 0.4, 4.4, 3.2, 3.8, cream);
    puff('Ballen_6', 3.4, 8.8, 0.0, 3.0, 2.4, 2.8, rose);
  }

  return g;
}
