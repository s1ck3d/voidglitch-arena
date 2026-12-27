/* NULLSPUR · Atmos — Fresnel-Rim-Light + volumetrischer Bodennebel.
   Gemeinsames Modul für alle drei Bühnen (Viewer-Bühne, VOIDGL.ITCH.io-Arena, Mondlandschaft).

   Rim-Light: injiziert per onBeforeCompile einen Fresnel-Term in jedes
   MeshStandard/Physical/Phong-Material. Der Term hellt schräg zur Kamera
   zeigende Kanten mit der Akzentfarbe auf (konturscharmer Silhouetten-Rand),
   ohne dass eine einzige Lichtquelle mehr gerendert werden muss ->
   vernachlässigbare Kosten (ein pow + ein dot pro Fragment).

   Nebel: drei große, weich verlaufende Gradient-Karten übereinander plus
   optionale Verstärkung des scene-Fog. Keine Raymarches, keine Render-Passes:
   3 transparent gezeichnete Dreiecke-Flächen, damit reicht.

   API:
     GCAtmos.setRim({ color, intensity, power })   // live änderbar (geteilte Uniforms)
     GCAtmos.setRimColor(color, intensity, power)  // Kurzform: nur Farbe (+ optional Intensität/Power)
     GCAtmos.setMapRim(mapName)                    // Rim-Preset pro Karte (z. B. 'glutwerk', 'wueste')
     GCAtmos.applyRimToScene(scene)                // einmalig alle Materialien patchen
     GCAtmos.autoAttach(scene, ms)                 // patcht nachträglich neu erstellte
                                                   // Materialien (Bots, Heldewechsel)
     GCAtmos.makeGroundFog(T, opts) -> { group, update(dt, t), setDensity(s) }
     GCAtmos.attach(scene, T, fogOpts)             // Komfort: Rim + Nebel + AutoAttach
*/
(function () {
  'use strict';

  // Geteilte Uniform-Objekte: alle gepatchten Materialien zeigen auf dieselben,
  // setRim() wirkt damit live auf die ganze Szene ohne Neu-Kompilierung.
  const U = {
    rimColor: { value: null },      // THREE.Color, wird lazy angelegt (T fehlt beim Laden evtl.)
    rimIntensity: { value: 0.55 },
    rimPower: { value: 3.2 }
  };

  const RIM_FRAG_HEAD = [
    'uniform vec3 rimColor;',
    'uniform float rimIntensity;',
    'uniform float rimPower;'
  ].join('\n');

  // Wird direkt VOR dem Farbausgabe-Chunk eingefügt: outgoingLight ist dort
  // schon das fertig beleuchtete Ergebnis; der Fresnel-Rand wird additiv darauf.
  const RIM_FRAG_BODY = [
    '{',
    '  vec3 rimV = normalize( vViewPosition );',
    '  float rimF = pow( 1.0 - saturate( dot( normal, rimV ) ), rimPower );',
    '  outgoingLight += rimColor * ( rimIntensity * rimF );',
    '}'
  ].join('\n');

  function ensureColor(T) {
    if (!U.rimColor.value && T) U.rimColor.value = new T.Color(0x5ff5e1);
  }

  // Rim-Presets pro Karte. Nur eine Karte ist pro Seitenladesitzung aktiv
  // (?map=... entscheidet in game.js), daher können die geteilten Uniforms
  // hier einfach pro Karte überschrieben werden.
  const RIM_PRESETS = {
    glutwerk: { color: 0xff5a1e, intensity: 0.65, power: 3.0 }, // orange-rot (Glutwerk 04)
    wueste:   { color: 0xd9a86a, intensity: 0.62, power: 3.0 }, // gelb-orange-grau / Sand (Desert Wasteland)
    default:  { color: 0x5ff5e1, intensity: 0.55, power: 3.2 }  // Teal (Mondlandschaft & resto)
  };

  function setMapRim(mapName, T) {
    const p = RIM_PRESETS[mapName] || RIM_PRESETS.default;
    return setRim({ color: p.color, intensity: p.intensity, power: p.power }, T);
  }

  // Kurzform für einzelne Level: setRimColor(0xd9a86a) oder
  // setRimColor(color, intensity, power). Rückwärtskompatibel, weil setRim()
  // unverändert bleibt und alle gepatchten Materialien dieselben Uniforms teilen.
  function setRimColor(color, intensity, power, T) {
    const o = {};
    if (color !== undefined) o.color = color;
    if (intensity !== undefined) o.intensity = intensity;
    if (power !== undefined) o.power = power;
    return setRim(o, T);
  }

  function patchRim(material, T) {
    if (!material || material.userData.__gcRim) return material;
    const isStd = material.isMeshStandardMaterial || material.isMeshPhysicalMaterial || material.isMeshPhongMaterial;
    if (!isStd) return material;
    // Leucht-Materialien (Basic) bekommen keinen Rim: sie haben keine Beleuchtung.
    material.userData.__gcRim = true;
    ensureColor(T || window.THREE);
    const prev = material.onBeforeCompile;
    material.onBeforeCompile = function (shader) {
      if (prev) prev.call(this, shader);
      shader.uniforms.rimColor = U.rimColor;
      shader.uniforms.rimIntensity = U.rimIntensity;
      shader.uniforms.rimPower = U.rimPower;
      let frag = shader.fragmentShader;
      frag = RIM_FRAG_HEAD + '\n' + frag;
      const target = frag.indexOf('#include <opaque_fragment>') >= 0 ? '#include <opaque_fragment>'
        : (frag.indexOf('#include <output_fragment>') >= 0 ? '#include <output_fragment>' : null);
      if (target) frag = frag.replace(target, RIM_FRAG_BODY + '\n' + target);
      shader.fragmentShader = frag;
    };
    // Gleicher Cache-Key für alle gepatchten Standard-Materialien: der injizierte
    // Code ist identisch, drei Programme statt einem wäre Verschwendung.
    material.customProgramCacheKey = function () { return 'gcRimV1'; };
    material.needsUpdate = true;
    return material;
  }

  function applyRimToScene(scene) {
    if (!scene) return 0;
    let n = 0;
    scene.traverse(function (o) {
      if (o.material) {
        if (Array.isArray(o.material)) o.material.forEach(function (m) { if (patchRim(m)) n++; });
        else if (patchRim(o.material)) n++;
      }
    });
    return n;
  }

  /* ---------------- Bodennebel ---------------- */

  // Weiche, leicht gefleckte Gradient-Textur für die Nebelkarten (prozedural, kein Asset).
  function fogTexture(T) {
    const c = document.createElement('canvas'); c.width = c.height = 256;
    const g = c.getContext('2d');
    const gr = g.createRadialGradient(128, 128, 10, 128, 128, 126);
    gr.addColorStop(0, 'rgba(255,255,255,0.85)');
    gr.addColorStop(0.55, 'rgba(255,255,255,0.38)');
    gr.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = gr; g.fillRect(0, 0, 256, 256);
    // Feintöne: helle/dunkle Flecken gegen das "Banding" der reinen Gradient-Karte
    let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    for (let i = 0; i < 260; i++) {
      const a = rnd() * Math.PI * 2, r = Math.pow(rnd(), 0.6) * 120;
      const x = 128 + Math.cos(a) * r, y = 128 + Math.sin(a) * r;
      const rad = 3 + rnd() * 16;
      const fg = g.createRadialGradient(x, y, 0, x, y, rad);
      const light = rnd() > 0.5;
      fg.addColorStop(0, light ? 'rgba(255,255,255,0.10)' : 'rgba(0,0,0,0.05)');
      fg.addColorStop(1, 'rgba(255,255,255,0)');
      g.fillStyle = fg; g.beginPath(); g.arc(x, y, rad, 0, 7); g.fill();
    }
    const t = new T.CanvasTexture(c);
    t.colorSpace = T.SRGBColorSpace !== undefined ? T.SRGBColorSpace : undefined;
    return t;
  }

  /* opts: { size, color, density (0..1 skaliert Opacity), layers (Default 3),
            yBase, heightSpread, terrain (optional, für heightAt(x,z)) } */
  function makeGroundFog(T, opts) {
    opts = opts || {};
    const size = opts.size || 30;
    const color = opts.color !== undefined ? opts.color : 0x9fc4d4;
    const density = opts.density !== undefined ? opts.density : 1;
    const layers = opts.layers || 3;
    const tex = fogTexture(T);
    const group = new T.Group();
    group.name = 'VolumetricFog';
    const cards = [];
    for (let i = 0; i < layers; i++) {
      const f = layers > 1 ? i / (layers - 1) : 0; // 0 = tiefste Schicht
      const mat = new T.MeshBasicMaterial({
        map: tex, color: color, transparent: true,
        opacity: (0.14 - f * 0.05) * density,
        depthWrite: false, side: T.DoubleSide, fog: false
      });
      const m = new T.Mesh(new T.PlaneGeometry(size * (1 + f * 0.25), size * (1 + f * 0.25)), mat);
      m.rotation.x = -Math.PI / 2;
      let y = (opts.yBase !== undefined ? opts.yBase : 0.25) + f * (opts.heightSpread !== undefined ? opts.heightSpread : 0.9);
      if (opts.terrain && opts.terrain.heightAt) {
        // Karten einzeln auf das Gelände setzen (Mondlandschaft: welliges Terrain)
        y = opts.terrain.heightAt(0, 0) + 0.4 + f * (opts.heightSpread !== undefined ? opts.heightSpread : 1.2);
      }
      m.position.y = y;
      m.rotation.z = i * 1.7; // versetzte Anfangsrotation: cards drehen sich sonst sichtbar synchron
      m.renderOrder = 5 + i;
      m.userData.baseOpacity = mat.opacity;
      m.userData.spin = (i % 2 === 0 ? 1 : -1) * (0.008 + i * 0.004);
      m.userData.phase = i * 2.1;
      group.add(m);
      cards.push(m);
    }
    let baseDensity = density;
    return {
      group: group,
      setDensity: function (s) {
        baseDensity = s;
        for (const m of cards) m.material.opacity = m.userData.baseOpacity / (density || 1) * baseDensity;
      },
      update: function (dt, t) {
        for (const m of cards) {
          m.rotation.z += m.userData.spin * dt * 10;
          // Ganz langsames Atmen: ±12 % Opacity, versetzt pro Schicht
          m.material.opacity = m.userData.baseOpacity / (density || 1) * baseDensity * (1 + 0.12 * Math.sin(t * 0.35 + m.userData.phase));
        }
      }
    };
  }

  // Komfort-Funktion: allescombined für eine Szene.
  function attach(scene, T, fogOpts) {
    ensureColor(T || window.THREE);
    applyRimToScene(scene);
    const timer = setInterval(function () { applyRimToScene(scene); }, 2500);
    const fog = makeGroundFog(T || window.THREE, fogOpts);
    scene.add(fog.group);
    return { fog: fog, detach: function () { clearInterval(timer); } };
  }

  function setRim(o, T) {
    T = T || window.THREE;
    ensureColor(T);
    if (o) {
      if (o.color !== undefined && U.rimColor.value) U.rimColor.value.set(o.color);
      if (o.intensity !== undefined) U.rimIntensity.value = o.intensity;
      if (o.power !== undefined) U.rimPower.value = o.power;
    }
    return { color: U.rimColor.value ? U.rimColor.value.getHex() : null, intensity: U.rimIntensity.value, power: U.rimPower.value };
  }

  window.GCAtmos = {
    patchRim: patchRim,
    applyRimToScene: applyRimToScene,
    autoAttach: function (scene, ms) { setInterval(function () { applyRimToScene(scene); }, ms || 2500); },
    makeGroundFog: makeGroundFog,
    attach: attach,
    setRim: setRim,
    setRimColor: setRimColor,
    setMapRim: setMapRim,
    rimPresets: RIM_PRESETS,
    params: U
  };
})();