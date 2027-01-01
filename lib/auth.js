const crypto = require('crypto');
const store = require('./store');
const SECRET = process.env.SESSION_SECRET || crypto.randomBytes(32).toString('hex');
const HOURS = 12;
const hash = (pw, salt) => crypto.scryptSync(pw, salt, 64).toString('hex');
const same = (a, b) => { a = Buffer.from(a); b = Buffer.from(b); return a.length === b.length && crypto.timingSafeEqual(a, b); };
// The login that works on a new installation. Only a scrambled password is kept here, because this repository is public. It opens only the page where a new username and password are chosen.
const FIRST = { username: 'admin', salt: 'b5666377d419fb716c6eb32ef507e164', hash: 'b80d446efc47983bc1565ea5410158ba8587d9e9f5dce41bab4dc21be1921fd65df8cf3fc8e00955928db436e18273106a437ae990407ad3bbc8c4756185c6e1' };
const account = () => { try { return store.read('admin'); } catch { return { first: true }; } };
const firstLogin = () => !process.env.ADMIN_PASSWORD && (!!account().first || !account().hash);
const username = () => firstLogin() ? FIRST.username : account().username || FIRST.username;
function check(user, pw) {
  const okUser = same(String(user).trim().toLowerCase(), username().toLowerCase()), a = account();
  // ADMIN_PASSWORD, when set on the host, wins over the saved password.
  const okPw = process.env.ADMIN_PASSWORD ? same(hash(String(pw), 'env'), hash(process.env.ADMIN_PASSWORD, 'env')) : firstLogin() ? same(hash(String(pw), FIRST.salt), FIRST.hash) : same(hash(String(pw), a.salt), a.hash);
  return okUser && okPw;
}
// Returns a message when the new login cannot be used.
function problem(user, pw) {
  if (!/^[\w.@-]{3,60}$/.test(user)) return 'Use 3 to 60 letters, numbers, dots, dashes or @ for the username, without spaces.';
  if (firstLogin() && user.toLowerCase() === FIRST.username) return 'Choose a username other than "admin".';
  if (pw.length < 10) return 'Use at least 10 characters for the password.';
  if (same(hash(pw, FIRST.salt), FIRST.hash) || pw.toLowerCase() === user.toLowerCase()) return 'Choose a different password.';
  return '';
}
function setLogin(user, pw) { const salt = crypto.randomBytes(16).toString('hex'); store.write('admin', { username: user, salt, hash: hash(pw, salt) }); }
const reset = () => store.write('admin', { username: FIRST.username, first: true }); // back to the first login
// The stamp ties sessions to the current password, so changing it signs other devices out.
const stamp = () => process.env.ADMIN_PASSWORD ? 'env' : firstLogin() ? 'first' : account().hash.slice(0, 12);
const sign = v => crypto.createHmac('sha256', SECRET).update(v + stamp()).digest('hex');
const token = () => { const v = String(Date.now() + HOURS * 36e5); return v + '.' + sign(v); };
function valid(req) {
  const m = /(?:^|;\s*)ibill_admin=([^;]+)/.exec(req.headers.cookie || ''); if (!m) return false;
  const [v, s] = m[1].split('.'); return !!s && same(s, sign(v)) && +v > Date.now();
}
const cookie = (req, v, age) => `ibill_admin=${v}; Path=/; HttpOnly; SameSite=Strict; Max-Age=${age}` + (req.headers['x-forwarded-proto'] === 'https' ? '; Secure' : '');
module.exports = { check, problem, setLogin, reset, firstLogin, username, token, valid, cookie, HOURS };
