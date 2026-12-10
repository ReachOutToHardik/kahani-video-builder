const { NAME_RE, UserError, handler, body, snapshot, commitFiles, statusFile } = require('./_lib');

module.exports = handler(async req => {
  const name = String(body(req).name || '').trim();
  if (!NAME_RE.test(name)) throw new UserError('Unknown reel.');
  const snap = await snapshot();
  if (!snap.files.has(`reels/${name}/preview/frames.json`)) throw new UserError('There is no preview to approve yet.');
  const stamp = new Date(Date.now() + 5.5 * 3600e3).toISOString().replace('T', ' ').slice(0, 19);
  await commitFiles([{ path: `inbox/${name}/approve.md`, content: `approved ${stamp}\n` },
    statusFile(name, 'queued', 'approved: the video is next')], `approve ${name}`);
  return { ok: true };
});
