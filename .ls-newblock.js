  // ---------------------------------------------------------------------------
  // Material-Signaturen (Teilen gleicher Materialien + Farb-Batching)
  // ---------------------------------------------------------------------------
  // Zwei Materialien mit gleicher Signatur sehen im Shader identisch aus und
  // dürfen sich ein Material teilen. Für das Farb-Batching bleibt `color`
  // außen vor: Materialien, die sich NUR in der Farbe unterscheiden, werden
  // über Vertex-Farben (color * Vertexfarbe, wie im Standard-Shader) in EINEM
  // Mesh gebündelt. Name, uuid und userData gehören nicht zur Signatur.
  const MAT_SIG_PROPS = [
    'roughness', 'metalness', 'emissive', 'emissiveIntensity',
    'opacity', 'transparent', 'alphaTest', 'alphaHash', 'side', 'shadowSide',
    'depthWrite', 'depthTest', 'depthFunc', 'blending', 'blendSrc', 'blendDst', 'blendEquation',
    'premultipliedAlpha', 'vertexColors', 'flatShading', 'fog', 'toneMapped', 'wireframe',
    'polygonOffset', 'polygonOffsetFactor', 'polygonOffsetUnits', 'dithering', 'alphaToCoverage',
    'forceSinglePass', 'envMapIntensity', 'reflectivity', 'refractionRatio', 'combine',
    'clearcoat', 'clearcoatRoughness', 'transmission', 'thickness', 'ior', 'sheen', 'sheenRoughness',
    'specularIntensity', 'iridescence', 'iridescenceIOR', 'iridescenceThicknessRange',
    'anisotropy', 'anisotropyRotation', 'dispersion', 'attenuationDistance', 'attenuationColor',
    'map', 'alphaMap', 'normalMap', 'normalScale', 'normalMapType', 'bumpMap', 'bumpScale',
    'displacementMap', 'displacementScale', 'displacementBias', 'roughnessMap', 'metalnessMap',
    'aoMap', 'aoMapIntensity', 'emissiveMap', 'lightMap', 'lightMapIntensity',
    'envMap', 'specularMap', 'gradientMap', 'clearcoatMap', 'clearcoatRoughnessMap', 'clearcoatNormalMap',
    'clearcoatNormalScale', 'transmissionMap', 'thicknessMap', 'sheenColor', 'sheenColorMap',
    'sheenRoughnessMap', 'specularIntensityMap', 'specularColor', 'specularColorMap',
    'iridescenceMap', 'iridescenceThicknessMap', 'anisotropyMap',
    'clipShadows', 'stencilWrite', 'stencilFunc', 'stencilRef', 'stencilWriteMask', 'stencilFuncMask',
    'stencilFail', 'stencilZFail', 'stencilZPass'
  ];
  const MAT_UV_PROPS = [
    'map', 'alphaMap', 'normalMap', 'bumpMap', 'displacementMap', 'roughnessMap', 'metalnessMap',
    'aoMap', 'emissiveMap', 'lightMap', 'specularMap', 'clearcoatMap', 'clearcoatRoughnessMap',
    'clearcoatNormalMap', 'transmissionMap', 'thicknessMap', 'sheenColorMap', 'sheenRoughnessMap',
    'specularIntensityMap', 'specularColorMap', 'iridescenceMap', 'iridescenceThicknessMap',
    'anisotropyMap', 'gradientMap', 'envMap'
  ];
  function materialSignature(m, skipColor) {
    let s = m.type;
    for (let i = 0; i < MAT_SIG_PROPS.length; i++) {
      const k = MAT_SIG_PROPS[i];
      if (skipColor && k === 'color') continue;
      const val = m[k];
      if (val === undefined || val === null) continue;
      if (val.isColor) s += '|' + k + '=' + val.getHex();
      else if (val.isTexture) s += '|' + k + '=' + val.uuid;
      else if (val.isVector2 || val.isVector3 || val.isVector4) s += '|' + k + '=' + val.x + ',' + val.y + (val.z !== undefined ? ',' + val.z : '');
      else if (val.isMatrix3) s += '|' + k + '=' + val.elements.join(',');
      else if (Array.isArray(val)) s += '|' + k + '=' + val.join(',');
      else if (typeof val === 'number') s += '|' + k + '=' + (Math.round(val * 1e5) / 1e5);
      else if (typeof val === 'boolean' || typeof val === 'string') s += '|' + k + '=' + val;
    }
    return s;
  }
  function materialNeedsUv(m) {
    for (let i = 0; i < MAT_UV_PROPS.length; i++) if (m[MAT_UV_PROPS[i]]) return true;
    return false;
  }

  // ---------------------------------------------------------------------------
  // Kleine Merge-Helfer für ungebackene Gruppen (Landmarken, Pulte, Live-Rollen)
  // ---------------------------------------------------------------------------
  // Meshes unterhalb von rootObj mit ihrer Lage relativ zu rootObj einsammeln.
  function collectRelativeMeshes(T, rootObj) {
    rootObj.updateMatrixWorld(true);
    const inv = new T.Matrix4().copy(rootObj.matrixWorld).invert();
    const out = [];
    rootObj.traverse(function (o) {
      if (o === rootObj || !o.isMesh) return;
      if (o.isInstancedMesh || !o.geometry || !o.geometry.attributes || !o.geometry.attributes.position) return;
      if (Array.isArray(o.material) || !o.material) return;
      out.push({ mesh: o, mat: o.material, matrix: new T.Matrix4().multiplyMatrices(inv, o.matrixWorld) });
    });
    return out;
  }

  // Verschmilzt Meshes desselben Materials (Lage relativ zu target) zu einem Mesh.
  // Dreiecksreihenfolge wird bei negativem Matrix-Determinanten umgekehrt.
  function mergeRelativeMeshes(T, target, items, material, name) {
    let total = 0;
    const parts = [];
    const v = new T.Vector3();
    for (let k = 0; k < items.length; k++) {
      const it = items[k];
      const geo = it.mesh.geometry;
      const pos = geo.attributes.position;
      if (!pos) continue;
      const nor = geo.attributes.normal || null;
      const uv = geo.attributes.uv || null;
      const indexed = !!geo.index;
      const count = indexed ? geo.index.count : pos.count;
      if (!(count > 0)) continue;
      const flip = it.matrix.determinant() < 0;
      const P = new Float32Array(count * 3);
      const N = new Float32Array(count * 3);
      const U = new Float32Array(count * 2);
      const n3 = new T.Matrix3().getNormalMatrix(it.matrix);
      const index = indexed ? geo.index : null;
      for (let i = 0; i < count; i++) {
        let o = i;
        if (flip) {
          const base = i - (i % 3);
          const r = i % 3;
          o = base + (r === 0 ? 2 : r === 1 ? 1 : 0);
        }
        const vi = index ? index.getX(o) : o;
        v.fromBufferAttribute(pos, vi).applyMatrix4(it.matrix);
        P[i * 3] = v.x; P[i * 3 + 1] = v.y; P[i * 3 + 2] = v.z;
        if (nor) { v.fromBufferAttribute(nor, vi).applyMatrix3(n3).normalize(); N[i * 3] = v.x; N[i * 3 + 1] = v.y; N[i * 3 + 2] = v.z; }
        else N[i * 3 + 1] = 1;
        if (uv) { U[i * 2] = uv.getX(vi); U[i * 2 + 1] = uv.getY(vi); }
      }
      parts.push({ P: P, N: N, U: U, count: count });
      total += count;
    }
    if (!total) return null;
    const P = new Float32Array(total * 3), N = new Float32Array(total * 3), U = new Float32Array(total * 2);
    let o = 0;
    for (let i = 0; i < parts.length; i++) {
      const p = parts[i];
      P.set(p.P, o * 3); N.set(p.N, o * 3); U.set(p.U, o * 2);
      o += p.count;
    }
    const g = new T.BufferGeometry();
    g.setAttribute('position', new T.BufferAttribute(P, 3));
    g.setAttribute('normal', new T.BufferAttribute(N, 3));
    g.setAttribute('uv', new T.BufferAttribute(U, 2));
    g.computeBoundingBox();
    g.computeBoundingSphere();
    const mesh = new T.Mesh(g, material);
    mesh.name = name || material.name || 'Lichtspiel_Merge';
    mesh.castShadow = false;
    mesh.receiveShadow = true;
    target.add(mesh);
    for (let i = 0; i < items.length; i++) {
      const m = items[i].mesh;
      if (m.parent) m.parent.remove(m);
    }
    return mesh;
  }

  // Ganzen Teilbaum nach Material zusammenfassen (Live-Rollen des Projektors).
  function mergeSubtreeByMaterial(T, rootObj) {
    const list = collectRelativeMeshes(T, rootObj);
    const byMat = new Map();
    for (let i = 0; i < list.length; i++) {
      const k = list[i].mat.uuid;
      if (!byMat.has(k)) byMat.set(k, []);
      byMat.get(k).push(list[i]);
    }
    byMat.forEach(function (items) {
      if (items.length > 1) mergeRelativeMeshes(T, rootObj, items, items[0].mat, items[0].mesh.name);
    });
    // Schattenwurf der kleinen Live-Teile bringt in der Dämmer-Map nichts und
    // kostet je Mesh einen Shadow-Pass-Draw.
    rootObj.traverse(function (o) { if (o.isMesh) o.castShadow = false; });
  }

  // Ungebackene Gruppe (Landmarken, Pulte) kompaktieren: gleiche Materialien
  // teilen, gleiche Materialien zusammenfassen – aber nie unter minMeshes
  // (Test-Mindestzahlen der Originalgruppen bleiben erhalten). Meshes mit
  // ExtrudeGeometry bleiben einzeln (keepExtrude: Pultgehäuse zählt im Test).
  function compactKeepGroup(T, group, opts) {
    if (!group || !group.traverse) return 0;
    opts = opts || {};
    const minMeshes = opts.minMeshes != null ? opts.minMeshes : 0;
    const noShare = opts.noShare || null;
    const keepExtrude = !!opts.keepExtrude;
    const list = collectRelativeMeshes(T, group);
    function locked(it) {
      return keepExtrude && it.mesh.geometry && it.mesh.geometry.type === 'ExtrudeGeometry';
    }
    // 1) Gleiche sichtbare Materialien teilen.
    const canon = new Map();
    for (let i = 0; i < list.length; i++) {
      const it = list[i];
      const mat = it.mat;
      if (locked(it)) continue;
      if (noShare && noShare.has(mat)) continue;
      if (mat.isShaderMaterial || mat.isRawShaderMaterial) continue;
      const sig = materialSignature(mat, false);
      let c = canon.get(sig);
      if (!c) { canon.set(sig, mat); c = mat; }
      if (c !== mat) { it.mesh.material = c; it.mat = c; }
    }
    // 2) Meshes mit gleichem Material zusammenfassen, solange die Mindestzahl bleibt.
    const buckets = new Map();
    for (let i = 0; i < list.length; i++) {
      if (locked(list[i])) continue;
      const k = list[i].mat.uuid;
      if (!buckets.has(k)) buckets.set(k, []);
      buckets.get(k).push(list[i]);
    }
    let total = list.length;
    const groups = [];
    buckets.forEach(function (items) { if (items.length > 1) groups.push(items); });
    groups.sort(function (a, b) { return b.length - a.length; });
    for (let gi = 0; gi < groups.length; gi++) {
      const items = groups[gi];
      const allowed = total - minMeshes;
      if (allowed <= 0) break;
      const save = Math.min(items.length - 1, allowed);
      if (save <= 0) continue;
      const merged = mergeRelativeMeshes(T, group, items.slice(0, save + 1), items[0].mat, items[0].mesh.name);
      if (merged) total -= save;
    }
    if (opts.noShadow !== false) {
      group.traverse(function (o) { if (o.isMesh) o.castShadow = false; });
    }
    return total;
  }

  // ---------------------------------------------------------------------------
  // Statisches Backen (Draw-Call-Reduktion, Bauart wie tiefbecken.js/faltbuch.js)
  // ---------------------------------------------------------------------------
  // Der Builder klont je Variante EINEN Prototyp (Klone teilen Geometrie,
  // Materialien und Texturen) und verschmilzt danach alle statischen Meshes zu
  // einem Mesh je Material-Bündel. Dabei gilt:
  //   · Gleiche Material-Signatur → ein gemeinsames Material (spart Bündel).
  //   · Materialien, die sich nur in der Farbe unterscheiden, werden über
  //     Vertex-Farben gebündelt (Farbe exakt wie material.color, im Shader
  //     dasselbe Ergebnis) – aus vielen Farbtöpfen wird ein Draw-Call.
  //   · Pulsierende/animierte Materialien (noShareMats: pulses, Atelierlicht)
  //     bleiben eigenständig, damit ihre emissiveIntensity-Animation erhalten
  //     bleibt.
  //   · UV: Materialien mit Textur bekommen immer UVs (fehlende = 0,0 wie der
  //     WebGL-Standardwert), Materialien ohne Textur verlieren die UVs –
  //     so lassen sich vorher getrennte Bündel zusammenlegen.
  //   · Schatten: gebackene Meshes senden keinen Schatten (castShadow = false,
  //     receiveShadow = true). Der Shadow-Pass der Dämmer-Map ist im
  //     Pixelvergleich nicht sichtbar, kostete aber je Bündel einen Draw.
  // Nicht gebacken werden Meshes mit userData.noBake – die Builder markiert
  // vorher den ganzen Teilbaum der keepGroups. Meshes mit negativem
  // Matrix-Determinanten bekommen beim Lesen eine umgekehrte Dreiecksreihen-
  // folge. Schlägt das Backen fehl, bleibt der Baum stehen.
  function bakeWorld(T, root, noShareMats) {
    const invRoot = new T.Matrix4().copy(root.matrixWorld).invert();
    const buckets = new Map();
    const batches = new Map();
    const v = new T.Vector3();
    const m4 = new T.Matrix4();
    const n3 = new T.Matrix3();
    const instM = new T.Matrix4();
    const tmpM = new T.Matrix4();

    function resolveBatch(material) {
      if (!material) return null;
      if (noShareMats && noShareMats.has(material)) return null;
      if (material.isShaderMaterial || material.isRawShaderMaterial) return null;
      if (material.vertexColors) return null;
      const key = materialSignature(material, true);
      let info = batches.get(key);
      if (!info) {
        const hex = material.color ? material.color.getHex() : 0xffffff;
        info = { key: key, mat: material, colors: new Set([hex]), batchMat: null };
        batches.set(key, info);
      } else if (material.color) {
        info.colors.add(material.color.getHex());
      }
      return info;
    }

    function batchMaterial(info) {
      if (!info.batchMat) {
        const bm = info.mat.clone();
        bm.name = info.mat.name || '';
        if (bm.color) bm.color.setRGB(1, 1, 1);
        bm.vertexColors = true;
        bm.customProgramCacheKey = undefined;
        bm.needsUpdate = true;
        info.batchMat = bm;
      }
      return info.batchMat;
    }

    function readPart(mesh, matrix, material, start, count, indexed) {
      if (!material || !(count > 0)) return;
      const geo = mesh.geometry;
      const pos = geo.attributes.position;
      if (!pos) return;
      const nor = geo.attributes.normal || null;
      const uv = geo.attributes.uv || null;
      const col = geo.attributes.color || null;
      const flip = matrix.determinant() < 0;
      const info = resolveBatch(material);
      const matId = info ? 'B:' + info.key : 'M:' + material.uuid;
      const useU = materialNeedsUv(material);
      const useCol = !!material.vertexColors;
      const sig = (nor ? 'n' : '-') + (useU ? 'u' : '-') + (useCol ? 'c' : '-');
      const order = mesh.renderOrder || 0;
      const key = matId + '|' + order + '|' + sig;
      let b = buckets.get(key);
      if (!b) {
        b = { material: material, info: info, order: order, nor: !!nor, uv: useU, col: useCol, parts: [], total: 0 };
        buckets.set(key, b);
      }
      const P = new Float32Array(count * 3);
      const N = nor ? new Float32Array(count * 3) : null;
      const U = useU ? new Float32Array(count * 2) : null;
      const C = useCol ? new Float32Array(count * 3) : null;
      const tint = info ? (material.color ? [material.color.r, material.color.g, material.color.b] : [1, 1, 1]) : null;
      const Tn = tint ? new Float32Array(count * 3) : null;
      n3.getNormalMatrix(matrix);
      const index = indexed ? geo.index : null;
      for (let i = 0; i < count; i++) {
        let o = i;
        if (flip) {
          const base = i - (i % 3);
          const r = i % 3;
          o = base + (r === 0 ? 2 : r === 1 ? 1 : 0);
        }
        const vi = index ? index.getX(start + o) : (start + o);
        v.fromBufferAttribute(pos, vi).applyMatrix4(matrix);
        P[i * 3] = v.x; P[i * 3 + 1] = v.y; P[i * 3 + 2] = v.z;
        if (N) {
          v.fromBufferAttribute(nor, vi).applyMatrix3(n3).normalize();
          N[i * 3] = v.x; N[i * 3 + 1] = v.y; N[i * 3 + 2] = v.z;
        }
        if (U) {
          if (uv) { U[i * 2] = uv.getX(vi); U[i * 2 + 1] = uv.getY(vi); }
        }
        if (C) {
          if (col) { C[i * 3] = col.getX(vi); C[i * 3 + 1] = col.getY(vi); C[i * 3 + 2] = col.getZ(vi); }
          else { C[i * 3] = 1; C[i * 3 + 1] = 1; C[i * 3 + 2] = 1; }
        }
        if (Tn) { Tn[i * 3] = tint[0]; Tn[i * 3 + 1] = tint[1]; Tn[i * 3 + 2] = tint[2]; }
      }
      b.parts.push({ P: P, N: N, U: U, C: C, T: Tn, count: count });
      b.total += count;
    }

    root.traverse(function (o) {
      if (!o.isMesh) return;
      if (o.userData && o.userData.noBake) return;
      const geo = o.geometry;
      if (!geo || !geo.attributes || !geo.attributes.position) return;
      m4.multiplyMatrices(invRoot, o.matrixWorld);
      const indexed = !!geo.index;
      if (Array.isArray(o.material)) {
        const groups = (geo.groups && geo.groups.length)
          ? geo.groups
          : [{ start: 0, count: indexed ? geo.index.count : geo.attributes.position.count, materialIndex: 0 }];
        for (let gi = 0; gi < groups.length; gi++) {
          const gr = groups[gi];
          const mat = o.material[gr.materialIndex == null ? 0 : gr.materialIndex];
          readPart(o, m4, mat, gr.start, gr.count, indexed);
        }
        return;
      }
      const full = indexed ? geo.index.count : geo.attributes.position.count;
      if (o.isInstancedMesh) {
        for (let i = 0; i < o.count; i++) {
          o.getMatrixAt(i, instM);
          tmpM.multiplyMatrices(m4, instM);
          readPart(o, tmpM, o.material, 0, full, indexed);
        }
        return;
      }
      readPart(o, m4, o.material, 0, full, indexed);
    });

    const merged = new T.Group();
    merged.name = 'Lichtspiel10_Gebaeude';
    buckets.forEach(function (b) {
      const total = b.total;
      if (!total) return;
      const useTint = !!(b.info && b.info.colors.size > 1);
      const material = useTint ? batchMaterial(b.info) : b.material;
      const P = new Float32Array(total * 3);
      const N = b.nor ? new Float32Array(total * 3) : null;
      const U = b.uv ? new Float32Array(total * 2) : null;
      const C = (b.col || useTint) ? new Float32Array(total * 3) : null;
      let o = 0;
      for (let i = 0; i < b.parts.length; i++) {
        const p = b.parts[i];
        P.set(p.P, o * 3);
        if (N && p.N) N.set(p.N, o * 3);
        if (U && p.U) U.set(p.U, o * 2);
        if (C) {
          const src = b.col ? p.C : p.T;
          if (src) C.set(src, o * 3);
          else C.fill(1, o * 3, (o + p.count) * 3);
        }
        o += p.count;
      }
      const g = new T.BufferGeometry();
      g.setAttribute('position', new T.BufferAttribute(P, 3));
      if (N) g.setAttribute('normal', new T.BufferAttribute(N, 3));
      if (U) g.setAttribute('uv', new T.BufferAttribute(U, 2));
      if (C) g.setAttribute('color', new T.BufferAttribute(C, 3));
      g.computeBoundingBox();
      g.computeBoundingSphere();
      const mesh = new T.Mesh(g, material);
      mesh.name = 'Lichtspiel_' + (material.name || 'Material');
      mesh.castShadow = false;
      mesh.receiveShadow = true;
      mesh.renderOrder = b.order;
      merged.add(mesh);
    });
    return merged;
  }
