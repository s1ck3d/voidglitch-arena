/* ARENA · Kampf-Effekte (window.ArenaCombatFx) – gemeinsam für Umgebung/ und Spiel/.
   Alles liegt in wenigen festen Puffern auf der Grafikkarte (je ein Zeichenaufruf):
   Funken/Blitze/Druckwellen, Rauch, Leuchtspuren/Strahlen, Einschusslöcher, Hülsen.
   Die Bewegung rechnet der Vertex-Shader aus Startwerten; die CPU schreibt nur beim Erzeugen.
   Farben sind HDR (> 1), damit der Bloom der Grafik-Engine sie leuchten lässt. */
(function () {
  'use strict';
  const T = window.THREE;
  const rnd = function (a, b) { return a + (b - a) * Math.random(); };

  // Additiv/normal mischen, ohne die Spiegel-Maske im Alphakanal zu verändern (siehe js/gfx.js).
  function mat(vs, fs, uniforms, additive) {
    return new T.ShaderMaterial({
      vertexShader: vs, fragmentShader: fs, uniforms: uniforms, transparent: true, depthWrite: false, side: T.DoubleSide, toneMapped: false, fog: false,
      blending: T.CustomBlending, blendEquation: T.AddEquation, blendSrc: T.OneFactor, blendDst: additive ? T.OneFactor : T.OneMinusSrcAlphaFactor,
      blendSrcAlpha: T.ZeroFactor, blendDstAlpha: T.OneFactor
    });
  }

  // Ringpuffer mit 16 (oder mehr) Zahlen je Instanz.
  function Pool(scene, n, stride, layout, material, order) {
    const g = new T.InstancedBufferGeometry(), q = new T.PlaneGeometry(1, 1);
    g.index = q.index; g.setAttribute('position', q.attributes.position); g.setAttribute('uv', q.attributes.uv);
    const data = new Float32Array(n * stride), buf = new T.InstancedInterleavedBuffer(data, stride, 1); buf.setUsage(T.DynamicDrawUsage);
    let off = 0; layout.forEach(function (l) { g.setAttribute(l[0], new T.InterleavedBufferAttribute(buf, l[1], off)); off += l[1]; });
    g.instanceCount = n;
    const m = new T.Mesh(g, material); m.frustumCulled = false; m.renderOrder = order; m.userData.gxSkip = true; m.matrixAutoUpdate = false; scene.add(m);
    let cur = 0, lo = Infinity, hi = -1;
    this.mesh = m; this.n = n;
    this.next = function () { const i = cur; cur = (cur + 1) % n; this.touch(i); return i * stride; };
    this.touch = function (i) { if (i < lo) lo = i; if (i > hi) hi = i; };
    this.data = data;
    this.flush = function () { if (hi < 0) return; buf.updateRange.offset = lo * stride; buf.updateRange.count = (hi - lo + 1) * stride; buf.needsUpdate = true; lo = Infinity; hi = -1; };
  }

  const NOISE = 'float h1( vec2 p ) { return fract( sin( dot( p, vec2( 12.9898, 78.233 ) ) ) * 43758.5453 ); } float vn( vec2 p ) { vec2 i = floor( p ), f = fract( p ); f = f * f * ( 3. - 2. * f ); return mix( mix( h1( i ), h1( i + vec2( 1, 0 ) ), f.x ), mix( h1( i + vec2( 0, 1 ) ), h1( i + 1. ), f.x ), f.y ); } float fbm( vec2 p ) { return vn( p ) * .5 + vn( p * 2.1 + 7. ) * .27 + vn( p * 4.3 + 3. ) * .15 + vn( p * 8.7 ) * .08; }';

  /* Arten: 0 Funke (gestreckt), 1 weicher Schein, 2 Mündungsstern, 3 Druckwelle (Ring), 4 Digital-Splitter, 5 Feuerball */
  const VS_SPARK = [
    'attribute vec4 aP, aV, aC, aS; uniform float time; varying vec2 vU; varying vec4 vC; varying vec3 vS;',
    'void main() { float t = time - aP.w, L = aS.x, k = t / L; vU = uv * 2. - 1.; vS = vec3( k, aS.z, aC.w ); vC = vec4( 0. ); if ( t < 0. || k >= 1. ) { gl_Position = vec4( 0., 0., -2., 1. ); return; }',
    ' float dr = aV.w; vec3 v = aV.xyz; float e = dr > 0. ? ( 1. - exp( -dr * t ) ) / dr : t; float g = aS.w; vec3 p = aP.xyz + v * e; p.y -= .5 * g * t * t; vec3 vel = v * ( dr > 0. ? exp( -dr * t ) : 1. ); vel.y -= g * t;',
    ' vec4 mv = viewMatrix * vec4( p, 1. ); float s = aS.y; int K = int( aS.z + .5 );',
    ' if ( K == 0 ) { vec3 vv = ( viewMatrix * vec4( vel, 0. ) ).xyz; float sp = length( vv.xy ); vec2 d = sp > 1e-3 ? vv.xy / sp : vec2( 1., 0. ); float w = max( s, -mv.z * .0011 ); float l = w + min( .9, length( vv ) * .022 ); mv.xy += d * position.x * l * 2. + vec2( -d.y, d.x ) * position.y * w * 2.; }',
    ' else { float a = aC.w * 6.2832; if ( K == 4 ) a += t * 7. * ( aC.w - .5 ); mat2 R = mat2( cos( a ), sin( a ), -sin( a ), cos( a ) ); float z = s; if ( K == 3 ) z *= 1. - pow( 1. - k, 3. ); if ( K == 5 ) z *= .45 + .8 * sqrt( k ); if ( K == 2 ) z *= 1. + k * .4; mv.xy += R * position.xy * z * 2.; if ( K == 2 || K == 1 || K == 5 ) mv.z += min( .35, -mv.z * .3 ); }',
    ' vC = vec4( aC.rgb, 1. ); gl_Position = projectionMatrix * mv; }'
  ].join('\n');
  const FS_SPARK = 'varying vec2 vU; varying vec4 vC; varying vec3 vS; ' + NOISE + [
    'void main() { float k = vS.x; int K = int( vS.y + .5 ); vec3 c = vC.rgb; float r = length( vU ), a = 0.;',
    ' if ( K == 0 ) { a = pow( max( 0., 1. - abs( vU.y ) ), 1.6 ) * smoothstep( -1., .7, vU.x ) * smoothstep( 1., .8, vU.x ) * ( 1. - k * k ); c = mix( c, c * vec3( 1., .45, .18 ), k ); }',
    ' else if ( K == 1 ) { a = pow( max( 0., 1. - r ), 2.4 ) * ( 1. - k ) * ( 1. - k ); }',
    ' else if ( K == 2 ) { float n = atan( vU.y, vU.x ); float sp = pow( abs( cos( n * 2.5 + vS.z * 9. ) ), 9. ) * .8 + pow( abs( cos( n * 3.5 - vS.z * 5. ) ), 16. ) * .55; float f = fbm( vU * 3. + vS.z * 31. ); a = pow( max( 0., 1. - r * 2.3 ), 1.5 ) * 2.4 + sp * pow( max( 0., 1. - r ), 2. ) * ( .5 + f ); a *= 1. - k; }',
    ' else if ( K == 3 ) { a = smoothstep( .74, .93, r ) * smoothstep( 1., .95, r ) * pow( 1. - k, 1.6 ); }',
    ' else if ( K == 4 ) { vec2 q = abs( vU ); a = step( max( q.x, q.y * 1.8 ), .8 ) * ( 1. - k ) * ( .35 + .65 * step( .35, h1( vec2( floor( k * 14. ), vS.z ) ) ) ); }',
    ' else { float f = fbm( vU * 2.2 + vS.z * 17. - vec2( 0., k * 1.4 ) ); float d = 1. - r + ( f - .5 ) * .9; a = smoothstep( .05 + k * .7, .55 + k * .6, d ) * ( 1. - k ); c = mix( c, vec3( 1.6, .22, .03 ), clamp( k * 1.6 + ( .5 - f ), 0., 1. ) ); }',
    ' if ( a < .003 ) discard; gl_FragColor = vec4( c * a, 0. ); }'
  ].join('\n');

  const VS_SMOKE = [
    'attribute vec4 aP, aV, aC, aS; uniform float time; varying vec2 vU; varying vec4 vC; varying float vK, vR;',
    'void main() { float t = time - aP.w, k = t / aS.x; vU = uv * 2. - 1.; vK = k; vR = aS.w; vC = aC; if ( t < 0. || k >= 1. ) { gl_Position = vec4( 0., 0., -2., 1. ); return; }',
    ' float dr = aV.w; vec3 p = aP.xyz + aV.xyz * ( dr > 0. ? ( 1. - exp( -dr * t ) ) / dr : t ); p.y += t * .22; vec4 mv = viewMatrix * vec4( p, 1. ); float a = aS.w * 6.28 + t * ( aS.w - .5 ) * .9; mat2 R = mat2( cos( a ), sin( a ), -sin( a ), cos( a ) );',
    ' mv.xy += R * position.xy * 2. * mix( aS.y, aS.z, 1. - pow( 1. - k, 2.2 ) ); vC.a *= smoothstep( .25, 1.1, -mv.z ); gl_Position = projectionMatrix * mv; }'
  ].join('\n');
  const FS_SMOKE = 'varying vec2 vU; varying vec4 vC; varying float vK, vR; ' + NOISE + ' void main() { float r = length( vU ); if ( r > 1. ) discard; float f = fbm( vU * 1.9 + vR * 41. + vec2( 0., vK * .7 ) ); float a = smoothstep( .15 + vK * .35, .95, f + ( 1. - r ) * .62 ) * ( 1. - r * r ) * vC.a * pow( 1. - vK, 1.5 ) * smoothstep( 0., .04, vK + .02 ); if ( a < .004 ) discard; vec3 c = vC.rgb * ( .65 + .7 * f ); gl_FragColor = vec4( c * a, a ); }';

  /* Leuchtspur/Strahl: aA Anfang+Breite, aB Ende+Art, aC Farbe+Deckkraft, aT Start/Dauer/Zufall */
  const VS_BEAM = [
    'attribute vec4 aA, aB, aC, aT; uniform float time; varying vec2 vU; varying vec4 vC; varying vec3 vK; varying float vL;',
    'void main() { vU = uv; float k = aT.y > 0. ? ( time - aT.x ) / aT.y : 0.; vK = vec3( aB.w, k, aT.z ); vC = aC; vL = distance( aA.xyz, aB.xyz ); if ( aC.w <= 0. || k >= 1. ) { gl_Position = vec4( 0., 0., -2., 1. ); return; }',
    ' vec3 a = ( viewMatrix * vec4( aA.xyz, 1. ) ).xyz, b = ( viewMatrix * vec4( aB.xyz, 1. ) ).xyz; if ( a.z > -.12 && b.z > -.12 ) { gl_Position = vec4( 0., 0., -2., 1. ); return; } if ( a.z > -.12 ) a = mix( a, b, ( a.z + .12 ) / ( a.z - b.z ) ); if ( b.z > -.12 ) b = mix( b, a, ( b.z + .12 ) / ( b.z - a.z ) );',
    ' vec3 p = mix( a, b, uv.y ); vec3 s = cross( normalize( b - a ), normalize( p ) ); float l = length( s ); s = l > 1e-4 ? s / l : vec3( 1., 0., 0. ); float w = max( aA.w, -p.z * .0014 ); if ( aB.w > .5 ) w *= 1. + k * 1.5; p += s * ( uv.x - .5 ) * 2. * w; gl_Position = projectionMatrix * vec4( p, 1. ); }'
  ].join('\n');
  const FS_BEAM = 'varying vec2 vU; varying vec4 vC; varying vec3 vK; varying float vL; ' + NOISE + [
    'void main() { float x = abs( vU.x - .5 ) * 2., a; vec3 c = vC.rgb;',
    ' if ( vK.x < .5 ) { a = pow( 1. - x, 1.5 ) * pow( vU.y, 1.3 ) * smoothstep( 1., .985, vU.y ); c = mix( c, vec3( dot( c, vec3( .4 ) ) ), pow( 1. - x, 6. ) * vU.y ); }',
    ' else { float k = vK.y, m = vU.y * vL; float n = fbm( vec2( m * 1.3 + vK.z * 40., k * 3. ) ); float y = ( vU.x - .5 ) * 2. + ( n - .5 ) * k * 1.8; float core = exp( -y * y * 90. ) * pow( 1. - k, 6. ) * 3.5, halo = exp( -y * y * 9. ) * pow( 1. - k, 2.2 ) * .5; float sw = exp( -pow( y - sin( m * 2.2 + k * 5. ) * .55 * smoothstep( 0., .3, k ), 2. ) * 60. ) * pow( 1. - k, 1.6 ) * .7; a = ( core + halo * ( .5 + n ) + sw ) * smoothstep( 0., .01, vU.y ); c = mix( c, vec3( dot( c, vec3( .4 ) ) ), clamp( core * .5, 0., 1. ) ); }',
    ' a *= vC.a; if ( a < .003 ) discard; gl_FragColor = vec4( c * a, 0. ); }'
  ].join('\n');

  /* Einschüsse: aP Ort+Startzeit, aN Normale+Größe, aC Glutfarbe+Art, aS Zufall/Dauer */
  const VS_DECAL = 'attribute vec4 aP, aN, aC, aS; uniform float time; varying vec2 vU; varying vec4 vC; varying vec3 vK; void main() { float t = time - aP.w; vU = uv * 2. - 1.; vC = aC; vK = vec3( t, aS.x, clamp( ( aS.y - t ) / 2., 0., 1. ) ); if ( t < 0. || t > aS.y ) { gl_Position = vec4( 0., 0., -2., 1. ); return; } vec3 n = aN.xyz, u = normalize( abs( n.y ) > .9 ? cross( n, vec3( 1., 0., 0. ) ) : cross( n, vec3( 0., 1., 0. ) ) ), v = cross( n, u ); float a = aS.x * 6.28; vec3 p = aP.xyz + n * .012 + ( ( u * cos( a ) + v * sin( a ) ) * position.x + ( v * cos( a ) - u * sin( a ) ) * position.y ) * aN.w * 2.; vec4 mv = viewMatrix * vec4( p, 1. ); mv.xyz *= .9985; gl_Position = projectionMatrix * mv; }';
  const FS_DECAL = 'varying vec2 vU; varying vec4 vC; varying vec3 vK; ' + NOISE + ' void main() { float r = length( vU ); float n = fbm( vU * 3.5 + vK.y * 23. ); float hole = smoothstep( .30, .16, r + ( n - .5 ) * .16 ); float rim = smoothstep( .95, .2, r + ( n - .5 ) * .75 ); float a = max( hole * .95, rim * .55 ) * vK.z; float heat = exp( -vK.x * mix( 2.6, .9, vC.a ) ); vec3 glow = vC.rgb * heat * ( smoothstep( .42, .12, r ) + rim * .12 ); if ( a + heat < .01 || r > 1. ) discard; gl_FragColor = vec4( vec3( .012, .011, .010 ) * a * ( .6 + n ) + glow, a ); }';

  function create(scene, opts) {
    opts = opts || {};
    const time = { value: 0 }; const u = { time: time };
    const L4 = [['aP', 4], ['aV', 4], ['aC', 4], ['aS', 4]];
    const sparks = new Pool(scene, 2200, 16, L4, mat(VS_SPARK, FS_SPARK, u, true), 30);
    const smoke = new Pool(scene, 260, 16, L4, mat(VS_SMOKE, FS_SMOKE, u, false), 28);
    const beams = new Pool(scene, 160, 16, [['aA', 4], ['aB', 4], ['aC', 4], ['aT', 4]], mat(VS_BEAM, FS_BEAM, u, true), 31);
    const decals = new Pool(scene, 180, 14, [['aP', 4], ['aN', 4], ['aC', 4], ['aS', 2]], mat(VS_DECAL, FS_DECAL, u, false), 2);
    [sparks, smoke, decals].forEach(function (p) { p.data.fill(0); for (let i = 0; i < p.n; i++) p.data[i * (p === decals ? 14 : 16) + 3] = -999; });
    const col = new T.Color();

    function put(pool, i, a) { const d = pool.data; for (let k = 0; k < a.length; k++) d[i + k] = a[k]; }
    // kind, Ort, Geschwindigkeit, Bremse, Farbe (Hex), Helligkeit, Dauer, Größe, Schwerkraft
    function spark(kind, x, y, z, vx, vy, vz, drag, color, gain, life, size, grav) {
      col.set(color); put(sparks, sparks.next(), [x, y, z, time.value, vx, vy, vz, drag, col.r * gain, col.g * gain, col.b * gain, Math.random(), life, size, kind, grav || 0]);
    }
    function puff(x, y, z, vx, vy, vz, drag, color, alpha, life, s0, s1) {
      col.set(color).multiplyScalar(opts.smokeGain || 1); put(smoke, smoke.next(), [x, y, z, time.value, vx, vy, vz, drag, col.r, col.g, col.b, alpha, life, s0, s1, Math.random()]);
    }
    function beam(ax, ay, az, bx, by, bz, width, color, gain, life) {
      col.set(color); put(beams, beams.next(), [ax, ay, az, width, bx, by, bz, 1, col.r * gain, col.g * gain, col.b * gain, 1, time.value, life, Math.random(), 0]);
    }
    // Einschusslöcher auf weggebrochenen Flächen löschen
    function clearDecals(test) { for (let i = 0; i < decals.n; i++) { const k = i * 14, d = decals.data; if (d[k + 3] > -900 && test(d[k], d[k + 1], d[k + 2])) { d[k + 3] = -999; decals.touch(i); } } }
    function decal(p, n, size, color, gain, slow) {
      col.set(color); put(decals, decals.next(), [p.x, p.y, p.z, time.value, n.x, n.y, n.z, size, col.r * gain, col.g * gain, col.b * gain, slow ? 1 : 0, Math.random(), 16]);
    }

    // Hülsen: kleine Metallteile mit einfacher Physik
    const N = 44, cg = new T.CylinderGeometry(0.5, 0.5, 1, 10, 1); cg.rotateX(Math.PI / 2);
    const cases = new T.InstancedMesh(cg, new T.MeshStandardMaterial({ color: 0xffffff, metalness: 0.9, roughness: 0.32 }), N);
    cases.userData.gxSkip = true; cases.frustumCulled = false; cases.castShadow = false; cases.instanceMatrix.setUsage(T.DynamicDrawUsage);
    const cs = [], zero = new T.Matrix4().makeScale(0, 0, 0), M = new T.Matrix4(), Q = new T.Quaternion(), S = new T.Vector3(), E = new T.Euler();
    for (let i = 0; i < N; i++) { cs.push({ t: 99, p: new T.Vector3(), v: new T.Vector3(), r: new T.Vector3(), w: new T.Vector3(), s: 1, l: 1, y: 0 }); cases.setMatrixAt(i, zero); cases.setColorAt(i, col.set(0xffffff)); }
    scene.add(cases); let cc = 0;
    function shell(p, right, up, type, floorY) {
      const i = cc; cc = (cc + 1) % N; const c = cs[i]; c.t = 0; c.p.copy(p); c.y = floorY;
      c.v.copy(right).multiplyScalar(rnd(1.6, 2.6)).addScaledVector(up, rnd(1.6, 2.6)); c.v.x += rnd(-0.4, 0.4); c.v.z += rnd(-0.4, 0.4);
      c.r.set(rnd(0, 6), rnd(0, 6), 0); c.w.set(rnd(-22, 22), rnd(-22, 22), rnd(-8, 8));
      const big = type === 'scatter', rail = type === 'rail'; c.s = big ? 0.026 : rail ? 0.034 : 0.012; c.l = big ? 0.075 : rail ? 0.07 : 0.045;
      cases.setColorAt(i, col.set(big ? 0xc8321a : rail ? 0x8fd4ff : 0xd8a040)); cases.instanceColor.needsUpdate = true;
    }

    return {
      time: time, spark: spark, puff: puff, beam: beam, decal: decal, clearDecals: clearDecals, shell: shell, beams: beams, sparks: sparks,
      // Leuchtspur eines fliegenden Geschosses: fester Platz, jedes Bild neu gesetzt
      tracer: function () { return beams.next() / 16; },
      setTracer: function (i, ax, ay, az, bx, by, bz, width, r, g, b, alpha) { put(beams, i * 16, [ax, ay, az, width, bx, by, bz, 0, r, g, b, alpha, 0, 0, 0, 0]); beams.touch(i); },
      update: function (dt) {
        time.value += dt; let moved = false;
        for (let i = 0; i < N; i++) {
          const c = cs[i]; if (c.t > 6) continue; c.t += dt; moved = true;
          if (c.t > 6) { cases.setMatrixAt(i, zero); continue; }
          c.v.y -= 11 * dt; c.p.addScaledVector(c.v, dt); c.r.addScaledVector(c.w, dt);
          if (c.p.y < c.y + c.s) { c.p.y = c.y + c.s; if (c.v.y < -0.6) { c.v.y *= -0.38; if (opts.onShell && Math.abs(c.v.y) > 0.5) opts.onShell(c.p); } else c.v.y = 0; c.v.x *= 0.55; c.v.z *= 0.55; c.w.multiplyScalar(0.45); }
          M.compose(c.p, Q.setFromEuler(E.set(c.r.x, c.r.y, 0)), S.set(c.s, c.s, c.l)); cases.setMatrixAt(i, M);
        }
        if (moved) cases.instanceMatrix.needsUpdate = true;
        sparks.flush(); smoke.flush(); beams.flush(); decals.flush();
      }
    };
  }
  window.ArenaCombatFx = { create: create };
})();
