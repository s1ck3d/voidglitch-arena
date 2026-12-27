/* NULLSPUR · Emissiver Bloom (eigener, leichtgewichtiger Post-Pass, WebGL2)
   Kein externes Addon (three r152 vendor enthält nur den Core). Ablauf je Frame:
     1. Szene wie bisher rendern (inkl. ACES-Tone-Mapping je Material, toneMapped-
        Flags bleiben beachtet) in ein Half-Float-RenderTarget; three gibt in ein
        RenderTarget linear aus – das RT hält also die tone-gemappte lineare
        Szenenfarbe (0..1), Hintergrund/Unlit-Materialien bleiben wie im Direkt-Render.
     2. Helligkeits-Extraktion (weicher Threshold auf max(r,g,b)) auf halber Auflösung
     3. zwei separable Gauß-Blur-Iterationen (H/V) auf halber Auflösung
     4. Composite: Szene + Bloom (linear addiert) und sRGB-Ausgabe wie bisher.
   So glühen nur wirklich helle, emissive Akzente (Visier-Augen, Panzer-Glow,
   Mündungsfeuer/Bolzen) weich nach außen; dunkle/diffuse Flächen und die rote
   Blutwolke (NormalBlending, dunkelrot) bleiben unter dem Threshold.
   Keine zusätzlichen Lichter, kein Tone-Mapping-Umschalten (keine neuen Shader-
   Programme), keine Allokation pro Frame, feste Puffer.
   Automatik: Auf Software-Renderern (SwiftShader/llvmpipe) oder ohne WebGL2/
   Float-RenderTarget ist der Bloom aus und es wird direkt gerendert wie bisher.
   Übersteuern: ?bloom=0 in der URL oder GCBloom.setEnabled(true|false|null).
   Klassisches Skript: window.GCBloom */
(function () {
  'use strict';
  const T = window.THREE;

  // --- Tuning (Werte NACH ACES-Tone-Mapping, linear; 1.0 = Weißpunkt) ---
  const THRESHOLD = 0.72;   // max(r,g,b) ab dem geglüht wird (Emissive ~0.85–0.95, diffuse Flächen < ~0.65)
  const KNEE = 0.22;        // weicher Übergang um den Threshold
  const STRENGTH = 0.7;     // Stärke des addierten Bloom-Anteils
  const MAX_BRIGHT = 2.0;   // Klemme gegen Ausreißer
  const BLUR_SCALE = 0.5;   // Bloom-Puffer: halbe Auflösung (günstig, weich)

  let supported = false;
  let software = false;
  let userPref = null;      // null = Automatik, true/false = explizit
  let initialized = false;

  let rtScene = null, rtBright = null, rtBlurA = null, rtBlurB = null;
  let rtW = 0, rtH = 0, bw = 0, bh = 0;

  let quadScene = null, quadCam = null, quadMesh = null;
  let matBright = null, matBlur = null, matComposite = null;

  const _size = new T.Vector2();
  const _texel = new T.Vector2();
  const _dir = new T.Vector2();
  const stats = { frames: 0, resizes: 0, w: 0, h: 0, bw: 0, bh: 0 };

  const VERT = [
    'varying vec2 vUv;',
    'void main() {',
    '  vUv = uv;',
    '  gl_Position = vec4(position.xy, 0.0, 1.0);',
    '}'
  ].join('\n');

  // Helligkeits-Extraktion: 4-Tap-Box-Downsample + weicher Threshold (COD-Knee)
  const FRAG_BRIGHT = [
    'uniform sampler2D tSrc;',
    'uniform vec2 uTexel;',
    'uniform float uThreshold;',
    'uniform float uKnee;',
    'uniform float uMaxBright;',
    'varying vec2 vUv;',
    'void main() {',
    '  vec3 c = texture2D(tSrc, vUv + uTexel * vec2(-0.5, -0.5)).rgb;',
    '  c += texture2D(tSrc, vUv + uTexel * vec2( 0.5, -0.5)).rgb;',
    '  c += texture2D(tSrc, vUv + uTexel * vec2(-0.5,  0.5)).rgb;',
    '  c += texture2D(tSrc, vUv + uTexel * vec2( 0.5,  0.5)).rgb;',
    '  c *= 0.25;',
    '  c = min(c, vec3(uMaxBright));',
    '  float br = max(c.r, max(c.g, c.b));',
    '  float soft = clamp(br - uThreshold + uKnee, 0.0, 2.0 * uKnee);',
    '  soft = soft * soft / (4.0 * uKnee + 1e-4);',
    '  float contrib = max(soft, br - uThreshold) / max(br, 1e-4);',
    '  gl_FragColor = vec4(c * contrib, 1.0);',
    '}'
  ].join('\n');

  // Separabler Gauß-Blur (9 Taps, 5 Samples mit linearer Filterung)
  const FRAG_BLUR = [
    'uniform sampler2D tSrc;',
    'uniform vec2 uDir;',
    'varying vec2 vUv;',
    'void main() {',
    '  vec3 c = texture2D(tSrc, vUv).rgb * 0.2270270270;',
    '  c += texture2D(tSrc, vUv + uDir * 1.3846153846).rgb * 0.3162162162;',
    '  c += texture2D(tSrc, vUv - uDir * 1.3846153846).rgb * 0.3162162162;',
    '  c += texture2D(tSrc, vUv + uDir * 3.2307692308).rgb * 0.0702702703;',
    '  c += texture2D(tSrc, vUv - uDir * 3.2307692308).rgb * 0.0702702703;',
    '  gl_FragColor = vec4(c, 1.0);',
    '}'
  ].join('\n');

  // Composite: Szene + Bloom (linear) -> sRGB (gleiche OETF wie three r152)
  const FRAG_COMPOSITE = [
    'uniform sampler2D tScene;',
    'uniform sampler2D tBloom;',
    'uniform float uStrength;',
    'varying vec2 vUv;',
    'vec4 linearToSRGB( vec4 value ) {',
    '  return vec4( mix( pow( value.rgb, vec3( 0.41666 ) ) * 1.055 - vec3( 0.055 ), value.rgb * 12.92, vec3( lessThanEqual( value.rgb, vec3( 0.0031308 ) ) ) ), value.a );',
    '}',
    'void main() {',
    '  vec3 scene = texture2D(tScene, vUv).rgb;',
    '  vec3 bloom = texture2D(tBloom, vUv).rgb;',
    '  vec3 c = clamp(scene + bloom * uStrength, 0.0, 1.0);',
    '  gl_FragColor = linearToSRGB( vec4(c, 1.0) );',
    '}'
  ].join('\n');

  function isActive() {
    if (!initialized || !supported) return false;
    if (userPref !== null) return userPref;
    return !software;
  }

  function detectSoftware(renderer) {
    try {
      const gl = renderer.getContext();
      const ext = gl.getExtension('WEBGL_debug_renderer_info');
      const name = String(ext ? gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) : gl.getParameter(gl.RENDERER));
      return /swiftshader|llvmpipe|softpipe|software|basic render/i.test(name);
    } catch (_) { return false; }
  }

  function checkSupport(renderer) {
    try {
      if (!renderer.capabilities || !renderer.capabilities.isWebGL2) return false;
      const ext = renderer.extensions;
      return !!(ext && (ext.has('EXT_color_buffer_float') || ext.has('EXT_color_buffer_half_float')));
    } catch (_) { return false; }
  }

  function makeRT(w, h, withDepth) {
    return new T.WebGLRenderTarget(w, h, {
      minFilter: T.LinearFilter, magFilter: T.LinearFilter,
      type: T.HalfFloatType, format: T.RGBAFormat,
      depthBuffer: !!withDepth, stencilBuffer: false, generateMipmaps: false
    });
  }

  function makeMat(frag, uniforms) {
    return new T.ShaderMaterial({
      vertexShader: VERT, fragmentShader: frag, uniforms: uniforms,
      depthTest: false, depthWrite: false, toneMapped: false
    });
  }

  function init(renderer) {
    if (initialized || !T) return;
    initialized = true;
    supported = checkSupport(renderer);
    software = detectSoftware(renderer);
    try {
      const p = new URLSearchParams(window.location.search);
      if (p.get('bloom') === '0') userPref = false;
    } catch (_) { /* optional */ }
    if (!supported) return;

    quadCam = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1);
    quadScene = new T.Scene();
    quadMesh = new T.Mesh(new T.PlaneGeometry(2, 2), null);
    quadMesh.frustumCulled = false;
    quadScene.add(quadMesh);

    matBright = makeMat(FRAG_BRIGHT, {
      tSrc: { value: null }, uTexel: { value: _texel },
      uThreshold: { value: THRESHOLD }, uKnee: { value: KNEE }, uMaxBright: { value: MAX_BRIGHT }
    });
    matBlur = makeMat(FRAG_BLUR, { tSrc: { value: null }, uDir: { value: _dir } });
    matComposite = makeMat(FRAG_COMPOSITE, {
      tScene: { value: null }, tBloom: { value: null }, uStrength: { value: STRENGTH }
    });
    ensureSize(renderer);
  }

  function ensureSize(renderer) {
    renderer.getDrawingBufferSize(_size);
    const w = Math.max(1, Math.floor(_size.x));
    const h = Math.max(1, Math.floor(_size.y));
    if (rtScene && w === rtW && h === rtH) return;
    const nw = Math.max(2, Math.floor(w * BLUR_SCALE));
    const nh = Math.max(2, Math.floor(h * BLUR_SCALE));
    if (rtScene) {
      rtScene.setSize(w, h);
      rtBright.setSize(nw, nh);
      rtBlurA.setSize(nw, nh);
      rtBlurB.setSize(nw, nh);
    } else {
      rtScene = makeRT(w, h, true);
      rtBright = makeRT(nw, nh, false);
      rtBlurA = makeRT(nw, nh, false);
      rtBlurB = makeRT(nw, nh, false);
    }
    rtW = w; rtH = h; bw = nw; bh = nh;
    stats.w = w; stats.h = h; stats.bw = nw; stats.bh = nh;
    stats.resizes++;
  }

  function renderQuad(renderer, mat, target) {
    quadMesh.material = mat;
    renderer.setRenderTarget(target || null);
    renderer.render(quadScene, quadCam);
  }

  // srcTexture: optionales lineares Szenen-RT (z. B. Szene*AO aus GCAO);
  // dann wird die Szene nicht selbst gerendert, sondern aus der Textur genommen.
  function render(renderer, scene, camera, srcTexture) {
    if (!isActive()) {
      renderer.setRenderTarget(null);
      renderer.render(scene, camera);
      return;
    }
    ensureSize(renderer);

    // 1) Szene wie im Direkt-Render (Tone-Mapping je Material bleibt aktiv),
    //    Ausgabe linear in das Half-Float-RT – oder aus dem externen Post-Pass.
    if (srcTexture) {
      matBright.uniforms.tSrc.value = srcTexture;
    } else {
      renderer.setRenderTarget(rtScene);
      renderer.render(scene, camera);
      matBright.uniforms.tSrc.value = rtScene.texture;
    }
    _texel.set(1 / rtW, 1 / rtH);
    renderQuad(renderer, matBright, rtBright);

    // 3) Zwei Blur-Iterationen (H/V, zweite mit größerem Radius für weichen Hof)
    matBlur.uniforms.tSrc.value = rtBright.texture;
    _dir.set(1 / bw, 0);
    renderQuad(renderer, matBlur, rtBlurB);
    matBlur.uniforms.tSrc.value = rtBlurB.texture;
    _dir.set(0, 1 / bh);
    renderQuad(renderer, matBlur, rtBlurA);
    matBlur.uniforms.tSrc.value = rtBlurA.texture;
    _dir.set(1.75 / bw, 0);
    renderQuad(renderer, matBlur, rtBlurB);
    matBlur.uniforms.tSrc.value = rtBlurB.texture;
    _dir.set(0, 1.75 / bh);
    renderQuad(renderer, matBlur, rtBlurA);

    // 4) Composite auf den Bildschirm
    matComposite.uniforms.tScene.value = srcTexture || rtScene.texture;
    matComposite.uniforms.tBloom.value = rtBlurA.texture;
    renderQuad(renderer, matComposite, null);

    stats.frames++;
  }

  // true/false = fest ein/aus (override auch die Software-Automatik), null = Automatik
  function setEnabled(v) {
    userPref = (v === null || v === undefined) ? null : !!v;
  }

  // Nur für Tuning/Tests: Threshold, Knee und Stärke zur Laufzeit ändern
  function setParams(p) {
    if (!p) return;
    if (matBright) {
      if (p.threshold != null) matBright.uniforms.uThreshold.value = +p.threshold;
      if (p.knee != null) matBright.uniforms.uKnee.value = +p.knee;
    }
    if (matComposite && p.strength != null) matComposite.uniforms.uStrength.value = +p.strength;
  }

  window.GCBloom = {
    init: init,
    render: render,
    setEnabled: setEnabled,
    setParams: setParams,
    get active() { return isActive(); },
    get supported() { return supported; },
    get software() { return software; },
    get stats() { return stats; },
    params: { threshold: THRESHOLD, knee: KNEE, strength: STRENGTH }
  };
})();
