/* ARENA · Kulisse (window.ArenaDress): alles, was um das Spielfeld herum lebt.
   Skyline mit Fenstern, Hologramm-Werbung, Luftverkehr, Neonkanten, Suchscheinwerfer ·
   Rauchsäulen, Feuer, Artillerieblitze, Ruinen, Berge, Dünen, Meer · Regen, Schnee, Staub, Glut.
   Nur Optik: keine Kollision, keine zusätzlichen Lichter; Bewegung läuft im Vertex-Shader. */
(function () {
  'use strict';
  const T = window.THREE;
  let A, U, theme, B, cx, cz, hw, hd, D;
  const col = function (h) { return new T.Color(h); };
  function rng(s) { return function () { s = (s * 16807) % 2147483647; return (s & 0xfffff) / 0x100000; }; }
  function add(o, order) { o.userData.gxSkip = true; o.frustumCulled = false; if (order !== undefined) o.renderOrder = order; A.ctx.scene.add(o); return o; }
  function sh(o) { return new T.ShaderMaterial(Object.assign({ fog: false, toneMapped: false }, o)); }
  // Punkt außerhalb der Kartengrenze, Abstand d
  function ring(a, d) { const c = Math.cos(a), s = Math.sin(a); const k = Math.min((hw + d) / Math.max(1e-4, Math.abs(c)), (hd + d) / Math.max(1e-4, Math.abs(s))); const r = Math.min(k, Math.hypot(hw + d, hd + d) * 0.96); return [cx + c * r, cz + s * r]; }

  // ---- Stadt ---------------------------------------------------------------
  const BV = ['attribute vec4 aD; varying vec3 vP, vN, vS; varying vec4 vD; varying vec3 vW;',
    'void main() { vec4 w = instanceMatrix * vec4( position, 1.0 ); vS = vec3( length( instanceMatrix[0].xyz ), length( instanceMatrix[1].xyz ), length( instanceMatrix[2].xyz ) ); vP = position; vN = normalize( mat3( instanceMatrix ) * normal ); vD = aD; vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; gl_Position.z -= 0.0; vN = normal; }'].join('\n');
  const BF = ['varying vec3 vP, vN, vS; varying vec4 vD; varying vec3 vW; uniform vec3 base, n0, n1, n2, sunC, amb; uniform float time, lit, ruin;',
    'float h( vec2 p ) { return fract( sin( dot( p, vec2( 127.1, 311.7 ) ) ) * 43758.5453 ); }',
    'void main() { bool top = abs( vN.y ) > 0.5; vec2 u = abs( vN.x ) > 0.5 ? vec2( vP.z * vS.z, ( vP.y + 0.5 ) * vS.y ) : vec2( vP.x * vS.x, ( vP.y + 0.5 ) * vS.y ); float face = dot( vN, vec3( 1.3, 0.0, 2.7 ) );',
    ' float shade = 0.55 + 0.25 * vN.x + 0.2 * vN.z; vec3 c = base * ( amb + sunC * max( 0.0, shade ) * 0.25 );',
    ' if ( !top ) { vec2 cs = mix( vec2( 1.9, 2.4 ), vec2( 1.15, 2.1 ), step( 0.5, fract( vD.x * 7.0 ) ) ); vec2 g = u / cs; vec2 id = floor( g ), f = fract( g ); vec2 fw = fwidth( g ); float blur = smoothstep( 0.35, 1.1, max( fw.x, fw.y ) );',
    '  vec2 e = smoothstep( vec2( 0.16 ) - fw, vec2( 0.16 ) + fw, f ) * smoothstep( vec2( 0.16 ) - fw, vec2( 0.16 ) + fw, 1.0 - f ); float win = mix( e.x * e.y, 0.46, blur );',
    '  float r = h( id + vD.x * 91.0 + face * 13.0 ), row = h( vec2( id.y, vD.x * 37.0 + face ) ); float on = step( 0.8 - 0.45 * step( 0.86, row ), r ); on = mix( on, 0.24, blur ); vec2 iu = ( f - 0.5 ) / 0.34; float inside = mix( ( 0.55 + 0.45 * iu.y ) * ( 0.7 + 0.3 * step( 0.12, abs( iu.x ) ) ) * ( 0.75 + 0.25 * h( id + floor( f * 6.0 ) ) ), 0.6, blur ); vec3 wc = mix( vec3( 1.0, 0.72, 0.42 ), vec3( 0.55, 0.8, 1.0 ), step( 0.55, h( id.yx + vD.x * 5.0 ) ) ); wc = mix( wc, mix( n0, n1, step( 0.5, fract( r * 17.0 ) ) ), 0.22 );',
    '  float br = ( 0.2 + 1.1 * h( id * 1.7 + 4.0 ) ) * inside; c += base * ( n0 + n2 ) * 0.10 * ( 1.0 - vP.y ); if ( ruin < 0.5 ) c += wc * win * on * br * lit; else { c *= 1.0 - 0.75 * win * step( 0.25, r ); }',
    '  c *= 0.75 + 0.25 * smoothstep( 0.0, 0.08 + fw.y, f.y );',
    '  if ( ruin < 0.5 ) { float ed = min( ( 0.5 - abs( abs( vN.x ) > 0.5 ? vP.z : vP.x ) ) * ( abs( vN.x ) > 0.5 ? vS.z : vS.x ), 9.0 ); float s = step( 0.72, vD.y ); vec3 nc = vD.z < 0.34 ? n0 : vD.z < 0.67 ? n1 : n2; c += nc * s * smoothstep( 0.35 + fwidth( ed ), 0.12, ed ) * 3.2; float by = abs( fract( u.y / ( 14.0 + 20.0 * vD.w ) + vD.x ) - 0.5 ) * ( 14.0 + 20.0 * vD.w ); c += nc * step( 0.8, vD.w ) * smoothstep( 0.4 + fwidth( u.y ), 0.1, by ) * 2.2; }',
    ' } else if ( ruin < 0.5 ) { vec2 q = abs( vP.xz ) * vS.xz; float ed = min( vS.x * 0.5 - q.x, vS.z * 0.5 - q.y ); c += n1 * smoothstep( 0.5, 0.1, ed ) * step( 0.6, vD.y ) * 1.5; }',
    ' gl_FragColor = vec4( c, 1.0 ); }'].join('\n');
  function towers(o) {
    const R = rng(o.seed * 7919 + 13), L = []; const N = o.neon.map(col); const m = new T.Matrix4();
    const put = function (x, z, w, h, d, y, a) { m.compose(new T.Vector3(x, y + h / 2, z), new T.Quaternion().setFromAxisAngle(new T.Vector3(0, 1, 0), a), new T.Vector3(w, h, d)); L.push([m.clone(), R(), R(), R(), R()]); };
    const y0 = o.floating ? -30 : -1; const rows = o.ruin ? [[14, 34, 8, 22], [60, 40, 12, 30]] : o.far ? [[90, 44, 24, 70], [190, 46, 40, 120]] : [[22, 26, 16, 42], [62, 34, 30, 80], [130, 44, 50, 130], [240, 40, 70, 190]];
    rows.forEach(function (r) { for (let i = 0; i < r[1]; i++) { const a = (i + R() * 0.7) / r[1] * Math.PI * 2; const p = ring(a, r[0] * (0.85 + R() * 0.5)); const w = 9 + R() * 13, d = 9 + R() * 13, h = r[2] + R() * R() * r[3]; const an = o.ruin ? (R() - 0.5) * 0.3 : Math.round(R()) * 0.0; put(p[0], p[1], w, h, d, y0, an); if (R() > 0.45) put(p[0] + (R() - 0.5) * 3, p[1] + (R() - 0.5) * 3, w * (0.45 + R() * 0.3), h * (o.ruin ? 0.25 * R() : 0.25 + R() * 0.3), d * (0.45 + R() * 0.3), y0 + h, an); if (!o.ruin && R() > 0.6) put(p[0], p[1], 0.7, 8 + R() * 16, 0.7, y0 + h, 0); } });
    const g = new T.BoxGeometry(1, 1, 1), a = new Float32Array(L.length * 4); L.forEach(function (e, i) { a.set(e.slice(1), i * 4); }); g.setAttribute('aD', new T.InstancedBufferAttribute(a, 4));
    const amb = col(theme.fog.color).clone().multiplyScalar(0.8).addScalar(0.03);
    const mt = sh({ uniforms: { base: { value: col(o.ruin ? (o.color || 0x6a6258) : 0x1a1d26) }, n0: { value: N[0] || col(0) }, n1: { value: N[1] || col(0) }, n2: { value: N[2] || col(0) }, sunC: { value: A.sun.light.color.clone().multiplyScalar(A.sun.light.intensity) }, amb: { value: amb }, time: U.gxTime, lit: { value: o.lit || 1.5 }, ruin: { value: o.ruin ? 1 : 0 } }, vertexShader: BV, fragmentShader: BF, extensions: { derivatives: true } });
    const im = new T.InstancedMesh(g, mt, L.length); L.forEach(function (e, i) { im.setMatrixAt(i, e[0]); }); add(im); return L;
  }

  // Werbetafeln: 8 Motive in einem Atlas
  function adAtlas(N) {
    const c = document.createElement('canvas'); c.width = 2048; c.height = 1024; const g = c.getContext('2d'); const hex = N.map(function (n) { return '#' + ('000000' + n.toString(16)).slice(-6); });
    const T1 = [['TRITON', 'DEEP SYSTEMS'], ['KOI', 'NOODLE BAR 24H'], ['VOID//', 'NO SIGNAL NO FEAR'], ['WESPE', 'KARABINER MK IV'], ['HELIX', 'BODY WORKS'], ['LANGEDER', 'BREATHE. AIM. HOLD.'], ['NULL', 'ENERGY DRINK'], ['ORBIT 9', 'ONE WAY TICKETS']];
    for (let i = 0; i < 8; i++) {
      const x = (i % 4) * 512, y = (i >> 2) * 512, a = hex[i % 3], b = hex[(i + 1) % 3]; g.save(); g.translate(x, y); g.beginPath(); g.rect(0, 0, 512, 512); g.clip();
      const gr = g.createLinearGradient(0, 0, 0, 512); gr.addColorStop(0, '#05070d'); gr.addColorStop(1, a); g.fillStyle = gr; g.globalAlpha = 0.55; g.fillRect(0, 0, 512, 512); g.globalAlpha = 1; g.strokeStyle = b; g.lineWidth = 10; g.strokeRect(14, 14, 484, 484); g.lineWidth = 8; g.strokeStyle = a;
      g.beginPath(); if (i % 4 === 0) { for (let k = 0; k < 5; k++) { g.moveTo(256 + 40 + k * 26, 190); g.arc(256, 190, 40 + k * 26, 0, 7); } } else if (i % 4 === 1) { for (let k = 0; k < 9; k++) { g.moveTo(60, 90 + k * 24); g.bezierCurveTo(180, 20 + k * 24, 330, 170 + k * 24, 452, 90 + k * 24); } } else if (i % 4 === 2) { for (let k = 0; k < 7; k++) { g.rect(256 - 20 - k * 22, 190 - 14 - k * 16, 40 + k * 44, 28 + k * 32); } } else { for (let k = 0; k < 12; k++) { const t = k / 12 * 6.283; g.moveTo(256 + Math.cos(t) * 34, 190 + Math.sin(t) * 34); g.lineTo(256 + Math.cos(t + 0.35) * 145, 190 + Math.sin(t + 0.35) * 145); } } g.stroke();
      g.textAlign = 'center'; g.fillStyle = '#fff'; g.shadowColor = b; g.shadowBlur = 30; let fs = 118; g.font = '900 ' + fs + 'px "Arial Black",Impact,sans-serif'; while (g.measureText(T1[i][0]).width > 440) { fs -= 6; g.font = '900 ' + fs + 'px "Arial Black",Impact,sans-serif'; } g.fillText(T1[i][0], 256, 410); g.font = '700 34px Arial,sans-serif'; g.fillStyle = b; g.shadowBlur = 12; g.fillText(T1[i][1], 256, 464); g.restore();
    }
    const t = new T.CanvasTexture(c); t.encoding = T.sRGBEncoding; t.anisotropy = 8; return t;
  }
  function ads(o) {
    const R = rng(o.seed * 104729 + 5); const tex = adAtlas(o.neon); const n = o.far ? 8 : 16; const g = new T.PlaneGeometry(1, 1); const a = new Float32Array(n * 2); const m = new T.Matrix4();
    const mt = sh({ uniforms: { map: { value: tex }, time: U.gxTime }, side: T.DoubleSide, transparent: true, depthWrite: false, blending: T.AdditiveBlending,
      vertexShader: 'attribute vec2 aI; varying vec2 vU; varying vec2 vI; void main() { vU = uv; vI = aI; gl_Position = projectionMatrix * viewMatrix * instanceMatrix * vec4( position, 1. ); }',
      fragmentShader: 'uniform sampler2D map; uniform float time; varying vec2 vU, vI; float h( float x ) { return fract( sin( x * 91.7 ) * 4373.5 ); } void main() { float gl = step( .965, h( floor( time * 9. ) + vI.y * 7. ) ); vec2 u = vU; u.x += gl * ( h( floor( u.y * 22. ) + time ) - .5 ) * .12; u = clamp( u, .005, .995 ); float i = mod( vI.x + floor( time / ( 9. + 5. * vI.y ) ), 8. ); vec2 a = ( vec2( mod( i, 4. ), 1. - floor( i / 4. ) ) + u ) / vec2( 4., 2. ); vec3 c = texture2D( map, a ).rgb; float sl = .78 + .22 * sin( vU.y * 420. + time * 6. ); float sweep = exp( -pow( fract( vU.y - time * .13 + vI.y ) - .5, 2. ) * 90. ) * .35; gl_FragColor = vec4( ( c * 2.6 + c * sweep * 3. ) * sl * ( .85 + .15 * h( floor( time * 24. ) + vI.y ) ), .9 ); }' });
    const im = new T.InstancedMesh(g, mt, n); const q = new T.Quaternion(), e = new T.Euler();
    for (let i = 0; i < n; i++) { const an = (i + 0.3 + R() * 0.4) / n * 6.2832, p = ring(an, (o.far ? 50 : 12) + R() * 10); const s = (o.far ? 16 : 8) + R() * 8, y = 11 + R() * 16 + s * 0.4; e.set(0, Math.atan2(cx - p[0], cz - p[1]) + (R() - 0.5) * 0.5, 0); q.setFromEuler(e); m.compose(new T.Vector3(p[0], y, p[1]), q, new T.Vector3(s * (R() > 0.5 ? 1 : 1.5), s, 1)); im.setMatrixAt(i, m); a[i * 2] = i; a[i * 2 + 1] = R();
      const pb = ring(an, -5); A.addGlow(pb[0], 3, pb[1], o.neon[i % 3], 13, 0.55); }
    g.setAttribute('aI', new T.InstancedBufferAttribute(a, 2)); add(im, 5);
  }
  function traffic(o) {
    const R = rng(o.seed + 99), n = 170, g = new T.PlaneGeometry(1, 1), a = new Float32Array(n * 4), b = new Float32Array(n * 4); const im = new T.InstancedMesh(g, sh({ uniforms: { time: U.gxTime, c: { value: new T.Vector2(cx, cz) } }, transparent: true, depthWrite: false, blending: T.AdditiveBlending, side: T.DoubleSide,
      vertexShader: 'attribute vec4 aA, aB; uniform float time; uniform vec2 c; varying vec2 vU; varying vec3 vC; void main() { float L = 760.; float t = mod( aA.x + time * aA.y, L ) - L * .5; vec3 d = vec3( cos( aA.z ), 0., sin( aA.z ) ); vec3 s = vec3( -d.z, 0., d.x ); vec3 p = vec3( c.x, 0., c.y ) + d * t + s * aB.x + vec3( 0., aB.y + sin( t * .02 + aA.x ) * 2., 0. ); vec3 v = normalize( cameraPosition - p ); vec3 up = normalize( cross( d, v ) ); float w = .16 + distance( cameraPosition, p ) * .0022; p += d * position.x * ( 3.4 + aA.y * .16 ) + up * position.y * w * 2.; vU = uv; vC = aB.w > 0. ? vec3( 1., .92, .8 ) : vec3( 1., .08, .05 ); vC *= smoothstep( L * .5, L * .4, abs( t ) ); gl_Position = projectionMatrix * viewMatrix * vec4( p, 1. ); }',
      fragmentShader: 'varying vec2 vU; varying vec3 vC; void main() { float a = smoothstep( 0., .9, vU.x ) * pow( 1. - abs( vU.y * 2. - 1. ), 2. ); gl_FragColor = vec4( vC * 5. * a, a ); }' }), n);
    for (let i = 0; i < n; i++) { const lane = i % 6, dir = lane % 2 ? 1 : -1; a.set([R() * 760, dir * (22 + R() * 16), (lane % 3) * 1.05 + 0.4, 0], i * 4); b.set([(lane - 2.5) * 34 + (lane < 3 ? -1 : 1) * (D * 0.55) + R() * 4, 30 + lane * 9 + R() * 4, 0, dir], i * 4); }
    g.setAttribute('aA', new T.InstancedBufferAttribute(a, 4)); g.setAttribute('aB', new T.InstancedBufferAttribute(b, 4)); add(im, 6);
  }
  // Leuchtröhren auf den Randmauern: Höhe kommt aus der Höhenkarte
  function neonEdges(o) {
    const hm = heights(); if (!hm) return; const list = []; const seg = 7; const side = function (ax, fixed, from, to) { for (let t = from + 3; t < to - 3; t += seg + 2) { let mx = -9, mn = 99, off = 0; [-1.6, -0.8, 0, 0.8, 1.6].forEach(function (k) { let lo = 99, hi = -9; for (let s = 0.5; s < seg; s += 1) { const y = ax ? hm(t + s, fixed + k) : hm(fixed + k, t + s); lo = Math.min(lo, y); hi = Math.max(hi, y); } if (hi - lo < 0.4 && lo > mx) { mx = lo; mn = hi; off = k; } }); if (mx > 1.6 && mx < 14) list.push([ax ? t + seg / 2 : fixed + off, mx + 0.09, ax ? fixed + off : t + seg / 2, ax]); } };
    side(1, B.z0, B.x0, B.x1); side(1, B.z1, B.x0, B.x1); side(0, B.x0, B.z0, B.z1); side(0, B.x1, B.z0, B.z1); if (!list.length) return;
    const g = new T.CylinderGeometry(0.05, 0.05, seg, 6); g.rotateZ(Math.PI / 2); const m = new T.InstancedMesh(g, new T.MeshBasicMaterial({ color: 0xffffff }), list.length); const M4 = new T.Matrix4(), q = new T.Quaternion();
    list.forEach(function (e, i) { q.setFromAxisAngle(new T.Vector3(0, 1, 0), e[3] ? 0 : Math.PI / 2); M4.compose(new T.Vector3(e[0], e[1], e[2]), q, new T.Vector3(1, 1, 1)); m.setMatrixAt(i, M4); const c = o.neon[(i / 3 | 0) % o.neon.length]; m.setColorAt(i, col(c).multiplyScalar(5)); A.addGlow(e[0], e[1] - 1, e[2], c, 6.5, 0.8); }); add(m);
  }
  let hcache = null;
  function heights() {
    if (hcache) return hcache; try { const R = A.ctx.renderer, rt = A.topRT, n = 1024; const buf = new Uint16Array(n * n * 4); R.readRenderTargetPixels(rt, 0, 0, n, n, buf); const r = U.gxTopR.value; const f = T.DataUtils.fromHalfFloat; let any = 0; for (let i = 0; i < buf.length; i += 4096) any |= buf[i]; if (!any) return null; hcache = function (x, z) { const i = Math.floor((x - r.x) * r.z * n), j = Math.floor((z - r.y) * r.w * n); if (i < 0 || j < 0 || i >= n || j >= n) return 0; return f(buf[(j * n + i) * 4]); }; } catch (e) { return null; } return hcache;
  }
  function beams(o) {
    const n = 7, g = new T.CylinderGeometry(5, 0.35, 120, 20, 1, true); g.translate(0, 60, 0); const a = new Float32Array(n * 4); const im = new T.InstancedMesh(g, sh({ uniforms: { time: U.gxTime, c: { value: col(0xcfe0ff) } }, transparent: true, depthWrite: false, blending: T.AdditiveBlending, side: T.DoubleSide,
      vertexShader: 'attribute vec4 aA; uniform float time; varying float vH; varying vec3 vN, vV; void main() { float t = time * aA.w + aA.z; float tx = .42 * sin( t ), tz = .42 * cos( t * .77 ); vec3 p = position, nn = normal; mat3 X = mat3( 1., 0., 0., 0., cos( tx ), sin( tx ), 0., -sin( tx ), cos( tx ) ); mat3 Z = mat3( cos( tz ), sin( tz ), 0., -sin( tz ), cos( tz ), 0., 0., 0., 1. ); p = X * Z * p; nn = X * Z * nn; p += vec3( aA.x, 0., aA.y ); vH = position.y / 120.; vN = nn; vV = cameraPosition - p; gl_Position = projectionMatrix * viewMatrix * vec4( p, 1. ); }',
      fragmentShader: 'uniform vec3 c; varying float vH; varying vec3 vN, vV; void main() { float f = pow( abs( dot( normalize( vN ), normalize( vV ) ) ), 2.5 ); float a = f * pow( 1. - vH, 1.6 ) * .28; gl_FragColor = vec4( c * a, a ); }' }), n);
    for (let i = 0; i < n; i++) { const p = ring(i / n * 6.28 + 0.4, 20); a.set([p[0], p[1], i * 2.1, 0.12 + i * 0.02], i * 4); } g.setAttribute('aA', new T.InstancedBufferAttribute(a, 4)); add(im, 7);
  }

  // ---- Rauch, Feuer, Blitze -----------------------------------------------------
  function puffTex() {
    const n = 128, c = document.createElement('canvas'); c.width = c.height = n; const g = c.getContext('2d'); const R = rng(77); g.clearRect(0, 0, n, n);
    for (let i = 0; i < 70; i++) { const a = R() * 6.28, r = Math.pow(R(), 0.7) * 36, x = 64 + Math.cos(a) * r, y = 64 + Math.sin(a) * r, s = 8 + R() * 18; const gr = g.createRadialGradient(x - s * 0.2, y - s * 0.3, 0, x, y, s); const l = 120 + R() * 135 | 0; gr.addColorStop(0, 'rgba(' + l + ',' + l + ',' + l + ',.34)'); gr.addColorStop(1, 'rgba(' + l + ',' + l + ',' + l + ',0)'); g.fillStyle = gr; g.beginPath(); g.arc(x, y, s, 0, 7); g.fill(); }
    const t = new T.CanvasTexture(c); return t;
  }
  let _puff; function puff() { return _puff || (_puff = puffTex()); }
  function smoke(o) {
    const R = rng(31), cols = o.fire ? 5 : 3, per = 26, n = cols * per, g = new T.PlaneGeometry(1, 1), a = new Float32Array(n * 4), b = new Float32Array(n * 4);
    for (let i = 0; i < cols; i++) { const p = ring((i + 0.2 + R() * 0.5) / cols * 6.28, 18 + R() * 70), s = 0.8 + R() * 1.1; for (let j = 0; j < per; j++) { a.set([p[0], p[1], j / per, s], (i * per + j) * 4); b.set([R(), R(), R(), i], (i * per + j) * 4); } if (o.fire && i < 4) fire(p[0], p[1], 2 + s * 1.6); }
    g.setAttribute('aA', new T.InstancedBufferAttribute(a, 4)); g.setAttribute('aB', new T.InstancedBufferAttribute(b, 4));
    const mt = sh({ uniforms: { map: { value: puff() }, time: U.gxTime, c: { value: col(o.smoke) }, lc: { value: A.sun.light.color.clone().multiplyScalar(0.10 * A.sun.light.intensity) }, fire: { value: o.fire ? 1 : 0 } }, transparent: true, depthWrite: false,
      vertexShader: 'attribute vec4 aA, aB; uniform float time; varying vec2 vU; varying float vA, vT; void main() { float t = fract( aA.z + time * .028 ); vec3 p = vec3( aA.x, 0., aA.y ); p.y = t * 62. * aA.w; float w = t * t * 34.; p.x += w + ( aB.x - .5 ) * ( 2. + t * 14. ); p.z += w * .35 + ( aB.y - .5 ) * ( 2. + t * 14. ); float s = ( 5. + t * 26. ) * aA.w; float r = aB.z * 6.28 + time * .06 * ( aB.x - .5 ); vec2 q = mat2( cos( r ), sin( r ), -sin( r ), cos( r ) ) * position.xy * s; vec4 v = viewMatrix * vec4( p, 1. ); v.xy += q; vU = uv; vT = t; vA = smoothstep( 0., .06, t ) * smoothstep( 1., .45, t ); gl_Position = projectionMatrix * v; }',
      fragmentShader: 'uniform sampler2D map; uniform vec3 c, lc; uniform float fire; varying vec2 vU; varying float vA, vT; void main() { vec4 m = texture2D( map, vU ); vec3 k = c * ( .5 + m.r ) + lc * m.r * m.r * .5; k += vec3( 3., .8, .15 ) * fire * smoothstep( .12, 0., vT ) * m.r; gl_FragColor = vec4( k, m.a * vA * .8 ); }' });
    add(new T.InstancedMesh(g, mt, n), 3); const im = A.ctx.scene.children[A.ctx.scene.children.length - 1]; const I = new T.Matrix4(); for (let i = 0; i < n; i++) im.setMatrixAt(i, I);
  }
  function fire(x, z, s) {
    const g = new T.PlaneGeometry(1, 1); g.translate(0, 0.5, 0); const m = new T.Mesh(g, sh({ uniforms: { time: U.gxTime, seed: { value: x } }, transparent: true, depthWrite: false, blending: T.AdditiveBlending, side: T.DoubleSide,
      vertexShader: 'varying vec2 vU; uniform float seed; void main() { vU = uv; vec4 w = modelMatrix * vec4( 0., 0., 0., 1. ); vec3 r = normalize( cross( vec3( 0., 1., 0. ), cameraPosition - w.xyz ) ); float s = length( modelMatrix[0].xyz ); w.xyz += r * position.x * s * 1.3 + vec3( 0., 1., 0. ) * position.y * s * 1.7; gl_Position = projectionMatrix * viewMatrix * w; }',
      fragmentShader: 'uniform float time, seed; varying vec2 vU; float h( vec2 p ) { return fract( sin( dot( p, vec2( 12.9, 78.2 ) ) ) * 43758.5 ); } float n( vec2 p ) { vec2 i = floor( p ), f = fract( p ); f = f*f*(3.-2.*f); return mix( mix( h( i ), h( i + vec2( 1, 0 ) ), f.x ), mix( h( i + vec2( 0, 1 ) ), h( i + vec2( 1, 1 ) ), f.x ), f.y ); } void main() { vec2 u = vU; float t = time * 1.9 + seed; float k = n( u * vec2( 5., 3. ) - vec2( 0., t ) ) * .6 + n( u * vec2( 11., 6. ) - vec2( 0., t * 1.7 ) ) * .4; float sh = 1. - smoothstep( .0, .5, abs( u.x - .5 + ( k - .5 ) * .35 * u.y ) / ( 1.02 - u.y * .85 ) ); float f = sh * smoothstep( u.y * .95, u.y * .95 + .35, k + .22 ) * smoothstep( 0., .06, u.y ); gl_FragColor = vec4( mix( vec3( 2., .32, .04 ), vec3( 6., 3.2, .9 ), f * f ) * f, f ); }' }));
    m.position.set(x, 0, z); m.scale.setScalar(s * 2.4); add(m, 4); A.addGlow(x, 1.5, z, 0xff7a2a, 14, 1);
  }
  function flashes() {
    const g = new T.PlaneGeometry(1, 1), m = new T.Mesh(g, sh({ uniforms: { k: { value: 0 }, c: { value: col(0xffb070) } }, transparent: true, depthWrite: false, blending: T.AdditiveBlending, vertexShader: 'varying vec2 vU; void main() { vU = uv * 2. - 1.; vec4 v = viewMatrix * vec4( modelMatrix[3].xyz, 1. ); v.xy += position.xy * vec2( 170., 90. ); gl_Position = projectionMatrix * v; }', fragmentShader: 'uniform float k; uniform vec3 c; varying vec2 vU; void main() { float a = pow( max( 0., 1. - length( vU ) ), 2.2 ); gl_FragColor = vec4( c * a * k, a * k ); }' }));
    add(m, 2); let next = 3, v = 0, dbl = 0; A.onUpdate(function (dt) { next -= dt; v *= Math.exp(-dt * 9); if (next < 0) { if (dbl-- > 0) next = 0.12 + Math.random() * 0.2; else { dbl = Math.random() * 3 | 0; next = 4 + Math.random() * 9; const p = ring(Math.random() * 6.28, 210); m.position.set(p[0], 6, p[1]); } v = 1.2 + Math.random() * 1.2; } m.material.uniforms.k.value = v; m.visible = v > 0.01; });
  }

  // ---- Gelände am Horizont ---------------------------------------------------------
  function terrainRing(o) {
    const seg = 220, rows = 14, pos = [], idx = []; const R0 = Math.hypot(hw, hd) + (o.gap || 24), R1 = R0 + (o.depth || 330); const n2 = function (x, y) { const s = function (i, j) { return Math.abs(Math.sin(i * 127.1 + j * 311.7) * 43758.5453) % 1; }; const i = Math.floor(x), j = Math.floor(y); let f = x - i, g = y - j; f = f * f * (3 - 2 * f); g = g * g * (3 - 2 * g); return (s(i, j) * (1 - f) + s(i + 1, j) * f) * (1 - g) + (s(i, j + 1) * (1 - f) + s(i + 1, j + 1) * f) * g; };
    const fb = function (x, y) { let v = 0, a = 0.5; for (let k = 0; k < 5; k++) { const q = n2(x, y); v += a * (o.ridge ? 1 - Math.abs(q * 2 - 1) : q); x = x * 2.03 + 17; y = y * 2.03 + 9; a *= 0.5; } return v; };
    for (let j = 0; j <= rows; j++) { const t = j / rows, r = R0 + (R1 - R0) * t * t; for (let i = 0; i < seg; i++) { const a = i / seg * 6.2832, x = Math.cos(a) * r, z = Math.sin(a) * r; const e = Math.pow(Math.min(1, t * 1.5), 1.25); pos.push(cx + x, (o.y || -0.6) + e * o.h * Math.pow(fb(x * o.f + 40, z * o.f + 40), 1.6) * (o.ridge ? 1.5 : 1.7), cz + z); if (j < rows) { const k = j * seg + i, w = j * seg + (i + 1) % seg; idx.push(k, w, k + seg, w, w + seg, k + seg); } } }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals();
    const l0 = A.layerInfo(o.tex) || A.layerInfo(theme.floor), mt = new T.MeshStandardMaterial({ color: o.color, roughness: 1, side: T.DoubleSide }); A.patch(mt, { top: { name: o.tex, real: 0.15, scale: 5 }, side: { name: o.tex, real: 0.15, scale: 5 }, sat: 0.8, grime: 0.7 }); if (!l0) return; add(new T.Mesh(g, mt));
  }

  // Bewaldete Nachbarinseln am Horizont
  function isles() {
    const R = rng(11); [[0.5, 300, 90, 46], [1.35, 460, 150, 80], [2.3, 260, 60, 30], [3.3, 520, 190, 105], [4.4, 330, 80, 40], [5.4, 430, 130, 62]].forEach(function (d) {
      const n = 64, m = 20, pos = [], idx = [], ox = R() * 90, oz = R() * 90, el = 0.5 + R() * 0.4;
      for (let j = 0; j <= m; j++) for (let i = 0; i < n; i++) { const a = i / n * 6.2832, r = j / m, edge = 1 + 0.22 * Math.sin(a * 2 + ox) + 0.14 * Math.sin(a * 5 + oz) + 0.06 * Math.sin(a * 11), x = Math.cos(a) * r * edge, z = Math.sin(a) * r * edge * el;
        const k = Math.pow(Math.max(0, 1 - r), 0.85), h = k * (0.62 + 0.3 * Math.sin(x * 5 + ox) * Math.cos(z * 6 + oz) + 0.13 * Math.sin(x * 13 + oz) * Math.sin(z * 15 + ox) + 0.05 * Math.sin(x * 37 + z * 29)); pos.push(x * d[2], h * d[3] - 1.5 * r, z * d[2]); if (j < m) { const q = j * n + i, w = j * n + (i + 1) % n; idx.push(q, w, q + n, w, w + n, q + n); } }
      const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals();
      const mt = new T.MeshStandardMaterial({ color: 0x4d6238, roughness: 1, side: T.DoubleSide }); A.patch(mt, { top: { name: 'forest', real: 0, scale: 9 }, side: { name: 'rock', real: 0.1, scale: 9 }, sat: 0.9, grime: 0.6 });
      const o = new T.Mesh(g, mt); o.position.set(cx + Math.cos(d[0]) * d[1], 0, cz + Math.sin(d[0]) * d[1]); o.rotation.y = d[0] * 3; add(o);
    });
  }

  // ---- Wasser ------------------------------------------------------------------------
  function water(y, old) {
    if (old) { old.visible = false; } const g = new T.CircleGeometry(700, 96); g.rotateX(-Math.PI / 2);
    const m = new T.Mesh(g, sh({ uniforms: Object.assign({ sky: { value: A.dome ? A.dome.material.uniforms.map.value : null }, deep: { value: col(0x03222e) }, shal: { value: col(0x2aa79a) }, sunD: { value: A.sun.dir }, sunC: { value: A.sun.light.color.clone().multiplyScalar(A.sun.light.intensity) }, Y: { value: y } }, { gxTop: U.gxTop, gxTopR: U.gxTopR, time: U.gxTime, gxNoise: U.gxNoise }), transparent: true, depthWrite: true,
      vertexShader: 'varying vec3 vW; void main() { vec4 w = modelMatrix * vec4( position, 1. ); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }',
      fragmentShader: ['varying vec3 vW; uniform sampler2D sky, gxTop, gxNoise; uniform vec4 gxTopR; uniform float time, Y; uniform vec3 deep, shal, sunD, sunC;',
        'vec2 wv( vec2 p, float t ) { vec2 s = vec2( 0. ); float a = .5; vec2 d = vec2( .8, .6 ); for ( int i = 0; i < 5; i++ ) { float f = .35 * pow( 1.9, float( i ) ); s += d * cos( dot( p, d ) * f + t * ( .9 + float( i ) * .35 ) ) * a * .22; d = vec2( d.y * .94 - d.x * .34, -d.x * .94 - d.y * .34 ); a *= .8; } return s; }',
        'void main() { vec3 V = cameraPosition - vW; float D = length( V ); V /= D; vec2 p = vW.xz; float fade = exp( -D * .012 ); vec2 s = wv( p, time ) * mix( .35, 1., fade ); vec2 nn = texture2D( gxNoise, p * .11 + time * .018 ).rg + texture2D( gxNoise, p * .27 - time * .024 ).ba - 1.; s += nn * .32 * mix( .25, 1., fade ); vec3 N = normalize( vec3( -s.x, 2.4, -s.y ) );',
        ' vec2 u = ( p - gxTopR.xy ) * gxTopR.zw; float dep = 6.; if ( u.x > 0. && u.y > 0. && u.x < 1. && u.y < 1. ) { vec4 gt = texture2D( gxTop, u ); dep = gt.a < .5 ? 6. : clamp( Y - gt.r, -1., 6. ); vec2 e = min( u, 1. - u ); dep = mix( 6., dep, smoothstep( 0., .05, min( e.x, e.y ) ) ); }',
        ' float F = .02 + .98 * pow( 1. - max( dot( N, V ), 0. ), 5. ); vec3 r = reflect( -V, N ); r.y = abs( r.y ); vec2 su = vec2( fract( atan( r.z, r.x ) / 6.2831853 + .5 ), 1. - acos( clamp( r.y, 0., 1. ) ) / 3.14159265 / .5498 ); vec3 rc = textureLod( sky, su, 2. ).rgb * 1.1;',
        ' float k = 1. - exp( -max( dep, 0. ) * .75 ); vec3 b = mix( shal, deep, k ) * ( .25 + sunC * .05 ); float ca = pow( max( 0., 1. - abs( texture2D( gxNoise, p * .16 + time * .012 ).r - texture2D( gxNoise, p * .17 - time * .014 ).g ) * 3.2 ), 5. ); b += shal * ca * ( 1. - k ) * .55 * fade;',
        ' vec3 c = mix( b, rc, F ); vec3 H = normalize( V + sunD ); c += sunC * pow( max( dot( N, H ), 0. ), 420. ) * 5. * F * 8.;',
        ' float fo = texture2D( gxNoise, p * .33 + s ).r * .6 + texture2D( gxNoise, p * .9 - time * .02 ).g * .4; float w = .5 + .5 * sin( dep * 7. - time * 1.4 + fo * 3. ); float foam = smoothstep( .55, .0, dep ) * smoothstep( .42, .62, fo + w * .18 ) + smoothstep( .16, .0, dep ) * .6; c = mix( c, vec3( .85, .9, .92 ) * ( .35 + sunC * .07 ), clamp( foam, 0., .9 ) );',
        ' float a = mix( .35, .97, clamp( k * 1.25 + F, 0., 1. ) ); a = max( a, foam ); a *= smoothstep( -.02, .05, dep ); gl_FragColor = vec4( c, a ); }'].join('\n') }));
    m.position.set(cx, y, cz); add(m, -5); return m;
  }

  // ---- Wetter und Schwebeteilchen --------------------------------------------------------
  function particles(kind, amount) {
    const K = { rain: { n: 5200, box: [34, 20, 34] }, snow: { n: 5000, box: [40, 18, 40] }, dust: { n: 1300, box: [36, 9, 36] }, ember: { n: 700, box: [44, 14, 44] } }[kind];
    const n = Math.round(K.n * amount * A.Q.weather), g = new T.PlaneGeometry(1, 1), a = new Float32Array(n * 4); const R = rng(5 + n); for (let i = 0; i < n * 4; i++) a[i] = R();
    g.setAttribute('aA', new T.InstancedBufferAttribute(a, 4)); const ig = new T.InstancedBufferGeometry(); ig.index = g.index; ig.attributes = g.attributes; ig.instanceCount = n;
    const mode = { rain: 0, snow: 1, dust: 2, ember: 3 }[kind]; const lc = kind === 'rain' ? col(theme.fog.color).clone().multiplyScalar(2.2).addScalar(0.10) : kind === 'dust' ? A.sun.light.color.clone().multiplyScalar(0.55) : kind === 'snow' ? col(0xffffff).multiplyScalar(0.75) : col(0xff6a1a).multiplyScalar(6);
    const m = new T.Mesh(ig, sh({ uniforms: { time: U.gxTime, bx: { value: new T.Vector3().fromArray(K.box) }, c: { value: lc }, gxTop: U.gxTop, gxTopR: U.gxTopR }, transparent: true, depthWrite: false, blending: kind === 'snow' ? T.NormalBlending : T.AdditiveBlending, side: T.DoubleSide,
      vertexShader: 'attribute vec4 aA; uniform float time; uniform vec3 bx; uniform sampler2D gxTop; uniform vec4 gxTopR; varying vec2 vU; varying float vA; void main() { float M = ' + mode + '.; vec3 v = M < .5 ? vec3( 1.2, -17. - aA.w * 5., .6 ) : M < 1.5 ? vec3( 1.3, -1.5 - aA.w, .6 ) : M < 2.5 ? vec3( .9, .05, .4 ) : vec3( .7, .9 + aA.w * 1.4, .3 ); vec3 p = aA.xyz * bx + v * time; if ( M > .5 ) p += vec3( sin( time * ( .6 + aA.w ) + aA.x * 40. ), sin( time * .7 + aA.y * 30. ) * .4, cos( time * ( .5 + aA.w ) + aA.z * 40. ) ) * ( M > 2.5 ? .9 : .45 ); vec3 o = cameraPosition - bx * vec3( .5, .42, .5 ); p = mod( p - o, bx ) + o;' +
        ' vA = 1.; vec2 u = ( p.xz - gxTopR.xy ) * gxTopR.zw; if ( u.x > 0. && u.y > 0. && u.x < 1. && u.y < 1. ) { float h = textureLod( gxTop, u, 0. ).r; if ( M < 1.5 && p.y < h ) vA = 0.; if ( M < .5 && p.y < h ) vA = 0.; } vec3 q = abs( p - cameraPosition ) / ( bx * .5 ); vA *= smoothstep( 1., .75, max( q.x, q.z ) ); vU = uv; float d = distance( p, cameraPosition ); vA *= smoothstep( .6, 2., d );' +
        ' if ( M < .5 ) { vec3 dv = normalize( v ), s = normalize( cross( dv, cameraPosition - p ) ); p += dv * position.y * ( .55 + aA.w * .4 ) + s * position.x * ( .010 + d * .0006 ); gl_Position = projectionMatrix * viewMatrix * vec4( p, 1. ); } else { vec4 w = viewMatrix * vec4( p, 1. ); float s = M < 1.5 ? .03 + aA.w * .03 : M < 2.5 ? .012 + aA.w * .02 : .02 + aA.w * .03; if ( M > 2.5 ) vA *= .5 + .5 * sin( time * 9. * aA.w + aA.x * 90. ); w.xy += position.xy * ( s + d * .0009 ); gl_Position = projectionMatrix * w; } }',
      fragmentShader: 'uniform vec3 c; varying vec2 vU; varying float vA; void main() { if ( vA < .01 ) discard; vec2 q = vU * 2. - 1.; float a = ' + (mode === 0 ? '( 1. - q.x * q.x ) * ( 1. - q.y * q.y ) * .32' : 'pow( max( 0., 1. - dot( q, q ) ), 1.5 )' + (mode === 2 ? ' * .22' : ' * .9')) + '; gl_FragColor = vec4( c * ( ' + (mode === 1 ? '1.' : 'a') + ' ) * vA, a * vA ); }' }));
    add(m, 8);
  }
  function cloudSea(c) {
    const g = new T.CircleGeometry(900, 64); g.rotateX(-Math.PI / 2); const m = new T.Mesh(g, sh({ uniforms: { time: U.gxTime, n: U.gxNoise, c: { value: col(c) }, s: { value: A.sun.light.color.clone() }, d: { value: A.sun.dir } }, vertexShader: 'varying vec3 vW; void main() { vW = position; gl_Position = projectionMatrix * modelViewMatrix * vec4( position, 1. ); }', fragmentShader: 'uniform sampler2D n; uniform float time; uniform vec3 c, s, d; varying vec3 vW; float f( vec2 p ) { return texture2D( n, p * .0021 + time * .0006 ).r * .6 + texture2D( n, p * .0083 - time * .0009 ).g * .28 + texture2D( n, p * .031 ).b * .12; } void main() { vec2 p = vW.xz; float h = f( p ), k = f( p + d.xz * 14. ); float l = clamp( .5 + ( h - k ) * 3.2, 0., 1.4 ); gl_FragColor = vec4( mix( c * .28, c * .55 + s * .55, l * smoothstep( .2, .75, h ) ), 1. ); }' }));
    m.position.set(cx, -22, cz); add(m, -900);
  }
  function fireworks() {
    const n = 420, sets = 3, g = new T.PlaneGeometry(1, 1), a = new Float32Array(n * sets * 4), R = rng(9); for (let i = 0; i < n * sets; i++) { const z = R() * 2 - 1, t = R() * 6.283, r = Math.sqrt(1 - z * z); a.set([r * Math.cos(t), z, r * Math.sin(t), (i / n | 0) + R() * 0.5], i * 4); }
    const ig = new T.InstancedBufferGeometry(); ig.index = g.index; ig.setAttribute('position', g.attributes.position); ig.setAttribute('uv', g.attributes.uv); ig.setAttribute('aA', new T.InstancedBufferAttribute(a, 4)); ig.instanceCount = n * sets;
    add(new T.Mesh(ig, sh({ uniforms: { time: U.gxTime, c: { value: new T.Vector4(cx, cz, hw, hd) } }, transparent: true, depthWrite: false, blending: T.AdditiveBlending, vertexShader: 'attribute vec4 aA; uniform float time; uniform vec4 c; varying vec2 vU; varying vec3 vC; float h( float x ) { return fract( sin( x * 12.9898 ) * 43758.5453 ); } void main() { float s = floor( aA.w ); float P = 4.2 + s * 1.7; float k = floor( time / P + s * .37 ); float t = fract( time / P + s * .37 ) * P; float a = h( k + s * 7. ) * 6.283; vec3 o = vec3( c.x + cos( a ) * ( c.z + 60. ), 48. + 22. * h( k * 3. + s ), c.y + sin( a ) * ( c.w + 60. ) ); float e = 1. - exp( -t * 2.2 ); vec3 p = o + aA.xyz * e * ( 19. + 5. * fract( aA.w * 9. ) ) - vec3( 0., t * t * 1.9, 0. ); vC = .55 + .45 * cos( 6.283 * ( h( k * 1.7 + s ) + vec3( 0., .33, .67 ) ) ); vC *= 7. * smoothstep( 2.6, .3, t ) * step( .02, t ); vec4 v = viewMatrix * vec4( p, 1. ); v.xy += position.xy * .9; vU = uv * 2. - 1.; gl_Position = projectionMatrix * v; }', fragmentShader: 'varying vec2 vU; varying vec3 vC; void main() { float a = pow( max( 0., 1. - dot( vU, vU ) ), 2. ); gl_FragColor = vec4( vC * a, a ); }' })), 7);
  }

  function build(api, th, world) {
    A = api; U = api.U; theme = th; B = api.worldBounds(); cx = (B.x0 + B.x1) / 2; cz = (B.z0 + B.z1) / 2; hw = (B.x1 - B.x0) / 2; hd = (B.z1 - B.z0) / 2; D = Math.hypot(hw, hd); hcache = null;
    const o = th.dress || {}; const lowQ = api.quality === 'low';
    if (o.groundTex) { const g = new T.CircleGeometry(800, 48); g.rotateX(-Math.PI / 2); const m = new T.MeshStandardMaterial({ color: 0x3a3d44, roughness: 0.9 }); A.patch(m, { top: { name: o.groundTex }, side: { name: o.groundTex }, sat: 0.6, grime: 0.8, big: true }); const q = new T.Mesh(g, m); q.position.set(cx, -0.25, cz); q.receiveShadow = true; add(q); }
    if (o.city) { towers(o); ads(o); if (!lowQ) traffic(o); if (!o.inside) neonEdges(o); if (!lowQ && !o.inside) beams(o); }
    if (o.industry) { towers({ seed: 4, neon: [0xff6a2a, 0xffb03a, 0xff3a1a], far: true, lit: 0.7 }); }
    if (o.ruins) towers({ seed: 6, neon: [], ruin: true, color: 0x7a7066 });
    if (o.dunes) terrainRing({ tex: 'sand', color: 0xb8925e, h: 34, f: 0.011, gap: 60, ridge: true, y: -2 });
    if (o.mountains) terrainRing({ tex: o.green ? 'rock' : 'snow', color: o.green ? 0x5c5f50 : 0xaeb9c6, h: o.green ? 60 : 95, f: 0.0075, gap: 50, ridge: true, y: -2 });
    if (o.isles) isles();
    if (o.sea) { let y = 0, old = null; api.ctx.scene.traverse(function (m) { if (m.isMesh && /Wasseroberflaeche|Wasserflaeche/i.test(m.name + (m.material.name || ''))) { old = m; } }); if (old) { const v = new T.Vector3(); old.getWorldPosition(v); y = v.y; } const w = water(y, old); w.name = 'ArenaGfx_Meer'; }
    if (o.cloudsea) cloudSea(o.cloudsea);
    if (o.smoke !== undefined) smoke(o); if (o.flashes) flashes(); if (o.fireworks) fireworks();
    if (th.rain) particles('rain', th.rain); if (o.snowfall) particles('snow', o.snowfall); if (o.dust) particles('dust', o.dust); if (o.embers) particles('ember', o.embers);
    if (!th.rain && !o.snowfall && !o.dust && !th.moon) particles('dust', 0.35);
    api.rebuildGlow();
  }
  /* Gemeinsame Requisiten aufwerten: glatte Polyeder-Felsen werden zu gebrochenem Gestein,
     der leuchtende Kern zur Panzerkugel mit glühenden Fugen. Nur Optik, Kollision bleibt. */
  function rockGeometry(T, seed, detail) {
    let q = seed * 7919 + 13; const rnd = function () { q = (q * 16807) % 2147483647; return q / 2147483647; };
    const pl = []; for (let i = 0; i < 17; i++) { const y = 1 - 2 * (i + 0.5) / 17, a = i * 2.39996 + rnd() * 1.1, k = Math.sqrt(1 - y * y); pl.push([Math.cos(a) * k, y, Math.sin(a) * k, 0.74 + rnd() * 0.24]); }
    const g = new T.IcosahedronGeometry(1, detail), p = g.attributes.position, nrm = new Map(), v = new T.Vector3(), a = new T.Vector3(), b = new T.Vector3(), c = new T.Vector3();
    const f1 = 3 + rnd() * 2, f2 = 9 + rnd() * 4, ph = rnd() * 9;
    for (let i = 0; i < p.count; i++) {
      v.fromBufferAttribute(p, i).normalize(); let r = 1.02; for (let k = 0; k < pl.length; k++) { const d = v.x * pl[k][0] + v.y * pl[k][1] + v.z * pl[k][2]; if (d > 0.05) r = Math.min(r, pl[k][3] / d); }
      r += 0.028 * Math.sin(v.x * f1 + ph) * Math.sin(v.y * f1 * 1.3) + 0.016 * Math.sin(v.x * f2 + ph) * Math.sin(v.y * f2 + 1) * Math.sin(v.z * f2 + 2); p.setXYZ(i, v.x * r, v.y * r, v.z * r);
    }
    const key = function (i) { return Math.round(p.getX(i) * 500) + ',' + Math.round(p.getY(i) * 500) + ',' + Math.round(p.getZ(i) * 500); };
    for (let i = 0; i < p.count; i += 3) { a.fromBufferAttribute(p, i); b.fromBufferAttribute(p, i + 1).sub(a); c.fromBufferAttribute(p, i + 2).sub(a); b.cross(c); for (let k = 0; k < 3; k++) { const h = key(i + k), n = nrm.get(h); if (n) n.add(b); else nrm.set(h, b.clone()); } }
    const N = g.attributes.normal; for (let i = 0; i < p.count; i++) { const n = a.copy(nrm.get(key(i))).normalize(); N.setXYZ(i, n.x, n.y, n.z); }
    return g;
  }
  function props(T, scene) {
    const cores = [], rocks = []; let n = 0; const cache = {};
    scene.traverse(function (o) {
      if (!o.isMesh || !o.geometry) return; if (o.name === 'ArenaKern') { cores.push(o); return; }
      const m = o.material, g = o.geometry; if (!/^(Icosahedron|Dodecahedron)Geometry$/.test(g.type) || !g.parameters || g.parameters.detail > 1 || !m || !m.isMeshStandardMaterial || m.transparent || m.metalness > 0.3 || (m.emissive && m.emissive.r + m.emissive.g + m.emissive.b > 0.05)) return;
      if (o.isInstancedMesh || g.parameters.radius >= 0.25) rocks.push(o);
    });
    rocks.forEach(function (o) {
      const r = o.geometry.parameters.radius, d = o.isInstancedMesh && o.count > 60 ? 7 : 9, k = r + '|' + d + '|' + (n++ % 5);
      if (!cache[k]) { cache[k] = rockGeometry(T, n, d); cache[k].scale(r, r, r); } o.geometry = cache[k]; if (o.material.flatShading) { o.material.flatShading = false; o.material.needsUpdate = true; }
    });
    cores.forEach(function (o) {
      const r = o.geometry.parameters.radius, glow = new T.Color(0xff6a3d); o.material = new T.MeshStandardMaterial({ name: 'Kernpanzer', color: 0x3a3634, roughness: 0.34, metalness: 0.85, flatShading: true });
      const pos = new T.IcosahedronGeometry(1, 0).attributes.position, v = new T.Vector3(), dirs = [];
      for (let i = 0; i < pos.count; i++) { v.fromBufferAttribute(pos, i).normalize(); if (!dirs.some(function (u) { return u.distanceTo(v) < 0.1; })) dirs.push(v.clone()); }
      const hot = new T.MeshBasicMaterial({ color: glow }), E = new T.EdgesGeometry(new T.IcosahedronGeometry(r * 1.004, 0), 1).attributes.position, a = new T.Vector3(), b = new T.Vector3(), Y = new T.Vector3(0, 1, 0);
      const bar = new T.InstancedMesh(new T.CylinderGeometry(r * 0.016, r * 0.016, 1, 5), hot, E.count / 2 * 4), M = new T.Matrix4(), q = new T.Quaternion(), s = new T.Vector3(1, 1, 1); let c = 0;
      // Fugen folgen der Kugel in vier Teilstücken je Kante
      for (let i = 0; i < E.count; i += 2) for (let k = 0; k < 4; k++) { a.fromBufferAttribute(E, i).lerp(v.fromBufferAttribute(E, i + 1), k / 4).setLength(r * 0.965); b.fromBufferAttribute(E, i).lerp(v.fromBufferAttribute(E, i + 1), (k + 1) / 4).setLength(r * 0.965); const mid = a.clone().add(b).multiplyScalar(0.5), d = b.clone().sub(a); s.set(1, d.length(), 1); q.setFromUnitVectors(Y, d.normalize()); bar.setMatrixAt(c++, M.compose(mid, q, s)); }
      const ring = new T.InstancedMesh(new T.CylinderGeometry(r * 0.17, r * 0.21, r * 0.1, 20), new T.MeshStandardMaterial({ name: 'Kernfassung', color: 0x55504c, roughness: 0.3, metalness: 0.9 }), dirs.length), eye = new T.InstancedMesh(new T.CylinderGeometry(r * 0.1, r * 0.1, r * 0.04, 20), hot, dirs.length); s.set(1, 1, 1);
      dirs.forEach(function (d, i) { q.setFromUnitVectors(Y, d); ring.setMatrixAt(i, M.compose(a.copy(d).multiplyScalar(r * 0.98), q, s)); eye.setMatrixAt(i, M.compose(a.copy(d).multiplyScalar(r * 1.03), q, s)); });
      ring.castShadow = true; o.add(bar, ring, eye);
    });
  }

  window.ArenaDress = { build: build, props: props };
})();
