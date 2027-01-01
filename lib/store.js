// JSON file storage. No database: text lives in data/, pictures in images/.
const fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '..');
const DATA = path.join(ROOT, 'data'), IMAGES = path.join(ROOT, 'images');
const cache = {}, filled = new Set();
// Content saved by an earlier version of the site gains any fields added since.
const fill = (v, d) => v && d && typeof v === 'object' && typeof d === 'object' && !Array.isArray(d) && !Array.isArray(v) ? { ...v, ...Object.fromEntries(Object.keys(d).map(k => [k, k in v ? fill(v[k], d[k]) : d[k]])) } : v;
function read(name) {
  if (!cache[name]) cache[name] = JSON.parse(fs.readFileSync(path.join(DATA, name + '.json'), 'utf8'));
  if (/^content/.test(name) && !filled.has(name)) { cache[name] = fill(cache[name], JSON.parse(fs.readFileSync(path.join(__dirname, name + '.default.json'), 'utf8'))); filled.add(name); }
  return cache[name];
}
function write(name, value) {
  const file = path.join(DATA, name + '.json');
  fs.writeFileSync(file + '.tmp', JSON.stringify(value, null, 2));
  fs.renameSync(file + '.tmp', file); // atomic, so a crash never leaves half a file
  cache[name] = value;
}
function forget() { filled.clear(); for (const k in cache) delete cache[k]; }
function listImages(dir = IMAGES, base = '/images') {
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap(e =>
    e.isDirectory() ? listImages(path.join(dir, e.name), base + '/' + e.name)
      : /\.(png|jpe?g|webp|gif)$/i.test(e.name) && !/^(poster|prop|icon)-|-sm\.webp$/.test(e.name) ? [{ url: base + '/' + e.name, size: fs.statSync(path.join(dir, e.name)).size }] : []);
}
module.exports = { ROOT, DATA, IMAGES, read, write, forget, listImages };
