/* Flylogue's page — the Atlas on one earth. The earth (assets/earth.js) stays where it is from slide to slide; only what lies
   on it changes: every flight, the countries crossed, the world's network, the routes, the airports, the longest flight,
   the hours of departure, the years */
(function () {
  'use strict';
  const D2R = Math.PI / 180, TAU = 2 * Math.PI, HOT = '#ff4d1f';
  const clamp = (x, a, b) => Math.max(a, Math.min(b, x)), ease = (x) => 1 - Math.pow(1 - clamp(x, 0, 1), 4), mix = (a, b, k) => a + (b - a) * k;
  const vec = (lon, lat) => [Math.cos(lat * D2R) * Math.cos(lon * D2R), Math.cos(lat * D2R) * Math.sin(lon * D2R), Math.sin(lat * D2R)];
  const NOON = Date.UTC(2026, 11, 23, 17, 0);
  /* where each page looks, how fast it turns (°/s), and when the sun stands (ms, or 'night') */
  const VIEW = {
    general: { at: [-78, 28], spin: 2.6, sun: NOON }, crossed: { at: [-70, 42], spin: 3.4, sun: NOON }, network: { at: [-58, 38], spin: 3.4, sun: 'night' }, routes: { at: [-96, 36], spin: -.6, sun: NOON - 3 * 36e5 },
    airports: { at: [-84, 12], spin: -.5, sun: 'night' }, distance: { at: [-28, 72], spin: .5, sun: NOON }, departures: { at: [-84, 32], spin: -.5, sun: 'day' }, years: { at: [-70, 36], spin: 2.6, sun: NOON },
  };

  let G = null;
  function make(box, api) {
    const A = window.ATLAS, E = window.Earth, c = document.createElement('canvas'); Object.assign(c.style, { position: 'absolute', inset: 0, width: '100%', height: '100%' }); box.append(c);
    const g = c.getContext('2d'), P = {}; for (const k in A.ports) P[k] = { v: vec(A.ports[k][0], A.ports[k][1]), n: A.ports[k][2], k };
    const arc = (a, b, n) => { const va = P[a].v, vb = P[b].v, d = Math.acos(clamp(va[0] * vb[0] + va[1] * vb[1] + va[2] * vb[2], -1, 1)), N = Math.max(10, Math.ceil(d * 26)), pts = []; for (let i = 0; i <= N; i++) { const u = i / N, p = Math.sin((1 - u) * d) / Math.sin(d), q = Math.sin(u * d) / Math.sin(d), k = 1 + Math.min(.32, d * .17) * Math.sin(u * Math.PI); pts.push([(va[0] * p + vb[0] * q) * k, (va[1] * p + vb[1] * q) * k, (va[2] * p + vb[2] * q) * k]); } return { a, b, n, d, pts }; };
    const routes = A.routes.map(([a, b, n]) => arc(a, b, n)).sort((x, y) => x.n - y.n), by = new Map(); routes.forEach((r) => { by.set(r.a + r.b, r); by.set(r.b + r.a, r); });
    const flights = A.flights.map(([a, b, y, m]) => ({ r: by.get(a + b), a, y, m })), most = Object.values(P).sort((x, y) => y.n - x.n), far = routes.reduce((m, r) => (r.d > m.d ? r : m), routes[0]);
    const layers = {}; for (const k of ['crossed', 'network']) { const img = new Image(); img.src = A[k][0]; layers[k] = { img, cover: A[k][1], k: 0 }; img.decode().then(() => { layers[k].ok = true; }).catch(() => {}); }
    let on = false, w = 0, h = 0, z = 1, last = 0, page = '', t = 0, seen = 0, lon = -62, lat = 34, vel = 0, hold = null, sun = null, from = null; const W = {}; for (const k in VIEW) W[k] = 0; // W: how much of each page is shown
    const size = () => { w = c.clientWidth; h = c.clientHeight; z = Math.min(1.5, window.devicePixelRatio || 1); c.width = w * z; c.height = h * z; };
    function frame(now) {
      if (!on) return; requestAnimationFrame(frame);
      const dt = Math.min(.05, (now - last) / 1000); last = now; if (!w) size();
      const v = VIEW[page], calm = api.calm.matches; t += dt; if (E.ready) seen = Math.min(1, seen + dt * 1.2);
      for (const k in W) W[k] = clamp(W[k] + (k === page ? dt / .9 : -dt / .45), 0, 1);
      if (calm) { for (const k in W) W[k] = +(k === page); t = Math.max(t, 30); seen = 1; }
      /* to the page's view, then turning */
      if (from) { const k = ease((t - from.t) / 1.8); let d = ((v.at[0] - from.lon + 540) % 360 + 360) % 360 - 180; lon = from.lon + d * k; lat = mix(from.lat, v.at[1], k); if (k >= 1) { from = null; vel = 0; } } else if (!hold) { vel += ((calm ? 0 : v.spin) - vel) * Math.min(1, dt * 1.4); lon += vel * dt; }
      const { r, cx, cy } = window.ART.place(w, h), lo = lon * D2R, la = lat * D2R, u = window.ART.scale(w, h);
      const want = v.sun === 'night' ? (() => { const n = [Math.cos(la) * Math.sin(lo + 2.6), -.25, Math.cos(la) * Math.cos(lo + 2.6)]; const m = Math.hypot(...n); return n.map((x) => x / m); })() : E.sun(v.sun === 'day' ? Date.UTC(2026, 11, 23) + ((t - fromT) * 1.2 + 10) % 24 * 36e5 : v.sun);
      if (!sun) sun = want; else { sun = sun.map((x, i) => mix(x, want[i], Math.min(1, dt * 2.6))); const m = Math.hypot(...sun) || 1; sun = sun.map((x) => x / m); }
      g.setTransform(z, 0, 0, z, 0, 0); g.clearRect(0, 0, w, h); if (!E.ready) return;
      const disc = { disc: [cx, cy, r * (.94 + .06 * ease(seen)), 0], at: [((lon + 540) % 360 + 360) % 360 - 180, lat] }, box4 = [0, 0, w, h], lay = ['crossed', 'network'].filter((k) => W[k] > .01 && layers[k].ok);
      if (!lay.some((k) => W[k] > .99)) E.paint(g, z, box4, disc, { sun, alpha: ease(seen), dark: .22 });
      for (const k of lay) E.paint(g, z, box4, disc, { sun, alpha: ease(W[k]) * ease(seen), dark: .1, clouds: 0, over: layers[k].img, cover: layers[k].cover });

      const sl = Math.sin(la), cl = Math.cos(la), so = Math.sin(lo), co = Math.cos(lo);
      const put = (p) => { const X = p[1] * co - p[0] * so, q = p[0] * co + p[1] * so; return [cx + X * r, cy - (p[2] * cl - q * sl) * r, p[2] * sl + q * cl, X, p[2] * cl - q * sl]; };
      const up = (q) => q[2] > 0 || Math.hypot(q[3], q[4]) > 1;
      const line = (R, width, color, a = 0, b = 1) => { g.strokeStyle = color; g.lineWidth = width * u; g.beginPath(); let pen = false; const N = R.pts.length - 1, i0 = Math.floor(a * N), i1 = b * N; for (let i = i0; i <= i1; i++) { const q = put(R.pts[i]); if (!up(q)) { pen = false; continue; } if (pen) g.lineTo(q[0], q[1]); else g.moveTo(q[0], q[1]); pen = true; } g.stroke(); };
      const spot = (p, s, color) => { const q = put(p); if (q[2] < .03) return null; g.fillStyle = color; g.beginPath(); g.arc(q[0], q[1], s * u, 0, TAU); g.fill(); return q; };
      let taken = []; const free = (x, y, dx = 74, dy = 30) => { if (taken.some((p) => Math.abs(p[0] - x) < dx * u && Math.abs(p[1] - y) < dy * u)) return false; taken.push([x, y]); return true; };
      const name = (q, s, size = 26, west = false) => { if (!free(q[0], q[1])) return; g.font = `700 ${size * u}px "Helvetica Neue", "Inter Tight", Helvetica, Arial, sans-serif`; g.textBaseline = 'middle'; g.fillStyle = '#fff'; const left = west || q[0] > w - 110 * u; g.textAlign = left ? 'right' : 'left'; g.fillText(s, q[0] + (left ? -18 : 18) * u, q[1]); g.textAlign = 'left'; };
      const show = (k, fn) => { if (W[k] > .005) { g.save(); g.globalAlpha = ease(W[k]) * ease(seen); fn((t - (k === page ? fromT : fromT - 9))); g.restore(); } };
      g.lineCap = g.lineJoin = 'round';

      show('general', (s) => { const k = ease((s - .5) / 2.2); for (const R of routes) line(R, 2, 'rgba(255,255,255,.6)', 0, k); for (const p of most) spot(p.v, 5 + Math.min(7, p.n * .16), HOT); });
      show('crossed', () => { for (const R of routes) line(R, 1.4, 'rgba(255,255,255,.28)'); });
      show('network', (s) => { const k = ease((s - .6) / 2); for (const R of routes) line(R, 3, HOT, 0, k); for (const p of most) { spot(p.v, 7, '#fff'); spot(p.v, 4.2, '#08090a'); } });
      show('routes', (s) => { const k = ease((s - .4) / 1.8); for (const R of routes) line(R, 1.6 + R.n * 1.5, R.n > 5 ? '#fff' : 'rgba(255,255,255,.55)', 0, k); most.slice(0, 9).forEach((p) => { const q = spot(p.v, 9, HOT); if (q && q[2] > .2) name(q, p.k, 26, A.ports[p.k][0] < -100); }); });
      /* a bar out of the ground for every airport */
      show('airports', (s) => { const T = []; most.forEach((p, i) => { const k = ease((s - .5 - i * .03) / 1.4) * (.02 + .42 * Math.pow(p.n / most[0].n, .7)), a = put(p.v), b = put(p.v.map((x) => x * (1 + k))); if (a[2] > .34) T.push([p, a, b]); });
        for (const [p, a, b] of T.slice().reverse()) { g.strokeStyle = p === most[0] ? HOT : '#fff'; g.lineWidth = 9 * u; g.lineCap = 'butt'; g.beginPath(); g.moveTo(a[0], a[1]); g.lineTo(b[0], b[1]); g.stroke(); }
        g.font = `700 ${28 * u}px "Helvetica Neue", "Inter Tight", Helvetica, Arial, sans-serif`; g.textAlign = 'center'; g.textBaseline = 'bottom'; g.fillStyle = '#fff';
        for (const [p, , b] of T.slice(0, 8)) if (!T.some(([q, a, c]) => q.n > p.n && Math.hypot(b[0] - (a[0] + c[0]) / 2, b[1] - 20 * u - (a[1] + c[1]) / 2) < 70 * u) && free(b[0], b[1] - 20 * u)) g.fillText(p.k, b[0], b[1] - 8 * u); g.textAlign = 'left'; });
      show('distance', (s) => { for (const R of routes) if (R !== far) line(R, 1.4, 'rgba(255,255,255,.3)'); const k = ease((s - .6) / 2.4); line(far, 7, HOT, 0, k); [far.a, far.b].forEach((a) => { const q = spot(P[a].v, 10, '#fff'); if (q) name(q, a, 32); }); const f = far.pts[Math.floor(((s / 7) % 1) * (far.pts.length - 1))], q = put(f); if (k >= 1 && up(q)) { g.fillStyle = '#fff'; g.beginPath(); g.arc(q[0], q[1], 9 * u, 0, TAU); g.fill(); } });
      /* the sun goes round; each flight lights up as its hour comes */
      show('departures', (s) => { const m = ((s * 1.2 + 10) % 24) * 60; for (const f of flights) { let d = m - f.m; if (d < 0) d += 1440; const k = d / 130; const p = P[f.a].v; if (k < 1) { const q = put(p); if (q[2] < .02) continue; g.strokeStyle = `rgba(255,77,31,${1 - k})`; g.lineWidth = 5 * u; g.beginPath(); g.arc(q[0], q[1], (8 + k * 60) * u, 0, TAU); g.stroke(); line(f.r, 3.4 * (1 - k), `rgba(255,255,255,${.9 * (1 - k)})`); } } for (const p of most) spot(p.v, 6, HOT); });
      /* the flights in the order they were flown */
      show('years', (s) => { const y = 2023.6 + clamp((s - .4) / 9, 0, 1) * 3.4; for (const f of flights) { const k = (y - f.y) / .35; if (k <= 0) continue; line(f.r, k < 1 ? 5 : 1.8, k < 1 ? HOT : 'rgba(255,255,255,.5)', 0, Math.min(1, k * 2)); spot(P[f.a].v, 6, HOT); } api.fig && page === 'years' && api.fig(0, String(Math.min(2026, Math.floor(y)))); });
    }
    let fromT = 0;
    c.addEventListener('pointerdown', (e) => { if (e.pointerType === 'touch') return; from = null; hold = { x: e.clientX, y: e.clientY, t: performance.now() }; c.setPointerCapture(e.pointerId); });
    c.addEventListener('pointermove', (e) => { if (!hold) return; const k = 63 / (innerHeight * .475), dx = (e.clientX - hold.x) * k, now = performance.now(); lon -= dx; lat = clamp(lat + (e.clientY - hold.y) * k, -75, 75); vel = -dx / Math.max(.008, (now - hold.t) / 1000) * .6; hold = { x: e.clientX, y: e.clientY, t: now }; });
    for (const ev of ['pointerup', 'pointercancel']) c.addEventListener(ev, () => { hold = null; });
    return { go(p) { const first = !page; page = p; fromT = t; from = first ? null : { t, lon, lat }; if (first) { [lon, lat] = VIEW[p].at; } if (!on) { on = true; last = performance.now(); requestAnimationFrame(frame); } }, stop() { on = false; }, size };
  }
  for (const k of Object.keys(VIEW)) window.ART[k] = (box, api) => ({ start() { window.Earth.load(); if (!G) G = make(box, api); clearTimeout(G.off); G.go(k); }, stop() { if (G) { clearTimeout(G.off); G.off = setTimeout(() => G.stop(), 700); } }, size() { if (G) G.size(); }, again() { if (G) G.go(k); } });
})();
