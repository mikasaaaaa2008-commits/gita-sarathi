// Open  https://YOUR-SITE/api/health  in the browser to see whether the Gemini key works.
// It never shows the key itself.
const guard = require('./_guard.js');
const { call, key, TEXT } = require('./_gem.js');

module.exports = async (req, res) => {
  if (guard(req, res, 6)) return;
  const k = key();
  const info = { keyFound: !!k, keyLength: k.length, looksLikeGoogleKey: /^AIza[0-9A-Za-z_\-]{35}$/.test(k) };
  if (!k) {
    return res.status(200).json({ ...info, problem: 'GEMINI_API_KEY is missing. Add it in Vercel (Settings > Environment Variables) and then Redeploy.' });
  }
  const t0 = Date.now();
  const r = await call(TEXT, { contents: [{ role: 'user', parts: [{ text: 'Reply with the single word: ok' }] }] }, { totalMs: 15000, perAttemptMs: 8000 });
  res.status(200).json({ ...info, geminiWorks: r.ok, replyMs: Date.now() - t0, model: r.model || null, geminiStatus: r.ok ? 200 : r.status, geminiMessage: r.ok ? null : r.detail });
};
