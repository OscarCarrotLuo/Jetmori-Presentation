/* Flylogue's page — the picture beside the phone, one a page. Each takes its box and gives back { start, stop, size, again, words } */
(function () {
  'use strict';
  const D2R = Math.PI / 180, TAU = 2 * Math.PI, FACE = '"Helvetica Neue", "Inter Tight", Helvetica, Arial, sans-serif';
  const html = (box, s) => { box.insertAdjacentHTML('beforeend', s); return box.lastElementChild; };
  const ease = (x) => 1 - Math.pow(1 - Math.max(0, Math.min(1, x)), 4), clamp = (x, a, b) => Math.max(a, Math.min(b, x));
  const ART = (window.ART = {});
  const inTurn = (c, step = 1) => [...c.children].forEach((e, i) => e.style.setProperty('--i', i * step));
  const w = (k) => ` data-w="${k}"`; // a word the language button changes (page.js)
  const said = (box, api) => box.querySelectorAll('[data-w]').forEach((e) => { e.textContent = e.dataset.w.split('.').reduce((o, k) => o[k], api.say()); });

  /* where a whole earth lies: in the middle of what the phone leaves free; on a narrow window it rises behind the phone */
  ART.place = (vw, vh) => {
    const q = document.getElementById('phone').getBoundingClientRect(), tall = vw / vh < 1.25;
    if (tall && vw < 600) return { r: vw * .8, cx: vw / 2, cy: q.top + q.height * .74 };
    if (tall) return { r: Math.min(q.height * .46, (vw - q.right) * .74), cx: q.right + (vw - q.right) * .52, cy: q.top + q.height / 2 };
    return { r: Math.min(vh * .452, (vw - q.right) * .68), cx: (q.right + vw) / 2, cy: vh / 2 };
  };
  const scale = (vw, vh) => (vw / vh < 1.25 ? (vw < 600 ? .52 : Math.min(vw / 1000, vh / 1340) * .82) : vh / 1080);
  ART.scale = scale;

  /* a canvas that draws while its page is up; t: seconds since it came in */
  function canvas(box, area, draw, calm, sharp = 2) {
    const c = document.createElement('canvas'); Object.assign(c.style, area); box.append(c);
    const g = c.getContext('2d'); let on = false, t0 = 0, cw = 0, ch = 0, k = 1;
    const size = () => { cw = c.clientWidth; ch = c.clientHeight; k = Math.min(sharp, window.devicePixelRatio || 1); c.width = cw * k; c.height = ch * k; };
    const frame = (now) => { if (!on) return; if (!t0) t0 = now; if (!cw) size(); if (cw) { g.setTransform(k, 0, 0, k, 0, 0); g.clearRect(0, 0, cw, ch); draw(g, cw, ch, calm.matches ? 99 : (now - t0) / 1000, k); } requestAnimationFrame(frame); };
    return { start() { if (on) return; on = true; t0 = 0; requestAnimationFrame(frame); }, stop() { on = false; }, size, again() { t0 = 0; } };
  }

  /* the logo's two contrails, from behind the phone */
  ART.trails = (box) => { if (!box.firstChild) html(box, '<svg class="trails" viewBox="0 0 512 512" preserveAspectRatio="none"><path d="M420 80 Q240 360 -24 440 L0 526 Q282 410 420 80 Z"/><path d="M456 102 Q300 412 40 532 L118 560 Q334 428 456 102 Z"/></svg>'); };

  /* the black look's earth, over the whole window: the day of the flight, an hour a second */
  const NOW = Date.UTC(2026, 11, 23, 14, 41), DEP = Date.UTC(2026, 11, 23, 22, 15), ARR = DEP + 382 * 6e4, PHL = [-75.2424, 39.8744], SFO = [-122.379, 37.6213];
  const vec = ([l, p]) => [Math.cos(p * D2R) * Math.cos(l * D2R), Math.cos(p * D2R) * Math.sin(l * D2R), Math.sin(p * D2R)];
  const way = (a, b) => { const va = vec(a), vb = vec(b), d = Math.acos(clamp(va[0] * vb[0] + va[1] * vb[1] + va[2] * vb[2], -1, 1)); return (u) => { const p = Math.sin((1 - u) * d) / Math.sin(d), q = Math.sin(u * d) / Math.sin(d); return va.map((x, i) => x * p + vb[i] * q); }; };
  ART.earth = (box, api) => {
    const E = window.Earth, on = way(PHL, SFO); E.load(); let lon = -78, lat = 26, vel = 0, hold = null, was = 0, seen = 0;
    const R = canvas(box, { inset: 0, width: '100%', height: '100%' }, (g, vw, vh, t, k) => {
      const dt = clamp(t - was, 0, .05); was = t; if (!E.ready) return; seen = Math.min(1, seen + dt * 1.1); if (api.calm.matches) seen = 1;
      if (!hold) { vel += ((api.calm.matches ? 0 : -1.6) - vel) * Math.min(1, dt * 1.6); lon += vel * dt; }
      const { r, cx, cy } = ART.place(vw, vh), lo = lon * D2R, la = lat * D2R, up = ease(seen), z = scale(vw, vh);
      E.paint(g, k, [0, 0, vw, vh], { disc: [cx, cy, r * (.94 + .06 * up), 0], at: [((lon + 540) % 360 + 360) % 360 - 180, lat] }, { sun: E.sun(NOW + (api.calm.matches ? 0 : t) * 36e5), alpha: up, dark: .24 });
      const at = (u) => { const v = on(u), h = 1 + .11 * Math.sin(u * Math.PI), l = Math.atan2(v[1], v[0]) - lo, p = Math.asin(clamp(v[2], -1, 1)); return [cx + Math.cos(p) * Math.sin(l) * r * h, cy - (Math.cos(la) * Math.sin(p) - Math.sin(la) * Math.cos(p) * Math.cos(l)) * r * h, (Math.sin(la) * Math.sin(p) + Math.cos(la) * Math.cos(p) * Math.cos(l)) * h]; };
      const go = ease((t - 1.2) / 1.8); g.globalAlpha = up; g.strokeStyle = '#fff'; g.lineWidth = 4 * z; g.lineCap = 'round'; g.beginPath(); let pen = false;
      for (let i = 0; i <= 70 * go; i++) { const q = at(i / 70); if (q[2] < .02) { pen = false; continue; } if (pen) g.lineTo(q[0], q[1]); else g.moveTo(q[0], q[1]); pen = true; } g.stroke();
      const spot = (q, s, c) => { if (q[2] < .02) return; g.fillStyle = c; g.beginPath(); g.arc(q[0], q[1], s * z, 0, TAU); g.fill(); }, a = at(0), b = at(1);
      spot(a, 8, '#fff'); if (go >= 1) spot(b, 8, '#fff'); spot(at(go < 1 ? go : (t - 3) / 7 % 1), 12, '#ff4d1f');
      g.fillStyle = '#fff'; g.font = `700 ${30 * z}px ${FACE}`; g.textBaseline = 'middle'; if (a[2] > .15) g.fillText('PHL', a[0] + 20 * z, a[1] + 4 * z); if (b[2] > .15 && go >= 1) { g.textAlign = 'right'; g.fillText('SFO', b[0] - 20 * z, b[1] + 4 * z); g.textAlign = 'left'; } g.globalAlpha = 1;
    }, api.calm, 1.5);
    const c = box.querySelector('canvas');
    c.addEventListener('pointerdown', (e) => { if (e.pointerType === 'touch') return; hold = { x: e.clientX, y: e.clientY, t: performance.now() }; c.setPointerCapture(e.pointerId); });
    c.addEventListener('pointermove', (e) => { if (!hold) return; const k = 63 / (innerHeight * .45), dx = (e.clientX - hold.x) * k, now = performance.now(); lon -= dx; lat = clamp(lat + (e.clientY - hold.y) * k, -70, 70); vel = -dx / Math.max(.008, (now - hold.t) / 1000) * .6; hold = { x: e.clientX, y: e.clientY, t: now }; });
    for (const ev of ['pointerup', 'pointercancel']) c.addEventListener(ev, () => { hold = null; });
    const start = R.start; R.start = () => { was = 0; start.call(R); }; return R;
  };

  /* a ticket, its lines marked one by one as they are read */
  const bars = (n, seed, h = 10) => { let s = seed, x = 0, o = ''; const r = () => (s = (s * 16807) % 2147483647) / 2147483647; while (x < n) { const b = 1 + Math.floor(r() * 3); o += `<rect x="${x}" width="${Math.min(b, n - x)}" height="${h}"/>`; x += b + 1.5 + Math.floor(r() * 3); } return `<svg class="bars" viewBox="0 0 ${n} ${h}" preserveAspectRatio="none">${o}</svg>`; };
  ART.paper = (box) => { let i = 0; const m = (t, tag = 'u') => `<${tag} style="--i:${i++}">${t}</${tag}>`, f = (n, v) => `<div><small>${n}</small>${m(v)}</div>`;
    const wide = (s) => s.replace('<div>', '<div class="two">');
    html(box, `<div class="box rise"><div class="slip"><div class="row">${wide(f('Passenger', 'TRAVELLER/SAMPLE'))}${f('Booking', 'JTMRI6')}</div><div class="row">${wide(f('Flight', 'AA 1456'))}${f('Date', '23 Dec 2026')}</div><div class="row big"><div>${m('PHL', 'b')}<small>Departs</small>${m('17:15')}</div><div>${m('SFO', 'b')}<small>Arrives</small>${m('20:37')}</div></div><div class="row">${f('Seat', '12A')}${f('Gate', 'A18')}${f('Boarding', '16:35')}</div>${bars(210, 7)}</div></div>`); };
  ART.ticket = (box, api) => { html(box, `<div class="box rise"><div class="tkt"><header><span><i></i>AA 1456</span><span${w('date')}></span></header><div class="codes"><b>PHL</b><b>SFO</b></div><footer>${bars(150, 7)}<span>17:15</span></footer></div></div>`); said(box, api); };
  ART.day = (box, api) => { inTurn(html(box, `<ol class="day rise">${[0, 1, 2, 3, 4].map((i) => `<li class="${i ? '' : 'now'}"><i></i><b>${window.SAY.en.day[i][0]}</b><span${w(`day.${i}.1`)}></span></li>`).join('')}</ol>`)); said(box, api); };

  const PLANE = '<svg viewBox="0 0 24 24"><path d="M22.500 12c0 1-1.400 1.700-3 1.700h-4.700l-4.500 7.500H7.900l2.200-7.500H5.900l-1.700 2.200H2.300L3.400 12 2.300 8.100h1.900l1.700 2.200h4.200L7.900 2.800h2.400l4.500 7.500h4.700c1.600 0 3 .7 3 1.700Z"/></svg>';
  const MARK = '<svg viewBox="0 0 512 512"><path fill="#fff" d="M420 80Q240 360-24 440L0 526Q282 410 420 80Z"/><path fill="#fff" d="M456 102Q300 412 40 532L118 560Q334 428 456 102Z"/></svg>';
  ART.live = (box, api) => {
    const end = (c, t, k) => `<div><b class="code">${c}</b>${t}<small${w(k)}></small></div>`, clock = '<span class="left"></span>';
    const c = html(box, `<div class="act rise"><div class="pill"><span>${PLANE}<b>A22</b></span>${clock}</div><div class="full"><div class="mid">${end('PHL', '17:15', 'from')}<div><small>AA 1456</small><span${w('boarding')}></span><br>${clock}</div>${end('SFO', '20:37', 'to')}</div><div class="foot"${w('gate')}></div></div>
      <div class="card3"><div class="cap">${MARK}<span>AA 1456</span><span${w('boarding')}></span></div><div class="mid">${end('PHL', '17:15', 'from')}<div><span class="way">${PLANE}</span>${clock}</div>${end('SFO', '20:37', 'to')}</div><div class="foot"${w('gate')}></div></div>
      <div class="card3 dark"><div class="cap">${MARK}<span>AA 1456</span><span${w('flying')}></span></div><div class="mid">${end('PHL', '17:15', 'from')}<div><span class="way half">${PLANE}</span><span class="left2">3:11:20</span></div>${end('SFO', '20:37', 'to')}</div></div></div>`); inTurn(c, 1.4); said(box, api);
    const all = c.querySelectorAll('.left'); let tick = 0, t0 = 0;
    const show = () => { const s = 4200 - Math.floor((performance.now() - t0) / 1000) % 3600, z = (n) => String(n).padStart(2, '0'); all.forEach((e) => { e.textContent = `${Math.floor(s / 3600)}:${z(Math.floor(s / 60) % 60)}:${z(s % 60)}`; }); };
    return { start() { t0 = performance.now(); show(); tick = setInterval(show, 250); }, stop() { clearInterval(tick); } };
  };

  /* land under a place (radians), from the half-degree grid */
  let LAND = null;
  function land(lon, lat) {
    if (!LAND) { const C = window.COUNTRIES, m = new Uint8Array(C.w * C.h), b = atob(C.runs); for (let i = 0, at = 0; i < b.length; i += 3) { const n = b.charCodeAt(i + 1) | (b.charCodeAt(i + 2) << 8); if (b.charCodeAt(i)) m.fill(1, at, at + n); at += n; } LAND = { w: C.w, h: C.h, m }; }
    const { w: W, h: H, m } = LAND; let u = (lon + Math.PI) / TAU * W - 0.5; const v = clamp((0.5 - lat / Math.PI) * H - 0.5, 0, H - 1.001); if (u < 0) u += W;
    const x = Math.floor(u), y = Math.floor(v), fx = u - x, fy = v - y, a = x % W, b = (x + 1) % W;
    return (m[y * W + a] * (1 - fx) + m[y * W + b] * fx) * (1 - fy) + (m[(y + 1) * W + a] * (1 - fx) + m[(y + 1) * W + b] * fx) * fy;
  }
  /* the blue look's dotted earth, with every way out of Philadelphia */
  ART.globe = (box, api) => {
    const A = window.ATLAS.ports, to = window.ATLAS.routes.filter((r) => r[0] === 'PHL' || r[1] === 'PHL').map((r) => (r[0] === 'PHL' ? r[1] : r[0])); for (const c of ['LHR', 'DOH']) if (!to.includes(c)) to.push(c);
    const more = { LHR: [-.45, 51.47], DOH: [51.6, 25.27] }, W = to.map((c) => ({ c, on: way(PHL, A[c] || more[c]) }));
    return canvas(box, { inset: 0, width: '100%', height: '100%' }, (g, vw, vh, t) => {
      const { r: R, cx: x0, cy: y0 } = ART.place(vw, vh), P = R / (vw < 600 ? 30 : 44), lon0 = (-80 + 9 * Math.sin(t / 5)) * D2R, lat0 = 33 * D2R, sl = Math.sin(lat0), cl = Math.cos(lat0), grow = ease(t / 1.4), path = new Path2D(), sea = new Path2D(), n = Math.ceil(R / P);
      for (let y = -n; y <= n; y++) for (let x = -n; x <= n; x++) {
        const q = Math.hypot(x, y) * P / R; if (q > 1) continue; const c = Math.asin(q), sc = Math.sin(c), cc = Math.cos(c), d = q || 1e-9, ux = x * P / R / d, uy = -y * P / R / d;
        const lat = Math.asin(clamp(cc * sl + uy * sc * cl, -1, 1)); let lon = lon0 + Math.atan2(ux * sc, cl * cc - uy * sl * sc); if (lon > Math.PI) lon -= TAU; if (lon < -Math.PI) lon += TAU;
        const k = land(lon, lat), rim = Math.min(1, (1 - q) * 9 + .12), px = x0 + x * P, py = y0 + y * P; if (k > .3) { const e = P * (.14 + .28 * k) * rim * grow; path.moveTo(px + e, py); path.arc(px, py, e, 0, TAU); } else { const e = P * .085 * rim; sea.rect(px - e, py - e, 2 * e, 2 * e); }
      }
      g.fillStyle = 'rgba(255,255,255,.55)'; g.fill(sea); g.fillStyle = '#fff'; g.fill(path);
      const put = (v, h = 1) => { const l = Math.atan2(v[1], v[0]) - lon0, p = Math.asin(clamp(v[2], -1, 1)); return [x0 + Math.cos(p) * Math.sin(l) * R * h, y0 - (cl * Math.sin(p) - sl * Math.cos(p) * Math.cos(l)) * R * h, sl * Math.sin(p) + cl * Math.cos(p) * Math.cos(l)]; };
      const go = ease((t - .7) / 1.8), dot = (q, s, c) => { if (q[2] < .04) return; g.fillStyle = c; g.beginPath(); g.arc(q[0], q[1], s, 0, TAU); g.fill(); }, S = scale(vw, vh);
      g.strokeStyle = '#0a141c'; g.lineWidth = 4 * S; g.lineCap = 'round';
      for (const { on } of W) { g.beginPath(); let pen = false; for (let i = 0; i <= 50 * go; i++) { const u = i / 50, q = put(on(u), 1 + .12 * Math.sin(u * Math.PI)); if (q[2] < .04) { pen = false; continue; } if (pen) g.lineTo(q[0], q[1]); else g.moveTo(q[0], q[1]); pen = true; } g.stroke(); }
      g.font = `700 ${28 * S}px ${FACE}`; g.textBaseline = 'middle';
      if (go >= 1) for (const { c, on } of W) { const q = put(on(1)); dot(q, 9 * S, '#ff4d1f'); if (q[2] > .1) { const over = q[0] < x0 + 20 * S; g.fillStyle = '#0a141c'; g.textAlign = 'left'; g.fillText(c, q[0] + (over ? -10 : 17) * S, q[1] + (over ? -27 : 2) * S); } }
      const a = put(vec(PHL)); dot(a, 14 * S, '#ff4d1f'); g.fillStyle = '#0a141c'; g.textAlign = 'left'; g.font = `700 ${36 * S}px ${FACE}`; g.fillText('PHL', a[0] + 22 * S, a[1] + 24 * S);
    }, api.calm);
  };

  const plane = (op) => window.PLANES.find((p) => p[0] === op);
  ART.plane = (box) => { html(box, `<div class="jet">${plane('AAL')[2]}</div>`); };
  ART.fleet = (box) => { inTurn(html(box, `<div class="fleet rise">${['AAL', 'DAL', 'CXA', 'QTR', 'BAW', 'UAE'].map((o) => { const p = plane(o); return `<div style="width:${p[3][2] / 76 * 100}%">${p[2]}</div>`; }).join('')}</div>`)); };
  ART.tails = (box) => { inTurn(html(box, `<div class="tails rise">${window.TAILS.map(([, s, b]) => { const n = b[3] * .78; return `<div>${s.replace(/viewBox="[^"]+"/, `viewBox="${b[0] + b[2] - n - .25} ${b[1] + .05} ${n} ${n}"`)}</div>`; }).join('')}</div>`), .5); };

  /* the flight seen from behind the aircraft (the app's journey.js), larger than the phone: over the dots, then over the real earth */
  let fly = { at: 3200, when: 0 };
  /* the airports' names on it (the app's own puts Chinese beside the code) */
  window.tagText = (x, [s], X, Y, align) => { x.save(); x.font = `700 15px ${FACE}`; x.textAlign = align; x.textBaseline = 'middle'; x.lineWidth = 6; x.lineJoin = 'round'; x.strokeText(s, X, Y); x.fillText(s, X, Y); x.restore(); };
  const TOWNS = [[-118.24, 34.05], [-87.63, 41.88], [-96.8, 32.78], [-79.38, 43.65], [-104.99, 39.74], [-93.27, 44.98], [-115.14, 36.17], [-71.06, 42.36], [-80.19, 25.76], [-95.37, 29.76]];
  const journey = (real) => (box, api) => {
    const c = document.createElement('canvas'), E = window.Earth; box.append(c);
    const J = new window.Journey(c, real ? { ground: 'rgba(0,0,0,.5)', land: '#fff', sea: 'rgba(255,255,255,.3)', space: 'rgba(255,255,255,.14)', line: '#fff', text: '#fff', shade: 'rgba(0,0,0,.5)' } : { ground: '#0a141c', land: '#93ccf6', sea: 'rgba(147,204,246,.5)', space: 'rgba(255,255,255,.14)', line: '#fff', text: '#fff', shade: 'rgba(0,0,0,.5)' });
    J.set({ a: PHL, b: SFO, from: 'PHL', to: 'SFO', dep: DEP, arr: ARR, colors: { body: '#e3e6e8', tail: '#c2202e', engine: '#d8dce0', winglet: '#ccd4db' } });
    const words = () => { J.cities = TOWNS.map(([lon, lat], i) => ({ lon, lat, name: api.say().cities[i] })); }; words();
    const draw = J.draw.bind(J); J.draw = (now) => { if (!c.clientWidth) return; E.on = real; try { draw(now); } finally { E.on = false; } };
    return { words, start() { if (real) E.load(); const gone = performance.now() - fly.when; J.at = gone < 1500 ? fly.at + gone : 3200; J.start(); }, stop() { fly = { at: J.at, when: performance.now() }; J.stop(); }, again() { J.at = 3200; } };
  };
  ART.journey = journey(false); ART.night = journey(true);

  ART.icons = (box) => { inTurn(html(box, `<div class="icons rise">${[['#93ccf6', '#fff'], ['#0b0c0d', '#fff']].map(([b, f]) => `<div><svg viewBox="0 0 512 512"><rect width="512" height="512" fill="${b}"/><g fill="${f}"><path d="M420 80 Q240 360 -24 440 L0 526 Q282 410 420 80 Z"/><path d="M456 102 Q300 412 40 532 L118 560 Q334 428 456 102 Z"/></g></svg></div>`).join('')}</div>`), 2); };
  ART.stays = (box, api) => { inTurn(html(box, `<dl class="stays rise">${[0, 1, 2, 3, 4].map((i) => `<div><dt${w(`stays.${i}`)}></dt><dd${w('here')}></dd></div>`).join('')}</dl>`)); said(box, api); };
})();
