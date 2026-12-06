// Best-effort protection: same-site requests only + simple per-IP rate limit.
const hits = new Map();
module.exports = (req, res, max) => {
  const o = req.headers.origin;
  if (o) {
    try { if (new URL(o).host !== req.headers.host) { res.status(403).json({ error: 'origin' }); return true; } }
    catch (e) { res.status(403).end(); return true; }
  }
  const ip = String(req.headers['x-forwarded-for'] || '').split(',')[0].trim() || 'x';
  const now = Date.now();
  const a = (hits.get(ip) || []).filter(t => now - t < 60000);
  if (a.length >= max) { res.status(429).json({ error: 'rate', detail: 'Too many requests. Please wait a minute.' }); return true; }
  a.push(now); hits.set(ip, a);
  if (hits.size > 5000) hits.clear();
  return false;
};
