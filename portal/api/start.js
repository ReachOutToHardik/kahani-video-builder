// A picked script + its ElevenLabs voice -> inbox/<name>/ in one commit (that push starts the frames run).
const { NAME_RE, KINDS, MODELS, UserError, handler, body, snapshot, commitFiles, statusFile } = require('./_lib');

module.exports = handler(async req => {
  const b = body(req);
  const name = String(b.name || '').trim().toLowerCase();
  if (!NAME_RE.test(name)) throw new UserError('Reel name: lowercase letters, digits and dashes only.');
  const snap = await snapshot();
  const exists = [...snap.files.keys()].some(p => p.startsWith(`reels/${name}/`) || new RegExp(`^inbox/${name}/take\\.`).test(p));
  if (exists) throw new UserError(`"${name}" already exists. Pick another name, or use "Send changes" on it.`);
  const ext = String(b.ext || 'mp3').toLowerCase();
  if (!['mp3', 'm4a'].includes(ext)) throw new UserError('Online, the voice must be an mp3 (or m4a) from ElevenLabs.');
  const audio = Buffer.from(String(b.audio || ''), 'base64');
  if (audio.length < 10000) throw new UserError('Add the voice file from ElevenLabs first.');
  if (audio.length > 3.2e6) throw new UserError('The mp3 is too big for the online portal (over 3 MB). Download a smaller mp3 from ElevenLabs, or use the laptop studio.');
  const kind = KINDS.has(b.kind) ? b.kind : 'moral';
  const model = MODELS.has(b.model) ? b.model : 'claude-opus-5-5';
  const notes = String(b.notes || '').trim();
  const brief = `kind: ${kind}\ntitle: ${String(b.title || name).trim()}\nmodel: ${model}\nrequest: ${b.request || ''}\n\n## Notes\n${notes || '-'}\n`;
  await commitFiles([
    { path: `inbox/${name}/take.${ext}`, content: audio },
    { path: `inbox/${name}/script.txt`, content: String(b.script || '').trim() + '\n' },
    { path: `inbox/${name}/brief.md`, content: brief },
    statusFile(name, 'queued', 'voice uploaded: making the frames'),
  ], `new reel ${name}`);
  return { name };
});
