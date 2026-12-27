/* Rover: offenes Chassis mit 6 Rädern, Sitz, Steuerstand, Scheinwerfern.
   Fahrbar gedacht (Einbau kann Räder rotieren / Gruppe bewegen).
   Ursprung: unten in der Mitte (Reifensohle = y 0), Fahrtrichtung +z. */
(function () {
  'use strict';

  window.MOON_ASSETS = window.MOON_ASSETS || {};
  window.MOON_ASSETS['rover'] = function (THREE, opts) {
    opts = opts || {};
    var scale = opts.scale || 1;
    var blinkers = [];

    var IVORY = 0x7c8b89, INK = 0x07141a, PETROL = 0x1f6a72,
        CORAL = 0xff6a3d, CYAN = 0x5ff5e1, METAL = 0x17343d;

    function std(color, extra) {
      return new THREE.MeshStandardMaterial(Object.assign({
        color: color, roughness: 0.7, metalness: 0.4, flatShading: true
      }, extra || {}));
    }

    // Prozedurale Stahl-Panel-Textur (GCNoise) auf strukturellen Teilen: alle
    // Standard-Materialien ohne Emissive, ohne eigene Textur und ohne
    // Gummiteile (roughness > 0.9, also die Reifen). Glow-/Schirm-Teile bleiben glatt.
    function panelize(group, repeat) {
      if (!window.GCNoise) return;
      var panel = GCNoise.steelPanel(THREE, repeat);
      group.traverse(function (o) {
        if (!o.isMesh && !o.isInstancedMesh) return;
        var m = o.material;
        if (!m || !m.isMeshStandardMaterial || m.map) return;
        if (m.emissive && (m.emissive.r + m.emissive.g + m.emissive.b) > 0) return;
        if (m.roughness != null && m.roughness > 0.9) return;
        m.map = panel.map;
        m.normalMap = panel.normalMap;
        m.roughnessMap = panel.roughnessMap || null;
        m.normalScale = new THREE.Vector2(0.55, 0.55);
        m.needsUpdate = true;
      });
    }

    var group = new THREE.Group();
    group.name = 'Mondrover';

    // --- Chassis: flacher Rumpf + Stoßfänger
    var hull = new THREE.Mesh(new THREE.BoxGeometry(1.7, 0.5, 3.0), std(IVORY, { roughness: 0.8 }));
    hull.position.y = 0.75;
    hull.castShadow = hull.receiveShadow = true;
    group.add(hull);

    var bumper = new THREE.Mesh(new THREE.BoxGeometry(1.8, 0.16, 0.2), std(CORAL, { emissive: CORAL, emissiveIntensity: 0.3 }));
    bumper.position.set(0, 0.62, 1.55);
    group.add(bumper);

    // --- 6 Räder: seitliche Anordnung, store Reifen mit Felge
    var tireMat = std(INK, { roughness: 0.95, metalness: 0.05 });
    var hubMat = std(PETROL, { roughness: 0.5, metalness: 0.6 });
    var tireGeo = new THREE.CylinderGeometry(0.42, 0.42, 0.32, 12);
    var hubGeo = new THREE.CylinderGeometry(0.18, 0.18, 0.36, 8);
    var wheels = [];
    var wheelX = [-1.0, 1.0], wheelZ = [1.05, 0, -1.05];
    for (var sx = 0; sx < 2; sx++) {
      for (var wz = 0; wz < 3; wz++) {
        var wg = new THREE.Group();
        var tire = new THREE.Mesh(tireGeo, tireMat);
        tire.rotation.z = Math.PI / 2; // Achse in x-Richtung
        tire.castShadow = true;
        wg.add(tire);
        var hub = new THREE.Mesh(hubGeo, hubMat);
        hub.rotation.z = Math.PI / 2;
        wg.add(hub);
        wg.position.set(wheelX[sx], 0.42, wheelZ[wz]);
        group.add(wg);
        wheels.push(wg);
      }
    }

    // --- Sitz + Steuerstand hinten-mittig
    var seatBase = new THREE.Mesh(new THREE.BoxGeometry(0.8, 0.22, 0.8), std(PETROL));
    seatBase.position.set(0, 1.1, -0.55);
    seatBase.castShadow = true;
    group.add(seatBase);
    var seatBack = new THREE.Mesh(new THREE.BoxGeometry(0.8, 0.75, 0.18), std(PETROL));
    seatBack.position.set(0, 1.5, -0.95);
    seatBack.castShadow = true;
    group.add(seatBack);

    var dash = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.4, 0.35), std(METAL));
    dash.position.set(0, 1.25, 0.55);
    dash.rotation.x = -0.25;
    dash.castShadow = true;
    group.add(dash);
    var screenMat = std(INK, { emissive: CYAN, emissiveIntensity: 1.1, roughness: 0.3 });
    var screen = new THREE.Mesh(new THREE.PlaneGeometry(0.8, 0.28), screenMat);
    screen.position.set(0, 1.32, 0.74);
    screen.rotation.x = -0.25;
    group.add(screen);
    blinkers.push({ mat: screenMat, speed: 1.1, phase: 0, base: 1.1 });

    // --- Scheinwerfer: 2 Leuchtkugeln vorne + eine einzige PointLight (sparsam)
    var lampMat = std(CYAN, { emissive: 0xbffcf2, emissiveIntensity: 1.6, roughness: 0.25 });
    var lampGeo = new THREE.SphereGeometry(0.13, 8, 6);
    for (var s = -1; s <= 1; s += 2) {
      var lamp = new THREE.Mesh(lampGeo, lampMat);
      lamp.position.set(s * 0.6, 1.15, 1.55);
      group.add(lamp);
    }
    var headlight = new THREE.PointLight(0x9df3e8, 8, 9, 2);
    headlight.position.set(0, 1.2, 1.8);
    group.add(headlight);

    // --- Heck: Antenne + Korall-Blinker + Reservekanister
    var mast = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.045, 1.1, 5), hubMat);
    mast.position.set(-0.6, 1.75, -1.2);
    mast.castShadow = true;
    group.add(mast);
    var beaconMat = std(CORAL, { emissive: CORAL, emissiveIntensity: 1.4 });
    var beacon = new THREE.Mesh(new THREE.SphereGeometry(0.1, 7, 5), beaconMat);
    beacon.position.set(-0.6, 2.35, -1.2);
    group.add(beacon);
    blinkers.push({ mat: beaconMat, speed: 2.8, phase: 1.2, base: 1.4 });

    var tank = new THREE.Mesh(new THREE.CapsuleGeometry(0.22, 0.5, 3, 8), std(METAL));
    tank.rotation.z = Math.PI / 2;
    tank.position.set(0.45, 1.15, -1.35);
    tank.castShadow = true;
    group.add(tank);

    // Trittbrett zum Einsteigen (seitlich)
    var board = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.1, 1.4), std(INK));
    board.position.set(1.05, 0.35, -0.4);
    board.receiveShadow = true;
    group.add(board);

    group.scale.setScalar(scale);
    panelize(group, 2);
    group.userData.tris = countTris(group);
    group.userData.interaction = {
      kind: 'vehicle',
      prompt: 'Rover besteigen',
      enterPoints: [
        { pos: [1.5, 0.1, -0.4], label: 'Einstieg seitlich (Trittbrett)' },
        { pos: [0, 0.1, 2.2], label: 'Front' }
      ],
      seat: { pos: [0, 1.45, -0.55], yaw: Math.PI }, // sitzt nach vorne (+z) gerichtet
      exit: { pos: [1.8, 0, -0.4] },
      consoles: [
        { pos: [0, 1.55, 0.75], label: 'Steuerstand' }
      ],
      wheels: wheels, // Einbau kann hier radeln: wheel.rotation.x += dt * speed
      headlight: headlight,
      lights: blinkers.length
    };

    group.userData.update = function (dt, t) {
      for (var i = 0; i < blinkers.length; i++) {
        var b = blinkers[i];
        b.mat.emissiveIntensity = b.base * (0.3 + 0.7 * Math.max(0, Math.sin(t * b.speed + b.phase)));
      }
      // Räder drehen sich nur, wenn der Einbau speed setzt:
      if (group.userData.speed) {
        for (var w = 0; w < wheels.length; w++) wheels[w].rotation.x += dt * group.userData.speed;
      }
    };

    return group;
  };

  function countTris(group) {
    var n = 0;
    group.traverse(function (o) {
      if (o.isMesh && o.geometry) {
        var g = o.geometry;
        var per = g.index ? g.index.count / 3 : g.attributes.position.count / 3;
        n += per * (o.isInstancedMesh ? o.count : 1);
      }
    });
    return Math.round(n);
  }
})();