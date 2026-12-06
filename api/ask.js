const guard = require('./_guard.js');
const sys = require('./_sys.js');
const M = require('./_modes.js');
const { call, key, TEXT } = require('./_gem.js');

module.exports = async (req, res) => {
  if (req.method !== 'POST') return res.status(405).end();
  if (guard(req, res, 20)) return;
  if (!key()) return res.status(503).json({ error: 'missing_key', detail: 'Set GEMINI_API_KEY in Vercel Project Settings → Environment Variables, then redeploy.' });
  const { mode, lang, history, q, ctx } = req.body || {};
  const lg = ['en', 'hg'].includes(lang) ? lang : 'hi';
  let prompt;
  if (mode && M[mode]) {
    prompt = M[mode](lg) + '\n\nCONTEXT:\n' + JSON.stringify(ctx || null).slice(-3500) + '\n\nINPUT: ' + String(q || '').slice(0, 1200);
  } else {
    if (!q || typeof q !== 'string') return res.status(400).end();
    prompt = sys(lg) + '\n\nCONVERSATION SO FAR:\n' + String(history || '(none)').slice(-3000) + '\n\nUSER: ' + q.slice(0, 1200);
  }
  try {
    const r = await call(TEXT, { contents: [{ role: 'user', parts: [{ text: prompt }] }], generationConfig: { responseMimeType: 'application/json', maxOutputTokens: ['chapter', 'choose', 'mirrorsum'].includes(mode) ? 3072 : 2048 } });
    if (!r.ok) return res.status(r.status).json({ error: 'upstream', detail: r.detail });
    const parts = r.data.candidates?.[0]?.content?.parts || [];
    const text = parts.filter(p => !p.thought).map(p => p.text || '').join('').trim();
    if (!text) return res.status(502).json({ error: 'empty_response', detail: 'The AI returned no answer. Please try again.' });
    res.status(200).json({ text, model: r.model });
  } catch (e) {
    res.status(500).json({ error: 'fail', detail: String(e.message || e).slice(0, 120) });
  }
};
