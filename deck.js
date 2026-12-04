/* Jetmori slides — one page a swipe, a scroll gesture, an arrow key, space or a dot. The words go at once and the next
   ones rise in; the picture fades where it is; the phone stays, and only its screen changes */
(function () {
  'use strict';
  const $ = (id) => document.getElementById(id), calm = matchMedia('(prefers-reduced-motion: reduce)');
  const COLOR = { sky: '#93ccf6', paper: '#f3f8fc', ink: '#0a141c', hot: '#ff4d1f', black: '#08090a' };
  const A = window.ART, deck = $('deck');

  const SLIDES = [
    { id: 'jetmori', t: 'sky', h: 'Jetmori', p: 'Your next flight, the way to the airport, and everywhere you have flown.', s: [['4,048', 'Km, Philadelphia to San Francisco'], ['6h 22', 'In the air']], clip: 'home' },
    { id: 'black', t: 'black', h: 'Jetmori', p: 'In black, over the real earth, lit by the real sun.', s: [['3D', 'A live earth. Drag to turn it'], ['24 h', 'Of sun in 24 seconds']], clip: 'black' },
    { id: 'stack', t: 'paper', h: 'Stack', p: 'Plain HTML, CSS and JavaScript, in a native iPhone shell.', s: [['0', 'Frameworks'], ['4', 'Swift plugins of our own']], clip: 'about' },
    { id: 'tickets', t: 'sky', h: 'Tickets', p: 'Past, next and later. The next flight is always in front.', s: [['17:15', 'Leaves Philadelphia'], ['20:37', 'Lands in San Francisco']], clip: 'tickets' },
    { id: 'reading', t: 'ink', h: 'Reading', p: 'Vision and PDFKit read a photo, PDF or email on the phone.', s: [['4', 'Kinds of barcode'], ['0', 'Files uploaded']], clip: 'read' },
    { id: 'parsing', t: 'paper', h: 'Parsing', p: 'The barcode first, then our rules, then Apple’s on-device model.', s: [['13', 'Facts a flight'], ['3', 'Readers, one answer']], clip: 'typed' },
    { id: 'checking', t: 'sky', h: 'Checking', p: 'Two sources check every flight. Blanks fill in. Your own words stay until you tap.', s: [['2', 'Sources'], ['1', 'Tap to agree']], clip: 'check' },
    { id: 'server', t: 'ink', h: 'Server', p: 'The key stays on our own server. The phone only proves it is real.', s: [['20', 'Lookups a day'], ['1.1 s', 'Between them']], clip: 'refresh' },
    { id: 'ontime', t: 'sky', h: 'On time', p: 'One tap on Locate, and the phone knows when to leave. It reminds you, too.', s: [['14:56', 'Leave by'], ['2 h', 'At the airport']], clip: 'leave' },
    { id: 'go', t: 'hot', h: 'Go', p: 'OSRM for the road, Transitous for the rail, MapKit for both.', s: [['27 min', 'The average drive to PHL'], ['58%', 'Of Philadelphia within 30']], clip: 'go' },
    { id: 'airport', t: 'paper', h: 'Airport', p: 'Places from OpenStreetMap, photos from Wikimedia, weather from Open-Meteo.', s: [['66', 'Places at PHL'], ['60', 'Photos that work offline']], clip: 'port' },
    { id: 'aircraft', t: 'sky', h: 'Aircraft', p: 'Traced from line drawings, painted in the airline’s colours, all vector.', s: [['42', 'Types'], ['67', 'Liveries']], clip: 'craft' },
    { id: 'journey', t: 'ink', h: 'Journey', p: 'The same dots, seen from behind your own aircraft.', s: [['4,048', 'Km, on a great circle'], ['3D', 'Without a 3D library']], clip: 'journey' },
    { id: 'night', t: 'black', h: 'Night', p: 'The same flight over NASA’s earth. Night falls on the way, as it will.', s: [['3', 'Satellite pictures'], ['1', 'Shader']], clip: 'night' },
    { id: 'globe', t: 'sky', h: 'Globe', p: 'A grid of dots. Each one looks down and asks: land or sea?', s: [['259,200', 'Cells of earth'], ['131', 'Airports']], clip: 'globe' },
    { id: 'a_general', g: 'earth', t: 'black', h: 'Atlas', p: 'Everywhere you have flown, on one earth. Here with sample flights.', s: [['89', 'Sample flights'], ['380,677', 'Km']], clip: 'x_general' },
    { id: 'a_crossed', g: 'earth', t: 'black', h: 'Crossed', p: 'Great circles over a half-degree grid of countries, in five Fisher-Jenks shades.', s: [['30', 'Countries crossed'], ['34%', 'Over ocean']], clip: 'x_crossed' },
    { id: 'a_network', g: 'earth', t: 'black', h: 'Network', p: 'Yours over every airline’s: 67,663 routes from OpenFlights, drawn with datashader.', s: [['18,930', 'Pairs of airports'], ['41', 'Yours']], clip: 'x_network' },
    { id: 'a_routes', g: 'earth', t: 'black', h: 'Routes', p: 'The more you fly it, the thicker it gets.', s: [['41', 'Routes'], ['×8', 'New York to San Francisco']], clip: 'x_routes' },
    { id: 'a_airports', g: 'earth', t: 'black', h: 'Airports', p: 'Every take-off and landing builds a tower.', s: [['33', 'Airports'], ['×65', 'JFK']], clip: 'x_airports' },
    { id: 'a_airlines', t: 'hot', h: 'Airlines', p: 'Who flies you most. Each tail is code: a vector livery, cut to the fin.', s: [['22', 'Airlines'], ['17%', 'American']], clip: 'x_airlines' },
    { id: 'a_distance', g: 'earth', t: 'black', h: 'Distance', p: 'The shortest way is a great circle, so the longest flight goes over the top.', s: [['12,970', 'Km, JFK to Hong Kong'], ['530', 'Hours in the air']], clip: 'x_distance' },
    { id: 'a_types', t: 'sky', h: 'Types', p: 'What you fly on, side by side at one scale.', s: [['23', 'Types'], ['×13', 'Airbus A321neo']], clip: 'x_types' },
    { id: 'a_departures', g: 'earth', t: 'black', h: 'Hours', p: 'The sun goes round. Each flight lights up when its hour comes.', s: [['08:00', 'The usual hour'], ['49%', 'In the morning']], clip: 'x_departures' },
    { id: 'a_years', g: 'earth', t: 'black', h: 'Years', p: 'Every flight in the order it was flown. Any page shares as a picture.', s: [['2026', 'And counting'], ['×15', 'May, the busiest month']], clip: 'x_years' },
    { id: 'private', t: 'paper', h: 'Private', p: 'No account. No analytics. No ads.', s: [['0', 'Accounts'], ['0', 'Trackers']], clip: 'privacy' },
    { id: 'credits', t: 'sky', h: 'Thanks', p: 'Built on open data and open source.', s: [['5500', 'MUSA, Geospatial Data Science'], ['2026', 'Final project']], clip: 'home' },
  ];
  const N = SLIDES.length;

  /* ── build ── */
  const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };
  const shared = {}; // slides that keep one picture between them
  const layer = (t) => { const l = el('i'); l.style.background = COLOR[t]; $('wash').append(l); return l; };
  layer('sky').style.opacity = 1;
  SLIDES.forEach((S, i) => {
    S.wash = i ? layer(S.t) : null;
    const s = (S.el = el('section', 'slide')), h = el('h1'); s.setAttribute('aria-label', S.h);
    [...S.h].forEach((c, k) => { const o = el('span', 'ch'), q = el('span', '', c === ' ' ? ' ' : c); q.style.animationDelay = `${k * 32}ms`; o.append(q); h.append(o); });
    const st = el('div', 'stats');
    S.s.forEach(([b, t], k) => { const d = el('div'); d.style.setProperty('--n', k + 2); d.append(el('b', '', b), el('span', '', t)); st.append(d); });
    const p = el('p', '', S.p); p.style.setProperty('--n', 1);
    s.append(h, p, st); $('words').append(s);
    S.art = (S.g && shared[S.g]) || el('div', `art a-${S.g || S.id}`); if (S.g) shared[S.g] = S.art; $('arts').append(S.art);
  });

  /* ── the phone's screen: a film of the app a slide, each over the last ── */
  const films = new Map(); let top = 1, shown = null;
  function film(name) {
    let v = films.get(name);
    if (!v) { v = el('video'); v.muted = true; v.defaultMuted = true; v.playsInline = true; v.setAttribute('playsinline', ''); v.preload = 'auto'; v.src = `assets/clips/${name}.mp4`; films.set(name, v); $('glass').append(v); }
    return v;
  }
  function screen(name, soon) {
    const v = film(name);
    const up = () => { if (want !== name) return; v.style.zIndex = ++top; v.classList.add('on'); const old = shown; shown = v; if (old && old !== v) setTimeout(() => { if (shown !== old) { old.classList.remove('on'); old.pause(); } }, 600); };
    want = name;
    v.loop = false; v.pause();
    if (shown === v) v.classList.add('on');
    const end = calm.matches ? Math.max(0, (v.duration || 8) - 0.05) : 0;
    const go = () => { if (want !== name) return; up(); if (!calm.matches) v.play().catch(() => {}); };
    const at = () => { if (Math.abs(v.currentTime - end) < 0.02 && !v.seeking) go(); else { v.addEventListener('seeked', go, { once: true }); v.currentTime = end; } };
    if (v.readyState >= 2) at(); else v.addEventListener('loadeddata', at, { once: true });
    if (soon) soon.forEach((n) => n && film(n));
    for (const [n, o] of films) if (o !== v && o !== shown && !(soon || []).includes(n)) { o.removeAttribute('src'); o.load(); o.remove(); films.delete(n); } // only the neighbours are kept ready
  }
  let want = '';

  /* ── every digit rolls to its place on its own reel ── */
  function tumble(b, wait) {
    const t = b.firstChild, host = b.parentElement;
    if (calm.matches || b._reels || !t || !/\d/.test(t.data)) return;
    const cs = getComputedStyle(b), at = host.getBoundingClientRect(), r = document.createRange(), over = el('em', 'digits'), going = [];
    over.setAttribute('aria-hidden', 'true'); Object.assign(over.style, { fontSize: cs.fontSize, letterSpacing: cs.letterSpacing });
    let k = 0;
    for (let i = 0; i < t.data.length; i++) {
      const c = t.data[i]; if (c === ' ') continue;
      r.setStart(t, i); r.setEnd(t, i + 1);
      const q = r.getBoundingClientRect(), one = el('u'); if (!q.width) continue;
      Object.assign(one.style, { left: `${q.left - at.left - host.clientLeft}px`, top: `${q.top - at.top - host.clientTop}px`, width: `${q.width + 2}px`, height: `${q.height}px`, lineHeight: `${q.height}px`, letterSpacing: 'inherit' });
      if (/\d/.test(c)) {
        const reel = el('i'), rows = 10 + +c; reel.textContent = Array.from({ length: rows + 1 }, (_, j) => j % 10).join('\n'); reel.style.letterSpacing = 'inherit'; one.append(reel);
        going.push(reel.animate([{ transform: 'none' }, { transform: `translateY(${-rows * q.height}px)` }], { duration: 1000 + k * 110, delay: wait + k * 30, easing: 'cubic-bezier(.22, .75, .18, 1)', fill: 'both' }).finished); k++;
      } else one.textContent = c;
      over.append(one);
    }
    b._reels = over; host.append(over); b.style.webkitTextFillColor = 'transparent';
    Promise.all(going).catch(() => {}).then(() => { over.remove(); b._reels = null; b.style.webkitTextFillColor = ''; });
  }
  const still = (s) => s.querySelectorAll('.stats b').forEach((b) => { if (b._reels) { b._reels.remove(); b._reels = null; b.style.webkitTextFillColor = ''; } });

  /* a title or figure too wide for its column is made smaller */
  function fit() {
    for (const S of SLIDES) for (const e of S.el.querySelectorAll('h1, .stats b')) {
      e.style.fontSize = ''; const w = S.el.clientWidth, sw = e.tagName === 'H1' ? [...e.children].reduce((a, c) => a + c.getBoundingClientRect().width, 0) : e.getBoundingClientRect().width;
      if (sw > w) e.style.fontSize = `${parseFloat(getComputedStyle(e).fontSize) * w / sw * 0.985}px`;
    }
  }

  /* ── turning ── */
  let at = -1, live = null;
  function paint(t) { deck.dataset.t = t; document.querySelector('meta[name=theme-color]').content = COLOR[t]; document.body.style.backgroundColor = COLOR[t]; }
  function turn(i) {
    i = Math.max(0, Math.min(N - 1, i)); if (i === at) return;
    const was = at; at = i; const S = SLIDES[i];
    SLIDES.forEach((q, j) => { q.el.classList.toggle('on', j === i); q.art.classList.toggle('on', q.art === S.art); q.el.setAttribute('aria-hidden', String(j !== i)); if (q.wash) { q.wash.style.opacity = i >= j ? 1 : 0; } dots[j].classList.toggle('on', j === i); });
    if (was >= 0) still(SLIDES[was].el);
    paint(S.t);
    if (live && live.stop) live.stop();
    const make = A[S.id]; live = S.run || (S.run = (make && make(S.art, api)) || {});
    if (live.start) live.start();
    screen(S.clip, [SLIDES[i + 1] && SLIDES[i + 1].clip, SLIDES[i - 1] && SLIDES[i - 1].clip]);
    S.el.querySelectorAll('.stats b').forEach((b, k) => tumble(b, 240 + k * 90));
    history.replaceState(null, '', `#${i + 1}`);
  }
  const api = { calm, fig(k, s) { const b = SLIDES[at].el.querySelectorAll('.stats b')[k]; if (b && !b._reels && b.textContent !== s) b.textContent = s; }, el, color: COLOR, film: () => films.get(want), /* the Atlas slide takes its page's colour */ tint(t) { paint(t); extra.style.background = COLOR[t]; extra.style.opacity = 1; }, untint() { extra.style.opacity = 0; } };
  const extra = el('i'); $('wash').append(extra); extra.style.transition = 'opacity .6s, background-color .8s cubic-bezier(.2,.8,.2,1)';

  /* ── dots: a click, or a finger along them ── */
  const pager = $('pager');
  const dots = SLIDES.map((S, i) => { const b = el('button'); b.setAttribute('aria-label', S.h); b.tabIndex = -1; b.addEventListener('click', () => turn(i)); pager.append(b); return b; });
  let slide = null;
  const follow = (e) => { let best = 0, d = 1e9; dots.forEach((b, j) => { const r = b.getBoundingClientRect(), q = Math.abs(r.left + r.width / 2 - e.clientX); if (q < d) { d = q; best = j; } }); if (best !== slide) { slide = best; turn(best); } };
  pager.addEventListener('pointerdown', (e) => { e.preventDefault(); pager.setPointerCapture(e.pointerId); slide = null; pager.classList.add('drag'); follow(e); });
  pager.addEventListener('pointermove', (e) => { if (slide != null) follow(e); });
  for (const ev of ['pointerup', 'pointercancel']) pager.addEventListener(ev, () => { slide = null; pager.classList.remove('drag'); });

  /* ── a page a gesture: read from the gesture itself, so its momentum never turns a second page ── */
  let last = 0, size = 0, held = false, low = 0, up = 0, turned = 0;
  window.addEventListener('wheel', (e) => {
    e.preventDefault();
    if (e.ctrlKey) return;
    const d = Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY, m = Math.abs(d) * (e.deltaMode ? 30 : 1), now = performance.now(), gap = now - last;
    // the fingers had stopped (a stall in the middle of the momentum comes back weaker than it left)
    if (gap > 400 || (gap > 140 && m >= size)) { held = false; }
    last = now; size = m;
    if (held) { // still the same gesture, unless it clearly speeds up again
      if (m < low) { low = m; up = 0; } else if (m > low * 1.6 + 8) up++;
      if (now - turned > 520 && up >= 2) held = false; else return;
    }
    if (m < 6 || now - turned < 260) return;
    held = true; low = 1e9; up = 0; turned = now; turn(at + (d > 0 ? 1 : -1));
  }, { passive: false });
  let f = null;
  window.addEventListener('touchstart', (e) => { const t = e.touches[0]; f = e.touches.length === 1 && !e.target.closest('.pager') ? { x: t.clientX, y: t.clientY } : null; }, { passive: true });
  window.addEventListener('touchmove', (e) => {
    if (e.cancelable) e.preventDefault(); if (!f) return;
    const t = e.touches[0], dx = t.clientX - f.x, dy = t.clientY - f.y, d = Math.abs(dx) > Math.abs(dy) ? dx : dy;
    if (Math.abs(d) > 38) { f = null; turn(at + (d < 0 ? 1 : -1)); }
  }, { passive: false });
  window.addEventListener('keydown', (e) => {
    if (e.metaKey || e.ctrlKey || e.altKey) return;
    if (e.repeat) { e.preventDefault(); return; }
    const d = { ArrowRight: 1, ArrowDown: 1, PageDown: 1, Enter: 1, ' ': e.shiftKey ? -1 : 1, ArrowLeft: -1, ArrowUp: -1, PageUp: -1, Backspace: -1 }[e.key];
    if (d) { e.preventDefault(); turn(at + d); } else if (e.key === 'Home') turn(0); else if (e.key === 'End') turn(N - 1);
    else if (e.key === 'f') { if (document.fullscreenElement) document.exitFullscreen(); else document.documentElement.requestFullscreen && document.documentElement.requestFullscreen().catch(() => {}); }
  });
  $('glass').addEventListener('click', () => { if (shown && !calm.matches) { shown.currentTime = 0; shown.play().catch(() => {}); if (live && live.again) live.again(); } }); // a tap on the phone plays its film again
  window.addEventListener('hashchange', () => { const i = parseInt(location.hash.slice(1), 10); if (i) turn(i - 1); });
  window.addEventListener('resize', () => { fit(); if (live && live.size) live.size(); });
  document.addEventListener('visibilitychange', () => { if (!document.hidden && shown && shown.paused && !shown.ended && !calm.matches) shown.play().catch(() => {}); });

  fit(); if (document.fonts && document.fonts.ready) document.fonts.ready.then(fit);
  turn((parseInt(location.hash.slice(1), 10) || 1) - 1);
  setTimeout(() => window.Earth.load(), 1800); // the next slide's earth, ready before it is wanted
})();
