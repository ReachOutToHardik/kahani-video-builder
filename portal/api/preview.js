// A preview frame from reels/<name>/preview/ (the repo is private, so frames come through here).
const { NAME_RE, handler, snapshot, blob } = require('./_lib');

module.exports = handler(async (req, res) => {
  const { name = '', file = '' } = req.query || {};
  const sha = NAME_RE.test(name) && /^\d{2}_[\d.]+\.jpg$/.test(file) ? (await snapshot()).files.get(`reels/${name}/preview/${file}`) : null;
  if (!sha) return res.status(404).json({ error: 'not found' });
  const data = await blob(sha);
  res.setHeader('Content-Type', 'image/jpeg');
  res.setHeader('Cache-Control', 'private, max-age=86400');
  res.status(200).send(data);
});
