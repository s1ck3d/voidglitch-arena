/* Antennen-/Radarturm: Gittermast, Parabol-Schüssel, blinkendes Korall-Licht,
   Bedienkonsole am Fuß. Ursprung: unten in der Mitte (Mittelfuß = y 0). */
(function () {
  'use strict';

  window.MOON_ASSETS = window.MOON_ASSETS || {};
  window.MOON_ASSETS['radar-tower'] = function (THREE, opts) {
    opts = opts || {};
    var scale = opts.scale || 1;
    var blinkers = [];

    var IVORY = 0x7c8b89, INK = 0x07141a, PETROL = 0x1f6a72,
        CORAL = 0xff6a3d, CYAN = 0x5ff5e1, METAL = 0x17343D;

    function std(color, extra) {
      return new THREE.MeshStandardMaterial(Object.assign({
        color: color, roughness: 0.7, metalness: 0.4, flatShading: true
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
    group.name = 'Radarturm';

    var legMat = std(PETROL, { roughness: 0.6, metalness: 0.5 });
    var H = 7.0; // masthöhe

    // --- Fundament + 4 Beine mit X-Streben (Gittermast)
    var foot = new THREE.Mesh(new THREE.CylinderGeometry(1.5, 1.7, 0.35, 8), std(METAL));
    foot.position.y = 0.175;
    foot.castShadow = foot.receiveShadow = true;
    group.add(foot);

    var legGeo = new THREE.CylinderGeometry(0.07, 0.1, H, 5);
    var spread = 1.15; // Fußabstand zur Mitte
    for (var i = 0; i < 4; i++) {
      var a = Math.PI / 4 + i * Math.PI / 2;
      var leg = new THREE.Mesh(legGeo, legMat);
      leg.position.set(Math.sin(a) * spread * 0.55, H / 2 + 0.3, Math.cos(a) * spread * 0.55);
      leg.rotation.z = -Math.sin(a) * 0.09;
      leg.rotation.x = Math.cos(a) * 0.09;
      leg.castShadow = true;
      group.add(leg);
    }
    // Querstreben in 3 Höhen
    var braceGeo = new THREE.CylinderGeometry(0.035, 0.035, spread * 1.55, 4);
    for (var level = 0; level < 3; level++) {
      var y = 1.4 + level * 2.2;
      var w = spread * (0.55 - level * 0.06);
      for (var b = 0; b < 4; b++) {
        var ba = Math.PI / 4 + b * Math.PI / 2;
        var brace = new THREE.Mesh(braceGeo, legMat);
        brace.position.set(Math.sin(ba) * w * 0.7, y, Math.cos(ba) * w * 0.7);
        brace.rotation.z = Math.PI / 2;
        brace.rotation.y = -ba;
        brace.castShadow = true;
        group.add(brace);
      }
    }

    // --- Plattform oben
    var deck = new THREE.Mesh(new THREE.CylinderGeometry(1.15, 1.15, 0.18, 10), std(IVORY, { roughness: 0.8 }));
    deck.position.y = H + 0.4;
    deck.castShadow = deck.receiveShadow = true;
    group.add(deck);
    var rail = new THREE.Mesh(new THREE.TorusGeometry(1.1, 0.04, 4, 12), legMat);
    rail.rotation.x = Math.PI / 2;
    rail.position.y = H + 0.95;
    group.add(rail);

    // --- Parabol-Schüssel: Kugelkalotte, leicht geneigt, mit Feed-Stange
    var dishGroup = new THREE.Group();
    var dish = new THREE.Mesh(new THREE.SphereGeometry(1.35, 14, 8, 0, Math.PI * 2, 0, Math.PI / 3.2), std(IVORY, { roughness: 0.75, side: THREE.DoubleSide }));
    dish.rotation.x = Math.PI; // Schüssel nach oben/offen
    dish.castShadow = true;
    dishGroup.add(dish);
    var feed = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 1.1, 5), legMat);
    feed.position.y = 0.75;
    dishGroup.add(feed);
    var feedHead = new THREE.Mesh(new THREE.SphereGeometry(0.1, 6, 5), std(CORAL, { emissive: CORAL, emissiveIntensity: 0.6 }));
    feedHead.position.y = 1.3;
    dishGroup.add(feedHead);
    var yoke = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.12, 0.8, 6), legMat);
    yoke.position.y = -0.3;
    dishGroup.add(yoke);
    dishGroup.position.y = H + 1.35;
    dishGroup.rotation.x = -0.5; // zur "Himmelsmitte" geneigt
    group.add(dishGroup);

    // --- Blinkendes Korall-Licht auf dem Mast
    var beaconMat = std(CORAL, { emissive: CORAL, emissiveIntensity: 1.6 });
    var beacon = new THREE.Mesh(new THREE.SphereGeometry(0.14, 7, 5), beaconMat);
    beacon.position.y = H + 2.35;
    group.add(beacon);
    blinkers.push({ mat: beaconMat, speed: 2.0, phase: 0, base: 1.6 });
    var mastTip = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.05, 1.0, 5), legMat);
    mastTip.position.y = H + 1.9;
    group.add(mastTip);

    // --- Bedienkonsole am Fuß (Vorderseite +z)
    var consoleBox = new THREE.Mesh(new THREE.BoxGeometry(1.0, 0.85, 0.55), std(METAL));
    consoleBox.position.set(0, 0.75, 1.35);
    consoleBox.castShadow = consoleBox.receiveShadow = true;
    group.add(consoleBox);
    var screenMat = std(INK, { emissive: CYAN, emissiveIntensity: 1.2, roughness: 0.3 });
    var screen = new THREE.Mesh(new THREE.PlaneGeometry(0.8, 0.45), screenMat);
    screen.position.set(0, 1.0, 1.64);
    screen.rotation.x = -0.35;
    group.add(screen);
    blinkers.push({ mat: screenMat, speed: 0.9, phase: 1.5, base: 1.2 });
    // Knopfzeile
    var knobMat = std(CORAL, { emissive: CORAL, emissiveIntensity: 0.8 });
    for (var k = 0; k < 3; k++) {
      var knob = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.06, 6), knobMat);
      knob.rotation.x = Math.PI / 2;
      knob.position.set(-0.25 + k * 0.25, 0.62, 1.64);
      group.add(knob);
    }
    blinkers.push({ mat: knobMat, speed: 3.1, phase: 0.7, base: 0.8 });

    // Leiter zur Plattform (hinten)
    var railMat2 = std(IVORY, { roughness: 0.6, metalness: 0.5 });
    for (var s = -1; s <= 1; s += 2) {
      var rl = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, H + 0.6, 5), railMat2);
      rl.position.set(s * 0.3, (H + 0.6) / 2 + 0.2, -1.05);
      rl.castShadow = true;
      group.add(rl);
    }
    var rungGeo = new THREE.CylinderGeometry(0.03, 0.03, 0.6, 4);
    for (var rung = 0; rung < 10; rung++) {
      var rr = new THREE.Mesh(rungGeo, railMat2);
      rr.rotation.z = Math.PI / 2;
      rr.position.set(0, 0.8 + rung * 0.68, -1.05);
      group.add(rr);
    }

    group.scale.setScalar(scale);
    panelize(group, 2);
    group.userData.tris = countTris(group);
    group.userData.interaction = {
      kind: 'structure',
      prompt: 'Radarkonsole benutzen',
      enterPoints: [
        { pos: [0, 0, 2.1], label: 'Konsole bedsichtigen' },
        { pos: [0, 0.35, -1.5], label: 'Leiter unten' },
        { pos: [0, H + 0.5, -0.8], label: 'Plattform' }
      ],
      seat: null,
      exit: { pos: [0, 0, 2.4] },
      consoles: [
        { pos: [0, 1.25, 1.75], label: 'Radarscan starten' },
        { pos: [0.9, 1.0, 1.2], label: 'Signale justieren' }
      ],
      dish: dishGroup, // Einbau kann dish.rotation.y animieren
      lights: blinkers.length
    };

    group.userData.update = function (dt, t) {
      for (var i = 0; i < blinkers.length; i++) {
        var b = blinkers[i];
        b.mat.emissiveIntensity = b.base * (0.3 + 0.7 * Math.max(0, Math.sin(t * b.speed + b.phase)));
      }
      if (group.userData.dishSpin) dishGroup.rotation.y += dt * group.userData.dishSpin;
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