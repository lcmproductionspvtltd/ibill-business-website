const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const root = document.documentElement, body = document.body, calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), ease = t => t * t * (3 - 2 * t);
const isHome = body.dataset.page === 'home', hero = $('[data-hero]'), tour = $('[data-tour]'), closing = $('[data-closing]'), top = $('.top'), veil = $('.veil');
const say = JSON.parse(body.dataset.t), rtl = root.dir === 'rtl', side = rtl ? -1.25 : 1; // in Arabic the text sits on the right, so the view shifts left
let world = null, light = root.dataset.theme === 'light';

/* ---------- headings and read-along text ---------- */
$$('[data-read]').forEach(p => { p.innerHTML = p.textContent.split(' ').map(w => `<span>${w.replace(/[&<>]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c]))}</span>`).join(' '); });
const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } }), { rootMargin: '0px 0px -12% 0px' });
$$('.soft').forEach(h => io.observe(h));
$$('[data-rise]').forEach(h => { if (!hero || !hero.contains(h)) io.observe(h); });
const counter = new IntersectionObserver(es => es.forEach(e => {
  if (!e.isIntersecting) return; counter.unobserve(e.target); const n = +e.target.dataset.count; if (calm || !n) return;
  const from = n > 1000 ? n - 60 : 0, t0 = performance.now(), step = t => { const k = clamp((t - t0) / 1400); e.target.textContent = Math.round(from + (n - from) * (1 - (1 - k) ** 3)); if (k < 1) requestAnimationFrame(step); }; requestAnimationFrame(step);
}), { threshold: .4 });
$$('[data-count]').forEach(n => counter.observe(n));

/* ---------- opening: plays on every load and reload. Text never waits for the 3D ---------- */
if (location.hash && $(location.hash)) $(location.hash).scrollIntoView(); else scrollTo(0, 0);
requestAnimationFrame(() => { root.classList.add('lit'); if (hero) { hero.classList.add('go'); $('h1', hero).classList.add('in'); } });
let canvas = $('#world'); const stage = $('.stage'), still = $('.still'), net = navigator.connection || {};
// Until the live scene is ready (or when it cannot run at all) a still picture of the same view stands in.
let waiting = false, shown = '', svcQ = null, warp = 1, rush = 1, roll = 0;
const order = (body.dataset.order || '').split(',').filter(Boolean).map(Number);
function backdrop() {
  const live = !!world && world.has(target, svcQ); stage.classList.toggle('ready', live); if (live || !waiting) return;
  const scene = svcQ !== null ? 's' + ((order[Math.round(svcQ)] ?? 0) + 1) : target !== null ? Math.min(5, Math.max(1, Math.round(target))) : warp > .3 ? hero || atEnd ? 'home' : 'page' : 'stars', url = `/images/poster-${scene}${innerWidth < innerHeight ? '-m' : ''}.webp?v=${body.dataset.stills}`;
  if (url !== shown) { shown = url; still.style.backgroundImage = `url(${url})`; still.classList.add('on'); still.classList.toggle('open', target === null && svcQ === null); still.classList.toggle('flip', scene === 'page'); }
}
// The 3D runs on a thread of its own where the browser can do that, and inside the page everywhere else.
const view = () => ({ w: canvas.clientWidth || innerWidth, h: canvas.clientHeight || innerHeight, dpr: devicePixelRatio || 1 });
function scene3d() {
  const here = () => import(body.dataset.world); if (calm || body.dataset.base !== undefined || !window.Worker || !window.OffscreenCanvas || !canvas.transferControlToOffscreen) return here();
  return new Promise(done => {
    const t = new Worker(body.dataset.world, { type: 'module' }), send = (...a) => t.postMessage(a); let state = { start: false, gallery: false, tour: [], props: [] }, changed = () => {}, open = false, now = {};
    const back = () => { if (open) return; open = true; t.terminate(); const c = canvas.cloneNode(); canvas.replaceWith(c); canvas = c; here().then(done, () => done({ createWorld() { throw 0; } })); }; // this browser cannot: start again inside the page
    t.onerror = back; const late = setTimeout(back, 20000);
    const off = canvas.transferControlToOffscreen(), names = { order: order.length ? order : undefined, parts: [svc && 'gallery', tour && 'tour'].filter(Boolean), view: view() };
    t.postMessage(['init', off, names, '/public/fonts/inter-tight-latin-wght-normal.woff2'], [off]);
    t.onmessage = ({ data: [k, v] }) => {
      if (k === 'fail') return clearTimeout(late), back(); if (k === 'state') { state = v; return changed(); } if (k !== 'ready' || open) return; open = true; clearTimeout(late); addEventListener('resize', () => send('resize', view()));
      done({ createWorld: () => ({ async prepare() {}, onchange(f) { changed = f; }, start: () => send('start'), fetch: l => send('fetch', l), skipIntro: () => send('skipIntro'), pointer: (x, y) => send('pointer', x, y), has: (p, q = null) => state.start && (q !== null ? state.gallery : p === null || state.tour.includes(Math.min(5, Math.max(1, Math.round(p))))), hasProp: n => state.props.includes(n), at: v => { const key = JSON.stringify(v); if (key !== now) { now = key; send('at', v); } } }) });
    };
  });
}
function begin() {
  const t0 = performance.now(), hold = setTimeout(() => { waiting = true; update(); }, 900);
  scene3d().then(async m => {
    const w = m.createWorld(canvas, { reduced: calm, order: order.length ? order : undefined, parts: [svc && 'gallery', tour && 'tour'].filter(Boolean) }); window.__world = w;
    await w.prepare(); // the page stays smooth while the scene gets ready
    if (scrollY > innerHeight * .5 || performance.now() - t0 > 1500) w.skipIntro(); // the still already showed this view
    clearTimeout(hold); waiting = true; world = w; w.onchange(update); update(); w.start(); w.fetch([...new Set(stations.map(s => s.n))]); update();
  }).catch(() => { waiting = true; update(); }); // no 3D graphics here: the stills carry the journey
}
if (net.saveData || /2g/.test(net.effectiveType || '')) { waiting = true; } // data saver or very slow network
else requestAnimationFrame(() => setTimeout(begin, isHome ? 380 : 120)); // the text animates in first

/* ---------- scroll drives the camera ---------- */
const stops = $$('[data-stop]'), ticks = $$('[data-go]'), now = $('[data-now]'), solids = $$('[data-solid]'), tones = $$('[data-tone]'), reads = $$('[data-read]'), route = $('[data-route]'), bar = $('.bar'), up = $('.totop');
let target = null, at = -1, atEnd = false; // target: place on the tour, or null where only space is in view
/* ---------- services: a journey of their own, one scene for each service ---------- */
const svc = calm ? null : $('[data-svc]'), svcCards = $$('.si', svc || undefined), svcDock = $$('.sdock button', svc || undefined), svcSegs = $$('.rail span', svc || undefined), svcNow = $('[data-snow]'); let svcAt = -1;
let dockAt = [];
const svcDockEl = $('.sdock', svc || undefined), dockMeasure = () => { dockAt = svcDock.map(t => [t.offsetLeft, t.offsetTop, t.offsetWidth, t.offsetHeight]); };
let free = null; // the space the 3D scene has to itself: [left middle, top, width, height]
const room = (vh, small) => free ||= small ? (() => { const card = Math.max(...svcCards.map(c => c.offsetHeight)), top = 72, h = Math.max(120, vh - 76 - card - 14 - top); return [.5, top + h / 2, innerWidth, h]; })() : (() => { const top = 80, h = vh - 22 - (svcDockEl?.offsetHeight || 0) - 6 - top; return [rtl ? .295 : .705, top + h / 2, innerWidth * .56, h]; })();
if (svc) { const again = () => { dockAt = []; free = null; }; addEventListener('resize', again); document.fonts?.ready.then(again); }
function depth(q) { // every slide stands somewhere in depth: 0 is right here, 1 is still far away, -1 has flown past
  svcCards.forEach((c, k) => { const d = clamp(k - q, -1, 1), near = Math.abs(d) < .62; if (c._d === d) return; c._d = d; c.classList.toggle('near', near); if (near) { c.style.setProperty('--d', d.toFixed(4)); c.style.setProperty('--a', Math.abs(d).toFixed(4)); } });
  if (innerWidth <= 800 || !svcDockEl) return; if (!dockAt.length) dockMeasure(); const p = clamp(q, 0, dockAt.length - 1), a = dockAt[Math.floor(p)], b = dockAt[Math.ceil(p)], t = p - Math.floor(p), m = i => (a[i] + (b[i] - a[i]) * t).toFixed(1) + 'px';
  svcDockEl.style.setProperty('--px', m(0)); svcDockEl.style.setProperty('--py', m(1)); svcDockEl.style.setProperty('--pw', m(2)); svcDockEl.style.setProperty('--ph', m(3)); svcDock.forEach((t, k) => t.style.setProperty('--w', Math.max(0, 1 - Math.abs(k - p) / 1.6).toFixed(3)));
}
function services(vh) { // returns how dark the cut between the opening view and the services should be
  const b = svc.getBoundingClientRect(), n = svcCards.length, f = clamp(-b.top / (b.height - vh)) * n, i = Math.min(n - 1, Math.floor(f)), part = clamp(f - i);
  const gate = innerWidth <= 800 ? .14 : .4; svcQ = b.top < vh * gate && b.bottom > vh * .6 ? i + (i < n - 1 ? ease(clamp((part - .4) / .6)) : 0) : null;
  const lead = clamp(b.top / vh), q = lead > 0 ? -lead * .55 : i + (i < n - 1 ? ease(clamp((part - .4) / .6)) : 0);
  const cut = clamp(1.25 - Math.min(Math.abs(b.top - vh * gate), Math.abs(b.bottom - vh * .6)) / (vh * .22)); if (b.top > vh || b.bottom < 0) return cut;
  depth(q); svc.style.setProperty('--e', lead.toFixed(3)); root.classList.toggle('in-svc', svcQ !== null); svcDock.forEach((t, k) => t.style.setProperty('--f', k < i ? 1 : k === i ? part.toFixed(3) : 0));
  svcSegs.forEach((s, k) => s.style.setProperty('--f', k < i ? 1 : k === i ? part.toFixed(3) : 0));
  const cur = clamp(Math.round(q), 0, n - 1); if (cur === svcAt) return cut; svcAt = cur; svcNow.textContent = String(cur + 1).padStart(2, '0');
  svcCards.forEach((c, k) => { c.classList.toggle('on', k === cur); c.classList.toggle('past', k < cur); }); svcSegs.forEach((s, k) => k === cur ? s.setAttribute('aria-current', 'step') : s.removeAttribute('aria-current')); svcDock.forEach((t, k) => k === cur ? t.setAttribute('aria-current', 'step') : t.removeAttribute('aria-current')); return cut;
}
const svcGo = i => { const b = svc.getBoundingClientRect(); scrollTo({ top: scrollY + b.top + (b.height - innerHeight) * (i + .12) / svcCards.length, behavior: 'smooth' }); };
if (svc) { svc.classList.add('live'); $$('[data-snav]', svc).forEach(b => b.addEventListener('click', () => svcGo(clamp(svcAt + +b.dataset.snav, 0, svcCards.length - 1)))); $$('[data-sgo]', svc).forEach(t => t.addEventListener('click', () => svcGo(+t.dataset.sgo))); }
const foot = $('.foot');
/* ---------- stations: each part of the page opens with a flight up to its own 3D object ---------- */
const stations = $$('[data-station]').map(el => ({ el, slot: $('[data-prop]', el), n: $('[data-prop]', el)?.dataset.prop, first: el.classList.contains('ihero'), last: el === closing })).filter(s => s.slot);
function fly(vh, small) {
  const cast = []; let w = 0, speed = 1, x = 0, y = 0;
  for (const s of stations) {
    const r = s.el.getBoundingClientRect(); if (r.top > vh * (hero && s === stations[0] ? .56 : 1) || r.bottom < 0) continue; // the opening view stays free of objects until it has ended
    const q = s.slot.getBoundingClientRect(), len = r.height - vh;
    const plain = !s.first && !s.last && len < 10, mid = q.top + q.height / 2; // on phones a heading simply follows its object, nothing is held
    const near = s.first ? 1 : plain ? clamp((vh * 1.06 - q.top) / (vh * .32)) : clamp((vh - r.top) / (vh * .94)), turn = s.first ? clamp(-r.top / vh) : plain ? clamp(.75 - mid / vh) : len > 60 ? clamp(-r.top / len) : near * .5, out = s.last ? 0 : plain ? clamp((vh * .2 - mid) / (vh * .3)) : s.first ? clamp(-r.top / (vh * .8)) : clamp((vh - r.bottom) / (vh * .8));
    const held = s.last || plain ? 0 : s.first || r.top > 0 ? r.top : r.bottom < vh ? r.bottom - vh : 0, cx = q.left + q.width / 2, cy = q.top + q.height / 2 - held; const o = (plain ? 0 : out).toFixed(3); if (s.o !== o) { s.o = o; s.fade ||= $$('.sta,.statext', s.el); s.fade.forEach(e => e.style.setProperty('--out', o)); }
    cast.push({ n: s.n, x: cx, y: cy, size: s.last && !small ? Math.min(Math.max(q.width, q.height) * .98, q.width * 1.9) : Math.min(q.width, q.height), near: ease(near), turn, out: ease(out), dir: cx < innerWidth / 2 - 20 ? -1 : 1 });
    const k = ease(near) * (1 - out); if (k > w && s.first) { w = k; speed = 1 + (1 - near) * 7 + out * 7; x = cx / innerWidth - .5; y = .5 - cy / vh; }
    const live = !!world && world.hasProp(s.n); if (!live && (waiting || world) && !s.slot.style.backgroundImage) s.slot.style.backgroundImage = `url(${`/images/prop-${s.n}.webp?v=${body.dataset.stills}`})`; s.slot.classList.toggle('flat', !live && (waiting || !!world));
  }
  return { w, speed, x, y, cast };
}
/* ---------- projects: each card leans back as the next one covers it ---------- */
const pile = calm ? [] : $$('.pile>*');
function stackUp(vh) {
  pile.forEach((c, i) => { const n = pile[i + 1]; if (!n) return; const a = c.getBoundingClientRect(), b = n.getBoundingClientRect(); if (a.bottom < -vh || a.top > vh) return; const k = clamp(1 - (b.top - a.top) / Math.max(1, c.offsetHeight)); const v = k.toFixed(3); if (c._b !== v) { c._b = v; c.style.setProperty('--b', v); } });
}
function update() {
  const y = scrollY, vh = innerHeight, max = root.scrollHeight - vh, small = innerWidth <= 800; let sx = 0, sy = 0; target = null; warp = 0; rush = 1; roll = 0; atEnd = false;
  if (hero) {
    const hb = hero.getBoundingClientRect(), dive = hb.bottom > vh * .3 ? clamp(y / (vh * .7)) : null; hero.style.setProperty('--dive', dive === null ? 1 : dive.toFixed(3)); // the words travel up with the page, so the next part follows without an empty view
    if (dive !== null) { warp = 1; rush = 1 + dive * 9; roll = dive * dive * .7; } // the flight through the galaxy speeds up with the scroll
  } else { const k = clamp(y / (vh * .85)); warp = 1 - ease(k); rush = 1 + k * 5; sx = small ? 0 : .2 * side; sy = small ? .16 : 0; }
  if (tour) {
    const r = tour.getBoundingClientRect(), n = stops.length, len = r.height - vh, s = clamp(-r.top / len);
    if (r.top < vh * .4 && r.bottom > 0) { // the heading above keeps the screen to itself first
      const near = clamp(1 - r.top / (vh * .4)); sx = small ? 0 : near * .15 * side; sy = small ? near * .2 : 0;
      if (r.top > 0) target = ease(near);
      else if (r.bottom < vh) { const k = clamp((1 - r.bottom / vh) / .45); target = k < 1 ? 5 + k * .98 : null; }
      else { const f = s * n, i = Math.min(n - 1, Math.floor(f)), frac = f - i; target = 1 + (i + (i < n - 1 ? ease(clamp((frac - .42) / .58)) : 0)) * (4 / (n - 1)); stop(Math.min(n - 1, Math.floor(f + .28))); } // hold at each stop, travel between them
    }
  }
  if (pile.length) stackUp(vh);
  if (closing) { const c = closing.getBoundingClientRect(), k = ease(clamp(1.05 - c.top / vh)) * clamp((c.bottom - vh * .2) / (vh * .6)); if (k > .02) { atEnd = true; sx = sy = 0; rush = 1 + (1 - k) * 4; } }
  const cut = svc ? services(vh) : 0; let box = null; if (svcQ !== null) { const [mx, my, w, h] = room(vh, small); sx = mx - .5; sy = .5 - my / vh; box = [w, h]; }
  const trip = fly(vh, small); if (trip.w > .02 && svcQ === null && target === null) { warp = Math.max(warp, trip.w * .82); if (trip.w > .3 || !hero) { rush = Math.max(rush, trip.speed); } if (!atEnd) { const k = hero && y < hero.offsetHeight - vh * .5 ? 0 : clamp(trip.w * 1.4); sx = sx * (1 - k) + trip.x * k; sy = sy * (1 - k) + trip.y * k; } }
  let tone = '', inset = false, sheeted = false, covered = false;
  for (const v of solids) { const r = v.getBoundingClientRect(); if (r.top <= 0 && r.bottom >= vh) covered = true; }
  for (const t of tones) { const r = t.getBoundingClientRect(); if (r.top < 40 && r.bottom > (t.dataset.tone === 'light' ? 84 : 40)) { tone = t.dataset.tone; sheeted = t.classList.contains('panel') && r.bottom >= 170 && r.top < 0; inset = !sheeted && (t.classList.contains('panel') || r.bottom < 170); if (tone === 'scene' && r.bottom < vh * .55) tone = 'space'; } }
  veil.style.opacity = clamp(cut).toFixed(3); 
  for (const t of ['light', 'blue', 'scene', 'space']) top.classList.toggle('tone-' + t, tone === t && !root.classList.contains('open')); top.classList.toggle('inset', inset); top.classList.toggle('sheeted', sheeted);
  for (const p of reads) { const r = p.getBoundingClientRect(); if (r.top > vh || r.bottom < 0) continue; const held = p.closest('.station'), b = held?.getBoundingClientRect(), k = held ? clamp((vh * .45 - b.top) / (vh * .7)) : clamp((vh * .92 - r.top) / (vh * .5 + r.height)), a = p.children; // pinned text lights up as the page moves behind it
    for (let i = 0; i < a.length; i++) { const o = calm ? 1 : (.62 + .38 * clamp(k * (a.length + 8) - i, 0, 8) / 8).toFixed(2); if (a[i]._o !== o) { a[i]._o = o; a[i].style.setProperty('--o', o); } } }
  if (route) { const r = route.getBoundingClientRect(); route.style.setProperty('--p', calm ? 1 : clamp((vh * .9 - r.top) / (vh * .55)).toFixed(3)); }
  const s = max > 0 ? y / max : 0; bar.style.transform = `translateY(${s * (vh - 44)}px)`; up.style.setProperty('--s', s.toFixed(3)); up.classList.toggle('on', y > vh * .7);
  root.classList.toggle('at-end', !!foot && foot.getBoundingClientRect().top < vh * .82);
  if (map) mapUpdate(vh, tone, target !== null);
  backdrop();
  if (world) {
    const v = { on: !light || !covered, warp: svcQ !== null ? 0 : warp, rush, roll, y, target: svcQ !== null ? null : target, q: svcQ, box, sx, sy, cast: trip.cast };
    if (world.at) world.at(v); else { world.active(v.on); world.space(v.warp, rush, roll, y); world.to(v.target); world.services(v.q, box); world.shift(sx, sy); world.props(v.cast); }
  }
}
function stop(i) { if (i === at) return; at = i; stops.forEach((s, k) => { s.classList.toggle('on', k === i); s.inert = k !== i; }); ticks.forEach((t, k) => { t.classList.toggle('on', k === i); k === i ? t.setAttribute('aria-current', 'step') : t.removeAttribute('aria-current'); }); now.textContent = String(i + 1).padStart(2, '0'); }
/* ---------- the map: jump to any part of the page ---------- */
const marks = stations.filter(s => !s.first), map = marks.length > 2 && document.createElement('nav');
if (map) {
  map.className = 'map'; map.setAttribute('aria-label', say.map); marks.forEach(s => { const b = document.createElement('button'), t = document.createElement('span'); t.textContent = s.last ? $('h2', s.el).textContent : $('.label', s.el).textContent; b.append(t, document.createElement('i')); b.addEventListener('click', () => scrollTo({ top: scrollY + s.el.getBoundingClientRect().top + 2, behavior: calm ? 'auto' : 'smooth' })); map.append(b); s.b = b; }); body.append(map); root.classList.add('has-map');
}
let markAt = -2;
function mapUpdate(vh, tone, touring) {
  let k = -1; marks.forEach((s, i) => { if (s.el.getBoundingClientRect().top < vh * .5) k = i; }); map.classList.toggle('on', scrollY > vh * .9 && !touring && !root.classList.contains('at-end')); map.classList.toggle('lite', light && tone !== 'space' && tone !== 'scene');
  if (k === markAt) return; markAt = k; marks.forEach((s, i) => { s.b.classList.toggle('on', i === k); i === k ? s.b.setAttribute('aria-current', 'true') : s.b.removeAttribute('aria-current'); });
}
let queued = false; const queue = () => { if (!queued) { queued = true; requestAnimationFrame(() => { queued = false; update(); }); } };
addEventListener('scroll', queue, { passive: true }); addEventListener('resize', queue); if (tour) stop(0); update();
if (matchMedia('(pointer:fine)').matches && !calm) addEventListener('pointermove', e => world?.pointer(e.clientX / innerWidth * 2 - 1, e.clientY / innerHeight * 2 - 1), { passive: true });
$$('[data-slider]').forEach(x => x.addEventListener('touchstart', () => { x.classList.add('held'); setTimeout(() => x.classList.remove('held'), 2500); }, { passive: true }));
const glide = calm ? 'auto' : 'smooth';
/* ---------- a light glide for the mouse wheel. On a computer too busy to keep up, plain scrolling takes over ---------- */
if (!calm && matchMedia('(pointer:fine)').matches) {
  let goal = 0, cur = 0, going = false, last = 0, heavy = 0;
  const inner = e => { for (let n = e.target; n && n !== body && n.nodeType === 1; n = n.parentElement) if (n.scrollHeight > n.clientHeight + 2 && /auto|scroll/.test(getComputedStyle(n).overflowY)) return true; return false; };
  const step = t => { const dt = clamp((t - last) / 1000, .004, .06); last = t; heavy = dt > .03 ? Math.min(60, heavy + 1) : Math.max(0, heavy - .5); if (Math.abs(scrollY - cur) > 3) { going = false; return; } cur += (goal - cur) * (1 - Math.exp(-dt * 11)); if (Math.abs(goal - cur) < .5) { cur = goal; going = false; } scrollTo({ top: cur, behavior: 'instant' }); if (going) requestAnimationFrame(step); };
  addEventListener('wheel', e => {
    if (heavy > 30 || e.ctrlKey || e.shiftKey || e.defaultPrevented || root.classList.contains('open') || Math.abs(e.deltaX) > Math.abs(e.deltaY) || inner(e)) return; e.preventDefault();
    if (!going) { cur = goal = scrollY; } goal = clamp(goal + e.deltaY * (e.deltaMode === 1 ? 34 : e.deltaMode === 2 ? innerHeight : 1) * 1.2, 0, root.scrollHeight - innerHeight); if (!going) { going = true; last = performance.now(); requestAnimationFrame(step); }
  }, { passive: false });
}
/* ---------- on phones the call button steps aside while reading on, and returns on the way back ---------- */
{ let was = scrollY; addEventListener('scroll', () => { const y = scrollY; if (Math.abs(y - was) < 8) return; root.classList.toggle('down', y > was && y > innerHeight * .8); was = y; }, { passive: true }); }
ticks.forEach((t, i) => t.addEventListener('click', () => { const r = tour.getBoundingClientRect(); scrollTo({ top: scrollY + r.top + (r.height - innerHeight) * (i + .12) / stops.length, behavior: glide }); }));
$$('[data-top]').forEach(b => b.addEventListener('click', e => { e.preventDefault(); scrollTo({ top: 0, behavior: glide }); }));
$$('a[href^="#"]:not([data-top],.skip)').forEach(a => a.addEventListener('click', e => { const t = $(a.getAttribute('href')); if (t) { e.preventDefault(); t.scrollIntoView({ behavior: glide }); } }));

/* ---------- light and dark ---------- */
const swap = $('.theme');
function paint(v, keep) {
  light = v; if (v) root.dataset.theme = 'light'; else delete root.dataset.theme; swap?.setAttribute('aria-pressed', v); $('meta[name=theme-color]').content = v ? '#e9f2fc' : '#060d1d';
  if (keep) try { localStorage.setItem('theme', v ? 'light' : 'dark'); } catch {} update();
}
swap?.addEventListener('click', () => paint(!light, true)); paint(light); addEventListener('storage', e => { if (e.key === 'theme') paint(e.newValue === 'light'); });

/* ---------- cards lean towards the pointer and catch its light ---------- */
if (matchMedia('(hover:hover) and (pointer:fine)').matches && !calm) {
  const kind = '.glass:not(.stop,.big1),.bcard,.plan,.pcard,.vals>div,.tiles li,.fcards>div,.offices>div'; let on = null;
  const leave = () => { if (on) { on.style.removeProperty('--rx'); on.style.removeProperty('--ry'); on = null; } };
  document.addEventListener('pointermove', e => { const c = e.target.closest?.(kind); if (c !== on) { leave(); on = c; } if (!c) return; const r = c.getBoundingClientRect(), x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height, k = Math.min(1, 420 / r.width); c.style.setProperty('--mx', (x * 100).toFixed(1) + '%'); c.style.setProperty('--my', (y * 100).toFixed(1) + '%'); c.style.setProperty('--ry', ((x - .5) * 9 * k).toFixed(2) + 'deg'); c.style.setProperty('--rx', ((.5 - y) * 8 * k).toFixed(2) + 'deg'); }, { passive: true }); document.addEventListener('pointerleave', leave);
}
/* ---------- testimonials, footer ---------- */
const says = $('[data-says]');
if (says) {
  const cards = $$('li', says), dots = $$('.dots i', says), n = cards.length; let i = 0, x0 = null;
  const show = k => { i = (k + n) % n; cards.forEach((c, j) => { let d = (j - i + n) % n; if (d > n / 2) d -= n; c.style.setProperty('--p', d * (rtl ? -1 : 1)); c.style.setProperty('--q', Math.abs(d)); c.toggleAttribute('data-on', !d); c.inert = !!d; }); dots.forEach((d, j) => d.classList.toggle('on', j === i)); };
  $('[data-rprev]', says)?.addEventListener('click', () => show(i - 1)); $('[data-rnext]', says)?.addEventListener('click', () => show(i + 1));
  says.addEventListener('pointerdown', e => { x0 = e.clientX; }); addEventListener('pointerup', e => { if (x0 === null) return; const d = e.clientX - x0; x0 = null; if (Math.abs(d) > 40 && n > 1) show(i + (d < 0 ? 1 : -1) * (rtl ? -1 : 1)); }); show(0);
}
const folds = $$('.fcol'), slim = matchMedia('(max-width:800px)'), fit = () => folds.forEach(d => { d.open = !slim.matches; }); fit(); slim.addEventListener('change', fit); folds.forEach(d => $('summary', d).addEventListener('click', e => { if (!slim.matches) e.preventDefault(); }));

/* ---------- menu, call button ---------- */
const menu = $('.menu'), sheet = $('.sheet'), more = $('.moremenu');
function openMenu(v) { sheet.hidden = !v; menu.setAttribute('aria-expanded', v); menu.setAttribute('aria-label', v ? say.close : say.open); root.classList.toggle('open', v); body.style.overflow = v ? 'hidden' : ''; update(); }
menu.addEventListener('click', () => openMenu(sheet.hidden)); matchMedia('(min-width:1241px)').addEventListener('change', () => openMenu(false));
const cb = $('.call>button'), box = $('.callbox'), openCall = v => { box.hidden = !v; cb.setAttribute('aria-expanded', v); };
cb.addEventListener('click', () => openCall(box.hidden)); document.addEventListener('click', e => { if (!e.target.closest('.call')) openCall(false); if (more && !e.target.closest('.moremenu')) more.open = false; });
if (more && matchMedia('(pointer:fine)').matches) { let t; more.addEventListener('pointerenter', () => { clearTimeout(t); more.open = true; }); more.addEventListener('pointerleave', () => { t = setTimeout(() => { more.open = false; }, 220); }); $('summary', more).addEventListener('click', e => { if (e.detail) e.preventDefault(); }); }
if (innerWidth <= 800) $$('.flist details:not(:first-of-type)').forEach(d => { d.open = false; });
addEventListener('keydown', e => { if (e.key === 'Escape') { if (!sheet.hidden) { openMenu(false); menu.focus(); } if (more?.open) { more.open = false; $('summary', more).focus(); } openCall(false); } });

/* ---------- quick answers ---------- */
const chat = $('[data-chat]');
if (chat) {
  chat.classList.add('live'); const panel = $('.chat', chat), log = $('.log', chat), hello = log.innerHTML, form = $('form', chat), input = $('input', chat); panel.hidden = false;
  const qa = $$('details', chat).map(d => ({ el: d, q: $('summary span', d).textContent, a: $('p', d).textContent }));
  const say = (t, c) => { const p = document.createElement('p'); p.className = c; p.textContent = t; log.append(p); log.scrollTop = log.scrollHeight; return p; }; let run = 0;
  const answer = (q, a, human) => { const id = ++run; $$('.typing', log).forEach(t => t.remove()); say(q, 'me'); const t = document.createElement('div'); t.className = 'bot typing'; t.innerHTML = '<i></i><i></i><i></i>'; log.append(t); log.scrollTop = log.scrollHeight; setTimeout(() => { if (id !== run) return; t.remove(); const p = say(a, 'bot'); if (human) { p.append(' '); const l = document.createElement('a'); l.href = rtl ? '/ar/contact' : '/contact'; l.textContent = say.contact; p.append(l); log.scrollTop = log.scrollHeight; } }, calm ? 0 : 750); };
  qa.forEach(f => $('summary', f.el).addEventListener('click', e => { e.preventDefault(); qa.forEach(o => o.el.classList.toggle('sel', o === f)); answer(f.q, f.a); if (innerWidth <= 800) panel.scrollIntoView({ behavior: glide, block: 'center' }); }));
  const skip = new Set('what where which when does do you your the and for are with can how have from about ibill is a an i my in of to we me it ما هل من في عن على إلى أن هو هي كيف أين متى لدي لديكم'.split(' ')), norm = s => s.toLowerCase().match(/[\p{L}]+/gu)?.map(w => w.replace(/(ies|es|s|ing)$/, '').replace(/^[وبلف]?ال/, '')) || [];
  const extra = { tax: 1, vat: 1, gst: 1, corporate: 1, income: 1, app: 2, website: 2, erp: 2, custom: 2, software: 2, web: 2, product: 3, salon: 3, hr: 3, payroll: 3, cheque: 3, office: 4, address: 4, location: 4, locat: 4, dubai: 4, kerala: 4, wandoor: 4, khaimah: 4, start: 5, contact: 5, call: 5, phone: 5, price: 5, cost: 5, quote: 5, audit: 0, bookkeep: 0, account: 0, service: 0 };
  form.addEventListener('submit', e => { e.preventDefault(); const v = input.value.trim(); if (!v) return; input.value = ''; const raw = v.toLowerCase().match(/[\p{L}]+/gu) || [], ws = norm(v).filter((w, k) => !skip.has(raw[k]) && w.length > 1), score = qa.map((f, k) => { const inQ = new Set(norm(f.q)), inA = new Set(norm(f.a)); return ws.reduce((s, w) => s + (inQ.has(w) ? 2 : 0) + (inA.has(w) ? 1 : 0) + (extra[w] === k ? 3 : 0), 0); }), b = Math.max(...score); qa.forEach(o => o.el.classList.remove('sel')); if (b >= 2) answer(v, qa[score.indexOf(b)].a); else answer(v, say.none, true); });
  $('[data-reset]', chat).onclick = () => { run++; log.innerHTML = hello; qa.forEach(o => o.el.classList.remove('sel')); };
}

/* ---------- contact form ---------- */
const form = $('[data-form]');
if (form) { const about = new URLSearchParams(location.search).get('about'), o = about && [...form.elements.topic.options].find(x => x.text === about); if (o) o.selected = true; $$('[data-role]').forEach(a => a.addEventListener('click', () => { form.elements.topic.value = a.dataset.role; })); }
if (form) form.addEventListener('submit', async e => {
  e.preventDefault(); const note = $('.note', form), b = $('button[type=submit]', form), d = Object.fromEntries(new FormData(form)), miss = ['name', 'contact', 'message'].find(k => !d[k].trim());
  const tell = (t, c) => { note.textContent = t; note.className = 'note ' + c; };
  if (miss) { tell(say.miss, 'err'); form.elements[miss].focus(); return; }
  b.disabled = true; tell(say.send, '');
  try { const r = await fetch('/api/enquiry', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(d) }), j = await r.json(); if (!r.ok) throw new Error(r.status === 429 ? say.many : r.status === 400 ? say.miss : say.fail); form.reset(); tell(note.dataset.thanks, 'ok'); }
  catch (x) { tell(x instanceof TypeError || x instanceof SyntaxError ? say.fail : x.message, 'err'); } b.disabled = false;
});

/* ---------- the next page is fetched while the pointer is on its link, so it opens at once ---------- */
{ const had = new Set([location.pathname]), slow = navigator.connection?.saveData; const ahead = e => { const a = e.target.closest?.('a[href]'); if (!a || slow || a.origin !== location.origin || !/^http/.test(a.protocol) || /^\/(admin|images)/.test(a.pathname) || had.has(a.pathname)) return; had.add(a.pathname); const l = document.createElement('link'); l.rel = 'prefetch'; l.href = a.pathname; document.head.append(l); }; addEventListener('pointerover', ahead, { passive: true }); addEventListener('touchstart', ahead, { passive: true }); }
