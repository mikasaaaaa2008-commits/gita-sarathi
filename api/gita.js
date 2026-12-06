// Returns Bhagavad Gita verses (Sanskrit + Hindi + English) for the in-site reader and read-aloud player.
// GET /api/gita?c=2&from=1&to=10   (max 10 verses per request)
// The browser talks only to this file; this file talks to the open Gita data sources.
const guard = require('./_guard.js');

const BASES = ['https://vedicscriptures.github.io/slok/', 'https://bhagavadgitaapi.in/slok/'];
const COUNTS = [47, 72, 43, 42, 29, 47, 30, 28, 34, 42, 55, 20, 35, 27, 20, 24, 28, 78];

const pick = (o, k) => (o && o[k] ? String(o[k]).trim() : '');

function norm(d, c, v) {
  const sa = String(d.slok || '').replace(/॥\s*[०-९0-9\-–. ]+\s*॥?\s*$/, '॥').trim();
  const hi = pick(d.tej, 'ht') || pick(d.rams, 'ht') || pick(d.chinmay, 'hc');
  const en = pick(d.siva, 'et') || pick(d.gambir, 'et') || pick(d.adi, 'et') || pick(d.purohit, 'et');
  return { n: v, ref: c + '.' + v, sa, tr: String(d.transliteration || '').trim(), hi, en };
}

async function one(c, v) {
  for (const base of BASES) {
    try {
      const r = await fetch(base + c + '/' + v, { signal: AbortSignal.timeout(6000), headers: { accept: 'application/json' } });
      if (!r.ok) continue;
      const d = JSON.parse(await r.text());
      if (d && d.slok) return norm(d, c, v);
    } catch (e) { /* try the next source */ }
  }
  return null;
}

module.exports = async (req, res) => {
  if (req.method !== 'GET') return res.status(405).end();
  if (guard(req, res, 40)) return;
  const q = req.query || {};
  const c = parseInt(q.c, 10);
  const from = parseInt(q.from, 10) || 1;
  let to = parseInt(q.to, 10) || from;
  if (!(c >= 1 && c <= 18)) return res.status(400).json({ error: 'chapter' });
  const max = COUNTS[c - 1];
  if (from < 1 || from > max) return res.status(400).json({ error: 'verse' });
  to = Math.min(to, max, from + 9);
  const nums = [];
  for (let n = from; n <= to; n++) nums.push(n);
  const verses = (await Promise.all(nums.map(n => one(c, n)))).filter(Boolean);
  if (!verses.length) return res.status(502).json({ error: 'upstream', detail: 'The verse source is not reachable right now.' });
  res.setHeader('Cache-Control', 'public, s-maxage=604800, stale-while-revalidate=86400');
  res.status(200).json({ chapter: c, verses });
};
module.exports._norm = norm;
