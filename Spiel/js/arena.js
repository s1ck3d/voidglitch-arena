/* NULLSPUR · Arena
   Baut die runde VOIDGL.ITCH.io-Arena mit Boden, Säulen und Begrenzung.
   Stellt Kollisionsabfragen bereit. Klassisches Skript: window.Arena */
(function () {
  const CFG = window.SPECONFIG.arena;

  const Arena = {
    scene: null,
    T: null,
    group: null,
    pillars: [],      // {x, z, radius}
    radius: CFG.radius,

    init: function (T, scene) {
      this.T = T;
      this.scene = scene;
      this.group = new T.Group();
      scene.add(this.group);
      this._buildFloor();
      this._buildPillars();
      this._buildWalls();
      this._buildCenterCore();
      return this;
    },

    _buildFloor: function () {
      const T = this.T;
      const C = CFG.colors;
      // Hauptboden: vorher C.ink (0x07141a) mit metalness 0.3 ohne EnvMap -> schwarze Fläche.
      // Jetzt helleres Petrol-Ink + prozedurale Regolith-Textur mit Normal-Map (CircleGeometry hat UVs).
      const floorTex = window.GCNoise ? GCNoise.moonGround(T, 6) : null;
      const floor = new T.Mesh(
        new T.CircleGeometry(CFG.radius, 32),
        new T.MeshStandardMaterial({
          color: 0x1a3a44, roughness: 0.8, metalness: 0.06,
          map: floorTex ? floorTex.map : null,
          normalMap: floorTex ? floorTex.normalMap : null,
          normalScale: new T.Vector2(0.85, 0.85),
          polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 1
        })
      );
      floor.rotation.x = -Math.PI / 2;
      floor.receiveShadow = true; // Schatten der Figuren/Säulen auf dem Boden
      this.group.add(floor);

      // Petroler Innenring als Markierung
      for (const r of [CFG.radius * 0.35, CFG.radius * 0.65, CFG.radius * 0.92]) {
        const ring = new T.Mesh(
          new T.RingGeometry(r - 0.04, r + 0.04, 48),
          new T.MeshBasicMaterial({ color: C.petrol, transparent: true, opacity: 0.4, side: T.DoubleSide, depthWrite: false })
        );
        ring.rotation.x = -Math.PI / 2;
        ring.position.y = 0.05; // vor 0.01: zu nah am Boden → Z-Fighting bei flachem Winkel
        this.group.add(ring);
      }

      // Signal-Teal Akzentring am Rand
      const edgeRing = new T.Mesh(
        new T.RingGeometry(CFG.radius - 0.15, CFG.radius, 48),
        new T.MeshBasicMaterial({ color: C.teal, transparent: true, opacity: 0.6, side: T.DoubleSide, depthWrite: false })
      );
      edgeRing.rotation.x = -Math.PI / 2;
      edgeRing.position.y = 0.07;
      this.group.add(edgeRing);

      // Korallene Dodge-Spur-Markierungen
      for (let i = 0; i < 8; i++) {
        const a = i / 8 * Math.PI * 2;
        const tick = new T.Mesh(
          new T.BoxGeometry(0.06, 0.01, 0.6),
          new T.MeshBasicMaterial({ color: C.coral, transparent: true, opacity: 0.35 })
        );
        tick.position.set(Math.sin(a) * (CFG.radius * 0.78), 0.065, Math.cos(a) * (CFG.radius * 0.78));
        tick.rotation.y = a;
        this.group.add(tick);
      }
    },

    _buildPillars: function () {
      const T = this.T;
      const C = CFG.colors;
      this.pillars = [];
      for (let i = 0; i < CFG.pillarCount; i++) {
        const a = i / CFG.pillarCount * Math.PI * 2 + Math.PI / 6;
        const x = Math.sin(a) * CFG.pillarRing;
        const z = Math.cos(a) * CFG.pillarRing;
        const h = CFG.pillarHeight;
        const r = CFG.pillarRadius;
        // Säulenschaft: metalness 0.5 -> 0.18 (ohne EnvMap war der Stahl fast schwarz),
        // dazu Panel-Textur mit Fugen/Nieten.
        const pillarTex = window.GCNoise ? GCNoise.steelPanel(T, 2) : null;
        const shaft = new T.Mesh(
          new T.CylinderGeometry(r, r * 1.1, h, 8),
          new T.MeshStandardMaterial({
            color: 0x2a8a92, roughness: 0.5, metalness: 0.18,
            map: pillarTex ? pillarTex.map : null,
            normalMap: pillarTex ? pillarTex.normalMap : null,
            normalScale: new T.Vector2(0.6, 0.6)
          })
        );
        shaft.position.set(x, h / 2, z);
        shaft.castShadow = true; shaft.receiveShadow = true;
        this.group.add(shaft);
        // Leuchtender Ring oben
        const glow = new T.Mesh(
          new T.TorusGeometry(r * 0.9, 0.05, 6, 16),
          new T.MeshBasicMaterial({ color: C.teal })
        );
        glow.rotation.x = Math.PI / 2;
        glow.position.set(x, h - 0.3, z);
        this.group.add(glow);
        this.pillars.push({ x: x, z: z, radius: r });
      }
    },

    _buildWalls: function () {
      const T = this.T;
      const C = CFG.colors;
      const segs = 16;
      const h = CFG.wallHeight;
      const r = CFG.radius;
      for (let i = 0; i < segs; i++) {
        const a0 = i / segs * Math.PI * 2;
        const a1 = (i + 1) / segs * Math.PI * 2;
        const am = (a0 + a1) / 2;
        const len = 2 * r * Math.tan((a1 - a0) / 2) * 1.05;
        const wallTex = window.GCNoise ? GCNoise.steelPanel(T, 1) : null;
        const wall = new T.Mesh(
          new T.BoxGeometry(len, h, 0.15),
          new T.MeshStandardMaterial({
            color: 0x16323c, roughness: 0.65, metalness: 0.12,
            map: wallTex ? wallTex.map : null,
            normalMap: wallTex ? wallTex.normalMap : null,
            normalScale: new T.Vector2(0.7, 0.7)
          })
        );
        wall.position.set(Math.sin(am) * r, h / 2, Math.cos(am) * r);
        wall.rotation.y = am;
        wall.castShadow = true; wall.receiveShadow = true;
        this.group.add(wall);
        // Teal-Leuchtstreifen oben
        const strip = new T.Mesh(
          new T.BoxGeometry(len, 0.04, 0.17),
          new T.MeshBasicMaterial({ color: C.teal, transparent: true, opacity: 0.7 })
        );
        strip.position.set(Math.sin(am) * r, h, Math.cos(am) * r);
        strip.rotation.y = am;
        this.group.add(strip);
      }
    },

    _buildCenterCore: function () {
      const T = this.T;
      const C = CFG.colors;
      const r = CFG.centerCoreRadius;
      // Kern: Aufbau (Panzerkugel, glühende Fugen) übernimmt js/gfx-dress.js (props)
      const core = new T.Mesh(
        new T.IcosahedronGeometry(r, 1),
        new T.MeshStandardMaterial({ color: C.coral, emissive: C.coral, emissiveIntensity: 0.8, roughness: 0.3, metalness: 0.6 })
      );
      core.name = 'ArenaKern';
      core.position.y = r + 0.5;
      core.castShadow = true;
      this.group.add(core);
      this.coreMesh = core;
      // Teal-Halo
      const halo = new T.Mesh(
        new T.TorusGeometry(r * 1.4, 0.04, 6, 24),
        new T.MeshBasicMaterial({ color: C.teal, transparent: true, opacity: 0.6 })
      );
      halo.rotation.x = Math.PI / 2;
      halo.position.y = r + 0.5;
      this.group.add(halo);
      this.coreHalo = halo;
      // Bodenmarkierung
      const pad = new T.Mesh(
        new T.RingGeometry(r + 0.3, r + 0.5, 48),
        new T.MeshBasicMaterial({ color: C.coral, transparent: true, opacity: 0.4, side: T.DoubleSide, depthWrite: false })
      );
      pad.rotation.x = -Math.PI / 2;
      pad.position.y = 0.06;
      this.group.add(pad);
      this.coreRadius = r + 0.3;
    },

    update: function (dt, t) {
      if (this.coreMesh) {
        this.coreMesh.rotation.y += dt * 0.4;
        this.coreMesh.position.y = CFG.centerCoreRadius + 0.5 + Math.sin(t * 1.5) * 0.1;
      }
      if (this.coreHalo) {
        this.coreHalo.rotation.z += dt * 0.6;
      }
    },

    // Kollision: Prüft, ob ein Punkt im Säulenkreis liegt
    hitsPillar: function (x, z, radius) {
      for (const p of this.pillars) {
        const dx = x - p.x, dz = z - p.z;
        if (dx * dx + dz * dz < (p.radius + radius) * (p.radius + radius)) return p;
      }
      return null;
    },

    // Kollision: Prüft, ob ein Punkt im Kern liegt
    hitsCore: function (x, z, radius) {
      const dx = x, dz = z;
      const r = (this.coreRadius || CFG.centerCoreRadius) + radius;
      return dx * dx + dz * dz < r * r;
    },

    // Begrenzung: Clampet Position in die Arena
    clamp: function (pos, radius) {
      const r = this.radius - radius - 0.2;
      const d = Math.sqrt(pos.x * pos.x + pos.z * pos.z);
      if (d > r) {
        const s = r / d;
        pos.x *= s;
        pos.z *= s;
      }
      // Säulen-Kollision
      const p = this.hitsPillar(pos.x, pos.z, radius);
      if (p) {
        const dx = pos.x - p.x, dz = pos.z - p.z;
        const dd = Math.sqrt(dx * dx + dz * dz) || 0.001;
        const minD = p.radius + radius;
        pos.x = p.x + dx / dd * minD;
        pos.z = p.z + dz / dd * minD;
      }
      // Kern-Kollision
      if (this.hitsCore(pos.x, pos.z, radius)) {
        const d2 = Math.sqrt(pos.x * pos.x + pos.z * pos.z) || 0.001;
        const minD2 = (this.coreRadius || CFG.centerCoreRadius) + radius;
        pos.x = pos.x / d2 * minD2;
        pos.z = pos.z / d2 * minD2;
      }
    },

    // Zufälliger Spawn-Punkt (außerhalb von Säulen und Kern)
    randomSpawn: function (minDistFromCenter) {
      minDistFromCenter = minDistFromCenter || 6;
      for (let attempt = 0; attempt < 20; attempt++) {
        const a = Math.random() * Math.PI * 2;
        const r = minDistFromCenter + Math.random() * (this.radius - minDistFromCenter - 2);
        const x = Math.sin(a) * r, z = Math.cos(a) * r;
        if (!this.hitsPillar(x, z, 0.6) && !this.hitsCore(x, z, 0.6)) {
          return { x: x, z: z };
        }
      }
      return { x: 0, z: this.radius * 0.6 };
    }
  };

  window.Arena = Arena;
})();
