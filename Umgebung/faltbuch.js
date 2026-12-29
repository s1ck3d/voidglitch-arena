// Faltbuch – Level 8, CTF (Capture the Flag) mit wandernder Kontrollzone als
// Bodenaufdruck, URL ?map=faltbuch – Karten-Builder.
//
// Vertrag wie Umgebung/pulsader.js / nachtprobe.js / wolkenarchiv.js
// (window.Pulsader.build):
//   window.Faltbuch.build(T, scene, assets) -> {
//     group, items, obstacles, solids, ladders, playerRadius, update,
//     heightAt, bounds, spawns, zonen, zonenPunkte, zonenRegeln, setZonenAktiv,
//     flags, flagPoints, ctf, id, mapId, name, title, level, lobbyEntry
//   }
//
// CTF: flags/flagPoints = [{ id:'marineblau', team:'marineblau', symbol:'circle',
//   x:−40, y:0,5, z:0, r:2,2, … }, { id:'violett', team:'violett', symbol:'diamond',
//   x:+40, y:0,5, z:0, r:2,2, … }] (y = Standfläche des Flaggenständers auf dem
//   Podest, footY = 0,25 = Fuß des Podests auf der Seitenkachel-Oberkante).
// ctf bündelt denselben Inhalt für die Spielmodus-Anbindung.
//
// Die Spiel-Logik der wandernden Zone (40-s-Wechsel, Punkte, Vorwarnung, Sieg)
// steckt NICHT in game.js. Der Builder liefert die drei Zonen als Daten
// (zonen mit Ring-Objekt, zonenPunkte als reine Daten, zonenRegeln als Regelwerk)
// und schaltet über setZonenAktiv(index|id) nur die Ringdarstellung um
// (Vollring = aktiv, gestrichelter Ring = inaktiv/angekündigt). Punkte vergibt
// der Ring selbst nicht.
//
// Achsen: Konzept x → Spiel x, Konzept z → Spiel z, Konzept y → Spiel y.
// Nord = −z, Süd = +z, West = −x, Ost = +x. Hülle 96 × 80 m: x −48…+48,
// z −40…+40 (Vergrößerung ab Level 5: Grundfläche doppelt so groß wie im
// Konzept 48 × 40 m; alle Horizontalmaße ×2, Höhen unverändert). Links und
// rechts von x = 0 sind Laufwege, Deckung und Spawns spiegelsymmetrisch
// (x, z, yaw) → (−x, z, −yaw).
//
// Die 14 Bausteine liegen in Models/js/faltbuch/ und kommen über das klassische
// Bündel Umgebung/assets/faltbuch-assets.bundle.js als window.FALTBUCH_ASSETS
// (Ursprung unten mittig, y = 0 = Modellstandfläche; Ausnahmen: Seitenkachel —
// Ursprung mittig auf der Lauffläche (Oberkante y = 0, Unterkante −0,25);
// Seitenstapel — Lauffläche bei y = 1,2; Laschenrampe — Mitte der Standfläche,
// Schräge von lokal z = −2, y = 0 nach z = +2, y = 1,2; Kontrollring, Falzstreifen
// und Papierkarpfen — Ursprung mittig; Stehfächer — Bodenmitte).
// Größere Varianten entstehen beim Platzieren auf den Klonen: Laschenrampe
// (x/z ×2 → 8 × 8 m, Steigung 1,2/8 = 0,15), Lesezeichentore, Faltwände,
// Einbandblenden (Breite ×2 → 24 m), Knickkeile, Stehfächer (Breite ×2 → 12 m),
// Papierkarpfen (x/z ×2) und Falzstreifen (x ×2). Kleine Module (Seitenkacheln,
// Buchkanten, Seitenstapel, Falzgeländer, Fußnotenmarker, Kontrollringe)
// behalten ihr Maß und stehen in größerer Zahl.
//
// Texturen: Die Bausteine ohne eigene Textur bekommen in getProto eine
// gemeinsame Papierkorn-DataTexture (Faltbuch_Papierkorn) auf alle nicht
// leuchtenden Standardmaterialien; fehlende oder zu grobe UVs werden per
// Box-Projektion ergänzt.
//
// Boden: 24 × 20 Seitenkacheln à 4 × 4 m (Oberkante y = 0,25, FLOOR_Y).
// Alle übrigen Bausteine stehen um 0,25 m angehoben. Die Nordterrasse liegt
// 1,2 m über dem Boden (PLATEAU_Y = 1,45).
//
// Layout (Konzept/Level8-Faltbuch-Konzept.md, alle Horizontalmaße ×2):
//   Rand   Buchkanten (4 × 4,5 × 0,8 m) lückenlos außen: 24 Nord + 24 Süd +
//          20 West + 20 Ost = 88 Module, Innenflächen auf den Kartengrenzen.
//   Nord   Karpfenterrasse bei (0, −24): 16 × 16 m aus 16 Seitenstapeln
//          (x ±2/±6, z −30/−26/−22/−18), massiv, Lauffläche y = 1,45. Drei
//          8-m-Laschenrampen (×2): West (x −16…−8) und Ost (x +8…+16) bei
//          z = −24, Süd (z −16…−8) bei x = 0. Falzgeländer (2-m-Module) an den
//          freien Terrassenkanten (Norden 8 Segmente, Süden je 4 m beidseits der
//          Südrampe, West/Ost je 4 Segmente beidseits der Seitenrampen);
//          Rampenanschlüsse bleiben offen. Papierkarpfen (A, korallroter
//          Schuppendruck, ×2) schwebt kollisionsfrei bei (0, 7,0, −24).
//   Mitte  Buchfalz bei (0, 0), Kontrollzone ebenerdig. Zwei Lesezeichentore
//          (×2 in der Breite: 8,8 × 3,4 × 0,65 m) auf der Mittelachse: Nordtor
//          (0, −7,62) am Fuß der Südrampe, Südtor (0, +12,4) vor dem Fächerplatz
//          (lichte Breite 6,8 m, nur die Pfosten blockieren). Vier versetzte
//          Faltwände (Breite ×2) außerhalb des Rings: NW/NO bei (±11,6, −8,4)
//          längs x, SW/SO bei (±12,0, +8,8) längs z.
//   Süd    Fächerplatz bei (0, +24), Kontrollzone auf flacher Doppelseite.
//          Sechs Knickkeile (Breite ×2) außerhalb des Rings: (±10,8, 16,8),
//          (±10,8, 31,2), (±15,6, 24). Stehfächer (A, konzentrische Bögen,
//          Breite ×2 → 12 m) bündig am Südrand bei (0, 39,5).
//   Seiten Zwei Seitenwege bei x ≈ ±20 m verbinden Nord, Mitte und Süd. Acht
//          Fußnotenmarker an den Abzweigen: (±17,2, −17,6 / −8,4 / +8,4 / +17,6).
//          Falzstreifen (kollisionsfrei, ×2) an den Rampenfüßen West/Ost und
//          auf der Buchfalz-Linie x = 0 (z = 9,0 / 15,2 / 32,6 / 36,6).
//   Spawns Vier Anker je Team bei (|x|, z) = (38, ±4,4) und (42, ±4,4); West
//          (marineblauer Kreis, Variante a) und Ost (violetter Raute, Variante b)
//          blicken zur Mitte. Hohe Einbandblenden (×2 in der Breite: 24 × 3 ×
//          1,2 m) bei x = ±32 (z −12…+12) schirmen jede Gruppe ab; Ausgänge an
//          beiden Enden nach Norden bzw. Süden in den eigenen Seitenweg.
//   Zonen  Nord (0, −24, y = 1,45), Mitte (0, 0, y = 0,25), Süd (0, +24,
//          y = 0,25), je Radius 3 m; Rotation Nord → Mitte → Süd → Nord.
(function (window) {
  'use strict';

  const BOUNDS = { minX: -48, maxX: 48, minZ: -40, maxZ: 40 };
  const MAP_ID = 'faltbuch';
  const LEVEL = 8;
  const PLAYER_RADIUS = 0.45;
  const FLOOR_Y = 0.25;    // Oberkante der Seitenkacheln
  const TERRACE_H = 1.2;   // Plateauhöhe über dem Boden (Konzept: 1,2 m)
  const PLATEAU_Y = FLOOR_Y + TERRACE_H; // 1,45
  const PODEST_TOP = FLOOR_Y + 0.25; // Flaggenpodest: 0,25 m hoch, Ursprung unten
  const FLAG_RADIUS = 2.2; // Aufnahme-/Interaktionsradius um den Podestfuß
  const WALL_H = 4.5;      // Buchkante: 4,5 m hoch
  const WALL_D = 0.8;      // Buchkante: 0,8 m tief, Innenfläche auf der Grenze
  const TILE = 4;
  const COLS = 24;         // 24 × 4 m = 96 m
  const ROWS = 20;         // 20 × 4 m = 80 m
  const RAMP_LEN = 8;      // Rampenlänge ×2 (Konzept: 4-m-Rampen → 8 m)
  const RAMP_HALF = 4;     // 8 m breit / 8 m lang → halbe Kante 4 m
  const RAMP_SLOPE = TERRACE_H / RAMP_LEN; // 0,15: 1,2 m über 8 m
  const TERRACE_Z = -24;   // Nordterrasse
  const ZONE_R = 3.0;      // Kontrollzonen-Radius (Konzept: 3 m)
  const ZONE_S_Z = 24;     // Südzone / Fächerplatz (×2)
  const GATE_N_Z = -7.62;  // Lesezeichentor Nord: Fuß der Südrampe (8 − 0,325 − 0,055)
  const GATE_S_Z = 12.4;   // Lesezeichentor Süd: Übergang zum Fächerplatz (×2)
  const SCREEN_X = 32;     // Einbandblende bei x = ±32
  const FAN_Z = 39.5;      // Stehfächer bündig am Südrand (Innenfläche z = 40; 40 + 0,2 − 0,7)
  const KOI_Y = 7.0;       // Papierkarpfen: Unterkante ~5,95 m, außerhalb des Laufraums

  // Lobby-/Menü-Eintrag (Level 8, CTF mit wandernder Kontrollzone).
  const LOBBY_ENTRY = {
    id: MAP_ID,
    param: 'map=' + MAP_ID,
    level: LEVEL,
    title: 'Faltbuch',
    subtitle: 'Aufgeschlagenes Pop-up-Buch',
    mode: 'ctf',
    size: '96 × 80 m',
    spawns: 8,
    flags: 2,
    zonen: 3,
  };

  // Feste CTF-Basen (Fuß des Flaggenpodests): West = Marineblau, Ost = Violett
  // (Team-Farben wie ZONEN_REGELN, für die Fahne aufgehellt).
  const FLAG_DEFS = [
    { id: 'marineblau', team: 'marineblau', name: 'Marineblau', symbol: 'circle', color: '#ff3b30', x: -40, z: 0, yaw: Math.PI / 2 },
    { id: 'violett', team: 'violett', name: 'Violett', symbol: 'diamond', color: '#2f8cff', x: 40, z: 0, yaw: -Math.PI / 2 },
  ];

  // Drei Kontrollzonen (Nord → Mitte → Süd → Nord). y = Standfläche des Rings
  // (Nord auf der Terrasse). Die Laufhöhe der Nordzone prüft die Spiel-Logik
  // über y bzw. die Terrasse (solid.terrace, Lauffläche y = 1,45).
  const ZONEN_DEFS = [
    { id: 'nord', name: 'Karpfenterrasse', x: 0, z: TERRACE_Z, y: PLATEAU_Y, r: ZONE_R },
    { id: 'mitte', name: 'Buchfalz', x: 0, z: 0, y: FLOOR_Y, r: ZONE_R },
    { id: 'sued', name: 'Fächerplatz', x: 0, z: ZONE_S_Z, y: FLOOR_Y, r: ZONE_R },
  ];

  // Regelwerk der wandernden Zone (nur Daten – die Durchsetzung fehlt in game.js).
  const ZONEN_REGELN = {
    modus: 'wandernd',
    reihenfolge: ['nord', 'mitte', 'sued'],
    intervall: 40,          // Sekunden je aktive Zone
    vorwarnung: 10,         // Sekunden vor dem Wechsel Ring ankuendigen (gestrichelt)
    punkteProSekunde: 1,    // nur wenn genau ein Team im Ring steht
    siegPunkte: 150,
    spielzeit: 360,         // 6 Minuten; danach gewinnt die höhere Punktzahl
    teamGroesse: 4,
    nordNurTerrasse: true,  // Nordzone zählt nur auf der Terrasse, nicht auf den Rampen
    ringRadius: ZONE_R,
    teams: [
      { id: 'marineblau', name: 'Marineblau', symbol: 'kreis', color: '#18355f' },
      { id: 'violett', name: 'Violett', symbol: 'raute', color: '#783eaa' },
    ],
  };

  // Warme Papierwelt: Elfenbein, Korallrot, Salbeigrün. Heller Himmel, weicher
  // Dunst, warmer Rim – die dunklen Falzkanten der Modelle bleiben lesbar.
  const RIM = { color: 0xffdcb8, intensity: 0.42, power: 3.0 };
  const SKY_COLOR = 0xf2e4cc;
  const FOG_DENSITY = 0.0072;

  // Spawnpunkte: je vier pro Team hinter der Einbandblende (x = ±16). West
  // blickt nach Osten (+x, yaw +π/2), Ost nach Westen (−x, yaw −π/2).
  const SPAWN_DEFS = [
    { x: -38, z: -4.4, yaw: Math.PI / 2, team: 'marineblau' },
    { x: -42, z: -4.4, yaw: Math.PI / 2, team: 'marineblau' },
    { x: -38, z: 4.4, yaw: Math.PI / 2, team: 'marineblau' },
    { x: -42, z: 4.4, yaw: Math.PI / 2, team: 'marineblau' },
    { x: 38, z: -4.4, yaw: -Math.PI / 2, team: 'violett' },
    { x: 42, z: -4.4, yaw: -Math.PI / 2, team: 'violett' },
    { x: 38, z: 4.4, yaw: -Math.PI / 2, team: 'violett' },
    { x: 42, z: 4.4, yaw: -Math.PI / 2, team: 'violett' },
  ];

  // ---------------------------------------------------------------------------
  // Textur-Nachholung für die Bausteine ohne eigene Textur
  // ---------------------------------------------------------------------------
  // Gemeinsame, nahtlos kachelnde Papierkorn-DataTexture (128 × 128, Grauwerte
  // 0,84…1,0): periodisches Wert-Rauschen in drei Oktaven plus feine Papier-
  // fasern. Sie wird als map auf alle nicht leuchtenden MeshStandardMaterialien
  // ohne eigene Textur gelegt (Leuchtflächen mit emissive bleiben unangetastet).
  // Fehlende oder zu grobe UVs werden durch eine Box-Projektion in Metern
  // ersetzt (eine Kachel ≈ 0,9 m), damit das Korn auf allen Bausteinen gleich
  // groß ist.
  const PAPER_TEXTURE_NAME = 'Faltbuch_Papierkorn';
  const PAPER_UV_SCALE = 1.1;
  let paperTextureCache = null;

  function makePaperTexture(T) {
    if (paperTextureCache) return paperTextureCache;
    const N = 128;
    const data = new Uint8Array(N * N * 4);
    function hash(ix, iz) {
      const s = Math.sin(ix * 127.1 + iz * 311.7 + 0.53) * 43758.5453;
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
        const n = 0.45 * vnoise(u * 8, v * 8, 8) + 0.3 * vnoise(u * 16, v * 16, 16) + 0.25 * vnoise(u * 32, v * 32, 32);
        let val = 0.87 + 0.13 * n;
        const fiber = Math.abs(vnoise(u * 4 + 2.3, v * 20, 20) - 0.5);
        if (fiber < 0.035) val *= 0.9 + 0.1 * (fiber / 0.035);
        const c = Math.max(0, Math.min(255, Math.round(val * 255)));
        const i = (z * N + x) * 4;
        data[i] = c; data[i + 1] = c; data[i + 2] = c; data[i + 3] = 255;
      }
    }
    const tex = new T.DataTexture(data, N, N, T.RGBAFormat);
    tex.name = PAPER_TEXTURE_NAME;
    tex.wrapS = T.RepeatWrapping;
    tex.wrapT = T.RepeatWrapping;
    tex.magFilter = T.LinearFilter;
    tex.minFilter = T.LinearMipmapLinearFilter;
    tex.generateMipmaps = true;
    if (T.SRGBColorSpace && 'colorSpace' in tex) tex.colorSpace = T.SRGBColorSpace;
    tex.needsUpdate = true;
    paperTextureCache = tex;
    return tex;
  }

  // Box-Projektion in Metern (ersetzt vorhandene UVs, idempotent je Geometrie).
  function applyPaperUV(T, geo) {
    if (!geo || geo.userData.faltbuchPaperUv) return;
    const pos = geo.attributes.position, nor = geo.attributes.normal;
    if (!pos || !nor) return;
    const uv = new Float32Array(pos.count * 2);
    for (let i = 0; i < pos.count; i++) {
      const nx = Math.abs(nor.getX(i)), ny = Math.abs(nor.getY(i)), nz = Math.abs(nor.getZ(i));
      let u, v;
      if (ny >= nx && ny >= nz) { u = pos.getX(i); v = pos.getZ(i); }        // oben/unten
      else if (nx >= nz) { u = pos.getZ(i); v = pos.getY(i); }               // +X/−X
      else { u = pos.getX(i); v = pos.getY(i); }                             // +Z/−Z
      uv[i * 2] = u * PAPER_UV_SCALE;
      uv[i * 2 + 1] = v * PAPER_UV_SCALE;
    }
    geo.setAttribute('uv', new T.BufferAttribute(uv, 2));
    geo.userData.faltbuchPaperUv = true;
  }

  // Legt die Papierkorn-Textur auf alle passenden Materialien eines Prototyps.
  function applyProtoTextures(T, proto) {
    if (!proto || !proto.traverse) return 0;
    const tex = makePaperTexture(T);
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
        m.userData.paperTexture = PAPER_TEXTURE_NAME;
        m.needsUpdate = true;
        added++;
        touched = true;
      }
      if (touched) applyPaperUV(T, o.geometry);
    });
    return added;
  }

  // ---------------------------------------------------------------------------
  // Statisches Backen (Draw-Call-Reduktion, Bauart wie pulsader.js/wolkenarchiv.js)
  // ---------------------------------------------------------------------------
  // Der Builder klont je Variante EINEN Prototyp (Klone teilen Geometrie,
  // Materialien und Texturen) und verschmilzt danach alle statischen Meshes je
  // Material (+ Attribut-/Schatten-Signatur) zu einem Mesh. Nicht gebacken
  // werden Meshes mit userData.noBake – die Builder markiert vorher den ganzen
  // Teilbaum der keepGroups (Kontrollringe, Papierkarpfen, Stehfächer,
  // Lichthalter, Tischplatte). Die Animationen (koi/fan userData.update, Ringe
  // per setAktiv) laufen dort direkt auf den Original-Objekten. Meshes mit
  // negativem Matrix-Determinanten bekommen beim Lesen eine umgekehrte
  // Dreiecksreihenfolge. Schlägt das Backen fehl, bleibt der Baum stehen.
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
    merged.name = 'Faltbuch08_Gebaeude';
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
      mesh.name = 'Faltbuch_' + (b.material.name || 'Material');
      mesh.castShadow = !!b.cast;
      mesh.receiveShadow = !!b.recv;
      mesh.renderOrder = b.order;
      merged.add(mesh);
    });
    return merged;
  }

  // Ganzen Teilbaum vor dem Backen ausnehmen (Ringe, Karpfen, Fächer, Licht,
  // Tischplatte). Anders als bei Pulsader reicht ein Merker auf der Wurzelgruppe
  // nicht: bakeWorld prüft jeden Mesh einzeln.
  function markNoBake(obj) {
    obj.traverse(function (o) { o.userData.noBake = true; });
  }

  // Warme Papierstimmung mit mehr Kontrast: die Standardlichter der Szene
  // (Hemisphäre, Sonne, Fill) setzen, bevor die eigenen Lichter dazukommen.
  // Gegenüber der flachen Vorfassung: weniger Umgebungslicht mit wärmerem
  // Bodenton, dafür kräftigere Sonne (klare Schattenkanten) und schwächerer
  // kühler Fill – die dunklen Falzkanten der Modelle heben sich dadurch besser ab.
  function tuneLights(scene) {
    scene.traverse(function (o) {
      if (o.isHemisphereLight) {
        o.color.setHex(0xfff2e0);
        o.groundColor.setHex(0xa88a6e);
        o.intensity = 0.86;
      } else if (o.isDirectionalLight) {
        if (o.castShadow) { o.color.setHex(0xffeecf); o.intensity = 2.3; }
        else { o.color.setHex(0xc6dbc8); o.intensity = 0.34; }
      }
    });
  }

  // ---------------------------------------------------------------------------
  // Karten-Builder
  // ---------------------------------------------------------------------------
  function build(T, scene, A) {
    if (!T || !scene) throw new Error('Faltbuch.build: THREE und scene werden benötigt.');
    if (!A || !A.seitenkachel || !A.buchkante) {
      throw new Error('Faltbuch.build: window.FALTBUCH_ASSETS fehlt (faltbuch-assets.bundle.js noch nicht geladen?).');
    }

    // Vor dem Einfügen der eigenen Lichter: Grundstimmung der Szene setzen.
    try { tuneLights(scene); } catch (_) { /* Lichtstimmung ist optional */ }

    const root = new T.Group();
    root.name = 'Faltbuch08_Welt';

    const solids = [];     // Bewegung/Schüsse: shape box/ramp/cyl (yaw, top, far)
    const obstacles = [];  // Fahrzeug-/Rover-Kollision: { x, z, r, kind }
    const items = [];      // keine interaktiven Module unter den 14 Bausteinen
    const ladders = [];
    const flags = [];      // zwei CTF-Flaggenpunkte (Marineblau West, Violett Ost)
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
    // Variante tauschen (a ↔ b) für Paare, die bewusst verschiedene Drucke tragen.
    function swapVariant(v) { return v === 'a' ? 'b' : 'a'; }

    // --- Platzieren: ein Prototyp je (Baustein, Variante), Klone teilen Materialien
    function getProto(kind, factory, variant) {
      const key = kind + '|' + (variant == null ? '' : variant);
      let proto = protoCache.get(key);
      if (!proto) {
        if (typeof factory !== 'function') throw new Error('Faltbuch.build: Asset fehlt: ' + kind);
        proto = variant == null ? factory() : factory(variant);
        applyProtoTextures(T, proto);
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
    // 1 · Boden: 24 × 20 Seitenkacheln à 4 m (Oberkante y = 0,25) → 96 × 80 m
    // =========================================================================
    // Variante 'b' (blasse Druckpunkte) markiert die Kacheln um die drei
    // Kontrollzonen (|x| = 2, |z| = 2 / 22 / 26) und die beiden Seitenwege
    // (|x| = 20): 32 bedruckte, 448 glatte Elfenbein-Kacheln.
    for (let i = 0; i < COLS; i++) {
      for (let j = 0; j < ROWS; j++) {
        const tx = BOUNDS.minX + TILE / 2 + i * TILE;
        const tz = BOUNDS.minZ + TILE / 2 + j * TILE;
        const printed = Math.abs(tx) === 20 || (Math.abs(tx) === 2 && (Math.abs(tz) === 2 || Math.abs(tz) === 22 || Math.abs(tz) === 26));
        place(A.seitenkachel, 'seitenkachel', tx, tz, 0, { y: FLOOR_Y, variant: printed ? 'b' : 'a' });
      }
    }

    // =========================================================================
    // 2 · Buchkanten-Ring um die Karte (88 Module à 4 × 4,5 × 0,8 m)
    // =========================================================================
    // Innenfläche liegt auf +z (lokal) und damit auf der Kartengrenze:
    // Nord yaw 0 bei z = −40,4 · Süd π bei z = +40,4 · West +π/2 bei x = −48,4 ·
    // Ost −π/2 bei x = +48,4.
    const WALL_TOP = FLOOR_Y + WALL_H;
    const EDGE_OFF = WALL_D / 2;
    for (let i = 0; i < COLS; i++) {
      const cx = BOUNDS.minX + 2 + i * 4;
      place(A.buchkante, 'buchkante', cx, BOUNDS.minZ - EDGE_OFF, 0, { y: FLOOR_Y, variant: i % 2 === 0 ? 'a' : 'b' });
      solidBox(cx, BOUNDS.minZ - EDGE_OFF, 2, 0.4, WALL_TOP, { yaw: 0, wall: true, walk: false, outerWall: true });
      place(A.buchkante, 'buchkante', cx, BOUNDS.maxZ + EDGE_OFF, Math.PI, { y: FLOOR_Y, variant: i % 2 === 0 ? 'b' : 'a' });
      solidBox(cx, BOUNDS.maxZ + EDGE_OFF, 2, 0.4, WALL_TOP, { yaw: Math.PI, wall: true, walk: false, outerWall: true });
    }
    for (let j = 0; j < ROWS; j++) {
      const cz = BOUNDS.minZ + 2 + j * 4;
      place(A.buchkante, 'buchkante', BOUNDS.minX - EDGE_OFF, cz, Math.PI / 2, { y: FLOOR_Y, variant: j % 2 === 0 ? 'a' : 'b' });
      solidBox(BOUNDS.minX - EDGE_OFF, cz, 2, 0.4, WALL_TOP, { yaw: Math.PI / 2, wall: true, walk: false, outerWall: true });
      place(A.buchkante, 'buchkante', BOUNDS.maxX + EDGE_OFF, cz, -Math.PI / 2, { y: FLOOR_Y, variant: j % 2 === 0 ? 'b' : 'a' });
      solidBox(BOUNDS.maxX + EDGE_OFF, cz, 2, 0.4, WALL_TOP, { yaw: -Math.PI / 2, wall: true, walk: false, outerWall: true });
    }

    // =========================================================================
    // 3 · Nord: Karpfenterrasse (16 Seitenstapel) + drei 8-m-Laschenrampen (×2)
    // =========================================================================
    // Plateau 16 × 16 m (x −8…+8, z −32…−16), 1,2 m hoch, massiv – kein Durchgang.
    // Schachbrett aus salbeigrünem (a) und korallrotem (b) Seitenschnitt.
    const TERRACE_BLOCKS = [];
    for (let ix = 0; ix < 4; ix++) {
      for (let iz = 0; iz < 4; iz++) {
        TERRACE_BLOCKS.push([-6 + ix * 4, TERRACE_Z - 6 + iz * 4, (ix + iz) % 2 === 0 ? 'a' : 'b']);
      }
    }
    for (const [bx, bz, variant] of TERRACE_BLOCKS) {
      place(A.seitenstapel, 'seitenstapel', bx, bz, 0, { y: FLOOR_Y, variant: variant });
      solidBox(bx, bz, 2, 2, PLATEAU_Y, { terrace: true });
      obstacleBox(bx, bz, 0, 2, 2, 'terrace');
    }

    // Laschenrampen als größere Varianten (in der Fläche ×2 → 8 × 1,2 × 8 m,
    // Schräge lokal von z = −4 nach z = +4, Steigung 1,2/8 = 0,15):
    // Süd (0, −12, yaw π): steigt nach Norden von z = −8 auf z = −16.
    // West (−12, −24, yaw +π/2): steigt nach Osten von x = −16 auf x = −8.
    // Ost (+12, −24, yaw −π/2): steigt nach Westen von x = +16 auf x = +8.
    const RAMPS = [
      { x: 0, z: TERRACE_Z + 12, yaw: Math.PI, variant: 'b' },
      { x: -12, z: TERRACE_Z, yaw: Math.PI / 2, variant: 'a' },
      { x: 12, z: TERRACE_Z, yaw: -Math.PI / 2, variant: 'a' },
    ];
    for (const r of RAMPS) {
      const ramp = place(A.laschenrampe, 'laschenrampe', r.x, r.z, r.yaw, { y: FLOOR_Y, variant: r.variant });
      ramp.scale.set(2, 1, 2);
      solidRamp(r.x, r.z, FLOOR_Y + TERRACE_H / 2, r.yaw, 0, RAMP_SLOPE, RAMP_HALF, RAMP_HALF, { ramp: true, terraceRamp: true });
      obstacleBox(r.x, r.z, 0, RAMP_HALF, RAMP_HALF, 'terrace-ramp');
    }

    // Falzgeländer (2 × 0,95 × 0,18 m, Module unverändert) auf der
    // Terrassenkante (y = 1,45) als Absturzschutz; Rampenanschlüsse bleiben offen:
    //   Nordkante z = −32: acht Segmente x = −7…+7
    //   Südkante z = −16: je zwei bei x = ±5 und ±7 (Lücke x −4…+4 = Südrampe)
    //   Westkante x = −8: je zwei bei z = −31/−29 und −19/−17 (Lücke −28…−20)
    //   Ostkante x = +8: Spiegel dazu
    const RAILS = [
      [-7, -32, 0, 'a'], [-5, -32, 0, 'b'], [-3, -32, 0, 'a'], [-1, -32, 0, 'b'],
      [1, -32, 0, 'a'], [3, -32, 0, 'b'], [5, -32, 0, 'a'], [7, -32, 0, 'b'],
      [-7, -16, 0, 'a'], [-5, -16, 0, 'b'], [5, -16, 0, 'b'], [7, -16, 0, 'a'],
      [-8, -31, Math.PI / 2, 'b'], [-8, -29, Math.PI / 2, 'a'], [-8, -19, Math.PI / 2, 'b'], [-8, -17, Math.PI / 2, 'a'],
      [8, -31, -Math.PI / 2, 'b'], [8, -29, -Math.PI / 2, 'a'], [8, -19, -Math.PI / 2, 'b'], [8, -17, -Math.PI / 2, 'a'],
    ];
    for (const [rx, rz, ryaw, rv] of RAILS) {
      place(A.falzgelaender, 'falzgelaender', rx, rz, ryaw, { y: PLATEAU_Y, variant: rv });
      solidBox(rx, rz, 1.0, 0.09, PLATEAU_Y + 0.95, { yaw: ryaw, railing: true, wall: true, walk: false });
    }

    // =========================================================================
    // 4 · Mitte: Buchfalz – Lesezeichentore und versetzte Faltwände
    // =========================================================================
    // Zwei offene Lesezeichentore als größere Varianten (Breite ×2 → 8,8 × 3,4 ×
    // 0,65 m) auf der Mittelachse: Nordtor am Fuß der Südrampe (Stirnseite +z
    // zum Buchfalz), Südtor vor dem Fächerplatz (yaw π, Stirnseite nach Norden).
    // Lichtes Maß 6,8 × 2,9 m; nur die beiden Pfosten (1,0 × 0,65 m) blockieren.
    function addGate(gz, yaw, variant) {
      const gate = place(A.lesezeichentor, 'lesezeichentor', 0, gz, yaw, { y: FLOOR_Y, variant: variant });
      gate.scale.set(2, 1, 1);
      for (const s of [-1, 1]) {
        const p = localToWorldXZ(0, gz, yaw, s * 3.9, 0);
        solidBox(p[0], p[1], 0.5, 0.325, FLOOR_Y + 2.90, { yaw: yaw, wall: true, walk: false, gatePost: true });
        obstacles.push({ x: p[0], z: p[1], r: 0.7, kind: 'gate' });
      }
    }
    addGate(GATE_N_Z, 0, 'a');
    addGate(GATE_S_Z, Math.PI, 'b');

    // Vier versetzte Faltwände als größere Varianten (Breite ×2 → 5,6 × 2,5 ×
    // 0,9 m) außerhalb des Rings (r = 3): Nordpaar bei (±11,6, −8,4) längs x
    // (Stirnseite nach Süden zum Ring), Südpaar bei (±12,0, +8,8) längs z
    // (Stirnseite zur Mitte gedreht). Die Seitenwege x ≈ ±20 bleiben frei.
    const FOLD_SCREENS = [
      [-11.6, -8.4, 0, 'a'],
      [11.6, -8.4, 0, 'b'],
      [-12.0, 8.8, Math.PI / 2, 'b'],
      [12.0, 8.8, -Math.PI / 2, 'a'],
    ];
    for (const [fx, fz, fyaw, fv] of FOLD_SCREENS) {
      const screen = place(A.faltwand, 'faltwand', fx, fz, fyaw, { y: FLOOR_Y, variant: fv });
      screen.scale.set(2, 1, 1);
      solidBox(fx, fz, 2.8, 0.45, FLOOR_Y + 2.5, { yaw: fyaw, wall: true, walk: false, foldScreen: true });
      obstacleBox(fx, fz, fyaw, 2.8, 0.45, 'fold-screen');
    }

    // =========================================================================
    // 5 · Süd: Fächerplatz – Knickkeile und Stehfächer
    // =========================================================================
    // Sechs niedrige Knickkeile als größere Varianten (Breite ×2 → 4,8 × 1 ×
    // 1,2 m) außerhalb des Rings um (0, +24): Nordpaar (±10,8, 16,8), Südpaar
    // (±10,8, 31,2, yaw π), Seitenpaar (±15,6, 24, yaw ±π/2). Der Seitenweg
    // x ≈ ±20 bleibt frei, die Querung am Südrand bleibt ≥ 4 m breit.
    const FOLD_COVERS = [
      [-10.8, 16.8, 0, 'a'],
      [10.8, 16.8, 0, 'b'],
      [-10.8, 31.2, Math.PI, 'b'],
      [10.8, 31.2, Math.PI, 'a'],
      [-15.6, 24.0, Math.PI / 2, 'a'],
      [15.6, 24.0, -Math.PI / 2, 'b'],
    ];
    for (const [kx, kz, kyaw, kv] of FOLD_COVERS) {
      const keil = place(A.knickkeil, 'knickkeil', kx, kz, kyaw, { y: FLOOR_Y, variant: kv });
      keil.scale.set(2, 1, 1);
      solidBox(kx, kz, 2.4, 0.6, FLOOR_Y + 1.0, { yaw: kyaw, cover: true, lowCover: true });
      obstacleBox(kx, kz, kyaw, 2.4, 0.6, 'low-cover');
    }

    // Stehfächer als größere Variante (Breite ×2 → 12 × 4,2 × 1,4 m, Variante a
    // = konzentrische Bögen) bündig am Südrand, Fläche nach Norden zur Karte.
    // Blockiert als 12 m breite Wand (z 39,34…40,18), damit niemand durch die
    // Lamellen läuft.
    const fan = A.stehfaecher('a');
    fan.position.set(0, FLOOR_Y, FAN_Z);
    fan.scale.set(2, 1, 1);
    root.add(fan);
    keepGroups.push(fan);
    solidBox(0, 39.76, 6.0, 0.42, FLOOR_Y + 4.2, { wall: true, walk: false, fanLandmark: true });
    obstacleBox(0, 39.76, 0, 6.0, 0.42, 'fan');

    // =========================================================================
    // 6 · Seitenwege: Fußnotenmarker an den Abzweigen, Falzstreifen am Boden
    // =========================================================================
    // Acht Wegmarken (0,55 × 0,95 × 0,55 m, Module unverändert) bei x = ±17,2
    // an den Abzweigen zum Seitenweg (z = −17,6 / −8,4 / +8,4 / +17,6). West =
    // Variante a (ein Pfeil), Ost = Variante b (zwei Pfeile). Der Seitenweg
    // x ≈ ±20 bleibt frei.
    for (const mz of [-17.6, -8.4, 8.4, 17.6]) {
      for (const side of [-1, 1]) {
        const mx = side * 17.2, mv = side < 0 ? 'a' : 'b';
        place(A.fussnotenmarker, 'fussnotenmarker', mx, mz, 0, { y: FLOOR_Y, variant: mv });
        solidBox(mx, mz, 0.275, 0.275, FLOOR_Y + 0.95, { wall: true, walk: false, marker: true });
        obstacles.push({ x: mx, z: mz, r: 0.42, kind: 'marker' });
      }
    }

    // Falzstreifen als größere Varianten (Länge ×2 → 4 × 0,02 × 0,16 m,
    // kollisionsfrei) als Orientierungslinien: an den Rampenfüßen West/Ost
    // (quer zur Laufrichtung, x = ∓16,25) und auf der Buchfalz-Linie x = 0
    // zwischen Ring, Südtor und Fächerplatz.
    const CREASE_STRIPS = [
      [-16.25, -26, Math.PI / 2, 'a'], [-16.25, -22, Math.PI / 2, 'a'],
      [16.25, -26, Math.PI / 2, 'a'], [16.25, -22, Math.PI / 2, 'a'],
      [0, 9.0, Math.PI / 2, 'a'], [0, 15.2, Math.PI / 2, 'b'],
      [0, 32.6, Math.PI / 2, 'b'], [0, 36.6, Math.PI / 2, 'b'],
    ];
    for (const [cx, cz, cyaw, cv] of CREASE_STRIPS) {
      const strip = place(A.falzstreifen, 'falzstreifen', cx, cz, cyaw, { y: FLOOR_Y + 0.011, variant: cv });
      strip.scale.set(2, 1, 1);
    }

    // =========================================================================
    // 7 · Spawns: Einbandblenden bei x = ±16 und acht Spawn-Anker
    // =========================================================================
    // West (marineblauer Kreis, Variante a) und Ost (violette Raute, Variante b)
    // stehen als größere Varianten (Breite ×2 → 24 × 3 × 1,2 m) senkrecht zur
    // Angriffsrichtung bei x = ±32, z −12…+12 (Breite entlang z, 1,2 m tief in
    // x). Ausgänge an beiden Enden: um z = ∓12 herum nach Norden bzw. Süden in
    // den eigenen Seitenweg.
    for (const side of [-1, 1]) {
      const sx = side * SCREEN_X;
      const variant = side < 0 ? 'a' : 'b';
      const yaw = side < 0 ? Math.PI / 2 : -Math.PI / 2;
      const screen = place(A.einbandblende, 'einbandblende', sx, 0, yaw, { y: FLOOR_Y, variant: variant });
      screen.scale.set(2, 1, 1);
      solidBox(sx, 0, 0.6, 12, FLOOR_Y + 3.0, { wall: true, walk: false, spawnScreen: true });
      obstacleBox(sx, 0, 0, 0.6, 12, 'spawn-screen');
    }

    // =========================================================================
    // 7b · Set-Dressing (kollisionsfrei, x-spiegelsymmetrisch, Wege bleiben frei)
    // =========================================================================
    // Neue Deko-Assets aus faltbuch-assets.bundle.js: Regalwände an den Buchkanten,
    // Faltpavillons in den vier Ecken, Papierbäume in Clustern an Wänden und Wegen,
    // Papierlaternen/Tintenfässer/Bücherstapel an Tor, Rampen und Fächerplatz,
    // Papierkraniche, Seitenrollen, Papiergras (InstancedMesh), Lesezeichenfahnen
    // und ein Kranichmobil (animiert), schwebende Papierschnipsel (Points) und ein
    // warmer Verlaufshimmel. Nichts davon erzeugt Solids, Obstacles oder Lichter.
    function dekoSwap(v) { return v === 'a' ? 'b' : 'a'; }
    // Paar aus +x-Eintrag [x, z, yaw, variant] und Spiegelbild (−x, −yaw, Variante getauscht;
    // mit opts.sameVariant bleibt die Variante gleich, spart Material-Buckets).
    function dekoPair(list, factory, kind, opts) {
      if (typeof factory !== 'function') return;
      for (let i = 0; i < list.length; i++) {
        const e = list[i];
        const baseY = opts && opts.y != null ? opts.y : FLOOR_Y;
        const mv = opts && opts.sameVariant ? e[3] : dekoSwap(e[3]);
        place(factory, kind, e[0], e[1], e[2], { y: baseY, variant: e[3] });
        place(factory, kind, -e[0], e[1], -e[2], { y: baseY, variant: mv });
      }
    }
    function dekoRng(seed) {
      let s = seed >>> 0;
      return function () { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
    }

    // Regalwände (3,6 × 3,2 × 0,34 m) an Nord-, Süd-, West- und Ostkante.
    const DEKO_SHELVES = [
      [12.5, -39.72, 0, 'a'], [26.5, -39.72, 0, 'b'],
      [12.5, 39.72, Math.PI, 'b'], [26.5, 39.72, Math.PI, 'a'],
      [47.72, -32, -Math.PI / 2, 'b'], [47.72, -21, -Math.PI / 2, 'a'],
      [47.72, 21, -Math.PI / 2, 'b'], [47.72, 32, -Math.PI / 2, 'a'],
    ];
    dekoPair(DEKO_SHELVES, A.regalwand, 'regalwand');

    // Faltpavillons als Blickfänge in den vier Ecken (Blick zur Kartenmitte).
    const DEKO_PAVILIONS = [
      [41.0, -34.8, -0.867, 'a'], [41.0, 34.8, -2.274, 'a'],
    ];
    dekoPair(DEKO_PAVILIONS, A.faltpavillon, 'faltpavillon');

    // Papierbäume in Clustern (Wandnischen, Terrasse, Südrand, Ost-/Weststreifen).
    const DEKO_TREES = [
      [16.6, -37.9, 0.3, 'a'], [18.2, -36.2, -0.5, 'b'], [15.0, -35.9, 1.1, 'a'],
      [10.6, -18.4, 0.2, 'b'], [12.6, -17.4, -0.7, 'a'], [9.6, -16.9, 0.9, 'b'],
      [25.0, -15.4, -0.3, 'b'], [26.6, -16.8, 0.7, 'a'],
      [16.6, 37.9, -0.3, 'a'], [18.2, 36.2, 0.5, 'b'], [15.0, 35.9, -1.1, 'a'],
      [33.6, 38.6, 0.2, 'a'], [35.0, 37.2, -0.8, 'b'],
      [45.8, -26.4, 0.2, 'b'], [45.6, -14.6, -0.4, 'a'], [45.8, 14.6, 0.6, 'b'], [45.7, 26.4, -0.2, 'a'],
    ];
    dekoPair(DEKO_TREES, A.papierbaum, 'papierbaum');

    // Papierlaternen (3 m hoch) an Tor, Seitenwegen, Fächerplatz und Wänden.
    const DEKO_LANTERNS = [
      [5.6, -6.6, -Math.PI / 2, 'a'], [5.8, 10.8, -Math.PI / 2, 'b'], [5.2, 33.8, -Math.PI / 2, 'a'],
      [16.4, -13.6, Math.PI, 'b'], [16.4, 13.6, Math.PI, 'a'],
      [34.2, -39.6, 0, 'a'], [34.2, 39.6, 0, 'b'],
      [47.6, -13.2, -Math.PI / 2, 'a'], [47.6, 13.2, -Math.PI / 2, 'b'],
    ];
    dekoPair(DEKO_LANTERNS, A.papierlaterne, 'papierlaterne');

    // Tintenfässer mit Federkiel (≈ 2,3 m) an Zonenrändern, Tor und Terrasse.
    const DEKO_INKWELLS = [
      [6.6, 0.0, -Math.PI / 2, 'a'],
      [6.0, 20.6, -Math.PI / 2, 'b'], [6.0, 27.4, -Math.PI / 2, 'a'],
      [8.0, -8.2, -Math.PI / 2, 'b'],
      [23.4, -17.6, 0, 'a'],
    ];
    dekoPair(DEKO_INKWELLS, A.tintenfass, 'tintenfass');
    const DEKO_INKWELLS_TERRACE = [
      [5.6, -22.8, -Math.PI / 2, 'a'], [5.6, -25.4, -Math.PI / 2, 'b'],
    ];
    dekoPair(DEKO_INKWELLS_TERRACE, A.tintenfass, 'tintenfass', { y: PLATEAU_Y });

    // Bücherstapel an Wegrändern, Wandnischen und der Terrasse.
    const DEKO_STACKS = [
      [7.0, -9.4, 0.3, 'a'], [6.8, 15.0, -0.4, 'b'], [7.4, 30.0, 0.5, 'a'],
      [23.6, 17.4, -0.2, 'b'], [23.6, -9.6, 0.4, 'a'],
      [13.6, -15.0, 0.8, 'b'], [15.7, -39.3, 0.1, 'a'], [15.7, 39.3, -0.2, 'b'],
    ];
    dekoPair(DEKO_STACKS, A.buecherstapel, 'buecherstapel');
    const DEKO_STACKS_TERRACE = [[6.3, -30.2, 0.4, 'a']];
    dekoPair(DEKO_STACKS_TERRACE, A.buecherstapel, 'buecherstapel', { y: PLATEAU_Y });

    // Papierkraniche auf Ständern (a/b) an Terrasse, Keilen und Seitenwegen.
    const DEKO_CRANES = [
      [5.0, -33.8, 0.4, 'a'], [2.4, -34.4, -0.5, 'b'],
      [16.8, 15.4, 0.3, 'b'], [23.4, 28.6, -0.6, 'a'],
      [16.9, 32.8, 0.2, 'a'], [23.6, -25.2, 0.7, 'b'], [23.8, 25.4, -0.4, 'a'],
    ];
    dekoPair(DEKO_CRANES, A.papierkranich, 'papierkranich');

    // Seitenrollen an Wänden und Wegrändern (nur Variante a, spart Material).
    const DEKO_ROLLS = [
      [9.8, -36.6, 0.4, 'a'], [45.9, 13.8, -0.3, 'a'], [8.6, 34.2, 0.2, 'a'],
      [30.4, -18.0, -0.4, 'a'], [30.4, 18.0, 0.4, 'a'],
    ];
    dekoPair(DEKO_ROLLS, A.seitenrolle, 'seitenrolle', { sameVariant: true });

    // Lesezeichenfahnen: die beiden Torfahnen wehen animiert (frisch erzeugt,
    // userData.update schwingt die Lesezeichen), die übrigen acht stehen als
    // geklonte, mitgebackene Fahnen an Seitenwegen, Fächerplatz und Ecken.
    if (typeof A.lesezeichenfahne === 'function') {
      const BANNER_STATIC = [
        [5.4, 14.8, 0, 'b'], [5.8, 36.2, 0, 'a'],
        [23.6, -20.6, 0, 'b'], [23.6, 24.4, 0, 'a'], [36.6, -30.2, 0, 'b'],
      ];
      for (let i = 0; i < BANNER_STATIC.length; i++) {
        const e = BANNER_STATIC[i];
        place(A.lesezeichenfahne, 'lesezeichenfahne', e[0], e[1], e[2], { y: FLOOR_Y, variant: e[3] });
        place(A.lesezeichenfahne, 'lesezeichenfahne', -e[0], e[1], -e[2], { y: FLOOR_Y, variant: dekoSwap(e[3]) });
      }
    }

    // --- Dynamische / instanziierte Deko: eigene Gruppe bleibt ungebacken ---------
    const deko = new T.Group();
    deko.name = 'Faltbuch08_Deko';
    root.add(deko);
    keepGroups.push(deko);

    // Zwei wehende Torfahnen (Norden und Süden, an der Buchfalz).
    const banners = [];
    if (typeof A.lesezeichenfahne === 'function') {
      const BANNER_ANIM = [[6.2, -14.2, 0, 'a'], [-6.2, -14.2, 0, 'a']];
      for (let i = 0; i < BANNER_ANIM.length; i++) {
        const e = BANNER_ANIM[i];
        const b = A.lesezeichenfahne(e[3]);
        b.position.set(e[0], FLOOR_Y, e[1]);
        b.rotation.y = e[2];
        deko.add(b);
        banners.push(b);
      }
    }

    // Kranichmobil über dem Fächerplatz: fünf Mobile-Kraniche (c/d), dreht sich langsam.
    let kranichMobil = null;
    if (typeof A.papierkranich === 'function') {
      kranichMobil = new T.Group();
      kranichMobil.name = 'Faltbuch08_Kranichmobil';
      kranichMobil.position.set(0, 5.2, 32.6);
      const hubMat = new T.MeshStandardMaterial({ color: 0xc59a55, roughness: 0.38, metalness: 0.6 });
      hubMat.name = 'Faltbuch_MobilMessing';
      const hub = new T.Mesh(new T.TorusGeometry(0.34, 0.04, 6, 16), hubMat);
      hub.rotation.x = Math.PI / 2;
      hub.position.y = 0.6;
      kranichMobil.add(hub);
      const finial = new T.Mesh(new T.ConeGeometry(0.09, 0.36, 6), hubMat);
      finial.position.y = 0.86;
      kranichMobil.add(finial);
      const MOBILE_ARMS = [
        [0.0, 0.05, 0.0, 'c'],
        [1.05, -0.1, 0.0, 'd'], [-1.05, -0.1, 0.0, 'd'],
        [0.0, 0.15, 1.05, 'c'], [0.0, -0.15, -1.05, 'd'],
      ];
      for (let i = 0; i < MOBILE_ARMS.length; i++) {
        const arm = MOBILE_ARMS[i];
        const c = A.papierkranich(arm[3]);
        c.position.set(arm[0], arm[1], arm[2]);
        c.rotation.y = Math.atan2(arm[0], arm[2]) + Math.PI / 2;
        c.userData.dekoBaseY = arm[1];
        c.userData.dekoPhase = i * 1.9;
        kranichMobil.add(c);
      }
      deko.add(kranichMobil);
    }

    // Papiergras als InstancedMesh: an Wänden, Baumfüßen, Regalen und Pavillons.
    let grasInst = null;
    if (typeof A.papiergras === 'function' && T.InstancedMesh) {
      const rand = dekoRng(0xFA1708);
      const spots = [];
      function grass(x, y, z, sc) { spots.push([x, y, z, sc, rand() * Math.PI * 2, Math.floor(rand() * 4)]); }
      // Nord- und Südrand entlang der Wand (Süd: Fächerplatz x ±6,5 aussparen)
      for (let x = -46.4; x <= 46.4; x += 1.15) {
        if (rand() < 0.22) continue;
        grass(x + (rand() - 0.5) * 0.5, FLOOR_Y, -39.1 + rand() * 0.35, 0.8 + rand() * 0.55);
        if (Math.abs(x) > 6.8) grass(x + (rand() - 0.5) * 0.5, FLOOR_Y, 39.05 - rand() * 0.3, 0.8 + rand() * 0.5);
      }
      // Ost- und Westrand (Pfosten der Regale aussparen)
      for (let z = -38; z <= 38; z += 1.25) {
        if (rand() < 0.25) continue;
        const nearShelfW = (Math.abs(z + 32) < 2.2 || Math.abs(z + 21) < 2.2 || Math.abs(z - 21) < 2.2 || Math.abs(z - 32) < 2.2);
        if (!nearShelfW) {
          grass(-46.9 + rand() * 0.3, FLOOR_Y, z + (rand() - 0.5) * 0.5, 0.8 + rand() * 0.5);
          grass(46.9 - rand() * 0.3, FLOOR_Y, z + (rand() - 0.5) * 0.5, 0.8 + rand() * 0.5);
        }
      }
      // Baumfüße: je zwei Büschel (plus Spiegelung)
      for (let i = 0; i < DEKO_TREES.length; i++) {
        const t = DEKO_TREES[i];
        for (let s = -1; s <= 1; s += 2) {
          const a = rand() * Math.PI * 2;
          grass(s * t[0] + Math.cos(a) * 0.75, FLOOR_Y, t[1] + Math.sin(a) * 0.75, 0.85 + rand() * 0.4);
          grass(s * t[0] + Math.cos(a + 2.4) * 0.8, FLOOR_Y, t[1] + Math.sin(a + 2.4) * 0.8, 0.7 + rand() * 0.4);
        }
      }
      // Pavillonfüße (Ring aus Büscheln um die Ecken, plus Spiegelung)
      for (let i = 0; i < DEKO_PAVILIONS.length; i++) {
        const p = DEKO_PAVILIONS[i];
        for (let k = 0; k < 10; k++) {
          const a = (k / 10) * Math.PI * 2 + 0.3;
          const rr = 2.5 + rand() * 0.7;
          const gx = p[0] + Math.cos(a) * rr, gz = p[1] + Math.sin(a) * rr;
          if (Math.abs(gx) > 47.2 || Math.abs(gz) > 39.2) continue;
          grass(gx, FLOOR_Y, gz, 0.8 + rand() * 0.5);
          grass(-gx, FLOOR_Y, gz, 0.8 + rand() * 0.5);
        }
      }
      // Terrasse: wenige Büschel an der Nordkante (y = 1,45)
      for (let k = 0; k < 7; k++) {
        const gx = -6.6 + k * 2.2 + (rand() - 0.5) * 0.6;
        if (Math.abs(gx) < 0.9) continue;
        grass(gx, PLATEAU_Y, -31.35 - rand() * 0.2, 0.6 + rand() * 0.3);
      }
      const gm = A.papiergras('a');
      const gMat = gm.material;
      gMat.name = gMat.name || 'Faltbuch_Papiergras';
      grasInst = new T.InstancedMesh(gm.geometry, gMat, spots.length);
      grasInst.name = 'Faltbuch08_Papiergras';
      const dummy = new T.Object3D();
      const tint = new T.Color();
      const TINTS = [[1.0, 0.98, 0.9], [0.93, 0.99, 0.87], [1.02, 0.95, 0.84], [0.9, 0.98, 0.95]];
      for (let i = 0; i < spots.length; i++) {
        const g = spots[i];
        dummy.position.set(g[0], g[1], g[2]);
        dummy.rotation.set(0, g[4], 0);
        dummy.scale.set(g[3], g[3] * (0.85 + (i % 5) * 0.07), g[3]);
        dummy.updateMatrix();
        grasInst.setMatrixAt(i, dummy.matrix);
        const tc = TINTS[g[5] % TINTS.length];
        tint.setRGB(tc[0], tc[1], tc[2]);
        grasInst.setColorAt(i, tint);
      }
      grasInst.instanceMatrix.needsUpdate = true;
      if (grasInst.instanceColor) grasInst.instanceColor.needsUpdate = true;
      grasInst.castShadow = false;
      grasInst.receiveShadow = true;
      grasInst.frustumCulled = false;
      grasInst.userData.noBake = true;
      deko.add(grasInst);
    }

    // Schwebende Papierschnipsel / Pollenstaub (ein sparsamer Points-Effekt).
    let schnipsel = null;
    try {
      const N = 90;
      const rnd = dekoRng(0x5C41);
      const pPos = new Float32Array(N * 3);
      const pBase = new Float32Array(N * 3);
      const pPhase = new Float32Array(N);
      for (let i = 0; i < N; i++) {
        const px = -46 + rnd() * 92, pz = -38 + rnd() * 76, py = 1.9 + rnd() * 5.8;
        pBase[i * 3] = px; pBase[i * 3 + 1] = py; pBase[i * 3 + 2] = pz;
        pPos[i * 3] = px; pPos[i * 3 + 1] = py; pPos[i * 3 + 2] = pz;
        pPhase[i] = rnd() * Math.PI * 2;
      }
      const geo = new T.BufferGeometry();
      geo.setAttribute('position', new T.BufferAttribute(pPos, 3));
      let tex = null;
      try {
        if (typeof document !== 'undefined') {
          const cv = document.createElement('canvas'); cv.width = cv.height = 64;
          const ctx = cv.getContext('2d');
          const grd = ctx.createRadialGradient(32, 32, 0, 32, 32, 32);
          grd.addColorStop(0, 'rgba(255,248,230,1)');
          grd.addColorStop(0.35, 'rgba(255,240,210,0.7)');
          grd.addColorStop(1, 'rgba(255,232,195,0)');
          ctx.fillStyle = grd; ctx.fillRect(0, 0, 64, 64);
          tex = new T.CanvasTexture(cv);
        }
      } catch (_) { tex = null; }
      const pMat = new T.PointsMaterial({
        color: 0xfff0d4, size: 0.13, map: tex, transparent: true, opacity: 0.6,
        depthWrite: false, blending: T.AdditiveBlending, sizeAttenuation: true,
      });
      pMat.name = 'Faltbuch_Schnipsel';
      schnipsel = new T.Points(geo, pMat);
      schnipsel.name = 'Faltbuch08_Schnipsel';
      schnipsel.frustumCulled = false;
      schnipsel.userData.noBake = true;
      schnipsel.userData.base = pBase;
      schnipsel.userData.phase = pPhase;
      deko.add(schnipsel);
    } catch (_) { schnipsel = null; }

    // Warmer Verlaufshimmel (unverfogte Kuppel): gedämpfter Zenit, Horizont in
    // Dunstfarbe, damit Ferne und Himmel weich ineinander laufen.
    try {
      if (typeof document !== 'undefined') {
        const cv = document.createElement('canvas'); cv.width = 4; cv.height = 128;
        const ctx = cv.getContext('2d');
        const grd = ctx.createLinearGradient(0, 0, 0, 128);
        grd.addColorStop(0.0, '#e0c59d');
        grd.addColorStop(0.42, '#eedcbc');
        grd.addColorStop(0.62, '#f2e4cc');
        grd.addColorStop(1.0, '#d8c2a0');
        ctx.fillStyle = grd; ctx.fillRect(0, 0, 4, 128);
        const tex = new T.CanvasTexture(cv);
        if (T.SRGBColorSpace !== undefined) tex.colorSpace = T.SRGBColorSpace;
        else if (T.sRGBEncoding !== undefined) tex.encoding = T.sRGBEncoding;
        const domeMat = new T.MeshBasicMaterial({ map: tex, side: T.BackSide, fog: false, depthWrite: false, toneMapped: false });
        domeMat.name = 'Faltbuch_Himmel';
        const dome = new T.Mesh(new T.SphereGeometry(150, 24, 12), domeMat);
        dome.name = 'Faltbuch08_Himmel';
        dome.renderOrder = -10;
        dome.frustumCulled = false;
        dome.userData.noBake = true;
        deko.add(dome);
      }
    } catch (_) { /* Himmel ist optional */ }

    // Ambientsound: selten, leise, über GC.Sound (geplant in update).
    let dekoSoundTimer = 7.5;
    let dekoSoundStep = 0;

    const spawns = SPAWN_DEFS.map(function (sp) { return { x: sp.x, z: sp.z, yaw: sp.yaw, team: sp.team }; });

    // =========================================================================
    // 8 · Nordlandmarke: Papierkarpfen (kollisionsfrei) über der Terrasse
    // =========================================================================
    // Nicht klonen: das Modell trägt userData.update(t) (Schweben, Wiegen).
    // Als größere Variante in der Fläche ×2 (10,4 × 2,1 × 4,8 m), Kopf nach +X;
    // Anker mittig über der Terrasse bei y = 7,0 (Unterkante 5,95 m – außerhalb
    // des Boost-Sprungs von der Terrasse: 1,45 + 2,95 + Körperhöhe < 5,95).
    const koi = A.papierkarpfen('a');
    koi.position.set(0, KOI_Y, TERRACE_Z);
    koi.scale.set(2, 1, 2);
    root.add(koi);
    keepGroups.push(koi);

    // =========================================================================
    // 9 · Kontrollzonen: drei Ringe als Bodenaufdruck (kollisionsfrei)
    // =========================================================================
    // Nord (0, −24, y = 1,45), Mitte (0, 0, y = 0,25), Süd (0, +24, y = 0,25).
    // Jeder Ring ist ein eigenes Modell (nicht geklont), damit userData.setAktiv
    // und die Sichtbarkeit von Vollring / gestricheltem Ring erhalten bleiben.
    // Startzustand: Nord aktiv (Vollring), Mitte und Süd gestrichelt.
    const zonen = [];
    const zonenPunkte = [];
    let aktivZoneIndex = 0;
    ZONEN_DEFS.forEach(function (def, index) {
      const ring = A.kontrollring('a');
      ring.position.set(def.x, def.y, def.z);
      root.add(ring);
      keepGroups.push(ring);
      zonen.push({
        id: def.id,
        name: def.name,
        index: index,
        x: def.x,
        y: def.y,
        z: def.z,
        r: def.r,
        ringRadius: ZONE_R,
        aktiv: index === 0,
        ring: ring,
      });
      zonenPunkte.push({
        id: def.id,
        name: def.name,
        index: index,
        x: def.x,
        y: def.y,
        z: def.z,
        r: def.r,
        aktiv: index === 0,
      });
    });

    // Schaltet die Ringdarstellung um (Vollring = aktiv, gestrichelt = inaktiv).
    // Nur Darstellung + Datenfelder – keine Punkte, keine Zeitsteuerung.
    function setZonenAktiv(indexOrId) {
      let idx = -1;
      if (typeof indexOrId === 'number') idx = indexOrId;
      else {
        for (let i = 0; i < zonen.length; i++) if (zonen[i].id === indexOrId) idx = i;
      }
      if (!(idx >= 0 && idx < zonen.length)) return -1;
      for (let i = 0; i < zonen.length; i++) {
        const on = i === idx;
        zonen[i].aktiv = on;
        zonenPunkte[i].aktiv = on;
        const r = zonen[i].ring;
        if (r && r.userData && typeof r.userData.setAktiv === 'function') r.userData.setAktiv(on);
      }
      aktivZoneIndex = idx;
      return idx;
    }
    setZonenAktiv(0);

    // =========================================================================
    // 10 · Licht, Tischplatte, Himmel/Dunst, Rim
    // =========================================================================
    const lightHolder = new T.Group();
    lightHolder.name = 'Faltbuch08_Lichter';
    root.add(lightHolder);
    keepGroups.push(lightHolder);

    function addPoint(name, color, intensity, distance, x, y, z) {
      const light = new T.PointLight(color, intensity, distance, 2);
      light.name = name;
      light.position.set(x, y, z);
      lightHolder.add(light);
      return light;
    }
    // Drei weiche Zonenlichter: warmer Falz, salbeigrüne Terrasse, korallroter Fächer.
    const falzLight = addPoint('Faltbuch_Falz_Licht', 0xffe8c4, 12, 24, 0, 5.2, 0);
    const terraceLight = addPoint('Faltbuch_Terrasse_Licht', 0xe9f2d8, 10, 20, 0, 4.8, TERRACE_Z);
    const fanLight = addPoint('Faltbuch_Faecher_Licht', 0xffc2a8, 10, 20, 0, 4.0, 29.0);

    // =========================================================================
    // 10b · CTF-Basen (West Marineblau, Ost Violett): Podest, Flaggenständer, Licht
    // =========================================================================
    // Selbst-contained (keine eigenen Baustein-Assets): Podest 3 × 3 m à 0,25 m
    // hoch (Oberkante PODEST_TOP = 0,5, begehbar wie der Pulsader-Sockel),
    // Messingschaft mit Teamfahne und Leuchtsymbol (Kreis/Raute). Die Ständer
    // stehen auf der Buchfalz-Achse bei (∓40, 0) – zwischen Einbandblende
    // (x = ∓32) und Buchkanten-Ring (x = ∓48,4), frei von Spawns (z = ±4,4)
    // und Deko.
    const flagStands = [];
    function addFlagBase(def) {
      const west = def.x < 0;
      const farbe = new T.Color(def.color);

      const stand = new T.Group();
      stand.name = 'Faltbuch_Flaggenstaender_' + def.id;
      // Ursprung unten mittig: Podest 0…0,25, Schaft bis 2,25, Krone darauf.
      const papier = new T.MeshStandardMaterial({ color: 0xe6d9bd, roughness: 0.9, metalness: 0.0 });
      papier.name = 'Faltbuch_Podest_Papier';
      const messing = new T.MeshStandardMaterial({ color: 0xb08a4a, roughness: 0.45, metalness: 0.65 });
      messing.name = 'Faltbuch_Podest_Messing';
      const leucht = new T.MeshStandardMaterial({
        color: farbe, emissive: farbe, emissiveIntensity: 0.85, roughness: 0.5, metalness: 0.0,
      });
      leucht.name = 'Faltbuch_Flagge_' + def.id;

      function mesh(name, geo, mat, x, y, z) {
        const m = new T.Mesh(geo, mat);
        m.name = name;
        m.position.set(x || 0, y || 0, z || 0);
        m.castShadow = true;
        m.receiveShadow = true;
        stand.add(m);
        return m;
      }

      // Podest: papierne Sockelplatte mit Teamfarbe als Oberkante.
      mesh('Podest_Sockel', new T.BoxGeometry(3, 0.22, 3), papier, 0, 0.11, 0);
      mesh('Podest_Platte', new T.BoxGeometry(3, 0.03, 3), leucht, 0, 0.235, 0);
      mesh('Podest_Messingfuge', new T.BoxGeometry(3.06, 0.02, 3.06), messing, 0, 0.2, 0);

      stand.position.set(def.x, FLOOR_Y, def.z);
      stand.rotation.y = def.yaw;
      stand.userData.update = function (t) {
        leucht.emissiveIntensity = 0.85 + 0.15 * Math.sin((t || 0) * 2 * Math.PI / 4.6);
      };
      root.add(stand);
      flagStands.push(stand);
      keepGroups.push(stand); // Leuchtsymbol pulsieren lassen → nicht backen

      // Kollision: begehbares Podest (0,25 m Stufe) + Rover-Blocker.
      solidBox(def.x, def.z, 1.5, 1.5, PODEST_TOP, { podest: true, team: def.id });
      obstacles.push({ x: def.x, z: def.z, r: 1.6, kind: 'podest' });

      // Teamlicht (dezent, markiert die Basis wie bei Pulsader/Nachtprobe).
      addPoint('Faltbuch_Basenlicht_' + def.id, west ? 0x7fa8e8 : 0xc08fe8, 10, 16,
        def.x + (west ? 2.8 : -2.8), 2.6, def.z);

      // CTF-Flaggenpunkt (Fuß des Podests = def.x, FLOOR_Y, def.z).
      flags.push({
        id: def.id,
        team: def.team,
        name: def.name,
        symbol: def.symbol,
        color: def.color,
        x: def.x,
        y: PODEST_TOP,   // Standfläche des Flaggenständers (Podest-Oberkante)
        z: def.z,
        footY: FLOOR_Y,  // Fuß des Flaggenpodests
        r: FLAG_RADIUS,
        yaw: def.yaw,
        podest: { x: def.x, z: def.z, hx: 1.5, hz: 1.5, top: PODEST_TOP },
      });
    }
    addFlagBase(FLAG_DEFS[0]);
    addFlagBase(FLAG_DEFS[1]);

    // Tischplatte unter dem aufgeschlagenen Buch (Kulisse, ohne Kollision):
    // gibt der Lobby- und Übersichtskamera einen warmen Grund statt Leere.
    const tableMat = new T.MeshStandardMaterial({ color: 0xc7ad8c, roughness: 1.0, metalness: 0.0 });
    tableMat.name = 'Faltbuch_Tisch';
    const table = new T.Mesh(new T.PlaneGeometry(320, 320), tableMat);
    table.name = 'Faltbuch08_Tisch';
    table.rotation.x = -Math.PI / 2;
    table.position.y = -0.02;
    table.receiveShadow = true;
    table.userData.noBake = true;
    root.add(table);

    scene.add(root);
    root.updateMatrixWorld(true);

    // Animierte / umschaltbare Gruppen vor dem Backen ausnehmen.
    for (let i = 0; i < keepGroups.length; i++) markNoBake(keepGroups[i]);

    // =========================================================================
    // 11 · Backen, Himmel/Dunst, Rückgabe
    // =========================================================================
    let baked = null;
    try {
      root.updateMatrixWorld(true);
      baked = bakeWorld(T, root);
    } catch (err) {
      baked = null;
      if (window.console) console.warn('[Faltbuch] Statisches Backen übersprungen:', err);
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

    // Helle Papierwelt mit weichem Dunst.
    try {
      scene.background = new T.Color(SKY_COLOR);
      scene.fog = new T.FogExp2(SKY_COLOR, FOG_DENSITY);
    } catch (_) { /* Hintergrund ist optional */ }

    // Rim-Light (warmes Elfenbein) für alle Standard-Materialien der Szene.
    if (window.GCAtmos) {
      try {
        window.GCAtmos.setRimColor(RIM.color, RIM.intensity, RIM.power, T);
        window.GCAtmos.applyRimToScene(scene);
        window.GCAtmos.autoAttach(scene, 2500);
      } catch (e) { console.warn('[Faltbuch] Rim fehlgeschlagen:', e); }
    }

    function heightAt(x, z) { return FLOOR_Y; } // ebene Seitenfläche; Terrasse/Rampen über solids

    function update(dt, elapsed) {
      const t = elapsed || 0;
      // Papierkarpfen schwebt und wiegt sich (userData.update erwartet Sekunden).
      if (koi.userData && typeof koi.userData.update === 'function') koi.userData.update(t);
      // Stehfächer schwingt leicht (userData.update erwartet Sekunden).
      if (fan.userData && typeof fan.userData.update === 'function') fan.userData.update(t);
      // Zonenlichter atmen sanft (unabhängig vom Ringzustand).
      falzLight.intensity = 12 + 1.4 * Math.sin(t * 1.3);
      terraceLight.intensity = 10 + 1.2 * Math.sin(t * 1.1 + 1.7);
      fanLight.intensity = 10 + 1.2 * Math.sin(t * 0.9 + 3.4);
      // CTF-Flaggenständer: Leuchtsymbol pulsiert sanft.
      for (let i = 0; i < flagStands.length; i++) {
        if (flagStands[i].userData && typeof flagStands[i].userData.update === 'function') {
          flagStands[i].userData.update(t);
        }
      }
      // Lesezeichenfahnen wehen.
      for (let i = 0; i < banners.length; i++) {
        const b = banners[i];
        if (b.userData && typeof b.userData.update === 'function') b.userData.update(t);
      }
      // Kranichmobil dreht sich langsam, die Kraniche wippen leicht.
      if (kranichMobil) {
        kranichMobil.rotation.y = t * 0.14;
        for (let i = 0; i < kranichMobil.children.length; i++) {
          const c = kranichMobil.children[i];
          if (c.userData && c.userData.dekoBaseY != null) {
            c.position.y = c.userData.dekoBaseY + Math.sin(t * 0.9 + c.userData.dekoPhase) * 0.07;
            c.rotation.z = Math.sin(t * 1.1 + c.userData.dekoPhase) * 0.06;
          }
        }
      }
      // Schwebende Papierschnipsel driften sanft.
      if (schnipsel) {
        const arr = schnipsel.geometry.attributes.position.array;
        const base = schnipsel.userData.base;
        const ph = schnipsel.userData.phase;
        for (let i = 0; i < ph.length; i++) {
          const a = ph[i];
          arr[i * 3] = base[i * 3] + Math.sin(t * 0.21 + a) * 0.9 + Math.sin(t * 0.07 + a * 2.0) * 0.5;
          arr[i * 3 + 1] = base[i * 3 + 1] + Math.sin(t * 0.33 + a * 1.7) * 0.45;
          arr[i * 3 + 2] = base[i * 3 + 2] + Math.cos(t * 0.17 + a) * 0.9;
        }
        schnipsel.geometry.attributes.position.needsUpdate = true;
      }
      // Ambientsound: alle ~11–17 s ein leiser, warmer Ton (Papierglöckchen / Takt).
      dekoSoundTimer -= dt || 0;
      if (dekoSoundTimer <= 0) {
        dekoSoundStep++;
        dekoSoundTimer = 11 + ((dekoSoundStep * 7) % 9) * 0.7;
        try {
          if (window.GC && window.GC.Sound && typeof window.GC.Sound.play === 'function' &&
              !(window.GC.Sound.isMuted && window.GC.Sound.isMuted())) {
            window.GC.Sound.play(dekoSoundStep % 2 === 0 ? 'bell' : 'takt', 0.05);
          }
        } catch (_) { /* Audio ist optional */ }
      }
    }

    const ctf = {
      enabled: true,
      mode: 'ctf',
      teams: ['marineblau', 'violett'],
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
      // CTF-Flaggenpunkte (Marineblau West, Violett Ost).
      flags: flags,
      flagPoints: flags,
      ctf: ctf,
      // Drei Kontrollzonen (Nord → Mitte → Süd): zonen = volle Beschreibung mit
      // Ring-Objekt, zonenPunkte = reine Daten, zonenRegeln = Regelwerk.
      zonen: zonen,
      zonenPunkte: zonenPunkte,
      zonenRegeln: ZONEN_REGELN,
      setZonenAktiv: setZonenAktiv,
      get aktivZone() { return zonen[aktivZoneIndex] || null; },
      // Karten-Kennung für Menü/Lobby (Level 8).
      id: MAP_ID,
      mapId: MAP_ID,
      name: LOBBY_ENTRY.subtitle,
      title: LOBBY_ENTRY.title,
      level: LEVEL,
      lobbyEntry: LOBBY_ENTRY,
    };
  }

  window.Faltbuch = {
    build: build,
    BOUNDS: BOUNDS,
    id: MAP_ID,
    MAP_ID: MAP_ID,
    LEVEL: LEVEL,
    title: LOBBY_ENTRY.title,
    name: LOBBY_ENTRY.subtitle,
    lobbyEntry: LOBBY_ENTRY,
    LOBBY_ENTRY: LOBBY_ENTRY,
    SPAWN_DEFS: SPAWN_DEFS,
    FLAG_DEFS: FLAG_DEFS,
    ZONEN_DEFS: ZONEN_DEFS,
    ZONEN_REGELN: ZONEN_REGELN,
    RIM: RIM,
  };

  // Rim-Ton dieser Seite auf warmes Elfenbein setzen, sobald sie als Faltbuch
  // lädt (?map=faltbuch). Analog zu pulsader.js/wolkenarchiv.js: faltbuch.js wird
  // immer geladen, daher hier die URL-Prüfung; die Szene kommt aus game.js
  // (window.MoonGame.scene) und wird kurz gepollt.
  (function () {
    if (!/([?&])map=faltbuch\b/i.test(location.search)) return;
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
