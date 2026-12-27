/* Mondbasis-Habitat: Kuppel, Schleuse, Bullaugen, Solarpaneele, blinkende Lichter.
   Muster: window.MOON_ASSETS['id'] = function(THREE, opts) -> THREE.Group
   Ursprung: unten in der Mitte (Boden = y 0). Stil wie Umgebung/terrain.js. */
(function () {
  'use strict';

  window.MOON_ASSETS = window.MOON_ASSETS || {};
  window.MOON_ASSETS['habitat-dome'] = function (THREE, opts) {
    opts = opts || {};
    var scale = opts.scale || 1;
    var blinkers = [];

    var IVORY = 0x7c8b89, INK = 0x07141a, PETROL = 0x1f6a72,
        CORAL = 0xff6a3d, CYAN = 0x5ff5e1, METAL = 0x17343d;

    function std(color, extra) {
      return new THREE.MeshStandardMaterial(Object.assign({
        color: color, roughness: 0.75, metalness: 0.35, flatShading: true
      }, extra || {}));
    }

    // Prozedurale Stahl-Panel-Textur (GCNoise) auf strukturellen Teilen: alle
    // Standard-Materialien ohne Emissive, ohne eigene Textur und ohne
    // Gummiteile (roughness > 0.9). Glow-/Schirm-Teile bleiben glatt.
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
    group.name = 'Habitat-Kuppel';

    // Sockelring
    var base = new THREE.Mesh(new THREE.CylinderGeometry(4.3, 4.6, 0.55, 16), std(METAL, { roughness: 0.8 }));
    base.position.y = 0.275;
    base.castShadow = base.receiveShadow = true;
    group.add(base);

    // Hauptkuppel (halbe Kugel, niedrigesPolygon)
    var dome = new THREE.Mesh(new THREE.SphereGeometry(3.7, 16, 8, 0, Math.PI * 2, 0, Math.PI / 2), std(IVORY, { roughness: 0.85, metalness: 0.15 }));
    dome.position.y = 0.55;
    dome.castShadow = dome.receiveShadow = true;
    group.add(dome);

    // Kuppelrippen: 4 gebogene Streben aus Zylinderstücken
    var ribMat = std(PETROL, { roughness: 0.6, metalness: 0.5 });
    for (var r = 0; r < 4; r++) {
      var rib = new THREE.Mesh(new THREE.TorusGeometry(3.72, 0.07, 5, 14, Math.PI), ribMat);
      rib.rotation.y = r * Math.PI / 4; // Halbkreis steht aufrecht in der XY-Ebene
      rib.position.y = 0.55;
      rib.castShadow = true;
      group.add(rib);
    }

    // Schleuse vorne (+z): Rahmen + Tür mit Cyan-Glow
    var airlock = new THREE.Group();
    var frame = new THREE.Mesh(new THREE.BoxGeometry(1.7, 1.9, 0.9), std(METAL));
    frame.position.y = 0.95;
    frame.castShadow = frame.receiveShadow = true;
    airlock.add(frame);
    var door = new THREE.Mesh(new THREE.BoxGeometry(1.1, 1.5, 0.1), std(INK, { emissive: CYAN, emissiveIntensity: 0.55, roughness: 0.4 }));
    door.position.set(0, 0.95, 0.46);
    airlock.add(door);
    var trim = new THREE.Mesh(new THREE.TorusGeometry(0.62, 0.05, 5, 12), std(CORAL, { emissive: CORAL, emissiveIntensity: 0.4 }));
    trim.position.set(0, 0.95, 0.5);
    airlock.add(trim);
    // Stufe vor der Schleuse
    var step = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.18, 0.7), std(INK));
    step.position.set(0, 0.09, 0.85);
    step.receiveShadow = true;
    airlock.add(step);
    airlock.position.set(0, 0.28, 3.55);
    group.add(airlock);

    // Bullaugen: 5 kleine leuchtende Scheiben am Kuppelrand
    var portMat = std(INK, { emissive: CYAN, emissiveIntensity: 0.8, roughness: 0.3 });
    var portGeo = new THREE.CylinderGeometry(0.28, 0.28, 0.12, 10);
    for (var p = 0; p < 5; p++) {
      var a = -Math.PI * 0.35 + p * (Math.PI * 0.7 / 4); // Bogen um die Front, ohne Schleuse
      var port = new THREE.Mesh(portGeo, portMat);
      port.position.set(Math.sin(a) * 3.55, 1.7, Math.cos(a) * 3.55);
      port.lookAt(0, 1.7, 0);
      port.rotateX(Math.PI / 2);
      group.add(port);
    }

    // Solarpaneele: zwei geneigte Flächen an der Rückseite
    var panelMat = std(0x10222c, { emissive: PETROL, emissiveIntensity: 0.25, roughness: 0.35, metalness: 0.6 });
    for (var s = -1; s <= 1; s += 2) {
      var arm = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 1.6, 6), ribMat);
      arm.position.set(s * 3.1, 1.6, -2.2);
      arm.rotation.z = s * -0.5;
      arm.castShadow = true;
      group.add(arm);
      var panel = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.08, 1.7), panelMat);
      panel.position.set(s * 4.1, 2.35, -2.6);
      panel.rotation.z = s * -0.45;
      panel.rotation.x = 0.15;
      panel.castShadow = panel.receiveShadow = true;
      group.add(panel);
    }

    // Dachlaterne + Mast mit blinkendem Korall-Licht
    var mast = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.07, 1.4, 6), ribMat);
    mast.position.y = 4.6;
    mast.castShadow = true;
    group.add(mast);
    var beaconMat = std(CORAL, { emissive: CORAL, emissiveIntensity: 1.4 });
    var beacon = new THREE.Mesh(new THREE.SphereGeometry(0.16, 8, 6), beaconMat);
    beacon.position.y = 5.35;
    group.add(beacon);
    blinkers.push({ mat: beaconMat, speed: 2.2, phase: 0, base: 1.4 });

    // Zwei Bodenlichter an der Schleuse, ebenfalls blinkend (versetzt)
    for (var l = -1; l <= 1; l += 2) {
      var lampMat = std(CYAN, { emissive: CYAN, emissiveIntensity: 1.0 });
      var lamp = new THREE.Mesh(new THREE.SphereGeometry(0.1, 6, 5), lampMat);
      lamp.position.set(l * 1.1, 1.35, 4.15);
      group.add(lamp);
      blinkers.push({ mat: lampMat, speed: 1.3, phase: l > 0 ? 0 : Math.PI, base: 1.0 });
    }

    // Innenraum Andeutung: Sitzbank + Konsole sichtbar durch die offene Schleuse
    var bench = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.35, 0.6), std(PETROL));
    bench.position.set(0, 0.5, -1.6);
    bench.castShadow = true;
    group.add(bench);
    var consoleBox = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.7, 0.5), std(METAL));
    consoleBox.position.set(1.9, 0.65, 1.2);
    consoleBox.rotation.y = -0.6;
    consoleBox.castShadow = true;
    group.add(consoleBox);
    var screenMat = std(INK, { emissive: CYAN, emissiveIntensity: 1.1, roughness: 0.3 });
    var screen = new THREE.Mesh(new THREE.PlaneGeometry(0.7, 0.4), screenMat);
    screen.position.set(1.9, 1.02, 1.46);
    screen.rotation.x = -0.25;
    group.add(screen);
    blinkers.push({ mat: screenMat, speed: 0.7, phase: 1.0, base: 1.1 });

    group.scale.setScalar(scale);
    panelize(group, 2);

    group.userData.tris = countTris(group);
    group.userData.interaction = {
      kind: 'base',
      prompt: 'Habitat betreten',
      enterPoints: [
        { pos: [0, 0.28, 4.6], label: 'Schleuse' },
        { pos: [0, 0.55, 2.8], label: 'Luiz' }
      ],
      seat: { pos: [0, 0.85, -1.6], yaw: 0 },
      exit: { pos: [0, 0, 5.4] },
      consoles: [
        { pos: [1.9, 1.05, 1.6], label: 'Lebenserhaltung' },
        { pos: [-2.2, 1.05, -0.8], label: 'Strom / Solar' }
      ],
      lights: blinkers.length
    };

    group.userData.update = function (dt, t) {
      for (var i = 0; i < blinkers.length; i++) {
        var b = blinkers[i];
        b.mat.emissiveIntensity = b.base * (0.35 + 0.65 * Math.max(0, Math.sin(t * b.speed + b.phase)));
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