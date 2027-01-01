// IBILL website: plain Node, no packages to install, no database.
const http = require('http'), fs = require('fs'), path = require('path'), zlib = require('zlib'), crypto = require('crypto');
const store = require('./lib/store'), sync = require('./lib/sync'), auth = require('./lib/auth'), pages = require('./lib/pages');
const { LISTS, prepare, mirror, complete } = require('./lib/lists');
const PORT = process.env.PORT || 3000;
const TYPES = { '.html': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.json': 'application/json; charset=utf-8', '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.webp': 'image/webp', '.gif': 'image/gif', '.woff2': 'font/woff2', '.txt': 'text/plain; charset=utf-8', '.xml': 'application/xml; charset=utf-8' };
const SECURITY = {
  'x-content-type-options': 'nosniff', 'x-frame-options': 'SAMEORIGIN', 'referrer-policy': 'strict-origin-when-cross-origin',
  'content-security-policy': "default-src 'self'; img-src 'self' data: blob:; style-src 'self' 'unsafe-inline'; script-src 'self' 'sha256-PtdI6/36DhPdMEgjNWV5ExIEqFovVcjUHPeOyApfBhs='; connect-src 'self'; frame-ancestors 'self'; base-uri 'self'; form-action 'self'"
};
// Addresses used by the previous company website
const MOVED = { '/maintenance-plans': '/maintenance', '/ar/maintenance-plans': '/ar/maintenance', '/services/accounting': '/services#accounting', '/services/it': '/services#software', '/ar/services/accounting': '/ar/services#accounting', '/ar/services/it': '/ar/services#software', '/amc': '/maintenance' };
const gz = new Map();
function send(req, res, code, body, type, extra = {}) {
  if (/^\/(admin|api)/.test(req.url)) extra = { 'x-robots-tag': 'noindex, nofollow', ...extra }; // staff pages stay out of search
  body = Buffer.isBuffer(body) ? body : Buffer.from(body);
  const etag = '"' + crypto.createHash('sha1').update(body).digest('base64url').slice(0, 20) + '"';
  const h = { ...SECURITY, 'content-type': type, 'cache-control': 'no-cache', etag, vary: 'accept-encoding', ...extra };
  if (code === 200 && req.headers['if-none-match'] === etag) { res.writeHead(304, h); return res.end(); }
  const enc = req.headers['accept-encoding'] || '', way = /\bbr\b/.test(enc) ? 'br' : /gzip/.test(enc) ? 'gzip' : '';
  if (body.length > 1000 && /text|json|xml/.test(type) && way) {
    const key = way + etag; let z = gz.get(key);
    if (!z) { z = way === 'br' ? zlib.brotliCompressSync(body, { params: { [zlib.constants.BROTLI_PARAM_QUALITY]: 5 } }) : zlib.gzipSync(body); if (gz.size > 120) gz.clear(); gz.set(key, z); }
    body = z; h['content-encoding'] = way;
  }
  h['content-length'] = body.length; res.writeHead(code, h); res.end(req.method === 'HEAD' ? undefined : body);
}
const json = (req, res, code, v, extra) => send(req, res, code, JSON.stringify(v), TYPES['.json'], { 'cache-control': 'no-store', ...extra });
function file(req, res, root, rel, cache) {
  const f = path.normalize(path.join(root, rel));
  if (!f.startsWith(root + path.sep) || path.basename(f).startsWith('.')) return false;
  let st; try { st = fs.statSync(f); } catch { return false; }
  if (!st.isFile()) return false;
  if (f.endsWith('world.js') && /\bbr\b/.test(req.headers['accept-encoding'] || '') && fs.existsSync(f + '.br')) { // compressed at build time
    const b = fs.readFileSync(f + '.br'); res.writeHead(200, { ...SECURITY, 'content-type': TYPES['.js'], 'content-encoding': 'br', vary: 'accept-encoding', 'cache-control': cache || 'no-cache', 'content-length': b.length }); res.end(req.method === 'HEAD' ? undefined : b); return true;
  }
  send(req, res, 200, fs.readFileSync(f), TYPES[path.extname(f).toLowerCase()] || 'application/octet-stream', cache ? { 'cache-control': cache } : {});
  return true;
}
const fail = (code, msg) => Object.assign(new Error(msg), { status: code });
function body(req, max) {
  return new Promise((ok, no) => {
    const parts = []; let n = 0, over = false;
    req.on('data', c => { n += c.length; if (n > max) { over = true; parts.length = 0; } else if (!over) parts.push(c); });
    req.on('end', () => over ? no(fail(413, 'That file is too large.')) : ok(Buffer.concat(parts)));
    req.on('error', no);
  });
}
async function readJson(req, max = 1e6) {
  const b = await body(req, max); let v;
  try { v = JSON.parse(b); } catch { throw fail(400, 'The request was not readable.'); }
  if (!v || typeof v !== 'object') throw fail(400, 'The request was not readable.');
  return v;
}
// simple per-address limits
const hits = new Map();
function limited(key, max, ms) {
  const now = Date.now(); if (hits.size > 5000) hits.clear();
  const list = (hits.get(key) || []).filter(t => now - t < ms); list.push(now); hits.set(key, list); return list.length > max;
}
const ip = req => String(req.headers['x-forwarded-for'] || '').split(',')[0].trim() || req.socket.remoteAddress;
const imageKind = b => b.length < 12 ? '' : b.readUInt32BE(0) === 0x89504e47 ? 'png' : b.readUInt16BE(0) === 0xffd8 ? 'jpg' : b.toString('latin1', 0, 4) === 'RIFF' && b.toString('latin1', 8, 12) === 'WEBP' ? 'webp' : b.toString('latin1', 0, 4) === 'GIF8' ? 'gif' : '';
const text = (v, n) => String(v ?? '').trim().slice(0, n);
// An edit must keep the shape the pages expect.
function sameShape(a, b) {
  if (Array.isArray(a)) return Array.isArray(b) && (!a.length || b.every(x => sameShape(a[0], x)));
  if (a && typeof a === 'object') return !!b && typeof b === 'object' && !Array.isArray(b) && Object.keys(a).every(k => k in b && sameShape(a[k], b[k]));
  return typeof a === typeof b;
}
// Lists that start empty still have a fixed shape.
const listsOk = c => LISTS.every(l => l.at(c).every(a => a.get().every(x => sameShape(l.shape, x))));
async function api(req, res, p) {
  const M = req.method, reply = (code, v, extra) => json(req, res, code, v, extra);
  if (M !== 'GET' && req.headers.origin && req.headers.origin.replace(/^https?:\/\//, '') !== req.headers.host) return reply(403, { error: 'Not allowed.' });
  if (p === '/api/enquiry' && M === 'POST') {
    if (limited('e' + ip(req), 5, 6e5)) return reply(429, { error: 'Too many messages. Please try again in a few minutes, or call us.' });
    const d = await readJson(req, 2e4);
    if (d.website) return reply(200, { ok: true }); // hidden field: only bots fill it
    const e = { id: crypto.randomUUID(), at: new Date().toISOString(), name: text(d.name, 120), contact: text(d.contact, 160), topic: (d.kind === 'career' ? 'Career: ' : '') + text(d.topic, 80), message: text(d.message, 4000) + (/^https?:\/\/\S+$|^[\w-]+(\.[\w-]+)+(\/\S*)?$/i.test(text(d.link, 300).trim()) ? '\n\nLink: ' + text(d.link, 300) : ''), read: false };
    if (!e.name || !e.contact || !e.message) return reply(400, { error: 'Please add your name, a phone number or email, and a message.' });
    store.write('enquiries', [e, ...store.read('enquiries')].slice(0, 2000)); sync.push('data/enquiries.json');
    return reply(200, { ok: true });
  }
  if (p === '/api/login' && M === 'POST') {
    if (limited('l' + ip(req), 8, 9e5)) return reply(429, { error: 'Too many attempts. Wait 15 minutes and try again.' });
    const d = await readJson(req, 2e3);
    if (!auth.check(d.username || '', d.password || '')) return reply(401, { error: 'That username or password is not right.' });
    hits.delete('l' + ip(req));
    return reply(200, { ok: true, first: auth.firstLogin() }, { 'set-cookie': auth.cookie(req, auth.token(), auth.HOURS * 3600) });
  }
  if (!auth.valid(req)) return reply(401, { error: 'Please sign in.' });
  if (p === '/api/logout' && M === 'POST') return reply(200, { ok: true }, { 'set-cookie': auth.cookie(req, '', 0) });
  if (auth.firstLogin() && p !== '/api/account') return reply(403, { error: 'Choose your own username and password first.', first: true });
  if (p === '/api/state' && M === 'GET') return reply(200, { username: auth.username(), content: complete(store.read('content')), arabic: complete(store.read('content-ar')), enquiries: store.read('enquiries'), images: store.listImages(), sync: sync.status(), envPassword: !!process.env.ADMIN_PASSWORD });
  if (/^\/api\/content(-ar)?$/.test(p) && M === 'PUT') {
    const name = p.slice(5), d = await readJson(req, 2e6);
    if (d && typeof d === 'object' && !d.projects) d.projects = store.read(name).projects; // backups made before projects existed
    complete(store.read(name)); complete(d);
    if (!sameShape(store.read(name), d) || !listsOk(d)) return reply(400, { error: 'Something is missing from that content, so nothing was changed.' });
    const problem = prepare(d); if (problem) return reply(400, { error: problem });
    store.write(name, d); await sync.push('data/' + name + '.json');
    if (name === 'content') { store.write('content-ar', mirror(d, store.read('content-ar'))); await sync.push('data/content-ar.json'); }
    return reply(200, { ok: true, sync: sync.status(), content: store.read('content'), arabic: store.read('content-ar') });
  }
  if (p === '/api/images' && M === 'POST') {
    const b = await body(req, 8e6), kind = imageKind(b);
    if (!kind) return reply(400, { error: 'Use a PNG, JPG, WebP or GIF picture.' });
    const base = decodeURIComponent(String(req.headers['x-filename'] || 'image')).replace(/\.[^.]*$/, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 50) || 'image';
    const name = base + '-' + Date.now().toString(36) + '.' + kind;
    fs.mkdirSync(path.join(store.IMAGES, 'uploads'), { recursive: true });
    fs.writeFileSync(path.join(store.IMAGES, 'uploads', name), b); await sync.push('images/uploads/' + name);
    return reply(200, { url: '/images/uploads/' + name, images: store.listImages(), sync: sync.status() });
  }
  if (p === '/api/images' && M === 'DELETE') {
    const { url } = await readJson(req); const m = /^\/images\/uploads\/([\w-]+\.\w+)$/.exec(url || '');
    if (!m) return reply(400, { error: 'Only uploaded pictures can be deleted.' });
    if (JSON.stringify([store.read('content'), store.read('content-ar')]).includes(url)) return reply(400, { error: 'This picture is used on the site. Replace it there first.' });
    fs.rmSync(path.join(store.IMAGES, 'uploads', m[1]), { force: true }); await sync.push('images/uploads/' + m[1], true);
    return reply(200, { images: store.listImages() });
  }
  if (p === '/api/enquiries' && M === 'PUT') {
    const { id, read, remove } = await readJson(req), list = store.read('enquiries');
    store.write('enquiries', remove ? list.filter(e => e.id !== id) : list.map(e => e.id === id ? { ...e, read: !!read } : e)); sync.push('data/enquiries.json');
    return reply(200, { enquiries: store.read('enquiries') });
  }
  if (p === '/api/account' && M === 'POST') { // change username and password together
    const d = await readJson(req, 2e3), user = text(d.username, 60), next = String(d.next || ''), first = auth.firstLogin();
    if (process.env.ADMIN_PASSWORD) return reply(400, { error: 'The password is set on the host as ADMIN_PASSWORD. Change it there.' });
    if (limited('p' + ip(req), 8, 9e5)) return reply(429, { error: 'Too many attempts. Wait 15 minutes and try again.' });
    if (!first && !auth.check(auth.username(), d.current || '')) return reply(400, { error: 'The current password is not right.' });
    const wrong = auth.problem(user, next || (first ? '' : String(d.current))); if (wrong) return reply(400, { error: wrong });
    auth.setLogin(user, next || String(d.current)); await sync.push('data/admin.json');
    return reply(200, { ok: true, sync: sync.status() }, { 'set-cookie': auth.cookie(req, auth.token(), auth.HOURS * 3600) });
  }
  reply(404, { error: 'Not found.' });
}
const server = http.createServer(async (req, res) => {
  try {
    let p = decodeURIComponent(req.url.split('?')[0]);
    if (p.startsWith('/api/')) return await api(req, res, p);
    if (req.method !== 'GET' && req.method !== 'HEAD') return send(req, res, 405, 'Method not allowed', TYPES['.txt']);
    if (p === '/healthz') return send(req, res, 200, 'ok', TYPES['.txt']);
    if (p === '/favicon.ico') p = '/images/favicon.png';
    if (p.startsWith('/images/') && file(req, res, store.IMAGES, p.slice(8), /\?v=\w/.test(req.url) ? 'public, max-age=31536000, immutable' : 'public, max-age=3600, stale-while-revalidate=86400')) return;
    if (p.startsWith('/public/') && file(req, res, path.join(store.ROOT, 'public'), p.slice(8), /fonts/.test(p) || /\?v=\w/.test(req.url) ? 'public, max-age=31536000, immutable' : '')) return;
    if (/^\/admin\/?$/.test(p) && file(req, res, path.join(store.ROOT, 'admin'), 'index.html')) return;
    if (p.startsWith('/admin/') && file(req, res, path.join(store.ROOT, 'admin'), p.slice(7))) return;
    const origin = (req.headers['x-forwarded-proto'] || 'http') + '://' + req.headers.host;
    if (p === '/robots.txt') return send(req, res, 200, `User-agent: *\nAllow: /\nDisallow: /admin\nDisallow: /api/\nSitemap: ${process.env.SITE_URL ? process.env.SITE_URL.replace(/\/+$/, '') : origin}/sitemap.xml\n`, TYPES['.txt']);
    if (p === '/site.webmanifest') return send(req, res, 200, pages.manifest(store.read('content')), 'application/manifest+json; charset=utf-8', { 'cache-control': 'public, max-age=86400' });
    if (p === '/feed.xml' || p === '/ar/feed.xml') return send(req, res, 200, pages.feed(p !== '/feed.xml', { en: store.read('content'), ar: store.read('content-ar') }, origin), TYPES['.xml']);
    if (p === '/llms.txt') return send(req, res, 200, pages.llms(store.read('content'), origin), TYPES['.txt']);
    if (p === '/sitemap.xml') return send(req, res, 200, pages.sitemap(origin, { en: store.read('content'), ar: store.read('content-ar') }), TYPES['.xml']);
    if (p.length > 1 && p.endsWith('/')) { res.writeHead(301, { location: '/' + p.replace(/^[/\\]+|[/\\]+$/g, '') }); return res.end(); }
    const moved = MOVED[p]; if (moved) { res.writeHead(301, { location: moved }); return res.end(); }
    const was = /^(\/ar)?\/products\/([^/]+)$/.exec(p); if (was) { const c = store.read(was[1] ? 'content-ar' : 'content'), id = was[2]; if (!c.products.items.some(x => x.id === id) && c.projects.items.some(x => x.id === id)) { res.writeHead(301, { location: (was[1] || '') + '/projects/' + encodeURIComponent(id) }); return res.end(); } } // a product that became a project keeps its old address
    const sets = { en: store.read('content'), ar: store.read('content-ar') }, html = pages.render(p, sets, origin);
    send(req, res, html ? 200 : 404, html || pages.render(/^\/ar(\/|$)/.test(p) ? '404/ar' : '404', sets, origin), TYPES['.html']);
  } catch (e) {
    const code = e.status || (e instanceof URIError ? 400 : 500);
    if (code === 500) console.error(e);
    if (!res.headersSent) json(req, res, code, { error: e.status ? e.message : 'Something went wrong.' });
  }
});
sync.pull().finally(() => server.listen(PORT, '0.0.0.0', () => { console.log('IBILL site on port ' + PORT); try { pages.warm({ en: store.read('content'), ar: store.read('content-ar') }); } catch (e) { console.error(e); } }));
