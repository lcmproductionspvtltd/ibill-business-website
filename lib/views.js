// Page templates. Every word comes from data/content.json (or content-ar.json), apart from small labels.
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const safeUrl = u => /^(https?:\/\/|mailto:|tel:|\/(?!\/)|#)/i.test(String(u || '').trim()) ? esc(String(u).trim()) : '';
const pad = n => String(n).padStart(2, '0'), enc = encodeURIComponent;
const { AR } = require('./arabic'), art = require('./art');

const ARROW = '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M4.5 11.5l7-7M5.5 4.5h6v6"/></svg>';
const DOWN = '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M8 3v10M4 9l4 4 4-4"/></svg>';
const SIDE = '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M3 8h10M9 4l4 4-4 4"/></svg>';
const QUOTE = '<svg class="qmark" viewBox="0 0 48 36" aria-hidden="true"><path d="M4 34V18C4 9 9 3 19 2v7c-5 1-7 4-7 8h7v17zM28 34V18c0-9 5-15 15-16v7c-5 1-7 4-7 8h7v17z"/></svg>';
const FLAGS = {
  in: ['India', '<path fill="#ff9933" d="M0 0h24v8H0z"/><path fill="#fff" d="M0 8h24v8H0z"/><path fill="#138808" d="M0 16h24v8H0z"/><circle cx="12" cy="12" r="2.9" fill="none" stroke="#000080" stroke-width=".7"/><path stroke="#000080" stroke-width=".35" d="M12 9.1v5.8M9.1 12h5.8M9.95 9.95l4.1 4.1M14.05 9.95l-4.1 4.1"/>'],
  ae: ['United Arab Emirates', '<path fill="#00732f" d="M0 0h24v8H0z"/><path fill="#fff" d="M0 8h24v8H0z"/><path fill="#111" d="M0 16h24v8H0z"/><path fill="#e3172b" d="M0 0h8v24H0z"/>']
};
const flag = f => FLAGS[f] ? `<svg class="flag" viewBox="0 0 24 24" role="img" aria-label="${FLAGS[f][0]}">${FLAGS[f][1]}</svg>` : '';

// ---------- small parts ----------
const btn = (text, href, cls = '', icon = ARROW) => `<a class="btn ${cls}" href="${safeUrl(href) || '#'}"><span>${esc(text)}</span><i>${icon}</i></a>`;
const label = t => `<p class="label">${esc(t)}</p>`;
// Each word sits in its own mask and rises as the heading enters. The last one carries the wedge from the logo.
const words = t => { const a = String(t).trim().split(/\s+/); return a.map((w, i) => `<span class="w"><span style="--i:${i}">${esc(w)}${i === a.length - 1 && !/[?!.؟]$/.test(w) ? '<b class="tip" aria-hidden="true"></b>' : ''}</span></span>`).join(' '); };
const head = (t, tag = 'h2', cls = '') => `<${tag} class="big ${cls}" data-in>${words(t)}</${tag}>`;
const cloud = (shapes, cls = '') => `<canvas class="cloud ${cls}" data-cloud="${esc([].concat(shapes).join())}" aria-hidden="true"></canvas>`;
const sheet = (tone, body, attr = '') => `<section class="sheet ${tone}" ${attr}><div class="wrap">${body}</div></section>`;
const split = (l, t, text, extra = '') => `<div class="split"><div>${l ? label(l) : ''}${head(t)}</div><div class="side" data-in>${text ? `<p class="lead">${esc(text)}</p>` : ''}${extra}</div></div>`;
const pic = (src, alt = '', cls = '') => safeUrl(src) ? `<img class="${cls}" src="${safeUrl(src)}" alt="${esc(alt)}" loading="lazy" width="1200" height="827">` : '';
const tel = p => 'tel:' + String(p).replace(/[^\d+]/g, '');
const mapUrl = a => 'https://www.google.com/maps/search/?api=1&amp;query=' + enc(a);
const ticks = list => `<ul class="ticks">${list.map(x => `<li>${esc(x)}</li>`).join('')}</ul>`;
const crumbs = (href, name, here) => `<nav class="crumbs" aria-label="Breadcrumb"><a href="${href}">${name}</a><span>/</span><span>${esc(here)}</span></nav>`;
const hero = (t, text, l, shape, top) => `<section class="phero space"><canvas class="warp" data-warp aria-hidden="true"></canvas><div class="wrap"><div>${top || label(l)}${head(t, 'h1')}${text ? `<p class="lead" data-in>${esc(text)}</p>` : ''}</div>${cloud(shape)}</div></section>`;

// ---------- lists ----------
const slug = x => x.id || String(x.title).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
const svcUrl = x => '/services/' + enc(slug(x));
const allServices = c => c.services.groups.flatMap((g, k) => g.items.map(x => ({ x, g, k })));
const shown = c => (c.projects?.items || []).filter(p => p.title && p.id);
const posts = c => c.blog.posts.filter(p => p.title && p.id).sort((a, b) => String(b.date).localeCompare(String(a.date)));
// Which particle drawing goes with which service. A new service borrows one from its group.
const DRAWN = ['bookkeeping', 'audits', 'uae-vat-corporate-tax', 'indian-gst-income-tax', 'business-advisory', 'custom-erp', 'mobile-apps', 'websites-ecommerce', 'billing-software'];
const shapeOf = ({ x, k }, i) => DRAWN.includes(x.id) ? x.id : (k ? ['mobile-apps', 'custom-erp', 'websites-ecommerce', 'billing-software'] : ['business-advisory', 'bookkeeping', 'audits'])[i % (k ? 4 : 3)];
const PRODUCT_SHAPE = { 'salon-assist': 'mobile-apps', 'cheques-payment-dashboard': 'billing-software', 'office-management': 'custom-erp', 'hr-management': 'people', 'ibill-telecom': 'globe', pollmaster: 'business-advisory' };

// ---------- home sections ----------
const marquee = c => { const row = (t, cls) => { const list = String(t || '').split(',').map(x => x.trim()).filter(Boolean); if (!list.length) return ''; const run = Array(3).fill(list).flat().map(x => `<li>${esc(x)}</li>`).join(''); return `<div class="mq ${cls}"><ul>${run}</ul><ul aria-hidden="true">${run}</ul></div>`; }; const a = row(c.home.marqueeOne, ''), b = row(c.home.marqueeTwo, 'back'); return a || b ? `<section class="marquee" aria-label="What we do"><div class="mqs">${a}${b}</div></section>` : ''; };

function aboutHome(c) {
  const h = c.home, stat = (n, t, count) => `<li><b${count ? ` data-count="${esc(n)}"` : ''}>${esc(n)}</b><span>${esc(t)}</span></li>`;
  return `${marquee(c)}<section class="clear about" id="about"><div class="wrap">${split('About IBILL', h.aboutTitle, h.aboutText, btn('Know More', '/about', 'glass'))}
<ul class="stats" data-in>${stat(c.company.since, h.wallTitle)}${stat(c.contact.offices.length, 'Countries', 1)}${stat(allServices(c).length, 'Services', 1)}${stat(c.products.items.length, 'Products', 1)}</ul></div></section>`;
}
// Services: one even grid of galaxy cards with particle drawings. A last card fills the row when the count leaves a gap.
const board = (c, items, first = 0) => { const gap = (3 - items.length % 3) % 3; return `<ul class="board">${items.map(({ x, g, k }, i) => `<li class="tile" data-in style="--d:${i % 3};--bx:${[2, 94, 100, 88, 10, 0, 96, 6, 90][i % 9]}%;--by:${[14, 88, 26, 4, 92, 50, 62, 2, 100][i % 9]}%"><a href="${svcUrl(x)}"><p class="tmeta"><b aria-hidden="true">${pad(first + i + 1)}</b><span>${k % 2 ? 'Software' : 'Accounting'}</span></p><canvas class="cloud" data-shared="${esc(shapeOf({ x, k }, first + i))}" aria-hidden="true"></canvas><h3>${esc(x.title).replace(/[A-Za-z]+-[A-Za-z]+/g, '<span class="nb">$&</span>')}</h3><p class="ttext">${esc(x.text)}</p><span class="more2" aria-hidden="true"><span>Read more</span><i>${ARROW}</i></span></a></li>`).join('')}${gap ? `<li class="tile ask g${gap}" data-in style="--d:2"><a href="/contact"><canvas class="cloud" data-shared="question" aria-hidden="true"></canvas><h3>${c.ar ? 'لست متأكداً مما تحتاجه؟' : 'Not sure which one you need?'}</h3><p class="ttext">${c.ar ? 'أخبرنا عن عملك وسنرشدك إلى الخدمة المناسبة.' : 'Tell us about your business and we will point you to the right service.'}</p><span class="more2" aria-hidden="true"><span>Talk to our team</span><i>${ARROW}</i></span></a></li>` : ''}</ul>`; };
const servicesHome = c => `<section class="clear space services" id="services"><div class="wrap">${split('Our services', c.home.practiceTitle, c.home.practiceText, btn('View All Services', '/services', 'glass'))}${board(c, allServices(c))}</div></section>`;
const asProject = x => ({ href: '/projects/' + enc(x.id), image: x.image, kind: x.category || 'Project', title: x.title, text: x.summary || x.overview, tags: (x.results || []).filter(Boolean) });
const asProduct = x => ({ href: '/products/' + enc(x.id), image: x.image, kind: 'Product', title: x.name, text: x.text, tags: x.features || [] });
const stack = list => `<div class="stack">${list.map((x, i) => `<article class="work t${i % 4}" style="--k:${Math.min(i, 5)}"><div><p class="wmeta"><span dir="ltr"><b>${pad(i + 1)}</b> / ${pad(list.length)}</span><span class="label">${esc(x.kind)}</span></p><div><h3><a href="${x.href}">${esc(x.title)}</a></h3><p>${esc(x.text)}</p>${x.tags.length ? `<ul class="tags">${x.tags.slice(0, 3).map(t => `<li>${esc(t)}</li>`).join('')}</ul>` : ''}<span class="btn glass" aria-hidden="true"><span>View details</span><i>${ARROW}</i></span></div></div><figure>${pic(x.image)}</figure></article>`).join('')}</div>`;
// While there are only a few projects, products follow them, each with its own label.
function projectsHome(c) {
  const p = shown(c).slice(0, 5), full = p.length > 2, list = [...p.map(asProject), ...(full ? [] : c.products.items.slice(0, 4 - p.length).map(asProduct))];
  return sheet('paper', split('Projects', full || !p.length ? c.projects.title : c.projects.mixTitle, full ? c.projects.intro : c.home.productsText) + stack(list) + `<p class="acts mid">${p.length ? btn('All projects', '/projects', 'solid') : ''}${full ? '' : btn('All products', '/products', p.length ? 'glass' : 'solid')}</p>`, 'id="projects"');
}
const face = x => safeUrl(x.photo) ? `<img src="${safeUrl(x.photo)}" alt="" loading="lazy">` : `<span class="mono" aria-hidden="true">${esc(x.name.split(/\s+/).map(w => w[0]).slice(0, 2).join(''))}</span>`;
const members = c => c.team.members.filter(x => x.name);
const people = (list, full) => list.length ? `<ul class="people">${list.map(x => `<li data-in>${face(x)}<h3>${esc(x.name)}</h3><p>${esc(x.role)}</p>${full && x.bio ? `<small>${esc(x.bio)}</small>` : ''}</li>`).join('')}</ul>` : '';
const practices = c => `<div class="pair">${c.team.practices.map((x, i) => `<article class="card prac" data-in>${cloud(i ? 'custom-erp' : 'bookkeeping', 'mini')}<h3>${esc(x.title)}</h3><p>${esc(x.text)}</p>${btn(x.linkText, x.link, 'plain')}</article>`).join('')}</div>`;
const teamHome = c => sheet('ink2', split('Teams', c.team.title, c.team.text, btn('Meet the team', '/team', 'glass')) + practices(c) + people(members(c).slice(0, 4)), 'id="team"');
// Real client words from the admin panel. Until there are any, clients are invited to send theirs.
function testimonials(c) {
  const t = c.testimonials, list = t.items.filter(x => x.quote && x.name);
  const body = list.length ? `<div class="says" data-says><ul>${list.map((x, i) => `<li class="say${i ? '' : ' on'}">${QUOTE}<blockquote>${esc(x.quote)}</blockquote><div class="who">${face(x)}<p><b>${esc(x.name)}</b>${esc(x.role)}</p></div></li>`).join('')}</ul>${list.length > 1 ? `<div class="snav"><button type="button" data-step="-1" aria-label="Previous testimonial">${SIDE}</button><span class="dots" aria-hidden="true">${list.map((x, i) => `<i${i ? '' : ' class="on"'}></i>`).join('')}</span><button type="button" data-step="1" aria-label="Next testimonial">${SIDE}</button></div>` : ''}</div>`
    : `<div class="says one"><div class="say on">${QUOTE}<h3>${esc(t.emptyTitle)}</h3><p>${esc(t.emptyText)}</p>${btn(t.emptyButton, '/contact?about=' + enc(c.ar ? AR['Client feedback'] : 'Client feedback'), 'solid')}</div></div>`;
  return `<section class="sheet space glow" id="testimonials"><div class="wrap"><div class="center">${label('Testimonials')}${head(t.title)}<p class="lead" data-in>${esc(t.text)}</p></div>${body}</div></section>`;
}
const clientList = c => c.clients.logos.filter(l => safeUrl(l.logo) || l.name);
function clientsHome(c) {
  const k = c.clients, logos = clientList(c), real = logos.length > 0, list = real ? logos : k.fallback.map(name => ({ name }));
  const run = Array(Math.max(1, Math.ceil(10 / list.length))).fill(list).flat().map(l => `<li>${safeUrl(l.logo) ? `<img src="${safeUrl(l.logo)}" alt="${esc(l.name)}" loading="lazy">` : `<b>${esc(l.name)}</b>`}</li>`).join('');
  return `<section class="sheet paper clients" id="clients"><div class="wrap">${split(real ? 'Clients' : 'Industries', real ? k.title : k.fallbackTitle, real ? k.text : '', btn(real ? 'All clients' : 'Who we work with', '/clients', 'glass'))}</div><div class="slider"><ul>${run}</ul><ul aria-hidden="true">${run}</ul></div></section>`;
}
const questions = (list, group) => `<div class="qs">${list.map((f, i) => `<details${group ? ` name="${group}"` : ''}${i ? '' : ' open'}><summary><small>${pad(i + 1)}</small><span>${esc(f.question)}</span><i></i></summary><p>${esc(f.answer)}</p></details>`).join('')}</div>`;
const faqHome = c => sheet('ink', `<div class="faqrow"><div class="stick">${label('FAQ')}${head(c.home.faqTitle)}<p class="lead">${esc(c.home.faqText)}</p>${btn('Talk to our team', '/contact', 'solid')}</div>${questions(c.faq.slice(0, 6), 'faq')}</div>`, 'id="faq"');
const when = (d, ar) => { const t = new Date(d + 'T00:00:00Z'); return isNaN(t) ? esc(d) : `<time datetime="${esc(d)}">${t.toLocaleDateString(ar ? 'ar-AE-u-nu-latn' : 'en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' })}</time>`; };
const postCards = (c, list) => `<div class="posts">${list.map(p => `<a class="post" href="/blog/${enc(p.id)}" data-in><figure>${pic(p.image)}</figure><small><span>${esc(p.topic)}</span>${when(p.date, c.ar)}</small><h3>${esc(p.title)}</h3><p>${esc(p.summary)}</p></a>`).join('')}</div>`;
const blogHome = c => posts(c).length ? sheet('ink2', split('Blog', c.home.blogTitle, c.home.blogText, btn('All articles', '/blog', 'glass')) + postCards(c, posts(c).slice(0, 3)), 'id="blog"') : '';
const closing = c => `<section class="sheet blue closing"><div class="wrap">${head(c.home.closingTitle, 'h2', 'huge')}<p class="lead" data-in>${esc(c.home.closingText)}</p>${btn(c.home.closingButton, '/contact', 'white')}</div></section>`;

function home(c) {
  const h = c.home, parts = { about: aboutHome, services: servicesHome, projects: projectsHome, team: teamHome, testimonials, clients: clientsHome, faq: faqHome, blog: blogHome };
  // The order of the page, and which parts it shows, come from the admin panel.
  const saved = (c.site?.sections || []).filter(x => parts[x.id]), list = [...saved, ...Object.keys(parts).filter(k => !saved.some(x => x.id === k)).map(id => ({ id }))].filter(x => x.show !== false);
  return `<section class="hero space"><canvas class="warp" data-warp aria-hidden="true"></canvas><div class="wrap">${label(h.eyebrow)}${head(h.title, 'h1', 'huge')}<p class="lead" data-in>${esc(h.intro)}</p><p class="acts mid" data-in>${btn(h.primaryButton, '/contact', 'glass hot')}${btn(h.secondaryButton, '/projects', 'plain', DOWN)}</p></div><a class="scroll" href="#main2"><span>Scroll</span>${DOWN}</a></section><div id="main2"></div>
${list.map(x => parts[x.id](c)).join('\n')}${closing(c)}`;
}

// ---------- inner pages ----------
const cells = list => `<div class="cells">${list.map((x, i) => `<a class="cell" href="${x.href}" data-in><p><span>${esc(x.kind)}</span><span>${pad(i + 1)}</span></p><figure>${pic(x.image)}</figure><h3>${esc(x.title)}</h3><p>${esc(x.text)}</p></a>`).join('')}</div>`;
const points = (list, cls = '') => `<ol class="points ${cls}" style="--c:${list.length % 4 === 0 ? 4 : list.length === 5 ? 5 : list.length < 3 ? 2 : 3}">${list.map((x, i) => `<li data-in><b aria-hidden="true">${pad(i + 1)}</b><h3>${esc(x.title || x)}</h3>${x.text ? `<p>${esc(x.text)}</p>` : ''}</li>`).join('')}</ol>`;
const nextLinks = (l, list) => list.length ? sheet('ink', `${label(l)}<ul class="rows small">${list.map(x => `<li><a href="${x.href}"><h3>${esc(x.title)}</h3><i>${ARROW}</i></a></li>`).join('')}</ul>`) : '';
const overview = (text, button, image, alt, drawing) => sheet('ink2', `<div class="over"><div>${label('Overview')}<p class="lead xl">${esc(text)}</p>${button}</div>${drawing ? `<figure class="shot artbox">${drawing}</figure>` : `<figure class="shot">${pic(image, alt)}</figure>`}</div>`);

const about = c => { const a = c.about, w = c.why; return hero(a.title, a.intro, 'About IBILL', 'globe') +
  sheet('ink2', `<div class="over tall"><figure class="shot">${pic(a.image, 'A team working together at a shared table')}</figure><div>${a.paragraphs.map(p => `<p class="lead xl">${esc(p)}</p>`).join('')}</div></div><div class="pair">${[[a.missionTitle, a.mission], [a.visionTitle, a.vision]].map(x => `<article class="card" data-in>${label(x[0])}<p class="lead">${esc(x[1])}</p></article>`).join('')}</div>`) +
  sheet('paper', split('What we stand for', a.valuesTitle, '') + points(a.values)) +
  sheet('ink', `<div class="over"><div>${label('Hybrid expertise')}${head(w.title)}<p class="lead">${esc(w.intro)}</p><p>${esc(w.text)}</p></div><figure class="shot sq">${pic(w.image, 'A consultant presenting results to a team')}</figure></div><h3 class="sub">${esc(w.featuresTitle)}</h3>${ticks(w.features).replace('ticks', 'ticks chips')}`, 'id="why"') + markets(c) + closing(c); };
const markets = (c, tone = 'paper') => sheet(tone, split('India and UAE', c.markets.title, c.markets.text) + `<div class="pair">${c.markets.columns.map(m => `<article class="card" data-in><h3 class="land">${flag(m.flag)}${esc(m.country)}</h3><p>${esc(m.base)}</p>${ticks(m.items)}${btn('See tax services', m.link, 'plain')}</article>`).join('')}</div><h3 class="sub">${esc(c.markets.sharedTitle)}</h3>${ticks(c.markets.shared).replace('ticks', 'ticks chips')}`, 'id="markets"');
const services = c => hero(c.services.title, c.services.intro, 'Our services', 'custom-erp') + c.services.groups.map((g, k) => sheet('space services', split(k % 2 ? 'Software' : 'Accounting', g.title, '', btn('Discuss your needs', '/contact?about=' + enc(g.title), 'glass')) + board(c, allServices(c).filter(a => a.g === g), allServices(c).findIndex(a => a.g === g)), `id="${esc(g.id)}"`)).join('') +
  sheet('paper', split('Working with us', c.services.process.title, '') + points(c.services.process.steps)) + markets(c, 'ink2') + closing(c);
const service = (c, g, x) => { const all = allServices(c), i = all.findIndex(a => a.x === x); return hero(x.title, x.text, '', shapeOf(all[i], i), `<nav class="crumbs" aria-label="Breadcrumb"><a href="/services">Services</a><span>/</span><a href="/services#${esc(g.id)}">${esc(g.title)}</a></nav>`) +
  overview(x.overview || x.text, btn('Talk to our team', '/contact?about=' + enc(g.title), 'solid'), x.image, x.title, /^\/images\/services\//.test(x.image || '') && DRAWN.includes(x.id) && art(x.id, c.ar)) +
  ((x.includes || []).length ? sheet('paper', split(x.title, c.services.includesTitle, '') + points(x.includes)) : '') +
  nextLinks('More services', g.items.filter(y => y !== x).slice(0, 4).map(y => ({ href: svcUrl(y), title: y.title }))) + closing(c); };
const products = c => hero(c.products.title, c.products.intro, 'Our products', 'layers') + sheet('ink2', cells(c.products.items.map(asProduct)) + `<div class="card more" data-in><p class="lead">Need something your industry does not have yet? We build custom systems too.</p>${btn('Talk to our team', '/contact', 'solid')}</div>`) +
  sheet('paper', split('Key benefits', c.why.benefitsTitle, '') + points(c.why.benefits)) + closing(c);
const product = (c, p) => { const l = c.products.items, i = l.indexOf(p); return hero(p.name, p.text, '', PRODUCT_SHAPE[p.id] || 'layers', crumbs('/products', 'Products', p.name)) +
  overview(p.overview || p.text, btn('Request a demo', '/contact?about=' + enc(p.name), 'solid'), p.image, p.name) +
  ((p.features || []).length ? sheet('paper', split(p.name, c.products.featuresTitle, '') + points(p.features)) : '') +
  nextLinks('More products', [1, 2, 3].map(k => l[(i + k) % l.length]).filter((x, k, a) => x !== p && a.indexOf(x) === k).map(x => ({ href: '/products/' + enc(x.id), title: x.name }))) + closing(c); };
const projects = c => hero(c.projects.title, c.projects.intro, 'Projects', 'layers') + sheet('paper', stack(shown(c).map(asProject))) +
  (c.products.items.length ? sheet('ink2', split('Products', c.products.title, c.home.productsText, btn('All products', '/products', 'glass')) + cells(c.products.items.slice(0, 3).map(asProduct))) : '') + closing(c);
const project = (c, p) => {
  const all = shown(c), did = (p.results || []).filter(Boolean), url = p.website && safeUrl(/^https?:/.test(p.website) ? p.website : 'https://' + p.website), svc = allServices(c).find(a => p.service && (slug(a.x) === p.service || a.x.title === p.service));
  const facts = [['Type of work', esc(p.category)], ['Client', esc(p.client)], ['Year', esc(p.year)], ['Service', svc && `<a href="${svcUrl(svc.x)}">${esc(svc.x.title)}</a>`], ['Website', url && `<a href="${url}" rel="noopener">${esc(p.website.replace(/^https?:\/\/|\/$/g, ''))}</a>`]].filter(x => x[1]);
  return hero(p.title, p.summary, '', svc ? shapeOf(svc, 0) : 'layers', crumbs('/projects', 'Projects', p.category || p.title)) +
    sheet('ink2', `<figure class="cover">${pic(p.image, p.title)}</figure><div class="over case"><div>${label('Overview')}<p class="lead xl">${esc(p.overview || p.summary)}</p><p class="acts">${btn('Start a similar project', '/contact?about=' + enc(p.title), 'solid')}${url ? btn('Visit website', url, 'plain') : ''}</p></div>${facts.length ? `<dl class="card facts">${facts.map(([k, v]) => `<div><dt>${k}</dt><dd>${v}</dd></div>`).join('')}</dl>` : ''}</div>`) +
    (did.length ? sheet('paper', split(p.title, c.projects.resultsTitle, '') + points(did)) : '') +
    nextLinks(all.length > 1 ? 'More projects' : 'More products', all.length > 1 ? all.filter(x => x !== p).slice(0, 4).map(asProject) : c.products.items.slice(0, 3).map(asProduct)) + closing(c);
};
const maintenance = c => { const a = c.amc; return hero(a.title, a.intro, 'Annual maintenance', 'shield') +
  sheet('ink2', split('Plans', c.home.amcTitle, a.closing) + `<div class="plans">${a.plans.map(p => `<article class="card plan${p.featured ? ' best' : ''}" data-in><h3>${esc(p.name)}</h3><p>${esc(p.summary)}</p><p class="price">${p.price ? `<b>${esc(p.price)}</b> <small>${esc(a.priceNote)}</small>` : `<b>${esc(a.quoteLabel)}</b>`}</p>${ticks(p.includes)}${btn(p.price ? 'Choose this plan' : 'Request a quote', '/contact?about=' + enc(p.name), p.featured ? 'white' : 'glass')}</article>`).join('')}</div>`) +
  sheet('paper', split('Charges', a.coverTitle, '') + points(a.cover)) + closing(c); };
const blog = c => hero(c.blog.title, c.blog.intro, 'Blog', 'book') + sheet('ink2', posts(c).length ? postCards(c, posts(c)) : `<p class="lead">${esc(c.blog.empty)}</p>`) + closing(c);
const article = (c, p) => { const more = posts(c).filter(x => x.id !== p.id).slice(0, 3); return hero(p.title, '', '', 'book', crumbs('/blog', 'Blog', p.topic)) +
  sheet('paper', `<article class="prose"><p class="by">${esc(p.author)} · ${when(p.date, c.ar)}</p>${pic(p.image)}<p class="lead xl">${esc(p.summary)}</p>${p.sections.map(x => `${x.heading ? `<h2>${esc(x.heading)}</h2>` : ''}${String(x.text).split(/\n+/).map(t => `<p>${esc(t)}</p>`).join('')}`).join('')}${btn('Talk to our team', '/contact', 'solid')}</article>`) +
  (more.length ? sheet('ink2', label('More articles') + postCards(c, more)) : '') + closing(c); };
const clients = c => { const k = c.clients, list = clientList(c), real = list.length > 0; return hero(k.title, k.text, 'Clients', 'clients') +
  sheet('paper', (real ? '' : split('Industries', k.fallbackTitle, '')) + `<ul class="wall">${(real ? list : k.fallback.map(name => ({ name }))).map(l => `<li data-in>${safeUrl(l.logo) ? `<img src="${safeUrl(l.logo)}" alt="${esc(l.name)}" loading="lazy">` : `<b>${esc(l.name)}</b>`}</li>`).join('')}</ul>`) + testimonials(c) + closing(c); };
const team = c => hero(c.team.title, c.team.text, 'Teams', 'people') + sheet('ink2', practices(c) + people(members(c), true)) +
  sheet('paper', split('Careers', c.careers.title, c.careers.intro, btn('See careers', '/careers', 'solid')) + ticks(c.careers.areas).replace('ticks', 'ticks chips')) + closing(c);
const field = (text, html) => `<label>${text}${html}</label>`;
const contactFields = `<div class="two">${field('Your name', '<input name="name" autocomplete="name" required maxlength="120">')}${field('Phone or email', '<input name="contact" required maxlength="160">')}</div>`;
const trap = '<label class="hp" aria-hidden="true">Website<input name="website" tabindex="-1" autocomplete="off"></label>';
const send = (text, thanks) => `<button class="btn solid" type="submit"><span>${text}</span><i>${ARROW}</i></button><p class="note" role="status" data-thanks="${esc(thanks)}"></p>`;
const careers = c => { const k = c.careers, open = k.roles.filter(x => x.title); return hero(k.title, k.intro, 'Careers', 'careers') + sheet('ink2', split('Life at IBILL', k.whyTitle, '') + points(k.why)) +
  sheet('paper', split('Jobs', k.rolesTitle, open.length ? '' : k.noRoles) + (open.length ? `<ul class="rows">${open.map((x, i) => `<li><a href="#apply" data-role="${esc(x.title)}"><b>${pad(i + 1)}</b><h3>${esc(x.title)}</h3><p>${esc([x.place, x.type].filter(Boolean).join(' · '))}<br>${esc(x.text)}</p><i>${ARROW}</i></a></li>`).join('')}</ul>` : '') + `<h3 class="sub">${esc(k.areasTitle)}</h3>${ticks(k.areas).replace('ticks', 'ticks chips')}`) +
  sheet('ink', `<div class="formrow"><div>${label('Apply')}${head(k.formTitle)}</div><form data-form novalidate><input type="hidden" name="kind" value="career">${contactFields}${field('Role or area', `<select name="topic">${[...open.map(x => x.title), ...k.areas].map(x => `<option>${esc(x)}</option>`).join('')}</select>`)}${field('Link to your CV or portfolio', '<input name="link" type="url" inputmode="url" maxlength="300" placeholder="https://">')}${field('Tell us about your experience', '<textarea name="message" rows="5" required maxlength="4000"></textarea>')}${trap}${send('Send application', k.thanks)}</form></div>`, 'id="apply"') + closing(c); };
const office = o => `<article class="card office"><h3 class="land">${flag(o.flag)}${esc(o.place)}</h3><p>${esc(o.address)}</p><p class="tels">${o.phones.map(x => `<a href="${tel(x)}" dir="ltr">${esc(x)}</a>`).join('')}</p><a class="map" href="${mapUrl(o.address)}" rel="noopener" target="_blank"><span>Open in Maps</span>${ARROW}</a></article>`;
const contact = c => { const k = c.contact; return hero(k.title, k.intro, 'Contact', 'letter') + sheet('ink2', `<div class="formrow"><div class="offices">${k.offices.map(office).join('')}${k.hours.length || c.company.email ? `<article class="card office">${k.hours.length ? `<h3>${esc(k.hoursTitle)}</h3>${k.hours.map(x => `<p>${esc(x)}</p>`).join('')}` : ''}${c.company.email ? `<p class="tels"><a href="mailto:${esc(c.company.email)}">${esc(c.company.email)}</a></p>` : ''}</article>` : ''}</div>
<form data-form novalidate>${contactFields}${field('I am interested in', `<select name="topic">${[...c.services.groups.map(g => g.title), ...c.products.items.map(p => p.name), ...shown(c).map(p => p.title), ...c.amc.plans.map(p => p.name)].map(x => `<option>${esc(x)}</option>`).join('')}<option>Client feedback</option><option>Something else</option></select>`)}${field('Message', '<textarea name="message" rows="6" required maxlength="4000"></textarea>')}${trap}${send('Send message', k.thanks)}</form></div>`); };
const faq = c => hero(c.faqPage.title, c.faqPage.intro, 'FAQ', 'question') + sheet('ink2', `<div class="narrow">${questions(c.faq)}</div>`) + closing(c);
const privacy = c => hero(c.privacy.title, c.privacy.intro, 'Privacy', 'shield') + sheet('paper', `<article class="prose"><p class="by">Last updated: ${esc(c.privacy.updated)}</p>${c.privacy.sections.map(x => `<h2>${esc(x.heading)}</h2><p>${esc(x.text)}</p>`).join('')}</article>`) + closing(c);
const missing = c => hero(c.ar ? 'هذه الصفحة غير موجودة' : 'This page does not exist', c.ar ? 'ربما تغير العنوان. عد إلى الصفحة الرئيسية.' : 'The address may have changed. Head back to the home page.', '404', 'question') + sheet('ink2', btn('Go home', '/', 'solid'));

// ---------- menu and footer ----------
// Small line icons for the phone menu.
const ICONS = {
  '/': 'M4 11l8-7 8 7M6 9.500V20h12V9.500M10 20v-5.500h4V20', '/about': 'M12 3.500a8.500 8.500 0 1 0 0 17 8.500 8.500 0 0 0 0-17zM12 11v5.500M12 7.700v.1', '/services': 'M4 4h6.500v6.500H4zM13.500 4H20v6.500h-6.500zM4 13.500h6.500V20H4zM16.750 13.500v6.500M13.500 16.750H20',
  '/products': 'M12 3l8 4.500v9L12 21l-8-4.500v-9zM4 7.500l8 4.500 8-4.500M12 12v9', '/projects': 'M3.500 8h17v11.500h-17zM8.500 8V5h7v3M3.500 13h17', '/maintenance': 'M12 3l7.500 3v5.500c0 4.500-3 7.700-7.500 9.500-4.500-1.800-7.500-5-7.500-9.500V6zM8.700 11.800l2.400 2.400 4.300-4.600',
  '/blog': 'M5 3.500h10l4 4v13H5zM15 3.500v4h4M8.500 12h7M8.500 16h7', '/clients': 'M12 4l2.400 5 5.400.7-4 3.700 1 5.400-4.800-2.700-4.800 2.700 1-5.400-4-3.700 5.400-.7z', '/team': 'M9 11.500a3.500 3.500 0 1 0 0-7 3.500 3.500 0 0 0 0 7zM2.500 20c.4-3.600 3-5.500 6.500-5.500s6.100 1.900 6.500 5.500M15.500 5a3.300 3.300 0 0 1 0 6.200M18 14.900c2 .8 3.200 2.500 3.500 5.100',
  '/careers': 'M5 20h4v-4h4v-4h4V8h3.500M15 3.500h5.500V9M20.500 3.500l-9 9', '/contact': 'M3.500 5h17v12h-9L7 20.500V17H3.500zM8 9.500h8M8 12.700h5'
};
const PHONE = 'M8 4 5 4.700C4 8 6 12.500 9 15.200s7.300 4.700 10.500 3.800l.6-3-4-2-1.700 1.600c-2-1-3.800-2.800-4.700-4.700L11.300 9z';
const icon = d => `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${d}"/></svg>`;
function mobileMenu(c, cur) {
  const list = nav(c), tiles = list.filter(n => n[1] !== '/contact'), last = list.find(n => n[1] === '/contact');
  return `<div class="mobile" id="menu" hidden><nav class="mtiles" aria-label="Menu">${tiles.map((n, i) => `<a href="${n[1]}"${cur(n)} style="--i:${i}"><i>${icon(ICONS[n[1]])}</i><span>${n[0]}</span></a>`).join('')}${last ? `<a class="mcta" href="/contact"${cur(last)} style="--i:${tiles.length}"><i>${icon(ICONS['/contact'])}</i><span>${last[0]}</span><b>${ARROW}</b></a>` : ''}</nav>
<div class="mfoot"><div class="mcalls">${c.contact.offices.map(o => `<a href="${tel(o.phones[0])}">${flag(o.flag)}<span><small>${esc(o.country)}</small><span dir="ltr">${esc(o.phones[0])}</span></span></a>`).join('')}</div>${socials(c)}</div></div>`;
}
const NAV = [['Home', '/'], ['About', '/about'], ['Services', '/services'], ['Products', '/products'], ['Projects', '/projects'], ['Maintenance', '/maintenance'], ['Blog', '/blog'], ['Clients', '/clients'], ['Teams', '/team'], ['Careers', '/careers'], ['Contact', '/contact']];
const every = c => shown(c).length ? NAV : NAV.filter(n => n[1] !== '/projects');
const nav = c => { const all = every(c), menu = (c.site?.menu || []).map(m => [all.find(n => n[1] === m.id), m.show]).filter(x => x[0]); return [...menu.filter(x => x[1] !== false).map(x => x[0]), ...all.filter(n => !menu.some(x => x[0] === n))]; };
const SOCIAL = {
  facebook: 'M14 21v-8h2.700l.5-3.300H14V7.600c0-1 .4-1.700 1.800-1.700h1.500V3.100C17 3 16.200 3 15.200 3 12.700 3 11 4.500 11 7.200v2.500H8.300V13H11v8z', instagram: 'M7.500 3.500h9a4 4 0 0 1 4 4v9a4 4 0 0 1-4 4h-9a4 4 0 0 1-4-4v-9a4 4 0 0 1 4-4zM12 8.200a3.800 3.800 0 1 0 0 7.600 3.800 3.800 0 0 0 0-7.600zM17 6.900v.1',
  linkedin: 'M5 9.500V19M5 5.500v.1M10 19V9.500M10 13.500c0-2.500 1.600-4 4-4s4 1.500 4 4.200V19', youtube: 'M4 7.500C4 6.700 4.700 6 5.500 6h13c.8 0 1.500.7 1.500 1.500v9c0 .8-.7 1.500-1.500 1.500h-13C4.700 18 4 17.300 4 16.500zM10.500 9.500v5l4-2.500z', x: 'M5 5l14 14M19 5L5 19', whatsapp: 'M4 20l1.200-4.200A8 8 0 1 1 8.300 19zM9 9c0 3.300 2.700 6 6 6l1-1.800-2-1-1 .8c-1-.5-1.700-1.200-2.200-2.200l.8-1-1-2z', mail: 'M3.500 6h17v12h-17zM4 6.500l8 6.500 8-6.500', web: 'M12 3.500a8.500 8.500 0 1 0 0 17 8.500 8.500 0 0 0 0-17zM3.500 12h17M12 3.500c5 5 5 12 0 17M12 3.500c-5 5-5 12 0 17'
};
const socials = c => `<ul class="fsoc">${[...c.company.social.filter(x => safeUrl(x.url)).map(x => [x.label, safeUrl(x.url), (/(facebook|instagram|linkedin|youtube|whatsapp)\.|wa\.me|(?:\/|\.)(?:x|twitter)\.com/i.exec(x.url) || []).map(m => m && (/wa\.me/i.test(m) ? 'whatsapp' : /(x|twitter)\.com/i.test(m) ? 'x' : m.replace('.', '').toLowerCase()))[0] || 'web']), ...(c.company.email ? [[c.company.email, 'mailto:' + esc(c.company.email), 'mail']] : [])].map(([n, u, i]) => `<li><a href="${u}" aria-label="${esc(n)}"${i === 'mail' ? '' : ' rel="noopener"'}><svg class="s-${i}" viewBox="0 0 24 24" aria-hidden="true"><path d="${SOCIAL[i]}"/></svg></a></li>`).join('')}</ul>`;
function footer(c) {
  const k = c.company, h = c.contact;
  const col = (t, list, cls = '') => `<details class="fcol ${cls}" open><summary><h2>${esc(t)}</h2><i></i></summary><ul>${list.map(([n, u]) => `<li><a href="${u}">${esc(n)}</a></li>`).join('')}</ul></details>`;
  const place = o => `<div class="fcard"><h2>${flag(o.flag)}${esc(o.place)}</h2><p>${esc(o.address)}</p><p class="tels">${o.phones.map(x => `<a href="${tel(x)}">${icon(PHONE)}<span dir="ltr">${esc(x)}</span></a>`).join('')}</p><a class="map" href="${mapUrl(o.address)}" rel="noopener" target="_blank"><span>Open in Maps</span>${ARROW}${icon('M12 21c4.500-4.700 6.700-8.200 6.700-11.300a6.700 6.700 0 0 0-13.400 0C5.300 12.800 7.500 16.300 12 21zM12 12a2.400 2.400 0 1 0 0-4.800 2.400 2.400 0 0 0 0 4.800z').replace('<svg', '<svg class="pin"')}</a></div>`;
  return `<footer class="foot space"><div class="wrap"><div class="fmain"><div class="fbrand"><a href="/" aria-label="${esc(k.name)}"><img src="${k.logo === '/images/logo-white.webp' ? '/images/logo-full.svg' : safeUrl(k.logo)}" alt="" loading="lazy" width="1000" height="358"></a><p>${esc(c.about.intro)}</p>${socials(c)}</div>
<nav class="fnav" aria-label="Footer">${col('Quick links', nav(c), 'q')}${c.services.groups.map(g => col(g.title, g.items.map(x => [x.title, svcUrl(x)]))).join('')}</nav></div>
<div class="fcards">${h.offices.map(place).join('')}${h.hours.length || k.email ? `<div class="fcard hours">${h.hours.length ? `<h2>${esc(h.hoursTitle)}</h2><dl>${h.hours.map(x => { const [d, ...t] = String(x).split(': '); return `<div><dt>${esc(d)}</dt><dd>${esc(t.join(': '))}</dd></div>`; }).join('')}</dl>` : ''}${k.email ? `<p class="tels"><a href="mailto:${esc(k.email)}">${icon(SOCIAL.mail)}<span>${esc(k.email)}</span></a></p>` : ''}<a class="map" href="/contact"><span>Send message</span>${ARROW}${icon(ICONS['/contact']).replace('<svg', '<svg class="pin"')}</a></div>` : ''}</div>
<div class="fend"><p>© ${new Date().getFullYear()} ${esc(k.name)}. <span>All rights reserved.</span></p><ul>${k.websites.map(w => `<li><a href="https://${esc(w)}" rel="noopener">${esc(w)}</a></li>`).join('')}<li><a href="/faq">FAQ</a></li><li><a href="/privacy">Privacy</a></li></ul></div></div></footer>`;
}
module.exports = { esc, safeUrl, btn, flag, tel, slug, svcUrl, shown, posts, every, nav, footer, mobileMenu, home, about, services, service, products, product, projects, project, maintenance, blog, article, clients, team, careers, contact, faq, privacy, missing };
