/* NULLSPUR · Mondlandschaft: deterministic Höhenkarte, Krater und Werft-Props.
   Klassisches Skript: window.MoonTerrain. Keine externen Assets. */
(function () {
  'use strict';

  const SIZE = 120;
  const SEGMENTS = 200;
  const HALF = SIZE / 2;

  function hash(x, z) {
    let n = Math.imul(x | 0, 374761393) + Math.imul(z | 0, 668265263);
    n = (n ^ (n >>> 13)) * 1274126177;
    return ((n ^ (n >>> 16)) >>> 0) / 4294967295;
  }

  function smooth(t) { return t * t * (3 - 2 * t); }

  function noise(x, z) {
    const ix = Math.floor(x), iz = Math.floor(z);
    const fx = smooth(x - ix), fz = smooth(z - iz);
    const a = hash(ix, iz), b = hash(ix + 1, iz), c = hash(ix, iz + 1), d = hash(ix + 1, iz + 1);
    return (a + (b - a) * fx) + ((c + (d - c) * fx) - (a + (b - a) * fx)) * fz;
  }

  function fbm(x, z) {
    let value = 0, amplitude = 0.55, frequency = 1;
    for (let i = 0; i < 4; i++) {
      value += (noise(x * frequency, z * frequency) - 0.5) * amplitude;
      frequency *= 2.03;
      amplitude *= 0.48;
    }
    return value;
  }

  // Feste Kraterliste: dieselbe Welt auf jedem Client.
  const CRATERS = [
    { x: -27, z: -20, r: 8, depth: 2.2 }, { x: 25, z: -25, r: 6, depth: 1.7 },
    { x: 31, z: 20, r: 9, depth: 2.4 }, { x: -24, z: 27, r: 5, depth: 1.4 },
    { x: -39, z: 7, r: 4, depth: 1.1 }, { x: 8, z: 38, r: 5.5, depth: 1.5 },
    { x: 43, z: -3, r: 4.5, depth: 1.2 }, { x: -5, z: -39, r: 6, depth: 1.8 }
  ];

  function heightAt(x, z) {
    const distance = Math.hypot(x, z);
    // Die zentrale Werftplatte bleibt eben; außerhalb entsteht eine echte Höhenkarte.
    const flatten = smooth(Math.max(0, Math.min(1, (distance - 20) / 18)));
    let h = fbm(x * 0.075, z * 0.075) * 7.5 * flatten;
    h += fbm(x * 0.22 + 40, z * 0.22 - 20) * 0.65 * flatten;
    for (const crater of CRATERS) {
      const d = Math.hypot(x - crater.x, z - crater.z) / crater.r;
      if (d < 1.35) {
        const bowl = d < 1 ? -crater.depth * (1 - d * d) : 0;
        const rim = Math.exp(-Math.pow((d - 1) * 5, 2)) * crater.depth * 0.45;
        h += (bowl + rim) * flatten;
      }
    }
    return h;
  }

  // --- Begehbare Fels-Oberflächen ---------------------------------------------
  // Extrahiert aus einer Geometrie + Weltmatrix die Dreiecke für die obere
  // Hülle eines Felsens (Weltkoordinaten). meshTopAt(s, x, z) liefert die
  // oberste Trefferhöhe eines senkrechten Strahls an (x,z) oder null.
  // Felsen bleiben seitlich blockierende Kreise; von oben ist die echte
  // (facettierte) Steinoberfläche begehbar.
  function buildRockTop(T, geometry, matrix, cx, cz) {
    const pos = geometry.attributes.position;
    const index = geometry.index;
    const v = new T.Vector3();
    const tris = [];
    let top = -Infinity, radius = 0;
    const count = index ? index.count : pos.count;
    const at = index ? function (i) { return index.getX(i); } : function (i) { return i; };
    for (let i = 0; i + 2 < count; i += 3) {
      const A = v.fromBufferAttribute(pos, at(i)).applyMatrix4(matrix);
      const ax = A.x, ay = A.y, az = A.z;
      const B = v.fromBufferAttribute(pos, at(i + 1)).applyMatrix4(matrix);
      const bx = B.x, by = B.y, bz = B.z;
      const C = v.fromBufferAttribute(pos, at(i + 2)).applyMatrix4(matrix);
      const cx2 = C.x, cy = C.y, cz2 = C.z;
      if (ay > top) top = ay;
      if (by > top) top = by;
      if (cy > top) top = cy;
      radius = Math.max(radius, Math.hypot(ax - cx, az - cz), Math.hypot(bx - cx, bz - cz), Math.hypot(cx2 - cx, cz2 - cz));
      const ux = bx - ax, uy = by - ay, uz = bz - az;
      const wx = cx2 - ax, wy = cy - ay, wz = cz2 - az;
      const nx = uy * wz - uz * wy, ny = uz * wx - ux * wz, nz = ux * wy - uy * wx;
      if (Math.abs(ny) < 1e-9) continue;
      // Ebene y = pa*x + pb*z + pc
      const pa = -nx / ny, pb = -nz / ny, pc = ay - pa * ax - pb * az;
      const d = (bz - cz2) * (ax - cx2) + (cx2 - bx) * (az - cz2);
      if (Math.abs(d) < 1e-9) continue;
      tris.push({
        ax: ax, az: az, bx: bx, bz: bz, cx: cx2, cz: cz2, d: d, pa: pa, pb: pb, pc: pc,
        minx: Math.min(ax, bx, cx2), maxx: Math.max(ax, bx, cx2),
        minz: Math.min(az, bz, cz2), maxz: Math.max(az, bz, cz2)
      });
    }
    return { tris: tris, top: top, radius: radius + 0.05 };
  }

  function meshTopAt(s, x, z) {
    const dx = x - s.x, dz = z - s.z;
    if (dx * dx + dz * dz > s.radius * s.radius) return null;
    const tris = s.tris;
    let best = null;
    for (let i = 0; i < tris.length; i++) {
      const t = tris[i];
      if (x < t.minx || x > t.maxx || z < t.minz || z > t.maxz) continue;
      const u = ((t.bz - t.cz) * (x - t.cx) + (t.cx - t.bx) * (z - t.cz)) / t.d;
      const w = ((t.cz - t.az) * (x - t.cx) + (t.ax - t.cx) * (z - t.cz)) / t.d;
      const q = 1 - u - w;
      if (u < -1e-4 || w < -1e-4 || q < -1e-4) continue;
      const y = t.pa * x + t.pb * z + t.pc;
      if (best == null || y > best) best = y;
    }
    return best;
  }

  function build(T, scene) {
    const group = new T.Group();
    group.name = 'Mondlandschaft';
    scene.add(group);

    const geometry = new T.PlaneGeometry(SIZE, SIZE, SEGMENTS, SEGMENTS);
    geometry.rotateX(-Math.PI / 2);
    const positions = geometry.attributes.position;
    const colors = [];
    // Vorher: ink 0x07141a -> ivory mit shade*0.52 = sehr dunkler Boden.
    // Jetzt: helleres Ink und stärkerer Ivory-Anteil, damit der Mondboden klar erkennbar ist.
    const ink = new T.Color(0x14303a), petrol = new T.Color(0x2e8a92), ivory = new T.Color(0xb8c4c0);
    const mix = new T.Color();
    const tone = function (x, z, y) { return mix.copy(ink).lerp(ivory, Math.max(0, Math.min(1, 0.63 + y * 0.05 + fbm(x * 0.05 + 9, z * 0.05 - 4) * 0.35)) * 0.78).lerp(petrol, 0.04); };
    for (let i = 0; i < positions.count; i++) {
      const x = positions.getX(i), z = positions.getZ(i);
      const y = heightAt(x, z);
      positions.setY(i, y);
      const color = tone(x, z, y);
      colors.push(color.r, color.g, color.b);
    }
    geometry.setAttribute('color', new T.Float32BufferAttribute(colors, 3));
    geometry.computeVertexNormals();
    // Prozedurale Boden-Textur (Regolith-Korn + Krater) mit Normal-Map; PlaneGeometry hat UVs.
    const groundTex = window.GCNoise ? GCNoise.moonGround(T, 24) : null;
    const ground = new T.Mesh(geometry, new T.MeshStandardMaterial({
      vertexColors: true, roughness: 0.92, metalness: 0.02,
      map: groundTex ? groundTex.map : null,
      normalMap: groundTex ? groundTex.normalMap : null,
      normalScale: new T.Vector2(0.9, 0.9),
      polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 1
    }));
    ground.receiveShadow = true;
    group.add(ground);

    // Weite Landschaft: dieselbe Höhenkarte läuft über den Rand des Spielfelds hinaus und geht
    // ohne Lücke in die Berge am Horizont über. Beginnt knapp unter dem Spielfeldrand.
    const N = 400, M = 120, OUT = 900, far = [], farC = [], idx = [];
    for (let j = 0; j <= M; j++) for (let i = 0; i < N; i++) {
      const a = i / N * Math.PI * 2, c = Math.cos(a), s = Math.sin(a), r0 = (HALF - 1.5) / Math.max(Math.abs(c), Math.abs(s));
      const r = r0 + (OUT - r0) * Math.pow(j / M, 2), x = c * r, z = s * r, out = Math.max(Math.abs(x), Math.abs(z)) - HALF;
      let y = heightAt(x, z); const m = smooth(Math.max(0, Math.min(1, (out - 25) / 330)));
      const r1 = noise(x * 0.0065 + 31, z * 0.0065 + 17), soft = smooth(r1); // runde, alte Mondberge statt Zacken
      y += m * (soft * soft * 84 + smooth(noise(x * 0.017 + 5, z * 0.017 + 3)) * 20 + noise(x * 0.045, z * 0.045) * 5) - (out < 0 ? 0.25 : 0);
      far.push(x, y, z); const k = tone(x, z, Math.min(4, y)); farC.push(k.r, k.g, k.b);
      if (j < M) { const q = j * N + i, w = j * N + (i + 1) % N; idx.push(q, w, q + N, w, w + N, q + N); } // Ring schließt ohne Naht
    }
    const wide = new T.BufferGeometry(); wide.setAttribute('position', new T.Float32BufferAttribute(far, 3)); wide.setAttribute('color', new T.Float32BufferAttribute(farC, 3)); wide.setIndex(idx); wide.computeVertexNormals();
    const wideMesh = new T.Mesh(wide, new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.92, metalness: 0.02 })); wideMesh.name = 'Mondlandschaft_Weite'; wideMesh.receiveShadow = true; group.add(wideMesh);

    // Ebene zentrale Werftplatte: gute Orientierung und sichere Spawns.
    // Vorher metalness 0.42 ohne EnvMap -> dunkel; jetzt helleres Farbton + Panel-Textur.
    const padTex = window.GCNoise ? GCNoise.steelPanel(T, 8) : null;
    const pad = new T.Mesh(new T.CylinderGeometry(19.5, 20, 0.35, 64), new T.MeshStandardMaterial({
      color: 0x1d4652, roughness: 0.62, metalness: 0.15,
      map: padTex ? padTex.map : null,
      normalMap: padTex ? padTex.normalMap : null,
      normalScale: new T.Vector2(0.7, 0.7)
    }));
    pad.position.y = -0.15; // Deckel liegt sichtbar 2.5 cm über dem Boden (vorher vergraben: -0.19)
    pad.receiveShadow = true;
    group.add(pad);
    for (const radius of [7, 14, 19]) {
      const ring = new T.Mesh(new T.RingGeometry(radius - 0.045, radius + 0.045, 96), new T.MeshBasicMaterial({
        color: radius === 19 ? 0xff6a3d : 0x5ff5e1, transparent: true, opacity: 0.38, side: T.DoubleSide, depthWrite: false
      }));
      ring.rotation.x = -Math.PI / 2;
      ring.position.y = 0.05; // deutlich über Boden (0) und Platte (0.025), kein Z-Fighting mehr
      group.add(ring);
    }
    const dummy = new T.Object3D();
    // Kollisionskreise für das in diesem File erzeugte Gestein (gleiche Platzierungs-
    // Parameter wie die Meshes -> deterministisch identische Welten):
    // - 150 Felsen (IcosahedronGeometry(1,0) + moonGround-Textur): Radius aus dem
    //   Instanz-Scale ( horizontale Ausdehnung max(sx, sz) ).
    // - 20 Säulen (CylinderGeometry r_top 0.65 / r_bottom 0.9): Radius 0.9 (Sockel).
    // - Kern (IcosahedronGeometry 1.45, schwebt bei y 2.5): Radius 1.45.
    // Flache Werftplatten (Höhe 0.22), Ringe, Ticks und der Boden selbst sind
    // begehbar/dekorativ und blockieren nicht; Kraterränder sind über heightAt
    // behbare Hänge (Steigung < ~0.35) und brauchen keine Kreise.
    const obstacles = [];
    // Begehbare Flächen / höhenabhängige Kollisionskörper (Weltkoordinaten).
    // game.js nutzt sie für Fußgänger (Stehen auf Objekten); `obstacles` bleibt
    // für Rover-Fahrt und Bestandstests unverändert.
    const solids = [];
    // Markierungen als 2 InstancedMeshes statt 32 Einzel-Meshes (weniger Draw-Calls).
    const tickGeoLong = new T.BoxGeometry(0.055, 0.015, 1.2);
    const tickGeoShort = new T.BoxGeometry(0.055, 0.015, 0.55);
    const tickCoral = new T.InstancedMesh(tickGeoLong, new T.MeshBasicMaterial({ color: 0xff6a3d }), 8);
    const tickPetrol = new T.InstancedMesh(tickGeoShort, new T.MeshBasicMaterial({ color: 0x1f6a72 }), 24);
    for (let i = 0; i < 32; i++) {
      const angle = i / 32 * Math.PI * 2;
      // Ticks auf dem Platten-Deckel (Oberkante -0.15 + 0.175 = 0.025): halbe Tick-Höhe 0.0075,
      // y = 0.03 -> Unterseite 0.0225, 2,5 mm eingegraben, keine schwebende Kante.
      // Vorher y = 0.075 -> Unterseite 0.0675, 4,25 cm über der Platte.
      dummy.position.set(Math.sin(angle) * 17.8, 0.03, Math.cos(angle) * 17.8);
      dummy.rotation.set(0, angle, 0);
      dummy.scale.set(1, 1, 1);
      dummy.updateMatrix();
      if (i % 4 === 0) tickCoral.setMatrixAt(i / 4, dummy.matrix);
      else tickPetrol.setMatrixAt(i - 1 - Math.floor((i - 1) / 4), dummy.matrix);
    }
    tickCoral.instanceMatrix.needsUpdate = true;
    tickPetrol.instanceMatrix.needsUpdate = true;
    group.add(tickCoral);
    group.add(tickPetrol);

    // Felsen: ein InstancedMesh, feste Seed für identische Welten.
    // Vorher 0x26383e (sehr dunkel) -> jetzt helleres Gestein mit Regolith-Textur.
    const rockTex = window.GCNoise ? GCNoise.moonGround(T, 3) : null;
    const rocks = new T.InstancedMesh(new T.IcosahedronGeometry(1, 0), new T.MeshStandardMaterial({
      color: 0x4a626b, roughness: 0.94, metalness: 0.02, flatShading: true,
      map: rockTex ? rockTex.map : null,
      normalMap: rockTex ? rockTex.normalMap : null,
      normalScale: new T.Vector2(0.8, 0.8)
    }), 150);
    for (let i = 0; i < 150; i++) {
      const angle = hash(i, 41) * Math.PI * 2;
      let radius = 22 + hash(i, 73) * 34;
      let x = Math.sin(angle) * radius, z = Math.cos(angle) * radius;
      // Ausschlusszone um den Basis-Cluster: ein Fels lag bei (12.99,20.28) direkt
      // auf dem Rover-Spawn (13,19) — der Rover equilibriumierte dort (Strecke 1,6 m
      // < 2 m) und der TP(14.5,19)-Pushout-Korridor (Habitat -> ~(13,20.2)) lief
      // hindurch. Deterministisch versetzen: ~120° drehen, 7 m nach außen; Count bleibt 150.
      if (Math.hypot(x - 13.5, z - 19.5) < 5.0) {
        const a2 = angle + 2.1, r2 = radius + 7;
        x = Math.sin(a2) * r2; z = Math.cos(a2) * r2;
      }
      const scale = 0.45 + hash(i, 97) * 1.65;
      const sx = scale * (0.7 + hash(i, 5)), sz = scale;
      dummy.position.set(x, heightAt(x, z) + scale * 0.35, z);
      dummy.rotation.set(hash(i, 2) * 2, hash(i, 3) * 6.28, hash(i, 4) * 2);
      dummy.scale.set(sx, scale * (0.55 + hash(i, 6) * 0.7), sz);
      dummy.updateMatrix();
      rocks.setMatrixAt(i, dummy.matrix);
      // Ein Kreis pro Fels-Instanz; Radius = horizontale Hälfte der BBox (max sx/sz),
      // da die Icosahedron-Geometrie den Radius 1 hat und zufällig gedreht wird.
      obstacles.push({ x: x, z: z, r: Math.max(sx, sz), kind: 'terrain-rock' });
      // Obere Felsfläche als begehbares Dreiecksnetz (Instanzmatrix = Weltmatrix,
      // die Gruppe selbst steht ungedreht im Ursprung).
      const rt = buildRockTop(T, rocks.geometry, dummy.matrix, x, z);
      solids.push({
        shape: 'mesh', x: x, z: z, radius: rt.radius,
        far: Math.max(rt.radius, sx, sz), blockR: Math.max(sx, sz),
        top: rt.top, tris: rt.tris, kind: 'terrain-rock'
      });
    }
    rocks.castShadow = true;
    rocks.receiveShadow = true;
    group.add(rocks);

    // Säulenkranz und Werftplatten als Instancing.
    const pillarTex = window.GCNoise ? GCNoise.steelPanel(T, 2) : null;
    const pillars = new T.InstancedMesh(new T.CylinderGeometry(0.65, 0.9, 8, 8), new T.MeshStandardMaterial({
      color: 0x2a8a92, roughness: 0.5, metalness: 0.2, flatShading: true,
      map: pillarTex ? pillarTex.map : null,
      normalMap: pillarTex ? pillarTex.normalMap : null,
      normalScale: new T.Vector2(0.6, 0.6)
    }), 20);
    for (let i = 0; i < 20; i++) {
      const angle = i / 20 * Math.PI * 2 + Math.PI / 20;
      const x = Math.sin(angle) * 16.3, z = Math.cos(angle) * 16.3;
      // Säulenfuß bündig: Mitte = Geländehöhe + halbe Säulenhöhe, 15 cm eingegraben.
      // Vorher fest y = 4 bei variierendem Scale (0.8–1.15): kurze Säulen (scale < 1)
      // schwebten bis zu 80 cm über dem Boden, Säulen mit scale > 1 versanken tiefer.
      const scaleY = 0.8 + hash(i, 11) * 0.35;
      dummy.position.set(x, heightAt(x, z) + 4 * scaleY - 0.15, z);
      dummy.rotation.set(0, angle, 0);
      dummy.scale.set(1, scaleY, 1);
      dummy.updateMatrix();
      pillars.setMatrixAt(i, dummy.matrix);
      // Säulenkranz: massive Stahl-Gesteins-Säulen (8 m hoch), Radius 0.9 (Sockel).
      obstacles.push({ x: x, z: z, r: 0.9, kind: 'pillar' });
      // Säule: blockierender Zylinder mit begehbarer Deckfläche (oben Radius 0,65).
      solids.push({
        shape: 'cyl', x: x, z: z, r: 0.9, walkR: 0.65,
        top: heightAt(x, z) + 8 * scaleY - 0.15, far: 0.9, kind: 'pillar'
      });
    }
    pillars.castShadow = true;
    group.add(pillars);

    const plateTex = window.GCNoise ? GCNoise.steelPanel(T, 1) : null;
    const plates = new T.InstancedMesh(new T.BoxGeometry(3.4, 0.22, 2.2), new T.MeshStandardMaterial({
      color: 0x2a5560, roughness: 0.6, metalness: 0.18,
      map: plateTex ? plateTex.map : null,
      normalMap: plateTex ? plateTex.normalMap : null,
      normalScale: new T.Vector2(0.7, 0.7)
    }), 48);
    for (let i = 0; i < 48; i++) {
      const angle = hash(i, 111) * Math.PI * 2;
      const radius = 23 + hash(i, 112) * 29;
      const x = Math.sin(angle) * radius, z = Math.cos(angle) * radius;
      const yaw = hash(i, 113) * Math.PI * 2;
      const sx = 0.7 + hash(i, 114), sz = 0.7 + hash(i, 115);
      // Platte bündig: tiefsten Punkt unter dem (gedrehten) Footprint nehmen,
      // halbe Box-Höhe 0.11, 6 cm eingraben -> Unterseite minH - 0.06.
      // Vorher heightAt + 0.12 -> Unterseite 1 cm über dem Boden und auf
      // schrägem Gelände (r 23–52, nicht flatten) schwamm eine Kante.
      const hx = 1.7 * sx, hz = 1.1 * sz, cy = Math.cos(yaw), sy = Math.sin(yaw);
      let minH = heightAt(x, z);
      for (const [dx, dz] of [[hx, hz], [hx, -hz], [-hx, hz], [-hx, -hz]]) {
        minH = Math.min(minH, heightAt(x + dx * cy + dz * sy, z - dx * sy + dz * cy));
      }
      dummy.position.set(x, minH + 0.05, z);
      dummy.rotation.set(0, yaw, 0);
      dummy.scale.set(sx, 1, sz);
      dummy.updateMatrix();
      plates.setMatrixAt(i, dummy.matrix);
      // Werftplatte: flache, begehbare Oberseite (Box-Oberkante = minH + 0,16).
      solids.push({
        shape: 'box', x: x, z: z, yaw: yaw, hx: 1.7 * sx, hz: 1.1 * sz,
        top: minH + 0.16, far: Math.hypot(1.7 * sx, 1.1 * sz), kind: 'plate'
      });
    }
    plates.receiveShadow = true;
    group.add(plates);

    // Kern als zentrale, leuchtende Landmarke.
    const core = new T.Mesh(new T.IcosahedronGeometry(1.45, 1), new T.MeshStandardMaterial({
      color: 0xff6a3d, emissive: 0xff6a3d, emissiveIntensity: 1.2, roughness: 0.3, metalness: 0.5
    }));
    core.name = 'ArenaKern'; core.castShadow = true;
    core.position.y = 2.5;
    group.add(core);
    // Kern: massiver leuchtender Icosaheder (R 1.45) auf Kopfhöhe (Unterseite ~1.05)
    // -> blockiert die Plattenmitte, man läuft nicht mehr hindurch.
    obstacles.push({ x: 0, z: 0, r: 1.45, kind: 'core' });
    // Kern schwebt und ist reine Landmarke: blockiert in jeder Höhe, nicht begehbar.
    solids.push({ shape: 'cyl', x: 0, z: 0, r: 1.45, top: Infinity, walk: false, far: 1.45, kind: 'core' });
    const halo = new T.Mesh(new T.TorusGeometry(2.25, 0.055, 8, 64), new T.MeshBasicMaterial({ color: 0x5ff5e1 }));
    halo.rotation.x = Math.PI / 2;
    halo.position.y = 2.5;
    group.add(halo);
    const coreLight = new T.PointLight(0x5ff5e1, 24, 24, 2);
    coreLight.position.set(0, 4, 0);
    group.add(coreLight);

    // Prozeduraler Sternenhimmel und Eisstaub, ohne Bilder oder CDN.
    const starPositions = new Float32Array(900 * 3);
    for (let i = 0; i < 900; i++) {
      const a = hash(i, 201) * Math.PI * 2, y = 0.12 + hash(i, 202) * 0.88;
      const r = Math.sqrt(1 - y * y);
      starPositions[i * 3] = Math.cos(a) * r * 180;
      starPositions[i * 3 + 1] = y * 180;
      starPositions[i * 3 + 2] = Math.sin(a) * r * 180;
    }
    const starGeo = new T.BufferGeometry();
    starGeo.setAttribute('position', new T.BufferAttribute(starPositions, 3));
    const stars = new T.Points(starGeo, new T.PointsMaterial({ color: 0xf3efe2, size: 0.3, sizeAttenuation: true, fog: false }));
    scene.add(stars);

    return {
      group: group,
      heightAt: heightAt,
      size: SIZE,
      radius: 55,
      core: core,
      halo: halo,
      // Kollisionskreise des prozedural erzeugten Gesteins (terrain.js):
      // 150 Felsen + 20 Säulen + Kern. game.js merged sie in baseAssets.obstacles.
      obstacles: obstacles,
      // Begehbare Flächen + höhenabhängige Kollision (Felsen, Säulen, Platten, Kern).
      solids: solids,
      update: function (dt, time) {
        core.rotation.y += dt * 0.35;
        core.position.y = 2.5 + Math.sin(time * 1.4) * 0.12;
        halo.rotation.z += dt * 0.45;
      }
    };
  }

  window.MoonTerrain = { build: build, heightAt: heightAt, craters: CRATERS, size: SIZE, buildRockTop: buildRockTop, meshTopAt: meshTopAt };
})();
