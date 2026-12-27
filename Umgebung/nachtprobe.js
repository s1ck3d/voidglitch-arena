// Nachtprobe – Level 5, Capture the Flag (CTF), URL ?map=nachtprobe – Karten-Builder.
//
// Vertrag wie Umgebung/wolkenarchiv.js / wueste.js (window.Wueste.build):
//   window.Nachtprobe.build(T, scene, assets) -> {
//     group, items, obstacles, solids, ladders, playerRadius, update,
//     heightAt, bounds, spawns, flags, flagPoints, ctf,
//     id, mapId, name, title, level, lobbyEntry
//   }
//
// Achsen: Konzept x → Spiel x, Konzept z → Spiel z, Konzept y → Spiel y.
// Nord = −z, Süd = +z, West = −x, Ost = +x. Hülle 96 × 64 m: x −48…+48, z −32…+32
// (Vergrößerung ab Level 5: Grundfläche doppelt so groß wie im Konzept 48 × 32 m;
// alle Horizontalmaße ×2, Höhen unverändert; Podeste/Tore/Rampen als größere
// Varianten über Klon-Skalierung in der Fläche, zusätzliche Kisten als Deckung).
//
// Die 14 Bausteine liegen in Models/js/nachtprobe/ und kommen über das klassische
// Bündel Umgebung/assets/nachtprobe-assets.bundle.js als window.NACHTROBE_ASSETS
// (Ursprung unten mittig, y = 0 = Standfläche; Ausnahmen: Terrazzokachel,
// Flaggenpodest und Galeriesegment haben ihren Ursprung auf der begehbaren
// Oberseite und reichen nach unten; Galerierampe hat den Ursprung am unteren
// Ende und steigt von x = 0 (y = 0) nach x = 8 (y = 2, Tiefe z ±1,5)).
//
// Boden: 24 × 16 Terrazzokacheln à 4 × 4 m (Oberkante y = 0, FLOOR_Y = 0).
// Die Galerie liegt 2 m über dem Parkett (GALERIE_Y = 2,0) bei z = +22.
//
// Layout (Konzept/Level5-Nachtprobe-Konzept.md, spiegelgleich x → −x, alle
// Horizontalmaße ×2):
//   West   Mint-Basis (−40, 0, 0): Flaggenpodest (6 × 6 m) + Flaggenständer
//          (Mint-Kreis) in einer Nische (Akustikwände z = ±4,4, x −48…−32,4)
//          mit Vorhangportal (8 m breit) bei x = −32,4 als Zugang; warmes
//          Bühnenlicht (Punktlicht in der Kammer, ohne Leuchtplane).
//   Ost    Apricot-Basis (+40, 0, 0): spiegelgleich mit Flaggenständer (Apricot-
//          Raute) und Vorhangportal bei x = +32,4.
//   Mitte  Parkett mit Mittelgang: Konzertflügel (0, 0), vier Sitzinseln bei
//          (±14, ±6,4), je ein gedrehter Kulissenflügel vor jedem Basisportal
//          (±25,6, 0,4) – er unterbricht die Sicht auf die Flagge.
//   Nord   Kulissengang z ≈ −22 (z −31,8…−14,8): Trennwand aus Akustikwänden bei
//          z = −14,8 mit drei 8-m-Öffnungen (x ≈ −16, 0, +16) und offenen Enden an
//          den Basistaschen; im Gang sieben Transportkisten und zwei gedrehte
//          Kulissenflügel als Zickzack-Deckung.
//   Süd    Galerie z = +22 auf y = 2: zehn Galeriesegmente x −20…+20, an beiden
//          Enden je eine Galerierampe (x ±20…±36, 16 m lang, y 0 → 2). Brüstungen
//          an beiden Längskanten (z = 20,59 und 23,41) als Begrenzung und niedrige
//          Deckung; dahinter ein 8,3-m-Randgang an der Südmauer mit Spawns 4 und 8.
//   Rand   Akustikwand-Ring um die Karte (80 Module), vier Wandnischen an den
//          Basiszugängen (Nord-/Südwand bei x = ±36), zehn Wandstrahler an den
//          Abzweigen der Trennwand und an den Rampenachsen (West-/Ostwand z = 22).
//
// CTF: flags/flagPoints = [{ id:'mint', team:'mint', symbol:'circle', x:−40,
//   y:0,25, z:0, r:2,2, … }, { id:'apricot', team:'apricot', symbol:'diamond',
//   x:+40, y:0,25, z:0, r:2,2, … }] (y = Standfläche des Flaggenständers auf dem
//   Podest, footY = 0 = Fuß des Podests). ctf bündelt denselben Inhalt für die
//   Spielmodus-Anbindung.
(function (window) {
  'use strict';

  const BOUNDS = { minX: -48, maxX: 48, minZ: -32, maxZ: 32 };
  const MAP_ID = 'nachtprobe';
  const LEVEL = 5;
  const PLAYER_RADIUS = 0.45;
  const FLOOR_Y = 0;      // Oberkante der Terrazzokacheln
  const GALLERY_Y = 2.0;  // Oberkante der Galeriesegmente (Konzept: y = 2)
  const GALLERY_Z = 22;   // Galerie-Achse (verdoppelt: z = +22 m)
  const GALLERY_X = [-18, -14, -10, -6, -2, 2, 6, 10, 14, 18]; // 10 Segmente à 4 m, x −20…+20
  const RAMP_LEN = 16;    // Galerierampe ×2 in der Länge (8 m → 16 m, Steigung 2/16 = 0,125)
  const RAMP_HZ = 1.5;    // halbe Rampenbreite (3 m)
  const WALL_H = 4.0;     // Akustikwand / Vorhangportal: 4 m hoch
  const TILE = 4;
  const COLS = 24;        // 24 × 4 m = 96 m
  const ROWS = 16;        // 16 × 4 m = 64 m
  const PODEST_TOP = 0.25; // Flaggenpodest: 0,25 m hoch, Ursprung oben
  const FLAG_RADIUS = 2.2; // Aufnahme-/Interaktionsradius um den Podestfuß

  // Lobby-/Menü-Eintrag (Level 5, CTF).
  const LOBBY_ENTRY = {
    id: MAP_ID,
    param: 'map=' + MAP_ID,
    level: LEVEL,
    title: 'Nachtprobe',
    subtitle: 'Konzertsaal nach Mitternacht',
    mode: 'ctf',
    size: '96 × 64 m',
    spawns: 8,
    flags: 2,
  };

  // Feste CTF-Basen (Fuß des Flaggenpodests): West = Mint, Ost = Apricot.
  const FLAG_DEFS = [
    { id: 'mint', team: 'mint', name: 'Mint', symbol: 'circle', color: '#9be3c8', x: -40, z: 0, yaw: Math.PI / 2 },
    { id: 'apricot', team: 'apricot', name: 'Apricot', symbol: 'diamond', color: '#ffb58a', x: 40, z: 0, yaw: -Math.PI / 2 },
  ];

  // Mitternachts-Stimmung: dunkles Aubergine statt Mond-Teal; Rim in mattem
  // Messing (atmos.js kennt kein Preset für diese Karte → setRimColor).
  const RIM = { color: 0xd9a66a, intensity: 0.5, power: 3.0 };
  const SKY_COLOR = 0x120c17;

  // Spawnpunkte: je vier pro Team (West blickt nach Osten, Ost nach Westen),
  // alle auf freiem Parkett bzw. im Kulissengang / Südrandgang (alle ×2).
  const SPAWN_DEFS = [
    { x: -44.0, z: -12.4, yaw: Math.PI / 2 },    // West, Nordwest-Tasche
    { x: -44.0, z: 12.4, yaw: Math.PI / 2 },     // West, Südwest-Tasche
    { x: -29.2, z: -24.6, yaw: Math.PI / 2 },    // West, Kulissengang
    { x: -26.0, z: 28.2, yaw: Math.PI / 2 },     // West, Südrandgang hinter der Galerie
    { x: 44.0, z: -12.4, yaw: -Math.PI / 2 },    // Ost, Nordost-Tasche
    { x: 44.0, z: 12.4, yaw: -Math.PI / 2 },     // Ost, Südost-Tasche
    { x: 29.2, z: -24.6, yaw: -Math.PI / 2 },    // Ost, Kulissengang
    { x: 26.0, z: 28.2, yaw: -Math.PI / 2 },     // Ost, Südrandgang hinter der Galerie
  ];

  // ---------------------------------------------------------------------------
  // Statisches Backen (Draw-Call-Reduktion, gleiche Bauart wie wolkenarchiv.js)
  // ---------------------------------------------------------------------------
  // Der Builder klont je Variante EINEN Prototyp (Klone teilen Geometrie,
  // Materialien und Texturen) und verschmilzt danach alle statischen Meshes je
  // Material (+ Attribut-/Schatten-Signatur) zu einem Mesh. Nicht gebacken
  // werden Meshes mit userData.noBake und die Lichtgruppe (keepGroups). Die
  // Puls-Animation von Flaggenständer und Wandstrahler läuft über die geteilten
  // Materialien der Prototypen weiter, auch wenn deren Meshes gebacken sind.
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
    merged.name = 'Nachtprobe05_Gebaeude';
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
      mesh.name = 'Nachtprobe_' + (b.material.name || 'Material');
      mesh.castShadow = !!b.cast;
      mesh.receiveShadow = !!b.recv;
      mesh.renderOrder = b.order;
      merged.add(mesh);
    });
    return merged;
  }

  // Mitternachts-Licht: die Standardlichter der Szene (Hemisphäre, Sonne, Fill)
  // dimmen und warm/kühl einfärben, bevor die eigenen Lichter dazukommen.
  function tuneLights(scene) {
    scene.traverse(function (o) {
      if (o.isHemisphereLight) {
        o.color.setHex(0x9b86bb);
        o.groundColor.setHex(0x241d2d);
        o.intensity = 0.62;
      } else if (o.isDirectionalLight) {
        if (o.castShadow) { o.color.setHex(0xffdfb6); o.intensity = 1.25; }
        else { o.color.setHex(0x7e88c9); o.intensity = 0.36; }
      }
    });
  }

  // ---------------------------------------------------------------------------
  // Karten-Builder
  // ---------------------------------------------------------------------------
  function build(T, scene, A) {
    if (!T || !scene) throw new Error('Nachtprobe.build: THREE und scene werden benötigt.');
    if (!A || !A.terrazzoKachel || !A.akustikwand) {
      throw new Error('Nachtprobe.build: window.NACHTPROBE_ASSETS fehlt (nachtprobe-assets.bundle.js noch nicht geladen?).');
    }

    // Vor dem Einfügen der eigenen Lichter: Grundstimmung der Szene setzen.
    try { tuneLights(scene); } catch (_) { /* Lichtstimmung ist optional */ }

    const root = new T.Group();
    root.name = 'Nachtprobe05_Welt';

    const solids = [];     // Bewegung/Schüsse: shape box/ramp/cyl
    const obstacles = [];  // Fahrzeug-/Rover-Kollision: { x, z, r, kind }
    const items = [];      // keine interaktiven Module unter den 14 Bausteinen
    const ladders = [];
    const flags = [];      // zwei CTF-Flaggenpunkte (Mint West, Apricot Ost)
    const protoCache = new Map();
    const keepGroups = [];
    const strahlerSpots = []; // { x, z, y, yaw } für die echten SpotLights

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
        if (typeof factory !== 'function') throw new Error('Nachtprobe.build: Asset fehlt: ' + kind);
        proto = variant == null ? factory() : factory(variant);
        protoCache.set(key, proto);
      }
      return proto;
    }
    function place(factory, kind, x, z, yaw, opts) {
      opts = opts || {};
      const proto = getProto(kind, factory, opts.variant);
      const g = proto.clone(true);
      g.position.set(x, opts.y != null ? opts.y : 0, z);
      g.rotation.y = yaw || 0;
      root.add(g);
      if (opts.keep) keepGroups.push(g);
      return g;
    }

    // =========================================================================
    // 1 · Boden: 24 × 16 Terrazzokacheln à 4 m (Oberkante y = 0) → 96 × 64 m
    // =========================================================================
    for (let i = 0; i < COLS; i++) {
      for (let j = 0; j < ROWS; j++) {
        const tx = -48 + TILE / 2 + i * TILE;
        const tz = -32 + TILE / 2 + j * TILE;
        place(A.terrazzoKachel, 'terrazzoKachel', tx, tz, 0, { y: FLOOR_Y });
      }
    }

    // =========================================================================
    // 2 · Akustikwand-Ring um die 96 × 64 m große Karte (80 Module, 4 m hoch)
    // =========================================================================
    // Frontseite (+z) zeigt zur Karte: Nord yaw 0, Süd π, West +π/2, Ost −π/2.
    function perimeterWall(cx, cz, yaw, variant) {
      place(A.akustikwand, 'akustikwand', cx, cz, yaw, { y: FLOOR_Y, variant: variant });
      // Lokal: 4 m entlang x, 0,40 m entlang z – mit yaw dreht sich das Solid mit.
      solidBox(cx, cz, 2, 0.2, WALL_H, { yaw: yaw, wall: true, walk: false, outerWall: true });
    }
    for (let i = 0; i < 12; i++) {
      const cx = -44 + i * 8; // zwei 4-m-Module je 8-m-Schritt → 24 Module je Längswand
      for (const dx of [-2, 2]) {
        const vN = ((i + (dx < 0 ? 0 : 1)) % 2) === 0 ? 'a' : 'b';
        perimeterWall(cx + dx, -32, 0, vN);
        perimeterWall(cx + dx, 32, Math.PI, vN === 'a' ? 'b' : 'a');
      }
    }
    for (let j = 0; j < 8; j++) {
      const cz = -28 + j * 8; // 16 Module je Schmalseite
      for (const dz of [-2, 2]) {
        const vW = ((j + (dz < 0 ? 0 : 1)) % 2) === 0 ? 'b' : 'a';
        perimeterWall(-48, cz + dz, Math.PI / 2, vW);
        perimeterWall(48, cz + dz, -Math.PI / 2, vW === 'a' ? 'b' : 'a');
      }
    }

    // =========================================================================
    // 3 · Basen (West Mint, Ost Apricot): Nische, Podest, Flagge, Vorhangportal
    // =========================================================================
    const NICHE_HALF = 4.4; // Nischenwand z = ±4,4 (verdoppelt von ±2,2)
    const PORTAL_W = 2;     // Vorhangportal als größere Variante: 8 m breit (4 m × 2)
    const PODEST_H = 3.0;   // Flaggenpodest als größere Variante: 6 × 6 m (3 m × 2)

    function addBase(def) {
      const xBase = def.x;
      const dir = def.x < 0 ? 1 : -1;       // Öffnung der Nische zeigt zur Saalmitte
      const variant = def.team === 'mint' ? 'a' : 'b';
      const xPortal = xBase + dir * 7.6;    // West −32,4 · Ost +32,4
      const yawPortal = dir > 0 ? Math.PI / 2 : -Math.PI / 2;

      // 3a · Flaggenpodest (größere Variante, in der Fläche ×2): Ursprung oben →
      // y = 0,25 setzt die Standfläche auf 0,25; 6 × 6 m begehbare Platte.
      const podest = place(A.flaggenpodest, 'flaggenpodest', xBase, def.z, 0, { y: PODEST_TOP, variant: variant });
      podest.scale.set(2, 1, 2);
      solidBox(xBase, def.z, PODEST_H, PODEST_H, PODEST_TOP, { podest: true, team: def.team });
      obstacleBox(xBase, def.z, 0, PODEST_H, PODEST_H, 'podest');

      // 3b · Flaggenständer (Mint-Kreis / Apricot-Raute) steht auf dem Podest.
      const flagTop = PODEST_TOP + 2.2;
      place(A.flaggenstaender, 'flaggenstaender', xBase, def.z, def.yaw, { y: PODEST_TOP, variant: variant });
      solidCyl(xBase, def.z, 0.325, flagTop, { flag: true, team: def.team, walk: false });

      // 3c · Nischenwände (Akustikwand): z = ±4,4 von der Randmauer bis x = ±32,4
      // (4 Module je Seite und Basis: x = −34, −38, −42, −46 bzw. +34…+46).
      for (const side of [-1, 1]) {
        const wz = side * NICHE_HALF;
        const yawWall = side < 0 ? 0 : Math.PI; // Front zeigt in die Nische
        for (const k of [-6, -2, 2, 6]) {
          const wx = xBase - dir * k; // West: −34 / −38 / −42 / −46 · Ost: +34…+46
          place(A.akustikwand, 'akustikwand', wx, wz, yawWall, { y: FLOOR_Y, variant: side < 0 ? 'a' : 'b' });
          solidBox(wx, wz, 2, 0.2, WALL_H, { yaw: yawWall, wall: true, walk: false, nicheWall: true });
          obstacleBox(wx, wz, yawWall, 2, 0.2, 'wall');
        }
      }

      // 3d · Vorhangportal als Zugang (größere Variante: entlang z ×2 → 8 m breit,
      // 0,7 m tief, 4 m hoch). Pfosten bei z = ±3,66 (lokal x = ±1,83 × 2).
      const portal = place(A.vorhangportal, 'vorhangportal', xPortal, def.z, yawPortal, { y: FLOOR_Y, variant: 'b' });
      portal.scale.set(PORTAL_W, 1, 1);
      // Nur die beiden Pfosten blockieren (lokal x = ±3,66, 0,34 breit in x × 0,70 tief in z).
      // Der Durchgang dazwischen ist 6,64 m licht (5,74 m frei für den Spieler).
      for (const s of [-1, 1]) {
        solidBox(xPortal, def.z + s * 1.83 * PORTAL_W, 0.17 * PORTAL_W, 0.35, WALL_H, { yaw: yawPortal, wall: true, walk: false, portal: true });
        obstacles.push({ x: xPortal, z: def.z + s * 1.83 * PORTAL_W, r: 0.55, kind: 'portal' });
      }

      // 3e · Bühnenlicht: nur noch das warme Punktlicht in der Kammer. Die
      // frühere leuchtende Rückwand-Plane (oranges Oval auf einer Plane) saß
      // durch einen Vorzeichenfehler von xOuter (xBase + dir*8 = Portal statt
      // Randmauer ∓48) direkt vor der Kammer am Vorhangportal und wurde
      // entfernt (Grafikfehler: oranges Oval davor).
      const baseLight = new T.PointLight(0xffb36b, 28, 18, 2);
      baseLight.name = 'Nachtprobe_Buehnenlicht_' + def.team;
      baseLight.position.set(xBase - dir * 1.6, 3.1, def.z);
      lightHolder.add(baseLight);

      // CTF-Flaggenpunkt (Fuß des Podests = xBase, 0, z).
      flags.push({
        id: def.id,
        team: def.team,
        name: def.name,
        symbol: def.symbol,
        color: def.color,
        x: xBase,
        y: PODEST_TOP,   // Standfläche des Flaggenständers (Podest-Oberkante)
        z: def.z,
        footY: FLOOR_Y,  // Fuß des Flaggenpodests
        r: FLAG_RADIUS,
        yaw: def.yaw,
        podest: { x: xBase, z: def.z, hx: PODEST_H, hz: PODEST_H, top: PODEST_TOP },
      });
    }

    // Lichthalter vorab anlegen (wird von Basen und Wandstrahlern befüllt und
    // bleibt beim Backen stehen).
    const lightHolder = new T.Group();
    lightHolder.name = 'Nachtprobe05_Lichter';
    root.add(lightHolder);
    keepGroups.push(lightHolder);

    addBase(FLAG_DEFS[0]);
    addBase(FLAG_DEFS[1]);

    // =========================================================================
    // 4 · Nord: Trennwand bei z = −14,8 (8 Module, Öffnungen 8 m / 8 m / offene Enden)
    // =========================================================================
    // Module bei x = ±6, ±10, ±22, ±26; Öffnungen x −20…−12, −4…+4, +12…+20 sowie
    // die offenen Enden an den Basistaschen (|x| 28…32,4).
    for (const wx of [-26, -22, -10, -6, 6, 10, 22, 26]) {
      const variant = (Math.abs(wx) >= 22) ? 'b' : 'a';
      place(A.akustikwand, 'akustikwand', wx, -14.8, 0, { y: FLOOR_Y, variant: variant });
      solidBox(wx, -14.8, 2, 0.2, WALL_H, { wall: true, walk: false, partition: true });
      obstacleBox(wx, -14.8, 0, 2, 0.2, 'wall');
    }

    // =========================================================================
    // 5 · Süd: Galerie bei z = +22 (Deck y = 2,0) mit Rampen und Brüstungen
    // =========================================================================
    // Zehn Decksegmente 4 × 3 m, x −20…+20. Ursprung des Galeriesegments liegt
    // auf der begehbaren Oberseite → y = GALLERY_Y.
    GALLERY_X.forEach(function (dx, i) {
      place(A.galeriesegment, 'galeriesegment', dx, GALLERY_Z, 0, { y: GALLERY_Y, variant: i === 5 ? 'b' : 'a' });
      solidBox(dx, GALLERY_Z, 2, 1.5, GALLERY_Y, { catwalk: true, gallery: true });
      obstacleBox(dx, GALLERY_Z, 0, 2, 1.5, 'gallery');
    });

    // Galerierampen als größere Varianten: Länge ×2 (8 m → 16 m), Steigung 2/16 = 0,125.
    const RAMP_SLOPE = 2 / RAMP_LEN;
    // West-Rampe: steigt von x = −36 (y = 0) auf x = −20 (y = 2) – Variante 'a'
    // steigt lokal nach +x. Solid: y0 = 1,0 in der Mitte.
    const rampW = place(A.galerierampe, 'galerierampe', -36, GALLERY_Z, 0, { y: FLOOR_Y, variant: 'a' });
    rampW.scale.set(2, 1, 1);
    solidRamp(-28, GALLERY_Z, FLOOR_Y + 1.0, 0, RAMP_SLOPE, 0, RAMP_LEN / 2, RAMP_HZ, { catwalk: true, ramp: true });
    obstacleBox(-28, GALLERY_Z, 0, RAMP_LEN / 2, RAMP_HZ, 'gallery-ramp');
    // Ost-Rampe: um π gedreht, steigt von x = +36 (y = 0) auf x = +20 (y = 2).
    const rampE = place(A.galerierampe, 'galerierampe', 36, GALLERY_Z, Math.PI, { y: FLOOR_Y, variant: 'b' });
    rampE.scale.set(2, 1, 1);
    solidRamp(28, GALLERY_Z, FLOOR_Y + 1.0, Math.PI, RAMP_SLOPE, 0, RAMP_LEN / 2, RAMP_HZ, { catwalk: true, ramp: true });
    obstacleBox(28, GALLERY_Z, 0, RAMP_LEN / 2, RAMP_HZ, 'gallery-ramp');

    // Seitliche Rampenbegrenzung (die Modelle tragen auf z = ±1,44 Handläufe
    // bis 1,05 m über der Laufsohle): als nicht begehbare Rampen-Solids, damit
    // niemand seitlich von der Rampe rutscht.
    for (const rz of [GALLERY_Z - 1.44, GALLERY_Z + 1.44]) {
      solidRamp(-28, rz, FLOOR_Y + 1.0 + 1.05, 0, RAMP_SLOPE, 0, RAMP_LEN / 2, 0.06, { walk: false, rampRail: true, railing: true });
      solidRamp(28, rz, FLOOR_Y + 1.0 + 1.05, Math.PI, RAMP_SLOPE, 0, RAMP_LEN / 2, 0.06, { walk: false, rampRail: true, railing: true });
    }

    // Brüstungen (4 × 1,10 × 0,18 m) an beiden Längskanten des Decks: Innenkante
    // z = 20,59 (zur Saalmitte) und Außenkante z = 23,41 (Südrandgang). Sie sind
    // Begrenzung (Solid bis 3,10 m, damit man nicht über die 1,10-m-Brüstung
    // springt) und niedrige Deckung (Schüsse bis 3,10 m werden gestoppt).
    GALLERY_X.forEach(function (dx, i) {
      [GALLERY_Z - 1.41, GALLERY_Z + 1.41].forEach(function (ez, k) {
        const variant = ((i + k) % 2) === 0 ? 'a' : 'b';
        place(A.bruestung, 'bruestung', dx, ez, 0, { y: GALLERY_Y, variant: variant });
        solidBox(dx, ez, 2, 0.09, GALLERY_Y + 1.10, { railing: true, walk: false, galleryRail: true });
      });
    });

    // =========================================================================
    // 6 · Mitte: Parkett-Deckung (Konzertflügel, Sitzinseln, Kulissenflügel)
    // =========================================================================
    // Geschlossener Konzertflügel nahe der Saalmitte (2,70 × 1,21 × 1,54 m).
    place(A.konzertfluegel, 'konzertfluegel', 0, 0, 0, { y: FLOOR_Y, variant: 'a' });
    solidBox(0, 0, 1.36, 0.78, FLOOR_Y + 1.15, { cover: true, piano: true });
    obstacleBox(0, 0, 0, 1.36, 0.78, 'piano');

    // Vier gepolsterte Sitzinseln (3,40 × 1,15 × 1,60 m), Blick zur Saalmitte (×2).
    const SEATS = [
      [-14, -6.4, 'a', 0],
      [14, -6.4, 'a', 0],
      [-14, 6.4, 'b', Math.PI],
      [14, 6.4, 'b', Math.PI],
    ];
    for (const [sx, sz, variant, yaw] of SEATS) {
      place(A.sitzinsel, 'sitzinsel', sx, sz, yaw, { y: FLOOR_Y, variant: variant });
      solidBox(sx, sz, 1.7, 0.8, FLOOR_Y + 1.15, { yaw: yaw, cover: true, seat: true });
      obstacleBox(sx, sz, yaw, 1.7, 0.8, 'seat');
    }

    // Gedrehte Kulissenflügel vor den Basisportalen: sie kreuzen die Sichtachse
    // zur Flagge (West yaw +0,92, Ost gespiegelt −0,92; ×2 gesetzt).
    const SIGHT_WINGS = [
      [-25.6, 0.4, 0.92, 'b'],
      [25.6, 0.4, -0.92, 'a'],
    ];
    for (const [wx, wz, yaw, variant] of SIGHT_WINGS) {
      place(A.kulissenfluegel, 'kulissenfluegel', wx, wz, yaw, { y: FLOOR_Y, variant: variant });
      solidBox(wx, wz, 1.6, 0.225, FLOOR_Y + 2.8, { yaw: yaw, wall: true, wing: true });
      obstacleBox(wx, wz, yaw, 1.6, 0.225, 'wing');
    }

    // =========================================================================
    // 7 · Nord: Kulissengang z ≈ −22 mit Transportkisten und Kulissenflügeln
    // =========================================================================
    // Fünf Kisten ×2 gesetzt plus zwei weitere (Gesamtdeckung für die doppelt so
    // lange und breite Gangfläche).
    const CRATES = [
      [-25.2, -20.0, 0.35, 'a'],
      [25.2, -20.0, -0.35, 'a'],
      [-14.8, -26.0, -0.30, 'b'],
      [14.8, -26.0, 0.30, 'b'],
      [0, -26.8, 0.12, 'a'],
      [-20.5, -25.2, -0.18, 'b'],
      [20.5, -25.2, 0.18, 'a'],
    ];
    for (const [cx, cz, yaw, variant] of CRATES) {
      place(A.transportkiste, 'transportkiste', cx, cz, yaw, { y: FLOOR_Y, variant: variant });
      solidBox(cx, cz, 0.764, 0.454, FLOOR_Y + 1.10, { yaw: yaw, cover: true, crate: true });
      obstacleBox(cx, cz, yaw, 0.764, 0.454, 'crate');
    }
    const GANG_WINGS = [
      [-10.0, -23.0, 1.35, 'a'],
      [10.0, -23.0, -1.35, 'b'],
    ];
    for (const [wx, wz, yaw, variant] of GANG_WINGS) {
      place(A.kulissenfluegel, 'kulissenfluegel', wx, wz, yaw, { y: FLOOR_Y, variant: variant });
      solidBox(wx, wz, 1.6, 0.225, FLOOR_Y + 2.8, { yaw: yaw, wall: true, wing: true });
      obstacleBox(wx, wz, yaw, 1.6, 0.225, 'wing');
    }

    // =========================================================================
    // 8 · Rand: Wandnischen an den Basiszugängen (Nord-/Südwand, x = ±36)
    // =========================================================================
    // Die Nische (1,20 × 3,50 × 3,60 m) ragt mit ihrem Körper hinter die
    // Mauer; ihre Front liegt bündig in der Wandinnenfläche (z = ∓31,8).
    // Nordwand: yaw 0, Mitte z = −33,6 · Südwand: yaw π, Mitte z = +33,6.
    const NISCHEN = [
      [-36, -33.6, 0, 'a'],
      [36, -33.6, 0, 'b'],
      [-36, 33.6, Math.PI, 'a'],
      [36, 33.6, Math.PI, 'b'],
    ];
    for (const [nx, nz, yaw, variant] of NISCHEN) {
      place(A.wandnische, 'wandnische', nx, nz, yaw, { y: FLOOR_Y, variant: variant });
    }

    // =========================================================================
    // 9 · Wandstrahler: markieren Abzweige (Trennwand) und Rampenanfänge
    // =========================================================================
    // Westliche Hälfte Variante 'b' (Mint-Kreis), östliche Variante 'a' (Bernstein).
    // Trennwand-Front liegt bei z = −14,6 (Wandmitte −14,8 + 0,2); je Öffnung
    // (±4…±8, ±12…±20) stehen zwei Strahler, dazu die beiden Rampenachsen.
    const STRAHLER = [
      [-10.6, -14.6, 0, 1.55, 'b'],
      [-5.4, -14.6, 0, 1.55, 'b'],
      [-25.2, -14.6, 0, 1.55, 'b'],
      [-21.2, -14.6, 0, 1.55, 'b'],
      [5.4, -14.6, 0, 1.55, 'a'],
      [10.6, -14.6, 0, 1.55, 'a'],
      [21.2, -14.6, 0, 1.55, 'a'],
      [25.2, -14.6, 0, 1.55, 'a'],
      // Rampenachsen an der West-/Ostwand (Innenfläche x = ∓47,8), z = +22.
      [-47.8, 22, Math.PI / 2, 1.55, 'b'],
      [47.8, 22, -Math.PI / 2, 1.55, 'a'],
    ];
    for (const [sx, sz, yaw, sy, variant] of STRAHLER) {
      place(A.wandstrahler, 'wandstrahler', sx, sz, yaw, { y: sy, variant: variant });
      strahlerSpots.push({ x: sx, y: sy, z: sz, yaw: yaw });
    }

    // =========================================================================
    // 9b · Set-Dressing (rein dekorativ, KOLLISIONSFREI – keine Solids/obstacles)
    // =========================================================================
    // 70/30-Dichte: Cluster an Portalen, Rampen, Sitzinseln und im Kulissengang;
    // die Laufachsen (z = 0, Basenzugänge, Rampen) bleiben frei. Alles läuft
    // über place()-Klone (geteilte Materialien) und wird mitgebacken.
    const DECO = [];
    function deco(name, variant, x, z, yaw, y) {
      DECO.push([name, variant, x, z, yaw, y == null ? FLOOR_Y : y]);
    }

    // Kronleuchter über der Mittelachse (Hero-Reihe: Flügel · Läufer · Galerie-
    // blick); hängen bei 3,62 m, unterste Kugel ≈ 2,7 m – über Kopf- und
    // Projektilhöhe, kein Einfluss auf Sichtbarkeit.
    deco('saalkronleuchter', 'a', -14, 0, 0, 3.62);
    deco('saalkronleuchter', 'a', 0, 0, 0, 3.62);
    deco('saalkronleuchter', 'b', 14, 0, 0, 3.62);

    // Dunkle Folienkulissen als Backdrop hinter den Flaggenpodesten (an der
    // West-/Ostwand, teamfarbig: Mint a / Apricot b).
    deco('saalkulisse', 'a', -47.55, 0, Math.PI / 2);
    deco('saalkulisse', 'b', 47.55, 0, -Math.PI / 2);

    // Läufer auf den Sichtachsen: Portal → Flügel → Galerie sowie im
    // Kulissengang (quer gestellt) und vor der Galerie (Rampe einladen).
    deco('teppichzone', 'a', -9.5, 0, 0);
    deco('teppichzone', 'b', 9.5, 0, 0);
    deco('teppichzone', 'a', -7, -25.6, Math.PI / 2);
    deco('teppichzone', 'b', 7, -25.6, Math.PI / 2);
    deco('teppichzone', 'a', -16, 18.8, 0);
    deco('teppichzone', 'b', 16, 18.8, 0);

    // Stuhlfächer vor den Sitzinseln (3 je Insel, leicht gefächert zur Mitte).
    const CHAIR_FANS = [
      [-14, -4.7, 0], [14, -4.7, 0], [-14, 4.7, Math.PI], [14, 4.7, Math.PI],
    ];
    for (const [fx, fz, fyaw] of CHAIR_FANS) {
      for (let i = -1; i <= 1; i++) {
        const v = i === 0 ? 'a' : 'b';
        const dz = (fyaw === 0 ? -1 : 1) * Math.abs(i) * 0.14;
        deco('stuhl', v, fx + i * 0.78, fz + dz, fyaw + i * 0.22);
      }
    }

    // Notenständer: Bogen am Konzertflügel (Orchesterprobe) + je einer an den
    // äußeren Sitzinseln.
    deco('notenstaender', 'a', -1.5, -1.75, 0);
    deco('notenstaender', 'b', 0, -2.25, 0);
    deco('notenstaender', 'a', 1.5, -1.75, 0);
    deco('notenstaender', 'b', -12.3, -4.6, 0.3);
    deco('notenstaender', 'a', 12.3, 4.6, Math.PI + 0.3);
    deco('notenstaender', 'b', -12.3, 4.6, Math.PI - 0.3);
    deco('notenstaender', 'a', 12.3, -4.6, -0.3);

    // Stehleuchten flankieren Portale und Rampenköpfe (Marker der Wege).
    deco('leuchtkugel', 'a', -32.4, 4.9, 0);
    deco('leuchtkugel', 'a', -32.4, -4.9, 0);
    deco('leuchtkugel', 'b', 32.4, 4.9, 0);
    deco('leuchtkugel', 'b', 32.4, -4.9, 0);
    deco('leuchtkugel', 'a', -45.6, 18.2, Math.PI / 2);
    deco('leuchtkugel', 'a', -45.6, 25.8, Math.PI / 2);
    deco('leuchtkugel', 'b', 45.6, 18.2, -Math.PI / 2);
    deco('leuchtkugel', 'b', 45.6, 25.8, -Math.PI / 2);
    deco('leuchtkugel', 'a', -43, -28.6, Math.PI / 2);
    deco('leuchtkugel', 'b', 43, -28.6, -Math.PI / 2);

    // Instrumentenkoffer im Kulissengang (an die Kisten-Cluster andocken).
    deco('instrumentkoffer', 'a', -17.5, -29.2, 0.4);
    deco('instrumentkoffer', 'b', 18, -29, -0.3);
    deco('instrumentkoffer', 'a', 4.5, -29.4, 0.1);
    deco('instrumentkoffer', 'b', -4.5, -29.6, -0.15);
    deco('instrumentkoffer', 'a', -27.5, -29, 0.25);
    deco('instrumentkoffer', 'b', 27.5, -29, -0.25);

    // Vasen: in den Nischen der Basiszugänge und an den Galerieenden.
    deco('dekovase', 'a', -36, -31, 0);
    deco('dekovase', 'b', 36, -31, 0);
    deco('dekovase', 'a', -36, 31, 0);
    deco('dekovase', 'b', 36, 31, 0);
    deco('dekovase', 'a', -16, 23.0, 0, GALLERY_Y);
    deco('dekovase', 'b', 16, 23.0, 0, GALLERY_Y);

    // Stimmgerät-Wagen: einer am Flügel (leuchtend), einer im Kulissengang.
    deco('stimmgeraet', 'a', 2.9, 2.6, -0.5);
    deco('stimmgeraet', 'b', -12.3, -28.4, 0.2);

    // Fanfarenständer flankieren die Portale (Musik-Motiv am Tor).
    deco('saalfanfare', 'a', -30.8, 4.9, Math.PI / 2 + 0.2);
    deco('saalfanfare', 'b', -30.8, -4.9, Math.PI / 2 - 0.2);
    deco('saalfanfare', 'b', 30.8, 4.9, -Math.PI / 2 - 0.2);
    deco('saalfanfare', 'a', 30.8, -4.9, -Math.PI / 2 + 0.2);

    for (const [name, variant, x, z, yaw, y] of DECO) {
      const factory = A[name];
      if (typeof factory !== 'function') continue; // Bündel ohne das Asset → überspringen
      place(factory, name, x, z, yaw, { y: y, variant: variant });
    }

    // =========================================================================
    // 9c · Staubglitzer im Strahlerlicht (Partikeleffekt 1, sparsam)
    // =========================================================================
    // 60 schwebende Staubkörnchen in den Lichtkegeln der Wandstrahler: langsam
    // sinkend, gelegentlich aufflackernd. Points mit AdditiveBlending,
    // depthWrite:false, frustumCulled:false, renderOrder unter den Partikeln
    // des HUD-Kreises. Kein Solid, kein Strahl – nur Atmosphäre.
    const motes = [];
    const MOTE_COUNT = 60;
    const motePos = new Float32Array(MOTE_COUNT * 3);
    for (let i = 0; i < MOTE_COUNT; i++) {
      const sp = strahlerSpots[i % strahlerSpots.length];
      const c = Math.cos(sp.yaw), s = Math.sin(sp.yaw);
      const lx = (Math.random() - 0.5) * 0.5;   // quer zum Kegel
      const lz = 0.3 + Math.random() * 0.8;     // entlang des Kegels
      motes.push({
        x: sp.x + lx * c + lz * s,
        y: sp.y + 0.7 - Math.random() * 0.9,
        z: sp.z - lx * s + lz * c,
        vy: -(0.045 + Math.random() * 0.05),
        phase: Math.random() * Math.PI * 2,
      });
      motePos[i * 3] = motes[i].x;
      motePos[i * 3 + 1] = motes[i].y;
      motePos[i * 3 + 2] = motes[i].z;
    }
    const moteGeo = new T.BufferGeometry();
    moteGeo.setAttribute('position', new T.BufferAttribute(motePos, 3));
    const moteMat = new T.PointsMaterial({
      color: 0xffe4b8, size: 0.035, transparent: true, opacity: 0.55,
      blending: T.AdditiveBlending, depthWrite: false, sizeAttenuation: true,
    });
    const motePoints = new T.Points(moteGeo, moteMat);
    motePoints.name = 'Nachtprobe_Staubglitzer';
    // noBake ist Pflicht: Points sind keine Meshes, aber das Bake-Cleanup
    // entfernt alle Root-Kinder ohne noBake/keep – ohne das Flag wären die
    // Staubkörnchen nie gerendert worden (Fix 26.12.2026).
    motePoints.userData.noBake = true;
    motePoints.frustumCulled = false;
    motePoints.renderOrder = 19;
    root.add(motePoints);

    // Höhe der Kegel je Strahler (oben = Abgang an der Lampe, unten = Boden).
    function spTopY(m) { return 1.55; }
    function spBottomY(m) { return 0.35 + 0.12 * Math.sin(m.phase); }

    // =========================================================================
    // 10 · Wandstrahler: warme Pools + Trennlichter statt 10 SpotLights
    // =========================================================================
    // FPS-Fix 26.12.2026: Die zehn SpotLights (je 0xffc386, Intensität 3,2,
    // Distanz 1,45, 0,60 rad, Penumbra 0,78, decay 2) waren der Kostentreiber
    // der Karte – headless gemessen ~38 FPS (80,6 → 118,6 mit ausgeblendeten
    // Orbital-Lichtern), weil jeder Spot im Fragment-Shader für jedes Pixel
    // aller Standard-Materialien gerechnet wird. Die acht QA-Punktlichter
    // (Abschnitt 10b) kosten dagegen nur ~1,4 FPS und bleiben unverändert.
    //
    // Ersatz, ohne den Look zu ändern: An jeder Wandstrahler-Position leuchtet
    // ein additiver Lichtpool direkt an der Wand (Kreisfläche mit radialem
    // Vertex-Farbverlauf, gather in EINEM InstancedMesh = 1 Draw-Call); er
    // flackert mit demselben Takt wie vorher die SpotLights. Das Milchglas
    // des Strahler-Modells ist emissiv und pulsiert weiter (userData.update
    // der Prototypen), der Staubglitzer (Abschnitt 9c) markiert den
    // Lichtwurf. Zwei warme Trennlichter waschen die Front der Trennwand –
    // vorher Aufgabe von acht der zehn SpotLights; die Rampenachsen an
    // West-/Ostwand liegen weiter im Reichweitenbereich der Wandfluter.
    const STRAHLER_POOL_OPACITY = 0.5;
    const poolGeo = new T.CircleGeometry(0.72, 28);
    (function paintPoolGradient() {
      // Radialer Verlauf Mitte warm → Rand schwarz: additiv geblendet wirkt
      // das wie ein weicher Lichtfleck ohne Textur.
      const pos = poolGeo.attributes.position;
      const colors = new Float32Array(pos.count * 3);
      for (let i = 0; i < pos.count; i++) {
        const t = Math.min(1, Math.hypot(pos.getX(i), pos.getY(i)) / 0.72);
        const b = Math.pow(1 - t, 2.1);
        colors[i * 3] = colors[i * 3 + 1] = colors[i * 3 + 2] = b;
      }
      poolGeo.setAttribute('color', new T.BufferAttribute(colors, 3));
    })();
    const poolMat = new T.MeshBasicMaterial({
      color: 0xffc386, vertexColors: true, transparent: true,
      opacity: STRAHLER_POOL_OPACITY, blending: T.AdditiveBlending,
      depthWrite: false, fog: false,
    });
    const pools = new T.InstancedMesh(poolGeo, poolMat, strahlerSpots.length);
    pools.name = 'Nachtprobe_Strahlerpools';
    pools.userData.noBake = true; // transparent/additiv, flackert über poolMat
    pools.renderOrder = 3;
    (function placePools() {
      const dir3 = new T.Vector3();
      const fwd = new T.Vector3(0, 0, 1);
      const m4 = new T.Matrix4();
      const q = new T.Quaternion();
      const scl = new T.Vector3(1, 1.3, 1); // Licht fleckt an der Wand leicht länglich
      strahlerSpots.forEach(function (sp, i) {
        // Wand-Normale (zur Karte hinein) = lokale +z-Achse, um yaw gedreht.
        dir3.set(Math.sin(sp.yaw), 0, Math.cos(sp.yaw)).normalize();
        q.setFromUnitVectors(fwd, dir3);
        m4.compose(
          new T.Vector3(sp.x + dir3.x * 0.012, sp.y + 0.5, sp.z + dir3.z * 0.012),
          q, scl,
        );
        pools.setMatrixAt(i, m4);
      });
      pools.instanceMatrix.needsUpdate = true;
    })();
    root.add(pools);

    // Trennlichter: waschen die Front der Trennwand (z = −14,6) und die
    // Spieler in den Öffnungen – E-W-symmetrisch, CTF-fair. Zwei Punktlichter
    // kosten zusammen < 0,5 FPS.
    for (const tlX of [-16, 16]) {
      const tl = new T.PointLight(0xffc386, 9, 11, 2);
      tl.name = 'Nachtprobe_Trennlicht';
      tl.position.set(tlX, 2.1, -13.7);
      lightHolder.add(tl);
    }

    // =========================================================================
    // 10b · QA-Fix „pechschwarze Flächen“: dezente Punktlichter (CTF-symmetrisch)
    // =========================================================================
    // (a) Ost-/Westwand: Die Akustikwand-Front ist außerhalb der Bühnenlichter
    //     der Basen praktisch unbeleuchtet und las als schwarze, detaillose
    //     Platte. Vier warme Wandfluter (E-W-symmetrisch) heben die Stofffelder
    //     in den Bändern z ≈ ±14…±27 hervor – zusammen mit dem Bühnenlicht der
    //     Basen ist damit die ganze Wand abgestuft lesbar.
    // (b) Südrandgang hinter der Galeriebrüstung: zwei warme Lichter heben den
    //     schwarzen Bodenstreifen auf dem Parkett; zwei kleine Lichter an den
    //     Leuchtkugeln (±45,6 | 25,8) erden die Kandelaber, die zuvor über
    //     schwarzem Grund schwebten.
    // Keine Solids/Obstacles, kein Einfluss auf Kollision, Spawns oder CTF.
    const WASH = [
      [46.0, 20.0], [46.0, -20.0], [-46.0, 20.0], [-46.0, -20.0],
    ];
    for (const washPos of WASH) {
      const wash = new T.PointLight(0xd9b08c, 9, 14, 2);
      wash.name = 'Nachtprobe_Wandfluter';
      wash.position.set(washPos[0], 3.0, washPos[1]);
      lightHolder.add(wash);
    }
    const CORRIDOR = [[-26, 27.6], [26, 27.6]];
    for (const corPos of CORRIDOR) {
      const cor = new T.PointLight(0xd9ab84, 14, 20, 2);
      cor.name = 'Nachtprobe_Randganglicht';
      cor.position.set(corPos[0], 2.7, corPos[1]);
      lightHolder.add(cor);
    }
    for (const lampX of [-45.6, 45.6]) {
      const kugel = new T.PointLight(0xffc38a, 6, 9, 2);
      kugel.name = 'Nachtprobe_Leuchtkugel_Licht';
      kugel.position.set(lampX, 1.7, 25.8);
      lightHolder.add(kugel);
    }

    // =========================================================================
    // 11 · Spawns (8) und Einbinden
    // =========================================================================
    const spawns = SPAWN_DEFS.map(function (sp) { return { x: sp.x, z: sp.z, yaw: sp.yaw }; });

    scene.add(root);
    root.updateMatrixWorld(true);

    // Puls-Animation: die (nicht in der Szene stehenden) Prototypen halten die
    // Update-Funktionen und teilen ihre Materialien mit allen Klonen.
    const animated = [];
    ['flaggenstaender|a', 'flaggenstaender|b', 'wandstrahler|a', 'wandstrahler|b'].forEach(function (key) {
      const proto = protoCache.get(key);
      if (proto && proto.userData && typeof proto.userData.update === 'function') animated.push(proto);
    });

    // =========================================================================
    // 12 · Backen, Himmel/Dunst, Rim
    // =========================================================================
    let baked = null;
    try {
      root.updateMatrixWorld(true);
      baked = bakeWorld(T, root);
    } catch (err) {
      baked = null;
      if (window.console) console.warn('[Nachtprobe] Statisches Backen übersprungen:', err);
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

    // Nachtkulisse: dunkles Aubergine mit leichtem Dunst.
    try {
      scene.background = new T.Color(SKY_COLOR);
      scene.fog = new T.FogExp2(SKY_COLOR, 0.0105);
    } catch (_) { /* Hintergrund ist optional */ }

    // Rim-Light (mattes Messing) für alle Standard-Materialien der Szene.
    if (window.GCAtmos) {
      try {
        window.GCAtmos.setRimColor(RIM.color, RIM.intensity, RIM.power, T);
        window.GCAtmos.applyRimToScene(scene);
        window.GCAtmos.autoAttach(scene, 2500);
      } catch (e) { console.warn('[Nachtprobe] Rim fehlgeschlagen:', e); }
    }

    function heightAt(x, z) { return FLOOR_Y; } // ebene Terrazzofläche; Galerie/Rampen über solids

    // Ambient-Sound-Zustand (sehr dezent, siehe update).
    let ambientTimer = 3.5;
    let taktMode = true;

    function update(dt, elapsed) {
      const t = elapsed || 0;
      // Flaggenständer (Leuchtsymbol-Puls) und Wandstrahler (Glas + Flackern).
      for (let i = 0; i < animated.length; i++) animated[i].userData.update(t);
      // Strahlerpools mit demselben Flackern wie früher die SpotLights.
      const flicker = 1
        + 0.013 * Math.sin(t * 3.1)
        + 0.007 * Math.sin(t * 7.7 + 0.8)
        + 0.004 * Math.sin(t * 13.4 + 1.6);
      poolMat.opacity = STRAHLER_POOL_OPACITY * flicker;
      // Staubglitzer: langsam sinken, am Kegelende oben wieder einsetzen.
      if (motePoints) {
        const pos = moteGeo.attributes.position.array;
        for (let i = 0; i < motes.length; i++) {
          const m = motes[i];
          m.y += m.vy * (dt || 0.016);
          if (m.y < spBottomY(m)) m.y = spTopY(m);
          pos[i * 3 + 1] = m.y;
        }
        moteGeo.attributes.position.needsUpdate = true;
      }
      // Ambient-Sound: alle 6–11 s ein sehr leiser Takt-Schlag (Metronom des
      // Saals), zusätzlich alle 14–22 s ein entfernter Glockenton.
      ambientTimer -= (dt || 0.016);
      if (ambientTimer <= 0) {
        try {
          if (window.GC && window.GC.Sound && typeof window.GC.Sound.play === 'function') {
            window.GC.Sound.play(taktMode ? 'takt' : 'bell', taktMode ? 0.12 : 0.08);
          }
        } catch (_) { /* Sound ist optional */ }
        ambientTimer = taktMode ? (6 + Math.random() * 5) : (14 + Math.random() * 8);
        taktMode = !taktMode;
      }
    }

    const ctf = {
      enabled: true,
      mode: 'ctf',
      teams: ['mint', 'apricot'],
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
      // CTF-Flaggenpunkte (Mint West, Apricot Ost).
      flags: flags,
      flagPoints: flags,
      ctf: ctf,
      // Karten-Kennung für Menü/Lobby (Level 5).
      id: MAP_ID,
      mapId: MAP_ID,
      name: LOBBY_ENTRY.subtitle,
      title: LOBBY_ENTRY.title,
      level: LEVEL,
      lobbyEntry: LOBBY_ENTRY,
    };
  }

  window.Nachtprobe = {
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

  // Rim-Ton dieser Seite auf mattes Messing setzen, sobald sie als Nachtprobe
  // lädt (?map=nachtprobe). Analog zu wolkenarchiv.js/insel.js: nachtprobe.js
  // wird immer geladen, daher hier die URL-Prüfung; die Szene kommt aus game.js
  // (window.MoonGame.scene) und wird kurz gepollt.
  (function () {
    if (!/([?&])map=nachtprobe\b/i.test(location.search)) return;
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
