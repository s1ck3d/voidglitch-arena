// Desert Wasteland – Level 3 · „Sandbruch – Pumpstation 03“ – Karten-Builder.
//
// Vertrag wie Umgebung/glutwerk.js (window.Glutwerk.build) bzw. MoonBase.build:
//   window.Wueste.build(T, scene, assets) -> {
//     group, items, obstacles, solids, ladders, playerRadius, update,
//     heightAt, bounds, spawns, id, lobbyEntry
//   }
//
// Achsen (einheitlich, wie glutwerk.js): Konzept x → Spiel x, Konzept y → Spiel z,
// Konzept z → Spiel y. Nord = −z, Süd = +z, West = −x, Ost = +x.
// Arena-Hülle: 96 × 64 m, x −48…+48, z −32…+32; ebener Sandboden auf y = 0.
// Ewige Wüste (Dezember 2026): begehbar weiter bis x ±192, z ±128 (4× der
// Kantenlängen). Boden, Ferndünen, Telegrafenlauf und Dressing ziehen mit
// hinaus; erst an der neuen Kante greift die Bewegungs-Klemmung (game.js).
//
// Grob-Layout (West/Ost gespiegelt, Nord und Süd verschieden):
//   Startkammern   |x| = 36…46, z = −10…+10, zwei Ausgänge bei z = ±8 (4 m breit)
//   Verteiler      x = ±28 (Quergang, verbindet Kammern, Mitte, Nord- und Südweg)
//   Mitte          Pumpenturm (0, 0), Kontrollpunkt-/Sonnenring, Pipeline entlang z = 0
//   Nord           Laufsteg z = −21: Decks x −12…+12 (y = 1), Rampen |x| = 12…20, Geländer
//   Süd            Wartungskorridor z = 19…23 zwischen Betonwänden, x = −28…+28,
//                  gegenläufige Wandversätze (Sichtbruch) bei x = −14 und x = +14
//   Beckenrand     Sedimenttanks (±17, −11) und (±17, +10,5), Rohrbögen, Sandwehen
//   Tote Ecken     Schrottnester (10), Felsplatten (12)
//
// Kollision: Die Module selbst bringen keine Kollision mit; der Builder legt für
// jeden platzierten Baustein Solids an (shape box/ramp mit yaw, top, far). Wände,
// Tanks, Rohre, Pumpen, Geländer sind Blocker (walk:false); Boden, Rampen,
// Laufstege, Turm-Sockel/-Deck, Betonblöcke, Felsplatten und Schrott sind begehbar.
(function (window) {
  'use strict';

  // Begehbare Wüste: Arena-Kern 96 × 64 m, dahinter weiter Sand bis ±192/±128
  // (4× der alten Kantenlängen). Erst dort greift die Klemmung aus game.js —
  // davor keine unsichtbare Wand mehr am alten Kartenrand.
  const BOUNDS = { minX: -192, maxX: 192, minZ: -128, maxZ: 128 };
  const MAP_ID = 'wueste';
  const LEVEL = 3;
  const PLAYER_RADIUS = 0.45;
  const TILE = 4;      // Kantenlänge der Bodenkachel
  const COLS = 24;     // 24 × 4 m = 96 m
  const ROWS = 16;     // 16 × 4 m = 64 m

  // Lobby-/Menü-Eintrag für das Multiplayer-Menü (Level 3).
  const LOBBY_ENTRY = {
    id: MAP_ID,
    param: 'map=' + MAP_ID,
    level: LEVEL,
    title: 'Desert Wasteland',
    subtitle: 'Sandbruch – Pumpstation 03',
    size: '384 × 256 m',
    spawns: 12,
  };

  // ---------------------------------------------------------------------------
  // Statisches Backen (Draw-Call-Reduktion)
  // ---------------------------------------------------------------------------
  // Die Wüstenmodule bestehen aus vielen Einzel-Meshes (Betonwand 45, Pumpe 96,
  // Rohr 60, Turm 227 …). Der Builder klont je Variante EINEN Prototyp – alle
  // Klone teilen damit Geometrie, Materialien und Texturen. Anschließend werden
  // alle statischen Teile je Material (plus Attribut-/Schatten-Signatur) zu je
  // einem Mesh verschmolzen. Aus ~2700 Einzel-Meshes werden so ~90 Draw-Calls.
  // Schlägt das Backen fehl, bleibt der ungebackene Baum einfach stehen.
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
        // Multi-Material-Mesh (Betonblock: 6 Flächenmaterialien) in Gruppen zerlegen.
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
    merged.name = 'Wueste04_Gebaeude';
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
      mesh.name = 'Wueste_' + (b.material.name || 'Material');
      mesh.castShadow = !!b.cast;
      mesh.receiveShadow = !!b.recv;
      mesh.renderOrder = b.order;
      merged.add(mesh);
    });
    return merged;
  }

  // ---------------------------------------------------------------------------
  // Sand-Textur für die äußere Wüstenfläche
  // ---------------------------------------------------------------------------
  // Gleiche Windrippel-Formel und Farben wie die Bodenkachel
  // (Models/js/wueste/ground-tile.js), als kachelbare DataTexture gebacken:
  // 1 Kachelung = 4 m, Phase am Kachelraster ausgerichtet (x/z ≡ 0 mod 4) —
  // der Rippelverlauf läuft am Übergang Kachelblock → Außenfläche ohne
  // Sprung weiter. DataTexture statt Canvas, damit der Bau auch headless
  // (Node-Tests) ohne 2D-Kontext funktioniert.
  function makeOuterSandTexture(T) {
    const RES = 256;
    const tau = Math.PI * 2;
    const data = new Uint8Array(RES * RES * 4);
    const sand = new T.Color(0xc6a171);
    const crest = new T.Color(0xd9b886);
    const grit = new T.Color(0x927354);
    const shade = new T.Color();
    for (let py = 0; py < RES; py++) {
      const v = py / RES;
      for (let px = 0; px < RES; px++) {
        const u = px / RES;
        const ripplePhase = tau * (u + 4 * v) + 0.9 * Math.sin(tau * (2 * u - v));
        const ripple = 0.5 + 0.5 * Math.sin(ripplePhase);
        const grainField = 0.5
          + 0.25 * Math.sin(tau * (7 * u + 3 * v))
          + 0.25 * Math.sin(tau * (4 * u - 5 * v));
        const grain = T.MathUtils.smoothstep(grainField, 0.53, 0.94);
        shade.copy(sand)
          .lerp(crest, 0.46 * T.MathUtils.smoothstep(ripple, 0.45, 1))
          .lerp(grit, 0.28 * grain);
        const o = (py * RES + px) * 4;
        data[o] = Math.round(shade.r * 255);
        data[o + 1] = Math.round(shade.g * 255);
        data[o + 2] = Math.round(shade.b * 255);
        data[o + 3] = 255;
      }
    }
    const tex = new T.DataTexture(data, RES, RES, T.RGBAFormat);
    tex.wrapS = T.RepeatWrapping;
    tex.wrapT = T.RepeatWrapping;
    tex.magFilter = T.LinearFilter;
    tex.minFilter = T.LinearMipmapLinearFilter;
    tex.generateMipmaps = true;
    tex.anisotropy = 4;
    tex.needsUpdate = true;
    return tex;
  }

  // ---------------------------------------------------------------------------
  // Karten-Builder
  // ---------------------------------------------------------------------------
  function build(T, scene, A) {
    if (!T || !scene) throw new Error('Wueste.build: THREE und scene werden benötigt.');
    if (!A || !A.groundTile) throw new Error('Wueste.build: window.WUESTE_ASSETS fehlt (wueste-assets.js noch nicht geladen?).');

    const root = new T.Group();
    root.name = 'Wueste04_Welt';

    const solids = [];    // Bewegung/Schüsse: shape box/ramp (yaw, top, far)
    const obstacles = []; // Rover-Kollision: { x, z, r, kind }
    const items = [];     // Interaktionspunkte (kein interaktives Modul unter den 14 Bausteinen)
    const ladders = [];   // Leitern: Pumpenturm und Nord-Laufsteg
    const keepGroups = []; // Gruppen, die nach dem Backen erhalten bleiben (Leiter-Referenz)
    const protoCache = new Map();
    let groundMesh = null;
    let outerGround = null;

    // --- Solid-/Obstacle-Helfer -----------------------------------------------
    // far ist Pflicht: game.js filtert Solids vorab über die Distanz zum Mittelpunkt
    // (firstHit/supportAt nutzen s.far, sonst s.r). Ohne far würden große Boxen
    // nie geprüft.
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
    function solidRamp(cx, cz, y0, yaw, slopeZ, hx, hz, opts) {
      const s = Object.assign({
        shape: 'ramp', x: cx, z: cz, yaw: yaw || 0, y0: y0, slopeX: 0, slopeZ: slopeZ,
        hx: hx, hz: hz, far: Math.hypot(hx, hz),
      }, opts || {});
      solids.push(s);
      return s;
    }
    // Rechteckigen Blocker für den Rover mit Kreisen belegen (game.js: Abstand < r + 1,2).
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

    // --- Platzieren: ein Prototyp je (Baustein, Variante), Klone teilen Materialien --
    function getProto(kind, factory, variant) {
      const key = kind + '|' + (variant == null ? '' : variant);
      let proto = protoCache.get(key);
      if (!proto) {
        if (typeof factory !== 'function') throw new Error('Wueste.build: Asset fehlt: ' + kind);
        proto = variant == null ? factory() : factory(variant);
        protoCache.set(key, proto);
      }
      return proto;
    }
    function place(factory, kind, x, z, yaw, opts) {
      opts = opts || {};
      const proto = getProto(kind, factory, opts.variant);
      const g = proto.clone(true);
      g.position.set(x, opts.y || 0, z);
      g.rotation.y = yaw || 0;
      if (opts.scale) {
        const s = Array.isArray(opts.scale) ? opts.scale : [opts.scale, opts.scale, opts.scale];
        g.scale.set(s[0], s[1], s[2]);
      }
      root.add(g);
      if (opts.keep) keepGroups.push(g);
      return g;
    }

    // =========================================================================
    // 1 · Boden: 24 × 16 Wüstenboden-Kacheln (4 m), Oberkante y = 0
    // =========================================================================
    const tileProto = getProto('groundTile', A.groundTile, null);
    if (tileProto && tileProto.isMesh) {
      const ground = new T.InstancedMesh(tileProto.geometry, tileProto.material, COLS * ROWS);
      ground.name = 'DesertWasteland_Boden_24x16';
      const m = new T.Matrix4();
      let n = 0;
      for (let i = 0; i < COLS; i++) {
        for (let j = 0; j < ROWS; j++) {
          m.makeTranslation(-48 + TILE / 2 + i * TILE, 0, -32 + TILE / 2 + j * TILE);
          ground.setMatrixAt(n++, m);
        }
      }
      ground.instanceMatrix.needsUpdate = true;
      ground.computeBoundingBox();
      ground.computeBoundingSphere();
      ground.castShadow = false;
      ground.receiveShadow = true;
      ground.userData.noBake = true;
      groundMesh = ground;
      root.add(ground);
    } else {
      // Fallback: einzelne Kacheln (unüblich – createDesertGroundTile liefert ein Mesh).
      for (let i = 0; i < COLS; i++) {
        for (let j = 0; j < ROWS; j++) {
          place(A.groundTile, 'groundTile', -48 + TILE / 2 + i * TILE, -32 + TILE / 2 + j * TILE, 0);
        }
      }
    }

    // --- Äußere Wüste: EINE Plane mit kachelnder Rippel-Textur (2 Dreiecke) --
    // Die Arena-Kacheln (96 × 64 m) bleiben unverändert auf y = 0 stehen; um
    // sie herum läuft eine 1600 × 1200 m Plane auf y = −0,02 mit derselben
    // Sand-Formel als Textur (4 m pro Kachelung, Phase am Raster ausgerichtet).
    // Begehbar ist alles bis ±192/±128 (BOUNDS) — die Plane reicht darüber
    // hinaus bis weit hinter die Nebelgrenze, damit der Horizont nie eine
    // sichtbare Sandkante zeigt. Performance: 1 Mesh, 2 Dreiecke, 1 Draw-Call.
    const outerTex = makeOuterSandTexture(T);
    outerTex.repeat.set(1600 / TILE, 1200 / TILE);
    const outerGeo = new T.PlaneGeometry(1600, 1200, 1, 1);
    outerGeo.rotateX(-Math.PI / 2);
    // v-Koordinate spiegeln (Plane-v wächst Richtung −z, Kachel-v Richtung +z),
    // damit die Rippel-Phase am Übergang Kacheln → Plane periodengleich läuft.
    const outerUV = outerGeo.attributes.uv;
    for (let i = 0; i < outerUV.count; i++) outerUV.setY(i, 1 - outerUV.getY(i));
    const outerGroundMesh = new T.Mesh(outerGeo, new T.MeshStandardMaterial({
      map: outerTex, roughness: 0.96, metalness: 0,
    }));
    outerGroundMesh.name = 'DesertWasteland_AeussereWueste';
    outerGroundMesh.position.y = -0.02;
    outerGroundMesh.castShadow = false;
    outerGroundMesh.receiveShadow = true;
    outerGroundMesh.userData.noBake = true;
    outerGround = outerGroundMesh;

    // =========================================================================
    // 2 · Baustein-Helfer (Modell + Solid + Rover-Obstacle)
    // =========================================================================
    function addWall(x, z, yaw, variant) {
      // Betonwand 4 × 2,6 × 0,5 — blockiert in jeder erreichbaren Höhe.
      place(A.concreteWall, 'concreteWall', x, z, yaw, { variant: variant || 'a' });
      const rot = Math.abs(Math.sin(yaw || 0)) > 0.5;
      const hx = rot ? 0.25 : 2, hz = rot ? 2 : 0.25;
      solidBox(x, z, hx, hz, 2.6, { wall: true, walk: false });
      obstacleBox(x, z, 0, hx, hz, 'wall');
    }
    function addBlock(x, z, yaw, variant) {
      // Betonblock 2 × 0,9 × 0,8 — Deckung, begehbar (Sprung auf 0,9 m).
      place(A.concreteBlock, 'concreteBlock', x, z, yaw, { variant: variant || 'a' });
      solidBox(x, z, 1, 0.4, 0.9, { yaw: yaw || 0, cover: true });
      obstacleBox(x, z, yaw || 0, 1, 0.4, 'cover');
    }
    function addRock(x, z, yaw, variant) {
      // Felsplatte 3 × 0,4 × 2 — flache Deckung, als Stufe (≤ 0,5 m) begehbar.
      place(A.rockSlab, 'rockSlab', x, z, yaw, { variant: variant || 'a' });
      solidBox(x, z, 1.42, 0.92, 0.4, { yaw: yaw || 0, rock: true });
      obstacleBox(x, z, yaw || 0, 1.45, 0.95, 'rock');
    }
    function addTank(x, z, yaw, variant) {
      // Sedimenttank 6 × 2,5 × 2,5 — großer Sichtblocker (nicht begehbar).
      place(A.sedimentTank, 'sedimentTank', x, z, yaw, { variant: variant || 'a' });
      solidBox(x, z, 3, 1.25, 2.5, { yaw: yaw || 0, walk: false, tank: true });
      obstacleBox(x, z, yaw || 0, 3, 1.25, 'tank');
    }
    function addPump(x, z, yaw, variant) {
      // Pumpenaggregat 3 × 2 × 1,8 — kompakte Deckung am Turmfuß.
      place(A.pumpUnit, 'pumpUnit', x, z, yaw, { variant: variant || 'a' });
      solidBox(x, z, 1.5, 0.9, 1.8, { yaw: yaw || 0, walk: false, pump: true });
      obstacleBox(x, z, yaw || 0, 1.5, 0.9, 'pump');
    }
    function addPipe(x, z, yaw, variant) {
      // Rohrsegment 4 × 1,2 × 1 — blockiert Bewegung und Schüsse, nicht begehbar.
      place(A.pipeSegment, 'pipeSegment', x, z, yaw, { variant: variant || 'a' });
      solidBox(x, z, 2, 0.5, 1.2, { yaw: yaw || 0, walk: false, pipe: true });
      obstacleBox(x, z, yaw || 0, 2, 0.5, 'pipe');
    }
    function addBend(x, z, yaw, variant) {
      // Rohrbogen 2 × 1,2 × 2 (Eintritt lokal −X, Austritt lokal +Z).
      place(A.pipeBend, 'pipeBend', x, z, yaw, { variant: variant || 'a' });
      solidBox(x, z, 1, 1, 1.2, { yaw: yaw || 0, walk: false, pipe: true });
      obstacleBox(x, z, yaw || 0, 1, 1, 'pipe');
    }
    function addScrap(x, z, yaw, variant) {
      // Schrottnest 2,5 × 0,8 × 1,8 — Detail in toten Ecken, als niedrige Deckung nutzbar.
      place(A.scrapPile, 'scrapPile', x, z, yaw, { variant: variant || 'a' });
      solidBox(x, z, 1.25, 0.9, 0.8, { yaw: yaw || 0, scrap: true });
      obstacleBox(x, z, yaw || 0, 1.25, 0.9, 'scrap');
    }
    function addDrift(x, z, yaw, variant, scale) {
      // Sandwehe 4 × 0,6 × 3 — weicher Übergang an Mauerfüßen, ohne Kollision.
      place(A.sandDrift, 'sandDrift', x, z, yaw, { variant: variant || 'a', scale: scale || 1 });
    }

    // =========================================================================
    // 3 · Startkammern (West x −46…−36, Ost +36…46, z −10…+10)
    // =========================================================================
    for (const sx of [-1, 1]) {
      const bx = sx * 36, ox = sx * 46;
      // Außenwand x = ±46: 5 Module entlang z (−10…+10).
      for (const wz of [-8, -4, 0, 4, 8]) addWall(ox, wz, Math.PI / 2, wz === 0 ? 'b' : 'a');
      // Seitenwände z = ±10 als niedrige Blockreihe (top 0,9, begehbar): der
      // Spawn-Blick geht über die Kammern hinweg zur Mitte statt gegen die Wand.
      for (const wz of [-10, 10]) {
        for (let i = 0; i < 6; i++) addBlock(sx * (35 + i * 2), wz, 0, i % 2 ? 'b' : 'a');
      }
      // Innenwand x = ±36 als niedrige Blockreihe (z −6…+6) → Ausgänge bei z = ±8
      // bleiben frei, der Blick aus den Kammern ist nicht mehr zur Hälfte verdeckt.
      for (let i = 0; i < 6; i++) addBlock(bx, -5 + i * 2, Math.PI / 2, i % 2 ? 'b' : 'a');
      // Sandwehen in den Außenecken (Kamm zur Wand), Schrott in den toten Ecken.
      addDrift(sx * 44.25, -8.3, sx * Math.PI / 2, 'b');
      addDrift(sx * 44.25, 8.3, sx * Math.PI / 2, 'a');
      addScrap(sx * 38.8, -9.0, sx * 0.35, 'a');
      addScrap(sx * 38.8, 9.0, -sx * 0.35, 'a');
    }

    // Spawns nach Plan: West x = −43/−40, Ost +43/+40, je z = −5/0/+5.
    // Der Blick yawt pro Spawn auf den Wasserturm (38, 24) — Hero-Landmarke im
    // ersten Frame; Positionen und Kollisionen bleiben unverändert.
    const TOWER_X = 38, TOWER_Z = 24;
    const spawns = [];
    for (const sx of [-1, 1]) {
      for (const px of [43, 40]) {
        for (const pz of [-5, 0, 5]) {
          const x = sx * px;
          const yaw = Math.atan2(TOWER_X - x, TOWER_Z - pz);
          spawns.push({ x, z: pz, yaw });
        }
      }
    }

    // =========================================================================
    // 4 · Verteiler x = ±28: Deckung + Marke
    // =========================================================================
    for (const sx of [-1, 1]) {
      addBlock(sx * 24.5, -7.5, sx * 0.35, 'a');
      addBlock(sx * 24.5, 7.5, -sx * 0.35, 'b');
    }

    // =========================================================================
    // 5 · Mitte: Pumpenturm, Kontrollpunkt-Sockel, Pipeline, Pumpen
    // =========================================================================
    // Pumpenturm 6 × 11 × 6 (Leiter auf +Z = Südseite, Einstiegslücke im Geländer rechts).
    const towerGroup = place(A.pumpTower, 'pumpTower', 0, 0, 0, { variant: 'a', keep: true });
    // Fundamentstufen: 6×6 oben 0,34 → Innenplatte 4,86×4,55 oben 0,50 → Kern/Turm bis Deck 8,07.
    solidBox(0, 0, 3.0, 3.0, 0.34, { tower: true, towerBase: true });
    solidBox(0, 0, 2.43, 2.275, 0.5, { tower: true, towerBase: true });
    solidBox(0, 0, 2.19, 2.14, 8.07, { tower: true, towerCore: true });
    obstacleBox(0, 0, 0, 3.0, 3.0, 'pump-tower');
    // Leiter: Modell bei lokal x = 1,20…1,85, z = 2,34, oben Deck y = 8,07.
    ladders.push({
      group: towerGroup, kind: 'pump-tower',
      localX: 1.525, localZ: 2.34,
      deckLocalX: 1.525, deckLocalZ: 1.45,
      deckTop: 8.07, deckTopY: 8.07,
      // game.js prüft |lx| ≤ zoneX symmetrisch zur Turmmitte: mit zoneX 2,0 liegt die
      // Leiter (lokal x 1,20…1,85) sicher im Bereich; zoneZMax 2,8 verlangt, dass der
      // Spieler dicht vor der Leiter steht (sonst würde die ganze Turmfront klettern).
      zoneX: 2.0, zoneZMin: 1.9, zoneZMax: 2.8,
    });

    // Signallicht des Turms: Material für das pulsierende Update merken.
    let beaconMat = null;
    getProto('pumpTower', A.pumpTower, 'a').traverse(function (o) {
      if (o.isMesh && o.material && o.material.emissive && o.material.emissiveIntensity > 1) beaconMat = o.material;
    });

    // Pipeline entlang der Sichtachse z = 0: je 5 Segmente vom Turm zum Verteiler.
    // Ende bei |x| = 2,4 → schließt an die Grundplatte des Turms (Kante 2,43) an.
    for (const sx of [-1, 1]) {
      for (const px of [4.4, 8.4, 12.4, 16.4, 20.4]) addPipe(sx * px, 0, 0, px === 8.4 || px === 16.4 ? 'b' : 'a');
    }

    // Pumpenaggregate am Turmfuß (Südwest/Südost, Fassade zum Südweg).
    addPump(-6.2, 4.4, 0.35, 'a');
    addPump(6.2, 4.4, -0.35, 'b');

    // Deckung rund um den Kontrollpunkt-Ring (Ring-Außenradius 4,74):
    // zwei hohe Betonblöcke im Norden, zwei niedrige Felsplatten im Süden (≥ 2,5 m frei).
    addBlock(-10.3, -7.8, 0.3, 'a');
    addBlock(10.3, -7.8, -0.3, 'a');
    addRock(-6.6, 7.4, 0.3, 'b');
    addRock(6.6, 7.4, -0.3, 'a');

    // =========================================================================
    // 6 · Beckenrand: Sedimenttanks + Rohrbögen (Nord) und Südtanks
    // =========================================================================
    addTank(-17, -11, 0, 'b');
    addTank(17, -11, 0, 'b');
    addTank(-17, 10.5, 0, 'a');
    addTank(17, 10.5, 0, 'a');

    // Nordwest-Strang: Tank → Osten → Bogen nach Süden → offenes Ende (z = −5,44).
    addPipe(-12.0, -11, 0, 'a');
    addPipe(-8.0, -11, 0, 'b');
    addBend(-5.0, -10.435, 0, 'a');
    addPipe(-4.435, -7.435, Math.PI / 2, 'a');

    // Nordost-Strang (Bild des Nordwest-Strangs mit Rechtskurven): offenes Ende Nord
    // bei z = −6,77 → Süden → Bogen nach Westen → offenes Ende 2,4 m vor dem Turm.
    // Der Nordweg um den Turm führt nördlich um das offene Rohrende (z ≈ −7,5).
    addPipe(10.565, -4.765, Math.PI / 2, 'b');
    addBend(10.0, -1.765, -Math.PI / 2, 'a');
    addPipe(7.0, -1.2, 0, 'a');

    // =========================================================================
    // 7 · Nord-Laufsteg (z = −21): Decks y = 1, Rampen, Geländer, Wartungsleiter
    // =========================================================================
    const CW_Z = -21;
    const CW_EDGE_N = CW_Z - 1.925; // Geländer Nordkante (Deckkante z = −23)
    const CW_EDGE_S = CW_Z + 1.925; // Geländer Südkante (Deckkante z = −19)
    for (const dx of [-10, -6, -2, 2, 6, 10]) {
      place(A.catwalkModule, 'catwalkModule', dx, CW_Z, 0, { variant: 'a' });
      solidBox(dx, CW_Z, 2, 2, 1.0, { catwalk: true });
    }
    obstacleBox(0, CW_Z, 0, 12, 2, 'catwalk');
    for (const dx of [-10, -6, -2, 2, 6, 10]) {
      for (const rz of [CW_EDGE_N, CW_EDGE_S]) {
        // Nordkante des Moduls x = 2 (x 0…4): Öffnung für die Wartungsleiter, damit
        // der Aufstieg oben auf dem Deck (Solid an dieser Stelle) landet.
        if (dx === 2 && rz === CW_EDGE_N) continue;
        place(A.catwalkRailing, 'catwalkRailing', dx, rz, 0, { y: 1.0, variant: Math.abs(dx) === 2 || Math.abs(dx) === 6 ? 'b' : 'a' });
        solidBox(dx, rz, 2, 0.075, 2.0, { railing: true, walk: false });
      }
    }
    // Wartungsleiter an der Nordkante (Deckkante z = −23, Deck y = 1,0): Modell
    // Models/js/wueste/ladder.js, Gruppe 0,18 m nördlich der Kante, um π gedreht,
    // sodass seine Deckseite (lokal −Z, z = −0,18) nach Süden an die Kante zeigt und
    // der Einstieg (lokal +Z) nach Norden. Kein eigenes Solid – der Spieler läuft an
    // die Leiter und steigt über die Kletterzone auf (ladders-Eintrag, game.js).
    const catwalkLadder = place(A.ladder, 'ladder', 2, -23.18, Math.PI, { keep: true });
    ladders.push({
      group: catwalkLadder, kind: 'ladder',
      localX: 0, localZ: 0,
      // Landung auf dem Deck bei Welt (2, 1,0, −21,68): 1,5 m von der Gruppe entfernt,
      // damit dort nicht der „Orbitallaser“-Hinweis (Abstand ≤ 1,45 m) erscheint.
      deckLocalX: 0, deckLocalZ: -1.5,
      deckTop: 1.0, deckTopY: 1.0,
      // Zone nur vor der Leiter (nördlich der Kante), symmetrisch ±0,34 m um x = 2.
      zoneX: 0.34, zoneZMin: 0.04, zoneZMax: 0.62,
    });
    // West-Rampe: steigt von x = −20 (y 0) auf x = −12 (y 1) – Modell yaw −π/2.
    place(A.maintenanceRamp, 'maintenanceRamp', -16, CW_Z, -Math.PI / 2, { variant: 'a' });
    solidRamp(-16, CW_Z, 0.5, -Math.PI / 2, -0.125, 2, 4, { catwalk: true, ramp: true });
    obstacleBox(-16, CW_Z, 0, 4, 2, 'ramp');
    // Ost-Rampe: steigt von x = +20 (y 0) auf x = +12 (y 1) – Modell yaw +π/2.
    place(A.maintenanceRamp, 'maintenanceRamp', 16, CW_Z, Math.PI / 2, { variant: 'b' });
    solidRamp(16, CW_Z, 0.5, Math.PI / 2, -0.125, 2, 4, { catwalk: true, ramp: true });
    obstacleBox(16, CW_Z, 0, 4, 2, 'ramp');

    // =========================================================================
    // 8 · Süd-Wartungskorridor (z = 19…23, x = −28…+28) zwischen Betonwänden
    // =========================================================================
    const WALL_N = 18.75, WALL_S = 23.25;
    for (let i = 0; i < 14; i++) {
      const wx = -26 + i * 4;
      addWall(wx, WALL_N, 0, i % 2 ? 'b' : 'a');
      addWall(wx, WALL_S, 0, i % 2 ? 'a' : 'b');
    }
    // Gegenläufige Wandversätze (Sichtbruch): Nord-Baffel bei x = −14 (Gasse Süd, 1,75 m),
    // Süd-Baffel bei x = +14 (Gasse Nord, 1,75 m).
    addWall(-14, 19.25, Math.PI / 2, 'b');
    addWall(14, 22.75, Math.PI / 2, 'b');

    // Sandwehen am Fuß der Nordwand, Schrott hinter der Südwand und an toten Ecken.
    for (const wx of [-22, -8, 8, 22]) addDrift(wx, 17.15, 0, wx < 0 ? 'a' : 'b');
    addScrap(-24, 25.4, -0.25, 'b');
    addScrap(24, 25.4, 0.25, 'a');
    addScrap(-33, -26.5, 0.4, 'a');
    addScrap(33, -26.5, -0.4, 'b');
    addScrap(-22.5, -25.6, -0.3, 'a');
    addScrap(22.5, -25.6, 0.3, 'b');

    // =========================================================================
    // 9 · Felsplatten (brechen die Sandfläche auf, begehbare Stufen) + Dünenkamm
    // =========================================================================
    addRock(-7.8, -13.5, 0.5, 'a');
    addRock(7.8, -13.5, -0.5, 'b');
    addRock(-31.5, 1.5, 1.35, 'a');
    addRock(31.5, -1.5, -1.35, 'b');
    addRock(-4.8, 14.2, -0.4, 'a');
    addRock(4.8, 14.2, 0.4, 'b');
    addRock(-28, 26.5, 0.2, 'b');
    addRock(28, 26.5, -0.2, 'a');
    addRock(-33, -22, 0.6, 'a');
    addRock(33, -22, -0.6, 'b');

    // Dünenkamm entlang der Nord- und Südkante: vordere Reihe gestaffelt (Höhe und
    // Breite variieren je Index), hintere Reihe höher und weiter außen. So läuft
    // der Kartenrand in mehreren Silhouetten aus statt als flach abgeschnittenes
    // Band (Dezember 2026). Sandwehen haben keine Kollision.
    const driftS = [0.92, 1.06, 0.86, 1.12, 0.95, 1.08, 0.88, 1.02, 0.9, 1.1, 0.94, 1.06];
    for (let k = 0; k < 12; k++) {
      const dx = -44 + k * 8;
      const s = driftS[k];
      const back = k % 2 ? 4 : -4;
      addDrift(dx, -29.6, Math.PI, k % 2 ? 'a' : 'b', [1.18 * s, s, 1.1 * s]);
      addDrift(dx, 29.6, 0, k % 2 ? 'b' : 'a', [1.18 * s, s, 1.1 * s]);
      addDrift(dx + back, -31.4, Math.PI, k % 2 ? 'b' : 'a', [1.55, 1.32, 1.45]);
      addDrift(dx + back, 31.4, 0, k % 2 ? 'a' : 'b', [1.55, 1.32, 1.45]);
    }

    // =========================================================================
    // 9b · Dressing-Erweiterung (Dezember 2026): Wasserturm-Hero, Telegrafen,
    // Fass-Cluster, Wegweiser, Solaranlagen, Lüftungsrohre, Akazien, Kakteen.
    // =========================================================================
    function addTree(x, z, yaw, variant) {
      place(A.deadTree, 'deadTree', x, z, yaw, { variant: variant || 'a' });
    }
    function addCactus(x, z, yaw, variant) {
      place(A.cactus, 'cactus', x, z, yaw, { variant: variant || 'a' });
    }
    function addPole(x, z, variant) {
      place(A.telegraphPole, 'telegraphPole', x, z, 0, { variant: variant || 'a' });
      solidCyl(x, z, 0.18, 6.6, { walk: false, pole: true });
      obstacleBox(x, z, 0, 0.2, 0.2, 'pole');
    }
    // Wasserturm: Die Wartungsplattform (Modell: Radius 3,60 m, Deck 7,75 m) ist
    // über die Seitenleiter auf der lokalen +Z-Seite begehbar. Bis Dezember 2026
    // war der Turm ein durchgehender Blocker (cyl 2,7 m bis 12,6 m, walk:false):
    // Die Leiter war nur Deko, die Plattform nicht erreichbar.
    const WATER_TOWER_DECK_R = 3.6;   // Plattform-Außenradius im Modell
    const WATER_TOWER_DECK_Y = 7.75;  // Oberkante der 0,1 m dicken Plattform
    const WATER_TOWER_LADDER_Z = 3.66; // Leiterspur (+Z), außen vor dem Plattformrand
    function addTower(x, z, yaw) {
      // Gruppe behalten (Leiter-Referenz); die Meshes werden trotzdem gebacken.
      const group = place(A.waterTower, 'waterTower', x, z, yaw, { variant: 'a', keep: true });
      // Begehbare Deckplatte (trägt den Spieler auf 7,75 m) + Tankkern als Blocker
      // (Tankwand ab 7,65 m, Radius 2,45 m). Der Kern hält den Spieler auf dem Ring
      // (2,45 + Spielerradius 0,45 = 2,90 m) und den Turm am Boden dicht.
      solidCyl(x, z, WATER_TOWER_DECK_R, WATER_TOWER_DECK_Y, { tower: true, towerDeck: true });
      solidCyl(x, z, 2.45, 12.6, { walk: false, tower: true, towerCore: true });
      obstacleBox(x, z, yaw || 0, 3.4, 3.4, 'water-tower');
      // Kletterzone dicht vor der Leiter: außerhalb des Deck-Radius + Spielerradius
      // (4,05 m), symmetrisch ±0,7 m um die Leiterachse. Landung bei 3,15 m auf dem
      // Ring – 1,45 m-Grenze des Orbitallaser-Hinweises wird nicht berührt.
      ladders.push({
        group: group, kind: 'water-tower',
        localX: 0, localZ: WATER_TOWER_LADDER_Z,
        deckLocalX: 0, deckLocalZ: 3.15,
        deckTop: WATER_TOWER_DECK_Y, deckTopY: WATER_TOWER_DECK_Y,
        zoneX: 0.7, zoneZMin: 3.9, zoneZMax: 4.6,
      });
    }
    function addBarrels(x, z, yaw, variant) {
      place(A.barrelCluster, 'barrelCluster', x, z, yaw, { variant: variant || 'a' });
      solidBox(x, z, 1.3, 1.05, 0.9, { yaw: yaw || 0, walk: true, cover: true });
      obstacleBox(x, z, yaw || 0, 1.3, 1.05, 'barrel');
    }
    function addSign(x, z, yaw, variant) {
      place(A.signpost, 'signpost', x, z, yaw, { variant: variant || 'a' });
      solidCyl(x, z, 0.16, 2.2, { walk: false, pole: true });
      obstacleBox(x, z, yaw || 0, 0.2, 0.2, 'pole');
    }
    function addSolar(x, z, yaw, variant) {
      place(A.solarArray, 'solarArray', x, z, yaw, { variant: variant || 'a' });
      const rot = Math.abs(Math.sin(yaw || 0)) > 0.5;
      // a: ~4 × 2 m, Panels bis 1,9 m; b: ~4,8 × 1,2 m bis 1,6 m
      const hx = variant === 'b' ? 2.4 : 2.0;
      const hz = variant === 'b' ? 0.9 : 1.3;
      solidBox(x, z, rot ? hz : hx, rot ? hx : hz, variant === 'b' ? 1.6 : 1.9, { yaw: yaw || 0, walk: false, solar: true });
      obstacleBox(x, z, yaw || 0, rot ? hz : hx, rot ? hx : hz, 'solar');
    }
    function addVent(x, z, variant) {
      place(A.ventStack, 'ventStack', x, z, 0, { variant: variant || 'a' });
      if (variant === 'c') {
        solidBox(x, z, 0.6, 0.6, 0.7, { walk: true });
      } else {
        solidCyl(x, z, 0.55, variant === 'b' ? 3.5 : 3.2, { walk: false, vent: true });
      }
      obstacleBox(x, z, 0, variant === 'b' ? 0.9 : 0.55, 0.55, 'vent');
    }

    // Wasserturm als Hero-Landmarke in der Südost-Ecke (Sichtachse Süd-Korridor).
    addTower(38, 24, -0.4);

    // Telegrafenlinie entlang der Nordkante (z = −27,5), Mast a/b im Wechsel.
    for (let i = 0; i < 6; i++) {
      addPole(-40 + i * 16, -27.5, i % 2 ? 'b' : 'a');
    }

    // Fass-Cluster an Wegen und Ecken (begehbar als Deckung, top 0,9).
    addBarrels(-25.5, -14, 0.3, 'a');
    addBarrels(25.5, -14, -0.3, 'b');
    addBarrels(-30, 21, -0.2, 'c');
    addBarrels(30, 21, 0.2, 'a');

    // Wegweiser an Korridor-Eingängen und am West-Verteiler.
    addSign(-30.5, 21, Math.PI / 2, 'a');
    addSign(30.5, 21, -Math.PI / 2, 'b');
    addSign(33.5, -5.5, Math.PI, 'c');

    // Solaranlagen: Südost-Feld und Westflanke.
    addSolar(-12, 27, 0, 'a');
    addSolar(12, 27, 0, 'b');
    addSolar(-40, -16, Math.PI / 2, 'a');

    // Lüftungsrohre: Nordwest-/Nordost-Verteiler und Südost-Kammer.
    addVent(-23.5, -15.5, 'a');
    addVent(23.5, -15.5, 'b');
    addVent(36, 14, 'c');

    // Tote Akazien an Kartenrändern und Ecken (dünn, ohne Solid).
    const treeSpots = [
      [-45, -27, 'a'], [45, -27, 'b'], [-45, 27, 'c'], [45, 27, 'a'],
      [-30, -28.5, 'b'], [30, -28.5, 'c'], [-30, 28.5, 'a'], [30, 28.5, 'b'],
    ];
    for (const [tx, tz, tv] of treeSpots) addTree(tx, tz, tx * 0.7 + tz * 0.3, tv);

    // Kakteen in Clustern an Wegen (dünn, ohne Solid).
    const cactusSpots = [
      [-20, -16, 'a'], [20, -16, 'c'], [-34, 16, 'b'], [34, 16, 'a'],
      [-10, 16, 'c'], [10, -16, 'b'], [-44, 15, 'a'], [44, 15, 'c'],
      [-16, 26, 'b'], [16, 26, 'a'], [-44, -15, 'c'], [44, -15, 'a'],
    ];
    for (const [cx, cz, cv] of cactusSpots) addCactus(cx, cz, cx * 1.3 + cz * 0.7, cv);

    // =========================================================================
    // 9c · Ewige Wüste (Dezember 2026): Horizont und Dressing für die 4×-Fläche
    // =========================================================================
    // Der begehbare Sand wächst auf 384 × 256 m (BOUNDS). Drei gestaffelte
    // Ferndünen-Reihen je Himmelsrichtung geben den Horizont — verformte
    // Planes mit Vertexfarben (~960 Dreiecke je Band, keine Kollision, Fuß
    // jeweils knapp außerhalb der begehbaren Kante). Der Telegrafenlauf und
    // eine sparsame, deterministisch gestreute Dressing ziehen hinaus.
    function seededRandom(seed) {
      let s = seed >>> 0;
      return function () {
        s = (s + 0x6D2B79F5) | 0;
        let t = Math.imul(s ^ (s >>> 15), 1 | s);
        t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
        return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
      };
    }

    const duneMat = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.96, metalness: 0 });
    function addDuneBand(x, z, yaw, length, width, height, seed) {
      const rng = seededRandom(seed);
      const geo = new T.PlaneGeometry(length, width, 48, 10);
      geo.rotateX(-Math.PI / 2);
      const pos = geo.attributes.position;
      const colors = new Float32Array(pos.count * 3);
      const sand = new T.Color(0xc6a171);
      const crestC = new T.Color(0xd9b886);
      const low = new T.Color(0xb08c62);
      const c = new T.Color();
      // Längs-Variation: zwei überlagerte Wellen, Enden laufen weich aus.
      const f1 = 1.3 + rng() * 0.9;
      const f2 = 3.1 + rng() * 1.4;
      const ph1 = rng() * Math.PI * 2;
      const ph2 = rng() * Math.PI * 2;
      for (let i = 0; i < pos.count; i++) {
        const lx = pos.getX(i), lz = pos.getZ(i);
        const t = lx / length + 0.5;   // 0…1 entlang des Bandes
        const w = lz / (width / 2);    // −1…1 quer
        const ends = Math.pow(Math.sin(Math.PI * t), 0.6);
        const along = Math.max(0, 0.78 + 0.22 * Math.sin(Math.PI * 2 * f1 * t + ph1)
                                     + 0.16 * Math.sin(Math.PI * 2 * f2 * t + ph2));
        const cross = Math.pow(Math.max(0, 1 - w * w), 1.3);
        const y = height * ends * along * cross;
        pos.setY(i, y);
        const k = T.MathUtils.clamp(y / (height * 0.9), 0, 1);
        c.copy(low).lerp(sand, 0.35 + 0.65 * k).lerp(crestC, 0.5 * k * k);
        colors[i * 3] = c.r; colors[i * 3 + 1] = c.g; colors[i * 3 + 2] = c.b;
      }
      geo.setAttribute('color', new T.BufferAttribute(colors, 3));
      geo.computeVertexNormals();
      geo.computeBoundingBox();
      geo.computeBoundingSphere();
      const band = new T.Mesh(geo, duneMat);
      band.name = 'Wueste_Fernduene';
      band.position.set(x, 0, z);
      band.rotation.y = yaw;
      band.castShadow = false;
      band.receiveShadow = true;
      root.add(band);
      return band;
    }

    // Ferndünen: Reihe 1 (Fuß ~1 m außerhalb der begehbaren Kante), Reihe 2
    // höher/dunkler, Reihe 3 als ferne Silhouette im Dunst.
    addDuneBand(0, -137, 0, 430, 16, 1.7, 1101);
    addDuneBand(0, -146, 0, 470, 22, 2.7, 1102);
    addDuneBand(0, -158, 0, 520, 26, 3.4, 1103);
    addDuneBand(0, 137, 0, 430, 16, 1.8, 1104);
    addDuneBand(0, 146, 0, 470, 22, 2.9, 1105);
    addDuneBand(0, 158, 0, 520, 26, 3.6, 1106);
    addDuneBand(-201, 0, Math.PI / 2, 350, 16, 1.7, 1107);
    addDuneBand(-210, 0, Math.PI / 2, 390, 22, 2.6, 1108);
    addDuneBand(-226, 0, Math.PI / 2, 440, 26, 3.4, 1109);
    addDuneBand(201, 0, Math.PI / 2, 350, 16, 1.8, 1110);
    addDuneBand(210, 0, Math.PI / 2, 390, 22, 2.8, 1111);
    addDuneBand(226, 0, Math.PI / 2, 440, 26, 3.6, 1112);

    // Telegrafenlauf verlängert: die Linie z = −27,5 läuft jetzt bis ±180
    // hinaus (Mast alle 16 m wie im Kern) — sie verschwindet im Dunst.
    for (const sx of [-1, 1]) {
      for (let i = 0; i < 9; i++) addPole(sx * (52 + i * 16), -27.5, i % 2 ? 'b' : 'a');
    }

    // Sparsame Dressing in der Außenfläche: deterministisch gestreut, mind.
    // 9 m Abstand, Arena (+2 m Puffer) und Telegrafen-Korridor frei. Felsen
    // (begehbar, 0,4 m), Kakteen/Akazien (dünn, ohne Solid), Sandwehen (ohne
    // Kollision) — kein neuer Blocker in der freien Fläche.
    const scatterRng = seededRandom(20261226);
    const scatterSpots = [];
    let guard = 0;
    while (scatterSpots.length < 34 && guard++ < 900) {
      const x = -184 + scatterRng() * 368;
      const z = -118 + scatterRng() * 236;
      if (Math.abs(x) <= 54 && Math.abs(z) <= 38) continue; // Arena frei
      if (Math.abs(z + 27.5) < 2.5) continue;               // Telegrafenlinie frei
      let ok = true;
      for (const s of scatterSpots) {
        if (Math.hypot(s.x - x, s.z - z) < 9) { ok = false; break; }
      }
      if (!ok) continue;
      scatterSpots.push({ x: x, z: z, r: scatterRng() });
    }
    for (const s of scatterSpots) {
      const yaw = s.r * Math.PI * 2;
      if (s.r < 0.3) addRock(s.x, s.z, yaw, s.r < 0.15 ? 'a' : 'b');
      else if (s.r < 0.55) addCactus(s.x, s.z, yaw, s.r < 0.42 ? 'a' : 'c');
      else if (s.r < 0.75) addTree(s.x, s.z, yaw, 'b');
      else addDrift(s.x, s.z, yaw, s.r < 0.85 ? 'a' : 'b', 1.15 + s.r * 0.5);
    }

    // =========================================================================
    // 10 · Markierungen & Wegmarkierungen (flach, ohne Kollision)
    // =========================================================================
    const deco = new T.Group();
    deco.name = 'Wueste_Markierungen';
    root.add(deco);

    function markMat(color, emissive, intensity) {
      return new T.MeshStandardMaterial({
        color: color, emissive: emissive, emissiveIntensity: intensity,
        roughness: 0.82, metalness: 0.05,
        polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2,
      });
    }
    const MK = {
      ivory: markMat(0xf3efe2, 0xf3efe2, 0.22),
      yellow: markMat(0xc4a34f, 0xc4a34f, 0.28),
      coral: markMat(0xff6a3d, 0xff6a3d, 0.32),
      teal: markMat(0x5ff5e1, 0x5ff5e1, 0.34),
      rust: markMat(0x9c5136, 0xff7a33, 0.34),
    };
    const geoCache = new Map();
    function ringGeo(rIn, rOut, seg) {
      const key = 'ring|' + rIn + '|' + rOut + '|' + seg;
      let g = geoCache.get(key);
      if (!g) { g = new T.RingGeometry(rIn, rOut, seg); g.rotateX(-Math.PI / 2); geoCache.set(key, g); }
      return g;
    }
    function planeGeo(w, d) {
      const key = 'plane|' + w + '|' + d;
      let g = geoCache.get(key);
      if (!g) { g = new T.PlaneGeometry(w, d); g.rotateX(-Math.PI / 2); geoCache.set(key, g); }
      return g;
    }
    function arrowGeo(len, wid) {
      const key = 'arrow|' + len + '|' + wid;
      let g = geoCache.get(key);
      if (!g) {
        const s = new T.Shape();
        s.moveTo(0, len * 0.5);           // Spitze (+Y der Form → nach rotateX: −Z = Norden)
        s.lineTo(wid * 0.5, len * 0.04);
        s.lineTo(wid * 0.17, len * 0.04);
        s.lineTo(wid * 0.17, -len * 0.5);
        s.lineTo(-wid * 0.17, -len * 0.5);
        s.lineTo(-wid * 0.17, len * 0.04);
        s.lineTo(-wid * 0.5, len * 0.04);
        s.closePath();
        g = new T.ShapeGeometry(s);
        g.rotateX(-Math.PI / 2);
        geoCache.set(key, g);
      }
      return g;
    }
    function addFlat(geo, x, y, z, yaw, mat) {
      const m = new T.Mesh(geo, mat);
      m.position.set(x, y, z);
      m.rotation.y = yaw || 0;
      m.castShadow = false;
      m.receiveShadow = false;
      deco.add(m);
      return m;
    }
    function ringMark(x, z, rIn, rOut, mat, y, seg) {
      return addFlat(ringGeo(rIn, rOut, seg || 40), x, y == null ? 0.024 : y, z, 0, mat);
    }
    // Pfeil, der in Richtung (dirX, dirZ) zeigt.
    function arrowMark(x, z, dirX, dirZ, mat, len, y) {
      const L = len || 1.05;
      return addFlat(arrowGeo(L, L * 0.82), x, y == null ? 0.025 : y, z, Math.atan2(-dirX, -dirZ), mat);
    }
    // Strich entlang (dirX, dirZ).
    function dashMark(x, z, dirX, dirZ, mat, len, wid, y) {
      return addFlat(planeGeo(len || 0.9, wid || 0.17), x, y == null ? 0.025 : y, z, Math.atan2(-dirZ, dirX), mat);
    }

    // 10a · Kontrollpunkt: Sonnenring um den Turm (Rostring, leicht emissiv) mit Strahlen.
    ringMark(0, 0, 3.55, 4.45, MK.rust, 0.024, 72);
    ringMark(0, 0, 4.62, 4.74, MK.ivory, 0.024, 72);
    for (let i = 0; i < 12; i++) {
      if (i === 0 || i === 6) continue; // Ost/West liegt die Pipeline darüber
      const a = (i * Math.PI) / 6;
      const dx = Math.cos(a), dz = Math.sin(a);
      const long = i % 3 === 0;
      const rd = long ? 5.3 : 5.08;
      dashMark(dx * rd, dz * rd, dx, dz, long ? MK.yellow : MK.ivory, long ? 0.72 : 0.38, long ? 0.14 : 0.1, 0.025);
    }

    // 10b · Spawn-Pads (Teal-Ring) + Blickpfeil zur Karte.
    for (const sp of spawns) {
      ringMark(sp.x, sp.z, 0.55, 0.68, MK.teal, 0.025, 24);
      const fx = Math.sin(sp.yaw), fz = Math.cos(sp.yaw);
      arrowMark(sp.x + fx * 1.55, sp.z + fz * 1.55, fx, fz, MK.ivory, 1.0, 0.025);
    }

    // 10c · Kammerausgänge → Verteiler (Ivory).
    for (const sx of [-1, 1]) {
      for (const ez of [-8, 8]) {
        arrowMark(sx * 33.4, ez, -sx, 0, MK.ivory, 1.0, 0.025);
        dashMark(sx * 31.5, ez, -sx, 0, MK.ivory, 0.9, 0.16, 0.025);
      }
    }

    // 10d · Verteiler x = ±28: Marke (Gelb) + Richtungspfeile (Teal Nord, Koralle Süd, Ivory Mitte).
    for (const sx of [-1, 1]) {
      const vx = sx * 28;
      ringMark(vx, 0, 1.95, 2.15, MK.yellow, 0.025, 48);
      ringMark(vx, 0, 0.35, 0.5, MK.yellow, 0.025, 20);
      arrowMark(vx, -11.8, 0, -1, MK.teal, 1.0, 0.025);
      arrowMark(vx, 11.8, 0, 1, MK.coral, 1.0, 0.025);
      arrowMark(sx * 26.6, 0, -sx, 0, MK.ivory, 1.0, 0.025);
      // Nordweg: Striche am Verteiler entlang + zum Rampenfuß, Pfeil zur Mitte.
      for (const z of [-12.8, -14.4, -16.0, -17.6, -19.2]) dashMark(vx, z, 0, -1, MK.teal, 0.9, 0.17, 0.025);
      arrowMark(vx, -21.0, -sx, 0, MK.teal, 1.0, 0.025);
      for (const ax of [27.0, 25.65, 24.3, 22.95, 21.6]) dashMark(sx * ax, -21.0, -sx, 0, MK.teal, 0.9, 0.17, 0.025);
      // Warnschwelle am Rampenfuß (verblichenes Signalgelb).
      addFlat(planeGeo(0.45, 4.0), sx * 20.6, 0.026, -21.0, 0, MK.yellow);
      // Südweg: Striche am Verteiler entlang + Pfeil in den Korridor.
      for (const z of [12.8, 14.4, 16.0, 17.6]) dashMark(vx, z, 0, 1, MK.coral, 0.9, 0.17, 0.025);
      arrowMark(sx * 26.4, 21.0, -sx, 0, MK.coral, 1.0, 0.025);
      // Mittelweg: zwei Ivory-Spuren beiderseits der Pipeline.
      for (const sz of [-1.75, 1.75]) {
        arrowMark(sx * 23.6, sz, -sx, 0, MK.ivory, 1.0, 0.025);
        for (const ax of [21.3, 19.3, 17.3, 15.3, 13.3, 11.3, 9.3, 7.3, 5.3]) {
          // Ost-Nordspur: der Rohrbogen (x ≈ 10) liegt auf der Spur → Striche davor auslassen.
          if (sx === 1 && sz === -1.75 && ax <= 11.3) continue;
          dashMark(sx * ax, sz, 1, 0, MK.ivory, 0.9, 0.17, 0.025);
        }
      }
    }

    // 10e · Laufsteg Nord: Teal-Striche auf dem Deck (y = 1,012) und Richtungspfeile.
    arrowMark(-3.4, CW_Z, 1, 0, MK.teal, 1.1, 1.012);
    arrowMark(3.4, CW_Z, -1, 0, MK.teal, 1.1, 1.012);
    for (const ax of [-9.5, -7.5, -5.5, 5.5, 7.5, 9.5]) dashMark(ax, CW_Z, 1, 0, MK.teal, 0.9, 0.17, 1.012);

    // 10f · Wartungskorridor Süd: Koralle-Führung durch die Gassen der Wandversätze.
    for (const ax of [-26.2, -24.04, -21.88, -19.72, -17.56, -15.4]) dashMark(ax, 22.1, 1, 0, MK.coral, 0.9, 0.17, 0.025);
    arrowMark(-12.4, 21.7, 1, 0.5, MK.coral, 0.95, 0.025);
    for (const ax of [-11.2, -8.8, -6.4, -4.0, -1.6, 0.8, 3.2, 5.6, 8.0]) dashMark(ax, 21.0, 1, 0, MK.coral, 0.9, 0.17, 0.025);
    arrowMark(12.6, 21.0, 1, -0.6, MK.coral, 0.95, 0.025);
    for (const ax of [9.6, 11.8, 16.4, 18.6, 20.8, 23.0, 25.2]) dashMark(ax, 19.9, 1, 0, MK.coral, 0.9, 0.17, 0.025);

    // =========================================================================
    // 11 · Einbinden, Backen, Rückgabe
    // =========================================================================
    scene.add(root);

    let baked = null;
    try {
      root.updateMatrixWorld(true);
      baked = bakeWorld(T, root);
    } catch (err) {
      baked = null;
      if (window.console) console.warn('[Wueste] Statisches Backen übersprungen:', err);
    }
    if (baked) {
      for (let i = root.children.length - 1; i >= 0; i--) {
        const c = root.children[i];
        if (c === groundMesh) continue;
        if (keepGroups.indexOf(c) >= 0) {
          // Leiter-Referenz: Gruppe (mit Position/Drehung) behalten, Meshes sind gebacken.
          while (c.children.length) c.remove(c.children[0]);
          continue;
        }
        root.remove(c);
      }
      root.add(baked);
    }
    // Äußere Wüsten-Plane erst NACH dem Backen einhängen (sie ist noBake und
    // würde sonst wie alle anderen Kinder beim Aufräumen entfernt).
    if (outerGround) root.add(outerGround);
    root.updateMatrixWorld(true);

    // Rim-Light: Desert Wasteland („Sandbruch – Pumpstation 03“) bekommt den
    // gelb-orange-grauen Fresnel-Ton (Preset 'wueste' in Models/js/atmos.js).
    // Bewusst hier im Level-Modul gesetzt, damit die Kartenfarbe unabhängig
    // von game.js gilt; andere Karten behalten ihr Preset (Teal / Glutwerk).
    if (window.GCAtmos) {
      try {
        window.GCAtmos.setMapRim('wueste', T);
        window.GCAtmos.applyRimToScene(scene);
        window.GCAtmos.autoAttach(scene, 2500);
      } catch (e) { console.warn('[Wueste] Rim fehlgeschlagen:', e); }
    }

    function heightAt(x, z) { return 0; } // ebener Sandboden; Laufstege/Rampen über solids

    // --- Himmel, Nebel, Licht, Partikel (nach dem Backen, damit sie bleiben) ---
    // warmer Sandhimmel + exponentieller Nebel (wie ruecklauf/meridian in build()).
    scene.background = new T.Color(0xcbb287);
    scene.fog = new T.FogExp2(0xcbb287, 0.0055);

    // Zwei ruhige Punktlichter mit leichtem Atmen: Wasserturm (warm) und
    // Süd-Korridor (teal), dazu ein Amber-Licht am West-Verteiler.
    const levelLights = [];
    function addLevelLight(color, intensity, dist, x, y, z) {
      const l = new T.PointLight(color, intensity, dist, 2);
      l.position.set(x, y, z);
      root.add(l);
      levelLights.push({ light: l, base: intensity, phase: levelLights.length * 2.1 });
    }
    addLevelLight(0xffb45e, 1.1, 34, 38, 10.5, 24);  // Wasserturm-Spitze
    addLevelLight(0x5ff5e1, 0.7, 26, 0, 3.2, 21);    // Süd-Korridor
    addLevelLight(0xff9a4d, 0.8, 28, -28, 3.5, 0);   // West-Verteiler

    // Bodennebel über dem Sand (GCAtmos, nach dem Backen an root).
    let fogCtl = null;
    if (window.GCAtmos && window.GCAtmos.makeGroundFog) {
      try {
        fogCtl = window.GCAtmos.makeGroundFog(T, {
          size: 110, color: 0xd9bd8f, density: 0.8, layers: 3, yBase: 0.3, heightSpread: 1.1,
        });
        root.add(fogCtl.group);
      } catch (e) { if (window.console) console.warn('[Wueste] Bodennebel fehlgeschlagen:', e); }
    }

    // Sandstaub: 1000 Points über die ganze begehbare Wüste (±192/±128),
    // driftet mit schwachem Wind nach +x, Wrap an den Rändern.
    const DUST_N = 1000;
    const dustPos = new Float32Array(DUST_N * 3);
    for (let i = 0; i < DUST_N; i++) {
      dustPos[i * 3] = -192 + Math.random() * 384;
      dustPos[i * 3 + 1] = Math.random() * 6;
      dustPos[i * 3 + 2] = -128 + Math.random() * 256;
    }
    const dustGeo = new T.BufferGeometry();
    dustGeo.setAttribute('position', new T.BufferAttribute(dustPos, 3));
    const dustMat = new T.PointsMaterial({
      color: 0xe0c9a0, size: 0.14, transparent: true, opacity: 0.5,
      depthWrite: false, sizeAttenuation: true,
    });
    const dust = new T.Points(dustGeo, dustMat);
    dust.name = 'Wueste_Sandstaub';
    dust.frustumCulled = false;
    root.add(dust);

    // Ambient-Sound-Timer (dezente Einmal-Klänge über GC.Sound, wenn vorhanden).
    let sndEmber = 10 + Math.random() * 12;
    let sndBolt = 30 + Math.random() * 30;

    let beaconLevel = 1.8;
    function update(dt, elapsed) {
      const t = elapsed || 0;
      // Signallicht auf dem Pumpenturm pulsiert ruhig (Beacon).
      if (beaconMat) {
        beaconLevel = 1.45 + 0.55 * (0.5 + 0.5 * Math.sin(t * 2.4));
        beaconMat.emissiveIntensity = beaconLevel;
      }
      // Licht-Atmen.
      for (const L of levelLights) {
        L.light.intensity = L.base * (0.88 + 0.12 * Math.sin(t * 0.9 + L.phase));
      }
      if (fogCtl) fogCtl.update(dt, t);
      // Sandstaub-Drift (+x mit Wrap, leichtes Auf und Ab).
      const dp = dustGeo.attributes.position;
      const arr = dp.array;
      for (let i = 0; i < DUST_N; i++) {
        let x = arr[i * 3] + (0.7 + (i % 7) * 0.08) * dt;
        if (x > 192) x -= 384;
        arr[i * 3] = x;
        arr[i * 3 + 1] += Math.sin(t * 0.6 + i) * 0.002;
      }
      dp.needsUpdate = true;
      // Ambient-Sound: Glutknistern und Ferneinschläge, dezent.
      if (window.GC && window.GC.Sound) {
        sndEmber -= dt;
        if (sndEmber <= 0) {
          window.GC.Sound.play('ember', 0.055);
          sndEmber = 18 + Math.random() * 17;
        }
        sndBolt -= dt;
        if (sndBolt <= 0) {
          window.GC.Sound.play('bolt', 0.07);
          sndBolt = 50 + Math.random() * 40;
        }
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
      // Karten-Kennung für Menü/Lobby (Level 3)
      id: MAP_ID,
      mapId: MAP_ID,
      name: LOBBY_ENTRY.subtitle,
      title: LOBBY_ENTRY.title,
      level: LEVEL,
      lobbyEntry: LOBBY_ENTRY,
    };
  }

  window.Wueste = {
    build: build,
    BOUNDS: BOUNDS,
    id: MAP_ID,
    MAP_ID: MAP_ID,
    LEVEL: LEVEL,
    title: LOBBY_ENTRY.title,
    name: LOBBY_ENTRY.subtitle,
    lobbyEntry: LOBBY_ENTRY,
    LOBBY_ENTRY: LOBBY_ENTRY,
    RIM: { map: 'wueste', color: 0xd9a86a, intensity: 0.62, power: 3.0 },
  };

  // Rim-Ton dieser Seite auf Gelb-Orange-Grau setzen, sobald sie als Wüste
  // lädt (?map=wueste). Analog zu glutwerk.js: wueste.js kann von index.html
  // immer geladen werden, daher hier die URL-Prüfung; die Szene kommt aus
  // game.js (window.MoonGame.scene), auf die gewartet wird. Andere Karten
  // (ohne ?map=wueste) bleiben unberührt (Teal- bzw. Glutwerk-Preset).
  (function () {
    if (!/([?&])map=wueste\b/i.test(location.search)) return;
    // Kamera-Far für die 4× erweiterte Wüste: Standard-far 260 m würde den
    // Horizont vor den Ferndünen abschneiden. Level-lokal auf 700 m erweitert
    // (der Bodennebel verschluckt die Kante, andere Karten behalten 260 m).
    function applyCamera() {
      var g = window.MoonGame;
      if (!g || !g.camera) return false;
      if (g.camera.far < 700) {
        g.camera.far = 700;
        g.camera.updateProjectionMatrix();
      }
      return true;
    }
    function applyRim() {
      if (!window.GCAtmos) return false;
      window.GCAtmos.setMapRim('wueste');
      var g = window.MoonGame;
      if (g && g.scene) {
        window.GCAtmos.applyRimToScene(g.scene);
        window.GCAtmos.autoAttach(g.scene, 2500);
        return true;
      }
      return false;
    }
    var camDone = false;
    var tries = 0;
    var timer = setInterval(function () {
      if (!camDone) camDone = applyCamera();
      var rimDone = applyRim();
      if ((camDone && rimDone) || ++tries > 400) clearInterval(timer);
    }, 50);
  })();
})(window);
