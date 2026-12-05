const sys = require('./_sys.js');

module.exports = async (req, res) => {
  if (req.method !== 'POST') return res.status(405).end();
  if (!process.env.GEMINI_API_KEY) return res.status(503).json({ error: 'missing key' });
  const { lang, history, q } = req.body || {};
  if (!q || typeof q !== 'string') return res.status(400).end();
  const prompt = sys(['en', 'hg'].includes(lang) ? lang : 'hi') +
    '\n\nCONVERSATION SO FAR:\n' + String(history || '(none)').slice(-3000) +
    '\n\nUSER: ' + q.slice(0, 800);
  try {
    const r = await fetch('https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'x-goog-api-key': process.env.GEMINI_API_KEY },
      body: JSON.stringify({
        contents: [{ role: 'user', parts: [{ text: prompt }] }],
        generationConfig: { temperature: 0.6, responseMimeType: 'application/json' }
      })
    });
    if (!r.ok) return res.status(r.status).json({ error: 'upstream' });
    const d = await r.json();
    res.status(200).json({ text: d.candidates?.[0]?.content?.parts?.[0]?.text || '' });
  } catch (e) {
    res.status(500).json({ error: 'fail' });
  }
};
