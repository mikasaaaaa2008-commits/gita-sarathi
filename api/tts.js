const guard = require('./_guard.js');
const { call, TTS } = require('./_gem.js');

module.exports = async (req, res) => {
  if (req.method !== 'POST') return res.status(405).end();
  if (guard(req, res, 8)) return;
  if (!process.env.GEMINI_API_KEY) return res.status(503).json({ error: 'missing key' });
  const voice = String((req.body || {}).voice || 'sanskrit');
  const lang = String((req.body || {}).lang || 'hi');
  const kr = voice === 'krishna';
  const text = String((req.body || {}).text || '').slice(0, kr ? 700 : 600);
  if (!text) return res.status(400).end();
  try {
    const style = voice === 'sanskrit'
      ? 'Recite this Sanskrit shloka with careful, traditional Indian Sanskrit pronunciation, clearly and slowly, preserving the verse rhythm. Do not translate or add words: '
      : lang === 'en'
        ? 'Speak in clear, natural Indian English (en-IN), like a patient human narrator. Use a warm, calm pace and easy-to-understand pronunciation: '
        : 'Speak in natural, fluent Indian Hindi (hi-IN), like a native Hindi-speaking woman. Use clear Hindi pronunciation, a warm calm pace, and no American accent. If the text code-switches, pronounce English words naturally in Indian English: ';
    const r = await call(TTS, {
      contents: [{ parts: [{ text: (kr ? 'Speak as a calm, loving, wise guide, slowly and gently. ' : '') + style + text }] }],
      generationConfig: { responseModalities: ['AUDIO'], speechConfig: { voiceConfig: { prebuiltVoiceConfig: { voiceName: voice === 'sanskrit' ? 'Gacrux' : 'Kore' } } } }
    }, { totalMs: 50000, perAttemptMs: 24000 });
    if (!r.ok) return res.status(r.status).json({ error: 'upstream', detail: r.detail });
    const pcm = Buffer.from(r.data.candidates[0].content.parts[0].inlineData.data, 'base64');
    const h = Buffer.alloc(44);
    h.write('RIFF', 0); h.writeUInt32LE(36 + pcm.length, 4); h.write('WAVEfmt ', 8); h.writeUInt32LE(16, 16);
    h.writeUInt16LE(1, 20); h.writeUInt16LE(1, 22); h.writeUInt32LE(24000, 24); h.writeUInt32LE(48000, 28);
    h.writeUInt16LE(2, 32); h.writeUInt16LE(16, 34); h.write('data', 36); h.writeUInt32LE(pcm.length, 40);
    res.status(200).json({ audio: Buffer.concat([h, pcm]).toString('base64') });
  } catch (e) { res.status(500).json({ error: 'fail' }); }
};
