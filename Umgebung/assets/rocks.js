/* Felsgruppe / Kraterrand-Set: 3 Fels-Varianten als InstancedMeshes,
   deterministisch verteilt (fester Seed wie terrain.js). Instanzierbar:
   opts.count skaliert die Anzahl, opts.seed variiert die Streuung.
   Ursprung: unten in der Mitte der Gruppe (Boden = y 0). */
(function () {
  'use strict';

  window.MOON_ASSETS = window.MOON_ASSETS || {};
  window.MOON_ASSETS['rocks'] = function (THREE, opts) {
    opts = opts || {};
    var count = opts.count || 12;
    var seed = opts.seed || 7;
    var spread = opts.spread || 4.2; // Radius der Streuung

    function hash(x, z) {
      let n = Math.imul(x | 0, 374761393) + Math.imul(z | 0, 668265263);
      n = (n ^ (n >>> 13)) * 1274126177;
      return ((n ^ (n >>> 16)) >>> 0) / 4294967295;
    }

    // Wie die Felsen aus terrain.js (0x26383e war sehr dunkel und ohne Textur:
    // die Deckungs-Felsen hier wirkten flach gegenüber dem texturierten Terrain).
    var ROCK = 0x4a626b;
    var group = new THREE.Group();
    group.name = 'Felsgruppe';

    // Regolith-Textur (map + Normal-Map) wie bei den Terrain-Felsen (GCNoise-Cache,
    // gleicher Key 'moon3' -> geteilte Textur, kein Mehrverbrauch).
    var rockTex = window.GCNoise ? GCNoise.moonGround(THREE, 3) : null;
    var rockMat = new THREE.MeshStandardMaterial({
      color: ROCK, roughness: 0.96, metalness: 0.04, flatShading: true,
      map: rockTex ? rockTex.map : null,
      normalMap: rockTex ? rockTex.normalMap : null,
      normalScale: new THREE.Vector2(0.8, 0.8)
    });

    // Drei varianten: flach, mittel, hoch-spitz — jeweils ein InstancedMesh
    var variants = [
      { geo: new THREE.IcosahedronGeometry(1, 0), yScale: 0.55, xScale: 1.3 },
      { geo: new THREE.IcosahedronGeometry(1, 1), yScale: 0.8, xScale: 1.0 },
      { geo: new THREE.IcosahedronGeometry(1, 0), yScale: 1.5, xScale: 0.7 }
    ];

    var dummy = new THREE.Object3D();
    var perVariant = Math.ceil(count / variants.length);

    for (var v = 0; v < variants.length; v++) {
      var n = Math.min(perVariant, count - v * perVariant);
      if (n <= 0) break;
      var inst = new THREE.InstancedMesh(variants[v].geo, rockMat, n);
      for (var i = 0; i < n; i++) {
        var idx = v * 131 + i; // seed-mischung pro Variante
        var angle = hash(idx, seed) * Math.PI * 2;
        var radius = 0.6 + hash(idx + 1, seed + 3) * spread;
        var x = Math.sin(angle) * radius, z = Math.cos(angle) * radius;
        var s = 0.5 + hash(idx + 2, seed + 5) * 1.3;
        dummy.position.set(x, s * variants[v].yScale * (0.75 + hash(idx + 6, seed) * 0.25), z);
        dummy.rotation.set(hash(idx + 3, seed) * 0.6, hash(idx + 4, seed) * Math.PI * 2, hash(idx + 5, seed) * 0.6);
        dummy.scale.set(s * variants[v].xScale, s * variants[v].yScale, s);
        dummy.updateMatrix();
        inst.setMatrixAt(i, dummy.matrix);
      }
      inst.instanceMatrix.needsUpdate = true;
      inst.castShadow = true;
      inst.receiveShadow = true;
      group.add(inst);
    }

    group.userData.tris = countTris(group);
    group.userData.interaction = {
      kind: 'static',
      prompt: 'Felsen erklettern',
      enterPoints: [{ pos: [0, 0, 0], label: 'Felsgruppe (Deckung)' }],
      seat: null,
      exit: null,
      consoles: [],
      note: 'Deko/Deckung — InstancedMeshes lassen sich beliebig oft replatzieren.'
    };
    group.userData.update = null; // statisch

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