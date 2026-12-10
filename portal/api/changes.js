const { NAME_RE, UserError, handler, body, snapshot, commitFiles, statusFile } = require('./_lib');

module.exports = handler(async req => {
  const b = body(req);
  const name = String(b.name || '').trim(), text = String(b.text || '').trim();
  if (!NAME_RE.test(name)) throw new UserError('Unknown reel.');
  const snap = await snapshot();
  if (![...snap.files.keys()].some(p => p.startsWith(`inbox/${name}/`))) throw new UserError('Unknown reel.');
  if (!text) throw new UserError('Write what to change.');
  const stamp = new Date(Date.now() + 5.5 * 3600e3).toISOString().replace('T', ' ').slice(0, 19);
  await commitFiles([{ path: `inbox/${name}/changes.md`, content: `<!-- ${stamp} -->\n${text.slice(0, 4000)}\n` },
    statusFile(name, 'queued', 'changes sent: making new frames')], `changes for ${name}`);
  return { ok: true };
});
