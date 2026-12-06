// ---------------------------------------------------------------------------
// Gemini helper used by every /api route.
//
// MODELS (checked December 2026):
//   gemini-3.5-flash-lite  -> FIRST choice: fastest and cheapest. Google names it as the
//                             replacement for the retired gemini-2.5-flash.
//   gemini-3.8-flash       -> smarter, a bit slower (fallback)
//   gemini-3.6-flash       -> fallback
//   gemini-3.1-flash-lite  -> last fallback
// gemini-2.5-flash is REMOVED on purpose: new API keys can no longer use it (that was the 404).
//
// To force one model without touching code, add GEMINI_MODEL in Vercel (Settings -> Environment
// Variables), for example  gemini-3.8-flash  for the most accurate verse wording, then Redeploy.
// ---------------------------------------------------------------------------
const DEFAULT_TEXT = [
  'gemini-3.5-flash-lite',
  'gemini-3.8-flash',
  'gemini-3.6-flash',
  'gemini-3.1-flash-lite'
];
const TEXT = [...new Set([process.env.GEMINI_MODEL, ...DEFAULT_TEXT].filter(Boolean))];
const TTS = ['gemini-3.8-flash-tts', 'gemini-3.8-flash-lite-tts', 'gemini-3.1-flash-tts-preview'];

// Reads the key and removes stray spaces / quotes that are easy to paste by mistake.
const key = () => String(process.env.GEMINI_API_KEY || '').trim().replace(/^[\"']+|[\"']+$/g, '');

// SPEED: newer Gemini models "think" before answering, which is slow. For chat we ask for the
// least thinking each model allows. If a model refuses a level we automatically try the next one.
const LEVELS = ['minimal', 'low', null];
const isFlash3 = m => /^gemini-3(\.\d+)?-flash(-lite)?$/.test(m);
const isFlash25 = m => /^gemini-2\.5-flash(-lite)?$/.test(m);
function thinkingFor(model, level) {
  if (isFlash3(model)) return level ? { thinkingLevel: level } : null;
  if (isFlash25(model)) return level === 'minimal' ? { thinkingBudget: 0 } : null;
  return null;
}

// Remembered while the server stays warm, so later requests skip names/levels that already failed.
let good = null;
const goodLevel = {};

// When every model fails, show the most useful reason, not just the last one tried.
const RANK = { 429: 6, 401: 5, 403: 5, 400: 4, 503: 3, 500: 2, 502: 2, 504: 2, 404: 1 };
function pickError(errors, fallback) {
  if (!errors.length) return fallback;
  const best = errors.reduce((a, b) => ((RANK[b.status] || 0) > (RANK[a.status] || 0) ? b : a));
  if (best.status === 404 && errors.every(e => e.status === 404)) {
    return { status: 502, detail: 'The AI model is not available right now. Please try again later.' };
  }
  return best;
}

async function call(models, body, options = {}) {
  const totalMs = options.totalMs || 42000;
  const perAttemptMs = options.perAttemptMs || 20000;
  const deadline = Date.now() + totalMs;
  const list = [...new Set(models)];
  const order = good && list.includes(good) ? [good, ...list.filter(m => m !== good)] : list;
  const errors = [];
  const none = { status: 502, detail: 'The AI service could not be reached.' };

  for (const model of order.slice(0, 4)) {
    const start = Math.max(0, LEVELS.indexOf(goodLevel[model] === undefined ? 'minimal' : goodLevel[model]));
    for (const level of LEVELS.slice(start)) {
      const remaining = deadline - Date.now();
      if (remaining < 1000) { const e = pickError(errors, none); return { ok: false, status: e.status, detail: e.detail }; }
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
        if (response.ok) { good = model; goodLevel[model] = level; return { ok: true, data: await response.json(), model }; }
        const raw = await response.text();
        let detail = raw;
        try { detail = JSON.parse(raw).error.message || raw; } catch (e) {}
        const err = { status: response.status, detail: String(detail).slice(0, 180) };
        errors.push(err);
        // This model did not accept that thinking setting: try the next gentler setting on the same model.
        if (response.status === 400 && th && /think/i.test(detail)) retryLowerThinking = true;
        else if ([404, 408, 429, 500, 502, 503, 504].includes(response.status)) break; // try another model
        else return { ok: false, status: err.status, detail: err.detail };
      } catch (error) {
        const timedOut = error && (error.name === 'AbortError' || error.name === 'TimeoutError');
        errors.push({
          status: timedOut ? 504 : 502,
          detail: timedOut ? 'The AI service timed out. Please try again.' : 'The AI service could not be reached.'
        });
        break;
      }
      if (!retryLowerThinking) break;
    }
  }
  const e = pickError(errors, none);
  return { ok: false, status: e.status, detail: e.detail };
}

module.exports = { call, key, TEXT, TTS };
