/* Charakter-Viewer für die 6 Arena-Charaktere.
   Klassisches Skript (kein Build-Schritt, läuft per http:// und file://).
   Steuerung: Ziehen = drehen, Rad = zoomen, A/D bzw. ←/→ = seitlich laufen,
   W/S bzw. ↑/↓ = vorwärts/rückwärts laufen (in Blickrichtung), Shift = Sprint,
   Leertaste = springen, Dodge links/rechts per Buttons ⇤/⇥, F oder Klick = Schuss, R halten = zielen. */
(function () {
  const GC = window.GC;
  const T = window.THREE;

  /* i18n: t(key, vars, fallback) über window.I18N (js/i18n.js). Fehlt es, gilt der
     bisherige deutsche Text. Charaktertexte liegen unter chars.<id>.<feld>. */
  function t(key, vars, fallback) {
    return (window.I18N && window.I18N.t) ? window.I18N.t(key, vars, fallback) : fallback;
  }
  function charText(id, field, fallback) {
    return t('chars.' + id + '.' + field, null, fallback || '');
  }
  const WEAPON_I18N_KEYS = { 'Wespenstich': 'wespenstich', 'Drossel': 'drossel', 'Langeder Atempause': 'langeder', 'Donnerkeil': 'donnerkeil' };
  function weaponLabel(weaponName, fallbackLabel) {
    const key = WEAPON_I18N_KEYS[weaponName];
    return key ? t('weapon.' + key + '.label', null, fallbackLabel || '') : (fallbackLabel || '');
  }

  const canvas = document.getElementById('stage');
  const loadingBox = document.getElementById('loading');
  const chipsBox = document.getElementById('chips');
  const iName = document.getElementById('c-name');
  const iSub = document.getElementById('c-sub');
  const iWeapon = document.getElementById('c-weapon');
  const iShot = document.getElementById('c-shot');
  const iDesc = document.getElementById('c-desc');
  const iHeight = document.getElementById('c-height');
  const stState = document.getElementById('st-state');
  const stShot = document.getElementById('st-shot');
  const stCd = document.getElementById('st-cd');
  const btnMute = document.getElementById('btn-mute');
  const btnReset = document.getElementById('btn-reset');

  if (!T) {
    if (loadingBox) { loadingBox.classList.remove('hidden'); loadingBox.textContent = t('viewer.noThree', null, 'Three.js konnte nicht geladen werden.'); }
    return;
  }

  /* ---------------- Renderer / Szene ---------------- */
  const renderer = new T.WebGLRenderer({ canvas: canvas, antialias: true, alpha: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5)); // vorher 2: auf Retina 4× Pixel für 250k-Dreiecke
  // Weiche gerichtete Schatten: VSM mit Blur (echte Weichzeiche über shadow.radius),
  // ?shadow=pcf schaltet auf das alte PCFSoft zurück.
  const useVSM = !/[?&]shadow=pcf/.test(location.search);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = useVSM ? T.VSMShadowMap : T.PCFSoftShadowMap;
  if ('outputColorSpace' in renderer) renderer.outputColorSpace = T.SRGBColorSpace;
  else renderer.outputEncoding = T.sRGBEncoding;
  renderer.toneMapping = T.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.35;
  // Physikalisch korrekte Lichtstärken (r152): Punktlichter der Effekte (Intensität ~22) brennen sonst aus
  if ('useLegacyLights' in renderer) renderer.useLegacyLights = false;
  if (window.GCAO) window.GCAO.init(renderer);

  const scene = new T.Scene();
  const camera = new T.PerspectiveCamera(38, 1, 0.1, 120);

  // Licht: Hemisphere + Key (mit Schatten) + kühle/accentfarbene Randlichter
  // Vorher: Ground-Farbe 0x16242c fast schwarz, Intensität 0.85 -> alles zu dunkel.
  const hemi = new T.HemisphereLight(0xcfe8ff, 0x2a3d46, 1.2); scene.add(hemi);
  const key = new T.DirectionalLight(0xfff1de, 2.4);
  key.position.set(3.5, 6.5, 5.5); key.castShadow = true;
  key.shadow.mapSize.set(2048, 2048);
  key.shadow.camera.near = 1; key.shadow.camera.far = 24;
  // Schattenkamera enger um die Bühne (Radius 4,05 m): mehr Texel pro Meter -> ruhigere, weichere Kanten.
  // (In Lichtkoordinaten reicht die Bühne ca. ±4,05 seitlich und -2,9 … +2,9; Figur bis +1,6 darüber.)
  key.shadow.camera.left = -4.4; key.shadow.camera.right = 4.4; key.shadow.camera.top = 4.6; key.shadow.camera.bottom = -3.2;
  // VSM: radius/blurSamples erzeugen die Weichheit, bias muss 0 sein (sonst Light-Bleeding-Acne)
  key.shadow.radius = useVSM ? 4 : 1;
  key.shadow.blurSamples = 12;
  key.shadow.bias = useVSM ? 0 : -0.0006;
  key.shadow.normalBias = 0.02;
  scene.add(key); scene.add(key.target);
  const fill = new T.DirectionalLight(0x7ad7ff, 1.0); fill.position.set(-5, 3, 3); scene.add(fill);
  const rim = new T.PointLight(0x35f0c0, 14, 14, 2); rim.position.set(-1.6, 2.4, -3.2); scene.add(rim);
  const rim2 = new T.PointLight(0xff8a4a, 10, 14, 2); rim2.position.set(2.4, 1.6, -2.8); scene.add(rim2);
  // Prozedurale EnvMap: gibt metallischen Materialien (Rüstung, Boden) Reflektionen,
  // die ohne scene.environment physikalisch schwarz wirken.
  if (window.GCNoise && window.GCNoise.makeEnv) {
    try { scene.environment = GCNoise.makeEnv(T, renderer); } catch (_) { /* optional */ }
  }
  // Atmos (Fresnel-Rim-Light + Bodennebel) ist hier bewusst AUS: die Viewer-Bühne
  // dient als Hintergrund des Hauptmenüs und soll clean bleiben. Aktiv nur noch in
  // den Levels selbst (Spiel/js/game.js VOIDGL.ITCH.io-Arena, Umgebung/game.js Mondlandschaft).

  /* ---------------- Boden / Arena ---------------- */
  // Floor/Pad vorher dunkel (0x0d1a20) und stark metallisch (0.35/0.55) ohne EnvMap -> schwarz.
  // Jetzt: hellere Farben, wenig Metalness, prozedurale Regolith-/Panel-Texturen mit Normal-Maps.
  const floorTex = window.GCNoise ? GCNoise.moonGround(T, 10) : null;
  const floor = new T.Mesh(new T.CircleGeometry(14, 64), new T.MeshStandardMaterial({
    color: 0x14303a, roughness: 0.85, metalness: 0.04,
    map: floorTex ? floorTex.map : null,
    normalMap: floorTex ? floorTex.normalMap : null,
    normalScale: new T.Vector2(0.9, 0.9)
  }));
  // Boden liegt unter der Deckfläche der Bühnenplatte (vorher lagen beide exakt auf y=0 ->
  // Z-Fighting: Regolith- und Panel-Textur flimmerten ineinander).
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
  // Deko-Ebenen über der Platte: klar übereinander gestaffelt, ohne Tiefenschreiben und in fester
  // Zeichenreihenfolge – so können sich Ringe, Ziellinie, Markierungen und Schattenfleck nicht
  // gegenseitig die Tiefe wegstreitig machen.
  for (const r of [3.9, 2.6, 1.3]) {
    const ring = new T.Mesh(new T.RingGeometry(r - 0.02, r + 0.02, 96), new T.MeshBasicMaterial({ color: 0x2fb8a8, transparent: true, opacity: 0.38, side: T.DoubleSide, depthWrite: false }));
    ring.rotation.x = -Math.PI / 2; ring.position.y = 0.030; ring.renderOrder = 1; scene.add(ring);
  }
  const aimLine = new T.Mesh(new T.PlaneGeometry(0.06, 5.2), new T.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.06, depthWrite: false }));
  aimLine.rotation.x = -Math.PI / 2; aimLine.position.set(0, 0.026, 2.6); aimLine.renderOrder = 1; scene.add(aimLine);
  // 8 Markierungslinien auf dem Pad
  for (let i = 0; i < 12; i++) {
    const a = i / 12 * Math.PI * 2;
    const tick = new T.Mesh(new T.BoxGeometry(0.035, 0.01, 0.42), new T.MeshBasicMaterial({ color: 0x2fb8a8, transparent: true, opacity: 0.30, depthWrite: false }));
    tick.position.set(Math.sin(a) * 3.35, 0.032, Math.cos(a) * 3.35); tick.rotation.y = a; tick.renderOrder = 1; scene.add(tick);
  }

  // Bodenschatten-Ersatz unter dem Charakter (weicher dunkler Fleck, folgt x)
  function softDotTex() {
    const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d');
    const gr = g.createRadialGradient(64, 64, 4, 64, 64, 62);
    gr.addColorStop(0, 'rgba(0,0,0,0.85)'); gr.addColorStop(0.55, 'rgba(0,0,0,0.45)'); gr.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = gr; g.fillRect(0, 0, 128, 128);
    const t = new T.CanvasTexture(c); return t;
  }
  const blob = new T.Mesh(new T.PlaneGeometry(1.7, 1.5), new T.MeshBasicMaterial({ map: softDotTex(), transparent: true, opacity: 0.62, depthWrite: false }));
  blob.rotation.x = -Math.PI / 2; blob.position.y = 0.036; blob.renderOrder = 2; scene.add(blob);

  // Dodge-Spur (expandierender Ring am Boden)
  const trailMat = new T.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0, blending: T.AdditiveBlending, depthWrite: false, side: T.DoubleSide });
  const trailRing = new T.Mesh(new T.RingGeometry(0.55, 0.72, 40), trailMat);
  trailRing.rotation.x = -Math.PI / 2; trailRing.position.y = 0.042; trailRing.renderOrder = 3; scene.add(trailRing);
  let trailAge = 1, trailDir = 1;

  // Lande-Staubring
  const dustMat = new T.MeshBasicMaterial({ color: 0xdfefff, transparent: true, opacity: 0, depthWrite: false, side: T.DoubleSide });
  const dustRing = new T.Mesh(new T.RingGeometry(0.5, 0.62, 40), dustMat);
  dustRing.rotation.x = -Math.PI / 2; dustRing.position.y = 0.046; dustRing.renderOrder = 3; scene.add(dustRing);
  let dustAge = 1;

  // Schuss-Spur: kurzer heller Blitz-Strahl von der Mündung nach vorn (verstärkt den Effekt)
  const beamMat = new T.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0, blending: T.AdditiveBlending, depthWrite: false });
  const beam = new T.Mesh(new T.CylinderGeometry(0.018, 0.035, 0.9, 8, 1, true), beamMat);
  beam.visible = false; scene.add(beam);
  let beamAge = 1;

  FX_INIT();

  /* ---------------- Zustand ---------------- */
  const GROUND = 0, LIMIT = 3.25;
  const player = {
    x: 0, y: 0, z: 0, vy: 0, onGround: true,
    walk: 0, gait: 0, air: 0, land: 0, ready: 0, recoil: 0,
    dodge: 0, dodgeDir: 0, dodgeCd: 0, tilt: 0, pitch: 0,
    // moving = seitlich (A/D), fwd = vor/zurück (W/S: +1 vorwärts, -1 rückwärts),
    // dir = Gangrichtung für die Laufanimation (+1 vorwärts/seitlich, -1 rückwärts)
    moving: -1, fwd: 0, dir: 1, sprint: false, aimHold: false, combatUntil: 0
  };
  const keys = Object.create(null);
  const cam = { az: -0.42, pol: 1.42, dist: 5.6, tAz: -0.42, tPol: 1.42, tDist: 5.6, auto: 0, shake: 0 };
  const pointer = { down: false, id: -1, x: 0, y: 0, moved: 0, button: 0 };
  const pinch = { active: false, d0: 0, dist0: 0 };

  let currentId = null, def = null, holder = null, model = null;

  /* ---------------- Menü-Tanz: alle 6 Figuren im Kreis (Hauptmenü-Hintergrund) -------
     Solange das Hauptmenü offen ist (body.menu-open, ohne Loadout/Heldauswahl), steht
     die Bühne als lebendiger Hintergrund: die sechs Helden tanzen dauerhaft den
     Chicken-Tanz (st.dance = 1, wie der Spiel-Taunt in Spiel/js/fighter.js: Füße fest
     am Boden, Arme/Flügel flattern steil auf und ab, Hüfte wackelt, Knie wippen, Kopf
     nickt) im Kreis auf der Platte, leicht versetzt im Takt (eigene Zeitbasis pro
     Figur), und die Kamera fährt permanent sanft hin und her. Kein Atmos (kein
     Fresnel-Rim, kein Bodennebel) — die Bühne bleibt clean. */
  const DANCE_ORDER = ['kipp', 'odra', 'vesper', 'nyxa', 'korvax', 'vanta'];
  const DANCE_RADIUS = 3.05;   // Kreisradius auf der Bühnenplatte (Platte: 3,9 m):
                               // weiter auseinander und näher am Außenring als vorher (2,15)
  const DANCE_BEAT = 1.05;     // Grundschlag in rad/s (halbiert, wie dg = t * 5.25 in den
                               // Charaktermodellen: ~3 s pro Tanzcyklus)
  const dance = { active: false, built: false, group: null, dancers: [] };
  let danceCamHoldUntil = -1;  // Zeitstempel (viewer-time): kurze User-Kamera nach Drag

  function danceWanted() {
    return document.body.classList.contains('menu-open') &&
      !document.body.classList.contains('menu-loadout') &&
      !document.body.classList.contains('hero-open');
  }

  function buildDance() {
    if (dance.built) return;
    dance.built = true;
    dance.group = new T.Group();
    let ids = DANCE_ORDER.filter(function (id) { return !!GC.chars[id]; });
    if (!ids.length) ids = GC.order.slice();
    const n = ids.length;
    ids.forEach(function (id, i) {
      const d = GC.chars[id];
      const h = new T.Group();
      let m;
      try { m = d.build(T, h); }
      catch (err) {
        console.error('Tanzfigur ' + id + ' konnte nicht gebaut werden:', err);
        h.add(new T.Mesh(new T.BoxGeometry(0.6, 1.6, 0.4), new T.MeshStandardMaterial({ color: 0xff3366 })));
        m = { height: 1.8, centerY: 1.0, muzzle: null, update: function () {} };
      }
      h.traverse(function (o) { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; if (o.material && o.material.transparent && o.material.depthWrite === false) o.castShadow = false; } });
      if (m.muzzle) m.muzzle.visible = false;
      if (window.GCOptimize) { try { window.GCOptimize.optimizeCharacter(T, m, h); } catch (err) { console.warn('[Opt-Tanz]', err); } }
      // Platz auf dem Kreis; Figur blickt nach +Z -> zum Mittelpunkt drehen (a + π)
      const a = (i / n) * Math.PI * 2;
      h.position.set(Math.sin(a) * DANCE_RADIUS, 0, Math.cos(a) * DANCE_RADIUS);
      h.rotation.y = a + Math.PI;
      dance.group.add(h);
      // Weicher Schattenfleck unter der tanzenden Figur (folgt dem Hüpfen)
      const blob2 = new T.Mesh(new T.PlaneGeometry(1.5, 1.35), new T.MeshBasicMaterial({ map: softDotTex(), transparent: true, opacity: 0.5, depthWrite: false }));
      blob2.rotation.x = -Math.PI / 2;
      blob2.position.set(Math.sin(a) * DANCE_RADIUS, 0.036, Math.cos(a) * DANCE_RADIUS);
      blob2.renderOrder = 2;
      dance.group.add(blob2);
      dance.dancers.push({
        id: id, holder: h, model: m, blob: blob2, baseYaw: a + Math.PI,
        phase: i * (Math.PI * 2 / n) + i * 0.35,   // versetzt im Takt
        gait: i * 1.3, land: 0, prevHop: 0,
        hopAmp: 0.85 + (i % 3) * 0.18,            // leichte Unterschiede pro Figur
        spin: (i % 2 ? 1 : -1)
      });
    });
    scene.add(dance.group);
    dance.group.visible = false;
  }

  function setDanceMode(on) {
    dance.active = on;
    if (on) {
      buildDance();
      dance.group.visible = true;
      if (holder) holder.visible = false;   // Einzelvorschau ausblenden, Tanzgruppe zeigt
      blob.visible = false;
      trailRing.visible = false; dustRing.visible = false;
    } else {
      if (dance.group) dance.group.visible = false;
      if (holder) holder.visible = true;
      blob.visible = true;
      trailRing.visible = true; dustRing.visible = true;
    }
  }

  function updateDance(dt, t) {
    for (let i = 0; i < dance.dancers.length; i++) {
      const d = dance.dancers[i];
      const beat = t * DANCE_BEAT + d.phase;
      // Dauerhafter Chicken-Tanz: dance = 1 (wie der Spiel-Taunt in Spiel/js/fighter.js).
      // Jede Figur bekommt eine eigene Zeitbasis (t + Phase), dadurch läuft ihr
      // Tanzschlag leicht versetzt zum Grundschlag der anderen.
      const dt2 = t + d.phase * 0.7;
      // Feste Kampfhaltung (ready = 1): dadurch bleiben die Fußstellungen ruhig am Boden
      // und die Füße rutschen nicht mit dem Atem-Mix hin und her. walk = 0 -> keine Schritte.
      const ready = 1;
      const recoil = Math.pow(Math.max(0, Math.sin(beat * 0.5 + 0.4)), 14) * 0.9; // periodische Rückstoß-Schüsse (Glut-/Rückstoß-Impuls)

      const st = { ready: ready, recoil: recoil, walk: 0, gait: dt2 * 5.25, air: 0, crouch: 0, land: 0, dir: 1, dance: 1 };
      if (d.model.update) { try { d.model.update(dt, dt2, st); } catch (err) { d.model.update = null; } }

      const h = d.holder;
      // Hüftwackeln, Flügelschlag und Nicken kommen aus dem Modell (Chicken-Tanz); hier nur
      // leichte eigene Wippelemente der Gruppe, damit sie lebendig bleibt: sanftes Drehen
      // und ein leichtes seitliches Mitrollen im Takt des Hüftschwungs.
      h.position.y = 0;
      h.rotation.y = d.baseYaw + Math.sin(t * 0.55 * d.spin + d.phase) * 0.18;  // langsames Drehen/Wippen
      h.rotation.z = Math.sin(t * 5.25 + d.phase * 0.7) * 0.045;                 // rollt mit dem Hüftschwung
      h.rotation.x = 0;
      h.scale.set(1, 1, 1);

      // Schattenfleck bleibt statisch unter der tanzenden Figur
      d.blob.scale.set(1, 1, 1);
      d.blob.material.opacity = 0.5;
    }
  }
  // Gewählte Waffe (Hauptmenü): überschreibt Shot und Waffenmodell der Vorschau.
  let currentWeapon = null;
  try { currentWeapon = localStorage.getItem('nullspur-weapon'); } catch (_) { /* optional */ }
  function weaponShot() {
    const W = window.NULLSPUR_WEAPONS;
    if (W && W.visualOf && currentWeapon) {
      const v = W.visualOf(currentWeapon);
      if (v && v.shot) return v.shot;
    }
    return def ? def.shot : null;
  }
  let time = 0, nextShot = 0, lastShotT = -10, shotCount = 0, readyTarget = 0;
  const accentColor = new T.Color(0x35f0c0);

  function FX_INIT() {
    if (GC.FX && GC.FX.init) GC.FX.init(T, scene);
    if (GC.Sound && GC.Sound.unlock) { /* Unlock erst bei der ersten Geste */ }
  }

  /* ---------------- Charakter-Auswahl ---------------- */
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

  function selectChar(id, keepChips) {
    if (!GC.chars[id]) return;
    currentId = id; def = GC.chars[id];
    disposeHolder();
    if (GC.FX && GC.FX.clear) GC.FX.clear();
    holder = new T.Group(); scene.add(holder);
    try {
      model = def.build(T, holder);
    } catch (err) {
      console.error('Figur ' + id + ' konnte nicht gebaut werden:', err);
      holder.add(new T.Mesh(new T.BoxGeometry(0.6, 1.6, 0.4), new T.MeshStandardMaterial({ color: 0xff3366 })));
      model = { height: 1.8, centerY: 1.0, muzzle: null, update: function () {} };
    }
    holder.traverse(function (o) { if (o.isMesh) { o.castShadow = o.castShadow !== false; o.receiveShadow = true; if (o.material && o.material.transparent && o.material.depthWrite === false) o.castShadow = false; } });
    if (model.muzzle) model.muzzle.visible = false;
    if (window.GCOptimize) {
      try { window.GCOptimize.optimizeCharacter(T, model, holder); } catch (err) { console.warn('[Opt]', err); }
    }
    // Gewählte Waffe als eigenes 3D-Modell an die Waffengruppe hängen
    if (currentWeapon && window.NULLSPUR_WEAPON_MODELS) {
      try { window.NULLSPUR_WEAPON_MODELS.apply(T, model, currentWeapon); } catch (err) { console.warn('[Waffenmodell]', err); }
    }
    // Akzentfarbe der Bühne anpassen
    accentColor.set(def.accent || '#35f0c0');
    rim.color.copy(accentColor);
    rim2.color.set(def.accent2 || '#ff8a4a');
    trailMat.color.copy(accentColor);
    aimLine.material.color.copy(accentColor);
    // Zustand zurücksetzen
    player.recoil = 0; player.dodge = 0; player.dodgeCd = 0; player.tilt = 0; player.pitch = 0;
    player.fwd = 0; player.dir = 1;
    player.ready = 0; nextShot = 0; lastShotT = -10; player.combatUntil = 0;
    // Info-Panel
    updateInfoPanel();
    document.documentElement.style.setProperty('--accent', def.accent || '#35f0c0');
    document.documentElement.style.setProperty('--accent2', def.accent2 || '#ff8a4a');
    // Chips
    const chips = chipsBox.querySelectorAll('.chip');
    chips.forEach(function (c) { c.classList.toggle('active', c.dataset.id === id); });
    // Kamera sanft auf Standardansicht drehen, aber Zoom behalten
    cam.tPol = cam.pol; cam.tAz = cam.az;
    if (!keepChips) cam.tDist = viewDist();
  }

  // Info-Panel + Schuss-Anzeige in der aktuellen Sprache (auch nach Sprachwechsel).
  function updateInfoPanel() {
    if (!currentId || !def) return;
    const id = currentId;
    const wv = weaponShot();
    const vis = currentWeapon && window.NULLSPUR_WEAPONS && window.NULLSPUR_WEAPONS.visualOf && window.NULLSPUR_WEAPONS.visualOf(currentWeapon);
    const visLabel = (vis && vis.label) || '';
    iName.textContent = def.name || id;
    iSub.textContent = charText(id, 'subtitle', def.subtitle);
    iWeapon.textContent = (currentWeapon ? weaponLabel(currentWeapon, visLabel || def.weapon) : charText(id, 'weapon', def.weapon)) || '–';
    const shotName = wv ? charText(id, 'shot', wv.name) : '–';
    iShot.textContent = shotName;
    iDesc.textContent = charText(id, 'desc', def.desc);
    iHeight.textContent = (model && model.height ? model.height.toFixed(2).replace('.', ',') : '–') + ' m';
    if (stShot) stShot.textContent = shotName;
  }

  // Chip-Beschriftungen (Name bleibt, Untertitel folgt der Sprache) in-place aktualisieren.
  function refreshChipTexts() {
    Array.from(chipsBox.querySelectorAll('.chip')).forEach(function (c) {
      const d = GC.chars[c.dataset.id];
      if (!d) return;
      const b = c.querySelector('.chip-t b'), small = c.querySelector('.chip-t small');
      if (b) b.textContent = d.name || c.dataset.id;
      if (small) small.textContent = charText(c.dataset.id, 'subtitle', d.subtitle);
    });
  }

  function viewDist() {
    return Math.max(4.2, ((model && model.height) || 1.9) * 2.35 + 0.55);
    updateCamera(0);
  }

  function buildChips() {
    const ids = GC.order.slice();
    // Gewünschte Reihenfolge: KIPP, ODRA, VESPER, NYXA, KORVAX, VANTA
    const wanted = ['kipp', 'odra', 'vesper', 'nyxa', 'korvax', 'vanta'];
    ids.sort(function (a, b) { const ia = wanted.indexOf(a), ib = wanted.indexOf(b); return (ia < 0 ? 99 : ia) - (ib < 0 ? 99 : ib); });
    chipsBox.innerHTML = '';
    ids.forEach(function (id, i) {
      const d = GC.chars[id];
      const b = document.createElement('button');
      b.className = 'chip'; b.dataset.id = id; b.type = 'button';
      b.style.setProperty('--c', d.accent || '#35f0c0');
      b.innerHTML = '<span class="chip-k">' + (i + 1) + '</span><span class="chip-dot"></span><span class="chip-t"><b></b><small></small></span>';
      b.querySelector('b').textContent = d.name || id;
      b.querySelector('small').textContent = charText(id, 'subtitle', d.subtitle);
      b.addEventListener('click', function () { unlockSound(); selectChar(id); });
      chipsBox.appendChild(b);
    });
    return ids;
  }

  /* ---------------- Schuss ---------------- */
  const _o = new T.Vector3(), _z = new T.Vector3(), _f = new T.Vector3(), _d = new T.Vector3();

  function charForward(out, yaw) {
    // parent (holder) ist nicht gedreht; Figur blickt nach +Z
    return out.set(Math.sin(yaw || 0), 0, Math.cos(yaw || 0));
  }

  function computeMuzzle() {
    const out = { origin: new T.Vector3(0, 1.3, 0.5), dir: new T.Vector3(0, 0, 1) };
    charForward(_f);
    if (model && model.muzzle && holder) {
      holder.updateMatrixWorld(true);
      model.muzzle.getWorldPosition(out.origin);
      model.muzzle.getWorldDirection ? model.muzzle.getWorldDirection(_z) : _z.set(0, 0, 1).transformDirection(model.muzzle.matrixWorld);
      // Falls getWorldDirection die -Z liefert, auf +Z korrigieren (Objekt-Konvention prüfen)
      _z.set(0, 0, 1).transformDirection(model.muzzle.matrixWorld);
      if (!isFinite(_z.x + _z.y + _z.z) || _z.lengthSq() < 1e-6) { out.dir.copy(_f); return out; }
      _z.normalize();
      // Laufachse: die Seite der Mündungsachse nehmen, die nach vorn zeigt
      _d.copy(_z.dot(_f) >= 0 ? _z : _z.clone().negate());
      // Nur übernehmen, wenn der Lauf deutlich nach vorn weist; sonst Blickrichtung der Figur
      if (_d.dot(_f) < 0.55) _d.copy(_f);
      else { _d.y = Math.max(-0.15, Math.min(0.2, _d.y)); }
      _d.normalize();
      out.dir.copy(_d);
    }
    return out;
  }

  function fire() {
    if (!def || !def.shot) return;
    if (time < nextShot) return;
    const shot = weaponShot();
    if (!shot) return;
    nextShot = time + (shot.cd || 0.3);
    lastShotT = time; shotCount++;
    player.recoil = 1; player.combatUntil = time + 1.8;
    const m = computeMuzzle();
    if (GC.FX && GC.FX.fire) GC.FX.fire(shot, m.origin, m.dir);
    if (GC.Sound && GC.Sound.play) GC.Sound.play(shot.sound);
    // Verstärkender Mündungsstrahl
    beam.visible = true; beamAge = 0;
    beam.position.copy(m.origin).addScaledVector(m.dir, 0.42);
    beam.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), m.dir);
    beamMat.color.set(shot.color);
    cam.shake = 1;
    // kurzes Aufblitzen des Panels
    stShot.classList.remove('pulse'); void stShot.offsetWidth; stShot.classList.add('pulse');
  }

  /* ---------------- Eingaben ---------------- */
  window.addEventListener('keydown', function (e) {
    const k = e.key;
    if (e.repeat) { if (k === ' ' || k === 'ArrowLeft' || k === 'ArrowRight' || k === 'ArrowUp' || k === 'ArrowDown') e.preventDefault(); return; }
    unlockSound();
    keys[k.toLowerCase()] = true;
    if (k === ' ' || k === 'Spacebar' || e.code === 'Space') { e.preventDefault(); tryJump(); }
    // Dodge nur noch per Button ⇤/⇥ (data-act="dl"/"dr") – Q/E lösen keinen Dodge mehr aus.
    if (k === 'f' || k === 'F' || k === 'Enter') { e.preventDefault(); fire(); }
    if (k === 'r' || k === 'R') player.aimHold = true;
    if (k === 'm' || k === 'M') toggleMute();
    if (k >= '1' && k <= '6') { const chips = chipsBox.querySelectorAll('.chip'); const c = chips[+k - 1]; if (c) selectChar(c.dataset.id); }
    if (k === 'ArrowLeft' || k === 'ArrowRight' || k === 'ArrowUp' || k === 'ArrowDown') e.preventDefault();
  });
  window.addEventListener('keyup', function (e) {
    const k = e.key;
    keys[k.toLowerCase()] = false;
    if (k === 'r' || k === 'R') player.aimHold = false;
  });
  window.addEventListener('blur', function () { for (const k in keys) keys[k] = false; player.aimHold = false; pointer.down = false; });

  function unlockSound() { if (GC.Sound && GC.Sound.unlock) GC.Sound.unlock(); }

  function toggleMute() {
    if (!GC.Sound) return;
    const m = !GC.Sound.isMuted(); GC.Sound.setMuted(m);
    btnMute.textContent = m ? t('viewer.soundOff', null, 'Ton: aus') : t('viewer.soundOn', null, 'Ton: an'); btnMute.classList.toggle('off', m);
  }
  btnMute.addEventListener('click', function () { unlockSound(); toggleMute(); });

  // Sprachwechsel: Info-Panel, Chips und Ton-Knopf neu beschriften (Modell bleibt stehen).
  if (window.I18N && window.I18N.onChange) window.I18N.onChange(function () {
    updateInfoPanel();
    refreshChipTexts();
    if (btnMute && GC.Sound && GC.Sound.isMuted) btnMute.textContent = GC.Sound.isMuted() ? t('viewer.soundOff', null, 'Ton: aus') : t('viewer.soundOn', null, 'Ton: an');
  });
  btnReset.addEventListener('click', function () {
    cam.tAz = -0.42; cam.tPol = 1.42; cam.tDist = viewDist();
    player.x = 0; player.z = 0; player.y = 0; player.vy = 0; player.onGround = true; player.walk = 0; player.dodge = 0;
    player.fwd = 0; player.dir = 1; player.pitch = 0; player.tilt = 0;
  });

  // Maus / Touch auf der Bühne: Ziehen dreht, Rad zoomt, Klick schießt, Rechtsklick halten zielt
  canvas.addEventListener('contextmenu', function (e) { e.preventDefault(); });
  canvas.addEventListener('pointerdown', function (e) {
    unlockSound();
    canvas.setPointerCapture && canvas.setPointerCapture(e.pointerId);
    pointer.down = true; pointer.id = e.pointerId; pointer.x = e.clientX; pointer.y = e.clientY; pointer.moved = 0; pointer.button = e.button;
    if (e.button === 2) player.aimHold = true;
    // Im Menü-Tanz: kurze Zeit die eigene Kamera übernehmen (danach fährt die Kamerafahrt weiter)
    if (dance.active) danceCamHoldUntil = time + 6;
  });
  canvas.addEventListener('pointermove', function (e) {
    if (!pointer.down || e.pointerId !== pointer.id) return;
    const dx = e.clientX - pointer.x, dy = e.clientY - pointer.y;
    pointer.x = e.clientX; pointer.y = e.clientY; pointer.moved += Math.abs(dx) + Math.abs(dy);
    if (pointer.moved > 5 && pointer.button !== 2) {
      cam.tAz -= dx * 0.0075; cam.tPol = Math.max(0.55, Math.min(1.72, cam.tPol - dy * 0.0055));
      cam.auto = 0;
    }
  });
  function endPointer(e) {
    if (!pointer.down || (e && e.pointerId !== pointer.id)) return;
    pointer.down = false;
    if (pointer.button === 2) { player.aimHold = false; return; }
    if (e && e.type === 'pointerup' && pointer.moved <= 6) fire();
  }
  canvas.addEventListener('pointerup', endPointer);
  canvas.addEventListener('pointercancel', endPointer);
  canvas.addEventListener('wheel', function (e) {
    e.preventDefault();
    cam.tDist = Math.max(2.2, Math.min(11, cam.tDist * (1 + Math.sign(e.deltaY) * 0.09)));
  }, { passive: false });

  // Touch-Pinch
  canvas.addEventListener('touchstart', function (e) {
    if (e.touches.length === 2) {
      pinch.active = true; pointer.down = false;
      pinch.d0 = Math.hypot(e.touches[0].clientX - e.touches[1].clientX, e.touches[0].clientY - e.touches[1].clientY);
      pinch.dist0 = cam.tDist;
    }
  }, { passive: true });
  canvas.addEventListener('touchmove', function (e) {
    if (pinch.active && e.touches.length === 2) {
      const d = Math.hypot(e.touches[0].clientX - e.touches[1].clientX, e.touches[0].clientY - e.touches[1].clientY);
      if (d > 0) cam.tDist = Math.max(2.2, Math.min(11, pinch.dist0 * pinch.d0 / d));
    }
  }, { passive: true });
  canvas.addEventListener('touchend', function (e) { if (e.touches.length < 2) pinch.active = false; }, { passive: true });

  // Bildschirmknöpfe (Halten für Laufen)
  document.querySelectorAll('[data-hold]').forEach(function (b) {
    const key = b.dataset.hold;
    const on = function (e) { e.preventDefault(); keys[key] = true; pointer.holdBtn = true; b.classList.add('down'); if (b.dataset.act === 'shoot') fire(); };
    const off = function (e) { if (e) e.preventDefault(); keys[key] = false; b.classList.remove('down'); };
    b.addEventListener('pointerdown', on);
    b.addEventListener('pointerup', off); b.addEventListener('pointerleave', off); b.addEventListener('pointercancel', off);
  });
  document.querySelectorAll('[data-act]').forEach(function (b) {
    if (b.dataset.act === 'shoot') b.addEventListener('click', function () { unlockSound(); fire(); });
    if (b.dataset.act === 'jump') b.addEventListener('click', function () { unlockSound(); tryJump(); });
    if (b.dataset.act === 'dl') b.addEventListener('click', function () { unlockSound(); tryDodge(-1); });
    if (b.dataset.act === 'dr') b.addEventListener('click', function () { unlockSound(); tryDodge(1); });
    if (b.dataset.act === 'aim') b.addEventListener('click', function () { player.aimHold = !player.aimHold; b.classList.toggle('down', player.aimHold); });
  });

  /* ---------------- Bewegung ---------------- */
  function tryJump() {
    if (player.onGround) {
      player.vy = 6.4; player.onGround = false;
      player.dodge = 0;
    }
  }
  function tryDodge(dir) {
    if (player.dodgeCd > 0) return;
    if (player.dodge > 0) return;
    player.dodge = 1; player.dodgeDir = dir; player.dodgeCd = 0.62;
    trailDir = dir; trailAge = 0;
    player.combatUntil = Math.max(player.combatUntil, time + 0.5);
  }

  function updatePlayer(dt) {
    // Eingaben
    const left = keys['a'] || keys['arrowleft'] || keys['left'];
    const right = keys['d'] || keys['arrowright'] || keys['right'];
    const up = keys['w'] || keys['arrowup'] || keys['up'];
    const down = keys['s'] || keys['arrowdown'] || keys['down'];
    const sprint = !!(keys['shift'] || keys['shiftleft'] || keys['shiftright']);
    let dir = (left ? 1 : 0) - (right ? 1 : 0);
    let fwd = (up ? 1 : 0) - (down ? 1 : 0);
    player.sprint = sprint && (dir !== 0 || fwd !== 0);

    // Dodge
    let dodgeV = 0;
    if (player.dodge > 0) {
      const DUR = 0.30;
      const f = 1 - (1 - player.dodge); // 0..1
      const p = 1 - player.dodge;       // 0 -> 1
      dodgeV = player.dodgeDir * 13.5 * Math.pow(1 - p, 0.55);
      player.dodge -= dt / DUR;
      if (player.dodge <= 0) { player.dodge = 0; }
      dir = 0; fwd = 0;
    }
    if (player.dodgeCd > 0) player.dodgeCd = Math.max(0, player.dodgeCd - dt);

    // Laufen: A/D seitlich (X), W/S in Blickrichtung vor/zurück (Z, Figur blickt nach +Z)
    const speed = player.dodge > 0 ? 0 : (sprint ? 5.4 : 2.5);
    let vx = player.dodge > 0 ? dodgeV : dir * speed;
    let vz = player.dodge > 0 ? 0 : fwd * speed;
    if (player.dodge <= 0 && dir !== 0 && fwd !== 0) { vx *= Math.SQRT1_2; vz *= Math.SQRT1_2; } // diagonal gleich schnell
    player.x += vx * dt;
    player.z += vz * dt;
    if (player.x > LIMIT) { player.x = LIMIT; if (player.dodge > 0) player.dodge = 0; }
    if (player.x < -LIMIT) { player.x = -LIMIT; if (player.dodge > 0) player.dodge = 0; }
    if (player.z > LIMIT) player.z = LIMIT;
    if (player.z < -LIMIT) player.z = -LIMIT;
    player.moving = dir;
    player.fwd = fwd;

    // Springen / Schwerkraft
    const GRAV = 19.5;
    if (!player.onGround) {
      player.vy -= GRAV * dt;
      player.y += player.vy * dt;
      if (player.y <= 0) {
        const impact = Math.min(1, -player.vy / 7.5);
        player.y = 0; player.vy = 0; player.onGround = true;
        player.land = Math.max(player.land, 0.55 + 0.45 * impact);
        dustAge = 0;
      }
    }

    // Animationstonwerte
    // Gangrichtung: rückwärts (S/↓) läuft der Gangfortschritt rückwärts und st.dir = -1;
    // vorwärts und seitwärts bleibt es beim bisherigen Vorwärtszyklus (+1).
    // Nach dem Loslassen läuft die Richtung während des Ausklingens (walk) noch zu Ende.
    let gaitDir = 1;
    if (fwd !== 0) gaitDir = fwd < 0 ? -1 : 1;
    else if (Math.abs(dir) === 0 && player.walk > 0.02) gaitDir = player.dir;
    player.dir = gaitDir;
    const walking = ((Math.abs(dir) > 0 || fwd !== 0) && player.dodge <= 0) ? 1 : 0;
    player.walk += (walking - player.walk) * Math.min(1, dt * 12);
    const gaitRate = player.sprint ? 13.5 : 8.6;
    if (player.walk > 0.01) player.gait += dt * gaitRate * (0.4 + 0.6 * player.walk) * gaitDir;
    player.air += ((player.onGround ? 0 : 1) - player.air) * Math.min(1, dt * 10);
    player.land *= Math.exp(-dt * 7.5); if (player.land < 0.001) player.land = 0;

    // Waffenbereitschaft (Kampfpose): nach Schuss, beim Zielen oder kurzem Warten
    readyTarget = (player.aimHold || lifeSinceShot() || player.dodge > 0) ? 1 : 0;
    player.ready += (readyTarget - player.ready) * Math.min(1, dt * (readyTarget ? 9 : 3.2));
    if (Math.abs(readyTarget - player.ready) < 0.001) player.ready = readyTarget;

    // Rückstoß
    player.recoil *= Math.exp(-dt * 9.0); if (player.recoil < 0.002) player.recoil = 0;

    // Neigung: seitlich rollt der Körper in Laufrichtung (Dodge wirft ihn zur Seite),
    // vorwärts lehnt er sich nach vorn (+), rückwärts nach hinten (-)
    const wantLean = player.dodge > 0 ? -player.dodgeDir * 0.42 * Math.sin(Math.PI * Math.min(1, 1 - player.dodge)) : (dir !== 0 ? -dir * (player.sprint ? 0.16 : 0.07) : 0);
    player.tilt += (wantLean - player.tilt) * Math.min(1, dt * (player.dodge > 0 ? 26 : 12));
    let wantPitch = 0;
    if (fwd !== 0 && player.dodge <= 0) wantPitch = fwd * (fwd < 0 ? (player.sprint ? 0.12 : 0.06) : (player.sprint ? 0.16 : 0.08));
    player.pitch += (wantPitch - player.pitch) * Math.min(1, dt * 12);

    // Crouch-Anteil: Dodge + Landung
    const crouch = player.dodge > 0 ? 0.75 * Math.sin(Math.PI * Math.min(1, 1 - player.dodge)) + 0.15 : 0;
    return crouch;
  }

  function lifeSinceShot() { return (time - lastShotT) < 1.25; }

  /* ---------------- Kamera ---------------- */
  function updateCamera(dt) {
    const k = dt > 0 ? 1 - Math.exp(-dt * 10) : 1;
    cam.az += (cam.tAz - cam.az) * k; cam.pol += (cam.tPol - cam.pol) * k; cam.dist += (cam.tDist - cam.dist) * k;
    // Im Menü-Tanz blickt die Kamera auf die Kreismitte, sonst auf die einzelne Figur.
    let tx, ty, tz;
    if (dance.active) {
      tx = 0; ty = 1.02 + Math.sin(time * 0.21) * 0.06; tz = 0;
    } else {
      const cy = (model && model.centerY ? model.centerY : 1.0);
      tx = player.x * 0.75; ty = cy + player.y * 0.55 + 0.04; tz = player.z * 0.75;
    }
    const target = new T.Vector3(tx, ty, tz);
    const sp = Math.sin(cam.pol), cp = Math.cos(cam.pol);
    let sx = 0, sy = 0;
    if (cam.shake > 0.01) { sx = (Math.random() - 0.5) * 0.035 * cam.shake; sy = (Math.random() - 0.5) * 0.035 * cam.shake; cam.shake *= Math.exp(-(dt || 0.016) * 14); }
    camera.position.set(target.x + cam.dist * sp * Math.sin(cam.az) + sx, target.y + cam.dist * cp + sy, target.z + cam.dist * sp * Math.cos(cam.az));
    camera.position.y = Math.max(0.25, camera.position.y);
    camera.lookAt(target.x, target.y, target.z);
  }

  /* ---------------- Hauptschleife ---------------- */
  let last = performance.now();
  let hudTick = 0;

  // Loadout-Vorschau (Hauptmenü, body.menu-loadout): Figur nach links rücken, damit rechts
  // das Panel Platz hat. Nur die Projektion wird verschoben (setViewOffset); Kamera, Licht,
  // Drehen/Zoomen und das Spiel selbst bleiben unverändert.
  const viewOff = { x: -1, w: 0, h: 0 };
  function applyPreviewOffset(w, h) {
    let off = 0;
    if (document.body.classList.contains('menu-loadout')) {
      // Panelbreite (min(440px, 100vw - 40px)) + rechter Abstand; halb so weit rückt die Figur nach links.
      // Auf sehr schmalen Fenstern (Panel fast bildschirmfüllend) bleibt die Figur mittig, statt links herauszurutschen.
      const panel = Math.min(440, Math.max(0, w - 40)) + 20;
      if (w - panel >= 420) off = Math.round(panel / 2);
    }
    if (off === viewOff.x && w === viewOff.w && h === viewOff.h) return;
    viewOff.x = off; viewOff.w = w; viewOff.h = h;
    if (off > 0) camera.setViewOffset(w, h, off, 0, w, h);
    else camera.clearViewOffset();
    camera.updateProjectionMatrix();
  }

  function resize() {
    const w = canvas.clientWidth || window.innerWidth, h = canvas.clientHeight || window.innerHeight;
    if (canvas.width !== Math.floor(w * renderer.getPixelRatio()) || canvas.height !== Math.floor(h * renderer.getPixelRatio())) {
      renderer.setSize(w, h, false);
      camera.aspect = w / Math.max(1, h);
    }
    applyPreviewOffset(w, h);
  }
  window.addEventListener('resize', resize);

  // Render mit optionalem AO-Post-Pass (GCAO.render fällt auf Direkt-Render zurück)
  function renderScene() {
    if (window.GCAO) window.GCAO.render(renderer, scene, camera);
    else renderer.render(scene, camera);
  }

  function frame(now) {
    requestAnimationFrame(frame);
    let dt = (now - last) / 1000; last = now;
    if (!(dt > 0)) dt = 0.016;
    if (dt > 0.05) dt = 0.05;
    time += dt;
    resize();
    if (!holder || !model || !def) { renderScene(); return; }

    const crouch = updatePlayer(dt);

    // Charakter aktualisieren
    const st = {
      ready: player.ready, recoil: player.recoil, walk: player.walk, gait: player.gait,
      air: player.air, crouch: crouch, land: player.land, dir: player.dir
    };
    if (model.update) { try { model.update(dt, time, st); } catch (err) { console.error('update-Fehler:', err); model.update = null; } }

    // Wurzel transformieren: Position, Vor-/Rück-Neigung, Seitwärts-Neigung, leichte Drehung in Laufrichtung, Stauchung bei Landung
    holder.position.set(player.x, player.y, player.z);
    holder.rotation.set(player.pitch, player.moving !== 0 && player.dodge <= 0 ? player.moving * 0.22 : 0, player.tilt);
    const squash = 1 - 0.05 * player.land;
    holder.scale.set(1 + 0.03 * player.land, squash, 1 + 0.03 * player.land);
    holder.updateMatrixWorld(true);

    // Bodenschatten folgt
    blob.position.x = player.x; blob.position.z = player.z + 0.02;
    const bs = Math.max(0.4, 1 - player.y * 0.32);
    blob.scale.set(bs, bs, 1); blob.material.opacity = 0.62 * bs;

    // Dodge-Spur
    if (trailAge < 1) {
      trailAge = Math.min(1, trailAge + dt / 0.36);
      const p = trailAge;
      trailRing.position.x = player.x - trailDir * (0.5 + p * 1.3); trailRing.position.z = player.z;
      const sc = 0.8 + p * 1.6; trailRing.scale.set(sc, sc, 1);
      trailMat.opacity = (1 - p) * 0.65;
    } else trailMat.opacity = 0;

    // Lande-Staub
    if (dustAge < 1) {
      dustAge = Math.min(1, dustAge + dt / 0.34);
      const p = dustAge; const sc = 0.7 + p * 1.9;
      dustRing.position.x = player.x; dustRing.position.z = player.z; dustRing.scale.set(sc, sc * 0.8, 1);
      dustMat.opacity = (1 - p) * 0.5;
    } else dustMat.opacity = 0;

    // Mündungsstrahl
    if (beamAge < 1) {
      beamAge = Math.min(1, beamAge + dt / 0.09);
      beamMat.opacity = (1 - beamAge) * 0.85;
      const ws = 1 - beamAge * 0.5; beam.scale.set(ws, 1, ws);
      if (beamAge >= 1) beam.visible = false;
    }

    // Effekte (Geschosse, Mündungsfeuer)
    if (GC.FX && GC.FX.update) GC.FX.update(dt);

    // Menü-Modus: Hauptmenü offen (ohne Loadout/Heldauswahl) -> alle 6 Figuren tanzen
    // im Kreis und die Kamera fährt permanent sanft hin und her.
    const wantDance = danceWanted();
    if (wantDance !== dance.active) setDanceMode(wantDance);
    if (dance.active) {
      updateDance(dt, time);
      // Endlose Kamerafahrt: langsames Schwenk hin und her + leichte Pol/Zoom-Wellen.
      // Solange der Nutzer gerade zieht (danceCamHoldUntil), bleibt seine Ansicht.
      if (time >= danceCamHoldUntil) {
        cam.tAz = -0.42 + Math.sin(time * 0.13) * 0.85;
        cam.tPol = 1.38 + Math.sin(time * 0.085 + 1.7) * 0.10;
        cam.tDist = 7.1 + Math.sin(time * 0.06) * 0.55;
      }
    }

    updateCamera(dt);
    renderScene();

    // HUD ~10x pro Sekunde aktualisieren
    hudTick += dt;
    if (hudTick > 0.08) {
      hudTick = 0;
      const cdLeft = Math.max(0, nextShot - time);
      stCd.textContent = cdLeft > 0.01 ? cdLeft.toFixed(2) + ' s' : t('viewer.ready', null, 'bereit');
      stCd.classList.toggle('hot', cdLeft <= 0.01);
      let state = t('viewer.state.ready', null, 'Bereit');
      if (player.dodge > 0) state = player.dodgeDir < 0 ? t('viewer.state.dodgeLeft', null, 'Ausweichen ◀') : t('viewer.state.dodgeRight', null, 'Ausweichen ▶');
      else if (!player.onGround) state = player.vy > 0 ? t('viewer.state.jump', null, 'Springt ▲') : t('viewer.state.fall', null, 'Fällt ▼');
      else if (player.walk > 0.35) state = player.dir < 0 ? (player.sprint ? t('viewer.state.sprintBack', null, 'Sprint rückwärts') : t('viewer.state.back', null, 'Rückwärts')) : (player.sprint ? t('viewer.state.sprint', null, 'Sprint') : t('viewer.state.walk', null, 'Läuft'));
      else if (player.ready > 0.6) state = t('viewer.state.combat', null, 'Kampfpose');
      stState.textContent = state;
    }
  }

  /* ---------------- Start ---------------- */
  const ids = buildChips();
  if (!ids.length) {
    if (loadingBox) { loadingBox.classList.remove('hidden'); loadingBox.textContent = t('viewer.noChars', null, 'Keine Charaktere geladen.'); }
    return;
  }
  if (loadingBox) loadingBox.classList.add('hidden');
  resize();
  selectChar(ids.indexOf('odra') >= 0 ? 'odra' : ids[0]);
  requestAnimationFrame(function (t) { last = t; frame(t); });

  // Waffe wechseln: merken, Vorschau mit neuem Waffenmodell neu aufbauen.
  function setWeapon(name) {
    if (!name) return;
    currentWeapon = name;
    try { localStorage.setItem('nullspur-weapon', name); } catch (_) { /* optional */ }
    if (currentId) selectChar(currentId, true);
  }

  // Für Tests / Konsole
  window.Viewer = {
    select: selectChar, fire: fire, jump: tryJump, dodge: tryDodge, setWeapon: setWeapon,
    state: player, keys: keys, cam: cam, get model() { return model; }, get def() { return def; },
    charIds: ids, computeMuzzle: computeMuzzle, renderer: renderer, scene: scene, camera: camera
  };
})();
