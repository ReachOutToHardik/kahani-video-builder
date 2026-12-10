const { KINDS, MODELS, handler, body, commitFiles, statusFile, idNow } = require('./_lib');

module.exports = handler(async req => {
  const b = body(req);
  const kind = KINDS.has(b.kind) ? b.kind : 'moral';
  const model = MODELS.has(b.model) ? b.model : 'claude-opus-5-5';
  const count = Math.max(1, Math.min(5, parseInt(b.count, 10) || 3));
  const id = idNow();
  const request = { kind, idea: String(b.idea || '').trim().slice(0, 4000), count, model, created: Math.floor(Date.now() / 1000) };
  await commitFiles([{ path: `requests/${id}/request.json`, content: JSON.stringify(request, null, 1) },
    statusFile(id, 'writing', 'sent to GitHub')], `script request ${id}`);
  return { id };
});
