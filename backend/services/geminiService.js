const { GoogleGenAI } = require('@google/genai');

const DEFAULT_MODEL = 'gemini-3.1-flash-lite';
const DEFAULT_FALLBACK_MODELS = ['gemini-3.5-flash-lite', 'gemini-3.5-flash'];
const REQUEST_TIMEOUT_MS = 25000;

let cachedClient = null;
let cachedKey = null;

function getModelName() {
  return (process.env.GEMINI_MODEL || DEFAULT_MODEL).trim() || DEFAULT_MODEL;
}

function getCandidateModels(preferredModel) {
  const primary = (preferredModel || getModelName()).trim();
  const list = [primary, ...DEFAULT_FALLBACK_MODELS];
  return [...new Set(list.filter(Boolean))];
}

function isGeminiConfigured() {
  const key = process.env.GEMINI_API_KEY;
  return typeof key === 'string' && key.trim().length > 10;
}

function getClient() {
  if (!isGeminiConfigured()) {
    throw new Error('GEMINI_API_KEY is not configured on the server.');
  }
  const key = process.env.GEMINI_API_KEY.trim();
  if (!cachedClient || cachedKey !== key) {
    cachedClient = new GoogleGenAI({ apiKey: key });
    cachedKey = key;
  }
  return cachedClient;
}

function stripJsonFences(text) {
  return String(text || '')
    .trim()
    .replace(/^```(?:json)?\s*/i, '')
    .replace(/\s*```$/i, '')
    .trim();
}

function parseJsonSafe(rawText) {
  const cleaned = stripJsonFences(rawText);
  try {
    return JSON.parse(cleaned);
  } catch {
    const startObj = cleaned.indexOf('{');
    const startArr = cleaned.indexOf('[');
    const start =
      startObj === -1 ? startArr : startArr === -1 ? startObj : Math.min(startObj, startArr);
    const end = Math.max(cleaned.lastIndexOf('}'), cleaned.lastIndexOf(']'));
    if (start !== -1 && end > start) {
      return JSON.parse(cleaned.slice(start, end + 1));
    }
    throw new Error('AI returned an invalid JSON response.');
  }
}

async function withTimeout(promise, ms = REQUEST_TIMEOUT_MS) {
  let timer;
  const timeoutPromise = new Promise((_, reject) => {
    timer = setTimeout(() => reject(new Error('AI request timed out. Please try again.')), ms);
  });
  try {
    return await Promise.race([promise, timeoutPromise]);
  } finally {
    clearTimeout(timer);
  }
}

function isRetryableError(err) {
  const msg = String(err?.message || '').toLowerCase();
  if (msg.includes('not configured') || msg.includes('api key not valid') || err?.status === 401 || err?.status === 403) {
    return false;
  }
  return (
    err?.status === 503 ||
    err?.status === 500 ||
    err?.status === 502 ||
    err?.status === 504 ||
    err?.status === 429 ||
    msg.includes('503') ||
    msg.includes('500') ||
    msg.includes('429') ||
    msg.includes('unavailable') ||
    msg.includes('high demand') ||
    msg.includes('timed out') ||
    msg.includes('invalid json') ||
    msg.includes('empty response') ||
    msg.includes('fetch failed') ||
    msg.includes('network')
  );
}

/**
 * Generates a structured JSON response from Gemini using @google/genai.
 * Retries with real fallback Gemini Flash models on transient errors, empty output, or bad JSON.
 */
async function generateJSON({ contents, systemInstruction, model }) {
  const ai = getClient();
  const config = {
    responseMimeType: 'application/json',
  };
  if (systemInstruction) {
    config.systemInstruction = systemInstruction;
  }

  const candidates = model ? [model] : getCandidateModels();
  let lastError;

  for (const candidate of candidates) {
    try {
      const response = await withTimeout(
        ai.models.generateContent({
          model: candidate,
          contents,
          config,
        })
      );

      const text = response && typeof response.text === 'string' ? response.text : '';
      if (!text.trim()) {
        throw new Error('AI returned an empty response.');
      }
      return parseJsonSafe(text);
    } catch (err) {
      lastError = err;
      // Safe diagnostic log: never prints API keys or user prompts
      console.error(`[Gemini] model=${candidate} failed status=${err?.status || 'n/a'} reason=${String(err?.message || err).slice(0, 140)}`);
      if (!isRetryableError(err)) {
        throw err;
      }
    }
  }

  throw lastError;
}

/**
 * Formats a Gemini API error into a safe, user-facing message (never leaks keys).
 */
function formatGeminiError(err) {
  const msg = String(err?.message || '').toLowerCase();
  if (msg.includes('429') || msg.includes('quota') || msg.includes('rate')) {
    return { status: 429, message: 'AI quota limit reached. Please wait a moment and try again.' };
  }
  if (msg.includes('not configured') || msg.includes('api key')) {
    return { status: 503, message: 'AI service is not configured. Add a valid GEMINI_API_KEY in backend/.env.' };
  }
  if (msg.includes('503') || msg.includes('unavailable') || msg.includes('high demand')) {
    return { status: 503, message: 'Gemini AI is temporarily busy. Please try again in a moment.' };
  }
  if (msg.includes('timed out')) {
    return { status: 504, message: 'AI service timed out. Please retry.' };
  }
  return { status: 502, message: 'AI service is temporarily unavailable. Please try again.' };
}

module.exports = {
  getModelName,
  isGeminiConfigured,
  generateJSON,
  stripJsonFences,
  parseJsonSafe,
  formatGeminiError,
};
