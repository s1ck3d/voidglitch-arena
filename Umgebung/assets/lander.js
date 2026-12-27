/* Landefähre mit Stützen: achteckiger Abstiegsträger, Kabine, Leitwerk,
   vier Landestützen mit Trittleiter. Betretbar (Ausstieg unten), Sitz im Flugwerk.
   Ursprung: unten in der Mitte (Trittenfuß = y 0). */
(function () {
  'use strict';

  window.MOON_ASSETS = window.MOON_ASSETS || {};
  window.MOON_ASSETS['lander'] = function (THREE, opts) {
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
    group.name = 'Landefähre';

    // --- Landestützen: 4 schräg abgestellte Beine mit Fußplatten
    var legMat = std(METAL, { roughness: 0.6, metalness: 0.55 });
    var footMat = std(INK);
    var legGeo = new THREE.CylinderGeometry(0.11, 0.16, 2.6, 6);
    var footGeo = new THREE.CylinderGeometry(0.5, 0.6, 0.14, 8);
    for (var i = 0; i < 4; i++) {
      var a = Math.PI / 4 + i * Math.PI / 2;
      var leg = new THREE.Mesh(legGeo, legMat);
      leg.position.set(Math.sin(a) * 1.7, 1.3, Math.cos(a) * 1.7);
      leg.rotation.z = -Math.sin(a) * 0.5;
      leg.rotation.x = Math.cos(a) * 0.5;
      leg.castShadow = true;
      group.add(leg);
      var foot = new THREE.Mesh(footGeo, footMat);
      foot.position.set(Math.sin(a) * 2.35, 0.07, Math.cos(a) * 2.35);
      foot.castShadow = foot.receiveShadow = true;
      group.add(foot);
    }

    // --- Abstiegsträger: oktogonaler Rumpf + Triebwerksdüse darunter
    var descent = new THREE.Mesh(new THREE.CylinderGeometry(1.7, 2.0, 1.5, 8), std(IVORY, { roughness: 0.8 }));
    descent.position.y = 2.35;
    descent.castShadow = descent.receiveShadow = true;
    group.add(descent);

    var nozzle = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.85, 0.9, 8, 1, true), std(INK, { side: THREE.DoubleSide }));
    nozzle.position.y = 1.25;
    nozzle.castShadow = true;
    group.add(nozzle);
    var nozzleGlowMat = std(CORAL, { emissive: CORAL, emissiveIntensity: 0.9 });
    var nozzleGlow = new THREE.Mesh(new THREE.CylinderGeometry(0.4, 0.4, 0.08, 8), nozzleGlowMat);
    nozzleGlow.position.y = 1.0;
    group.add(nozzleGlow);
    blinkers.push({ mat: nozzleGlowMat, speed: 1.8, phase: 0, base: 0.9 });

    // Korall-Streifen am Träger
    var stripe = new THREE.Mesh(new THREE.CylinderGeometry(1.74, 1.74, 0.16, 8), std(CORAL, { emissive: CORAL, emissiveIntensity: 0.35 }));
    stripe.position.y = 2.7;
    group.add(stripe);

    // --- Kabine oben: Kuppel mit Frontscheibe
    var cabin = new THREE.Mesh(new THREE.SphereGeometry(1.25, 12, 7, 0, Math.PI * 2, 0, Math.PI / 2), std(IVORY, { roughness: 0.85, metalness: 0.15 }));
    cabin.position.y = 3.1;
    cabin.castShadow = true;
    group.add(cabin);
    var windowMat = std(INK, { emissive: CYAN, emissiveIntensity: 0.9, roughness: 0.3 });
    var win = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.5, 0.1, 10), windowMat);
    win.position.set(0, 3.55, 1.05);
    win.rotation.x = Math.PI / 2 - 0.35;
    group.add(win);
    blinkers.push({ mat: windowMat, speed: 0.8, phase: 2.0, base: 0.9 });

    // Pilotensitz in der Kabine (Einstieg über die Luke hinten)
    var seat = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.5, 0.7), std(PETROL));
    seat.position.set(0, 3.15, -0.1);
    group.add(seat);
    var seatBack = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.7, 0.15), std(PETROL));
    seatBack.position.set(0, 3.6, -0.45);
    group.add(seatBack);

    // Luke hinten (offener Rahmen, coral)
    var hatch = new THREE.Mesh(new THREE.TorusGeometry(0.55, 0.07, 5, 10), std(CORAL, { emissive: CORAL, emissiveIntensity: 0.4 }));
    hatch.position.set(0, 3.2, -1.15);
    group.add(hatch);

    // --- Antenne + Blinklicht auf dem Dach
    var mast = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.05, 0.9, 5), legMat);
    mast.position.y = 4.5;
    group.add(mast);
    var beaconMat = std(CORAL, { emissive: CORAL, emissiveIntensity: 1.5 });
    var beacon = new THREE.Mesh(new THREE.SphereGeometry(0.13, 7, 5), beaconMat);
    beacon.position.y = 5.0;
    group.add(beacon);
    blinkers.push({ mat: beaconMat, speed: 2.5, phase: 0.5, base: 1.5 });

    // --- Trittleiter vorne (+z) vom Boden bis zur Trägerplattform
    var railMat = std(PETROL, { roughness: 0.55, metalness: 0.5 });
    for (var s = -1; s <= 1; s += 2) {
      var rail = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 3.0, 5), railMat);
      rail.position.set(s * 0.35, 1.5, 2.35);
      rail.rotation.x = 0.28;
      rail.castShadow = true;
      group.add(rail);
    }
    var rungGeo = new THREE.CylinderGeometry(0.035, 0.035, 0.7, 5);
    for (var rung = 0; rung < 6; rung++) {
      var r = new THREE.Mesh(rungGeo, railMat);
      r.rotation.z = Math.PI / 2;
      r.position.set(0, 0.45 + rung * 0.5, 2.35 - (0.45 + rung * 0.5) * 0.285);
      group.add(r);
    }

    group.scale.setScalar(scale);
    panelize(group, 2);
    group.userData.tris = countTris(group);
    group.userData.interaction = {
      kind: 'ship',
      prompt: 'Landefähre besteigen',
      enterPoints: [
        { pos: [0, 0.05, 2.9], label: 'Leiter unten' },
        { pos: [0, 1.7, 2.0], label: 'Trägerplattform' },
        { pos: [0, 3.1, -1.6], label: 'Kabine hinten (Luke)' }
      ],
      seat: { pos: [0, 3.55, -0.1], yaw: Math.PI }, // nach vorne zur Scheibe
      exit: { pos: [0, 0, 3.4] },
      consoles: [
        { pos: [0.8, 3.4, 0.7], label: 'Steuerpult' }
      ],
      lights: blinkers.length
    };

    group.userData.update = function (dt, t) {
      for (var i = 0; i < blinkers.length; i++) {
        var b = blinkers[i];
        b.mat.emissiveIntensity = b.base * (0.3 + 0.7 * Math.max(0, Math.sin(t * b.speed + b.phase)));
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