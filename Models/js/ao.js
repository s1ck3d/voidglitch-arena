/* NULLSPUR · Ambient Occlusion (eigener SSAO-Post-Pass, WebGL2, three r152)
   Kein externes Addon. Ablauf je Frame:
     1. Szene in ein Half-Float-RenderTarget (Vollauflösung, MSAA 4x, DepthTexture).
     2. SSAO-Pass (halbe Auflösung): View-Position aus Depth rekonstruieren,
        Normal aus Tiefen-Nachbarn, 16-Sample-Hemisphaeren-Kernel mit zufaelliger
        Rotation pro Pixel, multiplikatives AO in der R-Kanal-Textur.
     3. 3x3-Gauss-Blur des AO (halbe Auflösung) gegen Kantenrauschen.
     4. Composite: Szene * AO -> Bildschirm (sRGB wie bei GCBloom) oder in ein
        Lineal-RT (rtOut) fuer das Ketten mit GCBloom (Arena: AO -> Bloom).
   Keine zusaetzlichen Lichter, keine Lichtzahl-Aenderung, keine Allokation pro
   Frame. Auf Software-Renderern (SwiftShader/llvmpipe) ist der Pass standard-
   maessig aus (wie Bloom), ?ao=0/1 in der URL ueberschreibt die Automatik.
   Klassisches Skript: window.GCAO */
(function () {
  'use strict';
  const T = window.THREE;

  // --- Tuning (Weltraum-Einheiten: Meter ~ Szeneinheiten) ---
  const RADIUS = 0.6;        // AO-Radius: Kontakt an Fuessen, Kratern, Fugen
  const BIAS = 0.025;        // gegen Self-Occlusion-Acne auf flachen Flächen
  const INTENSITY = 1.0;     // 0..1+ wie stark die Occlusion dunkelt
  const STRENGTH = 0.85;     // Composite-Mischgewicht (1 = volles AO)
  const SAMPLES = 16;        // Kernel-Groesse (fest, ein Programm)
  const MSAA = 4;            // MSAA am Szenen-RT (0 = aus)
  const QUALITY_SCALE = { high: 1.0, medium: 0.66, low: 0.5 };

  let supported = false;
  let software = false;
  let userPref = null;       // null = Automatik, true/false = explizit
  let initialized = false;
  let quality = 'high';
  let _renderer = null;

  let rtScene = null, rtAO = null, rtBlur = null, rtOut = null;
  let rtW = 0, rtH = 0, aoW = 0, aoH = 0;

  let quadScene = null, quadCam = null, quadMesh = null;
  let matSSAO = null, matBlur = null, matComposite = null;

  const _size = new T.Vector2();
  const stats = { frames: 0, resizes: 0, w: 0, h: 0, aow: 0, aoh: 0 };

  const VERT = [
    'varying vec2 vUv;',
    'void main() {',
    '  vUv = uv;',
    '  gl_Position = vec4(position.xy, 0.0, 1.0);',
    '}'
  ].join('\n');

  // SSAO: Tiefenrekonstruktion + Hemisphaeren-Kernel (16 Taps, feste Schleife)
  const FRAG_SSAO = [
    '#define KERNEL_SIZE ' + SAMPLES,
    'uniform sampler2D tDepth;',
    'uniform mat4 uProjInv;',
    'uniform mat4 uProj;',
    'uniform vec3 uKernel[KERNEL_SIZE];',
    'uniform vec2 uTexel;',
    'uniform float uRadius;',
    'uniform float uBias;',
    'uniform float uIntensity;',
    'varying vec2 vUv;',
    'float readDepth(vec2 uv) { return texture2D(tDepth, uv).x; }',
    'vec3 viewFromDepth(vec2 uv, float d) {',
    '  vec4 clip = vec4(uv * 2.0 - 1.0, d * 2.0 - 1.0, 1.0);',
    '  vec4 v = uProjInv * clip;',
    '  return v.xyz / v.w;',
    '}',
    'void main() {',
    '  float d = readDepth(vUv);',
    '  if (d >= 1.0) { gl_FragColor = vec4(1.0, 1.0, 1.0, 1.0); return; }',
    '  vec3 p = viewFromDepth(vUv, d);',
    // Normal aus Tiefen-Nachbarn (kein Derivativ-Extension noetig)
    '  vec3 pL = viewFromDepth(vUv - vec2(uTexel.x, 0.0), readDepth(vUv - vec2(uTexel.x, 0.0)));',
    '  vec3 pR = viewFromDepth(vUv + vec2(uTexel.x, 0.0), readDepth(vUv + vec2(uTexel.x, 0.0)));',
    '  vec3 pD = viewFromDepth(vUv - vec2(0.0, uTexel.y), readDepth(vUv - vec2(0.0, uTexel.y)));',
    '  vec3 pU = viewFromDepth(vUv + vec2(0.0, uTexel.y), readDepth(vUv + vec2(0.0, uTexel.y)));',
    '  vec3 n = cross(pR - pL, pU - pD);',
    '  n = length(n) > 1e-8 ? normalize(n) : normalize(-p);',
    '  vec3 t = cross(n, vec3(0.0, 1.0, 0.0));',
    '  t = length(t) > 1e-4 ? normalize(t) : vec3(1.0, 0.0, 0.0);',
    '  vec3 b = cross(n, t);',
    '  float rnd = fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233))) * 43758.5453);',
    '  float ang = rnd * 6.2831853;',
    '  float ca = cos(ang), sa = sin(ang);',
    '  float occ = 0.0;',
    '  for (int i = 0; i < KERNEL_SIZE; i++) {',
    '    vec3 k = uKernel[i];',
    '    vec3 kr = vec3(k.x * ca - k.y * sa, k.x * sa + k.y * ca, k.z);',
    '    vec3 sp = p + (t * kr.x + b * kr.y + n * kr.z) * uRadius;',
    '    vec4 spc = uProj * vec4(sp, 1.0);',
    '    vec3 spd = spc.xyz / spc.w;',
    '    vec2 suv = spd.xy * 0.5 + 0.5;',
    '    if (suv.x < 0.0 || suv.x > 1.0 || suv.y < 0.0 || suv.y > 1.0) continue;',
    '    float sd = readDepth(suv);',
    '    if (sd >= 1.0) continue;',
    '    vec3 spv = viewFromDepth(suv, sd);',
    '    float rangeCheck = smoothstep(0.0, 1.0, uRadius / max(0.0001, abs(p.z - spv.z)));',
    '    occ += (spv.z >= sp.z - uBias) ? rangeCheck : 0.0;',
    '  }',
    '  float ao = 1.0 - (occ / float(KERNEL_SIZE)) * uIntensity;',
    '  gl_FragColor = vec4(clamp(ao, 0.0, 1.0), 1.0, 1.0, 1.0);',
    '}'
  ].join('\n');

  // 3x3-Gauss-Blur (Gewichte 0.25 / 4x0.125 / 4x0.0625 = 1.0)
  const FRAG_BLUR = [
    'uniform sampler2D tSrc;',
    'uniform vec2 uTexel;',
    'varying vec2 vUv;',
    'void main() {',
    '  vec4 s = texture2D(tSrc, vUv) * 0.25;',
    '  s += texture2D(tSrc, vUv + vec2(uTexel.x, 0.0)) * 0.125;',
    '  s += texture2D(tSrc, vUv - vec2(uTexel.x, 0.0)) * 0.125;',
    '  s += texture2D(tSrc, vUv + vec2(0.0, uTexel.y)) * 0.125;',
    '  s += texture2D(tSrc, vUv - vec2(0.0, uTexel.y)) * 0.125;',
    '  s += texture2D(tSrc, vUv + uTexel) * 0.0625;',
    '  s += texture2D(tSrc, vUv - uTexel) * 0.0625;',
    '  s += texture2D(tSrc, vUv + vec2(uTexel.x, -uTexel.y)) * 0.0625;',
    '  s += texture2D(tSrc, vUv + vec2(-uTexel.x, uTexel.y)) * 0.0625;',
    '  gl_FragColor = s;',
    '}'
  ].join('\n');

  // Composite: Szene * AO -> optional sRGB (Direkt) oder linear (Kette mit Bloom)
  const FRAG_COMPOSITE = [
    'uniform sampler2D tScene;',
    'uniform sampler2D tAO;',
    'uniform float uStrength;',
    'uniform float uOutputSRGB;',
    'varying vec2 vUv;',
    'vec4 linearToSRGB( vec4 value ) {',
    '  return vec4( mix( pow( value.rgb, vec3( 0.41666 ) ) * 1.055 - vec3( 0.055 ), value.rgb * 12.92, vec3( lessThanEqual( value.rgb, vec3( 0.0031308 ) ) ) ), value.a );',
    '}',
    'void main() {',
    '  vec4 scene = texture2D(tScene, vUv);',
    '  float ao = texture2D(tAO, vUv).r;',
    '  vec3 c = clamp(scene.rgb * mix(vec3(1.0), vec3(ao), uStrength), 0.0, 1.0);',
    // Alpha durchreichen: der Viewer rendert mit Alpha-Canvas über dem CSS-Hintergrund.
    '  vec4 outc = vec4(c, scene.a);',
    '  gl_FragColor = uOutputSRGB > 0.5 ? linearToSRGB(outc) : outc;',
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

  function makeColorRT(w, h, depth) {
    const opts = {
      minFilter: T.LinearFilter, magFilter: T.LinearFilter,
      type: T.HalfFloatType, format: T.RGBAFormat,
      depthBuffer: !!depth, stencilBuffer: false, generateMipmaps: false
    };
    if (depth) {
      const dt = new T.DepthTexture(w, h);
      dt.format = T.DepthFormat;
      dt.type = T.UnsignedIntType;
      dt.minFilter = T.NearestFilter;
      dt.magFilter = T.NearestFilter;
      opts.depthTexture = dt;
    }
    return new T.WebGLRenderTarget(w, h, opts);
  }

  function makeMat(frag, uniforms) {
    return new T.ShaderMaterial({
      vertexShader: VERT, fragmentShader: frag, uniforms: uniforms,
      depthTest: false, depthWrite: false, toneMapped: false
    });
  }

  function makeKernel() {
    const arr = [];
    for (let i = 0; i < SAMPLES; i++) {
      // Zufallsrichtung auf der Hemisphaere (z >= 0), zum Boden gewichtet
      const v = new T.Vector3(Math.random() * 2 - 1, Math.random() * 2 - 1, Math.random() * 0.95 + 0.05);
      v.normalize();
      v.multiplyScalar(Math.pow(Math.random(), 0.5));
      arr.push(v);
    }
    return arr;
  }

  function init(renderer) {
    if (initialized || !T) return;
    initialized = true;
    _renderer = renderer;
    supported = checkSupport(renderer);
    software = detectSoftware(renderer);
    try {
      const p = new URLSearchParams(window.location.search);
      if (p.get('ao') === '0') userPref = false;
      if (p.get('ao') === '1') userPref = true;
      const q = p.get('aoq');
      if (q && QUALITY_SCALE[q]) quality = q;
    } catch (_) { /* optional */ }
    if (!supported) return;

    quadCam = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1);
    quadScene = new T.Scene();
    quadMesh = new T.Mesh(new T.PlaneGeometry(2, 2), null);
    quadMesh.frustumCulled = false;
    quadScene.add(quadMesh);

    const kernelUniform = { value: makeKernel() };
    matSSAO = makeMat(FRAG_SSAO, {
      tDepth: { value: null },
      uProjInv: { value: new T.Matrix4() },
      uProj: { value: new T.Matrix4() },
      uKernel: kernelUniform,
      uTexel: { value: new T.Vector2() },
      uRadius: { value: RADIUS },
      uBias: { value: BIAS },
      uIntensity: { value: INTENSITY }
    });
    matBlur = makeMat(FRAG_BLUR, { tSrc: { value: null }, uTexel: { value: new T.Vector2() } });
    matComposite = makeMat(FRAG_COMPOSITE, {
      tScene: { value: null }, tAO: { value: null },
      uStrength: { value: STRENGTH }, uOutputSRGB: { value: 1 }
    });
    ensureSize(renderer);
    prewarm(renderer);
  }

  // Alle Programme einmal kompilieren, damit der erste Spiel-Frame nicht hakt.
  function prewarm(renderer) {
    if (!initialized || !supported) return;
    ensureSize(renderer);
    const dummy = new T.DataTexture(new Uint8Array([255, 255, 255, 255]), 1, 1);
    dummy.needsUpdate = true;
    matSSAO.uniforms.tDepth.value = dummy;
    matBlur.uniforms.tSrc.value = dummy;
    matComposite.uniforms.tScene.value = dummy;
    matComposite.uniforms.tAO.value = dummy;
    renderQuad(renderer, matSSAO, rtAO);
    renderQuad(renderer, matBlur, rtBlur);
    renderQuad(renderer, matComposite, rtOut);
    renderer.setRenderTarget(null);
  }

  function ensureSize(renderer) {
    renderer.getDrawingBufferSize(_size);
    const w = Math.max(1, Math.floor(_size.x));
    const h = Math.max(1, Math.floor(_size.y));
    if (rtScene && w === rtW && h === rtH) return;
    const s = QUALITY_SCALE[quality] || 1.0;
    const nw = Math.max(2, Math.floor(w * s));
    const nh = Math.max(2, Math.floor(h * s));
    // DepthTexture wird von setSize nicht mit.skaliert -> RTs neu erzeugen.
    if (rtScene) { rtScene.dispose(); rtAO.dispose(); rtBlur.dispose(); rtOut.dispose(); }
    rtScene = makeColorRT(w, h, true);
    if (MSAA > 0) rtScene.samples = MSAA;
    rtAO = makeColorRT(nw, nh, false);
    rtBlur = makeColorRT(nw, nh, false);
    rtOut = makeColorRT(w, h, false);
    rtW = w; rtH = h; aoW = nw; aoH = nh;
    stats.w = w; stats.h = h; stats.aow = nw; stats.aoh = nh;
    stats.resizes++;
  }

  function renderQuad(renderer, mat, target) {
    quadMesh.material = mat;
    renderer.setRenderTarget(target || null);
    renderer.render(quadScene, quadCam);
  }

  // Komplette Kette; gibt das lineare Szenen-RT (Szene*AO) zurueck,
  // null wenn direkt composite wurde.
  function renderPasses(renderer, scene, camera) {
    ensureSize(renderer);

    // 1) Szene linear in das MSAA-RT mit DepthTexture
    renderer.setRenderTarget(rtScene);
    renderer.render(scene, camera);

    // 2) SSAO
    matSSAO.uniforms.tDepth.value = rtScene.depthTexture;
    matSSAO.uniforms.uProjInv.value.copy(camera.projectionMatrixInverse);
    matSSAO.uniforms.uProj.value.copy(camera.projectionMatrix);
    matSSAO.uniforms.uTexel.value.set(1 / aoW, 1 / aoH);
    renderQuad(renderer, matSSAO, rtAO);

    // 3) Blur
    matBlur.uniforms.tSrc.value = rtAO.texture;
    matBlur.uniforms.uTexel.value.set(1 / aoW, 1 / aoH);
    renderQuad(renderer, matBlur, rtBlur);

    stats.frames++;
    return rtScene.texture;
  }

  // Direkt auf den Bildschirm (Mond, Viewer): sRGB-Composite wie GCBloom.
  function render(renderer, scene, camera) {
    if (!isActive()) {
      renderer.setRenderTarget(null);
      renderer.render(scene, camera);
      return;
    }
    renderPasses(renderer, scene, camera);
    matComposite.uniforms.tScene.value = rtScene.texture;
    matComposite.uniforms.tAO.value = rtBlur.texture;
    matComposite.uniforms.uOutputSRGB.value = 1;
    renderQuad(renderer, matComposite, null);
  }

  // Fuer die Kette mit GCBloom (Arena): AO ist auf den Bildschirm gerechnet und
  // das lineare Ergebnis (Szene*AO) als Textur zurueckgegeben.
  function renderToTexture(renderer, scene, camera) {
    if (!isActive()) return null;
    renderPasses(renderer, scene, camera);
    matComposite.uniforms.tScene.value = rtScene.texture;
    matComposite.uniforms.tAO.value = rtBlur.texture;
    matComposite.uniforms.uOutputSRGB.value = 0;
    renderQuad(renderer, matComposite, rtOut);
    return rtOut.texture;
  }

  // true/false = fest ein/aus (override auch die Software-Automatik), null = Automatik
  function setEnabled(v) {
    userPref = (v === null || v === undefined) ? null : !!v;
  }

  // Nur fuer Tuning/Tests: Radius, Bias, Staerke, Scale zur Laufzeitaendern
  function setParams(p) {
    if (!p) return;
    if (matSSAO) {
      if (p.radius != null) matSSAO.uniforms.uRadius.value = +p.radius;
      if (p.bias != null) matSSAO.uniforms.uBias.value = +p.bias;
      if (p.intensity != null) matSSAO.uniforms.uIntensity.value = +p.intensity;
    }
    if (matComposite && p.strength != null) matComposite.uniforms.uStrength.value = +p.strength;
    if (p.quality && QUALITY_SCALE[p.quality] && p.quality !== quality) {
      quality = p.quality;
      if (initialized && _renderer) ensureSize(_renderer);
    }
  }

  window.GCAO = {
    init: init,
    render: render,
    renderToTexture: renderToTexture,
    setEnabled: setEnabled,
    setParams: setParams,
    get active() { return isActive(); },
    get supported() { return supported; },
    get software() { return software; },
    get stats() { return stats; },
    params: { radius: RADIUS, bias: BIAS, intensity: INTENSITY, strength: STRENGTH, samples: SAMPLES, quality: quality }
  };
})();