const crypto = require('crypto');
const store = require('./store');
const SECRET = process.env.SESSION_SECRET || crypto.randomBytes(32).toString('hex');
const HOURS = 12;
const hash = (pw, salt) => crypto.scryptSync(pw, salt, 64).toString('hex');
const same = (a, b) => { a = Buffer.from(a); b = Buffer.from(b); return a.length === b.length && crypto.timingSafeEqual(a, b); };
function check(user, pw) {
  const a = store.read('admin');
  const okUser = same(String(user).trim().toLowerCase(), a.username.toLowerCase());
  // ADMIN_PASSWORD, when set on the host, wins over the saved password.
  const okPw = process.env.ADMIN_PASSWORD ? same(hash(String(pw), 'env'), hash(process.env.ADMIN_PASSWORD, 'env')) : same(hash(String(pw), a.salt), a.hash);
  return okUser && okPw;
}
function setPassword(pw) {
  const salt = crypto.randomBytes(16).toString('hex');
  store.write('admin', { ...store.read('admin'), salt, hash: hash(pw, salt) });
}
// The stamp ties sessions to the current password, so changing it signs other devices out.
const stamp = () => process.env.ADMIN_PASSWORD ? 'env' : store.read('admin').hash.slice(0, 12);
const sign = v => crypto.createHmac('sha256', SECRET).update(v + stamp()).digest('hex');
const token = () => { const v = String(Date.now() + HOURS * 36e5); return v + '.' + sign(v); };
function valid(req) {
  const m = /(?:^|;\s*)ibill_admin=([^;]+)/.exec(req.headers.cookie || ''); if (!m) return false;
  const [v, s] = m[1].split('.'); return !!s && same(s, sign(v)) && +v > Date.now();
}
const cookie = (req, v, age) => `ibill_admin=${v}; Path=/; HttpOnly; SameSite=Strict; Max-Age=${age}` + (req.headers['x-forwarded-proto'] === 'https' ? '; Secure' : '');
module.exports = { check, setPassword, token, valid, cookie, HOURS };
