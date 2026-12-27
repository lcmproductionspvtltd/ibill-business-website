// Puts each page together: address -> template -> full document, in English or Arabic.
const fs = require('fs'), path = require('path'), crypto = require('crypto');
const V = require('./views'), { AR, SAY } = require('./arabic');
const { esc, safeUrl, btn, flag, tel, slug, svcUrl, shown, posts, every, nav, footer } = V;
const ROOT = path.join(__dirname, '..');
const stamp = f => { try { return '/' + f + '?v=' + crypto.createHash('md5').update(fs.readFileSync(path.join(ROOT, f))).digest('hex').slice(0, 8); } catch { return '/' + f; } };
const ENV_SITE = (process.env.SITE_URL || '').replace(/\/+$/, '');
const address = c => ENV_SITE || (/^https?:\/\/[\w.-]+(:\d+)?\/*$/.test(c.site?.domain || '') ? c.site.domain.replace(/\/+$/, '') : '');
const clip = (t, n) => { t = String(t).replace(/\s+/g, ' ').trim(); return t.length <= n ? t : t.slice(0, n - 1).replace(/[\s,،.;:]+\S*$/, '') + '…'; };
const verify = s => [['google-site-verification', s?.googleVerification], ['msvalidate.01', s?.bingVerification]].map(([n, v]) => { const x = /content=["']([^"']+)/.exec(v || '')?.[1] || v; return x && /^[\w-]+$/.test(x.trim()) ? `<meta name="${n}" content="${x.trim()}">` : ''; }).join('');
function layout(c, { title, desc, path: p, body, origin, home, ld = [], image, type = 'website', noindex }) {
  const k = c.company, site = address(c) || origin, ar = c.ar, tip = c.seo?.[home ? 'home' : p.slice(1)] || {}, at = (l, u) => site + (l === 'ar' ? '/ar' + (u === '/' ? '' : u) : u), full = tip.title || (home ? `${k.shortName} | ${c.home.eyebrow}` : `${title} | ${k.shortName}`), url = at(ar ? 'ar' : 'en', p), pic = site + (image && safeUrl(image) ? image : safeUrl(c.site?.shareImage) || '/images/share.jpg'); desc = clip(tip.description || desc, 158);
  const org = { '@type': ['ProfessionalService', 'AccountingService'], '@id': site + '/#organization', name: k.name, alternateName: k.arabicName, url: site + '/', logo: site + '/images/logo-original.png', image: site + (safeUrl(c.site?.shareImage) || '/images/share.jpg'), description: clip(c.home.intro, 300), slogan: k.tagline, hasOfferCatalog: { '@type': 'OfferCatalog', name: ar ? 'الخدمات' : 'Services', itemListElement: c.services.groups.flatMap(g => g.items).map(x => ({ '@type': 'Offer', itemOffered: { '@type': 'Service', name: x.title, url: at(ar ? 'ar' : 'en', svcUrl(x)) } })) }, contactPoint: c.contact.offices.map(o => ({ '@type': 'ContactPoint', telephone: o.phones[0], contactType: 'customer service', areaServed: o.flag === 'ae' ? 'AE' : 'IN' })), foundingDate: k.since, email: k.email || undefined, telephone: c.contact.offices[0]?.phones[0], sameAs: k.social.map(x => x.url).filter(Boolean), areaServed: ['AE', 'IN', 'GCC'], address: c.contact.offices.map(o => ({ '@type': 'PostalAddress', streetAddress: o.address, addressCountry: o.flag === 'ae' ? 'AE' : 'IN' })), knowsLanguage: ['en', 'ar'] };
  const crumbs = !home && p !== '404' && { '@type': 'BreadcrumbList', itemListElement: [['/', ar ? 'الرئيسية' : 'Home'], ...(p.split('/').length > 2 ? [['/' + p.split('/')[1], (every(c).find(n => n[1] === '/' + p.split('/')[1]) || [''])[0]]] : []), [p, title]].map((x, i) => ({ '@type': 'ListItem', position: i + 1, name: ar ? AR[x[1]] || x[1] : x[1], item: at(ar ? 'ar' : 'en', x[0]) })) };
  const cur = n => n[1] === p || (n[1] !== '/' && p.startsWith(n[1] + '/')) ? ' aria-current="page"' : '';
  const graph = { '@context': 'https://schema.org', '@graph': [org, { '@type': 'WebSite', '@id': site + '/#website', url: site + '/', name: k.shortName, inLanguage: ['en', 'ar'], publisher: { '@id': site + '/#organization' } }, crumbs, ...ld].filter(Boolean) };
  const icon = d => `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${d}"/></svg>`, offices = c.contact.offices;
  return `<!doctype html><html lang="${ar ? 'ar' : 'en'}" dir="${ar ? 'rtl' : 'ltr'}" class="no-js"${c.site?.lightByDefault ? ' data-start="light"' : ''}><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>${esc(full)}</title><meta name="description" content="${esc(desc)}"><meta name="theme-color" content="#07080c">${noindex ? '<meta name="robots" content="noindex">' : `<meta name="robots" content="index,follow,max-image-preview:large">
<link rel="canonical" href="${esc(url)}">${c.twin === p ? `<link rel="alternate" hreflang="en" href="${esc(at('en', p))}"><link rel="alternate" hreflang="ar" href="${esc(at('ar', p))}"><link rel="alternate" hreflang="x-default" href="${esc(at('en', p))}">` : ''}`}${verify(c.site)}<link rel="icon" href="${safeUrl(c.site?.favicon) || '/images/favicon.png'}"><link rel="apple-touch-icon" href="${safeUrl(c.site?.favicon) || '/images/favicon.png'}">
<meta property="og:title" content="${esc(full)}"><meta property="og:description" content="${esc(desc)}"><meta property="og:url" content="${esc(url)}"><meta property="og:site_name" content="${esc(k.shortName)}"><meta property="og:locale" content="${ar ? 'ar_AE' : 'en_GB'}"><meta property="og:image" content="${esc(pic)}"><meta property="og:type" content="${type}"><meta name="twitter:card" content="summary_large_image">
<link rel="preload" href="/public/fonts/${ar ? 'noto-kufi-arabic-arabic-500-normal' : 'inter-tight-latin-wght-normal'}.woff2" as="font" type="font/woff2" crossorigin><link rel="stylesheet" href="${stamp('public/css/site.css')}">
<script src="${stamp('public/js/boot.js')}"></script><script defer src="${stamp('public/js/fx.js')}"></script><script defer src="${stamp('public/js/site.js')}"></script><script type="application/ld+json">${JSON.stringify(graph).replace(/</g, '\\u003c')}</script></head>
<body class="${home ? 'home' : 'inner'}" data-t="${esc(JSON.stringify(ar ? SAY.ar : SAY.en))}" id="top">
<a class="skip" href="#main">Skip to content</a><canvas class="sky" aria-hidden="true"></canvas>
<header class="top"><a class="logo" href="/" aria-label="${esc(k.name)}, home"><img class="on-dark" src="${safeUrl(k.logo)}" alt="" width="520" height="186"><img class="on-light" src="${safeUrl(k.logoColour)}" alt="" width="520" height="186"></a>
<nav class="pill" aria-label="Primary">${nav(c).map(n => `<a href="${n[1]}"${cur(n)}>${n[0]}</a>`).join('')}</nav>
<div class="tools"><a class="round lang" href="${esc(ar ? c.twin : '/ar' + (c.twin === '/' ? '' : c.twin))}" data-lang hreflang="${ar ? 'en' : 'ar'}" lang="${ar ? 'en' : 'ar'}" aria-label="${ar ? 'English' : 'العربية'}">${ar ? 'EN' : 'ع'}</a><button class="round theme" type="button" aria-pressed="false" aria-label="Light theme">${icon('M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8zM12 2.800v2M12 19.200v2M2.800 12h2M19.200 12h2M5.500 5.500l1.400 1.400M17.100 17.100l1.400 1.400M5.500 18.500l1.400-1.400M17.100 6.900l1.400-1.400')}</button>${btn(c.home.primaryButton, '/contact', 'glass hot talk')}<button class="round menu" aria-expanded="false" aria-controls="menu" aria-label="Open menu"><span></span><span></span></button></div></header>
<div class="mobile" id="menu" hidden><nav aria-label="Menu">${nav(c).map((n, i) => `<a href="${n[1]}"${cur(n)} style="--i:${i}">${n[0]}</a>`).join('')}</nav><div>${offices.map(o => `<a href="${tel(o.phones[0])}">${flag(o.flag)}<span dir="ltr">${esc(o.phones[0])}</span></a>`).join('')}</div></div>
<main id="main">${body}</main>${footer(c)}
<details class="call"><summary aria-label="Call IBILL in the UAE or India">${offices.slice(0, 2).map(o => flag(o.flag)).join('')}<i>${icon('M8 4 5 4.700C4 8 6 12.500 9 15.200s7.300 4.700 10.500 3.800l.6-3-4-2-1.700 1.600c-2-1-3.800-2.800-4.700-4.700L11.300 9z')}</i></summary><div>${offices.map(o => `<p><b>${flag(o.flag)}${esc(o.country)}</b>${o.phones.map(x => `<a href="${tel(x)}" dir="ltr">${esc(x)}</a>`).join('')}</p>`).join('')}</div></details>
<a class="totop" href="#top" aria-label="Back to top"><svg viewBox="0 0 48 48"><circle cx="24" cy="24" r="22"/><circle class="p" cx="24" cy="24" r="22" pathLength="1"/><path d="M24 31V17M18.500 22.500 24 17l5.500 5.500"/></svg></a></body></html>`;
}
// Arabic pages use the same templates: template words are swapped, and links stay inside /ar.
const swap = (html, dict) => html.replace(/(>|(?:aria-label|placeholder|alt)=")([^<>"]+)(?=<|")/g, (m, a, t) => { const k = t.trim(); return dict.has(k) ? a + t.replace(k, () => esc(dict.get(k))) : m; });
// The small words of the design (menu, labels, buttons) can be changed in the admin panel.
const dictionary = c => { const d = new Map(c.ar ? Object.entries(AR) : []); for (const k in c.words || {}) { const v = String(c.words[k] || '').trim(); if (!v) continue; if (c.ar) { if (AR[k] && AR[k] !== v) d.set(AR[k], v); d.set(k, v); } else if (v !== k) d.set(esc(k), v); } return d; };
const arabic = html => html
  .replace(/ All rights reserved\./g, ' جميع الحقوق محفوظة.').replace(/>Last updated: /g, '>آخر تحديث: ')
  .replace(/(<a [^>]*?href=")\/(?!ar\b|images\/|public\/|admin)([^"]*)"(?![^>]*data-lang)/g, (m, a, u) => a + '/ar' + (u && !/^[#?]/.test(u) ? '/' + u : u) + '"');

// Pictures carry a version in their address, so browsers can keep them for long and still see every change at once.
const seen = new Map();
const version = u => { try { const f = path.join(ROOT, decodeURIComponent(u)), t = fs.statSync(f).mtimeMs, old = seen.get(u); if (old && old.t === t) return old.v; const v = crypto.createHash('md5').update(fs.readFileSync(f)).digest('hex').slice(0, 8); seen.set(u, { t, v }); return v; } catch { return ''; } };
const small = u => u.replace(/\.webp$/, '-sm.webp');
const versioned = html => html.replace(/<img src="(\/images\/[^"?#]+\.webp)"([^>]*? width="1200")/g, (m, u, rest) => { const v = version(small(u)), w = version(u); return v ? `<img srcset="${small(u)}?v=${v} 640w, ${u}?v=${w} 1200w" sizes="(max-width:800px) 92vw, 640px" src="${u}"${rest}` : m; }).replace(/( src="| href=")(\/images\/[^"?#]+)"/g, (m, a, u) => { const v = version(u); return v ? `${a}${u}?v=${v}"` : m; });

function render(full, sets, origin) {
  const isAr = full === '/ar' || full.startsWith('/ar/') || full === '404/ar', p = isAr ? full === '404/ar' ? '404' : full.slice(3) || '/' : full;
  // The same page in the other language, or its list page when an item exists in one language only.
  const twin = p === '404' ? '/' : paths(isAr ? sets.en : sets.ar).some(u => decodeURIComponent(u) === p) ? p : '/' + p.split('/')[1];
  const c = { ...(isAr ? sets.ar : sets.en), site: sets.en.site, ar: isAr, twin }, html = page(p, c, origin); const words = html && swap(html, dictionary(c)); return html && versioned(isAr ? arabic(words) : words);
}
function page(p, c, origin) {
  const site = address(c) || origin, T = t => c.words?.[t] || (c.ar ? AR[t] || t : t), url = u => site + (c.ar ? '/ar' : '') + u, orgRef = { '@id': site + '/#organization' };
  const L = o => layout(c, { path: p, origin, ...o });
  if (p === '/') return L({ home: true, desc: c.home.intro, body: V.home(c) });
  if (p === '/about') return L({ title: T('About'), desc: c.about.intro, body: V.about(c) });
  if (p === '/services') return L({ title: T('Our services'), desc: c.services.intro, ld: [{ '@type': 'ItemList', itemListElement: c.services.groups.flatMap(g => g.items).map((x, i) => ({ '@type': 'ListItem', position: i + 1, name: x.title, url: url(svcUrl(x)) })) }], body: V.services(c) });
  if (p === '/products') return L({ title: c.products.title, desc: c.products.intro, ld: [{ '@type': 'ItemList', itemListElement: c.products.items.map((x, i) => ({ '@type': 'ListItem', position: i + 1, name: x.name, url: url('/products/' + encodeURIComponent(x.id)) })) }], body: V.products(c) });
  if (p === '/contact') return L({ title: T('Contact'), desc: c.contact.intro, body: V.contact(c) });
  const m = /^\/products\/([^/]+)$/.exec(p), item = m && c.products.items.find(x => x.id === m[1]);
  if (item) return L({ title: item.seoTitle || item.name, desc: item.seoDescription || item.text, image: item.image, ld: [{ '@type': 'SoftwareApplication', name: item.name, description: item.text, applicationCategory: 'BusinessApplication', operatingSystem: 'Web', publisher: orgRef, url: url(p) }], body: V.product(c, item) });
  const n = /^\/services\/([^/]+)$/.exec(p);
  if (n) for (const g of c.services.groups) for (const x of g.items) if (slug(x) === n[1]) return L({ title: x.seoTitle || x.title, desc: x.seoDescription || x.text, image: x.image, ld: [{ '@type': 'Service', name: x.title, description: x.text, serviceType: g.title, provider: orgRef, areaServed: ['AE', 'IN'], url: url(p) }], body: V.service(c, g, x) });
  if (p === '/maintenance') return L({ title: c.amc.title, desc: c.amc.intro + ' ' + c.amc.closing, body: V.maintenance(c) });
  if (p === '/blog') return L({ title: T('Blog'), desc: c.blog.intro, body: V.blog(c) });
  const b = /^\/blog\/([^/]+)$/.exec(p), post = b && posts(c).find(x => x.id === b[1]);
  if (post) return L({ title: post.seoTitle || post.title, desc: post.seoDescription || post.summary, image: post.image, type: 'article', ld: [{ '@type': 'BlogPosting', headline: post.title, description: post.summary, image: site + post.image, datePublished: post.date, inLanguage: c.ar ? 'ar' : 'en', author: { '@type': 'Organization', name: post.author }, publisher: orgRef, mainEntityOfPage: url(p) }], body: V.article(c, post) });
  if (p === '/projects' && shown(c).length) return L({ title: c.projects.title, desc: c.projects.intro, ld: [{ '@type': 'ItemList', itemListElement: shown(c).map((x, i) => ({ '@type': 'ListItem', position: i + 1, name: x.title, url: url('/projects/' + encodeURIComponent(x.id)) })) }], body: V.projects(c) });
  const pr = /^\/projects\/([^/]+)$/.exec(p), work = pr && shown(c).find(x => x.id === pr[1]);
  if (work) return L({ title: work.seoTitle || work.title, desc: work.seoDescription || work.summary || work.overview || work.title, image: work.image, ld: [{ '@type': 'CreativeWork', name: work.title, description: work.summary, image: work.image ? site + work.image : undefined, creator: orgRef, url: url(p) }], body: V.project(c, work) });
  if (p === '/clients') return L({ title: c.clients.title, desc: c.clients.text, body: V.clients(c) });
  if (p === '/team') return L({ title: c.team.title, desc: c.team.text, body: V.team(c) });
  if (p === '/careers') return L({ title: T('Careers'), desc: c.careers.intro + ' ' + c.careers.noRoles, body: V.careers(c) });
  if (p === '/faq') return L({ title: T('FAQ'), desc: c.faqPage.intro + ' ' + c.faq.slice(0, 3).map(f => f.question).join(' '), ld: [{ '@type': 'FAQPage', mainEntity: c.faq.map(f => ({ '@type': 'Question', name: f.question, acceptedAnswer: { '@type': 'Answer', text: f.answer } })) }], body: V.faq(c) });
  if (p === '/privacy') return L({ title: c.privacy.title, desc: c.privacy.intro + ' ' + (c.privacy.sections[0]?.text || ''), body: V.privacy(c) });
  if (p === '404') return L({ title: T('Page not found'), desc: T('Page not found'), noindex: true, body: V.missing(c) });
  return null;
}
const paths = c => [...every(c).map(n => n[1]), ...shown(c).map(p => '/projects/' + encodeURIComponent(p.id)), '/faq', '/privacy', ...c.services.groups.flatMap(g => g.items.map(svcUrl)), ...c.products.items.map(p => '/products/' + encodeURIComponent(p.id)), ...posts(c).map(p => '/blog/' + encodeURIComponent(p.id))];
const sitemap = (origin, sets) => {
  const o = address(sets.en) || origin, ar = u => o + '/ar' + (u === '/' ? '' : u), en = paths(sets.en), arabicPaths = paths(sets.ar);
  const alt = u => en.includes(u) && arabicPaths.includes(u) ? `<xhtml:link rel="alternate" hreflang="en" href="${esc(o + u)}"/><xhtml:link rel="alternate" hreflang="ar" href="${esc(ar(u))}"/><xhtml:link rel="alternate" hreflang="x-default" href="${esc(o + u)}"/>` : '';
  const pics = {}, when = {}, add = (u, x) => { if (safeUrl(x.image)) pics[u] = x.image; }; for (const g of sets.en.services.groups) for (const x of g.items) add(svcUrl(x), x); for (const x of sets.en.products.items) add('/products/' + encodeURIComponent(x.id), x); for (const x of shown(sets.en)) add('/projects/' + encodeURIComponent(x.id), x); for (const x of posts(sets.en)) { add('/blog/' + encodeURIComponent(x.id), x); if (/^\d{4}-\d\d-\d\d$/.test(x.date)) when['/blog/' + encodeURIComponent(x.id)] = x.date; }
  return `<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml" xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">${[...en.map(u => [o + u, u]), ...arabicPaths.map(u => [ar(u), u])].map(([l, u]) => `<url><loc>${esc(l)}</loc>${when[u] ? `<lastmod>${when[u]}</lastmod>` : ''}${alt(u)}${pics[u] ? `<image:image><image:loc>${esc(o + pics[u])}</image:loc></image:image>` : ''}</url>`).join('')}</urlset>`;
};
// Pictures are read once when the server starts, so the first visitor does not wait for it.
const warm = sets => { for (const u of ['/', '/ar', '/services', '/products']) render(u, sets, 'http://localhost'); };
module.exports = { warm, render, sitemap, paths, AR };
