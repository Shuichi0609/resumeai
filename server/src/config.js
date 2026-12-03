import path from 'node:path';
import { fileURLToPath } from 'node:url';
import dotenv from 'dotenv';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
// .env lives in the project root (one level above /server). On Render, env vars come from the dashboard.
dotenv.config({ path: path.resolve(__dirname, '../../.env') });

// ── The ONE place to change the Gemini model ────────────────────────────────
// Flash-Lite is the fastest Flash model (~2s per turn) and handles the interview + JSON
// extraction well. For richer wording, set GEMINI_MODEL=gemini-3.8-flash (slower; often busy on free tier).
export const GEMINI_MODEL = process.env.GEMINI_MODEL || 'gemini-3.5-flash-lite';
// Tried in order if the model above is retired (404), overloaded (503/429) or times out.
export const FALLBACK_MODELS = ['gemini-3.1-flash-lite', 'gemini-3.6-flash', 'gemini-3.8-flash'];
// Max time for a single model attempt before trying the next model.
export const MODEL_TIMEOUT_MS = Number(process.env.GEMINI_TIMEOUT_MS) || 20_000;
// Hard cap for the WHOLE fallback chain of one request. Must stay below the hosting limit:
// Vercel maxDuration is 60s (vercel.json); Render has no limit but users shouldn't wait longer.
export const TOTAL_BUDGET_MS = Number(process.env.GEMINI_TOTAL_BUDGET_MS) || 45_000;

export const PORT = Number(process.env.PORT) || 3001;
export const IS_PROD = process.env.NODE_ENV === 'production';
export const GEMINI_API_KEY = (process.env.GEMINI_API_KEY || '').trim();
export const hasApiKey = () =>
  Boolean(GEMINI_API_KEY) && GEMINI_API_KEY !== 'your_gemini_api_key_here';

// Abuse protection for the public demo link
export const LIMITS = {
  maxMessageChars: 4000,
  maxHistoryMessages: 24,
  requestsPerMinute: Number(process.env.RATE_LIMIT_PER_MINUTE) || 20,
};
