/* Flylogue — the journey: the aircraft seen from behind and above, flying its route over the dotted earth, as on an
   airline's map screen.
   The earth is the same halftone as the globe's (globe.js): a screen-space grid of dots, each sized from the land under
   it. Here the view is a camera on the aircraft's own orbit, so each dot's ray is cut with the sphere in perspective.
   In the black look it is the real earth instead (earth.js), with the sun where it stands at that point of the flight.
   The aircraft is a small solid model in its airline's colours, always in the middle; the earth turns under it. It and
   its height are far out of scale, or neither would be seen.
   One Journey draws into one box at a time: the card on the Aircraft page, or the whole window */
(function () {
  'use strict';
  const D2R = Math.PI / 180, RE = 6371.0088;
  const FONT = (px) => `700 ${px}px "Helvetica Neue", "Inter Tight", Helvetica, Arial, sans-serif`;
  const HOT = '#ff4d1f', LOOP = 30000, REST = 1700; // ms: the flight end to end, and the pause at each end

  /* land, at half a degree (the Atlas's countries) */
  let LAND = null;
  function land() {
    if (LAND) return LAND;
    const C = window.COUNTRIES, w = C.w, h = C.h, m = new Uint8Array(w * h), bin = atob(C.runs);
    for (let i = 0, at = 0; i < bin.length; i += 3) { const n = bin.charCodeAt(i + 1) | (bin.charCodeAt(i + 2) << 8); if (bin.charCodeAt(i)) m.fill(1, at, at + n); at += n; }
    return (LAND = { w, h, m });
  }
  function isLand(lon, lat) {
    const { w, h, m } = land();
    let u = ((lon + Math.PI) / (2 * Math.PI)) * w - 0.5, v = (0.5 - lat / Math.PI) * h - 0.5;
    if (u < 0) u += w; if (v < 0) v = 0; if (v > h - 1.001) v = h - 1.001;
    const x0 = Math.floor(u), y0 = Math.floor(v), fx = u - x0, fy = v - y0, xa = x0 % w, xb = (x0 + 1) % w;
    return (m[y0 * w + xa] * (1 - fx) + m[y0 * w + xb] * fx) * (1 - fy) + (m[(y0 + 1) * w + xa] * (1 - fx) + m[(y0 + 1) * w + xb] * fx) * fy;
  }

  /* ── vectors ── */
  const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  const mul = (a, k) => [a[0] * k, a[1] * k, a[2] * k];
  const add = (a, b, k = 1) => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k];
  const norm = (a) => mul(a, 1 / (Math.hypot(a[0], a[1], a[2]) || 1));
  const vec = (lon, lat) => { const l = lon * D2R, p = lat * D2R; return [Math.cos(p) * Math.sin(l), Math.sin(p), Math.cos(p) * Math.cos(l)]; };
  const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
  const smooth = (x) => { const t = clamp(x, 0, 1); return t * t * (3 - 2 * t); };
  const lerp = (a, b, t) => a + (b - a) * t;

  /* ── the aircraft: length 1, nose to +x, right wing to +y, up +z. Parts in the order they cover each other from above ── */
  const RINGS = [[0.5, 0.003, -0.014], [0.488, 0.019, -0.011], [0.462, 0.034, -0.006], [0.42, 0.046, -0.002], [0.35, 0.053, 0], [0.1, 0.053, 0], [-0.2, 0.053, 0],
    [-0.3, 0.047, 0.005], [-0.4, 0.031, 0.015], [-0.47, 0.016, 0.025], [-0.5, 0.005, 0.029]];
  const tube = (rings, n, y = 0) => {
    const out = [];
    for (let i = 0; i + 1 < rings.length; i++) for (let k = 0; k < n; k++) {
      const p = (r, a) => [r[0], y + Math.cos(a) * r[1], r[2] + Math.sin(a) * r[1]], a = (k / n) * 2 * Math.PI, b = ((k + 1) / n) * 2 * Math.PI;
      out.push([p(rings[i], a), p(rings[i], b), p(rings[i + 1], b), p(rings[i + 1], a)]);
    }
    return out;
  };
  const both = (f) => [f, f.map(([x, y, z]) => [x, -y, z])];
  const MODEL = {
    engines: [0.165, -0.165].map((y) => ({ side: y, faces: tube([[0.105, 0.024, -0.072], [0.09, 0.0285, -0.072], [0.04, 0.0285, -0.071], [-0.005, 0.019, -0.069], [-0.02, 0.012, -0.068]], 18, y) })),
    wings: [...both([[0.14, 0.04, -0.026], [0.0, 0.17, -0.012], [-0.085, 0.17, -0.012], [-0.095, 0.04, -0.026]]), ...both([[0.0, 0.17, -0.012], [-0.165, 0.455, 0.018], [-0.205, 0.455, 0.018], [-0.085, 0.17, -0.012]])],
    tips: both([[-0.165, 0.455, 0.018], [-0.205, 0.478, 0.062], [-0.222, 0.478, 0.062], [-0.205, 0.455, 0.018]]),
    tail: both([[-0.385, 0.018, 0.024], [-0.475, 0.175, 0.04], [-0.505, 0.175, 0.04], [-0.465, 0.012, 0.026]]),
    body: tube(RINGS, 32),
    fin: [[-0.3, 0, 0.044], [-0.345, 0, 0.062], [-0.452, 0, 0.212], [-0.505, 0, 0.212], [-0.468, 0, 0.034]],
  };
  const rgb = (hex) => { const n = parseInt(hex.slice(1), 16); return [n >> 16, (n >> 8) & 255, n & 255]; };
  const tone = (c, k) => `rgb(${c.map((x) => Math.round(clamp(k <= 1 ? x * k : x + (255 - x) * (k - 1), 0, 255))).join()})`;

  class Journey {
    /* look: the colours of the place it is drawn in: { ground (behind it all), land, sea, space, line, text, shade } */
    constructor(canvas, look) {
      this.canvas = canvas; this.ctx = canvas.getContext('2d'); this.look = look;
      this.on = false; this.t = 0; this.at = 0; this.yaw = this.pitch = 0; this.zoom = 1; this.hold = 0; this.q = 1;
      this.reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      this.tick = (now) => { if (!this.on) return; this.step(now); this.draw(now); if (this.onFrame) this.onFrame(this.t); this.raf = requestAnimationFrame(this.tick); };
    }
    /* r: { a: [lon, lat], b: [lon, lat], from, to, dep, arr (ms, for its day and night), live: its progress now while in the air (a function), colors: { body, tail, engine, winglet } } */
    set(r) {
      const key = [r.a, r.b].join();
      if (this.key !== key) { this.t = 0; this.at = 0; this.vis = 0; this.yaw = this.pitch = 0; this.zoom = 1; }
      this.key = key; this.r = r;
      this.va = vec(...r.a); this.vb = vec(...r.b);
      this.d = Math.max(0.004, Math.acos(clamp(dot(this.va, this.vb), -1, 1)));
      // the plane the route lies in (two places opposite each other have no single one: over the pole then)
      let n = cross(this.va, this.vb); if (Math.hypot(...n) < 1e-6) n = cross(this.va, [0, 1, 0]);
      this.n = norm(n); this.e = cross(this.n, this.va);
      this.far = clamp(0.3 + this.d * 0.4, 0.34, 1.05); // how far the camera stays, in earth radii
      this.high = this.far * 0.05;
    }
    start() { if (this.on || !this.r) return; this.on = true; this.last = performance.now(); this.raf = requestAnimationFrame(this.tick); }
    stop() { this.on = false; cancelAnimationFrame(this.raf); }
    size() {
      const w = this.canvas.clientWidth, h = this.canvas.clientHeight, dpr = Math.min(window.devicePixelRatio || 1, 2);
      if (w !== this.w || h !== this.h) { this.w = w; this.h = h; this.canvas.width = w * dpr; this.canvas.height = h * dpr; this.dpr = dpr; }
      return w > 0 && h > 0;
    }
    /* the clock: in the air the true place, else the flight over and over. A finger on the track holds it (seek) */
    step(now) {
      const dt = Math.min(60, now - this.last); this.last = now; this.dt = dt;
      // left alone, the camera comes back behind the aircraft
      if (!this.held && now > this.hold && (this.yaw || this.pitch || this.zoom !== 1)) {
        const k = Math.exp(-dt / 500); this.yaw *= k; this.pitch *= k; this.zoom = 1 + (this.zoom - 1) * k;
        if (Math.abs(this.yaw) + Math.abs(this.pitch) + Math.abs(this.zoom - 1) < 0.002) { this.yaw = this.pitch = 0; this.zoom = 1; }
      }
      this.vis = Math.min(1, (this.vis || 0) + dt / 700);
      if (this.seeking) return;
      if (this.r.live && !this.free) { this.t = this.r.live(); return; }
      if (this.reduced) { if (!this.free) this.t = 0.5; return; }
      this.at += dt;
      const all = LOOP + REST * 2;
      if (this.at > all) { this.at = 0; this.vis = 0; }
      const x = clamp((this.at - REST) / LOOP, 0, 1);
      const a = 0.08, k = 1 / (1 - a); // it gathers speed and slows
      this.t = x < a ? x * x * k / (2 * a) : x > 1 - a ? 1 - (1 - x) * (1 - x) * k / (2 * a) : (x - a / 2) * k;
    }
    /* a finger round the aircraft (pixels), two fingers nearer or farther (a factor) */
    turn(dx, dy) {
      this.yaw -= dx / 130; this.pitch = clamp(this.pitch + dy / 180, -30 * D2R, 46 * D2R); this.hold = performance.now() + 5000;
      if (Math.abs(this.yaw) > Math.PI) this.yaw -= Math.sign(this.yaw) * 2 * Math.PI;
    }
    near(k) { this.zoom = clamp(this.zoom * k, 0.5, Math.max(1.6, 2.6 / this.far)); this.hold = performance.now() + 5000; }
    seek(t) { this.free = true; this.t = clamp(t, 0, 1); this.at = REST + this.t * LOOP; }

    /* a place along the route: s in radians from the start, h above the ground */
    along(s, h) { const c = Math.cos(s), k = Math.sin(s), r = 1 + h; return [(this.va[0] * c + this.e[0] * k) * r, (this.va[1] * c + this.e[1] * k) * r, (this.va[2] * c + this.e[2] * k) * r]; }
height(t) { return this.high * (0.1 + 0.9 * (1 - (2 * t - 1) ** 4)); }

    /* the camera, for a box w × h whose middle the aircraft holds */
    look3(w, h, now) {
      const s = this.t * this.d, p = this.along(s, 0), up = norm(p), fwd = cross(this.n, up), side = cross(fwd, up); // side: to its right
      const at = this.along(s, this.height(this.t)), drift = this.reduced ? 0 : Math.sin(now / 9000);
      const yaw = (26 + drift * 16) * D2R + this.yaw, pitch = clamp(38 * D2R + this.pitch, 6 * D2R, 84 * D2R), far = this.far * this.zoom;
      const back = add(mul(fwd, -Math.cos(yaw)), side, Math.sin(yaw)), eye = add(at, add(mul(back, Math.cos(pitch)), up, Math.sin(pitch)), far);
      const F = norm(add(at, eye, -1)), R = norm(cross(F, up)), U = cross(R, F);
      // opening out of its card (from: the card's camera), or at home in its box
      const b = this.from, q = this.q, f = Math.min(w, h * 1.5) * 1.08, big = h > 420 ? 0.42 : 0.34;
      return { eye, F, R, U, f: b ? lerp(b.f, f, q) : f, cx: b ? lerp(b.cx, w / 2, q) : w / 2, cy: b ? lerp(b.cy, h / 2, q) : h / 2, size: b ? lerp(0.34, big, q) : big, at, up, fwd, side, far, w, h };
    }
    put(c, p) { const v = add(p, c.eye, -1), z = dot(v, c.F); return z < 0.01 ? null : [c.cx + (c.f * dot(v, c.R)) / z, c.cy - (c.f * dot(v, c.U)) / z, z]; }
    /* behind the earth? */
    hidden(c, p) { const v = add(p, c.eye, -1), k = -dot(c.eye, v) / dot(v, v); return k > 0 && k < 1 && Math.hypot(...add(c.eye, v, k)) < 0.9995; }

    draw(now) {
      if (!this.r || !this.size()) return;
      const x = this.ctx, w = this.w, h = this.h, L = this.look;
      x.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
      x.clearRect(0, 0, w, h);
      const c = this.look3(w, h, now);
      this.ground(x, c);
      if (this.cities) this.towns(x, c, L);
      this.plane(x, c, L, true); // its shadow, under the route's names
      this.route(x, c, L);
      this.plane(x, c, L);
    }

    ground(x, c) {
      const L = this.look, { w, h, eye, F, R, U, f, cx, cy } = c, s = clamp(w / 70, 6, 9), shown = smooth(this.vis), floor = h - (this.foot || 0), E = window.Earth;
      if (E.on && !E.none) {
        const { dep, arr } = this.r, sun = E.sun(dep != null && arr > dep ? dep + (arr - dep) * this.t : Date.now());
        E.paint(x, this.dpr, [0, 0, w, h], { eye, fwd: F, right: R, up: U, lens: [f, cx, cy] }, { sun, alpha: shown });
        if (this.foot) { // above the figures at the foot it fades out
          const g = x.createLinearGradient(0, floor - 90, 0, floor + 20); g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(0,0,0,.92)');
          x.globalCompositeOperation = 'destination-out'; x.fillStyle = g; x.fillRect(0, floor - 90, w, h); x.globalCompositeOperation = 'source-over';
        }
        return;
      }
      const land = new Path2D(), sea = new Path2D(), out = new Path2D(), ee = dot(eye, eye) - 1;
      // whole dots only, the grid centred on the aircraft
      for (let py = (cy % s + s) % s; py < h; py += s) {
        // above the figures at the foot (foot: their height) the print fades out, dot by dot
        const vis = shown * (this.foot ? smooth((floor - py) / 60) : 1);
        if (py < s * 0.5 || py > h - s * 0.5 || vis < 0.04) continue;
        for (let px = (cx % s + s) % s; px < w; px += s) {
          if (px < s * 0.5 || px > w - s * 0.5) continue;
          const a = (px - cx) / f, b = (cy - py) / f, k = 1 / Math.sqrt(1 + a * a + b * b);
          const dx = (F[0] + R[0] * a + U[0] * b) * k, dy = (F[1] + R[1] * a + U[1] * b) * k, dz = (F[2] + R[2] * a + U[2] * b) * k;
          const q = eye[0] * dx + eye[1] * dy + eye[2] * dz, disc = q * q - ee;
          if (disc <= 0 || q >= 0) { const r = s * 0.075 * vis; out.rect(px - r, py - r, r * 2, r * 2); continue; }
          const root = Math.sqrt(disc), t = -q - root, X = eye[0] + dx * t, Y = eye[1] + dy * t, Z = eye[2] + dz * t;
          const v = isLand(Math.atan2(X, Z), Math.asin(clamp(Y, -1, 1))), shade = (0.42 + 0.58 * Math.min(1, root * 1.5)) * vis; // root: how squarely the ground is seen
          if (v > 0.08) { const r = s * (0.13 + 0.29 * v) * shade; land.moveTo(px + r, py); land.arc(px, py, r, 0, 6.2832); }
          else { const r = s * 0.1 * shade; sea.rect(px - r, py - r, r * 2, r * 2); }
        }
      }
      x.fillStyle = L.space; x.fill(out);
      x.fillStyle = L.sea; x.fill(sea);
      x.fillStyle = L.land; x.fill(land);
    }

    /* the big cities in view (cities: [{ lon, lat, name }], the biggest first): a small dot and the name, as many as there is room
       for, none over another, the aircraft, the airports' names or the type over the map (avoid: boxes in pixels). Near the rim,
       where the ground is seen edge on, none. The nearer the camera, the smaller the cities it names (top: how far down the list it
       goes). A name that comes into view fades in */
    towns(x, c, L) {
      const list = this.cities, { w, h } = c, big = h > 420, px = big ? 13 : 11, most = big ? 9 : 5, floor = h - (this.foot || 0);
      const top = Math.min(list.length, Math.round(clamp(240 / c.far, 150, 1400)));
      if (list !== this.townsOf) { this.townsOf = list; this.townV = list.map((t) => vec(t.lon, t.lat)); this.townA = new Map(); }
      const r0 = Math.max(Math.min(w, h) * 0.17, c.f * c.size * 0.36), taken = [[c.cx - r0, c.cy - r0 * 0.8, c.cx + r0, c.cy + r0 * 0.8], ...(this.avoid || [])];
      for (const v of [this.va, this.vb]) { // the airports, a name either side of the dot
        const p = mul(v, 1.0005), q = this.hidden(c, p) ? null : this.put(c, p);
        if (q) taken.push([q[0] - 96, q[1] - 12, q[0] + 96, q[1] + 12]);
      }
      const hit = (b) => taken.some((t) => b[0] < t[2] && b[2] > t[0] && b[1] < t[3] && b[3] > t[1]);
      const ends = Math.cos(70 / RE), shown = smooth(this.vis), A = this.townA, now = new Set(), step = (this.dt || 16) / 450;
      x.font = `500 ${px}px "Helvetica Neue", "Inter Tight", Helvetica, Arial, sans-serif`; x.textBaseline = 'middle'; x.lineJoin = 'round';
      for (let i = 0, n = 0; i < top && n < most; i++) {
        const v = this.townV[i];
        if (dot(v, this.va) > ends || dot(v, this.vb) > ends) continue; // the airport's own city
        const p = mul(v, 1.0003); if (this.hidden(c, p)) continue;
        const q = this.put(c, p); if (!q || q[0] < 8 || q[0] > w - 8 || q[1] < (big ? 12 : 40) || q[1] > floor - 18) continue;
        if (dot(norm(add(c.eye, p, -1)), v) < 0.32) continue; // edge on
        const t = list[i], tw = t.w && t.w[px] || ((t.w = t.w || {})[px] = x.measureText(t.name).width), left = q[0] + 9 + tw > w - 6, half = px * 0.62;
        const b = left ? [q[0] - 9 - tw - 10, q[1] - half - 5, q[0] + 10, q[1] + half + 5] : [q[0] - 10, q[1] - half - 5, q[0] + 9 + tw + 10, q[1] + half + 5]; // with room round it
        if (hit(b)) continue;
        taken.push(b); n++; now.add(i);
        const a = Math.min(1, (A.get(i) || 0) + step); A.set(i, a);
        const fade = a * shown * (this.foot ? smooth((floor - q[1]) / 60) : 1);
        x.globalAlpha = fade * 0.9; x.fillStyle = L.text;
        x.beginPath(); x.arc(q[0], q[1], big ? 2.4 : 2, 0, 6.2832); x.fill();
        x.globalAlpha = fade * 0.78; x.textAlign = left ? 'right' : 'left';
        x.strokeStyle = L.ground; x.lineWidth = 4; x.strokeText(t.name, q[0] + (left ? -9 : 9), q[1]);
        x.fillText(t.name, q[0] + (left ? -9 : 9), q[1]);
      }
      for (const k of A.keys()) if (!now.has(k)) A.delete(k);
      x.globalAlpha = 1;
    }

    /* the way flown solid behind the aircraft, the way left dotted ahead, and both airports */
    route(x, c, L) {
      const run = (a, b, dash) => {
        const n = Math.max(8, Math.ceil((b - a) * 140)); let pen = false;
        x.beginPath();
        for (let i = 0; i <= n; i++) {
          const t = lerp(a, b, i / n), p = this.along(t * this.d, this.height(t)), q = this.hidden(c, p) ? null : this.put(c, p);
          if (!q || q[2] < c.far * 0.12) { pen = false; continue; }
          if (pen) x.lineTo(q[0], q[1]); else x.moveTo(q[0], q[1]);
          pen = true;
        }
        x.setLineDash(dash); x.stroke(); x.setLineDash([]);
      };
      x.globalAlpha = smooth(this.vis); x.lineCap = 'round'; x.lineJoin = 'round';
      const floor = c.h - (this.foot || 0); // the line and the names stop above the figures too
      x.strokeStyle = L.line;
      if (this.foot) { const g = x.createLinearGradient(0, floor - 70, 0, floor); g.addColorStop(0, L.line); g.addColorStop(1, 'rgba(255,255,255,0)'); x.strokeStyle = g; }
      x.lineWidth = 2; run(0, this.t, []);
      x.lineWidth = 1.6; run(this.t, 1, [0.5, 6]);
      const big = c.w > 0 && c.h > 420, px = big ? 15 : 12;
      x.font = FONT(px); x.textBaseline = 'middle';
      for (const [v, name, code] of [[this.va, this.r.from, this.r.fromCode], [this.vb, this.r.to, this.r.toCode]]) {
        const p = mul(v, 1.0005); if (this.hidden(c, p)) continue;
        const q = this.put(c, p); if (!q || q[2] < c.far * 0.3 || q[1] > floor - 16) continue;
        const near = Math.hypot(q[0] - c.cx, q[1] - c.cy) < Math.min(c.w, c.h) * 0.16; // the aircraft is on it
        x.fillStyle = HOT; x.beginPath(); x.arc(q[0], q[1], big ? 5 : 4, 0, 6.2832); x.fill();
        if (near) continue;
        const left = q[0] > c.w - 60, parts = window.portParts && code ? window.portParts(code) : [name, ''];
        x.fillStyle = L.text; x.strokeStyle = L.ground; x.lineWidth = 6; // the halo: no dots through it
        const ga = x.globalAlpha; x.globalAlpha = ga * (window.portFade ? window.portFade() : 1); // fading in after a turn of the names
        window.tagText(x, parts, q[0] + (left ? -11 : 11), q[1], left ? 'right' : 'left', true);
        x.globalAlpha = ga;
      }
      x.globalAlpha = 1;
    }

    plane(x, c, L, shadow) {
      const k = (c.far / this.zoom) * c.size * Math.sqrt(this.zoom), C = { body: '#ffffff', tail: '#34597a', engine: '#e8edf1', winglet: '#c4cfd8', ...this.r.colors };
      const P = ([a, b, d]) => [0, 1, 2].map((i) => c.at[i] + (c.fwd[i] * a + c.side[i] * b + c.up[i] * d) * k);
      const sun = norm(add(add(c.up, c.side, -0.55), c.fwd, 0.25));
      const face = (f, color, opt = {}) => {
        const W = f.map(P), q = W.map((p) => this.put(c, p)); if (q.some((p) => !p)) return;
        let n = norm(cross(add(W[1], W[0], -1), add(W[2], W[0], -1))); const toEye = add(c.eye, W[0], -1);
        if (dot(n, toEye) < 0) n = mul(n, -1);
        const lit = opt.lit || clamp(0.74 + 0.36 * dot(n, sun), 0.5, 1.06);
        x.fillStyle = x.strokeStyle = tone(color, lit); x.lineWidth = opt.edge || 0.7;
        x.beginPath(); q.forEach((p, i) => (i ? x.lineTo(p[0], p[1]) : x.moveTo(p[0], p[1]))); x.closePath(); x.fill(); x.stroke();
      };
      /* a round part: only the side that is seen, the far faces first */
      const round = (faces, color, axis) => {
        const list = [];
        for (const f of faces) {
          const m = f.reduce((s, p) => add(s, p, 0.25), [0, 0, 0]), W = P(m), o = P([m[0], axis[0], axis[1]]), n = add(W, o, -1), v = add(c.eye, W, -1);
          if (dot(n, v) > -1e-9) list.push([dot(v, v), f]);
        }
        list.sort((a, b) => b[0] - a[0]).forEach(([, f]) => face(f, color));
      };
      x.lineJoin = 'round'; x.globalAlpha = smooth(this.vis * 1.4);
      // its shadow, on the ground under it
      if (shadow) {
        const flat = (f) => f.map((p) => { const W = P(p), r = Math.hypot(...W); return mul(W, 1.0004 / r); });
        x.fillStyle = L.shade;
        for (const f of [[[0.5, 0, 0], [0.4, 0.05, 0], [-0.3, 0.05, 0], [-0.5, 0, 0], [-0.3, -0.05, 0], [0.4, -0.05, 0]], ...MODEL.wings, ...MODEL.tail]) {
          const q = flat(f).map((p) => this.put(c, p)); if (q.some((p) => !p)) continue;
          x.beginPath(); q.forEach((p, i) => (i ? x.lineTo(p[0], p[1]) : x.moveTo(p[0], p[1]))); x.closePath(); x.fill();
        }
        x.globalAlpha = 1;
        return;
      }
      const grey = [196, 207, 216], body = rgb(C.body), behind = dot(add(c.eye, c.at, -1), c.fwd) < 0, right = dot(add(c.eye, c.at, -1), c.side) > 0;
      const engines = [...MODEL.engines].sort((a, b) => (right ? a.side - b.side : b.side - a.side));
      for (const e of engines) { round(e.faces, rgb(C.engine), [e.side, -0.071]); }
      for (const f of MODEL.wings) face(f, grey);
      for (const f of MODEL.tips) face(f, rgb(C.winglet));
      for (const f of MODEL.tail) face(f, grey);
      if (!behind) face(MODEL.fin, rgb(C.tail), { edge: 1.6, lit: 0.96 });
      round(MODEL.body, body, [0, 0]);
      if (behind) face(MODEL.fin, rgb(C.tail), { edge: 1.6, lit: 0.96 });
      x.globalAlpha = 1;
    }
  }

  window.Journey = Journey;
})();
