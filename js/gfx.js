/* ARENA · Grafik-Engine (window.ArenaGfx) – gemeinsam für Umgebung/ und Spiel/.
   Klassisches Skript, three.js r152 (global THREE), läuft unter file://.

   Kette:  Szene (HDR, MSAA) -> AO -> Spiegelungen (SSR) -> Nebel + Lichtschächte
           -> Bloom -> Tone-Mapping, Farblook, Schärfe, Körnung
   Welt:   Foto-Himmel (Beleuchtung + Hintergrund), Triplanar-PBR auf allen
           Materialien, Himmels-Verdeckung (Innenräume werden dunkler), Nässe,
           Neon-Streulicht als Karte, mitlaufender scharfer Sonnenschatten.
   Assets: gfx/tex/*.js, gfx/sky/*.js (Poly Haven, CC0; siehe gfx/LIZENZ.md),
           nur das, was das Thema der Karte braucht, wird geladen.
   Themen: js/gfx-themes.js · Kulisse: js/gfx-dress.js */
(function () {
  'use strict';
  const T = window.THREE;
  if (!T) return;

  // ---- Qualitätsstufen ------------------------------------------------------
  const TIERS = {
    low:   { dpr: 0.8,  msaa: 0, shadow: 1024, extent: 34, ao: false, ssr: false, vol: false, bloom: 4, taps: 4, weather: 0.35, tex: 512,  grain: 0 },
    mid:   { dpr: 1.0,  msaa: 2, shadow: 2048, extent: 38, ao: true,  ssr: false, vol: false, bloom: 5, taps: 6, weather: 0.6,  tex: 512,  grain: 1 },
    high:  { dpr: 1.25, msaa: 4, shadow: 4096, extent: 46, ao: true,  ssr: true,  vol: true,  bloom: 6, taps: 8, weather: 1,    tex: 1024, grain: 1 },
    ultra: { dpr: 1.6,  msaa: 4, shadow: 4096, extent: 46, ao: true,  ssr: true,  vol: true,  bloom: 6, taps: 8, weather: 1.3,  tex: 1024, grain: 1 }
  };
  function readQuality() {
    const m = /[?&]quality=(low|mid|high|ultra)/.exec(location.search);
    if (m) return m[1];
    try { const s = JSON.parse(localStorage.getItem('nullspur-options') || '{}'); if (TIERS[s.quality]) return s.quality; } catch (_) { /* optional */ }
    return 'high';
  }
  const quality = readQuality();
  const Q = Object.assign({}, TIERS[quality]);

  const base = (function () {
    const s = document.currentScript && document.currentScript.src;
    return s ? s.replace(/js\/gfx\.js.*$/, '') : '../';
  })();

  // ---- Asset-Aufnahme (gfx/*.js rufen ArenaGfxData.tex/sky auf) -------------
  const store = { tex: {}, sky: {} };
  window.ArenaGfxData = {
    tex: function (n, o) { store.tex[n] = o; },
    sky: function (n, o) { store.sky[n] = o; }
  };
  function script(path) {
    return new Promise(function (res, rej) {
      const s = document.createElement('script');
      s.src = base + path; s.onload = res; s.onerror = function () { rej(new Error('nicht ladbar: ' + path)); };
      document.head.appendChild(s);
    });
  }
  function image(src) {
    return new Promise(function (res, rej) { const i = new Image(); i.onload = function () { res(i); }; i.onerror = rej; i.src = src; });
  }

  // ---- Geteilte Uniforms der Weltmaterialien --------------------------------
  const blackTex = new T.DataTexture(new Uint8Array([0, 0, 0, 255]), 1, 1); blackTex.needsUpdate = true;
  const lowTop = new T.DataTexture(new Float32Array([-1e3, 0, 0, 1]), 1, 1, T.RGBAFormat, T.FloatType); lowTop.needsUpdate = true;
  const U = {
    gxA: { value: null }, gxN: { value: null }, gxNoise: { value: null },
    gxTop: { value: lowTop }, gxTopR: { value: new T.Vector4(0, 0, 1, 1) },
    gxGlow: { value: blackTex }, gxGlowI: { value: 0 },
    gxTime: { value: 0 }, gxWet: { value: new T.Vector4(0, 0, 0, 0) }, // Feuchte, Pfützen, Regen, –
    gxSkyMin: { value: 0.3 }, gxFill: { value: new T.Color(0) }, gxSnow: { value: 0 }
  };

  function makeNoise() {
    const n = 256, d = new Uint8Array(n * n * 4);
    let seed = 7; const rnd = function () { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
    for (let c = 0; c < 4; c++) {
      const acc = new Float32Array(n * n); let amp = 1, tot = 0;
      for (let f = 4 << (c & 1); f <= 128; f *= 2) {
        const g = new Float32Array(f * f); for (let i = 0; i < g.length; i++) g[i] = rnd();
        for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
          const u = x / n * f, v = y / n * f, i = u | 0, j = v | 0; let a = u - i, b = v - j; a = a * a * (3 - 2 * a); b = b * b * (3 - 2 * b);
          const i1 = (i + 1) % f, j1 = (j + 1) % f;
          acc[y * n + x] += amp * ((g[j * f + i] * (1 - a) + g[j * f + i1] * a) * (1 - b) + (g[j1 * f + i] * (1 - a) + g[j1 * f + i1] * a) * b);
        }
        tot += amp; amp *= 0.55;
      }
      let lo = 9, hi = -9; for (let i = 0; i < acc.length; i++) { lo = Math.min(lo, acc[i]); hi = Math.max(hi, acc[i]); }
      for (let i = 0; i < acc.length; i++) d[i * 4 + c] = (acc[i] - lo) / (hi - lo) * 255;
    }
    const t = new T.DataTexture(d, n, n); t.wrapS = t.wrapT = T.RepeatWrapping; t.minFilter = T.LinearMipmapLinearFilter; t.magFilter = T.LinearFilter; t.generateMipmaps = true; t.needsUpdate = true;
    return t;
  }

  // ---- Shader-Einschub --------------------------------------------------------
  const VERT_HEAD = 'varying vec3 vGxP;\nvarying vec3 vGxN;\nvarying vec3 vGxQ;\nuniform float gxObj;\n';
  const VERT_BODY = [
    '#include <project_vertex>',
    '{ vec4 gxW = vec4( transformed, 1.0 );',
    '#ifdef USE_INSTANCING', ' gxW = instanceMatrix * gxW;', '#endif',
    ' gxW = modelMatrix * gxW; vGxP = gxW.xyz;',
    ' vGxN = inverseTransformDirection( transformedNormal, viewMatrix );',
    ' vGxQ = vGxP;',
    ' if ( gxObj > 0.5 ) { vec3 gs = vec3( length( modelMatrix[0].xyz ), length( modelMatrix[1].xyz ), length( modelMatrix[2].xyz ) ); vGxQ = transformed * gs; } }'
  ].join('\n');
  const FRAG_HEAD = [
    'precision highp sampler2DArray;',
    'varying vec3 vGxP; varying vec3 vGxN; varying vec3 vGxQ; float gxH = 0.0; float gxHm = 0.0; float gxHr = 0.0;',
    'uniform sampler2DArray gxA; uniform sampler2DArray gxN; uniform sampler2D gxNoise; uniform sampler2D gxTop; uniform sampler2D gxGlow;',
    'uniform vec4 gxTopR; uniform float gxGlowI; uniform float gxTime; uniform vec4 gxWet; uniform float gxSkyMin; uniform float gxSnow;',
    'uniform float gxObj; uniform vec3 gxFill;',
    'uniform vec4 gxLt; uniform vec4 gxLs;',            // Ebene, 1/m, Rauheit-Mix, Metall (-1 = Material)
    'uniform vec4 gxMt; uniform vec4 gxMs;',            // Mittelwert rgb, Echtfarbe-Anteil
    'uniform vec4 gxLa; uniform vec4 gxMa;', 'uniform vec4 gxK;',                                // Detailstärke, Normalenstärke, Sättigung, Schmutz
    'float gxSkyV = 1.0; float gxRefl = 0.0; vec3 gxNd = vec3(0.0); float gxRo = 0.5; float gxMe = -1.0; float gxPud = 0.0; vec3 gxFlat; vec3 gxRip = vec3(0.0); vec3 gxMix = vec3(1.0);',
    'float gxLum( vec3 c ) { return dot( c, vec3( 0.2126, 0.7152, 0.0722 ) ); }',
    'float gxSkyVis( vec3 p, vec3 n ) {',
    '  vec2 uv = ( p.xz - gxTopR.xy ) * gxTopR.zw; if ( uv.x < 0.0 || uv.y < 0.0 || uv.x > 1.0 || uv.y > 1.0 ) return 1.0;',
    '  float a = fract( 52.9829189 * fract( dot( gl_FragCoord.xy, vec2( 0.06711056, 0.00583715 ) ) ) ) * 6.2832; float s = 0.0;',
    '  vec2 q = p.xz + n.xz * 0.9;',
    '  for ( int i = 0; i < GX_TAPS; i++ ) { float f = ( float( i ) + 0.6 ) / float( GX_TAPS ); float r = 0.35 + f * f * 5.2; float an = a + float( i ) * 2.39996;',
    '    float h = textureLod( gxTop, ( q + vec2( cos( an ), sin( an ) ) * r - gxTopR.xy ) * gxTopR.zw, 0.0 ).r;',
    '    s += 1.0 - smoothstep( 0.35 + r * 0.25, 1.1 + r * 0.9, h - p.y ); }',
    '  return s / float( GX_TAPS ); }',
    'void gxOne( vec2 u, vec2 dx, vec2 dy, float layer, out vec3 a, out vec3 m ) { a = textureGrad( gxA, vec3( u, layer ), dx, dy ).rgb; m = textureGrad( gxN, vec3( u, layer ), dx, dy ).rgb; }'
  ].join('\n');
  /* Rüstung der Helden: Kantenabrieb (Krümmung aus Normalen-Ableitungen), Schmutz in Fugen, Plattenfelder
     mit Nieten und Lüftungsschlitzen, Kratzer und Lackabplatzer. Alles in Objektkoordinaten, damit
     nichts über die Figur „schwimmt“; feine Anteile blenden mit der Entfernung aus. */
  const HERO = [
    '{ vec3 px3 = dFdx( vGxQ ), py3 = dFdy( vGxQ ); float pxl = max( 0.5 * ( length( px3 ) + length( py3 ) ), 1e-6 ); vec3 nn = normalize( vGxN );',
    '  float cu = 0.5 * ( dot( dFdx( nn ), dFdx( vGxP ) ) / max( dot( dFdx( vGxP ), dFdx( vGxP ) ), 1e-9 ) + dot( dFdy( nn ), dFdy( vGxP ) ) / max( dot( dFdy( vGxP ), dFdy( vGxP ) ), 1e-9 ) ); if ( ! gl_FrontFacing ) cu = 0.0;',
    '  vec3 q = vGxQ; vec4 n1 = texture2D( gxNoise, q.xy * 1.7 + q.z * vec2( 1.3, 0.9 ) ); vec4 n2 = texture2D( gxNoise, q.zy * 7.0 + q.x * vec2( 5.0, 3.0 ) ); vec4 n3 = texture2D( gxNoise, vec2( q.x + q.z * 0.7, q.y * 0.12 ) * 22.0 );',
    '  float far = 1.0 - smoothstep( 0.0016, 0.006, pxl );',
    '  float edge = smoothstep( 45.0, 170.0, cu ) * far; float cav = smoothstep( 14.0, 90.0, -cu ) * far;',
    // Plattenfelder: unregelmäßig geteiltes Raster auf der jeweils zugewandten Achse, Nieten in den Ecken
    '  vec3 an = abs( normalize( cross( px3, py3 ) ) ); vec2 pq = an.x > an.y && an.x > an.z ? q.zy : an.y > an.z ? q.xz : q.xy; pq = pq * vec2( 7.2, 6.1 ) + vec2( 0.31, 0.17 ) + 40.0; float ppu = pxl * 6.6;',
    '  pq.x += 0.5 * mod( floor( pq.y ), 2.0 ); vec2 ce = floor( pq ), fr = fract( pq ); float h1 = fract( sin( dot( ce, vec2( 127.1, 311.7 ) ) ) * 43758.55 ), h2 = fract( h1 * 57.31 );',
    '  if ( h1 > 0.62 ) { fr.y = fr.y * 2.0; ce.y += 0.37 * floor( fr.y ); fr.y = fract( fr.y ); fr.y = 0.5 + ( fr.y - 0.5 ); } vec2 bd = min( fr, 1.0 - fr ) * vec2( 1.0, h1 > 0.62 ? 0.5 : 1.0 ); float h3 = fract( sin( dot( ce, vec2( 269.5, 183.3 ) ) ) * 43758.55 );',
    '  float ln = max( 0.011, ppu * 1.25 ); float bm = min( bd.x, bd.y ); float groove = ( 1.0 - smoothstep( ln * 0.25, ln * 1.5, bm ) ) * far * step( h2, 0.86 );',
    '  vec2 rv = bd - 0.075; float rr2 = length( rv ); float rivet = ( 1.0 - smoothstep( 0.016, 0.016 + ppu * 1.5, rr2 ) ) * step( 0.45, h3 ) * far; float rring = ( 1.0 - smoothstep( 0.0, 0.008 + ppu, abs( rr2 - 0.02 ) ) ) * step( 0.45, h3 ) * far;',
    '  float vent = step( 0.88, h3 ) * step( 0.16, bm ) * far; float slat = vent * smoothstep( 0.35, 0.65, abs( fract( fr.y * 5.0 ) - 0.5 ) * 2.0 );',
    '  diffuseColor.rgb *= 1.0 + ( h3 - 0.5 ) * 0.16; groove = max( groove, max( slat * 0.9, rring * 0.7 ) );',
    '  float chip = clamp( edge * smoothstep( 0.32, 0.6, n2.r * 0.6 + n1.g * 0.55 ) + smoothstep( 0.80, 0.86, n2.g * 0.62 + n1.b * 0.42 ) * 0.9 * far, 0.0, 1.0 ) * GX_HERO; chip = max( chip, rivet * 0.55 );',
    '  float scr = smoothstep( 0.74, 0.8, n3.a ) * smoothstep( 0.45, 0.7, n1.r ) * far * GX_HERO;',
    '  float dirt = clamp( cav * 0.8 + groove * 0.9 + smoothstep( 0.5, 0.85, n1.a * 0.7 + n2.b * 0.35 ) * 0.42, 0.0, 1.0 );',
    '  diffuseColor.rgb *= 0.9 + 0.2 * n1.b; diffuseColor.rgb = mix( diffuseColor.rgb, diffuseColor.rgb * vec3( 0.30, 0.27, 0.24 ), dirt );',
    '  diffuseColor.rgb = mix( diffuseColor.rgb, vec3( 0.50, 0.49, 0.47 ) * ( 0.7 + 0.5 * n2.a ), max( chip, scr * 0.4 ) );',
    '  gxHm = max( chip, scr * 0.4 ); gxHr = ( n2.b - 0.5 ) * 0.22 + ( n1.a - 0.5 ) * 0.25 + dirt * 0.32 + scr * 0.12 + ( h2 - 0.5 ) * 0.1; gxH = -groove * 0.0007 + rivet * 0.0010 - chip * 0.0005 + n2.r * 0.0004 * far; }'
  ].join('\n');
  // Nach color_fragment: Albedo, Normalen-Detail, Rauheit bestimmen
  const FRAG_ALBEDO = [
    '#include <color_fragment>',
    '{',
    ' vec3 gn;',
    '#ifdef FLAT_SHADED', ' gn = normalize( cross( dFdx( vGxP ), dFdy( vGxP ) ) );', '#else',
    ' gn = normalize( vGxN ) * ( gl_FrontFacing ? 1.0 : -1.0 );', '#endif',
    ' gxFlat = gn; vec3 dpx = dFdx( vGxQ ), dpy = dFdy( vGxQ );',
    ' gxSkyV = gxSkyVis( vGxP, gn );',
    ' vec4 big = texture2D( gxNoise, vGxP.xz * 0.013 + vGxP.y * 0.02 ); vec4 mid = texture2D( gxNoise, vGxP.xz * 0.071 + vGxP.y * 0.09 );',
    '#ifdef GX_TEX',
    ' vec3 qn = gn; if ( gxObj > 0.5 ) qn = normalize( cross( dpx, dpy ) );',
    ' vec3 w = pow( abs( qn ), vec3( 7.0 ) ); w /= w.x + w.y + w.z; w = max( w - 0.06, 0.0 ); w /= w.x + w.y + w.z;',
    ' vec3 al = vec3( 0.0 ); vec3 a, m; float ro = 0.0; float me = 0.0; float real = 0.0;',
    ' if ( w.y > 0.0 ) { float s = gxLt.y; vec2 u = vGxQ.xz * s; gxOne( u, dpx.xz * s, dpy.xz * s, gxLt.x, a, m );',
    '#ifdef GX_BIG',   // große Böden: zweite, gedrehte Lage gegen sichtbare Kachelung
    '   vec3 a2, m2; mat2 R = mat2( 0.7986, 0.6018, -0.6018, 0.7986 ) * 0.37; gxOne( R * u, R * dpx.xz * s, R * dpy.xz * s, gxLt.x, a2, m2 );',
    '   float bl = smoothstep( 0.35, 0.65, mid.g ); a = mix( a, a2, bl ); m = mix( m, m2, bl * 0.8 );',
    '#endif',
    '   vec3 mt = gxMt.rgb; float rr = gxMt.a;',
    '#ifdef GX_ALT',
    '   float gk = smoothstep( -0.01, 0.05, diffuseColor.g - diffuseColor.r + ( mid.r - 0.5 ) * 0.05 ); if ( gk > 0.0 ) { vec3 a3, m3; float s3 = gxLa.y; gxOne( vGxQ.xz * s3, dpx.xz * s3, dpy.xz * s3, gxLa.x, a3, m3 ); a = mix( a, a3, gk ); m = mix( m, m3, gk ); mt = mix( mt, gxMa.rgb, gk ); rr = mix( rr, gxMa.a, gk ); }',
    '#endif',
    '   vec2 t = m.xy * 2.0 - 1.0; gxNd += w.y * vec3( t.x, 0.0, -t.y ); al += w.y * a / mt; gxMix = mt; ro += w.y * mix( 1.0, m.z, gxLt.z ); me += w.y * gxLt.w; real += w.y * rr; }',
    ' if ( w.x > 0.0 ) { float s = gxLs.y; vec2 k = vec2( s, -s ); gxOne( vGxQ.zy * k, dpx.zy * k, dpy.zy * k, gxLs.x, a, m );',
    '   vec2 t = m.xy * 2.0 - 1.0; gxNd += w.x * vec3( 0.0, t.y, t.x ); al += w.x * a / gxMs.rgb; ro += w.x * mix( 1.0, m.z, gxLs.z ); me += w.x * gxLs.w; real += w.x * gxMs.a; }',
    ' if ( w.z > 0.0 ) { float s = gxLs.y; vec2 k = vec2( s, -s ); gxOne( vGxQ.xy * k, dpx.xy * k, dpy.xy * k, gxLs.x, a, m );',
    '   vec2 t = m.xy * 2.0 - 1.0; gxNd += w.z * vec3( t.x, t.y, 0.0 ); al += w.z * a / gxMs.rgb; ro += w.z * mix( 1.0, m.z, gxLs.z ); me += w.z * gxLs.w; real += w.z * gxMs.a; }',
    ' if ( gxObj > 0.5 ) gxNd *= 0.0;',
    ' vec3 bc = mix( vec3( gxLum( diffuseColor.rgb ) ), diffuseColor.rgb, gxK.z ) + 0.02;',
    ' vec3 mc = mix( gxMs.rgb, gxMix, w.y );',
    ' vec3 det = mix( vec3( gxLum( al * mc ) / max( gxLum( mc ), 1e-3 ) ), al, 0.45 );',
    ' vec3 tinted = bc * mix( vec3( 1.0 ), det, gxK.x );',
    ' vec3 rl = al * mc; diffuseColor.rgb = mix( tinted, rl * mix( vec3( 1.0 ), bc / max( gxLum( bc ), 0.02 ), 0.35 * ( 1.0 - real ) ), real );',
    ' gxRo = ro; gxMe = me;',
    '#endif',
    '#ifdef GX_HERO', HERO, '#endif',
    ' float grime = smoothstep( 0.25, 0.75, big.r * 0.6 + mid.b * 0.4 ); diffuseColor.rgb *= mix( 1.0, 0.62 + 0.55 * grime, gxK.w );',
    ' float up = smoothstep( 0.6, 0.93, gn.y ); float expo = smoothstep( 0.35, 0.9, gxSkyV );',
    ' if ( gxSnow > 0.0 ) { float sn = smoothstep( 0.45, 0.8, gn.y + mid.r * 0.35 - 0.15 ) * expo * gxSnow; diffuseColor.rgb = mix( diffuseColor.rgb, vec3( 0.78, 0.82, 0.88 ), sn ); gxRo = mix( gxRo, 0.8, sn ); }',
    ' float damp = gxWet.x * mix( 0.45, 1.0, expo );',
    ' gxPud = up * gxWet.y * smoothstep( 0.5, 0.62, big.g * 0.55 + mid.a * 0.45 + ( expo - 1.0 ) * 0.25 );',
    ' diffuseColor.rgb *= mix( 1.0, 0.6, damp * 0.8 ); diffuseColor.rgb *= mix( 1.0, 0.55, gxPud );',
    ' gxRo *= mix( 1.0, 0.55, damp );',
    ' if ( gxPud > 0.01 && gxWet.z > 0.0 && expo > 0.2 ) {',
    '   vec2 rp = vGxP.xz * 2.6; vec2 ci = floor( rp ); vec2 rs = vec2( 0.0 );',
    '   for ( int j = -1; j <= 1; j++ ) for ( int i = -1; i <= 1; i++ ) { vec2 c = ci + vec2( float( i ), float( j ) ); vec3 h = fract( sin( vec3( dot( c, vec2( 127.1, 311.7 ) ), dot( c, vec2( 269.5, 183.3 ) ), dot( c, vec2( 419.2, 371.9 ) ) ) ) * 43758.5453 );',
    '     float tt = fract( gxTime * 1.1 + h.z ); vec2 v = rp - c - h.xy; float d = length( v ); float rr = d - tt * 1.1; rs += v / max( d, 1e-3 ) * sin( rr * 28.0 ) * exp( -rr * rr * 90.0 ) * ( 1.0 - tt ); }',
    '   gxRip = vec3( rs.x, 0.0, rs.y ) * 0.35 * gxWet.z * exp( -length( vViewPosition ) * 0.06 ); }',
    '}'
  ].join('\n');
  const FRAG_NORMAL = [
    '#include <normal_fragment_maps>',
    '#ifdef GX_HERO', '{ vec3 sx = dFdx( - vViewPosition ), sy = dFdy( - vViewPosition ); vec3 R1 = cross( sy, normal ), R2 = cross( normal, sx ); float dt = dot( sx, R1 ) * ( gl_FrontFacing ? 1.0 : -1.0 ); vec3 gd = sign( dt ) * ( dFdx( gxH ) * R1 + dFdy( gxH ) * R2 ); normal = normalize( abs( dt ) * normal - gd ); }', '#endif',
    '{ vec3 gw = inverseTransformDirection( normal, viewMatrix );',
    '  gw = normalize( gw + gxNd * gxK.y * ( 1.0 - gxPud * 0.96 ) + gxRip * gxPud );',
    '  normal = normalize( ( viewMatrix * vec4( gw, 0.0 ) ).xyz ); }'
  ].join('\n');
  const FRAG_ROUGH = [
    '#include <roughnessmap_fragment>',
    '#ifdef GX_TEX', 'roughnessFactor = mix( gxRo, roughnessFactor * mix( 0.75, 1.2, gxRo ), 0.35 );', '#else', 'roughnessFactor *= mix( 1.0, 0.7, gxWet.x * smoothstep( 0.3, 0.9, gxSkyV ) );', '#endif',
    '#ifdef GX_HERO', 'roughnessFactor = clamp( mix( roughnessFactor + 0.06 + gxHr, 0.36, gxHm * 0.8 ), 0.14, 1.0 );', '#endif',
    'roughnessFactor = mix( clamp( roughnessFactor, 0.05, 1.0 ), 0.035, gxPud );'
  ].join('\n');
  const FRAG_METAL = [
    '#include <metalnessmap_fragment>',
    '#ifdef GX_TEX', 'if ( gxMe >= 0.0 ) metalnessFactor = gxMe;', '#endif',
    '#ifdef GX_HERO', 'metalnessFactor = mix( metalnessFactor, 0.95, gxHm );', '#endif',
    'metalnessFactor *= 1.0 - gxPud;',
    'gxRefl = max( gxPud, smoothstep( 0.42, 0.12, roughnessFactor ) * smoothstep( 0.5, 0.9, gxFlat.y ) * 0.85 );'
  ].join('\n');
  const FRAG_INDIRECT = [
    '#include <lights_fragment_maps>',
    '#if defined( RE_IndirectDiffuse )',
    '{ float gv = mix( gxSkyMin, 1.0, gxSkyV ); irradiance *= gv;',
    '#if defined( USE_ENVMAP )', ' iblIrradiance *= gv;', '#endif',
    ' if ( gxGlowI > 0.0 ) { vec2 gu = ( vGxP.xz - gxTopR.xy ) * gxTopR.zw; vec4 gl = texture2D( gxGlow, gu ); float hh = ( vGxP.y - gl.a * 24.0 + 4.0 );',
    '   irradiance += gl.rgb * gl.rgb * gxGlowI * exp( -hh * hh * 0.012 ) * ( 0.75 + 0.25 * abs( gxFlat.y ) ); } }',
    '#endif',
    '#ifdef GX_DYN', '{ float nv = max( dot( normal, normalize( vViewPosition ) ), 0.0 ); irradiance += gxFill * ( 0.55 + 0.45 * nv ); totalEmissiveRadiance += gxFill * pow( 1.0 - nv, 3.5 ) * 0.35; }', '#endif',
    '#if defined( RE_IndirectSpecular ) && defined( USE_ENVMAP )',
    ' radiance *= mix( gxSkyMin * 0.8, 1.0, smoothstep( 0.0, 0.7, gxSkyV ) );',
    '#endif'
  ].join('\n');

  let layers = {};       // Name -> Index in den Textur-Arrays
  const matInfo = {};
  function layerInfo(n) {
    const d = store.tex[n]; const i = layers[n];
    if (!d || i === undefined) return null;
    return { i: i, s: 1 / d.size, mean: d.mean, rough: d.rough };
  }
  // Metall-Vorgaben je Textur; -1 lässt den Materialwert stehen
  const METAL = { tread: 0.85, panel: 0.55, paint: 0.25, rust: 0.3, rustplate: 0.55, corr: 0.7, shutter: 0.6 };
  const patched = new WeakSet();

  function setLayer(vL, vM, o, info) {
    vL.set(info.i, info.s / (o.scale || 1), 1, METAL[o.name] !== undefined ? METAL[o.name] : 0);
    vM.set(info.mean[0], info.mean[1], info.mean[2], o.real || 0);
  }

  function patch(mat, spec) {
    if (!mat || patched.has(mat) || !(mat.isMeshStandardMaterial || mat.isMeshPhysicalMaterial)) return mat;
    patched.add(mat);
    spec = spec || {};
    const u = {
      gxObj: { value: spec.obj ? 1 : 0 },
      gxLt: { value: new T.Vector4(0, 1, 1, -1) }, gxLs: { value: new T.Vector4(0, 1, 1, -1) },
      gxMt: { value: new T.Vector4(1, 1, 1, 0) }, gxMs: { value: new T.Vector4(1, 1, 1, 0) },
      gxK: { value: new T.Vector4(spec.detail === undefined ? 1 : spec.detail, spec.normal === undefined ? 0.9 : spec.normal, spec.sat === undefined ? 0.85 : spec.sat, spec.grime || 0) }
    };
    const top = spec.top && layerInfo(spec.top.name), side = spec.side && layerInfo(spec.side.name);
    const alt = spec.alt && layerInfo(spec.alt.name); if (alt) { u.gxLa = { value: new T.Vector4() }; u.gxMa = { value: new T.Vector4() }; setLayer(u.gxLa.value, u.gxMa.value, spec.alt, alt); }
    const tex = !!(top && side);
    if (tex) { setLayer(u.gxLt.value, u.gxMt.value, spec.top, top); setLayer(u.gxLs.value, u.gxMs.value, spec.side, side); }
    mat.userData.gx = u; mat.userData.gxSpec = spec;
    const defs = (tex ? '#define GX_TEX\n' : '') + (spec.big ? '#define GX_BIG\n' : '') + (alt ? '#define GX_ALT\n' : '') + (spec.dynamic ? '#define GX_DYN\n' : '') + (spec.hero ? '#define GX_HERO ' + spec.hero.toFixed(2) + '\n' : '') + '#define GX_TAPS ' + (spec.dynamic ? 4 : Q.taps) + '\n';
    const opaque = !mat.transparent;
    mat.onBeforeCompile = function (sh) {
      Object.assign(sh.uniforms, U, u);
      sh.vertexShader = VERT_HEAD + sh.vertexShader.replace('#include <project_vertex>', VERT_BODY);
      let f = sh.fragmentShader;
      f = f.replace('#include <color_fragment>', FRAG_ALBEDO).replace('#include <normal_fragment_maps>', FRAG_NORMAL)
        .replace('#include <roughnessmap_fragment>', FRAG_ROUGH).replace('#include <metalnessmap_fragment>', FRAG_METAL)
        .replace('#include <lights_fragment_maps>', FRAG_INDIRECT)
        .replace('#include <output_fragment>', '#include <output_fragment>\n' + (opaque ? 'gl_FragColor.a = 1.0 - clamp( gxRefl, 0.0, 1.0 );' : ''));
      sh.fragmentShader = defs + FRAG_HEAD + '\n' + f;
    };
    const key = 'gx3' + (tex ? 't' : '') + (spec.big ? 'b' : '') + (alt ? 'a' : '') + (spec.dynamic ? 'd' : '') + (spec.hero ? 'h' + spec.hero.toFixed(2) : '') + (opaque ? 'o' : '');
    mat.customProgramCacheKey = function () { return key; };
    mat.needsUpdate = true;
    return mat;
  }

  // ---- Material-Einordnung ----------------------------------------------------
  const STRUCT = /slabs|cobble|tiles|checker|marble|blocks|planks|brick|corr|shutter|tread|roof|panel|rustplate/;
  const KEYWORDS = [
    [/glas|glass|scheibe|wasser|water/i, null],
    [/blatt|laub|gras|leaf|palm|farn|busch|kaktus|pflanz|hecke/i, 'plant'],
    [/schnee|snow|\beis\b/i, 'snow'], [/holz|timber|wood|plank|bohle|diele/i, 'planks'], [/rinde|stamm|bark/i, 'bark'],
    [/ziegel(?!dach)|brick|backstein/i, 'brick'], [/dach|roof/i, 'roof'], [/plaster|putz/i, 'plaster'],
    [/marmor|marble|terrazzo/i, 'marble'], [/fels|rock|schiefer|kamm/i, 'rock'], [/kalkstein|sandstein|stein|stone/i, 'blocks'],
    [/beton|concrete|fundament/i, 'concwall'], [/rost|rust/i, 'rustplate'], [/stahl|steel|metall|metal|blech|tragwerk|eisen/i, 'panel'],
    [/teppich|carpet|stoff|vorhang|samt|fabric/i, 'carpet'], [/sand|düne/i, 'sand']
  ];
  function hsl(c) { const h = {}; c.getHSL(h); return h; }

  function area(o) {
    const g = o.geometry; if (!g) return 0;
    if (g.userData.gxArea === undefined) {
      const p = g.attributes.position; if (!p) return 0; const ix = g.index; const n = ix ? ix.count : p.count; let s = 0, up = 0;
      const step = Math.max(3, Math.ceil(n / 9000 / 3) * 3); let cnt = 0;
      const a = new T.Vector3(), b = new T.Vector3(), c = new T.Vector3();
      for (let i = 0; i + 2 < n; i += step) { const k = function (j) { return ix ? ix.getX(j) : j; };
        a.fromBufferAttribute(p, k(i)); b.fromBufferAttribute(p, k(i + 1)).sub(a); c.fromBufferAttribute(p, k(i + 2)).sub(a); b.cross(c); const l = b.length() / 2; s += l; up += b.y / 2; cnt++; }
      const f = cnt ? (n / 3) / cnt : 0; g.userData.gxArea = s * f; g.userData.gxUp = s ? up / s : 0;
    }
    const sc = o.matrixWorld.getMaxScaleOnAxis();
    return g.userData.gxArea * sc * sc * (o.isInstancedMesh ? o.count : 1);
  }

  function classify(mat, meta, theme) {
    // Kartennamen herausnehmen („Schneekehre_Material“ ist kein Schnee)
    const name = ((mat.name || '') + ' ' + meta.names).replace(ctx.mapRe, ' ');
    // Aufbauten (Umgebung/annex.js) nennen ihre Textur im Materialnamen
    const ax = /^Annex_(\w+)/.exec(mat.name || ''); if (ax) return /^(glow|glass|mirror)$/.test(ax[1]) ? { none: true } : { top: ax[1], side: ax[1], real: 0.35 };
    const R = theme.rules || [];
    for (let i = 0; i < R.length; i++) {
      const r = R[i];
      if (r.name && !r.name.test(name)) continue;
      if (r.color !== undefined && (Array.isArray(r.color) ? r.color.indexOf(mat.color.getHex()) < 0 : r.color !== mat.color.getHex())) continue;
      if (r.minArea && meta.area < r.minArea) continue;
      if (r.maxArea && meta.area > r.maxArea) continue;
      if (r.floor && meta.up < 0.45) continue;
      return r;
    }
    for (let i = 0; i < KEYWORDS.length; i++) if (KEYWORDS[i][0].test(name)) {
      const k = KEYWORDS[i][1];
      if (k === null) return { none: true };
      if (k === 'plant') return { none: true, sat: 0.8 };
      return { top: k, side: k };
    }
    if (mat.metalness >= 0.28) return { top: theme.metal || 'paint', side: theme.metal || 'paint' };
    if (meta.area > (theme.bigArea || 260)) return { top: theme.floor, side: theme.wall, big: meta.area > 1500 };
    const h = hsl(mat.color);
    if (h.h > 0.03 && h.h < 0.13 && h.s > 0.16 && h.l < 0.55) return { top: 'planks', side: 'planks' };
    if (h.h > 0.18 && h.h < 0.42 && h.s > 0.2 && theme.nature) return { none: true, sat: 0.75 };
    return { top: theme.prop || 'paint', side: theme.prop || 'paint' };
  }

  // ---- Zustand ------------------------------------------------------------------
  let ctx = null, theme = null, sun = null, dome = null, ready = false, failed = false, prepared = false;
  let readyResolve; const readyPromise = new Promise(function (r) { readyResolve = r; });
  const updaters = [];

  function neededTextures(th) {
    const set = {}; const add = function (n) { if (n) set[n] = 1; };
    ['paint', 'planks', 'concwall'].forEach(add);
    [th.floor, th.wall, th.metal, th.prop].forEach(add);
    (th.extra || []).forEach(add);
    if (window.ArenaAnnex) window.ArenaAnnex.textures(ctx.map).forEach(add);
    (th.rules || []).forEach(function (r) { add(r.top); add(r.side); add(r.alt); });
    return Object.keys(set);
  }

  function decodeSky(d, th) {
    // RGBE 256×128 -> Float; Sonne gekappt (kommt als Richtungslicht), Boden ersetzt, auf Zielhelligkeit normiert
    const bin = atob(d.env), w = 256, h = 128, out = new Float32Array(w * h * 4); const turn = Math.round((th.yaw || 0) / 360 * w);
    let sum = 0, ws = 0; const cap = 24 * (d.avg[0] * 0.21 + d.avg[1] * 0.72 + d.avg[2] * 0.07);
    const tint = new T.Color(th.skyTint || 0xffffff);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const i = (y * w + x) * 4, e = bin.charCodeAt(i + 3), f = e ? Math.pow(2, e - 136) : 0, o = ((h - 1 - y) * w + (x + turn + w) % w) * 4;
      let r = bin.charCodeAt(i) * f, g = bin.charCodeAt(i + 1) * f, b = bin.charCodeAt(i + 2) * f; const l = r * 0.21 + g * 0.72 + b * 0.07;
      if (l > cap) { const k = cap / l; r *= k; g *= k; b *= k; }
      out[o] = r * tint.r; out[o + 1] = g * tint.g; out[o + 2] = b * tint.b; out[o + 3] = 1;
      if (y < h / 2) { const s = Math.sin((y + 0.5) / h * Math.PI); sum += Math.min(l, cap) * s; ws += s; }
    }
    const k = (th.ambient === undefined ? 0.5 : th.ambient) / (sum / ws); const gc = new T.Color(th.ground || 0x4a4640);
    for (let i = 0; i < out.length; i += 4) { out[i] *= k; out[i + 1] *= k; out[i + 2] *= k; }
    for (let y = 0; y < h / 2; y++) for (let x = 0; x < w; x++) { const o = (y * w + x) * 4; const a = Math.min(1, (h / 2 - y) / 5) * (th.keepGround ? 0 : 1); const g = (th.ambient || 0.5) * 0.9; out[o] += (gc.r * g - out[o]) * a; out[o + 1] += (gc.g * g - out[o + 1]) * a; out[o + 2] += (gc.b * g - out[o + 2]) * a; }
    const t = new T.DataTexture(out, w, h, T.RGBAFormat, T.FloatType); t.mapping = T.EquirectangularReflectionMapping; t.minFilter = t.magFilter = T.LinearFilter; t.wrapS = T.RepeatWrapping; t.needsUpdate = true;
    return t;
  }

  function sunDir(th, d) {
    let az, el;
    if (d) { az = (d.sunU - 0.5) * 2 * Math.PI + (th.yaw || 0) / 180 * Math.PI; el = (0.5 - d.sunV) * Math.PI; }
    if (th.sunAz !== undefined) az = th.sunAz / 180 * Math.PI;
    if (th.sunEl !== undefined) el = th.sunEl / 180 * Math.PI;
    if (az === undefined) az = 0.8; if (el === undefined) el = 0.7;
    el = Math.max(el, (th.minEl === undefined ? 20 : th.minEl) / 180 * Math.PI);
    return new T.Vector3(Math.cos(az) * Math.cos(el), Math.sin(el), Math.sin(az) * Math.cos(el));
  }

  const SKY_FRAG = [
    'precision highp float; varying vec3 vD; uniform sampler2D map; uniform float yaw, gain, hot, time, night, aurora, moon; uniform vec3 tint, fogC, sunD, sunC; uniform vec4 fogP;',
    'float h1( vec3 p ) { return fract( sin( dot( p, vec3( 12.9898, 78.233, 37.719 ) ) ) * 43758.5453 ); }',
    'float vn( vec2 p ) { vec2 i = floor( p ), f = fract( p ); f = f*f*(3.0-2.0*f); float a = h1( vec3( i, 1. ) ), b = h1( vec3( i + vec2( 1, 0 ), 1. ) ), c = h1( vec3( i + vec2( 0, 1 ), 1. ) ), d = h1( vec3( i + vec2( 1, 1 ), 1. ) ); return mix( mix( a, b, f.x ), mix( c, d, f.x ), f.y ); }',
    'float fb( vec2 p ) { return vn( p ) * .5 + vn( p * 2.1 + 3. ) * .27 + vn( p * 4.3 + 7. ) * .15 + vn( p * 9.1 ) * .08; }',
    'void main() { vec3 d = normalize( vD ); vec3 c = vec3( 0.0 );',
    ' if ( moon < 0.5 ) { float u = atan( d.z, d.x ) / 6.2831853 + 0.5 - yaw; float v = acos( clamp( d.y, -1.0, 1.0 ) ) / 3.14159265;',
    '  vec2 uv = vec2( fract( u ), 1.0 - min( v, 0.545 ) / 0.5498 ); vec2 g = vec2( fract( u + 0.5 ) - 0.5, uv.y ); vec2 dx = dFdx( uv ), dy = dFdy( uv ), gx = dFdx( g ), gy = dFdy( g ); if ( dot( gx, gx ) + dot( gy, gy ) < dot( dx, dx ) + dot( dy, dy ) ) { dx = gx; dy = gy; }',
    '  c = textureGrad( map, uv, dx, dy ).rgb; float l = dot( c, vec3( .21, .72, .07 ) ); c *= gain * ( 1.0 + hot * pow( l, 5.0 ) ); c *= tint; }',
    ' if ( night > 0.0 ) { vec3 q = d * 210.0; vec3 id = floor( q ); float r = h1( id ); float s = step( 0.9962, r ) * smoothstep( 0.5, 0.05, length( fract( q ) - 0.5 ) ); c += s * night * ( 0.4 + 3.0 * h1( id + 3.0 ) ) * mix( vec3( .7, .8, 1. ), vec3( 1., .85, .7 ), h1( id + 9.0 ) ) * smoothstep( 0.0, 0.25, d.y + moon ); }',
    ' if ( moon > 0.5 ) { vec3 ax = normalize( vec3( .5, .35, -.8 ) ); float b = dot( d, ax ); vec2 mp = vec2( atan( d.z, d.x ) * 3.0, d.y * 4.0 ); float mw = exp( -b * b * 16.0 ); float n = fb( mp * 1.4 ); c += mw * vec3( .035, .04, .06 ) * ( .3 + 1.8 * n * n ) * ( 1.0 - .8 * smoothstep( .45, .7, fb( mp * 1.9 + 9. ) ) * exp( -b * b * 90. ) );',
    '  vec3 e = normalize( vec3( -.62, .42, -.66 ) ); float ca = dot( d, e ); float R = .115; float sa = sqrt( max( 0., 1. - ca * ca ) ); if ( ca > 0. ) { vec3 tx = normalize( cross( vec3( 0, 1, 0 ), e ) ), ty = cross( e, tx ); vec2 p = vec2( dot( d, tx ), dot( d, ty ) ) / R; float r = length( p ); if ( r < 1. ) { float z = sqrt( 1. - r * r ); vec3 n3 = tx * p.x + ty * p.y - e * z; vec2 g2 = vec2( asin( clamp( p.y, -1., 1. ) ) * 1.6, atan( p.x, z ) * 1.6 + time * .002 ); float land = smoothstep( .5, .56, fb( g2 * 2.2 + 11. ) ); float cl = smoothstep( .46, .72, fb( g2 * vec2( 4.6, 2.6 ) + 31. ) ); vec3 ec = mix( vec3( .012, .06, .2 ), mix( vec3( .06, .12, .03 ), vec3( .28, .2, .1 ), fb( g2 * 5. ) ), land ); ec = mix( ec, vec3( .9 ), cl ); float li = max( 0., dot( n3, sunD ) ); ec *= li * 1.5; ec += vec3( .1, .3, .9 ) * pow( 1. - z, 2.5 ) * ( li + .05 ) * 1.6; c = mix( c, ec, smoothstep( 1., .985, r ) ); } c += vec3( .08, .25, .8 ) * exp( -max( 0., r - 1. ) * 14. ) * step( 1., r ) * .5; } float sd = max( 0., dot( d, sunD ) ); c += sunC * ( smoothstep( .99985, .99992, sd ) * 60. + pow( sd, 900. ) * 2. ); }',
    ' if ( aurora > 0.0 && d.y > 0.02 ) { vec2 p = d.xz / ( d.y + .22 ); float s = 0.; for ( int i = 0; i < 3; i++ ) { float k = float( i ); float r = abs( p.x * .8 + sin( p.y * ( .9 + k * .3 ) + time * .05 + k * 2. ) * .7 + fb( p * .8 + k * 5. + time * .02 ) * 1.4 - .9 - k * 1.3 ); s += exp( -r * 7. ) * ( .45 + .8 * fb( vec2( p.x * 5. + p.y * 5., time * .15 + k ) ) ); } float hh = smoothstep( .02, .22, d.y ) * smoothstep( .95, .35, d.y ); c += aurora * s * hh * mix( vec3( .08, 1., .5 ), vec3( .5, .15, 1. ), smoothstep( .2, .62, d.y ) ); }',
    ' float hz = exp( -max( d.y, 0.0 ) * fogP.x ) * fogP.y; hz = max( hz, smoothstep( 0.012, -0.02, d.y ) * fogP.z ); vec3 fc = mix( fogC, sunC * dot( fogC, vec3( .333 ) ) * 1.3, pow( max( dot( d, sunD ), 0.0 ), 9.0 ) * fogP.w ); c = mix( c, fc, hz );',
    ' gl_FragColor = vec4( c, 1.0 ); }'
  ].join('\n');

  function buildSky(d, img) {
    let tex = blackTex;
    if (img) { tex = new T.Texture(img); tex.encoding = T.sRGBEncoding; tex.wrapS = T.RepeatWrapping; tex.minFilter = T.LinearMipmapLinearFilter; tex.generateMipmaps = true; tex.anisotropy = 4; tex.needsUpdate = true; }
    const f = theme.fog;
    const mat = new T.ShaderMaterial({
      uniforms: { map: { value: tex }, yaw: { value: (theme.yaw || 0) / 360 }, gain: { value: theme.skyGain === undefined ? 1 : theme.skyGain }, hot: { value: theme.skyHot === undefined ? 5 : theme.skyHot }, time: U.gxTime, night: { value: theme.stars || 0 }, aurora: { value: theme.aurora || 0 }, moon: { value: theme.moon ? 1 : 0 }, tint: { value: new T.Color(theme.skyTint || 0xffffff) }, fogC: { value: f.color }, sunD: { value: sun.dir }, sunC: { value: sun.light.color }, fogP: { value: new T.Vector4(f.horizon === undefined ? 14 : f.horizon, f.haze === undefined ? 0.85 : f.haze, theme.moon ? 0 : 1, f.sun === undefined ? 0.5 : f.sun) } },
      vertexShader: 'varying vec3 vD; void main() { vD = position; vec4 p = projectionMatrix * vec4( mat3( viewMatrix ) * position, 1.0 ); gl_Position = p.xyww; gl_Position.z *= 0.99999; }',
      fragmentShader: SKY_FRAG, side: T.BackSide, depthWrite: false, fog: false, toneMapped: false, extensions: { derivatives: true }
    });
    dome = new T.Mesh(new T.SphereGeometry(10, 48, 32), mat); dome.name = 'ArenaGfx_Himmel'; dome.frustumCulled = false; dome.renderOrder = -1000;
    dome.userData.gxSkip = true; ctx.scene.add(dome);
  }

  function loadAssets() {
    const names = neededTextures(theme); const list = names.map(function (n) { return script('gfx/tex/' + n + '.js'); });
    if (theme.sky) list.push(script('gfx/sky/' + theme.sky + '.js'));
    const envName = theme.env || theme.sky; if (envName && envName !== theme.sky) list.push(script('gfx/sky/' + envName + '.js'));
    return Promise.all(list).then(function () {
      return Promise.all(names.map(function (n) { return Promise.all([image(store.tex[n].d), image(store.tex[n].n)]); }));
    }).then(function (imgs) {
      const S = Q.tex, N = names.length, A = new Uint8Array(S * S * 4 * N), B = new Uint8Array(S * S * 4 * N);
      const c = document.createElement('canvas'); c.width = c.height = S; const g = c.getContext('2d', { willReadFrequently: true });
      names.forEach(function (n, i) {
        layers[n] = i;
        g.drawImage(imgs[i][0], 0, 0, S, S); A.set(g.getImageData(0, 0, S, S).data, i * S * S * 4);
        g.drawImage(imgs[i][1], 0, 0, S, S); B.set(g.getImageData(0, 0, S, S).data, i * S * S * 4);
        store.tex[n].d = store.tex[n].n = null;
      });
      const mk = function (data, srgb) {
        const t = new T.DataArrayTexture(data, S, S, N); t.format = T.RGBAFormat; t.type = T.UnsignedByteType; if (srgb) t.encoding = T.sRGBEncoding;
        t.wrapS = t.wrapT = T.RepeatWrapping; t.minFilter = T.LinearMipmapLinearFilter; t.magFilter = T.LinearFilter; t.generateMipmaps = true; t.anisotropy = quality === 'low' ? 2 : 8; t.needsUpdate = true;
        t.onUpdate = function () { t.image.data = null; t.onUpdate = null; }; // Rohdaten nach dem Hochladen freigeben
        return t;
      };
      U.gxA.value = mk(A, true); U.gxN.value = mk(B, false);
      const jobs = [];
      if (envName) {
        const e = decodeSky(store.sky[envName], theme); const pm = new T.PMREMGenerator(ctx.renderer); ctx.scene.environment = pm.fromEquirectangular(e).texture; pm.dispose(); e.dispose();
      }
      if (theme.sky) jobs.push(image(store.sky[theme.sky].jpg)); else jobs.push(Promise.resolve(null));
      return Promise.all(jobs);
    }).then(function (r) {
      const d = theme.sky && store.sky[theme.sky]; const dir = sunDir(theme, d); sun.dir.copy(dir);
      buildSky(d, r[0]); if (theme.sky) store.sky[theme.sky].jpg = store.sky[theme.sky].env = null;
      ready = true; readyResolve(true); if (ctx.world) prepareNow();
    }).catch(function (e) { console.error('[ArenaGfx] Assets:', e); failed = true; ready = true; readyResolve(false); if (ctx.world) prepareNow(); });
  }

  // ---- Welt vorbereiten -----------------------------------------------------------
  const HIDE = /VolumetricFog|Bodennebel|_Himmel$|Himmelkuppel|Wolkendecke|Lichtvorhang/i;

  function prepare(world) { ctx.world = world; if (ready && !prepared) prepareNow(); }

  function prepareNow() {
    prepared = true; const scene = ctx.scene; scene.updateMatrixWorld(true); scene.fog = null; scene.background = null;
    if (failed) scene.background = new T.Color(theme.fog.color);
    if (window.ArenaDress && ArenaDress.props) ArenaDress.props(T, scene);
    const mats = new Map(); const hideMore = theme.hide;
    const dyn = new Set(); scene.traverse(function (o) { if (o.userData.gxDyn) o.traverse(function (c) { dyn.add(c); }); });
    scene.traverse(function (o) {
      if (!o.isMesh || o.userData.gxSkip || dyn.has(o)) return;
      const nm = o.name + ' ' + (o.parent ? o.parent.name : '') + ' ' + (o.material && o.material.name || '');
      if (HIDE.test(o.name) || HIDE.test(o.material.name || '') || /VolumetricFog|Bodennebel/i.test(nm) || (hideMore && hideMore.test(nm))) { o.visible = false; o.userData.gxHidden = true; return; }
      const list = Array.isArray(o.material) ? o.material : [o.material];
      list.forEach(function (m) {
        let e = mats.get(m); if (!e) { e = { area: 0, up: 0, names: '', n: 0 }; mats.set(m, e); }
        const a = area(o); e.up = (e.up * e.area + (o.geometry.userData.gxUp || 0) * a) / Math.max(1e-6, e.area + a); e.area += a; if (e.n++ < 4) e.names += ' ' + nm;
      });
    });
    const em = theme.emissive === undefined ? 1 : theme.emissive;
    mats.forEach(function (meta, m) {
      if (m.isMeshBasicMaterial && !m.map && !m.userData.gxE) { m.userData.gxE = 1; const h = hsl(m.color); if (h.l > 0.25 && meta.area < 400) m.color.multiplyScalar(1 + (em - 1) * 0.8); }
      if (!m.isMeshStandardMaterial || patched.has(m)) return;
      if (m.emissive && gxl(m.emissive) > 0.02 && m.emissiveIntensity > 0.3 && !(theme.dimGlow && meta.area > 200)) m.emissiveIntensity *= em; else if (meta.area > 200) m.emissiveIntensity *= 0.15;
      m.envMapIntensity = 1;
      const c = classify(m, meta, theme); const sp = { sat: c.sat !== undefined ? c.sat : theme.sat, grime: c.grime !== undefined ? c.grime : (theme.grime === undefined ? 0.6 : theme.grime), normal: c.normal, detail: c.detail };
      if (m.transparent && m.opacity < 0.9) c.none = true;
      if (!c.none) { sp.top = { name: c.top || c.side, real: c.real || 0, scale: c.scale }; sp.side = { name: c.side || c.top, real: c.sideReal !== undefined ? c.sideReal : (c.real || 0), scale: c.sideScale || c.scale }; sp.big = c.big && Q.tex > 512 && !STRUCT.test(sp.top.name); if (c.alt) sp.alt = { name: c.alt, real: c.altReal === undefined ? 0.6 : c.altReal }; }
      if (c.tint !== undefined) m.color.setHex(c.tint);
      if (c.rough !== undefined) m.roughness = c.rough; if (c.metal !== undefined) m.metalness = c.metal;
      patch(m, sp);
    });
    buildTop(); buildGlow();
    if (window.ArenaDress && !failed) { try { window.ArenaDress.build(api, theme, ctx.world); } catch (e) { console.error('[ArenaGfx] Kulisse:', e); } }
    watchMoving();
    setInterval(scanNew, 700);
  }
  function gxl(c) { return c.r * 0.21 + c.g * 0.72 + c.b * 0.07; }

  // Bewegte Teile (Karussell, Kisten…) auf Objektraum umstellen, sonst „schwimmt“ die Textur.
  function watchMoving() {
    const snap = [];
    ctx.scene.traverse(function (o) { if (o.isMesh && !o.isInstancedMesh && !o.userData.gxSkip && o.material && !Array.isArray(o.material) && o.material.userData.gx && o.material.userData.gxSpec.top) snap.push([o, o.matrixWorld.clone()]); });
    const clones = new Map();
    const check = function () {
      for (let i = snap.length - 1; i >= 0; i--) {
        const o = snap[i][0], a = o.matrixWorld.elements, b = snap[i][1].elements; let d = 0; for (let k = 0; k < 16; k++) d += Math.abs(a[k] - b[k]);
        if (d < 0.004) continue; snap.splice(i, 1); const m = o.material; if (!m.userData.gxSpec) continue;
        let c = clones.get(m);
        if (!c) { const s = m.userData.gxSpec, ud = m.userData; m.userData = {}; c = m.clone(); m.userData = ud; c.onBeforeCompile = function () {}; patched.delete(c); patch(c, Object.assign({}, s, { obj: true, big: false })); clones.set(m, c); }
        o.material = c;
      }
    };
    [600, 2500, 7000, 15000].forEach(function (t) { setTimeout(check, t); });
  }

  // Kopie eines Materials mit Textur im Objektraum (Trümmer, die sich drehen)
  function objClone(m) {
    const ud = m.userData; m.userData = {}; const c = m.clone(); m.userData = ud; const s = ud.gxSpec; if (!s || !m.isMeshStandardMaterial) return c;
    c.onBeforeCompile = function () {}; patched.delete(c); patch(c, Object.assign({}, s, { obj: true, big: false })); return c;
  }

  // Neu erzeugte Materialien (Bots, Mitspieler, Gegenstände): nur Licht/Nässe, keine Weltraum-Textur.
  function scanNew() {
    ctx.scene.traverse(function (o) {
      if (!o.isMesh || o.userData.gxSkip) return; const l = Array.isArray(o.material) ? o.material : [o.material];
      for (let i = 0; i < l.length; i++) { const m = l[i]; if (m && m.isMeshStandardMaterial && !patched.has(m)) { let q = o, hero = false; while (q && !hero) { hero = !!q.userData.gxDyn; q = q.parent; } adoptDynamic(m, hero); } }
    });
  }
  function adoptDynamic(m, hero) {
    if (!theme) return;
    m.envMapIntensity = 1.15; if (m.emissive && gxl(m.emissive) > 0.05) m.emissiveIntensity *= ( theme.charGlow === undefined ? 1.1 : theme.charGlow ) * ( hero ? 0.45 : 1 );
    const hard = hero && Q.ao && !m.transparent && m.roughness < 0.75 && !(m.emissive && gxl(m.emissive) > 0.05);
    patch(m, { dynamic: true, sat: 1, grime: 0, obj: !!hard, hero: hard ? 1 : 0 });
  }
  function patchTree(root, hero) { if (prepared) root.traverse(function (o) { if (o.isMesh) (Array.isArray(o.material) ? o.material : [o.material]).forEach(function (m) { if (m && m.isMeshStandardMaterial && !patched.has(m)) adoptDynamic(m, hero); }); }); }

  // Höhenkarte von oben: daraus folgt, wo Himmel zu sehen ist (Innenräume, unter Brücken) und wo Regen fällt.
  let bounds = null;
  function worldBounds() {
    const w = ctx.world || {}; const b = w.bounds; const r = w.radius || (ctx.radius) || 40;
    return b ? { x0: b.minX, x1: b.maxX, z0: b.minZ, z1: b.maxZ } : { x0: -r, x1: r, z0: -r, z1: r };
  }
  function buildTop() {
    const b = worldBounds(), p = 14; bounds = b; const x0 = b.x0 - p, z0 = b.z0 - p, w = b.x1 - b.x0 + 2 * p, h = b.z1 - b.z0 + 2 * p;
    const rt = new T.WebGLRenderTarget(1024, 1024, { type: T.HalfFloatType, format: T.RGBAFormat, minFilter: T.LinearFilter, magFilter: T.LinearFilter });
    const cam = new T.OrthographicCamera(-w / 2, w / 2, h / 2, -h / 2, 1, 300); cam.position.set(x0 + w / 2, 200, z0 + h / 2); cam.up.set(0, 0, -1); cam.lookAt(x0 + w / 2, 0, z0 + h / 2);
    const m = new T.ShaderMaterial({ side: T.DoubleSide, vertexShader: 'varying float y; void main() { vec4 p = vec4( position, 1. );\n#ifdef USE_INSTANCING\n p = instanceMatrix * p;\n#endif\n p = modelMatrix * p; y = p.y; gl_Position = projectionMatrix * viewMatrix * p; }', fragmentShader: 'varying float y; void main() { gl_FragColor = vec4( y, 0., 0., 1. ); }' });
    const hid = []; ctx.scene.traverse(function (o) { if ((o.isMesh || o.isPoints || o.isLine || o.isSprite) && o.visible) { const mm = Array.isArray(o.material) ? o.material[0] : o.material; if (o.userData.gxSkip || !o.isMesh || !mm || mm.transparent || !(mm.isMeshStandardMaterial || mm.isMeshBasicMaterial || mm.isMeshLambertMaterial) || mm.side === T.BackSide) { o.visible = false; hid.push(o); } } });
    const R = ctx.renderer, om = ctx.scene.overrideMaterial, oc = R.getClearColor(new T.Color()), oa = R.getClearAlpha(), sh = R.shadowMap.autoUpdate;
    ctx.scene.overrideMaterial = m; R.shadowMap.autoUpdate = false; R.setRenderTarget(rt); R.setClearColor(0x000000, 0); R.clear(); R.render(ctx.scene, cam); R.setRenderTarget(null);
    ctx.scene.overrideMaterial = om; R.setClearColor(oc, oa); R.shadowMap.autoUpdate = sh; hid.forEach(function (o) { o.visible = true; });
    // Kamera schaut nach unten, up = -z: Bild-v wächst Richtung -z
    api.topRT = rt; U.gxTop.value = rt.texture; U.gxTopR.value.set(x0, z0 + h, 1 / w, -1 / h); m.dispose();
  }

  // Streulicht-Karte: alle leuchtenden Teile der Karte werden als weiche Farbkleckse von oben eingezeichnet.
  const glowPts = [];
  function addGlow(x, y, z, color, radius, power) { glowPts.push([x, y, z, new T.Color(color), radius, power]); }
  function buildGlow() {
    const g0 = theme.glow === undefined ? 1 : theme.glow; if (!g0) return; const v = new T.Vector3(), s = new T.Vector3(), q = new T.Quaternion(), box = new T.Box3(); const seen = [];
    ctx.scene.traverse(function (o) {
      if (!o.isMesh || !o.visible || o.userData.gxSkip || Array.isArray(o.material)) return; const m = o.material; let c = null, p = 1;
      if (m.isMeshStandardMaterial && m.emissive && gxl(m.emissive) * m.emissiveIntensity > 0.25) { c = m.emissive; p = Math.min(2, m.emissiveIntensity * 0.4); }
      else if (m.isMeshBasicMaterial && !m.map && !m.transparent && gxl(m.color) > 0.25) c = m.color;
      if (!c) return; const a = area(o); if (a > 60 || a < 0.01) return;
      box.setFromObject(o); box.getCenter(v); box.getSize(s); if (Math.max(s.x, s.z) > 30) return; seen.push([v.x, v.y, v.z, c.clone(), 2.2 + Math.min(6, Math.sqrt(a) * 1.8), Math.min(1, 0.25 + Math.sqrt(a) * 0.35) * p]);
    });
    const n = 512, cv = document.createElement('canvas'); cv.width = cv.height = n; const g = cv.getContext('2d'); const r = U.gxTopR.value;
    g.fillStyle = '#000'; g.fillRect(0, 0, n, n); g.globalCompositeOperation = 'lighter'; const hs = new Float32Array(n * n), hw = new Float32Array(n * n);
    seen.concat(glowPts).slice(0, 1400).forEach(function (e) {
      const px = (e[0] - r.x) * r.z * n, py = (e[2] - r.y) * r.w * n, rx = e[4] * Math.abs(r.z) * n, ry = e[4] * Math.abs(r.w) * n; const mx = Math.max(e[3].r, e[3].g, e[3].b, 1e-3); const k = Math.min(1, 0.55 * e[5]);
      const cs = function (a) { return 'rgba(' + [e[3].r, e[3].g, e[3].b].map(function (z) { return Math.round(255 * Math.sqrt(z / mx)); }).join(',') + ',' + a.toFixed(3) + ')'; };
      g.save(); g.translate(px, py); g.scale(rx, ry); const gr = g.createRadialGradient(0, 0, 0, 0, 0, 1); gr.addColorStop(0, cs(k)); gr.addColorStop(0.35, cs(k * 0.45)); gr.addColorStop(0.7, cs(k * 0.12)); gr.addColorStop(1, cs(0)); g.fillStyle = gr; g.fillRect(-1, -1, 2, 2); g.restore();
      for (let y = Math.max(0, py - ry | 0); y < Math.min(n, py + ry); y++) for (let x = Math.max(0, px - rx | 0); x < Math.min(n, px + rx); x++) { const d = 1 - Math.hypot((x - px) / rx, (y - py) / ry); if (d > 0) { hs[y * n + x] += d * d * e[1]; hw[y * n + x] += d * d; } }
    });
    const im = g.getImageData(0, 0, n, n).data, out = new Uint8Array(im.length); for (let i = 0; i < n * n; i++) { out[i * 4] = im[i * 4]; out[i * 4 + 1] = im[i * 4 + 1]; out[i * 4 + 2] = im[i * 4 + 2]; out[i * 4 + 3] = hw[i] > 0 ? Math.max(0, Math.min(255, (hs[i] / hw[i] + 4) / 24 * 255)) : 40; }
    const t = new T.DataTexture(out, n, n); t.minFilter = t.magFilter = T.LinearFilter; t.needsUpdate = true; if (U.gxGlow.value !== blackTex) U.gxGlow.value.dispose(); U.gxGlow.value = t; U.gxGlowI.value = g0;
  }

  // ---- Nachbearbeitung --------------------------------------------------------------
  const VS = 'varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4( position.xy, 0.0, 1.0 ); }';
  const COMMON = [
    'precision highp float; varying vec2 vUv; uniform sampler2D tDepth; uniform mat4 iP, P; uniform vec2 res; uniform float time;',
    // Auf Pixelmitten einrasten: Halbauflösende Pässe lägen sonst genau zwischen zwei Tiefenpixeln (Streifen)
    'vec2 px( vec2 u ) { return ( floor( u * res + 0.01 ) + 0.5 ) / res; }',
    'float dRaw( vec2 u ) { return textureLod( tDepth, px( u ), 0.0 ).x; }',
    'vec3 vPos( vec2 u, float d ) { u = px( u ); vec4 p = iP * vec4( vec3( u, d ) * 2.0 - 1.0, 1.0 ); return p.xyz / p.w; }',
    'float ign( vec2 p ) { return fract( 52.9829189 * fract( dot( p, vec2( 0.06711056, 0.00583715 ) ) ) ); }',
    'vec3 nrm( vec2 u, vec3 p ) { vec2 e = 1.0 / res; vec3 l = p - vPos( u - vec2( e.x, 0 ), dRaw( u - vec2( e.x, 0 ) ) ), r = vPos( u + vec2( e.x, 0 ), dRaw( u + vec2( e.x, 0 ) ) ) - p, b = p - vPos( u - vec2( 0, e.y ), dRaw( u - vec2( 0, e.y ) ) ), t = vPos( u + vec2( 0, e.y ), dRaw( u + vec2( 0, e.y ) ) ) - p;',
    ' vec3 x = abs( l.z ) < abs( r.z ) ? l : r, y = abs( b.z ) < abs( t.z ) ? b : t; return normalize( cross( x, y ) ); }'
  ].join('\n');
  const FS_AO = COMMON + [
    'uniform float rad; void main() { float d = dRaw( vUv ); if ( d >= 0.99999 ) { gl_FragColor = vec4( 1.0 ); return; } vec3 p = vPos( vUv, d ), n = nrm( vUv, p );',
    ' float a = ign( gl_FragCoord.xy ) * 6.2832, o = 0.0, wsum = 0.0; float rs = rad * P[1][1] * 0.5 / -p.z; rs = clamp( rs, 0.004, 0.16 );',
    ' for ( int i = 0; i < 14; i++ ) { float f = ( float( i ) + 0.5 ) / 14.0; float an = a + float( i ) * 2.39996; vec2 u = vUv + vec2( cos( an ) * res.y / res.x, sin( an ) ) * rs * f; vec3 q = vPos( u, dRaw( u ) ) - p; float l = length( q ); o += max( 0.0, dot( n, q ) / ( l + 1e-4 ) - 0.12 ) * ( 1.0 - smoothstep( rad * 0.5, rad * 1.4, l ) ); }',
    ' gl_FragColor = vec4( clamp( 1.0 - o / 14.0 * 2.1, 0.0, 1.0 ), 0.0, 0.0, 1.0 ); }'
  ].join('\n');
  const FS_BLUR = COMMON + [
    'uniform sampler2D tex; uniform vec2 dir; void main() { float d0 = vPos( vUv, dRaw( vUv ) ).z; vec4 s = vec4( 0.0 ); float w = 0.0; for ( int i = -3; i <= 3; i++ ) { vec2 u = vUv + dir * float( i ); float z = vPos( u, dRaw( u ) ).z; float k = exp( -float( i * i ) * 0.13 ) * exp( -abs( z - d0 ) * 3.0 / max( 1.0, -d0 * 0.12 ) ); s += texture2D( tex, u ) * k; w += k; } gl_FragColor = s / max( w, 1e-4 ); }'
  ].join('\n');
  const FS_SSR = COMMON + [
    'uniform sampler2D tex; void main() { gl_FragColor = vec4( 0.0 ); float m = 1.0 - textureLod( tex, vUv, 0.0 ).a; float d = dRaw( vUv ); if ( m < 0.04 || d >= 0.99999 ) return;',
    ' vec3 p = vPos( vUv, d ), n = nrm( vUv, p ), v = normalize( p ); vec3 r = reflect( v, n ); if ( r.z > 0.35 ) return; float F = 0.07 + 0.93 * pow( 1.0 - max( dot( n, -v ), 0.0 ), 4.0 );',
    ' float j = ign( gl_FragCoord.xy ); float st = 0.22 + -p.z * 0.012; float t = st * ( 0.4 + j ) ; vec2 hu = vec2( -1.0 ); vec3 q; float pt = 0.0;',
    ' for ( int i = 0; i < 34; i++ ) { q = p + r * t; vec4 c = P * vec4( q, 1.0 ); vec2 u = c.xy / c.w * 0.5 + 0.5; if ( u.x < 0.0 || u.y < 0.0 || u.x > 1.0 || u.y > 1.0 || c.w < 0.0 ) break; float z = vPos( u, dRaw( u ) ).z; float df = z - q.z; if ( df > 0.02 && df < st * 1.8 + 0.35 ) { float a = pt, b = t; for ( int k = 0; k < 5; k++ ) { float mm = ( a + b ) * 0.5; q = p + r * mm; c = P * vec4( q, 1.0 ); u = c.xy / c.w * 0.5 + 0.5; if ( vPos( u, dRaw( u ) ).z > q.z ) b = mm; else a = mm; } hu = u; break; } pt = t; t += st; st *= 1.13; }',
    ' if ( hu.x < 0.0 ) return; if ( dRaw( hu ) >= 0.99999 ) return; vec2 e = smoothstep( vec2( 0.0 ), vec2( 0.08 ), hu ) * smoothstep( vec2( 0.0 ), vec2( 0.08 ), 1.0 - hu ); vec3 c = min( textureLod( tex, hu, 0.0 ).rgb, vec3( 12.0 ) ); float k = m * F * e.x * e.y * smoothstep( 0.35, 0.0, r.z ); gl_FragColor = vec4( c * k, k ); }'
  ].join('\n');
  const FS_VOL = COMMON + [
    'uniform sampler2D sh; uniform mat4 shM, iV; uniform vec3 sunV, camP; uniform float gain, maxD; const vec4 UP = vec4( 1.0 / 16777216.0 , 1.0 / 65536.0, 1.0 / 256.0, 1.0 ) * ( 255.0 / 256.0 );',
    'uniform sampler2D tex; void main() { float d = dRaw( vUv ); vec3 p = vPos( vUv, d ); float L = min( length( p ), maxD ); vec3 v = normalize( p ); vec3 w = mat3( iV ) * v; float j = ign( gl_FragCoord.xy + fract( time ) * 61.0 ); float s = 0.0;',
    ' for ( int i = 0; i < 20; i++ ) { float t = L * ( float( i ) + j ) / 20.0; vec3 q = camP + w * t; vec4 c = shM * vec4( q, 1.0 ); vec3 k = c.xyz / c.w; float lit = 1.0; if ( k.x > 0.0 && k.x < 1.0 && k.y > 0.0 && k.y < 1.0 && k.z < 1.0 ) lit = step( k.z - 0.002, dot( textureLod( sh, k.xy, 0.0 ), UP ) ); s += lit * exp( -max( q.y, 0.0 ) * 0.055 ); }',
    ' float g = 0.72; float mu = dot( v, sunV ); float ph = ( 1.0 - g * g ) / pow( 1.0 + g * g - 2.0 * g * mu, 1.5 ) * 0.16 + 0.10; gl_FragColor = vec4( vec3( s / 20.0 * L * 0.011 * ph * gain ), 1.0 ); }'
  ].join('\n');
  const FS_COMB = COMMON + [
    'uniform sampler2D tex, tAO, tSSR, tVol; uniform vec3 fogC, sunC, sunV, camP; uniform vec4 fogP; uniform vec4 on; uniform mat4 iV; void main() { vec4 s = texture2D( tex, vUv ); vec3 c = s.rgb; float d = dRaw( vUv ); vec3 p = vPos( vUv, d ); float L = length( p );',
    ' if ( on.x > 0.0 ) { float a = mix( 1.0, texture2D( tAO, vUv ).r, on.x ); float l = dot( c, vec3( .333 ) ); a = mix( a, 1.0, smoothstep( 1.2, 5.0, l ) ); c *= a; }',
    ' if ( on.y > 0.0 ) { vec4 r = texture2D( tSSR, vUv ); c = c * ( 1.0 - r.a ) + r.rgb; }',
    ' if ( d < 0.99999 ) { vec3 w = mat3( iV ) * ( p / L ); float k = fogP.y; float hf = exp( -max( camP.y, 0.0 ) * k ); float fy = w.y * L * k; float f = fogP.x * L * hf * ( abs( fy ) > 1e-3 ? ( 1.0 - exp( -fy ) ) / fy : 1.0 ); f = ( 1.0 - exp( -max( f, 0.0 ) ) ) * fogP.z; vec3 fc = mix( fogC, sunC * dot( fogC, vec3( .333 ) ) * 1.0, pow( max( dot( p / L, sunV ), 0.0 ), 9.0 ) * fogP.w ); c = mix( c, fc, f ); }',
    ' if ( on.z > 0.0 ) c += sunC * texture2D( tVol, vUv ).r; gl_FragColor = vec4( max( c, 0.0 ), 1.0 ); }'
  ].join('\n');
  const FS_DOWN = 'precision highp float; varying vec2 vUv; uniform sampler2D tex; uniform vec2 px; uniform float first; vec3 S( vec2 o ) { vec3 c = min( texture2D( tex, vUv + o * px ).rgb, vec3( 40.0 ) ); if ( first > 0.0 ) { float l = max( c.r, max( c.g, c.b ) ); c *= max( 0.0, l - first ) / max( l, 1e-4 ); c /= 1.0 + l * 0.06; } return c; } void main() { vec3 c = S( vec2( 0 ) ) * .125 + ( S( vec2( -1, -1 ) ) + S( vec2( 1, -1 ) ) + S( vec2( -1, 1 ) ) + S( vec2( 1, 1 ) ) ) * .125 + ( S( vec2( -2, 0 ) ) + S( vec2( 2, 0 ) ) + S( vec2( 0, -2 ) ) + S( vec2( 0, 2 ) ) ) * .0625 + ( S( vec2( -2, -2 ) ) + S( vec2( 2, -2 ) ) + S( vec2( -2, 2 ) ) + S( vec2( 2, 2 ) ) ) * .03125; gl_FragColor = vec4( c, 1.0 ); }';
  const FS_UP = 'precision highp float; varying vec2 vUv; uniform sampler2D tex, add; uniform vec2 px; uniform float k; void main() { vec3 c = texture2D( tex, vUv ).rgb * 4.0; c += ( texture2D( tex, vUv + vec2( px.x, 0 ) ).rgb + texture2D( tex, vUv - vec2( px.x, 0 ) ).rgb + texture2D( tex, vUv + vec2( 0, px.y ) ).rgb + texture2D( tex, vUv - vec2( 0, px.y ) ).rgb ) * 2.0; c += texture2D( tex, vUv + px ).rgb + texture2D( tex, vUv - px ).rgb + texture2D( tex, vUv + vec2( px.x, -px.y ) ).rgb + texture2D( tex, vUv + vec2( -px.x, px.y ) ).rgb; gl_FragColor = vec4( c / 16.0 * k + texture2D( add, vUv ).rgb, 1.0 ); }';
  const FS_FINAL = [
    'precision highp float; varying vec2 vUv; uniform sampler2D tex, tBloom; uniform vec2 res; uniform float time, expo, bloom, sat, con, vig, grain, ca, sharp, hurt, flash; uniform vec3 shadowT, highT; ',
    'vec3 aces( vec3 v ) { v = mat3( .59719, .076, .0284, .35458, .90834, .13383, .04823, .01566, .83777 ) * v; vec3 a = v * ( v + .0245786 ) - .000090537; vec3 b = v * ( .983729 * v + .432951 ) + .238081; v = a / b; return clamp( mat3( 1.60475, -.10208, -.00327, -.53108, 1.10813, -.07276, -.07367, -.00605, 1.07602 ) * v, 0., 1. ); }',
    'vec3 S( vec2 u ) { return texture2D( tex, u ).rgb; }',
    'void main() { vec2 q = vUv - .5; float r2 = dot( q, q ); vec2 o = q * r2 * ca; vec3 c = vec3( S( vUv + o ).r, S( vUv ).g, S( vUv - o ).b ); vec2 e = 1. / res;',
    ' vec3 n1 = S( vUv + vec2( e.x, 0 ) ), n2 = S( vUv - vec2( e.x, 0 ) ), n3 = S( vUv + vec2( 0, e.y ) ), n4 = S( vUv - vec2( 0, e.y ) ); vec3 mn = min( c, min( min( n1, n2 ), min( n3, n4 ) ) ), mx = max( c, max( max( n1, n2 ), max( n3, n4 ) ) ); c = clamp( c + ( c - ( n1 + n2 + n3 + n4 ) * .25 ) * sharp, mn * .8, mx * 1.15 );',
    ' c += texture2D( tBloom, vUv ).rgb * bloom; c *= expo * ( 1. + flash ); c = aces( c );',
    ' float l = dot( c, vec3( .2126, .7152, .0722 ) ); c = mix( vec3( l ), c, sat ); c = mix( c * mix( vec3( 1. ), shadowT, ( 1. - l ) * ( 1. - l ) ), c * highT, smoothstep( .25, .9, l ) ); c = clamp( c, 0., 1. );',
    ' c = mix( c, c * c * ( 3. - 2. * c ), con ); c *= 1. - vig * smoothstep( .12, .62, r2 * 1.35 ); c = mix( c, vec3( dot( c, vec3( .3 ) ) ) * vec3( 1.3, .25, .2 ), hurt * smoothstep( .05, .5, r2 ) );',
    ' c = mix( c * 12.92, 1.055 * pow( max( c, vec3( .0031308 ) ), vec3( 1. / 2.4 ) ) - .055, step( .0031308, c ) ); float g = fract( sin( dot( gl_FragCoord.xy + fract( time ) * 917., vec2( 12.9898, 78.233 ) ) ) * 43758.5453 ) - .5; c += g * grain * ( 1. - l * .6 ); gl_FragColor = vec4( c, 1. ); }'
  ].join('\n');

  const post = { hurt: 0, flash: 0 };
  let quad, qScene, qCam, M = {}, RT = {}, W = 0, H = 0, scale = 1;
  function mat(fs, u) { return new T.ShaderMaterial({ vertexShader: VS, fragmentShader: fs, uniforms: u, depthTest: false, depthWrite: false, toneMapped: false }); }
  function initPost() {
    qScene = new T.Scene(); qCam = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1); quad = new T.Mesh(new T.PlaneGeometry(2, 2), null); quad.frustumCulled = false; qScene.add(quad);
    const c = { tDepth: { value: null }, iP: { value: new T.Matrix4() }, P: { value: new T.Matrix4() }, res: { value: new T.Vector2() }, time: U.gxTime };
    const w = function (o) { return Object.assign({}, c, o); };
    M.common = c; const f = theme.fog; const sunV = { value: new T.Vector3() }, camP = { value: new T.Vector3() }, iV = { value: new T.Matrix4() }, sunC = { value: new T.Color() };
    M.shared = { sunV: sunV, camP: camP, iV: iV, sunC: sunC };
    M.ao = mat(FS_AO, w({ rad: { value: theme.aoRadius || 1.1 } })); M.blur = mat(FS_BLUR, w({ tex: { value: null }, dir: { value: new T.Vector2() } }));
    M.ssr = mat(FS_SSR, w({ tex: { value: null } }));
    M.vol = mat(FS_VOL, w({ tex: { value: null }, sh: { value: null }, shM: { value: new T.Matrix4() }, iV: iV, sunV: sunV, camP: camP, gain: { value: theme.shafts === undefined ? 1 : theme.shafts }, maxD: { value: 60 } }));
    M.comb = mat(FS_COMB, w({ tex: { value: null }, tAO: { value: null }, tSSR: { value: null }, tVol: { value: null }, fogC: { value: f.color }, sunC: sunC, sunV: sunV, camP: camP, iV: iV, fogP: { value: new T.Vector4(f.density, f.falloff === undefined ? 0.06 : f.falloff, f.max === undefined ? 0.96 : f.max, f.sun === undefined ? 0.5 : f.sun) }, on: { value: new T.Vector4(Q.ao ? (theme.ao === undefined ? 0.9 : theme.ao) : 0, Q.ssr ? 1 : 0, 0, 0) } }));
    M.down = mat(FS_DOWN, { tex: { value: null }, px: { value: new T.Vector2() }, first: { value: 0 } }); M.up = mat(FS_UP, { tex: { value: null }, add: { value: null }, px: { value: new T.Vector2() }, k: { value: 1 } });
    const g = theme.grade || {};
    M.fin = mat(FS_FINAL, { tex: { value: null }, tBloom: { value: null }, res: { value: new T.Vector2() }, time: U.gxTime, expo: { value: theme.exposure || 1 }, bloom: { value: theme.bloom === undefined ? 0.35 : theme.bloom }, sat: { value: g.sat === undefined ? 1.05 : g.sat }, con: { value: g.con === undefined ? 0.25 : g.con }, vig: { value: g.vig === undefined ? 0.45 : g.vig }, grain: { value: Q.grain * 0.022 }, ca: { value: Q.grain * 0.012 }, sharp: { value: 0.35 }, hurt: { value: 0 }, flash: { value: 0 }, shadowT: { value: new T.Color(g.shadow || 0xffffff) }, highT: { value: new T.Color(g.high || 0xffffff) } });
  }
  function target(w, h, o) { return new T.WebGLRenderTarget(Math.max(1, w), Math.max(1, h), Object.assign({ type: T.HalfFloatType, format: T.RGBAFormat, minFilter: T.LinearFilter, magFilter: T.LinearFilter, depthBuffer: false, stencilBuffer: false }, o || {})); }
  function size() {
    const R = ctx.renderer, pr = Math.min(devicePixelRatio || 1, Q.dpr) * scale; const w = Math.max(320, Math.round(innerWidth * pr)), h = Math.max(200, Math.round(innerHeight * pr)); if (w === W && h === H) return; W = w; H = h;
    if (R.getPixelRatio() !== pr) { R.setPixelRatio(pr); R.setSize(innerWidth, innerHeight); }
    Object.keys(RT).forEach(function (k) { if (Array.isArray(RT[k])) RT[k].forEach(function (x) { x.dispose(); }); else { if (RT[k].depthTexture) RT[k].depthTexture.dispose(); RT[k].dispose(); } }); RT = {};
    const dt = new T.DepthTexture(w, h, T.UnsignedIntType); RT.main = target(w, h, { depthBuffer: true, depthTexture: dt, samples: Q.msaa }); RT.comb = target(w, h);
    const w2 = w >> 1, h2 = h >> 1; if (Q.ao) { RT.ao = target(w2, h2, { type: T.UnsignedByteType }); RT.ao2 = target(w2, h2, { type: T.UnsignedByteType }); }
    if (Q.ssr) { RT.ssr = target(w2, h2); RT.ssr2 = target(w2, h2); } if (Q.vol) { RT.vol = target(w2, h2); RT.vol2 = target(w2, h2); }
    RT.dn = []; RT.up = []; let a = w2, b = h2; for (let i = 0; i < Q.bloom; i++) { RT.dn.push(target(a, b)); if (i < Q.bloom - 1) RT.up.push(target(a, b)); a >>= 1; b >>= 1; }
  }
  function pass(m, rt) { quad.material = m; ctx.renderer.setRenderTarget(rt || null); ctx.renderer.render(qScene, qCam); }
  function blurPair(a, b, w, h, s) { const u = M.blur.uniforms; u.tex.value = a.texture; u.dir.value.set(s / w, 0); pass(M.blur, b); u.tex.value = b.texture; u.dir.value.set(0, s / h); pass(M.blur, a); }

  // Sonnenschatten folgt der Kamera (texelgenau eingerastet) -> überall scharf
  const _c = new T.Vector3(), _q = new T.Matrix4(), _i = new T.Matrix4(), _z = new T.Vector3();
  function followSun() {
    const L = sun.light, cam = ctx.camera, e = Q.extent; cam.getWorldDirection(_z); _c.copy(cam.position).addScaledVector(_z.setY(0).normalize(), e * 0.5); _c.y = 0;
    _q.lookAt(sun.dir, _z.set(0, 0, 0), T.Object3D.DEFAULT_UP); _i.copy(_q).invert(); _c.applyMatrix4(_i); const s = 2 * e / Q.shadow; _c.x = Math.round(_c.x / s) * s; _c.y = Math.round(_c.y / s) * s; _c.applyMatrix4(_q);
    L.target.position.copy(_c); L.position.copy(_c).addScaledVector(sun.dir, 90); L.updateMatrixWorld(); L.target.updateMatrixWorld();
  }

  let last = performance.now(), slow = 0, fast = 0, ema = 16;
  function adapt(now) {
    const d = now - last; last = now; if (d > 250 || d <= 0) return; ema += (d - ema) * 0.06;
    if (ema > 26) { slow++; fast = 0; } else if (ema < 14) { fast++; slow = 0; } else { slow = fast = 0; }
    if (slow > 45 && scale > 0.55) { scale = Math.max(0.55, scale - 0.12); slow = 0; } else if (fast > 400 && scale < 1) { scale = Math.min(1, scale + 0.08); fast = 0; }
  }

  function render() {
    const R = ctx.renderer, scene = ctx.scene, cam = ctx.camera, now = performance.now(); if (!ctx.noAdapt) adapt(now); size();
    const dt = Math.min(0.1, (now - (ctx.t || now)) / 1000); ctx.t = now; U.gxTime.value = (now / 1000) % 3600;
    for (let i = 0; i < updaters.length; i++) updaters[i](dt, U.gxTime.value);
    followSun(); cam.updateMatrixWorld();
    const c = M.common, s = M.shared, sm = sun.light.shadow; c.iP.value.copy(cam.projectionMatrixInverse); c.P.value.copy(cam.projectionMatrix); c.tDepth.value = RT.main.depthTexture; c.res.value.set(W, H);
    s.iV.value.copy(cam.matrixWorld); s.camP.value.copy(cam.position); s.sunV.value.copy(sun.dir).transformDirection(cam.matrixWorldInverse); s.sunC.value.copy(sun.light.color).multiplyScalar(Math.min(4, sun.light.intensity * 0.35));
    if (api.wantTop && !failed) { api.wantTop = false; buildTop(); }
    R.setRenderTarget(RT.main); R.render(scene, cam); const src = RT.main.texture;
    if (Q.ao) { pass(M.ao, RT.ao); blurPair(RT.ao, RT.ao2, W >> 1, H >> 1, 1); M.comb.uniforms.tAO.value = RT.ao.texture; }
    if (Q.ssr) { M.ssr.uniforms.tex.value = src; pass(M.ssr, RT.ssr); blurPair(RT.ssr, RT.ssr2, W >> 1, H >> 1, 0.8); M.comb.uniforms.tSSR.value = RT.ssr.texture; }
    const v = Q.vol && theme.shafts !== 0 && sm.map; if (v) { const u = M.vol.uniforms; u.sh.value = sm.map.texture; u.shM.value.copy(sm.matrix); pass(M.vol, RT.vol); blurPair(RT.vol, RT.vol2, W >> 1, H >> 1, 1.4); M.comb.uniforms.tVol.value = RT.vol.texture; } M.comb.uniforms.on.value.z = v ? 1 : 0;
    M.comb.uniforms.tex.value = src; pass(M.comb, RT.comb);
    let inp = RT.comb; const D = M.down.uniforms; RT.dn.forEach(function (t, i) { D.tex.value = inp.texture; D.px.value.set(1 / inp.width, 1 / inp.height); D.first.value = i ? 0 : (theme.bloomCut || 0.9) / (theme.exposure || 1); pass(M.down, t); inp = t; });
    const K = M.up.uniforms; for (let i = RT.up.length - 1; i >= 0; i--) { K.tex.value = inp.texture; K.add.value = RT.dn[i].texture; K.px.value.set(1 / inp.width, 1 / inp.height); pass(M.up, RT.up[i]); inp = RT.up[i]; }
    const F = M.fin.uniforms; F.tex.value = RT.comb.texture; F.tBloom.value = inp.texture; F.res.value.set(W, H); post.flash *= Math.exp(-dt * 14); post.hurt *= Math.exp(-dt * 2.6); F.hurt.value = post.hurt; F.flash.value = post.flash; pass(M.fin, null);
  }

  // ---- Einstieg ------------------------------------------------------------------------
  function init(o) {
    ctx = o; ctx.mapRe = new RegExp((o.map || 'arena') + '(\\d\\d_(Welt|Gebaeude|Deko))?', 'gi'); theme = (window.ArenaThemes && (window.ArenaThemes[o.map] || window.ArenaThemes.standard)) || {}; theme.fog = theme.fog || { color: 0x889099, density: 0.004 };
    const fogBase = new T.Color(theme.fog.color).multiplyScalar(theme.fog.gain === undefined ? 1 : theme.fog.gain); theme.fog.color = fogBase;
    const R = o.renderer; R.toneMapping = T.NoToneMapping; R.shadowMap.enabled = true; R.shadowMap.type = T.PCFSoftShadowMap; R.info.autoReset = true;
    U.gxNoise.value = makeNoise(); U.gxWet.value.set(theme.damp || 0, theme.puddles || 0, theme.rain || 0, 0); U.gxSkyMin.value = theme.indoor === undefined ? 0.42 : theme.indoor; U.gxSnow.value = theme.snow || 0; U.gxFill.value.set(theme.fill || 0xc8d8ff).multiplyScalar(theme.fillI === undefined ? 0.45 / (theme.exposure || 1) : theme.fillI);
    const L = o.sun; sun = { light: L, dir: new T.Vector3(0.5, 0.7, 0.4).normalize() }; L.color.set(theme.sunColor || 0xffffff); L.intensity = theme.sun === undefined ? 3 : theme.sun; if (o.hemi) o.hemi.intensity = theme.hemi || 0.0; if (o.fill) o.fill.intensity = 0;
    const S = L.shadow; S.mapSize.set(Q.shadow, Q.shadow); S.camera.left = S.camera.bottom = -Q.extent; S.camera.right = S.camera.top = Q.extent; S.camera.near = 1; S.camera.far = 220; S.camera.updateProjectionMatrix(); S.bias = -0.0004; S.normalBias = 0.035; S.radius = 1.4; if (!L.target.parent) o.scene.add(L.target);
    o.camera.near = 0.12; o.camera.far = 1400; o.camera.updateProjectionMatrix();
    if (window.GCAtmos) { // altes Randlicht und Nebelkarten ablösen
      const A = window.GCAtmos; A.applyRimToScene = function () { return 0; }; A.autoAttach = function () {}; A.patchRim = function (m) { return m; }; A.attach = function () { return { fog: null, detach: function () {} }; };
    }
    initPost(); loadAssets();
    return api;
  }

  const api = window.ArenaGfx = {
    supported: !!(window.WebGL2RenderingContext) && !/[?&]gfx=0/.test(location.search),
    init: init, prepare: prepare, render: render, patchTree: patchTree, whenReady: readyPromise,
    get ready() { return ready && prepared; }, get loaded() { return ready; }, get quality() { return quality; }, Q: Q, U: U, post: post,
    get ctx() { return ctx; }, get theme() { return theme; }, get sun() { return sun; }, get dome() { return dome; }, get M() { return M; }, get RT() { return RT; },
    onUpdate: function (f) { updaters.push(f); }, addGlow: addGlow, rebuildGlow: buildGlow, worldBounds: worldBounds, wantTop: false,
    get scale() { return scale; }, layerInfo: layerInfo, patch: patch, objClone: objClone, store: store, rebuildTop: buildTop
  };
})();
