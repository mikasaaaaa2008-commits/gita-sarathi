const DEFAULT_TEXT = [
  'gemini-3.8-flash',
  'gemini-3.7-flash',
  'gemini-3.6-flash',
  'gemini-2.5-flash'
];
const TEXT = [...new Set([process.env.GEMINI_MODEL, ...DEFAULT_TEXT].filter(Boolean))];
const TTS = ['gemini-3.8-flash-tts', 'gemini-3.1-flash-tts-preview', 'gemini-2.5-flash-preview-tts'];

// Reads the key and removes stray spaces / quotes that are easy to paste by mistake.
const key = () => String(process.env.GEMINI_API_KEY || '').trim().replace(/^[\"']+|[\"']+$/g, '');

// SPEED: Gemini 3 models "think" for a long time by default. For chat-style answers we keep thinking minimal.
const LEVELS = ['minimal', 'low', null];
const isFlash3 = m => /^gemini-3(\.\d+)?-flash(-lite)?$/.test(m);
const isFlash25 = m => /^gemini-2\.5-flash(-lite)?$/.test(m);
function thinkingFor(model, level) {
  if (isFlash3(model)) return level ? { thinkingLevel: level } : null;
  if (isFlash25(model)) return level === 'minimal' ? { thinkingBudget: 0 } : null;
  return null;
}

let good = null; // last model that worked on this warm server, so later requests skip failed names

async function call(models, body, options = {}) {
  const totalMs = options.totalMs || 42000;
  const perAttemptMs = options.perAttemptMs || 20000;
  const deadline = Date.now() + totalMs;
  const list = [...new Set(models)];
  const order = good && list.includes(good) ? [good, ...list.filter(m => m !== good)] : list;
  let last = { status: 502, detail: 'The AI service could not be reached.' };
  for (const model of order.slice(0, 4)) {
    for (const level of LEVELS) {
      const remaining = deadline - Date.now();
      if (remaining < 1000) return { ok: false, status: last.status, detail: last.detail };
      const th = thinkingFor(model, level);
      const payload = th ? { ...body, generationConfig: { ...(body.generationConfig || {}), thinkingConfig: th } } : body;
      let retryLowerThinking = false;
      try {
        const response = await fetch(
          'https://generativelanguage.googleapis.com/v1beta/models/' + encodeURIComponent(model) + ':generateContent',
          {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', 'x-goog-api-key': key() },
            body: JSON.stringify(payload),
            signal: AbortSignal.timeout(Math.min(perAttemptMs, remaining))
          }
        );
        if (response.ok) { good = model; return { ok: true, data: await response.json(), model }; }
        const raw = await response.text();
        let detail = raw;
        try { detail = JSON.parse(raw).error.message || raw; } catch (e) {}
        last = { status: response.status, detail: String(detail).slice(0, 180) };
        // This model did not accept that thinking setting: try the next gentler setting on the same model.
        if (response.status === 400 && th && /think/i.test(detail)) retryLowerThinking = true;
        else if ([404, 408, 429, 500, 502, 503, 504].includes(response.status)) break; // try another model
        else return { ok: false, status: last.status, detail: last.detail };
      } catch (error) {
        const timedOut = error && (error.name === 'AbortError' || error.name === 'TimeoutError');
        last = {
          status: timedOut ? 504 : 502,
          detail: timedOut ? 'The AI service timed out. Please try again.' : 'The AI service could not be reached.'
        };
        break;
      }
      if (!retryLowerThinking) break;
    }
  }
  return { ok: false, status: last.status, detail: last.detail };
}

module.exports = { call, key, TEXT, TTS };
