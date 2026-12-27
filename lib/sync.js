// Optional: keeps admin edits safe on hosts whose disk is wiped on restart (Render free plan).
// Set GITHUB_TOKEN and GITHUB_REPO (owner/name). Edits are committed to the "site-data" branch
// and loaded back on start. That branch is separate, so saving never triggers a redeploy.
const fs = require('fs'), path = require('path');
const { ROOT, forget } = require('./store');
const TOKEN = process.env.GITHUB_TOKEN, REPO = process.env.GITHUB_REPO, BRANCH = process.env.GITHUB_DATA_BRANCH || 'site-data';
const enabled = !!(TOKEN && REPO);
let lastError = '', queue = Promise.resolve();
async function gh(url, opts = {}) {
  const r = await fetch('https://api.github.com/repos/' + REPO + url, {
    ...opts, headers: { authorization: 'Bearer ' + TOKEN, accept: 'application/vnd.github+json', 'user-agent': 'ibill-site', ...opts.headers },
    signal: AbortSignal.timeout(20000)
  });
  if (r.status === 404) return null;
  if (!r.ok) throw new Error('GitHub answered ' + r.status);
  return r.json();
}
const okPath = p => /^(data\/(content|content-ar|enquiries|admin)\.json|images\/uploads\/[\w.-]+)$/.test(p);
async function pull() {
  if (!enabled) return;
  try {
    const ref = await gh('/git/ref/heads/' + BRANCH);
    if (!ref) { // first run: create the branch from the main one
      const repo = await gh(''); if (!repo) throw new Error('Repository not found, check the token');
      const head = await gh('/git/ref/heads/' + repo.default_branch);
      await gh('/git/refs', { method: 'POST', body: JSON.stringify({ ref: 'refs/heads/' + BRANCH, sha: head.object.sha }) });
      return;
    }
    const tree = await gh('/git/trees/' + ref.object.sha + '?recursive=1');
    for (const f of tree.tree.filter(f => f.type === 'blob' && okPath(f.path))) {
      const blob = await gh('/git/blobs/' + f.sha), file = path.join(ROOT, f.path);
      fs.mkdirSync(path.dirname(file), { recursive: true });
      fs.writeFileSync(file, Buffer.from(blob.content, 'base64'));
    }
    forget(); lastError = '';
  } catch (e) { lastError = e.message; console.error('sync pull:', e.message); }
}
function push(rel, remove) {
  if (!enabled) return Promise.resolve(false);
  return queue = queue.then(async () => {
    try {
      const url = '/contents/' + rel, cur = await gh(url + '?ref=' + BRANCH);
      if (remove) { if (cur) await gh(url, { method: 'DELETE', body: JSON.stringify({ message: 'Remove ' + rel, branch: BRANCH, sha: cur.sha }) }); }
      else if (!await gh(url, { method: 'PUT', body: JSON.stringify({ message: 'Update ' + rel, branch: BRANCH, sha: cur ? cur.sha : undefined, content: fs.readFileSync(path.join(ROOT, rel)).toString('base64') }) })) throw new Error('GitHub refused the save, check the token');
      lastError = ''; return true;
    } catch (e) { lastError = e.message; console.error('sync push:', e.message); return false; }
  });
}
module.exports = { enabled, pull, push, status: () => ({ enabled, error: lastError }) };
