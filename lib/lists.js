// The lists people add to in the admin panel. Every entry gets a permanent id, and the Arabic
// site follows the English one: new entries are copied over to be translated, removed ones go too.
const LISTS = [
  { name: 'service', at: c => c.services.groups.map(g => ({ get: () => g.items, set: v => { g.items = v; }, key: g.id })), shape: { title: '', text: '', image: '', overview: '', includes: [''], seoTitle: '', seoDescription: '' } },
  { name: 'product', at: c => [{ get: () => c.products.items, set: v => { c.products.items = v; } }], shape: { name: '', image: '', text: '', overview: '', features: [''], seoTitle: '', seoDescription: '' } },
  { name: 'project', at: c => [{ get: () => c.projects.items, set: v => { c.projects.items = v; } }], shape: { title: '', client: '', category: '', year: '', service: '', image: '', summary: '', overview: '', results: [''], website: '', gallery: [''], links: [{ label: '', url: '' }], seoTitle: '', seoDescription: '' } },
  { name: 'client', at: c => [{ get: () => c.clients.logos, set: v => { c.clients.logos = v; } }], shape: { name: '', logo: '' } },
  { name: 'team member', at: c => [{ get: () => c.team.members, set: v => { c.team.members = v; } }], shape: { name: '', role: '', photo: '', bio: '' } },
  { name: 'testimonial', at: c => [{ get: () => c.testimonials.items, set: v => { c.testimonials.items = v; } }], shape: { name: '', role: '', photo: '', quote: '' } },
  { name: 'article', at: c => [{ get: () => c.blog.posts, set: v => { c.blog.posts = v; } }], shape: { title: '', date: '', author: '', topic: '', image: '', summary: '', sections: [{ heading: '', text: '' }], seoTitle: '', seoDescription: '' } },
  { name: 'open role', at: c => [{ get: () => c.careers.roles, set: v => { c.careers.roles = v; } }], shape: { title: '', place: '', type: '', text: '' } }
];
const SAME = ['service', 'image', 'logo', 'photo', 'date', 'year', 'website', 'gallery']; // not words, so both languages share them
// A complete web address, or nothing: "play.google.com/x" gains https://, an unfinished "https://" is dropped.
const web = u => { u = String(u || '').trim(); if (u && !/^https?:\/\//i.test(u)) u = 'https://' + u; return /^https?:\/\/[^\s/.]+\.[^\s]{2,}$/i.test(u) ? u : ''; };
const label = x => String(x.title || x.name || '').trim();
const slug = t => String(t).toLowerCase().normalize('NFKD').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 60);

// Returns a message for the person editing when an entry cannot be saved, otherwise gives new entries their id.
function prepare(c) {
  for (const l of LISTS) {
    const all = l.at(c).flatMap(a => a.get()), used = new Set(all.map(x => x.id).filter(id => id && !/^new-/.test(id)));
    for (const x of all) {
      for (const k in x) if (Array.isArray(x[k]) && x[k].every(v => typeof v === 'string')) x[k] = x[k].map(v => v.trim()).filter(Boolean);
      if (x.links) x.links = x.links.map(l => ({ ...l, url: web(l.url) })).filter(l => l.url);
      if (!label(x)) return `Please add a name to the new ${l.name}, or remove it, then save again.`;
      if (x.id && !/^new-/.test(x.id) && /^[\w-]+$/.test(x.id)) continue;
      const base = slug(label(x)) || l.name.replace(/ /g, '-') + '-' + Date.now().toString(36); let id = base, n = 2; while (used.has(id)) id = base + '-' + n++;
      x.id = id; used.add(id);
    }
    const ids = all.map(x => x.id); if (new Set(ids).size !== ids.length) return `Two entries share the same web address name in the ${l.name} list.`;
  }
  return '';
}
function mirror(en, ar) {
  const out = JSON.parse(JSON.stringify(ar));
  for (const l of LISTS) {
    const known = new Map(l.at(out).flatMap(a => a.get()).map(x => [x.id, x])), to = l.at(out);
    l.at(en).forEach((from, i) => { if (to[i]) to[i].set(from.get().map(x => { const y = known.get(x.id); if (!y) return JSON.parse(JSON.stringify(x)); for (const k of SAME) if (k in x) y[k] = x[k]; if (x.links) y.links = x.links.map(l => ({ url: l.url, label: (y.links || []).find(o => o.url === l.url)?.label || l.label })); return y; })); });
  }
  if (en.site) out.site = JSON.parse(JSON.stringify(en.site)); // menu, page order and site settings are shared
  return out;
}
// Entries saved by an earlier version gain the fields added since.
function complete(c) { for (const l of LISTS) for (const a of l.at(c)) for (const x of a.get()) for (const k in l.shape) if (!(k in x)) x[k] = Array.isArray(l.shape[k]) ? [] : ''; return c; }
module.exports = { LISTS, prepare, mirror, complete };
