import * as THREE from 'three';

// Wimpelkette – zwei Pfähle mit durchhängender Fahnenkette (Level 17).
// 8,4 m Spannweite, Pfähle 3,0 m, Wimpel hängen an der Senkrechten; führt
// die Blickachse zu den Ring-Zuläufen. Ursprung unten mittig, Achse entlang X.
// Variante a: warme Fahnen (strobeerfarbe/gold/creme), b: kühl (türkis/pflaume).
export function createWimpelkette(variant = 'a') {
  if (variant !== 'a' && variant !== 'b') {
    throw new RangeError(`Unbekannte Wimpelkette-Variante: ${variant}`);
  }
  const warm = variant === 'a';
  const root = new THREE.Group();
  root.name = `Wimpelkette_${variant}`;

  const SPAN = 8.4;            // Pfahlmitte zu Pfahlmitte
  const PFahlH = 3.0;

  const pfahlMat = new THREE.MeshStandardMaterial({ color: '#3d4449', roughness: 0.55, metalness: 0.3 });
  const kugelMat = new THREE.MeshStandardMaterial({ color: '#d2a354', roughness: 0.38, metalness: 0.65 });
  const schnurMat = new THREE.MeshStandardMaterial({ color: '#d8cdbb', roughness: 0.9 });
  const fahnen = warm
    ? ['#c04764', '#d2a354', '#e8d7b9', '#c04764', '#2d7375']
    : ['#2d7375', '#713ec4', '#e8d7b9', '#9ad5c0', '#c04764'];
  const fahnMat = fahnen.map((c) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.7, side: THREE.DoubleSide }));

  function add(parent, geo, m, x, y, z) {
    const mesh = new THREE.Mesh(geo, m);
    mesh.position.set(x, y, z);
    mesh.castShadow = true;
    parent.add(mesh);
    return mesh;
  }

  // Pfähle mit Kugelabschlüssen
  for (const sx of [-1, 1]) {
    add(root, new THREE.CylinderGeometry(0.05, 0.08, PFahlH, 10), pfahlMat, sx * SPAN / 2, PFahlH / 2, 0);
    add(root, new THREE.SphereGeometry(0.1, 10, 8), kugelMat, sx * SPAN / 2, PFahlH + 0.08, 0);
    add(root, new THREE.CylinderGeometry(0.14, 0.18, 0.1, 8), pfahlMat, sx * SPAN / 2, 0.05, 0);
  }

  // Durchhängende Schnur (Catmull-Rom-Röhre)
  const punkte = [];
  const ANZ = 12;
  for (let i = 0; i <= ANZ; i++) {
    const t = i / ANZ;
    const x = -SPAN / 2 + SPAN * t;
    const y = PFahlH - 0.15 - 0.62 * Math.sin(Math.PI * t);
    punkte.push(new THREE.Vector3(x, y, 0));
  }
  const kurve = new THREE.CatmullRomCurve3(punkte);
  const schnur = new THREE.Mesh(new THREE.TubeGeometry(kurve, 32, 0.016, 6), schnurMat);
  schnur.name = 'Schnur';
  root.add(schnur);

  // Wimpel (flache Dreiecke) an der Schnur
  const wimpelGeometrie = new THREE.BufferGeometry();
  // Ein dreieckiges Banner: Spitze unten
  const w = 0.16, h = 0.34;
  const pos = new Float32Array([
    -w, 0, 0, w, 0, 0, 0, -h, 0,
  ]);
  wimpelGeometrie.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  wimpelGeometrie.computeVertexNormals();
  for (let i = 0; i < 11; i++) {
    const t = (i + 0.5) / 11;
    const p = kurve.getPoint(t);
    const f = new THREE.Mesh(wimpelGeometrie, fahnMat[i % fahnMat.length]);
    f.name = 'Wimpel';
    f.position.set(p.x, p.y - 0.02, 0);
    f.rotation.y = (i % 2 ? 0.25 : -0.25);   // leichte Drehung gegen den Wind
    root.add(f);
  }

  root.userData = {
    variant,
    dimensions: { width: SPAN + 0.4, depth: 0.4, height: PFahlH + 0.2 },
    colliders: [
      { name: 'Pfahl_West', center: [-SPAN / 2, PFahlH / 2, 0], size: [0.22, PFahlH, 0.22] },
      { name: 'Pfahl_Ost', center: [SPAN / 2, PFahlH / 2, 0], size: [0.22, PFahlH, 0.22] },
    ],
  };
  return root;
}