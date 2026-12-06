const TEXT = (process.env.GEMINI_MODEL ? [process.env.GEMINI_MODEL] : [])
  .concat(['gemini-flash-latest', 'gemini-3.7-flash', 'gemini-3.6-flash', 'gemini-3.5-flash', 'gemini-2.5-flash']);
const TTS = ['gemini-3.1-flash-tts-preview', 'gemini-2.5-flash-preview-tts'];

async function call(models, body) {
  let last = { status: 500, detail: 'no model worked' };
  for (const m of models) {
    try {
      const r = await fetch('https://generativelanguage.googleapis.com/v1beta/models/' + m + ':generateContent', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'x-goog-api-key': process.env.GEMINI_API_KEY },
        body: JSON.stringify(body),
        signal: AbortSignal.timeout(45000)
      });
      if (r.ok) return { ok: true, data: await r.json(), model: m };
      const t = await r.text();
      let msg = t;
      try { msg = JSON.parse(t).error.message; } catch (e) {}
      last = { status: r.status, detail: String(msg).slice(0, 160) };
      if (r.status !== 404) break;
    } catch (e) {
      const timedOut = e && (e.name === 'AbortError' || e.name === 'TimeoutError');
      return { ok: false, status: timedOut ? 504 : 502, detail: timedOut ? 'The AI service took too long to respond. Please try again.' : 'The AI service could not be reached. Please try again.' };
    }
  }
  return Object.assign({ ok: false }, last);
}
module.exports = { call, TEXT, TTS };
