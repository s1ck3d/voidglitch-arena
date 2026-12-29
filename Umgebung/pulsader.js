// Pulsader – Level 7, Capture the Flag (CTF), URL ?map=pulsader – Karten-Builder.
//
// Vertrag wie Umgebung/nachtprobe.js / wolkenarchiv.js (window.Wueste.build):
//   window.Pulsader.build(T, scene, assets) -> {
//     group, items, obstacles, solids, ladders, playerRadius, update,
//     heightAt, bounds, spawns, flags, flagPoints, ctf,
//     id, mapId, name, title, level, lobbyEntry
//   }
//
// Achsen: Konzept x → Spiel x, Konzept z → Spiel z, Konzept y → Spiel y.
// Nord = −z, Süd = +z, West = −x, Ost = +x. Hülle 96 × 64 m: x −48…+48, z −32…+32
// (Vergrößerung Level 7: doppelte Grundfläche, Höhen unverändert).
//
// Die 14 Bausteine liegen in Models/js/pulsader/ und kommen über das klassische
// Bündel Umgebung/assets/pulsader-assets.bundle.js als window.PULSADER_ASSETS
// (Ursprung unten mittig, y = 0 = Modellstandfläche; Ausnahmen: Klangkern —
// Ursprung mittig an der Unterseite, die Kartenhöhe setzt der Aufrufer;
// Kantenlicht — Ursprung im Mittelpunkt). Größere Varianten entstehen beim
// Platzieren auf den Klonen: Rückenrampe (z ×2 → 12 m), Klangkern (x/z ×2),
// Flaggensockel (x/z ×2), Depottor (x ×2 → 8 m), Flankenresonator (x ×2 → 4 m).
//
// Boden: 24 × 16 Schiefergrund-Kacheln à 4 × 4 m (Oberkante y = 0,25, FLOOR_Y).
// Alle übrigen Bausteine stehen um 0,25 m angehoben. Das Rückenplateau liegt
// 2 m über dem Boden (PLATEAU_Y = 2,25).
//
// Layout (verdoppelt; Konzept/Level7-Pulsader-Konzept.md, spielerisch um 180°
// gespiegelt):
//   Mitte  Rücken: sechs Rückenblöcke x −12…+12, z −2…+2 (Plateau y = 2,25),
//          West-Rampe x −24…−12 (Variante a, steigt nach +x, 12 m lang, 1:6)
//          und Ost-Rampe x +12…+24 (Variante b, steigt nach −x). Massive
//          Basis, kein Durchgang. Kantenlicht an Plateau- und Rampenkanten;
//          Klangkern als Überhang-Landmarke bei (0, 0) auf y = 7,5.
//   Nord   Kamm z ≈ −22/−25,5: fünf versetzte Flankenrippen, gezackter
//          Flankenresonator (Variante a) an der Nordwand (0, −30,8).
//   Süd    Sieb z ≈ +22/+25,5: 180°-Spiegel des Kamms, gelochter Resonator
//          (Variante b) an der Südwand (0, +30,8).
//   Querung bei x ≈ ±26…±28: freier Nord-Süd-Korridor zwischen Depot-Tor (x = ±34)
//          und Rampenfuß (x = ±24), markiert von vier Querungssteinen (±25,4, ±5,4).
//   Depots Flaggen bei (−40, 0) [eisblau, Dreieck] und (+40, 0) [rosa,
//          Doppelstrich] auf dem Flaggensockel, Depottor bei x = ±34 (6,4 m licht),
//          hoher Schieferschirm vor der Flagge (±38,1) gegen Sicht vom Rücken.
//   Spawns West (−44, ±10) und (−40, ±16), Ost gespiegelt (+44, ∓10) und (+40, ∓16);
//          je Gruppe eine Spawnblende bei (∓37,6, ±13,0) und ein hoher
//          Schieferschirm am Ausgang (∓36,8, ±8,0). Ausgänge: Flanke und Depot.
//
// Texturen: Die zehn Bausteine ohne eigene Textur (depottor, flaggensockel,
// flankenresonator, flankenrippe, kantenlicht, klangkern, knieblock,
// querungsstein, schieferschirm, spawnblende) bekommen in getProto eine
// gemeinsame Gesteinskorn-DataTexture (Pulsader_Gesteinskorn) auf alle nicht
// leuchtenden Standardmaterialien; fehlende UVs werden per Box-Projektion ergänzt.
//
// CTF: flags/flagPoints = [{ id:'eisblau', team:'eisblau', symbol:'triangle',
//   x:−40, y:0,43, z:0, r:2,2, … }, { id:'rosa', team:'rosa', symbol:'double-line',
//   x:+40, y:0,43, z:0, r:2,2, … }] (y = Standfläche der Flagge auf dem Sockel,
//   footY = 0,25 = Fuß des Sockels). ctf bündelt denselben Inhalt.
(function (window) {
  'use strict';

  const BOUNDS = { minX: -48, maxX: 48, minZ: -32, maxZ: 32 };
  const MAP_ID = 'pulsader';
  const LEVEL = 7;
  const PLAYER_RADIUS = 0.45;
  const FLOOR_Y = 0.25;    // Oberkante der Schiefergrund-Kacheln
  const RIDGE_H = 2.0;     // Plateauhöhe über dem Boden (Konzept: 2 m)
  const PLATEAU_Y = FLOOR_Y + RIDGE_H; // 2,25
  const SOUNDCORE_Y = 7.5; // Unterkante des Klangkerns (über dem Boost-Sprung)
  const WALL_H = 5.0;      // Felswand: 5 m hoch
  const TILE = 4;
  const COLS = 24;         // 24 × 4 m = 96 m
  const ROWS = 16;         // 16 × 4 m = 64 m
  const RAMP_LEN = 12;     // Rampenlänge in x (doppelt: zwei 12-m-Rampen)
  const RAMP_HALF_Z = 2;   // Rampenbreite 4 m (z −2…+2)
  const RAMP_SLOPE = RIDGE_H / RAMP_LEN; // 1/6: 2 m über 12 m
  const GATE_X = 34;       // Depottor bei x = ±34
  const PLINTH_TOP = FLOOR_Y + 0.18; // Flaggensockel 0,18 m hoch
  const FLAG_RADIUS = 2.2; // Aufnahme-/Interaktionsradius um den Sockel

  // Lobby-/Menü-Eintrag (Level 7, CTF).
  const LOBBY_ENTRY = {
    id: MAP_ID,
    param: 'map=' + MAP_ID,
    level: LEVEL,
    title: 'Pulsader',
    subtitle: 'Aufgebrochene Gesteinsfalte',
    mode: 'ctf',
    size: '96 × 64 m',
    spawns: 8,
    flags: 2,
  };

  // Feste CTF-Basen (Fuß des Flaggensockels): West = eisblaues Dreieck,
  // Ost = rosa Doppelstrich (Konzept: Form und Farbe unterscheiden die Teams).
  const FLAG_DEFS = [
    { id: 'eisblau', team: 'eisblau', name: 'Eisblau', symbol: 'triangle', color: '#ff3b30', x: -40, z: 0, yaw: Math.PI / 2 },
    { id: 'rosa', team: 'rosa', name: 'Rosa', symbol: 'double-line', color: '#2f8cff', x: 40, z: 0, yaw: -Math.PI / 2 },
  ];

  // Fast schwarze Gesteinsfalte: dunkles Graphitblau statt Mond-Teal; Rim in
  // mattem Kaltblau (atmos.js kennt kein Preset für diese Karte → setRimColor).
  // Limettengrün bleibt den Leuchtlinien und Bruchkanten der Modelle vorbehalten –
  // ein grüner Rim würde Boden und Wände flächig grün einfärben.
  const RIM = { color: 0x93a9d6, intensity: 0.27, power: 3.3 };
  // Dunstfarbe = Horizontlinie des Nachthimmels (Indigoblau); die Ferne
  // (Gebirgskamm) taucht darin weich unter, die Spielfläche bleibt klar.
  const SKY_COLOR = 0x1a2238;
  const BG_COLOR = 0x0a0c15;
  const FOG_DENSITY = 0.0086;

  // Spawnpunkte: je vier pro Team hinter den Spawnblenden. West blickt nach
  // Osten (+x, yaw +π/2), Ost nach Westen (−x, yaw −π/2); 180°-Spiegel:
  // (x, z, yaw) → (−x, −z, yaw + π).
  const SPAWN_DEFS = [
    { x: -44, z: -10, yaw: Math.PI / 2 },   // West, Nordwest-Gruppe (Süd-Anker)
    { x: -40, z: -16, yaw: Math.PI / 2 },   // West, Nordwest-Gruppe (Nord-Anker)
    { x: -44, z: 10, yaw: Math.PI / 2 },    // West, Südwest-Gruppe
    { x: -40, z: 16, yaw: Math.PI / 2 },
    { x: 44, z: 10, yaw: -Math.PI / 2 },    // Ost, Südost-Gruppe (Spiegel von −44, −10)
    { x: 40, z: 16, yaw: -Math.PI / 2 },    // Ost, Südost-Gruppe (Spiegel von −40, −16)
    { x: 44, z: -10, yaw: -Math.PI / 2 },   // Ost, Nordost-Gruppe
    { x: 40, z: -16, yaw: -Math.PI / 2 },
  ];

  // ---------------------------------------------------------------------------
  // Textur-Nachholung für die zehn Bausteine ohne eigene Textur
  // ---------------------------------------------------------------------------
  // Gemeinsame, nahtlos kachelnde Gesteinskorn-DataTexture (128 × 128, Grauwerte
  // 0,78…1,0): periodisches Wert-Rauschen in drei Oktaven plus dunkle Adern.
  // Sie wird als map auf alle nicht leuchtenden MeshStandardMaterialien ohne
  // eigene Textur gelegt (Leuchtlinien mit emissive bleiben unangetastet).
  // Fehlende oder zu grobe UVs (Freiform-/Extrusionsflächen) werden durch eine
  // Box-Projektion in Metern ersetzt (eine Kachel ≈ 1,7 m), damit das Korn auf
  // allen Bausteinen gleich groß ist.
  const GRAIN_TEXTURE_NAME = 'Pulsader_Gesteinskorn';
  const GRAIN_UV_SCALE = 0.6;
  let grainTextureCache = null;

  function makeGrainTexture(T) {
    if (grainTextureCache) return grainTextureCache;
    const N = 128;
    const data = new Uint8Array(N * N * 4);
    function hash(ix, iz) {
      const s = Math.sin(ix * 127.1 + iz * 311.7 + 0.37) * 43758.5453;
      return s - Math.floor(s);
    }
    function vnoise(x, z, period) {
      const xi = Math.floor(x), zi = Math.floor(z);
      const xf = x - xi, zf = z - zi;
      const sx = xf * xf * (3 - 2 * xf), sz = zf * zf * (3 - 2 * zf);
      const x0 = ((xi % period) + period) % period, x1 = (x0 + 1) % period;
      const z0 = ((zi % period) + period) % period, z1 = (z0 + 1) % period;
      const a = hash(x0, z0), b = hash(x1, z0), c = hash(x0, z1), d = hash(x1, z1);
      return a + (b - a) * sx + (c - a) * sz + (a - b - c + d) * sx * sz;
    }
    for (let z = 0; z < N; z++) {
      for (let x = 0; x < N; x++) {
        const u = x / N, v = z / N;
        const n = 0.5 * vnoise(u * 8, v * 8, 8) + 0.3 * vnoise(u * 16, v * 16, 16) + 0.2 * vnoise(u * 32, v * 32, 32);
        let val = 0.86 + 0.14 * n;
        const vein = Math.abs(vnoise(u * 4 + 3.1, v * 4 + 1.7, 4) - 0.5);
        if (vein < 0.04) val *= 0.74 + 0.26 * (vein / 0.04);
        const c = Math.max(0, Math.min(255, Math.round(val * 255)));
        const i = (z * N + x) * 4;
        data[i] = c; data[i + 1] = c; data[i + 2] = c; data[i + 3] = 255;
      }
    }
    const tex = new T.DataTexture(data, N, N, T.RGBAFormat);
    tex.name = GRAIN_TEXTURE_NAME;
    tex.wrapS = T.RepeatWrapping;
    tex.wrapT = T.RepeatWrapping;
    tex.magFilter = T.LinearFilter;
    tex.minFilter = T.LinearMipmapLinearFilter;
    tex.generateMipmaps = true;
    if (T.SRGBColorSpace && 'colorSpace' in tex) tex.colorSpace = T.SRGBColorSpace;
    tex.needsUpdate = true;
    grainTextureCache = tex;
    return tex;
  }

  // Box-Projektion in Metern (ersetzt vorhandene UVs, idempotent je Geometrie).
  function applyGrainUV(T, geo) {
    if (!geo || geo.userData.pulsaderGrainUv) return;
    const pos = geo.attributes.position, nor = geo.attributes.normal;
    if (!pos || !nor) return;
    const uv = new Float32Array(pos.count * 2);
    for (let i = 0; i < pos.count; i++) {
      const nx = Math.abs(nor.getX(i)), ny = Math.abs(nor.getY(i)), nz = Math.abs(nor.getZ(i));
      let u, v;
      if (ny >= nx && ny >= nz) { u = pos.getX(i); v = pos.getZ(i); }        // oben/unten
      else if (nx >= nz) { u = pos.getZ(i); v = pos.getY(i); }               // +X/−X
      else { u = pos.getX(i); v = pos.getY(i); }                             // +Z/−Z
      uv[i * 2] = u * GRAIN_UV_SCALE;
      uv[i * 2 + 1] = v * GRAIN_UV_SCALE;
    }
    geo.setAttribute('uv', new T.BufferAttribute(uv, 2));
    geo.userData.pulsaderGrainUv = true;
  }

  // Legt die Gesteinskorn-Textur auf alle passenden Materialien eines Prototyps.
  function applyProtoTextures(T, proto) {
    if (!proto || !proto.traverse) return 0;
    const tex = makeGrainTexture(T);
    let added = 0;
    proto.traverse(function (o) {
      if (!o.isMesh || !o.geometry) return;
      const mats = Array.isArray(o.material) ? o.material : [o.material];
      let touched = false;
      for (let k = 0; k < mats.length; k++) {
        const m = mats[k];
        if (!m || !m.isMeshStandardMaterial || m.map) continue;
        if (m.transparent || (m.opacity != null && m.opacity < 1)) continue;
        const e = m.emissive;
        const eInt = m.emissiveIntensity != null ? m.emissiveIntensity : 1;
        if (e && (e.r + e.g + e.b) * eInt > 0.12) continue; // Leuchtmaterial
        if (!e || (e.r + e.g + e.b) > 0.12) continue;
        m.map = tex;
        m.userData = m.userData || {};
        m.userData.grainTexture = GRAIN_TEXTURE_NAME;
        m.needsUpdate = true;
        added++;
        touched = true;
      }
      if (touched) applyGrainUV(T, o.geometry);
    });
    return added;
  }

  // ---------------------------------------------------------------------------
  // Statisches Backen (Draw-Call-Reduktion, gleiche Bauart wie wolkenarchiv.js)
  // ---------------------------------------------------------------------------
  // Der Builder klont je Variante EINEN Prototyp (Klone teilen Geometrie,
  // Materialien und Texturen) und verschmilzt danach alle statischen Meshes je
  // Material (+ Attribut-/Schatten-Signatur) zu einem Mesh. Nicht gebacken
  // werden Meshes mit userData.noBake und die Gruppen in keepGroups (Klangkern,
  // Lichthalter). Die Puls-Animation der Flankenresonatoren läuft über die
  // geteilten Materialien der Prototypen weiter, auch wenn deren Meshes gebacken
  // sind. Meshes mit negativem Matrix-Determinanten (gespiegelte Variante b des
  // Resonators, Rückseiten-Gruppen mit scale.z = −1) bekommen beim Lesen eine
  // umgekehrte Dreiecksreihenfolge, damit die Flächennachseite nach dem Backen
  // stimmt (three dreht das Culling nur bei negativer Determinante).
  // Schlägt das Backen fehl, bleibt der Baum einfach stehen.
  function bakeWorld(T, root) {
    const invRoot = new T.Matrix4().copy(root.matrixWorld).invert();
    const buckets = new Map();
    const v = new T.Vector3();
    const m4 = new T.Matrix4();
    const n3 = new T.Matrix3();
    const instM = new T.Matrix4();
    const tmpM = new T.Matrix4();

    function readPart(mesh, matrix, material, start, count, indexed) {
      if (!material || !(count > 0)) return;
      const geo = mesh.geometry;
      const pos = geo.attributes.position;
      if (!pos) return;
      const nor = geo.attributes.normal || null;
      const uv = geo.attributes.uv || null;
      const col = geo.attributes.color || null;
      const flip = matrix.determinant() < 0;
      const sig = (nor ? 'n' : '-') + (uv ? 'u' : '-') + (col ? 'c' : '-');
      const cast = mesh.castShadow ? 1 : 0;
      const recv = mesh.receiveShadow ? 1 : 0;
      const order = mesh.renderOrder || 0;
      const key = material.uuid + '|' + cast + recv + '|' + order + '|' + sig;
      let b = buckets.get(key);
      if (!b) {
        b = { material: material, cast: cast, recv: recv, order: order, nor: !!nor, uv: !!uv, col: !!col, parts: [], total: 0 };
        buckets.set(key, b);
      }
      const P = new Float32Array(count * 3);
      const N = nor ? new Float32Array(count * 3) : null;
      const U = uv ? new Float32Array(count * 2) : null;
      const C = col ? new Float32Array(count * 3) : null;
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
        if (U) { U[i * 2] = uv.getX(vi); U[i * 2 + 1] = uv.getY(vi); }
        if (C) { C[i * 3] = col.getX(vi); C[i * 3 + 1] = col.getY(vi); C[i * 3 + 2] = col.getZ(vi); }
      }
      b.parts.push({ P: P, N: N, U: U, C: C, count: count });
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
    merged.name = 'Pulsader07_Gebaeude';
    buckets.forEach(function (b) {
      const total = b.total;
      if (!total) return;
      const P = new Float32Array(total * 3);
      const N = b.nor ? new Float32Array(total * 3) : null;
      const U = b.uv ? new Float32Array(total * 2) : null;
      const C = b.col ? new Float32Array(total * 3) : null;
      let o = 0;
      for (let i = 0; i < b.parts.length; i++) {
        const p = b.parts[i];
        P.set(p.P, o * 3);
        if (N) N.set(p.N, o * 3);
        if (U) U.set(p.U, o * 2);
        if (C) C.set(p.C, o * 3);
        o += p.count;
      }
      const g = new T.BufferGeometry();
      g.setAttribute('position', new T.BufferAttribute(P, 3));
      if (N) g.setAttribute('normal', new T.BufferAttribute(N, 3));
      if (U) g.setAttribute('uv', new T.BufferAttribute(U, 2));
      if (C) g.setAttribute('color', new T.BufferAttribute(C, 3));
      g.computeBoundingBox();
      g.computeBoundingSphere();
      const mesh = new T.Mesh(g, b.material);
      mesh.name = 'Pulsader_' + (b.material.name || 'Material');
      mesh.castShadow = !!b.cast;
      mesh.receiveShadow = !!b.recv;
      mesh.renderOrder = b.order;
      merged.add(mesh);
    });
    return merged;
  }

  // Fast schwarze Gesteinsfalte: die Standardlichter der Szene (Hemisphäre,
  // Sonne, Fill) dimmen und kühl einfärben, bevor die eigenen Lichter dazukommen.
  // Die Spielfläche bleibt lesbar (Deckungskanten, Schatten), niemand wird von
  // einem großen Leuchtfeld überstrahlt.
  function tuneLights(scene) {
    scene.traverse(function (o) {
      if (o.isHemisphereLight) {
        o.color.setHex(0x8a97c6);
        o.groundColor.setHex(0x1e1a2b);
        o.intensity = 0.98;
      } else if (o.isDirectionalLight) {
        if (o.castShadow) { o.color.setHex(0xdae0f8); o.intensity = 1.8; }
        else { o.color.setHex(0x7462a6); o.intensity = 0.4; }
      }
    });
  }

  // Ganzen Teilbaum vom Backen ausnehmen (animierte Gruppen, Partikel, Himmel).
  function markNoBake(obj) {
    obj.traverse(function (o) { o.userData.noBake = true; });
  }

  // Weicher Radialpunkt als Canvas-Textur (Partikel).
  function makeDotTexture(T, stops) {
    let cv;
    try { cv = document.createElement('canvas'); } catch (_) { return null; }
    cv.width = 64; cv.height = 64;
    const ctx = cv.getContext('2d');
    const gr = ctx.createRadialGradient(32, 32, 0, 32, 32, 32);
    for (let i = 0; i < stops.length; i++) gr.addColorStop(stops[i][0], stops[i][1]);
    ctx.fillStyle = gr;
    ctx.fillRect(0, 0, 64, 64);
    const tex = new T.CanvasTexture(cv);
    tex.name = 'Pulsader_Punkt';
    if (T.SRGBColorSpace !== undefined) tex.colorSpace = T.SRGBColorSpace;
    tex.needsUpdate = true;
    return tex;
  }

  // Nachthimmel: Verlauf von fast schwarzem Blau im Zenit zu Indigo am
  // Horizont (Canvas 8 × 256, Kugel von innen, unverfoggt).
  function makeSkyTexture(T) {
    let cv;
    try { cv = document.createElement('canvas'); } catch (_) { return null; }
    cv.width = 8; cv.height = 256;
    const ctx = cv.getContext('2d');
    const gr = ctx.createLinearGradient(0, 0, 0, 256);
    gr.addColorStop(0.00, '#05060c');
    gr.addColorStop(0.24, '#0a0e1c');
    gr.addColorStop(0.38, '#10172b');
    gr.addColorStop(0.46, '#182036');
    gr.addColorStop(0.495, '#1c263f');
    gr.addColorStop(0.515, '#232e4c');
    gr.addColorStop(0.56, '#141a2c');
    gr.addColorStop(1.00, '#0a0c14');
    ctx.fillStyle = gr;
    ctx.fillRect(0, 0, 8, 256);
    const tex = new T.CanvasTexture(cv);
    tex.name = 'Pulsader_Himmel';
    if (T.SRGBColorSpace !== undefined) tex.colorSpace = T.SRGBColorSpace;
    tex.magFilter = T.LinearFilter;
    tex.minFilter = T.LinearFilter;
    tex.needsUpdate = true;
    return tex;
  }

  // Lichtvorhang der Ferne: senkrechte Limetten-/Teal-Streifen, die nach oben
  // und an den Rändern ausblenden (Canvas 128 × 64, RGBA).
  function makeAuroraTexture(T) {
    let cv;
    try { cv = document.createElement('canvas'); } catch (_) { return null; }
    const W = 128, H = 64;
    cv.width = W; cv.height = H;
    const ctx = cv.getContext('2d');
    const img = ctx.createImageData(W, H);
    for (let y = 0; y < H; y++) {
      const v = 1 - y / (H - 1); // 0 unten, 1 oben
      for (let x = 0; x < W; x++) {
        const u = x / (W - 1);
        const edge = Math.pow(Math.max(0, Math.sin(Math.PI * u)), 0.8);
        const prof = Math.pow(Math.max(0, Math.sin(Math.PI * Math.min(1, 0.15 + v * 0.95))), 1.6);
        const streak = 0.42 + 0.58 * Math.pow(Math.abs(Math.sin(u * 37 + Math.sin(u * 9) * 2.2) * Math.sin(u * 13 + 1.3)), 0.7);
        const a = Math.max(0, Math.min(1, edge * prof * streak));
        const r = Math.round((0.16 + 0.62 * v) * 255);
        const g = Math.round((0.84 + 0.14 * v) * 255);
        const b = Math.round((0.72 - 0.5 * v) * 255);
        const i = (y * W + x) * 4;
        img.data[i] = r; img.data[i + 1] = g; img.data[i + 2] = b;
        img.data[i + 3] = Math.round(a * 255);
      }
    }
    ctx.putImageData(img, 0, 0);
    const tex = new T.CanvasTexture(cv);
    tex.name = 'Pulsader_Lichtvorhang';
    if (T.SRGBColorSpace !== undefined) tex.colorSpace = T.SRGBColorSpace;
    tex.wrapS = T.ClampToEdgeWrapping;
    tex.wrapT = T.ClampToEdgeWrapping;
    tex.needsUpdate = true;
    return tex;
  }

  // ---------------------------------------------------------------------------
  // Karten-Builder
  // ---------------------------------------------------------------------------
  function build(T, scene, A) {
    if (!T || !scene) throw new Error('Pulsader.build: THREE und scene werden benötigt.');
    if (!A || !A.schiefergrund || !A.felswand || !A.rueckenblock) {
      throw new Error('Pulsader.build: window.PULSADER_ASSETS fehlt (pulsader-assets.bundle.js noch nicht geladen?).');
    }

    // Vor dem Einfügen der eigenen Lichter: Grundstimmung der Szene setzen.
    try { tuneLights(scene); } catch (_) { /* Lichtstimmung ist optional */ }

    const root = new T.Group();
    root.name = 'Pulsader07_Welt';

    const solids = [];     // Bewegung/Schüsse: shape box/ramp/cyl (yaw, top, far)
    const obstacles = [];  // Fahrzeug-/Rover-Kollision: { x, z, r, kind }
    const items = [];      // keine interaktiven Module unter den 14 Bausteinen
    const ladders = [];
    const flags = [];      // zwei CTF-Flaggenpunkte (Eisblau West, Rosa Ost)
    const protoCache = new Map();
    const keepGroups = [];

    // --- Solid-/Obstacle-Helfer -----------------------------------------------
    // far ist Pflicht: game.js filtert Solids vorab über die Distanz zum
    // Mittelpunkt (firstHit/supportAt nutzen s.far, sonst s.r).
    function solidBox(cx, cz, hx, hz, top, opts) {
      const s = Object.assign({
        shape: 'box', x: cx, z: cz, yaw: 0, hx: hx, hz: hz, top: top,
        far: Math.hypot(hx, hz),
      }, opts || {});
      solids.push(s);
      return s;
    }
    function solidCyl(cx, cz, r, top, opts) {
      const s = Object.assign({ shape: 'cyl', x: cx, z: cz, r: r, walkR: r, top: top, far: r }, opts || {});
      if (s.walkR > s.far) s.far = s.walkR;
      solids.push(s);
      return s;
    }
    // Rampe: Höhe = y0 + slopeX·lx + slopeZ·lz in lokalen Koordinaten (Drehung yaw).
    function solidRamp(cx, cz, y0, yaw, slopeX, slopeZ, hx, hz, opts) {
      const s = Object.assign({
        shape: 'ramp', x: cx, z: cz, yaw: yaw || 0, y0: y0, slopeX: slopeX, slopeZ: slopeZ,
        hx: hx, hz: hz, far: Math.hypot(hx, hz),
      }, opts || {});
      solids.push(s);
      return s;
    }
    // Box in lokalen Gruppenkoordinaten (Drehung yaw, wie THREE.rotation.y).
    function solidLocalBox(cx, cz, yaw, lx, lz, hx, hz, top, opts) {
      const c = Math.cos(yaw || 0), sn = Math.sin(yaw || 0);
      return solidBox(cx + lx * c + lz * sn, cz - lx * sn + lz * c, hx, hz, top, Object.assign({ yaw: yaw || 0 }, opts));
    }
    // Rechteckigen Blocker für den Rover mit Kreisen belegen.
    function obstacleBox(cx, cz, yaw, hx, hz, kind) {
      const along = hx >= hz;
      const halfLen = along ? hx : hz;
      const halfWid = along ? hz : hx;
      const r = Math.max(0.6, halfWid + 0.08);
      const offset = Math.max(0, halfLen - r);
      const n = offset > 0 ? Math.max(2, Math.ceil((2 * offset) / (r * 1.2)) + 1) : 1;
      const c = Math.cos(yaw || 0), s = Math.sin(yaw || 0);
      for (let i = 0; i < n; i++) {
        const t = n === 1 ? 0 : (-1 + (2 * i) / (n - 1)) * offset;
        const lx = along ? t : 0, lz = along ? 0 : t;
        obstacles.push({ x: cx + lx * c + lz * s, z: cz - lx * s + lz * c, r: r, kind: kind });
      }
    }
    function localToWorldXZ(cx, cz, yaw, lx, lz) {
      const c = Math.cos(yaw || 0), s = Math.sin(yaw || 0);
      return [cx + lx * c + lz * s, cz - lx * s + lz * c];
    }
    // 180°-Spiegelung eines Bausteins um die Kartenmitte (x, z, yaw) →
    // (−x, −z, yaw + π); Team-/Stilvarianten tauschen a ↔ b.
    function swapVariant(v) { return v === 'a' ? 'b' : 'a'; }

    // --- Platzieren: ein Prototyp je (Baustein, Variante), Klone teilen Materialien
    function getProto(kind, factory, variant) {
      const key = kind + '|' + (variant == null ? '' : variant);
      let proto = protoCache.get(key);
      if (!proto) {
        if (typeof factory !== 'function') throw new Error('Pulsader.build: Asset fehlt: ' + kind);
        proto = variant == null ? factory() : factory(variant);
        applyProtoTextures(T, proto);
        protoCache.set(key, proto);
      }
      return proto;
    }
    // Klon ohne die Nutzdaten des Prototyps: userData kann Material-Verweise
    // (userData.pulse) und Update-Funktionen tragen, die Object3D.copy per JSON
    // verlieren bzw. nicht serialisieren würde.
    function cloneProto(proto) {
      const saved = proto.userData;
      proto.userData = {};
      let g;
      try { g = proto.clone(true); } finally { proto.userData = saved; }
      return g;
    }
    function place(factory, kind, x, z, yaw, opts) {
      opts = opts || {};
      const proto = getProto(kind, factory, opts.variant);
      const g = cloneProto(proto);
      g.position.set(x, opts.y != null ? opts.y : 0, z);
      g.rotation.y = yaw || 0;
      if (opts.scale != null) {
        if (Array.isArray(opts.scale)) g.scale.set(opts.scale[0], opts.scale[1], opts.scale[2]);
        else g.scale.setScalar(opts.scale);
      }
      root.add(g);
      if (opts.keep) keepGroups.push(g);
      return g;
    }
    // 180°-Paar: platziert ein Set-Dressing-Stück im Westen (bzw. an einer
    // beliebigen Stelle) und seinen um die Kartenmitte gespiegelten Zwilling
    // (x, z, yaw) → (−x, −z, yaw + π) mit getauschter Variante a ↔ b.
    function paired(factory, kind, x, z, yaw, opts) {
      opts = opts || {};
      const v = opts.variant == null ? 'a' : opts.variant;
      const g1 = place(factory, kind, x, z, yaw || 0, Object.assign({}, opts, { variant: v }));
      const g2 = place(factory, kind, -x, -z, (yaw || 0) + Math.PI, Object.assign({}, opts, { variant: swapVariant(v) }));
      return [g1, g2];
    }
    // Kollisionspaar für zylindrische Set-Dressing-Stücke: Solid + Rover-Kreis,
    // Zwillings-Solid mit yaw = π (180°-Spiegel).
    function decorCyl(x, z, r, top, obsR, kind) {
      solidCyl(x, z, r, top, { yaw: 0, decor: kind });
      solidCyl(-x, -z, r, top, { yaw: Math.PI, decor: kind });
      obstacles.push({ x: x, z: z, r: obsR, kind: kind });
      obstacles.push({ x: -x, z: -z, r: obsR, kind: kind });
    }
    // Kollisionspaar für quaderförmige Set-Dressing-Stücke (Solid + Rover-Kreise).
    function decorBox(x, z, yaw, hx, hz, top, kind) {
      solidBox(x, z, hx, hz, top, { yaw: yaw, decor: kind });
      solidBox(-x, -z, hx, hz, top, { yaw: yaw + Math.PI, decor: kind });
      obstacleBox(x, z, yaw, hx, hz, kind);
      obstacleBox(-x, -z, yaw + Math.PI, hx, hz, kind);
    }

    // =========================================================================
    // 1 · Boden: 24 × 16 Schiefergrund-Kacheln à 4 m (Oberkante y = 0,25)
    // =========================================================================
    // Variante 'b' (Brombeeradern mit schwachen Limettenspitzen) markiert die
    // beiden Flankenzeilen z = ±22 und die Querungskacheln vor den Toren (±30, ±2);
    // die übrigen 348 Kacheln bleiben mattes Graphit (Variante 'a').
    for (let i = 0; i < COLS; i++) {
      for (let j = 0; j < ROWS; j++) {
        const tx = -48 + TILE / 2 + i * TILE;
        const tz = -32 + TILE / 2 + j * TILE;
        const marked = Math.abs(tz) === 22 || (Math.abs(tx) === 30 && Math.abs(tz) === 2);
        place(A.schiefergrund, 'schiefergrund', tx, tz, 0, { y: 0, variant: marked ? 'b' : 'a' });
      }
    }

    // =========================================================================
    // 2 · Felswand-Ring um die Karte (80 Module à 4 × 5 × 0,8 m)
    // =========================================================================
    // Frontseite (+z) zeigt zur Karte: Nord yaw 0, Süd π, West +π/2, Ost −π/2.
    const WALL_TOP = FLOOR_Y + WALL_H;
    for (let i = 0; i < 24; i++) {
      const cx = -46 + i * 4;
      place(A.felswand, 'felswand', cx, -32, 0, { y: FLOOR_Y, variant: i % 2 === 0 ? 'a' : 'b' });
      solidBox(cx, -32, 2, 0.4, WALL_TOP, { wall: true, walk: false, outerWall: true });
      place(A.felswand, 'felswand', cx, 32, Math.PI, { y: FLOOR_Y, variant: i % 2 === 0 ? 'b' : 'a' });
      solidBox(cx, 32, 2, 0.4, WALL_TOP, { wall: true, walk: false, outerWall: true });
    }
    for (let j = 0; j < 16; j++) {
      const cz = -30 + j * 4;
      place(A.felswand, 'felswand', -48, cz, Math.PI / 2, { y: FLOOR_Y, variant: j % 2 === 0 ? 'a' : 'b' });
      // yaw ±π/2 dreht die lokale Länge (hx = 2) entlang z; die Tiefe (hz = 0,4)
      // liegt in x: Westwand x −48,4…−47,6, Ostwand x 47,6…48,4 (Innenfläche ±47,6).
      solidBox(-48, cz, 2, 0.4, WALL_TOP, { yaw: Math.PI / 2, wall: true, walk: false, outerWall: true });
      place(A.felswand, 'felswand', 48, cz, -Math.PI / 2, { y: FLOOR_Y, variant: j % 2 === 0 ? 'b' : 'a' });
      solidBox(48, cz, 2, 0.4, WALL_TOP, { yaw: -Math.PI / 2, wall: true, walk: false, outerWall: true });
    }

    // =========================================================================
    // 3 · Mitte: Rücken aus Plateau (6 Rückenblöcke) und zwei 12-m-Rampen
    // =========================================================================
    // Plateau 24 × 4 m (x −12…+12, z −2…+2), 2 m hoch, massiv – kein Durchgang.
    const RIDGE_BLOCKS = [[-10, 'a'], [-6, 'b'], [-2, 'a'], [2, 'b'], [6, 'a'], [10, 'b']];
    for (const [bx, variant] of RIDGE_BLOCKS) {
      place(A.rueckenblock, 'rueckenblock', bx, 0, 0, { y: FLOOR_Y, variant: variant });
      solidBox(bx, 0, 2, 2, PLATEAU_Y, { ridge: true });
      obstacleBox(bx, 0, 0, 2, 2, 'ridge');
    }

    // West-Rampe: Variante 'a' steigt lokal von z = −3 (y = 0) nach z = +3 (y = 2).
    // Größere Variante: Klon in lokaler z-Richtung ×2 → 12 m lang, Steigung 1:6.
    // yaw +π/2 dreht die lokale +z-Richtung nach +x → Anstieg von x = −24 auf
    // x = −12 (Rampenmitte −18). Solid: y0 = 1,25 in der Mitte, Steigung 1/6 nach +x.
    const westRamp = place(A.rueckenrampe, 'rueckenrampe', -18, 0, Math.PI / 2, { y: FLOOR_Y, variant: 'a' });
    westRamp.scale.set(1, 1, 2);
    solidRamp(-18, 0, FLOOR_Y + RIDGE_H / 2, Math.PI / 2, 0, RAMP_SLOPE, RAMP_HALF_Z, RAMP_LEN / 2, { ramp: true, ridgeRamp: true });
    obstacleBox(-18, 0, 0, RAMP_LEN / 2, RAMP_HALF_Z, 'ridge-ramp');
    // Ost-Rampe: 180°-Spiegel, Variante 'b' mit Abriebspuren; yaw −π/2 dreht
    // +z nach −x → Anstieg von x = +24 auf x = +12 (Rampenmitte +18).
    const eastRamp = place(A.rueckenrampe, 'rueckenrampe', 18, 0, -Math.PI / 2, { y: FLOOR_Y, variant: 'b' });
    eastRamp.scale.set(1, 1, 2);
    solidRamp(18, 0, FLOOR_Y + RIDGE_H / 2, -Math.PI / 2, 0, RAMP_SLOPE, RAMP_HALF_Z, RAMP_LEN / 2, { ramp: true, ridgeRamp: true });
    obstacleBox(18, 0, 0, RAMP_LEN / 2, RAMP_HALF_Z, 'ridge-ramp');

    // Kantenlicht (2 × 0,08 × 0,12 m, Linsen oben): an den Plateau-Längskanten
    // durchgehend (Variante a, 12 Leisten je Kante), an den Rampen-Seitenkanten
    // unterbrochen (Variante b, 6 Leisten je Rampe und Seite), um atan(1/6)
    // geneigt, damit die Leiste auf der Lauffläche liegt.
    const EDGE_TILT = Math.atan(RAMP_SLOPE);
    function placeEdge(x, z, y, yaw, tilt, variant) {
      const g = place(A.kantenlicht, 'kantenlicht', x, z, yaw, { y: y, variant: variant });
      g.rotation.z = tilt;
      return g;
    }
    for (let i = 0; i < 12; i++) {
      const ex = -11 + i * 2; // −11, −9, …, 11
      placeEdge(ex, 1.88, PLATEAU_Y + 0.04, 0, 0, 'a');
      placeEdge(-ex, -1.88, PLATEAU_Y + 0.04, Math.PI, 0, 'a');
    }
    for (const ex of [13, 15, 17, 19, 21, 23]) {
      const hWest = FLOOR_Y + (24 - ex) / RAMP_LEN * RIDGE_H; // West-Rampe bei x = −ex
      const hEast = FLOOR_Y + (24 - ex) / RAMP_LEN * RIDGE_H; // Ost-Rampe bei x = +ex
      // West-Rampe steigt nach +x (Tilt +E an der Süd-, −E an der Nordkante mit yaw π).
      placeEdge(-ex, 1.88, hWest + 0.04, 0, EDGE_TILT, 'b');
      placeEdge(-ex, -1.88, hWest + 0.04, Math.PI, -EDGE_TILT, 'b');
      // Ost-Rampe: 180°-Spiegel (steigt nach −x).
      placeEdge(ex, 1.88, hEast + 0.04, 0, -EDGE_TILT, 'b');
      placeEdge(ex, -1.88, hEast + 0.04, Math.PI, EDGE_TILT, 'b');
    }

    // Klangkern: abgehängte Landmarke über der Rückenmitte (0, 0). Der Baukörper
    // ist 2,6 m hoch (Ursprung an der Unterseite) und hängt bei y = 7,5 – über
    // dem Scheitel eines Boost-Sprungs (2,25 + 2,95 + Körperhöhe) und damit
    // außerhalb des Laufraums. Größere Variante: Klon horizontal ×2 (5,2 m breit).
    // Nicht klonen: das Modell trägt userData.update(t) (Puls der Ringe, Kristall
    // dreht und atmet) und bleibt ungebacken.
    const soundCore = A.klangkern('b');
    applyProtoTextures(T, soundCore);
    soundCore.position.set(0, SOUNDCORE_Y, 0);
    soundCore.scale.set(2, 1, 2);
    root.add(soundCore);
    keepGroups.push(soundCore);

    // =========================================================================
    // 4 · Depots (West Eisblau, Ost Rosa): Sockel, Flagge, Tor, Sichtschirm
    // =========================================================================
    const lightHolder = new T.Group();
    lightHolder.name = 'Pulsader07_Lichter';
    root.add(lightHolder);
    keepGroups.push(lightHolder);

    function addDepot(def) {
      const west = def.x < 0;
      const variant = west ? 'a' : 'b';
      // Front (+z lokal) zeigt zur Kartenmitte: Ost-West-Achse, yaw ±π/2.
      const yaw = west ? Math.PI / 2 : -Math.PI / 2;
      const teamLight = west ? 0x7fc9ff : 0xff7fb8;

      // 4a · Flaggensockel (1,6 × 0,18 × 1,6 m), Ursprung unten mittig.
      // Größere Variante: Klon horizontal ×2 → 3,2 × 3,2 m. Begehbar (18 cm
      // Stufe), AufnahmeRadius 2,2 m um den Sockel.
      const sockel = place(A.flaggensockel, 'flaggensockel', def.x, def.z, yaw, { y: FLOOR_Y, variant: variant });
      sockel.scale.set(2, 1, 2);
      solidBox(def.x, def.z, 1.6, 1.6, PLINTH_TOP, { plinth: true, team: def.team });
      obstacles.push({ x: def.x, z: def.z, r: 1.6, kind: 'plinth' });

      // 4b · Depottor (4 × 3,2 × 0,8 m) bei x = ±34, Front zur Kartenmitte.
      // Größere Variante: Klon in lokaler x-Richtung ×2 → 8 m breit, lichtes
      // Maß 6,4 × 2,66 m; nur die beiden Pfosten blockieren (lokal x = ±3,6:
      // 0,8 breit in x, 0,8 tief in z).
      const gx = west ? -GATE_X : GATE_X;
      const tor = place(A.depottor, 'depottor', gx, def.z, yaw, { y: FLOOR_Y, variant: variant });
      tor.scale.set(2, 1, 1);
      for (const s of [-1, 1]) {
        const p = localToWorldXZ(gx, def.z, yaw, s * 3.6, 0);
        solidBox(p[0], p[1], 0.4, 0.4, FLOOR_Y + 2.66, { yaw: yaw, wall: true, walk: false, gatePost: true });
        obstacles.push({ x: p[0], z: p[1], r: 0.9, kind: 'gate' });
      }

      // 4c · Hoher Schieferschirm vor der Flagge (1,8 × 2,45 × 0,8 m) bei
      // x = ±38,1, Breite entlang z: unterbricht die Sicht vom Rücken auf die
      // Flagge; der Zugang führt um seine Enden (z ≈ ±1,4).
      const sx = west ? -38.1 : 38.1;
      place(A.schieferschirm, 'schieferschirm', sx, def.z, yaw, { y: FLOOR_Y, variant: variant });
      solidBox(sx, def.z, 0.9, 0.4, FLOOR_Y + 2.45, { yaw: yaw, wall: true, tall: true, flagScreen: true });
      obstacleBox(sx, def.z, yaw, 0.9, 0.4, 'flag-screen');

      // 4d · Teamlicht am Depot (dezent, markiert die Basis).
      const light = new T.PointLight(teamLight, 10, 16, 2);
      light.name = 'Pulsader_Depotlicht_' + def.team;
      light.position.set(def.x - (west ? -2.8 : 2.8), 2.6, def.z);
      lightHolder.add(light);

      // 4e · CTF-Flaggenpunkt (Fuß des Sockels = def.x, FLOOR_Y, def.z).
      flags.push({
        id: def.id,
        team: def.team,
        name: def.name,
        symbol: def.symbol,
        color: def.color,
        x: def.x,
        y: PLINTH_TOP,   // Standfläche der Flagge auf dem Sockel
        z: def.z,
        footY: FLOOR_Y,  // Fuß des Flaggensockels
        r: FLAG_RADIUS,
        yaw: def.yaw,
        plinth: { x: def.x, z: def.z, hx: 1.6, hz: 1.6, top: PLINTH_TOP },
      });
    }
    addDepot(FLAG_DEFS[0]);
    addDepot(FLAG_DEFS[1]);

    // =========================================================================
    // 5 · Spawnblenden (4) + hohe Schieferschirme an den Spawn-Ausgängen (4)
    // =========================================================================
    // Je Team zwei Gruppen (Nord/Süd). Die Spawnblende (3,2 × 2,5 × 1,6 m) steht
    // bei x = ±37,6, z = ±13,0 mit der Breite entlang z und schirmt die Anker
    // (∓44, ±10) und (∓40, ±16) nach Osten/Westen ab. Der hohe Schieferschirm bei
    // x = ±36,8, z = ±8,0 schließt die Blende zum Tor hin ab: Ausgang nach
    // Norden/Süden = nahe Flanke, um das Schirmende zum Depot = Flagge.
    for (const side of [-1, 1]) {
      const west = side < 0;
      const variant = west ? 'a' : 'b';
      const yaw = west ? Math.PI / 2 : -Math.PI / 2;
      for (const zs of [-1, 1]) {
        const sx = side * 37.6, sz = zs * 13.0;
        place(A.spawnblende, 'spawnblende', sx, sz, yaw, { y: FLOOR_Y, variant: variant });
        solidBox(sx, sz, 1.6, 0.3, FLOOR_Y + 2.5, { yaw: yaw, wall: true, walk: false, spawnScreen: true });
        obstacleBox(sx, sz, yaw, 1.6, 0.3, 'spawn-screen');

        const cx = side * 36.8, cz = zs * 8.0;
        place(A.schieferschirm, 'schieferschirm', cx, cz, yaw, { y: FLOOR_Y, variant: variant });
        solidBox(cx, cz, 0.9, 0.4, FLOOR_Y + 2.45, { yaw: yaw, wall: true, tall: true, spawnCover: true });
        obstacleBox(cx, cz, yaw, 0.9, 0.4, 'spawn-cover');
      }
    }

    // =========================================================================
    // 6 · Nord (Kamm) und Süd (Sieb): Flankenrippen und Flankenresonatoren
    // =========================================================================
    // Fünf versetzte Flankenrippen (4 × 1,55 × 1,2 m) im Norden; die Südseite
    // ist der 180°-Spiegel. Durchgänge: Rippe–Nordwand 4,8 m, zwischen den
    // Rippenenden ≥ 3,5 m – die Route wird nie unter 2,4 m verengt. Die Stirn
    // (+z lokal) zeigt zur Laufspur.
    const PERIMETER_RIBS = [
      [-17, -25.5, 0, 'a'],
      [-2, -19.5, 0, 'b'],
      [13, -25.5, 0, 'a'],
      [-29.5, -19.5, 0, 'b'],
      [25, -19.5, 0, 'b'],
    ];
    for (const [rx, rz, yaw, v] of PERIMETER_RIBS) {
      place(A.flankenrippe, 'flankenrippe', rx, rz, yaw, { y: FLOOR_Y, variant: v });
      solidBox(rx, rz, 2.0, 0.6, FLOOR_Y + 1.55, { yaw: yaw, cover: true, rib: true });
      obstacleBox(rx, rz, yaw, 2.0, 0.6, 'rib');
      const mx = -rx, mz = -rz, myaw = yaw + Math.PI, mv = swapVariant(v);
      place(A.flankenrippe, 'flankenrippe', mx, mz, myaw, { y: FLOOR_Y, variant: mv });
      solidBox(mx, mz, 2.0, 0.6, FLOOR_Y + 1.55, { yaw: myaw, cover: true, rib: true });
      obstacleBox(mx, mz, myaw, 2.0, 0.6, 'rib');
    }

    // Flankenresonator (2 × 3,5 × 1,2 m), außerhalb der Laufspur an der Wand;
    // größere Variante: Klon in lokaler x-Richtung ×2 → 4 m breit.
    // Nord = gezackter Kamm (Variante a, yaw 0), Süd = gelochtes Sieb
    // (Variante b, yaw π, 180°-Spiegel). Beide pulsieren über userData.update.
    const resN = place(A.flankenresonator, 'flankenresonator', 0, -30.8, 0, { y: FLOOR_Y, variant: 'a' });
    resN.scale.set(2, 1, 1);
    solidBox(0, -30.8, 2.0, 0.6, FLOOR_Y + 3.5, { wall: true, walk: false, resonator: true });
    obstacleBox(0, -30.8, 0, 2.0, 0.6, 'resonator');
    const resS = place(A.flankenresonator, 'flankenresonator', 0, 30.8, Math.PI, { y: FLOOR_Y, variant: 'b' });
    resS.scale.set(2, 1, 1);
    solidBox(0, 30.8, 2.0, 0.6, FLOOR_Y + 3.5, { wall: true, walk: false, resonator: true });
    obstacleBox(0, 30.8, Math.PI, 2.0, 0.6, 'resonator');

    // =========================================================================
    // 7 · Querungssteine (4): Marker für den Wechsel zur Mitte bei x ≈ ±26
    // =========================================================================
    // 0,6 × 1,2 × 0,6 m, seitlich am Rampenfuß (x = ±25,4, z = ±5,4); West
    // Variante a (ein Pfeil), Ost Variante b (gegabelter Pfeil).
    const JUNCTION_MARKERS = [
      [-25.4, -5.4, 'a'],
      [-25.4, 5.4, 'a'],
    ];
    for (const [jx, jz, v] of JUNCTION_MARKERS) {
      place(A.querungsstein, 'querungsstein', jx, jz, 0, { y: FLOOR_Y, variant: v });
      solidBox(jx, jz, 0.3, 0.3, FLOOR_Y + 1.2, { wall: true, walk: false, marker: true });
      obstacles.push({ x: jx, z: jz, r: 0.42, kind: 'marker' });
      const mx = -jx, mz = -jz, mv = swapVariant(v);
      place(A.querungsstein, 'querungsstein', mx, mz, 0, { y: FLOOR_Y, variant: mv });
      solidBox(mx, mz, 0.3, 0.3, FLOOR_Y + 1.2, { wall: true, walk: false, marker: true });
      obstacles.push({ x: mx, z: mz, r: 0.42, kind: 'marker' });
    }

    // =========================================================================
    // 8 · Knieblöcke (12): niedrige Deckung an den Zufahrten
    // =========================================================================
    // 2,4 × 0,95 × 0,8 m; je Hälfte sechs Blöcke: zwei flankieren den Querungs-
    // korridor (x = ±27,2, z = ±10,4, Längsrichtung z), zwei stehen am Fuß der
    // Rampen vor der Flankenzufahrt (x = ±17,2, z = ±9,2, Längsrichtung x), zwei
    // zusätzliche decken die Zufahrt zu den Spawns (x = ±33,0, z = ±22,5).
    const LOW_COVERS = [
      [-27.2, -10.4, Math.PI / 2, 'a'],
      [-27.2, 10.4, Math.PI / 2, 'a'],
      [-17.2, -9.2, 0, 'b'],
      [-17.2, 9.2, Math.PI, 'b'],
      [-33.0, -22.5, 0, 'a'],
      [-33.0, 22.5, 0, 'a'],
    ];
    for (const [kx, kz, kyaw, v] of LOW_COVERS) {
      place(A.knieblock, 'knieblock', kx, kz, kyaw, { y: FLOOR_Y, variant: v });
      solidBox(kx, kz, 1.2, 0.4, FLOOR_Y + 0.95, { yaw: kyaw, cover: true, lowCover: true });
      obstacleBox(kx, kz, kyaw, 1.2, 0.4, 'low-cover');
      const mx = -kx, mz = -kz, myaw = kyaw + Math.PI, mv = swapVariant(v);
      place(A.knieblock, 'knieblock', mx, mz, myaw, { y: FLOOR_Y, variant: mv });
      solidBox(mx, mz, 1.2, 0.4, FLOOR_Y + 0.95, { yaw: myaw, cover: true, lowCover: true });
      obstacleBox(mx, mz, myaw, 1.2, 0.4, 'low-cover');
    }

    // =========================================================================
    // 8b · Set-Dressing (Level-Ausbau): Bergbaustationen, Leitadern, Laternen,
    //      Gestein – jedes Stück mit 180°-Zwilling für faire CTF-Seiten
    // =========================================================================
    // 70/30-Verteilung: gruppiert an Tor, Rampe, Querung, Kamm/Sieb und in den
    // Wandnischen; die Laufwege (Torlinie, Flaggen-Umlauf, Querungskorridor,
    // Rippen-Durchgänge, Wandgang, Spawn-Ausgänge) bleiben unangetastet.
    // `paired(...)` setzt West-Stück + 180°-Spiegel (Variante a ↔ b).

    // --- Grubenlaternen (12): Torflanken, Depottor, Rampenfüße
    for (const [x, z] of [[-32.8, -5.0], [-32.8, 5.0], [-46.9, 6.0], [-46.9, 13.4], [-24.95, -3.55], [-24.95, 3.55]]) {
      paired(A.grubenlaterne, 'grubenlaterne', x, z, 0, { y: FLOOR_Y, variant: 'a' });
      decorCyl(x, z, 0.22, FLOOR_Y + 3.1, 0.32, 'grubenlaterne');
    }

    // --- Pulsstelen (4): Torwächter am Depottor
    for (const [x, z] of [[-36.4, -4.6], [-36.4, 4.6]]) {
      paired(A.pulsstele, 'pulsstele', x, z, 0, { y: FLOOR_Y, variant: 'a' });
      decorBox(x, z, 0, 0.45, 0.45, FLOOR_Y + 3.1, 'pulsstele');
    }

    // --- Erzkristalle (6): Nordwand-Nische, Rampenecke, Depotwand
    for (const [x, z, yaw, v] of [[-23.4, -29.4, 0.4, 'a'], [-13.6, -3.7, 1.0, 'b'], [-46.4, 10.4, 0.8, 'a']]) {
      paired(A.erzkristall, 'erzkristall', x, z, yaw, { y: FLOOR_Y, variant: v });
      decorCyl(x, z, 0.42, FLOOR_Y + 0.85, 0.55, 'erzkristall');
    }

    // --- Gesteinssäulen (2): Landmarke in der Nordwand-Nische (und Südspiegel)
    for (const [x, z, yaw, v] of [[-25.2, -28.8, 0.5, 'a']]) {
      paired(A.gesteinssaeule, 'gesteinssaeule', x, z, yaw, { y: FLOOR_Y, variant: v });
      decorCyl(x, z, 0.62, FLOOR_Y + 4.2, 0.8, 'gesteinssaeule');
    }

    // --- Erzkarren (4): Flankennische Nordwest, Wandnische Spawn-Südwest (neben
    //     dem Felszapfen; der Querungskorridor x = -30 bleibt bis zur Südwand frei)
    for (const [x, z, yaw, v] of [[-21.8, -23.2, 0.35, 'a'], [-37.6, 23.0, 0.35, 'b']]) {
      paired(A.erzkarren, 'erzkarren', x, z, yaw, { y: FLOOR_Y, variant: v });
      decorBox(x, z, yaw, 1.0, 0.5, FLOOR_Y + 1.15, 'erzkarren');
    }

    // --- Resonanztrommeln (4): Flankenpforte West, Spawn-Nische Südwest
    for (const [x, z, yaw, v] of [[-22.6, -14.4, 0.2, 'a'], [-38.8, -21.0, 0.3, 'a']]) {
      paired(A.resonanztrommel, 'resonanztrommel', x, z, yaw, { y: FLOOR_Y, variant: v });
      decorBox(x, z, yaw, 0.68, 0.48, FLOOR_Y + 1.05, 'resonanztrommel');
    }

    // --- Echohörner (4): Rippen-Durchgänge und Flankenpforte
    for (const [x, z, yaw, v] of [[-8.0, -20.2, 0.6, 'a'], [-22.8, -19.4, 0.3, 'b']]) {
      paired(A.echohorn, 'echohorn', x, z, yaw, { y: FLOOR_Y, variant: v });
      decorCyl(x, z, 0.42, FLOOR_Y + 1.6, 0.55, 'echohorn');
    }

    // --- Seismographen (4): Feldstationen in den Spawn-Ecken
    for (const [x, z, yaw, v] of [[-45.6, 23.8, 0.4, 'a'], [-45.2, -24.2, 0.9, 'b']]) {
      paired(A.seismograph, 'seismograph', x, z, yaw, { y: FLOOR_Y, variant: v });
      decorCyl(x, z, 0.38, FLOOR_Y + 1.15, 0.5, 'seismograph');
    }

    // --- Felszapfen (6): Wandnischen an Kamm/Sieb und an der Spawn-Südwand
    for (const [x, z, yaw, v] of [[-18.9, -22.4, 0.5, 'a'], [-35.8, 26.4, 0.2, 'a'], [-4.0, -29.4, 0.7, 'b']]) {
      paired(A.felszapfen, 'felszapfen', x, z, yaw, { y: FLOOR_Y, variant: v });
      decorCyl(x, z, 0.55, FLOOR_Y + 1.7, 0.7, 'felszapfen');
    }

    // --- Messpflöcke (Vermessungspfähle, kein Solid): Torzufahrt, Querung
    for (const [x, z, yaw, v] of [[-31.6, 2.0, 0.2, 'a'], [-31.6, -2.0, 1.4, 'b'], [-28.9, -13.4, 0.6, 'a'], [-28.9, 13.6, 0.6, 'a']]) {
      paired(A.messpflock, 'messpflock', x, z, yaw, { y: FLOOR_Y, variant: v });
    }

    // --- Leitadern (flache, leuchtende Bodenlinien, kollisionsfrei): führen von
    //     den Toren über die Rampe/Querung zur Mitte; 180°-Zwilling mit
    //     gleicher Variante und yaw + π.
    const VEINS = [
      // Tor → Rampenfuß (West zeigt nach Osten, Ost nach Westen)
      [-35.9, 0, Math.PI, 'a'], [-31.0, 0, 0, 'b'], [-27.2, 0, 0, 'a'],
      // Plateau: von der Mitte zu den Rampen (y = Plateauhöhe)
      [-5.5, 0, Math.PI, 'a', PLATEAU_Y],
      // Spawn-Ausgang Nord → Flanke
      [-36.0, -17.6, 0, 'b'], [-31.8, -17.6, 0, 'a'],
      // Querungskorridor West (läuft nach Süden, Gabelung zur Mitte)
      [-30.0, -14.8, -Math.PI / 2, 'b'], [-30.0, -10.8, -Math.PI / 2, 'a'], [-30.0, -6.8, -Math.PI / 2, 'b'],
      [-30.0, -2.8, -Math.PI / 2, 'a'], [-30.0, 1.2, -Math.PI / 2, 'b'], [-30.0, 5.2, -Math.PI / 2, 'a'],
    ];
    for (const [x, z, yaw, v, yy] of VEINS) {
      const yPos = yy != null ? yy : FLOOR_Y;
      place(A.leitader, 'leitader', x, z, yaw, { y: yPos, variant: v });
      place(A.leitader, 'leitader', -x, -z, yaw + Math.PI, { y: yPos, variant: v });
    }

    // --- Leuchtmoos (flache Polster, kollisionsfrei, pulsierend)
    for (const [x, z, yaw, v] of [[-31.0, -29.8, 0.3, 'a'], [-12.4, -30.2, 0.8, 'b'], [-20.2, -15.4, 0.2, 'a'],
      [-46.4, -19.0, 0.6, 'b'], [-23.8, 20.6, 0.4, 'a'], [-40.6, -27.0, 0.5, 'b']]) {
      paired(A.leuchtmoos, 'leuchtmoos', x, z, yaw, { y: FLOOR_Y, variant: v });
    }

    // --- Geröllhaufen (flache Schuttfelder, kollisionsfrei)
    for (const [x, z, yaw, v] of [[-44.2, -21.2, 0.2, 'a'], [-23.2, -29.6, 0.9, 'b'], [-19.6, -12.6, 0.1, 'a'],
      [-46.2, 16.4, 0.3, 'b'], [-27.8, 26.2, 0.5, 'a']]) {
      paired(A.geroellhaufen, 'geroellhaufen', x, z, yaw, { y: FLOOR_Y, variant: v });
    }

    // --- Ferne: Gebirgskamm außerhalb der Felswände (Kulisse, keine Kollision,
    //     Limetten-Adern pulsieren über userData.pulse der Prototypen).
    const FAR_RIDGES = [
      [0, -106, 0, 'a'], [0, 108, Math.PI, 'b'],
      [-110, 0, Math.PI / 2, 'a'], [112, 0, -Math.PI / 2, 'b'],
      [-80, -76, Math.PI / 4, 'b'], [82, 78, -3 * Math.PI / 4, 'a'],
      [78, -78, -Math.PI / 4, 'a'], [-76, 78, 3 * Math.PI / 4, 'b'],
    ];
    for (const [x, z, yaw, v] of FAR_RIDGES) place(A.fernkamm, 'fernkamm', x, z, yaw, { y: -2, variant: v, scale: 1.15 });

    // =========================================================================
    // 9 · Licht: Klangkern-Punktlicht + Depotleuchten, Spawns, Einbinden
    // =========================================================================
    // Der Klangkern leuchtet limettengrün auf Plateau und Rampen (kein großes
    // Leuchtfeld, nur ein weicher Kern über der Mitte).
    const coreLight = new T.PointLight(0xa8e63c, 20, 26, 2);
    coreLight.name = 'Pulsader_Klangkern_Licht';
    coreLight.position.set(0, SOUNDCORE_Y - 1.2, 0);
    lightHolder.add(coreLight);

    const spawns = SPAWN_DEFS.map(function (sp) { return { x: sp.x, z: sp.z, yaw: sp.yaw }; });

    // =========================================================================
    // 9b · Nachthimmel, Lichtvorhänge, Partikel (ungebacken, in keepGroups)
    // =========================================================================
    // Himmelsgewölbe (Radius 200), Sterne und zwei ferne Lichtvorhänge in
    // Limette/Teal (thematisch die Adern der Gesteinsfalte, keine Teamfarbe).
    const skyGroups = [];
    let starMat = null, ribbonS = null, ribbonN = null;
    try {
      const skyTex = makeSkyTexture(T);
      if (skyTex) {
        const skyMat = new T.MeshBasicMaterial({
          map: skyTex, side: T.BackSide, fog: false, depthWrite: false,
        });
        skyMat.name = 'Pulsader_Himmel';
        const dome = new T.Mesh(new T.SphereGeometry(200, 32, 16), skyMat);
        dome.name = 'Pulsader07_Himmel';
        dome.renderOrder = -10;
        dome.frustumCulled = false;
        dome.userData.noBake = true;
        root.add(dome);
        keepGroups.push(dome);
        skyGroups.push(dome);
      }
      // Sterne: ~220 Punkte auf der oberen Halbkugel (Radius 186–194).
      const STARS_N = 220;
      const starPos = new Float32Array(STARS_N * 3);
      for (let i = 0; i < STARS_N; i++) {
        const az = ((i * 137.508) % 360) * Math.PI / 180;
        const el = (5 + ((i * 53) % 100) / 100 * 83) * Math.PI / 180;
        const r = 186 + ((i * 29) % 100) / 100 * 8;
        starPos[i * 3] = Math.cos(el) * Math.cos(az) * r;
        starPos[i * 3 + 1] = Math.sin(el) * r;
        starPos[i * 3 + 2] = Math.cos(el) * Math.sin(az) * r;
      }
      const starGeo = new T.BufferGeometry();
      starGeo.setAttribute('position', new T.BufferAttribute(starPos, 3));
      starMat = new T.PointsMaterial({
        color: 0xcfe0ff, size: 1.5, sizeAttenuation: false, transparent: true, opacity: 0.82,
        depthWrite: false, fog: false, blending: T.AdditiveBlending,
      });
      starMat.name = 'Pulsader_Sterne';
      const stars = new T.Points(starGeo, starMat);
      stars.name = 'Pulsader07_Sterne';
      stars.frustumCulled = false;
      stars.renderOrder = -9;
      stars.userData.noBake = true;
      root.add(stars);
      keepGroups.push(stars);
      skyGroups.push(stars);

      // Zwei Lichtvorhänge: Bogen im Süden (+z) und im Norden (−z), aus
      // offenen Zylinderflächen (Radius 150 / 142, von innen sichtbar).
      const auroraTex = makeAuroraTexture(T);
      if (auroraTex) {
        function addRibbon(name, radius, height, y, thetaStart, thetaLength, color, opacity) {
          const mat = new T.MeshBasicMaterial({
            map: auroraTex, color: color, transparent: true, opacity: opacity, side: T.DoubleSide,
            blending: T.AdditiveBlending, depthWrite: false, fog: false, toneMapped: false,
          });
          mat.name = name;
          const geo = new T.CylinderGeometry(radius, radius, height, 48, 1, true, thetaStart, thetaLength);
          const mesh = new T.Mesh(geo, mat);
          mesh.name = name;
          mesh.position.y = y;
          mesh.renderOrder = -8;
          mesh.frustumCulled = false;
          mesh.userData.noBake = true;
          root.add(mesh);
          keepGroups.push(mesh);
          skyGroups.push(mesh);
          return mesh;
        }
        ribbonS = addRibbon('Pulsader07_Lichtvorhang_Sued', 150, 48, 42, -0.86, 1.72, 0xd8ffd0, 0.24);
        ribbonN = addRibbon('Pulsader07_Lichtvorhang_Nord', 142, 44, 40, Math.PI - 0.9, 1.8, 0xc2ffe6, 0.21);
      }
    } catch (e) { console.warn('[Pulsader] Himmel fehlgeschlagen:', e); }

    // Partikelgruppe: zwei sparsame Systeme (Limettenstaub am Klangkern/Rücken,
    // kühler Schieferstaub über der ganzen Falte), additiv, nebelunabhängig.
    const partGroup = new T.Group();
    partGroup.name = 'Pulsader07_Partikel';
    partGroup.userData.noBake = true;
    root.add(partGroup);
    keepGroups.push(partGroup);
    const dotTex = makeDotTexture(T, [
      [0, 'rgba(255,255,255,1)'], [0.35, 'rgba(255,255,255,0.55)'], [1, 'rgba(255,255,255,0)'],
    ]);

    const MOTES_N = 110;
    const motesBase = new Float32Array(MOTES_N * 3);
    const motesPos = new Float32Array(MOTES_N * 3);
    for (let i = 0; i < MOTES_N; i++) {
      let x, y, z;
      if (i % 5 < 3) {
        // Ring um den Klangkern über dem Rücken
        const a = (i * 2.399963) % (Math.PI * 2);
        const rr = 5.5 + (((i * 37) % 100) / 100) * 11;
        x = Math.cos(a) * rr * 1.15;
        z = Math.sin(a) * rr * 0.62;
        y = 2.8 + (((i * 71) % 100) / 100) * 5.4;
      } else {
        x = (((i * 53) % 100) / 100) * 88 - 44;
        z = (((i * 29) % 100) / 100) * 56 - 28;
        y = 0.6 + (((i * 61) % 100) / 100) * 3.2;
      }
      motesBase[i * 3] = x; motesBase[i * 3 + 1] = y; motesBase[i * 3 + 2] = z;
      motesPos[i * 3] = x; motesPos[i * 3 + 1] = y; motesPos[i * 3 + 2] = z;
    }
    const motesGeo = new T.BufferGeometry();
    motesGeo.setAttribute('position', new T.BufferAttribute(motesPos, 3));
    const motesMat = new T.PointsMaterial({
      color: 0xd9ff86, size: 0.17, map: dotTex, transparent: true, opacity: 0.5,
      blending: T.AdditiveBlending, depthWrite: false, fog: false, sizeAttenuation: true,
    });
    motesMat.name = 'Pulsader_Limettenstaub';
    const motesPts = new T.Points(motesGeo, motesMat);
    motesPts.name = 'Limettenstaub';
    motesPts.frustumCulled = false;
    partGroup.add(motesPts);

    const DUST_N = 70;
    const dustBase = new Float32Array(DUST_N * 3);
    const dustPos = new Float32Array(DUST_N * 3);
    for (let i = 0; i < DUST_N; i++) {
      dustBase[i * 3] = (((i * 61) % 100) / 100) * 92 - 46;
      dustBase[i * 3 + 1] = 1.0 + (((i * 43) % 100) / 100) * 10.5;
      dustBase[i * 3 + 2] = (((i * 17) % 100) / 100) * 60 - 30;
      dustPos[i * 3] = dustBase[i * 3]; dustPos[i * 3 + 1] = dustBase[i * 3 + 1]; dustPos[i * 3 + 2] = dustBase[i * 3 + 2];
    }
    const dustGeo = new T.BufferGeometry();
    dustGeo.setAttribute('position', new T.BufferAttribute(dustPos, 3));
    const dustMat = new T.PointsMaterial({
      color: 0xa9b8e0, size: 0.5, map: dotTex, transparent: true, opacity: 0.16,
      blending: T.AdditiveBlending, depthWrite: false, fog: false, sizeAttenuation: true,
    });
    dustMat.name = 'Pulsader_Schieferstaub';
    const dustPts = new T.Points(dustGeo, dustMat);
    dustPts.name = 'Schieferstaub';
    dustPts.frustumCulled = false;
    partGroup.add(dustPts);

    scene.add(root);
    root.updateMatrixWorld(true);

    // Puls-Animation: die (nicht in der Szene stehenden) Prototypen der
    // Flankenresonatoren halten die Update-Funktionen und teilen ihre
    // Materialien mit den Klonen (und dem gebackenen Mesh).
    const animated = [];
    ['flankenresonator|a', 'flankenresonator|b'].forEach(function (key) {
      const proto = protoCache.get(key);
      if (proto && proto.userData && typeof proto.userData.update === 'function') animated.push(proto);
    });
    // Puls-Materialien der neuen Set-Dressing-Prototypen (Erzkristalle, Adern,
    // Leitadern, Leuchtmoos, Messpflöcke …): Klone teilen die Materialien, die
    // Animation wirkt also auch nach dem Backen.
    const pulses = [];
    protoCache.forEach(function (proto) {
      proto.traverse(function (o) {
        const list = o.userData && o.userData.pulse;
        if (Array.isArray(list)) for (let i = 0; i < list.length; i++) if (list[i] && list[i].mat) pulses.push(list[i]);
      });
    });

    // Animierte Gruppen (Klangkern, Himmel, Partikel, Lichter) vor dem Backen
    // komplett ausnehmen – sonst lägen ihre Meshes zusätzlich als statische
    // Kopie im gebackenen Mesh (doppelte Draw-Calls).
    for (let i = 0; i < keepGroups.length; i++) markNoBake(keepGroups[i]);

    // =========================================================================
    // 10 · Backen, Himmel/Dunst, Rim, Rückgabe
    // =========================================================================
    let baked = null;
    try {
      root.updateMatrixWorld(true);
      baked = bakeWorld(T, root);
    } catch (err) {
      baked = null;
      if (window.console) console.warn('[Pulsader] Statisches Backen übersprungen:', err);
    }
    if (baked) {
      for (let i = root.children.length - 1; i >= 0; i--) {
        const c = root.children[i];
        if (keepGroups.indexOf(c) >= 0) continue;
        if (c.userData && c.userData.noBake) continue;
        root.remove(c);
      }
      root.add(baked);
    }
    root.updateMatrixWorld(true);

    // Nachthimmel über der Gesteinsfalte: dunkler Grundton, Indigo-Dunst, der
    // die ferne Gebirgskette weich in den Horizont taucht.
    try {
      scene.background = new T.Color(BG_COLOR);
      scene.fog = new T.FogExp2(SKY_COLOR, FOG_DENSITY);
    } catch (_) { /* Hintergrund ist optional */ }

    // Rim-Light (matte Kaltblau) für alle Standard-Materialien der Szene.
    if (window.GCAtmos) {
      try {
        window.GCAtmos.setRimColor(RIM.color, RIM.intensity, RIM.power, T);
        window.GCAtmos.applyRimToScene(scene);
        window.GCAtmos.autoAttach(scene, 2500);
      } catch (e) { console.warn('[Pulsader] Rim fehlgeschlagen:', e); }
    }

    function heightAt(x, z) { return FLOOR_Y; } // ebene Schieferfläche; Rücken/Rampen über solids

    // Ambient-Timer: leiser Takt (takt) und Glutknacken (ember).
    let taktTimer = 3.0;
    let emberTimer = 7.5;
    const coreBase = coreLight.intensity;

    function update(dt, elapsed) {
      const t = elapsed || 0;
      const step = dt || 0.016;
      // Klangkern pulsiert (Ringe, Kristall).
      if (soundCore.userData && typeof soundCore.userData.update === 'function') soundCore.userData.update(t);
      // Flankenresonatoren: Kamm / Sieb pulsieren aufwärts bzw. abwärts.
      for (let i = 0; i < animated.length; i++) animated[i].userData.update(t);
      // Puls-Materialien der Set-Dressing-Klone (Erzkristalle, Adern, Leitadern,
      // Leuchtmoos, Messpflöcke, ferne Grate).
      for (let i = 0; i < pulses.length; i++) {
        const p = pulses[i];
        p.mat.emissiveIntensity = p.base + p.amp * Math.sin(t * p.speed + p.phase);
      }
      // Klangkernlicht atmet leicht mit dem Kern.
      coreLight.intensity = coreBase + 2.6 * Math.sin(t * 1.5) + 1.0 * Math.sin(t * 3.7 + 0.8);
      // Lichtvorhänge: sanftes Atmen und langsames Wandern.
      if (ribbonS) {
        ribbonS.material.opacity = 0.23 + 0.06 * Math.sin(t * 0.23 + 0.4);
        ribbonS.rotation.y = t * 0.006;
      }
      if (ribbonN) {
        ribbonN.material.opacity = 0.2 + 0.05 * Math.sin(t * 0.19 + 2.1);
        ribbonN.rotation.y = -t * 0.005;
      }
      // Sterne: feines Flackern.
      if (starMat) starMat.opacity = 0.74 + 0.1 * Math.sin(t * 0.7) + 0.04 * Math.sin(t * 2.3);
      // Limettenstaub: langsames Schweben um die Ruhelage.
      {
        const arr = motesGeo.attributes.position.array;
        for (let i = 0; i < MOTES_N; i++) {
          const k = i * 3;
          arr[k] = motesBase[k] + Math.sin(t * 0.21 + i * 1.7) * 0.55;
          arr[k + 1] = motesBase[k + 1] + Math.sin(t * 0.33 + i * 0.9) * 0.5;
          arr[k + 2] = motesBase[k + 2] + Math.cos(t * 0.18 + i * 1.3) * 0.55;
        }
        motesGeo.attributes.position.needsUpdate = true;
      }
      // Schieferstaub: treibt langsam nach Osten.
      {
        const arr = dustGeo.attributes.position.array;
        for (let i = 0; i < DUST_N; i++) {
          const k = i * 3;
          let x = dustBase[k] + t * 0.24 + Math.sin(t * 0.15 + i) * 1.3;
          x = ((x + 48) % 96 + 96) % 96 - 48;
          let z = dustBase[k + 2] + t * 0.06 + Math.cos(t * 0.12 + i * 0.7) * 1.0;
          z = ((z + 32) % 64 + 64) % 64 - 32;
          arr[k] = x;
          arr[k + 1] = dustBase[k + 1] + Math.sin(t * 0.29 + i * 2.1) * 0.55;
          arr[k + 2] = z;
        }
        dustGeo.attributes.position.needsUpdate = true;
      }
      // Dezenter Ambient-Sound (sehr leise, optional): Takt ~alle 7,5 s,
      // Glutknacken ~alle 15,5 s.
      taktTimer += step;
      if (taktTimer >= 7.5) {
        taktTimer = 0;
        try { if (window.GC && window.GC.Sound) window.GC.Sound.play('takt', 0.034); } catch (_) { /* optional */ }
      }
      emberTimer += step;
      if (emberTimer >= 15.5) {
        emberTimer = 0;
        try { if (window.GC && window.GC.Sound) window.GC.Sound.play('ember', 0.04); } catch (_) { /* optional */ }
      }
    }

    const ctf = {
      enabled: true,
      mode: 'ctf',
      teams: ['eisblau', 'rosa'],
      flags: flags,
      captureRadius: FLAG_RADIUS,
    };

    return {
      group: root,
      items: items,
      obstacles: obstacles,
      solids: solids,
      ladders: ladders,
      playerRadius: PLAYER_RADIUS,
      update: update,
      heightAt: heightAt,
      bounds: BOUNDS,
      spawns: spawns,
      // CTF-Flaggenpunkte (Eisblau West, Rosa Ost).
      flags: flags,
      flagPoints: flags,
      ctf: ctf,
      // Karten-Kennung für Menü/Lobby (Level 7).
      id: MAP_ID,
      mapId: MAP_ID,
      name: LOBBY_ENTRY.subtitle,
      title: LOBBY_ENTRY.title,
      level: LEVEL,
      lobbyEntry: LOBBY_ENTRY,
    };
  }

  window.Pulsader = {
    build: build,
    BOUNDS: BOUNDS,
    id: MAP_ID,
    MAP_ID: MAP_ID,
    LEVEL: LEVEL,
    title: LOBBY_ENTRY.title,
    name: LOBBY_ENTRY.subtitle,
    lobbyEntry: LOBBY_ENTRY,
    LOBBY_ENTRY: LOBBY_ENTRY,
    FLAG_DEFS: FLAG_DEFS,
    RIM: RIM,
  };

  // Rim-Ton dieser Seite auf mattes Kaltblau setzen, sobald sie als Pulsader lädt
  // (?map=pulsader). Analog zu nachtprobe.js/wolkenarchiv.js: pulsader.js wird
  // immer geladen, daher hier die URL-Prüfung; die Szene kommt aus game.js
  // (window.MoonGame.scene) und wird kurz gepollt.
  (function () {
    if (!/([?&])map=pulsader\b/i.test(location.search)) return;
    function apply() {
      if (!window.GCAtmos) return false;
      window.GCAtmos.setRimColor(RIM.color, RIM.intensity, RIM.power);
      var g = window.MoonGame;
      if (g && g.scene) {
        window.GCAtmos.applyRimToScene(g.scene);
        window.GCAtmos.autoAttach(g.scene, 2500);
        return true;
      }
      return false;
    }
    var tries = 0;
    var timer = setInterval(function () {
      if (apply() || ++tries > 400) clearInterval(timer);
    }, 50);
  })();
})(window);
