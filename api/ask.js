const sys = require('./_sys.js');
const { call, TEXT } = require('./_gem.js');

module.exports = async (req, res) => {
  if (req.method !== 'POST') return res.status(405).end();
  if (!process.env.GEMINI_API_KEY) return res.status(503).json({ error: 'missing key' });
  const { lang, history, q } = req.body || {};
  if (!q || typeof q !== 'string') return res.status(400).end();
  const prompt = sys(['en', 'hg'].includes(lang) ? lang : 'hi') +
    '\n\nCONVERSATION SO FAR:\n' + String(history || '(none)').slice(-3000) +
    '\n\nUSER: ' + q.slice(0, 800);
  try {
    const r = await call(TEXT, {
      contents: [{ role: 'user', parts: [{ text: prompt }] }],
      generationConfig: { responseMimeType: 'application/json' }
    });
    if (!r.ok) return res.status(r.status).json({ error: 'upstream', detail: r.detail });
    const parts = r.data.candidates?.[0]?.content?.parts || [];
    res.status(200).json({ text: parts.filter(p => !p.thought).map(p => p.text || '').join('') });
  } catch (e) {
    res.status(500).json({ error: 'fail', detail: String(e.message || e).slice(0, 120) });
  }
};
