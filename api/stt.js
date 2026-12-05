module.exports = async (req, res) => {
  if (req.method !== 'POST') return res.status(405).end();
  if (!process.env.GEMINI_API_KEY) return res.status(503).json({ error: 'missing key' });
  const { audio } = req.body || {};
  if (!audio || typeof audio !== 'string' || audio.length > 3e6) return res.status(400).end();
  try {
    const r = await fetch('https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'x-goog-api-key': process.env.GEMINI_API_KEY },
      body: JSON.stringify({ contents: [{ parts: [
        { text: 'Transcribe this audio exactly as spoken. Write Hindi speech in Devanagari and English speech in English; keep mixed speech mixed. Output only the transcript, nothing else.' },
        { inlineData: { mimeType: 'audio/wav', data: audio } }
      ] }] })
    });
    if (!r.ok) return res.status(r.status).end();
    const d = await r.json();
    res.status(200).json({ text: (d.candidates?.[0]?.content?.parts?.[0]?.text || '').trim() });
  } catch (e) { res.status(500).end(); }
};
