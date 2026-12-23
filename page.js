/* Flylogue's page — one page a swipe, a scroll gesture, a key or a dot. The words go at once and the next rise in; the
   picture fades where it is; the phone stays, and only its screen changes */
(function () {
  'use strict';
  const $ = (id) => document.getElementById(id), calm = matchMedia('(prefers-reduced-motion: reduce)');
  const COLOR = { sky: '#93ccf6', paper: '#f3f8fc', ink: '#0a141c', hot: '#ff4d1f', black: '#08090a' };
  const P = window.PAGES, N = P.length, A = window.ART, deck = $('deck');
  const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };

  /* the language: asked for in the address (?lang=zh), else the last one chosen, else the browser's */
  let lang = new URLSearchParams(location.search).get('lang');
  if (lang !== 'en' && lang !== 'zh') { try { lang = localStorage.getItem('flylogue.lang'); } catch (e) {} }
  if (lang !== 'en' && lang !== 'zh') lang = /^zh/i.test(navigator.language || '') ? 'zh' : 'en';
  const say = () => window.SAY[lang];

  /* ── build ── */
  const layer = (t) => { const l = el('i'); l.style.background = COLOR[t]; $('wash').append(l); return l; };
  layer('sky').style.opacity = 1;
  const shared = {}; // pages that keep one picture between them
  P.forEach((S, i) => {
    S.wash = i ? layer(S.t) : null; S.el = el('section', 'slide'); $('words').append(S.el);
    S.pic = (S.g && shared[S.g]) || el('div', `art a-${S.g || S.art}`); if (S.g) shared[S.g] = S.pic; $('arts').append(S.pic);
  });
  function write() {
    document.documentElement.lang = lang === 'zh' ? 'zh-Hans' : 'en'; document.title = lang === 'zh' ? '飞记 Flylogue' : 'Flylogue';
    P.forEach((S) => {
      const [title, line, ...figs] = S[lang], h = el('h1'), p = el('p');
      if (lang === 'zh') line.split(/(?<=[，。？])/).forEach((t) => p.append(el('span', 'ph', t))); else p.textContent = line; // Chinese breaks between phrases, never inside one
      S.el.textContent = ''; S.el.setAttribute('aria-label', title);
      [...title].forEach((c, k) => { const o = el('span', 'ch'), q = el('span', '', c === ' ' ? '\u00a0' : c); q.style.animationDelay = `${k * 32}ms`; o.append(q); h.append(o); });
      p.style.setProperty('--n', 1); const top = el('div', 'top'); top.append(h, p); S.el.append(top);
      if (S.credits) { const b = el('button', 'more', say().credits); b.type = 'button'; b.addEventListener('click', () => sheet(true)); top.append(b); }
      if (figs.length) { const st = el('div', 'stats'); figs.forEach(([b, t], k) => { const d = el('div'); d.style.setProperty('--n', k + 2); d.append(el('b', '', b), el('span', '', t)); st.append(d); }); S.el.append(st); }
    });
    $('lang').setAttribute('aria-label', say().lang); $('lang').dataset.l = lang; $('pager').setAttribute('aria-label', say().pages);
    dots.forEach((b, i) => b.setAttribute('aria-label', P[i][lang][0]));
    $('sheetTitle').textContent = say().credits; $('sheetX').setAttribute('aria-label', say().close); const dl = $('sheetList'); dl.textContent = '';
    window.CREDITS.forEach(([en, zh, by, byZh]) => { const d = el('div'); d.append(el('dt', '', lang === 'zh' ? zh : en), el('dd', '', lang === 'zh' && byZh ? byZh : by)); dl.append(d); });
    document.querySelectorAll('#arts [data-w]').forEach((e) => { e.textContent = e.dataset.w.split('.').reduce((o, k) => o[k], say()); });
    fit();
  }

  /* ── the phone's screen: a film of the app a page, each over the last ── */
  const films = new Map(); let top = 1, shown = null, want = '';
  const path = (name) => `films/${lang}/${name}.mp4`;
  function film(name) {
    const src = path(name); let v = films.get(src);
    if (!v) { v = el('video'); v.muted = v.defaultMuted = v.playsInline = true; v.setAttribute('muted', ''); v.setAttribute('playsinline', ''); v.preload = 'auto'; v.disablePictureInPicture = true; v.src = src; films.set(src, v); $('glass').append(v); }
    return v;
  }
  function screen(name, near) {
    const v = film(name), src = path(name), end = () => (calm.matches ? Math.max(0, (v.duration || 6) - 0.05) : 0); want = src;
    const go = () => { if (want !== src) return; v.style.zIndex = ++top; v.classList.add('on'); const old = shown; shown = v; if (old && old !== v) setTimeout(() => { if (shown !== old) { old.classList.remove('on'); old.pause(); } }, 600); if (!calm.matches) v.play().catch(() => {}); };
    const at = () => { const e = end(); if (Math.abs(v.currentTime - e) < 0.02 && !v.seeking) go(); else { v.addEventListener('seeked', go, { once: true }); v.currentTime = e; } };
    v.pause(); if (v.readyState >= 2) at(); else v.addEventListener('loadeddata', at, { once: true });
    const keep = new Set([src, ...near.filter(Boolean).map(path)]);
    setTimeout(() => { if (want === src) near.forEach((n) => n && film(n)); }, 350); // the neighbours, once this one is on its way
    for (const [k, o] of films) if (o !== v && o !== shown && !keep.has(k)) { o.removeAttribute('src'); o.load(); o.remove(); films.delete(k); }
  }

  /* ── every digit rolls to its place on its own reel ── */
  function tumble(b, wait) {
    const t = b.firstChild, host = b.parentElement;
    if (calm.matches || b._reels || !t || !/\d/.test(t.data) || !b.offsetWidth) return;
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

  /* a title or figure too wide for its place is made smaller */
  function fit() {
    for (const S of P) for (const e of S.el.querySelectorAll('h1, .stats b')) {
      e.style.fontSize = ''; const w = e.parentElement.clientWidth, sw = e.tagName === 'H1' ? [...e.children].reduce((a, c) => a + c.getBoundingClientRect().width, 0) : e.getBoundingClientRect().width;
      if (w && sw > w) e.style.fontSize = `${parseFloat(getComputedStyle(e).fontSize) * w / sw * 0.985}px`;
    }
  }

  /* ── turning ── */
  let at = -1, live = null;
  const api = { calm, el, say, get lang() { return lang; }, film: () => films.get(want), fig(k, s) { const b = P[at].el.querySelectorAll('.stats b')[k]; if (b && !b._reels && b.textContent !== s) b.textContent = s; } };
  const showFilm = () => screen(P[at].film, [P[at + 1] && P[at + 1].film, P[at - 1] && P[at - 1].film]);
  function turn(i) {
    i = Math.max(0, Math.min(N - 1, i)); if (i === at) return;
    const was = at, S = P[i]; at = i;
    P.forEach((q, j) => { q.el.classList.toggle('on', j === i); q.el.setAttribute('aria-hidden', String(j !== i)); q.el.inert = j !== i; q.pic.classList.toggle('on', q.pic === S.pic); if (q.wash) q.wash.style.opacity = i >= j ? 1 : 0; dots[j].classList.toggle('on', j === i); });
    if (was >= 0) still(P[was].el);
    deck.dataset.t = S.t; document.querySelector('meta[name=theme-color]').content = COLOR[S.t]; document.documentElement.style.backgroundColor = document.body.style.backgroundColor = COLOR[S.t];
    if (live && live.stop) live.stop();
    live = S.run || (S.run = (A[S.art] && A[S.art](S.pic, api)) || {});
    if (live.start) live.start();
    showFilm(); S.el.querySelectorAll('.stats b').forEach((b, k) => tumble(b, 240 + k * 90));
    try { history.replaceState(null, '', `${location.search}#${i + 1}`); } catch (e) {}
  }

  /* ── dots: a click, or a finger along them ── */
  const pager = $('pager');
  const dots = P.map((S, i) => { const b = el('button'); b.type = 'button'; b.addEventListener('click', () => turn(i)); pager.append(b); return b; });
  let slide = null;
  const follow = (e) => { let best = 0, d = 1e9; dots.forEach((b, j) => { const r = b.getBoundingClientRect(), q = Math.abs(r.left + r.width / 2 - e.clientX); if (q < d) { d = q; best = j; } }); if (best !== slide) { slide = best; turn(best); } };
  pager.addEventListener('pointerdown', (e) => { e.preventDefault(); try { pager.setPointerCapture(e.pointerId); } catch (x) {} slide = null; pager.classList.add('drag'); follow(e); });
  pager.addEventListener('pointermove', (e) => { if (slide != null) follow(e); });
  for (const ev of ['pointerup', 'pointercancel']) pager.addEventListener(ev, () => { slide = null; pager.classList.remove('drag'); });

  /* ── a page a gesture: read from the gesture itself, so its momentum never turns a second page ── */
  let last = 0, size = 0, held = false, low = 0, up = 0, turned = 0;
  window.addEventListener('wheel', (e) => {
    if (open) return; e.preventDefault(); if (e.ctrlKey) return;
    const d = Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY, m = Math.abs(d) * (e.deltaMode ? 30 : 1), now = performance.now(), gap = now - last;
    if (gap > 400 || (gap > 140 && m >= size)) held = false; // the fingers had stopped
    last = now; size = m;
    if (held) { if (m < low) { low = m; up = 0; } else if (m > low * 1.6 + 8) up++; if (now - turned > 520 && up >= 2) held = false; else return; } // the same gesture, unless it clearly speeds up again
    if (m < 6 || now - turned < 260) return;
    held = true; low = 1e9; up = 0; turned = now; turn(at + (d > 0 ? 1 : -1));
  }, { passive: false });
  let f = null;
  window.addEventListener('touchstart', (e) => { const t = e.touches[0]; f = !open && e.touches.length === 1 && !e.target.closest('.pager, button') ? { x: t.clientX, y: t.clientY } : null; }, { passive: true });
  window.addEventListener('touchmove', (e) => {
    if (open) return; if (e.cancelable) e.preventDefault(); if (!f) return;
    const t = e.touches[0], dx = t.clientX - f.x, dy = t.clientY - f.y, d = Math.abs(dx) > Math.abs(dy) ? dx : dy;
    if (Math.abs(d) > 38) { f = null; turn(at + (d < 0 ? 1 : -1)); }
  }, { passive: false });
  window.addEventListener('keydown', (e) => {
    if (e.metaKey || e.ctrlKey || e.altKey) return;
    if (open) { if (e.key === 'Escape') sheet(false); return; }
    if ((e.key === ' ' || e.key === 'Enter') && e.target.closest && e.target.closest('button')) return;
    const d = { ArrowRight: 1, ArrowDown: 1, PageDown: 1, ' ': e.shiftKey ? -1 : 1, ArrowLeft: -1, ArrowUp: -1, PageUp: -1 }[e.key];
    if (d) { e.preventDefault(); if (!e.repeat) turn(at + d); } else if (e.key === 'Home') turn(0); else if (e.key === 'End') turn(N - 1);
  });
  $('glass').addEventListener('click', () => { if (shown && !calm.matches) { shown.currentTime = 0; shown.play().catch(() => {}); if (live && live.again) live.again(); } }); // a tap on the phone plays its film again
  window.addEventListener('hashchange', () => { const i = parseInt(location.hash.slice(1), 10); if (i) turn(i - 1); });
  let sized = 0; window.addEventListener('resize', () => { fit(); clearTimeout(sized); sized = setTimeout(() => { if (live && live.size) live.size(); }, 60); });
  document.addEventListener('visibilitychange', () => { if (!document.hidden && shown && shown.paused && !shown.ended && !calm.matches) shown.play().catch(() => {}); });

  /* ── the language button, and the credits ── */
  $('lang').addEventListener('click', () => { lang = lang === 'zh' ? 'en' : 'zh'; try { localStorage.setItem('flylogue.lang', lang); } catch (e) {} try { history.replaceState(null, '', `?lang=${lang}#${at + 1}`); } catch (e) {} still(P[at].el); write(); showFilm(); if (live && live.words) live.words(); });
  let open = false, back = null;
  function sheet(on) { open = on; $('sheet').classList.toggle('on', on); $('sheet').setAttribute('aria-hidden', String(!on)); if (on) { back = document.activeElement; $('sheetX').focus(); } else if (back) back.focus(); }
  $('sheetX').addEventListener('click', () => sheet(false)); $('sheet').addEventListener('click', (e) => { if (e.target === $('sheet')) sheet(false); });

  write(); if (document.fonts && document.fonts.ready) document.fonts.ready.then(fit);
  turn((parseInt(location.hash.slice(1), 10) || 1) - 1);
  setTimeout(() => window.Earth.load(), 1200); // the next page's earth, ready before it is wanted
})();
