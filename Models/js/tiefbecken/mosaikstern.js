// tiefbecken-mosaic-star.js
import * as THREE from 'three';

// Terrazzo-Mosaikstern für Level 9 „Tiefbecken“: flache, achteckige Bodenintarsie
// als EIN Mesh mit Vertexfarben, gedacht für InstancedMesh-Streuung mit setColorAt.
// Maße 0,9 × 0,9 m, Dicke 0,022 m, Ursprung: unten mittig. Liegt flach auf dem Boden.
export function createTiefbeckenMosaicStar(variant = 'a') {
  const isB = variant === 'b';
  const positions = [];
  const normals = [];
  const colors = [];
  const indices = [];

  const cWhite = new THREE.Color(0xf5efe2);
  const cAccent = new THREE.Color(isB ? 0xc47a76 : 0x1f555b); // wird von setColorAt variiert
  const cRose = new THREE.Color(0xcf8f8a);
  const cDeep = new THREE.Color(0x17474c);
  const cBrass = new THREE.Color(0xc9a468);

  function pushTri(a, b, c, color) {
    const base = positions.length / 3;
    const n = new THREE.Vector3().subVectors(b, a).cross(new THREE.Vector3().subVectors(c, a)).normalize();
    if (n.y < 0) n.negate();
    for (const v of [a, b, c]) {
      positions.push(v.x, v.y, v.z);
      normals.push(n.x, n.y, n.z);
      colors.push(color.r, color.g, color.b);
    }
    indices.push(base, base + 1, base + 2);
  }

  // Flaches achteckiges Feld aus 8 Dreieckssektoren (Mitte → Ring → Spitze)
  const top = 0.022, bottom = 0.0;
  const R = 0.45, rIn = 0.25, rTip = 0.34;
  const sides = 8;
  const ringColor = (i) => (i % 2 === 0 ? cAccent : cWhite);

  for (let i = 0; i < sides; i++) {
    const a0 = (i / sides) * Math.PI * 2;
    const a1 = ((i + 1) / sides) * Math.PI * 2;
    const am = (a0 + a1) / 2;
    const y = top;
    const p0 = new THREE.Vector3(Math.cos(a0) * rIn, y, Math.sin(a0) * rIn);
    const p1 = new THREE.Vector3(Math.cos(a1) * rIn, y, Math.sin(a1) * rIn);
    const t0 = new THREE.Vector3(Math.cos(a0) * R * 0.86, y, Math.sin(a0) * R * 0.86);
    const t1 = new THREE.Vector3(Math.cos(a1) * R * 0.86, y, Math.sin(a1) * R * 0.86);
    const tip = new THREE.Vector3(Math.cos(am) * R, y, Math.sin(am) * R);
    const midO = new THREE.Vector3(Math.cos(a0) * rTip, y, Math.sin(a0) * rTip);
    const midI = new THREE.Vector3(Math.cos(a1) * rTip, y, Math.sin(a1) * rTip);
    // innerer Ring (Akzent/Weiß im Wechsel)
    pushTri(new THREE.Vector3(0, y, 0), p0, p1, ringColor(i));
    // mittlerer Ring (weiß/rosé)
    pushTri(p0, midO, midI, i % 2 === 0 ? cWhite : cRose);
    pushTri(p0, midI, p1, i % 2 === 0 ? cWhite : cRose);
    // Strahl zur Spitze (Akzent)
    pushTri(midO, tip, midI, i % 2 === 0 ? cAccent : cWhite);
    // Außenflügel (gold/weiß)
    pushTri(p0, t0, midO, i % 2 === 0 ? cBrass : cWhite);
    pushTri(p1, midI, t1, i % 2 === 0 ? cBrass : cWhite);
  }
  // Zentrum
  {
    const y = top;
    const seg = 8;
    for (let i = 0; i < seg; i++) {
      const a0 = (i / seg) * Math.PI * 2, a1 = ((i + 1) / seg) * Math.PI * 2;
      pushTri(
        new THREE.Vector3(0, y, 0),
        new THREE.Vector3(Math.cos(a0) * rIn, y, Math.sin(a0) * rIn),
        new THREE.Vector3(Math.cos(a1) * rIn, y, Math.sin(a1) * rIn),
        i % 2 === 0 ? cDeep : cBrass
      );
    }
  }
  // Seitenwände (Rand, dunkel) damit die Platte nicht schwebt
  for (let i = 0; i < sides; i++) {
    const a0 = (i / sides) * Math.PI * 2;
    const a1 = ((i + 1) / sides) * Math.PI * 2;
    const am = (a0 + a1) / 2;
    const b0 = new THREE.Vector3(Math.cos(a0) * R * 0.86, bottom, Math.sin(a0) * R * 0.86);
    const b1 = new THREE.Vector3(Math.cos(a1) * R * 0.86, bottom, Math.sin(a1) * R * 0.86);
    const bTip = new THREE.Vector3(Math.cos(am) * R, bottom, Math.sin(am) * R);
    const t0 = new THREE.Vector3(Math.cos(a0) * R * 0.86, top, Math.sin(a0) * R * 0.86);
    const t1 = new THREE.Vector3(Math.cos(a1) * R * 0.86, top, Math.sin(a1) * R * 0.86);
    const tipT = new THREE.Vector3(Math.cos(am) * R, top, Math.sin(am) * R);
    pushTri(t0, b0, bTip, cDeep);
    pushTri(t0, bTip, tipT, cDeep);
    pushTri(tipT, bTip, b1, cDeep);
    pushTri(tipT, b1, t1, cDeep);
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3));
  geo.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  geo.setIndex(indices);

  const mat = new THREE.MeshStandardMaterial({
    vertexColors: true,
    roughness: 0.55,
    metalness: 0.05,
    side: THREE.DoubleSide,
  });
  mat.name = 'Tiefbecken_Mosaikstern';

  const mesh = new THREE.Mesh(geo, mat);
  mesh.name = 'Tiefbecken_Mosaikstern';
  mesh.castShadow = false;
  mesh.receiveShadow = true;
  return mesh;
}
