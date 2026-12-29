/* Schuss-Effekte (Projektile, Mündungsfeuer, Licht), Treffer-Blutwolke und synthetische Sounds.
   Klangstoß-Vorbild aus "ODRA Vantil": gestaffelte additive Torus-Ringe, die vom Mündungspunkt
   in Blickrichtung laufen, sich ausdehnen und mit (1-a)^1.5 ausblenden.
   Jeder Charakter nutzt denselben Baukasten mit eigener Projektil-Optik, Farbe und Klang. */
(function () {
  const GC = window.GC;
  let T, scene;
  let dotTex, starTex;
  const active = [];
  const flashes = [];
  const G = {}; // geteilte Geometrien

  // Feste Lichtkonfiguration: keine PointLights in den Schuss-Gruppen und keine
  // visible-Umschaltung nach init(). Three r152 kompiliert beleuchtete Materialien
  // bei jeder anderen Zahl sichtbarer Punktlichter neu. intensity=0 bleibt dunkel,
  // ohne die Shader-Konfiguration zu ändern.
  const SHOT_LIGHT_SLOTS = 4; // überlappende Schüsse; Rest nutzt denselben Ringpuffer
  const FLASH_LIGHT_COUNT = 4;
  const MAX_SHOTS_PER_TYPE = 4; // fester Pool je Waffentyp, auch für Dauerfeuer/Wellen
  const SHOT_TYPES = ['sonic', 'ember', 'takt', 'arc', 'comet', 'bolt', 'wasp', 'scatter', 'rail'];
  const _z = { v: null, forward: null };
  const _lightWorld = { v: null };
  const _shotLightLocal = { v: null };

  function geo(name, make) {
    if (!G[name]) G[name] = make();
    return G[name];
  }

  function canvasTex(size, draw) {
    const c = document.createElement('canvas'); c.width = c.height = size;
    draw(c.getContext('2d'), size);
    const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; return t;
  }

  function addMat(color, opacity) {
    return new T.MeshBasicMaterial({
      color: color, transparent: true, opacity: opacity == null ? 1 : opacity,
      blending: T.AdditiveBlending, depthWrite: false, toneMapped: false, side: T.DoubleSide
    });
  }
  function mesh(g, color, opacity) {
    return new T.Mesh(g, addMat(color, opacity));
  }
  function sprite(color, size, opacity) {
    const sp = new T.Sprite(new T.SpriteMaterial({
      map: starTex, color: color, transparent: true, opacity: opacity == null ? 1 : opacity,
      blending: T.AdditiveBlending, depthWrite: false, toneMapped: false
    }));
    sp.scale.setScalar(size);
    return sp;
  }

  /* Funken im lokalen Koordinatensystem des Projektils (+Z = Flugrichtung) */
  function makeSparks(parent, n, color, spread, speed, size, ttl) {
    const arr = [];
    for (let i = 0; i < n; i++) {
      const sp = sprite(color, size, 0.9);
      const x = (Math.random() - 0.5) * spread;
      const y = (Math.random() - 0.5) * spread;
      const z = (Math.random() - 0.5) * spread;
      sp.position.set(x, y, z);
      parent.add(sp);
      const life = ttl * (0.55 + Math.random() * 0.6);
      arr.push({
        sp: sp, x0: x, y0: y, z0: z,
        vx: (Math.random() - 0.5) * speed,
        vy: (Math.random() - 0.5) * speed * 0.8 + speed * 0.15,
        vz: -speed * (0.45 + Math.random() * 0.9),
        ttl: life, ttl0: life,
        s0: size * (0.55 + Math.random() * 0.8)
      });
    }
    return arr;
  }
  function stepSparks(arr, dt) {
    for (let i = 0; i < arr.length; i++) {
      const p = arr[i];
      if (p.ttl <= 0) { p.sp.visible = false; continue; }
      p.ttl -= dt;
      if (p.ttl <= 0) { p.sp.visible = false; continue; }
      p.sp.position.x += p.vx * dt; p.sp.position.y += p.vy * dt; p.sp.position.z += p.vz * dt;
      p.sp.material.opacity = Math.min(1, p.ttl * 2.4);
      const sc = p.s0 * (0.35 + 0.65 * Math.min(1, p.ttl * 2.4));
      p.sp.scale.setScalar(sc);
    }
  }
  function resetSparks(arr) {
    for (let i = 0; i < arr.length; i++) {
      const p = arr[i];
      p.ttl = p.ttl0;
      p.sp.visible = true;
      p.sp.position.set(p.x0, p.y0, p.z0);
      p.sp.material.opacity = 0.9;
      p.sp.scale.setScalar(p.s0);
    }
  }

  /* ---------------- Projektil-Bauarten ----------------
     Jeder Pool-Slot wird nur beim initialen Aufbau mit Meshes und Materialien
     versehen. Updates lesen s.shot, damit wiederverwendete Schüsse immer die
     aktuelle Waffe, Geschwindigkeit und Farbe verwenden. */
  const MAKERS = {
    /* ODRA Vantil – Klangstoß: drei gestaffelte Schallringe.
       Ausbreitung ×3: 9,6 m in 0,75 s (vorher 3,2 m) – 12,8 m/s statt 4,27 m/s,
       gleiche Sichtbarkeitsdauer 0,75 s je Ring, 3-fache Reichweite. */
    sonic: function (s, shot) {
      const SONIC_RANGE = 9.6, SONIC_TIME = 0.75, SONIC_STAGGER = 0.09;
      const rings = [];
      for (let i = 0; i < 3; i++) {
        const m = mesh(geo('sonicRing', () => new T.TorusGeometry(0.09, 0.007, 8, 56)), shot.color, 1);
        m.visible = false; s.group.add(m); rings.push(m);
      }
      const core = sprite(0xffffff, 0.28, 0.85); s.group.add(core);
      s.configure = function (current) {
        for (let i = 0; i < rings.length; i++) rings[i].material.color.set(current.color);
      };
      s.update = function (dt, age, k) {
        let lead = 0;
        for (let i = 0; i < rings.length; i++) {
          const m = rings[i], a = (age - i * SONIC_STAGGER) / SONIC_TIME;
          if (a > 0 && a < 1) {
            m.visible = true; m.position.set(0, 0, a * SONIC_RANGE); m.scale.setScalar(0.5 + a * 8);
            m.material.opacity = Math.pow(1 - a, 1.5);
            if (i === 0) lead = a * SONIC_RANGE;
          } else m.visible = false;
        }
        core.position.set(0, 0, lead);
        core.material.opacity = Math.max(0, 0.85 * (1 - k * 1.5));
        core.scale.setScalar(0.22 + k * 0.55);
        setShotLight(s, 0, 0, lead, s.shot.color, 9 * Math.max(0, 1 - k));
      };
    },

    /* VESPER-9 – Glutstoß: glühender Kern mit Funkenfahne */
    ember: function (s, shot) {
      const head = new T.Group(); s.group.add(head);
      const core = mesh(geo('embCore', () => new T.SphereGeometry(0.075, 16, 12)), 0xffb060, 0.95); head.add(core);
      const inner = sprite(0xfff0c0, 0.30, 1); head.add(inner);
      const halo = sprite(0xff7a20, 0.62, 0.9); head.add(halo);
      const sp = makeSparks(head, 14, 0xff9a40, 0.05, 0.95, 0.11, 0.45); s.sparks = sp;
      s.update = function (dt, age, k) {
        const z = age * s.shot.speed;
        head.position.set(0, 0, z);
        core.scale.setScalar(1 + 0.18 * Math.sin(age * 42));
        inner.material.opacity = 1 - k;
        halo.material.opacity = 0.9 * (1 - k * 0.8);
        stepSparks(sp, dt);
        setShotLight(s, 0, 0.05, z, 0xff7a20, 16 * Math.max(0, 1 - k * 1.15));
      };
    },

    /* KIPP Falter – Taktimpuls: mintfarbener Impuls-Kristall mit Taktring */
    takt: function (s, shot) {
      const head = new T.Group(); s.group.add(head);
      const gem = mesh(geo('taktGem', () => { const g = new T.OctahedronGeometry(0.075, 0); g.scale(0.85, 0.85, 2.6); return g; }), 0xa8ffe0, 1); head.add(gem);
      const ring = mesh(geo('taktRing', () => new T.TorusGeometry(0.11, 0.012, 8, 36)), 0x92faca, 0.9); head.add(ring);
      const ring2 = mesh(geo('taktRing2', () => new T.TorusGeometry(0.07, 0.008, 8, 28)), 0xffffff, 0.8); head.add(ring2);
      const halo = sprite(0x92faca, 0.5, 0.8); head.add(halo);
      const sp = makeSparks(head, 6, 0xa8ffe0, 0.03, 0.5, 0.07, 0.3); s.sparks = sp;
      s.update = function (dt, age, k) {
        const z = age * s.shot.speed;
        head.position.set(0, 0, z);
        ring.rotation.z = age * 22; ring.scale.setScalar(1 + 0.25 * Math.sin(age * 34));
        ring2.rotation.z = -age * 30; ring2.rotation.x = Math.sin(age * 9) * 0.6;
        halo.material.opacity = 0.8 * (1 - k);
        gem.scale.setScalar(1 - k * 0.5);
        stepSparks(sp, dt);
        setShotLight(s, 0, 0, z, 0x7dffd6, 10 * Math.max(0, 1 - k));
      };
    },

    /* KORVAX-7 Sturmstahl – Sturmentladung: gezackter Lichtbogen mit glühender Spitze */
    arc: function (s, shot) {
      const head = new T.Group(); s.group.add(head);
      const N = 9, pos = new Float32Array(N * 3);
      const lineGeo = new T.BufferGeometry(); lineGeo.setAttribute('position', new T.BufferAttribute(pos, 3));
      const line = new T.Line(lineGeo, new T.LineBasicMaterial({ color: 0x9ff4ff, transparent: true, opacity: 1, blending: T.AdditiveBlending, depthWrite: false, toneMapped: false }));
      line.frustumCulled = false; head.add(line);
      const tip = mesh(geo('arcTip', () => new T.SphereGeometry(0.05, 12, 10)), 0xffb060, 1); tip.position.set(0, 0, 0.28); head.add(tip);
      const tipHalo = sprite(0x38e0ff, 0.62, 0.9); tipHalo.position.set(0, 0, 0.28); head.add(tipHalo);
      const ring = mesh(geo('arcRing', () => new T.TorusGeometry(0.085, 0.01, 8, 28)), 0x38e0ff, 0.85); ring.position.set(0, 0, 0.14); head.add(ring);
      const sp = makeSparks(head, 8, 0x8fe8ff, 0.06, 0.8, 0.08, 0.3); s.sparks = sp;
      let lastSeed = -1;
      s.reset = function () { lastSeed = -1; };
      s.update = function (dt, age, k) {
        const z = age * s.shot.speed;
        head.position.set(0, 0, z);
        const seed = Math.floor(age * 28);
        if (seed !== lastSeed) {
          lastSeed = seed;
          for (let i = 0; i < N; i++) {
            const f = i / (N - 1);
            pos[i * 3] = (Math.random() - 0.5) * 0.14 * (1 - f * 0.4);
            pos[i * 3 + 1] = (Math.random() - 0.5) * 0.14;
            pos[i * 3 + 2] = f * 0.9;
          }
          lineGeo.attributes.position.needsUpdate = true;
        }
        line.material.opacity = 1 - k;
        tip.scale.setScalar(1 + 0.3 * Math.sin(age * 50));
        tipHalo.material.opacity = 0.9 * (1 - k);
        ring.rotation.z += dt * 10; ring.material.opacity = 0.85 * (1 - k);
        stepSparks(sp, dt);
        setShotLight(s, 0, 0, z + 0.1, 0x38e0ff, 13 * Math.max(0, 1 - k));
      };
    },

    /* NYXA-7 Komet – Kometenschuss: oranger Kern mit cyan-elfenbeinfarbenem Schweif */
    comet: function (s, shot) {
      const head = new T.Group(); s.group.add(head);
      const core = mesh(geo('cometCore', () => new T.SphereGeometry(0.06, 16, 12)), 0xffd9a0, 1); head.add(core);
      const halo = sprite(0xff8a40, 0.55, 0.95); head.add(halo);
      const tail = mesh(geo('cometTail', () => { const g = new T.ConeGeometry(0.10, 0.95, 14, 1, true); g.rotateX(-Math.PI / 2); return g; }), 0xf36b35, 0.65); tail.position.set(0, 0, -0.5); head.add(tail);
      const tail2 = mesh(geo('cometTail2', () => { const g = new T.ConeGeometry(0.05, 0.8, 12, 1, true); g.rotateX(-Math.PI / 2); return g; }), 0x7ff4ff, 0.8); tail2.position.set(0, 0, -0.42); head.add(tail2);
      const sp = makeSparks(head, 12, 0x8ff6ff, 0.04, 0.7, 0.08, 0.4); s.sparks = sp;
      s.update = function (dt, age, k) {
        const z = age * s.shot.speed;
        head.position.set(0, 0, z);
        core.scale.setScalar(1 + 0.15 * Math.sin(age * 46));
        halo.material.opacity = 0.95 * (1 - k);
        const tk = Math.max(0.001, 1 - k * 0.9);
        tail.scale.set(tk, tk, tk); tail.material.opacity = 0.65 * (1 - k);
        tail2.scale.set(tk, tk, tk); tail2.material.opacity = 0.8 * (1 - k);
        stepSparks(sp, dt);
        setShotLight(s, 0, 0, z, 0xff9a50, 15 * Math.max(0, 1 - k * 1.1));
      };
    },

    /* VANTA-7 Sturmfalke – Wespenstich: additiver Kapsel-Bolzen mit Halo */
    bolt: function (s, shot) {
      const head = new T.Group(); s.group.add(head);
      const core = mesh(geo('boltCore', () => { const g = new T.CapsuleGeometry(0.02, 0.44, 4, 12); g.rotateX(Math.PI / 2); return g; }), 0xa8fff8, 1); head.add(core);
      const halo = sprite(0x7ff8f0, 0.55, 0.9); head.add(halo);
      const halo2 = sprite(0xffffff, 0.22, 0.9); head.add(halo2);
      const sp = makeSparks(head, 5, 0xbafff8, 0.02, 0.4, 0.06, 0.25); s.sparks = sp;
      s.update = function (dt, age, k) {
        const z = age * s.shot.speed;
        head.position.set(0, 0, z);
        const w = Math.max(0.05, 1 - k * k);
        core.scale.set(w, w, 1);
        halo.material.opacity = 0.85 * (1 - k);
        halo2.material.opacity = 0.9 * (1 - k * k);
        stepSparks(sp, dt);
        setShotLight(s, 0, 0, z, 0x7ffcf0, 11 * Math.max(0, 1 - k));
      };
    },

    /* WASPENSTICH (Koil-Karabiner): goldener, kompakter Bolzen mit gelb-schwarzer
       Funkenfahne – kurz, schnell, stechend. */
    wasp: function (s, shot) {
      const head = new T.Group(); s.group.add(head);
      const core = mesh(geo('waspCore', () => { const g = new T.CapsuleGeometry(0.024, 0.22, 4, 12); g.rotateX(Math.PI / 2); return g; }), 0xffd24a, 1); head.add(core);
      const stripe = mesh(geo('waspStripe', () => { const g = new T.CapsuleGeometry(0.03, 0.10, 4, 10); g.rotateX(Math.PI / 2); return g; }), 0x1a1a10, 0.85); stripe.position.z = -0.04; head.add(stripe);
      const halo = sprite(0xffc820, 0.45, 0.9); head.add(halo);
      const halo2 = sprite(0xfff0a0, 0.2, 0.9); head.add(halo2);
      const sp = makeSparks(head, 7, 0xffd21e, 0.025, 0.5, 0.065, 0.24); s.sparks = sp;
      const sp2 = makeSparks(head, 4, 0x2a2410, 0.02, 0.35, 0.05, 0.18); s.sparks2 = sp2;
      s.update = function (dt, age, k) {
        const z = age * s.shot.speed;
        head.position.set(0, 0, z);
        const w = Math.max(0.05, 1 - k * k);
        core.scale.set(w, w, 1);
        stripe.scale.set(w, w, 1);
        halo.material.opacity = 0.85 * (1 - k);
        halo2.material.opacity = 0.9 * (1 - k * k);
        stepSparks(sp, dt);
        stepSparks(sp2, dt);
        setShotLight(s, 0, 0, z, 0xffc820, 10 * Math.max(0, 1 - k));
      };
      s.reset = function () { resetSparks(s.sparks2); };
    },

    /* DROSSEL (Schrotlauncher): Schrottkugel-Schwarm aus glühenden orangen Pellets,
       am Ende der Flugbahn ringförmiger Aufprall (expandierender Torus). */
    scatter: function (s, shot) {
      const head = new T.Group(); s.group.add(head);
      const N = 6;
      const pellets = [];
      for (let i = 0; i < N; i++) {
        const a = (i / N) * Math.PI * 2 + 0.4;
        const r = i === 0 ? 0 : 0.05 + (i % 3) * 0.018;
        const p = mesh(geo('scatPellet', () => new T.SphereGeometry(0.032, 12, 10)), 0xffb060, 0.95);
        p.position.set(Math.cos(a) * r, Math.sin(a) * r, (i % 2 ? 0.05 : -0.03));
        const halo = sprite(0xff7a20, 0.24, 0.85);
        halo.position.copy(p.position);
        head.add(p); head.add(halo);
        pellets.push({ p: p, halo: halo, a: a, r: r, z0: p.position.z });
      }
      const ring = mesh(geo('scatRing', () => new T.TorusGeometry(0.12, 0.014, 8, 40)), 0xffaa44, 0);
      ring.visible = false; s.group.add(ring);
      const ringFlash = sprite(0xffd9a0, 0.5, 0); ringFlash.visible = false; s.group.add(ringFlash);
      const sp = makeSparks(head, 10, 0xff9a40, 0.05, 0.8, 0.09, 0.32); s.sparks = sp;
      s.update = function (dt, age, k) {
        const z = age * s.shot.speed;
        head.position.set(0, 0, z);
        // Pellets fliegen leicht gefächert und pulsiieren
        const spread = 1 + k * 1.6;
        for (let i = 0; i < pellets.length; i++) {
          const pl = pellets[i];
          pl.p.position.x = Math.cos(pl.a) * pl.r * spread;
          pl.p.position.y = Math.sin(pl.a) * pl.r * spread;
          pl.p.position.z = pl.z0 * (1 - k * 0.5);
          pl.halo.position.copy(pl.p.position);
          pl.p.scale.setScalar(1 + 0.16 * Math.sin(age * 40 + i));
          pl.halo.material.opacity = 0.85 * (1 - k);
        }
        // Ringförmiger Aufprall in den letzten 35% der Lebensdauer
        const rk = (k - 0.65) / 0.35;
        if (rk > 0) {
          ring.visible = true; ringFlash.visible = true;
          ring.position.set(0, 0, z + 0.15);
          ring.scale.setScalar(0.4 + rk * 3.4);
          ring.material.opacity = 0.9 * (1 - rk);
          ringFlash.position.set(0, 0, z + 0.15);
          ringFlash.scale.setScalar(0.5 + rk * 1.2);
          ringFlash.material.opacity = 0.8 * (1 - rk * rk);
        } else { ring.visible = false; ringFlash.visible = false; }
        stepSparks(sp, dt);
        setShotLight(s, 0, 0, z, 0xff7a20, 14 * Math.max(0, 1 - k * 1.1));
      };
    },

    /* LANGEDER ATEMPAUSE (Markscheidgewehr): feiner, langer eisblauer Lichtstrahl
       mit scharfem weißem Kopfblitz und dünne Spur. */
    rail: function (s, shot) {
      const head = new T.Group(); s.group.add(head);
      const beam = mesh(geo('railBeam', () => { const g = new T.CylinderGeometry(0.012, 0.012, 1.4, 10, 1, true); g.rotateX(Math.PI / 2); return g; }), 0x9fd8ff, 0.9);
      beam.position.z = -0.7; head.add(beam);
      const core = mesh(geo('railCore', () => { const g = new T.CapsuleGeometry(0.016, 0.5, 4, 10); g.rotateX(Math.PI / 2); return g; }), 0xe8f6ff, 1); head.add(core);
      const flash = sprite(0xcfeaff, 0.34, 1); head.add(flash);
      const halo = sprite(0x88ccff, 0.6, 0.85); head.add(halo);
      const sp = makeSparks(head, 6, 0xa8e8ff, 0.02, 0.45, 0.06, 0.22); s.sparks = sp;
      s.update = function (dt, age, k) {
        const z = age * s.shot.speed;
        head.position.set(0, 0, z);
        // Strahl schrumpft mit der Flugzeit ( Spurstrecke wird kürzer sichtbar )
        const bl = Math.max(0.05, 1 - k * 0.85);
        beam.scale.set(1, 1, bl);
        beam.position.z = -0.7 * bl;
        beam.material.opacity = 0.9 * (1 - k * 0.7);
        const w = Math.max(0.05, 1 - k * k);
        core.scale.set(w, w, 1);
        flash.material.opacity = 1 - k * k;
        flash.scale.setScalar(0.34 * (1 + 0.4 * Math.sin(age * 60)));
        halo.material.opacity = 0.85 * (1 - k);
        stepSparks(sp, dt);
        setShotLight(s, 0, 0, z, 0x88ccff, 13 * Math.max(0, 1 - k));
      };
    }
  };

  const shotLights = [];
  const shotLightOwners = [];
  let shotLightCursor = 0;
  let shotPools = Object.create(null);

  function poolFor(type) {
    if (!shotPools[type]) shotPools[type] = { all: [], free: [] };
    return shotPools[type];
  }

  function acquireShotLight(s) {
    if (!shotLights.length) return;
    for (let i = 0; i < shotLights.length; i++) {
      const slot = (shotLightCursor + i) % shotLights.length;
      if (!shotLightOwners[slot]) {
        shotLightCursor = (slot + 1) % shotLights.length;
        shotLightOwners[slot] = s;
        s.light = shotLights[slot];
        s.lightSlot = slot;
        s.light.intensity = 0;
        return;
      }
    }
    // Bei mehr als vier überlappenden Schüssen wird der älteste Slot übernommen.
    const slot = shotLightCursor;
    const previous = shotLightOwners[slot];
    if (previous) {
      previous.light.intensity = 0;
      previous.light = null;
      previous.lightSlot = -1;
    }
    shotLightCursor = (slot + 1) % shotLights.length;
    shotLightOwners[slot] = s;
    s.light = shotLights[slot];
    s.lightSlot = slot;
    s.light.intensity = 0;
  }

  function releaseShotLight(s) {
    if (!s.light) return;
    const slot = s.lightSlot;
    if (slot >= 0 && shotLightOwners[slot] === s) shotLightOwners[slot] = null;
    s.light.intensity = 0;
    s.light = null;
    s.lightSlot = -1;
  }

  function setShotLight(s, x, y, z, color, intensity) {
    s.lightLocal.set(x, y, z);
    if (!s.light) return;
    s.light.color.set(color);
    s.light.intensity = intensity;
  }

  function createShotSlot(shot) {
    const group = new T.Group();
    group.visible = false;
    const s = {
      group: group, age: 0, life: shot.life || 1.0, shot: shot, update: null,
      light: null, lightSlot: -1, lightLocal: new T.Vector3(), running: false,
      sparks: null, type: shot.type, configure: null, reset: null
    };
    MAKERS[shot.type](s, shot);
    if (s.update) s.update(0, 0, 0); // Ausgangszustand ohne Licht und ohne Frame
    const pool = poolFor(shot.type);
    pool.all.push(s);
    pool.free.push(s);
    return s;
  }

  function disposeShot(s) {
    releaseShotLight(s);
    if (s.group.parent) s.group.parent.remove(s.group);
    s.group.traverse(function (o) {
      if (o.material) {
        if (o.material.map && o.material.map !== starTex && o.material.map !== dotTex) o.material.map.dispose();
        o.material.dispose();
      }
      if (o.isLine && o.geometry) o.geometry.dispose();
    });
  }

  function hideShot(s) {
    if (!s.running) return;
    releaseShotLight(s);
    s.group.visible = false;
    // Aus der Szene entfernt, aber Geometrien und Materialien bleiben im Pool.
    if (s.group.parent) s.group.parent.remove(s.group);
    if (s.sparks) resetSparks(s.sparks);
    s.running = false;
    poolFor(s.type).free.push(s);
  }

  function acquireShot(shot) {
    const pool = poolFor(shot.type);
    let s = pool.free.pop();
    if (!s && pool.all.length < MAX_SHOTS_PER_TYPE) {
      s = createShotSlot(shot);
      pool.free.pop(); // der neu erzeugte Slot ist bereits aus dem Freilauf genommen
    }
    if (!s) {
      // Obergrenze erreicht: ältesten aktiven Schuss desselben Typs wiederverwenden.
      for (let i = 0; i < active.length; i++) {
        if (active[i].type === shot.type) {
          s = active.splice(i, 1)[0];
          hideShot(s);
          s = pool.free.pop();
          break;
        }
      }
    }
    if (!s) return null;

    s.shot = shot;
    s.age = 0;
    s.life = shot.life || 1.0;
    s.running = true;
    if (s.configure) s.configure(shot);
    if (s.reset) s.reset();
    if (s.update) s.update(0, 0, 0);
    acquireShotLight(s);
    scene.add(s.group);
    s.group.visible = true;
    return s;
  }

  function warmShot(type) {
    if (GC.chars) {
      for (const id in GC.chars) {
        const def = GC.chars[id];
        if (def && def.shot && def.shot.type === type) return def.shot;
      }
    }
    return { type: type, color: 0xffffff, speed: 1, life: 1 };
  }

  // Alle Effekt-Typen werden während Ladebildschirm/Countdown vor gebaut.
  function prebuildShots() {
    if (!T || !scene) return;
    for (let i = 0; i < SHOT_TYPES.length; i++) {
      const type = SHOT_TYPES[i];
      const pool = poolFor(type);
      const shot = warmShot(type);
      while (pool.all.length < MAX_SHOTS_PER_TYPE) createShotSlot(shot);
    }
  }

  function spawnFlash(origin, color, size) {
    let f = null;
    for (let i = 0; i < flashes.length; i++) if (flashes[i].age >= flashes[i].life) { f = flashes[i]; break; }
    if (!f) f = flashes[0];
    f.age = 0; f.size = size || 0.5; f.power = 0; f.life = 0.11; f.light.distance = 5;
    f.sprite.position.copy(origin); f.sprite.material.color.set(color);
    f.sprite.material.rotation = Math.random() * Math.PI * 2;
    f.sprite.visible = true;
    f.light.position.copy(origin); f.light.color.set(color);
    f.light.intensity = 22;
  }
  function makeFlash() {
    const sprite = new T.Sprite(new T.SpriteMaterial({ map: starTex, color: 0xffffff, blending: T.AdditiveBlending, depthWrite: false, transparent: true, opacity: 0.95, toneMapped: false }));
    sprite.visible = false; scene.add(sprite);
    // Immer sichtbar in der Szene: nur intensity steuert Mündungsfeuer/Bolzenlicht.
    const light = new T.PointLight(0xffffff, 0, 5, 2); light.visible = true; scene.add(light);
    const f = { sprite: sprite, light: light, age: 99, life: 0.11, size: 0.5 };
    flashes.push(f);
    return f;
  }

  /* ---------------- Treffer-Feedback: kleine rote Blutwolke (500 ms) ----------------
     Fester Pool: BLOOD_MAX Wolken × BLOOD_PER Sprites, einmal in init() angelegt.
     Kein Allokieren pro Frame, eigener Pool getrennt von Schuss-/Mündungsfeuer-Effekten. */
  const BLOOD_MAX = 6;
  const BLOOD_PER = 5;
  const BLOOD_LIFE = 0.5;
  const BLOOD_COLORS = [0xa3141a, 0x7d0f14, 0xc2201f, 0x93161a, 0xb31b1c];
  let bloodTex = null;
  const bloods = [];
  let bloodCursor = 0;
  function nowMs() { return (typeof performance !== 'undefined' && performance.now) ? performance.now() : Date.now(); }

  function initBlood() {
    if (bloods.length || !T || !scene) return;
    bloodTex = canvasTex(64, function (g, n) {
      const r = n / 2, gr = g.createRadialGradient(r, r, 0, r, r, r);
      gr.addColorStop(0, 'rgba(255,255,255,0.95)');
      gr.addColorStop(0.45, 'rgba(255,255,255,0.55)');
      gr.addColorStop(1, 'rgba(255,255,255,0)');
      g.fillStyle = gr; g.fillRect(0, 0, n, n);
    });
    for (let c = 0; c < BLOOD_MAX; c++) {
      const parts = [];
      for (let i = 0; i < BLOOD_PER; i++) {
        const sp = new T.Sprite(new T.SpriteMaterial({
          map: bloodTex, color: BLOOD_COLORS[(c + i) % BLOOD_COLORS.length], transparent: true, opacity: 0,
          blending: T.NormalBlending, depthWrite: false, toneMapped: false
        }));
        sp.visible = false; scene.add(sp);
        parts.push({ sp: sp, vx: 0, vy: 0, vz: 0, size: 0, op0: 0 });
      }
      bloods.push({ age: BLOOD_LIFE, parts: parts });
    }
  }

  function hideBlood(b) {
    for (let i = 0; i < b.parts.length; i++) { const sp = b.parts[i].sp; sp.visible = false; sp.material.opacity = 0; }
  }

  function spawnBlood(px, py, pz) {
    if (!bloods.length) { initBlood(); if (!bloods.length) return false; }
    let b = null;
    for (let i = 0; i < bloods.length; i++) {
      const cand = bloods[(bloodCursor + i) % bloods.length];
      if (cand.age >= BLOOD_LIFE) { b = cand; bloodCursor = (bloodCursor + i + 1) % bloods.length; break; }
    }
    if (!b) { b = bloods[bloodCursor]; bloodCursor = (bloodCursor + 1) % bloods.length; }
    b.age = 0; b.t0 = nowMs();
    b.gen = (b.gen || 0) + 1;
    (function (cloud, gen) {
      setTimeout(function () {
        if (cloud.gen === gen && cloud.age < BLOOD_LIFE) { cloud.age = BLOOD_LIFE; hideBlood(cloud); }
      }, BLOOD_LIFE * 1000);
    })(b, b.gen);
    for (let i = 0; i < b.parts.length; i++) {
      const p = b.parts[i], sp = p.sp;
      const ang = (i / b.parts.length) * Math.PI * 2 + Math.random() * 0.9;
      // Blutwolke: Radius, Streuung, Fluggeschwindigkeit und Sprite-Größe ×2 (alle Spielfassungen).
      const rad = 0.4 + Math.random() * 0.2;
      sp.position.set(px + Math.cos(ang) * rad, py + (Math.random() - 0.5) * 0.32, pz + Math.sin(ang) * rad);
      const v = 0.7 + Math.random() * 0.9;
      p.vx = Math.cos(ang) * v; p.vy = 0.24 + Math.random() * 0.7; p.vz = Math.sin(ang) * v;
      p.size = 0.17 + Math.random() * 0.13;
      p.op0 = 0.5 + Math.random() * 0.18;
      sp.scale.setScalar(p.size * 0.75);
      sp.material.opacity = p.op0;
      sp.visible = true;
    }
    return true;
  }

  function updateBlood(dt) {
    const now = nowMs();
    for (let i = 0; i < bloods.length; i++) {
      const b = bloods[i];
      if (b.age >= BLOOD_LIFE) continue;
      b.age += dt;
      const wall = (now - b.t0) / 1000;
      if (wall > b.age) b.age = wall;
      if (b.age >= BLOOD_LIFE) { hideBlood(b); continue; }
      const t = b.age / BLOOD_LIFE, fade = 1 - t, op = fade * Math.sqrt(fade);
      for (let j = 0; j < b.parts.length; j++) {
        const p = b.parts[j], sp = p.sp;
        sp.position.x += p.vx * dt;
        sp.position.y += p.vy * dt;
        sp.position.z += p.vz * dt;
        p.vy -= 2.2 * dt; // Fallbeschleunigung ×2, damit die Flugbahn der verdoppelten Wolke entspricht
        sp.material.opacity = p.op0 * op;
        sp.scale.setScalar(p.size * (0.75 + 0.85 * t));
      }
    }
  }

  const FX = {
    init: function (three, sc) {
      T = three; scene = sc;
      dotTex = canvasTex(64, function (g, n) {
        const r = n / 2, gr = g.createRadialGradient(r, r, 0, r, r, r);
        gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.3, 'rgba(255,255,255,.85)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
        g.fillStyle = gr; g.fillRect(0, 0, n, n);
      });
      starTex = canvasTex(128, function (g) {
        const gr = g.createRadialGradient(64, 64, 0, 64, 64, 64);
        gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.18, 'rgba(255,255,255,.95)');
        gr.addColorStop(0.42, 'rgba(255,255,255,.5)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
        g.fillStyle = gr; g.fillRect(0, 0, 128, 128);
        g.strokeStyle = 'rgba(255,255,255,.95)'; g.lineCap = 'round';
        for (let i = 0; i < 8; i++) {
          const a = i * Math.PI / 4 + 0.2, l = i % 2 ? 46 : 60;
          g.beginPath(); g.moveTo(64 + Math.cos(a) * 8, 64 + Math.sin(a) * 8);
          g.lineTo(64 + Math.cos(a) * l, 64 + Math.sin(a) * l); g.lineWidth = i % 2 ? 4 : 6; g.stroke();
        }
      });
      // Fester Lichtpool: Diese Slots bleiben für die gesamte Sitzungsdauer sichtbar.
      for (let i = 0; i < SHOT_LIGHT_SLOTS; i++) {
        const light = new T.PointLight(0xffffff, 0, 6, 2); light.visible = true; scene.add(light);
        shotLights.push(light);
      }
      for (let i = 0; i < FLASH_LIGHT_COUNT; i++) makeFlash();
      initBlood();
      _z.v = new T.Vector3();
      _z.forward = new T.Vector3(0, 0, 1);
      _lightWorld.v = new T.Vector3();
      _shotLightLocal.v = new T.Vector3();
    },

    /* Schuss abfeuern: origin = Mündungsweltposition, dir = Blickrichtung (Einheitsvektor) */
    fire: function (shot, origin, dir) {
      if (!T) return 0;
      if (!MAKERS[shot.type]) return 0;
      const s = acquireShot(shot);
      if (!s) return 0;
      s.group.position.copy(origin);
      _z.v.set(dir.x, dir.y, dir.z).normalize();
      s.group.quaternion.setFromUnitVectors(_z.forward, _z.v);
      s.group.updateMatrixWorld(true);
      active.push(s);
      spawnFlash(origin, shot.color, shot.flash || 0.5);
      return active.length;
    },

    /* Kurzer Lichtblitz ohne Sprite (js/combat.js): nutzt den festen Lichtpool, nie neue Lichter. */
    light: function (x, y, z, color, power, life, dist) {
      if (!flashes.length) return; let f = flashes[0];
      for (let i = 1; i < flashes.length; i++) if (flashes[i].life - flashes[i].age < f.life - f.age) f = flashes[i];
      f.light.position.set(x, y, z); f.light.color.set(color); f.light.distance = dist || 9; f.age = 0; f.life = life || 0.08; f.size = 0; f.power = power;
    },

    update: function (dt) {
      for (let i = active.length - 1; i >= 0; i--) {
        const s = active[i];
        s.age += dt;
        const k = Math.min(1, s.age / s.life);
        if (s.update) s.update(dt, s.age, k);
        if (s.light) {
          // Der Light-Slot hängt nicht in der Schussgruppe. Die lokale Lichtposition
          // wird mit der aktuellen Gruppen-Transformation in Weltkoordinaten gesetzt.
          s.group.updateMatrixWorld(true);
          _shotLightLocal.v.copy(s.lightLocal);
          _lightWorld.v.copy(_shotLightLocal.v).applyMatrix4(s.group.matrixWorld);
          s.light.position.copy(_lightWorld.v);
        }
        if (s.age >= s.life) { active.splice(i, 1); hideShot(s); }
      }
      for (let i = 0; i < flashes.length; i++) {
        const f = flashes[i];
        if (f.age >= f.life) { f.sprite.visible = false; f.light.intensity = 0; continue; }
        f.age += dt;
        if (f.age >= f.life) { f.sprite.visible = false; f.light.intensity = 0; continue; }
        const p = 1 - f.age / f.life;
        const sc = f.size * (1.0 + 0.8 * p);
        f.sprite.scale.set(sc, sc, 1);
        f.sprite.material.opacity = 0.55 + 0.45 * p;
        f.light.intensity = (f.power || 22) * p * p; if (f.power) f.sprite.visible = false;
      }
      updateBlood(dt);
    },

    /* Vorwärmen: Pool-Objekte zeitweise sichtbar in die Haupt-Szene legen und mit
       exakt der späteren Lichtkonfiguration kompilieren. Danach wieder ausblenden. */
    warm: function (renderer, camera) {
      if (!T || !scene || !renderer || !camera) return;
      prebuildShots();
      const saved = [];
      const groups = [];
      function show(o) { saved.push({ o: o, visible: o.visible }); o.visible = true; }
      for (const type in shotPools) {
        const pool = shotPools[type];
        for (let i = 0; i < pool.all.length; i++) {
          const s = pool.all[i];
          if (s.running) continue;
          if (!s.group.parent) scene.add(s.group);
          groups.push(s.group);
          show(s.group);
          s.group.traverse(function (o) { if (o !== s.group) show(o); });
        }
      }
      for (let i = 0; i < flashes.length; i++) show(flashes[i].sprite);
      for (let i = 0; i < bloods.length; i++) {
        for (let j = 0; j < bloods[i].parts.length; j++) show(bloods[i].parts[j].sp);
      }
      try {
        scene.updateMatrixWorld(true);
        renderer.compile(scene, camera);
      } finally {
        for (let i = saved.length - 1; i >= 0; i--) saved[i].o.visible = saved[i].visible;
        for (let i = 0; i < groups.length; i++) {
          if (groups[i].parent === scene) scene.remove(groups[i]);
          groups[i].visible = false;
        }
      }
    },

    /* Kleine rote Blutwolke an der Trefferstelle (Weltkoordinaten). */
    blood: function (x, y, z) {
      if (x && typeof x === 'object') { z = x.z; y = x.y; x = x.x; }
      return spawnBlood(x, y, z);
    },
    bloodCount: function () {
      let n = 0;
      for (let i = 0; i < bloods.length; i++) if (bloods[i].age < BLOOD_LIFE) n++;
      return n;
    },

    count: function () { return active.length; },
    prebuild: prebuildShots,
    clear: function () {
      active.length = 0;
      // clear() ist der einzige normale Entsorgungsweg für Pool-Objekte.
      for (const type in shotPools) {
        const pool = shotPools[type];
        for (let i = 0; i < pool.all.length; i++) disposeShot(pool.all[i]);
      }
      shotPools = Object.create(null);
      shotLightOwners.length = 0;
      shotLightCursor = 0;
      for (let i = 0; i < shotLights.length; i++) shotLights[i].intensity = 0;
      for (let i = 0; i < flashes.length; i++) {
        flashes[i].age = flashes[i].life;
        flashes[i].sprite.visible = false;
        flashes[i].light.intensity = 0;
      }
      for (let i = 0; i < bloods.length; i++) { bloods[i].age = BLOOD_LIFE; hideBlood(bloods[i]); }
    }
  };
  GC.FX = FX;

  /* ---------------- Sound: kleine WebAudio-Synthesizer, keine Dateien nötig ---------------- */
  const Sound = (function () {
    let ctx = null, master = null, noiseBuf = null, muted = false, bus = null, volume = 0.7;
    function ensure() {
      try {
        if (!ctx) {
          const AC = window.AudioContext || window.webkitAudioContext;
          if (!AC) return null;
          ctx = new AC();
          master = ctx.createGain(); master.gain.value = 0.6 * volume; master.connect(ctx.destination);
          const len = Math.floor(ctx.sampleRate * 0.9);
          noiseBuf = ctx.createBuffer(1, len, ctx.sampleRate);
          const d = noiseBuf.getChannelData(0);
          for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
        }
        if (ctx.state === 'suspended') { const p = ctx.resume(); if (p && p.catch) p.catch(function () {}); }
        return ctx;
      } catch (e) { return null; }
    }
    function tone(type, f0, f1, t0, dur, vol, curve) {
      const o = ctx.createOscillator(), g = ctx.createGain();
      o.type = type; o.frequency.setValueAtTime(f0, t0);
      if (f1 && f1 !== f0) o.frequency.exponentialRampToValueAtTime(Math.max(1, f1), t0 + dur * (curve || 1));
      g.gain.setValueAtTime(0.0001, t0);
      g.gain.exponentialRampToValueAtTime(Math.max(0.0002, vol), t0 + 0.008);
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
      o.connect(g); g.connect(bus || master); o.start(t0); o.stop(t0 + dur + 0.03);
    }
    function noise(t0, dur, vol, f0, f1, q, type) {
      const src = ctx.createBufferSource(); src.buffer = noiseBuf; src.loop = true;
      const flt = ctx.createBiquadFilter(); flt.type = type || 'bandpass'; flt.Q.value = q || 1.2;
      flt.frequency.setValueAtTime(f0, t0);
      if (f1) flt.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t0 + dur);
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.0001, t0);
      g.gain.exponentialRampToValueAtTime(Math.max(0.0002, vol), t0 + 0.012);
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
      src.connect(flt); flt.connect(g); g.connect(bus || master); src.start(t0); src.stop(t0 + dur + 0.03);
    }
    const KINDS = {
      bell: function (t) {
        tone('sine', 880, 420, t, 0.32, 0.30);
        tone('sine', 1318, 1318, t, 0.9, 0.16);
        tone('sine', 2093, 2070, t, 0.7, 0.10);
        tone('sine', 3140, 3100, t, 0.5, 0.06);
        tone('triangle', 439, 431, t, 0.85, 0.10);
        noise(t, 0.35, 0.16, 1400, 320, 0.9, 'bandpass');
      },
      ember: function (t) {
        noise(t, 0.42, 0.42, 1900, 260, 0.8, 'bandpass');
        noise(t, 0.22, 0.18, 3800, 1200, 0.6, 'highpass');
        tone('sine', 120, 46, t, 0.26, 0.42);
        tone('sawtooth', 64, 40, t, 0.18, 0.10);
      },
      takt: function (t) {
        tone('sine', 1560, 760, t, 0.085, 0.28);
        tone('square', 320, 160, t, 0.05, 0.06);
        tone('sine', 2100, 1140, t + 0.07, 0.09, 0.15);
        noise(t, 0.045, 0.2, 4200, 2400, 0.7, 'highpass');
      },
      arc: function (t) {
        noise(t, 0.3, 0.36, 5200, 1400, 0.6, 'highpass');
        noise(t, 0.22, 0.26, 880, 360, 0.9, 'bandpass');
        tone('sawtooth', 72, 54, t, 0.3, 0.2);
        tone('square', 640, 220, t, 0.09, 0.10);
        tone('square', 980, 380, t + 0.07, 0.07, 0.09);
        tone('square', 420, 140, t + 0.13, 0.1, 0.08);
      },
      comet: function (t) {
        tone('sine', 320, 1500, t, 0.17, 0.22, 0.7);
        tone('sine', 1500, 480, t + 0.17, 0.3, 0.18);
        tone('triangle', 160, 900, t + 0.17, 0.3, 0.18);
        tone('triangle', 160, 900, t, 0.16, 0.09, 0.7);
        noise(t, 0.5, 0.24, 900, 3400, 0.8, 'bandpass');
      },
      bolt: function (t) {
        tone('sine', 230, 88, t, 0.16, 0.34);
        tone('square', 1240, 620, t, 0.07, 0.09);
        tone('sawtooth', 170, 140, t, 0.2, 0.12);
        noise(t, 0.16, 0.2, 2600, 700, 0.9, 'bandpass');
      },
      // Wespenstich: kurzer, goldener Summ-Stich – heller Square-Zick mit Bienen-Summen
      wasp: function (t) {
        tone('square', 1560, 720, t, 0.07, 0.16);
        tone('sawtooth', 233, 210, t, 0.16, 0.12); // Summen
        tone('sawtooth', 311, 280, t, 0.14, 0.07);
        tone('sine', 320, 120, t, 0.12, 0.24);
        noise(t, 0.1, 0.16, 3400, 1200, 1.1, 'bandpass');
      },
      // Drossel: dumpfer Schrot-Launch – voller Bass-Knall + Kornetschrot-Rauschen
      scatter: function (t) {
        tone('sine', 150, 44, t, 0.3, 0.5);
        tone('sawtooth', 82, 50, t, 0.2, 0.16);
        noise(t, 0.34, 0.4, 1500, 220, 0.7, 'lowpass');
        noise(t, 0.12, 0.22, 4200, 1800, 0.8, 'highpass'); // Schrot-Streuung
        tone('square', 420, 180, t + 0.03, 0.08, 0.08);
      },
      // Langeder Atempause: scharfer Präzisions-Knall – helles Snap + fallender Eis-Sweep
      rail: function (t) {
        noise(t, 0.05, 0.34, 6400, 3200, 0.6, 'highpass'); // scharfer Snap
        tone('sine', 2400, 300, t, 0.22, 0.22, 0.55);
        tone('square', 1180, 240, t, 0.1, 0.1);
        tone('sine', 180, 90, t, 0.26, 0.2);
        noise(t, 0.3, 0.12, 900, 3600, 1.4, 'bandpass'); // eisiger Schwanz
      },
      // Orbitallaser (Radarstation): Ladungs-Pfeifen von oben, dann tiefer Einschlag-Knall
      laser: function (t) {
        tone('sine', 420, 2600, t, 0.16, 0.22, 0.6);              // Pfeifen nach oben
        tone('sawtooth', 180, 1400, t, 0.14, 0.14, 0.7);
        tone('sawtooth', 92, 44, t + 0.14, 0.55, 0.34);           // Strahl brummt
        tone('sine', 60, 34, t + 0.14, 0.6, 0.5);
        noise(t + 0.2, 0.07, 0.42, 5200, 1800, 0.7, 'highpass');  // greller Aufprall-Zisch
        noise(t + 0.16, 0.6, 0.42, 1400, 160, 0.8, 'lowpass');    // Einschlag-Rumms
        tone('square', 760, 190, t + 0.2, 0.12, 0.12);
      },
      // Treffer-Bestätigung (eigener Schuss sitzt): kurzer heller Tick
      hit: function (t) {
        tone('square', 1900, 1500, t, 0.045, 0.14);
        tone('sine', 2500, 1300, t, 0.07, 0.12);
      },
      // Eigener Schaden: dumpfer Stoß, kurzes Rauschen
      hurt: function (t) {
        tone('sine', 160, 62, t, 0.2, 0.4);
        tone('sawtooth', 96, 52, t, 0.14, 0.12);
        noise(t, 0.12, 0.2, 760, 260, 0.9, 'bandpass');
      },
      // Taunt-Tanz: kleines, freches Aufsteiger-Riff mit zwei Wackel-Noten (nur für den Taunt,
      // leise über volume geregelt). Rein additiv – bestehende Klänge bleiben unverändert.
      taunt: function (t) {
        const N = [523.25, 659.25, 783.99, 1046.5]; // C5 E5 G5 C6
        for (let i = 0; i < N.length; i++) {
          const t0 = t + i * 0.085;
          tone('triangle', N[i], N[i], t0, 0.16, 0.16);
          tone('square', N[i] * 2, N[i] * 2, t0, 0.05, 0.045);
        }
        const b = t + 0.36;
        tone('sine', 880, 660, b, 0.11, 0.15);        // Wackel-Note ab
        tone('sine', 660, 880, b + 0.12, 0.11, 0.15); // und auf
        tone('triangle', 440, 440, b + 0.24, 0.22, 0.13);
        noise(t + 0.36, 0.08, 0.05, 3200, 1800, 1.0, 'highpass'); // kleiner Becken-Tick
      }
    };
    return {
      unlock: function () { ensure(); },
      // Zugriff für js/combat-sound.js (gleicher Kontext, gleicher Hauptregler)
      io: function () { const c = ensure(); return c ? { ctx: c, out: master } : null; },
      // Hauptlautstärke 0..1 (Optionen: Gesamtlautstärke × Effekte)
      setVolume: function (v) { volume = Math.max(0, Math.min(1, v)); if (master) master.gain.value = 0.6 * volume; },
      // play(kind, volume): volume (0..2) skaliert nur diesen Klang (z. B. Schüsse
      // nach Entfernung); ohne Angabe bleibt es bei der bisherigen Lautstärke.
      play: function (kind, volume) {
        if (muted) return;
        const c = ensure(); if (!c) return;
        let g = null;
        try {
          const f = KINDS[kind]; if (!f) return;
          const v = (volume == null) ? 1 : Math.max(0, Math.min(2, Number(volume) || 0));
          if (v <= 0) return;
          if (v !== 1) { g = c.createGain(); g.gain.value = v; g.connect(master); }
          bus = g;
          f(c.currentTime + 0.005);
        } catch (e) { /* Audio ist optional */ }
        bus = null;
        if (g) setTimeout(function () { try { g.disconnect(); } catch (_) { /* egal */ } }, 3000);
      },
      setMuted: function (v) { muted = !!v; },
      isMuted: function () { return muted; }
    };
  })();
  GC.Sound = Sound;
})();
