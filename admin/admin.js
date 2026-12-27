// Admin panel. Forms are generated from data/content.json, so new fields appear here by themselves.
const $ = (s, r = document) => r.querySelector(s), app = $('#app');
const el = (tag, props = {}, ...kids) => { const n = document.createElement(tag); for (const k in props) k.startsWith('on') ? n.addEventListener(k.slice(2), props[k]) : k in n ? n[k] = props[k] : n.setAttribute(k, props[k]); n.append(...kids.flat().filter(k => k !== null && k !== undefined && k !== false)); return n; };
const clone = v => JSON.parse(JSON.stringify(v));
let S, draft, lang = 'en', tab = 'overview', dirty = false, fresh = null;
const TABS = { services: 'Services', products: 'Products', projects: 'Projects', clients: 'Clients', team: 'Team', testimonials: 'Testimonials', blog: 'Blog', careers: 'Careers', site: 'Menu, sections and settings', seo: 'Search (SEO)', words: 'Labels and buttons', home: 'Home page', amc: 'Maintenance charges', markets: 'India and UAE', about: 'About', why: 'Why IBILL', faq: 'Questions', faqPage: 'Questions page', privacy: 'Privacy', contact: 'Contact details', company: 'Company and logo' };
// The lists people add to most, each with its own page in the panel. New entries reach the Arabic site too.
const ADD = {
  services: { one: 'service', key: 'items', lists: d => d.services.groups.map(g => [g.title, g.items]), about: 'Each service has its own page and its own place in the home page services section.' },
  products: { one: 'product', key: 'items', lists: d => [['', d.products.items]], about: 'Software you sell. Each product has its own page.' },
  projects: { one: 'project', key: 'items', lists: d => [['', d.projects.items]], about: 'Work you have delivered. With fewer than 3 projects, the home page adds products after them. The Projects page and menu link show while there is at least one.' },
  clients: { one: 'client', key: 'logos', lists: d => [['', d.clients.logos]], about: 'Logos in the moving slider on the home page and on the Clients page. A picture with a clear or white background looks best.' },
  team: { one: 'team member', key: 'members', lists: d => [['', d.team.members]], about: 'People shown on the home page (first four) and on the Teams page (everyone).' },
  testimonials: { one: 'testimonial', key: 'items', lists: d => [['', d.testimonials.items]], about: 'Real words from real clients. Until you add one, the home page invites clients to send feedback.' },
  blog: { one: 'article', key: 'posts', lists: d => [['', d.blog.posts]], about: 'The newest article is shown first.' },
  careers: { one: 'open role', key: 'roles', lists: d => [['', d.careers.roles]], about: 'Applications arrive under Messages.' }
};
const NAMES = { marqueeOne: 'Moving words, first line (separate with commas)', marqueeTwo: 'Moving words, second line (separate with commas)', seoTitle: 'Search title (optional, about 60 letters)', seoDescription: 'Search description (optional, 50 to 155 letters)', domain: 'Your own web address, once connected (for example https://www.ibillconsultancy.com)', googleVerification: 'Google Search Console code', bingVerification: 'Bing Webmaster code', shareImage: 'Picture shown when the site is shared', favicon: 'Browser tab icon', lightByDefault: 'Start in the light theme for new visitors', menu: 'Menu: order and which pages show', sections: 'Home page: order and which sections show', quote: 'What the client said', emptyTitle: 'Title until the first testimonial', emptyText: 'Text until the first testimonial', emptyButton: 'Button until the first testimonial', client: 'Client name', category: 'Type of work, for example VAT or Mobile app', year: 'Year', service: 'Related service (copy its name from Services)', mixTitle: 'Home page title while there are fewer than 3 projects', website: 'Website (optional)', results: 'What we delivered', resultsTitle: 'Title above the delivered points', photo: 'Photo', role: 'Job title', bio: 'Short introduction', place: 'Place', summary: 'Short summary (shown on the card)', author: 'Author', topic: 'Topic', amcTitle: 'Maintenance title', amcText: 'Maintenance text', price: 'Yearly price, for example AED 1,200 (leave empty to show Price on request)', priceNote: 'Words after the price', quoteLabel: 'Shown when there is no price', featured: 'Highlight this plan', roles: 'Open roles', posts: 'Articles', date: 'Date (year-month-day)', noRoles: 'Text when there are no open roles', features: 'Features', eyebrow: 'Small line above title', intro: 'Introduction', primaryButton: 'Main button', secondaryButton: 'Second button', tourTitle: 'Journey title (About page)', tourText: 'Journey text (About page)', productsText: 'Text beside Projects, until there are 3 projects', wallTitle: 'Line beside the year', faqTitle: 'Questions title', faqText: 'Questions text', native: 'Place name in local script', lang: 'Script (ml = Malayalam, ar = Arabic)', id: 'Web address name', linkText: 'Link label', link: 'Link goes to', flag: 'Flag (ae or in)', since: 'Established year', logoMark: 'Logo symbol', logo: 'Full logo for dark areas (white lettering)', logoColour: 'Full logo for light areas', url: 'Web address (leave empty to hide)', email: 'Email (leave empty to hide)', arabicName: 'Arabic name', shortName: 'Short name', logos: 'Client logos', members: 'Team members', fallbackTitle: 'Title shown until client logos are added', fallback: 'Words shown until client logos are added', overview: 'Full description', includes: 'What we cover', items: 'List', groups: 'Service groups', social: 'Social media' };
const title = k => NAMES[k] || (/^[A-Z]|\s/.test(k) ? k : 0) || k.replace(/([A-Z])/g, ' $1').toLowerCase().replace(/^./, c => c.toUpperCase());
const singular = { values: 'value', items: 'item', groups: 'group', offices: 'office', phones: 'phone number', tags: 'tag', features: 'feature', benefits: 'benefit', social: 'link', websites: 'website', paragraphs: 'paragraph', logos: 'client', posts: 'article', sections: 'section', plans: 'plan', roles: 'open role', cover: 'point', why: 'point', areas: 'area', members: 'team member', steps: 'step', includes: 'point', shared: 'item', hours: 'line', columns: 'country', practices: 'practice', fallback: 'industry', faq: 'question' };
// What a new entry looks like when a list starts empty.
const today = () => new Date().toISOString().slice(0, 10);
const PIC = '/images/services/custom-erp.webp', START = { service: { id: '', title: '', text: '', image: PIC, overview: '', includes: [''], seoTitle: '', seoDescription: '' }, product: { id: '', name: '', image: PIC, text: '', overview: '', features: [''], seoTitle: '', seoDescription: '' }, project: { id: '', title: '', client: '', category: '', year: String(new Date().getFullYear()), service: '', image: PIC, summary: '', overview: '', results: [''], website: '', seoTitle: '', seoDescription: '' }, roles: { id: '', title: '', place: '', type: '', text: '' }, posts: { id: '', title: '', date: today(), author: 'IBILL team', topic: '', image: '/images/services/custom-erp.webp', summary: '', sections: [{ heading: '', text: '' }], seoTitle: '', seoDescription: '' }, logos: { id: '', name: '', logo: '' }, testimonial: { id: '', name: '', role: '', photo: '', quote: '' }, members: { id: '', name: '', role: '', photo: '', bio: '' } };
const FIXED = new Set();

function toast(t, bad) { const n = $('#toast'); n.textContent = t; n.className = 'on' + (bad ? ' err' : ''); clearTimeout(toast.t); toast.t = setTimeout(() => n.className = '', bad ? 6000 : 3000); }
async function api(url, method = 'GET', data, headers) {
  let r; try { r = await fetch('/api/' + url, { method, headers: headers || (data ? { 'content-type': 'application/json' } : {}), body: headers ? data : data && JSON.stringify(data) }); } catch { throw new Error('No connection to the site. Your changes are still here, try again.'); }
  const j = await r.json().catch(() => ({})); if (r.status === 401 && url !== 'login') { if (S) toast('Your session ended. Sign in again in a new tab, then save here.', true); throw Object.assign(new Error(j.error || 'Please sign in.'), { out: true }); }
  if (!r.ok) throw new Error(j.error || 'Something went wrong.'); return j;
}
const attempt = f => async e => { try { await f(e); } catch (x) { toast(x.message, true); } };
function login() {
  const u = el('input', { name: 'username', autocomplete: 'username', value: 'admin', required: true }), p = el('input', { name: 'password', type: 'password', autocomplete: 'current-password', required: true });
  app.replaceChildren(el('div', { className: 'login' }, el('form', { onsubmit: attempt(async e => { e.preventDefault(); await api('login', 'POST', { username: u.value, password: p.value }); load(); }) }, el('img', { src: '/images/logo-mark.png', alt: '' }), el('h1', {}, 'IBILL website admin'), el('label', {}, 'Username', u), el('label', {}, 'Password', p), el('button', { className: 'b p' }, 'Sign in'))));
  p.focus();
}
async function load() { try { S = await api('state'); draft = clone(lang === 'ar' ? S.arabic : S.content); dirty = false; shell(); } catch (e) { if (e.out) login(); else toast(e.message, true); } }
const touch = () => { dirty = true; const b = $('#save'); if (b) { b.disabled = false; b.textContent = 'Save changes'; } };
addEventListener('beforeunload', e => { if (dirty) e.preventDefault(); });

const isPic = (k, v) => ['shareImage', 'favicon', 'image', 'logo', 'logoColour', 'logoMark', 'photo'].includes(k) || /^\/images\//.test(v);
// Photos are shrunk to the size the site needs before they are sent, so pages stay fast.
async function shrink(file) {
  if (file.type === 'image/gif') return file;
  try { const b = await createImageBitmap(file), k = Math.min(1, 1600 / Math.max(b.width, b.height)); if (k === 1 && file.size < 150e3) return file; const c = el('canvas', { width: Math.round(b.width * k), height: Math.round(b.height * k) }); c.getContext('2d').drawImage(b, 0, 0, c.width, c.height); const out = await new Promise(r => c.toBlob(r, 'image/webp', .82)); return out && out.size < file.size ? new File([out], file.name) : file; } catch { return file; }
}
async function upload(file) { file = await shrink(file); const r = await api('images', 'POST', file, { 'x-filename': encodeURIComponent(file.name), 'content-type': 'application/octet-stream' }); S.images = r.images; return r.url; }
const picker = done => { const i = el('input', { type: 'file', accept: 'image/png,image/jpeg,image/webp,image/gif', hidden: true, onchange: attempt(async () => { if (!i.files[0]) return; toast('Uploading…'); const u = await upload(i.files[0]); i.value = ''; toast('Picture uploaded.'); done(u); }) }); return i; };
function choose(done) {
  const d = el('dialog', { onclose: () => d.remove() }, el('div', { className: 'bar', style: 'margin-bottom:16px' }, el('h2', {}, 'Choose a picture'), el('button', { className: 'b', onclick: () => d.close() }, 'Close')), el('div', { className: 'lib' }, S.images.map(i => el('button', { onclick: () => { done(i.url); d.close(); } }, el('img', { src: i.url, alt: '', loading: 'lazy' }), i.url.split('/').pop()))));
  document.body.append(d); d.showModal();
}
function field(obj, k, name) {
  if (k === 'service' && 'results' in obj) return el('label', {}, 'Related service', el('select', { onchange: e => { obj[k] = e.target.value; touch(); } }, el('option', { value: '' }, 'None'), draft.services.groups.flatMap(g => g.items).map(x => el('option', { value: x.id, selected: obj[k] === x.id || obj[k] === x.title }, x.title))));
  if (k === 'category' && 'topic' in obj) return null;
  const v = obj[k], text = name || title(String(k));
  if (typeof v === 'boolean') return el('label', { style: 'display:flex;gap:10px;align-items:center' }, el('input', { type: 'checkbox', checked: v, onchange: e => { obj[k] = e.target.checked; touch(); } }), text);
  if (isPic(String(k), v)) {
    const img = el('img', { src: v || '/images/logo-mark.png', alt: '' }), set = u => { obj[k] = u; img.src = u; touch(); }, inp = picker(set);
    return el('div', { className: 'g', style: 'gap:6px' }, el('label', {}, text), el('div', { className: 'pic' }, img, inp, el('button', { className: 'b', onclick: () => inp.click() }, 'Upload new'), el('button', { className: 'b', onclick: () => choose(set) }, 'Choose existing')));
  }
  const long = v.length > 60 || /text|intro|answer|address|mission$|vision$|thanks/i.test(k);
  return el('label', {}, text, el(long ? 'textarea' : 'input', { value: v, rows: long ? 3 : 1, dir: /arabic/i.test(k) || lang === 'ar' ? 'rtl' : 'auto', oninput: e => { obj[k] = e.target.value; touch(); } }));
}
const blank = v => Array.isArray(v) ? v.length ? [blank(v[0])] : [] : v && typeof v === 'object' ? Object.fromEntries(Object.entries(v).map(([k, x]) => [k, blank(x)])) : typeof v === 'boolean' ? false : '';
const opened = new WeakSet(), nameOf = v => v.title || v.name || v.question || v.place || v.label || v.heading || '';
const english = t => t && !/[\u0600-\u06ff]/.test(t) && /[a-z]{3}/i.test(t);
function list(arr, key, redraw, kind) {
  if (arr.length && typeof arr[0] === 'object' && 'show' in arr[0]) return el('div', { className: 'g', style: 'gap:8px' }, arr.map((v, i) => { const swap = d => () => { arr.splice(i + d, 0, arr.splice(i, 1)[0]); touch(); redraw(); }; return el('div', { className: 'line order' }, el('label', { style: 'display:flex;gap:10px;align-items:center;flex:1' }, el('input', { type: 'checkbox', checked: v.show !== false, onchange: e => { v.show = e.target.checked; touch(); } }), v.name), el('button', { className: 'b s', disabled: !i, onclick: swap(-1), 'aria-label': `Move ${v.name} up` }, '↑'), el('button', { className: 'b s', disabled: i === arr.length - 1, onclick: swap(1), 'aria-label': `Move ${v.name} down` }, '↓')); }));
  const start = START[kind] || START[key], shared = lang === 'ar' && !!kind, locked = FIXED.has(key) || shared, name = kind || singular[key] || 'item', least = kind === 'service' || kind === 'product' ? 1 : 0;
  const move = (i, d) => { const [x] = arr.splice(i, 1); arr.splice(i + d, 0, x); touch(); redraw(); };
  const tools = i => locked ? null : el('span', { onclick: e => e.preventDefault() }, el('button', { className: 'b s', disabled: !i, onclick: () => move(i, -1), title: 'Move up', 'aria-label': 'Move up' }, '↑'), el('button', { className: 'b s', disabled: i === arr.length - 1, onclick: () => move(i, 1), title: 'Move down', 'aria-label': 'Move down' }, '↓'), (arr.length > 1 || (start && arr.length > least)) && el('button', { className: 'b s d', onclick: () => { const t = typeof arr[i] === 'string' ? arr[i] : nameOf(arr[i]) || name; if (confirm(`Remove "${t}"?`)) { arr.splice(i, 1); touch(); redraw(); } } }, 'Remove'));
  const add = where => { const n = start ? clone(start) : arr.length ? blank(arr[0]) : ''; if (typeof n === 'object') { if (n.id !== undefined) n.id = 'new-' + Date.now().toString(36); if (n.image !== undefined && !start) n.image = PIC; opened.add(n); fresh = n; } where && least === 0 ? arr.unshift(n) : arr.push(n); touch(); redraw(); };
  const button = top => el('div', {}, el('button', { className: 'b' + (kind ? ' p add' : ''), onclick: () => add(top) }, (kind ? '+ ' : '') + 'Add ' + name));
  const rows = arr.map((v, i) => {
    if (typeof v === 'string') return el('div', { className: 'line' }, el(v.length > 90 ? 'textarea' : 'input', { value: v, 'aria-label': `${name} ${i + 1}`, oninput: e => { arr[i] = e.target.value; touch(); } }), tools(i));
    const pic = v.image || v.logo || v.photo, bold = el('b', {}, nameOf(v) || `New ${name}`), body = el('div', { className: 'fold' }), fillIn = () => { if (!body.firstChild) body.append(form(v, redraw)); };
    const d = el('details', { className: 'item', open: opened.has(v), ontoggle: () => { if (d.open) { opened.add(v); fillIn(); } else opened.delete(v); }, oninput: () => { bold.textContent = nameOf(v) || `New ${name}`; } }, el('summary', {}, pic && el('img', { src: pic, alt: '', loading: 'lazy' }), bold, shared && english(nameOf(v)) && el('em', {}, 'Needs Arabic'), tools(i)), body);
    if (opened.has(v)) fillIn(); if (fresh === v) { fresh = null; requestAnimationFrame(() => { d.scrollIntoView({ block: 'center', behavior: 'smooth' }); body.querySelector('input:not([type=file]),textarea')?.focus({ preventScroll: true }); }); }
    return d;
  });
  return el('div', { className: 'g', style: 'gap:10px' }, kind && !locked && arr.length > 2 && button(true), shared && el('p', { className: 'tip' }, `Add or remove a ${name} on the English side. It then appears here, ready to translate.`), kind && !arr.length && !shared && el('p', { className: 'tip' }, `Nothing here yet. Add your first ${name}.`), rows, !locked && button(false));
}
function form(obj, redraw, skip) { return el('div', { className: 'g' }, Object.keys(obj).filter(k => k !== 'id' && k !== skip).map(k => Array.isArray(obj[k]) ? el('div', { className: 'g', style: 'gap:8px' }, el('h3', {}, title(k)), list(obj[k], k, redraw)) : typeof obj[k] === 'object' ? el('div', { className: 'box' }, el('h3', {}, title(k)), form(obj[k], redraw)) : field(obj, k))); }

function shell() {
  const unread = S.enquiries.filter(e => !e.read).length, go = t => () => { tab = t; shell(); scrollTo(0, 0); }, b = (t, n, badge) => el('button', { className: tab === t ? 'on' : '', onclick: go(t) }, n, badge ? el('b', {}, badge) : null);
  const main = el('main', { className: 'main' });
  const side = el('nav', { className: 'side' }, el('div', {}, el('img', { src: '/images/logo-mark.png', alt: '' }), 'IBILL admin'), b('overview', 'Overview'), b('messages', 'Messages', unread), el('i', {}, 'Add and edit'), Object.keys(ADD).map(t => b(t, TABS[t])), el('i', {}, 'Pages and text'), Object.keys(TABS).filter(t => !ADD[t]).map(t => b(t, TABS[t])), el('i', {}, 'Site'), b('pictures', 'Pictures'), b('settings', 'Settings and backup'), el('button', { className: 'out', onclick: attempt(async () => { if (dirty && !confirm('Leave without saving your changes?')) return; dirty = false; await api('logout', 'POST'); S = null; login(); }) }, 'Sign out'));
  const old = $('.side')?.scrollLeft || 0; app.replaceChildren(el('div', { className: 'shell' }, side, main)); $('.side').scrollLeft = old;
  main.append(...({ overview, messages, pictures, settings }[tab] || editor)());
}
function syncNote() {
  const s = S.sync; if (s.enabled && !s.error) return el('p', { className: 'warn ok' }, 'Saved edits are backed up to GitHub and survive restarts.');
  if (s.enabled) return el('p', { className: 'warn' }, `The GitHub backup is not working (${s.error}). Your edits are live, but could be lost when the server restarts.`);
  return el('p', { className: 'warn' }, 'On a free Render plan, edits are lost when the server restarts. Turn on the GitHub backup in Settings to keep them.');
}
const header = (t, ...acts) => el('div', { className: 'head' }, el('h1', {}, t), el('div', {}, acts));
function overview() {
  const go = (t, add) => () => { tab = t; if (lang === 'ar' && add) { lang = 'en'; draft = clone(S.content); } shell(); if (add) $('.add')?.click(); else scrollTo(0, 0); };
  return [header('Overview', el('a', { className: 'b', href: '/', target: '_blank' }, 'View site')), syncNote(), el('div', { className: 'tiles' }, Object.keys(ADD).map(t => { const n = ADD[t].lists(S.content).reduce((x, l) => x + l[1].length, 0); return el('section', { className: 'box' }, el('div', { className: 'bar' }, el('h2', {}, TABS[t]), el('strong', {}, n)), el('p', {}, ADD[t].about), el('div', { className: 'line' }, el('button', { className: 'b p', onclick: go(t, true) }, '+ Add ' + ADD[t].one), n ? el('button', { className: 'b', onclick: go(t) }, 'Edit') : null)); }))];
}
// Pages with a list show the list first; titles and other words sit below it.
function sheet(paint) {
  const a = ADD[tab], v = draft[tab]; if (tab === 'site' && lang === 'ar') return [el('p', { className: 'box' }, 'The menu, sections and settings are the same for both languages. Change them on the English side.')];
  const about = { site: 'Choose what the menu and home page show, and in which order. The hero stays first and the call to action stays last.', seo: 'What Google shows for each page. Services, products, projects and articles have their own search fields inside each entry.', words: 'The small words of the design: menu names, labels above titles, and buttons.' }[tab]; if (about) return [el('p', { className: 'tip' }, about), el('div', { className: 'box' + (tab === 'words' ? ' cols' : '') }, form(v, paint))];
  if (!a) return [el('div', { className: 'box' }, Array.isArray(v) ? list(v, tab, paint) : form(v, paint))];
  const words = tab === 'services' ? el('div', { className: 'g' }, v.groups.map((g, i) => el('div', { className: 'g', style: 'gap:8px' }, field(g, 'title', `Name of group ${i + 1}`))), form(new Proxy(v, { ownKeys: t => Reflect.ownKeys(t).filter(k => k !== 'groups') }), paint)) : form(v, paint, a.key);
  return [...a.lists(draft).map(([n, arr]) => el('div', { className: 'box' }, el('h2', {}, n || TABS[tab]), list(arr, a.key, paint, a.one))), el('details', { className: 'box more', open: opened.has(ADD[tab]), ontoggle: e => e.target.open ? opened.add(ADD[tab]) : opened.delete(ADD[tab]) }, el('summary', {}, 'Titles and other words on this page'), words)];
}
function editor() {
  const holder = el('div', { className: 'g' }), paint = () => holder.replaceChildren(...sheet(paint)); paint();
  const save = el('button', { className: 'b p', id: 'save', disabled: !dirty, onclick: attempt(async () => { save.disabled = true; save.textContent = 'Saving…'; try { const r = await api(lang === 'ar' ? 'content-ar' : 'content', 'PUT', draft); S.content = r.content; S.arabic = r.arabic; S.sync = r.sync; draft = clone(lang === 'ar' ? S.arabic : S.content); dirty = false; paint(); save.textContent = 'Saved'; toast(r.sync.error ? 'Saved on the site, but the GitHub backup failed.' : 'Saved. The website is updated.', !!r.sync.error); } catch (e) { save.disabled = false; save.textContent = 'Save changes'; throw e; } }) }, dirty ? 'Save changes' : 'Saved');
  const pick = (l, n) => el('button', { className: 'b' + (lang === l ? ' p' : ''), 'aria-pressed': lang === l, onclick: () => { if (lang === l) return; if (dirty && !confirm('Leave without saving your changes?')) return; lang = l; draft = clone(l === 'ar' ? S.arabic : S.content); dirty = false; shell(); } }, n);
  return [header(TABS[tab], pick('en', 'English'), pick('ar', 'العربية'), el('a', { className: 'b', href: lang === 'ar' ? '/ar' : '/', target: '_blank' }, 'View site'), save), syncNote(), holder];
}
function messages() {
  const put = d => attempt(async () => { S.enquiries = (await api('enquiries', 'PUT', d)).enquiries; shell(); });
  return [header('Messages'), syncNote(), el('div', { className: 'g' }, S.enquiries.length ? S.enquiries.map(e => el('article', { className: 'enq' + (e.read ? '' : ' new') }, el('div', { className: 'bar' }, el('b', {}, e.name), el('small', {}, new Date(e.at).toLocaleString())), el('small', {}, e.contact + ' · ' + e.topic), el('p', {}, e.message), el('div', { className: 'line' }, el('button', { className: 'b s', onclick: put({ id: e.id, read: !e.read }) }, e.read ? 'Mark as unread' : 'Mark as read'), el('button', { className: 'b s d', onclick: ev => { if (confirm(`Delete the message from ${e.name}? This cannot be undone.`)) put({ id: e.id, remove: true })(ev); } }, 'Delete')))) : el('p', { className: 'box' }, 'No messages yet. Messages from the contact page appear here.'))];
}
function pictures() {
  const inp = picker(() => shell());
  return [header('Pictures', inp, el('button', { className: 'b p', onclick: () => inp.click() }, 'Upload picture')), syncNote(), el('p', { style: 'margin-bottom:16px' }, 'Pictures are kept in the images folder. PNG, JPG, WebP or GIF, up to 8 MB.'), el('div', { className: 'lib' }, S.images.map(i => el('div', {}, el('img', { src: i.url, alt: '', loading: 'lazy' }), `${i.url.replace('/images/', '')} (${Math.max(1, Math.round(i.size / 1024))} KB)`, i.url.includes('/uploads/') && el('button', { className: 'b s d', onclick: attempt(async () => { if (!confirm('Delete this picture?')) return; S.images = (await api('images', 'DELETE', { url: i.url })).images; shell(); }) }, 'Delete'))))];
}
function settings() {
  const c = el('input', { type: 'password', autocomplete: 'current-password' }), n = el('input', { type: 'password', autocomplete: 'new-password' });
  const restore = el('input', { type: 'file', accept: '.json', hidden: true, onchange: attempt(async () => { const f = restore.files[0]; if (!f) return; let j; try { j = JSON.parse(await f.text()); } catch { throw new Error('That file is not a site backup.'); } const isAr = /[\u0600-\u06ff]/.test(j?.home?.title || ''); if (!confirm(`Replace all ${isAr ? 'Arabic' : 'English'} website text with this backup?`)) return; await api(isAr ? 'content-ar' : 'content', 'PUT', j); toast('Backup restored.'); load(); }) });
  const down = (name, v) => { const a = el('a', { href: URL.createObjectURL(new Blob([JSON.stringify(v, null, 2)], { type: 'application/json' })), download: name }); a.click(); };
  return [header('Settings and backup'), syncNote(), el('div', { className: 'g' },
    el('div', { className: 'box' }, el('h2', {}, 'Password'), S.envPassword ? el('p', {}, 'The password is set in Render as ADMIN_PASSWORD. Change it there.') : [el('label', {}, 'Current password', c), el('label', {}, 'New password (10 characters or more)', n), el('div', {}, el('button', { className: 'b p', onclick: attempt(async () => { await api('password', 'POST', { current: c.value, next: n.value }); c.value = n.value = ''; toast('Password changed.'); }) }, 'Change password'))]),
    el('div', { className: 'box' }, el('h2', {}, 'Backup'), el('p', {}, 'Download all website text as one file, or put an earlier copy back.'), el('div', { className: 'line', style: 'flex-wrap:wrap' }, el('button', { className: 'b', onclick: () => down('content.json', S.content) }, 'Download English text'), el('button', { className: 'b', onclick: () => down('content-ar.json', S.arabic) }, 'Download Arabic text'), el('button', { className: 'b', onclick: () => down('enquiries.json', S.enquiries) }, 'Download messages'), restore, el('button', { className: 'b', onclick: () => restore.click() }, 'Restore text'))),
    el('div', { className: 'box' }, el('h2', {}, 'Keep edits safe on Render'), el('p', {}, 'Render’s free plan clears saved files whenever the server restarts. To keep your edits, create a GitHub fine-grained token for this repository with Contents: read and write, then add two environment variables in Render:'), el('p', {}, el('code', {}, 'GITHUB_TOKEN'), ' = your token'), el('p', {}, el('code', {}, 'GITHUB_REPO'), ' = owner/repository-name')))];
}
load();
