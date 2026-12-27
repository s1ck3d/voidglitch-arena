/* NULLSPUR · Heldauswahl-Vorschau (Arena)
   Abgeleitet aus Models/js/viewer.js (eigene Kopie – Models/js/viewer.js,
   Models/index.html und Models/js/effects.js bleiben unverändert).
   Zeigt genau wie der Charakter-Viewer eine der sechs Figuren (GC.chars[id].build)
   auf der runden Bühne: Ziehen = drehen, Rad = zoomen, dazu eine langsame
   Drehscheibe. Kein Schießen, keine Spiel-Tasten – nur die 3D-Vorschau, die
   von Spiel/js/hero-select.js gesteuert wird.
   Klassisches Skript: window.HeroViewer */
(function () {
  const GC = window.GC;
  const T = window.THREE;
  const canvas = document.getElementById('heroCanvas');

  if (!T || !canvas || !GC || !GC.chars) { window.HeroViewer = null; return; }

  // Software-GL (z. B. SwiftShader im Headless-Browser) ist bei voller Qualität sehr langsam:
  // dort rendert die Vorschau kleiner und ohne Kantenglättung/Schatten, damit die Auswahl flüssig bleibt.
  function isSoftwareGL() {
    try {
      const c = document.createElement('canvas');
      const gl = c.getContext('webgl2') || c.getContext('webgl');
      if (!gl) return false;
      const ext = gl.getExtension('WEBGL_debug_renderer_info');
      const name = String((ext && gl.getParameter(ext.UNMASKED_RENDERER_WEBGL)) || gl.getParameter(gl.RENDERER) || '');
      const lose = gl.getExtension('WEBGL_lose_context'); if (lose) lose.loseContext();
      return /swiftshader|llvmpipe|softpipe|software/i.test(name);
    } catch (_) { return false; }
  }
  const SOFT_GL = isSoftwareGL();

  let renderer = null;
  try {
    renderer = new T.WebGLRenderer({ canvas: canvas, antialias: !SOFT_GL, alpha: true, powerPreference: 'high-performance' });
  } catch (err) {
    console.error('[HeroViewer] WebGL nicht verfügbar:', err);
    window.HeroViewer = null;
    return;
  }
  renderer.setPixelRatio(SOFT_GL ? 0.5 : Math.min(window.devicePixelRatio || 1, 1.5));
  renderer.shadowMap.enabled = !SOFT_GL; renderer.shadowMap.type = T.VSMShadowMap;
  renderer.shadowMap.autoUpdate = false; // Schatten nur bei Bedarf neu zeichnen (spart pro Frame einen zweiten Durchlauf aller Meshes)
  if ('outputColorSpace' in renderer) renderer.outputColorSpace = T.SRGBColorSpace;
  else renderer.outputEncoding = T.sRGBEncoding;
  // Belichtung wie im Charakter-Viewer (Models/js/viewer.js): die Auswahl-Vorschau
  // soll freundlich und gut lesbar sein, ohne die Spiel-Szenen anzufassen.
  renderer.toneMapping = T.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.35;
  if ('useLegacyLights' in renderer) renderer.useLegacyLights = false;

  const scene = new T.Scene();
  const camera = new T.PerspectiveCamera(38, 1, 0.1, 120);

  // Licht wie im Viewer: Hemisphere + Key (mit Schatten) + kühle/accentfarbene Randlichter
  // (Hemisphäre heller + hellere Bodenfarbe: vorher 0x16242c/0.85 -> Gesicht und Rüstung zu dunkel)
  const hemi = new T.HemisphereLight(0xcfe8ff, 0x2a3d46, 1.2); scene.add(hemi);
  const key = new T.DirectionalLight(0xfff1de, 2.4);
  key.position.set(3.5, 6.5, 5.5); key.castShadow = true;
  // Weiche, ruhige Schatten wie im Hauptmenü-Viewer (Models/js/viewer.js): VSM mit Blur,
  // 2048er-Map und Schattenkamera eng um die Bühne (Radius 4,05 m) statt 1024er-Map mit
  // PCFSoft und Bias -0,0006 (die bei der drehenden Figur flimmerte).
  key.shadow.mapSize.set(2048, 2048);
  key.shadow.camera.near = 1; key.shadow.camera.far = 24;
  key.shadow.camera.left = -4.4; key.shadow.camera.right = 4.4; key.shadow.camera.top = 4.6; key.shadow.camera.bottom = -3.2;
  key.shadow.radius = 4; key.shadow.blurSamples = 12;
  key.shadow.bias = 0; key.shadow.normalBias = 0.02;
  scene.add(key); scene.add(key.target);
  const fill = new T.DirectionalLight(0x7ad7ff, 1.0); fill.position.set(-5, 3, 3); scene.add(fill);
  const rim = new T.PointLight(0x35f0c0, 14, 14, 2); rim.position.set(-1.6, 2.4, -3.2); scene.add(rim);
  const rim2 = new T.PointLight(0xff8a4a, 10, 14, 2); rim2.position.set(2.4, 1.6, -2.8); scene.add(rim2);
  // Prozedurale EnvMap (wie im Viewer): metallische Materialien wirken ohne
  // scene.environment schwarz, weil sie nur die Umgebung spiegeln.
  if (window.GCNoise && window.GCNoise.makeEnv) {
    try { scene.environment = GCNoise.makeEnv(T, renderer); } catch (_) { /* optional */ }
  }
  // Atmos (Fresnel-Rim-Light + Bodennebel) ist hier bewusst AUS: die Heldauswahl
  // soll clean bleiben. Aktiv nur noch in den Levels selbst (Spiel/js/game.js
  // VOIDGL.ITCH.io-Arena, Umgebung/game.js Mondlandschaft).

  // Boden / Bühne: neutraler, einfarbiger Petrol-Boden ohne Mondlandschaft-Textur.
  // Die Heldauswahl soll clean wirken – Krater/Regolith (GCNoise.moonGround) blieben
  // nur noch in den Levels selbst (Spiel/js/game.js VOIDGL.ITCH.io-Arena, Umgebung Mondlandschaft).
  const floor = new T.Mesh(new T.CircleGeometry(14, 64), new T.MeshStandardMaterial({
    color: 0x14303a, roughness: 0.85, metalness: 0.04
  }));
  // Boden liegt unter der Deckfläche der Bühnenplatte (vorher beide exakt auf y=0 ->
  // Z-Fighting zwischen Boden und Platte).
  floor.position.y = -0.03; floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; scene.add(floor);
  const padTex = window.GCNoise ? GCNoise.steelPanel(T, 8) : null;
  const pad = new T.Mesh(new T.CylinderGeometry(3.9, 4.05, 0.10, 48), new T.MeshStandardMaterial({
    color: 0x1d4652, roughness: 0.6, metalness: 0.15,
    map: padTex ? padTex.map : null,
    normalMap: padTex ? padTex.normalMap : null,
    normalScale: new T.Vector2(0.7, 0.7)
  }));
  // Deckfläche der Platte liegt bei y=+0,015 (Wände reichen bis -0,085 in den Boden hinein).
  pad.position.y = -0.035; pad.receiveShadow = true; scene.add(pad);
  // Deko-Ebenen über der Platte: klar gestaffelt, ohne Tiefenschreiben und in fester
  // Zeichenreihenfolge – kein Z-Fighting zwischen Ringen, Ziellinie, Markierungen und Schattenfleck.
  for (const r of [3.9, 2.6, 1.3]) {
    const ring = new T.Mesh(new T.RingGeometry(r - 0.02, r + 0.02, 96), new T.MeshBasicMaterial({ color: 0x2fb8a8, transparent: true, opacity: 0.38, side: T.DoubleSide, depthWrite: false }));
    ring.rotation.x = -Math.PI / 2; ring.position.y = 0.030; ring.renderOrder = 1; scene.add(ring);
  }
  const aimLine = new T.Mesh(new T.PlaneGeometry(0.06, 5.2), new T.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.06, depthWrite: false }));
  aimLine.rotation.x = -Math.PI / 2; aimLine.position.set(0, 0.026, 2.6); aimLine.renderOrder = 1; scene.add(aimLine);
  for (let i = 0; i < 12; i++) {
    const a = i / 12 * Math.PI * 2;
    const tick = new T.Mesh(new T.BoxGeometry(0.035, 0.01, 0.42), new T.MeshBasicMaterial({ color: 0x2fb8a8, transparent: true, opacity: 0.30, depthWrite: false }));
    tick.position.set(Math.sin(a) * 3.35, 0.032, Math.cos(a) * 3.35); tick.rotation.y = a; tick.renderOrder = 1; scene.add(tick);
  }

  // Bodenschatten-Ersatz unter dem Charakter (weicher dunkler Fleck)
  function softDotTex() {
    const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d');
    const gr = g.createRadialGradient(64, 64, 4, 64, 64, 62);
    gr.addColorStop(0, 'rgba(0,0,0,0.85)'); gr.addColorStop(0.55, 'rgba(0,0,0,0.45)'); gr.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = gr; g.fillRect(0, 0, 128, 128);
    return new T.CanvasTexture(c);
  }
  const blob = new T.Mesh(new T.PlaneGeometry(1.7, 1.5), new T.MeshBasicMaterial({ map: softDotTex(), transparent: true, opacity: 0.5, depthWrite: false }));
  blob.rotation.x = -Math.PI / 2; blob.position.y = 0.036; blob.renderOrder = 2; scene.add(blob);

  /* ---------------- Zustand ---------------- */
  const player = { x: 0, y: 0, z: 0, walk: 0, gait: 0, air: 0, land: 0, ready: 0, recoil: 0, dir: 1 };
  const cam = { az: -0.42, pol: 1.42, dist: 5.6, tAz: -0.42, tPol: 1.42, tDist: 5.6 };
  const pointer = { down: false, id: -1, x: 0, y: 0, moved: 0, button: 0 };
  const accentColor = new T.Color(0x35f0c0);

  let currentId = null, def = null, holder = null, model = null;
  let time = 0, spin = 0, visible = false, destroyed = false, lastDraggedAt = -10, rafId = 0, lastShadowAt = -1;

  function disposeHolder() {
    if (!holder) return;
    scene.remove(holder);
    holder.traverse(function (o) {
      if (o.isMesh) {
        if (o.geometry) o.geometry.dispose();
        const mats = Array.isArray(o.material) ? o.material : [o.material];
        for (const m of mats) { if (!m) continue; for (const k in m) { const v = m[k]; if (v && v.isTexture) v.dispose(); } if (m.dispose) m.dispose(); }
      }
    });
    holder = null; model = null;
  }

  function updateCamera(dt) {
    const k = dt > 0 ? 1 - Math.exp(-dt * 10) : 1;
    cam.az += (cam.tAz - cam.az) * k; cam.pol += (cam.tPol - cam.pol) * k; cam.dist += (cam.tDist - cam.dist) * k;
    const cy = (model && model.centerY ? model.centerY : 1.0);
    const target = new T.Vector3(player.x * 0.75, cy + 0.04, player.z * 0.75);
    const sp = Math.sin(cam.pol), cp = Math.cos(cam.pol);
    camera.position.set(target.x + cam.dist * sp * Math.sin(cam.az), target.y + cam.dist * cp, target.z + cam.dist * sp * Math.cos(cam.az));
    camera.position.y = Math.max(0.25, camera.position.y);
    camera.lookAt(target.x, target.y, target.z);
  }

  function applyViewDist() {
    const d = Math.max(4.2, ((model && model.height) || 1.9) * 2.35 + 0.55);
    cam.tDist = d; cam.dist = d;
    updateCamera(0);
  }

  // Waffe wechseln: merken und Vorschau mit neuem Waffenmodell neu aufbauen
  // (Parität zu Models/js/viewer.js → window.Viewer.setWeapon).
  function setWeapon(name) {
    if (!name) return;
    currentWeapon = name;
    if (currentId) selectChar(currentId);
  }

  let currentWeapon = null;

  function selectChar(id) {
    if (!GC.chars[id]) return;
    currentId = id; def = GC.chars[id];
    disposeHolder();
    holder = new T.Group(); scene.add(holder);
    try {
      model = def.build(T, holder);
    } catch (err) {
      console.error('[HeroViewer] Figur ' + id + ' konnte nicht gebaut werden:', err);
      holder.add(new T.Mesh(new T.BoxGeometry(0.6, 1.6, 0.4), new T.MeshStandardMaterial({ color: 0xff3366 })));
      model = { height: 1.8, centerY: 1.0, muzzle: null, update: function () {} };
    }
    holder.traverse(function (o) {
      if (o.isMesh) {
        o.castShadow = o.castShadow !== false; o.receiveShadow = true;
        if (o.material && o.material.transparent && o.material.depthWrite === false) o.castShadow = false;
      }
    });
    if (model.muzzle) model.muzzle.visible = false;
    // Gewählte Waffe sofort als eigenes 3D-Modell an die Waffengruppe hängen (Parität zum
    // Hauptmenü-Viewer Models/js/viewer.js): die Vorschau zeigt den Helden mit der Waffe,
    // die gerade im Waffenfenster ausgewählt ist – nicht erst beim Start der Arena.
    if (currentWeapon && window.NULLSPUR_WEAPON_MODELS) {
      try { window.NULLSPUR_WEAPON_MODELS.apply(T, model, currentWeapon); } catch (err) { console.warn('[HeroViewer] Waffenmodell:', err); }
    }
    // Akzentfarbe der Bühne anpassen (wie im Viewer)
    accentColor.set(def.accent || '#35f0c0');
    rim.color.copy(accentColor);
    rim2.color.set(def.accent2 || '#ff8a4a');
    aimLine.material.color.copy(accentColor);
    // Zustand zurücksetzen: frontale Ansicht, Drehscheibe bei 0
    player.land = 0; player.recoil = 0; spin = 0;
    holder.rotation.set(0, 0, 0);
    cam.az = cam.tAz = -0.42; cam.pol = cam.tPol = 1.42;
    applyViewDist();
    renderer.shadowMap.needsUpdate = true;
  }

  // Figur links einrücken: rechts bleibt Platz (der Bug-Report nennt dort das Panel; in der
  // Arena-Auswahl ist die rechte Seite frei). Nur die Projektion wird verschoben, Kamera und
  // Blickwinkel bleiben gleich – Drehen, Zoomen und Beleuchtung ändern sich dadurch nicht.
  const viewOff = { x: -1, w: 0, h: 0 };
  function applyPreviewOffset(w, h) {
    const off = Math.round(w * (w >= 900 ? 0.12 : 0.06));
    if (off === viewOff.x && w === viewOff.w && h === viewOff.h) return;
    viewOff.x = off; viewOff.w = w; viewOff.h = h;
    if (off > 0) camera.setViewOffset(w, h, off, 0, w, h);
    else camera.clearViewOffset();
    camera.updateProjectionMatrix();
  }
  function resize() {
    const w = canvas.clientWidth || window.innerWidth, h = canvas.clientHeight || window.innerHeight;
    if (w < 2 || h < 2) return;
    const pr = renderer.getPixelRatio();
    if (canvas.width !== Math.floor(w * pr) || canvas.height !== Math.floor(h * pr)) {
      renderer.setSize(w, h, false);
      camera.aspect = w / Math.max(1, h);
    }
    applyPreviewOffset(w, h);
  }

  /* ---------------- Maus / Touch: Ziehen dreht, Rad zoomt (wie im Viewer) ---------------- */
  canvas.addEventListener('contextmenu', function (e) { e.preventDefault(); });
  canvas.addEventListener('pointerdown', function (e) {
    canvas.setPointerCapture && canvas.setPointerCapture(e.pointerId);
    pointer.down = true; pointer.id = e.pointerId; pointer.x = e.clientX; pointer.y = e.clientY; pointer.moved = 0; pointer.button = e.button;
    lastDraggedAt = time;
  });
  canvas.addEventListener('pointermove', function (e) {
    if (!pointer.down || e.pointerId !== pointer.id) return;
    const dx = e.clientX - pointer.x, dy = e.clientY - pointer.y;
    pointer.x = e.clientX; pointer.y = e.clientY; pointer.moved += Math.abs(dx) + Math.abs(dy);
    if (pointer.moved > 5) {
      cam.tAz -= dx * 0.0075; cam.tPol = Math.max(0.55, Math.min(1.72, cam.tPol - dy * 0.0055));
      lastDraggedAt = time;
    }
  });
  function endPointer(e) {
    if (!pointer.down || (e && e.pointerId !== pointer.id)) return;
    pointer.down = false;
    lastDraggedAt = time;
  }
  canvas.addEventListener('pointerup', endPointer);
  canvas.addEventListener('pointercancel', endPointer);
  canvas.addEventListener('wheel', function (e) {
    e.preventDefault();
    cam.tDist = Math.max(2.2, Math.min(11, cam.tDist * (1 + Math.sign(e.deltaY) * 0.09)));
  }, { passive: false });

  /* ---------------- Hauptschleife (nur sichtbar aktiv) ---------------- */
  let last = performance.now();
  function frame(now) {
    if (destroyed) return;
    rafId = requestAnimationFrame(frame);
    let dt = (now - last) / 1000; last = now;
    if (!(dt > 0)) dt = 0.016;
    if (dt > 0.05) dt = 0.05;
    if (!visible) return;
    time += dt;
    resize();
    if (!holder || !model || !def) { renderer.render(scene, camera); return; }

    // Langsame Drehscheibe, solange niemand zieht
    if (!pointer.down && (time - lastDraggedAt) > 0.8) spin += dt * 0.42;
    holder.rotation.set(0, spin, 0);
    // Schatten der Drehscheibe in kurzen Abständen nachziehen (20×/s: ruhiger als 8×/s, ohne jeden Frame)
    if ((time - lastShadowAt) > 0.05) { lastShadowAt = time; renderer.shadowMap.needsUpdate = true; }
    player.land *= Math.exp(-dt * 7.5); if (player.land < 0.001) player.land = 0;

    const st = { ready: 0, recoil: 0, walk: 0, gait: 0, air: 0, crouch: 0, land: player.land, dir: 1 };
    if (model.update) {
      try { model.update(dt, time, st); } catch (err) { console.error('[HeroViewer] update-Fehler:', err); model.update = null; }
    }
    updateCamera(dt);
    renderer.render(scene, camera);
  }

  let started = false;
  function setVisible(v) {
    visible = !!v;
    if (visible) {
      // Erst beim ersten Anzeigen bauen/animieren (direkter Arena-Start mit chosen=1 braucht keine Vorschau).
      if (!started) {
        started = true;
        if (!holder) {
          const ids = charOrder();
          if (ids.length) selectChar(ids.indexOf('vanta') >= 0 ? 'vanta' : ids[0]);
        }
        last = performance.now();
        rafId = requestAnimationFrame(frame);
      }
      last = performance.now();
      resize();
    }
  }

  function destroy() {
    if (destroyed) return;
    destroyed = true; visible = false;
    cancelAnimationFrame(rafId);
    disposeHolder();
    try { renderer.dispose(); if (renderer.forceContextLoss) renderer.forceContextLoss(); } catch (_) { /* egal */ }
  }

  /* ---------------- Reihenfolge wie im Viewer (Chips) ---------------- */
  function charOrder() {
    const ids = (GC.order || Object.keys(GC.chars)).slice();
    const wanted = ['kipp', 'odra', 'vesper', 'nyxa', 'korvax', 'vanta'];
    ids.sort(function (a, b) { const ia = wanted.indexOf(a), ib = wanted.indexOf(b); return (ia < 0 ? 99 : ia) - (ib < 0 ? 99 : ib); });
    return ids;
  }

  // Öffentliche Vorschau-API – gleiche Oberfläche wie window.Viewer (select/def/charIds/cam),
  // damit Spiel/js/hero-select.js mit beiden Ansichten identisch arbeitet.
  const api = {
    select: selectChar,
    setWeapon: setWeapon,
    get def() { return def; },
    get model() { return model; },
    get currentId() { return currentId; },
    charIds: charOrder(),
    state: player, cam: cam, renderer: renderer, scene: scene, camera: camera,
    setVisible: setVisible, isVisible: function () { return visible; }, destroy: destroy, resize: resize,
    get destroyed() { return destroyed; }
  };
  window.HeroViewer = api;
  window.HeroPreview = api;
})();
