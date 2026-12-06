const DEFAULT_TEXT = [
  'gemini-3.8-flash',
  'gemini-3.7-flash',
  'gemini-3.6-flash',
  'gemini-2.5-flash'
];
const TEXT = [...new Set([...DEFAULT_TEXT, process.env.GEMINI_MODEL].filter(Boolean))];
const TTS = ['gemini-3.8-flash-tts', 'gemini-3.1-flash-tts-preview', 'gemini-2.5-flash-preview-tts'];

// Reads the key and removes stray spaces / quotes that are easy to paste by mistake.
const key = () => String(process.env.GEMINI_API_KEY || '').trim().replace(/^["']+|["']+$/g, '');

async function call(models, body, options = {}) {
  const totalMs = options.totalMs || 42000;
  const perAttemptMs = options.perAttemptMs || 15000;
  const deadline = Date.now() + totalMs;
  let last = { status: 502, detail: 'The AI service could not be reached.' };
  for (const model of [...new Set(models)].slice(0, 4)) {
    const remaining = deadline - Date.now();
    if (remaining < 1000) break;
    try {
      const response = await fetch(
        'https://generativelanguage.googleapis.com/v1beta/models/' + encodeURIComponent(model) + ':generateContent',
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'x-goog-api-key': key()
          },
          body: JSON.stringify(body),
          signal: AbortSignal.timeout(Math.min(perAttemptMs, remaining))
        }
      );
      if (response.ok) return { ok: true, data: await response.json(), model };
      const raw = await response.text();
      let detail = raw;
      try { detail = JSON.parse(raw).error.message || raw; } catch (e) {}
      last = { status: response.status, detail: String(detail).slice(0, 180) };
      // Move to another supported Flash model for model availability, quota, or transient server errors.
      if (![404, 408, 429, 500, 502, 503, 504].includes(response.status)) break;
    } catch (error) {
      const timedOut = error && (error.name === 'AbortError' || error.name === 'TimeoutError');
      last = {
        status: timedOut ? 504 : 502,
        detail: timedOut ? 'The AI service timed out. Please try again.' : 'The AI service could not be reached.'
      };
    }
  }
  return { ok: false, status: last.status, detail: last.detail };
}

module.exports = { call, key, TEXT, TTS };
