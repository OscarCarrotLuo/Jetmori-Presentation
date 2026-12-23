/* Flylogue — the real earth, for the black look.
   The ground under the globe (globe.js), the journey (journey.js) and the Atlas's maps (atlas.js), from satellite pictures:
   the land by day, the cities' lights by night, the clouds (earth/, made by tools/make_earth.py). Lit by the sun where it
   stands at a given moment, so day and night fall as they do then.
   One WebGL canvas, kept off the page: each picture is drawn on it and copied to the 2D canvas that asked, which draws its
   routes and names over it as ever. Two ways to see the earth:
     globe   what globe.js's projection shows: an orthographic globe, on to the flat map round a centre it unfolds into
     camera  in perspective, from a point above the ground */
(function () {
  'use strict';
  const D2R = Math.PI / 180;

  const FRAG = `#version 300 es
precision highp float;
precision highp int;
uniform int mode; uniform vec4 view; /* the box: x, y, height in px, px to a CSS px */
uniform vec4 disc; uniform vec2 at, unfold; /* globe: centre, radius, tilt; longitude and latitude; share unfolded, reach */
uniform vec3 eye, fwd, rgt, up, lens; /* camera; focal length and centre */
uniform vec3 sun; uniform vec4 look; /* share shown, the dark side's own light, stars, clouds */
uniform sampler2D day, night, cloud, over; uniform float cover; /* a picture laid on the ground: 0 none, 1 longitude by latitude, else a disc round the North Pole, this many radians to its edge */
out vec4 o;
const float PI = 3.14159265;
const vec3 AIR = vec3(.66, .76, .92);

vec3 turn(vec3 p) { /* from the view to the earth */
  float cp = cos(at.y), sp = sin(at.y), cl = cos(at.x), sl = sin(at.x), y = p.y * cp + p.z * sp, z = p.z * cp - p.y * sp;
  return vec3(p.x * cl + z * sl, y, z * cl - p.x * sl);
}
vec4 tex(sampler2D s, vec2 uv, vec4 d, float k) { return textureGrad(s, uv, d.xy * k, d.zw * k); }
/* the ground at n, seen from v; flat: no air over it */
vec3 ground(vec3 n, vec3 v, float flatly) {
  vec2 uv = vec2(atan(n.x, n.z) / (2. * PI) + .5, .5 - asin(clamp(n.y, -1., 1.)) / PI), ub = vec2(fract(uv.x + .5) - .5, uv.y);
  vec2 a = dFdx(uv), b = dFdy(uv); float ax = dFdx(ub.x), bx = dFdy(ub.x);
  if (abs(ax) < abs(a.x)) a.x = ax; if (abs(bx) < abs(b.x)) b.x = bx; /* across the date line */
  vec4 d = vec4(a, b);
  float mu = dot(sun, sun) < .5 ? -1. : dot(n, sun), lit = max(mu, 0.), isday = smoothstep(-.11, .12, mu);
  vec3 land = tex(day, uv, d, 1.).rgb;
  float lum = dot(land, vec3(.3, .55, .15)), sea = 1. - smoothstep(.05, .12, max(land.r, land.g));
  float c = tex(cloud, uv, d, 1.).r * look.w;
  vec3 east = normalize(vec3(n.z, 0., -n.x) + 1e-5), north = cross(n, east);
  float under = tex(cloud, uv + vec2(dot(sun, east), -dot(sun, north)) * .0022, d, 1.).r * look.w; /* the clouds' shadows */
  vec3 h = normalize(sun + v);
  vec3 bright = land * (.05 + 1.12 * pow(lit, .75)) * (1. - under * .45) + vec3(1., .9, .76) * pow(max(dot(n, h), 0.), 70.) * sea * .42 * lit;
  bright = mix(bright, vec3(.93, .94, .96) * (.05 + .95 * pow(lit, .7)), c * .88);
  bright *= mix(vec3(1.28, .76, .48), vec3(1.), smoothstep(.0, .30, mu)); /* low sun, warm light */
  float l = pow(tex(night, uv, d, 1.).r, 1.25), halo = tex(night, uv, d, 9.).r;
  vec3 dark = vec3(1., .77, .47) * (l * 1.2 + halo * .45) * (1. - c * .6) + vec3(.72, .78, .88) * (lum * look.y * (1. - sea) + c * look.y * .22 + .004);
  vec3 col = mix(dark, bright, isday);
  if (cover > 0.) {
    float r = cover == 1. ? 0. : (.5 - asin(clamp(n.y, -1., 1.)) / PI) * PI / cover, a = atan(n.x, n.z);
    vec4 t = cover == 1. ? textureGrad(over, uv, d.xy, d.zw) : r < 1. ? texture(over, .5 + .5 * r * vec2(sin(a), cos(a))) : vec4(0.);
    col = mix(col, t.rgb, t.a);
  }
  float rim = clamp(1. - dot(n, v), 0., 1.), air = (pow(rim, 2.6) * .85 + pow(rim, 9.) * .6) * smoothstep(-.28, .34, mu) + pow(rim, 5.) * .07;
  return col + AIR * air * (1. - flatly) * (1. - col * .6);
}
float hash(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
/* space: the air's glow past the limb (h: how high above it, in radii; m: the limb there), and a few stars */
vec4 space(vec2 px, float h, vec3 m, float flatly) {
  float s = dot(sun, sun) < .5 ? 0. : smoothstep(-.3, .42, dot(m, sun)), g = (exp(-h * 46.) * .78 + exp(-h * 13.) * .24) * s * (1. - flatly) + exp(-h * 60.) * .05 * (1. - flatly);
  vec2 q = px / 34., id = floor(q), f = fract(q) - .5; float r = hash(id);
  vec2 off = vec2(hash(id + 7.), hash(id + 19.)) * .7 - .35;
  float star = r > .72 ? smoothstep(.045 * (r - .4) * 2., 0., length(f - off)) * (r - .62) * 1.7 * look.z * (1. - g) : 0.;
  return vec4(AIR * g + vec3(star), clamp(g + star, 0., 1.));
}
void main() {
  vec2 p = vec2(gl_FragCoord.x, view.z - gl_FragCoord.y) / view.w + view.xy;
  vec4 c = vec4(0.);
  if (mode == 0) {
    float x = (p.x - disc.x) / disc.z, y = disc.w - (p.y - disc.y) / disc.z, r = length(vec2(x, y)), m = unfold.x;
    float u = min(r, .99999), cc = m > 0. ? (1. - m) * asin(u) + m * unfold.y * u : asin(u), k = u > 1e-5 ? sin(cc) / u : 1.;
    vec3 n = turn(normalize(vec3(x * k, y * k, cos(cc)))), v = mix(turn(vec3(0., 0., 1.)), n, m); /* worked out everywhere: its derivatives need neighbours */
    vec3 g = ground(n, normalize(v), m);
    float edge = smoothstep(1. + .7 / (disc.z * view.w), 1. - .9 / (disc.z * view.w), r);
    vec4 s = space(p, max(0., r - 1.), turn(vec3(vec2(x, y) / max(r, 1e-5), 0.)), m);
    c = mix(s, vec4(g, 1.), edge);
  } else {
    vec3 d = normalize(fwd + rgt * ((p.x - lens.y) / lens.x) + up * ((lens.z - p.y) / lens.x));
    float q = dot(eye, d), e = dot(eye, eye), k = q * q - e + 1.;
    vec3 n = normalize(eye + d * (-q - sqrt(max(k, 0.))));
    vec3 g = ground(n, -d, 0.);
    float far = sqrt(max(e - q * q, 0.)), w = fwidth(far);
    vec4 s = space(p, max(0., far - 1.), normalize(eye - d * q), 0.);
    c = q < 0. ? mix(s, vec4(g, 1.), smoothstep(w, -w, far - 1.)) : s;
  }
  o = vec4(min(c.rgb, 1.), c.a) * look.x;
}`;
  const VERT = `#version 300 es
in vec2 p; void main() { gl_Position = vec4(p, 0., 1.); }`;

  let gl = null, canvas = null, U = {}, state = 0, waiting = []; // state: 0 not asked for, 1 on its way, 2 ready, -1 can't be had
  const shader = (type, src) => { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s)); return s; };
  function build() {
    const prog = gl.createProgram();
    gl.attachShader(prog, shader(gl.VERTEX_SHADER, VERT)); gl.attachShader(prog, shader(gl.FRAGMENT_SHADER, FRAG)); gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(prog));
    gl.useProgram(prog);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    const a = gl.getAttribLocation(prog, 'p'); gl.enableVertexAttribArray(a); gl.vertexAttribPointer(a, 2, gl.FLOAT, false, 0, 0);
    U = {}; for (const n of ['mode', 'view', 'disc', 'at', 'unfold', 'eye', 'fwd', 'rgt', 'up', 'lens', 'sun', 'look', 'cover', 'day', 'night', 'cloud', 'over']) U[n] = gl.getUniformLocation(prog, n);
  }
  const pictures = () => window.EARTH ? Promise.resolve(window.EARTH) : (pictures.p = pictures.p || new Promise((ok, no) => { const s = document.createElement('script'); s.src = 'assets/earth-pictures.js'; s.onload = () => ok(window.EARTH); s.onerror = no; document.head.append(s); }));
  async function picture(name, unit, colour) {
    const img = new Image(); img.src = (await pictures())[name]; await img.decode();
    const max = gl.getParameter(gl.MAX_TEXTURE_SIZE), aniso = gl.getExtension('EXT_texture_filter_anisotropic');
    let from = img;
    if (img.naturalWidth > max) { from = document.createElement('canvas'); from.width = max; from.height = max / 2; from.getContext('2d').drawImage(img, 0, 0, max, max / 2); }
    gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
    gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);
    if (colour) gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, from); else gl.texImage2D(gl.TEXTURE_2D, 0, gl.R8, gl.RED, gl.UNSIGNED_BYTE, from);
    gl.generateMipmap(gl.TEXTURE_2D);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    if (aniso) gl.texParameteri(gl.TEXTURE_2D, aniso.TEXTURE_MAX_ANISOTROPY_EXT, 4);
    gl.uniform1i(U[name], unit);
  }
  /* a canvas or picture to lay on the ground, kept on the graphics side until it changes (its own `stamp`) */
  const laid = new Map();
  function lay(src) {
    gl.activeTexture(gl.TEXTURE3);
    let t = laid.get(src);
    if (t && t.stamp === src.stamp) { gl.bindTexture(gl.TEXTURE_2D, t.tex); return; }
    if (!t) laid.set(src, (t = { tex: gl.createTexture() }));
    t.stamp = src.stamp;
    gl.bindTexture(gl.TEXTURE_2D, t.tex);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, src);
    gl.generateMipmap(gl.TEXTURE_2D);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  }
  async function load() {
    if (state) return;
    state = 1;
    try {
      if (!canvas) {
        canvas = document.createElement('canvas');
        gl = canvas.getContext('webgl2', { alpha: true, premultipliedAlpha: true, antialias: false, depth: false, stencil: false, powerPreference: 'high-performance' });
        if (!gl) throw new Error('no WebGL 2');
        canvas.addEventListener('webglcontextlost', (e) => { e.preventDefault(); state = 3; });
        canvas.addEventListener('webglcontextrestored', () => { state = 0; load(); });
      }
      build(); laid.clear(); gl.uniform1i(U.over, 3);
      await Promise.all([picture('day', 0, true), picture('night', 1), picture('cloud', 2)]);
      state = 2; Earth.since = performance.now();
      waiting.forEach((fn) => fn());
    } catch (e) { console.warn('earth', e); state = -1; waiting.forEach((fn) => fn()); }
  }

  const Earth = {
    on: false, // the black look is on (app.js)
    since: 0, // when it came in, for a fade
    get ready() { return state === 2; },
    /* it can't be had here: those who ask draw their dots instead */
    get none() { return state === -1; },
    load,
    onReady(fn) { waiting.push(fn); },

    /* where the sun stands overhead at a moment (ms), as a unit vector of the earth's: good to a fraction of a degree */
    sun(ms) {
      const d = ms / 864e5 - 10957.5, g = (357.529 + 0.98560028 * d) * D2R, q = 280.459 + 0.98564736 * d; // days since 2000-01-01 12:00 UTC
      const l = (q + 1.915 * Math.sin(g) + 0.02 * Math.sin(2 * g)) * D2R, e = 23.439 * D2R;
      const dec = Math.asin(Math.sin(e) * Math.sin(l)), ra = Math.atan2(Math.cos(e) * Math.sin(l), Math.cos(l)) / D2R;
      const lon = (ra - (280.46061837 + 360.98564736629 * d)) * D2R; // its longitude: right ascension less the sidereal time
      return [Math.cos(dec) * Math.sin(lon), Math.sin(dec), Math.cos(dec) * Math.cos(lon)];
    },

    /* draw on ctx (its transform: dpr px to a CSS px), over the box [x, y, w, h]. v: the view,
         { disc: [cx, cy, R, pan], at: [lon, lat]°, unfold: [m, C] }  or  { eye, fwd, right, up, lens: [f, cx, cy] }
       o: sun (a unit vector; none: night all round), alpha, dark (the night side's own light), stars, clouds, over (a canvas to lay
       on the ground) and cover (how it lies: 1, or a polar disc's reach in radians) */
    paint(ctx, dpr, [x, y, w, h], v, o = {}) {
      if (state !== 2) return false;
      const W = Math.ceil(w * dpr), H = Math.ceil(h * dpr);
      if (W < 1 || H < 1) return true;
      if (canvas.width < W || canvas.height < H) { canvas.width = Math.max(canvas.width, W); canvas.height = Math.max(canvas.height, H); }
      if (o.over) lay(o.over);
      gl.uniform1f(U.cover, o.over ? o.cover : 0);
      gl.viewport(0, 0, W, H);
      gl.disable(gl.BLEND);
      gl.uniform4f(U.view, x, y, H, dpr);
      gl.uniform3f(U.sun, ...(o.sun || [0, 0, 0]));
      gl.uniform4f(U.look, o.alpha ?? 1, o.dark ?? 0.2, o.stars ?? 1, o.clouds ?? 1);
      if (v.disc) { gl.uniform1i(U.mode, 0); gl.uniform4f(U.disc, ...v.disc); gl.uniform2f(U.at, v.at[0] * D2R, v.at[1] * D2R); gl.uniform2f(U.unfold, ...(v.unfold || [0, 1])); }
      else { gl.uniform1i(U.mode, 1); gl.uniform3f(U.eye, ...v.eye); gl.uniform3f(U.fwd, ...v.fwd); gl.uniform3f(U.rgt, ...v.right); gl.uniform3f(U.up, ...v.up); gl.uniform3f(U.lens, ...v.lens); }
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      ctx.drawImage(canvas, 0, canvas.height - H, W, H, x, y, W / dpr, H / dpr);
      return true;
    },
  };
  window.Earth = Earth;
})();
