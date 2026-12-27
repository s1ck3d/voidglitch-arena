/* NULLSPUR · Mondlandschaft: Mondbasis-Szene.
   Platziert die Assets aus assets/ fest (dieselbe Welt auf jedem Client):
   - Basis-Cluster südöstlich der Werft-Platte (r≈23–28, flaches Gelände,
     gut zu Fuß vom Startpunkt erreichbar, nicht in der Arena).
   - Radarturm auf der Anhöhe am Kraterrand (20,−28), höchste Erhebung in der Nähe.
   - Felsgruppen als Deckung, Markierungen (Fahne/Bake/Wegweiser) als Orientierung.
   Interaktions-Registry: items[] mit enterPoints (Weltkoordinaten), kind und prompt. */
(function () {
  'use strict';

  // Feste Platzierung. yaw = Blickrichtung der Gruppe (lokal +z = vorne).
  const BASES = [
    { id: 'habitat-dome', x: 18, z: 16, yaw: -2.30 },  // nahe dem Startpunkt, zur Arena gedreht
    { id: 'lander', x: 26, z: 10, yaw: -0.79 },        // neben dem Habitat, außerhalb dessen Kollisionskreis (r≈5,3)
    { id: 'rover', x: 11, z: 18, yaw: 0.50 },          // in der Nähe, startbereit; vor (13,19) versetzt: dort lag der Rover im Habitat-Fahrzeugkreis (r+1,2=6,5) und ein Terrain-Fels blockierte die Fahrtrichtung
    { id: 'radar-tower', x: 20, z: -28, yaw: -0.05 }   // Anhöhe am Kraterrand
  ];
  const MARKERS = [
    { id: 'marker-fahne', x: 16, z: 21, yaw: -2.50 },   // neben dem Habitat
    { id: 'marker-bake', x: 13, z: 24, yaw: 0 },        // Weg von der Platte zur Basis
    { id: 'marker-bake', x: 10, z: 27, yaw: 0 },
    { id: 'marker-wegweiser', x: 21, z: 10, yaw: -2.13 } // Richtung Arena zeigend; lag früher im Habitat-Kollisionskreis (EP unerreichbar), jetzt d=6,7 zur Kuppel
  ];
  const ROCKS = [
    { x: 10, z: 30, seed: 11, count: 10, spread: 4.5 },
    { x: -18, z: 14, seed: 23, count: 12, spread: 5.0 },
    { x: 26, z: -22, seed: 37, count: 8, spread: 4.0 }
  ];
  // Radius-Zuschlag für den Fußgänger-Körper (Spieler-Radius ~0,45 m).
  const PLAYER_RADIUS = 0.45;

  function build(T, scene, terrain) {
    const group = new T.Group();
    group.name = 'MondBasis';
    scene.add(group);

    const items = [];
    const animated = [];

    function place(id, x, z, yaw, opts) {
      const g = window.MOON_ASSETS[id](T, opts || {});
      g.position.set(x, 0, z);
      g.rotation.y = yaw || 0;
      // Basis exakt auf die Geländehöhe: tiefsten Punkt unter dem Footprint
      // nehmen (jede Felsen-Instanz einzeln + Ecken der Welt-BBox), 10 cm
      // eingraben. Vorher nur heightAt(x,z) am Mittelpunkt: auf schrägem
      // Gelände (Habitat r≈24, Lander, Turm, Marker, Felsgruppen) schwamm
      // eine Kante, weil der Boden unter dem Footprint tiefer liegen kann.
      g.updateMatrixWorld(true);
      let minH = terrain.heightAt(x, z);
      g.traverse(function (o) {
        if (o.isInstancedMesh) {
          const m = new T.Matrix4();
          const p = new T.Vector3();
          for (let i = 0; i < o.count; i++) {
            o.getMatrixAt(i, m);
            p.setFromMatrixPosition(m).applyMatrix4(g.matrixWorld);
            minH = Math.min(minH, terrain.heightAt(p.x, p.z));
          }
        }
      });
      const bbox = new T.Box3().setFromObject(g);
      if (isFinite(bbox.min.x) && bbox.min.x <= bbox.max.x) {
        for (const cx of [bbox.min.x, bbox.max.x]) {
          for (const cz of [bbox.min.z, bbox.max.z]) {
            minH = Math.min(minH, terrain.heightAt(cx, cz));
          }
        }
      }
      g.position.y = minH - 0.1;
      g.updateMatrixWorld(true);
      // Fels-Instanzen zusätzlich einzeln gründen: rohe rocks.js-Instanzen
      // liegen je nach Variante/Scale bis ~0,5 m über dem Gruppenursprung.
      // Jede Instanz bekommt ihre eigene Stelle: Unterseite <= Gelände an
      // der Instanz-Position - 8 cm (keine schwebende Felsenkante).
      const m4 = new T.Matrix4();
      const v3 = new T.Vector3();
      g.traverse(function (o) {
        if (!o.isInstancedMesh) return;
        o.geometry.computeBoundingBox();
        const gb = o.geometry.boundingBox;
        for (let i = 0; i < o.count; i++) {
          o.getMatrixAt(i, m4);
          let localMinY = Infinity;
          for (const cx of [gb.min.x, gb.max.x]) {
            for (const cy of [gb.min.y, gb.max.y]) {
              for (const cz of [gb.min.z, gb.max.z]) {
                v3.set(cx, cy, cz).applyMatrix4(m4);
                if (v3.y < localMinY) localMinY = v3.y;
              }
            }
          }
          v3.setFromMatrixPosition(m4).applyMatrix4(g.matrixWorld);
          const worldMinY = g.position.y + localMinY;
          const shift = worldMinY - (terrain.heightAt(v3.x, v3.z) - 0.08);
          if (shift > 0) { m4.elements[13] -= shift; o.setMatrixAt(i, m4); }
        }
        o.instanceMatrix.needsUpdate = true;
      });
      group.add(g);
      if (g.userData.update) animated.push(g);
      const inter = g.userData.interaction || {};
      // Felsen sind statische Deko/Deckung, keine Interaktion.
      if (inter.kind !== 'static') {
        items.push({
          id: id, group: g, kind: inter.kind, prompt: inter.prompt || '',
          enterPoints: (inter.enterPoints || []).map(function (p) {
            // Matrix wird unten aktualisiert; localToWorld erst danach aufrufen.
            return g.localToWorld(new T.Vector3(p[0], p[1], p[2]));
          }),
          seat: inter.seat || null,
          exit: inter.exit || null
        });
      }
      return g;
    }

    const placed = {}; // id -> [groups], für die Kollisions-Liste unten
    function placeTracked(id, x, z, yaw, opts) {
      const g = place(id, x, z, yaw, opts);
      (placed[id] = placed[id] || []).push(g);
      return g;
    }

    for (const b of BASES) placeTracked(b.id, b.x, b.z, b.yaw);
    for (const m of MARKERS) placeTracked(m.id, m.x, m.z, m.yaw);
    for (const r of ROCKS) placeTracked('rocks', r.x, r.z, 0, { count: r.count, seed: r.seed, spread: r.spread });
    group.updateMatrixWorld(true);
    // enterPoints in Weltkoordinaten nachziehen. Die Assets liefern sie als
    // {pos:[x,y,z], label} oder schlicht als [x,y,z] — beides stützen.
    for (const item of items) {
      const pts = item.group.userData.interaction.enterPoints || [];
      item.enterPoints = pts.map(function (p) {
        const c = p.pos || p;
        return item.group.localToWorld(new T.Vector3(c[0], c[1], c[2]));
      });
    }

    // Radarturm: Schüssel dreht sich langsam.
    const tower = group.getObjectByName('Radarturm');
    if (tower) tower.userData.dishSpin = 0.25;

    // Rover steht geparkt: Scheinwerfer gedimmt, beim Fahren aufdrehen (game.js).
    const roverItem = items.find(function (it) { return it.kind === 'vehicle'; });
    if (roverItem) {
      const head = roverItem.group.userData.interaction.headlight;
      if (head) head.intensity = 2.5;
    }

    // --- Kollision: ein Kreis pro platziertem Asset, Radien aus der echten Geometrie.
    // Habitat/Lander/Turm/Marker/Rover: Kreis aus der Welt-BBox der Gruppe.
    // Felsen: ein Kreis pro Instanz (InstancedMesh-Matrizen auslesen).
    // Der Rover ist dynamisch: seine Kreis-Position folgt in update() der Fahrposition.
    const obstacles = [];
    const box = new T.Box3();
    const vec = new T.Vector3();
    const m4 = new T.Matrix4();
    const pos = new T.Vector3();
    const quat = new T.Quaternion();
    const scl = new T.Vector3();

    function circleFromGroup(g, kind) {
      // Radius aus der lokalen (ungedrehten) Footprint-BBox. Die Welt-BBox einer
      // yaw-rotierten Gruppe bläht den Kreis auf die Diagonale auf: das Habitat
      // bekam so r≈6,5 statt ~5,3 und verschluckte Rover (d=5,8), Fahne (d=5,8)
      // und Wegweiser (d=3,7). Ohne Rotation misst die BBox exakt den Footprint.
      const ry = g.rotation.y;
      g.rotation.y = 0;
      g.updateMatrixWorld(true);
      box.setFromObject(g);
      g.rotation.y = ry;
      g.updateMatrixWorld(true);
      if (!isFinite(box.min.x) || box.min.x > box.max.x) return null; // leer
      const r = Math.max(box.max.x - box.min.x, box.max.z - box.min.z) / 2;
      if (!(r > 0.05)) return null;
      return { x: (box.min.x + box.max.x) / 2, z: (box.min.z + box.max.z) / 2, r: r, kind: kind, group: g };
    }

    // --- Begehbare Flächen + höhenabhängige Kollision (Fußgänger) ---------------
    // obstacles[] bleibt die Kreisliste (Rover-Fahrt, Bestand). Für das Laufen
    // und Springen auf Objekten kommt solids[] dazu: lokale Beschreibungen je
    // Asset, in Weltkoordinaten umgerechnet. Oberkante top (Welt-y): darunter
    // blockiert der Körper, ab top ist die Fläche begehbar (game.js).
    const LOCAL_SOLIDS = {
      'habitat-dome': [
        { shape: 'cyl', lx: 0, lz: 0, r: 4.3, walkR: 4.3, y: 0.55 },                    // Sockelring (begehbar)
        { shape: 'dome', lx: 0, lz: 0, r: 3.7, yc: 0.55 },                               // Kuppel (begehbar oben)
        { shape: 'box', lx: 0, lz: 3.55, hx: 0.85, hz: 0.45, y: 2.18 },                  // Schleuse (blockt, Dach begehbar)
        { shape: 'box', lx: 0, lz: 4.40, hx: 0.75, hz: 0.35, y: 0.46 },                  // Stufe vor der Schleuse
        { shape: 'ramp', lx: 4.1, lz: -2.6, hx: 1.19, hz: 0.78, y0: 2.39, slopeX: -0.435 }, // Solarpaneel +
        { shape: 'ramp', lx: -4.1, lz: -2.6, hx: 1.19, hz: 0.78, y0: 2.39, slopeX: 0.435 }  // Solarpaneel -
      ],
      'lander': [
        { shape: 'cyl', lx: 0, lz: 0, r: 1.7, walkR: 1.57, y: 3.1 },                     // Trägerplattform (Oktogon oben)
        { shape: 'dome', lx: 0, lz: 0, r: 1.25, yc: 3.1 },                               // Kabinenkuppel
        { shape: 'cyl', lx: 1.66, lz: 1.66, r: 0.55, y: 0.14 },                          // 4 Fußplatten
        { shape: 'cyl', lx: 1.66, lz: -1.66, r: 0.55, y: 0.14 },
        { shape: 'cyl', lx: -1.66, lz: 1.66, r: 0.55, y: 0.14 },
        { shape: 'cyl', lx: -1.66, lz: -1.66, r: 0.55, y: 0.14 }
      ],
      'radar-tower': [
        { shape: 'cyl', lx: 0, lz: 0, r: 1.6, walkR: 1.6, y: 0.35 },                     // Fundament (begehbar)
        { shape: 'cyl', lx: 0, lz: 0, r: 0.85, walkR: 1.15, y: 7.49 },                   // Mast (blockt) + Plattform oben (begehbar)
        { shape: 'box', lx: 0, lz: 1.35, hx: 0.5, hz: 0.28, y: 1.175 }                   // Bedienkonsole (begehbar)
        // Kein Geländer-Solid mehr: Das Ring-Geländer ist nur Optik. Die frühere
        // rail-Klemme hielt den Spieler nicht nur innen, sondern zog auch einen
        // außerhalb fallenden Spieler (y 7,28–8,0) auf r=0,65 zurück auf die
        // Plattform (Teleport). Vom Rand kann man jetzt frei springen/gehen.
      ],
      'rover': [
        { shape: 'box', lx: 0, lz: 0, hx: 1.16, hz: 1.65, y: 1.0, walk: false },           // Räder/Chassis: blockt rundum
        { shape: 'box', lx: 0, lz: 0, hx: 0.85, hz: 1.5, y: 1.0 },                         // Wanne (begehbar)
        { shape: 'box', lx: 0, lz: -0.55, hx: 0.4, hz: 0.4, y: 1.21 }                      // Sitzfläche
      ]
    };

    function worldSolid(g, def, id) {
      const yaw = g.rotation.y || 0, c = Math.cos(yaw), s = Math.sin(yaw);
      const lx = def.lx || 0, lz = def.lz || 0;
      const wx = g.position.x + lx * c + lz * s;
      const wz = g.position.z - lx * s + lz * c;
      const gy = g.position.y, sc = g.scale.x || 1;
      const out = { kind: id };
      if (def.walk === false) out.walk = false;
      if (def.shape === 'cyl') {
        out.shape = 'cyl'; out.x = wx; out.z = wz; out.r = def.r * sc;
        out.walkR = (def.walkR != null ? def.walkR : def.r) * sc;
        out.top = gy + def.y * sc;
        out.far = Math.max(out.r, out.walkR);
      } else if (def.shape === 'box') {
        out.shape = 'box'; out.x = wx; out.z = wz; out.hx = def.hx * sc; out.hz = def.hz * sc;
        out.yaw = yaw + (def.yaw || 0); out.top = gy + def.y * sc;
        out.far = Math.hypot(out.hx, out.hz);
      } else if (def.shape === 'ramp') {
        out.shape = 'ramp'; out.x = wx; out.z = wz; out.hx = def.hx * sc; out.hz = def.hz * sc;
        out.yaw = yaw + (def.yaw || 0); out.y0 = gy + def.y0 * sc; out.slopeX = def.slopeX * sc;
        out.far = Math.hypot(out.hx, out.hz);
      } else if (def.shape === 'dome') {
        out.shape = 'dome'; out.x = wx; out.z = wz; out.r = def.r * sc; out.yc = gy + def.yc * sc; out.far = out.r;
      } else if (def.shape === 'rail') {
        out.shape = 'rail'; out.walk = false; out.x = wx; out.z = wz; out.r = def.r * sc;
        out.yMin = gy + def.yMin * sc; out.yMax = gy + def.yMax * sc; out.far = out.r;
      }
      if (id === 'rover') {
        // Dynamisch: folgt der Fahrposition/-drehung des Rovers (update()).
        out.dyn = { group: g, lx: lx, lz: lz, yawLocal: def.yaw || 0, localTop: def.y * sc, localY0: (def.y0 || 0) * sc };
      }
      return out;
    }

    const solids = [];
    const im = new T.Matrix4();
    const wm = new T.Matrix4();
    for (const id in placed) {
      for (const g of placed[id]) {
        if (id === 'rocks') {
          // Pro Fels-Instanz ein Kreis: lokale Instanz-Matrix -> Weltposition, Radius aus dem Scale.
          g.updateMatrixWorld(true);
          g.traverse(function (o) {
            if (!o.isInstancedMesh) return;
            for (let i = 0; i < o.count; i++) {
              o.getMatrixAt(i, m4);
              im.copy(m4);
              m4.decompose(pos, quat, scl);
              vec.copy(pos).applyMatrix4(g.matrixWorld);
              const blockR = Math.max(scl.x, scl.z);
              obstacles.push({ x: vec.x, z: vec.z, r: blockR, kind: 'rock' });
              // Begehbare Fels-Oberfläche: echte Dreiecke der Instanz in Weltkoordinaten.
              wm.multiplyMatrices(g.matrixWorld, im);
              const rt = window.MoonTerrain.buildRockTop(T, o.geometry, wm, vec.x, vec.z);
              solids.push({
                shape: 'mesh', x: vec.x, z: vec.z, radius: rt.radius,
                far: Math.max(rt.radius, blockR), blockR: blockR,
                top: rt.top, tris: rt.tris, kind: 'rock'
              });
            }
          });
        } else {
          const ob = circleFromGroup(g, id);
          if (ob) obstacles.push(ob);
          const defs = LOCAL_SOLIDS[id];
          if (defs) {
            for (let i = 0; i < defs.length; i++) solids.push(worldSolid(g, defs[i], id));
          } else if (id.indexOf('marker-') === 0 && ob) {
            // Marker (Fahne, Bake, Wegweiser): dünne Pfosten -> wie bisher in jeder Höhe blockieren.
            solids.push({ shape: 'cyl', x: ob.x, z: ob.z, r: ob.r, top: Infinity, walk: false, far: ob.r, kind: id });
          }
        }
      }
    }

    // Leiter-Aufstieg Radarturm: hinten (lokale -z), Plattform-Oberkante 7,49.
    const ladders = [];
    for (const g of (placed['radar-tower'] || [])) {
      ladders.push({
        group: g, kind: 'radar-tower',
        localX: 0, localZ: -1.05,           // Leiter-Ebene (Gruppenkoordinaten)
        deckLocalX: 0, deckLocalZ: -0.55,   // Landepunkt auf der Plattform (innerhalb des Geländers)
        deckTop: 7.49,
        deckTopY: g.position.y + 7.49,
        zoneX: 0.95, zoneZMin: -2.7, zoneZMax: -0.8
      });
    }

    return {
      group: group,
      items: items,
      obstacles: obstacles,
      solids: solids,
      ladders: ladders,
      playerRadius: PLAYER_RADIUS,
      update: function (dt, t) {
        for (let i = 0; i < animated.length; i++) animated[i].userData.update(dt, t);
        // Rover-Fahrposition spiegeln, damit die Kollision dem Fahrzeug folgt.
        for (let i = 0; i < obstacles.length; i++) {
          const ob = obstacles[i];
          if (ob.kind === 'rover' && ob.group) { ob.x = ob.group.position.x; ob.z = ob.group.position.z; }
        }
        // Dynamische Solids (Rover-Wanne, Sitz, Chassis-Blocker) nachführen.
        for (let i = 0; i < solids.length; i++) {
          const s = solids[i];
          if (!s.dyn) continue;
          const g = s.dyn.group, yaw = g.rotation.y || 0, c = Math.cos(yaw), sn = Math.sin(yaw);
          s.x = g.position.x + s.dyn.lx * c + s.dyn.lz * sn;
          s.z = g.position.z - s.dyn.lx * sn + s.dyn.lz * c;
          s.yaw = yaw + s.dyn.yawLocal;
          if (s.shape === 'box') s.top = g.position.y + s.dyn.localTop;
          else if (s.shape === 'ramp') s.y0 = g.position.y + s.dyn.localY0;
        }
      }
    };
  }

  window.MoonBase = { build: build, placement: { BASES: BASES, MARKERS: MARKERS, ROCKS: ROCKS } };
})();