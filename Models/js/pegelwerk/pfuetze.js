import * as THREE from 'three';

// Öl-/Wasserpfütze für Level 18 „Pegelwerk“: flache, unregelmäßige Scheibe als EIN Mesh
// mit Vertexfarben, gedacht für InstancedMesh-Streuung mit setColorAt (Färbung).
// Maße ≈ 1,5 × 1,0 m, Urspung unten mittig; liegt bei y = 0,006 (z-fighting-frei).
// Variante a: dunkles Schmieröl, Variante b: blaugrünes Schleusenwasser.
export function createPfuetze(variant = 'a') {
  const isB = variant === 'b';
  const pfuetze = new THREE.Group();
  pfuetze.name = `Pfuetze_${variant}`;

  const positions = [];
  const normals = [];
  const colors = [];
  const indices = [];
  const cInner = new THREE.Color(isB ? 0x2a5f68 : 0x1a2f36);
  const cMid = new THREE.Color(isB ? 0x1e4a52 : 0x16272c);
  const cEdge = new THREE.Color(isB ? 0x123238 : 0x101c20);

  // Zwei Lappen: Hauptfläche (8 Zipfel) + kleiner Nebenlappen
  function blob(cx, cz, rx, rz, rot, phase, rings) {
    const lobes = 8;
    const rTip = [];
    for (let i = 0; i < lobes; i++) {
      const a = (i / lobes) * Math.PI * 2;
      rTip.push(0.78 + 0.22 * Math.sin(i * 2.3 + phase) + 0.12 * Math.cos(i * 1.7 + phase * 0.5));
    }
    function radiusAt(a) {
      const t = ((a + Math.PI * 2) % (Math.PI * 2)) / (Math.PI * 2) * lobes;
      const i0 = Math.floor(t) % lobes, i1 = (i0 + 1) % lobes;
      const f = t - Math.floor(t);
      const s = f * f * (3 - 2 * f);
      return rTip[i0] * (1 - s) + rTip[i1] * s;
    }
    const y = 0.006;
    const base = positions.length / 3;
    const push = (x, z, col) => {
      const lx = x * Math.cos(rot) - z * Math.sin(rot);
      const lz = x * Math.sin(rot) + z * Math.cos(rot);
      positions.push(cx + lx, y, cz + lz);
      normals.push(0, 1, 0);
      colors.push(col.r, col.g, col.b);
    };
    push(0, 0, cInner);
    for (let k = 1; k <= rings; k++) {
      const rr = k / rings;
      for (let i = 0; i < lobes; i++) {
        const a = (i / lobes) * Math.PI * 2;
        const rad = radiusAt(a) * rr;
        const col = k === rings ? cEdge : (k === 1 ? cInner : cMid);
        push(Math.cos(a) * rad * rx, Math.sin(a) * rad * rz, col);
      }
    }
    for (let i = 0; i < lobes; i++) {
      indices.push(base, base + 1 + i, base + 1 + ((i + 1) % lobes));
    }
    for (let k = 1; k < rings; k++) {
      const r0 = base + 1 + (k - 1) * lobes;
      const r1 = base + 1 + k * lobes;
      for (let i = 0; i < lobes; i++) {
        const i1 = (i + 1) % lobes;
        indices.push(r0 + i, r1 + i, r1 + i1);
        indices.push(r0 + i, r1 + i1, r0 + i1);
      }
    }
  }
  blob(0, 0, 0.74, 0.46, 0.2, 0.7, 3);
  blob(0.52, 0.28, 0.36, 0.24, -0.4, 2.1, 2);
  blob(-0.5, -0.24, 0.28, 0.18, 0.9, 4.2, 2);

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3));
  geo.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  geo.setIndex(indices);

  const mat = new THREE.MeshStandardMaterial({
    vertexColors: true,
    roughness: 0.08,
    metalness: 0.35,
    transparent: true,
    opacity: 0.78,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -1,
  });
  mat.name = 'Pegelwerk_Pfuetze';

  const mesh = new THREE.Mesh(geo, mat);
  mesh.name = 'Pegelwerk_Pfuetze';
  mesh.castShadow = false;
  mesh.receiveShadow = true;
  mesh.renderOrder = 1;
  return mesh;
}
