// Wolkenarchiv – Level 6, Deathmatch, URL ?map=wolkenarchiv – Karten-Builder.
//
// Vertrag wie Umgebung/wueste.js (window.Wueste.build) bzw. Glutwerk / Insel:
//   window.Wolkenarchiv.build(T, scene, assets) -> {
//     group, items, obstacles, solids, ladders, playerRadius, update,
//     heightAt, bounds, spawns, id, mapId, name, title, level, lobbyEntry
//   }
//
// Achsen: Konzept x → Spiel x, Konzept z → Spiel z, Konzept y → Spiel y.
// Nord = −z, Süd = +z, West = −x, Ost = +x. Hülle 96 × 64 m: x −48…+48, z −32…+32
// (Vergrößerung ab Level 5: Grundfläche doppelt so groß wie im Konzept 48 × 32 m;
// alle Horizontalmaße ×2, Höhen unverändert; Prisma, Rampen und Klangbögen als
// größere Varianten über Klon-Skalierung in der Fläche, zusätzliche Sockelwände).
//
// Die 14 Bausteine liegen in Models/js/wolkenarchiv/ und kommen über das
// klassische Bündel Umgebung/assets/wolkenarchiv-assets.bundle.js als
// window.WOLKENARCHIV_ASSETS (Ursprung unten mittig, y = 0 = Modellstandfläche;
// Ausnahmen: Galeriedeck — Ursprung auf der begehbaren Oberseite; Galerierampe —
// Ursprung am unteren Ende, Steigung 0 → 2,40 m über 8 m nach +x (a) bzw. −x (b)).
//
// Boden: 96 Keramikboden-Kacheln à 8 × 8 m (12 × 8 Raster), Oberkante y = 0,20
// (FLOOR_Y). Alle übrigen Bausteine stehen um 0,20 m angehoben. Die Galerie
// liegt 2,40 m über dem Boden: Deck-Oberkante Welt-y = 2,60 (GALLERY_Y).
//
// Layout (Konzept/Level6-Wolkenarchiv-Konzept.md, alle Horizontalmaße ×2):
//   Nord   Messgalerie z ≈ −22: sechs Decks x −18…+18, Rampen x ±18…±34 (16 m),
//          Reling an beiden Längskanten, sieben versetzte Galeriesichtblenden,
//          Porzellanpfeiler als Galeriestützen vor der Deckkante.
//   Mitte  Prismensaal: Lichtprisma (0, 0) (12 × 8 m, ×2) mit massivem Sockel,
//          acht Sockelwände als Deckung rund um den Umlauf.
//   Süd    Registergang z ≈ +17…+31,8: Nordreihe (12 Module) mit Tor in der Mitte
//          (8 m) und zwei Queröffnungen bei x ≈ ±21,5, acht versetzte
//          Registerwände als Zickzackkurs, doppelter Klangbogen (8 m breit) am Tor.
//   Rand   Außenwände im 8-m-Kachelraster (40 Module), Spawnblenden + 8 Spawns,
//          Schaukästen, Wegstelen an den Abzweigen, Wolkendecke als Horizont.
(function (window) {
  'use strict';

  const BOUNDS = { minX: -48, maxX: 48, minZ: -32, maxZ: 32 };
  const MAP_ID = 'wolkenarchiv';
  const LEVEL = 6;
  const PLAYER_RADIUS = 0.45;
  const FLOOR_Y = 0.20;   // Oberkante der Keramikboden-Kacheln
  const GALLERY_Y = 2.60; // Deck-Oberkante: 0,20 + 2,40
  const GALLERY_Z = -22;
  const GALLERY_X = [-15, -9, -3, 3, 9, 15]; // 6 Decksegmente à 6 m, x −18…+18
  const RAMP_LEN = 16;    // Galerierampe ×2 in der Länge (8 m → 16 m, Steigung 2,4/16 = 0,15)
  const TILE = 8;
  const COLS = 12;        // 12 × 8 m = 96 m
  const ROWS = 8;         // 8 × 8 m = 64 m

  // Lobby-/Menü-Eintrag (Level 6).
  const LOBBY_ENTRY = {
    id: MAP_ID,
    param: 'map=' + MAP_ID,
    level: LEVEL,
    title: 'Wolkenarchiv',
    subtitle: 'Über der Wolkendecke',
    size: '96 × 64 m',
    spawns: 8,
  };

  // Rim-Ton: helles Flieder statt Teal (atmos.js kennt kein Preset für diese
  // Karte, daher setRimColor statt setMapRim).
  const RIM = { color: 0xc3b2f2, intensity: 0.44, power: 3.1 };
  // Dunstfarbe = Horizontlinie des Himmelsgewölbes (warmer Fliederton); die
  // Dichte 0,0056 lässt die Ferne (Wolkentürme, -bänke) weich verschwimmen,
  // ohne die Spielfläche auszuwaschen.
  const SKY_COLOR = 0xdac4dc;
  const FOG_DENSITY = 0.0056;

  // ---------------------------------------------------------------------------
  // Statisches Backen (Draw-Call-Reduktion, gleiche Bauart wie wueste.js)
  // ---------------------------------------------------------------------------
  // Der Builder klont je Variante EINEN Prototyp (Klone teilen Geometrie,
  // Materialien und Texturen) und verschmilzt danach alle statischen Meshes je
  // Material (+ Attribut-/Schatten-Signatur) zu einem Mesh. Nicht gebacken
  // werden Meshes mit userData.noBake (Wolkendecke) und die Animationsgruppe
  // (Lichtprisma). Schlägt das Backen fehl, bleibt der Baum einfach stehen.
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
        const vi = index ? index.getX(start + i) : (start + i);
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
    merged.name = 'Wolkenarchiv06_Gebaeude';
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
      mesh.name = 'Wolkenarchiv_' + (b.material.name || 'Material');
      mesh.castShadow = !!b.cast;
      mesh.receiveShadow = !!b.recv;
      mesh.renderOrder = b.order;
      merged.add(mesh);
    });
    return merged;
  }

  // Weiche Wolkendecke unter der Karte („Über der Wolkendecke“): nahtlose
  // Wertrausch-Textur, als weite Fläche tief unter dem Boden.
  function makeCloudTexture(T) {
    const size = 256;
    const data = new Uint8Array(size * size * 4);
    function hash(ix, iy, seed) {
      let h = Math.imul(ix, 374761393) ^ Math.imul(iy, 668265263) ^ Math.imul(seed, 1274126177);
      h = Math.imul(h ^ (h >>> 13), 1274126177);
      return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
    }
    function noise(x, y, period, seed) {
      const x0 = Math.floor(x), y0 = Math.floor(y);
      const fx = x - x0, fy = y - y0;
      const sx = fx * fx * (3 - 2 * fx), sy = fy * fy * (3 - 2 * fy);
      const w = function (a) { return ((a % period) + period) % period; };
      const a = hash(w(x0), w(y0), seed), b = hash(w(x0 + 1), w(y0), seed);
      const c = hash(w(x0), w(y0 + 1), seed), d = hash(w(x0 + 1), w(y0 + 1), seed);
      const top = a + (b - a) * sx, bot = c + (d - c) * sx;
      return top + (bot - top) * sy;
    }
    const low = [178, 170, 216], high = [246, 243, 252];
    for (let y = 0; y < size; y++) {
      for (let x = 0; x < size; x++) {
        const u = x / size, vv = y / size;
        let n = 0, amp = 0.52, total = 0, freq = 4;
        for (let o = 0; o < 5; o++) {
          n += amp * noise(u * freq, vv * freq, freq, 31 + o * 17);
          total += amp; amp *= 0.5; freq *= 2;
        }
        n /= total;
        let t = Math.min(1, Math.max(0, (n - 0.3) * 2.2));
        t = t * t * (3 - 2 * t);
        const i = (y * size + x) * 4;
        data[i] = Math.round(low[0] + (high[0] - low[0]) * t);
        data[i + 1] = Math.round(low[1] + (high[1] - low[1]) * t);
        data[i + 2] = Math.round(low[2] + (high[2] - low[2]) * t);
        data[i + 3] = 255;
      }
    }
    const tex = new T.DataTexture(data, size, size, T.RGBAFormat);
    tex.name = 'Wolkenarchiv_Wolkendecke';
    tex.wrapS = tex.wrapT = T.RepeatWrapping;
    tex.colorSpace = T.SRGBColorSpace;
    tex.magFilter = T.LinearFilter;
    tex.minFilter = T.LinearMipmapLinearFilter;
    tex.generateMipmaps = true;
    tex.repeat.set(15, 15);
    tex.needsUpdate = true;
    return tex;
  }

  // Ganzen Teilbaum vom Backen ausnehmen (animierte Gruppen, Partikel, Himmel).
  function markNoBake(obj) {
    obj.traverse(function (o) { o.userData.noBake = true; });
  }

  // Lichtstimmung „Über der Wolkendecke“: kühles Flieder-Hemisphärenlicht,
  // warme Sonne (unveränderte Richtung, damit die Schattenlage bleibt) und ein
  // schwacher blauer Fill – Kontrast statt vieler Lichter.
  function tuneLights(scene) {
    scene.traverse(function (o) {
      if (o.isHemisphereLight) {
        o.color.setHex(0xb9aaf5);
        o.groundColor.setHex(0x453a74);
        o.intensity = 0.72;
      } else if (o.isDirectionalLight) {
        if (o.castShadow) { o.color.setHex(0xffe2c0); o.intensity = 1.8; }
        else { o.color.setHex(0x9b8ee8); o.intensity = 0.28; }
      }
    });
  }

  // Weicher Radialpunkt als Canvas-Textur (Partikel, Sonnenglast).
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
    tex.name = 'Wolkenarchiv_Punkt';
    if (T.SRGBColorSpace !== undefined) tex.colorSpace = T.SRGBColorSpace;
    tex.needsUpdate = true;
    return tex;
  }

  // Himmelsgewölbe: Farbverlauf von Indigo im Zenit über Flieder zu warmem
  // Pfirsich am Horizont – als Vertexfarben auf der Kugel (t = 0 Zenit,
  // 0,5 Horizont, 1 Nadir). Kein Texturmapping, damit die Wolkendecke die
  // einzige ungebackene Textur-Kulisse mit wanderndem Offset bleibt.
  const SKY_STOPS = [
    [0.00, '#26246d'], [0.20, '#3e3a94'], [0.36, '#665cba'], [0.45, '#9685d4'],
    [0.495, '#cbb5dd'], [0.52, '#e9d4d6'], [0.60, '#d8c2dc'], [1.00, '#bfa9d4'],
  ];
  function skyColorAt(T, t, out) {
    const stops = SKY_STOPS;
    let i = 0;
    while (i < stops.length - 2 && t > stops[i + 1][0]) i++;
    const a = stops[i], b = stops[i + 1];
    const span = (b[0] - a[0]) || 1;
    const f = Math.min(1, Math.max(0, (t - a[0]) / span));
    out.set(a[1]).lerp(new T.Color(b[1]), f);
    return out;
  }

  // ---------------------------------------------------------------------------
  // Karten-Builder
  // ---------------------------------------------------------------------------
  function build(T, scene, A) {
    if (!T || !scene) throw new Error('Wolkenarchiv.build: THREE und scene werden benötigt.');
    if (!A || !A.archivKachel) throw new Error('Wolkenarchiv.build: window.WOLKENARCHIV_ASSETS fehlt (wolkenarchiv-assets.bundle.js noch nicht geladen?).');

    // Grundstimmung der Szene setzen, bevor eigene Lichter dazukommen.
    try { tuneLights(scene); } catch (_) { /* Lichtstimmung ist optional */ }

    const root = new T.Group();
    root.name = 'Wolkenarchiv06_Welt';

    const solids = [];     // Bewegung/Schüsse: shape box/ramp/cyl (yaw, top, far)
    const obstacles = [];  // Rover-Kollision: { x, z, r, kind }
    const items = [];      // keine interaktiven Module unter den 14 Bausteinen
    const ladders = [];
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

    // --- Platzieren: ein Prototyp je (Baustein, Variante), Klone teilen Materialien
    function getProto(kind, factory, variant) {
      const key = kind + '|' + (variant == null ? '' : variant);
      let proto = protoCache.get(key);
      if (!proto) {
        if (typeof factory !== 'function') throw new Error('Wolkenarchiv.build: Asset fehlt: ' + kind);
        proto = variant == null ? factory() : factory(variant);
        protoCache.set(key, proto);
      }
      return proto;
    }
    // Klon ohne die Nutzdaten des Prototyps: userData des Prototyps kann
    // Material-Verweise (userData.pulse) und Update-Funktionen tragen, die
    // Object3D.copy per JSON verlieren bzw. nicht serialisieren würde.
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
      g.position.set(x, opts.y || 0, z);
      g.rotation.y = yaw || 0;
      if (opts.scale != null) {
        if (Array.isArray(opts.scale)) g.scale.set(opts.scale[0], opts.scale[1], opts.scale[2]);
        else g.scale.setScalar(opts.scale);
      }
      root.add(g);
      if (opts.keep) keepGroups.push(g);
      return g;
    }
    // Lebende (animierte) Einzelstücke: direkt aus der Fabrik, nicht geklont –
    // so bleiben userData.update(t) und die eigenen Materialien erhalten. Die
    // Gruppe bleibt ungebacken (keepGroups).
    function placeLive(factory, kind, x, z, yaw, opts) {
      opts = opts || {};
      if (typeof factory !== 'function') throw new Error('Wolkenarchiv.build: Asset fehlt: ' + kind);
      const g = factory(opts.variant);
      g.position.set(x, opts.y || 0, z);
      g.rotation.y = yaw || 0;
      if (opts.scale != null) g.scale.setScalar(opts.scale);
      root.add(g);
      keepGroups.push(g);
      return g;
    }

    // =========================================================================
    // 1 · Boden: 12 × 8 Keramikboden-Kacheln à 8 m (Oberkante y = 0,20) → 96 × 64 m
    // =========================================================================
    // Variante 'b' (zwei violette Leitstriche) markiert Prismensaal, Galerie- und
    // Registerachsen; die übrigen Kacheln bleiben neutral.
    const MARKED = new Set([
      '-4|-4', '4|-4', '-4|4', '4|4', '-12|4', '12|4', '-4|12', '4|12',
      '-12|-12', '12|-12', '-20|-12', '20|-12', '-12|12', '12|12', '-28|4', '28|4',
    ]);
    for (let i = 0; i < COLS; i++) {
      for (let j = 0; j < ROWS; j++) {
        const tx = -48 + TILE / 2 + i * TILE;
        const tz = -32 + TILE / 2 + j * TILE;
        place(A.archivKachel, 'archivKachel', tx, tz, 0, {
          y: 0, variant: MARKED.has(tx + '|' + tz) ? 'b' : 'a',
        });
      }
    }

    // =========================================================================
    // 2 · Außenwände als Kartenrand (8 × 4,5 × 0,4 m, 8-m-Kachelraster, 40 Module)
    // =========================================================================
    // Frontseite (+z) zeigt zur Karte: Nord yaw 0, Süd π, West +π/2, Ost −π/2.
    const WALL_TOP = FLOOR_Y + 4.5;
    for (let i = 0; i < 12; i++) {
      const cx = -44 + i * 8;
      place(A.aussenwand, 'aussenwand', cx, -32, 0, { y: FLOOR_Y, variant: i % 2 === 0 ? 'a' : 'b' });
      solidBox(cx, -32, 4, 0.2, WALL_TOP, { wall: true, walk: false });
      place(A.aussenwand, 'aussenwand', cx, 32, Math.PI, { y: FLOOR_Y, variant: i % 2 === 0 ? 'b' : 'a' });
      solidBox(cx, 32, 4, 0.2, WALL_TOP, { wall: true, walk: false });
    }
    for (let j = 0; j < 8; j++) {
      const cz = -28 + j * 8;
      place(A.aussenwand, 'aussenwand', -48, cz, Math.PI / 2, { y: FLOOR_Y, variant: j % 2 === 0 ? 'a' : 'b' });
      solidBox(-48, cz, 0.2, 4, WALL_TOP, { wall: true, walk: false });
      place(A.aussenwand, 'aussenwand', 48, cz, -Math.PI / 2, { y: FLOOR_Y, variant: j % 2 === 0 ? 'b' : 'a' });
      solidBox(48, cz, 0.2, 4, WALL_TOP, { wall: true, walk: false });
    }

    // =========================================================================
    // 3 · Nord: Messgalerie bei z = −22 (Decks y = 2,60, Rampen 0,20 → 2,60)
    // =========================================================================
    // Sechs Decksegmente 6 × 4 m, x −18…+18. Der Ursprung des Galeriedecks liegt
    // auf der begehbaren Oberseite → y = GALLERY_Y.
    GALLERY_X.forEach(function (dx, i) {
      const variant = i === 3 ? 'b' : 'a';
      place(A.galeriedeck, 'galeriedeck', dx, GALLERY_Z, 0, { y: GALLERY_Y, variant: variant });
      solidBox(dx, GALLERY_Z, 3, 2, GALLERY_Y, { catwalk: true, gallery: true });
      obstacleBox(dx, GALLERY_Z, 0, 3, 2, 'gallery');
    });

    // Galerierampen als größere Varianten: Länge ×2 (8 m → 16 m), Steigung 0,15.
    const RAMP_SLOPE = 2.4 / RAMP_LEN;
    // West-Rampe: steigt von x = −34 (Boden) auf x = −18 (Deck) – Variante 'a'
    // steigt lokal nach +x. Solid: y0 = FLOOR_Y + 1,2 in der Mitte.
    const rampW = place(A.galerierampe, 'galerierampe', -34, GALLERY_Z, 0, { y: FLOOR_Y, variant: 'a' });
    rampW.scale.set(2, 1, 1);
    solidRamp(-26, GALLERY_Z, FLOOR_Y + 1.2, 0, RAMP_SLOPE, 0, RAMP_LEN / 2, 1.5, { catwalk: true, ramp: true });
    obstacleBox(-26, GALLERY_Z, 0, RAMP_LEN / 2, 1.5, 'gallery-ramp');
    // Ost-Rampe: Variante 'b' ist gespiegelt und steigt von x = +34 auf x = +18.
    const rampE = place(A.galerierampe, 'galerierampe', 34, GALLERY_Z, 0, { y: FLOOR_Y, variant: 'b' });
    rampE.scale.set(2, 1, 1);
    solidRamp(26, GALLERY_Z, FLOOR_Y + 1.2, 0, -RAMP_SLOPE, 0, RAMP_LEN / 2, 1.5, { catwalk: true, ramp: true });
    obstacleBox(26, GALLERY_Z, 0, RAMP_LEN / 2, 1.5, 'gallery-ramp');

    // Reling entlang beider Längskanten (Nord z = −24, Süd z = −20): 12 Segmente
    // à 3 m je Kante, abwechselnd senkrechte / diagonale Streben. Blockiert als
    // dünne Wand (walk:false), hält aber Spieler auf dem Deck.
    const RAIL_X = [-16.5, -13.5, -10.5, -7.5, -4.5, -1.5, 1.5, 4.5, 7.5, 10.5, 13.5, 16.5];
    for (let i = 0; i < RAIL_X.length; i++) {
      for (const rz of [GALLERY_Z - 2, GALLERY_Z + 2]) {
        place(A.galeriereling, 'galeriereling', RAIL_X[i], rz, 0, {
          y: GALLERY_Y, variant: i % 2 ? 'b' : 'a',
        });
        solidBox(RAIL_X[i], rz, 1.5, 0.07, GALLERY_Y + 1.0, { railing: true, walk: false });
      }
    }

    // Sieben versetzte Galeriesichtblenden quer zur Laufrichtung (2,80 × 2,15 ×
    // 0,35 m), abwechselnd am Nordrand (Lücke Süd) und am Südrand (Lücke Nord);
    // Abstand 4,2 m → Lücken wie im Konzept (1,24 m), über die doppelte Deckslänge.
    const SCREENS = [];
    [-12.6, -8.4, -4.2, 0, 4.2, 8.4, 12.6].forEach(function (sx, i) {
      if (i % 2 === 0) SCREENS.push({ x: sx, z: GALLERY_Z - 0.7, variant: 'a' }); // Nordrand, Lücke Süd
      else SCREENS.push({ x: sx, z: GALLERY_Z + 0.7, variant: 'b' });             // Südrand, Lücke Nord
    });
    for (const sc of SCREENS) {
      place(A.galeriesichtblende, 'galeriesichtblende', sc.x, sc.z, Math.PI / 2, {
        y: GALLERY_Y, variant: sc.variant,
      });
      solidBox(sc.x, sc.z, 1.4, 0.175, GALLERY_Y + 2.15, { yaw: Math.PI / 2, wall: true, walk: false });
    }

    // =========================================================================
    // 4 · Porzellanpfeiler: Galeriestützen und Punktdeckung
    // =========================================================================
    // Sechs Stützen stehen an der Süd(karten-)front des Decks (z = −19,5), ihre
    // Nordkante berührt die Deckkante bei z = −20; sie ragen 1 m über das Deck.
    // Vier weitere Pfeiler als Punktdeckung in den Seitengängen x ≈ ±40,6.
    const PIERS = [
      [-15, -19.5, 'a'], [-9, -19.5, 'b'], [-3, -19.5, 'a'], [3, -19.5, 'b'], [9, -19.5, 'a'], [15, -19.5, 'b'],
      [-40.6, -9, 'a'], [40.6, -9, 'b'], [-40.6, 18.6, 'b'], [40.6, 18.6, 'a'],
    ];
    for (const [px, pz, variant] of PIERS) {
      place(A.porzellanpfeiler, 'porzellanpfeiler', px, pz, 0, { y: FLOOR_Y, variant: variant });
      solidCyl(px, pz, 0.55, FLOOR_Y + 3.4, { pier: true });
      obstacles.push({ x: px, z: pz, r: 0.72, kind: 'pier' });
    }

    // =========================================================================
    // 5 · Mitte: Prismensaal mit Lichtprisma (0, 0) und Sockelwänden
    // =========================================================================
    // Lichtprisma als größere Variante (in der Fläche ×2 → 12 × 8 m, 4,8 m hoch;
    // Variante 'a', Violettkern). Nicht klonen: der Prototyp trägt
    // userData.update(t) (Puls der Glasur), das Klonen würde die Funktion
    // verlieren. Die Gruppe bleibt deshalb ungebacken.
    const prisma = A.lichtprisma('a');
    prisma.position.set(0, FLOOR_Y, 0);
    prisma.scale.set(2, 1, 2);
    root.add(prisma);
    keepGroups.push(prisma);
    // Massivsockel 12,0 × 8,0 bis y = 2,50 (Deckplatte local 2,30), darüber der
    // blickdichte Kristallkern (local bis 4,80 → y = 5,00).
    solidBox(0, 0, 6.0, 4.0, FLOOR_Y + 2.3, { prism: true });
    solidBox(0, 0, 2.9, 1.9, FLOOR_Y + 4.8, { prismCore: true, walk: false });
    obstacleBox(0, 0, 0, 6.0, 4.0, 'prism');

    // Acht niedrige Sockelwände (4 × 1,15 × 0,65 m) rahmen den Umlauf innen und
    // außen: Nord- und Südpassage je 4,5 m frei, die Ost-West-Achse bleibt offen.
    const PARAPETS = [
      [-10.0, -9.2, 'a'], [10.0, -9.2, 'b'], [-10.0, 9.2, 'b'], [10.0, 9.2, 'a'],
      [-22.0, -9.2, 'b'], [22.0, -9.2, 'a'], [-22.0, 9.2, 'a'], [22.0, 9.2, 'b'],
    ];
    for (const [px, pz, variant] of PARAPETS) {
      place(A.sockelwand, 'sockelwand', px, pz, 0, { y: FLOOR_Y, variant: variant });
      solidBox(px, pz, 2.0, 0.325, FLOOR_Y + 1.15, { cover: true });
      obstacleBox(px, pz, 0, 2.0, 0.325, 'parapet');
    }

    // =========================================================================
    // 6 · Süd: Registergang (z ≈ +8,5…+15,8) mit Klangbogen und Zickzack
    // =========================================================================
    const REG_Z = 17;             // Wandmitte der Nordreihe (Fläche innen 17,375)
    const REG_OUTER = 32 - 0.2;   // innere Fläche der südlichen Außenwand
    function addRegisterWall(x, z, yaw, variant) {
      // Registerwand 3,50 × 2,45 × 0,75 m; lokale Breite entlang x, Front +z.
      place(A.registerwand, 'registerwand', x, z, yaw, { y: FLOOR_Y, variant: variant });
      solidBox(x, z, 1.75, 0.375, FLOOR_Y + 2.45, { yaw: yaw, wall: true, register: true });
      obstacleBox(x, z, yaw, 1.75, 0.375, 'register');
    }

    // Nordreihe: zwölf Module (je 3,5 m) mit Tor in der Mitte (x −4…+4), zwei
    // Queröffnungen bei x ±(18…25) (7 m) und offenen Enden ab |x| = 32.
    const NORTH_ROW_X = [-30.25, -26.75, -16.25, -12.75, -9.25, -5.75, 5.75, 9.25, 12.75, 16.25, 26.75, 30.25];
    NORTH_ROW_X.forEach(function (x, i) {
      addRegisterWall(x, REG_Z, 0, i % 2 ? 'b' : 'a');
    });

    // Acht Querwände (yaw ±π/2, Front zur Karte) als Zickzackkurs (×2): N-Wurzeln
    // stehen auf z 17…20,5 (Durchgang Süd 7,8 m), S-Wurzeln auf z 28,3…31,8
    // (Durchgang Nord 7,8 m). Die Spawnnischen bei (±20, +26) bleiben frei.
    const BAFFLES = [
      [-36.4, 'S', 'b'], [-27.9, 'N', 'a'], [-12.8, 'S', 'b'], [-8.0, 'N', 'a'],
      [8.0, 'N', 'a'], [12.8, 'S', 'b'], [27.9, 'N', 'b'], [36.4, 'S', 'a'],
    ];
    for (const [bx, rootSide, variant] of BAFFLES) {
      const cz = rootSide === 'N' ? REG_Z + 1.75 : REG_OUTER - 1.75;
      const yaw = bx < 0 ? Math.PI / 2 : -Math.PI / 2;
      addRegisterWall(bx, cz, yaw, variant);
    }

    // Doppelter Klangbogen als Landmarke und Tor zum Registergang: zwei Bögen als
    // größere Varianten (in der Breite ×2 → 8 m breit, 3,6 m hoch) in der
    // Sichtachse des Prismensaals. Der Durchgang (5,6 m licht) läuft entlang z;
    // nur die Beine blockieren (jeweils |x| = 2,8…4,0).
    const ARCHES = [
      { z: 18.60, variant: 'b' }, // vorderer Bogen, doppelte Kontur
      { z: 23.00, variant: 'a' }, // hinterer Bogen, einfache Kontur
    ];
    for (const ar of ARCHES) {
      const arch = place(A.klangbogen, 'klangbogen', 0, ar.z, 0, { y: FLOOR_Y, variant: ar.variant });
      arch.scale.set(2, 1, 1);
      for (const sx of [-1, 1]) {
        solidBox(sx * 3.4, ar.z, 0.6, 0.4, FLOOR_Y + 3.6, { arch: true, walk: false });
        obstacles.push({ x: sx * 3.4, z: ar.z, r: 0.9, kind: 'arch' });
      }
    }

    // =========================================================================
    // 7 · Spawnblenden (3 × 2,6 × 3 m, L-förmig) und 8 Spawns
    // =========================================================================
    // Jede Blende steht zwischen ihrem Spawnpunkt und dem Kartenmittelpunkt:
    // lokale −z-Richtung (Rückwand) zeigt zur Mitte (screenYaw = atan2(x, z)),
    // der Spieler steht D Meter dahinter auf der offenen +z-Seite und blickt
    // zur Mitte. Der Schenkel (a links, b rechts gespiegelt) steht seitlich
    // versetzt; um sein freies Ende und um das andere Ende der Rückwand führen
    // die beiden Ausgänge. Die Verfolgerkamera liegt dadurch auf der offenen
    // Seite (kein Schenkel zwischen Kamera und Spieler).
    // D ist je Spawn so gewählt, dass die Blende weder die Rampen (Nordwest/
    // Nordost), die Sockelwände (Prismensaal) noch die Registerwände (Süd)
    // berührt und der Spieler beim Spawn freie Fläche vor sich hat.
    // (Alle acht Spawnpunkte ×2; D bleibt, weil die Blende selbst nicht skaliert.)
    const SPAWN_DEFS = [
      { x: -42, z: -28, screen: 'a', D: 1.8 },
      { x: 42, z: -28, screen: 'b', D: 1.8 },
      { x: -42, z: 6, screen: 'a', D: 2.8 },
      { x: 42, z: 6, screen: 'b', D: 2.8 },
      { x: -18, z: -12, screen: 'a', D: 0.6 },
      { x: 18, z: -12, screen: 'b', D: 0.6 },
      { x: -20, z: 26, screen: 'a', D: 2.0 },
      { x: 20, z: 26, screen: 'b', D: 2.0 },
    ];
    const SPAWN_TOP = FLOOR_Y + 2.6;
    const spawns = [];
    for (const sp of SPAWN_DEFS) {
      const screenYaw = Math.atan2(sp.x, sp.z); // lokale −z-Richtung zeigt zur Mitte
      const c = Math.cos(screenYaw), s = Math.sin(screenYaw);
      // Spielerstand in Blenden-Koordinaten: (lx, D); lx leicht zur offenen Seite
      // (weg vom Schenkel), damit der Schenkel nicht direkt neben dem Spieler steht.
      const lx = sp.screen === 'a' ? 0.3 : -0.3;
      const bx = sp.x - (lx * c + sp.D * s);
      const bz = sp.z - (-lx * s + sp.D * c);
      // Blick zur Mitte = lokale −z-Richtung der Blende.
      const yaw = Math.atan2(-Math.sin(screenYaw), -Math.cos(screenYaw));
      place(A.spawnblende, 'spawnblende', bx, bz, screenYaw, { y: FLOOR_Y, variant: sp.screen });
      // Rückwand: lokal (0, −1,38), 3,0 × 0,24; Schenkel: lokal (∓1,38, +0,12), 0,24 × 2,76.
      solidLocalBox(bx, bz, screenYaw, 0, -1.38, 1.5, 0.12, SPAWN_TOP, { wall: true, walk: false, spawnScreen: true });
      const legX = sp.screen === 'a' ? -1.38 : 1.38;
      solidLocalBox(bx, bz, screenYaw, legX, 0.12, 0.12, 1.38, SPAWN_TOP, { wall: true, walk: false, spawnScreen: true });
      obstacleBox(bx, bz, screenYaw, 1.5, 1.5, 'spawn-screen');
      spawns.push({ x: sp.x, z: sp.z, yaw: yaw });
    }

    // =========================================================================
    // 8 · Schaukästen (1,8 × 0,95 × 1,25 m) und Wegstelen (1 × 2 × 0,45 m)
    // =========================================================================
    // Schaukästen als niedrige Punktdeckung an den Ost-/West-Einfahrten des
    // Prismensaals und vor der Galerie (beide Varianten: Wetterwalzen / Messplättchen).
    const CASES = [
      [-25.0, 4.4, 'a'], [25.0, 4.4, 'b'], [-26.0, -13.0, 'b'], [26.0, -13.0, 'a'],
    ];
    for (const [cx, cz, variant] of CASES) {
      place(A.schaukasten, 'schaukasten', cx, cz, 0, { y: FLOOR_Y, variant: variant });
      solidBox(cx, cz, 0.9, 0.625, FLOOR_Y + 0.95, { cover: true, case: true });
      obstacleBox(cx, cz, 0, 0.9, 0.625, 'case');
    }

    // Wegstelen an den Abzweigen: Treppensymbol (a) an den beiden Rampenfüßen,
    // Prismensymbol (b) an den Queröffnungen des Registergangs.
    const STELES = [
      [-37.2, -19.6, 'a'], [37.2, -19.6, 'a'],
      [-24.6, 19.5, 'b'], [24.6, 19.5, 'b'],
    ];
    for (const [sx, sz, variant] of STELES) {
      place(A.wegstele, 'wegstele', sx, sz, 0, { y: FLOOR_Y, variant: variant });
      solidBox(sx, sz, 0.5, 0.225, FLOOR_Y + 2.0, { stele: true });
    }

    // =========================================================================
    // 8b · Set-Dressing (Level-Ausbau): Wetterstationen, Laternen, Banner,
    //      Lesesaal-Hof im Süden, Ferne hinter den Außenwänden
    // =========================================================================
    // Gruppiert an Wegen, Toren und Achsen (70/30): Prismenplaza-Ecken,
    // Registertor, Rampenfüße/Galeriebuchten, Lesesaal-Hof hinter den
    // Klangbögen und Karten-Ecken. Die bestehenden Laufwege bleiben frei; jedes
    // neue Hindernis bekommt nur einen knappen Solid + Rover-Kreis.

    // --- Windrosen: flache Bodeneinlagen (Ø 1,9 m, 2 cm hoch, begehbar, ohne Kollision)
    const WINDROSEN = [
      [0, 6.9, 0, 'a'], [0, -6.9, Math.PI, 'b'], [0, 14.8, 0, 'a'],
      [-31.5, 0, Math.PI / 2, 'b'], [31.5, 0, -Math.PI / 2, 'a'],
      [-15.5, 15.2, 0.5, 'b'], [15.5, 15.2, -0.5, 'a'],
    ];
    for (const [x, z, yaw, v] of WINDROSEN) place(A.windrose, 'windrose', x, z, yaw, { y: FLOOR_Y, variant: v });

    // --- Wolkenlaternen (14): Prismenplaza-Ecken, Registertor, Seitenwände, Ecken
    const LANTERNS = [
      [-8.6, -6.9, 0.6, 'a'], [8.6, -6.9, -0.6, 'b'], [-8.6, 6.9, 2.4, 'b'], [8.6, 6.9, -2.4, 'a'],
      [-4.85, 16.1, 0, 'a'], [4.85, 16.1, 0, 'b'],
      [-46.9, -13.6, Math.PI / 2, 'a'], [46.9, -13.6, -Math.PI / 2, 'b'],
      [-46.9, 13.2, Math.PI / 2, 'b'], [46.9, 13.2, -Math.PI / 2, 'a'],
      [-46.2, -29.0, 0.8, 'a'], [46.2, -29.0, -0.8, 'b'], [-46.2, 29.0, 2.4, 'b'], [46.2, 29.0, -2.4, 'a'],
    ];
    for (const [x, z, yaw, v] of LANTERNS) {
      place(A.wolkenlaterne, 'wolkenlaterne', x, z, yaw, { y: FLOOR_Y, variant: v });
      solidCyl(x, z, 0.22, FLOOR_Y + 3.1, { decor: 'lantern' });
      obstacles.push({ x: x, z: z, r: 0.32, kind: 'lantern' });
    }

    // --- Archivbanner (4,95 m): Torwächter am Registertor und im Lesesaal-Hof
    const BANNERS = [
      [-6.9, 16.05, 0, 'a'], [6.9, 16.05, 0, 'b'],
      [-5.6, 23.5, Math.PI, 'b'], [5.6, 23.5, Math.PI, 'a'],
    ];
    for (const [x, z, yaw, v] of BANNERS) {
      place(A.archivbanner, 'archivbanner', x, z, yaw, { y: FLOOR_Y, variant: v });
      solidCyl(x, z, 0.30, FLOOR_Y + 4.95, { decor: 'banner' });
      obstacles.push({ x: x, z: z, r: 0.42, kind: 'banner' });
    }

    // --- Registerstapel: Aktenwagen an den Torflanken (frei vom Prüfweg
    //     x = -9,25 vor der Registerwand), lose Stapel im Hof
    const STACKS = [
      [-12.8, 16.0, 0.08, 'a'], [12.8, 16.0, -0.08, 'b'],
      [-7.6, 28.0, 0, 'b'], [7.6, 28.0, 0, 'b'],
    ];
    for (const [x, z, yaw, v] of STACKS) {
      place(A.registerstapel, 'registerstapel', x, z, yaw, { y: FLOOR_Y, variant: v });
      if (v === 'a') {
        solidBox(x, z, 0.60, 0.42, FLOOR_Y + 0.95, { yaw: yaw, decor: 'register' });
        obstacleBox(x, z, yaw, 0.60, 0.42, 'register-stack');
      } else {
        const cx = x + 0.2 * Math.cos(yaw), cz = z - 0.2 * Math.sin(yaw);
        solidBox(cx, cz, 0.64, 0.38, FLOOR_Y + 0.75, { yaw: yaw, decor: 'register' });
        obstacleBox(cx, cz, yaw, 0.64, 0.38, 'register-stack');
      }
    }

    // --- Messsäulen: Rampenfüße (±x) und Galeriebuchten (Wetterstationen)
    const GAUGES = [
      [-35.9, -21.6, 0.3, 'b'], [35.9, -21.6, -0.3, 'b'],
      [-12.0, -18.95, 0, 'a'], [12.0, -18.95, 0, 'b'],
    ];
    for (const [x, z, yaw, v] of GAUGES) {
      place(A.messsaeule, 'messsaeule', x, z, yaw, { y: FLOOR_Y, variant: v });
      solidCyl(x, z, 0.33, FLOOR_Y + 3.1, { decor: 'gauge' });
      obstacles.push({ x: x, z: z, r: 0.45, kind: 'gauge' });
    }
    const RAIN_GAUGES = [
      [-34.9, -18.8, 0.4, 'a'], [34.9, -18.8, -0.4, 'a'],
      [-10.5, -18.35, 0.5, 'a'], [13.5, -18.35, -0.5, 'b'],
    ];
    for (const [x, z, yaw, v] of RAIN_GAUGES) {
      place(A.regenmesser, 'regenmesser', x, z, yaw, { y: FLOOR_Y, variant: v });
      solidCyl(x, z, 0.30, FLOOR_Y + 1.25, { decor: 'rain-gauge' });
      obstacles.push({ x: x, z: z, r: 0.40, kind: 'rain-gauge' });
    }

    // --- Wetterfahnen: eine lebende am Westrampenfuß (Anemometer/Fahne drehen
    //     über userData.update), drei gebackene – Ostirampenfuß und die beiden
    //     Außenwandkronen – als ruhige Silhouetten. Gebacken statt lebend, weil
    //     jede lebende Fahne ~35 eigene Draw-Calls (plus Schattenpass) kostet.
    const liveVane = placeLive(A.wetterfahne, 'wetterfahne', -35.3, -24.2, 0.4, { y: FLOOR_Y, variant: 'a' });
    // Lebende Gruppen werfen keinen Schatten (spart ~30 Shadow-Draw-Calls je Gruppe;
    // die festen Gegenstücke an den Rampen und der Außenwand werfen weiterhin).
    liveVane.traverse(o => { if (o.isMesh) o.castShadow = false; });
    solidCyl(-35.3, -24.2, 0.26, FLOOR_Y + 4.3, { decor: 'vane' });
    obstacles.push({ x: -35.3, z: -24.2, r: 0.36, kind: 'vane' });
    place(A.wetterfahne, 'wetterfahne', 35.3, -24.2, -0.4, { y: FLOOR_Y, variant: 'b' });
    solidCyl(35.3, -24.2, 0.26, FLOOR_Y + 4.3, { decor: 'vane' });
    obstacles.push({ x: 35.3, z: -24.2, r: 0.36, kind: 'vane' });
    place(A.wetterfahne, 'wetterfahne', -48.0, 12.0, 0.5, { y: WALL_TOP, variant: 'a' });
    place(A.wetterfahne, 'wetterfahne', 48.0, 12.0, -0.5, { y: WALL_TOP, variant: 'b' });

    // --- Fliederkübel: Prismenplaza-Ecken und Lesesaal-Hof
    const PLANTERS = [
      [-13.2, -6.3, 0.4, 'a'], [13.2, -6.3, -0.4, 'b'], [-13.2, 6.3, 2.2, 'b'], [13.2, 6.3, -2.2, 'a'],
      [-3.5, 31.0, 0.8, 'b'], [3.5, 31.0, 2.2, 'a'],
    ];
    for (const [x, z, yaw, v] of PLANTERS) {
      place(A.fliederpflanzkuebel, 'fliederpflanzkuebel', x, z, yaw, { y: FLOOR_Y, variant: v });
      solidCyl(x, z, 0.52, FLOOR_Y + 1.0, { decor: 'planter' });
      obstacles.push({ x: x, z: z, r: 0.62, kind: 'planter' });
    }

    // --- Wolkenbänke: Galeriebuchten (Blick in die Plaza), Hof (Blick zum Becken)
    const BENCHES = [
      [-12.0, -17.3, 0, 'a'], [12.0, -17.3, 0, 'b'],
      [-6.6, 29.9, Math.PI / 2, 'a'], [6.6, 29.9, -Math.PI / 2, 'b'],
    ];
    for (const [x, z, yaw, v] of BENCHES) {
      place(A.wolkenbank, 'wolkenbank', x, z, yaw, { y: FLOOR_Y, variant: v });
      solidBox(x, z, 0.95, 0.38, FLOOR_Y + 0.85, { yaw: yaw, decor: 'bench' });
      obstacleBox(x, z, yaw, 0.95, 0.38, 'bench');
    }

    // --- Windspielbäume: lebendes Klangmal im Lesesaal-Hof (Variante b), zwei
    //     gebackene Wächter (Variante a) links und rechts davon.
    const liveChime = placeLive(A.windspielbaum, 'windspielbaum', 0, 26.2, 0, { y: FLOOR_Y, variant: 'b' });
    liveChime.traverse(o => { if (o.isMesh) o.castShadow = false; });
    solidBox(0, 26.2, 0.60, 0.16, FLOOR_Y + 2.55, { decor: 'chime', walk: false });
    obstacles.push({ x: -0.5, z: 26.2, r: 0.45, kind: 'chime' });
    obstacles.push({ x: 0.5, z: 26.2, r: 0.45, kind: 'chime' });
    for (const sx of [-1, 1]) {
      const x = sx * 6.0, z = 26.4, yaw = sx * -0.12;
      place(A.windspielbaum, 'windspielbaum', x, z, yaw, { y: FLOOR_Y, variant: 'a' });
      solidBox(x, z, 0.60, 0.16, FLOOR_Y + 2.55, { yaw: yaw, decor: 'chime', walk: false });
      obstacles.push({ x: x - 0.46, z: z, r: 0.42, kind: 'chime' });
      obstacles.push({ x: x + 0.46, z: z, r: 0.42, kind: 'chime' });
    }

    // --- Hero im Süden: Wolkenbecken (Variante b, achteckig mit vier Speiern)
    //     am Ende der Sichtachse Prisma → Tor → Klangbögen → Hof.
    place(A.wolkenbecken, 'wolkenbecken', 0, 30.0, 0, { y: FLOOR_Y, variant: 'b' });
    solidCyl(0, 30.0, 1.10, FLOOR_Y + 1.15, { decor: 'basin' });
    obstacles.push({ x: 0, z: 30.0, r: 1.25, kind: 'basin' });

    // --- Keramiksplitter: flache Scherbenfelder (Kulisse am Boden, keine Kollision)
    const SHARDS = [
      [-34.9, -23.9, 0.3, 'a'], [34.9, -23.9, -0.3, 'b'],
      [-46.3, -12.2, 1.1, 'b'], [46.3, -12.2, -1.1, 'a'],
      [-29.2, 15.9, 0.7, 'a'], [29.2, 15.9, -0.7, 'b'],
      [-12.4, 26.8, 0.2, 'b'], [12.4, 26.8, -0.2, 'a'],
      [-2.9, 28.3, 1.4, 'a'], [2.9, 28.3, -1.4, 'b'],
    ];
    for (const [x, z, yaw, v] of SHARDS) place(A.keramiksplitter, 'keramiksplitter', x, z, yaw, { y: FLOOR_Y, variant: v });

    // --- Ferne hinter den Außenwänden (Kulisse, keine Kollision): Archivtürme
    //     und weiche Cumulus-Bänke, die aus der Wolkendecke ragen.
    const FAR_TOWERS = [
      [-10, -92, 0.15, 'a', 1.15], [56, -86, -0.2, 'b', 1.05], [-66, -74, 0.35, 'b', 1.1],
      [-96, -10, 0.55, 'a', 1.2], [98, -16, -0.5, 'a', 1.1],
      [78, 70, -0.6, 'b', 1.15], [-72, 76, 0.55, 'a', 1.05], [12, 98, Math.PI - 0.2, 'b', 1.0],
    ];
    for (const [x, z, yaw, v, sc] of FAR_TOWERS) place(A.fernturm, 'fernturm', x, z, yaw, { y: -6, variant: v, scale: sc });
    const CLOUD_BANKS = [
      [34, -78, 0.2, 'a', 1.6], [-44, -84, 0.5, 'b', 1.5], [-86, -48, 0.1, 'a', 1.7], [90, 40, 0.3, 'b', 1.6],
      [46, 78, 0.4, 'a', 1.8], [-58, 68, 0.2, 'b', 1.7], [-104, 32, 0.6, 'b', 1.5], [94, -60, 0.1, 'a', 1.4],
    ];
    for (const [x, z, yaw, v, sc] of CLOUD_BANKS) place(A.wolkenhuegel, 'wolkenhuegel', x, z, yaw, { y: -4, variant: v, scale: sc });

    // =========================================================================
    // 9 · Wolkendecke unter der Karte (Kulisse, ohne Kollision)
    // =========================================================================
    const cloudMat = new T.MeshBasicMaterial({ map: makeCloudTexture(T), color: 0xd9cbea, fog: true });
    cloudMat.name = 'Wolkenarchiv_Wolkendecke';
    const clouds = new T.Mesh(new T.PlaneGeometry(720, 720), cloudMat);
    clouds.name = 'Wolkenarchiv_Wolkendecke';
    clouds.rotation.x = -Math.PI / 2;
    clouds.position.y = -1.4;
    clouds.renderOrder = -1;
    clouds.userData.noBake = true;
    root.add(clouds);

    // =========================================================================
    // 9b · Himmel, Partikel, Lichter (ungebacken, in keepGroups)
    // =========================================================================
    // Himmelsgewölbe (Radius 200, von innen) und Sonnenglast im Südosten:
    // tiefe Sonne hinter der Wolkendecke, warmer Horizont, kühler Zenit.
    const SKY_RADIUS = 200;
    try {
      const domeGeo = new T.SphereGeometry(SKY_RADIUS, 32, 48);
      const dpos = domeGeo.attributes.position;
      const dcol = new Float32Array(dpos.count * 3);
      const tmpCol = new T.Color();
      for (let i = 0; i < dpos.count; i++) {
        const elev = Math.asin(Math.max(-1, Math.min(1, dpos.getY(i) / SKY_RADIUS)));
        skyColorAt(T, 0.5 - elev / Math.PI, tmpCol);
        dcol[i * 3] = tmpCol.r; dcol[i * 3 + 1] = tmpCol.g; dcol[i * 3 + 2] = tmpCol.b;
      }
      domeGeo.setAttribute('color', new T.BufferAttribute(dcol, 3));
      const skyMat = new T.MeshBasicMaterial({
        vertexColors: true, side: T.BackSide, fog: false, depthWrite: false,
      });
      skyMat.name = 'Wolkenarchiv_Himmel';
      const dome = new T.Mesh(domeGeo, skyMat);
      dome.name = 'Wolkenarchiv06_Himmel';
      dome.renderOrder = -10;
      dome.frustumCulled = false;
      dome.userData.noBake = true;
      root.add(dome);
      keepGroups.push(dome);
      const glowTex = makeDotTexture(T, [
        [0, 'rgba(255,244,220,1)'], [0.25, 'rgba(255,226,180,0.75)'],
        [0.6, 'rgba(255,200,160,0.22)'], [1, 'rgba(255,190,150,0)'],
      ]);
      if (glowTex) {
        const glowMat = new T.SpriteMaterial({
          map: glowTex, color: 0xfff0d0, transparent: true, opacity: 0.66,
          blending: T.AdditiveBlending, depthWrite: false, fog: false,
        });
        glowMat.name = 'Wolkenarchiv_Sonnenglast';
        const glow = new T.Sprite(glowMat);
        glow.name = 'Wolkenarchiv06_Sonnenglast';
        glow.position.set(150, 56, 92);
        glow.scale.set(74, 74, 1);
        glow.renderOrder = -9;
        glow.userData.noBake = true;
        root.add(glow);
        keepGroups.push(glow);
      }
    } catch (e) { console.warn('[Wolkenarchiv] Himmel fehlgeschlagen:', e); }

    // Partikelgruppe (zwei sparsame Systeme, additiv, nebelunabhängig).
    const partGroup = new T.Group();
    partGroup.name = 'Wolkenarchiv06_Partikel';
    partGroup.userData.noBake = true;
    root.add(partGroup);
    keepGroups.push(partGroup);

    const dotTex = makeDotTexture(T, [
      [0, 'rgba(255,255,255,1)'], [0.35, 'rgba(255,255,255,0.55)'], [1, 'rgba(255,255,255,0)'],
    ]);

    // a) Prismenstaub: ~120 warme Punkte im Ring um das Lichtprisma und über der Plaza.
    const MOTES_N = 120;
    const motesBase = new Float32Array(MOTES_N * 3);
    const motesPos = new Float32Array(MOTES_N * 3);
    for (let i = 0; i < MOTES_N; i++) {
      let x, z;
      if (i % 3 !== 0) {
        const a = (i * 2.399963) % (Math.PI * 2);
        const rr = 7.4 + (((i * 37) % 100) / 100) * 7.5;
        x = Math.cos(a) * rr;
        z = Math.sin(a) * rr * 0.78;
      } else {
        x = (((i * 53) % 100) / 100) * 32 - 16;
        z = (((i * 29) % 100) / 100) * 24 - 12;
      }
      const y = 0.9 + (((i * 71) % 100) / 100) * 5.6;
      motesBase[i * 3] = x; motesBase[i * 3 + 1] = y; motesBase[i * 3 + 2] = z;
      motesPos[i * 3] = x; motesPos[i * 3 + 1] = y; motesPos[i * 3 + 2] = z;
    }
    const motesGeo = new T.BufferGeometry();
    motesGeo.setAttribute('position', new T.BufferAttribute(motesPos, 3));
    const motesMat = new T.PointsMaterial({
      color: 0xffe7c2, size: 0.17, map: dotTex, transparent: true, opacity: 0.55,
      blending: T.AdditiveBlending, depthWrite: false, fog: false, sizeAttenuation: true,
    });
    motesMat.name = 'Wolkenarchiv_Prismenstaub';
    const motesPts = new T.Points(motesGeo, motesMat);
    motesPts.name = 'Prismenstaub';
    motesPts.frustumCulled = false;
    partGroup.add(motesPts);

    // b) Wolkenflocken: ~64 große, weiche Fliederflocken, die langsam über die
    //    Karte nach Osten treiben (Tiefe im Luftraum, sehr dezent).
    const FLAKES_N = 64;
    const flakesBase = new Float32Array(FLAKES_N * 3);
    const flakesPos = new Float32Array(FLAKES_N * 3);
    for (let i = 0; i < FLAKES_N; i++) {
      flakesBase[i * 3] = (((i * 61) % 100) / 100) * 96 - 48;
      flakesBase[i * 3 + 1] = 4.6 + (((i * 43) % 100) / 100) * 8.4;
      flakesBase[i * 3 + 2] = (((i * 17) % 100) / 100) * 62 - 31;
      flakesPos[i * 3] = flakesBase[i * 3]; flakesPos[i * 3 + 1] = flakesBase[i * 3 + 1]; flakesPos[i * 3 + 2] = flakesBase[i * 3 + 2];
    }
    const flakesGeo = new T.BufferGeometry();
    flakesGeo.setAttribute('position', new T.BufferAttribute(flakesPos, 3));
    const flakesMat = new T.PointsMaterial({
      color: 0xf1e4ff, size: 0.62, map: dotTex, transparent: true, opacity: 0.22,
      blending: T.AdditiveBlending, depthWrite: false, fog: false, sizeAttenuation: true,
    });
    flakesMat.name = 'Wolkenarchiv_Wolkenflocken';
    const flakesPts = new T.Points(flakesGeo, flakesMat);
    flakesPts.name = 'Wolkenflocken';
    flakesPts.frustumCulled = false;
    partGroup.add(flakesPts);

    // Drei sparsame Punktlichter für Lichtkontrast: Registertor (warm),
    // Galerie (kühl-lila), Lesesaal-Becken (warm).
    const lightHolder = new T.Group();
    lightHolder.name = 'Wolkenarchiv06_Lichter';
    root.add(lightHolder);
    keepGroups.push(lightHolder);
    function addPoint(name, color, intensity, distance, x, y, z) {
      const light = new T.PointLight(color, intensity, distance, 2);
      light.name = name;
      light.position.set(x, y, z);
      lightHolder.add(light);
      return light;
    }
    const torLight = addPoint('Wolkenarchiv_Torlicht', 0xffcf96, 34, 22, 0, 3.7, 16.4);
    addPoint('Wolkenarchiv_Galerielicht', 0xb3a4ff, 30, 30, 0, 4.4, -21.2);
    addPoint('Wolkenarchiv_Beckenlicht', 0xffd9a8, 22, 14, 0, 2.4, 29.4);

    // Puls-Materialien aus den Prototypen (Wolkenlaternen-Glas u. a.): die
    // Klone teilen die Materialien, die Animation wirkt also auch nach dem Backen.
    const pulses = [];
    protoCache.forEach(function (proto) {
      proto.traverse(function (o) {
        const list = o.userData && o.userData.pulse;
        if (Array.isArray(list)) for (let i = 0; i < list.length; i++) if (list[i] && list[i].mat) pulses.push(list[i]);
      });
    });

    // =========================================================================
    // 10 · Einbinden, Backen, Rückgabe
    // =========================================================================
    scene.add(root);
    root.updateMatrixWorld(true);

    // Animierte Gruppen (Prisma, Fahnen, Windspielbaum, Himmel, Partikel,
    // Lichter) vor dem Backen komplett ausnehmen – sonst lägen ihre Meshes
    // zusätzlich als statische Kopie im gebackenen Mesh (doppelte Draw-Calls).
    for (let i = 0; i < keepGroups.length; i++) markNoBake(keepGroups[i]);

    let baked = null;
    try {
      root.updateMatrixWorld(true);
      baked = bakeWorld(T, root);
    } catch (err) {
      baked = null;
      if (window.console) console.warn('[Wolkenarchiv] Statisches Backen übersprungen:', err);
    }
    if (baked) {
      for (let i = root.children.length - 1; i >= 0; i--) {
        const c = root.children[i];
        if (keepGroups.indexOf(c) >= 0) continue;     // Prisma, Wolken, Himmel, Partikel, Lichter
        if (c.userData && c.userData.noBake) continue;
        root.remove(c);
      }
      root.add(baked);
    }
    root.updateMatrixWorld(true);

    // Himmel und Dunst: warmer Fliederhorizont (passend zum Himmelsgewölbe),
    // weicher Dunst lässt die Wolkendecke und die Ferne in den Himmel gleiten.
    try {
      scene.background = new T.Color(SKY_COLOR);
      scene.fog = new T.FogExp2(SKY_COLOR, FOG_DENSITY);
    } catch (_) { /* Hintergrund ist optional */ }

    // Rim-Light (helles Flieder) für alle Standard-Materialien der Szene.
    if (window.GCAtmos) {
      try {
        window.GCAtmos.setRimColor(RIM.color, RIM.intensity, RIM.power, T);
        window.GCAtmos.applyRimToScene(scene);
        window.GCAtmos.autoAttach(scene, 2500);
      } catch (e) { console.warn('[Wolkenarchiv] Rim fehlgeschlagen:', e); }
    }

    function heightAt(x, z) { return FLOOR_Y; } // ebene Keramikfläche; Galerie/Rampen über solids

    // Ambient-Timer: Glockenspiel der Windspiele (bell) und leiser Takt (takt).
    let bellTimer = 6.5;
    let taktTimer = 2.5;

    function update(dt, elapsed) {
      const t = elapsed || 0;
      const step = dt || 0.016;
      // Lichtprisma, lebende Wetterfahnen und der Windspielbaum im Hof:
      // userData.update(t) erwartet Sekunden (prisma ist ebenfalls in keepGroups).
      for (let i = 0; i < keepGroups.length; i++) {
        const g = keepGroups[i];
        if (g.userData && typeof g.userData.update === 'function') g.userData.update(t);
      }
      // Leuchtmaterialien der gebackenen Klone (z. B. Laternenglas) atmen sanft.
      for (let i = 0; i < pulses.length; i++) {
        const p = pulses[i];
        p.mat.emissiveIntensity = p.base + p.amp * Math.sin(t * p.speed + p.phase);
      }
      // Wolkendecke zieht langsam vorbei.
      if (cloudMat.map) {
        cloudMat.map.offset.x = (t * 0.0035) % 1;
        cloudMat.map.offset.y = (t * 0.0012) % 1;
      }
      // Prismenstaub: langsames Schweben (Sin-Versatz um die Ruhelage).
      {
        const arr = motesGeo.attributes.position.array;
        for (let i = 0; i < MOTES_N; i++) {
          const k = i * 3;
          arr[k] = motesBase[k] + Math.sin(t * 0.22 + i * 1.7) * 0.5;
          arr[k + 1] = motesBase[k + 1] + Math.sin(t * 0.35 + i * 0.9) * 0.45;
          arr[k + 2] = motesBase[k + 2] + Math.cos(t * 0.19 + i * 1.3) * 0.5;
        }
        motesGeo.attributes.position.needsUpdate = true;
      }
      // Wolkenflocken: treiben langsam nach Osten, sinken und steigen leicht.
      {
        const arr = flakesGeo.attributes.position.array;
        for (let i = 0; i < FLAKES_N; i++) {
          const k = i * 3;
          let x = flakesBase[k] + t * 0.26 + Math.sin(t * 0.17 + i) * 1.4;
          x = ((x + 50) % 100 + 100) % 100 - 50;
          let z = flakesBase[k + 2] + t * 0.07 + Math.cos(t * 0.13 + i * 0.7) * 1.1;
          z = ((z + 33) % 66 + 66) % 66 - 33;
          arr[k] = x;
          arr[k + 1] = flakesBase[k + 1] + Math.sin(t * 0.31 + i * 2.1) * 0.6;
          arr[k + 2] = z;
        }
        flakesGeo.attributes.position.needsUpdate = true;
      }
      // Torlicht flackert minimal wie eine Laterne.
      if (torLight) torLight.intensity = 34 + 2.4 * Math.sin(t * 3.1) + 1.1 * Math.sin(t * 7.7 + 1.3);
      // Dezenter Ambient-Sound (sehr leise, optional): Glocke ~alle 13,5 s,
      // Takt ~alle 8,5 s.
      taktTimer += step;
      if (taktTimer >= 8.5) {
        taktTimer = 0;
        try { if (window.GC && window.GC.Sound) window.GC.Sound.play('takt', 0.028); } catch (_) { /* optional */ }
      }
      bellTimer += step;
      if (bellTimer >= 13.5) {
        bellTimer = 0;
        try { if (window.GC && window.GC.Sound) window.GC.Sound.play('bell', 0.045); } catch (_) { /* optional */ }
      }
    }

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
      // Karten-Kennung für Menü/Lobby (Level 6)
      id: MAP_ID,
      mapId: MAP_ID,
      name: LOBBY_ENTRY.subtitle,
      title: LOBBY_ENTRY.title,
      level: LEVEL,
      lobbyEntry: LOBBY_ENTRY,
    };
  }

  window.Wolkenarchiv = {
    build: build,
    BOUNDS: BOUNDS,
    id: MAP_ID,
    MAP_ID: MAP_ID,
    LEVEL: LEVEL,
    title: LOBBY_ENTRY.title,
    name: LOBBY_ENTRY.subtitle,
    lobbyEntry: LOBBY_ENTRY,
    LOBBY_ENTRY: LOBBY_ENTRY,
    RIM: RIM,
  };

  // Rim-Ton dieser Seite auf helles Flieder setzen, sobald sie als Wolkenarchiv
  // lädt (?map=wolkenarchiv). Analog zu wueste.js/insel.js: wolkenarchiv.js wird
  // immer geladen, daher hier die URL-Prüfung; die Szene kommt aus game.js
  // (window.MoonGame.scene) und wird kurz gepollt.
  (function () {
    if (!/([?&])map=wolkenarchiv\b/i.test(location.search)) return;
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
