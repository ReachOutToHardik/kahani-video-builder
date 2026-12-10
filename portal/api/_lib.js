// Shared helpers for the online Reel Studio (Vercel functions).
// Env (Vercel → Project → Settings → Environment Variables):
//   GITHUB_TOKEN    fine-grained token for this one repo: Contents read/write
//   GITHUB_REPO     owner/name, e.g. ReachOutToHardik/kahani-video-builder
//   PORTAL_PASSWORD the login password for the portal
//   SESSION_SECRET  optional; any long random text (signs the login cookie)
const crypto = require('crypto');

const REPO = process.env.GITHUB_REPO || '';
const TOKEN = process.env.GITHUB_TOKEN || '';
const BRANCH = process.env.GITHUB_BRANCH || 'main';
const PASSWORD = process.env.PORTAL_PASSWORD || '';
const SECRET = process.env.SESSION_SECRET || crypto.createHash('sha256').update(PASSWORD + '|' + TOKEN).digest('hex');
const NAME_RE = /^[a-z0-9][a-z0-9-]{1,60}$/;
const KINDS = new Set(['moral', 'horror', 'raja', 'teaching']);
const MODELS = new Set(['claude-opus-5-5', 'claude-sonnet-5-5']);

class UserError extends Error {}

async function gh(path, opts = {}) {
  const r = await fetch('https://api.github.com' + path, {
    ...opts,
    headers: { Authorization: `Bearer ${TOKEN}`, Accept: 'application/vnd.github+json', 'X-GitHub-Api-Version': '2022-11-28',
      'User-Agent': 'reel-portal', ...(opts.body ? { 'Content-Type': 'application/json' } : {}) },
  });
  if (!r.ok) {
    const e = new Error(`GitHub ${r.status}: ${(await r.text()).slice(0, 200)}`);
    e.status = r.status; throw e;
  }
  return r.status === 204 ? null : r.json();
}

// ---- reading the repo: one tree listing per commit, blobs cached by sha ----
const blobs = new Map();
let treeCache = { commit: '', files: new Map() };
async function snapshot() {
  const ref = await gh(`/repos/${REPO}/git/ref/heads/${BRANCH}`);
  const commit = ref.object.sha;
  if (commit !== treeCache.commit) {
    const t = await gh(`/repos/${REPO}/git/trees/${commit}?recursive=1`);
    treeCache = { commit, files: new Map(t.tree.filter(x => x.type === 'blob').map(x => [x.path, x.sha])) };
  }
  return treeCache;
}
async function blob(sha) {
  if (blobs.has(sha)) return blobs.get(sha);
  const b = await gh(`/repos/${REPO}/git/blobs/${sha}`);
  const buf = Buffer.from(b.content, 'base64');
  if (blobs.size > 400) blobs.clear();
  blobs.set(sha, buf);
  return buf;
}
async function readText(snap, path) { const sha = snap.files.get(path); return sha ? (await blob(sha)).toString('utf8') : null; }
async function readJSON(snap, path) { try { const t = await readText(snap, path); return t ? JSON.parse(t) : null; } catch { return null; } }

// ---- writing: all files in one commit (so the workflow sees one push), retried if main moved ----
async function commitFiles(files, message) {
  const entries = [];
  for (const f of files) {
    const b = await gh(`/repos/${REPO}/git/blobs`, { method: 'POST', body: JSON.stringify({ content: Buffer.from(f.content).toString('base64'), encoding: 'base64' }) });
    entries.push({ path: f.path, mode: '100644', type: 'blob', sha: b.sha });
  }
  for (let i = 0; i < 5; i++) {
    const ref = await gh(`/repos/${REPO}/git/ref/heads/${BRANCH}`);
    const parent = await gh(`/repos/${REPO}/git/commits/${ref.object.sha}`);
    const tree = await gh(`/repos/${REPO}/git/trees`, { method: 'POST', body: JSON.stringify({ base_tree: parent.tree.sha, tree: entries }) });
    const c = await gh(`/repos/${REPO}/git/commits`, { method: 'POST', body: JSON.stringify({ message, tree: tree.sha, parents: [ref.object.sha] }) });
    try {
      await gh(`/repos/${REPO}/git/refs/heads/${BRANCH}`, { method: 'PATCH', body: JSON.stringify({ sha: c.sha, force: false }) });
      treeCache = { commit: '', files: new Map() };
      return c.sha;
    } catch (e) { if (e.status !== 422) throw e; await new Promise(r => setTimeout(r, 800 * (i + 1))); }
  }
  throw new Error('GitHub kept changing while saving; try again.');
}
const statusFile = (id, state, note) => ({ path: `status/${id}.json`,
  content: JSON.stringify({ id, state, video: '', note, run: '', updated: Math.floor(Date.now() / 1000) }) });

// ---- login cookie ----
const sign = v => crypto.createHmac('sha256', SECRET).update(String(v)).digest('hex');
function authed(req) {
  const m = (req.headers.cookie || '').match(/(?:^|;\s*)ps_session=(\d+)\.([0-9a-f]{64})/);
  if (!m || +m[1] < Date.now() / 1000) return false;
  return crypto.timingSafeEqual(Buffer.from(sign(m[1])), Buffer.from(m[2]));
}
function sessionCookie() {
  const exp = Math.floor(Date.now() / 1000) + 30 * 24 * 3600;
  return `ps_session=${exp}.${sign(exp)}; Path=/; HttpOnly; Secure; SameSite=Strict; Max-Age=${30 * 24 * 3600}`;
}

// ---- a function wrapper: config check, login check, JSON errors ----
function handler(fn, { auth = true } = {}) {
  return async (req, res) => {
    try {
      if (!REPO || !TOKEN || !PASSWORD) return res.status(500).json({ error: 'Portal not configured: set GITHUB_TOKEN, GITHUB_REPO and PORTAL_PASSWORD in Vercel.' });
      if (auth && !authed(req)) return res.status(401).json({ error: 'login' });
      const out = await fn(req, res);
      if (out !== undefined) res.status(200).json(out);
    } catch (e) {
      if (e instanceof UserError) return res.status(400).json({ error: e.message });
      res.status(500).json({ error: String(e.message || e).slice(0, 400) });
    }
  };
}
const body = req => (typeof req.body === 'string' ? JSON.parse(req.body || '{}') : req.body || {});
const idNow = () => {   // r-yymmdd-HHMMSS in India time, like the laptop studio
  const d = new Date(Date.now() + 5.5 * 3600e3).toISOString();
  return `r-${d.slice(2, 4)}${d.slice(5, 7)}${d.slice(8, 10)}-${d.slice(11, 13)}${d.slice(14, 16)}${d.slice(17, 19)}`;
};

module.exports = { REPO, NAME_RE, KINDS, MODELS, UserError, gh, snapshot, blob, readText, readJSON, commitFiles, statusFile,
  authed, sessionCookie, handler, body, idNow, PASSWORD };
