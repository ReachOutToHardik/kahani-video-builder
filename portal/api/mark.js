// Mark a script or reel as made / uploaded (status/marks.json: { name: { made: unix time | null, uploaded: unix time | null } }).
const { NAME_RE, UserError, handler, body, snapshot, readJSON, commitFiles } = require('./_lib');

module.exports = handler(async req => {
  const b = body(req), name = String(b.name || '').trim(), field = String(b.field || '');
  if (!NAME_RE.test(name)) throw new UserError('Unknown script.');
  if (!['made', 'uploaded'].includes(field)) throw new UserError('Unknown mark.');
  const snap = await snapshot(), marks = (await readJSON(snap, 'status/marks.json')) || {};
  const m = marks[name] || {}; m[field] = b.on ? Math.floor(Date.now() / 1000) : null; marks[name] = m;
  await commitFiles([{ path: 'status/marks.json', content: JSON.stringify(marks, null, 1) + '\n' }], `mark ${name}: ${field} ${b.on ? 'on' : 'off'}`);
  return { ok: true, marks };
});
