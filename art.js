/* Jetmori slides — the picture beside the phone, one a slide. Each takes its box and gives back { start, stop, size, again } */
(function () {
  'use strict';
  const D2R = Math.PI / 180, TAU = 2 * Math.PI;
  const html = (box, s) => { box.insertAdjacentHTML('beforeend', s); return box.lastElementChild; };
  const ease = (x) => 1 - Math.pow(1 - Math.max(0, Math.min(1, x)), 4);
  const clamp = (x, a, b) => Math.max(a, Math.min(b, x));

  /* a canvas that draws while its slide is up; t: seconds since it came in. area: where it lies, in CSS */
  function canvas(box, area, draw, calm, sharp = 2) {
    const c = document.createElement('canvas'); Object.assign(c.style, area); box.append(c);
    const g = c.getContext('2d'); let on = false, t0 = 0, w = 0, h = 0, k = 1;
    const size = () => { w = c.clientWidth; h = c.clientHeight; k = Math.min(sharp, window.devicePixelRatio || 1); c.width = w * k; c.height = h * k; };
    const frame = (now) => { if (!on) return; if (!t0) t0 = now; if (!w) size(); g.setTransform(k, 0, 0, k, 0, 0); g.clearRect(0, 0, w, h); const more = draw(g, w, h, calm.matches ? 99 : (now - t0) / 1000); if (more !== false && !calm.matches) requestAnimationFrame(frame); };
    return { start() { if (on) return; on = true; t0 = 0; requestAnimationFrame(frame); }, stop() { on = false; }, size() { size(); if (calm.matches) requestAnimationFrame(frame); }, again() { t0 = 0; on = false; this.start(); } };
  }

  /* land under a place, from the Atlas's half-degree grid of countries */
  let LAND = null;
  function land(lon, lat) { // radians
    if (!LAND) { const C = window.COUNTRIES, m = new Uint8Array(C.w * C.h), b = atob(C.runs); for (let i = 0, at = 0; i < b.length; i += 3) { const n = b.charCodeAt(i + 1) | (b.charCodeAt(i + 2) << 8); if (b.charCodeAt(i)) m.fill(1, at, at + n); at += n; } LAND = { w: C.w, h: C.h, m }; }
    const { w, h, m } = LAND; let u = (lon + Math.PI) / TAU * w - 0.5, v = clamp((0.5 - lat / Math.PI) * h - 0.5, 0, h - 1.001); if (u < 0) u += w;
    const x = Math.floor(u), y = Math.floor(v), fx = u - x, fy = v - y, a = x % w, b = (x + 1) % w;
    return (m[y * w + a] * (1 - fx) + m[y * w + b] * fx) * (1 - fy) + (m[(y + 1) * w + a] * (1 - fx) + m[(y + 1) * w + b] * fx) * fy;
  }

  const ART = (window.ART = {});
  /* where a whole earth lies: in the middle of what the phone leaves free */
  ART.place = (w, h) => { const q = document.getElementById('phone').getBoundingClientRect(), x = (q.right + w) / 2; return { r: Math.min(h * .452, (w - q.right) * .68), cx: x, cy: h / 2 }; };

  /* the logo's two contrails, across the screen behind the phone */
  ART.jetmori = (box) => { html(box, `<svg class="trails" viewBox="0 0 512 512" preserveAspectRatio="none" aria-hidden="true"><path d="M420 80 Q240 360 -24 440 L0 526 Q282 410 420 80 Z"/><path d="M456 102 Q300 412 40 532 L118 560 Q334 428 456 102 Z"/></svg>`); };

  /* the black look's earth (earth.js), over the whole screen: the day of AA 1456, an hour a second,
     from the phone's 9:41. A mouse turns it */
  const NOW = Date.UTC(2026, 11, 18, 14, 41), DEP = Date.UTC(2026, 11, 18, 22, 15), ARR = DEP + 382 * 6e4;
  ART.black = (box, api) => {
    const E = window.Earth, A = [-75.2424, 39.8744], B = [-122.379, 37.6213]; E.load();
    const vec = ([l, p]) => [Math.cos(p * D2R) * Math.cos(l * D2R), Math.cos(p * D2R) * Math.sin(l * D2R), Math.sin(p * D2R)], va = vec(A), vb = vec(B), d = Math.acos(va[0] * vb[0] + va[1] * vb[1] + va[2] * vb[2]);
    let lon = -78, lat = 26, vel = 0, hold = null, was = 0, seen = 0;
    const R = canvas(box, { inset: 0, width: '100%', height: '100%' }, (g, w, h, t) => {
      const dt = Math.min(.05, Math.max(0, t - was)); was = t; if (t < .1) was = t;
      if (!E.ready) return; seen = Math.min(1, seen + dt * 1.1);
      if (!hold) { vel += ((api.calm.matches ? 0 : -1.6) - vel) * Math.min(1, dt * 1.6); lon += vel * dt; }
      const { r, cx, cy } = ART.place(w, h), lo = lon * D2R, la = lat * D2R, up = ease(seen);
      E.paint(g, 1.5 < (window.devicePixelRatio || 1) ? 1.5 : window.devicePixelRatio || 1, [0, 0, w, h], { disc: [cx, cy, r * (.94 + .06 * up), 0], at: [((lon + 540) % 360 + 360) % 360 - 180, lat] }, { sun: E.sun(NOW + (api.calm.matches ? 0 : t) * 36e5), alpha: up, dark: .24 });
      const put = (v, k) => { const l = Math.atan2(v[1], v[0]) - lo, p = Math.asin(v[2]); return [cx + Math.cos(p) * Math.sin(l) * r * k, cy - (Math.cos(la) * Math.sin(p) - Math.sin(la) * Math.cos(p) * Math.cos(l)) * r * k, (Math.sin(la) * Math.sin(p) + Math.cos(la) * Math.cos(p) * Math.cos(l)) * k]; };
      const at = (u) => { const a = Math.sin((1 - u) * d) / Math.sin(d), b = Math.sin(u * d) / Math.sin(d); return put([0, 1, 2].map((i) => va[i] * a + vb[i] * b), 1 + .11 * Math.sin(u * Math.PI)); };
      const go = ease((t - 1.2) / 1.8), z = h / 1080; g.globalAlpha = up; g.strokeStyle = '#fff'; g.lineWidth = 4 * z; g.lineCap = 'round'; g.beginPath(); let pen = false;
      for (let i = 0; i <= 70 * go; i++) { const q = at(i / 70); if (q[2] < .02) { pen = false; continue; } if (pen) g.lineTo(q[0], q[1]); else g.moveTo(q[0], q[1]); pen = true; } g.stroke();
      const spot = (q, s, c) => { if (q[2] < .02) return; g.fillStyle = c; g.beginPath(); g.arc(q[0], q[1], s * z, 0, TAU); g.fill(); };
      const a = at(0), b = at(1); spot(a, 8, '#fff'); if (go >= 1) spot(b, 8, '#fff'); spot(at(go < 1 ? go : (t - 3) / 7 % 1), 12, '#ff4d1f');
      g.fillStyle = '#fff'; g.font = `700 ${30 * z}px "Helvetica Neue", "Inter Tight", Helvetica, Arial, sans-serif`; g.textBaseline = 'middle';
      if (a[2] > .15) g.fillText('PHL', a[0] + 20 * z, a[1] + 4 * z); if (b[2] > .15 && go >= 1) { g.textAlign = 'right'; g.fillText('SFO', b[0] - 20 * z, b[1] + 4 * z); g.textAlign = 'left'; } g.globalAlpha = 1;
    }, api.calm, 1.5);
    const c = box.querySelector('canvas');
    c.addEventListener('pointerdown', (e) => { if (e.pointerType === 'touch') return; hold = { x: e.clientX, y: e.clientY, t: performance.now() }; c.setPointerCapture(e.pointerId); });
    c.addEventListener('pointermove', (e) => { if (!hold) return; const k = 90 / (innerHeight * .475), dx = (e.clientX - hold.x) * k * .7, now = performance.now(); lon -= dx; lat = clamp(lat + (e.clientY - hold.y) * k * .7, -70, 70); vel = -dx / Math.max(.008, (now - hold.t) / 1000) * .6; hold = { x: e.clientX, y: e.clientY, t: now }; });
    for (const ev of ['pointerup', 'pointercancel']) c.addEventListener(ev, () => { hold = null; });
    const start = R.start; R.start = () => { was = 0; start.call(R); };
    return R;
  };

  const card = (cls, a, b, big, foot = '', small = '') => `<div class="card ${cls}"><header><span>${a}</span><span>${b}</span></header><b class="${small}">${big}</b>${foot ? `<footer>${foot}</footer>` : ''}</div>`;
  const cards = (box, list, cols = '') => { const c = html(box, `<div class="cards rise" style="${cols}">${list.join('')}</div>`); [...c.children].forEach((e, i) => e.style.setProperty('--i', i)); return c; };

  ART.stack = (box) => { cards(box, [
    card('sky wide', 'Page', '14 scripts', 'HTML CSS JS'), card('ink wide', 'Shell', 'iPhone', 'Capacitor 8'),
    card('tint', 'DocReader', '', 'Vision', '', 's'), card('hot', 'FlightData', '', 'Attest', '', 's'),
    card('hot', 'Route', '', 'MapKit', '', 's'), card('tint', 'Look', '', 'Icon', '', 's'),
  ]); };

  /* the ticket, as it lies in the drawer */
  const bars = (n, seed = 7) => { let s = seed, x = 0, o = ''; const r = () => (s = (s * 16807) % 2147483647) / 2147483647; while (x < n) { const w = 1 + Math.floor(r() * 3); o += `<rect x="${x}" width="${Math.min(w, n - x)}" height="10"/>`; x += w + 1.5 + Math.floor(r() * 3); } return `<svg class="bars" viewBox="0 0 ${n} 10" preserveAspectRatio="none">${o}</svg>`; };
  ART.tickets = (box) => { html(box, `<div class="rise fillbox"><div class="tkt"><header><span><i></i>AA 1456</span><span>18 Dec</span></header><div class="codes"><b>PHL</b><b>SFO</b></div><footer>${bars(150)}<span>17:15</span></footer></div></div>`); };

  /* the day, hour by hour */
  ART.ontime = (box) => { const c = html(box, `<ol class="day rise">${[['14:56', 'Leave'], ['15:15', 'At the airport'], ['16:35', 'Boarding'], ['17:15', 'Take-off'], ['20:37', 'San Francisco']].map(([t, s], i) => `<li class="${i ? '' : 'now'}"><i></i><b>${t}</b><span>${s}</span></li>`).join('')}</ol>`); [...c.children].forEach((e, i) => e.style.setProperty('--i', i)); };

  /* the sample ticket, and every line Vision read on it */
  ART.reading = (box) => {
    const T = window.TICKET, b = [...T.boxes].sort((p, q) => p[2] - q[2]);
    html(box, `<div class="paper"><img src="assets/img/ticket.webp" alt="">${b.map(([, x, y, w, h], i) => `<u style="left:${x * 100 - (h > .07 ? 0 : 0.9)}%;top:${y * 100 - 0.3}%;width:${w * 100 + (h > .07 ? 0 : 1.8)}%;height:${h * 100 + 0.6}%;--i:${i}"></u>`).join('')}${T.bars.map(([x, y, w, h]) => `<u class="hot" style="left:${x * 100 - 0.9}%;top:${y * 100 - 0.3}%;width:${w * 100 + 1.8}%;height:${h * 100 + 0.6}%;--i:${b.length + 3}"></u>`).join('')}</div>`);
  };

  /* who gave each fact */
  ART.parsing = (box) => {
    const rows = [['AA 1456', 2, 1, 0], ['PHL SFO', 2, 1, 0], ['18 Dec', 2, 1, 0], ['12A', 2, 1, 0], ['17:15', 0, 2, 1], ['20:37', 0, 2, 1], ['A18', 0, 2, 1]];
    const c = html(box, `<div class="who rise"><div class="top"><span></span><span>Code</span><span>Rules</span><span>Model</span></div>${rows.map(([v, ...q]) => `<div><b>${v}</b>${q.map((n) => `<i class="n${n}"></i>`).join('')}</div>`).join('')}</div>`);
    [...c.children].forEach((e, i) => e.style.setProperty('--i', i));
  };

  ART.checking = (box, api) => {
    const c = cards(box, [card('ink', 'You', 'Typed', '17:05'), card('', 'AeroDataBox', 'Schedule', '17:15'), card('', 'adsbdb', 'Route', 'PHL SFO')], 'grid-template-columns:1fr');
    const b = c.querySelector('b'), mine = c.firstElementChild; let on = false;
    const look = () => { if (!on) return; const v = api.film(), ok = api.calm.matches || (v && v.currentTime > 4.9); if (b.textContent !== (ok ? '17:15' : '17:05')) { b.textContent = ok ? '17:15' : '17:05'; mine.classList.toggle('yes', ok); } requestAnimationFrame(look); };
    return { start() { on = true; look(); }, stop() { on = false; } };
  };

  ART.server = (box) => { const c = cards(box, [
    card('sky', 'iPhone', 'A number, a date', 'AA 1456'), card('white', 'App Attest', 'Apple', 'Real app'), card('hot', 'Our server', 'Node, Windows', 'The key'), card('sky', 'AeroDataBox', 'Schedules', '17:15'),
  ], 'grid-template-columns:1fr'); c.classList.add('chain'); };

  /* Philadelphia, a dot a cell: how long to the airport by car */
  ART.go = (box, api) => {
    const M = window.PHILLY, v = [...M.m].map((c) => c.charCodeAt(0) - 48);
    return canvas(box, { left: '-4%', top: '0', width: '112%', height: '100%' }, (g, w, h, t) => {
      const P = Math.min(w / M.w, h / M.h), x0 = (w - P * M.w) / 2, y0 = (h - P * M.h) / 2;
      const clock = t * 24; // minutes driven so far
      const A = new Path2D(), B = new Path2D(), px = M.port[0], py = M.port[1];
      for (let j = 0, n = 0; j < M.h; j++) for (let i = 0; i < M.w; i++, n++) {
        const m = v[n]; if (!m || (i > px - 2.6 && i < px + 12 && Math.abs(j + .5 - py) < 2.6)) continue; // room for the airport's name
        const k = ease((clock - m) / 9), x = x0 + (i + .5) * P, y = y0 + (j + .5) * P;
        const r = P * (0.1 + k * (0.36 - 0.2 * clamp((m - 8) / 40, 0, 1))), p = k > 0 && m <= 30 ? A : B;
        p.moveTo(x + r, y); p.arc(x, y, r, 0, TAU);
      }
      g.fillStyle = '#0a141c'; g.fill(B); g.fillStyle = '#fff'; g.fill(A);
      const x = x0 + M.port[0] * P, y = y0 + M.port[1] * P, q = (t * .7) % 1;
      g.strokeStyle = `rgba(10,20,28,${1 - q})`; g.lineWidth = P * .3; g.beginPath(); g.arc(x, y, P * (1.4 + q * 3), 0, TAU); g.stroke();
      g.fillStyle = '#0a141c'; g.beginPath(); g.arc(x, y, P * 1.25, 0, TAU); g.fill();
      g.font = `700 ${P * 4}px "Helvetica Neue", "Inter Tight", Helvetica, Arial, sans-serif`; g.textBaseline = 'middle'; g.fillText('PHL', x + P * 2.6, y + P * .25);
    }, api.calm);
  };

  /* the aircraft of AA 1456: traced, then painted; and how it was found */
  ART.aircraft = (box) => {
    const p = window.PLANES.find((q) => q.op === 'AAL'), own = (s, n) => s.replace(/(id="|url\(#|href="#)(\w+)/g, `$1${n}$2`);
    const c = html(box, `<div class="build rise"><div class="wire">${own(p.s, 'w')}</div><div>${own(p.s, 'p')}</div>${card('', 'Registration', 'adsbdb', 'N324RA')}${card('', 'Type', 'Outline', '737 MAX 8')}${card('', 'Airline', 'Livery', 'American')}</div>`); [...c.children].forEach((e, i) => e.style.setProperty('--i', [0, 6, 9, 10, 11][i]));
  };

  /* the fleet at one scale */
  ART.a_types = (box) => {
    const pick = ['AAL', 'DAL', 'QTR', 'KLM', 'BAW', 'UAE'], L = pick.map((o) => window.PLANES.find((p) => p.op === o));
    const c = html(box, `<div class="fleet rise">${L.map((p) => `<div style="width:${p.b[2] / 76 * 100}%">${p.s}</div>`).join('')}</div>`); [...c.children].forEach((e, i) => e.style.setProperty('--i', i));
  };

  /* the halftone earth: for every dot on the screen, the place under it, by the inverse of the projection. It turns, and
     unfolds into the flat map (azimuthal equidistant) and back */
  ART.globe = (box, api) => {
    const A = [-75.2424 * D2R, 39.8744 * D2R], B = [-122.379 * D2R, 37.6213 * D2R];
    const vec = ([l, p]) => [Math.cos(p) * Math.cos(l), Math.cos(p) * Math.sin(l), Math.sin(p)], va = vec(A), vb = vec(B), d = Math.acos(va[0] * vb[0] + va[1] * vb[1] + va[2] * vb[2]);
    const on = (t) => { const a = Math.sin((1 - t) * d) / Math.sin(d), b = Math.sin(t * d) / Math.sin(d), v = [0, 1, 2].map((i) => va[i] * a + vb[i] * b); return [Math.atan2(v[1], v[0]), Math.asin(v[2])]; };
    return canvas(box, { left: '-16%', top: '50%', width: 'calc(116% + var(--pad) + 14%)', aspectRatio: '1', transform: 'translateY(-50%)' }, (g, w, h, t) => {
      const R = w * .485, x0 = w / 2, y0 = h / 2, P = w / 92;
      const f = api.calm.matches ? 0 : t % 16, s = f < 7 ? 0 : f < 8.6 ? ease((f - 7) / 1.6) : f < 13.4 ? 1 : 1 - ease((f - 13.4) / 1.6), sm = s;
      const lon0 = (-98 + 24 * Math.sin(t / 4) * (1 - sm)) * D2R, lat0 = (34 + sm * 6) * D2R, sl = Math.sin(lat0), cl = Math.cos(lat0), grow = ease(t / 1.4);
      const C = (q) => (1 - sm) * Math.asin(q) + sm * q * Math.PI, path = new Path2D(), sea = new Path2D();
      for (let y = -Math.ceil(R / P); y <= R / P; y++) for (let x = -Math.ceil(R / P); x <= R / P; x++) {
        const q = Math.hypot(x, y) * P / R; if (q > 1) continue;
        const c = C(q), sc = Math.sin(c), cc = Math.cos(c), r = q || 1e-9, ux = x * P / R / r, uy = -y * P / R / r;
        const lat = Math.asin(clamp(cc * sl + uy * sc * cl, -1, 1)); let lon = lon0 + Math.atan2(ux * sc, cl * cc - uy * sl * sc); if (lon > Math.PI) lon -= TAU; if (lon < -Math.PI) lon += TAU;
        const k = land(lon, lat), rim = Math.min(1, (1 - q) * 9 + .12), px = x0 + x * P, py = y0 + y * P;
        if (k > .3) { const e = P * (.14 + .28 * k) * rim * grow; path.moveTo(px + e, py); path.arc(px, py, e, 0, TAU); } else { const e = P * .085 * rim; sea.rect(px - e, py - e, 2 * e, 2 * e); }
      }
      g.fillStyle = 'rgba(255,255,255,.55)'; g.fill(sea); g.fillStyle = '#fff'; g.fill(path);
      /* the route, lifted off the ground on the globe */
      const put = ([lo, la], lift) => { const dl = lo - lon0, cosc = sl * Math.sin(la) + cl * Math.cos(la) * Math.cos(dl), c = Math.acos(clamp(cosc, -1, 1)); let a = 0, b = 1; for (let i = 0; i < 22; i++) { const m = (a + b) / 2; if (C(m) < c) a = m; else b = m; }
        const X = Math.cos(la) * Math.sin(dl), Y = cl * Math.sin(la) - sl * Math.cos(la) * Math.cos(dl), n = Math.hypot(X, Y) || 1, q = a * (1 + lift * .1 * (1 - sm)); return [x0 + X / n * q * R, y0 - Y / n * q * R - lift * R * .16 * (1 - sm)]; };
      const go = ease((t - .7) / 1.8), N = 60; g.strokeStyle = '#0a141c'; g.lineWidth = P * .34; g.lineCap = 'round'; g.beginPath();
      for (let i = 0; i <= N * go; i++) { const u = i / N, p = put(on(u), Math.sin(u * Math.PI)); i ? g.lineTo(...p) : g.moveTo(...p); } g.stroke();
      const dot = (p, r, c) => { g.fillStyle = c; g.beginPath(); g.arc(p[0], p[1], r, 0, TAU); g.fill(); };
      const a = put(A, 0), b = put(B, 0); dot(a, P * .6, '#0a141c'); if (go >= 1) dot(b, P * .6, '#0a141c');
      const u = go < 1 ? go : ((t - 2.5) / 6) % 1; dot(put(on(u), Math.sin(u * Math.PI)), P * .95, '#ff4d1f');
      g.fillStyle = '#0a141c'; g.font = `700 ${P * 2.5}px "Helvetica Neue", "Inter Tight", Helvetica, Arial, sans-serif`; g.textBaseline = 'middle';
      g.fillText('PHL', a[0] + P * 1.5, a[1] + P * .4); if (go >= 1) { g.textAlign = 'right'; g.fillText('SFO', b[0] - P * 1.5, b[1] + P * .4); g.textAlign = 'left'; }
    }, api.calm);
  };

  /* the app's own journey (journey.js), larger than the phone: over the dots, then, on the next slide, the same flight over the real earth */
  let fly = { at: 3200, when: 0 };
  const journey = (real) => (box) => {
    const c = document.createElement('canvas'), E = window.Earth; c.className = 'jr'; box.append(c);
    const J = new window.Journey(c, real ? { ground: 'rgba(0,0,0,.5)', land: '#fff', sea: 'rgba(255,255,255,.3)', space: 'rgba(255,255,255,.14)', line: '#fff', text: '#fff', shade: 'rgba(0,0,0,.5)' }
      : { ground: '#0a141c', land: '#93ccf6', sea: 'rgba(147,204,246,.5)', space: 'rgba(255,255,255,.14)', line: '#fff', text: '#fff', shade: 'rgba(0,0,0,.5)' });
    J.set({ a: [-75.2424, 39.8744], b: [-122.379, 37.6213], from: 'PHL', to: 'SFO', dep: DEP, arr: ARR, colors: { body: '#e3e6e8', tail: '#c2202e', engine: '#d8dce0', winglet: '#ccd4db' } });
    const draw = J.draw.bind(J); J.draw = (now) => { E.on = real; draw(now); E.on = false; };
    return { start() { if (real) E.load(); const gone = performance.now() - fly.when; J.at = gone < 1500 ? fly.at + gone : 3200; J.start(); }, stop() { fly = { at: J.at, when: performance.now() }; J.stop(); }, again() { J.at = 3200; } };
  };
  ART.journey = journey(false); ART.night = journey(true);

  ART.airport = (box) => { const L = ['coffee', 'pretzel', 'books', 'sushi', 'gifts', 'burger', 'wine', 'toys', 'noodles', 'donut', 'watches', 'salad', 'bakery', 'bags', 'pizza']; const c = html(box, `<div class="photos rise">${L.map((n) => `<u style="background-image:url(assets/places/${n}.webp)"></u>`).join('')}</div>`); [...c.children].forEach((e, i) => e.style.setProperty('--i', i * .7)); };

  /* a wall of tails, each airline's own */
  ART.a_airlines = (box) => {
    const L = window.TAILS.slice(0, 24), c = html(box, `<div class="tails rise">${L.map(([op, s, b]) => { const n = b[3] * .78; return `<div>${s.replace(/viewBox="[^"]+"/, `viewBox="${b[0] + b[2] - n - .25} ${b[1] + .05} ${n} ${n}"`)}</div>`; }).join('')}</div>`); [...c.children].forEach((e, i) => e.style.setProperty('--i', i * .5));
  };

  const table = (cls, rows) => (box) => { const c = html(box, `<dl class="${cls} rise">${rows.map(([a, b]) => `<div><dt>${a}</dt><dd>${b}</dd></div>`).join('')}</dl>`); [...c.children].forEach((e, i) => e.style.setProperty('--i', i * .6)); };
  ART.private = table('out', [['Tickets', 'Stay here'], ['Documents', 'Stay here'], ['Reminders', 'Stay here'], ['Flight number', 'AeroDataBox'], ['Start of a route', 'OSRM'], ['Airport', 'Open-Meteo'], ['Map area', 'OpenFreeMap']]);
  ART.credits = table('thx', [['Streets', '© OpenStreetMap contributors'], ['Street maps', 'OpenFreeMap, © OpenMapTiles'], ['Map drawing', 'MapLibre GL JS'], ['Driving', 'OSRM'], ['Transit', 'Transitous'], ['Schedules', 'AeroDataBox'], ['Callsigns, aircraft', 'adsbdb'], ['World network', 'OpenFlights'], ['Countries', 'Natural Earth'], ['Census', 'U.S. Census Bureau'], ['Weather', 'Open-Meteo'], ['Earth', 'NASA Blue and Black Marble'], ['Aircraft outlines', 'Julien Scavini, CC BY-SA 3.0'], ['Airline icons', 'Soaring Symbols'], ['Photos', 'CC0: rawpixel, Flickr, WordPress'], ['Reading', 'Vision, PDFKit, pdf.js, Tesseract.js'], ['iPhone shell', 'Capacitor']]);
})();
