/* GCOptimize – reduziert Draw-Calls prozeduraler Charaktere, ohne chars/ anzufassen.
   Strategie: prozeugsychrone Knoten (die sich in update() nicht bewegen und keine
   userData-Marken tragen) werden pro Elternknoten + Material zu einer Geometrie
   verschmolzen. Animierte Knoten, Cloth-Streifen (Geometrie-Änderung) und markierte
   Teile (userData, muzzle) bleiben einzeln erhalten, damit Animationen unverändert laufen. */
window.GCOptimize = (function () {

  function geoHash(g) {
    const a = g && g.attributes && g.attributes.position;
    if (!a) return -1;
    let h = 2166136261;
    const n = Math.min(a.count, 400);
    for (let i = 0; i < n; i += 5) {
      h ^= (a.getX(i) * 977 | 0) + ((a.getY(i) * 613 | 0) << 3) + ((a.getZ(i) * 353 | 0) << 6);
      h = (h * 16777619) | 0;
    }
    return h;
  }

  function mergeInto(THREE, parts) {
    // parts: [{ geo, matrix, mesh }] – gleiche Materialinstanz, gleicher Elternknoten.
    const geos = parts.map(p => {
      const g = p.geo.index ? p.geo.toNonIndexed() : p.geo.clone();
      g.applyMatrix4(p.matrix);
      return g;
    });
    const hasColor = geos.some(g => !!g.attributes.color);
    const hasUv = geos.some(g => !!g.attributes.uv);
    let total = 0;
    for (const g of geos) total += g.attributes.position.count;
    const pos = new Float32Array(total * 3);
    const nrm = new Float32Array(total * 3);
    const uv = hasUv ? new Float32Array(total * 2) : null;
    const col = hasColor ? new Float32Array(total * 3) : null;
    let o = 0;
    for (const g of geos) {
      const c = g.attributes.position.count;
      pos.set(g.attributes.position.array, o * 3);
      if (g.attributes.normal) nrm.set(g.attributes.normal.array, o * 3);
      if (hasUv && g.attributes.uv) uv.set(g.attributes.uv.array, o * 2);
      if (hasColor && g.attributes.color) col.set(g.attributes.color.array, o * 3);
      o += c;
      g.dispose();
    }
    const out = new THREE.BufferGeometry();
    out.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    out.setAttribute('normal', new THREE.BufferAttribute(nrm, 3));
    if (hasUv) out.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
    if (hasColor) out.setAttribute('color', new THREE.BufferAttribute(col, 3));
    out.computeBoundingSphere();
    return out;
  }

  /* model = Rückgabe von char.build(), holder = der Group, in den der Charakter hängt. */
  function optimizeCharacter(THREE, model, holder) {
    if (!holder) return 0;
    // Prozedurale Detail-Normal-Maps für Rüstungs-/Stoffmaterialien nachrüsten
    // (setzt nur normalMap/normalScale, ändert keine Animation oder Schnittstelle).
    if (window.GCNoise && window.GCNoise.applyArmorNormals) {
      try { window.GCNoise.applyArmorNormals(THREE, holder); } catch (_) { /* optional */ }
    }
    const nodes = [];
    holder.traverse(o => nodes.push(o));

    // 1) Welche Knoten animiert? Transformation + Geometrie vor/nach update() vergleichen.
    const before = nodes.map(o => {
      const gh = o.isMesh ? geoHash(o.geometry) : -1;
      return [o.position.x, o.position.y, o.position.z, o.rotation.x, o.rotation.y, o.rotation.z, o.scale.x, o.scale.y, o.scale.z, gh];
    });
    const states = [
      { ready: 1, recoil: 1, walk: 1, gait: 2.4, air: 1, crouch: 0.5, land: 1, dir: 1 },
      { ready: 0, recoil: 0, walk: 0, gait: 0, air: 0, crouch: 0, land: 0, dir: -1 },
      { ready: 0.3, recoil: 2, walk: 1, gait: 8, air: 0, crouch: 1, land: 0, dir: 1 }
    ];
    for (let k = 0; k < states.length; k++) {
      if (!model || !model.update) break;
      try { model.update(0.016, 0.5 + k * 1.3, states[k]); }
      catch (_) { try { model.update(0.016, 0.5 + k); } catch (__) { break; } }
    }
    // Einzel-animierte Meshes (eigene Rotation/Geometrie-Änderung oder userData-Marke)
    // bleiben einzeln; Kinder animierter Gelenke dürfen dagegen verschmolzen werden,
    // weil das Gelenk auf das verschmolzene Mesh wirkt wie auf alle Einzelstücke.
    const animated = new Set();
    for (let i = 0; i < nodes.length; i++) {
      const o = nodes[i], b = before[i];
      const changed = Math.abs(o.position.x - b[0]) > 1e-6 || Math.abs(o.position.y - b[1]) > 1e-6 || Math.abs(o.position.z - b[2]) > 1e-6 ||
        Math.abs(o.rotation.x - b[3]) > 1e-6 || Math.abs(o.rotation.y - b[4]) > 1e-6 || Math.abs(o.rotation.z - b[5]) > 1e-6 ||
        Math.abs(o.scale.x - b[6]) > 1e-6 || Math.abs(o.scale.y - b[7]) > 1e-6 || Math.abs(o.scale.z - b[8]) > 1e-6 ||
        (o.isMesh && geoHash(o.geometry) !== b[9]);
      if (o.isMesh && (changed || (o.userData && Object.keys(o.userData).length))) animated.add(o);
    }
    if (model && model.muzzle && model.muzzle.isObject3D) animated.add(model.muzzle);

    // 2) Pro Elternknoten: statische Meshes mit gleichem Material verschmelzen.
    const merged = new Set();
    let saved = 0;
    for (const parent of nodes) {
      const groups = new Map();
      for (const child of parent.children) {
        if (!child.isMesh || child.isInstancedMesh || child.isSkinnedMesh) continue;
        if (animated.has(child) || merged.has(child)) continue;
        if (Array.isArray(child.material)) continue;
        const key = child.material.uuid;
        if (!groups.has(key)) groups.set(key, []);
        groups.get(key).push(child);
      }
      for (const list of groups.values()) {
        if (list.length < 2) continue;
        parent.updateMatrixWorld(true);
        const parts = list.map(m => { m.updateMatrix(); return { geo: m.geometry, matrix: m.matrix.clone(), mesh: m }; });
        const out = mergeInto(THREE, parts);
        const mesh = new THREE.Mesh(out, list[0].material);
        mesh.castShadow = list.some(m => m.castShadow);
        mesh.receiveShadow = list.some(m => m.receiveShadow);
        mesh.name = 'merged';
        for (const m of list) { parent.remove(m); merged.add(m); m.geometry.dispose(); }
        parent.add(mesh);
        saved += list.length - 1;
      }
    }
    return saved;
  }

  return { optimizeCharacter: optimizeCharacter };
})();