// Makes a copy of the whole website that opens by double-clicking index.html: no internet, no server, nothing to install.
// Run: node tools/offline.js [folder]     The admin panel and the forms need the running site, so they are not part of the copy.
const fs = require('fs'), path = require('path');
const store = require('../lib/store'), pages = require('../lib/pages'), ROOT = path.join(__dirname, '..'), OUT = path.resolve(process.argv[2] || path.join(ROOT, '..', 'ibill-offline'));
const read = f => fs.readFileSync(path.join(ROOT, f), 'utf8'), put = (f, v) => { const to = path.join(OUT, f); fs.mkdirSync(path.dirname(to), { recursive: true }); fs.writeFileSync(to, v); };
const swap = (s, a, b) => { if (!s.includes(a)) throw new Error('Offline copy: expected text not found: ' + a); return s.split(a).join(b); };

// fonts live inside the stylesheet, so they load even when files are opened directly
put('public/site.css', read('public/css/site.css').replace(/url\(\/public\/fonts\/([\w-]+\.woff2)\)/g, (m, f) => `url(data:font/woff2;base64,${fs.readFileSync(path.join(ROOT, 'public/fonts', f)).toString('base64')})`));
// opened files cannot load script modules, so the same scripts are wrapped as plain ones
const world = read('public/js/world.js'), end = /export\s*\{\s*([\w$]+) as createWorld\s*\};?/.exec(world); if (!end) throw new Error('Offline copy: the 3D file looks different than expected');
put('public/world.js', `(()=>{${world.slice(0, end.index)};window.IBILL_WORLD={createWorld:${end[1]}}})();`);
let site = read('public/js/site.js');
site = swap(site, 'import(body.dataset.world)', "new Promise((ok, no) => { const s = document.createElement('script'); s.src = body.dataset.world; s.onload = () => ok(window.IBILL_WORLD); s.onerror = no; document.head.append(s); })");
site = swap(site, '`/images/poster-', '`${body.dataset.base}images/poster-');
site = swap(site, '`/images/prop-', '`${body.dataset.base}images/prop-');
site = swap(site, "rtl ? '/ar/contact' : '/contact'", "body.dataset.base + (rtl ? 'ar/contact.html' : 'contact.html')");
put('public/site.js', `(()=>{${site}\n})();`); put('public/boot.js', read('public/js/boot.js'));

const sets = { en: store.read('content'), ar: store.read('content-ar') }, list = [...pages.paths(sets.en), ...pages.paths(sets.ar).map(u => '/ar' + (u === '/' ? '' : u))].map(decodeURIComponent);
const fileOf = u => u === '/' ? 'index.html' : u.slice(1) + '.html', known = new Set(list), used = new Set();
for (const u of list) {
  const file = fileOf(u), base = '../'.repeat(file.split('/').length - 1);
  const html = pages.render(u, sets, process.env.SITE_URL || 'https://ibill-business-website.onrender.com')
    .replace(/ srcset="[^"]*" sizes="[^"]*"/g, '').replace(/<link rel="(?:preload|modulepreload)"[^>]*>/g, '').replace(/<script type="module" src="[^"]*">/, `<script defer src="${base}public/site.js">`)
    .replace(/(src|href)="\/public\/(?:css|js)\/([\w.]+)(?:\?v=\w+)?"/g, (m, a, f) => `${a}="${base}public/${f}"`).replace(/data-world="[^"]*"/, `data-world="${base}public/world.js" data-base="${base}"`)
    .replace(/(src|href|data-stills)="(\/images\/[^"?]+)(?:\?v=\w+)?"/g, (m, a, f) => { used.add(f); return `${a}="${base}${f.slice(1)}"`; })
    .replace(/href="(\/(?!\/)[^"?#]*)([?#][^"]*)?"/g, (m, p, rest = '') => { const d = decodeURIComponent(p); return known.has(d) ? `href="${base}${fileOf(d)}${rest}"` : m; });
  put(file, html);
}
for (const f of used) { const to = path.join(OUT, f); fs.mkdirSync(path.dirname(to), { recursive: true }); fs.copyFileSync(path.join(ROOT, f), to); }
for (const f of fs.readdirSync(path.join(ROOT, 'images'))) if (/^(poster|prop)-/.test(f)) fs.copyFileSync(path.join(ROOT, 'images', f), path.join(OUT, 'images', f));
console.log(`${list.length} pages saved in ${OUT}`);
