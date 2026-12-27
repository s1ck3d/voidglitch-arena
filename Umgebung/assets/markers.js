/* Markierungsset: Fahne (Korall), Bake (Cyan, blinkend), Wegweiser (Pfeil).
   Jedes Teil ist auch einzeln über window.MOON_ASSETS['marker-fahne'|'marker-bake'|'marker-wegweiser'] verfügbar.
   Ursprung: unten in der Mitte (Boden = y 0). */
(function () {
  'use strict';

  window.MOON_ASSETS = window.MOON_ASSETS || {};

  var IVORY = 0x7c8b89, INK = 0x07141a, PETROL = 0x1f6a72,
      CORAL = 0xff6a3d, CYAN = 0x5ff5e1, METAL = 0x17343d;

  function std(THREE, color, extra) {
    return new THREE.MeshStandardMaterial(Object.assign({
      color: color, roughness: 0.7, metalness: 0.4, flatShading: true
    }, extra || {}));
  }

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

  // Prozedurale Stahl-Panel-Textur (GCNoise) auf strukturellen Teilen: alle
  // Standard-Materialien ohne Emissive, ohne eigene Textur und ohne
  // Gummiteile (roughness > 0.9). Glow-/Tuch-Teile bleiben hier glatt bzw.
  // bekommen separat eine Gewebe-Textur (siehe flag()).
  function panelize(THREE, group, repeat) {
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

  // --- Fahne: Mast + gewelltes Tuch
  function flag(THREE, opts) {
    opts = opts || {};
    var group = new THREE.Group();
    group.name = 'Fahne';
    var pole = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.06, 3.0, 6), std(THREE, IVORY, { metalness: 0.55 }));
    pole.position.y = 1.5;
    pole.castShadow = true;
    group.add(pole);
    var finial = new THREE.Mesh(new THREE.SphereGeometry(0.09, 6, 5), std(THREE, CORAL, { emissive: CORAL, emissiveIntensity: 0.5 }));
    finial.position.y = 3.05;
    group.add(finial);
    // Tuch: Plane mit leichter Wellung über Positionen
    var clothGeo = new THREE.PlaneGeometry(1.5, 0.9, 8, 3);
    var pos = clothGeo.attributes.position;
    for (var i = 0; i < pos.count; i++) {
      var x = pos.getX(i);
      pos.setZ(i, Math.sin(x * 3.2) * 0.12);
    }
    clothGeo.computeVertexNormals();
    var cloth = new THREE.Mesh(clothGeo, std(THREE, CORAL, { emissive: CORAL, emissiveIntensity: 0.25, roughness: 0.85, side: THREE.DoubleSide }));
    cloth.position.set(0.78, 2.5, 0);
    cloth.castShadow = true;
    group.add(cloth);
    // Gewebe-Textur (GCNoise.cloth) auf dem Fahnen-Tuch: sichtbares Webtmuster.
    if (window.GCNoise) {
      var weave = GCNoise.cloth(THREE, 2);
      cloth.material.map = weave.map;
      cloth.material.normalMap = weave.normalMap;
      cloth.material.normalScale = new THREE.Vector2(0.6, 0.6);
      cloth.material.needsUpdate = true;
    }
    var base = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.38, 0.15, 8), std(THREE, INK));
    base.position.y = 0.075;
    base.receiveShadow = true;
    group.add(base);

    panelize(THREE, group, 2);
    group.userData.tris = countTris(group);
    group.userData.interaction = {
      kind: 'marker', prompt: 'Fahne pflanzen',
      enterPoints: [{ pos: [0, 0, 0.5], label: 'Position' }],
      seat: null, exit: null, consoles: []
    };
    group.userData.update = function (dt, t) {
      clothGeo.attributes.position.needsUpdate = true;
      cloth.rotation.y = Math.sin(t * 0.8) * 0.15; // sanft wehen
    };
    return group;
  }

  // --- Bake: kurze Säule mit cyan leuchtendem Ring, blinkt
  function bake(THREE, opts) {
    opts = opts || {};
    var group = new THREE.Group();
    group.name = 'Bake';
    var post = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.2, 1.1, 8), std(THREE, METAL, { metalness: 0.5 }));
    post.position.y = 0.55;
    post.castShadow = post.receiveShadow = true;
    group.add(post);
    var ringMat = std(THREE, CYAN, { emissive: CYAN, emissiveIntensity: 1.3 });
    var ring = new THREE.Mesh(new THREE.TorusGeometry(0.26, 0.05, 5, 14), ringMat);
    ring.rotation.x = Math.PI / 2;
    ring.position.y = 1.15;
    group.add(ring);
    var capMat = std(THREE, CYAN, { emissive: CYAN, emissiveIntensity: 1.0 });
    var cap = new THREE.Mesh(new THREE.SphereGeometry(0.11, 7, 5), capMat);
    cap.position.y = 1.32;
    group.add(cap);
    var base = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.42, 0.12, 8), std(THREE, INK));
    base.position.y = 0.06;
    base.receiveShadow = true;
    group.add(base);

    panelize(THREE, group, 2);
    group.userData.tris = countTris(group);
    group.userData.interaction = {
      kind: 'marker', prompt: 'Bake aktivieren',
      enterPoints: [{ pos: [0, 0, 0.6], label: 'Position' }],
      seat: null, exit: null,
      consoles: [{ pos: [0, 1.1, 0.3], label: 'Bake umschalten' }]
    };
    group.userData.update = function (dt, t) {
      var pulse = 0.35 + 0.65 * Math.max(0, Math.sin(t * 2.4));
      ringMat.emissiveIntensity = 1.3 * pulse;
      capMat.emissiveIntensity = 1.0 * pulse;
    };
    return group;
  }

  // --- Wegweiser: Pfahl mit zwei Pfeiltäfelchen
  function signpost(THREE, opts) {
    opts = opts || {};
    var group = new THREE.Group();
    group.name = 'Wegweiser';
    var post = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.09, 2.2, 6), std(THREE, PETROL, { metalness: 0.5 }));
    post.position.y = 1.1;
    post.castShadow = true;
    group.add(post);
    // Pfeiltäfelchen: Box + Kegelspitze, als Gruppe drehbar
    function board(color, y, rotY, emissiveI) {
      var g = new THREE.Group();
      var b = new THREE.Mesh(new THREE.BoxGeometry(1.3, 0.34, 0.07), std(THREE, color, { emissive: color, emissiveIntensity: emissiveI || 0.2 }));
      b.position.set(0.5, y, 0);
      b.castShadow = true;
      var tip = new THREE.Mesh(new THREE.ConeGeometry(0.24, 0.35, 4), b.material);
      // Euler-Reihenfolge XYZ: z dreht die Achse auf +x, x dreit die 4-Kant-Flächen
      tip.rotation.set(Math.PI / 4, 0, -Math.PI / 2);
      tip.position.set(0.82, y, 0);
      tip.castShadow = true;
      g.add(b);
      g.add(tip);
      g.rotation.y = rotY;
      return g;
    }
    var b1 = board(CORAL, 1.85, 0.35, 0.3);
    var b2 = board(CYAN, 1.4, -0.5, 0.25);
    group.add(b1); group.add(b2);
    var base = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.34, 0.12, 8), std(THREE, INK));
    base.position.y = 0.06;
    base.receiveShadow = true;
    group.add(base);

    panelize(THREE, group, 2);
    group.userData.tris = countTris(group);
    group.userData.interaction = {
      kind: 'marker', prompt: 'Wegweiser lesen',
      enterPoints: [{ pos: [0, 0, 0.6], label: 'Position' }],
      seat: null, exit: null,
      consoles: [{ pos: [0, 1.6, 0.35], label: 'Wegweiser' }]
    };
    group.userData.update = null;
    return group;
  }

  window.MOON_ASSETS['marker-fahne'] = flag;
  window.MOON_ASSETS['marker-bake'] = bake;
  window.MOON_ASSETS['marker-wegweiser'] = signpost;

  // Set: alle drei nebeneinander auf einer Linie (x-Achse), für schnelle Platzierung
  window.MOON_ASSETS['markers'] = function (THREE, opts) {
    opts = opts || {};
    var group = new THREE.Group();
    group.name = 'Markierungsset';
    var gap = opts.gap || 2.2;
    var parts = [flag(THREE, opts), bake(THREE, opts), signpost(THREE, opts)];
    for (var i = 0; i < parts.length; i++) {
      parts[i].position.x = (i - 1) * gap;
      group.add(parts[i]);
    }
    group.userData.tris = countTris(group);
    group.userData.interaction = {
      kind: 'marker-set', prompt: 'Markierungen setzen',
      enterPoints: [{ pos: [0, 0, 0.8], label: 'Set-Position' }],
      seat: null, exit: null,
      consoles: [{ pos: [0, 1.2, 0.4], label: 'Markierungswheel' }],
      parts: parts // Zugriff aufEinzelteile für getrennte Platzierung
    };
    group.userData.update = function (dt, t) {
      for (var i = 0; i < parts.length; i++) {
        if (parts[i].userData.update) parts[i].userData.update(dt, t);
      }
    };
    return group;
  };
})();