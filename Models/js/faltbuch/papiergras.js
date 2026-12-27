// faltbuch-paper-grass.js
import * as THREE from 'three';

// Gefaltetes Papiergras für Level 8 „Faltbuch“ – ein einzelnes Mesh (nicht-
// indiziert, Vertexfarben), gedacht als InstancedMesh-Streuung an Kanten,
// Fugen, Wegrainen und Baumfüßen. Höhe ≈ 0,58 m, Ursprung unten mittig.
// Die Vertexfarben sind bewusst nahe Weiß/helles Salbei, damit die Instanzfarbe
// (InstancedMesh.setColorAt) sie pro Exemplar tönen kann.
export function createFaltbuchPaperGrass(variant = 'a') {
  const blades = 9;
  const pos = [];
  const col = [];
  let seed = variant === 'b' ? 0x2f6d : 0x91c3;
  function rnd() {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  }
  const base = [0.66, 0.74, 0.62];
  const tip = [0.98, 0.95, 0.84];
  for (let i = 0; i < blades; i++) {
    const ang = (i / blades) * Math.PI * 2 + rnd() * 0.5;
    const r0 = 0.04 + rnd() * 0.08;
    const h = 0.34 + rnd() * 0.26;
    const lean = 0.12 + rnd() * 0.3;
    const half = 0.035 + rnd() * 0.03;
    const dirX = Math.cos(ang), dirZ = Math.sin(ang);
    const px = -dirZ, pz = dirX;
    const bx = dirX * r0, bz = dirZ * r0;
    // Blattspitze nach außen geneigt
    const tx = bx + dirX * lean, ty = h, tz = bz + dirZ * lean;
    // Fußpunkte links/rechts
    const lx = bx - px * half, lz = bz - pz * half;
    const rx = bx + px * half, rz = bz + pz * half;
    pos.push(lx, 0, lz, rx, 0, rz, tx, ty, tz);
    const k = 0.86 + rnd() * 0.14;
    col.push(base[0] * k, base[1] * k, base[2] * k, base[0] * k, base[1] * k, base[2] * k, tip[0], tip[1], tip[2]);
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(pos), 3));
  geo.setAttribute('color', new THREE.BufferAttribute(new Float32Array(col), 3));
  geo.computeVertexNormals();

  const mat = new THREE.MeshStandardMaterial({
    vertexColors: true,
    roughness: 0.95,
    metalness: 0.0,
    side: THREE.DoubleSide,
  });
  mat.name = 'Faltbuch_Papiergras';

  const mesh = new THREE.Mesh(geo, mat);
  mesh.name = `Faltbuch-Papiergras-${variant === 'b' ? 'b' : 'a'}`;
  mesh.castShadow = false;
  mesh.receiveShadow = true;
  return mesh;
}
