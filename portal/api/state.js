// Everything the page shows: script requests, reels, their status and preview frames (read from the repo).
const { REPO, handler, snapshot, readText, readJSON } = require('./_lib');

module.exports = handler(async () => {
  const snap = await snapshot();
  const paths = [...snap.files.keys()];
  const status = {};
  await Promise.all(paths.filter(p => /^status\/[^/]+\.json$/.test(p) && p !== 'status/marks.json').map(async p => {
    const id = p.slice(7, -5); const s = await readJSON(snap, p);
    if (s) { if (s.state === 'failed' && snap.files.has(`status/${id}.log`)) s.log = (await readText(snap, `status/${id}.log`)).slice(-2500); status[id] = s; }
  }));

  const reqIds = [...new Set(paths.map(p => (p.match(/^requests\/([^/]+)\/request\.json$/) || [])[1]).filter(Boolean))].sort().reverse().slice(0, 15);
  const requests = await Promise.all(reqIds.map(async id => {
    const req = (await readJSON(snap, `requests/${id}/request.json`)) || {};
    const scripts = ((await readJSON(snap, `requests/${id}/scripts.json`)) || {}).scripts || [];
    return { id, ...req, scripts, status: status[id] || {} };
  }));

  const names = [...new Set(paths.map(p => (p.match(/^inbox\/([^/]+)\//) || [])[1]).filter(n => n && !n.startsWith('_')))];
  let reels = await Promise.all(names.map(async name => {
    const brief = (await readText(snap, `inbox/${name}/brief.md`)) || '';
    const title = (brief.match(/^title:\s*(.+)$/m) || [])[1];
    const pv = `reels/${name}/preview/`;
    const frames = (await readJSON(snap, pv + 'frames.json')) || [];
    return {
      name, title: (title || name).trim(), kind: (brief.match(/^kind:\s*(\S+)/m) || [])[1] || '',
      has_take: paths.some(p => new RegExp(`^inbox/${name}/[^/]+\\.(mp3|wav|m4a)$`).test(p)),
      made: paths.some(p => p.startsWith(`reels/${name}/`)),
      status: status[name] || {}, frames, shots: (await readText(snap, pv + 'shots.md')) || '',
      ver: snap.files.get(pv + 'frames.json') || 0,
    };
  }));
  reels.sort((a, b) => (b.status.updated || 0) - (a.status.updated || 0));
  const marks = (await readJSON(snap, 'status/marks.json')) || {};
  return { requests, reels: reels.slice(0, 25), marks, repo: `https://github.com/${REPO}`, pull_error: '' };
});
