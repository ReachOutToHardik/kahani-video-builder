// The finished MP4 of a reel: looks up its GitHub release, then redirects to GitHub's short-lived download link
// (so the video never passes through Vercel). ?dl=1 asks GitHub for the file as a download.
const { REPO, NAME_RE, handler, snapshot, readJSON } = require('./_lib');

async function assetUrl(name) {
  const st = await readJSON(await snapshot(), `status/${name}.json`);
  const tag = st && st.state === 'done' && (st.video || '').split('/releases/tag/')[1];
  if (!tag) return null;
  const H = { Authorization: `Bearer ${process.env.GITHUB_TOKEN}`, 'X-GitHub-Api-Version': '2022-11-28', 'User-Agent': 'reel-portal' };
  const rel = await fetch(`https://api.github.com/repos/${REPO}/releases/tags/${encodeURIComponent(tag)}`, { headers: { ...H, Accept: 'application/vnd.github+json' } });
  if (!rel.ok) return null;
  const asset = (await rel.json()).assets.find(a => a.name.endsWith('.mp4'));
  if (!asset) return null;
  const r = await fetch(`https://api.github.com/repos/${REPO}/releases/assets/${asset.id}`, { headers: { ...H, Accept: 'application/octet-stream' }, redirect: 'manual' });
  return r.headers.get('location');
}

module.exports = handler(async (req, res) => {
  const name = String((req.query || {}).name || '');
  const url = NAME_RE.test(name) ? await assetUrl(name) : null;
  if (!url) return res.status(404).json({ error: 'No finished video for this reel yet.' });
  res.setHeader('Cache-Control', 'no-store');
  res.writeHead(302, { Location: url }); res.end();
});
module.exports.assetUrl = assetUrl;
