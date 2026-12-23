/* ============================================================
   BRAIN HERO — a human brain drawn with points of light.
   The points lie on the surface of a real brain: the MNI
   "Colin 27" MRI template (see /brain/LICENSE.txt).
   Renders only while the hero section is on screen.
   ============================================================ */
window.BrainHero = (function () {
  'use strict';

  var VS = [
    'precision highp float;',
    'attribute vec3 aPos; attribute vec4 aAtt;',
    'uniform float uTime, uAsp, uPx, uForm, uFlash, uAlpha, uSky, uFree, uSizeMul, uAlphaMul;',
    'uniform vec3 uC; uniform mat3 uR; uniform vec4 uPulse[3]; uniform vec3 uPulseA; uniform vec4 uHole; uniform vec4 uTouch;',
    'varying vec4 vCol; varying float vStar;',
    'const vec3 cM = vec3(0.925, 0.29, 0.98); const vec3 cV = vec3(0.60, 0.42, 1.0); const vec3 cC = vec3(0.13, 0.83, 0.96);',
    'float hash(float n) { return fract(sin(n) * 43758.5453123); }',
    'vec3 pal(float g) { return g < 0.5 ? mix(cM, cV, g * 2.0) : mix(cV, cC, g * 2.0 - 1.0); }',
    'void main() {',
    '  float h1 = hash(dot(aPos, vec3(127.1, 311.7, 74.7)));',
    '  float h2 = hash(dot(aPos, vec3(269.5, 183.3, 246.1)));',
    '  float h3 = hash(dot(aPos, vec3(113.5, 271.9, 124.6)));',
    '  float h4 = hash(dot(aPos, vec3(71.3, 19.9, 153.1)));',
    '  float h5 = hash(dot(aPos, vec3(41.7, 289.1, 97.3)));',
    /* surface normal (octahedral), sulcal shade */
    '  vec3 n = vec3(aAtt.xy * 4.0968, 0.0); n.z = 1.0 - abs(n.x) - abs(n.y);',
    '  float tz = max(-n.z, 0.0); n.x += n.x >= 0.0 ? -tz : tz; n.y += n.y >= 0.0 ? -tz : tz; n = normalize(n);',
    '  float shade = clamp(aAtt.z * 4.0968, 0.0, 1.0);',
    /* star dust, not a solid: every point floats a little off the surface, a few drift further out */
    '  float loose = step(0.94, h5);',
    '  vec3 P = aPos + n * ((h2 - 0.5) * 0.010 + loose * (0.02 + 0.08 * h1));',
    '  vec3 q = uR * P; vec3 nv = uR * n;',
    '  vec3 ncv = uR * normalize(aPos / vec3(0.64, 0.66, 1.0));',
    '  float persp = 3.6 / (3.6 - q.z * uC.z);',
    '  vec2 o = q.xy * uC.z * persp;',
    '  vec2 pB = uC.xy + o;',
    '  float facing = smoothstep(-0.2, 0.45, ncv.z);',
    '  float lam = 0.45 + 0.55 * clamp(dot(nv, vec3(-0.22, 0.42, 0.88)), 0.0, 1.0);',
    '  float wave = 0.0;',
    '  for (int k = 0; k < 3; k++) { float dd = distance(aPos, uPulse[k].xyz) - uPulse[k].w; wave += uPulseA[k] * exp(-dd * dd * 60.0); }',
    /* three kinds of point: dust, brighter stars that twinkle, and a handful of bright stars with a glint */
    '  float big = step(0.9968, h4);',
    '  float mid = step(0.968, h4) * (1.0 - big);',
    '  float tw = 0.55 + 0.45 * sin(uTime * (0.5 + 2.0 * h1) + h2 * 60.0);',
    '  float br = mix(0.06, 1.0, facing) * mix(0.03, 1.0, shade) * lam * (1.0 - 0.55 * loose);',
    '  vec3 colB = pal(clamp(0.5 + 0.52 * ncv.x - 0.12 * ncv.y + 0.08 * nv.x, 0.0, 1.0));',
    '  colB = mix(colB, vec3(1.0, 0.96, 1.0), clamp(mid * 0.3 + big * 0.75 + 0.08 * lam * shade, 0.0, 0.9));',
    /* activity keeps its colour: the wave and the pointer light deepen the hue instead of bleaching it to white */
    '  float td = distance(aPos, uTouch.xyz);',
    '  float touch = uTouch.w * exp(-td * td * 7.0);',
    '  float act = clamp(wave * 0.6 + touch, 0.0, 1.0);',
    '  colB = mix(colB, mix(colB, vec3(0.42, 0.80, 1.0), 0.55) * 1.08, act * 0.7);',
    '  float alB = uAlpha * br * (1.0 + wave * 0.45 + touch * 0.55 + mid * 1.3 * tw + big * (1.2 + 3.2 * tw));',
    '  alB *= 1.0 - uHole.w * (1.0 - smoothstep(0.3, 1.0, length((o - vec2(0.0, uHole.z)) / uHole.xy)));',
    '  float szB = (0.8 + 0.6 * h3) * persp * (1.0 + wave * 0.25 + touch * 0.18 + mid * 0.8 + big * 4.6 * step(uSizeMul, 1.5));',
    /* the sky: where every point starts, and where a few stars stay for good */
    '  vec2 sky = vec2((h1 * 2.0 - 1.0) * uAsp * 1.04, (h2 * 2.0 - 1.0) * 1.04);',
    '  sky += 0.010 * vec2(sin(uTime * 0.13 + h3 * 40.0), cos(uTime * 0.11 + h5 * 40.0));',
    '  float e2 = fract(h5 * 17.31 + h3);',
    '  float early = step(0.988, e2);',
    '  float fr = step(fract(h4 * 31.7 + h2), uFree);',
    '  float skyA = uSky * (0.25 + 0.75 * tw) * (0.35 + 0.65 * h3);',
    '  float skyS = 1.0 + 2.0 * h3 * h3 + big * 3.0 * step(uSizeMul, 1.5);',
    /* stars gather into the brain along a slow spiral */
    '  float dl = 0.62 * fract(h2 * 13.7 + h4);',
    '  float t = clamp(uForm * 1.62 - dl, 0.0, 1.0); t = t * t * (3.0 - 2.0 * t);',
    '  t *= 1.0 - fr;',
    '  vec2 dv = pB - sky;',
    '  vec2 p = sky + dv * t + vec2(-dv.y, dv.x) * 0.40 * sin(3.14159 * t) * (0.4 + 0.6 * h1);',
    '  float seen = max(early, fr);',
    '  float al = mix(skyA * seen, alB, t) + alB * 0.0;',
    '  al = mix(al, alB * t * t, (1.0 - seen) * (1.0 - step(0.9999, t)));',
    '  al *= 1.0 + uFlash * 1.6 * exp(-pow((t - 0.9) / 0.08, 2.0));',
    '  vec3 col = mix(mix(pal(h1), vec3(1.0), 0.45), colB, t);',
    '  float sz = mix(skyS, szB, t);',
    '  gl_Position = vec4(p.x / uAsp, p.y, 0.0, 1.0);',
    '  float ps = uPx * sz * uSizeMul;',
    '  gl_PointSize = max(1.0, ps);',
    '  al *= uAlphaMul * min(1.0, ps * ps);',
    '  vStar = big * step(uSizeMul, 1.5);',
    '  vCol = vec4(col * al, al);',
    '}'
  ].join('\n');
  var FS = [
    'precision mediump float; varying vec4 vCol; varying float vStar;',
    'void main() {',
    '  vec2 c = gl_PointCoord - 0.5; float d = dot(c, c);',
    '  float core = smoothstep(0.25, 0.02, d);',
    '  float glint = exp(-abs(c.x) * 44.0) * exp(-abs(c.y) * 8.0) + exp(-abs(c.y) * 44.0) * exp(-abs(c.x) * 8.0);',
    '  float star = exp(-d * 80.0) * 1.2 + glint * 0.55 * smoothstep(0.25, 0.08, d);',
    '  gl_FragColor = vCol * mix(core, star, vStar);',
    '}'
  ].join('\n');

  function cl(v) { return v < 0 ? 0 : v > 1 ? 1 : v; }
  function rot(yaw, pitch, roll) {
    var cy = Math.cos(yaw), sy = Math.sin(yaw), cx = Math.cos(pitch), sx = Math.sin(pitch), cz = Math.cos(roll || 0), sz = Math.sin(roll || 0);
    var m00 = cy, m01 = 0, m02 = sy, m10 = sx * sy, m11 = cx, m12 = -sx * cy, m20 = -cx * sy, m21 = sx, m22 = cx * cy;
    return new Float32Array([
      cz * m00 - sz * m10, sz * m00 + cz * m10, m20,
      cz * m01 - sz * m11, sz * m01 + cz * m11, m21,
      cz * m02 - sz * m12, sz * m02 + cz * m12, m22
    ]);
  }
  function rng(a) { return function () { a |= 0; a = a + 0x6D2B79F5 | 0; var t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }

  /* file: "B2BP", count, quantisation scale, 0, then planar arrays:
     dx, dy, dz (uint16 wrap-around deltas), normal x, normal y (int8, octahedral), shade (uint8) */
  function decode(buf, copies) {
    var dv = new DataView(buf);
    if (dv.getUint32(0, true) !== 0x50423242) throw new Error('bad brain file');
    var n = dv.getUint32(4, true), qs = dv.getUint32(8, true), off = 16;
    var dx = new Uint16Array(buf, off, n), dy = new Uint16Array(buf, off + n * 2, n), dz = new Uint16Array(buf, off + n * 4, n);
    var ox = new Int8Array(buf, off + n * 6, n), oy = new Int8Array(buf, off + n * 7, n), sh = new Uint8Array(buf, off + n * 8, n);
    var bx = new Float32Array(n), by = new Float32Array(n), bz = new Float32Array(n), i, ax = 0, ay = 0, az = 0;
    for (i = 0; i < n; i++) {
      ax = (ax + dx[i]) << 16 >> 16; ay = (ay + dy[i]) << 16 >> 16; az = (az + dz[i]) << 16 >> 16;
      bx[i] = ax / qs; by[i] = ay / qs; bz[i] = az / qs;
    }
    /* random order, so that any leading part of the buffer is an even sample of the whole surface */
    var rnd = rng(20261112), perm = new Uint32Array(n), j, tmp;
    for (i = 0; i < n; i++) perm[i] = i;
    for (i = n - 1; i > 0; i--) { j = (rnd() * (i + 1)) | 0; tmp = perm[i]; perm[i] = perm[j]; perm[j] = tmp; }
    var N = n * copies, pos = new Float32Array(N * 3), att = new Int8Array(N * 4), o = 0, c, k;
    for (c = 0; c < copies; c++) {
      /* extra copies are scattered a fraction of a millimetre around each sampled point, along the surface */
      var rad = c === 0 ? 0.0008 : 0.0062;
      for (k = 0; k < n; k++) {
        i = perm[k];
        var nx = ox[i] / 31, ny = oy[i] / 31, nz = 1 - Math.abs(nx) - Math.abs(ny);
        if (nz < 0) { var t = -nz; nx += nx >= 0 ? -t : t; ny += ny >= 0 ? -t : t; }
        var l = Math.sqrt(nx * nx + ny * ny + nz * nz) || 1; nx /= l; ny /= l; nz /= l;
        var ux, uy, uz;
        if (Math.abs(nx) < 0.9) { ux = 0; uy = nz; uz = -ny; } else { ux = -nz; uy = 0; uz = nx; }
        l = Math.sqrt(ux * ux + uy * uy + uz * uz) || 1; ux /= l; uy /= l; uz /= l;
        var vx = ny * uz - nz * uy, vy = nz * ux - nx * uz, vz = nx * uy - ny * ux;
        var r = rad * Math.sqrt(rnd()), a = rnd() * 6.2832, ca = Math.cos(a) * r, sa = Math.sin(a) * r;
        pos[o * 3] = bx[i] + ux * ca + vx * sa; pos[o * 3 + 1] = by[i] + uy * ca + vy * sa; pos[o * 3 + 2] = bz[i] + uz * ca + vz * sa;
        att[o * 4] = ox[i]; att[o * 4 + 1] = oy[i]; att[o * 4 + 2] = sh[i]; att[o * 4 + 3] = 0;
        o++;
      }
    }
    return { n: N, pos: pos, att: att };
  }

  function load(url, rawUrl) {
    function get(u) { return fetch(u).then(function (r) { if (!r.ok) throw new Error('brain data ' + r.status); return r.arrayBuffer(); }); }
    if (typeof DecompressionStream !== 'function' || typeof Response !== 'function' || typeof Blob !== 'function') return get(rawUrl);
    return get(url).then(function (buf) {
      var m = new Uint8Array(buf, 0, 2);
      if (m[0] !== 0x1f || m[1] !== 0x8b) return buf;   /* the server already unpacked it */
      return new Response(new Blob([buf]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();
    }).catch(function () { return get(rawUrl); });
  }

  function create(canvas, opt) {
    opt = opt || {};
    var gl = null;
    try { gl = canvas.getContext('webgl', { alpha: true, antialias: false, depth: false, stencil: false, premultipliedAlpha: true }); } catch (e) { gl = null; }
    if (!gl) return null;
    function sh(type, src) { var s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); return gl.getShaderParameter(s, gl.COMPILE_STATUS) ? s : null; }
    var vs = sh(gl.VERTEX_SHADER, VS), fs = sh(gl.FRAGMENT_SHADER, FS);
    if (!vs || !fs) return null;
    var prog = gl.createProgram(); gl.attachShader(prog, vs); gl.attachShader(prog, fs); gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) return null;
    gl.useProgram(prog);
    var U = {};
    ['uTime', 'uAsp', 'uPx', 'uForm', 'uFlash', 'uAlpha', 'uSky', 'uFree', 'uSizeMul', 'uAlphaMul', 'uC', 'uR', 'uPulse', 'uPulseA', 'uHole', 'uTouch'].forEach(function (k) { U[k] = gl.getUniformLocation(prog, k); });
    var A = { pos: gl.getAttribLocation(prog, 'aPos'), att: gl.getAttribLocation(prog, 'aAtt') };
    gl.disable(gl.DEPTH_TEST); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE); gl.clearColor(0, 0, 0, 0);

    var REDUCED = !!opt.reduced, dbg = opt.debug || {}, host = opt.host || canvas.parentNode;
    var N = 0, drawN = 0, ready = false, started = false, inView = true, lost = false, raf = 0, last = 0;
    var time = dbg.time != null ? dbg.time : 0, intro = REDUCED ? 1 : 0, W = 0, H = 0, dpr = 1;
    var mouse = { nx: 0, ny: 0, sx: 0, sy: 0, cx: -1, cy: -1, has: false };
    var touch = { x: 0, y: 0, z: 0, a: 0 }, INTERACTIVE = opt.interactive !== false, TILT = opt.tilt != null ? opt.tilt : 1;
    var pulses = [], pulseBuf = new Float32Array(12), pulseAmp = new Float32Array(3);
    for (var pi = 0; pi < 3; pi++) pulses.push({ x: 0, y: 0, z: 0, t0: -99, dur: 3, next: 2.5 + pi * 2.6 });
    var perfN = 0, perfSum = 0, perfSteps = 0, lastR = null, lastBs = 1, lastCy = 0, lastTouch = -9, touchSlot = 0;

    function resize() {
      var w = canvas.clientWidth, h = canvas.clientHeight;
      if (!w || !h || (w === W && h === H)) return;
      W = w; H = h;
      dpr = Math.max(1, Math.min(window.devicePixelRatio || 1, 2, Math.sqrt(6.2e6 / (W * H))));
      canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr);
      gl.viewport(0, 0, canvas.width, canvas.height);
    }

    function draw(dt) {
      if (!ready || lost) return;
      resize(); if (!W) return;
      var asp = W / H, i, small = W < 760;
      if (started && intro < 1) intro = Math.min(1, intro + dt / 5.2);
      /* a moment of plain night sky, then the stars start to gather */
      var k = cl((intro - 0.09) / 0.91), e = k * k * (3 - 2 * k);
      var Lpx = (small ? Math.min(H * 0.6, W * 1.04) : Math.min(H * 1.0, W * 0.66)) * (opt.size || 1);
      var bs = (Lpx / H) * (0.94 + 0.06 * e), cy = small ? (opt.cySmall != null ? opt.cySmall : 0.16) : (opt.cy != null ? opt.cy : 0.03);

      var mk = 1 - Math.exp(-dt * 6); mouse.sx += (mouse.nx - mouse.sx) * mk; mouse.sy += (mouse.ny - mouse.sy) * mk;

      /* slow waves of activity travelling over the cortex */
      for (i = 0; i < 3; i++) {
        var p = pulses[i], age = time - p.t0;
        if (age > p.dur) {
          if (time > p.next && !REDUCED) {
            var a1 = Math.random() * 6.283, a2 = Math.acos(Math.random() * 1.5 - 0.5);
            p.x = Math.sin(a2) * Math.cos(a1) * 0.7; p.y = Math.cos(a2) * 0.6; p.z = Math.sin(a2) * Math.sin(a1) * 0.9;
            p.t0 = time; p.dur = 3.2 + Math.random() * 1.6; p.next = time + p.dur + 2.5 + Math.random() * 5; age = 0;
          } else { pulseAmp[i] = 0; continue; }
        }
        pulseBuf[i * 4] = p.x; pulseBuf[i * 4 + 1] = p.y; pulseBuf[i * 4 + 2] = p.z; pulseBuf[i * 4 + 3] = age * 0.42;
        pulseAmp[i] = Math.sin(Math.PI * cl(age / p.dur)) * 0.7 * (intro >= 1 ? 1 : 0);
      }

      var yaw = dbg.yaw != null ? dbg.yaw : (-1.08 + 0.42 * Math.sin(time * 0.07) + mouse.sx * 0.10 * TILT + (1 - e) * 0.9);
      var pitch = dbg.pitch != null ? dbg.pitch : (0.12 + 0.04 * Math.sin(time * 0.05 + 1.0) + mouse.sy * 0.05 * TILT);

      gl.uniform1f(U.uTime, time); gl.uniform1f(U.uAsp, asp);
      gl.uniform1f(U.uForm, opt.skyOnly ? 0 : (dbg.form != null ? dbg.form : e)); /* skyOnly: the points never gather into the brain */
      gl.uniform1f(U.uFlash, opt.skyOnly ? 0 : cl((1 - intro) * 6));
      gl.uniform1f(U.uSky, opt.sky != null ? opt.sky : 0.75);
      gl.uniform1f(U.uFree, opt.skyOnly ? 1.01 : (opt.freeStars != null ? opt.freeStars : 700) * Math.min(1.5, Math.max(0.4, W * H / 1.3e6)) / drawN);
      gl.uniform3f(U.uC, 0, cy, bs);
      lastR = rot(yaw, pitch, -0.03); lastBs = bs; lastCy = cy;
      gl.uniformMatrix3fv(U.uR, false, lastR);
      gl.uniform4fv(U.uPulse, pulseBuf); gl.uniform3fv(U.uPulseA, pulseAmp);
      /* the light under the pointer: where the pointer meets the surface, re-projected every frame so it never trails */
      var tgt = 0;
      if (mouse.has && INTERACTIVE && !REDUCED && intro >= 1) {
        var rc = canvas.getBoundingClientRect();
        var ox = (((mouse.cx - rc.left) - W / 2) / (H / 2)) / bs, oy = ((-((mouse.cy - rc.top) - H / 2) / (H / 2)) - cy) / bs;
        var kk = 1 - (ox / 0.95) * (ox / 0.95) - (oy / 0.78) * (oy / 0.78);
        if (kk > 0.03 && mouse.cy >= rc.top && mouse.cy <= rc.bottom) {
          var oz = Math.sqrt(kk) * 0.75, m = lastR;
          var tx = m[0] * ox + m[1] * oy + m[2] * oz, ty = m[3] * ox + m[4] * oy + m[5] * oz, tz = m[6] * ox + m[7] * oy + m[8] * oz;
          if (touch.a < 0.02) { touch.x = tx; touch.y = ty; touch.z = tz; }
          else { var tk = 1 - Math.exp(-dt * 22); touch.x += (tx - touch.x) * tk; touch.y += (ty - touch.y) * tk; touch.z += (tz - touch.z) * tk; }
          tgt = 1;
        }
      }
      touch.a += (tgt - touch.a) * (1 - Math.exp(-dt * (tgt ? 7 : 3)));
      gl.uniform4f(U.uTouch, touch.x, touch.y, touch.z, touch.a * (opt.touchGain != null ? opt.touchGain : 1));
      var hole = opt.hole || [0.5, 0.3, 0, 0];
      gl.uniform4f(U.uHole, hole[0] * bs, hole[1] * bs, hole[2] * bs, hole[3]);
      /* brightness stays the same whatever the size on screen, the pixel density or the point budget */
      var sB = Math.max(0.6, Math.min(1.5, Math.sqrt(Lpx * Lpx / drawN) * 0.8));
      gl.uniform1f(U.uAlpha, Math.max(0.02, Math.min(0.95, (opt.gain || 1) * 0.40 * (Lpx * Lpx / drawN) / (sB * sB))));
      gl.uniform1f(U.uPx, dpr * sB);

      gl.clear(gl.COLOR_BUFFER_BIT);
      gl.uniform1f(U.uSizeMul, 1); gl.uniform1f(U.uAlphaMul, 1);
      gl.drawArrays(gl.POINTS, 0, drawN);
      /* soft glow: a sparse sample of the same points drawn large and faint */
      var gN = Math.min(drawN, Math.max(5000, Math.round(drawN * 0.03)));
      gl.uniform1f(U.uSizeMul, 10); gl.uniform1f(U.uAlphaMul, (opt.bloom != null ? opt.bloom : 1) * 0.0010 * drawN / gN);
      gl.drawArrays(gl.POINTS, 0, gN);
    }

    function frame(now) {
      raf = requestAnimationFrame(frame);
      var rawDt = now - last, dt = Math.min(0.05, rawDt / 1000); last = now;
      if (dbg.time == null) time += dt;
      if (perfSteps < 3 && intro > 0.3) {
        perfN++; perfSum += rawDt;
        if (perfN === 50) { if (perfSum / 50 > 24 && drawN > 60000) drawN = Math.round(drawN * 0.6); perfN = 0; perfSum = 0; perfSteps++; }
      }
      draw(dt);
    }
    var paused = false, dens = 1;
    function play() { if (raf || !ready || !started || lost || paused || !inView || document.hidden) return; if (REDUCED) { draw(0); return; } last = performance.now(); raf = requestAnimationFrame(frame); }
    function stop() { if (raf) { cancelAnimationFrame(raf); raf = 0; } }

    /* skyOnly: a few thousand drifting points, generated here, no brain file is downloaded */
    function skyData(n) {
      var pos = new Float32Array(n * 3), att = new Int8Array(n * 4), i;
      for (i = 0; i < n * 3; i++) pos[i] = Math.random() * 2 - 1;
      return { n: n, pos: pos, att: att };
    }
    (opt.skyOnly ? Promise.resolve(null) : load(opt.src, opt.srcRaw)).then(function (buf) {
      var d = buf ? decode(buf, opt.copies || 1) : skyData(opt.skyPoints || 2600);
      N = d.n; drawN = Math.max(1, Math.round(N * dens));
      var b1 = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b1); gl.bufferData(gl.ARRAY_BUFFER, d.pos, gl.STATIC_DRAW);
      gl.enableVertexAttribArray(A.pos); gl.vertexAttribPointer(A.pos, 3, gl.FLOAT, false, 0, 0);
      var b2 = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b2); gl.bufferData(gl.ARRAY_BUFFER, d.att, gl.STATIC_DRAW);
      gl.enableVertexAttribArray(A.att); gl.vertexAttribPointer(A.att, 4, gl.BYTE, true, 0, 0);
      ready = true; canvas.classList.add('is-ready'); play();
    }).catch(function () { if (opt.onFail) opt.onFail(); });

    window.addEventListener('pointermove', function (e) {
      if (e.pointerType && e.pointerType !== 'mouse') return;
      mouse.nx = e.clientX / Math.max(1, window.innerWidth) - 0.5; mouse.ny = e.clientY / Math.max(1, window.innerHeight) - 0.5;
      mouse.cx = e.clientX; mouse.cy = e.clientY; mouse.has = true;
      /* a slow ripple leaves the lit spot now and then */
      if (!ready || REDUCED || !INTERACTIVE || !inView || intro < 1 || touch.a < 0.6 || time - lastTouch < 4.5) return;
      var pp = pulses[touchSlot++ % 3];
      pp.x = touch.x; pp.y = touch.y; pp.z = touch.z;
      pp.t0 = time; pp.dur = 2.8; pp.next = time + pp.dur + 3 + Math.random() * 4; lastTouch = time;
    }, { passive: true });
    document.documentElement.addEventListener('mouseleave', function () { mouse.has = false; });
    window.addEventListener('blur', function () { mouse.has = false; });
    if ('IntersectionObserver' in window && host) {
      new IntersectionObserver(function (en) { inView = en[0].isIntersecting; if (inView) play(); else stop(); }, { threshold: 0 }).observe(host);
    }
    document.addEventListener('visibilitychange', function () { if (document.hidden) stop(); else play(); });
    window.addEventListener('resize', function () { if (REDUCED && ready && started) draw(0); });
    canvas.addEventListener('webglcontextlost', function (e) { e.preventDefault(); lost = true; stop(); });

    return {
      start: function () { if (started) return; started = true; play(); },
      /* for pages that hide the brain for a while (the quiz, while the questions are on screen) */
      pause: function () { paused = true; stop(); },
      resume: function () { paused = false; play(); },
      /* draw only a share of the points (0..1): used to thin the sky out behind overlays */
      density: function (f) { dens = Math.max(0, Math.min(1, f)); if (N) drawN = Math.max(1, Math.round(N * dens)); if (REDUCED && ready && started) draw(0); },
      info: function () { return { n: N, drawN: drawN, dpr: dpr, ready: ready, intro: intro }; }
    };
  }

  return { create: create };
})();
