import { GoogleGenAI, ApiError } from '@google/genai';
import { GEMINI_API_KEY, GEMINI_MODEL, FALLBACK_MODELS, MODEL_TIMEOUT_MS, TOTAL_BUDGET_MS, hasApiKey } from './config.js';

let client = null;
let activeModel = GEMINI_MODEL; // remembers a working model after a 404 fallback
const busyUntil = new Map(); // model -> timestamp; overloaded models are skipped for a minute
const BUSY_COOLDOWN_MS = 20_000;
const MIN_ATTEMPT_MS = 2_000; // don't start an attempt with less time than this left

/** Error with a message that is safe to show the student. */
export class UserFacingError extends Error {
  constructor(message, status = 500) {
    super(message);
    this.status = status;
  }
}

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

function thinkingFor(model) {
  // Keep latency low: minimal reasoning is plenty for an interview + JSON extraction.
  if (/gemini-2\.5/.test(model)) return { thinkingBudget: 0 };
  if (/gemini-[3-9]/.test(model) || /latest/.test(model)) return { thinkingLevel: 'LOW' };
  return undefined;
}

function friendly(err) {
  const status = err instanceof ApiError ? err.status : err?.status;
  const msg = String(err?.message || '');
  if (/api key not valid|API_KEY_INVALID|permission|unauthenticated/i.test(msg) || status === 401 || status === 403)
    return new UserFacingError('The server\'s Gemini API key is invalid or not allowed. Check GEMINI_API_KEY.', 500);
  if (status === 429)
    return new UserFacingError('The AI is getting too many requests right now (free-tier limit). Please wait about 30 seconds and try again.', 429);
  if (status >= 500)
    return new UserFacingError('Gemini is temporarily busy. Please try again in a moment.', 503);
  return new UserFacingError('The AI could not process that message. Please try rephrasing it.', 502);
}

/**
 * Call Gemini with a JSON schema and return the parsed object.
 * Handles: model fallback (404), unsupported thinking config (400), transient 5xx, invalid JSON.
 * The whole chain is bounded by `totalBudgetMs` so it always finishes inside a serverless time limit.
 * `generate` is injectable for offline tests.
 */
export async function generateJson(
  { system, contents, schema, temperature = 0.4, timeoutMs = MODEL_TIMEOUT_MS, totalBudgetMs = TOTAL_BUDGET_MS },
  generate
) {
  if (!generate) {
    if (!hasApiKey()) throw new UserFacingError('GEMINI_API_KEY is not set on the server. Add it to .env (local) or your hosting dashboard\'s environment variables (Render/Vercel).', 500);
    client ??= new GoogleGenAI({ apiKey: GEMINI_API_KEY });
    generate = (req) => client.models.generateContent(req);
  }

  const deadline = Date.now() + totalBudgetMs;
  const remaining = () => deadline - Date.now();
  const all = [activeModel, ...[GEMINI_MODEL, ...FALLBACK_MODELS].filter((m) => m !== activeModel)];
  const now = Date.now();
  const ready = all.filter((m) => !(busyUntil.get(m) > now));
  const models = ready.length ? ready : all;
  let lastErr;

  outer: for (const model of models) {
    let thinking = thinkingFor(model);
    let moveOn = false;
    for (let attempt = 0; attempt < 3 && !moveOn; attempt++) {
      if (remaining() < MIN_ATTEMPT_MS) {
        console.warn(`[gemini] time budget (${totalBudgetMs}ms) used up – giving up`);
        lastErr ??= Object.assign(new Error('time budget exhausted'), { status: 504 });
        break outer;
      }
      const attemptMs = Math.min(timeoutMs, remaining() - 500);
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), attemptMs);
      try {
        const res = await generate({
          model,
          contents,
          config: {
            abortSignal: controller.signal,
            systemInstruction: system,
            responseMimeType: 'application/json',
            responseSchema: schema,
            temperature,
            ...(thinking ? { thinkingConfig: thinking } : {}),
          },
        });
        try {
          return JSON.parse(res?.text ?? '');
        } catch {
          lastErr = new Error('Model returned invalid JSON');
          continue; // retry same model
        }
      } catch (err) {
        lastErr = err;
        const status = err?.status;
        const msg = String(err?.message || '');
        if (status === 404 || /not found|no longer available|not supported for generateContent/i.test(msg)) {
          // Retired/unknown model: skip it for the rest of this server's life.
          if (model === activeModel) activeModel = all[all.indexOf(model) + 1] || activeModel;
          console.warn(`[gemini] model "${model}" unavailable (404) – falling back`);
          moveOn = true;
        } else if (status === 400 && thinking && /thinking/i.test(msg)) {
          thinking = undefined; // model doesn't accept this thinking config
        } else if (controller.signal.aborted || /abort/i.test(msg)) {
          busyUntil.set(model, Date.now() + BUSY_COOLDOWN_MS);
          console.warn(`[gemini] model "${model}" timed out after ${attemptMs}ms – trying next model`);
          lastErr = Object.assign(new Error('timeout'), { status: 504 });
          moveOn = true;
        } else if (status >= 500 || status === 429) {
          // Overload spikes are usually brief: retry once (twice for the last model) before moving on.
          const isLast = model === models[models.length - 1];
          const wait = 1200 * (attempt + 1);
          if (attempt < (isLast ? 2 : 1) && remaining() > wait + MIN_ATTEMPT_MS) { await sleep(wait); continue; }
          busyUntil.set(model, Date.now() + BUSY_COOLDOWN_MS);
          console.warn(`[gemini] model "${model}" busy (${status}) – trying next model`);
          moveOn = true;
        } else {
          console.error('[gemini]', status, msg.slice(0, 300));
          throw friendly(err);
        }
      } finally {
        clearTimeout(timer);
      }
    }
  }
  console.error('[gemini] all models failed:', lastErr?.status, String(lastErr?.message).slice(0, 200));
  throw friendly(lastErr || new Error('unknown'));
}

export const currentModel = () => activeModel;
