// Page behaviour: smooth scrolling, the journey, pinned scenes, menu and forms.
import Lenis from 'lenis';
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)], body = document.body, T = JSON.parse(body.dataset.t), rtl = document.documentElement.dir === 'rtl';
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches, fine = matchMedia('(hover:hover) and (pointer:fine)').matches, clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), ease = v => v * v * (3 - 2 * v);
const store = { get: k => { try { return sessionStorage.getItem(k); } catch { return null; } }, set: (k, v) => { try { sessionStorage.setItem(k, v); } catch {} } };
const lenis = fine && !calm ? new Lenis({ lerp: .14, wheelMultiplier: 1.15 }) : null;
const go = (y, o = {}) => lenis ? lenis.scrollTo(y, { duration: 1.1, force: true, ...o }) : scrollTo({ top: typeof y === 'number' ? y : y.getBoundingClientRect().top + scrollY - 80, behavior: calm ? 'auto' : 'smooth' });
// 3D needs a graphics chip. Where the browser would draw it on the processor, or has none, the still pictures stay instead.
let able; const can3d = () => { if (able !== undefined) return able; if (/[?&]3d\b/.test(location.search)) return able = true; try { const g = document.createElement('canvas').getContext('webgl2'), d = g && g.getExtension('WEBGL_debug_renderer_info'); able = !!g && !/swiftshader|llvmpipe|softpipe|software|basic render/i.test(d ? g.getParameter(d.UNMASKED_RENDERER_WEBGL) : ''); g?.getExtension('WEBGL_lose_context')?.loseContext(); } catch { able = false; } return able; };
let vh = innerHeight, vw = innerWidth; const jobs = []; // one frame loop drives everything

// ---- opening counter, once per visit ----
const load = $('.load'); let ready = false, opened = !load || calm || store.get('seen') || scrollY > 10;
if (!opened) { load.classList.add('on'); store.set('seen', 1); const t0 = performance.now(), b = $('b', load), end = 1500; const tick = now => { const k = clamp((now - t0) / (ready ? 700 : end)); b.textContent = String(Math.round(ease(k) * 100)).padStart(3, '0'); load.style.setProperty('--p', ease(k) * 100 + '%'); if (k < 1) requestAnimationFrame(tick); else { load.classList.add('off'); opened = true; setTimeout(() => load.remove(), 600); } }; requestAnimationFrame(tick); setTimeout(() => { load.classList.add('off'); setTimeout(() => load.remove(), 600); }, 2600); }

// ---- words that rise, and text that lights up as you read ----
const cut = (n, cls) => { let i = 0; const walk = p => [...p.childNodes].forEach(k => { if (k.nodeType === 3) { const f = document.createDocumentFragment(); k.textContent.split(/(\s+)/).forEach(w => { if (!w) return; if (!w.trim()) return f.append(' '); const s = document.createElement('span'); s.className = cls; if (cls === 'w') { const q = document.createElement('span'); q.textContent = w; q.style.setProperty('--i', i); s.append(q); } else s.textContent = w; i++; f.append(s); }); k.replaceWith(f); } else if (k.nodeType === 1) walk(k); }); walk(n); };
$$('[data-rise]').forEach(n => cut(n, 'w'));
const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } }), { rootMargin: '0px 0px -8% 0px' }); $$('[data-rise]').forEach(n => io.observe(n));
if (!calm) $$('[data-read]').forEach(n => { cut(n, 'r'); const w = $$('.r', n); jobs.push(() => { const r = n.getBoundingClientRect(); if (r.top > vh || r.bottom < 0) return; const k = clamp((vh * .88 - r.top) / (vh * .42 + r.height * .5)) * (w.length + 1); w.forEach((x, i) => x.classList.toggle('lit', i < k)); }); });

// ---- header ----
const top = $('.top'), menu = $('.menu'), mb = $('.menub'); let last = scrollY;
jobs.push(() => { const y = scrollY; if (Math.abs(y - last) > 6) { top.classList.toggle('away', y > last && y > 160 && menu.hidden); last = y; } top.classList.toggle('solid', y > vh * .6 || !menu.hidden); });
const show = on => { menu.hidden = !on; mb.setAttribute('aria-expanded', on); body.style.overflow = on ? 'hidden' : ''; lenis?.[on ? 'stop' : 'start'](); top.classList.remove('away'); };
mb.addEventListener('click', () => show(menu.hidden)); addEventListener('keydown', e => { if (e.key === 'Escape' && !menu.hidden) { show(false); mb.focus(); } });
document.addEventListener('click', e => { const a = e.target.closest('a'); if (!a) return; if (a.closest('.menu')) show(false); if (a.dataset.role) { const s = $('[data-form] select'); if (s) s.value = a.dataset.role; } if (a.hasAttribute('data-top')) { e.preventDefault(); return go(0); } const u = new URL(a.href, location); if (u.hash && u.pathname === location.pathname) { const t = document.getElementById(decodeURIComponent(u.hash.slice(1))); if (t) { e.preventDefault(); history.replaceState(null, '', u.hash); if (!station(t.id)) go(t, { offset: t.dataset.walk === undefined ? -70 : 0 }); } } });

// ---- 3D world ----
const world = $('[data-world]');
if (world) {
  const home = world.hasAttribute('data-voyage'), stage = home ? $('.stage', world) : world, cv = $('canvas', stage), stops = $$('.stop', stage), n = stops.length, AT = [.2, .39, .58, .775, .965], at = i => n === 5 ? AT[i] : .2 + .765 * i / Math.max(1, n - 1);
  const hero = $('[data-hero]', stage), part = $('[data-hero-part]', stage), route = $('.route', stage), rb = $$('.route button', stage), line = $('.route i', stage), shade = $('.shade', stage), stills = $$('[data-still]', stage), spot = +world.dataset.spot;
  let W = null, t = home ? 0 : spot, shownT = -1, q = 1, seen = true, slow = 0, count = 0, tries = 0, odd = 0, plain = false;
  const small = () => vw < 760, size = () => { if (!W) return; const w = stage.clientWidth, h = stage.clientHeight, budget = (W.light ? 1.0e6 : 2.6e6) * q * q; W.resize(w, h, Math.min(devicePixelRatio || 1, small() ? 1.6 : 1.75, Math.sqrt(budget / (w * h)))); };
  const target = () => { const r = world.getBoundingClientRect(); return home ? clamp(-r.top / (r.height - vh)) : spot + clamp(-r.top / r.height) * .06; };
  const paint = () => { // words and markers follow the camera
    if (!home || Math.abs(t - shownT) < .0002) return; shownT = t;
    const h = clamp(1 - t / .075); hero.style.opacity = h; hero.style.visibility = h ? '' : 'hidden'; hero.style.transform = `translateY(${(1 - h) * -60}px) scale(${1 + (1 - h) * .12})`; part.style.opacity = h; part.style.visibility = h ? '' : 'hidden';
    let now = -1; stops.forEach((s, i) => { const d = (t - at(i)) / (i === n - 1 && t > at(i) ? 9 : .1), a = clamp((1 - Math.abs(d)) * 2.6), e = ease(a); s.style.opacity = e; s.style.visibility = a ? 'visible' : 'hidden'; s.style.transform = calm ? '' : `perspective(1100px) translate3d(0,${(d < 0 ? 1 - e : e - 1) * 54}px,${(e - 1) * 160}px) rotateX(${(d < 0 ? e - 1 : 1 - e) * 16}deg)`; if (Math.abs(t - at(i)) < .1 && (now < 0 || Math.abs(t - at(i)) < Math.abs(t - at(now)))) now = i; });
    route.classList.toggle('on', t > .09); rb.forEach((b, i) => b.classList.toggle('on', i === now)); line.style.setProperty('--q', clamp((t - at(0)) / (at(n - 1) - at(0)))); shade.style.setProperty('--sh', (vw < 901 ? .92 : .35) + (vw < 901 ? -.14 : .6) * clamp((t - .06) / .08));
    if (!W) { const k = t < .1 ? -1 : now < 0 ? Math.round(clamp((t - .2) / .77) * 4) : Math.min(now, 4); stills.forEach((s, i) => { const on = i === k; if (on && !s.style.backgroundImage) s.style.cssText = `--d:url(/images/poster-${s.dataset.still}.webp);--m:url(/images/poster-${s.dataset.still}-m.webp);background-image:var(--${vw < 901 ? 'm' : 'd'})`; s.classList.toggle('on', on); }); }
  };
  const drop = () => { plain = true; world.classList.remove('live', 'solo'); W?.dispose(); W = null; shownT = -1; }; // very slow or missing 3D: still pictures take over
  jobs.push((now, dt) => { if (!seen) return; const g = target(); t = calm ? g : t + (g - t) * (1 - Math.exp(-dt * 9)); if (Math.abs(g - t) < 1e-4) t = g; if (W) { const still = Math.abs(g - t) < 2e-4; W.set(t); if (!still || (odd ^= 1)) W.draw(calm ? 4000 : now); if (dt < .5 && !document.hidden) { slow += dt; if (++count === 14) { const f = slow / 14; if (tries++ && f > .021 && q > .55) { q = Math.max(.55, q * clamp(Math.sqrt(.0165 / f), .6, .92)); size(); } else if (tries > 6 && document.hasFocus() && f > .13 && !/[?&]3d\b/.test(location.search)) drop(); slow = count = 0; } } } paint(); });
  new IntersectionObserver(e => { seen = e[0].isIntersecting; }).observe(stage); addEventListener('ibill-size', size);
  if (fine) addEventListener('pointermove', e => W?.mouse(e.clientX / vw * 2 - 1, e.clientY / vh * 2 - 1), { passive: true });
  cv.addEventListener('webglcontextlost', e => { e.preventDefault(); drop(); });
  rb.forEach((b, i) => b.addEventListener('click', () => go(world.offsetTop + at(i) * (world.offsetHeight - vh)))); $('[data-tour-start]')?.addEventListener('click', () => go(world.offsetTop + at(0) * (world.offsetHeight - vh), { duration: 2 }));
  const start = () => import(body.dataset.engine).then(m => { if (plain) return; W = m.createWorld(cv, { small: small(), mirror: rtl }); size(); t = target(); W.set(t); W.draw(calm ? 4000 : performance.now()); world.classList.add('live'); setTimeout(() => W && world.classList.add('solo'), 800); stills.forEach(s => s.classList.remove('on')); shownT = -1; ready = true; }).catch(() => { ready = true; });
  navigator.connection?.saveData || !can3d() ? ready = true : requestAnimationFrame(() => setTimeout(start, 30));
}
// ---- the hall of services ----
// Runs one 3D scene: starts it when near, fits its resolution to the graphics chip, and rests when out of view.
const run3d = (stage, cv, make, onOff) => {
  let W = null, q = 1, n = 0, sum = 0, seen = false, odd = 0, asked = false, last = NaN; const small = () => vw < 760;
  const size = () => { if (!W) return; const w = stage.clientWidth, h = stage.clientHeight; W.resize(w, h, Math.min(devicePixelRatio || 1, small() ? 1.6 : 1.75, Math.sqrt((W.light ? .95e6 : 2.4e6) * q * q / (w * h)))); last = NaN; };
  const stop = () => { W?.dispose(); W = null; onOff(false); }, ask = () => { if (asked || navigator.connection?.saveData || !can3d()) return; asked = true; import(body.dataset.engine).then(m => { W = make(m, small()); size(); onOff(true); }).catch(() => {}); };
  new IntersectionObserver(e => { if (e[0].isIntersecting) ask(); }, { rootMargin: '700px' }).observe(stage); new IntersectionObserver(e => { seen = e[0].isIntersecting; }).observe(stage); addEventListener('ibill-size', size);
  if (fine) addEventListener('pointermove', e => W?.mouse(e.clientX / vw * 2 - 1, e.clientY / vh * 2 - 1), { passive: true }); cv.addEventListener('webglcontextlost', e => { e.preventDefault(); stop(); });
  return { get seen() { return seen; }, draw(now, dt, v) { if (!W || !seen) return; const moved = Math.abs(v - last) > 4e-4 || last !== last; if (!moved && (odd ^= 1)) return; last = v; W.set(v); W.draw(calm ? 4000 : now); if (dt < .5 && !document.hidden) { sum += dt; if (++n === 14) { const f = sum / 14; if (f > .021 && q > .55) { q = Math.max(.55, q * clamp(Math.sqrt(.0165 / f), .6, .92)); size(); } else if (f > .13 && document.hasFocus() && !/[?&]3d\b/.test(location.search)) stop(); sum = n = 0; } } } };
};
const dwell = p => { const f = Math.floor(p), u = p - f; return f + u * .22 + ease(ease(u)) * .78; }; // linger at each exhibit
$$('[data-walk]').forEach(s => { if (calm) return; s.classList.add('on'); const pin = $('.pin', s), items = $$('[data-stage]', s), n = items.length - 1, order = s.dataset.order.split(',').map(Number), bs = $$('.dock button', s), gs = $$('.dock>div', s), R = run3d(pin, $('canvas', s), (m, small) => m.createHall($('canvas', s), { small, mirror: rtl, order }), on => s.classList.toggle('live', on)); let t = 0, was = -1;
  const to = k => go(s.getBoundingClientRect().top + scrollY + k / n * (s.offsetHeight - vh) + 1);
  bs.forEach((b, i) => b.addEventListener('click', () => to(i + 1))); s.goto = to;
  jobs.push((now, dt) => { if (!R.seen) return; const r = s.getBoundingClientRect(), g = clamp(-r.top / (r.height - vh)) * n; t += (g - t) * (1 - Math.exp(-dt * 10)); if (Math.abs(g - t) < 1e-3) t = g; R.draw(now, dt, dwell(t)); if (Math.abs(t - was) < 5e-4) return; was = t; const at = Math.round(t);
    items.forEach((x, i) => { const d = t - i, a = ease(clamp((.5 - Math.abs(d)) * 6)), e = 1 - a; x.style.opacity = a; x.style.visibility = a ? 'visible' : 'hidden'; x.style.transform = a === 1 ? '' : `perspective(1200px) translate3d(${(rtl ? 1 : -1) * e * 30}px,${(d < 0 ? 1 : -1) * e * 46}px,${e * -120}px) rotateX(${(d < 0 ? -1 : 1) * e * 14}deg)`; });
    bs.forEach((b, i) => { b.style.setProperty('--f', clamp(t - i)); b.toggleAttribute('aria-current', i + 1 === at); }); gs.forEach(x => x.classList.toggle('on', !!$('[aria-current]', x))); }); });
$$('[data-hall]').forEach(s => { const R = run3d(s, $('canvas', s), (m, small) => m.createHall($('canvas', s), { small, mirror: rtl, order: [+s.dataset.hall, 9], intro: false }), on => s.classList.toggle('live', on)); let t = -.55; jobs.push((now, dt) => { if (!R.seen) return; const g = clamp(-s.getBoundingClientRect().top / s.offsetHeight) * .32; t = calm ? g : t + (g - t) * (1 - Math.exp(-dt * 3.2)); R.draw(now, dt, t); }); });
// Links such as /services#software stop at the first exhibit of that group.
const station = id => { const x = id && document.getElementById(id), s = x?.closest('[data-walk].on'); if (!s || !x.dataset.stage) return false; s.goto(+x.dataset.stage); return true; };
if (location.hash) addEventListener('load', () => setTimeout(() => station(decodeURIComponent(location.hash.slice(1))), 250));
// ---- the logo in three dimensions ----
const em = $('[data-emblem]');
if (em) { let E = null, on = false; new IntersectionObserver(e => { on = e[0].isIntersecting; if (on && !E && E !== 0 && can3d()) { E = 0; import(body.dataset.engine).then(m => { E = m.createEmblem(em); size(); em.parentNode.classList.add('lit'); }).catch(() => {}); } }, { rootMargin: '300px' }).observe(em); const size = () => E && E.resize(em.clientWidth, em.clientHeight, Math.min(devicePixelRatio || 1, 1.75)); addEventListener('ibill-size', size); jobs.push(now => { if (on && E) { const r = em.getBoundingClientRect(); E.draw(calm ? 0 : now, (vh / 2 - r.top - r.height / 2) / vh); } }); }

// ---- pinned scenes ----
const wideOnly = () => vw > 900 && !calm;
$$('[data-side]').forEach(s => { const rail = $('.rail', s), bar = $('.pbar i', s); jobs.push(() => { const on = wideOnly(); s.classList.toggle('pinned', on); rail.tabIndex = !on && vw > 900 ? 0 : -1; if (!on) { rail.style.transform = ''; return; } const r = s.getBoundingClientRect(); if (r.top > vh || r.bottom < 0) return; const k = clamp(-r.top / (r.height - vh)), far = Math.max(0, rail.scrollWidth - vw); rail.style.transform = `translate3d(${(rtl ? 1 : -1) * far * k}px,0,0)`; bar.style.setProperty('--q', k * 100 + '%'); }); });
$$('[data-deck]').forEach(s => { const li = $$('li', s), n = li.length, mid = (n - 1) / 2; jobs.push(() => { const on = wideOnly(); s.classList.toggle('pinned', on); $('ul', s).tabIndex = on ? -1 : 0; if (!on) { li.forEach(x => x.style.transform = ''); return; } const r = s.getBoundingClientRect(); if (r.top > vh || r.bottom < 0) return; const k = clamp((-r.top + vh * .25) / (r.height - vh)), gap = Math.min(206, (vw - 330) / Math.max(1, n - 1));
  li.forEach((x, i) => { const a = ease(clamp(k * 1.9 - i * .07)), d = (i - mid) * (rtl ? -1 : 1); x.style.zIndex = i; x.style.transform = `translate3d(${d * gap * a}px,${(1 - a) * (120 + i * 5) + Math.abs(d) ** 1.8 * 7 * a}px,${(1 - a) * -260}px) rotateY(${(1 - a) * 70}deg) rotate(${d * 4.2 * a}deg)`; }); }); });
$$('.pile').forEach(p => { const c = $$('.sheetc', p); if (!calm) jobs.push(() => { const r = p.getBoundingClientRect(); if (r.top > vh || r.bottom < 0) return; c.forEach((x, i) => { const nx = c[i + 1]; if (!nx) return; const a = nx.getBoundingClientRect().top, b = x.getBoundingClientRect().top; x.style.setProperty('--c', clamp(1 - (a - b) / x.offsetHeight).toFixed(3)); }); }); });

// ---- small touches ----
if (fine && !calm) { $$('[data-tilt]').forEach(n => { n.addEventListener('pointermove', e => { const r = n.getBoundingClientRect(); n.style.setProperty('--ry', ((e.clientX - r.left) / r.width - .5) * 9 + 'deg'); n.style.setProperty('--rx', (.5 - (e.clientY - r.top) / r.height) * 9 + 'deg'); }); n.addEventListener('pointerleave', () => { n.style.setProperty('--rx', '0deg'); n.style.setProperty('--ry', '0deg'); }); });
  $$('[data-magnet]').forEach(n => { n.addEventListener('pointermove', e => { const r = n.getBoundingClientRect(); n.style.transform = `translate(${(e.clientX - r.left - r.width / 2) * .16}px,${(e.clientY - r.top - r.height / 2) * .16}px)`; }); n.addEventListener('pointerleave', () => n.style.transform = ''); }); }
const st = $('[data-story]'); if (st) { const s = $$('div>div', st).filter(x => $('b', x) && !$('.sbars', x)), b = $$('.sbars i', st); let i = -1; const next = () => { i = (i + 1) % s.length; s.forEach((x, k) => x.classList.toggle('on', k === i)); b.forEach((x, k) => { x.className = k < i ? 'done' : k === i ? 'now' : ''; }); }; next(); if (!calm) setInterval(next, 4000); }
const clocks = $$('[data-clock]'), tick = () => clocks.forEach(c => c.textContent = new Intl.DateTimeFormat('en-GB', { hour: '2-digit', minute: '2-digit', timeZone: c.dataset.clock }).format(new Date())); if (clocks.length) { tick(); setInterval(tick, 15000); }
const about = new URLSearchParams(location.search).get('about'), pick = $('[data-form] select'); if (about && pick && [...pick.options].some(o => o.value === about)) pick.value = about; if (about && location.pathname.endsWith('/contact')) setTimeout(() => { const f = $('[data-form]'); if (f && !calm) go(f, { offset: -110 }); }, 900);

// ---- forms ----
$$('[data-form]').forEach(f => f.addEventListener('submit', async e => { e.preventDefault(); const note = $('.note', f), b = $('button', f), d = Object.fromEntries(new FormData(f)), say = (t, bad) => { note.textContent = t; note.className = 'note ' + (bad ? 'bad' : 'good'); };
  const miss = ['name', 'contact', 'message'].find(k => !d[k]?.trim()); if (miss) { say(T.miss, 1); return f.elements[miss].focus(); } b.disabled = true; say(T.send);
  try { const r = await fetch('/api/enquiry', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(d) }); if (r.ok) { f.reset(); say(note.dataset.thanks); } else say(r.status === 429 ? T.many : r.status === 400 ? T.miss : T.fail, 1); } catch { say(T.fail, 1); } b.disabled = false; }));

addEventListener('resize', () => { if (innerWidth > 1180 && !menu.hidden) show(false); if (vw === innerWidth && Math.abs(innerHeight - vh) < 130 && !fine) return; vh = innerHeight; vw = innerWidth; dispatchEvent(new Event('ibill-size')); });
let was = performance.now(); const frame = now => { const dt = Math.max(.001, (now - was) / 1000); was = now; lenis?.raf(now); for (const j of jobs) j(now, Math.min(dt, 1)); requestAnimationFrame(frame); }; requestAnimationFrame(frame);
