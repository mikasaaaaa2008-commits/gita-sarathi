const guard = require('./_guard.js');
const { call, TEXT } = require('./_gem.js');

module.exports = async (req, res) => {
  if (req.method !== 'POST') return res.status(405).end();
  if (guard(req, res, 8)) return;
  if (!process.env.GEMINI_API_KEY) return res.status(503).json({ error: 'missing key' });
  const { audio } = req.body || {};
  if (!audio || typeof audio !== 'string' || audio.length > 3e6) return res.status(400).end();
  try {
    const r = await call(TEXT, { contents: [{ parts: [
      { text: 'Transcribe this audio exactly as spoken. Write Hindi speech in Devanagari and English speech in English; keep mixed speech mixed. Output only the transcript, nothing else.' },
      { inlineData: { mimeType: 'audio/wav', data: audio } }
    ] }] });
    if (!r.ok) return res.status(r.status).json({ error: 'upstream', detail: r.detail });
    const parts = r.data.candidates?.[0]?.content?.parts || [];
    res.status(200).json({ text: parts.filter(p => !p.thought).map(p => p.text || '').join('').trim() });
  } catch (e) { res.status(500).json({ error: 'fail' }); }
};
