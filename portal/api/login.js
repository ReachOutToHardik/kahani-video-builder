const crypto = require('crypto');
const { handler, body, sessionCookie, PASSWORD, UserError } = require('./_lib');

module.exports = handler(async (req, res) => {
  if (req.method !== 'POST') throw new UserError('POST only');
  const given = String(body(req).password || '');
  const a = crypto.createHash('sha256').update(given).digest(), b = crypto.createHash('sha256').update(PASSWORD).digest();
  if (!crypto.timingSafeEqual(a, b)) {
    await new Promise(r => setTimeout(r, 1200));   // slow down guessing
    throw new UserError('Wrong password.');
  }
  res.setHeader('Set-Cookie', sessionCookie());
  return { ok: true };
}, { auth: false });
