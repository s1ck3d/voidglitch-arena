// wolkenarchiv-windspielbaum.js
// Set-Dressing/Klangmal: Windspielbaum (2,8 m) – schmales Irisportal mit
// Messingbalken, daran fünf bzw. sieben Porzellanröhren und ein Fliedersegel.
// Die Röhren hängen frei ab 1,35 m Höhe. userData.update(t) lässt sie sanft
// pendeln (nur ungebacken wirksam).
import * as THREE from 'three';

export function createWindChimeTree(variant = 'a') {
  const kind = variant === 'b' ? 'b' : 'a';
  const g = new THREE.Group();
  g.name = `Wolkenarchiv_Windspielbaum_${kind}`;

  const iris = new THREE.MeshStandardMaterial({ color: 0x3a2863, roughness: 0.55, metalness: 0.3 });
  iris.name = 'Windspiel_Iris';
  const porcelain = new THREE.MeshStandardMaterial({ color: 0xf4f0f8, roughness: 0.36 });
  porcelain.name = 'Windspiel_Porzellan';
  const lilac = new THREE.MeshStandardMaterial({ color: 0xc5b1dc, roughness: 0.45 });
  lilac.name = 'Windspiel_Flieder';
  const brass = new THREE.MeshStandardMaterial({ color: 0xdfb264, roughness: 0.34, metalness: 0.64 });
  brass.name = 'Windspiel_Messing';

  function add(name, geo, mat, x, y, z, parent) {
    const mesh = new THREE.Mesh(geo, mat);
    mesh.name = name;
    mesh.position.set(x, y, z);
    mesh.castShadow = mat !== brass;
    mesh.receiveShadow = true;
    (parent || g).add(mesh);
    return mesh;
  }

  const span = kind === 'a' ? 0.46 : 0.52;
  // Portal: zwei Porzellanpfosten auf Iriskappen, oben Fliederbalken.
  for (const s of [-1, 1]) {
    add('Fuss_' + s, new THREE.CylinderGeometry(0.13, 0.17, 0.16, 8), iris, s * span, 0.08, 0);
    add('Pfosten_' + s, new THREE.CylinderGeometry(0.055, 0.07, 2.35, 10), porcelain, s * span, 1.33, 0);
    add('Zwinge_' + s, new THREE.CylinderGeometry(0.085, 0.085, 0.07, 10), brass, s * span, 2.38, 0);
  }
  add('Balken', new THREE.BoxGeometry(span * 2 + 0.36, 0.09, 0.12), lilac, 0, 2.50, 0);
  add('Balken_Messing', new THREE.BoxGeometry(span * 2 + 0.44, 0.035, 0.15), brass, 0, 2.55, 0);
  // Dachesfirst: flacher Irisgiebel mit Messingknauf.
  const roofL = add('Dach_links', new THREE.BoxGeometry(0.74, 0.055, 0.30), iris, -0.28, 2.73, 0);
  roofL.rotation.z = 0.34;
  const roofR = add('Dach_rechts', new THREE.BoxGeometry(0.74, 0.055, 0.30), iris, 0.28, 2.73, 0);
  roofR.rotation.z = -0.34;
  add('Dachknauf', new THREE.SphereGeometry(0.065, 8, 6), brass, 0, 2.97, 0);
  add('Dachspitze', new THREE.ConeGeometry(0.035, 0.16, 8), porcelain, 0, 3.08, 0);

  // Klanggruppe (pendelt in update()).
  const chimes = new THREE.Group();
  chimes.name = 'Klangroehren';
  chimes.position.set(0, 2.45, 0);
  g.add(chimes);

  const specs = kind === 'a'
    ? [[-0.32, 0.86, 0.040], [-0.16, 1.02, 0.034], [0.0, 0.74, 0.046], [0.16, 0.94, 0.036], [0.32, 0.80, 0.042]]
    : [[-0.36, 0.62, 0.034], [-0.24, 0.78, 0.030], [-0.12, 0.56, 0.036], [0.0, 0.86, 0.030],
       [0.12, 0.64, 0.034], [0.24, 0.72, 0.030], [0.36, 0.58, 0.034]];
  for (let i = 0; i < specs.length; i++) {
    const [x, len, r] = specs[i];
    const pivot = new THREE.Group();
    pivot.name = 'Roehre_' + i;
    pivot.position.set(x, 0, 0);
    pivot.userData.phase = i * 1.37;
    chimes.add(pivot);
    add('Schnur_' + i, new THREE.CylinderGeometry(0.008, 0.008, 0.10, 5), brass, 0, -0.05, 0, pivot);
    const tube = add('Klangrohr_' + i, new THREE.CylinderGeometry(r, r, len, 10), i % 2 ? porcelain : lilac, 0, -0.10 - len / 2, 0, pivot);
    tube.castShadow = true;
    add('Klangrohr_Kappe_' + i, new THREE.CylinderGeometry(r * 1.12, r * 1.12, 0.04, 10), brass, 0, -0.10 - len - 0.02, 0, pivot);
    add('Klangrohr_Knoten_' + i, new THREE.SphereGeometry(r * 1.4, 6, 5), iris, 0, -0.12, 0, pivot);
  }
  // Windfang: Fliedersegel mit Prismen-/Wolkenplättchen in der Mitte.
  const sail = new THREE.Group();
  sail.name = 'Windfang';
  sail.position.set(kind === 'a' ? 0.0 : 0.0, -0.30, 0);
  chimes.add(sail);
  add('Segelschnur', new THREE.CylinderGeometry(0.01, 0.01, 0.95, 5), brass, 0, -0.62, 0, sail);
  add('Segelplatte', new THREE.BoxGeometry(0.16, 0.24, 0.02), lilac, 0, -1.27, 0, sail);
  add('Segelzeichen', new THREE.OctahedronGeometry(0.055), brass, 0, -1.27, 0.02, sail).scale.set(1, 1.3, 0.4);

  g.userData.update = (t) => {
    for (let i = 0; i < chimes.children.length; i++) {
      const p = chimes.children[i];
      p.rotation.z = 0.06 * Math.sin(t * 1.25 + p.userData.phase);
      p.rotation.x = 0.03 * Math.sin(t * 0.9 + p.userData.phase * 0.6);
    }
  };
  return g;
}
