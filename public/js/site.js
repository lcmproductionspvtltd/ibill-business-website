// Page behaviour: menu, theme, reveals, services scene, sliders and forms.
(() => {
  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)], root = document.documentElement, body = document.body, say = JSON.parse(body.dataset.t || '{}');
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches, wide = matchMedia('(min-width: 901px)'), rtl = root.dir === 'rtl', clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const pad = n => String(n).padStart(2, '0');

  /* reveal on scroll, and numbers that count up */
  const io = new IntersectionObserver(l => { for (const e of l) if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); $$('[data-count]', e.target).forEach(count); } }, { rootMargin: '0px 0px -8% 0px' });
  $$('[data-in]').forEach(x => io.observe(x));
  function count(x) { const n = +x.dataset.count; if (calm || !n) return; const t0 = performance.now(); (function step(t) { const k = clamp((t - t0) / 900, 0, 1); x.textContent = Math.round(n * (1 - (1 - k) ** 3)); if (k < 1) requestAnimationFrame(step); })(t0); }

  /* header: matches the section behind it, and hides on the way down on phones */
  const top = $('.top'), totop = $('.totop'), blocks = $$('main > section, .foot'); let queued = false, lastY = 0;
  const isLight = x => x.matches('.paper') || root.dataset.theme === 'light' && !x.matches('.space,.blue');
  const services = $('[data-svc]'); let active = 0;
  function frame() {
    queued = false; const y = scrollY, max = root.scrollHeight - innerHeight, here = blocks.findLast(b => b.getBoundingClientRect().top <= 44);
    top.classList.toggle('lt', !!here && isLight(here)); top.classList.toggle('bl', !!here?.matches('.blue')); top.classList.toggle('stuck', y > 20); if (Math.abs(y - lastY) > 6) { top.classList.toggle('up', y > lastY && y > 500 && !wide.matches && !body.classList.contains('open')); body.classList.toggle('down', y > lastY && y < max - 40); lastY = y; }
    totop.style.setProperty('--p', max > 0 ? y / max : 0); totop.classList.toggle('on', y > innerHeight * .8);
    if (services && wide.matches) { const r = services.getBoundingClientRect(), n = cards.length, k = clamp(-r.top / (r.height - innerHeight), 0, .9999) * n; body.classList.toggle('insvc', r.top < innerHeight * .3 && r.bottom > innerHeight * .7); if (r.top < innerHeight && r.bottom > 0) { activate(k | 0); rail[active]?.style.setProperty('--f', k % 1); } }
  }
  const ask = () => { if (!queued) { queued = true; requestAnimationFrame(frame); } };

  /* services: one drawing that changes with the scroll (computer) or the swipe (phone) */
  const cards = services ? $$('.sv', services) : [], rail = services ? $$('.rail li', services) : [], groups = services ? $$('.svcgroups button', services) : [], art = services && $('.cloud', services), deck = services && $('[data-deck]', services);
  function activate(i) {
    if (i === active) return; active = i; cards.forEach((c, j) => { c.classList.toggle('on', j === i); c.classList.toggle('past', j < i); }); rail.forEach((c, j) => { c.classList.toggle('on', j === i); c.classList.toggle('done', j < i); });
    const g = +cards[i].dataset.g; groups.forEach((b, j) => b.classList.toggle('on', j === g)); $('[data-now]', services).textContent = pad(i + 1); art.show?.(i);
  }
  if (services) {
    services.addEventListener('click', e => { const b = e.target.closest('[data-goto]'); if (!b) return; const i = +b.dataset.goto;
      if (wide.matches) { const r = services.getBoundingClientRect(); scrollTo({ top: scrollY + r.top + (r.height - innerHeight) * (i + .5) / cards.length, behavior: 'instant' }); }
      else deck.scrollTo({ left: cards[i].offsetLeft - deck.offsetLeft - parseFloat(getComputedStyle(deck).scrollPaddingLeft || 0), behavior: calm ? 'instant' : 'smooth' }); });
    deck.addEventListener('scroll', () => { if (wide.matches) return; const mid = deck.getBoundingClientRect().left + deck.clientWidth / 2; let best = 0, near = 1e9; cards.forEach((c, i) => { const r = c.getBoundingClientRect(), d = Math.abs(r.left + r.width / 2 - mid); if (d < near) { near = d; best = i; } }); activate(best); }, { passive: true });
    addEventListener('clouds', () => { if (active) art.show?.(active); });
  }
  addEventListener('scroll', ask, { passive: true }); addEventListener('resize', ask); frame();

  /* theme */
  const theme = $('.theme'), paint = () => { const l = root.dataset.theme === 'light'; theme.setAttribute('aria-pressed', l); $('meta[name=theme-color]').content = l ? '#f3f6fa' : '#07080c'; };
  theme.addEventListener('click', () => { const l = root.dataset.theme !== 'light'; if (l) root.dataset.theme = 'light'; else delete root.dataset.theme; try { localStorage.setItem('theme', l ? 'light' : 'dark'); } catch {} paint(); frame(); }); paint();

  /* phone menu */
  const menu = $('.menu'), panel = $('#menu');
  const toggle = on => { panel.hidden = !on; body.classList.toggle('open', on); menu.setAttribute('aria-expanded', on); menu.setAttribute('aria-label', on ? say.close : say.open); if (on) $('a', panel).focus({ preventScroll: true }); };
  menu.addEventListener('click', () => toggle(panel.hidden)); panel.addEventListener('click', e => { if (e.target.closest('a')) toggle(false); });
  const call = $('.call'); addEventListener('keydown', e => { if (e.key !== 'Escape') return; if (!panel.hidden) { toggle(false); menu.focus(); } call.open = false; }); document.addEventListener('click', e => { if (call.open && !call.contains(e.target)) call.open = false; });

  /* testimonials: buttons or swipe */
  $$('[data-says]').forEach(box => { const list = $$('.say', box), dots = $$('.dots i', box); let now = 0, x0 = null; if (list.length < 2) return;
    const go = i => { now = (i + list.length) % list.length; list.forEach((s, j) => { const d = (j - now + list.length) % list.length; s.classList.toggle('on', !d); s.classList.toggle('next', d === 1); s.classList.toggle('prev', d === list.length - 1 && list.length > 2); s.inert = !!d; }); dots.forEach((s, j) => s.classList.toggle('on', j === now)); };
    box.addEventListener('click', e => { const b = e.target.closest('[data-step]'); if (b) go(now + +b.dataset.step); }); const ul = $('ul', box); ul.addEventListener('pointerdown', e => { x0 = e.clientX; }); addEventListener('pointerup', e => { if (x0 === null) return; const d = (e.clientX - x0) * (rtl ? -1 : 1); x0 = null; if (Math.abs(d) > 45) go(now + (d < 0 ? 1 : -1)); }); go(0); });

  /* forms */
  const form = $('[data-form]');
  if (form) {
    const about = new URLSearchParams(location.search).get('about'), option = about && [...form.elements.topic.options].find(x => x.text === about); if (option) option.selected = true;
    $$('[data-role]').forEach(a => a.addEventListener('click', () => { form.elements.topic.value = a.dataset.role; }));
    form.addEventListener('submit', async e => {
      e.preventDefault(); const note = $('.note', form), b = $('button[type=submit]', form), d = Object.fromEntries(new FormData(form)), miss = ['name', 'contact', 'message'].find(k => !d[k].trim()), tell = (t, c) => { note.textContent = t; note.className = 'note ' + c; };
      if (miss) { tell(say.miss, 'err'); form.elements[miss].focus(); return; }
      b.disabled = true; tell(say.send, '');
      try { const r = await fetch('/api/enquiry', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(d) }); await r.json(); if (!r.ok) throw new Error(r.status === 429 ? say.many : r.status === 400 ? say.miss : say.fail); form.reset(); tell(note.dataset.thanks, 'ok'); }
      catch (x) { tell(x instanceof TypeError || x instanceof SyntaxError ? say.fail : x.message, 'err'); } b.disabled = false;
    });
  }

  /* the next page is fetched while the pointer is on its link, so it opens at once */
  const had = new Set([location.pathname]), ahead = e => { const a = e.target.closest?.('a[href]'); if (!a || navigator.connection?.saveData || a.origin !== location.origin || !/^http/.test(a.protocol) || /^\/(admin|images)/.test(a.pathname) || had.has(a.pathname)) return; had.add(a.pathname); document.head.append(Object.assign(document.createElement('link'), { rel: 'prefetch', href: a.pathname })); };
  addEventListener('pointerover', ahead, { passive: true }); addEventListener('touchstart', ahead, { passive: true });
})();
