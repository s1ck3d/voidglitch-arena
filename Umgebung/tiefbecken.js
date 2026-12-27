// Tiefbecken – Level 9, Bojenstaffel, URL ?map=tiefbecken – Karten-Builder.
//
// Vertrag wie Umgebung/faltbuch.js / pulsader.js (window.Pulsader.build):
//   window.Tiefbecken.build(T, scene, assets) -> {
//     group, items, obstacles, solids, ladders, playerRadius, update,
//     heightAt, bounds, spawns,
//     marken, markenPunkte, setMarkeAktiv,
//     stationen, stationenPunkte, bojen, bojenPunkte, staffelRegeln,
//     id, mapId, name, title, level, lobbyEntry
//   }
//
// Die Spiel-Logik der Bojenstaffel (Reihenfolge der Wendemarken, Übergabe in
// bis zu 2 m, 5-s-Fallzeit, Punkte, Sieg nach 3 Punkten bzw. 7 Minuten) steckt
// NICHT in game.js. Der Builder liefert Wendemarken, Staffelstationen und
// Staffelbojen als Daten (…Punkte = reine Daten ohne THREE-Objekte,
// staffelRegeln = Regelwerk) und schaltet über setMarkeAktiv(index|id, aktiv)
// nur die Darstellung der Marke um (goldener Vollring = nächste Marke des
// Teams, matter Ring mit Abschnittsnummer = inaktiv). Punkte, Übergaben und
// Runden zählt der Builder nicht.
//
// Achsen: Konzept x → Spiel x, Konzept z → Spiel z, Konzept y → Spiel y.
// Nord = −z, Süd = +z, West = −x, Ost = +x. Hülle 112 × 80 m: x −56…+56,
// z −40…+40 (Vergrößerung ab Level 5: Grundfläche doppelt so groß wie im
// Konzept 56 × 40 m; alle Horizontalmaße ×2, Höhen unverändert). Laufwege,
// Deckung und Spawns sind um 180° punktsymmetrisch:
// (x, z, yaw) → (−x, −z, yaw + π). Die Nordpromenade trägt die Wendeuhr, die
// Südpromenade das Oberlicht – beide Landmarken sind kollisionsfrei, damit
// Nord- und Südpromenade sich nur optisch, nicht in der Laufgeometrie
// unterscheiden. Auch die versetzten Startblöcke (Deckung) und die
// Geländersegmente stehen als 180°-Paare.
//
// Die 14 Bausteine liegen in Models/js/tiefbecken/ und kommen über das klassische
// Bündel Umgebung/assets/tiefbecken-assets.bundle.js als window.TIEFBECKEN_ASSETS
// (Ursprung unten mittig, y = 0 = Modellstandfläche; Ausnahmen: Beckenfliese —
// Ursprung mittig an der Unterseite, Lauffläche y = 0,25; Bahnenstreifen,
// Wendemarke, Oberlicht, Staffelboje, Staffelstation — Ursprung unten bzw.
// mitte, alle kollisionsfrei; Beckenrampe — tiefes Ende +Z y = 0, hohes Ende
// −Z y = 1,2; Wendeuhr — Rückseite bündig bei z = −0,4, Zifferblatt nach +Z).
// Größere Varianten entstehen beim Platzieren auf den Klonen: Beckenrampe
// (Länge ×2 → 8 m, Steigung 1,2/8 = 0,15), Startblock, Spindwand, Umkleidebogen
// und Wendeuhr (Breite ×2), Oberlicht (x/z ×2 → 16 × 8 m). Kleine Module
// (Beckenfliesen, Promenadenblöcke, Hallenwände, Beckengeländer, Bahnenstreifen,
// Wendemarken, Staffelstationen, Staffelbojen) behalten ihr Maß.
//
// Texturen: Die Bausteine ohne eigene Textur bekommen in getProto eine
// gemeinsame Fliesenkorn-DataTexture (Tiefbecken_Fliesenkorn) auf alle nicht
// leuchtenden Standardmaterialien; fehlende oder zu grobe UVs werden per
// Box-Projektion ergänzt.
//
// Boden: 28 × 20 Bodenkacheln à 4 × 4 m (Oberkante y = 0,25 = FLOOR_Y).
// Promenadenblöcke (4 × 1,2 × 4) stehen auf y = 0,25 und bilden die umlaufende
// Promenade (Lauffläche PLATEAU_Y = 1,45) samt innerer Beckenwand.
//
// Layout (Konzept/Level9-Tiefbecken-Konzept.md, alle Horizontalmaße ×2):
//   Becken   x −32…+32, z −16…+16: 16 × 8 = 128 Beckenfliesen (Porzellanweiß,
//            die vier Kacheln um die Mitte mit Petrolsprenkeln), Boden y = 0,25.
//            Siebzehn schwarze Bahnenlinien (x = −30…+30 im 4-m-Raster, darunter
//            die Mittelbahn x = 0 durch die Beckenmarke) mit T-Endmarken an
//            beiden Beckenenden.
//   Promenade 432 Promenadenblöcke außerhalb des Beckens (Schachbrett rosé/
//            heller Terrazzo), Lauffläche y = 1,45. Je eine 8-m-Rampe (×2,
//            4 m breit) mittig an jeder Beckenseite (Nord 0,−12 yaw 0 · Süd
//            0,+12 yaw π · West −28,0 yaw +π/2 · Ost +28,0 yaw −π/2), die 8 m
//            in das Becken ragt (y 0,25 → 1,45). 88 Beckengeländer (2 m)
//            schließen die übrigen Beckenkanten; die vier Rampenanschlüsse
//            (|x| < 2 bzw. |z| < 2) bleiben offen. Einziger Ebenenwechsel sind
//            die vier Rampen.
//   Rand     96 Hallenwand-Module (4 × 6 × 0,6) lückenlos außen: 28 Nord +
//            28 Süd + 20 West + 20 Ost, Innenflächen auf den Kartengrenzen,
//            Standfläche auf der Promenade (y = 1,45).
//   Mitte    Wendemarke „Beckenboden“ bei (0, 0, y = 0,25) auf der Mittelbahn.
//            Zwei versetzte Doppelstartblöcke (×2: 4,8 × 0,95 × 1,2) außerhalb
//            des Rings: West/Nord (−16, −10) Bahnnummern 2/3, Ost/Süd (+16, +10)
//            Bahnnummern 6/7 – 180°-Paar mit niedriger Deckung.
//   Nord     Wendemarke „Uhrenpromenade“ bei (0, −26, y = 1,45). Wendeuhr
//            (×2 in der Breite: 8,4 × 4,5 × 0,8) bündig an der Hallenwand bei
//            (0, −39,6), kollisionsfrei, keine Matchzeit.
//   Süd      Wendemarke „Lichtpromenade“ bei (0, +26, y = 1,45), darüber das
//            Kassettenoberlicht (×2: 16 × 0,6 × 8) bei (0, 6,0, +26),
//            kollisionsfrei.
//   Seiten   Spindwände (×2 in der Breite: 20 × 2,8 × 0,9) bei x = ±38
//            (z −10…+10) schirmen die Spawn-Gruppen ab. Vier Spawn-Anker je
//            Team bei (|x|, z) = (44, ±4,4) und (48, ±4,4): West = Magenta
//            (Dreieck, Variante a), Ost = Limette (Quadrat, Variante b). An den
//            Enden der Spindwand führen zwei Ausgänge nach Norden bzw. Süden;
//            vier offene Umkleidebögen (×2 in der Breite: 9,2 × 3,4 × 0,7,
//            lichtes Maß 7,2 m) bei (|x| = 47,2, z = ±10,5) markieren sie.
//            Staffelstationen bei (−52, 0) und (+52, 0) hinter den Spindwänden,
//            abseits der Spawn-Anker; dort stehen die Bojen.
(function (window) {
  'use strict';

  const BOUNDS = { minX: -56, maxX: 56, minZ: -40, maxZ: 40 };
  const MAP_ID = 'tiefbecken';
  const LEVEL = 9;
  const PLAYER_RADIUS = 0.45;
  const FLOOR_Y = 0.25;    // Oberkante der Beckenfliesen (Beckenboden)
  const DECK_H = 1.2;      // Promenadenblock: 1,2 m hoch (Konzept)
  const PLATEAU_Y = FLOOR_Y + DECK_H; // 1,45 Promenade
  const WALL_H = 6;        // Hallenwand: 6 m hoch
  const WALL_D = 0.6;      // Hallenwand: 0,6 m tief, Innenfläche auf der Grenze
  const WALL_TOP = PLATEAU_Y + WALL_H; // 7,45
  const TILE = 4;
  const COLS = 28;         // 28 × 4 m = 112 m
  const ROWS = 20;         // 20 × 4 m = 80 m
  const POOL_HX = 32;      // Becken x −32…+32 (×2)
  const POOL_HZ = 16;      // Becken z −16…+16 (×2)
  const RAMP_LEN = 8;      // Rampenlänge ×2 (Konzept: 4-m-Rampen → 8 m)
  const RAMP_HALF_W = 2;   // 4 m breit → halbe Breite 2 m
  const RAMP_HALF_L = 4;   // 8 m lang → halbe Länge 4 m
  const RAMP_SLOPE = DECK_H / RAMP_LEN; // 0,15: 1,2 m über 8 m
  const RAIL_H = 1.25;     // Beckengeländer: 1,25 m hoch
  const MARK_R = 1.5;      // Wendemarke: Ringradius 1,5 m
  const MARK_LIFT = 0.022; // Ring über den 2 cm hohen Bahnenstreifen (kein Z-Flackern)
  const STATION_R = 1.2;   // Staffelstation: 2,4 m Durchmesser
  const STATION_H = 0.02;  // Staffelstation: 2 cm hoch
  const SCREEN_X = 38;     // Spindwand bei x = ±38
  const SCREEN_HW = 10;    // 20 m breit (×2, entlang z)
  const SCREEN_HD = 0.45;  // 0,9 m tief (entlang x)
  const SCREEN_H = 2.8;
  const ARCH_X = 47.2;     // Umkleidebogen mittig im Spawn-Gang (56 − 38,45 = 17,55 m → 47,225)
  const ARCH_Z = 10.5;     // 0,15 m hinter dem Ende der Spindwand (z = ±10; 10 + 0,15 + 0,35)
  const ARCH_HALF_W = 4.6; // 9,2 m außen (×2)
  const ARCH_PIER_W = 0.5; // 1,0 m breite Bogenpfeiler (×2; lichtes Maß 7,2 m)
  const ARCH_PIER_X = 4.1; // Pfeilermitte lokal (×2)
  const ARCH_H = 3.4;
  const ARCH_D = 0.7;
  const CLOCK_Z = -39.6;   // Wendeuhr: Rückseite bündig an der Hallenwand (z = −40,0)
  const SKYLIGHT_Y = 6.0;  // Oberlicht: Unterkante (kollisionsfrei, hoch über der Promenade)
  const MARK_Z = 26;       // Wendemarken Nord/Süd (×2)
  const START_BLOCK_X = 16; // Doppelstartblöcke: Bahnen 2/3 bei x = −16, Bahnen 6/7 bei x = +16
  const START_BLOCK_Z = 10;
  const START_BLOCK_H = 0.95;

  // Lobby-/Menü-Eintrag (Level 9, Bojenstaffel).
  const LOBBY_ENTRY = {
    id: MAP_ID,
    param: 'map=' + MAP_ID,
    level: LEVEL,
    title: 'Tiefbecken',
    subtitle: 'Stillgelegtes Art-déco-Hallenbad',
    mode: 'bojenstaffel',
    size: '112 × 80 m',
    spawns: 8,
    marken: 3,
  };

  // Teams: West trägt Magenta/Dreieck (Variante a), Ost Limette/Quadrat (b).
  const TEAM_DEFS = [
    { id: 'magenta', name: 'Magenta', symbol: 'dreieck', color: '#e32991', seite: 'west', station: { x: -52, z: 0 }, reihenfolge: ['nord', 'mitte', 'sued'] },
    { id: 'limette', name: 'Limette', symbol: 'quadrat', color: '#b6eb3e', seite: 'ost', station: { x: 52, z: 0 }, reihenfolge: ['sued', 'mitte', 'nord'] },
  ];

  // Drei Wendemarken (Abschnitt 1 → 2 → 3). y = Standfläche der Marke.
  const MARKEN_DEFS = [
    { id: 'nord', name: 'Uhrenpromenade', index: 0, section: 1, x: 0, y: PLATEAU_Y, z: -MARK_Z, r: MARK_R },
    { id: 'mitte', name: 'Beckenboden', index: 1, section: 2, x: 0, y: FLOOR_Y, z: 0, r: MARK_R },
    { id: 'sued', name: 'Lichtpromenade', index: 2, section: 3, x: 0, y: PLATEAU_Y, z: MARK_Z, r: MARK_R },
  ];

  // Staffelstationen hinter den Spindwänden, abseits der Spawn-Anker.
  const STATION_DEFS = [
    { id: 'west', team: 'magenta', variant: 'a', x: -52, y: PLATEAU_Y, z: 0, r: STATION_R },
    { id: 'ost', team: 'limette', variant: 'b', x: 52, y: PLATEAU_Y, z: 0, r: STATION_R },
  ];

  // Regelwerk der Bojenstaffel (nur Daten – die Durchsetzung fehlt in game.js).
  const STAFFEL_REGELN = {
    modus: 'bojenstaffel',
    teamGroesse: 4,
    markenRadius: MARK_R,
    stationRadius: STATION_R,
    uebergabeReichweite: 2.0, // Meter, ohne Wand dazwischen
    bojeFallzeit: 5,          // Sekunden, die die Boje nach Ausfall am Boden bleibt
    punkteZumSieg: 3,
    spielzeit: 420,           // 7 Minuten; danach gewinnt die höhere Punktzahl
    gleichstand: 'naechsteRunde',
    teams: TEAM_DEFS.map(function (t) {
      return {
        id: t.id, name: t.name, symbol: t.symbol, color: t.color, seite: t.seite,
        station: { x: t.station.x, z: t.station.z },
        reihenfolge: t.reihenfolge.slice(),
      };
    }),
  };

  // Kühle Porzellan-/Petrol-Welt mit roséfarbenem Terrazzo: heller Dunst,
  // perl-petrolfarbener Rim.
  const RIM = { color: 0xcfe9e4, intensity: 0.36, power: 3.1 };
  const SKY_COLOR = 0xd9e9e5;
  const FOG_DENSITY = 0.0078;

  // Spawnpunkte: je vier pro Team hinter der Spindwand (x = ±19). West
  // (Magenta, Dreieck) blickt nach Osten (+x, yaw +π/2), Ost nach Westen (−x, yaw −π/2).
  const SPAWN_DEFS = [
    { x: -44, z: -4.4, yaw: Math.PI / 2, team: 'magenta' },
    { x: -48, z: -4.4, yaw: Math.PI / 2, team: 'magenta' },
    { x: -44, z: 4.4, yaw: Math.PI / 2, team: 'magenta' },
    { x: -48, z: 4.4, yaw: Math.PI / 2, team: 'magenta' },
    { x: 44, z: -4.4, yaw: -Math.PI / 2, team: 'limette' },
    { x: 48, z: -4.4, yaw: -Math.PI / 2, team: 'limette' },
    { x: 44, z: 4.4, yaw: -Math.PI / 2, team: 'limette' },
    { x: 48, z: 4.4, yaw: -Math.PI / 2, team: 'limette' },
  ];

  // Siebzehn Bahnenlinien entlang z (x = −30…+30 im 4-m-Raster, ×2); die Linie
  // bei x = 0 ist die schwarze Mittelbahn durch die Beckenmarke (0, 0).
  const LANE_X = [-30, -26, -22, -18, -14, -10, -6, -2, 0, 2, 6, 10, 14, 18, 22, 26, 30];

  // ---------------------------------------------------------------------------
  // Textur-Nachholung für die Bausteine ohne eigene Textur
  // ---------------------------------------------------------------------------
  // Gemeinsame, nahtlos kachelnde Fliesenkorn-DataTexture (128 × 128, Grauwerte
  // 0,80…1,0): periodisches Wert-Rauschen in drei Oktaven plus feine helle und
  // dunkle Terrazzo-Späne. Sie wird als map auf alle nicht leuchtenden
  // MeshStandardMaterialien ohne eigene Textur gelegt (Leuchtflächen mit
  // emissive bleiben unangetastet). Fehlende oder zu grobe UVs werden durch
  // eine Box-Projektion in Metern ersetzt (eine Kachel ≈ 1,4 m), damit das
  // Korn auf allen Bausteinen gleich groß ist.
  const FLIESEN_TEXTURE_NAME = 'Tiefbecken_Fliesenkorn';
  const FLIESEN_UV_SCALE = 0.7;
  let fliesenTextureCache = null;

  function makeFliesenTexture(T) {
    if (fliesenTextureCache) return fliesenTextureCache;
    const N = 128;
    const data = new Uint8Array(N * N * 4);
    function hash(ix, iz) {
      const s = Math.sin(ix * 127.1 + iz * 311.7 + 0.71) * 43758.5453;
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
        let val = 0.87 + 0.13 * n;
        const chip = hash(Math.floor(u * 48), Math.floor(v * 48));
        if (chip > 0.94) val *= 0.82;
        else if (chip < 0.05) val = Math.min(1, val * 1.06);
        const c = Math.max(0, Math.min(255, Math.round(val * 255)));
        const i = (z * N + x) * 4;
        data[i] = c; data[i + 1] = c; data[i + 2] = c; data[i + 3] = 255;
      }
    }
    const tex = new T.DataTexture(data, N, N, T.RGBAFormat);
    tex.name = FLIESEN_TEXTURE_NAME;
    tex.wrapS = T.RepeatWrapping;
    tex.wrapT = T.RepeatWrapping;
    tex.magFilter = T.LinearFilter;
    tex.minFilter = T.LinearMipmapLinearFilter;
    tex.generateMipmaps = true;
    if (T.SRGBColorSpace && 'colorSpace' in tex) tex.colorSpace = T.SRGBColorSpace;
    tex.needsUpdate = true;
    fliesenTextureCache = tex;
    return tex;
  }

  // Box-Projektion in Metern (ersetzt vorhandene UVs, idempotent je Geometrie).
  function applyFliesenUV(T, geo) {
    if (!geo || geo.userData.tiefbeckenFliesenUv) return;
    const pos = geo.attributes.position, nor = geo.attributes.normal;
    if (!pos || !nor) return;
    const uv = new Float32Array(pos.count * 2);
    for (let i = 0; i < pos.count; i++) {
      const nx = Math.abs(nor.getX(i)), ny = Math.abs(nor.getY(i)), nz = Math.abs(nor.getZ(i));
      let u, v;
      if (ny >= nx && ny >= nz) { u = pos.getX(i); v = pos.getZ(i); }        // oben/unten
      else if (nx >= nz) { u = pos.getZ(i); v = pos.getY(i); }               // +X/−X
      else { u = pos.getX(i); v = pos.getY(i); }                             // +Z/−Z
      uv[i * 2] = u * FLIESEN_UV_SCALE;
      uv[i * 2 + 1] = v * FLIESEN_UV_SCALE;
    }
    geo.setAttribute('uv', new T.BufferAttribute(uv, 2));
    geo.userData.tiefbeckenFliesenUv = true;
  }

  // Legt die Fliesenkorn-Textur auf alle passenden Materialien eines Prototyps.
  function applyProtoTextures(T, proto) {
    if (!proto || !proto.traverse) return 0;
    const tex = makeFliesenTexture(T);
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
        m.userData.fliesenTexture = FLIESEN_TEXTURE_NAME;
        m.needsUpdate = true;
        added++;
        touched = true;
      }
      if (touched) applyFliesenUV(T, o.geometry);
    });
    return added;
  }

  // ---------------------------------------------------------------------------
  // Statisches Backen (Draw-Call-Reduktion, Bauart wie faltbuch.js/pulsader.js)
  // ---------------------------------------------------------------------------
  // Der Builder klont je Variante EINEN Prototyp (Klone teilen Geometrie,
  // Materialien und Texturen) und verschmilzt danach alle statischen Meshes je
  // Material (+ Attribut-/Schatten-Signatur) zu einem Mesh. Nicht gebacken
  // werden Meshes mit userData.noBake – die Builder markiert vorher den ganzen
  // Teilbaum der keepGroups (Wendemarken, Staffelstationen, Staffelbojen,
  // Lichthalter). Die umschaltbaren Ringe und die Bojen bleiben dort als
  // Originale mit ihren userData-Funktionen (setSectionNumber) stehen. Meshes
  // mit negativem Matrix-Determinanten bekommen beim Lesen eine umgekehrte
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
    merged.name = 'Tiefbecken09_Gebaeude';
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
      mesh.name = 'Tiefbecken_' + (b.material.name || 'Material');
      mesh.castShadow = !!b.cast;
      mesh.receiveShadow = !!b.recv;
      mesh.renderOrder = b.order;
      merged.add(mesh);
    });
    return merged;
  }

  // Ganzen Teilbaum vor dem Backen ausnehmen (Marken, Stationen, Bojen, Licht).
  function markNoBake(obj) {
    obj.traverse(function (o) { o.userData.noBake = true; });
  }

  // Kühle Porzellan-Hallenstimmung mit mehr Kontrast: die Standardlichter der
  // Szene (Hemisphäre, Sonne, Fill) setzen, bevor die eigenen Lichter dazukommen.
  // Gegenüber der überbelichteten Vorfassung: weniger Umgebungslicht mit
  // wärmerem Bodenton, wärmere Sonne für klare Schattenkanten, schwächerer
  // kühler Fill – Petrol, Rosé und Terrazzo treten dadurch deutlicher hervor.
  function tuneLights(scene) {
    scene.traverse(function (o) {
      if (o.isHemisphereLight) {
        o.color.setHex(0xd7ebee);
        o.groundColor.setHex(0x8f7876);
        o.intensity = 0.82;
      } else if (o.isDirectionalLight) {
        if (o.castShadow) { o.color.setHex(0xfff2dc); o.intensity = 1.78; }
        else { o.color.setHex(0x9fc9d6); o.intensity = 0.36; }
      }
    });
  }

  // ---------------------------------------------------------------------------
  // Karten-Builder
  // ---------------------------------------------------------------------------
  function build(T, scene, A) {
    if (!T || !scene) throw new Error('Tiefbecken.build: THREE und scene werden benötigt.');
    if (!A || !A.beckenfliese || !A.promenadenblock) {
      throw new Error('Tiefbecken.build: window.TIEFBECKEN_ASSETS fehlt (tiefbecken-assets.bundle.js noch nicht geladen?).');
    }

    // Vor dem Einfügen der eigenen Lichter: Grundstimmung der Szene setzen.
    try { tuneLights(scene); } catch (_) { /* Lichtstimmung ist optional */ }

    const root = new T.Group();
    root.name = 'Tiefbecken09_Welt';

    const solids = [];     // Bewegung/Schüsse: shape box/ramp (yaw, top, far)
    const obstacles = [];  // Fahrzeug-/Rover-Kollision: { x, z, r, kind }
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

    // --- Platzieren: ein Prototyp je (Baustein, Variante), Klone teilen Materialien
    function getProto(kind, factory, variant) {
      const key = kind + '|' + (variant == null ? '' : variant);
      let proto = protoCache.get(key);
      if (!proto) {
        if (typeof factory !== 'function') throw new Error('Tiefbecken.build: Asset fehlt: ' + kind);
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
    // 1 · Unterbau: 28 × 20 Kacheln à 4 m → 112 × 80 m
    //     128 Beckenfliesen + 432 Promenadenblöcke
    // =========================================================================
    // Becken x −32…+32, z −16…+16 (Kachelmitten |tx| ≤ 30, |tz| ≤ 14): Fliesen
    // (Oberkante y = 0,25); die vier Kacheln um die Mitte tragen Petrolsprenkel
    // (Variante b). Alle übrigen Kacheln tragen einen 1,2 m hohen massiven
    // Promenadenblock (Lauffläche y = 1,45, Schachbrett rosé/hell).
    for (let i = 0; i < COLS; i++) {
      for (let j = 0; j < ROWS; j++) {
        const tx = BOUNDS.minX + TILE / 2 + i * TILE;
        const tz = BOUNDS.minZ + TILE / 2 + j * TILE;
        const inPool = Math.abs(tx) < POOL_HX && Math.abs(tz) < POOL_HZ;
        if (inPool) {
          const speckled = Math.abs(tx) === 2 && Math.abs(tz) === 2;
          place(A.beckenfliese, 'beckenfliese', tx, tz, 0, { y: 0, variant: speckled ? 'b' : 'a' });
        } else {
          const variant = (i + j) % 2 === 0 ? 'a' : 'b';
          place(A.promenadenblock, 'promenadenblock', tx, tz, 0, { y: FLOOR_Y, variant: variant });
          solidBox(tx, tz, 2, 2, PLATEAU_Y, { deck: true });
          obstacleBox(tx, tz, 0, 2, 2, 'deck');
        }
      }
    }

    // =========================================================================
    // 2 · Hallenwände: 96 Module à 4 × 6 × 0,6 m lückenlos außen
    // =========================================================================
    // Innenfläche liegt auf +z (lokal) und damit auf der Kartengrenze:
    // Nord yaw 0 bei z = −40,3 · Süd π bei z = +40,3 · West +π/2 bei x = −56,3 ·
    // Ost −π/2 bei x = +56,3. Standfläche ist die Promenade (y = 1,45).
    const EDGE_OFF = WALL_D / 2;
    for (let i = 0; i < COLS; i++) {
      const cx = BOUNDS.minX + 2 + i * 4;
      place(A.hallenwand, 'hallenwand', cx, BOUNDS.minZ - EDGE_OFF, 0, { y: PLATEAU_Y, variant: i % 2 === 0 ? 'a' : 'b' });
      solidBox(cx, BOUNDS.minZ - EDGE_OFF, 2, EDGE_OFF, WALL_TOP, { yaw: 0, wall: true, walk: false, outerWall: true });
      place(A.hallenwand, 'hallenwand', cx, BOUNDS.maxZ + EDGE_OFF, Math.PI, { y: PLATEAU_Y, variant: i % 2 === 0 ? 'b' : 'a' });
      solidBox(cx, BOUNDS.maxZ + EDGE_OFF, 2, EDGE_OFF, WALL_TOP, { yaw: Math.PI, wall: true, walk: false, outerWall: true });
    }
    for (let j = 0; j < ROWS; j++) {
      const cz = BOUNDS.minZ + 2 + j * 4;
      place(A.hallenwand, 'hallenwand', BOUNDS.minX - EDGE_OFF, cz, Math.PI / 2, { y: PLATEAU_Y, variant: j % 2 === 0 ? 'a' : 'b' });
      solidBox(BOUNDS.minX - EDGE_OFF, cz, 2, EDGE_OFF, WALL_TOP, { yaw: Math.PI / 2, wall: true, walk: false, outerWall: true });
      place(A.hallenwand, 'hallenwand', BOUNDS.maxX + EDGE_OFF, cz, -Math.PI / 2, { y: PLATEAU_Y, variant: j % 2 === 0 ? 'b' : 'a' });
      solidBox(BOUNDS.maxX + EDGE_OFF, cz, 2, EDGE_OFF, WALL_TOP, { yaw: -Math.PI / 2, wall: true, walk: false, outerWall: true });
    }

    // =========================================================================
    // 3 · Beckenrampen (4, ×2 lang) und Beckengeländer (88, 2-m-Module)
    // =========================================================================
    // Je eine 8-m-Rampe (Länge ×2, 4 m breit) mittig an jeder Beckenseite, ragt
    // 8 m in das Becken: Modell tiefes Ende lokal +Z (y = 0), hohes Ende lokal
    // −Z (y = 1,2), Standfläche y = 0,25 → Lauffläche 0,25 … 1,45, Steigung 0,15.
    //   Nord (0, −12, yaw 0):     hoch bei z = −16, tief bei z = −8
    //   Süd  (0, +12, yaw π):     hoch bei z = +16, tief bei z = +8
    //   West (−28, 0, yaw +π/2):  hoch bei x = −32, tief bei x = −24
    //   Ost  (+28, 0, yaw −π/2):  hoch bei x = +32, tief bei x = +24
    // Solid: Höhe = y0 + slopeZ · lz (lokal), lz = +4 tief, −4 hoch.
    const RAMPS = [
      { x: 0, z: -(POOL_HZ - RAMP_HALF_L), yaw: 0, variant: 'a' },
      { x: 0, z: POOL_HZ - RAMP_HALF_L, yaw: Math.PI, variant: 'b' },
      { x: -(POOL_HX - RAMP_HALF_L), z: 0, yaw: Math.PI / 2, variant: 'b' },
      { x: POOL_HX - RAMP_HALF_L, z: 0, yaw: -Math.PI / 2, variant: 'a' },
    ];
    for (const r of RAMPS) {
      const ramp = place(A.beckenrampe, 'beckenrampe', r.x, r.z, r.yaw, { y: FLOOR_Y, variant: r.variant });
      ramp.scale.set(1, 1, 2);
      solidRamp(r.x, r.z, FLOOR_Y + DECK_H / 2, r.yaw, 0, -RAMP_SLOPE, RAMP_HALF_W, RAMP_HALF_L, { ramp: true, poolRamp: true });
      obstacleBox(r.x, r.z, r.yaw, RAMP_HALF_W, RAMP_HALF_L, 'pool-ramp');
    }

    // Beckengeländer (2 × 1,25 × 0,18 m, Module unverändert) auf der
    // Promenadenkante (y = 1,45) als Absturzschutz; die vier
    // Rampenanschlüsse bleiben offen:
    //   Nordkante z = −16: 15 Segmente je Seite bei x = ±3, ±5, …, ±31 (Lücke x −2…+2)
    //   Südkante  z = +16: Spiegel dazu (yaw π)
    //   Westkante x = −32: 7 Segmente bei z = ±3, ±5, …, ±15 (Lücke z −2…+2)
    //   Ostkante  x = +32: Spiegel dazu (yaw −π/2)
    // Varianten wechseln a/b entlang jeder Kante (petrol/elfenbein).
    const RAILS = [];
    for (let k = 0; k < 15; k++) {
      const rx = 3 + k * 2;
      const rv = k % 2 === 0 ? 'a' : 'b';
      RAILS.push([rx, -POOL_HZ, 0, rv], [-rx, -POOL_HZ, 0, rv === 'a' ? 'b' : 'a']);
      RAILS.push([rx, POOL_HZ, Math.PI, rv], [-rx, POOL_HZ, Math.PI, rv === 'a' ? 'b' : 'a']);
    }
    for (let k = 0; k < 7; k++) {
      const rz = 3 + k * 2;
      const rv = k % 2 === 0 ? 'b' : 'a';
      RAILS.push([-POOL_HX, rz, Math.PI / 2, rv], [-POOL_HX, -rz, Math.PI / 2, rv === 'a' ? 'b' : 'a']);
      RAILS.push([POOL_HX, rz, -Math.PI / 2, rv], [POOL_HX, -rz, -Math.PI / 2, rv === 'a' ? 'b' : 'a']);
    }
    for (const [rx, rz, ryaw, rv] of RAILS) {
      place(A.beckengelaender, 'beckengelaender', rx, rz, ryaw, { y: PLATEAU_Y, variant: rv });
      solidBox(rx, rz, 1.0, 0.09, PLATEAU_Y + RAIL_H, { yaw: ryaw, railing: true, wall: true, walk: false });
      obstacleBox(rx, rz, ryaw, 1.0, 0.09, 'railing');
    }

    // =========================================================================
    // 4 · Beckenboden: Bahnenstreifen (136, kollisionsfrei) und Startblöcke (2)
    // =========================================================================
    // Siebzehn Linien entlang z (LANE_X), je acht 4-m-Streifen in den
    // Kachelreihen z = −14 / −10 / −6 / −2 / +2 / +6 / +10 / +14. Die beiden
    // Endstreifen tragen die T-förmige Endmarke (Variante b) an der jeweiligen
    // Beckenkante (z = ±15,95); die Mittelbahn x = 0 verläuft durch die
    // Beckenmarke (0, 0).
    for (const lx of LANE_X) {
      place(A.bahnenstreifen, 'bahnenstreifen', lx, -14, Math.PI / 2, { y: FLOOR_Y, variant: 'b' });
      for (const lz of [-10, -6, -2, 2, 6, 10]) {
        place(A.bahnenstreifen, 'bahnenstreifen', lx, lz, Math.PI / 2, { y: FLOOR_Y, variant: 'a' });
      }
      place(A.bahnenstreifen, 'bahnenstreifen', lx, 14, -Math.PI / 2, { y: FLOOR_Y, variant: 'b' });
    }

    // Zwei versetzte Doppelstartblöcke als größere Varianten (Breite ×2 →
    // 4,8 × 0,95 × 1,2 m) als niedrige Deckung außerhalb des Markierungsrings
    // (r = 1,5 um (0, 0)): West/Nord (−16, −10, yaw 0, Variante a = Bahnnummern
    // 2 und 3) und als 180°-Partner Ost/Süd (+16, +10, yaw π, Variante b =
    // Bahnnummern 6 und 7).
    const START_BLOCKS = [
      { x: -START_BLOCK_X, z: -START_BLOCK_Z, yaw: 0, variant: 'a' },
      { x: START_BLOCK_X, z: START_BLOCK_Z, yaw: Math.PI, variant: 'b' },
    ];
    for (const sb of START_BLOCKS) {
      const block = place(A.startblock, 'startblock', sb.x, sb.z, sb.yaw, { y: FLOOR_Y, variant: sb.variant });
      block.scale.set(2, 1, 1);
      solidBox(sb.x, sb.z, 2.4, 0.6, FLOOR_Y + START_BLOCK_H, { yaw: sb.yaw, cover: true, lowCover: true, startBlock: true });
      obstacleBox(sb.x, sb.z, sb.yaw, 2.4, 0.6, 'start-block');
    }

    // =========================================================================
    // 5 · Spawns: Spindwände bei x = ±38, Umkleidebögen an den Ausgängen
    // =========================================================================
    // Spindwand als größere Variante (Breite ×2 → 20 × 2,8 × 0,9 m) senkrecht
    // zur Angriffsrichtung bei x = ±38, z −10…+10 (Breite entlang z, 0,9 m tief
    // in x). West = Variante a (Magenta, Dreieck), Ost = Variante b (Limette,
    // Quadrat). Ausgänge an beiden Enden: um z = ∓10 herum nach Norden bzw.
    // Süden in den Spawn-Gang (x 38,45…56).
    for (const side of [-1, 1]) {
      const sx = side * SCREEN_X;
      const variant = side < 0 ? 'a' : 'b';
      const yaw = side < 0 ? Math.PI / 2 : -Math.PI / 2;
      const screen = place(A.spindwand, 'spindwand', sx, 0, yaw, { y: PLATEAU_Y, variant: variant });
      screen.scale.set(2, 1, 1);
      solidBox(sx, 0, SCREEN_HD, SCREEN_HW, PLATEAU_Y + SCREEN_H, { wall: true, walk: false, spawnScreen: true });
      obstacleBox(sx, 0, 0, SCREEN_HD, SCREEN_HW, 'spawn-screen');
    }

    // Vier offene Umkleidebögen als größere Varianten (Breite ×2 → 9,2 × 3,4 ×
    // 0,7 m, lichtes Maß 7,2 m) markieren die Ausgänge: mittig im Spawn-Gang
    // (|x| = 47,2) knapp hinter dem Ende der Spindwand (|z| = 10,5). Nur die
    // beiden Bogenpfeiler (1,0 × 0,7 m) blockieren; die Öffnung (|x_lokal| <
    // 3,6 → 6,3 m für den Spielerradius) bleibt frei.
    // 180°-Paare: West-Nord ↔ Ost-Süd, West-Süd ↔ Ost-Nord.
    const ARCHES = [
      { x: -ARCH_X, z: -ARCH_Z, yaw: 0, variant: 'a' },
      { x: ARCH_X, z: ARCH_Z, yaw: Math.PI, variant: 'b' },
      { x: -ARCH_X, z: ARCH_Z, yaw: Math.PI, variant: 'a' },
      { x: ARCH_X, z: -ARCH_Z, yaw: 0, variant: 'b' },
    ];
    for (const ar of ARCHES) {
      const arch = place(A.umkleidebogen, 'umkleidebogen', ar.x, ar.z, ar.yaw, { y: PLATEAU_Y, variant: ar.variant });
      arch.scale.set(2, 1, 1);
      for (const s of [-1, 1]) {
        const p = localToWorldXZ(ar.x, ar.z, ar.yaw, s * ARCH_PIER_X, 0);
        solidBox(p[0], p[1], ARCH_PIER_W, ARCH_D / 2, PLATEAU_Y + ARCH_H, { yaw: ar.yaw, wall: true, walk: false, archPier: true });
        obstacles.push({ x: p[0], z: p[1], r: 0.75, kind: 'arch' });
      }
    }

    // =========================================================================
    // 5b · Set-Dressing (kollisionsfrei, 180°-punktsymmetrisch, Wege bleiben frei)
    // =========================================================================
    // Neue Deko-Assets aus tiefbecken-assets.bundle.js: Springbrunnen als
    // Blickfänge auf den Promenaden, Kabinen, Anschlagtafeln, Wandreliefs und
    // Trinkbrunnen an den Hallenwänden, Topfpalmen an Rampen/Uhr/Spindwänden,
    // Liegestühle mit Sonnenschirmen, Wäschewagen, Rettungsringe, Terrazzo-
    // Mosaiksterne (InstancedMesh), Brunnensprühen + Hallenstaub (Points) und
    // ein kühler Verlaufshimmel. Keine neuen Solids, Obstacles oder Lichter.
    function dekoSwap(v) { return v === 'a' ? 'b' : 'a'; }
    // Eintrag [x, z, yaw, variant, optionalY]; Partner ist die 180°-Drehung
    // (−x, −z, yaw + π, Variante getauscht).
    function dekoRot(list, factory, kind, opts) {
      if (typeof factory !== 'function') return;
      for (let i = 0; i < list.length; i++) {
        const e = list[i];
        const baseY = e[4] != null ? e[4] : (opts && opts.y != null ? opts.y : PLATEAU_Y);
        const mv = opts && opts.sameVariant ? e[3] : dekoSwap(e[3]);
        place(factory, kind, e[0], e[1], e[2], { y: baseY, variant: e[3] });
        place(factory, kind, -e[0], -e[1], e[2] + Math.PI, { y: baseY, variant: mv });
      }
    }
    function dekoRng(seed) {
      let s = seed >>> 0;
      return function () { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
    }

    // Springbrunnen auf den vier Promenadenplätzen (je 3,2 m hoch, achteckig).
    const DEKO_FOUNTAINS = [
      [20, 34, 0.0, 'a'], [-20, 34, 0.2, 'b'],
      [47.5, 30.5, 0.4, 'b'], [-47.5, 30.5, -0.3, 'a'],
    ];
    dekoRot(DEKO_FOUNTAINS, A.springbrunnen, 'springbrunnen');

    // Kabinenreihen an der Nordwand (Rücken bündig an z = −40); Partner an der Südwand.
    const DEKO_CABINS = [
      [9.2, -39.48, 0, 'a'], [11.5, -39.48, 0, 'b'], [13.8, -39.48, 0, 'a'], [16.1, -39.48, 0, 'b'],
      [-9.2, -39.48, 0, 'b'], [-11.5, -39.48, 0, 'a'], [-13.8, -39.48, 0, 'b'], [-16.1, -39.48, 0, 'a'],
      [28.2, -39.48, 0, 'b'], [30.5, -39.48, 0, 'a'], [32.8, -39.48, 0, 'b'],
      [-28.2, -39.48, 0, 'a'], [-30.5, -39.48, 0, 'b'], [-32.8, -39.48, 0, 'a'],
    ];
    dekoRot(DEKO_CABINS, A.kabine, 'kabine');

    // Anschlagtafeln an der Nordwand (Mitte y = 3,4).
    const DEKO_BOARDS = [
      [22.0, -39.93, 0, 'a', PLATEAU_Y + 1.95], [-22.0, -39.93, 0, 'b', PLATEAU_Y + 1.95],
    ];
    dekoRot(DEKO_BOARDS, A.anschlagtafel, 'anschlagtafel');

    // Wandreliefs hoch an Nord-, West- und Ostwand (Mitte y = 6,0).
    const DEKO_RELIEFS = [
      [39.6, -39.88, 0, 'a', PLATEAU_Y + 4.55], [-39.6, -39.88, 0, 'b', PLATEAU_Y + 4.55],
      [-55.88, 0, Math.PI / 2, 'a', PLATEAU_Y + 4.55],
      [-55.88, -28, Math.PI / 2, 'b', PLATEAU_Y + 4.55], [-55.88, 28, Math.PI / 2, 'a', PLATEAU_Y + 4.55],
    ];
    dekoRot(DEKO_RELIEFS, A.wandrelief, 'wandrelief');

    // Trinkbrunnen an Nordwand und West-/Ostwand (eine Variante, spart Material).
    const DEKO_TAPS = [
      [6.4, -39.86, 0, 'a', PLATEAU_Y], [-6.4, -39.86, 0, 'a', PLATEAU_Y],
      [18.8, -39.86, 0, 'a', PLATEAU_Y], [-18.8, -39.86, 0, 'a', PLATEAU_Y],
      [-55.86, 17.2, Math.PI / 2, 'a', PLATEAU_Y], [-55.86, -17.2, Math.PI / 2, 'a', PLATEAU_Y],
    ];
    dekoRot(DEKO_TAPS, A.trinkbrunnen, 'trinkbrunnen', { sameVariant: true });

    // Topfpalmen: Uhr, Rampenköpfe, Spindwand-Enden, Bogengänge, Brunnen.
    const DEKO_PALMS = [
      [7.0, -36.6, 0, 'a'], [-7.0, -36.6, 0.3, 'b'],
      [4.2, -17.3, 0.2, 'b'], [-4.2, -17.3, -0.2, 'a'],
      [-33.4, 4.2, Math.PI / 2, 'a'], [-33.4, -4.2, Math.PI / 2, 'b'],
      [40.8, -12.6, 0, 'b'], [-40.8, -12.6, 0, 'b'],
      [23.8, 35.8, 0.2, 'a'], [-23.8, 35.8, -0.2, 'b'],
    ];
    dekoRot(DEKO_PALMS, A.topfpalme, 'topfpalme');

    // Sonnenschirme und Liegestühle als Promenaden-Liegen (Blick zum Becken).
    const DEKO_PARASOLS = [
      [12.4, 25.2, 0.1, 'a'], [15.4, 25.6, 0.5, 'b'], [-12.4, 25.2, -0.1, 'b'], [-15.4, 25.6, -0.5, 'a'],
      [16.4, 37.8, 0.2, 'a'], [-16.4, 37.8, -0.2, 'b'],
      [40.4, 21.6, 0.4, 'a'], [-40.4, 21.6, -0.4, 'b'],
    ];
    dekoRot(DEKO_PARASOLS, A.sonnenschirm, 'sonnenschirm');
    const DEKO_CHAIRS = [
      [11.4, 23.2, 0.08, 'a'], [13.6, 23.4, -0.10, 'b'], [15.0, 23.6, 0.05, 'a'], [17.0, 23.8, -0.14, 'b'],
      [-11.4, 23.2, -0.08, 'b'], [-13.6, 23.4, 0.10, 'a'], [-15.0, 23.6, -0.05, 'b'], [-17.0, 23.8, 0.14, 'a'],
      [15.4, 36.0, 0.16, 'b'], [17.4, 36.6, -0.12, 'a'], [-15.4, 36.0, -0.16, 'a'], [-17.4, 36.6, 0.12, 'b'],
      [39.4, 21.0, 0.5, 'a'], [41.4, 22.6, 0.2, 'b'], [-39.4, 21.0, -0.5, 'b'], [-41.4, 22.6, -0.2, 'a'],
    ];
    dekoRot(DEKO_CHAIRS, A.liegestuhl, 'liegestuhl');

    // Wäschewagen an Spindwand-Enden, Beckenecken und Rampe.
    const DEKO_CARTS = [
      [36.4, 12.2, 0.4, 'a'], [-36.4, 12.2, -0.4, 'b'],
      [30.6, 18.4, -0.3, 'b'], [-30.6, 18.4, 0.3, 'a'],
      [6.6, -18.6, 2.7, 'b'], [-6.6, -18.6, -2.7, 'a'],
    ];
    dekoRot(DEKO_CARTS, A.waeschewagen, 'waeschewagen');

    // Rettungsringe an den Hallenwänden (Mitte y = 3,0; eine Variante).
    const DEKO_RINGS = [
      [45.2, -39.93, 0, 'a', PLATEAU_Y + 1.55], [-45.2, -39.93, 0, 'a', PLATEAU_Y + 1.55],
      [-55.93, 36.2, Math.PI / 2, 'a', PLATEAU_Y + 1.55], [-55.93, -36.2, Math.PI / 2, 'a', PLATEAU_Y + 1.55],
    ];
    dekoRot(DEKO_RINGS, A.schwimmring, 'schwimmring', { sameVariant: true });

    // --- Dynamische / instanziierte Deko: eigene Gruppe bleibt ungebacken ---------
    const deko = new T.Group();
    deko.name = 'Tiefbecken09_Deko';
    root.add(deko);
    keepGroups.push(deko);

    // Mosaiksterne als InstancedMesh auf der Promenade (y = 1,458).
    let sternInst = null;
    if (typeof A.mosaikstern === 'function' && T.InstancedMesh) {
      const rand = dekoRng(0x5712);
      const spots = [];
      function starPair(x, z, rot, sc, tint) {
        spots.push([x, z, rot, sc, tint]);
        spots.push([-x, -z, rot + Math.PI, sc, tint]);
      }
      // Ringe um die Springbrunnen (6 Sterne je Brunnen, Radius 3,0 m)
      for (let i = 0; i < DEKO_FOUNTAINS.length; i++) {
        const f = DEKO_FOUNTAINS[i];
        for (let k = 0; k < 6; k++) {
          const a = (k / 6) * Math.PI * 2 + 0.4;
          const sx = f[0] + Math.cos(a) * 3.0, sz = f[1] + Math.sin(a) * 3.0;
          if (Math.abs(sx) > 55 || Math.abs(sz) > 39) continue;
          starPair(sx, sz, rand() * Math.PI, 0.9 + rand() * 0.25, Math.floor(rand() * 3));
        }
      }
      // Reihe entlang der Beckenkante
      const EDGE_STARS = [[8, 17.7], [24, 17.7], [8, -17.7], [24, -17.7]];
      for (let i = 0; i < EDGE_STARS.length; i++) starPair(EDGE_STARS[i][0], EDGE_STARS[i][1], rand() * 0.4, 0.95, i % 3);
      // Eingänge der Kabinenreihen
      const CABIN_STARS = [
        [10.4, -38.0], [12.7, -38.0], [15.0, -38.0], [-10.4, -38.0], [-12.7, -38.0], [-15.0, -38.0],
        [29.4, -38.0], [31.7, -38.0], [-29.4, -38.0], [-31.7, -38.0],
      ];
      for (let i = 0; i < CABIN_STARS.length; i++) starPair(CABIN_STARS[i][0], CABIN_STARS[i][1], rand() * 0.5, 0.9, i % 3);
      // Rampenmünder
      starPair(0.0, 17.7, 0.2, 1.0, 0);
      starPair(2.6, -18.0, 0.7, 0.85, 1);
      const sm = A.mosaikstern('a');
      const sMat = sm.material;
      sMat.name = sMat.name || 'Tiefbecken_Mosaikstern';
      sternInst = new T.InstancedMesh(sm.geometry, sMat, spots.length);
      sternInst.name = 'Tiefbecken09_Mosaiksterne';
      const dummy = new T.Object3D();
      const tint = new T.Color();
      const TINTS = [[1.0, 1.0, 1.0], [0.93, 0.96, 0.99], [1.02, 0.94, 0.94]];
      for (let i = 0; i < spots.length; i++) {
        const s = spots[i];
        dummy.position.set(s[0], PLATEAU_Y + 0.008, s[1]);
        dummy.rotation.set(0, s[2], 0);
        dummy.scale.set(s[3], 1, s[3]);
        dummy.updateMatrix();
        sternInst.setMatrixAt(i, dummy.matrix);
        const tc = TINTS[s[4] % TINTS.length];
        tint.setRGB(tc[0], tc[1], tc[2]);
        sternInst.setColorAt(i, tint);
      }
      sternInst.instanceMatrix.needsUpdate = true;
      if (sternInst.instanceColor) sternInst.instanceColor.needsUpdate = true;
      sternInst.castShadow = false;
      sternInst.receiveShadow = true;
      sternInst.frustumCulled = false;
      sternInst.userData.noBake = true;
      deko.add(sternInst);
    }

    // Sprühglitzer über den Brunnen + schwebender Hallenstaub (ein Points-Effekt).
    let sprueh = null;
    try {
      const SPRAY_PER = 6;
      const nSpray = DEKO_FOUNTAINS.length * 2 * SPRAY_PER; // mit 180°-Partnern
      const nDust = 34;
      const N = nSpray + nDust;
      const rnd = dekoRng(0x7A1D);
      const pPos = new Float32Array(N * 3);
      const pBase = new Float32Array(N * 3);
      const pPhase = new Float32Array(N);
      const pKind = new Float32Array(N); // 0 = Sprühglitzer, 1 = Staub
      let idx = 0;
      for (let i = 0; i < DEKO_FOUNTAINS.length; i++) {
        const f = DEKO_FOUNTAINS[i];
        for (let s = -1; s <= 1; s += 2) {
          const fx = s * f[0], fz = s * f[1];
          for (let k = 0; k < SPRAY_PER; k++) {
            if (idx >= nSpray) break;
            const a = (k / SPRAY_PER) * Math.PI * 2 + rnd() * 0.6;
            const rr = 0.12 + rnd() * 0.32;
            pBase[idx * 3] = fx + Math.cos(a) * rr;
            pBase[idx * 3 + 1] = 2.35 + rnd() * 0.9;
            pBase[idx * 3 + 2] = fz + Math.sin(a) * rr;
            pPos[idx * 3] = pBase[idx * 3]; pPos[idx * 3 + 1] = pBase[idx * 3 + 1]; pPos[idx * 3 + 2] = pBase[idx * 3 + 2];
            pPhase[idx] = rnd() * 1.6;
            pKind[idx] = 0;
            idx++;
          }
        }
      }
      while (idx < N) {
        pBase[idx * 3] = -52 + rnd() * 104;
        pBase[idx * 3 + 1] = 1.9 + rnd() * 4.4;
        pBase[idx * 3 + 2] = -38 + rnd() * 76;
        pPos[idx * 3] = pBase[idx * 3]; pPos[idx * 3 + 1] = pBase[idx * 3 + 1]; pPos[idx * 3 + 2] = pBase[idx * 3 + 2];
        pPhase[idx] = rnd() * Math.PI * 2;
        pKind[idx] = 1;
        idx++;
      }
      const geo = new T.BufferGeometry();
      geo.setAttribute('position', new T.BufferAttribute(pPos, 3));
      let tex = null;
      try {
        if (typeof document !== 'undefined') {
          const cv = document.createElement('canvas'); cv.width = cv.height = 64;
          const ctx = cv.getContext('2d');
          const grd = ctx.createRadialGradient(32, 32, 0, 32, 32, 32);
          grd.addColorStop(0, 'rgba(240,255,252,1)');
          grd.addColorStop(0.35, 'rgba(205,244,240,0.7)');
          grd.addColorStop(1, 'rgba(190,235,232,0)');
          ctx.fillStyle = grd; ctx.fillRect(0, 0, 64, 64);
          tex = new T.CanvasTexture(cv);
        }
      } catch (_) { tex = null; }
      const sMat2 = new T.PointsMaterial({
        color: 0xd8f6f1, size: 0.12, map: tex, transparent: true, opacity: 0.6,
        depthWrite: false, blending: T.AdditiveBlending, sizeAttenuation: true,
      });
      sMat2.name = 'Tiefbecken_Sprueh';
      sprueh = new T.Points(geo, sMat2);
      sprueh.name = 'Tiefbecken09_Sprueh';
      sprueh.frustumCulled = false;
      sprueh.userData.noBake = true;
      sprueh.userData.base = pBase;
      sprueh.userData.phase = pPhase;
      sprueh.userData.kind = pKind;
      sprueh.userData.count = N;
      deko.add(sprueh);
    } catch (_) { sprueh = null; }

    // Kühler Verlaufshimmel (unverfogte Kuppel): gedämpfter Zenit in Porzellan,
    // Horizont in Dunstfarbe, damit Ferne und Himmel weich ineinander laufen.
    try {
      if (typeof document !== 'undefined') {
        const cv = document.createElement('canvas'); cv.width = 4; cv.height = 128;
        const ctx = cv.getContext('2d');
        const grd = ctx.createLinearGradient(0, 0, 0, 128);
        grd.addColorStop(0.0, '#a8c8cb');
        grd.addColorStop(0.42, '#c6dedd');
        grd.addColorStop(0.62, '#d9e9e5');
        grd.addColorStop(1.0, '#b9cfcc');
        ctx.fillStyle = grd; ctx.fillRect(0, 0, 4, 128);
        const tex = new T.CanvasTexture(cv);
        if (T.SRGBColorSpace !== undefined) tex.colorSpace = T.SRGBColorSpace;
        else if (T.sRGBEncoding !== undefined) tex.encoding = T.sRGBEncoding;
        const domeMat = new T.MeshBasicMaterial({ map: tex, side: T.BackSide, fog: false, depthWrite: false, toneMapped: false });
        domeMat.name = 'Tiefbecken_Himmel';
        const dome = new T.Mesh(new T.SphereGeometry(150, 24, 12), domeMat);
        dome.name = 'Tiefbecken09_Himmel';
        dome.renderOrder = -10;
        dome.frustumCulled = false;
        dome.userData.noBake = true;
        deko.add(dome);
      }
    } catch (_) { /* Himmel ist optional */ }

    // Ambientsound: selten, leise, über GC.Sound (geplant in update).
    let dekoSoundTimer = 8.0;
    let dekoSoundStep = 0;

    const spawns = SPAWN_DEFS.map(function (sp) { return { x: sp.x, z: sp.z, yaw: sp.yaw, team: sp.team }; });

    // =========================================================================
    // 6 · Landmarken: Wendeuhr (Nord) und Kassettenoberlicht (Süd), kollisionsfrei
    // =========================================================================
    // Wendeuhr als größere Variante (Breite ×2 → 8,4 × 4,5 × 0,8 m) bündig an
    // der Hallenwand: Rückseite bei z = −40,0 → Mitte (0, −39,6), Zifferblatt
    // nach Süden (+z), Standfläche auf der Promenade (y = 1,45, Oberkante
    // 5,95). Keine Anzeige der Matchzeit, keine Kollision.
    const uhr = place(A.wendeuhr, 'wendeuhr', 0, CLOCK_Z, 0, { y: PLATEAU_Y, variant: 'a' });
    uhr.scale.set(2, 1, 1);

    // Kassettenoberlicht als größere Variante (in der Fläche ×2 → 16 × 0,6 ×
    // 8 m, milchweißes Glas) hoch über der Südpromenade und der Südmarke:
    // Unterkante y = 6,0, Mitte (0, +26).
    const skylight = place(A.oberlicht, 'oberlicht', 0, MARK_Z, 0, { y: SKYLIGHT_Y, variant: 'a' });
    skylight.scale.set(2, 1, 2);
    let skylightGlassMat = null;
    skylight.traverse(function (o) {
      if (!skylightGlassMat && o.isMesh && /^Glass-/.test(o.name || '')) skylightGlassMat = o.material;
    });
    // Materialname → gebackenes Mesh heißt „Tiefbecken_Oberlichtglas“ (Test/Debug).
    if (skylightGlassMat) skylightGlassMat.name = 'Oberlichtglas';

    // =========================================================================
    // 7 · Wendemarken: drei kollisionsfreie Ringe mit Abschnittsnummer 1–3
    // =========================================================================
    // Nord (0, −26, y = 1,45), Mitte (0, 0, y = 0,25), Süd (0, +26, y = 1,45).
    // Je Marke stehen zwei Ringe übereinander: der matte Ring mit
    // Abschnittsnummer (Variante b, userData.setSectionNumber, Standard sichtbar)
    // und der goldgelbe Vollring (Variante a, für die nächste Marke eines Teams,
    // Standard unsichtbar). setMarkeAktiv schaltet nur die Darstellung um.
    const marken = [];
    const markenPunkte = [];
    MARKEN_DEFS.forEach(function (def, index) {
      const nummer = A.wendemarke('b');
      nummer.position.set(def.x, def.y + MARK_LIFT, def.z);
      if (typeof nummer.setSectionNumber === 'function') nummer.setSectionNumber(def.section);
      root.add(nummer);
      keepGroups.push(nummer);
      const gold = A.wendemarke('a');
      gold.position.set(def.x, def.y + MARK_LIFT, def.z);
      gold.visible = false;
      root.add(gold);
      keepGroups.push(gold);
      marken.push({
        id: def.id, name: def.name, index: index, section: def.section,
        x: def.x, y: def.y, z: def.z, r: def.r,
        aktiv: false, gold: gold, nummer: nummer,
      });
      markenPunkte.push({
        id: def.id, name: def.name, index: index, section: def.section,
        x: def.x, y: def.y, z: def.z, r: def.r, aktiv: false,
      });
    });

    // Schaltet die Ringdarstellung einer Marke um (goldener Vollring = aktiv,
    // matter Ring mit Abschnittsnummer = inaktiv). Nur Darstellung + Datenfelder
    // – keine Punkte, keine Reihenfolge, keine Zeitsteuerung.
    function setMarkeAktiv(indexOrId, aktiv) {
      let idx = -1;
      if (typeof indexOrId === 'number') idx = indexOrId;
      else {
        for (let i = 0; i < marken.length; i++) if (marken[i].id === indexOrId) idx = i;
      }
      if (!(idx >= 0 && idx < marken.length)) return -1;
      const on = !!aktiv;
      marken[idx].aktiv = on;
      markenPunkte[idx].aktiv = on;
      marken[idx].gold.visible = on;
      marken[idx].nummer.visible = !on;
      return idx;
    }

    // =========================================================================
    // 8 · Staffelstationen und Staffelbojen (kollisionsfrei, als Daten)
    // =========================================================================
    // Stationen (2,4 × 0,02 × 2,4 m) bei (−26, 0) und (+26, 0) auf der
    // Promenade hinter den Spindwänden, abseits der Spawn-Anker. West =
    // Dreiecksmarkierung (Variante a, Magenta), Ost = Quadratmarkierung (b,
    // Limette). Die Bojen (0,3 × 0,48 × 0,3 m) stehen zu Beginn auf ihrer
    // Station und sind nicht gebacken, damit die Moduslogik sie bewegen kann.
    const stationen = [];
    const stationenPunkte = [];
    const bojen = [];
    const bojenPunkte = [];
    STATION_DEFS.forEach(function (def, index) {
      const station = A.staffelstation(def.variant);
      station.position.set(def.x, def.y, def.z);
      root.add(station);
      keepGroups.push(station);
      stationen.push({
        id: def.id, team: def.team, index: index,
        x: def.x, y: def.y, z: def.z, r: def.r, mesh: station,
      });
      stationenPunkte.push({
        id: def.id, team: def.team, index: index,
        x: def.x, y: def.y, z: def.z, r: def.r,
      });
      const bx = def.x, by = def.y + STATION_H, bz = def.z;
      const buoy = A.staffelboje(def.variant);
      buoy.position.set(bx, by, bz);
      root.add(buoy);
      keepGroups.push(buoy);
      bojen.push({
        id: def.id, team: def.team, index: index,
        x: bx, y: by, z: bz, startX: bx, startY: by, startZ: bz, mesh: buoy,
      });
      bojenPunkte.push({
        id: def.id, team: def.team, index: index,
        x: bx, y: by, z: bz, startX: bx, startY: by, startZ: bz,
      });
    });

    // =========================================================================
    // 9 · Licht, Himmel/Dunst, Rim
    // =========================================================================
    const lightHolder = new T.Group();
    lightHolder.name = 'Tiefbecken09_Lichter';
    root.add(lightHolder);
    keepGroups.push(lightHolder);

    function addPoint(name, color, intensity, distance, x, y, z) {
      const light = new T.PointLight(color, intensity, distance, 2);
      light.name = name;
      light.position.set(x, y, z);
      lightHolder.add(light);
      return light;
    }
    // Drei weiche Hallenlichter: warmes Uhrenlicht im Norden, kühles
    // Porzellanlicht über dem Becken, milchiges Licht unter dem Oberlicht.
    const clockLight = addPoint('Tiefbecken_Uhren_Licht', 0xffe2b0, 9, 22, 0, 4.6, -36.0);
    const poolLight = addPoint('Tiefbecken_Becken_Licht', 0xe4f4ef, 14, 34, 0, 4.8, 0);
    const skylightLight = addPoint('Tiefbecken_Lichtpromenade_Licht', 0xf2f3e6, 9, 22, 0, 5.2, MARK_Z);

    // Dunkle Sockelplatte unter der Halle (Kulisse, ohne Kollision): gibt der
    // Lobby- und Übersichtskamera einen Grund statt Leere.
    const baseMat = new T.MeshStandardMaterial({ color: 0x6f8082, roughness: 1.0, metalness: 0.0 });
    baseMat.name = 'Tiefbecken_Sockel';
    const base = new T.Mesh(new T.PlaneGeometry(320, 320), baseMat);
    base.name = 'Tiefbecken09_Sockel';
    base.rotation.x = -Math.PI / 2;
    base.position.y = -0.02;
    base.receiveShadow = true;
    base.userData.noBake = true;
    root.add(base);

    scene.add(root);
    root.updateMatrixWorld(true);

    // Animierte / umschaltbare Gruppen vor dem Backen ausnehmen.
    for (let i = 0; i < keepGroups.length; i++) markNoBake(keepGroups[i]);

    let baked = null;
    try {
      root.updateMatrixWorld(true);
      baked = bakeWorld(T, root);
    } catch (err) {
      baked = null;
      if (window.console) console.warn('[Tiefbecken] Statisches Backen übersprungen:', err);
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

    // Kühle Porzellanwelt mit weichem Dunst.
    try {
      scene.background = new T.Color(SKY_COLOR);
      scene.fog = new T.FogExp2(SKY_COLOR, FOG_DENSITY);
    } catch (_) { /* Hintergrund ist optional */ }

    // Rim-Light (helles Perl-Petrol) für alle Standard-Materialien der Szene.
    if (window.GCAtmos) {
      try {
        window.GCAtmos.setRimColor(RIM.color, RIM.intensity, RIM.power, T);
        window.GCAtmos.applyRimToScene(scene);
        window.GCAtmos.autoAttach(scene, 2500);
      } catch (e) { console.warn('[Tiefbecken] Rim fehlgeschlagen:', e); }
    }

    // Grundhöhe: 0,25 m im Becken (x −32…+32, z −16…+16), sonst Promenade 1,45 m.
    // Rampen und Startblöcke liegen als Solids darüber und werden von game.js
    // über supportAt abgefragt.
    function heightAt(x, z) {
      if (Math.abs(x) < POOL_HX && Math.abs(z) < POOL_HZ) return FLOOR_Y;
      return PLATEAU_Y;
    }

    function update(dt, elapsed) {
      const t = elapsed || 0;
      // Hallenlichter atmen sanft (unabhängig vom Markenzustand).
      clockLight.intensity = 9 + 1.0 * Math.sin(t * 1.2);
      poolLight.intensity = 14 + 1.5 * Math.sin(t * 1.0 + 1.6);
      skylightLight.intensity = 9 + 1.0 * Math.sin(t * 0.85 + 3.1);
      // Milchiges Oberlichtglas pulsiert leicht.
      if (skylightGlassMat) skylightGlassMat.emissiveIntensity = 0.28 + 0.06 * Math.sin(t * 1.7);
      // Sprühglitzer steigen über den Brunnen auf und flackern; Hallenstaub driftet.
      if (sprueh) {
        const arr = sprueh.geometry.attributes.position.array;
        const base = sprueh.userData.base;
        const ph = sprueh.userData.phase;
        const kind = sprueh.userData.kind;
        const n = sprueh.userData.count;
        for (let i = 0; i < n; i++) {
          const a = ph[i];
          if (kind[i] < 0.5) {
            const up = (t * 0.38 + a) % 1;
            arr[i * 3] = base[i * 3] + Math.sin(t * 1.3 + a * 7) * 0.05 * up;
            arr[i * 3 + 1] = base[i * 3 + 1] + up * 1.05;
            arr[i * 3 + 2] = base[i * 3 + 2] + Math.cos(t * 1.1 + a * 5) * 0.05 * up;
          } else {
            arr[i * 3] = base[i * 3] + Math.sin(t * 0.16 + a) * 1.2;
            arr[i * 3 + 1] = base[i * 3 + 1] + Math.sin(t * 0.27 + a * 1.9) * 0.5;
            arr[i * 3 + 2] = base[i * 3 + 2] + Math.cos(t * 0.13 + a) * 1.2;
          }
        }
        sprueh.geometry.attributes.position.needsUpdate = true;
        sprueh.material.opacity = 0.56 + 0.08 * Math.sin(t * 0.8);
      }
      // Ambientsound: alle ~10–16 s ein leiser, heller Hallenton.
      dekoSoundTimer -= dt || 0;
      if (dekoSoundTimer <= 0) {
        dekoSoundStep++;
        dekoSoundTimer = 10 + ((dekoSoundStep * 5) % 8) * 0.75;
        try {
          if (window.GC && window.GC.Sound && typeof window.GC.Sound.play === 'function' &&
              !(window.GC.Sound.isMuted && window.GC.Sound.isMuted())) {
            window.GC.Sound.play(dekoSoundStep % 3 === 0 ? 'takt' : 'bell', 0.045);
          }
        } catch (_) { /* Audio ist optional */ }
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
      // Drei Wendemarken (Abschnitt 1–3): marken = volle Beschreibung mit
      // Ring-Objekten, markenPunkte = reine Daten.
      marken: marken,
      markenPunkte: markenPunkte,
      setMarkeAktiv: setMarkeAktiv,
      // Staffelstationen, Staffelbojen und Regelwerk der Bojenstaffel (Daten;
      // die Spiellogik selbst liegt nicht in game.js).
      stationen: stationen,
      stationenPunkte: stationenPunkte,
      bojen: bojen,
      bojenPunkte: bojenPunkte,
      staffelRegeln: STAFFEL_REGELN,
      // Karten-Kennung für Menü/Lobby (Level 9).
      id: MAP_ID,
      mapId: MAP_ID,
      name: LOBBY_ENTRY.subtitle,
      title: LOBBY_ENTRY.title,
      level: LEVEL,
      lobbyEntry: LOBBY_ENTRY,
    };
  }

  window.Tiefbecken = {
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
    MARKEN_DEFS: MARKEN_DEFS,
    STATION_DEFS: STATION_DEFS,
    TEAM_DEFS: TEAM_DEFS,
    STAFFEL_REGELN: STAFFEL_REGELN,
    LANE_X: LANE_X,
    RIM: RIM,
  };

  // Rim-Ton dieser Seite auf Perl-Petrol setzen, sobald sie als Tiefbecken
  // lädt (?map=tiefbecken). Analog zu faltbuch.js/pulsader.js: tiefbecken.js
  // wird immer geladen, daher hier die URL-Prüfung; die Szene kommt aus game.js
  // (window.MoonGame.scene) und wird kurz gepollt.
  (function () {
    if (!/([?&])map=tiefbecken\b/i.test(location.search)) return;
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
