// Where a script or reel stands: status/marks.json = { name: { made: unix time | null, uploaded: unix time | null } }.
// Body: { name, made, uploaded } sets both at once; { name, field, on } sets one.
const { NAME_RE, UserError, handler, body, snapshot, readJSON, commitFiles } = require('./_lib');

module.exports = handler(async req => {
  const b = body(req), name = String(b.name || '').trim();
  if (!NAME_RE.test(name)) throw new UserError('Unknown script.');
  const snap = await snapshot(), marks = (await readJSON(snap, 'status/marks.json')) || {}, m = marks[name] || {}, now = Math.floor(Date.now() / 1000);
  const set = (k, on) => { m[k] = on ? (m[k] || now) : null; };
  if ('made' in b || 'uploaded' in b) { if ('made' in b) set('made', !!b.made); if ('uploaded' in b) set('uploaded', !!b.uploaded); }
  else if (['made', 'uploaded'].includes(b.field)) set(b.field, !!b.on);
  else throw new UserError('Unknown mark.');
  marks[name] = m;
  await commitFiles([{ path: 'status/marks.json', content: JSON.stringify(marks, null, 1) + '\n' }], `mark ${name}: made ${m.made ? 'yes' : 'no'}, uploaded ${m.uploaded ? 'yes' : 'no'}`);
  return { ok: true, marks };
});
